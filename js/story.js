// Moteur du récit : horloge, mémoire, effets. Aucun texte ici (voir tales.js), aucun accès au DOM.
(function (root) {
  'use strict';

  const DAWN = 6 * 60, MIDNIGHT = 24 * 60, NIGHT_END = 30 * 60; // les deux premières nuits se jouent : après minuit, l'horloge continue (25 h = 1 h du matin)
  const Story = { DAWN, ENOUGH: 4 };
  Story.define = content => Object.assign(Story, content);

  // Une partie commence par la fin : boucle 0, le soir du troisième jour, quand il est déjà trop tard.
  const newGame = () => ({
    loop: 0, day: 3, min: 18.75 * 60, end: false,
    keep: { items: {}, notes: {}, seen: {}, mem: {}, joy: {}, hints: {} }, // survit à la boucle
    cur: { items: {}, heard: {} },                                         // oublié à chaque retour
  });

  function where(s, id) {
    if (s.end || s.vigil) return 'fin_' + id; // la dernière nuit, tout le monde vient sur la place
    let place = 'gone';
    for (const [h, p] of Story.SCHEDULE[id](s)) if (s.min >= h * 60) place = p;
    if (s.min >= MIDNIGHT && s.day < 3 && place !== 'gone' && !Story.up(s, id, place)) place = 'home'; // après minuit, tout le monde rentre
    return place;
  }
  // Le carnet retient le créneau pendant lequel on a croisé quelqu'un.
  function witness(s, id) {
    if (s.end) return;
    const plan = Story.SCHEDULE[id](s), i = plan.reduce((best, [h], j) => (s.min >= h * 60 ? j : best), 0), [from, place] = plan[i];
    if (!Story.PLACE_NAMES[place] || where(s, id) !== place) return;
    s.keep.seen[[id, s.day, from, place].join(':')] = { id, day: s.day, from, to: plan[i + 1] ? plan[i + 1][0] : 24, place };
  }

  const has = (s, item) => !!(s.cur.items[item] || s.keep.items[item]);
  const knows = (s, id, key) => !!(s.keep.notes[id] && s.keep.notes[id].includes(key));
  const memCount = s => Object.keys(s.keep.mem).length, joyCount = s => Object.keys(s.keep.joy).length;

  // Effets, à placer tels quels dans un dialogue. Leur valeur de retour est l'annonce affichée, ou d'autres étapes.
  const note = (id, key) => s => {
    if (knows(s, id, key)) return null;
    if (!Story.NOTES[id][key]) throw new Error(`note inconnue : ${id}.${key}`);
    (s.keep.notes[id] = s.keep.notes[id] || []).push(key);
    return { toast: 'Carnet : ' + Story.NAMES[id] };
  };
  const give = item => s => { s.cur.items[item] = (s.cur.items[item] || 0) + 1; return { item, toast: 'Obtenu : ' + Story.ITEMS[item], sfx: 'item' }; };
  const giveForever = item => s => { s.keep.items[item] = 1; return { item, toast: 'Obtenu : ' + Story.ITEMS[item], sfx: 'item' }; };
  const take = item => s => { delete s.cur.items[item]; return { don: item }; };
  const set = flag => s => { s.cur[flag] = 1; if (s.min >= 15 * 60) (s.cur.late ||= {})[flag] = s.day; return null; }; // `late` : ce qui arrive en fin de journée ne se raconte que le lendemain
  const sfx = name => () => ({ sfx: name });
  const geste = name => () => ({ geste: name }); // sonner, accorder, clouer (mains.js)
  const plan = name => () => ({ plan: name }); // une courte scène au milieu des mots (cine.js)
  const act = (id, what) => () => ({ act: [id, what] }); // mise en scène : saut, tremblement ou émotion au-dessus de la tête
  const joy = id => s => { if (s.keep.joy[id]) return null; s.keep.joy[id] = 1; return { bonheur: id, toast: 'Petit bonheur : ' + Story.JOYS[id], sfx: 'item' }; };
  const memory = id => s => {
    if (s.keep.mem[id]) return null;
    s.keep.mem[id] = 1;
    const n = memCount(s), all = Object.keys(Story.MEMORIES).length;
    return [() => ({ vision: id, sfx: 'memory' }), () => ({ toast: 'Souvenir : ' + Story.MEMORIES[id] }), () => ({ bourgeon: id }), ...Story.budLines(n, all)];
  };

  const hint = id => s => { s.cur.tip = { id, slot: slot(s) }; if (s.keep.hints[id]) return null; s.keep.hints[id] = 1; return { toast: 'Carnet : nouvelle piste' }; };

  // Sa grande et sa petite histoire sont finies.
  const complete = (s, id) => Story.ARCS[id].every(k => s.keep.mem[k] || s.keep.joy[k]);

  // Une conversation déjà entendue dans le même créneau devient une courte réplique, ou va droit au choix.
  function talk(s, id) {
    if (s.end) return Story.FINALE[id](s);
    const place = where(s, id);
    witness(s, id);
    const steps = Story.TALK[id](s, place).filter(Boolean), key = [id, s.day, place, steps.filter(x => typeof x === 'string').join('').length].join(':');
    // Une rumeur : ce que chacun pense de ce que tu as changé dans cette boucle.
    // Jamais avant un choix : on ne fait pas attendre quelqu'un qui revient répondre.
    const ask = steps.findIndex(x => x.ask), grave = Story.gravely(s, id, place), late = s.cur.late || {}, known = Object.fromEntries(Object.entries(s.cur).filter(([flag]) => late[flag] !== s.day));
    const rumour = ask < 0 && !grave && Story.GOSSIP.find(([who, cond, line]) => who === id && !s.cur.heard[line] && cond(known, s)), tell = () => { s.cur.heard[rumour[2]] = 1; return rumour[2]; };
    if ((ask < 0 || s.cur.heard[key]) && !grave && s.min < MIDNIGHT && !Story.busy(s, id, place) && complete(s, id) && !(s.keep.ruban || {})[id]) { const said = s.cur.heard[key] ? [] : steps; s.cur.heard[key] ||= 1; return [...said, ...Story.RUBANS[id], t => { (t.keep.ruban ||= {})[id] = 1; return { toast: 'Ruban : ' + Story.NAMES[id], sfx: 'item' }; }]; }
    if (!s.cur.heard[key]) { s.cur.heard[key] = 1; return rumour ? [...steps, tell()] : steps; }
    if (rumour) return [tell()];
    if (ask >= 0) return [steps.slice(0, ask).reverse().find(x => typeof x === 'string') || '...', steps[ask]];
    const again = grave || Story.AGAIN[id];
    return again ? [again[(s.cur.heard[key]++ - 1) % again.length]] : steps;
  }

  function rewind(s) { s.loop++; s.keep.items.grelot = 1; s.day = 1; s.min = DAWN; s.cur = { items: {}, heard: {} }; }

  // Fait avancer l'horloge. Renvoie 'dawn' au passage d'une nuit, 'fog' à la fin du troisième jour.
  function tick(s, minutes) {
    if (s.end) return null;
    s.min += minutes;
    if (s.min < (s.day === 3 ? MIDNIGHT : NIGHT_END)) return null;
    if (s.day === 3) { s.min = MIDNIGHT; return 'fog'; }
    s.day++; s.min = DAWN;
    return 'dawn';
  }

  // Pistes ouvertes, avec le prochain créneau où les suivre dans cette boucle (ou null s'il faut revenir au jour 1).
  // Jamais de rendez-vous avec quelqu'un qui a quitté le village ou qui est rentré chez lui.
  const away = (s, l, day, h) => !!l.who && !l.house && ['home', 'gone'].includes(where({ ...s, day, min: h * 60 }, l.who));
  function leads(s, from = Story.LEADS) {
    return from.filter(l => l.cond(s)).map(l => {
      const windows = typeof l.when === 'function' ? l.when(s) : l.when;
      let next = null;
      for (const [day, from, to] of windows) {
        if (day < s.day || (day === s.day && s.min >= to * 60)) continue;
        const start = day === s.day ? Math.max(from, s.min / 60) : from; let h = start;
        while (h < to && away(s, l, day, h)) h = Math.floor(h * 4 + 1) / 4;
        if (h < to) { next = { day, from: h > start ? h : from, to, now: h === start && day === s.day && s.min >= from * 60 }; break; }
      }
      return { ...l, next, windows: windows.filter(([day, from, to]) => { for (let h = from; h < to; h += 0.5) if (!away(s, l, day, h)) return true; }) };
    });
  }

  // Une piste d'ouverture (`entry`) n'apparaît qu'une fois la personne rencontrée, ou soufflée par Ursule. Les suivantes, toujours.
  const met = (s, id) => !!s.keep.notes[id] || Object.values(s.keep.seen).some(b => b.id === id);
  // Sans rien à faire tout de suite, il reste toujours Ursule : on n'est jamais perdu.
  function shown(s) {
    const all = leads(s), list = all.filter(l => !(typeof l.entry === 'function' ? l.entry(s) : l.entry) || s.keep.hints[l.id] || met(s, l.who));
    if (s.keep.notes.ursule && all.length > list.length && !list.some(l => l.next && l.next.now)) list.push(...leads(s, [Story.ADVISER]));
    return list;
  }
  // Ursule souffle une piste à la fois : d'abord ce qui presse, d'abord les grandes histoires. La suivante vient quand la première est suivie, ou à la demi-journée d'après.
  const slot = s => s.day * 10 + (s.min < 12 * 60 ? 0 : s.min < 14 * 60 ? 1 : 2);
  function advice(s) {
    const open = leads(s).filter(l => l.who !== 'ursule'), tip = s.cur.tip;
    const last = tip && tip.slot === slot(s) && open.find(l => l.id === tip.id); if (last) return { lead: last, again: true };
    const rank = l => (l.next ? l.next.now ? 0 : l.next.day - s.day + 1 : 9) * 10 + (l.mem ? 0 : 3) + (s.keep.hints[l.id] ? 5 : 0);
    const lead = open.sort((a, b) => rank(a) - rank(b))[0]; return lead ? { lead } : null;
  }

  Object.assign(Story, { complete, newGame, where, witness, talk, rewind, tick, leads, shown, advice, met, has, knows, memCount, joyCount, fx: { note, give, giveForever, take, set, sfx, plan, geste, act, joy, memory, hint } });
  if (typeof module !== 'undefined') module.exports = Story; else root.Story = Story;
})(this);
