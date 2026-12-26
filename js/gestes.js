// Les gestes des petites quêtes. Aucun ne peut rater : on y met seulement plus ou moins de temps.
const Gestes = (() => {
  // ---------- Les poules de Nestor. « Faut s'approcher doucement et faire comme si on s'en fichait. » ----------
  // Duchesse s'éloigne avec dignité, Brioche attend assise, Colonel détale si l'on court et vient passer en revue qui ne bouge plus.
  const HENS = { poule0: { near: 46, speed: 58, breath: 3 }, poule1: { sits: true }, poule2: { near: 44, speed: 116, breath: 2.4, proud: true } };
  let hens = {};
  const hen = id => hens[id] || (hens[id] = { x: World.SPOTS[id][0], y: World.SPOTS[id][1], dir: 'left', tired: 0, walks: false, angle: null, fright: -9, sits: HENS[id].sits });
  const at = p => p.kind === 'poule' ? [hen(p.id).x, hen(p.id).y] : World.SPOTS[p.id];
  function step(h, angle, dist) { const x = h.x + Math.cos(angle) * dist, y = h.y + Math.sin(angle) * dist; if (outdoors(x, y)) return; if (Math.abs(Math.cos(angle)) > 0.2) h.dir = Math.cos(angle) > 0 ? 'right' : 'left'; h.x = x; h.y = y; h.walks = true; }
  function away(h, [hx, hy]) { // la direction la plus dégagée, sans quitter son coin de village
    const base = Math.atan2(h.y - hero.y, h.x - hero.x); let best = null, top = -1e9;
    for (let i = -5; i <= 5; i++) {
      const a = base + i * 0.4, x = h.x + Math.cos(a) * 14, y = h.y + Math.sin(a) * 14; if (outdoors(x, y)) continue;
      const score = Math.hypot(x - hero.x, y - hero.y) - Math.max(0, Math.hypot(x - hx, y - hy) - 80) * 1.5 - Math.abs(i) + (h.angle !== null && Math.cos(a - h.angle) > 0.8 ? 4 : 0); if (score > top) { top = score; best = a; }
    }
    return best;
  }
  function moveHens(dt) {
    for (const p of Story.SPOTS) {
      if (p.kind !== 'poule' || !p.cond(state)) continue;
      const h = hen(p.id), how = HENS[p.id], d = Math.hypot(h.x - hero.x, h.y - hero.y); h.walks = false; if (how.sits || d > 160) continue;
      if (hero.moving && d < how.near && h.tired < how.breath) {
        const a = away(h, World.SPOTS[p.id]); if (a === null) { h.tired = 9; continue; } // acculée, elle se rend
        if (clock - h.fright > 1.2) { h.fright = clock; Sound.play('cot'); } h.angle = a; h.tired += dt; step(h, a, how.speed * dt);
      } else if (how.proud && clock - hero.still > 0.5) { // de long en large, à tes pieds
        const x = hero.x + Math.sin(clock * 1.3) * 14, y = hero.y + 10, far = Math.hypot(x - h.x, y - h.y); if (far > 2) step(h, Math.atan2(y - h.y, x - h.x), Math.min(far, 44 * dt));
      }
    }
  }
  function drawHen(g, p) {
    const h = hen(p.id), x = Math.round(h.x - cam.x), y = Math.round(h.y - cam.y), img = Art.hen[h.dir][h.walks ? Math.floor(clock * 11) % 2 * 2 : Math.sin(clock * 2 + h.x) > (h.sits ? 0.9 : 0.4) ? 1 : 0], low = h.sits ? 3 : 0, X = Math.round(x - img.width / 2), Y = y - img.height + 2;
    shadow(g, h.x, h.y, h.sits ? 7 : 6); g.drawImage(img, 0, 0, img.width, img.height - low, X, Y + low, img.width, img.height - low); // assise : plus de pattes
    const t = clock - h.fright; if (t < 0.7) for (let i = 0; i < 5; i++) { g.globalAlpha = 1 - t / 0.7; g.fillStyle = i % 2 ? '#ffffff' : '#e8d8c8'; g.fillRect(Math.round(x + (World.hash(i, 9) - 0.5) * 30 * t - 1), Math.round(y - 8 - 16 * t + 20 * t * t + i), 2, 1); } g.globalAlpha = 1;
  }

  // ---------- Cache-cache : on ferme les yeux et on compte. Une flèche entrouvre les paupières ; c'est tricher. ----------
  const WORDS = 'un,deux,trois,quatre,cinq,six,sept,huit,neuf,dix,onze,douze,treize,quatorze,quinze,seize,dix-sept'.split(','); // la suite est dans le récit
  let count = null, lids = 0, tease = 0;
  function startCount() { count = { n: 0, t: 0, steps: 0 }; tease = 0; state.cur.cache = 1; mode = 'compte'; held.clear(); }
  function tap() { if (count.n >= WORDS.length) { mode = 'dialog'; return advance(); } count.n++; count.t = 0; Sound.play('blip'); }
  // ---------- La tournée de Firmin : un dessin sur chaque enveloppe, et le vent qui en voudrait une, lui aussi. ----------
  const SIGNS = [['bbbbbbb..', '.bbbbbbb.', '...bbb...', '...bbb...', '..bbbbb..'], ['..bbb...b', '.bbbbb.bb', 'b.bbbbbb.', '.bbbbb.bb', '..bbb...b'], ['.....bbb.', '...bbbbb.', '..bb.bbb.', '.bb.bbb..', '.b.bbb...', 'b........'], ['.bb...bb.', '..bb.bb..', '....b....', '..bb.bb..', '.bbbbbbb.', '...bbb...'], ['....b....', '...bbb...', '..bbbbb..', '..bbbbb..', '.bbbbbbb.', '....b....']]; // enclume, poisson, feuille, moulin, cloche
  let mail = null, breath = 0; const waiting = () => SIGNS.map((_, i) => i).filter(i => !state.cur['lettre' + i]), round = () => !!state.cur.courrier && !state.end && waiting().length > 0;
  function envelope(g, x, y, i, done) { g.fillStyle = '#281830'; g.fillRect(x - 1, y - 1, 15, 12); g.fillStyle = done ? '#8c88a8' : '#fffaf0'; g.fillRect(x, y, 13, 10); g.fillStyle = done ? '#747094' : '#d8d0e4'; g.fillRect(x, y + 9, 13, 1); g.fillStyle = done ? '#5c5880' : '#2c50b8'; SIGNS[i].forEach((r, b) => [...r].forEach((c, a) => { if (c === 'b') g.fillRect(x + 2 + a, y + 2 + b, 1, 1); })); }
  const open = (x, y) => x > 60 && x < World.W - 60 && y > 130 && y < World.H - 70 && [[0, 0], [9, 0], [-9, 0], [0, -9], [0, 7]].every(([a, b]) => !outdoors(x + a, y + b)) && World.lakeDist(x, y) > 16;
  const behind = (x, y) => World.HOUSES.some(h => Math.abs(x - h.x) < h.w / 2 + 12 && y < h.y && y > h.y - 96);
  const clear = (x, y) => { const n = Math.ceil(Math.hypot(x - hero.x, y - hero.y) / 6); for (let i = 2; i <= n; i++) if (!open(hero.x + (x - hero.x) * i / n, hero.y + (y - hero.y) * i / n)) return false; return !behind(x, y); };
  function leap(far) { // elle repart dans le sens du vent, là où l'on peut courir tout droit : ni l'eau, ni un toit, ni derrière une maison
    let best = null; for (let k = 0; k < 60 && !(best && k > 24); k++) { const a = (Math.random() - 0.5) * (k < 30 ? 2.6 : 6.3), d = far + Math.random() * 40, x = mail.x + Math.cos(a) * d, y = mail.y + Math.sin(a) * d * 0.8; if (!clear(x, y)) continue; const away = Math.hypot(x - hero.x, y - hero.y); if (!best || away > best[2]) best = [x, y, away]; }
    const [x, y] = best || [hero.x, hero.y]; Object.assign(mail, { from: [mail.x, mail.y], to: [x, y], u: 0, len: 0.35 + Math.hypot(x - mail.x, y - mail.y) / 175, sat: 0 }); mail.hops++; Sound.play('vent', 0.5);
  }
  function flutter(dt) {
    if (!round()) { mail = null; breath = 0; return; } if (mode !== 'play' || inside) return; const lost = state.cur.envol;
    if (!lost) { if (waiting().length === 3 && hero.moving && !Vie.bowl() && (breath += dt) > 1.4) { state.cur.envol = waiting()[1] + 1; mail = { x: hero.x, y: hero.y - 2, hops: 0, t: 0 }; leap(100); toast('Une lettre s\'envole !'); hero.act = { what: '!', t: clock }; } return; }
    if (lost > 5) return; if (!mail) { mail = { x: hero.x, y: hero.y, hops: 1, t: 0 }; leap(30); } mail.t += dt;
    if (mail.u < 1) { mail.u = Math.min(1, mail.u + dt / mail.len); const k = mail.u; mail.x = mail.from[0] + (mail.to[0] - mail.from[0]) * k; mail.y = mail.from[1] + (mail.to[1] - mail.from[1]) * k; mail.h = Math.sin(k * Math.PI) * 24 + Math.sin(k * 14) * 3 * (1 - k); } else { mail.h = 0; mail.sat += dt; }
    const d = Math.hypot(mail.x - hero.x, mail.y - hero.y);
    if (mail.t > 0.5 && mail.hops > 2 && (mail.u >= 1 ? d < 13 : mail.u > 0.8 && d < 9)) { state.cur.envol = 9; mail = null; toast('Rattrapée !'); Sound.play('item'); hero.act = { what: 'saut', t: clock }; return; }
    if (mail.u >= 1 && mail.hops < 4 && d < 44) leap(70); else if (mail.t > 45 && mail.u >= 1 && d > 40) { mail.hops = 9; Object.assign(mail, { from: [mail.x, mail.y], to: [hero.x, hero.y], u: 0, len: 1 }); } // bonne fille, elle finit par revenir
  }
  function drawMail(list, near) {
    if (!round()) return; if (mail && !inside && near(mail.x, mail.y)) list.push([mail.y, g => { const x = Math.round(mail.x - cam.x), y = Math.round(mail.y - cam.y), h = Math.round(mail.h || 0); Art.ell(g, x, y, 5, 2, 'rgba(18,12,22,.4)'); g.save(); g.translate(x, y - 6 - h); g.rotate(mail.u < 1 ? Math.sin(clock * 11) * 0.6 : Math.sin(clock * 16) * 0.1); envelope(g, -6, -5, state.cur.envol - 1); g.restore(); if (mail.u >= 1 && clock % 1 < 0.5) { g.fillStyle = '#ffffff'; g.fillRect(x + 7, y - 15, 1, 3); g.fillRect(x + 6, y - 14, 3, 1); } }]);
    for (const i of waiting()) { const [x, y] = World.SPOTS['lettre' + i], d = Math.hypot(x - hero.x, y - hero.y); if (state.cur.envol !== i + 1 && d < 86 && d >= 20 && mode === 'play') list.push([y + 1, g => { const X = Math.round(x - cam.x) - 6, Y = Math.round(y - cam.y - 50 + Math.sin(clock * 4) * 2); envelope(g, X, Y, i); g.fillStyle = '#f8d048'; for (let q = 0; q < 3; q++) g.fillRect(X + 4 + q, Y + 13 + q, 5 - q * 2, 1); }]); }
  }
  function drawRound(g) { // les enveloppes qui restent, en haut à droite
    if (!round() || mode !== 'play' || inside) return; const w = 85, x = VW - w - 6, y = Vie.bowl() ? 56 : 29; Art.panel(g, x, y, w, 20, 0.85); SIGNS.forEach((_, i) => { const lost = state.cur.envol === i + 1; if (!lost || clock % 0.6 < 0.35) envelope(g, x + 6 + i * 15, y + 5, i, !!state.cur['lettre' + i]); });
  }

  function tick(dt) { // les paupières restent closes jusqu'à la fin de la phrase
    flutter(dt); if (mode === 'play') { count = null; rehearse(dt); } if (GAMES[mode]) { moveActors(dt); GAMES[mode].tick(dt); }
    const shut = !count ? 0 : mode === 'compte' && held.size ? 0.8 : 1; lids += (shut - lids) * Math.min(1, dt * 11);
    if (mode !== 'compte') return;
    moveActors(dt * 1.35); if (actors.lison.path && (count.steps -= dt) < 0) { count.steps = 0.17; Sound.play('toc', 0.35); }
    if ((count.t += dt) > 0.5) tap();
  }
  function drawLids(g) {
    if (lids < 0.02) return; const open = (1 - lids) * VH * 0.62;
    for (let x = 0; x < VW; x += 2) { const u = (x - VW / 2) / (VW / 2), h = Math.round(open * (1 - u * u * 0.7)), mid = VH / 2 + Math.round(u * u * 5); g.fillStyle = '#1c0c18'; g.fillRect(x, 0, 2, mid - h); g.fillRect(x, mid + h, 2, VH); g.fillStyle = '#7c3438'; g.fillRect(x, mid - h - 2, 2, 2); g.fillRect(x, mid + h, 2, 1); }
    if (!count || mode !== 'compte') return;
    for (let i = Math.max(0, count.n - 5); i < count.n; i++) { // les nombres s'éloignent
      const age = count.n - 1 - i + Math.min(1, count.t * 3), w = WORDS[i], big = i === count.n - 1, k = big ? 2 : 1; g.save(); g.globalAlpha = Math.max(0, 1 - age * 0.2);
      g.translate(Math.round(VW / 2 + (big ? 0 : (World.hash(i, 3) - 0.5) * 230)), Math.round(big ? 58 : 26 + World.hash(i, 4) * 50)); g.scale(k, k); Art.text(g, w, -Art.textWidth(w) / 2 | 0, 0, big ? '#ffe068' : '#c08878', null); g.restore();
    }
    centered(g, Manette.keyed('E : compter'), VH - 24, '#c89888', null);
  }
  // Trouvée ? Pas encore : elle garde le puits entre elle et toi, tant que le rire ne lui coupe pas les jambes.
  const WELL = [402, 508], hiding = () => !!state.cur.cache && !state.cur.trouvee && actors.lison.place === 'cachette';
  const dodging = id => id === 'lison' && hiding() && tease < 3;
  function dodge(a, dt) {
    a.walk = 0; if (!dodging('lison')) return; const d = Math.hypot(hero.x - WELL[0], hero.y - WELL[1]); if (d > 66 || !hero.moving) return; tease += dt * 0.4; // même sans bouger, elle pouffe
    const now = Math.atan2((a.y - WELL[1]) / 20, (a.x - WELL[0]) / 27), want = Math.atan2(WELL[1] - hero.y, WELL[0] - hero.x), turn = Math.atan2(Math.sin(want - now), Math.cos(want - now)); if (Math.abs(turn) < 0.12) return;
    const next = now + Math.sign(turn) * Math.min(Math.abs(turn), dt * 3.1), x = WELL[0] + Math.cos(next) * 27, y = WELL[1] + Math.sin(next) * 20;
    a.dir = facing(x - a.x, y - a.y); a.x = x; a.y = y; a.walk = clock * 9; a.sneaks = clock; tease += dt * 0.6; if (tease >= 3) { a.act = { what: 'saut', t: clock }; a.dir = 'down'; }
  }

  // ---------- Le Vieux Barbu : mouliner quand il se repose, laisser filer quand il tire. ----------
  const GOAL = 12, TURN = 0.26; // un tour de moulinet à la fois
  function hook() { Sound.play('plouf'); fish.fight = { gain: 0, t: 0, calm: false, len: 0.9, seen: 0, oops: -9, last: -9 }; }
  function fight(dt) { const f = fish.fight; f.seen += ((f.gain / GOAL) - f.seen) * Math.min(1, dt * 6); if ((f.t += dt) > f.len) { f.calm = !f.calm; f.t = 0; f.len = f.calm ? 1.5 : 0.7 + Math.random() * 0.6; if (!f.calm) Sound.play('plouf', 0.5); } }
  function reel() {
    const f = fish.fight; if (clock - f.last < TURN) return; f.last = clock; if (!f.calm) { if (f.t > 0.18) { f.gain = Math.max(0, f.gain - 1); f.oops = clock; Sound.play('move'); } return; } // un appui de trop, juste au changement, ne compte pas
    f.gain++; Sound.play('toc', 0.8); if (f.gain >= GOAL) { Sound.play('plouf'); Sound.play('item'); say(fish.steps); }
  }
  const line = () => { const f = fish.fight; return clock - f.oops < 0.9 ? 'Doucement, la ligne !' : f.calm ? Manette.keyed('E : MOULINE !') : 'Il tire ! Laisse filer...'; };
  function drawFight(g) {
    const f = fish.fight, wild = !f.calm, k = f.seen * 0.3, wx = FLOAT[0] + (hero.x - FLOAT[0]) * k + Math.sin(clock * (wild ? 7 : 1.6)) * (wild ? 13 : 5), wy = FLOAT[1] + (hero.y + 6 - FLOAT[1]) * k + Math.cos(clock * (wild ? 5 : 1.2)) * 4, x = Math.round(wx - cam.x), y = Math.round(wy - cam.y), back = Math.cos(clock * (wild ? 7 : 1.6)) > 0 ? -1 : 1;
    Art.ell(g, x, y + 4, 17, 6, 'rgba(12,20,52,.5)'); Art.ell(g, x + back * 17, y + 4 + Math.sin(clock * 9) * 2, 6, 3, 'rgba(12,20,52,.5)'); g.fillStyle = 'rgba(12,20,52,.6)'; for (const s of [-1, 1]) g.fillRect(x - back * 16 - (back > 0 ? 7 : 0), y + 4 + s * 4, 7, 1); // les moustaches
    if (wild) for (let i = 0; i < 9; i++) { const t = (clock * 2.4 + i / 9) % 1; g.fillStyle = i % 3 ? '#e0f4ff' : '#90dcf8'; g.fillRect(Math.round(x + (World.hash(i, 5) - 0.5) * 34 * (0.4 + t)), Math.round(y - Math.sin(t * Math.PI) * (6 + World.hash(i, 6) * 12)), 2, 2); } else ripple(g, x, y + 3, clock * 1.4 % 1);
    const hx = Math.round(hero.x - cam.x) - 6, hy = Math.round(hero.y - cam.y) - 18, sag = wild ? 0 : 7, shake = wild ? Math.sin(clock * 50) : 0; g.fillStyle = clock - f.oops < 0.5 ? '#ff9080' : '#f8ecd0'; for (let i = 0; i <= 40; i++) { const t = i / 40; g.fillRect(Math.round(hx + (x - hx) * t), Math.round(hy + (y - hy) * t + Math.sin(t * Math.PI) * (sag + shake)), 1, 1); }
  }
  function drawBar(g) {
    const f = fish.fight, t = line(), w = 176, x = (VW - w) / 2 | 0, y = VH - 42; Art.panel(g, x, y, w, 30); centered(g, t, y + 6, f.calm && clock - f.oops > 0.9 ? GOLD : '#ffffff');
    for (let i = 0; i < GOAL; i++) { const px = x + 16 + i * 12; g.fillStyle = '#181030'; g.fillRect(px, y + 18, 11, 6); g.fillStyle = i < f.gain ? '#68d078' : '#404070'; g.fillRect(px + 1, y + 19, 9, 4); if (i < f.gain) { g.fillStyle = '#c0f8b0'; g.fillRect(px + 1, y + 19, 9, 1); } }
  }

  // ---------- « On ferme les yeux et on marche » : la brume avale tout, et chaque coup de cloche y ouvre une onde. ----------
  const TOWER = [215, 200], TOLL = 4; let veil = null;
  const tolls = dt => Math.floor(clock / TOLL) !== Math.floor((clock - dt) / TOLL);
  function drawVeil(g) {
    if (!state.cur.suit || inside) return;
    const thick = Math.max(0.3, Math.min(1, (430 - Math.hypot(hero.x - World.CLEARING.x, hero.y - World.CLEARING.y)) / 130)), t = clock % TOLL, X = hero.x - cam.x, Y = hero.y - cam.y - 14, tx = TOWER[0] - cam.x, ty = TOWER[1] - cam.y, far = Math.hypot(X - tx, Y - ty), R = far - 250 + t * 300;
    if (!veil) { veil = document.createElement('canvas'); veil.width = VW; veil.height = VH; } const v = veil.getContext('2d');
    v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, VW, VH); v.globalAlpha = 0.93 * thick; v.fillStyle = '#6c6890'; v.fillRect(0, 0, VW, VH);
    v.globalAlpha = 0.5 * thick; for (const [sx, sy] of [[11, 4], [-7, 6]]) { const ox = mod(clock * sx - cam.x, 256), oy = mod(clock * sy - cam.y, 256); for (let x = ox - 256; x < VW; x += 256) for (let y = oy - 256; y < VH; y += 256) v.drawImage(Art.fog, Math.round(x), Math.round(y)); }
    v.globalCompositeOperation = 'destination-out'; v.save(); v.globalAlpha = 1; v.translate(X, Y); v.scale(1, 0.8); const r = 88 + Math.sin(clock * 1.4) * 3, hole = v.createRadialGradient(0, 0, 30, 0, 0, r); hole.addColorStop(0, '#000000'); hole.addColorStop(0.45, 'rgba(0,0,0,.72)'); hole.addColorStop(1, 'rgba(0,0,0,0)'); v.fillStyle = hole; v.fillRect(-r, -r, r * 2, r * 2); v.restore();
    if (R > 0 && t < 2) { const fade = 1 - t / 2; v.strokeStyle = '#000000'; for (const [w, a] of [[64, 0.25], [44, 0.35], [24, 0.6]]) { v.globalAlpha = a * fade; v.lineWidth = w; v.beginPath(); v.arc(tx, ty, R, 0, 7); v.stroke(); } }
    v.globalAlpha = 1; g.drawImage(veil, 0, 0);
    if (t < 1.6) { // d'où vient la voix
      const k = Math.min(Math.abs(VW / 2 / ((tx - X) || 1)), Math.abs(VH / 2 / ((ty - Y) || 1)), 1), lx = X + (tx - X) * k, ly = Y + (ty - Y) * k, glow = g.createRadialGradient(lx, ly, 2, lx, ly, 74); glow.addColorStop(0, 'rgba(255,232,160,.75)'); glow.addColorStop(1, 'rgba(255,216,120,0)'); g.globalAlpha = Math.sin(t / 1.6 * Math.PI); g.fillStyle = glow; g.fillRect(lx - 74, ly - 74, 148, 148); g.globalAlpha = 1;
    }
    if (R > 0 && t < 2) { g.save(); for (const [o, a, c] of [[0, 0.7, '#fff0b0'], [-9, 0.35, '#ffd878'], [-18, 0.18, '#ffd878']]) { g.globalAlpha = a * (1 - t / 2); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(tx, ty, Math.max(1, R + o), 0, 7); g.stroke(); } g.restore(); }
  }

  // ---------- Après la pluie : cinq réverbères. Chacun rend la suite de la berceuse, dans l'ordre où on les rallume. ----------
  const PHRASE = [[0, 2], [2, 4], [4, 6], [6, 9], [9, 11]], BEAT = 0.3; let sparks = [];
  const lampOf = p => World.LAMPS.findIndex(([x, y]) => x === p.x && y === p.y), dark = p => p.kind === 'lamp' && (Cine.doused(p) || lampOf(p) >= 0 && Story.snuffed(state, lampOf(p)));
  function sing(lamps, [from, to], wait) {
    const list = Music.LULLABY.slice(from, to), t0 = list[0][0]; let end = 0;
    for (const [at, d, n] of list) { const t = wait + (at - t0) * BEAT; Sound.note('musicbox', n, t, d * BEAT * 1.7, 1.2); for (const i of lamps) sparks.push({ i, n, at: clock + t }); end = t + d * BEAT; }
    return end;
  }
  function lightUp(i, rank) {
    Sound.play('allume'); sparks.push({ i, at: clock, first: true }); let t = sing([i], PHRASE[rank - 1], rank === 5 ? 0.8 : 0.15);
    for (const id of IDS) { const a = actors[id]; if (a.visible && Math.hypot(a.x - hero.x, a.y - hero.y) < 90) a.act = { what: 'note', t: clock }; }
    if (rank < 5) return; t += 0.5; t = sing([0, 1, 2, 3, 4], [0, 11], t); // l'air d'un trait, les cinq ensemble
    if (state.keep.mem.chant || Story.knows(state, 'odile', 'berceuse')) sing([0, 1, 2, 3, 4], [11, 14], t); // la fin, seulement si on la connaît
  }
  function drawSparks(g) {
    sparks = sparks.filter(s => clock - s.at < 1.6);
    for (const s of sparks) {
      const t = clock - s.at, x = Math.round(World.LAMPS[s.i][0] - cam.x), y = Math.round(World.LAMPS[s.i][1] - 33 - cam.y); if (t < 0) continue;
      const k = 1 - t / 1.6, r = Math.round((s.first ? 70 : 48) * (0.6 + 0.4 * k)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * k * 0.9; g.drawImage(halo('255,168,72'), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
      g.globalAlpha = Math.min(1, k * 1.6);
      if (s.first) for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff0a0' : '#ff9848'; g.fillRect(Math.round(x + (World.hash(i, 2) - 0.5) * 34 * t), Math.round(y - 22 * t * World.hash(i, 3) + 16 * t * t), 1, 1); }
      else { const nx = Math.round(x + (s.n - 69) * 3 + Math.sin(t * 5 + s.n) * 3), ny = Math.round(y - 12 - t * 20); for (const [d, col] of [[1, '#5c2c30'], [0, '#ffe890']]) { g.fillStyle = col; g.fillRect(nx + d, ny + d, 3, 2); g.fillRect(nx + 2 + d, ny - 6 + d, 1, 7); g.fillRect(nx + 3 + d, ny - 6 + d, 2, 1); } }
    }
    g.globalAlpha = 1;
  }

  // ---------- Le chœur du lac : quatre grenouilles, une par flèche, et l'air d'Odile qu'elles ont appris à force. ----------
  const PADS = { up: [170, 574], left: [138, 590], right: [202, 590], down: [170, 605] }, VOICES = { left: 67, down: 69, right: 71, up: 74 }, DIRS = Object.keys(PADS);
  const AIR = ['right', 'up', 'down', 'left', 'down', 'right'], LONG = [2, 1, 3, 2, 1, 3], ROUNDS = [3, 4, 6]; let choir = null, sung = {}, after = null;
  const croak = (d, vol = 1) => { sung[d] = clock; Sound.croak(VOICES[d], vol); }, night = () => Story.SPOTS.find(p => p.id === 'grenouille').cond(state);
  const choeur = {
    start() { choir = { round: 0, phase: 'ecoute', i: 0, t: -0.7, miss: 0 }; hero.dir = 'down'; },
    tick(dt) {
      const c = choir, pace = 0.26 + Math.min(3, c.miss) * 0.06; c.t += dt;
      if (c.phase === 'ecoute' && c.t >= 0) { if (c.i < ROUNDS[c.round]) { croak(AIR[c.i]); c.t = -LONG[c.i] * pace; c.i++; } else { c.phase = 'toi'; c.i = c.from || 0; } }
      else if (c.phase === 'bravo' && c.t > 0.8) { c.round++; c.i = 0; c.t = -0.2; c.phase = c.round < ROUNDS.length ? 'ecoute' : 'fin'; }
      else if (c.phase === 'rate' && c.t > 1) { c.phase = 'ecoute'; c.i = 0; c.t = -0.2; }
      else if (c.phase === 'fin' && c.t >= 0) { // le chœur entier, à deux voix
        if (c.i < AIR.length) { const d = AIR[c.i]; for (const o of DIRS) sung[o] = clock; Sound.croak(VOICES[d]); Sound.note('harp', VOICES[d] - 12, 0, 0.6, 0.8); c.t = -LONG[c.i] * 0.26; c.i++; } else done();
      }
    },
    press(act, move) {
      const c = choir; if (!move || c.phase !== 'toi') return; const d = facing(...move);
      if (d === AIR[c.i]) { croak(d); if (++c.i === ROUNDS[c.round]) { c.phase = 'bravo'; c.t = c.from = 0; } } else { c.phase = 'rate'; c.t = 0; if (++c.miss > 1) c.from = c.i; /* dès le deuxième faux pas, on reprend où l'on en était */ c.wrong = d; Sound.play('plouf'); }
    },
    panel(g) {
      const c = choir, n = ROUNDS[Math.min(c.round, 2)], w = 132, x = (VW - w) / 2 | 0, y = VH - 31; Art.panel(g, x, y, w, 27);
      centered(g, { ecoute: 'Écoute...', toi: 'À toi : les flèches', bravo: 'Oui !', rate: 'Plouf ! On reprend.', fin: 'Toutes ensemble !' }[c.phase], y + 5, c.phase === 'toi' || c.phase === 'bravo' ? GOLD : '#ffffff');
      for (let i = 0; i < n; i++) { const on = c.phase === 'bravo' || c.phase === 'fin' || c.i > i, px = Math.round(VW / 2 - n * 5 + i * 10 + 2); Art.ell(g, px + 2.5, y + 19.5, 3, 3, '#181030'); Art.ell(g, px + 2.5, y + 19.5, 2, 2, on ? c.phase === 'ecoute' ? '#80b0f0' : '#68d078' : '#505080'); }
    },
  };
  // Seules, elles répètent le début, tout bas, quand quelqu'un passe.
  function rehearse(dt) {
    if (inside || !night() || Math.hypot(hero.x - 170, hero.y - 570) > 190) return; const t = clock % 5, was = t - dt, vol = 0.5 * (1 - Math.hypot(hero.x - 170, hero.y - 570) / 200);
    [0, 0.6, 0.9].forEach((at, i) => { if (was < at && t >= at) croak(AIR[i], vol); });
  }
  function drawFrogs(g, list, near) {
    DIRS.forEach((d, i) => {
      const [x, y] = PADS[d]; if (!near(x, y)) return;
      list.push([y - 3, () => {
        const X = Math.round(x - cam.x), Y = Math.round(y - cam.y), age = clock - (sung[d] ?? -9), dive = choir && choir.phase === 'rate' && choir.wrong === d, up = age < 0.3 ? 1 : 0;
        Art.ell(g, X + 1, Y + 3, 13, 5, 'rgba(12,16,88,.5)'); Art.ell(g, X, Y, 12.5, 5.4, '#1f7048'); Art.ell(g, X - 0.5, Y - 0.6, 11.4, 4.4, '#48ac50'); Art.ell(g, X - 3, Y - 1.4, 5, 1.6, '#80cc60'); g.fillStyle = '#1f7048'; g.fillRect(X + 6, Y - 1, 6, 1);
        if (!night()) return; if (dive) return ripple(g, X + (d === 'left' ? -14 : 14), Y + 2, Math.min(1, choir.t));
        const img = Art.frogs[i][up]; g.drawImage(img, X - (img.width >> 1), Y - img.height + 3 - (up ? 1 : 0));
        if (choir && choir.phase === 'toi' && choir.miss && AIR[choir.i] === d) { g.globalAlpha = 0.5 + Math.sin(clock * 9) * 0.4; g.fillStyle = '#fff4a0'; g.fillRect(X - 1, Y - 27, 3, 3); g.globalAlpha = 1; } // après un faux pas, on t'aide
      }]);
    });
  }
  function drawSong(g) { // par-dessus la nuit : la voix, et la flèche qui la commande
    if (!night() || inside) return;
    DIRS.forEach(d => {
      const [x, y] = PADS[d], X = Math.round(x - cam.x), Y = Math.round(y - cam.y), age = clock - (sung[d] ?? -9); if (X < -30 || Y < -30 || X > VW + 30 || Y > VH + 30) return;
      if (age < 0.9) { const k = 1 - age / 0.9; g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * 0.8; g.drawImage(halo('170,220,90'), X - 28, Y - 34, 56, 56); g.globalCompositeOperation = 'source-over'; g.globalAlpha = k; g.strokeStyle = '#f0ffc0'; g.lineWidth = 1; g.beginPath(); g.ellipse(X, Y - 1, 13 + age * 26, 5 + age * 11, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (mode !== 'choeur') return; const [ax, ay] = { up: [0, -26], down: [0, 13], left: [-22, -6], right: [22, -6] }[d], on = age < 0.3; Art.ell(g, X + ax, Y + ay, 6, 6, '#181030'); Art.ell(g, X + ax, Y + ay, 5, 5, on ? '#f8d870' : '#40508c');
      g.fillStyle = on ? '#181030' : '#ffffff'; for (let i = 0; i < 3; i++) { const o = i - 1; if (d === 'up' || d === 'down') g.fillRect(X + ax - i, Y + ay + (d === 'up' ? o : -o), i * 2 + 1, 1); else g.fillRect(X + ax + (d === 'left' ? o : -o), Y + ay - i, 1, i * 2 + 1); }
    });
  }

  // ---------- Ricochets : appuyer quand la pierre touche l'eau. L'anneau se referme sur le bon moment. ----------
  const HOPS = [[54, 0.66], [47, 0.6], [41, 0.55], [36, 0.5], [31, 0.46]], NEED = 5; let skip = null, rings = [];
  const slack = () => 0.15 + Math.min(3, skip.miss) * 0.045;
  function hop() { const s = skip, [d, len] = HOPS[Math.min(s.n, 4)]; s.x0 = s.x; s.x1 = s.x - d; s.y0 = s.n ? s.lake : hero.y - 12; s.len = len; s.t = 0; s.ok = false; s.early = false; }
  const ricochet = {
    start() { skip = { phase: 'main', n: 0, best: 0, miss: 0, t: 0, lake: hero.y + 7 }; hero.dir = 'left'; rings = []; },
    tick(dt) {
      const s = skip; s.t += dt; rings = rings.filter(r => clock - r.at < 1.2);
      if (s.phase === 'vol') {
        s.x = s.x0 + (s.x1 - s.x0) * Math.min(1, s.t / s.len);
        if (!s.wet && s.t >= s.len) { s.wet = true; rings.push({ x: s.x1, at: clock }); Sound.play('plouf', 0.35); }
        if (s.wet && s.ok) { // elle repart
          s.n++; s.best = Math.max(s.best, s.n); s.wet = false; s.said = clock; Sound.note('harp', [67, 69, 71, 74, 79][s.n - 1], 0, 0.7, 1); if (s.n < NEED) hop(); else { s.phase = 'gagne'; s.t = 0; s.x0 = s.x; }
        } else if (s.wet && s.t > s.len + slack()) { s.phase = 'coule'; s.t = 0; s.wet = false; s.miss++; Sound.play('plouf', 0.8); }
      } else if (s.phase === 'coule' && s.t > 1.1) { s.phase = 'main'; s.t = 0; s.n = 0; }
      else if (s.phase === 'gagne') { // les petits derniers, trop serrés pour être comptés
        const k = Math.floor(s.t / 0.13); if (k !== s.last && k < 5) { s.last = k; rings.push({ x: s.x0 - k * 9, at: clock }); Sound.play('toc', 0.4); }
        if (s.t > 0.75 && !s.cheer) { s.cheer = true; hero.act = { what: 'saut', t: clock }; for (const id of IDS) { const a = actors[id]; if (a.visible && Math.hypot(a.x - hero.x, a.y - hero.y) < 130) a.act = { what: 'saut', t: clock }; } }
        if (s.t > 1.7) done();
      }
    },
    press(act) {
      const s = skip; if (act !== 'ok') return;
      if (s.phase === 'main') { s.phase = 'vol'; s.x = hero.x - 8; s.n = 0; s.wet = false; hop(); return Sound.play('move'); }
      if (s.phase !== 'vol' || s.ok || s.early) return; if (s.t < s.len - slack()) { s.early = true; return Sound.play('move'); } s.ok = true;
    },
    panel(g) {
      const s = skip, t = s.phase === 'main' ? s.miss ? 'E : relancer' : 'E : lancer, puis E à chaque rebond' : s.phase === 'gagne' ? 'Cinq !' : s.phase === 'coule' ? s.early ? 'Trop tôt...' : 'Plouf.' : s.early ? 'Trop tôt...' : 'E quand elle touche l\'eau', w = 204, x = (VW - w) / 2 | 0, y = VH - 31;
      Art.panel(g, x, y, w, 27); centered(g, Manette.keyed(t), y + 5, s.phase === 'gagne' ? GOLD : '#ffffff'); for (let i = 0; i < NEED; i++) { const px = x + w / 2 - 25 + i * 11; Art.ell(g, px + 3, y + 19.5, 4, 2.6, '#181030'); Art.ell(g, px + 3, y + 19.5, 3, 1.7, i < s.n ? '#f8d870' : '#505080'); }
    },
  };
  function drawSkip(g) {
    const s = skip, Y = Math.round(s.lake - cam.y); for (const r of rings) { const t = (clock - r.at) / 1.2, x = r.x - cam.x; ripple(g, x, Y, t); if (t > 0.15) ripple(g, x, Y, t - 0.15); if (t < 0.3) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#90dcf8'; g.fillRect(Math.round(x + (i - 2.5) * 26 * t), Math.round(Y - Math.sin(t / 0.3 * Math.PI) * (4 + World.hash(i, 7) * 7)), 1, 2); } }
    if (s.phase === 'vol') {
      const k = Math.min(1, s.t / s.len), high = 4 * k * (1 - k) * (s.n ? 17 - s.n * 2 : 9), x = Math.round(s.x - cam.x), y = Math.round(s.y0 + (s.lake - s.y0) * k - high - cam.y), tx = Math.round(s.x1 - cam.x), gap = Math.max(0, s.len - s.t), r = 3 + gap * 26, near = s.t >= s.len - slack();
      g.strokeStyle = near ? '#ffe068' : 'rgba(255,255,255,.75)'; g.lineWidth = near ? 2 : 1; g.beginPath(); g.ellipse(tx + 0.5, Y + 0.5, r + 4, (r + 4) * 0.45, 0, 0, 7); g.stroke(); // la cible : l'anneau se referme
      Art.ell(g, x, Y, 3, 1.2, 'rgba(12,16,60,.5)'); Art.ell(g, x, y, 4, 2.6, '#20142c'); Art.ell(g, x, y, 3, 1.7, '#b8b4cc'); g.fillStyle = '#f0ecff'; g.fillRect(x - 2, y - 1, 2, 1);
    }
    if (s.phase !== 'main' && s.n && clock - s.said < 0.9) { const a = clock - s.said; g.save(); g.globalAlpha = Math.min(1, (0.9 - a) * 3); g.translate(Math.round(s.x0 - cam.x) - 4, Math.round(Y - 30 - a * 10)); g.scale(2, 2); Art.text(g, String(s.n), 0, 0, '#ffe068', '#402040'); g.restore(); }
  }
  function pile(g, X, Y) {
    Art.ell(g, X, Y + 1, 8, 2.6, 'rgba(40,16,60,.4)');
    for (const [a, b, w, col] of [[-3, 0, 4.4, '#8c88a8'], [3, 0, 4.2, '#a8a4c0'], [0, -3, 4.4, '#b8b4cc'], [1, -5.4, 3.2, '#d0ccdc']]) { Art.ell(g, X + a, Y + b, w + 0.8, 2.4, '#3c3050'); Art.ell(g, X + a, Y + b - 0.4, w, 1.6, col); }
  }
  function drawStones(g, x, y) { // le petit tas de pierres plates, au bout du ponton
    const X = Math.round(x - 5 - cam.x), Y = Math.round(y + 5 - cam.y); pile(g, X, Y);
    if (!state.keep.joy.ricochet && Math.sin(clock * 3) > 0.3) { g.fillStyle = '#ffffff'; g.fillRect(X + 4, Y - 11, 1, 3); g.fillRect(X + 3, Y - 10, 3, 1); }
  }

  const ICONS = { lettre: (g, x, y) => envelope(g, x + 7, y + 8, waiting()[0] || 0), grenouille: (g, x, y) => g.drawImage(Art.frogs[0][0], x + 4, y + 6), lampe: (g, x, y) => g.drawImage(Art.props.lamp.frames[0], 0, 0, 18, 23, x + 5, y + 2, 18, 23), ricochet: (g, x, y) => pile(g, x + 14, y + 17) }; // vignettes du carnet

  // ---------- Ces deux jeux-là se quittent quand on veut (Échap) et se recommencent autant qu'on veut. ----------
  const GAMES = { choeur, ricochet };
  function start(id, suite) { after = suite; mode = id; hero.moving = false; GAMES[id].start(); }
  function quit() { mode = 'play'; choir = skip = null; }
  function done() { const steps = after; quit(); say(steps); }

  const reset = () => { mail = null; breath = 0; hens = {}; count = null; tease = 0; choir = skip = null; sparks = []; sung = {}; };
  return { drawMail, drawRound, envelope, get mail() { return mail; }, at, hen, moveHens, drawHen, startCount, tap, tick, drawLids, hiding, dodging, dodge, hook, fight, reel, line, drawFight, drawBar, tolls, drawVeil, dark, lightUp, drawSparks, drawFrogs, drawSong, drawSkip, drawStones, ICONS, GAMES, start, quit, reset, get choir() { return choir; }, get skip() { return skip; }, slack, AIR, GOAL, get count() { return count; }, get tease() { return tease; } };
})();
