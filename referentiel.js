'use strict';
// Référentiels institutionnels EPS : attendus de fin de cycle (collège) et de fin de lycée (voie GT).
// Sources : programmes cycles 3 et 4 (BO spécial n°11 du 26/11/2015, mémos académiques),
// programme d'EPS du lycée GT (BO spécial n°1 du 22/01/2019) et référentiels du bac GT.
// Un attendu est soit un texte (code AFC/AFL numéroté dans l'ordre), soit [code, texte].
const REFERENTIEL = (() => {
  // SVT : chaque élément d'une compétence reçoit un code « C1.2 » (compétence 1, élément 2).
  const num = (k, liste) => liste.map((t, i) => [`${k}.${i + 1}`, t]);
  const brut = {
    cycle3: {
      nom: 'Collège — cycle 3 (6e)', code: 'AFC',
      champs: {
        CA1: ['Produire une performance optimale, mesurable à une échéance donnée', [
          'Réaliser des efforts et enchaîner plusieurs actions motrices dans différentes familles pour aller plus vite, plus longtemps, plus haut, plus loin.',
          'Combiner une course, un saut, un lancer pour faire la meilleure performance cumulée.',
          'Mesurer et quantifier les performances, les enregistrer, les comparer, les classer, les traduire en représentations graphiques.',
          'Assumer les rôles de chronométreur et d’observateur.',
        ]],
        CA2: ['Adapter ses déplacements à des environnements variés', [
          'Réaliser, seul ou à plusieurs, un parcours dans plusieurs environnements inhabituels, en milieu naturel aménagé ou artificiel.',
          'Connaître et respecter les règles de sécurité qui s’appliquent à chaque environnement.',
          'Identifier la personne responsable à alerter ou la procédure en cas de problème.',
          'Valider l’attestation du savoir-nager en sécurité (ASNS).',
        ]],
        CA3: ['S’exprimer devant les autres par une prestation artistique et/ou acrobatique', [
          'Réaliser en petits groupes 2 séquences : une à visée acrobatique destinée à être jugée, une autre à visée artistique destinée à être appréciée et à émouvoir.',
          'Savoir filmer une prestation pour la revoir et la faire évoluer.',
          'Respecter les prestations des autres et accepter de se produire devant les autres.',
        ]],
        CA4: ['Conduire et maîtriser un affrontement collectif ou interindividuel', [
          'En situation aménagée ou à effectif réduit, s’organiser tactiquement pour gagner le duel ou le match en identifiant les situations favorables de marque.',
          'Maintenir un engagement moteur efficace sur tout le temps de jeu prévu.',
          'Respecter les partenaires, les adversaires et l’arbitre.',
          'Assurer différents rôles sociaux (joueur, arbitre, observateur) inhérents à l’activité et à l’organisation de la classe.',
          'Accepter le résultat de la rencontre et être capable de le commenter.',
        ]],
      },
    },
    cycle4: {
      nom: 'Collège — cycle 4 (5e, 4e, 3e)', code: 'AFC',
      champs: {
        CA1: ['Produire une performance optimale, mesurable à une échéance donnée', [
          'Gérer son effort, faire des choix pour réaliser la meilleure performance dans au moins deux familles athlétiques et/ou au moins deux styles de nages.',
          'S’engager dans un programme de préparation individuel ou collectif.',
          'Planifier et réaliser une épreuve combinée.',
          'S’échauffer avant un effort.',
          'Aider ses camarades et assumer différents rôles sociaux (juge d’appel et de déroulement, chronométreur, juge de mesure, organisateur, collecteur de résultats…).',
        ]],
        CA2: ['Adapter ses déplacements à des environnements variés', [
          'Réussir un déplacement planifié dans un milieu naturel aménagé ou artificiellement recréé plus ou moins connu.',
          'Gérer ses ressources pour réaliser en totalité un parcours sécurisé.',
          'Assurer la sécurité de son camarade.',
          'Respecter et faire respecter les règles de sécurité.',
        ]],
        CA3: ['S’exprimer devant les autres par une prestation artistique et/ou acrobatique', [
          'Mobiliser les capacités expressives du corps pour imaginer, composer et interpréter une séquence artistique ou acrobatique.',
          'Participer activement, au sein d’un groupe, à l’élaboration et à la formalisation d’un projet artistique.',
          'Apprécier des prestations en utilisant différents supports d’observation et d’analyse.',
        ]],
        CA4: ['Conduire et maîtriser un affrontement collectif ou interindividuel', [
          'Réaliser des actions décisives en situation favorable afin de faire basculer le rapport de force en sa faveur ou en faveur de son équipe.',
          'Adapter son engagement moteur en fonction de son état physique et du rapport de force.',
          'Être solidaire de ses partenaires et respectueux de son (ses) adversaire(s) et de l’arbitre.',
          'Observer et co-arbitrer.',
          'Accepter le résultat de la rencontre et savoir l’analyser avec objectivité.',
        ]],
      },
    },
    lycee: {
      nom: 'Lycée GT (2nde, 1re, Tle)', code: 'AFL',
      champs: {
        CA1: ['Réaliser une performance motrice maximale mesurable à une échéance donnée', [
          'S’engager pour produire une performance maximale à l’aide de techniques efficaces, en gérant les efforts musculaires et respiratoires nécessaires et en faisant le meilleur compromis entre l’accroissement de vitesse d’exécution et de précision.',
          'S’entraîner, individuellement et collectivement, pour réaliser une performance.',
          'Choisir et assumer les rôles qui permettent un fonctionnement collectif solidaire.',
        ]],
        CA2: ['Adapter son déplacement à des environnements variés et/ou incertains', [
          'S’engager à l’aide d’une motricité spécifique pour réaliser en sécurité et à son meilleur niveau, un itinéraire dans un contexte incertain.',
          'S’entraîner individuellement et collectivement, pour se déplacer de manière efficiente et en toute sécurité.',
          'Coopérer pour réaliser un projet de déplacement, en toute sécurité.',
        ]],
        CA3: ['Réaliser une prestation corporelle destinée à être vue et appréciée', [
          ['AFL1', 'Acrobatique / esthétique : s’engager pour composer et réaliser un enchaînement à visée esthétique ou acrobatique destiné à être jugé, en combinant des formes corporelles codifiées.'],
          ['AFL1', 'Artistique : s’engager pour composer et interpréter une chorégraphie collective, selon un projet artistique en mobilisant une motricité expressive et des procédés de composition.'],
          ['AFL2', 'Se préparer et s’engager, individuellement et collectivement, pour s’exprimer devant un public et susciter des émotions.'],
          ['AFL3', 'Choisir et assumer des rôles au service de la prestation collective.'],
        ]],
        CA4: ['Conduire et maîtriser un affrontement collectif ou interindividuel pour gagner', [
          'S’engager pour gagner une rencontre en faisant des choix techniques et tactiques pertinents au regard de l’analyse du rapport de force.',
          'Se préparer et s’entraîner, individuellement ou collectivement, pour conduire et maîtriser un affrontement collectif ou interindividuel.',
          'Choisir et assumer les rôles qui permettent un fonctionnement collectif solidaire.',
        ]],
        CA5: ['Réaliser et orienter son activité physique pour développer ses ressources et s’entretenir', [
          'S’engager pour obtenir les effets recherchés selon son projet personnel, en faisant des choix de paramètres d’entraînement cohérents avec le thème retenu.',
          'S’entraîner, individuellement ou collectivement, pour développer ses ressources et s’entretenir en fonction des effets recherchés.',
          'Coopérer pour faire progresser.',
        ]],
      },
    },

    // ---------- SVT ----------
    // « Compétences travaillées » des programmes officiels. Une évaluation peut en cocher dans plusieurs compétences
    // à la fois (toutes : true) : les éléments sont proposés tous ensemble, rangés par compétence.
    // Sources : programme de SVT de seconde GT et de première générale (BO spécial n°1 du 22/01/2019) ;
    // programme du cycle 4 (BO spécial n°11 du 26/11/2015).
    svtSeconde: {
      nom: 'SVT — seconde', code: '', toutes: true,
      champs: {
        C1: ['Pratiquer des démarches scientifiques', num('C1', [
          'Formuler et résoudre une question ou un problème scientifique.',
          'Concevoir et mettre en œuvre des stratégies de résolution.',
          'Observer, questionner, formuler une hypothèse, en déduire ses conséquences testables ou vérifiables, expérimenter, raisonner avec rigueur, modéliser. Justifier et expliquer une théorie, un raisonnement, une démonstration.',
          'Interpréter des résultats et en tirer des conclusions.',
          'Comprendre le lien entre les phénomènes naturels et le langage mathématique.',
          'Comprendre qu’un effet peut avoir plusieurs causes.',
          'Savoir distinguer, dans la complexité apparente des phénomènes observables, des éléments et des principes fondamentaux.',
          'Savoir distinguer ce qui relève d’une croyance ou d’une opinion et ce qui constitue un savoir scientifique.',
        ])],
        C2: ['Concevoir, créer, réaliser', num('C2', [
          'Identifier et choisir des notions, des outils et des techniques, ou des modèles simples pour mettre en œuvre une démarche scientifique.',
          'Concevoir et mettre en œuvre un protocole.',
        ])],
        C3: ['Utiliser des outils et mobiliser des méthodes pour apprendre', num('C3', [
          'Apprendre à organiser son travail.',
          'Identifier et choisir les outils et les techniques pour garder trace de ses recherches (à l’oral et à l’écrit).',
          'Recenser, extraire, organiser et exploiter des informations à partir de documents en citant ses sources, à des fins de connaissance et pas seulement d’information.',
          'Coopérer et collaborer dans une démarche de projet.',
        ])],
        C4: ['Communiquer et utiliser le numérique', num('C4', [
          'Communiquer sur ses démarches, ses résultats et ses choix, en argumentant.',
          'Communiquer dans un langage scientifiquement approprié : oral, écrit, graphique, numérique.',
          'Utiliser des outils numériques.',
          'Conduire une recherche d’informations sur internet en lien avec une question ou un problème scientifique, en choisissant des mots-clés pertinents, et en évaluant la fiabilité des sources et la validité des résultats.',
          'Utiliser des logiciels d’acquisition, de simulation et de traitement de données.',
        ])],
        C5: ['Adopter un comportement éthique et responsable', num('C5', [
          'Identifier l’incidence (bénéfices et nuisances) des activités humaines sur l’environnement à différentes échelles.',
          'Fonder ses choix de comportement responsable vis-à-vis de sa santé ou de l’environnement en prenant en compte des arguments scientifiques.',
          'Comprendre les responsabilités individuelle et collective en matière de préservation des ressources de la planète (biodiversité, ressources minérales et ressources énergétiques) et de santé.',
          'Participer à l’élaboration de règles de sécurité et les appliquer au laboratoire et sur le terrain.',
        ])],
      },
    },
    svtLycee: {
      nom: 'SVT — spécialité (1re, Tle)', code: '', toutes: true,
      champs: {
        C1: ['Pratiquer des démarches scientifiques', num('C1', [
          'Formuler et résoudre une question ou un problème scientifique.',
          'Concevoir et mettre en œuvre des stratégies de résolution.',
          'Observer, questionner, formuler une hypothèse, en déduire ses conséquences testables ou vérifiables, expérimenter, raisonner avec rigueur, modéliser, argumenter.',
          'Interpréter des résultats et en tirer des conclusions.',
          'Comprendre le lien entre les phénomènes naturels et le langage mathématique.',
          'Comprendre qu’un effet peut avoir plusieurs causes.',
          'Disséquer la complexité apparente des phénomènes observables en éléments et principes fondamentaux.',
          'Distinguer ce qui relève d’une croyance ou d’une opinion et ce qui constitue un savoir scientifique.',
        ])],
        C2: ['Concevoir, créer, réaliser', num('C2', [
          'Identifier et choisir des notions, des outils et des techniques, ou des modèles simples pour mettre en œuvre une démarche scientifique.',
          'Concevoir et mettre en œuvre un protocole.',
        ])],
        C3: ['Utiliser des outils et mobiliser des méthodes pour apprendre', num('C3', [
          'Apprendre à organiser son travail.',
          'Identifier et choisir les outils et les techniques pour garder trace de ses recherches (à l’oral et à l’écrit).',
          'Recenser, extraire, organiser et exploiter des informations à partir de documents en citant ses sources, à des fins de connaissance et pas seulement d’information.',
          'Coopérer et collaborer dans le cadre de démarches de projet.',
        ])],
        C4: ['Pratiquer des langages', num('C4', [
          'Communiquer sur ses démarches, ses résultats et ses choix, en argumentant.',
          'Communiquer dans un langage scientifiquement approprié : oral, écrit, graphique, numérique.',
          'Utiliser des outils numériques.',
          'Conduire une recherche d’informations sur internet en lien avec une question ou un problème scientifique, en choisissant des mots-clés pertinents, et en évaluant la fiabilité des sources et la validité des résultats.',
          'Utiliser des logiciels d’acquisition, de simulation et de traitement de données.',
        ])],
        C5: ['Adopter un comportement éthique et responsable', num('C5', [
          'Identifier les impacts (bénéfices et nuisances) des activités humaines sur l’environnement à différentes échelles.',
          'Fonder ses choix de comportement responsable vis-à-vis de sa santé ou de l’environnement en prenant en compte des arguments scientifiques.',
          'Comprendre les responsabilités individuelle et collective en matière de préservation des ressources de la planète (biodiversité, ressources minérales et ressources énergétiques) et de santé.',
          'Participer à l’élaboration de règles de sécurité et les appliquer au laboratoire et sur le terrain.',
        ])],
      },
    },
    // Enseignement scientifique (tronc commun de 1re et Tle) : le programme fixe trois « objectifs généraux de formation »
    // rédigés en texte suivi (BO n°25 du 22 juin 2023 pour la 1re). Intitulés A, B, C repris mot pour mot ; chacun est
    // découpé en éléments évaluables, formulés au plus près du texte officiel (B : les pratiques scientifiques qu'il cite).
    ensSci: {
      nom: 'Enseignement scientifique (1re, Tle)', code: '', toutes: true,
      champs: {
        A: ['Comprendre la nature du savoir scientifique et ses méthodes d’élaboration', num('A', [
          'Distinguer le savoir scientifique, issu d’une construction rationnelle, d’une croyance ou d’une opinion.',
          'S’appuyer sur la description et l’analyse de faits, extraits de la réalité ou produits au cours d’expériences, pour expliquer la réalité par des causes matérielles.',
          'Énoncer des hypothèses et en tirer des conséquences selon un processus logique.',
          'Comprendre que le savoir scientifique résulte d’une construction collective, faite d’échanges d’arguments et de controverses, qui se précise avec des faits nouveaux.',
        ])],
        B: ['Identifier et mettre en œuvre des pratiques scientifiques', num('B', [
          'Observer, décrire, mesurer, quantifier.',
          'Calculer, analyser.',
          'Imaginer, proposer, tester.',
          'Modéliser, simuler.',
          'Raisonner, expliquer.',
          'Créer des scénarios pour envisager des futurs possibles ou remonter dans le passé.',
          'Argumenter à l’oral : préciser sa pensée et expliciter son raisonnement de manière à convaincre.',
          'Expliciter la pratique scientifique mise en œuvre et prendre conscience de sa nature.',
        ])],
        C: ['Identifier et comprendre les effets de la science sur les sociétés et sur l’environnement', num('C', [
          'Identifier les effets de la science et de ses applications technologiques sur les sociétés (alimentation, santé, communications, intelligence artificielle, maîtrise des risques…).',
          'Distinguer l’approche scientifique d’autres approches (économiques, éthiques…) dans une prise de décision.',
          'Comprendre les effets des activités humaines sur l’environnement et les moyens mis en œuvre pour en limiter les conséquences.',
        ])],
      },
    },
    svtCycle4: {
      nom: 'SVT — collège, cycle 4 (5e, 4e, 3e)', code: '', toutes: true,
      champs: {
        C1: ['Pratiquer des démarches scientifiques', num('C1', [
          'Formuler une question ou un problème scientifique.',
          'Proposer une ou des hypothèses pour résoudre un problème ou une question. Concevoir des expériences pour la ou les tester.',
          'Utiliser des instruments d’observation, de mesures et des techniques de préparation et de collecte.',
          'Interpréter des résultats et en tirer des conclusions.',
          'Communiquer sur ses démarches, ses résultats et ses choix, en argumentant.',
          'Identifier et choisir des notions, des outils et des techniques, ou des modèles simples pour mettre en œuvre une démarche scientifique.',
        ])],
        C2: ['Concevoir, créer, réaliser', num('C2', ['Concevoir et mettre en œuvre un protocole expérimental.'])],
        C3: ['Utiliser des outils et mobiliser des méthodes pour apprendre', num('C3', [
          'Apprendre à organiser son travail (par ex. pour mettre en œuvre un protocole expérimental).',
          'Identifier et choisir les outils et les techniques pour garder trace de ses recherches (à l’oral et à l’écrit).',
        ])],
        C4: ['Pratiquer des langages', num('C4', [
          'Lire et exploiter des données présentées sous différentes formes : tableaux, graphiques, diagrammes, dessins, conclusions de recherches, cartes heuristiques, etc.',
          'Représenter des données sous différentes formes, passer d’une représentation à une autre et choisir celle qui est adaptée à la situation de travail.',
        ])],
        C5: ['Utiliser des outils numériques', num('C5', [
          'Conduire une recherche d’informations sur internet pour répondre à une question ou un problème scientifique, en choisissant des mots-clés pertinents, et en évaluant la fiabilité des sources et la validité des résultats.',
          'Utiliser des logiciels d’acquisition de données, de simulation et des bases de données.',
        ])],
        C6: ['Adopter un comportement éthique et responsable', num('C6', [
          'Identifier les impacts (bénéfices et nuisances) des activités humaines sur l’environnement à différentes échelles.',
          'Fonder ses choix de comportement responsable vis-à-vis de sa santé ou de l’environnement sur des arguments scientifiques.',
          'Comprendre les responsabilités individuelle et collective en matière de préservation des ressources de la planète (biodiversité, ressources minérales et ressources énergétiques) et de santé.',
          'Participer à l’élaboration de règles de sécurité et les appliquer au laboratoire et sur le terrain.',
          'Distinguer ce qui relève d’une croyance ou d’une idée et ce qui constitue un savoir scientifique.',
        ])],
        C7: ['Se situer dans l’espace et dans le temps', num('C7', [
          'Situer l’espèce humaine dans l’évolution des espèces.',
          'Appréhender différentes échelles de temps géologique et biologique (ex : histoire de la Terre ; apparition de la vie, évolution et extinction des espèces vivantes…).',
          'Appréhender différentes échelles spatiales d’un même phénomène / d’une même fonction (ex : nutrition : niveau de l’organisme, niveau des organes et niveau cellulaire).',
          'Identifier par l’histoire des sciences et des techniques comment se construit un savoir scientifique.',
        ])],
      },
      // Domaines du socle de chaque groupe de compétences (tableau du programme, BO).
      socle: { C1: ['D4', 'D2', 'D1'], C2: ['D4'], C3: ['D2'], C4: ['D1', 'D4'], C5: ['D2'], C6: ['D3', 'D4', 'D5'], C7: ['D5', 'D4'] },
    },
    // Sciences et technologie, 6e (cycle 3) : programme du BO n° 25 du 22 juin 2023, compétences travaillées.
    // École élémentaire : domaines des bilans périodiques du modèle national de livret scolaire (cycles 2 et 3).
    // Cycle 2 : « Questionner le monde » laisse la place à l'histoire-géographie (BO n° 22 du 28/05/2026) et aux sciences et technologie
    // (BO n° 24 du 11/06/2026) : CP à la rentrée 2026, CE1 et CE2 à la rentrée 2027 (calendrier Eduscol 07.2026) ; voir champVisibleEcole (ecole.js).
    ecoleCycle2: {
      nom: 'École — cycle 2 (CP, CE1, CE2)', code: '',
      champs: {
        FR: ['Français', [['Oral', 'Langage oral'], ['Lecture', 'Lecture et compréhension de l’écrit'], ['Écriture', 'Écriture'], ['Langue', 'Étude de la langue (vocabulaire, orthographe, grammaire)']]],
        MA: ['Mathématiques', [['Nombres', 'Nombres et calcul'], ['Mesures', 'Grandeurs et mesures'], ['Espace', 'Espace et géométrie']]],
        EPS: ['Éducation physique et sportive', [['EPS', 'Éducation physique et sportive']]],
        LV: ['Langue vivante', [['Oral LV', 'Écouter et parler'], ['Écrit LV', 'Lire et écrire']]],
        ART: ['Enseignements artistiques', [['Arts', 'Enseignements artistiques']]],
        QLM: ['Questionner le monde', [['QLM', 'Questionner le monde']]],
        HG: ['Histoire et géographie', [['Hist.-géo', 'Histoire et géographie']]],
        ST: ['Sciences et technologie', [['Sciences', 'Sciences et technologie']]],
        EMC: ['Enseignement moral et civique', [['EMC', 'Enseignement moral et civique']]],
      },
    },
    ecoleCycle3: {
      nom: 'École — cycle 3 (CM1, CM2)', code: '',
      champs: {
        FR: ['Français', [['Oral', 'Langage oral'], ['Lecture', 'Lecture et compréhension de l’écrit'], ['Écriture', 'Écriture'], ['Langue', 'Étude de la langue (grammaire, orthographe, lexique)']]],
        MA: ['Mathématiques', [['Nombres', 'Nombres et calcul'], ['Mesures', 'Grandeurs et mesures'], ['Espace', 'Espace et géométrie']]],
        EPS: ['Éducation physique et sportive', [['EPS', 'Éducation physique et sportive']]],
        LV: ['Langue vivante', [['Oral LV', 'Écouter et parler'], ['Écrit LV', 'Lire et écrire']]],
        ART: ['Enseignements artistiques', [['Arts pl.', 'Arts plastiques et visuels'], ['Musique', 'Éducation musicale'], ['Hist. arts', 'Histoire des arts']]],
        HG: ['Histoire et géographie', [['Histoire', 'Histoire'], ['Géo', 'Géographie']]],
        ST: ['Sciences et technologie', [['Sciences', 'Sciences et technologie']]],
        EMC: ['Enseignement moral et civique', [['EMC', 'Enseignement moral et civique']]],
      },
    },
    sciTechCycle3: {
      nom: 'Sciences et technologie — 6e (cycle 3)', code: '', toutes: true,
      champs: {
        C1: ['Pratiquer des démarches scientifiques et technologiques', num('C1', [
          'Formuler une question ou un problème scientifique ou technologique.',
          'Formuler des hypothèses fondées et qui peuvent être éprouvées.',
          'Concevoir et mettre en œuvre des expériences ou d’autres stratégies de résolution pour tester ces hypothèses.',
          'Proposer et/ou suivre un protocole expérimental.',
          'Participer à l’élaboration et à la conduite d’un projet.',
          'Utiliser des instruments d’observation, de mesure, des techniques de préparation, de collecte.',
          'Exploiter des documents de natures variées et évaluer leur fiabilité.',
          'Modéliser des phénomènes naturels.',
          'Étudier les phénomènes naturels en mobilisant des grandeurs physiques et en réalisant des calculs.',
          'Interpréter des résultats de façon raisonnée et en tirer des conclusions en mobilisant des arguments scientifiques.',
          'Communiquer sur les démarches, les résultats et les choix en argumentant.',
        ])],
        C2: ['Concevoir, créer, réaliser', num('C2', [
          'Imaginer un objet technique en réponse à un besoin.',
          'Associer des solutions technologiques à des fonctions techniques.',
          'Concevoir et réaliser une maquette pour modéliser un phénomène naturel ou un objet technique.',
        ])],
        C3: ['Pratiquer des langages', num('C3', [
          'Rendre compte de ses activités en utilisant un vocabulaire précis et des formes langagières spécifiques des sciences et des techniques.',
          'Exploiter un document constitué de divers supports (texte, schéma, graphique, tableau, algorithme simple, carte heuristique).',
          'Utiliser différents modes de représentation (schéma, dessin, croquis, tableau, graphique, texte, etc.) et passer d’une représentation à une autre.',
          'Expliquer un phénomène à l’oral et à l’écrit.',
        ])],
        C4: ['Mobiliser des outils numériques', num('C4', [
          'Utiliser des outils numériques pour : communiquer des résultats ; faire des recherches ; traiter des données ; simuler des phénomènes.',
          'Appliquer les principes de l’algorithmique et de la programmation par blocs pour écrire ou comprendre un code simple.',
          'Modifier ou paramétrer le fonctionnement d’un objet communicant.',
        ])],
        C5: ['Adopter un comportement éthique et responsable', num('C5', [
          'Relier des connaissances acquises en sciences et technologie à des questions de santé, de sécurité et d’environnement.',
          'Comprendre et expliquer des décisions collectives et responsables.',
        ])],
        C6: ['Se situer dans l’espace et dans le temps', num('C6', [
          'Maîtriser les notions d’échelles spatiale et temporelle et en citer quelques ordres de grandeur caractéristiques.',
          'Identifier comment se construit un savoir scientifique en lien avec un contexte historique, géographique, économique et culturel.',
        ])],
        C7: ['Faire preuve d’esprit critique', num('C7', [
          'Identifier des sources d’informations fiables.',
          'Vérifier l’existence de preuves et en évaluer la qualité.',
          'Évaluer la pertinence des arguments et/ou identifier des arguments fallacieux.',
          'Distinguer ce qui relève d’une croyance de ce qui constitue un savoir scientifique.',
        ])],
      },
      socle: { C1: ['D2', 'D4'], C2: ['D4'], C3: ['D1'], C4: ['D2'], C5: ['D3', 'D5'], C6: ['D5'], C7: ['D2', 'D4'] },
    },

    // ---------- Physique-chimie ----------
    // Lycée : « Les compétences travaillées dans le cadre de la démarche scientifique », tableau identique en seconde,
    // première et terminale (BO spécial n°1 du 22/01/2019 ; BO spécial n°8 du 25/07/2019) : un seul référentiel.
    // Codes APP, ANA, RÉA, VAL, COM comme dans les grilles d'ECE. (Communiquer : « À l’écrit comme à l’oral » ajouté à chaque item.)
    pcLycee: {
      nom: 'Physique-chimie — lycée (2nde, 1re, Tle)', code: '', toutes: true,
      champs: {
        APP: ['S’approprier', num('APP', [
          'Énoncer une problématique.',
          'Rechercher et organiser l’information en lien avec la problématique étudiée.',
          'Représenter la situation par un schéma.',
        ])],
        ANA: ['Analyser / Raisonner', num('ANA', [
          'Formuler des hypothèses.',
          'Proposer une stratégie de résolution.',
          'Planifier des tâches.',
          'Évaluer des ordres de grandeur.',
          'Choisir un modèle ou des lois pertinentes.',
          'Choisir, élaborer, justifier un protocole.',
          'Faire des prévisions à l’aide d’un modèle.',
          'Procéder à des analogies.',
        ])],
        REA: ['Réaliser', num('REA', [
          'Mettre en œuvre les étapes d’une démarche.',
          'Utiliser un modèle.',
          'Effectuer des procédures courantes (calculs, représentations, collectes de données, etc.).',
          'Mettre en œuvre un protocole expérimental en respectant les règles de sécurité.',
        ])],
        VAL: ['Valider', num('VAL', [
          'Faire preuve d’esprit critique, procéder à des tests de vraisemblance.',
          'Identifier des sources d’erreur, estimer une incertitude, comparer à une valeur de référence.',
          'Confronter un modèle à des résultats expérimentaux.',
          'Proposer d’éventuelles améliorations de la démarche ou du modèle.',
        ])],
        COM: ['Communiquer', num('COM', [
          'À l’écrit comme à l’oral : présenter une démarche de manière argumentée, synthétique et cohérente.',
          'À l’écrit comme à l’oral : utiliser un vocabulaire adapté et choisir des modes de représentation appropriés.',
          'À l’écrit comme à l’oral : échanger entre pairs.',
        ])],
      },
    },
    // Collège : compétences travaillées du programme du cycle 4 (BO n°31 du 30/07/2020), avec les domaines du socle.
    pcCycle4: {
      nom: 'Physique-chimie — collège, cycle 4 (5e, 4e, 3e)', code: '', toutes: true,
      champs: {
        C1: ['Pratiquer des démarches scientifiques', num('C1', [
          'Identifier des questions de nature scientifique.',
          'Proposer une ou des hypothèses pour répondre à une question scientifique. Concevoir une expérience pour la ou les tester.',
          'Mesurer des grandeurs physiques de manière directe ou indirecte.',
          'Interpréter des résultats expérimentaux, en tirer des conclusions et les communiquer en argumentant.',
          'Développer des modèles simples pour expliquer des faits d’observations et mettre en œuvre des démarches propres aux sciences.',
        ])],
        C2: ['Concevoir, créer, réaliser', num('C2', ['Concevoir et réaliser un dispositif de mesure ou d’observation.'])],
        C3: ['S’approprier des outils et des méthodes', num('C3', [
          'Effectuer des recherches bibliographiques.',
          'Utiliser des outils numériques pour mutualiser des informations sur un sujet scientifique.',
          'Planifier une tâche expérimentale, organiser son espace de travail, garder des traces des étapes suivies et des résultats obtenus.',
        ])],
        C4: ['Pratiquer des langages', num('C4', [
          'Lire et comprendre des documents scientifiques.',
          'Utiliser la langue française, à l’écrit comme à l’oral, en cultivant précision, richesse de vocabulaire et syntaxe pour rendre compte des observations, expériences, hypothèses et conclusions.',
          'S’exprimer à l’oral lors d’un débat scientifique.',
          'Passer d’une forme de langage scientifique à une autre.',
        ])],
        C5: ['Mobiliser des outils numériques', num('C5', [
          'Utiliser des outils d’acquisition et de traitement de données, de simulations et de modèles numériques.',
          'Produire des documents scientifiques grâce à des outils numériques, en utilisant l’argumentation et le vocabulaire spécifique à la physique et à la chimie.',
        ])],
        C6: ['Adopter un comportement éthique et responsable', num('C6', [
          'Expliquer les fondements des règles de sécurité en chimie, électricité, optique et acoustique.',
          'Réinvestir ses connaissances, notamment celles sur les ressources et l’énergie, pour agir de façon responsable et respectueuse de l’environnement.',
          'S’impliquer dans un projet ayant une dimension citoyenne.',
        ])],
        C7: ['Se situer dans l’espace et dans le temps', num('C7', [
          'Expliquer, par l’histoire des sciences et des techniques, comment les sciences évoluent et influencent la société et l’environnement.',
          'Identifier les différentes échelles de structuration de l’Univers.',
        ])],
      },
      socle: { C1: ['D4'], C2: ['D4', 'D5'], C3: ['D2'], C4: ['D1'], C5: ['D2'], C6: ['D3', 'D5'], C7: ['D5'] },
    },

    // ---------- Anglais ----------
    // Programme 2025 (BO n° 22 du 29/05/2025, annexes 3 et 4) : en 6e et en seconde depuis 2025, en 5e, 1re et Tle à la rentrée 2026,
    // en 4e en 2027, en 3e en 2028. Un référentiel par classe : les trois blocs d'activités langagières du programme, et pour chacun
    // « Ce que sait faire l'élève » aux deux niveaux du CECRL visés (LVB puis LVA), phrase par phrase, niveau en tête (« A1+ : … »).
    // (Les niveaux de la LVC du lycée ne sont pas repris.) Ne jamais changer un code publié (des évaluations s'y rattachent).
    ang6e: {
      nom: 'Anglais — 6e (programme 2025)', code: '', toutes: true,
      champs: {
        C: ['Compréhension de l’oral et de l’écrit', [
          ['C1', 'A1 : Il peut comprendre des expressions isolées dans des histoires, des conversations et des énoncés très simples, courts et concrets à propos de sujets familiers et quotidiens, ainsi que suivre des consignes et des instructions habituelles, à condition, en compréhension de l’oral, que le débit soit lent et que l’information soit claire.'],
          ['C2', 'A1+ : Il peut comprendre et relier à un titre ou à un thème des expressions isolées dans des énoncés très simples, courts et concrets à propos de sujets familiers et quotidiens, ainsi que suivre des consignes et des instructions en situation prévisible à condition, en compréhension de l’oral, que le débit soit lent.'],
        ]],
        E: ['Expression orale et écrite', [
          ['E1', 'A1 : Il peut utiliser des expressions et des phrases simples isolées, décrire des personnes ou des personnages, des lieux et des objets de son environnement familier, exprimer ses gouts, raconter très brièvement des évènements ou des expériences grâce à un répertoire mémorisé, écrire sous la dictée des phrases très simples ou compléter un questionnaire, prononcer un répertoire d’expressions de manière compréhensible et lire de manière expressive un texte bref préparé.'],
          ['E2', 'A1+ : Il peut décrire brièvement des personnes ou des personnages, des lieux et des objets de son environnement familier en coordonnant des éléments simples ou en commençant à les organiser en suivant un modèle ou une trame connus.'],
          ['E3', 'A1+ : Il peut exprimer ses gouts ou ses souhaits de manière simple, raconter brièvement des évènements ou des expériences grâce à un répertoire mémorisé ainsi que paraphraser, imiter et reprendre à son compte des phrases simples avec une aide éventuelle.'],
        ]],
        I: ['Interaction orale et écrite, médiation', [
          ['I1', 'A1 : Il peut interagir de façon simple, sous réserve de répétitions, d’un débit lent, de reformulations et de corrections.'],
          ['I2', 'A1 : Il peut répondre à des questions simples et en poser, réagir à des affirmations simples et en émettre sur des sujets très concrets, familiers et prévisibles.'],
          ['I3', 'A1 : Il peut utiliser des expressions élémentaires de salutation et de congé.'],
          ['I4', 'A1 : Il peut transmettre des informations simples et prévisibles d’un intérêt immédiat, données dans des textes courts et simples.'],
          ['I5', 'A1+ : Il peut interagir de façon stéréotypée dans des situations répétées.'],
          ['I6', 'A1+ : Il peut répondre à des questions simples et en poser, s’appuyer sur les réactions de son interlocuteur pour faire part de ses sentiments sur des sujets très concrets, familiers et prévisibles.'],
          ['I7', 'A1+ : Il peut engager et clore une conversation de manière adaptée à son interlocuteur.'],
          ['I8', 'A1+ : Il peut identifier une difficulté de compréhension d’ordre culturel et la signaler, faciliter la coopération en vérifiant si la compréhension est effective, demander de l’aide ou signaler le besoin d’aide d’autrui.'],
        ]],
      },
    },
    ang5e: {
      nom: 'Anglais — 5e (programme 2025)', code: '', toutes: true,
      champs: {
        C: ['Compréhension de l’oral et de l’écrit', [
          ['C1', 'A1+ : Il peut comprendre et relier à un titre ou à un thème des expressions isolées dans des énoncés très simples, courts et concrets à propos de sujets familiers et quotidiens.'],
          ['C2', 'A1+ : Il peut suivre des consignes et instructions en situation prévisible à condition, en compréhension de l’oral, que le débit soit lent.'],
          ['C3', 'A2 : Il peut comprendre et repérer des informations simples, relevant de situations prévisibles, exprimées dans une langue usuelle, à l’aide d’expressions connues, dans des textes, des histoires, ou des conversations.'],
          ['C4', 'A2 : Il peut suivre les points essentiels de consignes et d’instructions à condition, en compréhension de l’oral, que la diction soit claire, bien articulée et lente.'],
        ]],
        E: ['Expression orale et écrite', [
          ['E1', 'A1+ : Il peut décrire brièvement des personnes ou des personnages, des lieux et des objets de son environnement familier en coordonnant des éléments simples ou en commençant à les organiser en suivant un modèle ou une trame connus.'],
          ['E2', 'A1+ : Il peut exprimer ses gouts ou ses souhaits de manière simple, raconter brièvement des évènements ou des expériences grâce à un répertoire mémorisé ainsi que paraphraser, imiter et reprendre à son compte des phrases simples avec une aide éventuelle.'],
          ['E3', 'A2 : Il peut décrire des activités quotidiennes, des personnes et des lieux, ou parler brièvement de ses projets dans un futur proche en utilisant un vocabulaire de tous les jours et des expressions élémentaires avec des connecteurs simples.'],
          ['E4', 'A2 : Il peut dire ce qu’il aime ou n’aime pas faire, ou donner ses impressions et son opinion sur des sujets d’intérêt personnel.'],
          ['E5', 'A2 : Il peut écrire le début d’une histoire ou en continuer une, à condition de pouvoir consulter un dictionnaire et des ouvrages de référence.'],
        ]],
        I: ['Interaction orale et écrite, médiation', [
          ['I1', 'A1+ : Il peut interagir de façon stéréotypée dans des situations répétées.'],
          ['I2', 'A1+ : Il peut répondre à des questions simples et en poser, s’appuyer sur les réactions de son interlocuteur pour faire part de ses sentiments sur des sujets très concrets, familiers et prévisibles.'],
          ['I3', 'A1+ : Il peut engager et clore une conversation de manière adaptée à son interlocuteur.'],
          ['I4', 'A1+ : Il peut identifier une difficulté de compréhension d’ordre culturel et la signaler, faciliter la coopération en vérifiant si la compréhension est effective, demander de l’aide ou signaler le besoin d’aide d’autrui.'],
          ['I5', 'A2 : Il peut communiquer dans le cadre d’une tâche simple et courante ne demandant qu’un échange d’information simple et direct sur des sujets familiers.'],
          ['I6', 'A2 : Il peut participer à des échanges de type social très courts, mais sa capacité à soutenir une conversation dépend fortement de l’aide que l’interlocuteur peut lui apporter (il est rarement capable de comprendre suffisamment pour alimenter volontairement la conversation).'],
          ['I7', 'A2 : Il peut reconnaitre les difficultés et indiquer en langage simple la nature apparente d’un problème.'],
          ['I8', 'A2 : Il peut transmettre les points principaux de conversations ou de textes sur des sujets d’intérêt immédiat à condition qu’ils soient exprimés clairement et en langage simple.'],
        ]],
      },
    },
    ang4e: {
      nom: 'Anglais — 4e (programme 2025, en 4e à la rentrée 2027)', code: '', toutes: true,
      champs: {
        C: ['Compréhension de l’oral et de l’écrit', [
          ['C1', 'A1+ : Il peut comprendre et relier à un titre ou à un thème des expressions isolées dans des énoncés très simples, courts et concrets à propos de sujets familiers et quotidiens, ainsi suivre des consignes et des instructions en situation prévisible à condition, en compréhension de l’oral, que le débit soit lent.'],
          ['C2', 'A2+ : Il peut repérer et comprendre les informations principales relevant de situations prévisibles ou de sujets familiers, exprimées dans un vocabulaire fréquent dans une gamme variée de textes, ainsi que dans des conversations ou des émissions, à condition, en compréhension de l’oral, que le propos soit clair et lent.'],
        ]],
        E: ['Expression orale et écrite', [
          ['E1', 'A1+ : Il peut décrire brièvement des personnes ou personnages, lieux et objets de son environnement familier en coordonnant des éléments simples ou en commençant à les organiser en suivant un modèle ou une trame connus.'],
          ['E2', 'A1+ : Il peut exprimer ses gouts ou ses souhaits de manière simple, raconter brièvement des évènements ou des expériences grâce à un répertoire mémorisé ainsi que paraphraser, imiter et reprendre à son compte des phrases simples avec une aide éventuelle.'],
          ['E3', 'A2+ : Il peut présenter ou décrire des aspects de son environnement quotidien tels que les gens, les lieux, des projets, des habitudes et occupations journalières, des activités passées et des expériences personnelles.'],
          ['E4', 'A2+ : Il peut donner des explications pour justifier pourquoi une chose lui plaît ou lui déplaît, et indiquer ses préférences en faisant des comparaisons de façon simple et directe.'],
        ]],
        I: ['Interaction orale et écrite, médiation', [
          ['I1', 'A1+ : Il peut interagir de façon stéréotypée dans des situations répétées.'],
          ['I2', 'A1+ : Il peut répondre à des questions simples et en poser, s’appuyer sur les réactions de son interlocuteur pour faire part de ses sentiments sur des sujets très concrets, familiers et prévisibles.'],
          ['I3', 'A1+ : Il peut engager et clore une conversation de manière adaptée à son interlocuteur.'],
          ['I4', 'A1+ : Il peut identifier une difficulté de compréhension d’ordre culturel et la signaler, faciliter la coopération en vérifiant si la compréhension est effective, demander de l’aide ou signaler le besoin d’aide d’autrui.'],
          ['I5', 'A2+ : Il peut interagir avec une aisance suffisante dans des situations bien structurées ou prévisibles.'],
          ['I6', 'A2+ : Il peut faire face à des échanges courants ou sur des thématiques connues sans effort excessif.'],
          ['I7', 'A2+ : Il peut poser des questions, répondre à des questions et échanger des idées et des renseignements sur des sujets familiers dans des situations familières et prévisibles.'],
          ['I8', 'A2+ : Il peut relater des informations pertinentes présentes dans des textes informatifs bien structurés, assez courts et simples, à condition qu’elles portent sur des sujets familiers et prévisibles.'],
        ]],
      },
    },
    ang3e: {
      nom: 'Anglais — 3e (programme 2025, en 3e à la rentrée 2028)', code: '', toutes: true,
      champs: {
        C: ['Compréhension de l’oral et de l’écrit', [
          ['C1', 'A2 : Il peut comprendre et repérer des informations simples, relevant de situations prévisibles, exprimées dans une langue usuelle, à l’aide d’expressions connues, dans des textes, histoires, ou conversations ; il peut suivre les points essentiels de consignes et instructions à condition, en compréhension de l’oral, que la diction soit claire, bien articulée et lente.'],
          ['C2', 'B1 : S’agissant de sujets familiers, il peut comprendre les points principaux et des éléments descriptifs dans des textes factuels rédigés dans un langage courant, ainsi que des interventions dans une langue claire et standard.'],
          ['C3', 'B1 : Il peut comprendre les points principaux de bulletins d’information radiophoniques, ou de programmes télévisés sur des sujets familiers si le débit est assez lent et la langue relativement articulée ainsi que suivre de nombreux films dans lesquels l’histoire repose largement sur l’action et sur l’image et où la langue est claire et directe.'],
          ['C4', 'B1 : Il peut suivre l’intrigue de récits, de romans simples et de bandes dessinées si le scénario est clair et linéaire, et à condition de pouvoir utiliser un dictionnaire.'],
        ]],
        E: ['Expression orale et écrite', [
          ['E1', 'A2 : Il peut décrire des activités quotidiennes, des personnes et des lieux, ou parler brièvement de ses projets dans un futur proche en utilisant un vocabulaire de tous les jours et des expressions simples avec des connecteurs simples.'],
          ['E2', 'A2 : Il peut dire ce qu’il aime ou n’aime pas faire, ou donner ses impressions et son opinion sur des sujets d’intérêt personnel.'],
          ['E3', 'A2 : Il peut écrire le début d’une histoire ou en continuer une, à condition de pouvoir consulter un dictionnaire et des ouvrages de référence.'],
          ['E4', 'B1 : Il peut raconter une histoire, décrire un évènement et exprimer clairement ses sentiments par rapport à quelque chose qu’il a vécu et expliquer pourquoi il ressent ces sentiments.'],
          ['E5', 'B1 : Il peut faire un exposé préparé ou une description détaillée non complexe sur un sujet familier qui soit assez clair pour être suivi sans difficulté la plupart du temps.'],
          ['E6', 'B1 : Il peut donner des raisons simples pour justifier un point de vue, par exemple pour rédiger une critique sur un film, un livre ou un programme télévisé, en utilisant des structures simples et un vocabulaire peu étendu.'],
        ]],
        I: ['Interaction orale et écrite, médiation', [
          ['I1', 'A2 : Il peut communiquer dans le cadre d’une tâche simple et courante ne demandant qu’un échange d’information simple et direct sur des sujets familiers.'],
          ['I2', 'A2 : Il peut participer à des échanges de type social très courts, mais sa capacité à soutenir une conversation dépend fortement de l’aide que l’interlocuteur peut lui apporter ; il est rarement capable de comprendre suffisamment pour alimenter volontairement la conversation.'],
          ['I3', 'A2 : Il peut reconnaitre les difficultés et indiquer en langage simple la nature apparente d’un problème.'],
          ['I4', 'A2 : Il peut transmettre les points principaux de conversations ou de textes sur des sujets d’intérêt immédiat à condition qu’ils soient exprimés clairement et en langage simple.'],
          ['I5', 'B1 : Il peut aborder une conversation en langue standard clairement articulée, sur un sujet familier, bien qu’il lui soit parfois nécessaire de faire répéter certains mots ou expressions et même s’il peut parfois être difficile à suivre lorsqu’il essaie de formuler exactement ce qu’il aimerait dire (expression de sentiments, comparaison, opposition).'],
          ['I6', 'B1 : Il peut prendre part à des conversations simples de façon prolongée tout en prenant quelques initiatives, mais en restant très dépendant de l’interlocuteur.'],
          ['I7', 'B1 : Il peut résumer (en langue Y), l’information et les arguments issus de textes, dossiers, etc. (en langue X), sur des sujets familiers.'],
          ['I8', 'B1 : Il peut rassembler des éléments d’information de sources diverses (en langue X) et les résumer pour quelqu’un d’autre (en langue Y).'],
          ['I9', 'B1 : Il peut donner des consignes simples et claires pour organiser une activité et poser des questions pour amener les personnes à clarifier leur raisonnement.'],
          ['I10', 'B1 : Il peut montrer sa compréhension des problèmes clés dans un différend sur un sujet qui lui est familier et adresser des demandes simples pour obtenir confirmation ou clarification.'],
        ]],
      },
    },
    ang2nde: {
      nom: 'Anglais — seconde (programme 2025)', code: '', toutes: true,
      champs: {
        C: ['Compréhension de l’oral et de l’écrit', [
          ['C1', 'A2+ : Il peut repérer et comprendre les informations principales relevant de situations prévisibles ou de sujets familiers, exprimées dans un vocabulaire fréquent dans une gamme variée de textes, ainsi que dans des conversations ou émissions, à condition, en compréhension de l’oral, que le propos soit clair et lent.'],
          ['C2', 'B1+ : S’agissant de sujets familiers, il peut suivre une présentation et y distinguer les idées principales des détails qui s’y rapportent ainsi que comprendre l’information contenue dans la plupart des documents enregistrés ou radiodiffusés d’intérêt courant, à condition que la langue soit standard et clairement structurée.'],
          ['C3', 'B1+ : Il peut comprendre des textes factuels ou courts sur des sujets familiers ou d’intérêt courant dans lesquels les gens donnent leur point de vue, lire dans des journaux et des magazines des comptes rendus de films, de livres, etc., qui ont été écrits pour un large public et en comprendre les points principaux.'],
          ['C4', 'B1+ : Il peut identifier le schéma argumentatif suivi sans en comprendre nécessairement le détail.'],
        ]],
        E: ['Expression orale et écrite', [
          ['E1', 'A2+ : Il peut présenter ou décrire des aspects de son environnement quotidien, tels que les gens, les lieux, des projets, des habitudes et occupations journalières, des activités passées et des expériences personnelles.'],
          ['E2', 'A2+ : Il peut donner des explications pour justifier pourquoi une chose lui plaît ou lui déplaît, et indiquer ses préférences en faisant des comparaisons de façon simple et directe.'],
          ['E3', 'B1+ : Il peut développer une histoire, décrire assez précisément un évènement, exprimer clairement ses sentiments par rapport à quelque chose qu’il a vécu et expliquer pourquoi il ressent ces sentiments.'],
          ['E4', 'B1+ : Il peut suffisamment bien développer une argumentation pour être compris sans difficulté la plupart du temps en donnant des raisons simples pour justifier un point de vue sur un sujet familier.'],
          ['E5', 'B1+ : Il peut rédiger une critique ou un compte rendu structuré sur un film, un livre ou un programme télévisé, en utilisant une large gamme de structures adaptées et un vocabulaire assez étendu.'],
        ]],
        I: ['Interaction orale et écrite, médiation', [
          ['I1', 'A2+ : Il peut interagir avec une aisance raisonnable dans des situations bien structurées ou prévisibles.'],
          ['I2', 'A2+ : Il peut faire face à des échanges courants ou sur des thématiques connues sans effort excessif ; il peut poser des questions, répondre à des questions et échanger des idées et des renseignements sur des sujets familiers dans des situations familières et prévisibles.'],
          ['I3', 'A2+ : Il peut transmettre des informations pertinentes présentes dans des textes informatifs bien structurés, assez courts et simples, à condition qu’elles portent sur des sujets familiers et prévisibles.'],
          ['I4', 'B1+ : Il peut démarrer une conversation sur des sujets familiers et aider à la poursuivre en posant des questions assez spontanées sur une expérience ou un évènement particulier, et exprimer ses réactions et son opinion.'],
          ['I5', 'B1+ : Il peut soutenir des conversations relativement longues sur des sujets d’intérêt général, à condition que l’interlocuteur fasse un effort pour faciliter la compréhension.'],
          ['I6', 'B1+ : Il peut résumer (en langue Y), l’information et les arguments contenus dans des textes (en langue X), sur des sujets d’ordre général ou personnel.'],
          ['I7', 'B1+ : Il peut résumer (en langue Y) un court récit ou un article, un discours, une discussion, un entretien ou un reportage (en langue X) et répondre à des questions portant sur des détails.'],
          ['I8', 'B1+ : Il peut expliquer les différents rôles des participants lors d’un travail collectif, donner des consignes claires pour un travail en groupe.'],
          ['I9', 'B1+ : Il peut demander à son interlocuteur de préciser son propos.'],
          ['I10', 'B1+ : Il peut demander aux parties en désaccord d’expliquer leur point de vue et peut répondre brièvement à ces explications, à condition que le sujet lui soit familier et que les interlocuteurs parlent clairement.'],
        ]],
      },
    },
    ang1re: {
      nom: 'Anglais — première (programme 2025)', code: '', toutes: true,
      champs: {
        C: ['Compréhension de l’oral et de l’écrit', [
          ['C1', 'B1 : S’agissant de sujets familiers, il peut comprendre les points principaux et des éléments descriptifs dans des textes factuels rédigés dans un langage courant, ainsi que des interventions dans une langue claire et standard.'],
          ['C2', 'B1 : Il peut comprendre les points principaux de bulletins d’information radiophoniques, ou de programmes télévisés sur des sujets familiers si le débit est assez lent et la langue relativement articulée ainsi que suivre de nombreux films dans lesquels l’histoire repose largement sur l’action et l’image et où la langue est claire et directe.'],
          ['C3', 'B1 : Il peut suivre l’intrigue de récits, de romans simples et de bandes dessinées si le scénario est clair et linéaire, et à condition de pouvoir utiliser un dictionnaire.'],
          ['C4', 'B1+ : S’agissant de sujets familiers, il peut suivre une présentation et y distinguer les idées principales des détails qui s’y rapportent ainsi que comprendre l’information contenue dans la plupart des documents enregistrés ou radiodiffusés d’intérêt courant, à condition que la langue soit standard et clairement structurée.'],
          ['C5', 'B1+ : Il peut comprendre des textes factuels ou courts sur des sujets familiers ou d’intérêt courant dans lesquels les gens donnent leur point de vue, lire dans des journaux et des magazines des comptes rendus de films, de livres, etc., qui ont été écrits pour un large public et en comprendre les points principaux.'],
          ['C6', 'B1+ : Il peut identifier le schéma argumentatif suivi sans en comprendre nécessairement le détail.'],
        ]],
        E: ['Expression orale et écrite', [
          ['E1', 'B1 : Il peut raconter une histoire, décrire un évènement et exprimer clairement ses sentiments par rapport à quelque chose qu’il a vécu et expliquer pourquoi il ressent ces sentiments.'],
          ['E2', 'B1 : Il peut faire un exposé préparé ou une description détaillée non complexe sur un sujet familier qui soient assez clairs pour être suivis sans difficulté la plupart du temps.'],
          ['E3', 'B1 : Il peut donner des raisons simples pour justifier un point de vue, par exemple pour rédiger une critique simple sur un film, un livre ou un programme télévisé, en utilisant des structures simples et un vocabulaire peu étendu.'],
          ['E4', 'B1+ : Il peut développer une histoire, décrire assez précisément un évènement, exprimer clairement ses sentiments par rapport à quelque chose qu’il a vécu et expliquer pourquoi il ressent ces sentiments.'],
          ['E5', 'B1+ : Il peut développer une argumentation suffisamment bien pour être compris sans difficulté la plupart du temps en donnant des raisons simples pour justifier un point de vue sur un sujet familier.'],
          ['E6', 'B1+ : Il peut rédiger une critique ou un compte rendu structuré sur un film, un livre ou un programme télévisé, en utilisant une large gamme de structures adaptées et un vocabulaire assez étendu.'],
        ]],
        I: ['Interaction orale et écrite, médiation', [
          ['I1', 'B1 : Il peut aborder une conversation en langue standard clairement articulée, sur un sujet familier, bien qu’il lui soit parfois nécessaire de faire répéter certains mots ou expressions et même s’il peut parfois être difficile à suivre lorsqu’il essaie de formuler exactement ce qu’il aimerait dire (expression de sentiments, comparaison, opposition).'],
          ['I2', 'B1 : Il peut prendre part à des conversations simples de façon prolongée tout en prenant quelques initiatives, mais en restant très dépendant de l’interlocuteur.'],
          ['I3', 'B1 : Il peut résumer (en langue Y), l’information et les arguments issus de textes / dossiers, etc. (en langue X), sur des sujets familiers.'],
          ['I4', 'B1 : Il peut rassembler des éléments d’information de sources diverses (en langue X) et les résumer pour quelqu’un d’autre (en langue Y).'],
          ['I5', 'B1 : Il peut donner des consignes simples et claires pour organiser une activité et poser des questions pour amener les personnes à clarifier leur raisonnement.'],
          ['I6', 'B1 : Il peut montrer sa compréhension des problèmes clés dans un différend sur un sujet qui lui est familier et adresser des demandes simples pour obtenir confirmation et/ou clarification.'],
          ['I7', 'B1+ : Il peut démarrer une conversation sur des sujets familiers et aider à la poursuivre en posant des questions assez spontanées sur une expérience ou un évènement particulier, et exprimer ses réactions et son opinion.'],
          ['I8', 'B1+ : Il peut soutenir des conversations relativement longues sur des sujets d’intérêt général, à condition que l’interlocuteur fasse un effort pour faciliter la compréhension.'],
          ['I9', 'B1+ : Il peut résumer (en langue Y), l’information et les arguments contenus dans des textes (en langue X), sur des sujets d’ordre général ou personnel.'],
          ['I10', 'B1+ : Il peut résumer (en langue Y) un court récit ou un article, un discours, une discussion, un entretien ou un reportage (en langue X) et répondre à des questions portant sur des détails.'],
          ['I11', 'B1+ : Il peut expliquer les différents rôles des participants lors d’un travail collectif, donner des consignes claires pour un travail en groupe.'],
          ['I12', 'B1+ : Il peut demander à son interlocuteur de préciser son propos.'],
          ['I13', 'B1+ : Il peut demander aux parties en désaccord d’expliquer leur point de vue et peut répondre brièvement à ces explications, à condition que le sujet lui soit familier et que les interlocuteurs parlent clairement.'],
        ]],
      },
    },
    angTle: {
      nom: 'Anglais — terminale (programme 2025)', code: '', toutes: true,
      champs: {
        C: ['Compréhension de l’oral et de l’écrit', [
          ['C1', 'B1 : S’agissant de sujets familiers, il peut comprendre les points principaux et des éléments descriptifs dans des textes factuels rédigés dans un langage courant, ainsi que des interventions dans une langue claire et standard.'],
          ['C2', 'B1 : Il peut comprendre les points principaux de bulletins d’information radiophoniques, ou de programmes télévisés sur des sujets familiers si le débit est assez lent et la langue relativement articulée ainsi que suivre de nombreux films dans lesquels l’histoire repose largement sur l’action et l’image et où la langue est claire et directe.'],
          ['C3', 'B2 : S’agissant de sujets assez familiers, il peut comprendre les principaux points de textes et d’interventions complexes et d’une certaine longueur, en distinguant faits et points de vue, en identifiant des détails pertinents, en repérant la structuration chronologique, discursive et argumentative, en étant éventuellement aidé, à l’oral, par la présence d’un plan accompagnant l’intervention.'],
          ['C4', 'B2 : Il peut comprendre la plupart des reportages ou des films en langue standard et identifier le ton, l’humeur, l’intention ou le point de vue du locuteur.'],
          ['C5', 'B2 : Il peut lire de manière autonome une grande variété de textes et parcourir rapidement plusieurs types de textes en parallèle pour en relever les points pertinents.'],
        ]],
        E: ['Expression orale et écrite', [
          ['E1', 'B1 : Il peut raconter une histoire, décrire un évènement et exprimer clairement ses sentiments par rapport à quelque chose qu’il a vécu et expliquer pourquoi il ressent ces sentiments.'],
          ['E2', 'B1 : Il peut faire un exposé préparé ou une description détaillée non complexe sur un sujet familier qui soient assez clairs pour être suivis sans difficulté la plupart du temps.'],
          ['E3', 'B1 : Il peut donner des raisons simples pour justifier un point de vue, par exemple pour rédiger une critique simple sur un film, un livre ou un programme télévisé, en utilisant des structures simples et un vocabulaire peu étendu.'],
          ['E4', 'B2 : Il peut développer de manière claire, détaillée et cohérente une gamme étendue de sujets en relation avec son domaine d’intérêt, y compris, à l’oral, en s’écartant spontanément d’un texte préparé pour s’adapter à son public.'],
          ['E5', 'B2 : Il peut dire de façon détaillée en quoi des évènements et des expériences le touchent personnellement.'],
          ['E6', 'B2 : Il peut développer méthodiquement une argumentation en mettant en évidence les points significatifs et les éléments pertinents, par exemple pour écrire une critique de film ou de livre ou pour produire une synthèse.'],
        ]],
        I: ['Interaction orale et écrite, médiation', [
          ['I1', 'B1 : Il peut aborder une conversation en langue standard clairement articulée, sur un sujet familier, bien qu’il lui soit parfois nécessaire de faire répéter certains mots ou expressions et même s’il peut parfois être difficile à suivre lorsqu’il essaie de formuler exactement ce qu’il aimerait dire (expression de sentiments, comparaison, opposition).'],
          ['I2', 'B1 : Il peut prendre part à des conversations simples de façon prolongée tout en prenant quelques initiatives, mais en restant très dépendant de l’interlocuteur.'],
          ['I3', 'B1 : Il peut résumer (en langue Y), l’information et les arguments issus de textes ou dossiers, etc. (en langue X), sur des sujets familiers.'],
          ['I4', 'B1 : Il peut rassembler des éléments d’information de sources diverses (en langue X) et les résumer pour quelqu’un d’autre (en langue Y).'],
          ['I5', 'B1 : Il peut donner des consignes simples et claires pour organiser une activité et poser des questions pour amener les personnes à clarifier leur raisonnement.'],
          ['I6', 'B1 : Il peut montrer sa compréhension des problèmes clés dans un différend sur un sujet qui lui est familier et adresser des demandes simples pour obtenir confirmation et/ou clarification.'],
          ['I7', 'B2 : Il peut exposer ses idées et ses opinions, et des sujets complexes familiers, argumenter, identifier avec précision les arguments d’autrui et y réagir de façon convaincante en langue standard.'],
          ['I8', 'B2 : Il peut conduire un entretien ou une conversation avec efficacité et aisance, en s’écartant spontanément des questions préparées et en exploitant et relançant les réponses intéressantes.'],
          ['I9', 'B2 : Il peut (en langue Y), faire une synthèse et rendre compte d’informations et d’arguments venant de diverses sources orales et écrites (en langue X).'],
          ['I10', 'B2 : Il peut comparer, opposer et synthétiser (en langue Y), des informations et points de vue différents (en langue X).'],
          ['I11', 'B2 : Il peut organiser et gérer un travail collectif de façon efficace, agir comme rapporteur d’un groupe, noter les idées et les décisions, les discuter avec le groupe et faire ensuite en plénière un résumé des points de vue exprimés.'],
          ['I12', 'B2 : Il peut aider des interlocuteurs à mieux se comprendre et à obtenir un consensus en reformulant leurs positions ou, à l’occasion de rencontres interculturelles, reconnaitre des points de vue différents de sa propre vision du monde et en tenir compte, clarifier les malentendus et discuter des ressemblances et des différences de points de vue et d’approches en vue de faciliter l’interaction ou les échanges et de permettre à la discussion d’avancer.'],
        ]],
      },
    },
    // 4e et 3e jusqu'au nouveau programme : cycle 4 de 2020 (BO n° 31 du 30/07/2020). Compétences travaillées = activités langagières,
    // éléments = « attendus de fin de cycle » aux niveaux A1, A2 et B1 (LV1 : A2 au moins, LV2 : A1 au moins), plus la compétence culturelle ;
    // domaines du socle d'après le tableau des compétences travaillées.
    angCycle4: {
      nom: 'Anglais — cycle 4 (4e, 3e : programme 2020)', code: '', toutes: true,
      champs: {
        CO: ['Écouter et comprendre', [
          ['CO1', 'A1 : Peut comprendre des mots familiers et des expressions courantes sur lui-même, sa famille et son environnement.'],
          ['CO2', 'A2 : Peut comprendre une intervention brève si elle est claire et simple.'],
          ['CO3', 'B1 : Peut comprendre une information factuelle sur des sujets simples en distinguant l’idée générale et les points de détail, à condition que l’articulation soit claire et l’accent courant.'],
        ]],
        CE: ['Lire', [
          ['CE1', 'A1 : Peut comprendre des textes très courts et très simples, phrase par phrase, en relevant des noms, des mots familiers et des expressions très élémentaires et en relisant si nécessaire.'],
          ['CE2', 'A2 : Peut comprendre de courts textes simples sur des sujets concrets courants avec une fréquence élevée de langue quotidienne.'],
          ['CE3', 'B1 : Peut lire des textes factuels directs sur des sujets relatifs à son domaine et à ses intérêts avec un niveau satisfaisant de compréhension.'],
        ]],
        EOC: ['Parler en continu', [
          ['EOC1', 'A1 : Peut produire des expressions simples, isolées, sur les gens et les choses.'],
          ['EOC2', 'A2 : Peut décrire ou présenter simplement des gens, des conditions de vie, des activités quotidiennes, ce qu’on aime ou pas, par de courtes séries d’expressions ou de phrases.'],
          ['EOC3', 'B1 : Peut assez aisément mener à bien une description directe et non compliquée de sujets variés dans son domaine en la présentant comme une succession linéaire de points.'],
        ]],
        EE: ['Écrire', [
          ['EE1', 'A1 : Peut écrire des expressions et phrases simples isolées.'],
          ['EE2', 'A2 : Peut écrire une série d’expressions et de phrases simples reliées par des connecteurs simples tels que « et », « mais » et « parce que ».'],
          ['EE3', 'B1 : Peut écrire un énoncé simple et bref sur des sujets familiers ou déjà connus.'],
        ]],
        EOI: ['Réagir et dialoguer', [
          ['EOI1', 'A1 : Peut interagir brièvement dans des situations déjà connues en utilisant des mots et expressions simples et avec un débit lent.'],
          ['EOI2', 'A2 : Peut interagir avec une aisance raisonnable dans des situations bien structurées et de courtes conversations à condition que le locuteur apporte de l’aide le cas échéant.'],
          ['EOI3', 'B1 : Peut exprimer un avis, manifester un sentiment et donner quelques éléments simples de contexte sur un sujet abstrait ou culturel.'],
        ]],
        CULT: ['Découvrir les aspects culturels d’une langue vivante étrangère et régionale', [
          ['CULT1', 'Percevoir les spécificités culturelles des pays et des régions de la langue étudiée en dépassant la vision figée et schématique des stéréotypes et des clichés.'],
          ['CULT2', 'Mobiliser des références culturelles pour interpréter les éléments d’un message, d’un texte, d’un document sonore.'],
          ['CULT3', 'Mobiliser ses connaissances culturelles pour décrire des personnages réels ou imaginaires, raconter.'],
        ]],
      },
      socle: { CO: ['D1', 'D2'], CE: ['D1', 'D2'], EOC: ['D1', 'D2', 'D3'], EE: ['D1', 'D2', 'D5'], EOI: ['D1', 'D2'], CULT: ['D1', 'D2', 'D3', 'D5'] },
    },
    // SES (lycée) : compétences transversales du préambule et savoir-faire quantitatifs des programmes (BO spécial n° 1 du 22/01/2019 :
    // seconde, première ; BO spécial n° 8 du 25/07/2019 : terminale). Textes repris du programme, phrase par phrase.
    sesSeconde: {
      nom: 'SES — seconde', code: '', toutes: true,
      champs: {
        CT: ['Compétences transversales', num('CT', [
          'Définir et illustrer les concepts du programme.',
          'Mobilisation de connaissances.',
          'Analyse de documents variés.',
          'Construction d’une argumentation.',
          'Exercice du sens critique.',
          'Sensibilité à la valeur heuristique des comparaisons.',
          'Maîtrise de la langue écrite et orale.',
        ])],
        DS: ['Démarche des sciences sociales', num('DS', [
          'Formulation d’hypothèses, réalisation d’enquêtes ou construction de modèles, confrontation aux faits, conclusion.',
          'Comprendre que ces disciplines réalisent des enquêtes et utilisent des données et des modèles (représentations simplifiées de la réalité).',
          'À partir d’exemples, comprendre la distinction entre causalité et corrélation et savoir mettre en évidence un lien de causalité.',
        ])],
        DQ: ['Données quantitatives et représentations graphiques', num('DQ', [
          'Calcul, lecture, interprétation : proportion, pourcentage de répartition.',
          'Calcul, lecture, interprétation : taux de variation, taux de variation cumulé, coefficient multiplicateur, indice simple.',
          'Calcul, lecture, interprétation : moyenne arithmétique simple et pondérée.',
          'Lecture et interprétation : indice synthétique.',
          'Lecture et interprétation : médiane.',
          'Lecture et interprétation : valeur nominale, valeur réelle.',
          'Lecture et interprétation : tableau à double-entrée.',
          'Lecture et interprétation : représentations graphiques (diagrammes de répartition, représentation de séries chronologiques).',
        ])],
      },
    },
    sesPremiere: {
      nom: 'SES — première (spécialité)', code: '', toutes: true,
      champs: {
        CT: ['Compétences transversales', num('CT', [
          'Définir et illustrer les concepts des objectifs d’apprentissage.',
          'Mobilisation des connaissances.',
          'Résolution chiffrée et graphique d’exercices simples.',
          'Collecte et traitement de l’information.',
          'Analyse et mobilisation des données.',
          'Analyse et mobilisation de documents de natures diverses.',
          'Construction d’une argumentation / d’un raisonnement rigoureux.',
          'Maîtrise de l’expression écrite et orale.',
        ])],
        DQ: ['Données quantitatives et représentations graphiques', num('DQ', [
          'Calcul, lecture, interprétation : proportion, pourcentage de répartition.',
          'Calcul, lecture, interprétation : taux de variation, taux de variation cumulé, coefficient multiplicateur, indice simple.',
          'Calcul, lecture, interprétation : moyenne arithmétique simple et pondérée.',
          'Lecture et interprétation : indice synthétique.',
          'Lecture et interprétation : médiane.',
          'Lecture et interprétation : valeur nominale, valeur réelle (notamment, taux d’intérêt nominal et taux d’intérêt réel).',
          'Lecture et interprétation : tableau à double-entrée.',
          'Lecture et interprétation : représentations graphiques (diagrammes de répartition, représentation de séries chronologiques).',
          'Représentation graphique de fonctions simples (offre, demande, coût) et interprétation de leurs pentes et de leurs déplacements.',
        ])],
      },
    },
    sesTerminale: {
      nom: 'SES — terminale (spécialité)', code: '', toutes: true,
      champs: {
        CT: ['Compétences transversales', num('CT', [
          'Définir et illustrer les concepts des objectifs d’apprentissage.',
          'Mobilisation des connaissances.',
          'Résolution chiffrée et graphique d’exercices simples.',
          'Collecte et traitement de l’information.',
          'Analyse et mobilisation des données.',
          'Analyse et mobilisation de documents de natures diverses.',
          'Construction d’une argumentation / d’un raisonnement rigoureux.',
          'Maîtrise de l’expression écrite et orale.',
          'Construction d’une problématique.',
          'Construction d’une dissertation.',
        ])],
        DQ: ['Données quantitatives et représentations graphiques', num('DQ', [
          'Calcul, lecture, interprétation : proportion, pourcentage de répartition (y compris leur utilisation pour transformer une table de mobilité en tables de destinée et de recrutement).',
          'Calcul, lecture, interprétation : taux de variation, taux de variation cumulé, coefficient multiplicateur, indice simple.',
          'Calcul, lecture, interprétation : moyenne arithmétique simple et pondérée.',
          'Lecture et interprétation : indice synthétique.',
          'Lecture et interprétation : médiane.',
          'Lecture et interprétation : écart et rapport inter-quantile.',
          'Lecture et interprétation : coefficient de Gini.',
          'Lecture et interprétation : corrélation et causalité.',
          'Lecture et interprétation : taux de variation moyen.',
          'Lecture et interprétation : valeur nominale, valeur réelle (notamment, taux d’intérêt nominal et taux d’intérêt réel).',
          'Lecture et interprétation : tableau à double-entrée.',
          'Lecture et interprétation : représentations graphiques (diagrammes de répartition, représentation de séries chronologiques, courbe de Lorenz).',
          'Représentation graphique de fonctions simples (offre, demande, coût) et interprétation de leurs pentes et de leurs déplacements.',
        ])],
      },
    },
  };

  // Mise en forme : chaque attendu reçoit un identifiant stable (ex. « cycle4.CA1.2 ») et un code (AFC2, AFL1…).
  // Les réglages du prof (voir reglages.js) s'ajoutent par-dessus : référentiels personnels, compétences ajoutées,
  // attendus ou référentiels masqués (plus proposés pour les nouvelles évaluations, mais toujours lisibles).
  const refs = {};
  const parId = {};
  function construire(perso = {}) {
    for (const k of Object.keys(refs)) delete refs[k];
    for (const k of Object.keys(parId)) delete parId[k];
    const sources = { ...brut };
    for (const r of perso.refsPerso || []) {
      sources[r.id] = { nom: r.nom, code: '', perso: true, champs: Object.fromEntries(Object.entries(r.champs || {}).map(([ca, titre]) => [ca, [titre, []]])) };
    }
    const refsMasques = new Set(perso.refsMasques || []);
    for (const [refId, r] of Object.entries(sources)) {
      refs[refId] = { id: refId, nom: r.nom, perso: !!r.perso, toutes: !!r.toutes, masque: refsMasques.has(refId), champs: {}, ...(r.socle ? { socle: r.socle } : {}) };
      for (const [ca, [titre, liste]] of Object.entries(r.champs)) {
        const attendus = liste.map((a, i) => {
          const [code, texte] = Array.isArray(a) ? a : [r.code + (i + 1), a];
          const attendu = { id: `${refId}.${ca}.${i + 1}`, code, texte, ca, refId };
          parId[attendu.id] = attendu;
          return attendu;
        });
        refs[refId].champs[ca] = { titre, attendus };
      }
    }
    // Carnet École : objectifs détaillés du programme (programmeecole.js), rangés sous un domaine du livret (`parent`),
    // plus ceux que l'école a ajoutés (accord de l'école). `retenu` : coché dans l'accord (tout est retenu tant qu'il n'y en a pas).
    const accord = perso.accord && Array.isArray(perso.accord.ids) ? perso.accord : null;
    const auj = new Date(), ANNEE_SCOLAIRE_PROGRAMMES = auj.getFullYear() - (auj.getMonth() + 1 < 8 ? 1 : 0); // (comme anneeScolaire, app.js)
    const retenus = new Set(accord?.ids || []);
    // Matières sur lesquelles l'équipe s'est prononcée (« refId.ca ») ; les autres : tout est retenu. (Accord de la v1.48 : le français seul.)
    const couvertes = new Set(accord ? (Array.isArray(accord.matieres) ? accord.matieres : ['ecoleCycle3.FR']) : []);
    for (const [refId, matieres] of Object.entries(typeof PROGRAMMES_ECOLE === 'object' ? PROGRAMMES_ECOLE : {})) {
      for (const [ca, domainesProg] of Object.entries(matieres)) {
        const champ = refs[refId]?.champs[ca];
        if (!champ) continue;
        // Même ordre que les domaines du livret (cases du haut de la fenêtre d'évaluation) : Oral avant Lecture, etc.
        const rangLivret = d => [].concat(d.livret)[0];
        const domaines = [...domainesProg].sort((a, b) => rangLivret(a) - rangLivret(b));
        champ.objectifs = [];
        champ.domainesProgramme = domaines.map(d => ({ dom: d.dom, nom: d.nom, livret: d.livret, comps: d.comps.map(([code, nom]) => ({ code, nom })) }));
        // `livret` : un domaine du livret, ou plusieurs ([1, 2] : l'objectif compte dans les deux) ; `parent` = le premier.
        // `horsVigueur` : programme pas encore (ou plus) en vigueur cette année scolaire ({ de: 2027 } ou { a: 2026 }) ;
        // il n'est ni proposé ni affiché (sauf dans une évaluation qui l'a déjà), mais reste retenu pour l'année où il le sera.
        // `niveauxDe` : un niveau n'entre dans le programme qu'à partir d'une année ({ CM2: 2027 } : CM1 tout de suite, CM2 en 2027).
        const ajouter = (o, perso) => {
          const parents = [].concat(o.livret).map(n => `${refId}.${ca}.${n}`);
          const niveaux = o.niveauxDe ? o.niveaux.filter(n => !(ANNEE_SCOLAIRE_PROGRAMMES < o.niveauxDe[n])) : o.niveaux;
          const horsVigueur = !niveaux.length || (o.de && ANNEE_SCOLAIRE_PROGRAMMES < o.de) || (o.a !== undefined && ANNEE_SCOLAIRE_PROGRAMMES > o.a);
          const objectif = { ...o, niveaux, ca, refId, objectif: true, parent: parents[0], parents, retenu: !couvertes.has(`${refId}.${ca}`) || retenus.has(o.id),
            ...(horsVigueur ? { horsVigueur: true } : {}), ...(perso ? { perso: true } : {}) };
          parId[objectif.id] = objectif;
          champ.objectifs.push(objectif);
        };
        for (const d of domaines) {
          for (const [comp, , liste, livretComp] of d.comps) {
            for (const [code, niveaux, texte, annees] of liste) ajouter({ id: `${refId}.${ca}.${code}`, code, texte, niveaux: niveaux.split(' '), dom: d.dom, comp, livret: livretComp ?? d.livret, ...(annees || {}) });
          }
          for (const a of (accord?.ajouts || []).filter(x => x.refId === refId && x.ca === ca && x.dom === d.dom)) {
            ajouter({ id: a.id, code: a.code, texte: a.texte, niveaux: a.niveaux, dom: d.dom, comp: a.comp || '', livret: d.livret }, true);
          }
        }
      }
    }
    // Compétences ajoutées : toujours retrouvables par leur identifiant (même si leur référentiel a disparu).
    for (const a of perso.ajouts || []) {
      const attendu = { id: a.id, code: a.code, texte: a.texte, ca: a.ca, refId: a.refId, perso: true };
      parId[a.id] = attendu;
      refs[a.refId]?.champs[a.ca]?.attendus.push(attendu);
    }
    const masques = new Set(perso.masques || []);
    for (const a of Object.values(parId)) a.masque = masques.has(a.id);
  }
  construire();
  return { refs, attendu: id => parId[id] || null, personnaliser: construire };
})();

const REFERENTIEL_PAR_NIVEAU = {
  '6e': 'cycle3', '5e': 'cycle4', '4e': 'cycle4', '3e': 'cycle4', '2nde': 'lycee', '1re': 'lycee', 'Tle': 'lycee',
};

// Champ d'apprentissage habituel de chaque APSA (modifiable dans la fiche de l'évaluation).
const CA_PAR_APSA = {
  CA1: ['Demi-fond', 'Course de vitesse', 'Course de haies', 'Relais', 'Saut en longueur', 'Saut en hauteur', 'Triple saut',
    'Lancer de poids', 'Lancer de javelot', 'Lancer de disque', 'Multibonds', 'Natation', 'Natation vitesse', 'Pentabond'],
  CA2: ['Course d’orientation', 'Escalade', 'Sauvetage', 'Sauvetage aquatique', 'VTT', 'Savoir-nager'],
  CA3: ['Gymnastique', 'Acrosport', 'Arts du cirque', 'Danse', 'Step chorégraphié'],
  CA4: ['Badminton', 'Tennis de table', 'Tennis', 'Volley-ball', 'Basket-ball', 'Handball', 'Football', 'Rugby', 'Ultimate',
    'Futsal', 'Lutte', 'Judo', 'Boxe française', 'Kin-ball', 'Tchoukball'],
  CA5: ['Musculation', 'Step', 'Course en durée', 'Natation en durée', 'Yoga', 'Relaxation', 'Cross-training'],
};

function caDeApsa(apsa, refId) {
  const cherche = (apsa || '').trim().toLocaleLowerCase('fr');
  for (const [ca, liste] of Object.entries(CA_PAR_APSA)) {
    if (liste.some(a => a.toLocaleLowerCase('fr') === cherche)) {
      // Au collège il n'y a pas de CA5 : la course en durée relève du CA1.
      if (REFERENTIEL.refs[refId]?.champs[ca]) return ca;
      return ca === 'CA5' && REFERENTIEL.refs[refId]?.champs.CA1 ? 'CA1' : '';
    }
  }
  return '';
}
