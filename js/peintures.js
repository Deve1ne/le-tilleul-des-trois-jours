// Les tableaux et les têtes peints (dossier images/), montrés en pleine résolution sous la toile du jeu : elle s'ouvre là où il faut.
// Rien d'ancien n'est remplacé : sans image, ou réglé sur « pixels », le jeu montre ses dessins d'origine.
(function (root) {
  'use strict';
  const VW = 384, VH = 216, KEY = 'tilleul-images';
  // Une planche par personnage : quatre visages de large, trois de haut.
  const MOODS = ['neutre', 'clos', 'joie', 'rire', 'tendre', 'triste', 'peine', 'peur', 'surprise', 'colere', 'doute'];
  const FACES = ['maelle', 'bastien', 'tibere', 'odile', 'anselme', 'lison', 'rosalie', 'gaspard', 'helene', 'mathis', 'sibylle', 'philemon', 'colombe', 'firmin', 'yvon', 'ursule', 'ursule_nez', 'basile', 'nestor', 'agathe'];
  // Quel tableau, de quelle à quelle seconde, dans une scène de cine.js. Sans fin : jusqu'au bout.
  const PLANS = {
    tournee: [['tournee', 0, 5.1]], carriole: [['carriole', 0, 3]], couvert: [['couvert', 0, 5.4]], lampe: [['lampe', 2.5]], agneau: [['agneau', 0]], bouchon: [['bouchon', 2.3]], feu: [['feu', 2.5]],
    corde: [['corde', 0, 4], ['bois', 3.4]], fagots: [['fagots', 3.4]], lettres: [['lettres', 0]], miche: [['miche', 0, 2.8]], rondes: [['rondes', 0, 3.6]], fuite: [['fuite', 1.2]], bateau: [['bateau', 2]], yeux: [['yeux', 0.6, 4.6]],
    cinq: [['cinq', 13.2, 17]], ronde: [['ronde', 18.6]],
  };
  const SCENES = ['titre', 'prologue1', 'prologue2', 'prologue3', 'prologue4', 'arrivee', 'aube1', 'aube2', 'aube3', 'soir', 'averse', 'porte', 'place', 'minuit', 'retour', 'cherche', 'matin', 'depart', 'reste',
    'fer', 'chant', 'cloche', 'lucioles', 'maison', 'page', 'anis', 'lait', 'semaine', 'reve', ...new Set(Object.values(PLANS).flat().map(([name]) => name))];
  const files = () => [...SCENES.map(n => `images/cine/${n}.webp`), ...[...FACES, 'tilleul'].map(n => `images/tetes/${n}.webp`)];
  const api = { MOODS, PLANS, files };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  let on = true, dirty = false; try { on = localStorage.getItem(KEY) !== 'pixels'; } catch { /* stockage indisponible : le choix ne sera pas retenu */ }
  const under = document.getElementById('toile'), q = under.getContext('2d'), pics = {};
  for (const f of files()) { const im = new Image(); im.src = f; pics[f] = im; }
  const ready = f => { const im = pics[f]; return on && im && im.complete && im.naturalWidth ? im : null; };
  const scene = n => ready(`images/cine/${n}.webp`), unit = v => Math.max(0, Math.min(1, v));

  // Avant chaque image du jeu : la toile du dessous est vidée, celle du dessus redevient pleine.
  function begin(g) { if (dirty) { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, under.width, under.height); dirty = false; } g.globalAlpha = 1; g.fillStyle = '#080610'; g.fillRect(0, 0, VW, VH); }
  // Se cale sur le repère de `g` : ce qu'on peint dessous tombe exactement dans l'ouverture, même en miroir ou en mouvement.
  function open(g, x, y, w, h, a, draw) {
    const m = g.getTransform(), k = under.width / VW; dirty = true;
    q.save(); q.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k); q.imageSmoothingQuality = 'high'; q.beginPath(); q.rect(x, y, w, h); q.clip(); draw(); q.restore();
    g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = a; g.fillStyle = '#000000'; g.fillRect(x, y, w, h); g.restore();
  }
  // L'image remplit le cadre ; `zoom` 1 = au plus large, (fx, fy) = le point gardé, de 0 à 1.
  function cover(im, x, y, w, h, zoom = 1, fx = 0.5, fy = 0.5) {
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight) * zoom, W = im.naturalWidth * s, H = im.naturalHeight * s; q.drawImage(im, x - (W - w) * fx, y - (H - h) * fy, W, H);
  }

  // Les tableaux d'une scène, à la seconde `t` : ils se fondent dans le jeu, ou l'un dans l'autre, et la vue avance doucement.
  const FADE = 0.6;
  function show(g, list, t, len, y = 26, h = 164) {
    const now = (list || []).map(([n, from, to = 1e9]) => [scene(n), unit(Math.min((t - from) / FADE, (to - t) / FADE)), (t - from) / (Math.min(to, len) - from), n]).filter(([im, a]) => im && a > 0); if (!now.length) return false;
    let sum = 0; open(g, 0, y, VW, h, Math.min(1, now.reduce((s, [, a]) => s + a, 0)), () => { for (const [im, a, u, n] of now) { sum += a; q.globalAlpha = a / sum; cover(im, 0, y, VW, h, 1.01 + 0.07 * unit(u), n.length % 2 ? 0.35 : 0.65, 0.5); } });
    return true;
  }
  function photo(g, n, x, y, w, h) { const im = scene(n); if (!im) return false; open(g, x, y, w, h, 1, () => cover(im, x, y, w, h)); return true; } // collée dans le carnet
  // L'écran-titre : la caméra descend du ciel, comme sur l'ancien.
  function title(g, pan, bloom) { const im = scene(bloom ? 'matin' : 'titre'); if (!im) return false; open(g, 0, 0, VW, VH, 1, () => cover(im, 0, 0, VW, VH, 1 + 0.45 * pan, 0.5, 1 - pan)); return true; }

  const cell = (im, mood, x, y, w, h) => { const i = Math.max(0, MOODS.indexOf(mood)), W = im.naturalWidth / 4, H = im.naturalHeight / 3; q.drawImage(im, i % 4 * W + 1, Math.floor(i / 4) * H + 1, W - 2, Math.min(H - 2, (W - 2) * h / w), x, y, w, h); }; // un cadre moins haut coupe le bas
  // Une tête dans son cadre : (x, y) le coin, w x h le cadre compris. Rien n'y bouge : elle passe d'une émotion à l'autre.
  function face(g, [id, mood], x, y, w, h) {
    const im = ready(`images/tetes/${id}.webp`); if (!im) return false;
    ['#20142c', '#f8e8b0', '#c08840', '#3c2430'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x + i, y + i, w - 2 * i, h - i); });
    const now = mood === 'sourire' ? 'tendre' : mood, at = [x + 4, y + 4, w - 8, h - 4];
    open(g, ...at, 1, () => id === 'tilleul' ? cover(im, ...at) : cell(im, now, ...at)); return true;
  }

  Object.defineProperty(api, 'on', { get: () => on });
  Object.assign(api, {
    begin, show, photo, title, face,
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? 'peintes' : 'pixels'); } catch { /* idem */ } return on; },
    fit(w, h, k) { under.width = VW * k; under.height = VH * k; under.style.width = w; under.style.height = h; dirty = false; },
  });
  root.Peintures = api;
})(this);
