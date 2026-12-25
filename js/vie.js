// La vie du décor : le vent, les oiseaux, ce qui remue quand on passe, et ce qu'on peut toucher pour le plaisir.
// Rien ici ne compte pour l'histoire et rien n'est enregistré.
const Vie = (() => {
  const T = World.TREE, unit = v => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a), far = (a, x, y) => Math.hypot(a.x - x, a.y - y);
  let bits = [], shakes = new Map(), fruits = [], picked = {}, seat = null, bees = null, stride = 0, run = 0, leap = null, nextLeap = 3, day = 0;

  // ---------- Le vent : une rafale traverse le village d'ouest en est, et tout penche à son passage ----------
  let front = 1e4, calm = 4, force = 1;
  const gust = x => { const d = (front - x) / 210; return d > 0 && d < 1 ? Math.sin(d * Math.PI) * force : 0; };
  function blow(dt) {
    if (front < World.W + 260) front += 250 * dt; else if ((calm -= dt) < 0) { calm = rnd(6, 13); front = cam.x - 220; force = state.end || state.day === 1 ? 0.75 : state.day === 2 ? 0.8 + 0.5 * Story.rain(state) : 1; if (!inside && mode === 'play') Sound.play('vent', force); }
    const x = front - 90; if (!inside && x > cam.x - 40 && x < cam.x + VW + 40 && Math.random() < dt * 26) { const petal = state.end || Math.random() < 0.3; bits.push({ x: x + rnd(-40, 40), y: cam.y + rnd(0, VH), vx: rnd(90, 150), vy: rnd(-8, 16), t: 0, life: rnd(1, 1.8), col: petal ? '#f8b8d0' : leafInk()[Math.random() * leafInk().length | 0], wave: rnd(0, 6) }); }
  }
  // Un dessin penché : le pied ne bouge pas, la cime oui. Une tranche par pixel de décalage.
  function lean(g, img, x, y, ax, ay, k) {
    const X = Math.round(x - ax - cam.x), Y = Math.round(y - ay - cam.y), n = Math.round(Math.abs(k)); if (!n) return g.drawImage(img, X, Y);
    const s = Math.sign(k), row = o => o > n ? 0 : Math.round(ay * (1 - Math.sqrt(Math.max(0, (o - 0.5) / Math.abs(k))))); let top = 0;
    for (let o = n; o >= 0; o--) { const end = o ? Math.min(img.height, Math.max(top, row(o))) : img.height; if (end > top) g.drawImage(img, 0, top, img.width, end - top, X + s * o, Y + top, img.width, end - top); top = end; }
  }
  const jolt = key => { const s = shakes.get(key); return s ? s.amp * Math.sin(s.t * 34) * Math.exp(-s.t * 4.5) : 0; };
  const bend = (key, x, most) => gust(x) * most * (0.75 + 0.25 * Math.sin(clock * 9 + x)) + jolt(key);
  const shake = (key, amp) => shakes.set(key, { t: 0, amp });

  // ---------- Ce qui vole en éclats : feuilles, gouttes, poussière ----------
  const spray = (x, y, n, cols, o = {}) => { for (let i = 0; i < n; i++) bits.push({ x: x + rnd(-1, 1) * (o.wide || 6), y: y + rnd(-1, 1) * (o.tall || 3), vx: rnd(-1, 1) * (o.vx || 26), vy: rnd(-1, -0.3) * (o.vy || 40), pull: o.pull === undefined ? 110 : o.pull, t: 0, life: rnd(0.4, 0.8) * (o.life || 1), col: cols[Math.random() * cols.length | 0], size: o.size || 1, puff: o.puff }); };
  const puddle = (x, y) => { if (state.day !== 2 || state.end || !state.loop) return false; const k = unit(Math.min((state.min - 390) / 300, (1290 - state.min) / 150)); return k > 0.2 && PUDDLES.some(([a, b, r]) => Math.hypot(a - x, (b - y) * 2.2) < r * Math.sqrt(k) + 2); };

  // ---------- La soupe d'Odile : une vague dans un bol ----------
  const soup = { x: 0, y: 0, vx: 0, vy: 0, bob: 0, at: null, lost: 0, told: false }, SOUPE = ['#e08838', '#f8b858', '#c06828'], bowl = () => !!state.cur.items.bol && !state.end, brim = () => 1 + (100 - state.cur.plein) * 0.011;
  let stains = [];
  function carry(dt) {
    stains = stains.filter(s => (s.t += dt) < 14); if (!bowl()) { soup.at = null; return; } state.cur.plein ??= 100;
    if (!soup.told && mode === 'play') { soup.told = true; toast('La soupe balance ? Arrête-toi un instant.'); }
    const now = [hero.x, hero.y], was = soup.at || { p: now, v: [0, 0], dt }, d = [now[0] - was.p[0], now[1] - was.p[1]], v = Math.hypot(...d) > 14 ? [0, 0] : d.map(a => a / Math.max(was.dt, 1 / 1000)); soup.at = { p: now, v, dt };
    soup.vx -= (v[0] - was.v[0]) * 0.07; soup.vy -= (v[1] - was.v[1]) * 0.07; 
    soup.bob += ((run > 1.1 ? 0.4 : 0) - soup.bob) * Math.min(1, dt * (run > 1.1 ? 1.4 : 5)); let n = 0; for (let k = 0, m = Math.ceil(dt * 200), s = Math.min(dt, 0.05) / m; k < m; k++) { soup.vx += (-60 * soup.x - 3.4 * soup.vx) * s; soup.vy += (-60 * soup.y - 3.4 * soup.vy) * s; soup.x += soup.vx * s; soup.y += soup.vy * s; n += Math.max(0, Math.min(0.6, Math.hypot(soup.x, soup.y) + soup.bob - brim())) * 130 * s; } // à petits pas : même soupe sur un écran lent
    if (!n || mode !== 'play') return; state.cur.plein = Math.max(10, state.cur.plein - n); if ((soup.lost += n) > 1.6) { soup.lost = 0; const a = Math.sign(soup.x) * 7; spray(hero.x + a, hero.y - 15, 6, SOUPE, { vx: 30, vy: 44, wide: 5 }); stains.push({ x: hero.x + a * 1.4 + rnd(-3, 3), y: hero.y + rnd(0, 3), t: 0 }); if (stains.length > 40) stains.shift(); Sound.play('flac', 0.45); }
  }
  function drawBowl(g, x, y, dir) { // le bol dans les mains, et la vague dedans
    const X = x + (dir === 'left' ? -9 : dir === 'right' ? 9 : 0), Y = y - 15, R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(X + a), Math.round(Y + b), w, h); }, tilt = Math.max(-1.4, Math.min(1.4, soup.x + soup.y * 0.4)) * 1.8, low = (100 - state.cur.plein) / 45;
    if (dir !== 'up') { R(-7, -2, 14, 4, '#281830'); R(-6, 2, 12, 2, '#281830'); R(-4, 4, 8, 2, '#281830'); R(-6, -1, 12, 2, '#f4f0ff'); R(-5, 1, 10, 2, '#d0c8e4'); R(-3, 3, 6, 2, '#a098c0'); R(-6, 0, 2, 1, '#ffffff'); for (let i = -5; i < 5; i++) R(i, -2 + low + i / 5 * tilt, 1, 2 - Math.min(1, low), i < -2 ? SOUPE[1] : SOUPE[0]); }
    for (let i = 0; i < 3; i++) { const k = (clock * 0.7 + i / 3) % 1; g.globalAlpha = 0.75 * (1 - k); R(-4 + i * 4 + Math.sin(clock * 4 + i * 2) * 1.4, (dir === 'up' ? -14 : -5) - k * 11, 1, 3, '#ffffff'); } g.globalAlpha = 1;
  }
  function drawGauge(g) { // le même bol, en grand, pour lire la vague sans la chercher
    if (!bowl() || mode !== 'play') return; const w = 40, x = Math.round(VW - w - 6), y = inside ? 6 : 29, R = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(Math.round(a), Math.round(b), c, d); }, near = Math.hypot(soup.x, soup.y) + soup.bob, risk = near > brim() * 0.82; Art.panel(g, x, y, w, 24, 0.85);
    const cx = x + w / 2, top = y + 7, deep = 11; for (let q = 0; q < deep; q++) { const h = Math.round(15 * Math.sqrt(1 - (q / (deep + 1)) ** 2)); R(cx - h - 1, top + q, h * 2 + 2, 1, risk && clock * 8 % 1 > 0.5 ? '#f8a070' : '#f4f0ff'); R(cx - h + 1, top + q, h * 2 - 2, 1, '#3c3054'); }
    for (let i = -14; i < 14; i++) { const h = deep * Math.sqrt(1 - (i / 15) ** 2) - 1, s = Math.max(0, (100 - state.cur.plein) * 0.085 + i / 14 * Math.max(-1.5, Math.min(1.5, soup.x + soup.y * 0.5)) * 3.4 + Math.sin(clock * 9 + i * 0.5) * soup.bob * 2.4 + 0.6); if (s < h) { R(cx + i, top + s, 1, Math.ceil(h - s), SOUPE[0]); R(cx + i, top + s, 1, 1, SOUPE[1]); } }
  }

  // ---------- Les pas ----------
  function steps(dt) {
    const go = hero.moving && mode === 'play' && !inside; run = go && !state.cur.suit ? run + dt : 0; if (!go) { stride = 0; return; }
    if ((stride += dt * (run > 1 ? 1.35 : 1)) > 0.27) {
      stride = 0; const { x, y } = hero;
      if (puddle(x, y)) { spray(x, y, 9, ['#e4f4ff', '#a4c4e8', '#ffffff'], { vx: 46, vy: 62 }); Sound.play('flac', 0.7); }
      else if ((state.day === 3 || state.end) && Math.hypot((x - T.x) / 112, (y - T.y - 4) / 78) < 1) spray(x, y, 7, leafInk(), { vx: 40, vy: 58, life: 1.4, wide: 8 });
      else if (run > 1) spray(x, y + 1, 2, ['#e8d8b0', '#d8c098'], { vx: 12, vy: 12, pull: -8, puff: 1, life: 0.8 });
    }
    for (const [i, b] of World.BUSHES.entries()) brush(hero, 'b' + i, b, true);
  }
  function brush(p, key, b, loud) { if (Math.abs(p.x - b.x) > 17 || Math.abs(p.y - b.y + 3) > 11) return; const s = shakes.get(key); if (s && s.t < 0.6) return; shake(key, 2.4); spray(b.x, b.y - 10, 4, ['#58b830', '#2c8c24', '#b4f070'], { wide: 9, tall: 5, life: 1.2 }); if (loud) Sound.play('frou', 0.6); }
  const pace = () => 1 + (bowl() ? 0.2 : 0.4) * unit((run - 0.9) / 0.5); // après une seconde de marche, on trotte

  // ---------- Les moineaux picorent, puis s'envolent quand on approche. Les corbeaux préfèrent le blé. ----------
  const PERCH = [[548, 492], [330, 330], [600, 664], [908, 392], [250, 520], [760, 520], [440, 640], [1060, 420], [560, 300], [150, 390]], FLOCKS = [0, 1, 2].map(i => ({ kind: i, crow: i === 2, birds: [], away: 0, at: null }));
  const BIRD = {
    rest: ['..bbb.....', '.bkbbb....', 'obbbbbbb..', '.wwbbBBBb.', '..wwwBBbbb', '...www....', '...l.l....'], peck: ['..........', '...bbbbbb.', '..bbBBBbbb', '.bbbBBbb..', 'bkbwww....', 'obb.ww....', '....l.l...'],
    up: ['B......B..', 'BB....BB..', '.BBbbBBb..', '.bkbbbbbb.', 'obbwwbb.bb', '...ww.....', '..........'], down: ['..........', '..bbbbb...', '.bkbbbbb..', 'obBBBBwbbb', '..BBBBw...', '..BBB.....', '..B.......'],
  }, KIND = [{ b: '#f4f0ff', B: '#c0bce0', w: '#ffffff', k: '#38204c', o: '#f0a088', l: '#e07868' }, { b: '#b8784c', B: '#6c4030', w: '#fff0d0', k: '#201018', o: '#f8b040', l: '#80502c' }, { b: '#403c60', B: '#242038', w: '#5c5880', k: '#f8f0d0', o: '#a0a0b8', l: '#181428' }], pics = {}; // colombes, moineaux, corbeaux
  const pic = (pose, kind) => pics[pose + kind] ||= (() => {
    const [c, g] = Art.mk(12, 9), dots = []; BIRD[pose].forEach((row, y) => [...row].forEach((ch, x) => { if (KIND[kind][ch]) dots.push([x + 1, y + 1, KIND[kind][ch]]); }));
    g.fillStyle = '#28183c'; for (const [x, y] of dots) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } for (const [x, y, col] of dots) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } return c;
  })();
  const awake = () => state.end || (state.min > 6.5 * 60 && state.min < 19.5 * 60 && Story.rain(state) < 0.6 && !(state.day === 3 && state.min > 15 * 60)); // la brume les a fait taire
  function settle(f) {
    const spots = (f.crow ? [[World.FIELD.x + 30, World.FIELD.y + 84], [World.FIELD.x + 60, World.FIELD.y + 80]] : PERCH).filter(([x, y]) => far(hero, x, y) > 90 && FLOCKS.every(o => o === f || !o.at || Math.hypot(o.at[0] - x, o.at[1] - y) > 60)); if (!spots.length) return;
    f.at = spots[Math.random() * spots.length | 0]; f.gone = 0; f.birds = Array.from({ length: f.crow ? 3 : 5 }, (_, i) => { let x, y, n = 0; do { x = f.at[0] + rnd(-24, 24); y = f.at[1] + rnd(-12, 12); } while (n++ < 12 && outdoors(x, y)); return { x, y, h: 90 + i * 14, dx: rnd(-90, 90), rest: rnd(0, 2), face: Math.random() < 0.5 ? 1 : -1, peck: 0 }; });
  }
  function flock(f, dt) {
    if (!f.at) { if ((f.away -= dt) < 0) { f.away = rnd(1, 3); if (awake()) settle(f); } return; }
    if (!f.gone && (!awake() || (!inside && f.birds.some(b => b.h < 4 && far(hero, b.x, b.y) < (run > 1 ? 58 : hero.moving ? 40 : 20))))) { f.gone = 0.01; if (awake() && far(hero, ...f.at) < 160) Sound.play(f.crow ? 'croa' : 'piaf'); f.birds.forEach((b, i) => { b.wait = i * 0.07; b.vx = (b.x < hero.x ? -1 : 1) * rnd(70, 120); }); }
    if (f.gone) { f.gone += dt; for (const b of f.birds) if (f.gone > b.wait) { b.x += b.vx * dt; b.h += rnd(60, 90) * dt; b.face = b.vx > 0 ? -1 : 1; } if (f.gone > 3.4) { f.at = null; f.birds = []; f.away = rnd(5, 12); } return; }
    for (const b of f.birds) { if (b.h > 0) { b.h = Math.max(0, b.h - 62 * dt); continue; } if ((b.rest -= dt) < 0) { b.rest = rnd(0.3, 1.7); if (Math.random() < 0.6) b.peck = 0.35; else { const x = b.x + rnd(-7, 7), y = b.y + rnd(-3, 3); if (!outdoors(x, y)) { b.face = x < b.x ? 1 : -1; b.x = x; b.y = y; b.hop = 0.18; } } } b.peck = Math.max(0, b.peck - dt); b.hop = Math.max(0, (b.hop || 0) - dt); }
  }
  function drawBird(g, b, kind) {
    const x = Math.round(b.x - cam.x), y = Math.round(b.y - b.h - (b.hop ? 2 : 0) - cam.y), img = pic(b.h > 1 ? (Math.floor(clock * 14 + b.dx) % 2 ? 'up' : 'down') : b.peck ? 'peck' : 'rest', kind); if (b.h < 60) Art.ell(g, x, Math.round(b.y - cam.y), 4, 1.4, 'rgba(18,12,22,.45)');
    g.save(); g.translate(x, y); g.scale(b.face, 1); g.drawImage(img, -(img.width >> 1), -img.height); g.restore();
  }

  // ---------- Le ballon des enfants : on le pousse en marchant, et eux le renvoient ----------
  const HOME = [566, 498], ball = { x: HOME[0], y: HOME[1], vx: 0, vy: 0, h: 0, vh: 0, spin: 0, wet: 0 }, KIDS = ['lison', 'nestor', 'mathis'], out = () => !state.loop || state.day === 3 && !state.end ? false : Story.rain(state) < 0.6;
  function kick(from, power, up) { const a = Math.atan2(ball.y - from.y, ball.x - from.x); Object.assign(ball, { vx: Math.cos(a) * power, vy: Math.sin(a) * power * 0.8, vh: up }); Sound.play('ballon'); }
  function roll(dt) {
    if (!out()) { [ball.x, ball.y] = HOME; ball.vx = ball.vy = ball.h = 0; return; }
    if (ball.wet) { ball.wet += dt; if (ball.wet > 4) { [ball.x, ball.y] = HOME; ball.wet = 0; } return; }
    const v = Math.hypot(ball.vx, ball.vy); if (hero.moving && !inside && mode === 'play' && ball.h < 10 && far(hero, ball.x, ball.y) < 10) { const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[hero.dir]; kick({ x: hero.x - dx * 14, y: hero.y - dy * 14 }, run > 1 ? 190 : 130, 46); }
    if (v > 6) for (const id of KIDS) { const a = actors[id]; if (a && a.visible && !a.path && far(a, ball.x, ball.y) < 17 && clock - (a.kicked || 0) > 1.2 && mode === 'play' && !state.cur.suit) { a.kicked = clock; a.dir = facing(hero.x - a.x, hero.y - a.y); a.act = { what: 'saut', t: clock }; Object.assign(ball, { x: a.x + Math.sign(hero.x - a.x) * 6, y: a.y + 2 }); kick({ x: ball.x * 2 - hero.x, y: ball.y * 2 - hero.y }, 150, 70); } }
    ball.vh -= 190 * dt; ball.h += ball.vh * dt; if (ball.h < 0) { ball.h = 0; ball.vh = ball.vh < -24 ? -ball.vh * 0.5 : 0; }
    if (v < 2) return; const slow = Math.exp(-dt * (ball.h ? 0.5 : 1.5)); ball.vx *= slow; ball.vy *= slow; ball.spin += v * dt * 0.12;
    const x = ball.x + ball.vx * dt, y = ball.y + ball.vy * dt; if (World.lakeDist(x, y) < -3 && !World.onPier(x, y)) { ball.wet = 0.01; ball.x = x; ball.y = y; ball.vx = ball.vy = 0; Sound.play('plouf', 0.6); return; }
    if (outdoors(x, ball.y)) ball.vx *= -0.6; else ball.x = x; if (outdoors(ball.x, y)) ball.vy *= -0.6; else ball.y = y;
  }
  function drawBall(g) {
    const x = Math.round(ball.x - cam.x), y = Math.round(ball.y - cam.y), Y = y - 4 - Math.round(ball.h) + (ball.wet ? 2 + Math.round(Math.sin(clock * 4)) : 0), a = ball.spin;
    if (ball.wet) { g.fillStyle = '#90dcf8'; g.fillRect(x - 6, y, 12, 1); } else Art.ell(g, x, y, 4, 1.6, 'rgba(18,12,22,.5)');
    Art.ell(g, x, Y, 5, 5, '#401828'); Art.ell(g, x, Y, 4, 4, '#e84848'); Art.ell(g, x + Math.cos(a) * 1.8, Y + Math.sin(a) * 1.8, 1.7, 1.7, '#fff4e0'); Art.ell(g, x - Math.cos(a) * 2, Y - Math.sin(a) * 2, 1.3, 1.3, '#f8c848'); g.fillStyle = '#ffd0c0'; g.fillRect(x - 2, Y - 3, 1, 1);
  }

  // ---------- Pommes, puits, ruches, banc ----------
  const APPLES = World.TREES.map((t, i) => ({ ...t, i })).filter(t => t.v === 2 || t.v === 4), WELL = World.PROPS.find(p => p.kind === 'well'), HIVES = World.PROPS.filter(p => p.kind === 'ruche'), BENCHES = World.PROPS.filter(p => p.kind === 'bench');
  function drop(t) {
    shake('t' + t.i, 3.4); Sound.play('frou'); const cherry = t.v === 4;
    spray(t.x, t.y - 44, cherry ? 30 : 12, cherry ? ['#f8b8d0', '#ffd8e4', '#e890b4'] : ['#58b830', '#8cdc44', '#2c8c24'], { wide: 20, tall: 12, vx: 18, vy: 14, pull: 34, life: cherry ? 2.6 : 1.8 });
    if (cherry) return; const n = picked[t.i] || 0; if (n >= 3) return; picked[t.i] = n + 1;
    for (let k = 0; k < 2; k++) fruits.push({ x: t.x + (k ? 1 : -1) * rnd(8, 20), y: t.y + rnd(4, 12), h: 40 + k * 8, vh: 0, vx: rnd(-14, 14), t: 0 });
  }
  function fall(dt) {
    for (const f of fruits) {
      f.t += dt; if (f.h > 0 || f.vh > 0) { f.vh -= 260 * dt; f.h += f.vh * dt; if (f.h <= 0) { f.h = 0; f.vh = f.vh < -40 ? -f.vh * 0.36 : 0; Sound.play('toc', 0.35); } if (!outdoors(f.x + f.vx * dt, f.y)) f.x += f.vx * dt; continue; }
      for (const b of beasts) if (b.kind === 'hen' && !f.eaten) { const d = far(b, f.x, f.y); if (d < 9) { f.eaten = 1; Sound.play('cot', 0.5); } else if (d < 170 && f.t > 1.2 && far(hero, b.x, b.y) > 24) b.goal = [f.x, f.y]; } // la nouvelle fait vite le tour des poules
      if (!f.eaten && mode === 'play' && !inside && f.t > 0.7 && far(hero, f.x, f.y) < 9) { f.eaten = 1; hero.act = { what: 'coeur', t: clock }; Sound.play('croc'); spray(hero.x, hero.y - 16, 4, ['#fff4d0', '#f05068'], { vx: 16, vy: 24 }); }
    }
    fruits = fruits.filter(f => !f.eaten && f.t < 60);
  }
  function draw_water() { shake('puits', 1.6); Sound.play('plouf', 0.6); spray(WELL.x, WELL.y - 16, 26, ['#e4f4ff', '#80c8f0', '#ffffff'], { vx: 26, vy: 74, wide: 7 }); hero.act = { what: 'coeur', t: clock }; }
  function buzz(h) { shake('r' + HIVES.indexOf(h), 1.6); bees = { x: h.x, y: h.y - 14, t: 0, hx: h.x, hy: h.y - 14 }; hero.act = { what: '!', t: clock }; Sound.play('abeilles'); }
  function chase(dt) {
    if (!bees) return; bees.t += dt; const home = bees.t > 4.5 || inside || Math.hypot(hero.x - bees.hx, hero.y - bees.hy) > 130, [tx, ty] = home ? [bees.hx, bees.hy] : [hero.x, hero.y - 24], d = Math.hypot(tx - bees.x, ty - bees.y), v = 74 * dt; if (home && d < 5) { bees = null; return; }
    bees.x += (tx - bees.x) / Math.max(1, d) * Math.min(d, v); bees.y += (ty - bees.y) / Math.max(1, d) * Math.min(d, v);
  }
  const busy = b => IDS.some(id => { const a = actors[id]; return a && a.visible && far(a, b.x, b.y + 6) < 24; });
  function sit(b) { seat = { b, from: [hero.x, hero.y] }; hero.x = b.x; hero.y = b.y + 1; hero.dir = 'down'; hero.sit = 1; hero.moving = false; Sound.play('toc', 0.5); if (!state.end && state.loop) toast('Le temps file. Bouge pour te lever.'); }
  function stand() { if (!seat) return; hero.sit = 0; [hero.x, hero.y] = seat.from; seat = null; }

  // ---------- Les pots de terre : on les soulève, on les pose, on les lance. Chaque matin, ils sont de retour à leur place. ----------
  const POTS = World.PROPS.filter(p => p.kind === 'pot'), WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }; let load = null, shot = null, ruins = [], moths = [], broken = 0; for (const p of POTS) p.home = [p.x, p.y];
  const back = p => { [p.x, p.y] = p.home; p.due = p.gone = +(!inside && Math.abs(p.x - hero.x) < p.hw + 7 && hero.y > p.y - p.d - 3 && hero.y < p.y + 7); }, // on ne le repose pas sur les pieds de quelqu'un : il attend que la place soit libre
    restore = () => { POTS.forEach(back); load = shot = null; ruins = []; moths = []; };
  const ahead = (dir, d) => [hero.x + WAY[dir][0] * d, hero.y + WAY[dir][1] * d];
  const someone = () => IDS.some(id => { const a = actors[id]; if (!a || !a.visible) return false; const [ux, uy] = WAY[hero.dir], dx = a.x - hero.x, dy = a.y - hero.y, on = dx * ux + dy * uy; return on > -10 && on < 124 && Math.abs(dx * uy - dy * ux) < 26; }); // on ne lance rien vers quelqu'un, jamais
  const around = (x, y) => Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).every(a => !outdoors(x + Math.cos(a) * 18, y + Math.sin(a) * 16)); // on doit pouvoir en faire le tour : un pot ne ferme jamais un passage
  const spare = ([x, y]) => [-6, 0, 6].every(o => !outdoors(x + o, y)) && around(x, y) && World.lakeDist(x, y) > 6 && World.HOUSES.every(h => Math.hypot(h.x - x, h.y + 8 - y) > 24) && IDS.every(id => !actors[id].visible || far(actors[id], x, y) > 13);
  const room = () => [hero.dir, 'down', 'left', 'right', 'up'].map(d => ahead(d, 16)).find(spare);
  function lift(p) { load = p; p.gone = 1; p.due = 0; Sound.play('toc', 0.7); Sound.note('harp', 67, 0, 0.4, 0.5); }
  const aim = () => ({ x: hero.x, y: hero.y - 58, label: someone() ? 'Poser' : 'Lancer', vie: heave });
  function heave() {
    if (someone()) { const at = room(); if (at) { [load.x, load.y] = at; load.gone = 0; } else { back(load); spray(hero.x, hero.y - 40, 8, ['rgba(240,226,200,.7)'], { vx: 16, vy: 14, pull: -4, puff: 1 }); } load = null; Sound.play('toc', 0.8); return; }
    const [ux, uy] = WAY[hero.dir]; shot = { p: load, x: hero.x, y: hero.y + (uy < 0 ? -1 : 1), h: 36, vx: ux * 122, vy: uy * 104, vh: 46, t: 0 }; load = null; Sound.play('frou', 0.5);
  }
  const wallAt = (x, y) => World.HOUSES.some(h => Math.abs(x - h.x) < h.w / 2 && y < h.y + 1 && y > h.y - 34);
  function soar(dt) {
    for (const p of POTS) if (p.due) back(p);
    if (load && (inside || state.cur.suit || !['play', 'clock', 'notebook'].includes(mode))) { back(load); load = null; }
    for (const m of moths) { m.t += dt; m.x += m.vx * dt + Math.sin(m.t * 6 + m.vx) * 0.6; m.y += m.vy * dt + Math.cos(m.t * 8) * 0.5; } moths = moths.filter(m => m.t < 5);
    if (!shot) return; shot.t += dt; shot.vh -= 260 * dt; shot.h += shot.vh * dt; const x = shot.x + shot.vx * dt, y = shot.y + shot.vy * dt; if (wallAt(x, y) || shot.h < 14 && outdoors(x, y)) return smash(shot.x, shot.y, Math.max(0, shot.h)); shot.x = x; shot.y = y; if (shot.h <= 0) smash(x, y, 0);
  }
  function smash(x, y, h) {
    shot = null; if (World.lakeDist(x, y) < -3 && !World.onPier(x, y)) { waves.push({ x, y, t: 0 }); spray(x, y, 30, ['#e4f4ff', '#80c8f0', '#ffffff'], { vx: 40, vy: 96, wide: 8 }); return Sound.play('plouf', 0.7); }
    Sound.play('casse'); ruins.push([x, y]); spray(x, y - 6 - h, 22, ['#dc7c50', '#a84c40', '#fcc090', '#7c3830'], { vx: 72, vy: 92, wide: 5, pull: 240, life: 1.3 }); spray(x, y - 3, 5, ['rgba(240,226,200,.7)'], { vx: 16, vy: 10, pull: -6, puff: 1 });
    const what = broken++ % 3; if (what === 0) spray(x, y - 10, 20, ['#f8b8d0', '#ffd8e4', '#fff0a8'], { vx: 34, vy: 70, pull: 40, life: 2.4 }); else if (what === 1) { moths.push(...[-1, 0, 1].map(i => ({ x: x + i * 5, y: y - 8, vx: i * 16 + 4, vy: -20 - Math.abs(i) * 4, t: 0, col: ['#80c8ff', '#ffe070', '#f8a0c8'][i + 1] }))); [83, 88, 91].forEach((n, i) => Sound.note('harp', n, 0.12 + i * 0.09, 0.5, 0.4)); } else { hogs.push({ x, y: y + 2, t: 1, dir: x > hero.x ? 1 : -1, frog: 1 }); setTimeout(() => Sound.play('croa'), 260); }
    startle(x, y, 96, id => id === 'mathis' ? 'tremble' : id === 'gaspard' ? '...' : '!'); // une lampe, un soir : ces deux-là n'entendent pas la même chose que les autres
  }
  const startle = (x, y, r, how) => { for (const b of beasts) if (b.kind === 'hen' && far(b, x, y) < r) b.goal = [b.x + (b.x - x), b.y + (b.y - y)]; for (const id of IDS) { const a = actors[id]; if (a && a.visible && !a.path && far(a, x, y) < r) { a.act = { what: how(id), t: clock }; a.dir = facing(x - a.x, y - a.y); } } };
  const drawPot = (g, x, y) => { const s = Art.props.pot; g.drawImage(s.frames[0], Math.round(x - s.ax), Math.round(y - s.ay)); }, drawLoad = (g, x, y) => drawPot(g, x, y - 34);

  // ---------- Un drap qui sèche, deux trous : un fantôme ----------
  let ghost = null; const SHEETS = World.PROPS.filter(p => p.kind === 'linge');
  function haunt(p) { ghost = { t: 0, p, seen: new Map() }; p.bare = 1; Sound.play('frou'); [57, 60, 63, 66].forEach((n, i) => Sound.note('flute', n, i * 0.13, 0.4, 0.5)); }
  function unveil() { ghost.p.bare = 0; ghost = null; Sound.play('frou'); spray(hero.x, hero.y - 20, 14, ['#ffffff', '#d8d0e8'], { vx: 40, vy: 40, pull: 30, wide: 9, tall: 10, life: 1.6 }); }
  function spook(dt) {
    if (!ghost) return; ghost.t += dt; if (ghost.t > 14 || inside || state.cur.suit || !['play', 'clock', 'notebook'].includes(mode)) return unveil();
    for (const b of beasts) if (b.kind === 'hen' && far(b, hero.x, hero.y) < 44) b.goal = [b.x + (b.x - hero.x) * 1.5, b.y + (b.y - hero.y) * 1.5];
    for (const id of IDS) { const a = actors[id], t = ghost.seen.get(id); if (!a || !a.visible || a.path) continue; if (t === undefined && far(a, hero.x, hero.y) < 52) { ghost.seen.set(id, ghost.t); a.dir = facing(hero.x - a.x, hero.y - a.y); a.act = { what: KIDS.includes(id) ? 'saut' : '!', t: clock }; Sound.play('blip'); } else if (t >= 0 && ghost.t - t > 1.5) { ghost.seen.set(id, -1); a.act = { what: 'note', t: clock }; } } // la peur, puis le rire
  }
  function drawGhost(g, x, y, dir, step) {
    const s = sprites.hero[dir][step], sway = Math.sin(clock * 6) * (step === 8 ? 0.4 : 1.5), side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0; g.drawImage(s, 0, Art.CH - 8, Art.CW, 8, x - Art.CW / 2, y - 6, Art.CW, 8);
    const half = r => r < 11 ? Math.sqrt(1 - ((11 - r) / 11) ** 2) * 9 : 9 + (r - 11) * 0.12; for (const edge of [1, 0]) for (let r = edge ? -1 : 0; r < 36 + edge; r++) for (let q = -14; q <= 14; q++) { const w = half(Math.max(0.6, r)) + edge, c = q - sway * (r / 36) ** 2, hem = 34 + Math.sin(q * 0.9 + clock * (step === 8 ? 1.5 : 7)) * 1.6 + edge; if (Math.abs(c) > w || r > hem) continue; g.fillStyle = edge ? '#38305c' : c > w - 3 ? '#b0a8d0' : r > 12 && Math.abs(Math.sin(q * 0.75 + r * 0.03)) < 0.24 ? '#ccc4e0' : c < -w + 3 || r < 3 ? '#ffffff' : '#f0ecf8'; g.fillRect(x + q, y - 39 + r, 1, 1); }
    if (dir !== 'up') for (const e of [-1, 1]) { const X = x + side * 4 + e * (side ? 3 : 4) - 1; g.fillStyle = '#281c44'; g.fillRect(X, y - 29, 3, 5); g.fillRect(X - (side ? 0 : 0), y - 28, 3, 3); g.fillStyle = '#f8c8a8'; if ((clock * 0.9) % 3.4 > 0.14) { g.fillStyle = '#80d0c8'; g.fillRect(X + 1, y - 27, 1, 2); } }
  }

  // ---------- Le reste de la rue : chaque chose rend le bruit qu'elle a dans le ventre ----------
  let ring = 0, rung = -9; const key = p => 'q' + World.PROPS.indexOf(p), nudge = p => TOYS[p.kind] ? Math.round(jolt(key(p))) : 0, more = (p, n) => { const k = key(p), had = picked[k] || 0; if (had >= n) return false; picked[k] = had + 1; return true; };
  const pop = (p, col) => fruits.push({ x: p.x + (Math.random() < 0.5 ? -1 : 1) * rnd(10, 16), y: p.y + 9, h: 16, vh: 96, vx: rnd(-10, 10), t: 0, col }), drum = (n, v = 0.7) => { Sound.play('toc', 0.9); Sound.note('harp', n, 0, 0.5, v); };
  const TOYS = {
    pot: ['Soulever', lift, 6], linge: ['Se cacher', haunt, 0],
    anvil: ['Frapper', p => { ring = clock - rung < 1.5 ? ring + 1 : 0; rung = clock; const last = ring % 5 === 4; spray(p.x, p.y - 13, last ? 34 : 11, ['#fff8d0', '#ffd060', '#ff9838'], { vx: last ? 90 : 60, vy: last ? 110 : 66, wide: 5 }); Sound.play('clank', 0.3); Sound.note('musicbox', [72, 76, 79, 84, 88][ring % 5], 0, 0.7, 0.6); if (last) hero.act = { what: 'note', t: clock }; }, 3],
    meule: ['Tourner', p => { [0, 130, 260, 390].forEach(d => setTimeout(() => { if (inside) return; spray(p.x + 4, p.y - 10, 9, ['#fff8d0', '#ffd060', '#ff9838'], { vx: 70, vy: 40, wide: 2 }); Sound.play('crepite'); }, d)); }, 2],
    barrel: ['Toquer', () => drum(43), 2], tonneaux: ['Toquer', () => { drum(41); Sound.note('harp', 48, 0.16, 0.5, 0.6); }, 2], citrouille: ['Toquer', () => drum(50, 0.6), 2],
    tonneau: ['Éclabousser', p => { Sound.play('flac'); spray(p.x, p.y - 18, 22, ['#e4f4ff', '#80c8f0', '#ffffff'], { vx: 34, vy: 70, wide: 6 }); if (state.day === 2 && more(p, 1)) { hogs.push({ x: p.x, y: p.y + 6, t: 1, dir: 1, frog: 1 }); Sound.play('croa'); } }, 1], seau: ['Éclabousser', p => { Sound.play('flac'); spray(p.x, p.y - 8, 16, ['#e4f4ff', '#80c8f0', '#ffffff'], { vx: 30, vy: 60, wide: 4 }); }, 2],
    crate: ['Fouiller', p => { Sound.play('frou'); if (more(p, 3)) pop(p); else spray(p.x, p.y - 14, 5, ['rgba(240,226,200,.7)'], { vx: 14, vy: 16, pull: 0, puff: 1 }); }, 2], oranger: ['Secouer', p => { Sound.play('frou'); spray(p.x, p.y - 26, 9, ['#58b830', '#8cdc44', '#ffffff'], { vx: 24, vy: 24, wide: 8, life: 1.4 }); if (more(p, 2)) pop(p, '#f89028'); }, 2.6],
    sacs: ['Tapoter', p => { Sound.play('toc', 0.6); spray(p.x, p.y - 12, 16, ['rgba(255,250,240,.8)'], { vx: 26, vy: 22, pull: -4, wide: 9, puff: 1, life: 1.4 }); setTimeout(() => { hero.act = { what: 'saut', t: clock }; Sound.play('piaf'); }, 480); }, 1.5], // atchoum
    hay: ['Sauter', p => { hero.act = { what: 'saut', t: clock - 0.6 }; Sound.play('frou'); spray(p.x, p.y - 12, 46, ['#f8d060', '#e0a838', '#fff0a0', '#c08030'], { vx: 66, vy: 96, wide: 11, tall: 7, pull: 120, life: 1.8 }); if (more(p, 1)) Sound.play('cot'); }, 3],
    corbeille: ['Fouiller', p => { Sound.play('frou', 0.8); for (let i = 0; i < 6; i++) bits.push({ x: p.x + rnd(-6, 6), y: p.y - 10, vx: rnd(-26, 26), vy: rnd(-76, -44), pull: 110, t: 0, life: rnd(1, 1.5), col: ['#f8a0b0', '#80b8f0', '#fff8f0'][i % 3], wave: rnd(1, 6) }); }, 2],
    arrosoir: ['Arroser', p => { Sound.play('flac', 0.7); for (let i = 0; i < 26; i++) bits.push({ x: p.x - 4, y: p.y - 10, vx: rnd(-62, -20), vy: rnd(-44, -20), pull: 150, t: -i * 0.02, life: rnd(0.5, 0.8), col: i % 3 ? '#80c8f0' : '#ffffff' }); setTimeout(() => { if (!inside) spray(p.x - 22, p.y - 2, 12, ['#8cdc44', '#f8b8d0', '#fff0a8'], { vx: 16, vy: 44, pull: 40, wide: 14, life: 1.6 }); }, 500); }, 2],
    filets: ['Secouer', p => { Sound.play('frou', 0.7); spray(p.x, p.y - 14, 16, ['#e8f4ff', '#a8c8e8', '#ffffff'], { vx: 20, vy: 26, wide: 11, tall: 9, pull: 70, life: 1.6 }); [88, 93].forEach((n, i) => Sound.note('musicbox', n, i * 0.08, 0.3, 0.3)); }, 3], nasses: ['Secouer', p => { Sound.play('flac', 0.6); spray(p.x, p.y - 8, 12, ['#e8f4ff', '#80c8f0'], { vx: 24, vy: 40, wide: 7 }); }, 2.5],
  }, LOOSE = World.PROPS.filter(p => TOYS[p.kind]);
  function toy() {
    for (const p of LOOSE) { if (p.gone || Math.abs(p.x - hero.x) > p.hw + 12 || hero.y < p.y - p.d - 13 || hero.y > p.y + 17) continue; const [label, run, amp] = TOYS[p.kind], s = shakes.get(key(p)); if (state.cur.suit && !amp || state.cur.suit && p.kind === 'pot' || p.bare || ghost && p.kind === 'pot' || s && s.t < 0.35) return null; return { label, x: p.x, y: p.y - (Art.props[p.kind].ay + 6), vie: () => { if (amp && p.kind !== 'pot') shake(key(p), amp); run(p); } }; }
    return null;
  }

  // Ce qu'on peut faire ici, quand personne n'a rien de mieux à proposer.
  function near() {
    if (seat || bowl()) return null; const { x, y } = hero; // un bol dans les mains, on ne touche à rien
    if (!state.cur.suit) for (const b of BENCHES) if (Math.abs(b.x - x) < 18 && Math.abs(b.y + 4 - y) < 14 && !busy(b)) return { vie: () => sit(b), label: 'S\'asseoir', x: b.x, y: b.y - 16 };
    if (far(WELL, x, y) < 27) return shakes.has('puits') ? null : { vie: draw_water, label: 'Puiser', x: WELL.x, y: WELL.y - 40 };
    for (const h of HIVES) if (far(h, x, y) < 20 && !bees) return { vie: () => buzz(h), label: 'Écouter', x: h.x, y: h.y - 22 };
    for (const t of APPLES) if (Math.abs(t.x - x) < 17 && Math.abs(t.y - y) < 15) return shakes.has('t' + t.i) ? null : { vie: () => drop(t), label: 'Secouer', x: t.x, y: t.y - 62 };
    if (wet() && !plunge && !state.cur.suit && puddle(x, y)) return { vie: jump, label: 'Sauter', x, y: y - 44 };
    return toy();
  }

  // ---------- À chaque jour son jeu : la marelle et les pissenlits, les flaques et les escargots, les tas de feuilles ----------
  const ROWS = [['1'], ['2'], ['3'], ['4', '5'], ['6'], ['7', '8'], ['']], rowY = i => 540 - i * 10, rowX = i => Math.round(480 + (rowY(i) - 455) / 9), SCALE = [67, 69, 71, 74, 76, 79, 83]; let waves = [], hop = -1, climb = 0, since = 0, glow = [], gone = new Set(), pal = null, hogs = [], plunge = null;
  const chalk = () => state.end || state.day === 1 && state.loop ? 1 : state.day === 2 && state.loop ? unit(1 - (state.min - 360) / 240) : 0; // la pluie du deuxième jour l'efface
  const meadow = (n, seed, gap, test) => { const out = []; for (let i = 0; i < 1500 && out.length < n; i++) { const x = Math.round(50 + World.hash(i, seed) * (World.W - 100)), y = Math.round(110 + World.hash(i, seed + 1) * (World.H - 170)); if (!World.blocked(x, y) && !World.blocked(x, y - 8) && World.lakeDist(x, y) > 14 && test(World.pathDist(x, y), x, y) && out.every(([a, b]) => Math.hypot(a - x, b - y) > gap)) out.push([x, y]); } return out; };
  const square = (x, y) => Math.hypot((x - T.x) / 118, (y - T.y) / 82), CLOCKS = meadow(46, 61, 44, (d, x, y) => d > 7 && square(x, y) > 1.05), SNAILS = meadow(16, 71, 90, d => d > 0 && d < 12).map(([x, y], i) => ({ x, y, hx: x, dir: i % 2 ? 1 : -1, hide: 0 }));
  const PILES = [[404, 458], [556, 436], [430, 352], [540, 346], [470, 506], ...meadow(9, 81, 110, (d, x, y) => d > 2 && d < 16 && square(x, y) > 1.3)].filter(([x, y]) => !World.blocked(x, y)), sunny = () => state.end || state.day === 1 && state.loop > 0, wet = () => state.day === 2 && !state.end && state.loop > 0, fallen = () => state.day === 3 && !state.end;
  function toys(dt) {
    since += dt; waves = waves.filter(w => (w.t += dt) < 0.8); glow = glow.filter(e => (e.t += dt) < 0.5); const { x, y } = hero, on = mode === 'play' && !inside;
    if (on && hero.moving && chalk() > 0.3) { // la marelle : une note par case, une fête quand on arrive au ciel d'une traite
      const row = Math.abs(x - rowX(3)) < 17 ? Math.round((540 - y) / 10) : -1;
      if (row !== hop) { hop = row; if (row >= 0 && row < ROWS.length) { climb = row === 0 ? 1 : row === climb && since < 3 ? climb + 1 : 0; since = 0; glow.push({ row, t: 0 }); Sound.note('musicbox', SCALE[row], 0, 0.5, 0.45); if (row % 2) hero.act = { what: 'saut', t: clock - 0.6 };
        if (climb === ROWS.length) { climb = 0; spray(rowX(6), rowY(6) - 6, 26, ['#ffffff', '#f8b8d0', '#a8e0ff', '#ffe890'], { vx: 60, vy: 80, wide: 14, life: 1.5 }); [79, 83, 86, 91].forEach((n, i) => Sound.note('harp', n, 0.1 + i * 0.09, 0.7, 0.5)); hero.act = { what: 'coeur', t: clock }; for (const id of KIDS) { const a = actors[id]; if (a && a.visible && !a.path && far(a, x, y) < 190) a.act = { what: 'saut', t: clock }; } } } }
    }
    if (on && hero.moving && sunny()) CLOCKS.forEach(([a, b], i) => { if (gone.has('p' + i) || Math.abs(a - x) > 9 || Math.abs(b - y) > 7) return; gone.add('p' + i); for (let k = 0; k < 18; k++) bits.push({ x: a + rnd(-9, 9), y: b - 8 + rnd(-3, 3), vx: rnd(8, 40), vy: rnd(-22, -7), t: 0, life: rnd(1.6, 3), col: '#ffffff', wave: rnd(0, 6), seed: 1 }); Sound.note('harp', [83, 86, 88, 91][i % 4], 0, 0.4, 0.3); });
    if (on && hero.moving && fallen()) PILES.forEach(([a, b], i) => { if (gone.has('f' + i) || Math.abs(a - x) > 13 || Math.abs(b - y) > 8) return; gone.add('f' + i); spray(a, b - 6, 60, AUTUMN, { vx: 74, vy: 118, wide: 13, tall: 6, life: 1.8, pull: 130 }); Sound.play('frou'); if (i % 3 === 0) { hogs.push({ x: a, y: b, t: 0, dir: a < x ? -1 : 1 }); Sound.play('piaf'); } });
    for (const h of hogs) { h.t += dt; h.ball = !h.frog && (h.t < 0.9 || h.t < 20 && far(hero, h.x, h.y) < 22); if (!h.ball) { const nx = h.x + h.dir * 26 * dt; if (outdoors(nx, h.y)) h.dir *= -1; else h.x = nx; } } hogs = hogs.filter(h => h.t < 26);
    if (wet()) for (const s of SNAILS) { s.hide = far(hero, s.x, s.y) < 20 ? 1.4 : Math.max(0, s.hide - dt); if (!s.hide) { s.x += s.dir * 1.6 * dt; if (Math.abs(s.x - s.hx) > 16) s.dir *= -1; } }
    if (plunge && (plunge.t += dt) > 0.3) { const p = plunge; plunge = null; waves.push({ x: p.x, y: p.y, t: 0 }); spray(p.x, p.y, 64, ['#e4f4ff', '#bcd8f4', '#ffffff', '#90b8e4'], { vx: 84, vy: 150, wide: 11, pull: 230, life: 1.3 }); Sound.play('plouf'); Sound.play('flac'); for (const b of beasts) if (b.kind === 'hen' && far(b, p.x, p.y) < 70) b.goal = [b.x + (b.x - p.x), b.y + (b.y - p.y)]; for (const id of IDS) { const a = actors[id]; if (a && a.visible && !a.path && far(a, p.x, p.y) < 60) { a.act = { what: KIDS.includes(id) ? 'saut' : '!', t: clock }; a.dir = facing(p.x - a.x, p.y - a.y); } } }
    // immobile au soleil assez longtemps : un papillon vient se poser sur les cheveux
    const calm = on && !hero.moving && sunny() && state.min > 480 && state.min < 1080 && clock - (hero.still || 0) > 2.5; if (calm && !pal) pal = { x: x - 90, y: y - 90, t: 0 };
    if (pal) { pal.t += dt; const [tx, ty] = calm ? [x + 1, y - Art.tall('hero') + 1] : [pal.x + 60, pal.y - 60], d = Math.hypot(tx - pal.x, ty - pal.y), v = 52 * dt; pal.sit = calm && d < 2; if (!pal.sit) { pal.x += (tx - pal.x) / d * Math.min(d, v) + (d > 6 ? Math.sin(pal.t * 7) * 0.7 : 0); pal.y += (ty - pal.y) / d * Math.min(d, v) + (d > 6 ? Math.cos(pal.t * 9) * 0.6 : 0); } if (!calm && (pal.out = (pal.out || 0) + dt) > 3) pal = null; else if (calm) pal.out = 0; }
  }
  const jump = () => { plunge = { t: 0, x: hero.x, y: hero.y }; hero.act = { what: 'saut', t: clock - 0.6 }; };
  const DIGIT = { 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111' };
  function ground(g) { // sous les pieds
    const k = chalk(); if (k > 0.02) ROWS.forEach((cells, i) => {
      const y = Math.round(rowY(i) - 5 - cam.y), lit = glow.find(e => e.row === i), w = 13; if (y < -12 || y > VH) return;
      cells.forEach((n, j) => { const x = Math.round(rowX(i) - cam.x - (cells.length === 2 ? w : w / 2) + j * w); if (lit) { g.globalAlpha = k * (1 - lit.t * 2) * 0.7; g.fillStyle = ['#ffe890', '#f8b8d0', '#a8e0ff'][i % 3]; g.fillRect(x, y, w, 10); } g.globalAlpha = k * 0.85; g.fillStyle = '#fff8f0'; if (i === 6) { for (let a = 0; a <= 12; a++) g.fillRect(x - 6 + a * 2, y + 9 - Math.round(Math.sin(a / 12 * Math.PI) * 10), 2, 1); g.fillRect(x - 6, y + 10, 26, 1); g.fillStyle = '#ffe890'; g.fillRect(x + 5, y + 3, 3, 3); g.fillRect(x + 6, y + 1, 1, 7); g.fillRect(x + 3, y + 4, 7, 1); return; }
        g.fillRect(x, y, w, 1); g.fillRect(x, y + 10, w, 1); g.fillRect(x, y, 1, 11); g.fillRect(x + w, y, 1, 11); [...DIGIT[n]].forEach((b, q) => { if (b === '1') g.fillRect(x + 5 + q % 3, y + 3 + Math.floor(q / 3), 1, 1); }); });
    }); g.globalAlpha = 1;
    for (const [a, b] of ruins) { const x = Math.round(a - cam.x), y = Math.round(b - cam.y); if (x < -12 || x > VW + 12 || y < -8 || y > VH + 8) continue; for (const [ox, oy, w, h] of [[-6, 0, 4, 3], [1, 1, 5, 2], [-2, -2, 3, 2], [5, -2, 2, 2]]) { g.fillStyle = '#5c2830'; g.fillRect(x + ox - 1, y + oy - 1, w + 2, h + 2); g.fillStyle = '#dc7c50'; g.fillRect(x + ox, y + oy, w, h); g.fillStyle = '#fcc090'; g.fillRect(x + ox, y + oy, w - 1, 1); } }
    for (const w of waves) for (const d of [0, 0.22]) { const u = (w.t - d) / 0.58; if (u < 0 || u > 1) continue; g.globalAlpha = 1 - u; g.strokeStyle = '#e4f4ff'; g.beginPath(); g.ellipse(Math.round(w.x - cam.x), Math.round(w.y - cam.y), 4 + u * 24, 2 + u * 10, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (sunny()) CLOCKS.forEach(([a0, b0], i) => { if (a0 < cam.x - 14 || a0 > cam.x + VW + 14 || b0 < cam.y - 4 || b0 > cam.y + VH + 14) return; for (const [ox, oy] of [[-6, -2], [6, -1], [0, 1]]) { const a = a0 + ox, b = b0 + oy, x = Math.round(a - cam.x + gust(a) * 2), y = Math.round(b - cam.y); g.fillStyle = '#3c8c30'; g.fillRect(Math.round(a - cam.x), y - 6, 1, 6); if (gone.has('p' + i)) { g.fillStyle = '#e8d8a0'; g.fillRect(Math.round(a - cam.x), y - 7, 1, 1); continue; } Art.ell(g, x, y - 9, 3.4, 3.4, 'rgba(40,60,40,.45)'); Art.ell(g, x, y - 9, 2.6, 2.6, '#e8f0f8'); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 11, 2, 1); g.fillRect(x - 3, y - 9, 1, 1); g.fillRect(x + 2, y - 10, 1, 1); g.fillStyle = '#b8a880'; g.fillRect(x, y - 9, 1, 1); } });
  }
  const DRAWN = { snail: ['...sss..', '..sSsSs.', 'h.ssSss.', 'bbbsssb.', '.bbbbbbb'], shell: ['........', '..sss...', '.sSsSs..', '.ssSss..', '..sss...'], hog: ['...qqqq...', '..qQqQqqq.', 'fqqqQqQqqq', 'kffqqqqqqq', '.ff.f..f..'], frog: ['..k...k..', '.GgG.GgG.', '.ggggggg.', 'gwwwwwwwg', 'gg.g.g.gg'], ball: ['..........', '...qqqq...', '..qQqQqq..', '..qqQqQq..', '...qqqq...'] }, TONES = { s: '#c07840', S: '#f0c078', b: '#d8c8a0', h: '#f0e4c0', q: '#6c4c3c', Q: '#b08c6c', f: '#e8c8a0', k: '#201018', g: '#58a838', G: '#a0dc58', w: '#f0f4c8' };
  function critter(g, rows, x, y, flip) { g.save(); g.translate(Math.round(x - cam.x), Math.round(y - cam.y)); if (flip) g.scale(-1, 1); const w = rows[0].length >> 1; for (const edge of [1, 0]) rows.forEach((row, j) => [...row].forEach((c, i) => { if (!TONES[c]) return; g.fillStyle = edge ? '#28181c' : TONES[c]; if (edge) { g.fillRect(i - w - 1, j - rows.length, 3, 1); g.fillRect(i - w, j - rows.length - 1, 1, 3); } else g.fillRect(i - w, j - rows.length, 1, 1); })); g.restore(); }
  const AUTUMN = ['#e89838', '#c85c2c', '#f4c858', '#a43c28', '#d87c30'], heaps = {}; // elles viennent de tomber : elles ont encore leurs couleurs
  const heap = i => heaps[i] ||= (() => { const [c, g] = Art.mk(38, 26); Art.ell(g, 19, 21, 17, 4, 'rgba(30,18,40,.5)'); Art.ell(g, 19, 17, 15, 6, '#6c2c24'); Art.ell(g, 19, 14, 11, 7, '#6c2c24'); // une feuille : deux pixels de clair, un de rouille
    for (let n = 0; n < 150; n++) { const u = World.hash(n, i + 3) * 6.283, r = Math.sqrt(World.hash(n, i + 9)), k = World.hash(n, i + 5), x = Math.round(19 + Math.cos(u) * r * (15 - k * 5)), y = Math.round(17 - k * 5 + Math.sin(u) * r * 5), col = AUTUMN[(n * 7 + i) % 5]; g.fillStyle = Art.shade(col, -0.35); g.fillRect(x, y + 1, 3, 1); g.fillStyle = Art.shade(col, y < 12 ? 0.25 : 0); g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y - 1, 2, 1); } return c; })();
  const pile = (g, i) => g.drawImage(heap(i), Math.round(PILES[i][0] - 19 - cam.x), Math.round(PILES[i][1] - 21 - cam.y));

  // ---------- Le lac : un poisson saute ----------
  function fishes(dt) {
    if (leap) { leap.t += dt; if (leap.t > 1.5) leap = null; return; } if ((nextLeap -= dt) > 0) return; nextLeap = rnd(3, 8);
    const x = cam.x + rnd(20, VW - 20), y = cam.y + rnd(30, VH - 20); if (!inside && World.lakeDist(x, y) < -14 && World.lakeDist(x + 22, y) < -10 && !World.onPier(x, y)) { leap = { x, y, t: 0 }; Sound.play('flac', 0.35); }
  }

  // ---------- Les portes : elles s'ouvrent pour qui entre ou sort, et se referment derrière. Celle de la tour reste close. ----------
  const doors = new Map(), ear = (x, y) => Math.max(0, 1 - Math.hypot(x - hero.x, y - hero.y) / 190);
  function ajar(id, long = 0.8) { if (id === 'tour' || !World.HOUSES.some(h => h.id === id)) return; const d = doors.get(id) || { k: 0 }; d.until = clock + long; doors.set(id, d); }
  function swing(dt) {
    for (const [id, d] of doors) { const h = World.HOUSES.find(h => h.id === id), open = clock < d.until; if (open && !d.k && !inside && ear(h.x, h.y) > 0) Sound.play('toc', 0.3 * ear(h.x, h.y)); d.k = Math.max(0, Math.min(1, d.k + (open ? 6 : -4.5) * dt)); if (!open && !d.k) { doors.delete(id); if (!inside && ear(h.x, h.y) > 0) Sound.play('toc', 0.5 * ear(h.x, h.y)); } }
  }
  function door(g, h, a) {
    const d = doors.get(h.id); if (!d || !d.k) return; const X = Math.round(h.x - cam.x), Y = Math.round(h.y - cam.y), w = Math.max(3, Math.round(14 * (1 - d.k * 0.76))), warm = lit(h.id);
    for (let j = 0; j < 23; j++) { const e = j < 8 ? Math.round(7 - Math.sqrt(1 - ((8 - j) / 8) ** 2) * 7) : 0; if (e > 6) continue; g.fillStyle = warm ? (j > 17 ? '#a8683c' : j > 10 ? '#70402c' : '#482838') : '#20142c'; g.fillRect(X - 7 + e, Y - 23 + j, 14 - e * 2, 1); if (w > e) g.drawImage(a.img, a.ax - 7 + e, a.ay - 23 + j, 14 - e * 2, 1, X - 7 + e, Y - 23 + j, w - e, 1); g.fillStyle = '#181020'; g.fillRect(X - 7 + Math.max(e, w), Y - 23 + j, 1, 1); }
  }
  // ---------- On se croise, on se salue. Ou on regarde ailleurs. ----------
  const met = new Map(), SOUR = { 'bastien|maelle': c => !c.adieu, 'anselme|philemon': c => !c.midi, 'gaspard|helene': c => !c.pardonne, 'gaspard|mathis': c => !c.pardonne }; let beat = 0;
  function greet(dt) {
    for (const id of IDS) { const a = actors[id]; if (a && a.hail && clock > a.hail.until) { a.hail = null; a.pose = ''; } } if (inside || mode !== 'play' || state.end || (beat += dt) < 0.2) return; beat = 0;
    const here = IDS.map(id => actors[id]).filter(a => a && a.visible && !(a.id === 'lison' && (state.cur.suit || Gestes.hiding())));
    for (const [i, a] of here.entries()) for (const b of here.slice(i + 1)) {
      if (!a.path && !b.path || far(a, b.x, b.y) > 44) continue; const key = [a.id, b.id].sort().join('|'); if (clock - (met.get(key) ?? -99) < 30) continue; met.set(key, clock);
      const sour = SOUR[key] && SOUR[key](state.cur), loud = ear(a.x, a.y) > 0.3; for (const [p, q] of [[a, b], [b, a]]) {
        p.act = { what: sour ? '...' : key === 'colombe|firmin' && state.cur.aime ? 'coeur' : p.id === 'firmin' && q.id === 'colombe' ? '!' : 'note', t: clock }; const free = !p.path && !toolOf(p.id); p.hail = { who: q, until: clock + 1.5 };
        if (free) { p.goal = null; p.rest = 1.5; const to = facing(q.x - p.x, q.y - p.y); p.dir = sour ? { left: 'right', right: 'left', up: 'down', down: 'up' }[to] : to; p.hail.dir = p.dir; p.pose = sour ? 'clos' : 'montre'; } if (loud && !sour) Sound.play('voix', p.id, 'o', p === a ? 0 : 0.5);
      }
    }
  }
  // ---------- Ce que tu donnes passe de ta main à la leur ----------
  let gift = null; const holder = id => inside && guests[id] || actors[id];
  function hand(item, id) { if (!Art.icons[item] || !holder(id)) return; gift = { item, id, t: 0 }; Sound.play('frou', 0.5); }
  function drawGift(g) {
    if (!gift) return; const to = holder(gift.id); if (!to) return; const u = Math.min(1, gift.t / 0.75), e = u * u * (3 - 2 * u), x = Math.round(hero.x + (to.x - hero.x) * e - cam.x), y = Math.round(hero.y - 24 + (to.y - hero.y + 4) * e - Math.sin(u * Math.PI) * 24 - cam.y), icon = Art.icons[gift.item], out = Math.max(0, gift.t - 0.95) / 0.3;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * (1 - out); g.drawImage(halo('255,220,130'), x - 18, y - 18, 36, 36); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - out; g.drawImage(icon, x - (icon.width >> 1), y - (icon.height >> 1) - Math.round(out * 3));
    if (u >= 1) { g.fillStyle = '#fff4b8'; const r = 6 + (gift.t - 0.75) * 34; for (let i = 0; i < 8; i++) g.fillRect(Math.round(x + Math.cos(i * 0.785) * r), Math.round(y + Math.sin(i * 0.785) * r), 2, 2); } g.globalAlpha = 1;
  }

  function tick(dt) {
    carry(dt);
    swing(dt); greet(dt); if (gift) { const was = gift.t; gift.t += dt; if (was < 0.75 && gift.t >= 0.75) { Sound.note('harp', 76, 0, 0.5, 0.6); Sound.note('harp', 83, 0.08, 0.7, 0.6); } if (gift.t > 1.25) gift = null; }
    if (mode === 'title' || mode === 'card' || mode === 'notebook') return;
    if (day !== state.day + state.loop * 10) { day = state.day + state.loop * 10; picked = {}; fruits = []; restore(); gone.clear(); hogs = []; pal = null; }
    if (seat && (mode !== 'play' || state.cur.suit)) stand();
    blow(dt); steps(dt); for (const f of FLOCKS) flock(f, dt); fishes(dt); roll(dt); fall(dt); chase(dt); toys(dt); soar(dt); spook(dt);
    if (struck && (struck.t += dt) > 0.7) struck = null; for (const [k, s] of shakes) if ((s.t += dt) > 1.2) shakes.delete(k);
    for (const id of IDS) { const a = actors[id]; if (a && a.visible && a.path && !inside) for (const [i, b] of World.BUSHES.entries()) brush(a, 'b' + i, b, false); }
    for (const b of bits) { b.t += dt; b.vy += (b.pull || 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt + (b.wave ? Math.sin(b.t * 7 + b.wave) * 14 * dt : 0); } bits = bits.filter(b => b.t < b.life).slice(-260);
  }
  function things(list, seen) {
    for (const s of stains) if (seen(s.x, s.y)) list.push([s.y - 30, g => { g.globalAlpha = Math.min(1, (14 - s.t) / 4) * 0.8; Art.ell(g, Math.round(s.x - cam.x), Math.round(s.y - cam.y), 4, 1.7, '#a85c28'); Art.ell(g, Math.round(s.x - cam.x) - 1, Math.round(s.y - cam.y), 2, 0.9, '#e8a050'); g.globalAlpha = 1; }]); // rangés par profondeur avec le reste
    for (const f of FLOCKS) for (const b of f.birds) if (b.h < 24 && seen(b.x, b.y, 12)) list.push([b.y, g => drawBird(g, b, f.kind)]);
    if (out() && seen(ball.x, ball.y, 12)) list.push([ball.y, g => drawBall(g)]);
    if (wet()) for (const s of SNAILS) if (seen(s.x, s.y, 10)) list.push([s.y, g => critter(g, DRAWN[s.hide ? 'shell' : 'snail'], s.x, s.y, s.dir > 0)]);
    if (fallen()) PILES.forEach(([x, y], i) => { if (!gone.has('f' + i) && seen(x, y, 16)) list.push([y, g => pile(g, i)]); });
    for (const h of hogs) if (seen(h.x, h.y, 12)) list.push([h.y, g => critter(g, DRAWN[h.frog ? 'frog' : h.ball ? 'ball' : 'hog'], h.x, h.y - (h.frog ? Math.round(Math.abs(Math.sin(h.t * 5)) * 7) : !h.ball && Math.sin(h.t * 22) > 0 ? 1 : 0), h.dir > 0)]);
    if (shot && seen(shot.x, shot.y, 50)) list.push([shot.y, g => { const x = shot.x - cam.x, y = shot.y - cam.y; Art.ell(g, Math.round(x), Math.round(y), 5, 2, 'rgba(18,12,22,.45)'); g.save(); g.translate(Math.round(x), Math.round(y - shot.h - 8)); g.rotate(shot.t * 7 * (shot.vx < 0 ? -1 : 1)); drawPot(g, 0, 8); g.restore(); }]);
    for (const f of fruits) if (seen(f.x, f.y, 12)) list.push([f.y, g => { const x = Math.round(f.x - cam.x), y = Math.round(f.y - cam.y); Art.ell(g, x, y, 3, 1.2, 'rgba(18,12,22,.5)'); const Y = y - 3 - Math.round(f.h); Art.ell(g, x, Y, 3.4, 3.2, '#501020'); Art.ell(g, x, Y, 2.5, 2.4, f.col || '#e83848'); g.fillStyle = '#ffb0a0'; g.fillRect(x - 1, Y - 2, 1, 1); g.fillStyle = '#58b030'; g.fillRect(x, Y - 4, 2, 1); }]);
  }
  function drawBits(g) {
    for (const b of bits) { g.globalAlpha = Math.min(1, (b.life - b.t) * 3); if (b.seed) { const X = Math.round(b.x - cam.x), Y = Math.round(b.y - cam.y); g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 1); g.fillStyle = '#907850'; g.fillRect(X, Y + 1, 1, 2); } else if (b.puff) Art.ell(g, Math.round(b.x - cam.x), Math.round(b.y - cam.y), 1.5 + b.t * 5, 1.2 + b.t * 3.4, b.col); else { g.fillStyle = b.col; g.fillRect(Math.round(b.x - cam.x), Math.round(b.y - cam.y), Math.sin(b.t * 12 + b.x) > 0 ? 3 : 2, b.wave ? 1 : 2); } } g.globalAlpha = 1;
  }
  // Dans les maisons : ce qu'on regarde répond. Un choc, et ce que la chose a dans le ventre.
  const ANSWER = { feu: ['cheminee', 'foyer', 'four'], fer: ['enclume', 'etabli', 'outils', 'casiers', 'cannes'], verre: ['bouteilles', 'bocaux', 'comptoir', 'table', 'ronde', 'pot'], papier: ['livres', 'bureau', 'armoire', 'armoire_vide', 'dessin'], feuille: ['plante', 'herbes'], eau: ['bassine'], fil: ['rubans', 'pelote', 'mannequin'] };
  let struck = null; const jig = t => struck && struck.thing === t ? Math.round(Math.sin(struck.t * 40) * 2 * Math.exp(-struck.t * 7)) : 0;
  function touch(t) {
    const k = typeof t.k === 'function' ? t.k(state) : t.k, how = Object.keys(ANSWER).find(a => ANSWER[a].includes(k)), x = DEEP + t.x, y = DEEP + (t.wall ? t.y + 14 : t.y - 14); struck = { thing: t, t: 0 };
    if (how === 'feu') { spray(x, y + 6, 18, ['#fff0a0', '#ffb040', '#ff7830'], { vx: 22, vy: 74, pull: 20, wide: 9, life: 1.3 }); [0, 90, 200].forEach(d => setTimeout(() => Sound.play('crepite'), d)); }
    else if (how === 'fer') { spray(x, y, 9, ['#fff8d0', '#ffd060'], { vx: 60, vy: 50 }); Sound.note('musicbox', 88, 0, 0.3, 0.4); Sound.play('toc', 0.5); }
    else if (how === 'verre') { spray(x, y - 4, 6, ['#ffffff', '#c8ecff'], { vx: 12, vy: 26, pull: 0, wide: 14 }); [86, 91, 88].forEach((n, i) => Sound.note('musicbox', n, i * 0.05, 0.3, 0.3)); }
    else if (how === 'papier') { for (let i = 0; i < 5; i++) bits.push({ x: x + rnd(-10, 10), y, vx: rnd(-16, 16), vy: rnd(-34, -14), pull: 40, t: 0, life: rnd(1, 1.6), col: '#fff4dc', wave: rnd(1, 6) }); Sound.play('page'); }
    else if (how === 'feuille') { spray(x, y - 8, 9, ['#58b830', '#8cdc44', '#2c8c24'], { vx: 24, vy: 30, life: 1.5, pull: 60 }); Sound.play('frou', 0.7); }
    else if (how === 'eau') { spray(x, y, 14, ['#e4f4ff', '#80c8f0'], { vx: 24, vy: 60 }); Sound.play('flac'); }
    else if (how === 'fil') { spray(x, y, 9, ['#f05870', '#78b0f0', '#f8d060'], { vx: 26, vy: 34, pull: 50, life: 1.6 }); Sound.play('frou', 0.5); }
    else { if (!t.wall) for (let i = 0; i < 6; i++) bits.push({ x: x + rnd(-14, 14), y: y + rnd(4, 14), vx: rnd(-12, 12), vy: rnd(-14, -4), t: 0, life: rnd(0.5, 0.9), col: 'rgba(240,226,200,.7)', puff: 1 }); Sound.play('toc', 0.4); }
  }
  function drawFront(g) {
    for (const f of FLOCKS) for (const b of f.birds) if (b.h >= 24) drawBird(g, b, f.kind);
    drawBits(g);
    for (const m of moths) { const x = Math.round(m.x - cam.x), y = Math.round(m.y - cam.y), open = Math.sin(m.t * 20) > 0; g.fillStyle = '#381848'; g.fillRect(x, y - 1, 1, 4); g.fillStyle = m.col; if (open) { g.fillRect(x - 3, y - 2, 3, 3); g.fillRect(x + 1, y - 2, 3, 3); } else { g.fillRect(x - 1, y - 3, 1, 4); g.fillRect(x + 1, y - 3, 1, 4); } }
    if (pal) { const x = Math.round(pal.x - cam.x), y = Math.round(pal.y - cam.y), open = Math.sin(clock * (pal.sit ? 4 : 18)) > (pal.sit ? 0.3 : 0); g.fillStyle = '#381848'; g.fillRect(x, y - 1, 1, 4); g.fillStyle = '#80c8ff'; if (open) { g.fillRect(x - 3, y - 2, 3, 3); g.fillRect(x + 1, y - 2, 3, 3); g.fillStyle = '#e4f4ff'; g.fillRect(x - 2, y + 1, 2, 1); g.fillRect(x + 1, y + 1, 2, 1); } else { g.fillRect(x - 1, y - 3, 1, 4); g.fillRect(x + 1, y - 3, 1, 4); } }
    if (leap) { const x = leap.x - cam.x, y = leap.y - cam.y, u = leap.t / 0.6; if (u < 1) { const X = Math.round(x + u * 22), Y = Math.round(y - Math.sin(u * Math.PI) * 15), s = u < 0.5 ? -1 : 1; g.fillStyle = '#284878'; g.fillRect(X - 4, Y - 1, 8, 4); g.fillStyle = '#a8d0f0'; g.fillRect(X - 3, Y, 6, 2); g.fillStyle = '#f0f8ff'; g.fillRect(X - 2, Y + 1, 4, 1); g.fillStyle = '#5080b0'; g.fillRect(X - 6, Y - 1 + s, 2, 3); } ripple(g, x, y, unit(leap.t / 0.8)); if (u > 1) ripple(g, x + 22, y, unit((leap.t - 0.6) / 0.8)); }
    if (bees) for (let i = 0; i < 11; i++) { const a = clock * (5 + i * 0.4) + i * 2, x = Math.round(bees.x + Math.sin(a) * (7 + i % 4 * 2) - cam.x), y = Math.round(bees.y + Math.cos(a * 1.3) * 7 - cam.y); g.fillStyle = '#30200c'; g.fillRect(x, y, 3, 2); g.fillStyle = '#f8c830'; g.fillRect(x + i % 2, y, 1, 2); g.fillStyle = '#ffffff'; if (Math.floor(clock * 30 + i) % 2) g.fillRect(x, y - 1, 2, 1); }
  }
  // Quelqu'un passe tout près : on lève les yeux.
  const glance = (a, work) => a.hail && a.hail.dir && !work ? a.hail.dir : !work && !inside && mode === 'play' && far(a, hero.x, hero.y) < 38 ? facing(hero.x - a.x, hero.y - a.y) : null;

  return { bowl, drawBowl, drawGauge, soup, nudge, aim, heave, drawLoad, drawGhost, POTS, LOOSE, TOYS, get load() { return load; }, get shot() { return shot; }, get ruins() { return ruins; }, get ghost() { return ghost; }, get moths() { return moths; }, touch, jig, drawBits, ajar, door, doors, hand, drawGift, met, get gift() { return gift; }, reset() { stains = []; soup.told = false; soup.at = null; soup.x = soup.y = soup.vx = soup.vy = soup.bob = 0; restore(); if (ghost) { ghost.p.bare = 0; ghost = null; } broken = 0; doors.clear(); met.clear(); gift = null; struck = null; seat = null; hero.sit = 0; bees = null; plunge = null; pal = null; hop = -1; climb = 0; }, ground, rowX, rowY, CLOCKS, SNAILS, PILES, gone, get climb() { return climb; }, get hogs() { return hogs; }, get pal() { return pal; }, tick, lean, bend, things, drawFront, near, pace, glance, stand, rush: () => (seat && !state.end ? 9 : 1), hurry: () => (seat && !state.end ? 4 : 1), get seated() { return !!seat; }, get ball() { return ball; }, get flocks() { return FLOCKS; }, get fruits() { return fruits; }, get bits() { return bits; }, blowNow() { front = cam.x - 40; force = 1; }, get bees() { return bees; }, APPLES, BENCHES, WELL, HIVES };
})();
