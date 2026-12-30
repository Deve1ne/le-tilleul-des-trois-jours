// Habitants : un corps articulé peint en grand (x6), puis réduit au vote. Chaque pixel garde la teinte la plus présente :
// les bords restent nets et chaque matière n'a que cinq tons. Repère : (0, 0) entre les pieds, y négatif vers le haut, un pixel par unité.
(function (root) {
  'use strict';
  const { mk, rgb, outline, ell } = root.Art, CW = 34, CH = 48, K = 6, GOLD = '#f8d060', BONE = '#fff6e4';

  // Ombre chaude sur les teintes chaudes, marine sur les froides, gris bleu sur les blancs ; la lumière garde la couleur au lieu de la délaver.
  const shade = (hex, k) => {
    const c = rgb(hex), hi = Math.max(...c), lo = Math.min(...c), pale = (hi - lo) / (hi || 1) < 0.2, w = Math.max(0, Math.min(1, 0.5 + (c[0] - c[2]) / 120)), n = Math.min(1, Math.abs(k));
    const to = k < 0 ? (pale ? [52, 52, 84] : [14 + 44 * w, 14 + 2 * w, 60 - 40 * w]) : c.map(v => Math.min(255, v * 1.5 + 52));
    return '#' + c.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (to[i] - v) * n))).toString(16).padStart(2, '0')).join('');
  };
  // Cinq tons par matière : cerne, ombre, corps, lumière, éclat.
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const ramps = {}, ramp = col => ramps[col] ||= [mix(shade(col, -0.8), '#180c14', 0.6), shade(col, -0.5), col, shade(col, 0.6), shade(col, 1.2)];
  // small : enfant ; big : carrure ; old : un peu voûté ; dress : jupe ; robe : jusqu'aux pieds ; tunic : longueur sous la ceinture ; tall : hauteur, pour poser les bulles.
  const LOOKS = {
    hero: { skin: '#f8c090', iris: '#2868c0', hair: '#d86428', accent: '#e03848', top: '#1c9890', bottom: '#e8d4a8', boots: '#94502c', scarf: '#e03848', belt: '#7c4424', tunic: 4 },
    maelle: { skin: '#fcc8a0', iris: '#3078b8', hair: '#eca830', accent: '#f05070', top: '#e87890', bottom: '#e06c88', dress: 1, apron: '#f8f0dc', boots: '#94502c', girl: 1 },
    bastien: { skin: '#d08c58', iris: '#483020', hair: '#6c3c24', accent: '#d05038', top: '#b84030', bottom: '#4c5480', apron: '#7c5434', boots: '#403040', big: 1, bare: 1, tall: 40 },
    tibere: { skin: '#f0b488', iris: '#6840b8', hair: '#343c84', accent: '#7848c8', feather: '#ffe060', top: '#6050c8', bottom: '#d4c4e0', boots: '#a86430', scarf: '#f0c040', belt: '#e8b838', tunic: 4 },
    odile: { skin: '#f4c4a4', iris: '#486088', hair: '#d8d8ec', accent: '#a880c8', top: '#4c78c0', bottom: '#446cb0', dress: 1, scarf: '#c08cd8', shawl: 1, boots: '#584868', frame: '#6870a8', girl: 1, old: 1 },
    anselme: { skin: '#dca880', iris: '#483838', hair: '#dce0ec', accent: '#94683c', top: '#94683c', bottom: '#8c6034', robe: 1, dress: 1, belt: '#ecd890', boots: '#58402c', old: 1 },
    lison: { skin: '#fcd0a8', iris: '#389050', hair: '#c05c20', accent: '#e83c50', top: '#f8c838', bottom: '#f0b028', dress: 1, boots: '#d83c48', small: 1, girl: 1, tall: 31 },
    rosalie: { skin: '#e4a478', iris: '#2c6040', hair: '#a43c20', accent: '#48b058', top: '#349450', bottom: '#2c7c48', dress: 1, apron: '#f0e4c0', boots: '#64402c', girl: 1 },
    gaspard: { skin: '#d89464', iris: '#406030', hair: '#a84c1c', accent: '#b05828', top: '#c88c2c', bottom: '#3c5880', boots: '#503024', belt: '#603820', big: 1, tunic: 3, tall: 40 },
    helene: { skin: '#f8c8a0', iris: '#486088', hair: '#603824', accent: '#6c4434', top: '#6474b0', bottom: '#5868a4', dress: 1, scarf: '#a4b894', shawl: 1, boots: '#483c50', girl: 1 },
    mathis: { skin: '#fcc89c', iris: '#406030', hair: '#b85424', accent: '#a85428', top: '#68a848', bottom: '#80583c', boots: '#64402c', small: 1, bandage: 1, tunic: 2, belt: '#603820', tall: 32 },
    sibylle: { skin: '#b87848', iris: '#308070', hair: '#dcdce8', accent: '#1c6478', top: '#207c90', bottom: '#1c6c80', robe: 1, dress: 1, belt: '#e0b850', boots: '#403040', girl: 1 },
    philemon: { skin: '#f4bc98', iris: '#485870', hair: '#d0d0e0', accent: '#3c3860', frame: GOLD, top: '#982850', bottom: '#403c60', boots: '#30243c', belt: '#e8b838', scarf: BONE, tunic: 6, tall: 45 },
    colombe: { skin: '#fcd0b0', iris: '#6c4420', hair: '#443058', accent: '#f05c80', top: '#f8e8e4', bottom: '#d86094', dress: 1, belt: GOLD, boots: '#743044', girl: 1 },
    firmin: { skin: '#f8bc90', iris: '#2868a8', hair: '#c08030', accent: '#2c50a8', frame: GOLD, top: '#3060b8', bottom: '#284884', boots: '#3c2834', belt: '#94582c', bag: '#b06c30', ink: '#3460d8', tunic: 5 },
    yvon: { skin: '#d08854', iris: '#486888', hair: '#ececf4', accent: '#e0b048', frame: '#a05030', top: '#4c88a4', bottom: '#6c6448', boots: '#48583c', belt: '#a06c3c', old: 1, tunic: 3 },
    ursule: { skin: '#f0bc98', iris: '#583c2c', hair: '#c8c0d0', accent: '#c4bccc', top: '#a04474', bottom: '#8c3c60', dress: 1, apron: '#ece4d8', scarf: '#e8b850', shawl: 1, boots: '#50384c', frame: '#c08820', girl: 1, old: 1 },
    basile: { skin: '#a8683c', iris: '#3c2418', hair: '#30243c', accent: '#d03c70', feather: BONE, frame: '#f8cc48', top: '#7038a4', bottom: '#d89c30', boots: '#743028', scarf: '#30b080', belt: '#f8cc48', tunic: 3, tall: 41 },
    agathe: { skin: '#fcd0a4', iris: '#3c78a4', hair: '#d8a844', accent: '#6484a8', top: '#744050', bottom: '#5c3444', dress: 1, scarf: '#6484a8', boots: '#4c3830', girl: 1 },
    nestor: { skin: '#fccc9c', iris: '#3c78a4', hair: '#e8b848', accent: '#ecc860', top: '#e8782c', bottom: '#3c64a0', boots: '#744028', small: 1, tunic: 2, tall: 31 },
  };
  LOOKS.ursule_nez = LOOKS.ursule;
  for (const { skin } of Object.values(LOOKS)) ramps[skin] = [mix(shade(skin, -0.8), '#180c14', 0.6), mix(skin, '#a03c1c', 0.52), skin, shade(skin, 0.5), shade(skin, 1)];

  // Une pièce : cerne dehors, lumière en haut à gauche, ombre en bas à droite.
  function part(q, d, col, hi = 0.9, sh = 1.2) {
    const p = new Path2D(d), c = ramp(col), off = new Path2D(); off.rect(-60, -80, 120, 120); off.addPath(p, new DOMMatrix([1, 0, 0, 1, -sh, -sh * 0.8]));
    q.strokeStyle = c[0]; q.lineWidth = 1.8; q.stroke(p); q.save(); q.clip(p);
    q.fillStyle = c[3]; q.fillRect(-30, -60, 60, 80); q.translate(hi, hi * 0.8); q.fillStyle = c[2]; q.fill(p); q.translate(-hi, -hi * 0.8); q.fillStyle = c[1]; q.fill(off, 'evenodd'); q.restore();
  }
  const line = (q, d, col, w = 1) => { q.strokeStyle = col; q.lineWidth = w; q.stroke(new Path2D(d)); };
  const dot = (q, x, y, r, col) => part(q, `M${x - r} ${y} A${r} ${r} 0 1 1 ${x + r} ${y} A${r} ${r} 0 1 1 ${x - r} ${y} Z`, col, r * 0.4, r * 0.55);
  function limb(q, pts, w, col) {
    const c = ramp(col), go = (lw, tone, dx, dy) => { q.strokeStyle = tone; q.lineWidth = lw; q.beginPath(); for (const [x, y] of pts) q.lineTo(x + dx, y + dy); q.stroke(); };
    go(w + 1.9, c[0], 0, 0); go(w, c[1], 0, 0); go(w * 0.7, c[2], -w * 0.13, -0.1); go(w * 0.34, c[3], -w * 0.2, -0.2);
  }
  // Mèches : [départ, contrôle, pointe, largeur]. D'abord tous les cernes, puis chaque mèche avec son ombre et son reflet.
  function locks(q, col, list, ink = 0.42) {
    const c = ramp(col), shape = ([x0, y0, cx, cy, x1, y1, w], grow, k, off) => {
      const a = [], b = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t, dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy), n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n, s = nx > 0 ? -1 : 1, h = w / 2 * Math.min(1, Math.pow(u, 0.6) * 1.25), e = h * k + grow, o = off * h * s, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1; a.push([x + nx * (e + o), y + ny * (e + o)]); b.unshift([x - nx * (e - o), y - ny * (e - o)]); }
      q.beginPath(); for (const p of [...a, ...b]) q.lineTo(p[0], p[1]); q.closePath(); q.fill();
    };
    q.fillStyle = c[0]; q.globalCompositeOperation = 'destination-over'; for (const l of list) shape(l, 0.95, 1, 0); q.globalCompositeOperation = 'source-over'; if (ink) for (const l of list) shape(l, ink, 1, 0);
    for (const l of list) { q.fillStyle = c[1]; shape(l, 0, 1, 0); q.fillStyle = c[2]; shape(l, 0, 0.66, 0.26); q.fillStyle = c[3]; shape(l, 0, 0.26, 0.42); }
  }
  const px = (q, x, y, w, h, col) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
  const mirror = list => list.flatMap(l => [l, [-l[0], l[1], -l[2], l[3], -l[4], l[5], l[6]]]);

  // ---------- Têtes : repère au centre du crâne, menton vers +5,5 ----------
  const SKULL = {
    down: 'M-5 -2.4 C-5.3 1.6 -4 4 -1.8 5.4 Q0 6.2 1.8 5.4 C4 4 5.3 1.6 5 -2.4 C5 -6.6 -5 -6.6 -5 -2.4 Z',
    side: 'M-4 -3 C-4.4 1.6 -3 4 -0.4 5 Q2.2 6.2 3.8 5 Q4.7 4 4.5 3 L5.6 2.2 Q5.5 1 4.8 0 C5 -2.4 4.4 -6.2 0 -6.2 C-3 -6.2 -4 -4.6 -4 -3 Z',
  };
  const CAP = {
    down: 'M-5.6 2 C-7.2 -3.6 -5 -8.2 0 -8.2 C5 -8.2 7.2 -3.6 5.6 2 C5.3 -0.4 4.6 -2.2 3.2 -2.6 Q0 -3.4 -3.2 -2.6 C-4.6 -2.2 -5.3 -0.4 -5.6 2 Z',
    side: 'M-3.4 4.6 C-7 2 -7.6 -4.6 -3.6 -7 C0.6 -9.4 6 -7.4 5.6 -1.8 Q4 -3.6 1.6 -2.8 Q0.2 -2 0.2 0.6 Q-1.2 1 -1.4 2.4 Q-1.8 4.4 -3.4 4.6 Z',
    up: 'M-4.6 4.6 C-7.6 0 -6.4 -8.2 0 -8.2 C6.4 -8.2 7.6 0 4.6 4.6 Q0 6.8 -4.6 4.6 Z',
  };
  const HEAD = 1.17, flat = (q, draw) => { q.save(); q.scale(1 / HEAD, 1 / HEAD); draw(); q.restore(); }; // la tête fait la moitié du personnage ; yeux et bouche restent au pixel près
  const cap = (q, dir, col) => part(q, CAP[dir], shade(col, -0.12), 1.4, 1.6);
  let turn = 0, gape = 0; // turn : un pixel suffit, le visage glisse, le crâne reste ; gape : la bouche ouverte de qui parle
  // Un visage tient dans vingt pixels : la paupière, le sourcil et la bouche suffisent à onze humeurs.
  const SAD = { triste: 1, peine: 1, peur: 1 }, GLAD = { joie: 1, rire: 1 }, WIDE = { surprise: 1, peur: 1 }, LOW = { triste: 1, peine: 1, tendre: 1 };
  function features(q, k, dir, blink, mood) {
    const s = ramp(k.skin), lash = '#2c1420', brow = shade(k.brow || k.hair, -0.5), white = '#fffaf4', iris = k.iris, deep = shade(k.iris, -0.55), lip = shade(k.skin, -0.42), red = '#8c2830', tear = '#b8e8ff';
    const shut = blink || mood === 'clos', up = WIDE[mood] ? 1 : 0, low = LOW[mood] ? 1 : 0, open = gape || WIDE[mood] || mood === 'rire';
    if (dir === 'side') {
      if (mood === 'colere') { px(q, 2, -2, 2, 1, brow); px(q, 4, -1, 1, 1, brow); } else if (SAD[mood]) { px(q, 4, -2 - up, 1, 1, brow); px(q, 2, -1 - up, 2, 1, brow); } else if (!k.girl) px(q, 2, mood === 'doute' || up ? -2 - up : -1, 3, 1, brow);
      if (shut) px(q, 3, 2, 2, 1, lash); else if (GLAD[mood]) { px(q, 3, 1, 2, 1, lash); px(q, 2, 2, 1, 1, lash); }
      else { const y = low - up; px(q, 3, y, 2, 1, lash); px(q, 3, y + 1, 1, 3 - low + up, white); px(q, 4, y + 1, 1, 2, deep); px(q, 4, 3, 1, 1, up ? white : iris); if (k.girl) px(q, 2, y, 1, 1, lash); }
      px(q, 2, 4, 2, 1, '#f07860'); if (mood === 'peine') px(q, 3, 4, 1, 2, tear);
      if (open) px(q, 3, 5, 2, 1, red); else { px(q, 4, 5, 1, 1, lip); if (GLAD[mood] || mood === 'tendre') px(q, 3, 4, 1, 1, lip); else if (SAD[mood] || mood === 'colere') px(q, 3, 5, 1, 1, lash); } px(q, -2, 1, 1, 3, s[1]); return;
    }
    if (mood === 'colere') for (const d of [-1, 1]) { px(q, d < 0 ? -5 : 3, -2, 2, 1, brow); px(q, d < 0 ? -3 : 1, -1, 2, 1, brow); }
    else if (SAD[mood]) for (const d of [-1, 1]) { px(q, d < 0 ? -3 : 1, -2 - up, 2, 1, brow); px(q, d < 0 ? -5 : 3, -1 - up, 2, 1, brow); }
    else if (!k.girl || mood === 'doute') { px(q, -5, -1 - up * 2, 3, 1, brow); px(q, 2, mood === 'doute' ? -2 : -1 - up * 2, 3, 1, brow); }
    if (shut) { px(q, -4, 2, 2, 1, lash); px(q, 2, 2, 2, 1, lash); }
    else if (GLAD[mood]) for (const x of [-4, 2]) { px(q, x, 1, 2, 1, lash); px(q, x - 1, 2, 1, 1, lash); px(q, x + 2, 2, 1, 1, lash); }
    else for (const [x, a, b] of mood === 'doute' ? [[-4, 0, 1], [2, 0, 1]] : [[-4, 0, 1], [2, 1, 0]]) { const y = low - up; px(q, x, y, 2, 1, lash); px(q, x + a, y + 1, 1, 3 - low + up, white); px(q, x + b, y + 1, 1, 3 - low + up, up ? white : iris); px(q, x + b, up ? 1 : y + 1, 1, up || low ? 1 : 2, deep); }
    const pink = GLAD[mood] || mood === 'tendre'; px(q, turn < 0 ? -1 : 0, 3, 1, 1, s[1]); if (turn >= 0 || pink) px(q, -5, 4, 2, 1, pink ? '#f07058' : '#f08468'); if (turn <= 0 || pink) px(q, 3, 4, 2, 1, pink ? '#ec6450' : '#e87460');
    if (mood === 'peine') { px(q, -4, 4, 1, 2, tear); px(q, 3, 4, 1, 1, tear); }
    if (open) { if (GLAD[mood]) { px(q, -2, 5, 4, 1, red); px(q, -1, 6, 2, 1, '#d85850'); } else px(q, -1, 5, 2, mood === 'colere' || !WIDE[mood] && !gape ? 1 : 2, red); }
    else if (GLAD[mood] || mood === 'tendre') { px(q, -2, 5, 1, 1, lip); px(q, 1, 5, 1, 1, lip); px(q, -1, 6, 2, 1, lip); }
    else if (SAD[mood]) { px(q, -1, 5, 2, 1, lip); px(q, -2, 6, 1, 1, lip); px(q, 1, 6, 1, 1, lip); }
    else px(q, mood === 'colere' ? -2 : -1, 5, mood === 'colere' ? 4 : 2, 1, lip);
  }
  const beard = (q, dir, col, long) => { if (dir === 'up') return;
    if (dir === 'side') { part(q, `M-2.4 1 Q-0.6 3.4 2 3.2 L5 3.4 Q5.6 ${4 + long * 0.6} 3 ${6 + long} Q-0.6 ${5 + long * 0.7} -2.4 1 Z`, col); locks(q, col, [[-0.6, 3, 0, 5 + long * 0.4, 1.6, 6 + long * 0.9, 2.4], [2, 3.4, 2.6, 5 + long * 0.5, 3, 6.6 + long, 2.6]], 0); flat(q, () => px(q, 4, 5, 2, 1 + gape, gape ? '#6c2c2c' : shade(col, -0.5))); return; }
    part(q, `M-5.2 0.4 Q-4.4 3.4 -2 3 L2 3 Q4.4 3.4 5.2 0.4 C5.6 ${4 + long * 0.5} 3 ${6 + long} 0 ${6.4 + long} C-3 ${6 + long} -5.6 ${4 + long * 0.5} -5.2 0.4 Z`, col); locks(q, col, [[-3.2, 3, -3, 5 + long * 0.4, -1.8, 5.8 + long * 0.9, 2.4], [3.2, 3, 3, 5 + long * 0.4, 1.8, 5.8 + long * 0.9, 2.4], [0, 4, -0.2, 5.4 + long * 0.5, 0, 7 + long, 2.8]], 0); flat(q, () => px(q, -1 + turn, 5, 2, 1 + gape, '#6c2c2c')); };
  const bun = (q, dir, col) => { const x = dir === 'side' ? -3.4 : 0; dot(q, x, -9.4, 2.9, col); line(q, `M${x - 1.6} -9 Q${x} -11.4 ${x + 1.8} -9.6`, ramp(col)[3], 0.9); };
  const band = (q, dir, col, y = -4) => part(q, dir === 'side' ? `M-6.4 ${y + 1.8} Q0 ${y - 1} 5.8 ${y + 0.4} L5.8 ${y + 2} Q0 ${y + 1} -6.6 ${y + 3.6} Z` : dir === 'up' ? `M-6.4 ${y + 1.4} Q0 ${y + 3} 6.4 ${y + 1.4} L6.4 ${y + 3.2} Q0 ${y + 5} -6.4 ${y + 3.2} Z` : `M-6.2 ${y + 1.4} Q0 ${y - 0.4} 6.2 ${y + 1.4} L6.2 ${y + 3.2} Q0 ${y + 1.6} -6.2 ${y + 3.2} Z`, col, 0.6, 0.7);
  const specs = (q, dir, col, y = 0) => flat(q, () => { const box = (x, w) => { px(q, x, y, w, 1, col); px(q, x, y + 4, w, 1, shade(col, -0.25)); px(q, x - 1, y + 1, 1, 3, col); px(q, x + w, y + 1, 1, 3, shade(col, -0.25)); }; if (dir === 'side') { box(3, 2); px(q, -2, y + 1, 4, 1, col); } else if (dir === 'down') { box(-4 + turn, 2); box(2 + turn, 2); px(q, -1 + turn, y + 1, 2, 1, col); } });
  const hood = (q, dir, col, trim) => {
    if (dir === 'up') { part(q, 'M-7 8 C-8.4 0 -6.8 -9 0 -9.6 C6.8 -9 8.4 0 7 8 Q0 11 -7 8 Z', col, 1.4, 1.8); line(q, 'M0 -8 Q-0.8 0 0 8.6', ramp(col)[1], 1.1); return; }
    const d = dir === 'side' ? 'M-6 8.4 C-8.6 0 -7.4 -9 -0.4 -9.6 C4.8 -9.8 7 -6 5.8 -2.4 Q3.2 -5 1 -3.4 C-1.2 -1.4 -1.6 3 0.6 8.4 Q-3 10 -6 8.4 Z' : 'M-6.6 8.6 C-9 0 -6.8 -9 0 -9.6 C6.8 -9 9 0 6.6 8.6 Q4.6 9.4 3.4 8.2 C5.4 5 5.6 0 4.4 -2.4 Q0 -6 -4.4 -2.4 C-5.6 0 -5.4 5 -3.4 8.2 Q-4.6 9.4 -6.6 8.6 Z';
    part(q, d, col, 1.3, 1.6); if (trim) line(q, dir === 'side' ? 'M5.4 -2.8 Q3.2 -4.8 1 -3.4 C-1.2 -1.4 -1.6 3 0.6 8' : 'M-3.6 7.8 C-5.4 5 -5.6 0 -4.4 -2.4 Q0 -6 4.4 -2.4 C5.6 0 5.4 5 3.6 7.8', trim, 1);
  };
  // En pointes, coiffées en arrière : l'air de quelqu'un qui marche beaucoup.
  const SPIKES = {
    down: [...mirror([[-2, -4, -7.4, -7, -9, -3, 3.6], [-2, -3, -7.4, -2, -7, 3, 3], [-1, -5, -4.6, -10.4, -7, -8.4, 3.4]]), [0, -5, -0.6, -10, 1.4, -11.6, 3.4], [-1, -7, -5.4, -5, -4.8, -0.2, 3], [2, -7, 5.8, -5, 5, 0, 3], [0, -7.4, -2, -5, -2.4, -1.4, 2.8], [1, -7.4, 3, -5, 1.8, -1.6, 2.8]],
    side: [[0, -5, -6, -9.6, -9.6, -7, 3.6], [-1, -4, -7.6, -5, -10, -1.8, 3.6], [-1, -3, -7, -0.6, -8, 3.6, 3.4], [0, -5, -2.4, -10.6, -6, -10.8, 3.4], [1, -5, 2.6, -11, -0.4, -12, 3.2], [2, -5, 5.6, -9.6, 5.6, -10.4, 3], [2, -7, 6.2, -5, 5.6, -0.6, 3], [1, -7, 3, -4.6, 3, -1.4, 2.8], [-1, -4, -4.4, 1, -4.6, 5, 3.2], [0, -6, -0.8, -2.4, -0.6, 2, 2.8]],
    up: [...mirror([[-2, -4, -7.4, -7, -9, -3, 3.6], [-2, -2, -7.4, 0, -7, 4.4, 3.4], [-1, -5, -4.6, -10.4, -7, -8.4, 3.4], [-1, -3, -4, 1, -3.4, 6.6, 3.2]]), [0, -5, -0.6, -10, 1.4, -11.6, 3.4], [0, -4, 0, 1, 0.2, 7, 3.2], [-1, -6, -3, -3, -2.6, 1.4, 2.8], [1, -6, 3, -3, 2.8, 1.4, 2.8]],
  };
  const FRINGE = { down: [[1, -7.6, -4.6, -6.4, -5.6, 1.6, 3.4], [1, -7.6, -1.6, -5.6, -3, -1, 3], [1, -7.6, 5, -6.4, 5.6, 1.6, 3.4], [1, -7.6, 1.8, -5, 2.4, -1.4, 3]], side: [[-1, -7.4, 4.6, -7, 5.4, -0.8, 3.4], [-1, -7.4, 1, -4, 0.2, 1.4, 3.2], [-2, -7, -5, -2, -4.4, 4, 3.4]], up: [...mirror([[-1, -7.6, -5.8, -5, -5, 3.6, 3.4]]), [0, -7.6, -2, -2, -1.6, 4.6, 3.2], [0, -7.6, 2, -2, 1.8, 4.6, 3.2]] };
  const HAIR = {
    hero: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, SPIKES[dir]); band(q, dir, k.accent, -4.4); if (dir === 'down') locks(q, k.hair, [[-1, -7, -3, -5, -2.6, -1.2, 2.6], [2, -7, 4, -5, 3.4, -1, 2.6]]); if (dir === 'side') { locks(q, k.hair, [[2, -7, 4.6, -5, 4, -1, 2.6]]); locks(q, k.accent, [[-5.6, -2, -9, -1.4, -11.4, 1.4, 2.4], [-5.6, -1.4, -8, 1, -9, 4, 2.2]]); } if (dir === 'up') locks(q, k.accent, [[0, -0.6, -2.6, 2, -3.4, 6, 2.4], [0.4, -0.6, 2.4, 2, 2, 7, 2.4]]); },
    mathis: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, SPIKES[dir].map(l => l.map((v, i) => i === 6 ? v : v * 0.92))); },
    maelle: (q, k, dir) => { bun(q, dir, k.hair); cap(q, dir, k.hair); locks(q, k.hair, FRINGE[dir]); band(q, dir, k.accent, -6.4); if (dir !== 'up') locks(q, k.hair, dir === 'side' ? [[-1, 0, -1.8, 3, -0.6, 5.4, 1.9]] : mirror([[-5, 0, -6, 3, -4.8, 6, 2]])); },
    bastien: (q, k, dir) => { if (dir === 'up') { part(q, 'M-5 4 Q-6 1 -5.4 -1 Q0 1 5.4 -1 Q6 1 5 4 Q0 6 -5 4 Z', k.hair); return; } if (dir === 'side') part(q, 'M-3 4.4 Q-5 1 -4.2 -1.4 Q-2 -0.6 -1 -1 Q-0.6 1.6 -1.4 3 Z', k.hair); beard(q, dir, k.hair, 2.6); px(q, dir === 'side' ? -1 : -3, -5, 2, 1, shade(k.skin, 0.7)); },
    tibere: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[-2, -3, -6.4, 2, -5.4, 9, 4], [-1, -3, -3, 2, -2.6, 8, 3.4], [2, -5, 5.4, -4, 5.2, 0, 2.6]] : dir === 'up' ? [...mirror([[-2, -3, -6.8, 1, -5.6, 9, 3.8], [-1, -3, -3, 3, -2.4, 10, 3.6]]), [0, -3, 0, 4, 0, 10.4, 3.4]] : [...mirror([[-4, -3, -7, 2, -5.8, 9, 3.4]]), [0, -5, -4, -4, -4.8, 0.6, 2.8], [1, -5, 4, -4, 4.8, 0.2, 2.8]]);
      const d = dir === 'side' ? 'M-8 -4 Q-6.4 -10 0 -10 Q5 -9.8 8.6 -4.4 Q1 -6 -8 -4 Z' : 'M-8 -3.8 Q-6 -10.4 0.6 -10 Q6 -9.4 7.8 -4.2 Q0 -6.4 -8 -3.8 Z'; part(q, d, k.accent, 1.2, 1.5); line(q, dir === 'side' ? 'M-7 -4.8 Q1 -6.8 7.6 -5' : 'M-7 -4.8 Q0 -7.2 7 -5', k.scarf, 1.1); locks(q, k.feather, [dir === 'side' ? [-2, -8, -8, -11, -11, -7.4, 3] : [4, -8, 7.4, -12.4, 10.4, -10.4, 3]]); },
    odile: (q, k, dir) => { bun(q, dir, k.hair); cap(q, dir, k.hair); locks(q, k.hair, FRINGE[dir]); specs(q, dir, k.frame); },
    ursule: (q, k, dir, id) => { bun(q, dir, k.hair); cap(q, dir, k.hair); locks(q, k.hair, FRINGE[dir]); if (id === 'ursule_nez') specs(q, dir, k.frame); else specs(q, dir, k.frame, -8); },
    anselme: (q, k, dir) => { if (dir !== 'up') { locks(q, k.hair, dir === 'side' ? [[0, -4, 2, -3, 2.4, -0.6, 2.4]] : mirror([[-1, -5, -4, -4, -4.4, 1, 2.6]])); beard(q, dir, k.hair, 6); } hood(q, dir, k.accent); },
    sibylle: (q, k, dir) => { if (dir !== 'up') locks(q, k.hair, dir === 'side' ? [[0, -5, 4.6, -5, 4.6, -0.6, 2.8], [0, -4, -0.6, 1, 0.6, 7, 2.6]] : [...mirror([[-0.4, -6, -4.4, -4, -4.6, 6, 2.8]])]); hood(q, dir, k.accent, k.belt); },
    lison: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, FRINGE[dir]); for (const s of dir === 'side' ? [0] : [-1, 1]) { const x = s ? s * 6.8 : -5, y0 = 2; for (let i = 0; i < 3; i++) dot(q, x + s * i * 0.3 - (s ? 0 : i * 0.5), y0 + i * 2.6, 1.7 - i * 0.15, k.hair); part(q, `M${x} ${y0 - 1.6} l-2.6 -1.8 l0.4 3.6 Z M${x} ${y0 - 1.6} l2.6 -1.8 l-0.4 3.6 Z`, k.accent, 0.4, 0.4); } },
    rosalie: (q, k, dir) => { locks(q, k.hair, dir === 'side' ? [[-2, -2, -7, 4, -5.6, 11, 4], [-1, -2, -3.4, 4, -2.4, 10, 3.4], [2, -4, 5.2, -4, 5, 0, 2.4]] : dir === 'up' ? [...mirror([[-2, -2, -7, 3, -5.6, 11, 3.8], [-1, -2, -3, 4, -2.2, 12, 3.6]]), [0, -2, 0, 5, 0, 12.4, 3.4]] : [...mirror([[-4, -3, -7.4, 3, -5.8, 11, 3.4], [-1, -5, -4.6, -4, -4.8, 1, 2.6]])]);
      part(q, dir === 'side' ? 'M-7 0 C-8 -7 -3 -9.6 1 -9.2 C5.2 -8.8 6.6 -6 5.8 -3 Q0 -4.6 -7 0 Z' : dir === 'up' ? 'M-6.8 -0.6 C-7.6 -7 -4 -9.4 0 -9.4 C4 -9.4 7.6 -7 6.8 -0.6 Q3 0.4 0 4.6 Q-3 0.4 -6.8 -0.6 Z' : 'M-6.6 -1.4 C-7.6 -7 -4 -9.4 0 -9.4 C4 -9.4 7.6 -7 6.6 -1.4 Q0 -5.6 -6.6 -1.4 Z', k.accent, 1.3, 1.5); for (const [x, y] of [[-3, -6], [1, -8], [3, -5]]) px(q, x, y, 1, 1, '#f4f0c0'); if (dir !== 'down') part(q, dir === 'side' ? 'M-6 -1 l-4 0.6 l1.6 3 Z' : 'M0 3 l-2.8 3 l2.8 0.4 l2.8 -0.4 Z', k.accent, 0.4, 0.5); },
    gaspard: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[0, -5, -5.6, -8, -7.6, -4, 3.4], [-1, -4, -6, -2, -5.6, 3, 3.4], [1, -6, 3.4, -10, 6.4, -7.4, 3.2], [2, -6, 5.6, -5, 5.2, -1, 2.8]] : dir === 'up' ? FRINGE.up : [...mirror([[-1, -6, -6.4, -8, -7, -2.6, 3.4]]), [0, -7, -4, -5, -4, -1, 3], [1, -7, 3.4, -5, 2, -1.6, 3], [0, -7, 2, -10.6, 5, -9, 3]]); beard(q, dir, k.hair, 1.8); },
    agathe: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, FRINGE[dir]); // un foulard noué sur la nuque
      part(q, dir === 'up' ? 'M-7 1 C-8.4 -6 -5.6 -10 0 -10 C5.6 -10 8.4 -6 7 1 Q0 5 -7 1 Z' : dir === 'side' ? 'M-7 1 C-8.6 -6 -5.4 -10 0 -10 C4 -10 6.2 -7.4 6 -4.6 Q-1 -5.4 -7 1 Z' : 'M-7 -2 C-8 -7.4 -5 -10 0 -10 C5 -10 8 -7.4 7 -2 Q0 -7.6 -7 -2 Z', k.accent, 1.2, 1.4);
      if (dir !== 'down') locks(q, k.accent, dir === 'side' ? [[-6, 0, -9, 2, -10, 5, 2.4], [-6, 1, -7, 4, -7, 7, 2.2]] : [[0, 3, -2, 5, -3, 8, 2.4], [0, 3, 2, 5, 3, 7.4, 2.4]]); },
    helene: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[-2, -3, -6.6, 2, -4.6, 9, 4], ...FRINGE.side] : dir === 'up' ? [...mirror([[-2, -3, -6.8, 1, -4.6, 7, 3.8]]), [0, -3, -1, 5, -2.6, 12, 4]] : [[4, -4, 7, 1, 5.6, 6, 3], [-4, -4, -7.4, 3, -4.4, 11.6, 3.8], ...FRINGE.down]); },
    colombe: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[-2, -5, -7.6, 1, -5, 6.4, 4.2], [-1, -5, -3.6, 1, -2, 6, 3.6], ...FRINGE.side.slice(0, 2)] : dir === 'up' ? [...mirror([[-1, -6, -7.4, 0, -5, 6.4, 4], [0, -6, -3, 0, -2, 6.6, 3.6]])] : [...mirror([[-3, -6, -7.6, 0, -5.2, 6.4, 3.4]]), [0, -7.6, -4, -5, -3.6, -0.8, 3], [0, -7.6, 0, -4, 0, -1.2, 3], [0, -7.6, 4, -5, 3.6, -0.8, 3]]); const x = dir === 'up' ? 5 : -5; for (const [a, b] of [[-1.6, 0], [1.6, 0], [0, -1.7], [0, 1.6]]) dot(q, x + a, -5 + b, 1.2, k.accent); px(q, x - 0.5 | 0, -5, 1, 1, '#ffe868'); },
    nestor: (q, k, dir) => { cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[-1, -7.6, -7, -4, -6, 2.6, 3.6], [-1, -7.6, -3.4, -3, -3, 2, 3.2], [0, -7.6, 1, -4, 0.4, 0.6, 3], [0, -7.6, 4.8, -6, 5.4, -0.6, 3.2]] : dir === 'up' ? FRINGE.up : [...mirror([[-1, -7.8, -6.8, -5, -6, 2, 3.4], [-0.4, -7.8, -3, -5, -2.8, -0.8, 3]]), [0, -7.8, 0.4, -4, 0.2, -1, 2.8]]); locks(q, k.hair, [[0, -7, 0, -11, 2.6, -11, 2.4]]); if (dir !== 'side') locks(q, BONE, [[dir === 'up' ? 3 : -3, -7, dir === 'up' ? 7 : -7, -10, dir === 'up' ? 8 : -8, -12, 2.4]]); },
    yvon: (q, k, dir) => { if (dir === 'up') cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[-2, -3, -5.6, 0, -4.4, 4.6, 3.6]] : dir === 'up' ? FRINGE.up : mirror([[-4, -3, -6.6, 0, -5.4, 4, 2.8]])); beard(q, dir, k.hair, 2.6);
      part(q, 'M-4.6 -4 Q-4.4 -9.6 0 -9.8 Q4.4 -9.6 4.6 -4 Z', k.accent, 1, 1.4); line(q, 'M-4.4 -4.8 Q0 -6 4.4 -4.8', k.frame, 1.5); part(q, dir === 'up' ? 'M-10 -2.6 Q0 -7 10 -2.6 Q0 2 -10 -2.6 Z' : 'M-10 -2.4 Q-4 -5.4 0 -5.4 Q4 -5.4 10 -2.4 Q0 -4 -10 -2.4 Z', k.accent, 0.9, 0.9); if (dir === 'up') { part(q, 'M-4.6 -4 Q-4.4 -9.6 0 -9.8 Q4.4 -9.6 4.6 -4 Q0 -2.6 -4.6 -4 Z', k.accent, 1, 1.4); line(q, 'M-4.6 -4.2 Q0 -2.8 4.6 -4.2', k.frame, 1.4); } },
    firmin: (q, k, dir) => { if (dir === 'up') cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[-2, -4, -5.6, -1, -4.4, 3.4, 3.4], [-1, -4, -1.6, -1, -1, 1.6, 2.4], [2, -4, 5, -3, 4.8, -0.2, 2.2]] : dir === 'up' ? FRINGE.up : [...mirror([[-3, -4, -6.2, -2, -5.2, 1.8, 2.6]]), [-1, -4, -3, -3, -2.6, -0.4, 2.4], [1, -4, 3, -3, 1.6, -0.6, 2.4]]);
      part(q, dir === 'side' ? 'M-6 -3.4 Q-6.6 -9.4 0 -9.6 Q6.4 -9.4 6 -4 Q0 -5 -6 -3.4 Z' : 'M-6.4 -3.6 Q-7 -9.6 0 -9.8 Q7 -9.6 6.4 -3.6 Q0 -5.4 -6.4 -3.6 Z', k.accent, 1.2, 1.5); if (dir === 'side') part(q, 'M2 -4.4 Q6.6 -5 9.4 -2.2 Q5.6 -2.6 2 -2.6 Z', '#241c30', 0.4, 0.4); if (dir === 'down') { part(q, 'M-5.4 -4 Q0 -5.8 5.4 -4 Q4.6 -1.8 0 -2.2 Q-4.6 -1.8 -5.4 -4 Z', '#241c30', 0.5, 0.4); dot(q, 0, -6.9, 1.2, k.frame); } },
    philemon: (q, k, dir) => { if (dir === 'up') cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[-2, -4, -6.6, 0, -4.6, 5, 4], [-1, -4, -2.4, 0, -1.4, 3.6, 2.8]] : dir === 'up' ? [...mirror([[-2, -4, -7, 0, -4.8, 5, 4]]), [0, -4, 0, 2, 0, 7.4, 3.6]] : mirror([[-3, -4, -7.4, -1, -5.8, 4.4, 3.4], [-5, 0, -7.4, 2, -5.4, 5.4, 2.4]])); if (dir === 'up') part(q, 'M0 5.4 l-3 -1.6 l0.6 3.6 l2.4 -1 l2.4 1 l0.6 -3.6 Z', k.top, 0.4, 0.5);
      part(q, 'M-4.6 -4 L-5 -14.6 Q0 -15.8 5 -14.6 L4.6 -4 Z', k.accent, 1.3, 1.8); line(q, 'M-4.6 -6 Q0 -7 4.6 -6', k.frame, 1.7); part(q, 'M-8 -4.2 Q0 -7 8 -4.2 Q0 -2.4 -8 -4.2 Z', k.accent, 0.6, 0.6); },
    basile: (q, k, dir) => { if (dir === 'up') cap(q, dir, k.hair); locks(q, k.hair, dir === 'side' ? [[-2, -4, -5.4, 0, -4.2, 4.4, 3.4]] : dir === 'up' ? FRINGE.up : mirror([[-4.8, -3, -6.2, 0, -5.4, 3, 1.8]]));
      if (dir !== 'up') { const x = dir === 'side' ? 3 : 0; const c = ramp(k.hair)[0]; if (dir === 'side') { px(q, 1, 3, 4, 1, c); px(q, 0, 2, 1, 1, c); } else { px(q, -3, 3, 6, 1, c); px(q, -4, 2, 1, 1, c); px(q, 3, 2, 1, 1, c); } px(q, x - 1, 5, 2, 2, c); dot(q, dir === 'side' ? -1.6 : -5.2, 3, 0.8, k.frame); }
      q.translate(0, -1); const d = 'M-6 -3 Q-6.6 -11.4 0 -11.8 Q6.6 -11.4 6 -3 Q0 -5 -6 -3 Z'; part(q, d, k.accent, 1.2, 1.5); q.save(); q.clip(new Path2D(d)); line(q, 'M-7 -7 Q0 -9 7 -7', k.feather, 2); line(q, 'M4.4 -6.8 L7 -6', shade(k.feather, -0.3), 2); q.restore(); part(q, 'M-6.6 -3.2 Q0 -5.4 6.6 -3.2 L6.4 -1.4 Q0 -3.6 -6.4 -1.4 Z', k.frame, 0.5, 0.6); dot(q, 0, -12.4, 1.9, k.feather); },
  };
  HAIR.ursule_nez = HAIR.ursule;

  // ---------- Postures : comment chacun se tient quand il ne fait rien ----------
  // l, r : [coude x, y, main x, y] à gauche et à droite de l'écran, y compté depuis l'épaule ; s : le bras proche, de profil.
  // turn : de quel côté regarde le visage ; dos : les mains sont derrière.
  const ON_HIP = [-8.6, 5.4, -4.4, 9], flipArm = ([a, b, c, d]) => [-a, b, -c, d];
  const STANCE = {
    hero: { turn: -1, l: [-7.4, 5, -5, 8.6], r: [7.8, 5.6, 5.8, 9.6], s: [-1.8, 5.8, 2.6, 8.4] },
    maelle: { turn: 1, l: [-6.4, 6, -1.4, 9.2], r: [6.4, 6, 1.6, 8.6], s: [-1, 6, 3.4, 8.2] }, // les mains dans le tablier
    bastien: { turn: -1, l: [-8.4, 6.6, 2.6, 6.2], r: [8.4, 6.8, -2.2, 8], s: [-1.4, 6.6, 4.6, 6.4] }, // bras croisés
    tibere: { turn: 1, l: ON_HIP, r: [7.4, 6, 7.6, 10.2], s: [-3.4, 5.4, 0.8, 8.6] },
    odile: { turn: -1, l: [-6.2, 6.4, -0.8, 9.4], r: [6.2, 6.4, 1.4, 9.8], s: [-1, 6.4, 3.4, 9] },
    anselme: { turn: 1, l: [-6.8, 6.4, -1, 8.4], r: [6.8, 6.4, 1, 8.4], s: [-0.8, 6.6, 3.8, 7.6] }, // les mains dans les manches
    lison: { turn: -1, dos: 1, l: [-6.4, 4.8, -2.6, 8], r: [6.4, 4.8, 2.6, 8], s: [-2.6, 5.4, -3, 8.6] }, // elle cache quelque chose
    rosalie: { turn: -1, l: [-6.4, 6, -2, 9.4], r: flipArm(ON_HIP), s: [-3.2, 5.4, 0.8, 8.6] },
    gaspard: { turn: 1, l: [-9.8, 5.8, -4.8, 9.8], r: [9.8, 5.8, 4.8, 9.8], s: [-3.6, 6, 1.4, 9] }, // les pouces dans la ceinture
    agathe: { turn: -1, l: [-6.2, 5.4, -1.4, 6.6], r: [6.2, 5.4, 1.6, 7.2], s: [-0.4, 5.8, 3.4, 6] }, // le baluchon contre elle
    helene: { turn: 1, l: [-6.2, 6.4, 2.4, 5.8], r: [6.2, 6.6, -2, 7.8], s: [-0.8, 6.6, 3.6, 5.4] }, // elle se tient les bras
    mathis: { turn: -1, l: [-6, 6, -3.6, 8.4], r: [6, 6.4, -2, 6.4], s: [-1, 6, 2.8, 7] }, // il se tient le poignet
    sibylle: { turn: -1, l: [-6.4, 6.2, -1.2, 8.8], r: [6.6, 5.6, 3, 3.4], s: [-0.8, 6.4, 3.6, 4.6] },
    philemon: { turn: 1, l: [-7.8, 5.8, -2.8, 3.8], r: [7.4, 6, 7, 10.2], s: [-1.4, 6, 3.4, 4.2] }, // une main au revers
    colombe: { turn: -1, l: [-6.2, 6.6, 3, 7], r: [6.6, 5.4, 3.8, 1], s: [-0.4, 5.6, 4, 1.4] }, // un doigt sur la joue
    firmin: { turn: 1, l: [-7.6, 5.4, -2, 3.6], r: [7.6, 5.8, 6, 9.6], s: [-1, 6, 3, 3.8] }, // une main sur la sangle
    yvon: { turn: -1, dos: 1, l: [-7.4, 5.6, -3, 9], r: [7.4, 5.6, 3, 9], s: [-3, 5.8, -3.4, 9] },
    ursule: { turn: 1, l: [-6.8, 6.6, 2.4, 6.4], r: [6.8, 6.8, -2, 7.8], s: [-1, 6.8, 4, 6.4] },
    basile: { turn: -1, l: [-9.4, 4.4, -11, 0.8], r: ON_HIP.map((v, i) => i % 2 ? v : -v), s: [-0.4, 5, 5.8, 2.8] }, // il présente
    nestor: { turn: 1, l: [-7.6, 4.8, -4, 8.4], r: [7.6, 4.8, 4, 8.4], s: [-3, 4.8, 0.8, 8] }, // les poings sur les hanches
  };
  STANCE.ursule_nez = STANCE.ursule;

  // ---------- Gestes : ce que le corps dit pendant qu'on parle ----------
  // Même repère que les postures, pour des épaules moyennes ; y négatif : la main passe devant le visage.
  // nod : la tête tombe ou se relève ; bas : accroupi ; deux : le bras du fond suit, de profil.
  const HANG = { l: [-5.8, 6.2, -5.4, 10.6], r: [5.8, 6.2, 5.4, 10.6], s: [-0.6, 6.2, 0.4, 10.4] };
  const BEARDS = ['bastien', 'gaspard', 'anselme', 'yvon']; // leurs mains passent devant la barbe
  const POSE = {
    joie: { l: [-7.6, 4.6, -6, 0.9], r: [7.6, 4.6, 6, 0.9], s: [1, 5.2, 6, 1.4], deux: 1 },
    leve: { l: [-8.6, 0.4, -6.2, -14], r: [8.6, 0.4, 6.2, -14], s: [2, 0.6, 5, -14], deux: 1, nod: 1 }, // les deux mains au-dessus de la tête
    rire: { l: [-6.6, 6, -1.6, 7.2], r: [6.6, 6, 1.8, 8.2], s: [-0.8, 6.4, 3.6, 7.6], nod: -1 },
    peine: { l: [-5.8, 6.6, 1.6, 7.4], r: [6, 4.8, 3, -2.8], s: [2, 4.8, 5, -2.4], nod: 1 }, // la main sur les yeux
    triste: { ...HANG, nod: 1 },
    peur: { l: [-5.6, 5.8, -2.2, 1.6], r: [5.6, 5.8, 2.4, 1.8], s: [1.2, 5.8, 4.4, 1.4], deux: 1 },
    surprise: { l: [-7.8, 4.8, -9.4, 1.4], r: [7.8, 4.8, 9.4, 1.4], s: [1.2, 4.8, 6.8, 1.6], deux: 1, nod: -1 },
    colere: { l: [-7.8, 5.8, -6.8, 10], r: [7.8, 5.8, 6.8, 10], s: [-2.8, 5.6, -2, 9.8] },
    doute: { l: [-5.8, 6.8, 2.8, 7.4], r: [5.8, 6.4, 2.6, 0.9], s: [0.6, 6.4, 4, 0.9] }, // la main au menton
    tendre: { l: [-5.8, 6.2, -4.8, 10.2], r: [6, 5.8, 0.6, 4.2], s: [0.2, 5.8, 3.4, 4] }, // la main sur le cœur
    clos: { l: [-6, 6.4, -0.8, 7.2], r: [6, 6.4, 1, 7.2], s: [-0.6, 6.4, 3.6, 7], nod: 1 },
    mains: { l: [-6.4, 6, -3.2, 5], r: [6.4, 6, 3.4, 5], s: [0.8, 6.2, 6, 5], deux: 1, nod: 1 }, // il regarde ses mains
    montre: { r: [7.6, 4, 11, 1.4], s: [2.4, 4, 8.6, 2] },
    parle: { r: [7, 5, 7.6, 2], s: [1, 5.2, 6.4, 3.4] },
    bouche: { l: [-5.8, 6.6, 1.8, 7.2], r: [6, 5, 1.6, -0.6], s: [1.8, 5, 5, -0.4] },
    cache: { dos: 1, l: [-6.4, 5.2, -2.6, 8.4], r: [6.4, 5.2, 2.6, 8.4], s: [-3, 5.6, -3.6, 9] },
    bol: { l: [-6.4, 4.6, -3.2, 4.4], r: [6.4, 4.6, 3.2, 4.4], s: [2, 4.8, 7.2, 4.4], deux: 1 }, // un bol trop plein, à deux mains
    serre: { l: [-6.6, 4.4, -1.6, 3.4], r: [6.6, 4.4, 1.8, 3], s: [2, 4.4, 7.4, 3.6], deux: 1, nod: 1 }, // dans les bras
    assis: { bas: 5, l: [-6, 5.4, -2.6, 8], r: [6, 5.4, 2.8, 8], s: [0, 5.6, 4.4, 7.6], nod: 1 },
  };
  // Le petit geste que chacun fait sans y penser, quand personne ne lui parle.
  const TIC = {
    hero: { r: [7.6, 1, 4.6, -8] }, // se gratte la tête
    maelle: { r: [7.2, 1.6, 2.6, -7], s: [2.4, 3, 5, -6] }, // la farine, du revers de la main
    bastien: { l: [-6.6, 1, -3.4, -11], s: [-1.4, 1, -1, -11], nod: 1 }, // passe la main sur son crâne
    tibere: { l: [-7.4, 1, -6.6, -8], s: [2.6, 2, 6.6, -8], nod: 1 }, // le bord du chapeau
    odile: { r: [6, 4.6, 4.2, -4.6], s: [2.4, 4.6, 5.6, -4.4] }, // remonte ses lunettes
    anselme: { turn: -1, nod: -1 }, // il regarde le ciel
    lison: { turn: 1, r: [6.6, 2, 3.8, -7], s: [3, 3, 6, -6.6] }, // guette, la main en visière
    rosalie: { turn: 1, r: [6, 5.8, 0.6, 4.2], s: [0.2, 5.8, 3.4, 4], nod: 1 },
    gaspard: { r: [6.6, 1, 4.6, -5], s: [-1.4, 1, -2.4, -5], nod: 1 }, // se frotte la nuque
    agathe: { turn: 1 },
    helene: { turn: -1 }, // un regard derrière elle
    mathis: { turn: 1, r: [6, 5, 1.8, -1.6], s: [1.8, 5, 5, -1.4] }, // s'essuie le nez
    sibylle: { r: [6, 5.4, 1.8, -0.6], s: [1.8, 5.4, 5, -0.4], nod: 1 }, // une herbe sous le nez
    philemon: { l: [-6.2, 6.2, -1.4, 3.6], r: [6.4, 6.4, 1.6, 4.4], s: [0.8, 6.2, 5.4, 4], nod: 1, montre: 1 }, // sa montre
    colombe: { turn: 1, r: [6.6, 4, 6, -1.4], s: [0, 4, 1, -1.4] }, // une boucle autour du doigt
    firmin: { l: [-6.4, 6, -3.2, 5], r: [6.4, 6, 3.4, 5], s: [0.8, 6.2, 6, 5], nod: 1 }, // l'encre sur ses doigts
    yvon: { turn: 1, r: [7.8, 1.6, 7, -4.6], s: [-1, 2, -2.6, -4.6] }, // « Hein ? »
    ursule: { turn: -1, r: [6, 5, 3.4, -0.8], s: [1.8, 5, 5.4, -0.6] }, // en confidence
    basile: { l: [-6.6, 4.6, -2.6, -0.8], s: [2, 4.6, 5.8, -0.6] }, // lisse sa moustache
    nestor: { r: [7.4, 1.4, 4.8, -6.4], s: [3, 2, 5.6, -6.4] }, // au garde-à-vous
  };
  TIC.ursule_nez = TIC.ursule;
  // Le geste de quelqu'un qui raconte. Les absents de cette liste parlent sans bouger, et c'est leur caractère.
  const TALKS = { maelle: 'parle', tibere: 'parle', odile: 'tendre', lison: 'montre', rosalie: 'tendre', gaspard: 'parle', sibylle: 'montre', colombe: 'joie', firmin: 'mains', yvon: 'tic', ursule: 'bouche', ursule_nez: 'bouche', basile: 'montre', nestor: 'montre', agathe: 'mains' };
  function posture(id, name) {
    const base = STANCE[id], p = name === 'tic' ? TIC[id] : POSE[name]; if (!p) return base;
    const k = LOOKS[id], f = k.big ? 1.4 : k.small ? 0.86 : 1, fit = a => [a[0] * f, a[1], a[2] * (k.big && a[3] < 0 ? 1.1 : f), a[3]], side = a => p[a] ? fit(p[a]) : base.dos ? fit(HANG[a]) : base[a];
    return { ...base, dos: 0, ...p, l: side('l'), r: side('r'), s: side('s') };
  }

  // ---------- Corps ----------
  // Mesures : hanche, taille, épaule, tête ; demi-largeurs d'épaule, de taille, de hanche.
  const frame = k => k.small ? { hip: -6.8, waist: -8.4, sho: -12.4, head: -18.8, S: 4, T: 3.5, H: 3.8, U: 0.64 } : k.big ? { hip: -11.8, waist: -14, sho: -21.8, head: -28.2, S: 7.2, T: 6.2, H: 5.8, U: 0.9 }
    : k.girl ? { hip: -10.2, waist: -12.8, sho: -18.4, head: -25, S: 4.6, T: 3.3, H: 4.4, U: 0.84 } : { hip: -11.6, waist: -13.6, sho: -20.2, head: -26.8, S: 5.4, T: 4.3, H: 4.6, U: 0.86 };
  const boot = (q, x, y, col, side, tilt = 0) => { q.save(); q.translate(x, y); q.rotate(tilt); part(q, side ? 'M-1.7 -3.8 L1.3 -3.8 L1.6 -2.1 L3.3 -1.5 Q4 -0.8 3.7 0 L-1.6 0 Q-2.2 -1.4 -1.7 -3.8 Z' : 'M-1.5 -3.8 L1.5 -3.8 Q2.3 -1.3 1.9 0 L-1.9 0 Q-2.3 -1.3 -1.5 -3.8 Z', col, 0.8, 0.9); line(q, side ? 'M-1.5 -3.4 L1.3 -3.4' : 'M-1.3 -3.4 L1.3 -3.4', ramp(col)[3], 0.9); q.restore(); };
  const bench = document.createElement('canvas'); // une seule toile de travail : changer sa largeur l'efface
  function draw(id, dir, step, { blink, breath, tool, hit = 0, pose: name, mood, open = 0, up: raised = 0, sit } = {}) {
    const k = LOOKS[id], big = bench, q = big.getContext('2d', { willReadFrequently: true }); big.width = CW * K; big.height = CH * K; q.scale(K, K); q.translate(CW / 2, CH - 1); q.lineJoin = q.lineCap = 'round';
    const side = dir === 'side', up = dir === 'up', m = frame(k), rest = (step === 'rest' || name === 'leve' || name === 'bol') && !tool && posture(id, name), phase = step === 'rest' ? null : step * Math.PI / 4, swing = phase === null ? 0 : Math.sin(phase), raise = near => phase === null ? 0 : Math.max(0, (near ? 1 : -1) * Math.cos(phase)), bob = breath || (phase !== null && step % 4 > 0 && step % 4 < 3) ? 1 : 0, nod = breath || (phase !== null && step % 4 > 1) ? 1 : 0, squat = sit ? -10.4 - m.hip : rest && rest.bas ? k.small ? 3 : rest.bas : 0, dangle = sit ? Math.min(0, squat) : 0, knee = 5.6 * Math.max(0.86, m.U), { S, T, H, U } = m, hip = m.hip + squat, waist = m.waist + bob + squat, sho = m.sho + bob + squat, dim = shade(k.top, -0.16), lean = side && k.old ? 1 : 0;
    const pants = k.dress ? shade(k.skin, -0.12) : k.bottom, lw = k.big ? 4.8 : k.small ? 3.3 : k.dress ? 2.6 : 4, runs = side && id === 'hero' ? Math.abs(swing) : 0;

    const at = y => sho + (y < 0 ? y : y * U) - raised * 1.2; // au-dessus de l'épaule, on vise le visage : pas de mise à l'échelle

    // jambes
    if (side && sit) {
      const leg = near => { const x = knee + (near ? 0 : 1); limb(q, [[near ? -0.8 : 0, hip - 0.4], [x, hip], [x + 0.2, -3.8 + dangle]], lw, near ? pants : shade(pants, -0.22)); boot(q, x + 0.2, dangle, near ? k.boots : shade(k.boots, -0.2), true); };
      leg(false); if (!tool) farArm(); leg(true);
    } else if (side) {
      const leg = (d, near) => {
        const c = near ? pants : shade(pants, -0.22), b = near ? k.boots : shade(k.boots, -0.2), up = raise(near), heel = Math.max(0, -d) * (1 - up), x = d * (id === 'hero' && !rest ? 6.4 : 4.6) * U + (Math.abs(d) > 0.3 ? 0 : near ? -0.4 : 0.8), y = -up * 2.6 * U - heel * 1.3;
        limb(q, [[near ? -0.2 : 0.4, hip], [d * 2 * U + 0.6 + up * 2.6 * U + heel * 0.6, hip * 0.52 - up * 0.8], [x - heel * 0.4, -3.8 + y]], lw, c); boot(q, x, y, b, true, heel * 0.5 + up * 0.25 - Math.max(0, d) * 0.18);
      };
      const apart = rest && phase === null ? 0.34 : 0; leg(-swing - apart, false); if (!tool) farArm(); leg(swing + apart, true);
    } else for (const s of [-1, 1]) { const d = swing * -s * (up ? -1 : 1), lift = raise(s < 0 !== up) * 2.4 + Math.max(0, -d) * 1.2 + (rest && !sit && s === rest.turn ? 1 : 0) - dangle, c = s < 0 ? pants : shade(pants, -0.12), x = s * (H * 0.66 + (rest ? 0.7 : 0.2)); limb(q, [[s * H * 0.5, hip], [x + s * (0.2 + squat * 0.5), hip * 0.5 - lift * 0.5 - squat * 0.3], [x, -4 - lift]], lw, c); boot(q, x + s * 0.3, -lift, s < 0 ? k.boots : shade(k.boots, -0.12), false); }

    // bras : épaule, coude, main ; manche jusqu'au poignet, ou retroussée au coude
    function arm(sx, sy, ex, ey, hx, hy, near, ink) {
      const c = near ? k.top : dim, skin = near ? k.skin : shade(k.skin, -0.14), w = k.big ? 4.2 : k.small ? 2.7 : k.girl ? 2.9 : 3.4;
      if (k.bare) { limb(q, [[ex, ey], [hx, hy]], w * 0.82, skin); limb(q, [[sx, sy], [ex, ey]], w, c); } else { const t = 0.62; limb(q, [[sx, sy], [ex, ey], [ex + (hx - ex) * t, ey + (hy - ey) * t]], w, c); }
      if (k.bandage && near) { const a = ex + (hx - ex) * 0.55, b = ey + (hy - ey) * 0.55; line(q, `M${a - 1.5} ${b} L${a + 1.5} ${b + 0.4}`, BONE, 1.8); }
      dot(q, hx, hy, k.big ? 1.9 : k.small ? 1.3 : 1.6, skin); if (ink) px(q, Math.floor(hx), Math.floor(hy), 1, 1, ink); // de l'encre sur les doigts
    }
    function farArm() { if (rest && rest.deux) return arm(1.6, sho + 2.4, rest.s[0] + 1.4, at(rest.s[1]), rest.s[2] + 1.2, at(rest.s[3]) - 0.8, false, k.ink); const r = runs * swing; arm(1.2 + runs, sho + 2.2, 1.6 + swing * 1.8 + r * 2.4, sho + (6 - runs * 1.6) * U, 2.4 + swing * 4 + r * 4.4, sho + (9.4 - Math.max(0, swing) * 1.6 - runs * 3.6) * U, false, k.ink); }

    const pose = (list, s) => { const [ex, ey, hx, hy] = list, w = up ? -1 : 1; arm(s * (S - 0.7), sho + 2.3, w * ex, at(ey) + raised * 0.6, w * hx, at(hy), s < 0, s > 0 ? k.ink : null); }, face = a => !up && a[3] < (BEARDS.includes(id) ? 6 : 1), stand = late => { for (const [a, s] of [[up ? rest.r : rest.l, -1], [up ? rest.l : rest.r, 1]]) if (!!late === face(a)) pose(a, s); }; // la main au visage se peint après la tête
    const near = () => arm(-0.4, sho + 2.4, rest.s[0], at(rest.s[1]) + raised * 0.6, rest.s[2], at(rest.s[3]), true);
    if (rest && !side && !!rest.dos !== up) stand(); // ces bras-là passent derrière le corps

    // robe ou jupe : la taille serrée, l'ourlet qui suit le pas
    const sway = side ? 0 : swing * 0.7;
    if (k.dress) {
      const hem = k.robe ? -1.4 : -4 * U, w = side ? T - 0.2 : T, e = (side ? H + 0.6 + Math.abs(swing) * 1.6 : H + (k.robe ? 1.6 : 3)), y = waist - 0.6;
      if (side && sit) part(q, `M${-w} ${y} Q${-w - 1.6} ${hip} ${-w - 0.8} ${hip + 2.6} L${knee - 2.6} ${hip + 3} L${knee - 3} ${hem + dangle} L${knee + 2.6} ${hem + dangle} L${knee + 2.4} ${hip - 0.4} Q${knee} ${hip - 2.4} ${w} ${y + 1} L${w} ${y} Z`, k.bottom, 1.2, 1.6);
      else part(q, `M${-w} ${y} C${-w - 1.4} ${y + 3} ${-e} ${hem - 5} ${-e + sway} ${hem - 0.6} Q${sway} ${hem + 1.6} ${e + sway} ${hem - 0.6} C${e} ${hem - 5} ${w + 1.4} ${y + 3} ${w} ${y} Z`, k.bottom, 1.2, 1.6);
      const c = ramp(k.bottom); if (side && sit) line(q, `M${knee + 0.6} ${hip + 1} L${knee + 0.4} ${hem + dangle - 1} M${knee - 1.4} ${hip + 2.6} L${knee - 1.6} ${hem + dangle - 1}`, c[1], 0.9); else [-0.78, -0.5, -0.2, 0.1, 0.4, 0.68].forEach((f, i) => line(q, `M${f * w} ${y + 2.6} Q${f * e * 0.9} ${hem - 4} ${f * e + sway} ${hem + 0.2}`, i % 2 ? c[1] : c[3], i % 2 ? 1 : 0.9));
    }
    // buste
    const low = k.dress ? m.hip - 1 : hip + 0.8, body = side ? `M${-S * 0.68 + runs} ${sho + 1.6} Q${-S * 0.4 + runs} ${sho - 0.4} ${0.2 + runs} ${sho - 0.5} Q${S * 0.66 + runs} ${sho} ${S * 0.76 + runs} ${sho + 3.4} L${T * 0.8} ${waist} L${H * 0.76} ${low} L${-H * 0.74} ${low} L${-T * 0.72} ${waist} Z`
      : `M${-S} ${sho + 1.8} Q${-S + 0.6} ${sho} -1.8 ${sho - 0.6} L1.8 ${sho - 0.6} Q${S - 0.6} ${sho} ${S} ${sho + 1.8} L${T} ${waist} L${k.dress ? T + 0.5 : H} ${low} L${k.dress ? -T - 0.5 : -H} ${low} L${-T} ${waist} Z`;
    part(q, body, k.top, 1.2, 1.6);
    if (k.tunic) { const e = side ? H * 0.9 : H + 0.9, y = waist, b = hip + k.tunic * 0.62 * U; part(q, `M${side ? -T * 0.74 : -T} ${y} L${-e} ${b} Q0 ${b + 1.2} ${e} ${b} L${side ? T * 0.82 : T} ${y} Z`, k.top, 1.1, 1.4); if (!up) line(q, `M${side ? 1.6 : 0.4} ${y + 1} L${side ? 2 : 0.6} ${b + 0.6}`, ramp(k.top)[1], 0.9); if (id === 'philemon' || id === 'hero' || id === 'basile') line(q, `M${-e + 0.4} ${b - 0.4} Q0 ${b + 0.8} ${e - 0.4} ${b - 0.4}`, id === 'hero' ? BONE : k.belt, 1); }
    if (!side && !k.apron && !k.dress) { line(q, `M${-S * 0.42} ${sho + 5} Q-1 ${sho + 6.4} -0.2 ${sho + 5.4}`, ramp(k.top)[1], 0.8); }
    if (k.belt) { const y = waist + 0.2, x = side ? T * 0.86 : T + 0.2; line(q, `M${-x} ${y} Q0 ${y + 0.8} ${x} ${y}`, ramp(k.belt)[0], 2.6); line(q, `M${-x} ${y} Q0 ${y + 0.8} ${x} ${y}`, k.belt, 1.5); if (!up && !k.robe) px(q, side ? 1 : -1, Math.round(y - 0.4), 2, 2, '#ffe890'); if (k.robe && !up) { const X = side ? 1.6 : 1.4; line(q, `M${X} ${y + 0.6} L${X + 0.4} ${y + 6}`, k.belt, 1.1); } }
    if (k.apron) {
      const c = k.apron, y = waist, b = k.dress ? -5.4 * U : -6.6;
      if (up) { line(q, `M${-T} ${y} Q0 ${y + 1} ${T} ${y}`, c, 1.6); const Y = Math.round(y); px(q, -3, Y - 1, 2, 2, c); px(q, 1, Y - 1, 2, 2, c); px(q, -1, Y, 2, 1, ramp(c)[1]); px(q, -2, Y + 1, 1, 4, c); px(q, 1, Y + 1, 1, 4, ramp(c)[1]); }
      else if (side) { if (sit) part(q, `M0 ${hip - 0.4} L${T * 0.8} ${y} L${knee + 1.6} ${hip - 1.4} L${knee + 2.4} ${hip + 4} L${knee + 0.4} ${hip + 4} L${knee - 0.4} ${hip + 1.2} Z`, c, 0.8, 0.9); else part(q, `M${T * 0.1} ${y} L${T * 0.84} ${y} Q${H + 1} ${b - 4} ${H + 0.6} ${b} Q2.4 ${b + 1} 0.6 ${b} Z`, c, 0.8, 0.9); part(q, `M0.8 ${sho + 2.6} L${S * 0.62} ${sho + 3} L${T * 0.8} ${y} L0.6 ${y} Z`, c, 0.7, 0.8); }
      else { part(q, `M${-T + 0.2} ${y} L${T - 0.2} ${y} Q${H + 0.6} ${b - 4} ${H} ${b} Q0 ${b + 1.6} ${-H} ${b} Q${-H - 0.6} ${b - 4} ${-T + 0.2} ${y} Z`, c, 1, 1.2); part(q, `M${-S * 0.5} ${sho + 2.4} L${S * 0.5} ${sho + 2.4} L${T - 0.5} ${y} L${-T + 0.5} ${y} Z`, c, 0.9, 1); line(q, `M${-T} ${y} Q0 ${y + 0.8} ${T} ${y}`, ramp(c)[1], 1); line(q, `M${-S * 0.46} ${sho + 2.4} L${-S * 0.5} ${sho - 0.2} M${S * 0.46} ${sho + 2.4} L${S * 0.5} ${sho - 0.2}`, c, 1); }
    }
    if (id === 'philemon' && !up) { line(q, side ? `M2.6 ${sho + 2} L2.4 ${hip + 5}` : `M-1.8 ${sho + 1} L-1.2 ${hip + 5} M2 ${sho + 1} L1.6 ${hip + 5}`, k.belt, 0.9); for (let i = 0; i < 3; i++) dot(q, side ? 2.8 : 0.2, sho + 1.4 + i * 1.7, 1.3 - i * 0.15, BONE); }
    if (id === 'firmin' && !up) for (const y of [3, 6]) px(q, side ? 2 : 0, Math.round(sho + y), 1, 1, '#ffe890');
    if (k.bag) { line(q, side ? `M-2 ${sho + 0.6} Q2 ${sho + 4} 1 ${hip + 1}` : up ? `M4 ${sho + 0.6} L-4 ${hip}` : `M-4 ${sho + 0.6} L4 ${hip}`, ramp(k.bag)[0], 2.2); line(q, side ? `M-2 ${sho + 0.6} Q2 ${sho + 4} 1 ${hip + 1}` : up ? `M4 ${sho + 0.6} L-4 ${hip}` : `M-4 ${sho + 0.6} L4 ${hip}`, k.bag, 1.2); }
    // outil, puis bras
    if (tool) hold(q, arm, tool, hit, { side, sho, S, U, low: k.shawl || id === 'rosalie' ? 2 : 0, skin2: k.ink });
    else if (rest) { if (side) { if (!face(rest.s)) near(); } else if (!!rest.dos === up) stand(); }
    else if (side) { const r = -runs * swing; arm(-0.4 + runs, sho + 2.4, -1.1 - swing * 2 + r * 2.4, sho + (6.2 - runs * 1.6) * U, 0.4 - swing * 4.2 + r * 4.4, sho + (9.8 - Math.max(0, -swing) * 1.6 - runs * 3.8) * U, true); }
    else for (const s of [-1, 1]) { const f = swing * s, a = S - 0.7, fwd = Math.max(0, f), back = Math.max(0, -f), run = id === 'hero' ? 1 : 0; arm(s * a, sho + 2.3, s * (a + 1.7 + run * (fwd * 1.8 + back * 0.8)), sho + (6.2 - run * fwd * 0.6) * U, s * (a + 1.3 - fwd * (1 + run * 0.4) + run * back * 1.8), sho + (10 - fwd * (1.6 + run * 4.6) - back * (0.6 + run * 1.2)) * U, s < 0, s > 0 ? k.ink : null); }
    if (k.bag && !(side && up)) { const x = side ? -2.6 : up ? -5 : 5; part(q, `M${x - 2.6} ${hip - 0.6} h5.2 v4 q0 1 -1 1 h-3.2 q-1 0 -1 -1 Z`, k.bag, 0.8, 1); line(q, `M${x - 2.4} ${hip + 1.6} h4.8`, ramp(k.bag)[1], 0.9); px(q, Math.round(x - 0.5), Math.round(hip + 1), 1, 1, '#ffe890'); }

    // cou, foulard, châle
    limb(q, [[lean, sho + 0.6], [lean + 0.2, sho - 1.6]], 2.6, shade(k.skin, -0.24));
    if (k.shawl) { const c = k.scarf; part(q, side ? `M-3.2 ${sho - 0.6} Q0 ${sho - 1.6} 3.4 ${sho} Q4.6 ${sho + 4} 3 ${sho + 6} Q-1 ${sho + 8} -4 ${sho + 5.6} Q-4.4 ${sho + 1.6} -3.2 ${sho - 0.6} Z` : `M-2.4 ${sho - 0.8} Q0 ${sho + 0.4} 2.4 ${sho - 0.8} Q${S + 1.4} ${sho} ${S + 1.6} ${sho + 5} Q3 ${sho + 5.4} 0 ${sho + (up ? 9 : 7.4)} Q-3 ${sho + 5.4} ${-S - 1.6} ${sho + 5} Q${-S - 1.4} ${sho} -2.4 ${sho - 0.8} Z`, c, 1.1, 1.4); if (!up) line(q, side ? `M1.6 ${sho} Q2.4 ${sho + 3} 1.4 ${sho + 6}` : `M-1.8 ${sho} Q-0.4 ${sho + 4} 0 ${sho + 7} M1.8 ${sho} Q0.8 ${sho + 3} 0 ${sho + 5}`, ramp(c)[1], 0.9); }
    else if (k.scarf && id !== 'philemon') { const c = k.scarf; part(q, side ? `M-3 ${sho - 1.4} Q0.6 ${sho - 0.4} 3.4 ${sho - 1} Q3.8 ${sho + 1} 2.4 ${sho + 1.6} Q-0.8 ${sho + 2} -3.2 ${sho + 0.8} Z` : `M-3.4 ${sho - 1.2} Q0 ${sho} 3.4 ${sho - 1.2} Q4.4 ${sho + 0.6} 3 ${sho + 1.4} Q0 ${sho + 2.8} -3 ${sho + 1.4} Q-4.4 ${sho + 0.6} -3.4 ${sho - 1.2} Z`, c, 0.8, 0.9); if (id === 'hero') locks(q, c, side ? [[-2.6, sho + 0.4, -6 - Math.abs(swing), sho + 0.4, -8 - Math.abs(swing) * 1.6, sho + 3.4 + bob, 3]] : up ? [[0.6, sho + 0.6, 2.6, sho + 4, 1.6 + swing, sho + 9, 3.2]] : []); if (id !== 'hero' && !up) locks(q, c, [[side ? 2 : 0.6, sho + 1, side ? 2.6 : 1.4, sho + 4, side ? 2 : 1, sho + 7, 2.8]]); }
    else if (k.girl && !k.robe && !up) line(q, side ? `M-1 ${sho - 0.4} Q1.6 ${sho + 1} 2.8 ${sho}` : `M-2.4 ${sho - 0.4} Q0 ${sho + 1.8} 2.4 ${sho - 0.4}`, k.apron || BONE, 1.3);

    // tête
    q.save(); const bow = (rest ? rest.nod : POSE[mood] && POSE[mood].nod) || 0; q.translate(Math.round((side ? 0.6 + Math.max(0, bow) : 0) + lean + runs * 1.4), Math.round(m.head) + squat + Math.max(-1, nod + bow)); q.scale(HEAD, HEAD); turn = rest && !side ? rest.turn : 0;
    if (!up) { if (!side) for (const s of [-1, 1]) dot(q, s * 5.1, 1.4, 1.1, s < 0 ? k.skin : shade(k.skin, -0.12)); part(q, SKULL[side ? 'side' : 'down'], k.skin, 0.9, 1.1); q.save(); q.clip(new Path2D(SKULL[side ? 'side' : 'down'])); if (id !== 'bastien') px(q, -7, -7, 14, 5.6, ramp(k.skin)[1]); q.restore(); flat(q, () => { q.translate(turn, 0); gape = open; features(q, k, side ? 'side' : 'down', blink, mood); }); }
    else if (id === 'bastien') part(q, CAP.up, k.skin, 1.4, 1.6);
    gape = open; HAIR[id](q, k, dir, id); turn = gape = 0; q.restore();
    if (rest && side && face(rest.s)) near(); else if (rest && !side) stand(true);
    if (rest && rest.montre && !up) { const x = side ? 6 : 0, y = Math.round(at(3)); px(q, x - 1, y - 1, 3, 3, '#a87420'); px(q, x, y - 1, 2, 2, '#ffe890'); }
    return vote(big);
  }
  // Réduction : la teinte la plus fréquente de chaque carré de six sur six l'emporte, transparent compris.
  function vote(big) {
    const s = new Uint32Array(big.getContext('2d').getImageData(0, 0, CW * K, CH * K).data.buffer), [c, g] = mk(CW, CH), im = g.createImageData(CW, CH), d = new Uint32Array(im.data.buffer), n = new Map();
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const o = (y * CW * K + x) * K, a = s[o], far = (K - 1) * CW * K; if (a === s[o + K - 1] && a === s[o + far] && a === s[o + far + K - 1] && a === s[o + (far + CW * K >> 1) + (K >> 1)] && (a === 0 || a >>> 24 === 255)) { d[y * CW + x] = a; continue; }
      n.clear(); let best = 0, top = 0, clear = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const v = s[(y * K + j) * CW * K + x * K + i]; if (v >>> 24 < 128) { clear++; continue; } if (v >>> 24 < 255) continue; const m = (n.get(v) || 0) + 1; n.set(v, m); if (m > top) { top = m; best = v; } }
      if (clear < K * K / 2) d[y * CW + x] = best;
    }
    g.putImageData(im, 0, 0); return c;
  }

  // ---------- Outils de métier : ce qu'on tient, puis les bras par-dessus. n = 0 ou 1, les deux temps du geste ----------
  function hold(q, arm, tool, n, { side, sho, S, U, low, skin2 }) {
    const Y = Math.round(sho + 8.2 * U) + low, wood = '#a86c38', dark = '#643c28', cream = BONE;
    const prop = f => { const [c, g] = mk(CW, CH), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x + CW / 2, y + CH - 1, w, h); }; f(R, (x, y, rx, ry, col) => ell(g, x + CW / 2, y + CH - 1, rx, ry, col)); q.save(); q.imageSmoothingEnabled = false; q.drawImage(outline(c), -CW / 2, -CH + 1); q.restore(); };
    const both = (lx, ly, rx, ry) => { for (const [s, x, y] of [[-1, lx, ly], [1, rx, ry]]) { const sx = s * (S - 0.7), sy = sho + 2.3; arm(sx, sy, (sx + x) / 2 + s * 1.7, (sy + y) / 2 + 1.6, x, y, s < 0, s > 0 ? skin2 : null); } };
    const reach = (x, y, near = true) => arm(near ? -0.4 : 1.4, sho + 2.4, (x + 0.4) / 2 - 0.4, (sho + 2.4 + y) / 2 + 1.8, x, y, near);
    if (side) {
      if (tool === 'marteau') { if (n) { prop(R => { R(9, Y - 1, 5, 1, wood); R(12, Y - 4, 4, 6, '#7c88a4'); R(12, Y - 4, 1, 6, '#dce4f4'); }); reach(8.4, Y - 0.4); } else { prop(R => { const y = Math.round(sho); R(11, y - 11, 1, 10, wood); R(8, y - 14, 7, 4, '#7c88a4'); R(8, y - 14, 7, 1, '#dce4f4'); }); arm(-0.4, sho + 2.4, 6, sho + 4, 10.6, sho - 1.4, true); } return; }
      if (tool === 'canne') { prop(R => { for (let i = 0; i < 8; i++) R(3 + i, Y + 2 - n - (i * 0.7 | 0), 1, 1, wood); }); reach(6.4, Y - n); return; }
      if (tool === 'luth') { reach(9, Y - 5.4, false); prop((R, E) => { for (let i = 0; i < 7; i++) R(5 + i, Y - 1 - i, 2, 2, dark); R(11, Y - 9, 2, 3, wood); E(3, Y + 2, 4.2, 3.8, '#8c4820'); E(2.6, Y + 1.6, 3, 2.6, '#dc9440'); R(3, Y + 1, 1, 1, dark); }); reach(1.6 + n * 1.4, Y + 0.6 + n * 1.6); return; }
      if (tool === 'chope') { prop(R => { R(8, Y - 5 - n, 5, 6, '#94542c'); R(8, Y - 5 - n, 1, 6, '#d88c40'); R(8, Y - 6 - n, 5, 2, cream); }); reach(7.6, Y - 1.6 - n); return; }
      prop(R => { R(6, Y - 1 - n, 8, 3, '#f4f0ff'); R(6, Y + 2 - n, 6, 3 + n, '#d8d0f0'); R(6, Y + 1 - n, 8, 1, '#b8b0d8'); }); reach(7, Y - n); return; // linge
    }
    const T = {
      balai: () => { prop(R => { const at = i => 7 + Math.round(i * (n ? 0.22 : -0.03)); for (let i = 0; i < 17; i++) R(at(i), Y - 8 + i, 1, 1, '#dca860'); const x = at(17); R(x - 2, Y + 8, 5, 1, '#c84040'); R(x - 2, Y + 9, 5, 2, '#f0d070'); R(x - 3, Y + 11, 7, 1, '#b88830'); }); both(3.4, Y - 3, 7.2 + n, Y + 1); },
      papier: () => { prop(R => { R(-4, Y - 6 - n, 9, 9, cream); R(4, Y - 6 - n, 1, 9, '#d0c8d8'); for (const i of [0, 2, 4]) R(-3, Y - 4 - n + i, i === 4 ? 3 : 6, 1, '#9890b0'); }); both(-4.4, Y - n, 5, Y - n); },
      lettre: () => { prop(R => { R(-3, Y - 3, 7, 5, cream); R(-3, Y + 1, 7, 1, '#d0c8d8'); R(-2, Y - 2, 1, 1, '#a8a0b8'); R(2, Y - 2, 1, 1, '#a8a0b8'); R(0, Y - 1, 1, 1, '#e84860'); }); both(-3.6, Y + 0.6, 4.4, Y + 0.6); },
      pain: () => { prop(R => { R(-5, Y - 2, 11, 4, '#d88c40'); R(-4, Y - 3, 9, 1, '#f8c878'); R(-5, Y + 1, 11, 1, '#94542c'); for (const x of [-3, 0, 3]) R(x, Y - 2, 1, 2, '#fff0c0'); }); both(-5, Y + 0.6, 5.6, Y + 0.6); },
      linge: () => { prop(R => { R(-5, Y - 2 - n, 11, 6, '#f4f0ff'); R(-5, Y + 3 - n, 11, 1, '#b8b0d8'); R(-2, Y - 1 - n, 1, 4, '#d0c8e8'); R(2, Y - 2 - n, 1, 4, '#d0c8e8'); }); both(-5, Y - 1 - n, 5.6, Y - 1 - n); },
      luth: () => { prop((R, E) => { for (let i = 0; i < 8; i++) R(-3 - i, Y - (i * 0.8 | 0), 2, 2, dark); R(-12, Y - 8, 2, 3, wood); E(2, Y + 2, 4.8, 4, '#8c4820'); E(1.6, Y + 1.6, 3.6, 2.8, '#dc9440'); R(1, Y + 1, 2, 1, dark); }); both(-8, Y - 3.4, 2.4, Y + 1 + n * 1.8); },
      bateau: () => { both(-3.4 + n, Y + 2, 4 - n, Y + 2); prop(R => { R(0, Y - 5, 1, 4, wood); R(1, Y - 4, 2, 2, cream); R(-4, Y - 1, 9, 1, '#e8b070'); R(-3, Y, 7, 2, '#a8643c'); }); },
      seau: () => { prop(R => { R(-3, Y - 1, 7, 7, '#7c88a8'); R(-3, Y - 1, 1, 7, '#c0d0e8'); R(-2, Y - 1, 5, 1, '#f8d060'); if (n) { R(-6, Y + 5, 1, 1, '#f8d060'); R(-8, Y + 6, 1, 1, '#f8d060'); } }); both(-3.6, Y + 1, 4.2, Y); },
      bol: () => { prop(R => { R(-4, Y - 2, 8, 1, '#fff0d8'); R(-4, Y - 1, 8, 2, '#e07840'); R(-3, Y + 1, 6, 1, '#a04c34'); }); both(-3.8, Y + 1, 4, Y + 1); px(q, -2 + n, Y - 4, 1, 1, '#ffffff'); px(q, 1 - n, Y - 6, 1, 1, '#ffffff'); },
      fiole: () => { const f = Y - 8 - n * 2; both(-S - 0.8, sho + 10, 5.6, f + 6); prop(R => { R(5, f, 1, 2, '#b88850'); R(4, f + 2, 3, 4, '#30c080'); R(4, f + 2, 1, 4, '#b0fce0'); }); },
      chope: () => { const f = Y - 2 - n * 2; prop(R => { R(-2, f, 5, 6, '#94542c'); R(-2, f, 1, 6, '#d88c40'); R(-2, f - 1, 5, 2, cream); R(3, f + 1, 1, 3, dark); }); both(-2.6, f + 3.4, 4, f + 3); },
      bocal: () => { prop(R => { R(-3, Y - 3, 7, 7, '#6cb0c0'); R(-2, Y - 2, 5, 5, '#b8f0e8'); R(-3, Y - 4, 7, 1, wood); R(-2 + n * 3, Y - 1, 1, 1, '#fff860'); R(1 - n, Y + 1, 1, 1, '#f8d030'); }); both(-3.6, Y + 2, 4.2, Y + 2); },
      mortier: () => { prop(R => { R(n * 2, Y - 6, 1, 6, wood); R(-3, Y - 1, 7, 1, '#e0d8e4'); R(-3, Y, 7, 3, '#9890a8'); R(-2, Y + 3, 5, 1, '#686080'); }); both(-3.4, Y + 1.6, 1 + n * 2, Y - 3); },
      plateau: () => { prop(R => { R(-7, Y, 15, 1, '#c08048'); R(-7, Y + 1, 15, 1, dark); for (const x of [-4, 1]) { R(x, Y - 4, 4, 4, '#94542c'); R(x, Y - 4, 1, 4, '#d88c40'); R(x, Y - 5, 4, 2, cream); } }); both(-5.6, Y + 1.4, 6.4, Y + 1.4); },
    };
    if (!T[tool]) throw new Error('outil inconnu : ' + tool);
    T[tool]();
  }

  // ---------- Images, peintes à la première demande puis gardées ----------
  const flip = img => { const [c, g] = mk(img.width, img.height); g.scale(-1, 1); g.drawImage(img, -img.width, 0); return c; };
  const lazy = makers => { const kept = [], list = []; makers.forEach((make, i) => Object.defineProperty(list, i, { enumerable: true, get: () => kept[i] ||= make() })); return list; };
  const facing = (makers, dirs) => { const all = {}; for (const d of dirs) if (d !== 'left') all[d] = lazy(makers(d === 'right' ? 'side' : d)); if (dirs.includes('left')) all.left = lazy([...all.right.keys()].map(i => () => flip(all.right[i]))); return all; }; // la gauche est le reflet de la droite
  // Images 0 à 7 : marche ; 8 : repos ; 9 : respiration ; 10 : clignement.
  const people = {}, character = id => people[id] ||= facing(dir => [0, 1, 2, 3, 4, 5, 6, 7, {}, { breath: 1 }, { blink: 1 }].map(p => () => typeof p === 'number' ? draw(id, dir, p) : draw(id, dir, 'rest', p)), ['down', 'up', 'right', 'left']);
  // Images d'un geste : { down | right | left : [temps 0, temps 1] }.
  const SIDEWAYS = ['marteau', 'canne', 'luth', 'linge', 'chope'], gestures = {};
  const gesture = (id, tool) => gestures[id + tool] ||= facing(dir => [0, 1].map(hit => () => draw(id, dir, 'rest', { tool, hit })), [...tool === 'marteau' || tool === 'canne' ? [] : ['down'], ...SIDEWAYS.includes(tool) ? ['right', 'left'] : []]);

  // Une expression : { pose, mood, open, up, tool, hit }, peinte quand on en a besoin.
  const acting = {}, playing = (id, dir, o) => acting[[id, dir, o.pose, o.mood, +!!o.open, +!!o.up, o.tool, o.hit, +!!o.sit, +!!o.breath]] ||= dir === 'left' ? flip(playing(id, 'right', o)) : draw(id, dir === 'right' ? 'side' : dir, 'rest', { ...o, open: +!!o.open, up: +!!o.up });

  // Marcher en portant quelque chose au-dessus de la tête.
  const hauls = {}, haul = (dir, step, pose = 'leve') => hauls[dir + step + pose] ||= dir === 'left' ? flip(haul('right', step, pose)) : draw('hero', dir === 'right' ? 'side' : dir, step, { pose });

  Object.assign(root.Art, { LOOKS, POSE, TALKS, haul, playing, character, gesture, flip, CW, CH, tall: id => LOOKS[id].tall || 37 });
})(this);
