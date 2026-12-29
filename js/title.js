// Écran-titre : un tableau peint au crépuscule. Le Tilleul, le village, la brume qui attend.
(function (root) {
  'use strict';
  const { mk, rgb, ell, shade, text, textWidth, houses, blade, fog } = root.Art, { noise, hash } = root.World;
  const VW = 384, VH = 216, HORIZON = 138, SHORE = 178, TREE_X = 282, MILL = [70, 160];

  // Lettres dorées : dégradé vertical, reflet clair, contour épais.
  function logo(words, scale) {
    const w = textWidth(words), [src, s] = mk(w + 2, 14), [c, g] = mk((w + 6) * scale, 17 * scale);
    text(s, words, 1, 4, '#ffffff', null);
    const tint = fill => { const [m, k] = mk(w + 2, 14); k.drawImage(src, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = fill; k.fillRect(0, 0, w + 2, 14); return m; };
    const put = (img, x, y) => g.drawImage(img, scale * 2 + x, scale + y, img.width * scale, img.height * scale), gold = s.createLinearGradient(0, 2, 0, 12);
    gold.addColorStop(0, '#fffce0'); gold.addColorStop(0.45, '#ffe068'); gold.addColorStop(0.55, '#f8a030'); gold.addColorStop(1, '#d84c40');
    const ring = (img, n, dy) => { for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (x * x + y * y <= n * n + 1) put(img, x, y + dy); };
    ring(tint('#1c0c44'), 4, 2); ring(tint('#7c2c78'), 2, 0); put(tint('#fff8d0'), 0, -1); put(tint(gold), 0, 0);
    return c;
  }

  // Le nom du jeu, lettre par lettre : empattements, pleins et déliés, une feuille de tilleul en guise de point.
  const poly = (g, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const LETTERS = {
    L: [32, g => poly(g, -1, 0, 16, 0, 16, 2, 12, 4, 12, 33, 21, 33, 26, 25, 29, 25, 27, 38, -1, 38, -1, 36, 3, 34, 3, 4, -1, 2)],
    T: [41, g => poly(g, 0, 0, 36, 0, 37, 11, 34, 11, 31, 5, 23, 5, 23, 34, 28, 36, 28, 38, 8, 38, 8, 36, 13, 34, 13, 5, 5, 5, 2, 11, -1, 11)],
    i: [15, g => poly(g, -1, 15, 10, 13, 10, 34, 13, 36, 13, 38, -2, 38, -2, 36, 2, 34, 2, 18, -1, 17)],
    l: [15, g => poly(g, -1, 0, 10, -3, 10, 34, 13, 36, 13, 38, -2, 38, -2, 36, 2, 34, 2, 3, -1, 2)],
    u: [30, g => { g.beginPath(); g.moveTo(-2, 15); g.lineTo(9, 13); g.lineTo(9, 28); g.quadraticCurveTo(9, 33.5, 13, 33.5); g.quadraticCurveTo(16, 33, 18, 30); g.lineTo(18, 18); g.lineTo(15, 17); g.lineTo(15, 15); g.lineTo(26, 13); g.lineTo(26, 34); g.lineTo(29, 36); g.lineTo(29, 38); g.lineTo(18, 38); g.lineTo(18, 35); g.quadraticCurveTo(13, 39.5, 8, 39); g.quadraticCurveTo(1, 38, 1, 30); g.lineTo(1, 18); g.lineTo(-2, 17); g.fill(); }],
    e: [25, g => { g.beginPath(); g.ellipse(11, 25.7, 11.5, 13, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(12, 25, 5, 9.5, 0, 0, 7); g.fill(); poly(g, 12, 27, 25, 27, 25, 32, 18, 32, 14, 32); g.globalCompositeOperation = 'source-over'; poly(g, 4, 24, 20, 24, 22.5, 27.5, 4, 27.5); }],
  };
  function nameplate() {
    const W = 234, H = 68, [m, k] = mk(W, H), put = (word, x) => { for (const ch of word) { const [adv, draw] = LETTERS[ch]; k.save(); k.translate(x, 10); draw(k); k.restore(); if (ch === 'i') DOT.push(Math.round(x + 5)); x += adv; } return x; }, DOT = [];
    k.fillStyle = '#fff'; put('Tilleul', put('Le', 8) + 7);
    k.strokeStyle = '#fff'; k.lineWidth = 2.6; k.beginPath(); k.moveTo(8, 53); k.bezierCurveTo(50, 61, 120, 51, 172, 57); k.quadraticCurveTo(202, 60, 222, 53); k.stroke(); k.lineWidth = 1.6; for (const [x, y, u, v] of [[196, 58, 210, 64], [120, 55, 132, 61]]) { k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(u - 4, y, u, v); k.stroke(); }
    const src = k.getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && src[(y * W + x) * 4 + 3] > 127, [dx] = DOT, dy = 15;
    const leaf = (x, y) => { const u = (x - dx) / 6, v = (y - dy) / 6; return Math.abs(u) < 1 && v > -1 && v < 1.1 && u * u * (1.1 + v * 1.6) + v * v * 0.8 < 0.82 - Math.max(0, 0.35 - Math.abs(u)) * (v < -0.6 ? 1.2 : 0); };
    const [c, g] = mk(W + 8, H + 10), dot = (x, y, col) => { g.fillStyle = col; g.fillRect(x + 4, y + 4, 1, 1); }, GOLD = ['#fffbe0', '#fff0a0', '#ffdc58', '#ffc040', '#f89838', '#e06c3c', '#c04854', '#a03868'], any = (x, y) => on(x, y) || leaf(x, y);
    const near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1 && any(x + i, y + j)) return true; return false; };
    for (let y = -3; y < H + 5; y++) for (let x = -3; x < W + 3; x++) if (near(x, y - 2, 2)) dot(x, y, '#1c0c44');
    for (let y = -3; y < H + 5; y++) for (let x = -3; x < W + 3; x++) if (near(x, y, 2)) dot(x, y, near(x, y, 1) ? '#6c2070' : '#2c1058');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (leaf(x, y)) dot(x, y, !leaf(x - 1, y) || !leaf(x, y - 1) ? '#f0ffb0' : x === dx || !leaf(x + 1, y) ? '#3c8c50' : '#90d860');
      else if (on(x, y)) { if (y >= 50) { dot(x, y, !on(x, y - 1) ? '#ffe098' : !on(x, y + 1) ? '#8c3c40' : '#d08848'); continue; } const v = Math.max(0, Math.min(6.99, (y - 9) / 40 * 7)), d = (x + y) % 2 ? 0.25 : -0.25; dot(x, y, !on(x, y - 1) || !on(x - 1, y) ? '#ffffff' : !on(x + 1, y) || !on(x, y + 1) ? '#8c2c60' : GOLD[Math.max(0, Math.min(7, Math.round(v + d)))]); }
    }
    return c;
  }
  // Contre-jour : le dessin s'assombrit vers le violet, et ses bords tournés vers le soleil (sx, sy) s'allument.
  // `deep` : sur combien de pixels la lumière traverse le bord (le feuillage la laisse passer, la pierre non).
  function backlit(src, w, h, sx, sy, deep = 0) {
    const [m, q] = mk(w, h); q.imageSmoothingEnabled = w !== src.width; q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, w, h);
    const im = q.getImageData(0, 0, w, h), d = im.data, solid = new Uint8Array(w * h), far = new Uint8Array(w * h).fill(99); let edge = [];
    for (let i = 0; i < solid.length; i++) { solid[i] = d[i * 4 + 3] > 110 ? 1 : 0; d[i * 4 + 3] = solid[i] * 255; if (!solid[i]) { far[i] = 0; edge.push(i); } }
    for (let k = 1; k <= deep; k++) { const next = []; for (const i of edge) { const x = i % w; for (const j of [x && i - 1, x < w - 1 && i + 1, i - w, i + w]) if (j > 0 && j < far.length && far[j] === 99) { far[j] = k; next.push(j); } } edge = next; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!solid[i]) continue;
      const dx = sx - x, dy = sy - y, n = Math.hypot(dx, dy) || 1, near = Math.exp(-n / 95), X = Math.round(x + dx / n * 1.5), Y = Math.round(y + dy / n * 1.5), open = X >= 0 && Y >= 0 && X < w && Y < h && !solid[Y * w + X];
      const L = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.55 + d[i * 4 + 2] * 0.15) / 255, through = far[i] <= deep ? (1 - far[i] / (deep + 1)) * (0.25 + near) * (0.35 + L * 1.5) : 0, k = Math.min(0.9, open ? 0.5 + near * 0.6 : through);
      (d[i * 4 + 1] > d[i * 4] ? LEAFY : STONE).forEach(([mul, add, sun], c) => { const v = ((d[i * 4 + c] - 128) * 1.12 + 122) * mul + add, to = c === 1 ? sun - 60 * (1 - near) : sun; d[i * 4 + c] = Math.max(0, Math.min(255, Math.round((v + (to - v) * k) / 6) * 6)); });
    }
    q.putImageData(im, 0, 0); return m;
  }

  const D8 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const STONE = [[0.6, 26, 255], [0.47, 12, 206], [0.68, 50, 120]], LEAFY = [[0.36, 14, 255], [0.66, 14, 200], [0.62, 52, 96]]; // [part gardée, ajout, ton au soleil] en rouge, vert, bleu
  const TOP = 200; // le ciel au-dessus du tableau, pour que la caméra en descende
  function paint(kind) {
    const [c, g] = mk(VW, VH + TOP), img = g.createImageData(VW, VH + TOP), d = img.data;
    const SKY = ['#1a1458', '#2c1c70', '#4c2888', '#7c3494', '#b44894', '#e8688c', '#fc9080', '#ffbc80', '#ffe0a0'].map(rgb), WATER = ['#fcb488', '#e87c90', '#a85098', '#643890', '#38287c', '#201c60'].map(rgb);
    const NIGHT = ['#0a0830', '#100c3c', '#150f48', '#1a1458'].map(rgb);
    for (let y = -TOP; y < VH; y++) for (let x = 0; x < VW; x++) {
      const th = D8[(y & 3) * 4 + (x & 3)] / 16, sun = Math.hypot(x - TREE_X, (y - 116) * 1.1), band = (arr, v) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(v + (v % 1 > 0.7 ? (v % 1 - 0.7) / 0.3 > th ? 1 : 0 : 0))))]; let col;
      if (y < SHORE) {
        let v = y / HORIZON * 7.4 + Math.max(0, 1 - sun / 150) * 1.6;
        const n = noise(x / 60 + 3, y / 7 + 9) * 0.65 + noise(x / 22, y / 4) * 0.35; if (y > 26 && y < 118 && n > 0.6) v += n > 0.68 ? 1.3 : 0.7; // nuages filés
        if (y < 0) { const w = noise(x / 46 + 7, y / 9 + 30) * 0.7 + noise(x / 17, y / 5) * 0.3; col = band(NIGHT, 3.9 + y / TOP * 3.9 + (w > 0.62 ? 0.8 : 0)); } else
        col = sun < 47 ? (sun < 43 ? [255, 246, 208] : [255, 226, 150]) : band(SKY, v);
      } else { const v = (y - SHORE) / (VH - SHORE) * 6 - Math.max(0, 1 - Math.abs(x - TREE_X + Math.sin(y) * 4) / 60) * 1.5, w = noise(x / 16, y * 0.9); col = band(WATER, Math.max(0, v + (w > 0.66 ? -1 : w < 0.3 ? 0.8 : 0))); }
      const i = ((y + TOP) * VW + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); g.translate(0, TOP);
    // montagnes, en trois plans
    [['#a04c94', 108, 26, 46, '#c8689c'], ['#6c3c8c', 122, 20, 30, '#8c4c98'], ['#442c74', 138, 14, 22, '#5c3888']].forEach(([col, base, amp, s, lit], n) => {
      for (let x = 0; x < VW; x++) { const y = Math.round(base - noise(x / s + n * 31, n) * amp - noise(x / (s / 4), n + 5) * amp * 0.3); g.fillStyle = col; g.fillRect(x, y, 1, SHORE - y); g.fillStyle = lit; if (hash(x, n) > 0.2) g.fillRect(x, y, 1, 1 + (hash(x, n + 7) * 3 | 0)); }
    });
    // rayons du couchant, par-dessus les montagnes : deux intensités franches, tramées à la lisière
    const sky = g.getImageData(0, 0, VW, SHORE + TOP), p = sky.data;
    for (let y = -TOP; y < SHORE; y++) for (let x = 0; x < VW; x++) {
      const far = Math.hypot(x - TREE_X, y - 116), a = Math.atan2(y - 116, x - TREE_X), ray = noise(a * 6 + 40, 3) * 0.75 + noise(a * 17 + 9, 7) * 0.25 - far / 900 + D8[(y & 3) * 4 + (x & 3)] / 420, glow = Math.floor(Math.max(0, 1 - far / 125) * 6 + D8[(y & 3) * 4 + (x & 3)] / 16) / 6;
      const k = Math.min(0.85, glow * 0.8 + (far < 40 || ray < 0.4 ? 0 : ray > 0.52 ? 0.3 : 0.15) * Math.max(0, 1 - far / 300)), i = ((y + TOP) * VW + x) * 4; [255, 196, 140].forEach((c, n) => { p[i + n] += (c - p[i + n]) * k; });
    }
    g.putImageData(sky, 0, 0);
    // colline et rivage
    const hill = x => Math.round(170 - 20 * Math.exp(-(((x - TREE_X) / 86) ** 2)) - 9 * Math.exp(-(((x - 80) / 60) ** 2)) + (noise(x / 9, 4) - 0.5) * 3);
    for (let x = 0; x < VW; x++) { const y = hill(x); for (let j = y; j < SHORE + 2; j++) { const near = Math.abs(x - TREE_X) < 100, q = j - y; g.fillStyle = q < 1 ? (near ? '#e8a060' : '#8c6c80') : q < 3 ? '#3c6c58' : q < 9 ? '#24506c' : '#182c5c'; g.fillRect(x, j, 1, 1); } if (hash(x, 21) > 0.55) { g.fillStyle = '#3c6c58'; g.fillRect(x, y - 1 - (hash(x, 5) * 3 | 0), 1, 3); } }
    const lights = [];
    for (const [id, x, s] of [['auberge', 128, 0.44], ['tour', 22, 0.52], ['boulangerie', 176, 0.4], ['moulin', MILL[0], 0.56], ['forge', 102, 0.34]]) {
      const h = houses[id], w = Math.round(h.img.width * s), hh = Math.round(h.img.height * s), y = (id === 'moulin' ? MILL[1] : hill(x) + 3) + 2;
      g.drawImage(backlit(h.img, w, hh, TREE_X - x + w / 2, 116 - y + hh), Math.round(x - w / 2), y - hh);
      for (const [lx, ly] of h.lights) lights.push([Math.round(x + lx * s), Math.round(y + ly * s - 3 * s)]);
    }
    g.drawImage(backlit(root.Art.greatTree(kind), 212, 192, 106, 116 + 28, 11), TREE_X - 106, 156 - 184);
    // reflet du soleil dans le lac
    for (let y = SHORE + 3; y < VH; y += 2) { const w = 8 + hash(y, 2) * 34; g.fillStyle = y % 4 ? '#ffd8a0' : '#fc9c80'; g.fillRect(TREE_X - w / 2 + (hash(y, 3) - 0.5) * 24, y, w, 1); }
    // premier plan : herbes en contre-jour
    for (let x = 0; x < VW; x++) { const h = 15 + noise(x / 26, 8) * 12 * Math.abs(x / VW - 0.45) * 2 + (hash(x, 31) > 0.7 ? hash(x, 32) * 9 : 0); g.fillStyle = '#140c3c'; g.fillRect(x, VH - h, 1, h); if (hash(x, 33) > 0.93) { g.fillRect(x, VH - h - 6, 1, 8); g.fillStyle = ['#f87898', '#ffe068', '#c8a0ff'][x % 3]; g.fillRect(x - 1, VH - h - 7, 3, 2); } }
    return { back: c, lights, hill };
  }

  let scene = null, kind = '', logos = null, veils = null, hero = null, cat = null;
  // `past` : ce que la partie en cours a changé au tableau (bourgeons, bateau, chat, arbre en fleurs).
  // De grands oiseaux blancs, dorés par le couchant : ils passent devant l'arbre pendant que la caméra descend.
  const WING = [['w...........w', '.ww.......ww.', '..wwW...Www..', '...wwWWWww...', '.....wWwyy...', '......d......'], ['.............', 'www.......www', '.wwwwWWWwwww.', '....dWWWwyy..', '.....ddd.....', '.............'], ['.............', '.....www.....', '..wwwWWWwyy..', '.wwwddddwww..', '.ww.......ww.', '.w.........w.']], PLUME = { w: '#fff0e0', W: '#ffd8b8', d: '#b070a0', y: '#ff9858' };
  function birds(g, t) {
    for (let i = 0; i < 7; i++) {
      const lag = (i % 2 ? 1 : -1) * Math.ceil(i / 2), u = (t - 1.2 - Math.abs(lag) * 0.42) / 6.2; if (u < 0 || u > 1) continue;
      const x = -30 + u * 450, y = 150 - u * 120 - Math.sin(u * 3.1) * 24 + lag * 11, beat = (t * 1.5 + i * 0.3) % 2, pose = beat > 1.2 ? 1 : [0, 1, 2, 1][Math.floor(beat / 1.2 * 8) % 4];
      WING[pose].forEach((row, j) => [...row].forEach((ch, k) => { if (PLUME[ch]) { g.fillStyle = PLUME[ch]; g.fillRect(Math.round(x) + k - 6, Math.round(y) + j - 3, 1, 1); } }));
    }
  }
  root.Art.birds = birds;
  root.Art.drawTitle = (g, clock, past, film = { t: 99, pan: 0, logo: 1 }) => {
    if (!scene || kind !== (past.bloom ? 'gold' : 'old')) scene = paint(kind = past.bloom ? 'gold' : 'old');
    if (!logos) { logos = [nameplate(), logo('des trois jours', 2)]; hero = [8, 9].map(i => root.Art.character('hero').up[i]).map(f => backlit(f, f.width, f.height, 70, -30)); cat = root.Art.cat.assis.right.map(f => backlit(f, f.width, f.height, 60, -30)); }
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    if (!root.Peintures.title(g, film.pan, past.bloom)) {
    g.save(); g.translate(0, Math.round(film.pan * TOP)); g.drawImage(scene.back, 0, -TOP);
    for (let i = 0; i < 90; i++) { const x = hash(i, 71) * VW, y = -hash(i, 72) * TOP; if (Math.sin(clock * (0.8 + hash(i, 73) * 2) + i) > -0.5) R(x, y, 1, 1, i % 4 ? '#b0a8f0' : '#ffffff'); if (i < 7) { R(x - 1, y, 3, 1, '#d8d0ff'); R(x, y - 1, 1, 3, '#d8d0ff'); } }
    for (let i = 0; i < 46; i++) { const x = hash(i, 1) * 186, y = hash(i, 2) * 66; if (Math.sin(clock * (1 + hash(i, 3) * 2) + i) > -0.4) R(x, y, 1, 1, i % 5 ? '#c8b8f8' : '#ffffff'); }
    for (let i = 0; i < 4; i++) { g.save(); g.translate(MILL[0], MILL[1] - 45); g.rotate(clock * 0.25 + i * Math.PI / 2); g.scale(0.5, 0.5); g.drawImage(blade, -7, -47); g.restore(); }
    for (const [i, [x, y]] of scene.lights.entries()) if (Math.sin(clock * 0.7 + i * 2.4) > -0.85) { g.globalAlpha = 0.25; ell(g, x, y, 6, 5, '#ffc060'); g.globalAlpha = 1; R(x - 1, y - 1, 3, 3, '#ffe890'); for (let j = 0; j < 4; j++) { g.globalAlpha = 0.5 - j * 0.1; R(x - 2 + Math.sin(clock * 2 + j * 2 + i) * 1.5, SHORE + 3 + j * 3, 4, 1, '#ffd890'); } g.globalAlpha = 1; }
    // les bourgeons, et ce qui en tombe
    for (const [i, [x, y]] of root.Art.BUDS.entries()) {
      const X = TREE_X - 106 + x, Y = y - 28, lit = past.buds ? past.buds[i] : Math.sin(clock * 0.9 - i * 1.05) > 0.2; // sans partie, ils s'éveillent l'un après l'autre
      if (past.bloom) continue;
      if (lit) { g.globalAlpha = 0.3 + Math.sin(clock * 1.6 + i) * 0.1; ell(g, X, Y, 9, 9, '#ffd870'); g.globalAlpha = 1; }
      ell(g, X, Y, 3.5, 4.5, '#20104c'); ell(g, X, Y, 2.5, 3.5, lit ? '#fff4b0' : '#7c7098');
    }
    for (let i = 0; i < 26; i++) { const t = (clock * (0.035 + hash(i, 6) * 0.03) + hash(i, 7)) % 1; R(TREE_X - 80 + hash(i, 8) * 150 + Math.sin(t * 12 + i) * 9 - t * 40, 70 + t * 118, i % 3 ? 1 : 2, 1, i % 2 ? '#ffe890' : '#ffc0a0'); }
    // un vol d'oiseaux
    for (let i = 0; i < 9; i++) { const x = (clock * 13 + 60 - Math.abs(i - 4) * 9) % (VW + 120) - 60, y = 100 + (i - 4) * 2.5 + Math.sin(clock * 0.5) * 5, f = Math.sin(clock * 7 + i) > 0 ? -1 : 1; R(x, y, 2, 1, '#fff0e8'); R(x - 2, y + f, 2, 1, '#fff0e8'); R(x + 2, y + f, 2, 1, '#fff0e8'); }
    // au bord de l'eau, de dos : toi, et le chat s'il t'a adopté
    const HX = 226, HY = 179; g.globalAlpha = 0.45; ell(g, HX, HY - 1, 9, 2.5, '#140c3c'); g.globalAlpha = 1;
    for (let i = 0; i < 9; i++) R(HX - 5 - i, HY - 14 + Math.sin(clock * 5 - i * 0.7) * 1.5, 1, 2, i % 3 ? '#e83c50' : '#fc7078'); // l'écharpe
    g.drawImage(hero[(clock * 0.7) % 1 < 0.5 ? 0 : 1], HX - root.Art.CW / 2, HY - root.Art.CH + 2);
    if (past.chat) g.drawImage(cat[Math.floor(clock * 1.1) % 2], HX + 9, HY - cat[0].height + 1);
    if (past.boat) { const x = Math.round(150 + Math.sin(clock * 0.13) * 22), y = 192 + Math.round(Math.sin(clock * 1.6) * 0.8); R(x - 8, y + 1, 17, 1, '#ffd8a0'); g.drawImage(root.Art.boat, x - 6, y - 8); }
    // la brume rampe le long de la rive : nappes fondues en haut et en bas
    if (!veils) veils = [40, 96].map(y => { const [c, v] = mk(256, 46), m = v.createLinearGradient(0, 0, 0, 46); v.drawImage(fog, 0, y, 256, 46, 0, 0, 256, 46); for (const [p, a] of [[0, 0], [0.35, 0.5], [0.6, 1], [0.85, 0.5], [1, 0]]) m.addColorStop(p, `rgba(0,0,0,${a})`); v.globalCompositeOperation = 'destination-in'; v.fillStyle = m; v.fillRect(0, 0, 256, 46); return c; });
    veils.forEach((veil, i) => { g.globalAlpha = 0.62; const o = ((clock * (i ? -4 : 6)) % 256 + 256) % 256; for (let x = o - 256; x < VW; x += 256) g.drawImage(veil, Math.round(x), 148 + i * 8); });
    g.globalAlpha = 1; g.restore(); }
    birds(g, film.t > 20 ? clock % 34 : film.t); if (film.t < 0 || film.t < 1.5 && film.t > 0) { const a = film.t < 0 ? 1 - clock / 1.5 : 0; if (a > 0) { g.globalAlpha = a; R(0, 0, VW, VH, '#080610'); g.globalAlpha = 1; } }
    if (film.logo <= 0) return; // le nom s'écrit d'un trait de lumière
    const W = 238, edge = Math.round(film.logo * (W + 24)); g.save(); g.beginPath(); g.rect(0, 0, edge, 96); g.clip(); g.drawImage(logos[0], 0, 0); g.drawImage(logos[1], 4, 58); g.restore();
    if (film.logo < 1) for (let y = 6; y < 88; y += 2) { const k = hash(y, Math.floor(clock * 30)); g.globalAlpha = 0.9 * (1 - k * 0.6); R(edge - 3 - k * 14, y, 2 + k * 5, 1, k > 0.5 ? '#ffffff' : '#ffe890'); } g.globalAlpha = 1;
  };
})(this);
