// Des gestes, au milieu d'un dialogue : sonner, accorder, clouer. En gros plan, sans un mot.
// Aucun ne peut rater, et si personne n'appuie, les mains finissent seules.
const Mains = (() => {
  const unit = v => Math.max(0, Math.min(1, v)), ease = v => { const u = unit(v); return u * u * (3 - 2 * u); }, HELP = 11; // au bout de onze secondes, un coup de main
  let now = null;
  const E = (g, x, y, a, b, col) => Art.ell(g, x, y, a, b, col), R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const glow = (g, x, y, r, a, col = '255,210,110') => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = unit(a); g.drawImage(halo(col), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  function key(g, x, y, sign, on) { // une touche de clavier, enfoncée quand c'est le moment
    const d = on ? 2 : 0; R(g, x - 10, y - 8, 20, 18, '#181028'); R(g, x - 9, y + 5, 18, 4, '#7c6c98'); R(g, x - 9, y - 7 + d, 18, 13, on ? '#ffe890' : '#c8bce0'); R(g, x - 9, y - 7 + d, 18, 1, '#ffffff');
    if (sign === 'E') Art.text(g, Manette.keyed('E'), x - 2, y - 4 + d, '#281838', null); else for (let i = 0; i < 5; i++) R(g, x + (sign === '<' ? -4 + i : 3 - i), y - 1 - i + d, 2, 1 + i * 2, '#281838');
  }
  function fist(g, x, y, skin, sleeve, side = 1) { // une main fermée, vue de près ; la manche part vers le bord
    const dark = Art.shade(skin, -0.45), low = Art.shade(skin, -0.18), hi = Art.shade(skin, 0.28); R(g, side > 0 ? x + 12 : x - 412, y - 11, 400, 24, '#1c1018'); R(g, side > 0 ? x + 13 : x - 412, y - 10, 399, 22, sleeve); R(g, side > 0 ? x + 13 : x - 412, y - 10, 399, 5, Art.shade(sleeve, 0.25)); R(g, side > 0 ? x + 13 : x - 412, y + 7, 399, 5, Art.shade(sleeve, -0.3));
    E(g, x + side * 3, y + 1, 15, 13, '#1c1018'); E(g, x + side * 3, y + 1, 14, 12, low); E(g, x + side * 2, y - 2, 11, 8, skin); for (let i = 0; i < 4; i++) { R(g, x - 11, y - 9 + i * 5, 17, 5, dark); R(g, x - 10, y - 9 + i * 5, 15, 4, i < 2 ? skin : low); R(g, x - 10, y - 9 + i * 5, 9, 1, hi); }
  }

  // ---------- Sonner : on tire quand la corde est en haut, et la cloche prend son élan. À contretemps, ça ne coûte rien. ----------
  let bellArt = null; const bell = () => bellArt ||= (() => {
    const [c, g] = Art.mk(110, 96); for (let y = 0; y < 78; y++) { const u = y / 78, w = Math.round(17 + 16 * Math.pow(u, 0.7) + (u > 0.72 ? (u - 0.72) * 62 : 0)); for (let x = -w; x <= w; x++) { const v = x / w, edge = Math.abs(x) >= w - 1; g.fillStyle = edge ? '#2c1410' : v < -0.72 ? '#8c4c1c' : v < -0.42 ? '#d8902c' : v < -0.22 ? '#ffe48c' : v < 0.2 ? '#e8a83c' : v < 0.6 ? '#b87024' : '#7c401c'; g.fillRect(55 + x, 8 + y, 1, 1); } }
    for (const y of [20, 23, 62, 66]) for (let x = 0; x < 110; x++) { const p = g.getImageData(x, y, 1, 1).data; if (p[3] && p[0] > 60) { g.fillStyle = y % 2 ? '#fff0b0' : '#6c3818'; g.fillRect(x, y, 1, 1); } } // les filets du fondeur
    E(g, 55, 87, 50, 5, '#2c1410'); E(g, 55, 86, 48, 4, '#c88030'); E(g, 55, 87, 42, 3, '#401c14'); R(g, 49, 0, 12, 10, '#2c1410'); R(g, 51, 1, 8, 9, '#a86428'); for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(60,120,96,.5)'; g.fillRect(26 + World.hash(i, 3) * 58, 40 + World.hash(i, 4) * 40, 3, 2); } return c;
  })();
  let loft = null; const belfry = () => loft ||= (() => {
    const [c, g] = Art.mk(VW, VH); R(g, 0, 0, VW, VH, '#4c4468'); for (let y = 0; y < VH; y += 14) for (let x = (y / 14 % 2) * -14; x < VW; x += 28) { const h = World.hash(x + 40, y); R(g, x, y, 27, 13, h > 0.7 ? '#645c84' : h > 0.35 ? '#5a5078' : '#50476c'); R(g, x, y, 27, 1, '#7c7498'); R(g, x, y + 12, 27, 1, '#383050'); }
    for (const x of [62, 322]) { for (let y = 30; y < 160; y++) { const w = y < 62 ? Math.sqrt(Math.max(0, 32 * 32 - (62 - y) ** 2)) : 32; R(g, x - w - 3, y, w * 2 + 6, 1, '#2c2440'); R(g, x - w, y, w * 2, 1, y < 120 ? '#1c2c60' : '#283c74'); } for (let i = 0; i < 14; i++) R(g, x - 26 + World.hash(i, x) * 52, 44 + World.hash(i, x + 1) * 60, 1, 1, '#fff8d8'); R(g, x - 36, 158, 72, 7, '#8c84a8'); R(g, x - 36, 158, 72, 2, '#b4acc8'); for (let i = 0; i < 11; i++) { const w = 7 + World.hash(i, 9) * 9; E(g, x - 30 + i * 6, 158 - World.hash(i, 8) * 7, w * 0.6, w, '#142048'); } R(g, x - 34, 158, 68, 8, '#8c84a8'); R(g, x - 34, 158, 68, 2, '#b4acc8'); }
    for (let y = 30; y < 175; y++) for (const x of [62, 322]) if (y < 165) { R(g, x - 40, y, 6, 1, '#50476c'); R(g, x + 34, y, 6, 1, '#50476c'); }
    R(g, 0, 18, VW, 22, '#2c1814'); R(g, 0, 19, VW, 19, '#7c4c30'); R(g, 0, 19, VW, 4, '#a87048'); R(g, 0, 33, VW, 5, '#502c20'); for (let i = 0; i < 20; i++) R(g, World.hash(i, 5) * VW, 24 + World.hash(i, 6) * 9, 24, 1, '#643c28'); return c;
  })();
  const sonner = {
    start: () => ({ A: 0.12, p: 0, used: false, hits: 0, dust: [], ring: -9, side: 0 }),
    good: s => Math.sin(s.p) > 0.3, pulled(s) { if (s.used || s.hits) return; if (!sonner.good(s)) { if (s.t - (s.creak || -1) > 0.4) { s.creak = s.t; Sound.play('move'); } return; } s.used = true; s.A = Math.min(1, s.A + 0.24); s.jerk = 0.25; Sound.play('toc', 0.9); Sound.note('harp', 43, 0, 0.5, 0.4 + s.A * 0.3); for (let i = 0; i < 14; i++) s.dust.push({ x: 120 + Math.random() * 150, y: 40, v: 20 + Math.random() * 40, t: 0 }); },
    press(s, act) { if (act === 'ok') sonner.pulled(s); },
    tick(s, dt) {
      const before = Math.cos(s.p); s.p += dt * 3.2; s.jerk = Math.max(0, (s.jerk || 0) - dt); if (Math.sin(s.p) < 0) s.used = false; if (s.t > HELP && sonner.good(s) && Math.sin(s.p) > 0.9) sonner.pulled(s);
      if (s.A >= 0.98 && Math.sign(before) !== Math.sign(Math.cos(s.p))) { s.hits++; s.ring = s.t; Sound.play('bell'); bellRing = 3; for (let i = 0; i < 26; i++) s.dust.push({ x: 60 + Math.random() * 264, y: 38, v: 30 + Math.random() * 70, t: 0 }); if (s.hits === 3) s.end = s.t + 1.1; }
      for (const d of s.dust) { d.t += dt; d.y += d.v * dt; } s.dust = s.dust.filter(d => d.t < 2.4).slice(-90);
    },
    draw(g, s) {
      const quake = s.t - s.ring < 0.25 ? Math.round(Math.sin(s.t * 90) * 2) : 0, a = Math.sin(s.p) * s.A * 0.62; g.drawImage(belfry(), quake, 0); glow(g, 192, 90, 130, 0.35 + s.A * 0.3); const since = s.t - s.ring; if (since < 1.4) { g.strokeStyle = '#fff0b0'; g.lineWidth = 2; for (const d of [0, 0.15, 0.3]) { const u = (since - d) / 1.1; if (u > 0 && u < 1) { g.globalAlpha = (1 - u) * 0.7; g.beginPath(); g.arc(192, 96, 40 + u * 220, 0, 7); g.stroke(); } } g.lineWidth = 1; g.globalAlpha = 1; }
      g.save(); g.translate(192 + quake, 36); g.rotate(a); const swing = Math.max(-0.5, Math.min(0.5, -Math.cos(s.p) * s.A * 0.5)); g.save(); g.translate(0, 14); g.rotate(swing); R(g, -2, 0, 4, 74, '#2c1c24'); E(g, 0, 78, 8, 8, '#1c1018'); E(g, -1, 77, 6, 6, '#645870'); g.restore(); g.drawImage(bell(), -55, 0); g.restore();
      R(g, 176, 26, 32, 12, '#2c1814'); R(g, 177, 27, 30, 10, '#686080'); R(g, 177, 27, 30, 3, '#a098b8');
      const y = 150 - Math.sin(s.p) * s.A * 26 + (s.jerk ? 9 : 0) - 6, x = 276; R(g, x - 3, 38, 6, 56 - Math.sin(s.p) * s.A * 26, '#1c1018'); for (let q = 38; q < 92 - Math.sin(s.p) * s.A * 26; q += 4) R(g, x - 2, q, 4, 3, q % 8 ? '#8c8478' : '#a49c8c'); // le bout d'autrefois, puis la corde neuve
      const k = 92 - Math.sin(s.p) * s.A * 26; R(g, x - 3, k, 6, VH, '#1c1018'); for (let q = k; q < VH; q += 4) { R(g, x - 2, q, 4, 3, '#e8c888'); R(g, x - 2, q + 2, 4, 1, '#b08850'); } E(g, x, k + 1, 8, 7, '#1c1018'); E(g, x, k + 1, 7, 6, '#d8b070'); E(g, x - 2, k - 1, 4, 3, '#fff0c0'); R(g, x + 6, k + 3, 9, 3, '#d8b070');
      fist(g, x, y, '#e0ac84', '#94663c', 1); fist(g, x, y + 27, '#f0b890', '#2c9c94', -1); fist(g, x, y + 52, '#e0ac84', '#94663c', 1);
      for (const d of s.dust) { g.globalAlpha = 0.6 * (1 - d.t / 2.4); R(g, d.x + Math.sin(d.t * 3 + d.v) * 4, d.y, 2, 1, '#f0e0c0'); } g.globalAlpha = 1; if (!s.hits) key(g, x + 44, 100, 'E', sonner.good(s) && !s.used);
    },
  };

  // ---------- Accorder : la vague bleue doit épouser la vague d'or ----------
  const STRINGS = [[55, -4], [62, 3.2], [67, -5]], accorder = {
    start: () => ({ i: 0, off: STRINGS[0][1], rest: 0, beat: 0, turn: 0, at: 0, done: [] }),
    press() {},
    tick(s, dt) {
      if (s.end) return; if (s.rest > 0) { if ((s.rest -= dt) <= 0) { if (++s.i >= 3) { s.i = 2; [43, 55, 62, 67, 71].forEach((n, i) => Sound.note('guitar', n, i * 0.07, 2, 0.9)); s.end = s.t + 1.3; s.strum = s.t; } else { s.off = STRINGS[s.i][1]; s.at = s.t; } } return; }
      let way = [...held].reduce((v, c) => v + (MOVES[c] ? MOVES[c][0] : 0), 0); if (s.t - s.at > HELP * 0.6) way = -Math.sign(s.off); if (s.t < 0.5) way = 0;
      const was = s.off; s.off = Math.max(-6, Math.min(6, s.off + Math.sign(way) * 3 * dt)); s.turn += Math.sign(way) * dt * 5; if ((s.beat += dt) > 0.36) { s.beat = 0; s.odd = !s.odd; s.odd ? Sound.note('harp', STRINGS[s.i][0], 0, 0.5, 0.35) : Sound.note('guitar', STRINGS[s.i][0] + s.off, 0, 0.5, 0.75); }
      if (way && (Math.abs(s.off) < 0.3 || Math.sign(was) !== Math.sign(s.off))) { s.off = 0; s.done.push(s.i); s.rest = 0.75; Sound.note('harp', STRINGS[s.i][0] + 12, 0, 1.2, 0.8); Sound.note('guitar', STRINGS[s.i][0], 0, 1.2, 0.9); }
    },
    draw(g, s) {
      R(g, 0, 0, VW, VH, '#241838'); for (let i = 0; i < 9; i++) R(g, 0, i * 24, VW, 12, i % 2 ? '#281c40' : '#2c2046'); glow(g, 210, 58, 150, 0.4, '255,190,110');
      // le manche, les cases, les chevilles
      R(g, 92, 112, VW, 70, '#1c1018'); R(g, 92, 114, VW, 66, '#5c3424'); R(g, 92, 114, VW, 4, '#8c5838'); R(g, 92, 174, VW, 6, '#3c2018'); for (let x = 150; x < VW; x += 58) { R(g, x, 114, 3, 66, '#d8c890'); R(g, x + 3, 114, 1, 66, '#2c1814'); } for (const x of [208, 324]) E(g, x + 31, 147, 4, 4, '#f0e8d0');
      for (let x = 14; x < 96; x++) { const h = 40 + Math.sin((x - 14) / 82 * 3.1) * 9; R(g, x, 147 - h, 1, h * 2, '#1c1018'); R(g, x, 149 - h, 1, h * 2 - 4, '#a8683c'); R(g, x, 149 - h, 1, 5, '#d8985c'); R(g, x, 141 + h, 1, 4, '#6c3c24'); } R(g, 90, 112, 6, 70, '#f0e8d0'); R(g, 95, 112, 1, 70, '#a89c80');
      [0, 1, 2].forEach(i => { const y = 127 + i * 20, px = 34 + i * 20, on = i === s.i && !s.end, live = on && !s.rest || s.strum && s.t - s.strum < 1.4, amp = live ? 2.4 : s.rest > 0 && on ? 3 : 0; for (let x = px; x < VW; x += 2) R(g, x, y + (x > 96 ? Math.sin((x - 96) / 288 * Math.PI) * Math.sin(s.t * 70 + i) * amp : 0), 2, i === 2 ? 1 : 2, i === 2 ? '#e8f0ff' : s.done.includes(i) ? '#ffe49c' : '#c8b48c'); E(g, px, y, 5, 5, '#1c1018'); E(g, px, y, 4, 4, '#f0e8d0');
        const top = i % 2 ? 196 : 92, a = on ? s.turn : i, w = 6 + Math.abs(Math.cos(a)) * 7; R(g, px - 2, Math.min(top, y), 4, Math.abs(top - y), '#1c1018'); R(g, px - 1, Math.min(top, y), 2, Math.abs(top - y), '#6c3c24'); E(g, px, top, w + 1, 7, '#1c1018'); E(g, px, top, w, 6, on ? '#f0a850' : '#a8683c'); E(g, px - w * 0.3, top - 2, w * 0.4, 2, '#ffe0a0'); });
      // les deux vagues
      const hue = s.rest > 0 || s.end ? 1 : 0, wave = (len, col, thick, lift) => { for (let x = 24; x < 360; x += 1) { const f = Math.min(1, (x - 24) / 40, (360 - x) / 40); R(g, x, 56 + lift + Math.sin((x - 192) / len * 6.283 - s.t * 4) * 17 * f, 1, thick, col); } };
      if (hue) { glow(g, 192, 56, 90 + Math.sin(s.t * 20) * 6, 0.7); wave(48, '#ffffff', 3, 0); } else { wave(48, '#6c4c1c', 3, 1); wave(48, '#ffd060', 2, 0); wave(48 * 2 ** (-s.off / 7), '#142c50', 3, 1); wave(48 * 2 ** (-s.off / 7), '#78d0ff', 2, 0); }
      if (!hue) { const slow = s.t - s.at > 2.5, way = -Math.sign(s.off); key(g, 178, 98, '<', slow && way < 0 && s.t % 0.6 < 0.3); key(g, 206, 98, '>', slow && way > 0 && s.t % 0.6 < 0.3); }
    },
  };

  // ---------- Clouer : on frappe quand le marteau est en haut. De toute façon, ce sera de travers. ----------
  const clouer = {
    start: () => ({ n: 0, deep: [0, 0], tilt: [0, 0], a: 0, hit: -9, x: 132, chips: [], blows: 0 }),
    up: s => 0.5 - 0.5 * Math.cos(s.a), press(s, act) { if (act === 'ok' && s.t > 0.4) clouer.strike(s); },
    strike(s) { if (s.end || s.t - s.hit < 0.42) return; const p = clouer.up(s); s.hit = s.t; s.a = 0; s.blows++; s.pow = p; s.land = false; },
    tick(s, dt) {
      if (s.t - s.hit > 0.24) s.a += dt * 3.4; const X = [132, 236][s.n]; s.x += (X - s.x) * Math.min(1, dt * 7); if (s.t > HELP && clouer.up(s) > 0.95) clouer.strike(s);
      if (!s.land && s.hit > 0 && s.t - s.hit > 0.07) { s.land = true; s.deep[s.n] = Math.min(1, s.deep[s.n] + 0.18 + 0.2 * s.pow); s.tilt[s.n] += (s.n ? -1 : 1) * (0.05 + (1 - s.pow) * 0.08); Sound.play('toc'); Sound.note('musicbox', 58 + s.deep[s.n] * 14, 0, 0.2, 0.45); for (let i = 0; i < 12; i++) s.chips.push({ x: X, y: 118, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 80, t: 0 }); if (s.deep[s.n] >= 1) { if (s.n) { s.end = s.t + 1.1; [67, 71, 74].forEach((n, i) => Sound.note('harp', n, 0.15 + i * 0.1, 0.9, 0.7)); } else s.next = s.t + 0.35; } }
      if (s.next && s.t > s.next) { s.next = 0; s.n = 1; s.a = 0; } for (const c of s.chips) { c.t += dt; c.vy += 260 * dt; c.x += c.vx * dt; c.y += c.vy * dt; } s.chips = s.chips.filter(c => c.t < 0.7);
    },
    draw(g, s) {
      const late = state.min > 18.5 * 60, jolt = s.t - s.hit > 0.07 && s.t - s.hit < 0.16 ? 2 : 0; for (let y = 0; y < 130; y++) R(g, 0, y, VW, 1, late ? `rgb(${40 + y * 0.9},${40 + y * 0.4},${92 + y * 0.2})` : `rgb(${120 + y * 0.8},${190 + y * 0.35},${240 + y * 0.08})`);
      if (!s.view || s.late !== late) { s.late = late; const [c, q] = Art.mk(VW, VH), tone = (col, k = 0) => Art.shade(col, k - (late ? 0.5 : 0)); s.view = c; // le village, vu du balcon
        for (let i = 0; i < 24; i++) E(q, i * 17, 100 + World.hash(i, 7) * 5, 14, 13, tone('#3c7c58', i % 2 ? 0.1 : 0)); for (let i = 0; i < 6; i++) { const x = 6 + i * 66 + World.hash(i, 2) * 12, w = 46 + World.hash(i, 3) * 10, y = 94 + World.hash(i, 5) * 8, col = ['#c85c3c', '#5484bc', '#b89848'][i % 3]; R(q, x + 5, y, w - 10, 60, tone('#e8d8b8')); R(q, x + 5, y, w - 10, 3, tone('#8c5c40')); for (let r = 0; r < 20; r++) { const e = r * 0.55; R(q, x + 10 - e, y - 18 + r, w - 20 + e * 2, 1, tone(col, r % 4 === 3 ? -0.25 : r < 2 ? 0.25 : 0)); } R(q, x + w - 20, y - 26, 7, 12, tone('#8c8098')); R(q, x + 13, y + 7, 9, 9, late ? '#ffd878' : '#7cb4e0'); R(q, x + w - 22, y + 7, 9, 9, late ? '#ffd878' : '#7cb4e0'); }
        for (let i = 0; i < 20; i++) { E(q, i * 21, 128, 17, 11 + World.hash(i, 4) * 9, tone('#2c6c34')); E(q, i * 21 - 4, 124, 9, 6, tone('#58a040')); } R(q, 0, 128, VW, 90, tone('#4c8c3c')); for (let i = 0; i < 90; i++) R(q, World.hash(i, 11) * VW, 158 + World.hash(i, 12) * 56, 5, 1, tone(i % 2 ? '#6cac48' : '#3c7834')); for (let x = 0; x < VW; x++) { const y = 188 + Math.sin(x / 40) * 7; R(q, x, y, 1, 13, tone('#c89c64')); } }
      g.drawImage(s.view, 0, 0);
      R(g, 0, 116 + jolt, VW, 44, '#2c1410'); R(g, 0, 118 + jolt, VW, 40, '#a4643c'); R(g, 0, 118 + jolt, VW, 5, '#e0a468'); R(g, 0, 150 + jolt, VW, 8, '#6c3c24'); for (let i = 0; i < 16; i++) R(g, World.hash(i, 5) * VW, 126 + World.hash(i, 6) * 22 + jolt, 34, 1, '#84502c'); for (let x = 20; x < VW; x += 60) { R(g, x, 158 + jolt, 18, 60, '#2c1410'); R(g, x + 1, 158 + jolt, 16, 60, '#8c5434'); R(g, x + 1, 158 + jolt, 4, 60, '#c88850'); }
      [132, 236].forEach((x, i) => { if (i > s.n) return; const len = 34 * (1 - s.deep[i]) + 2; g.save(); g.translate(x, 119 + jolt); g.rotate(s.tilt[i]); R(g, -3, -len, 6, len, '#1c1420'); R(g, -2, -len, 4, len, '#a8a8c0'); R(g, -2, -len, 1, len, '#f0f4ff'); R(g, -7, -len - 4, 14, 5, '#1c1420'); R(g, -6, -len - 3, 12, 3, '#c8c8dc'); g.restore(); });
      const nail = [132, 236][s.n], child = !!state.cur.sauvee; if (s.deep[s.n] < 0.7 && !s.end) { const x = nail - 14, y = 108; R(g, x - 160, y - 3, 146, child ? 17 : 22, '#1c1018'); R(g, x - 160, y - 2, 145, child ? 15 : 20, child ? '#f0b840' : '#4c9858'); R(g, x - 160, y - 2, 145, 4, child ? '#ffe48c' : '#80c480'); E(g, x - 8, y + 6, 12, child ? 9 : 11, '#1c1018'); E(g, x - 8, y + 6, 11, child ? 8 : 10, '#f0b48c'); for (const o of [0, 7]) { R(g, x - 4, y + o - 2, 17, 7, '#1c1018'); R(g, x - 4, y + o - 1, 16, 5, '#f0b48c'); R(g, x - 4, y + o - 1, 14, 2, '#ffdcc0'); } }
      const f = s.t - s.hit, lift = f < 0.07 ? 1 - f / 0.07 : f < 0.24 ? 0 : clouer.up(s), top = 119 - 34 * (1 - s.deep[s.n]) - 6; g.save(); g.translate(s.x + 104, 104 + (top - 92) * 0.7); g.rotate(lift * 0.85 + (f < 0.24 ? 0 : 0.08)); R(g, -106, -4, 330, 10, '#1c1018'); R(g, -106, -3, 330, 8, '#c08848'); R(g, -106, -3, 330, 2, '#f0c080'); R(g, -116, -15, 26, 34, '#1c1420'); R(g, -115, -14, 24, 32, '#807890'); R(g, -115, -14, 7, 32, '#c8c4d8'); R(g, -115, 13, 24, 5, '#58506c'); g.restore();
      if (f > 0.07 && f < 0.2) { g.fillStyle = '#fff8d0'; for (let i = 0; i < 8; i++) { const a = i * 0.785, d = 12 + f * 90; g.fillRect(Math.round(nail + Math.cos(a) * d), Math.round(top + 2 + Math.sin(a) * d * 0.6), 3, 2); } } for (const c of s.chips) R(g, c.x, c.y, 2, 2, c.vx > 0 ? '#e0a468' : '#fff0b0');
      if (!s.end) key(g, 338, 92, 'E', clouer.up(s) > 0.6);
    },
  };

  // ---------- Cueillir : trois brins, trois façons. Attendre le vent, souffler sur la bête, reconnaître la vraie. ----------
  let wood = null; const forest = () => wood ||= (() => {
    const [c, g] = Art.mk(VW, VH), H = World.hash; for (let y = 0; y < VH; y++) { const u = Math.floor(y / 6) / 34; R(g, 0, y, VW, 1, Art.shade('#1c4448', -0.35 + u * 0.35)); }
    for (let i = 0; i < 9; i++) { const x = i * 46 - 10 + H(i, 61) * 22, w = 12 + H(i, 62) * 12; R(g, x, 0, w, 150, '#143036'); R(g, x, 0, 3, 150, '#28545a'); for (let q = 0; q < 9; q++) R(g, x + 4 + H(q, i) * (w - 7), q * 17, 1, 9, '#0e242a'); }
    for (const [x, w] of [[-14, 74], [318, 84]]) { for (let y = 0; y < 170; y++) { const f = Math.max(0, y - 120) ** 1.5 * 0.13; R(g, x - f, y, w + f * 2, 1, '#241a20'); R(g, x - f + 2, y, w + f * 2 - 4, 1, '#5c4434'); R(g, x - f + 2, y, 13, 1, '#7c5c40'); R(g, x + w + f - 18, y, 15, 1, '#3c2c28'); } for (let i = 0; i < 34; i++) { const a = x + 8 + H(i, 63) * (w - 18), b = H(i, 64) * 150; R(g, a, b, 2, 9 + H(i, 65) * 12, '#3c2c28'); R(g, a + 2, b, 1, 7, '#8c6c4c'); } for (let i = 0; i < 10; i++) E(g, x + 6 + H(i, 66) * (w - 12), 118 + H(i, 67) * 44, 9, 4, i % 2 ? '#4c8c3c' : '#6cac48'); }
    for (let y = 148; y < VH; y++) R(g, 0, y, VW, 1, Art.shade('#2c5c38', 0.1 - (y - 148) / 190)); for (let i = 0; i < 230; i++) { const y = 146 + H(i, 68) * 68, h = 5 + H(i, 69) * 9, x = H(i, 70) * VW, col = ['#48883c', '#346c3c', '#68a848', '#24503c'][i % 4]; for (let q = 0; q < h; q++) R(g, x + q * q * 0.05 * (i % 2 ? 1 : -1), y - q, q < h / 2 ? 2 : 1, 1, col); }
    for (const [x, y, s] of [[86, 176, 7], [98, 184, 5], [302, 180, 6]]) { R(g, x - 2, y - s, 4, s + 3, '#e8dcc8'); E(g, x, y - s, s, s * 0.7, '#381820'); E(g, x, y - s, s - 1, s * 0.7 - 1, '#d85840'); R(g, x - 3, y - s - 2, 2, 1, '#fff0e0'); R(g, x + 1, y - s - 1, 2, 1, '#fff0e0'); } return c;
  })();
  function sprig(g, x, y, lean, true_, cut, t) { // une tige, ses feuilles par paires, l'épi blanc
    const dark = true_ ? '#588878' : '#2c6034', leaf = true_ ? '#a8d0b8' : '#4c9040', hi = true_ ? '#ecfff0' : '#80bc58'; for (let q = 0; q < 64; q++) { const u = q / 64, X = x + lean * u * u * 26, Y = y - q - cut * 26; R(g, X - 1, Y, 3, 1, dark); R(g, X, Y, 1, 1, leaf); if (q % 11 === 6 && q < 50) for (const s of [-1, 1]) { const l = 15 - q * 0.15, dy = Math.sin(t * 2 + q) * 0.8; for (let k = 0; k < l; k++) { const w = Math.sin(k / l * 3.1) * 3.6; R(g, X + s * (k + 1), Y - k * 0.5 - w / 2 + dy, 1, w + 2, '#183830'); R(g, X + s * (k + 1), Y - k * 0.5 - w / 2 + 1 + dy, 1, w, leaf); R(g, X + s * (k + 1), Y - k * 0.5 - w / 2 + 1 + dy, 1, 1, hi); } } if (q > 48) for (const s of [-1, 1]) if (q % 3 === 0) { E(g, X + s * 3, Y, 3, 2.4, '#183830'); E(g, X + s * 3, Y, 2.2, 1.8, true_ ? '#ffffff' : '#c8d878'); } }
  }
  const TRIO = [118, 192, 266], cueillir = {
    start: () => ({ kind: (state.cur.items.herbe || 0) % 3, cut: 0, puffs: 0, bug: 0, at: 0, real: 1 + Math.floor(Math.random() * 2), bits: [], lean: 0, no: -9 }),
    wind: s => { const p = s.t % 2.6; return p < 1.4 ? 1 : p < 1.7 ? (1.7 - p) / 0.3 : p > 2.45 ? (p - 2.45) / 0.15 : 0; }, // le vent souffle, puis il reprend son souffle
    ready: s => (s.kind === 0 ? cueillir.wind(s) < 0.25 : s.kind === 1 ? s.bug > 0.6 : s.at === s.real),
    snip(s) { s.end = s.t + 1.3; s.done = s.t; Sound.play('croc', 0.6); [79, 83, 86, 91].forEach((n, i) => Sound.note('harp', n, 0.1 + i * 0.09, 1, 0.7)); for (let i = 0; i < 26; i++) s.bits.push({ x: cueillir.x(s), y: 120, vx: (Math.random() - 0.5) * 70, vy: -20 - Math.random() * 60, t: 0, c: '#f0fff0' }); },
    x: s => (s.kind === 2 ? TRIO[s.at] : 192),
    press(s, act, move) {
      if (s.end || s.t < 0.4) return; if (s.kind === 2 && move && move[0]) { s.at = Math.max(0, Math.min(2, s.at + move[0])); Sound.play('move'); return; } if (act !== 'ok') return;
      if (cueillir.ready(s)) return cueillir.snip(s); s.no = s.t; Sound.play('frou', 0.7);
      if (s.kind === 1) { s.puffs++; for (let i = 0; i < 12; i++) s.bits.push({ x: 250 + Math.random() * 10, y: 104 + Math.random() * 14, vx: -120 - Math.random() * 60, vy: (Math.random() - 0.5) * 20, t: 0, c: '#e0f4f0' }); } else for (let i = 0; i < 7; i++) s.bits.push({ x: cueillir.x(s) + (Math.random() - 0.5) * 20, y: 110, vx: (Math.random() - 0.5) * 50, vy: -20, t: 0, c: '#6cac48' });
    },
    tick(s, dt) {
      if (s.kind === 1 && s.puffs > 2) s.bug += dt; if (s.t > HELP && !s.end) { if (s.kind === 1 && s.puffs < 3) s.puffs = 3; if (s.kind === 2) s.at = s.real; if (cueillir.ready(s)) cueillir.snip(s); }
      const to = s.kind === 0 ? cueillir.wind(s) * (0.8 + Math.sin(s.t * 9) * 0.25) : s.kind === 1 && s.t - s.no < 0.5 ? -0.5 : Math.sin(s.t * 1.7) * 0.08; s.lean += (to - s.lean) * Math.min(1, dt * 9); if (s.end) s.cut = Math.min(1, s.cut + dt * 2.2);
      if (s.kind === 0 && Math.random() < cueillir.wind(s) * 0.5) s.bits.push({ x: -5, y: 20 + Math.random() * 130, vx: 190 + Math.random() * 90, vy: 10, t: 0, c: ['#8cc85c', '#e8f8f0', '#c8a848'][Math.floor(Math.random() * 3)] }); for (const b of s.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; } s.bits = s.bits.filter(b => b.t < 1.6).slice(-120);
    },
    draw(g, s) {
      g.drawImage(forest(), 0, 0); const late = Math.max(0, Math.min(1, (state.min / 60 - 18) / 2.5)); if (late) { g.globalAlpha = late * 0.55; R(g, 0, 0, VW, VH, '#101040'); g.globalAlpha = 1; } else { g.globalCompositeOperation = 'lighter'; for (const x of [120, 210]) for (let q = 0; q < 170; q += 2) { g.fillStyle = 'rgba(200,220,120,' + (0.11 * (1 - q / 200)).toFixed(3) + ')'; g.fillRect(x + q * 0.35, q, 30, 2); } g.globalCompositeOperation = 'source-over'; }
      const X = cueillir.x(s), pulse = 0.5 + Math.sin(s.t * 3) * 0.2; if (s.kind === 2) TRIO.forEach((x, i) => { const real = i === s.real; if (real) glow(g, x, 118, 44, (s.t % 1.8 < 0.8 ? Math.sin(s.t % 1.8 / 0.8 * Math.PI) * 0.75 : 0) + s.cut * 0.4, '210,255,226'); sprig(g, x, 172, s.lean + (s.at === i && s.t - s.no < 0.4 ? Math.sin(s.t * 50) * 0.2 : 0), real && (s.end || s.t % 1.8 < 0.8), real ? s.cut : 0, s.t + i); }); else { glow(g, X, 118, 58 + s.cut * 20, pulse * 0.6 + s.cut * 0.3, '210,255,226'); sprig(g, X, 172, s.lean, true, s.cut, s.t); }
      if (s.kind === 1) { const up = Math.max(0, s.bug), f = Math.min(1, up / 0.6), climb = Math.min(1, s.t / 3), x = X + s.lean * 8 + 5 + f * f * 90, y = 152 - climb * 22 - f * 70 + Math.sin(up * 20) * 2 * f; if (f < 1) { if (up) { E(g, x - 6, y - 4, 5, 2.4, '#e8f4ff'); E(g, x + 6, y - 4, 5, 2.4, '#e8f4ff'); } E(g, x, y, 7, 6, '#200c14'); E(g, x, y, 6, 5, '#e03838'); E(g, x - 2, y - 2, 2, 1.4, '#ff9080'); R(g, x, y - 5, 1, 10, '#200c14'); for (const [a, b] of [[-3, 1], [3, 1], [3, -2]]) E(g, x + a, y + b, 1.4, 1.4, '#200c14'); E(g, x, y - 6, 3, 2.4, '#200c14'); } } // une coccinelle : elle aussi l'a trouvée belle
      if (!s.done) { const y = 178 + Math.sin(s.t * 3) * 2, x = X + 34 - (s.t - s.no < 0.2 ? 6 : 0); R(g, x - 34, y - 14, 20, 5, '#1c1018'); R(g, x - 33, y - 13, 19, 2, '#f4f8ff'); R(g, x - 33, y - 11, 19, 1, '#9ca8c0'); R(g, x - 16, y - 15, 9, 7, '#1c1018'); R(g, x - 16, y - 14, 8, 5, '#a86c3c'); fist(g, x, y - 12, Art.shade('#f0b890', -late * 0.4), Art.shade('#2c9c94', -late * 0.5), 1); }
      for (const b of s.bits) { g.globalAlpha = 1 - b.t / 1.6; R(g, b.x, b.y, 3, 1, b.c); } g.globalAlpha = 1;
      if (!s.end) { if (s.kind === 2) { key(g, 170, 22, '<', false); key(g, 192, 22, '>', false); } key(g, s.kind === 2 ? 222 : s.kind === 1 ? X - 60 : X + 60, s.kind === 2 ? 22 : 84, 'E', s.kind === 1 ? s.puffs < 3 ? s.t % 0.7 < 0.35 : cueillir.ready(s) : cueillir.ready(s)); }
    },
  };

  // ---------- Se taire : il n'y a rien à faire, et c'est difficile. Appuyer ne casse rien, le silence dure juste un peu plus. ----------
  const hush = (long, more) => ({ start: () => ({ calm: 0, slips: 0, no: -9 }), press(s, act) { if (act !== 'ok' || s.end || s.t < 0.4) return; s.no = s.t; Sound.play('move'); if (s.slips++ < 5) s.calm = Math.max(0, s.calm - 0.5); },
    tick(s, dt) { const was = s.calm; s.calm += dt; if (!s.end && s.calm >= long) s.end = s.t + 0.9; more.beat(s, was); }, draw: more.draw, long });
  const dark = () => state.min >= 20 * 60 || state.min < 6.5 * 60;
  // Le perron de la mairie : la grande horloge de façade, la rambarde, et une feuille de tilleul qui prend son temps.
  function perron(g, s, k) {
    for (let y = 0; y < 10; y++) for (let x = -1; x < 9; x++) { const X = x * 48 + y % 2 * 24, c = World.hash(x + 9, y); R(g, X, y * 15, 48, 15, '#6c6484'); R(g, X, y * 15, 47, 14, Art.shade('#a8a0b8', c * 0.16 - 0.08)); R(g, X, y * 15, 47, 1, '#c8c0d4'); }
    E(g, 100, 60, 47, 47, '#241c34'); E(g, 100, 60, 45, 45, '#c89038'); E(g, 100, 58, 43, 42, '#f0c868'); E(g, 100, 60, 39, 39, '#5c4018'); E(g, 100, 60, 38, 38, '#f8f0dc'); for (let i = 0; i < 12; i++) R(g, 98 + Math.sin(i * 0.5236) * 32, 58 + Math.cos(i * 0.5236) * 32, 4, 4, i % 3 ? '#8c7050' : '#3c2838');
    const m = state.min + Math.floor(s.t) / 60; for (const [a, l, w] of [[m % 60 / 60 * 6.283, 28, 3], [m / 720 * 6.283, 18, 4]]) for (let q = -4; q < l; q++) R(g, 100 + Math.sin(a) * q - w / 2, 60 - Math.cos(a) * q - w / 2, w, w, '#281828'); { const a = Math.floor(s.t) * 0.1047; for (let q = 0; q < 31; q++) R(g, 100 + Math.sin(a) * q, 60 - Math.cos(a) * q, 1, 1, '#c03038'); } E(g, 100, 60, 3, 3, '#c89038');
    R(g, 268, 0, 74, 146, '#241c34'); R(g, 271, 0, 68, 146, '#5c3c30'); for (let i = 0; i < 5; i++) R(g, 271 + i * 14, 0, 1, 146, '#3c2420'); R(g, 278, 96, 6, 6, '#f0c868'); // la porte
    if (state.min < 20 * 60) { g.globalAlpha = 0.1; for (let q = 0; q < 146; q++) R(g, 150 + q * 0.7, q, 90, 1, '#fff4c0'); g.globalAlpha = 1; }
    R(g, 0, 146, VW, 80, '#241c34'); R(g, 0, 148, VW, 9, '#e0d8e4'); R(g, 0, 157, VW, 24, '#b8b0c4'); R(g, 0, 181, VW, 2, '#6c6484'); R(g, 0, 183, VW, 40, '#8c84a0'); for (let i = 0; i < 9; i++) { R(g, i * 46 + 6, 186, 20, 40, '#6c6484'); R(g, i * 46 + 8, 186, 8, 40, '#a8a0b8'); }
    { const p = Math.min(1, s.calm / 4.4), x = 196 - p * 60 + Math.sin(p * 13) * 17 * (1 - p), y = 6 + p * 152, a = Math.sin(p * 13) * (1 - p); g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); E(g, 0, 0, 8, 5, '#243c1c'); E(g, 0, 0, 7, 4, '#78b040'); E(g, -1, -1, 4, 2, '#b8dc68'); R(g, 6, 0, 6, 1, '#5c7c30'); g.restore(); }
  }
  // Philémon, dedans ou dehors. Une horloge, une bougie, une main qui pianote, et qui finit par s'arrêter.
  const attendre = hush(5.2, {
    beat(s, was) { if (Math.floor(was) !== Math.floor(s.calm)) Sound.play('toc', Math.max(0.15, 0.8 - s.calm * 0.1)); if (s.calm < 3 && Math.floor(was * 5) !== Math.floor(s.calm * 5) && s.calm % 1.6 < 0.8) Sound.play('toc', 0.12); },
    draw(g, s) {
      const swing = Math.cos(s.t * Math.PI), k = Math.min(1, s.calm / 5.2), rest = ease((s.calm - 2.9) / 0.7); if (!inside) perron(g, s, k); else {
      R(g, 0, 0, VW, VH, '#2a2038'); for (let x = 0; x < VW; x += 48) { R(g, x, 0, 46, 132, '#382c48'); R(g, x, 0, 2, 132, '#4c3e60'); R(g, x + 10, 14, 26, 100, '#30263f'); R(g, x + 10, 14, 26, 1, '#221a30'); }
      glow(g, 300, 86, 150 + Math.sin(s.t * 9) * 3, 0.6, '255,180,90');
      // l'horloge
      R(g, 62, 6, 76, 134, '#180e18'); R(g, 64, 8, 72, 132, '#6c4028'); R(g, 64, 8, 5, 132, '#9c6440'); R(g, 131, 8, 5, 132, '#45281c'); E(g, 100, 34, 27, 27, '#180e18'); E(g, 100, 34, 25, 25, '#c89038'); E(g, 100, 34, 22, 22, '#f8ecd0'); for (let i = 0; i < 12; i++) R(g, 99 + Math.sin(i * 0.5236) * 18, 33 + Math.cos(i * 0.5236) * 18, 2, 2, '#5c3828');
      for (const [a, l, w] of [[s.t * 0.1 + 2, 15, 1.6], [0.9, 10, 2.2]]) for (let q = 0; q < l; q++) R(g, 100 + Math.sin(a) * q - w / 2, 34 - Math.cos(a) * q - w / 2, w, w, '#281828'); R(g, 76, 66, 48, 68, '#180e18'); R(g, 78, 68, 44, 64, '#241624'); for (let q = 0; q < 46; q++) R(g, 99 + swing * q * 0.26, 68 + q, 2, 1, '#c89038'); E(g, 100 + swing * 12, 118, 8, 8, '#7c5420'); E(g, 100 + swing * 12, 118, 7, 7, '#f0c050'); E(g, 98 + swing * 12, 116, 3, 3, '#fff0b0');
      // la table, le registre, la bougie
      R(g, 0, 138, VW, 90, '#180e18'); for (let i = 0; i < 5; i++) { const y = 140 + i * i * 2 + i * 11; R(g, 0, y, VW, 40, i % 2 ? '#54301f' : '#603824'); R(g, 0, y, VW, 1, '#8c5838'); }
      R(g, 298, 86 + k * 22, 13, 62 - k * 22, '#180e18'); R(g, 299, 87 + k * 22, 11, 60 - k * 22, '#f0e4c8'); R(g, 299, 87 + k * 22, 3, 60 - k * 22, '#ffffff'); E(g, 304, 150, 18, 6, '#180e18'); E(g, 304, 149, 17, 5, '#a87838'); { const f = s.t - s.no < 0.5 ? Math.sin(s.t * 40) * 4 : Math.sin(s.t * 7) * 0.7, y = 78 + k * 22; E(g, 304 + f, y, 4, 9, '#ff9c30'); E(g, 304 + f * 0.6, y + 2, 2.6, 6, '#fff4b0'); }
      g.save(); g.translate(168, 176); g.transform(1, 0, -0.3, 1, 0, 0); R(g, -76, -20, 154, 40, '#180e18'); R(g, -74, -21, 75, 38, '#f0e4c8'); R(g, 2, -21, 75, 38, '#fcf4dc'); for (let i = 0; i < 7; i++) { R(g, -68, -16 + i * 5, 60 - i % 3 * 9, 1, '#9c8878'); if (i < 5) R(g, 9, -16 + i * 5, 58 - i % 2 * 13, 1, '#9c8878'); } g.restore(); }
      // sa main
      const x = 236, y = 172; for (let q = 0; q < 26; q++) R(g, x + 34 + q * 0.2, y - 10 + q, 200, 1, q < 1 || q > 24 ? '#180e18' : q < 7 ? '#b84468' : '#982850'); R(g, x + 30, y - 12, 9, 30, '#180e18'); R(g, x + 31, y - 11, 7, 28, '#f0c850'); E(g, x + 16, y + 3, 21, 14, '#180e18'); E(g, x + 16, y + 2, 20, 13, '#d49c7c'); E(g, x + 12, y - 3, 13, 6, '#f4bc98');
      for (let i = 0; i < 4; i++) { const tap = s.calm < 2.9 && s.calm % 1.6 < 0.8 ? Math.max(0, Math.sin(s.calm * 31 - i * 1.5)) * 6 : 0, l = 20 - rest * 11, Y = y - 8 + i * 7 - tap; R(g, x - l, Y - 1, l + 8, 8, '#180e18'); R(g, x - l + 1, Y, l + 6, 6, i < 2 ? '#f4bc98' : '#d49c7c'); R(g, x - l + 1, Y, l + 6, 1, '#ffdcc0'); }
      if (!inside && dark()) { g.globalAlpha = 0.45; R(g, 0, 0, VW, VH, '#141040'); g.globalAlpha = 1; }
      g.globalAlpha = k * 0.05; for (let i = 0; i < 8; i++) { R(g, 0, 0, 72 - i * 9, VH, '#0c0814'); R(g, VW - 72 + i * 9, 0, 72, VH, '#0c0814'); } g.globalAlpha = 1;
    },
  });
  // La terrasse. La mousse retombe. Sa main s'avance vers le verre, et repart.
  const mousse = hush(5.6, {
    beat(s, was) { if (s.calm < 3.6 && Math.floor(was * 4) !== Math.floor(s.calm * 4)) Sound.play('frou', 0.12); if (was < 2.1 && s.calm >= 2.1) Sound.note('harp', 46, 0, 1.6, 0.6); if (was < 4.2 && s.calm >= 4.2) { Sound.note('harp', 53, 0, 1.6, 0.6); Sound.note('harp', 58, 0.2, 1.8, 0.6); } },
    draw(g, s) {
      const k = Math.min(1, s.calm / 5), flat = ease(k * 1.15), foam = 26 * (1 - flat); R(g, 0, 0, VW, VH, '#1c1228'); for (const [a, b, r, c] of [[52, 46, 22, '255,190,90'], [120, 30, 13, '255,150,80'], [296, 40, 19, '255,190,90'], [350, 62, 14, '255,170,80']]) glow(g, a, b + Math.sin(s.t * 2 + a), r * 2, 0.9, c); for (const [a, h] of [[34, 40], [84, 30], [322, 36], [366, 30]]) { E(g, a, 104 - h, 13, 14, '#120a1c'); R(g, a - 19, 114 - h, 38, h, '#120a1c'); }
      for (let i = 0; i < 6; i++) { const y = 108 + i * i * 2.6 + i * 6; R(g, 0, y, VW, 70, i % 2 ? '#7c4c30' : '#8c5834'); R(g, 0, y, VW, 1, '#b87c48'); for (let q = 0; q < 6; q++) R(g, World.hash(q, i) * VW, y + 4 + q * 2, 34, 1, '#6c4028'); }
      E(g, 200, 186, 56, 11, 'rgba(20,8,16,.5)'); R(g, 148, 56, 3, 130, '#180c14'); R(g, 233, 56, 3, 130, '#180c14'); R(g, 148, 183, 88, 3, '#180c14'); R(g, 151, 56, 82, 28, 'rgba(200,214,240,.14)'); R(g, 151, 56, 82, 2, 'rgba(240,248,255,.6)'); R(g, 236, 84, 26, 12, '#180c14'); R(g, 252, 84, 12, 66, '#180c14'); R(g, 236, 140, 26, 12, '#180c14'); R(g, 236, 87, 24, 6, '#b8a890'); R(g, 254, 87, 7, 60, '#a08c78'); R(g, 236, 143, 24, 6, '#8c7868'); // l'anse
      for (let y = 0; y < 100; y++) for (let q = 0; q < 6; q++) R(g, 151 + q * 14, 82 + y, 14, 1, Art.shade(['#f0b440', '#ffd068', '#e8a030', '#d88c28', '#c87820', '#a86020'][q], flat * -0.28)); glow(g, 176, 130, 60, 0.35 * (1 - flat), '255,220,120');
      for (let i = 0; i < 26; i++) { if (World.hash(i, 81) < flat * 1.05) continue; const p = (World.hash(i, 82) + s.t * (0.22 + World.hash(i, 83) * 0.2)) % 1; E(g, 156 + World.hash(i, 84) * 72, 180 - p * 94, 1.6, 1.6, '#fff0b8'); }
      const top = 82 - foam + 4; R(g, 151, top, 82, foam + 2, '#f0e4cc'); for (let i = 0; i < 11; i++) { const r = 4 + foam * 0.24; if (foam > 1.5) { E(g, 154 + i * 7.6, top + 1, r, r * 0.8, '#d8c4a4'); E(g, 154 + i * 7.6, top, r - 1, r * 0.8 - 1, '#fffaf0'); } } if (foam <= 1.5) R(g, 151, 83, 82, 2, '#f8d890'); R(g, 149, 57, 4, 126, 'rgba(255,255,255,.32)'); R(g, 158, 66, 5, 104, 'rgba(255,255,255,.35)'); R(g, 230, 57, 4, 126, 'rgba(60,30,20,.4)'); R(g, 149, 180, 86, 5, '#b8a890');
      const go = ease((s.calm - 1.5) / 1) * (1 - ease((s.calm - 3.3) / 0.9)), x = 62 + go * 66, shake = go > 0.2 ? Math.sin(s.t * 38) * 0.8 : 0; if (go > 0.01) { const Y = 150 + shake; for (let q = 0; q < 34; q++) R(g, x - 330, Y - 14 + q, 306, 1, q < 1 || q > 32 ? '#180c14' : q < 9 ? '#e0a848' : '#c88c2c'); R(g, x - 28, Y - 16, 9, 38, '#180c14'); R(g, x - 27, Y - 15, 7, 36, '#8c5c20'); E(g, x - 6, Y + 2, 22, 17, '#180c14'); E(g, x - 6, Y + 1, 21, 16, '#b88058'); E(g, x - 9, Y - 5, 14, 7, '#dca47c'); for (let i = 0; i < 4; i++) { R(g, x + 4, Y - 13 + i * 8, 26, 9, '#180c14'); R(g, x + 4, Y - 12 + i * 8, 25, 7, i < 2 ? '#dca47c' : '#b88058'); R(g, x + 4, Y - 12 + i * 8, 24, 2, '#f0c09c'); } E(g, x - 2, Y - 14, 12, 5, '#180c14'); E(g, x - 2, Y - 14, 11, 4, '#dca47c'); }
    },
  });

  // ---------- Raconter : quatre images, au rythme de qui raconte ----------
  const TOLD = [[74, 76], [152, 54], [232, 54], [310, 76]], raconter = {
    start: () => ({ n: 0, at: [], last: 0 }), press(s, act) { if (act === 'ok' && s.t > 0.4) raconter.tell(s); },
    tell(s) { if (s.end || s.n && s.t - s.last < 0.45) return; s.last = s.at[s.n++] = s.t; [[50, 57, 62], [55, 59, 67], [57, 60, 69], [64, 66, 67]][s.n - 1].forEach((n, i) => Sound.note(s.n === 4 ? 'flute' : 'harp', n + (s.n === 4 ? 0 : 12), i * (s.n === 4 ? 0.3 : 0.06), 1.4, 0.7)); if (s.n === 4) s.end = s.t + 2; },
    tick(s) { if (s.t > HELP && s.t - s.last > 1.1) raconter.tell(s); },
    draw(g, s) {
      R(g, 0, 0, VW, VH, '#141026'); for (let i = 0; i < 60; i++) R(g, World.hash(i, 91) * VW, World.hash(i, 92) * 120, 1, 1, i % 3 ? '#4c5088' : '#a8b0e0'); for (let i = 0; i < 7; i++) { const x = i * 62 + 6, h = 18 + i % 3 * 7; R(g, x - 1, 176 - h, 22, h + 40, '#0c0818'); R(g, x, 177 - h, 20, h + 40, '#3c3858'); R(g, x, 177 - h, 20, 2, '#605c84'); R(g, x + 9, 182 - h, 2, 10, '#24203c'); R(g, x + 6, 185 - h, 8, 2, '#24203c'); } R(g, 0, 178, VW, 40, '#1a3230'); R(g, 0, 178, VW, 1, '#34584c'); for (let i = 0; i < 70; i++) R(g, World.hash(i, 93) * VW, 175 + World.hash(i, 94) * 36, 1, 3 + i % 3, i % 3 ? '#2a4c44' : '#3c6454'); // le cimetière, la nuit
      TOLD.forEach(([x, y], i) => {
        const k = i < s.n ? ease((s.t - s.at[i]) / 0.5) : 0, r = 33 * k; if (!k) { if (i === s.n && s.t % 0.8 < 0.5) { g.globalAlpha = 0.5; E(g, x, y, 4, 4, '#f8e0a0'); g.globalAlpha = 1; } return; } glow(g, x, y, 60 * k, 0.5); E(g, x, y, r + 2, r + 2, '#0c0818'); E(g, x, y, r + 1, r + 1, '#f0d088'); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const t = s.t - s.at[i];
        if (i === 0) { R(g, x - 34, y - 34, 68, 68, '#5c5c84'); for (let q = 0; q < 5; q++) { const a = x - 28 + q * 14; for (let j = 0; j < 40; j++) R(g, a - j * 0.17, y - 26 + j, j * 0.34, 1, '#34345c'); } for (let q = 0; q < 6; q++) E(g, x - 34 + (q * 17 + t * 9) % 80, y + 2 + q % 3 * 10, 19, 7, q % 2 ? '#a8a8c8' : '#c8c8e0'); const a = x - 12 + Math.min(1, t / 1.6) * 14; glow(g, a, y + 6, 17, 1); R(g, a - 1, y + 4, 3, 4, '#fff4b0'); } // la lampe qui s'enfonce
        if (i === 1) { R(g, x - 34, y - 34, 68, 68, '#7898a8'); R(g, x - 34, y + 14, 68, 24, '#6c9858'); for (const a of [-11, -5, 6, 11]) R(g, x + a, y + 9, 3, 11, '#584858'); E(g, x, y + 2, 17, 11, '#584858'); E(g, x, y + 1, 16, 10, '#ffffff'); for (let q = 0; q < 8; q++) E(g, x - 12 + q * 3.4, y - 5 + q % 2 * 5, 4, 4, q % 2 ? '#ece8f4' : '#ffffff'); const nod = Math.sin(t * 4) * 1.4; E(g, x + 17, y - 9 + nod, 8, 7, '#584858'); E(g, x + 17, y - 9 + nod, 7, 6, '#f8e8e0'); E(g, x + 10, y - 10 + nod, 4, 2, '#e0bcbc'); R(g, x + 19, y - 11 + nod, 2, 2, '#281838'); }
        if (i === 2) { R(g, x - 34, y - 34, 68, 68, '#a87850'); R(g, x - 34, y + 20, 68, 20, '#6c4430'); glow(g, x, y + 4, 40, 0.5); R(g, x - 22, y - 12, 18, 36, '#2c1c28'); R(g, x - 21, y - 11, 16, 34, '#d8ccb8'); E(g, x - 13, y - 19, 8, 9, '#2c1c28'); E(g, x - 13, y - 19, 7, 8, '#e8b48c'); E(g, x - 13, y - 13, 7, 6, '#8c6444'); R(g, x - 23, y - 27, 20, 3, '#6c5440'); R(g, x - 19, y - 32, 12, 6, '#8c7054'); R(g, x - 6, y + 2, 13, 5, '#e8b48c'); R(g, x + 6, y + 3, 13, 21, '#2c1c28'); R(g, x + 7, y + 4, 11, 19, '#6c60a8'); E(g, x + 12, y - 3, 8, 8, '#2c1c28'); E(g, x + 12, y - 3, 7, 7, '#f8c8a0'); E(g, x + 13, y - 7, 8, 4, '#343c84'); } // il lui a donné la main
        if (i === 3) { R(g, x - 34, y - 34, 68, 68, '#f4e4c0'); for (let q = 0; q < 5; q++) R(g, x - 34, y - 12 + q * 6, 68, 1, '#8c6c58'); [[-22, 6], [-12, 0], [-2, 9], [8, 3]].forEach(([a, b], q) => { const h = Math.sin(t * 5 + q) * 1; E(g, x + a, y + b + h, 3.4, 2.6, '#3c2838'); R(g, x + a + 2, y + b - 14 + h, 1, 14, '#3c2838'); }); for (let q = 0; q < 3; q++) if (t % 0.9 < 0.5) { g.globalAlpha = 0.4; E(g, x + 18 + q * 6, y + 6 - q * 4, 2, 2, '#c08860'); g.globalAlpha = 1; } } // et il manque la fin
        g.restore();
      });
      // sa main, le sifflet, le « A »
      const y = 176 + Math.sin(s.t * 2); for (let q = 0; q < 30; q++) R(g, 214, y - 6 + q, 200, 1, q < 1 || q > 28 ? '#120a14' : q < 8 ? '#a87c50' : '#7c5838'); R(g, 208, y - 8, 9, 34, '#120a14'); R(g, 209, y - 7, 7, 32, '#c8a070'); E(g, 188, y + 8, 32, 14, '#120a14'); E(g, 188, y + 7, 31, 13, '#c89470'); E(g, 184, y + 3, 24, 7, '#e8bc94'); for (let i = 0; i < 4; i++) { R(g, 142 - i * 2, y - 4 + i * 7, 26, 8, '#120a14'); R(g, 143 - i * 2, y - 3 + i * 7, 25, 6, i < 2 ? '#e8bc94' : '#c89470'); }
      R(g, 160, y - 12, 48, 14, '#120a14'); R(g, 161, y - 11, 46, 12, '#a86c3c'); R(g, 161, y - 11, 46, 4, '#d89c60'); R(g, 170, y - 11, 8, 4, '#3c2018'); R(g, 205, y - 9, 2, 8, '#5c3420'); for (let q = 0; q < 6; q++) { R(g, 189 - q * 0.5, y - 9 + q, 1, 1, '#fff0c0'); R(g, 189 + q * 0.5, y - 9 + q, 1, 1, '#fff0c0'); } R(g, 188, y - 6, 3, 1, '#fff0c0'); if (s.n) glow(g, 184, y - 6, 30 + s.n * 7, 0.2 + s.n * 0.08);
      if (s.n < 4) key(g, 192, 116, 'E', s.t - s.last > 0.45 && s.t % 0.8 < 0.5);
    },
  };

  // ---------- Tendre la clé : trois petits pas de la main. Puis on ne bouge plus, et c'est elle qui vient. ----------
  function open(g, x, y, side, skin, sleeve, curl = 0) { // une main ouverte, paume en l'air ; side : 1, elle vient de la droite
    const low = Art.shade(skin, -0.2), hi = Art.shade(skin, 0.25), S = (a, b, w, h, c) => R(g, side > 0 ? x + a : x - a - w, y + b, w, h, c), O = (a, b, w, h, c) => E(g, x + side * a, y + b, w, h, c); S(36, -9, 400, 28, '#180c18'); S(37, -8, 400, 26, sleeve); S(37, -8, 400, 6, Art.shade(sleeve, 0.25)); S(37, 11, 400, 7, Art.shade(sleeve, -0.3)); S(32, -11, 8, 32, '#180c18'); S(33, -10, 6, 30, Art.shade(sleeve, 0.35));
    O(18, 6, 23, 12, '#180c18'); O(18, 5, 22, 11, low); O(16, 2, 18, 7, skin); for (let i = 0; i < 4; i++) { const l = 25 - i * 2 - curl * 12; S(4 - l, -4 + i * 5 - curl * 8, l + 6, 7, '#180c18'); S(5 - l, -3 + i * 5 - curl * 8, l + 4, 5, i < 2 ? skin : low); S(5 - l, -3 + i * 5 - curl * 8, l + 4, 1, hi); } O(12, -7 - curl * 3, 12, 5, '#180c18'); O(12, -7 - curl * 3, 11, 4, skin);
  }
  const tendre = {
    start: () => ({ n: 0, reach: 0, her: 0, wait: 0, no: -9 }), press(s, act) { if (act !== 'ok' || s.t < 0.4 || s.end) return; if (s.n < 3) { s.n++; s.wait = 0; Sound.play('frou', 0.6); Sound.note('harp', 55 + s.n * 4, 0, 0.8, 0.5); } else { s.no = s.t; s.back = (s.back || 0) + 1; if (s.back < 5) s.wait = Math.max(0, s.wait - 0.5); } },
    tick(s, dt) {
      if (s.t > HELP && s.n < 3) tendre.press(s, 'ok'); s.reach += (s.n / 3 - s.reach) * Math.min(1, dt * 5); if (s.n === 3) s.wait += dt; const to = s.wait < 0.5 ? 0 : s.wait < 1.9 ? 0.62 : 1; s.her += (to - s.her) * Math.min(1, dt * (to === 1 ? 5 : 2.4));
      if (!s.end && s.her > 0.985) { s.end = s.t + 1.8; s.done = s.t; Sound.play('clank', 0.3); [64, 67, 71].forEach((n, i) => Sound.note('harp', n, 0.15 + i * 0.16, 1.5, 0.6)); }
    },
    draw(g, s) {
      const night = dark(), W = night ? ['#241c30', '#30263e', '#342a44', '#42365a', '#584030', '#d8a868'] : ['#6c4830', '#a87850', '#b0805a', '#cc9c70', '#6c4830', '#a8d8f0']; R(g, 0, 0, VW, VH, W[0]); for (let x = 0; x < VW; x += 40) { R(g, x, 0, 38, VH, x % 80 ? W[1] : W[2]); R(g, x, 0, 1, VH, W[3]); } for (let y = 0; y < 86; y++) { const w = 46; R(g, 192 - w, 14 + y, w * 2, 1, y < 3 || y > 82 ? W[4] : W[5]); } if (!night) { for (let i = 0; i < 3; i++) E(g, 166 + (i * 31 + s.t * 2) % 60, 34 + i * 17, 11, 4, '#e8f8ff'); } for (const [a, w] of [[-46, 4], [-2, 4], [42, 4]]) R(g, 192 + a, 14, w, 86, '#6c4c38'); R(g, 146, 54, 92, 4, '#6c4c38'); glow(g, 192, 60, 150, night ? 0.6 : 0.25, night ? '255,200,130' : '255,250,220'); glow(g, 192, 140, 90 + s.her * 30, 0.35 + (s.done ? 0.3 : 0), '255,214,150'); // la fenêtre de Sibylle
      const x = 60 + s.reach * 78, y = 140 + Math.sin(s.t * 2.2) * 1.4, close = s.done ? ease((s.t - s.done) / 0.5) : 0, tremble = s.her > 0.3 && s.her < 0.8 ? Math.sin(s.t * 34) * 0.8 : 0; open(g, x, y, -1, '#f0b890', '#2c9c94');
      const pull = s.done ? ease((s.t - s.done - 0.6) / 0.8) * 46 : 0, kx = x + 4 - 6 + pull, ky = y - 9; E(g, kx - 10, ky, 11, 9, '#180c18'); E(g, kx - 10, ky, 9.6, 7.6, '#b8b0c8'); E(g, kx - 10, ky, 5, 3.6, '#f0b890'); R(g, kx, ky - 3, 38, 7, '#180c18'); R(g, kx, ky - 2, 37, 4, '#b8b0c8'); R(g, kx, ky - 2, 37, 1, '#ffffff'); for (const q of [24, 32]) { R(g, kx + q - 1, ky + 2, 7, 9, '#180c18'); R(g, kx + q, ky + 2, 5, 7, '#9890a8'); } if (s.t % 1.6 < 0.25) { R(g, kx + 14, ky - 5, 1, 7, '#ffffff'); R(g, kx + 11, ky - 2, 7, 1, '#ffffff'); }
      open(g, 372 - s.her * 206 + pull + (s.t - s.no < 0.4 && !s.done ? 6 : 0), y - 26 + s.her * 14 + tremble, 1, '#f8c8a0', '#6474b0', close);
      if (s.n < 3) key(g, x + 14, 186, 'E', s.t % 0.7 < 0.35);
    },
  };

  // ---------- Barrer : onze pages, deux mots à garder. La plume refuse de toucher à ces deux-là. ----------
  const PAGE = [["Chers administrés,"], ["il a été porté à notre connaissance"], ["que l'été avait, pour ainsi dire, eu lieu."], ["Bonsoir.", 1], ["Considérant ce qui fut considéré,"], ["et sous réserve de l'annexe,"], ["merci.", 1], ["(Applaudissements nourris.)"]], lineY = i => 27 + i * 21;
  const barrer = {
    start: () => ({ i: 0, cut: [], no: -9, last: 0, hx: 90, hy: 30, blots: [] }), left: s => PAGE.map((_, i) => i).filter(i => !PAGE[i][1] && !s.cut[i]),
    next(s) { const l = barrer.left(s); return !l.length || s.end ? null : l.includes(s.i) ? 'ok' : l.some(q => q > s.i) ? 'down' : 'up'; },
    press(s, act, move) {
      if (s.end || s.t < 0.4) return; s.last = s.t; if (move && move[1]) { s.i = (s.i + move[1] + PAGE.length) % PAGE.length; Sound.play('move'); return; } if (act !== 'ok' || s.cut[s.i]) return;
      if (PAGE[s.i][1]) { s.no = s.t; s.nope = s.i; Sound.note('harp', 67, 0, 1.2, 0.6); Sound.note('harp', 74, 0.12, 1.2, 0.5); return; } barrer.strike(s);
    },
    strike(s) { s.cut[s.i] = s.t; Sound.play('frou', 0.7); Sound.note('harp', 48 + barrer.left(s).length * 2, 0, 0.4, 0.5); const w = Art.textWidth(PAGE[s.i][0]); s.blots.push([84 + w + 4 + World.hash(s.i, 3) * 6, lineY(s.i) + 6 + World.hash(s.i, 4) * 5]); if (barrer.left(s).length) s.i = Math.min(PAGE.length - 1, s.i + 1); else { s.done = s.t; s.end = s.t + 2.6; [62, 67, 71, 74].forEach((n, i) => Sound.note('harp', n, 0.5 + i * 0.12, 1.6, 0.7)); } },
    tick(s, dt) {
      if (s.t > HELP && s.t - s.last > 0.7) { const n = barrer.next(s); s.last = s.t; if (n === 'ok') barrer.strike(s); else if (n) s.i += n === 'down' ? 1 : -1; } const c = s.cut[s.i - 1] && s.t - s.cut[s.i - 1] < 0.32 ? s.i - 1 : s.done && s.t - s.done < 0.32 ? s.i : -1, w = c >= 0 ? Art.textWidth(PAGE[c][0]) : 0;
      const tx = c >= 0 ? 80 + (w + 8) * unit((s.t - s.cut[c]) / 0.3) : 76, ty = lineY(c >= 0 ? c : s.i) + 5; s.hx += (tx - s.hx) * Math.min(1, dt * (c >= 0 ? 40 : 14)); s.hy += (ty + (s.done && s.t - s.done > 0.5 ? 60 : 0) - s.hy) * Math.min(1, dt * 14);
    },
    draw(g, s) {
      R(g, 0, 0, VW, VH, '#3c2420'); for (let i = 0; i < 9; i++) { R(g, 0, i * 26, VW, 25, i % 2 ? '#7c4c34' : '#84523a'); R(g, 0, i * 26, VW, 1, '#a87048'); for (let q = 0; q < 7; q++) R(g, World.hash(q, i + 40) * VW, i * 26 + 6 + q * 2.6, 30 + q * 5, 1, '#6c402c'); } glow(g, 340, 30, 130, 0.35);
      E(g, 344, 46, 15, 6, '#1c1018'); R(g, 334, 22, 20, 25, '#1c1018'); R(g, 335, 23, 18, 22, '#3c4c78'); R(g, 335, 23, 5, 22, '#7890c0'); E(g, 344, 23, 9, 3, '#1c1018'); E(g, 344, 23, 7, 2, '#101840'); // l'encrier
      const n = 10 - Math.round(s.cut.filter(Boolean).length * 1.7); for (let i = 0; i < 11; i++) if (i <= Math.max(0, n)) { R(g, 336 - i % 3, 186 - i * 4, 60, 5, '#1c1018'); R(g, 337 - i % 3, 186 - i * 4, 59, 4, i % 2 ? '#e8dcc0' : '#f8f0d8'); } else { const a = World.hash(i, 9) * 40, b = World.hash(i, 8) * 50; E(g, 334 + a, 126 + b, 8, 7, '#1c1018'); E(g, 334 + a, 126 + b, 7, 6, '#f0e8d0'); R(g, 330 + a, 124 + b, 6, 1, '#c4b490'); R(g, 334 + a, 128 + b, 5, 1, '#c4b490'); } // les autres pages, qui finissent en boules
      R(g, 60, 9, 266, 200, 'rgba(20,8,12,.45)'); R(g, 55, 5, 266, 200, '#1c1018'); for (let y = 0; y < 198; y++) R(g, 56, 6 + y, 264, 1, y % 21 === 20 ? '#d8c8a4' : `rgb(${250 - y * 0.06},${242 - y * 0.08},${218 - y * 0.12})`); R(g, 72, 6, 1, 198, '#e4a49c');
      PAGE.forEach(([line, keep], i) => {
        const y = lineY(i), w = Art.textWidth(line), c = s.cut[i], here = i === s.i && !s.done, shine = keep ? Math.max(1 - (s.t - s.no) / 0.7, 0) * (s.nope === i) + (s.done ? unit((s.t - s.done) / 0.5) : 0) : 0; if (here) R(g, 74, y - 3, 244, 15, 'rgba(248,200,80,.3)'); if (shine) glow(g, 84 + w / 2, y + 4, 20 + w * 0.7, 0.5 * shine, '255,214,120');
        g.globalAlpha = c ? Math.max(s.done ? 0.22 : 0.45, 1 - (s.t - c) * 1.6) : 1; Art.text(g, line, 84, y - (keep && s.nope === i && s.t - s.no < 0.3 ? 2 : 0), keep && shine ? '#a03018' : '#38283c', null); g.globalAlpha = 1;
        if (c) { const k = unit((s.t - c) / 0.3); g.globalAlpha = s.done ? 0.5 : 1; for (let q = 0; q < (w + 6) * k; q++) R(g, 81 + q, y + 4 + Math.sin(q * 0.23 + i) * 1.3, 1, 2, '#28306c'); g.globalAlpha = 1; }
      });
      for (const [x, y] of s.blots) { E(g, x, y, 2.4, 2, '#28306c'); R(g, x + 3, y + 3, 1, 1, '#28306c'); }
      const shake = s.t - s.no < 0.35 ? Math.sin(s.t * 60) * 2 : 0, x = s.hx + shake, y = s.hy; for (let q = 0; q < 62; q++) { const w = 1.5 + Math.sin(q / 62 * Math.PI) * 8; R(g, x + q * 0.5 - w * 0.4 - 1, y - q, w + 2, 1, '#1c1018'); } for (let q = 0; q < 62; q++) { const w = 1.5 + Math.sin(q / 62 * Math.PI) * 8; R(g, x + q * 0.5 - w * 0.4, y - q, w, 1, q % 6 < 1 && q > 14 ? '#a8b8d8' : '#f0f4ff'); R(g, x + q * 0.5, y - q, 1, 1, '#8c9cc0'); } // la plume
      E(g, x - 13, y + 5, 13, 10, '#1c1018'); R(g, x - 440, y - 3, 418, 18, '#1c1018'); R(g, x - 440, y - 2, 417, 16, '#2c9c94'); R(g, x - 440, y - 2, 417, 4, '#6cd0c0'); E(g, x - 13, y + 5, 12, 9, '#f0b890'); E(g, x - 15, y + 1, 8, 4, '#ffdcc0'); for (const q of [0, 6]) { R(g, x - 13, y - 3 + q, 14, 6, '#1c1018'); R(g, x - 13, y - 2 + q, 13, 4, '#f0b890'); }
      if (!s.end && s.t < HELP) { key(g, 352, 92, 'E', s.t % 0.8 < 0.4); for (const d of [-1, 1]) for (let i = 0; i < 6; i++) R(g, 352 - i, 92 + d * (24 - i) - 1, i * 2 + 1, 2, '#ffe890'); }
    },
  };

  // ---------- Souffler : « Doucement. Quand il se redresse. » ----------
  const souffler = {
    start: () => ({ x: 0, v: 0, a: 0.3, w: 0, last: 0, puffs: [], drops: [], n: 0 }), good: s => s.a < 0.05 && !s.end && s.t - s.last > 0.5,
    press(s, act) {
      if (act !== 'ok' || s.end || s.t < 0.5 || s.t - s.last < 0.4) return; const g = souffler.good(s); s.last = s.t; s.n++; s.v += g ? 0.27 : 0.08; s.w += g ? 0.7 : 2.6; s.puffs.push({ t: 0, g }); Sound.play('vent', 0.4);
      if (g) Sound.note('flute', 67 + s.n * 2, 0.1, 0.6, 0.5); else { Sound.play('flac', 0.5); for (let i = 0; i < 9; i++) s.drops.push({ x: 0, y: 0, vx: (Math.random() - 0.3) * 70, vy: -30 - Math.random() * 50, t: 0 }); }
    },
    tick(s, dt) {
      if (s.t > HELP && souffler.good(s) && s.t - s.last > 1) souffler.press(s, 'ok'); s.w += (-9 * (s.a - 0.1) - 1.5 * s.w + (s.done ? 0 : 1.7 * Math.sin(s.t * 3))) * dt; s.a = Math.max(-0.6, Math.min(0.75, s.a + s.w * dt)); s.v *= Math.exp(-dt * 0.95); s.x = Math.min(1, s.x + s.v * dt); for (const l of [s.puffs, s.drops]) for (const p of l) p.t += dt; for (const p of s.drops) { p.vy += 180 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } s.puffs = s.puffs.filter(p => p.t < 0.9); s.drops = s.drops.filter(p => p.t < 0.6);
      if (s.x > 0.97 && !s.end) { s.done = s.t; s.end = s.t + 2; [67, 71, 74, 79].forEach((n, i) => Sound.note('harp', n, i * 0.13, 1.6, 0.7)); Sound.croak(72, 0.6); }
    },
    draw(g, s) {
      const eve = unit((state.min / 60 - 16.5) / 3), mixc = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), rgb = c => `rgb(${c})`; for (let y = 0; y < 62; y++) R(g, 0, y, VW, 1, rgb(mixc(mixc([120, 184, 236], [92, 92, 168], eve), mixc([216, 240, 248], [252, 176, 120], eve), y / 62)));
      E(g, 300, 46, 15, 15, eve > 0.3 ? '#ffe0a0' : '#fffbe4'); glow(g, 300, 46, 70, 0.6); for (let i = 0; i < 15; i++) { const h = 16 + World.hash(i, 51) * 16, x = i * 28 - 4; for (let q = 0; q < h; q++) { const w = q / h * 13 * (0.7 + (q % 7) / 16); R(g, x - w, 66 - h + q, w * 2, 1, rgb(mixc([60, 124, 92], [58, 62, 104], eve))); } } R(g, 0, 62, VW, 6, rgb(mixc([92, 152, 84], [84, 80, 104], eve)));
      for (let y = 68; y < VH; y++) R(g, 0, y, VW, 1, rgb(mixc(mixc([84, 176, 200], [232, 156, 128], eve), mixc([24, 88, 136], [44, 60, 124], eve), Math.min(1, (y - 68) / 100)))); for (let i = 0; i < 70; i++) { const d = World.hash(i, 52), y = 70 + d * d * 146, w = 5 + d * 24, x = (World.hash(i, 53) * 460 + s.t * (4 + d * 10)) % 460 - 40; g.globalAlpha = 0.25 + 0.3 * Math.sin(s.t * 2 + i) ** 2; R(g, x, y, w, 1, i % 4 ? '#b8ecf4' : '#fff4d0'); } g.globalAlpha = 1; for (let i = 0; i < 12; i++) R(g, 292 + Math.sin(s.t * 3 + i * 1.7) * (3 + i), 70 + i * 8, 10 + i, 2, 'rgba(255,240,190,.35)');
      for (const [x, y, k] of [[226, 88, 1], [254, 96, 1.3], [212, 98, 1.1]]) { E(g, x, y, 11 * k, 3 * k, '#1c4c44'); E(g, x, y - 1, 10 * k, 2.6 * k, '#4ca050'); R(g, x - 6 * k, y - 2, 7 * k, 1, '#98d870'); } E(g, 254, 91, 4, 3, '#3c8838'); R(g, 251, 87, 2, 2, '#e8f0a0'); R(g, 255, 87, 2, 2, '#e8f0a0'); // l'arrivée : trois nénuphars, une grenouille
      const u = ease(s.x), x = 150 + u * 84, y = 158 - u * 62, k = 2.5 - u * 1.45, roll = s.done ? s.a * 0.3 : s.a; E(g, x + 2, y + 3 * k, 19 * k, 3.4 * k, 'rgba(10,24,52,.4)'); if (s.v > 0.03) for (const q of [-1, 1]) R(g, x + q * 15 * k - 6 * k, y + 5 * k, 12 * k, 1, 'rgba(255,255,255,.6)');
      g.save(); g.translate(Math.round(x), Math.round(y + Math.sin(s.t * 2.4) * 1.5)); g.rotate(roll); g.scale(k, k); const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h); }; for (let q = 0; q < 9; q++) P(-17 + q * 0.9 - 0.7, -5 + q, 34 - q * 1.7 + 1.4, 1.2, '#20121c'); for (let q = 0; q < 8; q++) P(-16 + q * 0.9, -5 + q, 32 - q * 1.7, 1.1, q < 2 ? '#e0a468' : q % 3 ? '#a4643c' : '#84482c'); P(-1.4, -34, 3, 30, '#20121c'); P(-0.7, -34, 1.6, 30, '#c08850');
      const puff = s.t - s.last < 0.6 ? Math.sin((s.t - s.last) / 0.6 * Math.PI) * 5 : 0; for (let q = 0; q < 24; q++) { const w = 3 + q * 0.62 + Math.sin(q / 24 * Math.PI) * puff; P(1.6, -33 + q, w + 1, 1.2, '#20121c'); P(1.8, -33 + q, w, 1.1, q % 8 === 7 ? '#d8d0e4' : '#fffaf0'); } P(5, -18, 5, 4, '#6c84c8'); P(5, -18, 5, 1, '#94a8e0'); P(-4, -37, 4, 3, '#e84858'); g.restore(); // la pièce bleue, cousue par Hélène
      for (const p of s.drops) R(g, x + 14 + p.x, y + 4 + p.y, 2, 2, '#e4f8ff');
      for (const p of s.puffs) { g.globalAlpha = (1 - p.t / 0.9) * 0.85; for (let i = 0; i < 4; i++) { const q = p.t * 1.5 + i * 0.1, a = 122 + (x - 128) * Math.min(1, q), b = 178 + (y - 26 * k - 178) * Math.min(1, q) + (i - 1.5) * 8; R(g, a, b, 16, 2, '#ffffff'); R(g, a + 14, b - 3, 3, 3, '#ffffff'); } g.globalAlpha = 1; }
      const back = (hx, hy, col, coat, k = 1) => { E(g, hx, hy + 34 * k, 28 * k, 20 * k, '#20121c'); E(g, hx, hy + 35 * k, 27 * k, 19 * k, coat); for (const [c, d] of [['#20121c', 1.4], [col, 0]]) { for (let i = 0; i < 6; i++) { const a = -1.75 + i * 0.7 + (i % 2) * 0.12, l = 26 * k + d; for (let q = 0; q < 9; q++) E(g, hx + Math.sin(a) * (l - q * 1.4 * k), hy - Math.cos(a) * (l - q * 1.4 * k) * 0.95, 1 + q * 0.75 * k + d * 0.7, 1 + q * 0.75 * k + d * 0.7, c); } E(g, hx, hy, 20 * k + d, 19 * k + d, c); } E(g, hx - 6 * k, hy - 8 * k, 9 * k, 6 * k, Art.shade(col, 0.3)); for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.37, X = hx + Math.sin(a) * 12 * k, Y = hy - Math.cos(a) * 4 * k + 4; for (let q = 0; q < 14; q++) R(g, X + Math.sin(a) * q * 0.7 * k, Y + q * 0.9 - 6, 2, 1, Art.shade(col, i % 2 ? -0.2 : 0.14)); } };
      const hop = s.done ? Math.abs(Math.sin(s.t * 7)) * 7 : 0; back(330, 184 - hop, '#38448c', '#6c60a8'); back(62, 190 - (s.done ? Math.abs(Math.sin(s.t * 7 + 1)) * 7 : 0), '#f0b83c', '#8c5c3c'); { const y = 196 - hop * 0.5; E(g, 22, y, 15, 12, '#20121c'); E(g, 22, y, 14, 11, '#fffaf0'); E(g, 13, y - 11, 7, 7, '#20121c'); E(g, 13, y - 11, 6, 6, '#fffaf0'); R(g, 10, y - 20, 6, 4, '#e84848'); R(g, 5, y - 11, 4, 2, '#f0a030'); R(g, 11, y - 13, 2, 2, '#20121c'); } back(118, 196 + (s.t - s.last < 0.3 ? -4 : 0), '#d85c28', '#2c9c94', 1.1);
      if (!s.end) key(g, x + 4, Math.min(196, y + 12 + 14 * k), 'E', souffler.good(s));
    },
  };

  // ---------- Caresser : un chat, cinq endroits, et un seul qu'il ne faut pas. ----------
  const ZONES = [["l'oreille", 122, 72, 0.24], ['le menton', 100, 142, 0.3], ['le dos', 214, 82, 0.24], ['le ventre', 212, 152, -1], ['la queue', 326, 96, 0.04]];
  const caresser = {
    start: () => ({ z: 2, joy: 0, used: [0, 0, 0, 0, 0], hx: 250, hy: 30, ax: 1, ay: 1, last: -1, no: -9, hearts: [], shown: 0 }),
    next(s) { if (s.end) return null; let b = 0; for (const i of [0, 1, 2]) if (s.used[i] < s.used[b]) b = i; return s.z === b ? 'ok' : s.z > b ? 'left' : 'right'; },
    press(s, act, move) {
      if (s.end || s.t < 0.4 || s.t - s.no < 0.7) return; if (move && (move[0] || move[1])) { s.idle = s.t; s.z = (s.z + (move[0] || move[1]) + ZONES.length) % ZONES.length; Sound.play('move'); return; } if (act !== 'ok' || s.t - s.last < 0.55) return; s.idle = s.last = s.t; s.at = s.z; const like = ZONES[s.z][3];
      if (like < 0) { s.no = s.t; s.joy = Math.max(0, s.joy - 0.06); Sound.play('toc', 0.8); Sound.play('frou', 0.6); return; }
      s.joy = Math.min(1, s.joy + like / (s.used[s.z] + 1) ** 0.6); s.used[s.z]++; if (like > 0.1) { Sound.play('ronron'); Sound.note('musicbox', 72 + s.used.reduce((a, b) => a + b) * 2, 0, 0.8, 0.5); s.hearts.push({ x: ZONES[s.z][1], y: ZONES[s.z][2] - 12, t: 0 }); } else Sound.play('frou', 0.4); if (s.joy >= 0.98) { s.done = s.t; s.end = s.t + 2.4; [67, 72, 76, 79].forEach((n, i) => Sound.note('musicbox', n, 0.3 + i * 0.14, 1.2, 0.6)); }
    },
    tick(s, dt) {
      if (s.t > HELP && s.t - (s.idle || 0) > 0.9) { const n = caresser.next(s); if (n === 'ok') caresser.press(s, 'ok'); else if (n) { s.z += n === 'left' ? -1 : 1; s.idle = s.t; } } const k = unit((s.t - s.last) / 0.5), sweep = s.last > 0 && k < 1 && s.at === s.z ? Math.sin(k * Math.PI * 2) * 13 : 0, [, x, y] = ZONES[s.z], side = [s.z < 2 ? -1 : 1, s.z === 1 || s.z === 3 ? -1 : 1], off = s.t - s.no < 0.7 ? 46 * side[1] : 0; s.ax += (side[0] - s.ax) * Math.min(1, dt * 12); s.ay += (side[1] - s.ay) * Math.min(1, dt * 12);
      s.hx += (x + sweep - s.hx) * Math.min(1, dt * 16); s.hy += (y - off - (s.done && s.t - s.done > 0.8 ? 90 : 0) - s.hy) * Math.min(1, dt * (off ? 26 : 13)); s.shown += (s.joy - s.shown) * Math.min(1, dt * 6); for (const h of s.hearts) h.t += dt; s.hearts = s.hearts.filter(h => h.t < 1.4);
    },
    draw(g, s) {
      const O = '#241c34', F = '#8c90a8', L = '#b4b8cc', D = '#666a88', purr = s.joy > 0.3 ? Math.sin(s.t * 26) * 0.5 * s.joy : 0, mad = s.t - s.no < 0.7, bliss = s.joy > 0.62 || s.t - s.last < 0.5 && !mad && s.used[s.at] && s.at < 3;
      R(g, 0, 0, VW, VH, '#4c8838'); for (let i = 0; i < 260; i++) { const x = World.hash(i, 61) * VW, y = World.hash(i, 62) * VH; R(g, x, y, 1, 4 + i % 4, i % 3 ? '#64a848' : '#3c702c'); } for (const [x, y] of [[24, 34], [356, 176], [46, 184], [300, 26], [180, 24]]) { for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) E(g, x + a, y + b, 2.5, 2.5, '#fff4f8'); E(g, x, y, 2, 2, '#f8c840'); } g.globalAlpha = 0.16; for (let i = 0; i < 5; i++) for (let y = 0; y < VH; y += 2) R(g, i * 90 - 40 + y * 0.5, y, 26, 2, '#fff8c0'); g.globalAlpha = 1;
      E(g, 206, 182, 134, 17, 'rgba(16,32,20,.45)'); const tail = (r, c) => { for (let q = 0; q <= 26; q++) { const k = q / 26, sway = Math.sin(s.t * (s.at === 4 && s.t - s.last < 1 ? 9 : 2) - k * 2.4) * 11 * k; E(g, 282 + k * 52 + Math.sin(k * 2.6) * 8, 158 - k * 78 + sway * 0.5, r - k * 3, r - k * 3, c(q)); } }; tail(12, () => O); tail(10.5, q => q % 6 < 2 ? D : F); // la queue
      const by = 126 + purr; E(g, 214, by, 90, 55, O); E(g, 214, by, 88, 53, F); E(g, 206, by - 15, 74, 33, L); E(g, 206, by - 9, 74, 32, F); for (let i = 0; i < 6; i++) for (let q = 0; q < 26; q++) E(g, 166 + i * 24 + Math.sin(q * 0.12) * 4, by - 50 + Math.abs(i - 2.3) * 5 + q, 3.6 - q * 0.12, 1.6, D); E(g, 214, by + 32, 62, 17, '#d8dae8'); for (let i = 0; i < 9; i++) R(g, 172 + i * 10, by + 24 + i % 3 * 4, 1, 7, '#a8acc4'); // le corps
      E(g, 276, by + 38, 26, 18, O); E(g, 276, by + 38, 25, 17, F); E(g, 262, by + 50, 21, 8, O); E(g, 262, by + 50, 20, 7, '#e8eaf4'); const paw = mad ? Math.sin(unit((s.t - s.no) / 0.4) * Math.PI) : 0; E(g, 148 + paw * 40, by + 48 - paw * 34, 25, 10, O); E(g, 148 + paw * 40, by + 48 - paw * 34, 24, 9, '#e8eaf4'); for (const q of [-9, -2]) R(g, 146 + paw * 40 + q - 6, by + 44 - paw * 34, 1, 7, '#a8acc4');
      const hx = 118 + (bliss && !mad ? Math.sin(s.t * 3) * 1.5 : 0), hy = 106 + purr + (bliss ? 3 : 0), flat = mad ? 9 : 0; for (const q of [-1, 1]) { for (let i = 0; i < 27; i++) { const w = i * 0.62, x = hx + q * (25 + flat * 0.8 - i * 0.26), y = hy - 51 + flat + i; R(g, x - w - 1, y - 1, w * 2 + 2, 2, O); } for (let i = 2; i < 27; i++) { const w = i * 0.62 - 1, x = hx + q * (25 + flat * 0.8 - i * 0.26), y = hy - 51 + flat + i; R(g, x - w, y, w * 2, 1, F); if (i > 8) R(g, x - w * 0.5, y, w, 1, '#e8a8a8'); } } R(g, hx + 26, hy - 52 + flat, 10, 9, '#4c8838'); R(g, hx + 25, hy - 44 + flat, 9, 1, O); // il lui manque un bout d'oreille
      E(g, hx, hy, 46, 38, O); E(g, hx, hy, 44, 36, F); E(g, hx - 4, hy - 12, 34, 18, L); E(g, hx, hy - 6, 40, 22, F); for (const q of [-11, 0, 11]) R(g, hx + q - 2, hy - 35 + Math.abs(q) * 0.3, 4, 14, D); for (const q of [-1, 1]) { R(g, hx + q * 40 - 6, hy - 2, 12, 3, D); R(g, hx + q * 38 - 6, hy + 6, 12, 3, D); } E(g, hx - 11, hy + 16, 15, 11, '#e8eaf4'); E(g, hx + 11, hy + 16, 15, 11, '#e8eaf4'); E(g, hx, hy + 24, 11, 6, '#e8eaf4'); R(g, hx - 4, hy + 6, 9, 3, '#e08890'); R(g, hx - 2, hy + 9, 5, 2, '#e08890'); R(g, hx, hy + 11, 1, 5, O); for (const q of [-1, 1]) { R(g, hx + (q < 0 ? -8 : 1), hy + 16, 8, 1, O); R(g, hx + q * 9 - 1, hy + 14, 2, 2, O); for (const w of [0, 5]) { g.globalAlpha = 0.8; for (let i = 0; i < 25; i++) R(g, hx + q * (18 + i), hy + 13 + w + i * (w - 2) * 0.08, 1, 1, '#ffffff'); g.globalAlpha = 1; } }
      const blink = s.t % 3.1 < 0.12; for (const q of [-1, 1]) { const x = hx + q * 19, y = hy - 4; if (bliss && !mad) for (let i = -8; i <= 8; i++) R(g, x + i, y + 2 - Math.sqrt(64 - i * i) * 0.55, 1, 2, O); else if (blink) R(g, x - 8, y, 16, 2, O); else { E(g, x, y, 10, 9, O); E(g, x, y, 8.6, 7.6, '#b8d850'); E(g, x - 2, y - 3, 5, 3, '#e0f088'); const px = Math.max(-4, Math.min(4, (s.hx - x) / 26)), py = Math.max(-3, Math.min(3, (s.hy - y) / 26)); E(g, x + px, y + py, mad ? 1.6 : 3.6, 6, O); R(g, x + px - 2, y + py - 4, 2, 2, '#ffffff'); if (mad) for (let i = 0; i < 12; i++) R(g, x + q * (i - 6), y - 9 - i * 0.35 * -1 + (q > 0 ? 0 : 0) - 4, 2, 3, O); } }
      ['#4878c8', '#f8f4ff', '#a87848', '#58a848', '#f0dcd0'].forEach((c, i) => { const y = hy + 34 + i * 3.2, jig = Math.sin(s.t * 5 + i) * (bliss ? 1 : 0.3); for (let x = -26; x <= 26; x++) R(g, hx + x + 4, y + 5 - (x / 9) ** 2 * 0.9, 1, 3, c); E(g, hx - 6 + i * 6 + jig, y + 9, 3, 2.4, O); E(g, hx - 6 + i * 6 + jig, y + 9, 2.2, 1.7, c); }); // cinq rubans, cinq mains
      for (const h of s.hearts) { const y = h.y - h.t * 26, x = h.x + Math.sin(h.t * 6) * 5; g.globalAlpha = 1 - unit((h.t - 0.8) / 0.6); for (const [c, d] of [['#50182c', 1], ['#f86880', 0]]) { E(g, x - 3, y, 3.6 + d, 3.6 + d, c); E(g, x + 3, y, 3.6 + d, 3.6 + d, c); for (let i = 0; i < 7; i++) R(g, x - 6 + i - d, y + 1 + i, 13 - i * 2 + d * 2, 1 + d, c); } g.globalAlpha = 1; }
      { const x = 0, y = 0; g.save(); g.translate(Math.round(s.hx), Math.round(s.hy)); g.scale(s.ax < 0 ? -1 : 1, s.ay < 0 ? -1 : 1); for (const [c, d] of [['#1c1018', 1], ['#2c9c94', 0]]) for (let q = 0; q < 60; q++) R(g, x + 6 + q * 0.7 - d, y - 16 - q * 1.5 - d, 24 + d * 2, 3 + d * 2, c); for (let q = 0; q < 60; q++) R(g, x + 6 + q * 0.7, y - 16 - q * 1.5, 6, 3, '#6cd0c0'); E(g, x + 12, y - 8, 16, 11, '#1c1018'); E(g, x + 12, y - 8, 15, 10, '#f0b890'); E(g, x + 9, y - 12, 10, 5, '#ffdcc0'); for (let i = 0; i < 4; i++) { R(g, x - 10 + i * 5.4, y - 7 + (i % 3 ? 2 : 0), 7, 14, '#1c1018'); R(g, x - 9 + i * 5.4, y - 7 + (i % 3 ? 2 : 0), 5, 13, '#f0b890'); R(g, x - 9 + i * 5.4, y - 7 + (i % 3 ? 2 : 0), 2, 12, '#ffdcc0'); } g.restore(); }
      const w = Art.textWidth(ZONES[s.z][0]) + 34; Art.panel(g, 192 - w / 2, 192, w, 18, 0.88); Art.text(g, ZONES[s.z][0], 192 - Art.textWidth(ZONES[s.z][0]) / 2, 198); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) R(g, 192 + q * (w / 2 - 9) + q * (3 - i) - 1, 201 - i, 1, 1 + i * 2, '#f8d048'); if (!s.end) key(g, 192 + w / 2 + 16, 200, 'E', s.t - s.last > 0.55 && s.t % 0.9 < 0.5);
      if (mad) { const y = 26 - unit((s.t - s.no) / 0.15) * 8; Art.panel(g, 88, y, Art.textWidth('Pas là.') + 16, 18, 0.9); Art.text(g, 'Pas là.', 96, y + 6, '#ffe0a0'); }
    },
  };

  const GESTES = { sonner, accorder, clouer, cueillir, attendre, mousse, raconter, tendre, barrer, souffler, caresser };
  function start(name, then) { now = { name, then, t: 0, ...GESTES[name].start() }; mode = 'geste'; hero.moving = false; held.clear(); }
  function finish() { const { then } = now; now = null; then(); }
  const press = (act, move) => (act === 'cancel' ? now.t > 0.4 && finish() : GESTES[now.name].press(now, act, move));
  function tick(dt) { if (mode !== 'geste' || !now) return; now.t += dt; if (now.end && now.t > now.end) return finish(); GESTES[now.name].tick(now, dt); }
  function draw(g) { if (mode !== 'geste' || !now) return; GESTES[now.name].draw(g, now); const a = Math.max(1 - now.t / 0.35, now.end ? (now.t - now.end + 0.35) / 0.35 : 0); if (a > 0.01) { g.globalAlpha = Math.min(1, a); R(g, 0, 0, VW, VH, '#080610'); g.globalAlpha = 1; } }
  return { start, press, tick, draw, GESTES, get now() { return now; }, reset() { now = null; } };
})();
