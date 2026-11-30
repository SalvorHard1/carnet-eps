'use strict';
// Profils de discipline : ce qui change d'une discipline à l'autre (EPS, SVT…) est rangé ici.
// Vocabulaire affiché, liste des activités / thèmes, référentiels de compétences proposés, référentiel par niveau,
// outils proposés, nom du carnet. Le reste de l'appli (élèves, notes, compétences, appréciations, agenda, clé…) est commun.
// Un carnet = une discipline : le choix est gardé dans le carnet (réglage « discipline »), donc il suit sur la clé.
// Changer de discipline n'efface aucune donnée : seuls l'affichage et les propositions changent.
// Les données gardent leurs noms internes (champ `apsa` = l'activité / le thème de la séance ou de l'évaluation),
// pour rester lisibles par les versions précédentes de l'appli.
// (Fichier chargé tôt : il n'utilise les autres fichiers qu'au moment des appels.)

// Appréciations des carnets de SVT et de physique-chimie : phrases AJOUTÉES à celles de la banque (appreciations.js ›
// phrasesAppr, objectifsAppr, bilans), pour que « 🎲 Autre formulation » change vraiment la tournure. Écrites d'après des
// appréciations de SVT données par l'enseignant (v1.72.0) : « travail irrégulier », « leçons », « il est urgent de réagir »…
// v1.78.0 : une banque PAR discipline, d'après des appréciations de SVT et de physique-chimie de collègues d'une même
// classe. Deux professeurs de la même classe (un de SVT, un de PC) ne reçoivent plus les mêmes tournures : la SVT parle
// d'écrits, d'analyse de documents, de curiosité, de confiance ; la PC d'exercices, de notions appliquées, de questions,
// de copies. (Aucune phrase en commun entre les deux banques : ne pas en recopier une de l'une à l'autre.)
// Niveaux 3 et 4 : une liste ; niveaux 1 et 2 : une liste par ton (b bienveillant, n neutre, x exigeant) ; t = télégraphique.
// (Phrases à la 3e personne ; « et » + verbe sans sujet seulement avec un verbe de COORD_VOUS_APPR, pour le vouvoiement.
// Pas d'adjectif accordé à l'élève : le sexe n'est pas toujours connu.)
const PLUS_SVT_APPR = {
  attitude: {
    4: { p: ['{S} fournit un travail sérieux et régulier, en classe comme à la maison.', '{S} participe activement et avec pertinence en classe.',
      'Le sérieux et la régularité du travail sont remarquables {ce}.', '{S} montre une vraie curiosité pour les sciences.',
      'Les remarques de {P} en classe sont pertinentes et enrichissent les échanges.', '{S} gagne en maturité et en confiance, à l’écrit comme à l’oral.',
      '{S} s’investit pleinement dans la matière, avec une curiosité constante.', 'L’écoute est attentive et la participation toujours constructive.',
      '{S} rayonne en classe par sa participation et sa curiosité.', 'Le travail est sérieux, approfondi, et la curiosité pour le vivant bien réelle.',
      '{S} s’implique avec enthousiasme dans les activités et les échanges.', '{S} fait preuve d’un grand sérieux.', 'Le travail est d’une grande qualité.',
      '{S} travaille avec rigueur et curiosité.'],
    t: ['Travail sérieux et régulier.', 'Curiosité scientifique.', 'Participation pertinente.', 'Écoute de grande qualité.'] },
    3: { p: ['{S} fait preuve de bonne volonté en classe.', 'L’implication en classe est réelle.', '{S} s’implique volontiers dans les activités proposées.',
      '{S} montre de l’intérêt pour la matière et participe régulièrement.', 'L’écoute est attentive et les questions posées à bon escient.',
      '{S} s’investit dans les activités proposées avec le souci de comprendre.', 'Le travail est fait avec sérieux et la participation est régulière.',
      '{S} fait des efforts constants pour progresser.', '{S} travaille avec régularité, si bien que la confiance s’installe peu à peu.',
      'L’intérêt pour la matière est réel et le travail régulier.', '{S} travaille avec application.', 'Le travail est régulier et soigné.',
      '{S} participe avec intérêt.', 'L’attitude en classe est positive.', '{S} fait preuve de sérieux en classe.', 'Le sérieux en classe est appréciable.'],
    t: ['Bonne volonté.', 'Intérêt pour la matière.', 'Écoute attentive.', 'Efforts constants.'] },
    2: { p: { b: ['{S} montre de la bonne volonté, qui doit maintenant devenir plus régulière.', '{S} est capable de mieux avec un peu plus de travail personnel.',
        'Il faut oser davantage à l’oral : poser des questions et oser l’erreur aide à progresser.', 'Plus d’audace à l’écrit comme à l’oral permettrait à {P} de progresser.',
        'Le travail est fait, mais il gagnerait à être davantage approfondi.', '{S} peut gagner en confiance en participant davantage.',
        'Le sérieux est là, mais l’investissement reste inégal.', '{S} peut s’investir davantage.'],
      n: ['L’investissement reste inégal d’une séance à l’autre.', 'Le travail est fait mais reste trop peu approfondi.', 'L’attitude en classe est encore trop passive.',
        '{S} participe trop peu en classe.', 'La participation orale reste timide.'],
      x: ['{S} doit s’investir davantage dans ses apprentissages.', '{S} manque trop souvent de sérieux dans le travail.',
        'L’attitude en classe est trop passive : {s} doit se manifester davantage.', 'Le travail personnel ne suffit pas à accompagner la compréhension du cours.',
        '{S} doit se ressaisir : on n’a rien sans rien.'] },
    t: { b: ['Bonne volonté à confirmer.', 'Participation à développer.'], n: ['Attitude trop passive.', 'Travail peu approfondi.'], x: ['Manque de sérieux.', 'Passivité en classe.'] } },
    1: { p: { b: ['{S} doit se remobiliser : un travail régulier lui permettra de progresser.', '{S} doit retrouver le goût de l’effort pour reprendre confiance.',
        'Rien n’est perdu, mais {s} doit se remettre au travail dès maintenant.'],
      n: ['{S} s’investit trop peu dans le travail.', 'La participation et le travail personnel sont très insuffisants.'],
      x: ['Le manque de travail est inquiétant : il est urgent de réagir.', 'Le manque de participation et d’efforts est préoccupant.'] },
    t: { b: ['Remobilisation nécessaire.'], n: ['Travail insuffisant.'], x: ['Manque de travail inquiétant.', 'Manque d’efforts préoccupant.'] } },
  },
  competences: {
    4: { p: ['Les capacités rédactionnelles et l’analyse scientifique sont de qualité.', 'L’analyse des documents est fine et les conclusions précises.',
      'Les écrits de {P} sont convaincants et bien rédigés.', 'Les compétences d’analyse et d’argumentation sont très bien maîtrisées.'],
    t: ['Analyse scientifique de qualité.', 'Écrits convaincants.'] },
    3: { p: ['{S} exploite correctement les documents, avec une rédaction soignée.', 'Les écrits sont clairs et témoignent d’un cours bien assimilé.',
      'L’analyse des documents est de bonne qualité.', 'Les écrits sont soignés et bien construits.'],
    t: ['Écrits clairs.', 'Bonne analyse des documents.'] },
    2: { p: { b: ['L’analyse des documents progresse, mais doit encore gagner en précision.', '{S} doit oser développer davantage ses réponses à l’écrit.'],
      n: ['Les réponses écrites manquent encore de développement.', 'L’exploitation des documents reste partielle.'],
      x: ['Les réponses écrites sont trop peu développées.', 'L’exploitation des documents est trop superficielle.'] },
    t: { b: ['Réponses à développer.'], n: ['Analyse partielle.'], x: ['Réponses trop succinctes.'] } },
    1: { p: { b: ['{S} a encore du mal à exploiter un document et à rédiger une réponse.'], n: ['L’analyse des documents et la rédaction posent problème.'],
      x: ['Les réponses écrites sont très insuffisantes.'] },
    t: { b: ['Analyse à construire.'], n: ['Rédaction difficile.'], x: ['Écrits insuffisants.'] } },
  },
  progression: {
    4: { p: ['{S} a réalisé de très nets progrès {ce}.', 'Les progrès de {P} sont nets et récompensent un travail régulier.', 'Les progrès sont notables {ce}.'],
      t: ['Progrès notables.', 'Très nette progression.'] },
    3: { p: ['Les résultats progressent {ce}.', 'La moyenne est en progression, signe d’un travail plus efficace.', '{S} a su progresser {ce}.'],
      t: ['Résultats en hausse.', 'Moyenne en progression.'] },
    2: { p: { b: ['Le niveau se maintient : {s} peut encore progresser.'], n: ['Le niveau se maintient {ce}.'], x: ['Les résultats ne progressent pas.'] },
      t: { b: ['Niveau maintenu.'], n: ['Niveau maintenu.'], x: ['Pas de progrès.'] } },
    1: { p: { b: ['Une légère baisse se fait sentir {ce} : les efforts ne doivent pas se relâcher.'], n: ['Les résultats baissent {ce}.'],
      x: ['Les résultats chutent nettement {ce}.', 'Les résultats sont en baisse : {s} doit se ressaisir.'] },
      t: { b: ['Légère baisse.'], n: ['Résultats en baisse.'], x: ['Chute des résultats.'] } },
  },
};
// Résultats (rubrique « Connaissances »), niveaux 1 et 2.
const PLUS_RESULTATS_SVT_APPR = {
  2: { p: { b: ['Les résultats{apsa} sont corrects, quoique encore fragiles.', 'Le niveau{apsa} est correct et peut s’améliorer avec un travail plus régulier.',
      'Les connaissances{apsa} sont présentes mais pourraient encore être approfondies.'],
    n: ['Les résultats{apsa} restent irréguliers.', 'Le niveau{apsa} reste fragile.', 'L’ensemble{apsa} est assez juste.'],
    x: ['Les connaissances{apsa} ne sont pas assez approfondies.', 'Le niveau{apsa} reste trop fragile.', 'Le travail ne suffit pas encore à maîtriser les connaissances{apsa}.'] },
  t: { b: ['Résultats corrects mais fragiles{apsa}.'], n: ['Résultats irréguliers{apsa}.'], x: ['Connaissances pas assez approfondies{apsa}.'] } },
  1: { p: { b: ['Les résultats{apsa} sont encore fragiles : un travail régulier permettra de progresser.',
      '{S} rencontre de réelles difficultés{apsa}, qu’un travail personnel régulier aidera à surmonter.'],
    n: ['Les résultats{apsa} sont insuffisants.', 'Le niveau{apsa} reste fragile et insuffisant.'],
    x: ['Les résultats{apsa} sont très insuffisants et inquiétants.', 'Les connaissances{apsa} sont trop lacunaires pour progresser.'] },
  t: { b: ['Résultats fragiles{apsa}.'], n: ['Résultats insuffisants{apsa}.'], x: ['Résultats inquiétants{apsa}.'] } },
};
// Objectifs ajoutés (infinitif, 3e personne : « ses leçons » devient « tes leçons » quand le texte s'adresse à l'élève).
const OBJECTIFS_PLUS_SVT_APPR = {
  attitude: ['fournir un travail plus régulier', 'accentuer ses efforts', 'se remobiliser sans attendre', 'participer plus activement en classe',
    'oser poser des questions et oser l’erreur', 'oser davantage à l’écrit comme à l’oral', 'adopter une attitude plus active en classe',
    's’impliquer davantage à l’oral', 'prendre la parole plus souvent'],
  competences: ['approfondir son travail personnel', 'revoir régulièrement ce qui est fait en classe', 'développer davantage ses réponses écrites',
    'mieux exploiter les documents', 'développer la réflexion et l’argumentation', 'soigner la rédaction de ses réponses',
    'justifier ses réponses à l’aide des documents'],
  moteur: ['approfondir les connaissances vues en classe', 'apprendre ses leçons pour mieux comprendre les mécanismes'],
  methodo: ['soigner la présentation des schémas'],
  progression: ['se remobiliser pour retrouver de bons résultats', 'maintenir ses efforts face à des notions plus difficiles'],
  regularite: ['travailler avec plus de régularité', 'gagner en régularité dans le travail personnel'],
  haut: ['continuer sur cette voie', 'rester dans cette dynamique', 'garder ce rythme de travail', 'conserver cette curiosité',
    'continuer à approfondir son travail', 'conserver ce sérieux', 'continuer à participer ainsi', 'cultiver cette curiosité pour les sciences'],
};
// Bilans d'ouverture ajoutés (case « Commencer par un bilan général »).
const BILANS_PLUS_SVT_APPR = {
  periode: { 4: ['{S} termine ce {per} avec d’excellents résultats.', '{S} réalise un {per} remarquable, fruit d’un travail sérieux.',
      '{S} signe un excellent {per}, avec des écrits de grande qualité.', '{S} réalise un très bon {per}, porté par une vraie curiosité scientifique.',
      '{S} réalise un {per} excellent, porté par un travail approfondi.', '{S} réalise un {per} de grande qualité, à l’écrit comme à l’oral.',
      '{S} réussit pleinement ce {per} grâce à un travail rigoureux.', '{S} réalise un {per} très réussi.'],
    3: ['{S} réalise un {per} plutôt réussi.', '{S} réalise un bon {per}, avec un travail sérieux.', '{S} réalise un assez bon {per}.', '{S} réalise un {per} de bonne tenue.',
      '{S} réalise un {per} réussi, avec un réel intérêt pour la matière.', '{S} réalise un {per} sérieux, aux résultats satisfaisants.', '{S} termine ce {per} sur une note positive.',
      '{S} réalise un {per} convaincant.', '{S} réalise un {per} régulier et satisfaisant.'],
    2: { b: ['{S} réalise un ensemble correct, mais encore irrégulier.', '{S} réalise un assez bon {per}, qui peut encore gagner en profondeur.',
        '{S} réalise un {per} correct, qui peut encore gagner en régularité.', '{S} réalise un {per} satisfaisant par moments, plus fragile à d’autres.',
        '{S} réalise un {per} correct, avec des acquis à approfondir.', '{S} réalise un {per} assez satisfaisant, à faire fructifier.'],
      n: ['{S} réalise un {per} mitigé.', '{S} réalise un {per} correct dans l’ensemble.', '{S} réalise un {per} assez juste.'],
      x: ['{S} réalise un {per} trop irrégulier.', '{S} signe un {per} plutôt décevant.', '{S} réalise un {per} en dessous de ce qui est attendu.'] },
    1: { b: ['{S} réalise un {per} fragile, mais rien n’est perdu.', '{S} traverse un {per} fragile, mais garde les moyens de réagir.', '{S} réalise un {per} difficile ; un sursaut est encore possible.'],
      n: ['{S} réalise un {per} insuffisant.'], x: ['{S} réalise un {per} inquiétant.', '{S} signe un {per} décevant par manque de travail.'] } },
  annee: { 4: ['{S} termine l’année avec d’excellents résultats.', '{S} achève une très belle année, portée par sa curiosité.', '{S} réalise une année de grande qualité.'],
    3: ['{S} réalise une année plutôt réussie.', '{S} réalise une année positive.', '{S} signe une année de bonne tenue.'],
    2: { b: ['{S} réalise une année correcte, mais encore irrégulière.'], n: ['{S} réalise une année correcte dans l’ensemble.'], x: ['{S} réalise une année trop irrégulière.'] },
    1: { b: ['{S} réalise une année fragile.'], n: ['{S} réalise une année insuffisante.'], x: ['{S} réalise une année inquiétante.'] } },
};

const PLUS_PC_APPR = {
  attitude: {
    4: { p: ['{S} travaille avec beaucoup de sérieux et de régularité.', 'Le travail fourni est sérieux, régulier et approfondi.', '{S} fait preuve d’une implication sans faille.',
      'L’attitude en classe est très sérieuse et positive.', 'L’implication en classe est excellente, tout comme la participation.',
      '{S} s’implique avec énergie dans les exercices comme en travaux pratiques.', '{S} travaille de façon efficace, autonome et organisée.',
      '{S} pose des questions pertinentes, toujours avec le souci de comprendre.', '{S} montre une grande volonté et une participation de qualité.',
      'L’excellente participation de {P} est un atout pour toute la classe.', '{S} se montre très volontaire.', 'La participation est de grande qualité.',
      '{S} travaille avec une remarquable constance.'],
    t: ['Excellente participation.', 'Grande volonté.', 'Travail efficace et autonome.', 'Très grand sérieux.'] },
    3: { p: ['{S} travaille avec sérieux.', 'Le travail fourni est sérieux.', 'La participation en classe est régulière et constructive.', '{S} montre une réelle bonne volonté.',
      'L’attitude en classe est sérieuse et positive.', '{S} s’applique dans les exercices et participe volontiers.', '{S} se met au travail sans attendre, notamment en TP.',
      'Le sérieux en classe est réel et les exercices sont faits avec soin.', 'L’implication est réelle, en cours comme en TP.', '{S} fait preuve d’application.',
      'Le travail est fait avec régularité.', '{S} se montre volontaire en classe.', '{S} participe de façon constructive.', 'L’investissement en classe est satisfaisant.',
      '{S} travaille avec constance.'],
    t: ['Participation régulière.', 'Implication réelle.', 'Attitude positive.'] },
    2: { p: { b: ['{S} doit gagner en régularité dans son travail.', 'Le travail fourni est encore irrégulier : un effort de constance est attendu.', 'L’engagement est réel mais irrégulier.',
        'Une participation plus active en classe permettrait de progresser encore.', '{S} ne doit pas hésiter à poser des questions pour rendre son travail plus efficace.',
        '{S} doit poursuivre ses efforts sans se décourager ni douter de ses capacités.', '{S} peut gagner en régularité.', 'La bonne volonté est là, mais doit s’affirmer.'],
      n: ['{S} montre un engagement irrégulier.', 'Le travail fourni est trop irrégulier.', 'Le travail personnel manque de régularité.', 'La participation en classe reste trop discrète.'],
      x: ['Le travail fourni est trop irrégulier et insuffisant.', 'Il faut accentuer les efforts : le travail reste insuffisant.', '{S} est capable de bien mieux en s’investissant davantage.',
        '{S} doit se manifester davantage en classe et refaire les exercices.'] },
    t: { b: ['Travail à rendre plus régulier.', 'Questions à poser davantage.'], n: ['Travail irrégulier.', 'Investissement inégal.'], x: ['Travail trop irrégulier.', 'Efforts insuffisants.'] } },
    1: { p: { b: ['Il faut se remettre au travail sans attendre : {s} en a les moyens.', 'Pour reprendre confiance, {s} doit poser des questions et refaire les exercices.'],
      n: ['Le travail fourni est insuffisant.', '{S} doit fournir de gros efforts.'],
      x: ['{S} doit fournir de gros efforts sans attendre.', 'Il est urgent de réagir : le travail fourni est très insuffisant.',
        '{S} doit se manifester en classe pour commencer à surmonter ses difficultés.'] },
    t: { b: ['Confiance à reprendre.'], n: ['Efforts nécessaires.'], x: ['Réaction urgente nécessaire.', 'Travail très insuffisant.'] } },
  },
  competences: {
    4: { p: ['{S} mobilise les notions avec aisance pour résoudre les exercices.', '{S} maîtrise les notions et de nombreuses compétences.',
      'Les raisonnements sont clairs et les résultats bien justifiés.'],
    t: ['Notions mobilisées avec aisance.', 'Raisonnements clairs.'] },
    3: { p: ['{S} applique correctement les notions dans les exercices.', 'Les compétences travaillées, en exercice comme en TP, sont acquises.',
      'Les exercices sont bien menés dans l’ensemble.', 'Les méthodes vues en classe sont bien appliquées.', 'Les raisonnements sont corrects dans l’ensemble.'],
    t: ['Exercices bien menés.', 'Notions bien appliquées.'] },
    2: { p: { b: ['{S} comprend les notions, mais doit encore s’entraîner à les appliquer.', 'Les notions sont comprises ; leur application en exercice reste à consolider.'],
      n: ['Les copies manquent encore de contenu.', 'L’application des notions en exercice reste fragile.'],
      x: ['{S} comprend des notions, mais les copies manquent de contenu.', 'Les exercices sont trop souvent laissés inachevés.'] },
    t: { b: ['Exercices à travailler.'], n: ['Copies peu développées.'], x: ['Copies trop pauvres.'] } },
    1: { p: { b: ['{S} a besoin d’aide pour appliquer les notions en exercice.'], n: ['{S} peine à exprimer les mécanismes et à appliquer les notions.'],
      x: ['Les difficultés à exprimer des mécanismes ne sont pas surmontées.'] },
    t: { b: ['Application à construire.'], n: ['Notions peu appliquées.'], x: ['Difficultés non surmontées.'] } },
  },
  progression: {
    4: { p: ['La progression est remarquable {ce}.', 'Les efforts fournis portent pleinement leurs fruits {ce}.', 'Les résultats reflètent enfin les compétences de {P}.'],
      t: ['Progression remarquable.', 'Efforts pleinement récompensés.'] },
    3: { p: ['Les efforts portent leurs fruits {ce}.', 'Une progression encourageante se dessine {ce}.', 'Les résultats progressent, à l’image des efforts fournis.'],
      t: ['Efforts récompensés.', 'Résultats qui progressent.'] },
    2: { p: { b: ['Le niveau se maintient : de nouveaux progrès sont possibles.'], n: ['Le niveau ne bouge guère {ce}.'], x: ['Le niveau ne progresse plus.', 'Les résultats marquent le pas.'] },
      t: { b: ['Niveau tenu.'], n: ['Niveau inchangé.'], x: ['Résultats qui marquent le pas.'] } },
    1: { p: { b: ['Une baisse se fait sentir {ce} : il faut se remobiliser.'], n: ['Les résultats sont en recul {ce}.'], x: ['Les résultats sont en chute {ce}.'] },
      t: { b: ['Baisse : se remobiliser.'], n: ['Résultats en recul.'], x: ['Résultats en chute.'] } },
  },
};
// Compétences, comportement et progression : en PC, ces phrases REMPLACENT celles de la banque commune (que garde la SVT).
const PHRASES_PC_PROPRES = {
  competences: {
    4: { p: ['Les compétences travaillées sont parfaitement maîtrisées.', '{S} maîtrise très bien les compétences du programme.'], t: ['Compétences parfaitement maîtrisées.'] },
    3: { p: ['Les compétences travaillées sont acquises dans l’ensemble.', '{S} maîtrise correctement les compétences travaillées.'], t: ['Compétences acquises dans l’ensemble.'] },
    2: { p: { b: ['Les compétences se mettent en place et restent à consolider.', '{S} avance dans l’acquisition des compétences.'],
      n: ['Les compétences sont en partie acquises.', 'L’acquisition des compétences reste fragile.'],
      x: ['Les compétences sont encore trop fragiles.', 'L’acquisition des compétences doit nettement progresser.'] },
    t: { b: ['Compétences en cours d’acquisition.'], n: ['Compétences en partie acquises.'], x: ['Compétences trop fragiles.'] } },
    1: { p: { b: ['Les compétences restent à acquérir : la persévérance paiera.'], n: ['Les compétences travaillées ne sont pas encore acquises.'],
      x: ['Les compétences travaillées ne sont pas maîtrisées.'] },
    t: { b: ['Compétences à acquérir.'], n: ['Compétences pas encore acquises.'], x: ['Compétences non maîtrisées.'] } },
  },
  comportement: {
    4: { p: ['{S} a une attitude exemplaire, en cours comme en TP.', 'Le comportement en classe est irréprochable.'], t: ['Comportement irréprochable.'] },
    3: { p: ['{S} adopte un comportement correct et respectueux.', 'Le comportement en classe est correct.', '{S} respecte les consignes, y compris en TP.'],
      t: ['Comportement correct.', 'Consignes respectées.'] },
    2: { p: { b: ['{S} doit veiller à mieux écouter les consignes.', 'Une meilleure écoute en classe aiderait à progresser.', 'L’écoute en classe reste à améliorer.'],
      n: ['Le comportement en classe est parfois à reprendre.', 'L’écoute en classe est encore inégale.'],
      x: ['{S} doit impérativement mieux écouter les consignes.', 'Le comportement en classe n’est pas satisfaisant.', 'L’écoute en classe doit changer.'] },
    t: { b: ['Écoute à améliorer.'], n: ['Comportement parfois à reprendre.'], x: ['Comportement à corriger.', 'Écoute insuffisante.'] } },
    1: { p: { b: ['Le comportement en classe doit s’améliorer pour progresser sereinement.'], n: ['Le comportement en classe pose problème.', 'Le comportement freine nettement les progrès.'],
      x: ['Le comportement est inacceptable et nuit au travail de la classe.', 'Le comportement perturbe la classe : c’est inacceptable.'] },
    t: { b: ['Comportement à améliorer nettement.'], n: ['Comportement problématique.'], x: ['Comportement inacceptable.'] } },
  },
  progression: {
    4: { p: ['{S} a beaucoup progressé {ce}.', 'Les progrès réalisés {ce} sont remarquables.'], t: ['Beaucoup de progrès.', 'Progrès remarquables.'] },
    3: { p: ['{S} progresse {ce}.', 'Des progrès se font sentir {ce}.'], t: ['En progrès.', 'Des progrès.'] },
    2: { p: { b: ['Le niveau reste stable : {s} peut viser plus haut.'], n: ['Le niveau est stable {ce}.'], x: ['Le niveau stagne {ce}.'] },
      t: { b: ['Résultats stables.'], n: ['Résultats stables.'], x: ['Résultats qui stagnent.'] } },
    1: { p: { b: ['Le niveau fléchit {ce} : il faut se ressaisir.'], n: ['Le niveau fléchit {ce}.'], x: ['Le niveau est en net recul {ce}.'] },
      t: { b: ['Résultats en baisse : se ressaisir.'], n: ['Résultats en baisse.'], x: ['Net recul.'] } },
  },
};
// Phrase d'objectif (dernière phrase) : modèles propres à chaque discipline, à la place de ceux de l'EPS (redigerAppr).
// {but} : l'objectif à l'infinitif ; {deTu} : « de … » adressé à l'élève ; {imp} : impératif ; {Suite} : « Pour la suite »…
// haut : élève qui réussit (hautB : ton bienveillant) ; sinon un modèle par ton.
const OBJECTIF_SVT_APPR = {
  hautB: ['Bravo ! Il faut maintenant {but}.', 'Félicitations ! {Suite}, {imp}.', 'Bravo ! Je te conseille maintenant {deTu}.',
    'Très bien ! {Suite}, il faudra {but}.', 'Très bon travail ! Il faut maintenant {but}.', 'Bravo pour ce travail ! Il faut {but}.'],
  haut: ['Il faut maintenant {but}.', '{Suite}, l’objectif sera {deTu}.', 'Je te conseille, pour la suite, {deTu}.'],
  bienveillant: ['{Suite}, il faudra {but}. Il faut s’accrocher !', 'Je te conseille, pour la suite, {deTu}. Courage !', 'Afin de progresser, {imp}. Courage !', '{Suite}, l’essentiel sera {deTu}. Courage !',
    'Pour progresser, il faudra {but}. Il faut garder confiance !'],
  neutre: ['{Suite}, il faudra {but}.', 'Je te conseille, pour la suite, {deTu}.', 'Afin de progresser, {imp}.', '{Suite}, l’objectif sera {deTu}.'],
  exigeant: ['{S} doit maintenant {but}.', 'Il faut impérativement {but} : des efforts sont attendus.', '{Suite}, il faudra impérativement {but}.', 'Je te demande, pour la suite, {deTu}.'],
};
const OBJECTIF_PC_APPR = {
  hautB: ['Félicitations ! Il faut maintenant {but}.', 'Bravo, il faut {but} !', 'Félicitations ! Je te conseille maintenant {deTu}.',
    'Bon travail ! Il faut maintenant {but}.', 'Félicitations ! {Suite}, il s’agira {deTu}.', 'Bravo ! {Suite}, il faudra {but}.'],
  haut: ['Il faut maintenant {but}.', '{Suite}, il s’agira {deTu}.', 'Je te conseille, pour la suite, {deTu}.'],
  bienveillant: ['{Suite}, il faudra {but}. Courage !', 'Je te conseille, pour la suite, {deTu} : les efforts paieront.', 'Afin de progresser, {imp}. Courage !', 'Il faudra désormais {but}. Courage !',
    '{Suite}, il s’agira {deTu}. Courage !'],
  neutre: ['{Suite}, il faudra {but}.', 'Je te conseille, pour la suite, {deTu}.', 'Afin de progresser, {imp}.', '{Suite}, il s’agira {deTu}.'],
  exigeant: ['{S} doit maintenant {but}.', 'Il faut impérativement {but}.', '{Suite}, il faudra impérativement {but} : c’est une condition de la réussite.',
    'Je te demande, pour la suite, {deTu}.'],
};
const PLUS_RESULTATS_PC_APPR = {
  2: { p: { b: ['Les résultats{apsa} sont moyens et peuvent progresser avec plus d’entraînement.', 'Le niveau{apsa} est correct, mais les notions demandent encore du travail.',
      'Les notions{apsa} sont en partie comprises et doivent être consolidées.'],
    n: ['Les résultats{apsa} sont moyens dans l’ensemble.', 'Le niveau d’ensemble{apsa} est trop juste.', 'Les résultats{apsa} restent fragiles.'],
    x: ['Les résultats{apsa} sont trop justes au regard des capacités de {P}.', 'Les notions{apsa} sont trop peu maîtrisées.'] },
  t: { b: ['Résultats moyens, à consolider{apsa}.'], n: ['Niveau trop juste{apsa}.'], x: ['Notions trop peu maîtrisées{apsa}.'] } },
  1: { p: { b: ['Les résultats{apsa} sont fragiles, mais un entraînement régulier permettra de progresser.',
      '{S} rencontre des difficultés{apsa} : poser des questions aidera à les surmonter.'],
    n: ['L’ensemble{apsa} est insuffisant.', 'Les résultats{apsa} restent très fragiles.'],
    x: ['Le niveau{apsa} est très insuffisant.', 'Les difficultés{apsa} ne sont pas surmontées.'] },
  t: { b: ['Résultats fragiles{apsa}.'], n: ['Ensemble insuffisant{apsa}.'], x: ['Niveau très insuffisant{apsa}.'] } },
};
const OBJECTIFS_PLUS_PC_APPR = {
  attitude: ['s’investir davantage dans ses apprentissages', 'fournir davantage de travail à la maison', 'participer davantage en classe', 'poser davantage de questions',
    'se manifester davantage en classe', 'persévérer sans se décourager'],
  competences: ['refaire les exercices corrigés en classe', 'étoffer le contenu de ses copies', 's’entraîner à appliquer les notions', 'gagner en efficacité dans son travail'],
  moteur: ['s’entraîner davantage sur les exercices', 'revoir les méthodes de résolution'],
  methodo: ['vérifier systématiquement les unités', 'présenter les calculs avec plus de soin'],
  progression: ['réagir rapidement pour retrouver son niveau', 'redoubler d’efforts pour retrouver de bons résultats'],
  regularite: ['viser des résultats plus réguliers', 'conserver la même attitude face au travail'],
  haut: ['poursuivre avec la même détermination', 'continuer dans ce sens', 'conserver la même attitude face au travail', 'garder cette efficacité'],
};
// (PC : ces bilans REMPLACENT ceux de la banque commune, voir bilansSeuls ; la SVT garde les communs + les siens.)
const BILANS_PLUS_PC_APPR = {
  periode: { 4: ['{S} signe un {per} d’un excellent niveau.', '{S} signe un {per} remarquable, fruit d’un travail efficace.', '{S} termine ce {per} sur d’excellents résultats.',
      '{S} réalise un {per} très satisfaisant.', '{S} réussit brillamment ce {per}.', '{S} livre un {per} de très grande qualité.', '{S} réalise un {per} brillant.',
      '{S} réalise un {per} exemplaire.', '{S} accomplit un {per} remarquable.', '{S} signe un très beau {per}.', '{S} achève ce {per} avec brio.'],
    3: ['{S} réalise un ensemble satisfaisant.', '{S} réalise un {per} sérieux et satisfaisant.', '{S} signe un {per} qui récompense ses efforts.', '{S} réalise un {per} plutôt solide.',
      '{S} réussit ce {per}.', '{S} réalise un {per} solide.', '{S} signe un {per} positif.', '{S} réalise un {per} encourageant et réussi.', '{S} réalise un ensemble de bonne qualité.',
      '{S} réalise un bon ensemble.', '{S} réalise un {per} réussi dans l’ensemble.', '{S} achève ce {per} sur de bons résultats.', '{S} réalise un {per} tout à fait honorable.'],
    2: { b: ['{S} réalise un ensemble correct, avec une marge de progrès.', '{S} réalise un {per} correct, qui demande encore des efforts.', '{S} réalise un {per} correct, à consolider.',
        '{S} réalise un {per} correct mais perfectible.', '{S} réalise un ensemble correct, qui peut encore progresser.', '{S} réalise un {per} correct, avec de bonnes bases.',
        '{S} réalise un {per} prometteur, qui reste à confirmer.', '{S} réalise un {per} honnête, qui peut encore s’améliorer.'],
      n: ['{S} réalise un ensemble correct.', '{S} réalise un {per} moyen dans l’ensemble.', '{S} réalise un {per} juste correct.', '{S} réalise un {per} irrégulier dans l’ensemble.', '{S} réalise un ensemble moyen.'],
      x: ['{S} signe un {per} trop juste.', '{S} réalise un ensemble fragile.', '{S} réalise un {per} en deçà de ses capacités.', '{S} réalise un {per} insuffisamment travaillé.'] },
    1: { b: ['{S} réalise un {per} difficile, mais rien n’est perdu.', '{S} réalise un {per} compliqué, qui appelle une réaction.', '{S} réalise un {per} difficile, mais garde les moyens de progresser.',
        '{S} vit un {per} délicat, mais tout reste possible.'],
      n: ['{S} réalise un ensemble insuffisant.', '{S} réalise un {per} insuffisant.', '{S} réalise un {per} fragile.'],
      x: ['{S} réalise un {per} très insuffisant.', '{S} réalise un ensemble insuffisant et préoccupant.', '{S} signe un {per} préoccupant.'] } },
  annee: { 4: ['{S} réalise une année très satisfaisante.', '{S} réalise une année d’un excellent niveau.', '{S} signe une année remarquable.', '{S} réussit brillamment son année.', '{S} achève l’année avec brio.'],
    3: ['{S} réalise un ensemble satisfaisant sur l’année.', '{S} réalise une année de qualité.', '{S} mène une année réussie.', '{S} signe une année solide.', '{S} réalise une année sérieuse et réussie.'],
    2: { b: ['{S} réalise une année correcte, avec une marge de progrès.', '{S} réalise une année correcte, à consolider.', '{S} réalise une année prometteuse, qui reste à confirmer.'],
      n: ['{S} réalise une année moyenne dans l’ensemble.', '{S} réalise une année irrégulière.'], x: ['{S} signe une année trop juste.', '{S} réalise une année en deçà de ses capacités.'] },
    1: { b: ['{S} vit une année difficile, mais rien n’est perdu.', '{S} réalise une année compliquée, mais garde les moyens de progresser.'],
      n: ['{S} réalise une année insuffisante dans l’ensemble.', '{S} réalise une année en difficulté.'], x: ['{S} réalise une année très insuffisante.', '{S} signe une année préoccupante.'] } },
};
// Objectifs propres à la PC : REMPLACENT ceux de la banque commune pour ces rubriques (la SVT garde les communs).
const OBJECTIFS_PC_PROPRES = {
  haut: ['maintenir ce niveau d’exigence', 'garder cette régularité dans le travail', 'continuer à poser des questions', 'continuer à s’investir de la sorte',
    'conserver cette rigueur', 'viser encore plus haut', 'rester sur cette voie'],
  attitude: ['s’impliquer plus régulièrement', 'participer davantage à l’oral', 'commencer le travail dès le début de la séance', 's’investir à chaque séance',
    'adopter une attitude plus active'],
  competences: ['s’entraîner sur les exercices du cours', 'refaire les exercices sans regarder la correction', 'mettre en pratique les méthodes vues en classe',
    'consolider ses acquis par des exercices réguliers'],
  progression: ['retrouver son niveau en se remettant au travail', 'se ressaisir rapidement'],
  regularite: ['travailler plus régulièrement'],
};

// ---------- Anglais : banque propre (comme la PC, elle REMPLACE les compétences, le comportement, la progression,
// les objectifs et les bilans communs : un collègue de SVT ou de PC de la même classe n'écrit pas les mêmes phrases).
// Règles : pas d'adjectif accordé (sexe parfois inconnu), jamais de comparaison avec la classe, pas de « toi / ta ».
const PHRASES_ANG_PROPRES = {
  competences: {
    4: { p: ['Les compétences de compréhension et d’expression sont très bien maîtrisées.', '{S} maîtrise très bien les compétences travaillées, à l’oral comme à l’écrit.',
      'Les activités langagières sont toutes maîtrisées avec assurance.', '{S} réinvestit avec aisance le lexique et les structures de chaque séquence.'],
    t: ['Compétences très bien maîtrisées.', 'Lexique et structures bien réinvestis.'] },
    3: { p: ['Les compétences travaillées sont acquises dans l’ensemble.', '{S} comprend bien les documents et sait en rendre compte.',
      'Les tâches demandées sont bien réalisées, à l’oral comme à l’écrit.', '{S} réutilise correctement le lexique de chaque séquence.', 'Les compétences de compréhension sont solides.',
      'Les compétences sont acquises.', 'Les documents sont bien compris.', 'Les tâches sont bien réalisées.', 'Le lexique est bien réutilisé.'],
    t: ['Compétences acquises.', 'Documents bien compris.'] },
    2: { p: { b: ['Les compétences{apsa} se mettent en place et restent à consolider.', 'La compréhension est correcte, l’expression demande encore de l’entraînement.',
        '{S} comprend l’essentiel des documents, mais doit enrichir ses productions.', 'Les documents sont compris dans leurs grandes lignes ; les productions restent à étoffer.',
        'Les bases sont posées : il reste à gagner en précision, à l’oral comme à l’écrit.', 'Les tâches sont réalisées, mais encore de façon incomplète.',
        '{S} repère bien les informations principales et doit maintenant développer ses réponses.', 'L’expression progresse, mais doit encore gagner en richesse.',
        'Les productions restent à étoffer.', 'L’expression doit encore s’enrichir.', 'La compréhension est bonne, l’expression à enrichir.', 'Les réponses gagneraient à être développées.',
        'L’écrit reste à développer.', 'L’expression reste à étoffer.', 'Les réponses restent trop courtes.', 'L’oral reste à développer.'],
      n: ['Les compétences{apsa} sont en partie acquises.', 'Les productions restent courtes et peu développées.', 'La compréhension des documents reste partielle.'],
      x: ['Les compétences{apsa} sont encore trop fragiles.', 'Les productions écrites et orales manquent nettement de contenu.', 'La compréhension des documents doit nettement progresser.'] },
    t: { b: ['Compétences en cours d’acquisition.', 'Expression à enrichir.'], n: ['Compétences en partie acquises.', 'Productions trop courtes.'],
      x: ['Compétences trop fragiles.', 'Compréhension insuffisante.'] } },
    1: { p: { b: ['Les compétences restent à acquérir : un travail régulier du vocabulaire aidera beaucoup.', 'La compréhension des documents reste difficile, mais des progrès sont possibles.'],
      n: ['Les compétences travaillées ne sont pas encore acquises.', '{S} peine à comprendre les documents et à s’exprimer.'],
      x: ['Les compétences travaillées ne sont pas maîtrisées.', 'Les bases de la langue font défaut.'] },
    t: { b: ['Compétences à acquérir.'], n: ['Compétences pas encore acquises.'], x: ['Compétences non maîtrisées.', 'Bases fragiles.'] } },
  },
  comportement: {
    4: { p: ['{S} a une attitude exemplaire et respecte la parole des autres.', 'Le comportement en classe est irréprochable.', '{S} écoute avec attention, notamment pendant les écoutes de documents.'],
      t: ['Comportement irréprochable.', 'Écoute exemplaire.'] },
    3: { p: ['{S} adopte un comportement correct et respectueux.', 'Le comportement en classe est correct.', '{S} respecte les consignes et la parole des autres.'],
      t: ['Comportement correct.', 'Consignes respectées.'] },
    2: { p: { b: ['{S} doit veiller à mieux écouter pendant les documents audio.', 'Une meilleure écoute en classe aiderait à progresser.', 'L’écoute en classe reste à améliorer.'],
      n: ['Le comportement en classe est parfois à reprendre.', 'Les bavardages gênent parfois l’écoute des documents.'],
      x: ['{S} doit impérativement mieux écouter en classe.', 'Le comportement en classe n’est pas satisfaisant.', 'Les bavardages empêchent trop souvent l’écoute.'] },
    t: { b: ['Écoute à améliorer.'], n: ['Comportement parfois à reprendre.'], x: ['Comportement à corriger.', 'Bavardages gênants.'] } },
    1: { p: { b: ['Le comportement en classe doit s’améliorer pour progresser sereinement.'], n: ['Le comportement en classe pose problème.', 'Le comportement freine nettement les progrès.'],
      x: ['Le comportement est inacceptable et nuit au travail de la classe.', 'Le comportement perturbe les séances : c’est inacceptable.'] },
    t: { b: ['Comportement à améliorer nettement.'], n: ['Comportement problématique.'], x: ['Comportement inacceptable.'] } },
  },
  progression: {
    4: { p: ['{S} a beaucoup progressé {ce}, notamment à l’oral.', 'Les progrès réalisés {ce} sont remarquables.', 'Les efforts de {P} se voient nettement {ce}.'],
      t: ['Beaucoup de progrès.', 'Progrès remarquables.'] },
    3: { p: ['{S} progresse {ce}.', 'Des progrès se font sentir {ce}.', 'L’aisance progresse {ce}.'], t: ['En progrès.', 'Des progrès.'] },
    2: { p: { b: ['Le niveau reste stable : {s} peut viser plus haut.', 'Le niveau se maintient : de nouveaux progrès sont à portée.'], n: ['Le niveau est stable {ce}.'],
      x: ['Le niveau stagne {ce}.', 'Les résultats marquent le pas {ce}.'] },
    t: { b: ['Résultats stables.'], n: ['Résultats stables.'], x: ['Résultats qui stagnent.'] } },
    1: { p: { b: ['Le niveau fléchit {ce} : il faut se ressaisir.'], n: ['Le niveau fléchit {ce}.'], x: ['Le niveau est en net recul {ce}.'] },
      t: { b: ['Résultats en baisse : se ressaisir.'], n: ['Résultats en baisse.'], x: ['Net recul.'] } },
  },
};
// Tournures ajoutées (concatAppr) aux phrases propres de l'anglais.
const PLUS_ANG_APPR = {
  attitude: {
    4: { p: ['{S} participe avec plaisir et entraîne la classe.', '{S} ose prendre des risques à l’oral, ce qui est très positif.', 'L’implication en classe est excellente.',
      '{S} se porte volontaire pour les dialogues et les présentations.', '{S} travaille avec une remarquable constance.', '{S} fait preuve d’une curiosité réjouissante pour la langue.',
      'La participation de {P} est un véritable atout pour la classe.', '{S} s’investit avec énergie dans chaque activité.'],
    t: ['Grande implication.', 'Participation dynamique.', 'Belle curiosité.'] },
    3: { p: ['{S} travaille avec sérieux.', 'La participation en classe est régulière et constructive.', '{S} s’applique et participe volontiers.', 'L’attitude en classe est sérieuse et positive.',
      '{S} se montre volontaire en classe.', 'Le travail est fait avec régularité.', '{S} s’implique dans les travaux de groupe.', 'L’investissement en classe est satisfaisant.',
      '{S} s’applique en classe.', '{S} participe avec sérieux.', 'Le travail est sérieux.', '{S} fait preuve de bonne volonté.',
      'La participation est régulière.', 'L’attitude est positive.', '{S} travaille bien en classe.', 'Le travail en classe est appliqué.'],
    t: ['Attitude positive.', 'Travail régulier.', 'Bonne implication.'] },
    2: { p: { b: ['{S} doit gagner en régularité dans son travail.', 'Une participation plus active permettrait de progresser encore.', 'La bonne volonté est là, mais doit s’affirmer.',
        '{S} ne doit pas hésiter à demander de l’aide quand une consigne n’est pas comprise.', '{S} peut gagner en régularité.'],
      n: ['Le travail fourni est irrégulier.', 'La participation reste trop discrète.', 'Le travail personnel manque de régularité.'],
      x: ['Le travail fourni est trop irrégulier.', '{S} est capable de bien mieux en s’investissant davantage.', 'Il faut accentuer les efforts : le travail reste insuffisant.'] },
    t: { b: ['Travail à rendre plus régulier.'], n: ['Travail irrégulier.', 'Participation discrète.'], x: ['Efforts insuffisants.'] } },
    1: { p: { b: ['Il faut se remettre au travail sans attendre : {s} en a les moyens.', 'Pour reprendre confiance, {s} doit apprendre ses leçons et participer.'],
      n: ['Le travail fourni est insuffisant.', '{S} doit fournir de gros efforts.'],
      x: ['Il est urgent de réagir : le travail fourni est très insuffisant.', '{S} doit fournir de gros efforts sans attendre.'] },
    t: { b: ['Confiance à reprendre.'], n: ['Efforts nécessaires.'], x: ['Réaction urgente nécessaire.'] } },
  },
  moteur: {
    4: { p: ['Le niveau est excellent.', 'Les résultats sont excellents.', 'Le niveau en anglais est excellent.', '{S} comprend les documents avec finesse et s’exprime avec précision.', 'La maîtrise de la langue est remarquable.',
      '{S} s’exprime avec un vocabulaire riche et des structures variées.', 'Les productions écrites sont riches et soignées.'],
    t: ['Niveau excellent.', 'Langue riche et précise.', 'Productions soignées.'] },
    3: { p: ['Le niveau en anglais est satisfaisant.', 'Les acquis sont solides dans l’ensemble.', '{S} comprend bien les documents étudiés.', 'Les productions sont correctes et bien construites.',
      'Le vocabulaire de chaque séquence est bien maîtrisé.', '{S} obtient de bons résultats aux évaluations.', 'Les acquis sont solides.', 'Le niveau est bon.',
      'Le vocabulaire est bien maîtrisé.', 'Les résultats sont bons.', 'Les bases sont solides.'],
    t: ['Bon niveau.', 'Acquis solides.', 'Vocabulaire maîtrisé.'] },
    2: { p: { b: ['Les résultats sont moyens et peuvent progresser avec un apprentissage régulier du vocabulaire.', 'Le niveau est correct, mais la grammaire demande encore du travail.',
        'Les bases sont là et doivent être consolidées.', 'Les acquis{apsa} sont à consolider.', 'Le niveau{apsa} peut encore progresser.', 'Le vocabulaire reste à enrichir.',
        'La grammaire reste à consolider.', 'Les bases sont à renforcer.'],
      n: ['Les résultats sont moyens dans l’ensemble.', 'Le vocabulaire est encore trop limité.', 'Les règles de grammaire sont encore mal fixées.',
        'Le vocabulaire reste limité.', 'La grammaire reste fragile.', 'Les résultats sont moyens.'],
      x: ['Les résultats sont trop justes au regard des capacités de {P}.', 'Le vocabulaire et la grammaire sont trop peu maîtrisés.'] },
    t: { b: ['Résultats à consolider.'], n: ['Vocabulaire limité.', 'Grammaire fragile.'], x: ['Bases trop peu maîtrisées.'] } },
    1: { p: { b: ['Les résultats sont fragiles, mais un apprentissage régulier des leçons permettra de progresser.', 'Les difficultés sont réelles, mais pas insurmontables.'],
      n: ['Les bases de la langue sont encore très fragiles.', 'Les résultats{apsa} restent très insuffisants.'],
      x: ['Le niveau est très insuffisant.', 'Les bases de la langue ne sont pas acquises.'] },
    t: { b: ['Résultats fragiles.'], n: ['Bases très fragiles.'], x: ['Niveau très insuffisant.'] } },
  },
  methodo: {
    4: { p: ['{S} participe à l’oral avec spontanéité et une belle intonation.', 'L’oral est fluide et la prononciation soignée.', '{S} interagit avec aisance et relance les échanges.'],
      t: ['Oral fluide.', 'Belle intonation.'] },
    3: { p: ['{S} participe régulièrement à l’oral.', 'La prononciation est correcte et l’oral se comprend bien.', '{S} prend part aux échanges avec plaisir.'],
      t: ['Participation orale régulière.', 'Prononciation correcte.'] },
    2: { p: { b: ['La prononciation demande encore un peu d’attention.', '{S} peut gagner en aisance en osant parler davantage.'],
      n: ['La participation orale reste trop rare.', 'L’oral reste hésitant.'], x: ['L’oral est trop rare pour progresser.', 'La prise de parole est très insuffisante.'] },
    t: { b: ['Prononciation à soigner.'], n: ['Oral hésitant.'], x: ['Oral trop rare.'] } },
    1: { p: { b: ['Prendre la parole reste difficile : chaque petit essai compte.'], n: ['L’oral est presque absent.'], x: ['Aucun effort n’est fait pour parler en anglais.'] },
      t: { b: ['Oral à oser.'], n: ['Oral presque absent.'], x: ['Pas d’effort à l’oral.'] } },
  },
};
const OBJECTIF_ANG_APPR = {
  hautB: ['Well done ! Il faut maintenant {but}.', 'Bravo ! {Suite}, il faudra {but}.', 'Félicitations ! Je te conseille maintenant {deTu}.', 'Très bon travail ! Il faut {but}.',
    'Bravo, keep it up ! {Suite}, {imp}.', 'Excellent travail ! {Suite}, l’objectif sera {deTu}.'],
  haut: ['Il faut maintenant {but}.', '{Suite}, l’objectif sera {deTu}.', 'Je te conseille, pour la suite, {deTu}.'],
  bienveillant: ['{Suite}, il faudra {but}. Courage !', 'Je te conseille, pour la suite, {deTu}. Keep going !', 'Afin de progresser, {imp}. Courage !', 'Il faudra désormais {but} : les efforts paieront.',
    '{Suite}, l’essentiel sera {deTu}. Courage !'],
  neutre: ['{Suite}, il faudra {but}.', 'Je te conseille, pour la suite, {deTu}.', 'Afin de progresser, {imp}.', '{Suite}, l’objectif sera {deTu}.'],
  exigeant: ['{S} doit maintenant {but}.', 'Il faut impérativement {but}.', '{Suite}, il faudra impérativement {but} : des efforts sont attendus.', 'Je te demande, pour la suite, {deTu}.'],
};
const OBJECTIFS_ANG_PROPRES = {
  haut: ['garder cette curiosité pour la langue', 'continuer à prendre des risques à l’oral', 'lire et écouter de l’anglais en dehors de la classe', 'viser encore plus haut',
    'enrichir encore son vocabulaire', 'rester sur cette voie', 'garder cette régularité dans le travail'],
  attitude: ['participer davantage à l’oral', 's’impliquer à chaque séance', 'oser prendre la parole, même pour une phrase courte', 'adopter une attitude plus active',
    'demander de l’aide quand une consigne n’est pas comprise'],
  competences: ['développer davantage ses productions', 'réutiliser le vocabulaire de la séquence', 's’entraîner à rendre compte d’un document', 'relire ses productions écrites',
    'enrichir ses phrases avec des connecteurs', 'justifier davantage ses réponses', 'prendre le temps de relire les consignes', 'écrire des phrases plus longues',
    'écouter les documents plusieurs fois à la maison'],
  progression: ['retrouver son niveau en se remettant au travail', 'se ressaisir rapidement'],
  regularite: ['apprendre ses leçons plus régulièrement'],
};
const OBJECTIFS_PLUS_ANG_APPR = {
  moteur: ['apprendre le vocabulaire chaque semaine', 'revoir les règles de grammaire vues en classe', 'refaire les exercices de la séquence'],
  methodo: ['travailler sa prononciation en répétant à voix haute', 's’entraîner à parler à partir de mots clés', 'parler sans lire ses notes'],
};
const BILANS_ANG_APPR = {
  periode: { 4: ['{S} signe un excellent {per}.', '{S} réalise un {per} remarquable, fruit d’un travail régulier.', '{S} réussit brillamment ce {per}.', '{S} termine ce {per} sur d’excellents résultats.',
      '{S} réalise un {per} de très grande qualité.', '{S} réalise un très beau {per}.'],
    3: ['{S} réalise un bon {per}.', '{S} signe un bon {per}.', '{S} réussit son {per}.', '{S} réalise un {per} réussi.', '{S} mène un bon {per}.', '{S} réalise un {per} sérieux et réussi.', '{S} signe un {per} solide.', '{S} réalise un {per} satisfaisant.', '{S} réalise un {per} positif.',
      '{S} achève ce {per} sur de bons résultats.', '{S} réalise un bon ensemble.'],
    2: { b: ['{S} réalise un {per} correct, avec une marge de progrès.', '{S} réalise un {per} prometteur, qui reste à confirmer.', '{S} réalise un {per} correct, à consolider.',
        '{S} réalise un {per} encourageant.', '{S} signe un {per} correct.', '{S} mène un {per} honnête.',
        '{S} réalise un {per} honnête, qui peut encore s’améliorer.'],
      n: ['{S} réalise un {per} moyen dans l’ensemble.', '{S} réalise un {per} juste correct.', '{S} réalise un {per} irrégulier.'],
      x: ['{S} signe un {per} trop juste.', '{S} réalise un {per} en deçà de ses capacités.', '{S} réalise un {per} insuffisamment travaillé.'] },
    1: { b: ['{S} réalise un {per} difficile, mais rien n’est perdu.', '{S} vit un {per} délicat, mais tout reste possible.'],
      n: ['{S} réalise un {per} insuffisant.', '{S} réalise un {per} fragile.'], x: ['{S} réalise un {per} très insuffisant.', '{S} signe un {per} préoccupant.'] } },
  annee: { 4: ['{S} réalise une excellente année.', '{S} signe une année remarquable.', '{S} réussit brillamment son année.'],
    3: ['{S} réalise une bonne année.', '{S} mène une année réussie.', '{S} signe une année solide.'],
    2: { b: ['{S} réalise une année correcte, avec une marge de progrès.', '{S} réalise une année prometteuse, qui reste à confirmer.'],
      n: ['{S} réalise une année moyenne dans l’ensemble.', '{S} réalise une année irrégulière.'], x: ['{S} signe une année trop juste.', '{S} réalise une année en deçà de ses capacités.'] },
    1: { b: ['{S} vit une année difficile, mais rien n’est perdu.'], n: ['{S} réalise une année insuffisante.'], x: ['{S} réalise une année très insuffisante.', '{S} signe une année préoccupante.'] } },
};
// SES : banques propres (compétences, comportement, progression ; tournures ajoutées ; objectifs ; bilans). Un collègue d'une autre
// discipline de la même classe n'écrit pas les mêmes phrases. Règles : pas d'adjectif accordé, jamais de comparaison avec la classe,
// pas de « toi / ta » ; plusieurs tournures COURTES de longueur voisine par niveau (en mode court, la plus courte revient sinon sans cesse).
const PHRASES_SES_PROPRES = {
  competences: {
    4: { p: ['Les savoir-faire de la discipline sont très bien maîtrisés.', '{S} analyse les documents avec finesse et construit des raisonnements rigoureux.',
      '{S} mobilise ses connaissances avec pertinence pour argumenter.', 'Les données chiffrées sont lues et interprétées avec aisance.',
      'L’argumentation est rigoureuse.', 'Les documents sont très bien exploités.', 'Le raisonnement est solide.', 'Les données sont bien maîtrisées.'],
    t: ['Savoir-faire très bien maîtrisés.', 'Raisonnement rigoureux.'] },
    3: { p: ['Les savoir-faire travaillés sont acquis dans l’ensemble.', '{S} exploite correctement les documents et sait en tirer l’essentiel.',
      'Les calculs et la lecture des données sont maîtrisés.', '{S} construit une argumentation claire.', 'Les savoir-faire sont acquis.',
      'Les documents sont bien exploités.', 'Les données sont bien lues.', 'L’argumentation est claire.', 'Le raisonnement est construit.'],
    t: ['Savoir-faire acquis.', 'Documents bien exploités.'] },
    2: { p: { b: ['Les savoir-faire{apsa} se mettent en place et restent à consolider.', 'Les documents sont compris, mais l’argumentation doit gagner en rigueur.',
        '{S} repère l’essentiel d’un document et doit maintenant l’expliquer.', 'La lecture des données chiffrées progresse et reste à consolider.',
        'Les idées sont là : il reste à les relier par un raisonnement.', 'Les réponses gagneraient à être justifiées.', 'L’argumentation reste à étoffer.',
        'Les données restent à mieux exploiter.', 'Les réponses restent trop descriptives.', 'Le raisonnement reste à construire.', 'Les calculs restent à consolider.'],
      n: ['Les savoir-faire{apsa} sont en partie acquis.', 'Les documents sont paraphrasés plus qu’analysés.', 'La lecture des données chiffrées reste hésitante.'],
      x: ['Les savoir-faire{apsa} sont encore trop fragiles.', 'L’argumentation manque nettement de rigueur.', 'Les documents sont trop peu exploités.'] },
    t: { b: ['Savoir-faire à consolider.', 'Argumentation à étoffer.'], n: ['Savoir-faire en partie acquis.', 'Documents paraphrasés.'],
      x: ['Savoir-faire trop fragiles.', 'Argumentation insuffisante.'] } },
    1: { p: { b: ['Les savoir-faire restent à acquérir : refaire les exercices de méthode aidera beaucoup.', 'L’analyse des documents reste difficile, mais des progrès sont possibles.'],
      n: ['Les savoir-faire travaillés ne sont pas encore acquis.', '{S} peine à exploiter les documents et à argumenter.'],
      x: ['Les savoir-faire travaillés ne sont pas maîtrisés.', 'Les bases de la méthode font défaut.'] },
    t: { b: ['Savoir-faire à acquérir.'], n: ['Savoir-faire pas encore acquis.'], x: ['Savoir-faire non maîtrisés.'] } },
  },
  comportement: {
    4: { p: ['{S} a une attitude exemplaire et respecte la parole des autres lors des débats.', 'Le comportement en classe est irréprochable.', '{S} écoute avec attention et argumente avec respect.'],
      t: ['Comportement irréprochable.', 'Écoute exemplaire.'] },
    3: { p: ['{S} adopte un comportement correct et respectueux.', 'Le comportement en classe est correct.', '{S} respecte les consignes et la parole des autres.'],
      t: ['Comportement correct.', 'Consignes respectées.'] },
    2: { p: { b: ['Une meilleure écoute en classe aiderait à progresser.', 'L’écoute en classe reste à améliorer.', '{S} doit mieux respecter la parole des autres lors des débats.'],
      n: ['Le comportement en classe est parfois à reprendre.', 'Les bavardages gênent parfois le travail.'],
      x: ['{S} doit impérativement mieux écouter en classe.', 'Le comportement en classe n’est pas satisfaisant.', 'Les bavardages nuisent trop souvent au travail.'] },
    t: { b: ['Écoute à améliorer.'], n: ['Comportement parfois à reprendre.'], x: ['Comportement à corriger.', 'Bavardages gênants.'] } },
    1: { p: { b: ['Le comportement en classe doit s’améliorer pour progresser sereinement.'], n: ['Le comportement en classe pose problème.', 'Le comportement freine nettement les progrès.'],
      x: ['Le comportement est inacceptable et nuit au travail de la classe.', 'Le comportement perturbe les cours : c’est inacceptable.'] },
    t: { b: ['Comportement à améliorer nettement.'], n: ['Comportement problématique.'], x: ['Comportement inacceptable.'] } },
  },
  progression: {
    4: { p: ['{S} a beaucoup progressé {ce}, notamment dans l’analyse des documents.', 'Les progrès réalisés {ce} sont remarquables.', 'Les efforts de {P} se voient nettement {ce}.'],
      t: ['Beaucoup de progrès.', 'Progrès remarquables.'] },
    3: { p: ['{S} progresse {ce}.', 'Des progrès se font sentir {ce}.', 'La méthode progresse {ce}.'], t: ['En progrès.', 'Des progrès.'] },
    2: { p: { b: ['Le niveau reste stable : {s} peut viser plus haut.', 'Le niveau se maintient : de nouveaux progrès sont à portée.'], n: ['Le niveau est stable {ce}.'],
      x: ['Le niveau stagne {ce}.', 'Les résultats marquent le pas {ce}.'] },
    t: { b: ['Résultats stables.'], n: ['Résultats stables.'], x: ['Résultats qui stagnent.'] } },
    1: { p: { b: ['Le niveau fléchit {ce} : il faut se ressaisir.'], n: ['Le niveau fléchit {ce}.'], x: ['Le niveau est en net recul {ce}.'] },
      t: { b: ['Résultats en baisse : se ressaisir.'], n: ['Résultats en baisse.'], x: ['Net recul.'] } },
  },
};
// Tournures ajoutées (concatAppr) aux phrases propres des SES.
const PLUS_SES_APPR = {
  attitude: {
    4: { p: ['{S} participe avec pertinence et enrichit les échanges.', '{S} fait preuve d’une belle curiosité pour l’actualité économique et sociale.',
      'L’implication en classe est excellente.', '{S} s’investit avec énergie dans les débats.', '{S} travaille avec une remarquable constance.',
      'La participation de {P} est un véritable atout pour la classe.'],
    t: ['Grande implication.', 'Participation pertinente.', 'Belle curiosité.'] },
    3: { p: ['{S} travaille avec sérieux.', 'La participation en classe est régulière et constructive.', '{S} s’applique et participe volontiers.',
      'L’attitude en classe est sérieuse et positive.', '{S} se montre volontaire en classe.', 'Le travail est fait avec régularité.',
      '{S} s’applique en classe.', '{S} participe avec sérieux.', 'Le travail est sérieux.', 'La participation est régulière.', 'L’attitude est positive.'],
    t: ['Attitude positive.', 'Travail régulier.', 'Bonne implication.'] },
    2: { p: { b: ['{S} doit gagner en régularité dans son travail.', 'Une participation plus active permettrait de progresser encore.', 'La bonne volonté est là, mais doit s’affirmer.',
        '{S} peut gagner en régularité.', 'La participation reste à affirmer.'],
      n: ['Le travail fourni est irrégulier.', 'La participation reste trop discrète.', 'Le travail personnel manque de régularité.'],
      x: ['Le travail fourni est trop irrégulier.', '{S} est capable de bien mieux en s’investissant davantage.', 'Il faut accentuer les efforts : le travail reste insuffisant.'] },
    t: { b: ['Travail à rendre plus régulier.'], n: ['Travail irrégulier.', 'Participation discrète.'], x: ['Efforts insuffisants.'] } },
    1: { p: { b: ['Il faut se remettre au travail sans attendre : {s} en a les moyens.', 'Pour reprendre confiance, {s} doit apprendre son cours et participer.'],
      n: ['Le travail fourni est insuffisant.', '{S} doit fournir de gros efforts.'],
      x: ['Il est urgent de réagir : le travail fourni est très insuffisant.', '{S} doit fournir de gros efforts sans attendre.'] },
    t: { b: ['Confiance à reprendre.'], n: ['Efforts nécessaires.'], x: ['Réaction urgente nécessaire.'] } },
  },
  moteur: {
    4: { p: ['Les notions du programme sont parfaitement maîtrisées.', 'Les connaissances sont précises et bien mobilisées.', 'Le vocabulaire économique et sociologique est maîtrisé.',
      'Les résultats sont excellents.', 'Les mécanismes étudiés sont très bien compris.', 'Le niveau est excellent.'],
    t: ['Connaissances précises.', 'Notions maîtrisées.', 'Niveau excellent.'] },
    3: { p: ['Les connaissances sont solides dans l’ensemble.', 'Les notions du programme sont bien acquises.', 'Les mécanismes étudiés sont bien compris.',
      '{S} obtient de bons résultats aux évaluations.', 'Les connaissances sont solides.', 'Les notions sont acquises.', 'Le niveau est bon.', 'Les résultats sont bons.'],
    t: ['Bon niveau.', 'Connaissances solides.', 'Notions acquises.'] },
    2: { p: { b: ['Les connaissances{apsa} sont à consolider par un travail régulier du cours.', 'Les notions sont connues, mais leurs définitions manquent encore de précision.',
        'Les bases sont là et doivent être consolidées.', 'Les mécanismes restent à mieux expliquer.', 'Le vocabulaire reste à préciser.', 'Les définitions restent à fixer.',
        'Les connaissances restent à consolider.', 'Les bases sont à renforcer.', 'Les notions restent à préciser.',
        'Les définitions sont à revoir.', 'Le cours reste à mieux fixer.', 'Les notions sont à approfondir.'],
      n: ['Les résultats sont moyens dans l’ensemble.', 'Les connaissances restent approximatives.', 'Les définitions sont encore mal fixées.',
        'Les connaissances restent floues.', 'Les résultats sont moyens.'],
      x: ['Les résultats sont trop justes au regard des capacités de {P}.', 'Les notions du programme sont trop peu maîtrisées.'] },
    t: { b: ['Connaissances à consolider.'], n: ['Connaissances approximatives.', 'Définitions fragiles.'], x: ['Notions trop peu maîtrisées.'] } },
    1: { p: { b: ['Les résultats sont fragiles, mais un apprentissage régulier du cours permettra de progresser.', 'Les difficultés sont réelles, mais pas insurmontables.',
        'Les bases restent à construire, pas à pas.', 'Les notions de base sont à reprendre.', 'Un travail régulier du cours fera la différence.'],
      n: ['Les notions de base sont encore très fragiles.', 'Les résultats{apsa} restent très insuffisants.'],
      x: ['Le niveau est très insuffisant.', 'Les notions de base ne sont pas acquises.'] },
    t: { b: ['Résultats fragiles.'], n: ['Notions très fragiles.'], x: ['Niveau très insuffisant.'] } },
  },
  methodo: {
    4: { p: ['La méthode est rigoureuse, de l’analyse du document à l’argumentation.', 'Les données chiffrées sont lues et calculées avec précision.', 'Les productions écrites sont structurées et convaincantes.'],
      t: ['Méthode rigoureuse.', 'Écrits structurés.'] },
    3: { p: ['La méthode est bien appliquée.', 'Les calculs et la lecture des graphiques sont maîtrisés.', 'Les réponses sont construites et argumentées.'],
      t: ['Méthode appliquée.', 'Réponses argumentées.'] },
    2: { p: { b: ['La méthode demande encore de l’entraînement.', 'Les réponses doivent davantage s’appuyer sur les documents.', 'La lecture des données reste à consolider.'],
      n: ['La méthode reste fragile.', 'Les réponses restent peu construites.'], x: ['La méthode est trop peu appliquée.', 'Les consignes de méthode sont négligées.'] },
    t: { b: ['Méthode à consolider.'], n: ['Méthode fragile.'], x: ['Méthode négligée.'] } },
    1: { p: { b: ['La méthode reste difficile : les exercices guidés aideront.'], n: ['La méthode n’est pas encore acquise.'], x: ['Aucun effort de méthode n’est fait.'] },
      t: { b: ['Méthode à reprendre.'], n: ['Méthode non acquise.'], x: ['Pas d’effort de méthode.'] } },
  },
};
const OBJECTIF_SES_APPR = {
  hautB: ['Bravo ! Il faut maintenant {but}.', 'Bravo ! {Suite}, il faudra {but}.', 'Félicitations ! Je te conseille maintenant {deTu}.', 'Très bon travail ! Il faut {but}.',
    'Excellent travail ! {Suite}, l’objectif sera {deTu}.'],
  haut: ['Il faut maintenant {but}.', '{Suite}, l’objectif sera {deTu}.', 'Je te conseille, pour la suite, {deTu}.'],
  bienveillant: ['{Suite}, il faudra {but}. Courage !', 'Je te conseille, pour la suite, {deTu}. Courage !', 'Afin de progresser, {imp}. Courage !', 'Il faudra désormais {but} : les efforts paieront.',
    '{Suite}, l’essentiel sera {deTu}. Courage !'],
  neutre: ['{Suite}, il faudra {but}.', 'Je te conseille, pour la suite, {deTu}.', 'Afin de progresser, {imp}.', '{Suite}, l’objectif sera {deTu}.'],
  exigeant: ['{S} doit maintenant {but}.', 'Il faut impérativement {but}.', '{Suite}, il faudra impérativement {but} : des efforts sont attendus.', 'Je te demande, pour la suite, {deTu}.'],
};
const OBJECTIFS_SES_PROPRES = {
  haut: ['garder cette curiosité pour l’actualité économique et sociale', 'viser encore plus de précision dans l’argumentation', 'rester sur cette voie',
    'garder cette régularité dans le travail', 'enrichir ses copies d’exemples tirés de l’actualité', 'viser encore plus haut'],
  attitude: ['participer davantage à l’oral', 's’impliquer à chaque cours', 'adopter une attitude plus active', 'prendre part aux débats', 'demander de l’aide quand une notion n’est pas comprise'],
  competences: ['s’appuyer davantage sur les documents', 'justifier chaque idée par un argument', 'illustrer ses réponses par des exemples', 'citer et lire les données avec précision',
    'refaire les exercices de calcul', 'relier les idées par des connecteurs logiques', 'prendre le temps d’analyser la consigne', 'construire un plan avant de rédiger'],
  progression: ['retrouver son niveau en se remettant au travail', 'se ressaisir rapidement'],
  regularite: ['apprendre son cours plus régulièrement'],
};
const OBJECTIFS_PLUS_SES_APPR = {
  moteur: ['apprendre les définitions chaque semaine', 'revoir le cours après chaque séance', 'faire des fiches de notions', 'maîtriser les définitions des notions'],
  methodo: ['s’entraîner sur les exercices de méthode', 'appliquer la méthode vue en classe', 'soigner la lecture des données chiffrées', 'refaire les calculs de taux de variation'],
};
const BILANS_SES_APPR = {
  periode: { 4: ['{S} signe un excellent {per}.', '{S} réalise un {per} remarquable, fruit d’un travail régulier.', '{S} réussit brillamment ce {per}.',
      '{S} termine ce {per} sur d’excellents résultats.', '{S} réalise un très beau {per}.'],
    3: ['{S} réalise un bon {per}.', '{S} signe un bon {per}.', '{S} réussit son {per}.', '{S} mène un bon {per}.', '{S} réalise un {per} sérieux et réussi.',
      '{S} signe un {per} solide.', '{S} réalise un {per} satisfaisant.', '{S} achève ce {per} sur de bons résultats.'],
    2: { b: ['{S} réalise un {per} correct, avec une marge de progrès.', '{S} réalise un {per} prometteur, qui reste à confirmer.', '{S} réalise un {per} correct, à consolider.',
        '{S} réalise un {per} encourageant.', '{S} signe un {per} correct.', '{S} mène un {per} honnête.'],
      n: ['{S} réalise un {per} moyen dans l’ensemble.', '{S} réalise un {per} juste correct.', '{S} réalise un {per} irrégulier.'],
      x: ['{S} signe un {per} trop juste.', '{S} réalise un {per} en deçà de ses capacités.', '{S} réalise un {per} insuffisamment travaillé.'] },
    1: { b: ['{S} réalise un {per} difficile, mais rien n’est perdu.', '{S} vit un {per} délicat, mais tout reste possible.'],
      n: ['{S} réalise un {per} insuffisant.', '{S} réalise un {per} fragile.'], x: ['{S} réalise un {per} très insuffisant.', '{S} signe un {per} préoccupant.'] } },
  annee: { 4: ['{S} réalise une excellente année.', '{S} signe une année remarquable.', '{S} réussit brillamment son année.'],
    3: ['{S} réalise une bonne année.', '{S} mène une année réussie.', '{S} signe une année solide.'],
    2: { b: ['{S} réalise une année correcte, avec une marge de progrès.', '{S} réalise une année prometteuse, qui reste à confirmer.'],
      n: ['{S} réalise une année moyenne dans l’ensemble.', '{S} réalise une année irrégulière.'], x: ['{S} signe une année trop juste.', '{S} réalise une année en deçà de ses capacités.'] },
    1: { b: ['{S} vit une année difficile, mais rien n’est perdu.'], n: ['{S} réalise une année insuffisante.'], x: ['{S} réalise une année très insuffisante.', '{S} signe une année préoccupante.'] } },
};
// Attitude d'après la moyenne quand aucun critère d'engagement n'est relevé (moins de 9 → 1, de 9 à 13 → 2, de 13 à 16 → 3,
// 16 et plus → 4) : niveau proposé, modifiable d'un toucher. Seuils choisis d'après les appréciations de l'enseignant.
const ATTITUDE_NOTES_SCIENCES = [9, 13, 16];

const DISCIPLINES = {
  eps: {
    id: 'eps', nom: 'EPS', nomComplet: 'Éducation physique et sportive', carnet: 'Carnet EPS',
    mots: {
      activite: 'APSA', // étiquette du champ « activité » (évaluations, leçons, séquences)
      activitePlaceholder: 'Choisis ou tape une activité',
      activiteExemple: 'ex. Escalade',
      sequenceExemple: 'Handball, demi-fond…',
      champ: 'Champ d’apprentissage',
      choisirChamp: 'Choisis le champ d’apprentissage',
      lecons: 'Leçons', // nom de l'onglet des séances
      lecon: 'leçon',
      seance: 'séance',
      aideLecons: 'Crée une séance : les données à relever s’adaptent à l’APSA (temps en CA1, voies et sécurité en escalade, exécution en gym…).',
      modeleActivite: '+ Depuis le modèle de l’APSA',
      dansCetteActivite: 'dans cette APSA',
      cetteActivite: 'cette APSA',
      deuxActivites: 'Deux APSA en parallèle ? Ne coche que les cours de celle-ci.',
      titreEvalExemple: 'ex. Demi-fond — 3 × 500 m',
      competenceLibreExemple: 'compétence du projet d’EPS',
      titreSeanceExemple: 'ex. Escalade — voies en tête',
      presenceLecons: 'présence aux leçons',
      // Oubli (code TEN, onglet Appel et séances) : la tenue en EPS, le matériel en SVT.
      deTenue: 'de tenue',
      oubliCourt: 'Oubli tenue',
      iconeTenue: '👕',
      tenueReglage: 'oublient souvent leur tenue',
      tenuePhrase: 'venir en tenue à chaque leçon',
      exercice: 'Exercice', // liste des séances par nom (onglet Leçons)
      aideExercice: 'Choisis un exercice pour voir la meilleure performance et l’évolution de chaque élève.',
      aideSaisieTemps: 'Temps : 3:45 ou 12,5 · ',
      tempsManque: 'ce temps de pratique manqué', // (fiche bilan : élève souvent blessé ou malade)
      remarquesAide: 'santé, inaptitude…', // (colonne Remarques de la liste des élèves)
      evalSequenceExemple: 'ex. Tournoi final, leçon 8', // (agenda : séquence, événement)
      evenementExemple: 'Cross du collège, sortie escalade…',
      activiteBareme: 'APSA', // (onglet Barèmes : ce que décrit un barème)
      rechercheBareme: 'Rechercher une APSA…',
      // (aide « Hugo »)
      laDiscipline: 'l’EPS', deDiscipline: 'd’EPS', enDiscipline: 'en EPS',
      outilsVisite: 'Chronos, équipes, tournois… pour le cours.',
      outilsVersLecon: 'tours, essais, équipes, tirage, tournoi, chrono de natation…',
      exempleSerie: '3 × 500 m', // (même nom pour les séances qui se suivent)
      exempleTitreEval: 'Demi-fond',
      paillasse: 'Paillasse', tpBinomes: 'TP', // (outil Binômes, labo.js : un groupe, les séances retenues)
    },
    champsSequence: true, // les séquences de l'agenda ont un champ d'apprentissage (CA1 à CA5)
    activites: [
      'Demi-fond', 'Course de vitesse', 'Course de haies', 'Relais', 'Saut en longueur', 'Saut en hauteur', 'Triple saut',
      'Lancer de poids', 'Lancer de javelot', 'Lancer de disque', 'Multibonds', 'Natation', 'Natation en durée', 'Savoir-nager', 'Sauvetage',
      'Course d’orientation', 'Escalade', 'VTT',
      'Badminton', 'Tennis de table', 'Tennis', 'Volley-ball', 'Basket-ball', 'Handball', 'Football', 'Rugby', 'Ultimate',
      'Futsal', 'Lutte', 'Judo', 'Boxe française', 'Gymnastique', 'Acrosport', 'Arts du cirque', 'Danse',
      'Musculation', 'Step', 'Course en durée', 'Cross-training', 'Yoga', 'Relaxation',
    ],
    // Référentiels officiels proposés (identifiants de referentiel.js) ; les référentiels personnels le sont toujours.
    referentiels: ['cycle3', 'cycle4', 'lycee'],
    referentielParNiveau: { '6e': 'cycle3', '5e': 'cycle4', '4e': 'cycle4', '3e': 'cycle4', '2nde': 'lycee', '1re': 'lycee', 'Tle': 'lycee' },
    referentielDefaut: 'cycle4',
    familleOutilsMasquees: ['sciences'], // familles d'outils cachées dans cette discipline (ici : les outils de sciences, comme l'ECE)
    codes: ['ABS', 'DISP', 'NE', 'BLE', 'MAL', 'AUT'], // codes de saisie proposés (barre rapide, réglages)
  },

  svt: {
    id: 'svt', nom: 'SVT', nomComplet: 'Sciences de la vie et de la Terre', carnet: 'Carnet SVT',
    mots: {
      activite: 'Thème',
      activitePlaceholder: 'Choisis ou tape un thème',
      activiteExemple: 'ex. Génétique',
      sequenceExemple: 'Génétique, géologie…',
      champ: 'Compétence',
      lecons: 'Séances',
      lecon: 'séance',
      seance: 'séance',
      aideLecons: 'Crée une séance (TP, activité, sortie de terrain…) : pour chaque élève, relève la démarche, la manipulation, la communication, la sécurité, le travail rendu…',
      modeleActivite: '+ Depuis le modèle de séance',
      dansCetteActivite: 'dans ce thème',
      cetteActivite: 'ce thème',
      deuxActivites: 'Deux thèmes en parallèle ? Ne coche que les cours de celui-ci.',
      titreEvalExemple: 'ex. TP — Observation de cellules au microscope',
      competenceLibreExemple: 'compétence du projet de l’équipe de SVT',
      titreSeanceExemple: 'ex. TP — observation de cellules au microscope',
      presenceLecons: 'présence aux séances',
      deTenue: 'de matériel',
      oubliCourt: 'Oubli matériel',
      iconeTenue: '🎒',
      tenueReglage: 'oublient souvent leur matériel (blouse, cahier…)',
      tenuePhrase: 'venir avec son matériel (blouse, cahier…)',
      exercice: 'Séance',
      aideExercice: 'Choisis une séance pour voir l’évolution de chaque élève d’une séance à l’autre.',
      aideSaisieTemps: '',
      tempsManque: 'ces cours manqués',
      remarquesAide: 'santé, aménagements…',
      evalSequenceExemple: 'ex. ECE blanche, séance 6',
      evenementExemple: 'Sortie géologie, visite de laboratoire…',
      activiteBareme: 'Type d’épreuve',
      rechercheBareme: 'Rechercher un type d’épreuve…',
      laDiscipline: 'la SVT', deDiscipline: 'de SVT', enDiscipline: 'en SVT',
      outilsVisite: 'ECE, binômes, fiches TP… pour le cours.',
      outilsVersLecon: 'ECE, schéma, gestes techniques, binômes…',
      exempleSerie: 'TP microscope',
      exempleTitreEval: 'TP microscope',
      donneesSeance: 'démarche, manipulation, communication, sécurité, travail rendu…', // (aide : données proposées pour une séance)
      aideNoterSeance: 'la démarche, la manipulation, la communication, la sécurité, le travail rendu',
      aideEvenements: 'sortie de terrain, labo, projet…',
      themeEnPhrase: 'sur le corps humain et la santé', // (aide : le thème cité dans une appréciation)
    },
    // Exemples des champs des outils de sciences, communs à plusieurs disciplines (exempleOutil).
    exemples: {
      grandeur: 'ex. Volume de dioxygène produit', unite: 'ex. mL',
      condition: 'ex. Température — chaque groupe teste une valeur', uniteCondition: 'ex. °C',
      titreTp: 'ex. Dissection de la souris — appareil digestif',
      materiel: 'ex. Lame de verre', technicien: 'ex. Solutions à préparer la veille, microscopes réglés au × 10',
    },
    bilans: true, // onglet Notes : 🎯 Compétences, 🧭 Socle (collège), 📄 Travail rendu (bilansvt.js)
    // Types d'événements de l'agenda proposés (tant que l'enseignant n'a pas réglé les siens).
    typesEvenements: [
      { id: 'sortie', nom: 'Sortie de terrain', couleur: '#0f6670' },
      { id: 'labo', nom: 'Labo (préparation, commande)', couleur: '#a3306e' },
      { id: 'projet', nom: 'Projet / concours', couleur: '#1f5f9e' },
      { id: 'reunion', nom: 'Réunion', couleur: '#5b3fa0' },
      { id: 'autre', nom: 'Autre', couleur: '#3d4a52' },
    ],
    // Thèmes des programmes (suggestions : on peut taper n'importe quel titre).
    activites: [
      // Seconde
      'L’organisation fonctionnelle du vivant', 'Biodiversité, résultat et étape de l’évolution', 'Géosciences et dynamique des paysages',
      'Agrosystèmes et développement durable', 'Procréation et sexualité humaine', 'Microorganismes et santé',
      // Première (spécialité)
      'Transmission, variation et expression du patrimoine génétique', 'La dynamique interne de la Terre',
      'Écosystèmes et services environnementaux', 'Variation génétique et santé', 'Le fonctionnement du système immunitaire humain',
      // Terminale (spécialité)
      'Génétique et évolution', 'À la recherche du passé géologique de notre planète', 'De la plante sauvage à la plante domestiquée',
      'Les climats de la Terre', 'Comportements, mouvement et système nerveux', 'Produire le mouvement : contraction musculaire et apport d’énergie',
      'Comportements et stress',
      // Enseignement scientifique (1re, Tle)
      'Une longue histoire de la matière', 'Le Soleil, notre source d’énergie', 'La Terre, un astre singulier',
      'Science, climat et société', 'Le futur des énergies', 'Une histoire du vivant', 'Projet expérimental et numérique',
      // Collège (cycle 4)
      'La planète Terre, l’environnement et l’action humaine', 'Le vivant et son évolution', 'Le corps humain et la santé',
      // 6e : Sciences et technologie (cycle 3, BO n° 25 du 22 juin 2023)
      'Matière, mouvement, énergie et information', 'Le vivant, sa diversité et les fonctions qui le caractérisent',
      'Les objets techniques au cœur de la société', 'La Terre, une planète peuplée par des êtres vivants',
      // Types de séance
      'Travaux pratiques', 'Sortie de terrain', 'Évaluation des compétences expérimentales (ECE)',
    ],
    // (L'enseignement scientifique de 1re / Tle est souvent assuré par les professeurs de SVT : proposé aussi.)
    referentiels: ['svtSeconde', 'svtLycee', 'ensSci', 'svtCycle4', 'sciTechCycle3'],
    referentielParNiveau: { '6e': 'sciTechCycle3', '5e': 'svtCycle4', '4e': 'svtCycle4', '3e': 'svtCycle4', '2nde': 'svtSeconde', '1re': 'svtLycee', 'Tle': 'svtLycee' },
    referentielDefaut: 'svtSeconde',
    familleOutilsMasquees: ['apsa'], // combiné, natation, boxe : propres à l'EPS
    // (Tableau blanc = terrains de sport, Vidéo-delay = geste sportif : propres à l'EPS.)
    outilsMasques: ['tours', 'intervalles', 'marque', 'tournoi', 'essais', 'vma', 'tableau', 'video'], // restent : chrono, ateliers, équipes, tirage, + outils SVT
    champsSequence: false, // pas de champ d'apprentissage dans les séquences de l'agenda
    codes: ['ABS', 'NR', 'NE', 'MAL', 'AUT'], // « Non rendu » ; pas de blessé ni de dispensé (réactivables dans ⚙ Réglages › Notes)
    // Modèle de séance : les critères relevés pour chaque élève (modifiables séance par séance).
    modeleSeance: () => [
      { nom: 'Démarche scientifique', type: 'echelle' },
      { nom: 'Manipulation / protocole', type: 'echelle' },
      { nom: 'Communication (schéma, compte rendu)', type: 'echelle' },
      { nom: 'Sécurité au laboratoire', type: 'echelle' },
      { nom: 'Travail rendu', type: 'choix', options: ['Rendu', 'En retard', 'Non rendu'] },
      { nom: 'Observation', type: 'texte' },
    ],
    // Appréciations : la rubrique « motricité » devient « connaissances et résultats », « méthodologie » parle de démarche.
    appreciations: {
      noms: { moteur: { nom: 'Connaissances', aide: 'résultats, notes' }, methodo: { nom: 'Démarche', aide: 'démarche scientifique, TP, sécurité' } },
      phrases: {
        // (Niveaux 1 et 2 : ceux de l'EPS, qui parlent déjà de « cours ».)
        attitude: {
          4: { p: ['{S} s’investit pleinement dans le travail demandé.', '{S} fait preuve d’un engagement exemplaire en classe.', '{S} montre un investissement remarquable et constant.', 'L’investissement en classe est exemplaire.'],
            t: ['Investissement exemplaire.', 'Engagement remarquable.'] },
          3: { p: ['{S} s’investit avec sérieux en classe.', '{S} montre un engagement régulier.', '{S} participe activement en classe.', 'Le travail en classe est sérieux et régulier.'],
            t: ['Investissement sérieux.', 'Travail sérieux en classe.'] },
        },
        moteur: {
          4: { p: ['{S} maîtrise très bien les connaissances{apsa}.', '{S} obtient de très bons résultats{apsa}.', '{S} obtient des résultats remarquables{apsa}.', 'Les connaissances sont solidement maîtrisées{apsa}.'],
            t: ['Connaissances très bien maîtrisées{apsa}.', 'Très bons résultats{apsa}.', 'Résultats remarquables{apsa}.', 'Excellent niveau{apsa}.'] },
          3: { p: ['{S} obtient de bons résultats{apsa}.', '{S} maîtrise bien les connaissances{apsa}.'], t: ['Bons résultats{apsa}.', 'Connaissances bien maîtrisées{apsa}.'] },
          2: { p: { b: ['{S} obtient des résultats encore justes{apsa}, qui peuvent progresser.', 'Les connaissances{apsa} sont encore fragiles, mais peuvent progresser.'],
            n: ['{S} obtient des résultats moyens{apsa}.', 'Les connaissances restent fragiles{apsa}.'],
            x: ['Les résultats{apsa} sont insuffisants au regard des possibilités de {P}.', '{S} doit viser des résultats plus solides{apsa}.', 'Les connaissances{apsa} sont trop fragiles.'] },
          t: { b: ['Connaissances à consolider{apsa}.'], n: ['Résultats moyens{apsa}.', 'Connaissances fragiles{apsa}.'], x: ['Résultats insuffisants{apsa}.', 'Connaissances trop fragiles{apsa}.'] } },
          1: { p: { b: ['{S} rencontre des difficultés{apsa}, mais peut progresser avec un travail régulier.'], n: ['{S} rencontre des difficultés{apsa}.', 'Les connaissances sont lacunaires{apsa}.'],
            x: ['Les résultats{apsa} sont très insuffisants.', '{S} est en grande difficulté{apsa}.', 'Les connaissances{apsa} sont nettement insuffisantes.'] },
          t: { b: ['Connaissances fragiles{apsa}.'], n: ['Difficultés{apsa}.', 'Connaissances lacunaires{apsa}.'], x: ['Résultats très insuffisants{apsa}.', 'Grandes difficultés{apsa}.'] } },
        },
        methodo: {
          4: { p: ['{S} fait preuve d’une excellente démarche scientifique.', '{S} travaille avec beaucoup de rigueur lors des activités pratiques.'], t: ['Excellente démarche scientifique.', 'Travaux pratiques très rigoureux.'] },
          3: { p: ['{S} mène correctement les démarches et les manipulations.', '{S} travaille avec méthode.'], t: ['Bonne démarche scientifique.', 'Travail méthodique.'] },
          2: { p: { b: ['{S} doit encore gagner en rigueur dans les démarches et les manipulations.'], n: ['La démarche scientifique et la rigueur des manipulations restent à améliorer.'],
            x: ['{S} manque de rigueur dans les démarches et les manipulations.', 'La rigueur fait défaut dans les démarches et les manipulations.'] },
          t: { b: ['Rigueur à développer en activité pratique.'], n: ['Démarche à améliorer.'], x: ['Manque de rigueur.'] } },
          1: { p: { b: ['{S} a besoin d’aide pour construire une démarche et mener une manipulation.'], n: ['{S} peine à construire une démarche scientifique.'],
            x: ['La démarche scientifique n’est pas maîtrisée.', '{S} ne parvient pas à mener une démarche scientifique.'] },
          t: { b: ['Démarche à construire.'], n: ['Démarche peu maîtrisée.'], x: ['Démarche non maîtrisée.'] } },
        },
      },
      // Phrases ajoutées (voir PLUS_SVT_APPR) : plus de tournures pour « 🎲 Autre formulation ».
      phrasesEnPlus: {
        ...PLUS_SVT_APPR,
        moteur: {
          ...PLUS_RESULTATS_SVT_APPR,
          4: { p: ['Les résultats sont d’un très bon niveau{apsa}.', '{S} maîtrise très bien les connaissances{apsa} et sait les mobiliser.', '{S} obtient d’excellents résultats{apsa}.',
            'Le niveau atteint{apsa} est excellent.', 'Le cours est parfaitement assimilé{apsa}.', 'Les connaissances{apsa} sont solides et restituées avec précision.'],
          t: ['Résultats d’un très bon niveau{apsa}.', 'Connaissances solides{apsa}.', 'Cours parfaitement assimilé{apsa}.'] },
          3: { p: ['Les résultats sont satisfaisants{apsa}.', 'Les connaissances sont bien maîtrisées{apsa}.', '{S} obtient des résultats satisfaisants{apsa}.',
            'Les bases{apsa} sont solides.', '{S} réalise un ensemble satisfaisant{apsa}.', 'Le cours est bien assimilé{apsa}.', 'Les connaissances{apsa} sont bien restituées.',
            'Les acquis{apsa} sont solides.', '{S} obtient de bonnes notes{apsa}.', 'Les évaluations{apsa} sont réussies.'],
          t: ['Résultats satisfaisants{apsa}.', 'Bases solides{apsa}.', 'Cours bien assimilé{apsa}.'] },
        },
        methodo: {
          4: { p: ['La démarche scientifique est menée avec rigueur et autonomie.', '{S} raisonne avec rigueur et argumente avec précision.'], t: ['Raisonnement rigoureux.'] },
          3: { p: ['La démarche scientifique est bien menée.', '{S} mène les activités pratiques avec soin.'], t: ['Activités pratiques soignées.'] },
          2: { p: { b: ['Plus de rigueur dans les démarches permettrait de progresser.'], n: ['La démarche manque encore de rigueur.'], x: ['Les raisonnements manquent de rigueur et de précision.'] },
            t: { b: ['Démarche à préciser.'], n: ['Démarche peu rigoureuse.'], x: ['Raisonnements imprécis.'] } },
          1: { p: { b: ['La démarche scientifique reste à construire, avec de l’aide.'], n: ['La démarche scientifique est peu maîtrisée.'], x: ['Les démarches et les raisonnements ne sont pas maîtrisés.'] },
            t: { b: ['Démarche à construire avec aide.'], n: ['Démarche fragile.'], x: ['Raisonnements non maîtrisés.'] } },
        },
      },
      objectifs: {
        securite: ['appliquer rigoureusement les règles de sécurité au laboratoire', 'travailler en sécurité lors des manipulations'],
        moteur: ['approfondir et apprendre régulièrement ses leçons', 'consolider les connaissances', 'revoir ses leçons après chaque séance',
          'consolider ses connaissances par un travail régulier', 'approfondir ses connaissances', 'apprendre ses leçons avec plus de régularité'],
        methodo: ['gagner en rigueur dans les démarches et les manipulations', 'mieux justifier ses raisonnements', 'soigner la rédaction et les schémas', 'mieux argumenter ses réponses'],
      },
      objectifsEnPlus: OBJECTIFS_PLUS_SVT_APPR,
      modelesObjectif: OBJECTIF_SVT_APPR,
      sel: 'svt', // (tirage propre à la discipline, voir redigerAppr)
      bilansEnPlus: BILANS_PLUS_SVT_APPR,
      attitudeSelonNotes: ATTITUDE_NOTES_SCIENCES, // (attitude proposée d'après la moyenne, voir analyserAppr)
      progressionApresP1: true, // (1re période : progression non mentionnée d'office, à toucher pour en parler)
      // Fiche bilan (onglet Notes) : points d'appui et axes de progression, [intitulé, phrase].
      fiche: {
        niveauFort: ['Bonnes connaissances', 'maîtrise bien les connaissances'],
        niveauFaible: ['Connaissances fragiles', 'consolider ses connaissances par un travail régulier'],
        methodo: ['Démarche scientifique', 'gagner en rigueur dans les démarches et les manipulations'],
        assiduite: ['Assiduité', 'est assidu{e} et travaille avec régularité'],
      },
    },
  },

  pc: {
    id: 'pc', nom: 'PC', nomComplet: 'Physique-chimie', carnet: 'Carnet PC',
    mots: {
      activite: 'Thème',
      activitePlaceholder: 'Choisis ou tape un thème',
      activiteExemple: 'ex. Ondes et signaux',
      sequenceExemple: 'Électricité, transformations chimiques…',
      champ: 'Compétence',
      lecons: 'Séances',
      lecon: 'séance',
      seance: 'séance',
      aideLecons: 'Crée une séance (TP, activité expérimentale, résolution de problème…) : pour chaque élève, relève les compétences de la démarche scientifique, le travail rendu, une observation…',
      modeleActivite: '+ Depuis le modèle de séance',
      dansCetteActivite: 'dans ce thème',
      cetteActivite: 'ce thème',
      deuxActivites: 'Deux thèmes en parallèle ? Ne coche que les cours de celui-ci.',
      titreEvalExemple: 'ex. TP — Dosage par étalonnage',
      competenceLibreExemple: 'compétence du projet de l’équipe de physique-chimie',
      titreSeanceExemple: 'ex. TP — dosage par étalonnage',
      presenceLecons: 'présence aux séances',
      deTenue: 'de matériel',
      oubliCourt: 'Oubli matériel',
      iconeTenue: '🎒',
      tenueReglage: 'oublient souvent leur matériel (blouse, calculatrice…)',
      tenuePhrase: 'venir avec son matériel (blouse, calculatrice…)',
      exercice: 'Séance',
      aideExercice: 'Choisis une séance pour voir l’évolution de chaque élève d’une séance à l’autre.',
      aideSaisieTemps: '',
      tempsManque: 'ces cours manqués',
      remarquesAide: 'santé, aménagements…',
      evalSequenceExemple: 'ex. ECE blanche, séance 6',
      evenementExemple: 'Sortie au planétarium, visite de laboratoire…',
      activiteBareme: 'Type d’épreuve',
      rechercheBareme: 'Rechercher un type d’épreuve…',
      laDiscipline: 'la physique-chimie', deDiscipline: 'de physique-chimie', enDiscipline: 'en physique-chimie',
      outilsVisite: 'ECE, mise en commun, binômes, fiches TP… pour le cours.',
      outilsVersLecon: 'ECE, gestes techniques, binômes, équipes…',
      exempleSerie: 'TP titrage',
      exempleTitreEval: 'TP titrage',
      donneesSeance: 'les compétences de la démarche scientifique, le travail rendu…',
      aideNoterSeance: 'les compétences de la démarche scientifique (s’approprier, analyser, réaliser, valider, communiquer), le travail rendu',
      aideEvenements: 'sortie, visite, labo, projet…',
      themeEnPhrase: 'en ondes et signaux',
    },
    exemples: {
      grandeur: 'ex. Intensité du courant', unite: 'ex. mA',
      condition: 'ex. Tension — chaque groupe teste une valeur', uniteCondition: 'ex. V',
      titreTp: 'ex. Titrage acido-basique',
      materiel: 'ex. Bécher 100 mL', technicien: 'ex. Solutions à préparer la veille, multimètres vérifiés',
      geste: 'ex. Utiliser un spectrophotomètre',
    },
    // Mise en commun (labo.js) : incertitude-type, écart normalisé à une référence, droite de modélisation.
    incertitudes: true,
    // Outils de labo : gestes techniques et dangers propres à la physique-chimie.
    labo: {
      gestesInfo: 'Verrerie jaugée, burette, multimètre… : qui réussit, qui aider',
      gestes: ['Prélever à la pipette jaugée', 'Préparer une solution (fiole jaugée)', 'Réaliser un titrage à la burette', 'Peser avec une balance',
        'Mesurer une tension, une intensité (multimètre)', 'Réaliser un circuit électrique', 'Acquisition : capteur, oscilloscope, ExAO', 'Former une image avec une lentille'],
      dangersMasques: ['coupant', 'biologique'], // (scalpel, matériel biologique : propres à la SVT)
      dangersTextes: {
        verre: 'Verrerie : signaler tout bris au professeur, ne rien ramasser à la main',
        electrique: 'Circuits électriques : monter hors tension, faire vérifier avant de brancher ; mains sèches, pas d’eau à côté',
      },
      dangersEnPlus: [
        ['laser', '🔦', 'Laser : ne jamais regarder le faisceau ni son reflet, rester hors de son trajet'],
        ['hotte', '💨', 'Vapeurs, gaz : manipuler sous la hotte, flacons rebouchés aussitôt'],
      ],
    },
    bilans: true, // onglet Notes : 🎯 Compétences, 🧭 Socle (collège), 📄 Travail rendu (bilansvt.js)
    typesEvenements: [
      { id: 'sortie', nom: 'Sortie, visite', couleur: '#0f6670' },
      { id: 'labo', nom: 'Labo (préparation, commande)', couleur: '#a3306e' },
      { id: 'projet', nom: 'Projet / concours', couleur: '#1f5f9e' },
      { id: 'reunion', nom: 'Réunion', couleur: '#5b3fa0' },
      { id: 'autre', nom: 'Autre', couleur: '#3d4a52' },
    ],
    // Thèmes des programmes (suggestions : on peut taper n'importe quel titre).
    activites: [
      // Seconde, première et terminale (spécialité) : BO spécial n°1 du 22/01/2019, BO spécial n°8 du 25/07/2019
      'Constitution et transformations de la matière', 'Mouvement et interactions', 'L’énergie : conversions et transferts', 'Ondes et signaux',
      // Enseignement scientifique (1re, Tle)
      'Une longue histoire de la matière', 'Le Soleil, notre source d’énergie', 'La Terre, un astre singulier',
      'Science, climat et société', 'Le futur des énergies', 'Projet expérimental et numérique',
      // Collège (cycle 4, BO n°31 du 30/07/2020)
      'Organisation et transformations de la matière', 'L’énergie, ses transferts et ses conversions', 'Des signaux pour observer et communiquer',
      // 6e : Sciences et technologie (cycle 3)
      'Matière, mouvement, énergie et information', 'Les objets techniques au cœur de la société',
      // Types de séance
      'Travaux pratiques', 'Activité expérimentale', 'Résolution de problème', 'Évaluation des compétences expérimentales (ECE)',
    ],
    referentiels: ['pcLycee', 'ensSci', 'pcCycle4', 'sciTechCycle3'],
    referentielParNiveau: { '6e': 'sciTechCycle3', '5e': 'pcCycle4', '4e': 'pcCycle4', '3e': 'pcCycle4', '2nde': 'pcLycee', '1re': 'pcLycee', 'Tle': 'pcLycee' },
    referentielDefaut: 'pcLycee',
    familleOutilsMasquees: ['apsa'],
    outilsMasques: ['tours', 'intervalles', 'marque', 'tournoi', 'essais', 'vma', 'tableau', 'video'],
    champsSequence: false,
    codes: ['ABS', 'NR', 'NE', 'MAL', 'AUT'],
    // Modèle de séance : au lycée, les cinq compétences de la démarche scientifique ; au collège, celles du cycle 4.
    modeleSeance: niveau => [
      ...(['6e', '5e', '4e', '3e'].includes(niveau) ? [
        { nom: 'Pratiquer des démarches scientifiques', type: 'echelle' },
        { nom: 'Concevoir, réaliser (dispositif, mesure)', type: 'echelle' },
        { nom: 'Pratiquer des langages (compte rendu, schéma)', type: 'echelle' },
        { nom: 'Sécurité au laboratoire', type: 'echelle' },
      ] : [
        { nom: 'S’approprier', type: 'echelle' },
        { nom: 'Analyser / Raisonner', type: 'echelle' },
        { nom: 'Réaliser (manipulation, sécurité)', type: 'echelle' },
        { nom: 'Valider (résultats, incertitudes)', type: 'echelle' },
        { nom: 'Communiquer', type: 'echelle' },
      ]),
      { nom: 'Travail rendu', type: 'choix', options: ['Rendu', 'En retard', 'Non rendu'] },
      { nom: 'Observation', type: 'texte' },
    ],
    // Appréciations : « motricité » → connaissances et résultats ; « méthodologie » → démarche expérimentale.
    appreciations: {
      noms: { moteur: { nom: 'Connaissances', aide: 'résultats, notes' }, methodo: { nom: 'Démarche', aide: 'démarche expérimentale, mesures, calculs, sécurité' } },
      phrases: {
        // (Compétences, comportement, progression : tournures propres à la PC, pour ne pas reprendre celles du collègue de SVT
        // de la même classe, qui garde les phrases communes.)
        ...PHRASES_PC_PROPRES,
        attitude: {
          // (Pas les mêmes qu'en SVT : deux collègues d'une même classe n'écrivent pas la même phrase.)
          4: { p: ['{S} s’investit pleinement, en cours comme en TP.', '{S} fait preuve d’un engagement exemplaire.', '{S} montre un investissement constant et très efficace.', 'L’engagement en classe est exemplaire.'],
            t: ['Engagement exemplaire.', 'Investissement très efficace.'] },
          3: { p: ['{S} s’investit avec sérieux, en cours comme en TP.', '{S} montre un engagement sérieux.', '{S} participe volontiers en classe.', 'Le travail en classe est sérieux et appliqué.'],
            t: ['Engagement sérieux.', 'Travail appliqué en classe.'] },
          2: { p: { b: ['{S} doit s’impliquer plus régulièrement en classe.', '{S} s’implique, mais de façon encore inégale.'],
            n: ['{S} s’implique de façon inégale.', 'L’implication en classe reste inégale.'],
            x: ['{S} doit s’impliquer bien davantage en classe.', 'L’implication en classe fait trop souvent défaut.'] },
          t: { b: ['Implication à rendre plus régulière.'], n: ['Implication inégale.'], x: ['Implication insuffisante.'] } },
          1: { p: { b: ['{S} doit s’impliquer davantage à chaque séance.', '{S} a du mal à se mettre au travail : il faut persévérer.'],
            n: ['{S} s’implique trop peu en classe.'],
            x: ['L’implication en classe est très insuffisante.', '{S} ne s’implique pas suffisamment en classe.'] },
          t: { b: ['Implication à retrouver.'], n: ['Implication trop faible.'], x: ['Implication très insuffisante.'] } },
        },
        moteur: {
          4: { p: ['{S} maîtrise très bien les notions{apsa}.', '{S} obtient de très bons résultats{apsa}.', '{S} obtient des résultats remarquables{apsa}.', 'Les connaissances sont solidement maîtrisées{apsa}.'],
            t: ['Notions très bien maîtrisées{apsa}.', 'Très bons résultats{apsa}.', 'Résultats remarquables{apsa}.', 'Excellent niveau{apsa}.'] },
          3: { p: ['{S} obtient de bons résultats{apsa}.', '{S} maîtrise bien les notions{apsa}.'], t: ['Bons résultats{apsa}.', 'Notions bien maîtrisées{apsa}.'] },
          2: { p: { b: ['{S} obtient des résultats encore justes{apsa}, qui peuvent progresser.', 'Les notions{apsa} sont encore fragiles, mais peuvent progresser.'],
            n: ['{S} obtient des résultats moyens{apsa}.', 'Les notions restent fragiles{apsa}.'],
            x: ['Les résultats{apsa} sont insuffisants au regard des possibilités de {P}.', '{S} doit viser des résultats plus solides{apsa}.', 'La maîtrise des notions{apsa} est encore insuffisante.'] },
          t: { b: ['Notions à consolider{apsa}.'], n: ['Résultats moyens{apsa}.', 'Notions fragiles{apsa}.'], x: ['Résultats insuffisants{apsa}.', 'Notions trop fragiles{apsa}.'] } },
          1: { p: { b: ['{S} rencontre des difficultés{apsa}, mais peut progresser avec un travail régulier.'], n: ['{S} rencontre des difficultés{apsa}.', 'Les notions sont mal maîtrisées{apsa}.'],
            x: ['Les résultats{apsa} sont très insuffisants.', '{S} est en grande difficulté{apsa}.', 'La maîtrise des notions{apsa} est nettement insuffisante.'] },
          t: { b: ['Notions fragiles{apsa}.'], n: ['Difficultés{apsa}.', 'Notions mal maîtrisées{apsa}.'], x: ['Résultats très insuffisants{apsa}.', 'Grandes difficultés{apsa}.'] } },
        },
        methodo: {
          4: { p: ['{S} mène les démarches expérimentales avec beaucoup de rigueur.', '{S} travaille avec une grande rigueur, en TP comme dans les calculs.'], t: ['Excellente démarche expérimentale.', 'Grande rigueur en TP et dans les calculs.'] },
          3: { p: ['{S} mène correctement les démarches et les mesures.', '{S} organise son travail avec méthode, en TP comme en exercice.'], t: ['Bonne démarche expérimentale.', 'Travail organisé.'] },
          2: { p: { b: ['{S} doit encore gagner en rigueur dans les mesures et les calculs.'], n: ['La démarche expérimentale et la rigueur des calculs restent à améliorer.'],
            x: ['{S} manque de rigueur dans les manipulations et les calculs.', 'La rigueur fait défaut dans les manipulations et les calculs.'] },
          t: { b: ['Rigueur à développer en TP et dans les calculs.'], n: ['Démarche expérimentale à améliorer.'], x: ['Rigueur insuffisante.'] } },
          1: { p: { b: ['{S} a besoin d’aide pour construire une démarche et mener une mesure.'], n: ['{S} peine à construire une démarche expérimentale.'],
            x: ['La démarche expérimentale n’est pas maîtrisée.', '{S} ne parvient pas à mener une démarche expérimentale.'] },
          t: { b: ['Démarche expérimentale à construire.'], n: ['Démarche expérimentale peu maîtrisée.'], x: ['Démarche expérimentale non maîtrisée.'] } },
        },
      },
      phrasesEnPlus: {
        ...PLUS_PC_APPR,
        moteur: {
          ...PLUS_RESULTATS_PC_APPR,
          4: { p: ['{S} excelle{apsa}.', '{S} maîtrise les notions{apsa} et sait les utiliser en exercice.', 'Les notions{apsa} sont parfaitement maîtrisées.',
            'Le niveau{apsa} est excellent, en exercice comme en TP.', '{S} réussit avec aisance les exercices{apsa}.'],
          t: ['Notions parfaitement maîtrisées{apsa}.', 'Exercices réussis avec aisance{apsa}.', 'Niveau excellent{apsa}.'] },
          3: { p: ['Les résultats{apsa} sont d’un bon niveau dans l’ensemble.', 'Les notions{apsa} sont bien comprises.', '{S} réussit bien les exercices{apsa}.',
            'L’ensemble{apsa} est satisfaisant.', 'Les notions{apsa} sont acquises et bien appliquées.', '{S} obtient de bons résultats aux évaluations{apsa}.',
            'Le niveau{apsa} est satisfaisant.', 'Les acquis{apsa} sont réels.'],
          t: ['Bon niveau d’ensemble{apsa}.', 'Notions bien comprises{apsa}.', 'Exercices réussis{apsa}.'] },
        },
        methodo: {
          4: { p: ['La démarche expérimentale est menée avec rigueur et autonomie.', '{S} raisonne avec rigueur et présente des calculs soignés.'], t: ['Calculs rigoureux.'] },
          3: { p: ['La démarche expérimentale est bien menée.', '{S} mène les mesures et les calculs avec soin.'], t: ['Mesures et calculs soignés.'] },
          2: { p: { b: ['Plus de rigueur dans les calculs permettrait de progresser.'], n: ['Les mesures et les calculs manquent encore de rigueur.'], x: ['Les raisonnements et les calculs manquent de rigueur.'] },
            t: { b: ['Calculs à soigner.'], n: ['Calculs peu rigoureux.'], x: ['Raisonnements imprécis.'] } },
          1: { p: { b: ['La démarche expérimentale reste à construire, avec de l’aide.'], n: ['La démarche expérimentale est peu maîtrisée.'], x: ['Les démarches et les calculs ne sont pas maîtrisés.'] },
            t: { b: ['Mesures à accompagner.'], n: ['Démarche expérimentale fragile.'], x: ['Calculs non maîtrisés.'] } },
        },
      },
      objectifs: {
        ...OBJECTIFS_PC_PROPRES, // (remplacent les objectifs communs de ces rubriques)
        securite: ['appliquer scrupuleusement les consignes de sécurité en TP', 'manipuler en suivant les règles de sécurité'],
        moteur: ['apprendre régulièrement ses leçons et refaire les exercices', 'consolider les connaissances', 'revoir ses leçons après chaque séance',
          'refaire les exercices pour mieux retenir les notions', 'approfondir ses connaissances', 's’entraîner régulièrement sur les exercices'],
        methodo: ['gagner en rigueur dans les mesures et les calculs', 'mieux justifier ses raisonnements', 'soigner la rédaction et les unités', 'mieux argumenter ses réponses'],
      },
      objectifsEnPlus: OBJECTIFS_PLUS_PC_APPR,
      modelesObjectif: OBJECTIF_PC_APPR,
      bilansSeuls: true, // (bilans d'ouverture : ceux de la PC seulement, pas ceux de la banque commune que garde la SVT)
      sel: 'pc', // (tirage propre à la discipline : un même élève n'a pas les mêmes tournures en SVT et en PC)
      bilansEnPlus: BILANS_PLUS_PC_APPR,
      attitudeSelonNotes: ATTITUDE_NOTES_SCIENCES,
      progressionApresP1: true,
      fiche: {
        niveauFort: ['Bonnes connaissances', 'maîtrise bien les notions'],
        niveauFaible: ['Connaissances fragiles', 'consolider ses connaissances par un travail régulier'],
        methodo: ['Démarche expérimentale', 'gagner en rigueur dans les mesures, les calculs et les manipulations'],
        assiduite: ['Assiduité', 'est assidu{e} et travaille avec régularité'],
      },
    },
  },

  // Anglais (collège et lycée). Programme 2025 (BO n° 22 du 29/05/2025) en 6e, 5e, 2nde, 1re, Tle ; 4e et 3e : cycle 4 de 2020
  // jusqu'à l'arrivée du nouveau programme (4e en 2027, 3e en 2028 : referentielParNiveau suit l'année scolaire).
  anglais: {
    id: 'anglais', nom: 'Anglais', nomChoix: 'Anglais beta', nomComplet: 'Anglais, langue vivante (collège, lycée)', carnet: 'Carnet Anglais',
    mots: {
      activite: 'Axe',
      activitePlaceholder: 'Choisis ou tape un axe culturel',
      activiteExemple: 'ex. Pays et paysages',
      sequenceExemple: 'Pays et paysages, le Royaume-Uni…',
      champ: 'Activité langagière',
      choisirChamp: 'Choisis l’activité langagière',
      lecons: 'Séances',
      lecon: 'séance',
      seance: 'séance',
      aideLecons: 'Crée une séance : pour chaque élève, relève la participation orale, la compréhension, l’expression, la leçon apprise, le travail rendu…',
      modeleActivite: '+ Depuis le modèle de séance',
      dansCetteActivite: 'dans cet axe',
      cetteActivite: 'cet axe',
      deuxActivites: 'Deux axes en parallèle ? Ne coche que les cours de celui-ci.',
      titreEvalExemple: 'ex. Compréhension de l’oral — My daily routine',
      competenceLibreExemple: 'compétence du projet de l’équipe d’anglais',
      titreSeanceExemple: 'ex. Oral : présenter son idole',
      presenceLecons: 'présence aux séances',
      deTenue: 'de matériel',
      oubliCourt: 'Oubli matériel',
      iconeTenue: '🎒',
      tenueReglage: 'oublient souvent leur matériel (cahier, manuel…)',
      tenuePhrase: 'venir avec son matériel (cahier, manuel…)',
      exercice: 'Séance',
      aideExercice: 'Choisis une séance pour voir l’évolution de chaque élève d’une séance à l’autre.',
      aideSaisieTemps: '',
      tempsManque: 'ces cours manqués',
      remarquesAide: 'santé, aménagements…',
      evalSequenceExemple: 'ex. Tâche finale, séance 7',
      evenementExemple: 'Voyage en Angleterre, échange, assistant de langue…',
      activiteBareme: 'Type d’épreuve',
      rechercheBareme: 'Rechercher un type d’épreuve…',
      laDiscipline: 'l’anglais', deDiscipline: 'd’anglais', enDiscipline: 'en anglais',
      outilsVisite: 'Tirage au sort, groupes, chrono… pour le cours.',
      outilsVersLecon: 'tirage au sort, équipes, ateliers…',
      exempleSerie: 'Oral en continu',
      exempleTitreEval: 'Compréhension de l’oral',
      donneesSeance: 'la participation orale, la compréhension, l’expression, la leçon apprise, le travail rendu…',
      aideNoterSeance: 'la participation orale, la compréhension, l’expression, la leçon apprise, le travail rendu',
      aideEvenements: 'voyage, échange, assistant de langue, projet…',
      themeEnPhrase: 'à l’oral',
      paillasse: 'Groupe', tpBinomes: 'séances',
    },
    // L'axe culturel n'est pas cité dans l'appréciation (« en pays et paysages » ne se dit pas).
    activiteDansPhrase: false,
    bilans: true, // onglet Notes : 🎯 Compétences, 🧭 Socle (cycle 4), 📄 Travail rendu (bilansvt.js)
    bilanActivites: true, // onglet Notes : 💬 Activités langagières (bilanlangues.js) ; l'appréciation peut nommer l'activité la plus faible
    typesEvenements: [
      { id: 'voyage', nom: 'Voyage, échange', couleur: '#0f6670' },
      { id: 'intervenant', nom: 'Assistant de langue, intervenant', couleur: '#a3306e' },
      { id: 'projet', nom: 'Projet / concours', couleur: '#1f5f9e' },
      { id: 'reunion', nom: 'Réunion', couleur: '#5b3fa0' },
      { id: 'autre', nom: 'Autre', couleur: '#3d4a52' },
    ],
    // Axes culturels des programmes (suggestions : on peut taper n'importe quel titre).
    activites: [
      // 6e (programme 2025)
      'Personnes et personnages', 'Le quotidien : vivre, jouer, apprendre', 'Pays et paysages', 'Imaginaire, contes et légendes', 'Arts et expression des sentiments',
      // 5e
      'Portrait, autoportrait', 'Le quotidien : lieux, rythmes, saisons', 'Le réel et l’imaginaire', 'École et loisirs', 'Des langues, des lieux, des histoires', 'Le Royaume-Uni',
      // 4e (programme 2025, à la rentrée 2027)
      'Sport et société', 'Voyages et explorations', 'Villes, villages, quartiers', 'Inventer, innover, créer', 'Langages et messages artistiques', 'L’Irlande',
      // 3e (programme 2025, à la rentrée 2028)
      'À la rencontre de l’autre', 'Travailler hier, aujourd’hui, demain', 'Voyages et migrations', 'Langages et médias', 'Formes de l’engagement', 'Les États-Unis',
      // 4e-3e, programme de 2020 (cycle 4)
      'Langages', 'École et société', 'Rencontres avec d’autres cultures',
      // Seconde
      'Représentation de soi et rapport à autrui', 'Vivre entre générations', 'Le passé dans le présent', 'Défis et transitions', 'Créer et recréer',
      'Les pays du Commonwealth : héritages, unité, diversité',
      // Première
      'Identités et échanges', 'Diversité et inclusion', 'Art et pouvoir', 'Innovations scientifiques et responsabilité', 'L’être humain et la nature',
      'Les aires anglophones américaines',
      // Terminale
      'Espace privé et espace public', 'Territoire et mémoire', 'Fictions et réalités', 'Enjeux et formes de la communication', 'Citoyenneté et mondes virtuels',
      'Le Royaume-Uni et ses nations',
    ],
    referentiels: ['ang6e', 'ang5e', 'angCycle4', 'ang4e', 'ang3e', 'ang2nde', 'ang1re', 'angTle'],
    // 4e et 3e : programme de 2020 tant que le nouveau n'est pas en vigueur (année scolaire qui commence en août).
    get referentielParNiveau() {
      const auj = new Date(), annee = auj.getFullYear() - (auj.getMonth() + 1 < 8 ? 1 : 0);
      return { '6e': 'ang6e', '5e': 'ang5e', '4e': annee >= 2027 ? 'ang4e' : 'angCycle4', '3e': annee >= 2028 ? 'ang3e' : 'angCycle4',
        '2nde': 'ang2nde', '1re': 'ang1re', 'Tle': 'angTle' };
    },
    referentielDefaut: 'ang2nde',
    // Famille « Anglais » (outils de sciences ouverts) : seulement les binômes, renommés ; prise de parole, niveau sonore, minuteur, consignes de l’école.
    familleOutilsMasquees: ['apsa'],
    outilsMasques: ['tours', 'intervalles', 'marque', 'tournoi', 'essais', 'vma', 'tableau', 'video', 'schema', 'gestes', 'resultats', 'securite', 'tp'],
    outilsRenommes: {
      binomes: { nom: 'Binômes d’interaction', info: 'Des binômes pour dialoguer, sans refaire les mêmes ; niveaux mélangés ou proches' },
      consignes: { nom: 'Consignes en grand', info: 'Listen!, Pair work, English only… la consigne en anglais, affichée' },
      parole: { nom: 'Prise de parole', info: 'Qui a parlé en anglais ; donner la parole à ceux qu’on entend moins, puis le noter dans la séance' },
    },
    nomsFamillesOutils: { groupes: 'La parole et les groupes' },
    consignesAnglais: true, // (outil Consignes en grand : « Listen! », « Pair work »…, ecoleclasse.js)
    champsSequence: false,
    codes: ['ABS', 'NR', 'NE', 'MAL', 'AUT'],
    // Modèle de séance : les activités langagières travaillées (à garder ou retirer selon la séance), la leçon, le travail rendu.
    modeleSeance: () => [
      { nom: 'Participation orale', type: 'echelle' },
      { nom: 'Compréhension (oral, écrit)', type: 'echelle' },
      { nom: 'Expression (orale, écrite)', type: 'echelle' },
      { nom: 'Leçon apprise (vocabulaire, grammaire)', type: 'choix', options: ['Sue', 'En partie', 'Pas sue'] },
      { nom: 'Travail rendu', type: 'choix', options: ['Rendu', 'En retard', 'Non rendu'] },
      { nom: 'Observation', type: 'texte' },
    ],
    // Appréciations : « motricité » → compétences langagières (résultats) ; « méthodologie » → l'oral (prise de parole, prononciation).
    appreciations: {
      noms: { moteur: { nom: 'Compétences langagières', aide: 'résultats, notes' }, methodo: { nom: 'Oral', aide: 'prise de parole, prononciation, interaction' } },
      phrases: {
        ...PHRASES_ANG_PROPRES, // (compétences, comportement, progression : propres à l’anglais)
        attitude: {
          4: { p: ['{S} participe avec enthousiasme et ose prendre la parole en anglais.', '{S} s’investit pleinement dans les activités de la classe.',
            'L’investissement en cours d’anglais est exemplaire.'], t: ['Investissement exemplaire.', 'Participation très active.'] },
          3: { p: ['{S} s’investit avec sérieux en classe.', '{S} participe volontiers aux activités proposées.', 'Le travail en classe est sérieux et régulier.'],
            t: ['Travail sérieux en classe.', 'Participation régulière.'] },
          2: { p: { b: ['{S} doit participer plus régulièrement en classe.', '{S} s’implique, mais de façon encore inégale.'],
            n: ['{S} participe de façon inégale.', 'L’implication en classe reste inégale.'],
            x: ['{S} doit s’impliquer bien davantage en classe.', 'La participation fait trop souvent défaut.'] },
          t: { b: ['Participation à rendre plus régulière.'], n: ['Participation inégale.'], x: ['Implication insuffisante.'] } },
          1: { p: { b: ['{S} doit s’impliquer davantage à chaque séance.'], n: ['{S} s’implique trop peu en classe.'],
            x: ['L’implication en classe est très insuffisante.', '{S} ne s’implique pas suffisamment en classe.'] },
          t: { b: ['Implication à retrouver.'], n: ['Implication trop faible.'], x: ['Implication très insuffisante.'] } },
        },
        moteur: {
          4: { p: ['{S} obtient de très bons résultats en anglais.', '{S} comprend et s’exprime en anglais avec aisance.', 'Les compétences en anglais sont très solides.'],
            t: ['Très bons résultats.', 'Aisance remarquable en anglais.', 'Excellent niveau.'] },
          3: { p: ['{S} obtient de bons résultats.', '{S} comprend bien les documents étudiés et s’exprime correctement.'], t: ['Bons résultats.', 'Bon niveau en anglais.'] },
          2: { p: { b: ['{S} obtient des résultats encore fragiles, qui peuvent progresser.', 'Les acquis{apsa} sont encore fragiles, mais peuvent progresser.',
            'Les résultats sont corrects et peuvent encore progresser.', 'Les notes sont encourageantes, avec une vraie marge de progrès.', 'Les acquis demandent encore à être fixés par un travail régulier.'],
            n: ['{S} obtient des résultats moyens.', 'Les acquis{apsa} restent fragiles.'],
            x: ['Les résultats sont insuffisants au regard des possibilités de {P}.', '{S} doit viser des résultats plus solides.'] },
          t: { b: ['Acquis à consolider.'], n: ['Résultats moyens.', 'Acquis fragiles.'], x: ['Résultats insuffisants.'] } },
          1: { p: { b: ['{S} rencontre des difficultés, mais peut progresser avec un travail régulier.'], n: ['{S} rencontre des difficultés en anglais.'],
            x: ['Les résultats sont très insuffisants.', '{S} est en grande difficulté en anglais.'] },
          t: { b: ['Acquis fragiles.'], n: ['Difficultés en anglais.'], x: ['Résultats très insuffisants.', 'Grandes difficultés.'] } },
        },
        methodo: {
          4: { p: ['{S} prend la parole avec aisance et une prononciation soignée.', 'À l’oral, {s} s’exprime avec spontanéité et précision.'],
            t: ['Oral aisé et spontané.', 'Très bonne prononciation.'] },
          3: { p: ['{S} prend volontiers la parole en anglais.', 'À l’oral, {s} se fait bien comprendre.'], t: ['Bonne participation orale.', 'Oral efficace.'] },
          2: { p: { b: ['{S} doit oser prendre la parole plus souvent en anglais.'], n: ['La prise de parole en anglais reste timide.'],
            x: ['{S} prend trop rarement la parole en anglais.', 'La participation orale est insuffisante.'] },
          t: { b: ['Prise de parole à développer.'], n: ['Oral encore timide.'], x: ['Participation orale insuffisante.'] } },
          1: { p: { b: ['{S} a besoin d’encouragements pour prendre la parole en anglais.'], n: ['{S} prend très peu la parole en anglais.'],
            x: ['{S} ne prend pas la parole en anglais.', 'La participation orale est quasi inexistante.'] },
          t: { b: ['Oral à encourager.'], n: ['Oral très peu présent.'], x: ['Pas de participation orale.'] } },
        },
      },
      objectifs: {
        ...OBJECTIFS_ANG_PROPRES, // (remplacent les objectifs communs de ces rubriques)
        moteur: ['apprendre régulièrement son vocabulaire et ses leçons', 'revoir ses leçons après chaque séance', 'consolider le vocabulaire et la grammaire',
          'lire et écouter de l’anglais en dehors de la classe', 's’entraîner régulièrement sur les exercices'],
        methodo: ['oser prendre la parole en anglais', 'participer davantage à l’oral', 'soigner sa prononciation', 'prendre la parole plus spontanément'],
      },
      phrasesEnPlus: PLUS_ANG_APPR,
      objectifsEnPlus: OBJECTIFS_PLUS_ANG_APPR,
      modelesObjectif: OBJECTIF_ANG_APPR,
      bilansSeuls: true, // (bilans d'ouverture : ceux de l'anglais seulement)
      bilansEnPlus: BILANS_ANG_APPR,
      sansClasse: true, // (jamais « parmi les meilleurs de la classe » ni « en retrait » : on ne compare pas l’élève à la classe)
      sel: 'anglais', // (tirage propre à la discipline : pas les mêmes tournures que les collègues de la classe)
      attitudeSelonNotes: ATTITUDE_NOTES_SCIENCES,
      progressionApresP1: true,
      fiche: {
        niveauFort: ['Bonnes compétences en anglais', 'comprend et s’exprime avec aisance'],
        niveauFaible: ['Acquis fragiles', 'apprendre régulièrement son vocabulaire et ses leçons'],
        methodo: ['Prise de parole', 'oser prendre la parole en anglais'],
        assiduite: ['Assiduité', 'est assidu{e} et travaille avec régularité'],
      },
    },
  },

  // Sciences économiques et sociales (lycée : seconde, spécialité de première et de terminale). Programmes du BO spécial n° 1 du 22/01/2019
  // (seconde, première) et du BO spécial n° 8 du 25/07/2019 (terminale) ; compétences = compétences transversales du préambule et
  // savoir-faire quantitatifs (referentiel.js › sesSeconde, sesPremiere, sesTerminale). Questionnements du programme = activités.
  ses: {
    id: 'ses', nom: 'SES', nomChoix: 'SES beta', nomComplet: 'Sciences économiques et sociales (lycée)', carnet: 'Carnet SES',
    niveaux: ['2nde', '1re', 'Tle', 'Autre'],
    mots: {
      activite: 'Chapitre',
      activitePlaceholder: 'Choisis ou tape un chapitre (questionnement du programme)',
      activiteExemple: 'ex. Comment se forment les prix sur un marché ?',
      sequenceExemple: 'Le marché, la socialisation…',
      champ: 'Compétence',
      choisirChamp: 'Choisis le type de compétence',
      lecons: 'Séances',
      lecon: 'séance',
      seance: 'séance',
      aideLecons: 'Crée une séance : pour chaque élève, relève la participation, le travail sur documents, les calculs, la leçon apprise, le travail rendu…',
      modeleActivite: '+ Depuis le modèle de séance',
      dansCetteActivite: 'dans ce chapitre',
      cetteActivite: 'ce chapitre',
      deuxActivites: 'Deux chapitres en parallèle (économie et sociologie) ? Ne coche que les cours de celui-ci.',
      titreEvalExemple: 'ex. Épreuve composée — le marché',
      competenceLibreExemple: 'compétence du projet de l’équipe de SES',
      titreSeanceExemple: 'ex. TD : calculer un taux de variation',
      presenceLecons: 'présence aux séances',
      deTenue: 'de matériel',
      oubliCourt: 'Oubli matériel',
      iconeTenue: '🎒',
      tenueReglage: 'oublient souvent leur matériel (cahier, manuel, calculatrice…)',
      tenuePhrase: 'venir avec son matériel (cahier, manuel, calculatrice…)',
      exercice: 'Séance',
      aideExercice: 'Choisis une séance pour voir l’évolution de chaque élève d’une séance à l’autre.',
      aideSaisieTemps: '',
      tempsManque: 'ces cours manqués',
      remarquesAide: 'santé, aménagements…',
      evalSequenceExemple: 'ex. Épreuve composée, fin de chapitre',
      evenementExemple: 'Sortie en entreprise, intervenant, jeu de marché, bac blanc…',
      activiteBareme: 'Type d’épreuve',
      rechercheBareme: 'Rechercher un type d’épreuve…',
      laDiscipline: 'les SES', deDiscipline: 'de SES', enDiscipline: 'en SES',
      outilsVisite: 'Tirage au sort, groupes, prise de parole, minuteur… pour le cours.',
      outilsVersLecon: 'tirage au sort, équipes, prise de parole…',
      exempleSerie: 'Épreuve composée',
      exempleTitreEval: 'Étude d’un document',
      donneesSeance: 'la participation, le travail sur documents, les calculs, la leçon apprise, le travail rendu…',
      aideNoterSeance: 'la participation, le travail sur documents, les calculs, la leçon apprise, le travail rendu',
      aideEvenements: 'sortie, intervenant, bac blanc, projet…',
      themeEnPhrase: 'sur le marché',
      paillasse: 'Groupe', tpBinomes: 'séances',
    },
    // Le questionnement n'est pas cité dans l'appréciation (« en comment se forment les prix… » ne se dit pas).
    activiteDansPhrase: false,
    bilans: true, // onglet Notes : 🎯 Compétences, 📄 Travail rendu (bilansvt.js)
    typesEvenements: [
      { id: 'bacblanc', nom: 'Bac blanc, épreuve commune', couleur: '#a3306e' },
      { id: 'sortie', nom: 'Sortie, visite d’entreprise', couleur: '#0f6670' },
      { id: 'intervenant', nom: 'Intervenant', couleur: '#1f5f9e' },
      { id: 'reunion', nom: 'Réunion', couleur: '#5b3fa0' },
      { id: 'autre', nom: 'Autre', couleur: '#3d4a52' },
    ],
    // Questionnements des programmes (suggestions : on peut taper n'importe quel titre de chapitre).
    activites: [
      // Seconde
      'Comment les économistes, les sociologues et les politistes raisonnent-ils et travaillent-ils ?',
      'Comment crée-t-on des richesses et comment les mesure-t-on ?', 'Comment se forment les prix sur un marché ?',
      'Comment devenons-nous des acteurs sociaux ?', 'Comment s’organise la vie politique ?', 'Quelles relations entre le diplôme, l’emploi et le salaire ?',
      // Première
      'Comment un marché concurrentiel fonctionne-t-il ?', 'Comment les marchés imparfaitement concurrentiels fonctionnent-ils ?',
      'Quelles sont les principales défaillances du marché ?', 'Comment les agents économiques se financent-ils ?', 'Qu’est-ce que la monnaie et comment est-elle créée ?',
      'Comment la socialisation contribue-t-elle à expliquer les différences de comportement des individus ?', 'Comment se construisent et évoluent les liens sociaux ?',
      'Quels sont les processus sociaux qui contribuent à la déviance ?', 'Comment se forme et s’exprime l’opinion publique ?', 'Voter : une affaire individuelle ou collective ?',
      'Comment l’assurance et la protection sociale contribuent-elles à la gestion des risques dans les sociétés développées ?',
      'Comment les entreprises sont-elles organisées et gouvernées ?',
      // Terminale
      'Quels sont les sources et les défis de la croissance économique ?', 'Quels sont les fondements du commerce international et de l’internationalisation de la production ?',
      'Comment lutter contre le chômage ?', 'Comment expliquer les crises financières et réguler le système financier ?', 'Quelles politiques économiques dans le cadre européen ?',
      'Comment est structurée la société française actuelle ?', 'Quelle est l’action de l’École sur les destins individuels et sur l’évolution de la société ?',
      'Quels sont les caractéristiques contemporaines et les facteurs de la mobilité sociale ?', 'Quelles mutations du travail et de l’emploi ?',
      'Comment expliquer l’engagement politique dans les sociétés démocratiques ?',
      'Quelles inégalités sont compatibles avec les différentes conceptions de la justice sociale ?', 'Quelle action publique pour l’environnement ?',
    ],
    referentiels: ['sesSeconde', 'sesPremiere', 'sesTerminale'],
    referentielParNiveau: { '2nde': 'sesSeconde', '1re': 'sesPremiere', Tle: 'sesTerminale' },
    referentielDefaut: 'sesSeconde',
    // Pas d'outils de sport ni de labo ; outils de la classe (prise de parole pour les débats, minuteur, niveau sonore, consignes) et binômes.
    familleOutilsMasquees: ['apsa'],
    outilsMasques: ['tours', 'intervalles', 'marque', 'tournoi', 'essais', 'vma', 'tableau', 'video', 'schema', 'gestes', 'resultats', 'securite', 'tp'],
    outilsRenommes: {
      binomes: { nom: 'Binômes', info: 'Des binômes pour une étude de cas ou un débat, sans refaire les mêmes ; niveaux mélangés ou proches' },
      parole: { nom: 'Prise de parole', info: 'Qui a parlé pendant le débat ; donner la parole à ceux qu’on entend moins, puis le noter dans la séance' },
    },
    nomsFamillesOutils: { groupes: 'La parole et les groupes' },
    champsSequence: false,
    codes: ['ABS', 'NR', 'NE', 'MAL', 'AUT'],
    // Modèle de séance : participation, travail sur documents, calculs (savoir-faire quantitatifs), leçon, travail rendu.
    modeleSeance: () => [
      { nom: 'Participation orale', type: 'echelle' },
      { nom: 'Analyse de documents', type: 'echelle' },
      { nom: 'Calculs et lecture de données', type: 'echelle' },
      { nom: 'Leçon apprise (notions, définitions)', type: 'choix', options: ['Sue', 'En partie', 'Pas sue'] },
      { nom: 'Travail rendu', type: 'choix', options: ['Rendu', 'En retard', 'Non rendu'] },
      { nom: 'Observation', type: 'texte' },
    ],
    // Appréciations : « motricité » → connaissances (notions du programme) ; « méthodologie » → méthode (documents, données, argumentation).
    appreciations: {
      noms: { moteur: { nom: 'Connaissances', aide: 'notions, résultats' }, methodo: { nom: 'Méthode', aide: 'documents, données chiffrées, argumentation' } },
      phrases: {
        ...PHRASES_SES_PROPRES,
        attitude: {
          4: { p: ['{S} participe avec intérêt et enrichit les débats en classe.', '{S} s’investit pleinement dans le travail proposé.', 'L’investissement en SES est exemplaire.'],
            t: ['Investissement exemplaire.', 'Participation très active.'] },
          3: { p: ['{S} s’investit avec sérieux en classe.', '{S} participe volontiers aux activités proposées.', 'Le travail en classe est sérieux et régulier.'],
            t: ['Travail sérieux en classe.', 'Participation régulière.'] },
          2: { p: { b: ['{S} doit participer plus régulièrement en classe.', '{S} s’implique, mais de façon encore inégale.'],
            n: ['{S} participe de façon inégale.', 'L’implication en classe reste inégale.'],
            x: ['{S} doit s’impliquer bien davantage en classe.', 'La participation fait trop souvent défaut.'] },
          t: { b: ['Participation à rendre plus régulière.'], n: ['Participation inégale.'], x: ['Implication insuffisante.'] } },
          1: { p: { b: ['{S} doit s’impliquer davantage à chaque cours.'], n: ['{S} s’implique trop peu en classe.'],
            x: ['L’implication en classe est très insuffisante.', '{S} ne s’implique pas suffisamment en classe.'] },
          t: { b: ['Implication à retrouver.'], n: ['Implication trop faible.'], x: ['Implication très insuffisante.'] } },
        },
        moteur: {
          4: { p: ['{S} obtient de très bons résultats en SES.', '{S} maîtrise très bien les notions et les mécanismes étudiés.', 'Les connaissances sont très solides.'],
            t: ['Très bons résultats.', 'Notions très bien maîtrisées.', 'Excellent niveau.'] },
          3: { p: ['{S} obtient de bons résultats.', '{S} maîtrise bien les notions étudiées.'], t: ['Bons résultats.', 'Bonnes connaissances.'] },
          2: { p: { b: ['{S} obtient des résultats encore fragiles, qui peuvent progresser.', 'Les acquis{apsa} sont encore fragiles, mais peuvent progresser.',
            'Les résultats sont corrects et peuvent encore progresser.', 'Les notes sont encourageantes, avec une vraie marge de progrès.', 'Les notions demandent encore à être fixées par un travail régulier.'],
            n: ['{S} obtient des résultats moyens.', 'Les acquis{apsa} restent fragiles.'],
            x: ['Les résultats sont insuffisants au regard des possibilités de {P}.', '{S} doit viser des résultats plus solides.'] },
          t: { b: ['Acquis à consolider.'], n: ['Résultats moyens.', 'Acquis fragiles.'], x: ['Résultats insuffisants.'] } },
          1: { p: { b: ['{S} rencontre des difficultés, mais peut progresser avec un travail régulier.'], n: ['{S} rencontre des difficultés en SES.'],
            x: ['Les résultats sont très insuffisants.', '{S} est en grande difficulté en SES.'] },
          t: { b: ['Acquis fragiles.'], n: ['Difficultés en SES.'], x: ['Résultats très insuffisants.', 'Grandes difficultés.'] } },
        },
        methodo: {
          4: { p: ['{S} analyse les documents et les données avec rigueur.', 'La méthode est très bien maîtrisée, de la lecture des données à l’argumentation.'],
            t: ['Méthode très sûre.', 'Analyse rigoureuse.'] },
          3: { p: ['{S} applique correctement la méthode.', 'Les documents sont bien exploités.'], t: ['Bonne méthode.', 'Documents bien exploités.'] },
          2: { p: { b: ['{S} doit encore s’entraîner à la méthode.'], n: ['La méthode reste hésitante.'],
            x: ['{S} néglige trop souvent la méthode.', 'La méthode est insuffisamment travaillée.'] },
          t: { b: ['Méthode à travailler.'], n: ['Méthode hésitante.'], x: ['Méthode insuffisante.'] } },
          1: { p: { b: ['{S} a besoin d’un accompagnement pas à pas dans la méthode.'], n: ['{S} maîtrise très peu la méthode.'],
            x: ['La méthode n’est pas travaillée.', 'Les exercices de méthode ne sont pas faits.'] },
          t: { b: ['Méthode à reprendre pas à pas.'], n: ['Méthode très peu maîtrisée.'], x: ['Méthode non travaillée.'] } },
        },
      },
      objectifs: {
        ...OBJECTIFS_SES_PROPRES,
        moteur: ['apprendre régulièrement son cours et ses définitions', 'revoir ses leçons après chaque séance', 'consolider les notions du programme',
          's’intéresser à l’actualité économique et sociale', 's’entraîner régulièrement sur les exercices'],
        methodo: ['s’entraîner à l’étude de documents', 'appuyer chaque idée sur un document', 'soigner les calculs et la lecture des données', 'construire une argumentation plus rigoureuse'],
      },
      phrasesEnPlus: PLUS_SES_APPR,
      objectifsEnPlus: OBJECTIFS_PLUS_SES_APPR,
      modelesObjectif: OBJECTIF_SES_APPR,
      bilansSeuls: true, // (bilans d'ouverture : ceux des SES seulement)
      bilansEnPlus: BILANS_SES_APPR,
      sansClasse: true, // (jamais de comparaison avec la classe)
      sel: 'ses', // (tirage propre à la discipline : pas les mêmes tournures que les collègues de la classe)
      attitudeSelonNotes: ATTITUDE_NOTES_SCIENCES,
      progressionApresP1: true,
      fiche: {
        niveauFort: ['Bonnes connaissances', 'maîtrise bien les notions du programme'],
        niveauFaible: ['Connaissances fragiles', 'apprendre régulièrement son cours et ses définitions'],
        methodo: ['Méthode', 's’entraîner à l’étude de documents et aux calculs'],
        assiduite: ['Assiduité', 'est assidu{e} et travaille avec régularité'],
      },
    },
  },
};

// École élémentaire : une classe, toutes les matières. Les matières sont les « champs » du référentiel (eval.ca, séance.ca) ;
// le champ `apsa` garde le thème (facultatif). Appel par demi-journée, cahier journal et livret : ecole.js.
DISCIPLINES.ecole = {
  id: 'ecole', nom: 'École', nomComplet: 'École élémentaire, du CP au CM2', carnet: 'Carnet École', ecole: true,
  classeExemple: 'ex. CE1-CE2 de Mme Martin',
  mots: {
    ...DISCIPLINES.pc.mots,
    activite: 'Thème', activitePlaceholder: 'Facultatif : choisis ou tape un thème', activiteExemple: 'ex. Les fractions',
    sequenceExemple: 'Les fractions, le Moyen Âge…', champ: 'Matière', choisirChamp: 'Choisis la matière',
    lecons: 'Cahier journal', lecon: 'séance', seance: 'séance',
    aideLecons: 'Note le déroulé de la journée : horaire, matière, objectif, puis ce qui s’est passé.',
    titreEvalExemple: 'ex. Dictée n° 3', competenceLibreExemple: 'compétence du projet d’école',
    titreSeanceExemple: 'ex. Lecture : le personnage principal', presenceLecons: 'présence',
    tenueReglage: 'oublient souvent leur matériel', tenuePhrase: 'venir avec son matériel',
    aideExercice: 'Choisis une séance.', tempsManque: 'ces temps de classe manqués',
    evalSequenceExemple: 'ex. Évaluation de fin de séquence', evenementExemple: 'Sortie à la médiathèque, piscine, kermesse…',
    laDiscipline: 'la classe', deDiscipline: 'de la classe', enDiscipline: 'en classe',
    outilsVisite: 'Chrono, groupes, tirage au sort… pour la classe.', outilsVersLecon: 'chrono, équipes, tirage…',
    exempleSerie: 'Dictée', exempleTitreEval: 'Dictée n° 3', donneesSeance: 'objectif, déroulement, bilan…',
    aideNoterSeance: 'l’objectif, le déroulement et le bilan', aideEvenements: 'sortie, piscine, projet…', themeEnPhrase: 'en numération',
  },
  niveaux: ['CP', 'CE1', 'CE2', 'CM1', 'CM2', 'CP-CE1', 'CE1-CE2', 'CE2-CM1', 'CM1-CM2', 'Plusieurs niveaux'],
  champsSequence: false,
  activites: ['Lecture', 'Écriture', 'Grammaire', 'Orthographe', 'Lexique', 'Numération', 'Calcul', 'Résolution de problèmes', 'Fractions', 'Géométrie', 'Mesures', 'Natation', 'Jeux collectifs'],
  referentiels: ['ecoleCycle2', 'ecoleCycle3'],
  referentielParNiveau: { CP: 'ecoleCycle2', CE1: 'ecoleCycle2', CE2: 'ecoleCycle2', 'CP-CE1': 'ecoleCycle2', 'CE1-CE2': 'ecoleCycle2', 'CE2-CM1': 'ecoleCycle2', CM1: 'ecoleCycle3', CM2: 'ecoleCycle3', 'CM1-CM2': 'ecoleCycle3' },
  referentielDefaut: 'ecoleCycle2',
  familleOutilsMasquees: ['apsa', 'sciences'],
  outilsMasques: ['chrono', 'tours', 'intervalles', 'marque', 'tournoi', 'essais', 'vma', 'tableau', 'video'], // (pas d'outils de sport : ils restent en EPS)
  nomsFamillesOutils: { temps: 'Le temps', groupes: 'La parole et les groupes' }, // (outils.js › nomFamilleOutil)
  outilsRenommes: { equipes: { nom: 'Groupes de travail', info: 'Groupes hétérogènes ou par affinité, sans les absents' } }, // (outils.js › titreOutil, infoOutil)
  ongletsMasques: ['baremes', 'pp'], // (pas de barèmes de discipline ni de professeur principal à l'école)
  codes: ['ABS', 'NE', 'MAL', 'AUT'],
  modeleSeance: () => [],
  typesEvenements: [
    { id: 'sortie', nom: 'Sortie', couleur: '#0f6670' },
    { id: 'piscine', nom: 'Piscine, sport', couleur: '#1f5f9e' },
    { id: 'projet', nom: 'Projet de classe ou d’école', couleur: '#a3306e' },
    { id: 'reunion', nom: 'Réunion (conseil de maîtres, parents…)', couleur: '#5b3fa0' },
    { id: 'autre', nom: 'Autre', couleur: '#3d4a52' },
  ],
  // Appréciations d'école (appreciations.js) : rubriques à elles, phrases pour les familles du primaire, matières
  // citées (« en français ») au lieu d'une activité, pas de comparaison avec la classe, texte toujours à la 3e personne.
  appreciations: {
    sansTutoiement: true, // (texte lu par les familles, comme le livret : toujours à la 3e personne)
    sansClasse: true, // (ni « en retrait par rapport à la classe », ni « parmi les meilleurs »)
    apprendre: true, // (l'appli retient les mots remplacés et les phrases ajoutées par l'enseignant : appreciations.js › apprisAppr)
    textesDifferents: true, // (dans une même classe, les élèves se partagent les tournures : deux voisins n'ont pas la même phrase)
    // Rubriques du carnet École, dans l'ordre proposé (les apprentissages d'abord : faute de place, ce sont les
    // dernières qui sautent) ; cochées d'origine : toutes sauf les résultats chiffrés et les progrès.
    rubriques: ['competences', 'consolider', 'attitude', 'comportement', 'autonomie', 'methodo', 'moteur', 'progression', 'objectif'],
    actives: ['competences', 'consolider', 'attitude', 'comportement', 'autonomie', 'methodo', 'objectif'],
    longueur: 350, // (longueur d'origine : plus de rubriques qu'en EPS, et pas la limite d'École Directe)
    sansVigilance: ['moteur'], // (les notes chiffrées ne reviennent pas d'elles-mêmes : les apprentissages en parlent déjà)
    noms: {
      attitude: { nom: 'Participation', aide: 'écoute, envie d’apprendre, présence' },
      comportement: { nom: 'Comportement', aide: 'règles de vie, camarades' },
      autonomie: { nom: 'Autonomie', aide: 'se mettre au travail sans aide' },
      methodo: { nom: 'Soin', aide: 'cahiers, présentation, organisation' },
      competences: { nom: 'Apprentissages', aide: 'degrés des domaines, matière la plus réussie' },
      consolider: { nom: 'À consolider', aide: 'la matière la plus fragile' },
      moteur: { nom: 'Résultats', aide: 'notes chiffrées' },
      progression: { nom: 'Progrès', aide: 'évolution sur la période' },
      objectif: { nom: 'Conseil', aide: 'piste pour la suite' },
    },
    // Mots-clés cherchés dans les observations (sans accents ; les tournures négatives d'abord, voir motsCles).
    mots: {
      autonomie: { moins: ['pas autonome', 'peu autonome', 'manque d\'autonomie', 'pas d\'autonomie', 'besoin d\'aide', 'besoin de l\'adulte', 'attend l\'aide', 'attend qu\'on', 'dependant', 'ne se met pas au travail', 'lent a se mettre'],
        plus: ['autonome', 'autonomie', 'travaille seul', 'sans aide', 'initiative', 'se met vite au travail'] },
      methodo: { moins: ['peu soigne', 'pas soigne', 'manque de soin', 'sans soin', 'brouillon', 'mal tenu', 'mal presente', 'desordre', 'desorganise', 'oublie ses affaires', 'perd ses affaires', 'oubli du materiel'],
        plus: ['soigne', 'avec soin', 'bien tenu', 'bien presente', 'organise', 'travail propre', 'cahiers propres', 'cahier propre'] },
    },
    // Portrait de l'élève (pastilles de la fiche, appreciations.js › htmlPortraitAppr) : ce qui rend l'appréciation humaine.
    // {E} accord (« e » au féminin), {X} soucieux / soucieuse, {LUI} lui / elle, {LE} le / la, {UN} un / une.
    // Qualité : adj [masculin, féminin] (réunies dans « Clara est une élève consciencieuse et curieuse »),
    // nom (sexe inconnu : « Léo fait preuve de curiosité »), ou une phrase à elle.
    // Rangées à l'écran par thème (themes), points forts et points à surveiller côte à côte. Peu de pastilles exprès :
    // la participation, le comportement et le soin ont déjà leur rubrique au-dessus.
    portrait: {
      themes: [{ id: 'travail', nom: 'Au travail' }, { id: 'ecoute', nom: 'Écoute et oral' }, { id: 'autres', nom: 'Avec les autres' }],
      // Anciennes pastilles (avant le rangement par thème) → celle qui les remplace ; null : retirée (dite par une rubrique).
      anciennes: { serieux: 'consciencieux', mieux: 'consciencieux', reflechi: 'consciencieux', volontaire: 'plaisir', motive: 'plaisir',
        dynamique: 'plaisir', moteur: 'plaisir', creatif: 'curieux', lecteur: 'curieux', conseils: 'attentif', gentil: 'camarade',
        vite: 'etourderie', bavard: 'distrait', agite: 'distrait', calme: null, poli: null, oublis: null },
      qualites: [
        { id: 'consciencieux', theme: 'travail', nom: 'Consciencieux·se', adj: ['consciencieux', 'consciencieuse'], qualite: 'application' },
        { id: 'perseverant', theme: 'travail', nom: 'Persévérant·e', adj: ['persévérant', 'persévérante'], qualite: 'persévérance' },
        { id: 'curieux', theme: 'travail', nom: 'Curieux·se', adj: ['curieux', 'curieuse'], qualite: 'curiosité' },
        { id: 'plaisir', theme: 'travail', nom: 'Plaisir d’apprendre', phrases: ['{S} montre un réel plaisir à apprendre.', '{S} a une belle envie d’apprendre.', 'Son envie d’apprendre fait plaisir à voir.',
          '{S} est motivé{E} et plein{E} de bonne volonté.', '{S} entraîne volontiers la classe par son enthousiasme.'] },
        { id: 'attentif', theme: 'ecoute', nom: 'Attentif·ve', adj: ['attentif', 'attentive'], qualite: 'attention' },
        { id: 'oral', theme: 'ecoute', nom: 'Belle participation orale', phrases: ['Sa participation orale est très appréciée.', 'Ses interventions à l’oral enrichissent la classe.', '{S} prend volontiers la parole et ses idées sont pertinentes.'] },
        { id: 'entraide', theme: 'autres', nom: 'Aide les autres', phrases: ['{S} aide volontiers ses camarades.', '{S} se montre toujours prêt{E} à aider ses camarades.', 'Toujours prêt{E} à rendre service, {s} aide volontiers les autres.'] },
        { id: 'camarade', theme: 'autres', nom: 'Bon·ne camarade', phrases: ['{S} est apprécié{E} de ses camarades.', '{S} entretient de bonnes relations avec ses camarades.', 'Ses camarades apprécient sa présence.'] },
        { id: 'souriant', theme: 'autres', nom: 'Souriant·e', phrases: ['{S} participe à toutes les activités avec le sourire.', '{S} vient à l’école avec le sourire et la bonne humeur.', 'Sa bonne humeur est un vrai plaisir pour la classe.'] },
      ],
      // Points d'attention : une phrase, et les conseils qui vont avec (à la place du conseil des rubriques ; sans
      // reprendre les mots de la phrase). leve : ce qui est dit quand la pastille de la période précédente est retirée
      // (lien entre les périodes ; {LEPREC} = « le premier trimestre », {AUPREC} = « qu’au premier trimestre »).
      attention: [
        { id: 'etourderie', theme: 'travail', nom: 'Étourderie, précipitation', phrases: ['{S} commet encore des erreurs d’étourderie.', 'Des erreurs d’étourderie gênent encore son travail.', '{S} travaille parfois trop vite, au détriment de la qualité.', 'Par précipitation, {s} bâcle encore parfois son travail.'],
          buts: ['prendre le temps de se relire', 'relire son travail avec attention', 'prendre le temps de bien faire'],
          leve: ['Les erreurs d’étourderie se font plus rares depuis {LEPREC}.', '{S} a appris à se relire : les étourderies se font plus rares.', '{S} prend désormais davantage le temps de bien faire.'] },
        { id: 'decourage', theme: 'travail', nom: 'Se décourage vite', phrases: ['{S} se décourage parfois face à la difficulté.', 'Face à la difficulté, {s} baisse encore parfois les bras.'], buts: ['ne pas baisser les bras', 'garder courage quand un exercice résiste'],
          leve: ['{S} se décourage moins vite face à la difficulté depuis {LEPREC}.', '{S} persévère davantage quand un exercice résiste.'] },
        { id: 'lent', theme: 'travail', nom: 'Lent·e à démarrer', phrases: ['{S} met parfois du temps à démarrer.', '{S} est encore lent{E} à se mettre au travail.'], buts: ['gagner en rapidité', 'se mettre au travail plus rapidement'],
          leve: ['{S} se met désormais plus rapidement au travail.', '{S} a gagné en rapidité depuis {LEPREC}.'] },
        { id: 'lecons', theme: 'travail', nom: 'Leçons pas apprises', phrases: ['Les leçons ne sont pas toujours apprises à la maison.', '{S} n’apprend pas toujours ses leçons.'], buts: ['apprendre ses leçons chaque soir', 'revoir chaque soir le travail de la journée'],
          leve: ['Les leçons sont désormais mieux apprises à la maison.', '{S} apprend ses leçons plus régulièrement depuis {LEPREC}.'] },
        { id: 'distrait', theme: 'ecoute', nom: 'Se laisse distraire', phrases: ['{S} se laisse encore facilement distraire.', 'Son attention se disperse encore facilement.'], buts: ['garder sa concentration jusqu’au bout', 'rester concentré{E} jusqu’au bout du travail'],
          leve: ['{S} est désormais plus concentré{E} en classe.', 'La concentration s’est nettement améliorée depuis {LEPREC}.'] },
        { id: 'timide', theme: 'ecoute', nom: 'Timide à l’oral', phrases: ['{S} n’ose pas encore beaucoup prendre la parole.', 'La prise de parole reste difficile pour {LUI}.'], buts: ['oser prendre la parole', 'participer davantage à l’oral'],
          leve: ['{S} ose davantage prendre la parole depuis {LEPREC}.', 'La prise de parole devient plus facile pour {LUI}.'] },
        { id: 'confiance', theme: 'ecoute', nom: 'Manque de confiance', phrases: ['C’est {UN} élève qui veut bien faire, mais qui manque encore de confiance en {LUI}.', '{S} manque encore de confiance en {LUI}.', '{S} doute encore de {LUI}.', 'C’est {UN} élève qui veut bien faire, mais qui doute encore de {LUI}.'], buts: ['croire davantage en ses capacités', 'oser se lancer'],
          leve: ['{S} a pris confiance en {LUI} depuis {LEPREC}.', '{S} prend peu à peu confiance en {LUI}.'] },
        { id: 'emotions', theme: 'autres', nom: 'Gère mal ses émotions', phrases: ['{S} a parfois du mal à gérer ses émotions.', 'La gestion des émotions reste parfois difficile pour {LUI}.'], buts: ['mettre des mots sur ses émotions', 'exprimer sa colère par des mots'],
          leve: ['{S} gère mieux ses émotions depuis {LEPREC}.', '{S} apprend peu à peu à gérer ses émotions.'] },
        { id: 'conflits', theme: 'autres', nom: 'Conflits avec les camarades', phrases: ['{S} entre parfois en conflit avec ses camarades.', 'Les relations avec les camarades sont parfois tendues.'], buts: ['régler les désaccords par la parole', 'mieux respecter ses camarades'],
          leve: ['Les relations avec les camarades se sont apaisées depuis {LEPREC}.', '{S} règle mieux ses désaccords par la parole.'] },
      ],
      // pol : sens de la phrase (+1 point fort, −1 difficulté), pour les liaisons « Néanmoins », « En revanche ».
      // quand : situation montrée d'office seulement dans ce cas (fin : dernière période ou année ; cm2 : en plus, élève
      // de CM2 ; lecture : élève de CP ou CE1 ; absences : au moins 6 demi-journées d'absence sur la période). Sans quand :
      // rangée dans « + Autre situation ». Une situation déjà choisie reste toujours affichée.
      situations: [
        { id: 'pret', quand: 'fin', nom: 'Prêt·e pour la classe suivante', pol: 1, phrases: ['{S} est prêt{E} pour la classe suivante.', '{S} aborde la classe supérieure avec de bons atouts.'] },
        { id: 'college', quand: 'cm2', nom: 'Prêt·e pour le collège', pol: 1, phrases: ['{S} est prêt{E} pour l’entrée au collège.', '{S} a tous les atouts pour réussir au collège.'] },
        { id: 'lecture', quand: 'lecture', nom: 'La lecture se met en place', phrases: ['La lecture se met en place.', 'L’apprentissage de la lecture se met en place.'] },
        { id: 'absences', quand: 'absences', nom: 'Beaucoup d’absences', pol: -1, phrases: ['De nombreuses absences ont freiné ses apprentissages.', 'Des absences répétées ont gêné ses apprentissages.'] },
        { id: 'nouveau', nom: 'Nouveau·elle dans l’école', pol: 1, phrases: ['{S} s’est bien intégré{E} dans sa nouvelle école.', '{S} a trouvé sa place dans sa nouvelle école.'] },
        { id: 'arrive', nom: 'Arrivé·e en cours d’année', pol: 1, phrases: ['Arrivé{E} en cours d’année, {s} a su trouver sa place dans la classe.', '{S} s’est bien adapté{E} à sa nouvelle classe.'] },
        { id: 'murit', nom: 'A beaucoup mûri', pol: 1, phrases: ['{S} a beaucoup mûri.', '{S} a gagné en maturité.'] },
        { id: 'aide', nom: 'Aide personnalisée (APC, PPRE)', pol: 1, phrases: ['{S} tire profit de l’aide personnalisée.', 'L’aide apportée en petit groupe lui est profitable.'] },
        { id: 'passageres', nom: 'Difficultés passagères', pol: 1, phrases: ['Sa persévérance lui permet de surmonter ses difficultés passagères.', 'Ses efforts lui permettent de surmonter ses difficultés passagères.'] },
      ],
    },
    // Lien entre les périodes (case « Faire le lien avec la période précédente ») : une rubrique de comportement qui
    // change nettement depuis la période précédente (de 2 ou moins à 3 ou plus, ou l'inverse), la matière fragile qui
    // ne l'est plus. {LEPREC} = « le premier trimestre », {AUPREC} = « qu’au premier trimestre », {avant} = « en mathématiques ».
    liens: {
      mieux: {
        attitude: ['{S} participe bien davantage depuis {LEPREC}.', 'La participation a nettement progressé depuis {LEPREC}.'],
        comportement: ['Le comportement s’est nettement amélioré depuis {LEPREC}.', '{S} respecte désormais bien mieux les règles de la classe.'],
        autonomie: ['{S} a gagné en autonomie depuis {LEPREC}.', 'L’autonomie a bien progressé depuis {LEPREC}.'],
        methodo: ['Le soin des cahiers s’est nettement amélioré depuis {LEPREC}.', '{S} soigne désormais davantage son travail.'],
      },
      moins: {
        attitude: ['La participation est moins régulière {AUPREC}.', '{S} participe moins {AUPREC}.'],
        comportement: ['Le comportement est moins adapté {AUPREC}.', '{S} respecte moins bien les règles de la classe {AUPREC}.'],
        autonomie: ['{S} est moins autonome {AUPREC}.', 'L’autonomie est en recul depuis {LEPREC}.'],
        methodo: ['Le travail est moins soigné {AUPREC}.', 'Le soin des cahiers est en recul depuis {LEPREC}.'],
      },
      matiere: ['Les efforts{avant} ont porté leurs fruits depuis {LEPREC}.', 'Les progrès{avant} sont nets depuis {LEPREC}.'],
    },
    // Ouverture (case « Commencer par un bilan ») : selon le moment de l'année. {Ce} = « ce trimestre »…
    ouvertures: {
      debut: { 4: ['Excellent début d’année !', 'Très beau début d’année !', 'Un début d’année remarquable !'], 3: ['Bon début d’année.', 'Un bon début d’année.', 'Un début d’année réussi.'],
        2: { b: ['Un début d’année encourageant.', 'Un début d’année plein de promesses.'], n: ['Un début d’année en demi-teinte.', 'Un début d’année contrasté.'], x: ['Un début d’année trop juste.', 'Un début d’année insuffisant.'] }, 1: ['Un début d’année difficile.', '{S} a rencontré des difficultés en ce début d’année.'] },
      suite: { 4: ['Excellent travail tout au long de {ce} !', 'Très beau travail {ce} !', 'De très beaux résultats {ce} !'], 3: ['Bon travail tout au long de {ce}.', 'Du bon travail {ce}.', 'De bons résultats tout au long de {ce}.'],
        2: { b: ['Des efforts encourageants {ce}.', 'Un travail qui avance {ce}.'], n: ['Des résultats inégaux {ce}.', 'Un travail contrasté {ce}.'], x: ['Un travail trop juste {ce}.', 'Un travail insuffisant {ce}.'] }, 1: ['{S} a rencontré des difficultés {ce}.'] },
      annee: { 4: ['Excellente année !', 'Très belle année !', 'Une année remarquable !'], 3: ['Une bonne année de travail.', 'Une belle année.', 'Une année réussie.'],
        2: { b: ['Une année encourageante.', 'Une année de progrès.'], n: ['Une année en demi-teinte.', 'Une année contrastée.'], x: ['Une année trop juste.', 'Une année insuffisante.'] }, 1: ['{S} a rencontré des difficultés cette année.', 'Une année difficile.'] },
      // Après la 1re période, si les apprentissages se maintiennent à un bon niveau ou progressent.
      pareil: ['{S} obtient des résultats tout aussi {BONS} {AUPREC}.', '{S} confirme ses {BONS} résultats.'],
      mieux: ['{S} a bien progressé depuis {LEPREC}.', 'Les progrès sont nets depuis {LEPREC}.'],
    },
    // Fin dite par l'enseignant (case « Parler en mon nom »), et souhaits de fêtes (période qui finit en décembre).
    fins: { 4: ['Je {LE} félicite.', 'Félicitations !', 'Je {LE} félicite et l’encourage à poursuivre.'], 3: ['Je {LE} félicite et l’encourage à poursuivre.', 'Je l’encourage à continuer ainsi.', 'Je compte sur {LUI} pour continuer sur cette voie.'],
      2: ['Je l’encourage à poursuivre ses efforts.', 'J’ai toute confiance en {LUI}.', 'Je compte sur {LUI} pour continuer ses efforts.', 'Je crois en {LUI}.'],
      1: ['Je l’encourage à ne pas se décourager.', 'J’ai toute confiance en {LUI}.', 'Je crois en {LUI}.'] },
    fetes: ['Joyeuses fêtes de fin d’année !', 'Très belles fêtes de fin d’année !'],
    // Bilan d'ouverture : {ce} = « ce trimestre », « cette période », « cette année ».
    bilans: {
      4: ['{S} a très bien réussi {ce}.', '{S} a fait un excellent travail {ce}.'],
      3: ['{S} a bien réussi {ce}.', '{S} a fait du bon travail {ce}.'],
      2: { b: ['{S} a fourni des efforts encourageants {ce}.', '{S} a avancé {ce}, avec des acquis encore à consolider.'], n: ['{S} a obtenu des résultats inégaux {ce}.'], x: ['{S} pourrait mieux faire {ce}.'] },
      1: { b: ['{S} a rencontré des difficultés {ce}.'], n: ['{S} a eu des difficultés {ce}.'], x: ['{S} a eu beaucoup de difficultés {ce}.'] },
    },
    phrases: {
      attitude: {
        4: { p: ['{S} participe activement et avec beaucoup d’envie.', '{S} montre une très belle curiosité et participe beaucoup.', 'La participation en classe est excellente.', '{S} s’investit pleinement dans toutes les activités.', '{S} apporte beaucoup aux échanges.'], t: ['Participation excellente.', 'Très belle curiosité.'] },
        3: { p: ['{S} participe volontiers en classe.', '{S} écoute avec attention et participe.', 'La participation en classe est régulière.', '{S} s’implique volontiers dans le travail proposé.', '{S} participe avec envie aux activités.', '{S} montre de l’intérêt pour ce qui est proposé.'], t: ['Bonne participation.', 'Écoute attentive.'] },
        2: { p: { b: ['{S} participe, mais pourrait oser prendre la parole plus souvent.', 'L’attention en classe reste encore fragile.'], n: ['La participation en classe reste irrégulière.', '{S} participe de façon irrégulière.'], x: ['{S} doit participer davantage en classe.', 'L’attention en classe est trop souvent dispersée.'] },
          t: { b: ['Participation à encourager.'], n: ['Participation irrégulière.'], x: ['Participation insuffisante.'] } },
        1: { p: { b: ['{S} a encore du mal à entrer dans les activités de la classe.'], n: ['{S} participe très peu en classe.'], x: ['La participation en classe est très insuffisante.', '{S} ne participe presque pas en classe.'] },
          t: { b: ['Participation à construire.'], n: ['Très peu de participation.'], x: ['Participation très insuffisante.'] } },
      },
      comportement: {
        4: { p: ['{S} a un comportement exemplaire, en classe comme en récréation.', 'Le comportement est exemplaire, avec les camarades comme avec les adultes.'], t: ['Comportement exemplaire.'] },
        3: { p: ['{S} respecte les règles de la classe.', '{S} a un bon comportement en classe.', 'Le comportement en classe est adapté et respectueux.'], t: ['Bon comportement.', 'Règles de vie respectées.'] },
        2: { p: { b: ['{S} doit encore apprendre à mieux respecter les règles de la classe.'], n: ['Le respect des règles de vie est parfois difficile.'], x: ['{S} doit mieux respecter les règles de la classe.'] },
          t: { b: ['Règles de vie à mieux respecter.'], n: ['Comportement parfois à reprendre.'], x: ['Comportement à améliorer.'] } },
        1: { p: { b: ['Le respect des règles de vie doit devenir une priorité pour apprendre sereinement.'], n: ['Le comportement pose souvent problème en classe.'], x: ['Le comportement gêne le travail de la classe.', '{S} ne respecte pas les règles de la classe.'] },
          t: { b: ['Comportement à améliorer nettement.'], n: ['Comportement difficile.'], x: ['Comportement inadapté.'] } },
      },
      autonomie: {
        4: { p: ['{S} travaille avec une grande autonomie.', '{S} se met au travail sans attendre et avance avec assurance.'], t: ['Très bonne autonomie.'] },
        3: { p: ['{S} travaille de façon autonome.', '{S} sait se mettre au travail sans aide.', 'L’autonomie dans le travail est bonne.'], t: ['Bonne autonomie.'] },
        2: { p: { b: ['{S} gagne peu à peu en autonomie.'], n: ['{S} a encore souvent besoin d’aide pour se mettre au travail.'], x: ['{S} doit apprendre à travailler sans attendre l’aide de l’adulte.'] },
          t: { b: ['Autonomie en progrès.'], n: ['Autonomie à développer.'], x: ['Manque d’autonomie.'] } },
        1: { p: { b: ['{S} a encore besoin de l’adulte pour avancer dans son travail.'], n: ['L’autonomie dans le travail reste très difficile.'], x: ['{S} ne parvient pas encore à travailler sans aide.'] },
          t: { b: ['Autonomie à construire.'], n: ['Peu d’autonomie.'], x: ['Pas encore d’autonomie.'] } },
      },
      methodo: {
        4: { p: ['{S} présente un travail très soigné.', 'Les cahiers sont très bien tenus.'], t: ['Travail très soigné.'] },
        3: { p: ['{S} prend soin de son travail.', 'Le travail est soigné et bien présenté.'], t: ['Travail soigné.'] },
        2: { p: { b: ['{S} doit prendre plus de soin dans ses cahiers.'], n: ['Le soin et la présentation restent à améliorer.'], x: ['Le travail manque de soin.'] },
          t: { b: ['Soin à améliorer.'], n: ['Présentation à améliorer.'], x: ['Manque de soin.'] } },
        1: { p: { b: ['{S} a besoin d’aide pour soigner et organiser son travail.'], n: ['Le travail est peu soigné.'], x: ['Le travail n’est pas soigné.'] },
          t: { b: ['Soin à construire.'], n: ['Travail peu soigné.'], x: ['Travail non soigné.'] } },
      },
      // ({apsa} : « , notamment en mathématiques », la matière la plus réussie ; jamais aux niveaux 1 et 2, dits par « À consolider ».)
      competences: {
        4: { p: ['{S} a de très bons acquis{apsa}.', 'Les apprentissages sont très bien réussis{apsa}.', '{S} réussit très bien ses apprentissages{apsa}.'], t: ['Très bons acquis{apsa}.', 'Apprentissages très bien réussis{apsa}.'] },
        3: { p: ['{S} a de bons acquis{apsa}.', 'Les apprentissages sont bien en place{apsa}.', '{S} réussit bien ses apprentissages{apsa}.'], t: ['Bons acquis{apsa}.', 'Apprentissages bien en place{apsa}.'] },
        2: { p: { b: ['Les apprentissages sont en bonne voie, mais encore fragiles.', '{S} progresse dans ses apprentissages, encore fragiles.'], n: ['Les acquis restent fragiles.', 'Les apprentissages sont en partie acquis.'], x: ['Les acquis sont encore trop fragiles.'] },
          t: { b: ['Apprentissages en bonne voie.'], n: ['Acquis fragiles.'], x: ['Acquis trop fragiles.'] } },
        1: { p: { b: ['Les apprentissages restent difficiles, mais {s} peut progresser avec de l’aide.'], n: ['Les apprentissages restent difficiles.', '{S} rencontre des difficultés dans ses apprentissages.'], x: ['Les acquis sont très insuffisants.'] },
          t: { b: ['Apprentissages encore difficiles.'], n: ['Apprentissages difficiles.'], x: ['Acquis très insuffisants.'] } },
      },
      // ({faible} : « en français », la matière la plus fragile.)
      consolider: {
        4: { p: ['Les acquis sont solides dans toutes les matières.'], t: ['Acquis solides partout.'] },
        3: { p: ['{S} peut encore progresser{faible}.', 'Des progrès restent possibles{faible}.'], t: ['Progrès possibles{faible}.'] },
        2: { p: { b: ['{S} doit encore consolider ses acquis{faible}.', 'Les acquis restent à consolider{faible}.', '{S} doit encore s’entraîner{faible}.', 'Un travail régulier reste nécessaire{faible}.', 'Des efforts restent à fournir{faible}.'],
          n: ['Les acquis restent fragiles{faible}.', '{S} a encore besoin d’entraînement{faible}.'], x: ['Les acquis sont trop fragiles{faible}.', 'Le niveau reste insuffisant{faible}.'] },
          t: { b: ['À consolider{faible}.'], n: ['Acquis fragiles{faible}.'], x: ['Acquis insuffisants{faible}.'] } },
        1: { p: { b: ['{S} a besoin d’aide{faible} : nous l’accompagnons.'], n: ['{S} rencontre des difficultés{faible}.'], x: ['Les difficultés sont importantes{faible}.'] },
          t: { b: ['Aide nécessaire{faible}.'], n: ['Difficultés{faible}.'], x: ['Grandes difficultés{faible}.'] } },
      },
      moteur: DISCIPLINES.svt.appreciations.phrases.moteur,
      // (Niveau 2, « stable », reste celui de toutes les disciplines.)
      progression: {
        4: { p: ['{S} a fait de très beaux progrès {ce}.', 'Les progrès de {P} sont remarquables {ce}.'], t: ['Très beaux progrès.'] },
        3: { p: ['{S} a progressé {ce}.', 'Les progrès sont réguliers et encourageants.'], t: ['En progrès.', 'Progrès encourageants.'] },
        1: { p: { b: ['Les résultats ont un peu baissé {ce} : il faut garder confiance.'], n: ['Les résultats sont en baisse {ce}.'], x: ['Les résultats sont en net recul {ce}.'] },
          t: { b: ['Résultats en baisse : garder confiance.'], n: ['Résultats en baisse.'], x: ['Net recul des résultats.'] } },
      },
    },
    objectifs: {
      attitude: ['participer davantage en classe', 'oser prendre la parole', 'écouter attentivement les consignes'],
      absences: ['venir à l’école plus régulièrement'],
      comportement: ['mieux respecter les règles de la classe', 'mieux écouter ses camarades et les adultes'],
      autonomie: ['gagner en autonomie', 'se mettre au travail sans attendre'],
      methodo: ['prendre soin de ses cahiers', 'gagner en soin et en organisation', 'prendre le temps de se relire'],
      competences: ['consolider ses acquis', 'apprendre régulièrement ses leçons', 'continuer à s’entraîner chaque jour'],
      consolider: ['continuer à s’entraîner régulièrement', 'reprendre souvent ce qui a été appris'],
      moteur: ['consolider ses acquis', 'apprendre régulièrement ses leçons'],
      progression: ['retrouver de la régularité dans son travail', 'poursuivre ses efforts dans la durée'],
      regularite: ['garder de la régularité dans son travail'],
      haut: ['continuer ainsi', 'garder cette belle motivation', 'poursuivre ses efforts'],
    },
    fiche: { niveauFort: ['Bons acquis', 'maîtrise bien ce qui a été travaillé'], niveauFaible: ['Acquis fragiles', 'consolider ses acquis avec un travail régulier'],
      methodo: ['Méthode', 'gagner en soin et en organisation'], assiduite: ['Assiduité', 'est assidu{e} et travaille avec régularité'] },
  },
};
const avecEcole = () => !!profil().ecole;
const niveauxProposes = () => profil().niveaux || NIVEAUX;

// Discipline du carnet (EPS si rien n'est choisi, ou si le carnet vient d'une version plus récente avec une discipline inconnue ici).
function disciplineActive() {
  let r = null;
  try { r = typeof Donnees === 'object' ? Donnees.get('reglages', 'discipline') : null; } catch { /* carnet pas encore ouvert */ }
  return DISCIPLINES[r?.code] ? r.code : 'eps';
}
const profil = () => DISCIPLINES[disciplineActive()];
// Un mot du vocabulaire de la discipline (celui de l'EPS s'il manque).
const mot = cle => profil().mots[cle] ?? DISCIPLINES.eps.mots[cle] ?? cle;
const motMin = cle => mot(cle).toLocaleLowerCase('fr'); // (au milieu d'une phrase : « leçons », « séances »)
const activitesDiscipline = () => profil().activites;
// « Autre » : évaluation hors activité (investissement, rôles sociaux…) ; jamais citée comme activité dans les appréciations.
const ACTIVITE_AUTRE = 'Autre';
const estActiviteAutre = a => (a || '').trim().toLocaleLowerCase('fr') === 'autre';
const referentielDuNiveau = niveau => profil().referentielParNiveau[niveau] || profil().referentielDefaut;
// Un référentiel est proposé s'il est personnel, ou officiel pour la discipline.
const referentielDeLaDiscipline = r => !!r && (r.perso || profil().referentiels.includes(r.id));
// Codes de saisie de la discipline, et la lettre à taper pour chacun.
const codesDiscipline = () => profil().codes || DISCIPLINES.eps.codes;
const LETTRES_CODES = { ABS: 'A', DISP: 'D', NE: 'NE', BLE: 'B', MAL: 'M', AUT: 'O', NR: 'R' };
// « <b>A</b> absent · <b>R</b> non rendu… » : codes de la discipline (sans « non noté » dans les séances).
const aideCodes = (pourSeances = false) => codesDiscipline().filter(c => !(pourSeances && c === 'NE'))
  .map(c => `<b>${LETTRES_CODES[c]}</b> ${(typeof CODES === 'object' ? CODES[c] : c).toLocaleLowerCase('fr')}`).join(' · ');
const lettresCodes = (pourSeances = false) => codesDiscipline().filter(c => !(pourSeances && c === 'NE')).map(c => LETTRES_CODES[c]).join(', ');
// Code utilisé dans ce carnet : prévu par la discipline, ou ajouté à la main (⚙ Réglages › Notes).
// (Ex. SVT : ni « Blessé » ni « Dispensé », sauf si l'enseignant les réactive.)
const codeDeLaDiscipline = code => codesDiscipline().includes(code)
  || (typeof reglage === 'function' && (reglage('notes').codesAjoutes || []).includes(code));
const motifsAbsence = () => (codeDeLaDiscipline('BLE') ? 'absent, blessé ou malade' : 'absent ou malade');
const motifsSante = () => (codeDeLaDiscipline('BLE') ? 'blessé / malade' : 'malade');
// « oubli de tenue » / « oublis de matériel »…
const oubliTenue = (n = 1) => `oubli${n > 1 ? 's' : ''} ${mot('deTenue')}`;
// Outil proposé : sa famille n'est pas masquée, ni lui ; un outil réservé à certaines disciplines (o.disciplines,
// ex. l'ECE de SVT dans la famille Sciences) n'apparaît que dans celles-ci.
const outilDeLaDiscipline = o => !profil().familleOutilsMasquees.includes(o.famille) && !(profil().outilsMasques || []).includes(o.id)
  && (!o.disciplines || o.disciplines.includes(disciplineActive()));
// Exemple d'un champ d'outil de sciences (profil().exemples), sinon un exemple neutre.
const exempleOutil = (cle, defaut) => profil().exemples?.[cle] ?? defaut;
