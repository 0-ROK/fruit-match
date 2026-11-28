import {
  BOARDS, DIFFICULTIES, DIFFICULTY_LIST, MODES, TIME_RULES, clampTime, difficultyLabel, modeTitle, roundsLabel,
  type BoardSize, type Difficulty, type ScoreMode, type TimeKind,
} from '../config';
import { play } from '../feedback';
import { miniTile } from './card';
import { icons } from './icons';
import type { Screen } from './types';

const dots = (n: BoardSize) => `<span class="size-dots" style="--n:${n}">${'<i></i>'.repeat(n * n)}</span>`;

export const settingsScreen: Screen = (root, ctx) => {
  const stepper = (kind: TimeKind, value: number) => {
    const t = TIME_RULES[kind];
    return `
      <div class="stepper">
        <button type="button" class="step-btn" data-act="time" data-kind="${kind}" data-v="-${t.step}" data-focus="${kind}-minus" aria-label="${t.label} ${t.step}초 줄이기" ${value <= t.min ? 'disabled' : ''}>${icons.minus}</button>
        <span class="stepper-value" aria-live="polite">
          <span class="stepper-label">${t.label}</span>
          <span class="stepper-num">${value}초</span>
          <span class="opt-desc">기본 ${t.def}초 · ${t.min}~${t.max}초</span>
        </span>
        <button type="button" class="step-btn" data-act="time" data-kind="${kind}" data-v="${t.step}" data-focus="${kind}-plus" aria-label="${t.label} ${t.step}초 늘리기" ${value >= t.max ? 'disabled' : ''}>${icons.plus}</button>
      </div>`;
  };

  const render = () => {
    const s = ctx.settings;
    root.innerHTML = `
      <main class="screen settings">
        <header class="settings-top">
          <button type="button" class="round-btn" data-act="back" aria-label="처음으로">${icons.back}</button>
          <h1 class="screen-title">어떻게 놀까요?</h1>
        </header>
        <div class="settings-grid">
          <div class="settings-col">
            <section class="group" aria-labelledby="g-level">
              <h2 id="g-level" class="group-title">난이도 <small>두 라운드를 해요</small></h2>
              <div class="level-row">
                ${DIFFICULTY_LIST.map((d) => {
                  const [r1, r2] = DIFFICULTIES[d].rounds;
                  return `
                  <button type="button" class="opt level-opt" data-act="level" data-v="${d}" data-focus="level-${d}" aria-pressed="${s.difficulty === d}">
                    <span class="level-name">${difficultyLabel(d)}</span>
                    <span class="level-rounds">${dots(r1)}<span class="level-arrow" aria-hidden="true">→</span>${dots(r2)}</span>
                    <span class="level-sizes">${roundsLabel(d)}</span>
                    <span class="opt-desc">${BOARDS[r1].pairs}쌍 → ${BOARDS[r2].pairs}쌍</span>
                  </button>`;
                }).join('')}
              </div>
            </section>
            <section class="group" aria-labelledby="g-mode">
              <h2 id="g-mode" class="group-title">점수 방법 <small>미션 과일은 외우기가 끝나면 알려줘요</small></h2>
              <div class="mode-list">
                ${MODES.map((m) => `
                  <button type="button" class="opt mode-opt" data-act="mode" data-v="${m.id}" data-focus="mode-${m.id}" aria-pressed="${s.mode === m.id}">
                    <span class="radio" aria-hidden="true"></span>
                    <span class="mode-name">${m.title}</span>
                    <span class="opt-desc">${m.desc}</span>
                  </button>`).join('')}
              </div>
            </section>
          </div>
          <div class="settings-col">
            <section class="group" aria-labelledby="g-time">
              <h2 id="g-time" class="group-title">시간 <small>라운드마다 똑같이</small></h2>
              <div class="stepper-list">
                ${stepper('memorize', s.memorizeSec)}
                ${stepper('solve', s.solveSec)}
              </div>
            </section>
            <section class="group" aria-labelledby="g-special">
              <h2 id="g-special" class="group-title">숨은 카드</h2>
              <div class="special-info">
                <span class="special-minis">${miniTile('star')}${miniTile('bug')}</span>
                <span class="special-text">
                  <span class="special-lead">1라운드에 별이나 벌레가 한 장 숨어 있어요</span>
                  <span class="opt-desc">별은 모든 카드를 잠깐 보여주고, 벌레는 시간을 3초 줄여요. 무엇이 어디에 있을지는 매번 달라요.</span>
                </span>
              </div>
            </section>
            <section class="group" aria-labelledby="g-fx">
              <h2 id="g-fx" class="group-title">소리와 진동</h2>
              <div class="toggle-row">
                <button type="button" class="toggle" data-act="sound" data-focus="sound" aria-pressed="${s.sound}"><span>소리</span><span class="switch" aria-hidden="true"></span></button>
                <button type="button" class="toggle" data-act="vibration" data-focus="vibration" aria-pressed="${s.vibration}"><span>진동</span><span class="switch" aria-hidden="true"></span></button>
              </div>
            </section>
          </div>
        </div>
        <footer class="start-bar">
          <span class="summary">${difficultyLabel(s.difficulty)} · ${roundsLabel(s.difficulty)} · ${modeTitle(s.mode)} · 암기 ${s.memorizeSec}초 · 푸는 시간 ${s.solveSec}초</span>
          <button type="button" class="btn btn-primary btn-lg" data-act="start">시작!</button>
        </footer>
      </main>
    `;
  };

  const onClick = (e: Event) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!btn || btn.disabled) return;
    const s = ctx.settings;
    const v = btn.dataset.v ?? '';
    switch (btn.dataset.act) {
      case 'back':
        ctx.goHome();
        return;
      case 'start':
        play('tap', s);
        ctx.goGame();
        return;
      case 'level':
        ctx.updateSettings({ difficulty: v as Difficulty });
        break;
      case 'mode':
        ctx.updateSettings({ mode: v as ScoreMode });
        break;
      case 'time': {
        const kind = btn.dataset.kind as TimeKind;
        const key = kind === 'memorize' ? 'memorizeSec' : 'solveSec';
        ctx.updateSettings({ [key]: clampTime(kind, s[key] + Number(v)) });
        break;
      }
      case 'sound':
        ctx.updateSettings({ sound: !s.sound });
        break;
      case 'vibration':
        ctx.updateSettings({ vibration: !s.vibration });
        break;
    }
    play('tap', ctx.settings);
    const focusKey = btn.dataset.focus;
    render();
    if (focusKey) {
      const next = root.querySelector<HTMLButtonElement>(`[data-focus="${focusKey}"]`);
      (next && !next.disabled ? next : root.querySelector<HTMLElement>('[data-act="start"]'))?.focus();
    }
  };

  render();
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
};
