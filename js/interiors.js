// Les pièces, peintes à la première visite : cadre de bois, murs, sol, meubles et petits objets. Le plan est dans rooms.js.
(function (root) {
  'use strict';
  const { mk, ell, shade, outline } = root.Art, { noise, hash } = root.World, { ROOMS, WALL } = root.Rooms;
  const M = 14, mod = (v, m) => ((v % m) + m) % m;
  const ramps = {}, ramp = c => ramps[c] || (ramps[c] = [-0.52, -0.34, -0.16, 0, 0.13, 0.28, 0.46].map(k => shade(c, k)));
  const rect = g => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  // Une matière : chaque pixel choisit un ton de la gamme (-3 à +3) selon sa position.
  function tex(g, x0, y0, w, h, col, tone) {
    const r = ramp(col);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = r[Math.max(0, Math.min(6, 3 + Math.round(tone(x, y))))]; g.fillRect(x0 + x, y0 + y, 1, 1); }
  }
  const grain = (s, tall) => (x, y) => { const v = tall ? noise(x * 0.8 + s, y / 9 + s) : noise(x / 9 + s, y * 0.8 + s); return v > 0.66 ? -1 : v < 0.3 ? 0.6 : 0; };
  const plank = (g, x, y, w, h, col, s = 0, tall) => { const f = grain(s + x * 0.3, tall); tex(g, x, y, w, h, col, (i, j) => f(i, j) + (j === 0 || (tall && i === 0) ? 1.6 : j === h - 1 || (tall && i === w - 1) ? -1.6 : 0)); };
  // Pierres irrégulières : cellules autour de points décalés, joints sombres.
  const cells = (cw, ch, s) => (x, y) => {
    let a = 1e9, b = 1e9, id = 0, ax = 0, ay = 0; const I = Math.floor(x / cw), J = Math.floor(y / ch);
    for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { const px = (i + 0.2 + hash(i + s, j) * 0.6) * cw, py = (j + 0.2 + hash(j + s, i + 40) * 0.6) * ch, d = Math.hypot(x - px, (y - py) * cw / ch); if (d < a) { b = a; a = d; id = hash(i, j + s); ax = x - px; ay = y - py; } else if (d < b) b = d; }
    return b - a < 1.7 ? -2.6 : (id - 0.5) * 1.8 + (ay < -ch * 0.18 ? 0.8 : ay > ch * 0.24 ? -0.7 : 0) + (noise(x / 2.3 + s, y / 2.3) - 0.5) * 1.1;
  };

  const FLOORS = {
    planches: ['#a4703c', (x, y) => { const r = Math.floor(y / 10), off = x + hash(r, 7) * 90, i = Math.floor(off / 52); if (mod(y, 10) === 9 || mod(off, 52) < 1) return -2.4; return grain(r * 3.1 + i)(x, y) + (hash(r, i) - 0.5) * 1.7 + (mod(y, 10) === 0 ? 0.9 : 0) + (mod(off, 52) < 4 && mod(off, 52) > 2 && mod(y, 10) === 4 ? -1.6 : 0); }],
    dalles: ['#84606c', (x, y) => { const j = Math.floor(y / 12), i = Math.floor((x + (j & 1) * 8) / 16), u = mod(x + (j & 1) * 8, 16), v = mod(y, 12); return ((i + j) & 1 ? 0.45 : -0.6) + (u === 0 || v === 11 ? -1.5 : v === 0 ? 0.7 : 0) + (noise(x / 1.7, y / 1.7) - 0.5) * 2.3; }],
    tomettes: ['#b8643c', (x, y) => { const j = Math.floor(y / 9), u = mod(x + (j & 1) * 7, 14), v = mod(y, 9), i = Math.floor((x + (j & 1) * 7) / 14), cut = v < 2 ? 2 - v : v > 7 ? v - 7 : 0; if (u < 1 + cut * 0.6 || u > 13 - cut * 0.6 || v === 8) return -2.1; return (hash(i, j) - 0.5) * 2 + (v < 2 ? 0.7 : 0) + (noise(x / 2, y / 2) - 0.5) * 0.9; }],
    pierres: ['#74707c', cells(20, 15, 3)],
    brulees: ['#8c6844', (x, y) => FLOORS.planches[1](x, y) - Math.max(0, Math.min(2.6, (noise(x / 26 + 5, y / 22) - 0.44) * 9)) * (x < 130 ? 1 : 0.35)],
    tapis: ['#8c5838', (x, y) => FLOORS.planches[1](x, y)],
  };
  const WAINS = {
    brique: ['#a86440', (x, y) => { const j = Math.floor(y / 6), u = mod(x + (j & 1) * 6, 12); return mod(y, 6) === 5 || u === 0 ? -2.3 : (hash(Math.floor((x + (j & 1) * 6) / 12), j) - 0.5) * 1.7 + (mod(y, 6) === 0 ? 0.8 : 0); }],
    pierre: ['#807c8c', cells(13, 9, 11)], bois: ['#8c5a34', (x, y) => (mod(x, 9) === 8 ? -2.2 : mod(x, 9) === 0 ? 1 : grain(Math.floor(x / 9), true)(x, y))],
    platre: ['#7c9c94', (x, y) => (mod(x, 9) === 8 ? -1.7 : mod(x, 9) === 0 ? 0.8 : grain(Math.floor(x / 9), true)(x, y) * 0.7)], papier: ['#7c5c88', (x, y) => (mod(x, 11) === 10 ? -1.7 : mod(x, 11) === 0 ? 0.8 : 0)], neuf: ['#d8a468', (x, y) => (mod(x, 10) === 9 ? -2 : mod(x, 10) === 0 ? 1 : grain(Math.floor(x / 10), true)(x, y))],
  };
  const PAPER = { papier: '#e8d0b8', bois: '#dcc8a0', platre: '#e4e4d0', brique: '#ecdcb8', pierre: '#c4bcb4', neuf: '#d0c8bc' };

  // Le cadre épouse la pièce et l'encoche de la porte.
  function shell(id) {
    const r = ROOMS[id], [c, g] = mk(r.w + M * 2, r.h + M * 2 + 12), R = rect(g), d = r.door; g.translate(M, M);
    for (const [k, col] of [[9, '#140a0c'], [8, shade(r.wood, -0.52)], [6, shade(r.wood, 0.3)], [5, r.wood], [3, shade(r.wood, -0.3)], [1, '#1c0e10']]) { R(-k, -k, r.w + k * 2, r.h + k * 2, col); R(d - 16 - k, r.h - 4, 32 + k * 2, 16 + k, col); }
    for (const [x, y] of [[-6, -6], [r.w + 5, -6], [-6, r.h + 5], [r.w + 5, r.h + 5], [d - 21, r.h + 5], [d + 21, r.h + 5]]) { ell(g, x, y, 4, 4, shade(r.wood, -0.5)); ell(g, x, y, 3, 3, shade(r.wood, 0.16)); ell(g, x - 0.5, y - 0.5, 1.4, 1.4, '#f8dc90'); }
    // Le sol, puis les murs
    const [fc, ff] = FLOORS[r.floor], [wc, wf] = WAINS[r.wains]; tex(g, 0, WALL, r.w, r.h - WALL, fc, ff); tex(g, d - 16, r.h, 32, 12, fc, ff);
    tex(g, 0, 6, r.w, 32, PAPER[r.wains], (x, y) => (noise(x / 5, y / 4 + 9) - 0.5) * 1.5 + (y < 3 ? -1.5 : 0) + (r.wains === 'papier' && mod(x, 11) === 5 && mod(y + (Math.floor(x / 11) & 1) * 5, 10) < 3 ? -1.1 : 0));
    tex(g, 0, 38, r.w, WALL - 40, wc, wf); tex(g, 0, WALL, 8, r.h - WALL, wc, (x, y) => wf(x, y) - 1); tex(g, r.w - 8, WALL, 8, r.h - WALL, wc, (x, y) => wf(x + 3, y) - 1);
    plank(g, 0, 0, r.w, 7, r.wood, 2); R(0, 7, r.w, 1, shade(r.wood, -0.6)); plank(g, 0, 36, r.w, 3, r.wood, 5); R(0, 39, r.w, 1, 'rgba(20,8,40,.35)'); R(0, WALL - 2, r.w, 2, shade(r.wood, -0.58));
    for (let x = 0; x <= r.w; x += (r.w - 6) / Math.round(r.w / 62)) { plank(g, Math.round(x), 7, 6, WALL - 9, r.wood, x, true); R(Math.round(x) + 2, 11, 2, 2, shade(r.wood, -0.55)); }
    R(8, WALL, 1, r.h - WALL, 'rgba(20,8,40,.5)'); R(r.w - 9, WALL, 1, r.h - WALL, 'rgba(20,8,40,.35)');
    for (let i = 0; i < 8; i++) R(0, WALL + i, r.w, 1, `rgba(24,8,56,${0.4 - i * 0.048})`); for (let i = 0; i < 5; i++) R(9 + i, WALL, 1, r.h - WALL, `rgba(24,8,56,${0.2 - i * 0.04})`);
    if (r.floor === 'tapis') carpet(g, r.w / 2, 134, 128, 54, '#a02c40', '#e8b860'); else if (id === 'moulin' || id === 'atelier') carpet(g, id === 'moulin' ? 74 : 96, id === 'moulin' ? 124 : 128, 104, 50, id === 'moulin' ? '#7c5ca0' : '#c86c88', '#f0d8a8');
    if (id === 'ruine') { tex(g, r.w - 56, 7, 50, 29, '#5c94d8', (x, y) => (noise(x / 3, y / 3) - 0.5) * 2 + (noise(x / 9 + 3, y / 7) > 0.66 ? -2 : 0)); tex(g, 0, 6, 100, 30, '#a89c94', (x, y) => (noise(x / 5, y / 4) - 0.5) * 2 - Math.max(0, (noise(x / 16, y / 20 + 2) - 0.42) * 7)); plank(g, 0, 7, 6, WALL - 9, r.wood, 0, true); plank(g, Math.round((r.w - 6) / 4), 7, 6, WALL - 9, r.wood, 3, true); }
    if (id === 'forge') { g.globalAlpha = 0.4; for (let i = 0; i < 60; i++) ell(g, 48 + (hash(i, 2) - 0.5) * 90, WALL + 6 + hash(i, 3) * 26, 4 * hash(i, 4), 2 * hash(i, 4), '#1c1020'); g.globalAlpha = 1; }
    tex(g, d - 13, r.h - 3, 26, 9, '#b88c54', (x, y) => (mod(x + y, 3) === 0 ? -1.4 : 0) + (y === 0 || y === 8 || x === 0 || x === 25 ? -1.6 : 0)); // paillasson
    return { img: c, m: M };
  }
  function carpet(g, cx, cy, w, h, col, gold) {
    const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
    tex(g, x0, y0, w, h, col, (x, y) => { const e = Math.min(x, y, w - 1 - x, h - 1 - y), k = Math.abs(mod(x, 16) - 8) + Math.abs(mod(y, 14) - 7) * 1.1; return e < 1 ? -2 : e < 3 ? 0.6 : (k < 2.4 ? 1.6 : k > 7 && k < 8.4 ? -1 : 0) + (noise(x / 1.5, y / 1.5) - 0.5); });
    const R = rect(g); for (const o of [4]) { R(x0 + o, y0 + o, w - o * 2, 1, gold); R(x0 + o, y0 + h - 1 - o, w - o * 2, 1, gold); R(x0 + o, y0 + o, 1, h - o * 2, gold); R(x0 + w - 1 - o, y0 + o, 1, h - o * 2, gold); }
    for (let y = 0; y < h; y += 3) { R(x0 - 2, y0 + y, 2, 1, gold); R(x0 + w, y0 + y, 2, 1, gold); }
  }

  // ---------- Petits objets, posés sur les tables
  const P = (w, h, fn, base = h - 2) => { const [c, g] = mk(w, h); fn(g, rect(g)); return { img: outline(c), ax: w / 2, ay: base }; };
  const loaf = (g, x, y, k = 1, dark) => { ell(g, x, y, 6 * k, 3.6 * k, dark ? '#3c2420' : '#9c5420'); ell(g, x, y - 0.8, 5.2 * k, 2.8 * k, dark ? '#5c3828' : '#dc9440'); ell(g, x - 1, y - 1.8, 3 * k, 1.1 * k, dark ? '#8c5c3c' : '#fcd080'); };
  const bowl = full => (g, R) => { ell(g, 7, 4.5, 5.4, 2.6, '#f4ecdc'); ell(g, 7, 4.5, 4.2, 1.7, full ? '#d88838' : '#b8a8b0'); if (full) R(5, 4, 3, 1, '#f8c878'); for (let i = 0; i < 4; i++) R(2 + i, 6 + i, 10 - i * 2, 1, ['#dcd0c8', '#c8b8bc', '#a898a8', '#a898a8'][i]); R(4, 7, 3, 1, '#ffffff'); };
  const SMALL = {
    pain: [16, 11, g => loaf(g, 8, 6)], farine: [30, 14, (g, R) => { ell(g, 15, 7, 12, 4.6, '#f4ecdc'); ell(g, 13, 6, 8, 3, '#ffffff'); for (const [x, y, w, h] of [[9, 5, 1, 5], [10, 5, 2, 1], [12, 6, 1, 1], [10, 7, 2, 1], [15, 7, 2, 1], [14, 8, 1, 2], [15, 9, 2, 1], [17, 7, 1, 3]]) R(x, y, w, h, '#b88c5c'); }],
    bol: [14, 12, bowl(false)], bol_plein: [14, 12, bowl(true)], assiette: [18, 10, g => { ell(g, 9, 5, 7.4, 3.6, '#c8b8c0'); ell(g, 9, 4.4, 7.2, 3.3, '#fcf4e4'); ell(g, 9, 4.6, 4.4, 1.8, '#dcd0cc'); ell(g, 8, 4, 3, 1, '#f4ecdc'); }],
    tasse: [14, 11, (g, R) => { ell(g, 7, 7.5, 5.6, 2.2, '#dcd4dc'); R(4, 2, 6, 5, '#fcf8f0'); R(8, 2, 2, 5, '#c4b8c8'); R(10, 3, 2, 1, '#fcf8f0'); R(11, 4, 1, 1, '#c4b8c8'); R(5, 2, 4, 1, '#8c4c28'); }],
    theiere: [22, 17, (g, R) => { ell(g, 10, 10, 6.6, 5, '#a8a4b8'); ell(g, 9, 9, 5.4, 4, '#dcd8e4'); ell(g, 7.5, 7.6, 2.4, 1.6, '#ffffff'); R(16, 7, 2, 2, '#c4c0d0'); R(18, 5, 2, 3, '#c4c0d0'); R(2, 7, 1, 5, '#a8a4b8'); R(3, 6, 1, 1, '#a8a4b8'); R(3, 12, 1, 1, '#a8a4b8'); R(7, 4, 6, 1, '#8c88a0'); R(9, 2, 2, 2, '#e8b850'); }],
    chope: [13, 13, (g, R) => { R(2, 3, 7, 8, '#a06434'); R(2, 3, 2, 8, '#d09050'); R(7, 3, 2, 8, '#74442c'); R(2, 5, 7, 1, '#5c5870'); R(2, 9, 7, 1, '#5c5870'); R(9, 5, 2, 1, '#74442c'); R(10, 6, 1, 3, '#74442c'); R(9, 9, 1, 1, '#74442c'); R(2, 1, 7, 2, '#fff8e4'); }],
    bougie: [11, 16, (g, R) => { ell(g, 5.5, 13, 4.4, 1.8, '#c08838'); R(4, 11, 3, 2, '#e8b850'); R(4, 6, 3, 6, '#f8f0d8'); R(6, 6, 1, 6, '#d0c0a8'); R(4, 6, 3, 1, '#ffffff'); }],
    papiers: [24, 14, (g, R) => { R(2, 4, 12, 8, '#d8d0c8'); R(4, 2, 12, 9, '#fcf8ec'); R(10, 5, 11, 7, '#f0e8d8'); for (let i = 0; i < 3; i++) { R(6, 4 + i * 2, 6 + (i & 1) * 2, 1, '#7c7490'); R(12, 7 + i * 2, 6 - (i & 1) * 2, 1, '#8c84a0'); } }],
    encrier: [12, 15, (g, R) => { R(3, 8, 6, 5, '#30346c'); R(3, 8, 2, 5, '#5c64b0'); R(4, 7, 4, 1, '#181838'); for (let i = 0; i < 6; i++) R(6 + (i >> 1), 6 - i, 2, 1, i > 3 ? '#ffffff' : '#dce0f4'); }],
    lettres: [22, 14, (g, R) => { for (let i = 0; i < 4; i++) { R(2 + (i & 1), 9 - i * 2, 16, 3, i & 1 ? '#f0e4cc' : '#fcf4e4'); R(2 + (i & 1), 11 - i * 2, 16, 1, '#c8b49c'); } R(9, 2, 2, 10, '#d83c5c'); R(7, 1, 2, 2, '#f8708c'); R(11, 1, 2, 2, '#f8708c'); }],
    tissu: [26, 16, (g, R) => { ell(g, 12, 9, 10, 4.6, '#4c70b8'); ell(g, 10, 7.6, 7, 3, '#7098d8'); R(5, 8, 12, 1, '#a8c4f0'); R(8, 11, 10, 1, '#34508c'); R(17, 3, 5, 5, '#c08050'); R(17, 4, 5, 2, '#e84860'); R(22, 5, 2, 1, '#e8e8f0'); }],
    damier: [24, 16, (g, R) => { R(2, 3, 20, 11, '#7c4828'); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) R(3 + i * 2, 4 + j * 2, 2, 2, (i + j) & 1 ? '#3c2430' : '#f0d8a8'); for (const [x, y, c] of [[5, 4, '#e84c4c'], [11, 6, '#e84c4c'], [15, 8, '#ffffff'], [9, 9, '#ffffff'], [18, 5, '#e84c4c']]) { R(x, y, 2, 2, c); } }],
    etau: [20, 14, (g, R) => { R(3, 8, 10, 4, '#585c78'); R(3, 3, 3, 6, '#7c80a0'); R(10, 3, 3, 6, '#7c80a0'); R(3, 3, 3, 1, '#c8cce4'); R(10, 3, 3, 1, '#c8cce4'); R(13, 5, 5, 1, '#a0a4c0'); R(17, 3, 1, 5, '#a0a4c0'); }],
    fer: [30, 14, (g, R) => { ell(g, 9, 8, 6.6, 3.8, '#5c6080'); ell(g, 9, 7, 6, 3, '#9ca0bc'); ell(g, 9, 7.4, 4.4, 2, '#484c68'); R(17, 9, 10, 2, '#a46838'); R(24, 6, 4, 5, '#686c8c'); R(24, 6, 4, 1, '#c4c8e0'); }],
    rabot: [22, 13, (g, R) => { R(2, 6, 16, 5, '#b87838'); R(2, 6, 16, 1, '#e8b070'); R(4, 3, 3, 3, '#8c5428'); R(11, 2, 2, 5, '#a8acc4'); ell(g, 18, 10, 2.4, 1.4, '#f4d8a0'); }],
  };
  const small = {}, item = k => small[k] || (small[k] = P(...SMALL[k]));

  // ---------- Meubles
  const QUILT = [[0, 1, 2, 0], [2, 0, 1, 2], [1, 2, 0, 1], [0, 1, 2, 0], [2, 0, 1, 2], [1, 2, 0, 1]];
  function bed(w, h, cols, wood) {
    const draw = part => (g, R) => {
      if (part !== 'quilt') { // la tête de lit, le matelas, l'oreiller
        plank(g, 2, 6, w - 4, h - 10, wood, 1, true); ell(g, w / 2, 8, w / 2 - 3, 6, shade(wood, 0.08)); plank(g, 3, 7, w - 6, 7, wood, 4); R(5, 5, w - 10, 1, shade(wood, 0.42)); for (const x of [2, w - 5]) { R(x, 4, 3, h - 6, shade(wood, -0.25)); R(x, 4, 1, h - 6, shade(wood, 0.25)); ell(g, x + 1.5, 4, 2.2, 2.2, shade(wood, 0.3)); }
        R(5, 14, w - 10, h - 22, '#e4dcd8'); ell(g, w / 2, 19, w / 2 - 7, 5, '#c0b4c4'); ell(g, w / 2, 18, w / 2 - 7, 4.6, '#fffaf0'); ell(g, w / 2 - 2, 17, w / 2 - 11, 2, '#ffffff'); R(Math.round(w / 2 - 5), 19, 10, 1, '#dcd0d8');
      }
      if (part !== 'bed') { // le couvre-lit en carrés cousus, rabattu en haut
        const y0 = 25, s = Math.round((w - 9) / 4), hh = h - y0 - 6; R(4, y0, w - 8, hh, cols[0]);
        for (let j = 0; j * s < hh; j++) for (let i = 0; i < 4; i++) { const c = cols[QUILT[j % 6][i]], x = 5 + i * s, y = y0 + 4 + j * s, k = Math.min(s, y0 + hh - y); if (k < 1) continue; tex(g, x, y, Math.min(s, w - 5 - x), k, c, (a, b) => (a === 0 || b === 0 ? 0.9 : a === s - 1 || b === s - 1 ? -1.4 : (hash(i, j) > 0.5 ? (a + b) % 4 === 0 : a % 3 === 1 && b % 3 === 1) ? 0.9 : 0) - (i === 3 ? 0.5 : 0)); }
        tex(g, 4, y0 - 1, w - 8, 5, '#fff4e4', (a, b) => (b === 4 ? -1.6 : b === 0 ? 0.6 : (a % 7 === 3 ? -0.6 : 0))); R(4, y0 + 4, 1, hh - 4, shade(cols[0], -0.3)); R(w - 5, y0 + 4, 1, hh - 4, shade(cols[0], -0.42));
        plank(g, 2, h - 9, w - 4, 7, wood, 6); R(4, h - 8, w - 8, 1, shade(wood, 0.42));
      }
    };
    return { ...P(w, h, draw()), quilt: P(w, h, draw('quilt')).img };
  }
  const table = (w, d, wood) => P(w + 4, d + 16, (g, R) => {
    for (const x of [5, w - 6]) { plank(g, x, d + 4, 5, 9, shade(wood, -0.2), x, true); } R(9, d + 4, w - 14, 3, shade(wood, -0.62)); plank(g, 3, d + 1, w - 2, 5, shade(wood, -0.22), 8); R(3, d + 5, w - 2, 1, shade(wood, -0.55));
    plank(g, 2, 2, w, d, shade(wood, 0.1), 3); const l = shade(wood, -0.24); R(4, 4, w - 4, 1, l); R(4, d - 1, w - 4, 1, l); R(4, 4, 1, d - 4, l); R(w - 1, 4, 1, d - 4, l); R(3, 2, w - 2, 1, shade(wood, 0.5)); R(5, 5, 12, 1, shade(wood, 0.36));
  }, d + 13);
  const chair = (dir, wood) => P(20, 32, (g, R) => {
    const back = (x, w) => { plank(g, x, 3, w, 18, wood, x, true); R(x, 3, w, 2, shade(wood, 0.36)); }, seat = (x, y, w) => { R(x, y, w, 6, '#902038'); R(x, y, w, 3, '#d04050'); R(x + 1, y, w - 3, 1, '#f88c80'); R(x, y + 6, w, 2, shade(wood, -0.2)); };
    for (const x of [4, 13]) R(x, 22, 3, 8, shade(wood, -0.32));
    if (dir === 'h') { seat(4, 14, 12); back(3, 3); back(14, 3); plank(g, 3, 5, 14, 5, wood, 2); plank(g, 3, 13, 14, 4, wood, 3); }
    else if (dir === 'b') { back(3, 3); back(14, 3); plank(g, 3, 5, 14, 5, wood, 2); plank(g, 5, 12, 10, 3, wood, 3); seat(3, 17, 14); }
    else { const l = dir === 'd'; back(l ? 3 : 14, 3); R(l ? 6 : 12, 6, 2, 2, shade(wood, -0.2)); seat(l ? 5 : 3, 16, 12); }
  });
  // Un dressoir : deux portes en bas, des étagères garnies en haut.
  const shelf = (wood, fill) => P(48, 56, (g, R) => {
    plank(g, 3, 4, 42, 50, wood, 2, true); R(2, 2, 44, 4, wood); R(2, 2, 44, 1, shade(wood, 0.45)); R(2, 5, 44, 1, shade(wood, -0.5)); R(6, 8, 36, 28, shade(wood, -0.66)); for (const y of [20, 34]) { R(6, y, 36, 2, shade(wood, 0.1)); R(6, y, 36, 1, shade(wood, 0.4)); }
    fill(g, R, 20, 0); fill(g, R, 34, 1);
    for (const x of [6, 25]) { R(x, 39, 17, 12, shade(wood, -0.1)); R(x, 39, 17, 1, shade(wood, 0.3)); R(x, 50, 17, 1, shade(wood, -0.5)); R(x + 16, 39, 1, 12, shade(wood, -0.4)); R(x + 3, 42, 11, 6, shade(wood, -0.24)); } R(21, 44, 2, 2, '#f8d070'); R(26, 44, 2, 2, '#f8d070');
  });
  const FILL = {
    bouteilles: (g, R, y, r) => { for (let i = 0; i < 6; i++) { const x = 8 + i * 6, c = ['#48906c', '#a84848', '#d8c8a0', '#4870a8', '#b87830', '#88609c'][(i + r * 2) % 6]; if ((i + r) % 3 === 2) { ell(g, x + 1.5, y - 4, 3, 3.6, '#c8b8c0'); ell(g, x + 1.5, y - 4, 2, 2.5, '#fcf4e4'); } else { R(x, y - 6, 4, 6, c); R(x, y - 6, 1, 6, shade(c, 0.45)); R(x + 1, y - 9, 2, 3, shade(c, -0.2)); R(x + 1, y - 10, 2, 1, '#d8a868'); } } },
    bocaux: (g, R, y, r) => { for (let i = 0; i < 5; i++) { const x = 7 + i * 7, c = ['#88b050', '#d8a040', '#a05890', '#70a8a0', '#c86848'][(i + r * 3) % 5]; R(x, y - 8, 6, 8, '#c8dce4'); R(x + 1, y - 5 - (i % 2), 4, 5 + (i % 2), c); R(x + 1, y - 7, 1, 6, '#ffffff'); R(x, y - 9, 6, 2, '#a87848'); R(x + 1, y - 3, 4, 2, '#fcf0d8'); } },
    livres: (g, R, y, r) => { for (let i = 0, x = 7; x < 40; i++) { const w = 3 + Math.floor(hash(i, r) * 3), h = 8 + Math.floor(hash(i, r + 5) * 4), c = ['#8c3040', '#305c8c', '#4c7848', '#98703c', '#5c4478', '#a8543c'][Math.floor(hash(i, r + 9) * 6)], up = r === 0 && i === 4 ? 1 : 0; if (x + w > 41) break; R(x, y - h - up, w, h, c); R(x, y - h - up, 1, h, shade(c, 0.35)); R(x + 1, y - h + 2, w - 1, 1, '#f0d080'); x += w; } },
    rubans: (g, R, y, r) => { for (let i = 0; i < 6; i++) { const c = ['#e84c6c', '#f0a040', '#f0e070', '#60b868', '#5890d8', '#a868c8'][(i + r * 3) % 6]; ell(g, 10 + i * 5.7, y - 4, 2.6, 3.6, shade(c, -0.25)); ell(g, 9.4 + i * 5.7, y - 4.6, 2, 2.8, c); ell(g, 9.4 + i * 5.7, y - 4.6, 0.9, 1.2, '#fff4e0'); } },
    casiers: (g, R, y, r) => { for (let i = 0; i < 6; i++) { R(6 + i * 6, y - 13, 1, 13, '#8c6438'); const n = r === 0 && i === 2 ? 5 : Math.floor(hash(i, r + 3) * 3); for (let k = 0; k < n; k++) { R(8 + i * 6, y - 2 - k * 2, 4 + (k === 4 ? 1 : 0), 1, '#fcf4e4'); R(8 + i * 6, y - 1 - k * 2, 4, 1, '#c0ac94'); } } },
    outils: (g, R, y, r) => { if (r) { R(8, y - 9, 13, 9, '#a87848'); R(8, y - 9, 13, 1, '#e0b078'); R(10, y - 6, 9, 3, '#f4e4c0'); R(11, y - 5, 6, 1, '#6c5064'); for (const x of [25, 31, 36]) { R(x, y - 8, 4, 8, '#686c88'); R(x, y - 8, 1, 8, '#b0b4cc'); } } else for (let i = 0; i < 5; i++) { const x = 9 + i * 7; R(x, y - 11, 1, 9, '#b07c44'); R(x - 2, y - 11, 5, 3, '#8084a0'); R(x - 2, y - 11, 5, 1, '#d0d4e8'); } },
  };
  // Le feu dans son âtre. `hood` : la hotte de la forge ; `oven` : le dôme du four à pain.
  const hearth = (stone, kind) => P(68, 70, (g, R) => {
    const f = cells(9, 6, kind.length * 3), top = kind === 'four' ? 14 : 4;
    if (kind === 'four') { for (let y = 6; y < 66; y++) { const w = y < 34 ? 31 * Math.sqrt(1 - ((34 - y) / 29) ** 2 || 0) : 31; tex(g, Math.round(34 - w), y, Math.round(w * 2), 1, stone, (x, j) => WAINS.brique[1](Math.round(34 - w) + x, y) + (x < 4 ? 0.8 : x > w * 2 - 7 ? -1 : 0)); } }
    else { for (let y = 2; y < 40; y++) { const w = kind === 'foyer' ? 18 + y * 0.36 : 20; tex(g, Math.round(34 - w), y, Math.round(w * 2), 1, kind === 'foyer' ? '#5c5870' : stone, (x) => (kind === 'foyer' ? (x < 3 ? 1.6 : x > w * 2 - 6 ? -1.6 : y % 12 === 0 ? -1.4 : (noise(x / 6, y / 3) - 0.5) * 1.4) : f(x + 20, y) + (x < 3 ? 0.7 : x > w * 2 - 6 ? -1 : 0))); } tex(g, 4, 36, 60, 31, stone, (x, y) => f(x, y + 40) + (x < 3 ? 0.7 : x > 54 ? -1 : 0)); plank(g, 2, 33, 64, 5, kind === 'foyer' ? '#484458' : '#8c5830', 1); }
    for (let y = 0; y < 24; y++) { const w = y < 9 ? 17 * Math.sqrt(1 - ((9 - y) / 9.4) ** 2) : 17; R(Math.round(34 - w - 2), 40 + y, Math.round(w * 2 + 4), 1, shade(stone, y < 2 ? 0.2 : -0.36)); } for (let y = 1; y < 23; y++) { const w = y < 9 ? 15.4 * Math.sqrt(1 - ((9 - y) / 9) ** 2 || 0) : 15.4; R(Math.round(34 - w), 41 + y, Math.round(w * 2), 1, y < 10 ? '#180c14' : '#28101c'); }
    R(18, 61, 32, 3, '#3c1c20'); for (const [x, y] of [[21, 59], [30, 60], [38, 59]]) { ell(g, x + 4, y + 1, 6, 2, '#5c3420'); ell(g, x + 9, y + 1, 1.8, 1.8, '#c89058'); }
    if (kind === 'cheminee') { ell(g, 34, 52, 8, 5.6, '#2c2838'); ell(g, 32, 51, 5, 3.4, '#4c4860'); R(26, 47, 16, 2, '#5c5874'); R(33, 41, 2, 6, '#484458'); for (const [x, c] of [[12, '#e8c070'], [50, '#d86c50']]) { R(x, 27, 6, 6, c); R(x, 27, 2, 6, shade(c, 0.4)); } }
    if (kind === 'four') { plank(g, 12, 63, 44, 3, '#707088', 1); }
  });
  const FURN = {
    table: w => table(48, 24, w), ronde: w => P(40, 36, (g, R) => { R(18, 22, 4, 10, shade(w, -0.35)); ell(g, 20, 32, 8, 2.4, shade(w, -0.4)); ell(g, 20, 15, 17, 9, shade(w, -0.4)); for (let y = 3; y < 22; y++) { const k = 17 * Math.sqrt(Math.max(0, 1 - ((y - 12.5) / 9.2) ** 2)); if (k > 1) tex(g, Math.round(20 - k), y, Math.round(k * 2), 1, shade(w, 0.1), (x) => grain(4)(x + 20 - k, y) + (y < 5 ? 1.4 : k - Math.abs(x - k) < 2 ? -1 : 0)); } }, 31),
    bureau: w => P(58, 40, (g, R) => { plank(g, 2, 18, 54, 18, shade(w, -0.14), 4); for (const x of [5, 38]) { R(x, 21, 15, 6, shade(w, -0.3)); R(x, 21, 15, 1, shade(w, 0.26)); R(x, 29, 15, 6, shade(w, -0.3)); R(x, 29, 15, 1, shade(w, 0.26)); R(x + 6, 23, 3, 2, '#f8d070'); R(x + 6, 31, 3, 2, '#f8d070'); } R(21, 22, 16, 15, shade(w, -0.68)); plank(g, 2, 2, 54, 17, shade(w, 0.1), 2); R(5, 4, 48, 12, shade(w, -0.24)); tex(g, 6, 5, 46, 10, '#3c6c54', (x, y) => (noise(x / 2, y / 2) - 0.5) * 1.4); R(3, 2, 52, 1, shade(w, 0.5)); }, 36),
    etabli: w => P(66, 40, (g, R) => { for (const x of [5, 55]) plank(g, x, 18, 6, 19, shade(w, -0.2), x, true); R(11, 20, 44, 13, shade(w, -0.7)); ell(g, 33, 31, 17, 5, '#5c4c6c'); ell(g, 30, 29, 13, 4, '#7c6c90'); R(20, 30, 24, 1, '#9c8cb0'); plank(g, 2, 14, 62, 6, shade(w, -0.16), 5); plank(g, 2, 3, 62, 12, shade(w, 0.12), 2); plank(g, 2, 8, 62, 7, shade(w, 0.06), 9); R(3, 3, 60, 1, shade(w, 0.5)); }, 36),
    comptoir: w => P(112, 44, (g, R) => { plank(g, 3, 20, 106, 22, shade(w, -0.12), 4); for (let i = 0; i < 6; i++) { const x = 7 + i * 17; R(x, 24, 14, 14, shade(w, -0.34)); R(x, 24, 14, 1, shade(w, -0.6)); R(x, 37, 14, 1, shade(w, 0.24)); R(x + 3, 27, 8, 8, shade(w, -0.2)); } plank(g, 1, 3, 110, 17, '#a8904c', 2); R(2, 3, 108, 1, '#f0e09c'); R(4, 5, 104, 1, '#7c6830'); R(4, 16, 104, 1, '#7c6830'); R(1, 19, 110, 2, shade(w, -0.55)); }, 40),
    commode: w => shelf(w, FILL.bouteilles), ...Object.fromEntries(Object.keys(FILL).map(k => [k, w => shelf(w, FILL[k])])),
    armoire: w => P(44, 62, (g, R) => { plank(g, 3, 5, 38, 54, w, 2, true); R(1, 2, 42, 5, shade(w, 0.05)); R(1, 2, 42, 1, shade(w, 0.5)); for (const x of [6, 23]) { R(x, 11, 15, 42, shade(w, -0.22)); R(x, 11, 15, 1, shade(w, -0.5)); R(x + 14, 11, 1, 42, shade(w, 0.3)); R(x + 3, 15, 9, 15, shade(w, -0.36)); R(x + 3, 34, 9, 15, shade(w, -0.36)); } R(21, 10, 2, 44, '#180c14'); R(18, 31, 2, 4, '#f8d070'); R(24, 31, 2, 4, '#f8d070'); }),
    armoire_vide: w => P(44, 62, (g, R) => { plank(g, 3, 5, 38, 54, w, 2, true); R(1, 2, 42, 5, shade(w, 0.05)); R(1, 2, 42, 1, shade(w, 0.5)); R(8, 10, 28, 45, '#241420'); R(8, 34, 28, 2, shade(w, -0.2)); for (const x of [2, 36]) { plank(g, x, 10, 6, 46, shade(w, -0.1), x, true); } }),
    cheminee: () => hearth('#988c94', 'cheminee'), four: () => hearth('#b86c48', 'four'), foyer: () => hearth('#74707c', 'foyer'),
    chaise_d: w => chair('d', w), chaise_g: w => chair('g', w), chaise_h: w => chair('h', w), chaise_b: w => chair('b', w),
    fauteuil: w => P(32, 36, (g, R) => { const c = '#a04858'; ell(g, 16, 10, 11, 8, shade(c, -0.1)); R(5, 10, 22, 16, shade(c, -0.1)); ell(g, 15, 9, 9, 6, shade(c, 0.12)); for (const [x, y] of [[11, 9], [16, 7], [21, 9], [16, 13]]) R(x, y, 1, 1, shade(c, -0.5)); R(8, 17, 16, 9, shade(c, 0.24)); R(8, 17, 16, 2, shade(c, 0.45)); for (const x of [3, 23]) { ell(g, x + 3, 18, 3.4, 3, shade(c, 0.1)); R(x, 18, 6, 12, c); R(x, 18, 2, 12, shade(c, 0.2)); } R(6, 27, 20, 4, shade(c, -0.3)); for (const x of [4, 25]) R(x, 31, 3, 3, w); }),
    malle: w => P(34, 28, (g, R) => { plank(g, 3, 12, 28, 13, w, 3); ell(g, 17, 10, 14, 7, shade(w, 0.1)); plank(g, 3, 8, 28, 5, shade(w, 0.12), 6); for (const x of [7, 24]) { R(x, 4, 3, 21, '#5c5874'); R(x, 4, 1, 21, '#a09cb8'); } R(3, 13, 28, 1, '#281018'); R(15, 12, 4, 5, '#f8d070'); R(16, 14, 2, 2, '#7c4c20'); }),
    valise: () => P(30, 22, (g, R) => { R(3, 6, 24, 13, '#a85c38'); R(3, 6, 24, 2, '#dc9860'); R(3, 17, 24, 2, '#70382c'); R(11, 2, 8, 2, '#5c3028'); R(11, 3, 2, 4, '#5c3028'); R(17, 3, 2, 4, '#5c3028'); for (const x of [7, 21]) { R(x, 6, 2, 13, '#6c3428'); R(x, 11, 2, 2, '#f8d070'); } }),
    mannequin: () => P(28, 54, (g, R) => { R(13, 34, 2, 15, '#8c5c38'); ell(g, 14, 50, 8, 2, '#6c4030'); ell(g, 14, 16, 9.4, 8, '#304c94'); for (let y = 14; y < 38; y++) { const k = y < 24 ? 9 - (y - 14) * 0.26 : 6.4 + (y - 24) * 0.3; R(Math.round(14 - k), y, Math.round(k * 2), 1, '#3c5cac'); R(Math.round(14 - k), y, 2, 1, '#6c90dc'); R(Math.round(14 + k) - 3, y, 3, 1, '#28407c'); } R(13, 12, 2, 26, '#28407c'); for (let y = 16; y < 35; y += 5) { R(10, y, 2, 2, '#f8d868'); R(16, y, 2, 2, '#f8d868'); } ell(g, 14, 8, 3.4, 5, '#dcb890'); R(10, 11, 8, 2, '#f0f0f8'); for (const x of [3, 20]) { R(x, 13, 6, 3, '#f8d868'); R(x, 16, 6, 1, '#b07c28'); } }),
    meule: w => P(52, 80, (g, R) => { plank(g, 21, 0, 10, 58, shade(w, -0.1), 2, true); for (const y of [12, 40]) { R(20, y, 12, 3, '#585470'); R(20, y, 12, 1, '#a09cb8'); } ell(g, 26, 68, 23, 9, '#6c6874'); ell(g, 26, 63, 23, 9.4, '#a8a0a8'); ell(g, 25, 62, 20, 7.4, '#c8c0c4'); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; for (let t = 7; t < 19; t++) R(Math.round(26 + Math.cos(a) * t), Math.round(62 + Math.sin(a) * t * 0.38), 1, 1, '#948c98'); } ell(g, 26, 60, 7, 3, '#5c4c50'); plank(g, 22, 44, 8, 16, shade(w, -0.1), 2, true); ell(g, 41, 70, 5, 2, '#f8f0dc'); }, 76),
    escalier: w => P(46, 66, (g, R) => { R(3, 4, 40, 60, '#1c0e18'); for (let i = 0; i < 8; i++) { const y = 57 - i * 7, x = 5 + i, k = 36 - i * 2; plank(g, x, y, k, 3, shade(w, 0.24 - i * 0.07), i); R(x, y + 3, k, 4, shade(w, -0.34 - i * 0.05)); } for (const x of [2, 40]) { plank(g, x, 4, 4, 60, w, x, true); ell(g, x + 2, 5, 3, 3, shade(w, 0.25)); } }),
    bassine: () => P(28, 24, (g, R) => { ell(g, 14, 16, 11, 6, '#6c7090'); R(3, 10, 22, 7, '#9098b4'); R(3, 10, 3, 7, '#c8d0e4'); ell(g, 14, 10, 11.4, 4.4, '#c8d0e4'); ell(g, 14, 10.4, 9.4, 3.2, '#3c64c0'); ell(g, 12, 10, 5, 1.2, '#7ca0ec'); R(18, 5, 6, 3, '#f8e078'); R(4, 7, 5, 2, '#f4ecdc'); }),
    paillasse: () => bed(36, 50, ['#7c8060', '#a8a880', '#c8b888'], '#b89050'),
    pelote: () => P(24, 20, g => { ell(g, 12, 13, 9.4, 5, '#a87040'); ell(g, 12, 11, 8.6, 3.6, '#5c3828'); for (const [x, y, c] of [[8, 8, '#e85c78'], [15, 8, '#5890d8'], [12, 6, '#f0c850']]) { ell(g, x, y, 4, 3.6, shade(c, -0.2)); ell(g, x - 0.8, y - 0.8, 2.6, 2.2, shade(c, 0.2)); } }),
    bottes: () => P(34, 22, (g, R) => { for (let i = 0; i < 3; i++) { const x = 3 + i * 10, c = ['#7c4c30', '#5c4038', '#94602c'][i]; for (const o of [0, 4]) { R(x + o, 5 + (o >> 2), 3, 12, c); R(x + o, 5 + (o >> 2), 1, 12, shade(c, 0.4)); R(x + o, 15 + (o >> 2), 5, 3, shade(c, -0.2)); } } }),
    bleu: () => P(20, 20, (g, R) => { R(4, 7, 12, 10, '#9098b0'); R(4, 7, 3, 10, '#d0d8e8'); ell(g, 10, 7, 6, 2.4, '#3c7cd8'); ell(g, 9, 6.6, 3, 1, '#90c0fc'); R(6, 9, 2, 6, '#3c7cd8'); R(13, 2, 2, 7, '#b88048'); }),
    manteau: () => P(50, 26, (g, R) => { ell(g, 27, 14, 20, 8, '#34508c'); ell(g, 25, 12, 17, 6, '#4c70b8'); for (const [x, y] of [[20, 10], [27, 11], [34, 13]]) { R(x, y, 2, 2, '#f8d868'); } R(14, 15, 22, 1, '#28407c'); R(43, 17, 5, 5, '#6c4430'); R(40, 19, 4, 4, '#54342c'); }),
    // ---- Accroché aux murs : x au centre, y en haut
    lanterne: () => P(16, 26, (g, R) => { R(7, 2, 2, 5, '#484458'); R(5, 2, 6, 1, '#807c98'); R(4, 7, 8, 2, '#5c5874'); R(4, 7, 8, 1, '#a8a4bc'); R(5, 5, 6, 2, '#484458'); R(4, 9, 8, 9, '#e0a848'); R(5, 10, 6, 7, '#fce8a0'); R(4, 9, 1, 9, '#484458'); R(11, 9, 1, 9, '#484458'); R(8, 9, 1, 2, '#484458'); R(3, 18, 10, 2, '#5c5874'); R(3, 18, 10, 1, '#a8a4bc'); R(6, 20, 4, 1, '#484458'); }),
    crochet: () => P(14, 18, (g, R) => { R(3, 2, 8, 5, '#c89058'); R(3, 2, 8, 1, '#f4d0a0'); R(6, 6, 2, 5, '#706c88'); R(7, 11, 3, 1, '#706c88'); R(9, 9, 1, 2, '#a8a4bc'); }),
    herbes: () => P(38, 26, (g, R) => { R(2, 3, 34, 2, '#8c5c34'); for (let i = 0; i < 4; i++) { const x = 6 + i * 8.6, c = ['#6ca050', '#a08cc8', '#88a870', '#d0a850'][i]; R(Math.round(x), 4, 1, 4, '#e0c890'); for (let k = 0; k < 16; k++) { const a = (hash(k, i) - 0.5) * 6, y = 9 + hash(k, i + 4) * 13; R(Math.round(x + a * (0.4 + (y - 9) / 14)), Math.round(y), 2, 2, shade(c, (hash(k, i + 8) - 0.5) * 0.7)); } R(Math.round(x - 1), 9, 3, 2, '#c04c50'); } }),
    dessin: () => P(24, 20, (g, R) => { R(3, 3, 18, 14, '#fcf4e0'); R(15, 3, 1, 14, '#d0c0a8'); R(16, 3, 5, 14, '#ece0c8'); for (const [x, h, c] of [[5, 5, '#d05c80'], [9, 3, '#e8a040'], [17, 9, '#4c5c80']]) { R(x, 15 - h, 2, h, c); R(x, 13 - h, 2, 2, '#e8b890'); } R(12, 5, 2, 2, '#f8d040'); R(19, 7, 1, 3, '#7c5030'); R(18, 6, 3, 1, '#706c88'); }),
    portrait: () => frame(26, 26, (g, R) => { R(4, 4, 18, 18, '#5c7c6c'); ell(g, 13, 20, 7, 5, '#c05870'); ell(g, 13, 11, 6, 6, '#8c4c2c'); ell(g, 13, 12, 4, 4.6, '#f0c49c'); R(11, 11, 1, 1, '#301820'); R(15, 11, 1, 1, '#301820'); R(11, 14, 4, 1, '#c03c48'); R(12, 15, 2, 1, '#ffffff'); }),
    bailli: () => frame(28, 30, (g, R) => { R(4, 4, 20, 22, '#3c2c40'); ell(g, 14, 25, 9, 6, '#28203c'); R(12, 19, 4, 5, '#f0ecf4'); ell(g, 14, 12, 5, 6, '#e0b090'); R(9, 8, 2, 7, '#b8b4c4'); R(17, 8, 2, 7, '#b8b4c4'); R(10, 6, 8, 1, '#b8b4c4'); R(11, 11, 2, 1, '#ffffff'); R(15, 11, 2, 1, '#ffffff'); R(12, 11, 1, 1, '#180c18'); R(16, 11, 1, 1, '#180c18'); R(11, 9, 3, 1, '#8c8898'); R(15, 9, 3, 1, '#8c8898'); R(12, 16, 4, 1, '#884438'); }),
    cadre_dos: () => frame(28, 30, (g, R) => { plank(g, 4, 4, 20, 22, '#b08c60', 3, true); R(6, 13, 16, 7, '#f4ecd8'); R(8, 15, 11, 1, '#5c4c60'); R(8, 17, 8, 1, '#5c4c60'); }),
    crochets: () => P(48, 26, (g, R) => { plank(g, 3, 3, 42, 5, '#c89058', 2); for (const x of [9, 23, 37]) { R(x, 8, 2, 4, '#706c88'); R(x + 1, 12, 2, 1, '#706c88'); } R(5, 11, 9, 12, '#5c9060'); R(5, 11, 3, 12, '#8cc088'); R(20, 11, 7, 8, '#f0b840'); R(20, 11, 2, 8, '#fce090'); }),
    crochets_plein: () => P(48, 26, (g, R) => { plank(g, 3, 3, 42, 5, '#c89058', 2); for (const x of [9, 23, 37]) { R(x, 8, 2, 4, '#706c88'); } R(5, 11, 9, 12, '#5c9060'); R(5, 11, 3, 12, '#8cc088'); R(20, 11, 7, 8, '#f0b840'); R(20, 11, 2, 8, '#fce090'); ell(g, 38, 14, 4.6, 4, '#3c5080'); ell(g, 37, 13, 3, 2.4, '#6484b8'); R(33, 17, 10, 2, '#28345c'); }),
    moules: () => P(46, 28, (g, R) => { for (const y of [2, 14]) R(2, y, 42, 1, '#5c4030'); for (let i = 0; i < 11; i++) { const low = i > 5, k = 1.7 + i * 0.16, x = low ? 7 + (i - 6) * 8 : 6 + i * 6.8, y = (low ? 18 : 6) + k; R(Math.round(x), low ? 15 : 3, 1, 4, '#807c94'); ell(g, x, y, k + 1, k + 1.2, '#50546c'); ell(g, x - 0.4, y - 0.5, k * 0.9, k, '#a8acc8'); ell(g, x - 0.8, y - 1, k * 0.4, k * 0.4, '#e8ecfc'); } }),
    marques: () => P(16, 34, (g, R) => { plank(g, 3, 2, 10, 30, '#e8c088', 2, true); for (let i = 0; i < 6; i++) { const y = 28 - i * 4; R(4, y, 5 - (i & 1), 1, '#5c3c38'); R(10, y, 2, 1, '#8c5c50'); } }),
    volet: () => P(34, 32, (g, R) => { for (let i = 0; i < 3; i++) plank(g, 3 + i * 9, 3, 9, 26, ['#a07048', '#a07048', '#a07048'][i], i, true); plank(g, 3, 12, 28, 6, '#e8c088', 7); plank(g, 3, 22, 28, 4, '#c89c68', 9); for (const x of [5, 27]) for (const y of [14, 23]) R(x, y, 1, 1, '#484458'); }),
    porte: w => P(36, 46, (g, R) => { ell(g, 18, 16, 15, 14, shade(w, -0.4)); R(3, 16, 30, 28, shade(w, -0.4)); ell(g, 18, 17, 12.4, 12, '#2c9468'); for (let y = 16; y < 44; y++) for (let x = 6; x < 30; x++) R(x, y, 1, 1, x % 6 === 0 ? '#1c6048' : x % 6 === 1 ? '#5cc894' : '#2c9468'); for (const y of [18, 34]) { R(6, y, 18, 2, '#dcd8e8'); R(6, y + 1, 18, 1, '#8c88a4'); } ell(g, 26, 29, 1.8, 1.8, '#f8d868'); }),
    trophee: () => P(44, 24, (g, R) => { ell(g, 22, 11, 19, 8.6, '#7c4828'); ell(g, 21, 10, 17, 7, '#b87840'); ell(g, 18, 7, 10, 2, '#e0a868'); R(21, 8, 2, 2, '#c8ccdc'); R(12, 13, 20, 4, '#f0d070'); R(14, 15, 16, 1, '#8c5c28'); }),
    cannes: () => P(40, 48, (g, R) => { for (let k = 0; k < 3; k++) for (let i = 0; i < 40; i++) { R(6 + k * 10 + Math.round(i * 0.16), 44 - i, i > 30 ? 1 : 2, 1, i % 11 < 2 ? '#d84848' : ['#c89048', '#a87840', '#d8a860'][k]); } for (const x of [14, 24, 34]) for (let i = 0; i < 26; i++) R(x + Math.round(Math.sin(i / 8) * 1.4), 6 + i, 1, 1, i === 25 ? '#ffffff' : 'rgba(240,248,255,.55)'); }),
  };
  function frame(w, h, fn) { return P(w, h, (g, R) => { R(2, 2, w - 4, h - 4, '#b07c34'); R(2, 2, w - 4, 1, '#f8dc90'); R(2, 2, 1, h - 4, '#e8bc64'); R(3, h - 3, w - 5, 1, '#704420'); R(w - 3, 3, 1, h - 5, '#704420'); fn(g, R); }); }

  const WINDOW = { w: 30, panes: [[-9, 4, 8, 9], [1, 4, 8, 9], [-9, 15, 8, 9], [1, 15, 8, 9]] };
  // La croisée et ses rideaux ; la couleur des carreaux est posée par le jeu, selon l'heure.
  const windowOf = (t, wood) => P(38, 36, (g, R) => {
    R(6, 2, 26, 28, shade(wood, -0.3)); R(7, 3, 24, 26, shade(wood, 0.16)); R(7, 3, 24, 1, shade(wood, 0.5)); for (const [x, y, w, h] of WINDOW.panes) g.clearRect(19 + x, 2 + y, w, h);
    for (const [x, s] of [[3, 1], [30, -1]]) for (let y = 0; y < 24; y++) { const k = Math.round(5 - Math.sin(y / 24 * Math.PI) * 1.6); R(s > 0 ? x : x + 5 - k, 3 + y, k, 1, y % 24 > 21 ? '#fff4e0' : '#e8c8b0'); R(s > 0 ? x + 2 : x + 2, 3 + y, 1, 1, '#c89888'); }
    R(4, 1, 30, 2, shade(wood, -0.45)); plank(g, 4, 29, 30, 4, wood, 3);
    if (t.lamp) { R(16, 25, 7, 4, '#b88838'); R(17, 18, 5, 7, t.lamp === 2 ? '#8c88a0' : '#fff0a8'); R(18, 18, 1, 6, '#ffffff'); R(18, 15, 3, 3, '#b88838'); }
    if (t.flowers) for (const [x, c] of [[9, '#f86888'], [13, '#ffe060'], [25, '#ffffff'], [28, '#b890ff']]) { R(x, 25, 1, 4, '#3c9050'); ell(g, x + 0.5, 24, 2, 2, c); }
  });

  const cache = {}, furn = {};
  function furniture(id, t, kind) {
    const wood = ROOMS[id].wood, key = id + kind + (t.x | 0);
    if (furn[key]) return furn[key];
    const prop = { tonneau: 'barrel', caisse: 'crate', pot: 'pot', enclume: 'anvil', planches: 'planches' }[kind], big = kind === 'lit', lit = big || kind === 'petit_lit';
    const s = prop ? { ...root.Art.props[prop], img: root.Art.props[prop].frames[0] } : lit ? bed(big ? 40 : 34, big ? 62 : 52, t.c, wood) : kind === 'fenetre' ? windowOf(t, wood) : kind === 'plante' ? plant() : FURN[kind](wood);
    if (!t.top) return (furn[key] = s);
    const [c, g] = mk(s.img.width, s.img.height + 14); g.drawImage(s.img, 0, 14); // la vaisselle dépasse un peu du plateau
    for (const [k, x, y] of [...t.top].sort((a, b) => a[2] - b[2])) { const o = item(k); g.drawImage(o.img, Math.round(s.ax + x - o.ax), Math.round(s.ay + 14 + y - o.ay)); }
    return (furn[key] = { ...s, img: c, ay: s.ay + 14 });
  }
  const plant = () => P(30, 40, (g, R) => { for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (hash(i, 31) - 0.5) * 2.7, l = 7 + hash(i, 32) * 11, c = shade('#3c9048', (hash(i, 33) - 0.5) * 0.8); for (let t = 2; t < l; t++) { const x = 15 + Math.cos(a) * t, y = 25 + Math.sin(a) * t + t * t * 0.025; R(Math.round(x), Math.round(y), t > l * 0.35 && t < l * 0.85 ? 2 : 1, 1, t > l * 0.6 ? shade(c, 0.24) : c); } } for (const [x, y] of [[9, 12], [20, 9], [22, 17]]) { ell(g, x, y, 2, 2, '#f08040'); R(x, y, 1, 1, '#ffe080'); } ell(g, 15, 33, 6, 4, '#a85438'); R(8, 25, 14, 4, '#d0784c'); R(8, 25, 14, 1, '#f8b888'); R(9, 29, 12, 4, '#b86040'); R(9, 29, 3, 5, '#e09060'); });

  Object.assign(root.Art, { roomShell: id => cache[id] || (cache[id] = shell(id)), furniture, small: item, WINDOW });
})(this);
