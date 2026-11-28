// 기기에만 저장한다. 저장소를 못 쓰는 환경(사생활 보호 모드 등)에서도 게임은 그대로 돈다.

import { DEFAULT_SETTINGS, DIFFICULTY_LIST, MODES, clampTime, type Difficulty, type ScoreMode, type Settings } from './config';

const SETTINGS_KEY = 'fruit-match:settings:v2';
const bestKey = (d: Difficulty, mode: ScoreMode) => `fruit-match:best:v2:${d}:${mode}`;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* 저장하지 못해도 괜찮다 */
  }
}

export function loadSettings(): Settings {
  const raw = read(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const v = JSON.parse(raw) as Partial<Settings>;
    return {
      difficulty: DIFFICULTY_LIST.includes(v.difficulty as Difficulty) ? (v.difficulty as Difficulty) : DEFAULT_SETTINGS.difficulty,
      mode: MODES.some((m) => m.id === v.mode) ? (v.mode as ScoreMode) : DEFAULT_SETTINGS.mode,
      memorizeSec: clampTime('memorize', Number(v.memorizeSec ?? DEFAULT_SETTINGS.memorizeSec)),
      solveSec: clampTime('solve', Number(v.solveSec ?? DEFAULT_SETTINGS.solveSec)),
      sound: v.sound ?? true,
      vibration: v.vibration ?? true,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  write(SETTINGS_KEY, JSON.stringify(s));
}

/** 난이도·점수 방법별 총점 최고 기록. 갱신했으면 isNew */
export function recordBest(d: Difficulty, mode: ScoreMode, score: number): { best: number; isNew: boolean } {
  const prev = Number(read(bestKey(d, mode)) ?? '') || 0;
  if (score > prev) {
    write(bestKey(d, mode), String(score));
    return { best: score, isNew: true };
  }
  return { best: prev, isNew: false };
}
