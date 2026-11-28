// 카드 한 장의 DOM. 앞면에는 과일 그림만 있고 글자는 없다.

import { artSvg, type ArtId } from '../fruits';
import { icons } from './icons';

/** pos를 주면 뒷면 동그라미와 앞면 구석에 위치(예: b3)를 쓴다. 없으면 뒷면에 '?' */
export function cardMarkup(art: ArtId, pos?: string): string {
  const kind = art === 'star' || art === 'bug' ? ` face-${art}` : '';
  return `
    <span class="card-inner">
      <span class="card-face card-back"><span class="card-q${pos ? ' is-pos' : ''}">${pos ?? '?'}</span></span>
      <span class="card-face card-front${kind}">${artSvg(art)}${pos ? `<span class="card-pos">${pos}</span>` : ''}</span>
    </span>
    <span class="card-pill">미션</span>
    <span class="card-check">${icons.check}</span>
  `;
}

/** 그림만 보이는 작은 타일 (미션 표시, 설정, 결과에서 사용) */
export function miniTile(art: ArtId, opts: { found?: boolean; dim?: boolean } = {}): string {
  const cls = ['mini', opts.found ? 'is-found' : '', opts.dim ? 'is-dim' : '', art === 'star' || art === 'bug' ? `face-${art}` : '']
    .filter(Boolean)
    .join(' ');
  return `<span class="${cls}">${artSvg(art)}<span class="mini-check">${icons.check}</span></span>`;
}
