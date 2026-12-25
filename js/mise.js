// Mise en scène : quel visage et quel geste sur quelle réplique. Aucun texte nouveau ici, seulement le début d'une réplique de tales.js.
// Pour une réplique : 'humeur' ou 'humeur/geste'. Pour une narration : qui réagit, et comment ; `vers` : le premier s'approche du second.
// Humeurs : voir portraits.js. Gestes : voir POSE dans people.js. Le début le plus long l'emporte.
(function (root) {
  'use strict';
  const Story = root.Story || require('./story.js');
  const MISE = {
    maelle: {
      "Il a accroché les onze moules": 'tendre', "Je partirai quand même, tu sais": 'tendre/clos', "Tu es tôt.": 'doute', "La carriole de Basile part à 9 h. Là-bas": 'triste', "Tu as encore ma lettre ?": 'triste', "J'ai cru entendre son pas": 'triste', "La femme, là, sous le châle": 'doute/bouche',
      "Tu la lui as donnée.": 'peur', "Non, ne me dis rien.": 'triste', "Personne ne vient jamais": 'triste', "Après-demain matin, je m'en vais": 'triste/clos', "Mon père, c'est Bastien.": 'doute', "Quand maman est morte": 'triste', "Après, je lui ai écrit.": 'peine/mains',
      "C'est fait. Elle est dans mon tablier": 'tendre', "Donne-la-lui, toi.": 'triste', "C'est ce qu'il dirait.": 'triste', "C'est bien ça qui m'ennuie.": 'doute', "J'ai vendu toute la fournée.": 'doute/parle', "Ça sent la brume, non ?": 'peur', "Un œuf de Nestor !": 'joie',
      "Mathis ? Le petit de Gaspard ?": 'surprise', "D'accord. Je n'ai rien demandé.": 'tendre/bouche', "Bonjour ! Tu as de l'écorce": 'rire', "Je connais quelqu'un qui les aimait": 'triste', "Garde-la au chaud": 'tendre',
      "Papa ? Si tu es venu": 'colere', "Tu aurais pu me le dire.": 'peine', "Tu aurais pu demander": 'colere/montre', "Celui-là est minuscule.": 'tendre/mains',
      "Quand je me suis réveillée": 'tendre', "La carriole est repartie sans moi.": 'rire', "Je n'ai pas encore frappé.": 'peur',
    },
    bastien: {
      "Elle dit que mes moules": 'tendre', "Elle a raison. Je les ai faits": 'tendre/mains', "Elle est là ? Dis-moi": 'peur', "Une lettre ? Range ça.": 'colere/montre', "...Viens à la forge, demain.": 'triste', "Il y a onze ans, à cette table": 'triste', "Le balcon de Jean.": 'triste', "Il m'en avait commandé vingt.": 'triste/mains',
      "Elle est partie ce matin.": 'triste', "Une journée. Onze ans": 'peine', "J'y étais. À vingt pas": 'triste', "Le troisième jour, porte nord": 'peur/mains', "Une lettre. Pour moi.": 'surprise/mains', "Hm. Oui. Bon.": 'doute/mains', "...Ferme la porte.": 'triste/montre',
      "C'est sa mère qui lisait.": 'peine/mains', "Quand on l'a enterrée": 'peine/mains', "Regarde sous l'établi.": 'triste/montre', "Un par anniversaire.": 'triste/mains', "Le troisième jour... Mais": 'surprise', "DEHORS !": 'colere/montre', "Il n'y a pas de fumée": 'peur', "Où est-elle ?": 'peur',
      "Trop cuit. Regarde-moi": 'doute/mains', "...C'est la fumée.": 'peine', "Pas le temps. Le fer refroidit.": 'colere', "Si c'est la boulangère": 'colere/doute',
      "Je sais pas lire.": 'triste/mains', "Tes mots. Je sais pas lire": 'peine/mains', "Oui.": 'triste/clos', "Moi aussi, je t'ai écrit.": 'peine/montre', "C'était le premier.": 'tendre',
      "Elle m'apprend à lire.": 'joie', "J'en suis au troisième.": 'tendre/mains', "Il y a de nouveau de la fumée": 'surprise/montre',
    },
    tibere: { "J'avais promis de rentrer": 'peine/mains', "Il a mis mon couvert": 'peine/clos',
      "J'ai cherché un village": 'tendre', "C'est ici ? Elle viendra ?": 'peur', "J'ai joué devant des princes.": 'peur/mains', "Elle a rempli le bol d'Armand": 'tendre', "Tu viendras ? Je préférerais": 'peur/clos', "C'est ça. C'est ÇA.": 'surprise', "Une corde d'acier !": 'joie',
      "Et là, elle s'arrête.": 'triste', "Il ne savait pas la suite.": 'triste', "Moi, j'ai un luth sans corde": 'rire', "Salut, toi.": 'joie', "Je cherche d'où vient": 'tendre', "Il est mort cet hiver. Depuis": 'triste', "Je reprends la route": 'triste',
      "Un vieil homme. Il est sorti": 'tendre', "J'avais quatre ans": 'triste', "Il est mort cet hiver. Il avait": 'triste/mains', "Je vais rester un peu.": 'joie',
    },
    odile: { "Sibylle ? Malade ?": 'surprise', "Tous les hivers, elle m'apporte": 'triste/mains', "Il a toujours très bien su": 'tendre', "Tu es rentré, petit.": 'tendre',
      "Moi, cette nuit-là, je criais": 'peine/mains', "Viens à midi.": 'tendre',
      "Quarante ans que je chante": 'tendre', "Tu entends ? Quelqu'un accorde": 'peur', "Oh. Tu écoutais.": 'surprise', "Je la chante en entier": 'tendre', "Il a repris deux fois": 'tendre', "Je ne sais pas si je lui pardonne.": 'doute', "On s'est mariés sous cet arbre.": 'tendre', "Il n'a plus refleuri": 'triste', "Ses feuilles tombent.": 'peur',
      "Deux bols, ce matin.": 'joie', "Il tient sa cuillère": 'tendre', "J'allais mettre les bols.": 'triste', "C'était il y a quarante ans.": 'doute', "Le bol, ce n'est pas pour": 'clos',
      "Qui vous a appris ça ?": 'surprise/bouche', "Un agneau.": 'surprise/bouche', "Ce n'était pas au hasard.": 'peine/clos', "Il l'a retrouvé, cet agneau.": 'tendre', "Vous avez mangé ?": 'tendre', "Et toi. Prends ce sifflet.": 'tendre/montre',
      "Belle journée, Anselme.": 'tendre', "Tu avais quel âge ?": 'triste', "Il y a eu un fagot": 'doute', "Il a vécu, tu sais.": 'tendre', "Quarante ans que je mets": 'triste', "Je ne sais pas encore": 'doute', "Vous étiez des enfants.": 'tendre/montre', "Dis-le, va.": 'tendre',
      "Tu as vu mes ailes ?": 'joie', "Armand avait raison.": 'tendre',
    },
    anselme: { "Quatre, je peux te dire": 'triste/clos', "Cinq coups, un pour chacun.": 'tendre',
      "Je lui ai encore parlé du temps": 'tendre', "Quarante ans. J'ai demandé": 'triste/clos', "Je ne sais pas quoi faire de toute": 'triste/mains', "Je sonnerai toutes les nuits": 'tendre', "Elle est juste.": 'joie', "Il n'y a personne là-dessous.": 'triste', "J'avais vingt ans. Je n'étais": 'triste', "Un coup par minute. Je les compte": 'clos', "Odile, je la salue": 'triste',
      "Il l'avait au cou, ce soir-là.": 'surprise/mains', "Il a vécu.": 'surprise/bouche', "Il a vécu, il a élevé": 'peine/clos', "Et Odile ? Odile savait": 'peine', "J'ai une corde de secours": 'tendre', "Va dormir.": 'triste', "Odile est là-bas ?": 'triste', "La cloche ? Elle est vieille.": 'doute/clos', "On n'a pas besoin de cloche": 'triste', "Cette brume, au nord.": 'peur', "Ce que tu portes au cou": 'surprise/montre',
      "Philémon ? Tu t'es perdu ?": 'doute/clos', "Pardon ?": 'surprise', "Tu m'as vu ici.": 'colere', "Combien de fois ?": 'colere', "Moi, je sais.": 'peine/clos', "Je ne te pardonne pas.": 'colere', "Demain, tu le diras": 'triste', "Donne cette corde.": 'tendre/montre', "Pas encore, Odile.": 'triste', "Belle j...": 'peine/bouche',
      "Elle a écouté.": 'tendre', "J'y suis allé. Tu l'entends": 'joie', "J'ai sonné, cette nuit.": 'surprise/mains',
    },
    lison: { "Ben alors...": 'doute',
      "T'es là pour me chercher ?": 'peine', "J'en ai attrapé onze !": 'joie', "Sauf que la brume a bougé.": 'peur', "Papa disait qu'avant": 'triste', "T'entends ? C'est par là !": 'joie/montre', "Maman a mis les lucioles": 'tendre', "Je le savais déjà, pour papa.": 'triste', "T'as triché !": 'colere/montre', "D'habitude, les grands, ils disent": 'doute', "Le meilleur, à cache-cache": 'tendre',
      "Chut ! Je repère.": 'doute/bouche', "Ce soir, après la soupe": 'doute/cache', "Y a pas de lucioles": 'doute', "J'ai mangé toute ma soupe.": 'joie', "Euh... pour rien.": 'peur/cache', "Maman met trois assiettes.": 'triste', "Je dis rien. Les grands": 'triste/clos', "On joue à cache-cache ?": 'joie', "Pff. Les grands": 'colere', "Encore ? Non, une seule": 'rire',
      "Maman, regarde, j'en ai onze !": 'joie/montre', "Je sais. Il reviendra pas.": 'triste', "J'étais derrière la porte": 'triste', "Ben... Tu rangeais": 'triste/mains', "Regarde, l'arbre !": 'joie/montre', "Je me suis perdue": 'surprise',
    },
    rosalie: {
      "C'est de travers. La petite": 'rire', "C'est faux. Il tapait": 'tendre', "Il s'en veut encore, Bastien ?": 'tendre', "Voilà. Plus rien ne l'attend": 'peine/clos', "C'est Jean qui l'a posé.": 'triste/montre', "Personne n'y monte.": 'doute', "Elle mange comme quatre.": 'rire', "On a laissé l'assiette.": 'tendre', "On a parlé toute la nuit.": 'tendre', "Je croyais que je la protégeais.": 'triste',
      "Lison ! LISON !": 'peur', "Au bois ? Avec cette brume": 'peur', "Elle a pris ses bottes.": 'peur', "Et cette cloche... Écoute.": 'surprise', "Si au moins on pouvait": 'peur', "Lison...": 'peine', "Je ne lui avais même pas dit": 'peine', "Jean disait qu'elle a ses": 'triste', "Son père ? Sur les chantiers": 'triste/clos', "Gaspard ? Il paie toujours.": 'doute', "Lison ? Elle a peur de la cave !": 'rire', "Bienvenue à l'auberge.": 'joie',
      "Je ne pleure pas à cause du noir": 'triste/assis', "Tu savais ? Tout l'hiver ?": 'surprise/assis', "Ce soir, on laisse l'assiette.": 'tendre/assis', "On met deux assiettes": 'tendre', "Elle est rentrée. Elle sentait": 'peine',
    },
    gaspard: {
      "Ça fait un jour. Un jour, c'est": 'doute/mains', "Mais avant, ça faisait zéro.": 'tendre', "Ça fait deux jours.": 'triste', "Trois jours. Je recommence": 'tendre', "Il est là ? Je reste": 'peur', "J'ai rien bu. J'ai les mains": 'peur/mains', "Je voulais juste parler.": 'peine/assis', "Ils sont passés par-derrière": 'peine/assis',
      "Regarde-moi ça. Il est beau": 'doute', "Je l'ai commandé avant": 'triste', "Ils sont polis.": 'triste/clos', "Tu me dis pas de pas": 'doute', "Mais ce soir, je sais.": 'tendre', "J'y pense. J'y pensais": 'triste', "...Bien joué.": 'doute', "Tu vois. Faut que ça": 'triste',
      "Ah, champion ! Assieds-toi": 'rire', "Tu sais ce qu'on dit de moi ?": 'joie/montre', "Bon. J'ai crié, ce soir-là.": 'doute', "Mais je n'ai jamais levé": 'colere', "Pas sur elle.": 'triste/clos', "Voilà. C'est fini. La chambre": 'tendre', "Elle va voir la fumée": 'peur/parle', "Salut, champion ! Tiens-moi": 'joie', "Hélène a eu peur, alors": 'doute', "Toi qui te promènes partout": 'triste',
      "Il l'avait allumée pour m'attendre.": 'peine/assis', "Alors j'ai balayé la table.": 'triste/montre', "La lampe est tombée sur sa main.": 'peine/bouche', "J'ai éteint le feu": 'triste/mains', "Ils sont chez Sibylle. Je le sais": 'triste', "Je n'y vais pas.": 'peur', "Lui dire quoi ? Pardon ?": 'colere', "...Non. Pas pardon.": 'triste', "Donne ça à Hélène.": 'triste/montre', "Non. Tu n'as pas écouté.": 'colere', "C'est ce que je fais toujours": 'triste', "Chez Sibylle ? À deux cents pas": 'colere/montre', "Tu fais une drôle de tête": 'rire',
      "Salut, matelot.": 'tendre/mains', "C'est moi qui ai mis le feu.": 'triste/mains', "Oui. Pour que je voie": 'tendre', "Et moi, je l'ai fait tomber.": 'peine/mains', "T'es pas obligé.": 'tendre', "Non.": 'triste/clos', "Ça fait un jour.": 'tendre/clos', "Ça fait quatre jours.": 'tendre',
    },
    helene: {
      "Il est là-bas, derrière la barrière.": 'doute', "Ne dites pas mon nom": 'peur/bouche', "La carriole part à 9 h. Mathis": 'triste', "Vous êtes la personne qui a promis": 'tendre', "Vous connaissez le mot.": 'peur', "Vous voulez que je vous dise": 'triste', "Et le matin, il réparait": 'colere/clos', "Mathis a allumé une lampe": 'triste/clos', "Le matin du troisième jour, on prend": 'peur',
      "Tu as bu ?": 'doute', "Ça fait un jour.": 'tendre/clos', "Les gens me demandent": 'rire',
    },
    mathis: {
      "C'est pour moi ? Avec du sucre": 'surprise/mains', "C'est aujourd'hui, en vrai.": 'tendre', "J'ai dix ans le deuxième jour.": 'surprise', "Il penche. Mais": 'joie', "Il a dit qu'il le redirait": 'tendre', "Je lui ai montré le bateau.": 'joie', "On s'en va. Maman a dit": 'triste', "Il est derrière la barrière.": 'peur', "T'as rien dit ?": 'doute', "Tu m'as pas vu !": 'peur/cache', "Tu le diras pas ?": 'peur', "C'est moi qui ai mis le feu à la maison.": 'triste', "Si j'avais pas allumé": 'triste/clos',
      "C'est moi qui ai allumé la lampe.": 'surprise/mains', "...Je sais pas si je te crois.": 'doute', "Et s'il coule ?": 'peur', "Il lui faut un nom.": 'doute', "Comme ça, s'il y a de la brume": 'tendre', "C'est une poule.": 'doute', "Alors, « Droit Devant »": 'tendre', "Il est venu regarder.": 'tendre',
      "Il flotte ! T'as vu ?": 'joie', "Papa l'a dit ce matin.": 'tendre', "J'ai fini le bateau.": 'doute/mains',
    },
    sibylle: { "Ne reste pas là, tu vas": 'triste/bouche', "Trois semaines que je raconte": 'doute', "...On ne m'a jamais apporté": 'surprise/mains', "L'an dernier, j'ai recousu": 'triste/mains', "Je savais très bien qui": 'peine/clos', "Voilà. Je ne l'avais dit": 'tendre', "Trop de sel.": 'joie', "Je t'avais fait confiance.": 'colere', "On ne guérit pas une brûlure.": 'clos', "...Répète ?": 'surprise/bouche', "Trois brins, coupés propre": 'tendre', "Donne ta main.": 'doute/montre', "Hm. Et personne ne te l'avait": 'triste/clos', "Bien. J'ai chez moi un enfant": 'triste/clos', "Si tu répètes ça à Gaspard": 'colere/montre', "Je n'ai pas le temps pour les visites.": 'doute/clos', "Tu veux te rendre utile ?": 'doute/montre', "Trois personnes ont frappé": 'surprise' },
    philemon: { "C'est moi qui ai gravé": 'peine/clos', "« Un enfant, nom inconnu. »": 'tendre',
      "Elle m'a donné le bol ébréché.": 'tendre', "J'ai dû sortir un moment.": 'tendre/clos', "Restez près de moi": 'peur', "J'y suis allé, à midi.": 'triste', "J'ai coupé la corde. Voilà.": 'triste', "Je n'ai pas froid.": 'peur', "Cette page a été... retirée.": 'peur', "La corde a été coupée.": 'doute', "Mon père. Mon père m'a tendu": 'triste/mains', "...J'ai coupé la corde. Moi.": 'peine', "Le lendemain, il s'est accusé": 'triste/mains', "Et puis c'était trop tard.": 'triste', "...À ma place.": 'surprise/bouche', "J'irai. Ce soir": 'peur/clos', "Merci. Vraiment. C'est": 'triste',
      "« Chers administrés.": 'clos/montre', "« Bonsoir. Merci. » Hm.": 'tendre', "N'est-ce pas ! Il y a aussi": 'joie', "La brume ? Quelle brume ?": 'peur/parle', "Bienvenue, bienvenue.": 'joie',
      "Il a été... Je voulais...": 'peur', "Tu ne dormais pas.": 'triste', "La nuit de la brume. Il y avait": 'peine/mains', "Oui.": 'triste/clos', "Toutes.": 'peine', "Je l'ai gardée. Dans le coffre": 'triste/montre', "Hier, nous sommes déjà venus.": 'peur', "Madame. Il a été...": 'peur', "J'ai coupé la corde de la cloche.": 'peine/clos', "Dix-sept ans.": 'triste/clos', "Je ne savais pas quoi porter": 'peine', "J'ai recollé la page.": 'tendre',
    },
    colombe: {
      "Bien sûr, c'est moi qui l'ai recousu": 'rire', "Je l'ai gardée comme patron": 'tendre', "« On dira qu'il dormait »...": 'surprise/bouche', "Va voir Philémon.": 'peur', "Cinquante-neuf lettres, et il": 'joie', "J'avais imaginé un capitaine.": 'tendre', "Ses mains ? Pourquoi, ses": 'surprise', "Oh, bonjour ! Tourne-toi.": 'joie', "On m'écrit, tu sais.": 'tendre', "Firmin me les apporte.": 'doute',
      "Bleu de Prusse.": 'tendre/montre', "Le même bleu.": 'tendre/montre', "Cinquante-neuf lettres, Firmin.": 'peine/serre', "Elle dit quoi ?": 'tendre/serre', "Il écrit toujours.": 'rire', "J'ai reçu une lettre": 'joie',
    },
    firmin: { "J'en ai cinq autres": 'triste', "Il y a quelqu'un, ici, qui ne sait": 'doute/bouche', "Tu les glisses sous la porte.": 'peur/montre', "Les cinq ? Déjà ?": 'surprise', "C'est... l'encre de la poste.": 'peur', "Il y a des portes où": 'triste/mains', "Un matin, Anselme m'a dit": 'peine/clos', "Colombe ? Ah non.": 'surprise/bouche', "Bien. Si on sait qui écrit": 'tendre',
      "Elle m'a demandé de lui lire": 'tendre', "Je fais toujours ma tournée.": 'joie', "Elle est là. Elle rince un drap.": 'peur', "Tu ne lui as rien dit ?": 'peur', "Pourquoi tu me regardes": 'peur/cache', "Tous les jours, de 15 h": 'tendre', "Moi ? Non ! Si.": 'surprise', "J'écris le dimanche": 'peur/mains', "Au début, je voulais signer.": 'tendre', "Si je lui dis, elle perd": 'triste', "C'est... les timbres.": 'peur/cache', "Bonjour ! Pas de lettre": 'triste/parle', "J'en ai une pour Colombe.": 'tendre/clos',
      "Mademoiselle Colombe.": 'peur/montre', "Ce sont les timb...": 'surprise', "Soixante.": 'peur/clos', "Elle est signée.": 'tendre', "J'ai donné ma sacoche": 'tendre', "J'ai signé. Cette nuit": 'peur/mains',
    },
    yvon: { "Tu triches.": 'doute', "C'est le petit, hein ?": 'triste/mains', "C'est pas mon petit-fils.": 'triste', "Le huitième jour, il m'a": 'peine/mains', "Et moi, je suis resté sourd.": 'triste/clos', "J'en ai pas, de réponse.": 'peur/mains', "« Elle revient quand, maman ? »": 'triste', "Je sais pas, Nestor.": 'peine/mains', "Il va venir. J'ai répété.": 'peur', "Il m'a posé quarante questions": 'joie', "Tu vois ? Il respire bien.": 'tendre', "Hein ? Du poison ?": 'surprise/tic', "Là-dessous, il y a": 'colere/montre', "Trente ans. T'es encore plus laid": 'tendre', "Ben quoi ? Si je l'attrape": 'doute', "Hein ? Un gâteau ?": 'surprise/tic', "Trente ans que je regarde": 'tendre', "Hein ? Fini ?": 'surprise/tic' },
    ursule: { "Dormir ? Anselme ?": 'doute/bouche', "J'avais quinze ans.": 'triste', "Et du côté du bois, un grelot.": 'triste/clos', "Ce grelot. J'avais quinze ans": 'peine/mains', "Pas cette fois.": 'colere/montre', "Un enfant de la route, venu": 'triste', "Quarante ans que je me tais": 'joie', "Je l'ai dit à ma mère.": 'triste/clos', "Hélène est fille unique": 'doute', "Tout le monde le sait.": 'triste', "Alors, qu'est-ce qu'on raconte ?": 'joie', "Approche, approche": 'doute/tic', "Personne n'a rien vu.": 'surprise/bouche', "Tu es une bonne personne.": 'tendre', "ENFIN !": 'joie', "Quarante ans que je me tais": 'rire' },
    basile: { "Le lendemain, la petite m'a": 'triste/mains', "Départ à 9 h !": 'joie/montre', "Trois passagers pour le Nord.": 'triste', "...C'est moi qui ai porté": 'triste', "Sauf que la porte était": 'triste/clos', "On m'avait donné son bonnet": 'triste/mains', "Prends-le. Donne-le à Rosalie.": 'triste/montre', "Approchez, approchez !": 'joie/montre', "Pour toi, c'est gratuit": 'doute/bouche', "Je repars. Mais j'ai jeté": 'joie' },
    nestor: { "PAPI ! T'AS MANGÉ ?": 'joie/montre', "...Hein ?": 'surprise', "Ben... moi non plus": 'triste', "Fallait le dire.": 'tendre', "...Zut.": 'surprise/bouche', "Il est sourd, Papi Yvon.": 'doute', "Papi, il entend tout": 'surprise', "On a écrit à maman": 'joie', "Y a un poussin": 'joie', "Colonel a pondu !": 'joie', "DUCHESSE ! BRIOCHE !": 'joie', "Je croyais qu'elles étaient": 'triste', "Tiens, un œuf !": 'joie/montre', "T'as pas vu trois poules ?": 'peur/parle', "Plus que": 'joie', "Ben, on dira que c'était": 'rire', "Un BATEAU, papi !": 'colere/montre', "OUI !": 'joie', "C'est une GRADÉE.": 'joie/tic', "IL FLOTTE !": 'joie', "Colonel a dirigé": 'joie/tic', "Mes poules sont rentrées": 'joie' },
    // Narrations
    '': {
      "Il s'essuie les mains, deux fois.": { bastien: 'peur/mains' }, "Le marteau se pose.": { bastien: 'surprise' }, "Il ne dit rien. Il regarde ses mains": { bastien: 'peine/mains' }, "Il en casse un bout.": { bastien: 'clos/bouche' }, "Sa voix tremble plus": { bastien: 'peine' }, "Tu montres deux doigts": { hero: 'neutre/montre', bastien: 'doute' },
      "Tu lui chantes la fin": { hero: 'tendre', tibere: 'surprise' }, "Elle fredonne, les yeux sur l'eau": { odile: 'clos' }, "Tu poses le sifflet": { hero: 'neutre/montre', anselme: 'surprise/mains' }, "Tu racontes. L'autre côté": { hero: 'neutre/parle', anselme: 'surprise/bouche' }, "Il pleure comme on pose un sac": { anselme: 'peine/mains' },
      "Elle a baissé les yeux en le disant.": { rosalie: 'triste/clos' }, "Elle n'a plus de voix.": { rosalie: 'peine/clos' }, "Il est assis devant la porte ouverte.": { gaspard: 'peine/assis' }, "Il rit. Personne ne rit avec lui.": { gaspard: 'rire' }, "Un temps. Il fait tourner son verre.": { gaspard: 'triste' }, "La planche tombe.": { gaspard: 'surprise' }, "Il s'assoit par terre": { gaspard: 'peine/assis' }, "Il ne dit pas merci.": { gaspard: 'colere' },
      "Il le regarde longtemps. Il ne sait pas": { mathis: 'surprise/mains' }, "Il a une main bandée.": { mathis: 'triste' }, "Il la reconnaît avant": { hero: 'neutre/montre', philemon: 'peur' }, "Il ouvre la bouche. Aucune phrase": { philemon: 'surprise/bouche' }, "Colombe s'est arrêtée de coudre.": { colombe: 'surprise/bouche' }, "Elle lâche le drap dans l'eau.": { colombe: 'surprise' }, "Il cache ses mains derrière": { firmin: 'peur/cache' }, "Elle lève une main. Tâte.": { ursule: 'surprise/tic' }, "Le sourire reste en place": { basile: 'joie' }, "Il les serre toutes les trois": { nestor: 'tendre/serre' },
      // Le banc du lac
      "Tibère s'est assis à l'autre bout": { odile: 'triste/clos' }, "Odile s'arrête de fredonner.": { odile: 'surprise/bouche' }, "L'eau clapote contre les pilotis.": { odile: 'triste', tibere: 'triste' }, "Elle ne pleure pas. Elle sourit": { odile: 'tendre/clos', tibere: 'triste' },
      // La porte nord
      "Bastien est au milieu de la route.": { bastien: 'peur', maelle: 'surprise' }, "Elle ouvre la bouche. Onze années": { maelle: 'surprise/bouche', bastien: 'triste' }, "Il ouvre le sac. Onze moules": { bastien: 'peine/montre', maelle: 'surprise/bouche' }, "Elle rit. Puis elle ne rit plus": { maelle: 'peine/serre', bastien: 'peine/serre', vers: ['maelle', 'bastien'] }, "La carriole attend un peu.": { maelle: 'tendre/serre', bastien: 'tendre/serre' },
      // Rosalie et Lison
      "Le bocal éclaire leurs deux visages": { lison: 'triste', rosalie: 'peine/assis' }, "Rosalie s'agenouille": { rosalie: 'peine/assis', lison: 'tendre/serre', vers: ['lison', 'rosalie'] },
      // La barrière
      "La barrière du potager arrive": { gaspard: 'peur/mains', mathis: 'peur' }, "Mathis ne répond pas.": { mathis: 'doute', gaspard: 'peur/mains' }, "Hélène, un peu en arrière": { helene: 'peur', gaspard: 'triste' }, "Personne ne franchit la barrière.": { mathis: 'tendre/montre', gaspard: 'peine/clos', helene: 'tendre' },
      // Le bateau
      "Il réfléchit longtemps.": { mathis: 'doute' }, "Mathis rit. C'est un petit bruit": { mathis: 'rire', nestor: 'rire' }, "Il le pose sur l'eau.": { mathis: 'peur/assis', nestor: 'peur' }, "En haut du talus": { mathis: 'surprise', nestor: 'surprise' },
      // Le cimetière
      "Il te regarde. Tu ne dis rien.": { philemon: 'triste/clos' }, "Le vieux gardien ne bouge pas.": { anselme: 'surprise', philemon: 'triste/clos' }, "Philémon ouvre son manteau.": { philemon: 'triste/montre', anselme: 'surprise' },
      // La soupe
      "Midi. Philémon avait mis": { philemon: 'peur', anselme: 'triste' }, "Il s'arrête. Il regarde ses souliers.": { philemon: 'triste/clos' }, "Les yeux d'Odile vont": { odile: 'surprise/bouche', philemon: 'peine/clos', anselme: 'triste/clos' }, "Elle lisse son châle.": { odile: 'tendre' }, "Il s'arrête. Quarante ans": { anselme: 'peine/bouche', odile: 'tendre' },
      // Le lavoir
      "Elle ne prend pas la lettre.": { colombe: 'tendre/montre', firmin: 'surprise', vers: ['colombe', 'firmin'] }, "Une goutte tombe du drap.": { ursule: 'surprise/bouche', firmin: 'peur', colombe: 'tendre/serre' },
    },
  };

  // Le soir, chez soi : répliques de rooms.js.
  const AT_HOME = {
    maelle: { "J'ai posé la valise": 'peur', "S'il vient...": 'triste', "Tu entres sans frapper": 'surprise', "Je fais ma valise.": 'triste/mains' }, bastien: { "La porte était ouverte ?": 'surprise' },
    tibere: { "Elle m'a proposé la chambre": 'tendre', "Il y a un creux": 'tendre', "Je dors mal": 'triste', "Sûr de quoi": 'triste/clos' },
    lison: { "Mes bottes se reposent.": 'doute/cache', "Euh. Non.": 'peur/cache', "Maman a dit que je pouvais": 'tendre', "Tu sais, on a parlé de papa.": 'joie', "Faut pas descendre pieds nus": 'rire' },
    rosalie: { "Elle a voulu dormir dans mon lit.": 'rire', "Je n'ai jamais aussi bien": 'tendre', "Chut. La petite fait semblant": 'tendre/bouche' },
    helene: { "Il y a de la lumière à la cabane.": 'tendre', "Avant, quand je surveillais": 'triste', "Je ferme toujours le verrou.": 'triste', "Mathis dort du côté du mur": 'doute' },
    mathis: { "Je laisse la fenêtre ouverte.": 'tendre', "Avant, j'écoutais ses pas": 'triste' }, gaspard: { "J'ai tendu la main vers la bouteille": 'triste/mains', "Je l'ai allumée.": 'tendre', "Yvon ronfle.": 'rire', "Je sais pas quoi faire de mes mains": 'triste/mains' },
    sibylle: { "Si c'est grave, assieds-toi.": 'doute/montre' }, philemon: { "J'ai dormi. Je vous le signale": 'joie', "J'avais dit que j'irais.": 'triste', "Je lui ai parlé de la voirie.": 'peine/clos', "Vous me trouvez en": 'surprise', "Un village, cela se tient": 'peur' },
    colombe: { "Il m'a dit bonsoir": 'rire', "Il ne savait plus quoi.": 'tendre', "Écoute celle-là": 'joie/montre', "Mamie dit qu'elle dort.": 'rire' }, ursule: { "Le facteur est passé une seule fois": 'joie', "Je vais devoir me trouver": 'doute', "Je dors.": 'clos', "Je dors très bien.": 'doute/bouche' },
    firmin: { "Je ne sais plus quoi faire de mes dimanches.": 'doute', "Elle m'a dit": 'tendre', "Ah ! Non ! Ne regarde pas": 'peur/cache' }, yvon: { "Hein ? ENTRE !": 'surprise/tic', "Gaspard a fendu tout mon bois.": 'rire', "Le petit dort.": 'tendre/bouche' },
    basile: { "Après 20 h, je ne vends": 'triste', "C'est l'heure la plus longue.": 'triste/clos' }, nestor: { "Chut ! Papi pêche": 'joie/bouche', "Je raconte une histoire": 'joie', "C'est l'histoire d'une poule": 'tendre' },
    '': { "Elle regarde la pièce. Elle n'oublie rien.": { maelle: 'triste' }, "Il est en chaussettes.": { philemon: 'surprise' }, "Elle a les yeux grands ouverts": { ursule: 'surprise' }, "Il s'assoit sur la table.": { firmin: 'peur/cache' } },
  };
  for (const id in AT_HOME) Object.assign(MISE[id], AT_HOME[id]);

  // Le jeu d'acteur d'une réplique : { personne: 'humeur/geste' }.
  function mise(id, words) {
    let best = ''; for (const start in MISE[id] || {}) if (words.startsWith(start) && start.length > best.length) best = start;
    const found = best && MISE[id][best]; return !found ? {} : typeof found === 'string' ? { [id]: found } : found;
  }

  Story.define({ MISE, mise });
  if (typeof module !== 'undefined') module.exports = Story;
})(this);
