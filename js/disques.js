// Les airs du jeu joués par de vrais instruments (dossier musiques/), chargés un par un quand on en a besoin.
// Chaque air est un MP3 rangé dans un petit script : ouvert en file://, le navigateur ne laisse lire aucun autre fichier.
(function (root) {
  'use strict';
  const KEY = 'tilleul-musique', START = 0.25, KEEP = 3; // la première note tombe à START ; on garde en mémoire les trois derniers airs
  const airs = {}, ready = new Map();
  let on = true; try { on = localStorage.getItem(KEY) !== 'origine'; } catch { /* stockage indisponible : le choix ne sera pas retenu */ }

  root.Disques = {
    START,
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? 'orchestre' : 'origine'); } catch { /* idem */ } return on; },
    // Appelé par chaque fichier de musiques/.
    add(name, gain, mp3) { airs[name] = { gain, mp3 }; },
    // L'air décodé, `null` tant qu'il se prépare, `false` s'il manque : l'orchestre calculé prend alors sa place.
    get(ctx, name) {
      if (ready.has(name)) { const air = ready.get(name); ready.delete(name); ready.set(name, air); return air; }
      ready.set(name, null);
      const fail = () => ready.set(name, false), decode = () => {
        const { gain, mp3 } = airs[name] || {}; if (!mp3) return fail();
        ctx.decodeAudioData(Uint8Array.from(atob(mp3), c => c.charCodeAt(0)).buffer).then(buffer => {
          ready.set(name, { gain, buffer }); for (const old of ready.keys()) { if (ready.size <= KEEP) break; if (ready.get(old)) ready.delete(old); }
        }).catch(fail);
      };
      if (airs[name]) decode(); else { const s = document.createElement('script'); s.src = `musiques/${name}.js`; s.onload = decode; s.onerror = fail; document.head.append(s); }
      return null;
    },
  };
})(this);
