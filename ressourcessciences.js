'use strict';
/* ---------- Carnets de SVT (puis de physique-chimie) : onglet « Ressources » ----------
   Même principe que l'onglet Ressources du carnet École (ressources.js) : l'enseignant choisit le niveau, puis la compétence
   travaillée (référentiel du lycée de la discipline, referentiel.js), et l'appli propose des activités. Pour chacune :
   - un SUJET pour les élèves, FABRIQUÉ par l'appli (données tirées avec une graine : chaque tirage donne de nouvelles valeurs,
     jusqu'à 4 versions A-D, version guidée avec coups de pouce), et son CORRIGÉ calculé à partir des mêmes données ;
   - la FICHE DE L'ACTIVITÉ pour l'enseignant (compétences, déroulement, variantes, questions du sujet, source).
   Sources : EDUSCOL et sites ACADÉMIQUES en libre accès (choix de l’enseignant, v1.75) : idées reprises des ressources
   d'accompagnement et des programmes publiés sur Eduscol, reformulées avec nos mots ; les données des sujets sont inventées
   par l'appli (elles restent vraisemblables). Chaque ressource affiche « D’après Eduscol : » + le document.
   Ajouter une ressource : une entrée de RESSOURCES_SCIENCES (codes du référentiel, ex. 'C1.4') et, si besoin, un générateur
   de GENERATEURS_SCIENCES. Ne jamais changer l'id d'une entrée publiée. Rien ici ne s'exécute dans les carnets EPS ou École. */

const NIVEAUX_LYCEE_SCI = ['2nde', '1re', 'Tle'];
const NOMS_NIVEAUX_SCI = { '2nde': 'Seconde', '1re': 'Première', 'Tle': 'Terminale' };
const THEMES_SCI = {
  svt: {
    '2nde': { t1: 'La Terre, la vie et l’organisation du vivant', t2: 'Enjeux contemporains de la planète', t3: 'Le corps humain et la santé', m: 'Méthodes, projet et sécurité' },
  },
};
// Entrée « par programme » (v1.76) : les thématiques du programme officiel, avec leurs intitulés exacts.
// SVT seconde d'après le BO spécial n° 1 du 22 janvier 2019 : thème › partie › thématique. Chaque ressource porte
// `thematiques: [codes]`. Codes stables : ne jamais changer un code publié (seulement en ajouter).
const PROGRAMME_SCI = {
  svt: {
    '2nde': [
      { code: 't1.org', theme: 't1', titre: 'L’organisation fonctionnelle du vivant', thematiques: [
        ['t1.org.cellules', 'L’organisme pluricellulaire, un ensemble de cellules spécialisées'],
        ['t1.org.metab', 'Le métabolisme des cellules']] },
      { code: 't1.bio', theme: 't1', titre: 'Biodiversité, résultat et étape de l’évolution', thematiques: [
        ['t1.bio.echelles', 'Les échelles de la biodiversité'],
        ['t1.bio.temps', 'La biodiversité change au cours du temps'],
        ['t1.bio.forces', 'L’évolution de la biodiversité s’explique par des forces évolutives s’exerçant au niveau des populations'],
        ['t1.bio.comm', 'Communication intra-spécifique et sélection sexuelle']] },
      { code: 't2.geo', theme: 't2', titre: 'Géosciences et dynamique des paysages', thematiques: [
        ['t2.geo.erosion', 'L’érosion, processus et conséquences'],
        ['t2.geo.sedim', 'Sédimentation et milieux de sédimentation'],
        ['t2.geo.humain', 'Érosion et activité humaine']] },
      { code: 't2.agro', theme: 't2', titre: 'Agrosystèmes et développement durable', thematiques: [
        ['t2.agro.struct', 'Structure et fonctionnement des agrosystèmes'],
        ['t2.agro.sols', 'Caractéristiques des sols et production de biomasse'],
        ['t2.agro.durable', 'Vers une gestion durable des agrosystèmes']] },
      { code: 't3.proc', theme: 't3', titre: 'Procréation et sexualité humaine', thematiques: [
        ['t3.proc.puberte', 'Corps humain : de la fécondation à la puberté'],
        ['t3.proc.plaisir', 'Cerveau, plaisir, sexualité'],
        ['t3.proc.hormones', 'Hormones et procréation humaine']] },
      { code: 't3.micro', theme: 't3', titre: 'Microorganismes et santé', thematiques: [
        ['t3.micro.pathogenes', 'Agents pathogènes et maladies vectorielles'],
        ['t3.micro.microbiote', 'Microbiote humain et santé']] },
      { code: 'm', theme: 'm', titre: 'Compétences travaillées toute l’année', thematiques: [
        ['m.securite', 'Règles de sécurité au laboratoire et sur le terrain'],
        ['m.demarche', 'Démarche scientifique, observation et projet']] },
    ],
  },
};
const partiesProgSci = (disc, niveau) => PROGRAMME_SCI[disc]?.[niveau] || [];
// Une partie ou une thématique du programme d'après son code.
function elementProgSci(disc, niveau, code) {
  for (const p of partiesProgSci(disc, niveau)) {
    if (p.code === code) return { code, titre: p.titre, partie: p };
    const t = p.thematiques.find(x => x[0] === code);
    if (t) return { code, titre: t[1], partie: p };
  }
  return null;
}
// La ressource relève-t-elle de cette partie ou de cette thématique ?
const ressourceDansProgSci = (r, code) => (r.thematiques || []).some(t => t === code || t.startsWith(code + '.'));

const SORTES_SCI = { sujet: ['Activité : sujet élève et corrigé', 'imprimer'], evaluation: ['Évaluation type, barème et grille', 'notes'], seance: ['Séance', 'cahier'] };
const TYPES_SCI = [['', 'Tout'], ['sujet', 'Activités'], ['evaluation', 'Évaluations types']];

const URL_EDUSCOL_DOC_SCI = 'https://eduscol.education.fr/document/';
const URL_AMIENS_SCI = 'https://pedagogie.ac-amiens.fr/svt/wp-content/uploads/sites/39/2026/08/';
const SOURCES_SCI = {
  svt2Programme: { nom: 'Programme de sciences de la vie et de la Terre de seconde générale et technologique (BO spécial n° 1 du 22 janvier 2019)', url: URL_EDUSCOL_DOC_SCI + '23278/download' },
  svt2Organisation: { nom: 'Ressource d’accompagnement SVT seconde, thème 1 : « L’organisation fonctionnelle du vivant » (juin 2019)', url: URL_EDUSCOL_DOC_SCI + '23290/download' },
  svt2Biodiversite: { nom: 'Ressource d’accompagnement SVT seconde, thème 1 : « Biodiversité, résultat et étape de l’évolution » (décembre 2019)', url: URL_EDUSCOL_DOC_SCI + '23293/download' },
  svt2Agrosystemes: { nom: 'Ressource d’accompagnement SVT seconde, thème 2 : « Nourrir l’humanité : vers une agriculture durable pour l’humanité ? » (juin 2019)', url: URL_EDUSCOL_DOC_SCI + '23332/download' },
  svt2Geosciences: { nom: 'Ressource d’accompagnement SVT seconde, thème 2 : « Géosciences et compréhension des paysages » (juillet 2019)', url: URL_EDUSCOL_DOC_SCI + '23335/download' },
  svt2Procreation: { nom: 'Ressource d’accompagnement SVT seconde, thème 3 : « Procréation et sexualité humaine » (juillet 2019)', url: URL_EDUSCOL_DOC_SCI + '23374/download' },
  svt2Microorganismes: { nom: 'Ressource d’accompagnement SVT seconde, thème 3 : « Microorganismes et santé » (juin 2019)', url: URL_EDUSCOL_DOC_SCI + '23377/download' },
  svtConditions: { nom: 'Guide « Conditions d’enseignement pour les sciences de la vie et de la Terre au collège et au lycée » (IGÉSR, juin 2025)', url: URL_EDUSCOL_DOC_SCI + '65663/download' },
  // Sites académiques (ressources en libre accès, idées reformulées ; données inventées par l'appli).
  amiensAgents: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Propagation d’un agent pathogène chez l’humain » (compétence : construire un texte explicatif)', url: URL_AMIENS_SCI + 'Construire-un-texte-explicatif_Corps-humain-et-sante_Agents-pathogenes.docx' },
  amiensPaludisme1: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « À la recherche d’un responsable du paludisme en Italie (1) » (compétence : présenter les résultats sous la forme d’un tableau)', url: URL_AMIENS_SCI + 'Presenter-les-resultats_Maladies-vectorielles_Paludisme1.docx' },
  amiensPaludisme2: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « À la recherche d’un responsable du paludisme en Italie (2) » (compétence : interpréter des résultats)', url: URL_AMIENS_SCI + 'Interpreter-les-resultats_Maladies-vectorielles_Paludisme2.docx' },
  amiensChikungunya: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Paludisme et réchauffement climatique » (compétence : construire un texte argumenté)', url: URL_AMIENS_SCI + 'Construire-un-texte-argumente_Corps-humain-et-sante_paludisme.docx' },
  amiensErosion: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Érosion et activités humaines » (compétence : construire un texte argumenté)', url: URL_AMIENS_SCI + 'Construire-un-texte-argumente_Erosion_Erosion-et-activites-humaines.docx' },
  amiensCoccinelles: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Les motifs des coccinelles arlequin » (compétence : construire un texte explicatif)', url: URL_AMIENS_SCI + 'Construire-un-texte-explicatif_Levolution-de-la-biodiversite_Les-motifs-des-coccinelles-arlequin.docx' },
  amiensAgrosystemes: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Étude des agrosystèmes et leurs enjeux » (compétence : construire un texte argumenté)', url: URL_AMIENS_SCI + 'texte-argumente_Agrosysteme_les-intrants.docx' },
  guyanePhalenes: { editeur: 'Académie de Guyane', nom: 'SVT, « Les mécanismes d’évolution du vivant » : phalènes et sélection naturelle (activité 6)', url: 'https://svt.dis.ac-guyane.fr/IMG/pdf/activite_6_-_phalenes_et_selection_naturelle_niveau_expert.pdf' },
  guyanePathogenes: { editeur: 'Académie de Guyane', nom: 'SVT seconde, « Agents pathogènes et maladies vectorielles » : comparer le mode de transmission de plusieurs maladies', url: 'https://svt.dis.ac-guyane.fr/IMG/pdf/2nde_-_agents_pathoge_nes_et_maladies_vectorielles.pdf' },
  amiensHistoireGeol: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Reconstitution d’une histoire géologique locale » (compétence : interpréter des résultats)', url: URL_AMIENS_SCI + 'Interpreter-les-resultats_Sedimentation-et-milieux-de-sedimentation_Reconstitution-dune-histoire-geologique-locale.docx' },
  amiensDerive: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « La dérive génétique chez 3 populations de lézards » (compétence : présenter ses résultats sous forme de graphique)', url: URL_AMIENS_SCI + 'Presenter-ses-resulats-graphique_forces-evolutives_derive-genetique-1.docx' },
  amiensPaon: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Communication intra-spécifique et sélection sexuelle » (compétence : construire un texte explicatif)', url: URL_AMIENS_SCI + 'Construire-un-texte-explicatif_-La-Terre-la-vie-et-lorganisation-du-vivant_communicatio-intraspecifique.docx' },
  amiensCycleMatiere: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Cycle de la matière » (compétence : construire un schéma fonctionnel)', url: URL_AMIENS_SCI + 'Construire-un-Schema-fonctionnel_Enjeux-contemporains-de-la-planete_-Production-de-biomasse.docx' },
  amiensPilule: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « La pilule combinée, une contraception hormonale » (compétence : interpréter des résultats)', url: URL_AMIENS_SCI + 'Interpreter-des-resultats_Corps-humain-et-la-sante_Contraception-hormonale.docx' },
  amiensSexe: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « La détermination du sexe » (compétence : interpréter des résultats)', url: URL_AMIENS_SCI + 'Interpreter-des-resultats-Corps-Humain-et-sante-determination-du-sexe.docx' },
  amiensCrise: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Crise biologique (2) » (compétence : construire un texte argumenté)', url: URL_AMIENS_SCI + 'construire-un-texte-argumente_Terre-Vie-et-organisation-du-vivant_crise-biologique2.docx' },
  normandieLitiere: { editeur: 'Académie de Normandie', nom: 'SVT, « Comment la litière se décompose-t-elle ? »', url: 'https://svt.ac-normandie.fr/IMG/pdf/6-3-comment-la-litiere-se-decompose-t-elle.pdf' },
  amiensCrise1: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Crise biologique (1) » : microfossiles marins du Maastrichtien et du Danien (compétence : argumenter scientifiquement)', url: URL_AMIENS_SCI + 'Argumenter-scientifiquement_Terre-Vie-et-organisation-du-vivant_crise-biologique1.docx' },
  amiensContraMasc: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « La contraception hormonale masculine » (compétence : interpréter des résultats)', url: URL_AMIENS_SCI + 'interpreter-des-resultats_Procreation_contraception-masculine.docx' },
  amiensControleHormonal: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Contrôle hormonal des organes reproducteurs » (compétence : construire un schéma fonctionnel)', url: URL_AMIENS_SCI + 'Construire-un-schema-fonctionnel_Corps-humain-et-la-sante_Controle-hormonal-app-repro.docx' },
  amiensElephants: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Les défenses des éléphants d’Addo » (compétence : construire un texte argumenté)', url: URL_AMIENS_SCI + 'Construire-un-texte-argumente_Terre-vie-et-organisation-du-vivant_Derive-genetique.docx' },
  amiensHyla: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Communication intraspécifique et sélection sexuelle » : les chants des rainettes Hyla (compétence : présenter ses résultats sous forme de tableau)', url: URL_AMIENS_SCI + 'Presenter-resultats-tableau_Biodiversite_Speciation1.docx' },
  amiensPlaisir1: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Comportement sexuel et plaisir (version 1) » : IRM fonctionnelle et hormones chez différents mammifères (compétence : interpréter des résultats)', url: URL_AMIENS_SCI + 'Interpreter-resultats_Procreation_CerveauampplaisirV1.docx' },
  amiensPlaisir2: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Comportement sexuel et plaisir (version 2) » : les expériences d’Olds et Milner (compétence : interpréter des résultats)', url: URL_AMIENS_SCI + 'Interpreter-resultats_Procreation_CerveauampplaisirV2.docx' },
  versaillesPlaisir: { editeur: 'Académie de Versailles', nom: 'SVT, « TP Biologie du plaisir » : expériences historiques et circuit de la récompense', url: 'https://svt.ac-versailles.fr/IMG/pdf/TP_biologie_du_plaisir.pdf' },
  amiensObesite: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « Microbiote intestinal et obésité » (compétence : interpréter des résultats)', url: URL_AMIENS_SCI + 'Interpreter_des_resultats_Microbiote_et_sante_Microbiote-intestinal-et-obesite.docx' },
  amiensEngrais1: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « L’importance des engrais (1) » (compétence : concevoir une stratégie de résolution)', url: URL_AMIENS_SCI + 'Concevoir-une-strategie_Agrosysteme_intrants-1.docx' },
  amiensEngrais2: { editeur: 'Académie d’Amiens', nom: 'SVT seconde, « L’importance des engrais (2) » (compétence : présenter ses résultats sous forme de tableau)', url: URL_AMIENS_SCI + 'Presenter-ses-resultats_Agrosystemes_intrants-2.docx' },
  versaillesFerme: { editeur: 'Académie de Versailles', nom: 'Éducation au développement durable, « Lycéens à la ferme » : bilan des intrants et des extrants, fertilisation raisonnée et reliquats azotés, production animale et végétale', url: 'https://edd.ac-versailles.fr/IMG/pdf/Lyceens_a_la_ferme_V5-3.pdf' },
  nancyRisque: { editeur: 'Académie de Nancy-Metz', nom: 'SVT, « Prévention du risque chimique au laboratoire » (2024)', url: 'https://sites.ac-nancy-metz.fr/svt/pdf/securite/Pr%C3%A9vention%20du%20risque%20chimique%20au%20laboratoire%202024.pdf' },
  toulouseAlteration: { editeur: 'Académie de Toulouse', nom: 'SVT seconde, « Mise en évidence de l’altération et de l’érosion des paysages »', url: 'https://pedagogie.ac-toulouse.fr/svt/2nde-mise-en-evidence-de-lalteration-et-de-lerosion-des-paysages-stephan-camillo' },
  lyonSecurite: { editeur: 'Académie de Lyon', nom: 'SVT, guide de la sécurité au laboratoire et en classe (août 2016)', url: 'https://svt.enseigne.ac-lyon.fr/spip/IMG/pdf/Guide_securite_aout_2016_.pdf' },
};
// « D’après Eduscol : A ; Académie d’Amiens : B » (une ou plusieurs sources).
const sourcesSci = r => [].concat(r.source || []).map(k => SOURCES_SCI[k]).filter(Boolean);
const texteSourcesSci = r => { const s = sourcesSci(r); return s.length ? `D’après ${s.map(x => `${x.editeur || 'Eduscol'} : ${x.nom}`).join(' ; ')}` : ''; };

/* ---------- Documents partagés par des collègues (v1.84) ----------
   Entrée « Par auteur » : des enseignants partagent leurs propres documents (annales commentées, activités, cours).
   Le fichier est livré avec l'appli dans le dossier « partages » (nom « partage-<discipline>-… », ajouté à FICHIERS
   de sw.js ; copier-sur-cle.ps1 copie le dossier entier), jamais à la racine.
   et la source affichée est le nom de l'auteur. `thematiques` = mises en avant sur la carte (la première est la principale) ;
   `contenu` = les sujets ou parties du document, chacun avec ses thématiques. Ne jamais changer l'id d'une entrée publiée. */
const PARTAGES_SCI = [
  { id: 'partage-jouanne-annales-genetique-2025', discipline: 'svt', niveau: 'Tle', auteur: 'Alexandre Jouanne', date: '2026-11-30',
    sorte: 'Annales commentées', titre: 'Bac 2025 — Génétique et robe claire d’un poulain', pages: 7,
    theme: 'La Terre, la vie et l’organisation du vivant',
    thematiques: ['Génétique et évolution', 'Brassage intrachromosomique (crossing-over)', 'Gènes liés', 'Maladie génétique (gène ednrb)'],
    resume: 'Sujet officiel du bac repris en diaporama : chaque document est accompagné de questions guides pour mener l’analyse avec la classe, puis une conclusion rédigée sur les deux origines possibles de la robe très claire du poulain.',
    contenu: [{ sujet: 'Bac Spé SVT 2025 — Métropole, jour 2 (exercice 2)', titre: 'Génétique et robe claire d’un poulain' }],
    fichier: 'partages/partage-svt-annales-genetique-2025-jouanne.pdf' },
  { id: 'partage-jouanne-annales-genetique-2024', discipline: 'svt', niveau: 'Tle', auteur: 'Alexandre Jouanne', date: '2026-11-30',
    sorte: 'Annales commentées', titre: 'Bac 2024 — Une protéine « poison » du grain de pollen', pages: 7,
    theme: 'La Terre, la vie et l’organisation du vivant',
    thematiques: ['Génétique et évolution', 'Proportions des descendants en F2', 'Système poison / antidote', 'Mutations ponctuelles'],
    resume: 'Sujet officiel du bac repris en diaporama : chaque document est accompagné de questions guides pour mener l’analyse avec la classe, puis une conclusion rédigée qui explique l’écart entre proportions attendues et obtenues en F2.',
    contenu: [{ sujet: 'Bac Spé SVT 2024 — Asie, jour 2 (exercice 2)', titre: 'Une protéine « poison » du grain de pollen' }],
    fichier: 'partages/partage-svt-annales-genetique-2024-jouanne.pdf' },
  { id: 'partage-jouanne-annales-climat-2026', discipline: 'svt', niveau: 'Tle', auteur: 'Alexandre Jouanne', date: '2026-11-30',
    sorte: 'Annales commentées', titre: 'Bac 2026 — Éruptions volcaniques majeures et température', pages: 8,
    theme: 'Enjeux contemporains de la planète',
    thematiques: ['Les climats de la Terre', 'Aérosols soufrés et albédo', 'CO₂ et effet de serre', 'Altération des silicates', 'Échelles de temps'],
    resume: 'Sujet officiel du bac repris en diaporama : trapps, gaz volcaniques, éruption du Pinatubo, altération des basaltes. Questions guides pour chaque document, puis une conclusion rédigée : refroidissement à court terme, réchauffement à moyen terme, refroidissement à long terme.',
    contenu: [{ sujet: 'Bac Spé SVT 2026 — Métropole, jour 1 (exercice 2)', titre: 'Effets d’éruptions volcaniques majeures sur la température atmosphérique' }],
    fichier: 'partages/partage-svt-annales-climat-2026-jouanne.pdf' },
  { id: 'partage-jouanne-annales-climat-2024', discipline: 'svt', niveau: 'Tle', auteur: 'Alexandre Jouanne', date: '2026-11-30',
    sorte: 'Annales commentées', titre: 'Bac 2024 — La grotte Cosquer, témoin du changement climatique', pages: 8,
    theme: 'Enjeux contemporains de la planète',
    thematiques: ['Les climats de la Terre', 'Indices des climats passés', 'Foraminifères et pollens', 'Niveau de la mer', 'δ¹⁸O des glaces'],
    resume: 'Sujet officiel du bac repris en diaporama : datation au carbone 14, foraminifères, paléorivages, pollens et glaces du Groenland. Questions guides pour chaque document, puis une conclusion rédigée sur le passage du dernier maximum glaciaire au climat actuel.',
    contenu: [{ sujet: 'Bac Spé SVT 2024 — Amérique du Nord, jour 2 (exercice 2)', titre: 'La grotte Cosquer : témoin du changement climatique' }],
    fichier: 'partages/partage-svt-annales-climat-2024-jouanne.pdf' },
  { id: 'partage-jouanne-annales-plantes-2023', discipline: 'svt', niveau: 'Tle', auteur: 'Alexandre Jouanne', date: '2026-11-30',
    sorte: 'Annales commentées', titre: 'Bac 2023 — Le gui, de la plante sauvage à la plante domestiquée', pages: 7,
    theme: 'La Terre, la vie et l’organisation du vivant',
    thematiques: ['La plante, productrice de matière organique', 'Vie fixée et collaborations animales', 'Dissémination des graines', 'Photosynthèse', 'Sève brute et xylème'],
    resume: 'Sujet officiel du bac repris en diaporama : baies et viscine, dissémination par la grive, germination, échanges gazeux et pigments, suçoir. Questions guides pour chaque document, puis une conclusion rédigée : le gui, plante hémiparasite.',
    contenu: [{ sujet: 'Bac Spé SVT 2023 — Nouvelle-Calédonie, jour 1 (exercice 2)', titre: 'De la plante sauvage à la plante domestiquée' }],
    fichier: 'partages/partage-svt-annales-plantes-2023-jouanne.pdf' },
  { id: 'partage-jouanne-annales-plantes-2026', discipline: 'svt', niveau: 'Tle', auteur: 'Alexandre Jouanne', date: '2026-11-30',
    sorte: 'Annales commentées', titre: 'Bac 2026 — L’Amaranthe de Palmer résistante à l’herbicide', pages: 7,
    theme: 'Enjeux contemporains de la planète',
    thematiques: ['De la plante sauvage à la plante domestiquée', 'Résistance aux herbicides', 'Duplication de gènes', 'Enzyme et inhibition', 'Sélection'],
    resume: 'Sujet officiel du bac repris en diaporama : plants traités ou non, rôle de l’EPSP synthase, cassette EPSPS, mode d’action de l’herbicide, shikimate. Questions guides pour chaque document, puis une conclusion rédigée sur la sélection de plantes résistantes.',
    contenu: [{ sujet: 'Bac Spé SVT 2026 — Métropole, jour 1, remplacement (exercice 2)', titre: 'Un mécanisme de résistance des plantes' }],
    fichier: 'partages/partage-svt-annales-plantes-2026-jouanne.pdf' },
];
const partagesSciDispo = () => PARTAGES_SCI.filter(p => p.discipline === disciplineActive());
// Auteurs de la discipline, du plus prolifique au moins prolifique, puis par ordre alphabétique.
function auteursSci() {
  const n = new Map();
  for (const p of partagesSciDispo()) n.set(p.auteur, (n.get(p.auteur) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).map(([nom, nb]) => ({ nom, nb }));
}

/* ---------- La banque livrée avec l'appli ---------- */

const RESSOURCES_SCIENCES = [
  // SVT seconde — thème 1
  { id: 'svt2-adn-information', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.org.cellules'], competences: ['C1.3', 'C1.4', 'C1.7', 'C3.3'], sorte: 'sujet', duree: '55 min',
    titre: 'L’ADN, une molécule qui porte une information',
    resume: 'À partir des proportions des quatre bases chez plusieurs espèces, les élèves retrouvent la complémentarité des bases, écrivent un brin complémentaire, puis comparent des séquences : mêmes séquences dans deux cellules d’un individu, une différence (allèle) chez un autre individu.',
    deroule: ['Rappeler ce que les élèves savent de l’ADN depuis le collège (support de l’information génétique, dans le noyau).',
      'Travail sur le sujet : documents 1 et 2, questions 1 et 2 (hypothèse de l’appariement A-T, G-C).',
      'Écriture du brin complémentaire (question 3), puis comparaison des séquences (questions 4 et 5).',
      'Mise en commun : une structure commune à tous les êtres vivants, seule la séquence change ; même ADN dans toutes les cellules d’un individu.'],
    variantes: ['Version guidée : coups de pouce sous les questions.', 'Prolongement : comparer les séquences avec un logiciel de comparaison de séquences, puis construire une maquette de double hélice.'],
    source: ['svt2Organisation'], sujet: { gen: 'adn' } },
  { id: 'svt2-meme-adn-cellules', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.org.cellules'], competences: ['C1.1', 'C1.2', 'C1.3', 'C2.1'], sorte: 'sujet', duree: '45 min',
    titre: 'Même ADN, cellules différentes ? Problématiser et construire une stratégie',
    resume: 'Les cellules d’un même organisme sont issues d’une seule cellule-œuf, pourtant elles n’ont ni la même forme ni la même fonction. Les élèves formulent le problème, proposent deux hypothèses, leurs conséquences vérifiables et une stratégie pour les tester, puis exploitent un résultat.',
    deroule: ['Situation de départ : trois cellules d’une même personne (muscle, pancréas, neurone).',
      'Par deux : formuler le problème scientifique, puis deux hypothèses (questions 1 et 2).',
      'Mise en commun des hypothèses ; chacun écrit la conséquence vérifiable de chaque hypothèse et la stratégie (questions 3 et 4).',
      'Document 3 : les résultats tranchent entre les hypothèses (question 5).'],
    variantes: ['Laisser les élèves construire une carte mentale du problème avant d’écrire les hypothèses.', 'Prolongement : comparer réellement des séquences avec un logiciel, ou des protéines (électrophorèse).'],
    source: ['svt2Organisation'], sujet: { gen: 'cellulesSpecialisees' } },
  { id: 'svt2-levure-metabolisme', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.org.metab'], competences: ['C1.4', 'C4.2', 'C4.5', 'C2.1'], sorte: 'sujet', duree: '55 min',
    titre: 'Le métabolisme d’une levure : respirer ou fermenter ?',
    resume: 'Des mesures de dioxygène (expérimentation assistée par ordinateur) dans une suspension de levures, avant et après l’ajout de glucose : les élèves tracent la courbe, calculent des vitesses de consommation et concluent sur le rôle du glucose ; un second document montre la fermentation en l’absence de dioxygène.',
    materiel: ['Si possible : levures, glucose, bioréacteur et sonde à dioxygène pour faire la mesure avant d’exploiter le sujet.'],
    deroule: ['Si le matériel est disponible : réaliser la mesure en classe, les données du sujet servent alors de comparaison.',
      'Tracer la courbe sur la grille (question 1), calculer les deux vitesses (question 2).',
      'Conclure sur le glucose, substrat de la respiration (question 3).',
      'Document 3 : la fermentation, une autre voie métabolique (questions 4 et 5).'],
    variantes: ['Version guidée : coups de pouce pour le calcul de vitesse.', 'Faire tracer la courbe avec un tableur plutôt que sur papier.'],
    source: ['svt2Organisation', 'svt2Programme'], sujet: { gen: 'levure' } },
  { id: 'svt2-capture-recapture', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.echelles'], competences: ['C1.5', 'C2.2', 'C5.1', 'C3.4'], sorte: 'sujet', duree: '55 min',
    titre: 'Mesurer la biodiversité : estimer un effectif, comparer deux milieux',
    resume: 'Estimer l’effectif d’une population d’escargots par capture-marquage-recapture, discuter les conditions de validité de la méthode, puis comparer la biodiversité spécifique d’une pelouse tondue et d’une prairie fauchée une fois par an.',
    deroule: ['Présenter le principe de la capture-marquage-recapture (document 1) ; si possible, le simuler avec des haricots dans un sac.',
      'Partie 1 : calculs des effectifs, moyenne, conditions de validité (questions 1 à 4).',
      'Partie 2 : relevés de quadrats, richesse spécifique, part de l’espèce dominante (questions 5 et 6).',
      'Mise en commun : protocoles d’échantillonnage et effet des pratiques humaines sur la biodiversité.'],
    variantes: ['Sortie de terrain : faire les relevés de quadrats dans l’enceinte du lycée.', 'Participer à un programme de sciences participatives sur la biodiversité.'],
    source: ['svt2Biodiversite', 'svt2Programme'], sujet: { gen: 'captureRecapture' } },
  { id: 'svt2-savoir-opinion', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.forces', 't1.bio.echelles'], competences: ['C1.8', 'C4.1'], sorte: 'sujet', duree: '30 min',
    titre: 'Savoir scientifique, opinion ou croyance ? À propos de la biodiversité',
    resume: 'Classer des affirmations sur le vivant et la biodiversité, puis expliquer ce qui fait un savoir scientifique et ce qu’est une théorie scientifique (l’exemple de la théorie de l’évolution).',
    deroule: ['Seul : classer les affirmations (question 1).', 'Par deux : confronter les classements et repérer les désaccords.',
      'Mise en commun : critères d’un savoir scientifique (questions 2 et 3).'],
    variantes: ['Faire écrire aux élèves leurs propres affirmations à classer.', 'Lier à l’histoire des sciences : situer quelques grandes découvertes sur l’évolution.'],
    source: ['svt2Biodiversite'], sujet: { gen: 'savoirOpinion' } },
  // SVT seconde — thème 2
  { id: 'svt2-courant-sediments', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.geo.erosion', 't2.geo.sedim'], competences: ['C1.3', 'C1.4', 'C2.2'], sorte: 'sujet', duree: '50 min',
    titre: 'La vitesse du courant et le transport des sédiments',
    resume: 'Des résultats d’une maquette (gouttière inclinée) relient la taille des particules à la vitesse nécessaire pour les mettre en mouvement et à celle en dessous de laquelle elles se déposent. Les élèves les appliquent à une rivière, de la montagne à la mer, puis conçoivent une expérience.',
    materiel: ['Si possible : gouttière, mélange de sable et de graviers, seau, chronomètre pour réaliser la maquette.'],
    deroule: ['Observer ou réaliser la maquette ; présenter le tableau de résultats (document 1).',
      'Questions 1 et 2 : lire le tableau et l’appliquer aux trois tronçons de la rivière.',
      'Question 3 : expliquer le tri des sédiments le long d’un cours d’eau.',
      'Question 4 : concevoir un protocole pour tester l’effet de la pente.'],
    variantes: ['Faire tracer les deux séries de vitesses en fonction de la taille des particules.', 'Lier à un paysage local : où se déposent les sédiments de la rivière la plus proche ?'],
    source: ['svt2Geosciences', 'svt2Programme'], sujet: { gen: 'sediments' } },
  { id: 'svt2-engrais-azote', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.agro.struct', 't2.agro.durable'], competences: ['C1.4', 'C1.6', 'C4.2', 'C5.3'], sorte: 'sujet', duree: '55 min',
    titre: 'Engrais azotés : produire plus, à quel prix ?',
    resume: 'Rendement d’un blé et pertes de nitrates selon la dose d’engrais azoté : les élèves tracent la courbe, calculent les gains de rendement par tranche, expliquent le plateau (autres facteurs limitants) et argumentent un choix de dose durable.',
    deroule: ['Rappeler ce qu’est un agrosystème : biomasse exportée, intrants pour fertiliser le sol.',
      'Tracer la courbe et calculer les gains par tranche (questions 1 et 2).',
      'Expliquer le plateau (question 3), décrire les pertes de nitrates (question 4).',
      'Argumenter un choix de dose (question 5) : mise en commun sur la gestion durable des agrosystèmes.'],
    variantes: ['Débat argumenté : rôle de l’agriculteur, du consommateur, de la collectivité.', 'Visite d’une exploitation agricole proche pour recueillir des données réelles.'],
    source: ['svt2Agrosystemes', 'svt2Programme'], sujet: { gen: 'azote' } },
  // SVT seconde — thème 3
  { id: 'svt2-microbiote-antibiotiques', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.micro.microbiote'], competences: ['C1.4', 'C1.5', 'C5.2'], sorte: 'sujet', duree: '50 min',
    titre: 'Notre microbiote : combien de bactéries, et que lui font les antibiotiques ?',
    resume: 'Calculer la part des bactéries parmi les cellules d’un être humain, puis suivre la diversité du microbiote intestinal avant, pendant et après un traitement antibiotique : les élèves tracent la courbe, chiffrent la baisse et argumentent un usage raisonné des antibiotiques.',
    deroule: ['Question d’accroche : « Sommes-nous plus humains que bactériens ? » (question 1).',
      'Tracer et décrire l’évolution de la diversité du microbiote (questions 2 et 3).',
      'Mise en commun : rôles du microbiote (digestion, immunité), d’où l’usage raisonné des antibiotiques (question 4).'],
    variantes: ['Version guidée : rappel du calcul d’un pourcentage.', 'Prolongement : analyser et critiquer des affirmations sur le microbiote trouvées en ligne.'],
    source: ['svt2Microorganismes', 'svt2Programme'], sujet: { gen: 'microbiote' } },
  { id: 'svt2-recherche-fiable', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.hormones'], competences: ['C4.4', 'C4.3', 'C5.2'], sorte: 'sujet', duree: '45 min',
    titre: 'Chercher une information de santé fiable : la contraception d’urgence',
    resume: 'Partir de questions que se posent des élèves sur la contraception d’urgence pour construire une recherche : questions précises, mots-clés, critères de fiabilité des sources, personnes ressources. La fiche porte sur la méthode, pas sur un contenu médical.',
    deroule: ['Situation de départ : les questions d’une élève (que contient-elle ? est-elle efficace ? est-elle dangereuse ?).',
      'Par deux : reformuler en questions précises et choisir des mots-clés (questions 1 et 2).',
      'Évaluer trois sources avec la grille (question 3) ; si le lycée le permet, faire la recherche en ligne.',
      'Mise en commun : critères de fiabilité, personnes ressources (question 4).'],
    variantes: ['Associer l’infirmière ou l’infirmier scolaire à la mise en commun.', 'Adopter une approche positive et non anxiogène, comme le recommande la ressource.'],
    source: ['svt2Procreation'], sujet: { gen: 'rechercheFiable' } },

  // SVT seconde — activités ajoutées en v1.75 (idées Eduscol et académies, une compétence de communication mise en avant à chaque fois)
  { id: 'svt2-palu-moustiques', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.micro.pathogenes'], competences: ['C4.2', 'C1.4', 'C3.2'], sorte: 'sujet', duree: '40 min',
    titre: 'Quel moustique transmet le paludisme ? Présenter puis interpréter des résultats',
    resume: 'Une expérience historique de recherche du moustique vecteur : des moustiques de trois genres piquent une personne malade, puis on recherche le parasite dans leur corps. Les élèves présentent les résultats sous forme de tableau, puis les interprètent (je vois, je sais, je conclus).',
    deroule: ['Situation : à la fin du XIXe siècle, le paludisme et certains moustiques occupent les mêmes régions d’Italie.', 'Formuler collectivement des hypothèses.',
      'Construire le tableau de résultats (question 1), avec les critères de réussite.', 'Interpréter et conclure (questions 2 et 3), puis prolonger sur la lutte contre le vecteur.'],
    variantes: ['Faire les deux compétences sur deux séances : le tableau, puis l’interprétation.', 'Remédiation : donner la structure du tableau (lignes et colonnes) et ne faire remplir que les cases.'],
    source: ['amiensPaludisme1', 'amiensPaludisme2', 'svt2Microorganismes'], sujet: { gen: 'moustiques' } },
  { id: 'svt2-chikungunya-climat', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.micro.pathogenes'], competences: ['C4.1', 'C3.3', 'C1.6'], sorte: 'sujet', duree: '50 min',
    titre: 'Le moustique tigre gagne du terrain : construire un texte argumenté',
    resume: 'À partir de données sur la progression du moustique tigre en France, sur l’effet de la température sur le virus et sur les étés futurs, les élèves rédigent un texte argumenté : le risque de chikungunya peut-il augmenter en France ?',
    deroule: ['Rappeler la notion de vecteur et de maladie vectorielle.', 'Extraire une information utile de chaque document (questions 1 à 3).',
      'Rédiger le texte argumenté (question 4) en s’aidant des critères de réussite.', 'Mise en commun : changement climatique et extension des maladies vectorielles, gestes de prévention.'],
    variantes: ['Version guidée : un plan de texte en trois idées est proposé.', 'Faire relire le texte par un camarade avec la grille de critères.'],
    source: ['amiensChikungunya', 'svt2Microorganismes'], sujet: { gen: 'chikungunya' } },
  { id: 'svt2-comparer-maladies', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.micro.pathogenes'], competences: ['C3.3', 'C5.3'], sorte: 'sujet', duree: '55 min',
    titre: 'Transmission directe ou vectorielle ? Comparer deux maladies',
    resume: 'Recenser et organiser des informations sur une maladie à transmission directe (VIH) et une maladie vectorielle (paludisme) dans un tableau comparatif, puis classer des mesures de prévention individuelles et collectives.',
    deroule: ['Par deux : chaque élève lit le document d’une maladie.', 'Compléter ensemble le tableau comparatif (question 1).', 'Classer les mesures de prévention (question 2), puis répondre à la question de synthèse (question 3).'],
    variantes: ['Observer un frottis sanguin d’une personne atteinte de paludisme au microscope.', 'Remplacer le paludisme par une maladie d’intérêt local (dengue, maladie de Lyme…).'],
    source: ['guyanePathogenes', 'svt2Programme'], sujet: { gen: 'maladies' } },
  { id: 'svt2-erosion-ruissellement', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.geo.humain', 't2.agro.durable'], competences: ['C4.1', 'C4.2', 'C5.1'], sorte: 'sujet', duree: '55 min',
    titre: 'Sols nus, villes et coulées de boue : les activités humaines favorisent-elles l’érosion ?',
    resume: 'Une expérience de pluie simulée sur un sol nu et un sol couvert de végétation, et des données sur l’artificialisation des sols : les élèves tracent les courbes, puis construisent un texte argumenté sur le rôle des activités humaines dans l’érosion des sols.',
    materiel: ['Si possible : deux bacs de terre (l’un nu, l’autre couvert de gazon), arrosoir, récipients gradués.'],
    deroule: ['Réaliser ou présenter l’expérience de pluie simulée.', 'Tracer les deux courbes (question 1) et les comparer (question 2).', 'Exploiter le document sur l’artificialisation (question 3).', 'Rédiger le texte argumenté (question 4).'],
    variantes: ['Étudier une commune proche à partir d’une base de données des risques naturels.', 'Débat : quelles pratiques agricoles limitent l’érosion ?'],
    source: ['amiensErosion', 'svt2Geosciences'], sujet: { gen: 'ruissellement' } },
  { id: 'svt2-coccinelles-allele', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.echelles'], competences: ['C4.1', 'C1.4'], sorte: 'sujet', duree: '45 min',
    titre: 'Les motifs des coccinelles : expliquer la diversité des phénotypes',
    resume: 'Les coccinelles d’une même espèce ont des taches très variées. Un gène contrôle ces motifs ; sa séquence diffère selon les individus. Les élèves comparent les séquences, puis rédigent un texte explicatif reliant mutation, allèles et phénotypes.',
    deroule: ['Observer la diversité des motifs (introduction).', 'Exploiter le document sur le rôle du gène (question 1).', 'Comparer les séquences et repérer les différences (question 2).', 'Rédiger le texte explicatif (question 3) avec les critères de réussite.'],
    variantes: ['Faire la comparaison de séquences avec un logiciel.', 'Version guidée : idées-clés à relier données dans le désordre.'],
    source: ['amiensCoccinelles', 'svt2Biodiversite'], sujet: { gen: 'coccinelles' } },
  { id: 'svt2-agro-flux', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.agro.struct'], competences: ['C3.3', 'C4.1', 'C5.1', 'C5.3'], sorte: 'sujet', duree: '50 min',
    titre: 'Un champ de maïs et une prairie naturelle : flux de matière et intrants',
    resume: 'Comparer la biomasse produite, exportée et les intrants d’un agrosystème et d’un écosystème, calculer la part exportée, puis rédiger un texte argumenté : un agrosystème couvre des besoins humains mais réclame des intrants.',
    deroule: ['Rappeler les notions de biomasse, d’exportation et d’intrant.', 'Calculs et comparaison (questions 1 et 2).', 'Texte argumenté (question 3), puis discussion sur les modèles agricoles.'],
    variantes: ['Visite d’une exploitation agricole pour recueillir des données réelles.', 'Comparer avec un exemple d’agriculture vivrière.'],
    source: ['amiensAgrosystemes', 'svt2Agrosystemes'], sujet: { gen: 'agroFlux' } },
  { id: 'svt2-phalenes-selection', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.forces'], competences: ['C1.4', 'C1.8', 'C4.2'], sorte: 'sujet', duree: '50 min',
    titre: 'Phalènes claires ou sombres : la sélection naturelle à l’œuvre',
    resume: 'Les mécanismes de l’évolution (mutation, dérive, sélection naturelle, migration) puis le suivi de la proportion de papillons sombres dans deux forêts, l’une aux troncs noircis par la pollution : les élèves tracent les courbes et identifient le mécanisme en jeu.',
    deroule: ['Lire le texte sur les mécanismes de l’évolution et les classer (question 1).', 'Tracer les deux courbes (question 2).', 'Interpréter (question 3) et relier au retour des troncs clairs (question 4).'],
    variantes: ['Utiliser un logiciel de simulation de la prédation des phalènes, et discuter des limites du modèle.', 'Recherche documentaire : l’exemple réel de la phalène du bouleau en Angleterre.'],
    source: ['guyanePhalenes', 'svt2Biodiversite'], sujet: { gen: 'phalenes' } },
  { id: 'svt2-echelles-tailles', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.org.cellules'], competences: ['C1.7', 'C1.5', 'C2.1'], sorte: 'sujet', duree: '40 min',
    titre: 'De l’organisme à la molécule : calculer des tailles réelles',
    resume: 'À partir de mesures faites sur des images (photographies, microscopie optique et électronique) et de leur grossissement, les élèves calculent des tailles réelles, les convertissent et rangent les objets par échelle : organe, tissu, cellule, organite, molécule.',
    deroule: ['Rappeler la relation taille réelle = taille mesurée / grossissement et les unités (mm, µm, nm).', 'Compléter le tableau de calculs (question 1).', 'Ranger les objets par échelle (question 2).'],
    variantes: ['Mesurer soi-même une cellule au microscope avec un micromètre.', 'Version guidée : tableau de conversion des unités.'],
    source: ['svt2Organisation', 'svt2Programme'], sujet: { gen: 'echelles' } },
  { id: 'svt2-variabilite-coquilles', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.echelles'], competences: ['C4.3', 'C1.5', 'C1.6'], sorte: 'sujet', duree: '55 min',
    titre: 'La variabilité des coquilles d’escargots : traiter une série de mesures',
    resume: 'Quarante coquilles d’escargots de la même espèce mesurées par la classe : les élèves regroupent les mesures par classes de taille, calculent la moyenne, construisent l’histogramme (sur papier ou au tableur) et discutent des causes de la variabilité.',
    materiel: ['Si possible : coquilles vides, pieds à coulisse ; un tableur.'],
    deroule: ['Mesurer de vraies coquilles si possible, sinon utiliser les mesures du sujet.', 'Compter les effectifs par classe et calculer la moyenne (questions 1 et 2).', 'Construire l’histogramme (question 3), puis discuter des causes (question 4).', 'Au tableur : formules MOYENNE et NB.SI.ENS.'],
    variantes: ['Comparer deux populations (bois et prairie).', 'Version guidée : formules du tableur données.'],
    source: ['svt2Biodiversite', 'svt2Programme'], sujet: { gen: 'coquilles' } },
  { id: 'svt2-van-helmont', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.org.metab'], competences: ['C1.1', 'C1.2', 'C1.3', 'C1.8'], sorte: 'sujet', duree: '45 min',
    titre: 'D’où vient la matière d’un arbre ? Une expérience historique',
    resume: 'L’expérience du saule de Van Helmont (XVIIe siècle) : l’arbre a beaucoup grossi, la terre presque pas. Les élèves identifient l’hypothèse testée, la conclusion de l’époque, ses limites, puis proposent une stratégie pour tester le rôle de l’air : vers la notion d’autotrophie.',
    deroule: ['Lire l’expérience et calculer les variations de masse (questions 1 et 2).', 'Discuter la conclusion de Van Helmont (question 3).', 'Proposer une stratégie pour tester une autre hypothèse (question 4).', 'Mise en commun : les végétaux chlorophylliens fabriquent leur matière à partir d’eau, de sels minéraux et du CO2 de l’air.'],
    variantes: ['Situer dans le temps d’autres découvertes sur la nutrition des plantes.', 'Lier à l’enseignement scientifique de première (photosynthèse).'],
    source: ['svt2Organisation', 'svt2Programme'], sujet: { gen: 'vanHelmont' } },
  { id: 'svt2-securite-labo', discipline: 'svt', niveau: '2nde', theme: 'm', thematiques: ['m.securite'], competences: ['C5.4', 'C3.1'], sorte: 'sujet', duree: '30 min',
    titre: 'Élaborer les règles de sécurité du laboratoire',
    resume: 'Pour chaque situation de travaux pratiques, les élèves identifient le risque et proposent la règle qui le prévient, puis rédigent ensemble une charte de sécurité de la classe.',
    deroule: ['En début d’année, avant les premiers travaux pratiques.', 'Par deux : compléter le tableau situation, risque, règle (question 1).', 'Mise en commun et rédaction collective de la charte (question 2) ; affichage dans la salle.'],
    variantes: ['Repérer dans la salle les équipements de sécurité (douche, extincteur, rince-œil).', 'Revenir sur la charte avant chaque manipulation à risque.'],
    source: ['svt2Organisation', 'svtConditions', 'lyonSecurite'], sujet: { gen: 'securite' } },
  { id: 'svt2-dessin-observation', discipline: 'svt', niveau: '2nde', theme: 'm', thematiques: ['t1.org.cellules', 'm.demarche'], competences: ['C3.2', 'C4.2'], sorte: 'sujet', duree: '45 min',
    titre: 'Garder trace d’une observation au microscope : le dessin d’observation',
    resume: 'Observer des cellules (épiderme d’oignon ou cellules buccales) et en faire un dessin d’observation qui respecte les règles : titre, grossissement, légendes, traits nets. Une grille d’autoévaluation accompagne la fiche.',
    materiel: ['Microscopes, lames et lamelles, oignon, eau iodée ou bleu de méthylène.'],
    deroule: ['Réaliser la préparation et trouver une zone nette.', 'Dessiner dans le cadre en suivant les règles (question 1).', 'S’autoévaluer avec la grille (question 2), puis corriger le dessin.'],
    variantes: ['Comparer avec une image de microscopie électronique de la même cellule.', 'Photographier l’observation avec un téléphone et la légender.'],
    source: ['svt2Programme', 'svt2Organisation'], sujet: { gen: 'dessin' } },
  { id: 'svt2-projet-inventaire', discipline: 'svt', niveau: '2nde', theme: 'm', thematiques: ['m.demarche', 't1.bio.echelles'], competences: ['C3.4', 'C3.1', 'C1.1', 'C3.2'], sorte: 'sujet', duree: '2 séances',
    titre: 'Projet : inventaire participatif de la biodiversité du lycée',
    resume: 'Organiser un inventaire de la biodiversité dans l’enceinte du lycée comme un projet d’équipe : question, protocole d’échantillonnage commun, répartition des rôles, calendrier, partage des données avec un programme de sciences participatives.',
    deroule: ['Séance 1 : choisir la question et le protocole commun, répartir les rôles (questions 1 à 3).', 'Relevés sur le terrain par équipes.', 'Séance 2 : mise en commun des données et bilan du travail d’équipe (question 4).'],
    variantes: ['Associer les élèves d’une autre classe pour comparer deux zones.', 'Présenter les résultats à l’oral à la classe.'],
    source: ['svt2Biodiversite'], sujet: { gen: 'projetInventaire' } },

  // SVT seconde — évaluations types (barème sur 20 et grille de compétences, degrés 1 à 4)
  { id: 'svt2-eval-metabolisme', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.org.metab'], competences: ['C1.4', 'C4.2', 'C1.3', 'C4.5'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : autotrophes et hétérotrophes, le métabolisme des cellules',
    resume: 'Des mesures de dioxygène dans une suspension d’algues unicellulaires, à la lumière puis à l’obscurité, et dans une suspension de levures : graphique, calculs, interprétation et conclusion sur les métabolismes autotrophe et hétérotrophe.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème question par question et la grille de compétences (degrés 1 à 4).'],
    variantes: ['Version guidée pour les élèves qui en ont besoin (coups de pouce, même barème).', 'Plusieurs versions (A à D) pour limiter la copie.'],
    source: ['svt2Organisation', 'svt2Programme'], sujet: { gen: 'evalMetabolisme' } },
  { id: 'svt2-eval-evolution', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.forces', 't1.bio.echelles'], competences: ['C1.4', 'C1.3', 'C4.1'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : biodiversité et évolution chez l’escargot des haies',
    resume: 'Couleur de la coquille et prédation par les grives dans deux milieux : les élèves calculent des pourcentages, comparent, expliquent la sélection naturelle et relient la couleur à des allèles d’un gène.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Biodiversite', 'guyanePhalenes'], sujet: { gen: 'evalEvolution' } },
  { id: 'svt2-eval-erosion', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.geo.humain', 't2.geo.erosion'], competences: ['C1.4', 'C4.2', 'C5.1'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : érosion, transport et activités humaines',
    resume: 'Pertes de terre selon la pente et le couvert végétal de parcelles d’essai : lecture de tableau, graphique à trois courbes, interprétation, mesures pour limiter l’érosion et conséquences en aval.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Geosciences', 'amiensErosion'], sujet: { gen: 'evalErosion' } },
  { id: 'svt2-eval-paludisme', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.micro.pathogenes'], competences: ['C1.4', 'C1.6', 'C5.2'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : le paludisme, une maladie vectorielle',
    resume: 'Nombre de cas de paludisme et pluies mois par mois dans une région tropicale, densité de moustiques : les élèves décrivent, mettent en relation (décalage dans le temps), expliquent par le cycle du moustique et classent des mesures de lutte.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Microorganismes', 'amiensAgents', 'amiensPaludisme2'], sujet: { gen: 'evalPaludisme' } },
  { id: 'svt2-eval-protocole', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.org.metab', 'm.demarche'], competences: ['C2.2', 'C1.3', 'C1.4'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : concevoir un protocole, la température et la fermentation',
    resume: 'Les élèves conçoivent un protocole pour tester l’effet de la température sur la fermentation des levures (paramètre unique, témoin, mesure), puis interprètent des résultats fournis.',
    deroule: ['Évaluation individuelle.', 'Le corrigé indique le barème, les éléments attendus du protocole et la grille de compétences.'],
    variantes: ['Faire réaliser le protocole en classe à la séance suivante.', 'Version guidée avec coups de pouce.'],
    source: ['svt2Organisation', 'svt2Programme'], sujet: { gen: 'evalProtocole' } },

  // SVT seconde — ajoutées en v1.76 : une activité et une évaluation par partie du programme, en priorité la géologie
  { id: 'svt2-roches-detritiques', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.geo.sedim'], competences: ['C1.4', 'C1.3', 'C3.3'], sorte: 'sujet', duree: '55 min',
    titre: 'Conglomérat, grès ou pélite ? Des roches détritiques racontent leur milieu de formation',
    resume: 'Des échantillons de roches observés à la loupe (taille et forme des grains, nature du liant, test à l’acide) : les élèves les nomment, reconstituent leur milieu de dépôt par actualisme, puis calculent la perte d’eau d’un sable enfoui (compaction).',
    materiel: ['Si possible : échantillons de conglomérat, grès et pélite, loupe binoculaire, acide chlorhydrique dilué, lunettes.'],
    deroule: ['Observer de vraies roches si possible, sinon exploiter les observations du document 1.', 'Nommer chaque roche avec la clé (question 1) et expliquer le test à l’acide (question 2).',
      'Reconstituer le milieu de dépôt de chaque roche par actualisme (questions 3 et 4).', 'Calculer la perte d’eau liée à l’enfouissement et décrire le passage du sédiment à la roche (questions 5 et 6).'],
    variantes: ['Sortie de terrain : observer un affleurement proche du lycée.', 'Version guidée : la clé de détermination est rappelée sous la question.'],
    source: ['svt2Geosciences', 'amiensHistoireGeol', 'svt2Programme'], sujet: { gen: 'rochesDetritiques' } },
  { id: 'svt2-alteration-climat', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.geo.erosion'], competences: ['C1.6', 'C1.4', 'C4.2'], sorte: 'sujet', duree: '55 min',
    titre: 'Granite, calcaire, grès : quelle roche s’altère le plus vite, et sous quel climat ?',
    resume: 'Des mesures de matières dissoutes dans des rivières drainant des roches différentes sous des climats différents, et une expérience d’attaque de roches broyées : les élèves relient l’intensité de l’altération à la nature de la roche, à la température et aux pluies.',
    materiel: ['Si possible : granite sain et granite altéré (arène), calcaire, eau gazeuse ou acide dilué, balance.'],
    deroule: ['Observer un granite sain et un granite altéré : qu’est-ce qui a changé ?', 'Exploiter l’expérience d’attaque des roches (questions 1 et 2).',
      'Tracer et exploiter les données des bassins versants (questions 3 et 4).', 'Conclure : un effet, plusieurs causes (question 5).'],
    variantes: ['Mesurer la conductivité de l’eau de pluie et d’une source locale.', 'Version guidée : un tableau pour comparer les bassins deux à deux.'],
    source: ['svt2Geosciences', 'toulouseAlteration', 'svt2Programme'], sujet: { gen: 'alteration' } },
  { id: 'svt2-materiaux-sedimentation', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.geo.humain'], competences: ['C5.3', 'C1.5', 'C3.3'], sorte: 'sujet', duree: '50 min',
    titre: 'Une maison en sédiments : les matériaux de construction et leur extraction',
    resume: 'Les matériaux d’une maison (béton, briques, tuiles, verre, enduit) viennent pour beaucoup de l’érosion et de la sédimentation. Les élèves retrouvent leur origine, calculent la masse de granulats d’un chantier et la consommation d’une commune, puis discutent des effets de l’extraction en rivière.',
    deroule: ['Repérer les matériaux du lycée ou de sa maison (introduction).', 'Associer chaque matériau à sa roche ou à son sédiment d’origine (question 1).',
      'Calculs : granulats d’une maison, consommation d’une commune (questions 2 et 3).', 'Conséquences de l’extraction et solutions (questions 4 et 5).'],
    variantes: ['Visite ou étude d’une carrière ou d’une gravière proche.', 'Débat sur le recyclage des matériaux de démolition.'],
    source: ['svt2Geosciences', 'svt2Programme'], sujet: { gen: 'materiaux' } },
  { id: 'svt2-sol-decomposeurs', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.agro.sols'], competences: ['C2.2', 'C1.4', 'C3.2'], sorte: 'sujet', duree: '55 min',
    titre: 'Qui fait disparaître les feuilles mortes ? Les êtres vivants du sol et le cycle de la matière',
    resume: 'Des sachets de litière à mailles fines ou larges enterrés pendant un an, et un comptage des animaux du sol (appareil de Berlese) : les élèves tracent la décomposition, identifient le rôle des animaux et des microorganismes, puis construisent le cycle de la matière.',
    materiel: ['Si possible : appareil de Berlese, litière, loupe binoculaire, clé de détermination simple des animaux du sol.'],
    deroule: ['Extraire les animaux d’une litière avec l’appareil de Berlese (ou exploiter le document 2).', 'Tracer la décomposition et comparer les deux sachets (questions 1 et 2).',
      'Exploiter les régimes alimentaires (question 3).', 'Construire le schéma du cycle de la matière (question 4) et relier à la fertilité (question 5).'],
    variantes: ['Comparer la litière d’une forêt et celle d’un champ labouré.', 'Version guidée : les étiquettes du schéma sont données.'],
    source: ['svt2Agrosystemes', 'normandieLitiere', 'amiensCycleMatiere'], sujet: { gen: 'litiere' } },
  { id: 'svt2-puberte-sry', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.puberte'], competences: ['C1.4', 'C1.3', 'C4.2'], sorte: 'sujet', duree: '50 min',
    titre: 'Du gène SrY à la puberté : comment se met en place l’appareil sexuel ?',
    resume: 'Des cas où le caryotype et l’anatomie ne concordent pas montrent le rôle du gène SrY dans la différenciation des gonades ; des dosages de testostérone et d’œstrogènes selon l’âge montrent le rôle des hormones sexuelles à la puberté.',
    deroule: ['Rappeler le caryotype humain et les chromosomes sexuels.', 'Exploiter les cas du document 1 (questions 1 et 2).',
      'Tracer les dosages hormonaux (question 3), les décrire (question 4).', 'Construire un schéma fonctionnel de la fécondation à la puberté (question 5).'],
    variantes: ['Démarche historique : les expériences de castration et de greffe chez l’animal.', 'Associer l’infirmière ou l’infirmier scolaire à la séquence d’éducation à la sexualité.'],
    source: ['svt2Procreation', 'amiensSexe'], sujet: { gen: 'puberte' } },
  { id: 'svt2-pilule-hormones', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.hormones'], competences: ['C1.4', 'C4.1', 'C5.2'], sorte: 'sujet', duree: '55 min',
    titre: 'Les hormones du cycle et le mode d’action de la pilule combinée',
    resume: 'Des dosages de LH, FSH, œstradiol et progestérone au cours d’un cycle, puis sous pilule combinée : les élèves repèrent le pic de LH et l’ovulation, puis expliquent comment des molécules de synthèse leurrent l’hypothalamus et l’hypophyse.',
    deroule: ['Rappeler le dispositif hypothalamus, hypophyse, ovaires.', 'Exploiter les dosages du cycle (questions 1 et 2).', 'Comparer avec les dosages sous pilule (question 3).', 'Rédiger l’explication (question 4), puis discuter des autres modes de contraception (question 5).'],
    variantes: ['Prolonger sur la contraception d’urgence et la protection contre les IST (préservatif).', 'Version guidée : idées-clés à relier données dans le désordre.'],
    source: ['svt2Procreation', 'amiensPilule'], sujet: { gen: 'pilule' } },
  { id: 'svt2-plaisir-recompense', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.plaisir'], competences: ['C1.4', 'C1.6', 'C3.3'], sorte: 'sujet', duree: '45 min',
    titre: 'Le circuit de la récompense : une base biologique du plaisir',
    resume: 'Des données d’imagerie cérébrale (IRM fonctionnelle) montrent que des expériences agréables très différentes activent les mêmes zones du cerveau. Les élèves en déduisent l’existence d’un circuit de la récompense, puis distinguent les composantes biologique, psycho-affective et sociale de la sexualité.',
    deroule: ['Situation : pourquoi certaines activités procurent-elles du plaisir ?', 'Exploiter les données d’imagerie (questions 1 et 2).', 'Relier circuit de la récompense et comportements (question 3).', 'Classer les affirmations selon les composantes de la sexualité (question 4).'],
    variantes: ['Travailler avec l’infirmière ou l’infirmier scolaire.', 'Prolonger sur les addictions qui détournent le circuit de la récompense.'],
    source: ['svt2Procreation', 'svt2Programme'], sujet: { gen: 'recompense' } },
  { id: 'svt2-selection-sexuelle', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.comm'], competences: ['C1.4', 'C1.3', 'C4.1'], sorte: 'sujet', duree: '55 min',
    titre: 'La longue queue du veuve : communication et sélection sexuelle',
    resume: 'Les élèves identifient émetteur, récepteur, message et canal dans plusieurs exemples de communication animale, puis exploitent une expérience où l’on allonge ou raccourcit la queue de mâles d’un oiseau : le succès reproducteur suit la longueur de la queue. Ils discutent l’avantage d’un caractère extravagant.',
    deroule: ['Situation : la parade du paon ou un chant d’oiseau entendu au lycée.', 'Compléter le tableau de communication (question 1).', 'Exploiter l’expérience (questions 2 et 3).', 'Discuter le coût et l’avantage du caractère (question 4).'],
    variantes: ['Enregistrer des chants d’oiseaux et les comparer avec un logiciel (sonagramme).', 'Comparer avec les bois des cerfs ou les cornes des scarabées.'],
    source: ['svt2Biodiversite', 'amiensPaon'], sujet: { gen: 'selectionSexuelle' } },
  { id: 'svt2-derive-genetique', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.forces'], competences: ['C4.2', 'C1.4', 'C1.5'], sorte: 'sujet', duree: '50 min',
    titre: 'Le hasard fait évoluer les petites populations : la dérive génétique',
    resume: 'Trois populations d’un même lézard, isolées sur des îles de tailles différentes, partent de la même fréquence d’un allèle neutre. Les fréquences sont simulées génération après génération (vrai tirage au hasard) : les élèves tracent les courbes et montrent que la dérive est plus rapide dans les petites populations.',
    materiel: ['Si possible : un logiciel de simulation de la dérive génétique, ou des billes de deux couleurs.'],
    deroule: ['Simuler une génération avec des billes : tirer au hasard les allèles de la génération suivante.', 'Tracer les trois courbes (question 1).', 'Comparer et expliquer (questions 2 et 3).', 'Distinguer dérive et sélection naturelle (question 4).'],
    variantes: ['Comparer plusieurs tirages : chaque version du sujet donne un autre résultat, comme dans la nature.', 'Version guidée : la définition de la fréquence allélique est rappelée.'],
    source: ['svt2Biodiversite', 'amiensDerive'], sujet: { gen: 'derive' } },
  { id: 'svt2-crises-biologiques', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.temps'], competences: ['C4.1', 'C1.5', 'C5.3'], sorte: 'sujet', duree: '55 min',
    titre: 'Les crises biologiques : hier les ammonites, aujourd’hui une sixième crise ?',
    resume: 'Le nombre de familles d’animaux marins au cours des temps géologiques, la disparition des espèces à la limite Crétacé-Paléocène et des taux d’extinction actuels : les élèves calculent, comparent et rédigent un texte argumenté sur l’existence d’une crise actuelle de la biodiversité.',
    deroule: ['Rappeler la notion de fossile et l’échelle des temps géologiques.', 'Exploiter la courbe de la biodiversité marine (questions 1 et 2).', 'Calculs sur la crise Crétacé-Paléocène et la crise actuelle (questions 3 et 4).', 'Texte argumenté (question 5).'],
    variantes: ['Observer des microfossiles (foraminifères) de part et d’autre de la limite Crétacé-Paléocène.', 'Situer les grandes découvertes sur les extinctions dans le temps.'],
    source: ['svt2Biodiversite', 'amiensCrise'], sujet: { gen: 'crises' } },

  // Évaluations types ajoutées en v1.76
  { id: 'svt2-eval-roches', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.geo.sedim', 't2.geo.erosion'], competences: ['C1.4', 'C4.2', 'C1.3'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : une carotte de forage, du sédiment à la roche détritique',
    resume: 'Une carotte de forage traverse plusieurs couches de roches détritiques : les élèves construisent l’histogramme de la taille des grains d’un échantillon, nomment les roches, reconstituent l’évolution du milieu (montée ou baisse du niveau marin) et expliquent la formation d’une roche.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Geosciences', 'amiensHistoireGeol'], sujet: { gen: 'evalRoches' } },
  { id: 'svt2-eval-falaise', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.geo.humain', 't2.geo.erosion'], competences: ['C1.5', 'C1.4', 'C5.1'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : le recul d’une falaise, un risque lié à l’érosion',
    resume: 'Des mesures du recul d’une falaise littorale depuis 1950 : les élèves calculent une vitesse de recul, prévoient quand des habitations seront menacées, relient le recul à la nature de la roche et discutent des aménagements.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Geosciences', 'svt2Programme'], sujet: { gen: 'evalFalaise' } },
  { id: 'svt2-eval-sols', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.agro.sols', 't2.agro.durable'], competences: ['C1.4', 'C1.6', 'C5.3'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : les vers de terre, la matière organique et la fertilité du sol',
    resume: 'Des densités de vers de terre et des teneurs en matière organique selon les pratiques agricoles (labour, semis direct, prairie), et le rendement d’une culture : calculs, interprétation, rôle des êtres vivants du sol et choix d’une pratique durable.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Agrosystemes', 'amiensCycleMatiere'], sujet: { gen: 'evalSols' } },
  { id: 'svt2-eval-hormones', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.hormones', 't3.proc.puberte'], competences: ['C1.4', 'C4.2', 'C4.1'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : hormones et procréation, de l’ovulation à la contraception',
    resume: 'Concentrations de LH et de progestérone au cours de deux cycles, avec ou sans pilule progestative, et une expérience historique d’ablation de l’hypophyse : graphique, interprétation et texte explicatif sur la commande hormonale et la contraception.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Procreation', 'amiensPilule'], sujet: { gen: 'evalHormones' } },
  { id: 'svt2-eval-communication', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.comm', 't1.bio.forces'], competences: ['C1.4', 'C2.2', 'C1.3'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : le chant des rainettes, communication et sélection sexuelle',
    resume: 'Des femelles de rainettes choisissent entre deux haut-parleurs diffusant des chants plus ou moins longs : les élèves calculent des pourcentages, identifient émetteur, récepteur et message, conçoivent un témoin et expliquent l’évolution du caractère par sélection sexuelle.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Biodiversite', 'amiensPaon'], sujet: { gen: 'evalCommunication' } },

  // SVT seconde — ajoutées en v1.77 : au moins trois ressources par thématique du programme
  { id: 'svt2-foraminiferes-kpg', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.temps'], competences: ['C1.4', 'C4.1', 'C1.5'], sorte: 'sujet', duree: '55 min',
    titre: 'Des microfossiles témoins d’une crise : les foraminifères de la limite Crétacé-Paléocène',
    resume: 'Des comptages de foraminifères (microfossiles marins) dans les marnes situées sous et sur la limite Crétacé-Paléocène : les élèves calculent la part des genres disparus, comparent les tailles, repèrent la diversification qui suit, et listent des arguments montrant une crise biologique.',
    materiel: ['Si possible : marnes du Maastrichtien et du Danien, tamis, boîtes de Pétri, loupes binoculaires.'],
    deroule: ['Observer à la loupe des foraminifères de part et d’autre de la limite si le matériel existe ; sinon exploiter les comptages.', 'Calculs sur les genres et les tailles (questions 1 à 3).', 'Repérer la diversification dans le Danien (question 4).', 'Lister les arguments d’une crise biologique (question 5).'],
    variantes: ['Version guidée : la définition d’une crise biologique est rappelée sous les questions.', 'Prolongement : texte argumenté sur l’existence de plusieurs crises au cours des temps géologiques.'],
    source: ['svt2Biodiversite', 'amiensCrise1'], sujet: { gen: 'foraminiferes' } },
  { id: 'svt2-eval-crise-kpg', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.temps'], competences: ['C4.2', 'C1.4', 'C1.3'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : la crise Crétacé-Paléocène, extinction puis diversification',
    resume: 'Le nombre de familles de dinosaures et de mammifères de – 100 à – 40 millions d’années et la teneur en iridium de part et d’autre de la limite : graphique à deux courbes, description, interprétation des causes possibles et explication de la diversification des mammifères.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['svt2Biodiversite', 'amiensCrise'], sujet: { gen: 'evalCriseKpg' } },
  { id: 'svt2-comportement-mammiferes', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.plaisir'], competences: ['C1.4', 'C1.3', 'C1.6'], sorte: 'sujet', duree: '45 min',
    titre: 'Hormones et activité sexuelle : comparer plusieurs mammifères et l’espèce humaine',
    resume: 'Chez la rate, la jument et la femelle macaque, l’activité sexuelle se limite à une période du cycle, liée aux hormones ovariennes et à la période de fécondité. Chez la femme, elle se répartit sur tout le cycle. Les élèves comparent et en déduisent que, dans l’espèce humaine, l’activité sexuelle est liée aussi au cerveau et au plaisir.',
    deroule: ['Exploiter le tableau des quatre espèces (questions 1 et 2).', 'Comparer avec l’espèce humaine (question 3).', 'Formuler une hypothèse (question 4), à tester ensuite avec les expériences d’Olds et Milner ou l’imagerie cérébrale.'],
    variantes: ['Aborder la séance avec l’infirmière ou l’infirmier scolaire.', 'Prolonger par l’activité sur le circuit de la récompense.'],
    source: ['amiensPlaisir1', 'svt2Procreation'], sujet: { gen: 'comportementMammiferes' } },
  { id: 'svt2-eval-recompense', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.plaisir'], competences: ['C1.4', 'C4.2', 'C4.1'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : le cerveau, le plaisir et le circuit de la récompense',
    resume: 'Les expériences historiques d’Olds et Milner (autostimulation chez le rat selon la zone du cerveau stimulée) et des mesures d’activité cérébrale chez l’être humain : graphique, interprétation (je vois, je sais, je conclus) et texte explicatif sur la composante biologique du plaisir.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['amiensPlaisir2', 'amiensPlaisir1', 'versaillesPlaisir'], sujet: { gen: 'evalRecompense' } },
  { id: 'svt2-microbiote-fibres', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.micro.microbiote'], competences: ['C1.4', 'C4.2', 'C5.2'], sorte: 'sujet', duree: '55 min',
    titre: 'Le microbiote se met en place dès la naissance et dépend de notre alimentation',
    resume: 'La diversité du microbiote intestinal d’enfants suivis de la naissance à trois ans, puis l’effet d’un régime pauvre ou riche en fibres sur la diversité des bactéries et sur leur production d’acides gras par fermentation des fibres : graphique, calculs et conseil argumenté.',
    deroule: ['Rappeler ce qu’est le microbiote et ses rôles (digestion, immunité).', 'Partie 1 : tracer et décrire (questions 1 et 2).', 'Partie 2 : calculs et interprétation (questions 3 et 4).', 'Argumenter un conseil alimentaire (question 5).'],
    variantes: ['Relever pendant une semaine les aliments riches en fibres de son alimentation.', 'Version guidée : rappel du calcul d’une augmentation en pourcentage.'],
    source: ['svt2Microorganismes', 'svt2Programme'], sujet: { gen: 'microbioteFibres' } },
  { id: 'svt2-eval-microbiote', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.micro.microbiote'], competences: ['C1.4', 'C4.2', 'C1.6'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : le microbiote intestinal influence-t-il la masse grasse ?',
    resume: 'Des souris sans microbiote reçoivent le microbiote d’une personne mince ou d’une personne obèse, élevées seules ou ensemble : les élèves construisent un diagramme, interprètent (je vois, je sais, je conclus), expliquent l’effet du co-élevage et concluent sur une maladie aux causes multiples.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['amiensObesite', 'svt2Microorganismes'], sujet: { gen: 'evalMicrobiote' } },
  { id: 'svt2-securite-pictogrammes', discipline: 'svt', niveau: '2nde', theme: 'm', thematiques: ['m.securite'], competences: ['C5.4', 'C3.3'], sorte: 'sujet', duree: '40 min',
    titre: 'Lire une étiquette de produit : pictogrammes de danger et protections',
    resume: 'Des produits utilisés en SVT (éthanol, eau de Javel, acide chlorhydrique, eau oxygénée…) : les élèves associent chaque pictogramme à son danger, choisissent les protections et le lieu de manipulation, et expliquent pourquoi une solution diluée demande parfois moins de précautions.',
    materiel: ['Si possible : flacons vides étiquetés du laboratoire, fiches de données de sécurité.'],
    deroule: ['Observer de vraies étiquettes si possible.', 'Compléter le tableau des dangers (question 1).', 'Choisir les protections (question 2) ; produit concentré ou dilué (question 3).', 'Mise en commun : ajouter les règles à la charte de la classe (question 4).'],
    variantes: ['Jeu de cartes pictogramme / danger en début d’année.', 'Repérer l’armoire de sécurité et le rangement des produits dans la salle.'],
    source: ['lyonSecurite', 'nancyRisque', 'svtConditions'], sujet: { gen: 'pictogrammes' } },
  { id: 'svt2-materiel-biologique', discipline: 'svt', niveau: '2nde', theme: 'm', thematiques: ['m.securite'], competences: ['C5.4', 'C3.3', 'C5.2'], sorte: 'sujet', duree: '35 min',
    titre: 'Manipuler du matériel biologique en sécurité : salive, cellules buccales, organes',
    resume: 'Avant d’observer ses propres cellules buccales, d’utiliser sa salive ou de disséquer un organe acheté dans le commerce, les élèves classent des pratiques autorisées ou interdites, justifient chaque règle par le risque de contamination, et préparent l’élimination des déchets.',
    deroule: ['Avant une séance d’observation de cellules ou de dissection.', 'Classer les pratiques (question 1) et justifier (question 2).', 'Organiser le poste de travail et les déchets (question 3).', 'Mise en commun : règles ajoutées à la charte de la classe.'],
    variantes: ['Faire rédiger la fiche « avant, pendant, après » affichée près de l’évier.', 'Lier au dessin d’observation des cellules buccales.'],
    source: ['lyonSecurite', 'svtConditions'], sujet: { gen: 'materielBiologique' } },
  { id: 'svt2-rendement-elevage', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.agro.struct', 't2.agro.durable'], competences: ['C1.5', 'C1.4', 'C5.3'], sorte: 'sujet', duree: '50 min',
    titre: 'Production végétale ou animale : comparer les rendements',
    resume: 'Une même surface produit des céréales pour l’alimentation humaine ou pour nourrir des animaux d’élevage : les élèves calculent la masse de végétaux nécessaire pour produire de la viande, des œufs ou du lait, comparent les surfaces nécessaires et argumentent sur l’impact de nos choix alimentaires.',
    deroule: ['Rappeler la notion de flux de matière entre niveaux trophiques.', 'Calculs de rendement (questions 1 et 2).', 'Surfaces et régimes (questions 3 et 4).', 'Argumentation (question 5).'],
    variantes: ['Comparer un élevage à l’herbe et un élevage nourri de céréales.', 'Lors d’une visite d’exploitation, recueillir les vraies données de l’éleveur.'],
    source: ['versaillesFerme', 'svt2Agrosystemes'], sujet: { gen: 'rendementElevage' } },
  { id: 'svt2-eval-agrosysteme', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.agro.struct', 't2.agro.durable'], competences: ['C1.5', 'C1.4', 'C5.1'], sorte: 'evaluation', duree: '1 h',
    titre: 'Évaluation : la fertilisation raisonnée, combien d’engrais azoté apporter ?',
    resume: 'À partir des besoins d’un blé, du reliquat d’azote mesuré dans le sol et de l’azote fourni par l’humus et la culture précédente, les élèves calculent la dose d’engrais à apporter, comparent deux parcelles et expliquent l’intérêt de la fertilisation raisonnée pour l’eau.',
    deroule: ['Évaluation individuelle, calculatrice autorisée.', 'Le corrigé indique le barème et la grille de compétences.'],
    variantes: ['Version guidée avec coups de pouce.', 'Plusieurs versions (A à D).'],
    source: ['versaillesFerme', 'svt2Agrosystemes'], sujet: { gen: 'evalAgrosysteme' } },
  { id: 'svt2-engrais-npk', discipline: 'svt', niveau: '2nde', theme: 't2', thematiques: ['t2.agro.sols', 't2.agro.struct'], competences: ['C2.2', 'C4.2', 'C1.4'], sorte: 'sujet', duree: '55 min',
    titre: 'L’engrais NPK : chaque élément est-il indispensable aux radis ?',
    resume: 'Un agriculteur hésite à acheter un engrais NPK. Les élèves conçoivent une stratégie (pots de radis sur vermiculite arrosés de solutions complètes ou privées d’un élément), présentent les résultats sous forme de tableau, calculent la biomasse produite et concluent sur l’intérêt de chaque élément.',
    materiel: ['Si possible : pots, graines de radis, vermiculite, eau déminéralisée, solutions nutritives, balance.'],
    deroule: ['Situation : l’engrais proposé à l’agriculteur (introduction).', 'Concevoir la stratégie (question 1).', 'Présenter les résultats en tableau (question 2) et calculer (question 3).', 'Conclure et conseiller l’agriculteur (question 4).'],
    variantes: ['Mettre réellement en culture sur deux à trois semaines.', 'Remédiation : structure du tableau fournie.'],
    source: ['amiensEngrais1', 'amiensEngrais2', 'svt2Agrosystemes'], sujet: { gen: 'engraisNPK' } },
  { id: 'svt2-testicules-hormones', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.puberte', 't3.proc.hormones'], competences: ['C1.4', 'C1.3', 'C3.2'], sorte: 'sujet', duree: '50 min',
    titre: 'Comment l’hypophyse commande-t-elle les testicules ?',
    resume: 'Les deux types de cellules du testicule, la GnRH, la LH et la FSH : à partir d’un texte et de dosages au cours de la vie, les élèves relient chaque hormone à sa cible, prévoient les conséquences d’un manque d’hormone et construisent le schéma fonctionnel de la commande des testicules.',
    deroule: ['Lire le document sur la commande hormonale (question 1).', 'Exploiter les dosages au cours de la vie (question 2).', 'Raisonner sur des situations (question 3).', 'Construire le schéma fonctionnel (question 4).'],
    variantes: ['Observer une coupe de testicule au microscope (tubes séminifères, cellules interstitielles).', 'Faire la version féminine : la commande des ovaires.'],
    source: ['amiensControleHormonal', 'svt2Procreation'], sujet: { gen: 'testicules' } },
  { id: 'svt2-contraception-masculine', discipline: 'svt', niveau: '2nde', theme: 't3', thematiques: ['t3.proc.hormones'], competences: ['C1.4', 'C4.2', 'C1.3'], sorte: 'sujet', duree: '45 min',
    titre: 'Une contraception hormonale masculine : interpréter des résultats',
    resume: 'Des hommes volontaires reçoivent des injections d’un dérivé de testostérone : FSH et concentration en spermatozoïdes chutent, puis remontent à l’arrêt du traitement. Les élèves tracent, interprètent (je vois, je sais, je conclus) et discutent des limites.',
    deroule: ['Rappeler la commande des testicules par l’hypophyse.', 'Tracer les courbes (question 1).', 'Interpréter (question 2) avec les critères de réussite.', 'Réversibilité et limites (questions 3 et 4).'],
    variantes: ['Comparer avec le mode d’action de la pilule.', 'Version guidée : schéma de la commande hormonale fourni.'],
    source: ['svt2Procreation', 'amiensContraMasc'], sujet: { gen: 'contraceptionMasculine' } },
  { id: 'svt2-elephants-addo', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.forces'], competences: ['C4.1', 'C1.4', 'C1.5'], sorte: 'sujet', duree: '50 min',
    titre: 'Les éléphantes sans défenses d’Addo : sélection naturelle ou dérive génétique ?',
    resume: 'Dans un parc d’Afrique du Sud, protégé de la chasse depuis 1931 et fondé avec une poignée d’éléphants, presque toutes les femelles sont aujourd’hui sans défenses. Les élèves calculent des proportions, écartent l’hypothèse de la chasse et rédigent un texte argumenté sur l’effet de la dérive dans une petite population.',
    deroule: ['Présenter le parc et le caractère « défenses » (introduction).', 'Exploiter les données (questions 1 à 3).', 'Rédiger le texte argumenté (question 4) avec les critères de réussite.'],
    variantes: ['Comparer avec une population où la chasse a sélectionné les femelles sans défenses.', 'Simuler la dérive avec des billes à partir de quelques fondateurs.'],
    source: ['svt2Biodiversite', 'amiensElephants'], sujet: { gen: 'elephants' } },
  { id: 'svt2-chants-rainettes', discipline: 'svt', niveau: '2nde', theme: 't1', thematiques: ['t1.bio.comm', 't1.bio.forces'], competences: ['C4.2', 'C1.4', 'C1.3'], sorte: 'sujet', duree: '55 min',
    titre: 'Deux rainettes, deux chants : la communication à l’origine d’une barrière entre espèces',
    resume: 'Deux rainettes d’Amérique du Nord se ressemblent et vivent aux mêmes endroits. Les élèves présentent en tableau les mesures des chants des mâles, exploitent une expérience de choix par les femelles, et expliquent comment une différence de communication isole deux populations.',
    deroule: ['Écouter si possible des chants enregistrés, ou présenter le sonagramme.', 'Construire le tableau (question 1) avec les critères de réussite.', 'Exploiter l’expérience de choix (questions 2 et 3).', 'Relier communication, reproduction et espèce (question 4).'],
    variantes: ['Analyser de vrais enregistrements avec un logiciel de traitement du son.', 'Remédiation : structure du tableau fournie.'],
    source: ['svt2Biodiversite', 'amiensHyla'], sujet: { gen: 'rainettes' } },
];

// Critères de réussite d'une compétence de communication (reformulés d'après la banque d'activités de l'académie d'Amiens).
const CRITERES_SCI = {
  explicatif: ['Mon texte répond à la question : je ne garde que les idées utiles, enchaînées dans un ordre logique.', 'Toutes les idées nécessaires sont présentes, avec les informations des documents qui les appuient.', 'Le vocabulaire scientifique est juste et les informations ne sont pas déformées.', 'Le texte a une introduction, un paragraphe par idée et une courte conclusion ; la langue est soignée.'],
  argumente: ['J’utilise des arguments tirés des documents, chacun relié à une idée et enchaîné par des connecteurs logiques (donc, or, car…).', 'J’ai repris tous les arguments utiles des documents et les connaissances nécessaires.', 'Je cite des valeurs chiffrées ; le vocabulaire est juste, sans erreur de lecture.', 'Le texte a une introduction, un paragraphe par argument et une conclusion qui répond ; la langue est soignée.'],
  tableau: ['Mon tableau présente les résultats ; lignes et colonnes sont bien choisies pour les comparer.', 'Tous les résultats sont représentés.', 'Le nombre de lignes et de colonnes est adapté et chaque case est exacte.', 'Le tableau a un titre, des intitulés de lignes et de colonnes (avec les unités) ; il est soigné.'],
  interpreter: ['Mon interprétation répond au problème : elle valide ou rejette l’hypothèse.', 'Je dis ce que je vois (résultats), ce que je sais (connaissances), ce que j’en conclus.', 'Je cite des valeurs ; le vocabulaire est juste, sans erreur de lecture.', 'Les trois parties sont reliées par des connecteurs logiques.'],
  graphe: ['Le graphique a un titre et chaque axe porte la grandeur et son unité.', 'L’échelle est régulière et bien choisie.', 'Tous les points sont placés exactement.', 'Les points sont reliés proprement (à la règle) ; une légende distingue les courbes.'],
};
const criteresSci = (cle, titre) => ({ criteres: { titre, lignes: CRITERES_SCI[cle] } });

/* ---------- Petits outils ---------- */

const vSci = (x, dec = 1) => { const s = (Math.round(x * 10 ** dec) / 10 ** dec).toFixed(dec).replace('.', ','); return s.replace(/^(-?\d+)(\d{3})(?=,|$)/, '$1 $2'); };
const entSci = x => vSci(x, 0);
const aleaSci = (rnd, a, b) => a + rnd() * (b - a);
const melangeSci = (rnd, t) => { const r = [...t]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const COMPLEMENT_SCI = { A: 'T', T: 'A', G: 'C', C: 'G' };
const sequenceSci = (rnd, n) => Array.from({ length: n }, () => 'ATGC'[Math.floor(rnd() * 4)]).join('');
// Éléments d'un contenu : { partie }, { doc }, { q }.
const partieSci = t => ({ partie: t });
const docSci = (titre, bloc) => ({ doc: { titre, ...bloc } });
const qSci = (texte, o = {}) => ({ q: { texte, lignes: 3, ...o } });
const repSci = t => ({ rep: String(t) }); // (case de tableau à remplir par l'élève, remplie dans le corrigé)

/* ---------- Les générateurs de sujets ----------
   fabriquer(rnd) → { contexte, elements: [...] } ; une question : { texte, aide, lignes, reponse, bloc } ;
   un bloc (document ou zone de réponse) : texte, liste, tableau, sequence, graphe. */

const GENERATEURS_SCIENCES = {
  adn: {
    fabriquer(rnd) {
      const especes = [['Être humain', 40.9], ['Poulet', 42], ['Levure de boulanger', 38.3], ['Bactérie Escherichia coli', 50.8], ['Maïs', 46.9], ['Oursin', 36], ['Blé', 45.8], ['Souris', 41.8]];
      const choix = melangeSci(rnd, especes).slice(0, 4).map(([nom, gc0]) => {
        const gc = gc0 + aleaSci(rnd, -0.5, 0.5), at = 100 - gc, e1 = aleaSci(rnd, -0.4, 0.4), e2 = aleaSci(rnd, -0.4, 0.4);
        const A = Math.round((at / 2 + e1) * 10) / 10, T = Math.round((at / 2 - e1) * 10) / 10, G = Math.round((gc / 2 + e2) * 10) / 10;
        const C = Math.round((100 - A - T - G) * 10) / 10;
        return { nom, A, T, G, C };
      });
      const brin = sequenceSci(rnd, 20), comp = [...brin].map(b => COMPLEMENT_SCI[b]).join('');
      const gene = sequenceSci(rnd, 22), pos = 4 + Math.floor(rnd() * 15), avant = gene[pos];
      const apres = unRes(rnd, 'ATGC'.replace(avant, '').split('')), gene2 = gene.slice(0, pos) + apres + gene.slice(pos + 1);
      const gcMin = choix.reduce((a, b) => (a.G + a.C <= b.G + b.C ? a : b)), gcMax = choix.reduce((a, b) => (a.G + a.C >= b.G + b.C ? a : b));
      const ex = choix[0];
      return {
        contexte: 'L’ADN est présent dans les cellules de tous les êtres vivants. On cherche à comprendre comment cette molécule est organisée et en quoi elle peut porter une information.',
        elements: [
          docSci('La molécule d’ADN', { type: 'texte', texte: ['L’ADN est une très longue molécule formée de deux brins enroulés l’un autour de l’autre : on parle de double hélice. Chaque brin est une succession de nucléotides. Il en existe quatre sortes, qui diffèrent par leur base : adénine (A), thymine (T), guanine (G) et cytosine (C).',
            'Les deux brins sont reliés entre eux par leurs bases, placées face à face.'] }),
          docSci('Proportions des quatre bases dans l’ADN de quelques espèces (en %)', { type: 'tableau', entetes: ['Espèce', 'A', 'T', 'G', 'C'],
            lignes: choix.map(e => [e.nom, vSci(e.A), vSci(e.T), vSci(e.G), vSci(e.C)]), note: 'Valeurs arrondies au dixième.' }),
          qSci('Comparez, pour chaque espèce, le pourcentage d’adénine à celui de thymine, puis le pourcentage de guanine à celui de cytosine. Que constatez-vous ? Les proportions sont-elles les mêmes d’une espèce à l’autre ?',
            { aide: 'Faites la différence A – T et G – C pour chaque espèce, puis comparez G + C entre les espèces.', lignes: 4,
              reponse: `Chez les quatre espèces, il y a presque autant d’adénine que de thymine (${ex.nom} : A = ${vSci(ex.A)} %, T = ${vSci(ex.T)} %) et autant de guanine que de cytosine (G = ${vSci(ex.G)} %, C = ${vSci(ex.C)} %). En revanche, les proportions changent d’une espèce à l’autre : G + C vaut ${vSci(gcMin.G + gcMin.C)} % chez ${gcMin.nom} et ${vSci(gcMax.G + gcMax.C)} % chez ${gcMax.nom}.` }),
          qSci('À l’aide du document 1, proposez une hypothèse qui explique ces égalités.',
            { aide: 'Les bases des deux brins sont face à face : lesquelles pourraient aller ensemble ?', lignes: 3,
              reponse: 'Les bases sont associées par paires d’un brin à l’autre : A toujours en face de T, G toujours en face de C (bases complémentaires). Chaque A d’un brin correspond à un T de l’autre brin : il y a donc autant de A que de T, et autant de G que de C.' }),
          qSci('Voici la séquence d’un fragment d’un brin d’ADN. Écrivez, dans les cases, la séquence du brin complémentaire.',
            { aide: 'A s’associe à T, G s’associe à C.', lignes: 0, reponse: `Brin complémentaire : ${comp}.`,
              bloc: { type: 'sequence', lignes: [{ etiquette: 'Brin connu', bases: brin }, { etiquette: 'Brin complémentaire', bases: comp, vide: true }] } }),
          docSci('Le même fragment d’un gène, séquencé dans plusieurs cellules', { type: 'sequence', lignes: [
            { etiquette: 'Individu 1, cellule musculaire', bases: gene }, { etiquette: 'Individu 1, cellule de la peau', bases: gene }, { etiquette: 'Individu 2, cellule musculaire', bases: gene2 }],
          note: 'Une cellule musculaire et une cellule de la peau ont des formes et des fonctions très différentes.' }),
          qSci('Comparez les séquences des deux cellules de l’individu 1. Que pouvez-vous en conclure ?',
            { aide: 'Les deux cellules proviennent de la même cellule-œuf.', lignes: 3,
              reponse: 'Les deux séquences sont identiques : toutes les cellules d’un individu, issues de la même cellule-œuf, possèdent la même information génétique. Leurs différences de forme et de fonction ne viennent donc pas de leur ADN, mais des gènes qu’elles utilisent (expriment).' }),
          qSci('Comparez la séquence de l’individu 2 à celle de l’individu 1 : localisez la différence et nommez ce qu’elle représente.',
            { aide: 'Numérotez les cases à partir de la gauche.', lignes: 3,
              reponse: `Une seule différence, en position ${pos + 1} : ${avant} chez l’individu 1, ${apres} chez l’individu 2. Le gène existe en deux versions : ce sont deux allèles, apparus par mutation au cours des générations. La structure de l’ADN est la même, seule la séquence change.` }),
        ],
      };
    },
  },

  cellulesSpecialisees: {
    fabriquer(rnd) {
      const cellules = melangeSci(rnd, [
        ['Cellule musculaire', 'longue, capable de se contracter ; contient beaucoup de protéines contractiles et de nombreuses mitochondries.'],
        ['Cellule du pancréas', 'fabrique et libère des enzymes digestives ou des hormones, comme l’insuline.'],
        ['Neurone', 'possède de longs prolongements ; transmet des messages nerveux.'],
      ]);
      return {
        contexte: 'Un être humain compte des dizaines de milliers de milliards de cellules, toutes issues de divisions successives d’une seule cellule : la cellule-œuf. Avant chaque division, l’ADN est copié.',
        elements: [
          docSci('Trois cellules d’une même personne', { type: 'liste', items: cellules.map(([n, t]) => `${n} : ${t}`) }),
          qSci('Formulez le problème scientifique posé par ces observations.', { aide: 'Commencez par « Comment… » et utilisez les mots cellule-œuf, gènes, fonctions.', lignes: 3,
            reponse: 'Comment des cellules issues de la même cellule-œuf, donc porteuses a priori des mêmes gènes, peuvent-elles avoir des formes et des fonctions aussi différentes ?' }),
          qSci('Proposez deux hypothèses pour répondre à ce problème.', { aide: 'Soit l’information génétique est la même dans toutes les cellules, soit elle ne l’est pas.', lignes: 4,
            reponse: 'Hypothèse 1 : toutes les cellules possèdent la même information génétique, mais chacune n’en utilise (n’en exprime) qu’une partie. Hypothèse 2 : l’information génétique n’est pas la même d’une cellule spécialisée à l’autre (des parties ont été perdues ou modifiées).' }),
          qSci('Pour chaque hypothèse, indiquez ce que l’on devrait observer si elle était juste (conséquence vérifiable).', { lignes: 4,
            reponse: 'Si l’hypothèse 1 est juste : l’ADN est identique dans toutes les cellules, mais les protéines fabriquées diffèrent. Si l’hypothèse 2 est juste : les séquences d’ADN diffèrent d’un type de cellule à l’autre.' }),
          qSci('Proposez une stratégie pour tester ces hypothèses : quelles données faut-il obtenir, et avec quel outil ?', { aide: 'Il faut caractériser l’ADN de deux cellules différentes.', lignes: 4,
            reponse: 'Séquencer le même fragment d’ADN (un ou plusieurs gènes) dans deux cellules spécialisées d’un même individu et comparer les séquences avec un logiciel de comparaison de séquences. On peut aussi comparer les protéines présentes dans chaque cellule (électrophorèse).' }),
          docSci('Résultats', { type: 'texte', texte: ['Les séquences d’ADN de plusieurs gènes, obtenues dans des cellules musculaires et dans des neurones d’une même personne, sont identiques.',
            'En revanche, une cellule musculaire contient des protéines absentes du neurone, et inversement.'] }),
          qSci('Quelle hypothèse ces résultats permettent-ils de retenir ? Justifiez.', { lignes: 3,
            reponse: 'L’hypothèse 1 : l’ADN est le même, mais les protéines diffèrent. Les cellules ont la même information génétique ; chacune n’exprime qu’une partie de ses gènes, ce qui lui donne sa forme et sa fonction. L’hypothèse 2 est rejetée.' }),
        ],
      };
    },
  },

  levure: {
    fabriquer(rnd) {
      const ti = 3 + Math.floor(rnd() * 3), o0 = aleaSci(rnd, 8.4, 9.2), v1 = aleaSci(rnd, 0.04, 0.1), v2 = aleaSci(rnd, 0.45, 0.72);
      const mesures = Array.from({ length: 13 }, (_, t) => {
        const v = t <= ti ? o0 - v1 * t : o0 - v1 * ti - v2 * (t - ti);
        return Math.round(Math.max(0.3 + rnd() * 0.1, v + aleaSci(rnd, -0.03, 0.03)) * 10) / 10;
      });
      const t1 = ti + 1, t2 = ti + 6, vit1 = (mesures[0] - mesures[ti]) / ti, vit2 = (mesures[t1] - mesures[t2]) / (t2 - t1);
      const pe = aleaSci(rnd, 0.006, 0.012), eth = [0, 20, 40, 60, 80].map(t => Math.round(Math.max(0, pe * t + (t ? aleaSci(rnd, -0.02, 0.02) : 0)) * 100) / 100);
      return {
        contexte: 'Les levures sont des champignons unicellulaires. On cherche à savoir comment elles utilisent le glucose, selon qu’elles disposent ou non de dioxygène.',
        elements: [
          partieSci('Partie 1 — En présence de dioxygène'),
          docSci('Mesure du dioxygène dans une suspension de levures (expérimentation assistée par ordinateur)', { type: 'tableau',
            entetes: ['Temps (min)', ...mesures.map((_, t) => String(t))], lignes: [['Dioxygène (mg/L)', ...mesures.map(m => vSci(m))]],
            note: `Une sonde mesure la concentration en dioxygène dans le bioréacteur. Du glucose est ajouté à t = ${ti} min.` }),
          qSci('Tracez la courbe de la concentration en dioxygène en fonction du temps. Repérez l’ajout de glucose.', { lignes: 0, aide: 'Placez chaque point (temps ; concentration), puis reliez-les à la règle.',
            reponse: 'Voir la courbe : la concentration baisse lentement, puis beaucoup plus vite après l’ajout de glucose.',
            bloc: { type: 'graphe', x: { min: 0, max: 12, pas: 1, etiq: 2, titre: 'Temps (min)' }, y: { min: 0, max: 10, pas: 1, etiq: 2, titre: 'Dioxygène (mg/L)' },
              series: [{ points: mesures.map((m, t) => [t, m]) }], marques: [{ x: ti, texte: 'glucose' }], vide: true } }),
          qSci(`Calculez la vitesse moyenne de consommation du dioxygène entre 0 et ${ti} min, puis entre ${t1} et ${t2} min (en mg/L par minute).`,
            { aide: 'Vitesse = (concentration au début – concentration à la fin) / durée.', lignes: 3,
              reponse: `Entre 0 et ${ti} min : (${vSci(mesures[0])} – ${vSci(mesures[ti])}) / ${ti} = ${vSci(vit1, 2)} mg/L par minute. Entre ${t1} et ${t2} min : (${vSci(mesures[t1])} – ${vSci(mesures[t2])}) / ${t2 - t1} = ${vSci(vit2, 2)} mg/L par minute, soit environ ${entSci(vit2 / vit1)} fois plus vite.` }),
          qSci('Que montrent ces résultats ? Concluez sur le rôle du glucose.', { lignes: 3,
            reponse: 'Après l’ajout de glucose, les levures consomment le dioxygène beaucoup plus vite : elles utilisent le glucose avec le dioxygène. Le glucose est un substrat de la respiration cellulaire (glucose + dioxygène donne dioxyde de carbone + eau, et de l’énergie pour la cellule).' }),
          partieSci('Partie 2 — Sans dioxygène'),
          docSci('Production d’éthanol par des levures, en présence de glucose, dans un flacon fermé privé de dioxygène', { type: 'tableau',
            entetes: ['Temps (min)', '0', '20', '40', '60', '80'], lignes: [['Éthanol (g/L)', ...eth.map(e => vSci(e, 2))]] }),
          qSci('Décrivez l’évolution de la concentration en éthanol, puis nommez la voie métabolique utilisée par les levures sans dioxygène.', { lignes: 3,
            reponse: `L’éthanol augmente régulièrement, de 0 à ${vSci(eth[4], 2)} g/L en 80 min. Sans dioxygène, les levures dégradent le glucose par fermentation, qui produit de l’éthanol et du dioxyde de carbone.` }),
          qSci('En quoi la levure montre-t-elle qu’une même cellule peut posséder plusieurs voies métaboliques ?', { lignes: 3,
            reponse: 'Une même levure respire quand elle dispose de dioxygène et fermente quand elle en est privée : elle possède les enzymes de deux voies métaboliques et utilise l’une ou l’autre selon le milieu.' }),
        ],
      };
    },
  },

  captureRecapture: {
    fabriquer(rnd) {
      const N = 180 + Math.floor(rnd() * 420), M = 40 + Math.floor(rnd() * 40);
      const groupes = [1, 2, 3].map(g => {
        const C = 40 + Math.floor(rnd() * 50);
        const R = Math.max(3, Math.round(C * M / N * aleaSci(rnd, 0.78, 1.22)));
        return { g, C, R, n: Math.round(M * C / R) };
      });
      const moyenne = Math.round(groupes.reduce((s, x) => s + x.n, 0) / 3);
      // Quadrats : pelouse tondue (peu d'espèces, une dominante), prairie fauchée une fois par an.
      const pelouseNoms = ['Ray-grass (graminée)', 'Trèfle rampant', 'Pâquerette', 'Plantain lancéolé', 'Pissenlit'];
      const prairieNoms = ['Ray-grass (graminée)', 'Fromental (graminée)', 'Trèfle des prés', 'Marguerite', 'Plantain lancéolé', 'Achillée millefeuille', 'Renoncule âcre', 'Centaurée', 'Gaillet', 'Sauge des prés'];
      const nbPel = 4 + Math.floor(rnd() * 2), nbPra = 8 + Math.floor(rnd() * 3);
      const pelouse = pelouseNoms.slice(0, nbPel).map((n, i) => [n, i ? 6 + Math.floor(rnd() * 22) : 150 + Math.floor(rnd() * 60)]);
      const prairie = prairieNoms.slice(0, nbPra).map(n => [n, 12 + Math.floor(rnd() * 34)]);
      const noms = [...new Set([...prairieNoms.slice(0, nbPra), ...pelouseNoms.slice(0, nbPel)])];
      const total = t => t.reduce((s, x) => s + x[1], 0), max = t => t.reduce((a, b) => (a[1] >= b[1] ? a : b));
      const part = t => Math.round(max(t)[1] / total(t) * 100);
      return {
        contexte: 'Pour décrire la biodiversité d’un milieu, il faut compter les êtres vivants. On ne peut presque jamais tous les compter : on utilise des méthodes d’échantillonnage.',
        elements: [
          partieSci('Partie 1 — Estimer l’effectif d’une population d’escargots'),
          docSci('Le principe de la capture-marquage-recapture', { type: 'texte', texte: [
            `Premier jour : on capture ${M} escargots dans le jardin du lycée ; on les marque d’un point de peinture sur la coquille et on les relâche là où on les a trouvés.`,
            'Le lendemain, trois groupes d’élèves capturent chacun, dans tout le jardin, un nouvel échantillon d’escargots et comptent combien sont marqués.',
            'On suppose que la proportion d’escargots marqués est la même dans l’échantillon recapturé et dans toute la population.'] }),
          docSci('Résultats des trois groupes', { type: 'tableau', entetes: ['Groupe', 'Escargots capturés le lendemain (C)', 'Dont escargots marqués (R)'],
            lignes: groupes.map(x => [`Groupe ${x.g}`, String(x.C), String(x.R)]) }),
          qSci(`On note N l’effectif de la population et M = ${M} le nombre d’escargots marqués. Écrivez l’égalité de proportions décrite dans le document 1, puis exprimez N.`,
            { aide: 'Proportion de marqués dans l’échantillon : R / C. Dans la population : M / N.', lignes: 3, reponse: 'R / C = M / N, donc N = M × C / R.' }),
          qSci('Calculez l’effectif estimé par chaque groupe (arrondi à l’unité), puis la moyenne des trois estimations.', { lignes: 1,
            reponse: `Moyenne des trois estimations : environ ${entSci(moyenne)} escargots.`,
            bloc: { type: 'tableau', entetes: ['Groupe', 'Calcul', 'Effectif estimé N'],
              lignes: groupes.map(x => [`Groupe ${x.g}`, repSci(`${M} × ${x.C} / ${x.R}`), repSci(entSci(x.n))]) } }),
          qSci('Les trois estimations sont différentes. Expliquez pourquoi, puis proposez deux façons d’obtenir une estimation plus fiable.', { lignes: 4,
            reponse: 'Chaque groupe n’a capturé qu’un échantillon : le nombre d’escargots marqués retrouvés dépend en partie du hasard. Pour une estimation plus fiable : capturer davantage d’escargots, répéter les recaptures et faire la moyenne, prospecter tout le jardin de la même façon.' }),
          qSci('Citez deux conditions à respecter pour que cette méthode donne une bonne estimation.', { lignes: 3,
            reponse: 'La population ne doit pas changer entre les deux captures (ni naissances, ni morts, ni arrivées, ni départs) ; la marque ne doit ni s’effacer ni gêner les escargots (survie, prédation) ; les escargots marqués doivent avoir eu le temps de se mélanger aux autres.' }),
          partieSci('Partie 2 — Comparer la biodiversité de deux milieux'),
          docSci('Relevés de 5 quadrats de 1 m² dans chaque milieu (nombre total de pieds de chaque espèce)', { type: 'tableau',
            entetes: ['Espèce', 'Pelouse tondue chaque semaine', 'Prairie fauchée une fois par an'],
            lignes: noms.map(n => [n, String(pelouse.find(x => x[0] === n)?.[1] ?? 0), String(prairie.find(x => x[0] === n)?.[1] ?? 0)]) }),
          qSci('Complétez le tableau.', { lignes: 0, aide: 'La richesse spécifique est le nombre d’espèces présentes.',
            bloc: { type: 'tableau', entetes: ['', 'Pelouse tondue', 'Prairie fauchée'], lignes: [
              ['Richesse spécifique (nombre d’espèces)', repSci(nbPel), repSci(nbPra)],
              ['Nombre total de pieds', repSci(total(pelouse)), repSci(total(prairie))],
              ['Part de l’espèce la plus abondante (%)', repSci(`${part(pelouse)} %`), repSci(`${part(prairie)} %`)]] } }),
          qSci('Comparez la biodiversité spécifique des deux milieux, puis proposez une explication liée à l’action humaine.', { lignes: 4,
            reponse: `La prairie compte ${nbPra} espèces contre ${nbPel} pour la pelouse, et aucune espèce n’y domine (la plus abondante représente ${part(prairie)} % des pieds), alors que le ray-grass représente ${part(pelouse)} % des pieds de la pelouse : la biodiversité spécifique est plus grande dans la prairie. Hypothèse : la tonte fréquente ne laisse se maintenir que les espèces qui supportent d’être coupées souvent ; la fauche annuelle laisse aux autres le temps de fleurir et de se reproduire.` }),
        ],
      };
    },
  },

  savoirOpinion: {
    fabriquer(rnd) {
      const affirmations = melangeSci(rnd, [
        ['Les espèces actuelles sont le résultat d’une longue évolution, qui se poursuit aujourd’hui.', 'Savoir scientifique'],
        ['Les dauphins sont plus beaux que les requins.', 'Opinion'],
        ['Toutes les espèces ont été créées telles qu’elles sont aujourd’hui.', 'Croyance'],
        ['Au sein d’une espèce, les individus ne sont pas génétiquement identiques.', 'Savoir scientifique'],
        ['Il faudrait interdire la tonte des pelouses dans les parcs publics.', 'Opinion'],
        ['Plusieurs extinctions massives ont eu lieu au cours de l’histoire de la Terre.', 'Savoir scientifique'],
        ['Un trèfle à quatre feuilles porte bonheur.', 'Croyance'],
        ['Les insectes ne servent à rien.', 'Opinion'],
      ]);
      return {
        contexte: 'Sur la biodiversité, on entend des affirmations de toutes sortes. Il est utile de savoir distinguer ce qui relève d’un savoir scientifique, d’une opinion ou d’une croyance.',
        elements: [
          docSci('Trois mots à distinguer', { type: 'liste', items: [
            'Savoir scientifique : construit à partir de faits (observations, expériences, mesures), soumis à la critique et pouvant être remis en cause par des faits nouveaux ; partagé par la communauté scientifique.',
            'Opinion : avis personnel, jugement de valeur ou choix, qui ne se démontre pas par l’expérience.',
            'Croyance : idée tenue pour vraie sans preuve, qui ne se laisse pas mettre à l’épreuve des faits.'] }),
          qSci('Classez chaque affirmation dans le tableau.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Affirmation', 'Savoir, opinion ou croyance ?'], lignes: affirmations.map(([a, c]) => [a, repSci(c)]), largeurs: [3, 1.2] } }),
          qSci('« Les insectes ne servent à rien » : quel savoir scientifique pourriez-vous opposer à cette opinion ?', { lignes: 3,
            reponse: 'Par exemple : de nombreuses plantes, dont des plantes cultivées, sont pollinisées par des insectes ; les insectes servent de nourriture à d’autres animaux et participent à la décomposition de la matière organique. Leur disparition modifierait le fonctionnement des écosystèmes.' }),
          qSci('On entend parfois : « l’évolution, ce n’est qu’une théorie ». Expliquez ce qu’est une théorie scientifique et discutez cette phrase.', { lignes: 5,
            aide: 'Une théorie scientifique n’est pas une simple supposition.',
            reponse: 'Une théorie scientifique est un modèle explicatif construit par la communauté scientifique à partir de très nombreux faits ; elle est régulièrement mise à l’épreuve et renforcée ou précisée par des faits nouveaux. Ce n’est pas une simple supposition : la théorie de l’évolution explique et relie un grand nombre d’observations (fossiles, parenté des êtres vivants, sélection naturelle observée aujourd’hui).' }),
        ],
      };
    },
  },

  sediments: {
    fabriquer(rnd) {
      // (seuils proches de ceux d'une gouttière de classe ; tirés à ±10 %)
      const tailles = [0.2, 0.5, 1, 2, 5, 10, 20];
      const mvt0 = [20, 22, 27, 36, 62, 100, 150], dep0 = [2, 4, 9, 15, 38, 65, 100];
      const f = () => aleaSci(rnd, 0.9, 1.1);
      const mvt = mvt0.map(v => Math.round(v * f())), dep = dep0.map(v => Math.round(v * f()));
      for (let i = 1; i < 7; i++) { if (mvt[i] <= mvt[i - 1]) mvt[i] = mvt[i - 1] + 2; if (dep[i] <= dep[i - 1]) dep[i] = dep[i - 1] + 2; }
      const entre = (a, b) => Math.round(aleaSci(rnd, a + 1, b - 1));
      const troncons = [['Torrent de montagne', entre(dep[5], dep[6])], ['Rivière de plaine', entre(dep[2], dep[3])], ['Embouchure', entre(dep[0], dep[1])]];
      const nomT = d => `${vSci(d, d < 1 ? 1 : 0)} mm`;
      // (de l'amont vers l'aval : ce qui s'est déposé plus haut n'arrive plus dans le tronçon suivant)
      let encore = tailles.map((_, i) => i);
      const parTroncon = troncons.map(([, v]) => {
        const deposees = encore.filter(i => dep[i] > v);
        encore = encore.filter(i => dep[i] <= v);
        return { deposees: deposees.map(i => tailles[i]), transportees: encore.map(i => tailles[i]) };
      });
      const liste = t => (t.length ? t.map(nomT).join(', ') : 'aucune');
      return {
        contexte: 'Les roches des reliefs sont altérées puis érodées : les particules arrachées sont transportées par les cours d’eau, puis déposées. On cherche ce qui détermine où elles se déposent.',
        elements: [
          docSci('Résultats obtenus avec une maquette : une gouttière inclinée où circule de l’eau', { type: 'tableau',
            entetes: ['Diamètre des particules (mm)', ...tailles.map(t => vSci(t, t < 1 ? 1 : 0))],
            lignes: [['Vitesse pour les mettre en mouvement (cm/s)', ...mvt.map(String)], ['Vitesse en dessous de laquelle elles se déposent (cm/s)', ...dep.map(String)]],
            note: 'Sable : de 0,06 à 2 mm ; graviers : de 2 à 20 mm.', largeurs: [2.6, 1, 1, 1, 1, 1, 1, 1] }),
          qSci('Décrivez la relation entre la taille des particules et la vitesse du courant nécessaire pour les mettre en mouvement.', { lignes: 3,
            reponse: `Plus les particules sont grosses, plus le courant doit être rapide pour les mettre en mouvement : il faut ${mvt[1]} cm/s pour des grains de 0,5 mm et ${mvt[6]} cm/s pour des graviers de 20 mm.` }),
          qSci('Une rivière transporte toutes ces particules depuis la montagne. En suivant la rivière vers l’aval, indiquez pour chaque tronçon les particules qui s’y déposent et celles qui restent transportées.', { lignes: 0,
            aide: 'Une particule se dépose si la vitesse du courant est plus petite que sa vitesse de dépôt. Une particule déposée en amont n’arrive plus en aval.',
            bloc: { type: 'tableau', entetes: ['Tronçon', 'Vitesse du courant', 'Particules qui s’y déposent', 'Particules encore transportées'],
              lignes: troncons.map(([n, v], i) => [n, `${v} cm/s`, repSci(liste(parTroncon[i].deposees)), repSci(liste(parTroncon[i].transportees))]), largeurs: [1.5, 1.1, 1.6, 1.6] } }),
          qSci('Expliquez pourquoi on trouve des graviers dans les torrents, du sable dans les rivières de plaine et des particules fines en mer.', { lignes: 4,
            reponse: 'La vitesse du courant diminue de la montagne vers la mer, avec la pente. Les grosses particules se déposent dès que le courant ralentit un peu (torrent) ; les sables se déposent quand il devient lent (plaine) ; les particules les plus fines restent transportées jusqu’en mer, où le courant est presque nul. Les sédiments sont triés selon leur taille.' }),
          qSci('Proposez un protocole utilisant la maquette pour tester l’effet de la pente sur la vitesse du courant et sur les particules transportées.', { lignes: 4,
            aide: 'Ne faire varier qu’un seul paramètre à la fois.',
            reponse: 'Garder le même débit d’eau et le même mélange de particules ; ne faire varier que l’inclinaison de la gouttière (par exemple 3 inclinaisons). Pour chacune : mesurer la vitesse du courant (durée de parcours d’un flotteur sur une distance connue), puis noter la taille des plus grosses particules déplacées. Répéter chaque mesure.' }),
        ],
      };
    },
  },

  azote: {
    fabriquer(rnd) {
      const doses = [0, 40, 80, 120, 160, 200, 240];
      const y0 = aleaSci(rnd, 3.5, 4.5), ymax = aleaSci(rnd, 8, 9.2), k = aleaSci(rnd, 50, 68);
      const rend = doses.map(n => Math.round((ymax - (ymax - y0) * Math.exp(-n / k) + (n ? aleaSci(rnd, -0.08, 0.08) : 0)) * 10) / 10);
      for (let i = 1; i < 7; i++) if (rend[i] < rend[i - 1]) rend[i] = rend[i - 1];
      const n0 = unRes(rnd, [120, 160]), e = aleaSci(rnd, 0.42, 0.6), b = 8 + Math.floor(rnd() * 6);
      const pertes = doses.map(n => Math.round(b + 0.05 * n + e * Math.max(0, n - n0)));
      const g = (i, j) => Math.round((rend[j] - rend[i]) * 10) / 10;
      const i120 = 3, i240 = 6;
      return {
        contexte: 'Dans un agrosystème, une grande partie de la biomasse produite est exportée (récoltée). Pour maintenir la fertilité du sol, l’agriculteur apporte des intrants, comme des engrais azotés.',
        elements: [
          docSci('Rendement d’un blé selon la dose d’engrais azoté apportée (parcelles d’essai)', { type: 'tableau',
            entetes: ['Dose d’azote (kg/ha)', ...doses.map(String)], lignes: [['Rendement (t/ha)', ...rend.map(r => vSci(r))]] }),
          qSci('Tracez la courbe du rendement en fonction de la dose d’azote.', { lignes: 0, reponse: 'Voir la courbe : le rendement augmente vite, puis de moins en moins, jusqu’à un plateau.',
            bloc: { type: 'graphe', x: { min: 0, max: 240, pas: 20, etiq: 40, titre: 'Dose d’azote (kg/ha)' }, y: { min: 0, max: 10, pas: 1, etiq: 2, titre: 'Rendement (t/ha)' },
              series: [{ points: doses.map((n, i) => [n, rend[i]]) }], vide: true } }),
          qSci('Calculez le gain de rendement apporté par chaque tranche de 40 kg d’azote : de 0 à 40, de 120 à 160 et de 200 à 240 kg/ha. Que remarquez-vous ?', { lignes: 3,
            aide: 'Gain = rendement à la fin de la tranche – rendement au début.',
            reponse: `De 0 à 40 : + ${vSci(g(0, 1))} t/ha ; de 120 à 160 : + ${vSci(g(3, 4))} t/ha ; de 200 à 240 : + ${vSci(g(5, 6))} t/ha. Chaque kilogramme d’azote supplémentaire rapporte de moins en moins.` }),
          qSci('Au-delà d’une certaine dose, le rendement n’augmente presque plus. Proposez une explication.', { lignes: 3,
            reponse: 'L’azote n’est plus le facteur qui limite la croissance : d’autres facteurs limitent alors la production de biomasse (eau, lumière, autres éléments minéraux, potentiel de la variété). Un effet peut avoir plusieurs causes.' }),
          docSci('Azote perdu par lessivage (nitrates entraînés vers les nappes et les rivières)', { type: 'tableau',
            entetes: ['Dose d’azote (kg/ha)', ...doses.map(String)], lignes: [['Azote perdu (kg/ha par an)', ...pertes.map(String)]] }),
          qSci('Décrivez l’évolution de l’azote perdu par lessivage selon la dose apportée.', { lignes: 3,
            reponse: `Les pertes augmentent lentement jusqu’à ${n0} kg/ha (de ${pertes[0]} à ${pertes[doses.indexOf(n0)]} kg/ha), puis beaucoup plus vite au-delà : ${pertes[6]} kg/ha pour 240 kg/ha apportés. L’azote que la culture n’utilise plus part dans les eaux.` }),
          qSci('Un agriculteur hésite entre 120 et 240 kg d’azote par hectare. Argumentez un choix en tenant compte de la production et de l’environnement.', { lignes: 5,
            reponse: `Passer de 120 à 240 kg/ha ne fait gagner que ${vSci(g(i120, i240))} t/ha (de ${vSci(rend[i120])} à ${vSci(rend[i240])} t/ha) mais fait passer les pertes de ${pertes[i120]} à ${pertes[i240]} kg/ha : pollution des eaux par les nitrates (prolifération d’algues), coût de l’engrais. Une dose proche de 120 kg/ha est un meilleur compromis entre production et préservation des ressources en eau : c’est le principe d’une gestion durable de l’agrosystème.` }),
        ],
      };
    },
  },

  microbiote: {
    fabriquer(rnd) {
      const cell = Math.round(aleaSci(rnd, 2.9, 3.2) * 10) / 10, bact = Math.round(aleaSci(rnd, 3.2, 4.4) * 10) / 10;
      const pc = Math.round(bact / (cell + bact) * 100);
      const jours = [-7, 0, 7, 14, 30, 60, 90], base = 180 + Math.floor(rnd() * 80);
      const creux = aleaSci(rnd, 0.45, 0.62), fin = aleaSci(rnd, 0.8, 0.94);
      const especes = jours.map(j => Math.round(base * (j <= 0 ? aleaSci(rnd, 0.98, 1.02)
        : j <= 7 ? creux : creux + (fin - creux) * (1 - Math.exp(-(j - 7) / 22)) / (1 - Math.exp(-83 / 22)))));
      const ref = Math.round((especes[0] + especes[1]) / 2), baisse = Math.round((1 - especes[2] / ref) * 100), retour = Math.round(especes[6] / ref * 100);
      return {
        contexte: 'Le microbiote humain est l’ensemble des microorganismes (surtout des bactéries) qui vivent sur et dans notre corps, en particulier dans l’intestin.',
        elements: [
          partieSci('Partie 1 — Combien de bactéries ?'),
          docSci('Estimations pour un adulte', { type: 'liste', items: [`Nombre de cellules humaines : environ ${vSci(cell)} × 10^13.`, `Nombre de bactéries du microbiote : environ ${vSci(bact)} × 10^13.`] }),
          qSci('Calculez la part (en %) des bactéries dans l’ensemble des cellules (humaines et bactériennes) de cet adulte. Commentez.', { lignes: 3,
            aide: 'Part des bactéries = bactéries / (cellules humaines + bactéries) × 100. Les puissances de 10 sont les mêmes : on peut les laisser de côté.',
            reponse: `${vSci(bact)} / (${vSci(cell)} + ${vSci(bact)}) × 100 = ${pc} % environ. Il y a dans notre corps au moins autant de bactéries que de cellules humaines.` }),
          partieSci('Partie 2 — Le microbiote et les antibiotiques'),
          docSci('Diversité du microbiote intestinal d’une personne traitée par antibiotique', { type: 'tableau',
            entetes: ['Jour', ...jours.map(String)], lignes: [['Nombre d’espèces de bactéries détectées', ...especes.map(String)]],
            note: 'Le traitement antibiotique est pris du jour 0 au jour 7. Les espèces sont détectées par analyse de l’ADN des bactéries des selles.' }),
          qSci('Tracez la courbe du nombre d’espèces de bactéries en fonction du temps. Repérez la période du traitement.', { lignes: 0,
            reponse: 'Voir la courbe : la diversité chute pendant le traitement, puis remonte lentement sans revenir tout à fait à sa valeur de départ.',
            bloc: { type: 'graphe', x: { min: -10, max: 90, pas: 5, etiq: 10, titre: 'Jour' }, y: { min: 0, max: 300, pas: 20, etiq: 50, titre: 'Nombre d’espèces' },
              series: [{ points: jours.map((j, i) => [j, especes[i]]) }], marques: [{ x: 0, texte: 'début' }, { x: 7, texte: 'fin' }], vide: true } }),
          qSci('Décrivez l’effet du traitement sur la diversité du microbiote, en citant des valeurs chiffrées.', { lignes: 4,
            aide: 'Comparez le jour 7 à la valeur avant traitement, puis le jour 90.',
            reponse: `Avant le traitement, environ ${ref} espèces. À la fin du traitement (jour 7), il n’en reste que ${especes[2]}, soit une baisse d’environ ${baisse} %. La diversité remonte ensuite lentement mais, au jour 90, elle n’atteint que ${especes[6]} espèces, environ ${retour} % de la valeur de départ.` }),
          qSci('Le microbiote intestinal participe à la digestion et au fonctionnement du système immunitaire. Expliquez pourquoi un antibiotique ne doit être pris que s’il est prescrit et nécessaire.', { lignes: 4,
            reponse: 'Un antibiotique ne tue pas seulement les bactéries responsables de la maladie : il réduit aussi la diversité du microbiote, durablement. Or ce microbiote est utile (digestion, immunité, compétition avec les microbes pathogènes). Il faut donc réserver les antibiotiques aux infections bactériennes qui le justifient, sur prescription, et suivre le traitement indiqué.' }),
        ],
      };
    },
  },

  rechercheFiable: {
    fabriquer(rnd) {
      const sources = melangeSci(rnd, [
        ['Une page d’un site d’information en santé d’un organisme public, datée et signée', repSci('Fiable : auteur identifié, organisme public, page datée.')],
        ['Un fil de discussion sur un forum, réponses de pseudonymes', repSci('Peu fiable : auteurs inconnus, avis personnels non vérifiés.')],
        ['Une vidéo courte d’une personne qui ne cite aucune source et vend un produit', repSci('Peu fiable : aucune source, intérêt commercial.')],
      ]);
      return {
        contexte: 'Léa se pose des questions sur la contraception d’urgence : « Qu’est-ce que c’est ? Est-ce efficace ? Est-ce dangereux ? » Elle veut trouver des réponses fiables.',
        elements: [
          qSci('Reformulez les questions de Léa en trois questions précises, auxquelles des connaissances scientifiques ou médicales peuvent répondre.', { lignes: 4,
            reponse: 'Par exemple : Comment la contraception d’urgence agit-elle ? Jusqu’à quel délai après un rapport est-elle efficace, et à quel point ? Quels effets indésirables peut-elle avoir ? (Toute question précise et vérifiable est acceptée.)' }),
          qSci('Proposez des mots-clés pour mener la recherche en ligne.', { lignes: 2, aide: 'Des mots précis, sans phrase complète.',
            reponse: 'Par exemple : contraception d’urgence, efficacité, délai, effets indésirables, pharmacie, mineure.' }),
          qSci('Évaluez la fiabilité de chacune de ces trois sources, en justifiant.', { lignes: 0,
            aide: 'Qui a écrit ? Est-ce daté ? Les sources sont-elles citées ? L’auteur a-t-il un intérêt à convaincre ?',
            bloc: { type: 'tableau', entetes: ['Source', 'Fiabilité et justification'], lignes: sources.map(([s, j]) => [s, j]), largeurs: [1.4, 1.6] } }),
          qSci('À qui Léa peut-elle aussi s’adresser, au lycée ou en dehors, pour obtenir une réponse fiable ?', { lignes: 2,
            reponse: 'L’infirmière ou l’infirmier scolaire, un médecin, un pharmacien, un centre de santé sexuelle.' }),
        ],
      };
    },
  },
};

/* ---------- Générateurs ajoutés en v1.75 (activités par compétence, évaluations types) ---------- */

const cadreSci = (h, legende) => ({ type: 'cadre', h, legende });
const plusGrandSci = t => t.reduce((a, b) => (b[1] > a[1] ? b : a));

Object.assign(GENERATEURS_SCIENCES, {
  moustiques: {
    fabriquer(rnd) {
      const genres = melangeSci(rnd, [['Anophèle', true], ['Culex', false], ['Aedes', false]]).map(([g, porteur]) => {
        const n = 8 + Math.floor(rnd() * 8), k = porteur ? Math.max(3, Math.round(n * aleaSci(rnd, 0.45, 0.8))) : 0;
        return { g, n, k };
      });
      const ano = genres.find(x => x.k);
      const phrase = x => (x.k ? `Chez ${x.k} des ${x.n} moustiques du genre ${x.g}, on trouve des Plasmodium dans l’estomac et dans les glandes salivaires ; les ${x.n - x.k} autres n’en contiennent pas.`
        : `Aucun des ${x.n} moustiques du genre ${x.g} ne contient de Plasmodium, ni dans l’estomac, ni dans les glandes salivaires.`);
      return {
        contexte: 'À la fin du XIXe siècle, en Italie, des chercheurs constatent que le paludisme est fréquent là où vivent certains moustiques. Ils cherchent quel moustique transmet le Plasmodium, l’agent pathogène du paludisme.',
        elements: [
          docSci('L’expérience', { type: 'texte', texte: [`On laisse des moustiques de trois genres piquer une personne atteinte de paludisme : ${genres.map(x => `${x.n} du genre ${x.g}`).join(', ')}. Dix jours plus tard, on dissèque les moustiques et on recherche le Plasmodium dans leur corps.`, ...genres.map(phrase)] }),
          criteresSci('tableau', 'Présenter des résultats sous forme de tableau'),
          qSci('Présentez les résultats de l’expérience sous la forme d’un tableau.', { lignes: 0, aide: 'Une ligne par genre de moustique ; des colonnes pour le nombre de moustiques, ceux qui portent le Plasmodium, ceux qui n’en portent pas.',
            bloc: { type: 'tableau', cache: true, entetes: ['Genre de moustique', 'Moustiques étudiés', 'Avec Plasmodium (estomac et glandes salivaires)', 'Sans Plasmodium'],
              lignes: genres.map(x => [x.g, repSci(x.n), repSci(x.k), repSci(x.n - x.k)]) },
            reponse: 'Titre attendu : « Présence du Plasmodium chez des moustiques de trois genres ayant piqué une personne atteinte de paludisme ».' }),
          criteresSci('interpreter', 'Interpréter des résultats et en tirer des conclusions'),
          qSci('Interprétez ces résultats : quel moustique transmet le paludisme ? Justifiez (je vois, je sais, je conclus).', { lignes: 6,
            aide: 'Le moustique transmet le parasite en piquant : où doit se trouver le parasite pour passer dans la peau d’une autre personne ?',
            reponse: `Je vois que seuls des moustiques du genre ${ano.g} (${ano.k} sur ${ano.n}) contiennent des Plasmodium, jusque dans leurs glandes salivaires ; les autres genres n’en contiennent jamais. Je sais qu’en piquant, le moustique injecte de la salive. J’en conclus que le moustique ${ano.g} est le vecteur du paludisme : le Plasmodium s’y multiplie puis passe par la salive dans le sang de la personne piquée.` }),
          qSci('Proposez deux moyens de lutte contre le paludisme qui découlent de ce résultat.', { lignes: 3,
            reponse: 'Se protéger des piqûres (moustiquaires imprégnées d’insecticide, répulsifs, vêtements couvrants) ; réduire les populations d’Anophèles (supprimer les eaux stagnantes où vivent les larves, insecticides).' }),
        ],
      };
    },
  },

  chikungunya: {
    fabriquer(rnd) {
      const annees = [2006, 2010, 2014, 2018, 2022, 2025];
      let v = 1 + Math.floor(rnd() * 2);
      const deps = annees.map((a, i) => (i ? (v = Math.min(96, Math.round(v * aleaSci(rnd, 1.7, 2.3) + 2))) : v));
      const m0 = Math.round(aleaSci(rnd, 0, 1) * 10) / 10, m1 = Math.round(aleaSci(rnd, 1.2, 2) * 10) / 10, m2 = Math.round(aleaSci(rnd, 2.8, 4) * 10) / 10;
      return {
        contexte: 'Le moustique tigre est le vecteur du virus du chikungunya, une maladie qui provoque fièvre et douleurs articulaires. On se demande si le risque de chikungunya peut augmenter en France métropolitaine.',
        elements: [
          docSci('Nombre de départements de France métropolitaine où le moustique tigre est installé', { type: 'tableau',
            entetes: ['Année', ...annees.map(String)], lignes: [['Départements', ...deps.map(String)]], note: 'Données simplifiées pour l’exercice.' }),
          docSci('Le virus dans le moustique', { type: 'texte', texte: ['Après une piqûre sur une personne infectée, le virus se multiplie dans le tube digestif du moustique, puis gagne ses glandes salivaires : le moustique peut alors le transmettre.',
            'Plus il fait chaud, plus cette étape est rapide : au-dessus de 20 °C environ, le moustique devient capable de transmettre le virus bien plus tôt dans sa courte vie.'] }),
          docSci('Nombre moyen de mois par an où la température moyenne dépasse 20 °C, dans une ville du nord de la France (modèle climatique, émissions élevées de gaz à effet de serre)', { type: 'tableau',
            entetes: ['Période', '1976-2005', '2021-2050', '2071-2100'], lignes: [['Mois au-dessus de 20 °C', vSci(m0), vSci(m1), vSci(m2)]] }),
          qSci('Document 1 : décrivez l’évolution de l’implantation du moustique tigre.', { lignes: 2,
            reponse: `Le moustique tigre s’étend très vite : de ${deps[0]} département(s) en 2006 à ${deps[5]} en 2025.` }),
          qSci('Document 2 : quelle information est utile pour répondre au problème ?', { lignes: 2,
            reponse: 'La chaleur accélère la multiplication du virus dans le moustique : plus il fait chaud, plus le moustique devient vite capable de transmettre le virus.' }),
          qSci('Document 3 : comment le nombre de mois chauds devrait-il évoluer ?', { lignes: 2,
            reponse: `Le nombre de mois au-dessus de 20 °C augmenterait : ${vSci(m0)} mois par an à la fin du XXe siècle, ${vSci(m1)} vers 2050 et ${vSci(m2)} vers 2100.` }),
          criteresSci('argumente', 'Construire un texte argumenté'),
          qSci('Rédigez un texte argumenté montrant que le risque de chikungunya pourrait augmenter en France métropolitaine.', { lignes: 10,
            aide: 'Plan possible : 1. le vecteur est de plus en plus présent ; 2. la chaleur favorise la transmission du virus ; 3. le climat se réchauffe. Conclusion.',
            reponse: `Le chikungunya est transmis par un vecteur, le moustique tigre. Or ce moustique s’installe dans de plus en plus de départements (${deps[0]} en 2006, ${deps[5]} en 2025). De plus, la chaleur accélère la multiplication du virus dans le moustique, qui le transmet donc plus tôt. Enfin, avec le réchauffement climatique, le nombre de mois au-dessus de 20 °C passerait de ${vSci(m0)} à ${vSci(m2)} par an d’ici 2100. Davantage de moustiques, capables de transmettre plus vite et plus longtemps chaque année : le risque de chikungunya pourrait donc augmenter en France métropolitaine.` }),
        ],
      };
    },
  },

  maladies: {
    fabriquer(rnd) {
      const mesures = melangeSci(rnd, [['Dormir sous une moustiquaire imprégnée d’insecticide', 'Individuelle', 'Paludisme'], ['Utiliser un préservatif', 'Individuelle', 'VIH'],
        ['Assécher les eaux stagnantes où vivent les larves de moustiques', 'Collective', 'Paludisme'], ['Proposer le dépistage gratuit à tous', 'Collective', 'VIH'],
        ['Appliquer un répulsif sur la peau', 'Individuelle', 'Paludisme'], ['Traiter les personnes séropositives pour qu’elles ne transmettent plus le virus', 'Collective', 'VIH']]).slice(0, 5);
      return {
        contexte: 'Certaines maladies se transmettent directement d’une personne à l’autre, d’autres passent par un animal vecteur. On compare le VIH (virus du sida) et le paludisme.',
        elements: [
          docSci('Le VIH', { type: 'texte', texte: 'Le VIH est un virus. Il se transmet directement d’un être humain à un autre, lors de rapports sexuels non protégés, par le sang (partage de seringues) ou de la mère à l’enfant. Les médicaments antirétroviraux empêchent le virus de se multiplier mais ne l’éliminent pas : une personne traitée efficacement ne le transmet plus. Le réservoir du virus est l’être humain.' }),
          docSci('Le paludisme', { type: 'texte', texte: 'Le paludisme est dû au Plasmodium, un eucaryote unicellulaire. Il est transmis par la piqûre de moustiques femelles du genre Anophèle, dont les larves vivent dans les eaux stagnantes, surtout dans les régions tropicales. Des médicaments antipaludiques soignent la maladie. Le réservoir du parasite est l’être humain infecté, qui contamine les moustiques qui le piquent.' }),
          qSci('Complétez le tableau comparatif.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['', 'VIH', 'Paludisme'], largeurs: [1.1, 1.5, 1.5], lignes: [
              ['Agent pathogène', repSci('Virus (VIH)'), repSci('Plasmodium, eucaryote unicellulaire')],
              ['Mode de transmission', repSci('Direct : rapports sexuels, sang, mère-enfant'), repSci('Par piqûre de moustique (vectoriel)')],
              ['Vecteur', repSci('Aucun'), repSci('Moustique femelle Anophèle')],
              ['Réservoir', repSci('Être humain'), repSci('Être humain infecté')],
              ['Traitement', repSci('Antirétroviraux (contrôlent sans guérir)'), repSci('Antipaludiques')]] } }),
          qSci('Classez chaque mesure de prévention : individuelle ou collective, et contre quelle maladie ?', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Mesure', 'Individuelle ou collective', 'Maladie visée'], largeurs: [2.2, 1, 0.9], lignes: mesures.map(([m, t, mal]) => [m, repSci(t), repSci(mal)]) } }),
          qSci('Pourquoi la lutte contre le paludisme peut-elle viser un animal, alors que celle contre le VIH ne le peut pas ?', { lignes: 3,
            reponse: 'Le paludisme a besoin d’un vecteur, le moustique, pour passer d’un être humain à un autre : on peut couper la transmission en luttant contre le moustique. Le VIH se transmet directement entre êtres humains, sans vecteur.' }),
        ],
      };
    },
  },

  ruissellement: {
    fabriquer(rnd) {
      const temps = [10, 20, 30, 40, 50, 60, 70, 80];
      const nu = temps.map((t, i) => Math.round(Math.min(4.6, 5 * aleaSci(rnd, 0.72, 0.88) * (1 - Math.exp(-(i + 1) / 1.6))) * 10) / 10);
      const couvert = temps.map((t, i) => Math.round(Math.min(1.5, 5 * aleaSci(rnd, 0.1, 0.2) * (1 - Math.exp(-(i + 1) / 3))) * 10) / 10);
      const terreNu = 40 + Math.floor(rnd() * 50), terreCouv = 1 + Math.floor(rnd() * 4);
      const a1 = Math.round(aleaSci(rnd, 4, 6) * 10) / 10, a2 = Math.round((a1 + aleaSci(rnd, 2, 3.5)) * 10) / 10;
      const somme = t => Math.round(t.reduce((s, x) => s + x, 0) * 10) / 10;
      return {
        contexte: 'Dans certaines régions, les coulées de boue se multiplient lors des orages. On se demande si les activités humaines favorisent l’érosion des sols.',
        elements: [
          docSci('Pluie simulée sur un sol nu et sur un sol couvert de végétation', { type: 'tableau',
            entetes: ['Temps (min)', ...temps.map(String)], lignes: [['Eau ruisselée, sol nu (mm)', ...nu.map(x => vSci(x))], ['Eau ruisselée, sol couvert (mm)', ...couvert.map(x => vSci(x))]],
            note: `On verse 5 mm d’eau toutes les 10 minutes sur chaque bac. Terre emportée au bout de 80 min : ${terreNu} g (sol nu), ${terreCouv} g (sol couvert).` }),
          qSci('Tracez, sur le même graphique, l’eau ruisselée en fonction du temps pour les deux sols.', { lignes: 0,
            bloc: { type: 'graphe', x: { min: 0, max: 80, pas: 10, etiq: 10, titre: 'Temps (min)' }, y: { min: 0, max: 5, pas: 0.5, etiq: 1, titre: 'Eau ruisselée (mm)' },
              series: [{ points: temps.map((t, i) => [t, nu[i]]), nom: 'Sol nu' }, { points: temps.map((t, i) => [t, couvert[i]]), nom: 'Sol couvert' }], vide: true },
            reponse: 'Voir les courbes : le sol nu ruisselle vite et beaucoup, le sol couvert très peu.' }),
          qSci('Comparez les deux sols, en citant des valeurs.', { lignes: 3,
            reponse: `En 80 min, le sol nu laisse ruisseler ${vSci(somme(nu))} mm d’eau sur 40 mm versés, le sol couvert seulement ${vSci(somme(couvert))} mm. Le sol nu perd ${terreNu} g de terre contre ${terreCouv} g : la végétation favorise l’infiltration et retient le sol.` }),
          docSci('Artificialisation des sols dans un département et ruissellement', { type: 'liste', items: [
            `Part du territoire artificialisé (routes, bâtiments, parkings) : ${vSci(a1)} % en 1990, ${vSci(a2)} % en 2020.`,
            'Part de la pluie qui ruisselle : environ 90 % sur une surface goudronnée, 20 à 40 % sur une culture laissée à nu, moins de 10 % sous une prairie ou une forêt.'] }),
          qSci('Quelle information le document 2 apporte-t-il ?', { lignes: 2,
            reponse: `Les surfaces artificialisées augmentent (${vSci(a1)} % puis ${vSci(a2)} %) et presque toute la pluie y ruisselle.` }),
          criteresSci('argumente', 'Construire un texte argumenté'),
          qSci('Rédigez un texte argumenté montrant que certaines activités humaines favorisent l’érosion des sols.', { lignes: 9,
            reponse: `L’érosion des sols est due surtout à l’eau qui ruisselle et emporte des particules. Or un sol nu laisse ruisseler beaucoup plus d’eau qu’un sol couvert (${vSci(somme(nu))} mm contre ${vSci(somme(couvert))} mm) et perd beaucoup plus de terre (${terreNu} g contre ${terreCouv} g). Certaines pratiques agricoles laissent les sols nus entre deux cultures. De plus, l’artificialisation progresse (${vSci(a1)} % puis ${vSci(a2)} % du territoire) et 90 % de la pluie ruisselle sur le goudron. Ces activités augmentent le ruissellement, donc l’érosion et les coulées de boue.` }),
        ],
      };
    },
  },

  coccinelles: {
    fabriquer(rnd) {
      const base = sequenceSci(rnd, 24), muter = (s, p) => s.slice(0, p) + unRes(rnd, 'ATGC'.replace(s[p], '').split('')) + s.slice(p + 1);
      const p1 = 3 + Math.floor(rnd() * 6), p2 = 11 + Math.floor(rnd() * 5), p3 = 18 + Math.floor(rnd() * 5);
      const phen = melangeSci(rnd, ['Rouge à nombreuses taches noires', 'Noire à 2 taches rouges', 'Noire à 4 taches rouges', 'Noire à nombreuses taches rouges']);
      const seqs = [base, muter(base, p1), muter(base, p2), muter(muter(base, p1), p3)];
      const diff = (a, b) => [...a].map((x, i) => (x !== b[i] ? i + 1 : 0)).filter(Boolean);
      return {
        contexte: 'La coccinelle asiatique Harmonia axyridis présente une grande diversité de motifs : élytres rouges à taches noires, ou noirs à 2, 4 ou de nombreuses taches rouges. Tous ces individus appartiennent pourtant à la même espèce.',
        elements: [
          docSci('Un gène qui contrôle les motifs', { type: 'texte', texte: 'Des chercheurs ont rendu inactif un gène particulier chez des larves de coccinelles. Devenues adultes, ces coccinelles n’ont plus leurs motifs habituels : la répartition des couleurs sur leurs élytres est modifiée. Chez les coccinelles où le gène fonctionne, les motifs sont normaux.' }),
          docSci('Une portion de la séquence de ce gène chez quatre coccinelles de phénotypes différents', { type: 'sequence', lignes: seqs.map((s, i) => ({ etiquette: phen[i], bases: s })),
            note: 'La modification d’un ou de plusieurs nucléotides de la séquence d’un gène s’appelle une mutation.' }),
          qSci('Que montre le document 1 ?', { lignes: 2, reponse: 'Ce gène intervient dans la mise en place des motifs : sans lui, les motifs changent. Le phénotype « motif » dépend de ce gène.' }),
          qSci(`Comparez la séquence de chaque coccinelle à celle de la coccinelle « ${phen[0]} » : indiquez la position des différences.`, { lignes: 3,
            reponse: seqs.slice(1).map((s, i) => `${phen[i + 1]} : position${diff(seqs[0], s).length > 1 ? 's' : ''} ${diff(seqs[0], s).join(' et ')}`).join(' ; ') + '. Chaque phénotype correspond à une version différente du gène : un allèle.' }),
          criteresSci('explicatif', 'Construire un texte explicatif'),
          qSci('Rédigez un texte expliquant l’origine de la diversité des motifs chez cette espèce de coccinelle.', { lignes: 9,
            aide: 'Idées-clés à relier : gène des motifs ; séquences différentes ; mutations ; allèles ; phénotypes différents.',
            reponse: 'Les motifs des élytres dépendent d’un gène : quand il est inactif, les motifs changent (document 1). Or la séquence de ce gène n’est pas la même chez les coccinelles de phénotypes différents : elle diffère par un ou deux nucléotides (document 2). Ces différences proviennent de mutations survenues au cours des générations ; elles ont créé plusieurs versions du gène, les allèles. Selon l’allèle qu’elle porte, une coccinelle a un motif différent : la diversité des phénotypes au sein de l’espèce repose donc sur la diversité génétique.' }),
        ],
      };
    },
  },

  agroFlux: {
    fabriquer(rnd) {
      const prodM = Math.round(aleaSci(rnd, 15, 20) * 10) / 10, expM = Math.round(prodM * aleaSci(rnd, 0.5, 0.6) * 10) / 10;
      const prodP = Math.round(aleaSci(rnd, 6, 9) * 10) / 10, azote = 150 + 10 * Math.floor(rnd() * 6), energie = 10 + Math.floor(rnd() * 6);
      const pc = Math.round(expM / prodM * 100);
      return {
        contexte: 'Un agrosystème est un écosystème géré par l’être humain pour produire de la biomasse. On compare un champ de maïs cultivé pour son grain et une prairie naturelle non exploitée.',
        elements: [
          docSci('Comparaison sur un hectare et pendant un an', { type: 'tableau', entetes: ['', 'Champ de maïs grain', 'Prairie naturelle'], largeurs: [2, 1.2, 1.2], lignes: [
            ['Biomasse produite (t de matière sèche)', vSci(prodM), vSci(prodP)], ['Biomasse exportée (récoltée)', vSci(expM), '0'],
            ['Engrais azoté apporté (kg d’azote)', String(azote), '0'], ['Énergie fossile utilisée : carburant, fabrication des engrais (GJ)', String(energie), '0']] }),
          docSci('Le devenir de la biomasse', { type: 'texte', texte: 'Dans un écosystème, la biomasse morte (feuilles, tiges, racines) reste sur place : les êtres vivants du sol la décomposent et la recyclent en éléments minéraux, réutilisés par les plantes. Dans un agrosystème, la biomasse récoltée quitte la parcelle avec les éléments minéraux qu’elle contient.' }),
          qSci('Calculez la part de la biomasse produite qui est exportée hors du champ de maïs.', { lignes: 2, aide: 'Part exportée = biomasse exportée / biomasse produite × 100.',
            reponse: `${vSci(expM)} / ${vSci(prodM)} × 100 = ${pc} % environ.` }),
          qSci('Pourquoi la prairie naturelle n’a-t-elle pas besoin d’engrais, contrairement au champ de maïs ?', { lignes: 3,
            reponse: 'Dans la prairie, toute la biomasse reste sur place et est recyclée par les décomposeurs : les éléments minéraux retournent au sol. Dans le champ, une grande partie est exportée avec ses éléments minéraux : il faut les remplacer par des engrais pour garder un sol fertile.' }),
          criteresSci('argumente', 'Construire un texte argumenté'),
          qSci('Rédigez un texte argumenté montrant qu’un agrosystème permet de couvrir des besoins humains mais nécessite des intrants.', { lignes: 9,
            reponse: `Le champ de maïs produit beaucoup de biomasse (${vSci(prodM)} t par hectare, plus que la prairie : ${vSci(prodP)} t) et ${pc} % est récoltée pour nourrir les êtres humains ou les animaux d’élevage : il couvre donc des besoins humains. Mais cette biomasse exportée emporte des éléments minéraux qui ne reviennent pas au sol, contrairement à la prairie où tout est recyclé. Il faut donc apporter des intrants : ${azote} kg d’azote par hectare, et de l’énergie fossile (${energie} GJ). Un agrosystème produit pour l’humanité, au prix d’intrants qui ont un coût et des effets sur l’environnement.` }),
        ],
      };
    },
  },

  phalenes: {
    fabriquer(rnd) {
      const annees = [1850, 1870, 1890, 1910, 1930, 1950];
      const fin = aleaSci(rnd, 0.85, 0.95), k = aleaSci(rnd, 0.07, 0.11);
      const pollue = annees.map((a, i) => Math.round(100 * (i ? fin / (1 + Math.exp(-k * (a - 1885))) : 0.02)));
      const sain = annees.map(() => Math.round(aleaSci(rnd, 2, 8)));
      const apres = [1970, 1985, 2000], retour = [Math.round(aleaSci(rnd, 60, 75)), Math.round(aleaSci(rnd, 30, 45)), Math.round(aleaSci(rnd, 8, 18))];
      return {
        contexte: 'La phalène du bouleau est un papillon de nuit qui se pose le jour sur les troncs d’arbres. Il existe une forme claire et une forme sombre, qui diffèrent par un allèle d’un gène. Les oiseaux mangent les phalènes qu’ils repèrent sur les troncs.',
        elements: [
          docSci('Les mécanismes de l’évolution', { type: 'liste', items: [
            'Mutation : modification au hasard de l’ADN d’un individu ; elle peut créer un nouvel allèle, transmis à la descendance.',
            'Dérive génétique : variation au hasard de la fréquence des allèles d’une génération à l’autre, d’autant plus forte que la population est petite.',
            'Sélection naturelle : les individus dont les caractères sont avantageux dans leur milieu survivent et se reproduisent davantage ; ces caractères deviennent plus fréquents.'] }),
          qSci('Classez ces trois mécanismes selon qu’ils dépendent du hasard ou du milieu de vie.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Mécanisme', 'Dépend du hasard ou du milieu ?'], largeurs: [1, 1.4], lignes: [['Mutation', repSci('Hasard')], ['Dérive génétique', repSci('Hasard')], ['Sélection naturelle', repSci('Milieu de vie')]] } }),
          docSci('Proportion de phalènes sombres (%) dans deux forêts anglaises', { type: 'tableau', entetes: ['Année', ...annees.map(String)],
            lignes: [['Forêt près des usines (troncs noircis par la suie)', ...pollue.map(String)], ['Forêt loin des usines (troncs clairs)', ...sain.map(String)]], largeurs: [2.6, 1, 1, 1, 1, 1, 1] }),
          qSci('Tracez les deux courbes sur le même graphique.', { lignes: 0,
            bloc: { type: 'graphe', x: { min: 1850, max: 1950, pas: 10, etiq: 20, titre: 'Année' }, y: { min: 0, max: 100, pas: 10, etiq: 20, titre: 'Phalènes sombres (%)' },
              series: [{ points: annees.map((a, i) => [a, pollue[i]]), nom: 'Près des usines' }, { points: annees.map((a, i) => [a, sain[i]]), nom: 'Loin des usines' }], vide: true },
            reponse: 'Voir les courbes : la forme sombre devient majoritaire près des usines, elle reste rare ailleurs.' }),
          qSci('Interprétez ces résultats et nommez le mécanisme de l’évolution en jeu.', { lignes: 5, aide: 'Sur un tronc noirci, quelle phalène les oiseaux repèrent-ils le plus facilement ?',
            reponse: `Près des usines, les phalènes sombres passent de ${pollue[0]} % à ${pollue[5]} % en un siècle ; loin des usines, elles restent rares (${Math.min(...sain)} à ${Math.max(...sain)} %). Sur les troncs noircis, les phalènes claires sont plus visibles et davantage mangées : les sombres survivent et se reproduisent plus, et l’allèle « sombre » devient fréquent. C’est la sélection naturelle, qui dépend du milieu.` }),
          qSci(`Après les lois contre la pollution, la proportion de phalènes sombres près des usines est de ${retour[0]} % en 1970, ${retour[1]} % en 1985 et ${retour[2]} % en 2000. Expliquez.`, { lignes: 3,
            reponse: 'Les troncs redeviennent clairs : les phalènes sombres sont à leur tour plus visibles et plus mangées. La sélection naturelle favorise de nouveau la forme claire : l’avantage d’un caractère dépend du milieu.' }),
        ],
      };
    },
  },

  echelles: {
    fabriquer(rnd) {
      const objets = melangeSci(rnd, [
        ['Cœur de souris (photographie)', 6, 8, 5, 'Organe'], ['Coupe de feuille, épaisseur (microscope optique)', 0.18, 0.3, 100, 'Tissu'],
        ['Cellule d’épiderme d’oignon, longueur (microscope optique)', 0.2, 0.3, 100, 'Cellule'], ['Globule rouge humain (microscope optique)', 0.007, 0.008, 2000, 'Cellule'],
        ['Mitochondrie, longueur (microscope électronique)', 0.001, 0.002, 20000, 'Organite'], ['Virus VIH (microscope électronique)', 0.0001, 0.00012, 200000, 'Virus'],
        ['Molécule d’ADN, diamètre (modèle moléculaire)', 0.000002, 0.000002, 10000000, 'Molécule']]).slice(0, 6);
      const ecrire = mm => (mm >= 1 ? `${vSci(mm, mm < 10 ? 1 : 0)} mm` : mm >= 0.001 ? `${vSci(mm * 1000, mm * 1000 < 10 ? 1 : 0)} µm` : `${vSci(mm * 1e6, 0)} nm`);
      const lignes = objets.map(([nom, a, b, g, ech]) => { const mesure = Math.max(5, Math.round(aleaSci(rnd, a, b) * g)); return { nom, g, mesure, reel: mesure / g, ech }; });
      const ordre = [...lignes].sort((x, y) => y.reel - x.reel);
      return {
        contexte: 'Le vivant s’observe à différentes échelles : de l’organisme à la molécule. Pour comparer des objets photographiés à des grossissements différents, il faut calculer leur taille réelle.',
        elements: [
          docSci('Rappels', { type: 'liste', items: ['Taille réelle = taille mesurée sur l’image / grossissement.', '1 mm = 1 000 µm (micromètres) ; 1 µm = 1 000 nm (nanomètres).'] }),
          qSci('Calculez la taille réelle de chaque objet, dans l’unité la mieux adaptée.', { lignes: 0, aide: 'Faites le calcul en mm, puis convertissez si le résultat est très petit.',
            bloc: { type: 'tableau', entetes: ['Objet', 'Taille mesurée sur l’image', 'Grossissement', 'Taille réelle'], largeurs: [2.4, 1, 1, 1.1],
              lignes: lignes.map(l => [l.nom, `${l.mesure} mm`, `× ${vSci(l.g, 0)}`, repSci(ecrire(l.reel))]) } }),
          qSci('Rangez ces objets du plus grand au plus petit et indiquez à quelle échelle du vivant chacun appartient.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Rang', 'Objet', 'Échelle (organe, tissu, cellule, organite, molécule…)'], largeurs: [0.5, 2.4, 1.6],
              lignes: ordre.map((l, i) => [String(i + 1), repSci(l.nom), repSci(l.ech)]) } }),
          qSci('Pourquoi faut-il un microscope électronique pour observer une mitochondrie ou un virus ?', { lignes: 2,
            reponse: 'Ils mesurent moins d’un micromètre à quelques centaines de nanomètres : c’est trop petit pour le microscope optique, qui ne distingue pas les détails plus petits que 0,2 µm environ.' }),
        ],
      };
    },
  },

  coquilles: {
    fabriquer(rnd) {
      const m = aleaSci(rnd, 20, 23), s = aleaSci(rnd, 1.4, 2.1);
      const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / Math.sqrt(0.5); };
      const val = Array.from({ length: 40 }, () => Math.round((m + s * gauss()) * 10) / 10);
      const min = Math.floor(Math.min(...val)), max = Math.floor(Math.max(...val)) + 1;
      const classes = []; for (let c = min; c < max; c++) classes.push([c, val.filter(v => v >= c && v < c + 1).length]);
      const moy = val.reduce((a, b) => a + b, 0) / 40, mode = plusGrandSci(classes);
      return {
        contexte: 'Les élèves d’une classe ont mesuré le diamètre de 40 coquilles d’escargots des jardins (Cornu aspersum), tous adultes, récoltés dans le même jardin.',
        elements: [
          docSci('Diamètre des 40 coquilles (mm)', { type: 'tableau', entetes: null,
            lignes: Array.from({ length: 5 }, (_, r) => val.slice(r * 8, r * 8 + 8).map(v => vSci(v))) }),
          qSci('Comptez le nombre de coquilles dans chaque classe de diamètre.', { lignes: 0, aide: 'Une coquille de 21,0 mm compte dans la classe « de 21 à moins de 22 ». Au tableur : =NB.SI.ENS(A1:A40;">=21";A1:A40;"<22").',
            bloc: { type: 'tableau', entetes: ['Diamètre (mm)', ...classes.map(([c]) => `${c} à ${c + 1}`)], lignes: [['Effectif', ...classes.map(([, n]) => repSci(n))]] } }),
          qSci('Calculez le diamètre moyen et l’étendue (plus grand – plus petit diamètre).', { lignes: 2, aide: 'Au tableur : =MOYENNE(A1:A40), =MAX(A1:A40)-MIN(A1:A40).',
            reponse: `Moyenne : ${vSci(moy)} mm ; étendue : ${vSci(Math.max(...val))} – ${vSci(Math.min(...val))} = ${vSci(Math.max(...val) - Math.min(...val))} mm.` }),
          qSci('Construisez l’histogramme des effectifs par classe de diamètre.', { lignes: 0,
            bloc: { type: 'graphe', x: { min, max, pas: 1, etiq: 1, titre: 'Diamètre (mm)' }, y: { min: 0, max: Math.max(12, mode[1] + 2), pas: 1, etiq: 2, titre: 'Nombre de coquilles' },
              series: [{ points: classes.map(([c, n]) => [c, n]), barres: 1 }], vide: true },
            reponse: `Voir l’histogramme : la classe la plus fréquente est « ${mode[0]} à ${mode[0] + 1} mm » (${mode[1]} coquilles).` }),
          qSci('Les coquilles n’ont pas toutes le même diamètre. Proposez deux causes possibles de cette variabilité.', { lignes: 4,
            reponse: 'Une cause génétique : les individus ne portent pas tous les mêmes allèles des gènes qui interviennent dans la croissance. Des causes liées au milieu : quantité de nourriture, humidité, température… Un effet peut avoir plusieurs causes.' }),
        ],
      };
    },
  },

  vanHelmont: {
    fabriquer() {
      return {
        contexte: 'Au XVIIe siècle, on pense que les plantes se nourrissent de la terre, comme les animaux se nourrissent d’aliments. Le savant flamand Jan Baptist Van Helmont réalise une expérience restée célèbre.',
        elements: [
          docSci('L’expérience de Van Helmont (vers 1640)', { type: 'texte', texte: ['Il place 200 livres de terre séchée dans un grand pot et y plante un jeune saule de 5 livres. Pendant cinq ans, il arrose uniquement avec de l’eau de pluie et couvre le pot pour que rien d’autre n’y tombe.',
            'Au bout de cinq ans, le saule pèse 169 livres. La terre, séchée à nouveau, pèse 200 livres moins 2 onces (une once vaut 1/16 de livre). Il en conclut que toute la matière du saule vient de l’eau.'] }),
          qSci('Calculez la masse gagnée par le saule et la masse perdue par la terre, en livres.', { lignes: 2,
            reponse: 'Le saule a gagné 169 – 5 = 164 livres ; la terre n’a perdu que 2 onces, soit 2/16 = 0,125 livre.' }),
          qSci('Quelle hypothèse cette expérience permettait-elle de tester ? Est-elle validée ?', { lignes: 3,
            reponse: 'L’hypothèse : « la matière de la plante vient de la terre ». Elle est rejetée : le saule a gagné 164 livres alors que la terre n’en a perdu qu’un huitième.' }),
          qSci('La conclusion de Van Helmont (« tout vient de l’eau ») est-elle démontrée ? Relevez les limites de l’expérience.', { lignes: 4,
            reponse: 'Non. Il n’a testé que la terre ; l’eau n’a pas été mesurée et l’air entoure aussi la plante. Il n’y a qu’un seul arbre et pas de témoin. La perte de 2 onces montre aussi que la plante prélève un peu de matière minérale dans le sol.' }),
          qSci('Proposez une stratégie pour tester l’hypothèse : « une partie de la matière de la plante vient de l’air ».', { lignes: 4, aide: 'Quel gaz de l’air pourrait être utilisé ? Comment comparer avec et sans ce gaz ?',
            reponse: 'Cultiver des plantes identiques dans des enceintes fermées, éclairées, avec la même eau et le même sol : l’une avec de l’air contenant du CO2, l’autre privée de CO2. Comparer la masse de matière sèche produite. On sait aujourd’hui que les végétaux chlorophylliens fabriquent leur matière organique à partir du CO2 de l’air, d’eau et de sels minéraux, grâce à la lumière : ils sont autotrophes.' }),
        ],
      };
    },
  },

  securite: {
    fabriquer(rnd) {
      const situations = melangeSci(rnd, [
        ['Chauffer un liquide dans un tube à essai', 'Projection de liquide bouillant', 'Porter des lunettes ; orienter l’ouverture du tube vers une zone sans personne'],
        ['Utiliser de l’eau iodée ou un colorant', 'Taches, irritation de la peau ou des yeux', 'Porter une blouse en coton, des lunettes ; des gants si c’est demandé'],
        ['Manipuler une lame de verre ou un scalpel', 'Coupure', 'Manipuler avec précaution ; jeter le verre cassé dans le bac prévu, jamais à la poubelle'],
        ['Boire ou manger pendant les travaux pratiques', 'Avaler un produit', 'Ne jamais boire ni manger au laboratoire'],
        ['Avoir les cheveux longs détachés près d’une flamme', 'Brûlure', 'Attacher ses cheveux'],
        ['Vider un produit chimique dans l’évier', 'Pollution de l’eau', 'Verser les déchets dans les bidons de récupération'],
        ['Brancher un appareil avec les mains mouillées', 'Électrisation', 'Avoir les mains sèches ; pas de liquide près des prises'],
        ['Cultiver des levures ou des bactéries de yaourt', 'Contamination', 'Se laver les mains, désinfecter la paillasse après la séance'],
      ]).slice(0, 6);
      return {
        contexte: 'Les travaux pratiques demandent des gestes sûrs. Avant de manipuler, la classe élabore ses propres règles de sécurité.',
        elements: [
          qSci('Pour chaque situation, indiquez le risque et la règle qui permet de l’éviter.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Situation', 'Risque', 'Règle à appliquer'], largeurs: [1.4, 1.1, 1.8], lignes: situations.map(([s, r, g]) => [s, repSci(r), repSci(g)]) } }),
          qSci('Rédigez cinq règles pour la charte de sécurité de la classe, en commençant chacune par un verbe.', { lignes: 6,
            reponse: 'Par exemple : Porter une blouse en coton et des lunettes quand le professeur le demande. Attacher ses cheveux. Ne jamais boire ni manger. Lire l’étiquette d’un produit avant de l’utiliser. Signaler tout incident au professeur immédiatement.' }),
          qSci('Où se trouvent, dans la salle, les équipements de sécurité (rince-œil, extincteur, bac à verre) ?', { lignes: 2, reponse: 'Réponse propre à la salle : à vérifier sur place avec les élèves.' }),
        ],
      };
    },
  },

  dessin: {
    fabriquer(rnd) {
      const g = unRes(rnd, [100, 400]), l = Math.round(aleaSci(rnd, g === 100 ? 22 : 80, g === 100 ? 30 : 110));
      return {
        contexte: 'Un dessin d’observation garde la trace de ce que l’on voit réellement au microscope. Il obéit à des règles qui le rendent utile à un autre lecteur.',
        elements: [
          docSci('Les règles du dessin d’observation', { type: 'liste', items: ['Un titre qui dit ce qui est observé et comment (ex. : « Cellules d’épiderme d’oignon observées au microscope optique »).',
            'Le grossissement (objectif × oculaire).', 'Un dessin au crayon à papier, aux traits nets et continus, sans ombrage ni couleur.', 'Des légendes écrites à l’horizontale, reliées par des traits tirés à la règle, qui ne se croisent pas.', 'Seulement ce que l’on voit, pas ce que l’on sait.'] }),
          qSci('Réalisez le dessin d’observation de deux ou trois cellules.', { lignes: 0,
            bloc: cadreSci(230, 'Titre : ............................................................................     Grossissement : × ........'),
            reponse: 'Attendu : titre complet, grossissement, deux ou trois cellules aux contours nets ; légendes : paroi, cytoplasme, noyau (et vacuole si elle est visible).' }),
          qSci('Autoévaluez votre dessin avec la grille.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Critère', 'Oui', 'Non'], largeurs: [3, 0.5, 0.5], lignes: [['Mon dessin a un titre complet.', '', ''], ['J’ai indiqué le grossissement.', '', ''], ['Mes traits sont nets, sans ombrage.', '', ''], ['Mes légendes sont horizontales, reliées par des traits à la règle.', '', ''], ['J’ai dessiné ce que je voyais.', '', '']] } }),
          qSci(`Sur un dessin réalisé au grossissement × ${g}, une cellule mesure ${l} mm de long. Calculez sa taille réelle en micromètres.`, { lignes: 2,
            reponse: `${l} / ${g} = ${vSci(l / g, 3)} mm, soit ${vSci(l / g * 1000, 0)} µm.` }),
        ],
      };
    },
  },

  projetInventaire: {
    fabriquer() {
      return {
        contexte: 'La classe veut connaître la biodiversité de l’enceinte du lycée et partager ses données avec un programme de sciences participatives. Pour réussir, il faut travailler en équipe et s’organiser.',
        elements: [
          qSci('Formulez la question scientifique de votre projet.', { lignes: 2, reponse: 'Par exemple : « La biodiversité végétale est-elle la même dans la pelouse tondue et dans la zone laissée en friche du lycée ? »' }),
          qSci('Décrivez le protocole d’échantillonnage commun à toutes les équipes.', { lignes: 4, aide: 'Où, combien de relevés, quelle surface, quand, quoi noter ?',
            reponse: 'Même surface (quadrat de 1 m²), même nombre de relevés par zone (5, placés au hasard), même jour et même heure ; noter chaque espèce et son nombre de pieds dans une feuille de relevé commune ; photographier les espèces non reconnues.' }),
          qSci('Répartissez les rôles dans votre équipe : précisez la mission de chacun.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Rôle', 'Mission', 'Élève(s)'], largeurs: [1, 2.4, 1], lignes: [
              ['Responsable du protocole', repSci('Vérifie que le protocole commun est respecté'), ''], ['Identificateur', repSci('Reconnaît les espèces avec une clé de détermination'), ''],
              ['Secrétaire', repSci('Remplit la feuille de relevé et la saisit dans le tableur commun'), ''], ['Photographe', repSci('Photographie les espèces et le quadrat'), ''], ['Porte-parole', repSci('Présente les résultats de l’équipe à la classe'), '']] } }),
          qSci('Après la mise en commun : qu’est-ce qui a bien fonctionné dans votre équipe, et que changeriez-vous ?', { lignes: 4, reponse: 'Réponse personnelle : respect des rôles et du calendrier, entraide, qualité des données ; une amélioration concrète.' }),
        ],
      };
    },
  },

  /* ----- Évaluations types : `points` par question (total 20), `grille` : compétences et ce qui est attendu ----- */

  evalMetabolisme: {
    fabriquer(rnd) {
      const o0 = Math.round(aleaSci(rnd, 6, 7) * 10) / 10, vl = aleaSci(rnd, 0.18, 0.3), vo = aleaSci(rnd, 0.05, 0.1);
      const t = Array.from({ length: 11 }, (_, i) => i * 2), alg = t.map(x => Math.round((x <= 10 ? o0 + vl * x : o0 + vl * 10 - vo * (x - 10)) * 10) / 10);
      const lev = t.map(x => Math.round(Math.max(0.5, aleaSci(rnd, 8, 8.4) - aleaSci(rnd, 0.38, 0.42) * x) * 10) / 10);
      const v1 = (alg[5] - alg[0]) / 10, v2 = (alg[5] - alg[10]) / 10;
      return {
        contexte: 'On compare deux organismes unicellulaires : une algue verte (la chlorelle) et une levure. On cherche lequel peut produire sa propre matière organique à partir de matière minérale.',
        grille: [['C4.2', 'Tracer un graphique correct : titre, axes et unités, points exacts.'], ['C1.4', 'Décrire avec des valeurs et interpréter les variations de dioxygène.'], ['C1.3', 'Raisonner : relier les observations aux métabolismes autotrophe et hétérotrophe.']],
        elements: [
          docSci('Dioxygène dans une suspension de chlorelles : éclairée de 0 à 10 min, à l’obscurité de 10 à 20 min', { type: 'tableau',
            entetes: ['Temps (min)', ...t.map(String)], lignes: [['Dioxygène (mg/L)', ...alg.map(x => vSci(x))]] }),
          qSci('Tracez la courbe de la concentration en dioxygène en fonction du temps.', { points: 4, lignes: 0,
            bloc: { type: 'graphe', x: { min: 0, max: 20, pas: 1, etiq: 2, titre: 'Temps (min)' }, y: { min: 0, max: 10, pas: 1, etiq: 2, titre: 'Dioxygène (mg/L)' },
              series: [{ points: t.map((x, i) => [x, alg[i]]) }], marques: [{ x: 10, texte: 'obscurité' }], vide: true },
            reponse: 'Barème : axes, unités et titre (1 pt), points exacts (2 pts), tracé soigné (1 pt).' }),
          qSci('Calculez la vitesse moyenne de variation du dioxygène à la lumière (0 à 10 min) et à l’obscurité (10 à 20 min).', { points: 4, lignes: 3,
            reponse: `À la lumière : (${vSci(alg[5])} – ${vSci(alg[0])}) / 10 = + ${vSci(v1, 2)} mg/L par minute (production). À l’obscurité : (${vSci(alg[10])} – ${vSci(alg[5])}) / 10 = – ${vSci(v2, 2)} mg/L par minute (consommation).` }),
          qSci('Interprétez ces variations.', { points: 4, lignes: 4,
            reponse: 'À la lumière, les chlorelles produisent plus de dioxygène qu’elles n’en consomment : elles réalisent la photosynthèse. À l’obscurité, la photosynthèse s’arrête : seule reste la respiration, qui consomme du dioxygène.' }),
          docSci('Dioxygène dans une suspension de levures (avec glucose), à la lumière comme à l’obscurité', { type: 'tableau',
            entetes: ['Temps (min)', ...t.map(String)], lignes: [['Dioxygène (mg/L)', ...lev.map(x => vSci(x))]] }),
          qSci('Comparez le comportement des levures à celui des chlorelles.', { points: 4, lignes: 3,
            reponse: `Les levures consomment du dioxygène en permanence (de ${vSci(lev[0])} à ${vSci(lev[10])} mg/L en 20 min), même à la lumière : elles ne font pas de photosynthèse, elles respirent en utilisant le glucose.` }),
          qSci('Concluez : lequel de ces organismes est autotrophe, lequel est hétérotrophe ? Définissez ces deux mots.', { points: 4, lignes: 4,
            reponse: 'La chlorelle est autotrophe : elle produit sa matière organique à partir de matière minérale (eau, CO2, sels minéraux) grâce à l’énergie lumineuse. La levure est hétérotrophe : elle a besoin de matière organique (glucose) pour produire sa propre matière.' }),
        ],
      };
    },
  },

  evalEvolution: {
    fabriquer(rnd) {
      const vivF = Math.round(aleaSci(rnd, 25, 38)), casF = Math.round(aleaSci(rnd, 52, 68)), vivP = Math.round(aleaSci(rnd, 58, 72)), casP = Math.round(aleaSci(rnd, 28, 40));
      const nF = 120 + Math.floor(rnd() * 80), nP = 120 + Math.floor(rnd() * 80);
      const jF = Math.round(nF * casF / 100), jP = Math.round(nP * casP / 100);
      const all = sequenceSci(rnd, 20), p = 5 + Math.floor(rnd() * 12), all2 = all.slice(0, p) + unRes(rnd, 'ATGC'.replace(all[p], '').split('')) + all.slice(p + 1);
      return {
        contexte: 'L’escargot des haies (Cepaea nemoralis) a une coquille jaune ou brune. La grive, un oiseau, casse les coquilles des escargots qu’elle repère sur une pierre, puis les abandonne.',
        grille: [['C1.4', 'Calculer des pourcentages exacts, comparer avec des valeurs, interpréter.'], ['C1.3', 'Raisonner : relier prédation, survie, reproduction et évolution des proportions.'], ['C4.1', 'Rédiger une explication structurée avec le vocabulaire adapté (allèle, sélection naturelle).']],
        elements: [
          docSci('Escargots vivants et coquilles cassées par les grives dans deux milieux', { type: 'tableau', entetes: ['', 'Forêt (sol brun, feuilles mortes)', 'Prairie (herbe verte et jaune)'], largeurs: [2, 1.3, 1.3],
            lignes: [['Escargots jaunes parmi les vivants (%)', `${vivF} %`, `${vivP} %`], ['Coquilles cassées par les grives (nombre)', String(nF), String(nP)], ['Dont coquilles jaunes', String(jF), String(jP)]] }),
          qSci('Calculez le pourcentage de coquilles jaunes parmi les coquilles cassées dans chaque milieu.', { points: 4, lignes: 2,
            reponse: `Forêt : ${jF} / ${nF} × 100 = ${Math.round(jF / nF * 100)} %. Prairie : ${jP} / ${nP} × 100 = ${Math.round(jP / nP * 100)} %.` }),
          qSci('Comparez ces pourcentages à ceux des escargots vivants. Quelle couleur est la plus repérée par les grives dans chaque milieu ?', { points: 4, lignes: 3,
            reponse: `En forêt, les jaunes forment ${Math.round(jF / nF * 100)} % des coquilles cassées pour seulement ${vivF} % des vivants : ils sont surmangés, plus visibles sur le sol brun. En prairie, les jaunes ne forment que ${Math.round(jP / nP * 100)} % des cassées pour ${vivP} % des vivants : ce sont les bruns qui sont plus repérés.` }),
          qSci('Expliquez comment les proportions de couleurs peuvent évoluer au fil des générations dans chaque milieu. Nommez le mécanisme.', { points: 5, lignes: 5,
            reponse: 'Dans chaque milieu, les escargots les moins visibles survivent davantage, se reproduisent plus et transmettent leur couleur : les bruns deviennent plus fréquents en forêt, les jaunes en prairie. C’est la sélection naturelle, exercée ici par les prédateurs ; elle dépend du milieu.' }),
          docSci('Une portion du gène de la couleur de la coquille chez deux escargots', { type: 'sequence', lignes: [{ etiquette: 'Escargot jaune', bases: all }, { etiquette: 'Escargot brun', bases: all2 }] }),
          qSci('Comparez les deux séquences. Comment appelle-t-on ces deux versions du gène, et d’où viennent-elles ?', { points: 3, lignes: 3,
            reponse: `Elles diffèrent par un seul nucléotide (position ${p + 1} : ${all[p]} / ${all2[p]}). Ce sont deux allèles du même gène, issus d’une mutation survenue au hasard au cours des générations.` }),
          qSci('Pourquoi trouve-t-on encore les deux couleurs dans la région ?', { points: 4, lignes: 3,
            reponse: 'Les deux milieux existent côte à côte : chaque couleur est avantagée dans l’un d’eux. La sélection naturelle ne favorise donc pas partout le même allèle, et les échanges entre populations maintiennent les deux allèles : la diversité génétique se conserve.' }),
        ],
      };
    },
  },

  evalErosion: {
    fabriquer(rnd) {
      const pentes = [2, 5, 10, 15];
      const nu = pentes.map(pt => Math.round((1.2 + 0.17 * pt * pt) * aleaSci(rnd, 0.9, 1.1) * 10) / 10);
      const culture = nu.map(x => Math.round(x * aleaSci(rnd, 0.4, 0.55) * 10) / 10), prairie = nu.map(x => Math.round(x * aleaSci(rnd, 0.03, 0.06) * 10) / 10);
      const ymax = Math.ceil(Math.max(...nu) / 5) * 5 + 5;
      return {
        contexte: 'Dans une région agricole vallonnée, on mesure la terre emportée par l’eau de pluie sur des parcelles d’essai, selon leur pente et leur couverture végétale.',
        grille: [['C4.2', 'Tracer un graphique à trois courbes lisible : axes, unités, légende.'], ['C1.4', 'Décrire l’effet de chaque facteur en citant des valeurs, puis interpréter.'], ['C5.1', 'Identifier l’effet des pratiques humaines et proposer des mesures justifiées.']],
        elements: [
          docSci('Terre perdue par érosion (tonnes par hectare et par an)', { type: 'tableau', entetes: ['Pente de la parcelle (%)', ...pentes.map(String)],
            lignes: [['Sol nu', ...nu.map(x => vSci(x))], ['Culture de printemps (sol nu une partie de l’année)', ...culture.map(x => vSci(x))], ['Prairie permanente', ...prairie.map(x => vSci(x))]], largeurs: [2.6, 1, 1, 1, 1] }),
          qSci('Tracez, sur le même graphique, la terre perdue en fonction de la pente pour les trois couverts.', { points: 5, lignes: 0,
            bloc: { type: 'graphe', x: { min: 0, max: 16, pas: 1, etiq: 2, titre: 'Pente (%)' }, y: { min: 0, max: ymax, pas: ymax > 30 ? 5 : 2, etiq: ymax > 30 ? 10 : 4, titre: 'Terre perdue (t/ha/an)' },
              series: [{ points: pentes.map((p, i) => [p, nu[i]]), nom: 'Sol nu' }, { points: pentes.map((p, i) => [p, culture[i]]), nom: 'Culture' }, { points: pentes.map((p, i) => [p, prairie[i]]), nom: 'Prairie' }], vide: true },
            reponse: 'Barème : axes et unités (1 pt), points exacts (2 pts), légende (1 pt), soin (1 pt).' }),
          qSci('Décrivez l’effet de la pente sur l’érosion du sol nu.', { points: 3, lignes: 2,
            reponse: `Plus la pente est forte, plus la perte de terre augmente : de ${vSci(nu[0])} t/ha/an à 2 % de pente à ${vSci(nu[3])} t/ha/an à 15 %.` }),
          qSci('Décrivez puis expliquez l’effet de la couverture végétale.', { points: 4, lignes: 4,
            reponse: `À 15 % de pente, le sol nu perd ${vSci(nu[3])} t/ha/an, la culture ${vSci(culture[3])} et la prairie seulement ${vSci(prairie[3])}. La végétation protège le sol de l’impact des gouttes, ralentit le ruissellement, favorise l’infiltration et ses racines retiennent la terre.` }),
          qSci('Proposez trois mesures que pourrait prendre un agriculteur pour limiter l’érosion, en les justifiant.', { points: 5, lignes: 5,
            reponse: 'Garder un couvert végétal entre deux cultures (le sol n’est jamais nu) ; planter des haies ou des bandes enherbées en bas de pente (elles freinent le ruissellement) ; travailler le sol perpendiculairement à la pente ; mettre en prairie les parcelles les plus pentues.' }),
          qSci('Quelles peuvent être les conséquences de cette érosion pour les habitants situés en aval ?', { points: 3, lignes: 3,
            reponse: 'Coulées de boue dans les villages, routes et maisons envahies ; rivières troublées et envasées ; perte de sol fertile pour l’agriculture.' }),
        ],
      };
    },
  },

  evalPaludisme: {
    fabriquer(rnd) {
      const mois = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], debut = 4 + Math.floor(rnd() * 2);
      const pluie = mois.map((_, i) => { const d = i - debut; return Math.round(d >= 0 && d <= 4 ? aleaSci(rnd, 120, 260) : aleaSci(rnd, 5, 30)); });
      const mous = mois.map((_, i) => Math.round(Math.max(3, pluie[(i + 11) % 12] * aleaSci(rnd, 0.28, 0.36))));
      const cas = mois.map((_, i) => Math.round(Math.max(20, mous[(i + 11) % 12] * aleaSci(rnd, 5, 7))));
      const max = t => t.indexOf(Math.max(...t)), nomMois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
      const mesures = melangeSci(rnd, [['Moustiquaire imprégnée d’insecticide', 'Individuelle', 'Le vecteur (piqûres)'], ['Assèchement des mares et des eaux stagnantes', 'Collective', 'Le vecteur (larves)'],
        ['Médicament antipaludique pour les malades', 'Individuelle', 'Le parasite'], ['Pulvérisation d’insecticide dans les habitations d’un village', 'Collective', 'Le vecteur (adultes)']]);
      return {
        contexte: 'Le paludisme est dû au Plasmodium, transmis par la piqûre d’un moustique, l’Anophèle. Les larves de l’Anophèle se développent dans les eaux stagnantes (mares, flaques) et deviennent adultes en deux à trois semaines.',
        grille: [['C1.4', 'Lire les données mois par mois, repérer les maximums et le décalage, interpréter.'], ['C1.6', 'Expliquer que les cas dépendent d’une chaîne de causes (pluie, larves, moustiques, transmission).'], ['C5.2', 'Choisir et justifier des mesures de prévention individuelles et collectives.']],
        elements: [
          docSci('Pluies, moustiques et cas de paludisme, mois par mois, dans une région tropicale', { type: 'tableau', entetes: ['Mois', ...mois],
            lignes: [['Pluie (mm)', ...pluie.map(String)], ['Anophèles capturés par nuit', ...mous.map(String)], ['Nouveaux cas de paludisme', ...cas.map(String)]], largeurs: [2.2, ...mois.map(() => 0.62)] }),
          qSci('Décrivez la répartition des pluies au cours de l’année.', { points: 3, lignes: 2,
            reponse: `Une saison sèche (moins de 30 mm par mois) et une saison des pluies de ${nomMois[debut]} à ${nomMois[debut + 4]}, avec un maximum en ${nomMois[max(pluie)]} (${pluie[max(pluie)]} mm).` }),
          qSci('Comparez l’évolution du nombre de moustiques et du nombre de cas à celle des pluies.', { points: 5, lignes: 4,
            reponse: `Les moustiques sont nombreux pendant la saison des pluies, avec un maximum en ${nomMois[max(mous)]}, environ un mois après le maximum des pluies. Les cas de paludisme suivent avec un nouveau décalage d’un mois environ (maximum en ${nomMois[max(cas)]} : ${cas[max(cas)]} cas).` }),
          qSci('Expliquez ces décalages.', { points: 5, lignes: 4,
            reponse: 'Les pluies créent des eaux stagnantes où les larves se développent : il faut deux à trois semaines pour qu’elles deviennent des moustiques adultes. Ensuite, le parasite doit se multiplier dans le moustique, puis chez la personne piquée, avant que la maladie apparaisse. Les cas dépendent ainsi d’une chaîne de causes.' }),
          qSci('Complétez le tableau des mesures de lutte.', { points: 4, lignes: 0,
            bloc: { type: 'tableau', entetes: ['Mesure', 'Individuelle ou collective', 'Elle vise…'], largeurs: [2.2, 1, 1.2], lignes: mesures.map(([m, t, c]) => [m, repSci(t), repSci(c)]) } }),
          qSci('À quel moment de l’année est-il le plus utile de renforcer la lutte ? Justifiez.', { points: 3, lignes: 3,
            reponse: `Au début de la saison des pluies (${nomMois[debut]}), avant le pic de moustiques : assécher les eaux stagnantes et distribuer les moustiquaires à ce moment limite la multiplication des moustiques et donc les cas un ou deux mois plus tard.` }),
        ],
      };
    },
  },

  evalProtocole: {
    fabriquer(rnd) {
      const temp = [10, 20, 30, 37, 45, 60], opt = unRes(rnd, [30, 37]);
      const co2 = temp.map(t => Math.round(t >= 55 ? 0 : Math.max(0, aleaSci(rnd, 24, 30) * Math.exp(-(((t - opt) / 13) ** 2))) * 10) / 10);
      return {
        contexte: 'Un boulanger remarque que sa pâte lève mal quand le fournil est froid. La pâte lève grâce au dioxyde de carbone produit par la fermentation des levures.',
        grille: [['C2.2', 'Concevoir un protocole : un seul paramètre qui varie, les autres fixés, une mesure, un témoin, des répétitions.'], ['C1.3', 'Formuler une hypothèse testable et ses conséquences.'], ['C1.4', 'Décrire les résultats avec des valeurs et conclure sur l’hypothèse.']],
        elements: [
          qSci('Formulez une hypothèse pour expliquer l’observation du boulanger.', { points: 2, lignes: 2,
            reponse: 'Hypothèse : la température influence la fermentation des levures ; quand il fait froid, elles produisent moins de dioxyde de carbone.' }),
          qSci('Concevez un protocole pour tester cette hypothèse. Précisez le matériel, le paramètre que vous faites varier, ce que vous gardez identique, ce que vous mesurez et le témoin.', { points: 8, lignes: 9,
            aide: 'Un seul paramètre change à la fois. Pensez à répéter les mesures.',
            reponse: 'Barème : paramètre unique = la température (plusieurs bains-marie, ex. 10, 20, 30, 40, 60 °C) (2 pts) ; même volume de suspension de levures, même quantité de glucose, même durée (2 pts) ; mesure du dioxyde de carbone dégagé (volume recueilli dans une seringue ou un ballon, ou sonde à CO2) (2 pts) ; témoin sans glucose ou sans levures, et répétition de chaque essai (2 pts).' }),
          docSci('Résultats obtenus : volume de dioxyde de carbone produit en 30 minutes', { type: 'tableau', entetes: ['Température (°C)', ...temp.map(String)], lignes: [['CO2 produit (mL)', ...co2.map(x => vSci(x))]] }),
          qSci('Décrivez ces résultats en citant des valeurs.', { points: 4, lignes: 3,
            reponse: `Le volume de CO2 augmente de ${vSci(co2[0])} mL à 10 °C jusqu’à un maximum de ${vSci(Math.max(...co2))} mL vers ${temp[co2.indexOf(Math.max(...co2))]} °C, puis diminue et devient nul à 60 °C.` }),
          qSci('L’hypothèse est-elle validée ? Que conseilleriez-vous au boulanger ?', { points: 4, lignes: 3,
            reponse: `Oui : à basse température, les levures fermentent peu et produisent peu de CO2, la pâte lève mal. La fermentation est la plus forte vers ${temp[co2.indexOf(Math.max(...co2))]} °C. Conseil : faire lever la pâte dans un endroit tiède, sans dépasser environ 45 °C (à 60 °C, les levures meurent).` }),
          qSci('Citez une limite de cette expérience.', { points: 2, lignes: 2,
            reponse: 'Une seule mesure par température (pas de répétition) ; peu de températures testées autour du maximum ; conditions différentes d’une pâte réelle.' }),
        ],
      };
    },
  },
});

/* ---------- Générateurs ajoutés en v1.76 (entrée par programme : géologie, sols, procréation, évolution) ---------- */

const arrondiSci = (x, dec = 1) => Math.round(x * 10 ** dec) / 10 ** dec;
const MILIEUX_DETRITIQUES_SCI = [
  ['Conglomérat', 'galets et graviers (plus de 2 mm)', 'torrent ou plage très agitée, faible profondeur d’eau'],
  ['Grès', 'sables (de 0,063 à 2 mm)', 'rivière, plage, plateau continental proche, agitation modérée'],
  ['Pélite', 'argiles et silts (moins de 0,063 mm)', 'lac, plaine d’inondation ou fond marin calme et profond'],
];
// Nom d'une roche détritique d'après la taille moyenne de ses grains (mm).
const rocheDetritiqueSci = mm => (mm > 2 ? 0 : mm >= 0.063 ? 1 : 2);

Object.assign(GENERATEURS_SCIENCES, {
  rochesDetritiques: {
    fabriquer(rnd) {
      const tailles = [aleaSci(rnd, 6, 40), aleaSci(rnd, 0.15, 1.2), aleaSci(rnd, 0.005, 0.04)];
      const formes = [unRes(rnd, ['arrondis', 'bien arrondis']), unRes(rnd, ['assez arrondis', 'anguleux à arrondis']), 'trop petits pour être vus à la loupe'];
      const liants = melangeSci(rnd, [['calcaire', true], ['siliceux', false]]);
      const ech = melangeSci(rnd, [0, 1, 2]).map((k, i) => ({ nom: `Échantillon ${'ABC'[i]}`, k, mm: tailles[k], forme: formes[k], liant: k === 2 ? 'argileux' : liants[k % 2][0], acide: k !== 2 && liants[k % 2][1] }));
      const affiche = mm => (mm >= 2 ? `${vSci(mm, 0)} mm` : mm >= 0.06 ? `${vSci(mm, 2)} mm` : `${vSci(mm * 1000, 0)} µm`);
      const p0 = Math.round(aleaSci(rnd, 38, 45)), p1 = Math.round(aleaSci(rnd, 12, 20)), vol = 100;
      const solide = vol * (1 - p0 / 100), volFin = solide / (1 - p1 / 100), perte = vol - volFin;
      const fossile = unRes(rnd, ['des coquilles d’huîtres', 'des oursins fossiles', 'des coquilles de bivalves marins']);
      const grés = ech.find(e => e.k === 1);
      return {
        contexte: 'Les roches sédimentaires détritiques sont formées de débris (grains) issus de l’érosion d’autres roches. On cherche à les nommer, puis à retrouver le milieu où leurs sédiments se sont déposés.',
        elements: [
          docSci('Observations à la loupe binoculaire de trois roches d’une même région', { type: 'tableau', entetes: ['Échantillon', 'Taille moyenne des grains', 'Forme des grains', 'Effervescence à l’acide sur le liant'],
            lignes: ech.map(e => [e.nom, affiche(e.mm), e.forme, e.acide ? 'Oui' : 'Non']), largeurs: [1.1, 1.2, 1.5, 1.4], note: `Dans l’échantillon ${grés.nom.slice(-1)}, on trouve aussi ${fossile}.` }),
          docSci('Clé simplifiée des roches détritiques', { type: 'tableau', entetes: ['Roche', 'Sédiment d’origine', 'Milieu de dépôt actuel où l’on trouve ce sédiment'], lignes: MILIEUX_DETRITIQUES_SCI, largeurs: [0.9, 1.3, 2] }),
          qSci('Nommez chaque échantillon à l’aide de la clé, en justifiant.', { lignes: 0, aide: '1 mm = 1 000 µm. Comparez la taille des grains aux limites 2 mm et 0,063 mm.',
            bloc: { type: 'tableau', entetes: ['Échantillon', 'Nom de la roche', 'Justification'], largeurs: [1, 1, 2.2], lignes: ech.map(e => [e.nom, repSci(MILIEUX_DETRITIQUES_SCI[e.k][0]), repSci(`grains de ${affiche(e.mm)} : ${MILIEUX_DETRITIQUES_SCI[e.k][1]}`)]) } }),
          qSci('L’acide chlorhydrique fait mousser (effervescence) le calcaire. Que nous apprend ce test sur le liant de chaque roche ? À quoi sert ce liant ?', { lignes: 3,
            reponse: `${ech.filter(e => e.acide).map(e => e.nom).join(' et ') || 'Aucun échantillon'} : liant calcaire (effervescence) ; ${ech.filter(e => !e.acide).map(e => e.nom).join(' et ')} : liant non calcaire (siliceux ou argileux). Le liant (ciment) soude les grains entre eux : c’est la cimentation, qui transforme un sédiment meuble en roche cohérente.` }),
          qSci('Le principe d’actualisme dit que les phénomènes du passé obéissent aux mêmes lois que ceux d’aujourd’hui. Appliquez-le pour proposer le milieu de dépôt de chaque roche.', { lignes: 4,
            aide: 'Utilisez la dernière colonne de la clé : où se déposent aujourd’hui des galets, des sables, des argiles ?',
            reponse: ech.map(e => `${e.nom} (${MILIEUX_DETRITIQUES_SCI[e.k][0].toLowerCase()}) : ${MILIEUX_DETRITIQUES_SCI[e.k][2]}`).join(' ; ') + '. Plus les grains sont gros, plus le courant qui les a déposés était fort.' }),
          qSci(`Quelle information supplémentaire apportent ${fossile} trouvés dans l’échantillon ${grés.nom.slice(-1)} ?`, { lignes: 2,
            reponse: `Ces fossiles d’animaux marins montrent que le sable s’est déposé dans la mer, près des côtes (plage ou plateau continental) : on précise ainsi le paléo-environnement.` }),
          docSci('Le passage du sédiment à la roche', { type: 'texte', texte: [`Un sable fraîchement déposé contient environ ${p0} % de vides remplis d’eau (porosité). Enfoui sous d’autres dépôts, il se tasse : l’eau est chassée. À quelques centaines de mètres de profondeur, sa porosité n’est plus que de ${p1} %.`,
            'Des minéraux dissous dans l’eau qui circule précipitent ensuite entre les grains et les soudent : c’est la cimentation.'] }),
          qSci(`On considère ${vol} cm3 de sable frais. Le volume des grains ne change pas lors de l’enfouissement. Calculez le volume des grains, puis le volume final du sédiment tassé et le volume d’eau chassée.`, { lignes: 4,
            aide: `Volume des grains = volume total × (1 – porosité). Volume final = volume des grains / (1 – porosité finale).`,
            reponse: `Grains : ${vol} × (1 – ${vSci(p0 / 100, 2)}) = ${vSci(solide)} cm3. Volume final : ${vSci(solide)} / (1 – ${vSci(p1 / 100, 2)}) = ${vSci(volFin)} cm3. Eau chassée : ${vol} – ${vSci(volFin)} = ${vSci(perte)} cm3, soit ${entSci(perte)} % du volume de départ.` }),
          qSci('Résumez en deux phrases comment un sédiment devient une roche sédimentaire détritique.', { lignes: 3,
            reponse: 'Enfoui sous d’autres dépôts, le sédiment se tasse et perd son eau : c’est la compaction. Puis un ciment (calcaire, siliceux…) précipite entre les grains et les soude : c’est la cimentation, qui donne une roche cohérente.' }),
        ],
      };
    },
  },

  alteration: {
    fabriquer(rnd) {
      const roches = [['Granite', aleaSci(rnd, 0.3, 0.8)], ['Calcaire', aleaSci(rnd, 6, 11)], ['Grès à ciment siliceux', aleaSci(rnd, 0.1, 0.4)]].map(([n, p]) => [n, arrondiSci(p, 1)]);
      // Bassins versants : roche, température moyenne, pluie annuelle → matières dissoutes exportées (t/km²/an).
      const bassins = [['Bassin 1', 'Granite', 6, 900], ['Bassin 2', 'Granite', 25, 2200], ['Bassin 3', 'Granite', 12, 1000], ['Bassin 4', 'Calcaire', 12, 1000], ['Bassin 5', 'Granite', 12, 2000]]
        .map(([n, roche, t, p]) => {
          const tt = Math.round(t + aleaSci(rnd, -1, 1)), pp = Math.round((p + aleaSci(rnd, -80, 80)) / 10) * 10;
          const base = roche === 'Calcaire' ? aleaSci(rnd, 90, 130) : aleaSci(rnd, 6, 9);
          return { n, roche, t: tt, p: pp, d: Math.round(base * (pp / 1000) * Math.exp(0.055 * (tt - 12))) };
        });
      const b = k => bassins[k];
      return {
        contexte: 'L’altération est la transformation physique et chimique des roches au contact de l’eau et de l’air. On cherche de quoi dépend son intensité.',
        elements: [
          docSci('Expérience : 50 g de roche broyée placés deux mois dans de l’eau légèrement acide (comme l’eau de pluie chargée de CO2)', { type: 'tableau', entetes: ['Roche', 'Masse perdue (en % de la masse de départ)'], lignes: roches.map(([n, p]) => [n, `${vSci(p)} %`]) }),
          qSci('Classez les roches de la plus altérable à la moins altérable. Proposez une explication liée à leur composition.', { lignes: 3, aide: 'Le calcaire est formé de calcite, qui se dissout dans l’eau acide ; le granite contient du quartz très résistant et des feldspaths et micas qui se transforment lentement en argiles.',
            reponse: `${[...roches].sort((a, c) => c[1] - a[1]).map(([n, p]) => `${n} (${vSci(p)} %)`).join(' > ')}. La calcite du calcaire se dissout facilement dans l’eau acide ; le granite ne s’altère que lentement (feldspaths et micas transformés en argiles, le quartz résiste) ; le grès à ciment siliceux est presque inaltérable. L’altération dépend de la nature de la roche.` }),
          qSci('Quel test chimique simple permettrait de montrer que l’eau a dissous du calcaire ?', { lignes: 2,
            reponse: 'Rechercher les ions calcium dans l’eau (avec de l’oxalate d’ammonium : précipité blanc), ou comparer la conductivité de l’eau avant et après l’expérience.' }),
          docSci('Matières dissoutes exportées par des rivières de cinq bassins versants (tonnes par km² et par an)', { type: 'tableau', entetes: ['Bassin', 'Roche dominante', 'Température moyenne (°C)', 'Pluie (mm/an)', 'Matières dissoutes (t/km²/an)'],
            lignes: bassins.map(x => [x.n, x.roche, String(x.t), String(x.p), String(x.d)]), largeurs: [0.9, 1.1, 1.1, 0.9, 1.3] }),
          qSci('En choisissant à chaque fois deux bassins qui ne diffèrent que par un seul facteur, montrez l’effet de la nature de la roche, de la pluie, puis de la température.', { lignes: 0,
            aide: 'Pour la roche : deux bassins de même climat. Pour la pluie : même roche, même température. Pour la température : regardez les bassins les plus différents.',
            bloc: { type: 'tableau', entetes: ['Facteur', 'Bassins comparés', 'Résultat'], largeurs: [0.9, 1, 2.4], lignes: [
              ['Nature de la roche', repSci('3 et 4'), repSci(`calcaire ${b(3).d} t contre granite ${b(2).d} t : le calcaire s’altère bien plus`)],
              ['Pluie', repSci('3 et 5'), repSci(`${b(4).p} mm : ${b(4).d} t contre ${b(2).p} mm : ${b(2).d} t ; plus de pluie, plus d’altération`)],
              ['Température', repSci('1, 3 et 2'), repSci(`${b(0).t} °C : ${b(0).d} t, ${b(2).t} °C : ${b(2).d} t, ${b(1).t} °C : ${b(1).d} t ; la chaleur accélère l’altération`)]] } }),
          qSci('Où l’altération des granites sera-t-elle la plus intense : en Bretagne ou sous un climat tropical humide ? Justifiez avec les données.', { lignes: 3,
            reponse: `Sous un climat tropical humide : chaud et très pluvieux, comme le bassin 2 (${b(1).t} °C, ${b(1).p} mm, ${b(1).d} t/km²/an contre ${b(0).d} pour le bassin 1, plus froid et plus sec). On y trouve des couches d’altération de plusieurs dizaines de mètres.` }),
          qSci('Concluez : de quels facteurs dépend l’intensité de l’altération des roches ?', { lignes: 3,
            reponse: 'L’altération dépend de plusieurs facteurs : la nature de la roche (composition, cohérence), le climat (l’eau est le principal agent ; la chaleur accélère les réactions) et la végétation. Un même effet a plusieurs causes.' }),
        ],
      };
    },
  },

  materiaux: {
    fabriquer(rnd) {
      const surface = 90 + Math.floor(rnd() * 6) * 10, parM2 = arrondiSci(aleaSci(rnd, 1.6, 2.4), 1), habitants = 3000 + Math.floor(rnd() * 70) * 100, parHab = arrondiSci(aleaSci(rnd, 5.5, 7), 1);
      const granulats = surface * parM2, commune = habitants * parHab, camions = Math.ceil(granulats / 25);
      const baisse = arrondiSci(aleaSci(rnd, 1.2, 3), 1);
      const materiaux = melangeSci(rnd, [['Béton (granulats)', 'Sables et graviers de rivière ou de carrière', 'Dépôts de cours d’eau (alluvions)'], ['Ciment', 'Calcaire et argile cuits à 1 450 °C', 'Roches sédimentaires'],
        ['Briques et tuiles', 'Argile cuite', 'Particules fines déposées en eau calme'], ['Verre des fenêtres', 'Sable riche en quartz fondu', 'Sable (grains de quartz issus de l’altération des granites)'], ['Plâtre', 'Gypse cuit', 'Roche formée par évaporation de l’eau de mer']]);
      return {
        contexte: 'Une grande partie des matériaux qui servent à construire nos maisons proviennent de l’érosion des reliefs et de la sédimentation : ce sont des ressources géologiques, formées en des milliers ou des millions d’années.',
        elements: [
          docSci('D’où viennent les matériaux d’une maison ?', { type: 'tableau', entetes: ['Matériau', 'Fabriqué à partir de…'], lignes: materiaux.map(([m, f]) => [m, f]), largeurs: [1, 2] }),
          qSci('Pour chaque matériau, indiquez l’origine géologique de la matière première.', { lignes: 0, aide: 'Pensez à l’érosion (altération, transport) et à la sédimentation (dépôt en rivière, en mer, en eau calme).',
            bloc: { type: 'tableau', entetes: ['Matériau', 'Origine géologique'], largeurs: [1, 2], lignes: materiaux.map(([m, , o]) => [m, repSci(o)]) } }),
          docSci('Quelques chiffres', { type: 'liste', items: [`Construire une maison demande environ ${vSci(parM2)} tonnes de granulats (sables et graviers) par m² habitable.`, `En France, on consomme chaque année environ ${vSci(parHab)} tonnes de granulats par habitant (routes, bâtiments…).`, 'Un camion transporte environ 25 tonnes.'] }),
          qSci(`Calculez la masse de granulats nécessaire pour une maison de ${surface} m², et le nombre de camions pour l’apporter.`, { lignes: 2,
            reponse: `${surface} × ${vSci(parM2)} = ${entSci(granulats)} tonnes, soit ${entSci(granulats)} / 25 = ${vSci(granulats / 25)} donc ${camions} camions.` }),
          qSci(`Calculez la masse de granulats consommée chaque année par une commune de ${entSci(habitants)} habitants. Commentez.`, { lignes: 2,
            reponse: `${entSci(habitants)} × ${vSci(parHab)} = ${entSci(commune)} tonnes par an. C’est énorme comparé à la lenteur de la formation de ces dépôts : à l’échelle humaine, ces ressources ne se renouvellent pas.` }),
          docSci('Extraction de sable et de graviers dans le lit d’une rivière', { type: 'texte', texte: `Après vingt ans d’extraction dans le lit d’une rivière, son fond s’est creusé de ${vSci(baisse)} m. En aval, les plages reçoivent moins de sable ; en amont, les berges s’effondrent et les piles d’un pont sont déchaussées. Aujourd’hui, l’extraction dans le lit des rivières est interdite en France : les granulats viennent de carrières ou du recyclage des bétons de démolition.` }),
          qSci('Expliquez pourquoi l’extraction dans la rivière a favorisé l’érosion.', { lignes: 3,
            reponse: `Les sables et graviers retirés ne sont plus là pour protéger le fond et les berges : la rivière creuse son lit (${vSci(baisse)} m) et sape ses berges. Elle transporte moins de sédiments vers l’aval, où les plages, moins alimentées, reculent.` }),
          qSci('Proposez deux solutions pour mieux gérer cette ressource.', { lignes: 3,
            reponse: 'Recycler les bétons et les déblais de démolition en granulats ; extraire en carrière plutôt qu’en rivière puis réaménager les sites ; construire avec d’autres matériaux (bois) ; limiter l’artificialisation des sols.' }),
        ],
      };
    },
  },

  litiere: {
    fabriquer(rnd) {
      const mois = [0, 2, 4, 6, 8, 10, 12], kL = aleaSci(rnd, 0.11, 0.15), kF = aleaSci(rnd, 0.035, 0.055);
      const large = mois.map(m => Math.round(100 * Math.exp(-kL * m))), fine = mois.map(m => Math.round(100 * Math.exp(-kF * m)));
      const animaux = [['Collemboles', 'débris végétaux, champignons', 'Décomposeur'], ['Acariens oribates', 'débris végétaux', 'Décomposeur'], ['Cloportes', 'feuilles mortes', 'Décomposeur'],
        ['Vers de terre', 'feuilles mortes, terre', 'Décomposeur'], ['Araignées', 'petits animaux', 'Prédateur'], ['Larves de carabes', 'petits animaux', 'Prédateur']]
        .map(([n, r, t]) => [n, r, t, 4 + Math.floor(rnd() * (t === 'Prédateur' ? 10 : 90))]);
      const tot = animaux.reduce((s, a) => s + a[3], 0), dec = animaux.filter(a => a[2] === 'Décomposeur').reduce((s, a) => s + a[3], 0);
      return {
        contexte: 'Chaque automne, une forêt reçoit plusieurs tonnes de feuilles mortes par hectare. Pourtant, elles ne s’accumulent pas d’année en année. On cherche qui les fait disparaître et ce que deviennent leurs éléments.',
        elements: [
          docSci('Masse de feuilles restant dans des sachets enterrés dans la litière (en % de la masse de départ)', { type: 'tableau', entetes: ['Mois', ...mois.map(String)],
            lignes: [['Sachet à mailles larges (5 mm)', ...large.map(String)], ['Sachet à mailles fines (0,05 mm)', ...fine.map(String)]], note: 'Les mailles fines ne laissent entrer que les microorganismes (bactéries, champignons) ; les mailles larges laissent aussi passer les petits animaux du sol.' }),
          qSci('Tracez les deux courbes sur le même graphique.', { lignes: 0,
            bloc: { type: 'graphe', x: { min: 0, max: 12, pas: 1, etiq: 2, titre: 'Mois' }, y: { min: 0, max: 100, pas: 10, etiq: 20, titre: 'Masse restante (%)' },
              series: [{ points: mois.map((m, i) => [m, large[i]]), nom: 'Mailles larges' }, { points: mois.map((m, i) => [m, fine[i]]), nom: 'Mailles fines' }], vide: true },
            reponse: 'Voir les courbes : la masse diminue dans les deux sachets, beaucoup plus vite avec les mailles larges.' }),
          qSci('Comparez les deux courbes et concluez sur le rôle des animaux du sol et des microorganismes.', { lignes: 4,
            reponse: `Au bout d’un an, il reste ${large[6]} % des feuilles dans le sachet à mailles larges contre ${fine[6]} % dans le sachet à mailles fines. Les microorganismes seuls décomposent lentement la litière ; les animaux du sol accélèrent beaucoup la décomposition (ils fragmentent les feuilles, ce qui facilite le travail des microorganismes).` }),
          docSci('Animaux extraits d’un litre de litière avec un appareil de Berlese', { type: 'tableau', entetes: ['Animal', 'Nourriture', 'Nombre'], lignes: animaux.map(([n, r, , k]) => [n, r, String(k)]) }),
          qSci('Calculez la part des animaux qui se nourrissent de matière organique morte. Quel nom leur donne-t-on ? Quel est le rôle des autres ?', { lignes: 3,
            reponse: `${dec} / ${tot} × 100 = ${Math.round(dec / tot * 100)} % : ce sont des décomposeurs (ils consomment la matière organique morte). Les araignées et les larves de carabes sont des prédateurs : ils mangent les décomposeurs. L’ensemble forme un réseau trophique.` }),
          qSci('Construisez un schéma du cycle de la matière dans une forêt avec : végétaux, feuilles mortes, animaux du sol, microorganismes, éléments minéraux du sol.', { lignes: 0, aide: 'Des flèches « est transformé en » ou « est prélevé par » ; le schéma doit se refermer sur lui-même.',
            bloc: cadreSci(170, 'Schéma du cycle de la matière'),
            reponse: 'Végétaux > (chute) feuilles mortes > fragmentées par les animaux du sol > décomposées par les bactéries et les champignons > éléments minéraux du sol > prélevés par les racines > nouvelle biomasse des végétaux (photosynthèse). La matière circule en cycle.' }),
          qSci('Dans un champ, la récolte est exportée et ne retourne pas au sol. Expliquez pourquoi l’agriculteur doit apporter des engrais.', { lignes: 3,
            reponse: 'La biomasse récoltée emporte les éléments minéraux prélevés dans le sol ; elle n’est pas décomposée sur place, donc ces éléments ne retournent pas au sol. Le cycle est ouvert : pour garder un sol fertile, il faut compenser par des engrais (minéraux ou organiques comme le fumier ou le compost).' }),
        ],
      };
    },
  },

  puberte: {
    fabriquer(rnd) {
      const cas = melangeSci(rnd, [['XY', 'présent', 'Testicules', 'Masculin'], ['XX', 'absent', 'Ovaires', 'Féminin'], ['XX', 'présent (sur un chromosome X)', 'Testicules', 'Masculin'], ['XY', 'absent (perdu ou non fonctionnel)', 'Ovaires peu développés', 'Féminin']]);
      const ages = [6, 8, 10, 12, 14, 16, 18], debut = 10 + Math.floor(rnd() * 2);
      const testo = ages.map(a => arrondiSci(a < debut ? aleaSci(rnd, 0.1, 0.3) : Math.min(7, 0.3 + (a - debut) * aleaSci(rnd, 0.9, 1.1)), 1));
      const oestro = ages.map(a => Math.round(a < debut - 1 ? aleaSci(rnd, 5, 15) : 15 + (a - debut + 1) * aleaSci(rnd, 18, 25)));
      const i14 = ages.indexOf(14);
      return {
        contexte: 'Le sexe biologique se met en place sur une longue période, de la fécondation à la puberté. On cherche ce qui détermine la formation des testicules ou des ovaires, puis ce qui déclenche la puberté.',
        elements: [
          partieSci('Partie 1 — Le gène SrY et les gonades'),
          docSci('Quelques personnes chez qui on a étudié le caryotype et le gène SrY (porté normalement par le chromosome Y)', { type: 'tableau', entetes: ['Personne', 'Chromosomes sexuels', 'Gène SrY', 'Gonades', 'Appareil génital'],
            lignes: cas.map((c, i) => [`Personne ${i + 1}`, ...c]), largeurs: [0.9, 0.9, 1.6, 1.1, 1] }),
          qSci('Les chromosomes sexuels suffisent-ils à prévoir le type de gonades ? Justifiez avec le tableau.', { lignes: 3,
            reponse: `Non : ${cas.map((c, i) => (c[0] === 'XX' && c[2] === 'Testicules') || (c[0] === 'XY' && c[2] !== 'Testicules') ? `la personne ${i + 1} est ${c[0]} avec des ${c[2].toLowerCase()}` : '').filter(Boolean).join(' et ')}. Ce n’est pas le chromosome Y entier qui compte.` }),
          qSci('Quel est le rôle du gène SrY ? Justifiez.', { lignes: 3,
            reponse: 'Chaque fois que le gène SrY est présent et fonctionnel, des testicules se forment, même chez une personne XX ; quand il est absent, les gonades indifférenciées deviennent des ovaires, même chez une personne XY. Le gène SrY déclenche la transformation des gonades indifférenciées en testicules.' }),
          partieSci('Partie 2 — Les hormones de la puberté'),
          docSci('Concentration moyenne des hormones sexuelles dans le sang selon l’âge', { type: 'tableau', entetes: ['Âge (ans)', ...ages.map(String)],
            lignes: [['Testostérone chez les garçons (ng/mL)', ...testo.map(x => vSci(x))], ['Œstradiol (œstrogène) chez les filles (pg/mL)', ...oestro.map(String)]], largeurs: [2.6, ...ages.map(() => 0.7)] }),
          qSci('Tracez l’évolution de la testostérone chez les garçons en fonction de l’âge.', { lignes: 0,
            bloc: { type: 'graphe', x: { min: 6, max: 18, pas: 1, etiq: 2, titre: 'Âge (ans)' }, y: { min: 0, max: 8, pas: 0.5, etiq: 1, titre: 'Testostérone (ng/mL)' }, series: [{ points: ages.map((a, i) => [a, testo[i]]) }], vide: true },
            reponse: `Voir la courbe : presque nulle jusqu’à ${debut} ans, elle augmente ensuite fortement.` }),
          qSci('Décrivez l’évolution des deux hormones, puis reliez-la à l’apparition des caractères sexuels secondaires.', { lignes: 4,
            reponse: `Avant ${debut} ans environ, les deux hormones sont très faibles. Ensuite, la testostérone passe à ${vSci(testo[i14])} ng/mL à 14 ans et l’œstradiol à ${oestro[i14]} pg/mL. Ces hormones, produites par les testicules (cellules interstitielles) et les ovaires (follicules), agissent sur des organes cibles : pilosité, voix, seins, organes génitaux… et les gonades deviennent fonctionnelles.` }),
          qSci('Construisez un schéma fonctionnel allant du gène SrY à l’appareil sexuel fonctionnel à la puberté.', { lignes: 0, bloc: cadreSci(150, 'Schéma fonctionnel'),
            reponse: 'Fécondation > chromosomes sexuels > gène SrY présent ou absent > gonades indifférenciées transformées en testicules ou en ovaires > à la puberté, production de testostérone ou d’œstrogènes et de progestérone > action sur les organes cibles > caractères sexuels secondaires et appareil reproducteur fonctionnel.' }),
        ],
      };
    },
  },

  pilule: {
    fabriquer(rnd) {
      const jours = [1, 4, 7, 10, 12, 13, 14, 15, 17, 21, 25, 28], pic = 14;
      const lh = jours.map(j => Math.round(j === pic ? aleaSci(rnd, 55, 75) : j === pic - 1 || j === pic + 1 ? aleaSci(rnd, 18, 28) : aleaSci(rnd, 5, 10)));
      const fsh = jours.map(j => Math.round(j === pic ? aleaSci(rnd, 14, 18) : j < 7 ? aleaSci(rnd, 7, 10) : aleaSci(rnd, 3, 6)));
      const oe = jours.map(j => Math.round(j <= 4 ? aleaSci(rnd, 30, 50) : j <= 13 ? 40 + (j - 4) * aleaSci(rnd, 22, 28) : j <= 15 ? aleaSci(rnd, 90, 130) : aleaSci(rnd, 110, 170) * (j <= 25 ? 1 : 0.5)));
      const pro = jours.map(j => arrondiSci(j <= pic ? aleaSci(rnd, 0.3, 0.8) : j <= 25 ? aleaSci(rnd, 8, 15) : aleaSci(rnd, 2, 4), 1));
      const pilLH = jours.map(() => Math.round(aleaSci(rnd, 3, 6))), pilFSH = jours.map(() => Math.round(aleaSci(rnd, 2, 4)));
      const k = jours.indexOf(pic);
      return {
        contexte: 'Chez la femme, l’hypothalamus produit une neurohormone, la GnRH, qui stimule l’hypophyse. L’hypophyse produit deux hormones, FSH et LH, qui agissent sur les ovaires. Les ovaires produisent des œstrogènes (œstradiol) et de la progestérone.',
        elements: [
          docSci('Concentrations des hormones dans le sang au cours d’un cycle de 28 jours (femme sans contraception)', { type: 'tableau', entetes: ['Jour', ...jours.map(String)],
            lignes: [['LH (UI/L)', ...lh.map(String)], ['FSH (UI/L)', ...fsh.map(String)], ['Œstradiol (pg/mL)', ...oe.map(String)], ['Progestérone (ng/mL)', ...pro.map(x => vSci(x))]], largeurs: [1.8, ...jours.map(() => 0.6)],
            note: 'La FSH favorise la croissance des follicules, qui produisent l’œstradiol. Un pic de LH déclenche l’ovulation ; le follicule devient alors le corps jaune, qui produit la progestérone.' }),
          qSci('Repérez le jour de l’ovulation. Justifiez.', { lignes: 2, aide: 'Cherchez la valeur la plus forte de LH.',
            reponse: `L’ovulation a lieu vers le jour ${pic} : c’est le jour du pic de LH (${lh[k]} UI/L, contre ${lh[0]} UI/L au jour 1).` }),
          qSci('Décrivez l’évolution de l’œstradiol et de la progestérone, et reliez-la au follicule puis au corps jaune.', { lignes: 3,
            reponse: `L’œstradiol augmente pendant la première partie du cycle (de ${oe[0]} à environ ${oe[k - 1]} pg/mL), produit par le follicule qui grandit. Après l’ovulation, la progestérone monte fortement (jusqu’à ${vSci(Math.max(...pro))} ng/mL), produite par le corps jaune ; les deux hormones baissent en fin de cycle quand le corps jaune régresse.` }),
          docSci('LH et FSH chez une femme prenant une pilule combinée (œstrogène et progestatif de synthèse) chaque jour', { type: 'tableau', entetes: ['Jour', ...jours.map(String)],
            lignes: [['LH (UI/L)', ...pilLH.map(String)], ['FSH (UI/L)', ...pilFSH.map(String)]], largeurs: [1.8, ...jours.map(() => 0.6)] }),
          qSci('Comparez ces résultats à ceux du cycle sans contraception. Que peut-on en déduire ?', { lignes: 3,
            reponse: `Sous pilule, la LH reste basse (au plus ${Math.max(...pilLH)} UI/L) : il n’y a plus de pic de LH, donc plus d’ovulation. La FSH reste aussi basse (au plus ${Math.max(...pilFSH)} UI/L) : les follicules ne grandissent pas.` }),
          criteresSci('explicatif', 'Construire un texte explicatif'),
          qSci('Rédigez un texte expliquant comment la pilule combinée empêche une grossesse.', { lignes: 8,
            aide: 'Idées-clés : hormones de synthèse comme celles des ovaires ; hypothalamus et hypophyse freinés ; LH et FSH basses ; pas de pic de LH ; pas d’ovulation.',
            reponse: 'La pilule combinée contient des hormones de synthèse proches des œstrogènes et de la progestérone produits par les ovaires. Prises chaque jour, elles « leurrent » le système : l’hypothalamus et l’hypophyse se comportent comme si les ovaires produisaient beaucoup d’hormones et sont freinés. La FSH et la LH restent basses : les follicules ne se développent pas et il n’y a pas de pic de LH, donc pas d’ovulation. Sans ovocyte, il ne peut pas y avoir de fécondation. La pilule épaissit aussi la glaire cervicale et amincit la muqueuse utérine.' }),
          qSci('La pilule protège-t-elle des infections sexuellement transmissibles ? Quel moyen de contraception le fait ?', { lignes: 2,
            reponse: 'Non : la pilule n’empêche pas le passage des virus et des bactéries. Seul le préservatif (masculin ou féminin) protège à la fois d’une grossesse et des IST.' }),
        ],
      };
    },
  },

  recompense: {
    fabriquer(rnd) {
      const zones = ['Aire tegmentale ventrale', 'Noyau accumbens', 'Cortex préfrontal', 'Cortex visuel'];
      const situations = melangeSci(rnd, [['Goûter un aliment très apprécié', [1, 1, 1, 0]], ['Écouter sa musique préférée', [1, 1, 1, 0]], ['Recevoir un compliment', [1, 1, 1, 0]], ['Gagner à un jeu', [1, 1, 1, 0]]]).slice(0, 3);
      const temoin = ['Regarder une image neutre (une chaise)', [0, 0, 0, 1]];
      const activ = s => s[1].map((on, i) => Math.round(on ? aleaSci(rnd, 2.2, 4.5) * 10 : (i === 3 ? (s === temoin ? aleaSci(rnd, 2.5, 3.5) : aleaSci(rnd, 1, 2.5)) : aleaSci(rnd, 0, 0.4)) * 10) / 10);
      const lignes = [...situations, temoin].map(s => [s[0], ...activ(s)]);
      const affirmations = melangeSci(rnd, [['Les hormones sexuelles agissent sur le désir.', 'Biologique'], ['Le respect et la confiance entre partenaires comptent beaucoup.', 'Psycho-affective'],
        ['Les normes et les lois d’une société encadrent les relations.', 'Sociale'], ['Le circuit de la récompense s’active lors d’expériences agréables.', 'Biologique'], ['Les émotions et l’histoire de chacun influencent ses relations.', 'Psycho-affective']]);
      return {
        contexte: 'Manger, écouter de la musique, réussir un défi… procurent du plaisir. On cherche s’il existe une base biologique commune à ces plaisirs.',
        elements: [
          docSci('Activation de quatre zones du cerveau mesurée par IRM fonctionnelle chez des volontaires (augmentation de l’activité, en %)', { type: 'tableau', entetes: ['Situation', ...zones],
            lignes: lignes.map(([n, ...v]) => [n, ...v.map(x => vSci(x))]), largeurs: [2, 1, 1, 1, 1], note: 'Valeurs moyennes simplifiées pour l’exercice. Une valeur proche de 0 signifie que la zone n’est pas plus active qu’au repos.' }),
          qSci('Quelles zones sont activées dans les trois situations agréables ? Le sont-elles avec l’image neutre ?', { lignes: 3,
            reponse: `L’aire tegmentale ventrale, le noyau accumbens et le cortex préfrontal s’activent dans les trois situations agréables (par exemple ${vSci(lignes[0][2])} % pour le noyau accumbens avec « ${lignes[0][0].toLowerCase()} »), mais presque pas avec l’image neutre (${vSci(lignes[3][2])} %). Le cortex visuel, lui, s’active surtout quand on regarde une image.` }),
          qSci('Que pouvez-vous en conclure ?', { lignes: 3,
            reponse: 'Des expériences agréables très différentes activent les mêmes zones du cerveau, reliées entre elles : c’est le circuit de la récompense. Son activation procure une sensation de plaisir.' }),
          qSci('Ce circuit s’active aussi lors de l’activité sexuelle. Expliquez en quoi il peut influencer les comportements.', { lignes: 3,
            reponse: 'Le plaisir ressenti quand le circuit s’active pousse à renouveler le comportement qui l’a déclenché : le circuit de la récompense participe ainsi à la motivation, dans l’activité sexuelle comme en dehors.' }),
          qSci('La sexualité humaine ne se résume pas à la biologie. Classez chaque affirmation selon la composante de la sexualité qu’elle illustre.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Affirmation', 'Composante (biologique, psycho-affective ou sociale)'], largeurs: [2.4, 1.3], lignes: affirmations.map(([a, c]) => [a, repSci(c)]) } }),
        ],
      };
    },
  },

  selectionSexuelle: {
    fabriquer(rnd) {
      const exemples = melangeSci(rnd, [['Le mâle du pinson chante au printemps ; les femelles s’approchent.', 'Mâle', 'Femelle', 'Chant', 'Sonore'],
        ['La femelle du bombyx libère une phéromone ; des mâles arrivent de plusieurs kilomètres.', 'Femelle', 'Mâle', 'Phéromone', 'Chimique'],
        ['Une abeille revenue à la ruche danse ; ses sœurs partent vers les fleurs.', 'Abeille butineuse', 'Autres ouvrières', 'Danse', 'Visuel et tactile'],
        ['Le paon mâle fait la roue devant une femelle.', 'Mâle', 'Femelle', 'Roue et ocelles', 'Visuel']]).slice(0, 3);
      const groupes = [['Queue raccourcie (14 cm)', 0], ['Queue non modifiée, témoin (50 cm)', 1], ['Queue coupée puis recollée, témoin (50 cm)', 1], ['Queue allongée (75 cm)', 2]];
      const nids = groupes.map(([n, k]) => [n, arrondiSci(k === 0 ? aleaSci(rnd, 0.2, 0.6) : k === 1 ? aleaSci(rnd, 1.1, 1.6) : aleaSci(rnd, 2.2, 3), 1)]);
      const surv = arrondiSci(aleaSci(rnd, 8, 14), 0);
      return {
        contexte: 'Chez de nombreux animaux, les mâles portent des caractères spectaculaires (plumes, cornes, couleurs) qui semblent plutôt gêner leur survie. On cherche à comprendre leur rôle.',
        elements: [
          qSci('Pour chaque exemple de communication, complétez le tableau.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Exemple', 'Émetteur', 'Récepteur', 'Message', 'Type de signal'], largeurs: [2.4, 0.8, 0.9, 0.8, 0.8], lignes: exemples.map(([e, ...r]) => [e, ...r.map(repSci)]) } }),
          docSci('Une expérience sur le veuve à longue queue, un oiseau d’Afrique', { type: 'texte', texte: ['Chez cet oiseau, le mâle porte en période de reproduction une queue d’environ 50 cm, alors que la femelle a une queue courte. Il parade en vol au-dessus de son territoire, où les femelles viennent construire leur nid.',
            'Des chercheurs ont formé quatre groupes de mâles et compté, un mois plus tard, le nombre moyen de nids de femelles sur le territoire de chaque mâle.'] }),
          docSci('Nombre moyen de nouveaux nids par territoire', { type: 'tableau', entetes: ['Groupe de mâles', 'Nids par territoire'], lignes: nids.map(([n, v]) => [n, vSci(v)]) }),
          qSci('À quoi servent les deux groupes témoins ?', { lignes: 3, aide: 'Le fait de manipuler l’oiseau et de couper puis recoller la queue pourrait-il à lui seul changer le résultat ?',
            reponse: 'Ils permettent de vérifier que seule la longueur de la queue change le résultat : le témoin non modifié donne la référence, le témoin coupé puis recollé montre que la manipulation elle-même n’a pas d’effet.' }),
          qSci('Interprétez les résultats.', { lignes: 4,
            reponse: `Plus la queue est longue, plus le mâle attire de femelles : ${vSci(nids[0][1])} nid par territoire pour une queue raccourcie, environ ${vSci(nids[1][1])} pour les témoins et ${vSci(nids[3][1])} pour une queue allongée. Les femelles choisissent préférentiellement les mâles à longue queue : c’est la sélection sexuelle.` }),
          qSci(`Une longue queue gêne le vol : on estime que ces mâles sont ${vSci(surv, 0)} % plus souvent capturés par des prédateurs. Expliquez pourquoi ce caractère s’est pourtant maintenu et accentué au fil des générations.`, { lignes: 5,
            reponse: 'Les mâles à longue queue survivent un peu moins, mais ils ont beaucoup plus de descendants, car les femelles les choisissent. Ils transmettent donc plus souvent les allèles responsables de la longue queue. Tant que l’avantage reproductif l’emporte sur le coût pour la survie, le caractère se maintient et s’accentue : c’est la sélection sexuelle, une forme de sélection naturelle, à l’origine du dimorphisme sexuel.' }),
        ],
      };
    },
  },

  derive: {
    fabriquer(rnd) {
      // Vraie simulation de Wright-Fisher : 2N allèles tirés au hasard à chaque génération.
      const iles = [['Île 1', 10], ['Île 2', 10], ['Île 3', 250]], p0 = unRes(rnd, [0.5, 0.6]), G = 10;
      const sims = iles.map(([, n]) => {
        const f = [p0];
        for (let g = 1; g <= G; g++) { const p = f[g - 1]; let k = 0; for (let i = 0; i < 2 * n; i++) if (rnd() < p) k++; f.push(k / (2 * n)); }
        return f;
      });
      const gens = Array.from({ length: G + 1 }, (_, g) => g);
      const ecart = f => Math.max(...f.map(x => Math.abs(x - p0)));
      const fixe = sims.slice(0, 2).map((f, i) => { const g = f.findIndex(x => x === 0 || x === 1); return g >= 0 ? `sur l’île ${i + 1}, l’allèle ${f[g] === 1 ? 'est fixé (fréquence 1)' : 'a disparu (fréquence 0)'} dès la génération ${g}` : ''; }).filter(Boolean);
      return {
        contexte: `Une tempête a emporté des lézards d’une population continentale sur trois îles isolées. Le gène de la couleur de la peau existe sous deux allèles, « vert » et « brun », qui n’apportent ni avantage ni inconvénient. Au départ, l’allèle vert a la même fréquence, ${vSci(p0, 1)}, dans les trois populations.`,
        elements: [
          docSci('Fréquence de l’allèle « vert » au fil des générations', { type: 'tableau', entetes: ['Génération', ...gens.map(String)],
            lignes: iles.map(([n, e], i) => [`${n} (${e} lézards)`, ...sims[i].map(x => vSci(x, 2))]), largeurs: [1.6, ...gens.map(() => 0.55)],
            note: 'La fréquence d’un allèle = nombre d’exemplaires de cet allèle / nombre total d’allèles du gène dans la population (2 par individu).' }),
          qSci('Tracez, sur le même graphique, l’évolution de la fréquence de l’allèle vert pour les trois îles.', { lignes: 0,
            bloc: { type: 'graphe', x: { min: 0, max: G, pas: 1, etiq: 1, titre: 'Génération' }, y: { min: 0, max: 1, pas: 0.1, etiq: 0.2, titre: 'Fréquence de l’allèle vert' },
              series: iles.map(([n], i) => ({ points: gens.map(g => [g, sims[i][g]]), nom: n })), vide: true },
            reponse: 'Voir les courbes : sur les petites îles, la fréquence varie beaucoup d’une génération à l’autre ; sur la grande île, elle reste proche de sa valeur de départ.' }),
          qSci('Comparez l’évolution de la fréquence sur les trois îles, en citant des valeurs.', { lignes: 4,
            reponse: `Sur l’île 1, la fréquence s’écarte jusqu’à ${vSci(ecart(sims[0]), 2)} de sa valeur de départ et vaut ${vSci(sims[0][G], 2)} à la génération ${G} ; sur l’île 2, l’écart atteint ${vSci(ecart(sims[1]), 2)} (${vSci(sims[1][G], 2)} à la fin) ; sur l’île 3, il ne dépasse pas ${vSci(ecart(sims[2]), 2)}.${fixe.length ? ` De plus, ${fixe.join(' ; ')}.` : ''} Les deux petites îles n’évoluent pas de la même façon.` }),
          qSci('Les allèles ne donnent aucun avantage. Expliquez ces variations, puis le rôle de l’effectif de la population.', { lignes: 4, aide: 'À chaque génération, seuls certains individus, pris au hasard, se reproduisent et transmettent leurs allèles.',
            reponse: 'Les allèles transmis à la génération suivante sont « tirés au hasard » parmi ceux des parents : la fréquence varie aléatoirement, c’est la dérive génétique. Dans une petite population, le hasard pèse beaucoup (comme quand on lance une pièce 10 fois au lieu de 500), donc la fréquence varie fortement et un allèle peut disparaître ou se fixer en quelques générations. Dans une grande population, ces variations se compensent.' }),
          qSci('En quoi la dérive génétique se distingue-t-elle de la sélection naturelle ?', { lignes: 3,
            reponse: 'La sélection naturelle favorise les allèles qui donnent un avantage dans un milieu donné : elle a une direction. La dérive génétique modifie les fréquences au hasard, même pour des allèles neutres, et d’autant plus vite que la population est petite.' }),
        ],
      };
    },
  },

  crises: {
    fabriquer(rnd) {
      const ma = [540, 500, 445, 400, 372, 330, 260, 252, 230, 201, 150, 100, 66, 40, 0];
      const base = [150, 330, 470, 400, 330, 360, 400, 190, 260, 210, 380, 530, 400, 590, 800];
      const familles = base.map(v => Math.round(v * aleaSci(rnd, 0.95, 1.05)));
      // (chutes au Permien et à la limite Crétacé-Paléocène)
      const avantK = Math.round(aleaSci(rnd, 520, 560)), apresK = Math.round(avantK * aleaSci(rnd, 0.74, 0.8));
      familles[11] = avantK; familles[12] = apresK;
      const especesK = Math.round(aleaSci(rnd, 70, 78)), fond = arrondiSci(aleaSci(rnd, 0.1, 1), 1), actuel = Math.round(aleaSci(rnd, 80, 140)), evalue = 10000 + Math.floor(rnd() * 20) * 1000;
      const disparues = Math.round(evalue * actuel / 1e6 * 100);
      return {
        contexte: 'Les fossiles montrent que la biodiversité a beaucoup changé au cours des temps géologiques. On se demande s’il y a eu plusieurs crises biologiques, et si nous vivons une nouvelle crise.',
        elements: [
          docSci('Nombre de familles d’animaux marins connues par les fossiles', { type: 'tableau', entetes: ['Millions d’années', ...ma.map(String)], lignes: [['Familles', ...familles.map(String)]], largeurs: [1.4, ...ma.map(() => 0.55)] }),
          qSci('Tracez l’évolution du nombre de familles au cours du temps, puis repérez les chutes brutales.', { lignes: 2,
            bloc: { type: 'graphe', x: { min: -550, max: 0, pas: 25, etiq: 50, titre: 'Temps (Ma)' }, y: { min: 0, max: 900, pas: 50, etiq: 100, titre: 'Familles marines' }, series: [{ points: ma.map((m, i) => [-m, familles[i]]) }], vide: true },
            reponse: `Le nombre de familles augmente globalement, mais avec des chutes brutales : vers – 445 Ma, – 372 Ma, – 252 Ma (de ${familles[6]} à ${familles[7]} familles), – 201 Ma et – 66 Ma (de ${avantK} à ${apresK}).` }),
          qSci('Comment évolue la biodiversité après chaque chute ? Comment appelle-t-on ces épisodes ?', { lignes: 3,
            reponse: 'Après chaque chute, le nombre de familles remonte et dépasse souvent la valeur d’avant : les survivants se diversifient en occupant les milieux libérés. Une extinction massive suivie d’une diversification est une crise biologique.' }),
          docSci('La limite Crétacé-Paléocène (– 66 millions d’années)', { type: 'liste', items: [`Environ ${especesK} % des espèces disparaissent en un temps très court à l’échelle géologique, dont les ammonites et les dinosaures non aviens.`, 'Causes les plus probables : la chute d’une grosse météorite et un volcanisme intense en Inde.'] }),
          qSci('Calculez le pourcentage de familles marines disparues à la limite Crétacé-Paléocène, et comparez au pourcentage d’espèces disparues. Proposez une explication à la différence.', { lignes: 3, aide: 'Pourcentage = (familles avant – familles après) / familles avant × 100.',
            reponse: `(${avantK} – ${apresK}) / ${avantK} × 100 = ${Math.round((avantK - apresK) / avantK * 100)} % des familles, contre environ ${especesK} % des espèces. Une famille disparaît seulement si toutes ses espèces disparaissent : il suffit qu’une espèce survive pour que la famille se maintienne.` }),
          docSci('Le rythme des extinctions aujourd’hui', { type: 'liste', items: [`Hors crise, le rythme naturel d’extinction est d’environ ${vSci(fond)} espèce par million d’espèces et par an.`, `Pour les vertébrés étudiés depuis 1900, on mesure aujourd’hui environ ${actuel} extinctions par million d’espèces et par an.`, 'Causes principales : destruction des milieux, surexploitation, pollutions, espèces introduites, changement climatique.'] }),
          qSci(`Combien de fois le rythme actuel est-il plus rapide que le rythme naturel ? Combien d’espèces disparaîtraient en un siècle parmi ${entSci(evalue)} espèces à ce rythme ?`, { lignes: 3,
            reponse: `${actuel} / ${vSci(fond)} = environ ${entSci(actuel / fond)} fois plus rapide. En un siècle : ${entSci(evalue)} × ${actuel} / 1 000 000 × 100 = ${entSci(disparues)} espèces environ.` }),
          criteresSci('argumente', 'Construire un texte argumenté'),
          qSci('Rédigez un texte argumenté : peut-on parler d’une sixième crise biologique ?', { lignes: 9,
            reponse: `Une crise biologique est une extinction massive, rapide à l’échelle géologique, suivie d’une diversification. Les fossiles montrent cinq grandes crises, dont celle de la limite Crétacé-Paléocène (${especesK} % des espèces). Or le rythme actuel des extinctions est environ ${entSci(actuel / fond)} fois plus rapide que le rythme naturel, et les causes en sont surtout les activités humaines. Si ce rythme se maintient, une grande part des espèces pourrait disparaître en quelques siècles, un temps très court à l’échelle géologique : on peut donc parler d’une sixième crise biologique en cours.` }),
        ],
      };
    },
  },

  /* ----- Évaluations types v1.76 ----- */

  evalRoches: {
    fabriquer(rnd) {
      // Carotte : de bas en haut, conglomérat → grès → pélite (montée du niveau marin) ou l'inverse.
      const monte = rnd() < 0.5, ordre = monte ? [0, 1, 2] : [2, 1, 0];
      const ep = ordre.map(() => Math.round(aleaSci(rnd, 3, 9)));
      const couches = ordre.map((k, i) => ({ k, ep: ep[i] })).reverse(); // (affichées du haut vers le bas)
      const classes = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7], centre = aleaSci(rnd, 0.3, 0.45);
      const eff = classes.map(c => Math.max(0, Math.round(26 * Math.exp(-(((c + 0.05 - centre) / 0.15) ** 2)) + aleaSci(rnd, -1, 1))));
      const n = eff.reduce((s, x) => s + x, 0), mode = classes[eff.indexOf(Math.max(...eff))];
      const moy = eff.reduce((s, x, i) => s + x * (classes[i] + 0.05), 0) / n;
      return {
        contexte: 'Un forage réalisé près d’une côte a traversé plusieurs couches de roches sédimentaires détritiques. On cherche à reconstituer l’histoire de la région.',
        grille: [['C4.2', 'Construire un histogramme correct (titre, axes, unités, barres exactes).'], ['C1.4', 'Nommer les roches avec des valeurs justes et interpréter la succession des couches.'], ['C1.3', 'Raisonner : appliquer l’actualisme et expliquer la formation d’une roche (compaction, cimentation).']],
        elements: [
          docSci('La carotte de forage (de la surface vers la profondeur)', { type: 'tableau', entetes: ['Couche', 'Épaisseur (m)', 'Description à la loupe'],
            lignes: couches.map((c, i) => [`Couche ${i + 1}${i === 0 ? ' (en haut)' : i === 2 ? ' (en bas)' : ''}`, String(c.ep), ['Galets arrondis de 1 à 5 cm, liés par un ciment', 'Grains de sable visibles à l’œil nu, liés par un ciment', 'Roche fine et tendre ; grains invisibles même à la loupe'][c.k]]), largeurs: [1.1, 0.8, 2.6] }),
          docSci('Clé simplifiée', { type: 'tableau', entetes: ['Roche', 'Sédiment d’origine', 'Milieu de dépôt actuel'], lignes: MILIEUX_DETRITIQUES_SCI, largeurs: [0.9, 1.3, 2] }),
          qSci('Nommez la roche de chaque couche en justifiant.', { points: 3, lignes: 3,
            reponse: couches.map((c, i) => `Couche ${i + 1} : ${MILIEUX_DETRITIQUES_SCI[c.k][0].toLowerCase()} (${MILIEUX_DETRITIQUES_SCI[c.k][1]})`).join(' ; ') + '.' }),
          docSci(`Taille des grains mesurée au microscope dans la couche de grès (${n} grains)`, { type: 'tableau', entetes: ['Taille (mm)', ...classes.map(c => `${vSci(c)} à ${vSci(c + 0.1)}`)], lignes: [['Nombre de grains', ...eff.map(String)]] }),
          qSci('Construisez l’histogramme de la taille des grains.', { points: 4, lignes: 0,
            bloc: { type: 'graphe', x: { min: 0.1, max: 0.8, pas: 0.1, etiq: 0.1, titre: 'Taille (mm)' }, y: { min: 0, max: Math.max(30, Math.max(...eff) + 2), pas: 2, etiq: 10, titre: 'Nombre de grains' },
              series: [{ points: classes.map((c, i) => [c, eff[i]]), barres: 1 }], vide: true },
            reponse: `Barème : titre, axes et unités (1 pt), barres exactes (2 pts), soin (1 pt). Classe la plus fréquente : ${vSci(mode)} à ${vSci(mode + 0.1)} mm.` }),
          qSci('Calculez la taille moyenne des grains (prenez le milieu de chaque classe). Confirme-t-elle le nom de la roche ?', { points: 3, lignes: 3, aide: 'Moyenne = somme (milieu de classe × nombre de grains) / nombre total de grains.',
            reponse: `Moyenne : environ ${vSci(moy, 2)} mm : c’est entre 0,063 et 2 mm, donc des sables. C’est bien un grès.` }),
          qSci('En appliquant le principe d’actualisme, reconstituez l’évolution du milieu de dépôt du bas vers le haut de la carotte. Le niveau de la mer est-il monté ou descendu ?', { points: 5, lignes: 5,
            aide: 'Les couches du bas se sont déposées en premier. Plus l’eau est profonde et calme, plus les grains déposés sont fins.',
            reponse: `Du bas vers le haut : ${ordre.map(k => `${MILIEUX_DETRITIQUES_SCI[k][0].toLowerCase()} (${MILIEUX_DETRITIQUES_SCI[k][2]})`).join(', puis ')}. ${monte ? 'Les grains deviennent de plus en plus fins : l’eau est devenue de plus en plus profonde et calme. Le niveau de la mer est monté (transgression).' : 'Les grains deviennent de plus en plus gros : l’eau est devenue de moins en moins profonde et plus agitée. Le niveau de la mer est descendu (régression).'}` }),
          qSci('Expliquez comment le sable déposé s’est transformé en grès.', { points: 5, lignes: 4,
            reponse: 'Recouvert par d’autres dépôts, le sable s’est enfoui : il s’est tassé et a perdu une grande partie de son eau (compaction). Puis des minéraux dissous dans l’eau qui circulait ont précipité entre les grains et les ont soudés (cimentation). Le sédiment meuble est devenu une roche cohérente.' }),
        ],
      };
    },
  },

  evalFalaise: {
    fabriquer(rnd) {
      const annees = [1950, 1970, 1990, 2010, 2025], v = aleaSci(rnd, 0.25, 0.45);
      const recul = annees.map((a, i) => (i ? arrondiSci((a - 1950) * v * aleaSci(rnd, 0.85, 1.15), 0) : 0));
      for (let i = 1; i < recul.length; i++) if (recul[i] <= recul[i - 1]) recul[i] = recul[i - 1] + 2;
      const vit = recul[4] / 75, distance = Math.round(aleaSci(rnd, 25, 45)), ans = distance / vit, annee = Math.round(2025 + ans);
      const calc = arrondiSci(aleaSci(rnd, 0.1, 0.25), 2), craie = arrondiSci(vit, 2);
      return {
        contexte: 'Sur une côte de Normandie, une falaise de craie (une roche calcaire tendre et fissurée) recule. Des maisons sont construites en haut de la falaise.',
        grille: [['C1.5', 'Calculer une vitesse et une durée à partir de données (langage mathématique).'], ['C1.4', 'Décrire et interpréter les données avec des valeurs exactes.'], ['C5.1', 'Identifier un risque lié à l’érosion et discuter des aménagements.']],
        elements: [
          docSci('Recul du haut de la falaise mesuré sur des photographies aériennes, par rapport à 1950', { type: 'tableau', entetes: ['Année', ...annees.map(String)], lignes: [['Recul cumulé (m)', ...recul.map(String)]] }),
          qSci('Calculez la vitesse moyenne de recul de la falaise entre 1950 et 2025 (en mètres par an).', { points: 3, lignes: 2,
            reponse: `${recul[4]} / 75 = ${vSci(vit, 2)} m par an.` }),
          qSci(`Une maison est située à ${distance} m du bord de la falaise en 2025. Si le recul continue à la même vitesse, en quelle année le bord de la falaise atteindra-t-il la maison ?`, { points: 4, lignes: 3,
            reponse: `Durée : ${distance} / ${vSci(vit, 2)} = ${entSci(ans)} ans environ, soit vers ${annee}. (En réalité, le recul se fait par éboulements soudains : la maison sera menacée bien avant.)` }),
          docSci('Comment la falaise recule-t-elle ?', { type: 'texte', texte: ['L’eau de pluie s’infiltre dans les fissures de la craie et la dissout en partie ; le gel élargit les fissures. Au pied de la falaise, les vagues chargées de galets creusent une encoche. Le haut de la falaise, en surplomb, finit par s’effondrer.',
            `Sur une côte voisine formée d’un calcaire dur peu fissuré, le recul n’est que de ${vSci(calc, 2)} m par an.`] }),
          qSci('Identifiez les agents de l’altération et de l’érosion qui font reculer la falaise.', { points: 4, lignes: 3,
            reponse: 'Altération : dissolution de la craie par l’eau de pluie (altération chimique), éclatement par le gel (altération physique). Érosion : les vagues et les galets sapent le pied ; les blocs éboulés sont ensuite déblayés et transportés par la mer.' }),
          qSci('Comparez le recul des deux côtes et expliquez la différence.', { points: 3, lignes: 3,
            reponse: `La falaise de craie recule de ${vSci(craie, 2)} m par an, celle de calcaire dur de ${vSci(calc, 2)} m par an, environ ${entSci(craie / calc)} fois moins. La craie, tendre et fissurée, s’altère et s’érode beaucoup plus vite : la résistance à l’érosion dépend de la nature de la roche.` }),
          qSci('La commune hésite entre construire une digue au pied de la falaise et interdire les nouvelles constructions près du bord. Discutez ces deux solutions.', { points: 6, lignes: 6,
            reponse: 'La digue protège le pied de la falaise des vagues et ralentit le recul localement, mais elle coûte cher, doit être entretenue, ne supprime ni la dissolution ni le gel, et prive les plages voisines des galets issus de la falaise (l’érosion peut augmenter ailleurs). Interdire de construire près du bord réduit la vulnérabilité des personnes sans lutter contre un phénomène naturel inévitable ; il faut parfois déplacer les maisons les plus menacées. Les deux peuvent se combiner dans un plan de prévention des risques.' }),
        ],
      };
    },
  },

  evalSols: {
    fabriquer(rnd) {
      const pratiques = [['Labour profond chaque année', aleaSci(rnd, 40, 80), aleaSci(rnd, 1.4, 1.8)], ['Semis direct sans labour, couvert végétal l’hiver', aleaSci(rnd, 150, 230), aleaSci(rnd, 2.2, 2.8)], ['Prairie permanente', aleaSci(rnd, 250, 350), aleaSci(rnd, 3.5, 4.5)]]
        .map(([n, v, mo]) => [n, Math.round(v), arrondiSci(mo, 1)]);
      const inf = pratiques.map(([, v]) => Math.round(8 + v * aleaSci(rnd, 0.17, 0.2)));
      const r1 = arrondiSci(aleaSci(rnd, 7.2, 7.8), 1), r2 = arrondiSci(r1 * aleaSci(rnd, 0.95, 1.01), 1);
      return {
        contexte: 'Les vers de terre (lombrics) mangent la matière organique morte et creusent des galeries. On étudie l’effet des pratiques agricoles sur ces êtres vivants du sol et sur la fertilité.',
        grille: [['C1.4', 'Calculer des rapports exacts et décrire des données en citant des valeurs.'], ['C1.6', 'Relier pratiques, êtres vivants du sol, matière organique et fertilité (plusieurs causes).'], ['C5.3', 'Argumenter le choix d’une pratique durable qui préserve la ressource sol.']],
        elements: [
          docSci('Vers de terre, matière organique et infiltration de l’eau selon la pratique (même type de sol, après 10 ans)', { type: 'tableau', entetes: ['Pratique', 'Vers de terre (par m²)', 'Matière organique du sol (%)', 'Infiltration de l’eau (mm/h)'],
            lignes: pratiques.map(([n, v, mo], i) => [n, String(v), vSci(mo), String(inf[i])]), largeurs: [2, 1, 1.1, 1.1] }),
          qSci('Combien de fois y a-t-il plus de vers de terre en semis direct et en prairie qu’en sol labouré ?', { points: 3, lignes: 2,
            reponse: `Semis direct : ${pratiques[1][1]} / ${pratiques[0][1]} = ${vSci(pratiques[1][1] / pratiques[0][1])} fois plus ; prairie : ${pratiques[2][1]} / ${pratiques[0][1]} = ${vSci(pratiques[2][1] / pratiques[0][1])} fois plus.` }),
          qSci('Décrivez la relation entre le nombre de vers de terre, la matière organique et l’infiltration de l’eau.', { points: 4, lignes: 3,
            reponse: `Plus il y a de vers de terre, plus le sol est riche en matière organique (${vSci(pratiques[0][2])} % à ${vSci(pratiques[2][2])} %) et plus l’eau s’infiltre (${inf[0]} à ${inf[2]} mm/h).` }),
          qSci('Expliquez le rôle des vers de terre et des autres êtres vivants du sol dans la fertilité.', { points: 5, lignes: 5,
            reponse: 'Les vers de terre enfouissent et fragmentent la matière organique morte, que les microorganismes décomposent en éléments minéraux absorbés par les plantes : ils recyclent la biomasse et entretiennent la fertilité. Leurs galeries aèrent le sol et facilitent l’infiltration de l’eau, ce qui limite le ruissellement et l’érosion.' }),
          qSci('Proposez une hypothèse expliquant pourquoi le labour réduit le nombre de vers de terre.', { points: 2, lignes: 2,
            reponse: 'Le labour retourne la terre, détruit les galeries, blesse les vers et les expose aux prédateurs ; il enfouit et réduit la matière organique en surface dont ils se nourrissent.' }),
          docSci('Rendement du blé', { type: 'liste', items: [`Labour : ${vSci(r1)} t/ha en moyenne.`, `Semis direct avec couvert végétal : ${vSci(r2)} t/ha en moyenne, avec moins de carburant et de temps de travail.`] }),
          qSci('Un agriculteur hésite à abandonner le labour. Argumentez en tenant compte de la production et de la préservation du sol.', { points: 6, lignes: 6,
            reponse: `Le rendement est presque le même (${vSci(r2)} contre ${vSci(r1)} t/ha), alors que le semis direct avec couvert végétal multiplie les vers de terre, enrichit le sol en matière organique et améliore l’infiltration, ce qui limite l’érosion et entretient la fertilité à long terme ; il économise aussi du carburant. Limite : il peut demander plus de désherbage. C’est une pratique plus durable.` }),
        ],
      };
    },
  },

  evalHormones: {
    fabriquer(rnd) {
      const jours = [2, 6, 10, 12, 14, 16, 20, 24, 28], pic = unRes(rnd, [12, 14]);
      const lh = jours.map(j => Math.round(j === pic ? aleaSci(rnd, 50, 70) : Math.abs(j - pic) === 2 ? aleaSci(rnd, 12, 20) : aleaSci(rnd, 4, 9)));
      const pro = jours.map(j => arrondiSci(j <= pic ? aleaSci(rnd, 0.3, 0.8) : j <= 24 ? aleaSci(rnd, 7, 14) : aleaSci(rnd, 1.5, 3), 1));
      const pil = jours.map(() => Math.round(aleaSci(rnd, 3, 7)));
      return {
        contexte: 'Le fonctionnement de l’appareil reproducteur féminin est commandé par l’hypothalamus et l’hypophyse. On cherche comment, et comment une pilule peut empêcher l’ovulation.',
        grille: [['C1.4', 'Lire les données, repérer le pic de LH, interpréter les expériences.'], ['C4.2', 'Tracer un graphique à deux courbes correct (axes, unités, légende).'], ['C4.1', 'Rédiger une explication structurée de la commande hormonale et de la contraception.']],
        elements: [
          docSci('Une expérience historique', { type: 'texte', texte: 'Chez une guenon (un singe dont le cycle ressemble à celui de la femme), l’ablation de l’hypophyse entraîne l’arrêt des cycles : les follicules ne grandissent plus, il n’y a plus d’ovulation. Si l’on injecte alors régulièrement de la FSH puis de la LH, les cycles reprennent.' }),
          qSci('Que montre cette expérience ?', { points: 3, lignes: 3,
            reponse: 'L’hypophyse commande les ovaires : sans elle, plus de cycle. Ce sont ses hormones, FSH et LH, transportées par le sang, qui agissent sur les ovaires (puisque leur injection suffit à rétablir les cycles).' }),
          docSci('LH et progestérone dans le sang au cours d’un cycle d’une femme', { type: 'tableau', entetes: ['Jour', ...jours.map(String)], lignes: [['LH (UI/L)', ...lh.map(String)], ['Progestérone (ng/mL)', ...pro.map(x => vSci(x))]] }),
          qSci('Tracez les deux courbes sur le même graphique.', { points: 4, lignes: 0,
            bloc: { type: 'graphe', x: { min: 0, max: 28, pas: 2, etiq: 4, titre: 'Jour du cycle' }, y: { min: 0, max: 80, pas: 5, etiq: 10, titre: 'LH (UI/L) ; progestérone (ng/mL)' },
              series: [{ points: jours.map((j, i) => [j, lh[i]]), nom: 'LH' }, { points: jours.map((j, i) => [j, pro[i]]), nom: 'Progestérone' }], vide: true },
            reponse: 'Barème : axes, unités et titre (1 pt), points exacts (2 pts), légende (1 pt).' }),
          qSci('Repérez le jour de l’ovulation et décrivez l’évolution de la progestérone avant et après. Expliquez.', { points: 4, lignes: 4,
            reponse: `Pic de LH au jour ${pic} (${lh[jours.indexOf(pic)]} UI/L) : c’est l’ovulation. La progestérone est très faible avant (moins de 1 ng/mL), puis monte après l’ovulation (jusqu’à ${vSci(Math.max(...pro))} ng/mL) : après l’ovulation, le follicule devient le corps jaune, qui produit la progestérone.` }),
          docSci('LH chez la même femme sous pilule progestative (progestatif de synthèse pris chaque jour)', { type: 'tableau', entetes: ['Jour', ...jours.map(String)], lignes: [['LH (UI/L)', ...pil.map(String)]] }),
          qSci('Comparez avec le cycle sans pilule. Quel effet de la pilule ces données révèlent-elles ?', { points: 3, lignes: 3,
            reponse: `Sous pilule, la LH reste basse tout le cycle (au plus ${Math.max(...pil)} UI/L) : il n’y a plus de pic de LH, donc plus d’ovulation.` }),
          qSci('Rédigez un court texte expliquant comment une molécule de synthèse peut empêcher l’ovulation.', { points: 6, lignes: 6,
            aide: 'Hypothalamus (GnRH) > hypophyse (FSH, LH) > ovaires. La molécule de synthèse ressemble à une hormone des ovaires.',
            reponse: 'L’hypothalamus libère la GnRH, qui stimule l’hypophyse ; celle-ci produit la FSH et la LH, qui commandent les ovaires (croissance du follicule, ovulation lors du pic de LH). Les hormones des ovaires renseignent en retour l’hypothalamus et l’hypophyse. Le progestatif de synthèse, proche de la progestérone, « leurre » ce système : l’hypothalamus et l’hypophyse sont freinés comme en fin de cycle, la LH reste basse, il n’y a pas de pic, donc pas d’ovulation ni de fécondation possible.' }),
        ],
      };
    },
  },

  evalCommunication: {
    fabriquer(rnd) {
      const essais = [['Chant court contre chant court (témoin)', 0], ['Chant long contre chant court', 1], ['Chant très long contre chant long', 2]];
      const res = essais.map(([n, k]) => { const total = 20 + Math.floor(rnd() * 15), p = k === 0 ? aleaSci(rnd, 0.45, 0.55) : k === 1 ? aleaSci(rnd, 0.72, 0.85) : aleaSci(rnd, 0.6, 0.72); const a = Math.round(total * p); return { n, total, a, b: total - a }; });
      const pc = x => Math.round(x.a / x.total * 100);
      return {
        contexte: 'Au printemps, les mâles de rainette verte chantent la nuit près des mares ; les femelles se dirigent vers eux pour s’accoupler. Les chants des mâles n’ont pas tous la même durée.',
        grille: [['C1.4', 'Calculer des pourcentages exacts et interpréter les résultats.'], ['C2.2', 'Concevoir un protocole et justifier un témoin.'], ['C1.3', 'Raisonner : relier communication, choix des femelles et évolution du caractère (sélection sexuelle).']],
        elements: [
          docSci('Expérience de choix : une femelle est placée à égale distance de deux haut-parleurs diffusant deux chants enregistrés', { type: 'tableau', entetes: ['Essai', 'Femelles testées', 'Vers le premier chant', 'Vers le second chant'],
            lignes: res.map(x => [x.n, String(x.total), String(x.a), String(x.b)]), largeurs: [2, 0.9, 1, 1] }),
          qSci('Dans cette communication, identifiez l’émetteur, le récepteur, le message et la modalité du signal.', { points: 3, lignes: 3,
            reponse: 'Émetteur : le mâle ; récepteur : la femelle ; message : le chant (« un mâle de mon espèce, prêt à s’accoupler, est ici ») ; signal sonore. Le comportement de la femelle est modifié : elle se déplace vers le mâle.' }),
          qSci('Calculez, pour chaque essai, le pourcentage de femelles qui choisissent le premier chant.', { points: 4, lignes: 3,
            reponse: res.map(x => `${x.n} : ${x.a} / ${x.total} × 100 = ${pc(x)} %`).join(' ; ') + '.' }),
          qSci('À quoi sert l’essai témoin ? Interprétez l’ensemble des résultats.', { points: 5, lignes: 5,
            reponse: `Le témoin (${pc(res[0])} %, proche de 50 %) montre que les femelles n’ont pas de préférence pour un haut-parleur ou un côté : les différences des autres essais viennent bien du chant. Les femelles choisissent nettement le chant long face au chant court (${pc(res[1])} %) et encore le chant très long face au long (${pc(res[2])} %) : elles préfèrent les chants les plus longs.` }),
          qSci('Proposez une expérience pour savoir si c’est la durée du chant ou son intensité (volume) que les femelles préfèrent.', { points: 4, lignes: 4,
            reponse: 'Diffuser deux chants de même durée mais d’intensités différentes, puis deux chants de même intensité mais de durées différentes, en ne faisant varier qu’un paramètre à la fois ; garder un essai témoin (deux chants identiques) ; tester de nombreuses femelles, en inversant les haut-parleurs.' }),
          qSci('Chanter longtemps coûte beaucoup d’énergie et attire les prédateurs. Expliquez pourquoi les chants longs peuvent pourtant devenir plus fréquents au fil des générations.', { points: 4, lignes: 4,
            reponse: 'Les mâles aux chants longs sont choisis par plus de femelles : ils ont plus de descendants et transmettent plus souvent les allèles qui favorisent ce chant. Même si ce caractère a un coût pour la survie, l’avantage pour la reproduction l’emporte : c’est la sélection sexuelle, exercée ici par les femelles.' }),
        ],
      };
    },
  },
});

/* ---------- Générateurs ajoutés en v1.77 (au moins trois ressources par thématique du programme) ----------
   Chaque générateur reprend l'idée d'une ressource Eduscol ou académique citée dans RESSOURCES_SCIENCES (données inventées). */

Object.assign(GENERATEURS_SCIENCES, {
  foraminiferes: {
    fabriquer(rnd) {
      const cretace = ['Globotruncana', 'Rugoglobigerina', 'Heterohelix', 'Pseudotextularia'], survivant = 'Guembelitria', nouveaux = ['Parvularugoglobigerina', 'Eoglobigerina', 'Globigerina'];
      const niveaux = ['– 2 m', '– 0,5 m', '+ 0,5 m', '+ 3 m'];
      const n = () => 8 + Math.floor(rnd() * 25);
      // Comptages sur 100 foraminifères tirés au hasard dans chaque échantillon.
      const brut = [
        [...cretace.map(n), 2 + Math.floor(rnd() * 5), 0, 0, 0],
        [...cretace.map(n), 2 + Math.floor(rnd() * 5), 0, 0, 0],
        [0, 0, 0, 0, 60 + Math.floor(rnd() * 20), 10 + Math.floor(rnd() * 15), 0, 0],
        [0, 0, 0, 0, 10 + Math.floor(rnd() * 15), 15 + Math.floor(rnd() * 20), 15 + Math.floor(rnd() * 20), 10 + Math.floor(rnd() * 20)],
      ];
      const comptes = brut.map(l => { const s = l.reduce((a, b) => a + b, 0); const r = l.map(v => Math.round(v / s * 100)); r[r.indexOf(Math.max(...r))] += 100 - r.reduce((a, b) => a + b, 0); return r; });
      const genres = [...cretace, survivant, ...nouveaux];
      const tailles = [aleaSci(rnd, 0.35, 0.55), aleaSci(rnd, 0.35, 0.55), aleaSci(rnd, 0.08, 0.14), aleaSci(rnd, 0.15, 0.25)].map(x => arrondiSci(x, 2));
      const nbGenres = comptes.map(l => l.filter(Boolean).length);
      const disparus = cretace.length, avant = nbGenres[1];
      return {
        contexte: 'Les foraminifères sont des êtres unicellulaires marins à coquille calcaire ; leurs coquilles s’accumulent au fond des mers et deviennent des microfossiles. Dans une carrière, on a prélevé des marnes de part et d’autre de la limite entre le Crétacé (Maastrichtien) et le Paléocène (Danien), datée de – 66 millions d’années.',
        elements: [
          docSci('Comptage de 100 foraminifères dans chaque échantillon (position par rapport à la limite Crétacé-Paléocène)', { type: 'tableau', entetes: ['Genre', ...niveaux.map((x, i) => `${x}${i < 2 ? ' (Maastrichtien)' : ' (Danien)'}`)],
            lignes: genres.map((g, j) => [g, ...comptes.map(l => String(l[j]))]), largeurs: [1.6, 1, 1, 1, 1] }),
          docSci('Taille moyenne des coquilles (mm)', { type: 'tableau', entetes: ['Échantillon', ...niveaux], lignes: [['Taille moyenne (mm)', ...tailles.map(t => vSci(t, 2))]] }),
          qSci('Combien de genres différents trouve-t-on dans chaque échantillon ?', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Échantillon', ...niveaux], lignes: [['Nombre de genres', ...nbGenres.map(repSci)]] } }),
          qSci('Calculez le pourcentage des genres présents juste sous la limite (– 0,5 m) qui ne se retrouvent plus au-dessus.', { lignes: 2, aide: 'Pourcentage = genres disparus / genres présents avant × 100.',
            reponse: `${disparus} genres sur ${avant} disparaissent (${cretace.join(', ')}) : ${disparus} / ${avant} × 100 = ${Math.round(disparus / avant * 100)} %. Seul ${survivant} traverse la limite.` }),
          qSci('Comparez la taille des coquilles de part et d’autre de la limite.', { lignes: 2,
            reponse: `Les coquilles passent d’environ ${vSci(tailles[1], 2)} mm sous la limite à ${vSci(tailles[2], 2)} mm juste au-dessus : les grands foraminifères ornés ont disparu, il ne reste que de très petites formes.` }),
          qSci('Que montre l’échantillon situé à + 3 m ?', { lignes: 3,
            reponse: `On y trouve ${nbGenres[3]} genres, dont ${nouveaux.length} absents du Crétacé (${nouveaux.join(', ')}) : après l’extinction, de nouveaux genres apparaissent et se diversifient dans les milieux libérés.` }),
          qSci('Listez des arguments montrant qu’une crise biologique s’est produite à la limite Crétacé-Paléocène.', { lignes: 5, aide: 'Une crise biologique : disparition rapide et mondiale d’une grande part des espèces, suivie d’une diversification.',
            reponse: `Disparition brutale de ${Math.round(disparus / avant * 100)} % des genres de foraminifères à la limite ; forte diminution de la taille des coquilles ; un seul genre survivant domine juste après ; puis apparition et diversification de nouveaux genres. Ces observations, retrouvées dans le monde entier et chez d’autres groupes (ammonites, dinosaures), montrent une extinction massive suivie d’une diversification : une crise biologique.` }),
        ],
      };
    },
  },

  evalCriseKpg: {
    fabriquer(rnd) {
      const ma = [100, 90, 80, 70, 66, 60, 50, 40];
      const dino = ma.map(m => (m > 66 ? Math.round(aleaSci(rnd, 22, 32)) : m === 66 ? Math.round(aleaSci(rnd, 18, 24)) : 0));
      const mamm = ma.map(m => Math.round(m >= 66 ? aleaSci(rnd, 12, 20) : 20 + (66 - m) * aleaSci(rnd, 2.6, 3.4)));
      const ir = [arrondiSci(aleaSci(rnd, 0.1, 0.3), 1), arrondiSci(aleaSci(rnd, 0.1, 0.3), 1), arrondiSci(aleaSci(rnd, 4, 9), 1), arrondiSci(aleaSci(rnd, 0.2, 0.5), 1)];
      return {
        contexte: 'Il y a 66 millions d’années, à la limite entre le Crétacé et le Paléocène, de nombreux groupes d’êtres vivants ont disparu. On étudie ce qui se passe pour deux groupes de vertébrés terrestres, et un indice des causes possibles.',
        grille: [['C4.2', 'Tracer un graphique à deux courbes correct (axes, unités, légende).'], ['C1.4', 'Décrire les données avec des valeurs et interpréter l’anomalie en iridium.'], ['C1.3', 'Raisonner : relier extinction, milieux libérés et diversification.']],
        elements: [
          docSci('Nombre de familles connues par les fossiles', { type: 'tableau', entetes: ['Millions d’années', ...ma.map(m => `– ${m}`)], lignes: [['Dinosaures non aviens', ...dino.map(String)], ['Mammifères', ...mamm.map(String)]] }),
          qSci('Tracez, sur le même graphique, l’évolution du nombre de familles des deux groupes.', { points: 5, lignes: 0,
            bloc: { type: 'graphe', x: { min: -100, max: -40, pas: 5, etiq: 10, titre: 'Temps (Ma)' }, y: { min: 0, max: Math.ceil((Math.max(...mamm) + 10) / 20) * 20, pas: 5, etiq: 20, titre: 'Familles' },
              series: [{ points: ma.map((m, i) => [-m, dino[i]]), nom: 'Dinosaures' }, { points: ma.map((m, i) => [-m, mamm[i]]), nom: 'Mammifères' }], marques: [{ x: -66, texte: 'limite' }], vide: true },
            reponse: 'Barème : axes, unités et titre (1 pt), points exacts (2 pts), légende (1 pt), soin (1 pt).' }),
          qSci('Décrivez l’évolution des deux groupes avant et après – 66 millions d’années.', { points: 4, lignes: 4,
            reponse: `Les dinosaures non aviens comptent ${dino[0]} familles à – 100 Ma, ${dino[4]} à – 66 Ma, puis plus aucune : ils disparaissent. Les mammifères restent peu diversifiés (${mamm[0]} à ${mamm[4]} familles) avant – 66 Ma, puis se diversifient rapidement (${mamm[7]} familles à – 40 Ma).` }),
          docSci('Teneur en iridium des roches de part et d’autre de la limite (en ppb, parties par milliard)', { type: 'tableau', entetes: ['Position', 'Bien en dessous', 'Juste en dessous', 'Fine couche d’argile de la limite', 'Au-dessus'], lignes: [['Iridium (ppb)', ...ir.map(x => vSci(x))]],
            note: 'L’iridium est un métal très rare dans les roches de la surface terrestre, mais abondant dans certaines météorites et dans des roches venues des profondeurs de la Terre.' }),
          qSci('Comparez la teneur en iridium de la couche limite aux autres. Quelles causes possibles de la crise cet indice évoque-t-il ?', { points: 6, lignes: 4,
            reponse: `La couche limite contient ${vSci(ir[2])} ppb d’iridium, soit environ ${entSci(ir[2] / ir[1])} fois plus que juste en dessous (${vSci(ir[1])} ppb). Cette anomalie évoque la chute d’une grosse météorite ; un volcanisme très intense est l’autre cause probable. Ces événements ont pu bouleverser le climat et les écosystèmes en peu de temps.` }),
          qSci('Expliquez pourquoi les mammifères se sont diversifiés après la crise.', { points: 5, lignes: 5,
            reponse: 'La disparition des dinosaures non aviens a libéré de nombreux milieux et ressources. Les mammifères survivants ont pu les occuper ; leurs populations, isolées dans des milieux différents, ont évolué (mutations, sélection naturelle, dérive), donnant naissance à de nombreuses espèces nouvelles : c’est la diversification qui suit une crise biologique.' }),
        ],
      };
    },
  },

  comportementMammiferes: {
    fabriquer(rnd) {
      const especes = [['Rate', `${4 + Math.floor(rnd() * 2)} jours`, 'quelques heures autour de l’ovulation', 'quelques heures autour de l’ovulation, quand les œstrogènes sont au plus haut'],
        ['Jument', `${20 + Math.floor(rnd() * 3)} jours`, 'quelques jours avant l’ovulation', `environ ${5 + Math.floor(rnd() * 3)} jours autour de l’ovulation`],
        ['Femelle macaque', `${27 + Math.floor(rnd() * 3)} jours`, 'quelques jours autour de l’ovulation', 'surtout autour de l’ovulation'],
        ['Femme', '28 jours en moyenne', 'quelques jours autour de l’ovulation', 'tout au long du cycle']];
      const ordre = melangeSci(rnd, [0, 1, 2]).concat(3);
      const parPhase = [Math.round(aleaSci(rnd, 22, 27)), Math.round(aleaSci(rnd, 23, 28)), Math.round(aleaSci(rnd, 22, 27))];
      const reste = 100 - parPhase.reduce((a, b) => a + b, 0);
      return {
        contexte: 'Chez les mammifères, les ovaires produisent des hormones (œstrogènes, progestérone) dont la concentration varie au cours du cycle. On se demande si l’activité sexuelle dépend de ces variations dans toutes les espèces.',
        elements: [
          docSci('Cycle, période de fécondité et période d’activité sexuelle chez quatre mammifères', { type: 'tableau', entetes: ['Espèce', 'Durée du cycle', 'Période de fécondité', 'Période d’activité sexuelle'],
            lignes: ordre.map(i => especes[i]), largeurs: [1, 0.9, 1.5, 1.8] }),
          docSci('Répartition de l’activité sexuelle déclarée par des femmes au cours du cycle (enquête, en % des rapports)', { type: 'tableau', entetes: ['Phase du cycle', 'Jours 1 à 7', 'Jours 8 à 14', 'Jours 15 à 21', 'Jours 22 à 28'],
            lignes: [['Part de l’activité sexuelle', ...[...parPhase, reste].map(x => `${x} %`)]], note: 'Données simplifiées pour l’exercice ; l’ovulation a lieu vers le 14e jour.' }),
          qSci('Chez la rate, la jument et la femelle macaque, à quel moment du cycle l’activité sexuelle a-t-elle lieu ? Quel lien voyez-vous avec la fécondité ?', { lignes: 3,
            reponse: 'Chez ces trois espèces, l’activité sexuelle est limitée à une courte période autour de l’ovulation, qui correspond à la période de fécondité. Elle coïncide avec un pic d’hormones ovariennes : l’activité sexuelle est liée à la reproduction et commandée par les hormones.' }),
          qSci('Décrivez la répartition de l’activité sexuelle chez la femme.', { lignes: 3,
            reponse: `L’activité sexuelle se répartit à peu près également entre les quatre semaines du cycle (de ${Math.min(...parPhase, reste)} à ${Math.max(...parPhase, reste)} %), alors que la fécondité se limite à quelques jours autour de l’ovulation.` }),
          qSci('Comparez l’espèce humaine aux trois autres mammifères.', { lignes: 3,
            reponse: 'Chez la femme, l’activité sexuelle n’est pas limitée à la période de fécondité et semble indépendante des variations cycliques des hormones, contrairement à la rate, à la jument et à la femelle macaque.' }),
          qSci('Formulez une hypothèse sur ce qui, en plus des hormones, intervient dans l’activité sexuelle humaine. Comment pourriez-vous la tester ?', { lignes: 4,
            reponse: 'Hypothèse : dans l’espèce humaine, l’activité sexuelle est liée au plaisir, donc au cerveau, et pas seulement aux hormones. On peut la tester en étudiant l’activité du cerveau (IRM fonctionnelle) ou des expériences comme celles d’Olds et Milner sur le circuit de la récompense. D’autres composantes, psycho-affectives et sociales, interviennent aussi.' }),
        ],
      };
    },
  },

  evalRecompense: {
    fabriquer(rnd) {
      const zones = [['Zone A (aire septale)', true], ['Zone B (cortex moteur)', false], ['Zone C (hypothalamus latéral)', true], ['Zone D (cortex visuel)', false], ['Zone E (cervelet)', false]];
      const appuis = zones.map(([, r]) => Math.round(r ? aleaSci(rnd, 600, 1900) : aleaSci(rnd, 5, 30)));
      const irm = [['Aire tegmentale ventrale', aleaSci(rnd, 0, 0.4), aleaSci(rnd, 2.2, 3.8)], ['Noyau accumbens', aleaSci(rnd, 0, 0.4), aleaSci(rnd, 2.5, 4.2)], ['Cortex préfrontal', aleaSci(rnd, 0.2, 0.6), aleaSci(rnd, 1.8, 3.2)], ['Cortex visuel', aleaSci(rnd, 2.5, 3.5), aleaSci(rnd, 2.6, 3.6)]].map(([z, a, b]) => [z, arrondiSci(a, 1), arrondiSci(b, 1)]);
      const ymax = Math.ceil((Math.max(...appuis) + 100) / 500) * 500;
      return {
        contexte: 'Dans les années 1950, Olds et Milner implantent de fines électrodes dans le cerveau de rats. En appuyant sur un levier, un rat peut se donner lui-même une petite stimulation électrique de la zone où se trouve l’électrode.',
        grille: [['C1.4', 'Décrire les résultats avec des valeurs et les interpréter (je vois, je sais, je conclus).'], ['C4.2', 'Construire un diagramme en barres correct (titre, axes, unités).'], ['C4.1', 'Rédiger une explication structurée de la composante biologique du plaisir.']],
        elements: [
          docSci('Nombre moyen d’appuis sur le levier par heure selon la zone stimulée', { type: 'tableau', entetes: ['Zone stimulée', 'Appuis par heure'], lignes: zones.map(([z], i) => [z, String(appuis[i])]),
            note: 'Pour certaines zones, les rats appuient sans s’arrêter, au point d’en oublier de manger ; pour les autres, ils appuient quelques fois puis arrêtent.' }),
          qSci('Construisez un diagramme en barres du nombre d’appuis par heure pour chaque zone (zones numérotées de 1 à 5, de A à E).', { points: 4, lignes: 0,
            bloc: { type: 'graphe', x: { min: 1, max: 6, pas: 1, etiq: 1, titre: 'Zone (1 = A … 5 = E)' }, y: { min: 0, max: ymax, pas: 100, etiq: 500, titre: 'Appuis par heure' }, series: [{ points: appuis.map((a, i) => [i + 1, a]), barres: 1 }], vide: true },
            reponse: 'Barème : titre, axes et unités (1 pt), barres exactes (2 pts), soin (1 pt).' }),
          qSci('Interprétez ces résultats : je vois, je sais, je conclus.', { points: 5, lignes: 5,
            reponse: `Je vois que les rats s’autostimulent énormément quand l’électrode est dans les zones A et C (${appuis[0]} et ${appuis[2]} appuis par heure), très peu ailleurs (moins de ${Math.max(appuis[1], appuis[3], appuis[4]) + 1}). Je sais qu’un comportement agréable tend à être répété. J’en conclus que la stimulation de certaines zones du cerveau procure une sensation de plaisir : elles appartiennent à un circuit de la récompense.` }),
          docSci('Activité de zones du cerveau humain mesurée par IRM fonctionnelle (augmentation de l’activité, en %)', { type: 'tableau', entetes: ['Zone', 'Image neutre', 'Image jugée agréable'], lignes: irm.map(([z, a, b]) => [z, vSci(a), vSci(b)]) }),
          qSci('Quelles zones s’activent spécifiquement lors de la vue d’une image agréable ? Justifiez.', { points: 4, lignes: 3,
            reponse: `L’aire tegmentale ventrale (${vSci(irm[0][2])} % contre ${vSci(irm[0][1])} %), le noyau accumbens (${vSci(irm[1][2])} % contre ${vSci(irm[1][1])} %) et le cortex préfrontal (${vSci(irm[2][2])} % contre ${vSci(irm[2][1])} %). Le cortex visuel s’active autant pour les deux images : il traite la vision, pas le plaisir.` }),
          qSci('Rédigez un court texte expliquant que l’activité sexuelle humaine possède une composante biologique liée au cerveau.', { points: 5, lignes: 6,
            reponse: 'Chez le rat, la stimulation de certaines zones du cerveau est recherchée sans cesse : elle procure du plaisir. Chez l’être humain, l’imagerie montre que des zones comme l’aire tegmentale ventrale et le noyau accumbens s’activent lors d’une expérience agréable. Ces zones forment le circuit de la récompense, activé aussi lors de l’activité sexuelle : le plaisir ressenti pousse à renouveler le comportement. L’activité sexuelle humaine a donc une composante biologique liée au cerveau, à côté de ses composantes psycho-affectives et sociales.' }),
          qSci('Peut-on appliquer directement à l’être humain les résultats obtenus chez le rat ? Justifiez.', { points: 2, lignes: 2,
            reponse: 'Pas directement : ce sont des espèces différentes. Les résultats chez le rat orientent l’hypothèse ; l’imagerie chez l’être humain permet de la vérifier.' }),
        ],
      };
    },
  },

  microbioteFibres: {
    fabriquer(rnd) {
      const ages = [['Naissance', 0], ['1 mois', 1], ['6 mois', 6], ['1 an', 12], ['2 ans', 24], ['3 ans', 36]];
      const adulte = Math.round(aleaSci(rnd, 260, 320));
      const div = ages.map(([, m]) => Math.round(m === 0 ? aleaSci(rnd, 5, 15) : adulte * (1 - Math.exp(-m / aleaSci(rnd, 9, 13))) + aleaSci(rnd, -8, 8)));
      for (let i = 1; i < div.length; i++) if (div[i] <= div[i - 1]) div[i] = div[i - 1] + 5;
      const espP = Math.round(aleaSci(rnd, 180, 220)), espR = Math.round(espP * aleaSci(rnd, 1.12, 1.25));
      const agP = arrondiSci(aleaSci(rnd, 45, 60), 0), agR = arrondiSci(agP * aleaSci(rnd, 1.35, 1.7), 0);
      return {
        contexte: 'Le microbiote intestinal est l’ensemble des microorganismes qui vivent dans notre intestin. Il participe à la digestion, notamment en fermentant les fibres alimentaires que nous ne savons pas digérer, et au fonctionnement du système immunitaire.',
        elements: [
          partieSci('Partie 1 — Un microbiote qui se construit'),
          docSci('Nombre d’espèces de bactéries détectées dans les selles d’enfants suivis depuis la naissance (moyennes)', { type: 'tableau', entetes: ['Âge', ...ages.map(a => a[0])], lignes: [['Espèces de bactéries', ...div.map(String)]],
            note: `Chez l’adulte, on détecte en moyenne environ ${adulte} espèces avec la même méthode.` }),
          qSci('Tracez l’évolution du nombre d’espèces en fonction de l’âge (en mois).', { lignes: 0,
            bloc: { type: 'graphe', x: { min: 0, max: 36, pas: 2, etiq: 6, titre: 'Âge (mois)' }, y: { min: 0, max: 350, pas: 25, etiq: 50, titre: 'Espèces de bactéries' }, series: [{ points: ages.map(([, m], i) => [m, div[i]]) }], vide: true },
            reponse: 'Voir la courbe : la diversité augmente très vite pendant la première année, puis plus lentement.' }),
          qSci('Décrivez la mise en place du microbiote. D’où peuvent venir les premières bactéries ?', { lignes: 3,
            reponse: `Presque absent à la naissance (${div[0]} espèces), le microbiote se diversifie très vite : ${div[3]} espèces à 1 an, ${div[5]} à 3 ans, proche de l’adulte (${adulte}). Les premières bactéries viennent de la mère (à l’accouchement, par l’allaitement, les contacts) et de l’environnement ; l’alimentation le fait ensuite évoluer.` }),
          partieSci('Partie 2 — Le rôle des fibres'),
          docSci('Des volontaires adultes suivent deux semaines un régime pauvre en fibres, puis deux semaines un régime riche en fibres (légumes, légumineuses, céréales complètes)', { type: 'tableau', entetes: ['', 'Régime pauvre en fibres', 'Régime riche en fibres'],
            lignes: [['Espèces de bactéries détectées', String(espP), String(espR)], ['Acides gras produits par fermentation des fibres (mmol/L dans les selles)', String(agP), String(agR)]], largeurs: [2.2, 1, 1] }),
          qSci('Calculez l’augmentation, en pourcentage, du nombre d’espèces et des acides gras produits avec le régime riche en fibres.', { lignes: 3, aide: 'Augmentation (%) = (valeur finale – valeur de départ) / valeur de départ × 100.',
            reponse: `Espèces : (${espR} – ${espP}) / ${espP} × 100 = ${Math.round((espR - espP) / espP * 100)} %. Acides gras : (${agR} – ${agP}) / ${agP} × 100 = ${Math.round((agR - agP) / agP * 100)} %.` }),
          qSci('Interprétez ces résultats.', { lignes: 4,
            reponse: 'Les fibres ne sont pas digérées par nos enzymes : elles arrivent dans le côlon où des bactéries les fermentent. Un régime riche en fibres nourrit ces bactéries : leur diversité augmente et elles produisent plus d’acides gras, utiles à la paroi de l’intestin et à l’immunité. Les habitudes alimentaires font donc évoluer le microbiote.' }),
          qSci('Un ami mange très peu de légumes et de céréales complètes. Argumentez un conseil en vous appuyant sur les données.', { lignes: 4,
            reponse: `Manger plus de fibres (légumes, fruits, légumineuses, céréales complètes) augmente la diversité du microbiote (+ ${Math.round((espR - espP) / espP * 100)} % d’espèces dans l’étude) et la production d’acides gras utiles (+ ${Math.round((agR - agP) / agP * 100)} %). Or la diversité du microbiote est un indicateur de santé : ce choix est favorable à la digestion et à l’immunité.` }),
        ],
      };
    },
  },

  evalMicrobiote: {
    fabriquer(rnd) {
      const groupes = [['T : sans microbiote', aleaSci(rnd, 2, 4)], ['Mi : microbiote d’une personne mince', aleaSci(rnd, 9, 13)], ['Ob : microbiote d’une personne obèse', aleaSci(rnd, 18, 24)], ['Ob élevées avec des souris Mi (co-élevage)', aleaSci(rnd, 10, 14)]].map(([n, v]) => [n, arrondiSci(v, 1)]);
      const g = k => groupes[k][1];
      return {
        contexte: 'L’obésité est une maladie aux causes multiples (génétiques, alimentation…). On se demande si la composition du microbiote intestinal influence la masse grasse.',
        grille: [['C4.2', 'Construire un diagramme en barres correct (titre, axes, unités).'], ['C1.4', 'Interpréter les résultats : je vois, je sais, je conclus, avec des valeurs.'], ['C1.6', 'Comprendre qu’une maladie peut avoir plusieurs causes, dont le microbiote.']],
        elements: [
          docSci('Le protocole', { type: 'texte', texte: ['Des souris axéniques (élevées sans aucun microbiote) reçoivent le microbiote intestinal d’une personne mince (souris Mi) ou d’une personne obèse (souris Ob) ; un groupe témoin n’en reçoit aucun (souris T). Toutes ont la même nourriture, en même quantité.',
            'Dans un dernier groupe, des souris Ob sont élevées dans la même cage que des souris Mi. Les souris mangent une partie des excréments de leurs voisines et échangent ainsi leurs bactéries intestinales.'] }),
          docSci('Augmentation de la masse grasse après 10 jours (en %)', { type: 'tableau', entetes: ['Groupe', 'Augmentation de la masse grasse (%)'], lignes: groupes.map(([n, v]) => [n, vSci(v)]) }),
          qSci('Construisez un diagramme en barres de ces résultats (groupes numérotés de 1 à 4).', { points: 4, lignes: 0,
            bloc: { type: 'graphe', x: { min: 1, max: 5, pas: 1, etiq: 1, titre: 'Groupe (1 = T … 4 = co-élevage)' }, y: { min: 0, max: 30, pas: 1, etiq: 5, titre: 'Masse grasse (+ %)' }, series: [{ points: groupes.map(([, v], i) => [i + 1, v]), barres: 1 }], vide: true },
            reponse: 'Barème : titre, axes et unités (1 pt), barres exactes (2 pts), soin (1 pt).' }),
          qSci('Pourquoi le groupe T et la même nourriture pour tous sont-ils indispensables ?', { points: 3, lignes: 3,
            reponse: 'Le groupe T sert de témoin : il montre ce qui se passe sans microbiote. Donner la même nourriture à tous garantit que seul le microbiote change d’un groupe à l’autre.' }),
          qSci('Comparez les groupes T, Mi et Ob, puis interprétez (je vois, je sais, je conclus).', { points: 6, lignes: 5,
            reponse: `Je vois que la masse grasse augmente de ${vSci(g(0))} % sans microbiote, de ${vSci(g(1))} % avec le microbiote d’une personne mince et de ${vSci(g(2))} % avec celui d’une personne obèse, pour la même nourriture. Je sais que le microbiote participe à la digestion (il fermente des aliments que nous ne digérons pas). J’en conclus que la composition du microbiote influence la masse grasse : le microbiote d’une personne obèse en fait gagner davantage.` }),
          qSci('Que montre le groupe co-élevé ? Proposez une explication.', { points: 4, lignes: 4,
            reponse: `Les souris Ob élevées avec des souris Mi ne gagnent que ${vSci(g(3))} % de masse grasse, presque comme les souris Mi (${vSci(g(1))} %). En mangeant leurs excréments, elles ont reçu des bactéries du microbiote « mince », qui se sont installées en concurrence avec les leurs : la composition de leur microbiote a changé. Il y a compétition entre microbes.` }),
          qSci('Peut-on dire que le microbiote est la seule cause de l’obésité ? Justifiez.', { points: 3, lignes: 3,
            reponse: 'Non : l’obésité a plusieurs causes (gènes, alimentation, activité physique…). Ces expériences montrent seulement que le microbiote est l’un des facteurs, chez la souris ; un effet peut avoir plusieurs causes.' }),
        ],
      };
    },
  },

  pictogrammes: {
    fabriquer(rnd) {
      const produits = melangeSci(rnd, [
        ['Éthanol à 96 %', 'Flamme', 'Inflammable'], ['Eau de Javel (hypochlorite)', 'Corrosion (main et surface rongées)', 'Corrosif pour la peau et les yeux'],
        ['Acide chlorhydrique concentré', 'Corrosion (main et surface rongées)', 'Corrosif ; vapeurs irritantes'], ['Bombe de laque', 'Bouteille de gaz', 'Gaz sous pression, peut exploser à la chaleur'],
        ['Méthanol', 'Tête de mort', 'Toxique, même à faible dose'], ['Eau oxygénée concentrée', 'Flamme sur un cercle', 'Comburant : aide un incendie à se propager'],
        ['Réactif de Hill', 'Arbre et poisson morts', 'Dangereux pour l’environnement aquatique']]).slice(0, 5);
      return {
        contexte: 'Au laboratoire de SVT, on utilise des produits dangereux. Leur étiquette porte des pictogrammes (losanges rouges à fond blanc) qui indiquent le type de danger ; la fiche de données de sécurité donne les précautions à prendre.',
        elements: [
          qSci('Pour chaque produit, indiquez le danger signalé par le pictogramme.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Produit', 'Pictogramme sur l’étiquette', 'Danger'], largeurs: [1.3, 1.4, 1.7], lignes: produits.map(([p, s, d]) => [p, s, repSci(d)]) } }),
          qSci('Pour manipuler de l’acide chlorhydrique, quelles protections choisissez-vous ? Justifiez.', { lignes: 3,
            reponse: 'Blouse en coton fermée, lunettes de protection (projections dans les yeux) et gants adaptés (latex pour les acides) : le produit est corrosif. L’acide concentré se manipule sous la hotte aspirante à cause de ses vapeurs.' }),
          qSci('Le guide de sécurité indique que l’acide chlorhydrique très concentré doit être manipulé sous la hotte, mais qu’à partir d’une certaine dilution ce n’est plus obligatoire. Expliquez pourquoi.', { lignes: 3,
            reponse: 'Les précautions dépendent de la concentration : une solution diluée dégage beaucoup moins de vapeurs et est moins agressive. On adapte les protections au produit réellement utilisé, en lisant son étiquette et sa fiche de sécurité.' }),
          qSci('Rédigez trois règles à ajouter à la charte de sécurité de la classe.', { lignes: 4,
            reponse: 'Lire l’étiquette avant d’utiliser un produit ; porter blouse, lunettes et gants quand l’étiquette l’indique ; ne jamais goûter ni sentir un produit directement ; reboucher et ranger les flacons ; jeter les produits dans le bidon prévu, jamais à l’évier sans accord du professeur.' }),
        ],
      };
    },
  },

  materielBiologique: {
    fabriquer(rnd) {
      const pratiques = melangeSci(rnd, [
        ['Observer au microscope ses propres cellules de la joue, prélevées avec un coton-tige stérile à usage unique', 'Autorisé'],
        ['Prélever une goutte de sang au doigt pour observer ses globules rouges', 'Interdit'],
        ['Observer un frottis sanguin acheté chez un fournisseur', 'Autorisé'],
        ['Faire saliver plusieurs élèves dans le même récipient', 'Interdit'],
        ['Utiliser sa propre salive recueillie dans un récipient stérile', 'Autorisé'],
        ['Disséquer un cœur de porc acheté chez le boucher', 'Autorisé'],
        ['Réutiliser la lame d’un camarade pour observer ses cellules', 'Interdit']]).slice(0, 6);
      return {
        contexte: 'En SVT, on observe parfois des cellules humaines (salive, cellules de la joue) ou des organes d’animaux. Tout prélèvement humain peut contenir des microorganismes : on le manipule comme s’il était contaminé.',
        elements: [
          qSci('Classez chaque pratique : autorisée ou interdite au lycée ?', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Pratique', 'Autorisé ou interdit ?'], largeurs: [3, 1], lignes: pratiques.map(([p, r]) => [p, repSci(r)]) } }),
          qSci('Expliquez la règle commune à toutes les pratiques autorisées avec des cellules humaines.', { lignes: 3,
            reponse: 'Chaque élève ne manipule que ses propres cellules ou sa propre salive, avec du matériel stérile à usage unique : on évite ainsi de transmettre un microorganisme d’une personne à une autre. Le sang humain est interdit ; on utilise des frottis du commerce.' }),
          qSci('Organisez votre poste : que faut-il prévoir avant, pendant et après la manipulation ?', { lignes: 5,
            reponse: 'Avant : se laver les mains au savon, préparer du matériel à usage unique. Pendant : ne manipuler que son propre prélèvement, ne rien porter à la bouche. Après : déposer lames et cotons-tiges dans le récipient contenant une solution désinfectante, nettoyer la paillasse, se laver les mains au savon.' }),
          qSci('Pourquoi utilise-t-on des organes d’animaux achetés pour l’alimentation plutôt que des animaux trouvés morts ?', { lignes: 3,
            reponse: 'Les organes vendus pour l’alimentation ont été contrôlés : le risque de transmettre une maladie est faible. Un animal trouvé mort peut porter des microorganismes ou des parasites dangereux.' }),
        ],
      };
    },
  },

  rendementElevage: {
    fabriquer(rnd) {
      const produits = [['Viande de bœuf (élevage nourri de céréales)', aleaSci(rnd, 8, 12)], ['Viande de porc', aleaSci(rnd, 3.5, 4.5)], ['Viande de poulet', aleaSci(rnd, 2, 2.6)], ['Œufs', aleaSci(rnd, 2.6, 3.2)]].map(([n, v]) => [n, arrondiSci(v, 1)]);
      const rdt = arrondiSci(aleaSci(rnd, 6.5, 8), 1), conso = 50 + Math.floor(rnd() * 6) * 10;
      const surf = kg => conso * kg / (rdt * 1000) * 10000; // m²
      return {
        contexte: 'Dans un agrosystème, l’élevage transforme des végétaux (céréales, soja, fourrages) en produits animaux. On se demande si produire de la viande ou des végétaux a le même coût en surface cultivée.',
        elements: [
          docSci('Masse de céréales nécessaire pour produire 1 kg de produit animal (élevages nourris surtout de céréales)', { type: 'tableau', entetes: ['Produit', 'Céréales consommées par kg produit (kg)'], lignes: produits.map(([n, v]) => [n, vSci(v)]), note: 'Valeurs moyennes simplifiées.' }),
          qSci('Calculez le rendement de chaque élevage : masse de produit obtenue pour 100 kg de céréales consommées.', { lignes: 0, aide: 'Masse obtenue = 100 / céréales consommées par kg.',
            bloc: { type: 'tableau', entetes: ['Produit', 'Masse obtenue pour 100 kg de céréales'], lignes: produits.map(([n, v]) => [n, repSci(`${vSci(100 / v)} kg`)]) } }),
          qSci('Expliquez pourquoi une grande partie de la matière des céréales ne se retrouve pas dans le produit animal.', { lignes: 3,
            reponse: 'L’animal utilise une grande partie de la matière consommée pour respirer (produire l’énergie de son fonctionnement, se déplacer, maintenir sa température) ; une autre partie n’est pas digérée et part dans les excréments. Seule une petite part sert à fabriquer sa propre matière : à chaque niveau trophique, il y a des pertes.' }),
          docSci('Rendement du blé', { type: 'liste', items: [`Un hectare (10 000 m²) de blé produit environ ${vSci(rdt)} tonnes de grains.`, `On considère une personne qui consomme ${conso} kg par an d’un même aliment.`] }),
          qSci(`Calculez la surface de blé nécessaire pour fournir ${conso} kg de céréales par an à cette personne, puis la surface nécessaire pour ${conso} kg de viande de bœuf et ${conso} kg de poulet.`, { lignes: 4, aide: 'Surface (m²) = masse de céréales nécessaire (kg) / rendement (kg par m²). 1 t/ha = 0,1 kg/m².',
            reponse: `Céréales : ${conso} / ${vSci(rdt / 10, 2)} = ${entSci(surf(1))} m². Bœuf : ${conso} × ${vSci(produits[0][1])} = ${entSci(conso * produits[0][1])} kg de céréales, soit ${entSci(surf(produits[0][1]))} m². Poulet : ${entSci(surf(produits[2][1]))} m².` }),
          qSci('Argumentez : en quoi nos choix alimentaires ont-ils un impact sur les surfaces agricoles et l’environnement ?', { lignes: 5,
            reponse: `Produire de la viande demande beaucoup plus de surface que produire directement des végétaux (environ ${entSci(produits[0][1])} fois plus pour le bœuf nourri de céréales). Plus de surface cultivée, c’est plus d’intrants, d’eau, d’énergie et moins de milieux naturels. Réduire la part des produits animaux, ou privilégier des élevages à l’herbe sur des prairies non cultivables, limite cet impact : c’est un enjeu pour nourrir durablement l’humanité.` }),
        ],
      };
    },
  },

  evalAgrosysteme: {
    fabriquer(rnd) {
      const objectif = 70 + Math.floor(rnd() * 5) * 5, parQ = 3; // quintaux par hectare ; kg d'azote par quintal
      const parcelles = [['Parcelle A (précédent : pois)', Math.round(aleaSci(rnd, 40, 65)), Math.round(aleaSci(rnd, 30, 45)), Math.round(aleaSci(rnd, 20, 35))], ['Parcelle B (précédent : maïs)', Math.round(aleaSci(rnd, 20, 40)), Math.round(aleaSci(rnd, 30, 45)), 0]];
      const besoins = objectif * parQ, dose = p => Math.max(0, besoins - p[1] - p[2] - p[3]);
      return {
        contexte: 'En fertilisation raisonnée, l’agriculteur n’apporte que l’azote qui manque à la culture : il compare les besoins du blé à ce que le sol fournit déjà. Tout azote en excès est perdu en partie par lessivage vers les nappes et les rivières.',
        grille: [['C1.5', 'Calculer les besoins et la dose d’engrais (langage mathématique).'], ['C1.4', 'Comparer les parcelles et interpréter le rôle de la culture précédente.'], ['C5.1', 'Identifier l’effet d’un excès d’engrais sur l’environnement et justifier une pratique.']],
        elements: [
          docSci('Les données de l’agriculteur pour un blé', { type: 'liste', items: [`Objectif de rendement : ${objectif} quintaux de grains par hectare (1 quintal = 100 kg).`, `Le blé a besoin d’environ ${parQ} kg d’azote par quintal produit.`] }),
          docSci('Azote fourni par le sol (kg par hectare)', { type: 'tableau', entetes: ['Parcelle', 'Reliquat d’azote minéral mesuré en sortie d’hiver', 'Azote libéré par l’humus pendant la culture', 'Effet de la culture précédente'],
            lignes: parcelles.map(([n, r, h, p]) => [n, String(r), String(h), String(p)]), largeurs: [1.5, 1.2, 1.2, 1] }),
          qSci('Calculez les besoins en azote du blé pour un hectare.', { points: 3, lignes: 2, reponse: `${objectif} × ${parQ} = ${besoins} kg d’azote par hectare.` }),
          qSci('Calculez la dose d’engrais azoté à apporter sur chaque parcelle.', { points: 6, lignes: 3, aide: 'Dose = besoins – (reliquat + humus + effet du précédent).',
            reponse: parcelles.map(p => `${p[0].split(' (')[0]} : ${besoins} – (${p[1]} + ${p[2]} + ${p[3]}) = ${dose(p)} kg/ha`).join(' ; ') + '.' }),
          qSci('Expliquez la différence entre les deux parcelles.', { points: 4, lignes: 3,
            reponse: `Sur la parcelle A, il faut ${dose(parcelles[1]) - dose(parcelles[0])} kg/ha d’engrais en moins : le pois, une légumineuse, a enrichi le sol en azote grâce aux bactéries de ses racines qui fixent l’azote de l’air ; le reliquat y est aussi plus élevé.` }),
          qSci(`Un voisin apporte ${besoins} kg d’azote par hectare sans tenir compte du sol. Quelles conséquences pour l’environnement ?`, { points: 4, lignes: 3,
            reponse: `Il apporte ${besoins - dose(parcelles[1])} à ${besoins - dose(parcelles[0])} kg/ha de trop : le blé ne l’utilise pas, les nitrates en excès sont entraînés par l’eau (lessivage) vers les nappes et les rivières, ce qui pollue l’eau potable et favorise la prolifération d’algues. C’est aussi une dépense inutile.` }),
          qSci('Pourquoi conseille-t-on de fractionner l’apport en plusieurs fois au lieu d’un seul ?', { points: 3, lignes: 2,
            reponse: 'Un apport fractionné suit les besoins de la culture au fil de sa croissance : moins d’azote reste inutilisé dans le sol à un moment donné, donc moins de pertes par lessivage lors des pluies.' }),
        ],
      };
    },
  },

  engraisNPK: {
    fabriquer(rnd) {
      const pots = [['Pot 1', 'Eau + N + P + K (complet)'], ['Pot 2', 'Eau + N + P (sans K)'], ['Pot 3', 'Eau + N + K (sans P)'], ['Pot 4', 'Eau + P + K (sans N)'], ['Pot 5', 'Eau déminéralisée seule (témoin)']];
      const t = aleaSci(rnd, 2.5, 3.5);
      const masses = [aleaSci(rnd, 7, 8.5) * t, aleaSci(rnd, 5.5, 6.5) * t, aleaSci(rnd, 3.5, 4.5) * t, aleaSci(rnd, 1.05, 1.3) * t, t].map(x => arrondiSci(x, 1));
      const ordre = melangeSci(rnd, [0, 1, 2, 3, 4]);
      const pc = i => Math.round(masses[i] / masses[0] * 100);
      return {
        contexte: 'Un agriculteur veut cultiver des radis. Le vendeur lui propose un engrais « NPK », contenant de l’azote (N), du phosphore (P) et du potassium (K). L’engrais est coûteux : chaque élément est-il vraiment utile ?',
        elements: [
          qSci('Concevez une stratégie pour tester l’effet de chaque élément de l’engrais sur la croissance des radis. Vous disposez de 5 pots, de graines, de vermiculite (support minéral sans élément nutritif), d’eau déminéralisée et de solutions contenant N + P + K, N + P, N + K, P + K.', { lignes: 0,
            aide: 'Ce que je fais, comment je le fais (un témoin, un seul paramètre qui varie), ce que j’attends.',
            bloc: cadreSci(130, 'Ma stratégie'),
            reponse: 'Semer le même nombre de graines dans 5 pots identiques de vermiculite, aux mêmes lumière et température. Arroser chaque pot avec le même volume : solution complète, sans K, sans P, sans N, et eau déminéralisée seule (témoin). Après deux à trois semaines, peser les plants de chaque pot. Si un élément est indispensable, le pot qui en est privé pousse peu.' }),
          docSci('Résultats après trois semaines (masse totale des plants de chaque pot)', { type: 'liste', items: ordre.map(i => `${pots[i][0]} (${pots[i][1]}) : ${vSci(masses[i])} g`) }),
          criteresSci('tableau', 'Présenter des résultats sous forme de tableau'),
          qSci('Présentez les résultats sous forme d’un tableau, en ajoutant la masse en pourcentage de celle du pot complet.', { lignes: 0,
            bloc: { type: 'tableau', cache: true, entetes: ['Pot', 'Milieu', 'Masse des plants (g)', 'En % du pot complet'], lignes: pots.map(([p, m], i) => [p, m, repSci(vSci(masses[i])), repSci(`${pc(i)} %`)]) },
            reponse: 'Titre attendu : « Masse des plants de radis après trois semaines selon les éléments minéraux apportés ».' }),
          qSci('Concluez : quel élément manque le plus aux plantes ? Que conseillez-vous à l’agriculteur ?', { lignes: 5,
            reponse: `Sans azote, les radis ne pèsent que ${pc(3)} % du pot complet, presque comme le témoin (${pc(4)} %) : l’azote est l’élément le plus limitant. Sans phosphore (${pc(2)} %) et sans potassium (${pc(1)} %), la croissance est aussi réduite. Les trois éléments sont utiles : l’engrais complet donne la meilleure récolte. Comme la récolte exporte ces éléments du champ, il faut les rendre au sol, en dose adaptée pour limiter coût et pollution.` }),
        ],
      };
    },
  },

  testicules: {
    fabriquer(rnd) {
      const ages = [6, 10, 13, 16, 25];
      const lh = ages.map(a => arrondiSci(a < 11 ? aleaSci(rnd, 0.2, 0.6) : a < 14 ? aleaSci(rnd, 1.5, 3) : aleaSci(rnd, 3.5, 6), 1));
      const testo = ages.map(a => arrondiSci(a < 11 ? aleaSci(rnd, 0.05, 0.2) : a < 14 ? aleaSci(rnd, 1, 2.5) : aleaSci(rnd, 4.5, 7), 1));
      const situations = melangeSci(rnd, [['L’hypophyse ne produit plus de LH', 'Testostérone effondrée ; caractères sexuels moins marqués'], ['L’hypophyse ne produit plus de FSH', 'Production de spermatozoïdes très réduite'], ['L’hypothalamus ne produit plus de GnRH', 'Ni LH ni FSH : ni testostérone ni spermatozoïdes']]);
      return {
        contexte: 'Le testicule a deux fonctions : produire des spermatozoïdes et produire une hormone, la testostérone. On cherche comment ces fonctions sont commandées.',
        elements: [
          docSci('La commande des testicules', { type: 'texte', texte: ['L’hypothalamus, à la base du cerveau, produit une neurohormone, la GnRH, qui stimule l’hypophyse. L’hypophyse libère alors dans le sang deux hormones, la LH et la FSH.',
            'Dans le testicule, les cellules interstitielles (entre les tubes séminifères) produisent la testostérone lorsqu’elles sont stimulées par la LH. Dans les tubes séminifères, la FSH (avec la testostérone) stimule la production des spermatozoïdes.'] }),
          qSci('Complétez le tableau des hormones.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Hormone', 'Produite par', 'Agit sur', 'Effet'], largeurs: [0.8, 1, 1.3, 1.6], lignes: [
              ['GnRH', repSci('Hypothalamus'), repSci('Hypophyse'), repSci('Stimule la libération de LH et de FSH')],
              ['LH', repSci('Hypophyse'), repSci('Cellules interstitielles'), repSci('Production de testostérone')],
              ['FSH', repSci('Hypophyse'), repSci('Tubes séminifères'), repSci('Production de spermatozoïdes')]] } }),
          docSci('Concentrations moyennes dans le sang selon l’âge (garçons puis hommes)', { type: 'tableau', entetes: ['Âge (ans)', ...ages.map(String)], lignes: [['LH (UI/L)', ...lh.map(x => vSci(x))], ['Testostérone (ng/mL)', ...testo.map(x => vSci(x))]] }),
          qSci('Décrivez l’évolution des deux hormones avec l’âge et reliez-les entre elles.', { lignes: 4,
            reponse: `Avant la puberté, LH et testostérone sont très faibles (${vSci(lh[0])} UI/L et ${vSci(testo[0])} ng/mL à 6 ans). Vers 13 ans, elles augmentent ensemble, jusqu’à ${vSci(lh[4])} UI/L et ${vSci(testo[4])} ng/mL chez l’adulte. L’augmentation de la LH à la puberté stimule les cellules interstitielles, qui produisent plus de testostérone.` }),
          qSci('Prévoyez les conséquences de chaque situation.', { lignes: 0,
            bloc: { type: 'tableau', entetes: ['Situation', 'Conséquence prévue'], largeurs: [1.4, 2], lignes: situations.map(([s, c]) => [s, repSci(c)]) } }),
          qSci('Construisez le schéma fonctionnel de la commande des testicules.', { lignes: 0, aide: 'Des cases (organes, cellules) reliées par des flèches portant le nom de l’hormone ; un titre.',
            bloc: cadreSci(170, 'Schéma fonctionnel'),
            reponse: 'Hypothalamus –(GnRH)–> hypophyse ; hypophyse –(LH)–> cellules interstitielles –> testostérone –> caractères sexuels et production des spermatozoïdes ; hypophyse –(FSH)–> tubes séminifères –> spermatozoïdes.' }),
        ],
      };
    },
  },

  contraceptionMasculine: {
    fabriquer(rnd) {
      const sem = [-4, 0, 4, 8, 12, 16, 20, 24, 28, 32, 40, 52], fin = 24;
      const fT = sem.map(s => arrondiSci(s <= 0 ? aleaSci(rnd, 3.5, 5) : s <= fin ? aleaSci(rnd, 0.2, 0.6) * (s <= 4 ? 3 : 1) : Math.min(5, 0.5 + (s - fin) * aleaSci(rnd, 0.17, 0.22)), 1));
      const fTem = sem.map(() => arrondiSci(aleaSci(rnd, 3.5, 5), 1));
      const spz = sem.map(s => arrondiSci(s <= 0 ? aleaSci(rnd, 45, 70) : s <= fin ? Math.max(0.2, 60 * Math.exp(-s / 3.5)) : Math.min(65, (s - fin) * aleaSci(rnd, 2.2, 2.8)), 1));
      const k = sem.indexOf(12);
      return {
        contexte: 'Une contraception hormonale masculine est à l’étude : des hommes volontaires reçoivent chaque mois une injection d’un dérivé de testostérone, de la semaine 0 à la semaine 24. On se demande comment ce traitement peut empêcher une grossesse.',
        elements: [
          docSci('Commande hormonale des testicules (rappel)', { type: 'texte', texte: 'L’hypophyse produit la FSH et la LH. La FSH stimule la production de spermatozoïdes dans les tubes séminifères. La testostérone renseigne en retour l’hypothalamus et l’hypophyse : quand il y en a beaucoup dans le sang, ils sont freinés.' }),
          docSci('Résultats chez un homme traité et un homme témoin (sans injection)', { type: 'tableau', entetes: ['Semaine', ...sem.map(String)],
            lignes: [['FSH, homme traité (UI/L)', ...fT.map(x => vSci(x))], ['FSH, témoin (UI/L)', ...fTem.map(x => vSci(x))], ['Spermatozoïdes, homme traité (millions/mL)', ...spz.map(x => vSci(x))]], largeurs: [2.4, ...sem.map(() => 0.55)],
            note: 'En dessous de 1 million de spermatozoïdes par mL, une fécondation est très improbable.' }),
          qSci('Tracez l’évolution de la FSH chez l’homme traité et chez le témoin.', { lignes: 0,
            bloc: { type: 'graphe', x: { min: -4, max: 52, pas: 2, etiq: 8, titre: 'Semaine' }, y: { min: 0, max: 6, pas: 0.5, etiq: 1, titre: 'FSH (UI/L)' },
              series: [{ points: sem.map((s, i) => [s, fT[i]]), nom: 'Traité' }, { points: sem.map((s, i) => [s, fTem[i]]), nom: 'Témoin' }], marques: [{ x: 0, texte: 'début' }, { x: fin, texte: 'arrêt' }], vide: true },
            reponse: 'Voir les courbes : la FSH s’effondre pendant le traitement chez l’homme traité, puis remonte après l’arrêt ; elle reste stable chez le témoin.' }),
          criteresSci('interpreter', 'Interpréter des résultats et en tirer des conclusions'),
          qSci('Interprétez ces résultats pour expliquer l’effet contraceptif du traitement (je vois, je sais, je conclus).', { lignes: 7,
            reponse: `Je vois que, pendant le traitement, la FSH de l’homme traité chute (de ${vSci(fT[0])} à ${vSci(fT[k])} UI/L à la semaine 12) alors qu’elle reste stable chez le témoin, et que ses spermatozoïdes passent de ${vSci(spz[0])} à ${vSci(spz[k])} millions/mL. Je sais que la FSH stimule la production des spermatozoïdes et qu’un fort taux de testostérone freine l’hypophyse. J’en conclus que le dérivé de testostérone injecté freine l’hypophyse, qui produit moins de FSH : les testicules ne produisent presque plus de spermatozoïdes, d’où l’effet contraceptif.` }),
          qSci('Le traitement est-il réversible ? Justifiez.', { lignes: 2,
            reponse: `Oui : après l’arrêt (semaine ${fin}), la FSH remonte et les spermatozoïdes aussi (${vSci(spz[spz.length - 1])} millions/mL à la semaine 52).` }),
          qSci('Proposez une limite de cette méthode.', { lignes: 3,
            reponse: `L’effet n’est pas immédiat : il faut plusieurs semaines pour passer sous 1 million de spermatozoïdes par mL ; une injection régulière est nécessaire ; elle ne protège pas des infections sexuellement transmissibles (seul le préservatif le fait) ; les effets à long terme sont encore étudiés.` }),
        ],
      };
    },
  },

  elephants: {
    fabriquer(rnd) {
      const f31 = 8, sd31 = 3 + Math.floor(rnd() * 3);
      const annees = [[1900, 125, 15], [1931, 11, Math.round(sd31 / f31 * 100)], [1970, 90 + Math.floor(rnd() * 30), Math.round(aleaSci(rnd, 55, 72))], [2000, 300 + Math.floor(rnd() * 80), Math.round(aleaSci(rnd, 85, 98))]];
      return {
        contexte: 'En Afrique du Sud, le parc national des éléphants d’Addo a été créé en 1931 pour protéger les 11 derniers éléphants de la région (dont 8 femelles), après une chasse intensive pour l’ivoire. Depuis, ils ne sont plus chassés et les ressources ne manquent pas. Pourtant, la plupart des femelles n’ont pas de défenses, alors que les défenses sont utiles (se nourrir, se défendre).',
        elements: [
          docSci('Le caractère « défenses » chez les femelles', { type: 'texte', texte: 'La présence de défenses chez les femelles dépend d’un gène à deux allèles. Seules les femelles qui portent deux exemplaires de l’allèle « sans défenses » n’ont pas de défenses.' }),
          docSci('Évolution de la population', { type: 'tableau', entetes: ['Année', 'Nombre total d’éléphants', 'Femelles sans défenses (%)'], lignes: annees.map(([a, n, p]) => [String(a), String(n), `${p} %`]) }),
          qSci(`Combien de femelles sans défenses y avait-il parmi les ${f31} femelles fondatrices en 1931 ?`, { lignes: 1, reponse: `${annees[1][2]} % de ${f31}, soit ${sd31} femelles.` }),
          qSci('La chasse peut-elle expliquer l’évolution de la proportion de femelles sans défenses après 1931 ? Justifiez.', { lignes: 3,
            reponse: 'Non : depuis 1931, les éléphants du parc ne sont plus chassés et ont toutes les ressources nécessaires. Être sans défenses ne donne aucun avantage dans le parc ; la sélection par la chasse ne s’exerce plus.' }),
          qSci('Quelle particularité de la population de 1931 peut favoriser la dérive génétique ?', { lignes: 3,
            reponse: 'Elle était très petite (11 éléphants, 8 femelles) : dans une petite population, la fréquence des allèles varie fortement au hasard d’une génération à l’autre, selon les individus qui se reproduisent. Les fondateurs portaient déjà une forte proportion de l’allèle « sans défenses ».' }),
          criteresSci('argumente', 'Construire un texte argumenté'),
          qSci('Rédigez un texte argumenté montrant que la dérive génétique peut expliquer la grande proportion de femelles sans défenses à Addo.', { lignes: 9,
            reponse: `La dérive génétique est une variation aléatoire de la fréquence des allèles, d’autant plus forte que la population est petite. Or la population d’Addo est partie de seulement 11 éléphants en 1931, dont ${sd31} femelles sans défenses sur 8 (${annees[1][2]} %). Depuis, aucune chasse ni manque de ressources n’avantage les femelles sans défenses : la sélection naturelle ne l’explique pas. Pourtant, leur proportion a continué d’augmenter (${annees[2][2]} % en 1970, ${annees[3][2]} % en 2000). Au hasard des reproductions dans cette petite population, l’allèle « sans défenses » est devenu de plus en plus fréquent : c’est la dérive génétique.` }),
        ],
      };
    },
  },

  rainettes: {
    fabriquer(rnd) {
      const chryso = [1, 2, 3].map(() => [Math.round(aleaSci(rnd, 40, 50)), arrondiSci(aleaSci(rnd, 0.6, 1.2), 1), Math.round(aleaSci(rnd, 2300, 2700) / 10) * 10]);
      const versi = [1, 2, 3].map(() => [Math.round(aleaSci(rnd, 18, 25)), arrondiSci(aleaSci(rnd, 0.6, 1.2), 1), Math.round(aleaSci(rnd, 2200, 2600) / 10) * 10]);
      const moy = (t, j) => t.reduce((s, x) => s + x[j], 0) / t.length;
      const nC = 20 + Math.floor(rnd() * 10), nV = 20 + Math.floor(rnd() * 10), cC = Math.round(nC * aleaSci(rnd, 0.88, 0.97)), cV = Math.round(nV * aleaSci(rnd, 0.88, 0.97));
      return {
        contexte: 'Hyla chrysoscelis et Hyla versicolor sont deux rainettes d’Amérique du Nord qui se ressemblent beaucoup, vivent aux mêmes endroits et se reproduisent à la même saison. Au printemps, les mâles chantent pour attirer les femelles. Appartiennent-elles à la même espèce ?',
        elements: [
          docSci('Mesures faites sur les sonagrammes des chants de six mâles (à la même température)', { type: 'texte', texte: [
            ...chryso.map((c, i) => `Mâle ${i + 1} de H. chrysoscelis : ${c[0]} impulsions par seconde, chant de ${vSci(c[1])} s, fréquence dominante ${c[2]} Hz.`),
            ...versi.map((c, i) => `Mâle ${i + 1} de H. versicolor : ${c[0]} impulsions par seconde, chant de ${vSci(c[1])} s, fréquence dominante ${c[2]} Hz.`)] }),
          criteresSci('tableau', 'Présenter des résultats sous forme de tableau'),
          qSci('Présentez ces résultats sous forme d’un tableau permettant de comparer les chants des deux rainettes. Ajoutez une ligne de moyennes pour chaque espèce.', { lignes: 0,
            bloc: { type: 'tableau', cache: true, entetes: ['Mâle', 'Impulsions par seconde', 'Durée du chant (s)', 'Fréquence dominante (Hz)'],
              lignes: [...chryso.map((c, i) => [`H. chrysoscelis ${i + 1}`, repSci(c[0]), repSci(vSci(c[1])), repSci(c[2])]), ['Moyenne H. chrysoscelis', repSci(vSci(moy(chryso, 0))), repSci(vSci(moy(chryso, 1))), repSci(entSci(moy(chryso, 2)))],
                ...versi.map((c, i) => [`H. versicolor ${i + 1}`, repSci(c[0]), repSci(vSci(c[1])), repSci(c[2])]), ['Moyenne H. versicolor', repSci(vSci(moy(versi, 0))), repSci(vSci(moy(versi, 1))), repSci(entSci(moy(versi, 2)))]] },
            reponse: 'Titre attendu : « Comparaison des chants des mâles de Hyla chrysoscelis et de Hyla versicolor ».' }),
          qSci('Quelle caractéristique du chant distingue les deux rainettes ?', { lignes: 2,
            reponse: `Le rythme : environ ${entSci(moy(chryso, 0))} impulsions par seconde chez H. chrysoscelis contre ${entSci(moy(versi, 0))} chez H. versicolor, soit environ deux fois plus. La durée et la fréquence sont proches.` }),
          docSci('Expérience de choix', { type: 'texte', texte: `Une femelle est placée entre deux haut-parleurs : l’un diffuse le chant d’un mâle de H. chrysoscelis, l’autre celui d’un mâle de H. versicolor. Sur ${nC} femelles de H. chrysoscelis, ${cC} vont vers le chant de leur espèce ; sur ${nV} femelles de H. versicolor, ${cV} vont vers le chant de leur espèce.` }),
          qSci('Calculez les pourcentages et interprétez l’expérience.', { lignes: 4,
            reponse: `${cC} / ${nC} × 100 = ${Math.round(cC / nC * 100)} % et ${cV} / ${nV} × 100 = ${Math.round(cV / nV * 100)} % : presque toutes les femelles choisissent le chant de leur propre espèce. Elles reconnaissent le rythme du chant : le message n’est reçu que par les femelles de la même espèce.` }),
          qSci('Expliquez pourquoi ces deux rainettes, qui vivent aux mêmes endroits, ne se reproduisent pas entre elles et forment deux espèces.', { lignes: 5,
            reponse: 'Les femelles ne répondent qu’au chant de leur espèce : les mâles de l’autre rainette ne les attirent pas, il n’y a donc pas d’accouplement entre les deux. La différence de communication crée un isolement reproducteur : les deux populations n’échangent plus de gènes et évoluent séparément. Une modification du signal ou de sa réception peut ainsi être à l’origine d’une spéciation.' }),
        ],
      };
    },
  },
});

/* ---------- Données de l'onglet ---------- */

const ressourcesSciDispo = () => RESSOURCES_SCIENCES.filter(r => r.discipline === disciplineActive());
const avecRessourcesSciences = () => typeof avecEcole === 'function' && !avecEcole() && ressourcesSciDispo().length > 0;
// Référentiel du niveau dans la discipline (svtSeconde, svtLycee…).
const refSci = niveau => REFERENTIEL.refs[referentielDuNiveau(niveau)];
const competencesSci = niveau => Object.values(refSci(niveau)?.champs || {}).flatMap(ch => ch.attendus.map(a => ({ ...a, champ: ch.titre })));
const competenceSci = (niveau, code) => competencesSci(niveau).find(a => a.code === code);

function etatSci(c) {
  const e = ui.rsci ||= {};
  const dispo = ressourcesSciDispo(), niveaux = NIVEAUX_LYCEE_SCI.filter(n => dispo.some(r => r.niveau === n));
  if (!niveaux.includes(e.niveau)) {
    const nc = c ? (niveauxDeClasse(c).length ? niveauxDeClasse(c) : [c.niveau]).find(n => niveaux.includes(n)) : '';
    e.niveau = nc || niveaux[0] || '2nde';
  }
  if (e.theme && !THEMES_SCI[disciplineActive()]?.[e.niveau]?.[e.theme]) e.theme = '';
  if (e.comp && !competenceSci(e.niveau, e.comp)) e.comp = '';
  // Entrée « par compétence » (comp) ou « par programme » (prog) ; e.prog = code d'une partie ou d'une thématique.
  // … ou « par auteur » (auteur) : documents partagés par des collègues, tous niveaux confondus.
  if (e.entree === 'prog' && !partiesProgSci(disciplineActive(), e.niveau).length) e.entree = 'comp';
  if (e.entree === 'auteur' && !partagesSciDispo().length) e.entree = 'comp';
  if (e.auteur && !partagesSciDispo().some(p => p.auteur === e.auteur)) e.auteur = '';
  if (e.prog && !elementProgSci(disciplineActive(), e.niveau, e.prog)) e.prog = '';
  return e;
}
const ressourcesSciDe = (e, comp = e.comp) => ressourcesSciDispo().filter(r => r.niveau === e.niveau && (!e.theme || r.theme === e.theme) && (!e.type || r.sorte === e.type) && (!comp || r.competences.includes(comp)));
const ressourcesSciProg = (e, code = e.prog) => ressourcesSciDe(e, '').filter(r => !code || ressourceDansProgSci(r, code));

/* ---------- L'onglet ---------- */

const rsciOuverts = new Set();

// Boutons « Chercher » : par compétence, par programme (s'il existe pour le niveau), par auteur (s'il y a des partages).
function htmlEntreesSci(e, parties) {
  const entrees = [['comp', 'Par compétence'], ...(parties.length ? [['prog', 'Par programme']] : []), ...(partagesSciDispo().length ? [['auteur', 'Par auteur']] : [])];
  const active = e.entree === 'auteur' ? 'auteur' : e.entree === 'prog' && parties.length ? 'prog' : 'comp';
  return entrees.length > 1 ? `<div class="etape-res"><span class="aide">Chercher</span>
    <div class="filtres-ecole" role="group" aria-label="Chercher par">${entrees.map(([k, t]) => `<button type="button"
      class="puce-ecole${active === k ? ' actif' : ''}" data-rsci="entree" data-arg="${k}" aria-pressed="${active === k}">${t}</button>`).join('')}</div></div>` : '';
}

// Entrée « Par auteur » : la liste des collègues qui partagent, puis leurs documents rangés par niveau.
function htmlPartagesSciences(e, parties) {
  const auteurs = auteursSci(), tous = partagesSciDispo();
  const liste = tous.filter(p => !e.auteur || p.auteur === e.auteur);
  const niveaux = NIVEAUX_LYCEE_SCI.filter(n => liste.some(p => p.niveau === n));
  return `<div class="ressources">
    <div class="tete-res"><h2>${iconeEcole('livre')}Ressources</h2></div>
    <p class="aide">Des collègues partagent ici leurs propres documents (annales commentées, activités, cours) : choisis un auteur pour voir tout ce qu’il a mis en ligne, tous niveaux confondus. Le nom de l’auteur est la source de chaque document.</p>
    <div class="choix-res">${htmlEntreesSci(e, parties)}</div>
    <div class="colonnes-res">
      <nav class="liste-comp-res" aria-label="Auteurs">
        <div class="titre-colonne-res"><span class="num-res">2</span> <b>Auteur</b></div>
        <button type="button" class="obj-res tout-res${!e.auteur ? ' actif' : ''}" data-rsci="auteur" data-arg="" aria-pressed="${!e.auteur}">
          <span class="texte-obj-res">Tous les auteurs</span><span class="pied-obj-res"><span class="nb-res">${tous.length}</span></span></button>
        ${auteurs.map(a => `<button type="button" class="obj-res auteur-res${a.nom === e.auteur ? ' actif' : ''}" data-rsci="auteur" data-arg="${esc(a.nom)}" aria-pressed="${a.nom === e.auteur}">
          <span class="texte-obj-res"><b>${esc(a.nom)}</b></span><span class="pied-obj-res"><span class="aide">${a.nb > 1 ? `${a.nb} documents` : '1 document'}</span><span class="nb-res">${a.nb}</span></span></button>`).join('')}
      </nav>
      <section class="resultats-res" aria-live="polite">
        <h3>${e.auteur ? `Documents de ${esc(e.auteur)}` : 'Tous les documents partagés'}</h3>
        ${niveaux.map(n => `<h4 class="niveau-partage">${esc(NOMS_NIVEAUX_SCI[n])}</h4>
          <div class="cartes-res">${liste.filter(p => p.niveau === n).map(cartePartageSci).join('')}</div>`).join('')
          || '<div class="vide-res"><p>Pas encore de document partagé.</p></div>'}
      </section>
    </div>
  </div>`;
}

function cartePartageSci(p) {
  const [principale, ...autres] = p.thematiques || [];
  return `<article class="carte-res carte-partage" data-partage="${esc(p.id)}">
    <div class="haut-carte-res"><span class="sorte-res">${iconeEcole('dossier')}${esc(p.sorte || 'Document partagé')}</span>
      ${p.pages ? `<span class="aide">${p.pages} pages</span>` : ''}<span class="espace"></span><span class="badge-niveau">${esc(p.niveau)}</span></div>
    ${principale ? `<p class="themes-partage"><span class="theme-partage principal">${esc(principale)}</span>${autres.map(t => `<span class="theme-partage">${esc(t)}</span>`).join('')}</p>` : ''}
    <h4>${esc(p.titre)}</h4>
    ${p.theme ? `<p class="aide">${esc(p.theme)}</p>` : ''}
    ${p.resume ? `<p>${esc(p.resume)}</p>` : ''}
    ${p.contenu?.length ? `<ul class="contenu-partage">${p.contenu.map(s => `<li><b>${esc(s.sujet)}</b> · ${esc(s.titre)}
      ${s.thematiques?.length ? `<span class="themes-sujet-partage">${s.thematiques.map(t => `<span>${esc(t)}</span>`).join('')}</span>` : ''}</li>`).join('')}</ul>` : ''}
    <p class="source-res">Source : <b>${esc(p.auteur)}</b>${p.date ? ` · mis en ligne le ${esc(new Date(p.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }))}` : ''}</p>
    <div class="actions-res">
      <button type="button" class="primaire" data-rsci="ouvrirPartage" data-arg="${esc(p.id)}">${iconeEcole('regarder')}Ouvrir le document</button>
      <button type="button" data-rsci="telechargerPartage" data-arg="${esc(p.id)}">${iconeEcole('telecharger')}Télécharger</button>
    </div>
  </article>`;
}

function htmlRessourcesSciences(c) {
  const e = etatSci(c), disc = disciplineActive(), dispo = ressourcesSciDispo();
  if (e.entree === 'auteur') return htmlPartagesSciences(e, partiesProgSci(disc, e.niveau));
  const themes = THEMES_SCI[disc]?.[e.niveau] || {};
  const toutes = ressourcesSciDe(e, ''), comps = competencesSci(e.niveau);
  const compte = new Map(comps.map(a => [a.code, toutes.filter(r => r.competences.includes(a.code)).length]));
  const montres = e.toutesComp ? comps : comps.filter(a => compte.get(a.code));
  const champs = [...new Set(montres.map(a => a.champ))];
  const listeComp = champs.map(ch => `<div class="groupe-comp-res"><h4>${esc(ch)}</h4>${montres.filter(a => a.champ === ch).map(a => `<button type="button"
      class="obj-res${a.code === e.comp ? ' actif' : ''}${compte.get(a.code) ? '' : ' sans-res'}" data-rsci="comp" data-arg="${esc(a.code)}" aria-pressed="${a.code === e.comp}">
      <span class="texte-obj-res"><b>${esc(a.code)}</b> ${esc(a.texte)}</span><span class="pied-obj-res">${compte.get(a.code) ? `<span class="nb-res">${compte.get(a.code)}</span>` : ''}</span></button>`).join('')}</div>`).join('');
  const parties = partiesProgSci(disc, e.niveau), parProg = e.entree === 'prog' && parties.length;
  const comp = !parProg && e.comp && competenceSci(e.niveau, e.comp);
  const choixProg = parProg && e.prog ? elementProgSci(disc, e.niveau, e.prog) : null;
  const liste = parProg ? ressourcesSciProg(e) : comp ? ressourcesSciDe(e) : toutes;
  // Colonne de gauche « par programme » : thème › partie › thématiques (intitulés du programme), avec le nombre de ressources.
  const boutonProg = (code, texte, classe) => {
    const n = ressourcesSciProg(e, code).length;
    return `<button type="button" class="obj-res ${classe}${code === e.prog ? ' actif' : ''}${n ? '' : ' sans-res'}" data-rsci="prog" data-arg="${esc(code)}" aria-pressed="${code === e.prog}">
      <span class="texte-obj-res">${esc(texte)}</span><span class="pied-obj-res">${n ? `<span class="nb-res">${n}</span>` : '<span class="aide">bientôt</span>'}</span></button>`;
  };
  const listeProg = Object.keys(themes).filter(t => !e.theme || t === e.theme).map(t => {
    const ps = parties.filter(p => p.theme === t);
    return ps.length ? `<div class="groupe-comp-res"><h4>${esc(themes[t])}</h4>${ps.map(p => boutonProg(p.code, p.titre, 'partie-res')
      + p.thematiques.map(([code, titre]) => boutonProg(code, titre, 'thematique-res')).join('')).join('')}</div>` : '';
  }).join('');
  return `<div class="ressources">
    <div class="tete-res"><h2>${iconeEcole('livre')}Ressources</h2></div>
    <p class="aide">Choisis le niveau, puis la compétence travaillée ou la partie du programme : le carnet propose des activités et fabrique le sujet pour les élèves
      (de nouvelles données à chaque fois, jusqu’à 4 versions, une version guidée) avec son corrigé. Les évaluations types ont un barème et une grille de compétences. Les idées viennent d’<b>Eduscol</b> et de sites <b>académiques</b> en libre accès, reformulées : la source est indiquée sur chaque carte.</p>
    <div class="choix-res">
      <div class="etape-res"><span class="num-res">1</span> Niveau
        <div class="filtres-ecole" role="group" aria-label="Niveau">${NIVEAUX_LYCEE_SCI.map(n => {
          const a = dispo.some(r => r.niveau === n);
          return `<button type="button" class="puce-ecole${n === e.niveau ? ' actif' : ''}" data-rsci="niveau" data-arg="${n}" aria-pressed="${n === e.niveau}"${a ? '' : ' disabled title="Bientôt"'}>${esc(NOMS_NIVEAUX_SCI[n])}${a ? '' : ' <span class="aide">bientôt</span>'}</button>`;
        }).join('')}</div></div>
      ${htmlEntreesSci(e, parties)}
      ${Object.keys(themes).length ? `<div class="etape-res"><span class="aide">Thème</span>
        <div class="filtres-ecole" role="group" aria-label="Thème">${[['', 'Tous'], ...Object.entries(themes)].map(([k, t]) => `<button type="button" class="puce-ecole${k === (e.theme || '') ? ' actif' : ''}"
          data-rsci="theme" data-arg="${k}" aria-pressed="${k === (e.theme || '')}">${esc(t)}</button>`).join('')}</div></div>` : ''}
      <div class="etape-res"><span class="aide">Type</span>
        <div class="filtres-ecole" role="group" aria-label="Type de ressource">${TYPES_SCI.map(([k, t]) => `<button type="button" class="puce-ecole${k === (e.type || '') ? ' actif' : ''}"
          data-rsci="type" data-arg="${k}" aria-pressed="${k === (e.type || '')}">${esc(t)}</button>`).join('')}</div></div>
    </div>
    <div class="colonnes-res">
      ${parProg ? `<nav class="liste-comp-res liste-prog-res" aria-label="Programme">
        <div class="titre-colonne-res"><span class="num-res">2</span> <b>Partie du programme</b></div>
        <button type="button" class="obj-res tout-res${!e.prog ? ' actif' : ''}" data-rsci="prog" data-arg="" aria-pressed="${!e.prog}">
          <span class="texte-obj-res">Tout le programme ${e.niveau === '2nde' ? 'de seconde' : `de ${esc(NOMS_NIVEAUX_SCI[e.niveau].toLowerCase())}`}</span><span class="pied-obj-res"><span class="nb-res">${toutes.length}</span></span></button>
        ${listeProg || '<p class="aide">Pas encore d’activité pour ce niveau.</p>'}
        <p class="aide">Intitulés du programme officiel (BO spécial n° 1 du 22 janvier 2019).</p>
      </nav>` : `<nav class="liste-comp-res" aria-label="Compétences travaillées">
        <div class="titre-colonne-res"><span class="num-res">2</span> <b>Compétence travaillée</b></div>
        <button type="button" class="obj-res tout-res${!e.comp ? ' actif' : ''}" data-rsci="comp" data-arg="" aria-pressed="${!e.comp}">
          <span class="texte-obj-res">Toutes les activités ${e.niveau === '2nde' ? 'de seconde' : `de ${esc(NOMS_NIVEAUX_SCI[e.niveau].toLowerCase())}`}</span><span class="pied-obj-res"><span class="nb-res">${toutes.length}</span></span></button>
        ${listeComp || '<p class="aide">Pas encore d’activité pour ce niveau.</p>'}
        <button type="button" class="lien" data-rsci="toutesComp">${e.toutesComp ? `Ne montrer que les compétences qui ont des activités (${comps.filter(a => compte.get(a.code)).length})` : `Montrer toutes les compétences (${comps.length})`}</button>
      </nav>`}
      <section class="resultats-res" aria-live="polite">
        <h3>${choixProg ? `${choixProg.code.split('.').length > 2 ? `${esc(choixProg.partie.titre)} · ` : ''}${esc(choixProg.titre)}` : comp ? `${esc(comp.code)} — ${esc(comp.texte)}` : `${esc(profil().nom || 'Sciences')} — ${esc(NOMS_NIVEAUX_SCI[e.niveau])}${e.theme ? ` · ${esc(themes[e.theme])}` : ''}`}</h3>
        ${liste.length ? `<div class="cartes-res">${liste.map(r => carteSci(r)).join('')}</div>`
          : `<div class="vide-res"><p>Pas encore d’activité pour ${parProg ? 'cette partie du programme' : 'cette compétence'}. D’autres arriveront avec les prochaines versions.</p></div>`}
      </section>
    </div>
  </div>`;
}

function carteSci(r) {
  const [sorte, icone] = SORTES_SCI[r.sorte] || SORTES_SCI.seance;
  const theme = THEMES_SCI[r.discipline]?.[r.niveau]?.[r.theme];
  const blocs = [['Matériel', listeRes(r.materiel), 'ul'], ['Déroulement', listeRes(r.deroule), 'ol'], ['Variantes et différenciation', listeRes(r.variantes), 'ul']].filter(b => b[1].length);
  const comps = r.competences.map(code => competenceSci(r.niveau, code)).filter(Boolean);
  const prog = (r.thematiques || []).map(code => elementProgSci(r.discipline, r.niveau, code)?.titre).filter(Boolean);
  const src = sourcesSci(r);
  return `<article class="carte-res" data-ressource="${esc(r.id)}">
    <div class="haut-carte-res"><span class="sorte-res">${iconeEcole(icone)}${esc(sorte)}</span>
      ${r.duree ? `<span class="aide">${esc(r.duree)}</span>` : ''}<span class="espace"></span><span class="badge-niveau">${esc(r.niveau)}</span></div>
    <h4>${esc(r.titre)}</h4>
    ${theme ? `<p class="aide">${esc(theme)}</p>` : ''}
    ${prog.length ? `<p class="prog-carte-res"><b>Programme :</b> ${esc(prog.join(' · '))}</p>` : ''}
    ${r.resume ? `<p>${esc(r.resume)}</p>` : ''}
    ${blocs.length ? `<details data-rsci-details="${esc(r.id)}"${rsciOuverts.has(r.id) ? ' open' : ''}><summary>Déroulement, variantes</summary>
      ${blocs.map(([t, l, balise]) => `<p class="titre-bloc-res">${t}</p><${balise}>${l.map(x => `<li>${esc(x)}</li>`).join('')}</${balise}>`).join('')}</details>` : ''}
    ${comps.length ? `<p class="obj-carte-res">${comps.map(a => `<span title="${esc(a.texte)}">${esc(a.code)}</span>`).join(' ')} <span class="aide">${esc(comps.map(a => a.texte).slice(0, 2).join(' · '))}${comps.length > 2 ? '…' : ''}</span></p>` : ''}
    ${src.length ? `<p class="source-res">D’après ${src.map(s => `<b>${esc(s.editeur || "Eduscol")}</b> : <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.nom)}</a>`).join(' ; ')}</p>` : ''}
    <div class="actions-res">
      ${r.sujet && GENERATEURS_SCIENCES[r.sujet.gen] ? `<button type="button" class="primaire" data-rsci="sujet" data-arg="${esc(r.id)}">${iconeEcole('imprimer')}${r.sorte === 'evaluation' ? 'Préparer l’évaluation' : 'Préparer le sujet'}</button>` : ''}
      <button type="button" data-rsci="activite" data-arg="${esc(r.id)}">${iconeEcole('cahier')}Fiche de l’activité</button>
    </div>
  </article>`;
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-rsci]');
  if (!b || !b.closest('#vue') || b.closest('.modale')) return;
  const etat = ui.rsci ||= {}, arg = b.dataset.arg, r = RESSOURCES_SCIENCES.find(x => x.id === arg);
  switch (b.dataset.rsci) {
    case 'niveau': etat.niveau = arg; etat.comp = ''; etat.prog = ''; etat.theme = ''; break;
    case "theme": case "type":
      etat[b.dataset.rsci] = arg;
      if (etat.comp && !ressourcesSciDe(etat).length) etat.comp = ''; // (compétence sans ressource sous ce filtre : on montre tout)
      if (b.dataset.rsci === 'theme' && etat.prog && arg && !etat.prog.startsWith(arg)) etat.prog = ''; // (partie d'un autre thème)
      break;
    case 'entree': etat.entree = arg; break;
    case 'comp': etat.comp = arg; break;
    case 'prog': etat.prog = arg; break;
    case 'auteur': etat.auteur = arg; break;
    case 'ouvrirPartage': case 'telechargerPartage': {
      const p = PARTAGES_SCI.find(x => x.id === arg);
      if (!p) return;
      if (b.dataset.rsci === 'ouvrirPartage') { window.open(p.fichier, '_blank', 'noopener'); return; }
      return lancer(async () => {
        const rep = await fetch(p.fichier);
        if (!rep.ok) throw new Error('Document introuvable dans l’appli.');
        telechargerBlob(await rep.blob(), `${p.titre} (${p.auteur}).pdf`.replace(/[\\/:*?"<>|]/g, ''));
        toast('Document enregistré dans tes téléchargements', 'ok');
      });
    }
    case 'toutesComp': etat.toutesComp = !etat.toutesComp; break;
    case 'sujet': return lancer(() => preparerSujetSci(r));
    case 'activite': return lancer(() => apercuActiviteSci(r));
    default: return;
  }
  memoriserUi();
  rendre();
  if (['comp', 'prog', 'auteur'].includes(b.dataset.rsci) && innerWidth < 900) $('.resultats-res')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.addEventListener('toggle', ev => {
  const id = ev.target.dataset?.rsciDetails;
  if (id) { if (ev.target.open) rsciOuverts.add(id); else rsciOuverts.delete(id); }
}, true);

/* ---------- Préparer le sujet : réglages, aperçu, PDF ---------- */

async function preparerSujetSci(r) {
  if (!r) return;
  let versions = 1, corrige = true, guide = false, titre = r.titre, graine = Math.floor(Math.random() * 1e9);
  const { d, resultat } = ouvrirModale('Préparer le sujet', `
    <p class="aide">${esc(r.titre)} — règle le sujet, regarde l’aperçu, puis télécharge le PDF ou imprime. « Autres données » tire de nouvelles valeurs (le corrigé suit).</p>
    <div class="grille-reglages-res">
      <label>Titre du sujet<input data-reg="titre" maxlength="90" value="${esc(titre)}"></label>
      <label>Versions différentes<select data-reg="versions">${[1, 2, 3, 4].map(v => `<option value="${v}">${v === 1 ? 'Une seule' : `${v} (${LETTRES_VERSIONS.slice(0, v).split('').join(', ')})`}</option>`).join('')}</select></label>
      <label class="case"><input type="checkbox" data-reg="guide"> Version guidée <span class="aide">(coups de pouce sous les questions)</span></label>
      <label class="case"><input type="checkbox" data-reg="corrige" checked> Ajouter le corrigé <span class="aide">(à la fin)</span></label>
    </div>
    <div class="apercu-pdf apercu-fiche-res"></div>`,
  `<button type="button" data-sujet-sci="nouveaux">${iconeEcole('melanger')}Autres données</button>
   <span class="espace"></span>
   <button type="button" data-sujet-sci="imprimer">${iconeEcole('imprimer')}Imprimer</button>
   <button type="button" class="primaire" data-sujet-sci="pdf">${iconeEcole('telecharger')}Télécharger le PDF</button>
   <button type="button" data-fermer>Fermer</button>`, 'modale-large modale-apercu-pdf');
  iconeTitreModale?.(d, 'imprimer');
  const zone = $('.apercu-fiche-res', d);
  const fabriquer = () => dessinerSujetSci({ r, titre, versions, corrige, guide, graine });
  const apercu = () => { const dessin = fabriquer(); zone.innerHTML = dessin.pages.map((_, i) => `<div class="feuille-pdf">${dessin.versSvg(i)}</div>`).join(''); };
  apercu();
  d.addEventListener('change', ev => {
    const k = ev.target.dataset?.reg;
    if (!k) return;
    if (k === 'versions') versions = +ev.target.value;
    if (k === 'guide') guide = ev.target.checked;
    if (k === 'corrige') corrige = ev.target.checked;
    if (k !== 'titre') apercu();
  });
  d.addEventListener('input', ev => {
    if (ev.target.dataset?.reg !== 'titre') return;
    titre = ev.target.value.trim() || r.titre;
    clearTimeout(apercu.t); apercu.t = setTimeout(apercu, 400);
  });
  d.addEventListener('click', ev => {
    const b = ev.target.closest('[data-sujet-sci]');
    if (!b) return;
    const nom = `${titre}${guide ? ' guidé' : ''}`.replace(/[\\/:*?"<>|]/g, '');
    if (b.dataset.sujetSci === 'nouveaux') { graine = Math.floor(Math.random() * 1e9); apercu(); }
    if (b.dataset.sujetSci === 'pdf') lancer(async () => { telechargerBlob(new Blob([await fabriquer().versPdf()], { type: 'application/pdf' }), `${nom}.pdf`); toast('PDF enregistré dans tes téléchargements', 'ok'); });
    if (b.dataset.sujetSci === 'imprimer') { const dessin = fabriquer(); imprimerZoneEcole(`<div class="impression-pdf">${dessin.pages.map((_, i) => dessin.versSvg(i)).join('')}</div>`, nom); }
  });
  await resultat;
}

/* ---------- Dessin du sujet et du corrigé (A4 portrait) ---------- */

const COULEURS_SCI = { ...COULEURS_FICHE_RES, guide: '#fdf6e7', bordGuide: '#e7d29d', textGuide: '#7a5a12', serie2: '#b5651d' };

// Texte avec puissances de 10 écrites « 10^13 » : morceaux { t, exp }.
const morceauxExpSci = txt => String(txt).split(/(\^-?\d+)/).filter(Boolean).map(t => (t[0] === '^' ? { t: t.slice(1), exp: true } : { t }));
function texteSci(d, x, y, txt, o = {}) {
  const T = o.taille || 10;
  for (const m of morceauxExpSci(txt)) {
    const t = m.exp ? T * 0.68 : T;
    d.texte(x, m.exp ? y - T * 0.38 : y, m.t, { ...o, taille: t, ancre: 'debut' });
    x += d.largeurTexte(m.t, t, !!o.gras);
  }
}
// (jamais « ? », « ! », « : » ou « ; » seul en début de ligne : l'espace qui les précède est gardée le temps de couper)
const couperSci = (d, txt, w, T, gras) => d.couper(String(txt).replace(/ ([?!:;])/g, '¤$1'), w, T, gras).map(l => l.replace(/¤/g, ' '));

// Hauteur et dessin d'un bloc ; `montrer` : corrigé (cases remplies, points tracés).
function hauteurBlocSci(d, b, w) {
  if (b.type === 'texte') return [].concat(b.texte).reduce((s, p) => s + couperSci(d, p, w, 10.5).length * 14 + 4, 0);
  if (b.type === 'liste') return b.items.reduce((s, p) => s + couperSci(d, p, w - 14, 10.5).length * 14 + 3, 0);
  if (b.type === 'tableau') return dispositionTableauSci(d, b, w).hauteur;
  if (b.type === 'sequence') return 16 + b.lignes.length * 23;
  if (b.type === 'graphe') return b.h || 230;
  if (b.type === 'cadre') return b.h || 200;
  return 0;
}
// (entetes: null : tableau sans ligne d'en-tête)
function dispositionTableauSci(d, b, w) {
  const entetes = b.entetes || b.lignes[0].map(() => ''), texteCase = v => (v && typeof v === 'object' ? v.rep : String(v ?? ''));
  let poids = b.largeurs;
  if (!poids) {
    const nat = entetes.map((h, j) => Math.max(d.largeurTexte(h, 9, true), ...b.lignes.map(l => d.largeurTexte(texteCase(l[j]), 9.5))) + 14);
    poids = nat.map(v => Math.min(v, w * 0.55));
  }
  const somme = poids.reduce((s, v) => s + v, 0), larg = poids.map(v => v / somme * w);
  const lignesCase = (v, j, gras, T) => couperSci(d, v, larg[j] - 10, T, gras);
  const hEntete = b.entetes ? Math.max(...entetes.map((h, j) => lignesCase(h, j, true, 9).length)) * 11.5 + 9 : 0;
  const hLignes = b.lignes.map(l => Math.max(1, ...l.map((v, j) => lignesCase(texteCase(v), j, typeof v === 'object', 9.5).length)) * 12.5 + 9);
  return { larg, hEntete, hLignes, lignesCase, texteCase, hauteur: hEntete + hLignes.reduce((s, v) => s + v, 0) + (b.note ? 15 : 0) };
}
function dessinerBlocSci(d, b, x, y, w, montrer) {
  const C = COULEURS_SCI;
  if (b.type === 'texte') {
    for (const p of [].concat(b.texte)) { for (const l of couperSci(d, p, w, 10.5)) { texteSci(d, x, y + 10.5, l, { taille: 10.5, couleur: C.texte }); y += 14; } y += 4; }
  } else if (b.type === 'liste') {
    for (const p of b.items) {
      const ls = couperSci(d, p, w - 14, 10.5);
      d.rect(x + 2, y + 5, 5, 5, { fond: C.accent, rayon: 1.2 });
      ls.forEach((l, i) => texteSci(d, x + 14, y + 10.5 + i * 14, l, { taille: 10.5, couleur: C.texte }));
      y += ls.length * 14 + 3;
    }
  } else if (b.type === 'cadre' || (b.type === 'tableau' && b.cache && !montrer)) {
    // Zone libre : dessin d'observation, ou tableau que l'élève construit lui-même (montré rempli dans le corrigé).
    const h = hauteurBlocSci(d, b, w);
    d.rect(x, y, w, h, { fond: '#ffffff', trait: '#b9cbc3', ep: 0.8, rayon: 4, tirets: b.type === 'cadre' ? null : [4, 3] });
    const leg = b.legende || (b.type === 'tableau' ? 'Construisez votre tableau ici (titre, lignes, colonnes).' : '');
    if (leg) d.texte(x + 10, y + 16, d.tenir(leg, w - 20, 9), { taille: 9, couleur: C.gris });
  } else if (b.type === 'tableau') {
    const t = dispositionTableauSci(d, b, w);
    const ligne = (vals, yy, h, entete) => {
      let xx = x;
      vals.forEach((v, j) => {
        const rep = v && typeof v === 'object', T = entete ? 9 : 9.5;
        d.rect(xx, yy, t.larg[j], h, { fond: entete ? C.teinte : rep && montrer ? '#f4faf7' : '#ffffff', trait: C.bord, ep: 0.6 });
        if (!rep || montrer) {
          const ls = t.lignesCase(t.texteCase(v), j, entete || rep, T), gauche = j === 0 || ls.length > 1;
          ls.forEach((l, k) => d.texte(gauche ? xx + 5 : xx + t.larg[j] / 2, yy + 13 + k * (entete ? 11.5 : 12.5) + (h - 9 - ls.length * (entete ? 11.5 : 12.5)) / 2, l,
            { taille: T, gras: entete || rep, couleur: rep ? C.accent : C.texte, ancre: gauche ? 'debut' : 'milieu' }));
        }
        xx += t.larg[j];
      });
    };
    if (b.entetes) ligne(b.entetes, y, t.hEntete, true);
    let yy = y + t.hEntete;
    b.lignes.forEach((l, i) => { ligne(l, yy, t.hLignes[i], false); yy += t.hLignes[i]; });
    if (b.note) d.texte(x, yy + 11, d.tenir(b.note, w, 8.5), { taille: 8.5, couleur: C.gris });
  } else if (b.type === 'sequence') {
    const lw = Math.max(...b.lignes.map(l => d.largeurTexte(l.etiquette, 9, true))) + 10, n = Math.max(...b.lignes.map(l => l.bases.length));
    const bs = Math.min(16, (w - lw) / n);
    for (let i = 0; i < n; i++) if (i === 0 || (i + 1) % 5 === 0) d.texte(x + lw + i * bs + bs / 2, y + 9, String(i + 1), { taille: 7, couleur: C.gris, ancre: 'milieu' });
    b.lignes.forEach((l, k) => {
      const yy = y + 14 + k * 23;
      d.texte(x, yy + 13, l.etiquette, { taille: 9, gras: true, couleur: C.texte });
      [...l.bases].forEach((base, i) => {
        d.rect(x + lw + i * bs, yy, bs, 19, { fond: l.vide ? '#ffffff' : C.teinte, trait: C.bord, ep: 0.6 });
        if (!l.vide || montrer) d.texte(x + lw + i * bs + bs / 2, yy + 13.5, base, { taille: 10, gras: true, couleur: l.vide ? C.accent : C.texte, ancre: 'milieu' });
      });
    });
  } else if (b.type === 'graphe') {
    const h = b.h || 230, gx = x + 46, gy = y + 18, gw = w - 46 - 70, gh = h - 18 - 34;
    const X = v => gx + (v - b.x.min) / (b.x.max - b.x.min) * gw, Y = v => gy + gh - (v - b.y.min) / (b.y.max - b.y.min) * gh;
    // Papier quadrillé : 5 petits carreaux par graduation.
    const fins = (ax, f) => { for (let v = ax.min; v <= ax.max + 1e-9; v += ax.pas / 5) f(v, Math.abs(Math.round((v - ax.min) / ax.pas) * ax.pas - (v - ax.min)) < 1e-6); };
    fins(b.x, (v, gros) => d.ligne(X(v), gy, X(v), gy + gh, { trait: gros ? '#b9cbc3' : '#e2ebe7', ep: gros ? 0.6 : 0.3 }));
    fins(b.y, (v, gros) => d.ligne(gx, Y(v), gx + gw, Y(v), { trait: gros ? '#b9cbc3' : '#e2ebe7', ep: gros ? 0.6 : 0.3 }));
    d.ligne(gx, gy + gh, gx + gw, gy + gh, { trait: C.texte, ep: 1 });
    d.ligne(gx, gy, gx, gy + gh, { trait: C.texte, ep: 1 });
    // (graduations décimales : 0,2 ; 0,4… gardent leurs décimales)
    const decAxe = ax => (ax.etiq >= 1 ? 0 : ax.etiq >= 0.1 ? 1 : 2);
    const etiq = (ax, f) => { for (let v = Math.ceil(ax.min / ax.etiq) * ax.etiq; v <= ax.max + 1e-9; v += ax.etiq) f(v); };
    etiq(b.x, v => d.texte(X(v), gy + gh + 12, vSci(v, decAxe(b.x)), { taille: 8, couleur: C.texte, ancre: 'milieu' }));
    etiq(b.y, v => d.texte(gx - 5, Y(v) + 3, vSci(v, decAxe(b.y)), { taille: 8, couleur: C.texte, ancre: 'fin' }));
    d.texte(gx + gw, gy + gh + 25, b.x.titre, { taille: 8.5, gras: true, couleur: C.texte, ancre: 'fin' });
    d.texte(gx - 40, gy - 7, b.y.titre, { taille: 8.5, gras: true, couleur: C.texte });
    for (const m of b.marques || []) {
      d.ligne(X(m.x), gy, X(m.x), gy + gh, { trait: C.serie2, ep: 0.8, tirets: [3, 2] });
      d.texte(X(m.x) + 3, gy + 9, m.texte, { taille: 7.5, couleur: C.serie2 });
    }
    if (!b.vide || montrer) {
      (b.series || []).forEach((s, k) => {
        const coul = [C.accent, C.serie2, '#4a6fa5'][k] || C.gris;
        if (s.nom) { // (légende à droite)
          d.ligne(gx + gw + 8, gy + 8 + k * 16, gx + gw + 20, gy + 8 + k * 16, { trait: coul, ep: 2 });
          d.texte(gx + gw + 23, gy + 11 + k * 16, d.tenir(s.nom, 44, 7.5), { taille: 7.5, couleur: coul });
        }
        if (s.barres) { // histogramme : barres jointives de la largeur d'une classe
          for (const [a, o] of s.points) d.rect(X(a), Y(o), X(a + b.x.pas) - X(a), Y(0) - Y(o), { fond: '#cfe6dc', trait: coul, ep: 1 });
          return;
        }
        d.trace(s.points.map(([a, o]) => [X(a), Y(o)]), { trait: coul, ep: 1.3 });
        for (const [a, o] of s.points) { d.ligne(X(a) - 3, Y(o) - 3, X(a) + 3, Y(o) + 3, { trait: coul, ep: 1.1 }); d.ligne(X(a) - 3, Y(o) + 3, X(a) + 3, Y(o) - 3, { trait: coul, ep: 1.1 }); }
      });
    }
  }
}

function dessinerSujetSci({ r, titre, versions = 1, corrige = true, guide = false, graine = 1 }) {
  const C = COULEURS_SCI, gen = GENERATEURS_SCIENCES[r.sujet.gen];
  const d = DessinPdf({ ...PAGE_A4_PORTRAIT, titre }), M = 40, W = d.l - 2 * M, BAS = d.h - 44;
  const contenus = Array.from({ length: versions }, (_, i) => gen.fabriquer(hasardRes(graine + i * 7919)));
  const theme = THEMES_SCI[r.discipline]?.[r.niveau]?.[r.theme] || '';
  const discNom = DISCIPLINES[r.discipline]?.nom || 'SVT';
  const comps = r.competences.map(code => competenceSci(r.niveau, code)).filter(Boolean);
  let y = 0, suite = '', debut = true;
  const nouvellePage = () => {
    d.nouvellePage();
    d.rect(0, 0, d.l, 6, { fond: C.accent });
    d.texte(M, 28, d.tenir(suite, W, 9, true), { taille: 9, gras: true, couleur: C.gris });
    y = 44;
  };
  const place = h => { if (y + h > BAS) nouvellePage(); };
  const bandeau = (sur, lettre, fond) => {
    if (!debut) d.nouvellePage();
    debut = false;
    const lignes = d.couper(titre, W - (lettre ? 60 : 0), 17, true).slice(0, 2), h = 40 + lignes.length * 21;
    d.rect(0, 0, d.l, h, { fond });
    d.texte(M, 24, d.tenir(sur.toUpperCase(), W - 60, 8, true), { taille: 8, gras: true, couleur: C.clair });
    lignes.forEach((l, i) => d.texte(M, 48 + i * 21, l, { taille: 17, gras: true, couleur: '#ffffff' }));
    if (lettre) { d.cercle(d.l - M - 18, h / 2, 18, { fond: '#ffffff' }); d.texte(d.l - M - 18, h / 2 + 7, lettre, { taille: 19, gras: true, couleur: fond, ancre: 'milieu' }); }
    y = h + 14;
  };
  const paragraphe = (txt, T = 10.5, o = {}) => {
    for (const l of couperSci(d, txt, W - (o.retrait || 0), T, o.gras)) { place(T * 1.4); texteSci(d, M + (o.retrait || 0), y + T, l, { taille: T, couleur: o.couleur || C.texte, gras: o.gras }); y += T * 1.4; }
  };
  const titrePartie = t => { place(60); y += 4; d.rect(M, y, 4, 15, { fond: C.accent }); d.texte(M + 11, y + 12, t, { taille: 12.5, gras: true, couleur: C.accent }); y += 24; };
  const pastilleQ = (n, yy) => { d.cercle(M + 10, yy + 7, 10, { fond: C.accent }); d.texte(M + 10, yy + 11, String(n), { taille: 10, gras: true, couleur: '#ffffff', ancre: 'milieu' }); };

  contenus.forEach((ct, iv) => {
    const lettre = versions > 1 ? LETTRES_VERSIONS[iv] : '';
    suite = `${titre}${lettre ? ` — version ${lettre}` : ''} (suite)`;
    bandeau(`${discNom} · ${NOMS_NIVEAUX_SCI[r.niveau]}${theme ? ` · ${theme}` : ''}`, lettre, C.accent);
    // Nom, classe, date (et note sur le total du barème pour une évaluation).
    const total = ct.elements.reduce((s, el) => s + (el.q?.points || 0), 0);
    const champs = total ? [['Nom et prénom', 210], ['Classe', 80], ['Date', 90]] : [['Nom et prénom', 250], ['Classe', 90], ['Date', 110]];
    let xx = M;
    for (const [lib, lw] of champs) { d.texte(xx, y + 10, `${lib} :`, { taille: 9.5, couleur: C.gris }); const l0 = d.largeurTexte(`${lib} :`, 9.5) + 4; d.ligne(xx + l0, y + 12, xx + lw - 12, y + 12, { trait: C.bord, ep: 0.7 }); xx += lw + 8; }
    if (total) { d.rect(d.l - M - 92, y - 6, 92, 26, { fond: '#ffffff', trait: C.accent, ep: 1, rayon: 4 }); d.texte(d.l - M - 84, y + 11, 'Note :', { taille: 10, gras: true, couleur: C.accent }); d.texte(d.l - M - 8, y + 11, `/ ${total}`, { taille: 10, gras: true, couleur: C.accent, ancre: 'fin' }); }
    y += total ? 30 : 24;
    // Compétences travaillées, avec 4 cases de degré.
    if (comps.length) {
      const blocs = comps.map(a => d.couper(a.texte, W - 150, 9));
      const h = 22 + blocs.reduce((s, l) => s + l.length * 11.5 + 5, 0);
      d.rect(M, y, W, h, { fond: C.teinte, trait: C.bord, rayon: 5 });
      d.texte(M + 10, y + 14, 'COMPÉTENCES TRAVAILLÉES', { taille: 7.5, gras: true, couleur: C.gris });
      d.texte(d.l - M - 80, y + 14, 'DEGRÉ', { taille: 7.5, gras: true, couleur: C.gris, ancre: 'fin' });
      for (let k = 0; k < 4; k++) d.texte(d.l - M - 69 + k * 17, y + 14, String(k + 1), { taille: 7.5, gras: true, couleur: C.gris, ancre: 'milieu' });
      let yy = y + 22;
      comps.forEach((a, i) => {
        d.texte(M + 10, yy + 9, a.code, { taille: 8.5, gras: true, couleur: C.accent });
        blocs[i].forEach((l, k) => d.texte(M + 46, yy + 9 + k * 11.5, l, { taille: 9, couleur: C.texte }));
        for (let k = 0; k < 4; k++) d.rect(d.l - M - 74 + k * 17, yy + 1, 10, 10, { fond: '#ffffff', trait: C.gris, ep: 0.6, rayon: 1.5 });
        yy += blocs[i].length * 11.5 + 5;
      });
      y += h + 12;
    }
    if (ct.contexte) { paragraphe(ct.contexte, 10.5, { couleur: C.texte }); y += 8; }
    let nd = 0, nq = 0;
    for (const el of ct.elements) {
      if (el.partie) titrePartie(el.partie);
      else if (el.criteres) {
        // Critères de réussite : « Je réussis si… », une case + / – par critère.
        const ls = el.criteres.lignes.map(c => d.couper(c, W - 70, 8.5)), h = 24 + ls.reduce((s, l) => s + l.length * 10.5 + 3, 0);
        place(h);
        d.rect(M, y, W, h, { fond: C.exemple, trait: C.bordExemple, rayon: 4 });
        d.texte(M + 10, y + 13, d.tenir(`CRITÈRES DE RÉUSSITE — ${el.criteres.titre.toUpperCase()} · JE RÉUSSIS SI…`, W - 60, 7.5, true), { taille: 7.5, gras: true, couleur: C.gris });
        d.texte(d.l - M - 12, y + 13, '+ / –', { taille: 7.5, gras: true, couleur: C.gris, ancre: 'fin' });
        let yy = y + 22;
        ls.forEach(l => { l.forEach((t, k) => d.texte(M + 10, yy + 8 + k * 10.5, t, { taille: 8.5, couleur: C.texte })); d.rect(d.l - M - 30, yy, 18, 10, { fond: '#ffffff', trait: C.gris, ep: 0.5, rayon: 1.5 }); yy += l.length * 10.5 + 3; });
        y += h + 10;
      } else if (el.doc) {
        nd++;
        const bloc = el.doc, titreDoc = `Document ${nd} — ${bloc.titre}`, lt = d.couper(titreDoc, W - 20, 9.5, true);
        const h = 10 + lt.length * 12 + 6 + hauteurBlocSci(d, bloc, W - 20) + 10;
        place(Math.min(h, BAS - 60));
        d.rect(M, y, W, h, { fond: '#ffffff', trait: C.bord, rayon: 5 });
        lt.forEach((l, k) => d.texte(M + 10, y + 18 + k * 12, l, { taille: 9.5, gras: true, couleur: C.accent }));
        dessinerBlocSci(d, bloc, M + 10, y + 12 + lt.length * 12 + 6, W - 20, false);
        y += h + 10;
      } else if (el.q) {
        nq++;
        const q = el.q, lq = couperSci(d, q.texte, W - (q.points ? 78 : 30), 10.5, true);
        const aideL = guide && q.aide ? d.couper(`Coup de pouce : ${q.aide}`, W - 50, 9) : [];
        const hBloc = q.bloc ? hauteurBlocSci(d, q.bloc, W - 30) + 8 : 0;
        place(lq.length * 14 + (aideL.length ? aideL.length * 12 + 14 : 0) + Math.min(hBloc, 260) + Math.min(q.lignes, 2) * 19 + 8);
        pastilleQ(nq, y);
        if (q.points) d.texte(d.l - M, y + 11, `…… / ${q.points}`, { taille: 9.5, gras: true, couleur: C.gris, ancre: 'fin' });
        lq.forEach((l, k) => texteSci(d, M + 28, y + 11 + k * 14, l, { taille: 10.5, gras: true, couleur: C.texte }));
        y += lq.length * 14 + 4;
        if (aideL.length) {
          const h = aideL.length * 12 + 9;
          d.rect(M + 28, y, W - 28, h, { fond: C.guide, trait: C.bordGuide, rayon: 4 });
          aideL.forEach((l, k) => d.texte(M + 36, y + 12 + k * 12, l, { taille: 9, couleur: C.textGuide }));
          y += h + 6;
        }
        if (q.bloc) { place(hBloc); dessinerBlocSci(d, q.bloc, M + 28, y + 2, W - 28, false); y += hBloc; }
        for (let k = 0; k < q.lignes; k++) { place(19); y += 19; d.ligne(M + 28, y, d.l - M, y, { trait: '#c9d3cf', ep: 0.5, tirets: [1.5, 2.5] }); }
        y += 12;
      }
    }
  });

  // Corrigé : une partie par version, à la fin.
  if (corrige) contenus.forEach((ct, iv) => {
    const lettre = versions > 1 ? LETTRES_VERSIONS[iv] : '';
    suite = `Corrigé${lettre ? ` — version ${lettre}` : ''} (suite)`;
    bandeau(`Corrigé${lettre ? ` · version ${lettre}` : ''} · réservé à l’enseignant`, lettre, '#3c5a52');
    let nq = 0;
    for (const el of ct.elements) {
      if (el.partie) titrePartie(el.partie);
      if (!el.q) continue;
      nq++;
      const q = el.q, lq = couperSci(d, `${q.texte}${q.points ? ` (${q.points} point${q.points > 1 ? 's' : ''})` : ''}`, W - 30, 9.5), lr = q.reponse ? couperSci(d, q.reponse, W - 30, 10.5, true) : [];
      const hBloc = q.bloc ? hauteurBlocSci(d, q.bloc, W - 30) + 8 : 0;
      place(lq.length * 12.5 + Math.min(lr.length, 3) * 14 + Math.min(hBloc, 260) + 10);
      pastilleQ(nq, y);
      lq.forEach((l, k) => texteSci(d, M + 28, y + 10 + k * 12.5, l, { taille: 9.5, couleur: C.gris }));
      y += lq.length * 12.5 + 5;
      if (q.bloc) { place(hBloc); dessinerBlocSci(d, q.bloc, M + 28, y + 2, W - 28, true); y += hBloc; }
      for (const l of lr) { place(14); texteSci(d, M + 28, y + 10.5, l, { taille: 10.5, gras: true, couleur: C.accent }); y += 14; }
      y += 10;
    }
    // Évaluation : grille de compétences (ce qui est attendu, degrés 1 à 4).
    if (ct.grille?.length) {
      const ls = ct.grille.map(([, t]) => d.couper(t, W - 150, 9.5)), h = 40 + ls.reduce((s, l) => s + l.length * 12 + 8, 0);
      place(h + 30);
      titrePartie('Grille de compétences');
      d.rect(M, y, W, h, { fond: C.teinte, trait: C.bord, rayon: 5 });
      d.texte(M + 10, y + 14, 'COMPÉTENCE ET CE QUI EST ATTENDU', { taille: 7.5, gras: true, couleur: C.gris });
      for (let k = 0; k < 4; k++) d.texte(d.l - M - 69 + k * 17, y + 14, String(k + 1), { taille: 7.5, gras: true, couleur: C.gris, ancre: 'milieu' });
      let yy = y + 24;
      ct.grille.forEach(([code], i) => {
        d.texte(M + 10, yy + 9, code, { taille: 9, gras: true, couleur: C.accent });
        ls[i].forEach((l, k) => d.texte(M + 50, yy + 9 + k * 12, l, { taille: 9.5, couleur: C.texte }));
        for (let k = 0; k < 4; k++) d.rect(d.l - M - 74 + k * 17, yy + 1, 10, 10, { fond: '#ffffff', trait: C.gris, ep: 0.6, rayon: 1.5 });
        yy += ls[i].length * 12 + 8;
      });
      d.texte(M + 10, y + h - 8, 'Degrés : 1 maîtrise insuffisante · 2 maîtrise fragile · 3 maîtrise satisfaisante · 4 très bonne maîtrise.', { taille: 8, couleur: C.gris });
      y += h + 10;
    }
  });

  // Source et pied de chaque page.
  const src = texteSourcesSci(r), n = d.pages.length;
  for (let p = 0; p < n; p++) {
    d.allerPage(p);
    d.ligne(M, d.h - 32, d.l - M, d.h - 32, { trait: C.bord, ep: 0.6 });
    d.texte(M, d.h - 20, d.tenir(src || 'Carnet · banque de ressources', W - 50, 7), { taille: 7, couleur: C.gris });
    if (n > 1) d.texte(d.l - M, d.h - 20, `${p + 1} / ${n}`, { taille: 7.5, couleur: C.gris, ancre: 'fin' });
  }
  return d;
}

/* ---------- Fiche de l'activité (enseignant) ---------- */

function dessinerActiviteSci(r) {
  const C = COULEURS_SCI, d = DessinPdf({ ...PAGE_A4_PORTRAIT, titre: r.titre }), M = 40, W = d.l - 2 * M, BAS = d.h - 50;
  const theme = THEMES_SCI[r.discipline]?.[r.niveau]?.[r.theme] || '';
  const [sorteNom] = SORTES_SCI[r.sorte] || SORTES_SCI.seance;
  let y = 0;
  const nouvellePage = () => { d.nouvellePage(); d.rect(0, 0, d.l, 6, { fond: C.accent }); d.texte(M, 30, d.tenir(`${r.titre} (suite)`, W, 9, true), { taille: 9, gras: true, couleur: C.gris }); y = 52; };
  const place = h => { if (y + h > BAS) nouvellePage(); };
  const titreSection = (t, suite = 40) => { place(26 + suite); d.rect(M, y, 4, 15, { fond: C.accent }); d.texte(M + 11, y + 12, t, { taille: 13, gras: true, couleur: C.accent }); y += 25; };

  const lignesTitre = d.couper(r.titre, W, 20, true).slice(0, 3), hB = 46 + lignesTitre.length * 24;
  d.rect(0, 0, d.l, hB, { fond: C.accent });
  d.texte(M, 28, `FICHE DE L’ACTIVITÉ · ${(DISCIPLINES[r.discipline]?.nom || '').toUpperCase()} · ${NOMS_NIVEAUX_SCI[r.niveau].toUpperCase()}`, { taille: 8.5, gras: true, couleur: C.clair });
  lignesTitre.forEach((l, i) => d.texte(M, 55 + i * 24, l, { taille: 20, gras: true, couleur: '#ffffff' }));
  y = hB + 16;
  const infos = [['Type', sorteNom], ['Durée', r.duree || '—'], ['Thème', theme || '—']], pw = (W - 20) / 3;
  infos.forEach(([k, v], i) => {
    const x = M + i * (pw + 10);
    d.rect(x, y, pw, 46, { fond: C.teinte, trait: C.bord, rayon: 6 });
    d.texte(x + 12, y + 17, k.toUpperCase(), { taille: 7.5, gras: true, couleur: C.gris });
    d.texte(x + 12, y + 35, d.tenir(v, pw - 24, 11, true), { taille: 11, gras: true, couleur: C.texte });
  });
  y += 66;
  if (r.resume) { titreSection('En bref'); for (const l of d.couper(r.resume, W, 11.5)) { place(16); d.texte(M, y + 11, l, { taille: 11.5, couleur: C.texte }); y += 16; } y += 12; }
  const prog = (r.thematiques || []).map(code => elementProgSci(r.discipline, r.niveau, code)).filter(Boolean);
  if (prog.length) {
    titreSection('Dans le programme');
    for (const p of prog) { const ls = d.couper(`${p.partie.titre} : ${p.titre}`, W - 18, 10.5); place(ls.length * 14); d.rect(M + 2, y + 4, 6, 6, { fond: C.accent, rayon: 1.5 }); ls.forEach((l, i) => d.texte(M + 16, y + 11 + i * 14, l, { taille: 10.5, couleur: C.texte })); y += ls.length * 14 + 3; }
    y += 12;
  }
  const comps = r.competences.map(code => competenceSci(r.niveau, code)).filter(Boolean);
  if (comps.length) {
    const blocs = comps.map(a => d.couper(a.texte, W - 70, 10.5)), h = blocs.reduce((s, l) => s + l.length * 14 + 8, 0) + 14;
    titreSection('L’élève travaille…', h);
    d.rect(M, y, W, h, { fond: C.teinte, trait: C.bord, rayon: 6 });
    let yy = y + 11;
    comps.forEach((a, i) => { d.texte(M + 12, yy + 10, a.code, { taille: 9.5, gras: true, couleur: C.accent }); blocs[i].forEach((l, k) => d.texte(M + 56, yy + 10 + k * 14, l, { taille: 10.5, couleur: C.texte })); yy += blocs[i].length * 14 + 8; });
    y += h + 14;
  }
  const materiel = listeRes(r.materiel);
  if (materiel.length) {
    titreSection('Matériel');
    for (const m of materiel) { const ls = d.couper(m, W - 18, 11); place(ls.length * 15); d.rect(M + 2, y + 4, 6, 6, { fond: C.accent, rayon: 1.5 }); ls.forEach((l, i) => d.texte(M + 16, y + 11 + i * 15, l, { taille: 11, couleur: C.texte })); y += ls.length * 15 + 3; }
    y += 12;
  }
  const etapes = listeRes(r.deroule);
  if (etapes.length) {
    titreSection('Déroulement');
    etapes.forEach((e, i) => {
      const ls = d.couper(e, W - 34, 11), h = Math.max(24, ls.length * 15 + 9);
      place(h);
      if (i < etapes.length - 1) d.ligne(M + 11, y + 22, M + 11, y + h + 2, { trait: C.bord, ep: 1.5 });
      d.cercle(M + 11, y + 10, 10, { fond: C.accent });
      d.texte(M + 11, y + 14, String(i + 1), { taille: 10.5, gras: true, couleur: '#ffffff', ancre: 'milieu' });
      ls.forEach((l, k) => d.texte(M + 32, y + 14 + k * 15, l, { taille: 11, couleur: C.texte }));
      y += h;
    });
    y += 12;
  }
  const variantes = listeRes(r.variantes);
  if (variantes.length) {
    const blocs = variantes.map(v => d.couper(v, W - 36, 10.5)), h = blocs.reduce((s, l) => s + l.length * 14 + 5, 0) + 18;
    titreSection('Variantes et différenciation', h);
    d.rect(M, y, W, h, { fond: C.variante, trait: C.bordVariante, rayon: 6 });
    let yy = y + 12;
    for (const ls of blocs) { d.texte(M + 14, yy + 9, '•', { taille: 11, gras: true, couleur: '#a5761b' }); ls.forEach((l, i) => d.texte(M + 26, yy + 9 + i * 14, l, { taille: 10.5, couleur: C.texte })); yy += ls.length * 14 + 5; }
    y += h + 14;
  }
  // Les questions du sujet (exemple fixe).
  const gen = GENERATEURS_SCIENCES[r.sujet?.gen];
  if (gen) {
    const qs = gen.fabriquer(hasardRes(20261128)).elements.filter(el => el.q).map(el => `${el.q.texte}${el.q.points ? ` (${el.q.points} pt${el.q.points > 1 ? "s" : ""})` : ""}`);
    const blocs = qs.map(q => couperSci(d, q, W - 40, 10)), h = blocs.reduce((s, l) => s + l.length * 13 + 5, 0) + 34;
    titreSection('Les questions du sujet élève', Math.min(h, 200));
    place(Math.min(h, 300));
    d.rect(M, y, W, h, { fond: C.exemple, trait: C.bordExemple, rayon: 6 });
    let yy = y + 14;
    blocs.forEach((ls, i) => { d.texte(M + 14, yy + 9, `${i + 1}.`, { taille: 10, gras: true, couleur: C.accent }); ls.forEach((l, k) => texteSci(d, M + 32, yy + 9 + k * 13, l, { taille: 10, couleur: C.texte })); yy += ls.length * 13 + 5; });
    d.texte(M + 14, yy + 8, d.tenir('« Préparer le sujet » tire de nouvelles données à chaque fois (jusqu’à 4 versions), avec le corrigé et une version guidée.', W - 28, 8.5), { taille: 8.5, couleur: C.gris });
    y += h + 14;
  }
  const src = texteSourcesSci(r);
  if (src) {
    const ls = d.couper(src, W, 8.5);
    if (y + ls.length * 11 + 11 > d.h - 38) nouvellePage();
    ls.forEach((l, i) => d.texte(M, y + i * 11, l, { taille: 8.5, couleur: C.gris }));
  }
  const n = d.pages.length;
  for (let p = 0; p < n; p++) {
    d.allerPage(p);
    d.ligne(M, d.h - 32, d.l - M, d.h - 32, { trait: C.bord, ep: 0.6 });
    d.texte(M, d.h - 20, `Carnet · ${DISCIPLINES[r.discipline]?.nom || ''} · banque de ressources`, { taille: 7.5, couleur: C.gris });
    if (n > 1) d.texte(d.l - M, d.h - 20, `${p + 1} / ${n}`, { taille: 7.5, couleur: C.gris, ancre: 'fin' });
  }
  return d;
}

async function apercuActiviteSci(r) {
  if (!r) return;
  const dessin = dessinerActiviteSci(r), pages = dessin.pages.map((_, i) => dessin.versSvg(i)), nom = r.titre.replace(/[\\/:*?"<>|]/g, '');
  const { d } = ouvrirModale('Fiche de l’activité',
    `<p class="aide">La fiche pour l’enseignant : compétences, déroulement, variantes, questions du sujet et source.</p><div class="apercu-pdf">${pages.map(s => `<div class="feuille-pdf">${s}</div>`).join('')}</div>`,
    `<button type="button" class="primaire" data-pdf>${iconeEcole('telecharger')}Télécharger le PDF</button><button type="button" data-imprimer>${iconeEcole('imprimer')}Imprimer</button><span class="espace"></span><button type="button" data-fermer autofocus>Fermer</button>`,
    'modale-large modale-apercu-pdf');
  iconeTitreModale?.(d, 'regarder');
  d.addEventListener('click', e => {
    if (e.target.closest('[data-pdf]')) lancer(async () => { telechargerBlob(new Blob([await dessin.versPdf()], { type: 'application/pdf' }), `${nom}.pdf`); toast('PDF enregistré dans tes téléchargements', 'ok'); });
    if (e.target.closest('[data-imprimer]')) imprimerZoneEcole(`<div class="impression-pdf">${pages.join('')}</div>`, nom);
  });
}
