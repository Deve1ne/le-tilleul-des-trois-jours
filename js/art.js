// Outils de pixel art : couleurs, contours, police, cadres. Aucun fichier image.
(function (root) {
  'use strict';

  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  // Dégradés à la SNES : les ombres glissent vers l'indigo, les lumières vers le jaune pâle.
  const shade = (hex, k) => { const to = k < 0 ? [28, 14, 72] : [255, 250, 200], n = Math.min(1, Math.abs(k)); return '#' + rgb(hex).map((v, i) => Math.max(0, Math.min(255, Math.round(v + (to[i] - v) * n))).toString(16).padStart(2, '0')).join(''); };
  function ell(g, cx, cy, rx, ry, c) {
    g.fillStyle = c;
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      const w = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)), x0 = Math.round(cx - w), x1 = Math.round(cx + w);
      if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
    }
  }
  // Contour teinté : chaque pixel de bord reprend, très assombrie, la couleur qu'il entoure.
  function outline(c) {
    const g = c.getContext('2d'), { width: w, height: h } = c, img = g.getImageData(0, 0, w, h), d = img.data, src = d.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (src[i + 3]) continue;
      let r = 0, v = 0, b = 0, n = 0;
      for (const [a, o] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = x + a, Y = y + o, j = (Y * w + X) * 4; if (X >= 0 && Y >= 0 && X < w && Y < h && src[j + 3] > 128) { r += src[j]; v += src[j + 1]; b += src[j + 2]; n++; } }
      if (n) { d[i] = 26 + r / n * 0.2; d[i + 1] = 12 + v / n * 0.17; d[i + 2] = 40 + b / n * 0.16; d[i + 3] = 255; }
    }
    g.putImageData(img, 0, 0); return c;
  }

  // ---------- Police 5x7 (une colonne par octet, bit faible en haut), à chasse variable ----------
  const FONT_HEX = '0000000000|00005F0000|0007000700|147F147F14|242A7F2A12|2313086462|3649562050|0000070000|001C224100|0041221C00|2A1C7F1C2A|08083E0808|0080703000|0808080808|0000606000|2010080402|' +
    '3E5149453E|00427F4000|7249494946|2141494D33|1814127F10|2745454539|3C4A494931|4121110907|3649494936|464949291E|0000360000|0040340000|0008142241|1414141414|0041221408|0201590906|3E415D594E|' +
    '7C1211127C|7F49494936|3E41414122|7F4141413E|7F49494941|7F09090901|3E41415173|7F0808087F|00417F4100|2040413F01|7F08142241|7F40404040|7F021C027F|7F0408107F|3E4141413E|7F09090906|3E4151215E|7F09192946|2649494932|03017F0103|3F4040403F|1F2040201F|3F4038403F|6314081463|0304780403|6159494D43|' +
    '007F414141|0204081020|004141417F|0402010204|4040404040|0003070800|' +
    '2054547840|7F28444438|3844444428|384444287F|3854545418|00087E0902|18A4A49C78|7F08040478|00447D4000|2040403D00|7F10284400|00417F4000|7C04780478|7C08040478|3844444438|FC18242418|18242418FC|7C08040408|4854545424|04043F4424|3C4040207C|1C2040201C|3C4030403C|4428102844|4C9090907C|4464544C44';
  const GLYPH = {};
  FONT_HEX.split('|').forEach((h, i) => { GLYPH[String.fromCharCode(32 + i)] = h.match(/../g).map(b => parseInt(b, 16)); });
  Object.assign(GLYPH, {
    'ı': [0x44, 0x7C, 0x40], 'œ': [0x38, 0x44, 0x38, 0x54, 0x58], 'Œ': [0x3E, 0x41, 0x41, 0x7F, 0x49, 0x41], '«': [0x10, 0x28, 0x10, 0x28], '»': [0x28, 0x10, 0x28, 0x10],
    '—': [8, 8, 8, 8, 8, 8, 8], '→': [8, 8, 0x2A, 0x1C, 8], '♪': [0x60, 0x70, 0x3F, 2, 4], '·': [0x18, 0x18], '×': [0x22, 0x14, 8, 0x14, 0x22], '△': [0x60, 0x58, 0x46, 0x41, 0x46, 0x58, 0x60], '□': [0x7E, 0x42, 0x42, 0x42, 0x42, 0x7E],
  });
  for (const k in GLYPH) { const g = GLYPH[k]; if (k === ' ') { GLYPH[k] = [0, 0, 0]; continue; } while (g.length && !g[0]) g.shift(); while (g.length && !g[g.length - 1]) g.pop(); }
  const MARK = { '\u0301': [[2, 1], [3, 0]], '\u0300': [[1, 0], [2, 1]], '\u0302': [[1, 1], [2, 0], [3, 1]], '\u0308': [[1, 1], [3, 1]], '\u0327': [[2, 7], [2, 8], [1, 8]] };
  const cache = {};
  function glyph(ch, color) {
    const key = ch + color;
    if (cache[key]) return cache[key];
    const [base, mark] = ch.normalize('NFD'), cols = GLYPH[mark && base === 'i' ? 'ı' : base] || GLYPH['?'], [c, g] = mk(cols.length + 1, 12);
    g.fillStyle = color;
    cols.forEach((b, x) => { for (let y = 0; y < 8; y++) if (b >> y & 1) g.fillRect(x, y + 3, 1, 1); });
    const up = base !== base.toLowerCase() ? 0 : 3, dx = Math.floor((cols.length - 5) / 2);
    if (MARK[mark]) for (const [x, y] of MARK[mark]) g.fillRect(Math.max(0, x + dx), y + (mark === '\u0327' ? 3 : up), 1, 1);
    return (cache[key] = c);
  }
  const textWidth = t => { let w = 0; for (const ch of t) w += glyph(ch, '#ffffff').width; return w; };
  function text(g, t, x, y, color = '#ffffff', shadow = '#181028') {
    x = Math.round(x); y = Math.round(y);
    for (const ch of t) { if (shadow) g.drawImage(glyph(ch, shadow), x + 1, y - 2); const s = glyph(ch, color); g.drawImage(s, x, y - 3); x += s.width; }
    return x;
  }
  function wrap(t, width) {
    const out = []; let line = '';
    // L'espace avant « ? », « ! », « : », « » » reste insécable.
    for (const word of t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/(\d) h\b/g, '$1\u00a0h').replace(/« /g, '«\u00a0').split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (textWidth(next.replace(/\u00a0/g, ' ')) > width && line) { out.push(line); line = word; } else line = next;
    }
    return [...out, line].map(l => l.replace(/\u00a0/g, ' '));
  }

  // Cadre de dialogue bleu nuit à liseré doré
  function panel(g, x, y, w, h, alpha = 0.94) {
    g.save(); g.globalAlpha = alpha;
    for (let j = 0; j < h; j++) { const t = j / h; g.fillStyle = `rgb(${24 + 20 * (1 - t) | 0},${32 + 40 * (1 - t) | 0},${84 + 76 * (1 - t) | 0})`; const inset = j === 0 || j === h - 1 ? 2 : j === 1 || j === h - 2 ? 1 : 0; g.fillRect(x + inset, y + j, w - inset * 2, 1); }
    g.restore();
    const line = (o, col) => { g.fillStyle = col; g.fillRect(x + o + 2, y + o, w - 2 * o - 4, 1); g.fillRect(x + o + 2, y + h - 1 - o, w - 2 * o - 4, 1); g.fillRect(x + o, y + o + 2, 1, h - 2 * o - 4); g.fillRect(x + w - 1 - o, y + o + 2, 1, h - 2 * o - 4); for (const [a, b] of [[1, 1], [w - 2 * o - 2, 1], [1, h - 2 * o - 2], [w - 2 * o - 2, h - 2 * o - 2]]) g.fillRect(x + o + a, y + o + b, 1, 1); };
    line(0, '#20142c'); line(1, '#f8e8b0'); line(2, '#c08840');
  }

  root.Art = { mk, rgb, ell, shade, outline, text, textWidth, wrap, panel };
})(this);
