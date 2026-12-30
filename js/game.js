// Moteur : affichage, déplacements, dialogues, menus. Le récit vit dans tales.js, sa mécanique dans story.js, la carte dans world.js.
'use strict';

const VW = 384, VH = 216;
const SECONDS_PER_HOUR = 18, PLAYER_SPEED = 96, NPC_SPEED = 62, TALK_RANGE = 32;
const SAVE_KEY = 'tilleul-des-trois-jours';
const screen2d = document.getElementById('ecran').getContext('2d');
const [lightCanvas, light2d] = Art.mk(VW, VH);
const IDS = Object.keys(Story.NAMES);
const DAY_NAMES = ['', 'premier', 'deuxième', 'troisième'];

const land = Art.ground();
// Le Tilleul dit l'heure qu'il est vraiment : il se fane un peu plus chaque jour. Dessiné à la demande.
const treeNow = () => Art.greatTree(state.end ? 'gold' : ['old', 'tired', 'dying'][state.day - 1]);
const sprites = Object.fromEntries(['hero', 'ursule_nez', ...IDS].map(id => [id, Art.character(id)]));

let state = Story.newGame();
let mode = 'title';              // title, play, dialog, notebook, clock, card, fish, compte, fade
let clock = 0;                   // secondes écoulées, pour les animations
let saved = load();
let titleChoice = saved ? 1 : 0, confirmErase = false;
let dialog = null, card = null, menu = null, fish = null;
let bookPage = 0, bookIndex = 0, bookTop = 0, bookJoy = 0, bookAt = 0, bookTurn = -9; // pages du carnet : pistes, rendez-vous, habitants, carte, souvenirs
let called = new Map();          // qui a quelque chose à dire en ce moment
let toasts = [];
let bellRing = 0, lastHour = 0;
const hero = { x: 0, y: 0, dir: 'down', walk: 0, moving: false };
const cam = { x: 0, y: 0 };
const trail = [];
const actors = {};
// Une pièce est peinte loin du village, dans les mêmes coordonnées : tout ce qui se mesure en distance l'ignore de lui-même.
const DEEP = 5000;
let inside = null, guests = {}, fade = null; // la maison où l'on est, ceux qui y sont, le fondu de la porte

// ---------- Sauvegarde ----------
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)), fresh = Story.newGame();
    if (!s) return null;
    s.state.keep = { ...fresh.keep, ...s.state.keep }; s.state.cur = { ...fresh.cur, ...s.state.cur }; // parties d'une version antérieure
    for (const id in s.state.keep.notes) s.state.keep.notes[id] = s.state.keep.notes[id].filter(k => Story.NOTES[id] && Story.NOTES[id][k]);
    return s;
  } catch { return null; }
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ state, x: inside ? inside.x : hero.x, y: inside ? inside.y + 12 : hero.y })); } catch { /* stockage indisponible : on joue sans sauvegarde */ } }

// ---------- Clavier et manette ----------
const held = new Set();
const MOVES = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ...Manette.CODES };
const STYLE = () => Peintures.on ? 'peinture et orchestre' : 'pixels et MIDI', swap = () => { Peintures.toggle(); toast('Style : ' + STYLE()); }; // d'un style à l'autre, même au milieu d'une scène
const mute = () => toast(Sound.toggle() ? 'Son coupé' : 'Son activé');
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  // Les touches de déplacement sont lues par position : ZQSD sur AZERTY, WASD sur QWERTY.
  const act = MOVES[e.code] ? 'move' : [' ', 'enter', 'e'].includes(k) ? 'ok' : ['escape', 'backspace'].includes(k) ? 'cancel'
    : ['c', 'tab'].includes(k) ? 'book' : ['g', 't'].includes(k) ? 'clock' : k === 'm' ? 'mute' : k === 'i' ? 'style' : null;
  if (!act) return;
  e.preventDefault();
  Sound.unlock(); Manette.keyboard();
  if (act === 'move') held.add(e.code);
  if (act === 'mute') { if (!e.repeat) mute(); return; }
  if (act === 'style') { if (!e.repeat) swap(); return; }
  if (act === 'ok' && e.repeat) return;
  if (e.repeat && mode === 'choeur') return; // une touche, une note
  press(act, MOVES[e.code]);
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => held.clear());

function press(act, move) {
  if (mode === 'title') return Cine.titleReady() ? pressTitle(act, move) : act === 'ok' || act === 'cancel' ? Cine.pressTitleCard() : null;
  if (mode === 'cine') return Cine.press(act);
  if (mode === 'geste') return Mains.press(act, move);
  if (mode === 'dialog') return pressDialog(act, move);
  if (mode === 'card') { if (act === 'ok' && card.t > 0.6) nextCard(); return; }
  if (mode === 'notebook') {
    if (act === 'cancel' || act === 'book') { mode = 'play'; Sound.play('move'); }
    else if (act === 'ok' || (move && move[0] && ![2, 4].includes(bookPage))) { bookPage = (bookPage + (move ? move[0] : 1) + 5) % 5; bookTop = 0; bookTurn = clock; Sound.play('page'); }
    else if (move && bookPage === 4) { const n = Object.keys(Story.JOYS).length; bookJoy = (bookJoy + move[0] + move[1] + n) % n; Sound.play('move'); }
    else if (move && move[1] && bookPage === 1) { bookIndex = (bookIndex + move[1] + IDS.length) % IDS.length; Sound.play('move'); }
    else if (move && bookPage === 2) { bookIndex = (bookIndex + move[0] + move[1] * 7 + IDS.length) % IDS.length; Sound.play('move'); }
    else if (move && move[1] && bookPage === 0) { bookTop = Math.max(0, bookTop + move[1]); Sound.play('move'); }
    return;
  }
  if (mode === 'fish') { if (act === 'cancel') mode = 'play'; else if (act === 'ok') pull(); return; }
  if (mode === 'compte') { if (act === 'ok') Gestes.tap(); return; }
  if (Gestes.GAMES[mode]) { if (act === 'cancel') Gestes.quit(); else Gestes.GAMES[mode].press(act, move); return; }
  if (mode === 'clock') {
    if (act === 'cancel' || act === 'clock') { mode = 'play'; Sound.play('move'); }
    else if (move && move[1]) { menu.index = (menu.index + move[1] + menu.options.length) % menu.options.length; Sound.play('move'); }
    else if (act === 'ok') { mode = 'play'; Sound.play('ok'); menu.options[menu.index][1](); }
    return;
  }
  if (act === 'ok') interact();
  if (act === 'book') { mode = 'notebook'; bookPage = 0; bookTop = 0; bookAt = clock; bookTurn = -9; Sound.play('page'); }
  if (act === 'clock' && !state.end) openClock();
}

// ---------- Début, cartons, fin ----------
function pressTitle(act, move) {
  const n = saved ? 3 : 2; if (move && move[1]) { titleChoice = (titleChoice + move[1] + n) % n; confirmErase = false; Sound.play('move'); }
  if (act !== 'ok') return;
  Sound.play('ok');
  if (titleChoice === n - 1) return void Peintures.toggle();
  if (saved && titleChoice === 1) {
    state = saved.state; hero.x = saved.x; hero.y = saved.y; lastHour = Math.floor(state.min / 60);
    placeActors(); snapCamera(); mode = 'play';
    return;
  }
  if (saved && !confirmErase) { confirmErase = true; return; }
  confirmErase = false;
  state = Story.newGame();
  startLoop(World.PLACES.porte_b); hero.dir = 'down';
  Cine.arrival(() => say(Story.ARRIVAL));
}
const dawnCard = () => ({ title: `Aube du ${DAY_NAMES[state.day]} jour`, lines: [`Il reste ${(4 - state.day) * 24} heures avant la brume.`, ...(state.day === 1 && Story.memCount(state) ? ['Personne ne se souvient de rien.', 'Enfin. Presque.'] : [])], bg: '#0c0a18' });
function startLoop(place = World.PLACES.depart) {
  Mains.reset(); inside = null; Gestes.reset(); Cine.reset(); Vie.reset(); [hero.x, hero.y] = place; hero.dir = 'down'; lastHour = Math.floor(state.min / 60);
  chat = null; placeActors(); snapCamera(); save();
}
function showCards(list, then) { card = { list, then, t: 0 }; mode = 'card'; held.clear(); }
const vision = id => ({ vision: id, title: Story.MEMORIES[id], lines: Story.VISIONS[id] });
function nextCard() {
  card.list.shift(); card.t = 0;
  if (card.list.length) return;
  const { then } = card; card = null; mode = 'play'; if (then) then();
}
function dawn(then) { if (Cine.off) showCards([dawnCard()], then); else Cine.aube(dawnCard(), then); }
function fogArrives() {
  if (!Cine.off) return Cine.minuit(['La brume entre dans le village.', ...Story.fates(state)], [['porte'], ...Story.fatePlaces(state)], goBack);
  Sound.play('fog'); Sound.music('brume');
  showCards([
    { title: 'Minuit', lines: ['La brume entre dans le village.', ...Story.fates(state)], bg: '#a8a0c4', ink: '#241c3c' },
    { title: 'Le grelot tinte', lines: state.loop ? ['Le village oublie.', 'Toi, tu gardes le carnet, les souvenirs', 'et ce qu\'on t\'a confié pour toujours.'] : ['Une fois. Deux fois. Trois fois.', 'Et la nuit se replie, comme une lettre.'], bg: '#4c4478' },
  ], goBack);
}
function goBack() {
  const from = [state.day, Math.min(state.min, 24 * 60)], first = !state.loop, wake = first ? () => say(Story.AWAKENING) : null;
  Story.rewind(state); Sound.play('rewind'); startLoop();
  if (Cine.off) dawn(wake); else Cine.retour(from, first ? ['Une fois. Deux fois. Trois fois.', 'Et la nuit se replie, comme une lettre.'] : ['Le village oublie.', 'Toi, tu gardes le carnet, les souvenirs', 'et ce qu\'on t\'a confié pour toujours.'], () => dawn(wake));
}
// La dernière nuit : la brume ne trouve plus qu'une chose à prendre. Puis le quatrième matin.
function finale() {
  const all = Story.memCount(state) === Object.keys(Story.MEMORIES).length, lines = ['La brume est venue jusqu\'à la place.', 'Elle a cherché quelque chose à prendre.', all ? 'Elle n\'a rien trouvé. Presque rien.' : 'Elle n\'a pas trouvé assez.', 'Alors, elle s\'est tournée vers toi.'];
  state.vigil = 1; state.day = 3; state.min = 1439; placeActors(); Cine.gather(); Sound.play('grelot');
  if (!Cine.off) return Cine.cherche(lines, () => say(Story.VIGIL(state)));
  showCards([{ title: 'Minuit', lines, bg: '#a8a0c4', ink: '#241c3c' }], () => say(Story.VIGIL(state)));
}
function morning() {
  const lines = ['Aube du quatrième jour', 'Personne n\'a rien oublié.'], wake = () => { delete state.vigil; state.end = true; state.day = 3; state.min = 9 * 60; startLoop(); hero.y += 40; snapCamera(); }; // face à l'arbre, tout le monde autour
  const feast = () => { hero.dir = 'up'; gaze = true; say([['', `Le Tilleul est en fleurs. Tout le village est là. ${dancing().length ? 'Certains dansent encore.' : 'Personne n\'a voulu rentrer.'}`], ['', 'On t\'appelle. Par ton nom. Va leur parler, il n\'y a plus d\'heure.']]); };
  if (!Cine.off) return Cine.matin(lines, wake, feast);
  wake(); showCards([{ title: lines[0], lines: lines.slice(1), bg: '#f0c868', ink: '#4a2c18' }], feast);
}
const END = { route: ['Tu reprends la route, le grelot dans la poche.', 'Derrière toi, on crie ton nom.', 'Cette fois, on sait quoi crier.'], rester: ['Tu as rendu le grelot au Tilleul.', 'Le soir, à la nuit tombée, on crie ton nom.', 'C\'est pour la soupe.'] };
function credits(how = 'route') {
  showCards([...Object.keys(state.keep.mem).map(vision), { title: 'Le Tilleul des trois jours', lines: [...END[how], '', `Fin, après ${state.loop} boucle${state.loop > 1 ? 's' : ''}.`, `Souvenirs : ${Story.memCount(state)} sur ${Object.keys(Story.MEMORIES).length}. Petits bonheurs : ${Story.joyCount(state)} sur ${Object.keys(Story.JOYS).length}.`, '', 'Merci d\'avoir écouté.'], bg: '#24508c' }],
    () => { saved = load(); titleChoice = saved ? 1 : 0; mode = 'title'; Cine.replay(); });
}

// ---------- Dialogues ----------
const SPEAKER = { 'Le Tilleul': 'tilleul', ...Object.fromEntries(IDS.map(id => [Story.NAMES[id], id])) };
const MOOD = { larme: 'peine', tremble: 'peur', coeur: 'joie', saut: 'surprise', '!': 'surprise', '?': 'surprise' }; // le geste donne le visage
// L'humeur vient de la mise en scène pour une réplique (`tone`), sinon du dernier geste (`mood`) ; la surprise ne dure qu'une réplique.
const moodOf = (d, id) => { const [mood, pose] = (d.tone[id] || d.mood[id] || '').split('/'); return { mood: mood === 'neutre' ? '' : mood, pose: pose || mood }; };
function readyNext(d) {
  const next = d.queue.find(s => typeof s === 'string' || Array.isArray(s)); if (!next) return;
  const [id, words] = Array.isArray(next) ? [SPEAKER[next[0]], next[1]] : [d.npc, next]; if (id) Art.portrait(id, (Story.mise(id, words)[id] || d.mood[id] || 'neutre').split('/')[0]);
}
function faceOf(d, who) {
  const id = SPEAKER[who], { mood } = moodOf(d, id); if (d.mood[id] === 'surprise') { d.mood[id] = ''; d.tone = { [id]: 'surprise', ...d.tone }; }
  return id ? Art.portrait(id === 'ursule' && state.keep.joy.lunettes ? 'ursule_nez' : id, mood || 'neutre') : null;
}
function say(steps, npc) { dialog = { queue: steps.slice(), npc, page: null, ask: null, shown: 0, mood: {}, tone: {}, marks: {}, born: clock }; mode = 'dialog'; hero.moving = false; advance(); }
function advance() {
  const d = dialog;
  while (d.queue.length) {
    const step = d.queue.shift();
    if (!step) continue;
    if (typeof step === 'function') {
      const r = step(state);
      if (Array.isArray(r)) d.queue.unshift(...r);
      else if (r) {
        if (r.item && Cine.item(r.item, () => { mode = 'dialog'; advance(); })) return;
        if (r.don) Vie.hand(r.don, d.npc || SPEAKER[d.who]);
        if (r.toast) toast(r.toast); if (r.bonheur) Cine.joy(r.bonheur);
        if (r.bourgeon && !Cine.off) return Cine.bud(r.bourgeon, () => { mode = 'dialog'; advance(); });
        if (r.sfx) { Sound.play(r.sfx); if (r.sfx === 'bell') bellRing = 3; }
        if (r.act) { const a = r.act[0] === 'hero' ? hero : actors[r.act[0]]; if (a) a.act = { what: r.act[1], t: clock }; d.mood[r.act[0]] = MOOD[r.act[1]]; }
        if (r.vision) return showCards([vision(r.vision)], () => { mode = 'dialog'; advance(); });
        if (r.fish) { dialog = null; return startFish(r.fish); }
        if (r.geste && !Cine.off) return Mains.start(r.geste, () => { mode = 'dialog'; advance(); });
        if (r.plan && !Cine.off) return Cine.plan(r.plan, () => { mode = 'dialog'; advance(); });
        if (r.compte) return Gestes.startCount();
        if (r.jeu) { dialog = null; return Gestes.start(r.jeu, r.suite); }
        if (r.rang) Gestes.lightUp(r.lueur, r.rang);
        if (r.finale) { dialog = null; return finale(); }
        if (r.matin) { dialog = null; return morning(); }
        if (r.credits) { dialog = null; return Cine[r.credits === 'rester' ? 'reste' : 'depart'](() => credits(r.credits)); }
      }
      continue;
    }
    if (step.ask) { d.ask = { options: step.ask, index: 0 }; announce(step.ask.map(o => o[0]).join(' / ')); return; }
    const [who, line] = Array.isArray(step) ? step : [Story.NAMES[d.npc] || '', step], words = Manette.keyed(line);
    if (who) Cine.release(); // quelqu'un parle : on revient à lui
    const lines = Art.wrap(words, VW - 44);
    d.pages = []; for (let i = 0; i < lines.length; i += 3) d.pages.push(lines.slice(i, i + 3));
    d.tone = Story.mise(who ? SPEAKER[who] : '', words); if (d.tone.vers) { const pair = d.tone.vers.map(id => actors[id]); sideBySide(...pair, 8); stepAside(pair.map(p => d.marks[p.id] || [p.x, p.y])); } const before = d.face, same = d.who === who; d.who = who; d.face = faceOf(d, who); if (d.face !== before) { d.faceAt = clock; d.enters = !same || !before; } d.page = d.pages.shift(); d.shown = 0; d.ask = null;
    announce((who ? who + ' : ' : '') + words);
    return;
  }
  dialog = null; mode = 'play'; gaze = false; Cine.release(); save();
}
function pressDialog(act, move) {
  const d = dialog;
  if (d.ask) {
    if (move && move[1]) { d.ask.index = (d.ask.index + move[1] + d.ask.options.length) % d.ask.options.length; Sound.play('move'); }
    if (act === 'ok') { Sound.play('ok'); const [, steps] = d.ask.options[d.ask.index]; d.ask = null; d.queue.unshift(...steps); advance(); }
    return;
  }
  if (act !== 'ok' && act !== 'cancel') return;
  const total = d.page.join('').length;
  if (d.shown < total) d.shown = total;
  else if (d.pages.length) { d.page = d.pages.shift(); d.shown = 0; } else advance();
}
const announce = t => { document.getElementById('lecteur').textContent = t; };
function toast(t) { const tally = / sur \d/.test(t) && toasts.findIndex(x => / sur \d/.test(x.t)); if (tally !== false && tally >= 0) toasts.splice(tally, 1); toasts.push({ t, age: 0 }); announce(t); } // un compte chasse le précédent

// ---------- Actions du joueur ----------
// À plusieurs, on s'adresse à celui qu'on regarde plutôt qu'au plus proche.
const aim = (x, y) => Math.hypot(x - hero.x, y - hero.y) + (facing(x - hero.x, y - hero.y) === hero.dir ? 0 : 12);
function target() {
  if (inside) return targetInside(); if (Vie.seated) return null; if (Vie.load) return Vie.aim();
  const door = state.cur.courrier && Story.SPOTS.find(p => p.kind === 'lettre' && p.cond(state) && Math.hypot(World.SPOTS[p.id][0] - hero.x, World.SPOTS[p.id][1] - hero.y) < 20); if (door) return { spot: door, x: World.SPOTS[door.id][0], y: World.SPOTS[door.id][1] - 38 };
  const front = hero.dir === 'up' && World.HOUSES.find(h => Math.abs(h.x - hero.x) < 11 && hero.y > h.y && hero.y < h.y + 16); if (front) return { house: front, x: front.x, y: front.y - 30 }; // le nez sur une porte, c'est la porte qu'on veut
  let best = null, bd = 99;
  for (const id of IDS) { const a = actors[id]; if (!a.visible || (id === 'lison' && state.cur.suit) || Math.hypot(a.x - hero.x, a.y - hero.y) >= (Gestes.dodging(id) ? 17 : TALK_RANGE)) continue; const d = aim(a.x, a.y); if (d < bd) { bd = d; best = { npc: id, x: a.x, y: a.y - Art.tall(id) }; } }
  if (!cat.path && cat.spot && Math.hypot(cat.x - hero.x, cat.y - hero.y) < 24 && aim(cat.x, cat.y) < bd) return { spot: cat.spot, x: cat.x, y: cat.y - 14 };
  for (const p of Story.SPOTS) { const [x, y] = Gestes.at(p); if (p.kind !== 'chat' && Math.hypot(x - hero.x, y - hero.y) < 24 && aim(x, y) < bd && p.cond(state)) return { spot: p, x, y: y - (p.kind === 'lampe' ? 56 : ['grenouille', 'ricochet'].includes(p.kind) ? 44 : 12) }; }
  if (best) return best;
  for (const h of World.HOUSES) if (Math.hypot(h.x - hero.x, h.y + 4 - hero.y) < 18) return { house: h, x: h.x, y: h.y - 30 };
  for (const p of World.PROPS) if (p.say && Math.hypot(p.x - hero.x, p.y - hero.y) < 22) return { prop: p, x: p.x, y: p.y - 24 };
  if (Math.hypot(World.TREE.x - hero.x, World.TREE.y - hero.y) < 46) return { tree: 1, x: World.TREE.x, y: World.TREE.y - 48 };
  return Vie.near();
}
function interact() {
  if (Vie.seated) return Vie.stand(); if (Vie.load) return Vie.heave();
  const t = target();
  if (!t) return;
  if (t.guest) { const a = guests[t.guest]; hero.dir = facing(a.x - hero.x, a.y - hero.y); if (!a.bed && !a.path && !a.sit) a.dir = facing(hero.x - a.x, hero.y - a.y); say(Rooms.home(state, inside.id).includes(t.guest) ? Rooms.talk(state, t.guest) : Story.talk(state, t.guest), t.guest); return dialog && !a.bed && stepAside([[a.x, a.y]], a); }
  if (t.thing) { Vie.touch(t.thing); hero.dir = t.thing.wall ? 'up' : facing(t.x - hero.x, DEEP + t.thing.y - 6 - hero.y); return say(t.thing.say(state)); }
  hero.dir = facing(t.x - hero.x, (t.npc ? actors[t.npc].y : t.y) - hero.y);
  if (t.vie) return t.vie();
  if (t.npc) {
    const a = actors[t.npc];
    a.dir = facing(hero.x - a.x, hero.y - a.y);
    const last = a.path && a.path[a.path.length - 1];
    const away = last && Math.hypot(last[0] - a.x, last[1] - a.y) > 48;
    say(away ? [Story.PASSING[t.npc]] : Story.talk(state, t.npc), t.npc); return dialog && stepAside([[a.x, a.y]], a);
  }
  if (t.spot === cat.spot && cat.spot) { cat.love = clock; Sound.play('ronron'); }
  if (t.spot) return say(t.spot.steps());
  if (t.house) { const no = Rooms.closed(state, t.house); return no ? say(no) : enter(t.house); }
  if (t.prop) return say((state.end && (t.prop.fin || state.keep.mem[t.prop.apres || 'anis'] && t.prop.refait) || (t.prop.apres && state.cur[t.prop.apres] && state.min < 24 * 60 && t.prop.refait) || t.prop.say).map(l => [t.prop.kind === 'sign' ? 'Panneau' : '', l]));
  say(Story.tree(state));
}
// ---------- Les maisons ----------
function through(run) { fade = { t: 0, run }; mode = 'fade'; hero.moving = false; Sound.play('porte'); }
function enter(house) {
  Vie.ajar(house.id, 0.4);
  through(() => {
    const r = Rooms.ROOMS[house.id];
    inside = house; hero.x = DEEP + r.door; hero.y = DEEP + r.h - 10; hero.dir = 'up'; seat(); snapCamera();
    const hello = Rooms.welcome(state, house); if (hello) say(hello);
  });
}
function leave() { const h = inside; through(() => { inside = null; hero.x = h.x; hero.y = h.y + 12; hero.dir = 'down'; Vie.ajar(h.id, 0.45); snapCamera(); save(); }); }
function bedside(id) { const b = Rooms.asleep(state, id) && Rooms.lying(inside.id, id); return b && [b.x, b.y - (b.k === 'fauteuil' ? 2 : 12)]; }
let absent = {}, mouse = null; // absent : jusqu'à quand quelqu'un reste en terrasse avant de repasser
const habits = id => Rooms.HABITS[inside.id][id];
const newGuest = id => ({ id, home: true, x: 0, y: 0, dir: 'down', walk: 0, path: null, bed: false, turn: 0, stay: 0 });
function settle(a) { const [x, y, dir, stay, how = {}] = habits(a.id)[a.turn]; Object.assign(a, { x: DEEP + x, y: DEEP + y, dir, stay, sit: how.sit, tool: how.tool, pose: how.pose, mood: how.mood }); }
const taken = (a, turn) => { const [x, y] = habits(a.id)[turn]; return Object.values(guests).some(o => o !== a && !o.bed && !o.off && Math.hypot(habits(o.id)[o.turn][0] - x, habits(o.id)[o.turn][1] - y) < 18); }; // la place est prise
const getUp = a => { a.sit = a.tool = a.pose = a.mood = null; };
// On surprend chacun au milieu de sa soirée : l'heure décide de ce qu'il est en train de faire.
function seat() {
  guests = {}; absent = {}; mouse = null; if (!inside) return;
  const guest = Rooms.passing(state, inside.id), turn = Math.floor(state.min / 25); guest.forEach((id, i) => { if (id !== 'rosalie' && (i + turn) % 2) absent[id] = clock + 5 + i * 4; }); // on n'entre pas tous ensemble
  for (const id of [...Rooms.home(state, inside.id), ...guest.filter(id => !absent[id])]) {
    const bed = bedside(id), a = guests[id] = newGuest(id); if (bed) { a.x = DEEP + bed[0]; a.y = DEEP + bed[1]; a.bed = true; } else { a.turn = turn % habits(id).length; if (taken(a, a.turn)) a.turn = (a.turn + 1) % habits(id).length; settle(a); }
  }
}
// Chacun rentre, se couche, se lève et repart à son heure, même quand on le regarde.
function moveGuests(dt) {
  const r = Rooms.ROOMS[inside.id], home = Rooms.home(state, inside.id), here = [...home, ...Rooms.passing(state, inside.id).filter(id => !home.includes(id) && !(clock < absent[id]))], door = [r.door, r.h + 4], local = a => [a.x - DEEP, a.y - DEEP], go = (a, to) => { a.path = [...(Rooms.route(inside.id, local(a), to) || []), to].map(([x, y]) => [x + DEEP, y + DEEP]); };
  for (const id of here) if (!guests[id]) { const a = guests[id] = newGuest(id); a.x = DEEP + door[0]; a.y = DEEP + door[1]; go(a, habits(id)[0]); }
  if (r.things.some(t => t.fire && t.fire(state)) && Math.random() < dt * 2) Sound.play('crepite');
  for (const id in guests) {
    const a = guests[id], stays = here.includes(id) && !a.done, bed = stays && bedside(id);
    if (!stays && !a.off) { a.off = true; a.bed = false; getUp(a); const up = Story.where(state, id) === 'home' && r.things.find(t => t.k === 'escalier'); go(a, up ? [up.x, up.y + 6] : door); }
    if (bed && !a.bed && !a.path) { getUp(a); go(a, bed); }
    if (!a.path && !a.bed) { // l'occupation suivante ; on ne plante pas quelqu'un qui vient d'arriver tout près
      const list = habits(id), far = Math.hypot(a.x - hero.x, a.y - hero.y); if (far > 40) a.dir = list[a.turn][2];
      a.stay -= far < 30 ? dt * 0.4 : dt;
      if (a.stay <= 0 && !home.includes(id) && a.turn === list.length - 1) a.done = true;
      else if (a.stay <= 0) { const next = list.map((_, i) => (a.turn + 1 + i) % list.length).find(i => i !== a.turn && !taken(a, i)); if (next === undefined) a.stay = 6; else { a.turn = next; getUp(a); go(a, list[next]); } }
    }
    if (!a.path) continue;
    let step = NPC_SPEED * dt; a.walk += dt * 7;
    while (a.path.length && step > 0) { const [tx, ty] = a.path[0], d = Math.hypot(tx - a.x, ty - a.y); if (d <= step) { a.x = tx; a.y = ty; a.path.shift(); step -= d; } else { a.dir = facing(tx - a.x, ty - a.y); a.x += (tx - a.x) / d * step; a.y += (ty - a.y) / d * step; step = 0; } }
    if (!a.path.length) { a.path = null; a.walk = 0; a.bed = !!bed; if (bed) a.dir = 'down'; else if (!a.off) settle(a); else { absent[id] = clock + (id === 'rosalie' ? 12 : 24); delete guests[id]; } }
  }
}
function targetInside() {
  let best = null, bd = 99;
  for (const id in guests) { const a = guests[id], far = a.bed ? 38 : 30, d = aim(a.x, a.y) - (a.bed ? 8 : 0); if (!a.off && Math.hypot(a.x - hero.x, a.y - hero.y) < far && d < bd) { bd = d; best = { guest: id, x: a.x, y: a.y - (a.bed ? 32 : Art.tall(id)) }; } }
  const t = !best && Rooms.near(state, inside.id, hero.x - DEEP, hero.y - DEEP);
  return best || (t ? { thing: t, x: DEEP + t.x, y: DEEP + (t.wall ? 26 : t.y - 30) } : null);
}

// ---------- La canne d'Yvon : attendre que le bouchon plonge, puis tirer. Chaque raté rend la suite plus facile. ----------
const FLOAT = [306, 664];
function startFish(steps) { fish = { steps, miss: 0, msg: 'Attends que le bouchon plonge...' }; mode = 'fish'; cast(); }
function cast() { fish.t = 0; fish.bite = 1.6 + Math.random() * 2.4; }
const biting = () => fish.t >= fish.bite;
function pull() {
  if (fish.fight) return Gestes.reel();
  if (biting()) return Gestes.hook();
  fish.miss++; fish.msg = 'Trop tôt ! Laisse-le mordre.'; Sound.play('move'); cast();
}
const facing = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');

function openClock() {
  if (!Story.has(state, 'grelot')) return say([['', 'Tes poches sont vides. L\'arbre, sur la place, semble écouter.']]);
  if (state.cur.suit) return say([['', 'Pas maintenant. Lison te tient la main.']]);
  const options = [[12, 'Attendre midi'], [20, 'Attendre le soir, 20 h'], state.day < 3 ? [30, 'Dormir jusqu\'au matin'] : [24, 'Attendre la brume']]
    .filter(([h]) => h * 60 > state.min).map(([h, label]) => [label, () => wait(h * 60 - state.min)]);
  if (state.loop) options.push(['Revenir au premier jour', () => say([['', 'Faire tinter le grelot ? Le village oubliera tout. Tu garderas le carnet et les souvenirs.'],
    { ask: [['Revenir au premier jour.', [() => { setTimeout(goBack); return null; }]], ['Rester.', []]] }])]);
  menu = { options, index: 0 }; mode = 'clock'; Sound.play('ok');
}
function wait(minutes) { if (Cine.off) passTime(minutes); else Cine.lapse(minutes, () => passTime(minutes)); }
function passTime(minutes) {
  const result = Story.tick(state, minutes);
  if (result === 'fog') return fogArrives();
  lastHour = Math.floor(state.min / 60);
  placeActors(); seat(); save();
  if (result === 'dawn') return dawn();
  if (Cine.off) showCards([{ title: clockText(), lines: ['Le temps passe.'], bg: '#0c0a18', auto: 1 }]);
}
const dayText = () => (state.min < 1440 || state.day === 3 ? 'Jour ' : 'Nuit ') + state.day;
const hourText = h => `${Math.floor(h) % 24} h${h % 1 ? ' 30' : ''}`;
const clockText = () => `${Math.floor(state.min / 60) % 24} h ${String(Math.floor(state.min % 60)).padStart(2, '0')}`;

// ---------- Habitants ----------
const hidden = p => p === 'home' || p === 'gone';
function doorOf(id, place) {
  if (place === 'gone') return state.cur.trahi && (id === 'helene' || id === 'mathis') ? [972, 616] : [484, 88];
  const h = World.HOUSES.find(h => h.id === Story.lives(state, id));
  return [h.x, h.y + 8];
}
const DIRS = { etal: 'down', forge: 'right', place_o: 'left', place_a: 'left', rive_m: 'left', rive_n: 'left', banc: 'left', quai: 'left', ponton: 'left', tombe: 'up', place_n: 'right', porte: 'up', porte_b: 'up', porte_h: 'up', porte_m: 'up', porte_c: 'left', porte_f: 'up', porte_a: 'down', poulailler_a: 'right', poulailler_y: 'left', rive_a: 'left', lavoir_a: 'up', fournil: 'down', guet: 'up', marche: 'down', ronde: 'up',
  lavoir: 'right', lavoir_u: 'left', lavoir_f: 'up', rivage: 'left', barriere: 'down',  jardin: 'left', tombe_p: 'left', tombe_b: 'up', rive_u: 'left', seuil_h: 'down', seuil_f: 'up', tour_p: 'left', tour_s: 'right',  atelier_f: 'left', chantier: 'right', table_g: 'left', table_f: 'right', rive: 'left' };
const dirOf = (id, place) => id === 'mathis' && place === 'potager' && state.cur.parole ? 'up' : DIRS[place]; // Mathis regarde la barrière quand son père y est
function placeActors() {
  unstick();
  for (const id of IDS) {
    const place = Story.where(state, id), [x, y] = hidden(place) ? doorOf(id, place) : World.PLACES[place];
    actors[id] = { id, place, x, y, dir: dirOf(id, place) || 'down', walk: 0, path: null, visible: !hidden(place) };
  }
}
// ---------- Gestes de métier : ce que chacun tient en main, selon l'endroit ----------
const WORK = {
  maelle: { etal: 'pain' }, bastien: { forge: 'marteau', table_b: 'chope' }, tibere: { fin_tibere: 'luth', place_w: 'luth', table_t: 'luth', quai: 'luth' }, odile: { moulin: 'bol' }, anselme: { tour: 'balai' },
  lison: { clairiere: 'bocal', auberge_l: 'bocal' }, rosalie: { auberge: 'plateau', fin_rosalie: 'plateau' }, gaspard: { chantier: 'marteau', table_g: 'chope' }, mathis: { potager: 'bateau' }, sibylle: { soins: 'mortier' }, philemon: { perron: 'papier' },
  colombe: { atelier: 'linge', lavoir: 'linge' }, firmin: { porte_f: 'lettre', place_f: 'lettre' }, yvon: { rivage: 'canne' }, ursule: { lavoir_u: 'linge' }, basile: { place_b: 'fiole' }, nestor: { poulailler: 'seau' },
};
const BEAT = 1.15, STRIKE = 0.8; // trois coups de marteau, une pause
const strikes = (id, t = clock) => { const u = t + (id === 'gaspard' ? 0.6 : 0); return Math.floor(u / BEAT) % 4 < 3 && u % BEAT > STRIKE; };
// Qui a pris un parapluie. Firmin abrite sa sacoche, pas sa tête. Anselme n'en a pas : il dit qu'il fait beau.
const BROLLY = { odile: '#a070d0', colombe: '#f080a8', ursule: '#5890d0', sibylle: '#38a090', lison: '#f8c840', rosalie: '#60b060', philemon: '#505070', firmin: '#4878d0', maelle: '#f0a050' };
const dryUnder = id => !inside && BROLLY[id] && Story.rain(state) > 0.2 && !(id === 'lison' && state.cur.suit) ? Art.brolly(BROLLY[id]) : null;
const napping = id => id === 'anselme' && !!state.cur.dort && (state.cur.late || {}).dort === state.day && actors[id].place === 'tour'; // il dort contre la tour
function toolOf(id) {
  const a = actors[id], tool = a && !a.path && a.visible && WORK[id] && WORK[id][a.place], c = state.cur;
  if (!tool || napping(id) || (id === 'gaspard' && c.pardonne) || (id === 'mathis' && c.pardonne) || (id === 'lison' && (c.suit || c.sauvee || state.day !== 2)) || (id === 'yvon' && mode === 'fish') || dryUnder(id)) return null;
  return tool === 'marteau' && mode === 'dialog' ? null : tool; // on pose le marteau pour parler
}
function hammer(dt) {
  for (const [id, sound] of [['bastien', 'clank'], ['gaspard', 'toc']]) {
    if (toolOf(id) !== 'marteau' || !strikes(id) || strikes(id, clock - dt)) continue;
    const near = 1 - Math.hypot(actors[id].x - hero.x, actors[id].y - hero.y) / 330; if (near > 0) Sound.play(sound, near * near);
  }
}
// Qui n'a rien dans les mains flâne autour de sa place, et s'arrête quand tu approches.
const STROLL = new Set(['place_e', 'place_l', 'place_p', 'place_u', 'place_s', 'place_n', 'rive', 'lisiere', 'lisiere_l', 'jardin']);
function stroll(a, dt) {
  a.roam = false; if (!STROLL.has(a.place) || mode !== 'play' || Math.hypot(a.x - hero.x, a.y - hero.y) < 54) { a.goal = null; a.rest = 0; return false; }
  if ((a.rest = Math.max(0, (a.rest || 0) - dt)) > 0) return true;
  if (!a.goal) { const [x, y] = World.PLACES[a.place], gx = x + (Math.random() - 0.5) * 36, gy = y + (Math.random() - 0.5) * 16; if (outdoors(gx, gy) || outdoors((gx + a.x) / 2, (gy + a.y) / 2)) return false; a.goal = [gx, gy]; }
  const [x, y] = a.goal, d = Math.hypot(x - a.x, y - a.y), step = 24 * dt; if (d <= step) { a.goal = null; a.walk = 0; a.rest = 0.8 + Math.random() * 2.6; return true; }
  a.dir = facing(x - a.x, y - a.y); a.x += (x - a.x) / d * step; a.y += (y - a.y) / d * step; a.walk += dt * 4.4; return a.roam = true;
}
function moveActors(dt) {
  for (const id of IDS) {
    const a = actors[id], place = Story.where(state, id);
    if (id === 'lison' && state.cur.suit) { followHero(a, dt); continue; }
    if (hidden(place) && !a.visible) { a.place = place; continue; }
    if (place !== a.place) {
      if (!a.visible) { [a.x, a.y] = doorOf(id, a.place); a.visible = true; if (a.place !== 'gone') Vie.ajar(Story.lives(state, id)); }
      a.path = World.route([a.x, a.y], hidden(place) ? doorOf(id, place) : World.PLACES[place], cart()) || [];
      a.place = place;
    }
    if (id === 'lison' && !a.path && Gestes.hiding()) { Gestes.dodge(a, dt); continue; }
    if (!a.path) { if (!stroll(a, dt) && mode === 'play' && !a.goal && !a.rest) a.dir = Vie.glance(a, toolOf(id)) || dirOf(id, a.place) || a.dir; continue; }
    let step = NPC_SPEED * dt;
    while (a.path.length && step > 0) {
      const [tx, ty] = a.path[0], d = Math.hypot(tx - a.x, ty - a.y);
      if (d <= step) { a.x = tx; a.y = ty; a.path.shift(); step -= d; }
      else { a.dir = facing(tx - a.x, ty - a.y); a.x += (tx - a.x) / d * step; a.y += (ty - a.y) / d * step; step = 0; }
    }
    a.walk += dt * 7;
    if (place === 'home' && a.path.length && Math.hypot(a.path[a.path.length - 1][0] - a.x, a.path[a.path.length - 1][1] - a.y) < 26) Vie.ajar(Story.lives(state, id)); // on lui ouvre
    if (!a.path.length) { a.path = null; a.walk = 0; a.dir = dirOf(id, a.place) || 'down'; a.visible = !hidden(a.place); }
  }
}
// Au début du jeu, personne ne danse. À la fin, ne dansent que ceux que tu as réunis.
const COUPLES = [['maelle', 'bastien', s => s.keep.mem.fer], ['colombe', 'firmin', s => s.keep.joy.lettres], ['lison', 'nestor', s => s.keep.mem.lucioles]], dancing = () => COUPLES.filter(c => c[2](state));
function dance(dt) {
  if (!state.end || mode === 'dialog') return;
  dancing().forEach(([one, two], i) => {
    const [ax, ay] = World.PLACES['fin_' + one], [bx, by] = World.PLACES['fin_' + two], turn = clock * 1.1 + i * 2.1; // quatre mesures de valse par tour
    [[one, 1], [two, -1]].forEach(([id, side]) => { const a = actors[id], dx = Math.cos(turn) * side, dy = Math.sin(turn) * side; a.x = (ax + bx) / 2 + dx * 11; a.y = (ay + by) / 2 + dy * 7; a.dir = facing(-dx, -dy * 0.8); a.walk += dt * 4.2; a.dance = true; });
  });
}
function followHero(a, dt) {
  const p = trail[Math.max(0, trail.length - 14)];
  a.path = null; a.place = 'clairiere';
  if (!p) return;
  const d = Math.hypot(p[0] - a.x, p[1] - a.y);
  if (d < 1) { a.walk = 0; return; }
  const k = Math.min(1, PLAYER_SPEED * 1.2 * dt / d);
  a.dir = facing(p[0] - a.x, p[1] - a.y); a.x += (p[0] - a.x) * k; a.y += (p[1] - a.y) * k; a.walk += dt * 9;
}
function checkEvents() {
  for (const e of Story.EVENTS) {
    if (!e.cond(state)) continue;
    const a = actors[e.npc], others = [].concat(e.with || []).map(id => actors[id]);
    if (Math.hypot(a.x - hero.x, a.y - hero.y) > 62 || (others.length && [a, ...others].some(p => p.path))) continue;
    if (!Cine.off && !e.opened) return Cine.open([a, ...others, hero], () => { e.opened = true; checkEvents(); e.opened = false; }); // un plan pour planter le décor, puis la scène
    for (const p of [a, ...others]) Story.witness(state, p.id); // le carnet retient le rendez-vous
    if (others.length) a.dir = facing(others[0].x - a.x, others[0].y - a.y);
    for (const p of others) p.dir = facing(a.x - p.x, a.y - p.y);
    const child = state.cur.suit && actors.lison, steps = e.steps(state); say(steps); if (!dialog) return;
    const cast = [a, ...others, ...(child ? [child] : [])]; for (const p of cast.slice(1)) if (Math.abs(p.x - a.x) < 18 && Math.abs(p.y - a.y) < 46) sideBySide(p, a);
    return stepAside(cast.map(p => dialog.marks[p.id] || [p.x, p.y]));
  }
}

// ---------- Boucle ----------
// ---------- Placement : personne ne doit cacher qui parle ----------
const hides = (x, y, [ax, ay]) => Math.abs(x - ax) < 20 && y > ay - 4 && y - ay < 30;
const clearWay = (x0, y0, x, y) => [0.34, 0.67, 1].every(t => !wall(x0 + (x - x0) * t, y0 + (y - y0) * t));
// Le joueur s'écarte de deux pas ; `near` : il reste à portée de voix de cette personne.
function stepAside(cast, near) {
  if (!cast.some(a => hides(hero.x, hero.y, a))) return;
  let cost = 1e9;
  for (const [ax, ay] of cast) for (const [x, y] of [[ax - 24, hero.y], [ax + 24, hero.y], [ax - 24, ay + 6], [ax + 24, ay + 6], [ax + Math.max(-5, Math.min(5, hero.x - ax)), ay + 30.4]]) {
    const d = Math.hypot(x - hero.x, y - hero.y); if (d >= cost || cast.some(a => hides(x, y, a)) || !clearWay(hero.x, hero.y, x, y) || (near && Math.hypot(x - near.x, y - near.y) > TALK_RANGE - 0.5)) continue;
    cost = d; dialog.marks.hero = [x, y, near || { x: cast.reduce((s, a) => s + a[0], 0) / cast.length, y: ay }];
  }
}
// Deux personnes l'une derrière l'autre se mettent côte à côte.
function sideBySide(one, two, gap = 12) {
  if (Math.hypot(one.x - two.x, one.y - two.y) > 80) return;
  const s = one.x === two.x ? (hero.x > one.x ? -1 : 1) : Math.sign(one.x - two.x);
  for (const y of [(one.y + two.y) / 2, two.y, one.y]) for (const k of [s, -s]) {
    const x = (one.x + two.x) / 2, a = [x + k * gap, y, two], b = [x - k * gap, y, one]; if (!clearWay(one.x, one.y, a[0], y) || !clearWay(two.x, two.y, b[0], y)) continue;
    Object.assign(dialog.marks, { [one.id]: a, [two.id]: b }); return;
  }
}
function takeMarks(dt) {
  for (const id in dialog.marks) {
    const p = id === 'hero' ? hero : actors[id], [x, y, look] = dialog.marks[id], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), step = 66 * dt;
    if (d <= step) { p.x = x; p.y = y; delete dialog.marks[id]; const at = look && dialog.marks[look.id] || [look.x, look.y]; p.dir = facing(at[0] - x, at[1] - y); if (id === 'hero' && look.id && !look.path && !look.sit) look.dir = facing(x - look.x, y - look.y); } else { p.x += dx / d * step; p.y += dy / d * step; p.walk += dt * 6; if (id !== 'hero') p.dir = facing(dx, dy); }
  }
}
// Un coin accroche l'épaule : on glisse autour, au lieu de rester planté pour deux pixels.
function slip(dx, dy, v) {
  for (let s = 1; s <= 8; s++) for (const k of [s, -s]) {
    const x = hero.x + (dy ? k : 0), y = hero.y + (dx ? k : 0); if (wall(x, y) || wall(x + dx * 2, y + dy * 2)) continue;
    const step = Math.sign(k) * Math.min(v, s), nx = hero.x + (dy ? step : 0), ny = hero.y + (dx ? step : 0); if (wall(nx, ny)) continue;
    hero.x = nx; hero.y = ny; return;
  }
}
// La parole : chacun son débit (lettres par seconde), et un silence là où il y en aurait un.
const PACE = { anselme: 46, odile: 48, bastien: 47, gaspard: 46, sibylle: 52, tilleul: 34, philemon: 52, yvon: 60, ursule: 62, colombe: 64, basile: 66, nestor: 70, lison: 66, mathis: 56 }, HUSH = { ',': 0.07, ';': 0.1, ':': 0.1, '.': 0.14, '…': 0.3, '!': 0.15, '?': 0.17 };
function speak(d, dt) {
  const words = d.page.join(''), before = Math.floor(d.shown), id = SPEAKER[d.who]; if (before >= words.length) { d.after = (d.after || 0) + dt * 60; return; }
  d.after = 0; if (!before) d.hush = 0; if (d.hush > 0) { d.hush -= dt; return; }
  let next = Math.min(words.length, d.shown + dt * (PACE[id] || 56)); for (let i = before; i < Math.floor(next); i++) if (HUSH[words[i]] && /[\s.«A-ZÀ-Ý]/.test(words[i + 1] || '')) { next = i + 1; d.hush = HUSH[words[i]]; break; }
  d.shown = next; const at = Math.floor(next); if (Math.floor(at / 3) > Math.floor(before / 3) && /[^\s.,;:!?…«»]/.test(words[at] || '')) { const stop = words.slice(at).search(/[.!?]/); Sound.play('voix', id, words[at].toLowerCase(), words[at + stop] === '?' && stop < 14 ? 1 - stop / 14 : 0); }
  if (before < 6 && next >= 6) readyNext(d);
}
function update(dt) {
  clock += dt; Gestes.tick(dt); Cine.tick(dt); Vie.tick(dt); Mains.tick(dt); if (hero.moving || mode !== 'play') hero.still = clock; if (mode === 'dialog') takeMarks(dt); if (fade) { fade.t += dt; if (fade.run && fade.t > 0.22) { const { run } = fade; fade.run = null; mode = 'play'; run(); } else if (fade.t > 0.5) fade = null; } bellRing = Math.max(0, bellRing - dt);
  if (mode !== 'card' && mode !== 'notebook') { moveBeasts(dt); if (mode !== 'title') moveCat(dt); }
  if (toasts.length && (toasts[0].age += dt) > 2.8) toasts.shift();
  if (mode === 'card') { Sound.rain(0); card.t += dt; if (card.list[0].auto && card.t > 0.9) nextCard(); return; }
  if (mode === 'dialog' && dialog.page) speak(dialog, dt);
  Sound.rain(mode === 'title' ? 0 : Math.max(Story.rain(state), 0.55 * Math.max(0, 1 - Math.hypot(hero.x - World.FALLS, hero.y - 90) / 120)) * (inside ? 0.3 : 1)); // l'averse, ou la cascade quand on s'en approche
  Sound.music(Cine.song() || (mode === 'title' ? 'titre' : state.end ? 'epilogue' : state.day === 3 ? 'village-3-' + (state.min < 11 * 60 ? 'matin' : state.min < 17 * 60 ? 'midi' : 'soir') : state.min >= 24 * 60 ? 'minuit' : state.min > 19 * 60 ? (state.cur.chante ? 'nuit-complete' : 'nuit') : 'village-' + state.day));
  if (mode === 'fish' && fish.fight) return Gestes.fight(dt);
  if (mode === 'fish') { fish.t += dt; if (fish.t > fish.bite + 1.1 + fish.miss * 0.5) { fish.miss++; fish.msg = 'Trop tard ! Quand il plonge, tire.'; cast(); } return; }
  if (mode !== 'play') return;
  if (Math.floor(clock * 2) !== Math.floor((clock - dt) * 2)) called = new Map(state.end ? [] : Story.shown(state).filter(l => l.next && l.next.now && l.who).sort((a, b) => !!a.mem - !!b.mem).map(l => [l.who, l.mem ? 'mem' : l.joy ? 'joy' : ''])); // une grande histoire passe devant

  let dx = 0, dy = 0;
  for (const code of held) { dx += MOVES[code][0]; dy += MOVES[code][1]; }
  dx = Math.sign(dx); dy = Math.sign(dy);
  hero.moving = !!(dx || dy);
  if (hero.moving) {
    Vie.stand(); const v = Math.min(5, PLAYER_SPEED * (state.cur.suit ? 0.6 : Vie.pace()) * dt) / Math.hypot(dx, dy); // au pas d'une petite fille, ou au trot ; jamais assez vite pour sauter une barrière
    if (!(dx && dy) || facing(dx, 0) !== hero.dir && facing(0, dy) !== hero.dir) hero.dir = dx ? facing(dx, 0) : facing(0, dy);
    const x0 = hero.x, y0 = hero.y;
    if (!wall(hero.x + dx * v, hero.y)) hero.x += dx * v;
    if (!wall(hero.x, hero.y + dy * v)) hero.y += dy * v;
    if (hero.x === x0 && hero.y === y0 && !(dx && dy)) slip(dx, dy, v);
    hero.walk += dt * 9 * Vie.pace();
    if (hero.x !== x0 || hero.y !== y0) { trail.push([hero.x, hero.y]); if (trail.length > 60) trail.shift(); }
    if (inside && hero.y > DEEP + Rooms.ROOMS[inside.id].h + 7) return leave();
  } else hero.walk = 0;

  if (!state.end && !state.cur.suit) { // la cloche suspend l'heure pendant qu'on ramène Lison
    const result = Story.tick(state, dt * 60 / SECONDS_PER_HOUR * Vie.rush());
    if (result === 'fog') return fogArrives();
    if (result === 'dawn') { lastHour = 6; placeActors(); seat(); save(); return dawn(); }
    const hour = Math.floor(state.min / 60);
    if (hour !== lastHour) { lastHour = hour; save(); Cine.hour(hour); if (state.cur.cloche && (hour >= 19 || hour === 12)) { Sound.play('bell'); bellRing = 3; } if (mode !== 'play') return; }
  } else if (state.cur.suit ? Gestes.tolls(dt) : Math.floor(clock / 7) !== Math.floor((clock - dt) / 7)) { Sound.play('bell'); bellRing = 3; }
  if (inside) moveGuests(dt); else Gestes.moveHens(dt); moveActors(dt * Vie.hurry()); dance(dt); hammer(dt); pickChatter(dt);
  if (!state.end) checkEvents();
}

// La carriole de Basile : sur la place, puis à la porte nord le dernier matin.
const cart = () => state.day < 3 || state.end ? World.CARTS[0] : state.min < 9 * 60 ? World.CARTS[1] : null;
const outdoors = (x, y) => World.blocked(x, y) || World.inCart(cart(), x, y);
function wall(x, y) { return inside ? Rooms.blocked(inside.id, x - DEEP, y - DEEP) : outdoors(x, y); }
// La carriole a pu arriver pendant la nuit, ou le village changer depuis la sauvegarde : on ne se réveille jamais dans un obstacle.
function unstick() { if (!inside && wall(hero.x, hero.y)) [hero.x, hero.y] = (World.route([hero.x, hero.y], World.PLACES.depart, cart()) || []).find(p => !wall(...p)) || World.PLACES.depart; }

// ---------- Affichage du monde ----------
function snapCamera() { [cam.x, cam.y] = view(); }
// Dehors, la caméra suit et s'arrête aux bords de la carte. Dedans, elle tient la pièce entière, et ne descend que si la boîte de dialogue cache quelqu'un.
function view() {
  const shot = Cine.view(); if (shot) return shot; const at = Mains.view(); if (at) return [clampCam(at[0] - VW / 2, World.W - VW), clampCam(at[1] - VH / 2, World.H - VH)];
  if (!inside) return [clampCam(hero.x - VW / 2 - (mode === 'ricochet' ? 104 : 0), World.W - VW), clampCam(gaze ? World.TREE.y - 200 : hero.y - VH / 2 - 10 + (mode === 'choeur' ? 24 : 0), World.H - VH)];
  const r = Rooms.ROOMS[inside.id]; return [DEEP + r.w / 2 - VW / 2, DEEP - 13 + (mode === 'dialog' ? Math.max(0, hero.y - DEEP - 116) : 0)];
}
const clampCam = (v, max) => Math.max(0, Math.min(max, v));
const AMBIENT = [[0, [76, 84, 180]], [4.4, [84, 92, 188]], [5.3, [168, 150, 214]], [6, [255, 214, 206]], [7.5, [255, 244, 226]], [9, [255, 255, 255]], [15.5, [255, 255, 244]], [18, [255, 206, 150]], [19.5, [178, 146, 214]], [21, [104, 112, 206]], [24, [76, 84, 180]], [28.4, [84, 92, 188]], [29.3, [168, 150, 214]], [30, [255, 214, 206]]];
function ambient() {
  const h = state.min / 60; let i = 0;
  while (i < AMBIENT.length - 2 && h > AMBIENT[i + 1][0]) i++;
  const [h0, a] = AMBIENT[i], [h1, b] = AMBIENT[i + 1], t = Math.max(0, Math.min(1, (h - h0) / (h1 - h0)));
  const wet = Story.rain(state);
  return a.map((v, j) => Math.round((v + (b[j] - v) * t) * (1 - wet * [0.34, 0.26, 0.1][j]) * (state.day === 3 && !state.end ? 1 - [0.14, 0.18, 0.04][j] * creep() : 1)));
}
// Le troisième jour, de 0 (l'aube, encore claire) à 1 (la nuit prise dans la brume).
const creep = () => Cine.front() ?? Math.max(0, Math.min(1, (state.min / 60 - 6) / 15));
function fogLevel() {
  if (state.end) return 0;
  const t = state.min / 1440, night = Math.max(0, Math.min(1, (state.min - 18 * 60) / 360));
  let f = state.day === 1 ? night * 0.12 : state.day === 2 ? 0.08 + night * 0.25 : 0.2 + (t - 0.25) * 0.5 + night * 0.3;
  if (state.day === 2) f += Story.rain(state) * 0.14; // la pluie voile le lointain
  if (state.day === 2 && state.min > 18.5 * 60) f = Math.max(f, 0.75 * Math.max(0, 1 - Math.hypot(hero.x - 830, hero.y - 660) / 230));
  return f;
}
const drawSprite = (g, img, x, y, ax, ay) => g.drawImage(img, Math.round(x - ax - cam.x), Math.round(y - ay - cam.y));
function shadow(g, x, y, r) { Art.ell(g, Math.round(x - cam.x), Math.round(y - cam.y), r, r * 0.42, 'rgba(18,12,22,.68)'); }
// Rend transparent ce qui cache le joueur.
function cover(g, x, y, w, h, draw) {
  const hides = hero.y < y && hero.y > y - h && Math.abs(hero.x - x) < w / 2 + 4 && mode !== 'title';
  if (hides) g.globalAlpha = 0.5;
  draw(); g.globalAlpha = 1;
}
const marching = id => mode === 'dialog' && !!dialog.marks[id];
function drawPerson(g, id, p, moving) {
  shadow(g, p.x, p.y, 7);
  const pose = moving ? Math.floor(p.walk * 2) % 8 : (clock * 0.9 + p.x) % 3.4 < 0.14 ? 10 : (clock * 0.7 + p.y * 0.1) % 1 < 0.5 ? 8 : 9;
  const since = p.act ? clock - p.act.t : 9, what = since < 2.4 && p.act.what;
  const x = Math.round(p.x - cam.x + (what === 'tremble' ? Math.sin(clock * 40) * 0.9 : 0)), y = Math.round(p.y - cam.y - (what === 'saut' && since < 0.9 ? Math.abs(Math.sin(since / 0.3 * Math.PI)) * 6 : 0));
  const over = y - Art.tall(id), shelter = id !== 'hero' && dryUnder(id), up = shelter && id !== 'firmin' ? 9 : 0;
  if (Art.emotes[what]) g.drawImage(Art.emotes[what], x - 6, over - 13 - up - Math.round(Math.min(1, since * 6) * 2));
  if (id === 'hero' && Vie.ghost) return Vie.drawGhost(g, x, y, p.dir, moving ? pose : 8);
  if (id === 'hero' && Vie.bowl() && mode !== 'cine') { const Y = y - (moving && pose % 4 > 0 && pose % 4 < 3 ? 1 : 0); if (p.dir === 'up') Vie.drawBowl(g, x, Y, 'up'); g.drawImage(Art.haul(p.dir, moving ? pose % 8 : 'rest', 'bol'), x - Art.CW / 2, y - Art.CH + 2); if (p.dir !== 'up') Vie.drawBowl(g, x, Y, p.dir); return; }
  if (id === 'hero' && Vie.load) { g.drawImage(Art.haul(p.dir, moving ? pose : 'rest'), x - Art.CW / 2, y - Art.CH + 2); return Vie.drawLoad(g, x, y - (moving && pose % 4 > 0 && pose % 4 < 3 ? 1 : 0)); }
  const look = id === 'ursule' && state.keep.joy.lunettes ? 'ursule_nez' : id, cue = Mains.cast(id), sit = !moving && p.sit, own = !cue && !moving && id !== 'hero' && (p.home ? p.tool : toolOf(id)), frames = own && Art.gesture(look, own)[p.dir], tool = frames && own;
  const talk = mode === 'dialog' && dialog, act = talk ? moodOf(talk, id) : {}, says = talk && talk.page && SPEAKER[talk.who] === id && talk.shown < talk.page.join('').length;
  const spell = 5 + (id.length * 37 + id.charCodeAt(0)) % 5, idle = !moving && !talk && !tool && !shelter && (id !== 'hero' || clock - hero.still > 6) && (clock + id.charCodeAt(1)) % spell; // un tic toutes les cinq à dix secondes
  const beat = tool === 'marteau' ? strikes(id) : tool === 'luth' && !tuned() ? 0 : (clock * 1.3 + p.x * 0.07) % 1 > 0.5;
  const word = says ? Math.floor(talk.shown) : 0; let doing = cue || (!moving && (says || act.mood || act.pose) ? { pose: act.pose || (word % 40 > 12 ? Art.TALKS[look] : ''), mood: act.mood, open: says && word % 6 < 3, up: says && word % 24 > 12 } : idle !== false && idle < 1.5 ? { pose: 'tic', up: idle > 0.4 && idle < 0.7 || idle > 1 && idle < 1.25 } : null);
  if (!moving && !doing && (sit || p.pose || p.mood)) doing = { pose: p.pose || '', mood: p.mood, up: p.pose && (clock * 0.8 + p.x) % 1 > 0.6 };
  if (doing && !cue && sit) { doing.sit = 1; if (!doing.mood && !says && pose === 10) doing.mood = 'clos'; if (!says && pose === 9) doing.breath = 1; }
  if (napping(id)) doing = { pose: '', mood: 'clos', sit: 1, breath: pose === 9 ? 1 : 0 };
  if (doing && frames) { doing.tool = tool; doing.hit = +beat; doing.up = 0; }
  g.drawImage(doing ? Art.playing(look, p.dir, doing) : frames ? frames[+beat] : sprites[look][p.dir][pose], x - Art.CW / 2, y - Art.CH + 2);
  if (shelter) g.drawImage(shelter, x - 15 + (id === 'firmin' ? 9 : 0), over - 9 + (id === 'firmin' ? 14 : 0));
  if (frames) drawWork(g, id, tool, x, y, p.dir === 'left' ? -1 : 1, beat);
  if (called.has(id) && !p.path && mode === 'play' && !(id === 'lison' && Gestes.hiding())) { const sign = Art.signs[called.get(id)] || Art.bubble; g.drawImage(sign, x - 6, over - 2 - sign.height - up + Math.round(Math.sin(clock * 4 + p.x))); }
}

const tuned = () => !!(state.cur.corde_ok || state.cur.accord || (state.end && state.keep.mem.chant)); // sans corde, Tibère tient son luth et se tait
function drawWork(g, id, tool, x, y, s, beat) {
  if (id === 'bastien' && tool === 'marteau' && beat) { // étincelles sur l'enclume
    const t = clock % BEAT - STRIKE; if (t < 0.28) for (let i = 0; i < 9; i++) { const a = -0.3 - i * 0.32, d = 5 + t * (52 + i % 3 * 26); g.fillStyle = ['#fff8c0', '#ffc850', '#ff8838'][i % 3]; g.fillRect(Math.round(x + 17 + Math.cos(a) * d), Math.round(y - 15 + Math.sin(a) * d + t * t * 170), i % 3 ? 1 : 2, 1); }
  } else if (tool === 'canne') { // la ligne d'Yvon
    const x0 = x + s * 9, y0 = y - 15, x1 = x + s * 27, y1 = y - 29 + Math.round(Math.sin(clock * 1.5)), x2 = x + s * 36, y2 = y - 4 + Math.round(Math.sin(clock * 2.4) * 1.4), line = (xa, ya, xb, yb, col, sag) => { g.fillStyle = col; for (let i = 0; i <= 22; i++) { const t = i / 22; g.fillRect(Math.round(xa + (xb - xa) * t), Math.round(ya + (yb - ya) * t + Math.sin(t * Math.PI) * sag), 1, 1); } };
    line(x0, y0, x1, y1, '#6c4430', -2); line(x1, y1, x2, y2, '#f8ecd0', 3); g.fillStyle = '#90dcf8'; g.fillRect(x2 - 4, y2 + 2, 9, 1); g.fillStyle = '#ffffff'; g.fillRect(x2 - 1, y2, 3, 2); g.fillStyle = '#f04848'; g.fillRect(x2 - 1, y2 - 2, 3, 2);
  } else if (tool === 'luth' && tuned()) for (const k of [0, 0.5]) { // des notes s'en échappent
    const t = (clock * 0.45 + k) % 1; g.globalAlpha = Math.min(1, (1 - t) * 2); Art.text(g, '♪', x + 8 + Math.round(Math.sin(t * 9 + k * 6) * 4), y - 26 - Math.round(t * 22), k ? '#ffe890' : '#ffffff'); g.globalAlpha = 1;
  }
}
// La cinquième pierre, une fois qu'on n'en a plus besoin : une pousse de tilleul.
function drawSprout(g, p) {
  const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y), s = Math.round(Math.sin(clock * 1.6) * 0.7), R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  Art.ell(g, x, y - 1, 9, 3.4, '#5c3c30'); Art.ell(g, x, y - 2, 7, 2.4, '#84583c'); R(-4, -3, 2, 1, '#a87850'); R(2, -2, 2, 1, '#a87850');
  R(0, -11, 1, 9, '#386c38'); R(1, -11, 1, 9, '#1c3828'); for (const [d, h] of [[-1, 9], [1, 12]]) { Art.ell(g, x + d * 4 + s, y - h, 4, 2.6, '#1c3828'); Art.ell(g, x + d * 4 + s, y - h - 0.4, 3.2, 1.9, d < 0 ? '#58b048' : '#90d860'); }
}
function drawWorld(g) {
  const cx = Math.round(cam.x), cy = Math.round(cam.y), night = state.min > 18.4 * 60 || state.min < 6.8 * 60, near = (x, y, m = 90) => x > cx - m && x < cx + VW + m && y > cy - 10 && y < cy + VH + m + 90;
  g.drawImage(land.water[Math.floor(clock * 5) % 8], land.box.x - cx, land.box.y - cy);
  g.drawImage(land.img, cx, cy, VW, VH, 0, 0, VW, VH);
  for (const [x, y, ph] of land.glints) { const s = Math.sin(clock * 1.8 + ph * 3); if (s > 0.8 && near(x, y, 4)) { const n = s > 0.93 ? 2 : 1; g.fillStyle = '#ffffff'; g.fillRect(x - cx - n, y - cy, n * 2 + 1, 1); g.fillRect(x - cx, y - cy - n, 1, n * 2 + 1); } }
  for (const [x, y, ph, kind] of land.flowers) if (near(x, y, 8)) g.drawImage(Art.flower[kind][Math.floor(clock * 3 + ph) % 4], x - cx - 4, y - cy - 9);

  drawFalls(g);
  drawMoon(g);
  drawPuddles(g);
  drawFallen(g); Vie.ground(g);
  if (creeping()) drawCreep(g, 0.62); // elle rampe au sol, sous les pieds et derrière les murs
  if (state.end ? state.keep.joy.bateau : state.cur.flotte) { // le bateau de Mathis
    const x = Math.round(306 + Cine.sail() * 48 + Math.sin(clock * 0.13) * 18 - cam.x), y = Math.round(640 + Math.sin(clock * 0.21) * 5 + Math.sin(clock * 2) * 0.7 - cam.y); g.fillStyle = '#90dcf8'; g.fillRect(x - 7, y + 1, 15, 1); g.drawImage(Art.boat, x - 6, y - 8);
  }
  const list = [];
  for (const [i, t] of World.TREES.entries()) if (near(t.x, t.y)) list.push([t.y, () => { const s = Art.trees[t.v]; cover(g, t.x, t.y - 8, 50, 62, () => Vie.lean(g, s.img, t.x, t.y, s.ax, s.ay, Vie.bend('t' + i, t.x, 3))); }]);
  for (const [i, b] of World.BUSHES.entries()) if (near(b.x, b.y)) list.push([b.y, () => { const s = Art.bushes[b.v]; Vie.lean(g, s.img, b.x, b.y, s.ax, s.ay, Vie.bend('b' + i, b.x, 1.7)); }]);
  for (const p of World.PROPS) if (!p.gone && near(p.x, p.y)) { const s = Art.props[Gestes.dark(p) ? 'lamp_off' : p.bare ? 'linge_nu' : p.kind]; if (p.fin && state.end) list.push([p.y, () => drawSprout(g, p)]); else list.push([p.y, () => { if (p.hw) shadow(g, p.x + 1, p.y - 1, s.ax * 0.9); drawSprite(g, s.frames[s.sway ? Math.floor(clock * 2.6 + p.x * 0.07) % 4 : 0], p.x + Vie.nudge(p), p.y, s.ax, s.ay); }]); }
  for (const h of World.HOUSES) if (near(h.x, h.y)) list.push([h.y, () => cover(g, h.x, h.y - 30, h.w, Art.houses[h.id].ay - 40, () => drawHouse(g, h, night))]);
  const T = World.TREE, tree = treeNow();
  list.push([T.y, () => { shadow(g, T.x, T.y - 2, 62); cover(g, T.x, T.y - 22, 180, 160, () => { Vie.lean(g, tree, T.x, T.y, 106, 186, Vie.bend('T', T.x, 3)); drawBuds(g); }); }]);
  const alone = Cine.empty(); if (mode !== 'title' && !alone) list.push([hero.y, () => drawPerson(g, 'hero', hero, hero.moving && mode === 'play' || marching('hero') || Cine.walking() || Mains.walking())]);
  if (!alone) for (const id of IDS) { const a = actors[id]; if (a && a.visible && near(a.x, a.y)) list.push([a.y, () => drawPerson(g, id, a, marching(id) || a.path || a.roam || clock - a.sneaks < 0.1 || (a.dance && mode !== 'dialog') || (state.cur.suit && id === 'lison' && a.walk))]); }
  if (cat.spot && mode !== 'title' && near(cat.x, cat.y, 16)) list.push([cat.y, () => drawCat(g)]);
  for (const p of Story.SPOTS) { const [x, y] = Gestes.at(p); if (p.kind !== 'chat' && near(x, y, 16) && p.cond(state)) list.push([y, () => drawSpot(g, p, x, y)]); }
  Vie.things(list, near); Cine.flowers(g, list); Mains.things(g, list); Gestes.drawFrogs(g, list, near); Gestes.drawMail(list, near); if (mode === 'ricochet') list.push([hero.y + 1, () => Gestes.drawSkip(g)]);
  const c = cart(); if (c && near(...c)) list.push([c[1], () => { shadow(g, c[0], c[1] - 1, 26); const s = Art.props.carriole; drawSprite(g, s.frames[0], c[0], c[1], s.ax, s.ay); }]);
  if (mode === 'fish') list.push([FLOAT[1], () => fish.fight ? Gestes.drawFight(g) : drawFloat(g)]);
  for (const b of beasts) if (near(b.x, b.y, 16)) list.push([b.y, () => {
    const step = b.kind === 'hen' ? (b.goal ? Math.floor(clock * 8) % 2 * 2 : Math.sin(clock * 2 + b.phase * 5) > 0.5 ? 1 : 0) : 0, img = Art[b.kind][b.dir][step];
    if (b.kind === 'hen') shadow(g, b.x, b.y, 6); else { g.fillStyle = '#90dcf8'; g.fillRect(Math.round(b.x - cx - 8 + Math.sin(clock * 3) * 1.5), Math.round(b.y - cy) + 1, 16, 1); }
    g.drawImage(img, Math.round(b.x - img.width / 2 - cam.x), Math.round(b.y - img.height + 2 - cam.y + (b.kind === 'duck' ? Math.sin(clock * 2 + b.phase) * 0.8 : 0)));
  }]);
  list.sort((a, b) => a[0] - b[0]).forEach(e => e[1](g));
  drawFalling(g); Vie.drawFront(g);
  drawSmoke(g);
  drawClouds(g);
  drawLight(g, night);
  drawMood(g);
  drawRays(g);
  drawRain(g);
  if (creeping()) drawCreep(g, (0.2 + 0.24 * creep()) * Cine.mist()); else drawFog(g);
  drawGarlands(g);
  drawBloom(g, night);
  drawButterflies(g);
  drawFireflies(g);
  Gestes.drawVeil(g);
  Gestes.drawSparks(g); Gestes.drawSong(g);
  drawChatter(g);
}
// La fête du troisième soir : des lampions entre les réverbères de la place. Prêts, même si personne ne danse.
const LAMPIONS = [[[368, 300], [462, 480]], [[462, 480], [594, 332]]].flatMap(([[ax, ay], [bx, by]]) => Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [ax + (bx - ax) * t, ay + (by - ay) * t + Math.sin(t * Math.PI) * 14, i]; }));
const party = () => state.day === 3 && (!state.end || !!state.vigil) && Cine.festive() > 0.05; // à l'épilogue, ils cacheraient les visages
const clearOf = (x, y) => { // 1 loin de tout visage, 0.15 juste devant
  let d = Math.hypot(x - hero.x, y + 6 - hero.y + 20);
  for (const id of IDS) { const a = actors[id]; if (a && a.visible) d = Math.min(d, Math.hypot(x - a.x, y + 6 - a.y + 20)); }
  return Math.max(0.15, Math.min(1, (d - 12) / 14));
};
function drawGarlands(g) {
  if (!party()) return;
  LAMPIONS.forEach(([x, y, i], n) => {
    const X = Math.round(x - cam.x), Y = Math.round(y - cam.y); if (X < -20 || X > VW + 20 || Y < -20 || Y > VH + 20) return;
    if (i < 10) { const [u, v] = LAMPIONS[n + 1]; g.fillStyle = '#403058'; for (let k = 0; k < 12; k++) g.fillRect(Math.round(X + (u - x) * k / 12), Math.round(Y + (v - y) * k / 12), 1, 1); }
    if (i % 10) { g.globalAlpha = clearOf(x, y) * Cine.festive(); g.drawImage(Art.lampion[n % 4], X - 6 + Math.round(Math.sin(clock * 1.6 + n) * 0.8), Y); g.globalAlpha = 1; }
  });
}
// ---------- Murmures : ce qu'on surprend en passant ----------
let chat = null, gaze = false; // gaze : la caméra regarde l'arbre en fleurs
function pickChatter(dt) {
  if (chat) {
    const [who, words] = chat.lines[chat.i], a = actors[who];
    if (!a.visible || a.path || Math.hypot(a.x - hero.x, a.y - hero.y) > 150) { chat = null; return; }
    if ((chat.t += dt) > 1.4 + words.length * 0.05 && ++chat.i && (chat.t = 0, chat.i >= chat.lines.length)) { quiet[chat.id] = clock + 14; chat = null; }
    return;
  }
  if (toasts.length) return; // une annonce à la fois
  for (const [id, [who, cond, lines]] of Story.CHATTER.entries()) {
    if ((quiet[id] || 0) > clock || !cond(state.cur, state) || !Object.entries(who).every(([n, p]) => actors[n].place === p && !actors[n].path && actors[n].visible && Math.hypot(actors[n].x - hero.x, actors[n].y - hero.y) < 110)) continue;
    chat = { id, lines, i: 0, t: 0 }; for (const n in who) Story.witness(state, n); return;
  }
}
const quiet = {};
function drawChatter(g) {
  if (!chat || mode !== 'play') return;
  const [who, words] = chat.lines[chat.i], a = actors[who], lines = Art.wrap(words, 150), w = Math.max(...lines.map(Art.textWidth)) + 12, h = lines.length * 10 + 6, box = promptBox();
  let y = Math.round(Math.max(3, a.y - cam.y - Art.tall(who) - 8 - h - (called.has(who) ? 10 : 0)));
  const left = Math.round(Math.max(3, Math.min(VW - w - 3, a.x - cam.x - w / 2)));
  if (box && left < box.x + box.w + 2 && left + w > box.x - 2 && y < box.y + 18 && y + h > box.y - 4) y = Math.max(3, Math.round(box.y) - h - 5); // au-dessus de l'invite « E »
  const x = Math.round(Math.max(y < 38 ? 112 : 3, Math.min(VW - w - 3, a.x - cam.x - w / 2))); // à droite de l'horloge
  g.globalAlpha = Math.min(1, chat.t * 5); g.fillStyle = 'rgba(20,16,48,.78)'; g.fillRect(x + 1, y, w - 2, h); g.fillRect(x, y + 1, w, h - 2);
  const tip = Math.round(Math.max(x + 4, Math.min(x + w - 5, a.x - cam.x))); g.fillRect(tip - 2, y + h, 5, 1); g.fillRect(tip - 1, y + h + 1, 3, 1); g.fillRect(tip, y + h + 2, 1, 1); // vers qui parle
  lines.forEach((l, i) => Art.text(g, l, x + 6, y + 4 + i * 10, '#fff4d8', null)); g.globalAlpha = 1;
}
function drawSpot(g, p, x, y) {
  if (p.kind === 'poule') return Gestes.drawHen(g, p);
  if (p.kind === 'ricochet') return Gestes.drawStones(g, x, y);
  if (p.kind !== 'herbe' || Mains.hides(p.id)) return; // réverbères et grenouilles se voient tout seuls
  const s = Math.sin(clock * 3 + x), px = Math.round(x - cam.x), py = Math.round(y - cam.y);
  Art.ell(g, px, py - 4, 9 + s, 7 + s, 'rgba(220,255,200,.22)'); drawSprite(g, Art.icons.herbe, x, y, 6, 8);
  if (s > 0.2) { g.fillStyle = '#ffffff'; g.fillRect(px + 4, py - 12, 1, 3); g.fillRect(px + 3, py - 11, 3, 1); }
}
function drawFloat(g) {
  const x = Math.round(FLOAT[0] - cam.x), down = biting(), y = Math.round(FLOAT[1] - cam.y + (down ? 4 : Math.sin(clock * 3))), hx = Math.round(hero.x - cam.x) - 6, hy = Math.round(hero.y - cam.y) - 18;
  g.fillStyle = '#f8ecd0'; for (let i = 0; i <= 40; i++) { const t = i / 40; g.fillRect(Math.round(hx + (x - hx) * t), Math.round(hy + (y - hy) * t + Math.sin(t * Math.PI) * 10), 1, 1); }
  g.fillStyle = '#90dcf8'; const r = down ? 9 + clock * 20 % 6 : 5; g.fillRect(x - r, y + 3, r * 2, 1); if (down) { g.fillRect(x - r + 3, y + 6, r * 2 - 6, 1); g.fillStyle = '#ffffff'; g.fillRect(x - 5, y - 4, 2, 2); g.fillRect(x + 4, y - 6, 2, 2); }
  if (!down) { Art.ell(g, x, y, 3, 3.4, '#20142c'); Art.ell(g, x, y, 2, 2.4, '#ffffff'); g.fillStyle = '#f04848'; g.fillRect(x - 2, y - 2, 4, 2); }
}
// ---------- Le chat : il fait sa tournée à pied quand on le regarde, et sans se presser ----------
const cat = { x: 0, y: 0, dir: 'left', spot: null, path: null, love: -9 };
function moveCat(dt) {
  const spot = Story.SPOTS.find(p => p.kind === 'chat' && p.cond(state)) || null, seen = (x, y) => Math.abs(x - cam.x - VW / 2) < VW / 2 + 16 && Math.abs(y - cam.y - VH / 2) < VH / 2 + 16;
  if (spot !== cat.spot) {
    const to = spot && World.SPOTS[spot.id], walk = cat.spot && spot && (seen(cat.x, cat.y) || seen(...to));
    cat.path = walk ? World.route([cat.x, cat.y], to, cart()) : null; if (spot && !cat.path) [cat.x, cat.y] = to;
    cat.spot = spot;
  }
  if (!cat.path) return;
  const [tx, ty] = cat.path[0], dx = tx - cat.x, dy = ty - cat.y, d = Math.hypot(dx, dy), v = 70 * dt;
  if (Math.abs(dx) > 1) cat.dir = dx > 0 ? 'right' : 'left';
  if (d > v) { cat.x += dx / d * v; cat.y += dy / d * v; } else { [cat.x, cat.y] = [tx, ty]; cat.path.shift(); if (!cat.path.length) cat.path = null; }
}
function drawCat(g) {
  const asleep = !cat.path && clock - cat.love > 3 && ['chat1', 'chat3'].includes(cat.spot.id), pose = cat.path ? 'marche' : asleep ? 'dort' : 'assis';
  const img = Art.cat[pose][cat.dir][Math.floor(clock * (cat.path ? 7 : asleep ? 0.7 : 1.1)) % 2], x = Math.round(cat.x - cam.x), y = Math.round(cat.y - cam.y);
  shadow(g, cat.x, cat.y, asleep ? 8 : 6); g.drawImage(img, x - (img.width >> 1), y - img.height + 2);
  if (clock - cat.love < 2.4) g.drawImage(Art.emotes.coeur, x - 6, y - 28 - Math.round(Math.min(1, (clock - cat.love) * 6) * 2));
  else if (asleep) { const t = clock * 0.35 % 1; g.globalAlpha = Math.min(1, (1 - t) * 2); Art.text(g, 'z', x + 6 + Math.round(Math.sin(t * 6) * 2), y - 14 - Math.round(t * 12), '#e8ecff'); g.globalAlpha = 1; }
}
// ---------- Petites bêtes : elles flânent autour de leur coin, sans effet sur le jeu ----------
const beasts = [['hen', 716, 482], ['hen', 734, 494], ['hen', 226, 482], ['hen', 244, 470], ['hen', 520, 636], ['duck', 150, 640], ['duck', 176, 654], ['duck', 236, 676]]
  .map(([kind, x, y], i) => ({ kind, x, y, hx: x, hy: y, dir: i % 2 ? 'left' : 'right', rest: i * 0.7, phase: i, goal: null }));
function moveBeasts(dt) {
  if (state.min > 20.5 * 60 && !state.end) return; // elles dorment
  for (const b of beasts) {
    const scared = b.kind === 'hen' && mode === 'play' && hero.moving && Math.hypot(b.x - hero.x, b.y - hero.y) < 20;
    if (scared) b.goal = [b.x + (b.x - hero.x) * 2, b.y + (b.y - hero.y) * 2];
    if (!b.goal) { if ((b.rest -= dt) < 0) { const a = Math.random() * 6.28, r = Math.random() * 26; b.goal = [b.hx + Math.cos(a) * r, b.hy + Math.sin(a) * r * 0.6]; } continue; }
    const dx = b.goal[0] - b.x, dy = b.goal[1] - b.y, d = Math.hypot(dx, dy), v = (scared ? 90 : b.kind === 'hen' ? 26 : 9) * dt, x = b.x + dx / d * v, y = b.y + dy / d * v;
    if (d < 2 || (b.kind === 'hen' ? World.blocked(x, y) : World.lakeDist(x, y) > -16)) { b.goal = null; b.rest = 0.6 + Math.random() * 3; continue; }
    b.dir = dx > 0 ? 'right' : 'left'; b.x = x; b.y = y;
  }
}
// ---------- L'averse du deuxième jour, ses flaques, et la lumière du matin ----------
const mod = (v, m) => ((v % m) + m) % m;
const PUDDLES = []; for (let i = 0; i < 1600 && PUDDLES.length < 30; i++) { const x = 60 + World.hash(i, 31) * (World.W - 120), y = 110 + World.hash(i, 32) * (World.H - 160); if (World.pathDist(x, y) < -4 && !World.blocked(x, y) && World.lakeDist(x, y) > 14 && Math.hypot(x - World.TREE.x, y - World.TREE.y) > 50 && PUDDLES.every(p => Math.hypot(p[0] - x, p[1] - y) > 62)) PUDDLES.push([Math.round(x), Math.round(y), 7 + World.hash(i, 33) * 7]); }
function drawPuddles(g) {
  const k = state.end || state.day !== 2 || !state.loop ? 0 : Math.max(0, Math.min(1, (state.min - 6.5 * 60) / 300, (21.5 * 60 - state.min) / 150)); if (!k) return;
  for (const [px, py, size] of PUDDLES) {
    const x = Math.round(px - cam.x), y = Math.round(py - cam.y), rx = size * Math.sqrt(k); if (x < -20 || x > VW + 20 || y < -12 || y > VH + 12 || rx < 2) continue;
    Art.ell(g, x, y, rx + 1, rx * 0.42 + 1, 'rgba(64,44,60,.4)'); Art.ell(g, x + rx * 0.45, y + 1, rx * 0.8, rx * 0.34, '#7c8cac'); Art.ell(g, x, y, rx, rx * 0.4, '#7c8cac'); Art.ell(g, x - rx * 0.1, y - rx * 0.08, rx * 0.75, rx * 0.24, '#a4b4cc'); g.fillStyle = '#e4ecf4'; g.fillRect(Math.round(x - rx * 0.5), Math.round(y - rx * 0.16), Math.round(rx * 0.5), 1);
    if (Story.rain(state) > 0.2) ripple(g, x + Math.round(Math.sin(px) * rx * 0.4), y, mod(clock * 1.6 + px, 1));
  }
}
function ripple(g, x, y, t) { const r = 1 + t * 5; g.globalAlpha = 1 - t; g.fillStyle = '#e0f0ff'; for (let a = 0; a < 6.28; a += 0.5) g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.45), 1, 1); g.globalAlpha = 1; }
function drawRain(g) {
  const k = Story.rain(state); if (!k) return;
  for (let i = 0; i < 60 * k; i++) { // là où ça tombe
    const life = clock * 2.4 + World.hash(i, 41), slot = Math.floor(life), t = life - slot, x = mod(World.hash(i, slot) * VW - cam.x, VW), y = mod(World.hash(slot, i + 7) * VH - cam.y, VH);
    if (World.lakeDist(x + cam.x, y + cam.y) < -4 && !World.onPier(x + cam.x, y + cam.y)) { ripple(g, Math.round(x), Math.round(y), t); continue; }
    g.fillStyle = '#e0ecff'; g.globalAlpha = (1 - t) * 0.8; const X = Math.round(x), Y = Math.round(y); if (t < 0.35) g.fillRect(X, Y - 1, 1, 2); else { const h = t < 0.65 ? 2 : 1; g.fillRect(X - 2, Y - h, 1, 1); g.fillRect(X + 2, Y - h, 1, 1); g.fillRect(X - 1, Y, 3, 1); }
  }
  for (const [n, v, len, alpha, col] of [[70, 330, 5, 0.34, '#a8c0f0'], [60, 460, 8, 0.6, '#d8e8ff']]) { // deux profondeurs
    g.globalAlpha = alpha; g.fillStyle = col;
    for (let i = 0; i < n * k; i++) { const fall = clock * v + World.hash(i, n) * 999, x = Math.round(mod(World.hash(n, i) * VW * 3 - fall * 0.3 - cam.x, VW + 20) - 10), y = Math.round(mod(fall - cam.y, VH + 24) - 12); g.fillRect(x, y, 1, len >> 1); g.fillRect(x - 1, y + (len >> 1), 1, len - (len >> 1)); }
  }
  g.globalAlpha = 1;
}
function drawRays(g) { // le soleil passe entre les arbres : le matin, puis juste après l'averse
  const h = state.min / 60, bump = (a, b, c) => Math.max(0, Math.min((h - a) / (b - a), (c - h) / (c - b), 1)), after = state.day === 2 && state.loop ? bump(17.2, 17.9, 19) : 0, k = state.end ? h > 19.5 ? 0.25 : 0.8 : state.day === 1 ? Math.max(bump(5.6, 6.6, 9.8), 0.45 * bump(9, 10, 18.6)) : after; if (k <= 0) return;
  const lean = after ? -0.5 : 0.5; g.globalCompositeOperation = 'lighter'; g.fillStyle = after ? '#ffc878' : '#ffe8b0';
  for (let i = 0; i < 6; i++) {
    const w = 12 + World.hash(i, 51) * 26, x0 = mod(i * 92 + World.hash(i, 52) * 40 - cam.x * 0.8, VW + 240) - 120, glow = k * (after ? 1 : 1.7) * (0.1 + 0.035 * Math.sin(clock * 0.5 + i * 1.9));
    for (let y = 0; y < VH; y += 3) { g.globalAlpha = glow * (1 - y / VH * 0.75); const x = Math.round(x0 + (y - VH / 2) * lean); g.fillRect(x, y, Math.round(w), 3); g.fillRect(x + 4, y, Math.round(w) - 8, 3); }
  }
  for (let i = 0; i < 18; i++) { const t = mod(clock * 0.05 + World.hash(i, 53), 1), x = Math.round(mod(World.hash(i, 54) * VW * 2 + Math.sin(clock * 0.4 + i) * 9 - cam.x, VW)), y = Math.round(mod(World.hash(i, 55) * VH - t * 60 - cam.y, VH)); g.globalAlpha = k * 0.55 * Math.sin(t * Math.PI); g.fillRect(x, y, 1, 1); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
// L'humeur du jour, posée sur toute l'image : l'or du premier, le gris mouillé du deuxième, les couleurs qui s'en vont le troisième.
function drawMood(g) {
  const paint = (op, col, a) => { if (a <= 0.01) return; g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, VW, VH); }, h = state.min / 60, sun = Math.max(0, Math.min(1, (h - 6) / 1.5, (19 - h) / 1.5));
  if (state.end || state.day === 1) paint('soft-light', '#ffe060', 0.34 * sun);
  else if (state.day === 2) paint('saturation', '#808080', 0.42 * Story.rain(state));
  else paint('saturation', '#808080', 0.5 * creep());
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
// ---------- La brume du dernier jour : elle descend du nord et sort du bois, puis se referme sur le Tilleul ----------
const creeping = () => state.day === 3 && !state.end, CELL = 6, [creepCanvas, creep2d] = Art.mk(VW, VH), [maskCanvas, mask2d] = Art.mk(VW / CELL + 2, VH / CELL + 2);
// À quelle heure (de 0 à 1) la brume atteint ce point : tout de suite aux lisières, en dernier au pied de l'arbre.
function reach(x, y) {
  const T = World.TREE, dx = (x - T.x) / 780, dy = (y - T.y) / (y < T.y ? 370 : 480);
  return 1 - Math.min(1, Math.hypot(dx, dy)) - 0.16 * Math.max(0, Math.min(1, (x - 650) / 130)) * Math.max(0, Math.min(1, (y - 460) / 110));
}
let creepAt = -1;
function drawCreep(g, k) {
  if (creepAt !== clock) { // la nappe est la même sous les pieds et devant les yeux
    creepAt = clock; const { width: w, height: h } = maskCanvas, ox = Math.floor(cam.x / CELL), oy = Math.floor(cam.y / CELL), im = mask2d.createImageData(w, h), front = creep() * 1.12;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (ox + i) * CELL, y = (oy + j) * CELL, tongue = World.noise(x / 46 + clock * 0.05, y / 34 - clock * 0.03) * 0.3 - 0.15; let d = Math.max(0, Math.min(1, (front + tongue - reach(x, y)) / 0.26 + 0.35));
      d *= Cine.clearing(x, y) ?? 1 - 0.55 * Math.max(0, 1 - Math.hypot(x - hero.x, (y - hero.y + 12) * 1.3) / 46); // autour du grelot, elle s'écarte un peu
      im.data[(j * w + i) * 4 + 3] = d * 255;
    }
    mask2d.putImageData(im, 0, 0);
    const c = creep2d; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, VW, VH); c.fillStyle = 'rgba(206,202,232,.5)'; c.fillRect(0, 0, VW, VH);
    for (const [sx, sy, a] of [[9, 3, 1], [-6, 5, 0.8]]) { c.globalAlpha = a; const X = mod(clock * sx - cam.x, 256), Y = mod(clock * sy - cam.y, 256); for (let x = X - 256; x < VW; x += 256) for (let y = Y - 256; y < VH; y += 256) c.drawImage(Art.fog, Math.round(x), Math.round(y)); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.imageSmoothingEnabled = true; c.drawImage(maskCanvas, ox * CELL - cam.x, oy * CELL - cam.y, w * CELL, h * CELL);
  }
  g.globalAlpha = k; g.drawImage(creepCanvas, 0, 0); g.globalAlpha = 1;
}
function drawClouds(g) {
  if (state.min < 7 * 60 || state.min > 18 * 60 || (state.day === 3 && !state.end) || Story.rain(state) > 0.5) return;
  g.globalAlpha = 0.13;
  const s = 512, ox = (((clock * 7 - cam.x) % s) + s) % s, oy = (((clock * 3 - cam.y) % s) + s) % s;
  for (let x = ox - s; x < VW; x += s) for (let y = oy - s; y < VH; y += s) g.drawImage(Art.clouds, Math.round(x), Math.round(y), s, s);
  g.globalAlpha = 1;
}
// Feuilles du Tilleul : quelques-unes le premier jour, une pluie le dernier. À la fin, des pétales.
const LEAVES = [['#a4cc84', '#68a870'], ['#c0bc7c', '#94a068'], ['#d0ac6c', '#ac8458', '#80645c']], PETALS = ['#fffce0', '#fce88c'];
const leafInk = () => state.end ? PETALS : LEAVES[state.day - 1];
function drawFallen(g) {
  const n = state.end ? 110 : [12, 60, 190][state.day - 1], ink = leafInk(), T = World.TREE;
  if (Math.abs(T.x - cam.x - VW / 2) > VW / 2 + 130 || Math.abs(T.y - cam.y - VH / 2) > VH / 2 + 110) return;
  for (let i = 0; i < n; i++) { const a = World.hash(i, 7) * 6.2832, d = 0.24 + Math.sqrt(World.hash(i, 8)) * 0.78, x = Math.round(T.x + Math.cos(a) * d * 112 - cam.x), y = Math.round(T.y + 4 + Math.sin(a) * d * 78 - cam.y); g.fillStyle = 'rgba(40,24,64,.35)'; g.fillRect(x, y + 1, 3, 1); g.fillStyle = ink[i % ink.length]; g.fillRect(x, y, 2 + i % 2, 1); if (i % 3 === 0) g.fillRect(x + 1, y - 1, 1, 1); }
}
function drawFalling(g) {
  const n = state.end ? 26 : [3, 12, 30][state.day - 1], ink = leafInk(), T = World.TREE, wind = Cine.back() ? 9e3 - clock * 5 : clock; // quand l'heure remonte, les feuilles aussi
  for (let i = 0; i < n; i++) {
    const t = mod(wind * (0.09 + i % 5 * 0.012) + World.hash(i, 3), 1), x = Math.round(T.x - 96 + World.hash(i, 4 + Math.floor(wind * 0.1)) * 192 + Math.sin(t * 14 + i) * 7 + t * 10 - cam.x), y = Math.round(T.y - 110 + t * 150 - cam.y), flat = Math.sin(t * 28 + i) > 0;
    g.globalAlpha = Math.min(1, t * 6, (1 - t) * 6); g.fillStyle = ink[i % ink.length]; g.fillRect(x, y, flat ? 3 : 1, flat ? 1 : 2); g.globalAlpha = 1;
  }
}
function drawButterflies(g) {
  if (state.min < 8 * 60 || state.min > 18 * 60 || (state.day === 3 && !state.end) || Story.rain(state) > 0.1) return;
  for (let i = 0; i < 16; i++) {
    const f = land.flowers[i * 13 % land.flowers.length], t = clock * 0.7 + i * 9, x = Math.round(f[0] + Math.sin(t) * 16 + Math.sin(t * 2.3) * 6 - cam.x), y = Math.round(f[1] - 12 + Math.cos(t * 1.4) * 8 - cam.y), open = Math.sin(clock * 16 + i) > 0;
    const c = ['#fff8f0', '#ffe058', '#80c8ff', '#ff98c0'][i % 4]; g.fillStyle = '#381848'; g.fillRect(x, y - 1, 1, 4); g.fillStyle = c;
    if (open) { g.fillRect(x - 3, y - 2, 3, 3); g.fillRect(x + 1, y - 2, 3, 3); g.fillRect(x - 2, y + 1, 2, 1); g.fillRect(x + 1, y + 1, 2, 1); } else { g.fillRect(x - 1, y - 2, 1, 3); g.fillRect(x + 1, y - 2, 1, 3); }
  }
}
// Chacun s'endort à son heure. Le moulin attend quelqu'un, la mairie ne dort pas. La maison brûlée reste noire, tant qu'on n'y a pas rallumé la lampe.
const SLEEP = { boulangerie: 21, cabane: 21.5, poste: 22.5, atelier: 22.5, forge: 23 };
const lit = id => Cine.doused() ? false : id === 'ruine' ? !!(state.cur.pardonne || state.end) : !SLEEP[id] || state.min < SLEEP[id] * 60;
function drawHouse(g, h, night) {
  const a = Art.houses[Cine.house(h.id)]; drawSprite(g, a.img, h.x, h.y, a.ax, a.ay); Vie.door(g, h, a);
  if (night && lit(h.id)) for (const [lx, ly] of a.lights) { g.fillStyle = '#ffd870'; const x = Math.round(h.x + lx - cam.x), y = Math.round(h.y + ly - cam.y); g.fillRect(x - 5, y - 6, 4, 5); g.fillRect(x, y - 6, 5, 5); g.fillRect(x - 5, y, 4, 5); g.fillRect(x, y, 5, 5); }
  if (h.id === 'auberge') Mains.balcony(g, (dy, fixed) => g.drawImage(Art.balcony[fixed || (state.end ? state.keep.joy.clous : state.cur.balcon) ? 1 : 0], Math.round(h.x - 7 - cam.x), Math.round(h.y - 60 - cam.y) + dy));
  if (a.clock) { // l'horloge de la mairie donne la vraie heure
    const x = Math.round(h.x - cam.x) + a.clock[0], y = Math.round(h.y - cam.y) + a.clock[1]; if (night) { g.fillStyle = '#ffe9a0'; g.fillRect(x - 4, y - 4, 9, 9); }
    for (const [turn, len, col] of [[state.min / 60, 5, '#584868'], [state.min / 720, 3, '#a03460']]) for (let i = 0; i <= len; i++) { g.fillStyle = col; g.fillRect(x + Math.round(Math.sin(turn * 6.2832) * i), y - Math.round(Math.cos(turn * 6.2832) * i), 1, 1); }
  }
  if (h.id === 'tour') { g.save(); g.translate(Math.round(h.x - cam.x), Math.round(h.y - 94 - cam.y)); g.rotate(Mains.swing() ?? Math.sin(clock * 6) * 0.35 * Math.min(1, bellRing)); g.drawImage(Art.bell, -10, 1); g.restore(); }
  if (h.id === 'moulin') { const turn = state.end ? clock * 0.8 : 0.5; for (let i = 0; i < 4; i++) { g.save(); g.translate(Math.round(h.x - cam.x), Math.round(h.y - 84 - cam.y)); g.rotate(turn + i * Math.PI / 2); g.drawImage(Art.blade, -7, -47); g.restore(); } g.fillStyle = '#20142c'; g.fillRect(Math.round(h.x - cam.x) - 3, Math.round(h.y - 84 - cam.y) - 3, 6, 6); g.fillStyle = '#f0c850'; g.fillRect(Math.round(h.x - cam.x) - 2, Math.round(h.y - 84 - cam.y) - 2, 4, 4); }
}
function budSpots() { const keys = Object.keys(Story.MEMORIES); return Art.BUDS.map(([x, y], i) => ({ x: World.TREE.x - 106 + x, y: World.TREE.y - 186 + y, lit: !!state.keep.mem[keys[i]] && !Cine.hides(keys[i]) })); }
function drawBuds(g) {
  if (state.end) return;
  for (const b of budSpots()) {
    const x = Math.round(b.x - cam.x), y = Math.round(b.y - cam.y);
    Art.ell(g, x, y + 1, 4, 5, '#20142c'); Art.ell(g, x, y + 1, 3, 4, b.lit ? '#f8c848' : '#7c8c78');
    g.fillStyle = b.lit ? '#ffffff' : '#a4b49c'; g.fillRect(x - 1, y - 1, 1, 2);
  }
}
function drawSmoke(g) {
  const day = state.day, puffs = [];
  for (const h of World.HOUSES) { const s = Art.houses[h.id].smoke; if (s && (h.id === 'boulangerie' ? day < 3 || state.cur.adieu || state.end : state.min < 23 * 60)) puffs.push([h.x + s[0], h.y + s[1]]); }
  for (const [px, py] of puffs) for (let i = 0; i < 5; i++) {
    const t = (clock * 0.28 + i / 5) % 1; g.globalAlpha = (1 - t) * 0.55;
    Art.ell(g, Math.round(px + Math.sin(t * 5 + i) * 5 + t * 14 - cam.x), Math.round(py - t * 42 - cam.y), 3 + t * 6, 2.5 + t * 5, '#ece8f4');
  }
  g.globalAlpha = 1;
}
// Halo doux en douze paliers, mis en cache par couleur.
const halos = {};
function halo(col) {
  if (halos[col]) return halos[col];
  const [c, h] = Art.mk(128, 128);
  for (let i = 0; i < 12; i++) Art.ell(h, 64, 64, 64 * (1 - i / 13), 64 * (1 - i / 13), `rgba(${col},${0.035 + i * 0.006})`);
  return (halos[col] = c);
}
function drawLight(g, night) {
  const a = ambient(), L = light2d;
  L.globalCompositeOperation = 'source-over'; L.fillStyle = `rgb(${a})`; L.fillRect(0, 0, VW, VH);
  L.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, col, k = 1) => { L.globalAlpha = k; L.drawImage(halo(col), Math.round(x - cam.x - r), Math.round(y - cam.y - r * 0.85), Math.round(r * 2), Math.round(r * 1.7)); L.globalAlpha = 1; };
  if (night) {
    const flick = 1 + Math.sin(clock * 9) * 0.06, warm = '255,168,72';
    for (const p of World.PROPS) if (p.kind === 'lamp' && !Gestes.dark(p)) glow(p.x, p.y - 20, 58 * flick, warm);
    for (const h of World.HOUSES) if (lit(h.id)) for (const [x, y] of Art.houses[h.id].lights) glow(h.x + x, h.y + y + 6, 26, warm);
    for (const h of World.HOUSES) if (Art.houses[h.id].clock) { const [x, y] = Art.houses[h.id].clock; glow(h.x + x, h.y + y, 20, '255,244,214'); glow(h.x + x, h.y + y, 12, '255,244,214'); } // le cadran reste lisible
    glow(690, 466, 40 * flick, warm);
    if (party()) for (const [x, y, i] of LAMPIONS) if (i % 10 && i % 2) glow(x, y + 6, 30, warm);
    for (const id of ['odile', 'anselme', 'rosalie', 'philemon', 'helene']) if (actors[id] && actors[id].visible) glow(actors[id].x, actors[id].y - 8, 36 * flick, warm);
    if (mode !== 'title') glow(hero.x, hero.y - 10, 42, '150,170,220', 0.8);
    for (const [x, y, r] of Cine.lanterns()) glow(x, y, r * flick, warm);
    if (moon() > 0) for (let i = 0; i < 4; i++) glow(MOON[0], MOON[1] + i * 24, 44 - i * 5, '190,205,255', moon());
    if (state.min > 18 * 60) glow(World.CLEARING.x, World.CLEARING.y, 60, '170,220,90', 0.8);
  }
  const forge = Art.houses.forge.oven; if (state.day < 3 || state.min < 20 * 60) glow(765 + forge, 214, 34 + Math.sin(clock * 9) * 2, '255,120,40', night ? 1 : 0.5);
  if (!state.end) for (const b of budSpots()) if (b.lit) glow(b.x, b.y, 26 + Math.sin(clock * 2) * 3, '255,210,110');
  g.globalCompositeOperation = 'multiply'; g.drawImage(lightCanvas, 0, 0); g.globalCompositeOperation = 'source-over';
}
// La lumière qui bave autour des lanternes et des fenêtres, par-dessus la brume.
function drawBloom(g, night) {
  if (!night) return;
  const dusk = Math.min(1, Math.max(0, (state.min < 8 * 60 ? 6.8 * 60 - state.min : state.min - 18.4 * 60) / 70)), beat = 1 + Math.sin(clock * 9) * 0.04, warm = halo('255,168,72');
  const soft = (x, y, r, k) => { const X = x - cam.x, Y = y - cam.y; if (X < -r || Y < -r || X > VW + r || Y > VH + r) return; g.globalAlpha = k * dusk; g.drawImage(warm, Math.round(X - r), Math.round(Y - r), Math.round(r * 2), Math.round(r * 2)); };
  g.globalCompositeOperation = 'lighter';
  for (const p of World.PROPS) if (p.kind === 'lamp' && !Gestes.dark(p)) { soft(p.x, p.y - 31, 30 * beat, 0.5); soft(p.x, p.y - 31, 11, 0.7); }
  for (const h of World.HOUSES) if (lit(h.id)) for (const [x, y] of Art.houses[h.id].lights) soft(h.x + x, h.y + y, 15, 0.45);
  if (party()) for (const [x, y, i] of LAMPIONS) if (i % 10) soft(x, y + 6, 15, 0.5 * clearOf(x, y) * Cine.festive());
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
// La cascade du mur nord : des filets qui tombent, l'écume, la buée.
function drawFalls(g) {
  const base = World.cliffBase(World.FALLS), x0 = Math.round(World.FALLS - cam.x), y0 = Math.round(base - World.CLIFF_H - 1 - cam.y), h = World.CLIFF_H + 5; if (x0 < -40 || x0 > VW + 40 || y0 > VH || y0 < -h - 20) return;
  for (let i = -9; i <= 9; i += 1) for (let y = 0; y < h; y += 2) { const run = mod(y - clock * 70 - World.hash(i, 61) * 40 + (y < 5 ? i * i * 0.05 : 0), 20); g.fillStyle = run < 4 ? '#ecfff4' : run < 9 ? '#a4dcd0' : run < 15 ? '#58b0b0' : '#2c8490'; g.fillRect(x0 + i, y0 + y, 1, 2); }
  for (let i = 0; i < 9; i++) { const t = mod(clock * 1.3 + World.hash(i, 62), 1), x = x0 - 11 + i * 2.8; Art.ell(g, x, y0 + h + 1 - Math.sin(t * Math.PI) * 3, 3.2 - t, 2.4 - t * 0.6, i % 2 ? '#ffffff' : '#c8f0e4'); }
  for (let i = 0; i < 7; i++) { const t = mod(clock * 0.35 + World.hash(i, 63), 1); g.globalAlpha = 0.3 * Math.sin(t * Math.PI); Art.ell(g, x0 + (World.hash(i, 64) - 0.5) * 34, y0 + h - t * 20, 4 + t * 5, 2.5 + t * 3, '#e8f8ff'); }
  g.globalAlpha = 1;
}
// La lune sur le lac. Elle ne se lève pas quand la brume est épaisse.
const MOON = [232, 598], moon = () => state.end ? 0 : Math.max(0, Math.min(1, (state.min - 19.3 * 60) / 80)) * Math.max(0, 1 - fogLevel() * 2);
function drawMoon(g) {
  const k = moon(), x0 = MOON[0] - cam.x, y0 = MOON[1] - cam.y; if (k <= 0 || x0 < -60 || x0 > VW + 60 || y0 > VH + 20 || y0 < -110) return;
  for (let i = 0; i < 27; i++) { // un disque que l'eau découpe, puis sa traîne
    const y = i * 3, disc = i < 6 ? Math.sqrt(Math.max(0, 81 - (y - 8) ** 2)) : 0, w = disc || (3 + World.hash(i, 5) * 11) * (1 - i / 34) * (0.55 + 0.45 * Math.sin(clock * 1.7 + i * 2.3)), sway = Math.sin(clock * 1.2 + i * 0.9) * (disc ? 1 : 3);
    if (w < 1.5 || World.lakeDist(MOON[0] + sway, MOON[1] + y) > -8) continue;
    g.globalAlpha = k * (disc ? 0.95 : 0.75 - i * 0.015); g.fillStyle = disc ? '#fffbe8' : '#e8f0ff'; g.fillRect(Math.round(x0 + sway - w), Math.round(y0 + y), Math.round(w * 2), disc ? 2 : 1);
  }
  g.globalAlpha = 1;
}
function drawFog(g) {
  const f = fogLevel(); if (f <= 0.01) return;
  for (const [sx, sy, k] of [[9, 3, 1], [-6, 5, 0.7]]) {
    g.globalAlpha = Math.min(0.72, f * k);
    const ox = (((clock * sx - cam.x) % 256) + 256) % 256, oy = (((clock * sy - cam.y) % 256) + 256) % 256;
    for (let x = ox - 256; x < VW; x += 256) for (let y = oy - 256; y < VH; y += 256) g.drawImage(Art.fog, Math.round(x), Math.round(y));
  }
  g.globalAlpha = 1;
}
function drawFireflies(g) {
  const dot = (x, y, on, c1 = '#f8ff90', c2 = 'rgba(200,240,90,.35)') => { if (!on) return; x = Math.round(x - cam.x); y = Math.round(y - cam.y); g.fillStyle = c2; g.fillRect(x - 1, y, 4, 2); g.fillRect(x, y - 1, 2, 4); g.fillStyle = c1; g.fillRect(x, y, 2, 2); };
  if (state.min > 18.5 * 60) for (let i = 0; i < 22; i++) dot(830 + Math.sin(clock * 0.4 + i * 2.1) * (20 + i * 2), 640 + Math.cos(clock * 0.5 + i * 1.7) * (14 + i), Math.sin(clock * 2 + i * 1.3) > -0.3);
  if (state.end) for (let i = 0; i < 40; i++) { // pétales
    const t = (clock * 0.06 + i / 40) % 1; dot(370 + World.hash(i, 1) * 220 + Math.sin(t * 9 + i) * 12, 230 + World.hash(i, 2) * 60 + t * 190, true, '#fff4b0', 'rgba(248,216,96,.4)');
  }
}

// ---------- L'intérieur d'une maison ----------
const GLASS = [[6, '#f0b8a0'], [8, '#b8e0f4'], [16, '#a8d8f0'], [18.5, '#f0a868'], [20, '#5c5490'], [21, '#28285c']]; // la couleur des carreaux, selon l'heure
function drawRoom(g) {
  const id = inside.id, r = Rooms.ROOMS[id], X = Math.round(DEEP - cam.x), Y = Math.round(DEEP - cam.y), h = state.min / 60, day = Math.max(0, Math.min(1, (h - 5.6) / 1.4, (19.6 - h) / 1.6)) * (1 - Story.rain(state) * 0.7) * (creeping() ? 1 - creep() * 0.8 : 1), kind = t => typeof t.k === 'function' ? t.k(state) : t.k;
  const dark = Math.max(0, Math.min(1, Math.max((h - 17.4) / 3.2, (6.9 - h) / 0.9, Story.rain(state) * 0.3))), lit = dark > 0.16 || (creeping() && creep() > 0.5), moon = dark * (1 - Story.rain(state)) * (creeping() ? 0.35 : 1), burns = t => !!t.fire && t.fire(state);
  g.fillStyle = '#000000'; g.fillRect(0, 0, VW, VH);
  const s = Art.roomShell(id); g.drawImage(s.img, X - s.m, Y - s.m);
  if (dark > 0.05) roomShadows(g, r, X, Y, dark, r.things.filter(burns));
  const glows = [], flames = [], cool = [], list = [], wet = Story.rain(state), glass = h > 19 ? [...GLASS].reverse().find(([from]) => h >= from)[1] : wet > 0.1 ? '#8494b0' : creeping() && h > 9 ? '#c8c4dc' : [...GLASS].reverse().find(([from]) => h >= from)[1];
  for (const t of r.things) {
    if (t.on && !t.on(state)) continue;
    const k = kind(t), f = Art.furniture(id, t, k), x = X + t.x + Vie.jig(t), y = Y + t.y, put = () => g.drawImage(f.img, Math.round(x - f.ax), t.wall ? y : Math.round(y - f.ay));
    if (t.wall) {
      if (k === 'fenetre') { g.fillStyle = glass; for (const [px, py, w, wh] of Art.WINDOW.panes) g.fillRect(Math.round(x - f.ax) + 19 + px, y + 2 + py, w, wh); if (id === 'auberge' && h > 18.4) terrace(g, x, y); else if (h > 20.5 && !creeping()) { g.fillStyle = '#e8ecff'; g.fillRect(x - 6, y + 9, 1, 1); g.fillRect(x + 5, y + 7, 1, 1); } else if (creeping() && creep() > 0.4) for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(196,190,226,${0.34 * creep()})`; g.fillRect(x - 9 + Math.round(mod(clock * 2 + i * 7, 12)), y + 8 + i * 4, 7, 3); } g.fillStyle = 'rgba(255,255,255,.4)'; for (const [px, py] of Art.WINDOW.panes) g.fillRect(Math.round(x - f.ax) + 20 + px, y + 3 + py, 2, 1); if (wet > 0.1) for (const [px, py, w, wh] of Art.WINDOW.panes) for (let i = 0; i < 2; i++) { const run = mod(clock * (3 + i * 2) + World.hash(px + i, py) * wh, wh); g.fillRect(Math.round(x - f.ax) + 19 + px + Math.floor(World.hash(i, px) * w), y + 2 + py + Math.floor(run), 1, 2); } if (t.lamp === 1) glows.push([x, y + 22, 26]); }
      if (k === 'lanterne' && (!lit || (t.lit && !t.lit(state)))) { put(); g.fillStyle = 'rgba(40,24,64,.55)'; g.fillRect(x - 4, y + 9, 8, 9); continue; }
      put(); if (k === 'lanterne') { flame(g, x, y + 15, t.x); glows.push([x, y + 16, 60 + Math.sin(clock * 7 + t.x) * 2]); flames.push([x, y + 14]); } if (k === 'fenetre' && moon > 0.3) { moonbeam(g, x, Y + Rooms.WALL + 4, moon); cool.push([x + 8, Y + Rooms.WALL + 24]); } if (k === 'fenetre' && day > 0) sunbeam(g, x, Y + Rooms.WALL + 4, day, h);
      continue;
    }
    list.push([t.y, () => {
      if (!['bleu', 'valise', 'manteau'].includes(k)) { g.fillStyle = 'rgba(28,10,56,.3)'; const e = Rooms.FOOT[t.f || k]; if (e) g.fillRect(Math.round(x - e[0] + 1), y - 1, e[0] * 2 + 2, 3); }
      put();
      const who = t.of && guests[t.of] && guests[t.of].bed && t.of; if (who) drawSleeper(g, who, t, f, x, y);
      if (t.fire && t.fire(state)) hearthFire(g, x, y - 5, k);
      for (const [o, ox, oy] of Rooms.onTop(state, t).slice((t.top || []).length)) { const s = Art.small(o); g.drawImage(s.img, Math.round(x + ox - s.ax), Math.round(y + oy - s.ay)); } // la vaisselle du soir
      for (const [o, ox, oy] of Rooms.onTop(state, t)) if (o === 'bougie' && lit) flame(g, x + ox, y + oy - 8, t.x); else if (o === 'bol_plein' || o === 'theiere') steam(g, x + ox, y + oy - 5, t.x + ox, 0.5);
      if (burns(t) && k === 'cheminee') steam(g, x - 1, y - 24, t.x, 1);
    }]);
    if (burns(t)) { const f = flicker(t.x); glows.push([x, y - 8, 74 + f * 5], [x, y + 16, 46 + f * 4], [x, y + 26, (118 + f * 12) * dark]); }
    if (lit) for (const [o, ox, oy] of Rooms.onTop(state, t)) if (o === 'bougie') { glows.push([x + ox, y + oy - 4, 50 + Math.sin(clock * 11 + t.x) * 2]); flames.push([x + ox, y + oy - 8]); }
  }
  const floor = Rooms.lying(id, 'gaspard'); if (id === 'ruine' && guests.gaspard && guests.gaspard.bed) list.push([floor.y, () => { const c = Art.furniture(id, floor, 'manteau'), look = sprites.gaspard.down[10]; g.drawImage(look, 0, 6, Art.CW, 17, X + floor.x - 34, Y + floor.y - 20, Art.CW, 17); g.drawImage(c.img, X + floor.x - 22, Y + floor.y - 17); snore(g, X + floor.x - 14, Y + floor.y - 24); }]);
  for (const who in guests) { const a = guests[who]; if (!a.bed) list.push([a.y, () => drawPerson(g, who, a, !!a.path)]); }
  list.push([hero.y, () => drawPerson(g, 'hero', hero, hero.moving && mode === 'play' || marching('hero') || Mains.walking())]);
  Mains.things(g, list);
  list.sort((a, b) => a[0] - b[0]).forEach(e => e[1]()); Vie.drawBits(g);
  // La lumière : celle du dehors, réchauffée, puis chaque flamme.
  const L = light2d, warm = [255, 238, 214], a = ambient().map((v, i) => { const d = v * 0.5 + warm[i] * 0.46; return Math.round(d + ([112, 86, 124][i] - d) * dark * 0.86); }), lamp = halo('255,176,88');
  L.globalCompositeOperation = 'source-over'; L.fillStyle = `rgb(${a})`; L.fillRect(0, 0, VW, VH); L.globalCompositeOperation = 'lighter';
  for (const [x, y, k] of glows) { L.globalAlpha = 1 - day * 0.55; L.drawImage(lamp, Math.round(x - k), Math.round(y - k * 0.85), Math.round(k * 2), Math.round(k * 1.7)); } for (const [x, y] of cool) { L.globalAlpha = moon * 0.6; L.drawImage(halo('70,110,220'), Math.round(x - 30), Math.round(y - 34), 60, 72); } L.globalAlpha = 0.5; L.drawImage(halo('190,190,230'), Math.round(hero.x - cam.x - 40), Math.round(hero.y - cam.y - 44), 80, 68); L.globalAlpha = 1;
  g.globalCompositeOperation = 'multiply'; g.drawImage(lightCanvas, 0, 0); g.globalCompositeOperation = 'lighter';
  for (const t of r.things) if (burns(t) && dark > 0.1) { g.globalAlpha = (0.2 + flicker(t.x) * 0.04) * dark; g.drawImage(lamp, Math.round(X + t.x - 52), Math.round(Y + t.y - 34), 104, 76); }
  for (const [x, y] of flames) { g.globalAlpha = 0.5 - day * 0.25; g.drawImage(lamp, Math.round(x - 13), Math.round(y - 13), 26, 26); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (dark > 0.6) { for (const [i, [x, y]] of flames.entries()) if (i < 2) moth(g, x, y, i); drawMouse(g, r, X, Y); }
  if (creeping() && creep() > 0.55) for (let i = 0; i < 9; i++) { const t = mod(clock * 0.09 + i / 9, 1), k = (creep() - 0.55) * 2.2; Art.ell(g, X + r.door + (World.hash(i, 91) - 0.5) * (30 + t * 74), Y + r.h + 4 - t * 34, 9 + t * 10, 3 + t * 3, `rgba(206,200,232,${Math.sin(t * Math.PI) * 0.17 * k})`); } // la brume passe sous la porte
}
// ---------- Le soir dans les maisons ----------
const flicker = seed => Math.sin(clock * 9 + seed) * 0.5 + Math.sin(clock * 23 + seed * 3) * 0.3 + Math.sin(clock * 4.1 + seed) * 0.2; // de -1 à 1
// Le feu pousse les ombres des meubles et des gens sur le sol, et elles bougent avec lui.
function roomShadows(g, r, X, Y, dark, fires) {
  const cast = (x, y, w) => {
    const f = fires.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!f) return;
    const dx = x - f.x, dy = y - f.y + 14, d = Math.hypot(dx, dy) || 1, k = dark * Math.max(0, 1 - d / 210), long = 2.6 + d / 60 + flicker(f.x) * 0.35;
    for (let i = 1; i < 7; i++) Art.ell(g, X + x + dx / d * i * long, Y + y - 2 + dy / d * i * long * 0.7, w + i * 0.6, w * 0.36 + i * 0.35, `rgba(24,8,52,${k * (0.17 - i * 0.02)})`);
  };
  g.save(); g.beginPath(); g.rect(X + 9, Y + Rooms.WALL, r.w - 18, r.h - Rooms.WALL); g.clip();
  for (const t of r.things) { const e = !t.wall && (!t.on || t.on(state)) && Rooms.FOOT[t.f || t.k]; if (e && t.y > 92) cast(t.x, t.y - e[1] * 0.4, e[0] * 0.9); }
  for (const a of [...Object.values(guests).filter(a => !a.bed), hero]) cast(a.x - DEEP, a.y - DEEP, 6);
  g.restore();
}
function moonbeam(g, x, y, k) {
  for (const side of [0, 1]) for (let j = 0; j < 40; j++) { if (j > 17 && j < 21) continue; g.fillStyle = `rgba(150,184,255,${(0.42 - j * 0.008) * k})`; g.fillRect(Math.round(x - 12 + side * 12 + j * 0.45), y + 2 + j, 10, 1); }
}
// Par la fenêtre de l'auberge : la lanterne de la terrasse, ceux qui y sont attablés, le luth de Tibère.
function terrace(g, x, y) {
  const out = IDS.filter(id => /^table_/.test(actors[id].place) && !guests[id]), L = x - 9; if (!out.length && state.min < 22 * 60) return;
  g.fillStyle = '#48386c'; g.fillRect(L, y + 6, 18, 20); if (out.length) { Art.ell(g, x + 4, y + 11, 6, 5, '#8c5c5c'); Art.ell(g, x + 4, y + 11, 3.4, 3, '#e8a860'); Art.ell(g, x + 4, y + 11, 1.4, 1.4, '#fff0b8'); }
  out.slice(0, 3).forEach((id, i) => { const X = L + 3 + i * 6, bob = Math.sin(clock * (1.4 + i * 0.5) + i * 2) > 0.4 ? 1 : 0, up = Math.sin(clock * 0.7 + i * 2.6) > 0.86; Art.ell(g, X, y + 20 - bob, 2.6, 3, '#20143c'); g.fillStyle = '#20143c'; g.fillRect(X - 3, y + 23 - bob, 7, 4); if (up) g.fillRect(X + 3, y + 17, 2, 3); });
  const t = mod(clock, 13) / 3.4; if (t < 1 && out.length) { g.fillStyle = '#150c2c'; const X = Math.round(L - 4 + t * 26); Art.ell(g, X, y + 14, 3.4, 4, '#150c2c'); g.fillRect(X - 4, y + 18, 8, 9); } // quelqu'un passe
  if (out.includes('tibere') && tuned()) for (const k of [0, 0.5]) { const u = mod(clock * 0.3 + k, 1); g.globalAlpha = Math.sin(u * Math.PI) * 0.9; Art.text(g, '♪', x + 12 + Math.round(u * 20), y + 18 - Math.round(u * 16 + Math.sin(u * 9) * 2), '#ffe890'); g.globalAlpha = 1; }
}
function steam(g, x, y, seed, size) { for (let i = 0; i < 3; i++) { const t = mod(clock * 0.4 + i / 3 + World.hash(seed | 0, 5), 1); Art.ell(g, x + Math.sin(t * 7 + i * 2 + seed) * 2 * size, y - t * 13 * size - 1, (1 + t * 2.4) * size, (1 + t * 1.8) * size, `rgba(244,240,255,${Math.sin(t * Math.PI) * 0.3})`); } }
function moth(g, x, y, i) { const a = clock * (2.3 + i * 0.6) + i * 2, X = Math.round(x + Math.sin(a) * 9 + Math.sin(a * 2.7) * 4), Y = Math.round(y - 3 + Math.cos(a * 1.3) * 7); g.fillStyle = '#fff0d0'; g.fillRect(X, Y, 1, 1); if (Math.floor(clock * 14) % 2) { g.fillRect(X - 1, Y - 1, 1, 1); g.fillRect(X + 1, Y - 1, 1, 1); } }
// Dans une maison vide, quand plus rien ne bouge, une souris longe le mur.
function drawMouse(g, r, X, Y) {
  if (!mouse) { if (!Object.keys(guests).length && clock - hero.still > 2.5 && mod(clock, 6) < 0.05) mouse = { t: clock }; else return; }
  const t = (clock - mouse.t) / 3.4, u = t < 0.45 ? t : t < 0.62 ? 0.45 : t - 0.17, x = Math.round(X + 14 + u / 0.83 * (r.w / 2 - 44)), y = Y + r.h - 7, run = t < 0.45 || t > 0.62; if (t > 1) { mouse = null; return; }
  g.fillStyle = 'rgba(20,8,40,.4)'; g.fillRect(x - 4, y + 1, 8, 1); g.fillStyle = '#9c8c9c'; g.fillRect(x - 3, y - 2, 6, 3); g.fillRect(x + 3, y - 1, 2, 2); g.fillStyle = '#c8b8c4'; g.fillRect(x - 2, y - 3, 4, 1); g.fillStyle = '#f0a8b0'; g.fillRect(x + 1, y - 4 + (run ? 0 : -1), 2, 2); g.fillRect(x + 5, y, 1, 1); g.fillRect(x - 7 + (run && clock * 12 % 2 > 1 ? 1 : 0), y - 1, 4, 1); g.fillStyle = '#180c18'; g.fillRect(x + 3, y - 1, 1, 1);
}
// Le soleil dessine la croisée sur le sol, et de la poussière danse dedans.
function sunbeam(g, x, y, k, h) {
  const lean = Math.round((h - 12.5) * 2.4), col = h > 16.5 ? '255,176,96' : h < 8.5 ? '255,216,168' : '255,244,206';
  g.globalCompositeOperation = 'lighter';
  for (const side of [0, 1]) for (let j = 0; j < 30; j++) { if (j === 14 || j === 15) continue; g.fillStyle = `rgba(${col},${(0.24 - j * 0.0045) * k})`; g.fillRect(Math.round(x - 11 + side * 12 + j * lean / 30), y + 4 + j, 10, 1); }
  for (let i = 0; i < 7; i++) { const t = mod(clock * 0.05 + World.hash(i, 71), 1), px = x + (World.hash(i, 72) - 0.5) * 26 + lean * (1 - t) + Math.sin(clock + i * 2) * 3; g.fillStyle = `rgba(255,250,220,${Math.sin(t * Math.PI) * 0.6 * k})`; g.fillRect(Math.round(px), Math.round(y + 34 - t * 52), 1, 1); }
  g.globalCompositeOperation = 'source-over';
}
function flame(g, x, y, seed) {
  const s = Math.sin(clock * 13 + seed), o = Math.round(Math.sin(clock * 5 + seed) * 0.6); x = Math.round(x); y = Math.round(y);
  g.fillStyle = '#e8602c'; g.fillRect(x - 2 + o, y - 3, 4, 5); g.fillStyle = '#ffb040'; g.fillRect(x - 1 + o, y - 5 - (s > 0 ? 1 : 0), 2, 7); g.fillStyle = '#fff4b8'; g.fillRect(x - 1, y - 2, 2, 3);
}
function hearthFire(g, x, y, kind) {
  for (const [col, n, w, top] of [['#c83c24', 9, 11, 17], ['#f88830', 7, 8, 12], ['#ffe070', 5, 5, 7]]) for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, t = mod(clock * 1.7 + World.hash(i, top), 1); Art.ell(g, x + u * w + Math.sin(clock * 6 + i) * 0.8, y - 2 - t * top * (1 - u * u * 0.6), 2.6 * (1 - t * 0.75), 3 * (1 - t * 0.6), col); }
  if (kind === 'foyer') for (let i = 0; i < 5; i++) { const t = mod(clock * 0.8 + World.hash(i, 81), 1); g.fillStyle = t < 0.5 ? '#ffe890' : '#f87830'; g.fillRect(Math.round(x + (World.hash(i, 82) - 0.5) * 24 + Math.sin(t * 6 + i) * 3), Math.round(y - 12 - t * 26), 1, 1); }
}
// Au lit : la tête sur l'oreiller, les yeux fermés, et le couvre-lit par-dessus.
function drawSleeper(g, id, t, f, x, y) {
  const look = sprites[id].down[10], X = Math.round(x), Y = Math.round(y - f.ay);
  if (t.k === 'fauteuil') { g.drawImage(look, X - Art.CW / 2, y - Art.CH - 1); return snore(g, X + 9, y - 44); }
  const top = Art.CH - 2 - Art.tall(id), n = 23; g.drawImage(look, 0, top, Art.CW, n, X - Art.CW / 2, Y + 4, Art.CW, n); g.drawImage(f.quilt, X - f.ax, Y - (Math.sin(clock * 1.5 + x) > 0.3 ? 1 : 0)); snore(g, X + 11, Y + 6);
}
function snore(g, x, y) { for (let i = 0; i < 2; i++) { const t = mod(clock * 0.4 + i * 0.5, 1); g.globalAlpha = Math.sin(t * Math.PI) * 0.9; Art.text(g, 'z', x + t * 7 + Math.sin(t * 7) * 2, y - t * 12, '#d8e4ff'); } g.globalAlpha = 1; }

// ---------- Interface ----------
const GOLD = '#f8d870', PALE = '#b8c4e8';
const centered = (g, t, y, color, sh) => Art.text(g, t, (VW - Art.textWidth(t)) / 2, y, color, sh);
const bag = () => Object.keys(Story.ITEMS).filter(i => i !== 'grelot' && Story.has(state, i)).map(i => [i, state.cur.items[i] || 1]);
function drawHud(g) {
  if (state.end) return;
  if (inside) return mode === 'dialog' || mode === 'geste' ? null : drawStrip(g);
  Art.panel(g, 6, 6, 104, 30, 0.85);
  Art.text(g, dayText(), 14, 12, GOLD); const c = clockText(); Art.text(g, c, 102 - Art.textWidth(c), 12);
  for (let d = 0; d < 3; d++) { // trois jours, puis la brume
    const x = 14 + d * 30, done = d + 1 < state.day ? 1 : d + 1 > state.day ? 0 : Math.min(1, (state.min - Story.DAWN) / (d < 2 ? 1440 : 1080));
    g.fillStyle = '#141838'; g.fillRect(x, 25, 28, 5); g.fillStyle = ['#78d068', '#f0b848', '#e86868'][d]; g.fillRect(x, 26, Math.round(28 * done), 3);
  }
  const items = bag();
  if (items.length) { const w = items.length * 17 + 9; Art.panel(g, VW - w - 6, 6, w, 20, 0.85); items.forEach(([i, n], k) => { const x = VW - w + k * 17; g.drawImage(Art.icons[i], x, 11); if (n > 1) Art.text(g, String(n), x + 10, 16, GOLD); }); }
}
// À l'intérieur, l'heure et le sac se font petits, en bas, dans le noir.
function drawStrip(g) {
  const y = VH - 17, items = bag(), c = clockText(), w = 104; Art.panel(g, 4, y, w, 14, 0.9); Art.text(g, dayText(), 11, y + 4, GOLD); Art.text(g, c, 4 + w - 7 - Art.textWidth(c), y + 4);
  if (items.length) { const W = items.length * 17 + 8; Art.panel(g, VW - W - 4, y - 5, W, 19, 0.9); items.forEach(([i, n], k) => { const x = VW - W + k * 17; g.drawImage(Art.icons[i], x, y - 1); if (n > 1) Art.text(g, String(n), x + 10, y + 4, GOLD); }); }
}
function promptBox() {
  const t = mode === 'play' && target(); if (!t) return null;
  const label = t.vie ? t.label : t.npc ? 'Parler' : t.spot ? t.spot.label : t.house ? (Rooms.closed(state, t.house) ? 'Frapper' : 'Entrer') : t.guest ? (guests[t.guest].bed ? 'Regarder' : 'Parler') : t.thing ? 'Regarder' : t.tree ? 'Écouter' : 'Lire', w = Art.textWidth(Manette.keyed('E') + ' ' + label) + 12;
  return { label, w, x: Math.round(Math.max(2, Math.min(VW - w - 2, t.x - cam.x - w / 2))), y: Math.max(inside ? 6 : 40, t.y - cam.y - 14) };
}
function drawPrompt(g) {
  const box = promptBox(); if (!box) return;
  const { label, w, x } = box, y = Math.round(box.y + Math.sin(clock * 4));
  Art.panel(g, x, y, w, 16, 0.9); Art.text(g, label, Art.text(g, Manette.keyed('E') + ' ', x + 6, y + 5, GOLD), y + 5);
}
// Une lettre arrive comme on la dit : elle saute quand on rit, tombe quand on pleure, tremble quand on a peur. Puis elle se pose.
function letter(mood, age, n) {
  if (mood === 'peur' && age < 46) return [0, World.hash(n, Math.floor(clock * 14)) > 0.8 ? 1 : 0];
  if (mood === 'colere' && age < 7) return [Math.round(Math.sin(clock * 60 + n * 2)), 0];
  if (mood === 'rire' || mood === 'joie') return [0, age < 9 ? -Math.round(Math.sin(age / 9 * Math.PI) * (mood === 'rire' ? 3 : 2)) : 0];
  if (mood === 'surprise') return [0, age < 6 ? -Math.round((1 - age / 6) * 4) : 0];
  if (mood === 'peine' || mood === 'triste') return [0, age < 8 ? -Math.round((1 - age / 8) * 2) : 0];
  return [0, age < 2 ? 1 : 0];
}
function drawWords(g, d, y) {
  const mood = d.who && d.face ? d.face.who[1] : '', typed = Math.floor(d.shown); let n = 0;
  d.page.forEach((line, i) => {
    let x = 20; const loud = [...line.matchAll(/[A-ZÀ-Ý]{4,}/g)].map(m => [m.index, m.index + m[0].length]);
    for (let j = 0; j < line.length && n < typed; j++, n++) { const age = d.shown - n + (d.after || 0), cry = d.who && loud.some(([a, b]) => j >= a && j < b), [dx, dy] = cry ? [0, Math.round(Math.sin(clock * 24 + j * 1.3) * (age < 40 ? 1.4 : 0))] : letter(mood, age, n); Art.text(g, line[j], x + dx, y + i * 14 + dy, cry ? '#ffd060' : d.who ? '#ffffff' : PALE); x += Art.textWidth(line[j]); }
    if (n >= typed) n = 1e9;
  });
}
function drawDialog(g) {
  const d = dialog, h = 58, y = VH - h - 6, right = d.face && hero.x - cam.x < 84; // au bord gauche de la carte, le portrait passe à droite pour ne pas cacher le héros
  const k = Math.min(1, (clock - d.born) / 0.2); if (k < 1) { // un trait qui s'étire, puis s'ouvre
    const w = Math.round((VW - 16) * Math.min(1, k * 2)), oh = Math.max(2, Math.round(h * Math.max(0, k * 2 - 1))); if (oh < 8) { g.fillStyle = '#20142c'; g.fillRect((VW - w) / 2, y + (h - oh) / 2 - 1, w, oh + 2); g.fillStyle = '#f8e8b0'; g.fillRect((VW - w) / 2 + 1, y + (h - oh) / 2, w - 2, oh); } else Art.panel(g, 8, Math.round(y + (h - oh) / 2), VW - 16, oh, 0.8); return;
  }
  if (d.page) {
    if (d.face) { g.save(); if (right) { g.translate(VW, 0); g.scale(-1, 1); } const t = clock - d.faceAt, mood = d.face.who[1], jolt = mood === 'surprise' && t < 0.24 ? -Math.sin(t / 0.24 * Math.PI) * 3 : mood === 'rire' && t < 0.7 ? -Math.abs(Math.sin(t * 13)) * 2 : 0, shake = (mood === 'peur' && t < 0.9) || (mood === 'colere' && t < 0.35) ? Math.sin(clock * 46) : 0;
      const px = 8 + Math.round(shake - (d.enters && t < 0.14 ? (1 - t / 0.14) * 16 : 0)), py = y + 2 - d.face.height + Math.round(jolt), put = img => img && g.drawImage(img, px, py), words = d.page.join(''), at = Math.floor(d.shown), blink = (clock + d.face.who[0].length * 0.7) % 3.3 < 0.13, talk = at < words.length && Math.floor(d.shown / 5) % 2 && /[^\s.,;:!?…«»]/.test(words[at]);
      if (!Peintures.face(g, d.face.who, 8, y + 2 - d.face.height, d.face.width, d.face.height)) { put(d.face); if (mood !== 'rire' && mood !== 'clos' && blink) put(Art.facePart(d.face, 'yeux')); if (talk) put(Art.facePart(d.face, 'bouche')); } g.restore(); }
    Art.panel(g, 8, y, VW - 16, h, 0.84);
    if (d.who) { const w = Art.textWidth(d.who) + 16, x = right ? VW - 72 - w : d.face ? 72 : 14; Art.panel(g, x, y - 12, w, 17, 1); Art.text(g, d.who, x + 8, y - 7, GOLD); }
    drawWords(g, d, y + 12);
    if (d.shown >= d.page.join('').length && !d.ask && Math.sin(clock * 6) > -0.3) { g.fillStyle = GOLD; for (let i = 0; i < 4; i++) g.fillRect(VW - 26 + i, y + h - 13 + i, 8 - i * 2, 1); }
  }
  if (d.ask) {
    const w = Math.max(...d.ask.options.map(o => Art.textWidth(o[0]))) + 34, oh = d.ask.options.length * 14 + 14, oy = d.page ? y - oh - 4 : VH - oh - 6;
    drawMenu(g, d.ask.options, d.ask.index, right ? 12 : VW - w - 12, oy, w, oh);
  }
}
function drawMenu(g, options, index, x, y, w, h) {
  Art.panel(g, x, y, w, h, 0.97);
  options.forEach((o, i) => { const on = i === index, Y = y + 10 + i * 14;
    if (on) { for (let k = 0; k < w - 12; k++) { g.fillStyle = `rgba(255,224,136,${(0.3 * (1 - k / (w - 12))).toFixed(3)})`; g.fillRect(x + 6 + k, Y - 3, 1, 13); } gain(g, x + 13 + Math.round(Math.sin(clock * 5) * 0.8), Y + 3); }
    Art.text(g, o[0], x + 22, Y, on ? '#fff4b0' : PALE); });
}
// ---------- Le carnet : un vrai cahier, tenu à l'encre ----------
const INK = '#3c2618', RED = '#a02820', GREEN = '#286430', FADED = '#8c6840';
const ink = (g, t, x, y, col = INK) => Art.text(g, t, x, y, col, null);
// L'histoire de chacun a trouvé sa fin : on pose le sceau.
const HEALED = { maelle: 'fer', bastien: 'fer', tibere: 'chant', odile: 'chant', anselme: 'page', philemon: 'page', lison: 'lucioles', rosalie: 'lucioles', gaspard: 'maison', helene: 'maison', mathis: 'maison', colombe: 'lettres', firmin: 'lettres', yvon: 'oreille', ursule: 'lait', basile: 'anis', nestor: 'poules', agathe: 'semaine', sibylle: 'garde' };
const healed = id => HEALED[id] ? !!(state.keep.mem[HEALED[id]] || state.keep.joy[HEALED[id]]) : (state.keep.notes[id] || []).length === Object.keys(Story.NOTES[id]).length;
function drawNotebook(g) {
  g.fillStyle = 'rgba(16,8,20,.62)'; g.fillRect(0, 0, VW, VH);
  const open = Math.max(0, 1 - (clock - bookAt) / 0.18), t = (clock - bookTurn) / 0.24;
  g.save(); g.translate(0, Math.round(open * open * 70)); g.drawImage(Art.book(bookPage), 0, 0);
  [drawLeads, drawWeek, drawPeople, drawMap, drawMemories][bookPage](g); Art.fold(g); if (t < 1) Art.turn(g, t); g.restore();
}
function whenText(next) { return !next ? 'au retour' : next.now ? 'maintenant' : (next.day === state.day ? 'à ' : `${next.from < 24 ? 'jour' : 'nuit'} ${next.day}, `) + hourText(next.from); }
function face(g, id, x, y, w = 24, h = 24, low = 0) { // la tête, prise sur le personnage ; une ombre tant qu'on ne l'a pas rencontré
  const L = Art.LOOKS[id]; g.save(); if (!Story.met(state, id)) g.filter = 'brightness(0) opacity(.45)'; g.drawImage(sprites[id].down[8], 5 + (24 - w >> 1), Art.CH - (L.small ? 35 : L.big ? 43 : 41) + low, w, h, x, y, w, h); g.restore();
}
// L'emplacement vide d'une image qu'on n'a pas encore.
function blank(g, x, y, w, h) { g.fillStyle = '#dcc692'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(140,104,64,.5)'; for (let j = 0; j < h; j += 2) { const i = Math.round(j * (w - 1) / (h - 1)); g.fillRect(x + i, y + j, 1, 1); g.fillRect(x + w - 1 - i, y + j, 1, 1); } }
// Ce qu'une piste peut rapporter : un souvenir (bourgeon) ou un petit bonheur (fleur).
function gain(g, x, y, joy) {
  if (!joy) { Art.ell(g, x, y + 0.5, 4, 5.4, INK); Art.ell(g, x, y + 0.5, 3, 4.4, '#f8c848'); g.fillStyle = '#fff4c0'; g.fillRect(x - 1, y - 3, 1, 2); return; }
  Art.ell(g, x, y + 1, 4, 4, INK); for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) Art.ell(g, x + a, y + 0.5 + b, 1.6, 1.6, '#ffb8d0'); Art.ell(g, x, y + 0.5, 1.2, 1.2, '#f8d040');
}
const arrow = (g, x, y, up) => { g.fillStyle = RED; for (let i = 0; i < 4; i++) g.fillRect(x - i, y + (up ? i : 3 - i), i * 2 + 1, 1); };
function drawLeads(g) {
  const order = l => l.next ? l.next.now ? 0 : l.next.day * 24 + l.next.from : 999, list = state.end ? [] : Story.shown(state).sort((a, b) => order(a) - order(b));
  bookTop = Math.min(bookTop, Math.max(0, list.length - 3));
  if (!list.length) return Art.wrap(state.end ? 'Plus rien ne presse.' : 'Aucune piste. Va parler aux gens du village.', 160).forEach((l, i) => ink(g, l, 18, 30 + i * 11, FADED));
  let x = 14, y = 24, i = bookTop;
  for (; i < list.length; i++) {
    const l = list[i], lines = Art.wrap(l.text, 140), h = Math.max(30, 12 + lines.length * 10) + 6; if (y + h > 210) { if (x > 20) break; x = 200; y = 24; }
    Art.photo(g, x + 2, y + 1, 24, 24, false); g.fillStyle = l.mem ? '#d8b060' : '#a8bc84'; g.fillRect(x + 2, y + 1, 24, 24);
    if (l.masque) ink(g, '?', x + 11, y + 8); else if (l.who) face(g, l.who, x + 2, y + 1); else if (l.spot === 'chat') g.drawImage(Art.cat.assis.right[0], x + 3, y + 6); else if (Gestes.ICONS[l.spot]) Gestes.ICONS[l.spot](g, x, y); else g.drawImage(Art.dried(2, true), x + 6, y + 2);
    if (l.mem || l.joy) gain(g, x + 25, y + 25, l.joy);
    const w = whenText(l.next), tx = x + 34; ink(g, l.masque || (l.who ? Story.NAMES[l.who] : l.what || 'À trouver'), tx, y, RED); ink(g, w, x + 172 - Art.textWidth(w), y, l.next && l.next.now ? GREEN : FADED);
    lines.forEach((s, k) => ink(g, s, tx, y + 11 + k * 10, l.next ? INK : FADED)); y += h;
  }
  if (bookTop) arrow(g, 180, 20, true); if (i < list.length) arrow(g, 366, 203, false);
}
// Tout le village d'un coup d'œil : une ligne par personne, trois jours, et ce qui l'attend. Un sceau quand son histoire a trouvé sa fin.
const WEEK = { x: 42, day: 104, gap: 2, y: 37, row: 19, rows: 8 }, DAY_INKS = ['#e0a838', '#5c90bc', '#9484b4'];
function drawWeek(g) {
  const { x: X, day, gap, y: Y, row, rows } = WEEK, per = (day - gap) / 24, at = (d, h) => X + (d - 1) * day + (Math.min(h, 30) - 6) * per, high = rows * row, top = Math.max(0, Math.min(IDS.length - rows, bookIndex - (rows >> 1)));
  const leads = state.end ? [] : Story.shown(state), seen = Object.values(state.keep.seen);
  for (let d = 1; d <= 3; d++) { // trois colonnes : le jour, puis le soir plus sombre
    const x = at(d, 6), tint = ['236,184,72', '112,160,208', '156,140,196'][d - 1]; g.fillStyle = `rgba(${tint},.26)`; g.fillRect(x, Y - 15, day - gap, high + 15); g.fillStyle = 'rgba(60,36,72,.2)'; g.fillRect(at(d, 18), Y - 15, day - gap - 12 * per, high + 15); g.fillRect(at(d, 24), Y - 15, 6 * per, high + 15);
    g.fillStyle = 'rgba(255,250,234,.6)'; for (const h of [9, 12, 15, 21, 24]) g.fillRect(Math.round(at(d, h)), Y, 1, high);
    g.drawImage(Art.sky[d - 1], x + 2, Y - 15); ink(g, 'Jour ' + d, x + 17, Y - 12, d === state.day && !state.end ? RED : INK); ink(g, '18 h', at(d, 18) + 5, Y - 12, FADED);
  }
  for (let r = 0; r < rows; r++) {
    const i = top + r, id = IDS[i], y = Y + r * row, mid = y + 9, known = Story.met(state, id);
    if (i === bookIndex) { g.fillStyle = 'rgba(255,250,234,.8)'; g.fillRect(12, y, 360, row - 1); g.fillStyle = RED; g.fillRect(12, y - 1, 360, 1); g.fillRect(12, y + row - 1, 360, 1); }
    face(g, id, 14, y, 24, row - 1, 6); g.fillStyle = 'rgba(60,38,24,.55)'; g.fillRect(X, mid, day * 3 - gap, 1);
    for (const b of seen) if (b.id === id) { const x = Math.round(at(b.day, b.from)), w = Math.round((b.to - b.from) * per) - 1, c = DAY_INKS[b.day - 1]; g.fillStyle = Art.shade(c, -0.45); g.fillRect(x, mid - 2, w, 5); g.fillStyle = c; g.fillRect(x + 1, mid - 1, w - 2, 3); }
    // un rendez-vous : une étiquette, et ce qu'on peut y gagner. Deux à la même heure s'empilent.
    const dates = leads.filter(l => l.who === id && !l.masque).flatMap((l, lane) => l.windows.map(([d, from, to]) => ({ l, lane, d, from, to })));
    for (const p of dates) p.pair = dates.some(q => q.l !== p.l && q.d === p.d && q.from < p.to && p.from < q.to);
    for (const { l, lane, d, from, to, pair } of dates) {
      const x = Math.round(at(d, from)), w = Math.max(9, Math.round((to - from) * per)), low = lane % 2, top = pair ? mid - 8 + low * 8 : mid - 4, h = pair ? 8 : 9, now = d === state.day && from * 60 <= state.min && state.min < to * 60;
      g.fillStyle = INK; g.fillRect(x - 1, top - 1, w + 2, h + 2); g.fillStyle = '#fffaea'; g.fillRect(x, top, w, h); g.fillStyle = now ? '#e05848' : '#4c78a8'; g.fillRect(x + 1, top + 1, w - 2, h - 2);
    }
    for (const { l, lane, d, from, to, pair } of dates) gain(g, Math.round(at(d, from + (to - from) * (pair ? 0.3 + lane % 2 * 0.4 : 0.5))), pair ? mid - 5 + lane % 2 * 8 : mid, l.joy);
    if (healed(id)) g.drawImage(Art.seal, 357, y + 1); else { g.fillStyle = known ? FADED : 'rgba(140,104,64,.5)'; for (let a = 0; a < 6.28; a += 0.5) g.fillRect(Math.round(364.5 + Math.cos(a) * 5), Math.round(mid + Math.sin(a) * 5), 1, 1); }
  }
  if (!state.end) { const x = Math.round(at(state.day, state.min / 60)); g.fillStyle = RED; g.fillRect(x, Y - 2, 1, high + 3); g.fillRect(x - 1, Y - 3, 3, 1); }
  if (top) arrow(g, 26, Y - 6, true); if (top + rows < IDS.length) arrow(g, 26, Y + high + 1, false);
  const id = IDS[bookIndex], here = seen.find(b => b.id === id && b.day === state.day && b.from * 60 <= state.min && b.to * 60 > state.min); ink(g, Story.met(state, id) ? Story.NAMES[id] + (here && !state.end ? ', ' + Story.PLACE_NAMES[here.place].toLowerCase() : '') : 'Quelqu\'un...', 42, 195, RED);
  gain(g, 218, 199); ink(g, 'souvenir', 226, 195, FADED); gain(g, 284, 199, true); ink(g, 'petit bonheur', 292, 195, FADED);
}
// Toutes ses histoires sont finies : un petit nœud, au coin du portrait.
const BOW = ['XX.....XX', 'XoXX.XXoX', 'XooXdXooX', 'XoodddooX', 'XooXdXooX', 'XXXo.oXXX', '.XoX.XoX.', '.XoX.XoX.', '.XX...XX.'];
function bow(g, i, x, y) { const c = Art.HUES[i % Art.HUES.length], ink = { X: INK, o: c, d: Art.shade(c, -0.3) }; BOW.forEach((row, b) => [...row].forEach((k, a) => { if (ink[k]) { g.fillStyle = ink[k]; g.fillRect(x + a, y + b, 1, 1); } })); }
function drawPeople(g) {
  IDS.forEach((id, i) => {
    const x = 14 + (i % 7) * 24, y = 21 + Math.floor(i / 7) * 25, on = i === bookIndex;
    g.fillStyle = on ? '#fffaea' : 'rgba(140,104,64,.22)'; g.fillRect(x, y, 22, 23); face(g, id, x + 1, y, 20, 23);
    if (on) { g.fillStyle = RED; for (const [a, b, w, h] of [[-1, -1, 24, 1], [-1, 23, 24, 1], [-1, -1, 1, 25], [22, -1, 1, 25]]) g.fillRect(x + a, y + b, w, h); }
    if (healed(id)) g.drawImage(Art.sealet, x + 13, y + 13); if (Story.complete(state, id)) bow(g, i, x, y);
  });
  const id = IDS[bookIndex], known = Story.met(state, id), seen = Object.values(state.keep.seen).filter(b => b.id === id).sort((a, b) => a.from - b.from), h = state.min / 60;
  // le portrait collé, et où trouver la personne en ce moment
  const shot = Art.portrait(id === 'ursule' && state.keep.joy.lunettes ? 'ursule_nez' : id, healed(id) ? 'sourire' : 'neutre');
  if (known) { if (!Peintures.face(g, shot.who, 14, 98, 56, 65)) g.drawImage(shot, 0, 6, 64, 66, 10, 97, 64, 66); } else blank(g, 17, 104, 50, 56);
  if (known) {
    ink(g, Story.NAMES[id], 80, 105, RED); Art.wrap(Story.ROLES[id], 104).forEach((l, i) => ink(g, l, 80, 116 + i * 10, FADED));
    if (!state.end) { const here = seen.find(b => b.day === state.day && b.from <= h && b.to > h); ink(g, 'En ce moment :', 80, 140, FADED); ink(g, here ? Story.PLACE_NAMES[here.place] : 'qui sait ?', 80, 151, here ? GREEN : INK); }
    if (healed(id)) g.drawImage(Art.seal, 58, 146); if (Story.complete(state, id)) bow(g, bookIndex, 16, 100);
  } else ink(g, 'Quelqu\'un...', 80, 105, RED);
  const notes = state.keep.notes[id] || []; let y = 24;
  if (!known) Art.wrap('Tu n\'as pas encore rencontré cette personne. Chacun a ses heures et ses lieux : parle aux gens pour remplir leur emploi du temps.', 158).forEach((l, i) => ink(g, l, 202, 24 + i * 11, FADED));
  else if (!notes.length) Art.wrap('Tu ne sais presque rien de cette personne.', 158).forEach((l, i) => ink(g, l, 202, 24 + i * 11, FADED));
  else for (const [k, room] of notes.map((k, i) => [k, notes.slice(i).reduce((h, n) => h + Art.wrap(Story.NOTES[id][n], 164).length * 10 + 4, 0)])) { if (room > 142) continue; g.fillStyle = RED; g.fillRect(201, y + 3, 2, 2); Art.wrap(Story.NOTES[id][k], 164).forEach(l => { ink(g, l, 207, y); y += 10; }); y += 4; }
  // ses trois jours, en travers des deux pages
  const tx = 28, wide = 344, perHour = wide / 24; for (let t = 6; t < 30; t += 3) ink(g, t % 24 + ' h', tx + (t - 6) * perHour + 1, 165, FADED);
  for (let d = 1; d <= 3; d++) {
    const y = 175 + (d - 1) * 11, row = seen.filter(b => b.day === d), today = d === state.day && !state.end; g.drawImage(Art.sky[d - 1], 12, y - 2);
    g.fillStyle = today ? 'rgba(255,250,234,.75)' : 'rgba(140,104,64,.16)'; g.fillRect(tx, y, wide, 10); g.fillStyle = 'rgba(140,104,64,.4)'; for (let t = 6; t <= 30; t += 3) g.fillRect(tx + (t - 6) * perHour | 0, y, 1, 10);
    for (const b of row) {
      const bx = Math.round(tx + (b.from - 6) * perHour), bw = Math.round((b.to - b.from) * perHour) - 1, col = ['#ecbc58', '#90b4d0', '#bcaed0'][d - 1]; g.fillStyle = col; g.fillRect(bx, y + 1, bw, 8); g.fillStyle = Art.shade(col, 0.4); g.fillRect(bx, y + 1, bw, 1); g.fillStyle = Art.shade(col, -0.35); g.fillRect(bx, y + 8, bw, 1);
      let label = Story.PLACE_NAMES[b.place]; if (Art.textWidth(label) > bw - 2) { while (label && Art.textWidth(label + '.') > bw - 2) label = label.slice(0, -1); label = label.length > 2 ? label.replace(/[- ]$/, '') + '.' : ''; } ink(g, label, bx + 2, y + 1);
    }
    if (today) { const nx = Math.round(tx + (h - 6) * perHour); g.fillStyle = RED; g.fillRect(nx, y - 1, 1, 12); g.fillRect(nx - 1, y - 2, 3, 1); }
  }
}
// Les souvenirs, peints et collés ; les petits bonheurs, séchés entre deux pages.
const prints = {}, PW = 60, PH = 27;
function drawMemories(g) {
  Object.entries(Story.MEMORIES).forEach(([k, label], i) => {
    const x = i < 5 ? 18 : 204, y = 23 + (i % 5) * 29, lit = state.keep.mem[k], stick = Art.photo(g, x, y, PW, PH, !!lit);
    if (lit) { if (!prints[k]) { const [big, b] = Art.mk(VW, VH), [c, s] = Art.mk(PW, PH); Art.drawVision(b, k, 30); s.imageSmoothingEnabled = true; s.imageSmoothingQuality = 'high'; s.drawImage(big, 20, 10, 344, 156, 0, 0, PW, PH); prints[k] = c; } if (!Peintures.photo(g, k, x, y, PW, PH)) g.drawImage(prints[k], x, y); }
    else blank(g, x, y, PW, PH);
    stick(); Art.wrap(lit ? label : 'Souvenir à trouver', 72).forEach((l, j) => ink(g, l, x + PW + 8, y + 3 + j * 11, lit ? RED : FADED));
  });
  const joys = Object.entries(Story.JOYS), found = joys.filter(([k]) => state.keep.joy[k]).length; bookJoy %= joys.length;
  joys.forEach(([k], i) => { const x = i < 13 ? 11 + Math.round(i * 13.5) : 196 + Math.round((i - 13) * 13.5); if (i === bookJoy) { g.fillStyle = 'rgba(255,250,234,.85)'; g.fillRect(x, 172, 17, 25); g.fillStyle = RED; g.fillRect(x, 196, 17, 1); } g.drawImage(Art.dried(i, state.keep.joy[k]), x, 172); });
  ink(g, `Petits bonheurs : ${found} sur ${joys.length}`, 18, 199, FADED); const [k, label] = joys[bookJoy], t = state.keep.joy[k] ? label : 'Un bonheur à trouver'; ink(g, t, 368 - Art.textWidth(t), 199, state.keep.joy[k] ? RED : FADED);
}
const MAP = { x: 16, y: 25, k: 0.226 };
const HOUSE_NAMES = { tour: 'Tour', forge: 'Forge', moulin: 'Moulin', auberge: 'Auberge', boulangerie: 'Boulangerie', mairie: 'Mairie', atelier: 'Atelier', poste: 'Poste', ruine: 'Gaspard', soins: 'Sibylle', cabane: 'Yvon' };
let mapImage = null;
function paintMap() { // le village entier, réduit une seule fois
  const [full, f] = Art.mk(World.W, World.H), [small, s] = Art.mk(Math.round(World.W * MAP.k), Math.round(World.H * MAP.k));
  f.drawImage(land.water[0], land.box.x, land.box.y); f.drawImage(land.img, 0, 0);
  const put = (img, x, y, ax, ay) => f.drawImage(img, x - ax, y - ay);
  [...World.TREES.map(t => [t.y, () => put(Art.trees[t.v].img, t.x, t.y, Art.trees[t.v].ax, Art.trees[t.v].ay)]), ...World.HOUSES.map(h => [h.y, () => put(Art.houses[h.id].img, h.x, h.y, Art.houses[h.id].ax, Art.houses[h.id].ay)]), [World.TREE.y, () => put(treeNow(), World.TREE.x, World.TREE.y, 106, 186)]].sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
  s.imageSmoothingEnabled = true; s.imageSmoothingQuality = 'high'; s.drawImage(full, 0, 0, small.width, small.height);
  return small;
}
function drawMap(g) {
  if (!mapImage) mapImage = paintMap();
  const at = (x, y) => [Math.round(MAP.x + x * MAP.k), Math.round(MAP.y + y * MAP.k)];
  const stick = Art.photo(g, MAP.x, MAP.y, mapImage.width, mapImage.height); g.drawImage(mapImage, MAP.x, MAP.y); stick();
  for (const k of [1, 2]) { const x = MAP.x + Math.round(mapImage.width * k / 3); g.fillStyle = 'rgba(60,32,16,.22)'; g.fillRect(x, MAP.y, 1, mapImage.height); g.fillStyle = 'rgba(255,248,220,.3)'; g.fillRect(x + 1, MAP.y, 1, mapImage.height); } // la carte a été pliée en trois
  for (const h of World.HOUSES) { const [x, y] = at(h.x, h.y), t = HOUSE_NAMES[h.id]; Art.text(g, t, x - Art.textWidth(t) / 2, y + (['atelier', 'mairie', 'ruine'].includes(h.id) ? -28 : 2), '#ffffff', '#101028'); }
  const now = state.end ? [] : Story.shown(state).filter(l => l.next && l.next.now), who = [...new Set(now.filter(l => l.who).map(l => l.who))];
  const mark = (x, y) => { const [a, b] = at(x, y), u = Math.round(Math.sin(clock * 5)); g.fillStyle = '#20142c'; g.fillRect(a - 3, b - 9 + u, 6, 10); g.fillStyle = GOLD; g.fillRect(a - 1, b - 8 + u, 2, 5); g.fillRect(a - 1, b - 2 + u, 2, 2); };
  for (const id of who) if (actors[id].visible) mark(actors[id].x, actors[id].y); else { const [x, y] = doorOf(id, 'home'); if (Story.where(state, id) === 'home') mark(x, y); }
  for (const p of Story.SPOTS) if (p.cond(state) && p.kind !== 'lettre' && !(p.tame && (p.tame(state) || !state.keep.hints[p.kind]))) mark(...Gestes.at(p));
  const [hx, hy] = inside ? at(inside.x, inside.y) : at(hero.x, hero.y); Art.ell(g, hx, hy, 4, 4, '#20142c'); Art.ell(g, hx, hy, 3, 3, Math.sin(clock * 6) > 0 ? '#ff5868' : '#ffffff');
  const x0 = MAP.x + mapImage.width + 8; Art.ell(g, x0 + 3, 29, 3.4, 3.4, '#5c1c18'); Art.ell(g, x0 + 3, 29, 2.4, 2.4, '#ff5868'); ink(g, 'Toi', x0 + 11, 26); g.drawImage(Art.compass, 325, 166);
  ink(g, 'À voir :', x0, 42, RED); who.slice(0, 9).forEach((id, i) => ink(g, Story.NAMES[id], x0, 54 + i * 11)); if (!who.length) ink(g, 'personne', x0, 54, FADED);
}
function drawCard(g) {
  const c = card.list[0], ink = c.ink || '#ffffff', sh = c.ink ? null : '#181028';
  if (c.vision) {
    if (!Peintures.show(g, [[c.vision, 0]], card.t, 9, 10, 156)) Art.drawVision(g, c.vision, card.t); const show = k => { g.globalAlpha = Math.max(0, Math.min(1, (card.t - k) * 2)); };
    show(0.7); centered(g, c.title, 173, GOLD, sh); c.lines.forEach((l, i) => { show(1.4 + i * 0.9); centered(g, l, 186 + i * 12, ink, sh); });
    if (card.t > 1.6) { g.globalAlpha = 0.6; Art.text(g, Manette.keyed('E'), VW - 14, VH - 12, ink, sh); } g.globalAlpha = 1; return;
  }
  g.fillStyle = c.bg; g.fillRect(0, 0, VW, VH);
  for (const [v, a] of [[9, 0.5], [-6, 0.3]]) { g.globalAlpha = a * (c.ink ? 1 : 0.22); const o = ((clock * v) % 256 + 256) % 256; for (let x = o - 256; x < VW; x += 256) g.drawImage(Art.fog, Math.round(x), v > 0 ? 0 : -40); } g.globalAlpha = 1;
  const top = VH / 2 - c.lines.length * 7 - 14;
  g.globalAlpha = Math.min(1, card.t * 2.5); centered(g, c.title, top, c.ink || GOLD, sh);
  g.fillStyle = c.ink || '#c08840'; g.fillRect(VW / 2 - 40, top + 14, 80, 1);
  c.lines.forEach((l, i) => { g.globalAlpha = Math.max(0, Math.min(1, (card.t - 0.5 - i * 0.55) * 2)); centered(g, l, top + 26 + i * 14, ink, sh); });
  g.globalAlpha = card.t > 0.8 && !c.auto ? 0.6 : 0; centered(g, Manette.keyed('E : continuer'), VH - 18, ink, sh); g.globalAlpha = 1;
}
function drawTitle(g) {
  const s = saved && saved.state; Art.drawTitle(g, clock, s ? { buds: Object.keys(Story.MEMORIES).map(k => !!s.keep.mem[k]), bloom: s.end, boat: s.keep.boat, chat: s.keep.joy.chat } : {}, Cine.title());
  if (Cine.title().t < 0) { if (clock > 1.2) { g.globalAlpha = 0.72 + Math.sin(clock * 2.6) * 0.28; centered(g, Manette.keyed('Appuie sur E'), 104, '#f4ecff', '#140c3c'); g.globalAlpha = 1; } return; } if (!Cine.titleReady()) return;
  const options = saved ? [[confirmErase ? 'Effacer l\'ancienne ?' : 'Nouvelle partie'], ['Continuer']] : [['Commencer']]; options.push(['Style : ' + STYLE()]);
  options.forEach(([label], i) => { // posé sur le lac : le village reste visible
    const on = i === titleChoice, x = 28, y = 197 - (options.length - i) * 13 + 3, ink = '#1c0c44';
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 2], [1, 1], [-1, 1]]) Art.text(g, label, x + dx, y + dy, ink, null);
    Art.text(g, label, x, y, on ? '#fff4b0' : '#c8b0e0', null);
    if (on) { const X = x - 9 + Math.round(Math.sin(clock * 5) * 0.8); Art.ell(g, X, y + 4, 3.5, 4.5, ink); Art.ell(g, X, y + 4, 2.5, 3.5, '#ffe068'); }
  });
  centered(g, Manette.keyed('Flèches ou ZQSD : bouger      E, Entrée ou Espace : valider'), VH - 12, '#c8b8f0', null);
}

function render() { Cine.during(paint); }
function paint() {
  const g = screen2d; g.imageSmoothingEnabled = false; Peintures.begin(g);
  if (mode === 'title') return drawTitle(g);
  if (mode === 'card') return drawCard(g);
  const [vx, vy] = view(), film = Cine.view(); if (film) [cam.x, cam.y] = film; else { cam.x += (vx - cam.x) * 0.14; cam.y += (vy - cam.y) * (gaze ? 0.03 : 0.14); }
  if (inside && (!film || Cine.indoors())) drawRoom(g); else drawWorld(g);
  if (mode === 'cine') { Cine.draw(g); if (Cine.hud()) drawHud(g); return; }
  if (fade) { g.globalAlpha = Math.max(0, Math.min(1, fade.run ? fade.t / 0.18 : (0.5 - fade.t) / 0.24)); g.fillStyle = '#000000'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
  Vie.drawGift(g); if (!film && !Mains.bare()) { drawHud(g); Vie.drawGauge(g); Gestes.drawRound(g); } drawPrompt(g); Cine.draw(g);
  Gestes.drawLids(g);
  if (mode === 'dialog') drawDialog(g);
  if (Gestes.GAMES[mode]) Gestes.GAMES[mode].panel(g); Mains.draw(g);
  if (mode === 'fish' && fish.fight) Gestes.drawBar(g); else if (mode === 'fish') { const now = biting(), t = now ? Manette.keyed('E : TIRE !') : fish.msg, w = Art.textWidth(t) + 24; Art.panel(g, (VW - w) / 2 | 0, VH - 34, w, 20); centered(g, t, VH - 27, now ? GOLD : '#ffffff'); }
  if (mode === 'clock') { g.fillStyle = 'rgba(8,8,28,.5)'; g.fillRect(0, 0, VW, VH); const h = menu.options.length * 14 + 14; drawMenu(g, menu.options, menu.index, VW / 2 - 104, (VH - h) / 2, 208, h); }
  if (mode === 'notebook') drawNotebook(g);
  if (toasts.length && mode !== 'notebook') { const t = toasts[0], w = Art.textWidth(t.t) + 20, y = Math.round(42 - Math.max(0, 0.2 - t.age) * 60); Art.panel(g, (VW - w) / 2 | 0, y, w, 18, 1); centered(g, t.t, y + 6, GOLD); }
}

// Agrandissement entier, en pixels physiques : tous les pixels gardent la même taille.
function fit() {
  const c = screen2d.canvas, r = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min(innerWidth * r / VW, innerHeight * r / VH)));
  c.style.width = VW * k / r + 'px'; c.style.height = VH * k / r + 'px'; Peintures.fit(c.style.width, c.style.height, k);
}
addEventListener('resize', fit); fit();

// Les personnages se peignent d'avance, un par image, dès l'écran-titre : personne ne saccade à son premier pas.
const toPaint = ['hero', ...IDS].flatMap(id => ['down', 'right', 'left', 'up'].flatMap(d => [8, 9, 10, 0, 1, 2, 3, 4, 5, 6, 7].map(i => [id, d, i])));
let last = 0;
function frame(now) {
  requestAnimationFrame(frame); // demandée d'abord : une erreur de dessin gâche une image, pas la partie
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  Manette.tick(dt); update(dt); render(); if (toPaint.length && dt < 0.03) { const [id, d, i] = toPaint.shift(); if (i.pose) Art.playing(id, d, i); else sprites[id][d][i]; }
}
placeActors();
{ // l'écran d'attente reste le temps d'être lu, puis se fond dans l'écran-titre ; une touche la passe
  const wait = document.getElementById('attente'), leave = () => { wait.style.opacity = 0; setTimeout(() => wait.remove(), 700); };
  setTimeout(leave, Math.max(0, 1800 - performance.now())); addEventListener('keydown', leave, { once: true });
}
requestAnimationFrame(frame);
