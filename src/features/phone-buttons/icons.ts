// The little pictures on the phone buttons, drawn on a 24 x 24 grid. Lines by default; F(...) is a filled shape.
const F = (d: string): string => `<path d='${d}' fill='#000' stroke='none'/>`, P = (d: string): string => `<path d='${d}'/>`, O = (x: number, y: number, r: number): string => `<circle cx='${x}' cy='${y}' r='${r}'/>`;
const arrow = (turn: number): string => `<g transform='rotate(${turn} 12 12)'>${F('M15.8 4.2c1-.9 2.4-.2 2.4 1.1v13.4c0 1.3-1.4 2-2.4 1.1L7.4 13.1c-.7-.6-.7-1.6 0-2.2z')}</g>`;
const pedal = (w: number): string => `<rect x='${12 - w / 2}' y='3' width='${w}' height='18' rx='3'/>` + [7.5, 12, 16.5].map(y => P(`M${15.2 - w / 2} ${y}h${w - 6.4}`)).join('');
const bolt = F('M13.6 2 4.5 13.6h6L9.2 22l9.6-12.2h-6.2z');
const flame = F('M12.6 1.8c.6 3.4 5.9 6 5.9 12A6.5 6.5 0 0 1 12 20.5a6.5 6.5 0 0 1-6.5-6.7c0-2.7 1.5-4.5 2.8-6 .3 1.7 1 2.5 1.9 2.9-.2-3.5.4-6.7 2.4-8.9z');
const PIC: Record<string, string> = {
  left: arrow(0), right: arrow(180), up: arrow(90), down: arrow(-90),
  gas: pedal(11), brake: `<rect x='3' y='6' width='18' height='12' rx='3'/>` + P('M7.5 10v4M12 10v4M16.5 10v4'),
  drift: F('M9.5 3.5h5l1.5 5-1 6h-6l-1-6z') + P('M7 15c-3 1-4 3-3.5 6M17 15c-3 1-4 3-3.5 6M12 16.5c-3 1-4 2.5-3.5 4.5'),
  nos: flame, use: P('M9 12V5.2a1.7 1.7 0 0 1 3.4 0V11M12.4 9.8a1.6 1.6 0 0 1 3.2 0V12M15.6 11a1.6 1.6 0 0 1 3.2 0v4.5c0 3.6-2.3 6-5.8 6-3 0-4.3-1.3-5.7-3.6L4.8 14c-.9-1.6 1-2.9 2.3-1.7L9 14.2'),
  zap: bolt, horn: F('M3 9.5h4L15 4.5v15l-8-5H3z') + P('M18 9c1 1.8 1 4.2 0 6M20.5 6.5c2 3.3 2 7.7 0 11'),
  gun: O(12, 12, 7.5) + P('M12 1.8v5M12 17.2v5M1.8 12h5M17.2 12h5'), missile: F('M21.5 2.5c-5-.3-8.6 1.3-11.3 4.5l-4.7.6-3 3.4 4.5.8 5.2 5.2.8 4.5 3.4-3 .6-4.7c3.2-2.7 4.8-6.3 4.5-11.3z') + P('M5.5 15.5l-3 6 6-3'),
  wheels: P('M12 2v6M12 8l-5 5M12 8l5 5') + O(7, 17, 3.5) + O(17, 17, 3.5), lock: P('M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5') + F('M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z'),
  hyper: P('M2 7h7M2 12h10M2 17h7M12 5l7 7-7 7'), walk: O(13, 3.8, 1.8) + P('M12.5 7.5l-1.5 6 3.5 3 1 5M11 13.5l-2 4-3 3.5M12.5 7.5L8 10l-1 3.5M12.5 7.5l2.5 3.5 3.5 1'),
  back: P('M9 5l-5 5 5 5M4 10h10a5.5 5.5 0 0 1 0 11h-3'), swim: O(17, 7, 2.2) + P('M4 12l6-5 4 5M2 16c2-1.5 3.3-1.5 5 0s3 1.5 5 0 3-1.5 5 0 3 1.5 5 0M2 20.5c2-1.5 3.3-1.5 5 0s3 1.5 5 0 3-1.5 5 0 3 1.5 5 0'),
  run: P('M5 5l7 7-7 7M12 5l7 7-7 7'), jump: P('M12 15V3M6.5 8.5L12 3l5.5 5.5M4 20.5c5-2.5 11-2.5 16 0'), net: P('M4 4h16l-3 16H7zM5 10h14M6 15h12M9.5 4l1 16M14.5 4l-1 16'),
  air: P('M3 21L14 10') + F('M12 5.5l6.5 6.5-2.2 2.2-6.5-6.5z') + P('M17 3l1 2M21 7l-2-1M20.5 2.5L18.5 4.5'), fire: O(12, 12, 3) + P('M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2L19 19M19 5l-2.8 2.8M7.8 16.2L5 19'),
  menu: P('M4 6.5h16M4 12h16M4 17.5h16'), cam: P('M3 8h4l2-3h6l2 3h4v11H3z') + O(12, 13, 3.6), map: P('M9 4L3 6.5v14L9 18l6 2.5 6-2.5V4l-6 2.5zM9 4v14M15 6.5v14'),
  reset: P('M4 12a8 8 0 1 0 2.5-5.8M4 3.5v5h5'), phone: `<rect x='6.5' y='2' width='11' height='20' rx='2.5'/>` + P('M10.5 18.5h3'), swap: P('M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4'),
  rewind: F('M11.5 5.5v13L2.5 12zM21 5.5v13L12 12z'), photo: `<rect x='3' y='4' width='18' height='16' rx='2'/>` + O(8.5, 9.5, 1.8) + P('M3.5 18l6-5 4 3 3-2.5 4 3.5'), replay: `<rect x='2.5' y='4.5' width='19' height='15' rx='3'/>` + F('M10 8.5v7l6-3.5z'),
  radio: `<rect x='2.5' y='8' width='19' height='12.5' rx='2.5'/>` + O(8, 14.2, 2.8) + P('M14 12h4.5M14 16.5h4.5M6 8L17 3'),
  flares: P('M12 3v6M5.5 5.5l3.5 4.5M18.5 5.5L15 10') + F('M12 11.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM6 14.5a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zM18 14.5a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z') + P('M12 18v3.5M6 20v1.5M18 20v1.5'),
  more: F('M5 9.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM12 9.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM19 9.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z'),
};
/** the word on a button (other modules change it: DRIFT, JUMP, FIRE…) says which picture it gets */
const WORD: Record<string, string> = {
  '◀': 'left', '▶': 'right', '▲': 'up', '▼': 'down', GAS: 'gas', GO: 'walk', SWIM: 'swim', BRAKE: 'brake', BACK: 'back', SLOW: 'brake', DRIFT: 'drift', JUMP: 'jump', UP: 'up', DOWN: 'down', FIRE: 'fire', NET: 'net', 'AIR BRAKE': 'air', BRAKES: 'brake',
  NOS: 'nos', WARP: 'hyper', RUN: 'run', BOOST: 'nos', F: 'use', ZAP: 'zap', HORN: 'horn', GUN: 'gun', MISSILE: 'missile', WHEELS: 'wheels', FLARES: 'flares', LOCK: 'lock', HYPER: 'hyper',
  '☰': 'menu', MENU: 'menu', CAM: 'cam', MAP: 'map', RESET: 'reset', PHONE: 'phone', SWAP: 'swap', REWIND: 'rewind', PHOTO: 'photo', REPLAY: 'replay', RADIO: 'radio', MORE: 'more',
};
export const ARROWS = new Set(['◀', '▶', '▲', '▼']);
export const iconOf = (word: string): string | undefined => WORD[word.trim()];
/** the picture as a CSS mask: the button's colour shines through it */
export const mask = (name: string): string => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#000' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'>${PIC[name]}</svg>`)}")`;
export const names = Object.keys(PIC);
export const words = Object.keys(WORD);
