import { difficultyLabel, modeTitle, sizeLabel } from '../config';
import { artName } from '../fruits';
import type { MatchResult } from '../game';
import { recordBest } from '../storage';
import { miniTile } from './card';
import { icons } from './icons';
import type { AppContext } from './types';

const MESSAGES = { 3: '다 찾았어요!', 2: '정말 잘했어요!', 1: '다음엔 더 많이 찾을 수 있어요!' } as const;

export function resultScreen(result: MatchResult) {
  return (root: HTMLElement, ctx: AppContext) => {
    const s = ctx.settings;
    const { isNew } = recordBest(s.difficulty, s.mode, result.score);
    const sizes = [104, 136, 104];

    const roundRows = result.rounds.map((r, i) => `
      <li class="round-row">
        <span class="round-name">${i + 1}라운드 <small>${sizeLabel(r.size)}</small></span>
        ${r.missions.length ? `<span class="round-minis">${r.missions.map((f) => {
          const found = r.missionsFound.includes(f);
          return `<span aria-label="${artName(f)} ${found ? '찾음' : '못 찾음'}">${miniTile(f, { found, dim: !found })}</span>`;
        }).join('')}</span>` : `<span class="round-pairs">짝 ${r.pairsFound} / ${r.pairsTotal}</span>`}
        <span class="round-why">${r.reason === 'cleared' ? '다 찾음' : '시간 끝'}</span>
        <span class="round-score"><b>${r.score}</b> / ${r.maxScore}점</span>
      </li>`).join('');

    root.innerHTML = `
      <main class="screen result">
        <div class="result-card">
          ${isNew ? '<span class="new-record">새 기록!</span>' : ''}
          <span class="chip">${difficultyLabel(s.difficulty)} · ${modeTitle(s.mode)} · ${result.rounds.length}라운드 합계</span>
          <div class="stars" role="img" aria-label="별 3개 중 ${result.stars}개">
            ${sizes.map((size, i) => icons.bigStar(i < result.stars, size)).join('')}
          </div>
          <h1 class="result-title">${MESSAGES[result.stars]}</h1>
          <p class="result-score"><b>${result.score}</b><span class="unit">점</span><span class="of"> / ${result.maxScore}점</span></p>
          <ol class="round-list">${roundRows}</ol>
          <div class="stat-row">
            <div class="stat">
              <span class="stat-label">찾은 짝</span>
              <span class="stat-value"><b class="good">${result.pairsFound}</b> / ${result.pairsTotal}</span>
            </div>
            <div class="stat">
              <span class="stat-label">걸린 시간</span>
              <span class="stat-value">${result.elapsedSec}초</span>
            </div>
          </div>
          <div class="result-actions">
            <button type="button" class="btn btn-primary btn-lg" data-act="again">${icons.replay}다시 하기</button>
            <button type="button" class="btn btn-ghost btn-lg" data-act="settings">설정 바꾸기</button>
          </div>
          <button type="button" class="link-btn" data-act="home">${icons.home}처음으로</button>
        </div>
      </main>
    `;

    const onClick = (e: Event) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'again') ctx.goGame();
      else if (act === 'settings') ctx.goSettings();
      else if (act === 'home') ctx.goHome();
    };
    root.addEventListener('click', onClick);
    root.querySelector<HTMLElement>('[data-act="again"]')?.focus();
    return () => root.removeEventListener('click', onClick);
  };
}
