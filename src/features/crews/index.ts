// @ts-nocheck — converted from src/legacy/500-Y-street-crews.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, EXTRA_SPOTS, MAP_DRAWERS, MARK_FINDERS, SET, ST, clamp, fmtR, game, gameEvent, keys, onHook, raw, wrap } from '@core';
import { layoutMap } from '../../world/islands-planes/map-labels';

/** boots exactly where src/legacy/500-Y-street-crews.js used to run (src/modules/index.ts) */
export const slot = '500-Y-street-crews';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly CY: any;
    readonly cySave: any;
  }
}

export function init(): void {
  const { scene, HILL_C, hillRoad, groundAt, makeLabel, makeBeacon, decalMatCache, RIMS, makeCar, newCar, freeObj,
    CARS, makePerson, animPerson, syncMesh, persist, statsFor, equipCurrent, focus, objMarker, setObjective,
    endMission, playCine, spawnRunner, stepRunner, YOU, strike, isTouch, blip, banner, addCash, setHeat, dispatchMsg,
    placePlayer, startMode, openMenu, resume, ISLANDS, clearNear, setWaypoint, paintMap,
    emitSparks, DIFFS, keyName, addXP, PH, phOpen, paintFor, applyFinish, inCar } = LG;
  provide({ get CY(){ return CY; }, get cySave(){ return cySave; } });
  // ---
  /*@@JS_Y@@*/
  // ===== group Y: street crews and their boss racers =====
  // Eight crews each rule one area. Beat a crew's two members (sprint, drift battle, drag race, circuit, tag or checkpoints:
  // all built on the existing racers: srRivalStep from the car meet, spawnRunner from the story, dragBegin from the drag strip),
  // then race the boss (an intro on their car, a special rule). Winning gives their one-off car and turns the area into your turf.
  // After all eight: Sooravali, the city's top racer, in a long race across four areas. Progress lives in save.crews.
  const CY = { m: null, drag: null, after: null, beacons: [], hang: null, wave: [], waveT: 8, visT: 0, logos: {}, from: 'menu', focus: null };
  const cySave = () => game.save.crews || (game.save.crews = { b: {}, boss: {}, fin: 0 });
  const cyHex = n => '#' + new THREE.Color(n).getHexString();
  const cyRoad = name => LG.LX && LG.LX.roads ? LG.LX.roads.find(R => R.name === name) : null;
  const cyIdx = (R, s) => { let i = 0; while (i < R.n - 1 && R.s[i] < s) i++; return i; };
  // points along a curvy road (hill road, expressway, country roads), on the side of the road you drive on
  function cyAlong(R, i0, i1, step, lat){
    const out = [], d = i1 >= i0 ? 1 : -1, P = i => { const l = (lat || 0) * d; return [R.x[i] + R.tz[i] * l, R.z[i] - R.tx[i] * l]; };
    for (let i = i0; d > 0 ? i < i1 : i > i1; i += step * d) out.push(P(i));
    out.push(P(i1)); return out;
  }
  const cyHead = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  // a race line round an island, the same way the Dune Rally finds clear sand
  function cyIsle(I, n, k0, k1, rev){
    const pts = []; for (let k = 0; k < n; k++){ const a = -Math.PI / 2 + (rev ? -k : k) / n * Math.PI * 2, r = I.r * (k % 2 ? k0 : k1), p = clearNear(I.x + Math.cos(a) * r, I.z + Math.sin(a) * r, 8, true); pts.push([p.x, p.z]); }
    return pts;
  }
  // a circuit: start a little before the line, then every lap ends back on the line
  function cyLoop(loop, laps){
    const a = loop[loop.length - 1], b = loop[0], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, st = [b[0] - (b[0] - a[0]) / L * 18, b[1] - (b[1] - a[1]) / L * 18];
    const route = []; for (let l = 0; l < laps; l++) route.push(...loop.slice(1), loop[0]);
    return { start: [st[0], st[1], cyHead(st, b)], route: [b, ...route], laps };
  }
  const cyLen = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
  const HR = () => hillRoad;
  const CYR = { nonos: { ic: '🚫', name: 'No nitro' }, rain: { ic: '🌧️', name: 'Rain only' }, police: { ic: '🚨', name: 'Police join halfway' }, storm: { ic: '⛈️', name: 'Thunderstorm' } };
  const CY_EV = { sprint: ['🏁', 'Sprint'], circuit: ['🔁', 'Circuit'], drift: ['💨', 'Drift battle'], drag: ['🚦', 'Drag race'], tag: ['🎯', 'Tag'], cps: ['⏱️', 'Checkpoints'] };
  // the crews: [name, car, the one thing they say, the event]
  const CREWS = [
    { id: 'kolam', hang: -6.5, name: 'Kolam Kings', ta: 'கோலம்', area: 'City Centre', col: 0xff4fa3, motif: 'kolam', home: [-164.5, -40, 0],
      turf: { rect: [-480, -480, 480, 480] },
      members: [
        { name: 'Dosa Dinesh', car: 'sunset', say: 'Race me across town. Loser buys the dosa!', ev: () => ({ type: 'sprint', start: [-240, -440, 0], route: [[-240, -80], [160, -80], [160, 320], [400, 320]] }) },
        { name: 'Kutty Kavin', car: 'rally', say: 'Catch me if you can! Bump my car three times.', ev: () => ({ type: 'tag', start: [-164.5, -40, 0], hits: 3, limit: 100 }) }],
      boss: { name: 'Rangoli Rani', rule: 'nonos', paint: 0xf4f0ff, fin: 'pearl',
        car: { id: 'cy_rangoli', name: 'Rangoli R1', max: 94, accel: 33, grip: 10.4, turn: 2.55, size: [2.05, 0.46, 4.7], cabin: [1.5, 0.46, 1.7, -0.2], gtWing: true, wide: true, tail: 'halo', vents: true, quad: true, desc: 'Rangoli Rani\'s pearl-white racer with glowing pink kolam dots. Won from the Kolam Kings.' },
        intro: ['Every street in this city is my kolam.', 'And you just stepped on it! Two laps of the city. No nitro!'], lose: ['My kolam... smudged! Fine, you win.', 'Take my Rangoli R1. Draw some beautiful lines with it!'],
        ev: () => Object.assign({ type: 'circuit' }, cyLoop([[-80, -160], [160, -160], [160, 160], [-160, 160], [-160, -160]], 2)) } },
    { id: 'tide', hang: -8, name: 'Marina Tide', ta: 'அலை', area: 'Marina Beach', col: 0x5ef2ff, motif: 'wave', home: [484.5, -100, Math.PI],
      turf: { rect: [470, -880, 585, 480] },
      members: [
        { name: 'Sundal Siva', car: 'kaze', say: 'On Marina we slide like the sea breeze. Beat my drift score!', ev: () => ({ type: 'drift', start: [484.5, 200, Math.PI], need: 2600, r: 340 }) },
        { name: 'Kite Kayal', car: 'aero', say: 'Race me from the night meet down the beach road!', ev: () => ({ type: 'sprint', start: [509, -700, 0], route: [[506, -610], [490, -500], [482, -380], [482, -160], [482, 80], [482, 320]] }) }],
      boss: { name: 'Captain Alai', rule: 'rain', paint: 0x1371b8, fin: 'pearl',
        car: { id: 'cy_alai', name: 'Alai Wave', max: 92, accel: 32, grip: 10.6, turn: 2.5, size: [2.1, 0.44, 4.85], cabin: [1.46, 0.44, 1.8, 0], spoiler: true, hyper: true, tail: 'boomerang', centrePipes: true, diffuser: true, desc: 'Captain Alai\'s ocean-blue racer with glowing wave stripes. Won from the Marina Tide.' },
        intro: ['The waves always win, little one.', 'Rain is coming. Race me down the whole beach. Let\'s see you swim!'], lose: ['You rode the storm better than me...', 'The Alai Wave is yours. Look after her!'],
        ev: () => ({ type: 'sprint', start: [509, -700, 0], route: [[506, -610], [490, -500], [482, -380], [482, -80], [400, -80], [400, 240], [482, 240], [482, 440]] }) } },
    { id: 'kottai', hang: -6.5, name: 'Kottai Knights', ta: 'கோட்டை', area: 'West District', col: 0xffd166, motif: 'fort', home: [-555.5, 300, Math.PI],
      turf: { rect: [-1053, -893, -547, 653] },
      members: [
        { name: 'Lake Lavanya', car: 'legend', say: 'Hit all my checkpoints round Neelam Lake before time runs out!', ev: () => ({ type: 'cps', start: [-555.5, -200, Math.PI], pts: [[-700, -240], [-1040, -240], [-1040, 160], [-760, 160], [-560, 0]], limit: 85 }) },
        { name: 'Tower Thambi', car: 'blaze', say: 'From the fort to the IT towers. Fastest wins!', ev: () => ({ type: 'sprint', start: [-560, 600, Math.PI], route: [[-560, 160], [-560, -400], [-1040, -400], [-1040, -880], [-560, -880]] }) }],
      boss: { name: 'Kottai Raja', rule: 'police', paint: 0xd4a640, fin: 'gold',
        car: { id: 'cy_kottai', name: 'Kottai Sentinel', max: 90, accel: 34, grip: 10.2, turn: 2.5, size: [2.15, 0.58, 4.6], cabin: [1.6, 0.5, 1.8, -0.3], wide: true, gtWing: true, scoop: true, headRound: true, tail: 'round', quad: true, desc: 'Kottai Raja\'s golden armoured coupe with fort-wall stripes. Won from the Kottai Knights.' },
        intro: ['These fort walls have stood for three hundred years.', 'You will not get past them! Two laps. And the police join us halfway!'], lose: ['The gates are open for you now, champion.', 'Take the Kottai Sentinel. It is yours!'],
        ev: () => Object.assign({ type: 'circuit' }, cyLoop([[-560, -560], [-1040, -560], [-1040, 160], [-560, 160]], 2)) } },
    { id: 'kappal', hang: 6.5, name: 'Kappal Crew', ta: 'கப்பல்', area: 'North: Beach Town & Harbour', col: 0x4f8cff, motif: 'anchor', home: [315.5, -1300, Math.PI],
      turf: { rect: [-420, -1720, 745, -884] },
      members: [
        { name: 'Crane Kumar', car: 'shadow', say: 'The harbour is my playground. Out-drift me!', ev: () => ({ type: 'drift', start: [315.5, -1300, Math.PI], need: 3000, r: 360 }) },
        { name: 'Net Nandhini', car: 'rally', say: 'Race me from Beach Town to the big ships!', ev: () => ({ type: 'sprint', start: [-320, -700, Math.PI], route: [[-320, -1040], [160, -1040], [160, -1440], [480, -1440]] }) }],
      boss: { name: 'Admiral Nangooram', rule: 'storm', paint: 0x26303a, fin: 'matte',
        car: { id: 'cy_nangooram', name: 'Nangooram GT', max: 95, accel: 33, grip: 10.5, turn: 2.5, size: [2.1, 0.5, 4.9], cabin: [1.5, 0.48, 1.9, -0.1], duck: true, wide: true, tail: 'boomerang', diffuser: true, vents: true, desc: 'The Admiral\'s gunmetal grand tourer with glowing blue anchors. Won from the Kappal Crew.' },
        intro: ['Drop anchor, kid. You are not going anywhere!', 'Two laps of my harbour, in a thunderstorm. Hold on tight!'], lose: ['Blistering barnacles! You are fast!', 'My Nangooram GT is yours now. Sail her well!'],
        ev: () => Object.assign({ type: 'circuit' }, cyLoop([[-320, -880], [-320, -1200], [320, -1200], [320, -880]], 2)) } },
    { id: 'malai', hang: 7, name: 'Malai Goats', ta: 'மலை', area: 'Sea View Hill', col: 0x9dff3a, motif: 'peak', home: null,
      turf: { circle: () => [HILL_C.x, HILL_C.z, HILL_C.r + 30] },
      members: [
        { name: 'Goat Gopi', car: 'rally', say: 'Goats climb the fastest. Race me to the top!', ev: () => { const R = HR(); return { type: 'sprint', start: [R.x[8], R.z[8], Math.atan2(R.tx[8], R.tz[8])], route: cyAlong(R, 20, R.n - 3, 12, 0) }; } },
        { name: 'Mist Malar', car: 'kaze', say: 'Slide round the hill bends with me. Beat my score!', ev: () => { const R = HR(), i = 40; return { type: 'drift', start: [R.x[i], R.z[i], Math.atan2(R.tx[i], R.tz[i])], need: 2400, r: 320, at: [HILL_C.x, HILL_C.z] }; } }],
      boss: { name: 'Malai Mani', rule: 'nonos', paint: 0x2f8a3a, fin: 'shiny',
        car: { id: 'cy_malai', name: 'Malai Peak', max: 88, accel: 34, grip: 11.5, turn: 2.7, size: [1.98, 0.66, 4.2], cabin: [1.66, 0.58, 1.95, -0.2], lift: 0.6, rain: true, spoiler: true, scoop: true, desc: 'Malai Mani\'s mountain rally car with glowing lime peaks. Won from the Malai Goats.' },
        intro: ['Up here the air is thin and the bends are sharp.', 'Race me all the way DOWN my mountain. No nitro, only skill!'], lose: ['You came down like a mountain goat!', 'The Malai Peak is yours. Wave from the top!'],
        ev: () => { const R = HR(), a = R.n - 6; return { type: 'sprint', start: [R.x[a], R.z[a], Math.atan2(-R.tx[a], -R.tz[a])], route: cyAlong(R, a - 12, 6, 12, 0) }; } } },
    { id: 'tiger', hang: 4.5, name: 'Toll Gate Tigers', ta: 'புலி', area: 'South Expressway', col: 0xff6a2a, motif: 'tiger', home: null,
      turf: { road: 'South Expressway' },
      members: [
        { name: 'Turbo Tara', car: 'hyper', say: 'Lights go green, I go ZOOM. Drag race me!', ev: () => ({ type: 'drag', dist: 400, k: 0.97 }) },
        { name: 'Rocket Rafi', car: 'shadow', say: '800 metres. Can you change gear as fast as me?', ev: () => ({ type: 'drag', dist: 800, k: 0.99 }) }],
      boss: { name: 'Tiger Thambi', rule: 'police', paint: 0xff7a1a, fin: 'candy',
        car: { id: 'cy_tiger', name: 'Tiger Stripe', max: 104, accel: 36, grip: 10, turn: 2.5, size: [2.12, 0.42, 4.95], cabin: [1.4, 0.46, 1.75, 0.1], hyper: true, gtWing: true, tail: 'halo', diffuser: true, wide: true, desc: 'Tiger Thambi\'s orange hypercar with black tiger stripes. Won from the Toll Gate Tigers.' },
        intro: ['The expressway is MY road. Roar!', 'Race me down to the far side. The police join us halfway!'], lose: ['Rrrr... you are the real tiger.', 'Take my Tiger Stripe. Don\'t scratch it!'],
        ev: () => { const R = cyRoad('South Expressway'); if (!R) return null; const a = cyIdx(R, 150), b = cyIdx(R, 2700), P = cyAlong(R, a, b, 25, 7); return { type: 'sprint', start: [P[0][0], P[0][1], cyHead(P[0], P[1])], route: P.slice(1) }; } } },
    { id: 'vayal', hang: 8, name: 'Coconut Cruisers', ta: 'வயல்', area: 'Countryside', col: 0x3ddc84, motif: 'paddy', home: null,
      turf: { circle: () => [-1450, 2150, 760] },
      members: [
        { name: 'Mango Mala', car: 'sunset', say: 'Slide past the paddy fields. Beat my drift score!', ev: () => { const S = EXTRA_SPOTS.find(s => s.area === 'Paddy Fields') || EXTRA_SPOTS.find(s => s.area === 'Pudur'); return S ? { type: 'drift', start: [S.x, S.z, S.h], need: 2800, r: 420 } : null; } },
        { name: 'Tractor Thiru', car: 'tusker', say: 'Visit all my farm checkpoints before my tea gets cold!', ev: () => { const R = cyRoad('Pudur Road'); if (!R) return null; const pts = [0.2, 0.36, 0.52, 0.68, 0.84, 0.97].map(f => { const i = Math.round(f * (R.n - 1)); return [R.x[i] + R.tz[i] * 2.5, R.z[i] - R.tx[i] * 2.5]; }); return { type: 'cps', start: [R.x[6] + R.tz[6] * 2.5, R.z[6] - R.tx[6] * 2.5, Math.atan2(R.tx[6], R.tz[6])], pts, limit: Math.round(R.len / 17 + 25) }; } }],
      boss: { name: 'Kaatu Kannan', rule: 'rain', paint: 0x1f7a3a, fin: 'shiny',
        car: { id: 'cy_paddy', name: 'Paddy Panther', max: 92, accel: 32, grip: 11, turn: 2.55, size: [2.0, 0.55, 4.5], cabin: [1.58, 0.5, 1.8, -0.35], headRound: true, gtWing: true, tail: 'round', vents: true, desc: 'Kaatu Kannan\'s jungle-green coupe with golden paddy stalks. Won from the Coconut Cruisers.' },
        intro: ['Out here the roads are long and the rain is heavy.', 'Race me down Lake Road in the monsoon!'], lose: ['Wah! Even the rain could not stop you.', 'The Paddy Panther is yours. Drive it home!'],
        ev: () => { const R = cyRoad('Lake Road'); if (!R) return null; const P = cyAlong(R, 4, R.n - 4, 6, 2.5); return { type: 'sprint', start: [P[0][0], P[0][1], cyHead(P[0], P[1])], route: P.slice(1) }; } } },
    { id: 'theevu', hang: 6, name: 'Theevu Stars', ta: 'தீவு', area: 'The Islands', col: 0xb28cff, motif: 'star', home: null,
      turf: { isles: [0, 1] },
      members: [
        { name: 'Shell Shalini', car: 'aero', say: 'One lap round the sand dunes, the other way round. Ready, steady...', ev: () => Object.assign({ type: 'circuit' }, cyLoop(cyIsle(ISLANDS[1], 8, 0.34, 0.5, true), 1)) },
        { name: 'Palm Pandi', car: 'rally', say: 'Find all my checkpoints under the blossom trees of Sakura Isle. Quick!', ev: () => { const I = ISLANDS[0], P = cyIsle(I, 6, 0.32, 0.6, true), s = clearNear(I.x, I.z + I.r * 0.4, 8, true); return { type: 'cps', start: [s.x, s.z, Math.PI], pts: P, limit: 100 }; } }],
      boss: { name: 'Pearl Priya', rule: 'nonos', paint: 0xeef6ff, fin: 'pearl',
        car: { id: 'cy_pearl', name: 'Pearl Drift', max: 96, accel: 34, grip: 10.8, turn: 2.55, size: [2.08, 0.44, 4.8], cabin: [1.44, 0.46, 1.7, 0.05], spoiler: true, hyper: true, tail: 'halo', centrePipes: true, wide: true, desc: 'Pearl Priya\'s pearly island racer with glowing violet stars. Won from the Theevu Stars.' },
        intro: ['The islands shine like pearls, and so do I!', 'Two laps of Dune Isle. No nitro. Sparkle!'], lose: ['You out-sparkled me!', 'My Pearl Drift is yours. Shine bright!'],
        ev: () => Object.assign({ type: 'circuit' }, cyLoop(cyIsle(ISLANDS[1], 8, 0.48, 0.62), 2)) } },
  ];
  // the final boss: the city's top racer
  const CY_FINAL = { id: 'final', name: 'Sooravali', ta: 'சூறாவளி', area: 'All of Chennai', col: 0x7af5ff, motif: 'whirl',
    boss: { name: 'Sooravali', rule: 'storm', police: true, paint: 0x14101e, fin: 'galaxy',
      car: { id: 'cy_sooravali', name: 'Sooravali Zero', max: 110, accel: 39, grip: 11.2, turn: 2.65, size: [2.14, 0.4, 5.0], cabin: [1.36, 0.46, 1.8, 0.12], hyper: true, gtWing: true, tail: 'boomerang', diffuser: true, wide: true, vents: true, duck: true, quad: true, desc: 'The whirlwind\'s own hypercar, black with glowing cyan lightning. Won by beating the best racer in Chennai.' },
      intro: ['So. You beat all eight crews. Impressive.', 'But I am Sooravali, the whirlwind of Chennai.', 'Beach, harbour, fort and expressway. A storm, and the police. Try to keep up!'],
      lose: ['Nobody has ever beaten me... until today.', 'Take the Sooravali Zero. Chennai is YOUR city now!'],
      ev: () => { const R = cyRoad('South Expressway'), H = R ? cyAlong(R, 2, cyIdx(R, 1500), 25, 7) : [[-480, 700]];
        return { type: 'sprint', start: [484.5, 40, Math.PI], route: [[482, -300], [482, -700], [480, -880], [160, -880], [-560, -880], [-560, -400], [-560, 160], [-560, 480], [-480, 480], ...H] }; } } };
  // prize cars: secret until you win them, each with its own glowing livery (drawn below)
  const CY_ALL = [...CREWS, CY_FINAL];
  CY_ALL.forEach((C, i) => { C.i = i; const B = C.boss; B.car.decal = 0x0c1d00 + i + 1; CARS.push(Object.assign({ price: 0, secret: true }, B.car)); });

  /* ---------- drawings: crew tags and liveries ---------- */
  function cyMotif(g, motif, cx, cy, s, col, lw){
    g.save(); g.translate(cx, cy); g.scale(s, s); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw || 6; g.lineCap = g.lineJoin = 'round';
    const P = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
    if (motif === 'kolam'){ for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){ g.beginPath(); g.arc(i * 22, j * 22, 4.5, 0, 7); g.fill(); }
      for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]){ g.beginPath(); g.arc(a * 22, b * 22, 15, 0, 7); g.stroke(); } g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); }
    else if (motif === 'wave'){ for (let k = -1; k <= 1; k++){ g.beginPath(); for (let x = -40; x <= 40; x += 2) g.lineTo(x, k * 20 + Math.sin(x / 9 + k) * 8); g.stroke(); } }
    else if (motif === 'fort'){ P([[-40, 32], [-40, -14], [-28, -14], [-28, -26], [-16, -26], [-16, -14], [-6, -14], [-6, -26], [6, -26], [6, -14], [16, -14], [16, -26], [28, -26], [28, -14], [40, -14], [40, 32]]); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 18, 12, Math.PI, 0); g.lineTo(12, 32); g.moveTo(-12, 32); g.lineTo(-12, 18); g.stroke(); }
    else if (motif === 'anchor'){ g.beginPath(); g.arc(0, -30, 8, 0, 7); g.stroke(); P([[0, -22], [0, 36]]); g.stroke(); P([[-18, -10], [18, -10]]); g.stroke(); g.beginPath(); g.arc(0, 8, 30, 0.25, Math.PI - 0.25); g.stroke(); P([[-34, 18], [-28, 12], [-22, 22]]); g.stroke(); P([[34, 18], [28, 12], [22, 22]]); g.stroke(); }
    else if (motif === 'peak'){ P([[-42, 30], [-14, -18], [0, 4], [16, -32], [42, 30]]); g.closePath(); g.stroke(); P([[10, -22], [16, -32], [22, -22]]); g.stroke(); g.beginPath(); g.arc(-30, -26, 7, 0, 7); g.fill(); }
    else if (motif === 'tiger'){ for (let k = -1; k <= 1; k++){ g.beginPath(); g.moveTo(-34, k * 22 - 6); g.quadraticCurveTo(0, k * 22 + 14, 34, k * 22 - 10); g.lineTo(18, k * 22 + 2); g.stroke(); } }
    else if (motif === 'paddy'){ for (const x of [-22, 0, 22]){ P([[x, 34], [x, -20]]); g.stroke(); for (let k = 0; k < 4; k++){ g.beginPath(); g.ellipse(x - 6, -14 + k * 11, 6, 3, -0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 6, -18 + k * 11, 6, 3, 0.6, 0, 7); g.fill(); } } }
    else if (motif === 'star'){ const p = []; for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 15 : 36; p.push([Math.cos(a) * r, Math.sin(a) * r - 4]); } P(p); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-42, 34); g.quadraticCurveTo(0, 22, 42, 34); g.stroke(); }
    else if (motif === 'whirl'){ g.beginPath(); for (let t = 0; t < 4.2 * Math.PI; t += 0.15){ const r = 3 + t * 2.8; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.stroke(); P([[6, -40], [-8, -4], [6, -4], [-6, 40]]); g.stroke(); }
    g.restore();
  }
  // the crew tag: a round badge in the crew's colour with its symbol and short name
  function cyLogo(C){
    if (CY.logos[C.id]) return CY.logos[C.id];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), hx = cyHex(C.col);
    g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fillStyle = '#1a0f2e'; g.fill(); g.lineWidth = 7; g.strokeStyle = hx; g.stroke();
    g.beginPath(); g.arc(64, 64, 50, 0, 7); g.lineWidth = 2; g.strokeStyle = hx + '88'; g.stroke();
    cyMotif(g, C.motif, 64, 56, 0.72, hx, 6);
    g.font = '700 20px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff3f8'; g.fillText(C.name.split(' ')[0].toUpperCase(), 64, 104, 96);
    return (CY.logos[C.id] = { canvas: c, url: c.toDataURL() });
  }
  // the boss car's side livery: a band of the crew's symbol that glows at night (it takes the place of the flame decal)
  function cyLivery(C){
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'), hx = cyHex(C.col), dark = C.id === 'tiger';
    const ink = dark ? '#140c10' : hx;
    if (C.motif === 'tiger'){ for (let k = 0; k < 7; k++){ const x = 40 + k * 66; g.fillStyle = ink; g.beginPath(); g.moveTo(x, 18); g.quadraticCurveTo(x + 34, 70, x + 8, 142); g.lineTo(x + 26, 142); g.quadraticCurveTo(x + 50, 70, x + 22, 18); g.closePath(); g.fill(); } }
    else {
      g.fillStyle = ink; g.fillRect(0, 128, 512, 8); g.fillRect(0, 24, 512, 4);
      for (let k = 0; k < 5; k++) cyMotif(g, C.motif, 52 + k * 102, 76, 0.85 - k * 0.07, ink, 7);
    }
    const tx = new THREE.CanvasTexture(c); tx.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.3, metalness: 0.4, emissive: dark ? 0x000000 : 0xffffff, emissiveMap: dark ? null : tx, emissiveIntensity: dark ? 0 : 0.55, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  // makeCar asks decalMat(colour) for the side decal; each prize car has its own colour key, so we hand back its livery (made the first time it is needed)
  CY_ALL.forEach(C => { let M = null; Object.defineProperty(decalMatCache, C.boss.car.decal, { configurable: true, get: () => M || (M = cyLivery(C)), set: v => { M = v; } }); });

  /* ---------- progress ---------- */
  const cyBeat = (C, i) => !!cySave().b[C.id + ':' + i];
  const cyBossBeat = C => C === CY_FINAL ? !!cySave().fin : !!cySave().boss[C.id];
  const cyBossOpen = C => C === CY_FINAL ? CREWS.every(cyBossBeat) : C.members.every((M, i) => cyBeat(C, i));
  const cyTurfs = () => CREWS.filter(cyBossBeat).length;
  function cyHomeOf(C){
    if (C.homeP) return C.homeP;
    let h = C.home;
    if (!h && C.id === 'malai'){ const R = hillRoad, i = 6; h = [R.x[i] + R.tz[i] * 3, R.z[i] - R.tx[i] * 3, Math.atan2(R.tx[i], R.tz[i])]; }
    if (!h && C.id === 'tiger'){ const R = cyRoad('South Expressway'); if (R){ const i = cyIdx(R, 110); h = [R.x[i] + R.tz[i] * 13.5, R.z[i] - R.tx[i] * 13.5, Math.atan2(R.tx[i], R.tz[i])]; } }
    if (!h && C.id === 'vayal'){ const S = EXTRA_SPOTS.find(s => s.area === 'Anna Tea Stall') || EXTRA_SPOTS.find(s => s.area === 'Pudur'); if (S) h = [S.x, S.z, S.h]; }
    if (!h && C.id === 'theevu'){ const I = ISLANDS[1], p = clearNear(I.x - I.r * 0.2, I.z + I.r * 0.25, 8); h = [p.x, p.z, 0]; }
    return (C.homeP = h || [0, 0, 0]);
  }
  function cyInTurf(C, x, z){
    const T = C.turf; if (!T) return false;
    if (T.rect) return x > T.rect[0] && x < T.rect[2] && z > T.rect[1] && z < T.rect[3];
    if (T.circle){ const [cx, cz, r] = T.circle(); return Math.hypot(x - cx, z - cz) < r; }
    if (T.isles) return T.isles.some(k => { const I = ISLANDS[k]; return Math.hypot(x - I.x, z - I.z) < I.r + 40; });
    if (T.road){ const R = cyRoad(T.road); if (!R) return false; for (let i = 0; i < R.n; i += 10) if (Math.abs(R.x[i] - x) < 30 && Math.abs(R.z[i] - z) < 30) return true; }
    return false;
  }

  /* ---------- starting an event ---------- */
  const CY_G = { name: 'Crew race', cd: 0 };
  function cyReady(){
    // be in Free Roam, in your own car, with no mission or police
    if (game.mission){ banner('', 'Finish the mission first (or press ' + keyName('quit') + ')', 'var(--pink)'); return false; }
    if (LG.RX.drag) LG.dragClear();
    if (game.mode !== 'free' || game.inPlane || game.inSpace || game.inRocket || game.inSurface || game.loopRun) startMode('free');
    else if (game.onFoot || !game.player || !game.player.owned) equipCurrent(focus().x, focus().z, focus().h);
    if (game.heat > 0) setHeat(0);
    if (game.state !== 'play') resume();
    return true;
  }
  // a crew racer: their own car and paint, the same engine sums as yours (k = how close to your car's speed they get)
  function cyRival(spec, col, name, nameCol, k, at, fin){
    const P = statsFor(game.player), dk = 1 + (DIFFS[game.raceCfg.diff].k - 1) * 0.6;
    const r = newCar(makeCar(spec, col, 'player', null, { rim: RIMS.black, glow: 0 }), spec);
    if (fin) applyFinish(r.mesh.userData.bodyMat, fin);
    r.spec = Object.assign({}, spec, { accel: Math.max(14, P.accel * k * dk), grip: Math.max(8, P.grip), turn: P.turn });
    Object.assign(r, { name, x: at[0], z: at[1], h: at[2], idx: 0, stuck: 0, done: false, rival: true, steerVis: 0, cy: true });
    r.y = r.gy = groundAt(r.x, r.z);
    r.vmax = Math.max(24, P.max * k * dk); r.label = makeLabel(name, nameCol, 5); scene.add(r.label); syncMesh(r); game.rivals.push(r);
    return r;
  }
  const cySide = (S, d) => [S[0] + Math.cos(S[2]) * d, S[1] - Math.sin(S[2]) * d, S[2]];
  function cyStart(C, which){
    const boss = which === 'boss', M = boss ? C.boss : C.members[which], E = M.ev && M.ev();
    if (!E){ banner('', 'That race is not ready here', 'var(--pink)'); return; }
    if (boss && !cyBossOpen(C)){ banner('', C === CY_FINAL ? 'Beat all eight crew bosses first' : 'Beat both crew members first', 'var(--pink)'); return; }
    if (!cyReady()) return;
    const hx = cyHex(C.col);
    if (E.type === 'drag') return cyDrag(C, which, M, E);
    const spec = boss ? CARS.find(c => c.id === M.car.id) : (CARS.find(c => c.id === M.car) || CARS[0]);
    const again = boss ? cyBossBeat(C) : cyBeat(C, which), ci = C.i;
    const pay = boss ? (C === CY_FINAL ? 250000 : 40000 + ci * 8000) : 5000 + ci * 1500;
    const m = game.mission = { g: CY_G, type: 'crew', cy: true, crew: C, which, boss, M, E, t: 0, count: 0, last: 0, hits: 0, cp: 0, wp: 0, limit: 90,
      reward: again ? Math.round(pay * (boss ? 0.2 : 0.3) / 50) * 50 : pay, xp: again ? (boss ? 150 : 60) : boss ? (C === CY_FINAL ? 1500 : 600) : 200,
      title: `${CY_EV[E.type][0]} ${boss ? 'BOSS · ' : ''}${CY_EV[E.type][1]} vs ${M.name}`, upd: cyUpd, cars: [], rule: boss ? M.rule : null, hx };
    $('missionBox').hidden = false; $('mTitle').textContent = m.title; objMarker.visible = false; setWaypoint(null); $('banner').classList.remove('show');
    const S = E.start; placePlayer(S[0], S[1], S[2]);
    if (E.type === 'sprint' || E.type === 'circuit'){
      const lat = E.type === 'circuit' && C.id === 'theevu' ? 3.5 : 2.4;
      placePlayer(...cySide(S, lat)); m.pin = cySide(S, lat);
      const k = boss ? (C === CY_FINAL ? 1.02 : 0.96 + ci * 0.004) : 0.86 + ci * 0.006;
      m.rv = cyRival(spec, boss ? M.paint : C.col, M.name, hx, k, cySide(S, -lat), boss ? M.fin : null); m.rpin = cySide(S, -lat);
      m.route = E.route; m.hold = 3.2; m.limit = Math.round(cyLen([[S[0], S[1]], ...E.route]) / 17 + 30);
      setObjective({ x: E.route[0][0], z: E.route[0][1] }, C.col);
    } else if (E.type === 'tag'){
      const P = statsFor(game.player), f = focus(), a = Math.random() * 6.28;
      const c = spawnRunner(spec, C.col, clamp(f.x + Math.sin(a) * 70, -470, 470), clamp(f.z + Math.cos(a) * 70, -470, 470), 'flee', { vmax: Math.min(40, P.max * 0.74), hp: 99, ring: C.col });
      c.label = makeLabel(M.name, hx, 5); scene.add(c.label); m.cars.push(c); m.need = E.hits; m.limit = E.limit;
      m.onHit = (mm, car) => { mm.hits++; car.vmax = Math.min(car.vmax + 1.5, 46); emitSparks(car.x, 1.2, car.z, 16); banner(`TAG ${mm.hits} / ${mm.need}`, mm.hits < mm.need ? 'Again!' : '', hx); };
    } else if (E.type === 'cps'){
      m.pts = E.pts; m.limit = E.limit; setObjective({ x: E.pts[0][0], z: E.pts[0][1] }, C.col);
    } else if (E.type === 'drift'){
      m.need = E.need; m.limit = 45; m.at = E.at || [S[0], S[1]]; m.r = E.r;
    }
    cyRuleStart(m);
    // the intro: the camera goes to the racer's car while they say their piece (bosses get a name card and two lines)
    const at = m.rv || m.cars[0], shot = at ? { shot: 'orbit', at } : null, low = at ? { shot: 'low', at } : null;
    const lines = boss ? M.intro.map((t, i) => [M.name.toUpperCase(), t, hx, i === 0 ? shot : low]) : [[M.name.toUpperCase(), M.say, hx, shot]];
    if (boss) lines.push(['YOU', C === CY_FINAL ? 'Let\'s settle this. Whoever wins owns the city.' : 'Your turf is about to be mine.', YOU]);
    if (boss) cyCard(C, M);
    game.player.vx = game.player.vz = 0;
    playCine(lines, () => { cyCard(null); if (game.mission !== m) return; banner(boss ? M.name.toUpperCase() : CY_EV[E.type][1].toUpperCase(), boss && m.rule ? CYR[m.rule].ic + ' ' + CYR[m.rule].name + (M.police ? ' · ' + CYR.police.name : '') : M.name, hx); blip(660, .15, 'triangle'); });
    ST.crewRaces = (ST.crewRaces || 0) + 1;
  }
  // the boss's name card during the intro
  function cyCard(C, M){
    const el = $('cyName'); if (!C){ el.hidden = true; return; }
    $('cyNLogo').src = cyLogo(C).url; $('cyNKick').textContent = C === CY_FINAL ? 'Final boss · the top racer in Chennai' : `Boss · ${C.name} · ${C.area}`;
    $('cyNName').textContent = M.name; $('cyNName').style.color = cyHex(C.col);
    $('cyNCar').textContent = 'Car: ' + M.car.name; $('cyNRule').textContent = M.rule ? 'Rule: ' + CYR[M.rule].ic + ' ' + CYR[M.rule].name + (M.police ? ' · ' + CYR.police.ic + ' ' + CYR.police.name : '') : '';
    el.hidden = false;
  }
  // special rules for boss races
  function cyRuleStart(m){
    const r = m.rule; m.nosSave = game.nos;
    if (r === 'rain' || r === 'storm'){ m.wx = game.WX.manual; game.WX.manual = true; game.rainTarget = 1; game.rainI = Math.max(game.rainI, 0.7); game.weatherT = 600; m.stT = 6; }
  }
  function cyRules(m, dt, frac){
    if (m.rule === 'nonos') game.nos = 0;
    if ((m.rule === 'police' || m.M.police) && !m.copped && frac >= 0.5){ m.copped = true; setHeat(1); dispatchMsg('All units: street racers on the move!'); banner('POLICE!', 'The police joined the race · keep going!', 'var(--pink)'); }
    if (m.rule === 'storm' && (m.stT -= dt) <= 0){ m.stT = 5 + Math.random() * 6; strike(); }
  }
  function cyRuleEnd(m){
    if (m.wx !== undefined){ game.WX.manual = m.wx; if (!game.WX.manual){ game.rainTarget = game.WX.live ? game.WX.rain : 0; game.weatherT = 40; } m.wx = undefined; }
    if (m.rule === 'nonos') game.nos = Math.max(game.nos, m.nosSave || 0);
    if (m.copped && game.heat > 0) setHeat(0);
  }
  function cyEnd(m){
    if (!m || m.ended) return; m.ended = true;
    cyRuleEnd(m); cyCard(null);
    const r = m.rv; if (r){ const i = game.rivals.indexOf(r); if (i >= 0) game.rivals.splice(i, 1); freeObj(r.mesh, r.label); }
    for (const c of m.cars){ freeObj(c.mesh, c.label); } m.cars.length = 0;
  }
  onHook('event', type => { if (type === 'mission' && game.mission && game.mission.cy) cyEnd(game.mission); });

  /* ---------- the event each frame ---------- */
  function cyUpd(m, dt){
    const E = m.E, C = m.crew, f = focus(), name = m.M.name;
    if (E.type === 'drift'){
      const inside = Math.hypot(f.x - m.at[0], f.z - m.at[1]) < m.r;
      if (inside && game.drift.on && inCar() && game.drift.pts > m.last) m.count += game.drift.pts - m.last; m.last = game.drift.on ? game.drift.pts : 0;
      if (m.count >= m.need) return cyWin(m);
      if (m.t >= m.limit - 0.1) return { fail: `${name} wins · ${m.need.toLocaleString('en-IN')} vs ${Math.round(m.count).toLocaleString('en-IN')}` };
      m.arrowTo = inside ? null : { x: m.at[0], z: m.at[1] };
      return inside ? `Your drift ${Math.round(m.count).toLocaleString('en-IN')} · ${name} ${m.need.toLocaleString('en-IN')} · hold ${keyName('hand')} and slide!` : `Go back to ${C.area} to score!`;
    }
    if (E.type === 'tag'){
      const c = m.cars[0]; if (!c) return { fail: 'The race was cancelled' };
      stepRunner(c, dt); c.label.position.set(c.x, 4.4, c.z); m.arrowTo = c;
      const d = Math.hypot(c.x - f.x, c.z - f.z);
      if (m.hits >= m.need) return cyWin(m);
      if (d > 420) return { fail: `${name} got away!` };
      return `Bump ${name}'s car · ${m.hits} / ${m.need} · ${Math.round(d)} m`;
    }
    if (E.type === 'cps'){
      const P = m.pts[m.cp], d = Math.hypot(f.x - P[0], f.z - P[1]);
      if (!game.onFoot && d < 13){ m.cp++; blip(900 + m.cp * 90, .12, 'triangle'); if (m.cp >= m.pts.length) return cyWin(m); setObjective({ x: m.pts[m.cp][0], z: m.pts[m.cp][1] }, m.cp === m.pts.length - 1 ? 0xffd166 : C.col); }
      return `Checkpoint ${m.cp + 1} / ${m.pts.length} · ${Math.round(d)} m`;
    }
    // sprint or circuit against the racer
    const r = m.rv; if (!r || !game.rivals.includes(r)) return { fail: 'The race was cancelled' };
    if (m.hold > 0){
      if (LG.ahGate(m, dt)) m.hold -= dt; else m.cnt = Math.ceil(m.hold); const n = Math.ceil(m.hold);   // waits for you (group AH)
      if (n !== m.cnt){ m.cnt = n; if (n > 0){ banner(String(n), 'Get ready…', 'var(--gold)'); blip(660, .15, 'triangle'); } else { banner('GO!', m.boss ? 'Beat ' + name + '!' : 'Race ' + name + '!', m.hx); blip(990, .3, 'triangle'); } }
      const p = m.pin, q = m.rpin; game.player.x = p[0]; game.player.z = p[1]; game.player.h = p[2]; game.player.vx = game.player.vz = 0; syncMesh(game.player, 0);
      r.x = q[0]; r.z = q[1]; r.h = q[2]; r.vx = r.vz = 0; syncMesh(r); r.label.position.set(r.x, 3.6, r.z); m.t = 0;
      if (m.rule === 'nonos') game.nos = 0;
      return 'Get ready…';
    }
    LG.srRivalStep(r, m.route, dt); r.label.position.y = (r.y || 0) + 3.6;
    const N = m.route.length, W = m.route[m.wp], dW = Math.hypot(f.x - W[0], f.z - W[1]);
    if (!game.onFoot && dW < (m.wp === N - 1 ? 13 : 26)){
      if (m.wp === N - 1) return cyWin(m);
      m.wp++; blip(1000, .1, 'triangle'); setObjective({ x: m.route[m.wp][0], z: m.route[m.wp][1] }, m.wp === N - 1 ? 0xffd166 : C.col);
    }
    cyRules(m, dt, m.wp / N);
    if (r.done) return { fail: `${name} got there first!` };
    const ri = Math.min(r.idx, N - 1), me = m.wp * 10000 - dW, them = ri * 10000 - Math.hypot(r.x - m.route[ri][0], r.z - m.route[ri][1]);
    const lap = E.laps > 1 ? ` · Lap ${Math.min(E.laps, Math.floor(Math.max(0, m.wp - 1) / ((N - 1) / E.laps)) + 1)} / ${E.laps}` : '';
    return `${me >= them ? '1st' : '2nd'} vs ${name}${lap} · Checkpoint ${m.wp + 1} / ${N} · ${Math.round(dW)} m`;
  }
  function cyWin(m){
    const C = m.crew, S = cySave();
    addXP(m.xp, (m.boss ? 'Beat boss ' : 'Beat ') + m.M.name); ST.crewWins = (ST.crewWins || 0) + 1;
    if (m.boss){
      const first = !cyBossBeat(C);
      if (C === CY_FINAL) S.fin = 1; else S.boss[C.id] = 1; persist(); ST.bossWins = (ST.bossWins || 0) + 1;
      endMission(true, `You beat ${m.M.name}!`); gameEvent('crewBoss', { crew: C.id, first });
      setTimeout(() => { if (game.state !== 'play' || game.mission) return cyBossWon(C, first); playCine(m.M.lose.map(t => [m.M.name.toUpperCase(), t, m.hx, { shot: 'orbit' }]), () => cyBossWon(C, first)); }, 1400);
    } else {
      S.b[C.id + ':' + m.which] = 1; persist();
      endMission(true, `You beat ${m.M.name}!` + (cyBossOpen(C) && !cyBossBeat(C) ? ' · ' + C.boss.name + ' wants to race you!' : ''));
      gameEvent('crewWin', { crew: C.id, member: m.which });
    }
    return '';
  }
  // the boss's car comes to your garage, in its own paint, and the area becomes your turf
  function cyBossWon(C, first){
    const B = C.boss, id = B.car.id;
    if (first){ if (!game.save.owned.includes(id)) game.save.owned.push(id); const P = paintFor(id); P.col = B.paint; P.fin = B.fin; persist(); }
    blip(880, .3, 'triangle'); setTimeout(() => blip(1320, .4, 'triangle'), 160);
    if (game.state !== 'play'){ banner(C === CY_FINAL ? 'CHAMPION OF CHENNAI' : 'TURF WON', first ? B.car.name + ' is in your garage' : '', cyHex(C.col)); return; }
    CY.won = C; const L = cyLogo(C); $('cyWLogo').src = L.url;
    $('cyWKick').textContent = C === CY_FINAL ? 'Final boss beaten' : `${C.name} · ${C.area}`;
    $('cyWTitle').textContent = C === CY_FINAL ? 'Champion of Chennai!' : first ? 'Turf won!' : 'Boss beaten again!';
    $('cyWCar').textContent = first ? B.car.name : 'Rematch won';
    $('cyWCash').textContent = first ? `is in your garage · ${B.car.desc.split('.')[0]}` : 'You already own their car';
    $('cyWSay').textContent = C === CY_FINAL ? 'Every crew in Chennai waves at you now.' : first ? `${C.area} is your turf now. ${C.name} will wave when they see you!` : '';
    $('cyWDrive').hidden = !first;
    drawCyWinCar(C);
    game.state = 'cypanel'; CY.openT = performance.now(); for (const k in keys) keys[k] = false; $('touch').hidden = true; $('cyWin').hidden = false; $('banner').classList.remove('show');
  }
  // a little picture of the prize car's livery band for the win card
  function drawCyWinCar(C){
    const cv = $('cyWPic'), g = cv.getContext('2d'), W = cv.width, H = cv.height, B = C.boss, M = decalMatCache[B.car.decal];
    g.clearRect(0, 0, W, H); g.fillStyle = cyHex(B.paint); g.beginPath();
    g.moveTo(10, H * 0.72); g.lineTo(18, H * 0.46); g.quadraticCurveTo(W * 0.3, H * 0.4, W * 0.38, H * 0.2); g.lineTo(W * 0.66, H * 0.2); g.quadraticCurveTo(W * 0.8, H * 0.34, W - 12, H * 0.46); g.lineTo(W - 6, H * 0.72); g.closePath(); g.fill();
    if (M && M.map && M.map.image) g.drawImage(M.map.image, 24, H * 0.4, W - 48, H * 0.3);
    g.fillStyle = 'rgba(160,220,255,.55)'; g.beginPath(); g.moveTo(W * 0.4, H * 0.25); g.lineTo(W * 0.64, H * 0.25); g.lineTo(W * 0.74, H * 0.42); g.lineTo(W * 0.34, H * 0.42); g.closePath(); g.fill();
    for (const x of [W * 0.22, W * 0.78]){ g.beginPath(); g.arc(x, H * 0.74, H * 0.15, 0, 7); g.fillStyle = '#121016'; g.fill(); g.beginPath(); g.arc(x, H * 0.74, H * 0.07, 0, 7); g.fillStyle = '#9a9aa8'; g.fill(); }
  }
  $('cyWDrive').onclick = () => { const C = CY.won; cyWinClose(); if (C){ game.save.current = C.boss.car.id; persist(); equipCurrent(); banner(C.boss.car.name.toUpperCase(), 'Your new ride!', cyHex(C.col)); } };
  $('cyWOk').onclick = () => cyWinClose();
  $('cyWCrews').onclick = () => { cyWinClose(); cyOpen('play'); };
  function cyWinClose(){ $('cyWin').hidden = true; if (game.state === 'cypanel'){ game.state = 'play'; $('touch').hidden = !isTouch; } }

  /* ---------- drag races with the Toll Gate Tigers (the real drag strip, with the crew racer in the other lane) ---------- */
  function cyDrag(C, which, M, E){
    LG.dragBegin(E.dist, 1); const D = LG.RX.drag; if (!D || !D.rivals[0]) return;
    const r = D.rivals[0], spec = CARS.find(c => c.id === M.car) || CARS[0], P = Object.assign({}, statsFor(game.player));
    P.max *= E.k; P.accel *= E.k;
    freeObj(r.car.mesh, r.label); r.car = newCar(makeCar(spec, C.col, 'player', null, { rim: RIMS.black, glow: 0 }), spec);
    Object.assign(r, { name: M.name, spec, P }); r.label = makeLabel(M.name, cyHex(C.col), 3.6); r.label.userData.dy = 4.1; scene.add(r.label);
    LG.dragRivalsStep(0); CY.drag = { C, which, M };
    setTimeout(() => { if (CY.drag && LG.RX.drag) banner(M.name.toUpperCase(), M.say, cyHex(C.col)); }, 2200);
  }
  onHook('event', (type, d) => {
    if (type !== 'drag' || !CY.drag) return;
    const { C, which, M } = CY.drag; CY.drag = null;
    if (d.place === 1){
      const first = !cyBeat(C, which); cySave().b[C.id + ':' + which] = 1; persist();
      if (first){ addCash(5000 + C.i * 1500); addXP(200, 'Beat ' + M.name); } else addXP(60, 'Beat ' + M.name);
      ST.crewWins = (ST.crewWins || 0) + 1; gameEvent('crewWin', { crew: C.id, member: which });
      CY.after = [`YOU BEAT ${M.name.toUpperCase()}!`, (first ? `+${fmtR(5000 + C.i * 1500)} crew prize` : 'Rematch won') + (cyBossOpen(C) && !cyBossBeat(C) ? ' · ' + C.boss.name + ' wants to race you!' : ''), cyHex(C.col)];
    } else CY.after = [M.name.toUpperCase() + ' WINS', 'Try again from the Crews panel!', 'var(--pink)'];
  });

  /* ---------- the Crews panel ---------- */
  function cyOpen(from, focusId){
    if (from === 'play' && game.state !== 'play') return;
    CY.from = from; CY.focus = focusId || null;
    if (from === 'menu') $('menu').hidden = true;
    else { if (game.player){ game.player.vx = game.player.vz = 0; } for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; $('touch').hidden = true; }
    game.state = 'cypanel'; CY.openT = performance.now();
    cyRender(); $('cyPanel').hidden = false; $('banner').classList.remove('show');
    if (focusId){ const el = document.querySelector(`#cyList [data-crew="${focusId}"]`); if (el) el.scrollIntoView({ block: 'nearest' }); }
  }
  function cyClose(go){
    $('cyPanel').hidden = true;
    if (go) return;
    if (CY.from === 'menu') openMenu(); else if (game.state === 'cypanel'){ game.state = 'play'; $('touch').hidden = !isTouch; }
  }
  const cyEsc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  function cyCardHtml(C){
    const hx = cyHex(C.col), fin = C === CY_FINAL, own = cyBossBeat(C), open = cyBossOpen(C), B = C.boss;
    const done = fin ? cyTurfs() : C.members.filter((M, i) => cyBeat(C, i)).length + (own ? 1 : 0), of = fin ? 8 : 3;
    const evOf = M => { const E = M.ev && M.ev(); return E ? E.type : 'sprint'; };
    let h = `<div class="cyCrew${own ? ' own' : ''}${CY.focus === C.id ? ' foc' : ''}${fin ? ' fin' : ''}" data-crew="${C.id}" style="--cc:${hx}">
    <header><img src="${cyLogo(C).url}" alt=""><div><b>${cyEsc(C.name)}</b><small>${cyEsc(C.area)} · ${C.ta}</small></div><em>${own ? (fin ? '★ CHAMPION' : '★ YOUR TURF') : `${done} / ${of}`}</em></header>`;
    if (!fin) C.members.forEach((M, i) => { const t = evOf(M), b = cyBeat(C, i);
      h += `<div class="cyRow${b ? ' won' : ''}"><i>${CY_EV[t][0]}</i><div><b>${cyEsc(M.name)}</b><span>${CY_EV[t][1]} · “${cyEsc(M.say)}”</span></div><button class="btn" data-cy="${C.id}:${i}">${b ? '✓ Again' : 'Race'}</button></div>`; });
    const t = evOf(B), rule = B.rule ? CYR[B.rule].ic + ' ' + CYR[B.rule].name + (B.police ? ' · ' + CYR.police.ic + ' police' : '') : '';
    h += `<div class="cyRow boss${own ? ' won' : ''}${open ? '' : ' locked'}"><i>👑</i><div><b>${cyEsc(B.name)}</b><span>${open ? `Boss ${CY_EV[t][1].toLowerCase()} · ${rule}` : fin ? `Beat all 8 crew bosses (${cyTurfs()} / 8)` : '🔒 Beat both members to unlock'}</span><small>Prize: ${cyEsc(B.car.name)}${own ? ' · in your garage' : ''}</small></div><button class="btn${open ? ' primary' : ''}" data-cy="${C.id}:boss"${open ? '' : ' disabled'}>${own ? '✓ Again' : open ? 'Boss race' : 'Locked'}</button></div>`;
    return h + '</div>';
  }
  function cyRender(){
    const n = cyTurfs();
    $('cyKick').textContent = `Street Crews · ${n} / 8 turfs are yours${cySave().fin ? ' · Champion of Chennai' : ''}`;
    $('cyList').innerHTML = CREWS.map(cyCardHtml).join('') + cyCardHtml(CY_FINAL);
    cyDrawMap();
  }
  // the turf map: the world map, cut down to Chennai and the nearby islands, with every crew's area and who owns it
  const CYM = { x0: -2700, x1: 3300, z0: -1950, z1: 3250 };
  function cyDrawMap(){
    const cv = $('cyMap'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    try { g.save(); paintMap(g, { x0: CYM.x0, z0: CYM.z0, k: W / (CYM.x1 - CYM.x0), w: W, h: H }); g.restore(); } catch(e){ g.restore(); g.fillStyle = '#1f5f8e'; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(20,10,36,.3)'; g.fillRect(0, 0, W, H);
    const X = x => (x - CYM.x0) / (CYM.x1 - CYM.x0) * W, Z = z => (z - CYM.z0) / (CYM.z1 - CYM.z0) * H, k = W / (CYM.x1 - CYM.x0);
    cyTurfDraw(g, X, Z, k, true);
  }
  // draws every turf; used by the world map (V) and the Crews panel
  const CY_LBL = { kolam: [0, 0], tide: [800, -300], kottai: [-800, -170], kappal: [160, -1330], malai: [330, 1120], tiger: [-1020, 1410], vayal: [-1550, 2560], theevu: [2560, 0] };
  function cyTurfDraw(g, X, Z, k, big){
    const asks = [], tags = {}; g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const C of CREWS){
      const T = C.turf, own = cyBossBeat(C), hx = cyHex(C.col), cb = typeof SET !== 'undefined' && SET.cb;
      g.fillStyle = hx + (big ? own ? '55' : '22' : own ? '38' : '0d'); g.strokeStyle = hx; g.lineWidth = own ? 3 : big ? 2 : 1.5; g.setLineDash(own ? [] : [6, 5]);
      let lx = 0, lz = 0;
      if (T.rect){ const [x0, z0, x1, z1] = T.rect; g.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); g.strokeRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); lx = (x0 + x1) / 2; lz = (z0 + z1) / 2; }
      else if (T.circle){ const [cx, cz, r] = T.circle(); g.beginPath(); g.arc(X(cx), Z(cz), r * k, 0, 7); g.fill(); g.stroke(); lx = cx; lz = cz; }
      else if (T.isles){ for (const i of T.isles){ const I = ISLANDS[i]; g.beginPath(); g.arc(X(I.x), Z(I.z), (I.r + 60) * k, 0, 7); g.fill(); g.stroke(); } const I = ISLANDS[T.isles[0]], J = ISLANDS[T.isles[1]]; lx = (I.x + J.x) / 2; lz = (I.z + J.z) / 2; }
      else if (T.road){ const R = cyRoad(T.road); if (R){ g.setLineDash([]); g.strokeStyle = hx + (own ? 'dd' : '88'); g.lineWidth = Math.max(own ? 6 : 4, 60 * k); g.beginPath(); for (let i = 0; i < R.n; i += 8) g.lineTo(X(R.x[i]), Z(R.z[i])); g.stroke(); const i = Math.floor(R.n * 0.34); lx = R.x[i]; lz = R.z[i]; } }
      g.setLineDash([]); if (!big) continue;   // on the world map the crews' signs and names go through the map's own name layout
      if (CY_LBL[C.id]) [lx, lz] = CY_LBL[C.id];
      const t = (own ? '★ ' : '') + C.name + (own && cb ? ' (yours)' : ''), H = cyHomeOf(C);
      g.font = '700 15px Teko, "Arial Narrow", sans-serif'; tags[C.id] = { t, hx, own }; asks.push({ id: C.id, x: X(lx), y: Z(lz), imp: 50, r: 0, w: g.measureText(t).width + 14, h: 21, mid: true });
      g.fillStyle = hx; g.beginPath(); g.arc(X(H[0]), Z(H[1]), 4, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#1a0f2e'; g.stroke();
    }
    if (big) for (const P of layoutMap(asks, { w: g.canvas.width, h: g.canvas.height, pad: 3 })){ const { t, hx, own } = tags[P.id]; g.fillStyle = own ? hx : 'rgba(20,10,36,.88)'; g.strokeStyle = hx; g.lineWidth = 1.5; g.beginPath(); g.rect(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0); g.fill(); g.stroke(); g.fillStyle = own ? '#1a0f2e' : hx; g.fillText(t, P.x, P.y + 1); }
    g.restore();
  }
  MAP_DRAWERS.push({
    world(g, X, Z, k, label, on){ if (game.mode === 'free' && on('crew')) cyTurfDraw(g, X, Z, k, false); },
    places(add){ if (game.mode === 'free') for (const C of CREWS){ const H = cyHomeOf(C), own = cyBossBeat(C); add({ id: 'crew-' + C.id, kind: 'crew', ic: 'crown', col: cyHex(C.col), x: H[0], z: H[1], name: C.name, lab: (own ? '★ ' : '') + C.name + (own && SET.cb ? ' (yours)' : ''), what: own ? 'Street crew · this turf is yours' : 'Street crew · race them for their turf', imp: 54, lk: 0.1 }); } },
    mini(mm, s, f){ if (game.mode !== 'free' || game.mission) return; for (const C of CREWS){ const H = cyHomeOf(C); if (Math.abs(H[0] - f.x) > 700 || Math.abs(H[1] - f.z) > 700) continue; mm.fillStyle = cyHex(C.col); mm.beginPath(); mm.arc(H[0], H[1], 9 / s, 0, Math.PI * 2); mm.fill(); } }
  });
  $('cyMap').addEventListener('click', e => {
    const cv = $('cyMap'), b = cv.getBoundingClientRect(), x = CYM.x0 + (e.clientX - b.left) / b.width * (CYM.x1 - CYM.x0), z = CYM.z0 + (e.clientY - b.top) / b.height * (CYM.z1 - CYM.z0);
    const C = CREWS.find(c => cyInTurf(c, x, z)) || CREWS.slice().sort((a, b2) => { const A = cyHomeOf(a), B = cyHomeOf(b2); return Math.hypot(A[0] - x, A[1] - z) - Math.hypot(B[0] - x, B[1] - z); })[0];
    if (!C) return; CY.focus = C.id; document.querySelectorAll('#cyList .cyCrew').forEach(el => el.classList.toggle('foc', el.dataset.crew === C.id));
    const el = document.querySelector(`#cyList [data-crew="${C.id}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#cyPanel [data-cy], #cyClose'); if (!b) return;
    if (b.id === 'cyClose'){ cyClose(); return; }
    const [id, w] = b.dataset.cy.split(':'), C = CY_ALL.find(c => c.id === id); if (!C) return;
    cyClose(true); cyStart(C, w === 'boss' ? 'boss' : +w);
    if (!game.mission && !LG.RX.drag){ if (CY.from === 'menu' && !game.mode) openMenu(); else if (game.state !== 'play') resume(); }
  });
  addEventListener('keydown', e => {
    if (game.state !== 'cypanel' || e.repeat || performance.now() - (CY.openT || 0) < 250) return;
    if (e.code === 'Escape' || e.code === 'KeyF'){ e.preventDefault(); e.stopImmediatePropagation(); if (!$('cyWin').hidden) cyWinClose(); else cyClose(); }
  }, true);
  $('cyMenuBtn').onclick = () => cyOpen('menu');
  // a Crews app on the phone
  wrap('phRender', _pr => function(soft){ _pr(soft); if (!PH.open || PH.app !== 'home') return; const grid = $('phApp').querySelector('.phGrid');
    if (grid && !grid.querySelector('[data-cyph]')) grid.insertAdjacentHTML('beforeend', `<button class="phIco" data-cyph="1"><span style="background:linear-gradient(140deg,#ff4fa3,#7af5ff)">👑</span>Crews<em class="cyPhN">${cyTurfs()}/8</em></button>`); });
  $('phApp').addEventListener('click', e => { const b = e.target.closest('[data-cyph]'); if (!b) return; e.stopPropagation(); phOpen(false); cyOpen('play'); });

  /* ---------- crew spots in the world: a beacon at each crew's hangout, F to see the crew ---------- */
  MARK_FINDERS.push((speed, f) => {
    if (game.mission || game.onFoot || game.inPlane || LG.RX.drag) return null;
    for (const C of CREWS){ const H = cyHomeOf(C); if (Math.abs(f.x - H[0]) < 12 && Math.abs(f.z - H[1]) < 12) return { label: `${C.name} · street crew`, go: () => cyOpen('play', C.id) }; }
    return null;
  });
  onHook('frame', realDt => {
    if (CY.drag && !LG.RX.drag) CY.drag = null;   // the drag race was stopped before the finish
    if (CY.after && game.state === 'play'){ const a = CY.after; CY.after = null; banner(a[0], a[1], a[2]); blip(880, .2, 'triangle'); }
    if ((CY.visT -= realDt) > 0) return; CY.visT = 0.4;
    const f = focus(), on = game.mode === 'free' && !game.mission && !game.inSpace && !game.inPlane && f;
    if (!CY.beacons.length && on) CY.beacons = CREWS.map(C => { const H = cyHomeOf(C), b = makeBeacon(C.col, C.name); b.position.set(H[0], groundAt(H[0], H[1]), H[1]); b.visible = false; return b; });
    CY.beacons.forEach((b, i) => { b.visible = !!on && Math.abs(b.position.x - f.x) + Math.abs(b.position.z - f.z) < 700; });
    cyHangout(on ? f : null);
  });
  onHook('play', dt => { for (const b of CY.beacons) if (b.visible) b.userData.ring.rotation.z += dt; cyWaving(dt); });
  onHook('start', () => { if (game.mission && game.mission.cy) cyEnd(game.mission); CY.drag = null; cyCard(null); $('cyWin').hidden = true; $('cyPanel').hidden = true; });

  /* ---------- your turf: the crew hangs out at their spot and waves, and crew cars in the traffic honk hello ---------- */
  function cyHangout(f){
    const H = CY.hang;
    let want = null;
    if (f) for (const C of CREWS){ if (!cyBossBeat(C)) continue; const P = cyHomeOf(C); if (Math.abs(P[0] - f.x) < 160 && Math.abs(P[1] - f.z) < 160){ want = C; break; } }
    if (H && H.C === want) return;
    if (H){ freeObj(...H.people, ...H.labs); CY.hang = null; }
    if (!want) return;
    const P = cyHomeOf(want), fx = Math.sin(P[2]), fz = Math.cos(P[2]), sx = Math.cos(P[2]), sz = -Math.sin(P[2]), people = [], labs = [];
    [...want.members.map(M => M.name), want.boss.name].forEach((nm, k) => {
      const man = makePerson(want.col), a = (k - 1) * 3, side = want.hang || 7, x = P[0] + sx * side + fx * a, z = P[1] + sz * side + fz * a;
      man.position.set(x, groundAt(x, z), z); man.rotation.y = P[2] - Math.PI / 2; scene.add(man); people.push(man);
      const l = makeLabel(nm, cyHex(want.col), 3.4); l.position.set(x, man.position.y + 2.6, z); scene.add(l); labs.push(l);
    });
    CY.hang = { C: want, people, labs, ph: Math.random() * 6 };
  }
  function cyWaving(dt){
    const H = CY.hang;
    if (H){ H.ph += dt; const f = focus(); H.people.forEach((m, k) => { animPerson(m, H.ph * 6 + k, 0, true); if (f) m.rotation.y = Math.atan2(f.x - m.position.x, f.z - m.position.z); }); }
    // friendly crew cars in your turf: a name tag and a toot of the horn as you pass
    for (let i = CY.wave.length - 1; i >= 0; i--){ const W = CY.wave[i]; W.t -= dt; const c = W.car;
      if (W.t <= 0 || !game.traffic.includes(c)){ freeObj(W.lab); CY.wave.splice(i, 1); continue; }
      W.lab.position.set(c.x, (c.y || 0) + 3.4, c.z); const d = Math.hypot(c.x - game.player.x, c.z - game.player.z); if (!W.tooted && d < 14){ W.tooted = true; blip(520, .12, 'square'); setTimeout(() => blip(620, .14, 'square'), 140); } }
    if ((CY.waveT -= dt) > 0 || game.mode !== 'free' || game.mission || !game.player || game.onFoot) return; CY.waveT = 14 + Math.random() * 10;
    const f = focus(), C = CREWS.find(c => cyBossBeat(c) && cyInTurf(c, f.x, f.z)); if (!C || CY.wave.length >= 2) return;
    const near = game.traffic.filter(t => !t.hit && t.mesh && t.mesh.visible && Math.hypot(t.x - f.x, t.z - f.z) > 20 && Math.hypot(t.x - f.x, t.z - f.z) < 80);
    if (!near.length) return;
    const car = near[Math.floor(Math.random() * near.length)], who = C.members[Math.floor(Math.random() * C.members.length)].name;
    const lab = makeLabel('👋 ' + who, cyHex(C.col), 4.2); scene.add(lab); CY.wave.push({ car, lab, t: 12, tooted: false });
  }
}
