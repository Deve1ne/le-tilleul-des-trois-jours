// Le carnet de voyage : cuir, papier, encre. Tout est peint une fois, puis gardé.
(function (root) {
  'use strict';
  const { mk, ell, shade, rgb, outline } = root.Art, { hash, noise } = root.World, W = 384, H = 216, FOLD = 192, TOP = 17, BOTTOM = 210;
  const PAPER = ['#f4e6be', '#ecdaaa', '#dfc78f', '#cbab6e'].map(rgb);

  // Un papier jauni : des nuages très doux, quelques fibres, des bords brunis.
  function paper(g, x0, y0, w, h, seed = 0) {
    const im = g.getImageData(x0, y0, w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const edge = Math.min(x, y, w - 1 - x, h - 1 - y), n = noise((x + seed) / 31, y / 27 + seed) * 0.7 + noise((x + seed) / 7, y / 6) * 0.3, t = n * 1.5 + Math.max(0, 7 - edge) * 0.13 - 0.35 + (hash(x + seed, y) - 0.5) * 0.35;
      const c = PAPER[Math.max(0, Math.min(3, Math.round(t)))], i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(im, x0, y0);
    g.fillStyle = 'rgba(150,108,60,.28)'; for (let i = 0; i < w * h / 700; i++) g.fillRect(x0 + hash(i, seed + 3) * w | 0, y0 + hash(i, seed + 4) * h | 0, 1 + hash(i, 5) * 3 | 0, 1);
  }

  const TABS = [['Pistes', '#a83c34'], ['Rendez-vous', '#7c4c90'], ['Habitants', '#3c6c90'], ['Carte', '#4c7c3c'], ['Souvenirs', '#a87024']], books = {};
  function book(page) {
    const turn = root.Manette.keyed('E : page'), id = page + turn; if (books[id]) return books[id];
    const [c, g] = mk(W, H), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    // la couverture : cuir, couture, coins de laiton
    R(1, 13, W - 2, H - 13, '#20100c'); R(2, 14, W - 4, H - 15, '#6c3420');
    for (let y = 14; y < H - 1; y++) for (let x = 2; x < W - 2; x++) { const n = noise(x / 5, y / 5) * 0.6 + hash(x, y) * 0.4; if (n > 0.62 || n < 0.3) R(x, y, 1, 1, n > 0.6 ? '#7c4028' : '#582818'); }
    R(2, 14, W - 4, 1, '#a05c38'); R(2, 14, 1, H - 16, '#8c4c30'); R(2, H - 2, W - 4, 1, '#401c14');
    for (let x = 14; x < W - 14; x += 5) R(x, H - 4, 3, 1, '#d8a060'); for (let y = 26; y < H - 14; y += 5) { R(4, y, 1, 3, '#d8a060'); R(W - 5, y, 1, 3, '#d8a060'); }
    for (const [x, y, sx, sy] of [[2, 14, 1, 1], [W - 3, 14, -1, 1], [2, H - 2, 1, -1], [W - 3, H - 2, -1, -1]]) for (let i = 0; i < 11; i++) for (let j = 0; j < 11 - i; j++) R(x + i * sx, y + j * sy, 1, 1, i + j > 9 ? '#5c3414' : i + j > 8 ? '#fce8a0' : (i + j) % 5 === 2 ? '#c08830' : '#e0b048');
    // l'épaisseur des pages
    for (let i = 3; i > 0; i--) { R(8 - i, TOP + i, W - 16 + i * 2, BOTTOM - TOP, i % 2 ? '#b08c58' : '#e4cc98'); }
    paper(g, 8, TOP, FOLD - 8, BOTTOM - TOP, 1 + page * 40); paper(g, FOLD, TOP, W - 8 - FOLD, BOTTOM - TOP, 21 + page * 40);
    // les signets
    let x = 13; TABS.forEach(([t, col], i) => {
      const on = i === page, w = root.Art.textWidth(t) + 10, y = on ? 2 : 4; R(x - 1, y, w + 2, TOP - y, '#20100c'); R(x, y + 1, w, TOP - y + (on ? 3 : -1), on ? '#f4e6be' : col); R(x, y + 1, w, 1, on ? '#fff8e0' : shade(col, 0.4)); R(x, y + 1, 1, TOP - y - 1, on ? '#fff8e0' : shade(col, 0.25)); if (!on) R(x, TOP - 2, w, 2, shade(col, -0.35));
      root.Art.text(g, t, x + 5, y + (on ? 4 : 3), on ? '#8c2820' : '#fcecc8', on ? null : shade(col, -0.6)); x += w + 4;
    });
    root.Art.text(g, turn, W - 12 - root.Art.textWidth(turn), 5, '#e8c890', '#20100c');
    return (books[id] = c);
  }
  // Le creux de la reliure, posé par-dessus l'encre : ce qui traverse les deux pages s'y enfonce.
  function fold(g) { for (let i = -15; i < 15; i++) { const k = 1 - Math.abs(i + 0.5) / 15; g.fillStyle = `rgba(72,36,20,${(k * k * 0.42).toFixed(3)})`; g.fillRect(FOLD + i, TOP, 1, BOTTOM - TOP); } g.fillStyle = 'rgba(255,248,220,.35)'; g.fillRect(FOLD + 5, TOP, 1, BOTTOM - TOP); }
  // Une feuille qui tourne, de droite à gauche (t de 0 à 1).
  let leaf = null;
  function turn(g, t) {
    if (!leaf) { leaf = mk(176, BOTTOM - TOP); paper(leaf[1], 0, 0, 176, BOTTOM - TOP, 77); leaf = leaf[0]; }
    const a = Math.cos(t * Math.PI), w = Math.round(Math.abs(a) * 176), x = a > 0 ? FOLD : FOLD - w, lift = Math.round(Math.sin(t * Math.PI) * 5); if (w < 2) return;
    g.fillStyle = 'rgba(40,20,12,.3)'; g.fillRect(a > 0 ? x : x - 6, TOP, w + 6, BOTTOM - TOP); g.drawImage(leaf, 0, 0, 176, BOTTOM - TOP, x, TOP - lift, w, BOTTOM - TOP + lift); g.fillStyle = `rgba(72,36,20,${(0.3 * (1 - Math.abs(a))).toFixed(2)})`; g.fillRect(x, TOP - lift, w, BOTTOM - TOP + lift);
  }

  // Un tirage collé : bord blanc, ombre, un bout de papier gommé en haut.
  function photo(g, x, y, w, h, tape = true) {
    g.fillStyle = 'rgba(72,36,20,.35)'; g.fillRect(x - 1, y, w + 4, h + 4); g.fillStyle = '#fffaea'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#d8c498'; g.fillRect(x - 2, y + h + 1, w + 4, 1); g.fillRect(x + w + 1, y - 2, 1, h + 4);
    return tape ? () => { const m = x + (w >> 1); g.fillStyle = 'rgba(232,196,112,.75)'; g.fillRect(m - 8, y - 5, 16, 6); g.fillStyle = 'rgba(255,240,190,.6)'; g.fillRect(m - 8, y - 5, 16, 1); } : () => {};
  }

  const small = (w, h, draw, edge = true) => { const [c, g] = mk(w, h); draw(g, (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); }); return edge ? outline(c) : c; };
  // Le sceau de cire, à l'image du Tilleul : l'histoire de quelqu'un a trouvé sa fin.
  const wax = (r, leaf) => small(r * 2 + 3, r * 2 + 3, (g, R) => { const m = r + 1.5; ell(g, m, m, r, r, '#94201e'); ell(g, m - 0.4, m - 0.5, r - 0.9, r - 1, '#c83c34'); leaf.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') R(Math.floor(m) - (row.length >> 1) + i, Math.floor(m) - (leaf.length >> 1) + j, 1, 1, '#ffc8b0'); })); });
  const seal = wax(6.5, ['..###..', '.#####.', '#######', '.#####.', '...#...', '..###..']), sealet = wax(4, ['###', '###', '.#.']); // la silhouette du Tilleul
  // Le temps qu'il fait chaque jour : soleil, pluie, brume.
  const sky = [
    small(13, 13, (g, R) => { for (const [x, y] of [[6, 0], [6, 11], [0, 6], [11, 6], [2, 2], [10, 2], [2, 10], [10, 10]]) R(x, y, x === 6 ? 1 : x % 11 ? 1 : 2, y % 11 ? 1 : 2, '#d07c18'); ell(g, 6.5, 6.5, 3.4, 3.4, '#d07c18'); ell(g, 6.5, 6.5, 2.5, 2.5, '#f8c840'); }, false),
    small(13, 13, (g, R) => { ell(g, 6.5, 5, 5.4, 2.8, '#4c6484'); ell(g, 5.5, 3.6, 3, 2.6, '#4c6484'); ell(g, 6, 4.4, 4, 1.8, '#90a8c4'); for (const x of [3, 6, 9]) { R(x, 9, 1, 2, '#3c70b0'); R(x - 1, 11, 1, 1, '#3c70b0'); } }, false),
    small(13, 13, (g, R) => { for (const [x, y, w] of [[2, 2, 8], [0, 4, 9], [3, 6, 10], [1, 8, 8], [3, 10, 7]]) { R(x, y, w, 1, '#7c6c94'); } }, false),
  ];
  // Une fleur séchée par petit bonheur ; au crayon tant qu'on ne l'a pas trouvée.
  const HUES = ['#d84c50', '#e8a028', '#8c58b8', '#3c80b8', '#e070a0'], pressed = {};
  function flower(i, found) {
    const key = i + '/' + !!found; if (pressed[key]) return pressed[key];
    return (pressed[key] = small(17, 24, (g, R) => {
      const c = HUES[i % HUES.length], n = 5 + i % 2, lean = (i % 3) - 1; if (!found) { g.fillStyle = '#b89868'; for (let a = 0; a < 6.28; a += 0.45) g.fillRect(Math.round(8 + Math.cos(a) * 4.6), Math.round(7 + Math.sin(a) * 4.6), 1, 1); for (let y = 13; y < 23; y += 2) g.fillRect(8, y, 1, 1); return; }
      for (let y = 10; y < 23; y++) R(8 + Math.round(lean * (y - 10) / 8), y, 1, 1, '#4c6c30'); ell(g, 8 + lean + 3, 17, 2.6, 1.4, '#6c8c40'); ell(g, 8 + lean - 2, 19, 2.6, 1.4, '#587c38');
      for (let k = 0; k < n; k++) { const a = k / n * 6.283 + i; ell(g, 8.5 + Math.cos(a) * 3.6, 7.5 + Math.sin(a) * 3.4, 2.5, 2.4, shade(c, -0.18)); ell(g, 8.2 + Math.cos(a) * 3.4, 7.2 + Math.sin(a) * 3.2, 1.6, 1.5, shade(c, 0.2)); } ell(g, 8.5, 7.5, 1.8, 1.8, '#f0c848');
    }, !!found));
  }
  // La rose des vents.
  const compass = small(35, 35, (g, R) => { g.fillStyle = '#8c6c44'; for (let a = 0; a < 6.28; a += 0.12) g.fillRect(Math.round(17 + Math.cos(a) * 12), Math.round(17 + Math.sin(a) * 12), 1, 1); for (let i = 0; i < 15; i++) { const w = Math.max(0, 3 - (i >> 2)); R(17 - w, 17 - i, w, 1, '#a83c34'); R(17, 17 - i, w + 1, 1, '#6c2420'); R(17 - w, 17 + i, w, 1, '#c8a870'); R(17, 17 + i, w + 1, 1, '#8c6c44'); R(17 - i, 17 - w, 1, w, '#c8a870'); R(17 - i, 17, 1, w + 1, '#8c6c44'); R(17 + i, 17 - w, 1, w, '#c8a870'); R(17 + i, 17, 1, w + 1, '#8c6c44'); } }, false);

  Object.assign(root.Art, { HUES, book, fold, turn, photo, seal, sealet, sky, dried: flower, compass, paper });
})(this);
