// Des gestes, au milieu d'un dialogue : sonner, accorder, clouer. Ils se jouent dans le village, avec ceux qui sont là.
// Aucun ne peut rater, et si personne n'appuie, les mains finissent seules.
const Mains = (() => {
  const unit = v => Math.max(0, Math.min(1, v)), ease = v => { const u = unit(v); return u * u * (3 - 2 * u); }, HELP = 11; // au bout de onze secondes, un coup de main
  let now = null, kept = null; // kept : où chacun se tenait, quand la scène se joue ailleurs
  const X = x => Math.round(x - cam.x), Y = y => Math.round(y - cam.y), R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const who = id => id === 'hero' ? hero : inside && guests[id] || actors[id], chime = (notes, gap = 0.1, at = 0) => notes.forEach((n, i) => Sound.note('harp', n, at + i * gap, 1.3, 0.7));
  const glow = (g, x, y, r, a, col = '255,210,110') => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = unit(a); g.drawImage(halo(col), Math.round(x - r), Math.round(y - r), r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  const star = (g, x, y, col = '#ffffff') => { R(g, x, y - 1, 1, 3, col); R(g, x - 1, y, 3, 1, col); };

  // ---------- Petits dessins : une lettre, une teinte, comme dans sprites.js ----------
  const INK = { w: '#fffaf0', d: '#d8ccdc', f: '#f0d0b8', k: '#403058', o: '#94583c', b: '#d88c40', B: '#f8c878', r: '#f05068', R: '#a82c50', U: '#80b0f0', u: '#6c84c8', g: '#c8c0d8' };
  const art = {}, sprite = (key, make) => art[key] ||= make(), pixels = rows => { const [c, g] = Art.mk(rows[0].length + 2, rows.length + 2); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') R(g, x + 1, y + 1, 1, 1, INK[ch]); })); return Art.outline(c); };
  const lamb = () => sprite('lamb', () => pixels(['...........ww...', '..wwwwwww.wwww..', '.wwwwwwwwwwfff..', 'wwwwwwwwwwwfkff.', 'wwwdwwwdwwwffff.', 'wwwwwwwwwwwwff..', '.wwdwwdwwwww....', '.wwwwwwwwww.....', '..dwwwwwdd......', '..k.k..k.k......', '..k.k..k.k......']));
  const toy = () => sprite('toy', () => pixels(['.....rr........', '......o........', '......ow.......', '......owww.....', '......owwww....', '......owwwww...', '......owuuww...', '......owuuwww..', '......owwwwww..', '......ogggggg..', '......o........', 'BBBBBBBBBBBBBBB', '.bbbbbbbbbbbbb.', '..bobbbobbbob..', '...ooooooooo...'])); // la pièce bleue, cousue par Hélène
  const quill = () => sprite('quill', () => pixels(['..........ww', '.........wwU', '........wwwU', '.......wwwU.', '......wwwwU.', '.....wwgwU..', '.....wgwwU..', '....wgwwU...', '....gwwU....', '...gwwU.....', '...g.U......', '..g.........', '.k..........', 'k...........']));
  const bug = () => sprite('bug', () => pixels(['.rrk.', 'rkrrk', 'rrkrk', '.rrr.'])); // une coccinelle : elle aussi l'a trouvée belle
  const herb = real => sprite('herb' + real, () => { // une touffe : des feuilles longues en éventail, trois épis au-dessus
    const [c, g] = Art.mk(25, 27), [dark, leaf, hi, bud, petal] = real ? ['#3c7058', '#7cb898', '#c8f0d8', '#ffffff', '#d8d0f0'] : ['#1f6040', '#409848', '#88d058', '#b8d068', '#88a848'];
    for (const [a, h] of [[-0.3, 17], [0.32, 16], [0.02, 23]]) for (let q = 0; q < h; q++) { const x = Math.round(12 + Math.sin(a) * q), y = 24 - q; R(g, x, y, 1, 1, dark); if (q > h - 8) { if (q % 2) R(g, x - 1, y, 3, 1, bud); else R(g, x, y, 1, 1, petal); } }
    for (const [a, l] of [[-1.25, 10], [1.25, 10], [-0.8, 12], [0.8, 12], [-0.35, 11], [0.38, 10]]) for (let q = 0; q <= l; q++) { const x = Math.round(12 + Math.sin(a) * q), y = Math.round(24 - Math.cos(a) * q + q * q * 0.02 * Math.abs(a)), w = q > 1 && q < l - 1 ? 1 : 0; R(g, x - w, y, 1 + w * 2, 1, leaf); R(g, x + (a > 0 ? -w : w), y, 1, 1, hi); if (q < 4) R(g, x, y, 1, 1, dark); }
    return Art.outline(c);
  });

  // ---------- L'interface : le bandeau de la pêche, l'anneau des ricochets ----------
  function board(g, text, n = 0, done = 0, lit = false) {
    const w = Math.max(Art.textWidth(Manette.keyed(text)) + 26, n * 11 + 24), h = n ? 27 : 18, x = (VW - w) / 2 | 0, y = VH - h - 4; Art.panel(g, x, y, w, h); centered(g, Manette.keyed(text), y + 5, lit ? GOLD : '#ffffff');
    for (let i = 0; i < n; i++) { const px = VW / 2 - n * 5.5 + i * 11 + 2; Art.ell(g, px + 3, y + 19.5, 4, 2.6, '#181030'); Art.ell(g, px + 3, y + 19.5, 3, 1.7, i < done ? '#f8d870' : '#505080'); }
  }
  function ring(g, x, y, gap, on) { const r = 8 + unit(gap) * 18; g.strokeStyle = on ? '#ffe068' : 'rgba(255,255,255,.75)'; g.lineWidth = on ? 2 : 1; g.beginPath(); g.ellipse(X(x) + 0.5, Y(y) + 0.5, r, r * 0.62, 0, 0, 7); g.stroke(); g.lineWidth = 1; }
  function arrow(g, x, y, d, on) { for (const [o, col] of [[1, '#181028'], [0, on ? '#ffffff' : '#f8d048']]) for (let i = 0; i < 4; i++) R(g, x + d * (3 - i) + o, y - i + o, 1, 1 + i * 2, col); }
  function hush(g, s, n) { const b = Math.round(26 * ease(s.t / 0.5)); R(g, 0, 0, VW, b, '#080610'); R(g, 0, VH - b, VW, b, '#080610'); if (b > 20) for (let i = 0; i < n; i++) { const x = VW / 2 - n * 5 + i * 10 + 2, on = s.calm > (i + 0.6) * GESTES[now.name].long / n; Art.ell(g, x + 2.5, VH - 13 + (s.t - s.no < 0.3 ? Math.sin(s.t * 60) : 0), 2, 2, on ? '#f8d870' : '#3c3860'); } } // le silence se compte, il ne se commande pas

  // ---------- Se placer ----------
  function stage(cast) { kept = { inside, all: ['hero', ...Object.keys(cast)].map(id => { const p = id === 'hero' ? hero : actors[id]; return [p, { ...p }]; }) }; inside = null; for (const id in cast) Object.assign(id === 'hero' ? hero : actors[id], { path: null, visible: true, act: null }, cast[id]); }
  const free = (x, y) => Math.hypot(x - hero.x, y - hero.y) < 90 && [0.2, 0.4, 0.6, 0.8, 1].every(t => !wall(hero.x + (x - hero.x) * t, hero.y + (y - hero.y) * t));
  // Le héros vient se mettre à côté, du côté où il est déjà si la place est libre. Sinon, il reste où il est.
  function beside(p, gap, dy = 2) { now.look = p; const s = hero.x < p.x ? -1 : 1, spot = [s, -s].map(k => [p.x + k * gap, p.y + dy]).find(q => free(...q)); if (spot) now.goal = spot; return spot; }
  function walk(dt) {
    if (now.goal) { const [x, y] = now.goal, dx = x - hero.x, dy = y - hero.y, d = Math.hypot(dx, dy), v = 70 * dt; if (d <= v) { hero.x = x; hero.y = y; hero.walk = 0; now.goal = null; } else { hero.dir = facing(dx, dy); hero.x += dx / d * v; hero.y += dy / d * v; hero.walk += dt * 9; } }
    if (!now.goal && now.look && Math.abs(now.look.x - hero.x) > 5) hero.dir = now.look.x > hero.x ? 'right' : 'left';
  }

  // ---------- Sonner : on tire quand la corde est en haut, et la cloche prend son élan. À contretemps, ça ne coûte rien. ----------
  const ringer = () => state.cur.reve ? 'sibylle' : 'anselme'; // qui tire la corde avec toi
  const TOWER = [215, 226], ROPE = 227, sonner = {
    start: () => ({ A: 0.12, p: 0, used: false, hits: 0, dust: [], ring: -9 }), view: () => [TOWER[0] + 24, TOWER[1] - 44],
    enter() { stage({ hero: { x: ROPE - 9, y: 241, dir: 'right' }, [ringer()]: { x: ROPE + 10, y: 238, dir: 'left' } }); },
    good: s => Math.sin(s.p) > 0.3, pulled(s) { if (s.used || s.hits) return; if (!sonner.good(s)) { if (s.t - (s.creak || -1) > 0.4) { s.creak = s.t; Sound.play('move'); } return; } s.used = true; s.A = Math.min(1, s.A + 0.24); s.jerk = 0.25; Sound.play('toc', 0.9); Sound.note('harp', 43, 0, 0.5, 0.4 + s.A * 0.3); sonner.shed(s, 10); },
    shed(s, n) { for (let i = 0; i < n; i++) s.dust.push({ x: TOWER[0] - 16 + Math.random() * 32, y: TOWER[1] - 66, v: 14 + Math.random() * 30, t: 0 }); }, // quarante ans de poussière
    press(s, act) { if (act === 'ok') sonner.pulled(s); },
    tick(s, dt) {
      const before = Math.cos(s.p); s.p += dt * 3.2; s.jerk = Math.max(0, (s.jerk || 0) - dt); if (Math.sin(s.p) < 0) s.used = false; if (s.t > HELP && sonner.good(s) && Math.sin(s.p) > 0.9) sonner.pulled(s);
      if (s.A >= 0.98 && Math.sign(before) !== Math.sign(Math.cos(s.p))) { s.hits++; s.ring = s.t; Sound.play('bell'); sonner.shed(s, 20); if (s.hits === 3) s.end = s.t + 1.1; }
      for (const d of s.dust) { d.t += dt; d.y += d.v * dt; } s.dust = s.dust.filter(d => d.t < 2.4).slice(-90);
    },
    cast(s, id) { if (id !== 'hero' && id !== ringer()) return null; const high = Math.sin(s.p) > 0 && !s.used; return { pose: s.hits > 1 && id === 'hero' ? 'joie' : high ? 'leve' : 'serre', mood: s.hits ? id === 'hero' ? 'joie' : 'peine' : s.jerk ? 'clos' : '', up: s.jerk ? 1 : 0 }; },
    things(g, list, s) {
      list.push([239.5, () => { // le bout d'autrefois, puis la corde neuve, et le nœud qui monte et descend
        const slide = Math.round(Math.sin(s.p) * s.A * 11) - (s.jerk ? 4 : 0), x = X(ROPE), top = Y(TOWER[1] - 72), low = Y(TOWER[1] + 8) - slide, knot = Y(TOWER[1] - 44) - slide;
        R(g, x - 1, top, 4, low - top, '#20142c'); for (let y = top; y < low; y++) { const old = y < knot, k = (y + slide + 400) % 4; R(g, x, y, 2, 1, old ? k < 2 ? '#a49c8c' : '#7c7468' : k < 2 ? '#f8d890' : '#c89850'); }
        Art.ell(g, x + 1, knot, 3.6, 3, '#20142c'); Art.ell(g, x + 1, knot, 2.6, 2, '#f8d890'); R(g, x + 3, knot, 3, 1, '#f8d890'); R(g, x - 1, low, 4, 2, '#20142c');
      }]);
      list.push([400, () => { for (const d of s.dust) { g.globalAlpha = 0.8 * (1 - d.t / 2.4); R(g, X(d.x + Math.sin(d.t * 3 + d.v) * 3), Y(d.y), d.v > 30 ? 2 : 1, 1, '#f0e0c0'); } g.globalAlpha = 1; }]);
    },
    draw(g, s) {
      const since = s.t - s.ring; if (since < 1.4) { glow(g, X(TOWER[0]), Y(TOWER[1] - 86), 60, 0.7 * (1 - since / 1.4)); g.strokeStyle = '#fff0b0'; g.lineWidth = 1; for (const d of [0, 0.15, 0.3]) { const u = (since - d) / 1.1; if (u > 0 && u < 1) { g.globalAlpha = (1 - u) * 0.8; g.beginPath(); g.arc(X(TOWER[0]), Y(TOWER[1] - 86), 12 + u * 150, 0, 7); g.stroke(); } } g.globalAlpha = 1; }
      const on = sonner.good(s) && !s.used; if (!s.hits) ring(g, ROPE + 1, 212, 1 - Math.sin(s.p), on); board(g, s.hits ? 'Elle sonne !' : 'E quand la corde est en haut', 4, s.hits ? 4 : Math.round((s.A - 0.12) / 0.24), on || s.hits > 0);
    },
  };

  // ---------- Accorder : la vague bleue doit épouser la vague d'or ----------
  const STRINGS = [[55, -4], [62, 3.2], [67, -5]], accorder = {
    start: () => ({ i: 0, off: STRINGS[0][1], rest: 0, beat: 0, at: 0, done: 0 }),
    enter() { const a = who('tibere'); beside(a, 24); a.dir = 'down'; },
    press() {},
    tick(s, dt) {
      if (s.end) return; if (s.rest > 0) { if ((s.rest -= dt) <= 0) { if (++s.i >= 3) { s.i = 2; [43, 55, 62, 67, 71].forEach((n, i) => Sound.note('guitar', n, i * 0.07, 2, 0.9)); s.end = s.t + 1.3; who('tibere').act = { what: 'note', t: clock }; } else { s.off = STRINGS[s.i][1]; s.at = s.t; } } return; }
      let way = [...held].reduce((v, c) => v + (MOVES[c] ? MOVES[c][0] : 0), 0); if (s.t - s.at > HELP * 0.6) way = -Math.sign(s.off); if (s.t < 0.5) way = 0;
      const was = s.off; s.off = Math.max(-6, Math.min(6, s.off + Math.sign(way) * 3 * dt)); if ((s.beat += dt) > 0.36) { s.beat = 0; s.odd = !s.odd; s.odd ? Sound.note('harp', STRINGS[s.i][0], 0, 0.5, 0.35) : Sound.note('guitar', STRINGS[s.i][0] + s.off, 0, 0.5, 0.75); }
      if (way && (Math.abs(s.off) < 0.3 || Math.sign(was) !== Math.sign(s.off))) { s.off = 0; s.done++; s.rest = 0.75; Sound.note('harp', STRINGS[s.i][0] + 12, 0, 1.2, 0.8); Sound.note('guitar', STRINGS[s.i][0], 0, 1.2, 0.9); }
    },
    cast(s, id) { return id === 'tibere' ? { tool: 'luth', hit: +!!s.odd, mood: s.end ? 'joie' : s.rest > 0 ? 'tendre' : 'clos' } : null; },
    draw(g, s) {
      const w = 236, h = 62, x0 = (VW - w) / 2, y0 = VH - h - 4, right = s.rest > 0 || s.end, mid = y0 + 32, wave = (len, col, dark) => { for (let q = 0; q < w - 52; q++) { const f = Math.min(1, q / 24, (w - 53 - q) / 24), y = mid + Math.sin((q - 92) / len * 6.283 - s.t * 4) * 10 * f; R(g, x0 + 26 + q, y + 1, 1, 2, dark); R(g, x0 + 26 + q, y, 1, 2, col); } };
      Art.panel(g, x0, y0, w, h); centered(g, right ? 'Juste !' : 'Flèches : une seule vague', y0 + 6, right ? GOLD : '#ffffff'); R(g, x0 + 24, mid + 1, w - 48, 1, '#303c78');
      if (right) wave(34, '#fff4b0', '#a87030'); else { wave(34, '#f8d870', '#7c5428'); wave(34 * 2 ** (-s.off / 7), '#80b0f0', '#182858'); const slow = s.t - s.at > 2.5 && s.t % 0.6 < 0.3, way = -Math.sign(s.off); arrow(g, x0 + 13, mid, -1, slow && way < 0); arrow(g, x0 + w - 14, mid, 1, slow && way > 0); }
      for (let i = 0; i < 3; i++) { const px = VW / 2 - 14 + i * 11; Art.ell(g, px + 3, y0 + h - 8.5, 4, 2.6, '#181030'); Art.ell(g, px + 3, y0 + h - 8.5, 3, 1.7, i < s.done ? '#f8d870' : i === s.i ? '#80b0f0' : '#505080'); }
      const a = who('tibere'), t = s.beat / 0.36; if (!s.end) { g.globalAlpha = 1 - t * 0.7; Art.text(g, '♪', X(a.x) + (s.odd ? 9 : -12), Y(a.y) - 24 - t * 14, right ? '#ffffff' : s.odd ? '#ffe890' : '#80b0f0'); g.globalAlpha = 1; }
    },
  };

  // ---------- Clouer : au balcon de Jean, on frappe quand le marteau est en haut. De toute façon, ce sera de travers. ----------
  const RAIL = [768, 374], NAILS = [814, 831], clouer = {
    start: () => ({ n: 0, deep: [0, 0], a: 0, hit: -9, x: NAILS[0] - 13, chips: [], pow: 1 }), view: () => [RAIL[0] + 32, RAIL[1] + 22],
    enter() { const off = { visible: false }; stage({ hero: { x: 792, y: 458, dir: 'up' }, rosalie: off, lison: off }); },
    up: s => 0.5 - 0.5 * Math.cos(s.a), press(s, act) { if (act === 'ok' && s.t > 0.4) clouer.strike(s); },
    strike(s) { if (s.end || s.t - s.hit < 0.42) return; const p = clouer.up(s); s.hit = s.t; s.a = 0; s.pow = p; s.land = false; },
    tick(s, dt) {
      if (s.t - s.hit > 0.24) s.a += dt * 3.4; s.x += (NAILS[s.n] - 13 - s.x) * Math.min(1, dt * 7); if (s.t > HELP && clouer.up(s) > 0.95) clouer.strike(s);
      if (!s.land && s.hit > 0 && s.t - s.hit > 0.07) { s.land = true; s.deep[s.n] = Math.min(1, s.deep[s.n] + 0.18 + 0.2 * s.pow); Sound.play('toc'); Sound.note('musicbox', 58 + s.deep[s.n] * 14, 0, 0.2, 0.45); for (let i = 0; i < 9; i++) s.chips.push({ x: NAILS[s.n], y: RAIL[1] + 4, vx: (Math.random() - 0.5) * 80, vy: -20 - Math.random() * 50, t: 0 }); if (s.deep[s.n] >= 1) { if (s.n) { s.end = s.t + 1.1; chime([67, 71, 74], 0.1, 0.15); } else s.next = s.t + 0.35; } }
      if (s.next && s.t > s.next) { s.next = 0; s.n = 1; s.a = 0; } for (const c of s.chips) { c.t += dt; c.vy += 200 * dt; c.x += c.vx * dt; c.y += c.vy * dt; } s.chips = s.chips.filter(c => c.t < 0.7);
    },
    cast(s, id) { const f = s.t - s.hit; return id === 'rosalie' ? s.end ? { pose: 'joie', mood: 'joie' } : { tool: 'marteau', hit: +(f < 0.24), mood: f < 0.6 && s.pow < 0.5 ? 'colere' : '' } : id === 'lison' ? { pose: s.end ? 'joie' : 'montre', mood: 'joie' } : null; },
    draw(g, s) {
      for (const c of s.chips) R(g, X(c.x), Y(c.y), c.vx > 20 ? 2 : 1, 1, c.vx > 0 ? '#f0bc80' : '#fff0b0'); const f = s.t - s.hit, x = NAILS[s.n], on = clouer.up(s) > 0.6;
      if (f > 0.07 && f < 0.2) for (let i = 0; i < 8; i++) { const a = i * 0.785, d = 4 + f * 45; R(g, X(x) + Math.cos(a) * d, Y(RAIL[1] + 1) + Math.sin(a) * d * 0.6, 1, 1, '#fff8d0'); }
      if (!s.end && !s.next) ring(g, x, RAIL[1] + 2, 1 - clouer.up(s), on); board(g, s.end ? 'C\'est de travers. Ça tient.' : 'E quand le marteau est en haut', 6, Math.round((s.deep[0] + s.deep[1]) * 3), on || !!s.end);
    },
  };
  // Appelé par drawHouse, entre la façade et la rambarde : ceux du balcon se tiennent derrière elle.
  function balcony(g, rail) {
    if (mode !== 'geste' || !now || now.name !== 'clouer') return rail(0); const s = now, f = s.t - s.hit;
    if (state.cur.sauvee) drawPerson(g, 'lison', { x: s.x - 17, y: RAIL[1] + 17, dir: 'right' }, false); drawPerson(g, 'rosalie', { x: s.x, y: RAIL[1] + 17, dir: 'right' }, false); rail(f > 0.07 && f < 0.16 ? 1 : 0, !!s.end);
    if (!s.end) NAILS.forEach((x, i) => { if (i > s.n) return; const h = Math.round(6 * (1 - s.deep[i])), y = Y(RAIL[1] + 5 + i * 3); R(g, X(x) - 1, y - h - 2, 4, h + 3, '#20142c'); R(g, X(x), y - h, 2, h + 1, '#a8a8c0'); R(g, X(x) - 1, y - h - 1, 4, 1, '#f0f4ff'); });
  }

  // ---------- Cueillir : trois brins, trois façons. Attendre le vent, souffler sur la bête, reconnaître la vraie. ----------
  const cueillir = {
    start: () => ({ kind: (state.cur.items.herbe || 0) % 3, cut: 0, puffs: 0, bug: 0, at: 0, real: 1 + Math.floor(Math.random() * 2), bits: [], lean: 0, no: -9 }),
    enter(s) { const p = Story.SPOTS.filter(p => p.kind === 'herbe' && p.cond(state)).sort((a, b) => cueillir.far(a) - cueillir.far(b))[0] || { id: 'herbe0' }; s.herb = p.id; [s.x, s.y] = World.SPOTS[p.id]; beside({ x: s.x, y: s.y }, s.kind === 2 ? 40 : 19); }, far: p => Math.hypot(World.SPOTS[p.id][0] - hero.x, World.SPOTS[p.id][1] - hero.y),
    wind: s => { const p = s.t % 2.6; return p < 1.4 ? 1 : p < 1.7 ? (1.7 - p) / 0.3 : p > 2.45 ? (p - 2.45) / 0.15 : 0; }, // le vent souffle, puis il reprend son souffle
    ready: s => (s.kind === 0 ? cueillir.wind(s) < 0.25 : s.kind === 1 ? s.bug > 0.6 : s.at === s.real),
    snip(s) { s.end = s.t + 1.3; s.done = s.t; Sound.play('croc', 0.6); chime([79, 83, 86, 91], 0.09, 0.1); for (let i = 0; i < 14; i++) s.bits.push({ x: cueillir.px(s), y: s.y - 14, vx: (Math.random() - 0.5) * 44, vy: -10 - Math.random() * 34, t: 0, c: '#f0fff0' }); },
    px: (s, i = s.at) => s.x + (s.kind === 2 ? (i - 1) * 24 : 0),
    press(s, act, move) {
      if (s.end || s.t < 0.4) return; if (s.kind === 2 && move && move[0]) { s.at = Math.max(0, Math.min(2, s.at + move[0])); Sound.play('move'); return; } if (act !== 'ok') return;
      if (cueillir.ready(s)) return cueillir.snip(s); s.no = s.t; Sound.play('frou', 0.7);
      if (s.kind === 1) { s.puffs++; const d = hero.x < s.x ? 1 : -1; for (let i = 0; i < 9; i++) s.bits.push({ x: hero.x + d * 9, y: hero.y - 16 + Math.random() * 6, vx: d * (40 + Math.random() * 40), vy: (Math.random() - 0.5) * 10, t: 0.8, c: '#ffffff' }); } else for (let i = 0; i < 5; i++) s.bits.push({ x: cueillir.px(s) + (Math.random() - 0.5) * 12, y: s.y - 8, vx: (Math.random() - 0.5) * 34, vy: -14, t: 0.6, c: '#90d860' });
    },
    tick(s, dt) {
      if (s.kind === 1 && s.puffs > 2) s.bug += dt; if (s.t > HELP && !s.end) { if (s.kind === 1 && s.puffs < 3) s.puffs = 3; if (s.kind === 2) s.at = s.real; if (cueillir.ready(s)) cueillir.snip(s); }
      const to = s.kind === 0 ? cueillir.wind(s) * (0.8 + Math.sin(s.t * 9) * 0.25) : s.kind === 1 && s.t - s.no < 0.5 ? hero.x < s.x ? 0.7 : -0.7 : Math.sin(s.t * 1.7) * 0.1; s.lean += (to - s.lean) * Math.min(1, dt * 9); if (s.end) s.cut = Math.min(1, s.cut + dt * 2.2);
      if (s.kind === 0 && Math.random() < cueillir.wind(s) * 0.5) s.bits.push({ x: cam.x - 5, y: cam.y + 20 + Math.random() * 150, vx: 190 + Math.random() * 90, vy: 10, t: 0, c: ['#a4cc84', '#e8f8f0', '#d0ac6c'][Math.floor(Math.random() * 3)] }); for (const b of s.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; } s.bits = s.bits.filter(b => b.t < 1.6).slice(-120);
    },
    cast(s, id) { return id !== 'hero' ? null : s.done ? { pose: 'tendre', mood: 'joie' } : s.kind === 1 && s.puffs < 3 && s.t - s.no < 0.35 ? { pose: 'bouche', mood: 'surprise' } : { pose: 'assis', up: +(s.t - s.no < 0.2) }; },
    things(g, list, s) {
      const n = s.kind === 2 ? 3 : 1; for (let i = 0; i < n; i++) { const real = n === 1 || i === s.real, x = cueillir.px(s, i), cut = real ? s.cut : 0; list.push([s.y + 1, () => { Art.ell(g, X(x), Y(s.y), 8, 2.6, 'rgba(18,12,22,.4)'); if (cut >= 1) return; g.globalAlpha = 1 - cut; Vie.lean(g, herb(real), x, s.y - Math.round(cut * 12), 12, 25, (n > 1 && s.at === i && s.t - s.no < 0.4 ? Math.sin(s.t * 50) * 0.5 : s.lean) * 5); g.globalAlpha = 1; }]); }
      list.push([1e4, () => { for (const b of s.bits) { g.globalAlpha = unit(1.6 - b.t); R(g, X(b.x), Y(b.y), Math.abs(b.vx) > 120 ? 3 : 2, 1, b.c); } g.globalAlpha = 1; }]); // le vent passe derrière l'horloge
      if (s.kind !== 1) return; const f = Math.min(1, Math.max(0, s.bug) / 0.6), d = hero.x < s.x ? 1 : -1; if (f < 1) list.push([s.y + 2, () => { const x = X(s.x + s.lean * 4) - 3 + d * f * f * 46, y = Y(s.y - 9 - unit(s.t / 3) * 8 - f * 34) + Math.sin(s.bug * 20) * 2 * f; if (f) { R(g, x - 1, y - 2, 3, 2, '#e8f4ff'); R(g, x + 5, y - 2, 3, 2, '#e8f4ff'); } g.drawImage(bug(), Math.round(x), Math.round(y)); }]);
    },
    draw(g, s) {
      const X0 = X(cueillir.px(s)), Y0 = Y(s.y); if (s.kind !== 2 || s.end) glow(g, X0, Y0 - 12 - s.cut * 8, 24 + Math.round(s.cut * 14), 0.35 + Math.sin(s.t * 3) * 0.12 + s.cut * 0.15, '210,255,226'); else if (s.t % 1.8 < 0.8) { const k = Math.sin(s.t % 1.8 / 0.8 * Math.PI), x = X(cueillir.px(s, s.real)); glow(g, x, Y0 - 12, 26, k * 0.8, '210,255,226'); if (k > 0.6) star(g, x + 5, Y0 - 20); }
      const on = cueillir.ready(s) && !s.done;
      if (s.kind === 0 && !s.done) ring(g, s.x, s.y - 11, cueillir.wind(s), on); if (s.kind === 2 && !s.done) { const y = Y0 - 32 + Math.sin(s.t * 5); for (let i = 0; i < 4; i++) { R(g, X0 - 3 + i, y + i, 8 - i * 2, 2, '#181028'); R(g, X0 - 3 + i, y + i, 7 - i * 2, 1, '#f8d048'); } }
      board(g, s.done ? 'Un brin de sauge blanche' : s.kind === 0 ? 'E quand le vent retombe' : s.kind === 2 ? 'Flèches, puis E : celle qui luit' : s.puffs < 3 ? 'E : souffler sur la coccinelle' : on ? 'E : cueillir' : 'Elle s\'envole...', s.kind === 1 ? 3 : 0, s.puffs, on && s.kind !== 2 || !!s.done);
    },
  };

  // ---------- Se taire : il n'y a rien à faire, et c'est difficile. Appuyer ne casse rien, le silence dure juste un peu plus. ----------
  const quiet = (long, more) => ({ start: () => ({ calm: 0, slips: 0, no: -9 }), press(s, act) { if (act !== 'ok' || s.end || s.t < 0.4) return; s.no = s.t; Sound.play('move'); if (s.slips++ < 5) s.calm = Math.max(0, s.calm - 0.5); },
    tick(s, dt) { const was = s.calm; s.calm += dt; if (!s.end && s.calm >= long) s.end = s.t + 0.9; more.beat(s, was); }, ...more, long });
  // Philémon, dedans ou dehors. Une montre qu'on regarde, une main qui s'agite, et qui finit par s'arrêter. Une feuille prend son temps.
  const attendre = quiet(5.2, {
    bare: true, enter() { beside(who('philemon'), 24); }, beat(s, was) { if (Math.floor(was) !== Math.floor(s.calm)) Sound.play('toc', Math.max(0.15, 0.8 - s.calm * 0.1)); if (s.calm < 3 && Math.floor(was * 5) !== Math.floor(s.calm * 5) && s.calm % 1.6 < 0.8) Sound.play('toc', 0.12); },
    cast(s, id) { return id !== 'philemon' ? null : s.calm > 2.9 ? { pose: 'mains', mood: 'triste', breath: +(s.t % 2 < 1) } : s.calm % 1.6 < 0.8 ? { pose: 'tic', up: +(s.calm * 5 % 1 < 0.5) } : { pose: 'doute', mood: 'doute' }; },
    draw(g, s) {
      const a = who('philemon'), p = unit(s.calm / 4.6), x = X(a.x + 26 - p * 12) + Math.sin(p * 13) * 13 * (1 - p), y = Y(a.y - 74 + p * 76), flat = Math.cos(p * 26) > 0; if (!inside) { R(g, x, y + 1, flat ? 5 : 3, flat ? 2 : 4, '#1c3828'); R(g, x, y, flat ? 4 : 2, flat ? 2 : 3, '#78b040'); R(g, x + 1, y, 2, 1, '#c8e878'); }
      hush(g, s, 5);
    },
  });
  // La terrasse. La mousse retombe. Sa main s'avance vers le verre, et repart.
  const mousse = quiet(5.6, {
    bare: true, enter() { beside(who('gaspard'), 24); }, beat(s, was) { if (s.calm < 3.6 && Math.floor(was * 4) !== Math.floor(s.calm * 4)) Sound.play('frou', 0.12); if (was < 2.1 && s.calm >= 2.1) Sound.note('harp', 46, 0, 1.6, 0.6); if (was < 4.2 && s.calm >= 4.2) { Sound.note('harp', 53, 0, 1.6, 0.6); Sound.note('harp', 58, 0.2, 1.8, 0.6); } },
    cast(s, id) { if (id !== 'gaspard') return null; const go = s.calm > 1.6 && s.calm < 3.6; return go ? { pose: 'montre', mood: 'peur', up: +(Math.sin(s.t * 30) > 0) } : { pose: s.calm > 3.6 ? 'clos' : 'mains', mood: s.calm > 3.6 ? 'tendre' : 'triste' }; },
    things(g, list, s) {
      const a = who('gaspard'), t = World.PROPS.filter(p => p.kind === 'table').sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; if (inside || Math.hypot(t.x - a.x, t.y - a.y) > 60) return;
      list.push([t.y + 0.5, () => { const im = Art.small('chope').img, x = X(t.x) - 2, y = Y(t.y) - 24, foam = Math.round(5 * (1 - ease(s.calm / 5))); g.drawImage(im, x, y); R(g, x + 2, y + 1, 7, 2, foam ? '#fff8e4' : '#e0a040'); if (foam) { R(g, x + 1, y + 2 - foam, 9, foam + 1, '#20142c'); R(g, x + 2, y + 1 - foam, 7, foam + 2, '#fff8e4'); for (let i = 0; i < 3; i++) R(g, x + 2 + i * 3, y + 1 - foam + (Math.floor(s.t * 3) + i) % 2, 1, 1, '#d8c4a4'); } }]);
    },
    draw(g, s) { hush(g, s, 5); },
  });

  // ---------- Raconter : quatre images, au rythme de qui raconte ----------
  const PW = 80, PH = 56, shade = (id, dir) => sprite('ombre' + id + dir, () => { const im = sprites[id][dir][8], [c, g] = Art.mk(im.width, im.height); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(56,52,120,.45)'; g.fillRect(0, 0, c.width, c.height); return c; }); // les gens d'autrefois, en ombre
  const meadow = (g, x, y) => g.drawImage(land.img, x, y, PW, PH, 0, 0, PW, PH), tale = i => sprite('conte' + i, () => { const [c, g] = Art.mk(PW, PH); TALE[i](g); return c; });
  const TALE = [
    g => { meadow(g, 470, 150); for (const [x, v] of [[2, 1], [70, 0], [30, 3]]) { const t = Art.trees[v]; g.drawImage(t.img, x - t.ax, 34 - t.ay); } g.globalAlpha = 0.55; R(g, 0, 0, PW, PH, '#34305c'); g.globalAlpha = 1; g.drawImage(shade('anselme', 'left'), 40 - Art.CW / 2, 50 - Art.CH); }, // la lampe qui s'enfonce
    g => { meadow(g, 600, 160); for (let i = 0; i < 9; i++) g.drawImage(Art.flower[i % Art.flower.length][0], World.hash(i, 7) * 72, 4 + World.hash(i, 8) * 40); Art.ell(g, 41, 41, 11, 3, 'rgba(18,12,22,.4)'); g.drawImage(lamb(), 32, 28); },
    g => { meadow(g, 200, 440); const h = Art.houses.moulin; g.drawImage(h.img, 40 - h.ax, 40 - h.ay); g.globalAlpha = 0.45; R(g, 0, 0, PW, PH, '#282460'); g.globalAlpha = 1; glow(g, 40, 32, 30, 0.9); g.drawImage(shade('gaspard', 'right'), 28 - Art.CW / 2, 54 - Art.CH); g.drawImage(shade('mathis', 'left'), 46 - Art.CW / 2, 54 - Art.CH); }, // il lui a donné la main
    g => { Art.paper(g, 0, 0, PW, PH, 9); for (let q = 0; q < 5; q++) R(g, 6, 18 + q * 5, 68, 1, '#a88458'); [[12, 32], [22, 27], [32, 34], [42, 29]].forEach(([x, y]) => { Art.ell(g, x, y, 3, 2.2, '#38202c'); R(g, x + 2, y - 12, 1, 12, '#38202c'); }); for (let i = 0; i < 3; i++) R(g, 54 + i * 7, 28, 2, 2, '#c08860'); }, // et il manque la fin
  ];
  const raconter = {
    start: () => ({ n: 0, at: [], last: 0 }), press(s, act) { if (act === 'ok' && s.t > 0.4) raconter.tell(s); }, enter() { const a = who('anselme'), spot = beside(a, 24); a.dir = (spot ? spot[0] : hero.x) < a.x ? 'left' : 'right'; },
    tell(s) { if (s.end || s.n && s.t - s.last < 0.45) return; s.last = s.at[s.n++] = s.t; [[50, 57, 62], [55, 59, 67], [57, 60, 69], [64, 66, 67]][s.n - 1].forEach((n, i) => Sound.note(s.n === 4 ? 'flute' : 'harp', n + (s.n === 4 ? 0 : 12), i * (s.n === 4 ? 0.3 : 0.06), 1.4, 0.7)); if (s.n === 4) s.end = s.t + 2; },
    tick(s) { if (s.t > HELP && s.t - s.last > 1.1) raconter.tell(s); },
    cast(s, id) { return id === 'hero' ? s.n && s.t - s.last < 1 ? { pose: s.n % 2 ? 'montre' : 'parle', open: +(s.t * 5 % 1 < 0.5) } : null : id === 'anselme' ? [{}, { pose: 'peur', mood: 'surprise' }, { pose: 'tendre', mood: 'tendre' }, { pose: 'mains', mood: 'triste' }, { pose: 'peine', mood: 'peine' }][s.n] : null; },
    draw(g, s) {
      const left = X(hero.x) > VW / 2 + 20 ? 10 : VW - 2 * (PW + 14) - 2; for (let i = 0; i < s.n; i++) {
        const t = s.t - s.at[i], k = ease(t / 0.3), x = left + i % 2 * (PW + 14), y = 42 + (i >> 1) * (PH + 14), h = Math.max(8, Math.round((PH + 8) * k)), top = y + Math.round((PH + 8 - h) / 2); Art.panel(g, x, top, PW + 8, h, 1); if (k < 1) continue; g.drawImage(tale(i), x + 4, y + 4);
        g.save(); g.beginPath(); g.rect(x + 4, y + 4, PW, PH); g.clip(); if (i === 0) { glow(g, x + 34 - Math.min(8, t * 5), y + 38, 17, 1); g.globalAlpha = Math.min(0.45, t * 0.3); g.drawImage(Art.fog, x - 90 + Math.round(t * 8), y - 60); g.globalAlpha = 1; } if (i === 1 && t % 1.6 < 0.3) star(g, x + 22, y + 18); if (i === 3 && t % 0.9 < 0.5) R(g, x + 57, y + 31, 18, 4, '#ecdaaa'); g.restore();
      }
      board(g, s.n < 4 ? 'E : raconter' : 'Et il manque la fin.', 4, s.n, s.n < 4 && s.t - s.last > 0.45);
    },
  };

  // ---------- Tendre la clé : trois petits pas. Puis on ne bouge plus, et c'est elle qui vient. ----------
  const tendre = {
    start: () => ({ n: 0, her: 0, wait: 0, no: -9 }),
    enter(s) { const a = who('helene'), spot = beside(a, 42, a.sit ? 3 : 1) || beside(a, 34, 1); s.her0 = a.x; s.from = spot || [hero.x, hero.y]; s.side = s.from[0] < a.x ? 1 : -1; s.steps = spot ? (Math.abs(spot[0] - a.x) - 25) / 3 : 0; a.dir = s.side > 0 ? 'left' : 'right'; },
    press(s, act) { if (act !== 'ok' || s.t < 0.4 || s.end || s.goal && !s.n) return; if (s.n < 3) { s.n++; s.wait = 0; s.goal = [s.from[0] + s.side * s.steps * s.n, s.from[1]]; Sound.play('frou', 0.6); Sound.note('harp', 55 + s.n * 4, 0, 0.8, 0.5); } else { s.no = s.t; s.back = (s.back || 0) + 1; if (s.back < 5) s.wait = Math.max(0, s.wait - 0.5); } },
    tick(s, dt) {
      if (s.t > HELP && s.n < 3) tendre.press(s, 'ok'); if (s.n === 3) s.wait += dt; const to = s.wait < 0.5 ? 0 : s.wait < 1.9 ? 0.62 : 1; s.her += (to - s.her) * Math.min(1, dt * (to === 1 ? 5 : 2.4));
      if (!s.end && s.her > 0.985) { s.end = s.t + 1.8; s.done = s.t; Sound.play('clank', 0.3); chime([64, 67, 71], 0.16, 0.15); }
    },
    cast(s, id) { if (id === 'hero') return s.goal ? null : { pose: s.done ? 'tendre' : 'montre', mood: s.done ? 'tendre' : '' }; if (id !== 'helene') return null; const sit = who('helene').sit ? 1 : 0; return s.done ? { pose: s.t - s.done > 0.5 ? 'serre' : 'montre', mood: s.t - s.done > 0.5 ? 'peine' : 'tendre', sit } : s.her > 0.3 ? { pose: 'montre', mood: 'peur', up: +(s.her < 0.8 && Math.sin(s.t * 28) > 0), sit } : { pose: 'serre', mood: s.n ? 'doute' : 'triste', sit }; },
    things(g, list, s) {
      const a = who('helene'), k = s.done ? ease((s.t - s.done) / 0.5) : 0, x = hero.x + (hero.dir === 'right' ? 13 : -13), hold = a.x - s.side * 8, px = x + (hold - x) * k, im = Art.icons.cle; if (s.done && s.t - s.done > 1.1) return;
      list.push([Math.max(hero.y, a.y) + 1, () => g.drawImage(im, X(px) - (im.width >> 1), Y(hero.y) - 25 + Math.round(Math.sin(s.t * 2.2) - Math.sin(k * 3.14) * 3))]);
    },
    draw(g, s) { const x = X(hero.x + (hero.dir === 'right' ? 13 : -13)); if (!s.done) { if (s.t % 1.6 < 0.25) star(g, x + 3, Y(hero.y) - 24); } else glow(g, X(who('helene').x - s.side * 8), Y(hero.y) - 19, 34, 0.6 * unit(1.8 - s.t + s.done)); board(g, s.n < 3 ? 'E : un petit pas' : s.done ? 'Elle l\'a prise.' : 'Ne bouge plus.', 3, s.n, s.n < 3 || !!s.done); },
  };

  // ---------- Barrer : onze pages, deux mots à garder. La plume refuse de toucher à ces deux-là. ----------
  const PAGE = [["Chers administrés,"], ["il a été porté à notre connaissance"], ["que l'été avait, pour ainsi dire, eu lieu."], ["Bonsoir.", 1], ["Considérant ce qui fut considéré,"], ["et sous réserve de l'annexe,"], ["merci.", 1], ["(Applaudissements nourris.)"]], lineY = i => 23 + i * 20;
  const sheet = () => sprite('sheet', () => { const [c, g] = Art.mk(272, 178); R(g, 0, 0, 272, 178, '#20100c'); Art.paper(g, 1, 1, 270, 176, 5); R(g, 1, 1, 270, 1, '#fff8e0'); for (let i = 0; i < 8; i++) R(g, 12, lineY(i) + 2, 248, 1, '#d0b480'); R(g, 20, 1, 1, 176, '#d89080'); return c; });
  const barrer = {
    bare: true,
    start: () => ({ i: 0, cut: [], no: -9, last: 0, hx: 80, hy: 30, blots: [] }), left: s => PAGE.map((_, i) => i).filter(i => !PAGE[i][1] && !s.cut[i]),
    next(s) { const l = barrer.left(s); return !l.length || s.end ? null : l.includes(s.i) ? 'ok' : l.some(q => q > s.i) ? 'down' : 'up'; },
    press(s, act, move) {
      if (s.end || s.t < 0.4) return; s.last = s.t; if (move && move[1]) { s.i = (s.i + move[1] + PAGE.length) % PAGE.length; Sound.play('move'); return; } if (act !== 'ok' || s.cut[s.i]) return;
      if (PAGE[s.i][1]) { s.no = s.t; s.nope = s.i; Sound.note('harp', 67, 0, 1.2, 0.6); Sound.note('harp', 74, 0.12, 1.2, 0.5); return; } barrer.strike(s);
    },
    strike(s) { s.cut[s.i] = s.t; Sound.play('frou', 0.7); Sound.note('harp', 48 + barrer.left(s).length * 2, 0, 0.4, 0.5); const w = Art.textWidth(PAGE[s.i][0]); s.blots.push([84 + w + 4 + World.hash(s.i, 3) * 6, lineY(s.i) + 4 + World.hash(s.i, 4) * 5]); if (barrer.left(s).length) s.i = Math.min(PAGE.length - 1, s.i + 1); else { s.done = s.t; s.end = s.t + 2.6; chime([62, 67, 71, 74], 0.12, 0.5); } },
    tick(s, dt) {
      if (s.t > HELP && s.t - s.last > 0.7) { const n = barrer.next(s); s.last = s.t; if (n === 'ok') barrer.strike(s); else if (n) s.i += n === 'down' ? 1 : -1; } const c = s.cut[s.i - 1] && s.t - s.cut[s.i - 1] < 0.32 ? s.i - 1 : s.done && s.t - s.done < 0.32 ? s.i : -1, w = c >= 0 ? Art.textWidth(PAGE[c][0]) : 0;
      const tx = c >= 0 ? 80 + (w + 8) * unit((s.t - s.cut[c]) / 0.3) : 76, ty = lineY(c >= 0 ? c : s.i) + 5; s.hx += (tx - s.hx) * Math.min(1, dt * (c >= 0 ? 40 : 14)); s.hy += (ty - s.hy) * Math.min(1, dt * 14);
    },
    draw(g, s) {
      const open = ease(s.t / 0.25), drop = Math.round((1 - open) * 30); g.globalAlpha = 0.55 * open; R(g, 0, 0, VW, VH, '#0c0a20'); g.globalAlpha = 1; g.save(); g.translate(0, drop); R(g, 59, 10, 272, 178, 'rgba(12,6,20,.5)'); g.drawImage(sheet(), 56, 6);
      PAGE.forEach(([line, keep], i) => {
        const y = lineY(i), w = Art.textWidth(line), c = s.cut[i], here = i === s.i && !s.done, shine = keep ? Math.max(1 - (s.t - s.no) / 0.7, 0) * (s.nope === i) + (s.done ? unit((s.t - s.done) / 0.5) : 0) : 0; if (here) R(g, 78, y - 2, 240, 13, 'rgba(240,184,72,.35)');
        g.globalAlpha = c ? Math.max(s.done ? 0.25 : 0.5, 1 - (s.t - c) * 1.6) : 1; Art.text(g, line, 84, y - (keep && s.nope === i && s.t - s.no < 0.3 ? 2 : 0), shine ? '#a83c34' : '#402838', null); g.globalAlpha = 1; if (shine > 0.3 && s.t % 0.6 < 0.4) { star(g, 80, y - 1, '#d07c18'); star(g, 88 + w, y + 7, '#d07c18'); }
        if (c) { const k = unit((s.t - c) / 0.3); g.globalAlpha = s.done ? 0.5 : 1; for (let q = 0; q < (w + 6) * k; q++) R(g, 81 + q, y + 4 + Math.sin(q * 0.23 + i) * 1.3, 1, 2, '#3c3078'); g.globalAlpha = 1; }
      });
      for (const [x, y] of s.blots) { Art.ell(g, x, y, 2.4, 2, '#3c3078'); R(g, x + 3, y + 2, 1, 1, '#3c3078'); }
      const shake = s.t - s.no < 0.35 ? Math.sin(s.t * 60) * 2 : 0; if (!s.done || s.t - s.done < 0.4) g.drawImage(quill(), Math.round(s.hx + shake - 1), Math.round(s.hy - 14)); g.restore();
      board(g, s.done ? 'Bonsoir. Merci.' : s.t - s.no < 0.9 ? 'Non, pas celui-là.' : 'Flèches, puis E : barrer', 0, 0, !!s.done);
    },
  };

  // ---------- Souffler : « Doucement. Quand il se redresse. » ----------
  const souffler = {
    start: () => ({ x: 0, v: 0, a: 0.3, w: 0, last: 0, puffs: [], drops: [], n: 0 }), good: s => s.a < 0.05 && !s.end && s.t - s.last > 0.5, view: () => [350, 648],
    enter(s) { s.look = { x: 340 }; if (free(388, 670)) s.goal = [388, 670]; for (const id of ['mathis', 'nestor', 'yvon']) if (who(id).visible) who(id).dir = 'left'; }, at: s => { const u = ease(s.x); return [348 - u * 44, 646 - u * 6 + Math.sin(s.t * 2.4) * 0.7]; },
    press(s, act) {
      if (act !== 'ok' || s.end || s.t < 0.5 || s.t - s.last < 0.4) return; const g = souffler.good(s), [x, y] = souffler.at(s); s.last = s.t; s.n++; s.v += g ? 0.27 : 0.08; s.w += g ? 0.7 : 2.6; s.puffs.push({ t: 0, g }); Sound.play('vent', 0.4);
      if (g) Sound.note('flute', 67 + s.n * 2, 0.1, 0.6, 0.5); else { Sound.play('flac', 0.5); for (let i = 0; i < 7; i++) s.drops.push({ x, y, vx: (Math.random() - 0.3) * 44, vy: -20 - Math.random() * 30, t: 0 }); }
    },
    tick(s, dt) {
      if (s.t > HELP && souffler.good(s) && s.t - s.last > 1) souffler.press(s, 'ok'); s.w += (-9 * (s.a - 0.1) - 1.5 * s.w + (s.done ? 0 : 1.7 * Math.sin(s.t * 3))) * dt; s.a = Math.max(-0.6, Math.min(0.75, s.a + s.w * dt)); s.v *= Math.exp(-dt * 0.95); s.x = Math.min(1, s.x + s.v * dt); for (const l of [s.puffs, s.drops]) for (const p of l) p.t += dt; for (const p of s.drops) { p.vy += 130 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } s.puffs = s.puffs.filter(p => p.t < 0.9); s.drops = s.drops.filter(p => p.t < 0.5);
      if (s.x > 0.97 && !s.end) { s.done = s.t; s.end = s.t + 2; chime([67, 71, 74, 79], 0.13); Sound.croak(72, 0.6); for (const id of ['hero', 'mathis', 'nestor']) who(id).act = { what: 'saut', t: clock }; }
    },
    cast(s, id) { if (id === 'hero') return s.done ? { pose: 'joie', mood: 'joie' } : s.t - s.last < 0.4 && s.n ? { pose: 'bouche', mood: 'surprise', open: 1 } : { pose: 'assis' }; if (id !== 'mathis' && id !== 'nestor') return null; return s.done ? { pose: 'joie', mood: 'joie' } : s.a > 0.45 ? { pose: 'peur', mood: 'peur' } : id === 'mathis' ? { pose: 'serre' } : {}; },
    things(g, list, s) {
      list.push([600, () => {
        const [bx, by] = souffler.at(s), x = X(bx), y = Y(by), im = toy(); Art.ell(g, x + 1, y + 1, 9, 2.6, 'rgba(12,16,60,.45)'); if (s.v > 0.04) for (let i = 1; i < 5; i++) { g.globalAlpha = 0.8 - i * 0.16; R(g, x + 6 + i * 5, y - i, 4, 1, '#e4f8ff'); R(g, x + 6 + i * 5, y + 1 + i, 4, 1, '#e4f8ff'); } g.globalAlpha = 1;
        g.save(); g.translate(x, y); g.rotate(s.done ? s.a * 0.3 : s.a); g.drawImage(im, -8, -15); g.restore(); R(g, x - 8, y + 1, 16, 1, '#90dcf8'); for (const p of s.drops) R(g, X(p.x), Y(p.y), 1, 2, '#e4f8ff'); if (s.n) ripple(g, x, y + 1, s.t * 1.2 % 1);
      }]);
    },
    draw(g, s) {
      const [bx, by] = souffler.at(s), on = souffler.good(s), fx = hero.x - 8, fy = hero.y - 20; for (const p of s.puffs) { g.globalAlpha = unit(1 - p.t / 0.9); for (let i = 0; i < 5; i++) { const q = Math.min(1, p.t * 1.5 + i * 0.08); R(g, X(fx + (bx + 4 - fx) * q), Y(fy + (by - 9 - fy) * q) + (i - 2) * 4 * q, 5, 1, '#ffffff'); } g.globalAlpha = 1; }
      if (!s.end) ring(g, bx, by - 6, unit((s.a - 0.05) * 1.8), on); board(g, s.done ? 'Il flotte !' : 'E quand il se redresse', 5, Math.floor(s.x * 5.1), on || !!s.done);
    },
  };

  // ---------- Caresser : un chat, cinq endroits, et un seul qu'il ne faut pas. ----------
  const ZONES = [["l'oreille", 3, 1, 0.24], ['le menton', 4, 5, 0.3], ['le dos', 9, 7, 0.24], ['le ventre', 5, 9, -1], ['la queue', 12, 9, 0.04]]; // où, sur le chat assis tourné vers la gauche de l'image
  const caresser = {
    start: () => ({ z: 2, joy: 0, used: [0, 0, 0, 0, 0], last: -1, no: -9, hearts: [], shown: 0 }), enter() { beside(cat, 16, 1); },
    next(s) { if (s.end) return null; let b = 0; for (const i of [0, 1, 2]) if (s.used[i] < s.used[b]) b = i; return s.z === b ? 'ok' : s.z > b ? 'left' : 'right'; },
    at(i) { const im = Art.cat.assis[cat.dir][0], x = ZONES[i][1] + 1; return [X(cat.x) - (im.width >> 1) + (cat.dir === 'left' ? im.width - 1 - x : x), Y(cat.y) - im.height + 3 + ZONES[i][2]]; },
    press(s, act, move) {
      if (s.end || s.t < 0.4 || s.t - s.no < 0.7) return; if (move && (move[0] || move[1])) { s.idle = s.t; s.z = (s.z + (move[0] || move[1]) + ZONES.length) % ZONES.length; Sound.play('move'); return; } if (act !== 'ok' || s.t - s.last < 0.55) return; s.idle = s.last = s.t; s.at = s.z; const like = ZONES[s.z][3];
      if (like < 0) { s.no = s.t; s.joy = Math.max(0, s.joy - 0.06); Sound.play('toc', 0.8); Sound.play('frou', 0.6); return; }
      s.joy = Math.min(1, s.joy + like / (s.used[s.z] + 1) ** 0.6); s.used[s.z]++; if (like > 0.1) { Sound.play('ronron'); Sound.note('musicbox', 72 + s.used.reduce((a, b) => a + b) * 2, 0, 0.8, 0.5); s.hearts.push({ x: World.hash(s.used[s.z], s.z) * 16 - 8, t: 0 }); } else Sound.play('frou', 0.4); if (s.joy >= 0.98) { s.done = s.t; s.end = s.t + 2.4; [67, 72, 76, 79].forEach((n, i) => Sound.note('musicbox', n, 0.3 + i * 0.14, 1.2, 0.6)); }
    },
    tick(s, dt) {
      if (s.t > HELP && s.t - (s.idle || 0) > 0.9) { const n = caresser.next(s); if (n === 'ok') caresser.press(s, 'ok'); else if (n) { s.z += n === 'left' ? -1 : 1; s.idle = s.t; } }
      s.shown += (s.joy - s.shown) * Math.min(1, dt * 6); for (const h of s.hearts) h.t += dt; s.hearts = s.hearts.filter(h => h.t < 1.4); cat.love = s.done ? clock - 0.2 : clock - 2.5; // éveillé ; le cœur, c'est à la fin
    },
    cast(s, id) { if (id !== 'hero') return null; const f = s.t - s.last; return s.t - s.no < 0.7 ? { pose: 'surprise', mood: 'surprise' } : { pose: 'assis', mood: s.done ? 'joie' : s.used.some(Boolean) ? 'tendre' : '', up: +(f < 0.5 && s.last > 0 && f * 8 % 1 < 0.5) }; },
    draw(g, s) {
      const mad = s.t - s.no < 0.7, [x, y] = caresser.at(s.z), [name] = ZONES[s.z];
      for (const h of s.hearts) { const hx = Math.round(X(cat.x) + h.x + Math.sin(h.t * 6) * 3), hy = Math.round(Y(cat.y) - 16 - h.t * 18); g.globalAlpha = 1 - unit((h.t - 0.8) / 0.6); for (const [o, col] of [[1, '#50182c'], [0, '#f86880']]) { R(g, hx - 3 - o, hy - o, 3 + o, 2 + o * 2, col); R(g, hx + 1, hy - o, 3 + o, 2 + o * 2, col); R(g, hx - 3 - o, hy + 1, 7 + o * 2, 1 + o, col); R(g, hx - 2 - o, hy + 2, 5 + o * 2, 1 + o, col); R(g, hx - 1 - o, hy + 3, 3 + o * 2, 1 + o, col); R(g, hx, hy + 4, 1, 1 + o, col); } R(g, hx - 2, hy, 1, 1, '#ffd0d8'); g.globalAlpha = 1; }
      if (mad) { const im = Art.emotes['!']; g.drawImage(im, X(cat.x) - 6, Y(cat.y) - 30); } else if (!s.done) { const b = y - 11 + Math.round(Math.sin(s.t * 5)); for (let i = 0; i < 4; i++) { R(g, x - 4 + i, b + i, 9 - i * 2, 2, '#181028'); R(g, x - 3 + i, b + i, 7 - i * 2, 1, '#f8d048'); } }
      const text = mad ? 'Pas là.' : s.done ? 'Il ronronne.' : 'E : ' + name; board(g, text, 9, Math.round(s.shown * 9), !mad && s.t - s.last > 0.55); if (!mad && !s.done) for (const d of [-1, 1]) arrow(g, VW / 2 + d * 45, VH - 23, d, false);
    },
  };

  const GESTES = { sonner, accorder, clouer, cueillir, attendre, mousse, raconter, tendre, barrer, souffler, caresser }, own = () => mode === 'geste' && now && GESTES[now.name];
  function start(name, then) { now = { name, then, t: 0, ...GESTES[name].start() }; mode = 'geste'; hero.moving = false; held.clear(); if (GESTES[name].enter) GESTES[name].enter(now); if (kept) snapCamera(); }
  function restore() { if (kept) { inside = kept.inside; for (const [p, was] of kept.all) Object.assign(p, was); } kept = null; }
  function finish() { const { then } = now, moved = !!kept; if (now.goal) [hero.x, hero.y] = now.goal; hero.walk = 0; restore(); now = null; then(); if (moved) snapCamera(); }
  const press = (act, move) => (act === 'cancel' ? now.t > 0.4 && finish() : GESTES[now.name].press(now, act, move));
  function tick(dt) { if (mode !== 'geste' || !now) return; now.t += dt; if (now.end && now.t > now.end) return finish(); walk(dt); GESTES[now.name].tick(now, dt); }
  // Par-dessus le village : le bandeau, l'anneau. Un fondu seulement quand la scène change d'endroit.
  function draw(g) { if (!own()) return; own().draw(g, now); const a = kept ? Math.max(1 - now.t / 0.35, now.end ? (now.t - now.end + 0.35) / 0.35 : 0) : 0; if (a > 0.01) { g.globalAlpha = Math.min(1, a); R(g, 0, 0, VW, VH, '#080610'); g.globalAlpha = 1; } }
  return {
    start, press, tick, draw, balcony, GESTES, get now() { return now; }, reset() { restore(); now = null; },
    view: () => own() && own().view ? own().view(now) : null, walking: () => !!own() && !!now.goal, // la caméra ; le héros qui se place
    cast: id => own() && own().cast ? id === 'hero' && now.goal ? null : own().cast(now, id) : null, // la pose de chacun
    things(g, list) { if (own() && own().things) own().things(g, list, now); }, // ce qui se pose dans le décor
    bare: () => !!own() && !!own().bare, // pas d'horloge à l'écran
    hides: id => !!own() && now.herb === id, swing: () => own() && now.name === 'sonner' ? Math.sin(now.p) * now.A * 0.62 : null,
  };
})();
