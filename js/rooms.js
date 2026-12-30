// L'intérieur des maisons : plans, collisions, ce qu'on y lit, qui s'y trouve. Aucun accès au DOM ; le dessin vit dans interiors.js.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', Story = node ? require('./story.js') : root.Story, World = node ? require('./world.js') : root.World;
  const { knows } = Story, { note, set } = Story.fx, WALL = 56, N = t => ['', t];

  // Emprise au sol des meubles : demi-largeur, profondeur. Ce qui n'y figure pas est accroché au mur ou se traverse.
  const FOOT = {
    table: [25, 20], ronde: [17, 13], bureau: [27, 14], etabli: [30, 14], comptoir: [54, 13], lit: [18, 50], petit_lit: [15, 40], chaise_d: [7, 7], chaise_g: [7, 7], chaise_h: [7, 6], fauteuil: [12, 11],
    cheminee: [29, 10], four: [31, 12], foyer: [31, 12], commode: [21, 9], bocaux: [21, 8], livres: [21, 8], bouteilles: [21, 8], rubans: [21, 8], casiers: [21, 8], outils: [21, 8], armoire: [19, 9],
    malle: [15, 11], tonneau: [8, 8], caisse: [10, 9], pot: [7, 6], plante: [8, 7], enclume: [11, 8], mannequin: [9, 7], meule: [22, 16], escalier: [20, 14], bassine: [11, 8], paillasse: [17, 34], pelote: [8, 6],
  };
  const thing = (k, x, y, say, more) => ({ k, x, y, say, ...more }), wall = (k, x, y, say, more) => ({ k, x, y, say, wall: 1, ...more });

  const left = s => s.day === 3 && s.min >= 9 * 60 && !s.cur.parole; // Hélène et Mathis ont pris la carriole
  const gone = s => s.day === 3 && !s.cur.adieu; // Maëlle a quitté la boulangerie
  const lost = s => s.day === 2 && s.min >= 19 * 60 && !s.cur.sauvee || s.day === 3 && !s.cur.sauvee; // Lison est au bois
  const hung = s => !!s.cur.coiffe;

  const ROOMS = {
    boulangerie: { w: 244, h: 170, floor: 'tomettes', wains: 'brique', wood: '#8c5830', things: [
      thing('four', 50, 68, s => [gone(s) ? "Le four est froid. Les cendres sont balayées, comme on fait quand on ne revient pas." : "Douze miches dorées, une noire. La noire est au premier rang, là où l'on ne peut pas l'oublier."], { fire: s => !gone(s) }),
      wall('fenetre', 104, 9), wall('dessin', 138, 14, s => ["Un dessin d'enfant. Une dame, une petite fille, et un très grand bonhomme avec un marteau.", s.cur.adieu ? "Le papier est ouvert en grand. Le pli se voit encore." : "On a replié le papier du côté du marteau. Puis on l'a déplié. Puis replié."]),
      thing('table', 70, 126, s => ["De la farine partout. Du bout du doigt, quelqu'un a commencé un mot dedans : « Pa ».", s.cur.adieu ? "Et cette fois, il est fini." : "Pain, sans doute."], { top: [['pain', -14, -20], ['farine', 6, -16], ['bol', 16, -23]], plus: s => (evening(s) && !gone(s) ? [['bougie', -2, -23]] : []) }),
      thing('chaise_d', 34, 124), wall('lanterne', 214, 10, null, { lit: s => !gone(s) }), thing('tonneau', 22, 158), thing('caisse', 44, 162), thing('bouteilles', 176, 66),
      thing('lit', 217, 126, s => [gone(s) ? "Le lit est fait. Le matelas est roulé." : "Un lit fait au carré. Dessus, l'horaire de la carriole du Nord. On a souligné « 9 h » si fort que le papier est troué."], { of: 'maelle', c: ['#d86858', '#f0c878', '#f4e4c8'] }),
      thing('valise', 217, 127, s => [s.cur.adieu ? "La valise est vide. Elle l'a laissée ouverte, pour que l'air change." : "Une valise. La boucle est usée, le cuir est neuf. On l'a beaucoup fermée, et jamais emportée."], { on: s => !gone(s), hw: 14, d: 12 }), thing('plante', 220, 160),
    ], who: { maelle: [184, 114, 'right'] } },

    forge: { w: 236, h: 170, floor: 'pierres', wains: 'pierre', wood: '#6c4430', things: [
      thing('foyer', 48, 68, () => ["Le feu ne s'éteint jamais tout à fait. Il dit que c'est pour le fer."], { fire: () => true }), wall('fenetre', 102, 9, () => ["De cette fenêtre, on ne voit qu'une chose : la cheminée de la boulangerie."]),
      thing('etabli', 128, 72, s => s.cur.adieu ? ["Sous l'établi, la place est vide. Onze ronds dans la poussière, du plus petit au plus grand."] : s.cur.lu ? ["Onze moules à pain, sous l'établi. Il en manque un dans la rangée : il est dessus, à moitié poli."] : ["Sous l'établi, une couverture cache quelque chose. C'est lourd, ça sonne creux, et on l'a bordé."], { top: [['etau', -16, -20], ['fer', 8, -18]] }),
      wall(s => s.cur.adieu ? 'moules' : 'portrait', 158, 9, s => ["Le portrait d'une femme qui rit. Il l'a accroché très haut. Pour l'épousseter, il doit monter sur une chaise.", "Il n'y a pas de poussière."]),
      thing('outils', 204, 66, s => [s.cur.lu ? "La boîte à clous est ouverte. Onze ans de petits mots, dépliés, rangés du plus vieux au plus récent. Sous chaque ligne, il y a la trace d'un doigt noir." : "Entre les pinces, une boîte marquée « Clous ». Elle ne fait pas le bruit d'une boîte à clous. On dirait des feuilles mortes."]),
      thing('ronde', 62, 128, s => s.cur.doux ? ["Une assiette, et pas une miette. Le couteau n'a pas servi."] : ["Un pain de colporteur, entamé au marteau. Une assiette. Un couteau."], { top: [['pain', -4, -17], ['chope', 9, -15]], eve: [['bougie', 1, -21]] }),
      thing('chaise_d', 36, 126), thing('chaise_h', 62, 150, () => ["La deuxième chaise est tournée vers le mur. Comme ça, elle n'a pas l'air vide."]), thing('enclume', 146, 124),
      thing('lit', 210, 138, () => ["Un lit étroit pour un homme pareil. Il dort au bord. L'habitude de laisser de la place."], { of: 'bastien', c: ['#5c6c94', '#8898b4', '#3c4868'] }), thing('tonneau', 22, 158),
    ], who: { bastien: [172, 126, 'down'] } },

    moulin: { w: 200, h: 166, floor: 'planches', wains: 'bois', wood: '#a06c3c', things: [
      thing('cheminee', 46, 66, s => [s.cur.chante ? "Une soupe pour quatre. Elle n'a plus l'habitude des quantités." : "Une petite soupe, dans une grande marmite."], { fire: () => true }), wall('fenetre', 98, 9, () => ["Une lampe, du côté du bois. La mèche est neuve, l'huile est neuve. La lampe a quarante ans."], { lamp: 1 }),
      wall('crochet', 126, 26, () => ["Un crochet, à hauteur d'homme. Il n'y a rien dessus. Tout autour, le bois est poli par une main qui vérifie."]),
      thing('meule', 162, 74, s => ["L'axe des ailes descend du plafond jusqu'à la meule.", s.cur.chante ? "Il a bougé, cette nuit. D'un cran. Il n'y avait pas de vent." : "Il ne tourne plus. On dirait qu'il écoute."]),
      thing('table', 74, 124, s => s.cur.soupe ? ["Trois bols. Elle a dû en emprunter un."] : s.cur.chante ? ["Deux bols. Pour la première fois, il y a un fond de soupe dans les deux."] : ["Deux bols. L'un est ébréché, là où l'on boit. L'autre n'a pas une rayure. On le lave depuis quarante ans."], { top: [['bol', -13, -17], ['bol_plein', 12, -17], ['bougie', 0, -23]], plus: s => (s.cur.soupe ? [['bol_plein', 0, -13]] : []) }),
      thing('chaise_d', 38, 122), thing('chaise_g', 110, 122, () => ["Le coussin de cette chaise est neuf. Il a quarante ans, et il est neuf."]),
      thing('lit', 176, 148, () => ["Un lit pour deux. Un seul côté est creusé."], { of: 'odile', c: ['#8c70b4', '#d8c0e4', '#f0e4c8'] }), thing('malle', 24, 156), thing('plante', 138, 158),
    ], who: { odile: [60, 98, 'down'] } },

    auberge: { w: 304, h: 184, floor: 'dalles', wains: 'brique', wood: '#74482c', things: [
      thing('comptoir', 78, 98, s => s.cur.parole ? ["À la place où l'on remplissait le verre de Gaspard, il y a une tasse retournée. Très propre."] : ["Le verre de Gaspard est déjà rempli, à sa place. Personne ne l'a commandé."], { top: [['theiere', -34, -20], ['chope', -4, -18], ['tasse', 14, -18], ['bougie', 40, -20]], eve: [['chope', 26, -17], ['chope', -16, -17]] }),
      thing('bouteilles', 44, 64), thing('bouteilles', 88, 64), wall('lanterne', 115, 10), wall('lanterne', 249, 10), wall('fenetre', 138, 9), thing('cheminee', 176, 66, () => ["La marmite est plus grande que la famille. Elle en fait toujours pour les gens qui n'ont pas demandé."], { fire: () => true }),
      wall(s => hung(s) ? 'crochets_plein' : 'crochets', 222, 22, s => ["Trois crochets, trois noms : « Rosalie », « Lison », « Jean ».", hung(s) ? "Au troisième, un bonnet. Il sent le goudron jusqu'ici." : "Le troisième est vide. La petite, en passant, le touche du bout des doigts. Le vernis est parti."]),
      thing('escalier', 274, 70, s => [s.min >= 23 * 60 && s.day < 3 ? "En haut, quelqu'un compte des pièces. Puis on n'entend plus rien, sauf un tiroir qu'on n'ouvre pas." : "L'escalier des chambres. La troisième marche grince. Tout le monde le sait, et tout le monde l'enjambe."]),
      thing('table', 140, 140, s => lost(s) ? ["Trois assiettes. Aucune n'a servi."] : s.cur.sauvee ? ["Trois assiettes. On a laissé la troisième. On ne la regarde pas."] : ["Trois ronds sur la nappe, et deux assiettes. La troisième vient d'être retirée. Elle est encore un peu là."], { top: [['assiette', -14, -17], ['assiette', 12, -17], ['bougie', 0, -22]], plus: s => (lost(s) || s.cur.sauvee ? [['assiette', 0, -12]] : []) }),
      thing('chaise_d', 104, 138), thing('chaise_g', 176, 138), thing('ronde', 52, 160, () => ["La table de Basile. Il y a gravé des prix. Il les a tous barrés, sauf un : « Bonjour : gratuit »."], { top: [['chope', -6, -16], ['bougie', 6, -17]] }), thing('chaise_d', 26, 158),
      thing('petit_lit', 230, 130, s => lost(s) ? ["Le lit est vide, la fenêtre est ouverte. Elle a plié sa chemise de nuit, pour ne pas donner de travail à sa mère."] : ["Un petit lit. Dessous, deux bottes de pluie, côte à côte, prêtes à partir."], { of: 'lison', c: ['#f0b840', '#f8e4a0', '#78b050'] }),
      thing('lit', 278, 140, s => [s.cur.sauvee ? "Le grand lit a deux creux, un grand et un petit." : "Un grand lit. L'oreiller de gauche n'a pas de creux. Elle le retape quand même, tous les matins."], { of: 'rosalie', c: ['#4c8c58', '#a8c890', '#f0e0b8'] }),
      thing('malle', 252, 176, s => ["La malle de Basile. « Miracles », c'est peint dessus.", s.cur.items.bonnet || hung(s) ? "Le petit tiroir du bas est ouvert. Il est vide. On n'a pas remis le cadenas." : "Tout en bas, un tiroir minuscule, avec un cadenas. Sur l'étiquette : « Pas à vendre »."]),
    ], who: { rosalie: [78, 76, 'down'], lison: [206, 118, 'down'], tibere: [116, 112, 'down'], basile: [76, 156, 'left'] } },

    soins: { w: 240, h: 174, floor: 'planches', wains: 'platre', wood: '#94683c', things: [
      thing('cheminee', 46, 66, () => ["De la soupe. Il y a un couvercle, et sur le couvercle, une pierre. Elle n'aime pas qu'on compte les portions."], { fire: () => true }), wall('herbes', 92, 8, () => ["Des bouquets, avec des étiquettes. « Toux. » « Fièvre. » « Ceux qui disent que ça va. »"]),
      wall('fenetre', 128, 9, () => ["Une lampe est posée sur le rebord. Elle n'a plus de mèche. On l'a retirée avant de faire entrer le petit."], { lamp: 2 }), thing('bocaux', 164, 64),
      wall('porte', 212, 12, s => [s.cur.trahi ? "La porte de derrière bat doucement. Personne ne l'a refermée." : "Une porte, derrière. Les gonds brillent. On les a graissés, pour qu'elle s'ouvre sans un bruit."]),
      thing('table', 72, 124, s => [s.cur.trahi ? "Trois bols. La soupe est encore tiède." : s.cur.parole ? "Trois bols, sur la table, devant tout le monde." : left(s) ? "Un bol, au milieu de la table. Deux autres sèchent, à l'envers." : "Trois bols. C'est un gros rhume."], { top: [['bol_plein', -14, -17], ['bol', 2, -14], ['bol', 15, -19]] }), thing('chaise_d', 36, 122),
      thing('chaise_g', 148, 140, s => [s.cur.parole ? "La chaise est rangée contre le mur. Elle peut servir à s'asseoir, maintenant." : left(s) ? "Une couverture, pliée sur une chaise. La chaise est restée tournée vers la porte." : "Cette chaise est tournée vers la porte. Il y a une couverture dessus. C'est là que la mère dort."]),
      thing('petit_lit', 180, 136, s => [s.cur.trahi ? "Le lit est fait au carré. Un copeau de bois est resté dans le pli du drap." : left(s) ? "Un petit lit, refait avec soin. Il y a encore des copeaux dessous." : "Sous l'oreiller, un couteau trop grand, et des copeaux. Une quille, peut-être. Bien droite."], { of: 'mathis', c: ['#5890d0', '#a8d0f0', '#f4ecd0'] }),
      thing('lit', 216, 146, s => [s.cur.trahi ? "Le lit est fait au carré. Ils ont pris le temps. Ou l'habitude." : s.cur.parole ? "Le lit est défait. Pour de bon. Quelqu'un a dormi là-dedans." : "Ce lit-là n'a pas servi. Le drap a encore les plis de l'armoire."], { of: 'helene', c: ['#c87890', '#f0c8c8', '#e8dcc0'] }),
      thing('fauteuil', 28, 158, () => ["Le fauteuil de Sibylle. Au bras, un clou, et au clou, une clé. Elle ferme pour les autres. Pas pour elle."], { of: 'sibylle' }), thing('pot', 62, 164),
    ], who: { sibylle: [98, 100, 'down'], helene: [148, 116, 'left'], mathis: [180, 154, 'down'] } },

    ruine: { w: 220, h: 168, floor: 'brulees', wains: 'neuf', wood: '#c08c50', things: [
      thing('cheminee', 46, 66, () => ["Il a refait la cheminée en premier. Il dit qu'on la verra de loin."]), wall('volet', 92, 9, () => ["Un volet. Une planche a été changée, à hauteur de poing. Une autre, plus ancienne, à la même hauteur. Une autre encore."]),
      wall('marques', 128, 8, s => ["Une planche neuve, avec des traits. « M., 5 ans. » « M., 6 ans. » L'ancienne a brûlé. Il a recopié les traits un par un, de mémoire, au millimètre.", s.cur.pardonne ? "Il y a un trait de plus, tout en haut, au crayon, très léger : « 10 ? »" : "Ça s'arrête à 9."]),
      wall('crochet', 156, 18, () => ["Un crochet, au plafond, au-dessus de la table. Il a tout remis en place. Tout, sauf la lampe."]),
      thing('table', 84, 122, () => ["Une table neuve. Sur le bord, il a refait une encoche, à la place où le petit tapait sa cuillère."], { top: [['rabot', 8, -18]] }), thing('chaise_d', 48, 120, () => ["Un pied recollé. L'autre aussi. Le dossier aussi. C'est du très beau travail."]), thing('chaise_g', 120, 120),
      thing('petit_lit', 194, 124, s => [s.day === 3 ? "Un lit d'enfant, dans un coin tout bleu. Il a bordé les draps. Il a mis un caillou dessous, là où ça boite." : "Un lit d'enfant. Le bois sent encore la scie. Il est un peu plus long que l'ancien : il a dû calculer."], { c: ['#4c80c8', '#80b0e8', '#e8e4d0'] }),
      thing('bleu', 156, 148, s => [s.day === 3 ? "Le pot de peinture bleue est vide." : "Un pot de peinture bleue. Il a repeint trois fois le même coin de mur. On voit toujours ce qu'il y a dessous."], { hw: 7, d: 6 }), thing('planches', 26, 154),
    ], who: { gaspard: [150, 104, 'down'] }, floorBed: [150, 118] },

    mairie: { w: 240, h: 170, floor: 'tapis', wains: 'bois', wood: '#6c3c28', things: [
      thing('livres', 38, 64, () => ["Les registres, un par année. Celui de la brume dépasse un peu. Il s'ouvre tout seul, à la page qui manque."]), thing('livres', 82, 64),
      wall(s => s.cur.verite ? 'cadre_dos' : 'bailli', 124, 8, s => s.cur.verite ? ["Le portrait du père est retourné contre le mur. Au dos, on lit : « Fragile »."] : ["Le portrait de l'ancien bailli. Le regard vous suit.", "On a déplacé le bureau trois fois. Il y a encore les marques, au sol."]),
      wall('fenetre', 164, 9, () => ["La fenêtre donne sur le cimetière. Sur le rebord, la pierre est usée en deux endroits. À la place des coudes."]),
      thing(s => s.cur.verite ? 'armoire_vide' : 'armoire', 208, 66, s => s.cur.verite ? ["L'armoire est grande ouverte. Il n'y a plus de corde dedans."] : ["Une armoire fermée à clé. Par la fente, on voit un rouleau de vieille corde. Très longue. Comme pour une cloche."], { f: 'armoire' }),
      thing('bureau', 122, 118, s => s.cur.aveu ? ["Une seule feuille : « J'ai coupé la corde. » Il l'a datée deux fois. Aujourd'hui, et il y a quarante ans."] : ["« Chers administrés... » Onze pages. Au dos de la dernière, un début de phrase, tout petit : « Je voudrais dire que ».", "Rien après."], { top: [['papiers', -12, -18], ['encrier', 10, -20], ['bougie', 20, -19]] }),
      thing('fauteuil', 122, 96), thing('lit', 214, 146, () => ["Un lit de camp, derrière le bureau. La mairie a un étage, avec une chambre. Il dit qu'il y entend des pas."], { of: 'philemon', c: ['#7c3448', '#b87078', '#e0d0b0'] }), thing('plante', 26, 156), thing('plante', 26, 104),
    ], who: { philemon: [160, 116, 'down'] } },

    atelier: { w: 232, h: 170, floor: 'planches', wains: 'papier', wood: '#a8704c', things: [
      thing('rubans', 40, 64, () => ["Des rubans, rangés par couleur. En bas, un tiroir marqué : « Trop courts pour servir ». C'est le plus plein."]), wall('fenetre', 82, 9, () => ["Un carnet est resté sur le rebord. « 8 h 02 : Firmin. 8 h 04 : Firmin. 8 h 09 : Firmin, l'air de passer par hasard. »"], { flowers: 1 }),
      thing('fauteuil', 104, 84, () => ["Le fauteuil d'Ursule, tout près de la fenêtre. Il est tourné vers la pièce. Le coussin, lui, est creusé dans l'autre sens."]),
      thing('cheminee', 142, 66, () => ["Deux tasses à sécher, et une troisième, dépareillée. Pour si le facteur avait soif. Il n'a jamais osé."], { fire: () => true }),
      wall('lanterne', 215, 10), thing('mannequin', 188, 78, s => ["Une veste de capitaine, presque finie.", s.cur.aime ? "On a défait les galons. À la place, il y a une grande poche, pour le courrier." : "Elle n'a jamais vu le capitaine. Pour les mesures, elle a dit au facteur : « Tiens-toi droit, c'est pour me faire une idée. »"]),
      thing('table', 72, 132, s => [s.cur.aime ? "Soixante lettres. La dernière n'a pas de timbre." : "Cinquante-neuf lettres, nouées d'un ruban. Le ruban a été changé plus souvent que les rideaux."], { top: [['lettres', -12, -18], ['tissu', 10, -17]], eve: [['bougie', 1, -24]] }), thing('chaise_d', 36, 130), thing('pelote', 40, 160),
      thing('lit', 170, 146, () => ["Le lit de Colombe. Sous l'oreiller, une bougie, et un livre sur les étoiles. Il s'ouvre à la page des marins."], { of: 'colombe', c: ['#f080a8', '#fcd0dc', '#fff0d8'] }), thing('lit', 208, 146, () => ["Le lit d'Ursule. L'édredon est épais comme un secret. Elle en a deux."], { of: 'ursule', c: ['#6890b8', '#c8d8e0', '#e0c890'] }),
    ], who: { colombe: [104, 122, 'left'], ursule: [128, 92, 'left'] } },

    poste: { w: 184, h: 160, floor: 'planches', wains: 'papier', wood: '#8c6438', things: [
      thing('casiers', 40, 64, () => ["Un casier par maison. Celui de la forge déborde. Firmin a mis un mot : « Il me demande toujours de lui lire. Il dit qu'il a les mains sales. »"]), wall('fenetre', 86, 9), wall('lanterne', 146, 10),
      thing('bureau', 104, 72, s => [s.cur.aime ? "Une feuille blanche. Il n'a plus besoin de brouillon. Du coup, il ne sait plus par où commencer." : "Des brouillons. « Chère mademoiselle. » « Chère Colombe. » « Colombe. » Le dernier dit seulement : « Bonjour. » Il est barré aussi."], { top: [['papiers', -12, -18], ['encrier', 4, -20], ['bougie', 20, -19]] }),
      thing('bassine', 36, 120, () => ["Du savon, du citron, du vinaigre, une pierre ponce. L'eau est bleue."]), thing('bottes', 58, 148, s => ["Trois paires de bottes, usées jusqu'au talon.", s.cur.aime ? "Colombe habite à côté. Il a compté : quarante-deux pas." : "Le reste du village tient dans une seule."], { hw: 12, d: 6 }),
      thing('lit', 158, 126, () => ["Un lit de célibataire. Il a rangé une place pour la sacoche."], { of: 'firmin', c: ['#4870b8', '#90b0e0', '#f0e8c8'] }), thing('caisse', 22, 150),
    ], who: { firmin: [104, 96, 'down'] } },

    cabane: { w: 208, h: 164, floor: 'planches', wains: 'bois', wood: '#7c5c40', things: [
      thing('cheminee', 44, 66, s => [s.cur.ecoute ? "Une bouilloire. Elle a sifflé une fois. Quelqu'un l'a retirée du feu tout de suite." : s.min >= 21 * 60 ? "Une bouilloire. Elle siffle depuis un moment. Yvon ne bouge pas. Son pied, si." : "Une bouilloire. Elle siffle. Par la fenêtre, on voit Yvon tourner la tête, au bord de l'eau. Un hasard, sûrement."], { fire: () => true }), wall('fenetre', 92, 9),
      wall('trophee', 128, 12, s => ["Une planche vernie, avec une plaque : « Le Vieux Barbu ». Il n'y a pas de poisson dessus.", s.cur.peche ? "On a ajouté, au couteau : « Se porte bien »." : "Il y a un clou. Au cas où."]), wall('cannes', 168, 6), wall('lanterne', 194, 10),
      thing('ronde', 72, 124, () => ["Un jeu de dames. Nestor joue les blancs, les noirs, et fait la voix d'Yvon. Yvon perd toujours."], { top: [['damier', 0, -17]], eve: [['bougie', 11, -20]] }), thing('chaise_d', 46, 122), thing('chaise_g', 98, 122),
      thing('malle', 150, 72, s => ["Une boîte à hameçons. Sous les hameçons, une bague, pour un tout petit doigt.", "Le poisson a mangé la demande. Pas la bague.", s.day === 3 && s.cur.venue && !s.cur.semaine ? "À côté, il y avait une deuxième boîte. La poussière en a gardé la forme." : "À côté, une deuxième boîte, fermée par une ficelle. Elle est bien lourde, pour des hameçons."]),
      thing('petit_lit', 142, 146, () => ["Sous l'oreiller, un œuf dans une chaussette. Il le couve à tour de rôle avec Paulette."], { of: 'nestor', c: ['#e08040', '#f8d080', '#70a860'] }), thing('lit', 182, 150, () => ["Le lit d'Yvon sent le lac. Le lac sent un peu Yvon."], { of: 'yvon', c: ['#507880', '#90b0a8', '#d8d0b0'] }),
      thing('paillasse', 28, 156, () => ["Une paillasse, pour Gaspard. À côté, une bûche, fendue en huit, en seize, en trente-deux. Il s'occupe les mains."], { of: 'gaspard', on: s => !!s.cur.parole }),
    ], who: { yvon: [72, 100, 'down'], nestor: [120, 100, 'left'], gaspard: [60, 146, 'right'] } },
  };
  for (const r of Object.values(ROOMS)) r.door = r.w / 2;

  // Ce que chacun fait chez soi, tour à tour : [x, y, direction, secondes, { sit, tool, pose, mood }]. Sans effet sur l'histoire.
  const HABITS = {
    boulangerie: { maelle: [[184, 114, 'right', 9, { pose: 'mains' }], [104, 74, 'up', 8], [70, 102, 'down', 11, { tool: 'pain' }], [36, 125, 'right', 10, { sit: 1, mood: 'triste', pose: 'doute' }]] },
    forge: { bastien: [[172, 126, 'down', 9, { pose: 'mains' }], [102, 76, 'up', 9], [38, 127, 'right', 12, { sit: 1, tool: 'chope' }]] },
    moulin: { odile: [[60, 98, 'down', 11, { tool: 'bol' }], [46, 78, 'up', 8, { pose: 'parle' }], [40, 123, 'right', 12, { sit: 1, pose: 'tendre' }], [98, 74, 'up', 8]] },
    auberge: {
      rosalie: [[78, 78, 'down', 9, { tool: 'linge' }], [176, 78, 'up', 6, { pose: 'parle' }], [140, 152, 'up', 6], [200, 112, 'down', 5, { tool: 'plateau' }]],
      tibere: [[208, 92, 'down', 16, { tool: 'luth' }], [106, 139, 'right', 10, { sit: 1 }]], lison: [[206, 118, 'down', 8], [174, 139, 'left', 10, { sit: 1 }], [222, 78, 'up', 6, { pose: 'montre' }]],
      basile: [[28, 159, 'right', 16, { sit: 1, tool: 'chope' }], [252, 160, 'down', 8, { pose: 'mains' }], [176, 78, 'up', 9], [76, 156, 'left', 9]],
      gaspard: [[54, 112, 'up', 8, { pose: 'parle' }], [70, 114, 'right', 11, { tool: 'chope' }]], bastien: [[96, 112, 'up', 8], [98, 114, 'left', 12, { tool: 'chope' }]],
      firmin: [[118, 112, 'up', 9, { pose: 'parle' }], [192, 80, 'up', 9, { pose: 'mains' }]],
    },
    soins: {
      sibylle: [[98, 100, 'down', 11, { tool: 'mortier' }], [46, 78, 'up', 7, { pose: 'parle' }], [28, 159, 'down', 14, { sit: 1, pose: 'clos' }], [164, 76, 'up', 7, { pose: 'montre' }]],
      helene: [[148, 116, 'left', 9, { pose: 'serre' }], [128, 74, 'up', 10], [146, 141, 'left', 13, { sit: 1, pose: 'clos' }]], mathis: [[180, 154, 'down', 12, { pose: 'cache' }], [38, 123, 'right', 11, { sit: 1 }]],
    },
    mairie: { philemon: [[122, 97, 'down', 15, { sit: 1, tool: 'papier' }], [164, 74, 'up', 10, { pose: 'cache' }], [172, 134, 'left', 4, { pose: 'cache' }], [72, 134, 'right', 4, { pose: 'cache' }], [82, 74, 'up', 7, { pose: 'montre' }], [160, 116, 'down', 6, { pose: 'doute' }]] },
    atelier: { colombe: [[104, 122, 'left', 10, { tool: 'linge' }], [38, 131, 'right', 14, { sit: 1, tool: 'linge' }], [168, 84, 'right', 8, { pose: 'montre' }]], ursule: [[104, 85, 'down', 15, { sit: 1 }], [82, 74, 'up', 10, { pose: 'bouche' }], [128, 92, 'left', 7]] },
    poste: { firmin: [[104, 84, 'up', 13, { pose: 'parle' }], [104, 98, 'down', 7, { tool: 'lettre' }], [52, 122, 'left', 9, { pose: 'mains' }], [120, 134, 'right', 5, { pose: 'doute' }]] },
    cabane: { yvon: [[48, 123, 'right', 16, { sit: 1, pose: 'doute' }], [176, 76, 'up', 8, { pose: 'montre' }], [72, 100, 'down', 8]], nestor: [[96, 123, 'left', 16, { sit: 1, mood: 'joie' }], [120, 100, 'left', 6]], gaspard: [[60, 146, 'right', 9, { pose: 'mains' }], [44, 78, 'up', 10]] },
    ruine: { gaspard: [[150, 104, 'down', 10, { pose: 'mains' }]] },
  };
  // Rosalie passe par la salle entre deux plateaux ; le soir, ceux de la terrasse entrent remplir leur verre ou se chauffer.
  const passing = (s, id) => (id !== 'auberge' || s.end || s.min < 11 * 60 || s.min >= 23 * 60 ? [] : ['rosalie', 'tibere', 'gaspard', 'bastien', 'firmin'].filter(who => { const at = Story.where(s, who); return who === 'rosalie' ? at === 'auberge' : s.min >= 18 * 60 && /^table_/.test(at); }));
  // La vaisselle qui dépend de l'heure et de l'histoire s'ajoute à celle qui ne bouge pas.
  const evening = s => s.min >= 18 * 60 || s.min < 7.5 * 60;
  const onTop = (s, t) => [...(t.top || []), ...(t.eve && evening(s) ? t.eve : []), ...(t.plus ? t.plus(s) : [])];

  // ---------------------------------------------------------------- Qui est là, éveillé ou non
  const BED_TIME = { lison: 21, nestor: 21, mathis: 21 };
  const asleep = (s, id) => s.min >= (BED_TIME[id] || 23) * 60 && !(id === 'maelle' && s.min >= 27 * 60); // la boulangère se lève à trois heures
  const bedOf = (id, who) => ROOMS[id].things.find(t => t.of === who);
  const lying = (id, who) => bedOf(id, who) || (id === 'ruine' && who === 'gaspard' ? { x: ROOMS.ruine.floorBed[0], y: ROOMS.ruine.floorBed[1], k: 'manteau' } : null);
  const living = (s, id) => Object.keys(Story.NAMES).filter(who => Story.lives(s, who) === id && Story.where(s, who) === 'home');
  const home = (s, id) => living(s, id).filter(who => !asleep(s, who) || lying(id, who)); // ceux qui dorment à l'étage ont pris l'escalier

  const DREAM = {
    maelle: "Elle dort tout habillée. Ses chaussures sont au pied du lit, tournées vers la porte.", bastien: "Un ronflement. Puis, tout bas, un prénom que tu n'entends pas bien. Il commence par un M.", odile: "Elle dort d'un seul côté du lit.",
    rosalie: s => s.cur.sauvee ? "Elle dort. Pour une fois, elle n'a pas l'air d'attendre." : "Elle dort, le visage dans le deuxième oreiller.", lison: s => s.cur.sauvee ? "Elle dort en travers. À la fenêtre, onze lucioles clignotent." : "Elle dort, un bocal vide dans les bras. Elle a percé trois trous dans le couvercle, pour qu'elles respirent.",
    gaspard: s => s.cur.parole ? "Il dort contre la porte. S'il se lève, il faudra qu'il se décide." : "Il dort par terre, contre le mur qu'il a repeint, enroulé dans un manteau d'enfant. Ses pieds dépassent.",
    helene: s => s.cur.parole ? "Elle dort. C'est tout. Elle dort." : "Elle a les yeux fermés. Elle respire comme quelqu'un qui écoute.", mathis: "Il dort. Sa main bandée est posée sur la couverture, bien à plat, comme un objet qu'on lui aurait prêté.", sibylle: s => s.cur.veillee ? "Elle dort. Des deux yeux. Ses chaussures sont par terre, une ici, l'autre là-bas." : "Elle dort d'un œil. L'autre te regarde.",
    philemon: "Il s'est endormi sur le registre, puis on dirait qu'il s'est traîné jusqu'ici. Il a de l'encre sur la joue. Un nom, à l'envers : « Armand ».", colombe: "Elle dort avec une lettre sous la main. Elle sourit à un capitaine.", ursule: s => s.min < 24 * 60 || s.cur.aveu || s.cur.ronde ? "Elle dort, cette fois. Le bout du rideau est resté dans son poing." : s.cur.fenetre && s.cur.present ? "Elle est assise au bord du lit, une main sur le loquet de la fenêtre. De l'autre, elle te fait signe de sortir." : "Elle a les yeux fermés. Elle retient son souffle.",
    firmin: "Il parle en dormant. Il dit : « Revenir à l'expéditeur. »", yvon: "Il dort. De temps en temps, son poignet ferre un poisson.", nestor: "Il dort la bouche ouverte. Une plume monte, descend, monte.",
  };
  const AT_HOME = {
    maelle: s => s.min >= 27 * 60 ? [N("Elle pétrit, le dos à la fenêtre."), s.cur.lu ? "Il est en retard, cette nuit. Celui qui passe." : "Chut. Il est là. Il s'est arrêté.", "Ne me dis rien. Je compte mes tours."]
      : s.cur.lu ? ["J'ai posé la valise devant la porte, du côté de la chambre. Comme ça, s'il ne vient pas, je l'aurai déjà dans la main.", "S'il vient... Je n'ai rien prévu, s'il vient."]
      : ["Tu entres sans frapper, toi. Ici, tout le monde frappe. C'est pour ça que personne n'entre.", "Je fais ma valise. Elle est prête depuis un mois. Je la défais le soir et je la refais, pour voir si j'oublie quelque chose.", N("Elle regarde la pièce. Elle n'oublie rien. Elle recommence quand même.")],
    bastien: () => ["La porte était ouverte ? ...Elle est toujours ouverte. C'est pour le courant d'air."],
    tibere: s => s.cur.chante ? ["Elle m'a proposé la chambre du moulin. J'ai dit : demain.", "Il y a un creux dans cette maison, à sa taille. On ne remplit pas ça en une nuit. On s'assoit à côté, d'abord."]
      : ["Je dors mal, dans les lits. Chez nous, c'était la charrette. Il me bordait avec son manteau, et il gardait la manche dans la main. Pour être sûr.", "Sûr de quoi, il ne savait plus."],
    lison: s => s.day === 2 && !s.cur.sauvee ? ["Mes bottes se reposent. Elles ont beaucoup à marcher, ce soir.", "Euh. Non. Rien. Elles aiment bien se reposer."] : s.cur.sauvee ? ["Maman a dit que je pouvais laisser le bonnet, sur le crochet. Je voulais pas l'enlever, je voulais juste savoir si j'avais le droit."].filter(() => hung(s)).concat("Tu sais, on a parlé de papa. Maman rit, quand elle en parle. Personne me l'avait dit, qu'on avait le droit de rire.")
      : ["Faut pas descendre pieds nus, elle dit, maman. J'ai les pieds nus. Mais je suis pas descendue, je suis tombée."],
    rosalie: s => s.cur.sauvee ? ["Elle a voulu dormir dans mon lit. Elle prend toute la place.", "Je n'ai jamais aussi bien mal dormi."] : ["Chut. La petite fait semblant de dormir. Et moi, je fais semblant de la croire."],
    odile: s => Story.TALK.odile(s, 'home'), helene: s => s.cur.pardonne ? ["Il y a de la lumière à la cabane.", "Avant, quand je surveillais une lumière, c'était pour savoir combien de temps il me restait. Ce soir, je la regarde. C'est tout."]
      : s.cur.parole ? ["Je ferme toujours le verrou. Ce soir, je l'ai poussé, et je me suis demandé contre qui.", "Mathis dort du côté du mur, et moi du côté de la porte. On changera. Un jour."] : Story.TALK.helene(s, 'home'),
    mathis: s => s.cur.parole ? ["Je laisse la fenêtre ouverte. S'il tousse, je l'entendrai.", "Avant, j'écoutais ses pas, dans l'escalier. Pour savoir lequel c'était, comme papa. Maintenant, c'est plus facile. Il tousse toujours pareil."] : Story.TALK.mathis(s, 'home'),
    gaspard: s => s.cur.pardonne ? ["J'ai tendu la main vers la bouteille, tout à l'heure. Y avait pas de bouteille. Y avait la lampe de pêche.", "Je l'ai allumée. J'ai regardé la petite flamme, longtemps. C'est rien du tout, une lampe. C'est tout petit."]
      : [`Yvon ronfle. ${s.cur.ecoute ? "Il entend tout, sauf ça." : "Il est sourd, il le sait pas."} Moi, je ronfle, et je le sais. On fait un beau couple.`, "Je sais pas quoi faire de mes mains, le soir. Alors je les regarde."],
    sibylle: s => s.cur.trahi ? Story.TALK.sibylle(s, 'home') : ["Si c'est grave, assieds-toi. Si ça ne l'est pas, assieds-toi aussi, mais moins longtemps."],
    philemon: s => s.cur.verite ? ["J'ai dormi. Je vous le signale, parce que c'est un événement."] : s.cur.aveu ? ["J'avais dit que j'irais. J'y suis allé. Je suis resté derrière le mur, une heure.", "Je lui ai parlé de la voirie. Tout bas. Il n'a pas entendu. Venez, ce soir, je vous prie."]
      : ["Vous me trouvez en... en séance. Je siège.", N("Il est en chaussettes."), "Un village, cela se tient aussi la nuit. La nuit surtout. Je laisse la lampe allumée. Pour les administrés."],
    colombe: s => s.cur.aime ? ["Il m'a dit bonsoir, et il est parti. Puis il est revenu : il avait oublié quelque chose.", "Il ne savait plus quoi. On a cherché ensemble. Longtemps."]
      : ["Écoute celle-là : « Je ne sais pas si vous l'avez remarqué, mais il pleut moins fort devant chez vous. » C'est idiot. C'est merveilleux. C'est idiot.", "Mamie dit qu'elle dort. Elle me corrige la ponctuation."],
    ursule: s => s.cur.aime ? ["Le facteur est passé une seule fois, aujourd'hui. Il est entré.", "Je vais devoir me trouver autre chose à regarder, mon trésor."] : ["Je dors.", N("Elle a les yeux grands ouverts, et le rideau à la main."), "Je dors très bien. Le facteur vient de passer. Lui, il dort mal."],
    firmin: s => s.cur.aime ? ["Je ne sais plus quoi faire de mes dimanches. C'est le dimanche que j'écrivais.", "Elle m'a dit : « Écris quand même. Mais reste, pendant que je lis. »"] : ["Ah ! Non ! Ne regarde pas la table ! C'est du courrier ! C'est... administratif !", N("Il s'assoit sur la table.")],
    yvon: s => s.cur.semaine ? ["Ils sont encore au bord de l'eau, tous les deux.", "J'ai laissé la porte ouverte. J'ai mis trois assiettes. J'en avais que deux, y a un couvercle."] : s.cur.ecoute ? ["Entre. Doucement, la porte grince. Deux ans que je l'entends grincer, celle-là.", "Le petit dort. Moi, j'écoute."] : s.cur.lait || s.cur.question || s.cur.entendu ? ["Entre. Pas la peine de crier, tu le sais bien.", "Le petit dort. Faut parler doucement."] : ["Hein ? ENTRE ! ...T'es déjà dedans ? Bon.", s.cur.parole ? "Gaspard a fendu tout mon bois. J'en ai pour six hivers. Je lui ai dit : si ça te reprend, fends la table." : "Le petit dort. Faut crier doucement."],
    basile: () => ["Après 20 h, je ne vends plus rien. Tu peux me croire, après 20 h.", "C'est l'heure la plus longue. Le jour, on a toujours quelqu'un à qui mentir. La nuit, il faut se débrouiller tout seul."],
    nestor: s => s.min < 12 * 60 ? ["Chut ! Papi pêche en dormant. Des fois, il attrape."] : ["Je raconte une histoire à Paulette. Elle veut toujours la même.", "C'est l'histoire d'une poule qui rentre."],
  };
  const talk = (s, id) => { if (!asleep(s, id)) return AT_HOME[id](s).filter(Boolean); const d = DREAM[id]; return [N(typeof d === 'function' ? d(s) : d)]; };

  // On entre partout, sauf à la tour, et chez Sibylle quand elle cache quelqu'un. Renvoie ce qu'on lit devant une porte close, ou null.
  function closed(s, house) {
    if (s.cur.suit) return [N("Pas maintenant. Lison te tient la main.")];
    if (house.id === 'tour') return [N(s.cur.reve ? "Un balai barre la porte. Dessus, un papier : « Il dort. » Au dos, un tampon de la mairie." : s.cur.cloche ? "La corde se balance encore. Anselme a déjà les mains abîmées." : "La porte de la tour est fermée. Par la fente, on voit pendre un bout de corde. Coupé net. Pas usé : coupé.")];
    if (s.end) return [N("Tout le monde est dehors, sous l'arbre.")];
    const hiding = house.id === 'soins' && !s.cur.trahi && !s.cur.parole && living(s, 'soins').some(id => id !== 'sibylle');
    return hiding && !knows(s, 'sibylle', 'mot') ? [N("Tu frappes. À l'intérieur, une voix d'enfant s'arrête net. Puis plus rien. Un silence qui se retient de respirer.")] : null;
  }
  // Ce qui se passe une fois la porte passée.
  function welcome(s, house) {
    if (house.id !== 'soins' || s.cur.trahi || s.cur.parole || !living(s, 'soins').includes('helene')) return null;
    return [N("Tu as frappé doucement. « La lampe est éteinte. » Un verrou a glissé."), ...(knows(s, 'mathis', 'cache') || !living(s, 'soins').includes('mathis') ? [] : [note('mathis', 'cache'), ["Mathis", "C'est qui ? ...C'est moi qui ai mis le feu, tu sais. J'avais allumé la lampe. Tu diras pas qu'on est là ? Promis ?"], note('mathis', 'faute'), set('promis')])];
  }

  // ---------------------------------------------------------------- Collisions
  const size = t => t.wall ? null : t.hw ? [t.hw, t.d] : FOOT[t.f || t.k];
  function solid(id, x, y) {
    const r = ROOMS[id];
    if (Math.abs(x - r.door) < 13 && y > r.h - 8) return y > r.h + 14;
    if (x < 13 || x > r.w - 13 || y < WALL + 7 || y > r.h - 3) return true;
    return r.things.some(t => { const f = !t.wall && !t.on && FOOT[t.f || t.k]; return f && Math.abs(x - t.x) < f[0] && y < t.y + 1 && y > t.y - f[1]; });
  }
  const blocked = (id, x, y) => solid(id, x - 4, y) || solid(id, x + 4, y) || solid(id, x - 4, y - 3) || solid(id, x + 4, y - 3);
  const ways = {}, route = (id, from, to) => (ways[id] ||= World.router(ROOMS[id].w, ROOMS[id].h + 16, (x, y) => solid(id, x, y)))(from, to);

  // D'où l'on regarde ce qui est au mur : du pied du mur, ou de devant le meuble qui est dessous.
  const foot = (id, t) => Math.max(WALL + 8, ...ROOMS[id].things.filter(o => !o.wall && FOOT[o.f || o.k] && Math.abs(o.x - t.x) < FOOT[o.f || o.k][0] + 4 && o.y - FOOT[o.f || o.k][1] < WALL + 12).map(o => o.y + 4));
  // Le meuble que l'on regarde, depuis un point de la pièce.
  function near(s, id, x, y) {
    let best = null, bd = 15;
    for (const t of ROOMS[id].things) {
      if (!t.say || (t.on && !t.on(s))) continue;
      const f = size(t), d = f ? Math.hypot(Math.max(0, Math.abs(x - t.x) - f[0]), y > t.y ? y - t.y : Math.max(0, t.y - f[1] - y)) + Math.abs(x - t.x) * 0.04 : Math.hypot(Math.max(0, Math.abs(x - t.x) - 5), y - foot(id, t)) * 0.9;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }

  const api = { ROOMS, WALL, FOOT, asleep, lying, living, home, talk, closed, welcome, solid, blocked, route, near, HABITS, passing, evening, onTop };
  if (node) module.exports = api; else root.Rooms = api;
})(this);
