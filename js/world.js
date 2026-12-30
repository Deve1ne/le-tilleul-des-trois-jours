// Géographie du village : lieux, chemins, collisions, recherche d'itinéraire. Aucun accès au DOM.
(function (root) {
  'use strict';

  const W = 1240, H = 768, CELL = 8;

  // Bruit de valeur déterministe : le village est le même à chaque partie.
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
  }
  function rng(seed) { let n = 0; return () => hash(seed, ++n); }

  const PLAZA = { x: 480, y: 385, rx: 108, ry: 80 };
  const LAKE = { x: 195, y: 635, rx: 150, ry: 82 };
  const PIER = { x: 292, y: 604, w: 80, h: 22 };
  // Le ruisseau : il tombe de la falaise, passe sous deux ponts, longe le moulin et se jette dans le lac.
  const BROOK = [[268, -20], [268, 110], [261, 160], [268, 206], [288, 240], [294, 270], [290, 318], [272, 365], [264, 408], [271, 447], [276, 490], [262, 530], [238, 572]], FALLS = 268;
  const DECKS = [PIER, { x: 274, y: 254, w: 40, h: 27 }, { x: 251, y: 433, w: 40, h: 27 }];
  const FIELD = { x: 52, y: 378, w: 80, h: 62 };           // le blé du moulin
  const STAIRS = { x: 480, hw: 23 }, CLIFF_H = 36;          // la falaise nord, et l'escalier qui la franchit
  const cliffBase = x => 82 + Math.round((noise(x / 34, 3) - 0.5) * 9);
  const CLEARING = { x: 830, y: 660, r: 46 };
  const inWood = (x, y) => x > 700 && y > 520 && !(x > 960 && y < 604);

  const PATHS = [
    [15, [480, 30], [486, 150], [478, 290]],
    [12, [400, 350], [336, 286], [314, 270], [274, 266], [250, 252]],
    [9, [250, 252], [180, 275], [120, 296]],
    [13, [560, 340], [640, 285], [745, 245]],
    [12, [390, 405], [290, 445], [186, 448]],
    [13, [570, 405], [670, 450], [790, 462]],
    [13, [480, 455], [490, 545], [560, 630], [650, 638]],
    [11, [492, 555], [430, 596], [370, 614]],
    [9, [745, 462], [735, 545], [770, 610], [830, 655]],
    [9, [640, 638], [690, 600], [738, 560]],
    [11, [330, 290], [345, 238]],                                                  // mairie
    [12, [745, 245], [850, 268], [1000, 262], [1120, 262]],                        // atelier, poste, chez Gaspard
    [11, [952, 262], [944, 330], [948, 400], [962, 456]],                          // lavoir
    [12, [790, 462], [880, 450], [970, 458], [1060, 484], [1130, 474]],            // chez Sibylle
    [9, [430, 596], [434, 650], [404, 676], [386, 668]], [8, [434, 650], [452, 706]], // cabane
  ];

  const HOUSES = [
    { id: 'tour', x: 215, y: 226, w: 46 },
    { id: 'forge', x: 765, y: 222, w: 92 },
    { id: 'moulin', x: 186, y: 428, w: 56 },
    { id: 'auberge', x: 775, y: 434, w: 118 },
    { id: 'boulangerie', x: 580, y: 606, w: 86 },
    { id: 'mairie', x: 345, y: 216, w: 100 },
    { id: 'atelier', x: 910, y: 234, w: 84 },
    { id: 'poste', x: 1006, y: 232, w: 60 },
    { id: 'ruine', x: 1124, y: 230, w: 96 },
    { id: 'soins', x: 1130, y: 446, w: 80 },
    { id: 'cabane', x: 462, y: 694, w: 64 },
  ];

  const TREE = { x: 480, y: 392 };

  const PROPS = [
    { kind: 'stall', x: 652, y: 634, hw: 19, d: 9 },
    { kind: 'anvil', x: 694, y: 262, hw: 8, d: 6 },
    { kind: 'barrel', x: 826, y: 226, hw: 7, d: 6 },
    { kind: 'crate', x: 632, y: 604, hw: 8, d: 7 },
    { kind: 'barrel', x: 706, y: 436, hw: 7, d: 6 },
    { kind: 'table', x: 690, y: 478, hw: 11, d: 8 }, { kind: 'table', x: 630, y: 502, hw: 11, d: 8 },
    { kind: 'sign', x: 436, y: 118, hw: 5, d: 4, say: ["Nord : la route. Ouest : la mairie, la tour, le moulin.", "Est : la forge, l'auberge, le lavoir. Sud : la boulangerie, le lac, le bois."] },
    { kind: 'sign', x: 974, y: 284, hw: 5, d: 4, say: ["Ici : l'atelier de Colombe, et la poste. À l'est : chez Gaspard.", "Au sud : le lavoir, puis chez Sibylle. « Frappez doucement. »"] },
    { kind: 'bench', x: 398, y: 580, hw: 13, d: 6 },
    { kind: 'bench', x: 384, y: 432, hw: 13, d: 6 },
    { kind: 'grave', x: 104, y: 268, hw: 7, d: 5, say: ["« Armand, meunier. Parti chercher un agneau. »", "La terre n'a jamais été creusée."] },
    { kind: 'grave', x: 72, y: 262, hw: 7, d: 5, say: ["« Louis Vasseur. Parti chercher son frère. »"], refait: ["« Louis Vasseur. Parti chercher Basile. »", "Sur la pierre, il y a un bonbon au miel."] }, { kind: 'grave', x: 76, y: 302, hw: 7, d: 5, say: ["« Paul Vasseur. Parti chercher son frère. »"], refait: ["« Paul Vasseur. Parti chercher Basile. »", "Sur la pierre, il y a un bonbon au miel."] },
    { kind: 'grave', x: 136, y: 256, hw: 7, d: 5, say: ["« Jeanne, laitière. »", "Quelqu'un a posé un petit pot de lait. Il est frais."], apres: 'lait', refait: ["« Jeanne, laitière. »", "Le pot de lait est vide. À côté, quelqu'un a laissé deux sous."] }, { kind: 'grave', x: 72, y: 342, hw: 7, d: 5, say: ["« Un enfant. On ne savait pas son nom. »", "En dessous, une autre main a gravé : « Pardon. »"], fin: ["La cinquième pierre n'est plus là.", "À la place, quelqu'un a planté une pousse de tilleul. Elle a deux feuilles."] },
    { kind: 'lamp', x: 368, y: 340, hw: 3, d: 3 }, { kind: 'lamp', x: 594, y: 372, hw: 3, d: 3 },
    { kind: 'lamp', x: 462, y: 520, hw: 3, d: 3 }, { kind: 'lamp', x: 452, y: 180, hw: 3, d: 3 },
    { kind: 'lamp', x: 640, y: 466, hw: 3, d: 3 }, { kind: 'lamp', x: 371, y: 584, hw: 3, d: 3 },
    { kind: 'lamp', x: 322, y: 258, hw: 3, d: 3 },
    { kind: 'lamp', x: 380, y: 262, hw: 3, d: 3 }, { kind: 'lamp', x: 862, y: 246, hw: 3, d: 3 }, { kind: 'lamp', x: 1066, y: 244, hw: 3, d: 3 }, { kind: 'lamp', x: 926, y: 424, hw: 3, d: 3 }, { kind: 'lamp', x: 1084, y: 462, hw: 3, d: 3 }, { kind: 'lamp', x: 420, y: 700, hw: 3, d: 3 },
    { kind: 'lavoir', x: 994, y: 372, hw: 27, d: 22 }, { kind: 'linge', x: 1046, y: 326, hw: 22, d: 3 }, { kind: 'linge', x: 884, y: 330, hw: 22, d: 3 },
    { kind: 'planches', x: 1060, y: 226, hw: 11, d: 7 }, { kind: 'planches', x: 1190, y: 246, hw: 11, d: 7 }, { kind: 'tonneau', x: 1186, y: 226, hw: 7, d: 6 },
    { kind: 'barque', x: 372, y: 712, hw: 18, d: 8 }, { kind: 'filets', x: 510, y: 700, hw: 11, d: 5 }, { kind: 'pot', x: 1178, y: 456, hw: 6, d: 5 }, { kind: 'pot', x: 1082, y: 446, hw: 6, d: 5 },
    ...[0, 1, 2, 3, 4].map(i => ({ kind: 'fence', x: 1010 + i * 17, y: 524, hw: 9, d: 5 })), ...[0, 1, 2, 3, 4, 5, 6].map(i => ({ kind: 'fence', x: 1010 + i * 17, y: 592, hw: 9, d: 5 })),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ kind: i % 3 === 2 ? 'fleurs' : 'chou', x: 1016 + (i % 4) * 16, y: 566 + (i >> 2) * 13, hw: 5, d: 4 })),
    ...[310, 324, 368, 382].map(x => ({ kind: 'flowers', x, y: 223, hw: 0, d: 0 })), ...[874, 890, 934].map(x => ({ kind: 'flowers', x, y: 241, hw: 0, d: 0 })),
    { kind: 'post', x: 448, y: 92, hw: 10, d: 7 }, { kind: 'post', x: 512, y: 92, hw: 10, d: 7 },
    { kind: 'well', x: 402, y: 512, hw: 15, d: 11 }, { kind: 'logs', x: 700, y: 214, hw: 13, d: 7 }, { kind: 'pot', x: 822, y: 246, hw: 6, d: 5 }, 
    { kind: 'pot', x: 150, y: 430, hw: 6, d: 5 }, { kind: 'pot', x: 224, y: 428, hw: 6, d: 5 }, { kind: 'hay', x: 152, y: 462, hw: 11, d: 7 }, { kind: 'pot', x: 842, y: 440, hw: 6, d: 5 }, { kind: 'pot', x: 530, y: 612, hw: 6, d: 5 },
    ...[728, 746, 802, 820].map(x => ({ kind: 'flowers', x, y: 442, hw: 0, d: 0 })), ...[548, 566, 604].map(x => ({ kind: 'flowers', x, y: 613, hw: 0, d: 0 })),
    ...[0, 1, 2, 3, 4, 5].map(i => ({ kind: 'fence', x: 60 + i * 17, y: 236, hw: 9, d: 5 })), ...[0, 1, 2, 3, 4].map(i => ({ kind: 'fence', x: 60 + i * 17, y: 366, hw: 9, d: 5 })),
    ...[0, 1, 2, 3, 4, 5].map(i => ({ kind: 'fence', x: 850 + i * 17, y: 470, hw: 9, d: 5 })),
    ...Array.from({ length: 25 }, (_, i) => ({ kind: 'wheat', x: FIELD.x + 8 + (i % 5) * 16, y: FIELD.y + 14 + Math.floor(i / 5) * 12, hw: 9, d: 12 })),
  ];

  const PLACES = {
    etal: [624, 632], place_e: [560, 420], place_w: [420, 438], place_s: [498, 462], place_n: [408, 408], place_o: [430, 404], place_a: [446, 416], place_l: [536, 456],
    ponton: [306, 616], banc: [390, 590], quai: [412, 590], forge: [676, 268], forge_m: [714, 276],
    table_b: [672, 480], table_t: [708, 482], auberge: [800, 456], auberge_l: [824, 466],
    tour: [250, 246], tour_p: [268, 256], tour_s: [232, 258], tombe_p: [132, 290], tombe_b: [80, 283], tombe: [106, 286], moulin: [206, 450], rive: [368, 566], lisiere: [716, 560], lisiere_l: [752, 566],
    clairiere: [830, 658], porte: [488, 90], porte_b: [484, 124], porte_h: [462, 134], porte_m: [472, 148], porte_c: [518, 126], porte_f: [506, 146],
    place_u: [394, 380], place_f: [570, 382], place_p: [456, 460], place_b: [576, 442], table_g: [648, 504], table_f: [612, 504], cachette: [402, 494], poulailler: [242, 470], poulailler_a: [142, 454], poulailler_y: [218, 498], porte_a: [480, 104], rive_a: [426, 656], lavoir_a: [992, 404], fournil: [590, 628], guet: [560, 650], marche: [808, 474], ronde: [946, 262],
    perron: [368, 238], chantier: [1094, 254], soins: [1106, 468], seuil: [1130, 462], potager: [1050, 546], barriere: [1050, 510], jardin: [1104, 540],
    atelier: [886, 256], atelier_f: [932, 258], lavoir: [956, 372], lavoir_u: [1030, 376], lavoir_f: [958, 396], rivage: [368, 660], rive_u: [390, 664], seuil_h: [1130, 466], seuil_f: [1112, 484], rive_m: [384, 632], rive_n: [406, 646],
    fin_maelle: [430, 420], fin_bastien: [410, 430], fin_tibere: [536, 434], fin_odile: [556, 424],
    fin_anselme: [400, 380], fin_lison: [494, 446], fin_rosalie: [600, 470], depart: [480, 418],
    fin_gaspard: [566, 396], fin_mathis: [560, 366], fin_helene: [580, 370], fin_sibylle: [392, 350], fin_philemon: [380, 366], fin_colombe: [440, 464], fin_firmin: [420, 456], fin_yvon: [388, 404], fin_ursule: [402, 448], fin_basile: [584, 420], fin_nestor: [520, 462], fin_agathe: [540, 474],
  };

  // Choses à ramasser, et la carriole du colporteur (sur la place, puis à la porte nord).
  const SPOTS = { poule0: [398, 250], poule1: [530, 646], poule2: [850, 296], herbe0: [704, 612], herbe1: [786, 640], herbe2: [856, 640] };
  const CARTS = [[604, 456], [540, 122]];

  const hypot = (a, b) => Math.sqrt(a * a + b * b); // Math.hypot est bien plus lent, et le sol en demande des millions
  const segDist = (px, py, [ax, ay], [bx, by]) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    return hypot(px - ax - t * dx, py - ay - t * dy);
  };
  // Distance signée au bord du chemin le plus proche (négative = sur le chemin).
  // Tronçons avec leur boîte englobante : on ne mesure que ceux qui peuvent être plus proches.
  const SEGS = PATHS.flatMap(([w, ...pts]) => pts.slice(1).map((b, i) => { const a = pts[i]; return { a, b, w, x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) }; }));
  const ROADS = SEGS.filter(s => s.w > 11), TRAILS = PATHS.filter(p => p[0] <= 11).map(p => p.slice(1)); // les petits chemins : des pas japonais posés dans l'herbe
  const roadDist = (x, y) => pathDist(x, y, ROADS);
  function pathDist(x, y, segs = SEGS) {
    let d = 1e9;
    for (const s of segs) { const far = d + s.w; if (x - s.x1 >= far || s.x0 - x >= far || y - s.y1 >= far || s.y0 - y >= far) continue; d = Math.min(d, segDist(x, y, s.a, s.b) - s.w); }
    d = Math.min(d, hypot(x - CLEARING.x, (y - CLEARING.y) * 1.2) - CLEARING.r + 14);
    return Math.min(d, (hypot((x - PLAZA.x) / PLAZA.rx, (y - PLAZA.y) / PLAZA.ry) - 1) * PLAZA.ry);
  }
  const brookDist = (x, y) => { let d = 1e9; if (x > 230 && x < 330 && y < 590) for (let i = 1; i < BROOK.length; i++) d = Math.min(d, segDist(x, y, BROOK[i - 1], BROOK[i]) - 9); return d + (noise(x / 13, y / 13) - 0.5) * 5; };
  const pondDist = (x, y) => (hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry) - 1) * LAKE.ry + (noise(x / 22, y / 22) - 0.5) * 16;
  const lakeDist = (x, y) => Math.min(pondDist(x, y), brookDist(x, y)); // toute l'eau du village
  const onPier = (x, y) => DECKS.some(d => x > d.x && x < d.x + d.w && y > d.y && y < d.y + d.h);

  // Végétation : semée au hasard, puis écartée de tout ce qui doit rester accessible.
  const TREES = [], BUSHES = [];
  (function plant() {
    const r = rng(7);
    const clear = (x, y, pad) => pathDist(x, y) > pad && pondDist(x, y) > pad
      && HOUSES.every(h => Math.abs(x - h.x) > h.w / 2 + pad || y < h.y - 96 || y > h.y + 34)
      && PROPS.every(p => Math.hypot(x - p.x, y - p.y) > pad + 10)
      && Object.values(PLACES).every(p => Math.hypot(x - p[0], y - p[1]) > pad + 8)
      && Math.hypot(x - CLEARING.x, y - CLEARING.y) > CLEARING.r + 4 && [...CARTS, ...Object.values(SPOTS)].every(p => Math.hypot(x - p[0], y - p[1]) > pad + 14)
      && !(x > 990 && x < 1130 && y > 500 && y < 604);
    // Un arbre monte à 72 px : son feuillage ne doit masquer ni un chemin, ni un lieu de rendez-vous, ni une porte.
    const spots = [...Object.values(PLACES), ...CARTS, ...Object.values(SPOTS), ...HOUSES.map(h => [h.x, h.y + 8]), ...PROPS.filter(p => !['lamp', 'fence', 'wheat'].includes(p.kind)).map(p => [p.x, p.y])];
    const hides = (x, y) => pathDist(x, y - 26) < 8 || pathDist(x, y - 50) < 6 || spots.some(p => Math.abs(p[0] - x) < 38 && p[1] < y && p[1] > y - 88);
    const free = (x, y, gap) => TREES.every(t => Math.hypot(t.x - x, (t.y - y) * 1.3) > gap);
    for (let i = 0; i < 6800; i++) {
      const x = 8 + r() * (W - 16), y = 20 + r() * (H - 10);
      const border = x < 40 || x > W - 40 || y < 44 || y > H - 30, wood = inWood(x, y);
      if (y < 44 ? Math.abs(x - 480) < 60 : y < 150 && r() < 0.6 || y < 112) continue;
      const density = border ? 1 : wood ? 0.95 : noise(x / 90 + 9, y / 90) > 0.6 ? 0.16 : 0.012;
      if (r() < density && clear(x, y, 13) && !hides(x, y) && free(x, y, border || wood ? 29 : 44)) TREES.push({ x: x | 0, y: y | 0, v: r() < 0.07 && !wood ? 4 : (r() * 4) | 0 });
    }
    for (let i = 0; i < 1000 && BUSHES.length < 92; i++) {
      const x = 40 + r() * (W - 80), y = 104 + r() * (H - 144);
      if (clear(x, y, 8) && free(x, y, 18) && BUSHES.every(b => Math.hypot(b.x - x, b.y - y) > 22)) BUSHES.push({ x: x | 0, y: y | 0, v: (r() * 3) | 0 });
    }
    for (const [list, pad] of [[TREES, 15], [BUSHES, 11]]) list.splice(0, list.length, ...list.filter(p => brookDist(p.x, p.y) > pad)); // le ruisseau s'est fait sa place
  })();

  // Ce que chacun laisse devant chez soi. Posé après la végétation, sinon tout le village se replanterait autrement.
  PROPS.push(...[
    ['sacs', 514, 611, 12, 7], // boulangerie
    ['meule', 727, 236, 9, 6], // forge
    ['sacs', 146, 432, 11, 7], ['cuves', 1004, 296, 7, 6], ['epouvantail', FIELD.x + 46, FIELD.y + 33, 3, 3], // moulin
    ['tonneaux', 684, 440, 15, 8], ['ardoise', 752, 452, 6, 4], ['massif', 860, 446, 12, 7], // auberge
    ['oranger', 299, 233, 6, 5], ['oranger', 392, 231, 6, 5], // mairie
    ['rouleaux', 960, 242, 7, 5], // atelier
    ['colis', 971, 243, 0, 0], ['massif', 1031, 243, 12, 7], ['panier', 988, 242, 7, 5], // poste
    ['echelle', 1150, 233, 6, 4], ['brouette', 1158, 258, 11, 6], // chez Gaspard
    ['panier', 1156, 455, 7, 5], ['panier', 1098, 456, 7, 5], ['ruche', 1196, 452, 6, 5], ['ruche', 1212, 460, 6, 5], // chez Sibylle
    ['nasses', 528, 716, 9, 6], // cabane
    ['corbeille', 1066, 338, 8, 5], ['corbeille', 902, 344, 8, 5], ['seau', 424, 517, 4, 4], // lavoir, puits
    ['citrouille', 1046, 555, 6, 5], ['citrouille', 1059, 559, 6, 5], ['arrosoir', 1078, 556, 5, 4], // potager
  ].map(([kind, x, y, hw, d]) => ({ kind, x, y, hw, d })));
  for (const list of [TREES, BUSHES]) list.splice(0, list.length, ...list.filter(t => PROPS.every(p => Math.abs(p.x - t.x) > p.hw + 12 || Math.abs(p.y - t.y) > 14 || p.kind === 'wheat' || p.kind === 'fence')));

  // Une forêt de sapins ; dans le village, quelques fruitiers.
  for (const t of TREES) { const h = hash(t.x, t.y), deep = t.x < 60 || t.x > W - 60 || t.y < 60 || t.y > H - 50 || inWood(t.x, t.y); t.v = deep ? (h < 0.5 ? 0 : h < 0.84 ? 1 : 3) : t.v === 4 ? 4 : h < 0.36 ? 0 : h < 0.6 ? 1 : h < 0.78 ? 3 : 2; }

  function solid(x, y) {
    if (x < 30 || x > W - 30 || y > H - 26) return true;
    if (y < cliffBase(x) + 4 && Math.abs(x - STAIRS.x) > STAIRS.hw - 5) return true;
    if (y < 56) return true;
    if (lakeDist(x, y) < 3 && !onPier(x, y)) return true;
    if (Math.hypot((x - TREE.x) / 26, (y - TREE.y + 4) / 12) < 1) return true;
    for (const h of HOUSES) if (Math.abs(x - h.x) < h.w / 2 && y < h.y + 1 && y > h.y - 34) return true;
    for (const p of PROPS) if (!p.gone && Math.abs(x - p.x) < p.hw && y < p.y + 1 && y > p.y - p.d) return true;
    for (const t of TREES) if (Math.abs(x - t.x) < 7 && Math.abs(y - t.y + 2) < 5) return true;
    for (const b of BUSHES) if (Math.abs(x - b.x) < 7 && Math.abs(y - b.y + 3) < 4) return true;
    return false;
  }

  // Boîte des pieds d'un personnage.
  const blocked = (x, y) => solid(x - 4, y) || solid(x + 4, y) || solid(x - 4, y - 4) || solid(x + 4, y - 4);

  // Parcours en largeur sur 8 directions, sans couper les coins. Renvoie une liste de points, ou null. Sert au village et aux pièces.
  function router(w, h, solid) {
    const GW = Math.ceil(w / CELL), GH = Math.ceil(h / CELL), grid = new Uint8Array(GW * GH); // 1 = bloqué
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = i * CELL + 4, y = j * CELL + 4;
      grid[j * GW + i] = solid(x, y) || solid(x - 4, y) || solid(x + 4, y) ? 1 : 0;
    }
    function nearestFree(x, y) {
      let best = -1, bd = 1e9;
      const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
      for (let j = Math.max(0, cj - 5); j <= Math.min(GH - 1, cj + 5); j++) for (let i = Math.max(0, ci - 5); i <= Math.min(GW - 1, ci + 5); i++) {
        const d = Math.hypot(i * CELL + 4 - x, j * CELL + 4 - y);
        if (!grid[j * GW + i] && d < bd) { bd = d; best = j * GW + i; }
      }
      return best;
    }
    return (from, to) => {
      const a = nearestFree(...from), b = nearestFree(...to);
      if (a < 0 || b < 0) return null;
      const prev = new Int32Array(GW * GH).fill(-1), queue = [b];
      prev[b] = b;
      for (let q = 0; q < queue.length && prev[a] < 0; q++) {
        const c = queue[q], ci = c % GW, cj = (c / GW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const i = ci + dx, j = cj + dy, n = j * GW + i;
          if (i < 0 || j < 0 || i >= GW || j >= GH || grid[n] || prev[n] >= 0) continue;
          if (dx && dy && (grid[cj * GW + i] || grid[j * GW + ci])) continue;
          prev[n] = c; queue.push(n);
        }
      }
      if (prev[a] < 0) return null;
      const pts = [];
      for (let c = a; c !== b; c = prev[c]) pts.push([(c % GW) * CELL + 4, ((c / GW) | 0) * CELL + 4]);
      pts.push(to.slice());
      return pts;
    };
  }
  // La carriole change de place : chacun la contourne là où elle est ce jour-là.
  const inCart = (c, x, y) => !!c && Math.abs(x - c[0]) < 24 && y < c[1] + 3 && y > c[1] - 12;
  const WAYS = [null, ...CARTS].map(c => router(W, H, (x, y) => solid(x, y) || inCart(c, x, y)));
  const route = (from, to, cart) => WAYS[CARTS.indexOf(cart) + 1](from, to);

  // Le chat, posé après la végétation : il s'adapte au village, pas l'inverse.
  const LAMPS = [[462, 520], [640, 466], [594, 372], [380, 262], [368, 340]]; // les cinq réverbères que la pluie éteint
  Object.assign(SPOTS, Object.fromEntries(LAMPS.map(([x, y], i) => ['lampe' + i, [x, y + 9]])), { grenouille: [170, 547], ricochet: [300, 616] });
  Object.assign(SPOTS, { chat0: [1010, 392], chat1: [388, 676], chat2: [748, 458], chat3: [88, 296], chat4: [532, 424], chat5: [500, 480] });
  Object.assign(SPOTS, Object.fromEntries(['forge', 'cabane', 'soins', 'moulin', 'tour'].map((id, i) => { const h = HOUSES.find(h => h.id === id); return ['lettre' + i, [h.x, h.y + 8]]; }))); // les cinq portes de Firmin
  const api = { solid, W, H, PLAZA, LAKE, PIER, DECKS, FALLS, brookDist, CLEARING, FIELD, STAIRS, CLIFF_H, cliffBase, inWood, SPOTS, LAMPS, CARTS, HOUSES, TREE, PROPS, PLACES, TREES, BUSHES, hash, noise, rng, pathDist, roadDist, TRAILS, lakeDist, onPier, blocked, inCart, route, router };
  if (typeof module !== 'undefined') module.exports = api; else root.World = api;
})(this);
