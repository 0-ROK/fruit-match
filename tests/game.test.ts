import { describe, expect, it } from 'vitest';
import {
  BOARDS, DEFAULT_SETTINGS, DIFFICULTIES, clampTime, positionLabel, roundSpecs,
  type BoardSize, type RoundSpec,
} from '../src/config';
import { Game, dealCards, maxScoreFor, starsFor, summarizeMatch, type GameResult } from '../src/game';

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const base: RoundSpec = { size: 4, mode: 'basic', memorizeSec: 15, solveSec: 45 };

function newGame(over: Partial<RoundSpec> = {}, seed = 1): Game {
  return new Game({ ...base, ...over }, seeded(seed));
}

/** 암기와 미션 소개를 지나 플레이 단계로 */
function toPlaying(g: Game) {
  g.tick(g.memorizeMs);
  g.confirmIntro();
  expect(g.phase).toBe('playing');
}

function pairOf(g: Game, pred: (mission: boolean) => boolean): [number, number] {
  const card = g.cards.find((c) => c.fruit && c.state === 'down' && pred(c.mission))!;
  const other = g.cards.find((c) => c !== card && c.fruit === card.fruit)!;
  return [card.index, other.index];
}

function mismatchPair(g: Game): [number, number] {
  const a = g.cards.find((c) => c.fruit && c.state === 'down')!;
  const b = g.cards.find((c) => c.fruit && c.state === 'down' && c.fruit !== a.fruit)!;
  return [a.index, b.index];
}

const specialIndex = (g: Game) => g.cards.find((c) => c.special)!.index;

describe('난이도와 시간 설정', () => {
  it('하는 3x3 → 4x4, 상은 5x5 → 6x6, 두 라운드 모두 같은 시간', () => {
    expect(roundSpecs({ ...DEFAULT_SETTINGS, difficulty: 'easy' }).map((r) => r.size)).toEqual([3, 4]);
    const hard = roundSpecs({ ...DEFAULT_SETTINGS, difficulty: 'hard', memorizeSec: 20, solveSec: 60 });
    expect(hard.map((r) => r.size)).toEqual([5, 6]);
    expect(hard.every((r) => r.memorizeSec === 20 && r.solveSec === 60)).toBe(true);
  });

  it('기본 시간은 암기 15초, 푸는 시간 45초', () => {
    expect(DEFAULT_SETTINGS.memorizeSec).toBe(15);
    expect(DEFAULT_SETTINGS.solveSec).toBe(45);
  });

  it('시간 조절 범위와 단위', () => {
    expect(clampTime('memorize', 2)).toBe(5);
    expect(clampTime('memorize', 99)).toBe(30);
    expect(clampTime('solve', 47)).toBe(45);
    expect(clampTime('solve', 10)).toBe(20);
    expect(clampTime('solve', 200)).toBe(90);
  });

  it('Game은 설정한 암기·푸는 시간을 따른다', () => {
    const g = newGame({ memorizeSec: 10, solveSec: 30 });
    expect(g.memorizeMs).toBe(10_000);
    expect(g.remainingMs).toBe(30_000);
  });
});

describe('카드 나누기', () => {
  it.each([3, 4, 5, 6] as BoardSize[])('%ix%i 판: 카드 수와 짝', (size) => {
    const { cards } = dealCards({ size, mode: 'basic' }, seeded(size));
    expect(cards).toHaveLength(size * size);
    const fruits = cards.filter((c) => c.fruit).map((c) => c.fruit!);
    expect(fruits).toHaveLength(BOARDS[size].pairs * 2);
    for (const f of new Set(fruits)) expect(fruits.filter((x) => x === f)).toHaveLength(2);
    expect(cards.filter((c) => c.special)).toHaveLength(size % 2);
  });

  it('홀수 판의 특수 카드는 종류와 위치가 무작위다', () => {
    for (const size of [3, 5] as BoardSize[]) {
      const kinds = new Set<string>();
      const spots = new Set<number>();
      for (let seed = 0; seed < 200; seed++) {
        const { cards } = dealCards({ size, mode: 'basic' }, seeded(seed));
        const sp = cards.find((c) => c.special)!;
        kinds.add(sp.special!);
        spots.add(sp.index);
      }
      expect(kinds).toEqual(new Set(['star', 'bug']));
      expect(spots.size).toBe(size * size);
    }
  });

  it('청사과는 6x6에서만 나온다', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const size of [3, 4, 5] as const) {
        const { cards } = dealCards({ size, mode: 'basic' }, seeded(seed));
        expect(cards.some((c) => c.fruit === 'greenapple')).toBe(false);
      }
    }
    const { cards } = dealCards({ size: 6, mode: 'basic' }, seeded(3));
    expect(cards.some((c) => c.fruit === 'greenapple')).toBe(true);
  });

  it('미션 과일 수는 판 크기를 따르고, 기본 모드에는 미션이 없다', () => {
    for (const size of [3, 4, 5, 6] as BoardSize[]) {
      const { cards, missions } = dealCards({ size, mode: 'bonus' }, seeded(9));
      expect(missions).toHaveLength(BOARDS[size].missions);
      expect(cards.filter((c) => c.mission)).toHaveLength(missions.length * 2);
    }
    expect(dealCards({ size: 4, mode: 'basic' }, seeded(1)).missions).toEqual([]);
  });
});

describe('진행 흐름', () => {
  it('기본 모드: 암기가 끝나면 바로 플레이', () => {
    const g = newGame();
    expect(g.phase).toBe('memorize');
    expect(g.flip(0)).toEqual([]);
    g.tick(14_000);
    expect(g.remainingMs).toBe(45_000);
    expect(g.tick(1_000)).toEqual([{ type: 'memorizeEnd' }]);
    expect(g.phase).toBe('playing');
  });

  it('미션 모드: 암기 중에는 미션을 숨기고, 암기 뒤 미션 소개 → 확인해야 시간이 흐른다', () => {
    const g = newGame({ mode: 'only' });
    expect(g.phase).toBe('memorize');
    expect(g.missionsRevealed).toBe(false);
    g.tick(15_000);
    expect(g.phase).toBe('intro');
    expect(g.missionsRevealed).toBe(true);
    expect(g.flip(0)).toEqual([]);
    g.tick(10_000);
    expect(g.remainingMs).toBe(45_000);
    g.confirmIntro();
    expect(g.phase).toBe('playing');
    g.tick(1_000);
    expect(g.remainingMs).toBe(44_000);
  });

  it('일시 정지 동안에는 시간이 멈춘다', () => {
    const g = newGame();
    toPlaying(g);
    g.pause();
    g.tick(5000);
    expect(g.remainingMs).toBe(45_000);
    expect(g.flip(0)).toEqual([]);
    g.resume();
    g.tick(1000);
    expect(g.remainingMs).toBe(44_000);
  });
});

describe('짝 맞추기', () => {
  it('같은 과일이면 1점, 열린 채로 남는다', () => {
    const g = newGame();
    toPlaying(g);
    const [a, b] = pairOf(g, () => true);
    g.flip(a);
    const ev = g.flip(b);
    expect(ev).toContainEqual({ type: 'match', indices: [a, b], points: 1, mission: false });
    expect(g.score).toBe(1);
    expect(g.cards[a].state).toBe('matched');
    expect(g.flip(a)).toEqual([]);
  });

  it('다른 과일이면 1초 동안 잠기고 다시 덮인다. 감점은 없다', () => {
    const g = newGame();
    toPlaying(g);
    const [a, b] = mismatchPair(g);
    g.flip(a);
    expect(g.flip(b)).toContainEqual({ type: 'mismatch', indices: [a, b] });
    const third = g.cards.find((c) => c.state === 'down')!.index;
    expect(g.flip(third)).toEqual([]);
    g.tick(999);
    expect(g.cards[a].state).toBe('up');
    expect(g.tick(1)).toContainEqual({ type: 'mismatchEnd', indices: [a, b] });
    expect(g.cards[a].state).toBe('down');
    expect(g.score).toBe(0);
  });

  it('모든 짝을 찾으면 cleared로 끝나고 별 3개', () => {
    const g = newGame({ size: 3 });
    toPlaying(g);
    while (g.phase === 'playing') {
      const [a, b] = pairOf(g, () => true);
      g.flip(a);
      g.flip(b);
    }
    const r = g.result();
    expect(r).toMatchObject({ reason: 'cleared', score: 4, stars: 3, size: 3 });
  });
});

describe('점수 모드', () => {
  it('미션만: 미션 아닌 짝은 0점(cleared), 미션 짝을 다 찾으면 끝', () => {
    const g = newGame({ mode: 'only' });
    toPlaying(g);
    const [x, y] = pairOf(g, (m) => !m);
    g.flip(x);
    expect(g.flip(y)).toContainEqual({ type: 'match', indices: [x, y], points: 0, mission: false });
    expect(g.cards[x].state).toBe('cleared');
    for (let i = 0; i < g.missions.length; i++) {
      const [a, b] = pairOf(g, (m) => m);
      g.flip(a);
      g.flip(b);
    }
    expect(g.result()).toMatchObject({ reason: 'cleared', score: 3, maxScore: 3, stars: 3 });
  });

  it('미션 보너스: 미션 짝 2점, 다른 짝 1점', () => {
    const g = newGame({ mode: 'bonus' });
    toPlaying(g);
    const [a, b] = pairOf(g, (m) => m);
    g.flip(a);
    g.flip(b);
    const [c, d] = pairOf(g, (m) => !m);
    g.flip(c);
    g.flip(d);
    expect(g.score).toBe(3);
    expect(g.maxScore).toBe(11);
  });

  it('최고 점수 표', () => {
    expect([3, 4, 5, 6].map((s) => maxScoreFor('basic', s as BoardSize))).toEqual([4, 8, 12, 18]);
    expect([3, 4, 5, 6].map((s) => maxScoreFor('only', s as BoardSize))).toEqual([2, 3, 4, 5]);
    expect([3, 4, 5, 6].map((s) => maxScoreFor('bonus', s as BoardSize))).toEqual([6, 11, 16, 23]);
  });
});

describe('특수 카드', () => {
  const findSeed = (size: BoardSize, kind: 'star' | 'bug') => {
    for (let seed = 0; ; seed++) {
      if (dealCards({ size, mode: 'basic' }, seeded(seed)).cards.some((c) => c.special === kind)) return seed;
    }
  };

  it('별: 1.5초 힌트, 그동안 시간이 멈추고 누를 수 없다. 먼저 뒤집은 카드는 유지', () => {
    const g = newGame({ size: 5 }, findSeed(5, 'star'));
    toPlaying(g);
    const star = specialIndex(g);
    const first = g.cards.find((c) => c.fruit)!.index;
    g.flip(first);
    expect(g.flip(star)).toEqual([{ type: 'star', index: star }]);
    const other = g.cards.find((c) => c.state === 'down')!.index;
    expect(g.flip(other)).toEqual([]);
    g.tick(1000);
    expect(g.remainingMs).toBe(45_000);
    expect(g.tick(500)).toEqual([{ type: 'hintEnd' }]);
    expect(g.cards[first].state).toBe('up');
    expect(g.firstIndex).toBe(first);
    expect(g.flip(star)).toEqual([]);
  });

  it('벌레: 3초 줄어들고, 3초보다 적게 남았으면 바로 끝', () => {
    const seed = findSeed(3, 'bug');
    const g = newGame({ size: 3 }, seed);
    toPlaying(g);
    g.flip(specialIndex(g));
    expect(g.remainingMs).toBe(42_000);

    const h = newGame({ size: 3 }, seed);
    toPlaying(h);
    h.tick(43_000);
    expect(h.flip(specialIndex(h))).toContainEqual({ type: 'end', reason: 'timeout' });
    expect(h.phase).toBe('ended');
  });
});

describe('두 라운드 합계', () => {
  const r = (over: Partial<GameResult>): GameResult => ({
    size: 3, mode: 'basic', score: 0, maxScore: 4, stars: 1, pairsFound: 0, pairsTotal: 4,
    missions: [], missionsFound: [], elapsedSec: 0, reason: 'timeout', ...over,
  });

  it('점수·짝·시간을 더하고, 별은 합계 비율로 정한다', () => {
    const m = summarizeMatch([
      r({ score: 4, maxScore: 4, pairsFound: 4, pairsTotal: 4, elapsedSec: 20 }),
      r({ size: 4, score: 4, maxScore: 8, pairsFound: 4, pairsTotal: 8, elapsedSec: 45 }),
    ]);
    expect(m).toMatchObject({ score: 8, maxScore: 12, pairsFound: 8, pairsTotal: 12, elapsedSec: 65, stars: 2 });
    expect(m.rounds).toHaveLength(2);
  });

  it('난이도별 최고 점수 합', () => {
    const total = (d: 'easy' | 'hard', mode: 'basic' | 'only' | 'bonus') =>
      DIFFICULTIES[d].rounds.reduce((t, s) => t + maxScoreFor(mode, s), 0);
    expect([total('easy', 'basic'), total('hard', 'basic')]).toEqual([12, 30]);
    expect([total('easy', 'only'), total('hard', 'only')]).toEqual([5, 9]);
    expect([total('easy', 'bonus'), total('hard', 'bonus')]).toEqual([17, 39]);
  });
});

describe('카드 위치 표시', () => {
  it('가로 알파벳 + 세로 숫자, 왼쪽 위가 a1', () => {
    expect(positionLabel(0, 4)).toBe('a1');
    expect(positionLabel(3, 4)).toBe('d1');
    expect(positionLabel(5, 4)).toBe('b2');
    expect(positionLabel(12, 5)).toBe('c3');
    expect(positionLabel(35, 6)).toBe('f6');
  });
});

describe('시간과 결과', () => {
  it('남은 10초에 경고 한 번, 0초에 timeout', () => {
    const g = newGame();
    toPlaying(g);
    expect(g.tick(34_000)).toEqual([]);
    expect(g.tick(1_000)).toEqual([{ type: 'warn' }]);
    expect(g.warning).toBe(true);
    expect(g.tick(5_000)).toEqual([]);
    expect(g.tick(5_000)).toEqual([{ type: 'end', reason: 'timeout' }]);
    expect(g.result()).toMatchObject({ reason: 'timeout', score: 0, stars: 1, elapsedSec: 45 });
  });

  it('별 등급 기준', () => {
    expect(starsFor(11, 11)).toBe(3);
    expect(starsFor(9, 11)).toBe(2);
    expect(starsFor(6, 10)).toBe(2);
    expect(starsFor(5, 10)).toBe(1);
    expect(starsFor(0, 4)).toBe(1);
  });
});
