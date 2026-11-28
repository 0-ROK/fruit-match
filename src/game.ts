// 게임 규칙 엔진. DOM과 실제 시간에 기대지 않고 tick(dt)로만 시간이 흐르므로 테스트할 수 있다.

import {
  BOARDS, BUG_PENALTY_MS, HINT_MS, MISMATCH_MS, WARN_SEC, isOdd,
  type BoardSize, type RoundSpec, type ScoreMode, type SpecialKind,
} from './config';
import { ALL_FRUITS, BASE_FRUITS, type FruitId } from './fruits';

export type Rng = () => number;

export type CardState = 'down' | 'up' | 'matched' | 'cleared' | 'used';

export interface Card {
  index: number;
  fruit: FruitId | null;
  special: SpecialKind | null;
  mission: boolean;
  state: CardState;
}

/** memorize → intro(미션 모드만) → playing → ended */
export type Phase = 'memorize' | 'intro' | 'playing' | 'ended';
export type EndReason = 'cleared' | 'timeout';

export type GameEvent =
  | { type: 'flip'; index: number }
  | { type: 'match'; indices: [number, number]; points: number; mission: boolean }
  | { type: 'mismatch'; indices: [number, number] }
  | { type: 'mismatchEnd'; indices: [number, number] }
  | { type: 'star'; index: number }
  | { type: 'hintEnd' }
  | { type: 'bug'; index: number }
  | { type: 'memorizeEnd' }
  | { type: 'warn' }
  | { type: 'end'; reason: EndReason };

export interface GameResult {
  size: BoardSize;
  mode: ScoreMode;
  score: number;
  maxScore: number;
  stars: 1 | 2 | 3;
  pairsFound: number;
  pairsTotal: number;
  missions: FruitId[];
  missionsFound: FruitId[];
  elapsedSec: number;
  reason: EndReason;
}

export interface MatchResult {
  rounds: GameResult[];
  score: number;
  maxScore: number;
  stars: 1 | 2 | 3;
  pairsFound: number;
  pairsTotal: number;
  elapsedSec: number;
}

export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function starsFor(score: number, maxScore: number): 1 | 2 | 3 {
  if (maxScore <= 0) return 1;
  const ratio = score / maxScore;
  if (ratio >= 1) return 3;
  if (ratio >= 0.6) return 2;
  return 1;
}

export function pointsFor(mode: ScoreMode, mission: boolean): number {
  if (mode === 'basic') return 1;
  if (mode === 'only') return mission ? 1 : 0;
  return mission ? 2 : 1;
}

export function maxScoreFor(mode: ScoreMode, size: BoardSize): number {
  const b = BOARDS[size];
  if (mode === 'basic') return b.pairs;
  if (mode === 'only') return b.missions;
  return b.pairs + b.missions;
}

/** 두 라운드 결과를 합친다. 별 등급은 합계 비율로 매긴다. */
export function summarizeMatch(rounds: GameResult[]): MatchResult {
  const sum = (f: (r: GameResult) => number) => rounds.reduce((t, r) => t + f(r), 0);
  const score = sum((r) => r.score);
  const maxScore = sum((r) => r.maxScore);
  return {
    rounds: rounds.slice(),
    score,
    maxScore,
    stars: starsFor(score, maxScore),
    pairsFound: sum((r) => r.pairsFound),
    pairsTotal: sum((r) => r.pairsTotal),
    elapsedSec: sum((r) => r.elapsedSec),
  };
}

/** 홀수 판에는 별 또는 벌레 한 장이 무작위 종류로, 무작위 자리에 들어간다. */
export function dealCards(spec: Pick<RoundSpec, 'size' | 'mode'>, rng: Rng): { cards: Card[]; missions: FruitId[] } {
  const board = BOARDS[spec.size];
  const pool = spec.size === 6 ? ALL_FRUITS : BASE_FRUITS;
  const fruits = shuffle(pool, rng).slice(0, board.pairs);
  const missions = spec.mode === 'basic' ? [] : shuffle(fruits, rng).slice(0, board.missions);
  const special: SpecialKind | null = isOdd(spec.size) ? (rng() < 0.5 ? 'star' : 'bug') : null;
  const deck: (FruitId | null)[] = shuffle(special ? [...fruits, ...fruits, null] : [...fruits, ...fruits], rng);
  const cards = deck.map<Card>((fruit, index) => ({
    index,
    fruit,
    special: fruit === null ? special : null,
    mission: fruit !== null && missions.includes(fruit),
    state: 'down',
  }));
  return { cards, missions };
}

export class Game {
  readonly spec: RoundSpec;
  readonly cards: Card[];
  readonly missions: FruitId[];
  readonly maxScore: number;
  readonly pairsTotal: number;

  phase: Phase = 'memorize';
  paused = false;
  memorizeMs: number;
  readonly memorizeTotalMs: number;
  remainingMs: number;
  readonly totalMs: number;
  elapsedMs = 0;
  score = 0;
  pairsFound = 0;
  missionsFound: FruitId[] = [];
  firstIndex: number | null = null;
  mismatch: [number, number] | null = null;
  mismatchMs = 0;
  hintMs = 0;
  endReason: EndReason | null = null;
  private warned = false;

  constructor(spec: RoundSpec, rng: Rng = Math.random) {
    this.spec = { ...spec };
    const dealt = dealCards(spec, rng);
    this.cards = dealt.cards;
    this.missions = dealt.missions;
    this.maxScore = maxScoreFor(spec.mode, spec.size);
    this.pairsTotal = BOARDS[spec.size].pairs;
    this.memorizeTotalMs = spec.memorizeSec * 1000;
    this.memorizeMs = this.memorizeTotalMs;
    this.totalMs = spec.solveSec * 1000;
    this.remainingMs = this.totalMs;
  }

  get hintActive(): boolean {
    return this.hintMs > 0;
  }

  /** 미션 과일을 보여줘도 되는가 (암기 중에는 숨긴다) */
  get missionsRevealed(): boolean {
    return this.missions.length > 0 && this.phase !== 'memorize';
  }

  /** 카드를 누를 수 있는 상태인가 */
  get canFlip(): boolean {
    return this.phase === 'playing' && !this.paused && !this.hintActive && this.mismatch === null;
  }

  get remainingSec(): number {
    return Math.max(0, Math.ceil(this.remainingMs / 1000));
  }

  get warning(): boolean {
    return this.phase === 'playing' && this.remainingMs <= WARN_SEC * 1000;
  }

  /** 미션 소개를 닫으면 푸는 시간이 흐르기 시작한다 */
  confirmIntro(): void {
    if (this.phase === 'intro') this.phase = 'playing';
  }

  pause(): void {
    if (this.phase === 'memorize' || this.phase === 'playing') this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  tick(dtMs: number): GameEvent[] {
    const events: GameEvent[] = [];
    if (this.paused || dtMs <= 0) return events;

    if (this.phase === 'memorize') {
      this.memorizeMs -= dtMs;
      if (this.memorizeMs <= 0) {
        this.memorizeMs = 0;
        this.phase = this.missions.length > 0 ? 'intro' : 'playing';
        events.push({ type: 'memorizeEnd' });
      }
      return events;
    }

    if (this.phase !== 'playing') return events;

    // 별 힌트 동안에는 제한 시간이 멈춘다.
    if (this.hintActive) {
      this.hintMs -= dtMs;
      if (this.hintMs <= 0) {
        this.hintMs = 0;
        events.push({ type: 'hintEnd' });
      }
      return events;
    }

    this.remainingMs -= dtMs;
    this.elapsedMs += dtMs;

    if (!this.warned && this.remainingMs <= WARN_SEC * 1000 && this.remainingMs > 0) {
      this.warned = true;
      events.push({ type: 'warn' });
    }

    if (this.mismatch) {
      this.mismatchMs -= dtMs;
      if (this.mismatchMs <= 0) {
        const pair = this.mismatch;
        for (const i of pair) this.cards[i].state = 'down';
        this.mismatch = null;
        this.mismatchMs = 0;
        events.push({ type: 'mismatchEnd', indices: pair });
      }
    }

    if (this.remainingMs <= 0) {
      this.remainingMs = 0;
      events.push(this.end('timeout'));
    }
    return events;
  }

  flip(index: number): GameEvent[] {
    const card = this.cards[index];
    if (!card || !this.canFlip || card.state !== 'down') return [];

    // 특수 카드: 혼자 바로 효과가 나고, 두 장 뒤집기에 세지 않는다.
    if (card.special) {
      card.state = 'used';
      if (card.special === 'star') {
        this.hintMs = HINT_MS;
        return [{ type: 'star', index }];
      }
      this.remainingMs = Math.max(0, this.remainingMs - BUG_PENALTY_MS);
      const events: GameEvent[] = [{ type: 'bug', index }];
      if (this.remainingMs <= 0) events.push(this.end('timeout'));
      else if (!this.warned && this.remainingMs <= WARN_SEC * 1000) {
        this.warned = true;
        events.push({ type: 'warn' });
      }
      return events;
    }

    card.state = 'up';
    if (this.firstIndex === null) {
      this.firstIndex = index;
      return [{ type: 'flip', index }];
    }

    const first = this.cards[this.firstIndex];
    const pair: [number, number] = [this.firstIndex, index];
    this.firstIndex = null;

    if (first.fruit === card.fruit) {
      const points = pointsFor(this.spec.mode, card.mission);
      const state: CardState = points > 0 ? 'matched' : 'cleared';
      first.state = state;
      card.state = state;
      this.score += points;
      this.pairsFound += 1;
      if (card.mission && card.fruit) this.missionsFound.push(card.fruit);
      const events: GameEvent[] = [
        { type: 'flip', index },
        { type: 'match', indices: pair, points, mission: card.mission },
      ];
      if (this.isCleared()) events.push(this.end('cleared'));
      return events;
    }

    this.mismatch = pair;
    this.mismatchMs = MISMATCH_MS;
    return [{ type: 'flip', index }, { type: 'mismatch', indices: pair }];
  }

  /** 점수를 주는 짝을 모두 찾았는가 */
  isCleared(): boolean {
    if (this.spec.mode === 'only') return this.missionsFound.length === this.missions.length;
    return this.pairsFound === this.pairsTotal;
  }

  result(): GameResult {
    return {
      size: this.spec.size,
      mode: this.spec.mode,
      score: this.score,
      maxScore: this.maxScore,
      stars: starsFor(this.score, this.maxScore),
      pairsFound: this.pairsFound,
      pairsTotal: this.pairsTotal,
      missions: this.missions.slice(),
      missionsFound: this.missionsFound.slice(),
      elapsedSec: Math.round(this.elapsedMs / 1000),
      reason: this.endReason ?? 'timeout',
    };
  }

  private end(reason: EndReason): GameEvent {
    this.phase = 'ended';
    this.endReason = reason;
    this.paused = false;
    this.hintMs = 0;
    return { type: 'end', reason };
  }
}
