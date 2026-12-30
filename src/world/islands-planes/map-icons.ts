// The world map's signs: tiny drawings on a 24 x 24 square (SVG paths), used on the map and on the filter buttons.
export const GLYPH: Record<string, string> = {
  flag: 'M5 2.500h2.200V21.500H5zM8 3.500h12l-3 4.200 3 4.300H8z',
  star: 'M12 2.300l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800-6.100-3.400-6.100 3.400 1.400-6.800L2.200 9.400l6.900-.8z',
  bang: 'M9.800 3h4.400l-.800 11h-2.800zM10 16.500h4v4h-4z',
  jump: 'M12 2.500L22.500 21h-21zM11 9v6h2V9zM11 16.500v2.200h2v-2.200z',
  speed: 'M12 4a10 10 0 0 0-7.600 16.500h15.200A10 10 0 0 0 12 4zM17 8.700l-3.300 5.900a2 2 0 1 1-1.500-1.300z',
  wrench: 'M21.200 6.600a5.600 5.600 0 0 1-7.500 6.700l-6.500 7.200a2.500 2.500 0 0 1-3.600-3.500l7.200-6.600A5.600 5.600 0 0 1 17.500 2.900l-3.200 3.200.700 2.900 2.900.700z',
  pump: 'M4 3h10v18H4zM6.200 5.300v4.700h5.600V5.300zM15 11.500h1.500V18a2.300 2.300 0 0 0 4.600 0V8.200L17.600 4.700l-1.300 1.300 2.700 2.800V18a.300.300 0 0 1-.500 0v-6.500l-1.500-2H15z',
  garage: 'M12 2.500l10 6.300V21h-3V10H5v11H2V8.800zM7 12h10v2.200H7zM7 15.500h10v2.200H7zM7 19h10v2.200H7z',
  paint: 'M3.500 3h13v6h-13zM17.500 5H21v7.500h-7.800V14h1.300v7.500h-4.500V14h1.200v-3.500H19V7h-1.500z',
  drop: 'M12 1.800c4.200 5.200 7 8.800 7 12.700a7 7 0 0 1-14 0c0-3.900 2.800-7.500 7-12.700z',
  cup: 'M3 8h14v1.800h2a3.200 3.200 0 0 1 0 6.400h-2.500A5 5 0 0 1 12 19.500H8a5 5 0 0 1-5-5zM17 12v2h1.800a1 1 0 0 0 0-2zM3 21h14v1.500H3zM7 2.500h1.800v4H7zM11.200 2.500H13v4h-1.800z',
  plane: 'M12 1.500c1 0 1.700 1.300 1.700 2.800V9l8.300 5v2.300l-8.300-2.500v4.400l2.600 2V22L12 20.900 7.700 22v-1.800l2.600-2v-4.400L2 16.300V14l8.300-5V4.300C10.300 2.800 11 1.500 12 1.500z',
  heli: 'M5.500 3.500h3.600v6.600h5.800V3.500h3.600v17h-3.600v-7H9.100v7H5.500z',
  cross: 'M8.700 2.500h6.600v6.200h6.200v6.600h-6.200v6.200H8.700v-6.200H2.500V8.700h6.200z',
  rocket: 'M12 1.200c3.200 2.600 4.700 6 4.700 9.600l3.200 4.400v4L15 17H9l-4.900 2.200v-4l3.200-4.400c0-3.600 1.500-7 4.700-9.600zM12 7.500a2.100 2.100 0 1 0 0 4.200 2.100 2.100 0 0 0 0-4.200zM9.800 18.200h4.400L12 23z',
  train: 'M7 2.500h10A2.500 2.500 0 0 1 19.500 5v10a3 3 0 0 1-3 3l2.300 3.500h-2.900L14.300 19H9.700l-1.600 2.500H5.200L7.500 18a3 3 0 0 1-3-3V5A2.500 2.500 0 0 1 7 2.500zM7 5.500V11h10V5.500zM8 13.200v2.300h2.300v-2.300zM13.700 13.200v2.300H16v-2.300z',
  crown: 'M2.500 6.500l5 4.200L12 3.500l4.500 7.200 5-4.200-2 11.500h-15zM4.500 19.300h15v2.200h-15z',
  job: 'M8.800 3.500h6.400A1.800 1.800 0 0 1 17 5.300V7h4.500v13h-19V7H7V5.300A1.800 1.800 0 0 1 8.800 3.500zM9.200 5.600V7h5.600V5.600zM2.500 12.200H10v2h4v-2h7.500v-1.300h-19z',
  camera: 'M8 5l1.600-2.200h4.800L16 5h5.500v15h-19V5zM12 8.300a4.200 4.200 0 1 0 0 8.400 4.200 4.200 0 0 0 0-8.400z',
  eye: 'M12 4.500c5 0 8.800 4 10.500 7.500-1.700 3.500-5.500 7.500-10.500 7.500S3.200 15.500 1.500 12C3.200 8.500 7 4.500 12 4.500zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  anchor: 'M12 1.500a3.200 3.200 0 0 1 1.500 6V10h3.700v2.200h-3.700v6.900c2.300-.5 4-2 4.600-4.100h-1.900L20 10l2.500 6h-1.700c-1 4-4.500 6.500-8.800 6.500S4.200 20 3.200 16H1.500L4 10l3.800 5H5.900c.6 2.100 2.300 3.600 4.600 4.100v-6.900H6.800V10h3.700V7.500a3.200 3.200 0 0 1 1.500-6z',
  boat: 'M11 1.800h1.800L20 13h-7.200v2H22l-2.800 6H4.800L2 15h9v-2H4.500z',
  ex: 'M5 2.300l7 7 7-7L21.700 5l-7 7 7 7L19 21.700l-7-7-7 7L2.300 19l7-7-7-7z',
  target: 'M12 1.800a10.200 10.200 0 1 0 0 20.400 10.200 10.200 0 0 0 0-20.400zM12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
  car: 'M6 4.500h12l2.200 6 1.800 1.500V19h-2v2.500h-3.200V19H7.200v2.500H4V19H2v-7l1.800-1.500zM7.700 6.800l-1.300 3.700h11.200l-1.300-3.700zM5 13.500v2.300h3.200v-2.300zM15.800 13.500v2.300H19v-2.300z',
  me: 'M12 2l8.500 19L12 16.500 3.500 21z',
  whole: 'M3 3h7v2.600H5.600V10H3zM14 3h7v7h-2.600V5.600H14zM3 14h2.600v4.400H10V21H3zM18.400 14H21v7h-7v-2.600h4.400z',
  plus: 'M10.500 4h3v6.500H20v3h-6.500V20h-3v-6.500H4v-3h6.500z', minus: 'M4 10.500h16v3H4z',
};
export const svgIcon = (id: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${GLYPH[id] || GLYPH.star}"/></svg>`;

/** is this colour light? then the sign on it is dark */
export const isLight = (hex: string): boolean => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 118; };

/** round badges, painted once per sign, colour, size and screen sharpness, then only copied */
export function iconKit(){
  const store = new Map<string, HTMLCanvasElement>(), paths = new Map<string, Path2D>();
  const path = (id: string): Path2D => { let p = paths.get(id); if (!p) paths.set(id, p = new Path2D(GLYPH[id] || GLYPH.star)); return p; };
  const get = (id: string, col: string, r: number, q: number): HTMLCanvasElement => {
    const key = id + col + r + '/' + q; let c = store.get(key); if (c) return c;
    if (store.size > 400) store.clear();
    const S = Math.ceil((r + 4) * 2 * q); c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!; g.scale(q, q); g.translate(S / q / 2, S / q / 2);
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 3 * q; g.shadowOffsetY = 1 * q; g.fillStyle = '#15111a'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = col; g.beginPath(); g.arc(0, 0, r - 1.6, 0, 7); g.fill();
    g.fillStyle = isLight(col) ? '#17121c' : '#ffffff'; const s = (r * 1.22) / 24; g.scale(s, s); g.translate(-12, -12); g.fill(path(id), 'evenodd');
    store.set(key, c); return c;
  };
  return { path, draw(g: CanvasRenderingContext2D, id: string, col: string, x: number, y: number, r: number, q: number, k = 1){ const c = get(id, col, r, q), s = c.width / q * k; g.drawImage(c, x - s / 2, y - s / 2, s, s); }, clear: () => store.clear() };
}
