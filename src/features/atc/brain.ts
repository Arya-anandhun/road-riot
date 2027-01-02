// What the control tower says and when. It only looks at numbers (Look), so the unit tests can fly whole flights without the game.
// Everything is automatic: your pilot asks, the tower answers, your pilot reads it back. Every order has an easy line with it.
import { clock, compass, deg3, miles, runwayOf, side, way, type Runway } from './words';

export interface Port { i: number; /** 'Chennai' */ name: string; x: number; /** the north and the south end */ z0: number; z1: number }
export interface Other { call: string; /** what it does with the runway */ what: 'land' | 'go' }
export interface Near { call: string; d: number; dx: number; dz: number }
/** what the tower can see, a few times a second */
export interface Look {
  /** another number for another plane */ id: number; call: string; liner: boolean; x: number; y: number; z: number; h: number; v: number; vy: number;
  ground: boolean; gear: boolean; /** the nearest airport */ port: Port; wind: string; qnh: number;
  /** somebody else on Chennai's runway, or about to land on it */ busy: Other | null; near: Near | null;
  /** over the houses */ city: boolean; /** close to the end of the world */ edge: boolean; /** 0 to 100 */ hp: number; /** an engine is gone */ engine: boolean;
  stolen: boolean; /** the police are after this plane */ chase: boolean; /** ring races, missions, a blast of admin: the tower keeps quiet */ quiet: boolean;
  /** the key for the wheels */ gearKey: string;
}
export type Who = 'tower' | 'you' | 'other';
export interface Line { who: Who; text: string; /** in easy words: what to do now */ help?: string; /** on the small label */ from: string; /** 2: now, before everything else */ pri?: number; warn?: boolean }
export type Deed = 'star' | 'pay';
export const SOUND = 343, LOW = 120, WARN_S = 4, STAR_S = 9, AGAIN_S = 60, HOLD_MAX = 100;
type Phase = 'ground' | 'hold' | 'cleared' | 'air' | 'inbound' | 'final' | 'roll';

export function tower(say: (l: Line) => void, deed: (d: Deed) => void){
  const S = { ph: 'ground' as Phase, id: 0, t: 0, air: 0, hold: 0, rw: '18' as Runway, from: -1, port: null as Port | null, fair: false, asked: false, second: false, around: false, gear: false, high: false, fast: false, mayday: false, chased: 0, back: false, mute: false, told: 0, edge: 0, was: 1e9, strikes: 0 };
  const bad: Record<string, { t: number; at: number }> = {}; let now = 0, starAt = -1e9, K!: Look;
  const station = () => `${(S.port || K.port).name.toUpperCase()} ${S.ph === 'air' ? 'RADAR' : 'TOWER'}`, twr = () => `${(S.port || K.port).name} Tower`;
  const order = (text: string, help: string, pri = 0, warn = false) => say({ who: 'tower', text: `${K.call}, ${text}`, help, from: station(), pri, warn });
  const me = (text: string, pri = 0) => say({ who: 'you', text, from: station(), pri });

  function fresh(){ Object.assign(S, { ph: K.ground ? 'ground' : 'air', id: K.id, t: 0, air: K.ground ? 0 : 5, hold: 0, from: -1, port: null, fair: false, asked: false, second: false, around: false, gear: false, high: false, fast: false, mayday: false, back: false, told: 0, edge: 0, was: 1e9, strikes: 0 }); for (const k in bad) delete bad[k]; }
  /** the plane is gone or you got out */
  function off(){ S.id = 0; S.chased = 0; S.mute = false; }
  const at = (p: Port) => Math.abs(K.x - p.x) < 95 && K.z > p.z0 - 70 && K.z < p.z1 + 70;
  const range = (p: Port) => Math.hypot(K.x - p.x, K.z - (p.z0 + p.z1) / 2);

  /* ---------- rules: first a warning, then a star if it goes on or happens again soon ---------- */
  function rule(key: string, broken: boolean, dt: number, wait: number, text: string, help: string){
    const b = bad[key] || (bad[key] = { t: 0, at: -1e9 }); if (!broken || S.mayday){ b.t = 0; return; }
    b.t += dt; if (b.t < wait || now - starAt < 45) return; const since = now - b.at;
    if (since > AGAIN_S){ b.at = now; b.t = wait; S.strikes++; order(text, help, 2, true); }
    else if (since > STAR_S){ b.at = -1e9; b.t = 0; starAt = now; S.strikes++; order('you did not follow the instructions. The police have been informed', 'You did not listen to the tower: 1 star', 2, true); deed('star'); }
  }

  /* ---------- on the ground ---------- */
  function clear(){ S.ph = 'cleared'; S.fair = true; S.strikes = 0; S.t = 0; order(`${K.wind}, runway ${S.rw}, cleared for take-off`, 'You can take off now'); me(`Cleared for take-off runway ${S.rw}, ${K.call}`); }
  function ground(dt: number){
    const p = K.port, busy = p.i === 0 ? K.busy : null;   // (only Chennai has other planes)
    if (S.ph === 'cleared' && !S.fair && K.v < 4){ S.ph = 'ground'; S.t = 0; }   // you did stop: ask again
    if (S.ph === 'hold'){
      S.hold += dt; if (K.v > 32 && S.hold > 5){ S.fair = false; rule('go', true, 9, 1, 'stop! You are not cleared for take-off', 'You took off without waiting'); S.ph = 'cleared'; return; }
      if (!busy || S.hold > HOLD_MAX) clear(); return; }
    if (S.ph === 'roll'){ if (K.v > 6) return; S.ph = 'ground'; S.t = -7; const good = S.fair && S.strikes === 0 && !K.stolen && S.from >= 0 && S.from !== p.i; S.fair = false;
      order(`welcome to ${p.name}. Taxi to the parking area, good day`, good ? 'Perfect flight! The tower gives you ₹500' : 'You landed. Well done'); me(`Thank you, good day, ${K.call}`); if (good) deed('pay'); S.from = p.i; return; }
    if (S.ph !== 'ground' || !at(p) || S.t < 0.8) return; S.port = p; S.rw = K.v < 4 && Math.abs(Math.cos(K.h)) < 0.5 ? K.z < (p.z0 + p.z1) / 2 ? '18' : '36' : runwayOf(K.h);
    me(`${twr()}, ${K.call}, runway ${S.rw}, ready for departure`);
    if (busy){ S.ph = 'hold'; S.hold = 0; order(`hold position, ${busy.call} is ${busy.what === 'land' ? 'landing' : 'taking off'}`, 'Wait here. Another plane is using the runway'); me(`Holding position, ${K.call}`); } else clear();
  }

  /* ---------- in the air ---------- */
  function touched(){
    const p = K.port, wasFinal = S.ph === 'final' || S.ph === 'roll'; S.air = 0; S.was = 1e9; if (!at(p)){ S.ph = 'ground'; S.t = 0; S.fair = false; order('we lost you on the radar. Is everything OK?', 'You landed away from an airport'); me(`All fine, just a short stop, ${K.call}`); S.port = null; return; }
    S.port = p; if (S.around){ S.fair = false; rule('land', true, 9, 1, 'you landed without clearance. The runway was not free', 'The tower told you to fly round again'); } else if (!wasFinal) S.fair = false;
    S.ph = 'roll'; S.around = S.second = false;
  }
  function around(text: string, help: string){ S.ph = 'air'; S.air = 0; S.second = S.gear = S.high = S.fast = false; order(text, help, 2); me(`Going around, ${K.call}`, 2); }
  function flying(dt: number){
    S.air += dt; const p = K.port, d = range(p), close = d < S.was - 0.1; S.was = d;
    if (S.ph === 'roll' && K.y < 20) return;   // (only a bounce)
    if (S.ph === 'ground' || S.ph === 'hold' || S.ph === 'roll') S.ph = 'cleared';   // (a hop, or touch and go)
    if (S.ph === 'cleared'){ if (K.y < 60 && S.air < 20) return; if (S.from < 0 && S.port) S.from = S.port.i; S.port = null; S.ph = 'air'; S.air = 0; order('radar contact, climb 3,000 feet, own navigation', 'Good take-off! Fly where you like'); me(`Climbing 3,000 feet, ${K.call}`); return; }
    if (K.hp < 45 || K.engine){ if (!S.mayday){ S.mayday = true; S.around = false; const b = compass(p.x - K.x, (p.z0 + p.z1) / 2 - K.z); S.port = p; me(`MAYDAY, MAYDAY, MAYDAY, ${K.call}, ${K.engine ? 'engine failure' : 'heavy damage'}, request landing`, 2);
      order(`roger mayday. ${p.name}, heading ${deg3(b)}, ${miles(d)}, cleared to land any runway`, `Go to ${p.name}. It is ${side(clock(K.h, p.x - K.x, (p.z0 + p.z1) / 2 - K.z))}`, 2); } } else S.mayday = false;
    // final: lined up with the runway in front of you
    const rw = runwayOf(K.h), to = rw === '18' ? p.z0 - K.z : K.z - p.z1, lat = Math.abs(K.x - p.x), lined = Math.abs(Math.cos(K.h)) > 0.93 && lat < 110 + Math.max(0, to) * 0.14 && to > -350 && to < 3300 && K.y < 90 + Math.max(0, to) * 0.3 && K.v < 205;
    if (S.ph === 'final'){
      if (to < -(p.z1 - p.z0) && K.y > 60 && K.vy < 6){ S.ph = 'air'; S.air = 0; S.port = null; return; }   // you flew on high over the whole runway: you want another one (Neon Docks is in line with Chennai)
      if (to < -(p.z1 - p.z0) || K.vy > 6 && K.y > 90 || lat > 600 || Math.abs(Math.cos(K.h)) < 0.5){ around('go around, climb 2,000 feet, join downwind', 'No problem. Fly a circle and try again'); S.around = false; return; }
      if (K.busy && p.i === 0 && to < 900 && to > 0 && !S.mayday){ around(`go around, I say again, go around. ${K.busy.call} is on the runway`, 'Do not land! Climb and fly round again'); S.around = true; return; }
      if (!K.gear && to < 1500 && !S.gear){ S.gear = true; order('check wheels, your gear is not down', K.gearKey, 2, true); }
      else if (K.v > (K.liner ? 105 : 140) && to < 1000 && to > 0 && !S.fast){ S.fast = true; order('reduce speed, you are fast', 'Too fast. Slow down before you touch the ground'); }
      else if (K.y > 60 + to * 0.2 && to < 1400 && to > 0 && !S.high){ S.high = true; order('you are above the glide path', 'A bit too high. Come down gently'); }
      return; }
    if (lined && S.air > 8 && K.vy < 2){ S.port = p; S.rw = rw;
      if (K.busy && p.i === 0 && !S.mayday){ if (to < 900){ around(`go around, ${K.busy.call} is on the runway`, 'Do not land! Climb and fly round again'); S.around = true; } else if (!S.second){ S.second = true; S.ph = 'inbound'; order(`number two, ${K.busy.call} is ahead of you, continue approach`, 'Keep coming, but a bit slower. One plane is before you'); me(`Number two, ${K.call}`); } return; }
      S.ph = 'final'; S.around = S.gear = S.high = S.fast = false; if (!S.mayday){ me(`${twr()}, ${K.call}, final runway ${rw}`); order(`${K.wind}, runway ${rw}, cleared to land`, 'You can land now'); me(`Cleared to land runway ${rw}, ${K.call}`); } return; }
    if (S.ph === 'inbound'){ if (d > 7500 || K.y > 1000){ S.ph = 'air'; S.air = 0; S.port = null; } return; }
    const to0 = compass(p.x - K.x, (p.z0 + p.z1) / 2 - K.z), off = Math.abs((to0 - compass(Math.sin(K.h), Math.cos(K.h)) + 540) % 360 - 180);
    if (S.air > 15 && close && d < 5200 && d > 1500 && K.y < 600 && K.v < 215 && K.vy < 1 && off < 45 && !S.mayday){ S.ph = 'inbound'; S.port = p; S.rw = K.z < (p.z0 + p.z1) / 2 ? '18' : '36'; const n = S.rw === '18' ? 'north' : 'south';
      me(`${twr()}, ${K.call}, ${miles(d)} ${way((to0 + 180) % 360)}, inbound to land`); order(`straight in runway ${S.rw}, QNH ${K.qnh}, report final`, `Fly to the ${n} end of the runway and line up with it`); me(`Runway ${S.rw}, will report final, ${K.call}`); }
  }
  function watch(dt: number){
    const calm = S.ph !== 'final' && S.ph !== 'cleared';
    rule('low', calm && K.city && K.y < LOW && S.air > 12, dt, WARN_S, 'you are below the minimum altitude, climb immediately', 'Too low over the city! Go up');
    rule('sound', K.v > SOUND && K.city && K.y < 1200, dt, 0.5,   /* (that fast, the whole city takes three seconds) */ 'no supersonic flight over the city, reduce speed', 'Too loud! Slow down or fly out to sea');
    const n = K.near; rule('close', !!n && n.d < 130, dt, 0.5, `traffic alert! ${n ? n.call : ''} is very close, turn away immediately`, 'Too close to another plane! Turn away');
    if (n && n.d > 300 && n.d < 1500 && now - S.told > 60 && calm){ S.told = now; const c = clock(K.h, n.dx, n.dz); order(`traffic, ${c} o'clock, ${miles(n.d)}, ${n.call}`, `Another plane is ${side(c)}`); me(`Looking for traffic, ${K.call}`); }
    if (K.edge && now - S.edge > 60){ S.edge = now; order('you are leaving our airspace, turn back', 'The world ends here. Turn round'); }
  }

  /** look at the plane. Call it about four times a second */
  function step(look: Look, dt: number){
    K = look; now += dt; if (S.id !== K.id){ off(); fresh(); S.told = S.edge = now - 50; }
    if (K.chase){   // a stolen plane: no clearances, only orders
      S.mute = true; const a = S.chased; S.chased += dt; if (a === 0) S.port = K.port; const hit = (t: number) => a < t && S.chased >= t;
      if (hit(4)) order(`you have no clearance! Stay on the ground or return to ${K.port.name} and land`, 'The tower knows this plane is stolen', 2, true);
      if (hit(16) && !K.ground) say({ who: 'tower', text: 'All stations, stolen aircraft in the air. Keep clear', from: station(), help: '' });
      if (!S.back && S.chased > 25 && !K.ground && K.y < 350 && range(K.port) < 2600 && K.vy < 0){ S.back = true; S.port = K.port; order(`all runways are free for you. Land and stop`, 'You can land and give the plane back'); } return; }
    if (K.quiet){ S.mute = true; S.chased = 0; return; }
    if (S.mute){ S.mute = false; S.chased = 0; fresh(); S.told = S.edge = now; }
    S.t += dt; if (K.ground){ if (S.air > 1.5 || S.ph === 'air') touched(); S.air = 0; ground(dt); } else { flying(dt); watch(dt); }
  }
  /** you floated down by parachute */
  function crashed(call: string, port: string){ const from = `${port.toUpperCase()} TOWER`; say({ who: 'tower', text: `${call}, ${port} Tower, do you read?`, from, pri: 2 }); say({ who: 'tower', text: 'Parachute in sight. The rescue team is on its way', help: 'You are safe', from, pri: 2 }); off(); }
  return { S, step, off, crashed };
}

/** one line at a time, long enough to read it. Urgent lines push the others out; other planes talk only when it is quiet */
export function radio(show: (l: Line | null) => void){
  let list: Line[] = [], cur: Line | null = null, t = 0;
  const time = (l: Line) => 1.7 + l.text.length * 0.038 + (l.help && l.who === 'tower' ? 0.9 : 0);
  return {
    say(l: Line){ if (l.who === 'other' && (cur || list.length)) return; if (l.pri){ list = list.filter(q => q.pri); if (cur && !cur.pri) t = Math.min(t, 0.15); } if (list.length > 6) list.shift(); list.push(l); },
    tick(dt: number){ t -= dt; if (t > 0) return; const n = list.shift(); if (n){ cur = n; t = time(n); show(n); } else if (cur && t < -3.5){ cur = null; show(null); } },
    clear(){ list = []; cur = null; t = 0; show(null); }, get busy(){ return !!cur || list.length > 0; }, get now(){ return cur; },
  };
}
