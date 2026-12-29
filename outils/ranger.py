"""Range les brouillons de peindre.py dans le jeu : tableaux en webp, et une planche de onze visages par personnage.
Usage, avec le Python de ComfyUI (il a PyTorch) : ~/ComfyUI/venv/Scripts/python outils/ranger.py <dossier de brouillons> [nom ...]
Prend <nom>.png s'il existe (l'image choisie), sinon <nom>-1.png. Les visages sont recalés l'un sur l'autre, sans quoi la tête saute d'une émotion à l'autre."""
import json, re, sys
from pathlib import Path
import torch
from PIL import Image
from torchvision.transforms.functional import pil_to_tensor

JEU = Path(__file__).parent.parent
ICI = json.loads((Path(__file__).parent / 'peintures.json').read_text(encoding='utf-8'))
ORDRE = json.loads(re.search(r'const MOODS = (\[.*?\]);', (JEU / 'js/peintures.js').read_text(encoding='utf-8'))[1].replace("'", '"'))
W, H = 288, 380  # une case : le format du cadre des dialogues, 56 x 74


def gris(im):
    x = pil_to_tensor(im.convert('L')).float()[0]
    return x - x.mean()


def decalage(a, b):
    """De combien déplacer b pour le poser sur a : corrélation de phase, 24 pixels au plus."""
    f = torch.fft.rfft2(a) * torch.fft.rfft2(b).conj()
    c = torch.fft.irfft2(f / (f.abs() + 1e-6), s=a.shape)
    c = torch.roll(c, (24, 24), (0, 1))[:49, :49]
    i = int(c.argmax())
    return i % 49 - 24, i // 49 - 24


def coupures(im, n, axe):
    """Les traits noirs entre les cases, cherchés autour de chaque division régulière."""
    x = pil_to_tensor(im.convert('L')).float()[0].mean(0 if axe == 'x' else 1)
    t = len(x)
    return [0] + [int(x[t * k // n - 14:t * k // n + 15].argmin()) + t * k // n - 14 for k in range(1, n)] + [t]


def cases(fichier, noms):
    im = Image.open(fichier).convert('RGB')
    xs, ys = coupures(im, 3, 'x'), coupures(im, 2, 'y')
    for k, nom in enumerate(noms):
        i, j = k % 3, k // 3
        yield nom, im.crop((xs[i] + 9, ys[j] + 9, xs[i + 1] - 9, ys[j + 1] - 9))


def choisi(d, nom):
    return d / f'{nom}.png' if (d / f'{nom}.png').exists() else d / f'{nom}-1.png'


def tete(d, nom):
    tout = {}
    for i, liste in enumerate(ICI['humeurs']):
        tout.update(cases(choisi(d, f'{nom}-humeurs{i + 1}'), liste))
    h = min(c.height for c in tout.values())
    w = min(min(c.width for c in tout.values()), round(h * W / H))
    h = round(w * H / W)
    milieu = lambda c: ((c.width - w) // 2, 0)
    base = tout['neutre'].crop((*milieu(tout['neutre']), milieu(tout['neutre'])[0] + w, h))
    planche = Image.new('RGB', (4 * W, 3 * H))
    for k, m in enumerate(ORDRE):
        c = tout[m]
        x, y = milieu(c)
        dx, dy = decalage(gris(base), gris(c.crop((x, y, x + w, y + h)))) if m != 'neutre' else (0, 0)
        x, y = max(0, min(c.width - w, x - dx)), max(0, min(c.height - h, y - dy))
        planche.paste(c.crop((x, y, x + w, y + h)).resize((W, H), Image.LANCZOS), (k % 4 * W, k // 4 * H))
    return planche


if __name__ == '__main__':
    d, noms = Path(sys.argv[1]), sys.argv[2:]
    for n in ICI['cine']:
        if (not noms or n in noms) and choisi(d, n).exists():
            Image.open(choisi(d, n)).convert('RGB').save(JEU / f'images/cine/{n}.webp', quality=84, method=6)
    for n in [*ICI['gens'], 'ursule_nez']:
        if (not noms or n in noms) and choisi(d, f'{n}-humeurs1').exists() and choisi(d, f'{n}-humeurs2').exists():
            tete(d, n).save(JEU / f'images/tetes/{n}.webp', quality=86, method=6)
    if (not noms or 'tilleul' in noms) and choisi(d, 'tilleul').exists():
        Image.open(choisi(d, 'tilleul')).convert('RGB').save(JEU / 'images/tetes/tilleul.webp', quality=86, method=6)
