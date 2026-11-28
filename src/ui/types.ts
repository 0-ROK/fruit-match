import type { Settings } from '../config';
import type { MatchResult } from '../game';

export interface AppContext {
  readonly settings: Settings;
  updateSettings(patch: Partial<Settings>): void;
  goHome(): void;
  goSettings(): void;
  goGame(): void;
  goResult(result: MatchResult): void;
}

/** 화면을 그리고, 떠날 때 부를 정리 함수를 돌려준다. */
export type Screen = (root: HTMLElement, ctx: AppContext) => () => void;
