// Le récit : habitants, emplois du temps, dialogues, histoires croisées.
(function (root) {
  'use strict';
  const Story = root.Story || require('./story.js');
  const { has, knows, where, memCount, joyCount, fx: { note, give, giveForever, take, set, sfx, plan, geste, act, joy, memory } } = Story;

  const NAMES = {
    maelle: "Maëlle", bastien: "Bastien", tibere: "Tibère", odile: "Odile", anselme: "Anselme", lison: "Lison", rosalie: "Rosalie", gaspard: "Gaspard", helene: "Hélène",
    mathis: "Mathis", sibylle: "Sibylle", philemon: "Philémon", colombe: "Colombe", firmin: "Firmin", yvon: "Yvon", ursule: "Ursule", basile: "Basile", nestor: "Nestor", agathe: "Agathe",
  };
  const ROLES = {
    maelle: "La boulangère", bastien: "Le forgeron", tibere: "Musicien de passage", odile: "La dame du moulin", anselme: "Gardien de la cloche", lison: "La petite de l'auberge", rosalie: "L'aubergiste",
    gaspard: "Bûcheron, ami de tous", helene: "La femme de Gaspard", mathis: "Le fils de Gaspard", sibylle: "La guérisseuse", philemon: "Le bailli", colombe: "La couturière", firmin: "Le facteur", yvon: "Le pêcheur",
    ursule: "Grand-mère de Colombe", basile: "Le colporteur", nestor: "L'enfant aux poules", agathe: "Lingère au Relais du Col",
  };
  const ITEMS = {
    grelot: "Grelot du Tilleul", pain: "Pain de Maëlle", corde: "Corde d'acier", lettre: "Lettre de Maëlle", sifflet: "Sifflet du meunier", page: "Page arrachée", oeuf: "Œuf de Duchesse",
    gateau: "Petit gâteau", cle: "Clé de la maison", bonnet: "Bonnet de laine", herbe: "Sauge blanche", poule: "Poule", clous: "Deux clous", bol: "Soupe d'Odile", courrier: "Lettres de Firmin", mot: "Mot d'Yvon",
  };
  const MEMORIES = { fer: "Le pain et le fer", chant: "La berceuse du meunier", cloche: "La cloche muette", lucioles: "Onze lucioles", maison: "La maison de Gaspard", page: "La page arrachée", anis: "Le troisième bonbon", lait: "Un petit pot de lait", semaine: "Une semaine", reve: "Un beau rêve" };
  // Sous le tableau de chaque souvenir.
  const VISIONS = { fer: ["Elle écrivait. Il forgeait.", "Ils se disaient la même chose."], chant: ["Quarante ans de place, entre eux.", "Et quelqu'un pour les asseoir."], cloche: ["Un coup par minute.", "Il avait quarante ans à sonner."], lucioles: ["Chacune se taisait", "pour protéger l'autre."], maison: ["Personne n'a franchi la barrière.", "Personne n'est parti."], page: ["Toute sa vie, il avait dit : « il a été ».", "Cette nuit, il a dit : « j'ai »."], anis: ["Ils ne se cherchaient pas.", "Ils le cherchaient, lui."], lait: ["Elle le disait à un sourd.", "Il attendait la suite."], semaine: ["Elle avait dit : une semaine.", "Il n'avait pas bougé."], reve: ["Celle qui l'avait endormi", "a sonné à sa place."] };
  const JOYS = { poules: "Trois poules et un colonel", gateau: "Dix ans", poisson: "Le Vieux Barbu", lettres: "La soixantième lettre", lunettes: "Sur la tête", discours: "Un discours plus court", bonnet: "Le bonnet de Jean", cache: "Trouvée !", verre: "Un verre plein", soupe: "La soupe est à midi", bateau: "Il flotte !", chat: "Propriétaire : le village", clous: "Dix-huit et deux", lampe: "Après la pluie", grenouille: "Le chœur du lac", ricochet: "Cinq ricochets", oreille: "Dur d'oreille", rhume: "Un vrai rhume", facteur: "Cinq portes", garde: "Une nuit entière", refrain: "À peu près juste", envers: "Côté envers", guet: "Quatre heures et demie", ronde: "Tout le monde est là", minuit: "Du monde, la nuit" };

  // Les histoires de chacun. Toutes finies, le carnet noue un ruban à son portrait.
  const ARCS = { maelle: ['fer', 'gateau', 'guet'], bastien: ['fer', 'clous', 'guet'], tibere: ['chant', 'refrain'], odile: ['chant', 'soupe'], anselme: ['page', 'cloche', 'soupe', 'reve'], lison: ['lucioles', 'cache', 'minuit'], rosalie: ['lucioles', 'bonnet', 'clous', 'minuit'], gaspard: ['maison', 'verre'], helene: ['maison', 'garde'], mathis: ['maison', 'bateau', 'gateau'], sibylle: ['garde', 'rhume', 'reve'], philemon: ['page', 'discours', 'soupe', 'ronde'], colombe: ['lettres', 'envers'], firmin: ['lettres', 'facteur'], yvon: ['oreille', 'lait', 'semaine', 'poisson'], ursule: ['lait', 'lunettes', 'ronde'], basile: ['anis', 'bonnet'], nestor: ['poules', 'oreille', 'semaine'], agathe: ['semaine'] };

  const NOTES = {
    maelle: { pas: "Elle allume son four à 3 h. À 4 h et demie, chaque nuit, un pas lourd s'arrête devant chez elle, puis repart. Elle n'a jamais regardé qui c'est.", pere: "Le forgeron est son père. Ils vivent à deux cents pas l'un de l'autre et ne se parlent plus depuis onze ans.", ponton: "Les deux premiers soirs, de 17 h à 20 h, elle s'isole sur le ponton du lac.", depart: "Elle quitte le village le 3e jour, par la porte nord. À 9 h, il sera trop tard." },
    bastien: { guet: "Chaque nuit, à 4 h et demie, il vient voir si la cheminée de la boulangerie fume. Il dit qu'il regarde le vent.", pain: "Il dit que le pain d'ici ne vaut rien. Il a fini celui de Maëlle jusqu'à la miette.", lire: "Il ne sait pas lire. Sa femme lisait pour lui. Depuis sa mort, il le cache.", moules: "Onze moules à pain sous l'établi : un par anniversaire, jamais offerts.", compte: "Il tape en musique : un, deux, trois. Le deux est long. Sa femme chantait par-dessus." },
    tibere: { chantent: "Personne, ici, n'avoue qu'il chante. Tibère est sûr que si, dès qu'il a le dos tourné.", corde: "Il lui faut une corde d'acier pour son luth. Un forgeron saurait tirer ce fil.", chanson: "Il cherche le village d'où vient une berceuse dont il ne connaît pas la fin.", couvert: "Il avait promis à Armand de rentrer avant la neige. Armand a mis son couvert tous les soirs.", armand: "Un vieil homme sans mémoire l'a élevé : Armand, le mari d'Odile." },
    odile: { bols: "Elle met deux bols sur la table depuis quarante ans.", berceuse: "Dès 20 h, au banc du lac, elle fredonne la berceuse d'Armand en entier. Tu en connais la fin." },
    anselme: { chat: "Il dit « Ah, tu es là » au chat qui veille avec lui. Depuis le temps, c'est devenu son nom.", tombe: "Dès 21 h, il veille une tombe vide au cimetière, à l'ouest de la tour.", faute: "Il dormait la nuit où cinq personnes se sont perdues dans la brume. La cloche aurait dû les guider.", anis: "Quatre fois l'an, quelqu'un pose un bonbon sur les deux pierres Vasseur. Toujours après minuit, quand Anselme est rentré.", reve: "La nuit de la brume, il a fait le plus beau rêve de sa vie. Il a ouvert la porte en sifflant. Depuis, il dort deux heures, assis." },
    lison: { minuit: "Le 1er soir, elle s'est levée pour voir minuit. Elle voudrait savoir s'il y a du monde, la nuit. Si tu en vois au moins trois, elle te croira.", chat: "Elle a appelé le chat Printemps. Comme ça, il y en a au moins un qui rentre le soir.", lucioles: "Elle veut des lucioles pour sa maman, « parce qu'elle pleure quand il fait noir ».", fugue: "Le 2e soir, dès 19 h, elle part seule au bois. La brume se referme derrière elle.", son: "Dans la brume, les yeux ne servent à rien. Il faudrait un son qui porte jusqu'au bois.", cailloux: "Elle a inventé une chanson à cailloux. On peut la répéter, mais seulement à quelqu'un qui chante." },
    rosalie: { pere: "Elle dit que le père de Lison rentrera au printemps. Elle baisse les yeux en le disant.", verite: "Jean ne reviendra pas. Lison le savait depuis le début.", balcon: "Il manque deux clous au balcon posé par Jean. Elle a raconté à Lison qu'il y avait des guêpes.", faux: "Elle fredonne un air de Jean, avec sa fausse note. Chanté juste, elle ne le reconnaît pas." },
    gaspard: { soeur: "Il dit qu'Hélène est « chez sa sœur, dans le Nord », et que la lampe est tombée toute seule.", verre: "Le soir, à l'auberge, sa version change : il a crié. Seulement crié.", vrai: "Il a balayé la table du bras. La lampe a brûlé la main de Mathis. Il l'a dit, sans rien enlever." },
    helene: { chat: "Elle appelle le chat Personne. « À qui tu parles ? À personne. » Elle n'aimait pas mentir.", cachee: "Elle se cache chez Sibylle avec Mathis. Elle partira le 3e jour avec la carriole de 9 h.", jours: "Le matin, il réparait ce qu'il avait cassé la nuit. Le village voyait les réparations." },
    mathis: { cache: "Il est caché chez la guérisseuse. De 14 h à 17 h, il taille un bateau dans le potager. Tu as promis de te taire.", faute: "Il croit que l'incendie est de sa faute, parce qu'il avait allumé la lampe.", anniv: "Il a dix ans le 2e jour. Personne n'est censé le savoir.", fleurs: "Au fond du potager, il pousse de grandes fleurs violettes. Sibylle les arrache avant qu'elles s'ouvrent, et elle se lave les mains trois fois." },
    sibylle: { herbes: "Elle ne parle qu'aux gens utiles : il lui faut trois brins de sauge blanche, cueillis dans le bois.", mot: "Le mot de passe de sa porte : « La lampe est éteinte. »", assiettes: "Trois fois, elle a recousu la main d'Hélène. « Attention aux assiettes », elle disait. Elle savait.", veille: "Elle dort habillée, dans son fauteuil, au cas où l'on frapperait. Elle a donné son lit à Hélène.", pavot: "Elle recoud les gens sans rien pour la douleur : on mord dans une cuillère. Du pavot, elle dit qu'elle n'en a pas.", six: "Le pavot du bailli, c'est elle qui l'a préparé. Elle avait seize ans. Six têtes. On lui avait dit : pour quelqu'un qui souffre trop." },
    philemon: { ronde: "Il marche en dormant. Après minuit, il essaie toutes les poignées du village. Il demande si on est rentré, et il compte ceux qui manquent.", registre: "Son père tenait le registre du village. Il y manque une page : « l'usure du temps », dit-il.", couteau: "C'est lui qui a coupé la corde, à dix-sept ans, sur l'ordre de son père." },
    colombe: { lettres: "Un inconnu lui écrit chaque semaine. Elle en parle à tout le monde, surtout au facteur.", page: "Philémon lui avait demandé de brûler une page du registre. Elle ne brûle pas les pages.", lait: "Vers 2 h du matin, sa grand-mère sort avec un pot de lait. Elle rentre avec du sable plein les chaussures.", ourlets: "Dans les ourlets, côté envers, elle brode un mot pour chacun : Maëlle, Philémon, Nestor. Personne n'a jamais regardé." },
    firmin: { enveloppes: "Chaque premier du mois, une enveloppe arrive pour Yvon. Pas un mot dedans : des pièces. Le cachet vient du Relais du Col, au nord. Il y en a eu vingt-trois.", retour: "Retour, le pigeon, est né au Relais du Col. S'il avait faim, il rentrerait chez lui. Quelqu'un le nourrit en cachette.",
      encre: "Il a les doigts pleins d'encre bleue. Pour un facteur, c'est beaucoup.", auteur: "C'est lui, l'inconnu des lettres. Il a peur que Colombe soit déçue.", portes: "Il écrit aussi à ceux qui ne reçoivent jamais rien. Il en avait assez de faire semblant de chercher." },
    yvon: { cachet: "Il ne savait pas quand la mère de Nestor reviendrait. Mais il savait où elle était. Il n'a rien dit : il a peur qu'elle le reprenne.", chat: "Il appelle le chat Poisson. Il crie « POISSON ! », et le chat arrive.", barbu: "Trente ans qu'il poursuit le même silure. Il te prête sa canne.", sourd: "Il n'est pas sourd. Il l'est devenu le jour où Nestor lui a demandé quand sa mère reviendrait.", pourquoi: "Il entend tout ce qu'Ursule lui dit, la nuit. Il voudrait lui demander pourquoi. Mais un sourd ne pose pas de questions." },
    ursule: { ronde: "Tout le village entend Philémon essayer les poignées, la nuit. Personne ne lui a jamais répondu.", chat: "Elle appelle le chat Commissaire : il passe partout, il voit tout, il ne dit rien.", lavoir: "Elle voit tout depuis le lavoir. Quand tu ne sais plus où aller, va lui parler.", soeur: "Hélène est fille unique. Il n'y a pas de sœur dans le Nord, et tout le village le sait.", corde: "La nuit de la brume, elle a vu le fils du bailli traverser la place, une corde sur l'épaule.", petit: "Les Vasseur étaient trois frères. Le petit avait dormi dans le creux du Tilleul, la nuit de la brume.", jeanne: "Sur Jeanne, la laitière, elle a dit quatre mots. Pour un canard, elle en dit cent.", message: "Jeanne lui avait confié un mot pour Yvon : « Ce soir à la lisière, pas au lac. » Elle ne l'a pas porté. Elle ne le raconte qu'à Yvon, la nuit, tout bas." },
    basile: { lingere: "Au Relais du Col, une lingère, Agathe, lui demande à chaque voyage s'il fait froid au bord du lac. Elle n'a jamais dit pour qui.", nouvelle: "C'est lui qui a porté la nouvelle à Rosalie, l'hiver dernier. La petite écoutait derrière la porte.", sous: "Le lendemain, Lison lui a acheté un flacon d'élixir, trois sous, « pour papa ». Il n'arrive pas à les dépenser.", anis: "À 1 h du matin, au cimetière, il pose deux bonbons. Il garde le troisième.", nom: "Il s'appelle Basile Vasseur. Il voudrait qu'on ne touche à rien." },
    nestor: { poules: "Il a perdu trois poules : Duchesse, Brioche et Colonel. Elles sont quelque part dans le village.", pleure: "Papi est sourd, il faut crier. Mais quand Nestor pleure, la nuit, il arrive tout de suite.", siffle: "Il appelle ses poules en sifflant trois notes. Il ne sait plus qui les lui a apprises." },
    agathe: { retard: "Elle avait dit une semaine. Elle a eu huit jours de retard, puis un mois. Après, elle n'a plus su comment rentrer.", matin: "Le 3e jour, de 7 h à 9 h, elle regardera Nestor de loin, derrière le moulin. Puis elle repartira." },
  };

  const PLACE_NAMES = {
    etal: "Boulangerie", place_e: "Grand-place", place_w: "Grand-place", place_s: "Grand-place", place_n: "Grand-place", place_o: "Grand-place", place_a: "Grand-place", place_l: "Grand-place", place_u: "Grand-place", place_f: "Grand-place", place_p: "Grand-place", place_b: "Grand-place",
    ponton: "Ponton", banc: "Banc du lac", quai: "Banc du lac", forge: "Forge", forge_m: "Forge", table_b: "Auberge", table_t: "Auberge", table_g: "Auberge", table_f: "Auberge", auberge: "Auberge", auberge_l: "Auberge",
    tour: "Tour", tour_p: "Tour", tour_s: "Tour", tombe: "Cimetière", tombe_p: "Cimetière", tombe_b: "Cimetière", moulin: "Moulin", rive: "Rive du lac", lisiere: "Lisière", lisiere_l: "Lisière", clairiere: "Clairière", porte: "Porte nord", porte_b: "Porte nord", porte_h: "Porte nord", porte_m: "Porte nord", porte_c: "Porte nord", porte_f: "Porte nord",
    chantier: "Chez Gaspard", barriere: "Potager", seuil: "Chez Sibylle", jardin: "Potager", potager: "Potager", soins: "Chez Sibylle", seuil_h: "Chez Sibylle", seuil_f: "Chez Sibylle", rive_u: "Rive du lac", perron: "Mairie", atelier: "Atelier", atelier_f: "Atelier", lavoir: "Lavoir", lavoir_u: "Lavoir", lavoir_f: "Lavoir", rive_m: "Rive du lac", rive_n: "Rive du lac", rivage: "Cabane", poulailler: "Moulin", poulailler_a: "Moulin", poulailler_y: "Moulin", porte_a: "Porte nord", rive_a: "Rive du lac", lavoir_a: "Lavoir", fournil: "Boulangerie", guet: "Boulangerie", marche: "Auberge", ronde: "Atelier", cachette: "Derrière le puits",
  };

  const HOME = { maelle: 'boulangerie', bastien: 'forge', tibere: 'auberge', odile: 'moulin', anselme: 'tour', lison: 'auberge', rosalie: 'auberge', gaspard: 'ruine', helene: 'soins', mathis: 'soins', sibylle: 'soins', philemon: 'mairie', colombe: 'atelier', firmin: 'poste', yvon: 'cabane', ursule: 'atelier', basile: 'auberge', nestor: 'cabane', agathe: 'cabane' };
  const lives = (s, id) => (id === 'gaspard' && s.cur.parole ? 'cabane' : HOME[id]);

  // Où se trouve chacun : [heure de début, lieu]. « home » : chez soi, on peut frapper. « gone » : absent.
  const noon = s => s.cur.midi && s.day >= s.cur.midi; // le lendemain de l'aveu, Philémon et Anselme vont voir Odile
  const launch = s => s.cur.lac && s.day >= s.cur.lac; // le lendemain de la barrière, Mathis a le droit d'aller au lac
  // Le deuxième jour, il pleut. De 0 (sec) à 1 (averse) : une bruine dès l'aube, l'averse de 13 h à 16 h, une éclaircie au couchant. `rainy` : on ne parle que de l'averse.
  const drizzle = [[6, 0.2], [7.5, 0.45], [10, 0.3], [12.8, 0.5], [13.2, 1], [15.8, 1], [16.3, 0.5], [17.4, 0.25], [18, 0]];
  const rain = s => { if (s.end || s.day !== 2 || !s.loop) return 0; const h = s.min / 60, i = drizzle.findIndex(([at]) => h < at); if (i < 1) return i ? 0 : drizzle[0][1]; const [a, v] = drizzle[i - 1], [b, w] = drizzle[i]; return v + (w - v) * (h - a) / (b - a); };
  const rainy = (c, s) => rain(s) > 0.6;
  const late = s => !!s.cur.reste && s.cur.reste === s.day; // ce soir, Anselme a promis de rester après minuit
  const guard = s => !!s.cur.garde && s.cur.garde === s.day && !s.cur.trahi; // cette nuit, Hélène garde la porte de Sibylle
  const naps = s => !!s.cur.reve && (s.cur.late || {}).reve === s.day; // cette nuit, Anselme dort, et on sonne à sa place
  const vigil = s => naps(s) || !!s.cur.flacon && !!s.cur.verite && !s.cur.reve && !s.cur.trahi && !late(s) && !guard(s); // Sibylle monte à la tour, une fois que Philémon a parlé
  const DAYS = (from, to, days = [1, 2]) => days.map(d => [d, from, to]);
  const HEMS = ['maelle', 'philemon', 'nestor'], hem = (s, id) => knows(s, 'colombe', 'ourlets') && !s.keep.joy.envers && !(s.cur.ourlets || {})[id] && !s.cur.items.oeuf && s.day < 3 && !(id === 'philemon' && s.cur.aveu) && !(id === 'nestor' && s.cur.items.poule >= 3), hemmed = id => s => { (s.cur.ourlets ||= {})[id] = 1; return null; }; // les mots brodés, côté envers
  const coming = s => s.day === 3 && !!s.cur.venue; // elle a promis de regarder de loin, une fois
  const absent = (s, id) => id === 'agathe' && !s.keep.mem.semaine; // la dernière nuit, qui n'est pas au village
  const SCHEDULE = {
    maelle: s => s.day < 3 ? [[6, 'etal'], [13, 'place_e'], [17, 'ponton'], [20, 'home'], [27, 'fournil'], [28.5, 'home']] : s.cur.adieu ? [[6, 'forge_m'], [19, 'place_e']] : [[6, 'porte'], [9, 'gone']],
    bastien: s => s.day === 3 ? (s.cur.adieu ? [[6, 'forge']] : s.cur.lu ? [[6, 'porte_b'], [9, 'forge']] : [[6, 'forge']]) : s.cur.lu ? [[6, 'forge']] : [[6, 'forge'], [19, 'table_b'], [23, 'home'], [28.5, 'guet']],
    tibere: s => s.day === 1 ? [[6, 'gone'], [10, 'place_w'], [19, s.cur.accord ? 'quai' : 'table_t']] : [[6, 'home'], [8, 'place_w'], ...(s.day === 2 || s.cur.accord ? [[19, s.cur.accord ? 'quai' : 'table_t']] : [[14, 'gone']])],
    odile: () => [[6, 'home'], [7, 'moulin'], [12, 'place_n'], [16, 'home'], [19.5, 'banc']],
    anselme: s => [[6, 'tour'], [12, noon(s) ? 'place_a' : 'place_s'], [14, 'tour'], [20.5, s.cur.cloche && !late(s) ? 'tour' : 'tombe'], ...(late(s) ? [[28, 'home']] : [])],
    lison(s) {
      const morning = s.cur.cache && !s.cur.trouvee ? 'cachette' : 'place_l';
      if (s.day === 1) return [[6, 'home'], [8, morning], [12, 'rive'], [18, 'auberge_l'], [21, 'home'], [24, 'marche'], [25.5, 'home']];
      if (s.day === 2) return s.cur.sauvee ? [[6, 'auberge_l'], [23, 'home']] : [[6, 'home'], [8, morning], [12, 'lisiere_l'], [17, 'auberge_l'], [19, 'clairiere']];
      return s.cur.sauvee ? [[6, 'home'], [8, 'auberge_l'], [22, 'home']] : [[6, 'gone']];
    },
    rosalie: s => s.day === 1 || s.cur.sauvee ? [[6, 'auberge'], [12, 'lisiere'], [14, 'auberge'], [23, 'home']] : s.day === 2 ? [[6, 'auberge'], [12, 'lisiere'], [14, 'auberge'], [20, 'place_s']] : [[6, 'lisiere'], [13, 'place_s']],
    gaspard: s => s.cur.trahi ? [[6, 'seuil']] : s.cur.parole ? [[6, 'home'], [7, 'barriere'], ...(s.cur.pardonne ? [[20, 'table_g'], [23, 'home']] : [[20, 'home']])] : [[6, 'chantier'], [17, 'table_g'], [23, 'home']],
    helene: s => s.cur.trahi ? [[6, 'gone']] : [...(s.cur.parole ? [[6, 'home'], [7, 'jardin'], [20, 'home']] : s.day === 3 ? [[6, 'porte_h'], [9, 'gone']] : [[6, 'home'], [21, 'jardin']]), ...(guard(s) ? [[24, 'seuil_h'], [29, 'home']] : [])],
    mathis: s => s.cur.trahi ? [[6, 'gone']] : s.cur.parole ? [[6, 'home'], [7, 'potager'], ...(launch(s) ? [[17, 'rive_m'], [19.5, 'potager']] : []), [20, 'home']] : s.day === 3 ? [[6, 'porte_m'], [9, 'gone']] : [[6, 'home'], [14, 'potager'], [17, 'home']],
    sibylle: s => [[6, 'home'], [7, 'soins'], [21, 'home'], ...(vigil(s) ? [[22, 'tour_s']] : [])],
    philemon: s => s.cur.aveu ? [[6, 'home'], [8, 'perron'], ...(noon(s) ? [[12, 'place_o'], [14, 'perron']] : []), [20.5, s.cur.cloche && !late(s) ? 'tour_p' : 'tombe_p']] : [[6, 'home'], [8, 'perron'], [12, 'place_p'], [14, 'perron'], [21, 'home'], ...(s.cur.ronde ? [] : [[24, 'ronde'], [26, 'home']])],
    colombe: () => [[6, 'home'], [8, 'atelier'], [15, 'lavoir'], [18, 'atelier'], [20, 'home']],
    firmin: s => [[6, 'home'], [7, 'porte_f'], [9, 'place_f'], [12, 'atelier_f'], [15, 'lavoir_f'], [18, 'table_f'], [21, 'home'], ...(guard(s) ? [[25, 'seuil_f'], [28, 'home']] : [])],
    yvon: s => [...(coming(s) ? [[6, 'poulailler_y'], [9, 'rivage']] : [[6, 'rivage']]), [21, 'home'], ...(s.day < 3 ? [[26, 'rivage']] : [])],
    ursule: s => [[6, 'home'], [7, 'lavoir_u'], [12, 'place_u'], [14, 'lavoir_u'], [20, 'home'], ...(s.day < 3 ? [[26, 'rive_u']] : [])],
    basile: s => s.day < 3 ? [[6, 'home'], [8, 'place_b'], [20, 'home'], [25, 'tombe_b'], [28, 'home']] : [[6, 'porte_c'], [9, 'gone']],
    agathe: s => [[6, 'gone'], ...(s.day === 2 && s.cur.envol_nord ? [[25, 'porte_a']] : coming(s) ? [[6, 'poulailler_a'], ...(s.cur.semaine ? [[9, 'rive_a'], [14, 'lavoir_a'], [17, 'rive_a']] : [[9, 'gone']])] : [])],
    nestor: s => coming(s) && s.cur.semaine ? [[6, 'home'], [7, 'poulailler'], [9, 'rive_n']] : launch(s) || s.cur.entendu ? [[6, 'home'], [7, 'poulailler'], [17, 'rive_n'], [19.5, 'home']] : [[6, 'home'], [7, 'poulailler'], [19, 'home']],
  };

  const UP = { lison: 'clairiere', rosalie: 'place_s', gaspard: 'seuil', basile: 'tombe_b', ursule: 'rive_u', yvon: 'rivage', helene: 'seuil_h', firmin: 'seuil_f', agathe: 'porte_a', maelle: 'fournil', bastien: 'guet', philemon: 'ronde' }, up = (s, id, place) => UP[id] === place || place === 'marche' || id === 'anselme' && late(s) || naps(s) && ['tour', 'tour_p', 'tour_s'].includes(place); // ceux qui sont dehors après minuit, et où

  // ---------------------------------------------------------------- Dialogues
  // Étapes : "texte" (la personne à qui on parle), [nom, texte] ('' = narration), effet, { ask: [[choix, étapes], ...] }.
  const N = t => ['', t];

  const sober = s => Math.max(1, Math.min(3, s.day - (s.cur.lac || s.day + 1) + 2)); // jours tenus par Gaspard depuis la barrière (sans date dans une ancienne partie)
  const TALK = {
    // ---- Le pain et le fer
    maelle(s, place) {
      if (place === 'fournil') return s.cur.rebord === s.day ? ["J'ai allumé plus tôt, cette nuit. La première miche est au four. Je la laisse noircir dessous, et je la pose sur le rebord.", "Après, je rentre. Je n'aurai rien vu, et toi non plus."]
        : knows(s, 'maelle', 'pas') ? ["Le four chauffe. À la demie de quatre heures, je serai rentrée.", s.day === 2 ? "C'est ma dernière fournée. Lui, il passera quand même, demain. Personne ne l'aura prévenu." : "Je suis toujours rentrée."]
        : ["Tu ne dors pas ? Moi, j'ai fini. Le four, ça s'allume à trois heures. Je prends l'air pendant qu'il chauffe.", "Mais je rentre avant la demie de quatre heures. Il y a quelqu'un qui passe.",
          N("Elle montre le chemin, devant l'étal. Il est vide."), "Toutes les nuits. Un pas lourd. Il s'arrête là, et il repart. La première fois, j'ai attrapé la pelle à pain.", "Maintenant, quand il a du retard, je rate ma fournée.", note('maelle', 'pas'), s.day === 2 ? "Celle-là, c'est la dernière. Il passera quand même, demain. Personne ne l'aura prévenu." : null,
          { ask: [["Qui est-ce ?", ["Je n'ai jamais regardé. Il y a une fenêtre, pourtant.", "Si j'ouvre et que c'est juste un monsieur qui rentre chez lui... Non. Je préfère le pas."]], ["Bonne fournée.", ["Merci. Va dormir, toi. Tu as une tête de pâte crue."]]] }];
      if (place === 'forge_m') return ["Il a accroché les onze moules au mur. Dans l'ordre. Le plus petit tient dans ma main.", "Je partirai quand même, tu sais. Au printemps. Mais on ne part pas pareil quand quelqu'un vous regarde partir."];
      if (place === 'porte') return [
        "Tu es tôt. Ou alors tu n'as pas dormi. Moi non plus.", "La carriole de Basile part à 9 h. Là-bas, il y a une vraie ville, avec trois boulangeries. Personne n'y connaîtra mon nom.", note('maelle', 'depart'),
        s.cur.items.lettre ? "Tu as encore ma lettre ? ...Alors il ne sait rien. Ce n'est pas grave. J'ai l'habitude qu'il ne réponde pas." : "J'ai cru entendre son pas sur la route. C'était le tien. Ne le prends pas mal.",
        s.cur.guet && !s.cur.lu ? "J'ai une moitié de miche dans mon sac. Celui qui passe me l'a laissée, dans le torchon. Il avait refait les plis." : null,
        where(s, 'helene') === 'porte_h' ? "La femme, là, sous le châle. Elle a posé un doigt sur ses lèvres quand je l'ai reconnue. Alors je ne l'ai pas reconnue." : null,
      ];
      if (place === 'ponton') {
        if (s.cur.lu) return ["Tu la lui as donnée. Je le vois à ta tête.", "Non, ne me dis rien. S'il a quelque chose à dire, il sait où est la porte nord. Le troisième jour, avant 9 h."];
        if (s.cur.items.lettre) return ["Donne-la-lui à la forge, quand il est seul. À l'auberge, devant les autres, il fera l'homme."];
        return [
          "Personne ne vient jamais jusqu'au bout du ponton. C'est pour ça que j'y suis.", s.day === 1 ? "Après-demain matin, je m'en vais. Pour de bon. Tu es la première personne à qui je le dis à voix haute. Ça fait drôle." : "Demain matin, je m'en vais. Pour de bon. Tu es la première personne à qui je le dis à voix haute. Ça fait drôle.", note('maelle', 'depart'),
          "Mon père, c'est Bastien. Le forgeron. Oui. Je sais. Tu nous as vus tous les deux et tu n'as rien deviné, c'est dire.", note('maelle', 'pere'),
          "Quand maman est morte, il a voulu que je reprenne la forge. J'ai dit non. Il a dit : « Alors, je n'ai plus personne. » J'étais debout devant lui.",
          "Après, je lui ai écrit. Des petits mots, sous sa porte. J'ai tout mis dedans. Il n'a jamais répondu. Même pas « arrête ».", plan('mots'),
          { ask: [
            ["Lui écrire une dernière fois ?", ["C'est fait. Elle est dans mon tablier depuis un mois. Elle sent la levure.", "Donne-la-lui, toi. Moi, je connais trop bien le bruit que fait une lettre sous cette porte.", give('lettre')]],
            ["Pars sans te retourner.", ["C'est ce qu'il dirait. Mot pour mot.", "C'est bien ça qui m'ennuie."]],
          ] },
        ];
      }
      if (place === 'place_e' && s.cur.adieu) return ["Je ne suis pas allée au ponton, ce soir. Tu l'entends ? Il tape encore.", "Il range la forge pour moi. Il range la même étagère depuis une heure."];
      if (place === 'place_e') return [
        s.day === 1 ? "J'ai vendu toute la fournée. Sauf à la forge. Il achète son pain au colporteur, du pain de trois jours ! Il doit le casser au marteau." : "Ça sent la brume, non ? Ma mère disait : un goût de fer et de lait. Je n'ai jamais aimé ça.",
        "Le soir, je vais au bout du ponton. C'est le seul endroit du village où l'on n'entend pas son enclume.", note('maelle', 'ponton'),
      ];
      if (place === 'etal' && hem(s, 'maelle')) return [N("Tu montres le bas de son tablier, côté envers."), "Quoi ? J'ai une tache ?", N("Elle le retourne. C'est brodé tout petit, en fil blanc : « J'aime bien celle qui est brûlée. »"),
        "...Colombe m'en prend une par semaine. Je croyais que c'était par pitié.", N("Elle lisse le tablier du plat de la main. Il n'avait pas un pli."), hemmed('maelle'), "Je vais lui en garder une. Tu n'as rien vu."];
      if (s.cur.items.oeuf) return ["Un œuf de Nestor ! Il m'en manque toujours un. Un seul, tous les matins. C'est une malédiction de boulangère.", take('oeuf'),
        N("Elle bat, elle verse, elle enfourne. Un petit gâteau rond. Elle prend la poche à sucre, et s'arrête."), "À quel nom ?",
        { ask: [...(knows(s, 'mathis', 'anniv') ? [["Mathis.", s.cur.parole ? ["Mathis ? Je l'ai vu, au potager. Dix ans, déjà ?", N("Elle repose la poche à sucre, et prend la plus fine."), "Il y aura du sucre sur les bords. Les enfants commencent toujours par là.", give('gateau')] : ["Mathis ? Le petit de Gaspard ? Mais je croyais qu'il était dans le Nord, chez...", N("Elle regarde le gâteau. Elle regarde la maison de Sibylle, au loin."), "D'accord. Je n'ai rien demandé. Et je n'ai rien écrit.", give('gateau')]]] : []),
          ["Laisse-le sans nom.", ["Un gâteau pour personne. C'est toujours quelqu'un, personne.", give('gateau')]]] }];
      if (s.cur.items.pain) return ["Garde-la au chaud contre toi. Ou partage-la. Le pain, ça se mange à deux, sinon c'est juste de la nourriture."];
      return [
        "Bonjour ! Tu as de l'écorce dans les cheveux. Tu as dormi sous le Tilleul ? Ça porte bonheur, ou alors ça enrhume.", "Tiens, une miche. Elle est trop cuite, j'en brûle une par fournée. Je le fais exp... Enfin, ça arrive.", give('pain'),
        "Je connais quelqu'un qui les aimait comme ça. Noires dessous. Il disait que ça avait du caractère.",
      ];
    },

    bastien(s, place) {
      if (place === 'guet') return s.cur.guet ? ["Il en reste la moitié. Faut pas la laisser au froid."] : s.cur.rebord === s.day ? [
        N("Bastien est à sa place, sur le chemin. Mais il ne regarde pas la cheminée. Il regarde le rebord de la fenêtre. Il y a un torchon plié, et ça fume."), "C'est à qui, ça ?",
        { ask: [["C'est pour celui qui passe.", [N("Il se retourne. Il n'y a personne d'autre."), "...Elle m'a vu ?", N("Tu fais non de la tête."), "Bon.",
          N("Il soulève un coin du torchon. Il passe le pouce sous la croûte. C'est noir. Il s'essuie le pouce sur la chemise, et il recommence."), act('bastien', 'larme'),
          N("Il rompt la miche. Il en mange une moitié debout, sans se presser. L'autre, il la remet dans le torchon, et il refait les plis."), "Chez nous, on finissait jamais le pain. On en laissait pour celle qui se lève.", set('guet'), joy('guet')]],
          ["Je ne sais pas.", ["Alors j'y touche pas.", N("Il ne s'en va pas non plus.")]]] }]
        : knows(s, 'bastien', 'guet') ? ["Ça fume. Bon.", "Je prenais l'air. Je l'ai pris."]
        : [N("Bastien est planté sur le chemin, en chemise. Il a la tête levée vers le toit de la boulangerie."), "Bon. Ça fume.", N("Il te voit."), "Je regarde le vent.",
          { ask: [["Il n'y a pas de vent.", [N("Il réfléchit."), "Non.", "Si ça fume, c'est qu'elle est levée. Si elle est levée, c'est qu'elle est pas malade. C'est tout.", note('bastien', 'guet'), "De ma fenêtre, la nuit, on voit la cheminée. On voit pas la fumée.", "Et puis j'habite à côté.", N("La forge est à l'autre bout de la place.")]], ["Bonne nuit.", ["C'est ça. Bonne nuit."]]] }];
      if (place === 'porte_b') return ["Elle est là ? Dis-moi qu'elle est encore là."];
      if (place === 'table_b') {
        if (s.cur.items.lettre) return ["Une lettre ? Range ça. Range ça, je te dis ! Pas ici.", "...Viens à la forge, demain. Quand il fait jour. Quand il n'y a personne."];
        return ["Je bois une bière. Une. Je ne suis pas Gaspard.", "Il y a onze ans, à cette table, on était trois. Le banc est plus grand qu'il n'en a l'air."];
      }
      if (place === 'forge' && s.day < 3 && knows(s, 'tibere', 'chantent') && !knows(s, 'bastien', 'compte') && !s.cur.items.lettre) return [
        N("Bastien frappe. Un, deux. Il attend. Trois. Son pied bat la mesure. Il te voit."), "Quoi ? Je compte.", N("Tu bats la mesure avec lui, du bout du doigt."),
        "...C'est ma femme. Elle disait que le fer, si on lui chante rien, il boude. Alors elle chantait, et moi, je tapais.", "Le deux est long. Tout le monde le fait trop court.", note('bastien', 'compte')];
      if (place === 'forge' && knows(s, 'rosalie', 'balcon') && !s.keep.joy.clous && !s.cur.items.clous && !s.cur.items.lettre && (s.day < 3 || s.cur.adieu)) return [
        N("Tu montres deux doigts, puis le toit bleu de l'auberge."), "Le balcon de Jean.",
        N(s.cur.lu ? "Il ouvre la boîte à clous. Il écarte les lettres de Maëlle du bout des doigts, comme on pousse un oiseau." : "Il prend une boîte sur l'étagère et te tourne le dos pour l'ouvrir. Trop tard. Il y a très peu de clous, là-dedans. Et beaucoup de papier."),
        "Il m'en avait commandé vingt. J'en ai compté dix-huit. Il a vu. Il a rien dit. Juste : « Je repasserai. »", "Tiens. Range ta bourse. Ils sont à lui.", give('clous')];
      if ((s.cur.doux || s.cur.lu) && knows(s, 'tibere', 'corde') && !s.cur.items.corde && !s.cur.corde_ok) return [s.cur.lu ? (s.cur.doux ? "Je t'attendais. Je te dois un pain, et le reste." : "Je t'attendais. Je te dois une lettre.") : null, "Une corde de luth. Du fil d'acier, tiré fin. J'ai ça.", "Tiens. Et ne va pas raconter que je fais dans la dentelle.", give('corde')];
      if (s.cur.adieu && place === 'forge') return ["Elle dit que mes moules sont trop lourds.", "Elle a raison. Je les ai faits comme on se défend. Je vais lui en faire un douzième, plus léger."];
      if (s.cur.lu) return s.day === 3
        ? (s.cur.tard ? ["Elle est partie ce matin. Si j'avais su lire un jour plus tôt.", "Une journée. Onze ans, et il m'a manqué une journée."] : ["J'y étais. À vingt pas d'elle, derrière la porte nord. Je n'ai pas réussi à avancer.", "Tout seul, je n'y arrive pas. Il m'aurait fallu quelqu'un à côté de moi."])
        : ["Le troisième jour, porte nord, avant 9 h. J'y serai. Viens aussi, si tu peux. J'ai les jambes moins solides que les bras.", "Laisse-moi, maintenant. J'ai onze moules à polir."];
      if (s.cur.items.lettre) return [
        "Une lettre. Pour moi.", N("Il s'essuie les mains, deux fois. Il prend la feuille et la regarde longtemps, avec application. Elle est à l'envers."),
        "Hm. Oui. Bon. C'est... bien écrit. Je verrai ça ce soir.", note('bastien', 'lire'),
        { ask: [
          ["Mes yeux sont jeunes. Je vous la lis ?", [
            N("Le marteau se pose. On n'entend plus que le feu."), "...Ferme la porte.",
            ["La lettre", "« Papa. Je pars le troisième jour, par la porte nord, avant 9 h. Tu n'as jamais répondu à mes mots, alors j'ai compris. Je ne t'en veux plus."],
            ["La lettre", "Je voulais que tu saches une chose. Je brûle une miche par fournée. Exprès. Tous les matins depuis onze ans. Au cas où tu passerais. Maëlle. »"], plan('miche'),
            act('bastien', 'larme'), N("Il ne dit rien. Il regarde ses mains, comme si elles venaient de tomber de quelque part."),
            "C'est sa mère qui lisait. Les commandes, les factures, tout. On n'en parlait pas. Elle disait : toi le fer, moi les lettres.", plan('signes'),
            "Quand on l'a enterrée, j'ai perdu les deux. Et la petite s'est mise à m'écrire.", "J'ai gardé tous ses mots. Tous. Dans la boîte à clous. Je croyais que c'étaient des reproches. J'ai eu trop honte pour demander à quelqu'un.",
            "Regarde sous l'établi. Va, regarde.", N("Des moules à pain. Onze. Du plus petit au plus grand. Aucun n'a jamais servi."), note('bastien', 'moules'),
            "Un par anniversaire. Je ne savais pas comment on dit ces choses-là. Alors je les ai forgées.",
            take('lettre'), set('lu'), t => { if (t.day === 3 && t.min >= 9 * 60) t.cur.tard = 1; return null; },
            s.day === 3 ? "Le troisième jour... Mais c'est aujourd'hui !" : "Porte nord, avant 9 h. Cette fois, je n'attendrai pas de savoir quoi dire.",
          ]],
          ["Vous la tenez à l'envers.", ["DEHORS !", N("Sa voix tremble plus qu'elle ne gronde. Il y avait sûrement une façon plus douce de le dire.")]],
        ] },
      ];
      if (s.day === 3 && s.min >= 9 * 60) return ["Il n'y a pas de fumée à la boulangerie.", "Il y a toujours de la fumée. Je regarde tous les matins, en ouvrant les volets. C'est... pour savoir le vent.", "Où est-elle ?"];
      if (s.cur.doux) return ["Si tu as besoin de fil, de clous, d'une charnière. Je te dois un pain."];
      if (s.cur.items.pain) return [
        "Tu as quoi, là ?",
        { ask: [
          ["Lui offrir la miche brûlée.", [
            take('pain'), set('doux'), "Trop cuit. Regarde-moi cette croûte. Un travail de...", N("Il en casse un bout. Il mâche. Il se tourne vers le feu et mange tout, jusqu'à la dernière miette, dans le creux de sa main."), note('bastien', 'pain'),
            "...C'est la fumée. La fumée pique les yeux, ici.",
            t => (knows(t, 'tibere', 'corde') && !t.cur.corde_ok ? ["Il te faut une corde de luth ? Tiens, du fil d'acier. On est quittes.", give('corde')] : ["Si un jour tu as besoin de fer, demande. Je paie mes dettes."]),
          ]],
          ["La garder.", ["C'est ça. Garde."]],
        ] },
      ];
      return ["Pas le temps. Le fer refroidit.", knows(s, 'tibere', 'corde') ? "Une corde pour un luth ? Je ne travaille pas pour les saltimbanques. Encore moins le ventre vide." : "Si c'est la boulangère qui t'envoie, je n'ai rien à dire à la boulangère. Elle va bien ? Non. Je m'en moque."];
    },

    // ---- La berceuse du meunier
    tibere(s, place) {
      const sing = place === 'place_w' && s.loop && s.day < 3 && knows(s, 'tibere', 'corde') && !knows(s, 'tibere', 'chantent') ? { ask: [["On ne chante pas, ici ?", [
        "J'ai demandé. Le forgeron a dit non avant que j'aie fini ma phrase. L'aubergiste avait trop de travail. La petite a dit que c'était un secret.", "Quand les gens disent non aussi vite, c'est qu'ils ont un air dans la tête. Ils attendent que je m'en aille.",
        "Moi, je ne les entendrai jamais. Toi, personne ne fait attention à toi. Ne le prends pas mal.", note('tibere', 'chantent')]], ["À plus tard.", ["C'est ça. Je ne bouge pas. J'ai les pieds en compote."]]] } : null;
      if (place === 'table_t' && !s.keep.joy.refrain && ['bastien', 'rosalie', 'lison'].every((id, i) => knows(s, id, ['compte', 'faux', 'cailloux'][i])) && where(s, 'bastien') === 'table_b' && where(s, 'rosalie') === 'auberge') return [
        "Écoute ça. Le silence, avec des cuillères.", { ask: [["Je sais ce qu'ils chantent.", [
          N("Tu lui dis tout à l'oreille : le marteau, l'air de travers, les cailloux."), "Tous les trois ? Mais... attends. Attends. Ça va ensemble, ça.", N("Il prend sa cuillère. Il tape sur le bord de la table. Un, deux. Trois. À côté, Bastien repose sa chope."),
          ["Bastien", "Le deux est trop court."], ["Tibère", "Comme ça ?"], ["Bastien", "Non."], act('bastien', 'saut'), N("Il tape du plat de la main. Un, deux... trois. Les assiettes sautent."),
          N("Tibère fredonne l'air par-dessus. À l'auberge, un torchon s'arrête de tourner dans un verre."), act('rosalie', '!'), ["Rosalie", "Pas comme ça. Vous le chantez juste."], ["Tibère", "Pardon, madame ?"], N("Alors elle le chante, elle. Avec la fausse note, bien à sa place. Elle est rouge jusqu'aux oreilles, et elle continue."),
          ...(where(s, 'lison') === 'auberge_l' ? [N("Il essaie les paroles, tout bas."), act('lison', 'saut'), ["Lison", "« Un caillou, deux cailloux... » C'EST MA CHANSON !"]] : [N("Les paroles, c'est toi qui les souffles : des cailloux, une lampe. Rosalie te reprend sur un mot. Elle les connaissait.")]),
          where(s, 'gaspard') === 'table_g' ? N(s.cur.pardonne ? "À la table d'à côté, Gaspard ne regarde plus son verre. Il bat la mesure avec un doigt, tout doucement." : "À la table d'à côté, Gaspard a posé son verre. Il bat la mesure avec un doigt, tout doucement.") : null,
          N("Ils ne se regardent pas. Ils chantent en regardant la table, le verre, la porte. Ça dure trois fois plus longtemps que la chanson."), N("Et puis plus rien. Une cuillère tombe. Bastien fixe le fond de sa chope."), ["Bastien", "...Encore."], set('refrain'), joy('refrain')].filter(Boolean)],
          ["Bon appétit.", ["Mange avec nous, la prochaine fois. On ne sera pas plus bavards."]]] }];
      if (place === 'quai') return s.cur.chante ? ["J'ai cherché un village pendant des mois. En fait, je cherchais quelqu'un à qui le dire.", knows(s, 'tibere', 'couvert') || where(s, 'odile') !== 'banc' ? null : { ask: [["Vous étiez là, à la fin ?", [
        "...Non.", "J'avais promis de rentrer avant la neige. On m'a proposé un mariage à jouer. Puis un autre. C'est bien payé, les mariages.", "Il a mis mon couvert tous les soirs. C'est la voisine qui me l'a dit. Elle l'a trouvé à table, bien droit, en face d'une assiette propre.", note('tibere', 'couvert'), plan('couvert'),
        N("Odile n'a pas tourné la tête. Elle a tout entendu."), ["Odile", "Il a toujours très bien su attendre. C'est moi qui le lui ai appris."], act('tibere', 'larme'), ["Odile", "Tu es rentré, petit. Un peu tard, et pas dans la bonne maison. Mais tu es rentré."]]], ["Bonne nuit, Tibère.", ["Bonne nuit. Fais attention au ponton, la troisième planche chante faux."]]] }] : ["C'est ici ? Elle viendra ?", "J'ai joué devant des princes. Là, j'ai les mains qui tremblent pour une vieille dame sur un banc."];
      if (s.cur.chante) return ["Elle a rempli le bol d'Armand, et elle l'a posé devant moi. Sans rien dire. Il y avait trop de sel. J'en ai repris deux fois.", "Elle me raconte l'homme d'avant la brume. Moi, celui d'après. À nous deux, on l'a presque en entier.", sing];
      if (s.cur.accord) return ["Elle est entière. Je l'ai jouée toute la journée dans ma tête. Ce soir, 20 h, au banc du lac.", "Tu viendras ? Je préférerais ne pas être seul, si elle pleure. Ou si c'est moi.", sing];
      const learned = [
        N("Tu lui chantes la fin, telle qu'Odile la fredonne au bord du lac."), plan('portee'), N("Ses doigts la trouvent tout seuls. La chanson se referme, doucement, comme une porte derrière quelqu'un qui rentre."),
        "C'est ça. C'est ÇA. Des mois que je bute sur ce trou. Qui chante ça, ici ? Chaque soir ? Pour qui ?", s.min < 20 * 60 ? "Ce soir, 20 h, au banc du lac. J'y serai." : "Au banc du lac ? Elle y est encore ? J'y vais.", set('accord'),
      ];
      if (s.cur.corde_ok) return knows(s, 'odile', 'berceuse')
        ? ["Le luth est juste. Mais la chanson s'arrête toujours au même endroit.", { ask: [["Lui chanter la fin.", learned], ["Ne rien dire.", ["Tant pis. Je chercherai encore."]]] }]
        : ["Écoute.", sfx('lullabyCut'), N("La mélodie s'interrompt net, comme un pas au bord d'un trou."), "Il ne savait pas la suite. Il s'arrêtait là, il me regardait, et il disait : « Pardon, petit. »", note('tibere', 'chanson')];
      if (s.cur.items.corde) return [
        "Une corde d'acier ! Où as-tu trouvé ça ? Non, ne me dis pas. Donne !", take('corde'), set('corde_ok'), N("Il tend la corde, l'accorde à l'oreille, ferme les yeux."), geste('accorder'),
        ...(knows(s, 'odile', 'berceuse') ? [sfx('lullabyCut'), "Et là, elle s'arrête. Toujours là.", { ask: [["Lui chanter la fin.", learned], ["L'écouter seulement.", ["Merci d'écouter. D'habitude, à cet endroit, les gens applaudissent. Ils croient que c'est fini."]]] }]
          : [sfx('lullabyCut'), "Et là, elle s'arrête. Il n'a jamais su la fin. Quelqu'un, quelque part, doit la savoir.", note('tibere', 'chanson')]),
      ];
      if (place === 'table_t' && s.cur.refrain) return ["Chut. Je ne dis rien. Si je dis merci, ils ne recommenceront jamais."];
      if (place === 'table_t') return ["L'aubergiste met une assiette de trop, puis la range. Tous les soirs. Tu as remarqué ?", "Moi, j'ai un luth sans corde et une chanson sans fin. On fait une belle tablée.", note('tibere', 'corde')];
      return [
        s.day === 3 ? "Je reprends la route tout à l'heure. Ce n'était pas ce village-là non plus." : "Salut, toi. Je te jouerais bien quelque chose, mais ma corde a cassé en chemin. Il me faudrait du fil d'acier. Du bon.", note('tibere', 'corde'),
        "Je cherche d'où vient une berceuse. L'homme qui m'a élevé avait tout oublié : son nom, son métier, sa maison. Pas elle.", note('tibere', 'chanson'),
        "Il est mort cet hiver. Depuis, je la joue de village en village, et je regarde les visages. J'attends que quelqu'un se retourne.", sing,
      ];
    },

    odile(s, place) {
      if (place === 'banc') {
        if (s.cur.chante) return ["Quarante ans que je chante pour l'eau. Ce soir, l'eau a répondu."];
        if (s.cur.accord) return ["Tu entends ? Quelqu'un accorde un instrument. Reste un peu. Je crois que j'ai peur."];
        return [
          N("Elle fredonne, les yeux sur l'eau noire."), sfx('lullaby'), "Oh. Tu écoutais. C'est la berceuse d'Armand. Il l'avait faite pour les ailes du moulin. Il disait qu'elles tournaient mieux en musique.",
          "Je la chante en entier, chaque soir. On m'a dit : il faut tourner la page, Odile. Mais c'est une chanson. Si on oublie la fin, ça ne fait pas une page tournée. Ça fait un trou.", note('odile', 'berceuse'),
        ];
      }
      if (['moulin', 'place_n'].includes(place) && s.cur.rhume && !s.cur.soigne && !s.cur.items.bol) return ["Tu as la tête de quelqu'un qui n'ose pas demander.", { ask: [["Sibylle est malade.", [
        "Sibylle ? Malade ? Mais c'est elle qui...", N("Elle s'arrête. On voit qu'elle n'y avait jamais pensé."), "Tous les hivers, elle m'apporte ses tisanes. Je ne lui ai jamais demandé si elle, ça allait.", N("Elle remplit un bol. Jusqu'en haut. Vraiment jusqu'en haut."),
        give('bol'), t => { t.cur.plein = 100; return null; }, "Marche doucement, et ne tourne pas d'un coup. La soupe, elle, continue tout droit."]], ["Non, rien.", ["Comme tout le monde, alors."]]] }];
      if (place === 'place_n' && s.cur.soupe) return ["Il a repris deux fois de la soupe. Il mange comme quelqu'un qui a eu froid longtemps.", "Je ne sais pas si je lui pardonne. Je sais qu'il reviendra demain, et qu'il apportera du bois. On va commencer par là."];
      if (place === 'place_n') return [
        "On s'est mariés sous cet arbre. Il était si plein de fleurs qu'on en a retrouvé dans la soupe.", s.day === 3 ? "Ses feuilles tombent. En plein été. Quand un arbre se trompe de saison, il faut s'inquiéter." : "Il n'a plus refleuri depuis la nuit de la brume. Lui aussi, il attend quelqu'un.",
        "On raconte qu'il se nourrit de ce que les gens se disent. Il doit mourir de faim, ici.",
      ];
      if (s.cur.chante) return ["Deux bols, ce matin. Le même nombre qu'hier. Et pourtant, il a fallu que je refasse de la soupe.", "Il tient sa cuillère comme Armand. Personne ne tient sa cuillère comme ça. Il a bien fallu que quelqu'un le lui apprenne."];
      if (s.cur.soupe) return ["Trois bols à laver, et pas un pour l'absent. J'ai failli en mettre un quatrième. L'habitude.", note('odile', 'bols'), "Philémon a voulu essuyer. Il essuie très mal."];
      return [
        "J'allais mettre les bols. Un pour moi, un pour Armand. Il est sorti chercher un agneau, un soir de brume.", note('odile', 'bols'),
        "C'était il y a quarante ans. Ne fais pas cette tête. Je ne suis pas folle, tu sais. Je sais bien qu'il est mort.", "Le bol, ce n'est pas pour qu'il revienne. C'est pour que je ne sois pas quelqu'un qui a débarrassé.",
        "Le soir, à 20 h, je vais au banc du lac. Viens, si tu aimes le silence.",
      ];
    },

    // ---- La cloche muette
    anselme(s, place) {
      if (naps(s)) return [N("Anselme dort contre le mur de la tour, la bouche ouverte. Quelqu'un lui a mis un châle.")];
      if (place === 'place_a') return s.cur.soupe ? ["Je lui ai encore parlé du temps qu'il fait. Mais cette fois, je le pensais."] : ["Je lui porte son chapeau. Il faut bien que quelqu'un le tienne, il le tordrait."];
      if (place === 'tombe' && s.cur.trouve && s.min >= 24 * 60) return ["Va dormir. Il en est à la fois où Paul a perdu une chaussure dans le lac."];
      if (place === 'tombe' && late(s) && (s.min >= 24 * 60 || s.cur.verite || s.cur.cloche)) return ["Il n'est pas encore venu. J'ai le temps.", "Je n'avais jamais vu le cimetière à une heure pareille. C'est le même."];
      if (s.cur.reve && s.min < 20.5 * 60) return ["J'ai dormi six heures. Par terre, avec un châle de femme sur la figure. J'ai mal partout.", "C'est merveilleux."];
      const stones = STONES(s, place), more = stones.length ? { ask: [...stones, ["Bonne nuit.", ["Bonne nuit. Regarde où tu marches."]]] } : null;
      if (s.cur.verite) return ["Quarante ans. J'ai demandé pardon à cette tombe pendant quarante ans, pour un verre de vin que je n'avais pas choisi.", "Je ne sais pas quoi faire de toute cette place, à l'intérieur. Alors je sonne.", more];
      if (s.cur.cloche) return ["Je sonnerai toutes les nuits, maintenant. Pour ceux qui sont encore dehors.", "Elle est juste. Quarante ans de poussière, et elle est juste. Du premier coup.", more];
      if (place === 'tombe') {
        const guilt = [
          "Il n'y a personne là-dessous. Une pierre, un nom. Armand, meunier.", note('anselme', 'tombe'), "La nuit de la brume, il y avait cinq personnes dehors. Mon travail, c'était de sonner. Un coup par minute. On marche vers la cloche, les yeux fermés, et on rentre chez soi.",
          "Quatre, je peux te dire leurs noms. Le cinquième, c'était un enfant de la route, venu le matin pour la fête. Personne n'avait pensé à lui demander le sien.",
          "J'avais vingt ans. Je n'étais même pas fatigué. Je me suis assis, et je me suis réveillé au matin.", "Un coup par minute. Je les compte encore, ceux que je n'ai pas sonnés.", note('anselme', 'faute'),
        ];
        if (!has(s, 'sifflet')) return [...guilt, "Odile, je la salue tous les midis. « Belle journée, Odile. » Tous les midis, je lui mens avec le temps qu'il fait.", more];
        return [...guilt, { ask: [["Lui montrer le sifflet du meunier.", [
          N("Tu poses le sifflet dans sa main. Il le retourne. Sous le bois, un « A » gravé au couteau."), "Il l'avait au cou, ce soir-là. Où as-tu... Où est-il ?",
          N("Tu racontes. L'autre côté de la brume. L'agneau. L'enfant recueilli. La berceuse sans fin."), geste('raconter'), "Il a vécu.", "Il a vécu, il a élevé un petit, il est mort dans un lit. Pas dans un fossé, à attendre que je sonne.",
          act('anselme', 'larme'), N("Il pleure comme on pose un sac, en faisant attention à ce qu'il y a dedans."), "Et Odile ? Odile savait, pour moi ? Elle savait, et elle me répondait quand même : « Belle journée, Anselme. »",
          "J'ai une corde de secours, à la tour. Je l'ai achetée il y a trente-neuf ans. Je n'ai jamais osé la nouer.", geste('sonner'), set('cloche'), sfx('bell'), plan('cloche'),
          N("La cloche sonne. Dans tout le village, des gens s'arrêtent, une main en l'air. On l'entend jusqu'au fond du bois."), memory('cloche'),
        ]], ...stones, ["Le laisser veiller.", ["Va dormir. La nuit n'est pas bonne, ici."]]] }];
      }
      if (place === 'place_s') return ["Odile est là-bas ? Je vais la saluer. Comme tous les midis.", "Je ne reste jamais longtemps. Elle finit toujours par me proposer une assiette."];
      return [
        "La cloche ? Elle est vieille. La corde est usée. Il fait beau, non ?", s.day === 3 ? "Cette brume, au nord. Elle a la même couleur qu'il y a quarante ans." : "On n'a pas besoin de cloche quand tout le monde est rentré.",
        has(s, 'sifflet') ? "Ce que tu portes au cou... Non. Pas ici. Ce soir, 21 h, au cimetière." : "La nuit, je fais ma ronde. Au cimetière, oui. Il faut bien que quelqu'un y aille.",
      ];
    },

    // ---- Onze lucioles
    lison(s, place) {
      if (place === 'marche') return s.cur.monde ? ["Maman, elle a laissé la lanterne. Je suis venue vérifier.", "Y a bien du monde. Y a toi."] : s.cur.dessin ? ["Maman, elle a pas encore trouvé le dessin. Il est sous le troisième torchon."]
        : knows(s, 'lison', 'minuit') ? ["Chut. Je suis venue voir minuit.", "J'ai compté trois chats. C'était trois fois le même.", "T'as vu du monde, toi ?"] : [
        N("Lison est devant l'auberge, toute seule. Elle a mis ses bottes."), "Chut. Je suis venue voir minuit.", "Ben, c'est pareil que onze heures. Ils en font toute une histoire.",
        "Maman, elle pleure quand il fait noir. Je l'entends par le plancher. Moi, je crois qu'elle croit qu'y a qu'elle de réveillée.", "Toi, t'as le droit d'être dehors. Tu regarderas s'il y a du monde ? Faut au moins trois. Deux, elle dira que c'est des voleurs.", note('lison', 'minuit')];
      if (place === 'clairiere') {
        const why = ["T'es là pour me chercher ? J'ai pas pleuré. Presque pas.", "J'en ai attrapé onze ! C'est pour maman. Elle pleure quand il fait noir, alors j'ai réfléchi, et c'est un problème de lumière.", note('lison', 'lucioles'), note('lison', 'fugue')];
        if (!s.cur.cloche) return [...why, "Sauf que la brume a bougé. J'ai marché tout droit, et je suis revenue ici. Trois fois.", note('lison', 'son'),
          N("Tu lui prends la main et tu marches. Les arbres défilent... et voici de nouveau la clairière."), "Papa disait qu'avant, il y avait une cloche. On fermait les yeux et on marchait vers elle. C'était trop facile, il disait."];
        return [...why, N("Au loin, par-dessus la brume, la cloche d'Anselme."), sfx('bell'), "T'entends ? C'est par là ! On ferme les yeux et on marche !", plan('yeux'), set('suit'), N("Lison glisse sa main dans la tienne. Ramène-la à Rosalie, sur la grand-place ou à l'auberge.")];
      }
      if ((place === 'rive' || place === 'auberge_l' && s.cur.sauvee) && knows(s, 'tibere', 'chantent') && !knows(s, 'lison', 'cailloux')) return [
        N(place === 'rive' ? "Lison saute de pierre en pierre, au bord de l'eau, en chantonnant." : "Lison aligne des cailloux sur le rebord de la fenêtre, en chantonnant."), "C'est ma chanson à cailloux. Faut la dire sans respirer.",
        "« Un caillou, deux cailloux, qui c'est qui rentre chez nous ? Trois cailloux, quatre cailloux, laisse la lampe, on vient tout doux. »", N("Elle reprend son souffle. Elle est toute rouge."), "C'est moi qui l'ai inventée. Tu la dis à personne. Sauf si c'est quelqu'un qui chante.", note('lison', 'cailloux')];
      if (s.cur.sauvee) return ["Maman a mis les lucioles à la fenêtre. On les relâche demain, sinon elles aussi elles vont manquer à quelqu'un.", "Je le savais déjà, pour papa. Mais savoir toute seule, c'est lourd. À deux, c'est juste triste."];
      if (place === 'cachette') return ["T'as triché ! ...T'as pas triché ? T'as cherché pour de vrai ?", "D'habitude, les grands, ils disent « oh, mais où est-elle ? » et ils continuent à éplucher les légumes.", set('trouvee'), joy('cache'), "Le meilleur, à cache-cache, c'est pas quand on te trouve pas. C'est quand on te cherche."];
      if (place === 'lisiere_l') return ["Chut ! Je repère. Les lucioles, elles dorment dans la clairière, tout au fond.", "Ce soir, après la soupe, j'y vais. Tu le dis pas à maman, promis ?", note('lison', 'lucioles'), note('lison', 'fugue')];
      if (place === 'rive') return ["Y a pas de lucioles au bord de l'eau. J'ai regardé partout, même sous Yvon.", "C'est pour maman. Elle pleure quand il fait noir. Il faut de la lumière, c'est logique.", note('lison', 'lucioles')];
      if (place === 'auberge_l') return s.day === 2 ? ["J'ai mangé toute ma soupe. J'ai mis mes bottes. J'ai un bocal.", "Euh... pour rien. C'est un bocal pour rien.", note('lison', 'fugue')] : ["Maman met trois assiettes. Et après, elle en range une, très vite. Elle croit que je vois pas.", "Je dis rien. Les grands, faut pas les brusquer."];
      return [s.cur.trouvee ? "Encore ? Non, une fois, ça suffit. Sinon, ça s'use." : "On joue à cache-cache ? Tu comptes jusqu'à vingt, et tu triches pas !",
        s.cur.trouvee ? "T'as déjà vu des lucioles, toi ? Il m'en faut plein." : { ask: [["Fermer les yeux et compter.", [() => ({ compte: true }), N("...dix-huit, dix-neuf, vingt. Silence. Puis un petit rire, du côté du puits."), set('cache')]], ["Plus tard.", ["Pff. Les grands disent toujours plus tard. T'as déjà vu des lucioles, toi ?", note('lison', 'lucioles')]]] }];
    },

    rosalie(s, place) {
      if (place === 'auberge' && s.cur.dessin && !s.keep.joy.minuit) return [
        N("Rosalie prend un torchon sur la pile. Une feuille tombe. Des maisons toutes noires. Dans le noir, trois petits bonshommes jaunes."), "Qu'est-ce que c'est que...", N("En bas, il y a écrit : « TU VOI YA DU MONDE. »"),
        N("Elle touche un des bonshommes. Il lui reste du jaune sur le doigt."), ...(s.cur.sauvee ? ["Elle l'a fait avant le bois. Elle ne m'en a rien dit.", act('rosalie', 'larme')] : ["La nuit... Elle m'entend. On entend tout, à travers ce plancher.", act('rosalie', 'larme'), "Je mets la tête dans l'oreiller, pourtant."]),
        { ask: [["C'est vrai, il y a du monde.", ["À cette heure-là ? Qui donc ?", N("Tu ne réponds pas. Elle regarde encore les bonshommes."), "...Non, tu as raison. Ça ne me regarde pas.",
          "Mais il fait froid, dehors. Je vais laisser la lanterne allumée, devant. Et la cafetière.", t => { t.cur.monde = 1; (t.cur.late ||= {}).monde = t.day; return null; }, joy('minuit')]]] }];
      if (place === 'auberge' && s.cur.items.clous) return s.cur.sauvee
        ? [take('clous'), N("Lison tient les clous. Rosalie tape. On entend un gros mot, puis un rire, puis : « Maman ! »"), geste('clouer'), "C'est de travers. La petite m'a dit que papa aussi, il tapait de travers.", "C'est faux. Il tapait très droit. J'ai dit oui.", set('balcon'), joy('clous')]
        : [take('clous'), N("Elle regarde les clous dans sa paume. Ils sont pareils que les dix-huit autres."), "Il s'en veut encore, Bastien ? Jean en a ri pendant deux jours. « Dix-huit ! Le forgeron ne sait pas compter ! » Il n'a jamais voulu que je le répète.",
          N("Elle monte. On entend une chaise qu'on traîne. Trois coups. Un gros mot. Trois coups."), geste('clouer'), "C'est de travers. Mais ça tient.", "Voilà. Plus rien ne l'attend, au printemps.", N("Elle a dit ça tout bas, à la rambarde. Pas à toi."), set('balcon'), joy('clous')];
      if (place === 'auberge' && s.day < 3 && knows(s, 'tibere', 'chantent') && !knows(s, 'rosalie', 'faux') && !s.cur.items.bonnet && !s.cur.sauvee) return [
        N("Rosalie essuie des verres et fredonne. À chaque tour, elle rate la même note. On dirait qu'elle le fait exprès."), "Oh. Je chantais ? C'est un air de Jean. Il se trompe toujours au même endroit.",
        "Un jour, je l'ai chanté juste, pour voir. Je ne l'ai pas reconnu.", N("Elle reprend le verre. Il était déjà sec."), note('rosalie', 'faux')];
      if (place === 'auberge' && !s.cur.sauvee && knows(s, 'rosalie', 'pere') && !knows(s, 'rosalie', 'balcon') && !s.keep.joy.clous && !s.cur.items.bonnet) return [
        N("Elle regarde le balcon, là-haut. La rambarde penche, au bout."), "C'est Jean qui l'a posé. Il manque deux clous. Il a dit : au printemps.", note('rosalie', 'balcon'), "Personne n'y monte. J'ai raconté à la petite qu'il y avait des guêpes."];
      if (s.cur.sauvee) return [...(s.day === 2 ? ["Elle mange comme quatre. Elle me raconte le bois. Elle dit que la brume, vue de dedans, c'est du lait qui a peur.", "On a laissé l'assiette. On ne la regarde pas. On sait qu'elle est là."] : ["On a parlé toute la nuit. De lui. De sa façon de chanter faux. On a même ri, à un moment, et on s'est regardées comme deux voleuses.", "Je croyais que je la protégeais. C'est elle qui montait la garde."]),
        s.cur.items.bonnet ? { ask: [["Lui donner le bonnet de Jean.", BONNET()], ["Attendre.", ["Tu as l'air de porter quelque chose de lourd, toi."]]] } : null];
      if (s.day === 2 && place === 'place_s') return ["Lison ! LISON ! Tu l'as vue ? Son lit est vide, son bocal n'est plus là !", knows(s, 'lison', 'fugue') ? "Au bois ? Avec cette brume... J'ai essayé d'y entrer. On marche tout droit et on ressort du même côté." : "Elle a pris ses bottes. Où est-ce qu'elle a pu aller ?",
        s.cur.cloche ? "Et cette cloche... Écoute. On dirait qu'elle montre un chemin." : "Si au moins on pouvait l'appeler assez fort."];
      if (s.day === 3) return ["Lison...", N("Elle n'a plus de voix. Elle tient une petite botte contre elle."), "Je ne lui avais même pas dit la vérité. Elle est partie avec un mensonge dans la poche, et c'est moi qui l'y avais mis."];
      if (place === 'lisiere') return ["Je cueille de la sauge pour la soupe. N'entre pas dans le bois le soir. La brume y vient plus tôt qu'ailleurs.", "Jean disait qu'elle a ses habitudes. Jean dit. Il dit toujours ça."];
      const base = [
        "Bienvenue à l'auberge. Attention où tu marches, la petite est partout.", ...(s.cur.coiffe ? ["Le bonnet est sur le crochet. La petite passe devant, et elle ne demande rien. Moi, j'attends qu'elle demande."] : ["Son père ? Sur les chantiers du Nord. Il rentrera au printemps.", note('rosalie', 'pere'), N("Elle a baissé les yeux en le disant. Elle a aussi essuyé un verre déjà propre.")]),
        s.min >= 17 * 60 && !s.cur.parole ? "Gaspard ? Il paie toujours. Il s'excuse toujours. Je remplis son verre, et je me dis que ce n'est pas mon affaire." : s.cur.verre ? "Après le verre, Gaspard a commandé une tisane. Toute la salle s'est tue. Il l'a bue comme on traverse une rivière." : where(s, 'gaspard') === 'table_g' ? "Gaspard a commandé, et il n'a pas bu. Je l'ai servi avant de réfléchir. Dix ans que je le sers avant de réfléchir." : s.min >= 17 * 60 ? "Gaspard n'est pas encore passé. J'avais déjà rempli son verre. Dix ans que je le remplis avant qu'il demande. Je me croyais gentille." : null,
      ];
      const options = [];
      if (s.cur.items.bonnet) options.push(["Lui donner le bonnet de Jean.", BONNET()]);
      if (knows(s, 'lison', 'fugue')) options.push(["Lison va partir au bois, le 2e soir.", ["Lison ? Elle a peur de la cave ! Bon. Je fermerai sa porte à clé.", N("Elle ne pensera pas à la fenêtre. Il faudra quand même aller chercher Lison.")]]);
      return options.length ? [...base, { ask: [...options, ["Ne rien dire.", ["Assieds-toi quand tu veux. C'est gratuit, s'asseoir."]]] }] : base;
    },

    // ---- La maison de Gaspard
    gaspard(s, place) {
      if (place === 'barriere') return s.cur.pardonne ? [["Ça fait un jour. Un jour, c'est rien du tout.", "Mais avant, ça faisait zéro."], ["Ça fait deux jours. Le deuxième est plus long que le premier. Personne me l'avait dit.", "J'ai compté les planches de la barrière. Trente et une. Demain, je compte les clous."], ["Trois jours. Je recommence à sentir les odeurs. Y en a que j'aurais préféré pas.", "Le matin, je me rappelle la veille. En entier. C'est nouveau. C'est pas toujours agréable."]][sober(s) - 1] : ["Il est là ? Je reste de ce côté de la barrière. J'ai promis.", "J'ai rien bu. J'ai les mains qui tremblent, mais c'est pas pour ça. Enfin, si. Un peu."];
      if (place === 'seuil') return [N("Il est assis devant la porte ouverte. À l'intérieur, deux lits faits au carré. Vides."), "Je voulais juste parler. J'ai frappé. J'ai peut-être frappé un peu fort.", "Ils sont passés par-derrière, dans le bois. Avec cette brume. À cause de moi. Encore."];
      if (s.cur.items.cle) return ["Tu l'as encore, la clé. ...Prends ton temps. Mais donne-la-lui, à elle.", "Moi, j'ai dit que je bougeais pas. Je bouge pas."];
      if (place === 'table_g' && s.cur.verre) return (s.cur.late || {}).verre !== s.day ? ["Hier, elle l'a vidé dans l'évier. Ce soir, elle m'en a servi un autre, par habitude. J'y touche pas non plus.", "Laisse-le là. Je veux qu'il me voie partir."] : ["Il est toujours plein. Je l'ai payé, note bien. C'est le verre le plus cher de ma vie, et j'y ai pas touché.", "Laisse-le là. Je veux qu'il me voie partir."];
      if (place === 'table_g' && s.cur.pardonne) return [
        N("Un verre plein est posé devant lui. Il a les mains sous la table."), "Regarde-moi ça. Il est beau, hein ?", "Je l'ai commandé avant d'y penser. Mes pieds sont venus tout seuls. Dix ans qu'ils font la route.",
        N("Autour, les conversations ont baissé. Chacun regarde très fort ailleurs."), "Ils sont polis. Ils ont toujours été très polis.",
        { ask: [
          ["S'asseoir. Ne rien dire.", [
            N("Tu t'assois. La mousse retombe. Quelqu'un rit, à l'autre bout. Il ne se retourne pas."), "Tu me dis pas de pas le boire ?", N("Tu ne dis rien."), geste('mousse'), "Bon.", N("Le temps passe. La bière devient plate. On dirait une flaque."),
            act('gaspard', 'larme'), "Le petit m'a demandé si je serai pareil demain. J'ai dit oui. J'en sais rien, moi, de demain. Je lui ai encore menti, le premier jour.", "Mais ce soir, je sais.",
            N("Du bout du doigt, il pousse le verre, jusqu'à ce qu'il soit plus près de toi que de lui."), plan('verre'), set('verre'), joy('verre'),
          ]],
          ["Pensez à Mathis.", ["J'y pense. J'y pensais aussi, avant, le verre à la main. Ça n'a jamais rien empêché, de penser à Mathis.", "Et maintenant, tu l'as assis là, à côté du verre. Il a rien à faire là, le petit."]],
          ["Boire le verre à sa place.", [N("C'est tiède. Ce n'est même pas bon."), "...Bien joué. Et demain soir, tu seras là ? Et le soir d'après ?", N("Il lève la main. On lui en apporte un autre. Il le regarde."), "Tu vois. Faut que ça soit moi."]],
        ] },
      ];
      if (place === 'table_g') return [
        "Ah, champion ! Assieds-toi, c'est ma tournée ! C'est toujours ma tournée !", "Tu sais ce qu'on dit de moi ? Le grand Gaspard. Il a porté la poutre de l'auberge tout seul. Tout seul ! Demande à Bastien.",
        N("Il rit. Personne ne rit avec lui. Il baisse d'un ton."), "Bon. J'ai crié, ce soir-là. D'accord. Un homme, ça crie. Les murs, ça s'en remet.", "Mais je n'ai jamais levé la main. Tu entends ? Jamais.", N("Un temps. Il fait tourner son verre."), "Pas sur elle.", note('gaspard', 'verre'),
      ];
      const opening = s.day === 3
        ? ["Voilà. C'est fini. La chambre du petit est repeinte. Bleu. Il aime le bleu.", "Elle va voir la fumée de la cheminée, de chez sa sœur, et elle va rentrer. Hein ?", note('gaspard', 'soeur')]
        : ["Salut, champion ! Tiens-moi cette planche. Un incendie, oui. Une lampe. C'est bête, une lampe : ça tombe.", "Hélène a eu peur, alors elle est chez sa sœur avec le petit, dans le Nord. Le temps que je répare. J'ai toujours tout réparé, moi. Demande à qui tu veux.", note('gaspard', 'soeur')];
      if (!knows(s, 'mathis', 'faute') && !knows(s, 'helene', 'cachee') || s.day === 3 && s.min >= 9 * 60) return [...opening, "Toi qui te promènes partout, si tu la vois... dis-lui que c'est presque fini. Dis-lui que la maison est comme neuve."];
      return [...opening, { ask: [
        ["Mathis croit que c'est sa faute.", [
          act('gaspard', '!'), N("La planche tombe."), "Quoi ?", "Il croit que... Parce que c'est lui qui l'avait allumée, la lampe ?",
          act('gaspard', 'larme'), N("Il s'assoit par terre, d'un coup, ce grand corps, comme si on avait coupé quelque chose."),
          "Il l'avait allumée pour m'attendre. J'avais dit que je rentrerais pour la soupe. C'était son tour de lire. Je suis rentré, la soupe avait une peau dessus, et ils ne disaient rien. Tu sais ce que c'est, un silence, quand tu as bu ? C'est une insulte.",
          "Alors j'ai balayé la table. Du bras. Comme ça. Je ne visais personne. C'est ce que je me répète : je ne visais personne.", plan('lampe'), "La lampe est tombée sur sa main.",
          "J'ai éteint le feu avec les miennes. Tout le monde l'a raconté, ça. Le brave Gaspard. Personne n'a demandé qui l'avait allumé, le feu. Et moi, j'ai laissé dire.", note('gaspard', 'vrai'),
          "Ils sont chez Sibylle. Je le sais depuis le premier jour. J'entends le petit tousser quand le vent est à l'est.", "Je n'y vais pas. Si j'y vais, je vais frapper à la porte. Et elle, derrière, elle entendra un homme qui frappe.",
          { ask: [
            ["Dites-le à Mathis. Rien qu'à lui.", [
              "Lui dire quoi ? Pardon ? Je l'ai déjà dit cent fois, pardon. C'est un mot usé, je l'ai usé moi-même.", "...Non. Pas pardon. Lui dire que c'est moi. Juste ça.",
              N("Il décroche une clé de son cou."), `Donne ça à Hélène. La maison est à elle. Moi, je dormirai chez Yvon, ${s.cur.ecoute ? "il a de la place, et il pose pas de questions" : "il est sourd, il ne m'entendra pas"}. Dis-lui qu'elle n'est pas obligée de partir. Dis-lui que c'est moi qui pars.`, give('cle'),
              "Je serai derrière la barrière du potager. De l'autre côté. Je ne la passerai pas.",
            ]],
            ["Allez les chercher.", ["Non. Tu n'as pas écouté.", "C'est ce que je fais toujours, aller les chercher. Je suis très fort pour ça. Trouve autre chose."]],
          ] },
        ]],
        ...(s.day === 3 ? [] : [["Ils sont chez Sibylle.", [
          N("Il ne dit pas merci. Il est déjà debout."), ["Gaspard", "Chez Sibylle. Je le sais ! Je le sais depuis le premier jour, et moi, je... HÉLÈNE !"], set('trahi'),
          N("Il traverse le village à grandes enjambées. Tu entends des coups sur une porte. Puis une autre porte, derrière, plus légère."), N("Quand tu lèves les yeux, il y a deux silhouettes à la lisière du bois. L'une est petite. La brume les prend."), plan('fuite'), N("Tu avais promis. Le grelot pèse lourd dans ta main.")]]]),
        ["Ne rien dire.", ["Tu fais une drôle de tête, champion. Va, laisse-moi travailler."]],
      ] }];
    },

    helene(s, place) {
      if (place === 'seuil_h') return s.cur.veillee ? ["Chut. Elle dort. ...Elle dort fort."] : ["Je suis assise devant une porte, la nuit, et j'attends que quelqu'un vienne.", "C'est la première fois que ça ne me fait pas peur."];
      const watch = knows(s, 'sibylle', 'veille') && s.day < 3 && !s.keep.joy.garde && !guard(s) && !naps(s) && !s.cur.items.cle ? s.cur.garde ? { ask: [["Et cette nuit ?", ["J'étais sur la marche. Firmin est venu. Sibylle est sortie avant que j'ouvre la bouche, et je me suis poussée.",
        "Je recommence ce soir. Restez un peu, si vous pouvez. À deux, on se pousse moins facilement.", t => { t.cur.garde = t.day; return null; }]], ["Je vous laisse.", ["Parlez bas, c'est tout ce que je demande."]]] } : { ask: [["Sibylle ne dort jamais.", [
        s.cur.parole ? "Je sais. Je l'entends remuer, dans son fauteuil. Moi, ça devrait aller mieux, maintenant. J'en ai presque honte." : "Moi non plus. La nuit, on s'entend ne pas dormir, toutes les deux. On est très polies, on n'en parle pas.",
        "Quand on frappe, elle est debout avant le deuxième coup. J'ai compté : trois fois, cette semaine.", { ask: [["Et si c'était vous qui ouvriez ?", [
          s.cur.parole ? "Moi ? Je ne sais pas soigner les gens." : "Moi ? Je me cache, vous vous souvenez ?", N("Elle ne dit rien. Elle refait le pli de sa manche."),
          "...Remarquez, à une heure du matin, les gens regardent surtout leurs pieds.", "De l'eau chaude. Une couverture. Et ne pas demander ce qui s'est passé. Ça, je saurais. J'ai été longtemps de l'autre côté.",
          "Cette nuit, alors. Je me mettrai dehors, sur la marche. Comme ça, personne n'aura à frapper.", t => { t.cur.garde = t.day; return null; }]],
          ["Elle a l'habitude.", ["C'est ce qu'on disait de moi."]]] }]], ["Je vous laisse.", ["Parlez bas, c'est tout ce que je demande."]]] } : null;
      if (s.cur.pardonne) return [`Il a tenu ${["un jour", "deux jours", "trois jours"][sober(s) - 1]}. J'ai compté. Je compte tout, c'est une habitude que j'ai prise.`, "Je ne reviendrai pas avec lui. Mais je n'ai plus besoin de partir. Ce n'est pas la même chose, et j'aimerais que les gens fassent la différence.", watch];
      if (s.cur.parole) return ["Il est là-bas, derrière la barrière. Il n'avance pas. C'est nouveau.", "Va voir Mathis. Il ne veut pas y aller sans quelqu'un.", watch];
      if (place === 'porte_h') return ["Ne dites pas mon nom, s'il vous plaît.", "La carriole part à 9 h. Mathis dormira pendant le trajet. Au réveil, il demandera si son père sait où on est. J'ai une demi-journée de route pour trouver quoi répondre.", s.cur.items.cle ? HELENE_KEY() : null].filter(Boolean);
      return [
        s.cur.promis ? "Vous êtes la personne qui a promis à Mathis. Il m'en a parlé. Il croit beaucoup aux promesses. Il tient ça de son père." : !knows(s, 'sibylle', 'mot') ? "Vous ne m'avez pas vue. Je ne sors que la nuit, et je ne vais pas plus loin que la barrière." : "Vous connaissez le mot. Sibylle ne le donne à personne. Alors quelqu'un vous a fait confiance, et je ne sais pas qui.", note('helene', 'cachee'),
        "Vous voulez que je vous dise que c'est un monstre. Ce serait plus simple. Il chante, il porte les vieux sur son dos quand il y a de la boue, il pleure devant les agneaux.", "Et le matin, il réparait ce qu'il avait cassé la nuit. Une chaise. Un volet. Une assiette. Tout le village voyait les réparations. Quel bon mari. Personne ne demandait pourquoi ça cassait autant.", note('helene', 'jours'),
        "Mathis a allumé une lampe pour l'attendre. Voilà. C'est toute l'histoire. Un enfant a allumé une lampe.",
        s.cur.items.cle ? HELENE_KEY() : "Le matin du troisième jour, on prend la carriole. S'il savait où on est, il viendrait, il pleurerait, et je resterais. C'est de moi que j'ai peur.", watch,
      ];
    },

    mathis(s, place) {
      const cake = s.cur.items.gateau ? [{ ask: [["Lui donner le gâteau.", [take('gateau'), N("Il le regarde longtemps. Il ne sait pas s'il a le droit."), "C'est pour moi ? Avec du sucre dessus ?", s.day === 2 ? "C'est aujourd'hui, en vrai. J'ai dix ans. Je l'avais dit à personne, pour pas embêter." : s.day === 3 ? "C'était hier. J'ai dix ans. Tu le savais ? Comment tu le savais ?" : "J'ai dix ans le deuxième jour. Tu le savais ? Comment tu le savais ?", N("Il en coupe trois parts. Une pour sa mère, une pour lui. Il emballe la troisième dans une feuille, sans dire pour qui."), joy('gateau')]], ["Plus tard.", ["D'accord."]]] }] : [];
      if (s.cur.flotte) return [place === 'rive_m' ? "Il penche. Mais il penche tout droit." : "Je lui ai laissé la nuit sur le lac. Un bateau, faut lui faire confiance, sinon ça sert à rien.", `Nestor dit que je peux venir voir ${s.cur.basse_cour ? "Colonel" : "Paulette"} quand je veux. J'ai dit : quand ? Il a dit : ben, quand tu veux.`, ...cake];
      if (s.cur.pardonne) return ["Il a dit qu'il le redirait demain. Que c'était pas ma faute. Je lui ai dit d'accord, mais que j'allais vérifier.", "Je lui ai montré le bateau. De loin. Il a dit que la quille était droite.", ...cake];
      if (place === 'porte_m') return ["On s'en va. Maman a dit que c'était une aventure. Elle a dit ça avec sa voix du docteur.", ...cake];
      if (s.cur.parole) return ["Il est derrière la barrière. Tu viens avec moi ? Je veux bien y aller si t'es là.", ...cake];
      return [
        s.cur.promis ? "T'as rien dit ? T'as vraiment rien dit ? ...D'accord." : "Tu m'as pas vu ! Je suis pas là. Je suis dans le Nord.",
        ...(s.cur.promis ? [] : [N("Il a une main bandée. De l'autre, il taille un bout de bois avec un couteau trop grand."), "Tu le diras pas ? Promis ?", note('mathis', 'cache'), set('promis')]),
        "C'est un bateau. Faut deux mains, normalement. Mais on peut le coincer avec le genou.", "C'est moi qui ai mis le feu à la maison. J'avais pas le droit de toucher à la lampe. Je l'ai allumée quand même, pour que papa voie la fenêtre.", note('mathis', 'faute'),
        "Si j'avais pas allumé, elle serait pas tombée. C'est logique.", `${s.day === 2 ? "Aujourd'hui" : "Demain"}, j'ai... Non, rien. C'est pas important. C'est juste un anniversaire.`, note('mathis', 'anniv'), ...cake,
      ];
    },

    sibylle(s, place) {
      if (place === 'tour_s') return naps(s) ? ["Va me chercher de l'eau. Non, reste. Tu vas le réveiller.", "J'ai les mains en feu. Comment il fait, à son âge ?"] : ["Je reprends mon souffle. Il y a combien de marches, chez lui ? ...Il n'y a pas de marches ? Bon."];
      if (s.cur.trahi) return ["Je t'avais fait confiance. Je ne le fais pas souvent, et voilà pourquoi.", "Il y a un grelot dans ta poche. On raconte qu'il ramène au premier matin. Si c'est vrai, sers-t'en."];
      if (s.cur.items.bol) return SOUP(s);
      if (s.cur.rhume && !s.cur.soigne) return ["...Quoi ? Je vais très bien.", N("Elle éternue. Trois poules s'envolent.")];
      if (s.day > 1 && knows(s, 'sibylle', 'mot') && !s.keep.joy.rhume) return ["Ne reste pas là, tu vas prendre bal. Mal. J'ai dit « mal ».", N("Elle porte quatre châles. Elle a le nez de la couleur du plus rouge."), "Trois semaines que je raconte à tout le monde que j'ai un gros rhume chez moi. Il a dû entendre qu'on parlait de lui.", "Je n'ai pas le temps d'être malade. J'ai des malades.", set('rhume')];
      const left = s.day === 3 && s.min >= 9 * 60 && !s.cur.parole; // ils ont pris la carriole
      const tired = knows(s, 'sibylle', 'assiettes') && !knows(s, 'sibylle', 'veille') ? { ask: [["Vous dormez, vous ?", [
        "Comme tout le monde. Entre deux.", N("Tu attends la suite. Elle trie des feuilles qui étaient déjà triées."), "On frappe, la nuit. Une fièvre, une cheville. Vers une heure du matin, ce sont surtout les chagrins. Ils disent que c'est le ventre.",
        s.cur.parole ? "Alors je dors dans le fauteuil. J'ai donné mon lit à Hélène. Elle commence à croire qu'il est à elle, c'est déjà ça." : left ? "Alors je dors dans le fauteuil. J'avais donné mon lit à Hélène. Elle est partie ce matin. Je n'ai pas encore osé le reprendre." : "Alors je dors dans le fauteuil. J'ai donné mon lit à Hélène. Elle ne dort pas non plus. C'est un très bon lit, il paraît.", "Avec mes chaussures. On perd un temps fou, avec les lacets.", note('sibylle', 'veille')]], ["Bonne journée.", ["Bois de l'eau."]]] } : null;
      if (s.cur.pardonne && (s.cur.late || {}).pardonne !== s.day) return ["On ne guérit pas une brûlure. On empêche qu'elle s'infecte, et on attend. Pour le reste, c'est pareil.", "Il est venu me demander quoi faire de ses mains, le soir. Je lui ai donné des bûches à fendre et une tisane infecte.", tired];
      const herbs = s.cur.items.herbe || 0;
      if (s.cur.soigne) return ["Ça va mieux. Ne le répète pas : on viendrait me demander comment j'ai fait.", tired];
      if (knows(s, 'sibylle', 'mot')) return ["...Répète ?", N("« La lampe est éteinte. »"), "Bon. Je ne sais pas d'où tu tiens ça, et je préfère ne pas savoir. Frappe à la porte quand tu veux. Doucement.", tired];
      if (herbs >= 3) return [
        "Trois brins, coupés propre, sans la racine. Tu sais écouter. C'est rare.", take('herbe'),
        "Donne ta main. ...C'est un vieux froid, ça. Pas un froid de ce matin. D'où viens-tu ?", N("Tu cherches. Il y a la route. Avant la route, il y a du blanc."), "Hm. Et personne ne te l'avait demandé. On est si polis, ici.",
        left ? "Bien. J'avais chez moi un enfant avec une main brûlée, et une femme qui ne dort pas. Ils sont partis ce matin, avec la carriole. Tout le monde s'en doutait, personne n'a demandé." : "Bien. J'ai chez moi un enfant avec une main brûlée, et une femme qui ne dort pas. Je n'ai rien dit à personne. Tout le monde s'en doute, personne ne demande. C'est notre façon d'être polis, ici.",
        "Il y a un mot pour ma porte : « La lampe est éteinte. » Retiens-le. " + (left ? "Le petit était au potager, l'après-midi. La mère ne sortait que la nuit." : "Le petit est au potager, l'après-midi. La mère ne sort que la nuit."), note('sibylle', 'mot'), "Si tu répètes ça à Gaspard, je le saurai. Et eux aussi.",
      ];
      return ["Je n'ai pas le temps pour les visites. J'ai un malade. Un rhume. Un gros rhume.", herbs ? `Il m'en faut trois brins. Tu en as ${herbs}. La sauge blanche brille un peu, dans le bois. Cherche.` : "Tu veux te rendre utile ? Trois brins de sauge blanche. Dans le bois, au sud de l'auberge. Ça brille un peu, tu ne peux pas les rater.", note('sibylle', 'herbes'), set('herbes')];
    },

    // ---- La page arrachée
    philemon(s, place) {
      if (place === 'ronde') {
        const missing = s.day === 2 && !s.cur.sauvee ? "Il en manque six." : "Il en manque cinq.", door = N("Philémon a mis son chapeau, et ses chaussons. Il tient une bougie éteinte. Il tourne la poignée de l'atelier, tout doucement. Il la lâche.");
        if (s.cur.fenetre && s.cur.present) return [door, "Vous êtes rentrés ?", N("Au-dessus de lui, une fenêtre s'ouvre."), ["Ursule", "On est là, Philémon."], ["Colombe", s.day === 2 && !s.cur.sauvee ? "Moi aussi. ...Pas Lison." : "Moi aussi ! Bonsoir ! ...Pardon. Moi aussi."],
          ...(where(s, 'firmin') === 'home' ? [["Firmin", "Présent. Je... Oui. Présent."], set('appel')] : []), N("Et puis, du côté de la forge, une grosse voix qu'on a réveillée."), ["Bastien", "Quoi ? Ben oui, je suis là. Où tu veux que je sois ?"],
          N("Philémon compte sur ses doigts. Il arrive au bout, et il recommence."), missing, ["Ursule", "On les attend. Va te coucher."], "Alors, je laisse la lampe.", N("Il pose la bougie éteinte devant la porte, bien droite."),
          N("Il fait demi-tour. Il dort toujours. En haut, la fenêtre reste ouverte jusqu'à ce qu'il ait traversé la place."), set('ronde'), joy('ronde')];
        return [door, "Vous êtes rentrés ?", N("Personne ne répond. Derrière le volet, pourtant, une lame de parquet a craqué."), "Il en manque.", missing, N("Ses yeux sont ouverts. Ils passent sur toi sans s'arrêter. Il dort."), note('philemon', 'ronde'), N("Il retourne à la première porte.")];
      }
      if (naps(s) && place === 'tour_p') return ["Quarante-huit. Quarante-neuf. Ne me parlez pas, je vous prie."];
      if (place === 'perron' && hem(s, 'philemon')) return [N("Tu montres le bord de son manteau, côté envers."), "Mon manteau ? Il est réglementaire.", N("Il soulève le bord. En fil noir, sur noir : « Vous pouvez vous asseoir. »"), "Cela a été brodé sans autorisation.",
        N("Il le relit. Il regarde la marche du perron. Il s'assoit. Il n'a pas l'air de savoir comment on fait."), "...C'est assez confortable, en réalité.", hemmed('philemon')];
      if (s.cur.soupe) return ["Elle m'a donné le bol ébréché. Elle a dit : « C'est celui de la maison, les invités ont les beaux. »", "J'ai dû sortir un moment. Il y avait de la fumée. Enfin, il n'y en avait pas."];
      if (place === 'place_o') return ["Restez près de moi, je vous prie. Sinon, je vais lui parler de la voirie."];
      if (s.cur.verite) return noon(s) && s.min >= 14 * 60 ? ["J'y suis allé, à midi. Je lui ai parlé de la voirie. Vingt minutes.", "Elle a été très aimable. C'était affreux. La prochaine fois, venez, je vous prie."]
        : ["J'ai coupé la corde. Voilà. Je m'entraîne à le dire sans tousser.", (noon(s) ? "À midi" : "Demain") + ", je le dis à Odile. Anselme viendra avec moi. Il a dit : « Je ne te pardonne pas. Je t'accompagne. »"];
      if (place === 'tombe_p' || place === 'tour_p') return ["Je n'ai pas froid. C'est... Bon. Il est là."];
      if (s.cur.aveu) return ["Ce soir, 21 h. Il a été dit que... Non. J'ai dit que j'irais. J'irai."];
      const accuse = has(s, 'page') ? [["Lui montrer la page arrachée.", [
        N("Il la reconnaît avant de l'avoir lue. Il ne la prend pas."), "Cette page a été... retirée. Il a été jugé préférable. Le registre avait souffert, et il a été décidé...", N("Tu attends."), geste('attendre'),
        "La corde a été coupée. Pour protéger le village. On pensait que la brume suivait le bruit. On a cru bien faire.", N("« Qui ça, on ? »"),
        "Mon père. Mon père m'a tendu le couteau, par le manche. Il était très poli, mon père. J'avais dix-sept ans. J'ai demandé : et ceux qui sont dehors ? Il a dit : quels gens ?",
        "...J'ai coupé la corde. Moi. Et j'ai porté le vin à Anselme. Il m'a dit merci.", note('philemon', 'couteau'),
        "Le lendemain, il s'est accusé tout seul. Je n'ai même pas eu à mentir ! Je n'ai eu qu'à me taire. Vous n'imaginez pas comme c'est facile, au début.", "Et puis c'était trop tard. À quoi bon ? Il a vécu avec, lui. On vit avec.",
        { ask: [
          ["Il a vécu avec. À votre place.", [N("Il ouvre la bouche. Aucune phrase administrative ne vient."), "...À ma place.", "Où est-il, la nuit ? Au cimetière ? Toutes les nuits ?", plan('rondes'), "J'irai. Ce soir, à 21 h. Venez, je vous prie. Sans témoin, je me connais : je lui parlerais de la voirie.", set('aveu')]],
          ["Je ne dirai rien.", ["Merci. Vraiment. C'est... merci.", N("Il te serre la main. La sienne est glacée. Il a l'air plus seul qu'avant.")]],
        ] },
      ]]] : [];
      const speech = s.keep.joy.discours ? [] : [["Écouter son discours.", [
        "« Chers administrés. Il a été porté à notre connaissance que l'été avait, pour ainsi dire, eu lieu... »", N("Une poule s'arrête, écoute, et repart."), "« ...considérant les considérations précédemment considérées... » Alors ? Franchement ?",
        { ask: [["Barrer jusqu'à « bonsoir ».", [N("Tu lui prends la plume des mains. Il a un petit hoquet."), geste('barrer'), "« Bonsoir. Merci. » Hm. On entend presque quelqu'un parler.", joy('discours')]], ["C'est... très complet.", ["N'est-ce pas ! Il y a aussi une annexe.", N("Il y a aussi une annexe. Il te la lit.")]]] },
      ]]];
      const base = [
        s.day === 3 ? "La brume ? Quelle brume ? Un phénomène saisonnier. La fête aura lieu, il a été décidé qu'elle aurait lieu." : "Bienvenue, bienvenue. La fête du Tilleul est maintenue au soir du troisième jour. Il a été décidé qu'il ferait beau.",
        "Le village est tenu, voyez-vous. Mon père tenait déjà le registre. Tout y est. Enfin, il y manque une page. L'usure du temps.", note('philemon', 'registre'),
      ];
      const options = [...accuse, ...speech];
      return options.length ? [...base, { ask: [...options, ["Le laisser à ses papiers.", ["Mes hommages."]]] }] : base;
    },

    // ---- La soixantième lettre
    colombe(s, place) {
      const page = !s.keep.items.page && (knows(s, 'philemon', 'registre') || knows(s, 'ursule', 'corde')) ? [["Le registre du bailli, ça te dit quelque chose ?", [
        "Bien sûr, c'est moi qui l'ai recousu ! Philémon m'avait dit : cette page-là est décousue, brûlez-la. Moi, brûler une page ? On ne brûle pas une page. On ne jette même pas un ruban !",
        "Je l'ai gardée comme patron de manche. Je ne l'ai jamais lue, c'était écrit trop petit. Tiens.", giveForever('page'), note('colombe', 'page'),
        ["La page", "« Nuit de la brume. Cinq au-dehors : Armand, meunier. Les deux frères Vasseur. Jeanne, laitière. Un enfant, nom inconnu. »"],
        ["La page", "« Cloche réduite au silence sur mon ordre, le bruit paraissant attirer la chose. Corde coupée par mon fils. Au sonneur, vin de pavot. On dira qu'il dormait. »"],
        N("Colombe s'est arrêtée de coudre."), "« On dira qu'il dormait »... Anselme ? Mais Anselme, il croit que...", "Va voir Philémon. Je t'en prie. Moi, je n'oserais jamais."]]] : [];
      if (knows(s, 'ursule', 'jeanne') && !knows(s, 'colombe', 'lait') && place === 'atelier') page.push(["Ta grand-mère ne parle pas de Jeanne.", [
        "Jeanne ? La laitière ? Celle du cimetière ?", N("Elle réfléchit, une épingle entre les dents."), "Elle ne m'en a jamais parlé. Remarque, elle parle en dormant. « J'y vais, j'y vais. » Et le pire, c'est qu'elle y va ! Vers deux heures du matin, elle prend un pot de lait, et elle sort.",
        "Elle rentre avec du sable plein les chaussures. Moi, je secoue les chaussures, et je ne dis rien. Je croyais que c'était pour le chat.", note('colombe', 'lait')]]);
      if (place === 'atelier' && HEMS.every(id => (s.cur.ourlets || {})[id]) && !s.keep.joy.envers) return [
        "Maëlle m'a fait porter une miche. Brûlée. Avec un mot : « Il m'en restait une. » Il ne lui en reste jamais.", "Le bailli m'a saluée de loin. Assis ! Et Nestor m'a montré un œuf.", N("Elle enfile une aiguille. Elle la rate deux fois."), s.cur.brode ? "Je t'avais dit de ne rien dire. Je suis fâchée. ...Merci. Non, je suis fâchée." : "C'est toi qui leur as montré ? Je ne l'avais dit à personne. Je suis fâchée. ...Merci. Non, je suis fâchée.",
        { ask: [["Et ton tablier à toi ?", ["Le mien ? C'est mamie qui l'a cousu, elle n'a pas la patience pour ces...", N("Elle le retourne quand même. Le point est énorme, et de travers : « Souffle ta bougie. Tu liras mieu demain. »"), act('colombe', 'larme'), "Elle a oublié le x.",
          N("Elle passe le doigt sur les lettres, dans un sens, puis dans l'autre."), "Elle me dit toujours qu'elle dort, quand je lis.", t => { t.cur.envers = 1; (t.cur.late ||= {}).envers = t.day; return null; }, joy('envers')]], ["Ne sois pas fâchée.", ["Je ne suis pas fâchée. Je suis rouge. C'est différent."]]] }];
      if (place === 'atelier' && s.loop && knows(s, 'colombe', 'lettres') && !knows(s, 'colombe', 'ourlets')) page.push(["Qu'est-ce que tu brodes ?", [
        "Rien ! Un ourlet.", N("Elle pose la main dessus. Trop tard. Il y a des lettres."), "Bon. Quand je couds pour quelqu'un, je mets un mot dedans. En bas, côté envers. Ça a commencé avec le manteau du bailli. J'avais du fil en trop.",
        "Il y a le tablier de Maëlle, aussi. La poche de Nestor. Qui regarde ses ourlets ? Trois ans que j'attends que quelqu'un perde un bouton au bon endroit.", note('colombe', 'ourlets'), set('brode'), "Tu ne leur dis rien ! ...Enfin. Non. Rien."]]);
      if (s.cur.aime) return ["Cinquante-neuf lettres, et il marchait trois lieues pour me les apporter. Alors qu'il habite à côté !", "J'avais imaginé un capitaine. Un capitaine, ça ne sait sûrement pas faire la soupe.", page.length ? { ask: [...page, ["Le laisser rêver.", ["Je couds de travers, aujourd'hui. Ça m'est égal."]]] } : null];
      const hands = place === 'lavoir' && knows(s, 'firmin', 'auteur') && !s.cur.mains ? [["Regarde les mains de Firmin.", ["Ses mains ? Pourquoi, ses... Firmin ? Mais qu'est-ce qu'elles ont, ses...", N("Elle lâche le drap dans l'eau."), set('mains')]]] : [];
      const base = [
        "Oh, bonjour ! Tourne-toi. Épaules droites, ourlet impossible. Pardon, je mesure tout le monde.", "On m'écrit, tu sais. Toutes les semaines. Un inconnu ! « Vous avez une façon de casser le fil avec les dents qui me fait croire en l'avenir. » Qui écrit ça ? Un poète ? Un capitaine ?", note('colombe', 'lettres'),
        "Firmin me les apporte. Le pauvre, il devient tout rouge. Je crois que mes histoires l'ennuient.",
      ];
      const options = [...hands, ...page];
      return options.length ? [...base, { ask: [...options, ["Lui souhaiter bon courage.", ["Merci ! Ne marche pas sur les épingles."]]] }] : base;
    },

    firmin(s, place) {
      if (place === 'seuil_f') return ["Je me repose un peu. C'est une très bonne marche. Je m'y connais, en marches."];
      if (s.cur.courrier && !s.cur.distribue) return POSTED(s) < 5 ? ["Il t'en reste. Prends ton temps. Enfin, pas trop. Enfin, si.", "L'enclume, c'est pour le forgeron. Les autres... tu trouveras. Je dessine mieux que je ne parle."] : ["Les cinq ? Déjà ? Et personne ne t'a vu ?", { ask: [["C'est la même encre partout.", [
        N("Il regarde ses doigts. Ils sont bleus jusqu'à la deuxième phalange."), "C'est... l'encre de la poste.", N("Il n'y a pas d'encre de la poste."), ...DOORS(s)]], ["Personne ne m'a vu.", ["Bien. Si on sait qui écrit, on répond par politesse. Moi, je voudrais qu'on me réponde pour de vrai.", ...DOORS(s)]]] }];
      const round = s.loop && !s.keep.joy.facteur && !s.cur.distribue && ['porte_f', 'place_f'].includes(place) ? [["Porter ses lettres.", [
        N("Il te tend cinq enveloppes. Pas de nom, pas d'adresse. Sur chacune, un petit dessin à l'encre bleue."), "Il y a quelqu'un, ici, qui ne sait pas lire. Je ne dis pas qui. Alors je dessine sur toutes. Comme ça, personne ne se sent regardé.",
        t => { t.cur.items.courrier = 5; return { toast: 'Obtenu : ' + ITEMS.courrier, sfx: 'item' }; }, set('courrier'), "Tu les glisses sous la porte. Et tu ne frappes pas. Surtout, tu ne frappes pas."]]] : [], ankle = round.length ? "J'en ai cinq autres, sans timbre. Mais je me suis tordu la cheville sur une marche. Une marche que je connais depuis vingt ans." : null;
      if (s.cur.aime) return ["Elle m'a demandé de lui lire la soixantième. Je l'avais apprise par cœur, pour ne jamais avoir à l'écrire.", "Je fais toujours ma tournée. Mais je siffle. Les chiens n'ont pas l'habitude."];
      if (knows(s, 'firmin', 'auteur')) return [place === 'lavoir_f' ? "Elle est là. Elle rince un drap. Je suis passé trois fois. À la quatrième, ça fait bizarre, non ?" : s.cur.confie ? "Tu ne lui as rien dit ? Non ? Bon. Bien. Dommage. Non, bien." : "Pourquoi tu me regardes comme ça ? Comme si tu savais. ...Tu ne sais rien. Personne ne sait rien. Bien.", "Tous les jours, de 15 h à 18 h, elle est au lavoir. Je le sais par hasard. Depuis quatorze mois.", ...(round.length ? [ankle, { ask: [...round, ["Bon courage, Firmin.", ["Merci. Je vais boiter avec dignité."]]] }] : [])];
      const confess = knows(s, 'colombe', 'lettres') ? [ankle, { ask: [["C'est toi qui les écris.", [
        "Moi ? Non ! Si. Non. ...Si.", "J'écris le dimanche, je timbre le lundi, et le mardi je les apporte comme si de rien n'était. Je fais semblant de ne pas connaître l'expéditeur. Je rajoute même des taches de pluie.",
        "Au début, je voulais signer. Et puis elle s'est mise à m'en parler. À moi. Avec des étoiles dans les yeux. « Vous vous rendez compte, Firmin, quel homme ! »", "Si je lui dis, elle perd un capitaine et elle gagne un facteur. Ce n'est pas un échange honnête.", note('firmin', 'auteur'), set('confie')]], ...round,
        ["Tu as de l'encre partout.", ["C'est... les timbres. Ils sont très... Il faut que j'y aille."]]] }] : round.length ? [ankle, { ask: [...round, ["Bon courage, Firmin.", ["Merci. Je vais boiter avec dignité."]]] }] : [];
      return ["Bonjour ! Pas de lettre pour toi. Je suis désolé. J'ai vérifié deux fois. Tu veux que je revérifie ?", "J'en ai une pour Colombe. Sans nom d'expéditeur. Encore. C'est... soigné, comme écriture. Enfin, je trouve. Je n'ai pas d'avis.", note('firmin', 'encre'), N("Il cache ses mains derrière sa sacoche. Trop tard : elles sont bleues d'encre."), ...confess];
    },

    // ---- Les autres
    yvon(s) {
      if (s.min >= 24 * 60) return s.cur.lait ? ["Deux sous. Et elle recomptait devant moi, en plus.", "...Je me rappelais plus qu'elle recomptait."] : s.cur.question ? ["Chut. C'est elle."] : s.cur.ecoute ? [(s.cur.late || {}).ecoute === s.day ? "Chut. Elle parle." : "Elle est là, hein ? Derrière. Je me retourne pas. Elle s'en irait."] : ["Hein ?", N("Il ne tourne pas la tête. Pour un sourd, il a l'air d'écouter quelque chose.")];
      const open = s.cur.ecoute, night = knows(s, 'ursule', 'message') && s.day < 3 && !s.cur.question && !s.cur.lait && !s.keep.mem.lait ? ["Ursule vous parle, la nuit.", [
        ...(open ? ["Elle viendra plus. Le petit a prévenu tout le lac que j'entendais."] : s.cur.entendu ? ["...Ça aussi, tu le sais. Pas si fort."] : ["Hein ?", N("Tu ne répètes pas. Le bouchon plonge. Il ne tire pas."), "...Pas si fort. Les poules, ça répète.", "Oui, j'entends. J'ai mes raisons. Laisse ça."]),
        "Deux ans qu'elle vient s'asseoir là. Au début, je croyais que c'était pour regarder si je tombais à l'eau. Et puis une nuit, elle a dit : « Jeanne. »",
        "On allait se marier, avec Jeanne. Elle le savait pas encore. J'avais ma demande dans mon chapeau, écrite et tout.",
        "Je l'ai attendue ici jusqu'au noir. Je me suis dit : elle a changé d'avis. J'étais fâché ! J'ai été fâché toute la nuit. C'est le matin qu'on est venu me dire.",
        "La demande, je l'ai gardée dix ans. Après, le chapeau est tombé à l'eau, et le Barbu a tout pris.", N("Il refait un nœud à sa ligne. Il était déjà fait."),
        "Ursule, elle s'arrête toujours au même endroit. « Et moi, je ne t'ai pas cherché. » Et puis bonne nuit. Mais pourquoi ? Pourquoi elle m'a pas cherché ?", open ? "Je pouvais pas demander, j'étais sourd. Et maintenant que je pourrais, elle viendra plus." : "Je peux pas demander. Un sourd, ça demande pas pourquoi.", note('yvon', 'pourquoi'),
        { ask: [["Demandez-lui cette nuit.", [open ? "Tu crois qu'elle viendra ?" : "Elle saura que j'ai tout entendu. Elle voudra plus jamais me voir.", N("Il regarde la place vide, derrière lui. Il y a une caisse retournée."), "...Vers deux heures. Reste pas loin. Moi, d'habitude, je parle à un poisson.", t => { t.cur.question = t.day; return null; }]],
          ["Laissez-la parler.", ["C'est ce que je fais. Deux ans que je fais que ça."]]] }]] : null, asks = night ? [night] : [];
      const low = ["Dire tout bas : « Votre bouchon plonge. »", [N("Yvon ferre d'un coup sec. Le bouchon n'avait pas bougé."), ...(knows(s, 'yvon', 'sourd') ? ["Tu triches.", N("Il ne demande pas comment tu sais. On dirait que ça le soulage.")] : [
        ...(s.cur.question || s.cur.lait ? ["Ben oui, j'entends. Je te l'ai déjà dit."] : ["...", N("Il regarde le bouchon. Il te regarde. Le lac fait très peu de bruit."), "Tu triches."]), "C'est le petit, hein ? Quand il pleure, la nuit, je me lève avant d'avoir réfléchi. On peut apprendre à ses oreilles à mentir. Aux jambes, non.",
        "C'est pas mon petit-fils. Tu savais pas ? Personne n'a jamais demandé. Sa mère passait par ici. Elle m'a dit : « Vous me le gardez une semaine, monsieur ? » C'était il y a deux ans.", plan('carriole'),
        "Le huitième jour, il m'a demandé : « Elle revient quand, maman ? » J'ai dit : « Hein ? » Il a crié plus fort. J'ai redit : « Hein ? » Au bout d'un mois, il a arrêté de demander.", "Et moi, je suis resté sourd. C'est commode. On te pose plus que des questions faciles.", note('yvon', 'sourd')]),
        { ask: [["Il attend toujours la réponse.", ["J'en ai pas, de réponse.", N("Tu ne dis rien. Tu es là, c'est tout."), "Vers 17 h, il m'apporte le pain. Il hurle : « T'AS MANGÉ ? » Reste par là. Si je dis « hein », tu me marches sur le pied.", set('entendu')]], ["Je n'ai rien entendu.", ["Toi aussi ? Ça s'attrape, alors.", N("Il remet sa ligne à l'eau.")]]] }]];
      const rod = ["Essayer sa canne.", ["Attends que le bouchon plonge. Pas avant ! Quand il plonge, tu tires. C'est tout. C'est toute ma vie, ça.", () => ({ fish: [
          N("La canne plie, l'eau bouillonne. Une tête énorme sort du lac, avec des moustaches comme des cordes. Elle te regarde. Elle regarde Yvon."), ["Yvon", "Trente ans. T'es encore plus laid que je croyais, mon beau."], N("Il sort son couteau. Il le regarde. Il coupe la ligne."),
          ["Yvon", "Ben quoi ? Si je l'attrape, je fais quoi, demain ?"], set('peche'), joy('poisson')] })]], lend = s.keep.joy.poisson || s.cur.peche ? null : { ask: [rod, ["Une autre fois.", ["Il sera encore là. Moi aussi."]]] };
      const withNight = l => night ? { ask: [night, ...(l ? l.ask : [["Une autre fois.", ["Quand tu veux. Je bouge pas."]]])] } : l;
      const heard = knows(s, 'nestor', 'pleure') && !s.keep.joy.oreille && !s.cur.entendu;
      const after = lend || heard ? { ask: [...(lend ? [rod] : []), ...(heard ? [low] : []), ["Une autre fois.", ["Il sera encore là. Moi aussi."]]] } : null;
      if (s.cur.lait) return [s.cur.ecoute ? "Ah, c'est toi. Assieds-toi, y a de la place." : "Hein ? ...Ah, c'est toi. Alors je me fatigue pas.", "J'ai trouvé une deuxième caisse. Pour quand on est deux.", after];
      if (s.cur.question && !s.cur.entendu) return [...(s.cur.question < s.day ? ["Elle est venue. J'ai rien demandé. J'ai regardé mon bouchon.", s.day < 3 ? "Ce soir, reste pas loin." : "Maintenant, elle viendra plus avant la brume."] : ["Vers deux heures, hein ? Oublie pas.", "J'ai changé d'appât trois fois. C'est même pas au poisson que je pense."]), after];
      if (s.cur.semaine) return ["Pas la peine de crier. Le petit est au courant.", "Il m'a demandé ce que j'avais entendu d'autre. J'ai dit : tout. Il est allé prévenir les poules.", withNight(lend)];
      if (s.cur.ecoute) return ["Pas la peine de crier. ...Ah, tu criais pas. C'est moi qui ai l'habitude.", (s.cur.late || {}).ecoute === s.day ? "Il me pose des questions, maintenant. Le ciel, les poules, la mort. J'ai déjà dit « je sais pas » douze fois. Il est ravi." : "Il m'a posé quarante questions, hier soir. Le ciel, les poules, la mort. J'ai dit « je sais pas » trente-huit fois. Il était ravi.", withNight(lend)];
      if (s.cur.entendu) return ["Il va venir. J'ai répété. « Je sais pas. » C'est pas long, pourtant, à dire.", withNight(lend)];
      if (s.cur.peche) return ["Tu vois ? Il respire bien. Il est vieux, comme moi. On se comprend mieux de loin.", "Un ennemi pareil, ça ne se mange pas. Ça se salue.", heard || night ? { ask: [...(heard ? [low] : []), ...asks, ["Le laisser pêcher.", ["Hein ?"]]] } : null];
      const plus = s.cur.parole && (s.cur.late || {}).parole !== s.day ? ["Gaspard dort chez moi. Il ronfle ? Je ne sais pas, je suis sourd. C'est pour ça que ça marche."] : [];
      return ["Hein ? Du poison ? Ah, du POISSON ! Parle plus fort, tu fais fuir personne, ils sont sourds aussi.", ...plus, "Là-dessous, il y a le Vieux Barbu. Un silure grand comme une porte. Trente ans qu'il me nargue. Il a mangé ma ligne, mon chapeau et ma demande en mariage.", note('yvon', 'barbu'),
        { ask: [rod, ...(heard ? [low] : []), ...asks, ["Une autre fois.", ["Il sera encore là. Moi aussi. C'est ça qui est bien."]]] }];
    },

    ursule(s, place) {
      if (place === 'rive_u') {
        const open = s.cur.ecoute && (s.cur.late || {}).ecoute !== s.day; // depuis la veille, tout le village sait qu'Yvon entend
        if (s.cur.lait) return ["Il m'a dit : « Reviens demain. » Je n'ai rien de prévu, demain. Rien du tout. Il va falloir que j'improvise."];
        if (knows(s, 'ursule', 'message')) return open ? ["Assieds-toi ou va te coucher, mon trésor, mais ne reste pas debout comme ça. On dirait moi."] : ["Il ne m'a jamais répondu, lui. C'est reposant.", "Va te coucher, mon trésor. Je ne te demande pas d'oublier. Je te demande de ne pas t'enrhumer."];
        if (open) return [N("Ursule est debout derrière Yvon, un pot de lait contre elle. Elle ne s'assoit pas."), "Il entend. Tu le savais, toi ? Le petit l'a raconté à ses poules, et les poules, ça répète.",
          "Deux ans que je viens ici, la nuit, parler à un sourd ! « Jeanne m'avait dit : ce soir à la lisière, pas au lac. J'ai dit oui. Et je ne t'ai pas cherché. » Tout bas. À deux pas de son oreille.", note('ursule', 'message'), "Cette nuit, j'avais préparé la même chose. Je ne sais plus par quel bout la prendre."];
        return [N("Yvon pêche, le dos au village. Derrière lui, Ursule s'est assise sur une caisse, un pot de lait sur les genoux. Elle parle si bas que tu t'arrêtes."),
          "...« Dis à Yvon : ce soir à la lisière, pas au lac. » Et moi, j'ai dit : « Oui, Jeanne. » Elle avait mis ses souliers du dimanche. Pour traverser un pré !", N("Yvon regarde son bouchon."), "Toi, tu étais ici, à l'attendre. Et moi, je ne t'ai pas cherché.",
          N("Elle reste là un moment. Puis elle se lève, et elle lui crie dans l'oreille."), "BONNE NUIT, YVON !", ["Yvon", "HEIN ?"], "RIEN !", N("Elle se retourne. Elle te voit."), "Tu as de grandes oreilles, toi. ...C'est commode, un sourd. On lui dit tout, et le lendemain, il vous dit bonjour pareil.", note('ursule', 'message'),
          "La moitié du pot, c'est pour elle, au cimetière. L'autre moitié, je la renverse en marchant.", N("Elle s'éloigne un peu. Derrière elle, le bouchon a plongé trois fois. Yvon n'a pas bougé.")];
      }
      const tip = Story.advice(s), hint = tip ? [(tip.again ? "Une chose à la fois, mon trésor. " : "") + tip.lead.text, Story.fx.hint(tip.lead.id)] : ["Toi, tu en sais presque plus que moi. C'est vexant."];
      const options = [];
      if (knows(s, 'anselme', 'faute') && !knows(s, 'ursule', 'corde')) options.push(["Anselme dit qu'il dormait.", [
        "Dormir ? Anselme ? Ce garçon ne dormait jamais, il courait après tout ce qui portait un jupon. Le seul soir de sa vie où il dort, c'est celui-là ?",
        "J'avais quinze ans. J'étais à ma fenêtre. J'ai toujours été à ma fenêtre. J'ai vu le fils du bailli traverser la place, blanc comme un linge, avec un couteau de cuisine et une corde sur l'épaule.", note('ursule', 'corde'),
        "Et du côté du bois, un grelot. On en cousait un au col des petits, les soirs de brume. Il a tinté longtemps.",
        "Je l'ai dit à ma mère. Elle a fermé le volet. Le lendemain, tout le monde plaignait Anselme, et moi, j'ai appris comment on se tait. J'étais douée.", "Le registre doit en parler. C'est ma petite Colombe qui l'a recousu, demande-lui."]]);
      if (knows(s, 'gaspard', 'soeur') && !knows(s, 'ursule', 'soeur')) options.push(["Hélène est chez sa sœur ?", [
        "Hélène est fille unique, mon trésor.", N("Elle tord un drap, lentement."), "Tout le monde le sait. Et tout le monde dit : « Elle est chez sa sœur. » On a tous vu les volets réparés. On a tous dit : quel bricoleur, ce Gaspard.", note('ursule', 'soeur'),
        "Demande donc à Sibylle pourquoi elle fait la soupe pour trois. Et sois utile avant d'être curieux, c'est comme ça qu'on entre chez elle."]]);
      if (knows(s, 'basile', 'anis') && !knows(s, 'ursule', 'petit')) options.push(["Les frères Vasseur, ils étaient deux ?", [
        "Trois, mon trésor. Louis, Paul, et un petit de huit ans, toujours dans leurs jambes.",
        "Le lendemain de la brume, je l'ai vu sortir du Tilleul. Du creux, tu sais, dans le tronc. Il avait dormi là. Il avait de l'écorce plein les cheveux, et il souriait. Et puis il a vu les gens.", note('ursule', 'petit'),
        { ask: [["Qu'est-ce qu'il faisait dans l'arbre ?", [
          "On ne lui a pas demandé. On lui a donné une couverture.", "Il n'a plus dit un mot. Sa mère l'a emmené dans le Nord avant la fin de la semaine. Un gentil petit. Il s'appelait Basile, comme le colporteur.",
          N("Elle tord son drap. Elle le tord moins fort. Elle ne le tord plus."), "...Quatre fois l'an. Quatre fois l'an, il me vend un peigne, et moi je lui dis : « Bonjour, monsieur. »", "Ne va pas le répéter. J'ai une réputation."]]] }]]);
      if ((knows(s, 'anselme', 'tombe') || has(s, 'page')) && !knows(s, 'ursule', 'jeanne')) options.push(["Et Jeanne, la laitière ?", [
        "Elle vendait du lait.", N("Tu attends la suite. Avec Ursule, il y a toujours une suite."), "Philémon se noircit les sourcils au charbon, tu savais ? ...Passe-moi le savon.", note('ursule', 'jeanne'),
        { ask: [["Vous la connaissiez bien ?", ["Tout le monde la connaissait. Elle vendait du lait.", N("Elle rince un drap qu'elle vient de rincer.")]], ["Et le petit pot, sur sa pierre ?", ["Quel petit pot ? ...Ça doit être pour le chat."]]] }]]);
      if (knows(s, 'philemon', 'ronde') && !s.keep.joy.ronde && !s.cur.fenetre && !s.cur.aveu && s.day < 3) options.push(["Philémon marche en dormant.", [
        ...(knows(s, 'ursule', 'ronde') ? ["Je l'entends, mon trésor. Toutes les nuits."] : ["Bien sûr qu'il marche. Quarante ans qu'il essaie nos poignées ! Tout le monde le sait. Sauf lui.",
          "Il demande si on est rentrés. On l'entend très bien. On retient son souffle, et il passe.", N("Elle frotte le même coin de drap depuis un moment."), "On ne réveille pas quelqu'un qui marche. C'est ce qu'on se dit.", note('ursule', 'ronde')]),
        { ask: [["Et si quelqu'un répondait ?", ["Pour lui dire quoi ? Qu'on est là ?", N("Elle ouvre la bouche. Elle la referme."), "...Bon. J'ouvrirai ma fenêtre. Mais pas toute seule, j'aurais l'air de quoi ? Demande à Firmin. Sa porte est juste après la mienne.", set('fenetre')]]] }]]);
      const first = s.keep.joy.lunettes ? ["Alors, qu'est-ce qu'on raconte ? Non, c'est moi qui raconte. Assieds-toi.", ...hint] : [
        "Approche, approche, je n'y vois rien. J'ai perdu mes lunettes ! J'ai retourné tout le lavoir. J'ai accusé un canard.", note('ursule', 'lavoir'),
        { ask: [["Elles sont sur votre tête.", [N("Elle lève une main. Tâte. Un long silence."), "Personne n'a rien vu. Surtout pas moi.", joy('lunettes'), "Tu es une bonne personne. Quand tu ne sauras plus où aller, viens me voir. Du lavoir, on voit tout. Surtout ce qu'on lave."]], ["Je les cherche.", ["Merci, mon trésor. Commence par le canard."]]] }];
      return options.length && s.keep.joy.lunettes ? [first[0], { ask: [...options, ["Où aller, maintenant ?", hint]] }] : first;
    },

    basile(s, place) {
      if (place === 'tombe_b') return s.cur.trouve ? ["Attends, celle-là, elle est bonne. Paul revient avec une seule chaussure, et Louis, pour pas qu'il se fasse gronder, il jette la sienne."]
        : s.cur.nom ? ["Je t'avais dit de pas y toucher. T'as touché à rien ? Bon.", "Reste, si tu veux. Mais tu dis rien."] : [
          N("Un homme est accroupi entre les deux pierres. Il a trois bonbons dans la main. Il en pose un à gauche, un à droite."), "C'est fermé !", N("Il se retourne. Le sourire arrive un peu après."),
          "Ah, c'est toi. Tu dors pas ? J'ai une tisane pour ça. C'est de l'eau, comme l'élixir, mais chaude.", note('basile', 'anis'), { ask: [
            ["Vous les connaissiez ?", ["Qui ça ? ...Ah, eux ? Non, non. C'est pour le commerce. Un bonbon, les gens se disent : voilà un homme bien, et ils achètent un peigne.", N("Il est une heure du matin. Il n'y a personne."),
              "Louis, il l'aurait croqué tout de suite. Paul, il aurait gardé le sien, pour le manger devant Louis après.", N("Il s'entend parler."), "Enfin, j'imagine. Des garçons de cet âge-là. Bon, moi, je me lève tôt."]],
            ["Et le troisième bonbon ?", ["J'en ai pris un de trop.", N("Il le remet dans sa poche. Il y en a d'autres, au fond. Ça fait un bruit de billes.")]], ["Bonne nuit.", ["C'est ça. Et t'as rien vu."]]] }];
      const MORNING = "Il est venu me réveiller à cinq heures, le vieux. Il voulait savoir si Paul ronflait. J'ai dit oui. Il était content.";
      if (place === 'porte_c') return [s.cur.trouve ? MORNING : null, "Départ à 9 h ! La carriole du Nord n'attend personne. Enfin, elle attend un peu. Je ne suis pas un monstre.", where(s, 'helene') !== 'porte_h' ? (s.cur.adieu ? "Trois places réservées, trois places vides. Je n'ai jamais fait une si mauvaise affaire. Je n'arrive pas à être fâché." : "Une seule passagère, finalement. Elle s'est mise au bout du banc, comme si quelqu'un allait lui demander de se pousser.") : s.cur.adieu ? "J'ai une place vide, du coup. C'est la première fois que ça me fait plaisir." : "Trois passagers pour le Nord. Personne ne parle. J'ai l'habitude : les gens qui partent, ça regarde ses chaussures."].filter(Boolean);
      const bon = knows(s, 'rosalie', 'pere') && !s.keep.joy.bonnet && !s.cur.items.bonnet ? [{ ask: [["Vous venez du Nord. Vous connaissez Jean ?", [
        N("Le sourire reste en place une seconde de trop, comme une enseigne."), "...C'est moi qui ai porté la nouvelle, l'hiver dernier. L'échafaudage. Rosalie m'a payé le café. Elle a dit : « La petite ne doit pas savoir. »",
        "Sauf que la porte était entrouverte, et que j'ai vu deux petites bottes derrière. Je n'ai rien dit. J'ai fini mon café.", note('basile', 'nouvelle'), "Le lendemain, la petite m'a acheté un flacon. Trois sous. « C'est pour papa, s'il y a de la brume, là où il est. » Je les ai encore, les trois sous. Je n'arrive pas à les dépenser.", note('basile', 'sous'), "On m'avait donné son bonnet, pour elles. Je l'ai gardé. Je vends des miracles toute la journée, et je n'ai pas su rendre un bonnet.",
        "Prends-le. Donne-le à Rosalie. Dis-lui... Non. Donne-le, c'est tout.", give('bonnet')]], ["Bonne route.", ["Toujours ! C'est la seule que je connaisse."]]] }] : [];
      const nom = knows(s, 'ursule', 'petit') && !knows(s, 'basile', 'nom') ? ["Basile Vasseur ?", [
        N("Il range ses peignes, du plus grand au plus petit. Ils étaient déjà rangés."), "Qui t'a dit ça ? ...Non. Je veux pas le savoir.", "Trente ans que je viens. Personne m'a jamais demandé : « Basile comment ? » J'avais préparé une réponse, au début.",
        { ask: [["C'était quoi ?", ["« Basile tout court. »", N("Il attend. C'était censé être drôle."), "Écoute. Le vieux de la tour, il vient les voir tous les soirs. À minuit il rentre, et moi j'y vais. On s'est jamais croisés. C'est bien réglé, comme ça. Touche pas à ça, tu veux ?", note('basile', 'nom'), set('nom')]]] }]] : null;
      if (nom) { if (bon.length) bon[0].ask.unshift(nom); else bon.push({ ask: [nom, ["Bonne route.", ["Toujours ! C'est la seule que je connaisse."]]] }); }
      const relais = knows(s, 'firmin', 'enveloppes') && !knows(s, 'basile', 'lingere') ? ["Qui habite au Relais du Col ?", [
        "Des punaises. ...Et une lingère, Agathe. Elle me lave mon foulard, et elle ne veut pas de mes sous.", "À la place, elle me demande s'il fait froid, au bord du lac. Tous les voyages. Moi, je réponds : « Ça va, il a un pull. »",
        N("Il s'aperçoit de ce qu'il vient de dire."), "Elle a jamais dit de qui elle parlait. Et moi, j'ai jamais dit que j'avais compris. Ça fait deux ans qu'on parle de la météo.", note('basile', 'lingere'),
        { ask: [["Pourquoi ne l'avoir dit à personne ?", ["À qui ? Au sourd ?", N("Il attend que ce soit drôle."), "...J'ai du mal avec les commissions. Demande aux gens de l'auberge."]], ["Il a froid ?", ["Le petit ? Il court toute la journée après des poules. Il a jamais froid."]]] }]] : null;
      if (relais) { if (bon.length) bon[0].ask.unshift(relais); else bon.push({ ask: [relais, ["Bonne route.", ["Toujours ! C'est la seule que je connaisse."]]] }); }
      if (s.cur.trouve) return [MORNING, ...bon];
      return ["Approchez, approchez ! Élixir contre la brume ! Trois gouttes et elle vous contourne ! Remboursé si vous disparaissez !", "Pour toi, c'est gratuit, parce que c'est de l'eau. Chut.", ...bon];
    },

    nestor(s, place) {
      const n = s.cur.items.poule || 0, cry = s.keep.joy.poules && !knows(s, 'nestor', 'pleure') ? ["Il est sourd, Papi Yvon. Faut crier. Mais la nuit, quand je pleure, il arrive tout de suite. Même que je pleure pas fort.", note('nestor', 'pleure')] : [];
      if (place === 'poulailler' && hem(s, 'nestor')) return [N("Tu montres sa poche."), "Elle est vide ! J'ai rien pris !", N("Il la retourne. Au fond, en fil jaune : « Poche solide. Tu peux y mettre un œuf. »"), "C'est POUR ÇA ! La dernière fois, je suis tombé dessus, et il a même pas cassé !",
        N("Il y met un œuf. Il saute deux fois. Il vérifie."), "Colombe, c'est une sorcière. Une gentille.", hemmed('nestor')];
      if (s.cur.semaine && !n) return ["C'est ma maman. Tu peux lui dire bonjour, elle mord pas.", "Je lui ai présenté Paulette. Elle a dit : « Enchantée. » Paulette, elle a rien dit, mais elle était contente."];
      if (s.cur.ecoute && !n && (s.cur.basse_cour || s.keep.joy.gateau)) return ["Papi, il entend tout, en fait. Depuis le début ! J'ai dû prévenir les poules.", "Ma maman, on sait pas quand elle revient. On le sait tous les deux. C'est mieux."];
      if (s.cur.basse_cour) return ["Colonel a pondu ! Alors Colonel, c'est une colonelle. Ça change rien, elle garde son grade.", "Papi Yvon dit que je parle trop aux poules. Lui, il parle à un poisson.", ...cry];
      if (n >= 3) return ["DUCHESSE ! BRIOCHE ! COLONEL !", take('poule'), set('basse_cour'), N("Il les serre toutes les trois en même temps. Elles ont l'habitude."), "Je croyais qu'elles étaient parties à cause de la brume. Les gens, des fois, ils partent. Je voulais pas que ça soit elles aussi.", joy('poules'), "Tiens, un œuf ! C'est le meilleur, il est encore chaud. Maëlle, elle en cherche toujours un, le matin.", give('oeuf')];
      return [n ? `Plus que ${3 - n} ! Continue, elles t'aiment bien, ça se voit.` : "T'as pas vu trois poules ? Duchesse, elle est snob. Brioche, elle est grosse. Et Colonel, il commande.", n ? "Faut s'approcher doucement et faire comme si on s'en fichait." : "Elles sont dans le village. Elles vont pas dans la brume, elles sont pas bêtes. Enfin si, mais pas pour ça.", note('nestor', 'poules'), set('poules'), ...(n ? [] : cry)];
    },
  };

  // ---- Le chat de personne : cinq rubans, cinq noms, et personne n'en a parlé à son voisin.
  const CAT = { yvon: "Poisson", ursule: "Commissaire", anselme: "Tu-es-là", lison: "Printemps", helene: "Personne" };
  const catNames = s => Object.keys(CAT).filter(id => knows(s, id, 'chat')), WITNESSES = 3;
  // Les deux pierres du cimetière : ce qu'on peut en dire à Anselme, le soir, qu'il veille ou qu'il sonne.
  const STONES = (s, place) => {
    const here = place === 'tombe', options = []; if (s.min < 20.5 * 60) return options;
    if (knows(s, 'sibylle', 'six') && !knows(s, 'anselme', 'reve')) options.push(["Cette nuit-là, vous avez rêvé ?", [
      act('anselme', '!'), "...Pourquoi tu me demandes ça ?", N("Il change sa lanterne de place. Il la remet où elle était."),
      "La fête. J'ai rêvé de la fête. Il faisait grand jour. Armand dansait avec Odile, il lui marchait sur les pieds. Jeanne me rendait la monnaie en fleurs de tilleul. Il y avait les petits Vasseur, et l'enfant de la route, avec son grelot. Tout le monde était là.",
      "C'est le plus beau rêve que j'aie fait. Je me suis réveillé content. J'ai ouvert la porte en sifflant.", N("Il baisse la voix."), "Il y avait des gens, dehors, avec des lanternes. Ils m'ont regardé siffler.",
      s.cur.verite ? "Philémon dit qu'on m'a éteint. D'accord. Mais le rêve, c'est bien moi qui l'ai fait." : "S'endormir, ça arrive. Mais faire un beau rêve, pendant qu'ils étaient dehors... Je ne l'ai jamais dit.", "Depuis, je dors deux heures, assis. Quand ça devient bon, je me lève.", note('anselme', 'reve')]]);
    if (!knows(s, 'anselme', 'anis')) options.push([here ? "Et ces deux pierres, là ?" : "Et les deux pierres Vasseur ?", [
      "Louis et Paul Vasseur. Quatorze et douze ans. Il y en a un qui est sorti, et l'autre est parti le chercher. On n'a jamais su lequel. Alors sur les deux, on a gravé : « Parti chercher son frère. » Leur mère est partie dans le Nord avec ce qui lui restait.",
      here ? N("Sur chaque pierre, il y a un rond plus clair, grand comme une pièce.") : null, (here ? "Ça, ce sont les bonbons." : "Il y a des bonbons, dessus.") + " À l'anis. Quatre fois l'an, quelqu'un en pose un sur chacune. Moi, je rentre à minuit. Le matin, ils y sont.", note('anselme', 'anis'),
      { ask: [["Qui ?", ["Je pourrais rester, une nuit, et voir. Mais s'il attend que je m'en aille, c'est qu'il a ses raisons.", "Je rentre à minuit pile. Pour qu'il sache."]]] }].filter(Boolean)]);
    if (knows(s, 'basile', 'nom') && s.day < 3 && !late(s) && !s.cur.trouve) options.push([here ? "Restez après minuit, cette nuit." : "Allez au cimetière, cette nuit. Après minuit.", [
      "Après minuit ? Pour quoi faire ?", N(here ? "Tu regardes les deux pierres." : "Tu regardes du côté des deux pierres."), "Ah, non. S'il voulait me voir, il viendrait avant minuit.",
      { ask: [["Et s'il n'osait pas ?", ["Trente ans que je rentre à minuit pile, pour ne pas le gêner.", N("Il regarde sa lanterne. Il la pose par terre."), "Je ne la lèverai pas. Qu'il ne croie pas qu'on l'attend.", t => { t.cur.reste = t.day; return null; }]], ["Vous avez raison.", ["On dérange vite quelqu'un, la nuit."]]] }]]);
    return options;
  };

  const OWNERS = {
    yvon: () => ["Quel rat ? Ah, le CHAT ! C'est le mien. Il s'appelle Poisson.", "Je crie « POISSON ! », il arrive. J'ai essayé « Minou ». Ça marche beaucoup moins bien."],
    ursule: () => ["À moi, mon trésor. Il s'appelle Commissaire. Il passe partout, il voit tout, il ne dit rien.", "Moi, je vois tout et je parle, sauf quand il faudrait. Devine lequel des deux on caresse."],
    anselme: () => ["Il n'est pas à moi. Il vient la nuit. Il s'assoit sur la pierre, et il attend avec moi.", "Je ne lui ai pas donné de nom. Je lui dis : « Ah, tu es là. » Depuis le temps, il se retourne quand je le dis."],
    lison: s => s.cur.sauvee ? ["À moi ! Il s'appelle Printemps. C'était pour papa.", "Maman m'a demandé si je voulais changer. J'ai dit non. Il a l'habitude, et moi aussi."] : ["À moi ! Il s'appelle Printemps.", "Papa revient au printemps, c'est maman qui le dit. Comme ça, y a au moins un Printemps qui rentre le soir."],
    helene: () => ["Il vient à ma fenêtre depuis des années. L'autre, puis celle-ci. Il nous a suivis.", "Je l'appelle Personne. Quand Gaspard demandait : « À qui tu parles ? », je répondais : « À personne. » Je n'aimais pas mentir."],
  };
  const WHERE_ASK = { helene: ['jardin'], lison: ['place_l', 'rive', 'auberge_l', 'lisiere_l'], anselme: ['tour', 'place_s', 'tombe'], philemon: ['perron', 'place_p'] }; // ni au bois, ni au moment d'un départ
  const REGISTER = s => {
    const ids = catNames(s), n = ids.length;
    if (n < WITNESSES) return ["Ce chat n'est à personne. Il ne figure pas au registre. Et ce qui ne figure pas au registre n'existe pas. C'est ainsi qu'on tient un village.", "Pour l'inscrire, il me faut trois personnes qui lui aient donné un nom. Je vous souhaite bien du courage."];
    return ["Enfin ! Nom du chat ?", N(`Tu les dis tous. ${ids.map(id => CAT[id]).join(". ")}.`), N("Il écrit. Il rature. Il écrit plus petit."),
      `${["Trois", "Quatre", "Cinq"][n - 3]} noms pour un seul chat. Et je n'ai qu'une ligne, voyez-vous.`,
      ...(ids.includes('helene') ? ["« Personne »... Dites à cette dame que son chat est en règle.", N("Tu n'avais pas dit que c'était une dame. Il ne lève pas les yeux du registre.")] : []),
      "Propriétaire ?", { ask: [
        ["Écrivez : le village.", ["« Propriétaire : le village. »", N("La plume reste en l'air un moment."), "Voilà bien longtemps que je tiens ce registre. C'est la première ligne que j'écris sans me demander qui elle va gêner."]],
        ["Écrivez : le chat.", ["« Propriétaire : lui-même. » C'est irrégulier.", N("La plume reste en l'air un moment."), "J'aurais aimé qu'on écrive ça en face de mon nom, une fois."]],
      ] }, N("Dans la marge, il dessine deux oreilles. Il les rature. Puis il les redessine."), set('inscrit'), joy('chat')];
  };
  for (const id of [...Object.keys(CAT), 'philemon']) {
    const base = TALK[id], done = s => !s.keep.chat || s.min >= 24 * 60 || s.keep.joy.chat || (id === 'philemon' ? s.cur.aveu && !s.cur.verite : knows(s, id, 'chat'));
    const solemn = (s, place) => naps(s) && ['anselme', 'philemon'].includes(id) || id === 'anselme' && place === 'tombe' && has(s, 'sifflet') && !s.cur.cloche; // on ne parle pas du chat à quelqu'un qui tient le sifflet d'un mort
    TALK[id] = (s, place) => {
      const steps = base(s, place).filter(Boolean), at = steps.findIndex(x => x.ask);
      if (done(s) || solemn(s, place) || (WHERE_ASK[id] && !WHERE_ASK[id].includes(place))) return steps;
      const ready = id === 'philemon' && catNames(s).length >= WITNESSES, extra = [ready ? "Le chat a déjà des noms." : "À qui est ce chat ?", id === 'philemon' ? REGISTER(s) : [...OWNERS[id](s), note(id, 'chat')]];
      if (at < 0) return [...steps, { ask: [extra, ["Bonne journée.", [N("Un signe de la main.")]]] }];
      return steps.map((x, i) => i === at ? { ask: [...x.ask.slice(0, -1), extra, x.ask[x.ask.length - 1]] } : x);
    };
  }
  const RIBBONS = { yvon: "Le ruban bleu sent le poisson.", ursule: "Le ruban blanc a été lavé, repassé, et relavé.", anselme: "Le troisième ruban est un brin de corde. Une vieille corde, coupée net.", lison: "Le ruban vert est fermé par un nœud de botte. Un nœud d'enfant.", helene: "Le dernier est une bande à pansement, très propre. Nouée vite." };
  const CAT_NAP = ["Il surveille le lavoir. Il ne prend pas de notes, mais on sent qu'il pourrait.", "Il regarde le lac comme on regarde une assiette.", "Il attend la fin du service. Il a une ardoise, à l'auberge.", "Il dort en rond sur l'herbe, près de la pierre d'Armand. Il ouvre un œil, te reconnaît, le referme.", "Il s'est assis sous les lampions. Il doit être le seul à croire encore à la fête.", "Il est allé d'assiette en assiette. Partout, on l'a appelé autrement. Partout, il est venu."];
  const pet = i => s => {
    if (s.end) return [N(CAT_NAP[5])];
    if (!s.keep.chat) { s.keep.chat = 1; return [N("Un chat gris. Il lui manque un bout d'oreille, et il n'a pas l'air de le chercher."), N("À son cou, cinq rubans, noués par cinq mains différentes. Et une étiquette de la mairie : « CHAT ERRANT. À réclamer sous trois jours. Passé ce délai, il n'aura pas existé. »"), geste('caresser'), () => ({ toast: 'Carnet : nouvelle piste' }), N("Le chat te regarde. Il a l'air de penser que c'est toi qu'on devrait réclamer.")]; }
    const next = !s.keep.joy.chat && Object.keys(RIBBONS).find(id => !knows(s, id, 'chat'));
    return [N(CAT_NAP[i]), N(next ? RIBBONS[next] : s.keep.joy.chat ? "Il ronronne. On dirait une charrette qui monte une côte." : "Cinq rubans, cinq noms. Il ne manque qu'une ligne dans un registre.")];
  };
  const catAt = s => s.end ? 5 : s.day === 3 && s.min >= 16 * 60 ? 4 : s.min < 11 * 60 ? 0 : s.min < 16 * 60 ? 1 : s.min < 20 * 60 ? 2 : 3;

  // La tournée de Firmin : cinq portes, cinq dessins.
  const LETTERS = ["Une enclume. Dedans, on sent un trèfle séché. Rien d'écrit du tout.", "Un poisson. Au dos : « De la part d'un admirateur du lac. »", "Une feuille. Au dos, en tout petit : « Et vous, comment allez-vous ? »", "Un moulin. L'enveloppe bruisse : des graines. « À semer quand vous voudrez. »", "Une cloche. Au dos : « Bonjour. Je vous le dis tous les matins, mais tout bas. »"];
  const POSTED = s => LETTERS.filter((_, i) => s.cur['lettre' + i]).length;
  const DOORS = s => ["Il y a des portes où je n'avais jamais rien à donner. Jamais. Je passais devant en fouillant dans ma sacoche, pour faire semblant de chercher.", "Un matin, Anselme m'a dit : « Ce n'est pas grave, Firmin. » Le dimanche d'après, j'ai acheté de l'encre.", knows(s, 'firmin', 'auteur') ? "Colombe, c'était la première. Après, je n'ai plus su m'arrêter." : "Colombe ? Ah non. Colombe, c'est... un autre service.", note('firmin', 'portes'), set('distribue'), joy('facteur')];
  function SOUP(s) {
    const left = s.cur.plein ?? 100;
    return [N(left > 75 ? "Le bol est encore plein. Elle regarde la soupe, puis tes manches, puis la soupe." : left > 35 ? "Il en manque un peu. Tes manches ont eu leur part." : "Il reste trois cuillères et un navet. Mais ça fume encore."), "C'est pour qui ?", N("Tu tends le bol."), "...On ne m'a jamais apporté de soupe. C'est moi qui l'apporte. Je ne sais pas très bien où me mettre.", take('bol'), plan('tournee'),
      N("Elle s'assoit sur la marche. Elle mange tout. Elle ne reparle qu'au fond du bol."), "Trop de sel.", "L'an dernier, j'ai recousu la main d'Hélène. Trois fois. « Une assiette », elle disait. Et moi, je disais : « Attention aux assiettes. »", "Je savais très bien qui les cassait. J'ai parlé d'assiettes.", note('sibylle', 'assiettes'),
      "Voilà. Je ne l'avais dit à personne. C'est traître, la soupe.", set('soigne'), joy('rhume')];
  }
  function BONNET() { return [take('bonnet'), N("Elle ne pose pas de question. Elle le porte à son visage et respire dedans. Longtemps."), "Il pue le goudron. Il a toujours pué le goudron.", N("Elle rit. Elle n'a pas ri depuis l'hiver, et ça lui fait un peu mal."), plan('bonnet'), set('coiffe'), joy('bonnet'), "Je le laisse à sa place, sur le crochet. Et si la petite demande... Si elle demande, je crois que je vais répondre."]; }
  function HELENE_KEY() {
    return { ask: [["Lui donner la clé.", [
      N("Elle la reconnaît. Elle ne la prend pas tout de suite."), "Une clé. C'est tout lui. Il croit que c'est la porte, le problème.", N("Tu répètes ce qu'il a dit, sans rien arranger : la table, le bras, la lampe. Et que c'est lui qui part."),
      "Il a dit « la table » ? Il a dit « du bras » ?", N("Elle s'assoit."), "Trois semaines que j'attends de savoir si je l'avais inventé.", "Je ne reviendrai pas avec lui. Dites-le-lui. Mais il peut parler à Mathis. De l'autre côté de la barrière. S'il a bu, je le sentirai d'ici.",
      geste('tendre'), take('cle'), set('parole'), t => { (t.cur.late ||= {}).parole = t.day; return null; }, N("Elle ferme la main sur la clé. Au potager, dans la journée, Gaspard attendra derrière la barrière."),
    ]], ["Attendre.", ["Vous avez quelque chose dans la main. Vous me direz quand vous voudrez."]]] };
  }

  // ---- Du monde, la nuit : ce que tu as vu après minuit, et que tu peux raconter sans dire qui.
  const SEEN = [['basile', 'anis', "Quelqu'un pose des bonbons par terre.", ["Pour qui ? Les fourmis ?", "...Il en reste, le matin ?"]], ['ursule', 'message', "Deux personnes regardent le même bouchon.", ["Et elles attrapent rien ? Alors c'est pas pour le poisson."]],
    ['maelle', 'pas', "Quelqu'un prend l'air en attendant que ça chauffe.", ["Que quoi chauffe ? ...Le lait ?", "Moi aussi, quand ça chauffe, je vais dehors."]], ['bastien', 'guet', "Quelqu'un regarde une cheminée.", ["Ça se sauve pas, une cheminée.", "Ah. C'est pour voir s'il y a quelqu'un dessous."]],
    ['philemon', 'ronde', "Quelqu'un demande si tout le monde est rentré.", ["Et il va se coucher après ? Maman, elle fait pareil. Elle compte les verres."]]];
  const spied = s => SEEN.filter(([id, key]) => knows(s, id, key));
  const tell = (left, n) => n ? [{ ask: left.map(x => [x[2], [...x[3], ...tell(left.filter(y => y !== x), n - 1)]]) }] : ["Ça fait trois !", N("Elle sort un menu de sa poche et le retourne. Elle fait des maisons noires, en appuyant très fort. Dans le noir, elle met trois bonshommes jaunes."),
    "T'as pas dit qui c'était. Moi non plus, je le mets pas.", "Je vais le glisser dans les torchons de maman. T'iras voir quand elle le trouve ? Moi, je peux pas. Elle va me demander comment je sais.", set('dessin')];
  // ---- Une semaine : les étapes s'ajoutent en tête des choix de chacun, sans toucher au reste de ce qu'il dit.
  const FOUND = s => !!s.keep.joy.oreille && !s.keep.mem.semaine;
  const offer = (id, extra, bye) => { const base = TALK[id]; TALK[id] = (s, place) => {
    const steps = base(s, place).filter(Boolean), option = extra(s, place), i = steps.findIndex(x => x.ask); if (!option) return steps;
    return i < 0 ? [...steps, { ask: [option, bye] }] : steps.map((x, j) => j === i ? { ask: [option, ...x.ask] } : x); }; };
  offer('lison', (s, place) => knows(s, 'lison', 'minuit') && !s.keep.joy.minuit && !s.cur.dessin && ['place_l', 'rive', 'lisiere_l'].includes(place) && spied(s).length > 2 ? ["Il y a du monde, la nuit.", ["Pour de vrai ? Raconte. Mais pas les noms, sinon c'est rapporter.", ...tell(spied(s), 3)]] : null, ["À tout à l'heure.", ["À tout à l'heure, c'est quand ?"]]);
  offer('maelle', (s, place) => knows(s, 'maelle', 'pas') && knows(s, 'bastien', 'guet') && !s.keep.joy.guet && !s.cur.lu && s.cur.rebord !== s.day && ['etal', 'place_e'].includes(place) ? ["Celui de 4 h et demie, il a froid.", s.cur.rebord ? ["Elle était encore sur le rebord, ce matin. Froide. Le torchon n'avait pas bougé.", N("Elle regarde l'étal. Il y a une miche noire, au bout."), "...Une fois. Je recommence une fois.", t => { t.cur.rebord = t.day; return null; }] : [
    "Tu l'as... Non. Ne me dis pas qui c'est.", N("Elle s'essuie les mains. Elles étaient propres."), "Il est couvert, au moins ?", N("Tu penses à la chemise. Tu fais non de la tête."),
    "J'ai toujours une miche de trop. Cette nuit, je la mettrai sur le rebord de la fenêtre, et je rentrerai. Si elle y est encore au matin, on n'en parlera plus.", t => { t.cur.rebord = t.day; return null; }]] : null, ["Bonne journée.", ["À toi aussi. Mange."]]);
  offer('firmin', s => s.cur.fenetre && !s.cur.present && !s.keep.joy.ronde && !s.cur.aveu && s.day < 3 && s.min < 24 * 60 ? ["Cette nuit, réponds à Philémon.", [
    "Quand il essaie ma poignée ? Mais je... D'habitude, je me cache sous la couverture.", "Ursule ouvre sa fenêtre ? Ursule ? Alors là, si Ursule ouvre...", "« Présent. » Ça ira, « présent » ? C'est court. J'ai déjà raté plus court.", t => { t.cur.present = t.day; return null; }]] : null, ["Bonne tournée.", ["Merci. Attention à la marche."]]);
  offer('firmin', (s, place) => {
    if (!FOUND(s) || s.min >= 24 * 60) return null;
    if (place === 'porte_f' && !knows(s, 'firmin', 'enveloppes') && !(s.cur.courrier && !s.cur.distribue)) return ["La mère de Nestor, elle écrit ?", [
      "Écrire ? Non. Jamais une ligne.", N("Il referme sa sacoche. Elle était fermée."), "Il y a une enveloppe pour Yvon. Tous les premiers du mois. Pas de lettre dedans : ça tinte. Je crie : « C'EST POUR LE PETIT, ON DIRAIT ! » Il crie : « HEIN ? » Et il la range dans une boîte à hameçons.",
      "Vingt-trois. J'ai cru que c'étaient des hameçons, au début.", note('firmin', 'enveloppes'), "Le cachet, c'est le Relais du Col. Une demi-journée en carriole, vers le nord. À pied, le double. Je n'y suis jamais allé. Basile y dort à chaque voyage."]];
    if (s.cur.items.mot) return ["Un mot pour le Relais du Col.", s.day > 1 || s.min >= 17 * 60 ? ["...Il a écrit. Yvon. À elle.", "Il y aurait bien Retour, mon pigeon. Il est né là-haut. Mais il faudrait qu'il jeûne tout un soir, et le lâcher au matin du deuxième jour. C'est trop tard. Je suis désolé."] : [
      N("Il lit l'adresse. Il la relit. Il te regarde, puis il regarde le lac."), "...Il a écrit. Yvon. À elle.", take('mot'), "À pied, aller et retour, il me faut deux jours, et j'ai ma tournée. Basile ne repart qu'après-demain. Il y a bien Retour. Mon pigeon. Il est né là-haut. On me l'a vendu comme voyageur.",
      "Je l'ai lâché trois fois. Il s'assoit sur le toit. Moi, je ne lui donne qu'une poignée de grain. Quelqu'un d'autre le nourrit, ce n'est pas possible autrement.", note('firmin', 'retour'), set('pli'), "Un pigeon qui a trop mangé, ça ne rentre pas. Trouve-moi qui c'est. Si ce soir il jeûne, demain matin, à sept heures, on le lâche."]];
    if (s.cur.jeun && !s.cur.envol_nord && s.day === 2 && place === 'porte_f') return ["C'est l'heure, pour Retour.", [
      "Il n'a rien mangé. Il m'a regardé de côté toute la nuit. J'ai failli craquer deux fois.", N("Il a roulé le mot d'Yvon autour d'une patte, avec du fil bleu. Il ouvre les mains."), sfx('frou'), N("Retour se pose sur le toit. Il regarde du côté du moulin. Longtemps."), N("Et puis il part. Au nord, tout droit."), sfx('piaf'),
      "Il est parti. Il est parti ! ...Ah. Il est parti.", set('envol_nord'), "Il y sera avant midi. Si elle se met en route tout de suite, elle est ici cette nuit. Tard. Une heure du matin, peut-être. Si."]];
    return null;
  }, ["Bonne tournée.", ["Merci. Pardon. Merci."]]);
  offer('yvon', s => !FOUND(s) || s.min >= 24 * 60 || s.day !== 1 || s.min >= 16 * 60 || s.cur.ecrit || !knows(s, 'firmin', 'enveloppes') || !knows(s, 'basile', 'lingere') ? null : ["Tout bas : « La mère de Nestor s'appelle Agathe. »", [
    N("Il pose sa canne. Tu ne l'avais jamais vu poser sa canne."), "...Agathe. Je l'ai jamais su, moi. Qui t'a dit ça ?", N("Tu regardes sa boîte à hameçons."),
    "Les enveloppes, j'ai pas touché un sou. Elles sont toutes là, fermées. C'est pour ses chaussures, plus tard.", "Le petit me demandait quand. Quand, j'en sais rien. Mais où, c'est marqué dessus. J'ai rien dit.",
    "Au début, je l'attendais, la mère. Tous les jours. Et puis un soir, il s'est endormi sur ma manche. J'ai pas bougé jusqu'au matin. Et quand l'enveloppe est arrivée, j'ai pensé : pourvu que ce soit encore que des sous.", note('yvon', 'cachet'),
    { ask: [["Elle demande s'il a froid.", [
      "Froid ? Il a deux pulls !", N("Il est rouge. Il prend un papier à hameçons, un bout de crayon. Il écrit. Il rature. Il écrit plus petit."), "« Vous aviez dit une semaine. Il a pas froid. Yvon, le pêcheur. »", "C'est trop ?", N("Tu fais non de la tête."), give('mot'), set('ecrit'), "Porte ça au facteur. Vite. Avant que je me relise."]],
      ["Il faudra bien le lui dire.", ["Oui. Demain.", N("Il reprend sa canne."), "Reviens, si tu trouves mieux que « il faut »."]]] }]], ["Le laisser pêcher.", ["C'est ça. Hein ?"]]);
  offer('nestor', (s, place) => FOUND(s) && s.cur.pli && !s.cur.jeun && s.day === 1 && s.min < 17 * 60 && place === 'poulailler' ? ["C'est toi qui nourris le pigeon ?", [
    "Quel pigeon ? Y a pas de pigeon. Y a une poule grise qui vole.", N("Il réfléchit."), "Il vient tous les soirs, à cinq heures. Il a l'heure dans le ventre. Je lui garde du maïs.",
    { ask: [["Quelqu'un l'attend, là-haut.", ["Qui ?", N("Tu regardes tes pieds. Il regarde tes pieds aussi."), "...D'accord. Faut pas faire attendre les gens."]], ["Rien qu'un soir sans manger.", ["Il va croire qu'il a fait une bêtise.", N("Il gratte la terre avec le bout du pied."), "Bon. Un soir. Mais je lui expliquerai."]]] },
    set('jeun'), "Il va me regarder de côté. C'est pire que de face.", N("Il se tourne vers la cour et il siffle. Trois notes, la dernière plus haute."), sfx('siffle'), N("Paulette arrive en courant."), "Ça marche avec les poules, avec tout. Faut répondre pareil, sinon on se perd. ...Je sais plus qui m'a montré.", note('nestor', 'siffle')]] : null, ["Salut, Nestor.", ["Salut ! Marche pas sur le grain."]]);
  // ---- Un beau rêve
  const PAVOT = s => !s.keep.mem.reve && !s.cur.trahi, calm = s => !s.cur.items.bol && !(s.cur.rhume && !s.cur.soigne) && (s.day === 1 || !!s.keep.joy.rhume); // enrhumée, elle ne pense qu'à le cacher
  const CLINIC = s => s.keep.joy.rhume ? DAYS(7, 21, [1, 2, 3]) : DAYS(7, 21, [1]);
  offer('sibylle', (s, place) => {
    if (place !== 'soins' || !PAVOT(s) || !calm(s) || !knows(s, 'sibylle', 'mot')) return null;
    if (!knows(s, 'sibylle', 'pavot')) return has(s, 'page') ? ["Du pavot, vous en avez ?", [
      "Où as-tu mal ?", N("Elle a posé son mortier. Elle regarde tes yeux, tes mains, tes yeux."), "Nulle part. Alors pourquoi tu me demandes ça ?", N("Elle n'attend pas la réponse."), "J'ai du saule. J'ai de la reine-des-prés. Du pavot, je n'en ai pas.",
      "J'ai recousu Bastien deux fois, sans. Il a mordu dans une cuillère.", N("Elle ouvre un tiroir. Il y a quatre cuillères en bois. Elles ont toutes des marques de dents."), note('sibylle', 'pavot'), set('cuillere'),
      { ask: [["Ça leur ferait moins mal.", ["Oui.", N("Elle referme le tiroir. Elle reprend son mortier. Il est vide.")]], ["Merci, Sibylle.", ["De quoi ? Bois de l'eau."]]] }]] : null;
    if (knows(s, 'mathis', 'fleurs') && !knows(s, 'sibylle', 'six')) return ["Vous arrachez les fleurs du fond.", [
      N("Elle va fermer la fenêtre du potager."), "Je l'ai fouillé dix fois, ce carré. Elles reviennent.", "C'était la maison de ma grand-mère. Un soir, on l'a appelée aux fermes, pour un accouchement. J'avais seize ans. Elle m'a laissé la clé de l'armoire. C'était la première fois.",
      "Le bailli est venu. Pas Philémon, le père. Il a ôté son chapeau. Devant moi ! Il lui fallait de quoi dormir, pour quelqu'un qui souffrait trop.", "J'ai mis six têtes. J'ai tout fait toute seule. Il a dit : « Vous avez la main, mademoiselle. »", "Je me suis assise sur la marche, pour attendre ma grand-mère. Je voulais lui raconter.",
      N("Dehors, Mathis tousse. Elle tourne la tête, elle écoute, elle revient."), "Elle est rentrée au matin. Il y avait tout ce monde, sur la place. On disait qu'Anselme avait dormi. Je lui ai demandé : « Avec six têtes, on dort combien de temps ? » Elle a dit : « Jusqu'au matin. » Elle ne m'a pas demandé pourquoi.", note('sibylle', 'six'), set('six'),
      { ask: [["Et Anselme ?", ["Il vient l'hiver, pour ses épaules. Il dit qu'il dort mal. Je lui donne du tilleul.", "Je lui demande : « Et à part ça ? » Il me répond qu'il fait beau."]], ["Vous ne saviez pas.", ["Le soir, non. Le matin, oui. Et je n'ai rien dit."]]] }]];
    if (!knows(s, 'anselme', 'reve') || !knows(s, 'sibylle', 'six') || s.cur.flacon) return null;
    return ["Anselme a rêvé, cette nuit-là.", [
      ...(s.cur.six ? [] : ["Quelle nuit ?", N("Tu dis : « Six têtes. » Elle va fermer la porte."), "...Qui t'a dit ça ? Non. Continue."]),
      N("Tu racontes. Le grand jour, la monnaie en fleurs. Et lui, qui ouvre la porte en sifflant."), act('sibylle', '...'), N("Elle s'assoit sur la chaise des malades."), "Il croit que ça vient de lui ?",
      "Ma grand-mère en donnait à ceux qui s'en allaient. Ils souriaient tous. Le vieux Mathurin, qui battait son âne, il est parti en riant.", "Quarante ans que je lui donne du tilleul.", set('flacon'),
      s.cur.verite ? "Philémon lui a parlé ? Philémon ? ...Alors je n'ai plus d'excuse. Ce soir, à dix heures. Quand il sonnera." : s.cur.aveu ? "Philémon va lui parler ce soir ? Alors j'irai après. À dix heures. Qu'on lui laisse le temps de s'asseoir." : "Il croit qu'il s'est endormi tout seul. Le vin, ce n'est pas moi qui l'ai porté. Que l'autre parle d'abord. Le soir même, j'y vais."]];
  }, ["Bonne journée.", ["Bois de l'eau."]]);
  offer('mathis', (s, place) => place === 'potager' && PAVOT(s) && knows(s, 'sibylle', 'pavot') && !knows(s, 'mathis', 'fleurs') && !(s.cur.parole && !s.cur.pardonne) ? ["Qu'est-ce qui pousse, ici ?", [
    "Des choux. De la menthe. Des trucs qui puent.", "Et au fond, des grandes fleurs violettes. Enfin, elles ont pas le temps. Sibylle, elle les arrache avant qu'elles s'ouvrent. Très tôt, quand elle croit que je dors. Après, elle se lave les mains trois fois.",
    "J'en avais gardé une, pour maman. Elle m'a pas grondé. Elle m'a demandé si j'avais mis les doigts dans ma bouche. Et après, elle a plus parlé jusqu'à la soupe.", note('mathis', 'fleurs')]] : null, ["Salut, Mathis.", ["Salut."]]);
  TALK.yvon = (base => (s, place) => place === 'poulailler_y' ? s.cur.semaine ? ["Elle m'a demandé s'il ronflait. J'ai dit : non, c'est moi. On a parlé que de ça. C'est bien, pour un début."] : [N("Yvon est sorti sans sa canne. Il tient sa boîte à hameçons contre lui, à deux mains. Elle ne tinte pas comme des hameçons."), "J'ai vu partir le pigeon, hier. J'ai compté. Deux heures pour lui. Une nuit pour quelqu'un.", "Je suis juste venu dire bonjour aux poules."] : base(s, place))(TALK.yvon);
  TALK.agathe = (s, place) => {
    if (place === 'lavoir_a') return ["Je ne voulais toucher à rien. Et puis j'ai vu comment la dame tordait ses draps.", "Je reviens au lac à cinq heures. Je l'ai dit à Nestor. Je l'ai dit deux fois."];
    if (place === 'rive_a') return [s.cur.basse_cour ? "Il m'a présenté les poules. Par grade." : "Il m'a présenté Paulette. Il en manque trois. Il m'a dit leurs grades.", "Ce soir, je dors dans son lit, il paraît. C'est lui qui l'a décidé. Lui, il dort avec Papi.", "Il dit Papi. ...C'est bien. C'est très bien."];
    if (place === 'poulailler_a') return s.cur.semaine ? ["J'ai du grain jusque dans les chaussures."] : ["Chut. Il ne m'a pas vue.", N("Elle est collée au mur du moulin. Entre deux planches, on voit le poulailler."), "Il a une dent en moins. Je ne savais pas, pour la dent."];
    if (s.cur.venue) return ["J'attends qu'il fasse jour. J'ai l'habitude : les draps, ça commence tôt."];
    return [N("Une femme est arrêtée juste devant la porte, son baluchon contre elle. Ses chaussures sont trempées. La porte est grande ouverte. Elle ne passe pas."), "Je ne fais que me reposer un peu. Je repars.",
      N("Elle a un papier dans le poing, avec un bout de fil bleu. Elle le connaît déjà par cœur."), "« Vous aviez dit une semaine. » C'est vrai. C'est ce que j'avais dit.",
      "Ils me prenaient sept jours, au Relais, pour les draps. Au bout des sept jours, ils m'ont payé la moitié. Je n'allais pas rentrer avec la moitié. Alors j'en ai fait une autre.", "Après, j'avais huit jours de retard. Et puis un mois. Un mois, comment on explique ça à un petit de cinq ans ? J'ai envoyé des sous. Les sous, ça ne demande pas où on était.", note('agathe', 'retard'),
      { ask: [["Yvon a gardé vos enveloppes.", ["Gardé ? Mais c'était pour des chaussures ! Il use tout, il court tellement.", N("Elle s'arrête."), "...Il court toujours ?"]], ["Il dort tout près d'ici.", ["Ne le réveillez pas. Une femme qu'il ne connaît pas, en pleine nuit... Il aurait peur de moi."]]] },
      "Le matin, il sort ? On peut le voir de quelque part ? De loin.", N("Tu lui parles du poulailler, derrière le moulin. Sept heures."), "La carriole repart à neuf heures. Je le regarde un peu, et je monte dedans. Vous ne lui direz rien. Promettez-le-moi.", N("Tu ne promets rien. Elle a l'air de le remarquer."), note('agathe', 'matin'), set('venue')];
  };

  // Croisé en chemin, entre deux lieux.
  const PASSING = {
    maelle: "Pardon, je file ! On parlera là-bas.", bastien: "Pousse-toi. Je marche.", tibere: "Tu m'accompagnes ? C'est par là.", odile: "Doucement, doucement. Mes jambes ont leur propre horloge.", anselme: "Je ne fais que passer.", lison: "Tu me vois pas, je suis un courant d'air !", rosalie: "Une minute, j'arrive, j'arrive !",
    gaspard: "Pas maintenant, champion.", helene: "S'il vous plaît. Pas ici.", mathis: "Chut !", sibylle: "On m'attend.", philemon: "Je suis attendu. Il a été convenu que j'étais attendu.", colombe: "J'ai du fil dans la bouche, che peux pas parler !", firmin: "Je suis en avance de deux minutes. Je suis désolé.", yvon: "Hein ?", ursule: "Marche avec moi, mon trésor, mais plus lentement.", basile: "Place, place aux affaires !", nestor: "Je cours pas, je marche vite !", agathe: "Pardon. Je ne reste pas.",
  };
  // Quand on revient parler pour ne rien dire de neuf.
  const AGAIN = {
    maelle: ["Il me reste de la farine jusqu'aux coudes. C'est bon signe.", "Écoute. L'enclume. Il tape plus fort quand il est contrarié. Il tape toujours fort."], bastien: ["Encore toi. ...Reste pas dans la lumière.", "Le fer, au moins, il te dit quand il est prêt."],
    tibere: ["Je fais les accords dans le vide. Ça entretient.", "Un village où tout le monde se dit bonjour, et où personne ne se dit rien. J'en ferai une chanson."], odile: ["Assieds-toi. On n'est pas obligés de parler.", "Le vent tourne. Les ailes, non. Têtues, comme lui."],
    anselme: ["Belle journée. Enfin, bonjour.", "La nuit, je compte les fenêtres qui restent allumées. Ces gens-là ne lisent pas.", "Tu as bon cœur. Ça se voit de loin, comme une lanterne. Fais attention."], lison: ["Je suis très occupée.", "Tu veux voir un escargot ? Il est mort. Mais il est beau."],
    rosalie: ["Je t'en ressers ?", "Une auberge, c'est ça : tout le monde passe, et toi, tu restes."], gaspard: ["Ça avance, champion. Ça avance.", "Tu veux porter quelque chose ? Tiens, porte ça. C'est lourd, hein ?"],
    helene: ["J'ai compté : quarante-deux pas jusqu'au bois.", "Parlez bas. Il a le sommeil léger."], mathis: ["Un nœud de chaise, ça se défait jamais tout seul. C'est pour ça que je les aime.", "Tu crois que ça flottera ?"],
    sibylle: ["Bois de l'eau. C'est un conseil gratuit.", "Tu es encore là."], philemon: ["Votre demande a été enregistrée.", "Il a été constaté que vous reveniez."], colombe: ["Tu as un bouton qui pend. Non, ne bouge pas. Voilà.", "« Croire en l'avenir ». Avec les dents ! Tu te rends compte ?"], firmin: ["Toujours pas de lettre. Pardon.", "Onze mille pas par jour. J'ai compté. On compte beaucoup, quand on ne parle pas."],
    yvon: ["Chut. Il m'écoute.", "Hein ? Non, moi, ça va."], basile: ["Élixir ! Peignes ! Regrets d'occasion !", "La route, c'est comme les gens : le début et la fin, ça va."], nestor: ["Cot cot. Ça veut dire bonjour. Ou « attention ».", "Tu savais qu'une poule, ça rêve ?"], agathe: ["Il a grandi d'une tête. J'ai mesuré avec les yeux.", "Il siffle mieux que moi, maintenant."],
  };

  // Dans les moments graves, on ne répond pas une banalité à qui revient parler, et on ne colporte rien.
  const gravely = (s, id, place) => ({
    'rosalie:place_s': ["LISON ! ...Chut. Écoute. ...Non. Ce n'était rien.", "Elle n'aime pas la croûte. Je la lui laisse toujours. Pourquoi est-ce que je la lui laisse toujours ?"], 'rosalie:lisiere': s.day === 3 && ["C'est la gauche. Elle doit marcher avec une seule botte."],
    'lison:clairiere': ["J'ai pas peur. C'est les lucioles qui ont peur. Alors je leur parle."], 'gaspard:seuil': ["Ils ont fait leurs lits. Tu te rends compte ? Avant de se sauver, ils ont fait leurs lits.", "J'ai frappé un peu fort. C'est tout. J'ai juste frappé un peu fort."],
    'gaspard:barriere': ["Je bouge pas d'ici. C'est ça, le travail, maintenant : pas bouger.", "Elle est solide, cette barrière. C'est pas moi qui l'ai faite."], 'gaspard:table_g': s.cur.verre ? ["Je m'en vais dans cinq minutes. C'est à lui que je le dis, pas à toi."] : ["C'est ma tournée ! ...Ben, où ils vont, tous ?"],
    'maelle:porte': ["Je ne regarde pas vers la forge. Tu remarqueras que je ne regarde pas.", "Neuf heures, c'est vite là, quand on n'attend rien."], 'maelle:ponton': ["Ici, on n'entend pas l'enclume. Les premiers soirs, ça m'a reposée. Maintenant, je tends l'oreille."],
    'bastien:porte_b': ["Passe devant. Je te suis. Je te suis, je te dis."], 'helene:porte_h': ["Il fait semblant de dormir, regardez. C'est pour que je n'aie pas à parler."], 'anselme:tombe': late(s) && s.min >= 24 * 60 ? ["Va dormir, si tu as sommeil. Moi, je reste."] : ["Un coup par minute. ...Un. ...Un."], 'basile:tombe_b': s.cur.trouve ? ["Et il jette la sienne ! Tu te rends compte ? Ils sont rentrés avec une chaussure chacun."] : ["Chut. Tu dis rien, j'ai dit."],
    'philemon:tombe_p': ["J'avais dix-sept ans. Ce n'est pas une excuse. C'est une date."], 'philemon:place_o': ["La voirie... Non. Non."],
    'helene:seuil_h': s.cur.veillee ? ["Écoutez-la. On dirait quelqu'un qui scie une armoire."] : ["J'attends. Ça va. J'attends."], 'ursule:rive_u': s.cur.lait ? ["Elle recomptait la monnaie. J'avais oublié qu'elle recomptait."] : ["Chut, mon trésor."], 'agathe:porte_a': ["Il n'y a même pas de verrou, à cette porte. J'aurais préféré un verrou."], 'agathe:poulailler_a': !s.cur.semaine && ["Chut."], 'yvon:poulailler_y': !s.cur.semaine && ["Elles vont bien, les poules. J'ai demandé."],
    'anselme:tour': naps(s) && [N("Il dort. Il sourit un peu.")], 'sibylle:tour_s': naps(s) && ["Chut."], 'philemon:tour_p': naps(s) ? ["...Cinquante-neuf. Tirez."] : ["J'avais dix-sept ans. Ce n'est pas une excuse. C'est une date."],
    'maelle:fournil': ["File. Il va passer."], 'bastien:guet': ["Le vent est bon."], 'philemon:ronde': ["Vous êtes rentrés ?"], 'lison:marche': ["Chut. Je regarde."],
    'yvon:rivage': s.min >= 24 * 60 && !s.cur.lait && [s.cur.ecoute ? "Chut." : "Hein ?"],
    'tibere:quai': s.cur.chante ? ["Écoute. Même l'eau attend la suite."] : ["Quelle heure est-il ? Non. Ne me dis pas."],
  })[id + ':' + place] || (id === 'mathis' && s.cur.flotte ? ["« Droit devant. » C'est ce que je lui ai dit, avant de le lâcher."] : null);

  // Le même dialogue, quand la personne parle de derrière une porte.
  // Ce que chacun remarque quand tu as changé quelque chose : [qui, condition, réplique].
  // Restes de rêve : le premier jour, ceux que tu as aidés dans une boucle effacée gardent une trace qu'ils ne s'expliquent pas.
  const dream = (id, flag) => (c, s) => s.day === 1 && !s.cur[flag] && !!(s.keep.mem[id] || s.keep.joy[id]);
  const GOSSIP = [
    ['maelle', dream('fer', 'lu'), "J'ai rêvé que je partais. La carriole, la route, tout. Et quelqu'un courait derrière, avec un sac qui tintait. Je me suis réveillée avant de voir qui."], ['bastien', dream('fer', 'lu'), "J'ai rêvé que j'arrivais à l'heure. ...Je sais pas où."],
    ['tibere', dream('chant', 'chante'), "Je me suis réveillé avec la fin de l'air. Toute la fin ! Le temps d'attraper le luth, elle était partie. Elle avait une voix de femme."], ['odile', dream('chant', 'chante'), "Ce matin, j'ai rempli les deux bols. Les deux. Je n'ai pas osé vider le second."],
    ['anselme', dream('cloche', 'cloche'), "J'ai mal aux épaules. Comme du temps où je sonnais. À mon âge, on se fait mal en dormant. ...Belle journée."], ['philemon', dream('page', 'verite'), "Il a été constaté que j'avais bien dormi. J'ai aussitôt cherché ce que j'avais oublié."],
    ['lison', dream('lucioles', 'sauvee'), "J'ai rêvé que maman savait que je savais. C'était bien. Elle rangeait plus l'assiette."], ['rosalie', dream('lucioles', 'sauvee'), "Ce matin, j'ai mis deux assiettes. Deux. Et puis j'ai ajouté la troisième, comme d'habitude. J'ai eu l'impression de mentir à quelqu'un."],
    ['helene', dream('maison', 'pardonne'), "J'ai dormi. Toute la nuit, sans me lever. Je ne sais pas pourquoi. Ça m'a fait peur."], ['mathis', dream('maison', 'pardonne'), "Cette nuit, quelqu'un m'a dit un truc. Je me rappelle plus quoi. Mais ce matin, j'avais moins mal à la main."],
    ['firmin', dream('lettres', 'aime'), "J'ai rêvé que je signais. De mon nom, en entier ! Je me suis levé pour vérifier. ...Non. Pardon."],
    ['ursule', (c, s) => s.day === 1 && memCount(s) > 1 && !s.keep.mem.lait, "Ils sont drôles, aujourd'hui. Ils ont tous l'air de chercher un mot. Et moi qui les ai tous, d'habitude, je l'ai sur le bout de la langue."],
    ['firmin', (c, s) => rainy(c, s) && !s.cur.aime && knows(s, 'firmin', 'auteur'), "Il a plu sur ma lettre. De vraies taches de pluie. D'habitude, je les fais moi-même."], ['sibylle', (c, s) => rainy(c, s) && !c.parole && knows(s, 'sibylle', 'herbes'), "Rentre te sécher, tu vas attraper un rhume. Un vrai, cette fois."],
    ['colombe', (c, s) => rainy(c, s) && !s.cur.aime, "Hier soir, mon linge était presque sec. Presque ! Je devrais broder ça sur un coussin."], ['maelle', rainy, "Quand il pleut, on n'entend plus l'enclume. Ça devrait me reposer."],
    ['maelle', c => c.aime, "Firmin est passé ce matin. Il a oublié de s'excuser. Je n'en reviens pas."], ['maelle', c => c.parole, "J'ai vu Gaspard traverser la place. À jeun. Il marchait comme quelqu'un qui porte un verre trop plein."], ['maelle', c => c.cloche, "Tu as entendu la cloche ? J'ai laissé brûler deux miches. Sans faire exprès, pour une fois."],
    ['bastien', c => c.sauvee, "La petite de l'auberge est rentrée. J'avais laissé la forge allumée toute la nuit. Pour rien. Au cas où."], ['bastien', c => c.cloche, "C'est mon grand-père qui l'a fondue, la cloche. J'avais oublié sa voix. Celle de la cloche. ...La sienne aussi."], ['bastien', c => c.parole, "Gaspard m'a rendu mes clous. Tous. Il m'a dit : « J'ai fini de réparer. » Sur le moment, j'ai pas compris."],
    ['tibere', c => c.chante, "Elle m'a appris à faire la soupe. Il y a un couplet pour les carottes."], ['tibere', c => c.sauvee, "J'ai joué pour les lucioles, hier. Un public difficile. Elles s'éteignent pendant les solos."],
    ['odile', c => c.chante, "Il a posé son luth contre le mur, à la place du bâton d'Armand. Il ne pouvait pas savoir. J'ai failli lui dire de l'enlever. Et puis non."], ['odile', c => c.verite && !c.soupe, "Philémon a fait trois fois le tour du moulin, ce matin. Il n'a pas frappé. J'ai sorti un bol de plus. On verra."], ['odile', c => c.pardonne, "Gaspard m'a dit bonjour sans crier. Je crois que c'est la première fois que j'entends sa voix."],
    ['anselme', c => c.chante && !c.cloche, "Odile a ri, hier, sur le banc. Je l'ai entendue depuis la tour. Je n'avais pas entendu ça depuis... Belle journée."], ['anselme', c => c.sauvee, "La petite a marché droit vers la cloche, les yeux fermés. Cent vingt-deux coups. Je les ai comptés. Pour une fois, c'était pour le plaisir."],
    ['lison', c => c.balcon && !c.sauvee, "Maman m'a laissée monter sur le balcon ! Elle disait qu'y avait des guêpes. Y en a pas. Y en a jamais eu."], ['bastien', c => c.balcon, "Il tient, le balcon ? ...Bon. Ça fait vingt, alors."],
    ['philemon', c => c.verite, "J'ai failli oublier de remonter l'horloge, ce matin. J'avais dormi. D'une traite."],
    ['lison', c => c.pardonne, "Y a un garçon chez Sibylle ! Il a un bateau ! Il dit qu'il est dans le Nord, mais je l'ai vu, il est dans le potager."], ['lison', c => c.aime, "Colombe et Firmin, ils se tiennent la main. Elle a les doigts tout bleus, maintenant, elle aussi."],
    ['rosalie', c => c.adieu, "Bastien a commandé deux couverts. Deux ! Il m'a demandé lequel était le plus joli."], ['rosalie', c => c.verite, "Philémon s'est arrêté au milieu de son discours. Il a dit : « Excusez-moi. » On a cru que c'était la fin. On a applaudi."],
    ['rosalie', c => c.verre, "Il m'a payé un verre plein. Je l'ai vidé dans l'évier, et j'ai lavé le verre deux fois. C'est idiot. J'avais envie d'applaudir."], ['helene', c => c.verre, "On m'a raconté, pour le verre. Je ne dis pas que c'est bien. Je dis que je l'ai noté."],
    ['helene', c => c.flotte, "Mathis m'a demandé s'il pouvait aller au lac. Je l'ai regardé partir. Quarante-deux pas. Après, j'ai arrêté de compter."],
    ['gaspard', c => c.flotte, "J'ai regardé le bateau, de loin. Je voyais tout ce que j'aurais fait autrement. J'ai gardé ça pour moi. C'est plus dur que le verre."],
    ['yvon', (c, s) => c.inscrit && knows(s, 'yvon', 'chat') && knows(s, 'ursule', 'chat'), "Le bailli a mis Poisson dans son gros livre. « Poisson, dit Commissaire. » Ça fait noble."],
    ['ursule', c => c.inscrit, "Cinq rubans au cou d'un seul chat, et pas un de nous n'en avait parlé aux autres. Même sur les chats, on se tait, ici."],
    ['firmin', c => c.inscrit, "J'avais une lettre de la mairie pour « Le Chat, au village ». Je la lui ai lue. Il a signé. Enfin, il a marché dessus."],
    ['ursule', c => c.pardonne, "Il y a une lampe à la fenêtre de la maison brûlée. Gaspard n'y dort plus. Il passe juste l'allumer. « Pour que le petit la voie », il dit."],
    ['yvon', c => c.flotte, "Le petit a mis un bateau à l'eau. Le Barbu l'a suivi jusqu'au ponton. Je crois qu'il est jaloux."],
    ['yvon', c => c.verre, "Gaspard dort chez moi. Il ronfle pas. Il compte. Hein ? Les heures, je crois."],
    ['sibylle', c => c.parole, "Il fend mon bois depuis ce matin. J'ai de quoi passer trois hivers. Je n'ose pas lui dire d'arrêter."], ['sibylle', c => c.cloche, "Depuis que la cloche sonne, j'ai deux insomniaques de moins. Et un de plus : moi."],
    ['philemon', c => c.sauvee, "Une enfant a été retrouvée. Il a été... J'étais content. Voilà. Moi. J'étais content."], ['philemon', c => c.cloche && !c.aveu && !c.verite, "Cette cloche ! À une heure pareille ! Il faudrait un arrêté. Il faudrait... Excusez-moi. J'ai un peu froid."],
    ['colombe', c => c.adieu, "Maëlle est restée ! Je lui couds un tablier neuf. Sans poche. Fini de cacher des lettres."], ['colombe', c => c.chante, "Le musicien joue tous les soirs, au bord du lac. Je couds en trois temps, maintenant. Regarde cette manche : elle valse."],
    ['firmin', c => c.adieu, "J'ai livré une enclume au fournil, ce matin. Je n'ai pas posé de question. Enfin si, une : « Où ? »"], ['firmin', c => c.chante, "J'ai une lettre pour « Monsieur Tibère, chez la dame du moulin ». C'est lui qui se l'est envoyée. Il voulait voir l'adresse écrite."],
    ['yvon', c => c.parole, "Gaspard a réparé mon toit. J'avais rien demandé. Il dit que ça lui occupe les mains. Hein ? Oui, les mains."], ['yvon', c => c.adieu, "Il paraît que Bastien a parlé. Je l'ai pas entendu. Mais ça, c'est pas une preuve."],
    ['ursule', c => c.adieu, "Onze ans que je les regarde se rater, ces deux-là. J'avais fini par ne plus regarder. On ne devrait jamais tourner le dos à sa fenêtre."], ['ursule', c => c.aime, "Ma petite est rentrée avec les doigts bleus. Je n'ai rien dit. J'ai lavé."], ['ursule', c => c.soupe, "Elle leur a donné de la soupe. À tous les deux. Moi, je la leur aurais versée sur la tête. C'est pour ça que c'est elle, Odile, et que moi, c'est moi."], ['ursule', c => c.pardonne, "Tu as vu, la barrière ? Personne ne l'a passée. C'est la plus belle chose que j'aie vue de l'année, et il ne s'est rien passé."],
    ['basile', c => c.adieu, "J'ai remboursé son voyage à la boulangère. Elle m'a payé en pain. J'ai perdu trois sous et pris deux kilos."], ['basile', c => c.cloche, "Une cloche, c'est mauvais pour mes affaires. Si les gens ne se perdent plus, qui va acheter mon élixir ?"],
    ['basile', (c, s) => c.sauvee && knows(s, 'basile', 'sous'), "J'ai rendu ses trois sous à la petite. Elle les a comptés. Elle m'a dit : « Et les intérêts ? » Elle ira loin."],
    ['basile', dream('anis', 'trouve'), "J'ai rêvé qu'on m'appelait. J'ai répondu. D'habitude, dans mes rêves, je réponds pas."], ['ursule', c => c.trouve, "Le colporteur m'a vendu un peigne. J'ai dit : « Merci, Basile. » Il m'a rendu la monnaie deux fois."],
    ['anselme', c => c.trouve, "J'ai demandé au bailli de refaire les pierres. « Parti chercher Basile. » Il dit que ça fait beaucoup de lettres. J'ai dit que je paierais les lettres."], ['lison', c => c.trouve, "Le monsieur aux peignes, il m'a montré une cachette. C'est la meilleure du village ! Mais il m'a fait promettre un truc. Si on me crie que j'ai gagné, faut que je sorte."],
    ['ursule', c => c.lait, "Yvon m'a demandé comment elle était, Jeanne, à douze ans. Il ne l'a pas connue à douze ans, lui. Moi, si."], ['colombe', c => c.lait, "Mamie est rentrée avec les chaussures pleines de sable. Et elle chantait ! Faux. J'ai secoué les chaussures, et je n'ai toujours rien dit."],
    ['anselme', c => c.lait, "Ce matin, le pot de Jeanne était vide, et il y avait deux sous à côté. Je les ai laissés. On ne ramasse pas ça."], ['odile', c => c.lait, "Ursule est montée me voir. Elle a parlé de Jeanne pendant une heure. Je ne l'avais jamais entendue dire du bien de quelqu'un aussi longtemps."],
    ['rosalie', c => c.veillee && !c.trahi, "Sibylle est venue prendre un café. Elle avait la marque du fauteuil sur la joue. Je ne lui ai rien dit, elle était si contente."],
    ['nestor', c => c.lait, "Cette nuit, j'ai entendu Ursule rigoler, au bord de l'eau. À côté de Papi. J'ai demandé aux poules pourquoi. Elles savent pas."], ['ursule', dream('lait', 'lait'), "J'ai rêvé que quelqu'un me demandait : « Pourquoi ? » Et je répondais ! D'habitude, mon trésor, les questions, c'est moi qui les pose."],
    ['bastien', (c, s) => c.cuillere && !c.reve, "Sibylle t'a montré la cuillère ? ...J'ai pas crié. Elle te l'a dit, ça ?"],
    ['sibylle', c => c.reve, "J'ai des ampoules aux deux mains. Ça passera. Bois de l'eau."], ['mathis', c => c.reve && c.promis, "Y a une fleur violette qui s'est ouverte, au fond. Sibylle est passée devant, ce matin. Elle l'a pas arrachée."],
    ['philemon', c => c.reve, "J'ai compté jusqu'à soixante, toute la nuit. Elle tirait, je comptais. Il a été convenu que nous ne parlerions pas."], ['ursule', c => c.reve, "On a sonné de travers, cette nuit, mon trésor. Un coup fort, un coup mou, un coup en retard. J'ai dormi comme un bébé."],
    ['helene', c => c.reve, "Sibylle est rentrée au petit jour, des ampoules plein les mains. Elle cherchait comment se bander toute seule. J'ai dit : « Donnez. » C'est moi qui ai fait le nœud."], ['odile', c => c.reve, "Je suis passée devant la tour, ce matin. On entendait ronfler. J'ai fait un détour, pour ne pas marcher sur le gravier."],
    ['sibylle', dream('reve', 'reve'), "J'ai rêvé que je faisais un bruit épouvantable, et que personne ne se réveillait. C'était très reposant."],
    ['sibylle', dream('garde', 'veillee'), "J'ai rêvé qu'on ne frappait pas. Je me suis réveillée en sursaut."], ['helene', c => c.veillee, "Firmin est resté jusqu'à quatre heures. On n'a pas beaucoup parlé. Avant de partir, il a plié la couverture. En huit. Comme une lettre."], ['sibylle', c => c.veillee && !c.trahi, "J'ai dormi jusqu'au matin. J'ai cru que j'étais malade. J'ai cherché un bocal."], ['mathis', c => c.veillee, "Cette nuit, y a quelqu'un qui ronflait. C'était pas maman, elle était dehors. Sibylle dit que c'était le chat."],
    ['firmin', c => c.veillee && !c.trahi, "J'ai dormi sur une marche, cette nuit. Enfin, assis. Enfin, bien."],
    ['bastien', dream('guet', 'guet'), "J'ai rêvé que je rentrais avec du pain chaud. J'avais les mains noires, et personne disait rien."], ['philemon', dream('ronde', 'ronde'), "J'ai rêvé que je faisais l'appel. On me répondait. C'était tout à fait irrégulier."], ['lison', dream('minuit', 'monde'), "J'ai rêvé de minuit. Y avait plein de gens. Ils disaient bonsoir et ils faisaient pas de bruit."],
    ['maelle', (c, s) => c.guet && !c.adieu, "J'ai retrouvé mon torchon sur le rebord, plié. Avec la moitié de la miche dedans. Qui est-ce qui laisse la moitié d'un pain ?"], ['bastien', (c, s) => c.guet && !c.lu && s.day === 2, "Il était encore chaud, tu te rends compte ? ...Le vent."],
    ['firmin', (c, s) => c.guet && s.day === 2, "J'ai vu rentrer Bastien, ce matin, de ma fenêtre. Il avait des miettes plein la barbe. Je crois qu'il souriait. C'est difficile à dire, avec la barbe."], ['tibere', (c, s) => c.guet && s.day === 2, "La boulangère chantonnait, ce matin. Je me suis approché, elle a toussé."],
    ['rosalie', (c, s) => s.day === 2 && s.loop && !s.keep.joy.ronde && !c.aveu && !c.ronde, "On a encore tourné la poignée, cette nuit. Tu as dû l'entendre. Il ne faut pas répondre, il paraît que ça les réveille."],
    ['ursule', (c, s) => s.day === 2 && c.fenetre && c.present === 1 && !c.ronde && !c.aveu, "Il est passé, cette nuit. J'avais la main sur le loquet, mon trésor. Je n'ai pas ouvert. Ce soir, viens sous ma fenêtre."],
    ['philemon', c => c.ronde && !c.verite, "D'ordinaire, j'entends des pas, à l'étage. Cette nuit, rien. J'ai dormi. Il faudra que je le fasse noter."], ['ursule', c => c.ronde, "Quarante ans à retenir mon souffle, mon trésor. Et il suffisait de dire : « On est là. »"],
    ['colombe', c => c.ronde, "J'ai dit bonsoir au bailli par la fenêtre, en pleine nuit ! Ce matin, il m'a saluée comme d'habitude. Il ne sait rien. J'ai failli lui rapporter sa bougie."], ['firmin', c => c.appel, "On m'a fait l'appel, cette nuit. J'ai répondu du premier coup."], ['bastien', (c, s) => c.ronde && !c.lu && s.day === 2, "J'ai crié sur le bailli, cette nuit. Ou alors j'ai rêvé. Il m'a demandé si j'étais rentré."],
    ['lison', (c, s) => c.monde && !c.sauvee && s.day === 2, "Maman, elle a accroché mon dessin derrière le comptoir. Mais un dessin, ça éclaire pas. Faut quand même des lucioles."], ['rosalie', c => c.monde, "La cafetière était vide, ce matin. Et on a lavé la tasse. Je ne sais pas qui. On l'a rangée au mauvais endroit."],
    ['ursule', c => c.monde, "Rosalie laisse sa lanterne allumée, la nuit. Je le sais par Colombe. Moi, la nuit, je dors."], ['tibere', c => c.monde, "Il y a un dessin, derrière le comptoir. Trois bonshommes jaunes. Je cherche lequel je suis."],
    ['bastien', (c, s) => c.refrain && !c.lu && s.day < 3, "Le saltimbanque mange le deux. Il l'avale, même. J'y retourne ce soir. ...Pour le deux."], ['rosalie', c => c.refrain, "Personne n'a rien commandé, pendant une heure. Ils chantaient. J'ai perdu de l'argent, et je m'en suis aperçue ce matin."],
    ['anselme', c => c.refrain, "Hier soir, on entendait l'auberge jusqu'à la tour. Je n'ai pas compris les paroles. Il y avait des cailloux, je crois."], ['lison', c => c.refrain, "Maman la chante, ma chanson ! Elle oublie le quatrième caillou. Je lui ai dit."], ['tibere', c => c.refrain, "J'ai essayé de corriger la fausse note. Dix fois. C'est moins bien."],
    ['philemon', c => (c.ourlets || {}).philemon && c.envers, "J'ai relu mon manteau. C'est un texte court. Il est très bien rédigé."], ['nestor', c => c.envers, "J'ai deux œufs dans la poche. Alors je marche comme le bailli."], ['maelle', c => c.envers, "J'ai retourné tous mes tabliers. Il y en a un qui dit : « Celui-là aussi, je te l'ai fait trop long. »"],
    ['ursule', c => c.envers, "Hier soir, la petite a soufflé sa bougie à dix heures. J'ai failli me lever, pour voir si elle était malade."],
    ['bastien', c => c.distribue, "Quelqu'un m'a écrit. Y avait rien d'écrit. C'est la première lettre que je lis jusqu'au bout."], ['yvon', c => c.distribue, "J'ai reçu une lettre d'un admirateur du lac. C'est le Barbu, ça. Il écrit bien, pour un poisson."], ['sibylle', c => c.distribue, "On m'a écrit : « Et vous, comment allez-vous ? » J'ai cherché toute la journée à qui il fallait la faire suivre."],
    ['odile', c => c.distribue, "On m'a envoyé des graines. J'ai pris deux pots. C'est l'habitude."], ['anselme', c => c.distribue, "Quelqu'un me dit bonjour tous les matins, tout bas. Je ne sais pas qui. Alors je réponds à tout le monde."],
    ['odile', c => c.soigne, "Sibylle m'a rapporté le bol. Lavé. Avec un mot dedans : « Moins de sel. » Je l'ai accroché au mur."], ['helene', c => c.soigne, "Sibylle m'a demandé comment allait ma main. Elle a regardé ma main, et puis moi. Je lui ai répondu. On y a passé la matinée."], ['mathis', c => c.soigne, "Sibylle, elle m'a demandé si ça allait. Et après, elle a attendu. C'était long. J'ai fini par répondre."],
    ['nestor', c => c.envol_nord && !c.semaine, "Retour est parti ! Je lui avais rien donné, comme promis. Il s'est posé sur le toit, et il m'a regardé. De côté."], ['firmin', c => c.envol_nord && !c.semaine, "J'ai gardé la caisse de Retour. Avec de la paille propre. On ne sait jamais, avec un nom pareil."],
    ['yvon', (c, s) => c.envol_nord && !c.venue && s.day === 2, "J'ai vu un pigeon, ce matin, au-dessus des toits. Il montait vers le nord. J'ai raté une touche."], ['basile', (c, s) => c.envol_nord && s.day === 2, "Il y a un pigeon qui a pris ma route, ce matin. Sans carriole. Il y sera avant moi, l'animal."],
    ['firmin', (c, s) => c.envol_nord && !c.venue && s.day === 3, "Ce matin, il y avait des pas, devant la porte nord. Ils arrivent, ils tournent un peu en rond, et ils repartent. Il n'y avait donc personne, cette nuit, pour dire bonsoir ?"],
    ['odile', c => c.semaine, "Ce matin, il y avait une femme derrière mon moulin, avec du grain plein les cheveux. J'ai sorti un bol. Je vais finir par manquer de bols."], ['ursule', (c, s) => c.semaine && s.min >= 15.5 * 60, "Deux ans que j'ai une question sur ce petit, et pas une fois je ne l'ai posée. Elle est venue au lavoir. Elle m'a montré comment on tord un drap. À moi !"],
    ['basile', c => c.semaine, "La lingère du Relais, elle est derrière le moulin, avec le petit. Du coup, le temps qu'il fait, elle peut le demander elle-même."], ['lison', c => c.semaine && c.sauvee, "La maman de Nestor, elle est rentrée. Mon papa, il peut pas, lui. J'ai expliqué à Nestor. Il m'a prêté une poule."],
    ['rosalie', (c, s) => c.semaine && c.sauvee && s.min >= 17 * 60, "Une femme est venue me demander si j'avais des draps à laver. J'ai des draps à laver depuis l'hiver."], ['colombe', (c, s) => c.semaine && s.min >= 15.5 * 60, "Il lui faut des chaussures, au petit d'Yvon, et ce n'est même pas moi qui l'ai dit la première ! Elle a déjà pris les mesures. Avec les mains."],
    ['firmin', c => c.semaine, "Il y a une enveloppe que je n'aurai plus à porter. C'est la première fois que ça me fait plaisir, une lettre en moins."], ['yvon', c => c.semaine, "Une semaine, on a dit. J'ai pas demandé à partir de quand on comptait."], ['nestor', c => c.semaine, "Maman, elle sait plier un drap toute seule. Avec les dents ! Et Papi, il a cinq mots à lui dire, et il les cherche depuis ce matin."],
    ['nestor', dream('semaine', 'semaine'), "J'ai rêvé que je sifflais, et que ça répondait. C'étaient même pas les poules."],
    ['ursule', (c, s) => c.ecoute && !c.lait, "Yvon m'a rendu mon bonjour. De loin ! Et ce matin, j'étais enrouée. ...Deux ans que je lui dis des choses tout bas, mon trésor."], ['firmin', c => c.ecoute, "Nestor m'a donné une lettre. Sur l'enveloppe, il y a écrit : « Maman ». Je lui ai dit que j'allais chercher l'adresse. ...J'en ai peut-être une. Je n'ose pas le lui dire."],
    ['nestor', c => c.peche, "Papi a relâché le Vieux Barbu ! Il dit qu'on n'attrape pas un copain. Mais il a gardé le bout de la ligne, dans sa poche."], ['nestor', c => c.sauvee, "Lison, elle a dormi dans la brume. Enfin, presque. Elle est devenue très célèbre."],
    ['gaspard', c => c.pardonne, "J'ai demandé à Bastien ce qu'on fait de ses mains, quand on répare plus rien. Il m'a dit : des moules à pain."], ['gaspard', c => c.sauvee && !c.parole, "J'aurais dû y aller, au bois, pour la petite. Avant, j'y serais allé. Avant quoi, je sais plus."],
    ['helene', c => c.pardonne, "J'ai retrouvé la clé au fond de ma poche, ce matin. J'avais oublié qu'elle était là. C'est bon signe, je crois, d'oublier une clé."], ['mathis', c => c.sauvee && c.promis && c.parole, "La fille de l'auberge est passée. Elle m'a montré une luciole. On n'a pas parlé. C'était bien."],
  ];

  // Ce qu'on surprend en passant, sans s'arrêter : [personnes présentes et leur lieu, condition, répliques].
  const CHATTER = [
    [{ philemon: 'perron' }, c => !c.aveu, [['philemon', "L'horloge est à l'heure. Je la remonte moi-même. Elle, au moins, ne pose pas de questions."]]], [{ firmin: 'porte_f' }, c => !c.envol_nord, [['firmin', "Le pigeon de la poste s'appelle Retour. Je l'ai lâché trois fois. Il n'est jamais parti."]]],
    [{ basile: 'place_b' }, c => !c.semaine, [['basile', "Cette roue couine depuis le Relais du Col. Une demi-journée de couinement. Et pas un client, là-haut : des draps."]]],
    [{ nestor: 'poulailler' }, (c, s) => !c.semaine && s.day < 3, [['nestor', "Fiou, fiou, FIOU ! ...Paulette, c'est à toi que je parle !"]]],
    [{ yvon: 'rivage' }, (c, s) => !c.semaine && !!s.keep.joy.oreille, [['yvon', "Le premier du mois, c'est quand, déjà ?"], ['yvon', "...Hein ? Non, rien."]]],
    [{ nestor: 'rive_n', agathe: 'rive_a' }, c => c.semaine, [['nestor', "Et là, tu restes ?"], ['agathe', "Là, je m'assois."], ['nestor', "...C'est pareil."]]],
    [{ agathe: 'fin_agathe', nestor: 'fin_nestor' }, (c, s) => s.end && !!s.keep.mem.semaine, [['agathe', "Tu veux que je le porte, ton seau ?"], ['nestor', "D'un côté. Moi, je tiens l'autre."]]],
    [{ sibylle: 'soins' }, () => true, [['sibylle', "Je n'ai rien planté sur ce toit. Ça monte tout seul. Comme les malades."]]],
    [{ odile: 'moulin' }, c => !c.chante, [['odile', "Le ruisseau, lui, ne s'est jamais arrêté. C'est vexant, pour des ailes."]]],
    [{ odile: 'moulin' }, c => !c.chante, [['odile', "C'est Armand qui a posé ces pierres. « L'eau, ça ne se retient pas, Odile. Ça se borde. »"], ['odile', "...Il bordait bien."]]],
    [{ tibere: 'quai', odile: 'banc' }, c => c.chante, [['tibere', "Il mettait des cailloux autour de mon lit, quand j'étais petit. Une rangée. Il ne savait pas pourquoi."], ['odile', "...Moi, je sais."]]],
    [{ lison: 'rive' }, () => true, [['lison', "Cent dix, cent onze, cent douze pierres. ...Cent onze. Y en a une qui vient de sauter dans l'eau."]]],
    [{ gaspard: 'chantier' }, (c, s) => dream('maison', 'pardonne')(c, s) && s.min < 13 * 60, [['gaspard', "J'ai pas soif, ce matin. C'est drôle, hein ?"], ['gaspard', "...J'ai l'impression que quelqu'un compte."]]],
    [{ colombe: 'atelier' }, dream('lettres', 'aime'), [['colombe', "J'ai rêvé d'une main. Juste une main, avec du bleu dessus."], ['colombe', "Je l'ai brodée tout de suite, pour ne pas la perdre."]]],
    [{ maelle: 'fin_maelle', bastien: 'fin_bastien' }, (c, s) => s.end && s.keep.mem.fer, [['maelle', "Tu comptes tout haut."], ['bastien', "Un, deux, trois. Comme à l'enclume."], ['maelle', "Ne t'arrête pas."]]],
    [{ colombe: 'fin_colombe', firmin: 'fin_firmin' }, (c, s) => s.end && s.keep.joy.lettres, [['firmin', "J'avais préparé une phrase."], ['colombe', "Envoie-la-moi."]]],
    [{ lison: 'fin_lison', nestor: 'fin_nestor' }, (c, s) => s.end && s.keep.mem.lucioles, [['nestor', "Tu me marches sur les pieds !"], ['lison', "C'est toi qui les mets dessous."]]],
    [{ odile: 'fin_odile', tibere: 'fin_tibere' }, (c, s) => s.end && s.keep.mem.chant, [['odile', "Plus lentement. Armand la jouait plus lentement."], ['tibere', "Comme ça ?"], ['odile', "...Comme ça."]]],
    [{ gaspard: 'fin_gaspard', helene: 'fin_helene' }, (c, s) => s.end && s.keep.mem.maison, [['gaspard', "Je te demande pas de danser."], ['helene', "Tant mieux."], ['helene', "...Demande au petit."]]],
    [{ anselme: 'place_s', odile: 'place_n' }, (c, s) => rainy(c, s) && !c.verite, [['anselme', "Belle journée, Odile."], ['odile', "Il pleut, Anselme."], ['anselme', "...Belle journée quand même."]]],
    [{ anselme: 'place_a', odile: 'place_n' }, (c, s) => rainy(c, s) && c.soupe, [['odile', "Tu es trempé. Rentre donc."], ['anselme', "...Je peux ?"], ['odile', "La porte est ouverte depuis quarante ans."]]],
    [{ philemon: 'perron' }, (c, s) => rainy(c, s) && !c.aveu, [['philemon', "Il n'avait pas été décidé qu'il pleuvrait."]]], [{ basile: 'place_b' }, rainy, [['basile', "Élixir contre la pluie ! C'est le même que contre la brume !"]]],
    [{ yvon: 'rivage' }, rainy, [['yvon', "Oh ! Ça mord partout !"]]], [{ gaspard: 'chantier' }, rainy, [['gaspard', "Pas une goutte. Le toit tient. ...Y a personne dessous, mais il tient."]]],
    [{ mathis: 'potager' }, (c, s) => rainy(c, s) && !c.parole, [['mathis', "Il pleut toujours, ce jour-là."]]], [{ lison: 'lisiere_l' }, rainy, [['lison', "Les lucioles, ça s'éteint pas sous la pluie. J'ai demandé à un escargot."]]],
    [{ anselme: 'place_s', odile: 'place_n' }, c => !c.verite, [['anselme', "Belle journée, Odile."], ['odile', "Belle journée, Anselme."], ['anselme', "..."]]],
    [{ anselme: 'place_a', odile: 'place_n' }, c => c.soupe, [['anselme', "Belle journée, Odile."], ['odile', "Tu l'as déjà dit."], ['anselme', "Je m'entraîne."]]],
    [{ colombe: 'lavoir', ursule: 'lavoir_u' }, c => !c.aime, [['colombe', "Mamie, tu crois qu'il est grand ?"], ['ursule', "Il est à deux mètres, mon trésor."], ['colombe', "Comment ça ?"], ['ursule', "Frotte."]]],
    [{ colombe: 'lavoir', ursule: 'lavoir_u' }, c => c.aime, [['colombe', "Mamie, tu le savais ?"], ['ursule', "Je ne regardais pas. J'observais."]]],
    [{ mathis: 'porte_m', helene: 'porte_h' }, c => !c.parole, [['mathis', "On lui a laissé un mot ?"], ['helene', "Oui."], ['mathis', "Un vrai ?"], ['helene', "Mets ton écharpe."]]],
    [{ mathis: 'potager', gaspard: 'barriere' }, c => c.pardonne, [['mathis', "Papa ?"], ['gaspard', "Oui ?"], ['mathis', "Rien. Je vérifiais."]]],
    [{ tibere: 'table_t', bastien: 'table_b' }, c => !c.refrain, [['tibere', "Vous chantez ?"], ['bastien', "Non."], ['tibere', "Jamais ?"], ['bastien', "Mange."]]],
    [{ tibere: 'quai', odile: 'banc' }, c => c.chante, [['tibere', "Et le deuxième couplet ?"], ['odile', "Il n'y en a pas. Il faudra l'écrire."]]],
    [{ rosalie: 'lisiere', lison: 'lisiere_l' }, () => true, [['lison', "Maman, elles dorment où, les lucioles ?"], ['rosalie', "Loin, mon cœur."], ['lison', "Loin comment ?"]]],
    [{ maelle: 'etal' }, () => true, [['maelle', "Pain chaud ! ...Et un pain moins réussi, pour qui voudra."]]],
    [{ bastien: 'forge' }, c => !c.adieu, [['bastien', "Un. Deux. ...Regarde pas la cheminée. Trois."]]], [{ bastien: 'forge' }, c => c.adieu, [['bastien', "Plus léger. Plus léger, elle a dit."]]],
    [{ basile: 'place_b' }, () => true, [['basile', "Élixir ! Peignes ! Regrets d'occasion !"]]], [{ nestor: 'poulailler' }, () => true, [['nestor', "Cot ? ...Non, pas toi. Toi, t'es Paulette."]]],
    [{ gaspard: 'table_g' }, c => c.pardonne, [['gaspard', "..."]]], [{ gaspard: 'table_g' }, c => !c.pardonne, [['gaspard', "C'est ma tournée ! ...Y a personne ? C'est ma tournée quand même."]]], [{ gaspard: 'chantier' }, () => true, [['gaspard', "Voilà. Comme neuf. ...Comme neuf."]]],
    [{ philemon: 'perron' }, c => !c.aveu, [['philemon', "« Chers administrés. » Non. « Mes chers... » Non plus."]]], [{ philemon: 'perron' }, c => c.aveu && !c.verite, [['philemon', "J'ai coupé... La corde a été... J'ai. J'ai coupé."]]],
    [{ yvon: 'rivage' }, () => true, [['yvon', "POISSON !"], ['yvon', "...Non, pas toi. Le chat."]]], [{ ursule: 'lavoir_u' }, () => true, [['ursule', "Alors, Commissaire ? Rien à signaler ?"]]],
    [{ yvon: 'rivage' }, c => !c.peche, [['yvon', "Viens, mon beau. Viens. ...Non ? Demain, alors."]]], [{ firmin: 'porte_f' }, c => !c.aime, [['firmin', "Mademoiselle... Chère Colombe... Colombe... Bonjour."]]],
    [{ sibylle: 'soins' }, (c, s) => !c.parole && !c.trahi && s.day < 3, [['sibylle', "Trois bols. Non. Un rhume, ça mange un seul bol."]]], [{ lison: 'cachette' }, () => true, [['lison', "Hi hi. ...Chut."]]],
    [{ colombe: 'atelier' }, c => !c.envers, [['colombe', "« Ton bouton tiendra... » Non. Trop long. Ça ferait tout le tour."]]],
    [{ tibere: 'place_w' }, c => !c.refrain, [['tibere', "Un village, d'habitude, ça fredonne. Là... on dirait qu'ils retiennent leur souffle."]]],
    [{ maelle: 'etal' }, (c, s) => s.day === 2 && s.loop && !c.guet && !c.lu, [['maelle', "Toujours à la demie. Il doit avoir une montre dans les pieds."]]],
    [{ philemon: 'perron' }, (c, s) => s.day === 2 && s.loop && !c.ronde && !c.aveu, [['philemon', "Qui a encore marché avec mes chaussons ?"]]],
    [{ philemon: 'ronde' }, c => !(c.fenetre && c.present), [['philemon', "Vous êtes rentrés ?"], ['philemon', "...Vous êtes rentrés ?"]]],
    [{ lison: 'fin_lison', rosalie: 'fin_rosalie' }, (c, s) => s.end && s.keep.joy.minuit, [['lison', "Faut que je refasse mon dessin. J'ai plus assez de jaune."], ['rosalie', "Prends la nappe."]]],
    [{ colombe: 'fin_colombe', ursule: 'fin_ursule' }, (c, s) => s.end && s.keep.joy.envers, [['colombe', "Mamie. « Mieux », ça prend un x."], ['ursule', "Je sais. Comme ça, tu l'as lu deux fois."]]],
    [{ lison: 'fin_lison', tibere: 'fin_tibere' }, (c, s) => s.end && s.keep.joy.refrain, [['lison', "C'est moi qui ai fait les paroles."], ['tibere', "C'est elle qui a fait les paroles."]]],
    [{ sibylle: 'soins' }, c => !c.reve, [['sibylle', "Tilleul. Tilleul. Encore du tilleul pour Anselme. ...Ça n'a jamais marché, le tilleul."]]],
    [{ anselme: 'fin_anselme', sibylle: 'fin_sibylle' }, (c, s) => s.end && s.keep.mem.reve, [['anselme', "J'ai encore rêvé, cette nuit."], ['sibylle', "De quoi ?"], ['anselme', "D'une chaise. Une bonne chaise."]]],
    [{ odile: 'moulin' }, c => !c.lait, [['odile', "Le lait, dans le temps, on me le montait jusqu'ici. Deux sous. Elle recomptait devant moi, la petite."]]],
    [{ anselme: 'tombe' }, c => !c.verite && !c.lait, [['anselme', "Tiens. Le pot de Jeanne est encore plein. Je ne vois jamais qui le remplit."], ['anselme', "...Je ne demande pas."]]],
    [{ nestor: 'poulailler' }, c => !c.lait, [['nestor', "La nuit, le lit de Papi, il est vide. Il dit que c'est à cause du poisson."]]],
    [{ firmin: 'table_f' }, c => !c.aime, [['firmin', "Ça ira mieux cette nuit. ...Non. La nuit, c'est pire. Surtout vers une heure."]]],
    [{ rosalie: 'auberge' }, c => !c.veillee, [['rosalie', "La nuit où Lison a eu de la fièvre, Sibylle m'a ouvert avant que je frappe. Habillée. Coiffée."], ['rosalie', "Elle ne se couche donc jamais ?"]]],
    [{ yvon: 'fin_yvon', ursule: 'fin_ursule' }, (c, s) => s.end && s.keep.mem.lait, [['ursule', "BONJOUR, YVON !"], ['yvon', "Je suis à côté, Ursule."], ['ursule', "C'est l'habitude."]]],
    [{ helene: 'fin_helene', firmin: 'fin_firmin' }, (c, s) => s.end && s.keep.joy.garde, [['helene', "Et le ventre ?"], ['firmin', "Très bien, merci. Il danse."]]],
    [{ rosalie: 'lisiere' }, (c, s) => s.day < 3 && !c.sauvee, [['rosalie', "Au printemps. Au printemps... Allez. La soupe."]]], [{ rosalie: 'place_s' }, c => !c.sauvee, [['rosalie', "LISON !"]]],
  ];

  // ---------------------------------------------------------------- Rendez-vous
  const EVENTS = [
    { npc: 'nestor', with: ['agathe', 'yvon'], cond: s => coming(s) && !s.cur.semaine && where(s, 'nestor') === 'poulailler' && where(s, 'agathe') === 'poulailler_a' && where(s, 'yvon') === 'poulailler_y', steps: () => [
      set('semaine'), N("Nestor pose son seau. Il siffle. Trois notes, la dernière plus haute."), sfx('siffle'), N("Paulette arrive en se dandinant. Et, derrière le moulin, on répond. Les trois mêmes."), sfx('siffle'), act('nestor', '?'), ["Nestor", "...Ça, c'est pas une poule."],
      N("Agathe a mis la main sur sa bouche. C'est un peu tard."), act('agathe', '!'), ["Agathe", "J'ai... C'est sorti tout seul."], N("Nestor la regarde. Les chaussures, le manteau, le foulard. Il cherche."), ["Nestor", "C'est toi qui m'as montré."],
      ["Agathe", "Pour le marché. Tu te perdais tout le temps. Tu sifflais, et je répondais."], ["Nestor", "Je me suis pas perdu, cette fois. J'ai pas bougé."], act('agathe', 'larme'), ["Agathe", "Non. C'est moi."],
      N("Yvon est au coin du mur. Il a ouvert sa boîte à hameçons. Il la tend à bout de bras, comme quelque chose de chaud."), ["Yvon", "J'ai vu partir le pigeon, hier. Je me suis dit : faudra être là."], ["Yvon", "Vingt-trois. Vous pouvez compter."], ["Agathe", "Vous n'avez rien dépensé ?"], ["Yvon", "Il avait des chaussures. ...Je savais d'où ça venait. Je lui ai pas dit. J'avais peur que vous veniez."],
      act('nestor', '!'), ["Nestor", "Tu savais où elle était ?"], act('yvon', 'larme'), ["Yvon", "Oui."], act('nestor', '?'), ["Nestor", "...T'as entendu ? J'ai même pas crié."], ["Yvon", "J'entends. Depuis le début."], N("Nestor regarde Yvon. Il regarde Agathe. Il prend son temps."), ["Nestor", "Vous êtes pas très forts, tous les deux."], N("Personne ne dit le contraire."),
      ["Nestor", "Tu restes combien ?"], act('agathe', '...'), N("Agathe regarde Yvon. Yvon regarde ses bottes."), ["Yvon", "Une semaine, on avait dit."], ["Agathe", "...Une semaine."], ["Nestor", "Et après ?"], ["Yvon", "Après, on en compte une autre."],
      N("Nestor tend le seau à Agathe. Elle se baisse pour le prendre. Il ne le lâche pas : il lui passe les bras autour du cou, avec le seau et tout."), act('nestor', 'coeur'), N("Le grain part dans tous les sens. Paulette n'en revient pas."), memory('semaine')] },

    { npc: 'odile', with: 'tibere', cond: s => s.cur.accord && !s.cur.chante && where(s, 'odile') === 'banc' && where(s, 'tibere') === 'quai' && s.min >= 20 * 60, steps: s => [
      set('chante'), N("Tibère s'est assis à l'autre bout du banc. Il ne la regarde pas. Il joue."), sfx('lullaby'), N("Odile s'arrête de fredonner. Elle a porté la main à sa bouche. Il joue jusqu'au bout. Jusqu'à la fin."), plan('duo'),
      act('odile', '!'), ["Odile", "Qui vous a appris ça ?"], ["Tibère", "Un vieil homme. Il est sorti de la brume un matin, sans nom, sans rien. Il avait un agneau dans les bras."], plan('agneau'), ["Odile", "Un agneau."],
      ["Tibère", "J'avais quatre ans et plus personne. Il m'a gardé. Il disait : « Quelqu'un m'attend, mais je ne sais plus où. » Tous les soirs, il mettait un couvert de trop. On n'a jamais su pour qui."],
      N("L'eau clapote contre les pilotis."), ["Tibère", "Il est mort cet hiver. Il avait un sifflet avec un « A » dessus. Alors, moi, je l'appelais Armand. Au hasard. C'était le seul prénom que je connaissais en A."], act('odile', 'larme'), ["Odile", "Ce n'était pas au hasard."],
      N("Elle ne pleure pas. Elle sourit, et c'est beaucoup plus difficile à regarder."), ["Odile", "Il l'a retrouvé, cet agneau. Quarante ans que je me demande s'il avait retrouvé l'agneau. Quel entêté."],
      act('tibere', 'larme'), ["Odile", "Vous avez mangé ? J'ai un bol de trop. Depuis quarante ans, j'ai un bol de trop."], note('tibere', 'armand'),
      act('odile', 'coeur'), ["Odile", s.cur.verite || s.cur.cloche ? "Et toi. Garde ce sifflet. Armand le portait au cou. Quand la cloche sonne, je me dis qu'il l'entend." : "Et toi. Prends ce sifflet. Montre-le à Anselme, la nuit, au cimetière. Il croit que je ne sais pas. Dis-lui que je sais, et que la soupe est toujours à midi."], giveForever('sifflet'), memory('chant')] },

    { npc: 'maelle', with: 'bastien', cond: s => s.day === 3 && s.cur.lu && !s.cur.adieu && where(s, 'maelle') === 'porte' && where(s, 'bastien') === 'porte_b', steps: () => [
      set('adieu'), N("Bastien est au milieu de la route. Il s'est peigné. Il porte un sac qui tinte à chaque pas."), act('maelle', '!'), ["Maëlle", "Papa ? Si tu es venu me dire que..."], act('bastien', '...'), ["Bastien", "Je sais pas lire."], act('maelle', '?'), ["Maëlle", "...Quoi ?"],
      ["Bastien", "Tes mots. Je sais pas lire, Maëlle. J'ai jamais su. C'était ta mère qui lisait. J'ai gardé tes lettres onze ans, et je savais pas ce qu'il y avait dedans."], N("Elle ouvre la bouche. Onze années passent sur son visage, dans un sens, puis dans l'autre."),
      ["Maëlle", "Tu aurais pu me le dire."], ["Bastien", "Oui."], act('maelle', 'saut'), ["Maëlle", "Tu aurais pu demander à n'importe qui !"], ["Bastien", "Oui."],
      act('bastien', 'larme'), N("Il ouvre le sac. Onze moules à pain, noirs et brillants."), plan('moules'), ["Bastien", "Moi aussi, je t'ai écrit. Avec ce que j'avais."], ["Maëlle", "Celui-là est minuscule."], ["Bastien", "C'était le premier. J'étais en colère. J'ai visé petit."],
      act('maelle', 'coeur'), N("Elle rit. Puis elle ne rit plus, et il la serre contre son tablier plein de suie."), N("La carriole attend un peu. Il y a une place de trop, maintenant."), memory('fer')] },

    { npc: 'rosalie', cond: s => s.cur.suit && !s.cur.sauvee, steps: () => [
      set('sauvee'), s => { delete s.cur.suit; return null; }, act('rosalie', 'saut'), ["Rosalie", "Lison !"], act('lison', 'saut'), ["Lison", "Maman, regarde, j'en ai onze ! C'est pour quand il fait noir. Comme ça, tu pleureras plus."],
      ["Rosalie", "Je ne pleure pas à cause du noir, mon cœur. Ton papa... Ton papa, il est..."], act('rosalie', 'larme'), ["Lison", "Je sais. Il reviendra pas."], N("Le bocal éclaire leurs deux visages par en dessous."), plan('lucioles'),
      ["Lison", "J'étais derrière la porte, quand le monsieur est venu. J'ai entendu l'échafaudage. Après, j'ai cherché dans le livre ce que c'était, un échafaudage."], act('rosalie', '!'), ["Rosalie", "Tu savais ? Tout l'hiver ? Mais pourquoi tu n'as rien dit ?"],
      ["Lison", "Ben... Tu rangeais l'assiette très vite. J'ai cru que c'était toi qui devais pas savoir que je savais."], act('rosalie', 'larme'), N("Rosalie s'agenouille dans l'herbe mouillée. Entre elles deux, onze petites lumières respirent."), act('lison', 'coeur'), ["Rosalie", "Ce soir, on laisse l'assiette."], note('rosalie', 'verite'), memory('lucioles')] },

    { npc: 'mathis', with: 'gaspard', cond: s => s.cur.parole && !s.cur.pardonne && where(s, 'mathis') === 'potager' && where(s, 'gaspard') === 'barriere', steps: () => [
      set('pardonne'), t => { t.cur.lac = t.day + 1; (t.cur.late ||= {}).pardonne = t.day; return null; }, N("La barrière du potager arrive à la taille de Gaspard. Il pourrait l'enjamber sans y penser. Il a les deux mains posées dessus, bien à plat, pour qu'on les voie."),
      ["Gaspard", "Salut, matelot."], act('mathis', '...'), N("Mathis ne répond pas. Il ne part pas non plus."), act('gaspard', 'tremble'), ["Gaspard", "C'est moi qui ai mis le feu."], act('mathis', '!'), ["Mathis", "C'est moi qui ai allumé la lampe."], ["Gaspard", "Oui. Pour que je voie la fenêtre. C'était une bonne idée. C'était la seule bonne idée de toute la soirée."], plan('feu'),
      act('gaspard', 'larme'), ["Gaspard", "Et moi, je l'ai fait tomber. Avec mon bras. Parce que j'avais bu, et que j'étais en colère, et que tu n'y étais pour rien. Regarde-moi. Tu n'y étais pour rien."], ["Mathis", "...Je sais pas si je te crois."],
      ["Gaspard", "T'es pas obligé. Je te le redirai demain. Et après-demain. Tu me diras quand."], N("Hélène, un peu en arrière, a une main sur le portillon. Elle ne l'a pas lâché."), ["Hélène", "Tu as bu ?"], ["Gaspard", "Non."], ["Hélène", "Ça fait un jour."], ["Gaspard", "Ça fait un jour."],
      act('mathis', 'coeur'), N("Personne ne franchit la barrière. Mathis pose son bateau dessus, au milieu, juste pour montrer."), memory('maison')] },

    { npc: 'mathis', with: 'nestor', cond: s => launch(s) && !s.cur.flotte && where(s, 'mathis') === 'rive_m' && where(s, 'nestor') === 'rive_n', steps: s => {
      const named = (name, ...steps) => [t => { t.keep.boat = name; return null; }, ...steps];
      return [N("Mathis tient son bateau à deux mains. Enfin, une main et un bandage. Nestor est accroupi à côté, très sérieux, " + (s.cur.basse_cour ? "une poule sous chaque bras." : "Paulette sous le bras.")),
        ["Mathis", "Et s'il coule ?"], ["Nestor", "Ben, on dira que c'était un sous-marin."], ["Yvon", "Hein ? Un gâteau ?"], act('nestor', 'saut'), s.cur.ecoute || s.cur.semaine ? ["Nestor", "Papi ! Tu fais exprès !"] : ["Nestor", "Un BATEAU, papi !"],
        ["Mathis", "Il lui faut un nom. Un bateau qui a pas de nom, il a pas le droit de partir. C'est la règle. T'as une idée, toi ?"],
        { ask: [
          ["« La Lampe ».", named("La Lampe", act('mathis', '...'), N("Il réfléchit longtemps."), ["Mathis", "Comme ça, s'il y a de la brume, on le verra de loin. C'est à ça que ça sert, une lampe. ...C'est pour ça que je l'avais allumée."])],
          ["« Colonel II ».", named("Colonel II", act('nestor', 'saut'), ["Nestor", "OUI !"], ["Mathis", "C'est une poule."], ["Nestor", "C'est une GRADÉE."], act('mathis', 'coeur'), N("Mathis rit. C'est un petit bruit un peu rouillé. Il a l'air surpris que ça marche encore."))],
          ["C'est à toi de choisir.", named("Droit Devant", act('mathis', '?'), ["Mathis", "À moi ?"], N("On dirait que personne ne lui a demandé ça depuis longtemps."), ["Mathis", "Alors, « Droit Devant ». Je sais bien qu'il penche. C'est pour l'encourager."])],
        ] },
        set('flotte'), N("Il le pose sur l'eau. Le bateau penche. Il penche beaucoup."), ["Mathis", "Souffle. Mais doucement. Quand il se redresse."], geste('souffler'), plan('bateau'), act('mathis', 'saut'), act('nestor', 'saut'), ["Nestor", "IL FLOTTE !"], ["Yvon", "Trente ans que je regarde cette eau. C'est la première fois que j'y vois partir quelque chose."],
        N("En haut du talus, un homme s'est arrêté, très loin, les mains dans les poches. Il ne descend pas."), act('mathis', 'coeur'), ["Mathis", "Il est venu regarder. Il a même pas dit comment il fallait faire."], joy('bateau')];
    } },

    { npc: 'yvon', with: 'nestor', cond: s => s.cur.entendu && !s.cur.ecoute && where(s, 'yvon') === 'rivage' && where(s, 'nestor') === 'rive_n', steps: () => [
      set('ecoute'), N("Nestor arrive avec un pain et une poule. Il pose le pain. Il prend une très grande respiration."), act('nestor', 'saut'), ["Nestor", "PAPI ! T'AS MANGÉ ?"], act('yvon', '...'), ["Yvon", "Crie pas. J'entends."], act('nestor', '?'), ["Nestor", "...Hein ?"],
      ["Yvon", "« Elle revient quand, maman ? » Tu me l'as demandé un mois de suite. J'ai entendu à chaque fois."], N("Sous le bras de Nestor, la poule ne bouge plus."), ["Yvon", "Je sais pas, Nestor. Je sais pas quand. Je sais pas si. J'avais honte de pas savoir, alors j'ai fait le sourd."],
      act('nestor', '...'), ["Nestor", "Ben... moi non plus, je savais pas."], ["Nestor", "Fallait le dire. On aurait pas su à deux."], act('yvon', 'larme'), plan('bouchon'), N("Le bouchon a plongé. Trente ans qu'Yvon attend ça. Il n'a pas regardé."),
      ["Nestor", "Attends. Quand je parle de toi aux poules, t'entends ?"], ["Yvon", "Oui."], ["Nestor", "...Zut."], act('nestor', 'coeur'), joy('oreille')] },

    { npc: 'anselme', with: 'philemon', cond: s => s.cur.aveu && !s.cur.verite && ['tombe', 'tour'].includes(where(s, 'anselme')) && ['tombe_p', 'tour_p'].includes(where(s, 'philemon')), steps: s => [
      set('verite'), t => { t.cur.midi = t.day + 1; return null; }, ["Anselme", "Philémon ? Tu t'es perdu ? La mairie, c'est de l'autre côté."], act('philemon', 'tremble'), ["Philémon", "Il a été... Je voulais... La voirie..."], N("Il te regarde. Tu ne dis rien. Il respire."), ["Philémon", "Tu ne dormais pas."], ["Anselme", "Pardon ?"],
      act('anselme', '!'), ["Philémon", "La nuit de la brume. Il y avait du pavot dans ton vin. Mon père l'a versé. Et moi, je te l'ai porté. Et après, j'ai coupé la corde. Tu n'as pas dormi, Anselme. On t'a éteint."], plan('corde'),
      N("Le vieux gardien ne bouge pas. On entend, très loin, un chien."), ["Anselme", where(s, 'anselme') === 'tour' ? "Tu as une fenêtre qui donne sur le cimetière. Tu m'as vu y aller." : "Tu m'as vu ici. Tu as une fenêtre qui donne sur le cimetière. Tu m'as vu venir ici."], ["Philémon", "Oui."], act('philemon', 'larme'), ["Anselme", "Combien de fois ?"], ["Philémon", "Toutes."],
      N("Philémon ouvre son manteau. Il en sort une corde grise, enroulée, coupée net."), ["Philémon", "Je l'ai gardée. Dans l'armoire, avec les sceaux. Je ne sais pas pourquoi on garde ces choses-là."], act('anselme', 'larme'), ["Anselme", "Moi, je sais."],
      ["Anselme", "Je ne te pardonne pas. Je veux que tu l'entendes bien, parce que tout le village va te dire que si."], ["Anselme", "Demain, tu le diras à Odile. Toi. Pas moi. Moi, je viendrai avec toi, parce que je sais ce que c'est, de traverser cette place tout seul."],
      s.cur.cloche ? null : ["Anselme", "Donne cette corde. Il y a une cloche, là-haut, et j'ai quarante ans de retard."], s.cur.cloche ? null : geste('sonner'), s.cur.cloche ? null : set('cloche'), sfx('bell'), memory('page')].filter(Boolean) },

    { npc: 'sibylle', with: ['anselme', 'philemon'], cond: s => vigil(s) && !s.cur.reve && where(s, 'sibylle') === 'tour_s' && where(s, 'anselme') === 'tour', steps: s => [
      set('reve'), N("Anselme sonne un coup. Il compte à mi-voix jusqu'au suivant. Sibylle est arrivée les mains vides."), ["Anselme", "Qui est malade ?"], ["Sibylle", "Personne."], N("Il attend. Elle aussi."),
      ...(where(s, 'philemon') === 'tour_p' ? [["Philémon", "Je vais vous laisser."], ["Sibylle", "Reste là. C'est ton père que j'ai reçu."], act('philemon', '!')] : []),
      ["Sibylle", "Le pavot, dans le vin. C'était moi. Le vieux bailli m'avait dit : pour quelqu'un qui souffre trop."], act('anselme', '...'), N("Anselme a la corde dans les mains. Il oublie de tirer."), ["Anselme", "Tu étais une gamine."], ["Sibylle", "J'avais seize ans. Tais-toi, je ne suis pas venue pour ça."],
      ["Sibylle", "On m'a raconté ton rêve."], N("Il se tourne vers toi. Il a rougi, sous son capuchon."), ["Anselme", "C'était entre nous."], ["Sibylle", "Il faisait grand jour ? Et tout le monde était là ?"], ["Anselme", "...Oui."], ["Sibylle", "Et tu t'es réveillé content."],
      act('anselme', 'larme'), ["Anselme", "J'ai sifflé, Sibylle. J'ai ouvert la porte, et je sifflais."], ["Sibylle", "C'est le pavot. Il fait ça à tout le monde. Même à ceux qui ont mal."],
      N("Il ne dit rien pendant longtemps. La minute est passée. Personne n'a sonné."), ["Anselme", "Ce n'était pas moi, alors, qui étais content."], ["Sibylle", "Non."], ["Anselme", "...C'était quand même un beau rêve."], ["Sibylle", "Garde-le."],
      N("Il s'assoit contre le mur, d'un coup."), ["Sibylle", "Tu dors combien ?"], ["Anselme", "Deux heures. Après, ça devient bon, alors je me lève."], ["Sibylle", "Ferme les yeux."], ["Anselme", "Et la cloche ? C'est un coup par minute."],
      set('dort'), N("Elle remonte ses manches. Elle prend la corde. Elle cherche où mettre les mains."), geste('sonner'), sfx('bell'),
      ...(where(s, 'philemon') === 'tour_p' ? [["Philémon", "Trop tôt. Il manquait onze secondes."], N("Il a sorti sa montre."), ["Sibylle", "Eh bien, compte, toi. Moi, je tire."]] : []),
      N("Au neuvième coup, Anselme dort. La bouche ouverte. Il sourit un peu."), ["Sibylle", "Il n'a rien pris."], act('sibylle', 'larme'), N("Elle enlève son châle, elle le pose sur lui. Et elle se dépêche : la minute est presque finie."), memory('reve')] },

    { npc: 'anselme', with: 'basile', cond: s => late(s) && !s.cur.trouve && where(s, 'anselme') === 'tombe' && where(s, 'basile') === 'tombe_b', steps: s => [
      set('trouve'), N("Basile passe la grille sans bruit, la main dans sa poche. Anselme est assis près de la pierre d'Armand. Sa lanterne est par terre."), act('basile', '!'), ["Basile", "Ah ! Bonsoir ! Belle nuit, hein ? Un peigne ?"], ["Anselme", "Il est une heure du matin."], ["Basile", "J'ai des lacets, aussi."],
      N(s.cur.nom ? "Il se tourne vers toi. Il ne dit rien, mais ça dure." : "Il te voit aussi. Il ne dit rien, mais ça dure."), ["Anselme", "C'est vous, les bonbons."], ["Basile", "Quels bonbons ?"], N("Il en a trois dans la main."), ["Anselme", "Vous les avez connus ? Vous deviez être tout petit."],
      ["Basile", "Dites, ce qui est marqué, là. C'est vous qui l'avez fait graver ?"], ["Anselme", "C'est le bailli. « Parti chercher son frère. » Pourquoi ?"], ["Basile", "C'est mal écrit."], ["Anselme", "Comment, mal écrit ?"], ["Basile", "Ils étaient ensemble. Ils se cherchaient pas. C'est moi qu'ils cherchaient."],
      act('anselme', '...'), N("Anselme regarde la première pierre, puis la seconde. Il les relit."), ["Anselme", "Il y avait un petit. Un petit qui ne parlait pas."], ["Basile", "Je me suis rattrapé."], ["Anselme", "Tu étais où ?"],
      ["Basile", "Dans le Tilleul. Dans le creux. On jouait à cache-cache. Je gagnais jamais, j'étais le plus petit, et là, j'avais trouvé le creux."],
      ["Basile", "Ils sont passés devant. Louis a crié : « C'est bon, t'as gagné, sors de là ! » Il faisait toujours le coup. Je sortais, il m'attrapait, et il disait : perdu. Alors j'ai pas bougé. J'avais la main sur la bouche, tellement je rigolais."],
      ["Basile", "Après, c'était Paul. Plus loin. Il disait plus que j'avais gagné, il disait juste mon nom. J'ai pensé : tiens, il a trouvé un autre truc."], ["Basile", "La brume, je l'ai même pas vue. Je me suis endormi."],
      ["Anselme", "Si j'avais sonné, tu serais sorti ?"], ["Basile", "À la cloche ? Ben oui. La cloche, c'était la soupe."], N("Il s'arrête."), ["Basile", "Je dis pas ça pour vous."], ["Anselme", "Tu peux le dire."],
      ["Basile", "Ma mère aussi, elle a cru qu'ils se cherchaient. Je lui ai jamais dit que c'était moi. Voilà. Bon ! Faut que je range ma carriole, moi."], N("Il ne s'en va pas. Anselme ramasse sa lanterne et la lève jusqu'à son visage. Il prend son temps."), ["Anselme", "Trouvé."],
      act('basile', 'larme'), N("Basile ouvre la bouche. Il n'a rien à vendre."), ["Basile", "...Vous avez mis quarante ans."], ["Anselme", "On ne m'avait pas dit qu'il en restait un."],
      N("Basile pose un bonbon sur la pierre de Louis, un sur celle de Paul. Il regarde le troisième. Il le met dans sa bouche."), ["Basile", "C'est infect."], ["Anselme", "Alors pourquoi l'anis ?"], ["Basile", "C'était Louis qui choisissait. Moi, je voulais ceux au miel. Mais j'étais le petit, alors..."],
      N("Il parle jusqu'à quatre heures. Anselme a posé la lanterne entre les deux pierres."), act('anselme', 'coeur'), memory('anis')] },

    { npc: 'ursule', with: 'yvon', cond: s => s.cur.question && !s.cur.lait && where(s, 'ursule') === 'rive_u' && where(s, 'yvon') === 'rivage', steps: s => {
      const open = s.cur.ecoute && (s.cur.late || {}).ecoute !== s.day;
      return [set('lait'), ...(open ? [N("Ursule est venue quand même. Elle est debout derrière Yvon, son pot de lait contre elle. Elle ne dit rien. Ça doit être la première fois.")]
        : [N("Ursule est sur sa caisse, derrière Yvon, le pot de lait entre ses pieds. Elle parle tout bas."), ["Ursule", "...Toi, tu étais ici, à l'attendre. Et moi, je ne t'ai pas cherché."], N("Elle s'arrête là. Elle se lève. Elle prend sa respiration, pour crier bonne nuit.")]),
        ["Yvon", "Pourquoi ?"], act('ursule', '!'), ["Ursule", "...Hein ?"], ["Yvon", "Pourquoi tu m'as pas cherché ?"], N("Elle s'assoit. Elle manque un peu la caisse."),
        ...(open ? [["Ursule", "Je ne devais pas venir. J'avais mal aux pieds."]] : [["Ursule", "Tu entends."], ["Yvon", "Oui."], ["Ursule", "Depuis quand ?"], ["Yvon", "Ben... depuis tout le temps."], act('ursule', 'saut'), ["Ursule", "Deux ans que je m'égosille ! Tous les matins ! « BONJOUR, YVON ! » On m'entend de la mairie !"]]), ["Yvon", "Ursule."],
        N("Elle prend le pot. Elle le repose. Elle le tourne, l'anse de l'autre côté."),
        ["Ursule", "Le soir, elle s'arrêtait sous ma fenêtre, en rentrant ses bêtes. On parlait jusqu'à ce que ma mère crie. Et puis il y a eu toi. Après, elle passait en courant. Elle me faisait signe."], ["Yvon", "Elle me l'a jamais dit."], ["Ursule", "Elle n'avait pas remarqué."],
        ["Ursule", "Alors je me suis dit : une fois. Qu'elle attende, une fois. Une heure ! Qu'elle rentre bien fâchée contre toi, et qu'elle s'arrête."], act('ursule', 'larme'), ["Ursule", "Je l'ai guettée à ma fenêtre, jusqu'à ce que ma mère ferme le volet. J'avais déjà préparé ce que j'allais dire sur toi."],
        N("Yvon a posé sa canne par terre. Il ne regarde pas Ursule. Il regarde du côté du bois."), ["Yvon", "Elle y était, alors. À la lisière."], ["Ursule", "Avec ses souliers du dimanche."], act('yvon', 'larme'), ["Yvon", "Elle avait pas changé d'avis."],
        ["Ursule", "J'ai bien vu que tu croyais ça. Du lavoir, on voit tout. Je me disais : demain, je lui dis."], ["Yvon", "Je t'en veux, Ursule."], ["Ursule", "Oui."], N("Ça dure. Un poisson saute, quelque part. Aucun des deux ne tourne la tête."),
        ["Yvon", "Y a quoi, dans ton pot ?"], ["Ursule", "Du lait. Je lui en porte tous les jours."], ["Yvon", "Donne."], N("Il boit au pot. Il en a plein la moustache. Il lui rend, et elle boit aussi."), ["Yvon", "Elle me faisait payer, tu sais. Même à moi. Deux sous."], ["Ursule", "Et elle recomptait !"], act('yvon', 'coeur'),
        N("Ils rient. Pas longtemps. Yvon reprend sa canne."), ["Yvon", "Reviens demain."], ["Ursule", "Pour quoi dire ?"], ["Yvon", "Je sais pas. Autre chose."], memory('lait')];
    } },

    { npc: 'helene', with: 'firmin', cond: s => guard(s) && !s.cur.veillee && where(s, 'helene') === 'seuil_h' && where(s, 'firmin') === 'seuil_f', steps: s => [
      set('veillee'), N("Firmin arrive sur la pointe des pieds. Il lève la main pour frapper. Il y a quelqu'un devant la porte."), act('firmin', '!'), ["Hélène", "C'est pour quoi ?"],
      ["Firmin", s.cur.aime ? "Rien ! Je vais bien. Je vais tellement bien que je n'arrive pas à fermer l'œil. Je me demandais si ça se soignait. Pardon." : "Le ventre. Enfin, un peu plus haut. Ce n'est pas urgent. Je peux repasser. Pardon."],
      ...(s.cur.parole ? [] : [N("Il la regarde mieux."), ["Firmin", "Vous... Vous n'êtes pas dans le Nord."], ["Hélène", "Non."], ["Firmin", "D'accord. Je n'ai rien vu. J'ai l'habitude, je suis facteur."]]),
      ["Hélène", "Asseyez-vous."], N("Elle se pousse un peu, sur la marche. Elle lui met la couverture sur les genoux. Elle ne lui demande rien."), N("Derrière eux, la porte s'ouvre d'un coup. Sibylle est debout, habillée, coiffée, un bocal dans chaque main."),
      ["Sibylle", "Qui est tombé ?"], ["Hélène", "Personne."], ["Sibylle", "On a frappé."], ["Hélène", "Non."], ["Sibylle", "Justement. J'ai entendu quelqu'un ne pas frapper."], act('firmin', 'tremble'), ["Firmin", "C'est moi. Pardon."],
      ["Hélène", "C'est pour moi, Sibylle. Allez vous recoucher."], N("Sibylle regarde ses deux bocaux. On dirait qu'elle ne sait plus lequel est lequel."), act('sibylle', '?'), ["Sibylle", "Et s'il a de la fièvre ?"], ["Hélène", "Il n'en a pas."], ["Sibylle", "Et si c'est un de ceux qui disent que ça va ?"], ["Hélène", "Je les reconnais. J'en étais."],
      ["Sibylle", "...Vous me réveillez, si..."], ["Hélène", "Non. Et enlevez vos chaussures."], N("La porte se referme. Une chaussure tombe. Longtemps après, l'autre."), N("Et puis un ronflement, énorme. Quelque part, une poule proteste."), ["Firmin", "C'est elle ?"], ["Hélène", "C'est elle."], act('helene', 'coeur'),
      ["Firmin", s.cur.aime ? "Je crois que ça commence à passer. Je peux rester quand même ?" : "Ça va mieux, le ventre."], ["Hélène", "Restez un peu. La marche est à tout le monde."], joy('garde')] },

    { npc: 'odile', with: ['philemon', 'anselme'], cond: s => noon(s) && !s.cur.soupe && where(s, 'odile') === 'place_n' && where(s, 'philemon') === 'place_o' && where(s, 'anselme') === 'place_a', steps: s => [
      set('soupe'), N("Midi. Philémon avait mis son manteau de cérémonie, puis il l'a enlevé. Anselme se tient un pas derrière lui, et porte son chapeau."),
      s.day > s.cur.midi ? ["Philémon", "Hier, nous sommes déjà venus. Je lui ai parlé de la voirie. Vingt minutes. Restez, je vous en prie."] : null,
      ["Odile", "Belle journée, Anselme."], ["Anselme", "Pas encore, Odile. Écoute-le d'abord."], act('philemon', 'tremble'), ["Philémon", "Madame. Il a été... La nuit où votre mari... Il convient de..."], N("Il s'arrête. Il regarde ses souliers. Il recommence, beaucoup plus bas."),
      ["Philémon", "J'ai coupé la corde de la cloche. Armand était dehors. Il marchait vers elle, et elle s'est tue."], act('odile', '!'),
      N("Les yeux d'Odile vont de la tour au bois, et du bois au moulin. Elle refait un trajet qu'elle connaît par cœur. Cette fois, elle en trouve le bout."), plan('trajet'),
      ["Odile", "Tu avais quel âge ?"], ["Philémon", "Dix-sept ans."], ["Odile", "Il y a eu un fagot devant ma porte, le lendemain. Et tous les matins, jusqu'au printemps. Je n'ai jamais su qui."], act('philemon', 'larme'), ["Philémon", "Je ne savais pas quoi porter d'autre."], plan('fagots'),
      s.cur.chante ? ["Odile", "Il a vécu, tu sais. Loin d'ici. Il a oublié mon nom, et il a gardé ma chanson. Tu lui as pris le chemin du retour, Philémon. Tu ne lui as pas tout pris."] : ["Odile", "Quarante ans que je mets son bol. Je croyais que je l'attendais, lui. J'attendais que quelqu'un vienne me dire."],
      ["Odile", "Je ne sais pas encore ce que je pense de toi. Il me faudra du temps. J'ai l'habitude, du temps."], N("Elle lisse son châle. Elle les regarde, tous les deux : un vieux garçon sans manteau, un vieux garçon avec deux chapeaux."), ["Odile", "Vous étiez des enfants. Et la soupe refroidit."],
      act('anselme', 'larme'), ["Anselme", "Belle j..."], N("Il s'arrête. Quarante ans qu'il se cache derrière cette phrase."), act('odile', 'coeur'), ["Odile", "Dis-le, va. Aujourd'hui, c'est vrai."], joy('soupe')].filter(Boolean) },

    { npc: 'colombe', with: 'firmin', cond: s => s.cur.mains && !s.cur.aime && where(s, 'colombe') === 'lavoir' && where(s, 'firmin') === 'lavoir_f', steps: () => [
      set('aime'), ["Firmin", "Mademoiselle Colombe. Une lettre. Encore. Sans nom. Je suis dés..."], N("Elle ne prend pas la lettre. Elle prend la main."), ["Colombe", "Bleu de Prusse."], act('firmin', 'saut'), ["Firmin", "Ce sont les timb..."], ["Colombe", "Le même bleu. « Une façon de casser le fil avec les dents. » Vous étiez là. Vous attendiez que je signe le reçu."],
      N("Une goutte tombe du drap. Ursule, au bout du lavoir, a cessé de respirer pour mieux entendre."), act('firmin', 'tremble'), ["Colombe", "Cinquante-neuf lettres, Firmin."], plan('lettres'), ["Firmin", "Soixante. Il y en a une que je n'ai jamais osé apporter."], ["Colombe", "Elle dit quoi ?"], ["Firmin", "Elle est signée."],
      act('colombe', 'coeur'), act('firmin', 'coeur'), act('ursule', 'saut'), ["Ursule", "ENFIN ! Quatorze mois que je me retiens !"], joy('lettres')] },
  ];

  // Choses à ramasser dans le village : le jeu les affiche quand `cond` est vraie.
  const HENS = ["Duchesse te toise. Elle accepte d'être portée, mais elle tient à ce que tu saches que c'est provisoire.", "Brioche ne s'est pas enfuie. Brioche s'est assise, et elle attendait qu'on vienne.", "Colonel te passe en revue. Tu es jugé apte au service."];
  const SPOTS = [
    ...[0, 1, 2].map(i => ({ id: 'poule' + i, kind: 'poule', label: "Attraper", cond: s => s.cur.poules && !s.cur['poule' + i], steps: () => [set('poule' + i), give('poule'), N(HENS[i])] })),
    ...[0, 1, 2].map(i => ({ id: 'herbe' + i, kind: 'herbe', label: "Cueillir", cond: s => s.cur.herbes && !s.cur['herbe' + i] && !knows(s, 'sibylle', 'mot'), steps: () => [geste('cueillir'), set('herbe' + i), give('herbe'), N(["La sauge blanche luit entre tes doigts, comme un reste de lune.", "Un deuxième brin. Il sent la pluie et le savon.", "Tu coupes sans tirer la racine. Il repoussera."][i])] })),
  ];

  SPOTS.push(...LETTERS.map((text, i) => ({ id: 'lettre' + i, kind: 'lettre', label: "Glisser", cond: s => !!s.cur.courrier && !s.cur['lettre' + i] && s.cur.envol !== i + 1, steps: () => [set('lettre' + i), s => { if (!--s.cur.items.courrier) delete s.cur.items.courrier; return { toast: `Lettres : ${POSTED(s)} sur 5`, sfx: 'page' }; }, N(text)] }))); // `envol` : celle que le vent a prise

  // Trois quêtes presque muettes : le geste est dans gestes.js. `tame` : c'est déjà fait, on peut recommencer pour le plaisir.
  const LIT = s => [0, 1, 2, 3, 4].filter(i => s.cur['lampe' + i]).length, snuffed = (s, i) => !!s.loop && !s.end && s.day === 2 && s.min >= 12 * 60 && !s.cur['lampe' + i];
  const found = id => s => { s.keep.hints[id] = 1; return null; }, tamed = id => s => !!s.keep.joy[id], from = (h, to) => s => !!s.loop && !s.end && s.min >= h * 60 && s.min < to * 60;
  SPOTS.push(
    ...[0, 1, 2, 3, 4].map(i => ({ id: 'lampe' + i, kind: 'lampe', label: "Rallumer", tame: tamed('lampe'), cond: s => snuffed(s, i) && s.min >= 18 * 60, steps: () => [set('lampe' + i), found('lampe'), s => LIT(s) === 5 ? joy('lampe')(s) : s.keep.joy.lampe ? null : { toast: `Réverbères : ${LIT(s)} sur 5` }, s => ({ lueur: i, rang: LIT(s) })] })),
    { id: 'grenouille', kind: 'grenouille', label: "Écouter", tame: tamed('grenouille'), cond: from(19.5, 30), steps: () => [found('grenouille'), () => ({ jeu: 'choeur', suite: [joy('grenouille')] })] },
    { id: 'ricochet', kind: 'ricochet', label: "Lancer", tame: tamed('ricochet'), cond: from(7, 17), steps: () => [found('ricochet'), () => ({ jeu: 'ricochet', suite: [joy('ricochet')] })] });

  // Le chat fait sa tournée. `tame` : déjà rencontré, il n'est plus une chose à trouver, juste un chat.
  SPOTS.push(...CAT_NAP.map((_, i) => ({ id: 'chat' + i, kind: 'chat', label: "Caresser", tame: s => !!s.keep.chat, cond: s => (s.loop > 0 || s.end) && catAt(s) === i, steps: () => [pet(i)] })));

  // ---------------------------------------------------------------- Pistes : ce qu'il y a à faire, et quand
  const INN = s => [1, 2, 3].filter(d => d < 3 || s.cur.sauvee).flatMap(d => [[d, 6, 12], [d, 14, d === 2 && !s.cur.sauvee ? 20 : 23]]); // Rosalie à l'auberge
  const LEADS = [
    { id: 'ursule', who: 'ursule', text: "Au lavoir, à l'est, Ursule voit tout et raconte le reste.", when: DAYS(7, 20, [1, 2, 3]), cond: s => !s.keep.notes.ursule },
    // Le pain et le fer
    { id: 'pain', mem: 'fer', who: 'maelle', text: "La boulangère brûle une miche par fournée. Passe la voir le matin, au sud de la place.", when: DAYS(6, 13), cond: s => !s.keep.mem.fer && !knows(s, 'bastien', 'pain') && !s.cur.items.pain && !s.cur.doux },
    { id: 'offrir', mem: 'fer', who: 'bastien', text: "Une miche brûlée plairait peut-être au forgeron, au nord-est.", when: DAYS(6, 19), cond: s => s.cur.items.pain && !s.cur.doux && !s.cur.lu },
    { id: 'ponton', entry: 1, mem: 'fer', who: 'maelle', text: "Le soir, Maëlle s'isole au bout du ponton, au lac. Elle a l'air d'avoir quelque chose à dire.", when: DAYS(17, 20), cond: s => !s.keep.mem.fer && !s.cur.items.lettre && !s.cur.lu },
    { id: 'lire', mem: 'fer', who: 'bastien', text: "La lettre de Maëlle attend Bastien, à la forge, tant qu'il fait jour.", when: s => [[1, 6, 19], [2, 6, 19], [3, 6, 8.5]], cond: s => s.cur.items.lettre && !s.cur.lu },
    { id: 'adieu', mem: 'fer', who: 'maelle', text: "Le 3e jour, avant 9 h, Bastien aura besoin de quelqu'un à la porte nord.", when: [[3, 6, 9]], cond: s => s.cur.lu && !s.cur.adieu && !s.keep.mem.fer },
    // La berceuse
    { id: 'tibere', entry: 1, mem: 'chant', who: 'tibere', text: "Un musicien s'est installé sur la place, à l'ouest du Tilleul. Il cherche quelque chose.", when: [[1, 10, 24], [2, 8, 24], [3, 8, 14]], cond: s => !s.keep.mem.chant && !knows(s, 'tibere', 'chanson') },
    { id: 'odile', entry: s => !knows(s, 'tibere', 'chanson'), mem: 'chant', who: 'odile', text: "À 20 h, au banc du lac, Odile fredonne. Va écouter jusqu'au bout.", when: DAYS(19.5, 24, [1, 2, 3]), cond: s => !s.keep.mem.chant && !knows(s, 'odile', 'berceuse') },
    { id: 'mie', mem: 'chant', who: 'maelle', text: "Bastien ne donnera pas de fil d'acier le ventre vide. Le pain de Maëlle, le matin, ferait l'affaire.", when: DAYS(6, 13), cond: s => !s.keep.mem.chant && knows(s, 'tibere', 'corde') && !s.cur.doux && !s.cur.lu && !s.cur.items.pain && !s.cur.corde_ok && !s.cur.items.corde },
    { id: 'fil', mem: 'chant', who: 'bastien', text: "Bastien a une dette envers toi : demande-lui une corde d'acier pour le luth.", when: DAYS(6, 19), cond: s => !s.keep.mem.chant && (s.cur.doux || s.cur.lu) && knows(s, 'tibere', 'corde') && !s.cur.items.corde && !s.cur.corde_ok },
    { id: 'corde', mem: 'chant', who: 'tibere', text: "Tibère attend sa corde d'acier, sur la place ou à l'auberge.", when: [[1, 10, 24], [2, 8, 24], [3, 8, 14]], cond: s => s.cur.items.corde && !s.cur.corde_ok },
    { id: 'fin', mem: 'chant', who: 'tibere', text: "Tu connais la fin de la berceuse. Tibère, non.", when: [[1, 10, 24], [2, 8, 24], [3, 8, 14]], cond: s => s.cur.corde_ok && knows(s, 'odile', 'berceuse') && !s.cur.accord },
    { id: 'quai', mem: 'chant', who: 'odile', text: "Ce soir, à 20 h, Tibère jouera pour Odile au banc du lac. Sois là.", when: DAYS(20, 24, [1, 2, 3]), cond: s => s.cur.accord && !s.cur.chante && !s.keep.mem.chant },
    // La cloche et la page
    { id: 'tombe', entry: s => !has(s, 'sifflet') && !knows(s, 'lison', 'son'), mem: 'cloche', who: 'anselme', text: "La nuit, dès 21 h, Anselme veille une tombe au cimetière, à l'ouest de la tour.", when: DAYS(20.5, 24, [1, 2, 3]), cond: s => !knows(s, 'anselme', 'faute') },
    { id: 'sifflet', mem: 'cloche', who: 'anselme', text: "Montre le sifflet du meunier à Anselme, la nuit, au cimetière.", when: DAYS(20.5, 24, [1, 2, 3]), cond: s => has(s, 'sifflet') && !s.keep.mem.cloche && !s.cur.cloche },
    { id: 'temoin', mem: 'page', who: 'ursule', text: "Anselme jure qu'il dormait. Ursule était à sa fenêtre, cette nuit-là.", when: DAYS(7, 20, [1, 2, 3]), cond: s => knows(s, 'anselme', 'faute') && !knows(s, 'ursule', 'corde') && !s.keep.items.page },
    { id: 'registre', mem: 'page', who: 'colombe', text: "Colombe a recousu le registre du bailli. Elle ne jette jamais rien.", when: DAYS(8, 20, [1, 2, 3]), cond: s => knows(s, 'ursule', 'corde') && !s.keep.items.page },
    { id: 'aveu', mem: 'page', who: 'philemon', text: "La page arrachée accuse Philémon. Il est devant la mairie, près de la tour.", when: DAYS(8, 20.5, [1, 2, 3]), cond: s => s.keep.items.page && !s.cur.aveu && !s.keep.mem.page },
    { id: 'verite', mem: 'page', who: 'anselme', text: "À 21 h, Philémon ira parler à Anselme. Il a demandé un témoin.", when: DAYS(20.5, 24, [1, 2, 3]), cond: s => s.cur.aveu && !s.cur.verite && !(s.keep.mem.page && s.keep.joy.soupe) },
    { id: 'voirie', joy: 'soupe', who: 'philemon', text: "Philémon a promis de tout dire à Odile, le lendemain midi. Fais-le avouer le 1er ou le 2e jour, et accompagne-le.", when: DAYS(8, 20.5), cond: s => s.keep.mem.page && !s.keep.joy.soupe && !s.cur.aveu && !s.cur.midi },
    { id: 'midi', joy: 'soupe', who: 'philemon', text: "À midi, sous le Tilleul, Philémon parlera à Odile. Sans témoin, il lui parlera de la voirie.", when: s => [[2, 12, 14], [3, 12, 14]].filter(([d]) => d >= s.cur.midi), cond: s => s.cur.midi && s.cur.midi <= 3 && !s.cur.soupe && !s.keep.joy.soupe },
    // Onze lucioles
    { id: 'lison', entry: 1, mem: 'lucioles', who: 'lison', text: "Lison cherche quelque chose au bord du lac, l'après-midi du 1er jour.", when: [[1, 12, 18]], cond: s => !knows(s, 'lison', 'lucioles') && !s.keep.mem.lucioles },
    { id: 'bocal', mem: 'lucioles', who: 'lison', text: "Lison veut des lucioles pour sa mère. Le 2e jour, dès midi, elle rôde à la lisière du bois, près de l'auberge.", when: [[2, 12, 24]], cond: s => knows(s, 'lison', 'lucioles') && !knows(s, 'lison', 'fugue') && !s.keep.mem.lucioles },
    { id: 'bois', mem: 'lucioles', who: 'lison', text: "Le 2e soir, Lison se perd au bois. Va la chercher : à la cloche, elle saura marcher.", when: [[2, 19.2, 30]], cond: s => knows(s, 'lison', 'fugue') && !s.keep.mem.lucioles && !s.cur.suit && !s.cur.sauvee && (s.cur.cloche || !knows(s, 'lison', 'son')) },
    { id: 'sonner', mem: 'lucioles', who: 'anselme', text: "Pour sortir Lison de la brume, il faut que la cloche sonne. Montre le sifflet à Anselme, la nuit du 1er ou du 2e jour.", when: DAYS(20.5, 24), cond: s => knows(s, 'lison', 'son') && has(s, 'sifflet') && !s.cur.cloche && !s.keep.mem.lucioles && !!s.keep.mem.cloche },
    { id: 'mere', mem: 'lucioles', who: 'rosalie', text: "Lison te tient la main. Rosalie la cherche sur la grand-place.", when: [[2, 6, 30]], cond: s => s.cur.suit },
    // La maison de Gaspard
    { id: 'gaspard', entry: 1, mem: 'maison', who: 'gaspard', text: "Au nord-est, un homme répare seul une maison brûlée. Il parle fort.", when: DAYS(6, 17, [1, 2, 3]), cond: s => !s.keep.mem.maison && !knows(s, 'gaspard', 'soeur') },
    { id: 'soeur', mem: 'maison', who: 'ursule', text: "Hélène serait « chez sa sœur ». Ursule doit la connaître, cette sœur.", when: DAYS(7, 20, [1, 2, 3]), cond: s => !s.keep.mem.maison && knows(s, 'gaspard', 'soeur') && !knows(s, 'ursule', 'soeur') && !knows(s, 'sibylle', 'mot') },
    { id: 'herbes', mem: 'maison', who: 'sibylle', text: "Sibylle, à l'est, fait la soupe pour trois. Rends-toi utile.", when: DAYS(7, 21, [1, 2, 3]), cond: s => !s.keep.mem.maison && knows(s, 'ursule', 'soeur') && !knows(s, 'sibylle', 'mot') && (!s.cur.herbes || s.cur.items.herbe >= 3) },
    { id: 'sauge', mem: 'maison', spot: 'herbe', text: "Trois brins de sauge blanche brillent dans le bois, pour Sibylle.", when: DAYS(6, 24, [1, 2, 3]), cond: s => s.cur.herbes && !(s.cur.items.herbe >= 3) && !knows(s, 'sibylle', 'mot') },
    { id: 'mathis', mem: 'maison', who: 'mathis', text: "L'après-midi, un enfant taille un bateau dans le potager de Sibylle.", when: DAYS(14, 17), cond: s => !s.keep.mem.maison && knows(s, 'sibylle', 'mot') && !knows(s, 'mathis', 'faute') },
    { id: 'vrai', mem: 'maison', who: 'gaspard', text: "Mathis croit que tout est sa faute. Son père devrait le savoir. Vois-le de jour, quand il n'a pas bu.", when: [[1, 6, 17], [2, 6, 17], [3, 6, 8.5]], cond: s => !s.keep.mem.maison && knows(s, 'mathis', 'faute') && !s.cur.items.cle && !s.cur.parole && !s.cur.trahi },
    { id: 'cle', mem: 'maison', house: 'soins', who: 'helene', text: "Porte la clé à Hélène : chez Sibylle, si tu connais le mot de passe, ou au potager, après 21 h. Le 3e jour, avant 9 h, à la porte nord.", when: s => [[1, 6, 24], [2, 6, 24], [3, 6, 9]], cond: s => s.cur.items.cle && !s.cur.parole },
    { id: 'barriere', mem: 'maison', who: 'mathis', text: "Gaspard attend derrière la barrière du potager. Mathis ne veut pas y aller sans toi.", when: DAYS(7, 20, [1, 2, 3]), cond: s => s.cur.parole && !s.cur.pardonne && !(s.keep.mem.maison && s.keep.joy.verre && s.keep.joy.bateau) },
    { id: 'rechute', joy: 'verre', who: 'gaspard', text: "Gaspard et Mathis se sont parlé une fois. Refais le chemin de la clé, et reste avec eux, le soir et le lendemain.", when: [[1, 6, 17], [2, 6, 17], [3, 6, 8.5]], cond: s => s.keep.mem.maison && !(s.keep.joy.verre && s.keep.joy.bateau) && !s.cur.parole && !s.cur.items.cle && !s.cur.trahi },
    { id: 'verre', joy: 'verre', who: 'gaspard', text: "Gaspard n'a pas bu de la journée. À 20 h, ses pieds le mènent quand même à l'auberge.", when: DAYS(20, 23, [1, 2, 3]), cond: s => s.cur.pardonne && !s.keep.joy.verre },
    { id: 'bateau', joy: 'bateau', who: 'mathis', text: "À 17 h, au sud du lac, Mathis met son bateau à l'eau. Il lui faut un nom.", when: s => [[2, 17, 19.5], [3, 17, 19.5]].filter(([d]) => d >= s.cur.lac), cond: s => s.cur.lac && s.cur.lac <= 3 && !s.cur.flotte && !s.keep.joy.bateau },
    // Petits bonheurs
    { id: 'poules', entry: 1, joy: 'poules', who: 'nestor', text: "Près du moulin, Nestor a perdu trois poules.", when: DAYS(7, 19, [1, 2, 3]), cond: s => !s.keep.joy.poules && (!s.cur.poules || s.cur.items.poule >= 3) },
    { id: 'attraper', joy: 'poules', spot: 'poule', text: "Les trois poules de Nestor picorent quelque part dans le village.", when: DAYS(6, 24, [1, 2, 3]), cond: s => s.cur.poules && !s.keep.joy.poules && !(s.cur.items.poule >= 3) },
    { id: 'oeuf', joy: 'gateau', who: 'maelle', text: "Maëlle cherche toujours un œuf, le matin. Un gâteau ferait plaisir à quelqu'un.", when: DAYS(6, 13), cond: s => s.cur.items.oeuf && !s.keep.joy.gateau },
    { id: 'encore', joy: 'gateau', who: 'nestor', text: "Les poules de Nestor sont reparties. La dernière fois, il y avait un œuf à la clé, et Maëlle en cherche un.", when: DAYS(7, 19, [1, 2, 3]), cond: s => s.keep.joy.poules && !s.keep.joy.gateau && !s.cur.basse_cour && (!s.cur.poules || s.cur.items.poule >= 3) },
    { id: 'encore2', joy: 'gateau', spot: 'poule', text: "Trois poules, un œuf, un gâteau. Il faut bien commencer par les poules.", when: DAYS(6, 24, [1, 2, 3]), cond: s => s.keep.joy.poules && !s.keep.joy.gateau && s.cur.poules && !s.cur.basse_cour && !(s.cur.items.poule >= 3) },
    { id: 'gateau', joy: 'gateau', who: 'mathis', text: "Le gâteau est pour Mathis. Il est au potager, de 14 h à 17 h.", when: DAYS(14, 17), cond: s => s.cur.items.gateau && !s.keep.joy.gateau && knows(s, 'mathis', 'cache') },
    { id: 'yvon', entry: 1, joy: 'poisson', who: 'yvon', text: "Au sud du lac, Yvon prête sa canne à qui veut.", when: DAYS(6, 21, [1, 2, 3]), cond: s => !s.keep.joy.poisson },
    { id: 'pleure', joy: 'oreille', who: 'nestor', text: "Nestor a retrouvé ses poules, mais il a encore quelque chose à raconter. Repasse le voir, près du moulin.", when: DAYS(7, 19, [1, 2, 3]), cond: s => s.keep.joy.poules && !knows(s, 'nestor', 'pleure') },
    { id: 'sourd', joy: 'oreille', who: 'yvon', text: "Yvon est sourd comme un pot. Sauf la nuit, quand Nestor pleure. Dis-lui donc quelque chose tout bas.", when: DAYS(6, 19, [1, 2, 3]), cond: s => knows(s, 'nestor', 'pleure') && !s.keep.joy.oreille && !s.cur.entendu },
    { id: 'repas', joy: 'oreille', who: 'yvon', text: "Vers 17 h, au sud du lac, Nestor apporte son pain à Yvon. Yvon voudrait que tu sois là.", when: DAYS(17, 19.5, [1, 2, 3]), cond: s => s.cur.entendu && !s.cur.ecoute },
    { id: 'toux', joy: 'rhume', who: 'sibylle', text: "Depuis la pluie, Sibylle a une drôle de voix. Elle dit que ce n'est rien.", when: DAYS(7, 21, [2, 3]), cond: s => knows(s, 'sibylle', 'mot') && !s.keep.joy.rhume && !s.cur.rhume && !s.cur.trahi },
    { id: 'soupe', joy: 'rhume', who: 'odile', text: "Sibylle a pris froid, et personne ne s'occupe d'elle. Odile a toujours un bol de soupe de trop.", when: DAYS(7, 16, [2, 3]), cond: s => s.cur.rhume && !s.cur.items.bol && !s.cur.soigne && !s.cur.trahi },
    { id: 'porter', joy: 'rhume', who: 'sibylle', text: "La soupe est pour Sibylle, à l'est. Le bol est trop plein : marche sans à-coups.", when: DAYS(7, 21, [2, 3]), cond: s => s.cur.items.bol && !s.cur.trahi },
    { id: 'facteur', entry: 1, joy: 'facteur', who: 'firmin', text: "Firmin boite, ce matin, et sa sacoche est pleine. Il cherche quelqu'un qui marche vite.", when: DAYS(7, 12, [1, 2, 3]), cond: s => !s.keep.joy.facteur && !s.cur.courrier },
    { id: 'tournee', joy: 'facteur', spot: 'lettre', what: 'Cinq portes', text: "Des lettres sans adresse : une enclume, un poisson, une feuille, un moulin, une cloche.", when: DAYS(6, 24, [1, 2, 3]), cond: s => s.cur.courrier && POSTED(s) < 5 },
    { id: 'rendre', joy: 'facteur', who: 'firmin', text: "Cinq lettres, et partout la même encre bleue. Firmin voudra savoir.", when: DAYS(7, 21, [1, 2, 3]), cond: s => s.cur.courrier && POSTED(s) === 5 && !s.cur.distribue },
    { id: 'colombe', entry: 1, joy: 'lettres', who: 'colombe', text: "Quelqu'un écrit à Colombe, la couturière. Elle en parle volontiers.", when: DAYS(8, 20, [1, 2, 3]), cond: s => !s.keep.joy.lettres && !knows(s, 'colombe', 'lettres') },
    { id: 'firmin', joy: 'lettres', who: 'firmin', text: "Le facteur a les doigts bleus d'encre. Parle-lui des lettres de Colombe.", when: DAYS(7, 21, [1, 2, 3]), cond: s => !s.keep.joy.lettres && knows(s, 'colombe', 'lettres') && !knows(s, 'firmin', 'auteur') && !(s.cur.courrier && !s.cur.distribue) },
    { id: 'mains', joy: 'lettres', who: 'colombe', text: "Au lavoir, entre 15 h et 18 h, Colombe et Firmin sont au même endroit. Glisse un mot à Colombe.", when: DAYS(15, 18, [1, 2, 3]), cond: s => !s.keep.joy.lettres && knows(s, 'firmin', 'auteur') && !s.cur.aime },
    { id: 'discours', joy: 'discours', who: 'philemon', text: "Le bailli cherche un public pour son discours. Du courage.", when: DAYS(8, 20.5, [1, 2, 3]), cond: s => !s.keep.joy.discours && !!s.keep.notes.philemon && !s.cur.aveu && !s.cur.verite },
    { id: 'rosalie', entry: 1, joy: 'bonnet', who: 'rosalie', text: "Le mari de Rosalie rentrera « au printemps ». À l'auberge, elle en parle en regardant ailleurs.", when: s => [[1, 6, 23], [2, 6, 20]], cond: s => !s.keep.joy.bonnet && !knows(s, 'rosalie', 'pere') },
    { id: 'basile', joy: 'bonnet', who: 'basile', text: "Le colporteur vient du Nord, comme le mari de Rosalie. Il est sur la place.", when: DAYS(8, 20), cond: s => !s.keep.joy.bonnet && knows(s, 'rosalie', 'pere') && !s.cur.items.bonnet },
    { id: 'bonnet', joy: 'bonnet', who: 'rosalie', text: "Le bonnet de Jean revient à Rosalie.", when: s => [[1, 6, 23], [2, 6, 20]], cond: s => s.cur.items.bonnet },
    { id: 'balcon', joy: 'clous', who: 'rosalie', text: "Rosalie lève souvent les yeux vers le balcon de l'auberge. Reparle-lui.", when: INN, cond: s => !s.keep.joy.clous && knows(s, 'rosalie', 'pere') && !knows(s, 'rosalie', 'balcon') && !s.cur.items.bonnet && !s.cur.sauvee },
    { id: 'clous', joy: 'clous', who: 'bastien', text: "Il manque deux clous au balcon de Jean. Bastien en a, à la forge.", when: DAYS(6, 19), cond: s => !s.keep.joy.clous && knows(s, 'rosalie', 'balcon') && !s.cur.items.clous && !s.cur.items.lettre },
    { id: 'poser', joy: 'clous', who: 'rosalie', text: "Les deux clous sont pour le balcon de Rosalie, à l'auberge.", when: INN, cond: s => s.cur.items.clous && !s.keep.joy.clous },
    { id: 'cache', entry: 1, joy: 'cache', who: 'lison', text: "Lison joue à cache-cache sur la place, le matin.", when: DAYS(8, 12), cond: s => !s.keep.joy.cache },
    { id: 'chat', entry: 1, joy: 'chat', spot: 'chat', text: "Un chat gris fait sa tournée : le lavoir le matin, le lac à midi, l'auberge le soir. On dit qu'il n'est à personne.", when: DAYS(6, 24, [1, 2, 3]), cond: s => !s.keep.joy.chat && !s.keep.chat },
    ...[['yvon', [6, 21], "Le chat porte cinq rubans. Le bleu sent le poisson : demande à Yvon à qui il est."], ['ursule', [7, 20], "Le ruban blanc du chat a été lavé, repassé, et relavé. Ursule a sûrement un avis."], ['anselme', [6, 20.5], "Un des rubans du chat est un brin de corde, coupé net. Anselme le connaît peut-être."]].map(([who, [from, to], text], i, list) => (
      { id: 'chat_' + who, joy: 'chat', who, text, when: DAYS(from, to, [1, 2, 3]), cond: s => s.keep.chat && !s.keep.joy.chat && catNames(s).length < WITNESSES && !knows(s, who, 'chat') && list.slice(0, i).every(([id]) => knows(s, id, 'chat')) })),
    { id: 'chat_registre', joy: 'chat', who: 'philemon', text: "Trois noms pour un chat : c'est assez. Philémon peut l'inscrire au registre.", when: DAYS(8, 20.5, [1, 2, 3]), cond: s => s.keep.chat && !s.keep.joy.chat && catNames(s).length >= WITNESSES && !(s.cur.aveu && !s.cur.verite) },
    { id: 'lampe', entry: 1, joy: 'lampe', spot: 'lampe', what: "Réverbères", text: "Le 2e jour, la pluie éteint cinq réverbères autour de la place. Le soir venu, personne ne pense à les rallumer.", when: [[2, 18, 24]], cond: s => !s.keep.joy.lampe },
    { id: 'grenouille', entry: 1, joy: 'grenouille', spot: 'grenouille', what: "Grenouilles", text: "La nuit, sur la rive nord du lac, quatre grenouilles répètent un air qu'elles ont entendu quelque part.", when: DAYS(19.5, 24, [1, 2, 3]), cond: s => !s.keep.joy.grenouille },
    { id: 'ricochet', entry: 1, joy: 'ricochet', spot: 'ricochet', what: "Ricochets", text: "Au bout du ponton, le jour, un tas de pierres plates ne demande qu'à traverser le lac.", when: DAYS(7, 17, [1, 2, 3]), cond: s => !s.keep.joy.ricochet },
    // Le troisième bonbon. `masque` : le carnet ne dit pas encore qui
    { id: 'anis', mem: 'anis', who: 'anselme', text: "Au cimetière, deux pierres portent la même phrase. Anselme, le soir, sait sûrement pourquoi.", when: DAYS(20.5, 24, [1, 2, 3]), cond: s => !s.keep.mem.anis && knows(s, 'anselme', 'tombe') && !knows(s, 'anselme', 'anis') },
    { id: 'anis_nuit', mem: 'anis', who: 'basile', masque: "Quelqu'un", text: "Après minuit, quand Anselme est rentré, quelqu'un vient au cimetière. Les deux premières nuits, tu peux veiller, toi aussi.", when: DAYS(25, 28), cond: s => !s.keep.mem.anis && knows(s, 'anselme', 'anis') && !knows(s, 'basile', 'anis') },
    { id: 'anis_petit', mem: 'anis', who: 'ursule', text: "Louis et Paul Vasseur... Ursule avait quinze ans, et une fenêtre. Elle a dû les connaître.", when: DAYS(7, 20, [1, 2, 3]), cond: s => !s.keep.mem.anis && knows(s, 'basile', 'anis') && !knows(s, 'ursule', 'petit') },
    { id: 'anis_nom', mem: 'anis', who: 'basile', text: "Personne n'a jamais demandé à Basile son nom de famille. De jour, il est sur la place.", when: DAYS(8, 20), cond: s => !s.keep.mem.anis && knows(s, 'ursule', 'petit') && !knows(s, 'basile', 'nom') },
    { id: 'anis_reste', mem: 'anis', who: 'anselme', text: "Anselme rentre à minuit pile, et Basile vient à 1 h. Le soir du 1er ou du 2e jour, demande à Anselme de rester.", when: DAYS(20.5, 24), cond: s => !s.keep.mem.anis && knows(s, 'basile', 'nom') && !late(s) },
    { id: 'anis_deux', mem: 'anis', who: 'basile', text: "Anselme est resté au cimetière. Basile y sera à 1 h du matin. Sois là.", when: s => [[s.cur.reste, 25, 28]], cond: s => !s.keep.mem.anis && late(s) && !s.cur.trouve },
    // Un petit pot de lait
    { id: 'lait_jeanne', mem: 'lait', who: 'ursule', text: "Au cimetière, chaque jour, quelqu'un pose du lait frais sur la pierre de Jeanne, la laitière. Ursule sait tout sur tout le monde. Alors, sur elle ?", when: DAYS(7, 20, [1, 2, 3]), cond: s => !s.keep.mem.lait && (knows(s, 'anselme', 'tombe') || has(s, 'page')) && !knows(s, 'ursule', 'jeanne') },
    { id: 'lait_colombe', mem: 'lait', who: 'colombe', text: "Quatre mots sur Jeanne, puis plus rien : ça ne ressemble pas à Ursule. Colombe vit avec elle. Va la voir à l'atelier, le matin.", when: [1, 2, 3].flatMap(d => [[d, 8, 15], [d, 18, 20]]), cond: s => !s.keep.mem.lait && knows(s, 'ursule', 'jeanne') && !knows(s, 'colombe', 'lait') },
    { id: 'lait_nuit', mem: 'lait', who: 'ursule', text: "Vers 2 h du matin, Ursule sort avec un pot de lait. Du sable dans les chaussures, ça ne s'attrape qu'au bord du lac, au sud.", when: DAYS(26, 30), cond: s => !s.keep.mem.lait && knows(s, 'colombe', 'lait') && !knows(s, 'ursule', 'message') },
    { id: 'lait_yvon', mem: 'lait', who: 'yvon', text: "Ursule ne raconte ça qu'à Yvon. Et lui, qu'est-ce qu'il en pense ? Va le voir au bord du lac, le 1er ou le 2e jour.", when: DAYS(6, 21), cond: s => !s.keep.mem.lait && knows(s, 'ursule', 'message') && !s.cur.question },
    { id: 'lait_deux', mem: 'lait', who: 'ursule', text: "Cette nuit, vers 2 h, au sud du lac, Yvon a une question à poser à Ursule. Il préfère ne pas être seul.", when: DAYS(26, 30), cond: s => !s.keep.mem.lait && s.cur.question && !s.cur.lait },
    // Un beau rêve
    { id: 'reve_pavot', mem: 'reve', who: 'sibylle', text: "« Au sonneur, vin de pavot. » Au village, une seule personne s'y connaît assez en plantes. Parles-en à Sibylle le 1er jour, avant qu'il pleuve.", when: CLINIC, cond: s => PAVOT(s) && calm({ ...s, day: 1 }) && has(s, 'page') && knows(s, 'sibylle', 'mot') && !knows(s, 'sibylle', 'pavot') },
    { id: 'reve_fleurs', mem: 'reve', who: 'mathis', text: "Pas de pavot chez Sibylle, et elle n'aime pas la question. Mathis passe ses journées dans son potager. Il a l'œil.", when: s => s.cur.pardonne ? DAYS(7, 17, [1, 2, 3]) : DAYS(14, 17), cond: s => PAVOT(s) && knows(s, 'sibylle', 'pavot') && !knows(s, 'mathis', 'fleurs') && !(s.cur.parole && !s.cur.pardonne) },
    { id: 'reve_six', mem: 'reve', who: 'sibylle', text: "Des fleurs violettes, arrachées avant qu'elles s'ouvrent. Sibylle sait très bien ce que c'est.", when: CLINIC, cond: s => PAVOT(s) && calm({ ...s, day: 1 }) && knows(s, 'mathis', 'fleurs') && !knows(s, 'sibylle', 'six') },
    { id: 'reve_anselme', mem: 'reve', who: 'anselme', text: "Anselme dit à Sibylle qu'il dort mal. Il ne lui dit pas pourquoi. Le soir, il parle un peu plus.", when: DAYS(20.5, 24, [1, 2, 3]), cond: s => PAVOT(s) && knows(s, 'sibylle', 'six') && !knows(s, 'anselme', 'reve') },
    { id: 'reve_dire', mem: 'reve', who: 'sibylle', text: "Anselme a honte d'un rêve. Sibylle doit savoir quelque chose sur ces rêves-là.", when: CLINIC, cond: s => PAVOT(s) && calm({ ...s, day: 1 }) && knows(s, 'anselme', 'reve') && !s.cur.flacon },
    { id: 'reve_bailli', mem: 'reve', who: 'philemon', text: "Sibylle ira voir Anselme dès que Philémon lui aura parlé. Montre la page à Philémon.", when: DAYS(8, 20.5, [1, 2, 3]), cond: s => PAVOT(s) && s.cur.flacon && !s.cur.aveu && !!s.keep.mem.page },
    { id: 'reve_verite', mem: 'reve', who: 'anselme', text: "À 21 h, Philémon parlera à Anselme. Sibylle attend qu'il ait fini.", when: DAYS(20.5, 24, [1, 2, 3]), cond: s => PAVOT(s) && s.cur.flacon && s.cur.aveu && !s.cur.verite && !!s.keep.mem.page && !!s.keep.joy.soupe },
    { id: 'reve_nuit', mem: 'reve', who: 'sibylle', text: "À 22 h, Sibylle ira à la tour, un soir où Anselme sonne et où Hélène ne garde pas sa porte. Sois là.", when: DAYS(22, 24, [1, 2, 3]), cond: s => PAVOT(s) && s.cur.flacon && s.cur.verite && !s.cur.reve },
    // Une nuit entière
    { id: 'veille', joy: 'garde', who: 'sibylle', text: "Sibylle veille sur tout le village. Demande-lui donc si elle dort.", when: DAYS(7, 21, [1, 2, 3]), cond: s => knows(s, 'sibylle', 'assiettes') && !knows(s, 'sibylle', 'veille') && !s.cur.trahi },
    { id: 'garde', joy: 'garde', house: 'soins', who: 'helene', text: "Sibylle ne dort pas : on pourrait frapper. Hélène ne dort pas non plus. L'une des deux pourrait en profiter. Parle à Hélène le 1er ou le 2e jour, chez Sibylle ou au potager.", when: s => s.cur.parole ? DAYS(7, 20) : DAYS(7, 24), cond: s => knows(s, 'sibylle', 'veille') && !s.keep.joy.garde && !guard(s) && !naps(s) && !s.cur.trahi && !s.cur.items.cle },
    { id: 'marche', joy: 'garde', who: 'helene', text: "Cette nuit, Hélène garde la porte de Sibylle. Vers 1 h, quelqu'un viendra sûrement.", when: s => [[s.cur.garde, 25, 28]], cond: s => guard(s) && !s.cur.veillee },
    // À peu près juste
    { id: 'refrain', joy: 'refrain', who: 'tibere', text: "Tibère voudrait faire une chanson sur le village. Encore faudrait-il que quelqu'un, ici, chante. Parles-en avec lui, sur la place, en journée.", when: [[1, 10, 19], [2, 8, 19]], cond: s => !s.keep.joy.refrain && s.loop && knows(s, 'tibere', 'corde') && !knows(s, 'tibere', 'chantent') && !s.cur.items.corde && (!s.cur.corde_ok || s.cur.accord) },
    { id: 'refrain_un', joy: 'refrain', who: 'bastien', text: "Personne n'avoue qu'il chante. Mais à la forge, le marteau ne tape pas n'importe comment. Va écouter de près.", when: DAYS(6, 19), cond: s => !s.keep.joy.refrain && knows(s, 'tibere', 'chantent') && !knows(s, 'bastien', 'compte') && !s.cur.items.lettre },
    { id: 'refrain_deux', joy: 'refrain', who: 'rosalie', text: "Rosalie a toujours trop de travail pour chanter. Va la voir à l'auberge pendant qu'elle essuie ses verres.", when: [[1, 6, 12], [1, 14, 23], [2, 6, 12], [2, 14, 20]], cond: s => !s.keep.joy.refrain && knows(s, 'tibere', 'chantent') && !knows(s, 'rosalie', 'faux') && !s.cur.items.bonnet && !s.cur.items.clous },
    { id: 'refrain_trois', joy: 'refrain', who: 'lison', text: "Lison dit que c'est un secret. Le 1er jour, l'après-midi, elle joue au bord de l'eau.", when: [[1, 12, 18]], cond: s => !s.keep.joy.refrain && knows(s, 'tibere', 'chantent') && !knows(s, 'lison', 'cailloux') },
    { id: 'refrain_fin', joy: 'refrain', who: 'tibere', text: "Un rythme, un air, des paroles. Le soir, Tibère, Bastien et Rosalie sont tous les trois à l'auberge.", when: [[1, 19, 23], [2, 19, 20]], cond: s => !s.keep.joy.refrain && !s.cur.accord && !s.cur.lu && knows(s, 'bastien', 'compte') && knows(s, 'rosalie', 'faux') && knows(s, 'lison', 'cailloux') },
    // Côté envers
    { id: 'ourlets', joy: 'envers', who: 'colombe', text: "Colombe brode quelque chose en cachette, à l'atelier. Demande-lui quoi.", when: DAYS(8, 15), cond: s => !s.keep.joy.envers && s.loop && knows(s, 'colombe', 'lettres') && !knows(s, 'colombe', 'ourlets') },
    ...[['maelle', [6, 13], "Le tablier de Maëlle a un mot brodé, côté envers. Elle ne l'a jamais vu. Passe à son étal, le matin."], ['philemon', [8, 12], "Dans l'ourlet du manteau de Philémon, il y a un mot pour lui. Le matin, il est debout sur le perron de la mairie."], ['nestor', [7, 17], "Au fond de la poche de Nestor, Colombe a brodé quelque chose. Il est au poulailler."]].map(([who, [from, to], text]) => (
      { id: 'ourlet_' + who, joy: 'envers', who, text, when: DAYS(from, to), cond: s => hem(s, who) })),
    { id: 'ourlet_fin', joy: 'envers', who: 'colombe', text: "Les trois mots ont été lus. Retourne voir Colombe à l'atelier : elle doit être fâchée.", when: [1, 2, 3].flatMap(d => [[d, 8, 15], [d, 18, 20]]), cond: s => !s.keep.joy.envers && HEMS.every(id => (s.cur.ourlets || {})[id]) },
    // Une semaine
    { id: 'semaine_facteur', mem: 'semaine', who: 'firmin', text: "La mère de Nestor est partie par la porte nord. Tout ce qui arrive par cette porte passe dans la sacoche de Firmin. Il y est de 7 h à 9 h.", when: DAYS(7, 9), cond: s => !s.keep.mem.semaine && s.keep.joy.oreille && !knows(s, 'firmin', 'enveloppes') && !(s.cur.courrier && !s.cur.distribue) },
    { id: 'semaine_relais', mem: 'semaine', who: 'basile', text: "Le Relais du Col, une demi-journée de carriole au nord. Basile y dort à chaque voyage. Il est sur la place, les deux premiers jours.", when: DAYS(8, 20), cond: s => !s.keep.mem.semaine && knows(s, 'firmin', 'enveloppes') && !knows(s, 'basile', 'lingere') },
    { id: 'semaine_yvon', mem: 'semaine', who: 'yvon', text: "Vingt-trois enveloppes dans une boîte à hameçons, et un prénom : Agathe. Dis-le tout bas à Yvon, le 1er jour, avant 16 h.", when: [[1, 6, 16]], cond: s => !s.keep.mem.semaine && knows(s, 'basile', 'lingere') && !s.cur.ecrit },
    { id: 'semaine_pli', mem: 'semaine', who: 'firmin', text: "Le mot d'Yvon doit monter au Relais du Col. Confie-le à Firmin, le plus tôt possible.", when: [[1, 6, 16.5]], cond: s => !s.keep.mem.semaine && s.cur.items.mot },
    { id: 'semaine_jeun', mem: 'semaine', who: 'nestor', text: "Quelqu'un nourrit le pigeon de la poste en cachette. Au poulailler, il y a du grain. Vas-y avant 17 h.", when: [[1, 7, 17]], cond: s => !s.keep.mem.semaine && s.cur.pli && !s.cur.jeun },
    { id: 'semaine_envol', mem: 'semaine', who: 'firmin', text: "Le 2e jour, de 7 h à 9 h, Firmin lâche Retour à la porte nord.", when: [[2, 7, 9]], cond: s => !s.keep.mem.semaine && s.cur.jeun && !s.cur.envol_nord },
    { id: 'semaine_nuit', mem: 'semaine', who: 'agathe', what: "Quelqu'un", masque: "Quelqu'un", text: "La 2e nuit, à partir de 1 h du matin, quelqu'un arrivera peut-être à la porte nord. Il vaudrait mieux que quelqu'un l'attende.", when: [[2, 25, 30]], cond: s => !s.keep.mem.semaine && s.cur.envol_nord && !s.cur.venue },
    { id: 'semaine_matin', mem: 'semaine', who: 'nestor', text: "Le 3e jour, de 7 h à 9 h, au poulailler. Après, la carriole s'en va.", when: [[3, 7, 9]], cond: s => !s.keep.mem.semaine && s.cur.venue && !s.cur.semaine },
    // Le Tilleul
    // Quatre heures et demie
    { id: 'guet_pas', joy: 'guet', who: 'maelle', text: "Le pain est chaud dès l'aube : Maëlle doit se lever bien avant tout le monde. Passe devant la boulangerie, vers 3 h du matin.", when: DAYS(27, 28.5), cond: s => !s.keep.joy.guet && s.loop && (knows(s, 'maelle', 'pere') || knows(s, 'lison', 'minuit')) && !knows(s, 'maelle', 'pas') },
    { id: 'guet_qui', joy: 'guet', who: 'bastien', masque: "Quelqu'un", text: "À 4 h et demie, un pas lourd s'arrête devant la boulangerie. Maëlle ne regarde jamais. Toi, tu peux.", when: DAYS(28.5, 30), cond: s => !s.keep.joy.guet && !s.cur.lu && knows(s, 'maelle', 'pas') && !knows(s, 'bastien', 'guet') },
    { id: 'guet_dire', joy: 'guet', who: 'maelle', text: "Maëlle ne veut pas savoir qui passe. Mais il était en chemise, et il faisait froid. Ça, tu peux le lui dire, en journée.", when: DAYS(6, 17), cond: s => !s.keep.joy.guet && !s.cur.lu && s.cur.rebord !== s.day && knows(s, 'maelle', 'pas') && knows(s, 'bastien', 'guet') },
    { id: 'guet_fin', joy: 'guet', who: 'bastien', text: "Cette nuit, il y aura une miche sur le rebord de la boulangerie. Bastien passe à 4 h et demie. Il n'osera pas y toucher tout seul.", when: s => [[s.cur.rebord, 28.5, 30]], cond: s => !s.keep.joy.guet && !s.cur.lu && s.cur.rebord === s.day },
    // Tout le monde est là
    { id: 'ronde', joy: 'ronde', who: 'philemon', masque: "Quelqu'un", text: "La nuit, au village, on entend parfois tourner une poignée. Après minuit, va voir du côté de l'atelier.", when: DAYS(24, 26), cond: s => !s.keep.joy.ronde && s.loop && !s.cur.aveu && (knows(s, 'philemon', 'registre') || knows(s, 'lison', 'minuit')) && !knows(s, 'philemon', 'ronde') },
    { id: 'ronde_ursule', joy: 'ronde', who: 'ursule', text: "Philémon marche en dormant, et derrière un volet, quelqu'un l'écoutait. Il n'y a qu'une personne, au village, qui écoute derrière les volets.", when: DAYS(7, 20), cond: s => !s.keep.joy.ronde && !s.cur.aveu && !s.cur.fenetre && knows(s, 'philemon', 'ronde') },
    { id: 'ronde_firmin', joy: 'ronde', who: 'firmin', text: "Ursule répondra à Philémon, à condition de ne pas être seule. Demande à Firmin, avant ce soir.", when: DAYS(7, 21), cond: s => !s.keep.joy.ronde && !s.cur.aveu && s.cur.fenetre && !s.cur.present },
    { id: 'ronde_fin', joy: 'ronde', who: 'philemon', text: "Cette nuit, on va répondre à Philémon. Il passe devant l'atelier entre minuit et 2 h.", when: DAYS(24, 26), cond: s => !s.keep.joy.ronde && !s.cur.aveu && s.cur.fenetre && s.cur.present },
    // Du monde, la nuit
    { id: 'minuit', joy: 'minuit', who: 'lison', text: "Le 1er soir, Lison n'a pas l'air pressée d'aller au lit. Après minuit, jette un œil devant l'auberge.", when: [[1, 24, 25.5]], cond: s => !s.keep.joy.minuit && s.loop && knows(s, 'lison', 'lucioles') && !knows(s, 'lison', 'minuit') },
    { id: 'minuit_dire', joy: 'minuit', who: 'lison', text: "Tu as croisé au moins trois personnes éveillées, la nuit. Va raconter ça à Lison, en journée. Sans dire qui.", when: [[1, 8, 18], [2, 8, 17]], cond: s => !s.keep.joy.minuit && !s.cur.dessin && !(s.cur.cache && !s.cur.trouvee) && knows(s, 'lison', 'minuit') && spied(s).length > 2 },
    { id: 'minuit_fin', joy: 'minuit', who: 'rosalie', text: "Lison a glissé un dessin dans les torchons de sa mère. Rosalie est à l'auberge.", when: [[1, 6, 12], [1, 14, 23], [2, 6, 12], [2, 14, 20]], cond: s => !s.keep.joy.minuit && s.cur.dessin },
    { id: 'tilleul', tree: 1, text: "Assez de bourgeons luisent. Le Tilleul t'attend au soir du 3e jour, dès 18 h.", when: [[3, 18, 24]], cond: s => memCount(s) >= Story.ENOUGH },
  ];

  const ADVISER = { id: 'conseil', who: 'ursule', text: "Plus rien à suivre ? Ursule, au lavoir, a toujours une idée.", when: DAYS(7, 20, [1, 2, 3]), cond: () => true };

  const budLines = (n, all) => n === all ? [N("Au loin, le Tilleul frémit. Ses dix bourgeons luisent."), N("Il t'attend au soir du troisième jour, à partir de 18 h.")]
    : n === Story.ENOUGH ? [N("Au loin, le Tilleul frémit. Quatre bourgeons luisent : c'est assez pour repousser la brume. Il t'attend au soir du troisième jour."), N("Mais six histoires manquent encore. Rien ne presse. Tu as tout le temps du monde, trois jours à la fois.")]
    : [N("Quelque part sur le Tilleul, un bourgeon s'est mis à luire.")];

  // Sous les images de l'arrivée, avant le premier pas.
  const PROLOGUE = ["On raconte qu'au nord, un village danse sous un tilleul.", "On raconte aussi qu'un soir, la musique s'est arrêtée.", "Personne n'a su dire pourquoi.", "Et personne, là-bas, n'a osé le demander."];
  const ARRIVAL = [N("Le soir tombe quand tu arrives au village, par la route du nord."), N("On t'avait parlé d'une fête, sous un tilleul. Tu ne sais plus qui. Les lampes sont allumées. Personne ne danse."), N("Flèches ou ZQSD : marcher. E : parler aux gens, écouter l'arbre.")];
  const AWAKENING = [
    N("Tu te réveilles au pied du tilleul. Le grelot est dans ta main. L'herbe est sèche. Il n'y a pas de brume."), N("Au loin, une enclume. Un rire d'enfant. Personne n'a rien oublié, puisque rien n'est encore arrivé."),
    ["Le Tilleul", "Trois jours. C'est peu. C'est tout ce que j'ai."], ["Le Tilleul", "Dix histoires, ici, pèsent plus lourd que les autres. Rends-moi quatre d'entre elles, et je tiendrai."], ["Le Tilleul", "Si le temps te manque, le grelot te ramènera à ce matin. Eux auront oublié. Toi, non."],
    N("C : carnet, avec tes pistes et la carte. G : grelot, pour faire passer le temps. M : couper le son."), N("Une bulle au-dessus de quelqu'un ? C'est le bon moment. Un bourgeon : une grande histoire. Une fleur : un petit bonheur."),
  ];

  function tree(s) {
    if (!s.loop) return has(s, 'grelot') ? [["Le Tilleul", "Va. Regarde-les encore un peu. À minuit, ne lâche pas le grelot."]] : [
      ["Le Tilleul", "Tu m'entends. C'est déjà beaucoup. Eux n'entendent plus rien, ils sont trop occupés à se taire."], ["Le Tilleul", "À minuit, la brume prendra ce village. Elle prend tout ce qu'on n'a pas osé se dire. Pour ce soir, c'est trop tard."],
      ["Le Tilleul", "Alors reprends ce grelot, et ne le lâche plus. Il se souvient du premier matin."], giveForever('grelot'), N("Regarde-les bien, avant minuit. Personne d'autre ne s'en souviendra."), N("G : faire tinter le grelot, pour laisser passer le temps.")];
    if (s.end) return [N("Le Tilleul est en fleurs. Toutes les histoires du village y bourdonnent."), { ask: [["Rester encore un peu.", []], ["Reprendre la route.", [() => ({ credits: 'route' })]], ["Rendre le grelot, et rester.", [N("Tu poses le grelot entre deux racines. Il ne tinte pas. Il n'a plus personne à ramener."), () => ({ credits: 'rester' })]]] }];
    const n = memCount(s), j = joyCount(s), all = Object.keys(MEMORIES).length, flowers = j ? [N(`Entre ses racines, ${j === 1 ? "une petite fleur a poussé" : j + " petites fleurs ont poussé"}, là où tu as rendu quelqu'un un peu plus léger.`)] : [];
    if (n < Story.ENOUGH) return [N(n === 0 ? "Le Tilleul est immense et gris. Dix bourgeons fermés, sur les plus basses branches." : `Sur les plus basses branches, ${n} bourgeon${n > 1 ? "s luisent" : " luit"}. Il en faudrait quatre pour tenir tête à la brume.`), ...flowers, ["Le Tilleul", "Le village oublie. Moi, je garde. Apporte-moi ce qu'ils n'osent pas se dire."]];
    if (s.day < 3 || s.min < 18 * 60) return [["Le Tilleul", `${n === all ? "Mes dix bourgeons sont prêts" : n + " bourgeons, c'est assez"}. Reviens au soir du troisième jour, dès 18 h, quand la brume sera là.`], ...flowers];
    const said = [["fer", "un moule trop petit"], ["chant", "un bol de trop"], ["cloche", "une corde neuve"], ["lucioles", "onze lucioles"], ["maison", "un bateau taillé d'une seule main"], ["page", "une page qu'on n'a pas brûlée"], ["anis", "un bonbon à l'anis"], ["lait", "un pot de lait pour deux"], ["semaine", "un seau de grain renversé"], ["reve", "un rêve qu'on peut garder"]].filter(([k]) => s.keep.mem[k]).map(x => x[1]);
    return [["Le Tilleul", `Tu m'as apporté ${said.slice(0, -1).join(", ")} et ${said[said.length - 1]}.`], ["Le Tilleul", n === all ? "La brume prend ce qui n'a pas été dit. Ce soir, elle n'aura presque rien à prendre. Presque." : "La brume prend ce qui n'a pas été dit. Il en reste un peu, dans ce village. Mais assez de fenêtres sont allumées."],
      { ask: [["Faire sonner le grelot sous l'arbre.", [sfx('memory'), () => ({ finale: true })]], ["Attendre encore.", []]] }];
  }

  // Ce que chacun devient si la brume arrive : autant d'indices.
  const graves = s => s.cur.trouve || knows(s, 'anselme', 'anis'); // on n'en parle qu'à qui sait
  const shore = s => s.cur.lait || knows(s, 'yvon', 'pourquoi');
  const kept = s => s.cur.semaine || knows(s, 'nestor', 'siffle');
  const dreamt = s => s.cur.reve || knows(s, 'anselme', 'reve');
  function fates(s) {
    const c = s.cur, f = [];
    f.push(c.adieu ? "À la forge, un four à pain est allumé." : c.lu ? (c.tard ? "Bastien a su, quelques heures trop tard." : "Bastien est allé à la porte nord. Il n'a pas osé avancer.") : "Maëlle marche vers le nord. Elle s'est retournée une fois.");
    f.push(c.soupe ? "Au moulin, on a sorti tous les bols." : c.chante ? "Au moulin, les deux bols ont servi." : c.accord ? "Au bord du lac, un musicien et une vieille dame regardent la même eau. Aucun des deux n'a osé commencer." : "Tibère a repris la route. Odile a chanté pour l'eau.");
    f.push(c.verite ? c.reve ? "Philémon a tout dit. Il tremble encore. La cloche sonne." : "Philémon a tout dit. Il tremble encore. Anselme sonne." : c.cloche ? "La cloche sonne encore, quand la brume l'atteint." : "Anselme regarde la cloche. Il ne tire pas la corde.");
    f.push(c.sauvee ? "À l'auberge, onze lucioles veillent à la fenêtre." : "Dans le bois, une petite voix compte jusqu'à onze.");
    f.push(c.verre ? "À l'auberge, un verre plein est resté plein." : c.flotte ? "Sur le lac, un petit bateau penche. Il ne coule pas." : c.pardonne ? "Sur une barrière, il y a un petit bateau." : c.parole ? "Derrière une barrière, un homme attend. Personne n'est venu." : c.trahi ? "Deux lits faits au carré. Une porte qui bat." : "Gaspard a fini de repeindre la chambre. Elle est vide.");
    if (graves(s)) f.push(c.trouve ? "Au cimetière, une lanterne est posée entre deux pierres." : "Au cimetière, il y a deux bonbons sur deux pierres. Le troisième est resté dans une poche.");
    if (shore(s)) f.push(c.lait ? "Au bord du lac, il y a deux caisses." : `Au bord du lac, ${c.ecoute ? 'un pêcheur' : 'un sourd'} attend la fin d'une histoire.`);
    if (kept(s)) f.push(c.semaine ? "Derrière le moulin, un seau est renversé. Personne n'est pressé de le ramasser." : "Au poulailler, un enfant siffle trois notes. Personne ne répond.");
    if (dreamt(s)) f.push(c.reve ? "Au pied de la tour, il y a un châle plié en quatre." : "Au village, un vieil homme s'endort. Il se lève aussitôt.");
    return f;
  }

  // Où se passe chacune de ces phrases, dans le même ordre, et si quelque chose y a été réparé : la dernière nuit se montre lieu par lieu.
  const fatePlaces = s => { const c = s.cur; return [[c.adieu ? 'forge' : 'porte', c.adieu], [c.soupe || c.chante ? 'moulin' : 'quai', c.soupe || c.chante], ['tour', c.verite || c.cloche], [c.sauvee ? 'auberge' : 'clairiere', c.sauvee], [c.verre ? 'auberge' : c.flotte ? 'rive_m' : c.pardonne || c.parole ? 'barriere' : c.trahi ? 'soins' : 'chantier', c.pardonne && !c.verre], ...(graves(s) ? [['tombe', c.trouve]] : []), ...(shore(s) ? [['rivage', c.lait]] : []), ...(kept(s) ? [['poulailler', c.semaine]] : []), ...(dreamt(s) ? [['tour', c.reve]] : [])]; };

  // La dernière nuit. La brume prend ce qu'on n'a pas dit, et il reste une chose : dans tout le jeu, personne ne t'a demandé ton nom.
  // L'enfant de la page arrachée et de la cinquième pierre, c'est toi. Ne jamais écrire ce nom, ni dire « il » ou « elle ».
  const VIGIL = s => [
    sfx('grelot'), N("Tout est blanc. Dans ta main, le grelot tinte. Personne ne l'a secoué."), N("Tu ne sais plus d'où tu viens, ni qui t'a parlé de cette fête. Tu voudrais appeler. Appeler qui ?"), plan('volet'),
    ["Ursule", "Ce grelot. J'avais quinze ans, j'étais à ma fenêtre. Je l'ai entendu tourner dans la brume, longtemps, et puis je ne l'ai plus entendu. Ma mère avait fermé le volet."], ["Ursule", "Pas cette fois. ANSELME ! LA CLOCHE !"], plan('cinq'),
    s.keep.mem.maison ? N("Mathis porte une lampe. Allumée. Gaspard marche trois pas derrière.") : N("Il y a même ceux qui ne se parlent pas. Ils sont venus quand même, chacun de son côté."),
    ["Ursule", "Un enfant de la route, venu le matin pour la fête. On lui a cousu un grelot au col, comme aux nôtres. Et personne n'a pensé à lui demander son nom."],
    ["Odile", "Moi, cette nuit-là, je criais « Armand ». J'avais quelqu'un à appeler. Pour toi, on est restés à la lisière, la bouche ouverte. On ne savait pas quoi crier."],
    s.keep.mem.page ? ["Philémon", "C'est moi qui ai gravé « pardon », sur la cinquième pierre. Il n'y avait pas de nom au-dessus. C'était comme ne s'excuser auprès de personne."] : null,
    ["Le Tilleul", "Pour eux, quarante ans. Pour toi, une nuit. J'ai gardé ce que j'ai pu : un grelot, et trois jours."],
    act('lison', '?'), ["Lison", "Ben alors... Comment tu t'appelles ?"], N("Personne, ici, ne te l'avait jamais demandé."), N("La brume s'est arrêtée. On dirait qu'elle aussi, elle attend."),
    { ask: [["Leur dire ton nom.", [N("Tu le leur dis."), plan('nom'), plan('ronde')]]] }, () => ({ matin: 1 }),
  ].filter(Boolean);

  // Le matin d'après. Ce qui n'a pas été réparé reste ouvert, mais plus personne n'oublie.
  const either = (key, yes, no) => s => (s.keep.mem[key] || s.keep.joy[key] ? yes : no);
  const FINALE = {
    maelle: either('fer', ["Quand je me suis réveillée, je me souvenais de tout. De la porte nord, de lui, de ses moules ridicules.", "La carriole est repartie sans moi. Il y en aura une autre. Je lui apprends l'alphabet : il est arrivé à F, comme farine."], ["Je suis revenue sur mes pas. La brume s'est levée, et j'ai vu de la lumière à la forge.", "Je n'ai pas encore frappé. Mais je suis revenue."]),
    bastien: s => [...either('fer', ["Elle m'apprend à lire. On a commencé par ses mots. Onze ans, dans l'ordre.", "J'en suis au troisième. Il parle d'un gâteau raté. C'est la plus belle chose que j'aie jamais lue. C'est la troisième."], ["Il y a de nouveau de la fumée, à la boulangerie.", "J'ai une boîte pleine de lettres. Tu sais lire, toi ?"])(s), ...(s.keep.mem.fer && s.keep.joy.guet ? ["Je me lève toujours pour la fumée. Sauf que maintenant, j'entre. Elle me fait porter les sacs."] : [])],
    tibere: either('chant', ["Odile a posé deux bols, ce matin. Elle m'a regardé, et elle n'en a rangé aucun.", "Je vais rester un peu. J'ai une chanson entière, maintenant. Il faut bien que je lui trouve une suite."], ["Je devais partir. Et puis, cette nuit, quelqu'un chantait, au bord du lac. Une fin que je ne connaissais pas.", "Je crois que je vais attendre ce soir."]),
    odile: either('chant', ["Tu as vu mes ailes ? Elles tournent ! Quarante ans qu'elles boudaient.", "Armand avait raison. Elles tournent mieux en musique.", "Viens à midi. Tu auras un bol ébréché : les beaux, c'est pour les invités."], ["Mes ailes tournent, ce matin. Je ne sais pas pourquoi. Je suis restée là, à les regarder, avec mon bol."]),
    anselme: s => [...(s.keep.mem.page ? ["On est allés voir Odile, tous les deux. Philémon a parlé. Moi, je tenais son chapeau.", "Elle a écouté. Et puis elle a dit : « Vous étiez des enfants, et la soupe refroidit. » On a mangé. Personne n'a rien trouvé à ajouter."] : s.keep.mem.cloche ? ["Je lui ai tout dit. Elle m'a répondu : « Tu avais vingt ans, Anselme. Viens manger. »", "J'y suis allé. Tu l'entends, ma cloche ?"] : ["J'ai sonné, cette nuit. Quand Ursule a crié, mes mains ont su avant moi."]), "Cinq coups, un pour chacun. Ce soir, je n'en sonnerai que quatre."],
    lison: either('lucioles', ["Regarde, l'arbre ! Il a des lucioles en plein jour !", "Tu restes ? Dis, tu restes ? Je connais une cachette où tu me trouveras jamais. Enfin si, mais faudra chercher longtemps."], ["Je me suis perdue, et puis y a eu une grande lumière, et j'ai marché vers l'arbre. J'ai toujours mon bocal !", "Faut que je le donne à maman. Et je crois qu'elle a un truc à me dire."]),
    rosalie: either('lucioles', ["On met deux assiettes, maintenant. Et des fleurs à la troisième place.", "Merci pour ce soir-là, au bois."], ["Elle est rentrée. Elle sentait la mousse et la nuit. Je l'ai serrée si fort qu'elle a râlé.", "Il faut que je lui parle de son père. Aujourd'hui. Avant de trouver une bonne raison d'attendre."]),
    gaspard: either('maison', ["Ça fait quatre jours. Le petit a vérifié. Il m'a fait souffler dans sa main, il dit que c'est la méthode.", "Il y a une planche de la barrière qui est cassée. J'ai demandé à Hélène si elle voulait que je la répare. Elle a dit : « Non. Laisse-la comme ça. » J'ai laissé."], ["La chambre est prête. Bleue. J'ai enlevé les volets, on voit bien la fenêtre, maintenant.", "J'ai rien bu depuis hier. Je sais pas à qui le dire, alors je te le dis à toi."]),
    helene: either('maison', ["J'ai la clé. J'ai dormi chez moi. Mathis a choisi son lit, et il l'a mis près de la porte. On verra.", "Les gens me demandent si je lui ai pardonné. Je réponds que je fais de la confiture."], ["La carriole n'a pas trouvé la route, avec cette brume. On est revenus. Je ne me cache plus. Je n'ai plus la patience.", "S'il veut parler, il sait où est la barrière."]),
    mathis: s => s.keep.boat ? [`« ${s.keep.boat} » a passé la nuit sur le lac ! Avec la brume et tout ! Il a même pas coulé un petit peu !`, "Papa l'a dit ce matin. Que c'était pas ma faute. C'est la quatrième fois. J'attends la dixième, pour être sûr."] : either('maison', ["Il flotte ! T'as vu ? Il penche un peu, mais il flotte !", "Papa l'a dit ce matin. Que c'était pas ma faute. C'est la quatrième fois. J'attends la dixième, pour être sûr."], ["J'ai fini le bateau. Avec une seule main. Tu crois que papa voudra le voir ?"])(s),
    sibylle: s => ["Trois personnes ont frappé à ma porte, ce matin. Pour dire bonjour. Pas une seule n'était malade. C'est très désorganisant.", s.keep.joy.rhume ? "La quatrième apportait de la soupe. Ça devient une habitude. Il va falloir que j'apprenne à dire merci." : "Je leur ai demandé comment ça allait. Et puis j'ai attendu la réponse. C'est la deuxième partie que j'oubliais toujours.", s.keep.joy.garde ? "Hélène veut garder ma porte, le mardi. Et le mercredi aussi. Je ne sais pas quoi faire de mes mercredis." : null, s.keep.mem.reve ? "Anselme voulait savoir si c'était normal, de dormir autant. Je lui ai dit de revenir s'il se réveillait." : null].filter(Boolean),
    philemon: s => [...either('page', ["Bonsoir. Et merci. ...Bonjour, pardon. C'est le discours. Je l'ai raccourci.", "J'ai recollé la page. Tout le monde peut la lire. Quelques-uns ne me saluent plus. C'est leur droit. Je les salue quand même.", "« Un enfant, nom inconnu. » J'ai rayé « inconnu », et j'ai écrit le vôtre. Il m'a fallu une seconde. Quarante ans, et une seconde."], ["Il a été... Enfin. J'ai mal dormi. Il y a une page, voyez-vous, qui manque au registre. Je crois que je vais la réécrire de mémoire. J'ai une excellente mémoire, malheureusement.", "Je commencerai par votre nom. Épelez-le-moi, je vous prie. Lentement. Rien ne presse."])(s), ...(s.keep.joy.ronde ? ["Ursule m'a tout raconté, pour les poignées. J'ai refait le tour, cette nuit. Réveillé, cette fois. Il n'en manque plus que quatre."] : [])],
    colombe: either('lettres', ["Il écrit toujours. Je lui ai dit : Firmin, vous êtes assis en face de moi ! Il a dit : justement."], ["J'ai reçu une lettre, ce matin. Elle est signée ! Attends, j'ai peur, lis-la, toi. Non, ne la lis pas. Donne."]),
    firmin: s => [...either('lettres', ["J'ai donné ma sacoche à porter à Colombe, une minute. Elle a dit que c'était lourd. Personne ne l'avait jamais remarqué."], ["J'ai signé. Cette nuit, avec la brume, j'ai pensé : tant qu'à disparaître. Et puis on n'a pas disparu. Et la lettre est partie. Qu'est-ce que j'ai fait ?"])(s), ...(s.keep.joy.facteur ? ["Ce matin, il y avait cinq enveloppes sous ma porte. Avec des dessins. Sur celle de Bastien, il y a une botte. C'est moi, je crois. C'est très ressemblant."] : [])],
    yvon: s => s.keep.joy.oreille ? [s.keep.mem.semaine ? "Le bailli a écrit dans son livre : « Nestor, chez Yvon. Agathe, chez Nestor. » Il a dit : « Il n'existe pas de case pour cela. » Il en a dessiné deux." : "Le bailli a écrit dans son livre : « Nestor, chez Yvon. » Il a dit : « Il n'existe pas de case pour cela. » Il en a dessiné une.", "Et toi, comment tu t'appelles, déjà ? J'ai très bien entendu, cette nuit. C'est pour le plaisir que tu répètes."] : [...(s.keep.joy.chat ? ["Poisson a mangé dans cinq assiettes, ce matin. Tout le monde l'a vu. Personne n'a rien dit. Pour une fois, c'était de la politesse."] : []), ...(s.keep.mem.lait ? ["Fini ? Mais non, c'est pas fini. Il est toujours là-dessous. Regarde les bulles.", "Et toi, comment tu t'appelles, déjà ? ...Oui, j'ai entendu. C'est joli. On dirait un nom de poisson."] : ["Hein ? Fini ? Mais non, c'est pas fini. Il est toujours là-dessous. Regarde les bulles.", "Et toi, comment tu t'appelles, déjà ? ...Hein ? C'est joli. On dirait un nom de poisson."])],
    ursule: s => ["Cette nuit, je n'étais pas à ma fenêtre. J'étais dehors, avec tout le monde. On voit moins bien, mais on a plus chaud.", "Quarante ans que je me tais avec talent. Je prends ma retraite. Ce matin, j'ai décroché le volet.", s.keep.mem.lait ? "Après, je descends voir Yvon. Je n'ai rien à lui dire. Ça nous prendra bien l'après-midi." : null].filter(Boolean),
    basile: s => [...(s.keep.mem.anis ? ["Louis va râler. Il aimait pas le miel."] : []), ...either('bonnet', ["Je repars. Mais j'ai jeté l'élixir. À la place, je porte des lettres. Firmin me fait un prix.", "Tu sais, le bonnet, il est sur le crochet. Je l'ai vu en passant. Il est bien, là."], ["Mon élixir a marché ! Je suis le premier surpris. J'ai aussi un bonnet à rendre, dans ce village. Il faut que j'arrête de passer devant la porte."])(s)],
    nestor: s => [...either('poules', ["Colonel a dirigé l'évacuation. Zéro perte.", "Papi dit que t'es quelqu'un de bien. Il l'a dit au poisson, mais j'ai entendu."], ["Mes poules sont rentrées toutes seules ! Elles ont suivi la lumière. Je t'avais dit qu'elles étaient pas bêtes."])(s), s.keep.mem.semaine ? "Maman, elle reste une semaine. Et après, une semaine. J'ai compté sur les poules : ça fait beaucoup." : s.keep.joy.oreille ? "On a écrit à maman, avec Papi. Trois pages. Il y a surtout des poules." : null, "Y a un poussin, ce matin. Je lui ai donné ton nom. Il se perd tout le temps, mais il revient."].filter(Boolean),
    agathe: s => [...(s.cur.semaine ? [] : ["J'ai marché toute la nuit. Je ne sais pas qui m'a prévenue. J'avais trois notes dans la tête."]), "J'ai défait mon baluchon, ce matin. Il n'y avait presque rien dedans. Ça m'a pris une heure.", "Il a sifflé, en se réveillant. Tout bas. Pour voir."],
  };

  Story.define({ absent, ARCS, rain, snuffed, gravely, GOSSIP, CHATTER, lives, NAMES, ROLES, ITEMS, MEMORIES, VISIONS, JOYS, NOTES, PLACE_NAMES, SCHEDULE, up, TALK, PASSING, AGAIN, EVENTS, SPOTS, LEADS, ADVISER, PROLOGUE, ARRIVAL, AWAKENING, VIGIL, FINALE, budLines, tree, fates, fatePlaces });
  if (typeof module !== 'undefined') module.exports = Story;
})(this);
