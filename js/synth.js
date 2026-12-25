// Petit orchestre à échantillons, façon Super Nintendo : cordes pincées calculées, vents filtrés, et beaucoup d'écho.
(function (root) {
  'use strict';
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  // Une corde pincée : un peu de bruit qui tourne en rond et s'use (Karplus-Strong).
  const pluck = (bright, hold) => (f, rate, out) => {
    const size = Math.max(2, Math.round(rate / f - 0.5)), ring = new Float32Array(size); let last = 0, seed = 1;
    for (let i = 0; i < size; i++) { seed = seed * 16807 % 2147483647; last += (seed / 1073741824 - 1 - last) * bright; ring[i] = last; }
    const mean = ring.reduce((a, b) => a + b, 0) / size; for (let i = 0; i < size; i++) ring[i] -= mean;
    for (let i = 0, k = 0; i < out.length; i++, k = (k + 1) % size) { out[i] = ring[k]; ring[k] = hold * (ring[k] + ring[(k + 1) % size]) / 2; }
    return rate / (size + 0.5);
  };
  // Des partiels [rapport, force, durée] : boîte à musique, cloche, timbale.
  const strike = parts => (f, rate, out) => { for (const [r, v, d] of parts) if (f * r < rate / 2.2) for (let i = 0; i < out.length; i++) out[i] += Math.sin(6.28318 * f * r * i / rate) * v * Math.exp(-i / rate / d) * Math.min(1, i / 60); return f; };
  const noise = (d, colour) => (f, rate, out) => { let low = 0, seed = 7; for (let i = 0; i < out.length; i++) { seed = seed * 16807 % 2147483647; const x = seed / 1073741824 - 1; low += (x - low) * colour; out[i] = (x - low) * Math.exp(-i / rate / d) * Math.min(1, i / 90); } return f; };
  const PLUCKED = { // [fabrication, durée du son, volume]
    harp: [pluck(0.5, 0.9985), 2.2, 0.5], guitar: [pluck(0.75, 0.997), 1.8, 0.42], pizz: [pluck(0.3, 0.965), 0.5, 0.95], musicbox: [strike([[1, 0.6, 0.9], [4, 0.16, 0.22], [9.4, 0.05, 0.06]]), 2, 0.42], bell: [strike([[0.5, 0.25, 2.4], [1, 0.4, 1.9], [1.19, 0.2, 1.3], [2, 0.18, 1], [2.74, 0.1, 0.6], [5.4, 0.04, 0.25]]), 5, 0.45],
    timpani: [strike([[1, 0.9, 0.5], [1.5, 0.3, 0.3], [1.98, 0.18, 0.2]]), 1.4, 0.5], shaker: [noise(0.035, 0.6), 0.16, 0.6], tambourine: [noise(0.09, 0.8), 0.4, 0.6], block: [strike([[1, 0.6, 0.03], [2.6, 0.3, 0.02]]), 0.14, 0.55],
  };
  const SUNG = { // harmoniques, attaque, relâche, vibrato en centièmes de demi-ton, volume, filtre
    flute: [[1, 0.3, 0.1, 0.03], 0.05, 0.12, 14, 0.2, 5200], oboe: [[0.5, 0.85, 1, 0.5, 0.34, 0.2, 0.12, 0.07], 0.04, 0.1, 10, 0.23, 3600], horn: [[1, 0.72, 0.46, 0.24, 0.12, 0.06], 0.08, 0.16, 5, 0.23, 1500],
    strings: [[1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.14, 0.12], 0.22, 0.4, 7, 0.11, 2000], choir: [[1, 0.2, 0.36, 0.08, 0.12, 0.03], 0.35, 0.5, 9, 0.13, 1700], bass: [[1, 0.5, 0.2, 0.08], 0.012, 0.1, 0, 0.36, 900],
  };
  root.makeSynth = (ctx, out) => {
    const dry = ctx.createGain(), send = ctx.createGain(), delay = ctx.createDelay(1), back = ctx.createGain(), dull = ctx.createBiquadFilter(), waves = {}, cache = {};
    send.gain.value = 0.34; delay.delayTime.value = 0.21; back.gain.value = 0.42; dull.type = 'lowpass'; dull.frequency.value = 2300;
    dry.connect(out); dry.connect(send).connect(delay).connect(dull).connect(out); dull.connect(back).connect(delay);
    const sample = (inst, n) => { // un échantillon pour six demi-tons, comme sur la cartouche
      const base = Math.round(n / 6) * 6, key = inst + base; if (cache[key]) return cache[key];
      const [make, d] = PLUCKED[inst], b = ctx.createBuffer(1, Math.ceil(d * ctx.sampleRate), ctx.sampleRate), f = make(hz(base), ctx.sampleRate, b.getChannelData(0)); return (cache[key] = { b, f });
    };
    function panned(pan) { if (!ctx.createStereoPanner) return dry; const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(dry); return p; }
    const tracks = {}, bus = (inst, vol, pan) => tracks[inst + vol + pan] ||= (() => { const g = ctx.createGain(); g.gain.value = vol; g.connect(panned(pan)); return g; })();
    // Joue une note : hauteur MIDI, instant et durée en secondes, force de 0 à 1.
    function play(inst, n, at, dur, vel = 0.8, vol = 1, pan = 0) {
      const g = ctx.createGain(); g.connect(bus(inst, vol, pan));
      if (PLUCKED[inst]) {
        const { b, f } = sample(inst, n), s = ctx.createBufferSource(), [, d, v] = PLUCKED[inst], rate = hz(n) / f, stop = at + Math.min(d / rate, Math.max(dur * 1.6, 0.5));
        s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(vel * v, at); g.gain.setValueAtTime(vel * v, Math.max(at, stop - 0.12)); g.gain.linearRampToValueAtTime(0, stop); s.connect(g); s.start(at); s.stop(stop + 0.02); s.onended = () => g.disconnect(); return;
      }
      const [parts, attack, release, vib, v, cut] = SUNG[inst], wave = waves[inst] ||= ctx.createPeriodicWave(new Float32Array(parts.length + 1), Float32Array.from([0, ...parts])), low = ctx.createBiquadFilter(), end = at + dur, up = Math.min(attack, dur * 0.6);
      low.type = 'lowpass'; low.frequency.value = cut; low.connect(g);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vel * v, at + up); g.gain.setTargetAtTime(vel * v * (inst === 'bass' ? 0.25 : 0.72), at + up, inst === 'bass' ? 0.3 : 0.35); g.gain.setTargetAtTime(0, end, release / 3);
      const voices = inst === 'strings' || inst === 'choir' ? [-7, 7] : [0], stop = end + release * 1.6;
      voices.forEach((cents, i) => {
        const o = ctx.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = hz(n); o.detune.value = cents; o.connect(low); o.start(at); o.stop(stop); if (!i) o.onended = () => g.disconnect();
        if (vib && dur > 0.45) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = 5.1 + i * 0.4; a.gain.setValueAtTime(0, at); a.gain.setValueAtTime(0, at + 0.22); a.gain.linearRampToValueAtTime(vib, at + 0.6); l.connect(a).connect(o.detune); l.start(at); l.stop(stop); }
      });
    }
    return { play };
  };
})(this);
