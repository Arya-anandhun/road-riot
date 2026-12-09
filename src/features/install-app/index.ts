// Install Road Riot as a phone / tablet / computer app (the GitHub Pages build is a web app: see public/manifest.webmanifest,
// public/sw.js and the <!--@rr:pwa--> block in tools/rr-assemble.mjs). An "Install app" tile in the menu's Options:
//   Android / Chrome / Edge: the browser's own install box (beforeinstallprompt)
//   iPhone / iPad (Safari): a short picture-free how-to (Share → Add to Home Screen)
//   claude.ai copy (no manifest): says where to open the game to install it
// The tile hides once the game runs as an installed app.
import { $ } from '@core';

/** boots after the art and sound (730) and before the game starts (740) */
export const slot = '735-install-app';

const PAGES_URL = 'https://arya-anandhun.github.io/road-riot/';

interface InstallPromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

export function init(): void {
  const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true;
  if (standalone) return;
  const tiles = document.querySelector('#menu .mOpts .mtiles');
  if (!tiles) return;
  const hasManifest = !!document.querySelector('link[rel="manifest"]');
  const ua = navigator.userAgent, iOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  let promptEv: InstallPromptEvent | null = null;

  const btn = document.createElement('button');
  btn.className = 'mt'; btn.id = 'installBtn'; btn.dataset.ic = 'screen'; btn.textContent = 'Install app';
  btn.title = 'Put Road Riot on your home screen like a real app: full screen, its own icon, plays offline.';
  tiles.prepend(btn);

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEv = e as InstallPromptEvent; });
  addEventListener('appinstalled', () => { promptEv = null; btn.remove(); });

  // a small card on top of the menu, built from the shared overlay / card / btn look
  const ov = document.createElement('div');
  ov.className = 'overlay'; ov.id = 'installCard'; ov.hidden = true; ov.style.zIndex = '60';
  ov.innerHTML = '<div class="card"><div><div class="kicker">Road Riot app</div><h2 id="installH"></h2></div>' +
    '<ol id="installSteps" style="margin:0;padding-left:1.3em;line-height:1.7;font-size:15px"></ol>' +
    '<div class="row"><button class="btn primary" id="installOk">OK</button></div></div>';
  document.body.append(ov);
  const show = (title: string, steps: string[]) => {
    $('installH').textContent = title;
    const ol = $('installSteps'); ol.replaceChildren(...steps.map(s => { const li = document.createElement('li'); li.textContent = s; return li; }));
    ov.hidden = false; setTimeout(() => $('installOk').focus(), 30);
  };
  $('installOk').onclick = () => { ov.hidden = true; btn.focus(); };

  btn.onclick = async () => {
    if (promptEv){
      const ev = promptEv; promptEv = null;
      try { await ev.prompt(); const { outcome } = await ev.userChoice; if (outcome === 'accepted') btn.remove(); } catch (e) { /* the browser said no */ }
      return;
    }
    if (!hasManifest) return show('Get the app', ['Open ' + PAGES_URL + ' on your phone or tablet.', 'Tap Install app there.', 'Your saves stay in each place you play.']);
    if (iOS) return show('Add to Home Screen', ['Tap the Share button (the square with an arrow up).', 'Scroll down and tap Add to Home Screen.', 'Tap Add. Road Riot gets its own icon!']);
    show('Install Road Riot', ['Open the browser menu (⋮ or ⋯).', 'Tap Install app or Add to Home screen.', 'Road Riot gets its own icon and opens full screen.']);
  };
}
