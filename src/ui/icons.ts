// 선으로 그린 아이콘. 모두 장식용이라 aria-hidden.

const svg = (body: string, size = 28) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${body}</svg>`;

const stroke = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

export const icons = {
  back: svg(`<path d="M15 5l-7 7 7 7" ${stroke} stroke-width="2.6"/>`),
  pause: svg(`<path d="M8 5v14M16 5v14" ${stroke} stroke-width="3.2"/>`, 26),
  play: svg(`<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`, 34),
  clock: svg(`<path d="M12 7v5l3 2" ${stroke} stroke-width="2.4"/><circle cx="12" cy="12" r="8.5" ${stroke} stroke-width="2.4"/>`, 22),
  minus: svg(`<path d="M5 12h14" ${stroke} stroke-width="3"/>`),
  plus: svg(`<path d="M5 12h14M12 5v14" ${stroke} stroke-width="3"/>`),
  check: svg(`<path d="M5 12.5l4.5 4.5L19 7.5" ${stroke} stroke-width="3.5"/>`, 16),
  replay: svg(`<path d="M19 12a7 7 0 1 1-2.05-4.95M19 4.5V8h-3.5" ${stroke} stroke-width="2.6"/>`, 30),
  home: svg(`<path d="M4 11l8-6.5 8 6.5M6.5 9.5V19h11V9.5" ${stroke} stroke-width="2.4"/>`, 26),
  soundOn: svg(`<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z" ${stroke} stroke-width="2"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" ${stroke} stroke-width="2"/>`, 30),
  soundOff: svg(`<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z" ${stroke} stroke-width="2"/><path d="M16 9.5l5 5M21 9.5l-5 5" ${stroke} stroke-width="2"/>`, 30),
  close: svg(`<path d="M6 6l12 12M18 6L6 18" ${stroke} stroke-width="2.6"/>`, 26),
  bigStar: (filled: boolean, size: number) =>
    `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" focusable="false"><path d="M50 12L61 37L88 39L67 57L74 84L50 70L26 84L33 57L12 39L39 37Z" fill="${filled ? '#FFC233' : '#E3E9F7'}" stroke="${filled ? '#2B2D42' : '#B7C3D9'}" stroke-width="4" stroke-linejoin="round"/></svg>`,
};
