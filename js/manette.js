// La manette : elle appuie sur les mêmes actions que le clavier, et donne ses noms de boutons aux indications.
(function (root) {
  'use strict';
  // Disposition « standard » des navigateurs : les boutons y sont rangés par position, pas par lettre.
  // shortcut: une vieille manette USB hors standard bouge et valide, mais ses boutons peuvent être mélangés ; ajouter une table si quelqu'un en a une.
  const ACTS = { 0: 'ok', 1: 'cancel', 2: 'clock', 3: 'book', 8: 'mute', 9: 'start' };
  const CODES = { PadLeft: [-1, 0], PadRight: [1, 0], PadUp: [0, -1], PadDown: [0, 1] };
  const XBOX = { E: 'A', C: 'Y', G: 'X', M: 'Select' }, BRANDS = { '054c': { E: '×', C: '△', G: '□', M: 'Select' }, '057e': { E: 'A', C: 'X', G: 'Y', M: 'Moins' } }; // Sony, Nintendo : le numéro du fabricant est dans l'identifiant

  let names = null, down = new Set(), aim = null, again = 0; const rested = new Set();

  // Ce que disent les manettes en ce moment : les actions enfoncées, les directions tenues, et la direction principale.
  function read(pads, aim) {
    const out = { acts: new Set(), codes: [], aim: null, names: null };
    for (const p of pads) {
      if (!p) continue;
      const brand = (/054c|057e/i.exec(p.id) || [''])[0].toLowerCase(), on = i => !!(p.buttons[i] && p.buttons[i].pressed);
      for (const i in ACTS) if (on(i)) { out.acts.add(ACTS[brand === '057e' && i < 2 ? 1 - i : i]); out.names = BRANDS[brand] || XBOX; } // chez Nintendo, A est à droite
      let x = on(15) - on(14), y = on(13) - on(12);
      if (!x && !y) { [x = 0, y = 0] = p.axes; const r = Math.hypot(x, y); if (r < 0.3) rested.add(p.index); if (!rested.has(p.index) || r < (aim ? 0.35 : 0.5)) continue; } // un axe jamais vu au repos n'est pas un stick
      const r = Math.hypot(x, y) * 0.38, flat = /Left|Right/.test(aim), tall = /Up|Down/.test(aim); // huit directions ; la principale ne change pas pour un tremblement
      out.codes = [x < -r && 'PadLeft', x > r && 'PadRight', y < -r && 'PadUp', y > r && 'PadDown'].filter(Boolean); out.names = BRANDS[brand] || XBOX;
      out.aim = Math.abs(x) * (flat ? 1.5 : 1) >= Math.abs(y) * (tall ? 1.5 : 1) ? x < 0 ? 'PadLeft' : 'PadRight' : y < 0 ? 'PadUp' : 'PadDown';
    }
    return out;
  }

  function tick(dt) {
    const now = read(document.hasFocus() && navigator.getGamepads && navigator.getGamepads() || [], aim), fresh = [...now.acts].filter(a => !down.has(a)), turned = now.aim !== aim;
    down = now.acts; aim = now.aim; if (now.names) names = now.names;
    if (names && navigator.userActivation && navigator.userActivation.hasBeenActive) Sound.unlock(); // selon le navigateur, un bouton de manette suffit, ou il faut un clic
    for (const c in CODES) if (now.codes.includes(c)) held.add(c); else held.delete(c);
    again = turned ? 0.4 : again - dt;
    if (aim && (turned || again <= 0 && mode !== 'choeur')) { if (!turned) again = 0.12; press('move', CODES[aim]); }
    for (const a of fresh) if (a === 'mute') mute(); else press(a === 'start' ? mode === 'title' ? 'ok' : 'book' : a, undefined);
  }

  // « E : page » devient « A : page » quand on tient une manette.
  const keyed = t => !names ? t : t.replace('Flèches ou ZQSD', 'Stick ou flèches').replace('E, Entrée ou Espace', 'E').replace(/(?<!\p{L})[ECGM](?= (:|à|quand)|$)/gu, k => names[k]);

  const api = { CODES, read, tick, keyed, keyboard() { names = null; } };
  if (typeof module !== 'undefined') module.exports = api; else root.Manette = api;
})(this);
