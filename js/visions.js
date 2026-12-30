// Visions : un tableau par grande histoire, montré quand elle se dénoue, puis revu au générique.
// Peint en grand (x4), réduit à 384 x 156, puis ramené à peu de couleurs, comme les portraits.
(function (root) {
  'use strict';
  const { mk, rgb, shade, ell, fog, LOOKS } = root.Art, { hash, noise } = root.World, K = 4, W = 384, H = 156, INK = '#1c1024';

  const fill = (q, d, col) => { q.fillStyle = col; q.fill(new Path2D(d)); };
  const line = (q, d, col, w) => { q.strokeStyle = col; q.lineWidth = w; q.stroke(new Path2D(d)); };
  const oval = (q, x, y, a, b, col, turn = 0) => { q.fillStyle = col; q.beginPath(); q.ellipse(x, y, a, b, turn, 0, 7); q.fill(); };
  const inside = (q, d, draw) => { q.save(); q.clip(new Path2D(d)); draw(); q.restore(); };
  const fade = (q, x0, y0, x1, y1, ...stops) => { const g = q.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  const halo = (q, x, y, r, col) => { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); q.fillStyle = g; q.fillRect(x - r, y - r, r * 2, r * 2); };
  const round = (x, y, a, b = a) => `M${x - a} ${y} A${a} ${b} 0 1 1 ${x + a} ${y} A${a} ${b} 0 1 1 ${x - a} ${y} Z`;
  // Une forme cernée, éclairée d'un côté : la couleur claire dépasse de la sombre, décalée de (dx, dy).
  function lit(q, d, col, glow, dx, dy, w = 1.1) { line(q, d, INK, w * 2); fill(q, d, glow); inside(q, d, () => { q.translate(dx, dy); fill(q, d, col); }); }
  const ridge = (q, base, amp, s, seed, col) => { let d = `M0 ${H}`; for (let x = 0; x <= W; x += 3) d += ` L${x} ${base - noise(x / s + seed, seed) * amp - noise(x / s * 4, seed + 5) * amp * 0.25}`; fill(q, d + ` L${W} ${H} Z`, col); };
  const stars = (q, n, bottom) => { for (let i = 0; i < n; i++) { q.fillStyle = i % 4 ? '#a8b0f0' : '#ffffff'; q.fillRect(hash(i, 41) * W | 0, hash(i, 42) * bottom | 0, 1, 1); } };
  const grass = (q, y0, y1, n, cols, tall = 7) => { for (let i = 0; i < n; i++) { const x = hash(i, 51) * W, t = i / n, y = y0 + (y1 - y0) * t, h = tall * (0.5 + t) * (0.6 + hash(i, 52) * 0.8), b = (hash(i, 53) - 0.5) * 5; line(q, `M${x} ${y} Q${x + b * 0.2} ${y - h * 0.6} ${x + b} ${y - h}`, cols[i % cols.length], 0.9 + t * 0.5); } };

  // Quelqu'un vu de dos ou presque : `g` est la lumière qui l'ourle, [dx, dy] le côté d'où elle ne vient pas.
  function back(q, id, x, y, s, g, dx, dy, o = {}) {
    const k = LOOKS[id], coat = shade(o.coat || k.top, -0.42), hair = shade(k.hair, -0.32), skin = shade(k.skin, -0.3), b = o.wide || 1; q.save(); q.translate(x, y); q.scale(s, s);
    if (o.under) o.under();
    lit(q, `M${-21 * b} 2 C${-25 * b} -20 ${-26 * b} -44 ${-21 * b} -56 C${-17 * b} -65 -9 -67 -5 -72 L5 -72 C9 -67 ${17 * b} -65 ${21 * b} -56 C${26 * b} -44 ${25 * b} -20 ${21 * b} 2 Z`, coat, g, dx, dy);
    line(q, `M${-13 * b} -50 Q${-16 * b} -26 ${-14 * b} 0 M${12 * b} -48 Q${15 * b} -24 ${13 * b} 0`, shade(coat, -0.4), 1.2);
    if (o.over) o.over(coat);
    if (!o.hood) { lit(q, round(-11.5, -82, 2.6, 3.6) + round(11.5, -82, 2.6, 3.6), skin, g, dx, dy, 0.7); lit(q, 'M-12 -84 C-13 -99 13 -99 12 -84 C12 -76 8 -70 0 -70 C-8 -70 -12 -76 -12 -84 Z', o.bald ? skin : hair, g, dx, dy); if (!o.bald) line(q, 'M-6 -93 Q-9 -82 -6 -73 M0 -95 Q-1 -82 0 -71 M6 -93 Q9 -82 6 -73', shade(hair, -0.35), 0.8); }
    if (o.top) o.top(hair, coat); q.restore();
  }

  const PAINT = {
    // La route au matin : il la serre contre lui, et les onze moules sont rangés sur le muret.
    fer(q) {
      q.fillStyle = fade(q, 0, 0, 0, 112, '#4858b8', '#9c78c0', '#f49c94', '#ffd48c', '#fff0b8'); q.fillRect(0, 0, W, H); halo(q, 244, 84, 130, 'rgba(255,240,170,.85)'); oval(q, 244, 86, 17, 17, '#fffbe0');
      for (const [x, y, a] of [[60, 26, 44], [150, 40, 34], [318, 22, 52], [352, 48, 30]]) for (let i = 0; i < 5; i++) oval(q, x + (i - 2) * a * 0.36, y + hash(i, x) * 4, a * 0.34, 3.4, i % 2 ? '#ffd0b0' : '#f8b0b0');
      ridge(q, 96, 34, 46, 2, '#a878b0'); ridge(q, 104, 22, 30, 7, '#7c64a0'); ridge(q, 112, 12, 22, 4, '#4c7468');
      fill(q, `M0 108 Q190 98 ${W} 108 L${W} ${H} L0 ${H} Z`, '#5c8c40'); fill(q, `M226 103 L262 103 C250 118 200 128 176 ${H} L20 ${H} C90 124 210 122 226 103 Z`, '#e8b468'); fill(q, `M238 103 L262 103 C250 118 200 128 176 ${H} L120 ${H} C150 124 226 122 238 103 Z`, '#fcd890');
      grass(q, 106, 150, 330, ['#40702c', '#7cac44', '#a8cc58', '#345c30']);
      { q.save(); q.translate(276, 101); q.scale(0.5, 0.5); lit(q, 'M-20 -14 L20 -14 L17 0 L-17 0 Z', '#6c3c30', '#f8c078', -1.6, 1.6); lit(q, 'M-19 -14 C-19 -40 19 -40 19 -14 Z', '#a894a0', '#fff0d0', -2, 2); for (const x of [-11, 11]) { oval(q, x, 1, 7, 7, INK); oval(q, x, 1, 4.6, 4.6, '#a86c40'); } q.restore(); } // la carriole, place vide
      // elle d'abord, puis lui, puis ses bras à lui par-dessus
      back(q, 'maelle', 112, 146, 0.98, '#ffe8b0', -2.4, 1.4, { wide: 0.72, top: hair => { lit(q, round(-3, -99, 6.6, 6), hair, '#fff0a0', -1.6, 1.2); line(q, 'M-12 -88 Q0 -98 12 -88', '#d04060', 2.4); } });
      back(q, 'bastien', 84, 150, 1.16, '#ffd898', -2.4, 1.4, { bald: 1, wide: 1.1, over: coat => { lit(q, 'M10 -61 C18 -64 28 -60 34 -56 L32 -45 C26 -48 20 -46 14 -42 Z', shade(LOOKS.bastien.top, -0.36), '#ffd8a0', -0.6, 2); lit(q, 'M33 -57 C38 -59 44 -57 44 -52 C44 -47 38 -44 32 -46 Z', '#a86c48', '#ffe0b0', -1, 1.8); line(q, 'M37 -57 L38 -47 M41 -56 L41.6 -48', '#744028', 0.8); line(q, 'M-15 -58 Q-4 -34 9 -4 M14 -58 Q2 -36 -10 -4', '#4c2c28', 3); }, top: () => { fill(q, 'M9 -80 C14 -78 15 -70 9 -68 C4 -68 2 -72 4 -75 Z', '#54301c'); } });
      const top = 124; fill(q, `M150 ${top} L${W} ${top - 3} L${W} ${H} L150 ${H} Z`, '#584468'); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 150 + i * 28 - (r % 2) * 14, y = top + 3 + r * 11, d = `M${Math.max(151, x + 1)} ${y + 1} L${x + 26} ${y} L${x + 26} ${y + 9} L${Math.max(151, x + 1)} ${y + 9} Z`; if (x > 128) lit(q, d, ['#a08ca0', '#8c7894', '#b09ca4'][(i + r) % 3], '#f8dcb8', 1, 1.4, 0.6); }
      fill(q, `M146 ${top - 3} L${W} ${top - 6} L${W} ${top} L146 ${top + 3} Z`, '#f4d8b0'); line(q, `M146 ${top + 3} L${W} ${top}`, '#4c3454', 1.2);
      let x = 154; for (let i = 0; i < 11; i++) { const w = 9 + i * 2.35, h = 5.5 + i * 1.25, y = top - 4 - i * 0.12, d = `M${x} ${y - h} L${x + w} ${y - h} L${x + w * 0.88} ${y} L${x + w * 0.12} ${y} Z`; oval(q, x + w / 2, y + 0.6, w * 0.52, 1.6, 'rgba(60,24,60,.5)'); lit(q, d, '#2c2838', '#c88c74', -1.2, 1); oval(q, x + w / 2, y - h, w / 2 + 0.8, 1.5 + i * 0.16, INK); oval(q, x + w / 2, y - h, w / 2, 1 + i * 0.14, '#686078'); line(q, `M${x + w * 0.55} ${y - h - 0.6} L${x + w * 0.95} ${y - h - 0.2}`, '#fff4c8', 0.9); line(q, `M${x + w * 0.24} ${y - h * 0.75} L${x + w * 0.28} ${y - h * 0.25}`, '#7c84a8', 0.9); x += w + 1.6; }
    },
    // Le banc du lac : elle à un bout, lui à l'autre, et une place entre eux.
    chant(q) {
      q.fillStyle = fade(q, 0, 0, 0, 84, '#0c1048', '#1c2870', '#34489c', '#6078c0'); q.fillRect(0, 0, W, H); stars(q, 90, 62); halo(q, 192, 36, 110, 'rgba(190,205,255,.55)'); oval(q, 192, 36, 21, 21, '#fff8dc'); oval(q, 185, 31, 4, 3, '#ece0c0'); oval(q, 199, 42, 5.5, 4, '#ece0c0'); oval(q, 196, 27, 2.4, 2, '#ece0c0');
      ridge(q, 80, 26, 40, 11, '#2c3c80'); ridge(q, 84, 14, 18, 3, '#182858');
      q.fillStyle = fade(q, 0, 82, 0, 140, '#4468ac', '#1c4480', '#102858'); q.fillRect(0, 82, W, 74); for (let i = 0; i < 70; i++) { const y = 84 + hash(i, 61) * 44, x = hash(i, 62) * W; line(q, `M${x} ${y} l${6 + hash(i, 63) * 16} 0`, i % 2 ? '#5c84c4' : '#14306c', 0.9); }
      for (let y = 84; y < 132; y += 2.4) { const w = 5 + hash(y | 0, 64) * 15; line(q, `M${192 - w + (hash(y | 0, 65) - 0.5) * 8} ${y} l${w * 2} 0`, y < 98 ? '#fff8dc' : '#c8d4f8', 1.1); }
      fill(q, `M0 124 Q190 112 ${W} 126 L${W} ${H} L0 ${H} Z`, '#14303c'); grass(q, 120, 152, 260, ['#0c2430', '#1c4c48', '#2c6450', '#102c38'], 6);
      const moon = '#b8c8ff';
      back(q, 'odile', 140, 146, 0.88, moon, -2, 1.8, { coat: '#6c74b8', wide: 0.95, over: () => { lit(q, 'M-24 -42 C-24 -60 -10 -68 0 -68 C10 -68 24 -60 24 -42 L0 -16 Z', '#74549c', '#e0c8ff', -2, 2); line(q, 'M-14 -50 L0 -22 L14 -50 M-7 -58 L0 -42 L7 -58', '#9c78c4', 1); }, top: hair => lit(q, round(0, -98, 7, 6.4), hair, '#ffffff', -1.8, 1.4) });
      back(q, 'tibere', 246, 146, 0.94, moon, 2, 1.8, { over: () => { line(q, 'M-20 -62 Q0 -30 20 -20', '#c89830', 2.2); }, top: () => { lit(q, 'M-16 -88 C-18 -104 16 -106 17 -90 C10 -84 -8 -84 -16 -88 Z', '#5038a0', '#c0b0ff', 2, 2); fill(q, 'M13 -92 C24 -98 28 -106 26 -112 C18 -108 12 -100 11 -92 Z', INK); fill(q, 'M14 -93 C22 -98 26 -104 25.4 -109 C19 -106 14 -100 13 -93 Z', '#ffe060'); } });
      { q.save(); q.translate(262, 122); q.rotate(0.62); lit(q, 'M-3 -62 L3 -62 L4 -20 L-4 -20 Z', '#5c3420', '#d8b0a0', 1, 1); lit(q, 'M-4 -62 L4 -62 L10 -72 L4 -74 Z', '#5c3420', '#e0c0b0', 1, 1); lit(q, 'M0 -26 C16 -22 19 2 11 12 C5 18 -5 18 -11 12 C-19 2 -16 -22 0 -26 Z', '#9c5828', '#ffd8a0', 1.6, 1.8); oval(q, 0, -4, 4.4, 4.4, '#381c18'); line(q, 'M-1.4 -60 L-1.4 10 M1.4 -60 L1.4 10', '#f0d8a8', 0.5); q.restore(); }
      for (const y of [116, 127]) lit(q, `M104 ${y} L280 ${y} L280 ${y + 7.5} L104 ${y + 7.5} Z`, '#5c3c38', '#a8a0d0', 0, 1.6); for (const x of [112, 188, 264]) lit(q, `M${x} 112 L${x + 7} 112 L${x + 7} 156 L${x} 156 Z`, '#44282c', '#9890c8', -1.4, 1);
      for (let i = 0; i < 26; i++) { const x = i < 14 ? hash(i, 66) * 70 : W - hash(i, 66) * 74, h = 26 + hash(i, 67) * 40, b = (hash(i, 68) - 0.5) * 14; line(q, `M${x} ${H} Q${x} ${H - h * 0.6} ${x + b} ${H - h}`, i % 3 ? '#081830' : '#103440', 1.8); if (i % 3 === 0) line(q, `M${x + b} ${H - h - 9} L${x + b * 0.96} ${H - h}`, '#40242c', 3.6); }
    },
    // En haut de la tour : la cloche, la corde neuve, et le village qui lève la tête.
    cloche(q) {
      q.fillStyle = fade(q, 0, 0, 0, 120, '#1c1c5c', '#40388c', '#8858a4', '#e08c98', '#ffc894'); q.fillRect(0, 0, W, H); stars(q, 60, 50);
      ridge(q, 108, 28, 44, 9, '#54408c'); ridge(q, 120, 16, 26, 5, '#34306c');
      for (let i = 0; i < 22; i++) { const x = 84 + hash(i, 71) * 216, y = 122 + hash(i, 72) * 26, w = 9 + hash(i, 73) * 7; fill(q, `M${x - w / 2} ${y} l${w / 2} ${-w * 0.5} l${w / 2} ${w * 0.5} l0 9 l${-w} 0 Z`, i % 2 ? '#4c2858' : '#3c2454'); fill(q, `M${x - w / 2} ${y} l${w / 2} ${-w * 0.5} l${w / 2} ${w * 0.5}`, i % 2 ? '#a04c6c' : '#5c50a0'); q.fillStyle = '#ffd870'; q.fillRect(x - 1.5, y + 3, 3, 3); }
      for (let i = 0; i < 26; i++) oval(q, 70 + hash(i, 74) * 250, 140 + hash(i, 75) * 16, 26, 4, 'rgba(220,200,240,.22)');
      const stone = (x, y, w, h, i) => lit(q, `M${x + 0.8} ${y + 0.8} L${x + w - 0.8} ${y + 0.8} L${x + w - 0.8} ${y + h - 0.8} L${x + 0.8} ${y + h - 0.8} Z`, ['#54487c', '#4c4070', '#5c5088'][i % 3], x < 190 ? '#c08ca0' : '#8878a8', x < 190 ? -1.4 : 1, 1.2, 0.7);
      const arch = `M0 0 L${W} 0 L${W} ${H} L304 ${H} L304 64 C304 14 80 14 80 64 L80 ${H} L0 ${H} Z`; fill(q, arch, '#2c2050'); inside(q, arch, () => { for (let r = 0; r < 12; r++) for (let i = 0; i < 16; i++) stone(i * 27 - (r % 2) * 13, r * 13.5, 27, 13.5, i * 3 + r * 5 + (hash(i, r) * 3 | 0)); }); line(q, `M80 ${H} L80 64 C80 14 304 14 304 64 L304 ${H}`, '#140c30', 4); line(q, 'M83 156 L83 66 C83 20 300 20 301 66', '#f0b0a0', 1.1);
      lit(q, `M52 14 L332 14 L332 25 L52 25 Z`, '#643c34', '#d89878', 0, 1.8); for (let i = 0; i < 9; i++) line(q, `M${60 + i * 31} ${18 + i % 3 * 2} l20 0`, '#48282c', 0.9);
      q.save(); q.translate(204, 22); q.rotate(-0.24); lit(q, 'M-6 -2 L6 -2 L6 10 L-6 10 Z', '#54443c', '#e0c090', -1.4, 1); q.save(); q.translate(0, 80); q.rotate(0.5); line(q, 'M0 -14 L0 10', '#40302c', 4); oval(q, 0, 14, 7, 7.6, INK); oval(q, 0, 14, 5.8, 6.4, '#80604c'); oval(q, -2, 12, 2, 2.2, '#e8c890'); q.restore();
      const bell = 'M-10 8 C-26 10 -30 28 -32 48 C-34 64 -40 72 -46 80 L46 80 C40 72 34 64 32 48 C30 28 26 10 10 8 Z'; line(q, bell, INK, 3); q.fillStyle = fade(q, -44, 0, 44, 0, '#8c4420', '#f0b040', '#fff0a0', '#e09030', '#94481c', '#5c2818'); q.fill(new Path2D(bell)); oval(q, 0, 80, 46, 6, INK); oval(q, 0, 79.4, 43, 4.4, '#54281c'); line(q, 'M-32 50 Q0 56 32 50 M-31 45 Q0 51 31 45 M-41 72 Q0 80 41 72', '#7c3c1c', 1.4); line(q, 'M-31 47 Q0 53 31 47', '#fff0b0', 0.8); q.restore();
      line(q, 'M137 25 C134 60 142 80 139 156', INK, 4.4); line(q, 'M137 25 C134 60 142 80 139 156', '#f0dca0', 2.6); for (let i = 0; i < 28; i++) line(q, `M${135.4 + Math.sin(i / 5) * 1.6} ${28 + i * 4.6} l3 1.8`, '#a87840', 0.7);
      back(q, 'anselme', 128, 162, 0.98, '#ffc0a0', -2.4, 1.6, { hood: 1, wide: 1.05, over: coat => { for (const d of ['M-19 -58 C-22 -70 -8 -92 6 -100 L12 -93 C4 -82 -2 -70 -4 -58 Z', 'M20 -56 C26 -68 24 -80 16 -86 L10 -79 C14 -72 12 -64 8 -56 Z']) lit(q, d, coat, '#ffc0a0', -2, 1.6); lit(q, round(9, -99, 4.6, 5) + round(13, -84, 4.6, 5), '#b8805c', '#ffd8b0', -1.4, 1); }, top: (h, coat) => { lit(q, 'M-14 -66 C-18 -84 -12 -101 1 -101 C14 -100 17 -84 13 -66 C6 -61 -8 -61 -14 -66 Z', coat, '#ffc8a8', -2.4, 1.8); line(q, 'M1 -99 Q-3 -82 0 -64', shade(coat, -0.35), 1); } });
    },
    // La clairière : onze lucioles, et deux visages éclairés par en dessous.
    lucioles(q) {
      q.fillStyle = fade(q, 0, 0, 0, H, '#081028', '#0c2038', '#143c40', '#102c30'); q.fillRect(0, 0, W, H); stars(q, 26, 22);
      for (const [n, col, w] of [[17, '#0c2c3c', 9], [11, '#081c30', 14]]) for (let i = 0; i < n; i++) { const x = (i + hash(i, n) * 0.8) * W / n, t = w * (0.7 + hash(i, n + 1) * 0.7); fill(q, `M${x - t * 0.8} 132 Q${x - t * 0.4} 70 ${x - t * 0.45} 0 L${x + t * 0.45} 0 Q${x + t * 0.4} 70 ${x + t * 0.8} 132 Z`, col); }
      for (let i = 0; i < 40; i++) oval(q, hash(i, 81) * W, hash(i, 82) * 26 - 4, 24, 11, i % 3 ? '#06182c' : '#0c2834');
      halo(q, 192, 96, 150, 'rgba(190,230,90,.5)'); halo(q, 192, 100, 70, 'rgba(255,246,150,.65)'); fill(q, `M0 122 Q190 110 ${W} 124 L${W} ${H} L0 ${H} Z`, '#184428'); halo(q, 192, 128, 90, 'rgba(200,230,90,.55)'); grass(q, 118, 154, 420, ['#0c3020', '#2c6c30', '#78a838', '#14402c', '#a8cc48']);
      const glow = '#fff0a0', kneel = (id, x, dir, s, o) => { const k = LOOKS[id], skin = shade(k.skin, -0.08); q.save(); q.translate(x, 144); q.scale(s * dir, s);
        lit(q, 'M-38 4 C-40 -14 -30 -30 -19 -42 C-17 -54 -8 -60 2 -58 C12 -56 14 -44 12 -34 C20 -24 24 -10 24 4 Z', shade(k.top, -0.34), shade(k.top, 0.35), -3, -1.6); if (k.apron) lit(q, 'M9 -44 C16 -30 25 -12 25 4 L4 4 C4 -14 4 -32 4 -46 Z', shade(k.apron, -0.25), glow, -2.4, -1);
        lit(q, 'M-6 -50 C-2 -38 10 -30 26 -31 C31 -31 31 -24 26 -23 C10 -20 -8 -28 -14 -42 Z', shade(k.top, -0.22), glow, 0, -2.6); lit(q, round(29, -27, 5, 4), skin, glow, -1, -1.4);
        q.translate(4, -56); q.rotate(0.2); lit(q, 'M-5 4 L6 4 L5 -8 L-5 -8 Z', shade(k.skin, -0.3), glow, -1, -1, 0.7); if (o.behind) o.behind(k);
        lit(q, 'M-11 -20 C-11 -33 10 -34 12 -22 C12 -19 14.6 -16 15.4 -14 C15.6 -12.6 13 -12.4 13 -11.4 C13 -8 13 -5 9 -4 C2 -3 -8 -6 -11 -20 Z', skin, glow, -2, -2.4); line(q, 'M6.4 -16.4 Q9 -14.6 11.4 -16.2', INK, 1.1); line(q, 'M6 -21.4 Q9 -22.8 11.8 -21', shade(k.hair, -0.4), 1); line(q, 'M9.4 -8.6 Q11.4 -7.4 12.8 -8.8', '#8c3c34', 0.9); oval(q, 7, -11.6, 2.2, 1.4, 'rgba(240,90,80,.45)'); o.hair(k); q.restore(); };
      kneel('rosalie', 136, 1, 1.12, { behind: k => lit(q, 'M-12 -26 C-22 -14 -20 4 -13 14 C-6 10 -3 0 -4 -14 Z', shade(k.hair, -0.25), '#f08050', -2, -1), hair: k => { fill(q, 'M-12 -22 C-10 -8 -6 -6 -2 -8 C0 -14 2 -20 4 -26 Z', shade(k.hair, -0.2)); lit(q, 'M-14 -20 C-17 -40 12 -42 13 -25 C4 -27 -6 -25 -14 -20 Z', '#287c48', '#c0f090', -1.4, -1.8); for (const [x, y] of [[-7, -29], [0, -33], [6, -29], [-10, -23]]) oval(q, x, y, 1.1, 1.1, '#e8f4c0'); } });
      kneel('lison', 240, -1, 0.84, { behind: () => 0, hair: k => { lit(q, 'M-13 -14 C-18 -38 8 -42 13 -25 C8 -27 3 -27 1 -22 C-2 -16 -6 -12 -13 -14 Z', shade(k.hair, -0.2), '#ffb060', -2, -1.6); for (let i = 0; i < 4; i++) lit(q, round(-11 - i * 0.6, -8 + i * 6.4, 4, 3.8), shade(k.hair, -0.15), '#ffc070', -1.4, -1, 0.7); oval(q, -11, -11, 3, 2.4, '#e83c50'); } });
      { const jar = 'M178 106 C178 101 182 100 183 97 L203 97 C204 100 208 101 208 106 L208 130 C208 135 178 135 178 130 Z'; line(q, jar, INK, 2.4); fill(q, jar, 'rgba(244,255,180,.55)'); inside(q, jar, () => { halo(q, 193, 116, 22, 'rgba(255,255,210,.9)'); }); line(q, 'M181 107 L181 128', '#ffffff', 1.4); line(q, 'M205 106 L205 129', 'rgba(255,255,255,.6)', 0.8); lit(q, 'M182 91 L204 91 L204 97 L182 97 Z', '#a87440', '#ffe8a0', 0, -1.6); }
      for (const [x, y, a] of [[24, 150, 20], [362, 148, 22], [330, 156, 14]]) for (let i = 0; i < 7; i++) line(q, `M${x} ${y + 6} Q${x + (i - 3) * a * 0.24} ${y - a * 1.1} ${x + (i - 3) * a * 0.55} ${y - a * (1.1 - Math.abs(i - 3) * 0.22)}`, i % 2 ? '#04141c' : '#082428', 2.6);
    },
    // La barrière du potager : ses mains posées bien à plat, le bateau au milieu.
    maison(q) {
      q.fillStyle = fade(q, 0, 0, 0, 90, '#58a8e8', '#a0d8f0', '#f0f4c8'); q.fillRect(0, 0, W, H); for (const [x, y, a] of [[70, 18, 40], [300, 26, 52]]) for (let i = 0; i < 6; i++) oval(q, x + (i - 2.5) * a * 0.3, y - (i % 2) * 5, a * 0.26, 7, i % 2 ? '#ffffff' : '#e8f4f8');
      ridge(q, 62, 18, 40, 6, '#74b888'); for (let i = 0; i < 34; i++) { const x = hash(i, 91) * W, y = 56 + hash(i, 92) * 12, r = 12 + hash(i, 93) * 9; oval(q, x, y, r, r * 0.86, '#2c6440'); oval(q, x - r * 0.2, y - r * 0.24, r * 0.72, r * 0.56, i % 2 ? '#58a040' : '#489048'); oval(q, x - r * 0.3, y - r * 0.4, r * 0.4, r * 0.26, '#a0d058'); }
      fill(q, `M0 72 L${W} 72 L${W} ${H} L0 ${H} Z`, '#78b040'); for (let r = 0; r < 4; r++) { const y = 82 + r * 13; fill(q, `M0 ${y} L${W} ${y - 2} L${W} ${y + 6 + r} L0 ${y + 8 + r} Z`, '#8c5c34'); line(q, `M0 ${y} L${W} ${y - 2}`, '#c08c50', 1.4); for (let i = 0; i < 15; i++) { const x = i * 28 + (r % 2) * 13 + hash(i, r) * 5, s = 0.62 + r * 0.16; if (r === 3 && i % 2) continue; oval(q, x, y + 1, 9 * s, 7 * s, '#24582c'); oval(q, x - 0.6, y - 0.6, 7.6 * s, 5.8 * s, '#58ac48'); oval(q, x - 1, y - 1.6, 4.4 * s, 3.4 * s, '#b8e870'); line(q, `M${x} ${y + 4 * s} L${x} ${y - 5 * s}`, '#e0f8a8', 0.7); } }
      // Hélène, en arrière, n'a pas lâché le portillon
      const front = (id, x, y, s, o) => { const k = LOOKS[id]; q.save(); q.translate(x, y); q.scale(s, s); if (o.behind) o.behind(k); lit(q, 'M-17 6 C-20 -20 -21 -36 -16 -46 C-12 -52 -6 -53 -4 -58 L4 -58 C6 -53 12 -52 16 -46 C21 -36 20 -20 17 6 Z', k.top, shade(k.top, 0.45), 2, 1.8); if (o.over) o.over(k);
        lit(q, 'M-11 -70 C-12 -86 12 -86 11 -70 C11 -60 5 -54 0 -54 C-5 -54 -11 -60 -11 -70 Z', k.skin, '#fff0d0', 1.6, 1.4); line(q, 'M-7 -66.6 Q-4.6 -64.8 -2.4 -66.4 M2.4 -66.4 Q4.6 -64.8 7 -66.6', INK, 1.2); line(q, o.brow || 'M-7.4 -71.6 L-2.6 -72.4 M2.6 -72.4 L7.4 -71.6', shade(k.hair, -0.4), 1); line(q, 'M-0.4 -64 L0.6 -62.4', shade(k.skin, -0.4), 0.8); line(q, o.mouth || 'M-2 -58.8 L2.2 -58.8', '#94443c', 1); for (const e of [-6, 6]) oval(q, e, -61.8, 1.9, 1.2, 'rgba(240,100,90,.35)'); o.hair(k); q.restore(); };
      front('helene', 312, 124, 0.86, { behind: k => fill(q, 'M-13 -72 C-16 -56 -17 -40 -12 -30 L12 -30 C15 -44 15 -60 13 -72 Z', shade(k.hair, -0.35)), over: () => { lit(q, 'M-18 -38 C-16 -52 -6 -54 0 -50 C6 -54 16 -52 18 -38 L0 -20 Z', '#94a884', '#d8e8c0', 1.8, 1.6); }, hair: k => { lit(q, 'M-13 -64 C-17 -92 16 -92 13 -64 C12 -72 6 -78 -1 -79 C-7 -77 -11 -72 -13 -64 Z', k.hair, '#b88058', 1.6, 1.6); } });
      front('mathis', 226, 138, 0.92, { hair: k => lit(q, 'M-13 -68 C-19 -78 -14 -86 -16 -92 C-9 -88 -6 -94 -4 -98 C-1 -92 6 -94 9 -96 C10 -90 17 -84 14 -67 C11 -74 8 -76 5 -80 C2 -75 -2 -76 -4 -80 C-7 -75 -11 -74 -13 -68 Z', k.hair, '#f0a058', 1.6, 1.6), mouth: 'M-2.6 -59 Q0 -57.6 2.8 -59.2', brow: 'M-7.4 -71 L-2.6 -72.8 M2.6 -72.8 L7.4 -71' });
      const wood = '#b47844', sun = '#ffe0a0'; for (let i = 0; i < 17; i++) { const x = 28 + i * 21; if (x > 350) break; lit(q, `M${x} ${H} L${x} 104 L${x + 6} 97 L${x + 12} 104 L${x + 12} ${H} Z`, i % 2 ? wood : '#a86c3c', sun, 1.8, 1.4); line(q, `M${x + 5} 112 L${x + 5} 150`, '#80502c', 0.8); }
      for (const y of [108, 136]) { lit(q, `M20 ${y} L364 ${y} L364 ${y + 9} L20 ${y + 9} Z`, '#c08850', '#fff0b8', 0, 2); for (let i = 0; i < 16; i++) { oval(q, 34 + i * 21, y + 5.4, 1.2, 1.2, '#5c3820'); } }
      { q.save(); q.translate(192, 107); q.scale(1.3, 1.3); lit(q, 'M-15 -9 L16 -10 L10 0 L-10 0 Z', '#c84c38', '#ffb080', 1.4, 1.4); line(q, 'M0 -10 L1.4 -34', INK, 3); line(q, 'M0 -10 L1.4 -34', '#c89058', 1.5); lit(q, 'M2.6 -32 C12 -28 14 -20 13 -13 L2 -12.4 Z', '#f0e8d0', '#ffffff', 1.4, 1); lit(q, 'M-1 -29 L-10 -13 L-1 -12.6 Z', '#d8d0c0', '#ffffff', 1, 1); line(q, 'M4 -24 L10 -23 M4 -19 L11 -18', '#b8a890', 0.7); q.restore(); } // une chemise a servi de voile
      lit(q, 'M203 106 C208 101 216 101 219 105 L219 110 L204 110 Z', LOOKS.mathis.skin, '#fff0d0', 1, 1); lit(q, 'M232 104 C238 101 246 102 249 106 L248 111 L233 111 Z', '#f4ecdc', '#ffffff', 1, 1); line(q, 'M236 102 L235 110 M241 102 L240 110 M245 103 L244 110', '#b8a898', 0.8); // un bandage
      back(q, 'gaspard', 92, 172, 1.3, '#ffe8b0', 2.6, 2, { wide: 1.12, over: coat => { lit(q, 'M14 -58 C26 -58 36 -54 42 -50 L41 -41 C32 -43 24 -42 14 -40 Z', coat, '#ffe0a0', 1, 2); lit(q, 'M41 -51 C48 -53 56 -52 59 -49 C60 -45 56 -43 41 -42 Z', '#d08c60', '#ffe8c8', 0.6, 1.6); line(q, 'M50 -51.4 L52 -44 M54 -51 L56 -44.4', '#8c5438', 0.8); lit(q, 'M-15 -58 C-26 -58 -34 -54 -38 -50 L-37 -41 C-30 -43 -22 -42 -14 -40 Z', coat, '#ffe0a0', 1, 2); lit(q, 'M-37 -51 C-44 -53 -52 -52 -55 -49 C-56 -45 -52 -43 -37 -42 Z', '#d08c60', '#ffe8c8', 0.6, 1.6); line(q, 'M-46 -51.4 L-48 -44 M-50 -51 L-52 -44.4', '#8c5438', 0.8); }, top: hair => { lit(q, 'M-13 -78 C-20 -90 -14 -96 -15 -102 C-8 -97 -6 -102 -3 -106 C0 -99 7 -101 11 -103 C10 -97 18 -92 13 -78 C12 -72 6 -69 0 -69 C-6 -69 -12 -72 -13 -78 Z', shade(hair, 0.12), '#ffb868', 2, 1.8); line(q, 'M-7 -96 Q-9 -84 -6 -73 M0 -98 Q-1 -84 1 -72 M7 -95 Q9 -84 6 -73', shade(hair, -0.35), 0.9); } });
    },
    // Le cimetière : les deux bouts de la corde, posés l'un contre l'autre.
    page(q) {
      q.fillStyle = fade(q, 0, 0, 0, 110, '#0c0c3c', '#1c2064', '#3c3c8c', '#7468b0'); q.fillRect(0, 0, W, H); stars(q, 80, 70); halo(q, 352, 28, 70, 'rgba(200,205,255,.4)'); inside(q, round(352, 28, 13) + ' M400 0', () => { oval(q, 352, 28, 13, 13, '#fff8dc'); oval(q, 345, 25, 12.4, 12.4, '#343c88'); });
      ridge(q, 104, 26, 42, 13, '#2c2c70'); fill(q, 'M58 112 L58 42 L54 42 L78 12 L102 42 L98 42 L98 112 Z', '#1c1c54'); fill(q, 'M69 46 C69 34 87 34 87 46 L87 62 L69 62 Z', '#ffd070'); fill(q, 'M72 58 C73 48 75 44 78 44 C81 44 83 48 84 58 Z', '#7c4420'); // là-haut, la cloche attend
      for (let i = 0; i < 24; i++) oval(q, hash(i, 101) * W, 108 + hash(i, 102) * 14, 40, 5, 'rgba(180,170,230,.2)');
      fill(q, `M0 116 Q190 106 ${W} 118 L${W} ${H} L0 ${H} Z`, '#1c3c4c'); halo(q, 192, 134, 120, 'rgba(255,180,80,.4)');
      for (const [x, y, s] of [[28, 122, 0.6], [350, 120, 0.7], [300, 116, 0.45]]) { q.save(); q.translate(x, y); q.scale(s, s); lit(q, 'M-14 4 L-14 -26 C-14 -40 14 -40 14 -26 L14 4 Z', '#40447c', '#8c90c8', -1.6, 1.6); q.restore(); }
      grass(q, 116, 152, 330, ['#143040', '#2c5c54', '#5c7c48', '#183848', '#8c8c4c']);
      lit(q, 'M154 142 L154 88 C154 62 230 62 230 88 L230 142 Z', '#5c5c84', '#e8c8a0', 0, -2.2, 1.4); line(q, 'M160 138 L160 90 C160 70 224 70 224 90 L224 138', '#40406c', 1); q.fillStyle = '#2c2850'; q.font = 'bold 13px Georgia, serif'; q.textAlign = 'center'; q.fillText('ARMAND', 192.6, 97.6); q.fillStyle = '#f0d8b0'; q.fillText('ARMAND', 192, 97); line(q, 'M174 103 L210 103', '#2c2850', 1);
      lit(q, 'M144 141 L240 141 L244 149 L140 149 Z', '#6c6890', '#ffdca0', 0, 1.8);
      const cord = (d, end) => { line(q, d, INK, 6); line(q, d, '#98949c', 4); q.save(); q.setLineDash([1.3, 2.1]); line(q, d, '#d8cca8', 3.4); q.restore(); for (let i = -2; i < 3; i++) line(q, `M${end[0]} ${end[1]} l${end[2] * (4 + i % 2)} ${i * 1.3}`, '#e8dcb8', 0.8); };
      cord('M150 140 C158 128 166 142 172 135 C176 131 180 134 185 134', [185, 134, 1]); cord('M236 140 C230 126 220 142 212 135 C208 131 204 133 199 133', [199, 133, -1]);
      { q.save(); q.translate(262, 146); lit(q, 'M-8 0 L-8 -17 L8 -17 L8 0 Z', '#ffc850', '#fff8d0', 1.4, 1.4); line(q, 'M-8 -17 L-8 0 M8 -17 L8 0 M0 -17 L0 0', '#3c2430', 1.4); lit(q, 'M-10 -17 L-5 -23 L5 -23 L10 -17 Z', '#4c3448', '#c89868', 1, 1); lit(q, 'M-10 0 L10 0 L10 3 L-10 3 Z', '#4c3448', '#c89868', 0, 1); line(q, 'M-5 -23 C-5 -31 5 -31 5 -23', '#3c2430', 1.6); halo(q, 0, -8, 44, 'rgba(255,220,120,.55)'); q.restore(); }
      { q.save(); q.translate(196, 152); q.rotate(-0.06); lit(q, 'M-22 -5 L18 -6 L21 -3 L17 -1 L22 2 L18 5 L-24 6 Z', '#e8d8a8', '#fffbe0', -1, 1); for (let i = 0; i < 3; i++) line(q, `M-18 ${-2 + i * 2.6} l${30 - i * 7} -0.5`, '#5c4458', 0.7); q.restore(); } // la page arrachée
      const lamp = '#ffc880'; back(q, 'anselme', 98, 160, 1.06, lamp, -2.6, 0.6, { hood: 1, over: () => line(q, 'M-22 -28 Q0 -22 22 -28', '#a89858', 2.4), top: (h, coat) => { lit(q, 'M-14 -66 C-18 -84 -12 -101 0 -101 C13 -101 18 -84 13 -66 C6 -61 -8 -61 -14 -66 Z', coat, lamp, -2.6, 0.6); line(q, 'M0 -99 Q-3 -82 0 -64', shade(coat, -0.35), 1); } });
      back(q, 'philemon', 314, 162, 1.04, lamp, 2.6, 0.6, { wide: 0.92, top: () => { lit(q, 'M-19 -88 C-10 -84 10 -84 19 -88 L19 -92 L-19 -92 Z', '#2c2848', lamp, 2, 0.8); lit(q, 'M-12 -91 L-13 -114 C-6 -117 6 -117 13 -114 L12 -91 Z', '#343054', lamp, 2.4, 0.8); line(q, 'M-12 -94 L12 -94', '#c89830', 3); } });
    },
    // Le cimetière, une heure du matin : une lanterne levée entre deux pierres.
    anis(q) {
      q.fillStyle = fade(q, 0, 0, 0, 110, '#080c30', '#182058', '#30387c', '#5c5c9c'); q.fillRect(0, 0, W, H); stars(q, 90, 74); halo(q, 40, 26, 60, 'rgba(200,205,255,.35)'); inside(q, round(40, 26, 11) + ' M400 0', () => { oval(q, 40, 26, 11, 11, '#fff8dc'); oval(q, 46, 23, 10.6, 10.6, '#2c3478'); });
      ridge(q, 106, 24, 42, 12, '#20245c'); fill(q, 'M292 116 L296 88 L304 88 L308 116 Z', '#141a48'); for (const [x, y, r] of [[300, 58, 30], [276, 70, 20], [324, 70, 20], [300, 80, 26]]) oval(q, x, y, r, r * 0.8, '#141a48'); // le Tilleul, au loin
      fill(q, `M0 116 Q190 106 ${W} 118 L${W} ${H} L0 ${H} Z`, '#183448'); halo(q, 196, 88, 130, 'rgba(255,190,90,.45)'); grass(q, 116, 154, 330, ['#143040', '#2c5c54', '#5c7c48', '#183848', '#8c8c4c']);
      for (const [x, name, side] of [[112, 'LOUIS', 1.8], [272, 'PAUL', -1.8]]) { lit(q, `M${x - 30} 144 L${x - 30} 98 C${x - 30} 74 ${x + 30} 74 ${x + 30} 98 L${x + 30} 144 Z`, '#54547c', '#e8c8a0', -side, -1.6, 1.4); q.font = 'bold 12px Georgia, serif'; q.textAlign = 'center'; q.fillStyle = '#2c2850'; q.fillText(name, x + 0.6, 104.6); q.fillStyle = '#f0d8b0'; q.fillText(name, x, 104); line(q, `M${x - 16} 110 L${x + 16} 110`, '#2c2850', 1); lit(q, round(x, 143, 4, 3), '#f4f0e0', '#ffffff', 1, 1, 0.8); }
      const lamp = '#ffd890'; back(q, 'anselme', 166, 162, 1.08, lamp, 2.6, 0.6, { hood: 1, over: coat => { lit(q, 'M14 -56 C22 -62 28 -70 32 -78 L38 -73 C34 -62 26 -50 16 -42 Z', coat, lamp, 2, 1.4); lit(q, round(36, -78, 4.4, 4.4), '#b8805c', '#ffe8c0', 1.4, 1); }, top: (h, coat) => { lit(q, 'M-14 -66 C-18 -84 -12 -101 0 -101 C13 -101 18 -84 13 -66 C6 -61 -8 -61 -14 -66 Z', coat, lamp, 2.6, 0.6); line(q, 'M0 -99 Q-3 -82 0 -64', shade(coat, -0.35), 1); } });
      { q.save(); q.translate(206, 92); lit(q, 'M-7 0 L-7 -15 L7 -15 L7 0 Z', '#ffc850', '#fff8d0', 1.4, 1.4); line(q, 'M-7 -15 L-7 0 M7 -15 L7 0', '#3c2430', 1.4); lit(q, 'M-9 -15 L-4 -20 L4 -20 L9 -15 Z', '#4c3448', '#c89868', 1, 1); lit(q, 'M-9 0 L9 0 L9 3 L-9 3 Z', '#4c3448', '#c89868', 0, 1); line(q, 'M-4 -20 C-4 -27 4 -27 4 -20', '#3c2430', 1.6); halo(q, 0, -7, 50, 'rgba(255,226,130,.6)'); q.restore(); }
      { const k = LOOKS.basile, top = shade(k.top, -0.12); q.save(); q.translate(234, 158); q.scale(1.16, 1.16); // à genoux, le visage levé vers la lampe
        lit(q, 'M-18 4 C-22 -14 -18 -34 -10 -42 L10 -42 C20 -34 24 -12 22 4 Z', top, lamp, 2.4, 1.4); lit(q, 'M-12 -42 L10 -42 L6 -35 L-8 -35 Z', k.scarf, lamp, 1.4, 1); lit(q, 'M-10 -34 C-18 -28 -22 -22 -24 -16 L-18 -13 C-14 -18 -8 -22 -4 -26 Z', top, lamp, 1.6, 1.4); lit(q, round(-23, -13, 4, 3.4), k.skin, lamp, 1, 1); oval(q, -23, -17, 2, 2, '#fffdf0');
        q.translate(0, -42); q.rotate(-0.22); lit(q, 'M-10 -10 C-11 -24 10 -24 10 -10 C10 -2 5 3 0 3 C-5 3 -10 -2 -10 -10 Z', k.skin, '#ffe8c0', 1.8, 1.2); for (const x of [-5, 2.6]) { oval(q, x, -10, 1.9, 2.3, '#fffdf4'); oval(q, x - 0.6, -10.5, 1, 1.4, INK); } line(q, 'M-7.6 -14.4 Q-5 -16.4 -2.8 -15 M0.6 -15 Q3 -16.4 5.6 -14.4', k.hair, 1.1); line(q, 'M-6.4 -4 Q-3.6 -6 -1.2 -4.6 Q1.4 -6 4.4 -4', k.hair, 1.5); oval(q, -1.2, -1.6, 1.6, 1.5, '#7c2c30');
        lit(q, 'M-12 -15 C-14 -30 13 -31 12 -15 C5 -19 -5 -19 -12 -15 Z', '#d04880', '#fff0d0', 1.6, 1.6); line(q, 'M-7 -17.6 Q-6 -24 0 -27 M1 -18.4 Q3 -24 7 -25', '#f4ecd8', 2); oval(q, -1, -18, 1.8, 1.8, '#f8cc48'); q.restore(); }
    },
    // Derrière le moulin, au petit matin : un seau renversé, deux silhouettes, et une troisième qui n'ose pas.
    semaine(q) {
      q.fillStyle = fade(q, 0, 0, 0, 110, '#6c90c0', '#b8c8d0', '#f8dca0'); q.fillRect(0, 0, W, H); halo(q, 300, 70, 120, 'rgba(255,230,150,.75)'); ridge(q, 86, 24, 36, 5, '#7c94a0'); ridge(q, 98, 14, 20, 8, '#5c8068');
      lit(q, 'M34 130 L34 46 L108 46 L108 130 Z', '#a89880', '#fff0c8', -2.4, 1.6); lit(q, 'M24 50 L71 14 L118 50 Z', '#a04c34', '#ffd0a0', -2, 1.6); for (let i = 0; i < 26; i++) { const x = 38 + hash(i, 141) * 62, y = 54 + hash(i, 142) * 68; line(q, `M${x} ${y} l${5 + hash(i, 143) * 5} 0`, '#7c6c60', 1); }
      { q.save(); q.translate(112, 104); for (let i = 0; i < 8; i++) { q.rotate(Math.PI / 4); line(q, 'M0 0 L0 -32', '#5c3c2c', 3); line(q, 'M-7 -30 L7 -30', '#8c603c', 4); } q.strokeStyle = '#6c4830'; q.lineWidth = 3; q.beginPath(); q.arc(0, 0, 27, 0, 7); q.stroke(); q.restore(); }
      fill(q, `M0 126 Q190 114 ${W} 126 L${W} ${H} L0 ${H} Z`, '#48744c'); grass(q, 122, 152, 260, ['#30583c', '#5c8c50', '#90ac58', '#3c6844'], 5);
      const sun = '#fff0c0'; back(q, 'agathe', 214, 150, 0.8, sun, 2, 1.4, { wide: 1.06, top: hair => { lit(q, 'M-13 -70 C-16 -92 16 -92 13 -70 Z', '#6484a8', '#e0f0ff', 2, 1.4); lit(q, 'M-3 -70 L-9 -56 L0 -62 L8 -55 L3 -70 Z', '#547498', '#d0e4f8', 1, 1); } });
      back(q, 'nestor', 188, 150, 0.56, sun, 2, 1.2, {}); back(q, 'yvon', 304, 142, 0.72, sun, -2, 1.4, { wide: 1.06, top: () => { lit(q, 'M-24 -86 C-12 -80 12 -80 24 -86 L20 -92 L-20 -92 Z', '#b88830', '#ffe8a8', -1.8, 1); lit(q, 'M-14 -90 C-14 -108 14 -108 14 -90 Z', '#c89840', '#fff0b8', -2, 1.6); } });
      { q.save(); q.translate(158, 148); q.rotate(-1.3); lit(q, 'M-7 0 L-9 -14 L9 -14 L7 0 Z', '#98a0b0', '#ffffff', 1.4, 1.2); q.restore(); } for (let i = 0; i < 46; i++) oval(q, 118 + hash(i, 144) * 40, 143 + hash(i, 145) * 9, 1.1, 0.8, '#f8d870');
      for (const [x, y, c] of [[128, 142, '#f4ecdc'], [104, 149, '#c87038']]) { lit(q, `M${x - 8} ${y} C${x - 11} ${y - 9} ${x - 2} ${y - 10} ${x + 3} ${y - 7} L${x + 7} ${y - 13} L${x + 9} ${y - 4} C${x + 7} ${y + 3} ${x - 4} ${y + 4} ${x - 8} ${y} Z`, c, '#fffdf0', 1.2, 1.2); oval(q, x + 8, y - 13, 1.8, 1.6, '#d83c30'); }
    },
    // Le pied de la tour, la nuit : un homme dort contre le mur, et quelqu'un d'autre tient la corde.
    reve(q) {
      q.fillStyle = fade(q, 0, 0, 0, 120, '#080c30', '#182058', '#38408c', '#6c68a8'); q.fillRect(0, 0, W, H); stars(q, 90, 80); halo(q, 56, 30, 60, 'rgba(200,205,255,.35)'); oval(q, 56, 30, 11, 11, '#fff8dc');
      ridge(q, 108, 24, 42, 12, '#20245c'); fill(q, `M0 126 Q190 114 ${W} 126 L${W} ${H} L0 ${H} Z`, '#183448');
      const wall = 'M196 0 L340 0 L346 136 L190 136 Z'; fill(q, wall, '#2c2850'); inside(q, wall, () => { for (let r = 0; r < 11; r++) for (let i = 0; i < 7; i++) { const x = 184 + i * 26 - (r % 2) * 13, y = r * 12.6; lit(q, `M${x + 1} ${y + 1} L${x + 25} ${y + 1} L${x + 25} ${y + 11.6} L${x + 1} ${y + 11.6} Z`, ['#54507c', '#4c4870', '#5c5888'][(i + r * 2) % 3], r > 6 ? '#e8c090' : '#8880b0', -1, -1.2, 0.7); } }); line(q, wall, INK, 2.4);
      halo(q, 218, 128, 130, 'rgba(255,190,90,.45)'); grass(q, 122, 154, 280, ['#143040', '#2c5c54', '#5c7c48', '#183848', '#8c8c4c'], 6);
      line(q, 'M158 0 C156 40 161 74 158 132', INK, 4.4); line(q, 'M158 0 C156 40 161 74 158 132', '#f0dca0', 2.6); for (let i = 0; i < 26; i++) line(q, `M${156.6 + Math.sin(i / 5)} ${3 + i * 4.8} l3 1.8`, '#a87840', 0.7);
      const lamp = '#ffd890'; back(q, 'sibylle', 136, 152, 1.02, lamp, -2.4, 0.8, { top: hair => { lit(q, 'M-13 -84 C-15 -102 15 -102 13 -84 C16 -66 15 -52 11 -40 L-11 -40 C-15 -52 -16 -66 -13 -84 Z', hair, '#fff4e0', -2.2, 0.8); line(q, 'M-6 -92 Q-9 -66 -6 -43 M0 -95 Q-1 -66 0 -42 M6 -92 Q9 -66 6 -43', shade(hair, -0.35), 0.8); }, over: coat => { lit(q, 'M10 -58 C18 -64 21 -76 20 -86 L27 -86 C30 -72 26 -56 16 -46 Z', coat, lamp, -1.6, 1); lit(q, round(23, -89, 4.6, 4.8) + round(22, -76, 4.4, 4.6), LOOKS.sibylle.skin, '#ffe8c0', -1.2, 1); } });
      { const k = LOOKS.anselme, top = shade(k.top, -0.12); q.save(); q.translate(262, 150); // assis contre le mur, la tête sur le côté
        lit(q, 'M-14 -10 C-30 -12 -46 -8 -52 -3 L-50 4 L16 4 L18 -10 Z', shade(top, -0.1), lamp, 1.6, 1.6); lit(q, 'M-58 -8 L-50 -9 L-48 4 L-57 4 Z', k.boots, lamp, 1, 1); lit(q, 'M-18 2 C-22 -18 -18 -36 -8 -42 L12 -42 C22 -34 24 -14 22 2 Z', top, lamp, 2.2, 1.2);
        lit(q, 'M-22 0 C-26 -18 -20 -36 -8 -38 L12 -36 C22 -28 25 -12 24 0 L14 -4 L6 2 L-4 -3 L-13 3 Z', '#207c90', '#c0f0f0', 1.8, 1.4); line(q, 'M-12 -30 Q-14 -14 -11 -4 M2 -33 Q0 -16 3 -4 M14 -28 Q16 -14 15 -6', '#145464', 1);
        q.translate(-2, -42); q.rotate(-0.24); lit(q, 'M-14 2 C-18 -16 -12 -31 0 -31 C13 -31 18 -14 13 2 Z', top, lamp, 2.2, 0.8); lit(q, 'M-10 -8 C-10 -21 9 -21 9 -8 C9 0 5 4 0 4 C-6 4 -10 0 -10 -8 Z', k.skin, '#ffe8c0', 1.6, 1); line(q, 'M-7.4 -9 Q-5 -7 -2.6 -9 M1.6 -9 Q4 -7 6.4 -9', INK, 1.1); line(q, 'M-8 -13 Q-5 -15 -2.4 -13.4 M1.6 -13.4 Q4 -15 7 -13', k.hair, 1.8); lit(q, 'M-10 -4 C-6 -6 6 -6 9 -4 C10 8 5 17 -1 19 C-7 16 -11 8 -10 -4 Z', k.hair, '#ffffff', 1.6, 1); oval(q, -1, 1, 2.4, 1.8, '#7c3c38'); q.restore(); }
      { q.save(); q.translate(212, 152); lit(q, 'M-7 0 L-7 -15 L7 -15 L7 0 Z', '#ffc850', '#fff8d0', 1.4, 1.4); line(q, 'M-7 -15 L-7 0 M7 -15 L7 0', '#3c2430', 1.4); lit(q, 'M-9 -15 L-4 -20 L4 -20 L9 -15 Z', '#4c3448', '#c89868', 1, 1); lit(q, 'M-9 0 L9 0 L9 3 L-9 3 Z', '#4c3448', '#c89868', 0, 1); halo(q, 0, -7, 50, 'rgba(255,226,130,.55)'); q.restore(); }
    },
    // La rive, avant l'aube : deux caisses, un pot de lait, et une canne posée par terre.
    lait(q) {
      q.fillStyle = fade(q, 0, 0, 0, 88, '#182060', '#385098', '#7c90c4', '#f0c0a8'); q.fillRect(0, 0, W, H); stars(q, 40, 40); ridge(q, 82, 26, 40, 11, '#38488c'); ridge(q, 86, 14, 18, 3, '#243470');
      q.fillStyle = fade(q, 0, 84, 0, 140, '#c0a8b8', '#5c78b0', '#1c3868'); q.fillRect(0, 84, W, 72); for (let i = 0; i < 70; i++) { const y = 86 + hash(i, 131) * 42, x = hash(i, 132) * W; line(q, `M${x} ${y} l${6 + hash(i, 133) * 16} 0`, i % 2 ? '#e0c8d0' : '#38589c', 0.9); }
      fill(q, `M0 126 Q190 114 ${W} 128 L${W} ${H} L0 ${H} Z`, '#1c3444'); grass(q, 122, 152, 240, ['#102838', '#24504c', '#3c6c54', '#183444'], 6); halo(q, 192, 128, 110, 'rgba(255,190,90,.4)');
      const lamp = '#ffd8a0'; for (const x of [140, 244]) { lit(q, `M${x - 22} 134 L${x + 22} 134 L${x + 22} 156 L${x - 22} 156 Z`, '#6c4830', '#e0a870', x < 192 ? 1.6 : -1.6, 1.4); line(q, `M${x - 21} 144 L${x + 21} 144`, '#38241c', 1); }
      back(q, 'ursule', 140, 142, 0.84, lamp, 2, 1.4, { wide: 1.02, over: () => { lit(q, 'M-24 -40 C-24 -60 -10 -68 0 -68 C10 -68 24 -60 24 -40 L0 -14 Z', '#c89830', '#fff0b0', 2, 1.8); line(q, 'M-14 -48 L0 -20 L14 -48', '#946c20', 1); }, top: hair => lit(q, round(0, -98, 7, 6.4), hair, '#fff0e0', 1.8, 1.4) });
      back(q, 'yvon', 244, 142, 0.92, lamp, -2, 1.4, { wide: 1.08, over: () => line(q, 'M-12 -62 L-6 -14 M12 -62 L6 -14', '#5c3c28', 2.6), top: () => { lit(q, 'M-24 -86 C-12 -80 12 -80 24 -86 L20 -92 L-20 -92 Z', '#b88830', '#ffe8a8', -1.8, 1); lit(q, 'M-14 -90 C-14 -108 14 -108 14 -90 Z', '#c89840', '#fff0b8', -2, 1.6); line(q, 'M-14 -91 L14 -91', '#9c4828', 2.6); } });
      { q.save(); q.translate(192, 152); lit(q, 'M-8 0 C-13 -8 -9 -14 -5 -17 L-6 -21 L6 -21 L5 -17 C9 -14 13 -8 8 0 Z', '#d89860', '#fff0d0', 1.6, 1.6); oval(q, 0, -21, 6, 2, '#fffdf0'); line(q, 'M8 -16 C15 -16 15 -6 9 -5', '#8c5430', 2); q.restore(); }
      line(q, 'M282 153 L374 128', INK, 3); line(q, 'M282 153 L374 128', '#c89058', 1.6); // la canne, par terre
      { q.save(); q.translate(92, 152); lit(q, 'M-7 0 L-7 -15 L7 -15 L7 0 Z', '#ffc850', '#fff8d0', 1.4, 1.4); line(q, 'M-7 -15 L-7 0 M7 -15 L7 0', '#3c2430', 1.4); lit(q, 'M-9 -15 L-4 -20 L4 -20 L9 -15 Z', '#4c3448', '#c89868', 1, 1); lit(q, 'M-9 0 L9 0 L9 3 L-9 3 Z', '#4c3448', '#c89868', 0, 1); halo(q, 0, -7, 50, 'rgba(255,226,130,.55)'); q.restore(); }
    },
  };

  const TONE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function paint(id) {
    const [big, q] = mk(W * K, H * K); q.scale(K, K); q.lineJoin = q.lineCap = 'round'; PAINT[id](q);
    const [c, g] = mk(W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, W, H);
    const im = g.getImageData(0, 0, W, H), d = im.data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = (TONE[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 10; for (let i = (y * W + x) * 4, n = 0; n < 3; n++) d[i + n] = Math.round(((d[i + n] - 128) * 1.08 + 129 + t) / 12) * 12; }
    g.putImageData(im, 0, 0); return c;
  }

  // Ce qui bouge par-dessus, en vrais pixels.
  const dust = (g, t, n, col, up = 6) => { for (let i = 0; i < n; i++) { const p = (t * (0.05 + hash(i, 111) * 0.05) + hash(i, 112)) % 1; g.globalAlpha = Math.sin(p * Math.PI) * 0.8; g.fillStyle = col; g.fillRect(hash(i, 113) * W + Math.sin(t * 0.5 + i) * 6 | 0, H * (0.95 - p * up / 10) | 0, 1, 1); } g.globalAlpha = 1; };
  const mist = (g, t, y, a) => { for (let j = y; j < H; j += 2) { g.globalAlpha = a * Math.min(1, (j - y) / 26); for (const v of [7, -5]) { const o = ((t * v) % 256 + 256) % 256; for (let x = o - 256; x < W; x += 256) g.drawImage(fog, 0, 60 + j - y, 256, 2, Math.round(x), j, 256, 2); } } g.globalAlpha = 1; }; // par lignes : la nappe naît sans bord
  const MOVE = {
    fer: (g, t) => dust(g, t, 40, '#fff4b8'),
    chant(g, t) { for (let i = 0; i < 15; i++) { const y = 84 + i * 2, w = 4 + Math.abs(Math.sin(t * 1.3 + i * 1.7)) * (6 + i * 0.6); g.fillStyle = i < 7 ? '#fffce8' : '#d8e0ff'; g.globalAlpha = 0.75; g.fillRect(Math.round(192 - w + Math.sin(t + i) * 3), y, Math.round(w * 2), 1); } g.globalAlpha = 1; },
    cloche(g, t) { g.fillStyle = '#ffe8a0'; for (let n = 0; n < 3; n++) { const p = (t * 0.4 + n / 3) % 1, r = 56 + p * 130; g.globalAlpha = (1 - p) * 0.45; for (let a = 0; a < 6.28; a += 1.3 / r) { const x = 214 + Math.cos(a) * r, y = 70 + Math.sin(a) * r * 0.8; if (x > 86 && x < 299 && y > 30) g.fillRect(x | 0, y | 0, 1, 1); } } g.globalAlpha = 1; },
    lucioles(g, t) { for (let i = 0; i < 11; i++) { const out = i > 5, a = t * (0.5 + hash(i, 121) * 0.5) + i * 2.1, x = out ? 192 + Math.sin(a) * (24 + hash(i, 122) * 60) : 193 + Math.sin(a) * 9, y = out ? 58 + Math.cos(a * 1.3) * 26 + hash(i, 123) * 16 : 116 + Math.cos(a * 1.4) * 10, k = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9); g.globalAlpha = 0.2 + k * 0.25; ell(g, x, y, 4, 4, '#e0f870'); g.globalAlpha = 0.5 + k * 0.5; ell(g, x, y, 1.6, 1.6, '#fffff0'); } g.globalAlpha = 1; },
    maison: (g, t) => dust(g, t, 26, '#ffffe8', 9),
    page(g, t) { mist(g, t, 104, 0.28); g.globalAlpha = 0.1 + Math.sin(t * 9) * 0.03; ell(g, 262, 138, 34, 26, '#ffd070'); g.globalAlpha = 1; },
    semaine: (g, t) => dust(g, t, 34, '#fff4b8'),
    reve(g, t) { mist(g, t, 118, 0.14); g.globalAlpha = 0.1 + Math.sin(t * 8) * 0.03; ell(g, 218, 144, 40, 26, '#ffd880'); g.globalAlpha = 1; },
    lait(g, t) { mist(g, t, 92, 0.16); g.globalAlpha = 0.1 + Math.sin(t * 8) * 0.03; ell(g, 92, 144, 34, 26, '#ffd880'); g.globalAlpha = 1; },
    anis(g, t) { mist(g, t, 116, 0.18); g.globalAlpha = 0.1 + Math.sin(t * 8) * 0.03; ell(g, 206, 84, 38, 30, '#ffd880'); g.globalAlpha = 1; },
  };
  const done = {};
  // Le tableau et ses deux bandes noires ; `t` compte les secondes depuis qu'il est là.
  root.Art.drawVision = (g, id, t) => {
    g.fillStyle = '#080610'; g.fillRect(0, 0, W, 216); g.save(); g.translate(0, 10); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.drawImage(done[id] ||= paint(id), 0, 0); MOVE[id](g, t); g.restore();
    if (t < 1.2) { const open = 1 - (1 - t / 1.2) ** 3, h = Math.round(H / 2 * (1 - open)); g.fillStyle = '#080610'; g.fillRect(0, 10, W, h); g.fillRect(0, 10 + H - h, W, h); } // le tableau s'ouvre comme une paupière
    if (t < 0.9) { g.globalAlpha = 1 - t / 0.9; g.fillStyle = '#080610'; g.fillRect(0, 0, W, 216); g.globalAlpha = 1; }
  };
  root.Art.VISIONS = Object.keys(PAINT);
})(this);
