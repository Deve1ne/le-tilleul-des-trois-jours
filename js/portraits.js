// Portraits des dialogues : peints en grand (x8), réduits à 64 x 78, puis ramenés à peu de couleurs.
// Chacun a onze visages : neutre, joie, rire, tendre, triste, peine, peur, surprise, colere, doute, clos. Peints à la première réplique, puis gardés.
(function (root) {
  'use strict';
  const { mk, rgb, shade } = root.Art, { hash, noise } = root.World, K = 8, W = 64, UP = 6, H = 72 + UP, INK = '#241420';

  const fill = (q, d, col) => { q.fillStyle = col; q.fill(new Path2D(d)); };
  const line = (q, d, col, w) => { q.strokeStyle = col; q.lineWidth = w; q.stroke(new Path2D(d)); };
  const oval = (q, x, y, a, b, col) => { q.fillStyle = col; q.beginPath(); q.ellipse(x, y, a, b, 0, 0, 7); q.fill(); };
  const solid = (q, d, col, w = 0.9) => { fill(q, d, col); line(q, d, INK, w); };
  const inside = (q, d, draw) => { q.save(); q.clip(new Path2D(d)); draw(); q.restore(); };
  const fade = (q, x0, y0, x1, y1, ...stops) => { const g = q.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  const halo = (q, x, y, r, col) => { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(x - r, y - r, r * 2, r * 2); };
  const clear = (col, a) => `rgba(${rgb(col).join()},${a})`;

  // Mèche effilée, en quatre tons : [départ, contrôle, pointe, largeur].
  function lock(q, [x0, y0, cx, cy, x1, y1, w], col) {
    const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t, dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy), n = Math.hypot(dx, dy) || 1; pts.push([a * x0 + b * cx + c * x1, a * y0 + b * cy + c * y1, -dy / n, dx / n, w / 2 * (t < 0.2 ? 0.8 + t : Math.pow(1 - t, 0.7) * 1.17)]); }
    const put = (k, extra, off, color, from = 0, to = 12) => { q.fillStyle = color; q.beginPath(); for (let i = from; i <= to; i++) { const [x, y, nx, ny, h] = pts[i], s = nx > 0 ? -1 : 1; q.lineTo(x + nx * (h * k + extra + off * h * s), y + ny * (h * k + extra + off * h * s)); } for (let i = to; i >= from; i--) { const [x, y, nx, ny, h] = pts[i], s = nx > 0 ? -1 : 1; q.lineTo(x - nx * (h * k + extra - off * h * s), y - ny * (h * k + extra - off * h * s)); } q.fill(); };
    put(1, 0.45, 0, shade(col, -0.72)); put(1, 0, 0, shade(col, -0.34)); put(0.62, 0, 0.26, col); put(0.24, 0, 0.42, shade(col, 0.42), 1, 9);
  }
  const locks = (q, col, list) => list.forEach(l => lock(q, l, col));

  const FACE = {
    femme: 'M19.5 26 C18.8 34 19.6 40.5 23 45.5 C26.5 50.5 31.8 55 35.6 54.4 C39 53.6 41.8 49.5 43.6 45 C44.7 42 45.2 39.6 44.8 37.6 C44.4 35.8 43.6 34.2 43.7 32.2 C44 28 44.6 22.5 41.7 17.2 C36 9.5 21 10 19.5 26 Z',
    homme: 'M19 26 C18.2 34 19 41.5 22 47 C26 52.5 31 56.2 35.5 55.8 C39.6 55.2 42.4 50.8 44 46 C45 43 45.7 40.5 45.2 38 C44.8 36 43.9 34.4 44 32.4 C44.3 28 45 22.5 42 17 C36 9 20.5 9.5 19 26 Z',
    fort: 'M17.6 26 C16.6 35 17 43.5 20 49 C24.6 55 31 58 36 57.4 C41.4 56.6 44.4 51.6 45.8 46.6 C46.8 43 47.2 40.5 46.6 38 C45.8 36 45 34.4 45.1 32.4 C45.4 28 46.4 22 43.4 16.5 C36 8 19 8.5 17.6 26 Z',
    enfant: 'M18 28 C16.6 38 18.2 45 23.6 50 C27.6 53.6 33 55 36.8 53.2 C42 50.4 45.8 45 46 39.6 C46.1 37 44.8 35 44.8 33 C45 28.6 45.4 23 42.2 18 C36 10 20 10.5 18 28 Z',
  };

  let part = ''; // 'bouche' : le visage pendant qu'il parle ; 'yeux' : paupières closes
  function eye(q, k, x, y, w, open, mood) {
    if (mood === 'rire' && part !== 'yeux') { line(q, `M${x - w} ${y + 1.8} Q${x} ${y - 3.4} ${x + w} ${y + 1.6}`, INK, 1.4); return; }
    if (part === 'yeux' || mood === 'clos') { line(q, `M${x - w} ${y + 0.6} Q${x} ${y + 2.6} ${x + w} ${y + 0.8}`, INK, 1.2); line(q, `M${x - w * 0.8} ${y - 1.2} Q${x} ${y - 2.4} ${x + w * 0.8} ${y - 1.2}`, clear(shade(k.skin, -0.55), 0.6), 0.5); return; }
    const h = 2.7 * open * (k.child ? 1.3 : 1), d = `M${x - w} ${y + 0.5} Q${x - w * 0.45} ${y - h * 1.2} ${x + w * 0.35} ${y - h * 0.95} Q${x + w * 0.95} ${y - h * 0.55} ${x + w} ${y + 0.6} Q${x + w * 0.3} ${y + h * 0.95} ${x - w} ${y + 0.5} Z`, r = Math.min(w * 0.6, 2.7) * (mood === 'surprise' ? 0.8 : mood === 'peur' ? 0.72 : 1);
    fill(q, d, '#fbf4f0');
    inside(q, d, () => {
      const cx = x + (mood === 'doute' ? -1.2 : 0.5); if (mood === 'triste') y += 0.7; oval(q, cx, y - 0.1, r, r * 1.28, shade(k.iris, -0.6)); oval(q, cx, y + 0.35, r * 0.82, r * 0.98, k.iris); oval(q, cx, y + 1, r * 0.55, r * 0.5, shade(k.iris, 0.5)); oval(q, cx, y - 0.1, r * 0.42, r * 0.62, '#150c18');
      q.fillStyle = 'rgba(40,16,40,.35)'; q.fillRect(x - w, y - h * 1.2, w * 2, h * 0.62); oval(q, cx - r * 0.4, y - r * 0.55, 0.75, 0.85, '#ffffff'); if (mood === 'peine') oval(q, cx + r * 0.3, y + r * 0.7, 0.9, 0.5, 'rgba(255,255,255,.8)');
    });
    line(q, `M${x - w - 0.3} ${y + 0.7} Q${x - w * 0.45} ${y - h * 1.28} ${x + w * 0.35} ${y - h} Q${x + w * 0.95} ${y - h * 0.6} ${x + w + 0.2} ${y + 0.6}`, INK, k.lash || 1.1);
    line(q, `M${x - w * 0.7} ${y + h * 0.52} Q${x + w * 0.3} ${y + h * 0.98} ${x + w} ${y + 0.7}`, clear(shade(k.skin, -0.7), 0.75), 0.45);
    line(q, `M${x - w * 0.9} ${y - h * 0.85} Q${x - w * 0.2} ${y - h * 1.65} ${x + w * 0.8} ${y - h * 1.15}`, clear(shade(k.skin, -0.55), 0.7), 0.4);
    if (k.bags) line(q, `M${x - w * 0.8} ${y + h * 1.05} Q${x + w * 0.1} ${y + h * 1.75} ${x + w * 0.9} ${y + h * 1.1}`, clear(shade(k.skin, -0.6), 0.6), 0.55);
  }

  function face(q, k, mood, tears) {
    const d = FACE[k.face], skin = k.skin, y = k.child ? 37.2 : 34.6, open = (k.open || 1) * ({ joie: 0.82, peine: 0.8, triste: 0.74, tendre: 0.76, colere: 0.8, peur: 1.2, surprise: 1.3 }[mood] || 1);
    fill(q, 'M24.5 44 L23.5 60 Q32 66 41.5 60 L40 50 Z', shade(skin, -0.32)); fill(q, 'M24 50 Q32 60 40.5 53 L41 57 Q32 62 23.6 56 Z', clear(shade(skin, -0.62), 0.8)); // cou, et l'ombre du menton
    if (!k.hood) { solid(q, 'M20 33 C16.6 32 15.6 37 17 40.6 C18 43.6 20.6 43.4 21 41 Z', shade(skin, -0.14), 0.7); line(q, 'M19.4 35 C17.8 35.6 18 38.6 19.4 40', shade(skin, -0.5), 0.5); }
    solid(q, d, skin, 1);
    inside(q, d, () => {
      q.fillStyle = fade(q, 20, 24, 47, 44, shade(skin, 0.16), skin, shade(skin, -0.12), shade(skin, -0.36)); q.fillRect(10, 5, 44, 60);
      q.fillStyle = fade(q, 0, 12, 0, 30, clear(shade(skin, -0.55), 0.85), clear(shade(skin, -0.4), 0)); q.fillRect(10, 5, 44, 26);
      q.fillStyle = fade(q, 28, 44, 34, 59, clear(shade(skin, -0.5), 0), clear(shade(skin, -0.5), 0.75)); q.fillRect(10, 42, 44, 20);
      halo(q, 25.5, 43.4, 6, 'rgba(236,84,72,.34)'); halo(q, 42.6, 43, 4, 'rgba(220,64,64,.28)'); halo(q, 27, 27, 8, 'rgba(255,255,236,.3)'); halo(q, 25, 40, 4, 'rgba(255,255,236,.22)');
      if (k.age) { const c = clear(shade(skin, -0.62), 0.62); for (const p of ['M25 24.6 Q32 22.6 40 24.4', 'M26 21.8 Q32 20.2 38 21.6', 'M22 36.4 L19.6 35', 'M22.2 38 L20 38.6', 'M31.4 43 Q29.4 46 30 49.4', 'M41.6 43.4 Q42.8 45.6 41.8 48.4']) line(q, p, c, 0.55); }
      if (k.freckles) for (const [a, b] of [[24, 42], [26, 43.4], [28, 42.2], [25.6, 45], [41.6, 42.4], [43, 43.6], [40.6, 44]]) oval(q, a, b, 0.55, 0.5, '#c87848');
      if (k.nose) halo(q, 40, 40.6, 4, 'rgba(216,48,48,.5)');
    });
    // nez de trois quarts
    if (k.child) { fill(q, 'M38.6 40.6 Q41.6 42.6 38.8 43.8 Q40 42.2 38.6 40.6', shade(skin, -0.4)); oval(q, 38.4, 41.4, 0.8, 0.7, shade(skin, 0.5)); }
    else { const n = k.big ? 1 : 0; fill(q, `M38 32 C39 36 ${41.6 + n} 39.6 ${41.5 + n} 41.4 C41.2 43.2 39.6 43.4 37.4 43 C39.2 41 37.4 36 38 32`, clear(shade(skin, -0.46), 0.85)); line(q, `M${41.4 + n} 41.4 C41.2 43.4 39.4 43.6 37 43 M36 42 Q35.4 43 36.4 43.4`, shade(skin, -0.66), 0.6); line(q, 'M37 31 C37.6 35 38.6 37 39.2 39.6', shade(skin, 0.42), 0.9); oval(q, 39.4, 40.4, 0.9, 0.9, shade(skin, 0.6)); }
    eye(q, k, 28.4, y, k.child ? 4.5 : 4.3, open, mood); eye(q, k, 40.4, y - 0.1, k.child ? 3.3 : 3, open, mood);
    // sourcils : `i` bout intérieur, `o` bout extérieur
    const [i, o] = { joie: [-0.8, -0.2], rire: [-1.4, -0.8], tendre: [-0.9, 0.3], peine: [-1.9, 1.1], triste: [-1.6, 0.9], peur: [-2.6, 0.2], colere: [2, -1.3], doute: [0.6, 0.2], surprise: [-2.2, -1.8] }[mood] || k.brow || [0, 0], b = y - (k.child ? 6.8 : 5.7), t = k.brows || 1.1, c = shade(k.browCol || k.hair, -0.45);
    line(q, `M23.6 ${b + 0.9 + o} Q27.4 ${b - 1.3 + (i + o) / 2} 32.6 ${b + 0.3 + i}`, c, t); const e = mood === 'doute' ? -2.4 : 0; line(q, `M37.4 ${b + 0.2 + i + e} Q40.6 ${b - 1.1 + (i + o) / 2 + e * 1.3} 44 ${b + 0.9 + o + e * 0.7}`, c, t * 0.9);
    if (mood === 'tendre' || mood === 'rire') { halo(q, 25, 43.6, 6, 'rgba(240,72,72,.34)'); halo(q, 42.4, 43, 4.4, 'rgba(236,64,64,.3)'); }
    if (mood === 'colere') for (const p of ['M34.4 31.4 L34 28.6', 'M36.4 31.4 L36.8 28.8']) line(q, p, clear(shade(skin, -0.62), 0.8), 0.6);
    if (mood === 'peur') { fill(q, 'M22.6 21 Q20 25 21.4 26.6 Q23.4 27.6 24 25.4 Q24 23.6 22.6 21 Z', '#c8ecff'); oval(q, 22.2, 25.2, 0.5, 0.7, '#ffffff'); }
    // bouche
    const m = k.child ? 48 : 48.2, lip = k.lips || shade(skin, -0.5), dark = '#6c2028';
    if (part === 'bouche') { if (mood === 'joie' || mood === 'rire') line(q, `M31.4 ${m - 1.4} Q36.4 ${m + 2.6} 41.2 ${m - 1.8}`, INK, 0.9); else { const r = mood === 'surprise' ? 1.4 : 2.5; oval(q, 36.4, m + 0.7, r + 0.5, 2.1, INK); oval(q, 36.4, m + 0.9, r, 1.5, dark); if (r > 2) { q.fillStyle = '#fffaf0'; q.fillRect(34.9, m - 0.6, 3, 0.8); } oval(q, 36.4, m + 1.8, r * 0.6, 0.6, '#d86868'); } }
    else if (mood === 'joie' || mood === 'rire') { fill(q, `M31.6 ${m - 1.2} Q36.4 ${m + 5} 41 ${m - 1.6} Q36.6 ${m + 0.4} 31.6 ${m - 1.2} Z`, dark); fill(q, `M32.6 ${m - 0.7} Q36.4 ${m + 1.6} 40.2 ${m - 1} Q36.6 ${m + 0.4} 32.6 ${m - 0.7} Z`, '#fffaf0'); line(q, `M31.4 ${m - 1.5} Q36.4 ${m + 0.7} 41.2 ${m - 1.9}`, INK, 0.6); if (k.gap) { q.fillStyle = dark; q.fillRect(37, m - 0.4, 1.3, 1.2); } }
    else if (mood === 'surprise') { oval(q, 36.6, m + 0.6, 2.2, 2.6, INK); oval(q, 36.6, m + 1, 1.6, 1.9, dark); oval(q, 36.6, m + 2, 1.1, 0.8, '#d86868'); }
    else if (mood === 'peur') line(q, `M32.8 ${m + 0.6} Q34 ${m - 0.8} 35.4 ${m + 0.4} Q36.8 ${m + 1.6} 38 ${m + 0.2} Q39 ${m - 0.8} 40 ${m + 0.4}`, shade(lip, -0.6), 0.9);
    else if (mood === 'doute') line(q, `M33.4 ${m + 0.5} Q36.6 ${m + 0.7} 39.8 ${m - 0.9}`, shade(lip, -0.6), 0.9);
    else { const s = { peine: -1.5, triste: -1.1, colere: -1.7, tendre: 1.5, clos: 0.2 }[mood] || k.smile || 0.5; if (k.lips) fill(q, `M32.8 ${m - s * 0.4} Q35.2 ${m - 1.5} 36.6 ${m - 0.8} Q38.2 ${m - 1.5} 40 ${m - s * 0.4} Q36.6 ${m + 2.5 + s * 0.5} 32.8 ${m - s * 0.4} Z`, lip); line(q, `M32.4 ${m - s * 0.5} Q36.4 ${m + s} 40.4 ${m - s * 0.6}`, shade(lip, -0.55), 0.75); line(q, `M34.4 ${m + 2.6} Q36.6 ${m + 3.2} 38.8 ${m + 2.4}`, clear(shade(skin, -0.5), 0.6), 0.5); }
    if (tears) { for (const [a, l] of [[25.4, 7], [42.4, 5]]) { line(q, `M${a} ${y + 3} Q${a - 0.8} ${y + 3 + l / 2} ${a + 0.2} ${y + 3 + l}`, 'rgba(208,240,255,.8)', 1); oval(q, a + 0.2, y + 3.4 + l, 1.1, 1.4, '#e4f8ff'); oval(q, a + 0.5, y + 3.8 + l, 0.6, 0.8, '#90c8f0'); } }
  }

  // Buste : épaules, plis, col.
  const BUST = 'M1 76 C2 66 9 62 22 58.4 Q32 66 42 58.6 C54 62 61 66 63 76 Z';
  function bust(q, col, wide = 0) {
    const d = wide ? 'M-3 76 C-2 63 8 59.6 20 56.6 Q32 66 43.6 57 C57 60 66 64 67 76 Z' : BUST; solid(q, d, col, 1);
    inside(q, d, () => { q.fillStyle = fade(q, 4, 58, 62, 74, shade(col, 0.22), col, shade(col, -0.22), shade(col, -0.5)); q.fillRect(-4, 54, 72, 24); for (const p of ['M12 64 Q14 70 11 76', 'M50 63 Q48 69 52 76', 'M22 60 Q20 68 25 76', 'M43 60 Q46 67 41 76']) { line(q, p, clear(shade(col, -0.6), 0.6), 1.3); } line(q, 'M8 64 Q14 61 20 60', clear(shade(col, 0.6), 0.7), 1); });
  }
  const collar = (q, col) => { solid(q, 'M20.4 57 Q31 67 44 57.4 L46.4 61.6 Q33 73 18 61.4 Z', col, 0.8); line(q, 'M20 60 Q31 69.4 44.6 60', clear(shade(col, -0.5), 0.6), 0.9); line(q, 'M20.6 58 Q28 63.4 32 63.8', shade(col, 0.5), 0.8); };
  const shawl = (q, col) => { solid(q, 'M-1 76 C1 62 10 58 21 55.6 Q27 66 33 72 Q39 64 43.6 56.6 C55 59 63 63 65 76 L46 76 L33 73 L18 76 Z', col, 0.9); for (const p of ['M6 66 Q16 64 27 76', 'M12 61 Q20 63 31 73', 'M58 66 Q48 65 38 74', 'M52 61 Q45 63 36 71']) line(q, p, clear(shade(col, -0.55), 0.65), 1); line(q, 'M4 65 Q12 59.6 20 58', shade(col, 0.5), 0.9); };
  const straps = (q, col) => { solid(q, 'M17 62 L23 60 L27 76 L18 76 Z', col, 0.7); solid(q, 'M41 60 L47 62 L47 76 L38 76 Z', shade(col, -0.16), 0.7); solid(q, 'M20 70 H46 V77 H20 Z', shade(col, -0.05), 0.7); };
  const glasses = (q, col, y = 34.8) => { for (const [x, a] of [[28.4, 6], [40.6, 4.4]]) { oval(q, x, y, a, 5.2, 'rgba(208,232,255,.2)'); q.strokeStyle = shade(col, -0.5); q.lineWidth = 1.5; q.beginPath(); q.ellipse(x, y, a, 5.2, 0, 0, 7); q.stroke(); q.strokeStyle = shade(col, 0.4); q.lineWidth = 0.7; q.beginPath(); q.ellipse(x, y, a, 5.2, 0, 2.6, 5.4); q.stroke(); line(q, `M${x - a * 0.5} ${y - 2.4} l1.6 -1.4`, 'rgba(255,255,255,.9)', 0.8); } line(q, `M34.2 ${y - 0.6} Q35.4 ${y - 1.8} 36.4 ${y - 0.6} M22.4 ${y - 0.4} L18.6 ${y - 1}`, shade(col, -0.4), 1); };
  // Barbes : une masse, puis des mèches qui tombent.
  function beard(q, col, long, wide = 0) {
    const e = 55 + long, x0 = 18.4 - wide, x1 = 45.8 + wide; solid(q, `M${x0} 36 C${x0} 46 ${x0 + 1} ${e - 4} 33 ${e} C${x1 - 3} ${e - 3} ${x1 + 0.6} 47 ${x1} 39 C44 44.6 41.6 44.6 38.6 44.2 C35 43.8 31 44 28.6 45.4 C24 46.4 21 42 ${x0} 36 Z`, shade(col, -0.24), 0.9);
    const l = []; for (let i = 0; i < 9; i++) { const u = i / 8, x = x0 + 1.6 + u * (x1 - x0 - 3), top = 41 + Math.sin(u * 3.14) * 9.5; l.push([x, top, x + (u - 0.5) * 3, top + long * 0.5 + 5, 33 + (x - 33) * 0.55, e - Math.abs(u - 0.5) * long * 0.9 + 2.4, 5.4]); } l.sort((a, b) => Math.abs(b[0] - 33) - Math.abs(a[0] - 33)); locks(q, col, l);
  }
  const moustache = (q, col, d = 0) => locks(q, col, [[37, 44.4, 31, 43.8, 26.6, 48.4 + d, 4], [37.4, 44.4, 41.6, 43.8, 44.6, 47.8 + d, 3.4]]);
  const mouthIn = (q, mood) => { const glad = mood === 'joie' || mood === 'rire'; if (part === 'bouche') { if (glad) line(q, 'M33 48.8 Q36.8 51 40.4 48.6', '#481420', 0.9); else { oval(q, 36.8, 49.8, mood === 'surprise' ? 1.2 : 2.4, 1.7, '#481420'); oval(q, 36.8, 50.6, 1.2, 0.6, '#c05858'); } } else if (glad) { fill(q, 'M33 48.6 Q36.8 53 40.4 48.4 Z', '#6c2028'); fill(q, 'M33.8 48.7 Q36.8 50.4 39.6 48.6 Z', '#fffaf0'); } else if (mood === 'surprise') oval(q, 36.8, 50, 1.8, 2.1, '#481420'); else line(q, ['peine', 'triste', 'colere', 'peur'].includes(mood) ? 'M33.6 50 Q36.8 48.4 39.8 49.8' : mood === 'tendre' ? 'M33.2 49 Q36.8 51 40.2 48.8' : 'M33.6 49.4 Q36.8 50.2 39.8 49.2', '#5c2028', 1); };
  const hood = (q, col, trim) => { // capuche : le fond d'abord (voir `back`), puis le bord
    const d = 'M12 60 C6 40 8 12 30 6 C46 3 54 16 52 34 C51.6 44 50 52 47 60 C46 52 47.4 44 47 36 C46.6 24 42 15.6 32 16 C21 16.6 18.4 28 18.6 38 C18.8 47 20 53 22 60 Z'; solid(q, d, col, 1.1);
    inside(q, d, () => { q.fillStyle = fade(q, 8, 10, 54, 50, shade(col, 0.3), col, shade(col, -0.3), shade(col, -0.55)); q.fillRect(0, 0, 64, 64); for (const p of ['M12 50 Q10 24 28 9', 'M50 48 Q53 24 38 8', 'M15.4 54 Q13 32 22 18']) line(q, p, clear(shade(col, -0.6), 0.55), 1.1); line(q, 'M13 36 Q15 18 27 11', clear(shade(col, 0.65), 0.6), 1.2); });
    if (trim) line(q, 'M22 59 C18.6 48 17.6 38 19.4 28 C21.4 19 27 16 32.4 16 C42 16 46.6 25 47 36 C47.4 44 46.4 52 46.8 59', trim, 1.3);
  };
  const CAP = 'M17 35 C13 14 25 5.6 35 6.6 C47 8 50 19 46.4 30 C43.6 21 37 18.4 30.4 19.4 C24 20.6 21 26 20.4 37 Z';

  // Chaque habitant : la peau et les traits, puis ce qu'il y a derrière (`back`), sur le corps (`body`) et devant (`front`).
  const WHO = {
    maelle: { face: 'femme', lips: '#d86868', smile: 0.9, bg: '#c87868',
      back: (q, k) => { solid(q, 'M17 30 C10 18 18 4 34 5 C50 6 52 22 47 38 L18 44 Z', shade(k.hair, -0.4)); oval(q, 25, 6.4, 8.6, 7.2, INK); oval(q, 25, 6.4, 7.8, 6.4, shade(k.hair, -0.2)); locks(q, k.hair, [[18.6, 8, 21, 0, 31, 4, 4.4], [19.4, 10, 25, 5, 32, 8, 4]]); },
      body: (q, k) => { bust(q, k.top); collar(q, '#fff4e4'); straps(q, '#fff4e4'); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.16)); locks(q, k.hair, [[19, 24, 13.6, 36, 18, 50, 5], [45, 24, 48.6, 33, 45.4, 43, 3.6], [21, 14, 16.6, 24, 20, 37, 6], [40, 12, 47.4, 18, 46.4, 31, 5], [27, 11, 22.4, 18, 23, 29.6, 6.6], [31, 10, 33, 18, 29.4, 28.6, 6.6], [33, 10, 41.4, 14, 42.6, 27, 6.6]]); line(q, 'M17.4 19 Q28 9.6 45.6 16', INK, 4); line(q, 'M17.4 19 Q28 9.6 45.6 16', k.accent, 2.8); line(q, 'M18.6 17.6 Q26 11.4 36 11.8', shade(k.accent, 0.5), 0.8); halo(q, 24, 45, 3.4, 'rgba(255,255,255,.75)'); } }, // un peu de farine sur la joue
    bastien: { face: 'fort', big: 1, brows: 2.4, brow: [1.3, -0.3], open: 0.84, bg: '#8c4838', wide: 1,
      body: (q, k) => { bust(q, k.top, 1); straps(q, k.apron); },
      front: (q, k, mood) => { inside(q, FACE.fort, () => { halo(q, 27, 16, 7, 'rgba(255,244,220,.42)'); halo(q, 42, 28, 6, 'rgba(48,28,36,.4)'); halo(q, 22, 26, 4, 'rgba(48,28,36,.35)'); }); beard(q, k.hair, 9, 0.8); moustache(q, k.hair); mouthIn(q, mood); line(q, 'M24 21.4 Q31 19.6 39 21', clear(shade(k.skin, -0.6), 0.6), 0.7); } },
    tibere: { face: 'homme', lash: 1.3, smile: 1.2, bg: '#6858a8',
      back: (q, k) => solid(q, 'M17 24 C8 34 10 50 13 58 C18 62 24 58 24 50 L44 50 C46 57 50 57 52 52 C55 42 52 28 46 20 Z', shade(k.hair, -0.4)),
      body: (q, k) => { bust(q, k.top); collar(q, k.scarf); solid(q, 'M30 64 Q34 62 38 64.6 L41 76 L30 76 Z', k.scarf, 0.7); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.2)); locks(q, k.hair, [[18.6, 26, 11, 40, 14.6, 58, 7], [20, 24, 15, 38, 19.4, 52, 5.4], [45.4, 24, 51.4, 36, 48, 52, 5], [23, 15, 17.6, 25, 20.4, 37, 6], [30, 13, 24, 20, 23, 31, 6.4], [38, 13, 47.6, 20, 45.6, 34, 5.6], [32, 13, 35, 20, 30.4, 29, 5.6]]);
        solid(q, 'M10 20 C6 6 26 -1 42 3 C54 6 55 15 50 19 C40 12.6 24 13.4 10 20 Z', k.accent, 1.1); inside(q, 'M10 20 C6 6 26 -1 42 3 C54 6 55 15 50 19 C40 12.6 24 13.4 10 20 Z', () => { q.fillStyle = fade(q, 12, 4, 52, 18, shade(k.accent, 0.35), k.accent, shade(k.accent, -0.45)); q.fillRect(0, 0, 64, 24); line(q, 'M16 14 Q28 4 46 8', clear(shade(k.accent, -0.6), 0.6), 1); }); line(q, 'M11 19.6 Q28 11.4 49.6 18.6', k.scarf, 1.4); lock(q, [46, 14, 58, 12, 61, 1, 6], k.feather); } },
    odile: { face: 'femme', age: 1, open: 0.86, smile: 1.1, bg: '#7888b0',
      back: (q, k) => { solid(q, 'M16 32 C10 16 20 7 34 7.6 C48 8.4 52 22 47 36 Z', shade(k.hair, -0.4)); oval(q, 27, 6, 9.4, 6.6, INK); oval(q, 27, 6, 8.6, 5.8, shade(k.hair, -0.14)); locks(q, k.hair, [[19.6, 7, 25, -1, 34.4, 4, 4.6], [21, 9.4, 28, 5, 34.6, 7.6, 3.6]]); },
      body: (q, k) => { bust(q, k.top); shawl(q, k.scarf); oval(q, 33, 71, 2.6, 2.6, INK); oval(q, 33, 71, 1.9, 1.9, '#f0c850'); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.14)); locks(q, k.hair, [[20, 22, 15.6, 31, 18.6, 42, 4.6], [22, 14, 16, 22, 19.6, 33, 6.6], [29, 10.6, 21, 15, 21.4, 26, 7], [35, 10.6, 44, 13, 45.6, 27, 6.4], [32, 10, 34, 14, 27, 22, 6], [44.6, 24, 47.4, 30, 45, 37, 3]]); glasses(q, k.frame); } },
    anselme: { face: 'homme', age: 1, hood: 1, open: 0.78, brows: 2, brow: [-1.1, 0.8], bags: 1, bg: '#685848',
      body: (q, k) => bust(q, k.top), front: (q, k, mood) => { beard(q, k.hair, 17, 0.4); moustache(q, k.hair, 2.4); mouthIn(q, mood); hood(q, k.top); locks(q, k.hair, [[23, 20, 19.4, 26, 20.6, 34, 3.6], [42, 20, 46.4, 26, 45.8, 32, 3]]); } },
    lison: { face: 'enfant', child: 1, freckles: 1, smile: 1.4, bg: '#e0b058',
      back: (q, k) => { solid(q, 'M16 32 C10 14 22 5.6 34 6 C49 7 52 22 47 38 Z', shade(k.hair, -0.4)); },
      body: (q, k) => { bust(q, k.top); collar(q, '#fff8ec'); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.16)); locks(q, k.hair, [[33, 9, 20, 12, 18.4, 31, 8], [33, 9, 23, 15, 24.6, 29.4, 7], [34, 9, 31.6, 18, 34.4, 28.6, 6.6], [34, 9, 46.4, 11, 46.6, 31, 7.4], [35, 10, 42, 17, 41.6, 28, 5.6]]);
        for (const [x, s] of [[13.6, -1], [50.4, 1]]) { for (let i = 0; i < 4; i++) { const y = 42 + i * 6; oval(q, x + s * i * 0.5, y, 4.2 - i * 0.3, 3.9, INK); oval(q, x + s * i * 0.5, y, 3.5 - i * 0.3, 3.2, shade(k.hair, -0.2)); oval(q, x + s * i * 0.5 - 0.9, y - 0.9, 1.9, 1.5, k.hair); oval(q, x + s * i * 0.5 - 1.3, y - 1.4, 0.8, 0.6, shade(k.hair, 0.5)); } solid(q, `M${x} 38 L${x - 6} 34 L${x - 5.4} 41.6 Z M${x} 38 L${x + 6} 34 L${x + 5.4} 41.6 Z`, k.accent, 0.9); oval(q, x, 38, 1.7, 1.8, shade(k.accent, 0.3)); } } },
    rosalie: { face: 'femme', lips: '#c05858', bags: 1, brow: [-0.7, 0.3], bg: '#588058',
      back: (q, k) => solid(q, 'M17 24 C8 34 9 52 12 62 C18 66 24 62 25 54 L43 54 C45 62 51 62 53 56 C56 44 53 28 46 20 Z', shade(k.hair, -0.42)),
      body: (q, k) => { bust(q, k.top); collar(q, k.apron); straps(q, k.apron); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.2)); locks(q, k.hair, [[19, 26, 10, 42, 13, 62, 8], [20.6, 26, 15, 42, 19, 57, 5.4], [45.4, 24, 52.4, 40, 48.6, 58, 6.4], [25, 15, 16.6, 24, 19.4, 38, 6.4], [31, 14, 23, 19, 23, 30.4, 6.4], [36, 14, 47, 19, 45.8, 35, 6]]);
        const d = 'M13.6 25 C12 8 24 1.6 35 2.6 C48 4 52 14 48.6 24.6 C42 15.6 24 14.6 13.6 25 Z'; solid(q, d, k.accent, 1.1); inside(q, d, () => { q.fillStyle = fade(q, 14, 5, 50, 22, shade(k.accent, 0.34), k.accent, shade(k.accent, -0.5)); q.fillRect(0, 0, 64, 28); for (const [a, b] of [[20, 13], [28, 7], [37, 9], [44, 15], [27, 13.4], [36, 4.6]]) oval(q, a, b, 1, 1, '#f8f0c8'); line(q, 'M16 21 Q30 11 47.6 20.4', clear(shade(k.accent, -0.6), 0.6), 0.9); }); solid(q, 'M15 22 L8 25 L9 31 L15.6 26 Z', shade(k.accent, -0.2), 0.9); } },
    gaspard: { face: 'fort', big: 1, brows: 2, brow: [-0.7, 0.5], bags: 1, nose: 1, open: 0.86, bg: '#a07838', wide: 1,
      back: (q, k) => solid(q, 'M15 34 C9 12 22 4 34 5 C50 6 54 20 48 36 Z', shade(k.hair, -0.44)),
      body: (q, k) => { bust(q, k.top, 1); solid(q, 'M20 57 L31 68 L26 74 L15 60 Z', shade(k.top, 0.14), 0.8); solid(q, 'M44 57 L33.4 68 L39 74 L49 60 Z', shade(k.top, -0.1), 0.8); },
      front: (q, k, mood) => { solid(q, CAP, shade(k.hair, -0.2)); locks(q, k.hair, [[20, 18, 11, 22, 13.4, 34, 7], [27, 10, 14, 10, 14, 22, 8], [30, 9, 22, 14, 21, 27, 7.4], [33, 9, 29, 16, 31.4, 25, 7], [35, 9, 40, 13, 38.6, 24.6, 6.6], [37, 9, 50, 10, 49, 28, 7.6], [30, 9, 24, 2, 17, 5, 5], [35, 9, 42, 1.6, 48, 6, 5]]); beard(q, k.hair, 5.4, 0.8); moustache(q, k.hair); mouthIn(q, mood); } },
    helene: { face: 'femme', lips: '#c86868', brow: [-1, 0.6], smile: 0.1, bg: '#687890',
      back: (q, k) => solid(q, 'M17 26 C9 34 10 48 14 56 C18 60 24 58 25 50 L43 50 C46 54 49 52 50 46 C53 36 51 24 46 18 Z', shade(k.hair, -0.44)),
      body: (q, k) => { bust(q, k.top); shawl(q, k.scarf); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.2)); locks(q, k.hair, [[19.6, 26, 12, 40, 16.4, 55, 6.4], [33, 8.4, 15, 12, 18.6, 40, 9], [33, 8.4, 22, 15, 21.4, 32, 7], [34, 8.4, 48, 11, 47, 38, 7.6], [34, 8.6, 43, 15, 43.6, 28, 5.4], [30, 14, 27, 22, 30, 31.6, 2]]); locks(q, k.hair, [[17, 48, 16, 58, 22, 70, 8], [20, 56, 21, 64, 25, 72, 5]]); } },
    mathis: { face: 'enfant', child: 1, brow: [-0.6, 0.3], smile: 0.6, bg: '#789860',
      back: (q, k) => solid(q, 'M15 34 C9 14 20 6 34 6 C50 7 53 22 47.6 38 Z', shade(k.hair, -0.42)),
      body: (q, k) => { bust(q, k.top); collar(q, shade(k.top, 0.3)); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.18)); locks(q, k.hair, [[22, 14, 9, 16, 9, 27, 7], [19, 24, 12.6, 30, 15.4, 42, 6], [31, 9, 18, 2, 12, 8, 6.4], [32, 9, 32, -2, 41, 1, 6], [36, 9, 48, 3, 54, 11, 6.4], [43, 16, 53, 20, 50, 33, 6], [30, 10, 18.6, 16, 20.6, 31, 7.6], [32, 9.6, 26, 18, 28, 31.4, 7], [35, 9.6, 36, 18, 33, 28, 6.4], [36, 9.6, 46, 15, 43, 30, 6.8]]); } },
    sibylle: { face: 'femme', age: 1, hood: 1, open: 0.84, brow: [0.8, -0.5], lips: '#a05848', smile: 0.5, bg: '#386878', lash: 1.3,
      body: (q, k) => { bust(q, k.top); line(q, 'M21 60 Q32 70 44 60', k.belt, 1.6); oval(q, 32.6, 67, 2.8, 3.2, INK); oval(q, 32.6, 67, 2, 2.4, '#58d0b0'); oval(q, 32, 66, 0.8, 0.8, '#ffffff'); },
      front: (q, k) => { hood(q, k.accent, k.belt); locks(q, k.hair, [[33, 16.6, 22, 18, 20.4, 32, 6], [34, 16.6, 43, 17, 46, 31, 5], [21, 30, 17.6, 40, 20.4, 52, 3.8]]); } },
    philemon: { face: 'homme', age: 1, brows: 1.3, brow: [-0.9, 0.7], open: 0.9, smile: -0.4, bg: '#784860',
      back: (q, k) => solid(q, 'M17 26 C11 32 11 42 15 48 L22 46 L44 46 C48 46 49.6 38 47 26 Z', shade(k.hair, -0.4)),
      body: (q, k) => { bust(q, k.top); for (const [y, w] of [[60, 13], [64.4, 11], [69, 9]]) for (let i = -2; i <= 2; i++) { oval(q, 32 + i * w / 3.4, y + Math.abs(i) * -0.6, 3.1, 2.9, clear(INK, 0.8)); oval(q, 32 + i * w / 3.4, y - 0.4 + Math.abs(i) * -0.6, 2.6, 2.3, '#fff8f0'); } line(q, 'M10 63 L15 76 M54 63 L49 76', k.belt, 1.5); },
      front: (q, k) => { locks(q, k.hair, [[19.6, 24, 11, 32, 13.4, 46, 7.6], [20.4, 26, 17, 36, 19.4, 47, 5], [45.6, 24, 51, 32, 47.6, 43, 4.6]]);
        const d = 'M16.6 20 L18.6 -2 Q32 -6 46.4 -2 L47.6 19.4 Q32 13 16.6 20 Z'; solid(q, d, k.accent, 1.1); inside(q, d, () => { q.fillStyle = fade(q, 17, 0, 48, 6, shade(k.accent, 0.1), shade(k.accent, 0.4), k.accent, shade(k.accent, -0.5)); q.fillRect(0, -6, 64, 30); line(q, 'M16 17 Q32 10.4 48 16.6', INK, 5.6); line(q, 'M16 17 Q32 10.4 48 16.6', k.frame, 3.8); line(q, 'M17 15.6 Q26 12 34 12.4', shade(k.frame, 0.6), 0.9); }); solid(q, 'M9 23.6 Q32 10.6 55 22.4 Q54 26 49 25 Q32 17 15 26 Q9.6 27 9 23.6 Z', k.accent, 1.1); line(q, 'M12 23 Q30 14 48 20.6', shade(k.accent, 0.5), 0.8); } },
    colombe: { face: 'femme', lash: 1.5, lips: '#e05878', smile: 1.3, bg: '#c87898',
      back: (q, k) => solid(q, 'M16 26 C8 34 10 46 14 52 C20 55 25 52 25 46 L44 46 C47 51 51 50 52 45 C55 34 52 24 46 18 Z', shade(k.hair, -0.42)),
      body: (q, k) => { bust(q, k.top); collar(q, k.bottom); line(q, 'M44 66 L51 63', '#c8d0e0', 0.8); oval(q, 51.4, 62.8, 1.1, 1.1, '#f04858'); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.2)); locks(q, k.hair, [[20, 22, 9, 36, 17, 52, 8], [21, 24, 16, 38, 21.6, 48, 5], [45, 22, 54, 34, 47.6, 48, 6.6], [26, 10, 18, 18, 20.6, 31, 7], [31, 9.6, 26, 18, 26.6, 30.4, 6.6], [35, 9.6, 34, 18, 33.6, 29.6, 6.6], [38, 10, 42, 18, 40.4, 29.4, 6], [40, 11, 48, 17, 46, 31, 5.4]]); for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57, x = 18.6 + Math.cos(a) * 4, y = 15.6 + Math.sin(a) * 4; oval(q, x, y, 3.5, 3.5, INK); } for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57, x = 18.6 + Math.cos(a) * 4, y = 15.6 + Math.sin(a) * 4; oval(q, x, y, 2.8, 2.8, k.accent); oval(q, x - 0.6, y - 0.8, 1.4, 1.2, shade(k.accent, 0.5)); } oval(q, 18.6, 15.6, 2.2, 2.2, '#ffe068'); } },
    firmin: { face: 'homme', smile: 0.2, brow: [-1, 0.2], bg: '#5878a8',
      back: (q, k) => solid(q, 'M16 30 C12 18 20 10 34 10 C48 10 51 22 47 36 L18 42 Z', shade(k.hair, -0.4)),
      body: (q, k) => { bust(q, k.top); solid(q, 'M20 57 L32 67 L25 73 L15 60 Z', shade(k.top, 0.2), 0.8); solid(q, 'M44 57 L32.6 67 L39 73 L49 60 Z', k.top, 0.8); for (const y of [70, 75]) { oval(q, 32.4, y, 1.4, 1.4, '#ffe068'); } line(q, 'M8 63 L26 78', INK, 4.4); line(q, 'M8 63 L26 78', k.bag, 3.2); },
      front: (q, k) => { locks(q, k.hair, [[20, 22, 13, 30, 16.6, 42, 6], [27, 16, 19, 21, 21, 31, 6], [33, 16, 28, 21, 28.6, 29, 5.6], [38, 16, 44, 20, 42.6, 28.6, 5.6], [44, 20, 49.6, 26, 46.4, 36, 4]]); inside(q, FACE.homme, () => { oval(q, 25, 45.6, 2.2, 1.2, clear(k.ink, 0.65)); oval(q, 27, 47, 0.9, 0.8, clear(k.ink, 0.65)); });
        const d = 'M12 19 C10 5 24 0 36 1 C49 2 53 10 50.6 18.6 C40 13 24 13 12 19 Z'; solid(q, d, k.accent, 1.1); inside(q, d, () => { q.fillStyle = fade(q, 13, 2, 52, 17, shade(k.accent, 0.4), k.accent, shade(k.accent, -0.5)); q.fillRect(0, 0, 64, 24); line(q, 'M11 17.4 Q30 9.6 51.6 17', shade(k.accent, -0.55), 3); }); solid(q, 'M24 17.4 Q42 12.4 54 20.6 Q56 25 50 24 Q40 18.6 25 21.4 Q21.6 20 24 17.4 Z', '#281c38', 1); line(q, 'M28 17.8 Q42 14.6 51 20', '#8078a0', 0.8); oval(q, 36.6, 9.6, 3.6, 3.4, INK); oval(q, 36.6, 9.6, 2.8, 2.6, k.frame); oval(q, 35.8, 8.8, 1, 0.9, '#fffbe0'); } },
    yvon: { face: 'homme', age: 1, open: 0.74, brows: 2.2, smile: 1, bg: '#58889c',
      body: (q, k) => { bust(q, k.top); line(q, 'M18 60 L25 76 M47 60 L41 76', k.belt, 2.4); },
      front: (q, k, mood) => { locks(q, k.hair, [[20, 26, 13, 34, 16.6, 47, 6.4], [45.6, 26, 50.6, 33, 47, 44, 4.4]]); beard(q, k.hair, 9.6, 1.4); moustache(q, k.hair, 1); mouthIn(q, mood);
        const c = 'M18 19 C18 5 26 1 33.6 1 C43 1 47.6 7 47.4 18 Z'; solid(q, c, k.accent, 1.1); inside(q, c, () => { q.fillStyle = fade(q, 18, 4, 48, 14, shade(k.accent, 0.35), k.accent, shade(k.accent, -0.4)); q.fillRect(0, 0, 64, 24); for (let i = 0; i < 9; i++) line(q, `M${19 + i * 3.4} 19 Q${23 + i * 2.4} 8 32 1`, clear(shade(k.accent, -0.5), 0.45), 0.5); line(q, 'M16 15.6 Q32 10 49 15', k.frame, 3); }); const b = 'M2 25 Q14 11 33 12.6 Q54 13 62 24 Q60 29 52 25.6 Q34 17 13 27.6 Q3 30.6 2 25 Z'; solid(q, b, k.accent, 1.1); inside(q, b, () => { q.fillStyle = fade(q, 4, 16, 60, 24, shade(k.accent, 0.3), k.accent, shade(k.accent, -0.35)); q.fillRect(0, 8, 64, 24); for (let i = 0; i < 14; i++) line(q, `M${4 + i * 4.4} 30 L${18 + i * 2.2} 12`, clear(shade(k.accent, -0.5), 0.4), 0.5); }); inside(q, FACE.homme, () => { q.fillStyle = fade(q, 0, 20, 0, 34, 'rgba(60,28,40,.55)', 'rgba(60,28,40,0)'); q.fillRect(18, 20, 28, 14); }); } },
    ursule: { face: 'femme', age: 1, open: 0.9, brow: [0.5, -0.9], smile: 1.2, bg: '#a06078',
      back: (q, k) => { solid(q, 'M15 32 C9 14 20 7 34 7 C49 8 53 22 47.6 37 Z', shade(k.hair, -0.42)); oval(q, 20.6, 8.4, 8, 7.4, INK); oval(q, 20.6, 8.4, 7.2, 6.6, shade(k.hair, -0.16)); locks(q, k.hair, [[14, 10, 17, 1, 27, 4.6, 4.6], [15.6, 12, 21, 7, 27, 9, 4]]); },
      body: (q, k) => { bust(q, k.top); shawl(q, k.scarf); },
      front: (q, k, mood, id) => { solid(q, CAP, shade(k.hair, -0.14)); locks(q, k.hair, [[20, 22, 13, 30, 17, 43, 5.6], [27, 10.6, 16.6, 17, 19.4, 32, 7.4], [32, 10, 24, 15, 24, 26.4, 7], [36, 10, 47.6, 13, 46, 31, 7], [35, 10, 38, 15, 35.4, 24, 6], [22, 12, 16, 9, 11, 14, 2.4]]); if (id === 'ursule_nez') glasses(q, k.frame); else { q.save(); q.translate(1, -18.4); glasses(q, k.frame); q.restore(); } } }, // ses lunettes sont sur sa tête
    basile: { face: 'homme', brows: 1.8, brow: [0.5, -0.8], lash: 1.3, smile: 1.4, bg: '#804890',
      back: (q, k) => solid(q, 'M17 24 C11 32 12 42 16 47 L23 44 L44 44 C49 44 50 34 47 24 Z', shade(k.hair, -0.4)),
      body: (q, k) => { bust(q, k.top); line(q, 'M12 63 L20 76 M52 63 L45 76', k.belt, 1.8); collar(q, k.scarf); solid(q, 'M24 64 L33 62 L31 76 L21 76 Z', k.scarf, 0.8); },
      front: (q, k, mood) => { locks(q, k.hair, [[20, 24, 13.6, 32, 17.4, 44, 6], [45.6, 24, 50, 32, 46.4, 41, 4.4], [34, 53, 33.4, 57, 36.4, 62, 5]]); mouthIn(q, mood); locks(q, k.hair, [[37, 44.6, 30, 44, 24.6, 41, 4.6], [37.4, 44.6, 43, 44, 47.6, 41, 4]]); oval(q, 18.2, 44.6, 1.9, 2.2, INK); q.strokeStyle = '#ffd858'; q.lineWidth = 1; q.beginPath(); q.ellipse(18.2, 45, 1.7, 2.2, 0, 0, 7); q.stroke();
        const d = 'M14 22 C12 6 24 0 33 0 C45 0 51 9 49 21.4 Q32 13.4 14 22 Z'; solid(q, d, k.accent, 1.1); inside(q, d, () => { for (let i = 0; i < 4; i++) { line(q, `M8 ${20 - i * 6.4} Q32 ${9.6 - i * 6.4} 56 ${19.4 - i * 6.4}`, i % 2 ? k.feather : k.accent, 6.4); } q.fillStyle = fade(q, 14, 4, 50, 12, 'rgba(255,255,255,.28)', 'rgba(255,255,255,0)', 'rgba(40,8,48,.55)'); q.fillRect(0, 0, 64, 26); }); line(q, 'M12.6 22.4 Q32 13.4 50 21.8', INK, 4.6); line(q, 'M12.6 22.4 Q32 13.4 50 21.8', k.frame, 3.2); oval(q, 33, 0.6, 4.6, 4.2, INK); oval(q, 33, 0.8, 3.8, 3.4, k.feather); } },
    agathe: { face: 'femme', lips: '#c87068', brow: [-1, 0.6], smile: 0.2, freckles: 1, bg: '#7c9080',
      back: (q, k) => solid(q, 'M17 26 C10 34 12 46 17 52 L25 50 L43 50 C48 50 52 36 46 18 Z', shade(k.hair, -0.42)),
      body: (q, k) => { bust(q, k.top); collar(q, shade(k.top, 0.25)); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.18)); locks(q, k.hair, [[19.6, 24, 13, 34, 17, 47, 5], [33, 10, 18, 14, 19, 34, 7], [34, 10, 47, 13, 46.6, 36, 7], [34, 10, 41, 16, 42, 27, 5]]); solid(q, 'M14 25 C10 6 23 0 33 0 C46 0 53 9 49.6 22 Q32 9 14 25 Z', k.accent, 1); solid(q, 'M15 23 L6 32 L11 33 L9 41 L17 32 Z', shade(k.accent, -0.15)); } },
    nestor: { face: 'enfant', child: 1, gap: 1, smile: 1.8, freckles: 1, bg: '#d08850',
      back: (q, k) => solid(q, 'M15 36 C8 14 20 5 34 5.4 C51 6 54 22 48.4 39 Z', shade(k.hair, -0.42)),
      body: (q, k) => { bust(q, k.top); collar(q, '#fff0d0'); },
      front: (q, k) => { solid(q, CAP, shade(k.hair, -0.16)); const l = []; for (let i = 0; i < 9; i++) { const u = i / 8; l.push([33 + (u - 0.5) * 8, 8, 12 + u * 42, 12 + Math.abs(u - 0.5) * 6, 16.6 + u * 31.4, 40 - Math.sin(u * 3.14) * 9.6, 7]); } l.sort((a, b) => Math.abs(b[4] - 32) - Math.abs(a[4] - 32)); locks(q, k.hair, l); locks(q, k.hair, [[33, 8, 32, 0, 38, 0.6, 4]]); lock(q, [22, 12, 13, 9, 9, 1, 6], '#fffaf0'); } }, // une plume de Colonel
  };

  const TONE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // Réduit x8 par moyenne, puis tramage léger : l'œil retrouve le grain d'une peinture numérisée sur seize bits.
  function reduce(big) {
    const s = big.getContext('2d').getImageData(0, 0, W * K, H * K).data, [c, g] = mk(W, H), im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let r = 0, v = 0, b = 0, a = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const p = ((y * K + j) * W * K + x * K + i) * 4, w = s[p + 3]; r += s[p] * w; v += s[p + 1] * w; b += s[p + 2] * w; a += w; }
      const o = (y * W + x) * 4; if (a < K * K * 110) continue; const t = (TONE[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 9;
      [r, v, b].forEach((n, i) => { n = n / a; n = (n - 128) * 1.1 + 130; d[o + i] = Math.max(0, Math.min(255, Math.round((n + t) / 10) * 10)); }); d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }
  const FX = 5, FY = 13, FW = 54; // le cadre ; la tête et les chapeaux en débordent
  function ground(q, col) { // fond brossé
    for (let y = FY; y < H; y++) for (let x = FX; x < FX + FW; x++) { const n = noise(x / 5 + y / 9, y / 3), u = Math.hypot(x - 22, y - 26) / 46; q.fillStyle = shade(col, 0.12 - u * 0.75 + (n - 0.5) * 0.3); q.fillRect(x, y, 1.1, 1.1); }
  }
  function frame(q) { for (const [o, c] of [[0, '#20142c'], [1, '#f8e8b0'], [2, '#c08840'], [3, '#3c2430']]) { q.strokeStyle = c; q.lineWidth = 1; q.strokeRect(FX + o + 0.5, FY + o + 0.5, FW - 2 * o - 1, H - FY - 2 * o + 4); } }
  // Ce qui bouge dans un visage : [x, y, largeur, hauteur], seules parties repeintes.
  const MOVING = { bouche: [28, 43, 18, 14], yeux: [21, 27, 26, 17] };
  const bench = document.createElement('canvas'); // une seule toile de travail : changer sa largeur l'efface
  function paint(id, humeur) {
    const c = bench, q = c.getContext('2d', { willReadFrequently: true }); c.width = W * K; c.height = H * K; q.scale(K, K); q.translate(0, UP); q.lineJoin = q.lineCap = 'round'; if (part) { q.beginPath(); q.rect(...MOVING[part]); q.clip(); }
    if (id === 'tilleul') { ground(q, '#c8a848'); q.save(); q.beginPath(); q.rect(FX, FY, FW, H); q.clip(); q.imageSmoothingEnabled = false; q.drawImage(root.Art.greatTree('old'), 70, 92, 72, 80, -4, -4, 72, 80); halo(q, 31, 51, 17, 'rgba(255,224,120,.6)'); halo(q, 31, 51, 7, 'rgba(255,250,210,.95)'); q.restore(); frame(q); return reduce(c); }
    const k = { ...root.Art.LOOKS[id], ...WHO[id === 'ursule_nez' ? 'ursule' : id] };
    ground(q, k.bg); frame(q); q.save(); q.beginPath(); q.rect(-4, -UP, W + 8, 36 + UP); q.rect(FX + 3, 30, FW - 6, H); q.clip();
    if (k.back) k.back(q, k); k.body(q, k); face(q, k, humeur, humeur === 'peine'); k.front(q, k, humeur, id); q.restore();
    return reduce(c);
  }
  const done = {};
  root.Art.portrait = (id, mood = 'neutre') => WHO[id === 'ursule_nez' ? 'ursule' : id] || id === 'tilleul' ? done[id + mood] ||= Object.assign(paint(id, id === 'tilleul' ? 'neutre' : mood), { who: [id, mood] }) : null;
  // Le morceau à poser sur un portrait : bouche ouverte ou yeux fermés.
  root.Art.facePart = (img, what) => { const [id, mood] = img.who; if (id === 'tilleul') return null; const key = id + mood + what; if (!done[key]) { part = what; done[key] = paint(id, mood); part = ''; } return done[key]; };
})(this);
