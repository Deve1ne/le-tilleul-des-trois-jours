// Décor : végétation, bâtiments, objets, sol, eau. Dessiné une fois au chargement.
(function (root) {
  'use strict';
  const { mk, rgb, ell, shade, outline } = root.Art;
  const World = root.World, { W, H, PLAZA, PIER, DECKS, FALLS, FIELD, hash, noise, rng, pathDist, lakeDist, onPier, cliffBase, CLIFF_H, STAIRS } = World;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mod = (a, n) => ((a % n) + n) % n;
  const dot = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };

  // ---------- Végétation ----------
  // Six tons par feuillage, du bleu nuit au jaune-vert.
  const LEAF = {
    oak: ['#0c2430', '#123c3c', '#1c6440', '#38903c', '#68b840', '#acdc5c'], teal: ['#0c2430', '#103c48', '#186454', '#2c9060', '#54b87c', '#98dc98'],
    apple: ['#14302c', '#24502c', '#447830', '#6ca038', '#98c044', '#d0e070'], fir: ['#0e2c34', '#144a3c', '#12602c', '#229030', '#48c038', '#8cec54'], blue: ['#0e2c38', '#144c4a', '#14643c', '#249448', '#48c058', '#8ce87c'],
    pink: ['#3c2048', '#743868', '#b85888', '#e088a8', '#f8b8c8', '#fff0e8'], old: ['#0e2434', '#164440', '#2c6c48', '#54944c', '#88b858', '#c8dc88'], tired: ['#20243c', '#3c4844', '#64704c', '#8c9450', '#b8b464', '#e0dc94'], dying: ['#281c34', '#4c3840', '#785440', '#a4783c', '#cca050', '#ecd088'], gold: ['#1c3438', '#2c5c38', '#5c8c38', '#a0ac38', '#e0c848', '#fcf0a0'],
  };
  // Feuillage : chaque boule est couverte de touffes jetées au hasard, du haut vers le bas ; chacune a son reflet et son ombre.
  // Les touffes se recouvrent beaucoup : on retient le dernier ton de chaque pixel (`tone`) et on ne le peint qu'une fois.
  function clumps(g, list, pal, seed = 1, tw = 3.6, th = 2.8) {
    const { width: W, height: H } = g.canvas, tone = new Uint8Array(W * H);
    list.forEach(([cx, cy, rx, ry, lift = 0], n) => {
      const r = rng(seed * 131 + n * 17), count = Math.ceil(rx * ry / (tw * th) * 4.4) + 8, tufts = [];
      for (let j = 0; j < 4; j++) ell(g, cx, cy + j * ry * 0.12, rx - 1, (ry - 1) * (1 - j * 0.12), pal[clamp(3 - j + Math.round(lift * 5), 0, 3)]);
      for (let i = 0; i < count; i++) { const a = r() * 6.2832, d = Math.sqrt(r()) * 0.97; tufts.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, r()]); }
      tufts.sort((p, q) => p[1] - q[1]);
      for (const [x0, y0, k] of tufts) {
        const u = (x0 - cx) / rx, v = (y0 - cy) / ry, d = u * u + v * v, w = tw * (0.85 + k * 0.45), h = th * (0.85 + k * 0.4), lean = clamp(u, -1, 1) * 0.95 + (k - 0.5) * 0.5, co = Math.cos(lean), si = Math.sin(lean);
        let L = 0.5 - v * 0.38 - u * 0.15 + (k - 0.5) * 0.2 + lift * 0.8; if (d > 0.6 && v > 0.1) L -= 0.16;
        for (let y = Math.floor(y0 - h); y <= y0 + h; y++) for (let x = Math.floor(x0 - w); x <= x0 + w; x++) {
          const X = x + 0.5 - x0, Y = y + 0.5 - y0, p = (X * co - Y * si) / (w * 0.62), q = (X * si + Y * co) / (h * 1.2), e = p * p + q * q; if (e > 1) continue;
          if (x >= 0 && y >= 0 && x < W && y < H) tone[y * W + x] = 1 + clamp(Math.floor((L - q * 0.12 - p * 0.05 - (e > 0.55 && (q > 0.2 || p > 0.4) ? 0.26 : 0) + (p < 0.2 && q < 0.2 && e < 0.6 ? 0.14 : 0)) * 6), 0, 5);
        }
      }
      for (let i = 0; i < tone.length; i++) if (tone[i]) { dot(g, i % W, i / W | 0, pal[tone[i] - 1]); tone[i] = 0; }
    });
  }
  function trunk(g, cx, top, base, w, col = '#a06840') {
    const pal = [-0.62, -0.4, -0.18, 0, 0.26, 0.5].map(k => shade(col, k));
    for (let y = top; y <= base; y++) {
      const f = Math.max(0, (y - base + w * 0.9) / (w * 0.9)), hw = w / 2 + f * f * w * 0.55;
      for (let x = Math.ceil(cx - hw); x < cx + hw; x++) {
        const u = (x + 0.5 - cx) / hw, bark = noise((x - cx) / (1.6 + w * 0.05) + noise(x / 9, y / 9) * 2 + 40, y / (6 + w * 0.2));
        let L = 0.62 - u * 0.36 - Math.max(0, u - 0.4) * 0.5 + (bark - 0.5) * 0.62;
        if (y < top + 7) L -= 0.34 * (1 - (y - top) / 7);
        dot(g, x, y, pal[clamp(Math.floor(L * 6), 0, 5)]);
      }
    }
    g.fillStyle = pal[1]; for (const [a, b] of [[-0.45, 0.35], [0.2, 0.55]]) g.fillRect(Math.round(cx + w * a), Math.round(base - 1), Math.max(1, Math.round(w * b)), 1);
  }
  const CROWN = [[15, 41, 12, 10, -0.12], [49, 41, 12, 10, -0.16], [32, 46, 15, 10, -0.16], [12, 28, 11, 11], [52, 28, 11, 11, -0.06], [32, 33, 17, 13, -0.02], [21, 17, 13, 12, 0.06], [43, 17, 13, 12], [32, 11, 13, 10, 0.1]];
  // Sapin : un cône d'aiguilles, posées du bas vers le haut ; clair en haut à gauche, bleu nuit au pied, des racines en griffes.
  function fir(g, cx, top, base, hw, pal, seed) {
    const r = rng(seed), H = base - top - 12, wide = v => hw * (0.1 + 0.9 * Math.pow(v, 0.82)) * (0.84 + 0.2 * ((v * 5.2) % 1)) * (v > 0.94 ? 1 - (v - 0.94) * 4 : 1);
    for (const [a, l] of [[1.5, 13], [-1.5, 13], [0.8, 14], [-0.8, 15], [0, 15]]) for (let i = 0; i < l; i++) { const x = Math.round(cx + a * (1.5 + i * 0.75)), y = Math.round(base - 14 + i * (1 - Math.abs(a) * 0.12)), n = i > l - 4 ? 2 : 3; g.fillStyle = '#40241c'; g.fillRect(x - 1, y, n + 2, 2); g.fillStyle = a > 0.5 ? '#8c5830' : '#a86c34'; g.fillRect(x, y, n, 1); if (a < 0.5) { g.fillStyle = '#d89c50'; g.fillRect(x, y, 1, 1); } }
    for (let y = 0; y < H; y++) { const w = wide(y / H) * 0.86; g.fillStyle = pal[y > H * 0.55 ? 0 : 1]; g.fillRect(Math.round(cx - w), top + y, Math.round(w * 2), 1); }
    const needles = []; for (let i = 0; i < hw * H * 0.44; i++) { const v = Math.sqrt(r()) * 1.0, u = r() * 2 - 1; needles.push([v, u, r(), r()]); } needles.sort((a, b) => b[0] - a[0]);
    for (const [v, u, k, j] of needles) {
      const x0 = cx + u * wide(v), y0 = top + v * H, lean = u * 0.95, len = 3.4 + k * 3.6, lit = 1.08 - v * 0.9 - u * 0.3 + (j - 0.5) * 0.66, i = clamp(Math.floor(lit * 6), 0, 5);
      for (let q = 0; q < len; q++) { const x = Math.round(x0 + Math.sin(lean) * q), y = Math.round(y0 + Math.cos(lean) * q); if (y > base - 8 + (k > 0.7 ? 3 : 0)) break; dot(g, x + 1, y + 1, pal[Math.max(0, i - 3)]); dot(g, x, y, pal[q < len * 0.7 ? i : Math.max(0, i - 1)]); if (q < len - 1.4) dot(g, x + 1, y, pal[Math.max(0, i - (q ? 1 : 0))]); }
    }
    dot(g, cx, top - 1, pal[4]); dot(g, cx, top, pal[5]); dot(g, cx, top + 1, pal[5]);
  }
  const firs = [['fir', 4, 21, 74, 51], ['blue', 8, 20, 74, 52], ['fir', 30, 15, 74, 53]].map(([k, top, hw, base, seed]) => { const [c, g] = mk(66, 78); fir(g, 33, top, base, hw, LEAF[k], seed); return { img: c, ax: 33, ay: 72 }; });
  const [apple, cherry] = ['apple', 'pink'].map((kind, v) => {
    const [c, g] = mk(66, 78);
    trunk(g, 33, 46, 74, 11);
    clumps(g, CROWN.map(([x, y, a, b, l]) => [x + 1, y + 1, a, b, l]), LEAF[kind], 5 + v * 2);
    if (kind === 'apple') for (const [x, y] of [[14, 30], [26, 22], [40, 14], [50, 27], [35, 36], [22, 43], [46, 42], [30, 9]]) { ell(g, x + 0.5, y + 0.5, 2.4, 2.4, '#a81c40'); ell(g, x, y, 1.8, 1.8, '#f04840'); dot(g, x - 1, y - 1, '#ffe0c0'); }
    return { img: outline(c), ax: 33, ay: 74 };
  });
  const trees = [firs[0], firs[1], apple, firs[2], cherry]; // 0 sapin vert, 1 sapin bleu, 2 pommier, 3 jeune sapin, 4 cerisier
  // Feuille à feuille : chaque feuille est claire et bordée de nuit, les trous restent presque noirs. `blooms` : couleurs des fleurs.
  const LEAFY = [['#06281c', '#0c4a28', '#1c7830', '#3ca83c', '#70d048', '#b4f070'], ['#0a2a14', '#145420', '#2c8c24', '#58b830', '#8cdc44', '#ccf87c'], ['#142c10', '#2c5818', '#54901c', '#88b82c', '#b8dc48', '#e8f890']];
  function leafy(g, list, pal, seed, blooms) {
    const r = rng(seed), at = (x, y) => list.reduce((best, [cx, cy, rx, ry]) => { const u = (x - cx) / rx, v = (y - cy) / ry, d = u * u + v * v; return d < best[0] ? [d, u, v] : best; }, [9, 0, 0]);
    for (const [cx, cy, rx, ry] of list) { ell(g, cx, cy, rx, ry, pal[0]); ell(g, cx - 0.6, cy - 0.8, rx * 0.9, ry * 0.86, pal[1]); }
    const { width: W, height: H } = g.canvas;
    for (let y = 1; y < H; y += 2.4) for (let x = r() * 4 - 2; x < W; x += 3 + r() * 2) {
      const X = Math.round(x), Y = Math.round(y + (r() - 0.5) * 2), [d, u, v] = at(X + 1, Y + 1); if (d > 0.94) continue;
      const L = 0.66 - v * 0.36 - u * 0.2 + (r() - 0.5) * 0.26 - (d > 0.7 && v > 0 ? 0.16 : 0), i = clamp(Math.round(L * 5), 1, 5), s = u + (r() - 0.5) * 0.7 < 0 ? 0 : 1;
      g.fillStyle = pal[0]; g.fillRect(X - 1, Y + 1, 5, 2); g.fillStyle = pal[Math.max(1, i - 1)]; g.fillRect(X, Y + 1, 3, 1); g.fillRect(X + s, Y + 2, 2, 1); g.fillStyle = pal[i]; g.fillRect(X + (s ? 0 : 1), Y, 2, 1); g.fillRect(X + s, Y + 1, 2, 1);
    }
    if (blooms) for (let i = 0, k = 0, put = []; i < 400 && k < list.reduce((a, l) => a + l[2] * l[3], 0) / 21; i++) { const x = Math.round(r() * W), y = Math.round(r() * H), [d] = at(x, y); if (d > 0.72 || put.some(p => Math.hypot(p[0] - x, p[1] - y) < 5)) continue; put.push([x, y]); const [c, lit, heart] = blooms[k++ % blooms.length]; g.fillStyle = pal[0]; g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = c; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillRect(x + 1, y + 1, 1, 1); dot(g, x - 1, y - 1, lit); dot(g, x, y - 1, lit); dot(g, x, y, heart); }
  }
  const ROSE = [['#f060a8', '#ffb8dc', '#fff0a0']], WHITE = [['#e8ecff', '#ffffff', '#f8c840']], CORAL = [['#f05848', '#ffa890', '#ffe890']];
  const bushes = [WHITE, ROSE, CORAL].map((blooms, v) => { const [c, g] = mk(28, 24); leafy(g, [[7, 14, 6, 6], [21, 14, 6, 6], [14, 16, 10, 6], [14, 9, 9, 7]], LEAFY[v], 20 + v, blooms); return { img: outline(c), ax: 14, ay: 22 }; });

  const BUDS = [[20, 98], [48, 114], [82, 123], [130, 123], [164, 113], [192, 98], [106, 116], [66, 92], [146, 94], [106, 90]];
  // 'old' au premier jour, 'tired' au deuxième, 'dying' au troisième ; 'gold' quand il refleurit.
  const grown = {}, greatTree = kind => grown[kind] ||= growTree(kind); // un quart de seconde à peindre : une seule fois par état
  function growTree(kind) {
    const blooming = kind === 'gold', [c, g] = mk(212, 192), wood = blooming ? '#b87c48' : '#987468';
    // branches maîtresses, puis racines
    for (const [x, y, d, n] of [[96, 112, -1, 44], [118, 112, 1, 44], [100, 104, -0.5, 30], [114, 104, 0.5, 30]]) for (let i = 0; i < n; i++) { const t = 8 - i * 0.12; g.fillStyle = shade(wood, -0.3); g.fillRect(Math.round(x + d * i), Math.round(y - i * 0.62), Math.ceil(t), Math.ceil(t)); g.fillStyle = wood; g.fillRect(Math.round(x + d * i), Math.round(y - i * 0.62), Math.ceil(t * 0.6), 2); }
    for (const [x, d, n, k] of [[90, -1, 34, 0.32], [122, 1, 34, 0.32], [96, -0.6, 22, 0.75], [116, 0.6, 22, 0.75]]) for (let i = 0; i < n; i++) { const t = Math.max(2, 9 - i * 0.24), y = Math.round(172 + i * k); g.fillStyle = shade(wood, -0.35); g.fillRect(Math.round(x + d * i), y, 3, Math.ceil(t)); g.fillStyle = shade(wood, d < 0 ? 0.22 : -0.05); g.fillRect(Math.round(x + d * i), y, 3, Math.ceil(t * 0.5)); }
    trunk(g, 106, 92, 187, 36, wood);
    g.fillStyle = shade(wood, -0.75); ell(g, 104, 146, 6, 9, shade(wood, -0.55)); ell(g, 105, 147, 4, 7, '#201040'); // creux du tronc
    clumps(g, [[98, 184, 9, 4, -0.1], [122, 186, 7, 3, -0.1], [78, 183, 6, 3]], LEAF.oak, 71, 2.2, 1.8);
    const p = LEAF[kind];
    clumps(g, [[36, 98, 27, 19, -0.16], [176, 97, 27, 19, -0.2], [68, 111, 26, 15, -0.2], [146, 113, 26, 14, -0.24], [106, 104, 32, 18, -0.24], [24, 71, 22, 21, -0.04], [190, 68, 20, 21, -0.12], [58, 85, 30, 21, -0.08], [152, 87, 31, 21, -0.12], [104, 77, 33, 23, -0.06],
      [42, 49, 27, 23, 0.02], [172, 45, 26, 23, -0.05], [80, 58, 28, 20, -0.02], [138, 60, 29, 20, -0.05], [110, 41, 31, 21, 0.03], [66, 27, 27, 19, 0.07], [146, 25, 27, 19, 0.02], [101, 18, 29, 16, 0.1]], p, 90, 5, 3.8);
    if (kind === 'dying') { // des trouées dans le feuillage : de l'ombre, et les branches nues au travers
      g.globalCompositeOperation = 'source-atop'; const holes = [[62, 40, 8, 6], [128, 30, 7, 5], [160, 62, 9, 6], [40, 76, 7, 6], [98, 58, 8, 5], [140, 88, 7, 5], [78, 92, 7, 4], [182, 84, 6, 6], [22, 60, 5, 5]];
      for (const [x, y, rx, ry] of holes) for (let k = 0; k < 7; k++) ell(g, x + (hash(k, x) - 0.5) * rx * 1.6, y + (hash(y, k) - 0.5) * ry * 1.6, rx * 0.55, ry * 0.6, '#30284c');
      g.globalCompositeOperation = 'source-over';
      for (const [x, y, rx, ry] of holes) for (let i = -rx - 3; i <= rx + 3; i++) { const Y = Math.round(y - i * (x < 106 ? -0.45 : 0.45) + Math.sin(i) * 0.6); dot(g, Math.round(x + i), Y, wood); if (i % 3) dot(g, Math.round(x + i), Y - 1, shade(wood, 0.35)); }
    }
    // tilleul en fleurs : des grappes pâles pendues aux touffes, plus serrées là où la lumière tombe
    if (blooming) { const r = rng(77), px = g.getImageData(0, 0, 212, 118).data; for (let i = 0; i < 1500; i++) { const x = 4 + r() * 204 | 0, y = 4 + r() * 108 | 0; if (!px[(y * 212 + x) * 4 + 3] || hash(x >> 4, y >> 3) < 0.35 || r() < y / 170) continue; dot(g, x, y, '#fffce0'); dot(g, x + 1, y, '#fce88c'); if (r() < 0.6) dot(g, x, y + 1, '#f4c850'); if (r() < 0.3) dot(g, x - 1, y + 1, '#fffce0'); } }
    // lianes
    for (let i = 0; i < 15; i++) { const x = 20 + i * 12 + (hash(i, 9) * 6 | 0), y0 = 108 + (Math.abs(x - 106) < 62 ? 8 : 0) - (Math.abs(x - 106) > 78 ? 8 : 0), len = 5 + hash(i, 4) * 15; if (Math.abs(x - 106) < 20) continue; for (let j = 0; j < len; j++) { dot(g, x + (j >> 3 & 1), y0 + j, p[1]); if (j % 3 === 1) { dot(g, x - 1 + (j % 2) * 2, y0 + j, p[3]); dot(g, x + 1 - (j % 2) * 2, y0 + j + 1, p[4]); } } }
    return outline(c);
  }

  // ---------- Bâtiments ----------
  const SCALE = [3, 4, 5, 5, 5, 5, 4, 3];
  // Tuiles écailles : chaque rang recouvre le suivant et lui fait de l'ombre.
  function roof(g, m, y0, y1, half, col) {
    const burnt = shade(col, -0.3), pale = shade(col, 0.22);
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / (y1 - y0), hw = half(t), row = Math.floor((y1 - y) / 6), ly = 5 - (y1 - y) % 6;
      for (let x = Math.ceil(m - hw); x < m + hw; x++) {
        const sx = x - Math.floor(m) + 4000 + (row & 1) * 4, lx = sx & 7, e = SCALE[lx], u = (x + 0.5 - m) / hw;
        let k = 0.06 - t * 0.1 - u * 0.13 + (hash(sx >> 3, row + col.charCodeAt(2)) - 0.5) * 0.14;
        if (ly > e) k -= 0.5; else if (ly === e) k -= 0.26; else if (ly === 0) k -= 0.14; else if (lx > 0 && lx < 4 && ly < 4) k += 0.2;
        if (lx === 0 && ly <= e) k -= 0.16;
        const bake = hash((sx >> 3) + 7, row * 3 + 1); dot(g, x, y, shade(bake < 0.2 ? burnt : bake > 0.86 ? pale : col, k));
      }
      g.fillStyle = shade(col, 0.4); g.fillRect(Math.ceil(m - hw), y, 2, 1); g.fillStyle = shade(col, -0.5); g.fillRect(Math.floor(m + hw) - 2, y, 2, 1);
    }
  }
  // Lierre monté sur les tuiles, en petites touffes qui descendent.
  function creeper(g, m, y0, y1, half, seed) {
    for (let n = 0; n < 5; n++) { const y = y0 + 5 + hash(n, seed) * (y1 - y0 - 12), x = m + (hash(n, seed + 1) - 0.5) * 1.7 * half((y - y0) / (y1 - y0)); for (let i = 0; i < 9; i++) { const a = x + (hash(i, seed + n * 5) - 0.5) * 9, b = y + i * 1.3 + (hash(i, seed + n * 7) - 0.5) * 5; if (b > y1 - 2) continue; ell(g, a, b + 0.8, 2.6, 1.8, '#14482c'); ell(g, a, b, 2, 1.3, i % 3 ? '#38903c' : '#1c6c34'); dot(g, a - 1, b - 1, '#88cc50'); } }
  }
  function thatch(g, m, y0, y1, half, col) {
    for (let y = y0; y <= y1; y++) { const t = (y - y0) / (y1 - y0), hw = half(t), fringe = y > y1 - 4;
      for (let x = Math.ceil(m - hw); x < m + hw; x++) { const u = (x + 0.5 - m) / hw, band = mod(y1 - y, 13); if (fringe && hash(x, 77) * 4 < y - y1 + 3.4) continue;
        const k = 0.12 - u * 0.24 + (noise(x / 1.5, y / 7) - 0.5) * 0.75 - (band === 12 ? 0.35 : band === 11 ? 0.15 : 0) + (band === 0 ? 0.12 : 0); dot(g, x, y, shade(col, k)); } }
  }
  function stones(g, x, y, w, h, col, round = 0) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const row = Math.floor(j / 6), sx = i + (row & 1) * 5 + row * 3, cw = 10, lx = sx % cw, ly = j % 6, u = i / w, h1 = hash(Math.floor(sx / cw) + x, row + y);
      let k = (h1 - 0.5) * 0.24 - (round ? Math.abs(u - 0.38) * 0.7 - 0.12 : Math.max(0, u - 0.8) * 0.5);
      if (ly === 5 || lx === 9) k -= 0.42; else if (ly === 0 || lx === 0) k += 0.2; else if (ly === 4 || lx === 8) k -= 0.14;
      dot(g, x + i, y + j, shade(col, k));
    }
  }
  function windowAt(g, x, y, trim, flowers) {
    const R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    if (trim) for (const s of [-12, 8]) { R(s, -7, 4, 13, trim); R(s, -7, 1, 13, shade(trim, 0.35)); R(s + 3, -7, 1, 13, shade(trim, -0.35)); for (let i = -5; i < 6; i += 3) R(s + 1, i, 2, 1, shade(trim, -0.35)); }
    R(-7, -9, 14, 2, '#6c4030'); R(-8, -8, 16, 16, '#6c4030'); R(-7, -7, 14, 1, '#d89860'); R(-7, -7, 1, 14, '#d89860');
    R(-5, -6, 10, 11, '#3858a8'); R(-5, -6, 4, 4, '#a0dcf8'); R(-4, -1, 2, 2, '#6c9ce0'); R(1, -6, 3, 3, '#80bcf0'); R(2, 0, 2, 3, '#5080d0'); R(-1, -6, 1, 11, '#a86c44'); R(-5, -1, 10, 1, '#a86c44');
    if (flowers) { R(-9, 7, 18, 4, '#94583c'); R(-9, 7, 18, 1, '#d08c58'); R(-9, 10, 18, 1, '#5c3440'); for (let i = 0; i < 8; i++) { R(-9 + i * 2 + (i > 3 ? 1 : 0), 4 + (i % 2), 3, 3, i % 3 ? '#38984c' : '#1f7048'); } for (let i = 0; i < 6; i++) { const c = ['#ff6080', '#ffe058', '#ffffff'][i % 3]; R(-8 + i * 3, 3 + (i % 2) * 2, 2, 2, c); dot(g, x - 8 + i * 3, y + 3 + (i % 2) * 2, '#ffffff'); } }
    else { R(-9, 8, 18, 2, '#c8b8b4'); R(-9, 10, 18, 1, '#6c5c70'); }
  }
  function doorAt(g, x, y, col = '#2c9468') {
    for (let a = 0; a <= 12; a++) { const t = Math.PI * a / 12, k = (a % 2) * 0.12; ell(g, x - Math.cos(t) * 10, y - 17 - Math.sin(t) * 9, 2.4, 2.4, shade('#b8a8a8', k - 0.12)); }
    for (let j = 0; j < 17; j += 5) for (const s of [-12, 8]) { g.fillStyle = shade('#b8a8a8', (j % 2) * 0.14 - 0.1); g.fillRect(x + s, y - 17 + j, 4, 4); g.fillStyle = '#6c5c70'; g.fillRect(x + s, y - 13 + j, 4, 1); }
    ell(g, x, y - 16, 8, 9, shade(col, -0.6)); g.fillStyle = shade(col, -0.6); g.fillRect(x - 8, y - 16, 16, 16); ell(g, x, y - 15, 7, 8, col); g.fillStyle = col; g.fillRect(x - 7, y - 15, 14, 15);
    for (const d of [-4, 0, 4]) { g.fillStyle = shade(col, -0.36); g.fillRect(x + d, y - 22, 1, 22); g.fillStyle = shade(col, 0.24); g.fillRect(x + d + 1, y - 22, 1, 22); }
    for (const j of [-17, -6]) { g.fillStyle = '#584868'; g.fillRect(x - 7, y + j, 10, 2); g.fillStyle = '#a898b8'; g.fillRect(x - 7, y + j, 10, 1); }
    ell(g, x + 4.5, y - 9.5, 1.8, 1.8, '#a86c20'); dot(g, x + 4, y - 11, '#fff0a0'); dot(g, x + 3, y - 10, '#f8c840');
    g.fillStyle = '#d8ccc8'; g.fillRect(x - 11, y, 22, 2); g.fillStyle = '#8c7c8c'; g.fillRect(x - 11, y + 2, 22, 2);
  }
  const ivy = (g, x, y, h, seed) => clumps(g, Array.from({ length: Math.ceil(h / 5) }, (_, i) => [x + Math.sin(i * 1.7) * 3, y - i * 5, 5 - i * 5 / h * 2, 4, -0.02 + i * 0.02]), LEAF.oak, seed, 2, 1.7);
  const lantern = (g, x, y) => { g.fillStyle = '#483858'; g.fillRect(x, y - 3, 1, 3); g.fillRect(x - 2, y, 5, 7); g.fillStyle = '#ffe070'; g.fillRect(x - 1, y + 1, 3, 5); dot(g, x - 1, y + 1, '#ffffff'); };

  function plaster(g, x0, y0, w, h) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const u = (x - x0) / w, n = noise(x / 6, y / 4); dot(g, x, y, shade('#fce8bc', n > 0.72 ? 0.35 : n < 0.24 ? -0.1 : u > 0.9 ? -0.22 : u > 0.8 ? -0.12 : 0)); } }
  function planks(g, x0, y0, w, h, col) { for (let x = 0; x < w; x++) { const b = Math.floor(x / 6), l = x % 6; for (let y = 0; y < h; y++) dot(g, x0 + x, y0 + y, shade(col, l === 5 ? -0.5 : (l === 0 ? 0.22 : 0) + (hash(b, 71) - 0.5) * 0.24 + (noise(x / 1.4, y / 9 + b * 7) - 0.5) * 0.3 - Math.max(0, x / w - 0.8) * 0.5)); } }
  // Aile à pignon : son toit rejoint le grand toit, son mur avance d'un pas.
  function gable(g, W, H, gx, hw, apex, eave, base, roofCol, wall, deep) {
    const fy = x => Math.round(apex + Math.abs(x) / hw * (eave - apex)), [t, tg] = mk(W, H), wood = '#a4603c';
    for (let x = -hw; x <= hw; x++) { const y1 = fy(x), d = Math.round(deep * (1 - Math.abs(x) / hw * 0.7)), a = Math.abs(x) % 6; for (let y = y1 - d; y < y1; y++) { const e = mod(y1 - y + (Math.floor(Math.abs(x) / 6) & 1) * 3, 7); dot(g, gx + x, y, shade(roofCol, (x < 0 ? 0.16 : -0.2) + (a === 5 ? -0.3 : a === 0 ? 0.12 : 0) + (e === 0 ? -0.22 : 0) - (y1 - y > d - 2 ? 0.4 : 0))); } }
    wall(tg, gx - hw + 4, apex, hw * 2 - 7, base - apex); for (let x = 0; x < W; x++) tg.clearRect(x, 0, 1, fy(x - gx) + 2); g.drawImage(t, 0, 0);
    g.fillStyle = 'rgba(40,16,80,.4)'; g.fillRect(gx + hw - 3, eave + 4, 4, base - eave - 4);
    for (let x = -hw; x <= hw; x++) { const y = fy(x); g.fillStyle = 'rgba(40,16,80,.38)'; if (Math.abs(x) < hw - 4) g.fillRect(gx + x, y + 4, 1, 3); g.fillStyle = '#643448'; g.fillRect(gx + x, y, 1, 5); g.fillStyle = wood; g.fillRect(gx + x, y, 1, 4); g.fillStyle = '#f0bc80'; g.fillRect(gx + x, y, 1, x < 0 ? 2 : 1); }
    ell(g, gx + 0.5, apex + 0.5, 3, 3, '#643448'); ell(g, gx, apex, 2.4, 2.4, '#f0bc80');
  }
  const moss = (g, x, y, n, seed) => { for (let i = 0; i < n; i++) { const a = x + (hash(i, seed) - 0.5) * 24, b = y + (hash(i, seed + 1) - 0.5) * 9; ell(g, a, b + 1.4, 5, 2.8, '#2c6838'); ell(g, a, b, 4.4, 2.3, i % 2 ? '#5c9c40' : '#84bc48'); if (hash(i, seed + 2) > 0.45) { const c = ['#ffffff', '#ffe058', '#e890d0'][i % 3]; dot(g, a, b - 2, c); dot(g, a + 1, b - 2, c); dot(g, a, b - 3, c); } } };
  // Point d'ancrage (ax, ay) : milieu du seuil.
  function cottage({ w, stone, roofCol, roofH, wallH, floors = 1, chimney, chimneyW = 14, windows, trim, sign, dormers = [], oven, wing, boards, straw, clock, awning, loft, bread }) {
    const M = 14, top = 18, cw = w + M * 2, h = top + roofH + wallH * floors + 8, [c, g] = mk(cw, h), base = h - 5, x0 = M, eave = base - wallH * floors, m = cw / 2;
    const R = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
    if (boards) { planks(g, x0, eave - 4, w, base - eave + 4, boards); stones(g, x0 - 1, base - 6, w + 2, 6, '#b0a4b0'); }
    else if (stone) stones(g, x0, eave - 4, w, base - eave + 4, stone);
    else {
      plaster(g, x0, eave - 4, w, base - eave + 4);
      const beam = (x, y, a, b) => { R(x, y, a, b, '#a4603c'); if (a > b) { R(x, y, a, 1, '#dc9c60'); R(x, y + b - 1, a, 1, '#643448'); } else { R(x, y, 1, b, '#dc9c60'); R(x + a - 1, y, 1, b, '#643448'); } };
      const posts = [0, w - 5, ...(w > 80 ? [Math.round(m - x0 - 20), Math.round(m - x0 + 16)] : [])];
      for (let f = 0; f < floors; f++) { const b = base - wallH * f; for (const bx of posts) beam(x0 + bx, b - wallH, 5, wallH);
        if (f) for (const [a, d] of [[posts[2] + 6, 1], [posts[3] - 1, -1]]) for (let i = 0; i < 9; i++) { R(x0 + a + d * i, b - wallH + 6 + i, 3, 2, '#a4603c'); dot(g, x0 + a + d * i, b - wallH + 6 + i, '#dc9c60'); } }
      for (let f = 1; f < floors; f++) beam(x0 - 2, base - wallH * f - 2, w + 4, 5);
      beam(x0, eave - 2, w, 5);
      stones(g, x0 - 1, base - 9, w + 2, 9, '#b0a4b0');
    }
    for (const [wx, f] of windows) windowAt(g, x0 + wx, base - wallH * f - 22, trim, !stone);
    if (oven) { const ox = x0 + oven, oy = base - 1; ell(g, ox, oy - 14, 12, 12, '#c0a8a8'); R(ox - 12, oy - 14, 24, 15, '#c0a8a8'); for (let i = 0; i < 9; i++) { const t = Math.PI * i / 8; ell(g, ox - Math.cos(t) * 11, oy - 14 - Math.sin(t) * 11, 2, 2, i % 2 ? '#8c7888' : '#d8c4bc'); } ell(g, ox, oy - 12, 8, 9, '#301430'); R(ox - 8, oy - 12, 16, 12, '#301430'); ell(g, ox, oy - 4, 7, 7, '#e04828'); ell(g, ox, oy - 3, 5, 6, '#f89830'); ell(g, ox, oy - 2, 3, 4, '#ffe878'); R(ox - 8, oy - 1, 16, 2, '#684050'); }
    doorAt(g, m, base);
    R(x0, eave + 3, w, 4, 'rgba(40,16,80,.38)');
    if (chimney) { const cx = x0 + chimney, n = chimneyW; stones(g, cx, 5, n, roofH + 8, '#c09890'); R(cx - 2, 2, n + 4, 5, '#dcc0b0'); R(cx - 2, 6, n + 4, 1, '#785068'); R(cx + 3, 2, n - 6, 2, '#402848'); }
    const flat = w * (straw ? 0.27 : 0.36), half = t => flat + (m - 1 - flat) * Math.pow(t, straw ? 0.5 : 0.72);
    if (straw) { // chaume épais, faîtage tressé, et ce qui a décidé d'y pousser
      thatch(g, m, top, eave + 6, half, roofCol); for (let x = m - flat - 2; x < m + flat; x += 5) { ell(g, x + 2.5, top + 2, 3.6, 3.6, shade(roofCol, -0.45)); ell(g, x + 2, top + 1, 3, 2.8, shade(roofCol, 0.15)); }
      moss(g, m - 22, top + 16, 9, 81); moss(g, m + 24, top + 22, 11, 85); moss(g, m - 4, top + 31, 7, 89);
    } else { roof(g, m, top, eave + 3, half, roofCol); creeper(g, m, top, eave + 3, half, w); }
    if (!straw) for (let x = m - flat - 3; x < m + flat; x += 7) { ell(g, x + 3.5, top + 0.5, 4, 3.4, shade(roofCol, -0.4)); ell(g, x + 3, top - 0.5, 3, 2.4, shade(roofCol, 0.22)); } // faîtage
    if (!straw) R(2, eave + 4, cw - 4, 2, shade(roofCol, -0.62));
    if (wing) {
      const [dx, hw] = wing, gx = x0 + dx, apex = eave - Math.round(hw * 1.02), inside = x => Math.abs(x0 + x - gx) < hw - 8;
      gable(g, cw, h, gx, hw, apex, eave + 5, base, roofCol, stone ? (q, x, y, a, b) => stones(q, x, y, a, b, stone) : (q, x, y, a, b) => { plaster(q, x, y, a, b); stones(q, x, base - 9, a, 9, '#b0a4b0'); }, Math.min(14, apex - top - 4));
      if (!stone) for (let f = 1; f <= floors; f++) { const y = base - wallH * f + (f === floors ? 6 : -2); R(gx - hw + 4, y, hw * 2 - 7, 4, '#a4603c'); R(gx - hw + 4, y, hw * 2 - 7, 1, '#dc9c60'); R(gx - hw + 4, y + 3, hw * 2 - 7, 1, '#643448'); }
      if (!stone) for (const x of [gx - hw + 4, gx + hw - 7]) { R(x, eave + 8, 4, base - eave - 17, '#a4603c'); R(x, eave + 8, 1, base - eave - 17, '#dc9c60'); R(x + 3, eave + 8, 1, base - eave - 17, '#643448'); }
      const oy = apex + Math.round(hw * 0.72); if (clock) { ell(g, gx, oy + 1, 9, 9, '#643448'); ell(g, gx, oy, 8.6, 8.6, '#e0a848'); ell(g, gx, oy, 7, 7, '#fffaf0'); for (const [a, b] of [[0, -6], [5, 0], [0, 5], [-6, 0]]) R(gx + a, oy + b, 1, 1, '#a03460'); clock = [gx - m, oy - base]; }
      else { ell(g, gx, oy, 5.4, 5.4, '#6c4030'); ell(g, gx, oy, 4, 4, '#3858a8'); ell(g, gx - 1, oy - 1, 2, 2, '#a0dcf8'); R(gx - 4, oy, 8, 1, '#a86c44'); }
      for (const [wx, f] of windows) if (inside(wx)) windowAt(g, x0 + wx, base - wallH * f - 22, trim, !stone); if (Math.abs(gx - m) < 6) doorAt(g, m, base);
    }
    if (awning) { const ax = x0 + awning; for (let y = 0; y < 9; y++) for (let x = -14 - (y >> 2); x < 14 + (y >> 2); x++) if (y < 7 || mod(x, 6) < 4) dot(g, ax + x, base - 37 + y, shade(mod(Math.floor(x / 6), 2) ? '#fff4e0' : '#e84c50', 0.12 - y * 0.05)); R(ax - 16, base - 28, 32, 2, 'rgba(40,16,80,.35)'); }
    if (bread) { const bx = x0 + bread; R(bx - 11, base - 17, 22, 3, '#a4603c'); R(bx - 11, base - 17, 22, 1, '#dc9c60'); R(bx - 9, base - 14, 2, 6, '#643448'); R(bx + 7, base - 14, 2, 6, '#643448'); for (const d of [-7, 0, 7]) { ell(g, bx + d, base - 19, 3.6, 2.6, '#84401c'); ell(g, bx + d, base - 19.6, 3, 2, '#e09c40'); dot(g, bx + d - 1, base - 21, '#fff0b8'); } }
    if (loft) { const lx = m + loft; stones(g, lx - 7, top - 11, 14, 12, '#dcd0c0'); for (const d of [-4, 1]) { R(lx + d, top - 7, 3, 4, '#301c44'); R(lx + d, top - 8, 3, 1, '#643448'); } for (let i = 0; i < 10; i++) { R(lx - i, top - 17 + (i >> 1), i * 2 + 1, 2, shade(roofCol, i % 3 === 2 ? -0.3 : 0.15)); }
      const px = m + 13, py = top - 7; ell(g, px, py + 2, 4, 2.8, '#f4f0f8'); ell(g, px + 3, py - 1, 2, 2, '#ffffff'); R(px - 6, py + 2, 3, 2, '#c0b8d0'); R(px - 2, py + 2, 4, 1, '#c0b8d0'); dot(g, px + 3, py - 2, '#281c40'); R(px + 5, py - 1, 2, 1, '#f0a040'); }
    for (const dx of dormers) { const x = x0 + dx, y = eave - 14; R(x - 10, y - 8, 20, 17, '#fce8bc'); R(x - 10, y - 8, 2, 17, '#a4603c'); R(x + 8, y - 8, 2, 17, '#643448'); windowAt(g, x, y, null, false); for (let i = 0; i < 15; i++) { R(x - i, y - 21 + i, i * 2 + 1, 1, shade(roofCol, i % 4 === 3 ? -0.25 : 0.12)); R(x - i - 1, y - 21 + i, 2, 2, '#dc9c60'); R(x + i, y - 21 + i, 2, 2, '#a4603c'); } }
    if (!stone) ivy(g, x0 + w - 4, base - 5, wallH * floors * 0.72, w); else if (!boards) ivy(g, x0 + 5, base - 4, wallH * 0.9, w);
    if (windows.every(([wx, f]) => f || Math.abs(x0 + wx - m + 17) > 12)) lantern(g, m - 17, base - 26);
    if (sign) { const sx = m + 21, sy = base - 36; R(sx - 12, sy - 3, 24, 2, '#483858'); ell(g, sx, sy + 7, 10, 8.4, '#643448'); ell(g, sx, sy + 6.6, 9, 7.4, '#f0c880'); sign(g, sx, sy + 7); }
    return { img: outline(c), ax: m, ay: base, lights: [...windows.map(([wx, f]) => [x0 + wx - m, -wallH * f - 22]), ...dormers.map(d => [x0 + d - m, eave - 14 - base])], oven: oven && oven + x0 - m, smoke: chimney && [x0 + chimney + chimneyW / 2 - m, 2 - base], clock };
  }
  const loaf = (g, x, y) => { ell(g, x, y + 0.6, 6, 3.6, '#84401c'); ell(g, x, y - 0.4, 5.4, 3, '#dc8c34'); ell(g, x - 1, y - 1.4, 3.6, 1.4, '#f8c060'); g.fillStyle = '#fff0b8'; for (const d of [-3, 0, 3]) g.fillRect(x + d, y - 2, 1, 2); };
  const mug = (g, x, y) => { g.fillStyle = '#7c4830'; g.fillRect(x - 4, y - 3, 7, 8); g.fillRect(x + 3, y - 1, 2, 4); g.fillStyle = '#d08c50'; g.fillRect(x - 3, y - 2, 2, 6); g.fillStyle = '#fffcf0'; g.fillRect(x - 4, y - 5, 7, 3); };
  const anvilSign = (g, x, y) => { g.fillStyle = '#484068'; g.fillRect(x - 6, y - 4, 12, 3); g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 4, y + 2, 9, 2); g.fillStyle = '#a0a0d0'; g.fillRect(x - 6, y - 4, 12, 1); };

  const scroll = (g, x, y) => { g.fillStyle = '#fffaf0'; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = '#c8b0a0'; g.fillRect(x - 5, y - 5, 10, 2); g.fillRect(x - 5, y + 3, 10, 2); g.fillStyle = '#a03460'; g.fillRect(x - 2, y - 1, 5, 1); g.fillRect(x - 2, y + 1, 3, 1); };
  const spool = (g, x, y) => { g.fillStyle = '#a4603c'; g.fillRect(x - 4, y - 5, 8, 2); g.fillRect(x - 4, y + 3, 8, 2); g.fillStyle = '#f86c88'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#ffb8c8'; g.fillRect(x - 3, y - 3, 6, 1); g.fillRect(x - 3, y, 6, 1); };
  const envelope = (g, x, y) => { g.fillStyle = '#fffaf0'; g.fillRect(x - 5, y - 3, 11, 7); g.fillStyle = '#b8a8b8'; for (let i = 0; i < 5; i++) { dot(g, x - 5 + i, y - 3 + i * 0.8 | 0, '#b8a8b8'); dot(g, x + 5 - i, y - 3 + i * 0.8 | 0, '#b8a8b8'); } g.fillStyle = '#e84058'; g.fillRect(x - 1, y, 3, 2); };
  const sprig = (g, x, y) => { g.fillStyle = '#1f7048'; g.fillRect(x, y - 5, 1, 10); for (const [a, b] of [[-3, -3], [1, -4], [-4, 0], [1, 0], [-3, 3], [1, 3]]) ell(g, x + a + 1.5, y + b, 2.2, 1.6, '#48ac50'); };
  const fish = (g, x, y) => { ell(g, x - 1, y, 5, 3, '#4888c8'); ell(g, x - 2, y - 1, 3, 1.4, '#a0dcf8'); g.fillStyle = '#4888c8'; g.fillRect(x + 3, y - 3, 3, 2); g.fillRect(x + 3, y + 1, 3, 2); g.fillRect(x + 3, y - 1, 2, 2); dot(g, x - 4, y - 1, '#181028'); };
  // La maison de Gaspard : à droite, la charpente à nu et la suie ; à gauche, des planches trop neuves.
  function burnt(h) {
    const { img } = h, g = img.getContext('2d'), { width: w, height: hh } = img, m = w / 2, R = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
    g.globalCompositeOperation = 'source-atop';
    for (let y = 16; y < hh; y++) for (let x = m - 6; x < w; x++) { const d = Math.hypot((x - m - 36) / 40, (y - 48) / 44) + (noise(x / 7, y / 7) - 0.5) * 0.6; if (d < 0.72) dot(g, x, y, 'rgba(28,14,40,.62)'); else if (d < 0.95) dot(g, x, y, 'rgba(48,22,52,.36)'); }
    for (let y = 24; y < 58; y++) for (let x = m + 6; x < w - 8; x++) { const d = Math.hypot((x - m - 28) / 24, (y - 42) / 15) + (noise(x / 4, y / 4) - 0.5) * 0.5; if (d < 0.8) dot(g, x, y, '#1c1030'); else if (d < 0.96) dot(g, x, y, '#4c2c3c'); }
    for (const x of [m + 14, m + 26, m + 38]) { R(x, 26, 3, 32, '#5c3844'); R(x, 26, 1, 32, '#8c5c54'); } R(m + 6, 40, 46, 3, '#5c3844'); R(m + 6, 40, 46, 1, '#8c5c54');
    for (const [x, y, a] of [[18, 34, 20], [24, 41, 24], [16, 48, 18]]) { R(x, y, a, 5, '#f0c888'); R(x, y, a, 1, '#ffe8b8'); R(x, y + 4, a, 1, '#a87048'); dot(g, x + 2, y + 2, '#6c5c70'); dot(g, x + a - 3, y + 2, '#6c5c70'); }
    const wy = hh - 5 - 22; for (const k of [0, 1]) for (let i = 0; i < 20; i++) R(m + 21 + i, wy - 6 + (k ? 12 - Math.round(i * 0.6) : Math.round(i * 0.6)), 2, 4, i % 9 === 0 ? '#a87048' : '#e0b078');
    return h;
  }

  function mill() {
    const [c, g] = mk(84, 124), base = 119, m = 42, [wall, wg] = mk(66, 80); stones(wg, 0, 0, 66, 80, '#e8dcd8', 1);
    for (let y = 44; y < base; y++) { const hw = Math.round(20 + (y - 44) * 0.13); g.drawImage(wall, 33 - hw, y - 44, hw * 2, 1, m - hw, y, hw * 2, 1); }
    windowAt(g, m, base - 43, '#5890d0', true); doorAt(g, m, base, '#5078b8'); g.fillStyle = 'rgba(40,16,80,.4)'; g.fillRect(m - 21, 48, 42, 5);
    thatch(g, m, 8, 51, t => 3 + 31 * Math.pow(t, 0.8), '#e0a848'); ell(g, m, 8, 5, 3, '#a06838'); ell(g, m - 1, 7, 3, 2, '#f8d078');
    ivy(g, m - 21, base - 5, 34, 5);
    return { img: outline(c), ax: m, ay: base, lights: [[0, -43]] };
  }
  function tower() {
    const [c, g] = mk(80, 164), base = 159, m = 40;
    stones(g, m - 22, 62, 44, base - 62, '#c4b8cc', 1); stones(g, m - 26, base - 14, 52, 14, '#a498b4', 1);
    g.fillStyle = '#281848'; g.fillRect(m - 14, 72, 28, 28); ell(g, m, 72, 14, 9, '#281848'); g.fillStyle = '#483070'; g.fillRect(m - 14, 72, 4, 28);
    for (let a = 0; a <= 10; a++) { const t = Math.PI * a / 10; ell(g, m - Math.cos(t) * 15, 72 - Math.sin(t) * 9, 2.4, 2.4, shade('#dccce0', (a % 2) * -0.16)); }
    stones(g, m - 26, 98, 52, 8, '#dcd0e0', 1); g.fillStyle = 'rgba(40,16,80,.4)'; g.fillRect(m - 22, 106, 44, 4);
    windowAt(g, m, base - 35, null, false); doorAt(g, m, base, '#985048');
    g.fillStyle = 'rgba(40,16,80,.4)'; g.fillRect(m - 22, 62, 44, 4);
    roof(g, m, 12, 63, t => 2 + 33 * Math.pow(t, 0.85), '#d84c60');
    g.fillStyle = '#ffe070'; g.fillRect(m - 1, 1, 2, 12); g.fillRect(m - 4, 4, 8, 2); ell(g, m, 13, 3, 2.4, '#f0b030');
    ivy(g, m + 21, base - 8, 58, 8); ivy(g, m - 21, base - 8, 26, 12);
    return { img: outline(c), ax: m, ay: base, lights: [[0, -35]] };
  }
  const bell = (() => { const [c, g] = mk(20, 22); ell(g, 10, 9, 7, 8, '#d89030'); g.fillStyle = '#d89030'; g.fillRect(3, 9, 14, 6); g.fillRect(1, 15, 18, 3); g.fillStyle = '#ffe890'; g.fillRect(5, 5, 2, 10); g.fillRect(2, 15, 12, 1); g.fillStyle = '#985030'; g.fillRect(13, 6, 3, 9); g.fillRect(8, 18, 4, 3); return outline(c); })();
  const blade = (() => { const [c, g] = mk(15, 46); g.fillStyle = '#84482c'; g.fillRect(6, 0, 3, 46); g.fillStyle = '#d08c50'; g.fillRect(6, 0, 1, 46); for (let y = 2; y < 36; y += 6) { g.fillStyle = '#fff4d8'; g.fillRect(9, y, 5, 5); g.fillRect(1, y, 5, 5); g.fillStyle = '#dcc0a0'; g.fillRect(12, y, 2, 5); g.fillRect(4, y, 2, 5); g.fillStyle = '#a4603c'; g.fillRect(1, y + 5, 13, 1); } return outline(c); })();

  const houses = {
    tour: tower(), moulin: mill(),
    forge: cottage({ w: 92, stone: '#a8a0b8', roofCol: '#786898', roofH: 40, wallH: 38, chimney: 58, windows: [[19, 0]], sign: anvilSign, oven: 74, chimneyW: 20 }),
    auberge: cottage({ w: 118, roofCol: '#3c84d8', roofH: 42, wallH: 36, floors: 2, chimney: 78, windows: [[20, 0], [98, 0], [20, 1], [59, 1], [98, 1]], trim: '#50a870', sign: mug, dormers: [72], wing: [20, 25] }),
    boulangerie: cottage({ w: 86, roofCol: '#cc5434', roofH: 42, wallH: 38, chimney: 52, chimneyW: 22, windows: [[17, 0]], sign: loaf, awning: 17, bread: 68 }),
    mairie: cottage({ w: 100, stone: '#dcccb8', roofCol: '#a84434', roofH: 40, wallH: 42, chimney: 74, windows: [[18, 0], [89, 0]], sign: scroll, wing: [50, 27], clock: true }),
    atelier: cottage({ w: 84, roofCol: '#bc5048', roofH: 40, wallH: 36, chimney: 46, windows: [[16, 0]], trim: '#f090a8', sign: spool, dormers: [60], wing: [16, 20] }),
    poste: cottage({ w: 60, roofCol: '#b8543c', roofH: 34, wallH: 36, windows: [[12, 0]], trim: null, sign: envelope, loft: -9 }),
    ruine: burnt(cottage({ w: 96, roofCol: '#b88860', roofH: 42, wallH: 38, windows: [[18, 0], [80, 0]] })),
    avant: cottage({ w: 96, roofCol: '#b88860', roofH: 42, wallH: 38, windows: [[18, 0], [80, 0]] }), // la même, avant l'incendie : on ne la voit qu'en souvenir
    soins: cottage({ w: 80, stone: '#c4b8a4', roofCol: '#b0a048', roofH: 40, wallH: 36, chimney: 48, windows: [[17, 0]], sign: sprig, straw: true }),
    cabane: cottage({ w: 64, stone: '#c09878', boards: '#b8845c', roofCol: '#d0a050', roofH: 34, wallH: 34, chimney: 8, windows: [[14, 0]], sign: fish }),
  };

  // Le balcon de Jean : la rambarde penche tant qu'il manque deux clous.
  const balcony = [true, false].map(loose => { const [c, g] = mk(70, 34), R = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
    for (const x of [5, 32, 60]) for (let i = 0; i < 6; i++) R(x + (i >> 1), 21 + i, 4 - (i >> 1), 1, '#84482c');
    R(1, 17, 67, 4, '#a4603c'); R(1, 17, 67, 1, '#f0bc80'); R(1, 20, 67, 1, '#643448'); for (let x = 7; x < 66; x += 7) R(x, 18, 1, 2, '#643448');
    for (let x = 2; x < 67; x++) { const d = x < 45 ? 0 : loose ? 2 + Math.round((x - 45) * 0.24) : x > 58 ? 1 : 0; R(x, 3 + d, 1, 3, '#a4603c'); R(x, 3 + d, 1, 1, '#f0bc80'); R(x, 5 + d, 1, 1, '#643448'); if (x % 5 < 2) { R(x, 6 + d, 1, 11 - d, x % 5 ? '#84482c' : '#dc9c60'); } }
    if (loose) { R(44, 2, 1, 5, '#402848'); R(45, 2, 1, 3, '#402848'); } else for (const x of [46, 63]) { R(x, 4, 2, 2, '#e8ecff'); }
    return outline(c); });

  // ---------- Objets ----------
  const paint = (w, h, fn) => { const [c, g] = mk(w, h); fn(g, (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); }); return outline(c); };
  const box = (w, h, fn) => ({ frames: [paint(w, h, fn)], ax: w / 2, ay: h - 2 });
  const swaying = (w, h, fn) => ({ frames: [-1, 0, 1, 0].map(s => paint(w, h, (g, R) => fn(g, R, s))), ax: w / 2, ay: h - 2, sway: true });
  const barrel = (g, x, y) => { for (let j = 0; j < 17; j++) { const hw = 5.4 + Math.sin(j / 16 * Math.PI) * 1.8; for (let i = Math.ceil(-hw); i < hw; i++) dot(g, x + i, y - 17 + j, shade(j === 3 || j === 13 ? '#8080a0' : '#c07c44', 0.22 - (i + hw) / hw * 0.32 - (mod(i, 4) === 3 ? 0.16 : 0))); } ell(g, x, y - 17, 5.6, 2.6, '#7c4830'); ell(g, x, y - 17.4, 4.6, 1.8, '#e0a868'); };
  const FLOWER = ['#ff6888', '#ffe058', '#ffffff', '#b890ff'];
  const props = {
    stall: box(50, 50, (g, R) => { R(6, 14, 3, 33, '#a4603c'); R(41, 14, 3, 33, '#84482c'); R(4, 32, 42, 15, '#c88450'); R(4, 32, 42, 2, '#f0bc80'); R(4, 45, 42, 2, '#84482c'); for (let x = 10; x < 45; x += 6) { R(x, 34, 1, 11, '#94583c'); R(x + 1, 34, 1, 11, '#dca068'); } for (let i = 0; i < 4; i++) { loaf(g, 10 + i * 10, 30); } loaf(g, 15, 26); loaf(g, 35, 26); for (let i = 0; i < 7; i++) { const a = i % 2; for (let y = 2; y < 14; y++) R(2 + Math.round(i * 6.6), y, 7, 1, shade(a ? '#fffaf0' : '#f05058', y < 4 ? 0.3 : -(y - 4) * 0.025)); ell(g, 5 + i * 6.6, 14, 3.2, 3.4, a ? '#e4d4e0' : '#b8304c'); } }),
    anvil: box(24, 20, (g, R) => { R(6, 11, 12, 7, '#a4603c'); R(6, 11, 3, 7, '#d08c50'); R(15, 11, 3, 7, '#643448'); R(3, 3, 18, 4, '#707098'); R(1, 4, 3, 2, '#707098'); R(3, 3, 18, 1, '#d0d4f0'); R(8, 7, 8, 2, '#484868'); R(6, 9, 12, 2, '#5c5c84'); R(10, 1, 7, 2, '#ff8830'); R(11, 1, 4, 1, '#ffe878'); }),
    barrel: box(18, 24, g => barrel(g, 9, 22)),
    pot: box(16, 18, (g, R) => { ell(g, 8, 11, 6.4, 5.6, '#a84c40'); ell(g, 7, 10, 5, 4.4, '#dc7c50'); ell(g, 5.5, 8.6, 2, 2, '#fcc090'); R(4, 3, 8, 3, '#dc7c50'); R(4, 3, 8, 1, '#fcc090'); R(5, 4, 6, 1, '#502040'); R(3, 12, 10, 1, '#ffd898'); }),
    crate: box(20, 22, (g, R) => { R(1, 6, 18, 14, '#c88450'); R(1, 6, 18, 2, '#f0bc80'); R(1, 12, 18, 1, '#84482c'); R(1, 18, 18, 2, '#84482c'); R(1, 6, 2, 14, '#dca068'); R(17, 6, 2, 14, '#94583c'); for (let i = 0; i < 3; i++) loaf(g, 5 + i * 5, 5); }),
    table: box(30, 24, (g, R) => { R(5, 13, 3, 9, '#a4603c'); R(22, 13, 3, 9, '#84482c'); ell(g, 15, 11.5, 13.4, 5.6, '#84482c'); ell(g, 15, 10, 13.4, 5.2, '#d8945c'); ell(g, 13, 9, 9, 2.6, '#f0bc80'); mug(g, 9, 6); mug(g, 21, 8); }),
    sign: box(28, 28, (g, R) => { R(12, 12, 4, 14, '#94583c'); R(12, 12, 1, 14, '#dca068'); R(2, 3, 24, 11, '#c88450'); R(2, 3, 24, 1, '#f8cc90'); R(2, 13, 24, 1, '#84482c'); R(6, 6, 15, 1, '#643448'); R(6, 9, 10, 1, '#643448'); dot(g, 3, 5, '#fff0c0'); dot(g, 24, 5, '#643448'); }),
    bench: box(34, 22, (g, R) => { R(4, 10, 3, 10, '#84482c'); R(27, 10, 3, 10, '#643448'); R(3, 2, 28, 3, '#d8945c'); R(3, 2, 28, 1, '#f8cc90'); R(3, 6, 28, 2, '#c07c44'); R(2, 10, 30, 5, '#d8945c'); R(2, 10, 30, 1, '#f8cc90'); R(2, 14, 30, 1, '#84482c'); R(2, 12, 30, 1, '#b87040'); }),
    grave: box(20, 26, (g, R) => { ell(g, 10, 9, 7, 7, '#b0acc4'); R(3, 9, 14, 13, '#b0acc4'); R(14, 8, 3, 14, '#8480a4'); R(3, 8, 2, 13, '#dcdcec'); ell(g, 8, 4, 4, 1.4, '#e8e8f4'); R(7, 9, 6, 1, '#585480'); R(9, 7, 2, 7, '#585480'); R(7, 16, 6, 1, '#7470a0'); clumps(g, [[4, 22, 4, 3], [16, 22, 4, 3, -0.1]], LEAF.oak, 6, 1.8, 1.5); }),
    lamp: box(18, 46, (g, R) => { R(8, 16, 2, 28, '#584878'); R(8, 16, 1, 28, '#9888b8'); R(5, 41, 8, 3, '#584878'); R(5, 41, 8, 1, '#9888b8'); R(4, 6, 10, 11, '#483868'); R(5, 7, 8, 9, '#ffe890'); R(6, 8, 4, 5, '#ffffff'); R(9, 7, 1, 9, '#c89050'); R(2, 4, 14, 2, '#584878'); R(4, 2, 10, 2, '#7868a0'); R(8, 0, 2, 2, '#ffd860'); }),
    lamp_off: box(18, 46, (g, R) => { R(8, 16, 2, 28, '#584878'); R(8, 16, 1, 28, '#9888b8'); R(5, 41, 8, 3, '#584878'); R(5, 41, 8, 1, '#9888b8'); R(4, 6, 10, 11, '#483868'); R(5, 7, 8, 9, '#6c6890'); R(6, 8, 2, 5, '#a8a8c8'); R(9, 7, 1, 9, '#584878'); R(2, 4, 14, 2, '#584878'); R(4, 2, 10, 2, '#7868a0'); R(8, 0, 2, 2, '#a890b0'); }),
    post: box(24, 48, (g, R) => { stones(g, 3, 14, 18, 32, '#c4b8cc', 1); stones(g, 1, 8, 22, 6, '#e0d4e4'); ell(g, 12, 6, 5, 5, '#a498b4'); ell(g, 11, 5, 3.4, 3.4, '#f0e8f4'); R(2, 14, 20, 1, 'rgba(40,16,80,.4)'); }),
    well: box(40, 50, (g, R) => { R(6, 12, 3, 24, '#a4603c'); R(31, 12, 3, 24, '#84482c'); roof(g, 20, 2, 14, t => 8 + 11 * t, '#e8683c'); R(19, 14, 1, 14, '#c8a880'); ell(g, 20, 32, 14, 6, '#8c80a0'); ell(g, 20, 31, 11, 4, '#203078'); ell(g, 18, 31, 5, 1.4, '#58a0e0'); R(16, 24, 8, 6, '#c07c44'); R(16, 24, 8, 1, '#f0bc80'); for (let j = 0; j < 14; j++) for (let i = -14; i < 14; i++) { const e = 6 * Math.sqrt(1 - (i / 14) ** 2); const y = 32 + Math.round(e) + j - 2; if (y < 46 + Math.round(e) - 6 + 2) dot(g, 20 + i, y, shade('#c4b8cc', 0.16 - (i + 14) / 60 - ((j % 5) === 4 || mod(i + (j / 5 | 0) * 4, 8) === 7 ? 0.36 : 0))); } }),
    fence: box(18, 20, (g, R) => { for (const x of [2, 11]) { R(x, 3, 5, 15, '#dca068'); R(x, 3, 1, 15, '#fcd8a0'); R(x + 4, 3, 1, 15, '#94583c'); R(x + 1, 2, 3, 1, '#fcd8a0'); } R(0, 6, 18, 3, '#c88450'); R(0, 6, 18, 1, '#f0bc80'); R(0, 12, 18, 3, '#c88450'); R(0, 12, 18, 1, '#f0bc80'); }),
    logs: box(30, 22, g => { for (const [x, y] of [[7, 16], [15, 16], [23, 16], [11, 10], [19, 10], [15, 4]]) { ell(g, x, y, 4.4, 4.2, '#84482c'); ell(g, x, y, 3.4, 3.2, '#f0bc80'); ell(g, x, y, 2, 1.8, '#c88450'); dot(g, x - 1, y - 1, '#fcd8a0'); } }),
    hay: box(28, 24, g => { ell(g, 14, 13, 12, 9, '#c08030'); for (let y = 3; y < 22; y++) for (let x = 2; x < 26; x++) if (((x - 14) / 12) ** 2 + ((y - 12) / 9) ** 2 < 1) dot(g, x, y, shade('#f0c050', 0.3 - (y - 3) * 0.035 + (noise(x / 3, y) - 0.5) * 0.6)); }),
    lavoir: box(66, 62, (g, R) => {
      ell(g, 33, 48, 29, 10, '#8c80a0'); for (let y = 0; y < 8; y++) for (let x = 4; x < 62; x++) { const e = 10 * Math.sqrt(Math.max(0, 1 - ((x - 33) / 29) ** 2)); dot(g, x, 48 + Math.round(e) + y - 6, shade('#c4b8cc', 0.12 - x / 150 - (y === 4 || mod(x + (y >> 2) * 5, 10) === 9 ? 0.34 : 0))); }
      ell(g, 33, 46, 28, 9.4, '#e4d8e8'); ell(g, 33, 46.5, 24, 7, '#2458c4'); ell(g, 33, 47.5, 22, 5.6, '#3078dc'); for (const [x, y, w] of [[18, 45, 9], [34, 49, 12], [42, 44, 7], [24, 51, 6]]) R(x, y, w, 1, '#90dcf8');
      ell(g, 47, 48, 5, 2.6, '#ffffff'); ell(g, 44, 49, 3, 1.8, '#e0f0ff'); ell(g, 21, 49, 4, 2, '#fff4ec');
      for (const x of [5, 57]) { R(x, 16, 4, 32, '#a4603c'); R(x, 16, 1, 32, '#dca068'); R(x + 3, 16, 1, 32, '#643448'); } roof(g, 33, 3, 20, t => 20 + 12 * t, '#6c88c8'); R(3, 20, 60, 2, '#503858'); }),
    linge: swaying(50, 38, (g, R, s) => { R(2, 6, 3, 30, '#a4603c'); R(2, 6, 1, 30, '#dca068'); R(45, 6, 3, 30, '#84482c'); R(4, 8, 42, 1, '#f8ecd0'); [[8, 10, 15, '#fff8f0'], [20, 7, 18, '#f8a0b0'], [29, 13, 13, '#80b8f0']].forEach(([x, w, h, c], i) => { for (let y = 0; y < h; y++) { const d = Math.round(s * y / h * 1.6); R(x + d, 9 + y, w, 1, shade(c, y > h - 3 ? -0.18 : 0)); R(x + d, 9 + y, 1, 1, shade(c, 0.3)); R(x + d + w - 2, 9 + y, 2, 1, shade(c, -0.14)); } R(x + 1, 7, 2, 3, '#dca068'); R(x + w - 3, 7, 2, 3, '#dca068'); }); }),
    linge_nu: swaying(50, 38, (g, R, s) => { R(2, 6, 3, 30, '#a4603c'); R(2, 6, 1, 30, '#dca068'); R(45, 6, 3, 30, '#84482c'); R(4, 8, 42, 1, '#f8ecd0'); [[8, 10, 15, '#fff8f0'], [20, 7, 18, '#f8a0b0'], [29, 13, 13, '#80b8f0']].slice(1).forEach(([x, w, h, c], i) => { for (let y = 0; y < h; y++) { const d = Math.round(s * y / h * 1.6); R(x + d, 9 + y, w, 1, shade(c, y > h - 3 ? -0.18 : 0)); R(x + d, 9 + y, 1, 1, shade(c, 0.3)); R(x + d + w - 2, 9 + y, 2, 1, shade(c, -0.14)); } R(x + 1, 7, 2, 3, '#dca068'); R(x + w - 3, 7, 2, 3, '#dca068'); }); }),
    planches: box(28, 22, (g, R) => { for (let i = 0; i < 4; i++) { const y = 16 - i * 4, x = 2 + (i % 2) * 2; R(x, y, 23, 4, ['#d8a468', '#f0c888', '#c88c58', '#f0c888'][i]); R(x, y, 23, 1, '#ffe8b8'); R(x, y + 3, 23, 1, '#94583c'); ell(g, x + 21.5, y + 1.5, 1.6, 1.4, '#a87048'); } }),
    tonneau: box(18, 24, g => { barrel(g, 9, 22); ell(g, 9, 5, 4, 1.4, '#3078dc'); }),
    chou: box(16, 14, g => { ell(g, 8, 9, 6.4, 4, '#1f7048'); ell(g, 7, 8, 5.4, 4, '#58b858'); ell(g, 7, 7, 3.4, 2.8, '#a0e080'); ell(g, 6.5, 6, 1.6, 1.4, '#e4fcb8'); }),
    fleurs: swaying(18, 20, (g, R, s) => { for (const [x, y, c] of [[4, 5, '#b890ff'], [9, 3, '#ffffff'], [14, 6, '#ffe058']]) { R(x, y + 2, 1, 14 - y, '#1f7048'); R(x - 2 + s, y, 5, 2, c); R(x - 1 + s, y - 1, 3, 4, c); dot(g, x + s, y, '#f08030'); } R(2, 15, 14, 3, '#389c48'); }),
    barque: box(44, 24, (g, R) => { ell(g, 22, 13, 20, 8, '#643448'); ell(g, 22, 11, 20, 7.4, '#c07c44'); ell(g, 22, 10, 17, 5.4, '#5c3440'); ell(g, 22, 12, 15, 3.6, '#a4603c'); for (const x of [12, 27]) { R(x, 6, 5, 9, '#e0a868'); R(x, 6, 5, 1, '#fcd8a0'); } R(30, 2, 2, 14, '#f0bc80'); R(29, 0, 4, 5, '#dca068'); }),
    filets: box(30, 32, (g, R) => { R(2, 3, 3, 27, '#a4603c'); R(25, 3, 3, 27, '#84482c'); R(3, 4, 24, 2, '#c88450'); for (let y = 6; y < 24; y++) for (let x = 5; x < 25; x++) if ((x + y) % 5 === 0 || mod(x - y, 5) === 0) dot(g, x, y - (Math.abs(x - 15) > 6 ? 2 : 0), '#e4dcc0'); for (const x of [8, 15, 22]) ell(g, x, 23, 2, 2, '#f05058'); }),
    carriole: box(54, 48, (g, R) => { R(4, 24, 42, 12, '#b87040'); R(4, 24, 42, 2, '#f0bc80'); R(4, 34, 42, 2, '#643448'); for (let x = 10; x < 46; x += 7) R(x, 26, 1, 8, '#84482c'); for (let i = 0; i < 6; i++) { const a = i % 2; for (let y = 0; y < 19; y++) { const e = Math.round(3 * Math.sqrt(Math.max(0, 1 - ((y - 18) / 19) ** 2))); R(3 + i * 7 + (i ? 0 : 3 - e), 5 + y, 8 - (i === 5 ? 3 - e : 0), 1, shade(a ? '#fff4e0' : '#a050c0', y < 3 ? 0.3 : -y * 0.014)); } } ell(g, 15, 38, 8, 7.6, '#643448'); ell(g, 15, 38, 6, 5.6, '#c88450'); ell(g, 15, 38, 4.4, 4, '#503048'); ell(g, 37, 38, 8, 7.6, '#643448'); ell(g, 37, 38, 6, 5.6, '#c88450'); ell(g, 37, 38, 4.4, 4, '#503048'); for (const x of [15, 37]) { R(x - 5, 37, 10, 2, '#dca068'); R(x - 1, 33, 2, 10, '#dca068'); ell(g, x, 38, 1.8, 1.8, '#f8d060'); } R(45, 28, 8, 3, '#94583c'); R(8, 19, 5, 5, '#e84058'); R(16, 18, 4, 6, '#48b8d0'); R(23, 19, 6, 5, '#f8d060'); R(33, 18, 4, 6, '#78c858'); }),
    flowers: swaying(22, 16, (g, R, s) => { clumps(g, [[6, 11, 5, 3, -0.1], [16, 11, 5, 3, -0.1], [11, 10, 7, 4]], LEAF.oak, 5, 1.8, 1.5); [[4, 6], [9, 4], [14, 6], [18, 5], [7, 9], [12, 9], [17, 10]].forEach(([x, y], i) => { const a = x + s, c = FLOWER[i % 4]; g.fillStyle = c; g.fillRect(a - 1, y, 3, 1); g.fillRect(a, y - 1, 1, 3); dot(g, a, y, c === '#ffe058' ? '#f08030' : '#ffd040'); }); }),
    wheat: swaying(18, 24, (g, R, s) => { for (let i = 0; i < 9; i++) { const x = 1 + i * 2, y = 4 + (hash(i, 3) * 4 | 0); R(x, 11, 1, 11, i % 2 ? '#c08830' : '#e0b040'); R(x + (s > 0 ? 1 : 0), 8, 1, 4, '#d8a038'); R(x + s, y, 2, 6, i % 2 ? '#f8d058' : '#e8b440'); dot(g, x + s, y, '#fff4b0'); dot(g, x + s + 1, y + 4, '#a86c28'); } }),
  };
  // Une boule ou un ventre, en cinq tons francs.
  const ball = (g, x, y, rx, ry, col, cut = 99) => { for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - rx); i <= x + rx; i++) { const u = (i + 0.5 - x) / rx, v = (j + 0.5 - y) / ry; if (u * u + v * v < 1 && j < cut) dot(g, i, j, shade(col, [0.5, 0.24, 0, -0.24, -0.46][clamp(Math.floor((u * 0.42 + v * 0.5 + 0.55) * 4.6), 0, 4)])); } };
  // Osier tressé : un brin dessus, un brin dessous.
  const wicker = (g, x, y, w, h, col = '#b87838') => { for (let j = 0; j < h; j++) { const e = Math.round(Math.sin(j / h * 1.9 + 0.5) * w / 2); for (let i = -e; i < e; i++) dot(g, x + i, y + j, shade(col, (j === 0 ? 0.4 : ((i >> 1) + (j >> 1)) % 2 ? 0.16 : -0.24) - (i + e) / (2 * e) * 0.26)); } };
  Object.assign(props, {
    sacs: box(34, 28, (g, R) => { for (const [x, y, o] of [[11, 17, 1], [23, 18, 0]]) { ball(g, x, y, 8, 8.6, '#d8bc88', 27); R(x - 4, y - 9, 8, 3, '#d8bc88'); R(x - 4, y - 9, 8, 1, '#f8e8c0'); if (o) { ell(g, x, y - 8, 4.4, 1.8, '#94703c'); ell(g, x, y - 8.6, 3.6, 1.8, '#ffffff'); } else { R(x - 3, y - 7, 6, 1, '#8c5028'); R(x - 5, y - 11, 4, 3, '#ecd4a0'); R(x + 1, y - 11, 4, 3, '#c0a068'); } R(x - 2, y + 1, 4, 1, '#a87c44'); R(x, y - 1, 1, 5, '#a87c44'); } R(3, 25, 5, 1, '#ffffff'); R(6, 26, 7, 1, '#ffffff'); }),
    cuves: box(20, 34, g => { for (const y of [19, 7]) { for (let j = 0; j < 11; j++) { const e = 8.4 - Math.abs(j - 4) * 0.32; for (let i = Math.ceil(-e); i < e; i++) dot(g, 10 + i, y + j + 1, shade(j === 3 || j === 8 ? '#6c6884' : '#b87440', 0.24 - (i + e) / e * 0.32 - (mod(i, 4) === 3 ? 0.18 : 0))); } ell(g, 10, y + 1, 8.4, 3, '#6c3c24'); ell(g, 10, y + 0.6, 7.8, 2.6, '#e0a868'); ell(g, 10, y + 1.2, 6.4, 1.8, '#3c2018'); } }),
    tonneaux: box(40, 36, (g, R) => { for (const [x, y] of [[11, 26], [29, 26], [20, 11]]) { ell(g, x, y, 9, 8.6, '#7c4424'); ell(g, x - 0.3, y - 0.3, 8.2, 7.8, '#8c88a8'); ell(g, x, y, 7, 6.6, '#a8683c'); ell(g, x - 0.6, y - 0.6, 6, 5.6, '#d8985c'); for (const k of [-3, 0, 3]) R(x + k, y - 5 + Math.abs(k), 1, 10 - Math.abs(k) * 2, '#a4643c'); R(x - 4, y - 4, 3, 1, '#fcd098'); ell(g, x + 1, y + 3, 1.3, 1.3, '#4c2818'); } R(2, 33, 36, 2, '#643820'); }),
    ardoise: box(18, 26, (g, R) => { R(2, 22, 2, 3, '#94583c'); R(14, 22, 2, 3, '#643448'); R(1, 2, 16, 21, '#c08048'); R(1, 2, 16, 1, '#f8cc90'); R(1, 2, 1, 21, '#e8b070'); R(3, 4, 12, 16, '#283844'); R(5, 6, 8, 1, '#f0f4f8'); R(5, 9, 5, 1, '#b8c8d0'); R(5, 11, 7, 1, '#b8c8d0'); R(5, 13, 4, 1, '#b8c8d0'); R(10, 15, 3, 3, '#f8d860'); R(13, 16, 1, 1, '#f8d860'); }),
    meule: box(28, 28, (g, R) => { R(4, 14, 3, 12, '#a4603c'); R(21, 14, 3, 12, '#84482c'); R(4, 21, 20, 3, '#c88450'); R(4, 21, 20, 1, '#f0bc80'); ball(g, 14, 12, 10, 10, '#a8a4b4'); ell(g, 14, 12, 5.6, 5.6, '#8c88a0'); ell(g, 13.4, 11.4, 4.6, 4.6, '#b8b4c4'); ell(g, 14, 12, 1.6, 1.6, '#4c3828'); R(23, 11, 4, 2, '#643448'); R(25, 7, 2, 6, '#94583c'); }),
    oranger: box(24, 40, (g, R) => { R(11, 20, 3, 9, '#7c4c30'); leafy(g, [[12, 12, 10.4, 10.4]], LEAFY[0], 33); for (const [x, y] of [[7, 8], [14, 6], [17, 13], [9, 15], [13, 19]]) { ell(g, x + 0.5, y + 0.5, 2, 2, '#b84818'); ell(g, x, y, 1.6, 1.6, '#f89838'); dot(g, x - 1, y - 1, '#ffe0a0'); } R(5, 27, 14, 10, '#c07c44'); R(5, 27, 14, 2, '#f8cc90'); R(5, 35, 14, 2, '#84482c'); R(5, 29, 2, 6, '#e0a868'); R(16, 29, 3, 6, '#94583c'); R(11, 29, 1, 6, '#94583c'); }),
    rouleaux: box(20, 30, (g, R) => { [[3, 6, '#f07898'], [8, 2, '#58a8e0'], [13, 7, '#f8d058']].forEach(([x, y, c]) => { R(x, y, 5, 20, c); R(x, y, 1, 20, shade(c, 0.5)); R(x + 4, y, 1, 20, shade(c, -0.35)); ell(g, x + 2.5, y, 2.5, 1.4, shade(c, 0.6)); dot(g, x + 2, y, shade(c, -0.4)); }); wicker(g, 10, 17, 18, 11); }),
    colis: box(32, 28, (g, R) => { const pack = (x, y, w, h, c, s) => { R(x, y, w, h, c); R(x, y, w, 2, shade(c, 0.4)); R(x, y, 1, h, shade(c, 0.3)); R(x + w - 2, y + 2, 2, h - 2, shade(c, -0.3)); R(x + (w >> 1), y, 1, h, s); R(x, y + (h >> 1), w, 1, s); ell(g, x + (w >> 1) + 0.5, y + 0.5, 2, 1.2, shade(s, 0.3)); }; pack(2, 14, 15, 12, '#c89058', '#f0e4c0'); pack(17, 16, 12, 10, '#b87c50', '#e85868'); pack(7, 4, 13, 10, '#dcac74', '#5888d8'); }),
    panier: swaying(24, 24, (g, R, s) => { wicker(g, 12, 13, 21, 9); leafy(g, [[12, 9, 9, 5.4]], LEAFY[1], 44); for (const [x, y] of [[5, 8], [9, 4], [14, 5], [18, 8], [11, 9], [15, 11], [7, 12]]) { const a = x + (y < 7 ? s : 0); R(a - 1, y, 3, 1, '#fffce8'); R(a, y - 1, 1, 3, '#fffce8'); dot(g, a, y, '#f8d040'); } }),
    echelle: box(18, 56, (g, R) => { for (let y = 0; y < 54; y++) { const e = Math.round(y / 54 * 3); R(4 - e, y, 2, 1, '#c88450'); dot(g, 4 - e, y, '#f0bc80'); R(12 + e, y, 2, 1, '#a4603c'); if (y % 8 === 5) { R(6 - e, y, 6 + e * 2, 2, '#dca068'); R(6 - e, y + 1, 6 + e * 2, 1, '#84482c'); } } }),
    brouette: box(40, 26, (g, R) => { R(1, 11, 12, 2, '#a4603c'); R(1, 11, 12, 1, '#f0bc80'); for (let j = 0; j < 9; j++) R(9 + (j >> 1), 9 + j, 22 - j, 1, shade('#c88450', j ? -j * 0.03 : 0.4)); for (const x of [15, 21, 27]) R(x, 10, 1, 7, '#94583c'); R(13, 18, 2, 6, '#84482c'); ell(g, 32, 19, 5, 5, '#4c3444'); ell(g, 32, 19, 3.4, 3.4, '#b87848'); ell(g, 32, 19, 1.2, 1.2, '#4c3444'); for (const [x, y, c] of [[14, 7, '#c88c58'], [20, 5, '#d8a468'], [25, 7, '#b87c4c']]) ball(g, x, y, 5, 4, c); }),
    ruche: box(20, 26, (g, R) => { for (let i = 0; i < 6; i++) { const e = [4, 6, 7.4, 8, 8, 7.4][i]; ell(g, 10, 4 + i * 3.2, e, 2.8, '#b07c2c'); ell(g, 9.6, 3.4 + i * 3.2, e - 0.6, 2, '#e8b848'); ell(g, 7.6, 3 + i * 3.2, e * 0.45, 1, '#fce08c'); } ell(g, 10, 18, 2.2, 2, '#38201c'); R(2, 22, 16, 2, '#c08048'); R(4, 24, 2, 2, '#84482c'); R(14, 24, 2, 2, '#84482c'); R(15, 9, 2, 1, '#302028'); R(3, 14, 2, 1, '#302028'); }),
    nasses: box(30, 24, (g, R) => { wicker(g, 10, 6, 17, 15, '#c09450'); ell(g, 10, 7, 6.6, 2.4, '#4c3018'); wicker(g, 21, 13, 14, 9, '#a87c40'); ell(g, 21, 14, 5.4, 2, '#4c3018'); ball(g, 25, 9, 3.6, 3.6, '#e84c48'); R(22, 9, 7, 1, '#fff4e8'); }),
    corbeille: box(24, 20, (g, R) => { wicker(g, 12, 10, 20, 8); ball(g, 8, 8, 5, 4, '#f4f0ff'); ball(g, 15, 7, 6, 4.4, '#ffffff'); ball(g, 12, 9.6, 5, 2.6, '#f8b0c0'); }),
    seau: box(14, 18, (g, R) => { R(2, 2, 1, 5, '#8c88a8'); R(11, 2, 1, 5, '#8c88a8'); R(3, 1, 8, 1, '#c8c4dc'); for (let j = 0; j < 9; j++) { const e = 5 - (j >> 2); for (let i = -e; i < e; i++) dot(g, 7 + i, 7 + j, shade(j === 2 || j === 6 ? '#8c88a8' : '#c07c44', 0.24 - (i + e) / e * 0.3)); } ell(g, 7, 7, 5, 1.8, '#e0a868'); ell(g, 7, 7.2, 4, 1.2, '#3078dc'); R(5, 7, 2, 1, '#a8e0f8'); }),
    arrosoir: box(22, 18, (g, R) => { for (let i = 0; i < 7; i++) R(2 + i, 5 + i, 2, 2, '#6c98a8'); R(0, 4, 4, 2, '#a8d0d8'); for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) dot(g, 8 + i, 6 + j, shade('#7cacb8', 0.36 - i * 0.08)); ell(g, 13, 6, 5, 1.6, '#c0e0e4'); ell(g, 13, 6.4, 3.8, 1, '#345864'); R(18, 7, 2, 1, '#6c98a8'); R(20, 8, 1, 5, '#6c98a8'); R(18, 13, 2, 1, '#6c98a8'); }),
    citrouille: box(18, 16, (g, R) => { for (const [x, k] of [[5, 0], [13, 0], [9, 1]]) ball(g, x, 9.5, 4.6, 5, k ? '#f08c30' : '#dc7424'); R(8, 2, 2, 4, '#4c7c30'); R(10, 2, 2, 1, '#78a848'); }),
    epouvantail: box(36, 48, (g, R) => { R(17, 18, 2, 28, '#84583c'); R(3, 18, 30, 2, '#a4704c'); for (let y = 0; y < 15; y++) { const e = 7 + (y >> 2); for (let x = -e; x < e; x++) dot(g, 18 + x, 17 + y, shade((x + 40 >> 2) % 2 === (y >> 2) % 2 ? '#a83c48' : '#702c48', -x * 0.02)); } R(4, 16, 8, 6, '#a83c48'); R(24, 16, 8, 6, '#883048'); for (const x of [2, 32]) for (let i = 0; i < 5; i++) R(x + (i % 3) - 1, 17 + i, 2, 1, '#f0d070'); for (let i = 0; i < 9; i++) R(11 + i * 2 - (i > 4 ? 1 : 0), 31 + i % 3, 1, 3, '#e8c050'); ball(g, 18, 11, 6, 6, '#e8cc90'); R(15, 10, 2, 2, '#30202c'); R(20, 10, 2, 2, '#30202c'); R(15, 14, 7, 1, '#84482c'); R(9, 6, 18, 2, '#c08c30'); R(13, 1, 10, 6, '#dcac48'); R(13, 5, 10, 1, '#84482c'); R(13, 1, 10, 1, '#fce090'); }),
    massif: box(38, 30, g => leafy(g, [[10, 18, 9, 9], [28, 18, 9, 9], [19, 20, 13, 8], [19, 11, 12, 9.6]], LEAFY[1], 61, ROSE)),
  });
  const flower = FLOWER.map(col => [-1, 0, 1, 0].map(s => paint(9, 10, (g, R) => { R(4, 5, 1, 4, '#1f7048'); R(2, 7, 2, 1, '#48ac40'); R(5, 6, 2, 1, '#48ac40'); const x = 4 + s; R(x - 1, 3, 3, 1, col); R(x, 2, 1, 3, col); dot(g, x - 1, 2, shade(col, -0.18)); dot(g, x + 1, 4, shade(col, -0.18)); dot(g, x, 3, col === '#ffe058' ? '#f08030' : '#ffd040'); })));

  // ---------- Sol ----------
  const P = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.map(rgb)]));
  const T = P({
    grass: ['#40742c', '#509038', '#5ca03c', '#70b044', '#90c454'], shade: ['#1c3c1c', '#2c5024', '#385c28', '#446828', '#507430'], path: ['#74482c', '#a87444', '#c08c54', '#cc9c60', '#e4bc84'],
    cobble: ['#544c4c', '#8a8078', '#b2a898', '#cec2ac', '#ece2cc'], water: ['#0c3040', '#14505c', '#1c6870', '#348c8c', '#7cc4b4', '#dcf8e8'], earth: ['#301c1c', '#5c3c2c', '#8c6038', '#b48448', '#d8b068', '#f4dc9c'], rock: ['#28201c', '#54443c', '#847058', '#ac9c78', '#d0c098', '#f0e4bc'],
  });
  // Motifs de 16 x 16 répétés, comme les tuiles d'une cartouche : « + » éclaircit, « - » assombrit.
  // Herbe : une tuile de 48 px couverte de brins courts, deux tons proches et quelques pointes claires.
  const BLADES = (() => { const n = 48, m = new Int8Array(n * n), r = rng(3); for (let i = 0; i < 330; i++) { const x = r() * n | 0, y = r() * n | 0, d = r() < 0.5 ? -1 : 1, l = 2 + r() * 3 | 0, v = r() < 0.86 ? 1 : 2; for (let j = 0; j < l; j++) { m[mod(y + j, n) * n + mod(x + d * (j >> 1), n)] = v; if (v === 1 && j < l - 1) m[mod(y + j, n) * n + mod(x + 1 + d * (j >> 1), n)] ||= 1; } } return (x, y) => m[mod(y, n) * n + mod(x, n)]; })();
  const SOIL = ['................', '....---.........', '................', '................', '...........-....', '.........--.....', '................', '................', '......+.........', '................', '............---.', '................', '.--.............', '................', '.......--.......', '................'];
  const motif = (m, x, y) => { const ch = m[y & 15][x & 15]; return ch === '+' ? 1 : ch === '-' ? -1 : 0; };
  // Cellules irrégulières : renvoie l'écart entre les deux germes les plus proches et l'identifiant du plus proche.
  function cells(x, y, sx, sy, phase = 0) {
    const cx = Math.floor(x / sx), cy = Math.floor(y / sy); let a = 9, b = 9, id = 0, ox = 0, oy = 0;
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      const h = hash(i, j), h2 = hash(j + 91, i), px = (i + 0.5 + (h - 0.5) * 0.7 + Math.sin(phase + h * 6.28) * 0.16) * sx, py = (j + 0.5 + (h2 - 0.5) * 0.7 + Math.cos(phase + h2 * 6.28) * 0.16) * sy;
      const ex = (x - px) / sx, ey = (y - py) / sy, d = Math.sqrt(ex * ex + ey * ey); if (d < a) { b = a; a = d; id = h; ox = ex; oy = ey; } else if (d < b) b = d;
    }
    return { gap: b - a, id, ox, oy };
  }

  const LAKE_BOX = { x: 24, y: 0, w: 340, h: 732 }, BANK = 9;
  function ground() {
    const pd = new Float32Array(W * H), rd = new Float32Array(W * H).fill(99), ld = new Float32Array(W * H); // distances : à tout chemin, à la terre battue, à l'eau
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, n = (noise(x / 13, y / 13) - 0.5) * 7 + (noise(x / 4, y / 4) - 0.5) * 2; pd[i] = pathDist(x, y) + n; if (pd[i] < 8) rd[i] = World.roadDist(x, y) + n; ld[i] = lakeDist(x, y); }
    for (const h of World.HOUSES) for (let j = -14; j < 26; j++) for (let k = -30; k <= 30; k++) { const x = Math.round(h.x) + k, y = h.y + 6 + j, i = y * W + x; rd[i] = Math.min(rd[i], (Math.hypot(k / 22, j / 11) - 1) * 11 + (noise(x / 5, y / 5) - 0.5) * 7); } // l'usure des seuils
    const at = (a, x, y) => a[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)];
    const [c, g] = mk(W, H), img = g.createImageData(W, H), d = img.data;
    const under = new Uint8Array(W * H); // l'ombre des arbres, couchée vers la droite
    for (const [list, a0, b0] of [[World.TREES, 25, 9], [World.BUSHES, 13, 5]]) for (const o of list) { const wide = a0 > 20 && World.inWood(o.x, o.y) ? 1.35 : 1, a = Math.round(a0 * wide), b = Math.round(b0 * wide * wide); for (let j = -b; j <= b; j++) for (let i = -a; i <= a; i++) { const x = o.x + 11 * a / 25 + i | 0, y = o.y - 1 + j; if (x >= 0 && y >= 0 && x < W && y < H && (i / a) ** 2 + (j / b) ** 2 + (hash(x >> 1, y) - 0.5) * 0.3 < 1) under[y * W + x] = 1; } }
    const inField = (x, y, p = 0) => x > FIELD.x - p && x < FIELD.x + FIELD.w + p && y > FIELD.y - p && y < FIELD.y + FIELD.h + p;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, p = rd[i], l = ld[i], cb = cliffBase(x), up = y < cb - CLIFF_H, face = !up && y < cb; let col;
      const pick = (pal, t) => pal[clamp(Math.round(t), 0, pal.length - 1)];
      if (Math.abs(x - STAIRS.x) < STAIRS.hw && y > 42 && y < cb + 3) { // escalier taillé dans la falaise
        const s = mod(y, 7), e = STAIRS.hw - Math.abs(x - STAIRS.x); col = e < 4 ? pick(T.rock, (s === 6 ? 1 : 3) + (x < STAIRS.x ? 0.6 : -0.6) - (e === 1 ? 2 : 0)) : pick(T.path, s === 0 ? 4 : s < 4 ? 3 : s < 6 ? 1.6 : 0);
      } else if (face) { // paroi
        const q = y - cb + CLIFF_H; if (q < 5 + (hash(x >> 1, 3) * 4 | 0)) col = pick(T.grass, q < 1 ? 4 : q < 4 ? 3 : 0);
        else { const k = cells(x, y, 13, 17); col = pick(T.rock, k.gap < 0.1 ? 0 : 2.6 - k.ox * 2 - k.oy * 2.4 + (k.id - 0.5) + (k.gap < 0.2 ? -0.8 : 0) - Math.max(0, q - CLIFF_H + 8) * 0.14 - (q < 11 ? 1.4 : 0)); }
      } else if (l < 0) { // berge, puis eau (laissée transparente : elle est animée dessous)
        let h = 0; while (h < BANK && at(ld, x, y - h) < 0) h++;
        if (h >= BANK) { d[i * 4 + 3] = 0; continue; }
        const k = cells(x, y, 9, 8); col = h < 2 ? T.earth[1] : h > BANK - 2 ? T.earth[0] : pick(T.earth, 3.4 - k.ox * 1.8 - k.oy * 1.8 - h * 0.14 - (k.gap < 0.13 ? 2.4 : 0));
      } else if (p < 0 && !up) {
        const pz = Math.hypot((x - PLAZA.x) / PLAZA.rx, (y - PLAZA.y) / PLAZA.ry);
        if (pz < 0.98) {
          const rad = pz * 10, ring = Math.floor(rad), n = Math.max(6, ring * 6), a = (Math.atan2((y - PLAZA.y) / PLAZA.ry, (x - PLAZA.x) / PLAZA.rx) / 6.28319 + 0.5) * n + ring * 0.5, fr = rad - ring, fa = a - Math.floor(a);
          if (pz < 0.29) col = pick(T.grass, 1 + BLADES(x, y)); // l'herbe du Tilleul
          else if (ring < 4) col = fr > 0.86 || pz < 0.31 ? T.cobble[0] : pick(T.cobble, fa < 0.12 ? 1 : 3.4 - fr * 0.8);
          else { const jx = fa * n < 0.001 ? 0 : fa; col = fr < 0.13 || jx < 0.09 ? T.cobble[0] : pick(T.cobble, 2.3 + (hash(Math.floor(a) + 40, ring) - 0.5) * 1.5 + (fr < 0.32 ? 0.9 : fr > 0.82 ? -1 : 0) + (jx < 0.2 ? 0.6 : jx > 0.88 ? -0.7 : 0)); }
          if (pz > 0.955) col = pick(T.cobble, 0.6);
        } else { // chemin creusé : ombre portée par l'herbe au nord, liseré clair au sud
          const m = motif(SOIL, x + (hash(x >> 4, y >> 4) * 16 | 0), y), edge = Math.min(at(rd, x, y - 3), 0) === 0; col = m > 0 ? T.path[4] : m < 0 && hash(x >> 4, y >> 4) > 0.4 ? T.path[1] : T.path[2]; if (p > -2.2 || edge) col = T.path[1]; if (under[i]) col = p > -2.2 ? T.path[0] : T.path[1];
        }
      } else if (inField(x, y)) col = pick(T.earth, mod(y, 9) < 2 ? 1 : mod(y, 9) < 6 ? 2.4 : 3); // labour
      else { // herbe : grands aplats à bord net, motif répété
        const n = noise(x / 70 + 5, y / 50) + (noise(x / 9, y / 9) - 0.5) * 0.1, seam = Math.floor(n * 6) !== Math.floor((noise(x / 70 + 5, (y + 1) / 50) + (noise(x / 9, (y + 1) / 9) - 0.5) * 0.1) * 6), dark = under[i];
        let t = 1 + BLADES(x, y) + (up ? 0.5 : 0); if (seam && mod(x, 5) < 3 && hash(x >> 3, y >> 3) > 0.35) t = -1; // coutures de brins sombres, qui suivent le terrain
        if (y >= cb && y < cb + 6) t = y < cb + 3 ? -1 : 0; if (l < 8) t = Math.max(0, t - 1); // l'herbe s'assombrit au bord de l'eau
        col = t < 0 ? T.shade[dark ? 0 : 3] : pick(dark ? T.shade : T.grass, t);
      }
      d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);

    const r = rng(23), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, open = (x, y) => at(pd, x, y) > 5 && at(ld, x, y) > 8 && y > cliffBase(x) + 6 && !inField(x, y, 4);
    // bord des chemins : des brins sombres plantés vers l'extérieur
    for (let y = 60; y < H - 2; y++) for (let x = 1; x < W - 1; x++) {
      const p = at(rd, x, y); if (p < -1 || p > 0.6 || hash(x, y) > 0.42 || at(ld, x, y) < 6 || y < cliffBase(x) + 4 || Math.hypot((x - PLAZA.x) / PLAZA.rx, (y - PLAZA.y) / PLAZA.ry) < 1.03) continue;
      const nx = at(rd, x + 2, y) - at(rd, x - 2, y), ny = at(rd, x, y + 2) - at(rd, x, y - 2), n = Math.hypot(nx, ny) || 1, l = 2 + hash(y, x) * 3; for (let i = -1; i < l; i++) R(Math.round(x + nx / n * i), Math.round(y + ny / n * i), 1, 1, i < 1 ? '#7c5028' : i < l - 1 ? '#5c5828' : '#405c24');
    }
    // touffes, cailloux, champignons
    for (let i = 0; i < 2200; i++) {
      const x = r() * W | 0, y = r() * H | 0, k = r(); if (!open(x, y)) continue; const wood = World.inWood(x, y - 14);
      if (k < 0.3) { R(x, y, 1, 3, '#446828'); R(x + 1, y - 2, 1, 5, '#98bc50'); R(x + 3, y - 1, 1, 4, '#b8d468'); R(x + 5, y, 1, 3, '#507c34'); R(x + 1, y + 3, 4, 1, '#446828'); }
      else if (wood && k > 0.86) { ell(g, x, y, 3.4, 2.6, '#a82848'); ell(g, x - 0.5, y - 0.5, 2.6, 1.8, '#f05858'); R(x - 1, y + 2, 2, 3, '#fff0d8'); dot(g, x - 1, y - 1, '#ffffff'); dot(g, x + 1, y, '#ffffff'); }
    }
    for (let y = 100, n = 0; y < H - 20; y += 5, n++) for (let x = 40 + (n % 2) * 4; x < W - 40; x += 8) {
      const k = noise(x / 44 + 31, y / 34 + 12) + (hash(x, y) - 0.5) * 0.1; if (k < 0.665 || !open(x, y) || at(pd, x, y) < 9 || World.inWood(x, y - 14) || World.HOUSES.some(h => Math.abs(h.x - x) < h.w / 2 + 30 && y > h.y - 40 && y < h.y + 34)) continue;
      const X = x + (hash(y, x) * 5 | 0) - 2, Y = y + (hash(x, y + 5) * 3 | 0), t = k > 0.7 ? ['#548c34', '#7cb048', '#a4cc5c'] : ['#4c8430', '#6ca440', '#8cbc50'];
      for (const [o, h, c] of [[-4, 3, 0], [-3, 5, 1], [-2, 4, 0], [-1, 6, 2], [0, 5, 1], [1, 7, 1], [2, 5, 2], [3, 4, 0], [4, 4, 1]]) { const q = h + (hash(X + o, Y) * 2 | 0); R(X + o, Y - q, 1, q, t[c]); R(X + o, Y - 1, 1, 1, '#447828'); }
    }
    const clearOf = (x, y, d) => Object.values(World.PLACES).every(p => Math.hypot(p[0] - x, p[1] - y) > d);
    const stone = (x, y, a, b) => { ell(g, x + 2.5, y + 2, a + 1.5, b, '#385428'); ell(g, x, y, a + 0.6, b + 0.6, '#4c5c4c'); ell(g, x, y, a, b, '#84907c'); ell(g, x - a * 0.12, y - b * 0.2, a * 0.8, b * 0.74, '#c4bc9c'); ell(g, x - a * 0.28, y - b * 0.42, a * 0.46, b * 0.38, '#ece4c4'); if (a > 3.4) R(x + 1, y, 2, 1, '#9ca088'); };
    const bloom = (x, y, c, big) => { if (big) { R(x - 1, y - 1, 5, 4, c[0]); R(x - 2, y, 7, 2, c[0]); R(x, y, 3, 2, c[1]); R(x, y + 1, 2, 1, c[2]); } else { R(x, y, 3, 2, c[0]); R(x + 1, y, 1, 1, c[1]); } }, PETALS = [['#fce4f0', '#f490b8', '#e0609c'], ['#fcf4a0', '#f8d838', '#e8a820'], ['#ffffff', '#e8ecf4', '#f8d050']];
    for (let i = 0, n = 0; i < 5200 && n < 60; i++) { const x = r() * W | 0, y = r() * H | 0, p = at(pd, x, y); if (!open(x, y) || p > 22 || p < 7 || !clearOf(x, y, 16) || World.inWood(x, y - 14)) continue; n++; for (let j = 0, m = 1 + r() * 3 | 0; j < m; j++) { const a = 2.6 + r() * 2.6; stone(x + (j ? (r() - 0.5) * 18 : 0) | 0, y + (j ? (r() - 0.5) * 11 : 0) | 0, a, a * 0.8); } }
    for (let i = 0, n = 0; i < 5200 && n < 66; i++) { const x = r() * W | 0, y = r() * H | 0; if (!open(x, y) || !clearOf(x, y, 14)) continue; n++; const c = PETALS[r() < 0.5 ? 0 : r() < 0.75 ? 1 : 2]; for (let j = 0; j < 7; j++) { const X = x + (r() - 0.5) * 30 | 0, Y = y + (r() - 0.5) * 18 | 0; if (open(X, Y)) bloom(X, Y, c, j < 4); } }
    // fougères, au bord de l'eau et à l'orée du bois
    const fern = (x, y, s) => { ell(g, x + 1, y + 1, 8 * s, 3 * s, '#2c4c20'); for (const k of [0, 6, 1, 5, 2, 4, 3]) { // chaque fronde : son contour, puis ses folioles
      const a = -2.95 + k * 0.46, n = (10 + hash(x + k, y) * 3) * s, at = i => [Math.round(x + Math.cos(a) * i), Math.round(y + Math.sin(a) * i * 0.95 + i * i * 0.05 / s)], w = i => i < 2 ? 0 : i < n * 0.7 ? 2 : i < n - 1 ? 1 : 0;
      for (let i = 1; i < n + 1; i++) { const [X, Y] = at(i); R(X - 1, Y - w(i) - 1, 3, 3 + w(i) * 2, '#1c4420'); }
      for (let i = 1; i < n; i++) { const [X, Y] = at(i), lit = i > n * 0.4; if (i % 2) R(X, Y - w(i), 1, 1 + w(i) * 2, lit ? '#78b840' : '#48903c'); else R(X, Y - (w(i) >> 1), 1, 1 + (w(i) >> 1) * 2, '#38782c'); R(X, Y, 1, 1, lit ? '#c0e868' : '#78b040'); } } };
    for (let i = 0, n = 0; i < 9000 && n < 46; i++) { const x = r() * W | 0, y = r() * H | 0, l = at(ld, x, y); if (!open(x, y) || !clearOf(x, y, 18) || at(pd, x, y) < 12 || !(l < 30 && l > 9 || World.inWood(x, y - 14))) continue; n++; for (let j = 0; j < 3; j++) { const X = x + (j - 1) * 9 + (r() * 5 | 0), Y = y + (r() * 9 | 0); if (open(X, Y) && at(ld, X, Y) > 9) fern(X, Y, 0.8 + r() * 0.35); } }
    // pas japonais : deux rangs de pierres pâles, usées, où l'herbe repousse
    const slab = (x, y, a) => { if (at(rd, x, y) < 3 || at(ld, x, y) < 8 || onPier(x, y) || y < cliffBase(x) + 6) return; const b = a * 0.84; ell(g, x + 0.4, y + 0.7, a + 0.5, b + 0.4, '#447c34'); ell(g, x, y, a, b, '#b4b48c'); ell(g, x - 0.3, y - 0.4, a * 0.86, b * 0.82, '#d0ccac'); for (let i = 0; i < a * 3; i++) R(Math.round(x + (hash(i, x) - 0.5) * a * 1.6), Math.round(y + (hash(i + 9, y) - 0.5) * b * 1.5), i % 3 ? 2 : 1, 1, ['#90a468', '#e8e4c8', '#f0ecd4'][i % 3]); };
    for (const pts of World.TRAILS) for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
      for (let s = 4; s < L; s += 12) for (const side of [-1, 1]) { const o = side * 5.6, e = s + (side > 0 ? 5 : 0), x = Math.round(ax + ux * e - uy * o + (hash(s | 0, i) - 0.5) * 2), y = Math.round(ay + uy * e + ux * o + (hash(i, s | 0) - 0.5) * 2); slab(x, y, 5 + hash(x, y) * 1.2); if (hash(y, x) > 0.45) slab(Math.round(x + ux * 6 - uy * side * 4), Math.round(y + uy * 6 + ux * side * 4), 2); } }
    // parterres : des tulipes et des jonquilles en rangs, contre les maisons
    const tulip = (x, y, c) => { ell(g, x + 1, y + 3, 6, 2, '#34682c'); for (const [a, b] of [[-4, -1], [4, -1], [0, -4]]) { R(x + a, y + b, 1, 4 - b, '#2c7034'); R(x + a - 1, y + b + 2, 1, 2, '#58a840'); R(x + a + 1, y + b + 1, 1, 2, '#1c5030'); R(x + a - 1, y + b - 4, 3, 4, c[1]); R(x + a, y + b - 4, 1, 1, c[2]); R(x + a - 1, y + b - 4, 1, 2, c[0]); R(x + a + 1, y + b - 2, 1, 2, c[2]); R(x + a, y + b, 1, 1, c[2]); } R(x - 5, y + 2, 11, 1, '#48943c'); };
    const ROW = [['#fcc8ec', '#e868c0', '#a83890'], ['#fcf8a0', '#f0d430', '#b88c18']];
    World.HOUSES.forEach((h, n) => { for (const side of n % 2 ? [1, -1] : [-1, 1]) { const beds = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const x = Math.round(h.x + side * (h.w / 2 + 14 + i * 13 + (side > 0 ? 12 : 0))), y = h.y - 24 + j * 13; if (open(x, y) && clearOf(x, y, 14) && !World.blocked(x, y) && !World.blocked(x, y - 6)) beds.push([x, y, i, j]); } if (beds.length < 5) continue; for (const [x, y, i, j] of beds) if (i === 1 || j === 1) tulip(x, y, ROW[(i + j + n) % 2]); else { slab(x - 2, y - 1, 2.6); slab(x + 3, y + 1, 2.2); } break; } });
    // ombre des maisons : un pan net, couché vers la droite
    for (const h of World.HOUSES) { g.fillStyle = 'rgba(12,40,44,.42)'; for (let j = 0; j < 38; j++) g.fillRect(h.x - h.w / 2 - 1, h.y - 34 + j, h.w + Math.min(18, j * 1.2) - Math.max(0, j - 34) * 4, 1); }
    // berges : de grosses pierres rondes, posées une à une le long de l'eau
    { const laid = [], boulder = (x, y, a) => { // deux bosses décalées : aucune pierre n'est tout à fait ronde
        const h = hash(x, y + 7), b = a * (0.74 + h * 0.2), dx = (hash(y, x) - 0.5) * a * 0.9, dy = -b * 0.22 * h, tan = hash(x + 3, y) > 0.6 ? 1 : 0, put = (ox, oy, k, col) => { ell(g, x + ox, y + oy, a * k, b * k, col); ell(g, x + ox + dx, y + oy + dy, a * k * 0.72, b * k * 0.86, col); };
        put(1.6, 1.8, 1.1, 'rgba(12,24,28,.45)'); for (const [ox, oy, k, c] of [[0, 0, 1.22, ['#2c1810', '#2c2018']], [0, 0, 1, ['#6c4028', '#786044']], [-0.5, -0.6, 0.82, ['#9c683c', '#a88c60']], [-0.9, -1.1, 0.58, ['#c49458', '#d0b884']]]) put(ox, oy, k, c[tan]);
        ell(g, x - a * 0.36 + dx * 0.4, y - b * 0.5, a * 0.3, b * 0.2, tan ? '#f0e4bc' : '#ecc890'); if (a > 4.6) { R(Math.round(x + a * 0.1), Math.round(y + b * 0.1), 2, 1, tan ? '#786044' : '#6c4028'); R(Math.round(x + a * 0.3), Math.round(y - b * 0.1), 1, 1, tan ? '#786044' : '#6c4028'); } };
      for (let y = 3; y < H - 3; y++) for (let x = LAKE_BOX.x; x < LAKE_BOX.x + LAKE_BOX.w; x++) {
        const l = at(ld, x, y), cb = cliffBase(x), a = 2.9 + hash(x >> 2, y >> 2) * 3.4; if (l < 0.4 || l > 2.2 || (y > cb - CLIFF_H - 6 && y < cb + 7) || laid.some(s => Math.hypot(s[0] - x, (s[1] - y) * 1.1) < (s[2] + a) * 0.86)) continue;
        if ([[0, 0], [-8, 0], [8, 0], [0, -12], [0, 10], [-8, -10], [8, -10], [-8, 8], [8, 8]].some(([i, j]) => onPier(x + i, y + j)) || (World.brookDist(x, y) > 24 && noise(x / 26, y / 26 + 9) < 0.4)) continue; // le lac garde des trouées d'herbe
        laid.push([x, y, a]); boulder(x, y, a);
      } }
    // ponton et ponts
    for (const D of DECKS) {
      R(D.x + 3, D.y + D.h, D.w - 12, 6, 'rgba(12,16,88,.45)');
      for (let x = D.x; x < D.x + D.w; x += 7) { const k = hash(x, 1) * 0.2 - 0.1; R(x, D.y, 7, D.h, shade('#d09058', k)); R(x, D.y, 1, D.h, '#84482c'); R(x + 1, D.y, 1, D.h, shade('#f0bc80', k)); R(x + 1, D.y, 6, 1, '#fcd8a0'); for (const q of [4, D.h - 5]) dot(g, x + 4, D.y + q, '#643448'); } R(D.x, D.y + D.h - 1, D.w, 3, '#94583c'); R(D.x, D.y + D.h + 2, D.w, 1, '#502c48');
      for (const px of D === PIER ? [D.x - 2, D.x + 36] : [D.x - 3, D.x + D.w - 3]) for (const py of [D.y - 7, D.y + D.h - 9]) { R(px, py, 6, 16, '#94583c'); R(px + 1, py, 2, 16, '#dca068'); R(px + 5, py, 1, 16, '#502c48'); R(px, py, 6, 2, '#fcd8a0'); }
    }
    // la cascade, au repos : le jeu l'anime par-dessus
    { const b = cliffBase(FALLS); for (let x = -11; x <= 11; x++) for (let y = b - CLIFF_H - 1; y < b + 3; y++) R(FALLS + x, y, 1, 1, Math.abs(x) > 9 ? '#30204c' : ['#2c8490', '#58b0b0', '#a4dcd0'][hash(x, y >> 3) * 3 | 0]); }
    // nénuphars et roseaux
    for (let i = 0, n = 0; i < 900 && n < 13; i++) { const x = 40 + r() * 300 | 0, y = 552 + r() * 160 | 0, l = at(ld, x, y); if (l > -16 || l < -44 || onPier(x, y - 10) || onPier(x, y + 14) || onPier(x + 12, y) || onPier(x - 10, y)) continue; n++; ell(g, x + 1, y + 2, 7, 3.4, 'rgba(12,16,88,.5)'); ell(g, x, y, 7, 3.6, '#1f7048'); ell(g, x - 0.5, y - 0.5, 6, 2.8, '#48ac50'); ell(g, x - 2, y - 1, 3, 1.2, '#a0e070'); R(x + 1, y, 5, 1, '#1f7048'); if (n % 2) { ell(g, x + 2, y - 2, 3, 2.2, '#e85890'); ell(g, x + 2, y - 3, 2, 1.6, '#ffb8d0'); dot(g, x + 1, y - 3, '#fff4c0'); } }
    for (let i = 0, n = 0; i < 2500 && n < 26; i++) { const x = 30 + r() * 330 | 0, y = 600 + r() * 125 | 0, l = at(ld, x, y); if (l < 0 || l > 3 || onPier(x, y - 16) || onPier(x, y + 6) || onPier(x - 8, y) || onPier(x + 8, y)) continue; n++; for (let q = 0; q < 4; q++) { const a = 7 + hash(n, q) * 8 | 0; R(x + q * 2, y - a, 1, a + 2, q % 2 ? '#389c48' : '#1f7048'); if (q % 2) R(x + q * 2 - 1, y - a - 4, 2, 5, '#94583c'); } }

    // eau : huit images de reflets en réseau
    const water = Array.from({ length: 8 }, (_, f) => {
      const { x: X, y: Y, w, h } = LAKE_BOX, [wc, wg] = mk(w, h), im = wg.createImageData(w, h), q = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const l = at(ld, X + x, Y + y); if (l >= 1) continue;
        const shadeEdge = at(ld, X + x, Y + y - BANK - 3) >= 0, wrow = Math.floor(y / 11), wx = x + (wrow & 1) * 17 + hash(wrow, 9) * 20, wcol = Math.floor(wx / 34), wh = hash(wcol + wrow * 57, wrow + 3), ph = (f / 8 + wh * 1.4) % 1, len = 11 * Math.sin(Math.PI * ph), dx = Math.abs(mod(wx, 34) - 17 - (ph - 0.5) * 5), crest = 6 - Math.round(2.4 * (1 - (dx / 11) ** 2)); let t = l > -7 ? 3 : l > -24 + (noise(x / 14, y / 14) - 0.5) * 10 ? 2 : 1;
        if (wh < 0.72 && dx < len) { if (mod(y, 11) === crest) t += 2; else if (mod(y, 11) === crest + 1 && dx < len - 2) t -= 1; } if (shadeEdge) t = Math.max(0, t - 1.6);
        if (l > -2.2 + Math.sin(f / 8 * 6.28 + x * 0.12) && !shadeEdge) t = 4;
        if (World.brookDist(X + x, Y + y) < -1 && Y + y < 560) { const run = mod(y - f * 4 + hash((X + x) >> 1, 5) * 32, 32); t = run < 3 ? 5 : run < 9 ? 4 : l > -4 ? 2 : 3; } // le courant descend
        const col = T.water[clamp(Math.round(t), 0, 5)], i = (y * w + x) * 4; q[i] = col[0]; q[i + 1] = col[1]; q[i + 2] = col[2]; q[i + 3] = 255;
      }
      wg.putImageData(im, 0, 0); return wc;
    });
    const spots = (n, seed, ok) => { const q = rng(seed), out = []; for (let i = 0; i < 9000 && out.length < n; i++) { const x = q() * W | 0, y = q() * H | 0; if (ok(x, y)) out.push([x, y, q() * 6.28, q() * 4 | 0]); } return out; };
    const glints = spots(34, 5, (x, y) => at(ld, x, y) < -14 && !onPier(x, y - 4) && !onPier(x, y + 4));
    const flowers = spots(120, 6, (x, y) => open(x, y) && noise(x / 38 + 3, y / 38 + 8) > 0.6 && !World.inWood(x, y - 14)).map(([x, y, p]) => [x, y, p, (noise(x / 34, y / 34 + 50) * 5.5 | 0) % 4]);
    return { img: c, water, box: LAKE_BOX, glints, flowers };
  }

  // Nappes répétables de 256 px : brume et ombres de nuages, en aplats translucides.
  function veil(color, levels, cut, gain, [s1, s2, s3], offset) {
    const N = 256, [c, g] = mk(N, N), im = g.createImageData(N, N);
    const loop = (x, y, s) => { const f = N / s, u = x / s + offset, v = y / s, a = (x / N), b = v / f; return (noise(u, v) * (1 - a) + noise(u - f, v) * a) * (1 - b) + (noise(u, v - f) * (1 - a) + noise(u - f, v - f) * a) * b; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = loop(x, y, s1) * 0.62 + loop(x, y, s2) * 0.27 + loop(x, y, s3) * 0.11, i = (y * N + x) * 4; [im.data[i], im.data[i + 1], im.data[i + 2]] = color; im.data[i + 3] = clamp(Math.round((v - cut) * gain * levels) / levels, 0, 1) * 255; }
    g.putImageData(im, 0, 0); return c;
  }
  const fog = veil([216, 212, 248], 9, 0.33, 2.7, [64, 32, 16], 0), clouds = veil([24, 20, 96], 3, 0.5, 4, [128, 32, 16], 60);

  // Lampions de la fête
  const lampion = ['#f05868', '#f8c048', '#58b8e0', '#f8f0e0'].map(col => paint(10, 13, (g, R) => { R(4, 0, 2, 2, '#584060'); ell(g, 5, 6, 3.6, 4.4, col); ell(g, 4, 5, 1.8, 2.6, shade(col, 0.5)); R(3, 1, 4, 1, '#c89040'); R(3, 11, 4, 1, '#c89040'); }));

  Object.assign(root.Art, { lampion, trees, bushes, greatTree, BUDS, houses, balcony, props, flower, bell, blade, ground, fog, clouds });
})(this);
