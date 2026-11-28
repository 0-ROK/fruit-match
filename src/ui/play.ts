import { ROUND_BREAK_SEC, columnLabel, difficultyLabel, positionLabel, roundSpecs, sizeLabel } from '../config';
import { play } from '../feedback';
import { artName } from '../fruits';
import { Game, summarizeMatch, type Card, type GameEvent, type GameResult } from '../game';
import { cardMarkup, miniTile } from './card';
import { icons } from './icons';
import type { Screen } from './types';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const playScreen: Screen = (root, ctx) => {
  const s = ctx.settings;
  const specs = roundSpecs(s);
  const hasMissions = s.mode !== 'basic';
  const results: GameResult[] = [];
  let roundIdx = 0;
  let game!: Game;

  root.innerHTML = `
    <main class="screen game" data-phase="memorize">
      <div class="board-wrap">
        <div class="board" role="group" aria-label="카드 판"></div>
      </div>
      <aside class="panel">
        <div class="panel-top">
          <span class="chip round-chip"></span>
          <button type="button" class="round-btn" data-act="pause" aria-label="일시 정지">${icons.pause}</button>
        </div>
        <section class="tile timer-tile">
          <div class="memo-view">
            <span class="memo-title">잘 보고 외워요!</span>
            <span class="ring"><span class="ring-in"><b class="memo-num">0</b><small>초</small></span></span>
            <span class="memo-note">곧 카드가 모두 뒤집혀요.<br>그때부터 시간이 흘러요.</span>
          </div>
          <div class="time-view">
            <span class="tile-label">${icons.clock}남은 시간 <span class="tag-paused">멈춤</span><span class="tag-hurry">서둘러요!</span></span>
            <span class="big-num"><b class="time-num">0</b><small>초</small></span>
            <span class="bar"><span class="bar-fill"></span></span>
          </div>
        </section>
        <section class="tile score-tile">
          <span class="score-main">
            <span class="tile-label">이번 라운드</span>
            <span class="big-num score"><b class="score-num">0</b><small>점</small></span>
          </span>
          <span class="score-side">
            <span>찾은 짝 <b class="pairs-num">0</b> / <span class="pairs-total">0</span></span>
            <span class="total-line">합계 <b class="total-num">0</b>점</span>
          </span>
        </section>
        ${hasMissions ? `
          <section class="tile mission-tile">
            <span class="mission-head">
              <span class="tile-title">미션 과일</span>
              <span class="tag-orange">${s.mode === 'bonus' ? '찾으면 2점' : '이것만 점수!'}</span>
            </span>
            <span class="mission-row"></span>
            <span class="mission-wait">외우기가 끝나면 알려줘요</span>
          </section>` : ''}
        <p class="message" aria-live="polite"></p>
      </aside>

      <div class="overlay intro-overlay" role="dialog" aria-modal="true" aria-labelledby="intro-title">
        <div class="sheet">
          <h2 id="intro-title" class="sheet-title">미션 과일이에요!</h2>
          <p class="sheet-sub">${s.mode === 'bonus' ? '이 과일 짝을 찾으면 2점이에요.' : '이 과일 짝만 점수를 받아요.'} 어디 있었는지 기억나요?</p>
          <div class="intro-row"></div>
          <button type="button" class="btn btn-primary btn-lg" data-act="intro">알겠어요!</button>
        </div>
      </div>

      <div class="overlay break-overlay" role="dialog" aria-modal="true" aria-labelledby="break-title">
        <div class="sheet">
          <h2 id="break-title" class="sheet-title"><span class="break-round">1</span>라운드 끝!</h2>
          <p class="break-score"><b class="break-points">0</b>점</p>
          <p class="sheet-sub">다음은 <b class="break-next">4x4</b> 판이에요</p>
          <span class="break-count" aria-live="polite">3</span>
        </div>
      </div>

      <div class="overlay pause-overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title">
        <div class="sheet">
          <h2 id="pause-title" class="sheet-title">잠깐 쉬어요</h2>
          <p class="sheet-sub">카드는 가려 두었어요. 시간도 멈췄어요.</p>
          <button type="button" class="btn btn-primary btn-lg" data-act="resume">${icons.play}계속하기</button>
          <div class="sheet-row">
            <button type="button" class="btn btn-ghost" data-act="settings">판 바꾸기</button>
            <button type="button" class="btn btn-ghost" data-act="home">처음으로</button>
          </div>
        </div>
      </div>
    </main>
  `;

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const screen = $('.game');
  const boardEl = $('.board');
  const chip = $('.round-chip');
  const memoNum = $('.memo-num');
  const ring = $('.ring');
  const timeNum = $('.time-num');
  const barFill = $('.bar-fill');
  const scoreNum = $('.score-num');
  const pairsNum = $('.pairs-num');
  const pairsTotal = $('.pairs-total');
  const totalNum = $('.total-num');
  const messageEl = $('.message');
  const introRow = $('.intro-row');
  const breakCount = $('.break-count');
  let cardEls: HTMLButtonElement[] = [];
  let missionSlots: HTMLElement[] = [];

  let message = '';
  let messageTone = '';
  const say = (text: string, tone = '') => {
    message = text;
    messageTone = tone;
  };
  const setText = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };

  /** 라운드 시작: 판과 미션 칸을 새로 그린다 */
  const startRound = (i: number) => {
    roundIdx = i;
    game = new Game(specs[i]);
    const n = game.spec.size;
    boardEl.style.setProperty('--n', String(n));
    boardEl.innerHTML = `
      <span class="axis axis-corner" aria-hidden="true"></span>
      ${Array.from({ length: n }, (_, col) => `<span class="axis axis-x" aria-hidden="true">${columnLabel(col)}</span>`).join('')}
      ${game.cards.map((c) => `
        ${c.index % n === 0 ? `<span class="axis axis-y" aria-hidden="true">${c.index / n + 1}</span>` : ''}
        <button type="button" class="card${c.special ? ` is-special special-${c.special}` : ''}" data-i="${c.index}">
          ${cardMarkup(c.special ?? c.fruit!, positionLabel(c.index, n))}
        </button>`).join('')}
    `;
    cardEls = Array.from(boardEl.querySelectorAll<HTMLButtonElement>('.card'));
    setText(chip, `${difficultyLabel(s.difficulty)} · ${i + 1}/${specs.length} 라운드 · ${sizeLabel(n)}`);
    setText(pairsTotal, String(game.pairsTotal));
    if (hasMissions) {
      const row = $('.mission-row');
      row.innerHTML = game.missions.map((f) => `<span class="mission-slot" data-fruit="${f}" aria-label="${artName(f)}">${miniTile(f)}</span>`).join('');
      missionSlots = Array.from(row.querySelectorAll<HTMLElement>('.mission-slot'));
      introRow.innerHTML = game.missions.map((f) => `<span aria-label="${artName(f)}">${miniTile(f)}</span>`).join('');
    }
    message = '';
    screen.classList.remove('is-break');
    update();
  };

  const cardLabel = (c: Card, shown: boolean) => {
    const pos = positionLabel(c.index, game.spec.size);
    const name = artName(c.special ?? c.fruit!);
    if (!shown) return `${pos}, 덮인 카드`;
    if (c.state === 'matched') return `${pos}, ${name}, 짝 찾음`;
    if (c.state === 'cleared') return `${pos}, ${name}, 짝 찾음, 0점`;
    return `${pos}, ${name}`;
  };

  const previousTotal = () => results.reduce((t, r) => t + r.score, 0);

  const update = () => {
    screen.dataset.phase = game.phase;
    screen.classList.toggle('is-paused', game.paused);
    screen.classList.toggle('is-hint', game.hintActive);
    screen.classList.toggle('is-warn', game.warning);
    screen.classList.toggle('is-locked', !game.canFlip);
    screen.classList.toggle('missions-hidden', !game.missionsRevealed);

    for (const c of game.cards) {
      const el = cardEls[c.index];
      const peek = game.hintActive && c.state === 'down';
      const shown = game.phase === 'memorize' || c.state !== 'down' || peek;
      el.classList.toggle('is-up', shown);
      el.classList.toggle('is-peek', peek);
      el.classList.toggle('is-matched', c.state === 'matched');
      el.classList.toggle('is-cleared', c.state === 'cleared');
      el.classList.toggle('is-used', c.state === 'used');
      el.classList.toggle('is-flipped', c.state === 'up');
      // 미션 표시는 암기 중에 숨긴다.
      el.classList.toggle('is-mission', c.mission && shown && game.missionsRevealed);
      el.setAttribute('aria-disabled', String(!(game.canFlip && c.state === 'down')));
      const label = cardLabel(c, shown);
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    }

    setText(memoNum, String(Math.max(0, Math.ceil(game.memorizeMs / 1000))));
    ring.style.setProperty('--p', `${(game.memorizeMs / game.memorizeTotalMs) * 100}%`);
    setText(timeNum, String(game.remainingSec));
    barFill.style.width = `${(game.remainingMs / game.totalMs) * 100}%`;
    setText(scoreNum, String(game.score));
    setText(pairsNum, String(game.pairsFound));
    setText(totalNum, String(previousTotal() + game.score));
    for (const slot of missionSlots) {
      slot.querySelector('.mini')!.classList.toggle('is-found', game.missionsFound.includes(slot.dataset.fruit as never));
    }

    if (game.phase === 'memorize') say('외우는 동안에는 카드를 누를 수 없어요');
    else if (game.phase === 'intro') say('미션 과일을 확인해요');
    else if (game.phase === 'playing' && !message) say('같은 과일 두 장을 찾아요!');
    setText(messageEl, message);
    messageEl.dataset.tone = messageTone;
  };

  const floatBadge = (index: number, text: string) => {
    const badge = document.createElement('span');
    badge.className = 'float-badge';
    badge.textContent = text;
    cardEls[index].append(badge);
    window.setTimeout(() => badge.remove(), 1100);
  };

  const pulse = (el: HTMLElement, cls: string, ms: number) => {
    if (reduceMotion()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    window.setTimeout(() => el.classList.remove(cls), ms);
  };

  // 라운드 사이 카운트다운 (남은 ms, 없으면 null)
  let breakMs: number | null = null;
  let endTimer = 0;

  const finishRound = () => {
    results.push(game.result());
    if (roundIdx + 1 < specs.length) {
      endTimer = window.setTimeout(() => {
        $('.break-round').textContent = String(roundIdx + 1);
        $('.break-points').textContent = String(game.score);
        $('.break-next').textContent = sizeLabel(specs[roundIdx + 1].size);
        breakMs = ROUND_BREAK_SEC * 1000;
        breakCount.textContent = String(ROUND_BREAK_SEC);
        screen.classList.add('is-break');
      }, 900);
    } else {
      endTimer = window.setTimeout(() => ctx.goResult(summarizeMatch(results)), 1200);
    }
  };

  const handle = (events: GameEvent[]) => {
    for (const ev of events) {
      switch (ev.type) {
        case 'memorizeEnd':
          play('flip', s);
          if (game.phase === 'intro') {
            play('star', s);
            window.setTimeout(() => root.querySelector<HTMLElement>('[data-act="intro"]')?.focus(), 50);
          } else {
            say('같은 과일 두 장을 찾아요!');
          }
          break;
        case 'flip':
          play('flip', s);
          if (game.firstIndex !== null) say('하나 더 골라요!');
          break;
        case 'match':
          if (ev.points > 0) {
            floatBadge(ev.indices[1], `+${ev.points}`);
            play(ev.mission ? 'mission' : 'match', s);
            say(ev.mission ? '미션 과일을 찾았어요!' : '짝꿍을 찾았어요!', 'good');
          } else {
            play('flip', s);
            say('짝은 맞지만 미션 과일이 아니에요');
          }
          break;
        case 'mismatch':
          for (const i of ev.indices) pulse(cardEls[i], 'wobble', 500);
          play('mismatch', s);
          say('아쉬워요, 다시 해봐요!');
          break;
        case 'mismatchEnd':
          say('같은 과일 두 장을 찾아요!');
          break;
        case 'star':
          play('star', s);
          say('별 힌트! 잘 봐요', 'star');
          break;
        case 'hintEnd':
          say(game.firstIndex !== null ? '하나 더 골라요!' : '같은 과일 두 장을 찾아요!');
          break;
        case 'bug':
          pulse(boardEl, 'shake', 400);
          floatBadge(ev.index, '-3초');
          play('bug', s);
          say('앗, 벌레! 3초 줄었어요', 'warn');
          break;
        case 'warn':
          play('warn', s);
          break;
        case 'end':
          play('end', s);
          say(ev.reason === 'cleared' ? '다 찾았어요!' : '시간이 다 됐어요!', ev.reason === 'cleared' ? 'good' : 'warn');
          finishRound();
          break;
      }
    }
  };

  // 시간 흐름
  let raf = 0;
  let last = performance.now();
  const loop = (now: number) => {
    // 화면이 숨으면 자동으로 멈추므로(visibilitychange) 큰 간격은 프레임이 느릴 때만 생긴다.
    const dt = Math.min(1000, now - last);
    last = now;
    if (breakMs !== null) {
      if (!document.hidden) {
        breakMs -= dt;
        setText(breakCount, String(Math.max(1, Math.ceil(breakMs / 1000))));
        if (breakMs <= 0) {
          breakMs = null;
          play('tap', s);
          startRound(roundIdx + 1);
        }
      }
    } else if (game.phase !== 'ended') {
      handle(game.tick(dt));
      update();
    }
    raf = requestAnimationFrame(loop);
  };

  const onClick = (e: Event) => {
    const target = e.target as HTMLElement;
    const cardEl = target.closest<HTMLElement>('.card');
    if (cardEl && boardEl.contains(cardEl)) {
      handle(game.flip(Number(cardEl.dataset.i)));
      update();
      return;
    }
    const act = target.closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'pause') {
      game.pause();
      update();
      root.querySelector<HTMLElement>('[data-act="resume"]')?.focus();
    } else if (act === 'resume') {
      game.resume();
      last = performance.now();
      update();
    } else if (act === 'intro') {
      play('tap', s);
      game.confirmIntro();
      last = performance.now();
      say('같은 과일 두 장을 찾아요!');
      update();
    } else if (act === 'settings') {
      ctx.goSettings();
    } else if (act === 'home') {
      ctx.goHome();
    }
  };

  // 다른 앱으로 나가면 자동으로 멈춘다.
  const onVisibility = () => {
    if (document.hidden) {
      game.pause();
      update();
    } else {
      last = performance.now();
    }
  };

  root.addEventListener('click', onClick);
  document.addEventListener('visibilitychange', onVisibility);
  startRound(0);
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(endTimer);
    root.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', onVisibility);
  };
};
