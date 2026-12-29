"""Peint les images du jeu avec Qwen-Image, par le ComfyUI local (PyTorch). Descriptions : outils/peintures.json.
Usage : python outils/peindre.py <dossier de brouillons> tetes|humeurs|cine|autres [nom ...] [--graine 1]
Une image déjà là n'est jamais refaite ni écrasée : l'effacer ou changer de graine pour en avoir une autre."""
import argparse, json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path.home() / '.claude/skills/choix-modele-jeu/scripts'))
from image_qwen import generer

ICI = json.loads((Path(__file__).parent / 'peintures.json').read_text(encoding='utf-8'))


def travaux(quoi, noms, d, graine):
    if quoi == 'tetes':
        for n in noms or ICI['gens']:
            fond, qui = ICI['gens'][n][:2]
            yield d / f'{n}-{graine}.png', f"{ICI['style']} {ICI['tete'] % fond}{qui} Neutral calm expression, mouth closed.", [], (640, 768)
    if quoi == 'humeurs':
        for n in noms or [*ICI['gens'], 'ursule_nez']:
            for i, liste in enumerate(ICI['humeurs']):
                cases = ' '.join(f'{k + 1}) {t}.' for k, t in enumerate(liste.values()))
                yield d / f'{n}-humeurs{i + 1}-{graine}.png', ICI['planche'].replace('%s', ICI['gens'][n.split('_')[0]][0]).replace('{cases}', cases) + ' '.join(['', *ICI['gens'][n.split('_')[0]][2:]]), [d / f'{n}.png'], (1024, 832)
    if quoi in ('cine', 'autres'):
        for n in noms or ICI[quoi]:
            s = ICI[quoi][n]
            yield d / f'{n}-{graine}.png', f"{ICI['style']} {s.get('lieu', ICI['monde']) + ' ' if quoi == 'cine' else ''}{s['image']}", [d / f'{r}.png' for r in s['avec']], tuple(s.get('taille', (1664, 704)))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('dossier', type=Path)
    p.add_argument('quoi', choices=['tetes', 'humeurs', 'cine', 'autres'])
    p.add_argument('noms', nargs='*')
    p.add_argument('--graine', type=int, default=1)
    a = p.parse_args()
    a.dossier.mkdir(parents=True, exist_ok=True)
    for sortie, texte, refs, taille in travaux(a.quoi, a.noms, a.dossier, a.graine):
        if sortie.exists():
            continue
        debut = time.time()
        sortie.write_bytes(generer(texte, refs, taille, a.graine))
        print(f'{sortie.name} {time.time() - debut:.0f} s', flush=True)
