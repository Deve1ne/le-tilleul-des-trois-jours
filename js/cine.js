// Les cinématiques : l'ouverture, l'arrivée au village, et ce que devient le Tilleul quand une histoire se dénoue.
// Toutes se passent d'une touche. Pendant qu'elles jouent, l'heure du village est arrêtée.
const Cine = (() => {
  const OFF = location.hash === '#sans-cine'; // pour les vérifications automatiques
  const unit = v => Math.max(0, Math.min(1, v)), ease = v => { v = unit(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  let scene = null, queue = [], lock = null, veil = 0, bars = 0;

  // ---------- L'ouverture : un ciel, une touche, et la caméra descend jusqu'au Tilleul ----------
  const PAN = 7.5, REVEAL = 6.6; let opening = OFF ? 99 : -1; // -1 : on attend une touche, sans quoi le navigateur refuse la musique
  const title = () => ({ t: opening, pan: opening < 0 ? 1 : 1 - ease(opening / PAN), logo: unit((opening - REVEAL) / 1.6), menu: opening > REVEAL + 1.8 });
  const titleReady = () => title().menu;
  function pressTitleCard() { opening = opening < 0 ? 0 : 99; } // une touche lance, une autre passe
  const replay = () => { if (!OFF) opening = 0; };

  // ---------- Le déroulé d'une scène ----------
  function play(s) { scene = { t: 0, cues: [], ...s }; mode = 'cine'; hero.moving = false; held.clear(); chat = null; bars = 0; if (scene.start) scene.start(); }
  function finish() { const { end, smooth } = scene; scene = null; veil = smooth ? 0 : 1; mode = 'play'; if (end) end(); if (!lock && !smooth) snapCamera(); }
  function press(act) { if ((act === 'ok' || act === 'cancel') && scene.t > 0.4) { if (act === 'ok' && scene.next && scene.next()) return; if (scene.skip) scene.skip(); finish(); } }
  function tick(dt) {
    if (mode === 'title' && opening >= 0) opening += dt;
    veil = Math.max(0, veil - dt * 2.5);
    if (mode === 'play' && queue.length && !fade && (queue[0].wait -= dt) <= 0) return bloom(queue.shift().id);
    if (mode !== 'cine') return;
    const before = scene.t; scene.t += dt; if (!scene.still) during(() => moveActors(dt * (scene.speed || 1))); if (scene.tick) scene.tick(dt);
    for (const [at, run] of scene.cues) if (before < at && scene.t >= at) run();
    if (scene.t >= scene.len) finish();
  }
  // La caméra de la scène, ou celle qui reste sur l'arbre pendant qu'on parle du bourgeon.
  function view() {
    if (mode === 'cine' && scene && !scene.view) return [cam.x, cam.y]; const at = mode === 'cine' && scene ? scene.view(scene.t) : eve ? EYE : lock; if (!at) return null;
    return [Math.round(Math.max(0, Math.min(World.W - VW, at[0] - VW / 2))), Math.round(Math.max(0, Math.min(World.H - VH, at[1] - VH / 2)))];
  }
  const release = () => { if (lock) { lock = null; veil = 1; snapCamera(); } };
  function draw(g) {
    if (eve && !(mode === 'cine' && scene && scene.away)) carry(g);
    if (mode === 'cine' && scene) {
      scene.draw(g, scene.t); Peintures.show(g, scene.art, scene.t, scene.len); const b = Math.round(26 * ease(Math.min(scene.t / 0.5, (scene.len - scene.t) / 0.4))); g.fillStyle = '#080610'; g.fillRect(0, 0, VW, b); g.fillRect(0, VH - b, VW, b);
      if (scene.words) scene.words(g, scene.t); black(g, scene.dark ? scene.dark(scene.t) : 0); if (scene.light) black(g, scene.light(scene.t), '#fff8e0');
    }
    black(g, veil);
  }
  const black = (g, a, col = '#080610') => { if (a > 0.01) { g.globalAlpha = Math.min(1, a); g.fillStyle = col; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; } };
  const cut = (t, at, d = 0.22) => Math.max(0, 1 - Math.abs(t - at) / d); // un battement de cils entre deux plans
  function caption(g, t, from, to, text, y, col) { const a = Math.min(unit((t - from) / 0.6), unit((to - t) / 0.6)); if (a <= 0) return; g.globalAlpha = a; centered(g, text, y, col, '#181028'); g.globalAlpha = 1; }

  // ---------- La lumière qui voyage ----------
  function spark(g, x, y, k = 1) { // x, y : dans le monde
    const X = Math.round(x - cam.x), Y = Math.round(y - cam.y), r = Math.round(26 * k); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.9; g.drawImage(halo('255,210,110'), X - r, Y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    Art.ell(g, X, Y, 2.6 * k, 2.6 * k, '#ffe890'); Art.ell(g, X, Y, 1.5 * k, 1.5 * k, '#ffffff'); const q = Math.round(4 + Math.sin(clock * 14) * 2); g.fillStyle = '#fff8d0'; g.fillRect(X - q, Y, q * 2 + 1, 1); g.fillRect(X, Y - q, 1, q * 2 + 1);
  }
  function trail(g, path, t, k = 1) { // la lumière et sa traîne
    for (let i = 14; i > 0; i--) { const p = path(t - i * 0.035); if (!p) continue; g.globalAlpha = (1 - i / 15) * 0.8; g.fillStyle = i % 2 ? '#ffe890' : '#ffb860'; const s = i < 6 ? 2 : 1; g.fillRect(Math.round(p[0] - cam.x + (World.hash(i, 1) - 0.5) * i * 0.7), Math.round(p[1] - cam.y + (World.hash(i, 2) - 0.5) * i * 0.7), s, s); } g.globalAlpha = 1;
    const p = path(t); if (p) spark(g, ...p, k);
  }
  function burst(g, x, y, t, n = 16, reach = 34) { // t : secondes depuis l'éclosion
    if (t < 0 || t > 1.3) return; const X = x - cam.x, Y = y - cam.y, k = t / 1.3; g.strokeStyle = '#fff0b0'; g.lineWidth = 1;
    for (const o of [0, 0.22]) if (t > o) { const u = (t - o) / 1.1; if (u < 1) { g.globalAlpha = (1 - u) * 0.8; g.beginPath(); g.arc(X, Y, 4 + u * reach * 1.6, 0, 7); g.stroke(); } }
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + World.hash(i, 4), d = reach * (0.5 + World.hash(i, 5)) * (1 - (1 - k) ** 2); g.globalAlpha = 1 - k; g.fillStyle = ['#fff8d0', '#ffd870', '#ffb0c8'][i % 3]; g.fillRect(Math.round(X + Math.cos(a) * d), Math.round(Y + Math.sin(a) * d * 0.8 + k * k * 10), 2, 2); } g.globalAlpha = 1;
  }
  const chime = notes => notes.forEach((n, i) => { Sound.note('harp', n, i * 0.11, 0.9, 1); if (i === notes.length - 1) Sound.note('musicbox', n + 12, i * 0.11, 1.4, 0.8); });

  // ---------- Les fleurs entre les racines : une par petit bonheur, de la couleur qu'elle a dans le carnet ----------
  const T = World.TREE, JOYS = Object.keys(Story.JOYS), hidden = new Set();
  const root = i => { const k = (i * 7) % JOYS.length, a = 0.12 + k / (JOYS.length - 1) * 2.9, far = k % 2; return [T.x + Math.cos(a) * (50 + far * 9), T.y + 3 + Math.sin(a) * (15 + far * 6)]; };
  function flower(g, i, k) { // k : de la graine (0) à la fleur (1)
    const [wx, wy] = root(i), x = Math.round(wx - cam.x), y = Math.round(wy - cam.y), tall = Math.round(7 * unit(k * 1.7)), open = unit((k - 0.5) * 2), sway = Math.round(Math.sin(clock * 1.7 + i) * 0.7), c = Art.HUES[i % Art.HUES.length], n = 5;
    g.fillStyle = 'rgba(30,16,48,.3)'; g.fillRect(x - 3, y, 7, 1); g.fillStyle = '#2c7038'; g.fillRect(x, y - tall, 1, tall); if (tall > 4) { g.fillStyle = '#58b048'; g.fillRect(x + 1, y - 3, 2, 1); g.fillRect(x - 2, y - 4, 2, 1); }
    const X = x + sway, Y = y - tall - 1; if (!open) { if (tall > 3) Art.ell(g, X + 0.5, Y, 1.6, 2, '#78a850'); return; }
    Art.ell(g, X + 0.5, Y, 3.2 * open + 1, 3 * open + 1, '#3c1838'); for (let j = 0; j < n; j++) { const a = j / n * 6.283 + i; Art.ell(g, X + 0.5 + Math.cos(a) * 2 * open, Y + Math.sin(a) * 1.9 * open, 1.5 * open + 0.2, 1.4 * open + 0.2, j % 2 ? c : Art.shade(c, 0.22)); } Art.ell(g, X + 0.5, Y, 1.1, 1.1, '#ffe068');
  }
  const flowers = (g, list) => JOYS.forEach((id, i) => { if (state.keep.joy[id] && !hidden.has(id)) list.push([root(i)[1], () => flower(g, i, 1)]); });

  // ---------- Un petit bonheur : la lumière part de toi, et une fleur pousse au pied de l'arbre ----------
  function bloom(id) {
    const i = JOYS.indexOf(id), [fx, fy] = root(i), from = inside ? null : [hero.x, hero.y - 22], S = from ? 1.25 : 0, side = hero.x < T.x ? -1 : 1, LAND = S + 1.35;
    const leave = t => { if (t < 0.25 || t > S) return null; const k = (t - 0.25) / (S - 0.25); return [from[0] - side * 230 * k ** 3 + Math.sin(t * 9) * 4 * (1 - k), from[1] - 34 * Math.sin(k * 1.9) - 40 * k ** 3]; };
    const land = t => { const k = (t - S) / 1.35; if (k < 0 || k > 1) return null; const e = ease(k), a = (1 - e) * 2.6; return [mix(T.x + side * 210, fx, e) + Math.sin(a * 2) * 12, mix(T.y - 120, fy - 7, e) - Math.sin(e * 3.14) * 26]; };
    hidden.add(id);
    play({
      len: S + 4.7, view: t => t < S && from ? [from[0], from[1] + 12] : [T.x, T.y - 34 + 10 * ease((t - S) / 3)], dark: t => from ? cut(t, S) : Math.max(0, 1 - t / 0.3),
      cues: [[0.1, () => Sound.note('harp', 79, 0, 1, 0.7)], [LAND, () => chime([67, 71, 74, 79, 83])]], end: () => hidden.delete(id),
      draw(g, t) { if (from && t < S) trail(g, leave, t); if (t >= S) trail(g, land, t); if (t > LAND) { flower(g, i, unit((t - LAND) / 0.9)); const c = unit((t - LAND) / 0.5) * unit((S + 4.4 - t) / 1.2), r = 40, X = Math.round(fx - cam.x), Y = Math.round(fy - 6 - cam.y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55 * c; g.drawImage(halo('255,210,110'), X - r, Y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } burst(g, fx, fy - 8, t - LAND - 0.45, 14, 26); },
      words(g, t) { caption(g, t, LAND + 0.3, S + 4.6, 'Petit bonheur', 8, '#c8b8f0'); caption(g, t, LAND + 0.5, S + 4.6, Story.JOYS[id], VH - 17, GOLD); },
    });
  }

  // ---------- Une grande histoire : la lumière monte le long du tronc, et un bourgeon s'ouvre. La caméra reste là pendant qu'on en parle. ----------
  function bud(id, then) {
    const [bx, by] = Art.BUDS[Object.keys(Story.MEMORIES).indexOf(id)], X = T.x - 106 + bx, Y = T.y - 186 + by, UP = 2.5; hidden.add(id);
    const rise = t => { const k = (t - 0.3) / (UP - 0.3); if (k < 0 || k > 1) return null; const e = ease(k), a = e * 9; return [mix(T.x, X, e * e) + Math.cos(a) * 30 * (1 - e), mix(T.y + 14, Y, e) + Math.sin(a) * 7 * (1 - e)]; };
    play({
      len: 4.2, view: t => [mix(T.x, mix(T.x, X, 0.4), ease(t / UP)), mix(T.y - 26, Y + 34, ease((t - 0.2) / UP))], dark: t => Math.max(0, 1 - t / 0.4),
      cues: [[0.3, () => [55, 62, 67, 71].forEach((n, i) => Sound.note('harp', n, i * 0.5, 1.2, 0.9))], [UP, () => { hidden.delete(id); chime([74, 79, 83, 86, 91]); Sound.play('bell'); }]],
      skip: () => hidden.delete(id), end() { hidden.delete(id); lock = [mix(T.x, X, 0.4), Y + 34]; veil = 0; then(); if (mode === 'play') release(); },
      draw(g, t) {
        trail(g, rise, t, 1.3); burst(g, X, Y, t - UP, 26, 52); if (t < UP) return; const k = unit((t - UP) / 0.25) * (0.55 + 0.45 * unit(1 - (t - UP) / 1.4)), r = 62, x = Math.round(X - cam.x), y = Math.round(Y - cam.y);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * 0.8; g.drawImage(halo('255,210,110'), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 12; i++) { const u = (t - UP) / 1.7 - World.hash(i, 8) * 0.3; if (u < 0 || u > 1) continue; g.globalAlpha = 1 - u; g.fillStyle = i % 2 ? '#a8d068' : '#ffe890'; g.fillRect(Math.round(x + (World.hash(i, 6) - 0.5) * 90 + Math.sin(u * 7 + i) * 5), Math.round(y + (World.hash(i, 7) - 0.3) * 30 + u * 46), 2, 1); } g.globalAlpha = 1;
      },
      words(g, t) { caption(g, t, UP + 0.2, 4.6, Story.MEMORIES[id], VH - 17, GOLD); },
    });
  }

  // ---------- L'arrivée : le village vu d'en haut, puis toi, par la route du nord ----------
  const FLY = [[205, 628], [262, 545], [350, 470], [470, 392], [488, 300]], LINES = Story.PROLOGUE, EACH = 3.5, SKY = 0.8 + LINES.length * EACH, WALK = 4.6;
  function flight(k) { // le long du ruisseau, puis jusqu'à l'arbre
    const n = FLY.length - 1, v = unit(k) * n, i = Math.min(n - 1, Math.floor(v)), u = v - i, P = j => FLY[Math.max(0, Math.min(n, j))], c = d => { const [a, b, e, f] = [P(i - 1)[d], P(i)[d], P(i + 1)[d], P(i + 2)[d]]; return b + 0.5 * u * (e - a + u * (2 * a - 5 * b + 4 * e - f + u * (3 * (b - e) + f - a))); };
    return [c(0), c(1)];
  }
  function arrival(then) {
    const gate = World.PLACES.porte, stop = World.PLACES.porte_b, put = ([x, y]) => { hero.x = x; hero.y = y; hero.dir = 'down'; };
    if (OFF) return then();
    play({
      len: SKY + WALK, song: 'titre', art: [...LINES.map((_, i) => [`prologue${i + 1}`, i ? 0.6 + i * EACH : -1, 1.2 + (i + 1) * EACH]), ['arrivee', SKY - 0.6, SKY + 2.9]], start: () => put(gate), skip: () => put(stop), end() { hero.walk = 0; put(stop); then(); }, dark: t => Math.max(1 - t / 1.4, cut(t, SKY, 0.6)),
      view: t => t < SKY ? flight(ease(t / SKY) * 0.5 + t / SKY * 0.5) : [stop[0], stop[1] + 20],
      tick(dt) { const t = scene.t - SKY - 0.7, k = unit(t / 2.4); if (t < 0) return; put([mix(gate[0], stop[0], k), mix(gate[1], stop[1], k)]); hero.walk = k < 1 ? hero.walk + dt * 7 : 0; if (t > 0 && k < 1 && Math.floor(t * 3.2) !== Math.floor((t - dt) * 3.2)) Sound.play('toc', 0.25); },
      mist: t => 0.12 + 0.88 * ease(t / SKY) ** 1.5, // la brume monte pendant qu'on regarde
      draw() {}, words(g, t) { LINES.forEach((l, i) => caption(g, t, 0.9 + i * EACH, 0.7 + (i + 1) * EACH, l, VH - 17, '#f4ecff')); caption(g, t, SKY + 0.8, SKY + WALK, 'Un soir de brume, quelque part au nord.', VH - 17, GOLD); },
    });
  }

  // ---------- Les moments du village. `at` montre une autre heure que la vraie : elle n'est prêtée que le temps de dessiner. ----------
  const place = n => World.PLACES[n], slide = (a, b, k) => [mix(a[0], b[0], ease(k)), mix(a[1], b[1], ease(k))];
  const first = key => { const f = state.keep.films ||= {}; if (f[key]) return false; f[key] = 1; return true; };
  function during(run) {
    if (mode !== 'cine' || !scene || !scene.at) return run();
    const { day, min } = state; [state.day, state.min] = scene.at(scene.t); try { return run(); } finally { state.day = day; state.min = min; }
  }
  const CREAM = '#f4ecff', low = 199; // dans la bande du bas

  // L'aube : chaque jour a la sienne. Le Tilleul, puis le lac sous les nuages, puis la porte où la brume attend.
  function aube({ title: name, lines }, then) {
    const { day } = state, len = 3 + lines.length * 1.5, to = [[[T.x, T.y - 178], [T.x, T.y - 70]], [[250, 590], [300, 540]], [[488, 170], [488, 120]]][day - 1];
    play({
      len, still: true, end: then, art: [[`aube${day}`, -1]], at: t => [day, mix(4.3, 6, ease(t / (len - 0.6))) * 60], view: t => slide(...to, t / len), dark: t => 1 - t / 0.9, front: t => day === 3 ? mix(-0.3, 0.12, ease(t / len)) : null, mist: () => 1.7,
      cues: [[0.5, () => Sound.play('cot')], ...[60, 64, 67, 72, 76].map((n, i) => [0.7 + i * 0.32, () => Sound.note('harp', n - (day - 1) * 3, 0, 1.4, 0.7)])],
      draw(g, t) { if (day === 1) Art.birds(g, 1 + t * 1.7); }, words(g, t) { caption(g, t, 0.7, len, name, 8, GOLD); lines.forEach((l, i) => caption(g, t, 1.2 + i * 1.6, i === lines.length - 1 ? len : 2.7 + i * 1.6, l, low, CREAM)); },
    });
  }

  // Attendre : l'heure file, les gens courent d'une place à l'autre, la lumière passe.
  function lapse(minutes, then) {
    const { day, min } = state, len = Math.min(3.2, 1.5 + minutes / 330);
    play({ len, end: then, speed: 9, hud: true, at: t => [day, Math.min(day < 3 ? 1799.9 : 1439.9, min + minutes * ease(t / (len - 0.3)))], view: t => [T.x - 24 + t * 8, T.y + 46], dark: t => 1 - t / 0.25, cues: Array.from({ length: Math.floor(len / 0.3) }, (_, i) => [i * 0.3 + 0.1, () => Sound.play('toc', 0.3)]), draw() {}, words(g, t) { caption(g, t, 0.1, len + 0.3, 'Le temps passe.', low, CREAM); } });
  }

  // Ce que l'heure apporte : le premier soir, la première averse, la brume du dernier jour.
  function hour(h) {
    if (OFF || mode !== 'play' || inside || fade || state.end || state.cur.suit || queue.length) return;
    const day = state.day, span = (a, b, len) => t => [day, mix(a, b, ease(t / len)) * 60];
    if (state.loop && day === 1 && h === 19 && first('soir')) {
      const wake = p => p ? 1 + Math.hypot(p.x - T.x, p.y - T.y) / 150 : 2.9;
      return play({ len: 4.4, still: true, art: [['soir', 2.5]], at: span(18.2, 19.1, 1.6), view: t => slide([T.x - 60, T.y + 30], [T.x + 40, T.y + 60], t / 4.4), dark: t => 1 - t / 0.4, doused: (t, p) => t < wake(p), cues: [1.4, 1.75, 2.1, 2.5, 2.9].map((at, i) => [at, () => { Sound.play('allume', 0.6); Sound.note('musicbox', [67, 71, 74, 79, 83][i], 0, 1, 0.6); }]), draw() {} });
    }
    if (day === 2 && h === 13 && Story.rain(state) && first('averse')) {
      return play({ len: 4.2, still: true, art: [['averse', 1.6]], at: span(12.2, 13.3, 2.6), view: t => slide([T.x + 30, T.y + 20], [T.x + 90, T.y + 70], t / 4.2), dark: t => 1 - t / 0.4, light: t => t > 1.7 && t < 2.3 ? (Math.floor(t * 14) % 3 ? 0.5 : 0) * (2.3 - t) / 0.6 : 0, cues: [[1.7, () => Sound.play('tonnerre')]], draw() {} });
    }
    if (day === 3 && (h === 13 && first('porte') || h === 20)) {
      const gate = h === 13, text = gate ? 'La brume a passé la porte nord.' : 'La brume est au bord de la place.';
      return play({ len: 4.6, still: true, art: [[gate ? 'porte' : 'place', 1.6]], at: gate ? span(8.5, 13, 3.8) : span(15, 20, 3.8), view: t => gate ? slide([488, 100], [470, 190], t / 4.6) : slide([T.x, T.y - 170], [T.x, T.y - 40], t / 4.6), dark: t => 1 - t / 0.4, mist: () => 1.8, cues: [[0.3, () => Sound.play('fog')]], draw() {}, words(g, t) { caption(g, t, 1.2, 4.6, text, low, CREAM); } });
    }
  }

  // Minuit : la brume passe d'un lieu à l'autre. Ce que tu as réparé garde sa lumière. Une touche va au lieu suivant.
  function minuit(lines, places, then) {
    const LONG = 3.3, n = lines.length, at = t => Math.min(n - 1, Math.floor(t / LONG)), part = t => t / LONG - at(t), stops = places.map(([p]) => place(p));
    play({
      len: n * LONG, still: true, song: 'brume', art: [['minuit', -1, LONG]], end: then, view: t => { const [x, y] = stops[at(t)], s = at(t) % 2 ? 1 : -1; return [x + (part(t) - 0.5) * 30 * s, y - 28]; }, dark: t => Math.max(1 - part(t) * LONG / 0.4, (part(t) * LONG - LONG + 0.3) / 0.3),
      front: t => at(t) ? 1 : mix(-0.25, 0.7, ease(part(t))), mist: t => places[at(t)][1] ? 1.05 + 0.25 * part(t) : 0.9 + 0.85 * ease((part(t) - 0.35) * 1.5), doused: t => !places[at(t)][1] && part(t) > 0.45,
      next() { const i = at(scene.t); if (i < n - 1) { scene.t = (i + 1) * LONG; return true; } },
      cues: [[0.1, () => Sound.play('fog')], ...places.map(([, warm], i) => [i * LONG + LONG * 0.45, () => i && Sound.note('harp', warm ? 74 : 50, 0, 1.6, 0.6)])],
      draw(g, t) { if (!places[at(t)][1]) return; const [x, y] = stops[at(t)], r = Math.round(74 + Math.sin(clock * 3) * 3); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 * ease(part(t) * 2.4); g.drawImage(halo('255,210,110'), Math.round(x - cam.x) - r, Math.round(y - 22 - cam.y) - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; },
      words(g, t) { caption(g, t, 0.3, LONG - 0.2, 'Minuit', 8, GOLD); const i = at(t); caption(g, t, i * LONG + 0.25, (i + 1) * LONG - 0.1, lines[i], low, CREAM); },
    });
  }

  // Le grelot tinte, et tout repart en arrière : l'horloge, la lumière, la pluie, les feuilles qui remontent à l'arbre.
  function retour([day, min], lines, then) {
    const from = (day - 1) * 1080 + Math.max(0, min - 360), S = 1.7, run = Math.max(lines.length * 1.5, 1.4 + from / 1000), len = S + run + 0.7;
    play({
      len, still: true, hud: true, end: then, art: [['retour', -1, S + 0.6]], start: () => ['old', 'tired'].forEach(k => Art.greatTree(k)), view: t => [T.x, T.y - 76 + 20 * ease(t / len)], dark: t => 1 - t / 0.3, light: t => Math.max(0, (t - len + 0.7) / 0.7),
      at: t => { const m = from * (1 - ease((t - S) / run)), d = Math.min(2, Math.floor(m / 1080)); return [d + 1, 360 + m - d * 1080]; }, back: t => t > S, mist: t => t < S ? 2 : 1.4,
      cues: [[0.2, () => Sound.play('grelot')], [0.7, () => Sound.play('grelot')], [1.2, () => Sound.play('grelot')], [S, () => Sound.play('rewind')]],
      draw(g, t) { [0.2, 0.7, 1.2].forEach(o => burst(g, T.x, T.y - 30, t - o, 12, 40)); if (t < S + 0.6) spark(g, T.x, T.y - 30, 1.2 + Math.sin(t * 13) * 0.2); }, words(g, t) { lines.forEach((l, i) => caption(g, t, S - 0.5 + i * 1.5, S + 1.1 + i * 1.5, l, low, CREAM)); },
    });
  }

  // ---------- La dernière nuit ----------
  // Chacun a sa place autour de toi, et la garde pour la ronde. Tibère joue au milieu.
  const HERE = [480, 452], ORDER = ['basile', 'rosalie', 'lison', 'hero', 'nestor', 'agathe', 'yvon', 'sibylle', 'maelle', 'bastien', 'odile', 'philemon', 'anselme', 'ursule', 'colombe', 'firmin', 'helene', 'mathis', 'gaspard'], ring = () => ORDER.filter(id => id === 'hero' || !Story.absent(state, id)), KEY = { maelle: 'fer', bastien: 'fer', tibere: 'chant', odile: 'chant', anselme: 'cloche', philemon: 'page', rosalie: 'lucioles', gaspard: 'maison', helene: 'maison', mathis: 'maison', basile: 'anis' };
  const warm = id => !KEY[id] || !!state.keep.mem[KEY[id]], FLAT = 0.41, STEPS = Array.from({ length: 241 }, (_, i) => i / 240 * 2 * Math.PI), LONG = STEPS.reduce((l, a, i) => [...l, i ? l[i - 1] + Math.hypot(Math.sin(a), Math.cos(a) * FLAT) : 0], []);
  const around = (u, rx) => { const want = (u - Math.floor(u)) * LONG[240]; let i = 1; while (LONG[i] < want) i++; const a = mix(STEPS[i - 1], STEPS[i], (want - LONG[i - 1]) / (LONG[i] - LONG[i - 1])); return [HERE[0] + Math.cos(a) * rx, HERE[1] + Math.sin(a) * rx * FLAT]; }; // u : la part du tour, à pas égaux même là où l'ellipse se resserre
  const seat = id => id === 'tibere' ? [452, 429] : around(ring().indexOf(id) / ring().length, warm(id) ? 110 : 134);
  const EYE = [HERE[0], HERE[1] - 6]; // d'où l'on regarde
  let eve = null; // { r : jusqu'où on voit, dans le blanc }
  const crowd = () => IDS.filter(id => !Story.absent(state, id)).map(id => actors[id]), face = (a, x, y) => { a.dir = facing(x - a.x, (y - a.y) * 1.4); };
  const sat = a => { [a.x, a.y] = seat(a.id); a.visible = true; a.roam = false; a.walk = 0; face(a, ...HERE); };
  function gather() { eve = { r: 40 }; [hero.x, hero.y] = HERE; hero.dir = 'down'; for (const a of crowd()) { a.path = null; if (OFF) sat(a); else a.visible = false; }
    for (const id of ['hero', ...IDS]) for (const d of ['down', 'right', 'left', 'up']) for (const up of [false, true]) toPaint.push([id === 'ursule' && state.keep.joy.lunettes ? 'ursule_nez' : id, d, { pose: 'leve', mood: 'joie', up }]); // les bras levés de la ronde, dessinés d'avance, un par image
  }
  // La brume cherche dans tout le village, ne trouve rien, et se referme sur la seule personne qui reste.
  function cherche(lines, then) {
    const TURN = 7.2, len = 11; play({
      len, still: true, smooth: true, song: 'brume', art: [['cherche', 6.4, len]], festive: t => 1 - ease((t - TURN + 2) / 2.4), end: then, start() { eve.r = 170; hero.mood = 'peur'; }, dark: t => 1 - t / 0.6, view: t => t < TURN - 1 ? slide([T.x, T.y - 210], [T.x, T.y - 74], t / 5.4) : slide([T.x, T.y - 74], EYE, (t - TURN + 1) / 2.2),
      front: t => mix(0.7, 1.3, ease(t / 6)), mist: t => 1 + 1.1 * ease(t / 7), tick() { const t = scene.t; eve.r = mix(170, 40, ease((t - TURN) / 3)); if (t > TURN + 1) hero.dir = t < TURN + 1.7 ? 'left' : t < TURN + 2.4 ? 'right' : 'down'; },
      cues: [[0.2, () => Sound.play('fog')], [TURN, () => Sound.play('fog')], [TURN + 1.4, () => Sound.play('vent', 0.8)], [TURN + 2.6, () => Sound.play('grelot')]], draw() {}, words(g, t) { lines.forEach((l, i) => caption(g, t, 0.7 + i * 2.4 + (i > 2 ? 0.2 : 0), i > 2 ? len : 2.9 + i * 2.4, l, low, i > 2 ? GOLD : CREAM)); },
    });
  }
  // Le quatrième matin.
  function matin(morning, wake, then) {
    eve = null; hero.mood = ''; wake();
    play({ len: 6, still: true, end: then, art: [['matin', 1.4]], dark: () => 0, light: t => 1 - t / 1.6, at: t => [3, mix(5.6, 9, ease(t / 5.4)) * 60], view: t => slide([T.x, T.y - 190], [hero.x, hero.y - 34], t / 5.8), cues: [[0.6, () => chime([60, 64, 67, 72, 76, 79])], [2.4, () => Sound.play('bell')]], draw(g, t) { Art.birds(g, 0.6 + t * 1.3); }, words(g, t) { caption(g, t, 0.9, 5.8, morning[0], 8, GOLD); caption(g, t, 2, 5.8, morning[1], low, CREAM); } });
  }
  // Les lanternes de ceux qui sont venus. Qui n'a pas pu dire ce qu'il avait à dire vient sans lumière.
  const lanterns = () => !eve ? [] : scene && scene.hands ? [[HERE[0], HERE[1] - 6, 120], [HERE[0], HERE[1] - 6, 74], ...crowd().filter(a => a.visible).map(a => [a.x, a.y - 12, 22])] : [[HERE[0], HERE[1] - 12, 44], ...crowd().filter(a => a.visible && warm(a.id)).map(a => [a.x, a.y - 12, a.id === 'mathis' ? 40 : 25])];
  const side = a => (a.dir === 'left' ? -8 : a.dir === 'right' ? 8 : a.id.length % 2 ? 9 : -9);
  const DOWN = Array.from({ length: 11 }, (_, i) => { const a = -0.75 + i / 10 * 4.64; return [HERE[0] + Math.cos(a) * 31, HERE[1] + 1 + Math.sin(a) * 12]; });
  function carry(g) {
    if (scene && scene.hands) { for (const [x, y] of [...DOWN].sort((a, b) => a[1] - b[1])) { const B = box(g), X = x - cam.x, Y = y - cam.y; B(X - 3, Y - 8, 6, 8, '#281830'); B(X - 1, Y - 11, 2, 3, '#281830'); B(X - 2, Y - 7, 4, 6, '#fff0a8'); B(X - 1, Y - 5, 2, 2, '#ffffff'); bright(g, x, y - 5, 20 + Math.sin(clock * 9 + x) * 1.5, 0.4); } return; }
    for (const a of crowd()) if (a.visible && warm(a.id) && a.id !== 'tibere') {
      const x = a.x + side(a), y = a.y - 11 + (a.roam && Math.sin(a.walk * 2) > 0 ? 1 : 0), X = Math.round(x - cam.x), Y = Math.round(y - cam.y), col = a.id === 'lison' ? '#d8ff90' : '#fff0a8', f = 1 + Math.sin(clock * 9 + a.x) * 0.06 + (a.flare || 0) * 0.9;
      if (a.dir !== 'up') { g.fillStyle = '#281830'; g.fillRect(X - 3, Y - 4, 6, 8); g.fillRect(X - 1, Y - 7, 2, 3); g.fillStyle = col; g.fillRect(X - 2, Y - 3, 4, 6); g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y - 1, 2, 2); }
      bright(g, x, y, (a.id === 'mathis' ? 28 : 17) * f, 0.42 + (a.flare || 0) * 0.5); bright(g, x, y, 7 * f, 0.6);
    }
  }

  // La cloche d'Anselme : la tour, puis trois endroits du village où quelqu'un lève la tête.
  function cloche(then) {
    const tower = [215, 138], far = IDS.map(id => actors[id]).filter(a => a.visible && Math.hypot(a.x - tower[0], a.y - tower[1]) > 260).sort((a, b) => a.x - b.x), who = [far[0], far[far.length >> 1], far[far.length - 1]].filter((a, i, l) => a && l.indexOf(a) === i), S = 2.4, E = 1.25;
    const stops = [...who.map(a => [a.x, a.y - 20]), place('clairiere')], at = t => Math.min(stops.length - 1, Math.floor((t - S) / E));
    play({
      len: S + stops.length * E, still: true, end: then, view: t => t < S ? [tower[0] + 40, tower[1] + 44] : stops[at(t)], dark: t => t < S ? 1 - t / 0.3 : cut(t - S - at(t) * E, 0, 0.16),
      cues: [[0.2, () => { Sound.play('bell'); bellRing = 3; }], ...who.map((a, i) => [S + i * E + 0.2, () => { a.act = { what: '!', t: clock }; a.dir = facing(tower[0] - a.x, tower[1] - a.y); }]), [S + 0.6, () => Sound.play('bell')], [S + E * 2.6, () => Sound.play('bell')]],
      draw(g, t) { g.strokeStyle = '#fff0b0'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1, away = t < S ? 0 : Math.hypot(stops[at(t)][0] - tower[0], stops[at(t)][1] - tower[1]) - 200; g.globalAlpha = (1 - u) * (t < S ? 0.7 : 0.4); g.beginPath(); g.arc(tower[0] - cam.x, tower[1] - cam.y, away + 8 + u * (t < S ? 150 : 420), 0, 7); g.stroke(); } g.globalAlpha = 1; },
    });
  }

  // Un rendez-vous : la caméra va se poser sur ceux qui se retrouvent, avant le premier mot.
  function open(cast, then) {
    const from = [cam.x + VW / 2, cam.y + VH / 2], to = [0, 1].map(i => cast.reduce((s, p) => s + [p.x, p.y - 16][i], 0) / cast.length);
    play({ len: 1.7, still: true, smooth: true, end: then, view: t => slide(from, to, t / 1.3), cues: [[0.1, () => [62, 69, 74].forEach((n, i) => Sound.note('harp', n, i * 0.16, 1, 0.6))]], draw() {} });
  }

  // La première fois qu'on reçoit un objet : on le lève au-dessus de sa tête.
  function item(id, then) {
    if (OFF || !first('objet:' + id)) return false; const { dir } = hero;
    play({
      len: 2, still: true, smooth: true, start() { hero.dir = 'down'; hero.pose = 'leve'; hero.mood = 'joie'; }, end() { hero.dir = dir; hero.pose = hero.mood = ''; then(); }, cues: [[0.15, () => Sound.play('item')]],
      draw(g, t) {
        black(g, 0.34 * unit(t / 0.3)); // tout s'assombrit, sauf toi
        const x = Math.round(hero.x - cam.x), y = Math.round(hero.y - cam.y - Art.tall('hero') - 6 - 5 * ease(t / 0.3)), im = Art.icons[id], glow = halo('255,210,110'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.9 * unit(t / 0.3); g.drawImage(glow, x - 44, y - 44, 88, 88); g.drawImage(glow, x - 22, y - 22, 44, 44); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; drawPerson(g, 'hero', hero, false); g.fillStyle = '#fff8d8';
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + clock * 0.9, r = 12 + Math.sin(clock * 7 + i) * 2; g.globalAlpha = unit(t / 0.4); for (let j = 0; j < 5; j++) g.fillRect(Math.round(x + Math.cos(a) * (r + j * 2)), Math.round(y + Math.sin(a) * (r + j * 2)), j < 2 ? 2 : 1, j < 2 ? 2 : 1); } g.globalAlpha = 1; g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2));
      },
      words(g, t) { caption(g, t, 0.2, 2.2, Story.ITEMS[id], low, GOLD); },
    });
    return true;
  }

  // Rester : un soir comme les autres. On est sur le banc, quelqu'un appelle, et on y va.
  function reste(then) {
    if (OFF) return then(); const bench = [384, 433], home = [hero.x, hero.y, hero.dir], CALL = 4, who = actors.odile;
    play({
      len: 8.4, still: true, art: [['reste', 5.4]], at: t => [3, mix(18.6, 19.7, ease(t / 4)) * 60], start() { [hero.x, hero.y, hero.dir, hero.sit] = [...bench, 'down', 1]; for (const a of crowd()) a.visible = a === who; [who.x, who.y, who.dir] = [330, 452, 'right']; who.dance = false; }, end() { [hero.x, hero.y, hero.dir] = home; hero.sit = 0; hero.walk = 0; placeActors(); then(); },
      view: t => slide([T.x, T.y - 120], [bench[0] - 6, bench[1] - 4], t / 3.2), dark: t => Math.max(1 - t / 0.6, (t - 7.4) / 0.9), cues: [[1.2, () => Sound.play('allume', 0.6)], [CALL, () => { who.act = { what: 'note', t: clock }; Sound.play('voix', 0.8); chime([67, 71, 74]); }], [CALL + 0.5, () => { hero.act = { what: '!', t: clock }; hero.sit = 0; hero.dir = 'left'; }], [6.8, () => Sound.play('bell')]],
      tick(dt) { const k = unit((scene.t - CALL - 1.2) / 2); if (!k) return; hero.x = mix(bench[0], who.x + 18, k); hero.y = mix(bench[1], who.y + 1, k); hero.walk = k < 1 ? hero.walk + dt * 8 : 0; }, draw() {},
    });
  }

  // Le départ, par la route du nord, comme on était venu. Sauf que cette fois, on t'accompagne jusqu'à la porte.
  function depart(then) {
    if (OFF) return then(); const gate = place('porte'), from = [484, 146], home = [hero.x, hero.y, hero.dir], TURN = 4.6, small = ['lison', 'nestor', 'mathis'];
    play({
      len: 9.4, still: true, art: [['depart', 5.4]], start() { [hero.x, hero.y] = from; hero.dir = 'up'; [...crowd()].sort((a, b) => small.includes(b.id) - small.includes(a.id)).forEach((a, i) => { const row = i < 9 ? 0 : 1; [a.x, a.y] = [484 + ((i % 9) - 4) * 17 + row * 8, 166 + row * 16 + (i % 3) * 2]; Object.assign(a, { dir: 'up', dance: false, roam: false, visible: true, path: null, walk: 0 }); }); },
      end() { [hero.x, hero.y, hero.dir] = home; hero.walk = 0; placeActors(); then(); }, view: t => slide([T.x, T.y - 90], [gate[0], gate[1] + 56], (t - 0.4) / 2.6), dark: t => Math.max(1 - t / 0.5, (t - 8.2) / 1),
      tick(dt) { const t = scene.t, k = t < TURN ? 0.55 * unit((t - 2.4) / 2) : 0.55 + 0.45 * unit((t - TURN - 1.9) / 1.8), go = k > 0 && k < 1 && (t < TURN - 0.2 || t > TURN + 1.9); hero.dir = t > TURN && t < TURN + 1.7 ? 'down' : 'up'; hero.x = mix(from[0], gate[0], k); hero.y = mix(from[1], gate[1] - 14, k); hero.walk = go ? hero.walk + dt * 7 : 0; },
      cues: [[1.5, () => Sound.play('bell')], [TURN - 0.3, () => { crowd().forEach((a, i) => { a.act = { what: i % 4 ? 'note' : 'coeur', t: clock + (i % 5) * 0.07 }; }); chime([67, 71, 74, 79]); }], [TURN + 0.7, () => { hero.act = { what: 'coeur', t: clock }; }], [TURN + 2.2, () => { ['lison', 'nestor'].forEach(id => { actors[id].act = { what: 'saut', t: clock }; }); Sound.play('bell'); }]], draw() {},
    });
  }

  // ---------- Au milieu d'un dialogue : ce que les mots montrent. Le texte s'arrête, l'image parle, puis on reprend. ----------
  const person = id => (id === 'hero' ? hero : inside && guests[id] || actors[id]), middle = ids => [0, 1].map(k => ids.reduce((s, id) => s + [person(id).x, person(id).y - 18][k], 0) / ids.length);
  function stage(g, dim, ids) { black(g, dim); for (const id of [...ids].sort((a, b) => person(a).y - person(b).y)) drawPerson(g, id, person(id), false); } // tout s'assombrit, sauf eux
  const bright = (g, x, y, r, a) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(halo('255,210,110'), Math.round(x - cam.x - r), Math.round(y - cam.y - r), Math.round(r * 2), Math.round(r * 2)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  const tint = (g, col, a) => { g.globalCompositeOperation = 'color'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }; // un souvenir : une seule couleur
  const NOTE = ['...ww', '...w.', '...w.', '.www.', '.www.'], shut = (t, len) => Math.max(1 - t / 0.35, (t - len + 0.35) / 0.35);

  const veilArt = {}; [veilArt.c, veilArt.g] = Art.mk(80, 90);
  // Une silhouette d'autrefois : la même personne, en ombre.
  const ghosts = {}; const ghost = (id, dir, pose) => ghosts[id + dir + pose] ||= (() => { const s = sprites[id][dir][pose], [c, g] = Art.mk(s.width, s.height); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#34305c'; g.fillRect(0, 0, s.width, s.height); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.28; g.drawImage(s, 0, 0); return c; })();
  const box = g => (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, lamp = (g, x, y, r, a, c = '255,200,110') => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = unit(a); g.drawImage(halo(c), Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };

  const SONG = [[71, 4, 2], [74, 6, 1], [69, 3, 3], [67, 2, 2], [69, 3, 1], [71, 4, 3], [71, 4, 2], [74, 6, 1], [72, 5, 2], [71, 4, 1], [69, 3, 4], [64, 0, 1], [66, 1, 1], [67, 2, 4]]; // la berceuse de music.js, note pour note : [hauteur, degré sur la portée, durée]
  const flakes = (g, t, n, fall = 0.2) => { const R = box(g); for (let i = 0; i < n; i++) R(World.hash(i, 61) * VW + Math.sin(t * 1.6 + i) * 8, ((World.hash(i, 62) + t * (fall + World.hash(i, 63) * 0.08)) % 1) * VH, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 4 ? '#e8ecff' : '#ffffff'); };
  const PLANS = {
    cloche,
    // L'hiver, sa lanterne va de porte en porte. À la sienne, personne n'a jamais frappé.
    tournee(then) {
      const STOP = ['moulin', 'forge', 'auberge'], N = 1.7, HOME = STOP.length * N, KNOCK = HOME + 2.3, len = HOME + 5.2, find = id => World.HOUSES.find(h => h.id === id), at = t => Math.min(3, Math.floor(t / N)), here = t => find(STOP[at(t)] || 'soins');
      play({
        len, still: true, empty: true, end: then, at: () => [1, 23.7 * 60], dark: t => Math.max(shut(t, len), cut(t, N), cut(t, N * 2), cut(t, HOME)), view: t => { const h = here(t); return [h.x + 14, h.y - 24]; },
        cues: [...STOP.flatMap((_, i) => [[i * N + 0.62, () => Sound.play('toc', 0.6)], [i * N + 0.8, () => Sound.play('toc', 0.6)], [i * N + 1, () => Sound.note('harp', [62, 65, 69][i], 0, 1.4, 0.8)]]), [HOME + 0.9, () => Sound.play('vent', 0.5)], [KNOCK, () => Sound.play('toc', 0.8)], [KNOCK + 0.22, () => Sound.play('toc', 0.8)], [KNOCK + 0.44, () => Sound.play('toc', 0.8)], [KNOCK + 1.1, () => chime([62, 65, 69, 74])]],
        draw(g, t) {
          const i = at(t), h = here(t), u = t - i * N, lights = Art.houses[h.id].lights.slice(0, 2), glow = k => { for (const [a, b] of lights) { bright(g, h.x + a, h.y + b, 30, k * 0.42); bright(g, h.x + a, h.y + b, 12, k * 0.4); } if (k) bright(g, h.x, h.y - 2, 34, k * 0.35); };
          tint(g, '#6070b8', 0.55); g.globalAlpha = 0.2; box(g)(0, 0, VW, VH, '#c8d4f8'); g.globalAlpha = 1;
          if (i < 3) { const k = unit(u / 0.55), x = h.x + mix(62, 9, k), y = h.y + 11; glow(unit((u - 0.95) / 0.2)); drawPerson(g, 'sibylle', { id: 'sibylle', x, y, dir: k < 1 ? 'left' : 'up', walk: u * 8, act: null }, k < 1); bright(g, x + 8, y - 13, 30, 0.6); bright(g, x + 8, y - 13, 8, 0.9); }
          else { // chez elle
            const k = unit(u / 0.7), v = unit((t - KNOCK + 0.95) / 0.85); if (u < 0.95) { const x = h.x + mix(54, 4, k); g.globalAlpha = 1 - unit((u - 0.75) / 0.2); drawPerson(g, 'sibylle', { id: 'sibylle', x, y: h.y + 10, dir: k < 1 ? 'left' : 'up', walk: u * 8, act: null }, k < 1); g.globalAlpha = 1; bright(g, x + 8, h.y - 3, 28, 0.7 * (1 - unit((u - 0.7) / 0.2))); }
            glow(unit((t - KNOCK - 0.95) / 0.35)); if (v) { const x = h.x - mix(74, 5, v), y = h.y + 12; drawPerson(g, 'hero', { x, y, dir: v < 1 ? 'right' : 'up', walk: u * 8, act: null }, v < 1); const X = Math.round(x - cam.x), Y = Math.round(y - cam.y); if (v < 1) { const R = box(g); R(X + 3, Y - 17, 11, 1, '#fff4d8'); R(X + 3, Y - 16, 11, 4, '#281830'); R(X + 4, Y - 16, 9, 3, '#e8e0f0'); for (let q = 0; q < 3; q++) R(X + 5 + q * 3 + Math.sin(t * 5 + q) * 1.4, Y - 21 - (t * 12 + q * 4) % 9, 1, 2, '#ffffff'); } }
          }
          flakes(g, t, 90);
        },
      });
    },
    // Le matin où la carriole est partie. Puis les matins d'après.
    carriole(then) {
      const GO = 2.8, D = 1.15, DAYS = 4, len = GO + D * DAYS + 1.6, day = t => Math.max(0, Math.floor((t - GO) / D)), P = [484, 152];
      const hour = t => t < GO ? 6.4 : t > GO + D * DAYS ? 7 : (6.6 + ((t - GO) % D) / D * 24) % 24, boy = { id: 'nestor', x: P[0] - 10, y: P[1], dir: 'up', walk: 0, act: null }, old = { id: 'yvon', x: P[0] + 13, y: P[1] - 1, dir: 'up', walk: 0, act: null };
      play({
        len, still: true, empty: true, end: then, at: t => [1, hour(t) * 60], dark: t => shut(t, len), view: () => [P[0] + 6, P[1] - 34],
        cues: [[0.4, () => { boy.act = { what: 'saut', t: clock }; Sound.play('toc', 0.4); }], [1.3, () => { boy.act = { what: 'saut', t: clock }; }], [2, () => Sound.note('flute', 74, 0, 1.6, 0.7)], ...Array.from({ length: DAYS }, (_, i) => [[GO + i * D + 0.12, () => { boy.act = { what: '?', t: clock }; Sound.note('flute', 71 - i * 2, 0, 0.7, 0.75 - i * 0.13); }], [GO + i * D + 0.55, () => { old.act = { what: '...', t: clock }; Sound.note('harp', 50, 0, 0.7, 0.5); }]]).flat(), [GO + D * DAYS + 0.5, () => { boy.act = { what: 'coeur', t: clock }; Sound.play('cot', 0.7); }]],
        draw(g, t) {
          const k = ease(t / 3.4), y = 128 - k * 92, s = Art.props.carriole, n = day(t), last = t > GO + D * DAYS; if (t < 3.4) { g.globalAlpha = 1 - unit((t - 2.2) / 1.1); g.drawImage(s.frames[0], Math.round(497 - s.ax - cam.x), Math.round(y - s.ay - cam.y + Math.sin(t * 16) * 0.6)); g.globalAlpha = 1; }
          boy.dir = last ? 'left' : 'up'; if (t > GO) { const q = ((t - GO) % D) / D; old.dir = !last && q > 0.42 ? 'right' : 'up'; if (!last && q < 0.42 && n < DAYS) boy.dir = 'right'; if (boy.act && t - GO > n * D + 1) boy.act = null; }
          drawPerson(g, 'nestor', boy, false); drawPerson(g, 'yvon', old, false); if (t > GO + D * 2) { const w = unit((t - GO - D * 2) / 2.4), hen = Art.hen.right[w < 1 ? Math.floor(t * 8) % 2 * 2 : 0]; g.drawImage(hen, Math.round(P[0] + 2 + Math.sin(w * 9) * 3 * (1 - w) - hen.width / 2 - cam.x), Math.round(mix(P[1] + 76, P[1] + 14, w) - hen.height - cam.y)); }
          tint(g, '#c89868', 0.42);
        },
      });
    },
    // Il a mis le couvert tous les soirs. La neige monte à la fenêtre, la bougie descend.
    couvert(then) {
      const N = 1.35, LAST = N * 4, len = LAST + 3.4, INK = '#20121c'; play({
        len, still: true, end: then, dark: t => Math.max(shut(t, len), cut(t, N, 0.18), cut(t, N * 2, 0.18), cut(t, N * 3, 0.18), cut(t, LAST, 0.4)), cues: [...[0, 1, 2, 3].flatMap(i => [[i * N + 0.35, () => Sound.play('toc', 0.5)], [i * N + 0.6, () => Sound.note('musicbox', [71, 74, 69, 67][i], 0, 1.3, 0.8)]]), [LAST + 0.6, () => Sound.play('vent', 0.5)], [LAST + 1.4, () => Sound.note('harp', 55, 0, 2, 0.7)]],
        draw(g, t) {
          const R = box(g), E = (x, y, a, b, c) => Art.ell(g, x, y, a, b, c), n = Math.min(4, Math.floor(t / N)), dawn = n > 3, u = t - n * N; R(0, 0, VW, VH, dawn ? '#5c5474' : '#3c2838'); for (let i = 0; i < 9; i++) { R(i * 44 - 6, 0, 43, 152, dawn ? (i % 2 ? '#686084' : '#625a7c') : i % 2 ? '#48303c' : '#442c3a'); R(i * 44 + 37, 0, 1, 152, INK); }
          // la fenêtre
          R(48, 34, 76, 72, INK); R(51, 37, 70, 66, '#7c5440'); R(55, 41, 62, 58, dawn ? '#f0dcd0' : '#2c3c6c'); if (!dawn) R(55, 41, 62, 18, '#1c2850'); else { R(55, 41, 62, 20, '#c8c8e8'); E(96, 66, 9, 9, '#fff8e0'); } for (let i = 0; i < 34; i++) R(55 + World.hash(i, 71) * 60, 41 + ((World.hash(i, 72) + t * 0.3) % 1) * 56, 2, 2, '#ffffff'); const snow = [6, 15, 25, 36, 42][n]; for (let x = 0; x < 62; x += 2) R(55 + x, 99 - snow + Math.sin(x * 0.2 + n) * 2, 2, snow - Math.sin(x * 0.2 + n) * 2, x % 6 ? '#e8ecfc' : '#d0d8f4'); R(84, 41, 3, 58, '#7c5440'); R(55, 68, 62, 3, '#7c5440'); R(44, 106, 84, 6, INK); R(46, 106, 80, 4, '#a07050');
          if (dawn) for (let q = 0; q < 26; q++) { g.globalAlpha = 0.05; R(118 + q * 6, 60 + q * 3.6, 60, 34, '#fff0d0'); } g.globalAlpha = 1;
          // lui
          const nod = !dawn && Math.sin(t * 2.2) > 0.4 ? 1 : 0, bow = dawn ? 5 : 0, X = 150, Y = 150; R(X - 24, Y - 62, 5, 70, INK); R(X - 23, Y - 62, 3, 70, '#6c4838'); for (let q = 0; q < 58; q++) { const w = q < 12 ? 9 + 14 * Math.sqrt(1 - ((12 - q) / 12) ** 2) : 23 - q * 0.05; R(X - w - 1, Y - 52 + q, w * 2 + 2, 1, INK); R(X - w, Y - 52 + q, w * 2, 1, '#c8bca8'); R(X - w, Y - 52 + q, 8 + Math.sin(q * 0.25) * 2, 1, '#9c8c80'); R(X + w - 7, Y - 52 + q, 7, 1, dawn ? '#dcd4c8' : '#e8d4b0'); if (q > 10) { R(X - 5, Y - 52 + q, 3, 1, '#7c5440'); R(X + 11, Y - 52 + q, 3, 1, '#8c6048'); } }
          const hx = X + 3 + bow, hy = Y - 66 + nod + bow; E(hx, hy, 14, 15, INK); E(hx, hy, 13, 14, '#dca888'); E(hx + 4, hy + 8, 11, 9, '#e0dce8'); E(hx - 5, hy + 1, 6, 9, '#e0dce8'); R(hx + 6, hy - 3, 4, dawn ? 1 : 3, '#2c1828'); R(hx - 15, hy - 11, 31, 4, INK); R(hx - 14, hy - 11, 29, 3, '#6c5440'); R(hx - 10, hy - 20, 21, 10, '#8c7054'); R(hx - 10, hy - 20, 21, 3, '#a88c6c');
          // la table : deux assiettes, une seule sale
          R(0, 152, VW, 3, INK); for (let y = 155; y < VH; y++) R(0, y, VW, 1, y % 12 === 0 ? '#4c2c24' : dawn ? '#94705c' : y < 159 ? '#a86c44' : '#7c4c34'); const plate = (x, y, full) => { E(x, y + 2, 30, 8, INK); E(x, y, 29, 7, '#c8c0d8'); E(x, y - 1, 25, 5, '#f8f4ff'); E(x, y - 1, 17, 3, full ? '#c87c3c' : '#e8e4f4'); }; plate(176, 172, 1); plate(282, 172, 0); for (const x of [240, 318]) { R(x, 166, 2, 16, '#b8b4c8'); } R(218, 166, 2, 16, '#b8b4c8');
          { const lift = dawn ? 0 : Math.max(0, Math.sin(t * 2.2)) * 7, S = [X - 4, Y - 34], C = [X + 6, Y + 6], H = [X + 25, Y + 9 - lift], tube = (a, b, r, c) => { for (let q = 0; q <= 14; q++) E(mix(a[0], b[0], q / 14), mix(a[1], b[1], q / 14), r, r, c); }; tube(S, C, 9, INK); tube(C, H, 8, INK); tube(S, C, 8, '#b4a894'); tube(C, H, 7, '#c8bca8'); tube([S[0] + 2, S[1] - 2], [C[0] + 2, C[1] - 3], 4, dawn ? '#dcd4c8' : '#e4d8c0'); E(H[0] + 7, H[1], 6, 5, INK); E(H[0] + 7, H[1], 5, 4, '#dca888'); if (!dawn) { R(H[0] + 8, H[1] - 5, 12, 2, '#b8b4c8'); E(H[0] + 21, H[1] - 4, 3, 2, '#e8e4f4'); } } // le bras posé sur la table
          if (!dawn) { const q = unit((u - 0.3) / 0.25); if (q < 1) { R(282 + 40 * (1 - q), 160 - 20 * (1 - q), 60, 9, '#c8bca8'); E(284 + 40 * (1 - q), 165 - 20 * (1 - q), 9, 5, '#dca888'); } } // la main pose l'assiette d'en face
          R(296, 104, 5, 48, '#58382c'); R(324, 104, 5, 48, '#58382c'); R(292, 100, 42, 7, INK); R(293, 100, 40, 5, '#7c5440'); // la chaise vide
          const wax = [26, 19, 12, 6, 2][n]; E(230, 170, 9, 3, INK); R(226, 170 - wax, 8, wax, '#f8ecd0'); R(226, 170 - wax, 2, wax, '#ffffff'); if (!dawn) { const f = Math.sin(t * 13) * 0.8; E(230 + f * 0.4, 166 - wax, 2.6, 4.6 + f, '#ffb040'); E(230 + f * 0.4, 167 - wax, 1.3, 2.6, '#fff8d0'); lamp(g, 230, 160 - wax, 150 + f * 3, 0.5); lamp(g, 230, 160 - wax, 60, 0.4); } else { for (let q = 0; q < 14; q++) R(230 + Math.sin(q * 0.7 + t * 2) * (q * 0.35), 164 - q * 3, 1, 2, 'rgba(230,226,240,' + (0.5 - q * 0.03) + ')'); lamp(g, 282, 168, 70, 0.55 * unit((u - 1) / 1.2), '255,236,200'); }
        },
      });
    },
    // Côte à côte au bord de l'eau. Le bouchon plonge, et personne ne le regarde.
    bouchon(then) {
      const len = 5.4, DIVE = 2.5, A = [366, 662], B = [386, 661], F = [306, 664]; play({
        len, still: true, empty: true, end: then, dark: t => shut(t, len), at: t => [state.day, mix(18.6, 19.3, t / len) * 60], view: t => slide([A[0] - 6, A[1] - 30], [F[0] + 26, F[1] - 26], (t - 0.6) / 3.4), cues: [[0.5, () => Sound.note('harp', 67, 0, 1.4, 0.7)], [1.2, () => Sound.note('harp', 71, 0, 1.4, 0.7)], [1.9, () => Sound.note('harp', 74, 0, 1.4, 0.7)], [DIVE, () => { Sound.play('plouf', 0.8); }], [DIVE + 0.9, () => chime([67, 71, 76, 79])]],
        draw(g, t) {
          drawPerson(g, 'yvon', { id: 'yvon', x: A[0], y: A[1], dir: 'right', walk: 0, act: null, pose: 'tendre' }, false); drawPerson(g, 'nestor', { id: 'nestor', x: B[0], y: B[1], dir: 'left', walk: 0, act: null, mood: 'joie' }, false);
          const R = box(g), down = t > DIVE && t < DIVE + 1.6, X = F[0] - cam.x, Y = F[1] - cam.y + (down ? 5 : Math.sin(t * 3) * 0.8); for (let i = 0; i <= 26; i++) { const k = i / 26; R(mix(A[0] - 12 - cam.x, X, k), mix(A[1] - 24 - cam.y, Y - 3, k) + Math.sin(k * Math.PI) * 9, 1, 1, '#f8f0dc'); } g.strokeStyle = '#d8f8ff'; g.lineWidth = 1; for (const o of [0, 0.35, 0.7]) { const u = (t - DIVE - o) / 1.5; if (u > 0 && u < 1) { g.globalAlpha = 1 - u; g.beginPath(); g.ellipse(X, Y, 3 + u * 26, 1 + u * 9, 0, 0, 7); g.stroke(); } } g.globalAlpha = 1; if (!down) { R(X - 2, Y - 4, 4, 3, '#f04848'); R(X - 2, Y - 1, 4, 2, '#ffffff'); }
        },
      });
    },
    // Trois crochets au mur. Le troisième attendait.
    bonnet(then) {
      const len = 6.2, HANG = 1.5, NIGHT = 3, INK = '#20121c'; play({
        len, still: true, end: then, dark: t => shut(t, len), cues: [[HANG, () => { Sound.play('frou', 0.6); Sound.note('harp', 60, 0, 1.6, 0.8); }], [NIGHT + 0.5, () => Sound.note('musicbox', 72, 0, 1.6, 0.8)], [NIGHT + 1.2, () => Sound.play('toc', 0.25)], [NIGHT + 1.7, () => { Sound.note('musicbox', 76, 0, 1.6, 0.8); Sound.note('harp', 67, 0.1, 1.6, 0.7); }]],
        draw(g, t) {
          const R = box(g), E = (x, y, a, b, c) => Art.ell(g, x, y, a, b, c), eve = ease((t - NIGHT + 0.5) / 1.2); for (let i = 0; i < 9; i++) { R(i * 46 - 10, 0, 45, VH, i % 2 ? '#8c5c3c' : '#946240'); R(i * 46 - 10, 0, 2, VH, '#b07c50'); R(i * 46 + 35, 0, 1, VH, '#4c2c20'); for (let q = 0; q < 7; q++) R(i * 46 - 2 + World.hash(i, q + 80) * 28, 12 + q * 30, 1, 18, '#7c4c34'); }
          R(50, 62, 284, 17, INK); R(51, 63, 282, 14, '#6c4030'); R(51, 63, 282, 3, '#a06c48'); const hook = x => { E(x, 70, 5, 5, INK); E(x, 70, 4, 4, '#a8a4b8'); R(x - 1, 72, 3, 12, '#686478'); R(x - 1, 82, 9, 3, '#686478'); R(x + 6, 78, 3, 6, '#a8a4b8'); }; hook(110); hook(192); hook(274);
          // un châle, un tout petit manteau
          for (const ink of [1, 0]) for (let x = -21; x <= 21; x++) { const a = Math.abs(x) / 21, top = 82 + a ** 1.6 * 30, end = 172 - (x > 0 ? x * 0.9 : -x * 0.25) + Math.sin(x * 0.55) * 2, f = Math.sin(x * 0.55 + 0.6); if (ink) { R(110 + x - 1, top - 1, 3, end - top + 2, INK); if (x % 3 === 0) R(110 + x - 1, end, 3, 8, INK); continue; } R(110 + x, top, 1, end - top, f > 0.45 ? '#cc6878' : f < -0.45 ? '#84344c' : '#a84c60'); for (let y = 104; y < end - 4; y += 17) R(110 + x, y + Math.sin(x * 0.55) * 1.5, 1, 3, f > 0.45 ? '#fcd8c8' : f < -0.45 ? '#b87c80' : '#e0a8a4'); if (x % 3 === 0) R(110 + x, end - 1, 1, 8, f > 0 ? '#fcd8c8' : '#c89090'); }
          for (const s of [-1, 1]) for (const ink of [1, 0]) for (let q = 0; q < 40; q++) { const x = 192 + s * (11 + q * 0.17), w = 5 - q * 0.02; R(x - w - ink, 92 + q - ink, w * 2 + ink * 2, 1 + ink * 2, ink ? INK : q > 34 ? '#f8e8c0' : s < 0 && q % 40 ? '#c88420' : '#a86818'); if (!ink) R(x - w, 92 + q, 3, 1, q > 34 ? '#ffffff' : '#e8a838'); }
          for (const ink of [1, 0]) for (let q = 0; q < 58; q++) { const w = q < 8 ? 6 + q * 0.75 : 12 + (q - 8) * 0.09; R(192 - w - ink, 84 + q - ink, w * 2 + ink * 2, 1 + ink * 2, ink ? INK : q > 53 ? '#f8e8c0' : '#e0a030'); if (!ink && q < 54) { R(192 - w, 84 + q, 4, 1, '#f8c850'); R(192 + w - 4, 84 + q, 4, 1, '#b87418'); R(192, 84 + q, 1, 1, '#a86818'); } } E(192, 86, 9, 5, INK); E(192, 86, 8, 4, '#f8e8c0'); R(190, 86, 4, 4, '#c88420'); for (const q of [18, 29, 40]) E(195, 84 + q, 1.6, 1.6, '#6c3c18'); for (const s of [-1, 1]) { R(192 + s * 7 - 4, 119, 8, 8, '#a86818'); R(192 + s * 7 - 3, 120, 6, 6, '#e8b040'); }
          // la place du bonnet : le bois y est resté plus clair
          g.globalAlpha = 0.5 * (1 - unit((t - HANG) / 0.3)); E(274, 104, 25, 25, '#c89464'); g.globalAlpha = 1; const cap = (x, y) => { E(x, y - 21, 7, 7, INK); E(x, y - 21, 6, 6, '#f8f4ff'); E(x - 2, y - 23, 2, 2, '#ffffff'); for (let q = 0; q < 25; q++) { const w = 23 * Math.sqrt(1 - ((25 - q) / 27) ** 2); R(x - w - 1, y - 17 + q, w * 2 + 2, 1, INK); R(x - w, y - 17 + q, w * 2, 1, q % 8 < 3 ? '#4888d0' : '#3064a8'); R(x - w, y - 17 + q, w * 0.4, 1, '#78b0e8'); } R(x - 27, y + 7, 54, 13, INK); for (let q = 0; q < 13; q++) R(x - 26 + q * 4, y + 8, 3, 11, q % 2 ? '#f0ecf8' : '#d0c8dc'); };
          const k = ease(t / HANG), sway = t > HANG ? Math.sin((t - HANG) * 5) * 4 * Math.exp(-(t - HANG) * 1.3) : 0, touch = unit((t - NIGHT - 1.4) / 0.4) * (1 - unit((t - NIGHT - 2.4) / 0.4)), x = 274 + (1 - k) * 34 + sway + touch * Math.sin(t * 7) * 1.5, y = 106 + (1 - k) * 74; cap(x, y);
          const hand = (hx, hy, s, sleeve) => { R(hx - 6 * s, hy + 8 * s, 13 * s, 130, INK); R(hx - 5 * s, hy + 9 * s, 11 * s, 130, sleeve); R(hx - 5 * s, hy + 9 * s, 3 * s, 130, 'rgba(255,255,255,.25)'); E(hx, hy + 4 * s, 8 * s, 8 * s, INK); E(hx, hy + 4 * s, 7 * s, 7 * s, '#f4c09c'); R(hx - 5 * s, hy - 6 * s, 3 * s, 9 * s, '#f4c09c'); R(hx - 1 * s, hy - 8 * s, 3 * s, 10 * s, '#f4c09c'); R(hx + 3 * s, hy - 6 * s, 3 * s, 9 * s, '#f4c09c'); };
          if (t < NIGHT - 0.4) { const back = ease((t - HANG - 0.3) / 0.8); hand(x + 14 - sway, y + 22 + back * 120, 1.7, '#8c5c9c'); }
          if (eve) { g.globalAlpha = 0.6 * eve; R(0, 0, VW, VH, '#1c1c50'); g.globalAlpha = 1; lamp(g, 274, 120, 130, 0.6 * eve); lamp(g, 300, 210, 120, 0.4 * eve); } if (touch || t > NIGHT + 0.9) { const up = ease((t - NIGHT - 0.9) / 0.6) * (1 - ease((t - NIGHT - 2.4) / 0.6)); if (up > 0) hand(268, 136 + (1 - up) * 100, 1, '#e8a838'); } // la nuit, une petite main
        },
      });
    },
    // La fenêtre d'Ursule. Quarante ans plus tard, le volet s'ouvre.
    volet(then) {
      const h = World.HOUSES.find(h => h.id === 'atelier'), [lx, ly] = Art.houses.atelier.lights[0], W = [h.x + lx, h.y + ly - 1], OPEN = 2.5, OUT = 4.4, len = 7.2; const she = t => { const k = unit((t - OUT) / 2.6); return [mix(h.x, h.x - 92, k), h.y + 7 + 16 * ease(k * 2)]; };
      play({
        len, still: true, away: true, empty: true, end: then, song: 'brume', dark: t => shut(t, len), doused: () => true, mist: () => 1.5, front: () => 1.1, view: t => slide([W[0] + 6, W[1] + 4], [h.x - 26, h.y - 18], (t - OUT + 0.8) / 1.8), clear: t => [mix(W[0], she(t)[0], unit((t - OUT + 0.5) * 2)), t < OUT ? W[1] + 6 : she(t)[1] - 14, 60 + 24 * unit(t - OPEN)],
        cues: [[0.4, () => Sound.play('grelot')], [1.5, () => Sound.play('grelot')], [OPEN, () => { Sound.play('porte'); chime([62, 67, 71]); }], [OUT - 0.2, () => { Vie.ajar('atelier', 1.6); Sound.play('porte'); }], ...[0.4, 0.9, 1.4, 1.9].map(a => [OUT + a, () => Sound.play('toc', 0.3)])],
        draw(g, t) {
          const X = Math.round(W[0] - cam.x), Y = Math.round(W[1] - cam.y), k = ease((t - OPEN) / 0.5), lamp = 0.35 + 0.65 * k, wide = Math.round(6 * (1 - k)), B = box(g); if (t > 0.9) { B(X - 6, Y - 8, 12, 13, k > 0.3 ? '#ffe08c' : '#a86c30'); if (k > 0.3) { B(X - 1, Y - 8, 1, 13, '#8c5030'); if (t < OUT - 0.4) { Art.ell(g, X, Y, 3, 3.4, '#38203c'); Art.ell(g, X, Y - 2.6, 3.6, 2, '#c8c0d8'); B(X - 4, Y + 3, 8, 3, '#38203c'); } } }
          for (const s of [-1, 1]) { const x = s < 0 ? X - 7 - Math.round(k * 5) : X + 1 + Math.round(k * 5) + (6 - wide > 5 ? 1 : 0), w = Math.max(3, wide || 3); B(x, Y - 9, w + 1, 15, '#201430'); B(x + 1, Y - 8, w - 1, 13, '#3c6c88'); for (let i = 0; i < 4; i++) B(x + 1, Y - 7 + i * 3, w - 1, 1, '#28485c'); }
          if (t > 0.9) { bright(g, W[0], W[1], 16 + 34 * k, lamp * unit((t - 0.9) * 2)); if (k) bright(g, W[0], W[1] + 26, 40, 0.35 * k); }
          if (t > OUT) { const [x, y] = she(t), walk = t < OUT + 2.6; drawPerson(g, 'ursule', { id: 'ursule', x, y, dir: walk && t < OUT + 0.35 ? 'down' : 'left', walk: t * 7, act: null }, walk); bright(g, x - 9, y - 11, 34, 0.9); bright(g, x - 9, y - 11, 11, 1); B(x - 11 - cam.x, y - 14 - cam.y, 4, 6, '#fff0a8'); }
          for (const at of [0.4, 1.5]) burst(g, W[0] - 70, W[1] + 34, t - at, 8, 16);
        },
      });
    },
    // Cinq coups, un pour chacun. À chaque coup, des gens sortent du blanc.
    cinq(then) {
      const E = 3.2, LINES = ['Un coup pour Armand, meunier.', 'Un coup pour Louis Vasseur.', 'Un coup pour Paul, son frère.', 'Un coup pour Jeanne, laitière.', 'Et un coup pour l\'enfant de la route.'], COME = [['ursule', 'odile', 'tibere'], ['maelle', 'bastien', 'basile'], ['rosalie', 'lison', 'sibylle'], ['yvon', 'nestor', 'agathe', 'colombe', 'firmin'], ['philemon', 'gaspard', 'helene', 'mathis']], R = [40, 66, 92, 118, 146, 186], len = E * 5 + 2.4;
      const when = {}; COME.forEach((ids, i) => ids.forEach((id, j) => { when[id] = i * E + 0.5 + j * 0.28 + (id === 'gaspard' ? 0.7 : 0); })); when.anselme = E * 5 - 0.6;
      const settle = () => { eve.r = R[5]; crowd().forEach(sat); hero.mood = ''; };
      play({
        len, still: true, smooth: true, song: 'silence', end() { settle(); then(); }, view: () => EYE,
        tick(dt) {
          const t = scene.t, n = Math.min(4, Math.floor(t / E)); eve.r = mix(R[n], R[n + 1], ease((t - n * E - 0.3) / 2)); if (t > E) hero.mood = '';
          for (const a of crowd()) { const u = (t - when[a.id]) / 2.3; if (u < 0) continue; const [x, y] = seat(a.id), k = 1 - (1 - unit(u)) ** 1.6, dx = x - HERE[0], dy = y - HERE[1]; a.visible = true; if (k >= 1) { if (a.roam) sat(a); continue; } a.roam = true; a.x = x + dx * 1.7 * (1 - k); a.y = Math.max(y + dy * 2.2 * (1 - k), a.id === 'tibere' || dy < 0 ? Math.min(y, 404) : 0); face(a, ...HERE); a.walk += dt * 7; }
          const here = crowd().filter(a => a.visible).sort((a, b) => when[b.id] - when[a.id])[0]; if (here && hero.dir !== facing(here.x - hero.x, here.y - hero.y)) hero.dir = facing(here.x - hero.x, here.y - hero.y);
        },
        cues: [0, 1, 2, 3, 4].flatMap(i => [[i * E + 0.15, () => { Sound.play('bell'); bellRing = 3; }], [i * E + 1.2, () => Sound.note('harp', [55, 59, 62, 67, 71][i], 0, 1.6, 0.8)]]),
        draw(g, t) { g.lineWidth = 1; g.strokeStyle = '#fff0b0'; for (let i = 0; i < 5; i++) for (const d of [0, 0.18]) { const u = (t - i * E - 0.15 - d) / 1.7; if (u <= 0 || u >= 1) continue; g.globalAlpha = (1 - u) * 0.5; g.beginPath(); g.arc(-60, -40, 40 + u * 460, 0, 7); g.stroke(); } g.globalAlpha = 1; },
        words(g, t) { LINES.forEach((l, i) => caption(g, t, i * E + 0.25, (i + 1) * E + (i > 3 ? 1.8 : 0), l, low, i > 3 ? GOLD : CREAM)); },
      });
    },
    // Ton nom passe de l'un à l'autre. Il a quatorze notes : c'est la berceuse. Quand il a fait le tour, la brume n'a plus rien à prendre.
    nom(then) {
      const AT = SONG.map((n, i) => 0.9 + SONG.slice(0, i).reduce((s, m) => s + m[2], 0) * 0.23), HIT = 8.6, len = 13, names = ring().filter(id => id !== 'hero'), who = i => actors[names[(i * 5 + 1) % names.length]], wake = () => { state.end = true; };
      const path = t => { const i = AT.findLastIndex(a => t >= a); if (i < 0 || t > AT[13] + 1) return null; const a = i ? who(i - 1) : hero, b = who(i), k = ease((t - AT[i]) / Math.min(0.42, i < 13 ? (AT[i + 1] - AT[i]) * 0.9 : 0.42)); return [mix(a.x, b.x, k), mix(a.y, b.y, k) - 24 - Math.sin(k * 3.14) * 14]; };
      play({
        len, still: true, smooth: true, song: 'silence', festive: t => ease((t - HIT - 0.7) / 1.6), end() { wake(); for (const a of crowd()) a.flare = 0; then(); }, view: t => slide(EYE, [T.x, T.y - 70], (t - 7) / 2.4),
        front: t => mix(1.3, 0.75, ease((t - 1) / 7.4)), mist: () => 2, light: t => Math.max(0, 1 - Math.abs(t - HIT - 0.3) / 0.45) * 0.95, tick() { const t = scene.t; eve.r = 186 + 40 * ease(t / 7); AT.forEach((at, i) => { const a = who(i); a.flare = Math.max(0, 1 - Math.abs(t - at - 0.3) / 0.5); }); },
        cues: [...SONG.map(([n], i) => [AT[i], () => { Sound.note('harp', n, 0, 1.3, 0.9); Sound.note('musicbox', n + 12, 0.02, 1.2, 0.5); const a = who(i); a.act = { what: i % 3 ? 'note' : 'coeur', t: clock }; }]), [AT[13], () => Sound.note('harp', 55, 0, 2.4, 0.8)], [HIT, () => { Sound.play('bell'); chime([55, 62, 67, 71, 74, 79, 83, 86]); }], [HIT + 0.3, wake], [HIT + 1.3, () => Sound.play('memory')]],
        draw(g, t) { trail(g, path, t, 1.1); const k = ease((t - HIT + 0.5) / 2) * (1 - 0.6 * ease((t - HIT - 1.5) / 2)); if (k > 0) bright(g, T.x, T.y - 96, 40 + k * 240, 0.8 * k); Art.BUDS.forEach(([x, y], i) => { if (state.keep.mem[Object.keys(Story.MEMORIES)[i]]) burst(g, T.x - 106 + x, T.y - 186 + y, t - HIT - i * 0.12, 16, 44); }); },
        words(g, t) { caption(g, t, 0.5, 3.8, 'Ton nom fait le tour de la place.', low, CREAM); caption(g, t, 4, 7.4, 'Chacun l\'essaie, tout bas, pour ne plus l\'oublier.', low, CREAM); caption(g, t, HIT + 0.8, len, 'La brume n\'a plus rien à prendre.', low, GOLD); },
      });
    },
    // On raconte qu'au nord, un village danse sous un tilleul.
    ronde(then) {
      const len = 25, TAKE = 3.2, JOIN = 5, LIFT = [[10.6, 11.9], [16.4, 17.7]], ring = ORDER.filter(id => (id === 'hero' || !Story.absent(state, id)) && (id === 'hero' || id === 'lison' || warm(id))), n = ring.length, rx = Math.max(62, n * 5.4); let phi = 0; const sleeve = id => { const l = Art.LOOKS[id]; return l.bare ? l.skin : l.top; };
      const slot = (id, a = phi) => around(ring.indexOf(id) / n + a, rx * squeeze); let squeeze = 1; const lifted = t => LIFT.find(([a, b]) => t > a && t < b), body = id => (id === 'hero' ? hero : actors[id]);
      const tidy = () => { for (const a of [hero, ...crowd()]) { a.pose = a.mood = ''; a.roam = false; } hero.walk = 0; };
      play({
        len, still: true, smooth: true, hands: true, song: 'epilogue', start() { state.end = true; for (const a of crowd()) if (!ring.includes(a.id)) sat(a); }, end() { tidy(); then(); }, light: t => (t - len + 1.2) / 1.1,
        view: t => t < 17 ? slide([T.x, T.y - 70], EYE, t / 2.6) : slide(EYE, [T.x, T.y - 128], (t - 17.5) / 6.5),
        tick(dt) {
          const t = scene.t, up = lifted(t), go = up ? 0 : ease((t - 1.6) / 1.6); phi += dt * 0.052 * go; squeeze = 1 - (up ? 0.24 * Math.sin(unit((t - up[0]) / (up[1] - up[0])) * Math.PI) : 0);
          for (const id of ring) {
            const a = body(id), [x, y] = slot(id), [u, v] = slot(id, phi + 0.01); let px = x, py = y; const pull = id === 'hero' ? ease((t - JOIN + 1.1) / 1.5) : id === 'lison' ? 1 - ease((t - TAKE + 1.2) / 1.1) + ease((t - JOIN + 1.1) / 1.5) : 1;
            if (pull < 1) { const c = id === 'hero' ? HERE : [HERE[0] + 15, HERE[1] + 2]; px = mix(c[0], x, unit(pull)); py = mix(c[1], y, unit(pull)); }
            const moved = Math.hypot(px - a.x, py - a.y) > 0.02; if (pull < 1 && moved) face(a, px + (px - a.x) * 40, py + (py - a.y) * 40); else if (pull < 1) a.dir = id === 'hero' ? 'right' : 'left'; else if (up) face(a, ...HERE); else if (go > 0.1) a.dir = facing(u - x, v - y); else face(a, ...HERE);
            a.x = px; a.y = py; a.visible = true; const step = moved && !up; if (id !== 'hero') a.roam = step; a.walk = step ? a.walk + dt * 6 : 0; a.pose = up ? 'leve' : ''; a.mood = up || id === 'lison' || id === 'hero' && t > TAKE ? 'joie' : ''; a.flare = 0;
          }
        },
        cues: [[TAKE - 1.2, () => { actors.lison.act = { what: 'saut', t: clock }; }], [TAKE, () => { hero.act = { what: 'coeur', t: clock }; Sound.play('item'); }], ...LIFT.map(([a]) => [a + 0.25, () => { for (const id of ring) body(id).act = { what: ring.indexOf(id) % 3 ? 'saut' : 'note', t: clock }; chime([67, 71, 74, 79, 83]); }]), [21, () => Sound.play('bell')]],
        draw(g, t) { // les mains
          if (t < 1.6 || lifted(t)) return; for (let i = 0; i < n; i++) {
            const a = body(ring[i]), b = body(ring[(i + 1) % n]), left = a.x < b.x, [l, r] = left ? [a, b] : [b, a], [li, ri] = left ? [ring[i], ring[(i + 1) % n]] : [ring[(i + 1) % n], ring[i]], gap = r.x - l.x; if (gap < 13 || gap > 34 || Math.abs(l.y - r.y) > 14) continue;
            for (let x = 5; x <= gap - 5; x++) { const k = x / gap, X = Math.round(l.x + x - cam.x), Y = Math.round(mix(l.y, r.y, k) - 13 + Math.sin(k * Math.PI) * 3 - cam.y), hand = Math.abs(k - 0.5) * gap < 2.6; g.fillStyle = '#281434'; g.fillRect(X, Y - 1, 1, 5); g.fillStyle = hand ? Art.LOOKS[k < 0.5 ? li : ri].skin : sleeve(k < 0.5 ? li : ri); g.fillRect(X, Y, 1, 3); g.fillStyle = 'rgba(40,16,72,.3)'; g.fillRect(X, Y + 2, 1, 1); }
          }
        },
        words(g, t) { caption(g, t, 5.6, 10.4, 'On raconte qu\'au nord, un village danse sous un tilleul.', low, CREAM); caption(g, t, 12.2, 16.2, 'C\'est vrai.', low, GOLD); caption(g, t, 18.2, 24, 'Tu y étais.', low, GOLD); },
      });
    },
    // La table, la soupe, le livre ouvert, la lampe. Un bras. Puis plus rien, qu'une lueur au ras du sol.
    lampe(then) {
      const HIT = 2.7, len = 5.6; play({
        len, still: true, end: then, dark: t => shut(t, len), cues: [[0.3, () => Sound.note('musicbox', 74, 0, 1.4, 0.6)], [1.2, () => Sound.note('musicbox', 71, 0, 1.4, 0.6)], [HIT - 0.3, () => Sound.play('frou')], [HIT, () => { Sound.play('toc'); [90, 97, 93, 101].forEach((n, i) => Sound.note('musicbox', n, i * 0.03, 0.4, 0.9)); }], [HIT + 1, () => Sound.play('crepite')], [HIT + 1.5, () => Sound.play('crepite')], [HIT + 2, () => Sound.play('crepite')]],
        draw(g, t) {
          const R = box(g), E = (x, y, a, b, c) => Art.ell(g, x, y, a, b, c), k = unit((t - HIT) / 0.3), arm = ease((t - HIT + 0.55) / 0.6); R(0, 0, VW, VH, '#120a18');
          if (k < 1) {
            for (let i = 0; i < 5; i++) { const Y = 112 + i * i * 3 + i * 9; R(0, Y, VW, 60, i % 2 ? '#6c4028' : '#7c4c30'); R(0, Y, VW, 1, '#a86c40'); for (let q = 0; q < 6; q++) R(World.hash(q, i) * VW, Y + 4 + q * 3, 40, 1, '#5c3422'); } R(0, 110, VW, 3, '#381c18');
            const push = k * 60, bx = 118 + push, lx = 214 + push * 0.8; E(bx, 158, 34, 9, 'rgba(24,8,16,.5)'); for (let q = 0; q < 20; q++) { const w = 31 - q * q * 0.055; R(bx - w, 136 + q, w * 2, 1, q < 3 ? '#f0e4cc' : q % 6 ? '#c8a888' : '#a88468'); } E(bx, 137, 31, 8, '#f8ecd8'); E(bx, 137, 27, 6, '#a06830'); E(bx - 5, 136, 15, 3, '#c89050'); for (let i = 0; i < 5; i++) R(bx - 12 + i * 6, 136 + i % 2, 4, 1, '#e0b878'); // la peau sur la soupe
            g.save(); g.translate(300 + push * 0.5, 160); g.transform(1, 0, -0.25, 1, 0, 0); R(-42, -14, 84, 26, '#3c2030'); R(-40, -15, 39, 24, '#f4e8cc'); R(1, -15, 39, 24, '#fff4dc'); for (let i = 0; i < 6; i++) { R(-36, -12 + i * 3, 30 - i % 3 * 5, 1, '#8c7468'); R(6, -12 + i * 3, 30 - i % 2 * 7, 1, '#8c7468'); } g.restore();
            g.save(); g.translate(lx, 150); g.rotate(k * 1.1); E(0, 1, 24, 6, 'rgba(24,8,16,.5)'); R(-17, -8, 34, 8, '#2c1c14'); R(-16, -8, 32, 6, '#c08838'); R(-16, -8, 32, 2, '#f8d880'); E(0, -15, 14, 9, '#2c1c14'); E(0, -15, 13, 8, '#a87030'); E(-4, -18, 6, 3, '#f0c060'); R(-7, -27, 14, 6, '#70481c'); g.globalAlpha = 0.32; for (let q = 0; q < 44; q++) { const w = q < 14 ? 6 + Math.sin(q / 14 * 1.57) * 6 : 12 - (q - 14) * 0.2; R(-w, -27 - q, w * 2, 1, '#d8ecff'); R(-w + 1, -27 - q, 2, 1, '#ffffff'); } g.globalAlpha = 1; const f = Math.sin(t * 13) * 1.5; E(0, -36, 5, 9 + f, '#ffa030'); E(0, -34, 3.4, 6 + f * 0.6, '#fff0a0'); g.restore();
            lamp(g, lx + k * 30, 112 + k * 30, 170 + f, 0.5 * (1 - k)); lamp(g, lx + k * 30, 112 + k * 30, 40 + f, 0.45 * (1 - k)); for (let x = 0; x < VW; x += 4) { const a = Math.min(0.75, Math.abs(x - lx) / 300); g.fillStyle = 'rgba(18,8,26,' + a.toFixed(2) + ')'; g.fillRect(x, 0, 4, VH); }
            if (arm > 0) { const x = -240 + arm * 420; for (let q = 0; q < 52; q++) R(x - 260, 104 + q, 236 + (q % 13 > 8 ? 3 : 0), 1, q < 2 || q > 49 ? '#0c0612' : q < 12 ? '#6c5c48' : q < 34 ? '#4c4038' : '#30262c'); for (const q of [40, 92, 150]) for (let i = 0; i < 30; i++) R(x - q + Math.sin(i / 6) * 4, 112 + i, 3, 1, '#30262c'); R(x - 26, 101, 13, 58, '#0c0612'); R(x - 25, 102, 11, 56, '#5c4c40'); R(x - 25, 102, 11, 9, '#84705c'); for (let q = 0; q < 34; q++) R(x - 14, 113 + q, 22, 1, q < 9 ? '#d89c70' : q < 24 ? '#b47850' : '#845038'); E(x + 24, 131, 27, 23, '#0c0612'); E(x + 24, 131, 25, 21, '#a46c48'); E(x + 20, 122, 19, 10, '#dca074'); for (let i = 0; i < 4; i++) { E(x + 41, 117 + i * 10, 11, 6, '#5c3424'); E(x + 40, 116 + i * 10, 10, 5, i < 2 ? '#dca074' : '#a87050'); } E(x + 14, 143, 17, 7, '#5c3424'); E(x + 13, 142, 16, 6, '#c08860'); }
          } else { const u = unit((t - HIT - 0.8) / 1.4), f = Math.sin(clock * 11) * 6 + Math.sin(clock * 23) * 3; lamp(g, 250, 226, 40 + u * 130 + f, u * 0.9, '255,130,50'); lamp(g, 250, 222, 20 + u * 40 + f, u, '255,200,110'); }
          if (k > 0 && k < 1) { g.globalAlpha = k; R(0, 0, VW, VH, '#120a18'); g.globalAlpha = 1; }
        },
      });
    },
    // Un matin de brume, un enfant sur une borne. Quelqu'un vient, avec un agneau.
    agneau(then) {
      const len = 6.6, STOP = 3.9; let back = null; const paint = () => back ||= (() => { const [c, g] = Art.mk(VW, VH), R = box(g); for (let y = 0; y < VH; y++) { const u = Math.min(1, Math.floor(y / 4) * 4 / 132 + (y % 4 === 3 ? 0.03 : 0)), c = [[152, 148, 200], [206, 184, 208], [248, 220, 188]], i = u < 0.55 ? 0 : 1, v = i ? (u - 0.55) / 0.45 : u / 0.55; R(0, y, VW, 1, `rgb(${c[i].map((a, q) => Math.round(a + (c[i + 1][q] - a) * v))})`); } for (const [n, base, col] of [[17, 104, '#b8a8c4'], [13, 114, '#948aae'], [9, 126, '#6c6292']]) for (let i = 0; i < n; i++) { const x = (i + World.hash(i, n) * 0.8) * VW / n, h = 40 + World.hash(i, n + 1) * 34 + (17 - n) * 2; for (let q = 0; q < h; q++) { const w = q / h * (9 + (17 - n)) * (0.7 + (q % 9) / 22); R(x - w, base - h + q, w * 2, 1, col); } } R(0, 124, VW, 100, '#8c9878'); for (let i = 0; i < 170; i++) R(World.hash(i, 21) * VW, 128 + World.hash(i, 22) * 80, 4, 1, i % 2 ? '#a4b08c' : '#747f68'); for (let y = 126; y < VH; y++) { const w = 10 + (y - 126) * 0.8, x = 150 + (y - 126) * 0.9; R(x - w, y, w * 2, 1, '#c4a888'); R(x - w, y, 2, 1, '#a08468'); R(x + w - 2, y, 2, 1, '#a08468'); } return c; })();
      const man = (g, x, y, t, walk) => { const R = box(g), E = (a, b, c, d, col) => Art.ell(g, x + a, y + b, c, d, col), s = walk ? Math.sin(t * 7) * 4 : 0, b = walk ? Math.abs(Math.sin(t * 7)) : 0; R(x - 7 + s, y - 12, 7, 12, '#4c3428'); R(x + 1 - s, y - 12, 7, 12, '#3c2820'); y -= b; for (let q = 0; q < 34; q++) { const w = 9 + q * 0.2; R(x - w - 1, y - 44 + q, w * 2 + 2, 1, '#38283c'); R(x - w, y - 44 + q, w * 2, 1, q % 7 ? '#d8ccb8' : '#bcac98'); R(x - w, y - 44 + q, 4, 1, '#a89884'); } E(0, -52, 9, 10, '#38283c'); E(0, -52, 8, 9, '#e8b48c'); E(0, -46, 8, 7, '#8c6444'); R(x - 5, y - 53, 2, 2, '#38283c'); R(x + 4, y - 53, 2, 2, '#38283c'); R(x - 12, y - 60, 25, 3, '#6c5440'); R(x - 8, y - 66, 16, 7, '#8c7054'); // le bonnet du meunier
        E(2, -30, 14, 8, '#5c5068'); E(2, -31, 13, 7, '#ffffff'); for (let i = 0; i < 7; i++) E(-7 + i * 3, -34 + i % 2 * 3, 3, 3, i % 2 ? '#f0ecf8' : '#ffffff'); const nod = Math.sin(t * 3) > 0.6 ? -2 : 0; E(16, -36 + nod, 6, 5, '#5c5068'); E(16, -36 + nod, 5, 4, '#f8e8e0'); R(x + 11, y - 40 + nod, 4, 3, '#e0c0c0'); R(x + 18, y - 37 + nod, 1, 2, '#281838'); R(x - 12, y - 30, 7, 6, '#e8b48c'); R(x + 5, y - 26, 8, 5, '#e8b48c'); R(x - 1, y - 40, 3, 5, '#a87838'); };
      const boy = (g, x, y, up, t) => { const R = box(g), h = up ? 0 : 5; if (up) { R(x - 5, y - 9, 4, 9, '#5c4438'); R(x + 1, y - 9, 4, 9, '#5c4438'); } else { R(x - 12, y - 10, 9, 4, '#5c4438'); R(x - 13, y - 10, 4, 9, '#5c4438'); } const Y = y - h; R(x - 7, Y - 21, 14, 14, '#38283c'); R(x - 6, Y - 20, 12, 12, '#6c60a8'); Art.ell(g, x, Y - 27, 8, 8, '#38283c'); Art.ell(g, x, Y - 27, 7, 7, '#f8c8a0'); Art.ell(g, x + 1, Y - 31, 8, 5, '#343c84'); R(x - 5, Y - 27, 2, 2, '#281838'); if (up) R(x - 13, Y - 21 + Math.sin(t * 2), 8, 4, '#f8c8a0'); };
      play({
        len, still: true, end: then, dark: t => shut(t, len), cues: [[0.3, () => Sound.play('vent', 0.7)], ...[0.8, 1.35, 1.9, 2.45, 3, 3.5].map(a => [a, () => Sound.play('toc', 0.25)]), ...[[STOP + 0.2, 67], [STOP + 0.6, 71], [STOP + 1, 74], [STOP + 1.6, 79]].map(([a, n]) => [a, () => Sound.note('flute', n, 0, 1.2, 0.7)])],
        draw(g, t) {
          const u = unit(t / STOP), e = 1 - (1 - u) * (1 - u) * 0.4 - (1 - u) * 0.6, x = 108 + e * 104, y = 136 + e * 32; g.drawImage(paint(), 0, 0); lamp(g, 92, 60, 60 + t * 7, 0.35 + t * 0.04, '255,226,180'); Art.ell(g, 92, 60, 12, 12, '#fff4d8'); const R = box(g);
          R(289, 152, 24, 23, '#5c5470'); R(290, 151, 22, 22, '#a8a0b8'); R(290, 151, 22, 3, '#d0c8d8'); { const up = ease((t - STOP - 0.4) / 0.7); boy(g, 300 - up * 44, up ? 160 + up * 12 : 160, up > 0, t); } Art.ell(g, x, y + 1, 14, 4, 'rgba(60,48,80,.4)'); const [c, q] = [veilArt.c, veilArt.g]; q.clearRect(0, 0, 80, 90); man(q, 36, 84, t, t < STOP); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.95 * (1 - ease((t - 0.6) / 2.8)); q.fillStyle = '#c4b8cc'; q.fillRect(0, 0, 80, 90); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; g.globalAlpha = unit(t / 1.2); g.drawImage(c, Math.round(x - 36), Math.round(y - 84)); g.globalAlpha = 1;
          for (let i = 0; i < 15; i++) { const s = 0.7 - 0.09 * t + (i % 3) * 0.1, X = (World.hash(i, 31) * 520 + t * (8 + i % 5 * 5)) % 520 - 70; g.globalAlpha = Math.max(0.12, s * 0.7); g.drawImage(halo('226,216,232'), Math.round(X - 60), Math.round(104 + World.hash(i, 32) * 66 - 30), 130, 60); } g.globalAlpha = 1;
        },
      });
    },
    // Ce qu'il voit, lui, quand il ouvre une lettre. Les signes ne tiennent pas en place. Il ne reconnaît que le petit pain dessiné en bas.
    signes(then) {
      const len = 6, MARKS = Array.from({ length: 120 }, (_, i) => { const row = Math.floor(i / 15); return { x: 122 + i % 15 * 9.6 + World.hash(i, 41) * 3, y: 46 + row * 12, k: i, gap: World.hash(i, 42) > 0.86 || row === 7 && i % 15 > 7 }; });
      play({
        len, still: true, end: then, dark: t => shut(t, len), cues: [[0.3, () => Sound.play('page')], [1.3, () => Sound.play('frou', 0.6)], [2, () => Sound.play('frou', 0.6)], [2.8, () => Sound.play('frou', 0.5)], [4, () => { Sound.note('musicbox', 76, 0, 1.4, 0.8); Sound.note('musicbox', 79, 0.2, 1.4, 0.8); }], [5, () => Sound.play('toc', 0.5)]],
        draw(g, t) {
          const R = box(g), k = ease((t - 1.1) / 1.6), gone = unit((t - 3.1) / 0.9); R(0, 0, VW, VH, '#1c1018'); lamp(g, 330, 30, 210 + Math.sin(clock * 9) * 6, 0.5, '255,130,60'); lamp(g, 192, 120, 170, 0.3, '255,190,120');
          R(103, 20, 178, 190, '#0c060c'); R(106, 22, 172, 190, '#f4e4c0'); R(106, 22, 172, 2, '#fff8e0'); R(190, 22, 3, 190, '#dcc49c'); for (let i = 0; i < 60; i++) R(108 + World.hash(i, 43) * 166, 26 + World.hash(i, 44) * 180, 3, 1, '#e8d4ac'); R(106, 116, 172, 1, '#dcc49c');
          for (const m of MARKS) { if (m.gap) continue; const a = m.k * 2.4 + t * (1 + m.k % 3 * 0.5), d = k * (16 + m.k % 7 * 8), x = m.x + Math.cos(a) * d, y = m.y + 4 + Math.sin(a) * d * 0.7 + gone * gone * 30; g.globalAlpha = 1 - gone; g.fillStyle = k > 0.3 ? '#5c3040' : '#3c2838'; const s = Math.floor(World.hash(m.k, k > 0.4 ? Math.floor(t * 7) : 1) * 6); for (const [px, py] of [[[0, 0], [1, 1], [2, 0], [3, 2]], [[0, 2], [1, 0], [2, 2], [4, 1]], [[1, -2], [1, -1], [1, 0], [1, 1], [2, 2]], [[0, 1], [1, 0], [2, 1], [1, 2], [3, 1]], [[0, 0], [0, 1], [0, 2], [2, 0], [2, 3], [2, 4]], [[0, 1], [1, 1], [2, 1], [4, 0], [5, 1]]][s]) g.fillRect(Math.round(x) + px * 1.5 | 0, Math.round(y + py * 1.5), 2, 2); } g.globalAlpha = 1;
          const glow = unit((t - 3.8) / 0.6); lamp(g, 192, 172, 46, glow * 0.55, '255,190,90'); const ink = '#5c3040'; for (let q = -18; q <= 18; q++) { const top = Math.round(Math.sqrt(1 - q * q / 340) * 12); R(192 + q, 178 - top, 1, 1, ink); R(192 + q, 178 + (Math.abs(q) > 15 ? -1 : 2), 1, 1, ink); } R(173, 172, 1, 6, ink); R(211, 172, 1, 6, ink); for (const q of [-9, 0, 9]) for (let i = 0; i < 6; i++) R(190 + q + i * 0.7, 170 + i, 1, 1, ink);
          for (const s of [-1, 1]) { const x = s < 0 ? 100 : 284, y = 152 + Math.sin(t * 1.7) * 1.5 + (t > 2 && t < 3.4 ? Math.sin(clock * 38) : 0); for (let q = 0; q < 70; q++) { const w = 26 + q * 0.5; const e = Math.sin(q / 11) * 2; R(s < 0 ? x - 200 : x + 21 - w + e, y + q, s < 0 ? 178 + w - e : 260, 1, '#180c10'); R(s < 0 ? x - 200 : x + 23 - w + e, y + q, s < 0 ? 176 + w - e : 260, 1, q < 5 ? '#c08860' : q % 13 === 9 ? '#6c4030' : '#98644a'); } Art.ell(g, x - s * 10, y + 12, 23, 15, '#180c10'); Art.ell(g, x - s * 10, y + 11, 22, 14, '#a87050'); Art.ell(g, x - s * 14, y + 7, 13, 6, '#c89068'); R(x - s * 29 - 3, y + 8, 9, 9, '#e0b490'); for (let i = 0; i < 9; i++) R(x - s * 10 - 16 + World.hash(i, 45 + s) * 32, y + 6 + World.hash(i, 46) * 16, 3, 2, '#4c2c28'); } // des mains de forge, noires de suie
        },
      });
    },
    // Un fagot, tous les matins, jusqu'au printemps. Il part avant que la fenêtre s'allume.
    fagots(then) {
      const H = World.HOUSES.find(h => h.id === 'moulin'), N = 1.9, len = N * 3 + 0.8, spot = [H.x + 22, H.y + 10], logs = (g, x, y) => { const R = box(g); for (let i = 0; i < 7; i++) { const w = 20 - i % 3 * 3; R(x - w / 2, y - 2 - i * 1.6, w, 2, i % 2 ? '#8c5c38' : '#5c3828'); R(x - w / 2, y - 2 - i * 1.6, 2, 2, '#d8b080'); } R(x - 2, y - 13, 3, 13, '#e8d0a0'); };
      play({
        len, still: true, empty: true, end: then, at: () => [1, 6.4 * 60], dark: t => Math.max(shut(t, len), cut(t, N, 0.22), cut(t, N * 2, 0.22)), view: t => slide([H.x + 34, H.y - 22], [H.x + 26, H.y - 24], t / len), cues: [0, 1, 2].flatMap(i => [[i * N + 0.75, () => Sound.play('toc', 0.7)], [i * N + 0.95, () => Sound.note('harp', [57, 60, 67][i], 0, 1.4, 0.8)]]),
        draw(g, t) {
          const n = Math.min(2, Math.floor(t / N)), u = t - n * N, X = spot[0] - cam.x, Y = spot[1] - cam.y, R = box(g); tint(g, ['#7078b0', '#a8bcdc', '#e8b8a0'][n], [0.6, 0.75, 0.25][n]); if (n === 1) { g.globalAlpha = 0.34; R(0, 0, VW, VH, '#dce8f8'); g.globalAlpha = 1; }
          const there = u > 0.75, x = u < 0.75 ? mix(96, 14, ease(u / 0.75)) : 14 + Math.max(0, u - 0.9) * 150, going = u > 0.9, pose = u < 0.7 || going ? Math.floor(u * 13) % 8 : 8, s = ghost('philemon', going || there ? 'right' : 'left', pose); if (there) logs(g, X, Y); g.drawImage(s, Math.round(X + x - Art.CW / 2), Math.round(Y - Art.CH + 4)); if (!there) logs(g, X + x - 10, Y - 14);
          const lit = unit((u - 1.05) / 0.2); if (lit) for (const [a, b] of Art.houses.moulin.lights.slice(0, 1)) bright(g, H.x + a, H.y + b, 26, lit * (n ? 0.6 : 0.85));
          for (let i = 0; i < 44; i++) { if (n === 0 && i > 13) break; const q = (World.hash(i, 51) + t * (n === 1 ? 0.28 : 0.1)) % 1, a = World.hash(i, 52) * VW + Math.sin(t * 2 + i) * 9; if (n === 0) { g.globalAlpha = 0.34; g.drawImage(halo('206,214,236'), Math.round((a + t * 12) % 460 - 100), Math.round(76 + World.hash(i, 53) * 110), 130, 50); g.globalAlpha = 1; } else R(a, q * VH, 2, n === 1 ? 2 : 1, n === 1 ? '#ffffff' : i % 2 ? '#ffc8dc' : '#fff0f4'); }
        },
      });
    },
    // Le bas d'une porte, vu du dedans. Des petits mots passent dessous. Dehors, deux pieds attendent. Dedans aussi.
    mots(then) {
      const WAIT = 3.4, len = 7, GO = 5.6, LIGHT = ['255,214,130', '190,206,236', '255,190,110', '236,226,190'], drop = [0.7, 1.6, 2.5, WAIT + 0.6]; play({
        len, still: true, end: then, dark: t => shut(t, len), cues: [...drop.map((a, i) => [a, () => { Sound.play('frou', 0.6); Sound.note('musicbox', [72, 71, 67, 64][i], 0.1, 1.4, 0.7); }]), [WAIT + 1.1, () => Sound.play('toc', 0.7)], [WAIT + 1.6, () => Sound.play('toc', 0.7)], [GO + 0.2, () => Sound.play('toc', 0.25)], [GO + 0.5, () => Sound.play('toc', 0.2)]],
        draw(g, t) {
          const R = box(g), n = t < 1.3 ? 0 : t < 2.2 ? 1 : t < 3.1 ? 2 : 3, u = n < 3 ? t - n * 0.9 : t - 3.1, feet = n < 3 ? Math.min(unit((u - 0.15) * 7), unit((1.25 - u) * 6)) : Math.min(unit((u - 0.2) * 5), unit((GO + 0.3 - t) * 4)), c = LIGHT[n];
          R(0, 0, VW, VH, '#20121c'); for (let i = 0; i < 6; i++) { const x = 42 + i * 50; R(x, 0, 49, 112, i % 2 ? '#5c3828' : '#68402c'); R(x, 0, 2, 112, '#84543a'); R(x + 47, 0, 3, 112, '#341c18'); for (let q = 0; q < 6; q++) R(x + 6 + World.hash(i, q) * 32, 6 + q * 18, 2, 12, '#4c2c22'); } for (const y of [22, 88]) { R(42, y, 300, 15, '#241418'); R(42, y + 1, 300, 12, '#4c4858'); R(42, y + 1, 300, 3, '#807c90'); for (let i = 0; i < 8; i++) Art.ell(g, 60 + i * 38, y + 7, 3, 3, '#a8a4b8'); } R(30, 0, 13, 120, '#3c2028'); R(341, 0, 13, 120, '#3c2028');
          for (let i = 0; i < 7; i++) { const y = 118 + i * i * 1.9 + i * 4; R(0, y, VW, 60, i % 2 ? '#54342c' : '#603c30'); R(0, y, VW, 1, '#7c5040'); } R(42, 111, 300, 8, 'rgb(' + c + ')'); lamp(g, 192, 122, 150, 0.34, c); lamp(g, 110, 122, 80, 0.26, c); lamp(g, 274, 122, 80, 0.26, c);
          if (feet > 0) for (const x of [168, 204]) { g.globalAlpha = feet; R(x, 111, 20, 8, '#20121c'); g.globalAlpha = feet * 0.5; for (let q = 0; q < 46; q++) R(x - q * 0.35 + (x > 180 ? q * 0.5 : 0) - q * 0.1, 119 + q, 20 + q * 0.3, 1, 'rgba(32,18,28,' + (0.9 - q / 52).toFixed(2) + ')'); g.globalAlpha = 1; }
          drop.forEach((a, i) => { const k = ease((t - a) / 0.5); if (t < a) return; const x = [150, 228, 112, 188][i], y = 114 + k * [44, 38, 62, 24][i], w = 38 + k * 6, h = 3 + k * 17; R(x - w / 2 - 1, y - 1, w + 2, h + 3, '#281420'); R(x - w / 2, y, w, h, '#f8ecd0'); R(x - w / 2, y, w, 1, '#ffffff'); if (k > 0.7) for (let q = 0; q < 3; q++) R(x - w / 2 + 6, y + 5 + q * 4, w - 14 - q * 6, 1, '#8c7080'); });
          const step = [ease((t - WAIT - 0.85) / 0.3), ease((t - WAIT - 1.35) / 0.3)]; step.forEach((k, i) => { if (!k) return; const x = 78 + i * 62, y = 176 + i * 7 + (1 - k) * 70; R(x - 21, y - 220, 42, 222, '#140a10'); R(x - 19, y - 220, 38, 220, '#48302c'); R(x - 19, y - 220, 7, 220, '#6c4838'); R(x - 23, y - 44, 46, 9, '#140a10'); R(x - 22, y - 43, 44, 7, '#7c5440'); Art.ell(g, x + 8, y - 2, 33, 14, '#140a10'); Art.ell(g, x + 8, y - 3, 31, 12, '#583a32'); Art.ell(g, x + 14, y - 8, 17, 5, '#84604c'); R(x - 22, y + 6, 62, 5, '#140a10'); });
        },
      });
    },
    // Il joue jusqu'au bout : les notes traversent le lac, et reviennent s'asseoir près d'elle.
    duo(then) {
      const a = person('tibere'), b = person('odile'), len = 5.4, from = [a.x + 4, a.y - 26], to = [b.x, b.y - 34];
      play({
        len, still: true, end: then, dark: t => shut(t, len), view: t => t < 2.6 ? slide([a.x - 6, a.y - 12], [290, 566], t / 2.6) : slide([290, 566], middle(['odile', 'tibere']), (t - 2.6) / 2.2),
        draw(g, t) { for (let i = 0; i < 22; i++) { const u = (t - 0.2 - i * 0.13) / 2.7; if (u < 0 || u > 1) continue; const e = ease(u), x = mix(from[0], to[0], e) - Math.sin(u * 3.14) * (120 + i % 4 * 12), y = mix(from[1], to[1], e) - Math.sin(u * 6.28) * 34 + Math.sin(t * 3 + i) * 5, X = Math.round(x - cam.x), Y = Math.round(y - cam.y); bright(g, x + 2, y + 2, 11, 0.7 * Math.min(1, u * 6, (1 - u) * 6)); g.globalAlpha = Math.min(1, u * 6, (1 - u) * 6); NOTE.forEach((row, j) => [...row].forEach((c, k) => { if (c === 'w') { g.fillStyle = i % 3 ? '#fff4c0' : '#a8e0ff'; g.fillRect(X + k, Y + j, 1, 1); } })); g.globalAlpha = 1; } },
      });
    },
    // Onze moules à pain, du plus petit au plus grand : onze ans de lettres.
    moules(then) {
      const ids = ['maelle', 'bastien'], [cx, cy] = middle(ids), len = 4.4, scale = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 79];
      play({
        len, still: true, smooth: true, end: then, view: t => slide([cam.x + VW / 2, cam.y + VH / 2], [cx, cy - 14], t / 0.8), cues: scale.map((n, i) => [0.5 + i * 0.22, () => { Sound.note('harp', n, 0, 0.9, 0.7); Sound.play('toc', 0.4); }]),
        draw(g, t) {
          stage(g, 0.5 * unit(t / 0.4), ids); for (let i = 0; i < 11; i++) { const u = unit((t - 0.5 - i * 0.22) / 0.3); if (!u) continue; const a = Math.PI * (1.02 - i / 10 * 1.04), w = 5 + i * 0.9, h = 3 + i * 0.42, x = cx + Math.cos(a) * 92, y = cy + 6 - Math.sin(a) * 62 - (1 - ease(u)) * -20, X = Math.round(x - cam.x), Y = Math.round(y - cam.y);
            bright(g, x, y, 14 + i, 0.6 * u); g.globalAlpha = u; g.fillStyle = '#140c1c'; g.fillRect(X - Math.ceil(w) - 1, Y - Math.ceil(h) - 1, Math.ceil(w) * 2 + 2, Math.ceil(h) * 2 + 1); g.fillRect(X - Math.ceil(w) + 1, Y + Math.ceil(h), Math.ceil(w) * 2 - 2, 1); g.fillStyle = '#544c68'; g.fillRect(X - Math.ceil(w), Y - Math.ceil(h), Math.ceil(w) * 2, Math.ceil(h) * 2 - 1); g.fillStyle = '#282038'; g.fillRect(X - Math.ceil(w) + 2, Y - Math.ceil(h) + 2, Math.ceil(w) * 2 - 4, Math.ceil(h)); g.fillStyle = '#b8b0d0'; g.fillRect(X - Math.ceil(w), Y - Math.ceil(h), Math.ceil(w) * 2, 1); g.fillRect(X - Math.ceil(w), Y - Math.ceil(h), 1, Math.ceil(h)); g.globalAlpha = 1; }
        },
      });
    },
    // Le bocal s'ouvre : onze lucioles montent autour d'elles.
    lucioles(then) {
      const ids = ['rosalie', 'lison'], [cx, cy] = middle(ids), len = 5;
      play({
        len, still: true, smooth: true, end: then, view: t => slide([cam.x + VW / 2, cam.y + VH / 2], [cx, cy - 16], t / 1), cues: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => [0.7 + i * 0.24, () => Sound.note('musicbox', [67, 71, 74, 76, 79, 83, 86, 83, 79, 86, 91][i], 0, 1.2, 0.6)]),
        draw(g, t) {
          black(g, 0.62 * unit(t / 0.6) * unit((len - t) / 0.5)); bright(g, cx, cy + 4, 60, 0.9 * unit(t / 0.8)); for (const id of [...ids].sort((a, b) => person(a).y - person(b).y)) drawPerson(g, id, person(id), false);
          for (let i = 0; i < 11; i++) { const u = (t - 0.7 - i * 0.24) / 3.2; if (u < 0) continue; const k = ease(unit(u * 1.6)), a = i / 11 * 6.283 + t * (0.7 + i % 3 * 0.15), x = cx + Math.cos(a) * (16 + 46 * k), y = cy + 6 - 34 * k + Math.sin(a) * 26 * k + Math.sin(t * 3 + i) * 3, glow = 0.65 + 0.35 * Math.sin(t * 5 + i * 2); bright(g, x, y, 15, glow); g.fillStyle = '#f8ffb0'; g.fillRect(Math.round(x - cam.x) - 1, Math.round(y - cam.y) - 1, 3, 3); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x - cam.x), Math.round(y - cam.y), 1, 1); }
        },
      });
    },
    // La lampe à la fenêtre, puis le bras, puis le feu.
    feu(then) {
      const H = World.HOUSES.find(h => h.id === 'ruine'), wx = H.x - 20, wy = H.y - 26, FALL = 1.9, len = 5.2;
      play({
        len, still: true, empty: true, end: then, at: () => [1, 23 * 60], whole: t => t < FALL + 1.2, dark: t => shut(t, len), view: t => slide([H.x - 26, H.y - 26], [H.x, H.y - 48], t / len), cues: [[0.4, () => Sound.note('musicbox', 74, 0, 1.4, 0.7)], [FALL, () => Sound.play('toc')], [FALL + 0.15, () => Sound.play('tonnerre')], ...[0.4, 0.7, 1, 1.3, 1.7, 2.1, 2.5].map(d => [FALL + d, () => Sound.play('crepite')])],
        draw(g, t) {
          tint(g, '#a06840', 0.6); const k = ease((t - FALL) / 1.6), fell = unit((t - FALL + 0.35) / 0.35), lx = wx + fell * 7, ly = wy + fell * fell * 16;
          if (k < 0.25) { bright(g, lx, ly, 34 + Math.sin(clock * 9) * 2, 1); g.fillStyle = '#fff0b0'; g.fillRect(Math.round(lx - cam.x) - 2, Math.round(ly - cam.y) - 3, 4, 5); g.fillStyle = '#583018'; g.fillRect(Math.round(lx - cam.x) - 3, Math.round(ly - cam.y) + 2, 6, 1); }
          if (k > 0) {
            bright(g, H.x, H.y - 34, 150, 0.55 * k + 0.05 * Math.sin(clock * 11)); const beat = Math.floor(clock * 11), w = Math.round(12 + 36 * Math.min(1, k * 1.3)); // langues de feu, redessinées onze fois par seconde comme sur une cartouche
            for (const [high, col] of [[1, '#8c1c1c'], [0.84, '#d84420'], [0.62, '#f88c30'], [0.36, '#fcd858'], [0.16, '#fff8d0']]) { g.fillStyle = col; for (let x = -w; x <= w; x += 2) { const edge = 1 - (x / (w + 1)) ** 2, n = World.hash(x >> 2, beat) * 0.45 + World.hash(x >> 3, beat >> 1) * 0.55, h = Math.round((14 + 70 * k) * edge * (0.45 + 0.75 * n) * high); if (h > 0) g.fillRect(Math.round(H.x + x - cam.x), Math.round(H.y - 4 - h - cam.y), 2, h); } }
            for (let i = 0; i < 26; i++) { const u = (clock * 0.5 + World.hash(i, 9)) % 1; g.globalAlpha = (1 - u) * k; g.fillStyle = i % 3 ? '#ffc860' : '#fff4c0'; g.fillRect(Math.round(H.x + (World.hash(i, 7) - 0.5) * 110 + Math.sin(u * 9 + i) * 8 - cam.x), Math.round(H.y - 40 - u * 90 - cam.y), 1, 2); } g.globalAlpha = 1;
          }
        },
      });
    },
    // Il y a quarante ans : la cloche, la corde coupée, et une lanterne qui ne sait plus où aller.
    corde(then) {
      const tower = [215, 138], CUT = 2.5, WOOD = 3.7, len = 8.6;
      play({
        len, still: true, empty: true, song: 'brume', end: then, at: () => [3, 23.5 * 60], front: () => 0.9, mist: t => t < WOOD ? 1 : 1.35, doused: () => true, dark: t => Math.max(shut(t, len), cut(t, WOOD, 0.3)), view: t => t < WOOD ? [tower[0] + 20, tower[1] + 40] : slide([850, 640], [800, 620], (t - WOOD) / 4.6),
        start() { bellRing = CUT; }, cues: [[0.2, () => Sound.play('bell')], [1.3, () => Sound.play('bell')], [CUT, () => { Sound.play('croc'); Sound.play('toc'); }]],
        draw(g, t) {
          tint(g, '#5868a0', 0.7);
          if (t < WOOD) { const x = tower[0] - cam.x, y = tower[1] - cam.y; g.strokeStyle = '#fff0b0'; for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; if (t - u / 0.7 > CUT) continue; g.globalAlpha = (1 - u) * 0.8 * unit((CUT + 0.9 - t) / 0.9); g.beginPath(); g.arc(x, y, 8 + u * 150, 0, 7); g.stroke(); } g.globalAlpha = 1; const d = Math.max(0, t - CUT), drop = d * d * 150; g.strokeStyle = '#e8d0a0'; g.beginPath(); g.moveTo(x + 22.5, y + 12 + drop); g.lineTo(x + 22.5 + Math.sin(d * 9) * 4, y + 62 + Math.min(20, drop)); if (drop < 70) g.stroke(); }
          else { const u = (t - WOOD) / (len - WOOD), x = mix(884, 806, ease(u * 1.7)) + (u > 0.6 ? Math.sin((u - 0.6) * 24) * 9 : 0), y = mix(664, 640, ease(u * 1.7)) + (u > 0.6 ? (u - 0.6) * 46 : 0), a = unit((0.93 - u) / 0.18); bright(g, x, y, 40, a); bright(g, x, y, 14, a); g.globalAlpha = a; g.fillStyle = '#fff0b0'; g.fillRect(Math.round(x - cam.x) - 1, Math.round(y - cam.y) - 2, 3, 4); g.globalAlpha = 1; }
        },
      });
    },
    // Les yeux d'Odile : de la tour au bois, et du bois au moulin.
    trajet(then) {
      const path = [[215, 170], [830, 620], [206, 400]], hop = 1.5, stay = 0.55, len = stay * 3 + hop * 2, spot = t => { const k = t / (hop + stay), i = Math.min(2, Math.floor(k)), u = (t - i * (hop + stay) - stay) / hop; return i < 2 && u > 0 ? slide(path[i], path[i + 1], u) : path[i]; };
      play({ len, still: true, end: then, dark: t => shut(t, len), view: spot, cues: [[0.1, () => Sound.note('harp', 62, 0, 1.6, 0.8)], [stay + hop, () => Sound.note('harp', 57, 0, 1.6, 0.8)], [2 * (stay + hop), () => { Sound.note('harp', 67, 0, 2, 0.9); Sound.note('harp', 71, 0.2, 2, 0.8); }]], draw(g, t) { tint(g, '#8878a8', 0.35); trail(g, u => (u < 0 ? null : spot(u)), t, 0.8); } });
    },
    // Droit devant, ou presque.
    bateau(then) {
      const len = 5, start = [372, 646]; play({
        len, still: true, end: then, dark: t => shut(t, len), sail: t => 1 - ease((t - 0.3) / 3.6), view: t => slide([start[0] - 10, start[1] - 14], [316, 630], (t - 0.4) / 3.4), cues: [[0.3, () => Sound.play('plouf', 0.6)], ...[67, 71, 74, 79, 83].map((n, i) => [0.8 + i * 0.5, () => Sound.note('flute', n, 0, 0.7, 0.6)])],
        draw(g, t) { const k = 1 - ease((t - 0.3) / 3.6), x = 306 + k * 48 - cam.x, y = 642 - cam.y; g.fillStyle = '#e4f8ff'; for (let i = 1; i < 7; i++) { g.globalAlpha = 0.7 * (1 - i / 7) * Math.min(1, k * 5); g.fillRect(Math.round(x + 4 + i * 6), Math.round(y - i), 4, 1); g.fillRect(Math.round(x + 4 + i * 6), Math.round(y + 2 + i), 4, 1); } g.globalAlpha = 1; for (let i = 0; i < 9; i++) { const u = (t * 0.6 + i / 9) % 1, X = Math.round(x + Math.cos(i * 2.4) * 17), Y = Math.round(y + 1 + Math.sin(i * 1.7) * 7); if (u > 0.4) continue; g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); } },
      });
    },
    // Cinquante-neuf lettres.
    lettres(then) {
      const ids = ['colombe', 'firmin'], [cx, cy] = middle(ids), len = 4.6; play({
        len, still: true, smooth: true, end: then, view: t => slide([cam.x + VW / 2, cam.y + VH / 2], [cx, cy - 10], t / 0.8), cues: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [0.4 + i * 0.4, () => { Sound.play('page'); Sound.note('harp', [62, 65, 69, 72, 74, 77, 81, 84][i], 0, 0.9, 0.6); }]),
        draw(g, t) { const im = Art.icons.lettre, fly = back => { for (let i = 0; i < 59; i++) { const u = t - 0.3 - i * 0.045; if (u < 0) continue; const a = i * 2.4 + t * 1.5, r = 26 + i * 1.45, s = Math.sin(a); if ((s < 0) !== back) continue; const away = unit((t - len + 0.9) / 0.9); g.globalAlpha = unit(u * 3) * (1 - away); g.drawImage(im, Math.round(cx + Math.cos(a) * r * (1 + away) - cam.x - im.width / 2), Math.round(cy + 2 + s * r * 0.42 - i * 0.5 + 12 - away * 30 - cam.y - im.height / 2)); } g.globalAlpha = 1; }; black(g, 0.42 * unit(t / 0.4) * unit((len - t) / 0.4)); fly(true); for (const id of [...ids].sort((p, q) => person(p).y - person(q).y)) drawPerson(g, id, person(id), false); fly(false); },
      });
    },
    // ----- Gros plans : l'écran entier pour un seul objet.
    // Une miche brûlée sur l'appui de la fenêtre, à chaque saison. Personne ne passe.
    miche(then) {
      const SEASON = [['#a8dcf8', '#74c058', '#f8b8d0', '#98d470'], ['#78c8f8', '#4c9c3c', '#48a040', '#88c850'], ['#f0c898', '#c08840', '#e07830', '#d0a050'], ['#c0cce4', '#e4ecf8', '#a8b4cc', '#ffffff']], D = 1.45, len = SEASON.length * D + 0.9, cards = {};
      const card = n => cards[n] ||= (() => {
        const [c, g] = Art.mk(VW, VH), [sky, hill, leaf, grass] = SEASON[n], R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, E = (x, y, a, b, col) => Art.ell(g, x, y, a, b, col);
        R(0, 0, VW, VH, sky); for (const [x, y] of [[120, 52], [250, 44]]) { E(x, y, 22, 6, '#ffffff'); E(x + 10, y - 4, 12, 6, '#ffffff'); } E(110, 128, 90, 34, hill); E(280, 126, 110, 40, hill); R(60, 112, 264, 60, grass);
        for (let y = 100; y < 160; y++) { const w = 3 + (y - 100) * 0.42, x = 214 + Math.sin((y - 100) / 17) * 17; R(Math.round(x - w), y, Math.round(w * 2), 1, n === 3 ? '#d4dcec' : '#d8a868'); R(Math.round(x - w), y, 1, 1, '#a07048'); }
        R(108, 74, 9, 52, '#6c4430'); R(108, 74, 3, 52, '#94643c'); for (let i = 0; i < 90; i++) { const a = World.hash(i, 3) * 6.3, d = Math.sqrt(World.hash(i, 5)); if (n === 3 && i % 6) continue; E(112 + Math.cos(a) * d * 27, 66 + Math.sin(a) * d * 21, 4, 3, i % 3 ? leaf : Art.shade(leaf, i % 2 ? 0.2 : -0.25)); }
        // le mur, le cadre, les rideaux, l'appui
        const wall = '#3c2430'; R(0, 0, 70, VH, wall); R(314, 0, 70, VH, wall); R(0, 0, VW, 30, wall); R(0, 158, VW, 60, wall); for (let i = 0; i < 60; i++) { const x = Math.round(World.hash(i, 1) * VW), y = Math.round(World.hash(i, 2) * VH); if (x < 54 || x > 322 || y > 172) R(x, y, 9, 1, i % 2 ? '#4c3038' : '#301c2c'); }
        for (const x of [64, 188, 312]) { R(x, 28, 8, 132, '#8c5434'); R(x, 28, 2, 132, '#c88850'); R(x + 7, 28, 1, 132, '#4c2820'); } for (const y of [26, 88]) { R(64, y, 256, 6, '#8c5434'); R(64, y, 256, 2, '#c88850'); }
        for (const s of [0, 1]) for (let y = 32; y < 112; y++) { const w = Math.round(34 - Math.sin((y - 32) / 80 * 1.5) * 16), x = s ? 312 - w : 72; for (let k = 0; k < w; k++) R(x + k, y, 1, 1, (k >> 2) % 2 && (y >> 2) % 2 ? '#c03c3c' : (k >> 2) % 2 || (y >> 2) % 2 ? '#e88878' : '#fff0e0'); }
        R(44, 154, 296, 16, '#a4683c'); R(44, 154, 296, 3, '#e0a468'); R(44, 168, 296, 2, '#583020'); for (let x = 60; x < 330; x += 37) R(x, 160, 18, 1, '#84502c'); if (n === 3) for (let x = 74; x < 312; x += 3) R(x, 152 - Math.round(World.hash(x, 4) * 2), 3, 4, '#ffffff');
        return c;
      })();
      const loaf = (g, y) => { Art.ell(g, 192, 157, 38, 5, 'rgba(40,16,20,.5)'); Art.ell(g, 192, y - 11, 34, 15, '#1c1014'); Art.ell(g, 192, y - 12, 32, 13, '#4c2c20'); Art.ell(g, 188, y - 15, 25, 8, '#6c4028'); Art.ell(g, 184, y - 18, 14, 4, '#905834'); g.fillStyle = '#d8a060'; for (const k of [-16, 0, 16]) for (let q = 0; q < 11; q++) g.fillRect(190 + k + Math.round(q * 0.7), y - 21 + q, 3, 1); g.fillStyle = '#2c1814'; for (let q = 0; q < 20; q++) g.fillRect(Math.round(164 + World.hash(q, 6) * 54), Math.round(y - 20 + World.hash(q, 7) * 15), 3, 2); };
      play({
        len, still: true, end: then, dark: t => shut(t, len), cues: SEASON.map((s, i) => [i * D + 0.3, () => { Sound.play('toc', 0.8); Sound.note('harp', [67, 71, 74, 72][i], 0.05, 1.3, 0.8); Sound.note('harp', [55, 59, 62, 60][i], 0.05, 1.3, 0.6); }]),
        draw(g, t) {
          const n = Math.min(3, Math.floor(t / D)), u = t - n * D; g.drawImage(card(n), 0, 0); if (n && u < 0.3) { g.globalAlpha = 1 - u / 0.3; g.drawImage(card(n - 1), 0, 0); g.globalAlpha = 1; }
          g.save(); g.beginPath(); g.rect(72, 32, 116, 122); g.rect(196, 32, 116, 122); g.clip(); for (let i = 0; i < 34; i++) { if (n === 1) break; const k = (t * (n === 3 ? 0.34 : 0.26) + World.hash(i, 8)) % 1, x = 60 + (World.hash(i, 9) * 270 + t * (n === 3 ? 12 : 34) + Math.sin(t * 3 + i) * 7) % 270, y = 30 + k * 126; g.fillStyle = n === 3 ? '#ffffff' : n ? ['#e07830', '#c04828', '#f0c050'][i % 3] : ['#f8b8d0', '#ffe4ec'][i % 2]; g.fillRect(Math.round(x), Math.round(y), n === 3 ? 2 : 3, 2); } g.restore();
          if (n === 1) { g.globalAlpha = 0.16; g.fillStyle = '#fff0a0'; g.beginPath(); g.moveTo(200, 30); g.lineTo(312, 30); g.lineTo(200, 200); g.lineTo(60, 200); g.fill(); g.globalAlpha = 1; }
          const d = unit((u - 0.12) / 0.2), y = 157 - (1 - d) * (1 - d) * 40; if (u > 0.12 && u < D - 0.1 || n === 3 && u > 0.12) { loaf(g, Math.round(y)); for (let i = 0; i < 3; i++) for (let q = 0; q < 24; q++) { g.globalAlpha = 0.5 * (1 - q / 24) * unit((u - 0.3) * 4) * (n === 3 ? 1 - unit((u - 1.1) / 0.8) : 1); g.fillStyle = '#ffffff'; g.fillRect(Math.round(176 + i * 15 + Math.sin(q * 0.4 - t * 4 + i) * 3), 128 - q, 2, 1); } g.globalAlpha = 1; }
        },
      });
    },
    // Un doigt, un verre plein, vingt centimètres de table.
    verre(then) {
      const len = 5; play({
        len, still: true, end: then, dark: t => shut(t, len), cues: [[1.1, () => Sound.play('frou', 0.5)], [1.9, () => Sound.play('frou', 0.5)], [2.7, () => Sound.play('frou', 0.4)], [3.5, () => { Sound.play('toc', 0.6); [55, 62, 67, 71].forEach((n, i) => Sound.note('harp', n, i * 0.12, 1.6, 0.7)); }]],
        draw(g, t) {
          const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, E = (x, y, a, b, col) => Art.ell(g, x, y, a, b, col), k = ease((t - 0.9) / 2.7), step = k + Math.sin(k * 18) * 0.012, x = 236 - step * 110, y = 128 + step * 20;
          R(0, 0, VW, 92, '#20142c'); for (const [a, b, r, c] of [[60, 48, 17, '255,190,90'], [146, 36, 12, '255,150,80'], [252, 52, 15, '255,190,90'], [340, 38, 20, '255,170,80']]) { g.drawImage(halo(c), a - r * 2, b - r * 2 + Math.sin(t * 2 + a) * 1, r * 4, r * 4); } for (const [a, h] of [[92, 34], [196, 28], [300, 36]]) { E(a, 92 - h, 11, 12, '#140c20'); R(a - 17, 100 - h, 34, h, '#140c20'); } // les autres, qui regardent ailleurs
          for (let i = 0; i < 6; i++) { const Y = 90 + i * i * 3.6 + i * 3; R(0, Y, VW, 60, i % 2 ? '#7c4c30' : '#8c5834'); R(0, Y, VW, 1, '#b87c48'); R(0, Y - 1, VW, 1, '#442418'); for (let q = 0; q < 6; q++) R(World.hash(q, i) * VW, Y + 4 + q * 2, 30 + q * 6, 1, i % 2 ? '#6c4028' : '#7c4c2c'); }
          g.globalAlpha = 0.5; for (let q = 0; q < 26 * k; q++) E(236 - q / 26 * 110, 128 + q / 26 * 20, 25, 7, 'rgba(230,200,150,.05)'); g.globalAlpha = 1; // la trace mouillée
          E(x + 12, y + 3, 36, 9, 'rgba(24,8,16,.55)');
          // la manche, la main, le doigt
          const hx = x + 28, hy = y - 22, shake = t < 1 ? Math.sin(t * 50) * 0.8 : 0; R(hx + 54, hy - 12, 260, 40, '#241418'); R(hx + 55, hy - 11, 260, 37, '#c88c2c'); R(hx + 55, hy - 11, 260, 6, '#e8b858'); R(hx + 55, hy + 18, 260, 8, '#8c5c1c'); R(hx + 55, hy - 11, 8, 37, '#a4701f');
          E(hx + 40, hy + 7, 21, 18, '#2c1414'); E(hx + 40, hy + 6, 19, 16, '#d8946c'); E(hx + 36, hy + 1, 14, 9, '#f0b890'); for (const q of [0, 1, 2]) { E(hx + 25 + q * 3, hy + 11 + q * 5, 10, 4, '#2c1414'); E(hx + 25 + q * 3, hy + 10 + q * 5, 9, 3.2, '#d8946c'); } R(hx - 1 + shake, hy - 3, 30, 9, '#2c1414'); R(hx + shake, hy - 2, 29, 7, '#d8946c'); R(hx + shake, hy - 2, 27, 3, '#f0b890'); R(hx + shake, hy - 1, 4, 4, '#ffe0c8');
          // le verre : la bière est plate
          R(x - 26, y - 60, 52, 58, '#241418'); E(x, y - 3, 26, 7, '#241418'); R(x - 24, y - 58, 48, 55, '#c8d8d8'); E(x, y - 4, 24, 6, '#a8b8bc'); R(x - 21, y - 46, 42, 42, '#d08c28'); E(x, y - 5, 21, 5, '#a86418'); R(x - 21, y - 46, 9, 40, '#f0b848'); R(x + 13, y - 46, 8, 40, '#a86418'); E(x, y - 46, 21, 4, '#f4d078'); E(x + 3, y - 46, 13, 2, '#e0ac48'); for (const [a, b] of [[-13, 0], [9, 1], [15, -1], [-3, 2]]) E(x + a, y - 46 + b, 3, 1, '#fff4d8');
          E(x, y - 59, 25, 5, '#241418'); E(x, y - 59, 23, 4, '#e8f4f4'); E(x, y - 58, 21, 3, '#8ca0a4'); R(x - 19, y - 54, 3, 44, '#ffffff'); R(x - 14, y - 50, 1, 30, '#fff4d8'); const w = Math.sin(t * 9) * (k > 0 && k < 1 ? 1.5 : 0); R(x - 20, y - 47 + w, 40, 1, '#fff0c0');
        },
      });
    },
    // Toutes les nuits, la même lanterne. Et de l'autre côté du mur, la même fenêtre.
    rondes(then) {
      const from = [215, 236], to = [108, 292], N = 1.5, len = N * 3 + 1.5; play({
        len, still: true, empty: true, end: then, at: () => [1, 23.4 * 60], doused: () => true, dark: t => Math.max(shut(t, len), cut(t, N, 0.22) * 0.85, cut(t, N * 2, 0.22) * 0.85), view: t => slide([236, 236], [222, 244], t / len), cues: [0, 1, 2].map(i => [i * N + 0.25, () => { Sound.note('musicbox', [62, 60, 57][i], 0, 1.4, 0.7); Sound.note('harp', [50, 48, 45][i], 0, 1.6, 0.7); }]),
        draw(g, t) {
          tint(g, '#5058a0', 0.45); const n = Math.min(2, Math.floor(t / N)), u = unit((t - n * N - 0.15) / (N - 0.45)), last = n === 2 && t > N * 3 - 0.1; const a = slide(from, to, u), sway = Math.sin(t * 13) * 1.5; bright(g, a[0] + sway, a[1] - 10, 44, 1); bright(g, a[0] + sway, a[1] - 10, 15, 1); drawPerson(g, 'anselme', { x: a[0], y: a[1], dir: u >= 1 ? 'down' : 'left', walk: t * 8, act: null }, u < 1); g.fillStyle = '#fff4c0'; g.fillRect(Math.round(a[0] - 8 - cam.x), Math.round(a[1] - 13 - cam.y), 3, 4);
          for (const [x, y] of Art.houses.mairie.lights.slice(0, 1)) { const off = last ? 1 - unit((t - N * 3 + 0.1) / 0.3) : 1, X = 345 + x, Y = 216 + y; bright(g, X, Y, 30, off); bright(g, X, Y, 12, off); if (off > 0.3) { g.fillStyle = '#281830'; g.fillRect(Math.round(X - cam.x) - 2, Math.round(Y - cam.y) - 2, 5, 6); g.fillRect(Math.round(X - cam.x) - 1, Math.round(Y - cam.y) - 5, 3, 3); } }
        },
      });
    },
    // Deux silhouettes à la lisière. La brume les prend.
    fuite(then) {
      const len = 5.6, path = t => slide([738, 548], [832, 650], (t - 0.2) / 6.4); play({
        len, still: true, empty: true, end: then, mist: t => 1 + t * 0.12, front: () => 0.9, dark: t => shut(t, len), view: t => slide([752, 572], [786, 606], t / len), cues: [[0.3, () => Sound.play('toc')], [0.55, () => Sound.play('toc')], [0.8, () => Sound.play('toc')], [2, () => Sound.note('flute', 69, 0, 1.4, 0.7)], [3.2, () => Sound.note('flute', 65, 0, 1.4, 0.7)], [4.2, () => Sound.note('flute', 62, 0, 1.6, 0.6)]],
        draw(g, t) {
          const [x, y] = path(t), back = t > 1.9 && t < 2.7; drawPerson(g, 'helene', { x, y, dir: 'right', walk: t * 6 }, true); drawPerson(g, 'mathis', { x: x - 17, y: y + 3, dir: back ? 'left' : 'right', walk: t * 8 }, !back); // il se retourne, une fois
          for (let i = 0; i < 16; i++) { const k = unit((t - 0.8 - i * 0.12) / 2.6), a = i * 2.4; if (k) { g.globalAlpha = k * 0.95; g.drawImage(halo('206,210,232'), Math.round(x - 8 + Math.cos(a) * 26 - 46 - cam.x + Math.sin(t + i) * 5), Math.round(y - 14 + Math.sin(a) * 16 - 30 - cam.y), 92, 60); } } g.globalAlpha = 1;
        },
      });
    },
    // On ferme les yeux, et on marche vers la cloche.
    yeux(then) {
      const len = 5.4, lids = t => ease(t < 3 ? t / 0.7 : 1 - (t - 4.5) / 0.7); play({
        len, still: true, smooth: true, end: then, start() { bellRing = 3; }, cues: [0.8, 1.9, 3].map(a => [a, () => Sound.play('bell')]).concat([1.1, 1.5, 1.9, 2.3, 2.7, 3.1, 3.5, 3.9].map(a => [a, () => Sound.play('frou', 0.35)])),
        draw(g, t) {
          const k = lids(t), h = Math.round(k * 112); for (let x = 0; x < VW; x += 2) { const e = Math.round(Math.sin(x / VW * Math.PI) * 22 * (1 - k)); g.fillStyle = '#080610'; g.fillRect(x, 0, 2, Math.max(0, h - e)); g.fillRect(x, VH - Math.max(0, h - e), 2, VH); } if (k < 0.98) return;
          for (const at of [0.8, 1.9, 3]) for (const d of [0, 0.16, 0.32]) { const u = (t - at - d) / 1.7; if (u < 0 || u > 1) continue; g.globalAlpha = (1 - u) * (d ? 0.35 : 0.8); g.strokeStyle = '#ffe49c'; g.lineWidth = 2; g.beginPath(); g.arc(36, 34, 10 + u * 330, 0, 7); g.stroke(); } g.lineWidth = 1; g.globalAlpha = 1;
          const px = 262 - (t - 0.8) * 20, py = 156 - (t - 0.8) * 7; for (let i = 0; i < 9; i++) { const q = 262 - i * 8 + 30, r = 156 - i * 2.8 + 11; if (q < px + 4) break; g.globalAlpha = 0.5; g.fillStyle = '#ffe49c'; g.fillRect(Math.round(q), Math.round(r + (i % 2) * 4), 3, 2); } g.globalAlpha = 0.8; g.globalCompositeOperation = 'lighter'; g.drawImage(halo('255,210,110'), Math.round(px - 52), Math.round(py - 66), 120, 100); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
          drawPerson(g, 'lison', { x: px + cam.x, y: py + cam.y, dir: 'left', walk: t * 5, mood: 'clos' }, true); drawPerson(g, 'hero', { x: px + 17 + cam.x, y: py + 2 + cam.y, dir: 'left', walk: t * 4 }, true);
        },
      });
    },
    // Il manquait trois notes. Les voilà.
    portee(then) {
      const TUNE = SONG.map(n => n[0]), AT = SONG.map((n, i) => 2.3 + SONG.slice(0, i).reduce((s, m) => s + m[2], 0) * 0.15);
      const len = 7.6, HOLE = [11, 12, 13], lineY = i => 38 + i * 7, X = i => 66 + i * 19.5, Y = i => lineY(4) - SONG[i][1] * 3.5, who = person('tibere'), wave = (x, t) => Math.sin(x / 46 + t * 1.6) * 3;
      play({
        len, still: true, smooth: true, end: then, view: inside ? null : t => slide([cam.x + VW / 2, cam.y + VH / 2], [who.x, who.y - 30], t / 0.7), cues: [...HOLE.map((n, i) => [1 + i * 0.4, () => Sound.note('flute', TUNE[n], 0, 0.7, 0.8)]), ...TUNE.map((n, i) => [AT[i], () => { Sound.note('harp', n, 0, 1.2, 0.9); if (i === 13) Sound.note('harp', 55, 0, 2, 0.8); }])],
        draw(g, t) {
          stage(g, 0.6 * unit(t / 0.4) * unit((len - t) / 0.4), ['tibere', 'hero']); const fade = unit((t - 0.2) * 3) * unit((len - t) * 3), [hx, hy] = [person('hero').x - cam.x, person('hero').y - 30 - cam.y]; g.globalAlpha = fade;
          for (let i = 0; i < 5; i++) for (let x = 46; x < 340; x += 2) { g.fillStyle = '#f8e8b0'; g.globalAlpha = fade * 0.75 * Math.min(1, (x - 42) / 30, (344 - x) / 30); g.fillRect(x, Math.round(lineY(i) + wave(x, t)), 2, 1); }
          TUNE.forEach((n, i) => { const miss = HOLE.indexOf(i), u = miss < 0 ? 1 : ease((t - 0.7 - miss * 0.4) / 0.6), lit = unit((t - AT[i]) * 12) * unit(1 - (t - AT[i]) / 0.5), x = mix(hx, X(i), u), y = mix(hy, Y(i) + wave(X(i), t), u) - Math.sin(u * Math.PI) * 18 * (miss >= 0) - lit * 4, a = fade * (miss < 0 ? 1 : unit(u * 8));
            if (miss >= 0 && u < 1) { g.globalAlpha = fade * (0.35 + 0.3 * Math.sin(t * 8)); g.strokeStyle = '#f8e8b0'; g.strokeRect(Math.round(X(i)) - 4.5, Math.round(Y(i) + wave(X(i), t)) - 3.5, 9, 7); }
            if (a <= 0) return; bright(g, x + cam.x, y + cam.y, 12 + lit * 14, a * (0.35 + lit * 0.65)); g.globalAlpha = a; const col = miss >= 0 ? '#a8e8ff' : '#fff4c8'; Art.ell(g, x, y, 5, 4, '#28182c'); Art.ell(g, x, y, 4, 3, col); g.fillStyle = '#28182c'; g.fillRect(Math.round(x) + 2, Math.round(y) - 17, 3, 17); g.fillStyle = col; g.fillRect(Math.round(x) + 3, Math.round(y) - 16, 1, 16); }); g.globalAlpha = 1;
        },
      });
    },
  };

  return {
    during, aube, lapse, hour, minuit, retour, gather, cherche, matin, open, item, depart, reste, lanterns, festive: () => mode === 'cine' && scene && scene.festive ? scene.festive(scene.t) : eve && !state.end ? 0 : 1,
    clearing(x, y) { const c = mode === 'cine' && scene && scene.clear ? scene.clear(scene.t) : eve && [HERE[0], HERE[1] - 10, eve.r]; return c ? 1 - unit((1 - Math.hypot(x - c[0], (y - c[1]) * 1.35) / c[2]) * 1.9) : null; },
     plan(name, then) { PLANS[name](then); if (scene) scene.art = Peintures.PLANS[name]; }, PLANS, house: id => (id === 'ruine' && mode === 'cine' && scene && scene.whole && scene.whole(scene.t) ? 'avant' : id), empty: () => mode === 'cine' && !!scene && !!scene.empty, sail: () => mode === 'cine' && scene && scene.sail ? scene.sail(scene.t) : 0,
    front: () => mode === 'cine' && scene && scene.front ? scene.front(scene.t) : eve ? 1.3 : null, doused: p => mode === 'cine' && !!scene && !!scene.doused && scene.doused(scene.t, p), back: () => mode === 'cine' && !!scene && !!scene.back && scene.back(scene.t), hud: () => !!scene && !!scene.hud, indoors: () => mode === 'cine' && !!scene && !scene.view,
    title, titleReady, pressTitleCard, replay, press, tick, view, draw, release, flowers, bud, arrival,
    joy(id) { if (!OFF && !state.end) queue.push({ id, wait: id === 'lampe' ? 9 : 0.35 }); }, // les réverbères finissent d'abord leur chanson
    mist: () => mode === 'cine' && scene && scene.mist ? scene.mist(scene.t) : eve ? 2 : 1, hides: id => hidden.has(id), walking: () => mode === 'cine' && hero.walk > 0, song: () => mode === 'cine' && scene && scene.song || (eve && !state.end ? 'brume' : null),
    reset() { queue = []; lock = null; scene = null; eve = null; hidden.clear(); }, get off() { return OFF; }, get scene() { return scene; }, get queue() { return queue; }, get locked() { return !!lock; },
  };
})();
