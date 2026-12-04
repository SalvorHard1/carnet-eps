'use strict';
// Outil « 🏓 Situations différenciées » (Outils › famille Différenciation, à part des autres) : à partir de ce que le carnet
// sait déjà de chaque élève (notes des évaluations de l'activité, parties du barème, degrés des compétences) et de ce que
// l'enseignant observe, l'appli donne à chacun un degré de maîtrise (1 à 4, comme les compétences du carnet) par thème
// de jeu, puis propose des groupes
// et une situation adaptée à chaque groupe. Rien d'« intelligent » : des règles simples, lisibles dans
// « Comment l'appli décide », et une banque de fiches que l'enseignant corrige (✎) ou complète (➕ Ma fiche).
// Première activité : le tennis de table. Une autre activité = une entrée de plus dans BANQUES_DIFF (mêmes champs).
// Tout ce qui est saisi ici reste sur l'appareil (etatOutils.differencier), comme le volley ; « 📤 Vers une leçon »
// range les degrés dans le carnet (une compétence 1-4 par thème), « 📌 Garder ces groupes » les met dans les groupes
// de la classe (Leçons, Notes). En mode élève et à l'écran projeté : ni degrés ni notes, seulement groupes et situations.

// Une famille à part, juste après la famille APSA (situations.js est chargé après les outils d'APSA).
if (!FAMILLES_OUTILS.some(f => f.id === 'differenciation')) FAMILLES_OUTILS.splice(FAMILLES_OUTILS.findIndex(f => f.id === 'apsa') + 1 || FAMILLES_OUTILS.length, 0, { id: 'differenciation', nom: 'Différenciation' });
OUTILS.push({ id: 'differencier', famille: 'differenciation', icone: '🏓', nom: 'Situations différenciées', info: 'Groupes et situations d’après les notes et les compétences (tennis de table)', classe: true });

// Sources : documents académiques et nationaux en libre accès dont les idées sont reprises et reformulées.
const SOURCES_DIFF = {
  creteil: { nom: 'Académie de Créteil', detail: 'Fiches d’exercices de tennis de table, niveaux 1 et 2 (S. Lacroix, GREID EPS), relayées par l’académie de Lyon', url: 'eps.ac-creteil.fr' },
  martinique: { nom: 'Académie de Martinique', detail: 'Tennis de table au collège, niveaux 1 et 2 : connaissances, capacités, attitudes', url: 'site.ac-martinique.fr/eps' },
  vihiers: { nom: 'Académie de Nantes', detail: 'Tennis de table niveau 2 en 4e, collège de la Vallée du Lys (Vihiers)', url: 'vallee-du-lys.anjou.e-lyco.fr' },
  nancy: { nom: 'Académie de Nancy-Metz', detail: 'Référentiel cycle 4 tennis de table (IPR, 2016) : deux chances au service, bonus « construction du point dès le service »', url: 'sites.ac-nancy-metz.fr/eps' },
  eduscolBac: { nom: 'Eduscol', detail: 'Référentiel d’évaluation du bac GT, illustration CA4 tennis de table (2019) : degrés de l’AFL 1 (coups, service, déplacements, projet de jeu) et rôles de l’AFL 3', url: 'eduscol.education.gouv.fr' },
  eduscolCap: { nom: 'Eduscol', detail: 'CAP, CA4 tennis de table (2019) : forme de pratique en équipe, principes tactiques (fixer, déborder, accélérer), rôles', url: 'eduscol.education.gouv.fr' },
};

// Tennis de table. Schéma : table vue de dessus, x de 50 à 150 (1,525 m), y de 60 à 240 (2,74 m), filet à y = 150.
// Le joueur qui travaille est en bas (y ≈ 268), son partenaire en haut (y ≈ 32). Pour un droitier en bas, le coup droit est à droite.
// j : joueurs [x, y, lettre, principal ?] ; b : trajets de la balle ; d : déplacements ; c : zones [x, y, l, h, texte].
const ZONES_TT = {
  gauche: [52, 62, 46, 86, 'gauche'], droite: [102, 62, 46, 86, 'droite'], centre: [88, 62, 24, 86, ''],
  court: [52, 122, 96, 26, 'court'], long: [52, 62, 96, 26, 'long'],
  coinG: [52, 62, 30, 28, '1'], coinD: [118, 62, 30, 28, '2'], courtG: [52, 120, 30, 28, '3'], courtD: [118, 120, 30, 28, '4'],
};
const zonesTt = (...k) => k.map(x => ZONES_TT[x]);

const BANQUE_TT = {
  id: 'tt', nom: 'Tennis de table', motsApsa: ['tennis de table', 'ping', 'tt'],
  // Thèmes de jeu. `mots` : ce qui, dans le nom d'une partie du barème ou d'une compétence, désigne ce thème.
  axes: [
    { id: 'coupdroit', nom: 'Coup droit', court: 'coup droit', teinte: 6, mots: /coup droit/ },
    { id: 'revers', nom: 'Revers', court: 'revers', teinte: 7, mots: /revers/ },
    { id: 'continuite', nom: 'Tenir l’échange', court: 'échange', teinte: 2, mots: /echange|continuit|regular|renvo|remise/ },
    { id: 'placement', nom: 'Placer la balle', court: 'placement', teinte: 0, mots: /plac|direction|zone|lateral|profondeur|construi|varier|debord/ },
    { id: 'service', nom: 'Servir', court: 'service', teinte: 1, mots: /servi|mise en jeu/ },
    { id: 'rupture', nom: 'Accélérer, rompre', court: 'accélération', teinte: 3, mots: /accel|vitesse|smash|rupture|rompre|attaqu|frapp|finir/ },
    { id: 'deplacement', nom: 'Se déplacer', court: 'déplacement', teinte: 4, mots: /deplac|replac|pivot|appuis/ },
    { id: 'effets', nom: 'Les effets', court: 'effets', teinte: 5, mots: /effet|coupe|lift|top ?spin/ },
    { id: 'roles', nom: 'Arbitrer, conseiller', court: 'rôles', teinte: 0, role: true, mots: /arbitr|observ|coach|conseil|role|juge|gestionnaire|partenaire d.entra/ },
  ],
  // Compétences ou parties qui parlent du niveau de jeu en général (sans thème précis).
  motsGlobal: /gagn|decisi|rapport de force|techni|tactique|efficac|match|rencontre|performance|affrontement/,
  // Ce qui ne dit rien du niveau de jeu (préparation, effort, attitude) : ignoré.
  motsIgnores: /entrain|prepar|carnet|engagement|effort|accepter|resultat|solidaire|respect|echauff/,
  // À degré égal, le thème à travailler d'abord dépend du degré de jeu (d'après les compétences de niveau 1 et 2 des
  // académies et les degrés de l'AFL 1 d'Eduscol : d'abord les coups de base, puis placer et servir, enfin effets et rupture).
  priorites: {
    1: ['coupdroit', 'revers', 'continuite', 'placement', 'service', 'rupture', 'deplacement', 'effets'],
    2: ['continuite', 'placement', 'revers', 'coupdroit', 'service', 'rupture', 'deplacement', 'effets'],
    3: ['service', 'rupture', 'placement', 'deplacement', 'effets', 'revers', 'coupdroit', 'continuite'],
    4: ['effets', 'service', 'deplacement', 'rupture', 'placement', 'revers', 'coupdroit', 'continuite'],
  },
  // SITUATIONS[axe][degré - 1] = fiches de ce degré (1 à 4). `conseil` = critères de réalisation (« pour réussir »).
  situations: {
    coupdroit: [[
      { id: 'tt-cd-1a', titre: 'Jongles en coup droit', source: 'creteil', dispositif: 'Seul, une raquette, une balle. Puis on marche entre des plots.',
        but: 'Faire 10 jongles de suite sur la face coup droit de la raquette, sans bouger les pieds.',
        reussite: '10 jongles de suite.', facile: '5 jongles, balle plus haute.', dur: 'Faire le parcours de plots en jonglant.',
        conseil: 'Raquette à plat, parallèle au sol. On pousse la balle plus qu’on ne la frappe.',
        legende: { A: 'Joueur' }, schema: { j: [[100, 268, 'A', true]], b: [[96, 255, 96, 225], [104, 225, 104, 255]] } },
      { id: 'tt-cd-1b', titre: 'Le mur en coup droit', source: 'creteil', dispositif: 'Seul, face à un mur, à 1,50 m au moins. Un rebond au sol avant de rejouer.',
        but: 'Renvoyer 15 fois de suite la balle contre le mur en coup droit.',
        reussite: '15 coups droits de suite.', facile: '8 de suite, plus près du mur.', dur: 'Viser une cible scotchée sur le mur.',
        conseil: 'De profil, raquette loin du corps, grands gestes vers le mur. Se replacer avant le rebond.',
        legende: { A: 'Joueur' }, schema: { j: [[100, 250, 'A', true]], b: [[104, 236, 104, 80], [96, 80, 96, 236]], c: [[50, 60, 100, 12, 'mur']] } },
    ], [
      { id: 'tt-cd-2a', titre: '10 coups droits tout droit', source: 'creteil', dispositif: 'Par 2, chacun côté coup droit, on joue tout droit.',
        but: 'Faire 10 échanges de suite en coup droit seulement.',
        reussite: '10 coups droits de suite.', facile: 'Le partenaire attrape et relance à la main.', dur: '20 échanges.',
        conseil: 'De profil par rapport à la table. On pousse avec l’épaule plus qu’avec le bras, et on finit le geste vers l’avant.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[125, 268, 'A', true], [75, 32, 'P']], b: [[122, 254, 122, 90], [78, 46, 78, 210]] } },
      { id: 'tt-cd-2b', titre: 'La diagonale coup droit', source: 'creteil', dispositif: 'Par 2, en diagonale coup droit contre coup droit.',
        but: 'Faire 10 échanges de suite dans la diagonale coup droit.',
        reussite: '10 échanges dans la diagonale.', facile: 'Toute la demi-table.', dur: '20 échanges, balles plus tendues.',
        conseil: 'Replacer ses pieds à chaque frappe. Viser l’angle de la table, pas le milieu.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[125, 268, 'A', true], [75, 32, 'P', true]], b: [[122, 254, 75, 80], [78, 46, 125, 220]] } },
    ], [
      { id: 'tt-cd-3a', titre: 'Coup droit rapide', source: 'creteil', dispositif: 'Par 2, une balle, un chronomètre, diagonale coup droit.',
        but: 'Faire 15 échanges en une minute en coup droit dans la diagonale. Si la balle tombe, on reprend le compte.',
        reussite: '15 échanges en une minute.', facile: '10 échanges.', dur: '20 échanges.',
        conseil: 'Raquette un peu fermée, trajectoires tendues, prendre la balle tôt après le rebond.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[125, 262, 'A', true], [75, 38, 'P', true]], b: [[122, 248, 78, 80], [78, 52, 122, 220]] } },
      { id: 'tt-cd-3b', titre: 'Le coup droit lifté', source: 'creteil', dispositif: 'Par 2. Le partenaire envoie des balles neutres côté coup droit.',
        but: 'Renvoyer en coup droit lifté : la balle monte puis plonge sur la table.',
        reussite: '5 coups droits liftés de suite.', facile: 'Se lancer la balle soi-même.', dur: '7 sur 10 dans la zone du fond.',
        conseil: 'Le geste part du bassin et monte vers l’avant jusqu’aux épaules, raquette fermée.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[125, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 125, 215], [122, 254, 115, 76]], c: zonesTt('long') } },
    ], [
      { id: 'tt-cd-4a', titre: 'Tout en coup droit', source: 'vihiers', dispositif: 'Par 2. Le partenaire envoie au hasard sur les deux tiers de la table.',
        but: 'Jouer toutes les balles en coup droit, en pivotant sur les balles côté revers.',
        reussite: '8 balles sur 12 remises en coup droit.', facile: 'Seulement la moitié coup droit de la table.', dur: 'Toute la table, plus vite.',
        conseil: 'Pied de pivot : se décaler vite, rester fléchi, ne pas croiser les jambes.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[110, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 80, 215], [100, 46, 125, 215]], d: [[104, 278, 74, 278], [116, 278, 134, 278]] } },
      { id: 'tt-cd-4b', titre: 'Le coup droit gagnant', source: 'eduscolBac', dispositif: 'Par 2. Le partenaire remet des balles mi-hautes et cherche à défendre.',
        but: 'Frapper en coup droit dans un coin pour gagner le point.',
        reussite: '6 coups droits gagnants sur 10.', facile: 'Balles plus hautes, partenaire immobile.', dur: 'Le partenaire peut bloquer ou contre-attaquer.',
        conseil: 'Choisir la balle à frapper. Frapper au sommet du rebond, raquette fermée, viser loin du partenaire.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[120, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 120, 205], [118, 254, 67, 76]], c: zonesTt('coinG', 'coinD') } },
    ]],
    revers: [[
      { id: 'tt-rv-1a', titre: 'Jongles en revers', source: 'creteil', dispositif: 'Seul, une raquette, une balle.',
        but: 'Faire 10 jongles de suite sur la face revers, puis 15 en alternant coup droit et revers.',
        reussite: '10 jongles en revers, puis 15 en alternant.', facile: '5 jongles en revers.', dur: 'Alterner en marchant entre des plots.',
        conseil: 'Raquette à plat. En alternant, envoyer la balle à hauteur des yeux pour avoir le temps de tourner la raquette.',
        legende: { A: 'Joueur' }, schema: { j: [[100, 268, 'A', true]], b: [[96, 255, 96, 225], [104, 225, 104, 255]] } },
      { id: 'tt-rv-1b', titre: 'Le revers à la main', source: 'creteil', dispositif: 'Par 2, une table. Le partenaire lance la balle à la main côté revers.',
        but: 'Renvoyer en revers chaque balle lancée, dans la demi-table d’en face.',
        reussite: '7 revers sur 10 dans la table.', facile: 'Balle lancée plus haute et plus lente.', dur: 'Le partenaire renvoie avec sa raquette.',
        conseil: 'Pieds parallèles face à la table, coude devant le corps, on déplie l’avant-bras vers l’avant.',
        legende: { A: 'Joueur', P: 'Lanceur' }, schema: { j: [[80, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 80, 215], [78, 254, 90, 90]] } },
    ], [
      { id: 'tt-rv-2a', titre: '10 revers de suite', source: 'creteil', dispositif: 'Par 2, chacun côté revers, on joue tout droit.',
        but: 'Faire 10 échanges de suite en revers seulement.',
        reussite: '10 revers de suite.', facile: 'Balles plus lentes, le partenaire peut jouer en coup droit.', dur: '20 échanges.',
        conseil: 'Pieds parallèles, coude devant. Le bras bouge peu : c’est l’avant-bras qui se déplie. On accompagne la balle.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[75, 268, 'A', true], [125, 32, 'P']], b: [[78, 254, 78, 90], [122, 46, 122, 210]] } },
      { id: 'tt-rv-2b', titre: 'La diagonale revers', source: 'creteil', dispositif: 'Par 2, en diagonale revers contre revers.',
        but: 'Faire 10 échanges de suite dans la diagonale revers.',
        reussite: '10 échanges dans la diagonale.', facile: 'Toute la demi-table.', dur: '20 échanges, balles plus tendues.',
        conseil: 'Les pointes des pieds montrent la zone visée. Coude devant, geste court.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[75, 268, 'A', true], [125, 32, 'P', true]], b: [[78, 254, 125, 80], [122, 46, 75, 220]] } },
    ], [
      { id: 'tt-rv-3a', titre: 'Revers rapide', source: 'creteil', dispositif: 'Par 2, une balle, un chronomètre, diagonale revers.',
        but: 'Faire 15 échanges en une minute en revers dans la diagonale. Si la balle tombe, on reprend le compte.',
        reussite: '15 échanges en une minute.', facile: '10 échanges.', dur: '20 échanges.',
        conseil: 'Près de la table, raquette un peu fermée, on prend la balle tôt.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[75, 262, 'A', true], [125, 38, 'P', true]], b: [[78, 248, 122, 80], [122, 52, 78, 220]] } },
      { id: 'tt-rv-3b', titre: 'Le bloc en revers', source: 'eduscolCap', dispositif: 'Par 2. Le partenaire attaque en coup droit vers le revers du joueur.',
        but: 'Bloquer l’attaque en revers pour remettre la balle sur la table.',
        reussite: '8 blocs sur 10 remis.', facile: 'Attaques moins rapides.', dur: 'Bloquer en visant le coin opposé à l’attaquant.',
        conseil: 'Avancer vers la table. Raquette fermée devant soi, presque pas de geste : on renvoie la vitesse de l’autre.',
        legende: { A: 'Bloqueur', P: 'Attaquant' }, schema: { j: [[75, 262, 'A', true], [125, 32, 'P']], b: [[122, 46, 78, 215], [78, 248, 122, 80]], d: [[75, 276, 75, 262]] } },
    ], [
      { id: 'tt-rv-4a', titre: 'Revers croisé, revers ligne', source: 'vihiers', dispositif: 'Par 2. Le partenaire envoie toutes les balles côté revers.',
        but: 'En revers, alterner une balle croisée et une balle le long de la ligne.',
        reussite: '6 séries sur 10 sans faute.', facile: 'Annoncer la direction avant de frapper.', dur: 'Le partenaire joue libre et cherche le point.',
        conseil: 'Changer l’orientation de la raquette au dernier moment : le geste reste le même jusqu’au contact.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[75, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 75, 215], [72, 254, 67, 80], [78, 254, 133, 80]] } },
      { id: 'tt-rv-4b', titre: 'Le revers qui attaque', source: 'eduscolBac', dispositif: 'Par 2. Le partenaire remet des balles mi-hautes côté revers.',
        but: 'Accélérer en revers au lieu de pivoter, et viser un coin.',
        reussite: '5 revers gagnants sur 10.', facile: 'Balles plus hautes et plus lentes.', dur: 'Le partenaire peut bloquer.',
        conseil: 'Coude devant, poignet un peu cassé vers soi, on fouette vers l’avant en finissant devant le visage.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[75, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 75, 205], [78, 254, 133, 76]], c: zonesTt('coinG', 'coinD') } },
    ]],
    continuite: [[
      { id: 'tt-cont-1a', titre: 'Jongler puis renvoyer', source: 'creteil', dispositif: 'Par 2, une table, une balle.',
        but: 'À la première balle reçue, faire 1 jongle sur sa raquette puis renvoyer ; à la suivante 2 jongles, puis 3… jusqu’à 5.',
        reussite: 'Arriver à 5 jongles avant le renvoi sans faire tomber la balle.', facile: 'Attraper la balle à la main puis la relancer avec la raquette.',
        dur: 'Aller jusqu’à 10 jongles, en alternant les faces de la raquette.', conseil: 'Raquette à plat pour jongler, puis tournée vers la table pour renvoyer. La balle ne monte pas plus haut que les épaules.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P', true]], b: [[96, 254, 96, 120], [104, 46, 104, 180]] } },
      { id: 'tt-cont-1b', titre: '15 échanges sans faute', source: 'creteil', dispositif: 'Par 2, une table. On joue ensemble, pas l’un contre l’autre.',
        but: 'Faire 15 échanges de suite. Si la balle tombe, on repart de 0.',
        reussite: '15 échanges de suite.', facile: '10 échanges, balles hautes permises.', dur: '25 échanges, ou les 15 en moins d’une minute.',
        conseil: 'Pousser la balle plutôt que la frapper. Jouer haut pour se donner du temps, replacer ses pieds à chaque balle.',
        legende: { A: 'Joueur 1', B: 'Joueur 2' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'B', true]], b: [[94, 254, 94, 110], [106, 46, 106, 190]] } },
    ], [
      { id: 'tt-cont-2a', titre: 'Les deux diagonales', source: 'creteil', dispositif: 'Par 2, une table.',
        but: 'Faire 10 échanges en revers dans la diagonale revers, puis 10 en coup droit dans la diagonale coup droit.',
        reussite: '10 + 10 échanges sans interruption.', facile: 'Toute la demi-table, sans diagonale imposée.', dur: '20 + 20 échanges.',
        conseil: 'Revers : pieds parallèles, coude devant, on déplie l’avant-bras. Coup droit : de profil, on finit le geste vers l’avant.',
        legende: { A: 'Joueur 1', B: 'Joueur 2' }, schema: { j: [[75, 268, 'A', true], [125, 32, 'B', true]], b: [[78, 254, 122, 80], [122, 46, 78, 220]] } },
      { id: 'tt-cont-2b', titre: '2 coups droits, 2 revers', source: 'creteil', dispositif: 'Par 2. Le partenaire envoie 2 balles côté coup droit, puis 2 côté revers.',
        but: 'Tenir 12 échanges en jouant coup droit sur les balles de droite et revers sur celles de gauche.',
        reussite: '12 échanges sans interruption.', facile: 'Une balle à droite, une à gauche, annoncées.', dur: 'Le partenaire change de côté sans prévenir.',
        conseil: 'Replacer ses pieds entre chaque changement et revenir au milieu de la table après chaque frappe.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 125, 215], [100, 46, 75, 215]], d: [[108, 276, 130, 276], [92, 276, 70, 276]] } },
    ], [
      { id: 'tt-cont-3a', titre: 'Le huit', source: 'creteil', dispositif: 'Par 2. L’un joue toujours en diagonale, l’autre toujours tout droit : la balle dessine un 8.',
        but: 'Tenir 15 échanges en respectant chacun sa direction, puis inverser les rôles.',
        reussite: '15 échanges dans les deux rôles.', facile: '10 échanges, balles plus lentes.', dur: 'En une minute au plus, ou en accélérant la 15e balle.',
        conseil: 'Regarder où part sa balle pour savoir où arrivera la suivante, et s’y placer tôt.',
        legende: { A: 'En diagonale', B: 'Tout droit' }, schema: { j: [[75, 268, 'A', true], [75, 32, 'B', true]], b: [[78, 254, 122, 80], [125, 46, 125, 220], [122, 254, 78, 80]] } },
      { id: 'tt-cont-3b', titre: '20 échanges en une minute', source: 'creteil', dispositif: 'Par 2, une seule balle, un chronomètre.',
        but: 'Faire 20 échanges en une minute. Si la balle tombe, on la reprend et on continue de compter.',
        reussite: '20 échanges en une minute.', facile: '15 échanges.', dur: 'Rester dans une seule diagonale.',
        conseil: 'Raquette un peu fermée, trajectoires tendues, appuis rapides : on joue près de la table.',
        legende: { A: 'Joueur 1', B: 'Joueur 2' }, schema: { j: [[100, 258, 'A', true], [100, 42, 'B', true]], b: [[94, 244, 94, 110], [106, 56, 106, 190]] } },
    ], [
      { id: 'tt-cont-4a', titre: 'Attaque contre bloc, sans faute', source: 'eduscolBac', dispositif: 'Par 2. L’un attaque toutes les balles, l’autre bloque. On change toutes les 2 minutes.',
        but: 'Tenir 10 échanges attaque contre bloc, dans les deux rôles.',
        reussite: '10 échanges de suite dans chaque rôle.', facile: 'Attaques moins rapides, dans une seule diagonale.', dur: 'Le bloqueur change de direction.',
        conseil: 'Attaquant : frapper tôt et se replacer. Bloqueur : raquette fermée devant soi, on absorbe la vitesse.',
        legende: { A: 'Attaquant', B: 'Bloqueur' }, schema: { j: [[110, 275, 'A', true], [100, 40, 'B', true]], b: [[108, 260, 95, 80], [97, 52, 110, 210]] } },
      { id: 'tt-cont-4b', titre: 'Loin de la table', source: 'eduscolCap', dispositif: 'Par 2. Chacun recule d’un grand pas derrière sa table.',
        but: 'Tenir 15 échanges à mi-distance, en balles hautes et longues, en coup droit et en revers.',
        reussite: '15 échanges de suite.', facile: '10 échanges.', dur: 'L’un des deux accélère une balle sur trois, l’autre défend.',
        conseil: 'Loin de la table, on joue plus haut et plus long, avec un grand geste qui monte vers l’avant.',
        legende: { A: 'Joueur 1', B: 'Joueur 2' }, schema: { j: [[100, 285, 'A', true], [100, 18, 'B', true]], b: [[96, 271, 96, 90], [104, 32, 104, 210]], d: [[100, 268, 100, 284]] } },
    ]],
    placement: [[
      { id: 'tt-plac-1a', titre: 'Droite, gauche', source: 'creteil', dispositif: 'Par 2. Le partenaire renvoie toujours au milieu.',
        but: 'Envoyer chaque balle d’un côté différent de la table adverse : jamais deux fois de suite du même côté.',
        reussite: '12 échanges en alternant droite et gauche.', facile: '8 échanges, grandes zones.', dur: 'Couloir du milieu interdit (large comme une raquette).',
        conseil: 'Tourner tout le corps vers la zone visée, pas seulement la raquette.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 72, 100], [104, 254, 128, 100]], c: zonesTt('gauche', 'droite') } },
      { id: 'tt-plac-1b', titre: 'Les deux cibles', source: 'martinique', dispositif: 'Par 2. Deux cibles (feuilles) dans les coins du fond adverse. Le partenaire envoie au milieu.',
        but: 'Viser une cible à chaque renvoi. 10 balles puis on change.',
        reussite: '5 balles sur 10 sur une cible.', facile: 'Cibles plus grandes (une demi-table chacune).', dur: 'Annoncer la cible avant de frapper.',
        conseil: 'Finir le geste en direction de la cible. Orienter la raquette vers elle au moment du contact.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 68, 82], [104, 254, 132, 82]], c: zonesTt('coinG', 'coinD') } },
    ], [
      { id: 'tt-plac-2a', titre: 'Court, long', source: 'creteil', dispositif: 'Par 2. Une zone près du filet, une zone au fond de la table adverse.',
        but: 'Alterner une balle courte et une balle longue, sans interruption.',
        reussite: '12 échanges en alternant court et long.', facile: 'Grandes zones, balles plus lentes.', dur: 'La zone du milieu est interdite.',
        conseil: 'Pour viser le fond, pousser plus fort et accompagner plus longtemps. Garder de la marge au-dessus du filet.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 92, 132], [104, 254, 108, 76]], c: zonesTt('court', 'long') } },
      { id: 'tt-plac-2b', titre: 'Jamais deux fois la même zone', source: 'creteil', dispositif: 'Par 2. La demi-table adverse est partagée en 4 zones (coins longs, coins courts).',
        but: 'Ne jamais envoyer deux balles de suite dans la même zone, ni deux balles de suite courtes ou longues.',
        reussite: '15 échanges en respectant la règle.', facile: '2 zones seulement : droite et gauche.', dur: 'Même règle, mais en jouant le point.',
        conseil: 'Retenir la dernière zone visée. Se déplacer tôt pour jouer équilibré.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 67, 76], [104, 254, 133, 134]], c: zonesTt('coinG', 'coinD', 'courtG', 'courtD') } },
    ], [
      { id: 'tt-plac-3a', titre: 'Fixer puis déborder', source: 'eduscolCap', dispositif: 'Par 2. Le partenaire renvoie tout ce qu’il peut, sans attaquer.',
        but: 'Jouer deux balles dans le même coin pour y attirer l’adversaire, puis la troisième dans l’autre coin.',
        reussite: '5 débordements gagnants sur 10 essais.', facile: 'Le partenaire ne se replace pas après sa frappe.', dur: 'En match : le point compte double quand il est gagné ainsi.',
        conseil: 'Attendre une balle facile pour déborder. Viser loin du partenaire, près de la ligne de côté.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [70, 32, 'P']], b: [[94, 254, 68, 80], [106, 254, 134, 80]], d: [[80, 30, 125, 30]], c: zonesTt('coinG', 'coinD') } },
      { id: 'tt-plac-3b', titre: 'Croisé, décroisé, au coude', source: 'vihiers', dispositif: 'Par 2. Le partenaire envoie au milieu de la table.',
        but: 'Enchaîner une balle croisée, une balle décroisée (le long de la ligne) et une balle au coude de l’adversaire.',
        reussite: '6 séries sur 10 sans faute.', facile: 'Seulement croisé puis décroisé.', dur: 'Le partenaire joue libre et cherche à gagner le point.',
        conseil: 'Le coude est le point où l’adversaire hésite entre coup droit et revers : c’est souvent la balle la plus gênante.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 64, 80], [104, 254, 136, 80], [100, 254, 104, 90]] } },
    ], [
      { id: 'tt-plac-4a', titre: 'Le point en trois balles', source: 'eduscolBac', dispositif: 'Par 2, en opposition. Le serveur annonce son plan à voix basse à un observateur.',
        but: 'Annoncer un enchaînement (ex. service court au coude, remise, attaque le long de la ligne) puis le réussir.',
        reussite: '5 plans réussis sur 10.', facile: 'Plan de deux balles seulement.', dur: 'Changer de plan selon ce que fait l’adversaire.',
        conseil: 'Un plan simple, construit sur son meilleur coup ou sur le point faible de l’adversaire.',
        legende: { S: 'Serveur', R: 'Relanceur' }, schema: { j: [[100, 268, 'S', true], [100, 32, 'R']], b: [[100, 254, 110, 205], [110, 205, 102, 128], [96, 46, 95, 210], [94, 254, 136, 80]] } },
      { id: 'tt-plac-4b', titre: 'Jouer le point faible', source: 'vihiers', dispositif: 'Match en 11 points avec un observateur. À 5 points, l’observateur dit le point faible de l’adversaire.',
        but: 'Après la pause, viser le point faible de l’adversaire (un côté, le coude, les balles courtes…).',
        reussite: 'Gagner plus de points après la pause qu’avant.', facile: 'L’observateur donne le point faible dès le début.', dur: 'Trouver soi-même le point faible.',
        conseil: 'Ne pas jouer toujours au même endroit : préparer la balle vers le point faible par une balle ailleurs.',
        legende: { A: 'Joueur', R: 'Adversaire', O: 'Observateur' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'R'], [172, 100, 'O']], b: [[100, 254, 70, 82]] } },
    ]],
    service: [[
      { id: 'tt-serv-1a', titre: 'Le service réglementaire', source: 'martinique', dispositif: 'Par 2. Chacun sert 10 balles, le partenaire les ramasse.',
        but: 'Main à plat, lancer la balle vers le haut, la frapper derrière la table : premier rebond sur sa demi-table, puis sur celle d’en face.',
        reussite: '8 services réglementaires sur 10.', facile: 'Lâcher la balle au lieu de la lancer.', dur: 'Servir dans la moitié droite ou gauche annoncée.',
        conseil: 'Lancer la balle bien droit, pas trop haut, et frapper derrière la ligne de fond.',
        legende: { S: 'Serveur', P: 'Partenaire' }, schema: { j: [[100, 268, 'S', true], [100, 32, 'P']], b: [[100, 254, 110, 205], [110, 205, 100, 90]] } },
      { id: 'tt-serv-1b', titre: 'Deux chances', source: 'nancy', dispositif: 'Par 2. Chacun sert 5 fois. Comme au tennis : un service raté se rejoue une fois.',
        but: 'Réussir son service au premier essai le plus souvent possible.',
        reussite: '4 services sur 5 au premier essai.', facile: 'Trois chances par service.', dur: 'Une seule chance, et le service doit tomber dans la moitié annoncée.',
        conseil: 'Toujours le même geste. Viser le milieu de la table avant de chercher les coins.',
        legende: { S: 'Serveur', P: 'Partenaire' }, schema: { j: [[100, 268, 'S', true], [100, 32, 'P']], b: [[100, 254, 105, 205], [105, 205, 100, 100]] } },
    ], [
      { id: 'tt-serv-2a', titre: 'Service long et rapide', source: 'creteil', dispositif: 'Par 2. Une zone marquée au fond de la table adverse.',
        but: 'Servir vite pour que la balle rebondisse dans la zone du fond.',
        reussite: '7 services sur 10 dans la zone du fond.', facile: 'Zone plus grande (la moitié de la demi-table).', dur: 'Zone dans un seul coin.',
        conseil: 'Le premier rebond se fait près de sa propre ligne de fond, raquette fermée, geste vers l’avant.',
        legende: { S: 'Serveur', P: 'Partenaire' }, schema: { j: [[100, 268, 'S', true], [100, 32, 'P']], b: [[100, 254, 100, 228], [100, 228, 100, 76]], c: zonesTt('long') } },
      { id: 'tt-serv-2b', titre: 'Toutes les zones', source: 'creteil', dispositif: 'Par 2. La demi-table adverse est partagée en 4 zones.',
        but: 'Sur 10 services, atteindre au moins une fois chaque zone.',
        reussite: 'Les 4 zones atteintes en 10 services.', facile: '2 zones : droite et gauche.', dur: 'Annoncer la zone avant chaque service.',
        conseil: 'Le premier rebond est en miroir du second : pour un service court à droite, premier rebond court et à gauche chez soi.',
        legende: { S: 'Serveur', P: 'Partenaire' }, schema: { j: [[100, 268, 'S', true], [100, 32, 'P']], b: [[100, 254, 80, 170], [80, 170, 132, 134]], c: zonesTt('coinG', 'coinD', 'courtG', 'courtD') } },
    ], [
      { id: 'tt-serv-3a', titre: 'Le service et la balle suivante', source: 'nancy', dispositif: 'Par 2. Le serveur garde le service 5 fois de suite, puis on change.',
        but: 'Construire le point dès le service : servir pour obtenir un retour facile, puis attaquer la balle suivante.',
        reussite: 'Marquer 5 points sur 10 sur le service ou la balle suivante.', facile: 'Le relanceur remet au milieu sans attaquer.', dur: 'Le relanceur joue libre.',
        conseil: 'Choisir son service en pensant au retour probable : un service long revient souvent long, un service court revient court.',
        legende: { S: 'Serveur', R: 'Relanceur' }, schema: { j: [[100, 268, 'S', true], [100, 32, 'R']], b: [[100, 254, 120, 205], [120, 205, 80, 130], [96, 46, 110, 205], [106, 254, 140, 80]] } },
      { id: 'tt-serv-3b', titre: 'Services à effet', source: 'creteil', dispositif: 'Par 2. La demi-table adverse est partagée en 4 zones.',
        but: 'Servir coupé dans les zones courtes et lifté dans les zones longues ; atteindre chaque zone au moins une fois en 10 services.',
        reussite: 'Les 4 zones atteintes en 10 services, avec l’effet annoncé.', facile: 'Un seul effet, deux zones.', dur: 'Le relanceur doit remettre la balle : on compte les retours ratés.',
        conseil: 'Coupé : raquette ouverte, on frotte le dessous de la balle. Lifté : raquette fermée, on frotte le dessus vers l’avant.',
        legende: { S: 'Serveur', P: 'Partenaire' }, schema: { j: [[100, 268, 'S', true], [100, 32, 'P']], b: [[100, 254, 85, 180], [85, 180, 67, 134], [108, 254, 120, 220], [120, 220, 133, 76]], c: zonesTt('coinG', 'coinD', 'courtG', 'courtD') } },
    ], [
      { id: 'tt-serv-4a', titre: 'Même geste, effet caché', source: 'eduscolBac', dispositif: 'Par 2. Le relanceur annonce l’effet du service dès le contact.',
        but: 'Servir coupé ou sans effet avec le même geste apparent, pour tromper le relanceur.',
        reussite: 'Le relanceur se trompe 4 fois sur 10.', facile: 'Deux services bien différents, annoncés après coup.', dur: 'Ajouter le service lifté.',
        conseil: 'Même lancer, même départ du bras ; seul le contact change : sous la balle pour couper, derrière pour ne pas donner d’effet.',
        legende: { S: 'Serveur', R: 'Relanceur' }, schema: { j: [[100, 268, 'S', true], [100, 32, 'R']], b: [[100, 254, 88, 190], [88, 190, 80, 132]], c: zonesTt('court') } },
      { id: 'tt-serv-4b', titre: 'Remettre le service', source: 'eduscolBac', dispositif: 'Par 2. Le serveur varie ses services ; on travaille la remise.',
        but: 'Remettre chaque service pour empêcher l’attaque : poussette courte sur service court, remise longue et rapide sur service long.',
        reussite: '7 remises sur 10 que le serveur ne peut pas attaquer.', facile: 'Le serveur annonce son service.', dur: 'Attaquer soi-même les services trop longs.',
        conseil: 'Regarder la raquette du serveur au contact. Sur un service court, avancer le pied sous la table.',
        legende: { S: 'Serveur', R: 'Relanceur' }, schema: { j: [[100, 32, 'S'], [100, 268, 'R', true]], b: [[100, 46, 95, 110], [95, 110, 100, 200], [100, 254, 105, 132]], d: [[100, 268, 100, 250]] } },
    ]],
    rupture: [[
      { id: 'tt-rupt-1a', titre: 'La balle donnée', source: 'martinique', dispositif: 'Par 2. Le partenaire alterne des balles basses et des balles hautes (« données »).',
        but: 'Remettre les balles basses, et accélérer les balles hautes dans la table.',
        reussite: '6 balles hautes sur 10 accélérées dans la table.', facile: 'Le partenaire annonce la balle haute.', dur: 'Accélérer en visant un coin.',
        conseil: 'Attendre la balle au sommet du rebond pour la frapper. Une balle haute est une occasion : on ne la remet pas doucement.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 100, 200], [104, 254, 120, 80]] } },
      { id: 'tt-rupt-1b', titre: 'Pousser, pousser, frapper', source: 'martinique', dispositif: 'Par 2. On échange doucement.',
        but: 'Pousser trois balles, puis frapper la quatrième plus fort, toujours dans la table.',
        reussite: '6 séries sur 10 avec la frappe dans la table.', facile: 'La quatrième balle est envoyée haute par le partenaire.', dur: 'Frapper dans un coin.',
        conseil: 'Pour frapper : geste plus ample et plus rapide, raquette un peu fermée, on finit devant soi.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 96, 120], [104, 46, 104, 190], [108, 254, 132, 76]] } },
    ], [
      { id: 'tt-rupt-2a', titre: 'Le smash', source: 'creteil', dispositif: 'Par 2. Le partenaire envoie des balles hautes et ne cherche pas à les rattraper.',
        but: 'Smasher la balle haute pour qu’elle rebondisse dans la demi-table adverse et file loin derrière.',
        reussite: '5 smashs réussis de suite.', facile: 'Se lancer la balle soi-même : un rebond haut sur sa demi-table, puis smash.', dur: '8 smashs de suite, ou viser un coin.',
        conseil: 'Raquette fermée, geste de haut en bas et d’arrière en avant. Frapper la balle au plus haut, viser le centre de la table.',
        legende: { A: 'Smasheur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 100, 190], [104, 254, 110, 100]] } },
      { id: 'tt-rupt-2b', titre: 'Vite dans la diagonale', source: 'creteil', dispositif: 'Par 2, une balle, un chronomètre.',
        but: 'Faire 15 échanges en une minute dans la diagonale coup droit, puis dans la diagonale revers.',
        reussite: '15 échanges en une minute dans chaque diagonale.', facile: '10 échanges.', dur: '20 échanges, ou accélérer sur la balle haute.',
        conseil: 'Raquette fermée, trajectoires tendues. Prendre la balle tôt après le rebond.',
        legende: { A: 'Joueur 1', B: 'Joueur 2' }, schema: { j: [[125, 268, 'A', true], [75, 32, 'B', true]], b: [[122, 254, 78, 80], [78, 46, 122, 220]] } },
    ], [
      { id: 'tt-rupt-3a', titre: 'Pivoter et attaquer', source: 'creteil', dispositif: 'Par 2. Le partenaire envoie toutes les balles côté revers.',
        but: 'Échanger en revers, puis au bon moment se décaler pour attaquer en coup droit (pivot).',
        reussite: '4 pivots gagnants de suite.', facile: 'Le partenaire envoie une balle plus haute pour le pivot.', dur: 'Pivoter puis enchaîner un coup droit à droite.',
        conseil: 'Pour pivoter : un pas à gauche, puis tourner autour de son pied gauche pour être de profil (droitier).',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[75, 268, 'A', true], [125, 32, 'P']], b: [[122, 46, 78, 215], [72, 254, 130, 80]], d: [[80, 278, 58, 278]] } },
      { id: 'tt-rupt-3b', titre: 'Attaque contre bloc', source: 'eduscolCap', dispositif: 'Par 2. L’un attaque sur des balles poussées, l’autre bloque. On change toutes les 10 balles.',
        but: 'L’attaquant cherche le point ; le défenseur, près de la table, bloque pour remettre la balle.',
        reussite: '6 attaques sur 10 gagnantes, ou 6 blocs sur 10 remis.', facile: 'L’attaquant annonce le côté.', dur: 'Le défenseur peut contre-attaquer.',
        conseil: 'Attaquer : choisir la balle, frapper tôt. Bloquer : raquette fermée devant soi, peu de geste, on renvoie la vitesse.',
        legende: { A: 'Attaquant', D: 'Défenseur' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'D']], b: [[96, 254, 120, 76], [116, 46, 90, 205]] } },
    ], [
      { id: 'tt-rupt-4a', titre: 'Lifter puis frapper', source: 'creteil', dispositif: 'Par 2. Le partenaire envoie une balle coupée longue, puis bloque.',
        but: 'Lifter la balle coupée, puis frapper la balle bloquée pour finir le point.',
        reussite: '5 enchaînements gagnants sur 10.', facile: 'Balle coupée plus haute.', dur: 'Le partenaire bloque dans les deux coins.',
        conseil: 'Avancer sur la balle coupée, lever la raquette du bas vers le haut ; sur la balle suivante, se replacer et frapper tôt.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[110, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 110, 225], [108, 254, 100, 80], [100, 46, 120, 205], [118, 254, 67, 76]] } },
      { id: 'tt-rupt-4b', titre: 'Ouvrir et finir', source: 'eduscolCap', dispositif: 'Par 2, en opposition. On compte les points gagnés en 3 frappes au plus.',
        but: 'Ouvrir le point par une balle placée qui déséquilibre, puis finir par une frappe.',
        reussite: '6 points sur 10 gagnés en 3 frappes au plus.', facile: 'L’adversaire ne fait que remettre.', dur: 'Match normal, le point gagné ainsi compte double.',
        conseil: 'Ouvrir loin de l’adversaire ; frapper seulement la balle facile qui revient.',
        legende: { A: 'Joueur', R: 'Adversaire' }, schema: { j: [[100, 268, 'A', true], [80, 32, 'R']], b: [[100, 254, 132, 80], [128, 46, 110, 205], [110, 254, 67, 80]], d: [[90, 30, 125, 30]] } },
    ]],
    deplacement: [[
      { id: 'tt-depl-1a', titre: 'Le mini-tennis', source: 'creteil', dispositif: 'Par 2, sans table : un banc ou une corde fait le filet. Un rebond au sol avant de jouer.',
        but: 'Faire 15 échanges de suite en se déplaçant pour jouer chaque balle à bonne distance du corps.',
        reussite: '15 échanges de suite.', facile: 'Se rapprocher du filet, balle plus haute.', dur: 'Envoyer la balle à droite puis à gauche du partenaire.',
        conseil: 'Écarter les pieds pour être équilibré, raquette loin du corps. Commencer à se déplacer avant le rebond.',
        legende: { A: 'Joueur 1', B: 'Joueur 2' }, schema: { j: [[85, 268, 'A', true], [115, 32, 'B', true]], b: [[88, 254, 112, 90], [112, 46, 88, 210]], d: [[92, 278, 112, 278]] } },
      { id: 'tt-depl-1b', titre: 'Coup droit à droite, revers à gauche', source: 'creteil', dispositif: 'Par 2. On joue tout droit dans sa demi-table.',
        but: 'Tenir 15 échanges en jouant en coup droit sur la partie droite de sa table et en revers sur la partie gauche (droitier).',
        reussite: '15 échanges en respectant le côté.', facile: '10 échanges.', dur: 'Le partenaire choisit le côté.',
        conseil: 'Se déplacer le plus tôt possible. Attention à la prise de raquette en passant du coup droit au revers.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 125, 215], [100, 46, 75, 215]], d: [[106, 278, 126, 278], [94, 278, 74, 278]] } },
    ], [
      { id: 'tt-depl-2a', titre: 'Toucher le plot', source: 'creteil', dispositif: 'Par 2. Deux plots au sol derrière le joueur, un de chaque côté.',
        but: 'Après chaque renvoi, toucher un plot avec la raquette avant de rejouer, jamais deux fois de suite le même.',
        reussite: '10 échanges sans interruption.', facile: 'Un seul plot, au milieu.', dur: 'Plots plus écartés, ou 15 échanges.',
        conseil: 'Ne jamais quitter la balle des yeux, même en touchant le plot. Se replacer vite.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 100, 200]], d: [[94, 274, 70, 290], [106, 274, 130, 290]], c: [[62, 284, 14, 10, ''], [124, 284, 14, 10, '']] } },
      { id: 'tt-depl-2b', titre: 'Le couloir interdit', source: 'creteil', dispositif: 'Par 2. Un couloir au milieu de la table, large comme une raquette.',
        but: 'Tenir 15 échanges sans jouer dans le couloir, et jamais 3 fois de suite du même côté.',
        reussite: '15 échanges en respectant les règles.', facile: '10 échanges.', dur: 'Jamais 2 fois de suite du même côté.',
        conseil: 'De profil en coup droit, pieds parallèles en revers. Revenir au centre après chaque balle.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 72, 100], [104, 254, 128, 100]], d: [[92, 278, 74, 278], [108, 278, 126, 278]], c: [[88, 62, 24, 86, 'interdit']] } },
    ], [
      { id: 'tt-depl-3a', titre: 'Revers, pivot, coup droit', source: 'vihiers', dispositif: 'Par 2. Le partenaire envoie une balle au revers, une au milieu, une au coup droit.',
        but: 'Jouer revers, puis pivot en coup droit, puis coup droit en grand déplacement. 10 séries.',
        reussite: '6 séries sur 10 sans faute.', facile: 'Seulement revers puis coup droit.', dur: 'Le partenaire change l’ordre.',
        conseil: 'Rester fléchi. Pas chassés : on ne croise pas les jambes. Se replacer après chaque frappe.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 75, 215], [100, 46, 125, 215]], d: [[92, 278, 70, 278], [74, 286, 128, 286]] } },
      { id: 'tt-depl-3b', titre: 'Débordé, replacé', source: 'martinique', dispositif: 'Par 2. Le partenaire envoie les balles n’importe où sur la demi-table.',
        but: 'Remettre chaque balle au milieu de la table adverse, en revenant au centre après chaque frappe.',
        reussite: '10 balles remises sur 15.', facile: 'Le partenaire joue moins vite.', dur: 'Remettre la balle dans un coin choisi.',
        conseil: 'Distinguer le temps du déplacement et le temps de la frappe : on se place, puis on frappe équilibré.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 46, 60, 225], [104, 46, 140, 225], [100, 254, 100, 100]], d: [[94, 278, 66, 278], [106, 278, 134, 278]] } },
    ], [
      { id: 'tt-depl-4a', titre: 'Avancer, reculer', source: 'eduscolCap', dispositif: 'Par 2. Le partenaire alterne une balle courte et une balle longue et rapide.',
        but: 'Avancer pour remettre la balle courte, reculer pour défendre la balle longue, sans faute.',
        reussite: '8 balles sur 12 remises.', facile: 'Le partenaire annonce « court » ou « long ».', dur: 'Ordre au hasard.',
        conseil: 'Revenir à mi-distance après chaque balle. Pied droit sous la table pour la balle courte (droitier).',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 100, 160], [104, 46, 110, 228]], d: [[96, 262, 96, 246], [106, 274, 106, 290]] } },
      { id: 'tt-depl-4b', titre: 'Irrégulier sur toute la table', source: 'vihiers', dispositif: 'Par 2. Le partenaire place les balles n’importe où, le joueur remet toujours au même endroit.',
        but: 'Couvrir toute la table en coup droit et en revers, se replacer après chaque balle.',
        reussite: '12 balles remises sur 15.', facile: 'Le partenaire joue moins vite.', dur: 'Le joueur doit lui aussi placer ses balles.',
        conseil: 'Pas chassés, jambes fléchies. On se replace pendant que la balle part chez l’adversaire.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P', true]], b: [[96, 46, 58, 220], [104, 46, 142, 220], [100, 46, 100, 160]], d: [[92, 280, 60, 280], [108, 280, 140, 280]] } },
    ]],
    effets: [[
      { id: 'tt-eff-1a', titre: 'La balle qui revient', source: 'creteil', dispositif: 'Seul ou par 2, une table, plusieurs balles.',
        but: 'Faire rebondir la balle sur sa demi-table, puis la frapper par-dessous pour qu’elle passe le filet et rebondisse plusieurs fois chez l’adversaire.',
        reussite: '5 balles qui rebondissent au moins 2 fois sur la demi-table adverse.', facile: 'Lancer la balle avec la main en la faisant tourner vers l’arrière, pour voir l’effet.', dur: '5 rebonds, comme dans la fiche suivante.',
        conseil: 'Raquette ouverte, on frotte le dessous de la balle en allant vers l’avant.',
        legende: { A: 'Joueur' }, schema: { j: [[100, 268, 'A', true]], b: [[100, 254, 100, 215], [100, 215, 100, 120]], c: zonesTt('court') } },
      { id: 'tt-eff-1b', titre: 'La poussette', source: 'vihiers', dispositif: 'Par 2. Échanges lents, balles basses.',
        but: 'Tenir 10 échanges en poussette : raquette ouverte, petite balle coupée qui reste basse.',
        reussite: '10 poussettes de suite.', facile: 'Poussette en revers seulement.', dur: 'Poussette placée, droite puis gauche.',
        conseil: 'Geste court vers l’avant, raquette ouverte sous la balle. Avancer vers la table.',
        legende: { A: 'Joueur 1', B: 'Joueur 2' }, schema: { j: [[100, 258, 'A', true], [100, 42, 'B', true]], b: [[96, 244, 96, 132], [104, 56, 104, 168]] } },
    ], [
      { id: 'tt-eff-2a', titre: 'Le coupé', source: 'creteil', dispositif: 'Par 2. Le partenaire envoie des balles neutres au milieu.',
        but: 'Renvoyer avec un effet coupé : la balle doit pouvoir faire 2 rebonds sur la demi-table adverse.',
        reussite: '5 balles coupées de suite.', facile: 'Se lancer la balle soi-même après un rebond sur sa demi-table.', dur: 'Couper dans les 4 zones.',
        conseil: 'Le geste part de l’épaule et va vers l’avant, raquette ouverte. Au début, donner de la hauteur pour passer le filet.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 100, 200], [104, 254, 104, 128]], c: zonesTt('court') } },
      { id: 'tt-eff-2b', titre: 'Le lift', source: 'creteil', dispositif: 'Par 2. Le partenaire envoie des balles neutres au milieu.',
        but: 'Renvoyer avec un effet lifté : la balle monte puis plonge sur la table et file vers l’avant.',
        reussite: '5 balles liftées de suite.', facile: 'Après un rebond au sol, lifter vers la table adverse.', dur: '7 balles sur 10 dans la zone du fond.',
        conseil: 'Le geste part du bassin et monte vers l’avant jusqu’à la hauteur des épaules, raquette fermée.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 100, 200], [104, 254, 104, 76]], c: zonesTt('long') } },
    ], [
      { id: 'tt-eff-3a', titre: 'Lifter une balle coupée', source: 'creteil', dispositif: 'Par 2. Après un échange, le partenaire envoie une balle coupée longue.',
        but: 'Renvoyer la balle coupée avec un effet lifté.',
        reussite: '8 balles coupées sur 10 renvoyées liftées.', facile: 'Balle coupée moins forte, plus haute.', dur: 'Lifter dans un coin annoncé.',
        conseil: 'Avancer sur la balle coupée : elle s’arrête plus vite qu’on ne croit. Trajet de la raquette du bas vers le haut et l’avant.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[100, 46, 100, 225], [104, 254, 122, 76]], d: [[100, 278, 100, 262]] } },
      { id: 'tt-eff-3b', titre: 'Coupé dans les 4 zones', source: 'creteil', dispositif: 'Par 2. Le partenaire envoie des balles neutres. La demi-table adverse est en 4 zones.',
        but: 'Atteindre chaque zone au moins une fois en 10 balles, toujours avec un effet coupé.',
        reussite: 'Les 4 zones atteintes en 10 balles coupées.', facile: '2 zones.', dur: 'Alterner coupé court et lifté long.',
        conseil: 'Orienter ses appuis vers la zone visée. Pour les zones longues en coupé, viser un peu plus court : la balle porte.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 67, 134], [104, 254, 133, 76]], c: zonesTt('coinG', 'coinD', 'courtG', 'courtD') } },
    ], [
      { id: 'tt-eff-4a', titre: 'Lire l’effet', source: 'vihiers', dispositif: 'Par 2. Le partenaire sert coupé, lifté ou sans effet, sans prévenir.',
        but: 'Reconnaître l’effet et adapter sa remise : raquette ouverte sur balle coupée, fermée sur balle liftée.',
        reussite: '7 remises sur 10 dans la table.', facile: 'Deux effets seulement, coupé ou sans effet.', dur: 'Remettre en plaçant la balle.',
        conseil: 'Coupée : la balle descend de la raquette, on ouvre. Liftée : elle monte, on ferme. Regarder le geste du serveur.',
        legende: { S: 'Serveur', A: 'Joueur' }, schema: { j: [[100, 32, 'S'], [100, 268, 'A', true]], b: [[100, 46, 95, 110], [95, 110, 100, 210], [100, 254, 100, 90]] } },
      { id: 'tt-eff-4b', titre: 'Coupé court, lifté long', source: 'creteil', dispositif: 'Par 2, en coopération puis en opposition.',
        but: 'Dans l’échange, alterner une poussette courte et un lift long pour gêner l’adversaire.',
        reussite: '6 séries sur 10 sans faute.', facile: 'En coopération seulement.', dur: 'En match : point gagné sur un lift long = 2 points.',
        conseil: 'Poussette : raquette ouverte, geste court. Lift : on attend que la balle descende, puis on monte vers l’avant.',
        legende: { A: 'Joueur', P: 'Partenaire' }, schema: { j: [[100, 268, 'A', true], [100, 32, 'P']], b: [[96, 254, 92, 132], [104, 254, 110, 76]], c: zonesTt('court', 'long') } },
    ]],
    roles: [[
      { id: 'tt-role-1', titre: 'L’arbitre annonce le score', source: 'martinique', dispositif: 'Par 3 : deux joueurs et un arbitre. Match en 11 points, puis on tourne.',
        but: 'L’arbitre annonce le score à chaque point, celui du serveur en premier, et change de serveur tous les 2 points.',
        reussite: 'Un match entier sans erreur de score ni de service.', facile: 'Une feuille de score pour s’aider.', dur: 'Repérer aussi les services fautifs.',
        conseil: 'Rester concentré sur tout le match, annoncer d’une voix claire, ne pas prendre parti.',
        legende: { A: 'Arbitre', J: 'Joueurs' }, schema: { j: [[100, 268, 'J'], [100, 32, 'J'], [172, 150, 'A', true]], b: [] } },
    ], [
      { id: 'tt-role-2', titre: 'L’observateur relève', source: 'eduscolBac', dispositif: 'Par 4 : deux joueurs, un arbitre, un observateur avec une fiche.',
        but: 'Noter pour un joueur comment il gagne ses points : service, balle placée, accélération, ou faute de l’adversaire.',
        reussite: 'Une fiche complète et juste sur tout le match.', facile: 'Un seul critère : les points gagnés au service.', dur: 'Dire au joueur son point fort et son point faible.',
        conseil: 'Regarder un seul joueur. Une croix par point, tout de suite.',
        legende: { O: 'Observateur', A: 'Arbitre', J: 'Joueurs' }, schema: { j: [[100, 268, 'J'], [100, 32, 'J'], [172, 150, 'A'], [28, 220, 'O', true]], b: [] } },
    ], [
      { id: 'tt-role-3', titre: 'Le coach', source: 'eduscolBac', dispositif: 'Par 2 contre 2 : pendant le simple de l’un, l’autre le coache.',
        but: 'Donner un conseil précis entre deux sets (un point fort à utiliser, un point faible de l’adversaire), et choisir le moment d’un temps mort.',
        reussite: 'Un conseil précis, appliqué par le joueur dans le set suivant.', facile: 'Choisir le conseil dans une liste donnée.', dur: 'Changer de conseil selon l’évolution du score.',
        conseil: 'Un seul conseil à la fois, court, et toujours encourageant.',
        legende: { C: 'Coach', J: 'Joueurs' }, schema: { j: [[100, 268, 'J'], [100, 32, 'J'], [30, 270, 'C', true]], b: [] } },
    ], [
      { id: 'tt-role-4', titre: 'Le coach qui analyse', source: 'eduscolBac', dispositif: 'Par 4 : deux joueurs, un observateur-coach par joueur, avec une fiche de relevé.',
        but: 'À partir des chiffres relevés, proposer au joueur un projet de jeu (deux idées : un coup fort à utiliser, un point faible adverse à viser), puis vérifier s’il a marché.',
        reussite: 'Un projet appuyé sur les chiffres, et un bilan juste en fin de match.', facile: 'Une seule idée.', dur: 'Adapter le projet pendant le set, au temps mort.',
        conseil: 'Partir des chiffres (où sont perdus les points ?) et dire au joueur quoi faire, pas seulement ce qui ne va pas.',
        legende: { C: 'Coachs', J: 'Joueurs' }, schema: { j: [[100, 268, 'J'], [100, 32, 'J'], [30, 270, 'C', true], [170, 30, 'C', true]], b: [] } },
    ]],
  },
  // Matchs à thème : une règle de score qui fait travailler le thème en vrai match (jouer, s'entraîner, rejouer).
  jeux: {
    coupdroit: [
      { id: 'tt-jeu-cd-1', titre: 'Coup droit roi', regle: 'Un point gagné sur un coup droit (frappe ou lift) vaut 2 points.' },
      { id: 'tt-jeu-cd-2', titre: 'Tout en coup droit', source: 'vihiers', regle: 'Le joueur le plus à l’aise ne joue qu’en coup droit (il doit pivoter) ; l’autre joue librement.' },
    ],
    revers: [
      { id: 'tt-jeu-rv-1', titre: 'Revers d’abord', source: 'creteil', regle: 'Les deux premières balles après le service se jouent en revers, dans la diagonale revers ; ensuite le jeu est libre.' },
      { id: 'tt-jeu-rv-2', titre: 'La diagonale revers', source: 'creteil', regle: 'Match sur la seule diagonale revers (demi-table) : une balle hors de la diagonale fait perdre le point.' },
    ],
    continuite: [
      { id: 'tt-jeu-cont-1', titre: 'Échange lancé', source: 'creteil', regle: 'Le point ne commence qu’après 4 renvois de suite ; ensuite on joue pour gagner.' },
      { id: 'tt-jeu-cont-2', titre: 'Moins de fautes', regle: 'Une faute sans être gêné (filet ou dehors sur une balle facile) donne 2 points à l’adversaire.' },
    ],
    placement: [
      { id: 'tt-jeu-plac-1', titre: 'Couloir interdit', source: 'creteil', regle: 'Une balle qui tombe dans le couloir du milieu (large comme une raquette) fait perdre le point.' },
      { id: 'tt-jeu-plac-2', titre: 'Le coin rapporte', source: 'eduscolCap', regle: 'Un point gagné par une balle dans un coin de la table adverse vaut 2 points.' },
    ],
    service: [
      { id: 'tt-jeu-serv-1', titre: 'Deux chances et bonus', source: 'nancy', regle: 'Deux chances au service. Un point marqué sur le service ou sur la balle suivante rapporte 1 point de bonus.' },
      { id: 'tt-jeu-serv-2', titre: 'Cinq services de suite', source: 'nancy', regle: 'Chacun garde le service 5 fois de suite. On compte aussi les points marqués sur le service ou la balle suivante.' },
    ],
    rupture: [
      { id: 'tt-jeu-rupt-1', titre: 'Smash qui compte double', source: 'creteil', regle: 'Un point gagné sur un smash ou une frappe accélérée vaut 2 points.' },
      { id: 'tt-jeu-rupt-2', titre: 'Balle haute, balle attaquée', source: 'martinique', regle: 'Une balle haute doit être attaquée : la remettre doucement donne le point à l’adversaire.' },
    ],
    deplacement: [
      { id: 'tt-jeu-depl-1', titre: 'Toute la table', source: 'creteil', regle: 'Interdit de jouer 2 fois de suite du même côté de la table adverse.' },
      { id: 'tt-jeu-depl-2', titre: 'Le pivot payant', source: 'creteil', regle: 'Un point gagné en coup droit sur une balle arrivée côté revers (pivot) vaut 2 points.' },
    ],
    effets: [
      { id: 'tt-jeu-eff-1', titre: 'Service à effet', source: 'creteil', regle: 'Chaque service doit être coupé ou lifté, annoncé avant de servir.' },
      { id: 'tt-jeu-eff-2', titre: 'Poussette d’abord', source: 'vihiers', regle: 'Les deux premiers renvois du point se jouent en poussette ; ensuite le jeu est libre.' },
    ],
    roles: [
      { id: 'tt-jeu-role-1', titre: 'Match arbitré et coaché', source: 'eduscolBac', regle: 'Un arbitre annonce le score, un coach donne un conseil à chaque changement de côté et peut demander un temps mort.' },
      { id: 'tt-jeu-role-2', titre: 'Rencontre par équipes', source: 'eduscolCap', regle: 'Équipes de 2 : un simple jusqu’à 7, l’autre simple de 7 à 14, le double de 14 à 21. Celui qui ne joue pas coache.' },
    ],
  },
  dessiner: schemaTableTt,
};

const BANQUES_DIFF = { tt: BANQUE_TT };
// Les 4 degrés de maîtrise du carnet (mêmes noms et mêmes couleurs que les compétences).
const NIVEAUX_DIFF = { 1: 'maîtrise insuffisante', 2: 'maîtrise fragile', 3: 'maîtrise satisfaisante', 4: 'très bonne maîtrise' };
const DEGRE_MAX_DIFF = 4;
// Une note ou une partie (en part du maximum) devient un degré avec les seuils de la classe (comme les degrés
// pré-remplis d'après la note) ; un degré de compétence est repris tel quel.
const niveauPartDiff = (p, seuils) => { const s = p * 20, [s2, s3, s4] = seuils; return s >= s4 ? 4 : s >= s3 ? 3 : s >= s2 ? 2 : 1; };
const niveauDegreDiff = d => Math.min(DEGRE_MAX_DIFF, Math.max(1, +d));

function cfgDiff(c) {
  return ((etatOutils.differencier ??= {})[c.id] ??= { apsa: 'tt', onglet: 'reperer', obs: {}, type: 'besoins', nbAteliers: 3, parTable: 2, modeTables: 'niveau' });
}
const banqueDiff = cfg => BANQUES_DIFF[cfg.apsa] || BANQUE_TT;
const axesMoteursDiff = (b, cfg) => b.axes.filter(a => !a.role && !(cfg.axesOff || []).includes(a.id));
const axeDiff = (b, id) => b.axes.find(a => a.id === id);
const nomAxeDiff = (b, id) => axeDiff(b, id)?.nom || id;
const teinteDiff = (b, id) => axeDiff(b, id)?.teinte ?? 0;
const milieuDiff = l => [...l].sort()[Math.floor((l.length - 1) / 2)];

/* ---------- Ce que le carnet sait de chaque élève ---------- */

// Les évaluations de la classe dans cette activité, de la plus ancienne à la plus récente.
function evalsDiff(c, b) {
  const est = apsa => { const a = sansAccent(apsa || '').toLowerCase().trim(); return b.motsApsa.some(m => a === m || a.includes(m) && m.length > 3); };
  return Donnees.liste('evals', e => e.classeId === c.id && est(e.apsa)).sort((x, y) => (x.date || '').localeCompare(y.date || ''));
}
// Ce que désigne un intitulé (partie de barème, compétence) : des thèmes, « global », ou rien.
function themesIntituleDiff(b, texte) {
  const t = sansAccent(texte || '').toLowerCase();
  const axes = b.axes.filter(a => a.mots.test(t)).map(a => a.id);
  if (axes.length) return axes;
  if (b.motsIgnores.test(t)) return [];
  return b.motsGlobal.test(t) ? ['global'] : [];
}
// Ce qui a servi, pour l'explication : [{ eval, intitule, cibles }].
function lectureEvalsDiff(evals, b) {
  const l = [];
  for (const e of evals) {
    l.push({ e, intitule: 'Note de l’évaluation', cibles: ['global'] });
    for (const p of partiesEval(e)) l.push({ e, intitule: 'Partie « ' + p.nom + ' »', cibles: themesIntituleDiff(b, p.nom) });
    for (const a of competencesEval(e)) l.push({ e, intitule: `${a.code} ${a.texte}`, cibles: themesIntituleDiff(b, a.texte) });
  }
  return l;
}

// Niveaux d'un élève : { axes: { axe: { n, src, detail } }, global: { n, src, detail } }.
// Ordre de priorité : ton observation dans l'outil, puis la donnée la plus récente qui parle du thème, puis le niveau de jeu général.
// Un atelier réussi relève le niveau (on propose au moins le niveau suivant).
// Une source choisie par l'enseignant (cfg.sources[thème]) l'emporte sur les rattachements automatiques.
function niveauxEleveDiff(cfg, b, evals, id, seuilsDef = seuilsDefaut()) {
  const axes = {}, obs = cfg.obs[id] || {}, glob = [], choix = sourcesChoisiesDiff(cfg);
  const poser = (cibles, n, detail) => {
    for (const k of cibles) {
      if (choix[k]) continue; // (thème réglé à la main : on n'écoute que sa source)
      if (k === 'global') glob.push({ n, detail });
      else axes[k] = { n, src: 'carnet', detail };
    }
  };
  for (const [k, src] of Object.entries(choix)) {
    const v = src === 'aucune' ? null : lireSourceDiff(src, id, seuilsDef);
    if (!v) continue;
    if (k === 'global') glob.push(v); else axes[k] = { ...v, src: 'carnet' };
  }
  for (const e of evals) {
    const quand = e.date ? ` (${dateCourte(e.date)})` : '', seuils = e.seuils || seuilsDef;
    const note = nombre(Donnees.note(e.id, id));
    // (Le degré de jeu réglé à la main : déjà posé plus haut, avant les notes lues automatiquement.)
    if (note !== null && e.max) poser(['global'], niveauPartDiff(note / e.max, seuils), `${e.titre || 'Évaluation'}${quand} : ${fmt(note)}/${fmt(e.max)}`);
    for (const p of partiesEval(e)) {
      const v = nombre(Donnees.note(e.id, id, clePartie(p)));
      if (v !== null && p.max) poser(themesIntituleDiff(b, p.nom), niveauPartDiff(v / p.max, seuils), `${p.nom}${quand} : ${fmt(v)}/${fmt(p.max)}`);
    }
    for (const a of competencesEval(e)) {
      const n = Donnees.noteComplete(e.id, id, a.id);
      // (Un degré rempli d'après la note n'apporte rien de plus que la note.)
      if (!n?.valeur || n.auto || !/^[1-4]$/.test(n.valeur)) continue;
      poser(themesIntituleDiff(b, a.texte), niveauDegreDiff(n.valeur), `${a.code}${quand} : degré ${n.valeur}`);
    }
  }
  const global = obs.global ? { n: obs.global, src: 'obs', detail: 'Ton observation' }
    : glob.length ? { n: glob.at(-1).n, src: 'carnet', detail: glob.at(-1).detail } : null;
  for (const a of b.axes) {
    if (obs[a.id]) axes[a.id] = { n: obs[a.id], src: 'obs', detail: 'Ton observation' };
    else if (!axes[a.id] && global && !a.role) axes[a.id] = { n: global.n, src: 'global', detail: 'D’après le degré de jeu' };
    const r = cfg.reussites?.[id]?.[a.id];
    if (axes[a.id] && r && axes[a.id].n <= r) axes[a.id] = { ...axes[a.id], n: Math.min(DEGRE_MAX_DIFF, r + 1), detail: axes[a.id].detail + ` · situation de degré ${r} réussie` };
  }
  return { axes, global };
}

/* ---------- 🎯 Sur quoi se baser pour chaque thème ----------
   cfg.sources = { thème | 'global': 'aucune' | 'evalId|note' | 'evalId|part:idPartie' | 'evalId|comp:idCompétence' }.
   Absent = automatique (les mots des parties et des compétences). Propre à la classe. */
const sourcesChoisiesDiff = cfg => Object.fromEntries(Object.entries(cfg.sources || {}).filter(([, v]) => v && v !== 'auto'));
function decoderSourceDiff(src) {
  const k = src.indexOf('|');
  if (k < 0) return null;
  const e = Donnees.get('evals', src.slice(0, k)), quoi = src.slice(k + 1);
  if (!e) return null;
  if (quoi === 'note') return { e, sorte: 'note', nom: `Note /${fmt(e.max)}`, max: e.max };
  if (quoi.startsWith('part:')) { const p = partiesEval(e).find(x => x.id === quoi.slice(5)); return p && { e, sorte: 'part', cle: clePartie(p), nom: `Partie « ${p.nom} » /${fmt(p.max)}`, max: p.max }; }
  if (quoi.startsWith('comp:')) { const a = competencesEval(e).find(x => x.id === quoi.slice(5)); return a && { e, sorte: 'comp', cle: a.id, nom: `${a.code} ${a.texte}` }; }
  return null;
}
/* Colonne d'une leçon (source « L|séance|donnée ») :
   échelle 1 à 4 → le degré tel quel ; liste ordonnée (médailles, cotations…) → sa place dans la liste, ramenée à 1-4 ;
   temps, distance, nombre → le rang de l'élève dans sa classe, en 4 groupes égaux (quart le plus fort = 4 ;
   un temps : plus court = mieux ; un nombre : plus grand = mieux). Une colonne de texte ne donne rien. */
const indicSourceDiff = ind => ind && ind.type !== 'texte' && !(ind.type === 'choix' && !ind.suivi);
function lireLeconDiff(src, id) {
  const [, sid, iid] = src.split('|'), s = Donnees.get('seances', sid), ind = s?.indicateurs?.find(x => x.id === iid);
  if (!indicSourceDiff(ind)) return null;
  const brut = valeurCase(s.id, id, ind.id), quand = s.date ? ` (${dateCourte(s.date)})` : '', nom = `${s.titre || 'Leçon'}${quand}, ${ind.nom}`;
  if (!brut) return null;
  if (ind.type === 'echelle') return /^[1-4]$/.test(brut) ? { n: +brut, detail: `${nom} : degré ${brut}` } : null;
  if (ind.type === 'choix') {
    const k = (ind.options || []).indexOf(brut), nb = (ind.options || []).length;
    return k < 0 ? null : { n: nb > 1 ? 1 + Math.round(3 * k / (nb - 1)) : 4, detail: `${nom} : ${brut}` };
  }
  const v = valeurSuivie(ind, brut);
  if (v === null) return null;
  const sens = ind.type === 'temps' ? -1 : 1;
  const toutes = elevesDe(s.classeId).map(el => valeurSuivie(ind, valeurCase(s.id, el.id, ind.id))).filter(x => x !== null).sort((a, b) => (a - b) * sens);
  const rang = toutes.filter(x => (x - v) * sens < 0).length; // (combien font moins bien)
  return { n: Math.min(4, 1 + Math.floor(4 * rang / toutes.length)), detail: `${nom} : ${brut} (rang dans la classe)` };
}

// Le degré d'un élève d'après une source choisie (null : pas de valeur).
function lireSourceDiff(src, id, seuilsDef) {
  if (src.startsWith('L|')) return lireLeconDiff(src, id);
  const s = decoderSourceDiff(src);
  if (!s) return null;
  const quand = s.e.date ? ` (${dateCourte(s.e.date)})` : '', titre = s.e.titre || 'Évaluation';
  if (s.sorte === 'comp') {
    const v = Donnees.note(s.e.id, id, s.cle);
    return /^[1-4]$/.test(v || '') ? { n: niveauDegreDiff(v), detail: `${titre}${quand}, ${resumeTexte(s.nom, 40)} : degré ${v}` } : null;
  }
  const v = nombre(s.sorte === 'note' ? Donnees.note(s.e.id, id) : Donnees.note(s.e.id, id, s.cle));
  if (v === null || !s.max) return null;
  return { n: niveauPartDiff(v / s.max, s.e.seuils || seuilsDef), detail: `${titre}${quand}, ${s.sorte === 'note' ? 'note' : s.nom.replace(/ \/.*$/, '')} : ${fmt(v)}/${fmt(s.max)}` };
}
// La liste déroulante d'un thème : automatique, aucune, puis chaque évaluation de la classe (celles de l'activité d'abord).
function choixSourceDiff(c, b, cfg, k, evalsApsa) {
  const actuel = cfg.sources?.[k] || 'auto', apsa = new Set(evalsApsa.map(e => e.id));
  const evals = [...evalsApsa, ...evalsDe(c.id).filter(e => !apsa.has(e.id)).sort((x, y) => (y.date || '').localeCompare(x.date || ''))];
  const opt = (v, t) => `<option value="${esc(v)}" ${v === actuel ? 'selected' : ''}>${esc(t)}</option>`;
  return `<select data-osd-source="${k}" aria-label="Source pour ${esc(k === 'global' ? 'le degré de jeu' : nomAxeDiff(b, k))}">
    ${opt('auto', 'Automatique (d’après les mots)')}${opt('aucune', 'Rien : seulement mes observations')}
    ${evals.map(e => `<optgroup label="${esc(`${e.titre || 'Évaluation'}${e.apsa ? ' · ' + e.apsa : ''}${e.date ? ' · ' + dateCourte(e.date) : ''}`)}">
      ${opt(`${e.id}|note`, `Note de l’évaluation /${fmt(e.max)}`)}
      ${partiesEval(e).map(p => opt(`${e.id}|part:${p.id}`, `Partie : ${p.nom} /${fmt(p.max)}`)).join('')}
      ${competencesEval(e).map(a => opt(`${e.id}|comp:${a.id}`, `Compétence : ${resumeTexte(`${a.code} ${a.texte}`, 70)}`)).join('')}
    </optgroup>`).join('')}
    ${leconsSourcesDiff(c, b).map(s => `<optgroup label="${esc(`${ucf(mot('lecon'))} : ${s.titre || 'sans nom'}${s.date ? ' · ' + dateCourte(s.date) : ''}`)}">
      ${s.indicateurs.filter(indicSourceDiff).map(ind => opt(`L|${s.id}|${ind.id}`, `${ind.nom}${ind.texte && ind.texte !== ind.nom ? ' — ' + resumeTexte(ind.texte, 50) : ''} (${TYPES_INDIC[ind.type] || ind.type})`)).join('')}
    </optgroup>`).join('')}
  </select>`;
}
// Les leçons de la classe qui ont au moins une colonne utilisable : celles de l'activité d'abord, les plus récentes en tête.
function leconsSourcesDiff(c, b) {
  const deLApsa = s => { const a = sansAccent(`${s.apsa || ''} ${s.titre || ''}`).toLowerCase(); return b.motsApsa.some(m => m.length > 3 && a.includes(m)); };
  return seancesDe(c.id).filter(s => (s.indicateurs || []).some(indicSourceDiff)).reverse()
    .sort((x, y) => deLApsa(y) - deLApsa(x));
}
let sourcesThemesDiffOuvertes = false;
function htmlSourcesThemesDiff(c, cfg, d) {
  const b = d.b, n = Object.keys(sourcesChoisiesDiff(cfg)).length;
  const lignes = [['global', 'Degré de jeu'], ...b.axes.filter(a => a.role || !(cfg.axesOff || []).includes(a.id)).map(a => [a.id, a.nom])];
  return `<details class="carte sources-themes-diff" data-osd-details="sources-themes" ${sourcesThemesDiffOuvertes ? 'open' : ''}>
    <summary>🎯 Sur quoi se baser pour chaque thème <span class="aide">${n ? `${n} thème${n > 1 ? 's' : ''} réglé${n > 1 ? 's' : ''} à la main` : 'tout est automatique'}</span></summary>
    <p class="aide">Pour chaque thème, choisis ce qui donne les premiers degrés : la note, une partie de barème ou une compétence d’une évaluation, ou une colonne d’une ${esc(motMin('lecon'))} (degré 1 à 4 tel quel, médaille ou liste ramenée à 1-4, temps ou nombre selon le rang dans la classe). Tu corriges ensuite élève par élève en touchant les cases.</p>
    <div class="grille-sources-diff">${lignes.map(([k, nom]) => `<label><span>${k === 'global' ? '' : `<span class="pastille-volley teinte-volley-${teinteDiff(b, k)}" aria-hidden="true"></span> `}${esc(nom)}</span>
      ${choixSourceDiff(c, b, cfg, k, d.evals)}</label>`).join('')}</div>
    ${n ? '<button data-osd="sources-auto">Tout remettre en automatique</button>' : ''}
  </details>`;
}

// Les thèmes de l'élève, du plus urgent au moins urgent : niveau le plus bas d'abord ; à égalité, l'ordre conseillé pour son niveau de jeu.
function besoinsDiff(cfg, b, niv) {
  const ref = niv.global?.n || milieuDiff(Object.values(niv.axes).map(x => x.n)) || 1, ordre = b.priorites[ref] || b.priorites[1];
  return axesMoteursDiff(b, cfg).filter(a => niv.axes[a.id]).map(a => ({ axe: a.id, ...niv.axes[a.id] }))
    .sort((x, y) => x.n - y.n || ordre.indexOf(x.axe) - ordre.indexOf(y.axe));
}

// Tout ce qu'il faut pour la classe (élèves présents) : niveaux et besoins de chacun.
function diagnosticClasseDiff(c, cfg) {
  const b = banqueDiff(cfg), evals = evalsDiff(c, b), presents = presentsOutil(c).map(el => el.id), par = {};
  const seuils = seuilsClasse(Donnees.get('classes', c.id) || c);
  for (const id of presents) { const niv = niveauxEleveDiff(cfg, b, evals, id, seuils); par[id] = { niv, besoins: besoinsDiff(cfg, b, niv) }; }
  return { b, evals, presents, par };
}

/* ---------- Fiches ---------- */

const fichesPersoDiff = () => Donnees.get('reglages', 'fichesDiff')?.fiches || [];
const ecrireFichesPersoDiff = fiches => Donnees.ecrire('reglages', { id: 'fichesDiff', fiches });
const listeSituationsDiff = (b, axe, niveau) => [...(b.situations[axe]?.[niveau - 1] || []), ...fichesPersoDiff().filter(f => f.apsa === b.id && f.axe === axe && f.niveau === niveau)];
function situationDiff(b, axe, niveau, rang = 0) {
  const l = listeSituationsDiff(b, axe, niveau), s = l.length ? l[rang % l.length] : null;
  return s && { ...s, ...etatOutils.differencierFiches?.[s.id] }; // (le texte corrigé par l'enseignant passe devant)
}
function jeuDiff(b, axe, rang = 0) {
  const l = b.jeux[axe] || [], s = l.length ? l[rang % l.length] : null;
  return s && { ...s, ...etatOutils.differencierFiches?.[s.id] };
}
const nomSourceDiff = k => (SOURCES_DIFF[k] ? SOURCES_DIFF[k].nom : '');

// Table de tennis de table vue de dessus (SVG ; couleurs dans style.css, la CSP interdit le style en ligne).
function schemaTableTt(sit) {
  const sc = sit.schema;
  const fleche = ([x1, y1, x2, y2], classe) => {
    const lg = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / lg, uy = (y2 - y1) / lg;
    const a = `${x2},${y2} ${x2 - 8 * ux + 4.5 * uy},${y2 - 8 * uy - 4.5 * ux} ${x2 - 8 * ux - 4.5 * uy},${y2 - 8 * uy + 4.5 * ux}`;
    return `<line class="${classe}" x1="${x1}" y1="${y1}" x2="${x2 - 6 * ux}" y2="${y2 - 6 * uy}"/><polygon class="${classe}-tete" points="${a}"/>`;
  };
  return `<svg class="schema-volley schema-tt" viewBox="0 0 200 300" role="img" aria-label="Schéma de la situation : ${esc(sit.titre)}">
    <rect class="table-tt" x="50" y="60" width="100" height="180" rx="2"/>
    <line class="mediane-tt" x1="100" y1="60" x2="100" y2="240"/>
    <line class="filet-volley" x1="40" y1="150" x2="160" y2="150"/>
    ${(sc.c || []).map(([x, y, l, h, t]) => `<rect class="cible-volley" x="${x}" y="${y}" width="${l}" height="${h}" rx="2"/>${t ? `<text class="texte-cible-volley" x="${x + l / 2}" y="${y + h / 2 + 4}" text-anchor="middle">${esc(t)}</text>` : ''}`).join('')}
    ${(sc.b || []).map(f => fleche(f, 'balle-volley')).join('')}
    ${(sc.d || []).map(f => fleche(f, 'pas-volley')).join('')}
    ${sc.j.map(([x, y, l, principal]) => `<circle class="${principal ? 'joueur-principal-volley' : 'joueur-autre-volley'}" cx="${x}" cy="${y}" r="12"/><text class="lettre-volley" x="${x}" y="${y + 5}" text-anchor="middle">${esc(l)}</text>`).join('')}
  </svg>`;
}

// versions : pour la classe entière, « Plus facile / Plus difficile » deviennent « Version 1 / 3 » (des mots neutres pour les élèves).
function htmlFicheDiff(b, axe, niveau, rang = 0, versions = false) {
  const sit = situationDiff(b, axe, niveau, rang);
  if (!sit) return '<p class="aide">Pas de situation pour ce thème et ce degré.</p>';
  const ligne = (nom, t, cl = '') => (t ? `<p${cl ? ` class="${cl}"` : ''}><b>${nom} :</b> ${esc(t)}</p>` : '');
  return `<div class="fiche-volley teinte-volley-${teinteDiff(b, axe)}${sit.perso ? ' fiche-sans-schema' : ''}">
    ${sit.perso ? '' : `<div class="dessin-volley">${b.dessiner(sit)}
      <p class="legende-volley">${Object.entries(sit.legende || {}).map(([l, n]) => `<b>${esc(l)}</b> ${esc(n)}`).join(' · ')}${(sit.schema?.b || []).length ? '<br>Trait plein : la balle · Pointillés : le joueur' : ''}</p></div>`}
    <div class="texte-volley">
      <h3>${esc(nomAxeDiff(b, axe))} · ${esc(sit.titre)}${sit.perso ? ' <small class="prive-volley">· ma fiche</small>' : ''}</h3>
      ${ligne('Dispositif', sit.dispositif)}${ligne(versions ? 'But (version 2)' : 'But', sit.but)}${ligne('Réussite', sit.reussite)}
      ${ligne(versions ? 'Version 1' : 'Plus facile', sit.facile)}${ligne(versions ? 'Version 3' : 'Plus difficile', sit.dur)}
      ${ligne('Pour réussir', sit.conseil, 'conseil-diff')}
      ${sit.source ? `<p class="source-volley prive-volley">Idée reprise et adaptée d’un document de : ${esc(nomSourceDiff(sit.source))}</p>` : ''}
    </div>
  </div>`;
}

const boutonsFicheDiff = (b, axe, niveau, rang, choixAxe = true) => `<div class="boutons-outil prive-volley">
    ${choixAxe ? `<label class="en-ligne">Thème<select data-osd-axe>${b.axes.map(a => `<option value="${a.id}" ${a.id === axe ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select></label>` : ''}
    <button data-osd="niveau" data-arg="-1" ${niveau > 1 ? '' : 'disabled'}>◀ Plus facile</button>
    <span class="aide prive-volley">Degré ${niveau}</span>
    <button data-osd="niveau" data-arg="1" ${niveau < DEGRE_MAX_DIFF ? '' : 'disabled'}>Plus difficile ▶</button>
    <button data-osd="autre">🔄 Autre situation</button>
    <button data-osd="modifier" data-arg="${axe}|${niveau}|${rang}">✎ Modifier</button>
    <button data-osd="ma-fiche" data-arg="${axe}|${niveau}" title="Écrire ta propre situation pour ce thème et ce degré">➕ Ma fiche</button>
    <button data-o="plein-ecran" title="Projeter : degrés et notes sont cachés">📽 Projeter</button>
  </div>`;

/* ---------- Affichage ---------- */

function htmlDifferencier(c) {
  const cfg = cfgDiff(c), prof = !enModeEleve();
  let onglet = cfg.onglet ?? 'reperer';
  if (!prof && onglet === 'reperer') onglet = 'groupes';
  const d = diagnosticClasseDiff(c, cfg);
  const partie = onglet === 'groupes' ? htmlGroupesDiff(c, cfg, d) : onglet === 'eleve' ? htmlEleveDiff(c, cfg, d) : htmlRepererDiff(c, cfg, d);
  return `${htmlOngletsDiff(onglet, prof)}
    ${prof ? htmlReglagesDiff(cfg, d) : ''}
    ${htmlPresents(c)}
    ${partie}`;
}

function htmlOngletsDiff(onglet, prof) {
  const l = [...(prof ? [['reperer', '📋', 'Degrés', 'D’après tes notes']] : []), ['groupes', '🧩', 'Groupes', 'Et leurs situations'], ['eleve', '🎯', prof ? 'Fiche élève' : 'Mon défi', 'Le défi de chacun']];
  return `<div class="onglets-volley${prof ? '' : ' deux-onglets-diff'}" role="group" aria-label="Partie de l’outil">${l.map(([id, icone, nom, info]) =>
    `<button data-osd="onglet" data-arg="${id}" class="onglet-volley${onglet === id ? ' choisi' : ''}" aria-pressed="${onglet === id}">
      <span class="icone-onglet-volley" aria-hidden="true">${icone}</span><span class="nom-onglet-volley">${nom}</span><span class="info-onglet-volley">${info}</span></button>`).join('')}</div>`;
}

let reglagesDiffOuverts = false, explicationDiffOuverte = false, sourcesDiffOuvertes = false;
function htmlReglagesDiff(cfg, d) {
  const b = d.b, off = cfg.axesOff || [];
  return `<details class="carte reglages-combine" data-osd-details="reglages" ${reglagesDiffOuverts ? 'open' : ''}><summary>⚙ Réglages
      <span class="aide">${esc(b.nom)} · ${axesMoteursDiff(b, cfg).length} thèmes travaillés</span></summary>
    <div class="ligne reglage-outil"><label>Activité<select data-osd-apsa>${Object.values(BANQUES_DIFF).map(x => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label>
      <span class="aide">D’autres activités viendront (badminton…).</span></div>
    <p class="aide">Thèmes travaillés dans ce cycle (un thème décoché n’est plus proposé) :</p>
    <div class="ligne reglage-outil">${b.axes.filter(a => !a.role).map(a => `<label class="case"><input type="checkbox" data-osd-theme="${a.id}" ${off.includes(a.id) ? '' : 'checked'}>
      <span class="pastille-volley teinte-volley-${a.teinte}" aria-hidden="true"></span> ${esc(a.nom)}</label>`).join('')}</div>
    <details class="sources-diff" data-osd-details="sources" ${sourcesDiffOuvertes ? 'open' : ''}><summary>📚 D’où viennent les situations</summary>
      <p class="aide">Fiches rédigées pour l’appli à partir d’idées de documents en libre accès, reformulées et adaptées. À relire : corrige une fiche avec ✎.</p>
      <ul>${Object.values(SOURCES_DIFF).map(s => `<li><b>${esc(s.nom)}</b> — ${esc(s.detail)} <small>(${esc(s.url)})</small></li>`).join('')}</ul>
    </details>
  </details>`;
}

// Une case de degré (1 à 4, couleurs des compétences) : la couleur dit le degré, le petit signe dit d'où il vient.
// Toucher : degré suivant. Rester appuyé : les 4 degrés et « Vide » (choixdegre.js, comme dans Notes et Leçons ; `nN` = degré actuel).
function caseNiveauDiff(x, id, axe) {
  const src = !x ? '' : x.src === 'obs' ? '✎' : x.src === 'global' ? '≈' : '';
  return `<button class="niv-diff${x ? ` niv-diff-${x.n} n${x.n}` : ''}${x?.src === 'global' ? ' estime-diff' : ''}${x && x.src !== 'obs' ? ' auto-diff' : ''}" data-osd="obs" data-degre-diff data-arg="${id}|${axe}"
    title="${x ? esc(`Degré ${x.n}, ${NIVEAUX_DIFF[x.n]} — ${x.detail}. Reste appuyé pour choisir le degré.`) : 'Pas de donnée : touche pour donner un degré, ou reste appuyé pour le choisir'}">${x ? x.n : '–'}${src ? `<small>${src}</small>` : ''}</button>`;
}
// Degré choisi par l'appui long (ou « Vide » : on revient à ce que disent les notes).
function poserDegreDiff(bouton, valeur) {
  const c = classeActive();
  if (!c || enModeEleve()) return;
  const [id, axe] = (bouton.dataset.arg || '').split('|'), cfg = cfgDiff(c);
  if (!id || !axe) return;
  const o = (cfg.obs[id] ??= {});
  if (/^[1-4]$/.test(valeur)) o[axe] = +valeur; else delete o[axe];
  rendreOutil();
}

function htmlRepererDiff(c, cfg, d) {
  const b = d.b, axes = b.axes.filter(a => a.role || !(cfg.axesOff || []).includes(a.id));
  const avec = d.presents.filter(id => Object.keys(d.par[id].niv.axes).length).length;
  const lecture = lectureEvalsDiff(d.evals, b);
  const resume = d.evals.length
    ? `${d.evals.length} évaluation${d.evals.length > 1 ? 's' : ''} de ${esc(b.nom.toLowerCase())} : ${d.evals.map(e => `« ${esc(e.titre || 'sans titre')} »`).join(', ')}.`
    : `Aucune évaluation de ${esc(b.nom.toLowerCase())} dans cette classe pour l’instant : donne les degrés toi-même en touchant les cases (ou le degré de jeu, qui remplit tout).`;
  const seuils = seuilsClasse(Donnees.get('classes', c.id) || c);
  return `<div class="carte suite-volley entete-diff"><span>${resume} <b>${avec} élève${avec > 1 ? 's' : ''} sur ${d.presents.length}</b> ${avec > 1 ? 'ont' : 'a'} un degré.</span>
      <button class="primaire gros" data-osd="aller-groupes">🧩 Proposer les groupes</button></div>
    ${htmlSourcesThemesDiff(c, cfg, d)}
    <div class="carte defile-combine"><table class="tableau-outil grille-diff">
      <thead><tr><th>Élève</th><th>Degré de jeu</th>${axes.map(a => `<th class="tete-volley teinte-volley-${a.teinte}">${esc(a.nom)}</th>`).join('')}<th>À travailler</th></tr></thead>
      <tbody>${d.presents.map(id => { const { niv, besoins } = d.par[id]; return `<tr><td>${esc(nomOutil(id))}</td>
        <td>${caseNiveauDiff(niv.global, id, 'global')}</td>
        ${axes.map(a => `<td>${caseNiveauDiff(niv.axes[a.id], id, a.id)}</td>`).join('')}
        <td>${besoins[0] ? `<span class="pastille-volley teinte-volley-${teinteDiff(b, besoins[0].axe)}" aria-hidden="true"></span> ${esc(nomAxeDiff(b, besoins[0].axe))}` : '–'}</td></tr>`; }).join('')}</tbody>
    </table></div>
    <p class="aide">Degrés : 1 maîtrise insuffisante · 2 fragile · 3 satisfaisante · 4 très bonne. Touche une case pour corriger : 1 → 2 → 3 → 4 → vide.
      Contour en pointillés = degré proposé automatiquement ; ✎ sans pointillés = ton observation (elle passe avant les notes) · ≈ = estimé d’après le degré de jeu · sans signe = lu dans tes notes.</p>
    <details class="carte" data-osd-details="explication" ${explicationDiffOuverte ? 'open' : ''}><summary>🔎 Comment l’appli décide</summary>
      <ul class="explication-diff">
        <li>Une <b>note</b> ou une <b>partie du barème</b> devient un degré avec les seuils de la classe, comme les degrés pré-remplis d’après la note (sur 20 : degré 2 dès ${fmt(seuils[0])}, 3 dès ${fmt(seuils[1])}, 4 dès ${fmt(seuils[2])}). Un <b>degré</b> de compétence est repris tel quel (un degré rempli d’après la note ne compte pas en plus).</li>
        <li>Chaque <b>partie du barème</b> et chaque <b>compétence</b> est rattachée à un thème d’après ses mots (« service », « revers », « smash »…). Ce qui parle de gagner le match donne le <b>degré de jeu</b>.</li>
        <li>Pour chaque thème, on garde la donnée la <b>plus récente</b>. Sans donnée sur un thème, on prend le degré de jeu (≈). Ton observation passe toujours devant. Un thème réglé dans « 🎯 Sur quoi se baser » ne lit que la source choisie.</li>
        <li>Le thème <b>à travailler</b> est celui de plus bas degré. À égalité, l’ordre conseillé selon le degré de jeu : ${[1, 2, 3, 4].map(n => `degré ${n} : ${b.priorites[n].slice(0, 3).map(a => nomAxeDiff(b, a).toLowerCase()).join(', ')}…`).join(' ; ')}.</li>
        <li>Une situation <b>réussie</b> (✓ Réussi) fait passer l’élève au degré suivant sur ce thème.</li>
      </ul>
      ${lecture.length ? `<table class="tableau-outil lecture-diff"><thead><tr><th>Évaluation</th><th>Ce qui est lu</th><th>Sert à</th></tr></thead><tbody>
        ${lecture.map(x => `<tr><td>${esc(x.e.titre || 'Évaluation')}</td><td>${esc(x.intitule)}</td><td>${x.cibles.length ? x.cibles.map(k => (k === 'global' ? 'degré de jeu' : esc(nomAxeDiff(b, k).toLowerCase()))).join(', ') : '<span class="aide">rien (ne parle pas du jeu)</span>'}</td></tr>`).join('')}
      </tbody></table>
      <p class="aide">Pour qu’une partie compte pour un thème, donne-lui un nom qui le dit (ex. « Service », « Placer la balle »).</p>` : ''}
    </details>`;
}

function htmlGroupesDiff(c, cfg, d) {
  const prof = !enModeEleve(), type = cfg.type ?? 'besoins';
  const choix = prof ? `<div class="types-ateliers-volley" role="group" aria-label="Façon de faire les groupes">${[
    ['besoins', '🧩', 'Par besoin', 'Chaque groupe travaille son thème'], ['theme', '🎯', 'Même thème', 'Toute la classe, 3 versions'], ['matchs', '🏓', 'Matchs à thème', 'Tables de niveau proche']].map(([id, icone, nom, info]) =>
    `<button data-osd="type" data-arg="${id}" class="type-atelier-volley${type === id ? ' choisi' : ''}" aria-pressed="${type === id}"><b>${icone} ${nom}</b><small>${info}</small></button>`).join('')}</div>` : '';
  const vue = type === 'theme' ? htmlThemeDiff(c, cfg, d) : type === 'matchs' ? htmlMatchsDiff(c, cfg, d) : htmlBesoinsDiff(c, cfg, d);
  return choix + vue;
}

// Une carte de groupe. Prof : toucher un nom le sélectionne, « Mettre ici » le déplace.
function carteGroupeDiff(cfg, d, g, i, titre, ouvert, pied = '') {
  const prof = !enModeEleve(), b = d.b;
  return `<div class="atelier-volley teinte-volley-${teinteDiff(b, g.axe)}${ouvert ? ' ouvert' : ''}">
    <button class="tete-atelier-volley" data-osd="ouvrir" data-arg="${i}" aria-pressed="${ouvert}">${titre}</button>
    <div class="membres-atelier-volley">${g.membres.filter(id => Donnees.get('eleves', id)).map(id => {
      const n = d.par[id]?.niv.axes[g.axe]?.n;
      return prof ? `<button class="membre-volley${cfg.selection === id ? ' choisi' : ''}" data-osd="choisir" data-arg="${id}">${esc(nomOutil(id))}<small class="prive-volley">${n ? ' · ' + n : ''}</small></button>`
        : `<span class="membre-volley">${esc(nomOutil(id))}</span>`;
    }).join('')}</div>
    ${prof ? `<div class="boutons-outil prive-volley pied-groupe-volley">${cfg.selection && !g.membres.includes(cfg.selection) ? `<button data-osd="deplacer" data-arg="${i}">↓ Mettre ici</button>` : ''}${pied}</div>` : ''}
  </div>`;
}

// Groupes communs aux trois façons : cfg.groupes = { type, liste: [{ axe, niveau, rang, membres }] } (+ jeu pour les matchs).
const groupesDuTypeDiff = cfg => (cfg.groupes?.type === (cfg.type ?? 'besoins') ? cfg.groupes : null);
const boutonsGroupesDiff = (aGroupes, texte) => `<button class="primaire gros" data-osd="proposer">${aGroupes ? '🔄 Refaire les groupes' : texte}</button>
  ${aGroupes ? '<button data-osd="garder" title="Ranger ces groupes dans les groupes de la classe (Leçons, Notes)">📌 Garder ces groupes</button>' : ''}
  ${aGroupes ? '<button data-osd="pdf" title="Une page pour toi, puis une fiche consigne par table, à poser sur la table">🖨 Fiches pour les tables (PDF)</button>' : ''}`;

function htmlBesoinsDiff(c, cfg, d) {
  const prof = !enModeEleve(), b = d.b, gr = groupesDuTypeDiff(cfg);
  const entete = prof ? `<div class="carte boutons-outil">
      <label class="en-ligne">Groupes<select data-osd-nb>${[2, 3, 4, 5, 6].map(n => `<option value="${n}" ${(cfg.nbAteliers ?? 3) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${boutonsGroupesDiff(!!gr, '🧩 Proposer les groupes')}</div>` : '';
  if (!gr) return `${entete}<p class="aide">${prof ? 'L’appli réunit les élèves présents qui ont le même thème à travailler, au même degré. Tu pourras tout changer ensuite.' : 'Les groupes ne sont pas encore faits.'}</p>`;
  const ouvert = gr.liste[cfg.ouvert] ? cfg.ouvert : 0, g = gr.liste[ouvert];
  return `${entete}
    <div class="ateliers-volley">${gr.liste.map((x, i) => carteGroupeDiff(cfg, d, x, i, `Groupe ${i + 1} · ${esc(nomAxeDiff(b, x.axe))}<span class="prive-volley">${prof ? ` · degré ${x.niveau}` : ''}</span>`, i === ouvert,
      `<button data-osd="reussi" data-arg="${i}" title="Le groupe a atteint la réussite : il passe au degré suivant">✓ Réussi</button>`)).join('')}</div>
    ${prof && cfg.selection ? '<p class="aide">Touche « Mettre ici » sur le groupe choisi, ou de nouveau le nom pour annuler.</p>' : ''}
    <div class="carte actions-fiche-volley">
      <p class="aide prive-volley">Fiche du groupe ${ouvert + 1} (touche le titre d’un autre groupe pour voir la sienne).</p>
      ${prof ? boutonsFicheDiff(b, g.axe, g.niveau, g.rang ?? 0) : ''}
      ${htmlFicheDiff(b, g.axe, g.niveau, g.rang ?? 0)}
    </div>`;
}

function htmlThemeDiff(c, cfg, d) {
  const prof = !enModeEleve(), b = d.b, gr = groupesDuTypeDiff(cfg), points = pointsClasseDiff(cfg, d);
  const axe = gr?.axe ?? cfg.axeTheme ?? points[0]?.axe ?? axesMoteursDiff(b, cfg)[0]?.id;
  const reglages = prof ? `${points.length ? `<h3 class="prive-volley">Le thème le plus fragile de la classe</h3>
    <div class="points-volley prive-volley">${points.slice(0, 4).map((p, i) => `<button data-osd="theme" data-arg="${p.axe}" class="point-volley teinte-volley-${teinteDiff(b, p.axe)}${axe === p.axe ? ' choisi' : ''}" aria-pressed="${axe === p.axe}">
      <span class="tete-point-volley">${esc(nomAxeDiff(b, p.axe))}${i === 0 ? ' · proposé' : ''}</span>
      <b>${p.fragiles} élève${p.fragiles > 1 ? 's' : ''}</b><small>au degré 1 sur ${p.total}</small></button>`).join('')}</div>` : ''}
    <div class="carte boutons-outil prive-volley">
      <label class="en-ligne">Thème<select data-osd-theme-choix>${axesMoteursDiff(b, cfg).map(a => `<option value="${a.id}" ${a.id === axe ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select></label>
      ${choixTablesDiff(cfg, d)}
      <label class="en-ligne">Tables<select data-osd-mode><option value="niveau" ${cfg.modeTables !== 'tutorat' ? 'selected' : ''}>de même degré</option><option value="tutorat" ${cfg.modeTables === 'tutorat' ? 'selected' : ''}>un plus à l’aise aide</option></select></label>
      ${boutonsGroupesDiff(!!gr, '🎯 Préparer la séance')}
    </div>` : '';
  if (!gr) return `${reglages}<p class="aide">${prof ? 'Toute la classe travaille le même thème : jouer pour constater, s’entraîner (chaque table avec la fiche de son degré), rejouer.' : 'La séance n’est pas encore préparée.'}</p>`;
  const jeu = jeuDiff(b, gr.axe, gr.rangJeu ?? 0), ouvert = gr.liste[cfg.ouvert] ? cfg.ouvert : 0, g = gr.liste[ouvert];
  return `${reglages}
    <div class="carte">
      <ol class="temps-volley">
        <li><b>Jouer pour constater.</b> ${jeu ? `Match à thème « ${esc(jeu.titre)} » : ${esc(jeu.regle)}` : 'Match libre.'} Les élèves disent ce qui bloque.
          ${prof ? `<button class="icone-petit prive-volley" data-osd="autre-jeu" title="Autre match à thème">🔄</button>` : ''}</li>
        <li><b>S’entraîner.</b> Chaque table fait la situation de son degré (touche une table pour voir sa fiche).</li>
        <li><b>Rejouer pour vérifier.</b> Même match qu’au début.${prof ? ' Touche « ✓ Réussi » pour les tables qui ont atteint la réussite.' : ''}</li>
      </ol>
    </div>
    <div class="ateliers-volley">${gr.liste.map((x, i) => carteGroupeDiff(cfg, d, x, i, `Table ${i + 1}<span class="prive-volley">${prof ? ` · degré ${x.niveau}` : ''}</span>`, i === ouvert,
      `<button data-osd="reussi" data-arg="${i}">✓ Réussi</button>`)).join('')}</div>
    <div class="carte actions-fiche-volley">
      <p class="aide prive-volley">Fiche de la table ${ouvert + 1}.</p>
      ${prof ? boutonsFicheDiff(b, g.axe, g.niveau, g.rang ?? 0, false) : ''}
      ${htmlFicheDiff(b, g.axe, g.niveau, g.rang ?? 0)}
    </div>`;
}

// Élèves par table et nombre de tables : le nombre de tables, s'il est choisi, passe devant (les élèves s'y répartissent).
function choixTablesDiff(cfg, d) {
  const n = d.presents.length, nb = nbTablesDiff(cfg, n), moy = nb ? n / nb : 0;
  return `<label class="en-ligne">Élèves par table<select data-osd-table ${cfg.nbTables ? 'disabled' : ''}>${[2, 3, 4].map(x => `<option value="${x}" ${(cfg.parTable ?? 2) === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="en-ligne">Nombre de tables<select data-osd-nb-tables><option value="">auto</option>${Array.from({ length: 20 }, (_, i) => i + 1).map(x => `<option value="${x}" ${cfg.nbTables === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <span class="aide">${nb} table${nb > 1 ? 's' : ''}${nb ? `, ${Math.floor(moy) === Math.ceil(moy) ? moy : `${Math.floor(moy)} à ${Math.ceil(moy)}`} élèves par table` : ''}</span>`;
}
const nbTablesDiff = (cfg, n) => (n ? Math.min(n, cfg.nbTables || Math.max(1, Math.round(n / (cfg.parTable ?? 2)))) : 0);

function htmlMatchsDiff(c, cfg, d) {
  const prof = !enModeEleve(), b = d.b, gr = groupesDuTypeDiff(cfg);
  const reglages = prof ? `<div class="carte boutons-outil prive-volley">
      ${choixTablesDiff(cfg, d)}
      ${boutonsGroupesDiff(!!gr, '🏓 Former les tables')}</div>` : '';
  if (!gr) return `${reglages}<p class="aide">${prof ? 'Des tables de niveau de jeu proche (oppositions équilibrées) ; chaque table reçoit une règle de match sur son thème le plus fragile. À 3 par table, le troisième arbitre puis on tourne.' : 'Les tables ne sont pas encore formées.'}</p>`;
  const carte = (g, i) => {
    const jeu = jeuDiff(b, g.axe, g.rangJeu ?? 0);
    return `<div class="atelier-volley teinte-volley-${teinteDiff(b, g.axe)}">
      <div class="tete-atelier-volley">Table ${i + 1} · ${esc(nomAxeDiff(b, g.axe))}</div>
      <div class="membres-atelier-volley">${g.membres.filter(id => Donnees.get('eleves', id)).map(id => (prof ? `<button class="membre-volley${cfg.selection === id ? ' choisi' : ''}" data-osd="choisir" data-arg="${id}">${esc(nomOutil(id))}</button>` : `<span class="membre-volley">${esc(nomOutil(id))}</span>`)).join('')}</div>
      ${jeu ? `<div class="regle-match-volley"><b>${esc(jeu.titre)}</b><p>${esc(jeu.regle)}</p></div>` : ''}
      ${prof ? `<div class="boutons-outil prive-volley pied-groupe-volley">${cfg.selection && !g.membres.includes(cfg.selection) ? `<button data-osd="deplacer" data-arg="${i}">↓ Mettre ici</button>` : ''}
        <label class="en-ligne">Thème<select data-osd-table-axe="${i}">${b.axes.map(a => `<option value="${a.id}" ${a.id === g.axe ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select></label>
        <button data-osd="jeu-autre" data-arg="${i}">🔄 Autre règle</button><button data-osd="jeu-modifier" data-arg="${g.axe}|${g.rangJeu ?? 0}">✎</button></div>` : ''}
    </div>`;
  };
  return `${reglages}
    ${prof ? '<div class="boutons-outil prive-volley"><button data-o="plein-ecran" title="Projeter : degrés cachés">📽 Projeter</button></div>' : ''}
    <div class="match-equipes-volley">${gr.liste.map(carte).join('')}</div>
    ${prof ? '<p class="aide prive-volley">Après quelques matchs, fais tourner : le gagnant monte d’une table, le perdant descend (montante-descendante).</p>' : ''}`;
}

function htmlEleveDiff(c, cfg, d) {
  const prof = !enModeEleve(), b = d.b, els = presentsOutil(c);
  const id = els.some(el => el.id === cfg.eleveFiche) ? cfg.eleveFiche : null;
  const choix = `<div class="chips-volley">${els.map(el => `<button type="button" class="chip-volley${el.id === id ? ' equipe-a' : ''}" data-osd="eleve" data-arg="${el.id}" aria-pressed="${el.id === id}">${esc(nomEleveOutil(el))}</button>`).join('')}</div>`;
  if (!id) return `<p class="aide">Touche un nom pour voir son défi.</p>${choix}`;
  const { niv, besoins } = d.par[id];
  if (!besoins.length) return `${choix}<p class="aide">Pas encore de degré pour ${esc(nomOutil(id))}.${prof ? ' Donne-le dans 📋 Degrés (une case suffit : le degré de jeu).' : ''}</p>`;
  const prio = besoins[0], fort = [...besoins].sort((x, y) => y.n - x.n)[0], rang = cfg.rangEleve ?? 0;
  const bilan = prof ? `<div class="niveaux-eleve-diff prive-volley">${besoins.map(x => `<span class="chip-niv-diff teinte-volley-${teinteDiff(b, x.axe)}" title="${esc(x.detail)}"><span class="niv-diff niv-diff-${x.n}">${x.n}</span> ${esc(nomAxeDiff(b, x.axe))}</span>`).join('')}</div>
    <p class="bilan-eleve-volley prive-volley">À travailler : <b>${esc(nomAxeDiff(b, prio.axe).toLowerCase())}</b> (degré ${prio.n}, ${esc(prio.detail.toLowerCase())}).
      ${fort && fort.n > prio.n ? `Point d’appui : <b>${esc(nomAxeDiff(b, fort.axe).toLowerCase())}</b>.` : ''}
      ${niv.axes.roles ? `Rôles : niveau ${niv.axes.roles.n}.` : ''}</p>` : '';
  return `${choix}
    <div class="carte actions-fiche-volley">
      <h3 class="titre-defi-volley">🎯 Le défi de ${esc(nomOutil(id))}</h3>
      ${bilan}
      ${prof ? `<div class="boutons-outil prive-volley"><button data-osd="autre-eleve">🔄 Autre situation</button><button data-osd="modifier" data-arg="${prio.axe}|${prio.n}|${rang}">✎ Modifier</button><button data-o="plein-ecran">📽 Projeter</button></div>` : ''}
      ${htmlFicheDiff(b, prio.axe, prio.n, rang)}
    </div>`;
}

RENDUS_OUTILS.differencier = htmlDifferencier;
document.addEventListener('toggle', e => {
  const k = e.target.dataset?.osdDetails;
  if (k === 'reglages') reglagesDiffOuverts = e.target.open;
  else if (k === 'explication') explicationDiffOuverte = e.target.open;
  else if (k === 'sources-themes') sourcesThemesDiffOuvertes = e.target.open;
  else if (k === 'sources') sourcesDiffOuvertes = e.target.open;
}, true);

/* ---------- Former les groupes ---------- */

// Les thèmes, du plus fragile pour la classe au plus solide : nombre d'élèves au niveau 1 sur ce thème.
function pointsClasseDiff(cfg, d) {
  return axesMoteursDiff(d.b, cfg).map(a => {
    const l = d.presents.map(id => d.par[id].niv.axes[a.id]?.n).filter(Boolean);
    return { axe: a.id, total: l.length, fragiles: l.filter(n => n === 1).length, moyenne: l.length ? l.reduce((s, n) => s + n, 0) / l.length : 9 };
  }).filter(p => p.total).sort((x, y) => x.moyenne - y.moyenne || y.fragiles - x.fragiles);
}

// Par besoin (comme les ateliers du volley) : un groupe par thème et niveau ; trop de groupes → le plus petit se répartit
// vers le thème suivant de chacun ; pas assez → on coupe le plus grand. Ceux sans niveau vont dans les plus petits groupes.
function proposerBesoinsDiff(cfg, d) {
  const nb = cfg.nbAteliers ?? 3, connus = d.presents.filter(id => d.par[id].besoins.length), inconnus = d.presents.filter(id => !d.par[id].besoins.length);
  if (!connus.length) return toast('Pas encore de degré : donne-les dans 📋 Degrés, ou crée une évaluation de l’activité.', 'erreur');
  let liste = [];
  for (const id of connus) {
    const x = d.par[id].besoins[0];
    let g = liste.find(y => y.axe === x.axe && y.niveau === x.n);
    if (!g) liste.push(g = { axe: x.axe, niveau: x.n, rang: 0, membres: [] });
    g.membres.push(id);
  }
  while (liste.length > nb) {
    liste.sort((x, y) => x.membres.length - y.membres.length);
    const petit = liste.shift();
    for (const id of petit.membres) {
      const suite = d.par[id].besoins.map(x => liste.find(y => y.axe === x.axe && y.niveau === x.n) || liste.find(y => y.axe === x.axe)).find(Boolean);
      (suite || [...liste].sort((x, y) => x.membres.length - y.membres.length)[0]).membres.push(id);
    }
  }
  for (const g of liste) {
    const l = g.membres.map(id => d.par[id].niv.axes[g.axe]?.n).filter(Boolean);
    if (l.length) g.niveau = milieuDiff(l);
  }
  for (;;) {
    const grand = [...liste].sort((x, y) => y.membres.length - x.membres.length)[0];
    if (liste.length >= nb || grand.membres.length < 4) break;
    grand.membres.sort((x, y) => (d.par[x].niv.axes[grand.axe]?.n || 0) - (d.par[y].niv.axes[grand.axe]?.n || 0));
    liste.push({ axe: grand.axe, niveau: grand.niveau, rang: 1, membres: grand.membres.splice(Math.ceil(grand.membres.length / 2)) });
  }
  // Rééquilibrer : tant qu'un groupe a 3 élèves de plus qu'un autre, celui du grand groupe pour qui le thème du petit
  // est le plus urgent (rang dans ses besoins, puis niveau) y passe.
  for (let tour = 0; tour < 60; tour++) {
    liste.sort((x, y) => x.membres.length - y.membres.length);
    const petit = liste[0], grand = liste.at(-1);
    if (grand.membres.length - petit.membres.length < 3) break;
    const rang = id => { const l = d.par[id].besoins, k = l.findIndex(x => x.axe === petit.axe); return k < 0 ? 99 : k * 4 + Math.abs(l[k].n - petit.niveau); };
    const id = [...grand.membres].sort((x, y) => rang(x) - rang(y))[0];
    grand.membres = grand.membres.filter(x => x !== id);
    petit.membres.push(id);
  }
  for (const id of inconnus) [...liste].sort((x, y) => x.membres.length - y.membres.length)[0].membres.push(id);
  const ordre = d.b.axes.map(a => a.id);
  liste.sort((x, y) => ordre.indexOf(x.axe) - ordre.indexOf(y.axe) || x.niveau - y.niveau);
  return { type: 'besoins', liste };
}

// Découpe une liste rangée en `nb` tables (tailles égales à un élève près).
function tablesDiff(ids, nb) {
  nb = Math.max(1, Math.min(nb, ids.length)); const t = Array.from({ length: nb }, () => []);
  ids.forEach((id, i) => t[Math.floor(i * nb / ids.length)].push(id));
  return t;
}

// Même thème pour tous : tables de même degré (chacune la fiche de son degré) ou avec un plus à l'aise qui aide
// (la table prend le degré du milieu).
function proposerThemeDiff(cfg, d) {
  const axe = cfg.axeTheme ?? pointsClasseDiff(cfg, d)[0]?.axe ?? axesMoteursDiff(d.b, cfg)[0]?.id;
  if (!axe) return null;
  const n = id => d.par[id].niv.axes[axe]?.n ?? 2, nb = nbTablesDiff(cfg, d.presents.length);
  const tries = melange(d.presents).sort((x, y) => n(x) - n(y));
  let tables;
  if (cfg.modeTables === 'tutorat') {
    // Le plus fragile à côté du plus à l’aise, et ainsi de suite, puis découpé en tables.
    const ordre = [];
    for (let i = 0, j = tries.length - 1; i <= j; i++, j--) { ordre.push(tries[i]); if (i !== j) ordre.push(tries[j]); }
    tables = tablesDiff(ordre, nb);
  } else tables = tablesDiff(tries, nb);
  const liste = tables.map(m => ({ axe, niveau: milieuDiff(m.map(n)), rang: 0, membres: m }));
  return { type: 'theme', axe, rangJeu: 0, liste };
}

// Matchs à thème : tables de niveau de jeu proche ; thème = le plus fragile en moyenne à la table.
function proposerMatchsDiff(cfg, d) {
  const g = id => d.par[id].niv.global?.n ?? milieuDiff(Object.values(d.par[id].niv.axes).map(x => x.n)) ?? 2;
  const tries = melange(d.presents).sort((x, y) => (g(y) || 2) - (g(x) || 2));
  const liste = tablesDiff(tries, nbTablesDiff(cfg, tries.length)).map(m => ({ axe: axeFragileDiff(cfg, d, m), niveau: 2, rangJeu: 0, membres: m }));
  return { type: 'matchs', liste };
}
function axeFragileDiff(cfg, d, membres) {
  const jeu = membres.map(id => d.par[id].niv.global?.n).filter(Boolean), ordre = d.b.priorites[jeu.length ? milieuDiff(jeu) : 2];
  return axesMoteursDiff(d.b, cfg).map(a => {
    const l = membres.map(id => d.par[id].niv.axes[a.id]?.n).filter(Boolean);
    return { axe: a.id, m: l.length ? l.reduce((s, n) => s + n, 0) / l.length : 9 };
  }).sort((x, y) => x.m - y.m || ordre.indexOf(x.axe) - ordre.indexOf(y.axe))[0]?.axe || 'continuite';
}

function proposerGroupesDiff(c, cfg) {
  const d = diagnosticClasseDiff(c, cfg), type = cfg.type ?? 'besoins';
  const gr = type === 'theme' ? proposerThemeDiff(cfg, d) : type === 'matchs' ? proposerMatchsDiff(cfg, d) : proposerBesoinsDiff(cfg, d);
  if (!gr) return;
  cfg.groupes = gr;
  cfg.ouvert = 0;
  cfg.selection = null;
  rendreOutil();
}

// Le groupe dont la fiche est affichée (Par besoin : le groupe ouvert ; Même thème : la séance entière).
function ficheVisibleDiff(cfg) {
  const gr = groupesDuTypeDiff(cfg);
  if (!gr) return null;
  // (Même thème et par besoin : la fiche de la table ou du groupe ouvert.)
  return gr.liste[gr.liste[cfg.ouvert] ? cfg.ouvert : 0];
}

// Les groupes rangés dans la classe : ils apparaissent dans « ⚙ Groupes » des onglets Leçons et Notes.
function garderGroupesDiff(c, cfg) {
  const gr = groupesDuTypeDiff(cfg), b = banqueDiff(cfg);
  if (!gr) return;
  const nom = `${b.nom} — ${dateCourte(aujourdhui())}`;
  const nomGroupe = (g, i) => (gr.type === 'besoins' ? `Groupe ${i + 1} · ${nomAxeDiff(b, g.axe)}` : `Table ${i + 1}${gr.type === 'theme' ? ` · degré ${g.niveau}` : ` · ${nomAxeDiff(b, g.axe)}`}`);
  const groupement = { id: Donnees.nouvelId(), nom, groupes: gr.liste.map((g, i) => ({ id: Donnees.nouvelId(), nom: nomGroupe(g, i), taille: g.membres.length, membres: g.membres.filter(id => Donnees.get('eleves', id)) })) };
  enregistrerGroupements(c, [...groupementsDe(c).filter(x => x.nom !== nom), groupement]);
  toast(`Groupes rangés dans la classe : « ${nom} » (bouton ⚙ Groupes des onglets ${mot('lecons')} et Notes).`, 'ok');
}

/* ---------- Actions ---------- */

async function modifierFicheDiff(b, axe, niveau, rang) {
  const sit = situationDiff(b, axe, niveau, rang);
  if (!sit) return;
  if (sit.perso) return editerFichePersoDiff(b, axe, niveau, sit);
  const zone = (nom, cle) => `<label>${nom}<textarea name="${cle}" rows="2">${esc(sit[cle] || '')}</textarea></label>`;
  const { resultat } = ouvrirModale(`Modifier la fiche — ${sit.titre}`, `
    <label>Titre<input name="titre" maxlength="60" value="${esc(sit.titre)}" required></label>
    ${zone('Dispositif', 'dispositif')}${zone('But', 'but')}${zone('Réussite', 'reussite')}${zone('Plus facile', 'facile')}${zone('Plus difficile', 'dur')}${zone('Pour réussir', 'conseil')}
    <p class="aide">Ta fiche corrigée sert pour toutes tes classes. Le schéma ne change pas.</p>`,
  boutonsModale('Enregistrer', etatOutils.differencierFiches?.[sit.id] ? '<button value="origine" formnovalidate>Remettre le texte d’origine</button>' : ''));
  const r = await resultat;
  etatOutils.differencierFiches ??= {};
  if (r.action === 'origine') delete etatOutils.differencierFiches[sit.id];
  else if (r.action === 'ok') etatOutils.differencierFiches[sit.id] = Object.fromEntries(Object.entries(r.data).map(([k, v]) => [k, String(v).trim()]));
  else return;
  rendreOutil();
}

async function modifierJeuDiff(b, axe, rang) {
  const s = jeuDiff(b, axe, rang);
  if (!s) return;
  const { resultat } = ouvrirModale(`Modifier la règle — ${s.titre}`, `
    <label>Titre<input name="titre" required maxlength="60" value="${esc(s.titre)}"></label>
    <label>Règle<textarea name="regle" rows="3" required>${esc(s.regle)}</textarea></label>`,
  boutonsModale('Enregistrer', etatOutils.differencierFiches?.[s.id] ? '<button value="origine" formnovalidate>Remettre le texte d’origine</button>' : ''));
  const res = await resultat;
  etatOutils.differencierFiches ??= {};
  if (res.action === 'origine') delete etatOutils.differencierFiches[s.id];
  else if (res.action === 'ok') etatOutils.differencierFiches[s.id] = { titre: res.data.titre.trim(), regle: res.data.regle.trim() };
  else return;
  rendreOutil();
}

async function editerFichePersoDiff(b, axe, niveau, fiche, cfg) {
  const champ = (nom, cle, ph = '') => `<label>${nom}<textarea name="${cle}" rows="2" placeholder="${esc(ph)}">${esc(fiche?.[cle] || '')}</textarea></label>`;
  const { resultat } = ouvrirModale(fiche ? `Modifier ma fiche — ${fiche.titre}` : 'Ma fiche de situation', `
    <div class="ligne">
      <label>Thème<select name="axe">${b.axes.map(a => `<option value="${a.id}" ${a.id === axe ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select></label>
      <label>Degré<select name="niveau">${[1, 2, 3, 4].map(n => `<option value="${n}" ${n === niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </div>
    <label>Titre<input name="titre" required autofocus maxlength="60" value="${esc(fiche?.titre || '')}" placeholder="ex. La montante-descendante"></label>
    ${champ('Dispositif', 'dispositif', 'Combien de joueurs, où')}${champ('But', 'but', 'Ce que les élèves doivent faire')}${champ('Réussite', 'reussite', 'ex. 7 sur 10')}
    ${champ('Plus facile', 'facile')}${champ('Plus difficile', 'dur')}${champ('Pour réussir', 'conseil')}
    <p class="aide">Ta fiche rejoint la banque et te suit sur la clé. Pas de schéma pour tes fiches.</p>`,
  boutonsModale(fiche ? 'Enregistrer' : 'Ajouter', fiche ? BOUTON_SUPPRIMER : ''));
  const r = await resultat;
  let fiches = fichesPersoDiff();
  if (r.action === 'supprimer') {
    if (!(await confirmer(`Supprimer ta fiche « ${fiche.titre} » ?`))) return;
    ecrireFichesPersoDiff(fiches.filter(x => x.id !== fiche.id));
    return rendreOutil();
  }
  if (r.action !== 'ok') return;
  const t = k => String(r.data[k] || '').trim();
  const nouvelle = { id: fiche?.id || 'perso-' + Donnees.nouvelId(), perso: true, apsa: b.id, axe: r.data.axe, niveau: +r.data.niveau, titre: t('titre'),
    dispositif: t('dispositif'), but: t('but'), reussite: t('reussite'), facile: t('facile'), dur: t('dur'), conseil: t('conseil') };
  fiches = fiche ? fiches.map(x => (x.id === fiche.id ? nouvelle : x)) : [...fiches, nouvelle];
  ecrireFichesPersoDiff(fiches);
  const f = cfg && ficheVisibleDiff(cfg);
  if (f) { f.axe = nouvelle.axe; f.niveau = nouvelle.niveau; f.rang = listeSituationsDiff(b, nouvelle.axe, nouvelle.niveau).findIndex(x => x.id === nouvelle.id); }
  rendreOutil();
}

// Le groupe a réussi : ses membres valident ce degré sur ce thème, le groupe passe au degré suivant.
function groupeReussiDiff(cfg, i) {
  const gr = groupesDuTypeDiff(cfg), g = gr?.liste[i];
  if (!g) return;
  cfg.reussites ??= {};
  for (const id of g.membres.filter(x => Donnees.get('eleves', x))) { const r = (cfg.reussites[id] ??= {}); r[g.axe] = Math.max(r[g.axe] || 0, g.niveau); }
  if (g.niveau < DEGRE_MAX_DIFF) { g.niveau++; g.rang = 0; toast(`${gr.type === 'besoins' ? 'Groupe' : 'Table'} ${i + 1} : passe au degré ${g.niveau}.`, 'ok'); }
  else toast(`${gr.type === 'besoins' ? 'Groupe' : 'Table'} ${i + 1} : degré 4 réussi, bravo !`, 'ok');
  rendreOutil();
}

function actionDiff(action, arg, c) {
  const cfg = cfgDiff(c), b = banqueDiff(cfg);
  switch (action) {
    case 'onglet': cfg.onglet = arg; return rendreOutil();
    case 'eleve': cfg.eleveFiche = arg; cfg.rangEleve = 0; return rendreOutil();
    case 'ouvrir': cfg.ouvert = +arg; return rendreOutil();
  }
  if (enModeEleve()) return;
  const f = ficheVisibleDiff(cfg), gr = groupesDuTypeDiff(cfg);
  switch (action) {
    case 'obs': {
      // 1 → 2 → 3 → vide (on revient alors à ce que disent les notes).
      const [id, axe] = arg.split('|'), o = (cfg.obs[id] ??= {});
      const d = diagnosticClasseDiff(c, cfg), actuel = o[axe] || (axe === 'global' ? d.par[id]?.niv.global?.n : d.par[id]?.niv.axes[axe]?.n) || 0;
      if (!o[axe]) o[axe] = actuel ? actuel % DEGRE_MAX_DIFF + 1 : 1;
      else if (o[axe] < DEGRE_MAX_DIFF) o[axe]++;
      else delete o[axe];
      return rendreOutil();
    }
    case 'aller-groupes': cfg.onglet = 'groupes'; if (!groupesDuTypeDiff(cfg)) return proposerGroupesDiff(c, cfg); return rendreOutil();
    case 'type': cfg.type = arg; cfg.selection = null; return rendreOutil();
    case 'proposer':
      return lancer(async () => {
        if (gr && !(await confirmer('Refaire les groupes ? Tes changements seront remplacés.', 'Refaire'))) return;
        proposerGroupesDiff(c, cfg);
      });
    case 'garder': return garderGroupesDiff(c, cfg);
    case 'sources-auto': cfg.sources = {}; return rendreOutil();
    case 'pdf': return lancer(() => apercuFichesDiff(c, cfg));
    case 'theme': cfg.axeTheme = arg; if (gr?.type === 'theme') { cfg.groupes = null; return proposerGroupesDiff(c, cfg); } return rendreOutil();
    case 'choisir': cfg.selection = cfg.selection === arg ? null : arg; return rendreOutil();
    case 'deplacer': {
      if (!gr || !cfg.selection) return;
      for (const x of gr.liste) x.membres = x.membres.filter(id => id !== cfg.selection);
      gr.liste[+arg].membres.push(cfg.selection);
      cfg.selection = null;
      return rendreOutil();
    }
    case 'reussi': return groupeReussiDiff(cfg, +arg);
    case 'niveau': if (f) { f.niveau = Math.max(1, Math.min(DEGRE_MAX_DIFF, f.niveau + +arg)); f.rang = 0; } return rendreOutil();
    case 'autre': if (f) f.rang = ((f.rang ?? 0) + 1) % Math.max(1, listeSituationsDiff(b, f.axe, f.niveau).length); return rendreOutil();
    case 'autre-jeu': if (gr?.type === 'theme') gr.rangJeu = (gr.rangJeu ?? 0) + 1; return rendreOutil();
    case 'jeu-autre': { const g = gr?.liste[+arg]; if (g) g.rangJeu = (g.rangJeu ?? 0) + 1; return rendreOutil(); }
    case 'jeu-modifier': { const [axe, r] = arg.split('|'); return lancer(() => modifierJeuDiff(b, axe, +r)); }
    case 'autre-eleve': cfg.rangEleve = (cfg.rangEleve ?? 0) + 1; return rendreOutil();
    case 'modifier': { const [axe, n, r] = arg.split('|'); return lancer(() => modifierFicheDiff(b, axe, +n, +r)); }
    case 'ma-fiche': { const [axe, n] = arg.split('|'); return lancer(() => editerFichePersoDiff(b, axe, +n, null, cfg)); }
  }
}

document.addEventListener('click', e => {
  const bt = e.target.closest('#vue [data-osd]');
  if (!bt || bt.disabled) return;
  const c = classeActive();
  if (c) lancer(() => actionDiff(bt.dataset.osd, bt.dataset.arg, c));
});

document.addEventListener('change', e => {
  const t = e.target;
  if (!t.closest?.('#vue .outil-differencier') || enModeEleve()) return;
  const c = classeActive();
  if (!c) return;
  const cfg = cfgDiff(c), gr = groupesDuTypeDiff(cfg);
  if (t.dataset.osdApsa !== undefined) { cfg.apsa = t.value; cfg.groupes = null; return rendreOutil(); }
  if (t.dataset.osdTheme !== undefined) {
    const off = new Set(cfg.axesOff || []);
    if (t.checked) off.delete(t.dataset.osdTheme); else off.add(t.dataset.osdTheme);
    if (off.size >= banqueDiff(cfg).axes.filter(a => !a.role).length) { t.checked = true; return toast('Garde au moins un thème.', 'erreur'); }
    cfg.axesOff = [...off];
    return rendreOutil();
  }
  if (t.dataset.osdSource !== undefined) { (cfg.sources ??= {})[t.dataset.osdSource] = t.value; if (t.value === 'auto') delete cfg.sources[t.dataset.osdSource]; return rendreOutil(); }
  if (t.dataset.osdNb !== undefined) { cfg.nbAteliers = +t.value; return sauverOutils(); }
  if (t.dataset.osdTable !== undefined) { cfg.parTable = +t.value; return rendreOutil(); }
  if (t.dataset.osdNbTables !== undefined) { cfg.nbTables = t.value ? +t.value : null; return rendreOutil(); }
  if (t.dataset.osdMode !== undefined) { cfg.modeTables = t.value; return sauverOutils(); }
  if (t.dataset.osdThemeChoix !== undefined) { cfg.axeTheme = t.value; if (gr?.type === 'theme') { cfg.groupes = null; return proposerGroupesDiff(c, cfg); } return rendreOutil(); }
  if (t.dataset.osdAxe !== undefined) { const f = ficheVisibleDiff(cfg); if (f) { f.axe = t.value; f.rang = 0; } return rendreOutil(); }
  if (t.dataset.osdTableAxe !== undefined) { const g = gr?.liste[+t.dataset.osdTableAxe]; if (g) { g.axe = t.value; g.rangJeu = 0; } return rendreOutil(); }
});

/* ---------- 📤 Vers une leçon : une compétence par thème (degré 1 à 4, comme les compétences du carnet) ---------- */
// Seuls les degrés lus dans le carnet ou observés partent (pas ceux estimés d'après le degré de jeu).

TRANSFERTS.differencier = c => {
  const cfg = cfgDiff(c), d = diagnosticClasseDiff(c, cfg), b = d.b;
  const ids = d.presents.filter(id => Object.keys(d.par[id].niv.axes).length || d.par[id].niv.global);
  if (!ids.length) throw new Error('Aucun degré à envoyer.');
  return { titre: `${b.nom} — degrés par thème`, apsa: b.nom, colonnes: [
    { nom: 'Degré de jeu', type: 'echelle', texte: `${b.nom} : efficacité dans le jeu`, valeurs: Object.fromEntries(ids.filter(id => d.par[id].niv.global).map(id => [id, String(d.par[id].niv.global.n)])) },
    ...b.axes.filter(a => a.role || !(cfg.axesOff || []).includes(a.id)).map(a => ({ nom: a.nom, type: 'echelle', texte: `${b.nom} : ${a.nom.toLowerCase()}`,
      valeurs: Object.fromEntries(ids.filter(id => d.par[id].niv.axes[a.id] && d.par[id].niv.axes[a.id].src !== 'global').map(id => [id, String(d.par[id].niv.axes[a.id].n)])) })),
    { nom: 'À travailler', type: 'texte', valeurs: Object.fromEntries(ids.filter(id => d.par[id].besoins[0]).map(id => [id, nomAxeDiff(b, d.par[id].besoins[0].axe)])) },
  ].filter(x => Object.keys(x.valeurs).length) };
};

/* ---------- 🖨 Fiches pour les tables : PDF A4 (dessinpdf.js) ----------
   Page 1 pour l'enseignant (les groupes, leurs degrés, la fiche de chacun) ; puis une fiche consigne par table,
   deux par feuille A4 (à couper en deux, format A5), sans degré ni note : seulement les noms et la consigne. */
const TEINTES_PDF_DIFF = ['#185fa5', '#534ab7', '#0f6e56', '#993c1d', '#7a5c00', '#993556', '#1f6f80', '#6b4a8a'];
const couleurPdfDiff = (b, axe) => TEINTES_PDF_DIFF[teinteDiff(b, axe)] || '#333333';
// Même couleur, éclaircie (fond des zones et des encadrés).
const clairPdfDiff = (hex, part = 0.85) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - part) + 255 * part).toString(16).padStart(2, '0')).join('');

// Le schéma de la fiche (repère 200 × 300 de schemaTableTt), dessiné dans une boîte de largeur w.
function schemaPdfDiff(d, sit, x0, y0, w, couleur) {
  const k = w / 200, X = v => x0 + v * k, Y = v => y0 + v * k, sc = sit.schema || {};
  d.rect(X(50), Y(60), 100 * k, 180 * k, { fond: '#d6e4f5', trait: '#333333', ep: 1.2 });
  d.ligne(X(100), Y(60), X(100), Y(240), { trait: '#333333', ep: 0.5, tirets: [2, 2] });
  d.ligne(X(40), Y(150), X(160), Y(150), { trait: '#222222', ep: 2.4 });
  for (const [x, y, l, h, t] of sc.c || []) {
    d.rect(X(x), Y(y), l * k, h * k, { fond: clairPdfDiff(couleur, 0.78), trait: couleur, ep: 0.8, tirets: [3, 2] });
    if (t) d.texte(X(x + l / 2), Y(y + h / 2) + 3, t, { taille: 7, couleur: '#222222', ancre: 'milieu' });
  }
  const fleche = ([x1, y1, x2, y2], trait, tirets) => {
    const lg = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / lg, uy = (y2 - y1) / lg;
    d.ligne(X(x1), Y(y1), X(x2 - 6 * ux), Y(y2 - 6 * uy), { trait, ep: 1.3, tirets });
    d.trace([[X(x2), Y(y2)], [X(x2 - 8 * ux + 4.5 * uy), Y(y2 - 8 * uy - 4.5 * ux)], [X(x2 - 8 * ux - 4.5 * uy), Y(y2 - 8 * uy + 4.5 * ux)]], { fond: trait, ferme: true });
  };
  for (const f of sc.b || []) fleche(f, '#222222');
  for (const f of sc.d || []) fleche(f, couleur, [3, 2]);
  for (const [x, y, l, principal] of sc.j || []) {
    d.cercle(X(x), Y(y), 12 * k, { fond: principal ? couleur : '#5b6a66' });
    d.texte(X(x), Y(y) + 4 * k, l, { taille: 11 * k, gras: true, couleur: '#ffffff', ancre: 'milieu' });
  }
  return 300 * k;
}

// Les blocs de texte d'une fiche consigne ; mis en page à la plus grande taille qui tient dans la hauteur donnée.
function blocsTexteDiff(d, blocs, x, y, w, hMax) {
  for (const taille of [12, 11, 10, 9, 8, 7]) {
    const inter = taille * 1.28, prep = blocs.map(bl => ({ ...bl, lignes: d.couper(bl.texte, w - (bl.cadre ? 12 : 0), taille, bl.gras) }));
    const haut = prep.reduce((s, bl) => s + (bl.titre ? taille * 1.15 : 0) + bl.lignes.length * inter + (bl.cadre ? 8 : 0) + taille * 0.55, 0);
    if (haut > hMax && taille > 7) continue;
    let yy = y;
    for (const bl of prep) {
      const hb = bl.lignes.length * inter + (bl.titre ? taille * 1.15 : 0);
      if (bl.cadre) d.rect(x, yy - 2, w, hb + 8, { fond: bl.cadre, rayon: 4 });
      const dx = bl.cadre ? 6 : 0;
      if (bl.titre) { yy += taille * 1.05; d.texte(x + dx, yy + 2, bl.titre.toUpperCase(), { taille: taille * 0.72, gras: true, couleur: bl.couleur || '#555555' }); yy += taille * 0.1; }
      for (const l of bl.lignes) { yy += inter; d.texte(x + dx, yy, l, { taille, gras: !!bl.gras, couleur: '#111111' }); }
      yy += (bl.cadre ? 8 : 0) + taille * 0.55;
    }
    return yy;
  }
  return y;
}

// Une fiche consigne (demi-page A4) pour une table ou un groupe.
function carteTablePdfDiff(d, b, g, nomGroupe, jeuSeance, y0, hCarte) {
  const M = 28, w = d.l - 2 * M, couleur = couleurPdfDiff(b, g.axe);
  d.rect(M, y0, w, hCarte, { trait: couleur, ep: 1.5, rayon: 8 });
  d.rect(M, y0, w, 34, { fond: couleur, rayon: 8 });
  d.rect(M, y0 + 20, w, 14, { fond: couleur });
  d.texte(M + 14, y0 + 23, d.tenir(`${nomGroupe} · ${nomAxeDiff(b, g.axe)}`, w - 28, 16, true), { taille: 16, gras: true, couleur: '#ffffff' });
  const noms = g.membres.filter(id => Donnees.get('eleves', id)).map(id => nomOutil(id)).join(' · ');
  d.texte(M + 14, y0 + 50, d.tenir(noms ? `Joueurs : ${noms}` : '', w - 28, 10.5), { taille: 10.5, couleur: '#333333' });
  const haut = y0 + 62, bas = y0 + hCarte - 12;
  if (g.jeu) {
    // Matchs à thème : la règle du match, en grand.
    const jeu = g.jeu;
    blocsTexteDiff(d, [{ titre: 'Match à thème', texte: jeu.titre, gras: true, couleur }, { titre: 'La règle', texte: jeu.regle, cadre: clairPdfDiff(couleur, 0.88), couleur },
      { titre: 'Organisation', texte: 'Match en 11 points. À 3 à la table : le troisième arbitre, puis on tourne. On note le score à la fin.', couleur }], M + 14, haut, w - 28, bas - haut);
    return;
  }
  const sit = situationDiff(b, g.axe, g.niveau, g.rang ?? 0);
  if (!sit) return;
  let xt = M + 14, wt = w - 28;
  if (!sit.perso && sit.schema) {
    const ws = 132;
    const hs = schemaPdfDiff(d, sit, M + 10, haut - 8, ws, couleur);
    const leg = d.couper(Object.entries(sit.legende || {}).map(([l, n]) => `${l} ${n}`).join(' · '), ws, 7.5);
    leg.forEach((l, i) => d.texte(M + 10 + ws / 2, haut - 8 + hs + 4 + i * 9, l, { taille: 7.5, couleur: '#555555', ancre: 'milieu' }));
    if ((sit.schema.b || []).length) d.texte(M + 10 + ws / 2, haut - 8 + hs + 4 + leg.length * 9 + 2, 'Trait plein : la balle', { taille: 7, couleur: '#777777', ancre: 'milieu' });
    xt = M + 10 + ws + 14; wt = w - (ws + 34);
  }
  const blocs = [
    { texte: sit.titre, gras: true },
    { titre: 'Dispositif', texte: sit.dispositif, couleur },
    { titre: 'But', texte: sit.but, couleur },
    { titre: 'Réussite', texte: sit.reussite, cadre: clairPdfDiff(couleur, 0.88), couleur, gras: true },
    sit.facile && { titre: 'Trop difficile ? Version plus facile', texte: sit.facile, couleur },
    sit.dur && { titre: 'Réussi ? Version plus difficile', texte: sit.dur, couleur },
    sit.conseil && { titre: 'Pour réussir', texte: sit.conseil, couleur },
    jeuSeance && { titre: 'Pour commencer et pour finir', texte: `Match « ${jeuSeance.titre} » : ${jeuSeance.regle}`, couleur },
  ].filter(Boolean).filter(bl => bl.texte);
  blocsTexteDiff(d, blocs, xt, haut - 4, wt, bas - haut + 4);
}

function dessinerFichesDiff(c, cfg) {
  const gr = groupesDuTypeDiff(cfg), b = banqueDiff(cfg);
  const d = DessinPdf({ ...PAGE_A4_PORTRAIT, titre: `${b.nom} — fiches pour les tables` });
  const M = 40, w = d.l - 2 * M, date = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const nomGroupe = i => (gr.type === 'besoins' ? `Groupe ${i + 1}` : `Table ${i + 1}`);
  const jeuSeance = gr.type === 'theme' ? jeuDiff(b, gr.axe, gr.rangJeu ?? 0) : null;
  const liste = gr.liste.map(g => (gr.type === 'matchs' ? { ...g, jeu: jeuDiff(b, g.axe, g.rangJeu ?? 0) } : g));
  // Page 1 : pour l'enseignant.
  d.texte(M, 56, `Séance de ${b.nom.toLowerCase()} — ${c.nom}`, { taille: 18, gras: true });
  const facon = gr.type === 'theme' ? `même thème pour tous : ${String(nomAxeDiff(b, gr.axe)).toLowerCase()}` : gr.type === 'matchs' ? 'matchs à thème' : 'groupes par besoin';
  d.texte(M, 76, `${date} · ${facon}`, { taille: 11, couleur: '#555555' });
  let y = 96;
  if (jeuSeance) {
    y = blocsTexteDiff(d, [{ titre: '1. Jouer pour constater · 3. Rejouer pour vérifier', texte: `Match « ${jeuSeance.titre} » : ${jeuSeance.regle}`, cadre: '#f1efe9' },
      { titre: '2. S’entraîner', texte: 'Chaque table fait la situation de sa fiche (selon son degré).' }], M, y, w, 120) + 6;
  }
  liste.forEach((g, i) => {
    const sit = g.jeu ? null : situationDiff(b, g.axe, g.niveau, g.rang ?? 0), couleur = couleurPdfDiff(b, g.axe);
    const noms = g.membres.filter(id => Donnees.get('eleves', id)).map(id => nomOutil(id)).join(', ');
    const lignes = d.couper(noms, w - 20, 9.5);
    const h = 34 + lignes.length * 12;
    if (y + h > d.h - 50) { d.nouvellePage(); y = 50; }
    d.rect(M, y, 5, h - 6, { fond: couleur });
    d.texte(M + 12, y + 12, `${nomGroupe(i)} · ${nomAxeDiff(b, g.axe)}${g.jeu ? '' : ` · degré ${g.niveau}`}`, { taille: 11.5, gras: true, couleur });
    d.texte(M + 12, y + 26, d.tenir(g.jeu ? `Match : ${g.jeu.titre}` : sit ? `Fiche : ${sit.titre}` : 'Pas de fiche', w - 20, 10), { taille: 10 });
    lignes.forEach((l, k) => d.texte(M + 12, y + 39 + k * 12, l, { taille: 9.5, couleur: '#444444' }));
    y += h + 4;
  });
  d.texte(M, d.h - 30, 'Les fiches consignes suivent : deux par feuille, à couper en deux et à poser sur la table. Elles ne montrent ni degré ni note.', { taille: 8.5, couleur: '#777777' });
  // Fiches consignes, deux par feuille.
  const H = d.h / 2;
  liste.forEach((g, i) => {
    if (i % 2 === 0) d.nouvellePage();
    const y0 = i % 2 === 0 ? 22 : H + 14;
    carteTablePdfDiff(d, b, g, nomGroupe(i), jeuSeance, y0, H - 36);
    if (i % 2 === 0) d.ligne(20, H, d.l - 20, H, { trait: '#999999', ep: 0.6, tirets: [4, 4] });
  });
  return d;
}

async function apercuFichesDiff(c, cfg) {
  if (!groupesDuTypeDiff(cfg)) return toast('Fais d’abord les groupes.', 'erreur');
  const nom = `${banqueDiff(cfg).nom} ${c.nom} ${aujourdhui()}`, dessin = dessinerFichesDiff(c, cfg);
  const pages = dessin.pages.map((_, i) => dessin.versSvg(i));
  const { d, resultat } = ouvrirModale(`Fiches pour les tables — ${c.nom}`,
    `<p class="aide">${pluriel(pages.length, 'page')} : la première pour toi, puis les fiches consignes (deux par feuille, à couper). C’est exactement ce que contiendra le PDF.</p><div class="apercu-pdf">${pages.map(s => `<div class="feuille-pdf">${s}</div>`).join('')}</div>`,
    `<button type="button" class="primaire" data-pdf>${iconeEcole('telecharger')}Télécharger le PDF</button><button type="button" data-imprimer>${iconeEcole('imprimer')}Imprimer</button><span class="espace"></span><button type="button" data-fermer autofocus>Retour</button>`,
    'modale-large modale-apercu-pdf');
  d.addEventListener('click', e => {
    if (e.target.closest('[data-pdf]')) lancer(async () => { telechargerBlob(new Blob([await dessin.versPdf()], { type: 'application/pdf' }), `${nom}.pdf`); toast('PDF enregistré dans tes téléchargements', 'ok'); });
    if (e.target.closest('[data-imprimer]')) imprimerZoneEcole(`<div class="impression-pdf">${pages.join('')}</div>`, nom);
  });
  await resultat;
}
