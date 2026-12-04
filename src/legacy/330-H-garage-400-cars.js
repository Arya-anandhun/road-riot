// ---
/*@@JS_H@@*/
/* ================= group H: 400 cars in the garage ================= */
// The 16 hand-made cars stay exactly as they are. genCars() (called right after CARS is made) adds 384 more from fixed
// seeds, so every player and every friend online gets the same cars with the same ids (ids come from the names).
// Don't reorder or edit the tables in carGenData once players own these cars: that would rename them.
var CAR_GEN;   // the tables, built on first use (genCars runs long before this part of the script)
function carGenData(){
  if (CAR_GEN) return CAR_GEN;
  // ---- body types: how many, how fast (p: 0 = slow kei car, 1 = supercar), and how they lean [max, accel, grip, turn] ----
  const TYPES = {
    kei: { label: 'Kei car', n: 24, p: [0, 0.2], m: [-4, -1, -0.3, 0.35] },
    hatch: { label: 'Hatchback', n: 35, p: [0.04, 0.52], m: [0, 0, 0, 0.15] },
    sedan: { label: 'Saloon', n: 36, p: [0.08, 0.6], m: [0, 0, 0, -0.05] },
    coupe: { label: 'Coupe', n: 32, p: [0.3, 0.86], m: [0, 0, 0.2, 0] },
    muscle: { label: 'Muscle', n: 28, p: [0.35, 0.88], m: [3, 3, -0.8, -0.15] },
    supercar: { label: 'Supercar', n: 35, p: [0.68, 1.0], m: [0, 0, 0.3, 0] },
    hyper: { label: 'Hypercar', n: 22, p: [0.9, 1.12], m: [0, 0, 0, 0] },
    suv: { label: 'SUV', n: 32, p: [0.1, 0.62], m: [-4, 0, -0.2, -0.25] },
    pickup: { label: 'Pickup', n: 20, p: [0.06, 0.46], m: [-5, -1, -0.4, -0.35] },
    van: { label: 'Van', n: 16, p: [0, 0.3], m: [-6, -2, -0.5, -0.3] },
    rally: { label: 'Rally', n: 22, p: [0.36, 0.86], m: [-3, 0, 1.2, 0.1] },
    retro: { label: 'Retro', n: 22, p: [0.12, 0.62], m: [0, 0, -0.3, 0] },
    ev: { label: 'Electric', n: 26, p: [0.3, 1.05], m: [-5, 4, 0, 0] },
    limo: { label: 'Limo', n: 8, p: [0.18, 0.5], m: [-2, 0, -0.2, -0.45] },
    bike: { label: 'Bike', n: 14, p: [0.36, 1.0], m: [0, 4, -0.6, 0.4] },
    auto: { label: 'Auto', n: 6, p: [0, 0.14], m: [-6, 0, -0.3, 0.45] },
    monster: { label: 'Monster', n: 4, p: [0.18, 0.45], m: [-6, 0, -0.3, -0.4] },
    amphib: { label: 'Boat-car', n: 2, p: [0.2, 0.42], m: [-3, 0, 0, -0.1] },
  };
  // ---- invented brands (no real makers or models), the body types each one builds and its model names ----
  const B = (name, types, tag, models, suf) => ({ name, types, tag, models, suf: suf || [' Plus', ' Sport', ' Turbo', ' XL', ' Pro', ' Max'], i: 0, n: 0 });
  const BRANDS = [
    B('Thambi', ['kei', 'hatch', 'van'], 'Made in Chennai.', ['Idli', 'Vada', 'Murukku', 'Appam', 'Bonda', 'Bajji', 'Laddu', 'Halwa', 'Kesari', 'Pongal', 'Sundal', 'Paniyaram', 'Jilebi', 'Payasam', 'Uthappam', 'Kozhukattai'], [' Kutty', ' Plus', ' Turbo', ' XL']),
    B('Chotu', ['kei', 'hatch'], 'Small but mighty.', ['Pebble', 'Button', 'Bean', 'Peanut', 'Marble', 'Thimble', 'Acorn', 'Sprout', 'Pip', 'Gumdrop', 'Biscuit', 'Cupcake'], [' Pop', ' Dash', ' Plus']),
    B('Kaapi Motors', ['sedan', 'hatch', 'limo'], 'Strong like filter coffee.', ['Decoction', 'Tumbler', 'Davara', 'Froth', 'Chicory', 'Degree', 'Kadak', 'Morning', 'Brass', 'Aroma']),
    B('Kolam', ['sedan', 'retro', 'hatch'], 'From Chennai\'s oldest car works.', ['Malli', 'Thamarai', 'Mullai', 'Sevvanthi', 'Kanakambaram', 'Pulli', 'Thoranam', 'Vaasal', 'Margazhi', 'Rangoli']),
    B('Mayil Autoworks', ['coupe', 'retro'], 'Proud as a peacock.', ['Thogai', 'Neelam', 'Pachai', 'Minukku', 'Nadanam', 'Varnam', 'Oyil', 'Kalai'], [' 70', ' Super', ' GT', ' 88']),
    B('Adyar Wheels', ['suv', 'pickup'], 'Built for Chennai floods.', ['Ghat Goat', 'Hill Hopper', 'Mud Buffalo', 'Rock Hopper', 'Puddle Jumper', 'Trail Mouse', 'Flood Fighter', 'Big Banyan', 'Coconut Climber', 'Mango Mover']),
    B('Gaur Motors', ['suv', 'pickup', 'monster'], 'Strong as a bison.', ['Boulder', 'Grumble', 'Stomp', 'Hillstorm', 'Rockhorn', 'Mudhoof', 'Bramble', 'Tumbleweed']),
    B('Haulhathi', ['pickup', 'van'], 'Carries anything.', ['Trunk', 'Tusk', 'Load King', 'Crate', 'Big Ears', 'Haystack', 'Bundle', 'Lorry Junior']),
    B('Dabba Motors', ['van', 'kei'], 'A lunchbox on wheels.', ['Tiffin', 'Lunchbox', 'Big Box', 'Family Bus', 'Picnic', 'Snack Pack', 'Steel Stack', 'Rasam Bus']),
    B('Meter Down', ['auto'], 'Chennai\'s favourite three-wheeler.', ['Deluxe', 'Disco', 'Express', 'Rainbow', 'Jasmine', 'Beach Run', 'Sparkle']),
    B('Kuruvi Moto', ['bike'], 'Light as a sparrow.', ['Flit', 'Swoop', 'Chirp', 'Flick', 'Feather', 'Peck', 'Hop', 'Wingbeat']),
    B('Spokewise', ['bike'], 'Race bikes.', ['SW 250', 'SW 420', 'SW 690', 'SW 990', 'Trackstar 1000', 'Dirtstar 450']),
    B('Veloxa', ['coupe', 'supercar', 'rally'], 'From the Veloxa race team.', ['VX-3', 'VX-5', 'VX-7', 'VX-9', 'VQ-4', 'VQ-8', 'VK-2', 'VK-6', 'TQ-1', 'TQ-9', 'VY-5', 'VY-7'], [' Evo', ' Club', ' Track']),
    B('Chicane Works', ['coupe', 'rally', 'supercar'], 'Born on the race track.', ['Hairpin', 'Apex', 'Kerb', 'Slipstream', 'Pitlane', 'Grid', 'Pole', 'Chequer', 'Paddock', 'Esses']),
    B('Bullhorn', ['muscle'], 'Loud and proud.', ['Stampede', 'Rumble', 'Big Moo', 'Bellow', 'Thudd', 'Ruckus', 'Hullabaloo', 'Holler', 'Roar 8'], [' 8', ' Super', ' Wide']),
    B('Kaalai Motors', ['muscle', 'pickup'], 'Chennai muscle.', ['Komban', 'Seeru', 'Muttu', 'Thimil', 'Kural', 'Puyal', 'Idi', 'Theeppori']),
    B('Agnira', ['supercar', 'hyper'], 'Fire on wheels.', ['Jwala', 'Ushna', 'Pyra', 'Ember', 'Inferna', 'Cinder', 'Flare', 'Scorch'], [' R', ' Super', ' Evo']),
    B('Kestrova', ['supercar'], 'Sharp as a hawk.', ['Razorline', 'Skyslice', 'Hexwing', 'Featherblade', 'Windhook', 'Cloudclaw', 'Dive 9'], [' R', ' S', ' Evo']),
    B('Stellarion', ['hyper'], 'Faster than a shooting star.', ['Orionis', 'Lyrae', 'Cygnara', 'Draconis', 'Pegasi', 'Aquilae', 'Cassio', 'Hydrae'], [' Zero', ' Infinity']),
    B('Whizzbang', ['hyper', 'supercar'], 'Silly fast.', ['Kaboom', 'Kapow', 'Whoosh', 'Vroomvroom', 'Zing Zing', 'Bish Bash', 'Fizzpop', 'Rattlebang'], [' Mega', ' Ultra']),
    B('Ohmora', ['ev'], 'Silent and electric.', ['Hum', 'Hush', 'Purr', 'Whisper', 'Glide', 'Drift', 'Zing', 'Silk'], [' Plus', ' Long Range', ' Pro']),
    B('Joulestar', ['ev'], 'Powered by sunshine.', ['Fizz', 'Sizzle', 'Crackle', 'Glow', 'Beam', 'Glimmer', 'Twinkle'], [' Plus', ' Pro', ' Max']),
    B('Kilowallah', ['ev', 'kei', 'hatch'], 'Chennai\'s own electric cars.', ['Chai', 'Pip', 'Bzz', 'Charge Kutty', 'Plug', 'Socket', 'Amp', 'Watt Wonder']),
    B('Maharani Coachworks', ['limo', 'sedan'], 'Fit for royalty.', ['Durbar', 'Mahal', 'Rajmahal', 'Pearl Palace', 'Sapphire Court', 'Peacock Throne', 'Chandelier', 'Howdah'], [' Grand', ' Long', ' Signature']),
    B('Silkroute', ['sedan', 'limo', 'coupe'], 'Smooth as Kanchi silk.', ['Kanchi', 'Zari', 'Pattu', 'Brocade', 'Satin', 'Muslin', 'Chiffon', 'Loom'], [' Grand', ' Coupe', ' Signature']),
    B('Opaline', ['coupe', 'ev', 'sedan'], 'Quiet luxury.', ['Soiree', 'Nocturne', 'Serenade', 'Lullaby', 'Overture', 'Ballad', 'Minuet', 'Rhapsody'], [' Grand', ' Lumi', ' Signature']),
    B('Mudlark', ['rally', 'suv'], 'Loves the monsoon.', ['Splash', 'Puddle Pro', 'Downpour', 'Drizzle', 'Squelch', 'Gully', 'Thunderclap', 'Raindance'], [' Evo', ' Pro', ' Mud']),
    B('Banyan Motors', ['retro'], 'Classic style from the old days.', ['Teatime', 'Roundabout', 'Sunday', 'Gramophone', 'Cassette', 'Jukebox', 'Bioscope', 'Postcard', 'Telegram'], [' 57', ' 62', ' 68', ' 74']),
    B('Turbonut', ['hatch', 'coupe'], 'Tiny cars, big turbos.', ['Cashew', 'Pista', 'Almond', 'Walnut', 'Hazel', 'Pecan', 'Macadamia', 'Groundnut'], [' T', ' TT', ' Cup']),
    B('Bubblegum Motors', ['kei', 'hatch', 'ev'], 'Bright, bouncy and fun.', ['Bounce', 'Jelly', 'Sherbet', 'Lollipop', 'Marshmallow', 'Toffee', 'Candyfloss', 'Gobstopper']),
    B('Stompa', ['monster'], 'Crushes anything.', ['Crunchmaster', 'Boulder Boss', 'Mega Mash', 'Squish', 'Crumble']),
    B('Splashmobile', ['amphib'], 'Car and boat in one.', ['Duckling', 'Ferry Fun', 'Paddle', 'Ripple']),
    B('Ribbonne', ['coupe', 'ev'], 'Curvy and cool.', ['Arc', 'Curl', 'Swirl', 'Twirl', 'Bow', 'Spiral'], [' S', ' Lumi']),
    B('Nitrovia', ['supercar', 'coupe', 'muscle'], 'Nitro in the blood.', ['Blast', 'Surge', 'Burst', 'Boostline', 'Overdrive', 'Afterburn', 'Redzone'], [' N', ' NX', ' Hyper']),
  ];
  // real car names we must never print, as a last safety net
  const BAN = new Set('swift alto city civic polo golf jazz nano safari thar punch nexon spark beat bolt volt leaf comet meteor hunter classic bullet pulsar ninja duke apache activa shine ray go mustang charger viper cobra phantom ghost spectre wraith dawn sonata prelude encore cadenza canyon polaris rover kindle tejas kiran zr sambar celica supra skyline corvette camaro impala beetle mini countach diablo enzo'.split(' '));
  const LINES = {
    kei: ['Tiny, cheap and cheerful.', 'Fits through any gap in traffic.', 'Parks almost anywhere.', 'Small box, big smile.'],
    hatch: ['A handy little city car.', 'Zippy around town.', 'Easy to drive, easy to park.'], hot: ['A hot hatch with a cheeky wing.', 'Small car, big kick.', 'A pocket rocket.'],
    sedan: ['A comfy family saloon.', 'Smooth and steady on the highway.', 'Room for the whole family.'], fastSedan: ['A sports saloon with a secret punch.', 'Looks calm, goes fast.'],
    coupe: ['A sleek two-door coupe.', 'Low, sharp and quick.', 'Made for twisty roads.'],
    muscle: ['Big engine, big noise.', 'Loves a long straight road.', 'Rumbles like thunder.'],
    supercar: ['A wild supercar.', 'Sticks to the road like glue.', 'Turns heads on every street.'],
    hyper: ['One of the fastest cars in the world.', 'A rocket with wheels.', 'Mind-bendingly fast.'],
    suv: ['A tall, tough 4x4.', 'Laughs at potholes.', 'Sits up high above traffic.'],
    pickup: ['A work truck with a big open bed.', 'Pushes traffic aside.', 'Hauls anything you can lift.'],
    van: ['A roomy van for big families.', 'Lots of seats, lots of snacks.', 'Slow but very friendly.'],
    rally: ['A rally car that loves mud.', 'Jumps, slides and keeps going.', 'Built for dirt roads.'],
    retro: ['Old-school style with round lamps.', 'A classic from the old days.', 'Chrome, curves and charm.'],
    ev: ['Silent and electric.', 'Instant push, no petrol.', 'Whisper-quiet and quick.'],
    limo: ['A super-long luxury ride.', 'Fit for a film star.', 'So long it needs two parking spots.'],
    bike: ['A fast bike. Lean into corners.', 'Two wheels, all attitude.', 'Hold nitro for a wheelie.'],
    auto: ['A painted three-wheeler.', 'Beep beep! Chennai style.', 'Three wheels, lots of colour.'],
    monster: ['Giant wheels. Drive over traffic to crush it!', 'Rolls over everything.'],
    amphib: ['Drives into the sea and floats. Sail to the islands!', 'Part car, part boat.'],
  };
  const FEAT = [['bed', 'Open bed at the back.'], ['rack', 'Roof rack for picnic bags.'], ['lightBar', 'Roof lights for night drives.'], ['bull', 'Bull bar on the nose.'], ['scoop', 'A big air scoop.'], ['gtWing', 'A giant wing.'], ['wide', 'Extra-wide body.'], ['decal', 'Racing stripes.'], ['twoTone', 'Two-tone paint.'], ['rain', 'Grippy in the rain.']];
  const PAINT = [0xff4fa3, 0xff7a1a, 0xffb08a, 0x9dff3a, 0x5ef2ff, 0x8a6cff, 0xfff3f8, 0x26203a, 0xffd166, 0xc8102e, 0x1e6fff, 0x14b8a6, 0x2f9e44, 0xf4e04d, 0x7b2cbf, 0x9ca3af, 0xe63946, 0x0b3d91, 0xff9ecf, 0xb08d57, 0x00b4d8, 0xd4ff00, 0xff006e, 0x40916c, 0xffbe0b, 0xf3e9d2];
  const POSH = [0x26203a, 0xf3e9d2, 0x9ca3af, 0x0b3d91, 0x8d0801, 0x3a3f4b, 0xfff3f8, 0xb08d57];
  const BASE = [0xff4fa3, 0xff7a1a, 0xffb08a, 0x9dff3a, 0x5ef2ff, 0x8a6cff, 0xfff3f8, 0x26203a, 0xffd166, 0xc8102e];   // = COLORS (not made yet when this first runs)
  const TT = [0xfff3f8, 0x26203a, 0x111116, 0xf3e9d2, 0x9ca3af], DECALS = [0x7dff5a, 0xff4fa3, 0x5ef2ff, 0xffd166, 0xffffff, 0xc04cff], TRIMS = [0xffc21a, 0x1f8a3c, 0x5ef2ff, 0xff4fa3, 0xfff3f8, 0x8a6cff];
  const near = c => { let bi = 0, bd = 1e9; BASE.forEach((b, i) => { const d = ((b >> 16) - (c >> 16)) ** 2 + (((b >> 8) & 255) - ((c >> 8) & 255)) ** 2 + ((b & 255) - (c & 255)) ** 2; if (d < bd){ bd = d; bi = i; } }); return bi; };
  const r2 = v => Math.round(v * 100) / 100;
  // ---- one car's shape: size [w, h, l], cabin [w, h, length, offset], ride height, wheel size and extras ----
  function shape(k, r, p){
    const U = (a, b) => a + (b - a) * r(), C = q => r() < q, pick = a => a[Math.floor(r() * a.length)], o = {};
    let w = 2, h = 0.6, l = 4.4, cw = 1.7, ch = 0.55, cl = 2.1, cz = -0.3;
    switch (k){
      case 'kei': w = U(1.5, 1.62); h = U(0.76, 0.9); l = U(3.2, 3.5); cw = w - 0.1; ch = U(0.66, 0.78); cl = U(1.9, 2.1); cz = U(-0.12, 0.08); o.lift = U(0.42, 0.47); o.wheelK = U(0.82, 0.9);
        if (C(0.5)) o.twoTone = pick(TT); if (C(0.25)) o.rack = C(0.4) ? 'box' : 1; if (C(0.4)) o.headRound = true; if (C(0.3)) o.tail = 'round'; break;
      case 'hatch': w = U(1.74, 1.86); h = U(0.62, 0.7); l = U(3.7, 4.1); cw = w - 0.18; ch = U(0.58, 0.64); cl = U(1.95, 2.2); cz = U(-0.25, -0.05); o.wheelK = U(0.92, 1.0) + (p > 0.32 ? 0.05 : 0);
        if (p > 0.32){ o.spoiler = true; if (C(0.5)) o.decal = pick(DECALS); if (C(0.3)) o.quad = true; } else if (C(0.3)) o.twoTone = pick(TT);
        if (C(0.2)) o.rack = 1; if (C(0.25)) o.headRound = true; if (C(0.3)) o.tail = pick(['round', 'boomerang']); break;
      case 'sedan': w = U(1.95, 2.05); h = U(0.58, 0.66); l = U(4.3, 4.9); cw = w - 0.28; ch = U(0.52, 0.58); cl = U(2.0, 2.3); cz = U(-0.4, -0.2);
        if (p > 0.45){ if (C(0.4)) o.spoiler = true; else if (C(0.4)) o.duck = true; if (C(0.5)) o.quad = true; }
        if (C(0.15)) o.twoTone = pick(TT); if (C(0.15)) o.headRound = true; if (C(0.4)) o.tail = pick(['round', 'boomerang', 'halo']); break;
      case 'coupe': w = U(1.92, 2.02); h = U(0.5, 0.55); l = U(4.3, 4.65); cw = w - U(0.34, 0.42); ch = U(0.44, 0.5); cl = U(1.6, 1.85); cz = U(-0.6, -0.35);
        if (p > 0.65 && C(0.4)) o.gtWing = true; else if (C(0.6)) o.spoiler = true; if (C(0.4)) o.vents = true; o.tail = pick(['round', 'boomerang', 'halo', null]);
        if (C(0.4)) o.quad = true; if (C(0.15)) o.headRound = true; if (C(0.3)) o.decal = pick(DECALS); if (p > 0.6 && C(0.5)) o.diffuser = true; if (C(0.2)) o.duck = true; break;
      case 'muscle': w = U(1.98, 2.08); h = U(0.56, 0.62); l = U(4.7, 5.1); cw = w - U(0.38, 0.46); ch = U(0.46, 0.52); cl = U(1.6, 1.85); cz = U(-0.85, -0.55); o.wheelK = U(1.0, 1.08); o.mass = 1.25;
        if (C(0.7)) o.scoop = 'hood'; if (C(0.5)) o.decal = pick(DECALS); if (C(0.5)) o.centrePipes = true; else if (C(0.5)) o.quad = true; if (C(0.4)) o.duck = true; if (C(0.4)) o.tail = 'round'; if (C(0.3)) o.headRound = true; break;
      case 'supercar': w = U(2.02, 2.12); h = U(0.44, 0.5); l = U(4.45, 4.8); cw = U(1.45, 1.58); ch = U(0.42, 0.48); cl = U(1.55, 1.8); cz = U(-0.4, 0);
        if (C(0.45)) o.gtWing = true; else if (C(0.8)) o.spoiler = true; if (C(0.5)) o.wide = true; o.tail = pick(['boomerang', 'halo', 'round']);
        if (C(0.5)) o.quad = true; else if (C(0.4)) o.centrePipes = true; if (C(0.7)) o.diffuser = true; if (C(0.4)) o.duck = true; if (C(0.5)) o.vents = true; if (C(0.25)) o.decal = pick(DECALS); if (C(0.1)) o.headRound = true; break;
      case 'hyper': w = U(2.08, 2.14); h = U(0.4, 0.44); l = U(4.8, 5.0); cw = U(1.36, 1.45); ch = U(0.44, 0.5); cl = U(1.8, 1.95); cz = U(0, 0.2);
        o.hyper = true; o.diffuser = true; o.wide = true; if (C(0.8)) o.spoiler = true; o.tail = pick(['boomerang', 'halo']); if (C(0.3)) o.decal = pick(DECALS); break;
      case 'suv': w = U(2.02, 2.15); h = U(0.78, 0.9); l = U(4.4, 4.9); cw = w - U(0.16, 0.24); ch = U(0.66, 0.74); cl = U(2.4, 2.8); cz = U(-0.45, -0.2); o.lift = U(0.56, 0.66); o.wheelK = U(1.04, 1.14); o.mass = 1.5;
        if (C(0.5)) o.rack = C(0.3) ? 'box' : 1; if (C(0.4)) o.bull = true; if (C(0.2)) o.lightBar = true; if (C(0.4)) o.rain = true; if (C(0.2)) o.twoTone = pick(TT); if (C(0.2)) o.headRound = true; break;
      case 'pickup': w = U(2.1, 2.22); h = U(0.84, 0.92); l = U(4.9, 5.3); cw = w - 0.2; ch = U(0.78, 0.86); cl = U(1.6, 1.8); cz = U(0.75, 1.0); o.lift = U(0.55, 0.62); o.wheelK = U(1.04, 1.12); o.mass = 2; o.bed = true;
        if (C(0.4)) o.lightBar = true; if (C(0.5)) o.bull = true; if (C(0.3)) o.rain = true; break;
      case 'van': w = U(1.95, 2.05); h = U(1.05, 1.2); l = U(4.6, 5.2); cw = w - 0.1; ch = U(0.62, 0.74); cl = 3.4; cz = U(0.15, 0.35); o.lift = U(0.48, 0.52); o.wheelK = U(0.92, 1.0); o.mass = 1.7;
        if (C(0.4)) o.rack = 'box'; if (C(0.35)) o.twoTone = pick(TT); if (C(0.3)) o.headRound = true; break;
      case 'rally': w = U(1.92, 2.0); h = U(0.66, 0.74); l = U(3.95, 4.3); cw = w - 0.25; ch = U(0.56, 0.62); cl = U(1.9, 2.1); cz = U(-0.3, -0.1); o.lift = U(0.58, 0.64); o.wheelK = U(0.95, 1.02);
        o.spoiler = true; o.rain = true; if (C(0.5)) o.lightBar = true; if (C(0.7)) o.decal = pick(DECALS); if (C(0.25)) o.rack = 1; if (C(0.4)) o.scoop = 'roof'; break;
      case 'retro': w = U(1.85, 1.95); h = U(0.56, 0.64); l = U(4.2, 4.6); cw = w - 0.28; ch = U(0.5, 0.58); cl = U(1.7, 2.0); cz = U(-0.5, -0.2); o.wheelK = U(0.88, 0.95);
        o.headRound = true; o.tail = 'round'; if (C(0.6)) o.twoTone = pick(TT); if (C(0.2)) o.centrePipes = true; if (C(0.15)) o.decal = pick(DECALS); break;
      case 'ev': w = U(1.95, 2.05); h = U(0.48, 0.58); l = U(4.5, 4.9); cw = w - U(0.36, 0.44); ch = U(0.46, 0.52); cl = U(2.2, 2.6); cz = U(-0.1, 0.15);
        o.ev = true; o.tail = pick(['halo', 'boomerang']); if (p > 0.7 && C(0.6)) o.spoiler = true; if (p > 0.8 && C(0.5)) o.wide = true; if (p > 0.6) o.diffuser = true; if (C(0.3)) o.twoTone = 0x111116; break;
      case 'limo': w = U(2.0, 2.08); h = U(0.58, 0.64); l = U(5.8, 6.6); cw = w - 0.28; ch = U(0.52, 0.56); cl = l * U(0.5, 0.56); cz = U(-0.35, -0.1); o.mass = 1.8;
        if (C(0.3)) o.twoTone = pick(TT); if (C(0.3)) o.headRound = true; if (C(0.4)) o.tail = 'round'; break;
      case 'bike': o.bike = true; w = 0.8; h = 0.6; l = 2.2; cw = 0.5; ch = 0.4; cl = 0.6; cz = 0; break;
      case 'auto': o.auto = true; w = 1.45; h = 1.0; l = 2.7; cw = 1.3; ch = 0.8; cl = 1.4; cz = 0; o.trim = pick(TRIMS); o.trim2 = pick(TRIMS); break;
      case 'monster': o.monster = true; w = U(2.3, 2.5); h = U(0.85, 0.95); l = U(4.4, 4.8); cw = w - 0.3; ch = U(0.75, 0.85); cl = U(1.8, 2.0); cz = U(0, 0.3); o.lift = 1.55; o.mass = 3; if (C(0.5)) o.decal = pick(DECALS); if (C(0.3)) o.bull = true; break;
      case 'amphib': o.amphib = true; w = U(2.05, 2.15); h = U(0.66, 0.74); l = U(4.6, 5.0); cw = w - 0.4; ch = U(0.46, 0.54); cl = U(1.5, 1.7); cz = U(-0.7, -0.5); o.lift = 0.55; break;
    }
    // keep the glass inside the body (pickups are cab-forward on purpose)
    const Lh = l / 2; if (k !== 'pickup' && !o.bike && !o.auto) cl = Math.min(cl, 2 * (cz + Lh - 0.7), 2 * (Lh - 0.72 - cz));
    o.size = [w, h, l].map(r2); o.cabin = [cw, ch, cl, cz].map(r2); if (o.lift) o.lift = r2(o.lift); if (o.wheelK) o.wheelK = r2(o.wheelK);
    return o;
  }
  // ---- price from the class number: ₹2,000 for the slowest up to a few crore for the fastest ----
  const KN = [[100, 2000], [200, 4500], [300, 12000], [450, 35000], [600, 120000], [700, 400000], [800, 2000000], [900, 15000000], [999, 50000000]];
  const priceOf = pi => { for (let i = 1; i < KN.length; i++) if (pi <= KN[i][0]){ const [a, pa] = KN[i - 1], [b, pb] = KN[i], f = (pi - a) / (b - a); return Math.exp(Math.log(pa) + (Math.log(pb) - Math.log(pa)) * f); } return KN[KN.length - 1][1]; };
  const nice = v => { const s = v < 1e4 ? 100 : v < 1e5 ? 500 : v < 1e6 ? 1000 : v < 1e7 ? 10000 : 100000; return Math.round(v / s) * s; };
  const PREM = { limo: 1.6, hyper: 1.2, ev: 1.1, kei: 0.85, van: 0.9, auto: 0.8, monster: 1.3, amphib: 1.3, bike: 0.8 };
  const ENG = (k, p, r) => ({ kei: 'four', hatch: 'four', sedan: p > 0.4 ? 'six' : 'four', coupe: p > 0.6 ? 'racer' : 'six', muscle: 'muscle', supercar: r() < 0.5 ? 'supercar' : 'racer', hyper: 'supercar', suv: 'six', pickup: p > 0.3 ? 'muscle' : 'six',
    van: 'four', rally: r() < 0.6 ? 'boxer' : 'four', retro: ['six', 'muscle', 'boxer'][Math.floor(r() * 3)], ev: 'racer', limo: 'six', bike: 'bike', auto: 'single', monster: 'muscle', amphib: 'six' })[k];
  // one finished car: stats from p and the body type, then shape, paint, engine and price
  function make(k, p, r, id, name, brand){
    const T = TYPES[k], m = T.m, J = a => (r() - 0.5) * 2 * a;
    const st = { max: clamp(44 + 68 * p + m[0] + J(2), 38, 120), accel: clamp(14 + 26 * p + m[1] + J(1), 12, 44), grip: clamp(7.3 + 3.8 * p + m[2] + J(0.25), 6.5, 12.5), turn: clamp(2.2 + 0.4 * p + m[3] + J(0.05), 1.8, 3.0) };
    for (const key in st) st[key] = Math.round(st[key] * 100) / 100;
    const o = shape(k, r, p), pi = perfIndex(st);
    const col = (k === 'limo' ? POSH : PAINT)[Math.floor(r() * (k === 'limo' ? POSH.length : PAINT.length))];
    if (o.twoTone === col) o.twoTone = col === 0x26203a ? 0xfff3f8 : 0x26203a;
    const engine = ENG(k, p, r), turbo = ((k === 'hatch' && p > 0.32) || k === 'rally' || ((k === 'coupe' || k === 'supercar' || k === 'sedan') && r() < 0.5)) ? 1 : 0;
    const lines = LINES[k === 'hatch' && p > 0.32 ? 'hot' : k === 'sedan' && p > 0.45 ? 'fastSedan' : k], feat = FEAT.find(([f]) => o[f]);
    const desc = lines[Math.floor(r() * lines.length)] + ' ' + (feat && r() < 0.7 ? feat[1] : brand ? brand.tag : '');
    return Object.assign({ id, name: name || T.label, price: nice(priceOf(pi) * (PREM[k] || 1) * (0.9 + r() * 0.2)), max: st.max, accel: st.accel, grip: st.grip, turn: st.turn }, o,
      { paint: near(col), col, desc: desc.trim(), gen: true, type: k, brand: brand ? brand.name : '', engine, turbo });
  }
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const seedOf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const HAND = { hatch: 'hatch', auto: 'auto', sunset: 'retro', rally: 'rally', tusker: 'pickup', kaze: 'coupe', hyper: 'supercar', blaze: 'coupe', legend: 'coupe', shadow: 'supercar', aero: 'supercar', viper: 'bike', crusher: 'monster', tide: 'amphib', phantom: 'hyper', nebula: 'hyper' };
  return CAR_GEN = { TYPES, BRANDS, BAN, make, rng, seedOf, HAND, shape };
}
function genCars(){
  const t0 = performance.now(), D = carGenData(), out = [], names = new Set(), ids = new Set(CARS.map(c => c.id));
  for (const b of D.BRANDS){ b.i = 0; b.n = 0; }
  for (const k in D.TYPES){
    const T = D.TYPES[k], r = D.rng(D.seedOf('roadriot-cars-' + k)), makers = D.BRANDS.filter(b => b.types.includes(k));
    for (let i = 0; i < T.n; i++){
      const p = T.p[0] + (T.p[1] - T.p[0]) * ((i + r()) / T.n);
      // the less-used of two makers that build this kind of car
      const a = makers[Math.floor(r() * makers.length)], b2 = makers[Math.floor(r() * makers.length)], br = a.n <= b2.n ? a : b2;
      let name = '';
      for (let tries = 0; tries < 60 && !name; tries++){
        const j = br.i++, M = br.models, model = M[j % M.length] + (j < M.length ? '' : br.suf[(Math.floor(j / M.length) - 1) % br.suf.length] + (j >= M.length * (br.suf.length + 1) ? ' ' + (Math.floor(j / (M.length * (br.suf.length + 1))) + 1) : ''));
        const full = br.name + ' ' + model;
        if (names.has(full) || model.toLowerCase().split(/[^a-z]+/).some(w => D.BAN.has(w))) continue;
        name = full;
      }
      br.n++; names.add(name);
      let id = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); while (ids.has(id)) id += '_x'; ids.add(id);
      out.push(D.make(k, p, r, id, name, br));
    }
  }
  CAR_GEN_MS = performance.now() - t0;
  return out;
}
var CAR_GEN_MS = CAR_GEN_MS || 0;
// a random car spec in the same style, e.g. for more varied traffic later:
// randomCarSpec(Math.random, { types: ['hatch', 'suv'], p: [0, 0.4], id: 'rnd' }) → a spec makeCar understands (plus .col, a paint colour)
function randomCarSpec(rng, opts){
  opts = opts || {}; rng = rng || Math.random; const D = carGenData();
  const types = opts.types || ['kei', 'hatch', 'sedan', 'suv', 'pickup', 'van', 'retro', 'ev', 'coupe'], k = types[Math.floor(rng() * types.length)];
  const pr = opts.p || [0, 0.5], p = pr[0] + (pr[1] - pr[0]) * rng(), makers = D.BRANDS.filter(b => b.types.includes(k)), br = makers[Math.floor(rng() * makers.length)];
  return D.make(k, p, rng, opts.id || 'rnd_' + k, br ? br.name + ' ' + br.models[Math.floor(rng() * br.models.length)] : '', br);
}
window.randomCarSpec = randomCarSpec;
const carType = c => c.type || carGenData().HAND[c.id] || (c.bike ? 'bike' : c.auto ? 'auto' : 'sedan');
const carTypeLabel = c => (carGenData().TYPES[carType(c)] || { label: 'Car' }).label;
function carTag(c, owned){ return carTypeLabel(c) + ' · ' + (owned ? 'Yours' : fmtR(c.price)) + ' · ' + Math.round(c.max * 3.6) + ' km/h'; }
// engine sounds for the new cars: each one uses the engine its body type would have
for (const c of CARS) if (c.gen){ ENGINE_OF[c.id] = c.engine; const E = ENGINE_PROFILES[c.engine]; ENGINE_VOICE[c.id] = [E.cyl, c.turbo, E.style]; }
// saves: unknown car ids (from an older or newer game) are kept but ignored; the car you drive must exist
function hgFixSave(){
  if (!Array.isArray(game.save.owned)) game.save.owned = ['hatch'];
  if (!CARS.some(c => c.id === game.save.current)){ game.save.current = game.save.owned.find(id => CARS.some(c => c.id === id)) || 'hatch'; if (!game.save.owned.includes(game.save.current)) game.save.owned.push(game.save.current); }
}
hgFixSave();
// each new car comes in its own colour: the first time you own it, that colour becomes its paint
function hgPaint(id){ const c = CARS.find(x => x.id === id); if (c && c.col != null && game.save.owned.includes(id) && !(game.save.paint && game.save.paint[id])){ paintFor(id).col = c.col; persist(); } }
{
  wrap('rebuildShowCar', _rs => function(){ const id = game.showId || game.save.current; hgPaint(id); _rs();
    const spec = CARS.find(c => c.id === id); if (spec && spec.col != null && !game.save.owned.includes(id) && game.showCar && game.showCar.userData.bodyMat) game.showCar.userData.bodyMat.color.setHex(spec.col);
    // the showroom camera steps back for tall or long cars (vans, limos, monster trucks) so the whole car fits
    if (game.showCar){ const ud = game.showCar.userData, bx = new THREE.Box3(), tmp = new THREE.Box3(); game.showCar.updateMatrixWorld(true);
      game.showCar.traverse(o => { if (!o.isMesh || o === ud.blob || o === ud.under || (o.material && o.material.blending === THREE.AdditiveBlending)) return; for (let q = o; q; q = q.parent) if (!q.visible) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); });
      const sz = bx.getSize(new THREE.Vector3()); ud.showK = Math.min(1.7, 1 + (Math.max(1, bx.max.y / 1.6, Math.max(sz.x, sz.z) / 5.0) - 1) * 0.7); } });
  wrap('equipCurrent', _eq => function(...a){ hgFixSave(); hgPaint(game.save.current); _eq(...a); });
}

// ---------- garage for 400 cars: search, filters, sort and pages (only one page of cards is built at a time) ----------
var HG;   // var: renderGarage can be asked for before this line runs
const HG_PRICE = { cheap: [0, 50000], mid: [50000, 500000], rich: [500000, 1e7], crore: [1e7, Infinity] };
function garageCars(){
  const all = CARS.filter(c => !c.secret || game.save.owned.includes(c.id));
  if (!HG) return all.slice(0, 24);
  const q = HG.q.trim().toLowerCase(), pis = {}, pi = c => pis[c.id] || (pis[c.id] = carPI(c.id));
  const L = all.filter(c => {
    const own = game.save.owned.includes(c.id);
    if (q && !(c.name.toLowerCase().includes(q) || carTypeLabel(c).toLowerCase().includes(q) || c.id.includes(q))) return false;
    if (HG.cls && classOf(pi(c))[0] !== HG.cls) return false;
    if (HG.type && carType(c) !== HG.type) return false;
    if (HG.own === 'mine' && !own) return false;
    if (HG.own === 'new' && own) return false;
    if (HG.own === 'afford' && (own || c.price > game.cash)) return false;
    if (HG.price){ const [a, b] = HG_PRICE[HG.price]; if (c.price < a || c.price >= b) return false; }
    return true;
  });
  const S = { price: (a, b) => a.price - b.price, priceD: (a, b) => b.price - a.price, speed: (a, b) => b.max - a.max, cls: (a, b) => pi(b) - pi(a), name: (a, b) => a.name.localeCompare(b.name) }[HG.sort] || (() => 0);
  L.sort((a, b) => S(a, b) || a.price - b.price || a.name.localeCompare(b.name));
  const pages = Math.max(1, Math.ceil(L.length / HG.per));
  if (HG.jump){ HG.jump = false; const i = L.findIndex(c => c.id === (game.showId || game.save.current)); if (i >= 0) HG.page = Math.floor(i / HG.per); }
  HG.page = clamp(HG.page, 0, pages - 1); HG.total = L.length; HG.pages = pages;
  return L.slice(HG.page * HG.per, (HG.page + 1) * HG.per);
}
HG = { q: '', cls: '', type: '', own: '', price: '', sort: 'price', page: 0, per: 24, total: 0, pages: 1, jump: true };
{
  const T = carGenData().TYPES, opt = (v, t) => `<option value="${v}">${t}</option>`;
  const bar = document.createElement('div'); bar.id = 'hgBar';
  bar.innerHTML = `<input id="hgQ" type="search" placeholder="Search ${CARS.length} cars" aria-label="Search cars" autocomplete="off">
    <div class="hgCls" role="group" aria-label="Class">${['', 'D', 'C', 'B', 'A', 'S'].map(c => `<button class="pill" data-hcls="${c}">${c || 'All'}</button>`).join('')}</div>
    <select id="hgType" aria-label="Body type">${opt('', 'Every type')}${Object.keys(T).map(k => opt(k, T[k].label)).join('')}</select>
    <select id="hgOwn" aria-label="Owned">${opt('', 'All cars')}${opt('mine', 'My cars')}${opt('new', 'Not mine yet')}${opt('afford', 'I can afford')}</select>
    <select id="hgPrice" aria-label="Price">${opt('', 'Any price')}${opt('cheap', 'Under ₹50,000')}${opt('mid', '₹50,000 to 5 lakh')}${opt('rich', '5 lakh to 1 crore')}${opt('crore', 'Over 1 crore')}</select>
    <select id="hgSort" aria-label="Sort">${opt('price', 'Cheapest first')}${opt('priceD', 'Priciest first')}${opt('speed', 'Fastest first')}${opt('cls', 'Best class first')}${opt('name', 'A to Z')}</select>
    <span id="hgCount"></span>`;
  const pager = document.createElement('div'); pager.id = 'hgPager';
  pager.innerHTML = '<button class="btn" data-hpg="-1">‹ Back</button><span id="hgPage"></span><button class="btn" data-hpg="1">Next ›</button>';
  $('gCars').before(bar); $('gCars').after(pager);
  const go = () => { HG.page = 0; renderGarage(); };
  const q = $('hgQ'); q.addEventListener('input', () => { HG.q = q.value; go(); });
  for (const ev of ['keydown', 'keyup']) q.addEventListener(ev, e => { if (e.key !== 'Escape') e.stopPropagation(); });
  for (const [id, k] of [['hgType', 'type'], ['hgOwn', 'own'], ['hgPrice', 'price'], ['hgSort', 'sort']]) $(id).addEventListener('change', e => { HG[k] = e.target.value; go(); });
  bar.addEventListener('click', e => { const b = e.target.closest('[data-hcls]'); if (!b) return; e.stopPropagation(); HG.cls = b.dataset.hcls; go(); });
  pager.addEventListener('click', e => { const b = e.target.closest('[data-hpg]'); if (!b || b.disabled) return; e.stopPropagation(); HG.page += +b.dataset.hpg; renderGarage(); bar.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  wrap('renderGarage', _rg => function(){ _rg();
    bar.querySelectorAll('[data-hcls]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hcls === HG.cls));
    const a = HG.page * HG.per;
    $('hgCount').textContent = HG.total === 1 ? '1 car' : HG.total ? `${a + 1}–${Math.min(HG.total, a + HG.per)} of ${HG.total} cars` : 'No cars match. Try fewer filters.';
    $('hgPage').textContent = `Page ${HG.page + 1} of ${HG.pages}`;
    pager.querySelector('[data-hpg="-1"]').disabled = HG.page <= 0; pager.querySelector('[data-hpg="1"]').disabled = HG.page >= HG.pages - 1;
    pager.hidden = HG.pages <= 1;
  });
  // opening the garage shows the page with the car you drive
  wrap('openGarage', _og => function(...a){ hgFixSave(); HG.jump = true; _og(...a); });
}
