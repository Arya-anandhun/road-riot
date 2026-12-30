// @ts-nocheck — converted from src/legacy/360-K-city-jobs-story.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, EXTRA_SPOTS, MAP_DRAWERS, MARK_FINDERS, ST, clamp, fmtR, game, keys, onHook, raw, wrap } from '@core';

/** boots exactly where src/legacy/360-K-city-jobs-story.js used to run (src/modules/index.ts) */
export const slot = '360-K-city-jobs-story';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly jbSave: any;
    readonly jbDone: any;
    readonly jbPick: any;
    readonly jbR50: any;
    readonly jbStars: any;
    readonly jbNight: any;
    readonly JT_KEYS: any;
    jbDest: any;
    jobsAll: any;
    readonly jobById: any;
    readonly jbD: any;
    readonly jbAt: any;
    jbGo: any;
    jbTimeStars: any;
    jbSay: any;
    jbStart: any;
    jbUpd: any;
  }
}

export function init(): void {
  const { nearestRoad, HDR, scene, camera, ROADS, groundAt, makeCar, glowTex, newCar, freeObj, disposeCar, CARS,
    SEDAN, animPerson, syncMesh, persist, focus, GIVERS, garageSpot, objMarker, passenger, roadPoint, setObjective,
    endMission, cine, playCine, spawnRunner, stepRunner, nearestCar, VEX, YOU, STORY, isTouch, blip, touchText,
    banner, addCash, setHeat, placePlayer, startMode, resume, lineClear, hdrCol, actPick, setWaypoint, emitSparks,
    BADGES, PAINT_SHOPS, HIDE_SPOTS, keyName, playerLevel, addXP } = L;
  provide({ get jbSave(){ return jbSave; }, get jbDone(){ return jbDone; }, get jbPick(){ return jbPick; },
    get jbR50(){ return jbR50; }, get jbStars(){ return jbStars; }, get jbNight(){ return jbNight; },
    get JT_KEYS(){ return JT_KEYS; }, jbDest, jobsAll, get jobById(){ return jobById; }, get jbD(){ return jbD; },
    get jbAt(){ return jbAt; }, jbGo, jbTimeStars, jbSay, jbStart, jbUpd });
  // ---
  /*@@JS_K@@*/
  // ===== group K: 400 city jobs (a seeded job maker, the Jobs board, nearby job markers, phone jobs) and story chapters 9 to 14 =====
  // Every job is made from its number, so job #137 is always the same job. Areas come from the city grid and from EXTRA_SPOTS
  // (new districts push road points there), read the first time the jobs are needed, so new areas get jobs by themselves.
  const JB_N = 400;
  const JB = { list: null, sig: '', byArea: null, near: [], nearT: 0, sayT: 0, offerT: 140, filt: { area: '', type: '', st: '', sort: 'num' }, openT: 0, open: false, from: null, mark: null };
  const jbSave = () => { const s = game.save.jobs || (game.save.jobs = {}); if (!s.s || typeof s.s !== 'object') s.s = {}; return s; };   // s.s[job number] = best stars (1 to 3)
  const jbDone = () => { const s = jbSave().s; let n = 0, st = 0; for (const k in s) if (s[k] > 0 && +k >= 1 && +k <= JB_N){ n++; st += s[k]; } return { n, st }; };
  const jbRng = n => { let a = (Math.imul(n | 0, 2654435761) ^ 0x5bd1e995) | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const jbPick = (r, a) => a[Math.floor(r() * a.length) % a.length];
  const jbR50 = n => Math.round(n / 50) * 50;
  const jbStars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const jbNight = () => game.darkness - game.rainI * 0.25 > 0.45;
  const jbRain = () => game.rainI > 0.25;
  const JB_DIFF = ['Easy', 'Fair', 'Tricky', 'Hard', 'Expert'], JB_LV = [1, 2, 4, 6, 9];

  // ---------- the people who give jobs (all invented) ----------
  const JB_PEOPLE = {
    kamala: { name: 'Kamala Paati', sub: 'Paati\'s Parcels', col: '#ffb08a', yes: 'Romba santhosham kanna! 📦', no: 'Okay, drink some water first!' },
    thangam: { name: 'Tiffin Thangam', sub: 'Lunch boxes', col: '#ffd166', yes: 'Super! The tiffins are hot hot hot 🍱', no: 'Paravaillai, next time!' },
    gita: { name: 'Glassy Gita', sub: 'Glass & gifts shop', col: '#9fe8ff', yes: 'Drive like a feather, okay? 🪶', no: 'Fine, my vases will wait.' },
    ramesh: { name: 'Rushy Ramesh', sub: 'Speedy courier', col: '#ff6a4a', yes: 'GO GO GO! ⏱️', no: 'No time to waste, bye!' },
    anbu: { name: 'Anbu Anna', sub: 'Taxi stand', col: '#ffe14a', yes: 'Meter is off for you da 😄', no: 'Okay, the passenger can wait.' },
    ilango: { name: 'Inspector Ilango', sub: 'City police', col: '#3fa8ff', yes: 'Good. The city thanks you! 🚓', no: 'Hmm. Report when ready.' },
    oviya: { name: 'Officer Oviya', sub: 'Police trainer', col: '#7ab8ff', yes: 'Ready, set, siren! 🚨', no: 'My trainees will be sad.' },
    farooq: { name: 'Forgetful Farooq', sub: 'Always forgets the handbrake', col: '#c9a6ff', yes: 'Thank you thank you! Where are my keys? 🔑', no: 'Oh no. Where was I going?' },
    malar: { name: 'Malar the Planner', sub: 'Weddings & parades', col: '#ff8fd0', yes: 'Perfect! Everything must be perfect! 💐', no: 'I will add it to my list.' },
    kavitha: { name: 'Coach Kavitha', sub: 'Racing school', col: '#5ef2ff', yes: 'Warm up those tyres! 🏁', no: 'Practise later then.' },
    fathima: { name: 'Flip Fathima', sub: 'Stunt show star', col: '#ff4fa3', yes: 'Let\'s fly!! 🪂', no: 'Boooring 😜' },
    selvam: { name: 'Scrapyard Selvam', sub: 'Crunch yard', col: '#ff7a3a', yes: 'CRUNCH TIME! 💥', no: 'My scrap pile is sad now.' },
    shanthi: { name: 'Snap Shanthi', sub: 'News photographer', col: '#9dff3a', yes: 'Say cheese! 📸', no: 'The news can wait. A bit.' },
    murugan: { name: 'Mechanic Murugan', sub: 'Tow & repair', col: '#ffa83a', yes: 'Bring my tow rope back too! 🔧', no: 'Okay, I\'ll tighten some bolts.' },
    kiran: { name: 'Kite Kid Kiran', sub: 'Finder of lost things', col: '#b6ff6a', yes: 'Yay! You\'re the best! 🪁', no: 'Aww. Okay.' },
  };
  for (const [k, P] of Object.entries(JB_PEOPLE)){ P.id = k; P.ini = P.name.replace(/^(Inspector|Officer|Coach|Mechanic|Kite Kid) /, '')[0]; }

  // ---------- what the passengers say ----------
  const JB_CHAT = ['Did you know a group of flamingos is called a flamboyance? Now you do!', 'My cat can say "amma". Well, almost.', 'I once ate fourteen idlis. A personal best!', 'Is this car faster than a cheetah? I think yes.',
    'Left! No, right! No, straight! Sorry, I\'m bad at directions.', 'Wheee! Do that again!', 'Why did the car go to school? To get a little wheel-y smarter!', 'My cousin\'s wedding has four hundred laddus. FOUR HUNDRED!',
    'Can we stop for filter coffee? Just kidding. Mostly.', 'My parrot is called Professor. He knows six words.', 'You drive better than my uncle. Don\'t tell him!', 'Look, a cow! Hello cow!',
    'Knock knock. Who\'s there? Dosa. Dosa who? Dosa-n\'t matter, keep driving!', 'I am learning to juggle. Three mangoes so far.', 'Is that the sea? I love the sea. It\'s so... wet.', 'My grandson says I talk too much. I don\'t think so. Do you? Anyway...',
    'I had a dream that my auto could fly. You are the closest thing!', 'This seat is so comfy, I could nap. Zzz... just kidding!'];
  const JB_PICKY = ['Ouch! My tea spilled!', 'Gently please! My hat fell off!', 'Bumpy bumpy! I said SMOOTH!', 'Hey! Smooth driving gets a tip!', 'Ayyo, my glasses!', 'Was that a pothole or a mountain?'];
  const JB_RUSH = ['Faster! My train leaves soon!', 'Go go go!', 'We\'re going to make it!', 'Hurry, hurry, hurry!'];
  const JB_OOPS = ['Careful! It wobbled!', 'Gently! Gently!', 'Eek! That was close!', 'Slow down on the bumps!'];

  // ---------- the job templates ----------
  const JT = {
    deliver: { label: 'Delivery', ic: '📦', col: 0xffb08a, base: 3000, who: ['kamala', 'thangam'],
      gen(r, J){ J.item = jbPick(r, ['Idli', 'Mango', 'Jasmine', 'Biryani', 'Filter Coffee', 'Birthday Cake', 'Kite', 'Sari', 'Storybook', 'Laddu', 'Banana Leaf', 'Comic Book', 'Cricket Bat', 'Flower Garland', 'Murukku', 'Pickle Jar', 'Sweet Box', 'Chess Set', 'Umbrella', 'Toy Robot', 'Coconut', 'Dosa Batter', 'Lunch Box', 'Postcard', 'Football', 'Guitar']);
        return J.item + ' ' + jbPick(r, ['Run', 'Drop', 'Delivery', 'Dash', 'Express', 'Errand']); },
      intro: J => jbPick(jbRng(J.id), [`This ${J.item.toLowerCase()} must reach my friend across town. Fast, okay?`, `Take this ${J.item.toLowerCase()} to the marker, kanna. Don't stop for snacks!`, `One ${J.item.toLowerCase()}, one address, one clock. You can do it!`]),
      start(m, J, r){ m.goal = jbDest(J, r, focus(), 280 + J.d * 40, 560 + J.d * 70); m.limit = Math.round(jbD(m.goal) / (14 + J.d) + 24); jbGo(m, m.goal); },
      upd(m){ if (jbAt(m.goal, 10)) return true; return `Deliver the ${m.job.item.toLowerCase()} · ${jbD(m.goal)} m`; } },
    fragile: { label: 'Fragile', ic: '🥚', col: 0x9fe8ff, base: 3800, who: ['gita', 'kamala'],
      gen(r, J){ J.item = jbPick(r, ['Glass Vase', 'Egg Crate', 'Wedding Cake', 'Fish Tank', 'Clay Pot', 'Mirror', 'Chandelier', 'Tea Set', 'Snow Globe', 'Table Lamp', 'Jelly Tower', 'China Doll', 'Light Bulbs', 'Ice Sculpture', 'Glass Bangles', 'Telescope', 'Cake Tower', 'Crystal Ball']);
        return jbPick(r, [`Careful With the ${J.item}`, `Wobbly ${J.item}`, `${J.item} Carry`, `Don't Drop the ${J.item}`, `Gentle ${J.item} Ride`]); },
      intro: J => `This ${J.item.toLowerCase()} breaks if you bump into things! Drive smooth, please.`,
      start(m, J, r){ m.goal = jbDest(J, r, focus(), 260 + J.d * 30, 520 + J.d * 50); m.limit = Math.round(jbD(m.goal) / 12 + 34); m.allow = Math.max(2, 5 - Math.ceil(J.d / 2)); jbGo(m, m.goal); },
      bump(m){ if (m.bumps > m.allow) return { fail: `The ${m.job.item.toLowerCase()} broke!` }; jbSay(m.job.giver.name, jbPick(Math.random, JB_OOPS) + ` (${m.bumps} / ${m.allow} bumps)`, m.job.giver.col); },
      stars: m => m.bumps === 0 ? 3 : m.bumps <= Math.floor(m.allow / 2) ? 2 : 1,
      upd(m){ if (jbAt(m.goal, 10)) return true; return `Carry the ${m.job.item.toLowerCase()} gently · ${jbD(m.goal)} m · bumps ${m.bumps} / ${m.allow}`; } },
    multi: { label: 'Multi-drop', ic: '🗺️', col: 0xffd166, base: 4200, who: ['thangam', 'kamala'],
      gen(r, J){ J.item = jbPick(r, ['Newspaper', 'Tiffin', 'Milk', 'Letter', 'Flower', 'Invitation', 'Library Book', 'Vegetable', 'Pizza', 'Sweets', 'Balloon', 'Ice Cream', 'Gift', 'Medicine', 'Bread']);
        return J.item + ' ' + jbPick(r, ['Round', 'Rounds', 'Route', 'Relay', 'Run-Around']); },
      intro: J => `${J.item} for lots of houses today! Visit every marker, one by one.`,
      start(m, J, r){ const n = 2 + Math.ceil(J.d / 2); m.drops = []; let p = focus(), sum = 0;
        for (let i = 0; i < n; i++){ const q = jbDest(J, r, p, 150, 320, m.drops); sum += Math.hypot(q.x - p.x, q.z - p.z); m.drops.push(q); p = q; }
        m.i = 0; m.limit = Math.round(sum / (14 + J.d) + 14 * n); jbGo(m, m.drops[0]); },
      upd(m){ const p = m.drops[m.i];
        if (jbAt(p, 10)){ m.i++; blip(900 + m.i * 120, .12, 'triangle'); if (m.i >= m.drops.length) return true; jbGo(m, m.drops[m.i]); banner('', `Dropped ${m.i} / ${m.drops.length}`, 'var(--gold)'); }
        return `${m.job.item} drop ${m.i + 1} / ${m.drops.length} · ${jbD(m.drops[Math.min(m.i, m.drops.length - 1)])} m`; } },
    urgent: { label: 'Urgent', ic: '⏱️', col: 0xff6a4a, base: 4000, who: ['ramesh'],
      gen(r, J){ J.item = jbPick(r, ['Medicine', 'Lost Passport', 'Forgotten Homework', 'Wedding Ring', 'Exam Pencil', 'Spare Key', 'Concert Ticket', 'Hot Samosa', 'Melting Kulfi', 'Train Ticket', 'Match Ball', 'Lucky Charm', 'Puppy Food', 'Birthday Candles', 'Glasses']);
        return J.item + ' ' + jbPick(r, ['Rush', 'Hurry', 'Emergency', 'Speed Drop', 'Panic', 'Sprint']); },
      intro: J => `Somebody forgot their ${J.item.toLowerCase()}! The clock is tiny. Full speed!`,
      start(m, J, r){ m.goal = jbDest(J, r, focus(), 250 + J.d * 30, 480 + J.d * 50); m.limit = Math.round(jbD(m.goal) / (21 + J.d * 1.6) + 12); jbGo(m, m.goal); },
      upd(m){ if (jbAt(m.goal, 10)) return true; return `Rush the ${m.job.item.toLowerCase()} · ${jbD(m.goal)} m`; } },
    taxi: { label: 'Taxi', ic: '🚕', col: 0xffe14a, base: 3200, who: ['anbu'],
      gen(r, J){ J.pass = jbPick(r, ['Uncle Raman', 'Paati Saroja', 'Professor Pillai', 'Little Kavin', 'Aunty Rosy', 'Captain Sundar', 'Chef Nandini', 'DJ Dosa', 'Magician Maran', 'Dancer Divya', 'Coach Kannan', 'Poet Prabhu', 'Doctor Devi', 'Yoga Gopal', 'Auntie Kamini', 'Grumpy Ganesh', 'Sleepy Siddharth', 'Giggly Geetha', 'Twin Sisters', 'Mr. Thatha']);
        J.kind = jbPick(r, ['chatty', 'picky', 'rush']);
        return (J.kind === 'picky' ? 'Picky ' : J.kind === 'rush' ? 'Late ' : 'Chatty ') + jbPick(r, [`${J.pass}'s Ride`, `Taxi for ${J.pass}`, `${J.pass} Goes Home`, `Lift for ${J.pass}`]); },
      intro: J => J.kind === 'picky' ? `${J.pass} hates bumps. Drive smooth or no tip!` : J.kind === 'rush' ? `${J.pass} is very late. Pick them up and hurry!` : `${J.pass} loves to talk. Pick them up and enjoy the stories!`,
      start(m, J, r){ m.r = r; m.goal = jbDest(J, r, focus(), 90, 220); m.stage = 'pick'; m.limit = 60; m.allow = 3; jbGo(m, m.goal); passenger.position.set(m.goal.x, groundAt(m.goal.x, m.goal.z), m.goal.z); passenger.visible = true; },
      bump(m){ if (m.stage !== 'drop' || m.job.kind !== 'picky'){ m.bumps = 0; return; } if (m.bumps > m.allow) return { fail: `${m.job.pass} got out in a huff!` }; jbSay(m.job.pass, jbPick(Math.random, JB_PICKY), '#ffe14a'); },
      stars: m => m.job.kind === 'picky' ? (m.bumps === 0 ? 3 : m.bumps <= 1 ? 2 : 1) : jbTimeStars(m),
      upd(m, dt, sp){ const J = m.job, d = jbD(m.goal);
        if (m.stage === 'pick'){
          animPerson(passenger, game.time * 6, 0, true); const f = focus(); passenger.lookAt(f.x, passenger.position.y, f.z);
          if (jbAt(m.goal, 9) && sp < 4){
            passenger.visible = false; m.goal = jbDest(J, m.r, m.goal, 260 + J.d * 40, 520 + J.d * 60); m.stage = 'drop'; m.t = 0; m.bumps = 0;
            m.limit = Math.round(jbD(m.goal) / (J.kind === 'rush' ? 19 + J.d : 15 + J.d) + 22); jbGo(m, m.goal); m.chatT = 5;
            jbSay(J.pass, J.kind === 'rush' ? jbPick(Math.random, JB_RUSH) : J.kind === 'picky' ? 'Smoothly, please. I mean it.' : 'Vanakkam! Oh, I have SO much to tell you...', '#ffe14a'); blip(990, .15, 'triangle');
          }
          return `Pick up ${J.pass} · ${d} m${d < 20 ? ' · stop next to them' : ''}`;
        }
        if (J.kind !== 'picky' && (m.chatT -= dt) <= 0){ m.chatT = J.kind === 'rush' ? 7 : 9; jbSay(J.pass, J.kind === 'rush' ? jbPick(Math.random, JB_RUSH) : jbPick(Math.random, JB_CHAT), '#ffe14a'); }
        if (jbAt(m.goal, 10) && sp < 4) return true;
        return `Drive ${J.pass} to the marker · ${d} m${J.kind === 'picky' ? ` · bumps ${m.bumps} / ${m.allow}` : ''}${d < 20 ? ' · stop at the marker' : ''}`; } },
    thief: { label: 'Catch a thief', ic: '🦹', col: 0xff2a6a, base: 4500, city: true, who: ['ilango'],
      gen(r, J){ J.item = jbPick(r, ['Snack Thief', 'Mango Bandit', 'Laddu Robber', 'Sock Snatcher', 'Bicycle Bandit', 'Kite Snatcher', 'Coconut Crook', 'Cookie Crook', 'Banana Bandit', 'Ice Cream Pirate', 'Trophy Taker', 'Samosa Swiper']);
        return jbPick(r, [`Catch the ${J.item}`, `${J.item} Chase`, `Stop the ${J.item}`, `Hunt the ${J.item}`]); },
      intro: J => `The ${J.item} is driving away! Ram their car until they give up.`,
      start(m, J, r){ const f = focus(), p = jbCityPt(r, f.x, f.z, 70, 130); m.need = 1 + Math.ceil(J.d / 2); m.hits = 0; m.limit = 100 + J.d * 10;
        m.cars.push(spawnRunner(SEDAN, 0x2a2440, p.x, p.z, 'flee', { vmax: 29 + J.d * 2.4, hp: 99, ring: 0xff2040 })); },
      hit(m){ m.hits++; banner(`HIT ${m.hits} / ${m.need}`, m.hits < m.need ? 'Keep going!' : '', 'var(--pink)'); },
      upd(m){ const c = m.cars[0], d = jbD(c); m.arrowTo = c; if (m.hits >= m.need) return true; if (d > 360) return { fail: `The ${m.job.item.toLowerCase()} got away` };
        return `Ram the ${m.job.item.toLowerCase()} (red ring) · ${m.hits} / ${m.need} · ${d} m`; } },
    runaway: { label: 'Runaway car', ic: '🚙', col: 0xc9a6ff, base: 3800, city: true, who: ['farooq'],
      gen(r, J){ J.item = jbPick(r, ['Runaway Van', 'Driverless Taxi', 'Ice Cream Truck', 'Escaped Auto', 'Handbrake Hatchback', 'Wandering Wagon', 'Lost Wedding Car', 'Sleepy Pickup', 'Rolling Sedan', 'Speedy Food Van']);
        return jbPick(r, [`Stop the ${J.item}`, `Catch That ${J.item}`, `${J.item}!`, `The ${J.item}`]); },
      intro: J => `Oops! I forgot the handbrake and my ${J.item.toLowerCase().replace(/^runaway /, '')} rolled away! Drive right next to it so I can jump in.`,
      start(m, J, r){ const f = focus(), p = jbCityPt(r, f.x, f.z, 60, 120); m.need = 2 + J.d * 0.6; m.close = 0; m.limit = 90 + J.d * 10;
        m.cars.push(spawnRunner(jbPick(r, [SEDAN, CARS[0], CARS.find(c => c.id === 'tusker') || SEDAN]), 0xc9a6ff, p.x, p.z, 'flee', { vmax: 25 + J.d * 2, hp: 99, ring: 0xffd166 })); },
      upd(m, dt){ const c = m.cars[0], d = jbD(c); m.arrowTo = c;
        if (d < 10 && !game.onFoot) m.close += dt; else m.close = Math.max(0, m.close - dt * 0.5);
        if (m.close >= m.need) return true; if (d > 340) return { fail: 'It rolled too far away' };
        return d < 10 ? `Stay next to it! ${m.close.toFixed(1)} / ${m.need.toFixed(1)} s` : `Catch the ${m.job.item.toLowerCase()} · ${d} m`; } },
    escort: { label: 'Escort', ic: '🛡️', col: 0xff8fd0, base: 4200, city: true, who: ['malar'],
      gen(r, J){ J.item = jbPick(r, ['Wedding Car', 'Mayor\'s Car', 'Movie Star', 'Cricket Team Car', 'Prize Pumpkin Truck', 'Giant Cake Van', 'School Bus', 'Grandma\'s Car', 'Trophy Truck', 'Parade Float', 'Rocket Parts Truck', 'Music Band Van']);
        return jbPick(r, [`Escort the ${J.item}`, `Guard the ${J.item}`, `${J.item} Escort`, `Follow the ${J.item}`]); },
      intro: J => `The ${J.item.toLowerCase()} needs a guard. Stay close behind it, and don't bump it!`,
      start(m, J, r){ const f = focus(); m.goal = jbCityPt(r, f.x, f.z, 450, 800); m.far = 0; m.limit = Math.round(jbD(m.goal) / ((19 + J.d * 1.5) * 0.45) + 60); jbGo(m, m.goal);
        m.cars.push(spawnRunner(jbPick(r, [SEDAN, CARS.find(c => c.id === 'tusker') || SEDAN]), 0xfff3f8, f.x, f.z, 'goal', { goal: m.goal, vmax: 19 + J.d * 1.5, hp: 99, ring: 0x9dff3a })); },
      hit(m){ if (m.t < 2) return; m.knocks = (m.knocks || 0) + 1; jbSay(m.job.giver.name, 'Hey! Don\'t bump it!', m.job.giver.col); },
      stars: m => !m.knocks ? 3 : m.knocks <= 2 ? 2 : 1,
      upd(m, dt){ const c = m.cars[0], d = jbD(c), dg = Math.hypot(c.x - m.goal.x, c.z - m.goal.z);
        if (dg < 15) return true;
        if (d > 70){ m.far += dt; if (m.far > 10) return { fail: `You lost the ${m.job.item.toLowerCase()}` }; } else m.far = Math.max(0, m.far - dt);
        m.arrowTo = d > 40 ? c : null;
        return d > 70 ? `Too far! Get back to the ${m.job.item.toLowerCase()} · ${Math.ceil(10 - m.far)} s` : `Stay close to the ${m.job.item.toLowerCase()} (green ring) · ${Math.round(dg)} m to go`; } },
    rival: { label: 'Race a rival', ic: '🏁', col: 0x5ef2ff, base: 4800, city: true, who: ['kavitha'],
      gen(r, J){ J.item = jbPick(r, ['Zippy Zara', 'Turbo Thambi', 'Speedy Selvi', 'Rocket Raghu', 'Nitro Nisha', 'Flash Farhan', 'Dash Deepa', 'Blitz Bharath', 'Vroom Vani', 'Swift Surya', 'Comet Kavya', 'Whiz Wasim']);
        return jbPick(r, [`Race ${J.item}`, `Beat ${J.item}`, `${J.item}'s Challenge`, `${J.item} Rematch`, `Duel With ${J.item}`]); },
      intro: J => `${J.item} thinks they are the fastest in town. First one to the marker wins!`,
      start(m, J, r){ const f = focus(); m.goal = jbCityPt(r, f.x, f.z, 450, 800); m.limit = 140; jbGo(m, m.goal);
        m.cars.push(spawnRunner(jbPick(r, CARS.filter(c => ['sunset', 'kaze', 'rally', 'blaze'].includes(c.id)).concat([SEDAN])), jbPick(r, [0x5ef2ff, 0xffd166, 0xff4fa3, 0x9dff3a, 0xffb08a]), f.x, f.z, 'goal', { goal: m.goal, vmax: 35 + J.d * 2.5, hp: 99 })); },
      stars(m){ const c = m.cars[0], dr = c ? Math.hypot(c.x - m.goal.x, c.z - m.goal.z) : 0; return dr > 150 ? 3 : dr > 60 ? 2 : 1; },
      upd(m){ const c = m.cars[0], dp = jbD(m.goal), dr = Math.hypot(c.x - m.goal.x, c.z - m.goal.z);
        if (jbAt(m.goal, 12)) return true; if (dr < 12) return { fail: `${m.job.item} got there first` };
        return `Beat ${m.job.item} to the marker · ${dp} m · ${dp < dr ? 'you are ahead!' : m.job.item.split(' ')[0] + ' is ahead'}`; } },
    trial: { label: 'Time trial', ic: '⏱️', col: 0x3fa8ff, base: 4400, who: ['kavitha'],
      gen(r, J){ return jbPick(r, ['Neon', 'Lightning', 'Sunrise', 'Monsoon', 'Temple', 'Market', 'Harbour', 'Jasmine', 'Coconut', 'Rocket', 'Peacock', 'Tiger', 'Thunder', 'Mango']) + ' ' + jbPick(r, ['Sprint', 'Time Trial', 'Checkpoint Run', 'Gate Rush', 'Dash']); },
      intro: J => 'Gates are set up all over town. Hit every one before the clock runs out!',
      start(m, J, r){ const n = 3 + J.d; m.cps = []; let p = focus(), sum = 0;
        for (let i = 0; i < n; i++){ const q = jbDest(J, r, p, 120, 240, m.cps); sum += Math.hypot(q.x - p.x, q.z - p.z); m.cps.push(q); p = q; }
        m.i = 0; m.limit = Math.round(sum / (16 + J.d * 1.2) + 10); jbGo(m, m.cps[0]); },
      upd(m){ const p = m.cps[m.i];
        if (jbAt(p, 11)){ m.i++; blip(1200 + m.i * 90, .12, 'triangle'); if (m.i >= m.cps.length) return true; jbGo(m, m.cps[m.i]); }
        return `Gate ${m.i + 1} / ${m.cps.length} · ${jbD(m.cps[Math.min(m.i, m.cps.length - 1)])} m`; } },
    stunt: { label: 'Stunts', ic: '🤸', col: 0xff4fa3, base: 4000, who: ['fathima'],
      gen(r, J){ J.kind = jbPick(r, ['air', 'drift', 'jumps']);
        return jbPick(r, J.kind === 'air' ? ['Big Air', 'Sky Hop', 'Cloud Jumper', 'Bird Mode', 'Moon Hop', 'Flying Car', 'Hang Time'] : J.kind === 'drift' ? ['Drift Queen', 'Sideways Show', 'Tyre Smoke', 'Slide Party', 'Skid Art', 'Drift Dance', 'Smoky Circles'] : ['Ramp Hopper', 'Jump Jam', 'Kicker Combo', 'Bounce Bonanza', 'Hop Hop Hop', 'Launch Party', 'Leap Frog'])
          + jbPick(r, ['', ' Challenge', ' Show', ' Special', ' Jam']); },
      intro: J => J.kind === 'air' ? 'Fly! Get lots of air time. The stunt park is north of the city.' : J.kind === 'drift' ? 'Hold drift and slide that car sideways. Make some smoke!' : 'Do big jumps! Ramps, kickers, the stunt park, anything!',
      start(m, J){ m.count = 0; m.lastDrift = 0; m.prevAir = 0;
        if (J.kind === 'air'){ m.need = 2 + J.d; m.limit = 70 + J.d * 6; } else if (J.kind === 'drift'){ m.need = 2000 + J.d * 1500; m.limit = 60 + J.d * 6; } else { m.need = 1 + J.d; m.limit = 80 + J.d * 8; } },
      upd(m, dt){ const J = m.job;
        if (J.kind === 'air'){ if (!game.onFoot && game.player.y - (game.player.gy || 0) > 0.02 && !game.player.onRamp) m.count += dt; if (m.count >= m.need) return true; return `Air time ${m.count.toFixed(1)} / ${m.need} s · the stunt park is north`; }
        if (J.kind === 'drift'){ if (game.drift.on && L.inCar() && game.drift.pts > m.lastDrift) m.count += game.drift.pts - m.lastDrift; m.lastDrift = game.drift.on ? game.drift.pts : 0; if (m.count >= m.need) return true;
          return `Drift points ${Math.round(m.count).toLocaleString('en-IN')} / ${m.need.toLocaleString('en-IN')} · hold ${keyName('hand')}`; }
        if (m.prevAir > 0.7 && game.airT === 0){ m.count++; blip(900 + m.count * 100, .12, 'triangle'); banner('', `Jump ${m.count} / ${m.need}`, 'var(--pink)'); } m.prevAir = game.airT;
        if (m.count >= m.need) return true; return `Big jumps ${m.count} / ${m.need} · find ramps and kickers`; } },
    smash: { label: 'Smash', ic: '💥', col: 0xff7a3a, base: 3600, city: true, who: ['selvam'],
      gen(r, J){ return jbPick(r, ['Bumper Cars', 'Crunch Time', 'Smash Party', 'Dent Fest', 'Wreck Rally', 'Bash Bonanza', 'Crash Course', 'Scrap Dash', 'Fender Bender', 'Big Bonk', 'Junkyard Jam']) + jbPick(r, ['', ' Jr.', ' Deluxe', ' Mania', ' Max', ' Madness']); },
      intro: J => 'My scrapyard is empty! Bump into traffic cars, the harder the better.',
      start(m, J){ m.need = 4 + J.d * 2; m.limit = 50 + J.d * 6; m.count = 0; for (const t of game.traffic) t._kh = t.hit > 0; },
      upd(m, dt, sp){ for (const t of game.traffic){ const h = t.hit > 0; if (h && !t._kh && sp > 3 && Math.hypot(t.x - game.player.x, t.z - game.player.z) < 9){ m.count++; blip(500 + m.count * 60, .1); } t._kh = h; }
        if (m.count >= m.need) return true; return `Cars smashed: ${m.count} / ${m.need}`; } },
    photo: { label: 'Photo', ic: '📸', col: 0x9dff3a, base: 3400, who: ['shanthi'],
      gen(r, J){ J.item = jbPick(r, ['Golden Coconut', 'Pink Elephant Balloon', 'Dancing Robot', 'Giant Rubber Duck', 'Lost Peacock', 'Rainbow Kite', 'Mystery Statue', 'Huge Pumpkin', 'Purple Cow', 'Alien Statue', 'Giant Teapot', 'Disco Ball', 'Space Rocket Model', 'Giant Mango']);
        return jbPick(r, [`Snap the ${J.item}`, `Photo of the ${J.item}`, `${J.item} Picture`, `Say Cheese, ${J.item}`, `Front Page ${J.item}`]); },
      intro: J => `Someone saw a ${J.item.toLowerCase()} in town! Find it and take a photo. Press O for photo mode.`,
      start(m, J, r){ m.goal = jbDest(J, r, focus(), 150, 380); m.limit = Math.round(jbD(m.goal) / 13 + 70); jbGo(m, m.goal); m.prop = jbProp(J, m.goal); },
      stars: m => m.snapped < 35 ? 3 : m.snapped < 55 ? 2 : 1,
      upd(m){ const d = jbD(m.goal); if (m.prop) m.prop.rotation.y += 0.01;
        if (m.snapped) return true;
        return d < 70 ? `Press O for photo mode and snap the ${m.job.item.toLowerCase()}!` : `Find the ${m.job.item.toLowerCase()} · ${d} m`; } },
    tow: { label: 'Tow rescue', ic: '🪝', col: 0xffa83a, base: 4200, who: ['murugan'],
      gen(r, J){ J.item = jbPick(r, ['Broken Auto', 'Flat-Tyre Taxi', 'Stuck Ice Cream Van', 'Smoky Hatchback', 'Grandpa\'s Old Car', 'Sleepy Sedan', 'Steaming Pickup', 'Stalled School Van', 'Empty-Tank Coupe', 'Wobbly Wagon']);
        return jbPick(r, [`Tow the ${J.item}`, `Rescue the ${J.item}`, `${J.item} Rescue`, `Save the ${J.item}`]); },
      intro: J => `A ${J.item.toLowerCase()} broke down! Stop next to it, then tow it back here. Not too fast, the rope can snap!`,
      start(m, J, r){ m.home = { x: J.spot.x, z: J.spot.z }; m.goal = jbDest(J, r, focus(), 160, 360); m.stage = 'reach'; m.hold = 0; m.fast = 0; m.limit = Math.round(jbD(m.goal) / 14 + 45); jbGo(m, m.goal);
        const spec = /auto/i.test(J.item) ? (CARS.find(c => c.id === 'auto') || SEDAN) : /pickup|van|wagon/i.test(J.item) ? (CARS.find(c => c.id === 'tusker') || SEDAN) : SEDAN;
        const c = newCar(makeCar(spec, jbPick(r, [0xffd166, 0x5ef2ff, 0xffb08a, 0xfff3f8, 0x9dff3a]), 'rival'), spec); Object.assign(c, { noStep: true, hp: 99, x: m.goal.x, z: m.goal.z, h: r() * 6.28 }); c.y = groundAt(c.x, c.z); syncMesh(c); m.cars.push(c); m.tow = c; },
      upd(m, dt, sp){ const c = m.tow;
        if (m.stage === 'reach'){ const d = jbD(c);
          if (d < 9 && sp < 3 && !game.onFoot){ m.hold += dt; if (m.hold > 1.2){ m.stage = 'tow'; m.t = 0; m.limit = Math.round(jbD(m.home) / 11 + 45); jbGo(m, m.home); jbRope(true); banner('HOOKED UP', 'Tow it back to ' + m.job.giver.name, 'var(--gold)'); blip(880, .15, 'triangle'); } }
          else m.hold = 0;
          return d < 9 ? (sp < 3 ? 'Hooking up the tow rope…' : 'Stop next to it') : `Drive to the ${m.job.item.toLowerCase()} · ${d} m`; }
        const dx = game.player.x - c.x, dz = game.player.z - c.z, L_ = Math.hypot(dx, dz) || 1;
        if (L_ > 7.5){ const k = (L_ - 7.5) / L_; c.x += dx * k; c.z += dz * k; c.h = Math.atan2(dx, dz); }
        c.y = groundAt(c.x, c.z); syncMesh(c); jbRopeAt(c);
        if (sp > 30){ m.fast += dt; if (m.fast > 1.5) return { fail: 'The tow rope snapped! Drive slower' }; } else m.fast = Math.max(0, m.fast - dt);
        if (Math.hypot(c.x - m.home.x, c.z - m.home.z) < 14 || jbAt(m.home, 10)) return true;
        return `${m.fast > 0.2 ? 'Too fast! ' : ''}Tow it back · ${jbD(m.home)} m · max 100 km/h`; } },
    collect: { label: 'Collect', ic: '🪁', col: 0xb6ff6a, base: 3600, who: ['kiran'],
      gen(r, J){ J.item = jbPick(r, ['Lost Kites', 'Runaway Balloons', 'Scattered Mangoes', 'Lost Footballs', 'Golden Coins', 'Lucky Stars', 'Party Hats', 'Paper Boats', 'Cricket Balls', 'Lost Letters', 'Shiny Shells', 'Toy Cars', 'Marbles']);
        return jbPick(r, [`Collect the ${J.item}`, `${J.item} Hunt`, `Find the ${J.item}`, `Round Up the ${J.item}`]); },
      intro: J => `My ${J.item.toLowerCase()} are all over the place! Drive through every one.`,
      start(m, J, r){ const n = Math.min(12, 4 + J.d), f = focus(); m.picks = []; const used = [];
        for (let i = 0; i < n; i++){ const q = jbDest(J, r, f, 50, 280, used, 35); used.push(q); const P = actPick[i]; P.on = true; P.x = q.x; P.z = q.z; P.g.position.set(q.x, groundAt(q.x, q.z), q.z); P.g.visible = true; P.m.material.color.copy(hdrCol(JT.collect.col)); P.gl.material.color.setHex(JT.collect.col); m.picks.push(P); }
        m.count = 0; m.limit = 50 + n * 14; },
      upd(m){ const f = focus(); let nb = null, nd = 1e9;
        for (const P of m.picks){ if (!P.on) continue; P.m.rotation.y += 0.04; const d = Math.hypot(f.x - P.x, f.z - P.z);
          if (d < 6){ P.on = false; P.g.visible = false; m.count++; blip(900 + m.count * 80, .12, 'triangle'); emitSparks(P.x, 1.6, P.z, 10); continue; }
          if (d < nd){ nd = d; nb = P; } }
        if (m.count >= m.picks.length) return true; m.arrowTo = nb;
        return `${m.job.item}: ${m.count} / ${m.picks.length} · nearest ${Math.round(nd)} m`; } },
    escape: { label: 'Police escape', ic: '🚨', col: 0x7ab8ff, base: 4600, who: ['oviya', 'ilango'],
      gen(r, J){ J.stars = [1, 2, 2, 3, 4][J.d - 1]; return jbPick(r, ['Police Training', 'Hide and Seek', 'Siren Dodge', 'Chase Practice', 'Tag With Cops', 'Getaway Drill', 'Catch Me If You Can', 'Blue Light Dash', 'Cops and Racers', 'Siren School']) + jbPick(r, ['', ' Level ' + J.d, ' Pro', ' Junior', ' Extreme', ' Deluxe']); },
      intro: J => `Training day! My police team will chase you with ${J.stars} star${J.stars > 1 ? 's' : ''}. Lose them, or hide in a car wash!`,
      start(m, J){ m.limit = 150 + J.d * 20; setHeat(J.stars); m.heat0 = true; },
      upd(m){ if (m.escaped || (game.heat === 0 && m.t > 2)) return true; return `Lose the police! ${game.heat} ★ · outrun them or hide in a car wash`; } },
  };
  const JT_KEYS = Object.keys(JT);

  // ---------- places ----------
  // the city is split into four parts; each new area from EXTRA_SPOTS becomes another part
  const JB_ZONES = [{ name: 'Mylapore', sx: -1, sz: 1 }, { name: 'T. Nagar', sx: 1, sz: 1 }, { name: 'Egmore', sx: -1, sz: -1 }, { name: 'Marina Side', sx: 1, sz: -1 }];
  function jbCitySpots(){
    const busy = [...GIVERS, garageSpot, ...PAINT_SHOPS, ...HIDE_SPOTS, ...(typeof L.PROPS !== 'undefined' ? L.PROPS : []), ...(typeof L.LEADS !== 'undefined' ? L.LEADS.map(L_ => L_.mark) : []),
      ...(typeof L.HEIST !== 'undefined' ? [L.HEIST.shop, L.HEIST.swap, L.HEIST.hide] : []), ...(typeof L.FEST !== 'undefined' ? [{ x: L.FEST.bx, z: L.FEST.bz }] : [])].filter(o => o && isFinite(o.x));
    const out = JB_ZONES.map(() => []);
    for (const c of ROADS) for (let k = 0; k < ROADS.length - 1; k++) for (const sd of [-1, 1]) for (const ax of ['z', 'x']){
      const mid = (ROADS[k] + ROADS[k + 1]) / 2, off = c + sd * 12.5; if (Math.abs(off) > 470) continue;
      const p = ax === 'z' ? { x: off, z: mid, lane: { x: c + sd * 4.5, z: mid, h: sd > 0 ? 0 : Math.PI } } : { x: mid, z: off, lane: { x: mid, z: c + sd * 4.5, h: sd > 0 ? -Math.PI / 2 : Math.PI / 2 } };
      if (busy.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 24)) continue;
      out[(p.x < 0 ? 0 : 1) + (p.z < 0 ? 2 : 0)].push(p);
    }
    return out;
  }
  function jbAreas(){
    const A = [], cs = jbCitySpots();
    JB_ZONES.forEach((Z, i) => A.push({ name: Z.name, city: true, spots: cs[i] }));
    const ex = {}; for (const s of EXTRA_SPOTS) if (s && s.area && isFinite(s.x) && isFinite(s.z)) (ex[s.area] || (ex[s.area] = [])).push(s);
    for (const k of Object.keys(ex).sort()) if (ex[k].length >= 3) A.push({ name: k, city: false, spots: ex[k].map(s => ({ x: s.x, z: s.z, h: s.h || 0, lane: { x: s.x, z: s.z, h: s.h || 0 } })) });
    return A;
  }
  // a seeded spot on the city pavement, between minD and maxD from (fx, fz)
  function jbCityPt(r, fx, fz, a, b){
    const inCity = Math.abs(fx) < 520 && Math.abs(fz) < 520; if (!inCity){ a = 0; b = 1e9; }
    for (let k = 0; k < 90; k++){
      const c = ROADS[Math.floor(r() * ROADS.length) % ROADS.length], s = -460 + r() * 920, side = r() < .5 ? -11 : 11, alongX = r() < .5;
      if (ROADS.some(q => Math.abs(q - s) < 14)) continue;
      const p = alongX ? { x: s, z: c + side } : { x: c + side, z: s }; if (Math.abs(p.x) > 470 || Math.abs(p.z) > 470) continue;
      const d = Math.hypot(p.x - fx, p.z - fz); if (d >= a && d <= b) return p;
    }
    return { x: nearestRoad(clamp(fx, -460, 460)) + 11, z: clamp(fz > 0 ? fz - (a + b) / 2 : fz + (a + b) / 2, -440, 440) };
  }
  // a seeded destination for job J: in its own new area if it has one, otherwise on the city grid. 'avoid' points are kept 'gap' apart
  function jbDest(J, r, from, a, b, avoid, gap){
    gap = gap || 40; const ok = p => !avoid || avoid.every(q => Math.hypot(q.x - p.x, q.z - p.z) > gap);
    if (!J.area.city){
      const S = J.area.spots, d = s => Math.hypot(s.x - from.x, s.z - from.z);
      let L_ = S.filter(s => d(s) >= a && d(s) <= b && ok(s)); if (!L_.length) L_ = S.filter(s => d(s) >= a * 0.5 && ok(s)); if (!L_.length) L_ = S.filter(s => d(s) >= 30 && ok(s));
      if (L_.length){ const s = L_[Math.floor(r() * L_.length) % L_.length]; return { x: s.x, z: s.z }; }
    }
    for (let k = 0; k < 12; k++){ const p = jbCityPt(r, from.x, from.z, a, b); if (ok(p)) return p; }
    return jbCityPt(r, from.x, from.z, a, b);
  }

  // ---------- making all 400 jobs ----------
  function jobsAll(){
    const sig = EXTRA_SPOTS.length + '|' + (EXTRA_SPOTS.length ? EXTRA_SPOTS[EXTRA_SPOTS.length - 1].area : '');
    if (JB.list && JB.sig === sig) return JB.list;
    const t0 = performance.now(), A = jbAreas(), names = new Set(), used = A.map(() => new Set()), list = [];
    const city = A.map((a, i) => [a, i]).filter(([a]) => a.city && a.spots.length), any = A.map((a, i) => [a, i]).filter(([a]) => a.spots.length);
    for (let i = 0; i < JB_N; i++){
      const blk = Math.floor(i / JT_KEYS.length), pr = jbRng(90001 + blk), perm = JT_KEYS.slice();
      for (let k = perm.length - 1; k > 0; k--){ const j = Math.floor(pr() * (k + 1)); [perm[k], perm[j]] = [perm[j], perm[k]]; }
      const tk = perm[i % JT_KEYS.length], T = JT[tk], r = jbRng(i + 1);
      const d = clamp(1 + Math.floor(i / 80) + (r() < 0.25 ? 1 : 0) - (r() < 0.25 ? 1 : 0), 1, 5);
      const J = { id: i + 1, tk, T, d, lv: JB_LV[d - 1] };
      const nv = r(); J.night = tk !== 'escape' && nv < 0.1; J.rain = !J.night && nv > 0.92;
      let nm = ''; for (let k = 0; k < 30; k++){ nm = T.gen(r, J); if (J.night) nm = 'Midnight ' + nm; else if (J.rain) nm = 'Monsoon ' + nm; if (!names.has(nm)) break; }
      if (names.has(nm)){ let k = 2; while (names.has(nm + ' ' + k)) k++; nm = nm + ' ' + k; } names.add(nm); J.name = nm;
      J.giver = JB_PEOPLE[jbPick(r, T.who)];
      J.reward = jbR50(T.base * (0.7 + 0.35 * d) * (J.night || J.rain ? 1.25 : 1)); J.xp = 60 + 50 * d;
      // where it starts: its own little random stream, so adding new areas doesn't change the job itself
      const ra = jbRng(50000 + i), pool = T.city ? city : any, [area, ai] = pool[Math.floor(ra() * pool.length) % pool.length];
      let si = Math.floor(ra() * area.spots.length) % area.spots.length; for (let k = 0; k < area.spots.length && used[ai].has(si); k++) si = (si + 1) % area.spots.length; used[ai].add(si);
      J.area = area; J.spot = area.spots[si]; J.y = groundAt(J.spot.x, J.spot.z) || 0;
      J.intro = T.intro(J);
      list.push(J);
    }
    JB.list = list; JB.sig = sig; JB.ms = performance.now() - t0; JB.areas = A;
    return list;
  }
  const jobById = id => jobsAll()[id - 1];
  // why a job can't start right now (or '' if it can)
  function jbBlock(J){
    if (playerLevel() < J.lv) return `Reach level ${J.lv} first`;
    if (J.night && !jbNight()) return 'Night job · press T to skip time';
    if (J.rain && !jbRain()) return 'Rain job · press Y to make it rain';
    return '';
  }

  // ---------- small helpers used while a job runs ----------
  const jbD = p => { const f = focus(); return Math.round(Math.hypot(p.x - f.x, p.z - f.z)); };
  const jbAt = (p, r) => !game.onFoot && game.player && Math.hypot(game.player.x - p.x, game.player.z - p.z) < r;
  function jbGo(m, p){ setObjective(p, m.job ? m.job.T.col : 0xffd166); }
  function jbTimeStars(m){ const f = Math.max(0, m.limit - m.t) / Math.max(1, m.limit); return f > 0.45 ? 3 : f > 0.2 ? 2 : 1; }
  function jbSay(who, text, col){ const el = $('jbSay'); el.children[0].textContent = who; el.children[0].style.color = col || 'var(--gold)'; el.children[1].textContent = touchText(text); el.hidden = false; JB.sayT = 4.5; }
  // the tow rope: one thin line from your car to the towed car
  const jbRopeL = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffd166 })); l.frustumCulled = false; l.visible = false; scene.add(l); return l; })();
  function jbRope(on){ jbRopeL.visible = on; }
  function jbRopeAt(c){ const a = jbRopeL.geometry.attributes.position, hx = Math.sin(game.player.h), hz = Math.cos(game.player.h), cx = Math.sin(c.h), cz = Math.cos(c.h);
    a.setXYZ(0, game.player.x - hx * 2.2, (game.player.y || 0) + 0.6, game.player.z - hz * 2.2); a.setXYZ(1, c.x + cx * 2.2, (c.y || 0) + 0.6, c.z + cz * 2.2); a.needsUpdate = true; }
  // photo job props: big silly things to take a picture of, built from a few shapes
  function jbProp(J, p){
    const g = new THREE.Group(), y = groundAt(p.x, p.z), n = J.item, L_ = c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 });
    const add = (geo, c, x, yy, z, s) => { const o = new THREE.Mesh(geo, L_(c)); o.position.set(x, yy, z); if (s) o.scale.set(s[0], s[1], s[2]); g.add(o); return o; };
    add(new THREE.CylinderGeometry(2.2, 2.6, 1, 16), 0x6a5a7a, 0, 0.5, 0);
    if (/duck/i.test(n)){ add(new THREE.SphereGeometry(2.4, 16, 12), 0xffe14a, 0, 3, 0, [1.2, 0.9, 1]); add(new THREE.SphereGeometry(1.4, 16, 12), 0xffe14a, 1.6, 5, 0); add(new THREE.ConeGeometry(0.5, 1.2, 8), 0xff7a3a, 3.1, 5, 0).rotation.z = -Math.PI / 2; }
    else if (/robot|alien|statue/i.test(n)){ const c = /alien/i.test(n) ? 0x9dff3a : /robot/i.test(n) ? 0xb0c0d8 : 0xd8c8a8; add(new THREE.BoxGeometry(2, 3, 1.4), c, 0, 2.6, 0); add(new THREE.BoxGeometry(1.4, 1.3, 1.3), c, 0, 4.8, 0); add(new THREE.BoxGeometry(0.5, 2.4, 0.5), c, -1.4, 2.8, 0).rotation.z = 0.6; add(new THREE.BoxGeometry(0.5, 2.4, 0.5), c, 1.4, 2.8, 0).rotation.z = -0.6; }
    else if (/kite|disco|rocket/i.test(n)){ const c = /disco/i.test(n) ? 0xe8e8f8 : /rocket/i.test(n) ? 0xfff3f8 : 0xff4fa3; if (/rocket/i.test(n)){ add(new THREE.CylinderGeometry(0.9, 0.9, 5, 12), c, 0, 3.5, 0); add(new THREE.ConeGeometry(0.9, 1.8, 12), 0xff2a6a, 0, 6.9, 0); } else add(/kite/i.test(n) ? new THREE.OctahedronGeometry(2.4, 0) : new THREE.SphereGeometry(2.2, 12, 8), c, 0, 4.4, 0, /kite/i.test(n) ? [1, 1.4, 0.2] : null); add(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), 0xffffff, 0, 2, 0); }
    else if (/peacock/i.test(n)){ add(new THREE.SphereGeometry(1, 12, 8), 0x2a6aff, 0, 2.4, 0, [1, 1.2, 1.4]); add(new THREE.CircleGeometry(3, 20), 0x1fa85a, 0, 3.4, -1.2).material.side = THREE.DoubleSide; add(new THREE.SphereGeometry(0.5, 10, 8), 0x2a6aff, 0, 3.8, 0.9); }
    else if (/cow|elephant/i.test(n)){ const c = /cow/i.test(n) ? 0xb07aff : 0xff8fd0; add(new THREE.SphereGeometry(2, 14, 10), c, 0, 3.4, 0, [1.4, 1, 1]); add(new THREE.SphereGeometry(1.1, 12, 10), c, 2.6, 4.2, 0); for (const [x, z] of [[-1.5, -0.9], [-1.5, 0.9], [1.5, -0.9], [1.5, 0.9]]) add(new THREE.CylinderGeometry(0.35, 0.35, 2, 8), c, x, 1.6, z); }
    else if (/teapot/i.test(n)){ add(new THREE.SphereGeometry(2.2, 16, 12), 0x5ef2ff, 0, 3, 0, [1.2, 0.9, 1.2]); add(new THREE.CylinderGeometry(0.3, 0.5, 2.4, 8), 0x5ef2ff, 2.6, 3.6, 0).rotation.z = -0.8; add(new THREE.TorusGeometry(1, 0.25, 8, 16), 0x5ef2ff, -2.6, 3.2, 0); }
    else { const c = /coconut|gold/i.test(n) ? 0xffd166 : /mango/i.test(n) ? 0xffa83a : /pumpkin/i.test(n) ? 0xff7a3a : 0xffd166; add(new THREE.SphereGeometry(2.4, 16, 12), c, 0, 3.4, 0, [1, /mango/i.test(n) ? 1.25 : 0.9, 1]); add(new THREE.CylinderGeometry(0.2, 0.2, 1, 6), 0x3a8a3a, 0, 5.8, 0); }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(12, 12, 1); gl.position.y = 3.4; g.add(gl);
    g.position.set(p.x, y, p.z); scene.add(g); return g;
  }
  // was the photo prop in the picture?
  const _jv = new THREE.Vector3();
  function jbPhotoCheck(m){
    if (!m.prop) return; const P = m.prop.position; _jv.set(P.x, P.y + 3, P.z);
    const d = camera.position.distanceTo(_jv); _jv.project(camera);
    if (_jv.z < 1 && Math.abs(_jv.x) < 0.92 && Math.abs(_jv.y) < 0.92 && d < 85 && lineClear(camera.position.x, camera.position.z, P.x, P.z)){ m.snapped = Math.max(1, d); banner('GOT IT!', `Great photo of the ${m.job.item.toLowerCase()}!`, '#9dff3a'); }
    else banner('', d >= 85 ? 'Too far away! Get closer' : `The ${m.job.item.toLowerCase()} isn't in the picture`, 'var(--pink)');
  }

  // ---------- starting, running and finishing a job ----------
  function jbStart(J){
    if (game.mission || !game.player || game.mode !== 'free') return;
    const why = jbBlock(J); if (why){ banner('', why, 'var(--pink)'); blip(220, .15, 'sawtooth'); return; }
    if (game.onFoot){ banner('', 'Get in a car first', 'var(--pink)'); return; }
    game.player.vx = game.player.vz = 0;
    game.mission = { g: { name: J.name, cd: 0 }, type: 'job', job: J, t: 0, count: 0, limit: 999, reward: J.reward, cars: [], title: `Job #${J.id} · ${J.name}`, noHeat: J.tk !== 'escape', bumps: 0, lastSp: 0, bumpCD: 0, upd: jbUpd,
      onHit: (m, c) => { if (m.job.T.hit) m.job.T.hit(m, c); } };
    setHeat(0); objMarker.visible = false; $('missionBox').hidden = false; $('mTitle').textContent = game.mission.title; $('mObj').textContent = ''; $('mTime').textContent = '';
    J.T.start(game.mission, J, jbRng(J.id * 31 + 7));
    banner(J.name.toUpperCase(), `${J.T.label} · ${J.giver.name}`, '#' + new THREE.Color(J.T.col).getHexString()); blip(660, .15, 'triangle');
    jbSay(J.giver.name, J.intro, J.giver.col);
    if (JB.mark) JB.mark.visible = false;
  }
  function jbUpd(m, dt, sp){
    const J = m.job;
    for (const c of m.cars) if (!c.dead && !c.noStep) stepRunner(c, dt);
    // a bump: your speed suddenly drops
    m.bumpCD -= dt;
    if (!game.onFoot && m.lastSp - sp > 4.5 && m.bumpCD <= 0 && m.t > 0.5){ m.bumpCD = 0.8; m.bumps++; if (J.T.bump){ const r = J.T.bump(m); if (r && r.fail) return r; } }
    m.lastSp = sp;
    const r = J.T.upd(m, dt, sp);
    if (r === true){ jbFinish(m); return ''; }
    return r;
  }
  function jbFinish(m){
    const J = m.job, st = clamp(J.T.stars ? J.T.stars(m) : jbTimeStars(m), 1, 3), S = jbSave(), prev = S.s[J.id] || 0;
    m.reward = jbR50(J.reward * (0.6 + 0.2 * st)); if (st > prev) S.s[J.id] = st; S.last = J.id; ST.jobRuns = (ST.jobRuns || 0) + 1; persist();
    m.arrowTo = null; m.target = null;
    endMission(true, jbStars(st) + (prev ? (st > prev ? ' · new best' : '') : ' · new job done'));
    const xp = Math.round(J.xp * (prev ? 0.4 : 1) * (0.7 + st * 0.1)), giver = J.giver;
    setTimeout(() => { addXP(xp, 'Job #' + J.id); if (!prev && L.phCool('tx-job', 25)) L.phText('jb_' + giver.id, jbPick(Math.random, ['Thank you! You\'re a star ⭐', 'Perfect job! I owe you a filter coffee ☕', 'Wow, so fast! Come back for more jobs!', 'Semma! The whole street is talking about you 🎉'])); }, 1800);
    const D = jbDone(); if (D.n === 50 || D.n === 100 || D.n === 200 || D.n === JB_N) setTimeout(() => banner(`${D.n} JOBS DONE!`, D.n === JB_N ? 'Every job in the city! Legend!' : 'Keep going, the city needs you', 'var(--gold)'), 4200);
  }
  function jbCleanup(m){
    if (m.cars){ for (const c of m.cars) disposeCar(c); m.cars.length = 0; }
    if (m.prop){ freeObj(m.prop); m.prop = null; }
    jbRope(false); $('jbSay').hidden = true; JB.sayT = 0;
  }
  onHook('event', (type, d) => {
    if (type === 'photo' && game.mission && game.mission.job && game.mission.job.tk === 'photo' && !game.mission.snapped) jbPhotoCheck(game.mission);
    if (type === 'escape' && game.mission && game.mission.job) game.mission.escaped = true;
    if (type === 'mission' && game.mission && (game.mission.type === 'job' || (game.mission.type === 'story' && game.mission.ch >= 8))) jbCleanup(game.mission);
  });
  onHook('start', () => { JB.nearT = 0; JB.near = []; jbRope(false); $('jbSay').hidden = true; jbCloseBoard(); });

  // ---------- the six closest jobs get a small marker; F starts one ----------
  const JBM = (() => {
    const n = 6, ringG = new THREE.RingGeometry(2.2, 2.9, 28); ringG.rotateX(-Math.PI / 2);
    const ring = new THREE.InstancedMesh(ringG, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }), n);
    const beamG = new THREE.CylinderGeometry(0.45, 0.45, 18, 8, 1, true); beamG.translate(0, 9, 0);
    const beam = new THREE.InstancedMesh(beamG, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }), n);
    for (const im of [ring, beam]){ for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(0xffffff)); im.count = 0; im.frustumCulled = false; im.userData.dynamic = true; scene.add(im); }   // colours first: setColorAt sizes its buffer by count
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const tex = new THREE.CanvasTexture(c);
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); lab.scale.set(16, 4, 1); lab.visible = false; scene.add(lab);
    return { n, ring, beam, lab, c, tex, txt: '' };
  })();
  const _jm = new THREE.Matrix4(), _jc = new THREE.Color(), _js = new THREE.Vector3();
  function jbMarkLabel(J){
    const t = `JOB #${J.id} · ${J.name.toUpperCase()}`; if (JBM.txt === t) return; JBM.txt = t;
    const g = JBM.c.getContext('2d'); g.clearRect(0, 0, 512, 128); let fs = 58; g.font = `700 ${fs}px Teko, "Arial Narrow", sans-serif`; while (g.measureText(t).width > 490 && fs > 26){ fs -= 4; g.font = `700 ${fs}px Teko, "Arial Narrow", sans-serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(26,15,46,.9)'; g.strokeText(t, 256, 66); g.fillStyle = '#' + new THREE.Color(J.T.col).getHexString(); g.fillText(t, 256, 66); JBM.tex.needsUpdate = true;
  }
  function jbNearUpdate(){
    const f = focus(); if (!f) return;
    const L_ = jobsAll(), S = jbSave().s, lv = playerLevel(), night = jbNight(), rain = jbRain(), best = [];
    for (const J of L_){
      if (lv < J.lv || (J.night && !night) || (J.rain && !rain)) continue;
      const k = Math.hypot(J.spot.x - f.x, J.spot.z - f.z) + (S[J.id] ? 1e6 : 0);
      if (best.length < JBM.n || k < best[best.length - 1].k){ best.push({ J, k }); best.sort((a, b) => a.k - b.k); if (best.length > JBM.n) best.pop(); }
    }
    JB.near = best.map(b => b.J);
  }
  function jbMarkers(dt){
    const show = game.mode === 'free' && !game.mission && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface && game.player;
    if (!show){ JBM.ring.count = JBM.beam.count = 0; JBM.lab.visible = false; return; }
    if ((JB.nearT -= dt) <= 0){ JB.nearT = 0.5; jbNearUpdate(); }
    const f = focus(), S = jbSave().s; let i = 0, cl = null, cd = 1e9;
    for (const J of JB.near){
      const sp = 1 + Math.sin(game.time * 3 + J.id) * 0.06; _jm.makeRotationY(game.time * 0.8 + J.id); _jm.scale(_js.set(sp, 1, sp)); _jm.setPosition(J.spot.x, J.y + 0.07, J.spot.z);
      JBM.ring.setMatrixAt(i, _jm); _jm.makeTranslation(J.spot.x, J.y, J.spot.z); JBM.beam.setMatrixAt(i, _jm);
      _jc.setHex(J.T.col).multiplyScalar(HDR * 0.9); if (S[J.id]) _jc.multiplyScalar(0.55); JBM.ring.setColorAt(i, _jc); JBM.beam.setColorAt(i, _jc); i++;
      const d = Math.hypot(J.spot.x - f.x, J.spot.z - f.z); if (d < cd){ cd = d; cl = J; }
    }
    JBM.ring.count = JBM.beam.count = i;
    for (const im of [JBM.ring, JBM.beam]){ im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    if (cl && cd < 160){ jbMarkLabel(cl); JBM.lab.position.set(cl.spot.x, cl.y + 18, cl.spot.z); JBM.lab.visible = true; } else JBM.lab.visible = false;
  }
  MARK_FINDERS.push((speed, f) => {
    if (game.mode !== 'free' || game.mission) return null;
    for (const J of JB.near) if (Math.hypot(f.x - J.spot.x, f.z - J.spot.z) < 11){ const st = jbSave().s[J.id] || 0;
      return { label: `Job #${J.id}: ${J.name} · ${fmtR(J.reward)}${st ? ' · ' + jbStars(st) : ''}`, go: () => jbStart(J) }; }
    return null;
  });
  onHook('frame', realDt => {
    jbMarkers(realDt);
    if (JB.sayT > 0 && (JB.sayT -= realDt) <= 0) $('jbSay').hidden = true;
  });
  // minimap and world map dots for the nearby jobs
  wrap('cMapDots', _cmd => function(dot){ _cmd(dot); if (!game.mission) for (const J of JB.near) dot(J.spot.x, J.spot.z, 6.5, '#' + new THREE.Color(J.T.col).getHexString()); });
  MAP_DRAWERS.push({ places(add){ if (game.mode !== 'free' || game.mission) return; for (const J of JB.near) add({ id: 'job' + J.id, kind: 'job', ic: 'job', col: '#' + new THREE.Color(J.T.col).getHexString(), x: J.spot.x, z: J.spot.z, name: `Job #${J.id} · ${J.name}`, lab: J.name, what: `${J.T.label} · pays ${fmtR(J.reward)}`, imp: 36, lk: 0.3 }); } });

  // ---------- routes and jumping straight into a job ----------
  function jbRoute(J){
    const go = () => { setWaypoint({ x: J.spot.x, z: J.spot.z, name: `Job #${J.id} · ${J.name}` }); JB.nearT = 0; banner('ROUTE SET', `Job #${J.id} · ${J.name}`, 'var(--cyan)'); blip(880, .1, 'triangle'); };
    if (game.mode !== 'free'){ startMode('free'); go(); return; }
    if (game.state === 'menu') resume();
    go();
  }
  function jbGoNow(J){
    const why = jbBlock(J); if (why){ banner('', why, 'var(--pink)'); return false; }
    if (game.mode !== 'free') startMode('free');
    else if (game.state === 'menu') resume();
    if (game.mission) endMission(false, '');
    if (game.onFoot){ banner('', 'Get in a car first', 'var(--pink)'); return false; }
    if (game.heat > 0) setHeat(0);
    placePlayer(J.spot.lane.x, J.spot.lane.z, J.spot.lane.h); setWaypoint(null); jbStart(J); return true;
  }

  // ---------- the Jobs board ----------
  function jbOpenBoard(){
    if (game.state !== 'menu' && game.state !== 'play') return;
    JB.from = game.state; if (game.state === 'play'){ game.state = 'jobs'; if (game.player) game.player.vx = game.player.vz = 0; for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; $('touch').hidden = true; }
    JB.open = true; JB.openT = performance.now(); jbFillFilters(); jbRender(); $('jobsBoard').hidden = false; $('jbList').scrollTop = 0;
  }
  function jbCloseBoard(){ if (!JB.open) return; JB.open = false; $('jobsBoard').hidden = true; if (game.state === 'jobs'){ game.state = 'play'; $('touch').hidden = !isTouch; } }
  function jbFillFilters(){
    const L_ = jobsAll(), F = JB.filt, opt = (v, t, s) => `<option value="${L.phEsc(v)}"${s === v ? ' selected' : ''}>${L.phEsc(t)}</option>`;
    $('jbArea').innerHTML = opt('', 'All areas', F.area) + JB.areas.filter(a => L_.some(J => J.area === a)).map(a => opt(a.name, a.name, F.area)).join('');
    $('jbType').innerHTML = opt('', 'All types', F.type) + JT_KEYS.map(k => opt(k, JT[k].ic + ' ' + JT[k].label, F.type)).join('');
    $('jbSt').innerHTML = [['', 'All jobs'], ['todo', 'Not done'], ['done', 'Done'], ['open', 'Can start now']].map(([v, t]) => opt(v, t, F.st)).join('');
    $('jbSort').innerHTML = [['num', 'By number'], ['near', 'Nearest first'], ['pay', 'Best pay']].map(([v, t]) => opt(v, t, F.sort)).join('');
  }
  function jbRender(){
    const L_ = jobsAll(), S = jbSave().s, F = JB.filt, D = jbDone(), f = (game.mode && game.player && focus()) || { x: 4.5, z: 40 }, lv = playerLevel();
    $('jbSum').textContent = `Jobs done ${D.n} / ${JB_N} · ${D.st} / ${JB_N * 3} ★ · you are level ${lv}`;
    let rows = L_.filter(J => (!F.area || J.area.name === F.area) && (!F.type || J.tk === F.type) && (!F.st || (F.st === 'done' ? S[J.id] : F.st === 'todo' ? !S[J.id] : !jbBlock(J))));
    const dist = J => Math.hypot(J.spot.x - f.x, J.spot.z - f.z);
    if (F.sort === 'near') rows.sort((a, b) => dist(a) - dist(b)); else if (F.sort === 'pay') rows.sort((a, b) => b.reward - a.reward);
    else { const ai = J => JB.areas.indexOf(J.area); rows.sort((a, b) => ai(a) - ai(b) || a.id - b.id); }   // by number, grouped by area
    let h = '', last = null;
    for (const J of rows){
      if (F.sort === 'num' && J.area !== last){ last = J.area; const n = L_.filter(q => q.area === J.area), dn = n.filter(q => S[q.id]).length; h += `<div class="jbSec">${L.phEsc(J.area.name)}<small>${dn} / ${n.length} done</small></div>`; }
      const st = S[J.id] || 0, why = jbBlock(J), col = '#' + new THREE.Color(J.T.col).getHexString();
      const tags = [J.T.label, JB_DIFF[J.d - 1], J.lv > 1 ? 'LV ' + J.lv : '', J.night ? '🌙 Night' : '', J.rain ? '🌧 Rain' : '', L.phDist(dist(J))].filter(Boolean).join(' · ');
      h += `<div class="jbRow${st ? ' done' : ''}${lv < J.lv ? ' locked' : ''}"><i style="background:${col}">${J.T.ic}</i><div><b>#${J.id} ${L.phEsc(J.name)}</b><span><em style="color:${J.giver.col}">${L.phEsc(J.giver.name)}:</em> ${L.phEsc(J.intro)}</span><small>${L.phEsc(F.sort === 'num' ? tags : J.area.name + ' · ' + tags)}</small></div>`
        + `<div class="jbPay"><strong>${fmtR(J.reward)}</strong><span class="${st ? 'got' : ''}">${jbStars(st)}</span></div>`
        + `<div class="jbBtns"><button class="btn" data-jr="${J.id}">Route</button><button class="btn primary" data-jg="${J.id}"${why ? ` disabled title="${L.phEsc(why)}"` : ''}>Go</button></div></div>`;
    }
    $('jbList').innerHTML = h || '<div class="jbEmpty">No jobs match. Try other filters!</div>';
  }
  $('jobsBoard').addEventListener('change', e => { const t = e.target; if (t.id === 'jbArea') JB.filt.area = t.value; else if (t.id === 'jbType') JB.filt.type = t.value; else if (t.id === 'jbSt') JB.filt.st = t.value; else if (t.id === 'jbSort') JB.filt.sort = t.value; else return; jbRender(); $('jbList').scrollTop = 0; });
  $('jobsBoard').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.id === 'jbClose'){ jbCloseBoard(); return; }
    const r = b.dataset.jr, g = b.dataset.jg;
    if (r){ jbCloseBoard(); $('menu').hidden = true; jbRoute(jobById(+r)); }
    else if (g){ jbCloseBoard(); $('menu').hidden = true; jbGoNow(jobById(+g)); }
    blip(1000, .04, 'triangle');
  });
  addEventListener('keydown', e => { if (!JB.open || e.repeat || performance.now() - JB.openT < 250) return; if (e.code === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); jbCloseBoard(); } }, true);
  $('jobsBtn').onclick = jbOpenBoard;

  // ---------- stats, badges, the phone ----------
  wrap('renderStats', _rs => function(){ _rs(); const D = jbDone(), el = $('statList');
    for (const [a, b] of [['Jobs done', `${D.n} / ${JB_N}`], ['Job stars', `${D.st} / ${JB_N * 3} ★`]]){ const r = document.createElement('div'); r.className = 'srow'; const x = document.createElement('span'); x.textContent = a; const y = document.createElement('b'); y.textContent = b; r.append(x, y); el.append(r); } });
  BADGES.push(['jobs25', 'Handy Helper', 'Finish 25 city jobs', () => jbDone().n >= 25], ['jobs100', 'Job Hero', 'Finish 100 city jobs', () => jbDone().n >= 100], ['jobs400', 'Job Legend', 'Finish all 400 city jobs', () => jbDone().n >= JB_N],
    ['crown', 'Crown Keeper', 'Finish Leela\'s story', () => (game.save.story || 0) >= 14]);
  for (const P of Object.values(JB_PEOPLE)) L.PH_PEOPLE['jb_' + P.id] = { name: P.name, sub: P.sub, color: P.col, ini: P.ini, yes: P.yes, no: P.no, ok: '😊' };
  const JB_ASK = ['Got a job for you! {n}. Can you come? 🙏', 'Help! I need a driver for "{n}". It pays {r}!', 'Are you free? "{n}" is waiting at my marker.', 'Quick job: {n}. You\'re the only one who can do it!'];
  function jbOffer(){
    const L_ = JB.near.filter(J => !jbSave().s[J.id]); if (!L_.length) return;
    const J = L_[Math.floor(Math.random() * Math.min(3, L_.length))];
    L.phText('jb_' + J.giver.id, jbPick(Math.random, JB_ASK).replace('{n}', J.name).replace('{r}', fmtR(J.reward)), { jobId: J.id, rep: ['On my way! 🚗', 'Busy now, later!'], ans: [J.giver.yes, J.giver.no] });
  }
  onHook('play', dt => { if (game.mode !== 'free' || game.mission || L.PH.open) return; if ((JB.offerT -= dt) <= 0){ JB.offerT = 170 + Math.random() * 120; if (Math.random() < 0.6) jbOffer(); } });
  wrap('phReply', _rp => function(id, k){ const m = L.phData().msgs.find(x => x.id === id), go = m && m.done === undefined && m.jobId && k === 0; _rp(id, k); if (go){ const J = jobById(m.jobId); if (J) jbRoute(J); } });
  // a Jobs app on the phone: the closest jobs, with a route button
  wrap('phRender', _pr => function(soft){
    if (!L.PH.open) return;
    if (L.PH.app !== 'jobs'){ _pr(soft); if (L.PH.app === 'home'){ const grid = $('phApp').querySelector('.phGrid'); if (grid && !grid.querySelector('[data-go="jobs"]')){ const D = jbDone();
      grid.insertAdjacentHTML('beforeend', `<button class="phIco" data-go="jobs"><span style="background:linear-gradient(140deg,#ffb08a,#ff4fa3)">🧰</span>Jobs${D.n ? `<em class="jbNum">${D.n}</em>` : ''}</button>`); } } return; }
    $('phTime').textContent = ($('clock').textContent.split('·')[0] || '').trim();
    if (!JB.near.length) jbNearUpdate();
    const f = focus() || { x: 0, z: 0 }, S = jbSave().s, D = jbDone(), el = $('phApp');
    let h = L.phHead('Jobs', `${D.n} / ${JB_N} done`) + `<div class="phActs"><button class="btn" data-jbb="1">📋 All 400 jobs</button></div><div class="phSec">Near you</div>`;
    for (const J of JB.near){ const on = game.waypoint && Math.abs(game.waypoint.x - J.spot.x) < 1 && Math.abs(game.waypoint.z - J.spot.z) < 1;
      h += `<button class="phRow${on ? ' on' : ''}" data-jbr="${J.id}"><div class="phAv" style="background:#${new THREE.Color(J.T.col).getHexString()}">${J.T.ic}</div><div class="tx"><b>#${J.id} ${L.phEsc(J.name)}</b><span>${L.phEsc(J.giver.name)} · ${fmtR(J.reward)}${S[J.id] ? ' · ' + jbStars(S[J.id]) : ''}</span></div><span class="d">${L.phDist(Math.hypot(J.spot.x - f.x, J.spot.z - f.z))}</span></button>`; }
    if (!JB.near.length) h += '<div class="phEmpty">No jobs nearby right now. Try at night, in the rain, or level up!</div>';
    el.innerHTML = h;
  });
  $('phApp').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.jbr){ const J = jobById(+b.dataset.jbr); if (J){ jbRoute(J); L.phRender(); } }
    else if (b.dataset.jbb){ L.phOpen(false); jbOpenBoard(); }
  });

  // ===== story part three: Lightning Leela, the Tidebreakers and Mister Moolah (chapters 9 to 14) =====
  const LEELA = '#ff9e5e', MARLIN = '#2fd6c0', MOOLAH = '#e8c547';
  // the prize: Moolah's golden hypercar
  CARS.push({ id: 'crown', name: 'Crown Comet', price: 0, secret: true, max: 104, accel: 37, grip: 11, turn: 2.6, size: [2.1, 0.43, 4.9], cabin: [1.42, 0.46, 1.75, 0.05], gtWing: true, hyper: true, tail: 'halo', diffuser: true, wide: true, vents: true, decal: 0xffd166, desc: 'Moolah\'s golden hypercar. You won it by saving Chennai\'s streets.' });
  // a place in one of the new areas (if there are any), else a city spot; it also says the area's name
  function arcSpot(minD, maxD){
    const f = focus(), S = EXTRA_SPOTS.filter(s => s && isFinite(s.x) && s.area);
    if (S.length){ const d = s => Math.hypot(s.x - f.x, s.z - f.z); let L_ = S.filter(s => d(s) >= minD && d(s) <= maxD); if (!L_.length) L_ = S.filter(s => d(s) >= minD); if (!L_.length) L_ = S;
      const s = L_[Math.floor(Math.random() * L_.length)]; return { x: s.x, z: s.z, area: s.area }; }
    const p = roadPoint(f.x, f.z, minD, maxD); return { x: p.x, z: p.z, area: null };
  }
  const ARC = { pick: null };   // the place a chapter's intro talks about, used again when the chapter starts
  const arcArea = alt => { const s = EXTRA_SPOTS.find(s => s && s.area); return s ? s.area : alt; };   // a new area's name, or the words to use when there are none
  const arcStory = () => GIVERS.find(g => g.type === 'story');
  function arcAfter(lines, after){ setTimeout(() => { if (game.state === 'play' && !game.mission && !cine.active) playCine(lines, after); else if (after) after(); }, 1600); }
  function arcNext(n){ banner('NEXT STORY', `Chapter ${n} waits at the purple marker`, LEELA); }
  STORY.push(
    { title: 'Lightning Leela', reward: 40000, col: LEELA, wait: 'Someone wants to meet you…',
      intro: [['VEX', 'New kid! Somebody special is here to see you. Be polite!', VEX, 'wide'], ['LEELA', 'Vanakkam! I am Lightning Leela. I won the Chennai Grand Prix forty years ago.', LEELA, 'close'],
        ['LEELA', 'Trouble is coming to our streets, and I need a driver. First, show me your racing lines. Six gates!', LEELA, 'orbit']],
      start(m){ m.limit = 135; m.cp = 0; const f = focus(); m.goal = roadPoint(f.x, f.z, 150, 260); setObjective(m.goal, 0xff9e5e); },
      update(m){ const d = Math.hypot(game.player.x - m.goal.x, game.player.z - m.goal.z);
        if (!game.onFoot && d < 11){ m.cp++; blip(1200 + m.cp * 100, .12, 'triangle'); if (m.cp >= 6) return true; m.goal = roadPoint(m.goal.x, m.goal.z, 150, 260); setObjective(m.goal, 0xff9e5e); }
        return `Leela's gates ${m.cp + 1} / 6 · ${Math.round(d)} m`; },
      done(){ arcAfter([['LEELA', 'Ha! Smooth lines, brave braking. You remind me of me!', LEELA, 'close'], ['LEELA', 'Now listen. A crew from the new districts is coming. Be ready.', LEELA, 'wide']], () => arcNext(10)); } },
    { title: 'The Tidebreakers', reward: 45000, col: MARLIN, wait: 'Engines rumbling…',
      get intro(){ return [['MARLIN', `We are the Tidebreakers, from ${arcArea('the other side of the river')}. And these roads are ours now.`, MARLIN, 'low'], ['YOU', 'Says who?', YOU, 'close'], ['MARLIN', 'Says my engine. Race me to the marker, city kid!', MARLIN, 'orbit']]; },
      start(m){ const f = focus(); m.goal = roadPoint(f.x, f.z, 650, 900); setObjective(m.goal, 0x2fd6c0); m.limit = 140;
        m.cars.push(spawnRunner(CARS.find(c => c.id === 'blaze') || CARS.find(c => c.id === 'kaze'), 0x2fd6c0, f.x, f.z, 'goal', { goal: m.goal, vmax: 47 })); },
      update(m){ const r = m.cars[0], dp = Math.hypot(game.player.x - m.goal.x, game.player.z - m.goal.z), dr = Math.hypot(r.x - m.goal.x, r.z - m.goal.z);
        if (!game.onFoot && dp < 12) return true; if (dr < 12) return { fail: 'Marlin got there first' };
        return `Beat Marlin to the marker · ${Math.round(dp)} m · ${dp < dr ? 'you are ahead!' : 'Marlin is ahead'}`; },
      done(){ arcAfter([['MARLIN', 'Hmph. Lucky. My boss will not be happy.', MARLIN, 'close'], ['LEELA', 'Boss? So somebody is paying the Tidebreakers. Interesting...', LEELA, 'wide']], () => arcNext(11)); } },
    { title: 'Moolah\'s Briefcase', reward: 50000, col: MOOLAH, wait: 'A shiny gold car pulls up…',
      get intro(){ return [['MOOLAH', 'Aha, the famous driver! I am Mister Mohan Moolah. Businessman. Very rich. Very nice.', MOOLAH, 'orbit'],
        ['MOOLAH', `Please drive my briefcase to ${(ARC.pick = arcSpot(500, 1800)).area || 'the far side of town'}. Very important papers. Totally normal papers. Ha ha!`, MOOLAH, 'close'], ['LEELA', 'I don\'t trust that smile. Keep your eyes open, kanna.', LEELA, 'wide']]; },
      start(m){ const f = focus(), p = ARC.pick || arcSpot(500, 1800); ARC.pick = null; m.goal = p; m.stage = 'drive'; setObjective(p, 0xe8c547); m.limit = Math.round(Math.hypot(p.x - f.x, p.z - f.z) / 15 + 45); },
      update(m){
        if (m.stage === 'drive'){ const d = Math.hypot(game.player.x - m.goal.x, game.player.z - m.goal.z);
          if (!game.onFoot && d < 12){ m.stage = 'run'; m.seen = false; objMarker.visible = false; m.limit = m.t + 170;
            playCine([['YOU', 'Wait. These are... toll tickets? For EVERY street in Chennai?', YOU, 'close'], ['MOOLAH', 'Ha ha! And now the police think you\'re the smuggler. Bye bye!', MOOLAH, 'wide']],
              () => { if (game.mission && game.mission.type === 'story' && game.mission.stage === 'run'){ setHeat(3); banner('IT\'S A TRAP!', 'Moolah told the police it was you. Lose them!', 'var(--pink)'); } }); }
          return `Deliver Moolah's briefcase · ${Math.round(d)} m`; }
        if (game.heat > 0) m.seen = true; if (m.seen && game.heat === 0) return true;
        return `Lose the police! ${game.heat} ★ · hide in a car wash or outrun them`; },
      done(){ arcAfter([['LEELA', 'Toll tickets! Moolah wants to charge money for every road in the city!', LEELA, 'close'], ['LEELA', 'He is using the Tidebreakers to scare everyone off the streets. We must stop him.', LEELA, 'wide']], () => arcNext(12)); } },
    { title: 'Leela\'s Trophies', reward: 55000, col: LEELA, wait: 'Leela looks worried…',
      get intro(){ return [['LEELA', 'Moolah\'s men stole my old racing trophies and threw them all over ' + ((ARC.pick = arcSpot(400, 1600)).area || 'town') + '!', LEELA, 'close'], ['LEELA', 'Collect all five and bring them back to me. They\'re gold, you can\'t miss them.', LEELA, 'orbit']]; },
      start(m){ const a = ARC.pick || arcSpot(400, 1600), f = focus(); ARC.pick = null; m.home = arcStory() || { x: f.x, z: f.z }; m.picks = []; m.count = 0;
        const S = EXTRA_SPOTS.filter(s => s && s.area === a.area && Math.hypot(s.x - a.x, s.z - a.z) < 320);
        for (let i = 0; i < 5; i++){ let q = null;
          for (let k = 0; k < 40 && !q; k++){ const c = S.length ? S[Math.floor(Math.random() * S.length)] : roadPoint(a.x, a.z, 40, 260); if (m.picks.every(P => Math.hypot(P.x - c.x, P.z - c.z) > 35)) q = c; }
          if (!q) q = roadPoint(a.x, a.z, 40, 300);
          const P = actPick[i]; P.on = true; P.x = q.x; P.z = q.z; P.g.position.set(q.x, groundAt(q.x, q.z), q.z); P.g.visible = true; P.m.material.color.copy(hdrCol(0xffd166)); P.gl.material.color.setHex(0xffd166); m.picks.push(P); }
        m.limit = Math.round(Math.hypot(a.x - f.x, a.z - f.z) * 2 / 15 + 200); },
      update(m){ const f = focus(); let nb = null, nd = 1e9;
        for (const P of m.picks){ if (!P.on) continue; P.m.rotation.y += 0.05; const d = Math.hypot(f.x - P.x, f.z - P.z);
          if (d < 6.5){ P.on = false; P.g.visible = false; m.count++; blip(1000 + m.count * 90, .14, 'triangle'); emitSparks(P.x, 1.6, P.z, 14); if (m.count === 5){ setObjective(m.home, 0xff9e5e); banner('ALL FIVE!', 'Bring them back to Leela', LEELA); } continue; }
          if (d < nd){ nd = d; nb = P; } }
        if (m.count < 5){ m.arrowTo = nb; return `Leela's trophies ${m.count} / 5 · nearest ${Math.round(nd)} m`; }
        m.arrowTo = null; const d = Math.hypot(game.player.x - m.home.x, game.player.z - m.home.z); if (!game.onFoot && d < 14) return true;
        return `Bring the trophies to Leela · ${Math.round(d)} m`; },
      done(){ arcAfter([['LEELA', 'My trophies! Every single one. Thank you, kanna.', LEELA, 'close'], ['LEELA', 'Now let\'s ruin Moolah\'s plan. His Tidebreakers are blocking the roads downtown.', LEELA, 'top']], () => arcNext(13)); } },
    { title: 'Tide Turns', reward: 60000, col: MARLIN, wait: 'Horns are honking downtown…',
      intro: [['MOOLAH', 'Tidebreakers! Block every road. Nobody drives without paying my toll!', MOOLAH, 'wide'], ['LEELA', 'Four of their cars, teal rings. Ram them off the road!', LEELA, 'low']],
      start(m){ const f = focus(); m.limit = 160;
        for (let k = 0; k < 4; k++){ const a = k / 4 * 6.28 + Math.random(), d = 160 + Math.random() * 90; m.cars.push(spawnRunner(CARS.find(c => c.id === 'rally') || SEDAN, [0x2fd6c0, 0x1a8a8a, 0x5ef2ff, 0x0f5f6a][k], clamp(f.x + Math.sin(a) * d, -470, 470), clamp(f.z + Math.cos(a) * d, -470, 470), 'flee', { vmax: 40, hp: 2, ring: 0x2fd6c0 })); } },
      update(m){ const left = m.cars.filter(c => !c.dead); if (!left.length) return true;
        const n = nearestCar(left); m.arrowTo = n; return `Ram the Tidebreakers (teal rings) · ${4 - left.length} / 4 wrecked · ${Math.round(Math.hypot(n.x - game.player.x, n.z - game.player.z))} m`; },
      done(){ arcAfter([['MARLIN', 'Okay, okay, stop! Moolah promised us the roads would be ours. He lied!', MARLIN, 'close'], ['MARLIN', 'He wants the toll money for himself. The Tidebreakers are with you now.', MARLIN, 'orbit'],
        ['LEELA', 'Then it\'s time. Moolah is in his golden car. Let\'s end this!', LEELA, 'wide']], () => arcNext(14)); } },
    { title: 'The Golden Gridlock', reward: 100000, col: MOOLAH, wait: 'This is it…',
      intro: [['MOOLAH', 'You ruined everything! My tolls! My money! My shiny plan!', MOOLAH, 'orbit'], ['MARLIN', 'He\'s getting away in the Crown Comet! The police are after all of us!', MARLIN, 'low'],
        ['LEELA', 'Ram his golden car seven times. Drive like lightning, kanna!', LEELA, 'close']],
      start(m){ const f = focus(); m.limit = 190; m.hits = 0; setHeat(2);
        m.cars.push(spawnRunner(CARS.find(c => c.id === 'crown') || SEDAN, 0xffd166, clamp(f.x + 60, -470, 470), f.z, 'flee', { vmax: 43, hp: 99, ring: 0xe8c547 })); },
      onHit(m, c){ m.hits++; c.vmax = 43 + m.hits * 1.5; banner(`HIT ${m.hits} / 7`, m.hits < 7 ? ['Keep going!', 'He\'s wobbling!', 'Nearly there!'][m.hits % 3] : '', MOOLAH); },
      update(m){ const v = m.cars[0], d = Math.hypot(v.x - game.player.x, v.z - game.player.z); m.arrowTo = v;
        if (m.hits >= 7) return true; if (d > 400) return { fail: 'Moolah got away' };
        return `Ram Moolah's Crown Comet · ${m.hits} / 7 hits · ${Math.round(d)} m away`; },
      done(){ setTimeout(() => {
        const prize = () => { if (!game.save.owned.includes('crown')) game.save.owned.push('crown'); addCash(400000); persist(); banner('STREETS SAVED!', 'The Crown Comet is in your garage · +₹4,00,000', MOOLAH); blip(880, .3, 'triangle'); setTimeout(() => blip(1320, .4, 'triangle'), 160); };
        if (game.state !== 'play' || game.mission || cine.active){ prize(); return; }
        playCine([['MOOLAH', 'Alright, alright! No tolls. The streets belong to everybody. Happy now?', MOOLAH, 'close'], ['MARLIN', 'The Tidebreakers will race fair from now on. Promise.', MARLIN, 'orbit'],
          ['VEX', 'Ha! The new kid saved the whole city. Again!', VEX, 'low'], ['LEELA', 'Moolah, give the champion your car. Now.', LEELA, 'close'],
          ['MOOLAH', 'My beautiful Crown Comet... take it. Drive it nicely!', MOOLAH, 'wide'], ['LEELA', 'You are a real legend now, kanna. Lightning, just like me!', LEELA, 'orbit']], prize); }, 1600); } },
  );
}
