// Animaux, objets et signes, dessinés au pixel : une lettre = une teinte. Les habitants sont dans people.js.
(function (root) {
  'use strict';
  const { mk, ell, shade, outline, flip } = root.Art;

  // ---------- Animaux ----------
  function animal(rows, ink) {
    const [c, g] = mk(rows[0].length + 2, rows.length + 2);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = ink[ch]; g.fillRect(x + 1, y + 1, 1, 1); } }));
    return outline(c);
  }
  const HEN = { w: '#fffaf0', d: '#d8c8d8', t: '#b8a0c0', r: '#f04848', y: '#f8b830', e: '#281838' };
  const hen = [
    ['.........rr.', '........rwwr', '.w......wewy', 'ww.....wwwwr', 'wwwwwwwwwww.', '.wwwdddwwww.', '.wwddddtwww.', '..wwtttwww..', '...wwwwww...', '....y..y....', '....yy.yy...'],
    ['............', '............', '.w..........', 'ww..........', 'wwwwwww.....', '.wwwdddww.rr', '.wwddddtwwwr', '..wwtttwwwew', '...wwwwwwwwy', '....y..y..r.', '....yy.yy...'],
    ['.........rr.', '........rwwr', '.w......wewy', 'ww.....wwwwr', 'wwwwwwwwwww.', '.wwwdddwwww.', '.wwddddtwww.', '..wwtttwww..', '...wwwwww...', '...y....y...', '..yy...yy...'],
  ].map(r => animal(r, HEN));
  const DUCK = { g: '#289868', G: '#58c890', w: '#ffffff', b: '#b88858', B: '#e0b888', d: '#805838', y: '#f8b830', e: '#181028' };
  const duck = animal(['.........GGg..', '........Gggeg.', '........gggggy', '.........www..', 'd...bbbbbbdd..', 'ddBBBBBbbbbbd.', '.dbBBBbbbbbbd.', '..ddbbbbbbdd..'], DUCK);

  // Une grenouille au repos, puis la gorge gonflée. Quatre robes : on les reconnaît à l'œil autant qu'à la voix.
  const frog = skin => [0, 1].map(sings => {
    const [c, g] = mk(20, 17), deep = shade(skin, -0.32), light = shade(skin, 0.34), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    ell(g, 4, 12, 3, 3, deep); ell(g, 16, 12, 3, 3, deep); ell(g, 10, 10.5, 6.4, 4.6, skin); ell(g, 9.4, 9, 4.6, 2.4, light);
    for (const x of [6, 14]) { ell(g, x, 5, 2.6, 2.6, skin); R(x - 1, 4, 2, 2, '#fff8d0'); R(x, 4, 1, 2, '#181028'); } R(4, 14, 3, 1, light); R(13, 14, 3, 1, light);
    if (sings) { ell(g, 10, 12, 5.4, 3.8, '#e8d890'); ell(g, 9, 11, 3, 1.8, '#fffbe0'); R(7, 8, 6, 1, deep); } else { ell(g, 10, 12.6, 3.4, 1.8, '#f0e8b8'); R(6, 9, 8, 1, deep); R(5, 8, 1, 1, deep); R(14, 8, 1, 1, deep); }
    return outline(c);
  });
  const frogs = ['#58b048', '#38a0a0', '#d0a030', '#c86848'].map(frog);

  // ---------- Objets du sac, à ramasser et de l'interface ----------
  const I = { o: '#94583c', b: '#d88c40', B: '#f8c878', w: '#fffaf0', g: '#c8c0d8', G: '#8880a8', y: '#f8d060', Y: '#b88030', r: '#f05068', R: '#a82c50', n: '#48ac50', N: '#1f7048', u: '#3c68c0', U: '#80b0f0', l: '#c8f4a8', p: '#f8a0b8' };
  const icons = Object.fromEntries(Object.entries({
    grelot: ['...rrrr...', '..r.yy.r..', '...yyyy...', '..ywByyY..', '..yByyyY..', '.YYYYYYYY.', '..yyooyY..', '...yooY...'],
    pain: ['..........', '..bBBBb...', '.bBwBBwbb.', 'bBwBBwBBbo', 'bBBBwBBbbo', 'obbbbbbboo', '.oooooooo.'],
    corde: ['...gwwg...', '..g....g..', '.w..gg..G.', '.w.g..G.G.', '.g..GG..G.', '..G....G..', '...GGGG.gg'],
    lettre: ['wwwwwwwwww', 'wgwwwwwwgw', 'wwgwwwwgww', 'wwwgwwgwww', 'wwwwrrwwww', 'wwwwrRwwww', 'gggggggggg'],
    sifflet: ['..........', '.......bb.', '..BBBBBbbo', '.BbbobboGG', 'Bbbbbbboo.', '.obbbo....', '..........'],
    page: ['.wwwwwww..', '.wgggwwgw.', '.wwwwwwwww', '.wggggggww', '.wwwwwwwww', '.wgggggwww', '.gwgwwgwg.'],
    oeuf: ['....ww....', '...wwww...', '..wwwwwg..', '..wwwwwg..', '..wwwwgg..', '...wwgg...', '....gg....'],
    gateau: ['....y.....', '....r.....', '..wwwwww..', '.wwrwwrww.', '.bBBBBBBo.', '.bppppppo.', '.obbbbboo.'],
    cle: ['..........', '.yyy......', 'y...yyyyyy', 'y...yYYyYy', '.yyy....Y.', '..YY......', '..........'],
    bonnet: ['....ww....', '...uUuu...', '..uUuuuu..', '..rrrrrr..', '.uUuuuuuu.', '.wwwwwwww.', '.gggggggg.'],
    clous: ['.ggg......', '..Gg......', '...Gg.....', '..ggGg....', '...GgGg...', '....GgG...', '.....G.G..'],
    herbe: ['....l.....', '.l.lwl..l.', '.nl.l.lwn.', '..nl.lnl..', '...nnnn...', '....nN....', '....N.....'],
    mot: ['..........', '.wwwwwww..', '.wgggggwU.', '.wwwwwwwUU', '.wgggwwwU.', '.wwwwwwg..', '..........'],
    courrier: ['wwwwwwwwww', 'wgwwwwwwgw', 'wwgwwwwgww', 'wwwggggwww', 'wwwwwwwwww', 'wwBBwwwwww', 'gggggggggg'],
    bol: ['...g..g...', '..g..g....', '...g..g...', '.oBBBBBBo.', 'wwwwwwwwww', '.wwwwwwwg.', '..gwwwwg..'],
    poule: ['......rr..', '.w...wwwr.', 'ww..wwwwyy', 'wwwwwwww..', '.wwgggww..', '..wwwww...', '...y..y...'],
  }).map(([k, rows]) => [k, animal(rows, I)]));
  const bubble = animal(['.wwwwwwwww.', 'wwwwwwwwwww', 'wwYwwYwwYww', 'wwYwwYwwYww', 'wwwwwwwwwww', '.wwwwwwwww.', '....www....', '.....w.....'], { w: '#fff8d8', Y: '#c06830' });

  const B = rows => animal(['.wwwwwwwww.', 'wwwwwwwwwww', ...rows, 'wwwwwwwwwww', '.wwwwwwwww.', '....www....', '.....w.....'], { w: '#ffffff', r: '#f04868', R: '#a82850', b: '#4890e8', B: '#a0d8ff', k: '#403058' });
  const CAT = { g: '#8c90b4', d: '#64688c', l: '#b8bcd8', w: '#f8f0ec', p: '#f098a8', e: '#f8e058', k: '#282040', r: '#e84860', b: '#50a0f0', c: '#fffaf0', n: '#58b868', y: '#d8b070' };
  const cat = {
    assis: [['..g...g......', '..gg.gg......', '..ggdggg.....', '.ggekgekg....', '.gglwpwgg....', '..gwwwwg.....', '..rbcnyrg....', '..gwwwggg..g.', '..gwwwgggg..g', '.ggwwwgdgg..g', '.gggwggggd.gg', '.gwggwggggggd', '.ww.ww.ddddd.'],
      ['..g...g......', '..gg.gg......', '..ggdggg.....', '.ggekgekg....', '.gglwpwgg....', '..gwwwwg.....', '..rbcnyrg....', '..gwwwggg....', '..gwwwgggg..g', '.ggwwwgdgg.gg', '.gggwggggd.g.', '.gwggwgggggg.', '.ww.ww.dddd..']],
    marche: [['............g..g', 'g...........gggg', 'gg..........gekg', '.g.........ggwwp', '.ggggggggggrgw..', '..gdggdggdgbn...', '..gggggggggwg...', '..gwwggggwwgg...', '..g.g....g..g...', '..w.w....w..w...'], ['............g..g', '.g..........gggg', 'gg..........gekg', 'g..........ggwwp', '.ggggggggggrgw..', '..gdggdggdgbn...', '..gggggggggwg...', '..gwwggggwwgg...', '..ggg.....ggg...', '...w.......w....']],
    dort: [['....ggggg......', '..gggdgdggg....', '.gggdgdgggg.g.g', '.ggggggggggggggg'.slice(0, 15), 'ggggggggrbgkgkg', 'gggggggggcnwpwg', '.ddggggggggwww.', '..dddddddddd...'], ['...............', '...gggdggg.....', '.gggdgdgggg.g.g', '.gggggggggggggg', 'ggggggggrbgkgkg', 'gggggggggcnwpwg', '.ddggggggggwww.', '..dddddddddd...']],
  };
  for (const k in cat) { const right = cat[k].map(r => animal(r, CAT)); cat[k] = { right, left: right.map(flip) }; }
  const boat = animal(['....ww....', '....www...', '....wwww..', '....o.....', 'BBBBBBBBBB', '.bbbbbbbb.', '..oooooo..'], I);
  // Les mêmes signes que dans le carnet : un bourgeon doré pour une grande histoire, une fleur pour un petit bonheur.
  const signs = { mem: animal(['.yyyyyyyyy.', 'yyyyyyyyyyy', 'yyyyyoyyyyy', 'yyyyoOoyyyy', 'yyyoOOOoyyy', 'yyyoOOooyyy', 'yyyyoooyyyy', 'yyyyyyyyyyy', '.yyyyyyyyy.', '....yyy....', '.....y.....'], { y: '#fff0a8', o: '#c06020', O: '#ffb030' }), joy: animal(['.wwwwwwwww.', 'wwwwwwwwwww', 'wwwwpwpwwww', 'wwwpPyPpwww', 'wwwwpwpwwww', 'wwwwwnwwwww', 'wwwwnnwwwww', 'wwwwwwwwwww', '.wwwwwwwww.', '....www....', '.....w.....'], { w: '#fffaf0', p: '#f07898', P: '#f8a8b8', y: '#f8c030', n: '#48a050' }) };
  // Un parapluie ouvert : la toile, ses baleines, le manche.
  function umbrella(col) {
    const [c, g] = mk(28, 26); g.fillStyle = '#8c5c3c'; g.fillRect(14, 8, 1, 16);
    for (let y = 0; y < 9; y++) { const w = Math.round(12 * Math.sqrt(1 - ((8 - y) / 9) ** 2)); for (let x = -w; x <= w; x++) { if (y === 8 && (x + 12) % 6 === 3) continue; const u = x / 12; g.fillStyle = shade(col, u < -0.45 ? 0.35 : u < 0.1 ? 0.12 : u < 0.55 ? -0.1 : -0.32); g.fillRect(14 + x, 2 + y, 1, 1); } }
    g.fillStyle = shade(col, -0.4); for (let y = 2; y < 8; y++) { g.fillRect(14 - Math.round(y * 0.75), 2 + y, 1, 1); g.fillRect(14 + Math.round(y * 0.75), 2 + y, 1, 1); } g.fillStyle = '#fff8e0'; g.fillRect(14, 1, 1, 1);
    return outline(c);
  }
  const umbrellas = {}, brolly = col => umbrellas[col] ||= umbrella(col);
  const emotes = {
    '!': B(['wwwwrrwwwww', 'wwwwrrwwwww', 'wwwwrrwwwww', 'wwwwwwwwwww', 'wwwwrrwwwww']), '?': B(['wwwwkkkwwww', 'wwwwwwkwwww', 'wwwwwkwwwww', 'wwwwwwwwwww', 'wwwwwkwwwww']),
    coeur: B(['wwrrwrrwwww', 'wwrrrrrwwww', 'wwrrrrrwwww', 'wwwrrrwwwww', 'wwwwrwwwwww']), larme: B(['wwwwwbwwwww', 'wwwwbbbwwww', 'wwwbBbbbwww', 'wwwbBbbbwww', 'wwwwbbbwwww']), note: B(['wwwwwkkkwww', 'wwwwwkwkwww', 'wwwwwkwwwww', 'wwwkkkwwwww', 'wwwkkkwwwww']), '...': bubble,
  };

  Object.assign(root.Art, { frogs, icons, bubble, emotes, signs, brolly, boat, cat, hen: { right: hen, left: hen.map(flip) }, duck: { right: [duck], left: [flip(duck)] } });
})(this);
