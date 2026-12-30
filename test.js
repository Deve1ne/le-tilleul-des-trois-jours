// node test.js [joueurs au hasard = 60] [première graine = 100] : chaque histoire peut se terminer, chaque lieu est accessible, et le jeu reste facile.
'use strict';
const assert = require('assert');
const S = require('./js/story.js'), World = require('./js/world.js');
require('./js/tales.js'); require('./js/mise.js');
const Rooms = require('./js/rooms.js');
// PART=jour1, jour2, jour3, murmures, maisons, acces, carte, pistes ou hasard : une seule des parties longues, pour les lancer en même temps. Sans PART, tout se joue.
const part = name => !process.env.PART || process.env.PART === name;

// Joue un dialogue. `pick(options)` renvoie l'indice choisi ; par défaut, la première option.
function play(s, steps, pick = () => 0) {
  const out = { lines: [] };
  (function run(list) {
    for (const st of list) {
      if (!st) continue;
      if (typeof st === 'function') { const r = st(s); if (Array.isArray(r)) run(r); else if (r) { if (r.fish) run(r.fish); if (r.suite) run(r.suite); if (r.act) assert(S.NAMES[r.act[0]] && ['!', '?', '...', 'coeur', 'larme', 'note', 'saut', 'tremble'].includes(r.act[1]), r.act.join()); Object.assign(out, r); } }
      else if (st.ask) { const n = pick(st.ask); assert(st.ask[n], 'choix absent'); run(st.ask[n][1]); }
      else { const text = Array.isArray(st) ? st[1] : st; assert.equal(typeof text, 'string'); assert(text && !/undefined|null|NaN/.test(text), text); out.lines.push(text); }
    }
  })(steps);
  return out;
}
const goto = (s, day, h) => { while (s.day < day || s.min < h * 60) assert.notEqual(S.tick(s, 5), 'fog'); assert.equal(s.day, day); };
const talk = (s, id, place, n = 0) => { assert.equal(S.where(s, id), place, `${id} jour ${s.day} ${s.min / 60}h`); return play(s, S.talk(s, id), () => n); };
const event = (s, npc) => { const e = S.EVENTS.find(e => e.npc === npc && e.cond(s)); assert(e, 'événement ' + npc); play(s, e.steps(s)); assert(!e.cond(s), 'rejoué : ' + npc); };
const spot = (s, kind) => { for (const p of S.SPOTS.filter(p => p.kind === kind)) { assert(p.cond(s), p.id); play(s, p.steps()); assert(!p.cond(s)); } };
const house = id => World.HOUSES.find(h => h.id === id);

// ---------- 1. Les grandes histoires
const fresh = () => { const c = S.newGame(); assert(c.loop === 0 && c.day === 3 && !S.has(c, 'grelot')); play(c, S.tree(c)); assert(S.has(c, 'grelot')); while (S.tick(c, 10) !== 'fog'); S.rewind(c); assert(c.loop === 1 && c.day === 1); return c; };
const s = fresh();
goto(s, 1, 11); talk(s, 'tibere', 'place_w');
goto(s, 1, 20); talk(s, 'odile', 'banc');
goto(s, 1, 21); talk(s, 'anselme', 'tombe'); assert(!s.cur.cloche);
goto(s, 2, 8); talk(s, 'ursule', 'lavoir_u'); talk(s, 'ursule', 'lavoir_u'); assert(S.knows(s, 'ursule', 'corde'));
goto(s, 2, 10); talk(s, 'colombe', 'atelier'); assert(S.has(s, 'page'));
while (S.tick(s, 10) !== 'fog');
S.rewind(s);
assert(S.knows(s, 'odile', 'berceuse') && s.day === 1 && s.loop === 2 && S.has(s, 'page'));

goto(s, 1, 7); talk(s, 'maelle', 'etal'); assert(S.has(s, 'pain'));
goto(s, 1, 8); talk(s, 'bastien', 'forge'); assert(S.has(s, 'corde') && !S.has(s, 'pain'));
goto(s, 1, 9); talk(s, 'gaspard', 'chantier'); talk(s, 'ursule', 'lavoir_u'); assert(S.knows(s, 'ursule', 'soeur'));
talk(s, 'sibylle', 'soins'); spot(s, 'herbe'); talk(s, 'sibylle', 'soins'); assert(S.knows(s, 'sibylle', 'mot'));
goto(s, 1, 11); talk(s, 'tibere', 'place_w'); assert(s.cur.accord);
goto(s, 1, 14); talk(s, 'mathis', 'potager'); assert(S.knows(s, 'mathis', 'faute'));
{ const bad = JSON.parse(JSON.stringify(s)); talk(bad, 'gaspard', 'chantier', 1); assert(bad.cur.trahi && S.where(bad, 'mathis') === 'gone'); play(bad, S.talk(bad, 'gaspard')); talk(bad, 'sibylle', 'soins'); assert(!S.leads(bad).some(l => l.id === 'vrai' || l.id === 'cle')); }
goto(s, 1, 15); talk(s, 'gaspard', 'chantier'); assert(S.has(s, 'cle'));
assert(!Rooms.closed(s, house('soins'))); play(s, Rooms.welcome(s, house('soins')) || []); play(s, Rooms.talk(s, 'helene')); assert(s.cur.parole && !S.has(s, 'cle'));
goto(s, 1, 17); talk(s, 'maelle', 'ponton'); assert(S.has(s, 'lettre')); event(s, 'mathis'); assert(s.keep.mem.maison);
goto(s, 1, 18); talk(s, 'bastien', 'forge', 1); assert(!s.cur.lu, 'mauvaise réponse : pas de lecture');
talk(s, 'bastien', 'forge'); assert(s.cur.lu && !S.has(s, 'lettre'));
goto(s, 1, 20); talk(s, 'gaspard', 'table_g', 1); talk(s, 'gaspard', 'table_g', 2); assert(!s.keep.joy.verre, 'les bons conseils ne suffisent pas'); talk(s, 'gaspard', 'table_g'); assert(s.keep.joy.verre); event(s, 'odile'); assert(S.has(s, 'sifflet') && s.keep.mem.chant);
goto(s, 1, 21); talk(s, 'anselme', 'tombe'); assert(s.cur.cloche && s.keep.mem.cloche);
goto(s, 2, 10); talk(s, 'philemon', 'perron'); assert(s.cur.aveu);
goto(s, 2, 17); event(s, 'mathis'); assert(s.keep.joy.bateau && s.keep.boat === 'La Lampe'); goto(s, 2, 20); talk(s, 'lison', 'clairiere'); assert(s.cur.suit);
event(s, 'rosalie'); assert(s.keep.mem.lucioles && s.cur.sauvee && !s.cur.suit);
goto(s, 2, 21); event(s, 'anselme'); assert(s.keep.mem.page);
assert(!play(s, S.tree(s)).finale, 'le Tilleul attend le 3e soir');
goto(s, 2, 21.5); goto(s, 3, 7); event(s, 'maelle'); { const c = JSON.parse(JSON.stringify(s)); goto(c, 3, 13); event(c, 'odile'); assert(c.keep.joy.soupe && c.cur.soupe); }
assert.equal(S.memCount(s), 6);
goto(s, 3, 18); assert(play(s, S.tree(s)).finale);

// ---------- 2. Les petits bonheurs
S.rewind(s);
assert(S.has(s, 'sifflet') && S.memCount(s) === 6 && !s.cur.cloche && !s.cur.parole);
goto(s, 1, 8); talk(s, 'lison', 'place_l'); talk(s, 'lison', 'cachette');
goto(s, 1, 9); talk(s, 'nestor', 'poulailler'); spot(s, 'poule'); talk(s, 'nestor', 'poulailler'); talk(s, 'maelle', 'etal'); assert(S.has(s, 'gateau'));
talk(s, 'philemon', 'perron', 1); talk(s, 'philemon', 'perron', 1); talk(s, 'rosalie', 'auberge'); talk(s, 'basile', 'place_b'); assert(S.has(s, 'bonnet'));
assert(!S.leads(s).some(l => l.id === 'balcon'), 'le bonnet passe avant');
goto(s, 1, 15); talk(s, 'mathis', 'potager'); talk(s, 'rosalie', 'auberge'); talk(s, 'rosalie', 'auberge'); assert(S.knows(s, 'rosalie', 'balcon')); talk(s, 'bastien', 'forge'); assert(S.has(s, 'clous')); talk(s, 'rosalie', 'auberge'); assert(s.keep.joy.clous && s.cur.balcon && !S.has(s, 'clous')); talk(s, 'yvon', 'rivage');
talk(s, 'colombe', 'lavoir', 1); talk(s, 'firmin', 'lavoir_f'); talk(s, 'colombe', 'lavoir'); event(s, 'colombe');
{ // le chat : caresser, trois noms, le registre
  const chat = () => play(s, S.SPOTS.find(p => p.kind === 'chat' && p.cond(s)).steps()), ask = (id, n) => { const o = S.talk(s, id).find(x => x.ask).ask, i = o.findIndex(([l]) => /chat/.test(l)); assert(i >= 0, id); return play(s, o[i][1]); };
  goto(s, 1, 19); chat(); assert(s.keep.chat); assert(S.leads(s).some(l => l.id === 'chat_yvon'));
  for (const id of ['yvon', 'ursule', 'anselme']) { ask(id); assert(S.knows(s, id, 'chat')); chat(); }
  assert(S.leads(s).some(l => l.id === 'chat_registre')); ask('philemon'); assert(s.keep.joy.chat && s.cur.inscrit); chat();
}
{ // les trois quêtes presque muettes : jamais dans le prologue, jamais hors de leur heure, et le carnet les annonce
  const spots = kind => S.SPOTS.filter(p => p.kind === kind), open = (c, kind) => spots(kind).filter(p => p.cond(c)).length, at = (day, h, loop = 1) => Object.assign(fresh(), { day, min: h * 60, loop });
  assert(!open(at(1, 10, 0), 'ricochet') && !open(at(1, 21, 0), 'grenouille') && !open(at(2, 21, 0), 'lampe'), 'pas dans le prologue');
  assert(open(at(1, 10), 'ricochet') && !open(at(1, 18), 'ricochet'), 'ricochets : de jour'); assert(open(at(3, 21), 'grenouille') && !open(at(1, 12), 'grenouille'), 'grenouilles : de nuit');
  assert.equal(open(at(2, 18), 'lampe'), 5); assert(!open(at(1, 21), 'lampe') && !open(at(3, 21), 'lampe') && !open(at(2, 14), 'lampe') && S.snuffed(at(2, 14), 0), 'réverbères : le 2e soir, après la pluie');
  for (const k of ['lampe', 'grenouille', 'ricochet']) { const l = S.LEADS.find(l => l.id === k); assert(l.joy === k && l.spot === k && l.what); for (const [d, from] of l.when) assert(open(at(d, from), k), 'le carnet annonce trop tôt : ' + k); }
  const c = at(2, 18.5); spots('lampe').forEach((p, i) => { assert(!c.keep.joy.lampe); const out = play(c, p.steps()); assert.equal(out.rang, i + 1); assert(!p.cond(c)); }); assert(c.keep.joy.lampe);
  play(s, spots('lampe')[0].steps()); s.keep.joy.lampe = 1; for (const k of ['grenouille', 'ricochet']) { const out = play(s, spots(k)[0].steps()); assert(out.jeu); assert(s.keep.joy[k]); }
}
{ // la tournée de Firmin : cinq portes, une encre, et le vent
  const lead = id => S.leads(s).some(l => l.id === id), post = () => S.SPOTS.filter(p => p.kind === 'lettre' && p.cond(s)); goto(s, 1, 19.5); S.rewind(s); assert(!post().length); goto(s, 1, 8); assert(lead('facteur'));
  play(s, S.talk(s, 'firmin'), o => Math.max(0, o.findIndex(([l]) => /Porter/.test(l)))); assert(s.cur.courrier && s.cur.items.courrier === 5 && post().length === 5 && lead('tournee') && !lead('facteur'));
  s.cur.envol = 3; assert.equal(post().length, 4, 'celle que le vent a prise ne se glisse pas'); s.cur.envol = 9; assert(play(s, S.talk(s, 'firmin')).lines.length && !s.keep.joy.facteur);
  post().forEach((p, i) => { const [x, y] = World.SPOTS[p.id]; assert(!World.blocked(x, y), p.id); play(s, p.steps()); assert.equal(s.cur.items.courrier || 0, 4 - i); }); assert(lead('rendre')); play(s, S.talk(s, 'firmin')); assert(s.keep.joy.facteur && S.knows(s, 'firmin', 'portes') && !lead('rendre'));
}
{ // Yvon entend, et Sibylle a un vrai rhume
  const by = (id, re) => play(s, S.talk(s, id), o => Math.max(0, o.findIndex(([l]) => re.test(l)))), lead = id => S.leads(s).some(l => l.id === id);
  goto(s, 2, 9); assert(lead('pleure')); talk(s, 'nestor', 'poulailler'); assert(S.knows(s, 'nestor', 'pleure') && lead('sourd') && !lead('pleure'));
  by('yvon', /rien entendu|tout bas/); assert(S.knows(s, 'yvon', 'sourd') && !s.cur.entendu, 'on peut se taire'); by('yvon', /tout bas|la réponse/); assert(s.cur.entendu && lead('repas'));
  goto(s, 2, 10); assert(lead('toux')); talk(s, 'sibylle', 'soins'); assert(s.cur.rhume && lead('soupe')); by('odile', /malade/); assert(S.has(s, 'bol') && s.cur.plein === 100 && lead('porter'));
  const words = [100, 50, 12].map(n => { const c = JSON.parse(JSON.stringify(s)); c.cur.plein = n; return play(c, S.talk(c, 'sibylle')).lines[0]; }); assert.equal(new Set(words.map(String)).size, 3, 'elle voit ce qui reste dans le bol'); talk(s, 'sibylle', 'soins'); assert(s.keep.joy.rhume && !S.has(s, 'bol') && !lead('porter'));
  goto(s, 2, 17.5); event(s, 'yvon'); assert(s.keep.joy.oreille && !lead('repas'));
  goto(s, 2, 20.5); s.cur.accord = s.cur.chante = 1; by('tibere', /la fin/); assert(S.knows(s, 'tibere', 'couvert')); delete s.cur.chante; delete s.cur.accord;
}
for (const j in S.JOYS) if (!['discours', 'soupe', 'garde', 'refrain', 'envers', 'guet', 'ronde', 'minuit'].includes(j)) assert(s.keep.joy[j], j);

// ---------- 3. Sans la cloche, Lison ne peut pas sortir du bois
S.rewind(s); goto(s, 2, 20); talk(s, 'lison', 'clairiere'); assert(!s.cur.suit);

// ---------- 4. Tout dialogue, à chaque heure, avec et sans progression, se joue sans erreur
const flags = ['accord', 'chante', 'cloche', 'sauvee', 'lu', 'adieu', 'corde_ok', 'doux', 'cache', 'trahi', 'parole', 'pardonne', 'aveu', 'verite', 'aime', 'mains', 'poules', 'herbes', 'verre', 'soupe', 'midi', 'lac', 'flotte', 'inscrit'], items = Object.keys(S.ITEMS).filter(i => i !== 'grelot');
const visited = new Set(), copy = JSON.stringify;
for (const base of [S.newGame(), s]) for (const f of [null, ...flags, ...items]) for (let day = 1; day <= 3; day++) if (part('jour' + day)) for (let h = 6; h < (day < 3 ? 30 : 24); h += 1) for (const id in S.NAMES) for (const n of [0, 1, 2]) {
  const c = JSON.parse(copy(base)); c.day = day; c.min = h * 60 + 30; c.cur = { items: {}, heard: {} };
  if (flags.includes(f)) c.cur[f] = 1; else if (f) c.cur.items[f] = 1;
  const p = S.where(c, id);
  if (p === 'home') { const h = house(S.lives(c, id)); if (h.id === 'tour') continue; if (Rooms.home(c, h.id).includes(id)) assert(play(c, Rooms.talk(c, id)).lines.length); else assert(h.id === 'auberge'); continue; }
  if (p === 'gone') continue;
  assert(S.PLACE_NAMES[p] && World.PLACES[p], p); visited.add(p);
  for (let k = 0; k < 3; k++) assert(play(c, S.talk(c, id), o => Math.min(n, o.length - 1)).lines.length);
  for (const who in c.keep.notes) for (const k of c.keep.notes[who]) assert(S.NOTES[who][k], who + '.' + k);
}
for (const full of [0, 1]) { const c = S.newGame(); c.end = true; if (full) { for (const k in S.MEMORIES) c.keep.mem[k] = 1; for (const k in S.JOYS) c.keep.joy[k] = 1; } for (const id in S.NAMES) { assert(play(c, S.talk(c, id)).lines.length, id); assert(World.PLACES['fin_' + id], id); } }

// Pluie : le deuxième jour seulement (bruine, averse, éclaircie au couchant), jamais dans le prologue ni à la fin.
{ const s = S.newGame(), at = (loop, day, h, end = false) => S.rain(Object.assign(s, { loop, day, min: h * 60, end })); assert(at(1, 2, 14.5) === 1 && at(1, 2, 9) > 0.2 && at(1, 2, 9) < 0.5 && !at(1, 2, 18.5) && !at(1, 1, 14.5) && !at(1, 3, 14.5) && !at(0, 2, 14.5) && !at(1, 2, 14.5, true)); }
// Cohérence : personne ne parle comme si une scène vécue n'avait pas eu lieu, ni ne se souvient d'une boucle effacée.
{ const at = (day, h, cur = {}, notes = {}) => { const s = S.newGame(); S.rewind(s); Object.assign(s, { day, min: h * 60 }); Object.assign(s.cur, cur); Object.assign(s.keep.notes, notes); return s; };
  const says = (s, id) => S.talk(s, id).flatMap(function flat(x) { return typeof x === 'string' ? [x] : Array.isArray(x) ? [x[1]] : x && x.ask ? x.ask.flatMap(([, then]) => then.flatMap(flat)) : []; }).join(' ');
  const met = { corde_ok: 1, accord: 1, chante: 1 };
  assert(!/20 h/.test(says(at(2, 10, met), 'tibere')) && !/20 h/.test(says(at(2, 9, met), 'odile'))); // le lendemain des retrouvailles
  assert(/^.*Demain/.test(says(at(1, 22, { aveu: 1, verite: 1, midi: 2 }), 'philemon')) && /À midi/.test(says(at(2, 9, { aveu: 1, verite: 1, midi: 2 }), 'philemon')) && /voirie/.test(says(at(2, 15, { aveu: 1, verite: 1, midi: 2 }), 'philemon')));
  for (const [day, n] of [[1, 'un jour'], [2, 'deux jours'], [3, 'trois jours']]) { const s = () => at(day, 10, { parole: 1, pardonne: 1, lac: 2 }); assert(says(s(), 'helene').includes(n)); assert(says(s(), 'gaspard').toLowerCase().includes(n.replace('un jour', 'fait un jour'))); }
  assert(!/promis à Mathis/.test(says(at(1, 22), 'helene')) && /promis à Mathis/.test(says(at(1, 22, { promis: 1 }), 'helene')));
  assert(!/rien dit/.test(says(at(1, 8, {}, { firmin: ['auteur'] }), 'firmin')) && /rien dit/.test(says(at(1, 8, { confie: 1 }, { firmin: ['auteur'] }), 'firmin')));
  assert(!/toute la nuit/.test(says(at(2, 21, { sauvee: 1 }), 'rosalie')) && /toute la nuit/.test(says(at(3, 10, { sauvee: 1 }), 'rosalie')));
  assert(/Trois passagers/.test(says(at(3, 7), 'basile')) && !/Trois passagers|place vide,/.test(says(at(3, 7, { parole: 1 }), 'basile')));
  for (const [id, day, h, cur] of [['rosalie', 2, 21, {}], ['gaspard', 2, 10, { trahi: 1 }], ['maelle', 3, 7, {}]]) { const s = at(day, h, { ...cur, cloche: 1, aime: 1 }); says(s, id); for (let i = 0; i < 3; i++) { const line = says(s, id); assert(!S.AGAIN[id].includes(line) && !S.GOSSIP.some(g => g[2] === line), id + ' : ' + line); } } // rien de banal dans les moments graves
  { const s = at(2, 21); says(s, 'rosalie'); assert(/^LISON/.test(says(s, 'rosalie'))); assert(/croûte/.test(says(s, 'rosalie'))); } // dans l'ordre écrit
  const s = at(2, 21, { sauvee: 1, late: { sauvee: 2 } }), rumour = () => { let all = ''; for (let i = 0; i < 4; i++) all += says(s, 'tibere'); return /lucioles, hier/.test(all); }; assert(!rumour()); s.day = 3; s.min = 600; assert(rumour()); } // une nouvelle du soir se raconte le lendemain
// Restes de rêve : chacun s'entend le premier jour d'une nouvelle boucle, que le carnet soit vide ou plein. Aucun dans une partie neuve.
for (const full of [false, true]) {
  const again = () => { const s = S.newGame(); S.rewind(s); S.rewind(s); for (const m in S.MEMORIES) s.keep.mem[m] = 1; for (const j in S.JOYS) s.keep.joy[j] = 1; if (full) for (const id in S.NOTES) s.keep.notes[id] = Object.keys(S.NOTES[id]); return s; };
  const fresh = S.newGame(); S.rewind(fresh);
  const dreams = S.GOSSIP.filter(g => g[1](again().cur, again())), heard = new Set(); assert.equal(dreams.length, 19); assert(!S.GOSSIP.some(g => g[1](fresh.cur, fresh)));
  for (let h = 6; h < 24; h += 0.5) for (const [id, , line] of dreams) { const s = again(); s.min = h * 60; if (!['home', 'gone'].includes(S.where(s, id)) && [1, 2, 3].some(() => S.talk(s, id).includes(line))) heard.add(line); }
  for (const [id, , line] of dreams) assert(heard.has(line), id + ' ne raconte jamais son rêve');
}
// Chaque murmure doit pouvoir s'entendre : un lieu, une heure et au plus deux drapeaux le permettent.
if (part('murmures')) { const flags = [...new Set([...require('fs').readFileSync(__dirname + '/js/tales.js', 'utf8').matchAll(/\bc(?:ur)?\.([a-z_]+)/g)].map(m => m[1]))].filter(f => !['items', 'heard', 'tip'].includes(f)), states = [], left = new Set(S.CHATTER);
  const mk = (on, all, end = false) => { const s = Object.assign(S.newGame(), { loop: 1, end }); for (const f of on) s.cur[f] = 1; if (all) { for (const m in S.MEMORIES) s.keep.mem[m] = 1; for (const j in S.JOYS) s.keep.joy[j] = 1; } states.push(s); };
  mk([]); mk([], true, true); for (const f of flags) { mk([f]); mk([f], true); for (const g of flags) if (g < f) mk([f, g]); }
  for (const s of states) for (s.day = 1; s.day < 4; s.day++) for (s.min = 360; s.min < (s.day < 3 ? 1800 : 1440); s.min += 30) for (const c of left) if (Object.entries(c[0]).every(([n, p]) => S.where(s, n) === p) && c[1](s.cur, s)) left.delete(c);
  assert(!left.size, 'murmures jamais entendus : ' + [...left].map(c => c[2][0][1]).join(' / ')); }
for (const id in S.MEMORIES) assert(S.VISIONS[id] && S.VISIONS[id].length === 2, 'tableau sans légende : ' + id);
for (const [who, , line] of S.GOSSIP) assert(S.NAMES[who] && line); for (const [who, , lines] of S.CHATTER) { for (const id in who) assert(World.PLACES[who[id]], id); for (const [id, w] of lines) assert(who[id] && w); }

if (process.env.TIME) console.log('récit', process.uptime().toFixed(1), 's');

{ // chaque caractère du texte a son dessin dans la police
  const art = require('fs').readFileSync(__dirname + '/js/art.js', 'utf8'), tales = require('fs').readFileSync(__dirname + '/js/tales.js', 'utf8');
  for (const ch of new Set(tales.replace(/^\s*\/\/.*$/gm, '').normalize('NFC'))) if (ch > '~') assert(ch.normalize('NFD').length > 1 || art.includes(`'${ch}':`) || "’…".includes(ch), 'police : ' + ch);
}

{ // la musique d'orchestre : chaque air est gravé d'après la partition actuelle ; le lecteur enchaîne à l'heure, change d'orchestre sans perdre sa place, et se passe d'un air manquant
  const fs = require('fs'), vm = require('vm'), { SONGS } = require('./js/music.js'), sha = f => require('crypto').createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12);
  for (const id of Object.keys(SONGS)) {
    const s = fs.readFileSync(`${__dirname}/musiques/${id}.js`, 'utf8'), [, mark, name, gain, mp3] = /partition (\w+)\r?\nDisques\.add\('([\w-]+)', ([\d.]+), '([\w+/=]+)'\);\r?\n$/.exec(s);
    assert.equal(mark, sha(`${__dirname}/midi/${id}.mid`), id + ' : relancer outils/orchestre.py'); assert.equal(name, id); assert(+gain > 0.3 && +gain < 1.5); const b = Buffer.from(mp3, 'base64'); assert(b[0] === 255 && b[1] >= 224 && b.length > 5e5, id + ' : MP3 illisible');
  }
  const played = [], notes = []; let tick, on = true; const lost = new Set(), param = () => ({ value: 0, setTargetAtTime() {} }), node = () => ({ gain: param(), connect: x => x, disconnect() {} });
  const ctx = { currentTime: 0, createGain: node, createDynamicsCompressor: node, createBufferSource: () => ({ connect() {}, start: (at, skip) => played.push([at, skip]) }) };
  const root = { Music: { SONGS }, makeSynth: () => ({ play: (inst, n, at) => notes.push(at) }), Disques: { START: 0.25, get on() { return on; }, get: (c, name) => lost.has(name) ? false : { gain: 1, buffer: name } }, setInterval: f => { tick = f; }, setTimeout() {} };
  root.window = { AudioContext: function () { return ctx; } }; vm.runInNewContext(fs.readFileSync(__dirname + '/js/audio.js', 'utf8').replace('})(this);', '})(root);'), { root, ...root });
  const run = s => { for (const end = ctx.currentTime + s; ctx.currentTime < end; ctx.currentTime += 0.12) tick(); }, long = id => SONGS[id].bars * SONGS[id].per * 30 / SONGS[id].bpm;
  root.Sound.unlock(); root.Sound.music('epilogue'); run(long('epilogue') * 3 + 5); assert.equal(played.length, 4); assert.equal(notes.length, 0);
  for (let i = 2; i < 4; i++) assert(Math.abs(played[i][0] - played[i - 1][0] - long('epilogue')) < 1e-6 && played[i][1] === 0, 'reprise décalée');
  run(20); on = false; const at = ctx.currentTime, zero = played[3][0] + 0.25; run(5); const first = notes[0] - zero, step = 30 / SONGS.epilogue.bpm; assert(notes.length && first > at - zero - 0.5 && first < at - zero + 1.5, 'la bascule perd sa place'); assert(Math.abs((first - 0.15) / step - Math.round((first - 0.15) / step)) < 1e-6);
  on = true; played.length = 0; run(1); assert.equal(played.length, 1); assert(Math.abs(played[0][1] - (played[0][0] - zero + 0.25)) < 0.5, 'le retour perd sa place');
  notes.length = 0; lost.add('nuit'); root.Sound.music('nuit'); run(2); assert(notes.length > 3, 'air manquant : silence');
}

{ // la musique : chaque fichier MIDI est à jour, bien formé, et tient dans ses mesures
  const { SONGS, toMidi, LULLABY, MISSING } = require('./js/music.js'), fs = require('fs'); assert.equal(MISSING, 3); assert.equal(LULLABY[LULLABY.length - 1][2], 67, 'la berceuse finit sur sol');
  for (const [id, song] of Object.entries(SONGS)) {
    const b = Buffer.from(toMidi(song)); assert(b.equals(fs.readFileSync(`${__dirname}/midi/${id}.mid`)), id + '.mid : relancer node midi.js');
    assert.equal(b.toString('latin1', 0, 4), 'MThd'); const total = song.bars * song.per * 240; let at = 14, tracks = 0, notes = 0;
    while (at < b.length) {
      assert.equal(b.toString('latin1', at, at + 4), 'MTrk'); const end = at + 8 + b.readUInt32BE(at + 4); let p = at + 8, t = 0; const on = new Map();
      const vlq = () => { let v = 0, c; do { c = b[p++]; v = v << 7 | c & 127; } while (c & 128); return v; };
      while (p < end) { t += vlq(); const s = b[p++]; if (s === 255) { p++; const n = vlq(); p += n; } else { const k = s >> 4, x = b[p++], y = k === 12 ? 0 : b[p++]; assert(x < 128 && y < 128); if (k === 9) { assert(!on.get(x), id + ' : note rejouée sans être relâchée'); on.set(x, (on.get(x) || 0) + 1); notes++; } else if (k === 8) { assert(on.get(x) > 0, id); on.set(x, on.get(x) - 1); } } }
      assert.equal(p, end, id); assert.equal(t, total, id); assert([...on.values()].every(n => !n), id + ' : note jamais relâchée'); at = end; tracks++;
    }
    assert.equal(tracks, song.tracks.length + 1); assert.equal(notes, song.tracks.reduce((n, x) => n + x.notes.length, 0)); assert.equal(b.readUInt16BE(10), tracks);
  }
}

// ---------- 5. Carte : tout est accessible depuis le Tilleul
assert(!World.blocked(...World.PLACES.depart), 'départ bloqué');
for (const d of World.DECKS.slice(1)) for (let x = d.x - 14; x <= d.x + d.w + 14; x += 2) assert(!World.blocked(x, d.y + d.h / 2), 'pont bouché'); // le ruisseau se passe aux deux ponts
assert([130, 200, 320, 400, 500].every(y => { for (let x = 235; x < 325; x++) if (World.brookDist(x, y) < 0 && World.blocked(x, y)) return true; }), 'on marche sur le ruisseau');
if (part('acces')) for (const [name, pos] of [...Object.entries(World.PLACES), ...Object.entries(World.SPOTS), ...World.HOUSES.map(h => ['porte ' + h.id, [h.x, h.y + 8]])]) {
  const r = World.route(World.PLACES.depart, pos); assert(r, 'inaccessible : ' + name); assert(!World.blocked(...pos), 'bloqué : ' + name);
  const [x, y] = r.length > 1 ? r[r.length - 2] : r[0]; assert(Math.hypot(x - pos[0], y - pos[1]) < 16, 'trop loin : ' + name);
}

// Le même contrôle avec la vraie carrure du joueur, carriole comprise : tout se touche à pied.
if (part('carte')) for (const cart of [null, ...World.CARTS]) {
  const C = 4, GW = World.W / C | 0, seen = new Set(), free = (x, y) => !World.blocked(x, y) && !World.inCart(cart, x, y), queue = [World.PLACES.depart.map(v => Math.round(v / C))]; seen.add(queue[0][1] * GW + queue[0][0]);
  for (let q = 0; q < queue.length; q++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = queue[q][0] + dx, j = queue[q][1] + dy, k = j * GW + i; if (!seen.has(k) && free(i * C, j * C)) { seen.add(k); queue.push([i, j]); } }
  for (const [name, [x, y]] of [...Object.entries(World.PLACES), ...Object.entries(World.SPOTS), ...World.HOUSES.map(h => ['porte ' + h.id, [h.x, h.y + 8]])]) assert(queue.some(([i, j]) => Math.hypot(i * C - x, j * C - y) < 7), 'le joueur ne peut pas y poser le pied : ' + name + ' (carriole ' + cart + ')');
  for (const p of World.route([420, 122], [660, 122], World.CARTS[1])) assert(!World.inCart(World.CARTS[1], ...p), 'on traverse la carriole');
}

// La septième histoire se finit, que la cloche ait sonné ou non, qu'Odile sache ou non, l'une ou l'autre nuit ; sans la promesse d'Anselme, rien n'arrive.
for (const cur of [{}, { cloche: 1 }, { aveu: 1, verite: 1 }, { cloche: 1, aveu: 1, verite: 1 }]) for (const night of [1, 2]) {
  const c = fresh(), want = (id, place, re) => { assert.equal(S.where(c, id), place); const out = play(c, S.talk(c, id), o => Math.max(0, o.findIndex(([l]) => re.test(l)))); return out; }, sets = () => Object.assign(c.cur, cur), tower = cur.cloche ? 'tour' : 'tombe';
  c.keep.joy.lunettes = 1; sets(); goto(c, 1, 22); want('anselme', tower, /pierres|Qui/); assert(S.knows(c, 'anselme', 'anis'));
  goto(c, 1, 25.5); want('basile', 'tombe_b', /connaissiez/); assert(S.knows(c, 'basile', 'anis')); assert(!S.EVENTS.some(e => e.with === 'basile' && e.cond(c)));
  goto(c, 2, 9); want('ursule', 'lavoir_u', /Vasseur|arbre/); assert(S.knows(c, 'ursule', 'petit'));
  goto(c, 2, 10); want('basile', 'place_b', /Vasseur|quoi/); assert(S.knows(c, 'basile', 'nom'));
  if (night === 1) { while (S.tick(c, 10) !== 'fog'); S.rewind(c); sets(); }
  goto(c, night, 21); want('anselme', tower, /minuit|osait/); assert.equal(c.cur.reste, night); assert.equal(S.where(c, 'anselme'), 'tombe');
  goto(c, night, 24.5); assert.equal(S.where(c, 'anselme'), 'tombe'); play(c, S.talk(c, 'anselme'));
  goto(c, night, 25.2); assert(S.shown(c).some(l => l.id === 'anis_deux' && l.next.now)); event(c, 'anselme'); assert(c.keep.mem.anis && c.cur.trouve); for (const id of ['anselme', 'basile']) play(c, S.talk(c, id));
  goto(c, night, 28.5); assert(!World.PLACES[S.where(c, 'basile')] && !World.PLACES[S.where(c, 'anselme')]);
  goto(c, night + 1, 10); if (night < 2) want('basile', 'place_b', /./); goto(c, night + 1, 21); want('anselme', tower, /./);
}

// La huitième : à deux heures du matin, qu'Yvon passe encore pour sourd ou non, l'une ou l'autre nuit. Sans la question, rien n'arrive.
for (const open of [0, 1]) for (const night of [1, 2]) {
  const c = fresh(), want = (id, place, re) => { assert.equal(S.where(c, id), place); return play(c, S.talk(c, id), o => Math.max(0, o.findIndex(([l]) => re.test(l)))); }, heard = () => { if (open) { c.cur.ecoute = 1; c.cur.late = { ecoute: c.day - 1 }; } };
  c.keep.joy.lunettes = 1; c.keep.notes.anselme = ['tombe']; goto(c, 1, 9); want('ursule', 'lavoir_u', /laitière/); assert(S.knows(c, 'ursule', 'jeanne'));
  want('colombe', 'atelier', /grand-mère/); assert(S.knows(c, 'colombe', 'lait')); goto(c, 1, 26.5); heard(); want('ursule', 'rive_u', /./); assert(S.knows(c, 'ursule', 'message')); assert(!S.EVENTS.some(e => e.npc === 'ursule' && e.cond(c))); play(c, S.talk(c, 'yvon')); play(c, S.talk(c, 'ursule'));
  if (night === 1) { while (S.tick(c, 10) !== 'fog'); S.rewind(c); } else goto(c, 2, 7); goto(c, night, 10); heard();
  want('yvon', 'rivage', /Ursule vous parle|Demandez/); assert(c.cur.question && S.knows(c, 'yvon', 'pourquoi')); goto(c, night, 25); assert.equal(S.where(c, 'ursule'), 'home');
  goto(c, night, 26.2); assert(S.shown(c).some(l => l.id === 'lait_deux' && l.next.now)); event(c, 'ursule'); assert(c.keep.mem.lait); for (const id of ['ursule', 'yvon']) play(c, S.talk(c, id)); goto(c, night + 1, 10); for (const id of ['ursule', 'yvon', 'colombe', 'nestor']) play(c, S.talk(c, id));
}
{ // Le lendemain, Yvon ne refait plus le sourd devant qui l'a entendu avouer, et une nuit manquée se raconte et se rattrape.
  const c = fresh(), says = id => play(c, S.talk(c, id), o => Math.max(0, o.findIndex(([l]) => /tout bas|la réponse/.test(l)))).lines.join(' '); c.cur.question = 1; goto(c, 2, 10); assert(/rien demandé/.test(says('yvon')));
  c.cur.lait = 1; c.keep.notes.nestor = ['pleure']; assert(/deuxième caisse/.test(says('yvon')) && c.cur.entendu, 'le repas de Nestor reste possible');
  const d = fresh(); d.cur.garde = 1; d.cur.parole = 1; d.keep.notes.sibylle = ['veille']; goto(d, 2, 10); play(d, S.talk(d, 'helene'), o => 0); assert.equal(d.cur.garde, 2); goto(d, 2, 25.2); event(d, 'helene'); assert(d.keep.joy.garde);
}
// La neuvième tient sur les trois jours, à heures fixes. Une étape manquée, et la nuit reste vide.
for (const miss of ['', 'nuit', 'matin', 'courrier', 'tard']) {
  const c = fresh(), want = (id, place, re) => { assert.equal(S.where(c, id), place); return play(c, S.talk(c, id), o => { const n = o.findIndex(([l]) => re.test(l)); return Math.max(0, n); }); }, next = id => assert(S.shown(c).some(l => l.id === id && l.next && l.next.now), id);
  c.keep.joy.oreille = c.keep.joy.poisson = 1; c.keep.notes.nestor = ['pleure']; c.keep.notes.yvon = ['sourd'];
  goto(c, 1, 7.2); next('semaine_facteur'); want('firmin', 'porte_f', /elle écrit/); assert(S.knows(c, 'firmin', 'enveloppes')); goto(c, 1, 8.5); next('semaine_relais'); want('basile', 'place_b', /Relais/); assert(S.knows(c, 'basile', 'lingere'));
  next('semaine_yvon'); want('yvon', 'rivage', /Agathe|froid/); assert(c.cur.items.mot); if (miss === 'tard') { goto(c, 1, 18.5); play(c, S.talk(c, 'firmin'), o => Math.max(0, o.findIndex(([l]) => /Un mot/.test(l)))); assert(!c.cur.pli && c.cur.items.mot, 'trop tard : le mot reste'); continue; } if (miss === 'courrier') c.cur.courrier = 1;
  next('semaine_pli'); want('firmin', 'porte_f', /Un mot/); assert(c.cur.pli && !c.cur.items.mot);
  next('semaine_jeun'); want('nestor', 'poulailler', /pigeon/); assert(c.cur.jeun && S.knows(c, 'nestor', 'siffle')); goto(c, 2, 7.2); next('semaine_envol'); want('firmin', 'porte_f', /Retour/); assert(c.cur.envol_nord);
  for (const id of ['yvon', 'nestor', 'basile', 'firmin']) if (World.PLACES[S.where(c, id)]) play(c, S.talk(c, id)); goto(c, 2, 24.5); assert.equal(S.where(c, 'agathe'), 'gone'); goto(c, 2, 25.2); next('semaine_nuit');
  if (miss !== 'nuit') { want('agathe', 'porte_a', /./); assert(c.cur.venue); play(c, S.talk(c, 'agathe')); }
  goto(c, 3, 7.2); assert.equal(S.where(c, 'agathe'), miss === 'nuit' ? 'gone' : 'poulailler_a'); if (miss === 'nuit') { assert.equal(S.where(c, 'yvon'), 'rivage'); assert(!S.EVENTS.some(e => e.npc === 'nestor' && e.cond(c))); continue; }
  next('semaine_matin'); play(c, S.talk(c, 'yvon')); play(c, S.talk(c, 'agathe')); if (miss) { goto(c, 3, 9.1); assert.equal(S.where(c, 'agathe'), 'gone'); assert(!S.EVENTS.some(e => e.npc === 'nestor' && e.cond(c))); continue; }
  event(c, 'nestor'); assert(c.keep.mem.semaine); for (const h of [8, 10, 15.6, 18]) { goto(c, 3, h); for (const id of ['agathe', 'yvon', 'nestor', 'firmin', 'ursule', 'odile']) if (World.PLACES[S.where(c, id)]) for (let k = 0; k < 3; k++) assert(play(c, S.talk(c, id)).lines.length); }
  const f = S.fates(c); assert.equal(f.length, S.fatePlaces(c).length); assert(S.complete(c, 'agathe'));
}
// La dixième : Sibylle ne monte à la tour qu'après Philémon, et jamais une nuit où Basile est attendu ou sa porte gardée.
for (const day of [1, 2, 3]) for (const block of ['', 'reste', 'garde', 'trahi']) {
  const c = fresh(), want = (id, place, re) => { assert.equal(S.where(c, id), place); return play(c, S.talk(c, id), o => Math.max(0, o.findIndex(([l]) => re.test(l)))); }, next = id => assert(S.shown(c).some(l => l.id === id && l.next && l.next.now), 'piste ' + id);
  c.keep.items.page = 1; c.keep.notes.sibylle = ['mot']; c.keep.joy.rhume = 1; goto(c, 1, 9); next('reve_pavot'); want('sibylle', 'soins', /pavot/); assert(S.knows(c, 'sibylle', 'pavot'));
  goto(c, 1, 14.5); next('reve_fleurs'); want('mathis', 'potager', /pousse, ici/); next('reve_six'); want('sibylle', 'soins', /fleurs du fond/); assert(S.knows(c, 'sibylle', 'six'));
  goto(c, 1, 21); next('reve_anselme'); want('anselme', 'tombe', /avez rêvé/); assert(S.knows(c, 'anselme', 'reve')); while (S.tick(c, 10) !== 'fog'); S.rewind(c);
  goto(c, day, 9); next('reve_dire'); assert(/Quelle nuit/.test(want('sibylle', 'soins', /a rêvé, cette/).lines.join(' ')) && c.cur.flacon); goto(c, day, 22.2); assert.equal(S.where(c, 'sibylle'), 'home', 'pas avant Philémon');
  c.cur.aveu = 1; event(c, 'anselme'); if (block) c.cur[block] = block === 'trahi' ? 1 : day; const up = S.where(c, 'sibylle') === 'tour_s'; assert.equal(up, !block, block); if (block) continue;
  next('reve_nuit'); event(c, 'sibylle'); assert(c.keep.mem.reve && c.cur.reve); for (const h of day < 3 ? [22.5, 26, 29.5] : [22.5, 23.5]) { goto(c, day, h); for (const [id, place] of [['sibylle', 'tour_s'], ['anselme', 'tour'], ['philemon', 'tour_p']]) for (let k = 0; k < 3; k++) want(id, place, /./); }
  if (day < 3) { goto(c, day + 1, 9); for (const id of ['sibylle', 'anselme', 'philemon', 'ursule', 'mathis']) if (World.PLACES[S.where(c, id)]) for (let k = 0; k < 3; k++) play(c, S.talk(c, id)); assert(/six heures/.test(JSON.stringify(S.TALK.anselme(c, 'tour')))); goto(c, day + 1, 22.5); assert.equal(S.where(c, 'sibylle'), 'home'); }
  assert.equal(S.fates(c).length, S.fatePlaces(c).length);
}
// La nuit de garde : que Gaspard ait parlé ou non, que Colombe sache ou non. Si l'on a trahi Hélène, plus personne ne garde.
for (const cur of [{}, { parole: 1 }, { parole: 1, pardonne: 1, lac: 2, aime: 1 }]) {
  const c = fresh(), want = (id, re) => play(c, S.talk(c, id), o => Math.max(0, o.findIndex(([l]) => re.test(l)))); c.keep.joy.rhume = 1; c.keep.notes.sibylle = ['mot', 'assiettes']; Object.assign(c.cur, cur);
  goto(c, 1, 10); want('sibylle', /dormez/); assert(S.knows(c, 'sibylle', 'veille')); if (cur.parole) want('helene', /ne dort|ouvriez/); else { goto(c, 1, 21.5); assert.equal(S.where(c, 'helene'), 'jardin'); want('helene', /ne dort|ouvriez/); } assert.equal(c.cur.garde, 1);
  { const bad = JSON.parse(JSON.stringify(c)); bad.cur.trahi = 1; bad.min = 25.5 * 60; assert(S.where(bad, 'helene') === 'gone' && S.where(bad, 'firmin') === 'home'); }
  goto(c, 1, 24.5); assert.equal(S.where(c, 'helene'), 'seuil_h'); want('helene', /./); goto(c, 1, 25.2); event(c, 'helene'); assert(c.keep.joy.garde); for (const id of ['helene', 'firmin']) want(id, /./); goto(c, 2, 9); assert.notEqual(S.where(c, 'helene'), 'seuil_h'); want('sibylle', /./);
}

{ // Trois histoires de nuit : le pas de 4 h et demie, la ronde de Philémon, et ce qu'on en raconte à Lison sans dire qui.
  const c = S.newGame(); S.rewind(c); S.rewind(c); c.keep.joy.lunettes = 1; const go = (d, h) => { c.day = d; c.min = h * 60; }, pick = (id, re) => { const r = play(c, S.talk(c, id), o => Math.max(0, o.findIndex(([l]) => re.test(l)))); return r; };
  go(1, 24.5); assert.equal(S.where(c, 'lison'), 'marche'); pick('lison', /./); pick('philemon', /./); assert(S.knows(c, 'lison', 'minuit') && S.knows(c, 'philemon', 'ronde') && !c.keep.joy.ronde);
  go(1, 27.5); pick('maelle', /./); assert.equal(S.where(c, 'bastien'), 'home'); go(1, 29); assert.equal(S.where(c, 'maelle'), 'home'); pick('bastien', /vent/); assert(S.knows(c, 'bastien', 'guet'));
  go(2, 9); c.keep.notes.maelle = []; pick('lison', /du monde/); assert(!c.cur.dessin, 'deux ne suffisent pas'); delete c.cur.cache; c.keep.notes.maelle = ['pas']; pick('lison', /du monde|Quelqu/); assert(c.cur.dessin); pick('rosalie', /./); assert(c.keep.joy.minuit);
  c.cur.rebord = 1; pick('maelle', /4 h/); assert.equal(c.cur.rebord, 2, 'une miche oubliée se refait'); pick('firmin', /Philémon/); assert(!c.cur.present, 'Ursule d\'abord'); pick('ursule', /Philémon|répondait/); pick('firmin', /Philémon/); assert(c.cur.fenetre && c.cur.present);
  const told = JSON.parse(JSON.stringify(c)); told.cur.aveu = 1; told.min = 24.5 * 60; assert.notEqual(S.where(told, 'philemon'), 'ronde', 'qui avoue ne marche plus'); told.cur.lu = 1; told.min = 29 * 60; assert.notEqual(S.where(told, 'bastien'), 'guet');
  go(2, 24.5); pick('philemon', /./); assert(c.keep.joy.ronde); assert.equal(S.where(c, 'philemon'), 'home'); go(2, 29); pick('bastien', /sais pas/); assert(!c.keep.joy.guet); pick('bastien', /celui qui passe/); assert(c.keep.joy.guet);
}
{ // Une chanson à trois, et des mots côté envers. Rien n'avance si l'on oublie quelqu'un.
  const c = fresh(), want = (id, re) => play(c, S.talk(c, id), o => Math.max(0, o.findIndex(([l]) => re.test(l)))); S.rewind(c); goto(c, 1, 10.5); want('tibere', /./); want('tibere', /On ne chante pas/); assert(S.knows(c, 'tibere', 'chantent'));
  want('bastien', /./); want('rosalie', /./); goto(c, 1, 12.5); const short = JSON.parse(JSON.stringify(c)); want('lison', /./); assert(S.knows(c, 'lison', 'cailloux'));
  goto(short, 1, 19.2); play(short, S.talk(short, 'tibere'), o => Math.max(0, o.findIndex(([l]) => /Je sais/.test(l)))); assert(!short.keep.joy.refrain); const late = JSON.parse(JSON.stringify(c)); goto(c, 1, 19.2); want('tibere', /Je sais/); assert(c.keep.joy.refrain);
  goto(late, 2, 19.3); play(late, S.talk(late, 'tibere'), o => Math.max(0, o.findIndex(([l]) => /Je sais/.test(l)))); assert(late.keep.joy.refrain, 'le deuxième soir, sans Lison');
  goto(c, 2, 9); want('colombe', /./); want('colombe', /tu brodes/); for (const id of ['maelle', 'philemon']) want(id, /./); want('colombe', /tablier/); assert(!c.keep.joy.envers); want('nestor', /./); want('colombe', /tablier/); assert(c.keep.joy.envers);
}
// Le ruban du carnet : il faut toutes les histoires de l'habitant, pas une de moins.
for (const id in S.NAMES) { const c = fresh(); assert(S.ARCS[id].length > (id === 'agathe' ? 0 : 1), id); for (const k of S.ARCS[id]) { assert(S.MEMORIES[k] || S.JOYS[k], k); assert(!S.complete(c, id), id); c.keep[S.MEMORIES[k] ? 'mem' : 'joy'][k] = 1; } assert(S.complete(c, id)); }

// ---------- La nuit : les deux premières se jouent jusqu'à 6 h, la troisième finit à minuit
for (const day of [1, 2, 3]) {
  const c = fresh(); c.day = day; c.min = 1430; const r = S.tick(c, 40);
  if (day === 3) { assert(r === 'fog' && c.min === 1440); continue; }
  assert(r === null && c.day === day && c.min === 1470); const up = Object.keys(S.NAMES).filter(id => World.PLACES[S.where(c, id)]);
  assert.deepEqual(up.sort(), day === 1 ? ['lison', 'philemon'] : ['lison', 'philemon', 'rosalie'], 'dehors après minuit, nuit ' + day);
  for (const l of S.shown(c)) if (l.next && l.next.now && l.who && !l.house) assert(up.includes(l.who), l.id);
  S.tick(c, 60); assert.equal(S.where(c, 'basile'), 'tombe_b');
  assert.equal(S.tick(c, 1799 - c.min), null); assert.equal(S.tick(c, 1), 'dawn'); assert(c.day === day + 1 && c.min === S.DAWN);
}

// ---------- Les maisons : tout ce qu'on peut y lire se lit, chacun a sa place et son lit, et rien ne manque à l'heure où l'on entre
if (part('maisons')) {
  const FLAGS = ['adieu', 'lu', 'doux', 'chante', 'soupe', 'sauvee', 'parole', 'trahi', 'pardonne', 'aveu', 'verite', 'aime', 'peche', 'cloche'], states = [];
  for (const flags of [[], ...FLAGS.map(f => [f]), ['parole', 'pardonne'], ['aveu', 'verite'], ['aveu', 'verite', 'soupe'], ['lu', 'adieu']]) for (const day of [1, 2, 3]) for (const h of [6.2, 7.5, 10, 16.5, 19.2, 20.6, 21.7, 23.5, ...(day < 3 ? [26] : [])]) {
    const c = fresh(); c.day = day; c.min = h * 60; for (const f of flags) c.cur[f] = 1; if (flags.includes('sauvee')) c.keep.joy.bonnet = 1; states.push(c);
  }
  let read = 0, met = new Set();
  for (const h of World.HOUSES) {
    const r = Rooms.ROOMS[h.id]; if (!r) { assert.equal(h.id, 'tour'); assert(play(states[0], Rooms.closed(states[0], h)).lines.length); continue; }
    const start = [r.door, r.h - 10], free = [], seen = new Set(), queue = [start]; assert(!Rooms.blocked(h.id, ...start), 'entrée bouchée : ' + h.id);
    while (queue.length) { const [x, y] = queue.pop(), k = x + ',' + y; if (seen.has(k) || Rooms.blocked(h.id, x, y) || y > r.h) continue; seen.add(k); free.push([x, y]); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) queue.push([x + a, y + b]); }
    for (const c of states) {
      const here = Rooms.home(c, h.id), spots = here.map(id => { const b = Rooms.asleep(c, id) && Rooms.lying(h.id, id); assert(b || r.who[id], id + ' sans place : ' + h.id); return b ? [b.x, b.y - 12, 40] : [...r.who[id], 32]; });
      for (const id of here) { const p = r.who[id]; met.add(id); assert(free.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 10), id + ' hors d\'atteinte : ' + h.id); assert(Rooms.route(h.id, start, p), id + ' ne peut pas rentrer'); assert(play(JSON.parse(JSON.stringify(c)), Rooms.talk(c, id)).lines.length); }
      const alone = free.filter(([x, y]) => spots.every(([a, b, , reach]) => Math.hypot(x - a, y - b) > (typeof reach === 'number' ? reach : 32))), seenThings = new Set(alone.map(([x, y]) => Rooms.near(c, h.id, x, y)));
      for (const t of r.things) if (t.say && (!t.on || t.on(c))) { assert(here.some(id => Rooms.asleep(c, id) && Rooms.lying(h.id, id).x === t.x) /* on ne fouille pas sous un dormeur */ || seenThings.has(t), `illisible : ${h.id}, ${t.k} ${t.x}, jour ${c.day} ${c.min / 60} h`); const { lines } = play(c, t.say(c)); assert(lines.length); read++; }
    }
  }
  const homes = Object.keys(S.NAMES).filter(id => S.where(states[0], id) === 'home' || states.some(c => S.where(c, id) === 'home')); for (const id of homes) assert(met.has(id) || id === 'basile' || id === 'anselme' /* la tour est fermée */, id + ' jamais croisé chez soi');
  const c = fresh(); c.min = 10 * 60; assert(Rooms.closed(c, house('soins')), 'le secret de Sibylle'); c.keep.notes.sibylle = ['mot']; assert(!Rooms.closed(c, house('soins')) && Rooms.welcome(c, house('soins')).length > 1);
  console.log('Maisons :', Object.keys(Rooms.ROOMS).length, 'pièces,', Object.values(Rooms.ROOMS).reduce((n, r) => n + r.things.filter(t => t.say).length, 0), 'choses à regarder,', met.size, 'habitants croisés chez eux.');
}

// ---------- 6. Équilibre : des joueurs simulés, avec temps de marche et de lecture
const SECONDS_PER_HOUR = 18, SPEED = 96, READ = 22; // caractères lus par seconde
const paths = {};
function walkTime(a, b) { const k = a + '|' + b; if (paths[k] === undefined) { const r = World.route(a, b); let d = 0; for (let i = 1; i < r.length; i++) d += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); paths[k] = d / SPEED; } return paths[k]; }
function rng(seed) { return () => World.hash(seed, ++rng.n); } rng.n = 0;

function simulate({ seed = 1, follow, all, goal, maxLoops = 40 }) {
  const c = fresh(), rnd = rng(seed), stats = { seconds: 240, lost: 0 }; let pos = World.PLACES.depart, done = false;
  const pass = minutes => { const r = S.tick(c, minutes); if (r === 'fog') { S.rewind(c); pos = World.PLACES.depart; stats.seconds += 12; } return r; };
  const read = out => { stats.seconds += out.lines.join('').length / READ + out.lines.length * 0.3; if (out.finale) done = true; if (out.jeu) stats.seconds += 30; return out; };
  let lead = '', tries = 0; const tried = {}; // après un échec, il essaie une autre réponse
  const pick = follow ? o => { const good = o.findIndex(([l]) => lead === 'discours' ? /discours|bonsoir/.test(l) : lead.startsWith('chat') ? /chat/.test(l) : /clé|montrer|page arrachée|registre|dormait|sœur|Mathis|mains de Firmin|tout bas|malade|la réponse|Porter ses|même encre|pierres|Vasseur|[Aa]près minuit|osait|laitière|Vous la connaissiez|grand-mère|Ursule vous parle|Demandez-lui cette|dormez, vous|On ne chante pas|Je sais ce qu'ils|tu brodes|ton tablier à toi|ne dort jamais|vous qui ouvriez|pavot|fleurs du fond|a rêvé, cette|pousse, ici|avez rêvé/.test(l)); return lead === 'verre' && tries > 1 ? (good + tries - 1) % o.length : Math.max(0, good); } : o => Math.floor(rnd() * o.length);
  const go = to => { const t = walkTime(pos, to); stats.seconds += t; pos = to; return pass(t * 60 / SECONDS_PER_HOUR); };
  const scenes = () => { for (const e of S.EVENTS) if (e.cond(c)) { const p = World.PLACES[S.where(c, e.npc)]; if (p && Math.hypot(p[0] - pos[0], p[1] - pos[1]) < 62) read(play(c, e.steps(c), pick)); } };
  const meet = id => { const p = S.where(c, id); if (!World.PLACES[p]) return false; if (go(World.PLACES[p])) return false; if (S.where(c, id) !== p) return false; scenes(); read(play(c, S.talk(c, id), pick)); scenes(); return true; };
  // Entrer chez quelqu'un : lire une ou deux choses, parler à qui est là.
  const visit = (h, who) => {
    const no = Rooms.closed(c, h); if (no) return read(play(c, no, pick));
    read(play(c, Rooms.welcome(c, h) || [], pick)); stats.seconds += 4; pass(4 * 60 / SECONDS_PER_HOUR);
    const r = Rooms.ROOMS[h.id], here = Rooms.home(c, h.id); if (!who) for (const t of r.things.filter(t => t.say && (!t.on || t.on(c)))) if (rnd() < 0.3) read(play(c, t.say(c)));
    for (const id of here) if (!who || who === id) read(play(c, Rooms.talk(c, id), pick));
  };
  const hesitate = () => { const t = (follow ? 5 : 6 + rnd() * 12); stats.seconds += t; pass(t * 60 / SECONDS_PER_HOUR); }; // regarder autour de soi, se tromper de chemin
  const live = minutes => { stats.seconds += minutes * SECONDS_PER_HOUR / 60; pass(minutes); }; // sans rien à faire, on se promène
  const nap = () => { stats.seconds += 1.5; pass(([12, 20].find(h => h * 60 > c.min) || (c.day < 3 ? 30 : 24)) * 60 - c.min); }; // le grelot : midi, 20 h, le matin
  const until = target => { const stop = [20, 12].find(h => h * 60 > c.min && h * 60 <= target); if (stop) { stats.seconds += 1.5; pass(stop * 60 - c.min); } else live(Math.min(60, target - c.min)); };
  const failed = {};
  while (!done && !goal(c) && c.loop <= maxLoops) {
    hesitate();
    for (const l of S.shown(c)) if (l.next && l.next.now && l.who && !l.house) assert(World.PLACES[S.where(c, l.who)], `le carnet envoie vers un absent : ${l.id}, jour ${c.day}, ${(c.min / 60).toFixed(1)} h`);
    if (follow) {
      const open = S.shown(c).filter(l => !(l.tree && all)), key = l => `${c.loop}.${c.day}.${Math.floor(c.min / 120)}.${l.id}`, now = open.filter(l => l.next && l.next.now && !(failed[key(l)] > 1));
      const dest = l => l.tree ? [480, 412] : l.spot ? World.SPOTS[S.SPOTS.find(p => p.kind === l.spot && p.cond(c)).id] : World.PLACES[S.where(c, l.who)];
      now.sort((a, b) => (a.mem ? 0 : 1) - (b.mem ? 0 : 1) || (dest(a) && dest(b) ? walkTime(pos, dest(a)) - walkTime(pos, dest(b)) : 0));
      const l = now[0];
      if (l) {
        lead = l.id;
        if (process.env.TRACE) console.log(c.loop, c.day, (c.min / 60).toFixed(1), l.id, S.where(c, l.who || 'ursule'));
        failed[key(l)] = (failed[key(l)] || 0) + 1; tries = tried[l.id] = (tried[l.id] || 0) + 1;
        if (l.tree) { go([480, 412]); read(play(c, S.tree(c))); continue; }
        if (l.spot) { const p = S.SPOTS.find(p => p.kind === l.spot && p.cond(c)); if (!go(World.SPOTS[p.id])) read(play(c, p.steps())); failed[key(l)] = 0; continue; }
        if (l.house && S.where(c, l.who) === 'home') { const h = house(l.house); if (!go([h.x, h.y + 8]) && S.where(c, l.who) === 'home') visit(h, l.who); continue; }
        if (!meet(l.who) && S.where(c, l.who) === 'home') stats.lost++;
        continue;
      }
      const later = open.filter(l => l.next && !l.next.now).sort((a, b) => a.next.day - b.next.day || a.next.from - b.next.from)[0];
      if (process.env.TRACE) console.log(c.loop, c.day, (c.min / 60).toFixed(1), 'attend', later && later.id, 'souvenirs', S.memCount(c));
      if (later && later.next.day > c.day) { stats.seconds += 1.5; pass(1800 - c.min); } else if (later) until(later.next.from * 60); else if (open.some(l => l.next)) live(60); else { S.rewind(c); pos = World.PLACES.depart; }
    } else { // au hasard : quelqu'un de visible, plutôt proche ; parfois une bulle ; parfois on attend
      const here = Object.keys(S.NAMES).filter(id => World.PLACES[S.where(c, id)]);
      const hot = S.shown(c).filter(l => l.next && l.next.now && l.who && here.includes(l.who)), items = S.SPOTS.filter(p => p.cond(c) && !(p.tame && p.tame(c)));
      if (S.memCount(c) >= S.ENOUGH && c.day === 3 && c.min >= 18 * 60) { go([480, 412]); read(play(c, S.tree(c))); continue; }
      const r = rnd();
      if (items.length && r < 0.25) { const p = items[Math.floor(rnd() * items.length)]; if (!go(World.SPOTS[p.id])) read(play(c, p.steps())); }
      else if (hot.length && r < 0.6) meet(hot[Math.floor(rnd() * hot.length)].who); // il a vu la bulle
      else if (here.length && r < 0.9) { here.sort((a, b) => walkTime(pos, World.PLACES[S.where(c, a)]) - walkTime(pos, World.PLACES[S.where(c, b)])); meet(here[Math.floor(rnd() * rnd() * here.length)]); }
      else if (r < 0.95) { const h = World.HOUSES[Math.floor(rnd() * World.HOUSES.length)]; if (!go([h.x, h.y + 8])) visit(h); } // la curiosité
      else nap();
    }
  }
  return { ...stats, loop: c.loop, mem: S.memCount(c), joy: S.joyCount(c), done, state: c };
}
if (process.env.TIME) console.log('carte', process.uptime().toFixed(1), 's');
const minutes = r => Math.round(r.seconds / 60), median = a => a.sort((x, y) => x - y)[a.length >> 1];
if (part('pistes')) {
const end = simulate({ follow: true, goal: () => false }), all = simulate({ follow: true, all: true, goal: c => S.memCount(c) === Object.keys(S.MEMORIES).length && S.joyCount(c) === Object.keys(S.JOYS).length });
console.log(`Pistes suivies : fin en ${end.loop} boucles, ${minutes(end)} min (${end.mem} souvenirs, ${end.joy} bonheurs). Tout : ${all.loop} boucles, ${minutes(all)} min (${all.mem}/${Object.keys(S.MEMORIES).length}, ${all.joy}/${Object.keys(S.JOYS).length}).`);
assert(end.done && end.loop <= 4, 'trop long en suivant les pistes'); assert(all.mem === Object.keys(S.MEMORIES).length && all.joy === Object.keys(S.JOYS).length && all.loop <= 6, 'tout voir est trop long');
}
if (part('hasard')) {
const N = Number(process.argv[2]) || 60, SEED = Number(process.argv[3]) || 100, crowd = Array.from({ length: N }, (_, i) => simulate({ seed: SEED + i, goal: () => false }));
const won = crowd.filter(r => r.done);
console.log(`Au hasard (${N}) : ${won.length} finissent, médiane ${median(won.map(r => r.loop))} boucles et ${median(won.map(minutes))} min, pire ${Math.max(...crowd.map(r => r.loop))} boucles.`);
assert(won.length >= N * 0.95, 'un joueur distrait reste bloqué');
}
console.log('OK', Object.keys(S.NAMES).length, 'habitants,', visited.size, 'lieux,', World.TREES.length, 'arbres');
// Les anciennes histoires entre elles : une étape n'en cache pas une autre, et personne ne parle au présent de ceux qui sont partis.
{ const at = (day, h, cur, notes = []) => { const s = S.newGame(); s.day = day; s.min = h * 60; Object.assign(s.cur, cur); for (const [a, b] of notes) S.fx.note(a, b)(s); return s; }, said = (s, id) => JSON.stringify(S.talk(s, id));
  assert(/corde de luth/.test(said(at(1, 10, { lu: 1 }, [['tibere', 'corde']]), 'bastien')), 'corde refusée après la lettre');
  assert(!/chez Sibylle/.test(said(at(3, 12, {}, [['mathis', 'faute']]), 'gaspard')), 'clé offerte trop tard');
  const cle = at(1, 10, {}, [['mathis', 'faute']]); cle.cur.items.cle = 1; assert(/Tu l'as encore/.test(said(cle, 'gaspard')), 'clé donnée deux fois');
  const herbe = at(3, 10); herbe.cur.items.herbe = 3; assert(/Ils sont partis/.test(said(herbe, 'sibylle')), 'partis, et encore là'); }
// La mise en scène ne vise que des répliques qui existent, des humeurs et des gestes qui existent.
{ const fs = require('fs'), tales = ['tales', 'rooms'].map(f => fs.readFileSync(__dirname + '/js/' + f + '.js', 'utf8')).join('').replace(/\\"/g, '"'), people = fs.readFileSync(__dirname + '/js/people.js', 'utf8'), poses = new Set([...people.slice(people.indexOf('const POSE'), people.indexOf('const TIC')).matchAll(/^ {4}(\w+): \{/gm)].map(m => m[1]).concat('tic', 'neutre'));
  const moods = new Set(['neutre', 'joie', 'rire', 'tendre', 'triste', 'peine', 'peur', 'surprise', 'colere', 'doute', 'clos']); let n = 0;
  const check = (v, at) => { const [mood, pose = mood] = v.split('/'); assert(moods.has(mood), 'humeur inconnue : ' + v + ' (' + at + ')'); assert(poses.has(pose), 'geste inconnu : ' + v + ' (' + at + ')'); n++; };
  for (const [id, lines] of Object.entries(S.MISE)) { assert(!id || S.NAMES[id], 'mise en scène de personne : ' + id);
    for (const [start, v] of Object.entries(lines)) { assert(tales.includes('"' + start) || tales.includes('`' + start), 'réplique introuvable : ' + start); if (typeof v === 'string') { assert(id, start); check(v, start); } else for (const [who, m] of Object.entries(v)) if (who === 'vers') assert(m.every(w => S.NAMES[w])); else { assert(who === 'hero' || S.NAMES[who], who); check(m, start); } } }
  assert(n > 300, n + ' jeux de scène'); console.log('Mise en scène : ' + n + ' jeux de scène, tous rattachés à une réplique.'); }
// Chez soi, chaque occupation a une place où l'on tient ; assis, il y a un siège dessous.
{ let n = 0; const seats = /^(chaise|fauteuil)/;
  for (const [house, who] of Object.entries(Rooms.HABITS)) { const r = Rooms.ROOMS[house], start = [r.door, r.h - 10];
    for (const id of Object.keys(r.who)) assert(who[id], id + ' sans habitudes : ' + house);
    for (const [id, list] of Object.entries(who)) for (const [x, y, dir, stay, how = {}] of list) { const at = house + ', ' + id + ' ' + x + ',' + y; n++;
      assert(stay > 2 && ['up', 'down', 'left', 'right'].includes(dir), at); assert(Rooms.route(house, start, [x, y]), 'hors d\'atteinte : ' + at);
      if (how.sit) assert(r.things.some(t => seats.test(t.k) && Math.abs(t.x - x) < 4 && y - t.y === 1), 'assis dans le vide : ' + at); else assert(!Rooms.blocked(house, x, y), 'dans un meuble : ' + at); } }
  const c = fresh(); c.min = 20.5 * 60; assert(Rooms.passing(c, 'auberge').length >= 4 && !Rooms.passing(c, 'forge').length); c.day = 3; assert(!Rooms.passing(c, 'auberge').includes('tibere'));
  console.log('Habitudes : ' + n + ' occupations du soir, toutes à leur place.'); }
// La fin se joue quoi qu'on ait réparé, et mène au matin. Avant elle, personne ne demande ni ne dit ton nom.
for (let mask = 0; mask < 2048; mask++) {
  const c = fresh(); Object.keys(S.MEMORIES).forEach((k, i) => { if (mask >> i & 1) c.keep.mem[k] = 1; }); if (mask & 1024) { for (const k in S.JOYS) c.keep.joy[k] = 1; c.keep.boat = 'La Lampe'; }
  c.vigil = 1; for (const id in S.NAMES) assert.equal(!World.PLACES[S.where(c, id)], S.absent(c, id), id); const night = play(c, S.VIGIL(c)); assert(night.matin && night.lines.length >= 12); delete c.vigil;
  c.end = true; for (const id in S.NAMES) play(c, S.talk(c, id)); assert.deepStrictEqual([1, 2].map(n => play(c, S.tree(c), () => n).credits), ['route', 'rester']);
}
{ const tale = require('fs').readFileSync(__dirname + '/js/tales.js', 'utf8').split('// La dernière nuit. La brume prend')[0] + require('fs').readFileSync(__dirname + '/js/rooms.js', 'utf8'); assert(!/t'appelles?\b|vous appelez|(ton|votre) nom\b/i.test(tale), 'quelqu\'un parle de ton nom trop tôt'); }
// La dernière nuit se montre lieu par lieu : chaque phrase a le sien, quoi qu'on ait réparé.
for (const c of [{}, ...['adieu', 'lu', 'soupe', 'chante', 'verite', 'cloche', 'sauvee', 'verre', 'pardonne', 'trahi'].map(k => ({ [k]: 1 }))]) {
  const s = S.newGame(); Object.assign(s.cur, c); const places = S.fatePlaces(s); assert.strictEqual(places.length, S.fates(s).length); for (const [p] of places) assert(World.PLACES[p], 'lieu inconnu : ' + p);
}
{ const s = S.newGame(); assert.strictEqual(S.fx.give('pain')(s).item, 'pain'); assert.strictEqual(S.fx.joy('poules')(s).bonheur, 'poules'); }
// Chaque scène appelée au milieu d'un dialogue existe dans cine.js, et aucune n'est peinte pour rien.
{ const read = f => require('fs').readFileSync(__dirname + '/js/' + f + '.js', 'utf8'), asked = [...read('tales').matchAll(/plan\('(\w+)'\)/g)].map(m => m[1]).sort(), body = read('cine').split('const PLANS = {')[1].split('\n  };')[0], drawn = ['cloche', ...[...body.matchAll(/^    (\w+)\(then\)/gm)].map(m => m[1])].sort(); assert.deepStrictEqual(asked, drawn); }
// La manette : huit directions au stick, un seul sens pour les menus, A au bon endroit selon la marque, et un axe bloqué ne fait pas marcher tout seul.
{ const M = require('./js/manette.js'), pad = (id, on, axes = [0, 0], index = 0) => ({ id, index, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i) })) }), acts = (id, i) => [...M.read([null, pad(id, [i])], null).acts][0];
  assert.deepStrictEqual(M.read([pad('x', [], [-1, 0], 5)], null).codes, []); M.read([pad('x', [])], null);
  assert.deepStrictEqual(M.read([pad('x', [], [0.7, 0.7])], null).codes, ['PadRight', 'PadDown']); assert.deepStrictEqual(M.read([pad('x', [], [0.9, 0.2])], null).codes, ['PadRight']); assert.strictEqual(M.read([pad('x', [], [0.2, 0.2])], null).aim, null);
  assert.strictEqual(M.read([pad('x', [], [0.65, 0.7])], 'PadRight').aim, 'PadRight'); assert.strictEqual(M.read([pad('x', [12])], null).aim, 'PadUp');
  assert.strictEqual(acts('Xbox 360 Controller', 0), 'ok'); assert.strictEqual(acts('Pro Controller (Vendor: 057e Product: 2009)', 1), 'ok'); assert.strictEqual(acts('Pro Controller (Vendor: 057e Product: 2009)', 0), 'cancel'); assert.strictEqual(acts('Vendor: 054c', 3), 'book'); }
// Les gestes : sans appuyer, comme en appuyant sur tout, chacun se termine, et chacun retrouve sa place quand la scène se joue ailleurs.
{ const code = require('fs').readFileSync(__dirname + '/js/mains.js', 'utf8') + ';Mains', who = (x, y) => ({ x, y, dir: 'down', visible: true });
  for (const mash of [false, true]) for (const name of ['sonner', 'accorder', 'clouer', 'cueillir', 'attendre', 'mousse', 'raconter', 'tendre', 'barrer', 'souffler', 'caresser']) {
    const actors = Object.fromEntries(Object.keys(S.NAMES).map((id, i) => [id, who(300 + i * 9, 500)])), w = { World, Story: S, actors, guests: {}, hero: who(320, 505), cat: who(330, 500), cam: { x: 0, y: 0 }, held: new Set(), MOVES: {}, state: S.newGame(), mode: 'dialog', inside: null, clock: 0, VW: 384, VH: 216, Sound: new Proxy({}, { get: () => () => {} }), wall: () => false, facing: () => 'down', snapCamera() {}, Art: { textWidth: t => t.length * 6 } };
    const M = require('vm').runInNewContext(code, w), before = JSON.stringify([actors.anselme, actors.rosalie, actors.lison].map(p => [p.x, p.y, p.visible])); let ends = 0; M.start(name, () => { ends++; w.mode = 'dialog'; });
    for (let i = 0; i < 3600 && !ends; i++) { if (mash && i % 7 === 0) i % 5 ? M.press('ok') : M.press('down', [0, 1]); M.tick(1 / 60); w.clock += 1 / 60; }
    assert.strictEqual(ends, 1, 'geste sans fin : ' + name); assert.strictEqual(JSON.stringify([actors.anselme, actors.rosalie, actors.lison].map(p => [p.x, p.y, p.visible])), before, 'habitants déplacés : ' + name);
  } }
// Les images peintes : chacune est sur le disque, chaque scène illustrée existe, et chaque visage demandé a sa case (sinon le jeu montrerait les pixels, sans prévenir).
{ const fs = require('fs'), P = require('./js/peintures.js'), cine = fs.readFileSync(__dirname + '/js/cine.js', 'utf8'), drawn = fs.readFileSync(__dirname + '/js/portraits.js', 'utf8'); assert(fs.existsSync(__dirname + '/images/feuille.webp'), "la feuille de l'écran d'attente");
  for (const f of P.files()) assert(fs.existsSync(__dirname + '/' + f), 'image absente : ' + f); for (const p in P.PLANS) assert(cine.includes(`    ${p}(then) {`), 'scène inconnue : ' + p);
  for (const id in S.NAMES) assert(P.files().includes(`images/tetes/${id}.webp`), 'tête absente : ' + id); assert(new Set(P.MOODS).size === 11);
}
