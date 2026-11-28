// 과일 18종과 특수 카드 2종의 그림. 100x100 좌표의 레이어를 순서대로 그린다.

export type FruitId =
  | 'apple' | 'banana' | 'strawberry' | 'grape' | 'watermelon' | 'tangerine'
  | 'peach' | 'cherry' | 'pineapple' | 'kiwi' | 'lemon' | 'pear'
  | 'mango' | 'blueberry' | 'melon' | 'coconut' | 'tomato' | 'greenapple';

export type ArtId = FruitId | 'star' | 'bug';

interface Layer { d: string; fill: string; stroke: string; sw: number }

const INK = '#2B2D42';
const LEAF = '#5BBF4A';
const SHINE = 'rgba(255,255,255,0.6)';

const c = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const el = (x: number, y: number, rx: number, ry: number) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const dots = (pts: [number, number][], r: number) => pts.map(([x, y]) => c(x, y, r)).join('');
const L = (d: string, fill = 'none', stroke = 'none', sw?: number): Layer => ({
  d, fill, stroke, sw: sw ?? (stroke !== 'none' ? 3 : 0),
});

const APPLE = 'M50 34C38 24 18 28 18 52C18 74 34 88 44 86C47 85 53 85 56 86C66 88 82 74 82 52C82 28 62 24 50 34Z';

const ART: Record<ArtId, { name: string; layers: Layer[] }> = {
  apple: { name: '사과', layers: [L(APPLE, '#F0453A', INK), L(el(32, 52, 5, 9), SHINE), L('M50 34C50 26 52 20 56 14', 'none', INK, 4), L('M53 26C58 16 70 14 74 18C70 26 60 30 53 26Z', LEAF, INK)] },
  greenapple: { name: '청사과', layers: [L(APPLE, '#9BD44A', INK), L(el(32, 52, 5, 9), SHINE), L('M50 34C50 26 52 20 56 14', 'none', INK, 4), L('M53 26C58 16 70 14 74 18C70 26 60 30 53 26Z', '#2F8F3A', INK)] },
  banana: { name: '바나나', layers: [L('M22 30C14 64 36 90 76 82C86 80 88 72 80 70C56 68 40 54 34 30C33 24 23 24 22 30Z', '#FFD43B', INK), L('M30 42C36 60 50 72 72 76', 'none', '#E0A800', 2.5), L('M22 30L19 21L27 20L28 28Z', '#8D6E3F', INK, 2.5)] },
  strawberry: { name: '딸기', layers: [L('M50 88C30 80 16 58 20 42C24 30 40 30 50 34C60 30 76 30 80 42C84 58 70 80 50 88Z', '#F03E5A', INK), L(dots([[36, 48], [50, 46], [64, 48], [42, 60], [58, 60], [50, 72], [33, 62], [67, 62]], 2.2), '#FFE066'), L('M30 34L38 22L46 30L50 18L54 30L62 22L70 34C60 38 40 38 30 34Z', '#4CAF50', INK, 2.5), L('M50 20L50 12', 'none', INK, 3)] },
  grape: { name: '포도', layers: [L(c(32, 38, 10) + c(50, 38, 10) + c(68, 38, 10), '#8E5CD9', INK), L(c(41, 55, 10) + c(59, 55, 10), '#8E5CD9', INK), L(c(50, 72, 10), '#8E5CD9', INK), L('M50 28L52 16', 'none', INK, 4), L('M52 20C60 12 72 14 76 20C68 26 58 26 52 20Z', LEAF, INK), L(dots([[28, 35], [46, 35], [37, 52], [55, 52], [46, 69]], 2.4), SHINE)] },
  watermelon: { name: '수박', layers: [L('M10 30A40 40 0 0 0 90 30Z', '#3FA34D', INK), L('M15 30A35 35 0 0 0 85 30Z', '#E9F9E0'), L('M19 30A31 31 0 0 0 81 30Z', '#FF5A5F'), L(dots([[36, 42], [50, 48], [64, 42], [43, 54], [57, 54]], 2.4), INK), L('M10 30H90', 'none', INK, 3)] },
  tangerine: { name: '귤', layers: [L(c(50, 56, 30), '#FF922B', INK), L(el(38, 46, 5, 8), SHINE), L('M50 26L50 19', 'none', INK, 4), L('M50 24C56 14 68 12 74 16C68 24 58 26 50 24Z', LEAF, INK), L(dots([[60, 50], [66, 60], [56, 66], [44, 70]], 1.4), '#E8741A')] },
  peach: { name: '복숭아', layers: [L('M50 30C30 24 16 40 18 58C20 76 36 86 50 86C64 86 80 76 82 58C84 40 70 24 50 30Z', '#FFA8A8', INK), L('M50 32C42 46 44 70 50 84', 'none', '#E8787A', 2.5), L(el(32, 54, 5, 9), SHINE), L('M50 30C44 18 32 16 26 20C32 28 42 32 50 30Z', LEAF, INK)] },
  cherry: { name: '체리', layers: [L('M34 58C38 38 48 24 58 14M64 56C63 40 61 26 58 14', 'none', INK, 3), L(c(34, 70, 14) + c(64, 68, 14), '#E03131', INK), L('M58 14C66 6 78 8 82 14C74 20 64 20 58 14Z', LEAF, INK), L(dots([[28, 65], [58, 63]], 3.5), SHINE)] },
  pineapple: { name: '파인애플', layers: [L('M40 38L33 14L45 25L50 6L55 25L67 14L60 38Z', '#3E9B3A', INK), L(el(50, 63, 22, 27), '#FFC233', INK), L('M38 50l4 4l4-4M54 50l4 4l4-4M30 62l4 4l4-4M46 62l4 4l4-4M62 62l4 4l4-4M38 74l4 4l4-4M54 74l4 4l4-4', 'none', '#D98E04', 2.5)] },
  kiwi: { name: '키위', layers: [L(c(50, 50, 34), '#8D6E3F', INK), L(c(50, 50, 29), '#9BD44A'), L(c(50, 50, 10), '#F4F9E1'), L(dots([[67, 50], [62, 62], [50, 67], [38, 62], [33, 50], [38, 38], [50, 33], [62, 38]], 2.2), INK)] },
  lemon: { name: '레몬', layers: [L('M10 54L18 48C22 34 36 28 50 28C64 28 78 34 82 48L90 54L82 60C78 74 64 80 50 80C36 80 22 74 18 60Z', '#FFE066', INK), L(el(36, 48, 4, 7), SHINE), L('M56 29C62 18 74 16 78 20C74 28 64 32 56 29Z', LEAF, INK)] },
  pear: { name: '배', layers: [L(el(50, 57, 31, 29), '#E9C46A', INK), L(dots([[40, 50], [58, 46], [50, 64], [64, 62], [38, 68], [62, 76]], 1.7), '#B08A3E'), L(el(36, 50, 5, 8), SHINE), L('M50 28L53 16', 'none', INK, 4), L('M53 20C60 12 72 12 76 16C70 24 60 24 53 20Z', LEAF, INK)] },
  mango: { name: '망고', layers: [L('M26 72C12 52 24 24 50 20C74 16 88 34 82 56C76 76 46 90 26 72Z', '#FFB627', INK), L('M62 24C76 26 84 40 80 54C72 44 64 36 62 24Z', '#FF7A59'), L(el(36, 52, 5, 9), SHINE), L('M50 20C46 10 36 8 30 12C36 20 44 22 50 20Z', LEAF, INK)] },
  blueberry: { name: '블루베리', layers: [L(c(50, 36, 17), '#4C6EF5', INK), L(c(34, 62, 17) + c(66, 62, 17), '#4C6EF5', INK), L('M46 32l8 8M54 32l-8 8M30 58l8 8M38 58l-8 8M62 58l8 8M70 58l-8 8', 'none', '#1E2F8F', 2.5), L(dots([[42, 30], [26, 56], [58, 56]], 3), SHINE)] },
  melon: { name: '멜론', layers: [L(c(50, 54, 32), '#B5E48C', INK), L('M24 44C40 52 60 52 76 44M22 62C40 70 60 70 78 62M38 25C30 40 30 70 40 84M62 25C70 40 70 70 60 84', 'none', '#6FA83A', 2), L('M44 22H56M50 22V14', 'none', INK, 4)] },
  coconut: { name: '코코넛', layers: [L(c(50, 50, 33), '#8B5E3C', INK), L(c(50, 50, 26), '#FFFDF5'), L(c(50, 50, 18), 'none', '#E6D5BC', 2.5), L('M26 28l-4-4M74 28l4-4M20 52h-5M80 52h5', 'none', '#5E3B22', 2.5)] },
  tomato: { name: '토마토', layers: [L(el(50, 58, 32, 27), '#FA5252', INK), L(el(36, 52, 5, 8), SHINE), L('M36 34L44 33L40 25L50 30L60 25L56 33L64 34L50 39Z', '#4CAF50', INK, 2.5), L('M50 30L50 20', 'none', INK, 3)] },
  star: { name: '별', layers: [L('M50 12L61 37L88 39L67 57L74 84L50 70L26 84L33 57L12 39L39 37Z', '#FFC233', INK), L(el(40, 48, 4, 7), SHINE), L('M84 12v10M79 17h10', 'none', '#F2A900', 3)] },
  bug: { name: '벌레', layers: [L(c(26, 64, 12) + c(45, 62, 13), '#8BC34A', INK), L(c(66, 52, 16), '#A9DB6C', INK), L('M60 37L55 26M72 37L77 26', 'none', INK, 3), L(dots([[61, 48], [71, 48]], 2.6), INK), L('M60 57C64 62 68 62 72 57', 'none', INK, 2.5), L(dots([[55, 26], [77, 26]], 3.2), '#FF8A3D')] },
};

/** 청사과는 사과와 헷갈리지 않게 6x6에서만 쓴다. */
export const BASE_FRUITS: FruitId[] = [
  'apple', 'banana', 'strawberry', 'grape', 'watermelon', 'tangerine', 'peach', 'cherry', 'pineapple',
  'kiwi', 'lemon', 'pear', 'mango', 'blueberry', 'melon', 'coconut', 'tomato',
];
export const ALL_FRUITS: FruitId[] = [...BASE_FRUITS, 'greenapple'];

export function artName(id: ArtId): string {
  return ART[id].name;
}

/** 장식용 SVG 문자열 (상수 데이터로만 만든다) */
export function artSvg(id: ArtId): string {
  const paths = ART[id].layers
    .map((l) => `<path d="${l.d}" fill="${l.fill}" stroke="${l.stroke}" stroke-width="${l.sw}" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${paths}</svg>`;
}
