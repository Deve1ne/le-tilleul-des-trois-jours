// La musique, enregistrée (disques.js) ou calculée sur le moment d'après les partitions (music.js, synth.js), et les bruitages.
(function (root) {
  'use strict';
  let ctx, master, musicBus, sfxBus, solo, playing = null, wanted = null, muted = false, duckUntil = 0;

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12); };

  function tone(bus, n, at, dur, { type = 'triangle', vol = 0.1, attack = 0.01, vibrato = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = typeof n === 'number' ? n : freq(n);
    if (vibrato) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5; lg.gain.value = vibrato; l.connect(lg).connect(o.frequency); l.start(at); l.stop(at + dur + 0.1); }
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
    o.connect(g).connect(bus); o.start(at); o.stop(at + dur + 0.05);
  }

  // Une musique en cours : ses notes dans l'ordre, et son propre volume pour pouvoir s'effacer quand la suivante arrive.
  // `at` : où en est déjà l'air, quand on passe d'un orchestre à l'autre.
  function start(name, disc, at) {
    const song = root.Music.SONGS[name], out = ctx.createGain(), step = 30 / song.bpm, length = song.bars * song.per * step, from = ctx.currentTime + 0.15 - at; out.gain.value = disc ? disc.gain : song.gain; out.connect(musicBus);
    if (disc) return { name, disc, out, length, from, next: from };
    const notes = song.tracks.flatMap(({ inst, vol, pan, notes }) => notes.map(([at, d, n, v]) => [at * step, inst, n, d * step, v, vol, pan])).sort((a, b) => a[0] - b[0]);
    return { name, disc, out, notes, synth: root.makeSynth(ctx, out), length, from, i: notes.filter(n => n[0] < at).length };
  }
  function schedule() {
    if (!ctx || !wanted) return;
    const now = ctx.currentTime;
    if (wanted === 'silence') { if (playing) { const old = playing; playing = null; old.out.gain.setTargetAtTime(0, now, 0.5); setTimeout(() => old.out.disconnect(), 3500); } return; } // on n'entend plus que la cloche
    const disc = root.Disques.on && root.Disques.get(ctx, wanted); if (disc === null) return; // l'enregistrement se prépare : l'air d'avant continue
    if (!playing || playing.name !== wanted || !playing.disc !== !disc) {
      const at = playing && playing.name === wanted ? Math.max(0, now - playing.from) % playing.length : 0;
      if (playing) { const old = playing; old.out.gain.setTargetAtTime(0, now, 0.4); setTimeout(() => old.out.disconnect(), 3500); }
      playing = start(wanted, disc, at);
    }
    const p = playing; musicBus.gain.setTargetAtTime(now < duckUntil ? 0.05 : 0.8, now, 0.25);
    if (p.disc) { // la reprise part à l'heure, sous la fin de la réverbération
      while (p.next < now + 0.6) { const s = ctx.createBufferSource(), late = Math.max(0, now - p.next), when = p.next - root.Disques.START; s.buffer = p.disc.buffer; s.connect(p.out); s.start(Math.max(now, when), Math.max(0, now - when)); if (late < p.length) p.from = p.next; p.next += p.length; }
      return;
    }
    if (now > p.from + (p.i < p.notes.length ? p.notes[p.i][0] : p.length) + 1) p.from = now + 0.1 - (p.i < p.notes.length ? p.notes[p.i][0] : p.length); // l'onglet dormait : on reprend où on en était
    for (;;) {
      if (p.i === p.notes.length) { p.i = 0; p.from += p.length; }
      const [at, inst, n, d, v, vol, pan] = p.notes[p.i]; if (p.from + at > now + 0.6) break;
      p.synth.play(inst, n, p.from + at, d, v, vol, pan); p.i++;
    }
  }

  // Fredonnée au luth et à mi-voix. Coupée, elle s'arrête là où la mémoire de Tibère s'arrête.
  function lullaby(cut) {
    const { LULLABY, MISSING } = root.Music, step = 0.3, from = ctx.currentTime + 0.35, list = cut ? LULLABY.slice(0, -MISSING) : LULLABY; let end = 0;
    for (const [at, d, n, v] of list) { solo.play('guitar', n - 12, from + at * step, d * step * 1.6, v, 0.9); solo.play('flute', n, from + at * step, d * step, v, 0.6); end = at + d; }
    duckUntil = from + end * step + 0.8;
  }

  // Chacun a sa voix : hauteur, timbre, force. La voyelle fait chanter la syllabe, et une question monte.
  const VOICES = { bastien: [150, 'triangle', 5], gaspard: [138, 'triangle', 5], anselme: [176, 'triangle', 4.4], yvon: [196, 'square', 1.7], basile: [226, 'square', 1.2], philemon: [250, 'square', 1], tibere: [280, 'triangle', 3.6], firmin: [330, 'square', 0.9], sibylle: [350, 'triangle', 3.4], odile: [390, 'triangle', 3.2], ursule: [430, 'square', 0.9], helene: [450, 'triangle', 3], rosalie: [490, 'triangle', 3], maelle: [540, 'triangle', 2.8], colombe: [600, 'triangle', 2.6], nestor: [690, 'square', 0.8], mathis: [730, 'triangle', 2.4], lison: [820, 'triangle', 2.4], tilleul: [98, 'sine', 9] };
  const FX = {
    voix: (id, ch, up = 0) => { const v = VOICES[id]; if (!v) return tone(sfxBus, 1500 + Math.random() * 300, ctx.currentTime, 0.018, { type: 'triangle', vol: 0.012, attack: 0.002 }); // personne ne parle : la plume du conteur
      const k = 1 + ('aàâoeéèêuiy'.indexOf(ch) + 1) * 0.022 + up * 0.35 + (Math.random() - 0.5) * 0.04; tone(sfxBus, v[0] * k, ctx.currentTime, id === 'tilleul' ? 0.22 : 0.055, { type: v[1], vol: 0.016 * v[2], attack: 0.004 }); },
    blip: () => tone(sfxBus, 620 + Math.random() * 60, ctx.currentTime, 0.035, { type: 'square', vol: 0.018, attack: 0.002 }),
    move: () => tone(sfxBus, 'E5', ctx.currentTime, 0.06, { type: 'square', vol: 0.03 }),
    page: () => [0, 0.05, 0.12].forEach((t, i) => solo.play('shaker', 60 + i * 5, ctx.currentTime + t, 0.12, 0.5, 0.8)),
    ok: () => ['G5', 'C6'].forEach((n, i) => tone(sfxBus, n, ctx.currentTime + i * 0.06, 0.1, { type: 'square', vol: 0.035 })),
    item: () => ['G4', 'C5', 'E5', 'G5'].forEach((n, i) => tone(sfxBus, n, ctx.currentTime + i * 0.09, i === 3 ? 0.6 : 0.14, { type: 'square', vol: 0.05 })),
    memory: () => { ['C5', 'E5', 'G5', 'B5', 'C6', 'E6', 'G6'].forEach((n, i) => tone(sfxBus, n, ctx.currentTime + i * 0.11, 1.4, { vol: 0.1 })); duckUntil = ctx.currentTime + 1.8; },
    bell: () => { for (const [k, v] of [[1, 0.2], [2.01, 0.1], [2.76, 0.07], [5.4, 0.03]]) tone(sfxBus, 196 * k, ctx.currentTime, 3.4 / Math.sqrt(k), { type: 'sine', vol: v, attack: 0.003 }); },
    clank: v => { tone(sfxBus, 1980, ctx.currentTime, 0.3, { type: 'sine', vol: 0.05 * v, attack: 0.002 }); tone(sfxBus, 3270, ctx.currentTime, 0.16, { vol: 0.03 * v, attack: 0.002 }); },
    ronron: () => { for (let i = 0; i < 9; i++) tone(sfxBus, 52 + i % 2 * 7, ctx.currentTime + i * 0.085, 0.08, { type: 'triangle', vol: 0.11, attack: 0.02 }); },
    porte: () => { tone(sfxBus, 150, ctx.currentTime, 0.1, { type: 'triangle', vol: 0.16, attack: 0.004 }); tone(sfxBus, 96, ctx.currentTime + 0.13, 0.16, { type: 'triangle', vol: 0.2, attack: 0.004 }); },
    cot: () => [0, 0.09, 0.2].forEach((t, i) => tone(sfxBus, [620, 540, 880][i], ctx.currentTime + t, i === 2 ? 0.16 : 0.05, { type: 'square', vol: 0.03, attack: 0.004 })),
    plouf: (v = 1) => { tone(sfxBus, 260, ctx.currentTime, 0.16, { type: 'sine', vol: 0.12 * v, attack: 0.004 }); tone(sfxBus, 130, ctx.currentTime + 0.05, 0.22, { type: 'triangle', vol: 0.1 * v, attack: 0.01 }); solo.play('shaker', 60, ctx.currentTime + 0.02, 0.2, 0.7 * v, 0.6); },
    vent: (v = 1) => { for (let i = 0; i < 7; i++) solo.play('shaker', 30 + [0, 3, 6, 8, 6, 3, 0][i], ctx.currentTime + i * 0.16, 0.34, 0.3, 0.16 * v); },
    frou: (v = 1) => [0, 0.05, 0.13].forEach((t, i) => solo.play('shaker', 50 - i * 4, ctx.currentTime + t, 0.09, 0.4, 0.4 * v)),
    flac: (v = 1) => { tone(sfxBus, 520, ctx.currentTime, 0.06, { type: 'sine', vol: 0.07 * v, attack: 0.003 }); solo.play('shaker', 44, ctx.currentTime, 0.12, 0.5, 0.4 * v); },
    piaf: () => { for (let i = 0; i < 7; i++) tone(sfxBus, 2300 + Math.random() * 1100, ctx.currentTime + i * 0.055 + Math.random() * 0.02, 0.05, { type: 'sine', vol: 0.03, attack: 0.004 }); },
    croa: () => [0, 0.24].forEach(t => { tone(sfxBus, 330, ctx.currentTime + t, 0.15, { type: 'sawtooth', vol: 0.05, attack: 0.02 }); tone(sfxBus, 290, ctx.currentTime + t + 0.07, 0.13, { type: 'sawtooth', vol: 0.045, attack: 0.02 }); }),
    ballon: () => { tone(sfxBus, 190, ctx.currentTime, 0.08, { type: 'triangle', vol: 0.16, attack: 0.003 }); tone(sfxBus, 290, ctx.currentTime + 0.03, 0.06, { type: 'triangle', vol: 0.09, attack: 0.003 }); },
    croc: () => [0, 0.09].forEach((t, i) => { solo.play('shaker', 68 - i * 8, ctx.currentTime + t, 0.05, 0.8, 0.7); tone(sfxBus, 780 - i * 200, ctx.currentTime + t, 0.03, { type: 'square', vol: 0.03, attack: 0.002 }); }),
    abeilles: () => { for (let i = 0; i < 9; i++) tone(sfxBus, 208 + (i % 3) * 14, ctx.currentTime + i * 0.12, 0.15, { type: 'sawtooth', vol: 0.028, attack: 0.03 }); },
    allume: () => [0, 0.05, 0.11].forEach((t, i) => solo.play('shaker', 64 + i * 4, ctx.currentTime + t, 0.1, 0.5, 0.6)),
    tonnerre: () => { [0, 0.07, 0.15, 0.27, 0.42, 0.62, 0.9].forEach((t, i) => solo.play('timpani', 33 + i % 2 * 2, ctx.currentTime + 0.35 + t, 1.2, 0.95 - i * 0.11, 1)); solo.play('shaker', 40, ctx.currentTime + 0.3, 0.3, 0.8, 1); },
    grelot: () => [0, 0.09, 0.2].forEach((t, i) => solo.play('musicbox', [91, 95, 98][i], ctx.currentTime + t, 0.8, 0.7, 0.8)),
    crepite: () => tone(sfxBus, 700 + Math.random() * 1900, ctx.currentTime, 0.018, { type: 'square', vol: 0.006 + Math.random() * 0.008, attack: 0.001 }),
    casse: () => { solo.play('shaker', 58, ctx.currentTime, 0.16, 0.5, 0.7); tone(sfxBus, 170, ctx.currentTime, 0.08, { type: 'square', vol: 0.05, attack: 0.002 }); [1650, 2300, 1900, 2750].forEach((f, i) => tone(sfxBus, f, ctx.currentTime + 0.02 + i * 0.035, 0.07, { type: 'triangle', vol: 0.035, attack: 0.002 })); },
    toc: v => tone(sfxBus, 230, ctx.currentTime, 0.09, { type: 'square', vol: 0.035 * v, attack: 0.002 }),
    rewind: () => { for (let i = 0; i < 16; i++) tone(sfxBus, 1500 - i * 70 + (i % 2) * 220, ctx.currentTime + i * 0.05, 0.25, { vol: 0.06 }); },
    fog: () => { for (const f of [55, 58.3, 82]) tone(sfxBus, f, ctx.currentTime, 5, { type: 'sawtooth', vol: 0.05, attack: 1.8 }); },
    siffle: () => [81, 83, 88].forEach((n, i) => solo.play('flute', n, ctx.currentTime + i * 0.2, i > 1 ? 0.5 : 0.17, 0.7, 0.8)),
    lullaby: () => lullaby(false), lullabyCut: () => lullaby(true),
  };

  let shower = null;
  function pour(level) {
    if (!ctx || (!shower && !level)) return;
    if (!shower) {
      const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = b.getChannelData(0), s = ctx.createBufferSource(), low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter();
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.004 ? 1.6 : 0.45);
      s.buffer = b; s.loop = true; low.type = 'lowpass'; low.frequency.value = 3800; high.type = 'highpass'; high.frequency.value = 500; shower = ctx.createGain(); shower.gain.value = 0; s.connect(low).connect(high).connect(shower).connect(sfxBus); s.start();
    }
    shower.gain.setTargetAtTime(level * 0.11, ctx.currentTime, 0.5);
  }

  root.Sound = {
    // Les navigateurs exigent un geste avant tout son.
    unlock() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; const limit = ctx.createDynamicsCompressor(); master.connect(limit).connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.8; musicBus.connect(master); sfxBus = ctx.createGain(); sfxBus.connect(master); solo = root.makeSynth(ctx, sfxBus);
      setInterval(schedule, 120);
    },
    play(name, volume = 1, ...more) { if (ctx && FX[name]) FX[name](volume, ...more); },
    music(name) { wanted = name; },
    // Une note d'un geste, dans `wait` secondes ; la musique se tait pour la laisser entendre.
    note(inst, n, wait = 0, dur = 0.5, vol = 1) { if (!ctx) return; solo.play(inst, n, ctx.currentTime + wait, dur, 0.8, vol); if (vol > 0.5) duckUntil = Math.max(duckUntil, ctx.currentTime + wait + dur + 0.6); },
    // Une grenouille : deux coups de gorge, et la note dessous, bien claire.
    croak(n, vol = 1) { if (!ctx) return; const f = 440 * 2 ** ((n - 81) / 12); [0, 0.075].forEach(t => tone(sfxBus, f * (t ? 1 : 0.94), ctx.currentTime + t, 0.07, { type: 'sawtooth', vol: 0.045 * vol, attack: 0.012 })); this.note('flute', n, 0.02, 0.34, 0.8 * vol); },
    rain: pour,
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.8; return muted; },
  };
})(this);
