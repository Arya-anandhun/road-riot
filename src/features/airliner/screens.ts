// @ts-nocheck — same style as ./index.ts
/* what the live screens of the airliner's cockpit show. Every picture is drawn on a sheet 320 wide; o holds plain numbers (one object, filled again each time) */
export function deckScreens({ S0, txt, dial, FONT }){
  const PI = Math.PI, GO = '#6dffa8', CY = '#6fe6ff', AM = '#ffb84a', RED = '#ff5a48', DIM = '#c6d3dc', cl = (x, a, b) => Math.max(a, Math.min(b, x));
  // a ruler that slides past a box with the number in it: s 1 numbers on the right side of the line, -1 on the left
  function tape(c, x, w, val, per, step, big, s, name, unit){
    const y0 = 34, y1 = 268, cy = 151; c.save(); c.beginPath(); c.rect(x, y0, w, y1 - y0); c.clip(); c.fillStyle = 'rgba(48,64,80,.9)'; c.fillRect(x, y0, w, y1 - y0); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; const ex = s > 0 ? x : x + w;
    for (let v = Math.ceil((val - 118 / per) / step) * step; v <= val + 118 / per; v += step){ if (v < 0) continue; const y = cy - (v - val) * per, L = v % big ? 6 : 11; c.beginPath(); c.moveTo(ex, y); c.lineTo(ex + s * L, y); c.stroke(); if (!(v % big)) txt(c, String(v), s > 0 ? x + 15 : x + w - 15, y + 5, 14, '#dfe6ea', s > 0 ? 'left' : 'right'); }
    c.restore(); c.fillStyle = '#05080c'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.rect(x + (s > 0 ? -2 : -4), cy - 17, w + 6, 34); c.fill(); c.stroke(); txt(c, String(Math.round(val)), x + w / 2 + 1, cy + 9, 25, '#fff', 'center', 700); txt(c, name, x + w / 2, 27, 11.5, CY, 'center', 700); txt(c, unit, x + w / 2, 284, 11, DIM, 'center');
  }
  // the flight display: horizon ball, speed on the left, height on the right, compass below
  function flight(S, o){ S0(S, '#142230', (c, w, h) => {
    const x0 = 72, x1 = 246, y0 = 34, y1 = 268, cx = 159, cy = 151, D = 5.2, off = cl(o.p * 57.3, -40, 40) * D; c.save(); c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, 16); c.clip(); c.translate(cx, cy); c.rotate(o.r);
    const g = c.createLinearGradient(0, off - 190, 0, off); g.addColorStop(0, '#1f6fd0'); g.addColorStop(1, '#6cbcfa'); c.fillStyle = g; c.fillRect(-260, -420, 520, 420 + off); const e = c.createLinearGradient(0, off, 0, off + 170); e.addColorStop(0, '#b87a40'); e.addColorStop(1, '#7a4c28'); c.fillStyle = e; c.fillRect(-260, off, 520, 600); c.fillStyle = '#fff'; c.fillRect(-260, off - 1.2, 520, 2.4);
    c.strokeStyle = '#fff'; c.lineWidth = 1.6; for (let d = -20; d <= 20; d += 5){ if (!d) continue; const y = off - d * D, L = d % 10 ? 13 : 28; if (Math.abs(y) > 92) continue; c.beginPath(); c.moveTo(-L, y); c.lineTo(L, y); c.stroke(); if (!(d % 10)){ txt(c, String(Math.abs(d)), -L - 13, y + 4, 11, '#fff', 'center'); txt(c, String(Math.abs(d)), L + 13, y + 4, 11, '#fff', 'center'); } }
    // the bank marks turn with the horizon, the yellow arrow stays with the plane
    c.lineWidth = 2; for (const a of [-45, -30, -20, -10, 0, 10, 20, 30, 45]){ const q = a / 57.3 - PI / 2, r = 98, L = a % 30 ? 6 : 11; c.beginPath(); c.moveTo(Math.cos(q) * r, Math.sin(q) * r); c.lineTo(Math.cos(q) * (r + L), Math.sin(q) * (r + L)); c.stroke(); } c.restore();
    c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(cx, cy - 96); c.lineTo(cx + 7, cy - 83); c.lineTo(cx - 7, cy - 83); c.fill(); c.lineJoin = 'round'; for (const [col, L] of [['#101418', 8], ['#ffd23a', 4.5]]){ c.strokeStyle = col; c.lineWidth = L; c.beginPath(); c.moveTo(cx - 62, cy); c.lineTo(cx - 26, cy); c.lineTo(cx - 26, cy + 9); c.moveTo(cx + 62, cy); c.lineTo(cx + 26, cy); c.lineTo(cx + 26, cy + 9); c.moveTo(cx - 3, cy); c.lineTo(cx + 3, cy); c.stroke(); }
    if (o.warn){ c.fillStyle = 'rgba(8,6,8,.72)'; c.fillRect(cx - 66, cy + 34, 132, 30); txt(c, o.warn, cx, cy + 56, 21, RED, 'center', 700); }
    tape(c, 6, 58, o.speed, 0.95, 10, 50, -1, 'SPEED', 'KM/H'); tape(c, 256, 52, o.alt, 1.5, 10, 50, 1, 'HEIGHT', 'M');
    // climbing or sinking: a green bar beside the height
    const v = cl(o.vy / 12, -1, 1) * 100; c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(311, 51, 5, 200); c.fillStyle = v < -55 ? AM : GO; c.fillRect(311, 151 - Math.max(0, v), 5, Math.abs(v)); c.fillStyle = '#fff'; c.fillRect(309, 150, 9, 2);
    txt(c, o.note, cx, 23, 15, o.bad ? RED : GO, 'center', 700);
    // compass strip
    const hd = o.head; c.save(); c.beginPath(); c.rect(x0, 276, x1 - x0, 40); c.clip(); c.fillStyle = 'rgba(48,64,80,.9)'; c.fillRect(x0, 276, x1 - x0, 40); c.strokeStyle = '#fff'; c.lineWidth = 1.5; for (let d = Math.floor((hd - 40) / 10) * 10; d <= hd + 40; d += 10){ const x = cx + (d - hd) * 2.5, n = (d % 360 + 360) % 360, b = n % 30 === 0; c.beginPath(); c.moveTo(x, 276); c.lineTo(x, b ? 286 : 281); c.stroke(); if (b) txt(c, n % 90 ? String(n) : 'NESW'[n / 90], x, 304, n % 90 ? 13 : 18, n % 90 ? '#dfe6ea' : '#ffd23a', 'center', 700); } c.restore(); c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(cx, 287); c.lineTo(cx - 6, 275); c.lineTo(cx + 6, 275); c.fill(); }); }
  const row = (c, y, name, val, col) => { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(8, y - 19, 304, 26); txt(c, name, 62, y, 15, DIM); txt(c, val, 304, y, 17, col, 'right', 700); };
  // the engines: two dials with the power of each, then the wheels, the flaps and how far you lean
  function engines(S, o){ S0(S, '#142230', (c, w, h) => {
    txt(c, 'ENGINES', 10, 23, 16, AM, 'left', 700); txt(c, o.rev ? 'REVERSE' : o.bad ? 'CHECK' : 'OK', w - 10, 23, 16, o.rev ? CY : o.bad ? RED : GO, 'right', 700);
    for (let i = 0; i < 2; i++){ const x = i ? 238 : 82, f = o.pw[i], out = o.eng[i] > 1; dial(c, x, 94, 53, f, out ? RED : o.eng[i] ? AM : o.rev ? CY : GO, i ? 'RIGHT' : 'LEFT', out ? 'OUT' : `${Math.round(f * 100)}%`, 0.94); }
    txt(c, 'POWER', w / 2, 90, 12, DIM, 'center'); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.beginPath(); c.moveTo(w / 2, 100); c.lineTo(w / 2, 140); c.stroke();
    row(c, 190, 'WHEELS', o.gear === 0 ? 'DOWN' : o.gear === 1 ? 'UP' : 'MOVING', o.gear === 0 ? GO : o.gear === 1 ? '#fff' : AM); row(c, 220, 'FLAPS', o.flap > 0.95 ? 'OUT' : o.flap < 0.05 ? 'IN' : 'MOVING', o.flap > 0.05 && o.flap < 0.95 ? AM : '#fff'); row(c, 250, 'BRAKES', o.brk ? 'ON' : 'OFF', o.brk ? AM : '#fff');
    const b = Math.round(Math.abs(o.r) * 57.3), hot = b > 28; txt(c, 'BANK', 62, 282, 15, DIM); txt(c, b ? `${b}° ${o.r > 0 ? 'LEFT' : 'RIGHT'}` : 'LEVEL', 304, 282, 17, hot ? AM : '#fff', 'right', 700); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(16, 294, 288, 9); const k = cl(-o.r / 0.55, -1, 1) * 144; c.fillStyle = hot ? AM : CY; c.fillRect(160 + Math.min(0, k), 294, Math.abs(k), 9); c.fillStyle = '#fff'; c.fillRect(159, 291, 2, 15); }); }
  // the plane from above: every part is green, bent is yellow, broken is red
  const LV = ['#3cc27c', AM, RED];
  function plane(S, o){ S0(S, '#142230', (c, w, h) => {
    const D = o.dmg, L = k => cl(D && D[k] || 0, 0, 2), hp = D ? Math.max(0, D.hp) : 100, ok = !D || hp > 99 && !(L('wl') + L('wr') + L('tail') + L('el') + L('er') + L('leg')); txt(c, 'PLANE', 10, 23, 16, CY, 'left', 700); txt(c, ok ? 'ALL GOOD' : 'DAMAGED', w - 10, 23, 16, ok ? GO : RED, 'right', 700);
    const part = (lv, p) => { c.fillStyle = LV[lv]; c.strokeStyle = '#0a1014'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); c.fill(); c.stroke(); if (lv && o.t % 0.8 < 0.45){ c.strokeStyle = '#fff'; c.stroke(); } };
    part(L('wl'), [152, 108, 40, 172, 40, 186, 152, 158]); part(L('wr'), [168, 108, 280, 172, 280, 186, 168, 158]); part(L('tail'), [153, 214, 108, 238, 108, 248, 160, 240, 212, 248, 212, 238, 167, 214]);
    for (const [k, x] of [['el', 106], ['er', 214]]){ c.fillStyle = LV[L(k)]; c.strokeStyle = '#0a1014'; c.beginPath(); c.roundRect(x - 9, 112, 18, 34, 7); c.fill(); c.stroke(); } c.fillStyle = '#c9d3da'; c.strokeStyle = '#0a1014'; c.beginPath(); c.moveTo(148, 72); c.quadraticCurveTo(160, 30, 172, 72); c.lineTo(172, 200); c.quadraticCurveTo(168, 240, 160, 252); c.quadraticCurveTo(152, 240, 148, 200); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#16202c'; c.beginPath(); c.moveTo(152, 62); c.quadraticCurveTo(160, 50, 168, 62); c.lineTo(166, 68); c.lineTo(154, 68); c.fill();
    // the three wheels
    for (const [x, y] of [[160, 86], [140, 168], [180, 168]]){ c.fillStyle = L('leg') ? LV[L('leg')] : o.gear === 0 ? GO : o.gear === 1 ? '#3a454d' : AM; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.strokeStyle = '#05080c'; c.stroke(); }
    txt(c, 'LEFT', 44, 162, 11, DIM, 'center'); txt(c, 'RIGHT', 276, 162, 11, DIM, 'center'); txt(c, 'HEALTH', 14, 284, 14, DIM); txt(c, `${Math.round(hp)}%`, w - 14, 284, 17, hp > 60 ? GO : hp > 30 ? AM : RED, 'right', 700); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(14, 294, 292, 10); c.fillStyle = hp > 60 ? GO : hp > 30 ? AM : RED; c.fillRect(14, 294, 2.92 * hp, 10); }); }
  // the four small windows of the strip under the hood (one picture, a quarter each)
  const NAMES = ['SPEED', 'TURN', 'HEIGHT', 'CLIMB'];
  function strip(S, v){ const c = S.ctx, W = S.cv.width / 4, H = S.cv.height; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#060302'; c.fillRect(0, 0, W * 4, H); c.textBaseline = 'middle'; for (let i = 0; i < 4; i++){ c.fillStyle = '#d8dee2'; c.font = `600 ${Math.round(H * 0.25)}px ${FONT}`; c.textAlign = 'center'; c.fillText(NAMES[i], W * (i + 0.5), H * 0.17); c.fillStyle = '#ffb03a'; c.font = `700 ${Math.round(H * 0.62)}px ${FONT}`; c.fillText(v[i], W * (i + 0.5), H * 0.66); } S.tex.needsUpdate = true; }
  return { flight, engines, plane, strip };
}
