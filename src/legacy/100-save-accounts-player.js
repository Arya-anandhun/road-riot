/* ================= save / garage data ================= */
const COLORS = [0xff4fa3, 0xff7a1a, 0xffb08a, 0x9dff3a, 0x5ef2ff, 0x8a6cff, 0xfff3f8, 0x26203a, 0xffd166, 0xc8102e];
let save = null;
try { save = JSON.parse(store.get('marinaHeat.save2') || 'null'); } catch(e){ save = null; }
let cash = +(store.get('marinaHeat.cash') || 0);
let infMoney = store.get('roadRiot.infMoney') === '1';
if (!save){ save = { owned: ['hatch'], current: 'hatch', color: 1, up: { engine: 0, turbo: 0, tyres: 0, nitro: 0 } }; cash = Math.max(cash, 5000); }
if (!save.rim) save.rim = 'gold'; if (!save.glow) save.glow = 'lime'; if (save.color >= COLORS.length) save.color = 1;
const bootT = (save && save.t) || 0;
let bootDone = false;
const persist = () => { if (bootDone) save.t = Date.now(); store.set('marinaHeat.save2', JSON.stringify(save)); store.set('marinaHeat.cash', cash); if (bootDone) cloudSave(); };
persist();
const UPGRADES = [
  { key: 'engine', name: 'Engine', desc: '+14 km/h top speed per level' },
  { key: 'turbo', name: 'Turbo', desc: 'Faster acceleration' },
  { key: 'tyres', name: 'Tyres', desc: 'More grip, sharper steering' },
  { key: 'nitro', name: 'Nitro tank', desc: 'Longer nitro boosts' },
];
const UP_COST = [5000, 12000, 25000];
function statsFor(c){
  const s = c.spec;
  if (!c.owned) return { max: s.max, accel: s.accel, grip: s.grip, turn: s.turn };
  const u = save.up; return tuneStats({ max: s.max + u.engine * 4, accel: s.accel + u.turbo * 2.5, grip: s.grip + u.tyres * 0.8, turn: s.turn + u.tyres * 0.08 }, s);
}
const nosCap = () => (player && player.owned ? 3 + save.up.nitro : 2.5);

/* ================= accounts: progress follows your claude.ai account ================= */
// Signed-in players keep their cars, cash, story and character in their own private save on claude.ai,
// so the same game shows up on any computer or phone. Everyone else keeps a save in this browser.
const acct = { mode: 'checking', doc: null, last: '', timer: 0 };
function acctUI(){
  const el = $('acct'); if (!el) return;
  el.classList.toggle('cloud', acct.mode === 'cloud');
  el.textContent = acct.mode === 'cloud' ? '☁ Signed in. Your progress is saved to your claude.ai account and follows you to any device.'
    : acct.mode === 'checking' ? 'Checking your account…' : 'Progress is saved in this browser. Sign in to claude.ai to keep it on every device.';
}
function cloudBody(){ return { v: 1, t: save.t || Date.now(), save, cash: Math.min(cash, 1e300), name: netName }; }
function cloudSave(){
  if (acct.mode !== 'cloud' || acct.timer) return;
  acct.timer = setTimeout(async () => {
    acct.timer = 0; const body = cloudBody(), str = JSON.stringify(body); if (str === acct.last) return;
    try { await acct.doc.set(body); acct.last = str; }
    catch(e){ if (e && e.code === 'unavailable'){ setTimeout(cloudSave, 2500 + Math.random() * 2000); } else { acct.mode = 'local'; acctUI(); } }
  }, 2500);
}
// Two saves (this browser and the account) are merged instead of one replacing the other, so nothing you earned
// on any device is ever lost: every car you own on either, the best upgrades, story and collectibles, and the bigger wallet.
function mergeSaves(...a){ return api.mergeSaves.apply(this, a); }   // wrappable: wrap('mergeSaves', next => …)
function mergeSavesBase(a, b){
  const newer = (b.t || 0) > (a.t || 0) ? b : a, older = newer === a ? b : a;
  const m = Object.assign({}, older, newer);
  m.owned = [...new Set([...(a.owned || []), ...(b.owned || [])])];
  m.up = {}; for (const u of UPGRADES) m.up[u.key] = Math.max((a.up || {})[u.key] || 0, (b.up || {})[u.key] || 0);
  m.story = Math.max(a.story || 0, b.story || 0);
  m.blossoms = [...new Set([...(a.blossoms || []), ...(b.blossoms || [])])];
  m.traps = Object.assign({}, a.traps, b.traps); for (const k in m.traps) m.traps[k] = Math.max((a.traps || {})[k] || 0, (b.traps || {})[k] || 0);
  if (!m.owned.includes(m.current)) m.current = m.owned[0] || 'hatch';
  m.hillBest = Math.min(a.hillBest || 1e9, b.hillBest || 1e9); if (m.hillBest >= 1e9) delete m.hillBest;
  m.t = Math.max(a.t || 0, b.t || 0);
  return m;
}
async function acctInit(){
  try {
    const C = window.claude; if (!C || !C.use){ acct.mode = 'local'; return acctUI(); }
    const [db, user] = await Promise.all([C.use('db'), C.use('user')]);
    const id = user && await user.id();
    if (!db || !id){ acct.mode = 'local'; return acctUI(); }
    acct.doc = db.doc('data/users/' + id + '/profile');
    const snap = await acct.doc.get(), d = snap.exists ? snap.data() : null;
    acct.mode = 'cloud';
    if (d && d.v === 1 && d.save && Array.isArray(d.save.owned)){
      const before = save.owned.length + save.up.engine + save.up.turbo + save.up.tyres + save.up.nitro + (save.story || 0), oldCur = save.current;
      save = mergeSaves(save, d.save);
      cash = Math.max(cash, +d.cash || 0);
      if (typeof d.name === 'string' && d.name && (d.t || 0) > bootT){ netName = d.name.replace(/[^\w .!-]/g, '').slice(0, 14) || netName; $('nameIn').value = netName; store.set('roadRiot.name', netName); }
      store.set('marinaHeat.save2', JSON.stringify(save)); store.set('marinaHeat.cash', cash);
      addCash(0); applyLook(); updateBlossomHud(); if (player && player.owned && !onFoot && save.current !== oldCur) equipCurrent();
      const after = save.owned.length + save.up.engine + save.up.turbo + save.up.tyres + save.up.nitro + (save.story || 0);
      if (after > before || (d.t || 0) > bootT) banner('WELCOME BACK', 'Your saved game is loaded', 'var(--cyan)');
    }
    cloudSave();
  } catch(e){ acct.mode = 'local'; }
  acctUI();
}
// closing or hiding the tab saves straight away instead of waiting for the timer
function cloudFlush(){ if (acct.timer){ clearTimeout(acct.timer); acct.timer = 0; const body = cloudBody(), str = JSON.stringify(body); if (str !== acct.last) acct.doc.set(body).then(() => { acct.last = str; }, () => {}); } }
addEventListener('visibilitychange', () => { if (document.hidden) cloudFlush(); });
addEventListener('pagehide', cloudFlush);

/* ================= player & ped ================= */
let player = null, onFoot = false, nos = 3, nosOn = false, scrapeT = 0;
const parked = [];
const ped = { mesh: makePerson(0, cleanLook(save.look)), x: 0, z: 0, y: 0, vy: 0, h: 0, vx: 0, vz: 0, phase: 0 };
function applyLook(){ const vis = ped.mesh.visible, old = ped.mesh; ped.mesh = makePerson(0, cleanLook(save.look)); ped.mesh.visible = vis; ped.mesh.position.copy(old.position); ped.mesh.rotation.copy(old.rotation); freeObj(old); if (player && player.owned && player.spec.bike && !onFoot) equipCurrent(); }
ped.mesh.visible = false;
function equipCurrent(...a){ return api.equipCurrent.apply(this, a); }   // wrappable: wrap('equipCurrent', next => …)
function equipCurrentBase(x, z, h){
  const spec = CARS.find(c => c.id === save.current) || CARS[0];
  const old = onFoot ? null : player;
  if (x === undefined){ if (old){ x = old.x; z = old.z; h = old.h; } else { x = ped.x; z = ped.z; h = ped.h; } }
  if (old){ disposeCar(old); }
  player = newCar(makeCar(spec, COLORS[save.color], 'player', null, { rim: RIMS[save.rim], glow: GLOWS[save.glow] }), spec); player.owned = true;
  Object.assign(player, { x, z, h }); onFoot = false; ped.mesh.visible = false; nos = nosCap(); syncMesh(player);
}

