// @ts-nocheck — converted from src/legacy/730-hfx-art-sound.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, clamp, game, onHook, wrap } from '@core';

/** boots exactly where src/legacy/730-hfx-art-sound.js used to run (src/modules/index.ts) */
export const slot = '730-hfx-art-sound';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly HFX: any;
  }
}

export function init(): void {
  const { showScene, toBus, STATIONS } = LG;
  provide({ get HFX(){ return HFX; } });
  /* ================= Higgsfield art and sound: news-card pictures, garage backdrop, radio songs and sound effects ================= */
  const HFX = (() => {
    const D = window.HF_DATA || { img: {}, snd: {} }; window.HF_DATA = null;
    // pictures for the menu news cards (drawn by the menu's card painter when ready)
    const I = window.HFI = {};
    for (const k in D.img){ const im = new Image(); im.onload = () => dispatchEvent(new Event('hfimg')); im.src = D.img[k]; I[k] = im; }
    // garage backdrop: the picture, a little darker so your car stands out, cropped to fit the screen
    let gTex = null;
    const fitG = () => { if (!gTex) return; const va = innerWidth / innerHeight, ia = 1344 / 752;
      if (va < ia){ const r = va / ia; gTex.repeat.set(r, 1); gTex.offset.set((1 - r) / 2, 0); } else { const r = ia / va; gTex.repeat.set(1, r); gTex.offset.set(0, (1 - r) / 2); } };
    if (I.garage){ const im = I.garage, mkG = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, 'rgba(10,6,18,.35)'); gr.addColorStop(1, 'rgba(10,6,18,.6)'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
        gTex = new THREE.CanvasTexture(c); gTex.colorSpace = THREE.SRGBColorSpace; fitG(); showScene.background = gTex; showScene.fog = null;
        // the old neon tubes go; the shiny floor becomes see-through so the picture shows, keeping your car's shadow and a soft dark patch under it
        for (const o of [...showScene.children]){
          if (!o.isMesh) continue;
          if (o.geometry && o.geometry.type === 'BoxGeometry' && o.material && o.material.isMeshBasicMaterial) o.visible = false;
          else if (o.geometry && o.geometry.type === 'PlaneGeometry' && o.receiveShadow){ o.material = new THREE.ShadowMaterial({ opacity: 0.55 }); }
        }
        const pc = document.createElement('canvas'); pc.width = pc.height = 128; const pg = pc.getContext('2d'), rg = pg.createRadialGradient(64, 64, 4, 64, 64, 64);
        rg.addColorStop(0, 'rgba(6,3,10,.85)'); rg.addColorStop(0.6, 'rgba(6,3,10,.45)'); rg.addColorStop(1, 'rgba(6,3,10,0)'); pg.fillStyle = rg; pg.fillRect(0, 0, 128, 128);
        const pad = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, depthWrite: false }));
        pad.rotation.x = -Math.PI / 2; pad.position.y = 0.005; showScene.add(pad); };
      if (im.complete && im.naturalWidth) mkG(); else im.addEventListener('load', mkG, { once: true }); addEventListener('resize', fitG); }
    // sounds: decoded the first time the game's sound is on
    const bufs = {}, pend = {}, last = {}, lvl = {};
    const toAb = u => { const bin = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a.buffer; };
    function load(n){ if (bufs[n] || pend[n] || !game.actx || !D.snd[n]) return; pend[n] = true; game.actx.decodeAudioData(toAb(D.snd[n]), b => { bufs[n] = b;
      // even out loudness: quiet sounds get turned up (up to 10x) so every effect peaks about the same
      if (!n.startsWith('song_')){ let pk = 0; for (let c = 0; c < b.numberOfChannels; c++){ const d = b.getChannelData(c); for (let i = 0; i < d.length; i += 3) pk = Math.max(pk, Math.abs(d[i])); } lvl[n] = Math.min(10, 0.7 / Math.max(pk, 0.01)); }
    }, () => {}); }
    function sfx(n, vol, gap, rate){
      if (!game.actx || game.muted) return; const b = bufs[n]; if (!b){ load(n); return; }
      const t = game.actx.currentTime; if (last[n] && t - last[n] < (gap || 0.15)) return; last[n] = t;
      const s = game.actx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1; const g = game.actx.createGain(); g.gain.value = (vol == null ? 0.6 : vol) * (lvl[n] || 1); s.connect(g); toBus(g); s.start();
    }
    // radio: each station plays its own song (the made-in-code tune plays until the song is ready); plus a new station
    STATIONS[1].file = 'sunset'; STATIONS[2].file = 'lofi'; STATIONS[3].file = 'turbo';
    STATIONS.push({ name: 'Chennai Beats', file: 'chennai' });
    let song = null, songOf = null, songGain = null;
    const stopSong = () => { if (song){ try { song.stop(); } catch (e){} song.disconnect(); song = null; } };
    wrap('musicTick', _mt => function(){
      if (!game.actx || !game.musicGain) return;
      const S = STATIONS[game.save.radio], f = S && S.file;
      if (f !== songOf){ stopSong(); songOf = f; }
      if (f){ const b = bufs['song_' + f];
        if (b){ if (!song){ if (!songGain){ songGain = game.actx.createGain(); songGain.gain.value = 0.5; songGain.connect(game.musicGain); } song = game.actx.createBufferSource(); song.buffer = b; song.loop = true; song.connect(songGain); song.start(); } return; }
        load('song_' + f); }
      _mt();
    });
    // sound effects on game moments
    const near = (x, z, r) => game.player && Math.hypot(x - game.player.x, z - game.player.z) < r;
    wrap('damageCar', _dc => function(c, amt){ const r = _dc.apply(this, arguments); if (c === game.player && !game.onFoot && amt > 0.012) sfx(amt > 0.05 ? 'crash_big' : 'crash_small', clamp(0.3 + amt * 5, 0.3, 0.85), 0.3, 0.9 + Math.random() * 0.2); return r; });
    wrap('emitShards', _es => function(x, y, z){ if (near(x, z, 35)) sfx('glass', 0.45, 0.6, 0.9 + Math.random() * 0.25); return _es.apply(this, arguments); });
    wrap('strike', _st => function(){ const r = _st.apply(this, arguments); setTimeout(() => sfx('thunder', 0.55, 1.5, 0.9 + Math.random() * 0.2), 250 + Math.random() * 900); return r; });
    wrap('addCash', _ac => function(n){ const r = _ac.apply(this, arguments); if (n >= 200 && game.state === 'play') sfx('cash', 0.4, 0.5); return r; });
    onHook('event', (t, d) => {
      d = d || {};
      if (t === 'levelup') sfx('levelup', 0.55, 1);
      else if (t === 'trick' && d.pts >= 900) sfx('cheer', 0.3, 4);
      else if ((t === 'race' && d.place === 1) || t === 'srMedal' || t === 'srMeetWin' || t === 'carmeet' || t === 'escape') sfx('cheer', 0.45, 3);
    });
    let nos0 = false, drift0 = false, heat0 = 0, warm = false;
    onHook('frame', () => {
      if (game.actx && !warm){ warm = true; for (const n in D.snd) if (!n.startsWith('song_')) load(n); }
      if (game.nosOn && !nos0) sfx('nitro', 0.45, 1.2);
      const sp = game.player ? Math.hypot(game.player.vx, game.player.vz) : 0;
      if (game.drift.on && !drift0 && sp > 12 && !game.onFoot) sfx('screech', 0.3, 2.5, 0.95 + Math.random() * 0.1);
      if (game.heat > 0 && heat0 === 0) sfx('siren', 0.4, 20);
      nos0 = game.nosOn; drift0 = game.drift.on; heat0 = game.heat;
    });
    // the loading screen goes once the first frames are drawn
    let shownF = 0; const hideLoad = () => { const L = document.getElementById('hfLoad'); if (L && !L.classList.contains('gone')){ L.classList.add('gone'); setTimeout(() => L.remove(), 600); } };
    onHook('frame', () => { if (++shownF === 2) hideLoad(); });
    setTimeout(hideLoad, 15000);
    return { sfx };
  })();
}
