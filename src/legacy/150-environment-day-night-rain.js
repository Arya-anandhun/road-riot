/* ================= environment: day/night, rain, petals ================= */
game.dayT = 0.42; let rainI = 0, rainTarget = 0, weatherT = 70;
/* Chennai weather. "Live Chennai" (the default) copies the real sky over Chennai: the game clock is Chennai's own time,
   and the weather comes from Open-Meteo (a free weather service) when the page is allowed online. If it isn't, the game
   uses Chennai's real seasons for today's date: hot and hazy in April and May, evening thunderstorms in the south-west
   monsoon (June to September), and the heavy north-east monsoon rains of October to December. */
const WX = { live: store.get('roadRiot.liveSky') !== '0', clock: true, manual: false, src: 'season', temp: 30, hum: 70, cloud: 0.3, rain: 0, storm: 0, haze: 0.35, wind: 3, wx: -0.5, wz: 0.5, nextT: 0 };
const IST = () => { const d = new Date(Date.now() + 5.5 * 3600e3); return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 }; };
// Chennai by month: chance of rain at any hour, afternoon °C, cloudiness, haze
const CHENNAI_CLIMATE = [[0.04, 29, 0.25, 0.35], [0.02, 31, 0.2, 0.35], [0.02, 33, 0.18, 0.4], [0.03, 35, 0.2, 0.45], [0.05, 37, 0.25, 0.5], [0.1, 37, 0.4, 0.45],
  [0.14, 35, 0.5, 0.4], [0.16, 35, 0.5, 0.38], [0.18, 34, 0.55, 0.38], [0.3, 32, 0.65, 0.3], [0.42, 29, 0.8, 0.25], [0.26, 29, 0.6, 0.3]];
const hash3 = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function setWind(kmh, fromDeg){ const to = (fromDeg + 180) * Math.PI / 180; WX.wind = kmh / 3.6; WX.wx = Math.sin(to) * WX.wind; WX.wz = -Math.cos(to) * WX.wind; }
function seasonWeather(){
  const t = IST(), C = CHENNAI_CLIMATE[t.mo], blk = Math.floor(t.h / 3), doy = t.mo * 31 + t.d, sw = t.mo >= 5 && t.mo <= 8;
  const chance = C[0] * (sw ? (t.h > 15 && t.h < 23 ? 2.4 : 0.35) : 1), r = hash3(t.y, doy, blk), k = hash3(t.y + 7, doy, blk), wet = r < chance;
  WX.rain = wet ? 0.3 + k * 0.7 : 0; WX.storm = wet && k > 0.6 && t.mo >= 3 ? 1 : 0;
  WX.cloud = wet ? 0.85 + k * 0.15 : clamp(C[2] + (hash3(t.y, doy, blk + 99) - 0.5) * 0.4, 0, 0.9);
  WX.haze = C[3] + (t.h > 5 && t.h < 9 ? 0.15 : 0) + (wet ? 0.2 : 0);
  WX.temp = Math.round(C[1] - 7 + 7 * clamp(1 - Math.abs(t.h - 14) / 9, 0, 1) - (wet ? 4 : 0)); WX.hum = wet ? 92 : 62 + (1 - clamp(1 - Math.abs(t.h - 14) / 9, 0, 1)) * 22;
  setWind(10 + k * 14, t.mo >= 9 || t.mo <= 1 ? 45 : sw ? 225 : 135);   // north-east monsoon, south-west monsoon, sea breeze
  WX.src = 'season';
}
async function liveWeather(){
  try {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 7000);
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=13.0827&longitude=80.2707&current=temperature_2m,relative_humidity_2m,precipitation,cloud_cover,weather_code,wind_speed_10m,wind_direction_10m,visibility&timezone=Asia%2FKolkata', { signal: ctl.signal, cache: 'no-store' });
    clearTimeout(to); const c = (await r.json()).current; if (!c) throw new Error('no data');
    const code = c.weather_code | 0, R = { 51: 0.15, 53: 0.22, 55: 0.3, 56: 0.15, 57: 0.3, 61: 0.4, 63: 0.65, 65: 0.95, 66: 0.45, 67: 0.8, 80: 0.45, 81: 0.7, 82: 1, 95: 0.8, 96: 0.9, 99: 1 };
    WX.rain = Math.max(R[code] || 0, clamp((c.precipitation || 0) / 10, 0, 1)); WX.storm = code >= 95 ? 1 : 0;
    WX.cloud = clamp((c.cloud_cover || 0) / 100, 0, 1); WX.temp = Math.round(c.temperature_2m); WX.hum = c.relative_humidity_2m || 70;
    WX.haze = code === 45 || code === 48 ? 0.95 : clamp(1 - (c.visibility || 20000) / 30000, 0.15, 0.9) * 0.6 + clamp((WX.hum - 60) / 40, 0, 1) * 0.35;
    setWind(c.wind_speed_10m || 0, c.wind_direction_10m || 0); WX.src = 'live';
  } catch (e){ seasonWeather(); }
}
function refreshWeather(){ if (!WX.live) return; WX.nextT = performance.now() + 15 * 60e3; seasonWeather(); liveWeather(); }
function wxDesc(...a){ return api.wxDesc.apply(this, a); }   // wrappable: wrap('wxDesc', next => …)
function wxDescBase(){
  if (rainI > 0.08) return WX.storm && rainI > 0.4 ? 'Thunderstorm' : rainI > 0.7 ? 'Heavy rain' : rainI > 0.3 ? 'Rain' : 'Drizzle';
  if (WX.haze > 0.8) return 'Mist';
  const cl = WX.live ? WX.cloud : 0.25;
  return cl > 0.8 ? 'Overcast' : cl > 0.45 ? 'Partly cloudy' : darkness > 0.6 ? 'Clear night' : WX.haze > 0.45 ? 'Hazy sun' : 'Sunny';
}
// time, sky top, sky middle, horizon, haze/fog, sky light, sun, window glow, sun colour
const SKY = [
  [0.00, '#070b22', '#141a42', '#2a2350', '#1b1c3c', 0.55, 0.05, 1.3, '#9aa8ff'],
  [0.22, '#0f1640', '#2a2c64', '#5a3e6c', '#3a3458', 0.5, 0.12, 1.15, '#c8a0ff'],
  [0.28, '#3a5a9e', '#98a8d4', '#ffc49a', '#d8c4b8', 0.6, 0.7, 0.6, '#ffb070'],
  [0.35, '#2a62c4', '#6fa2e0', '#cfe0ec', '#c2d4e0', 0.52, 1.45, 0.08, '#ffeed4'],
  [0.50, '#2864c8', '#6aa4e4', '#d2e2ee', '#c6d6e2', 0.52, 1.55, 0.05, '#fff6e6'],
  [0.63, '#2d64c0', '#74a4dc', '#e2e0d6', '#d0d4d2', 0.52, 1.45, 0.08, '#ffe4bc'],
  [0.68, '#3462b4', '#88a6d2', '#f6d6aa', '#e2ccb0', 0.56, 1.34, 0.16, '#ffd090'],
  [0.73, '#3a58a4', '#a8a2c4', '#ffc07c', '#eebe92', 0.64, 1.16, 0.35, '#ffac54'],
  [0.775, '#2c3478', '#b06688', '#ff8a50', '#e48c66', 0.64, 0.8, 0.8, '#ff7c38'],
  [0.85, '#0e1238', '#26245a', '#5a3868', '#2c2848', 0.5, 0.12, 1.2, '#c8a0ff'],
  [1.00, '#070b22', '#141a42', '#2a2350', '#1b1c3c', 0.55, 0.05, 1.3, '#9aa8ff'],
];
const cA = new THREE.Color(), cB = new THREE.Color(), grey = new THREE.Color('#6a7080'), cNightSky = new THREE.Color(0xffe0ec), cNightGround = new THREE.Color(0x3a2050);
let skyTimer = 0, darkness = 0, wetness = 0;
const env = { top: new THREE.Color(), mid: new THREE.Color(), bot: new THREE.Color(), fog: new THREE.Color(), sunCol: new THREE.Color() };
function sampleSky(){
  let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= game.dayT) i++;
  const a = SKY[i], b = SKY[i + 1], t = (game.dayT - a[0]) / (b[0] - a[0]);
  const mix = (ia, key) => { cA.set(a[ia]); cB.set(b[ia]); env[key].copy(cA).lerp(cB, t).lerp(grey, rainI * 0.55); };
  mix(1, 'top'); mix(2, 'mid'); mix(3, 'bot'); mix(4, 'fog'); mix(8, 'sunCol');
  env.fog.copy(env.bot).lerp(env.mid, 0.12);   // distant land fades into the hazy band along the horizon const ov = WX.live ? clamp(WX.cloud - 0.5, 0, 0.5) : 0; if (ov){ env.top.lerp(grey, ov * 0.9); env.mid.lerp(grey, ov * 0.8); env.bot.lerp(grey, ov * 0.5); env.fog.lerp(grey, ov * 0.5); }
  const sunRaw = lerp(a[6], b[6], t);
  const shade = WX.live ? clamp(WX.cloud - 0.55, 0, 0.45) : 0;
  return { hemi: lerp(a[5], b[5], t) * (1 - rainI * 0.25), sun: sunRaw * (1 - rainI * 0.6) * (1 - shade * 1.3), em: lerp(a[7], b[7], t), dark: clamp((0.62 - sunRaw) / 0.45, 0, 1) + rainI * 0.25 };
}
// rain: thousands of streaks that fade out at the top, blown sideways by the real wind; more drops the harder it rains
const RAIN_N = 3600, rainOff = new Float32Array(RAIN_N * 3), rainPos = new Float32Array(RAIN_N * 6), rainCol = new Float32Array(RAIN_N * 6);
for (let i = 0; i < RAIN_N; i++){ rainOff[i * 3] = (Math.random() - .5) * 120; rainOff[i * 3 + 1] = Math.random() * 50; rainOff[i * 3 + 2] = (Math.random() - .5) * 120; const b = 0.55 + Math.random() * 0.45; rainCol.fill(b, i * 6, i * 6 + 3); }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3)); rainGeo.setAttribute('color', new THREE.BufferAttribute(rainCol, 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaab4c4, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); rainLines.frustumCulled = false; scene.add(rainLines);
// splashes: little rings that spread on the ground (and on the sea) where drops land
const SPL_N = 260, splashData = new Float32Array(SPL_N * 5), _splC = new THREE.Color(), _splS = new THREE.Vector3(), _splQ = new THREE.Quaternion();
const splash = new THREE.InstancedMesh(new THREE.RingGeometry(0.7, 1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), SPL_N);
splash.frustumCulled = false; splash.userData.dynamic = true; splash.visible = false; scene.add(splash);
for (let i = 0; i < SPL_N; i++){ splash.setColorAt(i, new THREE.Color(0)); splashData[i * 5 + 3] = 1; splashData[i * 5 + 4] = 0.5; }
// lightning: a jagged bolt far away, a flash that lights the whole sky, and thunder that arrives later the further away it struck
const LT = { flash: 0, next: 6, bt: 0 }, lightPos = new Float32Array(60 * 6);
const lightGeo = new THREE.BufferGeometry(); lightGeo.setAttribute('position', new THREE.BufferAttribute(lightPos, 3));
const lightning = new THREE.LineSegments(lightGeo, new THREE.LineBasicMaterial({ color: 0xf0eaff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
lightning.frustumCulled = false; lightning.visible = false; scene.add(lightning);
function strike(...a){ return api.strike.apply(this, a); }   // wrappable: wrap('strike', next => …)
function strikeBase(){
  const a = Math.random() * Math.PI * 2, d = 450 + Math.random() * 1600; let x = camera.position.x + Math.cos(a) * d, z = camera.position.z + Math.sin(a) * d, y = 640, n = 0;
  const seg = (x1, y1, z1) => { if (n >= 60) return; lightPos.set([x, y, z, x1, y1, z1], n * 6); n++; };
  while (y > 0 && n < 44){ const x1 = x + (Math.random() - .5) * 40, z1 = z + (Math.random() - .5) * 40, y1 = y - 12 - Math.random() * 22;
    if (Math.random() < 0.18){ const bx = x, by = y, bz = z; for (let k = 0; k < 3; k++){ const nx = x + (Math.random() - .5) * 50, nz = z + (Math.random() - .5) * 50, ny = y - 20 - Math.random() * 20; seg(nx, ny, nz); x = nx; y = ny; z = nz; } x = bx; y = by; z = bz; }
    seg(x1, Math.max(0, y1), z1); x = x1; y = y1; z = z1; }
  lightGeo.setDrawRange(0, n * 2); lightGeo.attributes.position.needsUpdate = true;
  LT.flash = 1; LT.bt = 0.22 + Math.random() * 0.15; thunder(d);
}
let noiseBuf2 = null;
const noiseBuffer = () => { if (!noiseBuf2){ noiseBuf2 = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate); const d = noiseBuf2.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++){ const w = Math.random() * 2 - 1; b = b * 0.6 + w * 0.4; d[i] = b; } } return noiseBuf2; };
function thunder(...a){ return api.thunder.apply(this, a); }   // wrappable: wrap('thunder', next => …)
function thunderBase(dist){
  if (!actx || muted) return;
  const t = actx.currentTime + dist / 343, len = 3 + Math.random() * 2.5, peak = clamp(1.5 - dist / 1500, 0.2, 1.1) * 0.55;
  const src = actx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(dist < 900 ? 1400 : 420, t); lp.frequency.exponentialRampToValueAtTime(90, t + len);
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (dist < 900 ? 0.03 : 0.3));
  g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.7); g.gain.exponentialRampToValueAtTime(peak * 0.6, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(lp); lp.connect(g); toBus(g, 0.6); src.start(t); src.stop(t + len + 0.1);
  // a deep boom you feel more than hear
  const o = actx.createOscillator(), og = actx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.6);
  og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(peak * 0.9, t + 0.05); og.gain.exponentialRampToValueAtTime(0.0001, t + 1.8); o.connect(og); toBus(og, 0.2); o.start(t); o.stop(t + 1.9);
  // close strikes start with a sharp tearing crack
  if (dist < 900){ const c = actx.createBufferSource(); c.buffer = noiseBuffer(); const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500; const cg = actx.createGain();
    cg.gain.setValueAtTime(peak * 0.8, t); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); c.connect(hp); hp.connect(cg); toBus(cg, 0.5); c.start(t, Math.random()); c.stop(t + 0.4); }
}
// steady hiss of rain (louder outside, muffled inside the cockpit)
let rainSnd = null;
function rainSound(){
  if (!actx) return;
  if (!rainSnd){ const src = actx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true; const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500; const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; const g = actx.createGain(); g.gain.value = 0; src.connect(hp); hp.connect(lp); lp.connect(g); toBus(g, 0.1); src.start(); rainSnd = { g, lp }; }
  const v = muted || game.state !== 'play' ? 0 : rainI * rainI * 0.11 * (camMode === 3 && !game.onFoot ? 0.55 : 1);
  rainSnd.g.gain.setTargetAtTime(v, actx.currentTime, 0.4); rainSnd.lp.frequency.setTargetAtTime(camMode === 3 && !game.onFoot ? 2200 : 7000, actx.currentTime, 0.2);
}
let roadWet = 0;
const PET_N = 700, petOff = new Float32Array(PET_N * 3), petPos = new Float32Array(PET_N * 3);
for (let i = 0; i < PET_N; i++){ petOff[i * 3] = (Math.random() - .5) * 140; petOff[i * 3 + 1] = Math.random() * 30; petOff[i * 3 + 2] = (Math.random() - .5) * 140; }
const petGeo = new THREE.BufferGeometry(); petGeo.setAttribute('position', new THREE.BufferAttribute(petPos, 3));
const petTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 13, 7, 0.6, 0, Math.PI * 2); g.fill(); return new THREE.CanvasTexture(c); })();
const petMat = new THREE.PointsMaterial({ color: 0xffb4cc, size: 0.28, map: petTex, alphaTest: 0.3, transparent: true, opacity: 0.9, depthWrite: false });
const petals = new THREE.Points(petGeo, petMat); petals.frustumCulled = false; scene.add(petals);
refl.hide.push(rainLines, petals, splash, lightning);
const headlight = new THREE.SpotLight(0xfff0e0, 0, 95, 0.55, 0.5, 1); scene.add(headlight, headlight.target);
const glowLight = new THREE.PointLight(0x9dff3a, 0, 7, 2); scene.add(glowLight);
// stars that fade in as a plane climbs toward space
const hiStars = (() => { const n = 1800, a = new Float32Array(n * 3); for (let i = 0; i < n; i++){ const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 1.2 - 0.2, Math.random() * 2 - 1).normalize().multiplyScalar(3000); a.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const P = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); P.frustumCulled = false; P.visible = false; scene.add(P); refl.hide.push(P); return P; })();
const SPACE_TOP = new THREE.Color(0x000000), SPACE_MID = new THREE.Color(0x03051a), SPACE_BOT = new THREE.Color(0x2a58c8), SPACE_FOG = new THREE.Color(0x1a2a6a);
function updateEnv(dt){
  if (WX.live){
    if (performance.now() > WX.nextT) refreshWeather();
    if (!WX.manual) rainTarget = WX.rain;
    if (WX.clock) game.dayT = IST().h / 24; else game.dayT = (game.dayT + dt / 600 * (darkness > 0.5 ? 3 : 1)) % 1;
  } else {
    game.dayT = (game.dayT + dt / 600 * (darkness > 0.5 ? 3 : 1)) % 1;
    weatherT -= dt; if (weatherT <= 0){ rainTarget = rainTarget ? 0 : (Math.random() < 0.45 ? 1 : 0); weatherT = 60 + Math.random() * 70; }
  }
  rainI += clamp(rainTarget - rainI, -dt * 0.12, dt * 0.12);
  // roads soak up quickly in the rain and take a couple of minutes to dry afterwards
  roadWet = clamp(roadWet + (rainI > 0.1 ? dt * 0.06 * rainI : -dt / 150), 0, Math.max(rainI, roadWet));
  skyTimer -= dt;
  const s = sampleSky();
  // lightning in a thunderstorm
  if (WX.storm && rainI > 0.4 && !inSpace){ LT.next -= dt; if (LT.next <= 0){ strike(); LT.next = 5 + Math.random() * 15; } }
  LT.bt -= dt; lightning.visible = LT.bt > 0;
  const fl = LT.flash > 0 ? LT.flash * (Math.random() < 0.75 ? 1 : 0.25) : 0; LT.flash = Math.max(0, LT.flash - dt * 3.5);
  if (fl > 0){ const w = new THREE.Color(0xdcd8ff); env.top.lerp(w, fl * 0.5); env.mid.lerp(w, fl * 0.6); env.bot.lerp(w, fl * 0.5); s.hemi += fl * 2.4; skyTimer = 0; }
  const hk = inPlane && !inPlane.crash ? clamp((inPlane.y - 250) / 600, 0, 1) : 0;
  if (hk > 0){ env.top.lerp(SPACE_TOP, hk); env.mid.lerp(SPACE_MID, hk); env.bot.lerp(SPACE_BOT, hk * 0.7); env.fog.lerp(SPACE_FOG, hk * 0.8); if (hk > 0.02) skyTimer = Math.min(skyTimer, 0.05); }
  hiStars.visible = hk > 0.03; hiStars.material.opacity = hk; hiStars.position.copy(camera.position);
  if (skyTimer <= 0){
    skyTimer = 0.2;
    const gr = skyG.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#' + env.top.getHexString()); gr.addColorStop(.55, '#' + env.mid.getHexString()); gr.addColorStop(1, '#' + env.bot.getHexString());
    skyG.fillStyle = gr; skyG.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true;
    skyU.uTop.value.copy(env.top); skyU.uMid.value.copy(env.mid); skyU.uBot.value.copy(env.bot);
  }
  skyDome.position.copy(camera.position); skyU.uSun.value.copy(sunDir); skyU.uSunCol.value.copy(env.sunCol).multiplyScalar(s.sun * (1 - rainI * 0.8) * (darkness > 0.6 ? 0.2 : 1)); skyU.uHaze.value = WX.live ? WX.haze : 0.35;
  if (fl > 0){ skyU.uTop.value.copy(env.top); skyU.uMid.value.copy(env.mid); skyU.uBot.value.copy(env.bot); }
  fog.color.copy(env.fog); const alt = inPlane ? Math.max(0, inPlane.y) : 0, hz = WX.live ? 1 - clamp(WX.haze, 0, 1) * 0.45 : 1;
  fog.near = lerp(lerp(240, 140, darkness), 50, rainI) * hz + (inPlane ? 150 + alt * 2 : 0); fog.far = lerp(lerp(2900, 800, darkness), 300, rainI) * hz + (inPlane ? 700 + Math.min(2200, alt * 8) : 0);
  if (!GFX_HIGH && !inPlane && !inRocket){ fog.far = Math.min(fog.far, 700); fog.near = Math.min(fog.near, fog.far * 0.3); }   // group T: Low graphics see less far (everything past the fog is skipped)
  hemi.intensity = s.hemi; sun.intensity = s.sun; sun.color.copy(env.sunCol);
  // daylight: a clear blue sky above and warm light bounced off the ground; at night it turns back to the neon purple
  hemi.color.setRGB(0.8, 0.88, 1).lerp(cNightSky, darkness); hemi.groundColor.setRGB(0.42, 0.4, 0.3).lerp(cNightGround, darkness);
  post.u.uLift.value.set(lerp(0, 0.035, darkness), lerp(0.004, 0, darkness), lerp(0.012, 0.055, darkness)); post.u.uVig.value = lerp(0.24, 0.35, darkness); post.u.uSat.value = lerp(1.2, 1.1, darkness) - rainI * 0.12;
  for (const m of allFacades) m.emissiveIntensity = s.em * lerp(1, HDR * 0.5, clamp((s.em - 0.4) / 0.8, 0, 1));
  lampMat.emissiveIntensity = lerp(1.0, 1.4 * HDR, darkness); tailMat.emissiveIntensity = lerp(0.9, 1.05 * HDR, darkness);
  for (const m of decoFacades) m.emissiveIntensity = s.em * lerp(0.5, HDR * 0.45, clamp((s.em - 0.4) / 0.8, 0, 1));
  for (const m of cityGlow) m.emissiveIntensity = s.em * 0.58 * lerp(1, HDR * 0.5, clamp((s.em - 0.4) / 0.8, 0, 1));
  darkness = clamp(s.dark, 0, 1);
  // sun / moon travels across the west sky
  const ang = (game.dayT - 0.25) * Math.PI * 2, el = Math.sin(ang);
  sunDir.set(-Math.max(0.3, Math.abs(Math.cos(ang))), Math.max(0.15, el), 0.25).normalize();
  const sunEl = el > -0.05 ? el : 0.35;
  sunSprite.position.set(camera.position.x - 1800, camera.position.y + Math.max(30, sunEl * 1100) - 60, camera.position.z - 200);
  sunSprite.material.opacity = (el > -0.05 ? 1 : 0.55) * (1 - rainI * 0.85);
  sunSprite.material.color.set(el > -0.05 ? 0xffffff : 0xc8d0ff); sunSprite.scale.setScalar(el > -0.05 ? 700 : 300);
  mountainMat.color.setScalar(lerp(1, 0.35, darkness) * (1 - rainI * 0.4));
  // clouds pick up the sun's colour (orange at sunset), go grey and thick in the rain and dim at night
  clouds.position.set(camera.position.x, Math.max(650, camera.position.y + 250), camera.position.z);
  cloudU.uWind.value.x += (0.0012 + WX.wx * 0.00012) * dt; cloudU.uWind.value.y += (0.0005 + WX.wz * 0.00012) * dt;
  cloudU.uCov.value = lerp(WX.live ? lerp(0.64, 0.26, WX.cloud) : 0.52, 0.24, rainI);
  cloudU.uLit.value.copy(env.sunCol).multiplyScalar(lerp(1.05, 0.22, darkness) * (1 - rainI * 0.45));
  cloudU.uShade.value.copy(env.mid).lerp(env.fog, 0.5).multiplyScalar(lerp(0.95, 0.5, darkness) * (1 - rainI * 0.35));
  cloudU.uOp.value = lerp(0.95, 0.6, darkness);
  clouds.visible = !(inPlane && inPlane.y > 900);
  // the sea: follows the camera (snapped, so the wave grid doesn't swim), lit by the same sun and sky
  sea.position.set(Math.round(camera.position.x / 8) * 8, -0.2, Math.round(camera.position.z / 8) * 8);
  waterU.uTime.value = time; waterU.uSun.value.copy(sunDir); waterU.uSunCol.value.copy(env.sunCol).multiplyScalar(s.sun * (1 - darkness * 0.6));
  waterU.uZen.value.copy(env.mid).lerp(env.top, 0.4); waterU.uHor.value.copy(env.bot); waterU.uLight.value = lerp(1, 0.18, darkness) * (1 - rainI * 0.3) + fl * 0.6;
  waterU.uRain.value = rainI; waterU.uAmp.value = clamp(0.7 + WX.wind / 12 + rainI * 0.5 + WX.storm * 0.6, 0.6, 2.4);
  waveTex.offset.set(time * 0.012, time * 0.02); waveTex2.offset.set(-time * 0.03, time * 0.01);
  foamTex.offset.y = time * 0.01; foam.position.x = 577 + Math.sin(time * 0.7) * 1.6; foam.material.opacity = 0.55 + Math.sin(time * 0.7 + 1) * 0.2;
  groundMat.specular.setScalar(0.1 + roadWet * 0.4); groundMat.shininess = 30 + roadWet * 50;
  wetness = clamp(Math.max(rainI, roadWet) + darkness * 0.3, 0, 1); rainSound();
  if (windSock){ windSock.rotation.y = Math.atan2(-WX.wz, WX.wx) + Math.sin(time * 1.3) * 0.15; windSock.rotation.z = -clamp(0.9 - WX.wind / 12, 0.05, 0.9) + Math.sin(time * 2.1) * 0.05; }
  for (const pl of planes) if (pl.trails && pl !== inPlane) for (const k of ['wl', 'wr', 'el', 'er']) pl.trails[k].m.material.uniforms.uOp.value *= Math.exp(-dt * 2);
  windU.uTime.value = time; windU.uWind.value = clamp(0.35 + (WX.live ? WX.wind : 4) / 9 + rainI * 0.8 + WX.storm * 0.6, 0.3, 2.5); if (birds && !inPlane) birds(dt);
  if (darkness > 0.6) setEnvMap(true); else if (darkness < 0.4) setEnvMap(false);
  updateStreetLife(dt);
  // particles around the camera
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  rainLines.material.opacity = Math.min(0.75, rainI * 0.8); rainLines.visible = rainI > 0.02 && !inSpace && !rainLines.userData.off;
  rainLines.material.color.setScalar(lerp(0.42, 0.18, darkness) + fl * 0.5);
  const nR = Math.floor(RAIN_N * clamp(rainI * 1.15, 0, 1)), fall = 24, wdx = WX.wx * 0.8, wdz = WX.wz * 0.8;
  if (rainLines.visible){
    rainGeo.setDrawRange(0, nR * 2);
    for (let i = 0; i < nR; i++){
      let y = rainOff[i * 3 + 1] - fall * dt; if (y < 0) y += 50; rainOff[i * 3 + 1] = y;
      let ox = rainOff[i * 3] + wdx * dt, oz = rainOff[i * 3 + 2] + wdz * dt; if (ox > 60) ox -= 120; else if (ox < -60) ox += 120; if (oz > 60) oz -= 120; else if (oz < -60) oz += 120; rainOff[i * 3] = ox; rainOff[i * 3 + 2] = oz;
      const x = cx + ox, z = cz + oz, wy = cy - 20 + y;
      rainPos[i * 6] = x; rainPos[i * 6 + 1] = wy; rainPos[i * 6 + 2] = z; rainPos[i * 6 + 3] = x - wdx * 0.032; rainPos[i * 6 + 4] = wy + fall * 0.032; rainPos[i * 6 + 5] = z - wdz * 0.032;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  splash.visible = rainI > 0.05 && cy < 90 && !inSpace;
  if (splash.visible){
    for (let i = 0; i < SPL_N; i++){
      const o = i * 5; let age = splashData[o + 3] + dt;
      if (age > splashData[o + 4]){
        const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 26, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        splashData[o] = x; splashData[o + 1] = z; splashData[o + 2] = wtSplashY(x, z);
        age = -Math.random() * 0.4 / Math.max(0.3, rainI); splashData[o + 4] = 0.3 + Math.random() * 0.25;
      }
      splashData[o + 3] = age; const k = Math.max(0, age) / splashData[o + 4], sc = age < 0 ? 0.001 : 0.04 + k * 0.22;
      _cm.compose(_cv.set(splashData[o], splashData[o + 2], splashData[o + 1]), _splQ, _splS.set(sc, 1, sc)); splash.setMatrixAt(i, _cm);
      splash.setColorAt(i, _splC.setScalar(age < 0 ? 0 : (1 - k) * (1 - k) * 0.32 * rainI * lerp(1, 0.4, darkness)));
    }
    splash.instanceMatrix.needsUpdate = true; splash.instanceColor.needsUpdate = true;
  }
  // falling blossom petals only where the cherry trees are: the west side of the city and Sakura Isle
  const nearBlossom = (cx < -120 && cx > -520 && Math.abs(cz) < 520) || Math.hypot(cx - ISLANDS[0].x, cz - ISLANDS[0].z) < 650;
  petMat.opacity = 0.9 * (1 - rainI) * (0.4 + 0.6 * (1 - darkness * 0.5)); petals.visible = rainI < 0.95 && nearBlossom && cy < 120;
  if (petals.visible) for (let i = 0; i < PET_N; i++){
    let y = petOff[i * 3 + 1] - 1.6 * dt; if (y < 0) y += 30; petOff[i * 3 + 1] = y;
    petOff[i * 3] += Math.sin(time * 0.9 + i) * 1.2 * dt + 0.8 * dt; if (petOff[i * 3] > 70) petOff[i * 3] -= 140;
    petPos[i * 3] = cx + petOff[i * 3]; petPos[i * 3 + 1] = Math.max(0.1, cy - 10 + y); petPos[i * 3 + 2] = cz + petOff[i * 3 + 2];
  }
  if (petals.visible) petGeo.attributes.position.needsUpdate = true;
  const hh = (game.dayT * 24) % 24, mm = Math.floor((hh % 1) * 60);
  const txt = `${String(Math.floor(hh)).padStart(2, '0')}:${String(mm - mm % (WX.live && WX.clock ? 1 : 5)).padStart(2, '0')} · ${wxDesc()}${WX.live ? ` · ${WX.temp}°C${WX.src === 'live' ? ' · live' : ''}` : ''}`;
  if ($('clock').textContent !== txt) $('clock').textContent = txt;
}

