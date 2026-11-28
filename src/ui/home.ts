import { play } from '../feedback';
import { cardMarkup } from './card';
import { icons } from './icons';
import type { Screen } from './types';

export const homeScreen: Screen = (root, ctx) => {
  const s = ctx.settings;
  root.innerHTML = `
    <main class="screen home">
      <header class="home-top">
        <span class="chip">유초등부 기억력 놀이</span>
        <button type="button" class="round-btn" data-act="sound" aria-pressed="${s.sound}" aria-label="${s.sound ? '소리 켜짐' : '소리 꺼짐'}">
          ${s.sound ? icons.soundOn : icons.soundOff}
        </button>
      </header>
      <div class="home-body">
        <div class="home-copy">
          <h1 class="home-title"><span>과일</span><span class="accent">짝꿍 찾기</span></h1>
          <p class="home-sub">같은 과일 두 장을 찾아<br>카드를 뒤집어요!</p>
          <div class="home-actions">
            <button type="button" class="btn btn-primary btn-xl" data-act="start">${icons.play}시작하기</button>
            <button type="button" class="btn btn-ghost" data-act="how">어떻게 놀아요?</button>
          </div>
        </div>
        <div class="home-fan" aria-hidden="true">
          <span class="fan-card card is-static" style="--x:6%;--y:4%;--r:-12deg">${cardMarkup('apple')}</span>
          <span class="fan-card card is-static is-up" style="--x:52%;--y:0%;--r:9deg">${cardMarkup('strawberry')}</span>
          <span class="fan-card card is-static is-up is-matched" style="--x:2%;--y:50%;--r:7deg">${cardMarkup('grape')}</span>
          <span class="fan-card card is-static is-up is-matched" style="--x:50%;--y:48%;--r:-6deg">${cardMarkup('grape')}</span>
        </div>
      </div>
      <dialog class="how" aria-labelledby="how-title">
        <h2 id="how-title">어떻게 놀아요?</h2>
        <ol>
          <li>처음에 카드를 모두 보여줘요. 잘 보고 외워요.</li>
          <li>카드가 뒤집히면 두 장씩 눌러요.</li>
          <li>같은 과일이면 짝꿍! 점수를 받아요.</li>
          <li>다른 과일이면 다시 덮여요. 괜찮아요, 또 해봐요.</li>
          <li>시간이 다 되기 전에 짝을 많이 찾아요.</li>
        </ol>
        <p class="how-note">가운데 <b>별</b> 카드는 모든 카드를 잠깐 보여주고, <b>벌레</b> 카드는 시간을 3초 줄여요.</p>
        <form method="dialog"><button class="btn btn-primary">알겠어요!</button></form>
      </dialog>
    </main>
  `;

  const dialog = root.querySelector<HTMLDialogElement>('dialog.how')!;
  const onClick = (e: Event) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'start') {
      play('tap', ctx.settings);
      ctx.goSettings();
    } else if (act === 'how') {
      dialog.showModal();
    } else if (act === 'sound') {
      ctx.updateSettings({ sound: !ctx.settings.sound });
      ctx.goHome();
    }
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
};
