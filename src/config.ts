// 기획서 "판 구성" · "점수 모드" · "특수 카드" 표의 숫자를 한곳에 모은다.

export type BoardSize = 3 | 4 | 5 | 6;
export type ScoreMode = 'basic' | 'only' | 'bonus';
export type SpecialKind = 'star' | 'bug';
export type Difficulty = 'easy' | 'hard';

export interface BoardConfig {
  size: BoardSize;
  pairs: number;
  missions: number;
}

export const BOARDS: Record<BoardSize, BoardConfig> = {
  3: { size: 3, pairs: 4, missions: 2 },
  4: { size: 4, pairs: 8, missions: 3 },
  5: { size: 5, pairs: 12, missions: 4 },
  6: { size: 6, pairs: 18, missions: 5 },
};

/** 난이도마다 두 라운드, 판이 한 단계씩 커진다. */
export const DIFFICULTIES: Record<Difficulty, { id: Difficulty; label: string; rounds: [BoardSize, BoardSize] }> = {
  easy: { id: 'easy', label: '하', rounds: [3, 4] },
  hard: { id: 'hard', label: '상', rounds: [5, 6] },
};

export const DIFFICULTY_LIST: Difficulty[] = ['easy', 'hard'];

export const MODES: { id: ScoreMode; title: string; desc: string }[] = [
  { id: 'basic', title: '기본', desc: '모든 짝이 1점' },
  { id: 'only', title: '미션만', desc: '미션 과일 짝만 1점' },
  { id: 'bonus', title: '미션 보너스', desc: '미션 과일 짝은 2점' },
];

/** 설명용. 홀수 판에 둘 중 하나가 무작위로 들어간다. */
export const SPECIALS: { id: SpecialKind; title: string; desc: string }[] = [
  { id: 'star', title: '별', desc: '모든 카드를 잠깐 보여줘요' },
  { id: 'bug', title: '벌레', desc: '시간이 3초 줄어요' },
];

/** 짝이 틀렸을 때 다시 덮기까지 */
export const MISMATCH_MS = 1000;
/** 별 힌트로 남은 카드를 보여주는 시간 */
export const HINT_MS = 1500;
/** 벌레 카드가 줄이는 시간 */
export const BUG_PENALTY_MS = 3000;
/** 이 시간부터 타이머 경고 */
export const WARN_SEC = 10;
/** 라운드 사이 카운트다운 */
export const ROUND_BREAK_SEC = 3;

export type TimeKind = 'memorize' | 'solve';

/** 라운드마다 같은 시간. 하/상 모두 같다. */
export const TIME_RULES: Record<TimeKind, { def: number; min: number; max: number; step: number; label: string }> = {
  memorize: { def: 15, min: 5, max: 30, step: 5, label: '암기 시간' },
  solve: { def: 45, min: 20, max: 90, step: 5, label: '푸는 시간' },
};

export interface Settings {
  difficulty: Difficulty;
  mode: ScoreMode;
  memorizeSec: number;
  solveSec: number;
  sound: boolean;
  vibration: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  difficulty: 'easy',
  mode: 'basic',
  memorizeSec: TIME_RULES.memorize.def,
  solveSec: TIME_RULES.solve.def,
  sound: true,
  vibration: true,
};

export function clampTime(kind: TimeKind, sec: number): number {
  const { min, max, step, def } = TIME_RULES[kind];
  if (!Number.isFinite(sec)) return def;
  const snapped = Math.round(sec / step) * step;
  return Math.min(max, Math.max(min, snapped));
}

/** 한 라운드를 만드는 데 필요한 값 */
export interface RoundSpec {
  size: BoardSize;
  mode: ScoreMode;
  memorizeSec: number;
  solveSec: number;
}

export function roundSpecs(s: Settings): RoundSpec[] {
  return DIFFICULTIES[s.difficulty].rounds.map((size) => ({
    size,
    mode: s.mode,
    memorizeSec: s.memorizeSec,
    solveSec: s.solveSec,
  }));
}

export function isOdd(size: BoardSize): boolean {
  return size % 2 === 1;
}

export function modeTitle(mode: ScoreMode): string {
  return MODES.find((m) => m.id === mode)!.title;
}

export function sizeLabel(size: BoardSize): string {
  return `${size}x${size}`;
}

export function difficultyLabel(d: Difficulty): string {
  return `난이도 ${DIFFICULTIES[d].label}`;
}

export function roundsLabel(d: Difficulty): string {
  return DIFFICULTIES[d].rounds.map(sizeLabel).join(' → ');
}

/** 가로 알파벳 a~f */
export function columnLabel(col: number): string {
  return String.fromCharCode(97 + col);
}

/** 카드 위치: 가로 알파벳 + 세로 숫자 (왼쪽 위가 a1) */
export function positionLabel(index: number, size: BoardSize): string {
  return columnLabel(index % size) + String(Math.floor(index / size) + 1);
}
