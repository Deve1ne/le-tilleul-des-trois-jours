// Les partitions du jeu, et leur export en fichiers MIDI (`node midi.js`). Musique originale. Aucun accès au DOM.
(function (root) {
  'use strict';
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pitch = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) throw new Error('note illisible : ' + n); return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };

  // Basse ; quatre notes, du grave à l'aigu.
  const CHORDS = Object.fromEntries(Object.entries({
    G: 'G2 G3 B3 D4 G4', 'G/B': 'B2 G3 B3 D4 G4', 'G/D': 'D3 G3 B3 D4 G4', D: 'D3 A3 D4 F#4 A4', 'D/F#': 'F#2 A3 D4 F#4 A4', 'D/C': 'C3 A3 D4 F#4 A4', D7: 'D3 A3 C4 F#4 A4', Dsus: 'D3 A3 D4 G4 A4',
    Em: 'E2 G3 B3 E4 G4', Em7: 'E2 G3 B3 D4 G4', Em9: 'E2 G3 B3 F#4 B4', 'Em/D': 'D3 G3 B3 E4 G4', 'Bm/D': 'D3 F#3 B3 D4 F#4', Bm7: 'B2 F#3 A3 D4 F#4', C: 'C3 G3 C4 E4 G4', Cmaj7: 'C3 G3 B3 E4 G4', Cmaj9: 'C3 G3 B3 D4 E4',
    'Cm6/Eb': 'Eb3 G3 A3 C4 Eb4', Am7: 'A2 G3 C4 E4 G4', 'A7/C#': 'C#3 G3 A3 E4 G4', F: 'F2 A3 C4 F4 A4', Eb: 'Eb3 G3 Bb3 D4 G4', 'F/E': 'E2 A3 C4 E4 F4', 'Am/E': 'E2 A3 C4 E4 A4', B7: 'B2 F#3 A3 D#4 A4', B7sus: 'B2 F#3 A3 E4 F#4', 'C#dim': 'C#3 G3 B3 E4 G4',
  }).map(([k, v]) => { const [bass, ...notes] = v.split(' ').map(pitch); return [k, { bass, notes }]; }));

  // Une piste est une liste de notes [début, durée, hauteur, force], comptées en croches.
  const bars = str => str.split('|').map(b => b.trim());
  function melody(str, per, { from = 0, vel = 0.8, shift = 0 } = {}) {
    const out = [];
    bars(str).forEach((bar, b) => {
      let at = 0;
      for (const tok of bar.split(/\s+/)) { const [n, d] = tok.split(':'); if (n !== '-') out.push([(from + b) * per + at, +d, pitch(n) + shift, vel * (at ? 0.9 : 1)]); at += +d; }
      if (at !== per) throw new Error(`mesure ${from + b + 1} : ${at} croches au lieu de ${per} (${bar})`);
    });
    return out;
  }
  // « Dsus,D7 » : deux accords dans la mesure.
  const harmony = (str, per) => bars(str).flatMap((bar, b) => { const l = bar.split(','), d = per / l.length; return l.map((name, i) => { if (!CHORDS[name]) throw new Error('accord inconnu : ' + name); return { at: b * per + i * d, d, ...CHORDS[name] }; }); });
  const inside = (list, per, [a, b]) => list.filter(c => c.at >= a * per && c.at < b * per);
  const arp = (list, order, vel, ring = 2) => list.flatMap(c => Array.from({ length: c.d }, (_, i) => { const k = order[i % order.length]; return k === '.' ? null : [c.at + i, ring, c.notes[+k], vel * (i % 2 ? 0.8 : 1)]; }).filter(Boolean));
  const pad = (list, vel, take = 3) => list.flatMap(c => c.notes.slice(0, take).map(n => [c.at, c.d, n, vel]));
  const stabs = (list, beats, vel) => list.flatMap(c => beats.filter(b => b < c.d).flatMap(b => c.notes.slice(1).map(n => [c.at + b, 1, n, vel])));
  const bass = (list, hits, vel) => list.flatMap(c => hits.filter(([b]) => b < c.d).map(([b, d, up = 0]) => [c.at + b, Math.min(d, c.d - b), c.bass + up, vel * (b ? 0.8 : 1)]));
  const beat = (count, per, hits, note, vel) => Array.from({ length: count }, (_, b) => hits.map(h => [b * per + h, 1, note, vel * (h ? 0.7 : 1)])).flat();

  // La berceuse d'Armand. Tibère n'en connaît que le début : les trois dernières notes lui manquent.
  const LULLABY = 'B4:2 D5:1 A4:3 | G4:2 A4:1 B4:3 | B4:2 D5:1 C5:2 B4:1', KNOWN = LULLABY + ' | A4:3 -:3 | -:6', WHOLE = LULLABY + ' | A4:3 -:1 E4:1 F#4:1 | G4:4 -:2';

  // ---------- Le village : un seul air, de plus en plus nostalgique ----------
  // Jour 1 : au soleil, en majeur. Jour 2 : sous la pluie, le même air posé sur des accords mineurs. Jour 3 : il se défait, du matin au soir.
  function village(when) {
    const per = 8, wrap = s => s.replace(/\s*\n\s*/g, ' '), drop = (tracks, n) => tracks.map(t => t.inst === 'shaker' || t.inst === 'block' ? t : { ...t, notes: t.notes.map(([at, d, p, v]) => [at, d, p - n, v]) });
    const A = `B4:1 D5:1 G5:3 F#5:1 D5:2 | A5:3 G5:1 F#5:2 D5:2 | E5:1 G5:1 B5:3 A5:1 G5:2 | F#5:3 E5:1 D5:4 | E5:2 G5:2 C6:3 B5:1 | A5:1 G5:1 D5:2 G5:4 | A5:2 C6:1 B5:1 A5:2 E5:2 | G5:2 A5:2 F#5:4
      | B4:1 D5:1 G5:3 F#5:1 D5:2 | A5:3 B5:1 A5:2 F#5:2 | G5:1 B5:1 D6:3 B5:1 G5:2 | A5:2 F#5:2 D5:4 | E5:1 F#5:1 G5:2 C6:2 B5:2 | A5:2 G5:2 Eb5:4 | D5:1 G5:1 B5:2 A5:2 F#5:2 | G5:6 -:2`;
    const B = 'B4:4 E5:2 F#5:2 | G5:3 F#5:1 E5:4 | D5:2 E5:2 G5:2 B5:2 | A5:3 G5:1 D5:4 | C5:2 E5:2 G5:2 A5:2 | B5:3 A5:1 G5:2 E5:2 | A5:3 G5:1 F5:4 | G5:4 F#5:4';
    const C = 'E5:1 G5:1 E6:2 D6:2 B5:2 | C6:1 B5:1 A5:2 F#5:4 | D5:1 F#5:1 D6:3 A5:1 F#5:2 | G5:2 B5:2 E5:4 | A5:2 G5:2 E5:2 C5:2 | B4:2 D5:2 F#5:4 | E5:2 G5:2 B5:3 C6:1 | A5:4 F#5:2 -:2';
    const REST = 'Em | A7/C# | Cmaj7 | G/B | Am7 | Em | F | Dsus,D7 | Cmaj9 | D7 | Bm7 | Em | Am7 | Bm7 | Cmaj7 | Dsus,D7';
    const under = melody('E4:4 G4:4 | F#4:4 A4:4 | A4:4 F#4:4 | B4:4 G4:4 | C5:4 G4:4 | A4:4 F#4:4 | G4:4 B4:4 | A4:4 F#4:4', per, { from: 24, vel: 0.5 });

    if (when === 'soleil') { const chords = harmony('G | D/F# | Em7 | Bm/D | Cmaj7 | G/B | Am7 | Dsus,D7 | G | D/F# | Em7 | Bm7 | Cmaj7 | Cm6/Eb | G/D,D7 | G | ' + REST, per);
      return { name: "Le village, premier jour", bpm: 104, per, bars: 32, tracks: [
        { inst: 'flute', vol: 0.8, pan: -0.1, notes: [...melody(A, per), ...melody(C, per, { from: 24 })] }, { inst: 'oboe', vol: 0.55, pan: 0.25, notes: [...melody(B, per, { from: 16 }), ...under] },
        { inst: 'harp', vol: 0.6, pan: 0.35, notes: arp(chords, '01232123', 0.6) }, { inst: 'pizz', vol: 0.5, pan: -0.35, notes: stabs(inside(chords, per, [0, 16]), [2, 6], 0.55) },
        { inst: 'strings', vol: 0.4, pan: -0.2, notes: pad(inside(chords, per, [8, 32]), 0.5) }, { inst: 'bass', vol: 0.8, pan: 0, notes: bass(chords, [[0, 3], [3, 1, 12], [4, 4]], 0.8) },
        { inst: 'shaker', vol: 0.35, pan: 0.3, notes: beat(32, per, [0, 2, 3, 4, 6, 7], 70, 0.5) }, { inst: 'block', vol: 0.3, pan: -0.3, notes: beat(32, per, [2, 6], 76, 0.5) } ] }; }

    if (when === 'pluie') { // la première phrase part en mineur, la reprise se console ; le pizzicato fait les gouttes
      const chords = harmony('Em7 | D/F# | Cmaj7 | Bm/D | Am7 | Em7 | Am7 | Dsus,D7 | G | D/F# | Em7 | Bm7 | Cmaj7 | Cm6/Eb | G/D,D7 | G | ' + REST, per);
      return { name: "Le village, deuxième jour", bpm: 88, per, bars: 32, tracks: [
        { inst: 'oboe', vol: 0.55, pan: 0.15, notes: [...melody(A, per), ...under] }, { inst: 'horn', vol: 0.55, pan: -0.25, notes: melody(B, per, { from: 16, shift: -12 }) }, { inst: 'flute', vol: 0.7, pan: -0.1, notes: melody(C, per, { from: 24 }) },
        { inst: 'harp', vol: 0.55, pan: 0.35, notes: arp(chords, '0.2.3.2.', 0.6, 3) }, { inst: 'pizz', vol: 0.4, pan: -0.4, notes: arp(chords, '...3.2.3', 0.45, 1).map(([at, d, n, v]) => [at, d, n + 12, v]) },
        { inst: 'strings', vol: 0.45, pan: -0.2, notes: pad(chords, 0.5) }, { inst: 'bass', vol: 0.75, pan: 0, notes: bass(chords, [[0, 6]], 0.7) } ] }; }

    // Le dernier jour, l'air ne retrouve plus son accord de départ : toutes les phrases retombent en mi mineur.
    const last = harmony('Em7 | Bm7 | Cmaj9 | G/B | Am7 | Em7 | Am7 | Dsus,D7 | Em7 | Bm7 | Em7 | Bm7 | Cmaj7 | Cm6/Eb | G/D,D7 | Em7 | ' + REST, per);
    if (when === 'matin') return { name: "Le village, troisième jour, le matin", bpm: 80, per, bars: 32, tracks: [ // une boîte à musique, dans un village qui a déjà fait ses bagages
      { inst: 'musicbox', vol: 0.65, pan: 0.1, notes: [...melody(A, per), ...melody(C, per, { from: 24 })] }, { inst: 'oboe', vol: 0.45, pan: -0.15, notes: melody(B, per, { from: 16 }) },
      { inst: 'harp', vol: 0.45, pan: 0.35, notes: arp(last, '0..2..3.', 0.55, 4) }, { inst: 'strings', vol: 0.35, pan: -0.2, notes: pad(inside(last, per, [8, 32]), 0.45) }, { inst: 'bass', vol: 0.6, pan: 0, notes: bass(last, [[0, 8]], 0.65) } ] };
    if (when === 'midi') return { name: "Le village, troisième jour, le midi", bpm: 72, per, bars: 32, tracks: drop([ // un ton plus bas : le hautbois est seul, et un cœur se met à battre
      { inst: 'oboe', vol: 0.55, pan: 0.05, notes: [...melody(A, per), ...under] }, { inst: 'horn', vol: 0.55, pan: -0.25, notes: melody(B, per, { from: 16, shift: -12 }) }, { inst: 'flute', vol: 0.55, pan: -0.1, notes: melody(C, per, { from: 24, vel: 0.65 }) },
      { inst: 'guitar', vol: 0.45, pan: 0.35, notes: arp(last, '0...2...', 0.55, 4) }, { inst: 'choir', vol: 0.4, pan: 0, notes: pad(last, 0.45, 2) }, { inst: 'bass', vol: 0.65, pan: 0, notes: bass(last, [[0, 8]], 0.7) },
      { inst: 'bell', vol: 0.3, pan: 0.15, notes: [0, 8, 16, 24].map(b => [b * per, 8, 52, 0.6]) }, { inst: 'timpani', vol: 0.4, pan: 0, notes: beat(32, per, [0, 1], 43, 0.45) } ], 2) };
    // Le soir, deux fois plus lent, une tierce plus bas. Il manque la dernière note, comme à la berceuse.
    const slow = 'B4:2 D5:2 G5:4 | G5:2 F#5:2 D5:4 | A5:6 G5:2 | F#5:4 D5:4 | E5:2 G5:2 B5:4 | B5:2 A5:2 G5:4 | F#5:6 E5:2 | D5:6 -:2 | E5:2 F#5:2 G5:4 | C6:4 B5:4 | A5:4 G5:4 | Eb5:6 -:2 | D5:2 G5:2 B5:4 | A5:6 -:2 | F#5:6 -:2', dusk = harmony('Em7 | Bm/D | Am7 | Bm7 | Cmaj7 | Em/D | B7sus | G/D | Cmaj7 | Am7 | F | Cm6/Eb | G/D | D7 | B7 | Em9', per);
    return { name: "Le village, troisième jour, le soir", bpm: 63, per, bars: 16, tracks: drop([
      { inst: 'musicbox', vol: 0.7, pan: 0.1, notes: melody(slow, per) }, { inst: 'flute', vol: 0.35, pan: -0.25, notes: melody(slow.split(' | ').slice(8).join(' | '), per, { from: 8, shift: -12, vel: 0.6 }) },
      { inst: 'choir', vol: 0.5, pan: 0, notes: pad(dusk, 0.5) }, { inst: 'strings', vol: 0.35, pan: -0.3, notes: pad(inside(dusk, per, [8, 16]), 0.5) }, { inst: 'harp', vol: 0.4, pan: 0.35, notes: arp(dusk, '0...2.3.', 0.5, 4) },
      { inst: 'bass', vol: 0.75, pan: 0, notes: bass(dusk, [[0, 8]], 0.75) }, { inst: 'bell', vol: 0.4, pan: 0.1, notes: [0, 4, 8, 12, 15].map(b => [b * per, 8, 52, 0.65]) }, { inst: 'timpani', vol: 0.4, pan: 0, notes: beat(16, per, [0, 1], 40, 0.5) } ], 3) };
  }

  // ---------- La nuit : la berceuse, sans sa fin tant qu'Odile et Tibère ne se sont pas trouvés ----------
  function night(whole) {
    const per = 6, song = whole ? WHOLE : KNOWN, end = whole ? 'G' : 'Dsus', chords = harmony(`G | Em7 | Cmaj7 | Dsus | G | Em7 | Am7 | D7 | ${end} | Cm6/Eb | G/D | D7 | Em | Bm/D | Cmaj7 | G/B | Am7 | Bm7 | C | Dsus | G | Em7 | Am7 | D7 | ${end} | Cmaj7 | Cm6/Eb | D7`, per);
    return { name: whole ? "La nuit, avec la fin" : "La nuit", bpm: 78, per, bars: 28, tracks: [
      { inst: 'musicbox', vol: 0.75, pan: 0.1, notes: [...melody(song, per, { from: 4, shift: 12 }), ...melody(song, per, { from: 20, shift: 12 })] },
      { inst: 'flute', vol: 0.6, pan: -0.15, notes: [...melody('A5:3 G5:1 Eb5:2 | D5:4 B4:2 | C5:3 A4:3 | B4:2 E5:1 F#5:1 G5:2 | F#5:3 D5:3 | E5:2 B5:3 A5:1 | G5:4 D5:2 | C5:2 E5:2 A5:2 | A5:1 F#5:3 D5:2 | E5:3 D5:1 C5:2 | D5:6', per, { from: 9 }), ...melody('G5:2 E5:4 | A5:2 G5:1 Eb5:3 | D5:6', per, { from: 25, vel: 0.6 })] },
      { inst: 'guitar', vol: 0.6, pan: 0.3, notes: arp(chords, '012321', 0.6, 3) }, { inst: 'strings', vol: 0.35, pan: -0.25, notes: pad(inside(chords, per, [12, 28]), 0.45) }, { inst: 'bass', vol: 0.6, pan: 0, notes: bass(chords, [[0, 5]], 0.65) },
      ...(whole ? [{ inst: 'oboe', vol: 0.4, pan: -0.3, notes: melody('D5:6 | B4:6 | C5:6 | C5:6 | B4:4 -:2', per, { from: 20, vel: 0.55 }) }] : []) ] };
  }

  // ---------- Après minuit : presque rien, pour ne réveiller personne ----------
  function small() {
    const per = 6, chords = harmony('G | G | Cmaj7 | Cmaj7 | Em9 | Em9 | Cmaj9 | Dsus | G | Bm7 | Cmaj7 | G/B | Am7 | Em7 | Cmaj9 | Dsus | Em7 | Bm/D | Cmaj7 | G/B | Am7 | Cm6/Eb | G/D | Dsus | G | G | Cmaj7 | Cmaj7 | Em9 | Cmaj9 | Am7 | Dsus', per);
    return { name: "Après minuit", bpm: 60, per, bars: 32, tracks: [
      { inst: 'guitar', vol: 0.5, pan: 0.25, notes: arp(chords, '0..2..', 0.5, 5) }, { inst: 'strings', vol: 0.3, pan: -0.2, notes: pad(inside(chords, per, [4, 32]), 0.4, 2) }, { inst: 'bass', vol: 0.4, pan: 0, notes: bass(inside(chords, per, [8, 28]), [[0, 6]], 0.5) },
      { inst: 'flute', vol: 0.4, pan: -0.1, notes: [...melody('B4:4 D5:2 | F#5:6 | E5:4 D5:2 | B4:6 | C5:4 E5:2 | D5:4 B4:2 | G4:6 | A4:5 -:1', per, { from: 8, vel: 0.55 }), ...melody('B4:4 D5:2 | G5:6 | E5:6', per, { from: 24, vel: 0.5 })] },
      { inst: 'musicbox', vol: 0.45, pan: 0.1, notes: melody('G5:6 | F#5:6 | E5:3 G5:3 | D5:6 | C5:6 | Eb5:6 | D5:3 G5:3 | A5:6', per, { from: 16, vel: 0.5 }) } ] };
  }

  // ---------- Le titre : l'air du village au ralenti, comme on se souvient ----------
  function title() {
    const per = 8, chords = harmony('Em9 | Cmaj9 | Em9 | Cmaj9 | Cmaj7 | D/C | Bm7 | Em | Cmaj7 | D/C | G/B | Am7,D7 | Em | Em/D | Cmaj7 | G/B | Eb | F | G | G | Cmaj7 | Em7 | Am7 | Dsus', per);
    const theme = 'B4:2 D5:2 G5:4 | F#5:3 E5:1 D5:4 | D5:2 F#5:2 B5:4 | A5:2 G5:2 E5:4 | E5:2 G5:2 D6:3 C6:1 | A5:4 F#5:4 | B5:3 A5:1 G5:2 D5:2 | E5:4 F#5:4', rise = 'G5:6 F#5:1 G5:1 | B5:4 E5:4 | E5:2 B5:2 A5:2 G5:2 | D6:6 B5:2 | Bb5:4 G5:4 | A5:4 C6:4 | B5:6 A5:1 G5:1 | G5:8';
    return { name: "Le Tilleul des trois jours", bpm: 74, per, bars: 24, tracks: [
      { inst: 'flute', vol: 0.8, pan: -0.1, notes: [...melody(theme, per, { from: 4 }), ...melody(rise, per, { from: 12 })] }, { inst: 'horn', vol: 0.55, pan: 0.25, notes: melody(rise, per, { from: 12, shift: -12, vel: 0.7 }) },
      { inst: 'musicbox', vol: 0.7, pan: 0.15, notes: melody('B4:3 D5:1 A4:4 | G4:3 A4:1 B4:4 | B4:3 D5:1 C5:3 B4:1 | A4:8', per, { from: 20, shift: 12 }) },
      { inst: 'harp', vol: 0.7, pan: 0.3, notes: arp(chords, '01232123', 0.65, 4) }, { inst: 'choir', vol: 0.4, pan: 0, notes: pad(inside(chords, per, [2, 12]), 0.5) }, { inst: 'strings', vol: 0.5, pan: -0.25, notes: pad(inside(chords, per, [12, 24]), 0.6, 4) },
      { inst: 'bass', vol: 0.75, pan: 0, notes: bass(inside(chords, per, [4, 24]), [[0, 8]], 0.75) }, { inst: 'timpani', vol: 0.5, pan: 0, notes: [[95, 1, 43, 0.4], [96, 2, 40, 0.8], [142, 1, 41, 0.5], [143, 1, 41, 0.6], [144, 3, 43, 0.9]] } ] };
  }

  // ---------- La brume, quand minuit sonne ----------
  function fog() {
    const per = 8, chords = harmony('Em | F/E | Em | F/E | Em | Am/E | B7 | Em | C | Cm6/Eb | G/D | C#dim | C | B7sus,B7 | Em | F/E', per);
    return { name: "La brume", bpm: 66, per, bars: 16, tracks: [
      { inst: 'oboe', vol: 0.55, pan: -0.1, notes: melody('B4:2 D5:2 G5:4 | F5:3 E5:1 C5:4 | B4:6 -:2 | C5:2 E5:2 A5:3 G5:1 | F#5:4 D#5:4 | E5:6 -:2 | G5:3 F#5:1 E5:4 | Eb5:4 G5:4 | D5:4 B4:4 | B4:2 C#5:2 E5:4 | E5:4 G5:4 | E5:4 D#5:4 | E5:8', per, { from: 2 }) },
      { inst: 'harp', vol: 0.5, pan: 0.3, notes: arp(chords, '01232121', 0.5, 3) }, { inst: 'choir', vol: 0.5, pan: 0, notes: pad(chords, 0.55) }, { inst: 'strings', vol: 0.35, pan: -0.3, notes: pad(inside(chords, per, [8, 16]), 0.5) },
      { inst: 'bass', vol: 0.8, pan: 0, notes: bass(chords, [[0, 8]], 0.8) }, { inst: 'bell', vol: 0.45, pan: 0.1, notes: [0, 4, 8, 12].map(b => [b * per, 8, 52, 0.7]) }, { inst: 'timpani', vol: 0.4, pan: 0, notes: beat(16, per, [0, 1], 40, 0.5) } ] };
  }

  // ---------- Le matin d'après : on danse enfin, à trois temps, et la berceuse a retrouvé sa fin ----------
  function ending() {
    const per = 6, lull = 'G | Em7 | Am7 | D7 | G | C | D7 | G', chords = harmony(`G | G | D/F# | D | Em | Em | Bm7 | Bm7 | C | G/B | Am7 | D7 | C | D | G | G | ${lull} | ${lull} | Em | Em/D | C | G/B | Am7 | Cm6/Eb | G/D | D7`, per);
    const dance = 'B4:1 D5:1 G5:3 F#5:1 | D5:4 -:2 | A5:3 G5:1 F#5:2 | D5:6 | E5:1 G5:1 B5:3 A5:1 | G5:4 E5:2 | F#5:3 E5:1 D5:2 | D5:6 | E5:2 G5:2 C6:2 | B5:3 A5:1 G5:2 | A5:2 C6:2 B5:2 | A5:6 | E5:2 G5:2 C6:2 | A5:2 F#5:2 A5:2 | G5:6 | G5:3 -:3', reply = 'E5:2 G5:2 C6:2 | B5:1 A5:3 F#5:2 | G5:6';
    return { name: "Le matin d'après", bpm: 126, per, bars: 40, tracks: [
      { inst: 'flute', vol: 0.8, pan: -0.1, notes: [...melody(dance, per), ...melody(reply, per, { from: 21 }), ...melody(WHOLE + ' | ' + reply, per, { from: 24, shift: 12 }), ...melody('G5:3 F#5:1 E5:2 | B5:4 G5:2 | E5:2 G5:2 E6:2 | D6:4 B5:2 | C6:2 B5:2 A5:2 | G5:3 Eb5:3 | D5:2 G5:2 B5:2 | A5:4 F#5:2', per, { from: 32 })] },
      { inst: 'oboe', vol: 0.45, pan: 0.2, notes: melody(dance, per, { shift: -12, vel: 0.6 }) }, { inst: 'musicbox', vol: 0.75, pan: 0.1, notes: melody(WHOLE, per, { from: 16, shift: 12 }) },
      { inst: 'horn', vol: 0.45, pan: -0.3, notes: melody('D4:6 | B3:6 | C4:6 | A3:3 C4:3 | B3:6 | C4:6 | C4:6 | B3:6 | G4:6 | G4:6 | E4:6 | D4:6 | C4:6 | Eb4:6 | D4:6 | C4:6', per, { from: 24, vel: 0.6 }) },
      { inst: 'harp', vol: 0.6, pan: 0.35, notes: arp(chords, '012321', 0.6) }, { inst: 'pizz', vol: 0.5, pan: -0.35, notes: stabs(chords, [2, 4], 0.5) }, { inst: 'strings', vol: 0.4, pan: -0.2, notes: pad(inside(chords, per, [8, 40]), 0.5) },
      { inst: 'bass', vol: 0.8, pan: 0, notes: bass(chords, [[0, 3]], 0.8) }, { inst: 'shaker', vol: 0.3, pan: 0.3, notes: beat(40, per, [0, 2, 4, 5], 70, 0.5) }, { inst: 'tambourine', vol: 0.3, pan: -0.2, notes: beat(40, per, [0], 54, 0.6) } ] };
  }

  // `gain` : pour que tous les airs s'entendent à la même hauteur.
  const SONGS = { titre: title(), 'village-1': village('soleil'), 'village-2': village('pluie'), 'village-3-matin': village('matin'), 'village-3-midi': village('midi'), 'village-3-soir': village('soir'), nuit: night(false), 'nuit-complete': night(true), minuit: small(), brume: fog(), epilogue: ending() };
  Object.entries({ titre: 1.35, 'village-1': 1.2, 'village-2': 1.7, 'village-3-matin': 1.8, 'village-3-midi': 1.95, 'village-3-soir': 1.35, nuit: 1.75, 'nuit-complete': 1.7, minuit: 1.2, brume: 1.25, epilogue: 1.1 }).forEach(([k, gain]) => (SONGS[k].gain = gain));

  // ---------- Fichier MIDI standard (format 1, 480 divisions par noire), instruments General MIDI ----------
  const PROGRAM = { flute: 73, oboe: 68, horn: 60, strings: 48, choir: 52, harp: 46, guitar: 24, pizz: 45, musicbox: 10, bell: 14, timpani: 47, bass: 32 }, DRUMS = ['shaker', 'block', 'tambourine'];
  function toMidi(song) {
    const bytes = s => [...unescape(encodeURIComponent(s))].map(c => c.charCodeAt(0)), u32 = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255];
    const vlq = n => { const out = [n & 127]; while ((n >>= 7)) out.unshift(n & 127 | 128); return out; }, meta = (type, data) => [0, 255, type, ...vlq(data.length), ...data];
    const length = song.bars * song.per * 240, tempo = Math.round(6e7 / song.bpm), chunk = body => [...bytes('MTrk'), ...u32(body.length), ...body];
    const chunks = [chunk([...meta(3, bytes(song.name)), ...meta(81, u32(tempo).slice(1)), ...meta(88, [song.per / 2, 2, 24, 8]), ...meta(89, [1, 0]), ...vlq(length), ...meta(47, []).slice(1)])];
    let next = 0;
    for (const { inst, vol, pan, notes } of song.tracks) {
      const drum = DRUMS.includes(inst), ch = drum ? 9 : next++ === 9 ? next++ : next - 1, ev = [], again = (at, n) => Math.min(...notes.filter(x => x[2] === n && x[0] > at).map(x => x[0])); // une corde rejouée étouffe la précédente
      for (const [at, d, n, v] of notes) ev.push([at * 240, 1, 0x90 | ch, n, Math.max(1, Math.min(127, Math.round(v * 120)))], [Math.min(length, Math.min(at + d, again(at, n)) * 240) - 10, 0, 0x80 | ch, n, 0]);
      ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const body = [...meta(3, bytes(inst)), ...(drum ? [] : [0, 0xC0 | ch, PROGRAM[inst]]), 0, 0xB0 | ch, 7, Math.round(vol * 127), 0, 0xB0 | ch, 10, Math.round(64 + pan * 63), 0, 0xB0 | ch, 91, 70]; let t = 0;
      for (const [at, , ...msg] of ev) { body.push(...vlq(at - t), ...msg); t = at; }
      chunks.push(chunk([...body, ...vlq(length - t), 255, 47, 0]));
    }
    return Uint8Array.from([...bytes('MThd'), ...u32(6), 0, 1, 0, chunks.length, 480 >> 8, 480 & 255, ...chunks.flat()]);
  }

  const api = { SONGS, LULLABY: melody(WHOLE, 6), MISSING: 3, toMidi };
  if (typeof module !== 'undefined') module.exports = api; else root.Music = api;
})(this);
