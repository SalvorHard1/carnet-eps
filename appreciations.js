'use strict';
// Appréciations de fin de période (onglet Notes › ✍ Appréciations, et fiche élève des Notes).
// Tout est fait PAR L'APPLI, sur l'appareil, à partir du carnet : rien n'est envoyé nulle part.
//  1. Analyse : pour chaque rubrique (attitude, compétences, motricité, méthodologie, comportement, progression),
//     un niveau de 1 à 4 est calculé à partir des notes, des degrés de maîtrise, des leçons (présence, données
//     relevées) et des mots-clés des observations du prof. Chaque niveau dit d'où il vient.
//  2. Rédaction : des phrases toutes faites, choisies selon le niveau, le ton et le style réglés, assemblées
//     dans l'ordre des rubriques, sans dépasser la longueur maximale.
// Le prof peut changer chaque niveau d'un toucher, demander une autre formulation, ou réécrire le texte.
// Ce qu'il change est gardé dans le carnet (collection `suivis`, donc chiffré sur la clé avec le reste).
// (Fichier chargé avant app.js : il n'utilise les outils d'app.js qu'au moment des appels.)

const RUBRIQUES_APPR = {
  attitude: { nom: 'Attitude', aide: 'engagement, investissement, présence' },
  competences: { nom: 'Compétences', aide: 'degrés de maîtrise' },
  moteur: { nom: 'Motricité', aide: 'performances, notes' },
  methodo: { nom: 'Méthodologie', aide: 'rôles, organisation, sécurité' },
  comportement: { nom: 'Comportement', aide: 'respect des règles et des autres' },
  progression: { nom: 'Progression', aide: 'évolution sur la période' },
  objectif: { nom: 'Objectif', aide: 'piste pour la suite' },
};
const TONS_APPR = { bienveillant: 'Bienveillant', neutre: 'Neutre', exigeant: 'Exigeant' };
// Adresse : à la 3e personne, ou en vouvoyant l'élève (texte rédigé à la 3e personne puis transformé, voir vouvoyerAppr).
const ADRESSES_APPR = { il: '3e personne', vous: 'Vouvoiement' };
const STYLES_APPR = { phrases: 'Phrases (« Léa s’investit… Elle… »)', telegraphique: 'Télégraphique (« Investissement sérieux. »)' };
// Style « Liées » (phrases reliées) : en EPS, rédigé à part (redigerLieesAppr, ses phrases parlent de capacités
// motrices) ; à l'école, les phrases de l'école reliées entre elles (redigerAppr › lier). Pas en SVT ni en PC.
const stylesAppr = () => (!profil().appreciations ? { ...STYLES_APPR, liees: 'Liées (« Volontaire et appliquée, Léa s’appuie sur… »)' }
  : profil().appreciations.portrait ? { ...STYLES_APPR, liees: 'Liées (« Consciencieuse et curieuse, Léa réussit… »)' } : STYLES_APPR);
const NOMS_NIV_APPR = { 0: 'non mentionné', 1: 'insuffisant', 2: 'fragile', 3: 'satisfaisant', 4: 'très bien' };
const NOMS_NIV_PROG = { 0: 'non mentionnée', 1: 'en baisse', 2: 'stable', 3: 'en progrès', 4: 'nets progrès' };
const idAppr = (eleveId, periode) => idSuivi(eleveId, 'appréciation ' + periode);
const estSuiviAppr = s => /^appréciation /i.test(s.apsa || '');
// Selon la discipline (discipline.js) : noms des rubriques, phrases et objectifs propres (ex. en SVT, « motricité » → « connaissances »).
const rubriqueAppr = k => ({ ...RUBRIQUES_APPR[k], ...(profil().appreciations?.noms?.[k] || {}) });
// (Phrases propres à la discipline : remplacent celles de l'EPS niveau par niveau ; les niveaux non redéfinis restent communs.)
// (Phrases en plus, phrasesEnPlus : ajoutées aux listes du niveau, ton par ton : plus de choix pour « Autre formulation ».)
// Deux listes de phrases mises bout à bout ; une liste unique (niveaux 3 et 4) vaut pour les trois tons.
function concatAppr(a, b) {
  if (!b) return a;
  if (!a) return b;
  if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
  const ton = (x, t) => (Array.isArray(x) ? x : x[t] || []);
  return Object.fromEntries(['b', 'n', 'x'].map(t => [t, [...ton(a, t), ...ton(b, t)]]));
}
const phrasesAppr = () => {
  const propres = profil().appreciations?.phrases || {}, plus = profil().appreciations?.phrasesEnPlus || {};
  return Object.fromEntries(Object.keys({ ...PHRASES_APPR, ...propres }).map(k => {
    const niv = { ...PHRASES_APPR[k], ...(propres[k] || {}) };
    for (const [n, x] of Object.entries(plus[k] || {})) niv[n] = { p: concatAppr(niv[n]?.p, x.p), t: concatAppr(niv[n]?.t, x.t) };
    return [k, niv];
  }));
};
// L'activité (ou le thème) au milieu d'une phrase : « en badminton », « en génétique », « sur le corps humain et la santé ».
// Rien si le nom ne se glisse pas dans une phrase (trop long, virgule, « À la recherche… ») : la phrase reste juste sans lui.
function activiteDansPhrase(nom) {
  const n = String(nom || '').replace(/\s+/g, ' ').trim();
  // (École : la matière arrive déjà en phrase, « en français », « dans « Questionner le monde » » : voir analyserAppr.)
  if (profil().ecole && /^(en|dans) /.test(n)) return ' ' + n.replace(/« /g, '« ').replace(/ »/g, ' »');
  if (!n || estActiviteAutre(n) || n.length > 45 || /[,;:()]/.test(n)) return '';
  if (profil().activiteDansPhrase === false) return ''; // (Anglais : l'axe culturel ne se cite pas, « en pays et paysages »)
  const art = /^(le|la|les)\s+(.+)$/i.exec(n) || /^(l[’'])\s*(.+)$/i.exec(n);
  if (art) return ` sur ${art[1].toLocaleLowerCase('fr')}${/[’']$/.test(art[1]) ? '' : ' '}${art[2]}`;
  if (/^(à|au|aux|de|du|des|un|une)\s/i.test(n)) return '';
  return ' en ' + n[0].toLocaleLowerCase('fr') + n.slice(1);
}
const objectifsAppr = () => {
  const o = { ...OBJECTIFS_APPR, ...(profil().appreciations?.objectifs || {}) };
  for (const [k, l] of Object.entries(profil().appreciations?.objectifsEnPlus || {})) o[k] = [...new Set([...(o[k] || []), ...l])];
  return o;
};

// École : portrait de l'élève (pastilles de la fiche : qualités, points d'attention, situations ; discipline.js).
// Gardé dans l'appréciation de la période ; une période sans portrait reprend celui de la dernière période qui en a un.
const portraitProfil = () => profil().appreciations?.portrait || null;
function portraitAppr(eleveId, periode) {
  const P = portraitProfil();
  if (!P) return [];
  // (Pastilles d'avant le rangement par thème : remplacées par celle qui les reprend, ou retirées ; voir discipline.js › anciennes.)
  const migrer = ids => [...new Set(ids.map(x => (P.anciennes && x in P.anciennes ? P.anciennes[x] : x)).filter(Boolean))];
  const lire = p => Donnees.get('suivis', idAppr(eleveId, p))?.portrait;
  if (Array.isArray(lire(periode))) return migrer(lire(periode));
  const ps = periodesAnnee(), k = periode === 'annee' ? ps.length : ps.findIndex(p => p.id === periode);
  for (let i = k - 1; i >= 0; i--) { const x = lire(ps[i].id); if (Array.isArray(x)) return migrer(x); }
  // (Rien avant : le portrait choisi pour toute l'année.)
  return migrer((periode !== 'annee' && lire('annee')) || []);
}
// Les pastilles choisies, par groupe (dans l'ordre de discipline.js).
function choixPortrait(portrait) {
  const P = portraitProfil() || {};
  return Object.fromEntries(['qualites', 'attention', 'situations'].map(g => [g, (P[g] || []).filter(x => portrait.includes(x.id))]));
}
// Nom d'un morceau laissé de côté faute de place (« Faute de place, laissé de côté : … »).
function nomMorceauAppr(k) {
  if (k === 'bilan') return 'bilan';
  if (k === 'voix') return 'mot de fin';
  if (k === 'fetes') return 'souhaits de fêtes';
  if (k.startsWith('lien-')) return 'lien avec la période précédente';
  if (k.startsWith('perso-')) return 'ta phrase';
  const P = portraitProfil(), id = k.replace(/^[a-z]+-/, '');
  if (P && /^(portrait|attention|situation)-/.test(k)) return ([...P.qualites, ...P.attention, ...P.situations].find(x => x.id === id)?.nom || id).toLocaleLowerCase('fr');
  return (rubriqueAppr(k).nom || k).toLocaleLowerCase('fr');
}

/* ---------- École : l'appli apprend des corrections de l'enseignant (profil().appreciations.apprendre) ----------
   Quand l'enseignant réécrit une appréciation, la proposition de départ est gardée (champ `base` de l'appréciation).
   En comparant les deux, l'appli retient, sans rien envoyer :
   - les mots ou tournures qu'il remplace (« de bons acquis » → « de bonnes connaissances ») : chez deux élèves au moins,
     le remplacement est fait dans toutes les propositions ; chez un élève, dans les siennes seulement ;
   - les phrases qu'il ajoute pour un élève (« Elle adore les sciences. ») : reproposées en pastilles sur sa carte,
     aux autres périodes (« Tes phrases »). */
const motsBrutsAppr = t => String(t || '').split(/\s+/).filter(Boolean);
// Différences mot à mot (plus longue sous-suite commune) : [{ de: [...], vers: [...] }], les morceaux changés.
function diffMotsAppr(avant, apres) {
  const a = motsBrutsAppr(avant), b = motsBrutsAppr(apres), n = a.length, m = b.length;
  if (n * m > 40000) return [];
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const morceaux = [];
  let i = 0, j = 0, de = [], vers = [], dernier = null;
  // (avant / apres : mots inchangés autour du morceau, pour apprendre un mot retiré ou ajouté : « bon courage » → « courage ».)
  const fermer = () => {
    if (de.length || vers.length) morceaux.push({ de, vers, avant: dernier, apres: i < n && j < m && a[i] === b[j] ? a[i] : null });
    de = []; vers = [];
  };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { fermer(); dernier = a[i]; i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) vers.push(b[j++]);
    else de.push(a[i++]);
  }
  fermer();
  return morceaux;
}
const decouperPhrasesAppr = t => String(t || '').split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
// Deux phrases proches (même idée reformulée) : au moins la moitié de leurs mots en commun.
const prochesAppr = (x, y) => {
  const m = s => new Set(motsBrutsAppr(s.toLocaleLowerCase('fr')).map(w => w.replace(/[^\p{L}’'-]/gu, '')).filter(w => w.length > 2));
  const a = m(x), b = m(y);
  if (!a.size || !b.size) return false;
  let c = 0;
  for (const w of a) if (b.has(w)) c++;
  return c / Math.min(a.size, b.size) >= 0.5;
};
// (Mots à ne jamais apprendre seuls : une correction de il / elle ou d'accord est une erreur de sexe, pas un style.)
const MOTS_NEUTRES_APPR = new Set(['il', 'elle', 'lui', 'le', 'la', 'les', 'un', 'une', 'son', 'sa', 'ses', 'de', 'du', 'des', 'et', 'à', 'en', 'je', 'l’', 'j’']);
// (x.correction : texte réécrit puis remplacé par « Actualiser toutes » ; gardé pour que l'appli n'oublie pas ce qu'elle en a appris.)
const correctionAppr = x => (x.texte && x.base && x.texte !== x.base ? x : x.correction?.texte ? { ...x, ...x.correction } : null);
const correctionsAppr = () => Donnees.liste('suivis', x => estSuiviAppr(x) && !!correctionAppr(x)).map(correctionAppr);
let cacheApprisAppr = { cle: null, val: null };
// { tous: [{ de, vers, cle, n }] (vus chez deux élèves au moins), parEleve: Map(eleveId → [{ de, vers, cle }]) }
function apprisAppr() {
  const cle = Donnees.meta().modifieLe + '|' + disciplineActive();
  if (cacheApprisAppr.cle === cle) return cacheApprisAppr.val;
  const vus = new Map(), parEleve = new Map();
  const net = l => l.join(' ').replace(/^[«"(]+/, '').replace(/[.,;:!?»")]+$/, '').trim();
  for (const s of correctionsAppr()) {
    const el = Donnees.get('eleves', s.eleveId);
    if (!el) continue;
    const noms = [el.prenom, el.nom, ...String(el.prenom || '').split(/[\s-]+/)].filter(x => x && x.length > 1);
    for (const h of diffMotsAppr(s.base, s.texte)) {
      // (Jusqu'à 4 mots remplacés ; un morceau seulement retiré peut aller jusqu'à 8 mots : « pour se poser en cours ».)
      if ((!h.de.length && !h.vers.length) || h.de.length > (h.vers.length ? 4 : 8) || h.vers.length > 4) continue;
      let hDe = h.de, hVers = h.vers;
      // Mot retiré ou ajouté : appris avec le mot inchangé qui suit (sinon celui qui précède), jamais seul
      // (« bon » retiré partout abîmerait « de bons résultats »).
      if (!hDe.length || !hVers.length) {
        const mot = x => x && /\p{L}/u.test(x);
        if (mot(h.apres)) { hDe = [...hDe, h.apres]; hVers = [...hVers, h.apres]; }
        else if (mot(h.avant)) { hDe = [h.avant, ...hDe]; hVers = [h.avant, ...hVers]; }
        else continue;
      }
      const de = net(hDe), vers = net(hVers), bas = x => x.toLocaleLowerCase('fr');
      if (!de || !vers || de === vers || bas(de).startsWith(bas(vers)) || bas(vers).startsWith(bas(de))) continue;
      if ([de, vers].some(x => MOTS_NEUTRES_APPR.has(bas(x)) || noms.some(nm => x.includes(nm)))) continue;
      const k = de + ' → ' + vers;
      if (!vus.has(k)) vus.set(k, { de, vers, cle: k, eleves: new Set() });
      vus.get(k).eleves.add(el.id);
      if (!parEleve.has(el.id)) parEleve.set(el.id, []);
      if (!parEleve.get(el.id).some(x => x.cle === k)) parEleve.get(el.id).push({ de, vers, cle: k });
    }
  }
  const tous = [...vus.values()].filter(x => x.eleves.size >= 2).map(({ de, vers, cle: k, eleves }) => ({ de, vers, cle: k, n: eleves.size })).sort((x, y) => y.n - x.n);
  // (Vu chez un seul élève : appliqué à ses propositions seulement, à toutes dès un 2e élève.)
  const attente = [...vus.values()].filter(x => x.eleves.size === 1).map(({ de, vers, cle: k }) => ({ de, vers, cle: k }));
  cacheApprisAppr = { cle, val: { tous, parEleve, attente } };
  return cacheApprisAppr.val;
}
// Toutes les disciplines apprennent (l'École l'a eu d'abord : profil().appreciations.apprendre).
const apprendAppr = () => profil().appreciations?.apprendre ?? true;

/* ---------- Tes habitudes : tournures gardées, tournures retirées (style « Liées », v1.73) ----------
   Chaque phrase proposée garde la clé de son modèle (voir redigerLieesAppr › marquer). L'appli retient, sans rien envoyer :
   - les tournures que tu UTILISES : quand tu copies une appréciation (📋 Copier, Copier toutes, Reporter sur École
     Directe), les modèles de ses phrases sont notés dans l'appréciation (champ `utilise`, un par élève et par période) ;
     un modèle gardé chez deux élèves au moins, toutes classes confondues, passe en tête de « 🎲 Autre formulation » ;
   - les tournures que tu RETIRES : quand tu réécris le texte, une phrase proposée dont il ne reste presque rien (ou un
     objectif effacé de la fin : « Je compte sur lui pour se poser en cours » → « Je compte sur lui ») est écartée
     chez cet élève, puis partout dès un 2e élève. (Un texte réécrit entièrement ne compte pas : rien n'a été gardé.) */
const motsCleAppr = t => String(t || '').toLocaleLowerCase('fr').replace(/[^\p{L}’'-]+/gu, ' ').split(' ').map(w => w.replace(/^[a-zà-ÿ]?[’']/, '')).filter(w => w.length > 2);
// Part des mots d'un morceau encore présents dans le texte (0 à 1).
function resteAppr(morceau, texte) {
  const m = motsCleAppr(morceau), t = new Set(motsCleAppr(texte));
  return m.length ? m.filter(w => t.has(w)).length / m.length : 1;
}
const normMotsAppr = t => ' ' + motsCleAppr(t).join(' ') + ' ';
// Clés des modèles retirés par l'enseignant dans une appréciation réécrite.
function rejetsCorrectionAppr(s) {
  const pieces = Array.isArray(s.baseModeles) ? s.baseModeles : [];
  if (!pieces.length || !pieces.some(p => resteAppr(p.t, s.texte) >= 0.5)) return [];
  const rejets = [];
  for (const p of pieces) {
    if (resteAppr(p.t, s.texte) < 0.5) rejets.push(...p.k.filter(k => !k.startsWith('B:')).map(k => [k, p.t]));
    else for (const k of p.k.filter(x => x.startsWith('B:'))) if (!normMotsAppr(s.texte).includes(normMotsAppr(k.slice(2)))) rejets.push([k, k.slice(2)]);
  }
  return rejets;
}
let cachePrefsAppr = { cle: null, val: null };
// → { compte: Map(clé → nombre d'appréciations utilisées), total, rejets: Map(clé → { eleves: Set, ex: exemple }) }
function preferencesAppr() {
  const cle = Donnees.meta().modifieLe + '|' + disciplineActive();
  if (cachePrefsAppr.cle === cle) return cachePrefsAppr.val;
  const compte = new Map(), rejets = new Map();
  let total = 0;
  if (apprendAppr()) {
    for (const s of Donnees.liste('suivis', x => estSuiviAppr(x) && Array.isArray(x.utilise) && x.utilise.length)) {
      total++;
      for (const k of new Set(s.utilise)) compte.set(k, (compte.get(k) || 0) + 1);
    }
    for (const s of correctionsAppr()) for (const [k, ex] of rejetsCorrectionAppr(s)) {
      if (!rejets.has(k)) rejets.set(k, { eleves: new Set(), ex });
      rejets.get(k).eleves.add(s.eleveId);
    }
  }
  cachePrefsAppr = { cle, val: { compte, total, rejets } };
  return cachePrefsAppr.val;
}
// Appréciation copiée ou reportée : les modèles de ses phrases encore présentes sont notés comme utilisés.
function noterUtiliseAppr(el, periode, eleves, r) {
  if (!apprendAppr() || !el) return;
  const { enreg, propose, manuel, texte } = appreciationEleve(el, periode, eleves, r);
  const pieces = manuel ? (enreg?.baseModeles || []) : (propose.modeles || []);
  const cles = [...new Set(pieces.filter(p => !manuel || resteAppr(p.t, texte) >= 0.5).flatMap(p => p.k))];
  if (cles.length && JSON.stringify(cles) !== JSON.stringify(enreg?.utilise || [])) ecrireAppr(el.id, periode, { utilise: cles });
}
// Remplacements appris, appliqués à une proposition (mots entiers ; aussi avec une majuscule en début de phrase).
// (faits : liste facultative, reçoit les remplacements réellement faits, montrés sous la carte « 🧠 ».)
function appliquerApprisAppr(texte, r, eleveId, faits = null) {
  if (!apprendAppr() || !texte) return texte;
  const { tous, parEleve } = apprisAppr(), oublis = new Set(r.oublis || []);
  const liste = [...(parEleve.get(eleveId) || []), ...tous].filter(x => !oublis.has(x.cle));
  const fait = new Set();
  for (const { de, vers } of liste) {
    if (fait.has(de)) continue;
    fait.add(de);
    const echap = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const maj = s => s[0].toLocaleUpperCase('fr') + s.slice(1), avant = texte;
    texte = texte.replace(new RegExp(`(?<![\\p{L}’'-])${echap(de)}(?![\\p{L}-])`, 'gu'), vers);
    if (de[0] !== maj(de)[0]) texte = texte.replace(new RegExp(`(?<![\\p{L}’'-])${echap(maj(de))}(?![\\p{L}-])`, 'gu'), maj(vers));
    if (faits && texte !== avant) faits.push({ de, vers });
  }
  return texte;
}
// Phrases ajoutées par l'enseignant pour cet élève, aux autres périodes (les plus récentes d'abord, 6 au plus).
function phrasesEleveAppr(eleveId, periode) {
  if (!profil().appreciations?.apprendre) return [];
  const sortie = [];
  for (const s of correctionsAppr().filter(x => x.eleveId === eleveId && x.periode !== periode).sort((x, y) => (y.maj || 0) - (x.maj || 0))) {
    const base = decouperPhrasesAppr(s.base);
    for (const ph of decouperPhrasesAppr(s.texte)) {
      if (ph.length < 12 || ph.length > 200 || base.some(b => b === ph || prochesAppr(b, ph)) || sortie.some(x => prochesAppr(x, ph))) continue;
      sortie.push(ph);
    }
  }
  return sortie.slice(0, 6);
}
// Remplacements appris, dans les réglages : décocher l'un d'eux le fait oublier (r.oublis).
let apprisOuvertAppr = false;
function htmlApprisAppr(r) {
  if (!apprendAppr()) return '';
  const { tous, attente } = apprisAppr(), oublis = new Set(r.oublis || []);
  return `<details class="appris-appr" data-appr-appris ${apprisOuvertAppr ? 'open' : ''}><summary>🧠 Ce que l’appli a appris de tes corrections <small>${tous.length ? tous.length + ' tournure' + (tous.length > 1 ? 's' : '') : 'rien pour l’instant'}</small></summary>
    <p class="aide">Quand tu remplaces ou retires un mot ou une tournure chez au moins deux élèves (« Bon courage ! » → « Courage ! »), l’appli le fait ensuite d’elle-même dans toutes ses propositions (chez un seul élève : pour lui seulement).
      Une phrase que tu supprimes est écartée de la même façon, et les tournures que tu copies ou reportes sur École Directe sont proposées en premier.
      Sous chaque appréciation : 🧠 = corrigée d’après tes corrections, ★ = tournure que tu utilises d’habitude, ✦ = tournure nouvelle pour toi.
      ${profil().appreciations?.apprendre ? 'Les phrases que tu ajoutes pour un élève lui sont reproposées aux autres périodes (« Tes phrases », sur sa carte). ' : ''}Décoche ce qui ne te convient pas : l’appli l’oublie.</p>
    ${tous.map(x => `<label class="case"><input type="checkbox" name="appr-appris" value="${esc(x.cle)}" ${oublis.has(x.cle) ? '' : 'checked'}> « ${esc(x.de)} » → « ${esc(x.vers)} » <span class="aide">(${x.n} élèves)</span></label>`).join('')}
    ${attente.length ? `<p class="aide">À confirmer (vu chez un seul élève, appliqué partout dès que tu le refais chez un autre) : ${attente.slice(0, 12).map(x => `« ${esc(x.de)} » → « ${esc(x.vers)} »`).join(' · ')}${attente.length > 12 ? '…' : ''}</p>` : ''}
    ${htmlHabitudesAppr(oublis)}
  </details>`;
}
// Tournures retirées (écartées des propositions) et tournures habituelles (proposées en premier) : voir preferencesAppr.
function htmlHabitudesAppr(oublis) {
  const { rejets, compte } = preferencesAppr();
  const ecartees = [...rejets.entries()].filter(([, x]) => x.eleves.size >= 2);
  const lisible = k => k.slice(2).replace(/\{([^{}|]*)\|[^{}]*\}/g, '$1').replace(/\{P\}/g, 'Léo').replace(/\{Il\}/g, 'Il').replace(/\{il\}/g, 'il')
    .replace(/\{[Ss]uite\}/g, 'au prochain trimestre').replace(/\{(apsa|ce|duPer)\}/g, '').replace(/\{[^{}]*\}/g, '…').replace(/…+/g, '…').replace(/…\./g, '…');
  const habituelles = [...compte.entries()].filter(([k, n]) => n >= 2 && !k.startsWith('B:')).sort((x, y) => y[1] - x[1]).slice(0, 8);
  return (ecartees.length ? `<p class="aide"><b>Tournures que tu retires</b> (chez deux élèves au moins) : l’appli ne les propose plus. Décoche pour les retrouver.</p>
    ${ecartees.map(([k, x]) => `<label class="case"><input type="checkbox" name="appr-appris" value="${esc('rejet:' + k)}" ${oublis.has('rejet:' + k) ? '' : 'checked'}> écarter « ${esc(k.startsWith('B:') ? k.slice(2) : x.ex)} » <span class="aide">(${x.eleves.size} élèves)</span></label>`).join('')}` : '')
    + (habituelles.length ? `<p class="aide"><b>★ Tes tournures habituelles</b> (proposées en premier, deux fois sur trois) : ${habituelles.map(([k, n]) => `« ${esc(lisible(k))} » (${n})`).join(' · ')}</p>` : '');
}
document.addEventListener('toggle', e => { if (e.target.matches?.('[data-appr-appris]')) apprisOuvertAppr = e.target.open; }, true);

// Indicateur « Apprentissage » (bas de la fenêtre ✍ Appréciations et de la fiche bilan) : ce que l'appli a retenu de tes
// corrections. Le toucher ouvre la liste, dans les réglages des appréciations.
function htmlIndicateurApprisAppr() {
  if (!apprendAppr()) return '';
  const { tous, attente } = apprisAppr(), oublis = new Set(reglage('appreciations').oublis || []);
  // (Tournures retirées chez deux élèves : apprises aussi.)
  const n = tous.filter(x => !oublis.has(x.cle)).length + [...preferencesAppr().rejets.entries()].filter(([k, x]) => x.eleves.size >= 2 && !oublis.has('rejet:' + k)).length;
  const titre = `L’appli apprend de tes corrections : ${n} tournure${n > 1 ? 's' : ''} retenue${n > 1 ? 's' : ''}${attente.length ? `, ${attente.length} à confirmer` : ''}. Toucher pour voir la liste.`;
  return `<button type="button" class="indicateur-appris${n ? ' actif' : ''}" data-appr-apprentissage title="${esc(titre)}">🧠 Apprentissage <b>${n}</b>${attente.length ? `<small>+${attente.length} à confirmer</small>` : ''}</button>`;
}
function majIndicateurApprisAppr(d) {
  const b = d?.querySelector('[data-appr-apprentissage]');
  if (b) b.outerHTML = htmlIndicateurApprisAppr();
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-appr-apprentissage]');
  if (!b) return;
  const m = b.closest('dialog') || document;
  const reglages = m.querySelector('details.reglages-appr, [data-fiche-reglages-appr]');
  if (reglages) reglages.open = true;
  apprisOuvertAppr = true;
  // (Liste redessinée : elle date de l'ouverture de la fenêtre, avant les corrections.)
  m.querySelector('[data-appr-appris]')?.replaceWith(Object.assign(document.createElement('template'), { innerHTML: htmlApprisAppr(reglageAppr()) }).content);
  const liste = m.querySelector('[data-appr-appris]');
  if (liste) { liste.open = true; liste.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
});

/* ---------- Réglages ---------- */

function reglageAppr() {
  const r = reglage('appreciations'), propres = profil().appreciations?.rubriques;
  // École : ses propres rubriques (discipline.js). Un réglage enregistré avant elles (sans « autonomie ») repart
  // de celles cochées d'origine, et de la longueur d'origine de l'école.
  if (propres && !r.ordre.includes('autonomie')) {
    r.ordre = [...propres]; r.actives = [...profil().appreciations.actives]; r.longueur = profil().appreciations.longueur || r.longueur;
  }
  const connues = propres || Object.keys(RUBRIQUES_APPR);
  // Rubriques : toutes présentes une fois, dans l'ordre choisi (les inconnues sont retirées).
  r.ordre = [...new Set([...r.ordre.filter(k => connues.includes(k)), ...connues])];
  r.actives = r.actives.filter(k => connues.includes(k));
  if (!TONS_APPR[r.ton]) r.ton = 'bienveillant';
  if (!ADRESSES_APPR[r.adresse]) r.adresse = 'il';
  if (!stylesAppr()[r.style]) r.style = 'phrases';
  // (EPS et école : « Liées » est mieux écrit. Un carnet resté en « Phrases » y passe une fois ; un choix fait ensuite dans les
  // réglages est gardé — lireReglageAppr pose la marque.)
  if (stylesAppr().liees && !r.stylePasseLiees && r.style === 'phrases') {
    r.style = 'liees'; r.stylePasseLiees = true;
    ecrireReglage('appreciations', { style: 'liees', stylePasseLiees: true });
  }
  // (Anciens défauts, 400 puis 300 caractères : ils passent à 250, la limite d'École Directe ; une autre valeur choisie est gardée.)
  r.longueur = Math.max(80, Math.min(2000, +r.longueur === 400 || +r.longueur === 300 || !+r.longueur ? 250 : +r.longueur));
  return r;
}

function htmlReglageAppr(r) {
  return `
    <label class="bascule-anonyme-appr" title="Pour Parcoursup : le prénom est retiré de toutes les appréciations proposées (et de celles réécrites à la main)">
      <input type="checkbox" name="appr-anonyme" ${r.anonyme ? 'checked' : ''}>
      <span class="texte-bascule-anonyme"><b>Appréciations anonymes</b>
        <small>Pour Parcoursup : sans prénom, « L’élève, sérieuse et impliquée… »</small></span>
      <span class="etat-bascule-anonyme"><span class="si-oui">Activées</span><span class="si-non">Désactivées</span></span></label>
    <p class="aide">Coche les rubriques à aborder, et range-les dans l’ordre voulu (↑ ↓). Si la place manque,
      les dernières rubriques sont laissées de côté (l’objectif est gardé jusqu’au bout).
      Une rubrique décochée n’est jamais mentionnée. Si ce que tu as rempli (observations, mots-clés…) signale une difficulté dans une rubrique cochée, elle passe en priorité (⚠) ; touche-la jusqu’à « non mentionné » pour l’écarter.</p>
    <ol class="rubriques-appr">${r.ordre.map((k, i) => `<li>
      <label class="case"><input type="checkbox" name="appr-${k}" ${r.actives.includes(k) ? 'checked' : ''}>
        <b>${esc(rubriqueAppr(k).nom)}</b> <span class="aide">${esc(rubriqueAppr(k).aide)}</span></label>
      <span class="espace"></span>
      <button type="button" class="icone-petit" data-appr-monter="${k}" ${i ? '' : 'disabled'} aria-label="Monter ${esc(rubriqueAppr(k).nom)}">↑</button>
      <button type="button" class="icone-petit" data-appr-descendre="${k}" ${i < r.ordre.length - 1 ? '' : 'disabled'} aria-label="Descendre ${esc(rubriqueAppr(k).nom)}">↓</button>
      <input type="hidden" name="appr-ordre" value="${k}"></li>`).join('')}</ol>
    <label class="case"><input type="checkbox" name="appr-bilan" ${r.bilan ? 'checked' : ''}> Commencer par un bilan général (« ${profil().appreciations?.ouvertures ? 'Excellent début d’année !' : 'Léa réalise un bon trimestre.'} »)</label>
    ${profil().appreciations?.fins ? `<label class="case"><input type="checkbox" name="appr-voix" ${r.voix ? 'checked' : ''}> Finir en mon nom (« Je la félicite et l’encourage à poursuivre. »)</label>
    <label class="case"><input type="checkbox" name="appr-fetes" ${r.fetes ? 'checked' : ''}> Souhaiter de bonnes fêtes pour la période qui finit en décembre</label>
    ${profil().appreciations?.liens ? `<label class="case"><input type="checkbox" name="appr-liens" ${r.liens ? 'checked' : ''}> Faire le lien avec la période précédente (« Il a pris confiance en lui depuis le premier trimestre. »)</label>` : ''}` : ''}
    ${htmlApprisAppr(r)}
    <div class="ligne">
      <label class="largeur-texte">Adresse<select name="appr-adresse">${Object.entries(ADRESSES_APPR).map(([v, n]) => `<option value="${v}" ${r.adresse === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Ton<select name="appr-ton">${Object.entries(TONS_APPR).map(([v, n]) => `<option value="${v}" ${r.ton === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Style<select name="appr-style">${Object.entries(stylesAppr()).map(([v, n]) => `<option value="${v}" ${r.style === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="etroit">Longueur max.<input type="number" name="appr-longueur" min="80" max="2000" step="10" value="${r.longueur}"></label>
      <span class="aide">caractères (limite du bulletin)</span>
    </div>`;
}

// Lit les réglages dans un formulaire (fenêtre des appréciations ou ⚙ Réglages du carnet).
function lireReglageAppr(form) {
  const ordre = [...form.querySelectorAll('[name="appr-ordre"]')].map(x => x.value);
  return {
    ordre, actives: ordre.filter(k => form.elements['appr-' + k]?.checked),
    bilan: !!form.elements['appr-bilan']?.checked,
    anonyme: !!form.elements['appr-anonyme']?.checked,
    adresse: form.elements['appr-adresse']?.value || 'il',
    ton: form.elements['appr-ton']?.value || 'bienveillant', style: form.elements['appr-style']?.value || 'phrases', stylePasseLiees: true,
    longueur: Math.max(80, Math.min(2000, +form.elements['appr-longueur']?.value || 250)),
    // (École seulement : cases absentes ailleurs, la valeur enregistrée est alors gardée.)
    ...(form.elements['appr-voix'] ? { voix: form.elements['appr-voix'].checked } : {}),
    ...(form.elements['appr-fetes'] ? { fetes: form.elements['appr-fetes'].checked } : {}),
    ...(form.elements['appr-liens'] ? { liens: form.elements['appr-liens'].checked } : {}),
    // (Remplacements appris : ceux décochés ici, et ceux déjà oubliés qui ne sont plus montrés.)
    ...(form.querySelector('[name="appr-appris"]') ? { oublis: [...new Set([...(reglage('appreciations').oublis || []).filter(k => !form.querySelector(`[name="appr-appris"][value="${CSS.escape(k)}"]`)), ...[...form.querySelectorAll('[name="appr-appris"]:not(:checked)')].map(x => x.value)])] } : {}),
  };
}

// Boutons ↑ ↓ : déplacent la ligne dans la liste (l'ordre est relu dans les champs cachés).
function deplacerRubriqueAppr(bouton) {
  const li = bouton.closest('li'), liste = li.parentElement;
  if (bouton.dataset.apprMonter && li.previousElementSibling) liste.insertBefore(li, li.previousElementSibling);
  if (bouton.dataset.apprDescendre && li.nextElementSibling) liste.insertBefore(li.nextElementSibling, li);
  [...liste.children].forEach((x, i, t) => {
    x.querySelector('[data-appr-monter]').disabled = i === 0;
    x.querySelector('[data-appr-descendre]').disabled = i === t.length - 1;
  });
}

/* ---------- Analyse : un niveau par rubrique, calculé à partir du carnet ---------- */

// Mots-clés cherchés dans les observations du prof (sans accents). Les tournures négatives sont lues d'abord
// (« peu investi » ne compte pas comme « investi »), et « pas / plus / jamais » juste avant un mot l'annule.
const MOTS_APPR = {
  attitude: {
    moins: ['peu investi', 'manque d\'investissement', 'manque d\'engagement', 'manque de motivation', 'passif', 'passive', 'demotive',
      'n\'essaie pas', 'ne fait rien', 'ne participe pas', 'refuse de', 'oubli de tenue', 'sans tenue', 'pas de tenue', 'tenue oubliee', 'nonchalant', 'traine', 'baisse les bras',
      'non rendu', 'pas rendu', 'oubli du materiel', 'materiel oublie', 'pas de materiel', 'travail non fait'],
    plus: ['investi', 'implique', 'motive', 'dynamique', 'volontaire', 'enthousias', 'serieux', 'serieuse', 'perseverant', 'engage', 'element moteur', 'appliqu'],
  },
  comportement: {
    moins: ['bavard', 'agite', 'insolen', 'irrespect', 'perturb', 'dissip', 'conflit', 'provoc', 'triche', 'violen', 'impoli', 'exclu',
      'avertissement', 'punition', 'retenue', 'insulte', 'moqu', 'ne respecte pas', 'manque de respect'],
    plus: ['respectueu', 'poli', 'calme', 'fair-play', 'fair play', 'exemplaire', 'aide ses camarades', 'bienveillant', 'solidaire'],
  },
};

function motsCles(textes, liste) {
  let plus = 0, moins = 0;
  const trouves = [];
  for (const brut of textes) {
    let t = ' ' + sansAccent(brut) + ' ';
    for (const m of liste.moins) {
      let i;
      while ((i = t.indexOf(m)) >= 0) { moins++; trouves.push('« ' + m + ' »'); t = t.slice(0, i) + ' '.repeat(m.length) + t.slice(i + m.length); }
    }
    for (const m of liste.plus) {
      let i = -1;
      while ((i = t.indexOf(m, i + 1)) >= 0) {
        const avant = t.slice(Math.max(0, i - 14), i);
        if (/\b(pas|plus|jamais|moins|peu)\s+(tres\s+|assez\s+|toujours\s+)?$/.test(avant)) { moins++; trouves.push('« …' + m + ' » (négatif)'); }
        else { plus++; trouves.push('« ' + m + ' »'); }
      }
    }
  }
  return { plus, moins, trouves: [...new Set(trouves)] };
}

// Catégorie d'une compétence ou d'une donnée relevée en leçon, d'après son intitulé.
const RE_METHODO = /role|arbitr|juge|jury|coach|observ|chronom|secretaire|entrain|programme|planifi|echauff|preparation|projet|securite|assurage|filmer|mesurer|organis|analys|methode|protocole|hypothese|experi|demarche|manipul|strategie/;
const RE_COMPORTEMENT = /respect|solidaire|accepter le resultat|accepter de se produire|comportement|fair|citoyen/;
const RE_ATTITUDE = /attitude|engagement|investissement|implication|motivation|participation/;
const categorieAppr = texte => {
  const t = sansAccent(texte);
  if (profil().ecole) {
    if (/autonom|initiative/.test(t)) return 'autonomie'; // (rubrique du carnet École)
    return RE_ATTITUDE.test(t) ? 'attitude' : RE_COMPORTEMENT.test(t) ? 'comportement' : RE_METHODO.test(t) ? 'methodo' : 'moteur';
  }
  const theme = themeSavoirEtreAppr(texte);
  return theme ? THEMES_SE_APPR[theme].rubrique : RE_METHODO.test(t) ? 'methodo' : 'moteur';
};

// Savoir-être : compétences qui parlent de l'élève avec les autres, de ses émotions ou de son investissement
// (AFL3 « fonctionnement collectif solidaire », « coopérer pour faire progresser », AFC « respecter les partenaires… »,
// critères écrits par l'enseignant : coéquipiers, gestion des émotions, rapport aux autres, investissement…).
// Un degré 1 ou 2 rempli à la main n'est pas noyé dans la moyenne des compétences : l'appréciation le dit en clair
// (voir analyserAppr › savoirEtre), même chez un élève qui a de bonnes notes. (Pas au carnet École.)
const THEMES_SE_APPR = {
  equipe: { nom: 'travail avec les partenaires', rubrique: 'comportement' },
  emotions: { nom: 'gestion des émotions', rubrique: 'comportement' },
  respect: { nom: 'rapport aux autres', rubrique: 'comportement' },
  // (Comportement en classe — écoute, concentration, consignes, bavardages — : ce qui gêne les apprentissages, pas
  // forcément les relations avec les autres. Critère « comportement » seul : ce thème, pas le rapport aux autres.)
  conduite: { nom: 'comportement en classe', rubrique: 'comportement' },
  engagement: { nom: 'investissement', rubrique: 'attitude' },
};
function themeSavoirEtreAppr(texte) {
  const t = sansAccent(texte);
  if (/securite|assurage/.test(t) && !/coop/.test(t)) return null; // (sécurité : méthodologie)
  const autres = /autres|camarade|partenaire|adversaire|arbitr|chacun|adulte|citoyen|fair.?play|toleran|bienveillan|politesse|poli\b/.test(t);
  const emotion = (/emotion/.test(t) && !/suscit|emouv/.test(t)) || /maitrise de soi|maitriser ses reactions|self.?control|sang.?froid|frustration|colere|\bstress|nervosit|impulsiv|s'enerv/.test(t);
  if (!autres && !emotion && /comportement|conduite|consigne|concentr|attenti|ecoute|bavard|dissip|disciplin|perturb|agitat|\bagite|serieux en (cours|classe)|travailler dans le calme|calme en (cours|classe)|regles (de vie|de (la )?classe|de fonctionnement|du cours)/.test(t)) return 'conduite';
  if (emotion || /\bcalme/.test(t)) return 'emotions';
  if (/respect|fair.?play|accepter (le resultat|la defaite|la decision|les decisions|l'arbitr)|accepter de se produire|comportement|citoyen|rapport aux autres|relations? (aux|avec les) autres|envers (les )?autres|attenti\S* aux autres|tolerance|bienveillan|politesse|regles de vie/.test(t)) return 'respect';
  if (/coop|partenaire|coequipi|equipier|camarade|entraid|solidari|solidaire|esprit d'equipe|(travail|travailler) (en|d'|de) (groupe|equipe)|au sein (d'un|du|de son|de l') ?(groupe|equipe)|fonctionnement collectif|prestation collective|au service (du|de l'|de son) ?(groupe|equipe|collectif)/.test(t)) return 'equipe';
  // (« s’engager pour gagner… », « engagement moteur », « réinvestir ses connaissances » : pas l'investissement.)
  if (/attitude|\binvesti|implication|impliqu|motivation|\bmotivee?s?\b|particip|persever|assidu|\benvie|volontaire|engagement(?! moteur)|s'engager (en cours|dans (l'activite|les activites|la seance|chaque seance|le travail))/.test(t)) return 'engagement';
  return null;
}

const moyenneListe = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const niveauDegre = x => (x === null ? null : x >= 3.5 ? 4 : x >= 2.75 ? 3 : x >= 2 ? 2 : 1);
const fmtD = x => fmt(Math.round(x * 10) / 10);

// Position de l'élève dans sa classe, sur la même période (ici et dans l'espace PP, pp.js) : un 10,9 dans une classe
// à 12,5 de moyenne n'a pas un trimestre « satisfaisant ». moyennes : celles de toute la classe (l'élève compris) ;
// moyClasse : celle du bulletin, si elle est connue. Il faut au moins 5 moyennes pour un rang.
// cle : 'retrait' dès 0,5 point sous la moyenne de la classe ; 'tete' dès 2 points au-dessus, dans le premier tiers.
const POSITION_CLASSE = { retrait: -0.5, plafond2: -1.5, nettement: -2, tete: 2 };
function positionClasse(moy, moyennes, moyClasse = null) {
  const l = moyennes.filter(v => v !== null && v !== undefined);
  if (moy === null || moy === undefined || (l.length < 5 && (moyClasse === null || moyClasse === undefined))) return null;
  const m = moyClasse ?? moyenneListe(l), ecart = moy - m;
  const n = l.length >= 5 ? l.length : null, rang = n ? 1 + l.filter(v => v > moy + 1e-9).length : null;
  const cle = ecart <= POSITION_CLASSE.retrait ? 'retrait' : ecart >= POSITION_CLASSE.tete && (!n || rang <= Math.ceil(n / 3)) ? 'tete' : '';
  // (Nettement en retrait : 2 points sous la moyenne de la classe, et dans le dernier quart.)
  const nettement = ecart <= POSITION_CLASSE.nettement && (!n || rang > n - Math.ceil(n / 4));
  return { moyClasse: m, ecart, rang, n, cle, nettement };
}
// Niveau tiré de la moyenne, corrigé par la position dans la classe : en retrait, jamais 4 (et pas plus de 2 dès
// 1,5 point sous la moyenne de la classe) ; nettement au-dessus de la classe, un cran de plus.
function niveauSelonClasse(n, pos) {
  if (!n || !pos?.cle) return n;
  if (pos.cle === 'tete') return Math.min(4, n + 1);
  return Math.min(n, pos.ecart <= POSITION_CLASSE.plafond2 ? 2 : 3);
}
const textePositionClasse = pos => (pos ? `Classe : moyenne ${fmtD(pos.moyClasse)}${pos.rang ? `, rang ${pos.rang}/${pos.n}` : ''}, écart ${pos.ecart >= 0 ? '+' : '−'}${fmtD(Math.abs(pos.ecart))}`
  + (pos.cle === 'retrait' ? ' → en retrait par rapport à la classe' : pos.cle === 'tete' ? ' → parmi les meilleurs de la classe' : '') : '');

function evalsPeriode(classeId, periode) {
  const toutes = evalsDe(classeId);
  return periode === 'annee' ? toutes : toutes.filter(e => periodeDe(e.date) === periode);
}
function seancesPeriode(classeId, periode) {
  const toutes = seancesDe(classeId);
  return periode === 'annee' ? toutes : toutes.filter(s => periodeDe(s.date) === periode);
}

// → { niveaux: {rubrique: 1..4 | null}, sources: {rubrique: texte}, defaut: {rubrique: true}, details: {...} }
// Ids des élèves dans l'ordre alphabétique (nom, prénom, id) ; gardé pour chaque liste (appelé pour chaque élève).
const ordresAlphaAppr = new WeakMap();
function ordreAlphaAppr(eleves) {
  if (!ordresAlphaAppr.has(eleves)) ordresAlphaAppr.set(eleves, [...eleves]
    .sort((x, y) => `${x.nom} ${x.prenom}`.localeCompare(`${y.nom} ${y.prenom}`, 'fr') || String(x.id).localeCompare(String(y.id))).map(x => x.id));
  return ordresAlphaAppr.get(eleves);
}

function analyserAppr(el, periode, eleves, sansAvant = false) {
  const c = Donnees.get('classes', el.classeId);
  const evals = evalsPeriode(el.classeId, periode), seances = seancesPeriode(el.classeId, periode);
  const niveaux = {}, sources = {}, defaut = {}, details = {};
  const degres = { attitude: [], competences: [], moteur: [], methodo: [], comportement: [], autonomie: [] };
  const ecole = !!profil().ecole, profilAppr = profil().appreciations || {};
  let mieux = 0, pire = 0;
  // (Investissement, sérieux, respect… comptent dans l'attitude et le comportement, pas dans les compétences :
  // sinon un élève très investi a « compétences très bien » malgré des degrés moyens. École : inchangé.)
  const dansCompetences = cat => ecole || (cat !== 'attitude' && cat !== 'comportement');

  // Notes
  const moy = moyenneEleve(el.id, evals);
  let absNotes = 0;
  // (Travail non rendu — code NR — : pris en compte dans l'attitude, comme les observations « non rendu ».)
  const nonRendus = [];
  for (const e of evals) {
    const v = Donnees.note(e.id, el.id);
    if (v === 'ABS') absNotes++;
    if (v === 'NR') nonRendus.push('non rendu');
  }
  // Moyenne par APSA (pour citer la meilleure ou la plus fragile)
  const parApsa = new Map();
  for (const e of evals) { const a = (e.apsa || '').trim(); if (a && !estActiviteAutre(a)) parApsa.set(a, [...(parApsa.get(a) || []), e]); }
  const moyApsa = [...parApsa].map(([a, l]) => ({ a, m: moyenneEleve(el.id, l) })).filter(x => x.m !== null);

  // Degrés de maîtrise des évaluations : dernier degré de chaque compétence, et son évolution.
  // saisi : rubriques appuyées sur ce que l'enseignant a rempli lui-même (degré choisi à la main, donnée de leçon,
  // observation, absence, note) — pas sur un degré pré-rempli d'après la note. Seules elles font un point de vigilance.
  const saisi = { moteur: true, progression: true };
  const comps = new Map();
  for (const e of evals) for (const a of competencesEval(e)) {
    const v = Donnees.note(e.id, el.id, a.id);
    if (!v) continue;
    if (!comps.has(a.id)) comps.set(a.id, { a, valeurs: [] });
    comps.get(a.id).valeurs.push(+v);
    comps.get(a.id).auto = !!Donnees.noteComplete(e.id, el.id, a.id)?.auto;
  }
  const faibles = [];
  // Savoir-être (voir THEMES_SE_APPR) : derniers degrés choisis à la main, par thème.
  const parTheme = new Map();
  const noterTheme = (texte, v) => {
    const th = !ecole && themeSavoirEtreAppr(texte);
    if (th) parTheme.set(th, [...(parTheme.get(th) || []), v]);
  };
  for (const { a, valeurs, auto } of comps.values()) {
    const der = valeurs.at(-1);
    if (!auto) noterTheme(a.texte, der);
    if (dansCompetences(categorieAppr(a.texte))) degres.competences.push(der);
    degres[categorieAppr(a.texte)].push(der);
    if (!auto) { saisi.competences = true; saisi[categorieAppr(a.texte)] = true; }
    if (valeurs.length > 1) { if (der > valeurs[0]) mieux++; else if (der < valeurs[0]) pire++; }
    if (der < 3) faibles.push({ texte: a.texte, cat: categorieAppr(a.texte), v: der });
  }

  // Leçons : présence, données relevées (échelles 1 à 4, performances), observations écrites.
  let presences = 0, abs = 0;
  const observations = [];
  const parIndic = new Map();
  for (const s of seances) {
    const st = statutEnt(s.id, el.id);
    if (st) { if (st === 'ABS') abs++; if (st === 'NR') nonRendus.push('non rendu'); continue; }
    presences++;
    for (const ind of s.indicateurs || []) {
      if (statutCase(Donnees.note(s.id, el.id, ind.id) || '') === 'NR') nonRendus.push('non rendu');
      const v = valeurCase(s.id, el.id, ind.id);
      if (!v) continue;
      if (ind.type === 'texte') { observations.push(v); continue; }
      // (Réponses de liste lues aussi pour les mots-clés : ex. « Non rendu » pour le travail rendu en SVT.)
      if (ind.type === 'choix' && !ind.medaille) observations.push(v);
      const k = cleIndic(ind);
      if (!parIndic.has(k)) parIndic.set(k, { ind, valeurs: [] });
      parIndic.get(k).valeurs.push(v);
    }
  }
  for (const { ind, valeurs } of parIndic.values()) {
    if (ind.type === 'echelle') {
      const der = +valeurs.at(-1);
      if (!(der >= 1 && der <= 4)) continue;
      const cat = ind.etape ? 'moteur' : categorieAppr(ind.nom);
      if (!ind.etape) noterTheme(ind.nom, der);
      degres[cat].push(der);
      if (dansCompetences(cat)) degres.competences.push(der);
      saisi[cat] = saisi.competences = true;
      if (der < 3) faibles.push({ texte: ind.etape ? texteIndic(ind) : ind.nom, cat, v: der, indic: !ind.etape });
    }
    // Médaille (dernière obtenue) : bronze → degré 2, argent → 3, or → 4, côté motricité.
    if (ind.medaille) {
      const k = MEDAILLES.indexOf(valeurs.at(-1));
      if (k >= 0) degres.moteur.push(k + 2);
    }
    const sens = sensProgres(ind);
    if (sens && valeurs.length > 1 && (ind.type !== 'choix' || ind.medaille)) {
      const a = valeurComparable(ind, valeurs[0]), b = valeurComparable(ind, valeurs.at(-1));
      if (a !== null && b !== null && a !== b) { if ((b - a) * sens > 0) mieux++; else pire++; }
    }
  }
  // Observations du prof : celles des leçons de la période, et ses fiches (modifiées pendant la période).
  // (Pas l'espace professeur principal, pp.js : appréciation générale, bulletins, suivi.)
  for (const s of Donnees.liste('suivis', x => x.eleveId === el.id && x.texte && !estSuiviAppr(x) && !x.pp)) {
    if (periode === 'annee' || !s.maj || periodeDe(new Date(s.maj).toLocaleDateString('sv')) === periode) observations.push(s.texte);
  }
  observations.push(...nonRendus);

  // Motricité : moyenne de la période (seuils note → degré de la classe), sinon degrés « moteurs ».
  const seuils = seuilsClasse(c);
  if (moy !== null) {
    const brut = moy >= seuils[2] ? 4 : moy >= seuils[1] ? 3 : moy >= seuils[0] ? 2 : 1;
    // (Comparée à toute la classe sur les mêmes évaluations ; pas à l'école : sansClasse, discipline.js.)
    const pos = profilAppr.sansClasse ? null : positionClasse(moy, elevesDe(el.classeId).map(x => (x.id === el.id ? moy : moyenneEleve(x.id, evals))));
    details.position = pos;
    niveaux.moteur = niveauSelonClasse(brut, pos);
    sources.moteur = `Moyenne ${fmtD(moy)}/20 (seuils de la classe : ${seuils.map(fmt).join(' / ')})`
      + (pos ? `\n${textePositionClasse(pos)}${niveaux.moteur !== brut ? ` (niveau ${brut} d’après les seuils, ${niveaux.moteur} retenu)` : ''}` : '');
  } else if (degres.moteur.length) {
    const m = moyenneListe(degres.moteur);
    niveaux.moteur = niveauDegre(m);
    sources.moteur = `Pas de note : moyenne des degrés « ${rubriqueAppr('moteur').nom.toLocaleLowerCase('fr')} » ${fmtD(m)}`;
  }
  if (ecole) {
    // École : les matières (« en français »…), pas les activités. Niveau d'une matière : moyenne des derniers degrés
    // de ses domaines, sinon sa moyenne des notes (seuils de la classe). La plus réussie est citée dans les
    // apprentissages ; la plus fragile fait la rubrique « À consolider » (dès un demi-degré d'écart).
    const parMatiere = new Map();
    for (const e of [...evals].sort((x, y) => (x.date || '').localeCompare(y.date || ''))) {
      const ph = typeof EN_MATIERE === 'object' ? EN_MATIERE[e.ca] : null;
      if (!ph) continue;
      const m = parMatiere.get(ph) || { der: new Map(), evals: [] };
      for (const at of competencesEval(e)) { const v = +Donnees.note(e.id, el.id, at.id); if (v >= 1 && v <= 4) m.der.set(at.id, v); }
      m.evals.push(e);
      parMatiere.set(ph, m);
    }
    const scores = [...parMatiere].map(([ph, m]) => {
      let s = m.der.size ? moyenneListe([...m.der.values()]) : null;
      if (s === null) { const mo = moyenneEleve(el.id, m.evals); if (mo !== null) s = mo >= seuils[2] ? 4 : mo >= seuils[1] ? 3 : mo >= seuils[0] ? 2 : 1; }
      return { ph, s };
    }).filter(x => x.s !== null).sort((x, y) => y.s - x.s);
    // Apprentissages de la période précédente (degré moyen) : pour « des résultats tout aussi bons qu’au 1er trimestre ».
    const ps = periodesAnnee(), kp = ps.findIndex(p => p.id === periode);
    if (kp > 0) {
      const der = new Map();
      for (const e of evalsPeriode(el.classeId, ps[kp - 1].id)) for (const at of competencesEval(e)) { const v = +Donnees.note(e.id, el.id, at.id); if (v >= 1 && v <= 4) der.set(at.id, v); }
      if (der.size) details.niveauAvant = moyenneListe([...der.values()]);
    }
    details.scoresMatieres = Object.fromEntries(scores.map(x => [x.ph, x.s]));
    if (scores.length === 1) details.apsaSeule = scores[0].ph;
    else if (scores.length > 1) {
      const fort = scores[0], faible = scores.at(-1);
      if (fort.s >= 2.75 && fort.s > faible.s) details.apsaForte = fort.ph;
      if (fort.s - faible.s >= 0.5) {
        details.apsaFaible = faible.ph;
        niveaux.consolider = niveauDegre(faible.s);
        saisi.consolider = true;
        sources.consolider = 'Degré moyen par matière : ' + scores.map(x => `${x.ph.replace(/^(en|dans) /, '')} ${fmtD(x.s)}`).join(' · ');
      }
    }
  } else if (moyApsa.length > 1) {
    const tri = [...moyApsa].sort((x, y) => y.m - x.m);
    details.apsaForte = tri[0].a; details.apsaFaible = tri.at(-1).a;
  } else {
    const apsas = [...new Set([...evals.map(e => (e.apsa || '').trim()), ...seances.map(s => (s.apsa || '').trim())].filter(a => a && !estActiviteAutre(a)))];
    if (apsas.length === 1) details.apsaSeule = apsas[0];
  }
  // Anglais (profil().bilanActivites) : activité langagière nettement plus faible (bilanlangues.js), dite dans une phrase
  // de niveau 1 ou 2 : « Les acquis, notamment à l’oral, sont encore fragiles. » Jamais de comparaison avec la classe.
  if (typeof activiteFaibleEleve === 'function') {
    const c = Donnees.get('classes', el.classeId), f = c && activiteFaibleEleve(c, el.id, periode);
    if (f) details.activiteFaible = f.activite.enPhrase;
  }

  // Compétences : moyenne des derniers degrés relevés (évaluations et leçons).
  if (degres.competences.length) {
    const m = moyenneListe(degres.competences);
    niveaux.competences = niveauDegre(m);
    details.degreMoyen = m; // (valeur exacte, pour la synthèse graphique de la fiche bilan)
    const validees = degres.competences.filter(v => v >= 3).length;
    sources.competences = `${validees}/${degres.competences.length} au degré 3 ou 4 · degré moyen ${fmtD(m)}`;
  }
  // Savoir-être : un thème au degré 1 ou 2 fixe le niveau des compétences (sinon de bons degrés moteurs le cachent)
  // et sera dit en clair (« la coopération avec ses partenaires reste fragile »). Le plus faible d'abord.
  details.savoirEtre = [...parTheme].map(([theme, l]) => ({ theme, m: moyenneListe(l), n: niveauDegre(moyenneListe(l)), nb: l.length }))
    .sort((x, y) => x.m - y.m);
  // Les compétences restent cohérentes avec la note (même barème) : « très bien » (4) seulement si la moyenne est
  // elle aussi au niveau 4 (seuils et place dans la classe), et jamais plus d'un niveau au-dessus. École : inchangé.
  const plafondComp = niveaux.moteur === 4 ? 4 : Math.min(3, (niveaux.moteur || 0) + 1);
  if (!ecole && moy !== null && niveaux.competences && niveaux.moteur && niveaux.competences > plafondComp) {
    sources.competences += `\nMoyenne ${fmtD(moy)}/20 (« ${rubriqueAppr('moteur').nom} » ${niveaux.moteur}) : niveau ${plafondComp} au plus`;
    niveaux.competences = plafondComp;
  }
  details.niveauCompetencesSeul = niveaux.competences ?? null;
  const pireSE = details.savoirEtre[0];
  if (pireSE && pireSE.n <= 2 && niveaux.competences && pireSE.n <= niveaux.competences) {
    niveaux.competences = pireSE.n;
    details.themeCompetences = pireSE.theme;
    sources.competences += `\nSavoir-être : ${THEMES_SE_APPR[pireSE.theme].nom}, degré moyen ${fmtD(pireSE.m)} sur ${pireSE.nb} critère${pireSE.nb > 1 ? 's' : ''} → niveau ${pireSE.n} retenu`;
  }

  // Méthodologie : rôles, organisation, sécurité (compétences et données de leçon de ce type).
  if (degres.methodo.length) {
    const m = moyenneListe(degres.methodo);
    niveaux.methodo = niveauDegre(m);
    sources.methodo = `Degré moyen ${fmtD(m)} sur ${degres.methodo.length} critère${degres.methodo.length > 1 ? 's' : ''} (${rubriqueAppr('methodo').aide})`;
  }

  // Attitude : critère « attitude / engagement » relevé en leçon, présence, mots-clés des observations.
  {
    const mots = motsCles(observations, MOTS_APPR.attitude), morceaux = [];
    let n = null;
    if (degres.attitude.length) { n = niveauDegre(moyenneListe(degres.attitude)); morceaux.push(`critère engagement : degré ${fmtD(moyenneListe(degres.attitude))}`); }
    // SVT, PC (attitudeSelonNotes, discipline.js) : sans critère d'engagement relevé, l'attitude suit la moyenne
    // (7/20 → 1). Proposée seulement : l'enseignant la change d'un toucher.
    const sa = profilAppr.attitudeSelonNotes;
    if (n === null && sa && moy !== null) {
      n = moy >= sa[2] ? 4 : moy >= sa[1] ? 3 : moy >= sa[0] ? 2 : 1;
      morceaux.push(`d’après la moyenne ${fmtD(moy)}/20 (niveau 2 dès ${sa[0]}, 3 dès ${sa[1]}, 4 dès ${sa[2]}) : à ajuster si besoin`);
    }
    const total = presences + abs;
    if (total) {
      const taux = presences / total;
      morceaux.push(`${Math.round(taux * 100)} % de ${mot('presenceLecons')}`);
      if (n === null) n = 3;
      // (Seules les absences comptent, pas les blessures ni les maladies ; une absence isolée ne suffit pas.)
      if (abs >= 3 || (abs >= 2 && taux < 0.8)) { n = Math.min(n, 2); saisi.attitude = true; }
    }
    if (absNotes) morceaux.push(`${absNotes} absence${absNotes > 1 ? 's' : ''} à une évaluation`);
    // Blessé / malade : signalé pour mémoire, sans baisser le niveau (ce n'est pas un manque d'engagement).
    const sante = typeof bilanLecons === 'function' ? bilanLecons(el, periode).sante : 0;
    const santeNotes = evals.filter(e => ['BLE', 'MAL'].includes(Donnees.note(e.id, el.id))).length;
    if (sante + santeNotes) morceaux.push(`${motifsSante()} : ${sante + santeNotes} fois (${mot('lecons').toLocaleLowerCase('fr')} et évaluations), sans effet sur ce niveau`);
    if (mots.plus || mots.moins) {
      morceaux.push('observations : ' + mots.trouves.join(', ')); saisi.attitude = true;
      n = Math.max(1, Math.min(4, (n ?? 3) + Math.sign(mots.plus - mots.moins) * (Math.abs(mots.plus - mots.moins) >= 2 ? 2 : 1)));
    }
    if (n === null) { n = 3; defaut.attitude = true; morceaux.push('aucune donnée : niveau par défaut, à vérifier'); }
    niveaux.attitude = n; sources.attitude = morceaux.join(' · ');
    details.absences = abs + absNotes;
  }

  // Comportement : critère relevé en leçon, compétences « respect », mots-clés des observations.
  {
    const mots = motsCles(observations, MOTS_APPR.comportement), morceaux = [];
    let n = null;
    if (degres.comportement.length) { n = niveauDegre(moyenneListe(degres.comportement)); morceaux.push(`critères respect / comportement : degré ${fmtD(moyenneListe(degres.comportement))}`); }
    if (mots.plus || mots.moins) {
      morceaux.push('observations : ' + mots.trouves.join(', ')); saisi.comportement = true;
      n = Math.max(1, Math.min(4, (n ?? 3) + Math.sign(mots.plus - mots.moins) * (Math.abs(mots.plus - mots.moins) >= 2 ? 2 : 1)));
    }
    if (n === null) { n = 3; defaut.comportement = true; morceaux.push('aucune donnée : niveau par défaut, à vérifier'); }
    niveaux.comportement = n; sources.comportement = morceaux.join(' · ');
    // (Difficulté qui vient d'un critère de savoir-être : la phrase nomme ce critère, pas « son comportement ».)
    const th = details.savoirEtre.find(x => THEMES_SE_APPR[x.theme].rubrique === 'comportement');
    if (th && th.n <= 2 && n <= 2) details.themeComportement = th.theme;
  }

  // École : autonomie et soin, d'après les degrés de ce type et les mots-clés des observations (discipline.js › mots).
  // Sans rien de rempli : non mentionné (touche la rubrique pour lui donner un niveau).
  for (const [k, liste] of Object.entries(profilAppr.mots || {})) {
    const mots = motsCles(observations, liste), morceaux = [];
    let n = niveaux[k] ?? null;
    if (n === null && degres[k]?.length) { n = niveauDegre(moyenneListe(degres[k])); sources[k] = `Degré moyen ${fmtD(moyenneListe(degres[k]))}`; }
    if (sources[k]) morceaux.push(sources[k]);
    if (mots.plus || mots.moins) {
      morceaux.push('observations : ' + mots.trouves.join(', ')); saisi[k] = true;
      n = Math.max(1, Math.min(4, (n ?? 3) + Math.sign(mots.plus - mots.moins) * (Math.abs(mots.plus - mots.moins) >= 2 ? 2 : 1)));
    }
    if (n !== null) { niveaux[k] = n; sources[k] = morceaux.join(' · '); }
  }

  // Progression : écart avec la période précédente, sinon tendance des notes de la période ; degrés et performances.
  {
    const morceaux = [];
    let d = null;
    const periodes = periodesAnnee(), k = periodes.findIndex(p => p.id === periode);
    if (k > 0) {
      const avant = moyenneEleve(el.id, evalsPeriode(el.classeId, periodes[k - 1].id));
      if (avant !== null && moy !== null) { d = moy - avant; morceaux.push(`${periodes[k - 1].code} ${fmtD(avant)} → ${periodes[k].code} ${fmtD(moy)}`); }
    }
    if (d === null) {
      const notes = evals.filter(e => !e.nonSignificative).map(e => sur20(e, Donnees.note(e.id, el.id))).filter(n => n !== null);
      const t = tendanceNotes(notes);
      if (t !== null) { d = t; morceaux.push(`tendance des notes ${t >= 0 ? '+' : ''}${fmtD(t)}`); }
    }
    let n1 = d === null ? null : d >= 2.5 ? 4 : d >= 1 ? 3 : d > -1.5 ? 2 : 1, n2 = null;
    if (mieux + pire) {
      const r = (mieux - pire) / (mieux + pire);
      n2 = r >= 0.5 ? 4 : r >= 0.15 ? 3 : r > -0.15 ? 2 : 1;
      morceaux.push(`${mieux} critère${mieux > 1 ? 's' : ''} en progrès, ${pire} en baisse (degrés, performances)`);
    }
    // SVT, PC (progressionApresP1) : à la 1re période, pas encore de progression à dire ; non mentionnée d'office
    // (toucher la pastille pour en parler quand même).
    if (profilAppr.progressionApresP1 && k === 0) {
      sources.progression = `${periodes[0].code} : progression non mentionnée d’office${morceaux.length ? ` (${morceaux.join(' · ')})` : ''}`;
    } else if (n1 !== null || n2 !== null) {
      niveaux.progression = n1 !== null && n2 !== null ? Math.round((n1 + n2) / 2) : n1 ?? n2;
      sources.progression = morceaux.join(' · ');
    }
  }

  // École : place de l'élève dans la liste de la classe (les élèves se partagent les tournures, voir redigerAppr),
  // et ce que disait la période précédente (lien entre les périodes : niveaux des rubriques, matière fragile).
  // Ailleurs (depuis la v1.38.0), même partage, d'après l'ordre alphabétique de la classe : il ne dépend pas de la liste
  // transmise (fenêtre, fiche, bilan PP…), donc chaque élève garde la même proposition partout.
  details.rang = !Array.isArray(eleves) ? -1 : profilAppr.textesDifferents ? eleves.findIndex(x => x.id === el.id)
    : ordreAlphaAppr(eleves).indexOf(el.id);
  if (profilAppr.liens && !sansAvant && periode !== 'annee') {
    const ps = periodesAnnee(), kp = ps.findIndex(p => p.id === periode);
    if (kp > 0) {
      const id = ps[kp - 1].id, av = analyserAppr(el, id, eleves, true), perso = Donnees.get('suivis', idAppr(el.id, id))?.niveaux || {};
      const nivAvant = { ...av.niveaux };
      for (const [k, v] of Object.entries(perso)) nivAvant[k] = v || null;
      details.avant = { periode: id, niveaux: nivAvant, defaut: Object.fromEntries(Object.keys(av.defaut).filter(k => !(k in perso)).map(k => [k, true])), apsaFaible: av.details.apsaFaible };
    }
  }
  details.faibles = faibles.sort((a, b) => a.v - b.v);
  details.saisi = saisi;
  details.moyenne = moy;
  sources.objectif = 'Choisi d’après la rubrique la plus faible';
  return { niveaux, sources, defaut, details };
}

/* ---------- Rédaction ---------- */

// Phrases : {S} sujet (prénom la 1re fois, puis Il / Elle), {s} idem en minuscule, {P} prénom,
// {apsa} « en badminton » ou « , notamment en badminton », {ce} « ce trimestre » / « cette année ».
// Niveaux 1 et 2 : une liste par ton (b bienveillant, n neutre, x exigeant). Style télégraphique : listes `t`.
const PHRASES_APPR = {
  attitude: {
    4: { p: ['{S} s’investit pleinement dans toutes les activités.', '{S} fait preuve d’un engagement exemplaire en cours.', '{S} montre un investissement remarquable et constant.', 'L’investissement est exemplaire dans toutes les activités.'],
      t: ['Investissement exemplaire.', 'Engagement remarquable.'] },
    3: { p: ['{S} s’investit avec sérieux en cours.', '{S} montre un engagement régulier.', '{S} participe avec envie aux activités proposées.', 'L’engagement en cours est sérieux et régulier.'],
      t: ['Investissement sérieux.', 'Bon engagement en cours.'] },
    2: { p: { b: ['{S} doit gagner en régularité dans son engagement.', '{S} s’investit, mais de façon encore irrégulière.'],
      n: ['{S} s’investit de manière irrégulière.', 'L’engagement en cours reste irrégulier.'],
      x: ['{S} doit s’investir davantage en cours.', '{S} manque trop souvent d’engagement.'] },
    t: { b: ['Engagement à rendre plus régulier.'], n: ['Engagement irrégulier.'], x: ['Manque d’investissement.', 'Engagement trop irrégulier.'] } },
    1: { p: { b: ['{S} doit s’investir davantage à chaque cours.', '{S} a du mal à s’engager : il faut s’accrocher.'],
      n: ['{S} s’investit trop peu en cours.'],
      x: ['L’investissement est très insuffisant.', '{S} ne s’investit pas suffisamment en cours.'] },
    t: { b: ['Engagement à retrouver.'], n: ['Investissement trop faible.', 'Engagement trop faible.'], x: ['Investissement très insuffisant.', 'Engagement à retrouver d’urgence.'] } },
  },
  competences: {
    4: { p: ['{S} maîtrise très bien les compétences travaillées.', 'Les compétences visées sont très bien maîtrisées.', '{S} maîtrise parfaitement les compétences travaillées.'], t: ['Compétences très bien maîtrisées.', 'Excellente maîtrise des compétences.'] },
    3: { p: ['{S} maîtrise de façon satisfaisante les compétences travaillées.', 'Les compétences visées sont globalement acquises.', '{S} montre un bon niveau de maîtrise des compétences travaillées.'], t: ['Compétences acquises.', 'Bonne maîtrise des compétences.'] },
    2: { p: { b: ['Les compétences sont en cours d’acquisition, à consolider.', '{S} est en bonne voie dans l’acquisition des compétences.'],
      n: ['La maîtrise des compétences reste fragile.', 'Les compétences sont partiellement acquises.'], x: ['La maîtrise des compétences est encore trop fragile.', 'La maîtrise des compétences doit être nettement renforcée.', 'Les compétences visées sont loin d’être acquises.'] },
    t: { b: ['Compétences en cours d’acquisition.'], n: ['Compétences fragiles.', 'Compétences partiellement acquises.'], x: ['Compétences insuffisamment maîtrisées.', 'Maîtrise des compétences à renforcer.'] } },
    1: { p: { b: ['Les compétences visées ne sont pas encore acquises : il faut persévérer.'], n: ['La maîtrise des compétences est insuffisante.', 'Les compétences visées ne sont pas encore acquises.'],
      x: ['Les compétences visées ne sont pas maîtrisées.', '{S} ne maîtrise pas les compétences visées.', 'Les compétences visées ne sont pas acquises.'] },
    t: { b: ['Compétences pas encore acquises.'], n: ['Compétences non acquises.'], x: ['Compétences non maîtrisées.', 'Compétences à acquérir.'] } },
  },
  moteur: {
    4: { p: ['{S} réalise de très bonnes performances{apsa}.', '{S} dispose de très bonnes qualités motrices{apsa}.', 'Les performances sont d’un très bon niveau{apsa}.', '{S} obtient des performances remarquables{apsa}.', 'Les résultats sont d’un niveau élevé{apsa}.'],
      t: ['Très bonnes qualités motrices{apsa}.', 'Très bons résultats{apsa}.', 'Performances remarquables{apsa}.', 'Excellent niveau{apsa}.'] },
    3: { p: ['{S} obtient de bons résultats{apsa}.', '{S} montre de bonnes capacités motrices{apsa}.', 'Les résultats sont d’un bon niveau{apsa}.'], t: ['Bons résultats{apsa}.', 'Bonnes capacités motrices{apsa}.'] },
    2: { p: { b: ['{S} obtient des résultats encore justes{apsa}, qui peuvent progresser.', 'Les résultats restent encore justes{apsa}, mais peuvent progresser.', '{S} obtient des résultats corrects{apsa}, qui peuvent s’améliorer.', 'Les résultats{apsa} sont corrects et peuvent s’améliorer.'], n: ['{S} obtient des résultats moyens{apsa}.', 'Les résultats sont moyens{apsa}.', 'Les performances sont moyennes{apsa}.'],
      x: ['Les résultats{apsa} sont insuffisants au regard des possibilités de {P}.', '{S} doit viser des résultats plus solides{apsa}.', 'Les performances{apsa} restent en deçà des possibilités de {P}.'] },
    t: { b: ['Résultats à consolider{apsa}.', 'Résultats perfectibles{apsa}.'], n: ['Résultats moyens{apsa}.', 'Performances moyennes{apsa}.'], x: ['Résultats insuffisants{apsa}.', 'Résultats en deçà des attentes{apsa}.', 'Performances insuffisantes{apsa}.'] } },
    1: { p: { b: ['{S} rencontre des difficultés{apsa}, mais peut progresser avec de la persévérance.', 'Les difficultés sont réelles{apsa}, mais la persévérance permettra de progresser.', '{S} rencontre des difficultés{apsa} ; un travail régulier l’aidera à les surmonter.', 'Les résultats{apsa} restent difficiles : il faut garder confiance.'], n: ['{S} rencontre des difficultés{apsa}.', 'Les résultats restent difficiles{apsa}.', 'Les performances restent modestes{apsa}.'],
      x: ['Les résultats{apsa} sont très insuffisants.', '{S} est en grande difficulté{apsa}.', 'Les résultats{apsa} sont nettement en deçà des attentes.'] },
    t: { b: ['Difficultés motrices à surmonter{apsa}.'], n: ['Difficultés motrices{apsa}.'], x: ['Résultats très insuffisants{apsa}.', 'Grandes difficultés{apsa}.'] } },
  },
  methodo: {
    4: { p: ['{S} assume avec beaucoup de sérieux les rôles confiés (arbitre, juge, observateur).', '{S} fait preuve d’une excellente méthode de travail.', 'Les rôles confiés sont assumés avec beaucoup de sérieux.'],
      t: ['Rôles très bien assumés.', 'Excellente méthode de travail.'] },
    3: { p: ['{S} tient correctement les rôles confiés et s’organise bien.', '{S} travaille avec méthode.', 'Les rôles confiés sont bien tenus et le travail est méthodique.', 'Le travail dans les rôles confiés est d’un bon niveau.'], t: ['Rôles bien assumés.', 'Travail méthodique.'] },
    2: { p: { b: ['{S} doit encore gagner en rigueur dans les rôles et l’organisation.'], n: ['La méthode de travail et la tenue des rôles restent à améliorer.', 'La méthode de travail et la tenue des rôles sont à revoir.', 'L’organisation et la tenue des rôles restent à améliorer.'],
      x: ['{S} manque de rigueur dans les rôles et l’organisation.', 'La rigueur fait défaut dans les rôles et l’organisation.'] },
    t: { b: ['Rigueur à développer dans les rôles.'], n: ['Méthode à améliorer.'], x: ['Manque de rigueur.'] } },
    1: { p: { b: ['{S} a besoin d’aide pour s’organiser et tenir les rôles confiés.'], n: ['{S} peine à s’organiser et à tenir les rôles confiés.'],
      x: ['Les rôles confiés ne sont pas assumés.', '{S} n’assume pas les rôles confiés.'] },
    t: { b: ['Organisation à construire.'], n: ['Rôles peu assumés.'], x: ['Rôles non assumés.'] } },
  },
  comportement: {
    4: { p: ['{S} a un comportement exemplaire, respectueux de tous.', 'Le comportement est exemplaire envers les camarades comme envers l’adulte.'], t: ['Comportement exemplaire.'] },
    3: { p: ['{S} a un comportement correct et respectueux.', '{S} respecte les règles et ses camarades.', 'Le comportement est correct et respectueux.'], t: ['Comportement correct.', 'Attitude respectueuse.'] },
    2: { p: { b: ['{S} doit veiller à mieux respecter les consignes.', 'Le comportement en cours doit encore gagner en sérénité.', 'L’attitude en cours reste à améliorer.',
      'Un comportement plus posé aiderait à mieux progresser.'],
      n: ['Le comportement est parfois à reprendre.', 'L’attitude en cours est encore inégale.', 'Le comportement manque encore de régularité.'],
      x: ['{S} doit impérativement mieux respecter les consignes.', 'Le comportement en cours n’est pas satisfaisant.', 'L’attitude en cours doit changer.'] },
      t: { b: ['Respect des consignes à améliorer.', 'Attitude en cours à améliorer.'], n: ['Comportement parfois à reprendre.', 'Attitude inégale.'], x: ['Comportement à corriger.', 'Attitude à revoir.'] } },
    1: { p: { b: ['Le comportement doit s’améliorer pour progresser sereinement.', 'Le respect des règles et des camarades doit devenir une priorité.'],
      n: ['Le comportement pose problème en cours.', 'L’attitude en cours pose problème.', 'Le comportement freine nettement les progrès.'],
      x: ['Le comportement est inacceptable et nuit au travail de la classe.', 'Le comportement est inacceptable et nuit au travail de tous.', 'Le comportement est inacceptable et perturbe la classe.'] },
    t: { b: ['Comportement à améliorer nettement.'], n: ['Comportement problématique.'], x: ['Comportement inacceptable.'] } },
  },
  progression: {
    4: { p: ['{S} a nettement progressé {ce}.', 'Les progrès de {P} sont remarquables {ce}.'], t: ['Très nets progrès.', 'Progrès remarquables.', 'Nets progrès.'] },
    3: { p: ['{S} est en progrès {ce}.', 'Les progrès sont réguliers et encourageants.'], t: ['En progrès.', 'Progrès encourageants.'] },
    2: { p: { b: ['Les résultats sont stables : {s} peut encore progresser.', 'Le niveau est stable : {s} peut encore progresser.'], n: ['Les résultats sont stables.', 'Le niveau reste stable.'],
      x: ['Les résultats stagnent.', 'Le niveau stagne.', '{S} ne progresse plus.'] },
      t: { b: ['Résultats stables.', 'Niveau stable.'], n: ['Résultats stables.', 'Niveau stable.'], x: ['Résultats qui stagnent.', 'Niveau qui stagne.'] } },
    1: { p: { b: ['Les résultats sont en baisse {ce} : il faut se ressaisir.', 'Le niveau baisse {ce} : il faut se ressaisir.'], n: ['Les résultats sont en baisse {ce}.', 'Le niveau est en baisse {ce}.'],
      x: ['Les résultats sont en net recul {ce}.', 'Le niveau est en net recul {ce}.', '{S} est en net recul {ce}.'] },
      t: { b: ['Résultats en baisse : se ressaisir.', 'Niveau en baisse : se ressaisir.'], n: ['Résultats en baisse.', 'Niveau en baisse.'], x: ['Net recul des résultats.', 'Niveau en net recul.'] } },
  },
};
// Progression « stable » d'un élève qui a déjà un bon niveau : on le dit autrement.
const STABLE_BON_APPR = { p: ['{S} maintient son bon niveau.', 'Les résultats restent d’un bon niveau.'], t: ['Bon niveau maintenu.'] };

// (Le bilan ouvre l'appréciation : il commence par le prénom.)
const BILANS_APPR = {
  periode: { 4: ['{S} réalise un excellent {per}.', '{S} réalise un très bon {per}.', '{S} signe un excellent {per}.', '{S} réussit pleinement son {per}.', '{S} livre un {per} remarquable.', '{S} accomplit un très bon {per}.'],
    3: ['{S} réalise un bon {per}.', '{S} réalise un {per} satisfaisant.', '{S} réalise un {per} d’un bon niveau.', '{S} signe un bon {per}.', '{S} réussit son {per}.', '{S} dresse un bilan positif de ce {per}.', '{S} mène un {per} sérieux et réussi.'],
    2: { b: ['{S} réalise un {per} encourageant, mais encore inégal.', '{S} réalise un {per} encourageant, à confirmer.', '{S} réalise un {per} en demi-teinte, avec des points encourageants.', '{S} signe un {per} contrasté, avec de réels points d’appui.', '{S} connaît un {per} inégal, mais prometteur.'],
      n: ['{S} réalise un {per} inégal.', '{S} réalise un {per} moyen.', '{S} signe un {per} en demi-teinte.', '{S} connaît un {per} irrégulier.'], x: ['{S} réalise un {per} trop juste.', '{S} réalise un {per} en dessous de ses possibilités.', '{S} signe un {per} insuffisant au regard de ses moyens.'] },
    1: { b: ['{S} traverse un {per} difficile.', '{S} connaît un {per} compliqué.', '{S} vit un {per} difficile.'], n: ['{S} traverse un {per} difficile.', '{S} réalise un {per} décevant.', '{S} connaît un {per} difficile.'], x: ['{S} réalise un {per} très insuffisant.', '{S} réalise un {per} nettement insuffisant.', '{S} réalise un {per} préoccupant.'] } },
  annee: { 4: ['{S} réalise une excellente année.', '{S} réalise une très bonne année.', '{S} signe une excellente année.', '{S} réussit pleinement son année.', '{S} livre une année remarquable.'],
    3: ['{S} réalise une bonne année.', '{S} réalise une année satisfaisante.', '{S} réalise une année d’un bon niveau.', '{S} signe une bonne année.', '{S} réussit son année.', '{S} mène une année sérieuse et réussie.'],
    2: { b: ['{S} réalise une année encourageante, mais inégale.', '{S} réalise une année encourageante, qui reste à confirmer.', '{S} réalise une année en demi-teinte, avec des points encourageants.', '{S} signe une année contrastée, avec de réels points d’appui.'],
      n: ['{S} réalise une année mitigée.', '{S} signe une année en demi-teinte.', '{S} connaît une année irrégulière.'], x: ['{S} réalise une année trop juste.', '{S} réalise une année en dessous de ses possibilités.', '{S} signe une année insuffisante au regard de ses moyens.'] },
    1: { b: ['{S} traverse une année difficile.', '{S} connaît une année compliquée.'], n: ['{S} traverse une année difficile.', '{S} connaît une année décevante.'], x: ['{S} réalise une année très insuffisante.', '{S} réalise une année nettement insuffisante.', '{S} réalise une année préoccupante.'] } },
};
// Bilan d'ensemble correct d'un élève en retrait par rapport à sa classe (jamais « satisfaisant » sans nuance),
// ou bon bilan d'un élève parmi les meilleurs de la classe (voir positionClasse).
const BILANS_CLASSE_APPR = {
  // (En retrait : jamais comparé aux camarades dans le texte lu par la famille ; la marge de progrès, le potentiel.)
  retrait: { periode: ['{S} réalise un {per} correct, avec encore une marge de progrès.', '{S} réalise un {per} correct et peut viser plus haut.', '{S} réalise un {per} correct, à confirmer.',
      '{S} réalise un {per} correct et a les moyens d’aller plus loin.'],
    annee: ['{S} réalise une année correcte, avec encore une marge de progrès.', '{S} réalise une année correcte et peut viser plus haut.', '{S} réalise une année correcte, à confirmer.',
      '{S} réalise une année correcte et a les moyens d’aller plus loin.'] },
  tete: { periode: ['{S} réalise un bon {per} et se place parmi les meilleurs de la classe.', '{S} réalise un {per} réussi, parmi les meilleurs de la classe.', '{S} réalise un {per} réussi, parmi les meilleurs élèves.'],
    annee: ['{S} réalise une bonne année et se place parmi les meilleurs de la classe.', '{S} réalise une année réussie, parmi les meilleurs de la classe.', '{S} réalise une année réussie, parmi les meilleurs élèves.'] },
};
// Résultats corrects, mais en retrait par rapport à la classe (niveau 3 plafonné) ; quand le bilan l'a déjà dit :
// des résultats « honorables », sans redire la classe (pas de « bons résultats » juste après « en retrait »).
// (Sans comparaison avec la classe dans le texte : la marge de progrès, le potentiel.)
const RETRAIT_APPR = { p: ['{S} obtient des résultats corrects{apsa}, qui peuvent encore progresser.', 'Les résultats{apsa} sont corrects, avec encore une marge de progrès.',
  '{S} obtient des résultats corrects{apsa} et a les moyens d’aller plus loin.', 'Les résultats{apsa} sont encourageants et peuvent encore s’améliorer.',
  '{S} progresse à son rythme{apsa} et peut viser plus haut.'],
  t: ['Résultats corrects{apsa}, perfectibles.', 'Résultats corrects{apsa}, à confirmer.'] };
// (Après une liaison d'opposition, « Néanmoins, … » : une nuance, pas un compliment.)
const RETRAIT_DIT_APPR = { p: ['Les résultats{apsa} peuvent encore progresser.', '{S} dispose encore d’une marge de progrès{apsa}.', 'Les résultats{apsa} restent perfectibles.'],
  t: ['Résultats{apsa} encore perfectibles.', 'Marge de progrès{apsa}.'] };

// Objectifs (verbe à l'infinitif) : un axe de progrès général, selon la rubrique la plus faible
// (pas une compétence précise : « maintenir ses efforts », « fournir davantage de travail pour consolider ses acquis »…).
const OBJECTIFS_APPR = {
  // (Pas de « trouver davantage d’envie » : jugé maladroit dans un bulletin.)
  attitude: ['s’investir plus régulièrement', 'fournir davantage d’efforts en cours', 's’investir à chaque cours', 'se montrer plus volontaire',
    's’impliquer pleinement dans chaque séance', 's’engager pleinement dans chaque activité proposée', 's’engager avec constance', 'persévérer davantage'],
  absences: ['gagner en assiduité', 'venir en cours plus régulièrement', 'ne manquer aucune séance'],
  comportement: ['continuer ses efforts vis-à-vis de son comportement', 'mieux respecter les consignes et les camarades', 'adopter une attitude plus constructive en cours',
    'se concentrer davantage en cours'],
  methodo: ['s’impliquer davantage dans les rôles (arbitre, juge, observateur)', 'gagner en rigueur et en méthode', 'mieux s’organiser dans le travail de groupe',
    'tenir les rôles confiés avec plus de sérieux', 'mieux organiser son travail'],
  securite: ['respecter et faire respecter les règles de sécurité'],
  moteur: ['persévérer pour améliorer ses performances', 'fournir davantage de travail pour progresser', 'gagner en efficacité par un entraînement régulier', 'chercher à se dépasser dans les activités',
    'travailler avec plus d’intensité', 'oser davantage dans les activités', 's’entraîner avec régularité',
    'fournir davantage de travail et oser plus', 's’entraîner régulièrement'],
  // (Compréhensibles par les parents : pas de « fixer ses apprentissages », « savoir-faire », « réinvestir ».)
  competences: ['fournir davantage de travail pour consolider ses acquis', 'consolider ses acquis par un travail régulier', 'mettre davantage en pratique les conseils donnés en cours',
    'réutiliser les conseils donnés en cours', 's’appliquer davantage dans les exercices proposés', 'prêter plus d’attention aux conseils pour progresser',
    'retenir et réutiliser ce qui est travaillé en cours', 'refaire avec soin ce qui est travaillé en cours', 'appliquer les conseils reçus', 'consolider ses acquis',
    's’appliquer davantage', 'suivre davantage les conseils', 's’engager pleinement dans chaque activité proposée'],
  progression: ['se remobiliser pour retrouver son meilleur niveau', 'maintenir ses efforts pour retrouver de la régularité', 'se remobiliser dans la durée',
    'retrouver son niveau habituel'],
  regularite: ['retrouver de la régularité dans ses résultats', 'maintenir ses efforts dans la durée', 'gagner en constance'],
  haut: ['maintenir ses efforts', 'conserver cette belle dynamique', 'viser l’excellence', 'garder ce niveau d’investissement', 'continuer sur cette lancée', 'garder cette exigence'],
  // Savoir-être (voir THEMES_SE_APPR ; l'investissement prend ceux de l'attitude).
  equipe: ['mieux coopérer avec ses partenaires', 's’appuyer davantage sur ses partenaires', 'se mettre davantage au service du groupe',
    'travailler plus volontiers avec les autres', 'faire preuve de plus d’esprit d’équipe', 'accepter de travailler avec chacun',
    'trouver sa place dans le groupe', 'aider davantage ses camarades', 'écouter davantage ses partenaires', 'encourager ses camarades', 'jouer collectif', 'aider ses camarades'],
  emotions: ['mieux gérer ses émotions', 'apprendre à garder son calme', 'mieux maîtriser ses réactions', 'garder son sang-froid dans les moments difficiles',
    'mieux accepter l’échec', 'apprendre à gérer sa frustration', 'prendre du recul dans les moments tendus', 'garder son calme', 'canaliser ses émotions'],
  respect: ['mieux respecter les autres', 'adopter une attitude plus respectueuse envers chacun', 'faire preuve de plus de respect envers les autres',
    'mieux accepter les décisions et les règles du jeu', 'faire preuve de tolérance et de fair-play', 'adopter une attitude plus bienveillante',
    'entretenir des relations apaisées avec ses camarades', 'respecter chacun de ses camarades', 'accepter plus sereinement les décisions de l’arbitre', 'respecter chacun', 'gagner en fair-play'],
  // (Ni « travailler dans le calme » ni « se poser en cours » : refusés par l'enseignant.)
  conduite: ['se concentrer davantage en cours', 'mieux écouter les consignes', 'gagner en attention en cours', 'fournir un travail plus sérieux',
    'canaliser son énergie au service des apprentissages', 'éviter les bavardages en cours', 'adopter une attitude propice au travail', 'écouter les consignes', 'gagner en concentration'],
};

// Savoir-être, niveaux 1 et 2 : phrases du style « Phrases » et « Télégraphique » (l'investissement prend celles de
// l'attitude), puis compléments du style « Liées » (après une liaison : « Toutefois, … »).
const PHRASES_SE_APPR = {
  equipe: {
    2: { p: { b: ['{S} doit encore apprendre à mieux travailler avec ses partenaires.', 'Le travail avec les partenaires reste à améliorer.',
      'L’entraide avec les camarades reste à développer.', 'Le travail collectif demande encore plus d’ouverture aux autres.', 'L’écoute des partenaires reste à développer.', 'L’entraide reste à développer.', 'L’esprit d’équipe reste à affirmer.', 'L’ouverture aux autres reste à cultiver.'],
      n: ['La coopération avec les partenaires reste fragile.', '{S} coopère encore difficilement avec ses partenaires.', 'L’entraide reste encore timide.',
        'La place au sein du groupe reste à trouver.', '{S} s’intègre encore difficilement au groupe.', 'L’esprit d’équipe reste fragile.'],
      x: ['{S} doit nettement mieux coopérer avec ses partenaires.', 'La coopération avec les partenaires est insuffisante.', 'Le jeu collectif souffre d’un manque d’ouverture aux autres.',
        'Le repli sur soi pénalise le collectif.', 'L’esprit d’équipe fait défaut.', 'L’entraide est insuffisante.'] },
    t: { b: ['Coopération avec les partenaires à développer.', 'Esprit d’équipe à développer.', 'Entraide à développer.'], n: ['Coopération avec les partenaires fragile.', 'Esprit d’équipe fragile.', 'Entraide timide.'],
      x: ['Coopération avec les partenaires insuffisante.', 'Esprit d’équipe insuffisant.', 'Manque d’ouverture aux autres.'] } },
    1: { p: { b: ['{S} a encore beaucoup de mal à travailler avec ses partenaires.', 'Le travail en équipe reste difficile : il faut s’ouvrir aux autres.',
      'Trouver sa place dans le groupe reste un vrai défi.', 'L’ouverture aux autres est une priorité.'],
      n: ['{S} peine à coopérer avec ses partenaires.', 'Le travail avec les partenaires pose problème.', 'L’intégration au sein du groupe reste difficile.', 'L’esprit d’équipe manque nettement.'],
      x: ['{S} refuse trop souvent de coopérer avec ses partenaires.', 'Le manque de coopération pénalise le groupe.', 'L’esprit d’équipe fait cruellement défaut.',
        'Le refus de travailler avec certains camarades pénalise le groupe.'] },
    t: { b: ['Travail d’équipe à construire.', 'Esprit d’équipe à construire.', 'Place dans le groupe à trouver.'], n: ['Coopération très difficile.', 'Esprit d’équipe absent.', 'Intégration au groupe difficile.'],
      x: ['Coopération quasi absente.', 'Refus de coopérer.'] } },
  },
  emotions: {
    2: { p: { b: ['{S} doit apprendre à mieux gérer ses émotions.', 'La gestion des émotions reste à travailler.', 'La gestion de la frustration reste à travailler.',
      'Garder son calme dans les moments tendus reste un objectif.', 'Les réactions à chaud restent à mieux contrôler.', 'La maîtrise de soi reste à construire.', 'Les réactions restent à mieux canaliser.', 'Le sang-froid reste à acquérir.'],
      n: ['La gestion des émotions reste fragile.', '{S} gère encore difficilement ses émotions.', 'La frustration prend encore parfois le dessus.',
        'Les réactions face à l’échec restent parfois excessives.', 'La maîtrise de soi reste fragile.', 'Les réactions sont parfois vives.'],
      x: ['{S} doit mieux maîtriser ses émotions en cours.', 'La maîtrise de soi fait encore défaut.', 'Les émotions sont encore trop mal gérées.',
        'Les réactions excessives nuisent au bon déroulement des séances.', 'Les débordements d’humeur ne sont pas acceptables.', 'Les réactions sont trop vives.'] },
    t: { b: ['Gestion des émotions à travailler.', 'Émotions à mieux gérer.', 'Frustration à mieux gérer.'], n: ['Gestion des émotions fragile.', 'Émotions encore mal gérées.', 'Réactions parfois excessives.'],
      x: ['Maîtrise de soi insuffisante.', 'Gestion des émotions insuffisante.', 'Réactions excessives.'] } },
    1: { p: { b: ['{S} a encore beaucoup de mal à gérer ses émotions.', 'La gestion des émotions reste difficile : il faut apprendre à garder son calme.',
      'Apprendre à gérer la frustration doit devenir une priorité.', 'Garder son calme est une priorité.'],
      n: ['{S} peine à gérer ses émotions.', 'La gestion des émotions pose problème.', 'Les réactions excessives sont trop fréquentes.', 'Les réactions vives sont fréquentes.'],
      x: ['Le manque de maîtrise de soi nuit au travail du groupe.', '{S} ne parvient pas à maîtriser ses émotions.', 'Les débordements répétés perturbent le groupe.', 'Les emportements doivent cesser.'] },
    t: { b: ['Gestion des émotions à construire.', 'Émotions difficiles à gérer.'], n: ['Émotions mal gérées.', 'Gestion des émotions difficile.', 'Réactions excessives fréquentes.'],
      x: ['Manque de maîtrise de soi.', 'Émotions non contrôlées.', 'Débordements répétés.'] } },
  },
  // (Relations avec les autres : respect, fair-play, bienveillance, décisions acceptées. Le comportement en classe, lui,
  // est dans « conduite ».)
  respect: {
    2: { p: { b: ['{S} doit veiller à son attitude envers les autres.', 'Le respect des camarades reste à consolider.', 'Plus de fair-play est attendu.', 'Le respect d’autrui reste à consolider.', 'L’écoute des autres reste à développer.', 'Plus de respect envers chacun est attendu.', 'Les relations aux autres restent à apaiser.',
      'Plus de bienveillance envers les camarades est attendue.', 'Les relations avec les camarades méritent plus d’attention.',
      'Un peu plus de fair-play rendrait les échanges plus sereins.', 'Le respect des autres doit devenir un réflexe.'],
      n: ['Les relations avec les autres restent fragiles.', 'Le respect des autres est encore inégal.', 'L’attitude envers les camarades manque parfois de respect.',
        '{S} manque parfois de bienveillance envers les autres.', 'Le fair-play fait encore parfois défaut.', 'L’acceptation des décisions reste difficile.', 'Le fair-play reste inégal.', 'Le respect d’autrui reste inégal.', 'Les relations aux autres restent tendues.'],
      x: ['{S} doit nettement mieux respecter les autres.', 'Le respect des autres est insuffisant.', 'L’attitude envers les camarades n’est pas acceptable.',
        'Le manque de fair-play nuit aux échanges.', 'Les remarques déplacées envers les camarades doivent cesser.', 'Le respect d’autrui fait défaut.', 'Le fair-play fait défaut.'] },
    t: { b: ['Respect des camarades à consolider.', 'Attitude envers les autres à revoir.', 'Fair-play à développer.', 'Bienveillance à développer.'],
      n: ['Respect des autres inégal.', 'Relations avec les autres fragiles.', 'Fair-play inégal.'],
      x: ['Respect des autres insuffisant.', 'Attitude envers les autres à corriger.', 'Manque de fair-play.'] } },
    1: { p: { b: ['Le respect des autres doit devenir une priorité.', '{S} doit apprendre à mieux respecter les autres.',
      'Les relations avec les camarades doivent s’apaiser.', 'Une attitude respectueuse envers chacun est indispensable.', 'Le respect d’autrui est une priorité.'],
      n: ['Les relations avec les autres posent problème.', '{S} peine à respecter les autres.', 'Les conflits avec les camarades sont trop fréquents.',
        'L’attitude envers les camarades est souvent irrespectueuse.', 'Les conflits sont trop fréquents.'],
      x: ['Le manque de respect envers les autres est inacceptable.', '{S} ne respecte pas les autres.', 'Les attitudes irrespectueuses envers les camarades doivent cesser.', 'Le respect d’autrui fait gravement défaut.'] },
    t: { b: ['Respect des autres à construire.', 'Relations avec les autres à apaiser.'], n: ['Relations avec les autres difficiles.', 'Respect des autres défaillant.', 'Conflits fréquents.'],
      x: ['Manque de respect envers les autres.', 'Attitude irrespectueuse envers les autres.'] } },
  },
  // Comportement en classe (écoute, concentration, consignes, bavardages) : ce qui gêne les apprentissages.
  conduite: {
    2: { p: { b: ['{S} doit adopter une attitude plus posée en cours.', 'Le comportement en classe doit encore progresser.', 'L’écoute des consignes reste à améliorer.',
      'Plus de concentration en cours permettrait de mieux progresser.', 'Une attitude plus sérieuse en cours aiderait à mieux apprendre.', 'L’attention en cours reste à renforcer.', 'La concentration reste à travailler.', 'Plus de calme en cours est attendu.', 'Le sérieux en classe reste à affirmer.'],
      n: ['Le comportement en classe reste irrégulier.', 'Des moments de dissipation freinent les apprentissages.', '{S} se disperse encore trop souvent en cours.',
        'L’attention en cours reste fluctuante.', 'L’attitude en classe manque encore de sérieux.', 'Les bavardages freinent les progrès.', 'La concentration fait parfois défaut.', 'Le sérieux en classe reste inégal.'],
      x: ['Le comportement en classe freine les apprentissages.', '{S} doit impérativement adopter une attitude plus sérieuse en cours.',
        'Les bavardages et l’agitation nuisent au travail.', 'L’attitude en classe n’est pas satisfaisante.', 'Le manque de concentration en cours pénalise les progrès.', 'Les bavardages sont trop fréquents.', 'La concentration fait défaut.'] },
    t: { b: ['Comportement en cours à améliorer.', 'Concentration en cours à développer.', 'Écoute des consignes à renforcer.'],
      n: ['Comportement en cours irrégulier.', 'Attention fluctuante en cours.', 'Trop de dispersion en cours.'],
      x: ['Comportement en cours insuffisant.', 'Agitation qui freine les apprentissages.', 'Manque de sérieux en cours.'] } },
    1: { p: { b: ['Le comportement en classe doit devenir une priorité.', '{S} doit gagner en attention en cours pour pouvoir progresser.',
      'Une attitude plus calme en cours est indispensable pour avancer.', 'Plus de calme en cours est indispensable.'],
      n: ['Le comportement en classe gêne les apprentissages.', '{S} perturbe trop souvent le déroulement des séances.', 'Le manque d’attention en cours pose problème.',
        'L’agitation en classe empêche de progresser.', 'L’agitation en cours freine tout progrès.'],
      x: ['Le comportement en classe est inacceptable et compromet les apprentissages.', '{S} perturbe régulièrement le cours.',
        'L’attitude en cours nuit au travail de toute la classe.', 'Les perturbations du cours doivent cesser.'] },
    t: { b: ['Comportement en cours à reprendre.', 'Attitude en cours à construire.'], n: ['Comportement qui gêne les apprentissages.', 'Perturbe le cours.'],
      x: ['Comportement inacceptable en cours.', 'Perturbations répétées du cours.'] } },
  },
};
const LIEES_SE_APPR = {
  equipe: {
    // (Des tournures courtes, et sans « travail » ni « partenaires » : la phrase principale ou l'objectif les disent souvent.)
    2: { b: ['{il} doit encore apprendre à travailler avec ses partenaires', 'le travail avec ses partenaires reste à améliorer', 'la coopération avec ses partenaires reste à développer',
      'l’esprit d’équipe reste à développer', '{il} doit s’ouvrir davantage aux autres', 'l’entraide avec ses camarades reste à développer',
      '{il} gagnerait à s’ouvrir davantage au groupe'],
      n: ['la coopération avec ses partenaires reste fragile', '{il} coopère encore difficilement avec ses partenaires', 'l’esprit d’équipe reste fragile',
        'l’entraide reste encore timide', '{il} s’intègre encore difficilement au groupe', 'sa place dans le collectif reste à trouver'],
      x: ['{il} doit nettement mieux coopérer avec ses partenaires', 'la coopération avec ses partenaires est insuffisante', 'l’esprit d’équipe fait défaut',
        'son manque d’ouverture pénalise le collectif'] },
    1: { b: ['{il} a encore beaucoup de mal à travailler avec ses partenaires', 'le travail en équipe reste difficile pour {lui|elle}',
      'l’esprit d’équipe lui fait encore défaut', '{il} doit apprendre à s’ouvrir aux autres', '{il} doit encore trouver sa place dans le groupe'],
      n: ['{il} peine à coopérer avec ses partenaires', 'le travail avec ses partenaires pose problème', 'la coopération reste très difficile',
        'son intégration dans le groupe reste difficile'],
      x: ['{il} refuse trop souvent de coopérer avec ses partenaires', 'son manque de coopération pénalise le groupe', 'l’esprit d’équipe fait défaut',
        'son refus de travailler avec certains camarades pénalise le groupe'] },
  },
  emotions: {
    2: { b: ['{il} doit apprendre à mieux gérer ses émotions', 'la gestion de ses émotions reste à travailler', 'la maîtrise de soi reste à construire',
      'la gestion de la frustration reste à travailler', '{il} doit apprendre à garder son calme dans les moments tendus'],
      n: ['la gestion de ses émotions reste fragile', '{il} gère encore difficilement ses émotions', 'la maîtrise de soi reste fragile',
        'la frustration prend encore parfois le dessus', 'ses réactions face à l’échec restent parfois excessives'],
      x: ['{il} doit mieux maîtriser ses émotions', 'la maîtrise de soi lui fait encore défaut', 'ses réactions excessives nuisent au bon déroulement des séances'] },
    1: { b: ['{il} a encore beaucoup de mal à gérer ses émotions', 'la gestion de ses émotions reste difficile', 'la maîtrise de soi lui fait encore défaut',
      '{il} doit apprendre à gérer sa frustration'],
      n: ['{il} peine à gérer ses émotions', 'la gestion de ses émotions pose problème', 'la maîtrise de soi pose problème', 'ses réactions excessives sont trop fréquentes'],
      x: ['son manque de maîtrise de soi nuit au travail du groupe', '{il} ne parvient pas à maîtriser ses émotions', 'ses débordements répétés perturbent le groupe'] },
  },
  respect: {
    2: { b: ['{il} doit veiller à son attitude envers les autres', 'son rapport aux autres reste à améliorer', '{il} doit se montrer plus {respectueux|respectueuse} envers chacun',
      'le respect de ses camarades reste à consolider', 'plus de bienveillance envers ses camarades est attendue', 'ses relations avec les autres méritent plus d’attention',
      'un peu plus de fair-play rendrait les échanges plus sereins', 'son fair-play reste à développer', 'le respect d’autrui reste à consolider'],
      n: ['ses relations avec les autres restent fragiles', 'le respect des autres est encore inégal', '{il} manque parfois de bienveillance envers ses camarades',
        'son fair-play reste inégal', '{il} accepte encore difficilement les décisions'],
      x: ['{il} doit nettement mieux respecter les autres', 'le respect des autres est insuffisant', 'son attitude envers ses camarades n’est pas acceptable',
        'son manque de fair-play nuit aux échanges'] },
    1: { b: ['le respect des autres doit devenir une priorité', '{il} doit apprendre à mieux respecter les autres', 'son attitude envers chacun doit changer',
      'ses relations avec ses camarades doivent s’apaiser'],
      n: ['ses relations avec les autres posent problème', '{il} peine à respecter les autres', 'les conflits avec ses camarades sont trop fréquents',
        'son attitude envers ses camarades est souvent irrespectueuse'],
      x: ['son manque de respect envers les autres est inacceptable', '{il} ne respecte pas les autres', 'ses attitudes irrespectueuses doivent cesser'] },
  },
  conduite: {
    2: { b: ['{il} doit adopter une attitude plus posée en cours', 'son comportement en classe doit encore progresser', 'une meilleure écoute des consignes l’aiderait à progresser',
      '{il} gagnerait à être plus {attentif|attentive} en cours', 'plus de concentration en cours lui permettrait d’aller plus loin'],
      n: ['son comportement en classe reste irrégulier', '{il} se disperse encore trop souvent en cours', 'des moments d’agitation freinent ses apprentissages',
        'son attention en cours reste fluctuante', 'son attitude en classe manque encore de sérieux'],
      x: ['son comportement en classe freine ses apprentissages', 'ses bavardages nuisent à son travail', '{il} doit se montrer nettement plus {sérieux|sérieuse} en cours',
        'son manque de concentration pénalise ses progrès'] },
    1: { b: ['son comportement en classe doit devenir une priorité', '{il} doit gagner en attention en cours pour progresser', 'une attitude plus calme en cours est indispensable'],
      n: ['son comportement en classe gêne ses apprentissages', '{il} perturbe trop souvent les séances', 'son agitation en cours l’empêche de progresser',
        'son manque d’attention pose problème'],
      x: ['son comportement en classe compromet ses apprentissages', '{il} perturbe régulièrement le cours', 'son attitude nuit au travail de toute la classe'] },
  },
  engagement: {
    2: { b: ['son engagement reste encore irrégulier', '{il} doit s’investir plus régulièrement'],
      n: ['son investissement reste irrégulier', 'son engagement reste inégal'],
      x: ['son investissement est insuffisant', '{il} doit s’investir davantage'] },
    1: { b: ['{il} doit s’investir davantage à chaque cours', 'son engagement reste trop timide'],
      n: ['{il} s’investit trop peu', 'son investissement est trop faible'],
      x: ['son investissement est très insuffisant', '{il} ne s’investit pas assez'] },
  },
};
// Thèmes de savoir-être à dire (voir THEMES_SE_APPR) → { comp, comport }. comp : dit par la rubrique « compétences »,
// sauf si la rubrique du thème (attitude, comportement), cochée, dit déjà la difficulté ; le niveau des compétences
// redevient alors celui des seuls degrés (sauf niveau choisi à la main). comport : dit par la rubrique « comportement ».
// (Modifie niv.)
function themesSEAppr(a, niv, actives, perso = {}) {
  perso ||= {};
  let comp = a.details.themeCompetences || null;
  let comport = actives.includes('comportement') && niv.comportement && niv.comportement <= 2 ? a.details.themeComportement || null : null;
  if (comp) {
    const k = THEMES_SE_APPR[comp].rubrique, nTh = a.details.savoirEtre.find(x => x.theme === comp)?.n;
    // (Rubrique du thème cochée : c'est elle qui le dit, au niveau du thème au plus — pas « Il respecte les règles »
    // à côté d'un critère « respect » au degré 1 —, sauf niveau choisi à la main.)
    if (actives.includes(k) && niv[k] && !(k in perso) && nTh) niv[k] = Math.min(niv[k], nTh);
    if (actives.includes(k) && niv[k] && niv[k] <= 2) {
      if (k === 'comportement' && !comport) comport = comp;
      comp = null;
      if (!('competences' in perso)) niv.competences = a.details.niveauCompetencesSeul;
    }
  }
  // (Niveau des compétences remonté à la main : plus de difficulté à nommer.)
  if (comp && !(niv.competences <= 2)) comp = null;
  return { comp, comport };
}
// Objectif tiré d'un thème de savoir-être (« mieux coopérer avec ses partenaires ») plutôt que « consolider ses acquis ».
function objectifSEAppr(o, th) {
  const t = o.cle === 'competences' ? th.comp : o.cle === 'comportement' ? th.comport : null;
  const k = t === 'engagement' ? 'attitude' : t;
  return k && objectifsAppr()[k]?.length ? { cle: k } : o;
}
// Banque de phrases d'un thème (style « Phrases » / « Télégraphique »).
const phrasesSEAppr = (theme, n) => (theme === 'engagement' ? PHRASES_APPR.attitude[n] : PHRASES_SE_APPR[theme]?.[n]);

// Petit hasard reproductible : la même graine donne toujours la même formulation.
function hasardAppr(texte) {
  let h = 2166136261;
  for (const ch of texte) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}
const choisirAppr = (liste, graine) => liste[Math.floor(hasardAppr(graine) * liste.length)];
const selonTon = (x, ton) => (Array.isArray(x) ? x : x[ton[0] === 'b' ? 'b' : ton[0] === 'e' ? 'x' : 'n']);

/* ---------- Objectif dit à l'élève (ici et dans l'espace PP, pp.js) ----------
   Un but est écrit à l'infinitif, à la 3e personne (« consolider ses acquis », « s’investir davantage »). Pour varier
   la phrase d'objectif, l'appli le dit aussi à l'élève : « Je te conseille de consolider tes acquis »,
   « Afin de progresser, consolide tes acquis » (au vouvoiement : « vos acquis », « consolidez »). */
// Impératif des verbes qui ne sont pas en -er : [tu, vous].
const IMPERATIFS_APPR = {
  fournir: ['fournis', 'fournissez'], investir: ['investis', 'investissez'], approfondir: ['approfondis', 'approfondissez'],
  venir: ['viens', 'venez'], maintenir: ['maintiens', 'maintenez'], apprendre: ['apprends', 'apprenez'], prendre: ['prends', 'prenez'],
  reprendre: ['reprends', 'reprenez'], mettre: ['mets', 'mettez'], poursuivre: ['poursuis', 'poursuivez'],
  revoir: ['revois', 'revoyez'], refaire: ['refais', 'refaites'], réagir: ['réagis', 'réagissez'],
};
// → { tu : infinitif à la 2e personne (« t’investir », « tes acquis »), deTu : « de … » / « d’… », imp : impératif ou null }
function butAdresse(but, vous = false) {
  const poss = vous ? { ses: 'vos', son: 'votre', sa: 'votre' } : { ses: 'tes', son: 'ton', sa: 'ta' };
  const adresser = t => t.replace(/(^|\s)(ses|son|sa)(?=\s)/g, (x, a, p) => a + poss[p])
    .replace(/(^|\s)se /g, `$1${vous ? 'vous' : 'te'} `).replace(/(^|\s)s’/g, `$1${vous ? 'vous ' : 't’'}`);
  const tu = adresser(but);
  const deTu = (/^[aeiouâàéèêîôû]/i.test(tu) ? 'd’' : 'de ') + tu;
  // Impératif : « mieux s’organiser … » → « organise-toi mieux … » ; inconnu ou deux verbes (« respecter et faire
  // respecter ») : pas d'impératif.
  let imp = null;
  const m = but.match(/^(mieux )?(se |s’)?([a-zàâçéèêëîïôûù]+)(.*)$/);
  if (m && !/\bet [a-zé]+(er|ir|re)\b/.test(m[4])) {
    const [, adv, pron, verbe, reste] = m;
    let f = IMPERATIFS_APPR[verbe]?.[vous ? 1 : 0];
    if (!f && verbe.endsWith('er')) {
      const radical = verbe.slice(0, -2);
      f = vous ? radical + 'ez' : radical.replace(/é([^aeiouyéèêàâîôû]+)$/, 'è$1') + 'e'; // (persévérer → persévère)
    }
    if (f) imp = f + (pron ? (vous ? '-vous' : '-toi') : '') + (adv ? ' mieux' : '') + adresser(reste);
  }
  return { tu, deTu, imp };
}

/* ---------- Vouvoiement (réglage « Adresse ») ----------
   Le texte est rédigé à la 3e personne, puis dit à l'élève : « Léa réalise un bon trimestre. Elle doit s’investir
   davantage dans ses rôles. » → « Vous réalisez un bon trimestre. Vous devez vous investir davantage dans vos rôles. »
   Sujet (prénom, il / elle) + verbe, « Qu’elle garde… » → « Gardez… », « de Léa », « l’ / lui / la », possessifs,
   verbes pronominaux à l'infinitif. */
// Verbe à la 3e personne du singulier → 2e personne du pluriel.
const VOUS_IRREG_APPR = {
  est: 'êtes', a: 'avez', fait: 'faites', doit: 'devez', peut: 'pouvez', sait: 'savez', va: 'allez', veut: 'voulez', dit: 'dites',
  vit: 'vivez', suit: 'suivez', poursuit: 'poursuivez', écrit: 'écrivez', lit: 'lisez', croit: 'croyez', voit: 'voyez', conduit: 'conduisez',
  construit: 'construisez', produit: 'produisez', sort: 'sortez', part: 'partez', sert: 'servez', sent: 'sentez', ressent: 'ressentez',
  bat: 'battez', combat: 'combattez', débat: 'débattez', résout: 'résolvez', boit: 'buvez', reçoit: 'recevez', aperçoit: 'apercevez', rit: 'riez',
  court: 'courez', parcourt: 'parcourez', conclut: 'concluez', appelle: 'appelez', rappelle: 'rappelez', jette: 'jetez', rejette: 'rejetez',
  soit: 'soyez', ait: 'ayez', fasse: 'faites', sache: 'sachez', puisse: 'puissiez',
};
// (Verbes en e muet + consonne + er : « mène » → « menez » ; les autres « è » redeviennent « é » : « gère » → « gérez ».)
const E_MUET_APPR = /^(a|em|pro|ra)?mène$|^(é|en|sou|re)?lève$|^achève$|^pèse$|^achète$|^gèle$/;
function verbeVousAppr(v, mode = 'ind') {
  const m = v.toLocaleLowerCase('fr');
  const maj = s => (v[0] !== m[0] ? s[0].toLocaleUpperCase('fr') + s.slice(1) : s);
  let r;
  if (mode === 'subj') {
    r = { soit: 'soyez', ait: 'ayez', fasse: 'fassiez', sache: 'sachiez', puisse: 'puissiez' }[m]
      || (/ienne$/.test(m) ? m.replace(/ienne$/, 'eniez') : /e$/.test(m) ? m.replace(/e$/, 'iez') : null);
  } else if (mode === 'imp' && /ienne$/.test(m)) r = m.replace(/ienne$/, 'enez');
  if (!r) r = VOUS_IRREG_APPR[m];
  if (!r) {
    if (/(t|v)ient$/.test(m)) r = m.replace(/ient$/, 'enez');                  // obtient, maintient, parvient
    else if (/prend$/.test(m)) r = m.replace(/prend$/, 'prenez');             // apprend, comprend, reprend
    else if (/met$/.test(m)) r = m + 'tez';                                   // permet, remet
    else if (/aît$/.test(m)) r = m.replace(/aît$/, 'aissez');                 // connaît, paraît
    else if (/.ra$/.test(m)) r = m.replace(/a$/, 'ez');                       // devra, pourra (futur)
    else if (/.ait$/.test(m)) r = m.replace(/ait$/, 'iez');                   // pourrait, gagnerait, était
    else if (/[nr]d$/.test(m)) r = m + 'ez';                                  // rend, perd, attend, répond
    else if (/it$/.test(m)) r = m.replace(/it$/, 'issez');                    // réussit, investit, fournit
    else if (/[oua]ie$/.test(m)) r = m.replace(/ie$/, 'yez');                 // appuie, emploie
    else if (/e$/.test(m)) {
      r = m.replace(/e$/, 'ez');
      const acc = r.match(/è([^aeiouyéèêàâîôû]+ez)$/);
      if (acc) r = r.slice(0, -acc[0].length) + (E_MUET_APPR.test(m) ? 'e' : 'é') + acc[1];
    } else r = m;
  }
  return maj(r);
}
// Verbes repris après « et » / « mais » sans redire le sujet (« Vous obtenez … et avez les moyens »).
const COORD_VOUS_APPR = new Set(['a', 'peut', 'doit', 'pourrait', 'obtient', 'dispose', 'avance', 'participe', 'progresse', 'réussit', 'maintient', 'sait', 'mérite', 'montre', 'confirme', 'réalise', 'se place', 's’organise', 'se distingue']);
// (Ces pronominaux parlent aussi des choses : « les résultats peuvent s’améliorer » reste tel quel.)
const PRONOMINAUX_CHOSES_APPR = /^(améliorer|amélior\p{L}*|dégrader|installer|confirmer|poursuivre|faire|traduire|ressentir|stabiliser|voir)$/u;
const IMPERSONNEL_APPR = /^(faut|faudra|faudrait|fallait|y |s’agit|convient|importe|suffit|reste (?:encore )?à|est (?:essentiel|important|nécessaire|indispensable|temps|primordial|impératif|urgent|souhaitable|dommage|regrettable|utile)|serait (?:bon|utile|souhaitable|dommage))/;

function vouvoyerAppr(texte, prenom, sexe, tele = false) {
  const echap = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const P = prenom ? echap(prenom) : null, L = '\\p{L}';
  const vous = (pris, debut) => (debut ? 'Vous' : 'vous');
  let t = String(texte).replace(/(^|[^\p{L}])(?:lui|elle)-même(?![\p{L}])/gu, '$1vous-même');
  if (P) {
    // « Les résultats de Léa » → « Vos résultats » ; « permettrait à Léa de » → « vous permettrait de ».
    // (« des possibilités de Léa » → « de vos possibilités », « du travail de Léa » → « de votre travail », « au… », « aux… ».)
    t = t.replace(new RegExp(`(^|[^${L}])([Dd]es|[Dd]u|[Aa]ux|[Aa]u) ([${L}-]+) (?:de |d’)${P}(?![${L}])`, 'gu'),
      (x, a, art, nom) => a + ({ des: 'de vos', du: 'de votre', aux: 'à vos', au: 'à votre' }[art.toLowerCase()].replace(/^./, c => (art[0] === art[0].toUpperCase() ? c.toUpperCase() : c))) + ' ' + nom);
    t = t.replace(new RegExp(`(^|[^${L}])([Ll]es|[Ll]e|[Ll]a|[Ll]’) ?([${L}-]+) (?:de |d’)${P}(?![${L}])`, 'gu'),
      (x, a, art, nom) => a + (art[0] === 'L' ? 'V' : 'v') + (/^les$/i.test(art) ? 'os' : 'otre') + ' ' + nom)
      .replace(new RegExp(`(^|[^${L}])([${L}]+) à ${P}(?![${L}])`, 'gu'), '$1vous $2')
      .replace(new RegExp(`(^|[^${L}])(aide|aidera|aiderait|aideront) ${P}(?![${L}])`, 'gu'), '$1vous $2');
  }
  // Pronoms d'objet et pronoms toniques.
  t = t.replace(/(^|[^\p{L}])l’(aidera|aiderait|aideront|aident|encourage|invite|empêche|empêchera|empêcherait|incite|accompagne|amènera|pousse)(?![\p{L}])/gu, '$1vous $2')
    .replace(/(^|[^\p{L}])([Jj]e|[Cc]ela|qui|résultats|[Cc]e) (?:le|la) (félicite|sais|place|placent|placera|crois|trouve|vois)(?![\p{L}])/gu, '$1$2 vous $3')
    .replace(/(^|[^\p{L}])([Ll])ui(?![\p{L}-])/gu, (x, a, l) => a + (l === 'L' ? 'Vous' : 'vous'))
    .replace(/(^|[^\p{L}])d’elle(?![\p{L}])/gu, '$1de vous');
  if (sexe === 'F') t = t.replace(/(^|[^\p{L}])(sur|en|pour|avec|à|À|envers|chez|de) elle(?![\p{L}])/gu, '$1$2 vous');
  // Sujet + verbe, phrase par phrase (« et » / « mais » + verbe ensuite, avec le même sujet).
  const sujets = [P, sexe === 'F' ? '[Ee]lle' : sexe === 'G' ? '[Ii]l' : null].filter(Boolean).join('|');
  const reSujet = new RegExp(`(^|[^${L}’])([Qq]u’)?(${sujets})\\s+(n’|ne\\s+)?(se\\s+|s’)?(en\\s+|y\\s+)?([${L}]+)`, 'gu');
  const phrases = t.split(/(?<=[.!?])\s+/).map(ph => {
    let touche = false;
    if (sujets) ph = ph.replace(reSujet, (x, a, qu, suj, ne, se, en, verbe, pos, tout) => {
      const avant = tout.slice(0, pos) + a;
      if (/^[Ii]l$/.test(suj) && IMPERSONNEL_APPR.test(tout.slice(pos + a.length + (qu || '').length + suj.length).trimStart())) return x;
      if (/^[Ee]lle$|^[Ii]l$/.test(suj) && /(?:^|\s)(?:sur|en|pour|avec|à|envers|chez|de)\s*$/i.test(avant)) return x;
      touche = true;
      const debut = /(^|[.!?]\s*)$/.test(avant);
      const refl = se ? 'vous ' : '', neg = ne ? (ne.startsWith('n’') ? 'n’' : 'ne ') : '', pr = en ? en : '';
      if (qu && debut) { // « Qu’elle garde cette exigence » → « Gardez cette exigence »
        const v = verbeVousAppr(verbe, 'imp');
        if (ne) return a + 'Ne ' + refl + pr + v;
        const imp = v + (se ? '-vous' : '');
        return a + imp[0].toLocaleUpperCase('fr') + imp.slice(1);
      }
      if (qu) {
        const subj = /(attends|attend|souhaite|veux|faut|faudrait|faudra|essentiel|important)(\s+de\s+vous)?\s+$/.test(avant);
        return a + (qu[0] === 'Q' ? 'Que' : 'que') + ' vous ' + neg + refl + pr + verbeVousAppr(verbe, subj ? 'subj' : 'ind');
      }
      return a + vous(suj, debut) + ' ' + neg + refl + pr + verbeVousAppr(verbe);
    });
    if (touche) ph = ph.replace(/(^|[^\p{L}])(et|mais) (ne |n’)?(se |s’)?([\p{L}]+)(?![\p{L}’])/gu, (x, a, et, ne, se, verbe) =>
      (COORD_VOUS_APPR.has((se ? se.trim().replace('se', 'se ') : '') + verbe) ? `${a}${et} ${ne || ''}${se ? 'vous ' : ''}${verbeVousAppr(verbe)}` : x));
    return ph;
  });
  t = phrases.join(' ');
  // Possessifs.
  t = t.replace(/(^|[^\p{L}’])([Ss])(es|on|a)(?=\s)/gu, (x, a, s, f) => a + (s === 'S' ? 'V' : 'v') + (f === 'es' ? 'os' : 'otre'));
  // Pronominaux à l'infinitif ou au gérondif (« il faut s’accrocher », « en s’investissant »).
  if (!tele) t = t.replace(/(^|[^\p{L}])(se |s’)([\p{L}]+(?:er|ir|re|ant))(?![\p{L}])/gu, (x, a, se, v, pos, tout) =>
    (PRONOMINAUX_CHOSES_APPR.test(v) && !/(^|[^\p{L}])vous [\p{L}]+ (?:[\p{L}]+ )?$/u.test(tout.slice(0, pos) + a) ? x : `${a}vous ${v}`));
  return t;
}

/* ---------- Appréciations anonymes (réglage « anonyme », pour Parcoursup) ----------
   Le texte est rédigé avec le prénom, puis le prénom est retiré : « Léa réalise un bon trimestre. Elle… Léa doit… »
   → « L’élève réalise un bon trimestre. Elle… Cette élève doit… ». Élisions refaites (« d’Inès » → « de l’élève »,
   « qu’Inès » → « que l’élève ») ; « Léa : » en tête (style télégraphique) retiré ; « Léa Martin » → « l’élève ».
   Les accords (sérieuse, impliquée, elle) restent ceux de l'élève. */
function anonymiserAppr(texte, el, sexe = el?.sexe) {
  const prenom = (el?.prenom || '').trim() || (el?.nom || '').trim();
  if (!texte || !prenom) return texte || '';
  const echap = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), L = '\\p{L}';
  const nom = (el.nom || '').trim(), P = echap(prenom) + (nom && nom !== prenom ? `(?:\\s+${echap(nom)})?` : '');
  let t = String(texte).replace(new RegExp(`^\\s*${P}\\s*:\\s*(\\p{L})`, 'u'), (x, c) => c.toLocaleUpperCase('fr'));
  t = t.replace(new RegExp(`(^|[^${L}])(d|qu|lorsqu|puisqu|jusqu)[’'](?=${P}(?![${L}]))`, 'giu'), (x, a, m) => `${a}${m}e `);
  let vu = 0;
  t = t.replace(new RegExp(`(^|[^${L}’'])${P}(?![${L}])`, 'gu'), (x, a, pos, tout) => {
    const debut = /(^|[.!?…]\s*|«\s*)$/.test(tout.slice(0, pos) + a);
    // (2e fois : « cette élève » / « cet élève » pour ne pas répéter « l’élève » ; sans sexe connu, « l’élève ».)
    const mot = vu++ === 0 ? 'l’élève' : sexe === 'F' ? 'cette élève' : sexe === 'G' ? 'cet élève' : 'l’élève';
    return a + (debut ? mot[0].toLocaleUpperCase('fr') + mot.slice(1) : mot);
  });
  return t;
}
const anonymeAppr = (r, texte, el) => (r?.anonyme ? anonymiserAppr(texte, el) : texte);
// (Relecture d'un texte anonyme : « élève » joue le rôle du prénom, sa reprise n'est pas une répétition.)
const elRelecture = (r, el) => (r?.anonyme ? { ...el, prenom: 'élève' } : el);

// Début de phrase « pour la suite » : « Pour le prochain trimestre »… ; après la dernière période ou pour l'année :
// « Pour l’année prochaine »… (Plusieurs : « trimestre » est souvent déjà écrit dans le bilan.)
const suiteAppr = (periode, per) => (periode === 'annee' || periodesAnnee().at(-1)?.id === periode ? ['Pour l’année prochaine', 'L’an prochain']
  : [per === 'période' ? 'Pour la prochaine période' : `Pour le prochain ${per}`, 'Pour la suite', 'Dans les semaines à venir']);
// Modèles de la phrase d'objectif : {but} (3e personne), {deTu} (« de consolider tes acquis »), {imp} (« consolide
// tes acquis ») ; ceux qui demandent un impératif inconnu sont écartés. base : le but à la 3e personne, sans les
// variantes {il|vous} de pp.js.
function modelesObjectifAppr(modeles, but, vous, suite, base = but) {
  const f = butAdresse(base, vous);
  return modeles.filter(m => f.imp || !m.includes('{imp}'))
    .map(m => m.replace(/\{Suite\}/g, suite).replace(/\{deTu\}/g, f.deTu).replace(/\{imp\}/g, f.imp || '').replace(/\{but\}/g, but));
}

function objectifAppr(niv, a, actives) {
  const notes = actives.filter(k => niv[k] && k !== 'objectif');
  // (Une progression « stable » n'est pas une faiblesse ; des résultats corrects mais en retrait par rapport à la classe, si.)
  const poids = k => (k === 'progression' && niv[k] === 2 ? 3 : k === 'moteur' && niv[k] === 3 && a.details.position?.cle === 'retrait' ? 2.5 : niv[k]);
  const pire = notes.length ? Math.min(...notes.map(poids)) : 3;
  // (Absences : seulement si l'attitude est abordée.)
  const absences = a.details.absences >= 3 && actives.includes('attitude');
  if (pire >= 3 && !absences) return { cle: 'haut' };
  if (absences && (niv.attitude || 3) <= 2) return { cle: 'absences' };
  const k = notes.find(x => poids(x) === pire) || 'competences';
  // Seule la progression faiblit, chez un élève par ailleurs solide : on parle de régularité.
  if (k === 'progression' && notes.filter(x => x !== 'progression').every(x => niv[x] >= 3)) return { cle: 'regularite' };
  if (k === 'competences' || k === 'moteur' || k === 'methodo') {
    // (Objectif général, pas une compétence précise ; seule la sécurité est nommée, quand c'est elle qui pèche.)
    const g = a.details.faibles.find(x => k === 'competences' || x.cat === k);
    if (g && /securite|assurage/.test(sansAccent(g.texte))) return { cle: 'securite' };
  }
  return { cle: k };
}

// Difficulté signalée par ce que l'enseignant a rempli (observation et ses mots-clés, degré choisi, absence, note…,
// pas un degré pré-rempli d'après la note) : niveau 1 ou 2 ; progression : en baisse.
function difficulteSaisieAppr(a, k) {
  if (k === 'objectif' || a.defaut[k] || !a.niveaux[k]) return false;
  if ((profil().appreciations?.sansVigilance || []).includes(k)) return false; // (École : les notes chiffrées)
  if (a.details?.saisi && !a.details.saisi[k]) return false;
  return a.niveaux[k] <= (k === 'progression' ? 1 : 2);
}

// Rubriques abordées : celles cochées dans les réglages, et elles seules (une rubrique décochée n'est jamais dite, même
// si le carnet y signale une difficulté : choix de l'enseignant). 0 choisi à la main = ne pas en parler.
function rubriquesAppr(r, a, perso = {}) {
  perso ||= {};
  return r.ordre.filter(k => {
    if (!r.actives.includes(k)) return false;
    return k === 'objectif' || !(k in perso) || !!perso[k];
  });
}

// Points de vigilance : rubriques cochées où le carnet signale une difficulté (en priorité dans le texte et l'objectif).
function vigilanceAppr(r, a, perso = {}) {
  return new Set(rubriquesAppr(r, a, perso).filter(k => difficulteSaisieAppr(a, k)));
}

// Niveaux choisis à la main encore utiles : ceux des rubriques cochées (gardés dans le carnet : ils reviennent si
// la rubrique est recochée).
function persoUtileAppr(r, a, perso) {
  return Object.fromEntries(Object.entries(perso || {}).filter(([k]) => r.actives.includes(k)));
}

/* ---------- Relecture (faite par l'appli, sur l'appareil, sans internet) ----------
   Une appréciation correctement écrite : jamais deux fois le même adverbe (« encore… encore »), ni deux mots de
   liaison de même sens (« néanmoins » puis « mais »), ni le même mot plein répété (« pour progresser… progresser ») ;
   élisions (« de il » → « d’il »), majuscules, ponctuation, il / elle, quelques fautes courantes.
   Sert à choisir les phrases proposées (voir redigerAppr) et à relire un texte réécrit à la main. */

// Mots de liaison de même sens : une seule fois par appréciation.
const LIAISONS_APPR = {
  opposition: ['mais', 'neanmoins', 'en revanche', 'cependant', 'toutefois', 'pourtant', 'par contre', 'malgre'],
  ajout: ['de plus', 'en outre', 'par ailleurs', 'egalement', 'aussi'],
  explication: ['en effet', 'car'],
  consequence: ['donc', 'ainsi', 'par consequent', 'c’est pourquoi', 'c\'est pourquoi'],
};
const ADVERBES_APPR = ['encore', 'davantage', 'toujours', 'tres', 'bien', 'mieux', 'plus', 'moins', 'maintenant', 'regulierement', 'souvent',
  'parfois', 'notamment', 'vraiment', 'pleinement', 'imperativement', 'globalement', 'nettement', 'trop', 'deja', 'beaucoup', 'assez',
  'particulierement', 'correctement', 'serieusement', 'activement', 'volontiers', 'ensuite', 'enfin', 'surtout', 'vite', 'sans cesse'];
// Adverbes qu'on peut retirer sans changer le sens (2e fois : retirés de la proposition).
const ADVERBES_RETIRABLES_APPR = ['encore', 'vraiment', 'toujours', 'maintenant', 'deja', 'egalement', 'aussi', 'pleinement', 'globalement'];
// Mots pleins courants à ne pas compter comme répétitions.
const MOTS_LIBRES_APPR = new Set(['toutes', 'autres', 'chaque', 'quelques', 'pendant', 'depuis', 'courage', 'bravo', 'objectif']);
const LETTRE_APPR = /[\p{L}\p{M}]/u;
const normAppr = t => sansAccent(String(t)).toLocaleLowerCase('fr').replace(/[’']/g, '’');
const motsAppr = t => normAppr(t).split(/[^\p{L}\p{M}]+/u).filter(Boolean);
// « progresser », « progrès », « progression » : même famille (7 premières lettres).
// (« connaît » et « connaissances » : même racine, sinon la répétition n'apparaît qu'au vouvoiement, « Vous connaissez ».)
const racineAppr = m => { m = m.replace(/^(re)?connait/, '$1connaiss'); return m.length > 7 ? m.slice(0, 7) : m.replace(/s$/, ''); };
const contientAppr = (texteNorm, expr) => new RegExp(`(^|[^\\p{L}\\p{M}])${expr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'u').test(texteNorm);

const RE_LIAISONS_APPR = Object.entries(LIAISONS_APPR).flatMap(([fam, exprs]) => exprs.map(e =>
  ({ fam, e, re: new RegExp(`(^|[^\\p{L}\\p{M}])${e.replace(/[’']/g, '[’\']')}(?![\\p{L}\\p{M}])`, 'gu') })));
// Ce que le texte contient : adverbes, familles de liaison, racines des mots pleins (avec leur nombre).
// (Gardé en mémoire : les mêmes phrases candidates sont inventoriées des centaines de fois pour une classe.)
const memoInventaireAppr = new Map();
function inventaireAppr(texte, ignorer = []) {
  const cle = texte + '\u0000' + ignorer.join('|');
  if (memoInventaireAppr.has(cle)) return memoInventaireAppr.get(cle);
  if (memoInventaireAppr.size > 5000) memoInventaireAppr.clear();
  const inv = inventaireCalculeAppr(texte, ignorer);
  memoInventaireAppr.set(cle, inv);
  return inv;
}
function inventaireCalculeAppr(texte, ignorer) {
  const n = normAppr(texte), mots = motsAppr(texte), ign = new Set(ignorer.map(normAppr));
  const compte = liste => { const m = new Map(); liste.forEach(x => m.set(x, (m.get(x) || 0) + 1)); return m; };
  const adverbes = compte(mots.filter(m => ADVERBES_APPR.includes(m)).concat(contientAppr(n, 'sans cesse') ? ['sans cesse'] : []));
  const liaisons = new Map();
  for (const { fam, e, re } of RE_LIAISONS_APPR) {
    const nb = (n.match(re) || []).length;
    if (nb) liaisons.set(fam, [...(liaisons.get(fam) || []), ...Array(nb).fill(e)]);
  }
  const pleins = compte(mots.filter(m => m.length >= 6 && !ADVERBES_APPR.includes(m) && !MOTS_LIBRES_APPR.has(m) && !ign.has(m)).map(racineAppr));
  return { adverbes, liaisons, pleins };
}

// Nombre de répétitions qu'ajouterait `ajout` à la suite de `avant` (pour choisir les phrases).
let inventaireMemoAppr = { cle: null, inv: null }; // (même début de texte comparé à toutes les phrases candidates)
function conflitsAppr(avant, ajout, ignorer = []) {
  const cle = avant + '\u0000' + ignorer.join('|');
  if (inventaireMemoAppr.cle !== cle) inventaireMemoAppr = { cle, inv: inventaireAppr(avant, ignorer) };
  const a = inventaireMemoAppr.inv, b = inventaireAppr(ajout, ignorer);
  let n = 0;
  for (const [m, k] of b.adverbes) n += (a.adverbes.has(m) ? k : k - 1);
  for (const [f, l] of b.liaisons) n += (a.liaisons.has(f) ? l.length : l.length - 1);
  for (const [m, k] of b.pleins) n += (a.pleins.has(m) ? k : k - 1);
  return n;
}

// Ce qui compte comme répétition dans un inventaire : adverbes, familles de liaison, racines de mots pleins.
const clesInventaireAppr = inv => [...[...inv.adverbes.keys()].map(m => 'a' + m), ...[...inv.liaisons.keys()].map(f => 'l' + f), ...[...inv.pleins.keys()].map(m => 'p' + m)];
// Répétitions que causera au mieux une rubrique à venir (sa phrase la moins gênante), si `deja` (ensemble de clés) est écrit.
const coutSuiteAppr = (options, deja) => (options.length ? Math.min(...options.map(o => o.filter(c => deja.has(c)).length)) : 0);

// Corrections sûres (sans changer le sens) : espaces, élisions, mots doublés, majuscules, adverbe répété retiré.
function corrigerAppr(texte, { retirerAdverbes = false } = {}) {
  let t = String(texte).replace(/[ \t]+/g, ' ').replace(/ +([,.])/g, '$1').replace(/([,.;:!?])(?=\p{L})/gu, '$1 ')
    .replace(/(\S)([!?;:])(?=\s|$)/g, (x, a, b) => (/\d/.test(a) && b === ':' ? x : `${a} ${b}`)).trim();
  // Élisions : « de il » → « d’il », « que elle » → « qu’elle », « si il » → « s’il » (pas devant un h : « le handball »).
  t = t.replace(/(^|[^\p{L}])(d|l|qu|n|s|j|m|t)(e) (?=[aeiouàâäéèêëîïôöûüAEIOUÀÂÉÈÊÎÔÛ])/gu, (x, a, b) => `${a}${b}’`)
    .replace(/(^|[^\p{L}])([Ll])a (?=[aeiouàâéèêîôûAEIOUÀÂÉÈÊÎÔÛ])/gu, '$1$2’')
    .replace(/(^|[^\p{L}])([Ss])i (?=ils?(?![\p{L}]))/gu, '$1$2’');
  // Mots doublés (« de de »), sauf « nous nous », « vous vous ».
  t = t.replace(/(^|[^\p{L}])(\p{L}+) \2(?![\p{L}])/gu, (x, a, m) => (/^(nous|vous)$/i.test(m) ? x : a + m));
  // Virgule après une liaison en début de phrase (« Néanmoins, elle… »).
  t = t.replace(/(^|[.!?] )(Néanmoins|En revanche|En effet|Cependant|Toutefois|De plus|Par ailleurs|En outre|Par conséquent|Pourtant|Enfin|Ainsi) (?=\p{L})/gu, '$1$2, ');
  // Majuscule en début de phrase ; point final.
  t = t.replace(/(^|[.!?] )(\p{Ll})/gu, (x, a, l) => a + l.toLocaleUpperCase('fr'));
  if (t && !/[.!?…)»]$/.test(t)) t += '.';
  if (retirerAdverbes) {
    for (const adv of ADVERBES_RETIRABLES_APPR) {
      let vu = false;
      t = t.replace(new RegExp(`(^|[^\\p{L}])([\\p{L}]+)(?![\\p{L}])`, 'gu'), (x, a, m) => {
        if (normAppr(m) !== adv) return x;
        if (!vu) { vu = true; return x; }
        return a.endsWith(' ') || a === '' ? '' : a; // (l'espace qui suit est fusionné plus bas)
      }).replace(/ {2,}/g, ' ').replace(/ ([,.!?])/g, (x, p) => (p === ',' || p === '.' ? p : x));
    }
  }
  return t;
}

// Fautes courantes (relecture d'un texte écrit à la main).
const FAUTES_APPR = [
  [/(^|[^\p{L}])malgrés(?![\p{L}])/giu, '« malgrés » → « malgré »'],
  [/quelque soi[st]?(?![\p{L}])/giu, '« quelque soit » → « quel que soit »'],
  [/(^|[^\p{L}])parmis(?![\p{L}])/giu, '« parmis » → « parmi »'],
  [/comme même/giu, '« comme même » → « quand même »'],
  [/pallier à/giu, '« pallier à » → « pallier » (sans « à »)'],
  [/au jour d[’']aujourd[’']hui/giu, '« au jour d’aujourd’hui » → « aujourd’hui »'],
  [/(^|[^\p{L}])language(?![\p{L}])/giu, '« language » → « langage »'],
  [/(^|[^\p{L}])(?:il|elle) [àa] (?:du|de) mal(?![\p{L}])/giu, ''], // (correct : ignoré)
];
const PAS_INFINITIF_APPR = new Set(['hier', 'cher', 'fier', 'amer', 'mer', 'fer', 'super', 'premier', 'dernier', 'entier', 'leger', 'chantier', 'quartier', 'atelier', 'clavier', 'papier']);

// Remarques sur un texte : [{ grave, texte }]. el : l'élève (il / elle, prénom) ; autres : prénoms des autres élèves.
function relireAppr(texte, el = {}, autres = []) {
  const t = String(texte || '').trim(), res = [];
  if (!t) return res;
  const prenom = (el.prenom || '').trim();
  const inv = inventaireAppr(t, prenom ? [prenom, ...prenom.split(/[\s-]+/)] : []);
  const original = mot => (t.match(new RegExp(`(?:^|[^\\p{L}])(${mot.split('').map(c => '[' + c + c.toUpperCase() + 'àâäéèêëîïôöûüç]').join('')})`, 'u')) || [])[1] || mot;
  for (const [m, k] of inv.adverbes) if (k > 1) res.push({ grave: true, texte: `« ${m === 'tres' ? 'très' : m === 'deja' ? 'déjà' : m === 'regulierement' ? 'régulièrement' : m} » répété ${k} fois` });
  for (const [, l] of inv.liaisons) if (l.length > 1) res.push({ grave: true, texte: `Liaisons de même sens : ${[...new Set(l)].map(x => `« ${x.replace('neanmoins', 'néanmoins').replace('malgre', 'malgré').replace('egalement', 'également').replace('consequent', 'conséquent')} »`).join(' et ')}${new Set(l).size === 1 ? ` (${l.length} fois)` : ''}` });
  const mots = motsAppr(t);
  for (const [rac, k] of inv.pleins) {
    if (k < 2) continue;
    const vus = [...new Set(mots.filter(m => racineAppr(m) === rac))];
    res.push({ grave: true, texte: `Répétition : ${vus.map(m => `« ${original(m)} »`).join(', ')}` });
  }
  if (/(^|[^\p{L}])(\p{L}+) \2(?![\p{L}])/iu.test(t) && !/(^|[^\p{L}])(nous nous|vous vous)(?![\p{L}])/iu.test(t)) res.push({ grave: true, texte: 'Mot écrit deux fois de suite' });
  if (corrigerAppr(t) !== t) res.push({ grave: true, texte: 'Ponctuation, majuscules ou élisions à corriger', corrigeable: true });
  // Il / elle
  if (el.sexe === 'F' && /(^|[.!?] |, )Il (?!faut|faudra|faudrait|reste|est (?:important|nécessaire|essentiel)|s’agit|y a)/u.test(t)) res.push({ grave: true, texte: '« Il » pour une élève ?' });
  if (el.sexe === 'G' && /(^|[^\p{L}])[Ee]lle(?![\p{L}])/u.test(t)) res.push({ grave: true, texte: '« Elle » pour un élève ?' });
  // Copier-coller : le prénom d'un autre élève
  const autre = autres.find(p => p && p !== prenom && p.length > 2 && new RegExp(`(^|[^\\p{L}])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(t));
  if (autre) res.push({ grave: true, texte: `Le texte cite « ${autre} » : est-ce le bon élève ?` });
  if (prenom && !new RegExp(prenom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu').test(t) && /^(Il|Elle) /.test(t)) res.push({ grave: false, texte: 'Commence par « Il / Elle » sans citer le prénom' });
  for (const [re, msg] of FAUTES_APPR) if (msg && re.test(t)) res.push({ grave: true, texte: msg });
  // Participe / infinitif : « il a progresser », « doit progressé »
  // « de le travail » → « du travail » (mais « de le faire » est juste : pas devant un infinitif)
  const contr = [...t.matchAll(/(?:^|[^\p{L}])([Dd]e le|[Dd]e les|[Àà] le|[Àà] les) (\p{L}+)/gu)].find(x => !/(er|ir|re|oir)$/.test(x[2]));
  if (contr) {
    const bon = { 'de le': 'du', 'de les': 'des', 'à le': 'au', 'à les': 'aux' }[contr[1].toLocaleLowerCase('fr')];
    res.push({ grave: true, texte: `« ${contr[1]} ${contr[2]} » → « ${bon} ${contr[2]} »` });
  }
  // (« a encore progresser » : un adverbe peut s'intercaler.)
  const adv = '(?:(?:encore|bien|beaucoup|toujours|déjà|vraiment|nettement|souvent|parfois|peu|trop|mieux) )?';
  const aInf = [...t.matchAll(new RegExp(`(?:^|[^\\p{L}])(?:a|ont|as|avons|avez) ${adv}(\\p{L}{3,}er)(?![\\p{L}])`, 'gu'))].map(x => x[1]).find(m => !PAS_INFINITIF_APPR.has(normAppr(m)));
  if (aInf) res.push({ grave: true, texte: `« a ${aInf} » → « a ${aInf.slice(0, -2)}é » ?` });
  // « des efforts a faire » → « à faire » (après un nom, pas après il / elle / on)
  const rePrenom = new RegExp(`^${prenom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'iu');
  const aFaire = [...t.matchAll(/(?:^|[^\p{L}])(?!(?:il|elle|on|qui|Il|Elle|On|Qui) )(\p{L}+) a (faire|\p{L}{2,}(?:ir|re|oir))(?![\p{L}])/gu)]
    .find(x => !/^(notre|votre|entre|contre|autre|propre|encore|plaisir|désir|avenir|loisir|soir|espoir)$/i.test(x[2]) && !(prenom && rePrenom.test(x[1])));
  if (aFaire) res.push({ grave: true, texte: `« a ${aFaire[2]} » → « à ${aFaire[2]} » ?` });
  const doitPp = [...t.matchAll(/(?:^|[^\p{L}])(?:doit|doivent|peut|peuvent|faut|faudra|va|vont|devra|pourra) (\p{L}{3,}é)(?![\p{L}])/gu)].map(x => x[1]).find(m => !/té$/.test(m));
  if (doitPp) res.push({ grave: true, texte: `« ${doitPp} » → « ${doitPp.slice(0, -1)}er » ?` });
  return res;
}

const prenomsAutresAppr = (el, eleves) => (eleves || []).filter(x => x.id !== el.id).map(x => (x.prenom || '').trim());
const htmlRelectureAppr = (texte, el, autres, manuel) => {
  const rem = relireAppr(texte, el, autres);
  if (!texte.trim()) return '';
  if (!rem.length) return '<span class="relu-appr ok" title="Relu par l’appli : pas de répétition ni de faute repérée">✔ Relu</span>';
  const corrigeable = manuel && corrigerAppr(texte) !== texte.trim();
  return `<span class="relu-appr" title="${esc(rem.map(x => '• ' + x.texte).join('\n'))}">⚠ ${rem.map(x => esc(x.texte)).join(' · ')}</span>`
    + (corrigeable ? ' <button type="button" class="lien" data-appr-corriger title="Espaces, majuscules, élisions, mot doublé">✔ Corriger</button>' : '');
};

function redigerAppr(el, periode, a, niveauxPerso, r, graine = 0) {
  // Style « Liées » : rédigé à part ; sans il / elle connu (accords impossibles) ou sans résultats, style « Phrases ».
  // (École : « Liées » garde les phrases de l'école et les relie entre elles, voir lier ; lieesEcole.)
  let lieesEcole = false;
  if (r.style === 'liees') {
    if (profil().appreciations?.portrait) lieesEcole = true;
    else if (stylesAppr().liees) {
      const t = redigerLieesAppr(el, periode, a, niveauxPerso, r, graine);
      const appris = [];
      if (t) return { ...t, texte: appliquerApprisAppr(t.texte, r, el.id, appris), appris }; // (texteBrut : sans les remplacements appris)
    }
    r = { ...r, style: 'phrases' };
  }
  niveauxPerso = persoUtileAppr(r, a, niveauxPerso);
  const niv = { ...a.niveaux };
  for (const [k, v] of Object.entries(niveauxPerso)) niv[k] = v || null; // 0 = ne pas en parler
  const ton = r.ton, tele = r.style === 'telegraphique';
  const sexe = ['F', 'G'].includes(el.sexe) ? el.sexe : '';
  const prenom = (el.prenom || '').trim() || el.nom;
  // Sujet : le prénom la 1re fois, puis il / elle. Pour ne pas enchaîner « Il… Il… Il… » : deux phrases de suite ne
  // commencent pas par le pronom (voir choisir) ; faute d'autre tournure, le prénom est repris (rappelPrenom).
  let dejaNomme = false, dernierPronom = false, rappelPrenom = false;
  const sujet = maj => {
    if (!dejaNomme || !sexe || (maj && rappelPrenom)) { dejaNomme = true; rappelPrenom = false; return prenom; }
    return sexe === 'F' ? (maj ? 'Elle' : 'elle') : (maj ? 'Il' : 'il');
  };
  const p = periodesAnnee().find(x => x.id === periode);
  // (École en 5 périodes, codes P1…P5 : « cette période ».)
  const per = periode === 'annee' ? 'année' : p?.code?.startsWith('S') ? 'semestre' : profil().ecole && p?.code?.startsWith('P') ? 'période' : 'trimestre';
  const ce = periode === 'annee' ? 'cette année' : per === 'période' ? 'cette période' : `ce ${per}`;
  const minuscule = s => s[0].toLocaleLowerCase('fr') + s.slice(1);
  const apsaTexte = k => {
    const d = a.details, x = n => activiteDansPhrase(n);
    if (k <= 2 && d.activiteFaible) return ', notamment ' + d.activiteFaible; // (anglais : « à l’oral », « à l’écrit »…)
    if (d.apsaSeule) return x(d.apsaSeule);
    if (k >= 3 && d.apsaForte && x(d.apsaForte)) return ', notamment' + x(d.apsaForte);
    if (k <= 2 && d.apsaFaible && x(d.apsaFaible)) return ', notamment' + x(d.apsaFaible);
    return '';
  };
  const remplir = (modele, k) => modele
    .replace(/\{S\}/g, () => sujet(true)).replace(/\{s\}/g, () => sujet(false)).replace(/\{P\}/g, prenom)
    // (Incise « , notamment en … » au milieu de la phrase : refermée par une virgule.)
    .replace(/\{apsa\}(?= [\p{L}])/gu, () => apsaTexte(k) + (apsaTexte(k).startsWith(',') ? ',' : '')).replace(/\{apsa\}/g, apsaTexte(k))
    .replace(/\{faible\}/g, () => activiteDansPhrase(a.details.apsaFaible || '')).replace(/\{ce\}/g, ce).replace(/\{Per\}/g, per[0].toUpperCase() + per.slice(1)).replace(/\{per\}/g, per)
    // (École, portrait : accords au masculin ou au féminin, période précédente.)
    .replace(/\{E\}/g, fem ? 'e' : '').replace(/\{X\}/g, fem ? 'se' : 'x').replace(/\{LUI\}/g, fem ? 'elle' : 'lui').replace(/\{LE\}/g, fem ? 'la' : 'le').replace(/\{UN\}/g, fem ? 'une' : 'un')
    .replace(/\{BONS\}/g, k >= 4 ? 'excellents' : 'bons').replace(/\{AUPREC\}/g, precedente.au).replace(/\{APREC\}/g, precedente.au.replace(/^qu’/, '')).replace(/\{LEPREC\}/g, precedente.le)
    .replace(/\{avant\}/g, () => activiteDansPhrase(a.details.avant?.apsaFaible || ''));
  // École : portrait de l'élève (pastilles) ; dès qu'il y en a un, l'humain passe avant les matières.
  const pa = profil().appreciations || {}, fem = sexe === 'F';
  const portrait = portraitAppr(el.id, periode), choix = choixPortrait(portrait), humain = portrait.length > 0;
  const precedente = (() => {
    const ps = periodesAnnee(), k = ps.findIndex(x => x.id === periode);
    if (k < 1) return { au: '', le: '' };
    const rang = ['premier', 'deuxième', 'troisième', 'quatrième'][k - 1] || 'précédent';
    if (per === 'période') { const r1 = rang === 'premier' ? 'première' : rang === 'précédent' ? 'précédente' : rang; return { au: `qu’à la ${r1} période`, le: `la ${r1} période` }; }
    return { au: `qu’au ${rang} ${per}`, le: `le ${rang} ${per}` };
  })();
  // École : lien avec la période précédente (case « Faire le lien avec la période précédente », discipline.js › liens).
  // Un point d'attention retiré du portrait depuis la période précédente (« Elle a pris confiance en elle depuis le
  // premier trimestre »), une rubrique qui change nettement de niveau (« Le comportement s’est nettement amélioré… »,
  // à la place de la phrase de la rubrique), la matière fragile qui ne l'est plus. Deux liens au plus.
  // persistants : points d'attention déjà cochés à la période précédente (« Comme au premier trimestre, il… »).
  const persistants = new Set();
  const liens = (() => {
    const L = pa.liens, av = a.details.avant;
    if (!L || !r.liens || !av || tele) return [];
    const sortie = [], P = portraitProfil(), avantPortrait = portraitAppr(el.id, av.periode);
    // (Seulement si le portrait a été revu pour cette période : repris tel quel, il ne dit rien de ce qui a changé.)
    if (P && Array.isArray(Donnees.get('suivis', idAppr(el.id, periode))?.portrait)) {
      for (const x of P.attention) {
        if (!avantPortrait.includes(x.id)) continue;
        if (portrait.includes(x.id)) persistants.add(x.id);
        else if (x.leve) sortie.push({ cle: 'lien-' + x.id, importance: 5.7, pol: 1, phrases: x.leve });
      }
    }
    for (const k of ['comportement', 'attitude', 'autonomie', 'methodo']) {
      const n0 = av.niveaux[k], n1 = niv[k];
      if (!n0 || !n1 || av.defaut[k] || (a.defaut[k] && !(k in niveauxPerso))) continue;
      const sens = n0 <= 2 && n1 >= 3 ? 'mieux' : n0 >= 3 && n1 <= 2 ? 'moins' : null;
      if (sens && L[sens]?.[k]) sortie.push({ cle: 'lien-' + k, rubrique: k, importance: sens === 'mieux' ? 5.6 : 5.05, pol: sens === 'mieux' ? 1 : -1, phrases: L[sens][k] });
    }
    const ph = av.apsaFaible;
    if (ph && L.matiere && a.details.scoresMatieres?.[ph] >= 3 && a.details.apsaFaible !== ph) sortie.push({ cle: 'lien-matiere', importance: 5.4, pol: 1, phrases: L.matiere });
    return sortie.slice(0, 2);
  })();
  // (essai : autres tirages quand la relecture trouve une répétition ; l'essai 0 donne le tirage habituel.)
  let essai = 0;
  // (SVT, PC : sel propre à la discipline, profil().appreciations.sel — même élève, autres tournures chez le collègue.)
  const sel = pa.sel ? pa.sel + '|' : '';
  const g = cle => `${sel}${el.id}|${periode}|${graine}|${essai ? essai + '|' : ''}${cle}`;
  // École (textesDifferents) : les élèves de la classe se partagent les tournures. La tournure dépend de la phrase
  // (même départ pour toute la classe) décalée selon la place de l'élève dans la liste : deux voisins n'ont jamais la
  // même, et chaque tournure revient le moins souvent possible. Ailleurs : le tirage habituel, propre à l'élève.
  const rang = a.details.rang ?? -1;
  const tirer = (liste, cle) => {
    const n = liste.length;
    if (rang < 0 || n < 2 || !cle.startsWith(el.id + '|')) return choisirAppr(liste, cle);
    const commune = cle.slice(el.id.length + 1);
    // (Pas premier avec le nombre de tournures : toutes servent avant qu'une revienne.)
    let pas = 1 + Math.floor(hasardAppr('pas|' + commune) * (n - 1));
    const pgcd = (x, y) => (y ? pgcd(y, x % y) : x);
    while (pas > 1 && pgcd(pas, n) !== 1) pas--;
    return liste[(Math.floor(hasardAppr(commune) * n) + rang * pas) % n];
  };
  const ignores = [prenom, ...prenom.split(/[\s-]+/)];
  const brut = x => x.replace(/\{apsa\}/g, '').replace(/\{ce\}/g, ce).replace(/\{[A-Za-z]+\}/g, ' ');
  const actives = rubriquesAppr(r, a, niveauxPerso);
  const vigilance = vigilanceAppr(r, a, niveauxPerso); // (passent en priorité)
  const thSE = themesSEAppr(a, niv, actives, niveauxPerso); // (savoir-être : « La coopération avec les partenaires reste fragile. »)
  // Bilan nuancé par la position dans la classe (voir positionClasse) : en retrait, un bilan correct (3 ou 4) devient
  // « un peu en retrait par rapport à la classe » ; parmi les meilleurs, il le dit. (Sauf niveau des résultats choisi
  // à la main qui le contredit.)
  const positionAppr = k => {
    const c = a.details.position?.cle;
    // (« Parmi les meilleurs » : pour un bilan bon, pas excellent — un excellent bilan le reste.)
    if (!c || k < 3 || (c === 'retrait' && (niv.moteur || 0) > 3) || (c === 'tete' && (k > 3 || (niv.moteur || 0) < 3))) return null;
    return c;
  };

  // Phrases possibles pour une rubrique (au niveau retenu, selon le ton et le style).
  const banqueRubrique = (k, retraitDit) => {
    const n = niv[k];
    let banque = phrasesAppr()[k][n];
    if (k === 'progression' && n === 2 && (niv.moteur || 0) >= 3) banque = STABLE_BON_APPR;
    // (Difficulté venue d'un critère de savoir-être : la phrase le nomme.)
    const theme = k === 'competences' ? thSE.comp : k === 'comportement' ? thSE.comport : null;
    if (theme && n <= 2 && phrasesSEAppr(theme, n)) banque = phrasesSEAppr(theme, n);
    // (Résultats corrects mais sous la moyenne de la classe : nuancés, une seule fois dans l'appréciation.)
    const retrait = k === 'moteur' && n === 3 && a.details.position?.cle === 'retrait';
    if (retrait) banque = retraitDit ? RETRAIT_DIT_APPR : RETRAIT_APPR;
    return { banque, retrait, liste: selonTon(tele ? banque.t : banque.p, ton) };
  };

  // court = true : la phrase la plus courte de chaque liste (essayé avant de laisser des rubriques de côté).
  const construire = (court, exclues = []) => {
    dejaNomme = false; dernierPronom = false; rappelPrenom = false;
    let retraitDit = false; // (« en retrait par rapport à la classe » : dit une seule fois)
    let ecrit = ''; // (texte déjà choisi : pour ne pas répéter un adverbe, une liaison ou un mot)
    // Les phrases qui répètent le moins ce qui est déjà écrit (aucune répétition si possible).
    // suite : phrases possibles des rubriques suivantes ; une phrase qui les obligera à se répéter compte aussi
    // (sinon « Les résultats stagnent », seule phrase possible, viendrait forcément répéter « résultats »).
    const moinsDeRepetitions = (liste, voir = x => x, suite = []) => {
      const deja = suite.length ? clesInventaireAppr(inventaireAppr(ecrit, ignores)) : [];
      const n = liste.map(x => {
        let c = conflitsAppr(ecrit, voir(x), ignores);
        if (suite.length) {
          const avec = new Set([...deja, ...clesInventaireAppr(inventaireAppr(voir(x), ignores))]);
          for (const options of suite) c += coutSuiteAppr(options, avec);
        }
        return c;
      }), min = Math.min(...n);
      return liste.filter((x, i) => n[i] === min);
    };
    // marge (mode court) : choisir au hasard parmi les phrases à peine plus longues que la plus courte (variété).
    const choisir = (tout, graine, marge = 0, suite = []) => {
      tout = moinsDeRepetitions(tout, brut, suite);
      // L'appréciation commence par le prénom : la 1re phrase est prise parmi celles qui commencent par lui.
      const premiere = !dejaNomme && !tele ? tout.filter(x => x.startsWith('{S}')) : [];
      // Sans il / elle (sexe non renseigné), le prénom se répéterait : on préfère alors les phrases sans sujet.
      const sansSujet = dejaNomme && !sexe ? tout.filter(x => !/\{[Ss]\}/.test(x)) : [];
      // Phrase précédente en « Il / Elle » : on varie la tournure (« L’engagement est… », « Les résultats… »).
      const varie = dejaNomme && dernierPronom ? tout.filter(x => !x.startsWith('{S}')) : [];
      // (École, « Liées » : après les qualités du portrait, une phrase sur l'élève, pour les mettre en tête :
      // « Persévérante et attentive, Louise… », voir lier.)
      const apresPortrait = lieesEcole && morceaux.at(-1)?.adjs ? tout.filter(x => x.startsWith('{S}')) : [];
      const liste = premiere.length ? premiere : apresPortrait.length ? apresPortrait : sansSujet.length ? sansSujet : varie.length ? varie : tout;
      const min = Math.min(...liste.map(x => x.length));
      // (court = 1 : parmi les phrases à 15 caractères près de la plus courte, partagées dans la classe ; court = 2 (ou true) : les plus courtes.)
      const choix = court ? tirer(liste.filter(x => x.length <= min + (court === 1 ? Math.max(marge, 15) : marge)), graine) : tirer(liste, graine);
      const enPronom = dejaNomme && sexe && choix.startsWith('{S}');
      if (enPronom && dernierPronom) { rappelPrenom = true; dernierPronom = false; } // (pas d'autre tournure : on redit le prénom)
      else dernierPronom = enPronom;
      return choix;
    };
    const morceaux = []; // { cle, texte }
    const ajouter = m => { morceaux.push(m); ecrit += ' ' + m.texte; };
    // Phrases possibles des rubriques à venir (clés de leurs mots) : le bilan et les rubriques d'avant les ménagent.
    const ordre = actives.filter(k => k !== 'objectif' && !exclues.includes(k) && niv[k]);
    const options = ordre.map(k => banqueRubrique(k, true).liste.map(x => clesInventaireAppr(inventaireAppr(brut(x), ignores))));
    // (École : les points d'attention du portrait, écrits après les rubriques, comptent aussi : pas de « il faut garder
    // confiance » avant « Il manque encore de confiance en lui ».)
    const optionsAttention = humain ? choix.attention.map(x => x.phrases.map(t => clesInventaireAppr(inventaireAppr(brut(t), ignores)))) : [];
    const suiteApres = k => [...options.slice(ordre.indexOf(k) + 1), ...optionsAttention];
    // Niveau d'ensemble (bilan ; à l'école, aussi le mot de fin de l'enseignant).
    const base = ['moteur', 'competences', 'attitude'].map(k => niv[k]).filter(Boolean);
    const kG = base.length ? Math.max(1, Math.min(4, Math.round(moyenneListe(base)))) : null;
    if (r.bilan && !exclues.includes('bilan') && base.length && pa.ouvertures && !tele) {
      // École : une ouverture selon le moment de l'année (« Excellent début d’année ! », « Bon travail tout au long
      // de ce trimestre. »), ou une comparaison avec la période précédente quand les apprentissages tiennent ou progressent.
      const O = pa.ouvertures, kp = periodesAnnee().findIndex(x => x.id === periode), av = a.details.niveauAvant, cur = a.details.degreMoyen;
      let liste = selonTon((periode === 'annee' ? O.annee : kp === 0 ? O.debut : O.suite)[kG], ton);
      if (kp > 0 && av !== undefined && cur !== undefined && kG >= 3 && niveauDegre(av) >= 3 && cur >= av - 0.15) liste = [...liste, ...(cur - av >= 0.5 ? O.mieux : O.pareil)];
      // (Avec un lien vers la période précédente, « depuis le premier trimestre » : l'ouverture ne redit pas la période,
      // « Bon travail. » au lieu de « Bon travail tout au long de ce trimestre. », et ne compare pas une 2e fois.)
      const avecLien = liens.some(l => !exclues.includes(l.cle)) || persistants.size > 0;
      if (avecLien) liste = selonTon((periode === 'annee' ? O.annee : kp === 0 ? O.debut : O.suite)[kG], ton).map(x => x.replace(/ tout au long de \{ce\}| \{ce\}/g, ''));
      // (Sans répéter les mots des phrases du portrait qui suivent : « Bon travail… Les bavardages gênent son travail ».)
      const optionsPortrait = humain ? [...choix.qualites.filter(x => x.phrases), ...choix.situations, ...choix.attention]
        .map(x => x.phrases.map(t => clesInventaireAppr(inventaireAppr(brut(t), ignores)))) : [];
      const choisi = tirer(moinsDeRepetitions(liste, brut, [...optionsPortrait, ...options]), g('bilan'));
      // (Sans prénom — « Excellent début d’année ! » — : pas de « En effet » ensuite, et le prénom vient juste après.)
      ajouter({ cle: 'bilan', exclam: !/\{S\}/.test(choisi), pol: kG >= 3 ? 1 : -1, texte: remplir(choisi, kG) });
    } else if (r.bilan && !exclues.includes('bilan')) {
      if (base.length) {
        let k = kG;
        const cote = periode === 'annee' ? 'annee' : 'periode', classe = positionAppr(k);
        // (Juste sous la moyenne de la classe, avec des résultats justes : pas de « satisfaisant » non plus.)
        if (!classe && k >= 3 && a.details.position?.ecart < 0 && niv.moteur && niv.moteur <= 2) k = 2;
        // (École : ses bilans, les mêmes pour une période et pour l'année, voir discipline.js.)
        const propres = profil().appreciations?.bilans;
        const plus = profil().appreciations?.bilansEnPlus?.[cote]?.[k]; // (SVT, PC : bilans ajoutés)
        // (PC, bilansSeuls : ses bilans seulement, pour ne pas reprendre ceux du collègue de SVT.)
        const banque = classe ? BILANS_CLASSE_APPR[classe][cote]
          : selonTon(pa.bilansSeuls && plus ? plus : concatAppr(propres ? propres[k] : BILANS_APPR[cote][k], plus), ton);
        if (classe === 'retrait') retraitDit = true;
        ajouter({ cle: 'bilan', pol: classe === 'retrait' ? -1 : k >= 3 ? 1 : -1, texte: remplir(choisir(banque, g('bilan'), 0, options), classe === 'retrait' ? 2 : k) });
      }
    }
    // École : le portrait de l'élève, juste après l'ouverture (qualités, puis situations particulières). Gardé en
    // priorité quand la place manque ; les matières passent après.
    if (humain) {
      const adjs = choix.qualites.filter(x => x.adj).slice(0, 3), autres = choix.qualites.filter(x => !x.adj);
      if (adjs.length && !exclues.includes('portrait-' + adjs[0].id)) {
        const liste = sexe ? adjs.map(x => x.adj[fem ? 1 : 0]) : adjs.map(x => x.qualite);
        const et = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0]);
        const de = l => et(l.map(x => (/^[aeiouyéèêâh]/i.test(x) ? 'd’' : 'de ') + x));
        // (« Clara est une élève consciencieuse et volontaire » ; déjà nommée : « C’est une élève… » ; sexe non renseigné :
        // « Léo fait preuve d’application et de curiosité ».)
        // (« élève » ou « enfant », partagés entre les élèves de la classe comme les autres tournures.)
        const qui = tirer(['élève', 'enfant'], g('portrait-qui'));
        const modele = !sexe ? `{S} fait preuve ${de(liste)}.` : tele ? `{UN} ${qui} ${et(liste)}.` : dejaNomme ? `C’est {UN} ${qui} ${et(liste)}.` : `{S} est {UN} ${qui} ${et(liste)}.`;
        const t = remplir(modele, 4);
        dernierPronom = false;
        ajouter({ cle: 'portrait-' + adjs[0].id, importance: 6, pol: 1, adjs: sexe ? et(liste) : '', texte: t[0].toUpperCase() + t.slice(1) });
      }
      autres.forEach((x, i) => {
        if (!exclues.includes('portrait-' + x.id)) ajouter({ cle: 'portrait-' + x.id, importance: 5.9 - i / 100, pol: 1, texte: remplir(choisir(x.phrases, g('portrait-' + x.id)), 4) });
      });
      choix.situations.forEach((x, i) => {
        if (!exclues.includes('situation-' + x.id)) ajouter({ cle: 'situation-' + x.id, importance: 5.5 - i / 100, pol: x.pol || 0, texte: remplir(choisir(x.phrases, g('situation-' + x.id)), 3) });
      });
    }
    // École : les phrases que l'enseignant a écrites pour cet élève et choisies à nouveau (« Tes phrases », pastilles).
    (Donnees.get('suivis', idAppr(el.id, periode))?.phrases || []).forEach((t, i) => {
      if (!exclues.includes('perso-' + i)) { ajouter({ cle: 'perso-' + i, importance: 5.95 - i / 100, pol: 0, texte: t }); if (t.includes(prenom)) dejaNomme = true; }
    });
    // École : liens avec la période précédente, après le portrait (voir liens).
    for (const l of liens) if (!exclues.includes(l.cle)) ajouter({ cle: l.cle, importance: l.importance, pol: l.pol, texte: remplir(choisir(l.phrases, g(l.cle)), l.pol > 0 ? 3 : 2) });
    for (const k of actives) {
      let activiteCetteRubrique = false; // (anglais : cette phrase nomme l’activité faible)
      if (k === 'objectif' || exclues.includes(k)) continue;
      const n = niv[k];
      if (!n) continue;
      // (Déjà dite par un lien avec la période précédente : « La participation a nettement progressé depuis… ».)
      if (liens.some(l => l.rubrique === k && !exclues.includes(l.cle))) continue;
      let { banque, retrait, liste } = banqueRubrique(k, retraitDit);
      if (retrait) retraitDit = true;
      // (Avec un portrait : les apprentissages sans citer de matière.)
      if (humain && k === 'competences') liste = liste.map(x => x.replace(/\{apsa\}/g, ''));
      // (Anglais : activité langagière nettement plus faible → une seule phrase la nomme, « notamment à l’oral », dans la
      // première rubrique fragile (compétences, sinon résultats) qui a une tournure pour la dire.)
      if (a.details.activiteFaible && n <= 2 && ['competences', 'moteur'].includes(k) && !morceaux.some(m => m.activite)) {
        const avec = liste.filter(x => x.includes('{apsa}'));
        if (avec.length) { liste = avec; activiteCetteRubrique = true; }
      }
      // Importance (pour le manque de place) : niveau par défaut < « stable » < satisfaisant < fragile < extrêmes (1 et 4).
      // Point de vigilance (difficulté signalée par ce que l'enseignant a rempli) : gardé en priorité.
      let importance = vigilance.has(k) ? 5 : a.defaut[k] && !(k in (niveauxPerso || {})) ? 0 : k === 'progression' && n === 2 ? 1 : n === 3 && !retrait ? 2 : n === 2 || n === 3 ? 3 : 4;
      // École : « des progrès restent possibles en … » passe en dernier ; avec un portrait, la participation (déjà
      // dite par les qualités) aussi, et la matière fragile après le portrait.
      if (pa.ouvertures && k === 'consolider') importance = n >= 3 ? 0.5 : humain ? Math.min(importance, 4) : importance;
      // (Avec un portrait, la participation et un comportement sans donnée ne sont dits que s'ils posent problème : les
      // qualités choisies parlent déjà de l'élève.)
      if (humain && (k === 'attitude' || (k === 'comportement' && a.defaut[k] && !(k in niveauxPerso))) && !vigilance.has(k)) continue;
      // pol : sens de la phrase (+1 point fort, −1 difficulté, 0 neutre), pour les liaisons (voir lier).
      const pol = k === 'progression' && n === 2 ? (banque === STABLE_BON_APPR ? 1 : 0) : n >= 3 && !retrait ? 1 : -1;
      ajouter({ cle: k, importance, pol, texte: remplir(choisir(liste, g(k), 0, suiteApres(k)), retrait ? 2 : n), ...(activiteCetteRubrique ? { activite: true } : {}) });
    }
    // École : les points d'attention du portrait (« Néanmoins, il commet encore des erreurs d’étourderie. »).
    if (humain) choix.attention.forEach((x, i) => {
      if (exclues.includes('attention-' + x.id)) return;
      // (Déjà là à la période précédente : « Comme au premier trimestre, il bavarde encore trop souvent. »)
      const comme = persistants.has(x.id) ? x.phrases.filter(t => t.startsWith('{S} ')).map(t => 'Comme {APREC}, {s}' + t.slice(3)) : [];
      ajouter({ cle: 'attention-' + x.id, importance: 5.8 - i / 100, pol: -1, texte: remplir(choisir(comme.length ? comme : x.phrases, g('attention-' + x.id)), 2) });
    });
    if (actives.includes('objectif') && niv.objectif !== null) {
      // (À faiblesse égale, l'objectif vise d'abord un point de vigilance rempli par l'enseignant ; à l'école, un point
      // d'attention du portrait passe avant tout : « il faudra prendre le temps de se relire ».)
      const att = humain ? choix.attention[0] : null;
      const o = att ? { cle: 'attention' } : objectifSEAppr(objectifAppr(niv, a, [...vigilance, ...actives.filter(k => !vigilance.has(k))]), thSE);
      // (Le but est un bout de phrase : choisi à part, pour ne pas fausser le suivi des « Il / Elle ».)
      const buts = att ? att.buts : objectifsAppr()[o.cle];
      // (Sans répéter un mot déjà écrit : « Pour progresser, il faudra fournir davantage de travail pour progresser ».)
      const butsOk = moinsDeRepetitions(buts);
      const lmBut = Math.min(...butsOk.map(x => x.length));
      const but = o.texte || (court === 1 ? tirer(butsOk.filter(x => x.length <= lmBut + 15), g('but')) : court ? butsOk.reduce((x, y) => (y.length < x.length ? y : x)) : tirer(butsOk, g('but')));
      // (Plusieurs tournures, dont certaines adressées à l'élève : « Je te conseille… », « Afin de progresser, consolide… ».)
      // (SVT, PC : modèles propres à la discipline, discipline.js › modelesObjectif ; deux collègues d'une classe ne finissent pas pareil.)
      const mo = pa.modelesObjectif;
      const modeles = tele ? (o.cle === 'haut' ? ['Objectif : {but}.', 'Pour la suite : {but}.'] : ['Objectif : {but}.', 'À travailler : {but}.', 'Pour la suite : {but}.', 'Axe de progrès : {but}.'])
        : mo?.[o.cle === 'haut' ? (ton === 'bienveillant' ? 'hautB' : 'haut') : ton] || (o.cle === 'haut' ? (ton === 'bienveillant' ? ['Bravo ! Il faut maintenant {but}.', 'Bravo, il faut {but} !', 'Bravo ! {Suite}, {imp}.', 'Bravo ! Je te conseille maintenant {deTu}.']
          : ['Il faut maintenant {but}.', '{Suite}, il faudra {but}.', 'Je te conseille, pour la suite, {deTu}.'])
          : ton === 'exigeant' ? ['{S} doit maintenant {but}.', 'Il faut impérativement {but}.', '{Suite}, il faudra impérativement {but}.', 'Je te demande, pour la suite, {deTu}.']
            : ton === 'bienveillant' ? ['{Suite}, il faudra {but}. Courage !', 'Je te conseille, pour la suite, {deTu}. Courage !', 'Afin de progresser, {imp}. Courage !', 'Pour progresser, il faudra {but}. Courage !']
              : ['{Suite}, il faudra {but}.', 'Je te conseille, pour la suite, {deTu}.', 'Afin de progresser, {imp}.', 'Il faut maintenant {but}.']);
      const suite = tirer(moinsDeRepetitions(suiteAppr(periode, per)), g('suite'));
      // (École : le texte parle de l'élève du début à la fin, sans « Je te conseille » ni impératif : voir sansTutoiement, discipline.js.)
      let modelesDits = profil().appreciations?.sansTutoiement ? modeles.filter(m => !/\{deTu\}|\{imp\}/.test(m)) : modeles;
      // (École, l'enseignant parle en son nom : « Je le félicite » vient à la fin, sans « Bravo » ni « Courage » ici.)
      if (r.voix && pa.fins && kG) {
        const sans = modelesDits.filter(m => !/Bravo|Courage/.test(m));
        modelesDits = sans.length ? sans : ['Il faut maintenant {but}.', '{Suite}, il faudra {but}.'];
      }
      // (Vouvoiement : « Je vous conseille de vous entraîner », « Entraînez-vous ».)
      const vousA = r.adresse === 'vous';
      if (vousA) modelesDits = modelesDits.map(m => m.replace(/\bJe te /g, 'Je vous '));
      let t = remplir(choisir(modelesObjectifAppr(modelesDits, but, vousA, suite), g('objectif'), 20), 0);
      t = t[0].toUpperCase() + t.slice(1);
      ajouter({ cle: 'objectif', pour: att ? 'attention-' + att.id : o.cle, texte: t }); // (pour : la difficulté qu'il vise, voir lier)
    }
    // École : mot de fin de l'enseignant, puis souhaits de fêtes pour une période qui finit vers décembre.
    if (r.voix && pa.fins && kG && !exclues.includes('voix')) ajouter({ cle: 'voix', importance: 1.2, pol: 0, texte: remplir(tirer(moinsDeRepetitions(pa.fins[kG], brut), g('voix')), kG) });
    if (r.fetes && pa.fetes && p?.fin && (p.fin >= '11-15' || p.fin <= '01-10') && !exclues.includes('fetes')) ajouter({ cle: 'fetes', importance: 1.1, pol: 0, texte: tirer(pa.fetes, g('fetes')) });
    return morceaux;
  };

  // Liaisons entre les phrases (style « phrases ») : « En effet, » après le bilan quand la phrase le confirme ;
  // « Néanmoins, » d'un point fort à une difficulté, « En revanche, » dans l'autre sens ; « et » pour réunir deux points
  // forts courts dont le second commence par il / elle (« Il s’investit avec sérieux et obtient de bons résultats »).
  const debutMinuscule = t => (t.startsWith(prenom) ? t : t[0].toLocaleLowerCase('fr') + t.slice(1));
  const lier = liste => {
    if (tele) return liste.map(m => m.texte).join(' ');
    const sortie = [];
    // Une seule liaison de chaque sens dans l'appréciation : pas de « Néanmoins » s'il y a déjà un « mais »…
    const deja = inventaireAppr(liste.map(m => m.texte).join(' ')).liaisons;
    let enEffet = deja.has('explication'), opposition = deja.has('opposition'), lies = 0, avant = null;
    const sujet = new RegExp(`^(Il|Elle|${prenom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}) `);
    // (Suite de phrase : « Chloé doute » devient « elle doute » quand le prénom est déjà écrit.)
    const clesPhrases = []; // (pour chaque phrase écrite, les morceaux qu'elle réunit)
    const suiteDe = t => (sexe && t.startsWith(prenom + ' ') && sortie.join(' ').includes(prenom) ? (sexe === 'F' ? 'elle ' : 'il ') + t.slice(prenom.length + 1) : debutMinuscule(t));
    for (const m of liste) {
      let t = m.texte;
      const prec = sortie.at(-1);
      // École, style « Liées » (comme en EPS : moins de phrases courtes juxtaposées, plus de liens logiques).
      if (lieesEcole && avant && prec && /\.$/.test(prec)) {
        const remplacer = texte => { sortie[sortie.length - 1] = texte; clesPhrases.at(-1)?.add(m.cle); avant = m; };
        // 1. Les qualités du portrait en tête de la phrase suivante : « Chloé est une enfant consciencieuse et curieuse.
        // Elle réussit bien ses apprentissages. » → « Consciencieuse et curieuse, Chloé réussit bien ses apprentissages. »
        if (avant.adjs && prec === avant.texte && m.pol > 0 && sujet.test(t)) {
          const qui = prec.startsWith(prenom + ' ') ? prenom : sexe === 'F' ? 'elle' : 'il';
          remplacer(`${avant.adjs[0].toLocaleUpperCase('fr')}${avant.adjs.slice(1)}, ${qui} ${t.replace(sujet, '')}`);
          continue;
        }
        // 2. Un point fort et une difficulté dans la même phrase : « …, même si elle doute encore d’elle. » ; dans
        // l'autre sens : « …, mais elle progresse. » (une seule opposition dans l'appréciation).
        if (m.pol && avant.pol && avant.cle !== 'bilan' && avant.pol * m.pol < 0 && !opposition && !/:| mais | même si /.test(prec)
          && !/^(C’est|Comme)|, mais |:/.test(t) && prec.length + t.length < 190) {
          remplacer(prec.slice(0, -1) + (avant.pol > 0 ? ', même si ' : ', mais ') + suiteDe(t));
          opposition = true;
          continue;
        }
        // 3. Le conseil rattaché à la difficulté qu'il vise, si elle est dans la phrase d'avant : « Elle doute encore
        // d’elle : il faut maintenant oser se lancer. »
        if (m.cle === 'objectif' && avant.pol < 0 && clesPhrases.at(-1)?.has(m.pour) && !/:/.test(prec) && !/:|[.!?] /.test(t) && /\.$/.test(t) && prec.length < 140) {
          remplacer(prec.slice(0, -1) + ' : ' + debutMinuscule(t));
          continue;
        }
        // 4. Deux phrases de même sens sur l'élève, réunies par « et » (y compris une qualité du portrait ou deux
        // difficultés) : « Moussa se montre toujours prêt à aider ses camarades et participe… avec le sourire. »
        const memeSujet = sujet.test(t) && (prec.startsWith(prenom + ' ') || /^(Il|Elle) /.test(prec));
        // (Pas deux fois le même adverbe dans la phrase : « a parfois du mal… et entre parfois en conflit ».)
        const memeAdverbe = ['parfois', 'encore', 'souvent', 'toujours', 'volontiers'].some(x => new RegExp(`\\b${x}\\b`).test(prec) && new RegExp(`\\b${x}\\b`).test(t));
        if (memeSujet && !memeAdverbe && m.pol && avant.pol === m.pol && avant.cle !== 'bilan' && !avant.adjs && lies < 2
          && !/ et |:| même si | mais /.test(prec) && !/ et |:/.test(t) && prec.length < 95 && t.length < 95) {
          remplacer(prec.slice(0, -1) + (prec.includes(',') ? ', et ' : ' et ') + t.replace(sujet, ''));
          lies++;
          continue;
        }
      }
      if (avant && m.cle !== 'objectif' && m.pol) {
        // (« En effet » : une appréciation sur deux environ, toujours la même pour un élève donné ; pas devant le
        // portrait en style « Liées », dont les qualités passent en tête de la phrase suivante.)
        if (avant.cle === 'bilan' && !avant.exclam && !enEffet && m.pol === avant.pol && !(lieesEcole && m.adjs) && hasardAppr(g('en effet')) < 0.55) { t = 'En effet, ' + debutMinuscule(t); enEffet = true; }
        else if (avant.cle !== 'bilan' && avant.pol * m.pol < 0) {
          if (!opposition) { t = (avant.pol > 0 ? 'Néanmoins, ' : 'En revanche, ') + debutMinuscule(t); opposition = true; }
        }
        // « et » : deux points forts courts à la suite (jamais deux « et » dans une phrase). Même sujet (l'élève) :
        // « Il s’investit … et obtient … » ; sinon : « Les compétences … sont acquises et il obtient … ».
        // (Pas après une phrase du portrait : « Chloé est une élève consciencieuse et les apprentissages… ».)
        else if (avant.cle !== 'bilan' && !/^(portrait|situation|attention|lien|perso)-/.test(avant.cle) && avant.pol > 0 && m.pol > 0 && lies < 2 && prec && /\.$/.test(prec)
          && !/ et |^En effet|^Néanmoins|^En revanche|:/.test(prec) && !/ et |:/.test(t) && prec.length < 95 && t.length < 95) {
          // (« … et Léa obtient » : le prénom redit au milieu de la phrase est retiré, comme il / elle.)
          const debutSujet = new RegExp(`^(Il|Elle|${prenom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}) `);
          const memeSujet = debutSujet.test(t) && (prec.startsWith(prenom + ' ') || /^(Il|Elle) /.test(prec));
          // (Après une incise « , notamment en … » : « , et ».)
          const joint = /, notamment [^,]*\.$/.test(prec) ? ', et ' : ' et ';
          sortie[sortie.length - 1] = prec.slice(0, -1) + joint + (memeSujet ? (r.adresse === 'vous' ? vouvoyerAppr(t, prenom, sexe, tele).replace(/^Vous /, '') : t.replace(debutSujet, '')) : debutMinuscule(t));
          lies++; clesPhrases.at(-1)?.add(m.cle); avant = m;
          continue;
        }
      }
      sortie.push(t); clesPhrases.push(new Set([m.cle]));
      avant = m;
    }
    return sortie.join(' ');
  };

  // Texte final : liaisons, puis relecture (corrections sûres ; un adverbe répété malgré tout est retiré).
  // (« un bon trimestre… a progressé ce trimestre » : la période déjà nommée n'est pas redite.)
  const finir = liste => {
    let t = lier(liste);
    const i = t.indexOf(per);
    if (i >= 0) t = t.slice(0, i + per.length) + t.slice(i + per.length).split(' ' + ce).join('');
    t = corrigerAppr(t, { retirerAdverbes: true });
    // (Vouvoiement, anonyme : avant de compter la longueur, le texte transformé change de longueur.)
    return anonymeAppr(r, r.adresse === 'vous' ? corrigerAppr(vouvoyerAppr(t, prenom, sexe, tele)) : t, el);
  };
  // Longueur : phrases les plus courtes, puis on retire les dernières rubriques (avant l'objectif), puis le bilan.
  const essayer = () => {
  let morceaux = construire(false);
  const retirees = [];
  const longueur = () => finir(morceaux).length;
  if (longueur() > r.longueur) morceaux = construire(1);
  if (longueur() > r.longueur) morceaux = construire(true);
  // Le moins important d'abord (à importance égale, le plus loin dans l'ordre ; entre points de vigilance, la difficulté
  // la moins grave, et le comportement en dernier : il vient des observations écrites par l'enseignant) ;
  // le texte est refait à chaque retrait, pour que le prénom soit toujours cité avant « il / elle ».
  while (longueur() > r.longueur && morceaux.length > 1) {
    const rubriques = morceaux.filter(m => m.cle !== 'objectif' && m.cle !== 'bilan');
    const moindre = rubriques.length ? Math.min(...rubriques.map(m => m.importance)) : null;
    let candidates = rubriques.filter(m => m.importance === moindre);
    if (moindre === 5) {
      const leger = Math.max(...candidates.map(m => niv[m.cle] || 0));
      candidates = candidates.filter(m => (niv[m.cle] || 0) === leger);
      if (candidates.length > 1) candidates = candidates.filter(m => m.cle !== 'comportement');
    }
    const cle = moindre !== null ? candidates.at(-1).cle : morceaux.find(m => m.cle === 'bilan')?.cle;
    if (!cle) break;
    retirees.push(cle);
    morceaux = construire(true, retirees);
  }
  // Puis on remet ce qui tient encore dans la longueur (le dernier retiré, le plus important, en premier) :
  // retirer une longue phrase peut libérer la place d'une plus courte.
  for (const cle of [...retirees].reverse()) {
    const sans = retirees.filter(k => k !== cle), avecElle = construire(true, sans);
    if (finir(avecElle).length <= r.longueur) { retirees.splice(retirees.indexOf(cle), 1); morceaux = avecElle; }
  }
  // Rubriques retenues : on revient aux formulations libres (ou presque) si elles tiennent dans la longueur. Sinon
  // chaque rubrique garderait sa phrase la plus courte, la même à chaque « Autre formulation ».
  if (retirees.length) for (const court of [false, 1]) {
    const x = construire(court, retirees);
    if (finir(x).length <= r.longueur) { morceaux = x; break; }
  }
  // Toujours commencer par le prénom (style télégraphique : « Léa : investissement sérieux. … »).
  let texte = finir(morceaux);
  // (École : une ouverture sans prénom, « Excellent début d’année ! », reste en tête.)
  // (Anonyme : pas de prénom en tête.)
  if (texte && !texte.startsWith(prenom) && !morceaux[0]?.exclam && r.adresse !== 'vous' && !r.anonyme) texte = `${prenom} : ${texte[0].toLocaleLowerCase('fr')}${texte.slice(1)}`;
  return { texte, retirees, remarques: relireAppr(texte, elRelecture(r, el)).filter(x => x.grave).length };
  };
  // Relecture : si le texte garde une répétition ou une faute, d'autres formulations sont essayées ; on garde la meilleure
  // (le moins de remarques, puis le moins de rubriques laissées de côté).
  let meilleur = null;
  for (essai = 0; essai < 4; essai++) {
    const res = essayer();
    if (!meilleur || res.remarques * 10 + res.retirees.length < meilleur.remarques * 10 + meilleur.retirees.length) meilleur = res;
    if (!res.remarques) break;
  }
  // (École : remplacements appris des corrections de l'enseignant, faits sur le texte final ; texteBrut : sans eux, la
  // base gardée quand l'enseignant réécrit, pour que la comparaison montre toujours ses remplacements.)
  const appris = [];
  return { texte: appliquerApprisAppr(meilleur.texte, r, el.id, appris), appris, texteBrut: meilleur.texte, niveaux: niv, retirees: meilleur.retirees };
}

/* ---------- Style « Liées » (EPS) ----------
   Au lieu d'une phrase par rubrique (rythme haché), deux ou trois phrases reliées :
    1. une phrase qui relie l'engagement et les résultats (« Volontaire et appliquée, Léa s’appuie sur de bonnes
       capacités motrices pour progresser régulièrement. ») ;
    2. au plus deux compléments, introduits par une liaison (progrès, rôles, comportement, absences, place dans la classe) ;
    3. une fin qui rattache l'objectif ou les félicitations (« Qu’elle garde cette dynamique : bravo ! »).
   Modèles : {P} prénom, {Il} / {il} il ou elle, {masculin|féminin}, {Adj} / {adj} portrait d'engagement, {capa}
   (« de bonnes capacités motrices »), {res} (« de bons résultats »), {trav}, {eng}, {irreg}, {justes}, {apsa}, {ce}
   (« ce trimestre »), {duPer} (« du trimestre »), {suite} / {Suite} (« au prochain trimestre »), {but} (objectif à
   l'infinitif), {deBut} (« de » / « d’ » + objectif). Une liste peut dépendre du ton : { b, n, x }. */
const LIEES_APPR = {
  // Portrait d'engagement (attitude 3 ou 4), en tête de phrase.
  adj: {
    4: ['{très sérieux|très sérieuse} et volontaire', '{pleinement investi|pleinement investie}', '{consciencieux|consciencieuse} et {rigoureux|rigoureuse}',
      '{pertinent|pertinente} et {rigoureux|rigoureuse}', '{appliqué|appliquée} et toujours volontaire', '{engagé|engagée} et {exigeant|exigeante} envers {lui-même|elle-même}',
      '{motivé|motivée} et {rigoureux|rigoureuse}', '{remarquablement investi|remarquablement investie}', '{investi|investie} et {exemplaire|exemplaire}',
      '{assidu|assidue} et {exigeant|exigeante}', '{impliqué|impliquée} et {déterminé|déterminée}'],
    3: ['{sérieux|sérieuse} et {appliqué|appliquée}', 'volontaire et {appliqué|appliquée}', '{investi|investie} et {sérieux|sérieuse}', '{sérieux|sérieuse} et volontaire',
      '{appliqué|appliquée} et {engagé|engagée}', '{consciencieux|consciencieuse} et volontaire', '{motivé|motivée} et {sérieux|sérieuse}', '{impliqué|impliquée} et volontaire',
      '{assidu|assidue} et {appliqué|appliquée}', '{attentif|attentive} et {investi|investie}', '{régulier|régulière} dans ses efforts'],
  },
  capa: { 4: ['d’excellentes capacités motrices', 'de très bonnes capacités motrices', 'de très bonnes qualités physiques', 'd’excellentes aptitudes physiques', 'de remarquables qualités motrices',
    'de remarquables capacités motrices'],
    3: ['de bonnes capacités motrices', 'de réelles capacités motrices', 'de bonnes qualités motrices', 'de solides aptitudes physiques', 'de bonnes capacités physiques'] },
  // (Pas de « belles qualités » : l'enseignant préfère « de bonnes capacités ».)
  res: { 4: ['d’excellents résultats', 'de très bons résultats', 'des résultats remarquables', 'des performances de très bon niveau'],
    3: ['de bons résultats', 'des résultats solides', 'des résultats satisfaisants', 'de bonnes performances'] },
  capaDe: { 4: ['de ses excellentes capacités motrices', 'de ses très bonnes qualités physiques', 'de ses excellentes aptitudes physiques'],
    3: ['de ses bonnes capacités motrices', 'de ses réelles qualités motrices', 'de ses solides aptitudes physiques'] },
  // ([période, année] ; {per} : trimestre ou semestre.)
  unBon: { 4: [['un excellent {per}', 'un très bon {per}'], ['une excellente année', 'une très bonne année']],
    3: [['un bon {per}', 'un {per} réussi'], ['une bonne année', 'une année réussie']] },
  justesSans: { 2: ['perfectibles', 'fragiles', 'justes'], 1: ['fragiles', 'modestes'] },
  trav: { 4: ['rigoureux et toujours pertinent', 'exigeant et pertinent', 'très rigoureux', 'précis et exigeant'], 3: ['sérieux et régulier', 'appliqué et régulier', 'sérieux', 'consciencieux', 'soigné et régulier'] },
  eng: { 4: ['sans faille', 'exemplaire', 'remarquable', 'de tous les instants'], 3: ['sérieux', 'régulier', 'constant', 'soutenu', 'assidu'] },
  irreg: { 2: { b: ['encore irrégulier', 'irrégulier', 'trop inégal', 'en dents de scie'], n: ['irrégulier', 'inégal', 'en dents de scie'], x: ['trop irrégulier', 'insuffisant', 'bien trop inégal'] },
    1: { b: ['encore trop timide', 'encore hésitant', 'trop discret'], n: ['trop faible', 'insuffisant', 'très limité'], x: ['nettement insuffisant', 'bien trop faible', 'quasi inexistant'] } },
  justes: { 2: { b: ['encore perfectibles', 'encore justes', 'perfectibles', 'fragiles', 'en demi-teinte', 'un peu justes'], n: ['encore justes', 'moyens', 'justes', 'modestes'], x: ['insuffisants', 'trop justes', 'en deçà des attentes'] },
    1: { b: ['encore fragiles', 'encore modestes'], n: ['faibles', 'fragiles'], x: ['très insuffisants'] },
    // (Résultats corrects mais sous la moyenne de la classe.)
    // (Résultats corrects mais sous la moyenne de la classe : jamais comparés aux camarades dans le texte, qui est lu
    // par la famille — dits sans rien de négatif, ou avec la marge de progrès. Toujours après « restent », « sont » ou
    // « des résultats » : accordé avec « résultats ».)
    retrait: ['corrects', 'honorables', 'convenables', 'corrects mais perfectibles', 'corrects, avec encore une marge de progrès',
      'encore perfectibles', 'corrects, à confirmer'] },
  // (Après « encore » : « des résultats encore perfectibles ».)
  justesRetraitSans: ['perfectibles', 'à consolider', 'en construction'],
  // Phrase principale, selon l'engagement (A) et les résultats (M) : + (3 ou 4) ou − (1 ou 2).
  principale: {
    // Résultats corrects mais sous la moyenne de la classe, engagement correct ou bon (A+R) ou non mentionné (R) :
    // le potentiel, les progrès, la marge de progrès — jamais la classe. (Mêlées aux phrases « A+M- » / « M- ».)
    'A+R': ['{Adj}, {P} obtient des résultats corrects{apsa} et a les moyens d’aller encore plus loin.',
      '{P} fournit un travail {trav}{apsa} : ses résultats sont corrects et peuvent encore progresser.',
      'Grâce à un engagement {eng}, {P} obtient des résultats corrects{apsa}, qu’{il} peut encore améliorer.',
      '{Adj}, {P} progresse à son rythme{apsa} et peut viser plus haut.',
      '{Adj}, {P} construit peu à peu ses progrès{apsa}.',
      '{Adj}, {P} avance avec sérieux{apsa} et dispose d’une vraie marge de progrès.',
      'Par son engagement {eng}, {P} se donne les moyens de franchir un nouveau cap{apsa}.',
      // (D'après des appréciations de l'enseignant, v1.73.)
      '{P} se montre {adj} : cet engagement l’aidera à améliorer des résultats déjà satisfaisants{apsa}.',
      '{P} fournit un travail {trav}, ce qui lui permettra de consolider des résultats{apsa} satisfaisants mais perfectibles.',
      '{P} fait preuve d’un engagement {eng}{apsa}, même si les résultats restent un peu justes.',
      'Grâce à un travail {trav}, {P} obtient des résultats satisfaisants{apsa}, qu’{il} peut encore consolider.',
      '{Adj}, {P} obtient des résultats honorables{apsa} et peut encore gagner en assurance.',
      'Avec un engagement {eng}, {P} construit des résultats corrects{apsa}, qui ne demandent qu’à progresser.'],
    'R': ['{P} obtient des résultats corrects{apsa}, avec encore une marge de progrès.', '{P} obtient des résultats corrects{apsa} et peut viser plus haut.',
      '{P} progresse à son rythme{apsa}.', 'Les résultats de {P}{apsa} sont corrects et ne demandent qu’à progresser.'],
    'A+M+': ['{Adj}, {P} s’appuie sur {capa}{apsa} pour progresser régulièrement.',
      '{P} allie {capa}{apsa} à un travail {trav}, si bien qu’{il} réussit dans les activités proposées.',
      '{Adj}, {P} met en valeur {capa}{apsa}, ce qui lui permet d’obtenir {res}.',
      'Grâce à un engagement {eng} et à {capa}, {P} obtient {res}{apsa}.',
      '{Adj}, {P} exploite pleinement {capa}{apsa}, si bien qu’{il} réussit dans chacune des activités.',
      '{P} fait preuve d’un engagement {eng} qui, ajouté à {capa}, lui permet d’obtenir {res}{apsa}.',
      '{Adj} tout au long {duPer}, {P} a su mettre en valeur {capa}{apsa}.',
      '{Adj}, {P} réussit dans les activités proposées{apsa}, {porté|portée} par {capa}.',
      'Toujours {adj}, {P} obtient {res}{apsa}, fruit d’un travail {trav}.',
      '{Adj}, {P} réalise {unBon}{apsa}, grâce à {capa}.',
      'Par son engagement {eng}, {P} tire le meilleur parti {capaDe}{apsa}, si bien qu’{il} réalise {unBon}.',
      'Avec {capa} et un travail {trav}, {P} obtient {res}{apsa}.',
      '{Adj}, {P} se distingue{apsa} par {capa} et un travail {trav}.',
      '{P} obtient {res}{apsa}, grâce à {capa} et à un engagement {eng}.',
      '{Adj}, {P} confirme {capa}{apsa} et obtient {res}.',
      // (D'après des appréciations de l'enseignant, v1.73.)
      'Grâce à un engagement {eng} et à {capa}, {P} obtient {res}{apsa}.',
      'Avec {capa} et un engagement {eng}, {P} réalise {unBon}{apsa}.',
      '{P} conjugue {capa} et un travail {trav}{apsa}, ce qui lui vaut {res}.',
      'Toujours {adj}, {P} met {capa} au service de {res}{apsa}.',
      'Grâce à un travail {trav}, {P} tire profit {capaDe}{apsa} et obtient {res}.'],
    'A+M-': ['Même si les résultats{apsa} restent {justes}, {P} s’investit avec sérieux, ce qui est un réel atout pour progresser.',
      '{Adj}, {P} progresse à son rythme{apsa}, même si les résultats restent {justes}.',
      '{P} fournit un travail {trav}, ce qui lui permettra de consolider des résultats{apsa} qui restent {justes}.',
      '{Adj}, {P} ne ménage pas ses efforts, même si les résultats{apsa} restent {justes}.',
      '{Adj}, {P} fait de son mieux{apsa} : même si les résultats restent {justes}, cet état d’esprit lui permettra de progresser.',
      'Les résultats de {P}{apsa} restent {justes}, mais son engagement {eng} est un réel atout pour progresser.',
      'Grâce à un engagement {eng}, {P} avance à son rythme{apsa}, même si les résultats restent {justes}.',
      'Toujours {adj}, {P} fournit les efforts attendus, même si les résultats{apsa} restent {justes}.',
      '{P} se montre {adj} : cet engagement l’aidera à améliorer des résultats{apsa} qui restent {justes}.',
      '{P} aborde chaque activité avec sérieux ; cette attitude lui permettra d’améliorer des résultats{apsa} encore {justesSans}.',
      '{Adj}, {P} s’investit pleinement{apsa}, ce qui lui permettra de consolider des résultats qui restent {justes}.',
      '{Adj}, {P} ne se décourage jamais, même si les résultats{apsa} restent {justes}.',
      '{P} fait preuve d’un engagement {eng}{apsa}, qui l’aidera à améliorer des résultats encore {justesSans}.',
      'Par son engagement {eng}, {P} se donne les moyens de progresser{apsa}, même si les résultats restent {justes}.',
      // (D'après des appréciations de l'enseignant, v1.73.)
      '{P} fait preuve d’un engagement {eng}{apsa}, même si les résultats restent {justes}.',
      '{Adj}, {P} garde une belle volonté de progresser{apsa}, même si les résultats restent {justes}.',
      'Son engagement {eng} permet à {P} de progresser pas à pas{apsa}, même si les résultats restent {justes}.',
      '{P} s’investit avec régularité{apsa} : les résultats, encore {justesSans}, devraient suivre.'],
    'A+M1': ['Toujours volontaire, {P} ne ménage pas ses efforts malgré des difficultés réelles{apsa}, ce qui lui permet de progresser à son rythme.',
      'Malgré des difficultés{apsa}, {P} reste {investi|investie} et {sérieux|sérieuse}, un état d’esprit qui lui permettra de progresser.',
      '{Adj}, {P} affronte avec courage des difficultés réelles{apsa}, ce qui est un réel atout pour progresser.'],
    'A-M+': { b: ['{Doté|Dotée} {capa}{apsa}, {P} gagnerait à s’investir plus régulièrement pour les exploiter pleinement.',
      '{P} possède {capa}{apsa}, qu’un engagement plus constant lui permettrait de mieux exploiter.',
      '{P} dispose {capa}{apsa}, mais un engagement {irreg} l’empêche d’en tirer pleinement parti.',
      'Grâce à {capa}, {P} a les moyens de réussir{apsa}, à condition de s’investir plus régulièrement.',
      'Avec {capa}{apsa}, {P} pourrait viser haut en s’engageant pleinement.',
      '{P} a du potentiel{apsa}, mais doit s’investir plus régulièrement pour l’exprimer pleinement.'],
    n: ['Grâce à {capa}, {P} a les moyens de réussir{apsa}, à condition de s’investir plus régulièrement.','{P} dispose {capa}{apsa}, mais un engagement {irreg} l’empêche d’en tirer pleinement parti.',
      '{Doté|Dotée} {capa}{apsa}, {P} gagnerait à s’investir plus régulièrement pour les exploiter pleinement.',
      'Avec {capa}{apsa}, {P} pourrait viser haut en s’engageant pleinement.', '{P} a du potentiel{apsa}, que son engagement {irreg} ne permet pas d’exprimer.'],
    x: ['{P} se repose trop sur {capa}{apsa} : un engagement {irreg} limite ses résultats.',
      '{P} dispose {capa}{apsa}, mais un engagement {irreg} l’empêche d’en tirer parti.',
      'Malgré {capa}{apsa}, {P} reste en deçà de ses moyens, faute d’un engagement suffisant.', '{P} ne tire pas parti {capaDe}{apsa}, son engagement restant {irreg}.'] },
    'A-M-': { b: ['Avec un engagement {irreg}, {P} peine à progresser{apsa}, alors qu’{il} en a les moyens.',
      '{P} rencontre des difficultés{apsa}, qu’un engagement plus régulier l’aiderait à surmonter.',
      '{P} obtient des résultats {justes}{apsa}, car son engagement reste {irreg} : {il} a pourtant les moyens de mieux faire.',
      'Malgré des résultats {justes}{apsa}, {P} a les moyens de progresser, à condition de s’engager davantage en cours.',
      'Malgré des difficultés{apsa}, {P} peut progresser, à condition de s’investir avec plus de régularité.',
      'Les résultats de {P}{apsa} restent {justes} : un engagement plus soutenu l’aiderait à franchir un cap.',
      '{P} dispose de réelles marges de progrès{apsa}, qu’un investissement plus régulier permettrait d’exploiter.',
      '{P} connaît des difficultés{apsa}, mais peut redresser la barre en s’engageant davantage.',
      // (Courtes : quand la place manque.)
      '{P} peut mieux faire{apsa} en s’investissant davantage.', 'Les résultats de {P}{apsa} restent {justes}, faute de régularité.',
      'Un engagement plus régulier aiderait {P} à progresser{apsa}.', '{P} a des marges de progrès{apsa}, à condition de s’impliquer.',
      '{P} doit gagner en régularité pour progresser{apsa}.', 'Plus d’engagement permettrait à {P} de progresser{apsa}.', '{P} a les moyens de mieux faire{apsa}.',
      'Avec plus d’implication, {P} pourrait progresser{apsa}.'],
    n: ['{P} obtient des résultats {justes}{apsa}, en lien avec un engagement {irreg}.', '{P} peine à progresser{apsa}, faute d’un engagement suffisant.',
      'Les difficultés de {P}{apsa} tiennent en partie à un engagement {irreg}.', 'Avec un engagement {irreg}, {P} obtient des résultats {justes}{apsa}.',
      'Le manque de régularité dans l’engagement de {P} pèse sur ses résultats{apsa}.', '{P} reste en difficulté{apsa}, son investissement étant {irreg}.',
      'Le travail de {P}{apsa} manque de régularité.', '{P} doit s’investir davantage{apsa}.', 'Les résultats de {P}{apsa} restent {justes}.',
      '{P} peine à progresser{apsa}.', '{P} manque de régularité dans son travail{apsa}.'],
    x: ['Les résultats de {P}{apsa} sont {justes}, à l’image d’un engagement {irreg}.',
      '{P} obtient des résultats {justes}{apsa}, faute d’un engagement suffisant en cours.',
      'Faute d’un engagement suffisant, {P} obtient des résultats {justes}{apsa}.', 'Les résultats de {P}{apsa} restent {justes}, son engagement étant {irreg}.',
      '{P} ne s’investit pas assez{apsa}.', 'Le travail de {P}{apsa} reste insuffisant.', '{P} doit fournir bien plus d’efforts{apsa}.',
      '{P} ne fournit pas les efforts attendus{apsa}.', 'L’engagement de {P}{apsa} est insuffisant.'] },
    // Résultats non mentionnés (élève souvent malade ou dispensé, mais présent) : l'engagement seul, s'il est bon.
    'A+': ['{P} est {un élève|une élève} {adj}, qui fait preuve de sérieux dans chacune des activités.',
      '{Adj}, {P} s’investit avec sérieux à chaque cours.', '{P} se montre {adj} tout au long {duPer}.',
      '{P} fait preuve d’un engagement {eng} en cours.', '{P} aborde chaque cours avec un engagement {eng}.'],
    // (Avec un bon comportement : l'entraide, vue par l'enseignant.)
    'A+entraide': ['{P} est {un élève|une élève} {adj}, qui fait preuve de sérieux et d’un bel esprit d’entraide envers ses camarades.',
      '{Adj}, {P} fait preuve d’un bel esprit d’entraide envers ses camarades.',
      '{P} se montre {adj} et toujours {prêt|prête} à aider ses camarades.'],
    // Engagement non mentionné : les résultats seuls.
    'M+': ['{P} dispose {capa}{apsa}, ce qui lui permet d’obtenir {res}.', '{P} met en valeur {capa}{apsa}, si bien qu’{il} réussit dans les activités proposées.',
      'Grâce à {capa}, {P} obtient {res}{apsa}.', '{P} se distingue par {capa}{apsa}, qui lui permettent d’obtenir {res}.'],
    'M-': { b: ['{P} obtient des résultats {justes}{apsa}, qui ne demandent qu’à s’améliorer.', 'Malgré des résultats {justes}{apsa}, {P} a les moyens de progresser.', 'Les résultats de {P}{apsa} restent {justes}, mais une marge de progrès existe.'],
      n: ['{P} obtient des résultats {justes}{apsa}.', 'Les résultats de {P}{apsa} restent {justes}.'],
      x: ['{P} obtient des résultats {justes}{apsa}.', 'Les résultats de {P}{apsa} sont {justes}.'] },
  },
  // Compléments : une proposition précédée d'une liaison, prise dans « meme » quand elle va dans le sens de la phrase
  // principale, dans « contre » sinon. (Deux liaisons hors des familles de LIAISONS_APPR, « d’ailleurs », « qui plus
  // est », « pour autant », pour que deux compléments ne répètent jamais une liaison de même sens.)
  // (« D’ailleurs » appuie un point fort ; pour une difficulté de plus, « De plus », « En outre », « Qui plus est ».)
  liens: { meme: ['De plus', 'En outre', 'D’ailleurs', 'Qui plus est', 'D’autre part'], memeNeg: ['De plus', 'En outre', 'Qui plus est', 'D’autre part'],
    contre: ['Toutefois', 'Néanmoins', 'Cependant', 'Pour autant', 'Cela dit'] },
  complements: {
    progression: {
      4: ['{il} a nettement progressé {ce}', 'ses progrès sont remarquables {ce}', '{il} a fait de nets progrès {ce}'],
      3: ['{il} est en progrès {ce}', 'ses progrès sont réguliers et encourageants', '{il} progresse régulièrement'],
      1: { b: ['{il} s’est {montré|montrée} moins {régulier|régulière} {ce}, d’où des résultats en baisse', 'le niveau a baissé {ce}, ce qui appelle un sursaut',
        'les résultats ont fléchi {ce}', 'un léger recul est visible {ce}', '{il} a perdu un peu de régularité {ce}'],
        n: ['les résultats sont en baisse {ce}', 'le niveau a baissé {ce}', 'les résultats ont reculé {ce}', 'un recul est visible {ce}'],
        x: ['les résultats sont en net recul {ce}', 'le niveau est en net recul {ce}', 'les résultats ont nettement baissé {ce}'] },
    },
    methodo: {
      4: ['son sérieux dans les rôles confiés (arbitre, juge, observateur) est un réel atout pour le groupe', 'sa méthode de travail est un réel atout', '{il} assume avec beaucoup de sérieux les rôles confiés'],
      2: ['{il} doit gagner en rigueur dans les rôles et l’organisation', 'la tenue des rôles (arbitre, juge, observateur) reste à améliorer', 'la tenue des rôles reste fragile',
        '{il} doit gagner en rigueur dans les rôles', 'les rôles confiés demandent plus de rigueur', 'son organisation reste à consolider'],
      1: ['les rôles confiés (arbitre, juge, observateur) sont peu assumés', '{il} peine à s’organiser et à tenir les rôles confiés', 'les rôles confiés sont peu assumés'],
    },
    comportement: {
      4: ['son comportement, respectueux de tous, est exemplaire', 'son comportement est exemplaire envers chacun'],
      2: ['son attitude en cours, parfois dissipée, freine ses progrès', 'le respect des consignes doit s’améliorer', 'son attitude est parfois dissipée',
        'son comportement en cours reste inégal', 'son attitude en classe doit gagner en sérénité'],
      1: { b: ['le respect des règles et des camarades doit devenir une priorité', 'son comportement doit s’améliorer pour progresser sereinement', 'son comportement doit s’améliorer'],
        n: ['son comportement, qui nuit au travail de la classe, doit changer rapidement', 'son comportement pose problème et doit changer rapidement', 'son comportement pose problème'],
        x: ['son comportement, inacceptable, nuit au travail de la classe', 'son comportement est inacceptable et perturbe le groupe', 'son comportement est inacceptable'] },
    },
    competences: {
      4: ['les compétences travaillées sont très bien maîtrisées', 'la maîtrise des compétences travaillées est excellente', 'ce qui est travaillé en cours est très bien maîtrisé'],
      2: ['la maîtrise des compétences travaillées reste fragile', 'les compétences travaillées restent à consolider', 'ce qui est travaillé en cours n’est pas encore bien maîtrisé',
        'les acquis restent encore fragiles', 'plusieurs points travaillés en cours restent à consolider', 'certaines compétences ne sont pas encore acquises',
        'les apprentissages restent fragiles', 'tout n’est pas encore maîtrisé', 'certains acquis restent encore fragiles'],
      1: ['les compétences travaillées ne sont pas encore acquises', 'ce qui est travaillé en cours n’est pas encore acquis', 'les apprentissages ne sont pas encore acquis'],
    },
    absences: ['de nombreuses absences freinent ses progrès', 'des absences fréquentes nuisent à son travail', 'ses absences répétées pèsent sur ses résultats'],
    // (Sans liaison : phrase complète.)
    tete: ['{Il} se place ainsi parmi les meilleurs de la classe.', 'Cela {le|la} place parmi les meilleurs de la classe.',
      'Ses résultats {le|la} placent parmi les meilleurs de la classe.', '{Il} figure ainsi parmi les meilleurs élèves de la classe.'],
  },
  // Fin : félicitations (« haut ») ou objectif rattaché ; selon le ton, et pour « haut » selon le niveau d'ensemble.
  fin: {
    haut: { b4: ['Qu’{il} garde cette exigence : félicitations !', 'Je l’encourage à poursuivre dans cette voie : félicitations !', 'Bravo pour ce travail, à poursuivre {suite} !',
      'Félicitations pour cet état d’esprit, qu’{il} doit garder {suite} !',
      // (Courtes : quand la place manque.)
      'Toutes mes félicitations !', 'Qu’{il} continue ainsi : félicitations !', 'Excellent travail : félicitations !', 'Bravo pour cette belle réussite !',
      'Félicitations, {il} peut être {fier|fière} de son travail !', 'Une réussite à poursuivre : bravo !', 'Je l’encourage à garder ce cap {suite} !'],
    b: ['Je l’encourage à poursuivre dans cette voie : bravo !', 'C’est en gardant cet état d’esprit qu’{il} continuera de réussir : bravo !',
      'Qu’{il} garde cette dynamique {suite} : bravo !', 'Bravo pour cet état d’esprit, à conserver {suite} !',
      'Je {le|la} félicite pour ce travail et l’encourage à poursuivre {suite}.',
      'Qu’{il} continue ainsi : bravo !', 'Un bon travail à poursuivre : bravo !', 'Bravo, et bonne continuation !', 'C’est un bon travail : bravo !',
      'Je {le|la} félicite et l’encourage à continuer.',
      'Je {le|la} félicite pour ce travail et l’encourage à poursuivre ainsi {suite}.', 'Je l’encourage à garder ce cap {suite} !', 'Qu’{il} garde ce cap : bravo !'],
    n: ['Je l’encourage à poursuivre dans cette voie.', 'Qu’{il} garde cette dynamique {suite}.', 'Il faudra {but} {suite}.', 'Ce travail est à poursuivre {suite}.',
      'Qu’{il} continue ainsi.', 'Bon travail, à poursuivre.', 'Il faudra maintenir ce niveau {suite}.',
      'Ce niveau est à maintenir.', 'Un travail sérieux, à poursuivre.', 'Qu’{il} poursuive dans cette voie.', 'Des résultats à consolider {suite}.'],
    x: ['Qu’{il} garde cette exigence {suite}.', 'Il faudra {but} {suite}.', 'Ce niveau d’exigence doit être maintenu {suite}.', 'Ce niveau doit être confirmé {suite}.',
      'Qu’{il} maintienne ce niveau.', 'Il faudra désormais {but}.'] },
    but: { b: ['{Suite}, je l’encourage à {but} pour continuer de progresser. Courage !', 'Il reste maintenant à {but}, et les progrès suivront. Courage !',
      'Je l’encourage à {but} : c’est à cette condition qu’{il} pourra progresser {suite}.', 'Je l’encourage à {but} {suite} : ses efforts finiront par payer.',
      '{Suite}, {il} devra {but}, et je sais qu’{il} en est capable.', 'Je compte sur {lui|elle} pour {but} {suite} !', 'Je l’invite à {but} {suite} : courage !',
      // (Courtes : quand la place manque.)
      '{Il} devra {but} : courage !', 'Il faudra {but}. Bon courage !', 'À {lui|elle} de {but} {suite} !', 'Je l’invite à {but} : bon courage !',
      'L’objectif sera de {but} {suite}.', '{Il} doit à présent {but} : je compte sur {lui|elle} !', 'Prochaine étape : {but}.',
      'Pour aller plus loin, {il} devra {but}.', 'Je {le|la} sais capable de {but} : courage !', 'Je l’encourage à {but} {suite}.'],
    // (Bienveillant, niveau d'ensemble correct : les efforts sont salués.)
    b3: ['Je l’encourage à {but} {suite} : bravo pour ses efforts !', 'Je salue ses efforts ; il faudra maintenant {but}.',
      '{Suite}, je l’encourage à {but} pour continuer de progresser : qu’{il} garde ce cap !',
      'Je l’encourage à garder sa volonté de s’investir à chaque cours {suite} : qu’{il} garde ce cap !'],
    n: ['{Suite}, il faudra {but} pour progresser.', 'Il faut maintenant {but} : c’est à cette condition qu’{il} progressera.', 'Je l’encourage à {but} {suite}.', '{Suite}, {il} devra {but}.',
      '{Il} devra {but}.', 'Prochain objectif : {but}.', 'Pour progresser, {il} devra {but}.', 'L’objectif sera de {but}.'],
    x: ['{Il} devra impérativement {but} {suite}.', 'Il est essentiel {deBut} {suite}.', '{Suite}, {il} devra {but} : c’est à cette condition qu’{il} progressera.',
      '{Il} doit {but} sans attendre.', 'Il faudra désormais {but}.', 'J’attends {de lui|d’elle} qu’{il} parvienne à {but}.'] },
    // Quand la difficulté visée par l'objectif est déjà dite plus haut (« Il gagnerait à être plus attentif en cours. ») :
    // pas de redite (« Il devra travailler dans le calme »), un encouragement suffit.
    dejaDit: { b: ['Je compte sur {lui|elle} {suite} !', 'Je sais qu’{il} en est capable : courage !', 'Je {le|la} sais capable de progresser {suite} : courage !',
      'Courage, je compte sur {lui|elle} {suite} !', 'J’ai confiance en {lui|elle} pour la suite.'],
      n: ['Je compte sur {lui|elle} {suite}.', 'Un effort est attendu {suite}.', 'Des progrès sont attendus {suite}.'],
      x: ['Un net changement est attendu {suite}.', 'J’attends un réel sursaut {suite}.', 'Des progrès rapides sont attendus.'] },
  },
};

function redigerLieesAppr(el, periode, a, niveauxPerso, r, graine = 0) {
  const sexe = ['F', 'G'].includes(el.sexe) ? el.sexe : '';
  if (!sexe) return null;
  const vousLiees = t => anonymeAppr(r, r.adresse === 'vous' ? corrigerAppr(vouvoyerAppr(t, (el.prenom || '').trim() || el.nom, sexe)) : t, el);
  niveauxPerso = persoUtileAppr(r, a, niveauxPerso);
  const niv = { ...a.niveaux };
  for (const [k, v] of Object.entries(niveauxPerso)) niv[k] = v || null; // 0 = ne pas en parler
  const actives = rubriquesAppr(r, a, niveauxPerso), vigilance = vigilanceAppr(r, a, niveauxPerso);
  const thSE = themesSEAppr(a, niv, actives, niveauxPerso); // (savoir-être, voir THEMES_SE_APPR)
  const dit = k => (actives.includes(k) && niv[k] ? niv[k] : null);
  const L = LIEES_APPR, fem = sexe === 'F', ton = r.ton[0] === 'b' ? 'b' : r.ton[0] === 'e' ? 'x' : 'n';
  const prenom = (el.prenom || '').trim() || el.nom;
  const selon = x => (Array.isArray(x) ? x : x[ton] || x.n || []);
  // Les phrases parlent des capacités motrices : motricité non mentionnée → style « Phrases », sauf pour un bon
  // engagement (élève présent mais souvent malade ou dispensé : phrase « A+ », l'engagement seul).
  const cleM = dit('moteur') ? 'moteur' : null;
  const A = dit('attitude'), M = cleM ? niv[cleM] : null;
  if (!cleM && !(A >= 3)) return null;
  // (Résultats corrects, mais sous la moyenne de la classe : dits « un peu en retrait », jamais « bons ».)
  const retrait = M === 3 && a.details.position?.cle === 'retrait';
  const Mp = M >= 3 && !retrait;
  const p = periodesAnnee().find(x => x.id === periode), derniere = periode === 'annee' || periodesAnnee().at(-1)?.id === periode;
  const per = periode === 'annee' ? 'année' : p?.code?.startsWith('S') ? 'semestre' : 'trimestre';
  const ce = periode === 'annee' ? 'cette année' : `ce ${per}`, duPer = periode === 'annee' ? 'de l’année' : `du ${per}`;
  // (Plusieurs façons de dire la suite : « au prochain trimestre » ne vient pas après « ce trimestre ».)
  const suites = derniere ? ['l’an prochain', 'à l’avenir'] : [`au prochain ${per}`, 'pour la suite', 'dans les semaines à venir'];
  // (« En EPS » au lieu de l'activité, de temps en temps : demandé par l'enseignant ; aussi quand le nom de l'activité
  // ne se glisse pas dans une phrase.)
  const enEps = hasardAppr(`${el.id}|${periode}|${graine}|eps`) < 0.3;
  const apsa = (() => {
    const d = a.details, x = n => activiteDansPhrase(n);
    if (d.apsaSeule) return enEps || !x(d.apsaSeule) ? ' en EPS' : x(d.apsaSeule);
    if (Mp && d.apsaForte && x(d.apsaForte)) return ', notamment' + x(d.apsaForte);
    if (!Mp && d.apsaFaible && x(d.apsaFaible)) return ', notamment' + x(d.apsaFaible);
    return enEps ? ' en EPS' : '';
  })();
  const maj = s => (s ? s[0].toLocaleUpperCase('fr') + s.slice(1) : s);
  let essai = 0;
  const g = cle => `${el.id}|${periode}|${graine}|${essai}|liees|${cle}`;
  const kM = retrait ? 2 : M, kA = A || 3;
  // Classe : les élèves se partagent les tournures (place dans l'ordre alphabétique, voir analyserAppr). Pour un même
  // choix, chaque élève part d'une case de la liste décalée selon sa place : deux voisins n'ont jamais la même
  // tournure, et toutes servent avant qu'une revienne (pas premier avec la longueur de la liste).
  const rang = a.details.rang ?? -1;
  const departClasse = (n, cle) => {
    const commune = `${periode}|${graine}|${essai}|liees|${cle}`;
    let pas = 1 + Math.floor(hasardAppr('pas|' + commune) * (n - 1));
    const pgcd = (x, y) => (y ? pgcd(y, x % y) : x);
    while (pas > 1 && pgcd(pas, n) !== 1) pas--;
    // (+ un cran à chaque tour complet de la liste : deux élèves dont l’écart de place est un multiple de sa longueur
    // ne tombent pas sur la même case.)
    return (Math.floor(hasardAppr(commune) * n) + rang * pas + Math.floor(rang / n)) % n;
  };
  const tirer = (liste, cle) => (rang < 0 || liste.length < 2 ? choisirAppr(liste, g(cle)) : liste[departClasse(liste.length, cle)]);
  // Valeurs des cases ({adj}, {capa}…) : tirées pour chaque modèle candidat.
  const valeurs = n => ({
    adj: tirer(L.adj[kA >= 4 ? 4 : 3], 'adj' + n), capa: tirer(L.capa[kM >= 4 ? 4 : 3], 'capa' + n),
    res: tirer(L.res[kM >= 4 ? 4 : 3], 'res' + n), trav: tirer(L.trav[kA >= 4 ? 4 : 3], 'trav' + n),
    eng: tirer(L.eng[kA >= 4 ? 4 : 3], 'eng' + n), irreg: tirer(selon(L.irreg[kA <= 1 ? 1 : 2]), 'irreg' + n),
    justes: tirer(retrait ? L.justes.retrait : selon(L.justes[kM <= 1 ? 1 : 2]), 'justes' + n),
    justesSans: tirer(retrait ? L.justesRetraitSans : L.justesSans[kM <= 1 ? 1 : 2], 'justesSans' + n),
    capaDe: tirer(L.capaDe[kM >= 4 ? 4 : 3], 'capaDe' + n),
    unBon: tirer(L.unBon[kM >= 4 ? 4 : 3][periode === 'annee' ? 1 : 0], 'unBon' + n).replace('{per}', per),
  });
  const but = (() => {
    if (!actives.includes('objectif') || niv.objectif === null) return null;
    const o = objectifSEAppr(objectifAppr(niv, a, [...vigilance, ...actives.filter(k => !vigilance.has(k))]), thSE);
    return { cle: o.cle, liste: objectifsAppr()[o.cle] || [] };
  })();
  const remplir = (t, v = {}) => t
    .replace(/\{Adj\}/g, () => maj(v.adj)).replace(/\{(adj|capa|capaDe|res|trav|eng|irreg|justes|justesSans|unBon)\}/g, (x, k) => v[k] ?? '')
    .replace(/\{([^{}|]*)\|([^{}]*)\}/g, (x, m, f) => (fem ? f : m))
    .replace(/\{Il\}/g, fem ? 'Elle' : 'Il').replace(/\{il\}/g, fem ? 'elle' : 'il').replace(/\{P\}/g, prenom)
    .replace(/\{apsa\}(?= [\p{L}])/gu, apsa + (apsa.startsWith(',') ? ',' : '')).replace(/\{apsa\}/g, apsa)
    .replace(/\{ce\}/g, ce).replace(/\{duPer\}/g, duPer).replace(/\{Suite\}/g, () => maj(v.suite || suites[0])).replace(/\{suite\}/g, () => v.suite || suites[0])
    .replace(/\{deBut\}/g, () => (/^[aeiouyâàéèêîôûh]/i.test(v.but || '') ? 'd’' : 'de ') + (v.but || '')).replace(/\{but\}/g, () => v.but || '');
  const ignores = [prenom, ...prenom.split(/[\s-]+/)];
  // Ce que l'appli sait de tes habitudes (voir preferencesAppr) : tournures que tu gardes (« ★ »), tournures que tu
  // retires (écartées). Chaque texte rempli garde la clé de son modèle (« P:… » phrase principale, « C:… » complément,
  // « F:… » fin, « B:… » objectif).
  const prefs = preferencesAppr(), oublis = new Set(r.oublis || []), cleDe = new Map();
  const marquer = (texte, ...cles) => {
    const l = cleDe.get(texte) || [];
    for (const k of cles) if (k && !l.includes(k)) l.push(k);
    cleDe.set(texte, l);
    return texte;
  };
  const rejete = t => (cleDe.get(t) || []).some(k => { const x = prefs.rejets.get(k); return x && !oublis.has('rejet:' + k) && (x.eleves.size >= 2 || x.eleves.has(el.id)); });
  const scoreHabitude = t => (cleDe.get(t) || []).reduce((s, k) => s + (prefs.compte.get(k) || 0), 0);
  // Parmi des textes déjà remplis : ceux qui répètent le moins ce qui est écrit (et, en mode court, les plus courts).
  const choisir = (textes, cle, ecrit, court) => {
    // (Tournures que tu retires d'habitude : écartées tant qu'il en reste d'autres.)
    const gardees = textes.filter(t => !rejete(t));
    if (gardees.length) textes = gardees;
    if (!textes.length) return '';
    const c = textes.map(t => conflitsAppr(ecrit, t, ignores)), min = Math.min(...c);
    let l = textes.filter((t, i) => c[i] === min);
    // (court = 1 : parmi les plus courtes, à 30 caractères près ; 2 : à 10 près ; 3 : la plus courte.)
    if (court) { const lm = Math.min(...l.map(t => t.length)); l = l.filter(t => t.length <= lm + (court === 3 ? 0 : court === 2 ? 10 : 30)); }
    // Tes tournures habituelles (gardées chez deux élèves au moins, toutes classes confondues) passent en premier
    // environ deux fois sur trois ; la troisième, l'appli en propose d'autres, pour que tu en découvres de nouvelles.
    const habituelles = l.filter(t => scoreHabitude(t) >= 2);
    if (habituelles.length && habituelles.length < l.length && hasardAppr(g(cle) + '|habitude') < 0.65) l = habituelles;
    if (rang < 0 || l.length < 2) return choisirAppr(l, g(cle));
    // (Classe : la 1re des tournures permises en partant de la case de l'élève dans la liste complète.)
    const permis = new Set(l), n = textes.length, d0 = departClasse(n, cle);
    for (let k = 0; k < n; k++) { const t = textes[(d0 + k) % n]; if (permis.has(t)) return t; }
    return l[0];
  };

  // 1. Phrase principale.
  const cleP = !cleM ? 'A+' : !A ? (Mp ? 'M+' : 'M-') : A >= 3 ? (Mp ? 'A+M+' : M <= 1 ? 'A+M1' : 'A+M-') : (Mp ? 'A-M+' : 'A-M-');
  let modelesP = selon(L.principale[cleP]);
  if (cleP === 'A+M1') modelesP = [...modelesP, ...selon(L.principale['A+M-'])];
  // (Sans résultats, bon comportement : l'entraide peut être dite.)
  if (cleP === 'A+' && dit('comportement') >= 3) modelesP = [...L.principale['A+entraide'], ...modelesP];
  // (En retrait : aussi des phrases qui parlent du potentiel ou des progrès, pas seulement des résultats « justes ».)
  const retraitPositif = retrait && (!A || A >= 3);
  if (retraitPositif) modelesP = [...L.principale[A ? 'A+R' : 'R'], ...modelesP];
  // (Sans activité ou sans {Adj} : pas de modèle qui laisse une case vide.)
  // (Progression stable ou en baisse : pas de « pour progresser régulièrement ».)
  const nProg = dit('progression');
  if (nProg && nProg <= 2) modelesP = modelesP.filter(t => !/progress\S* régulièrement/.test(t));
  // (Rangés modèle après modèle, trois fois : deux cases voisines de la liste sont deux modèles différents.)
  const candidatsP = [0, 1, 2].flatMap(n => modelesP.map((t, i) => marquer(remplir(t, valeurs(i * 3 + n)), 'P:' + t)));
  const polP = (A && A >= 3 && Mp) || (!A && Mp) || retraitPositif || cleP === 'A+' ? 1 : -1;

  // 2. Compléments possibles, du plus important au moins important.
  const comps = [];
  // (La liaison dépend de la phrase d'avant : voir construire.)
  const ajouterComp = (cle, banque, prio, pol) => {
    if (!banque) return;
    const props = selon(banque);
    if (props.length) comps.push({ cle, prio, pol, props });
  };
  // Chaque proposition, avec chaque liaison du bon sens par rapport à la phrase d'avant (polAvant) : la relecture
  // garde celle qui ne répète rien.
  // (Engagement bon mais résultats justes : une difficulté de plus juste après est une nuance, « Toutefois, … »,
  // pas « En outre, … », qui accable un élève sérieux.)
  // → [[texte avec liaison, modèle]]
  const versionsComp = (c, polAvant, premier) => {
    if (c.cle === 'tete') return c.props.map(t => [t, t]);
    const sens = c.pol !== polAvant || (premier && c.pol < 0 && A >= 3) ? 'contre' : c.pol > 0 ? 'meme' : 'memeNeg';
    // (Deuxième difficulté chez un élève engagé : « Par ailleurs », jamais « En outre » ni « Qui plus est », qui accablent.)
    const liens = sens === 'memeNeg' && A >= 3 ? ['Par ailleurs', 'D’autre part'] : L.liens[sens];
    return c.props.flatMap(t => liens.map(l => [`${l}, ${t}.`, t]));
  };
  if (nProg && nProg !== 2) ajouterComp('progression', L.complements.progression[nProg], vigilance.has('progression') ? 5 : nProg === 3 ? 1 : 4, nProg >= 3 ? 1 : -1);
  const nMeth = dit('methodo');
  if (nMeth && nMeth !== 3) ajouterComp('methodo', L.complements.methodo[nMeth], vigilance.has('methodo') ? 5 : 3, nMeth >= 3 ? 1 : -1);
  const nComp = dit('comportement');
  // (Savoir-être : la phrase nomme le critère — partenaires, émotions, rapport aux autres —, pas « son comportement ».)
  if (nComp && nComp !== 3) ajouterComp('comportement', thSE.comport && nComp <= 2 ? LIEES_SE_APPR[thSE.comport][nComp] : L.complements.comportement[nComp],
    vigilance.has('comportement') ? 5.1 : nComp === 4 ? 2 : 4, nComp >= 3 ? 1 : -1);
  const nC = cleM === 'moteur' ? dit('competences') : null;
  // (Compétences fragiles et résultats justes : redondant, sauf si c'est le savoir-être qui pèche, même avec de bonnes notes.)
  if (nC && thSE.comp && nC <= 2) ajouterComp('competences', LIEES_SE_APPR[thSE.comp][nC], vigilance.has('competences') ? 5.2 : 4.6, -1);
  else if (nC && nC !== 3 && !(nC === 4 && M === 4) && !(nC <= 2 && !Mp)) ajouterComp('competences', L.complements.competences[nC], vigilance.has('competences') ? 5 : 2, nC >= 3 ? 1 : -1);
  if (a.details.absences >= 3 && A && A <= 2) ajouterComp('absences', L.complements.absences, 4.5, -1);
  if (a.details.position?.cle === 'tete' && Mp && polP > 0) ajouterComp('tete', L.complements.tete, 1.5, 1);
  comps.sort((x, y) => y.prio - x.prio);

  // 3. Fin.
  const kG = Math.round(moyenneListe([A, M, dit('competences')].filter(Boolean)));
  // (Pas de félicitations à la fin d'un texte qui signale une difficulté de savoir-être.)
  const modelesFin = !but ? (polP > 0 && ton !== 'x' && !thSE.comp && !thSE.comport ? L.fin.haut[kG >= 4 && ton === 'b' ? 'b4' : ton].filter(m => !m.includes('{but}')) : [])
    : but.cle === 'haut' ? L.fin.haut[kG >= 4 && ton === 'b' ? 'b4' : ton]
      : [...L.fin.but[ton], ...(ton === 'b' && kG >= 3 && A >= 3 ? L.fin.but.b3 : [])]; // (« bravo pour ses efforts » : s'il en fait)

  // court : formulations courtes des compléments et de la fin ; courtP : de la phrase principale (raccourcie en dernier,
  // pour que les élèves d'une classe ne commencent pas tous par la même phrase courte).
  // La difficulté visée par l'objectif est-elle déjà dite (complément du même thème, ou engagement dans la phrase principale) ?
  const SE_APPR = ['equipe', 'emotions', 'respect', 'conduite'];
  const objectifDejaDit = pris => {
    if (!but || but.cle === 'haut') return false;
    const k = but.cle;
    if (k === 'regularite') return pris.some(c => c.cle === 'progression');
    if (k === 'securite') return pris.some(c => c.cle === 'methodo');
    if (SE_APPR.includes(k)) return pris.some(c => (c.cle === 'comportement' && thSE.comport === k) || (c.cle === 'competences' && thSE.comp === k));
    if (k === 'attitude') return pris.some(c => c.cle === 'absences' || ((c.cle === 'comportement' || c.cle === 'competences') && [thSE.comport, thSE.comp].includes('engagement')));
    return pris.some(c => c.cle === k);
  };
  const construire = (nbComp, court, sansFin = false, courtP = court) => {
    let ecrit = '';
    const morceaux = [];
    const mettre = t => { if (t) { morceaux.push(t); ecrit += ' ' + t; } };
    mettre(choisir(candidatsP, 'principale', '', courtP));
    // (La phrase principale parle déjà de progrès : pas de « ses progrès sont réguliers » en plus.)
    const utiles = comps.filter(c => !(c.cle === 'progression' && nProg >= 3 && /progress/.test(ecrit))), pris = utiles.slice(0, nbComp);
    let polAvant = polP;
    // (« Cela la place parmi les meilleurs… » suit directement la phrase principale.)
    pris.sort((x, y) => (y.cle === 'tete') - (x.cle === 'tete'));
    for (const c of pris) {
      mettre(choisir(versionsComp(c, polAvant, c === pris[0]).map(([t, m]) => marquer(remplir(t), 'C:' + m)), 'comp-' + c.cle, ecrit, court));
      polAvant = c.pol;
    }
    if (sansFin) return fini(morceaux, utiles.slice(nbComp), true);
    const avecSuite = m => (/\{[Ss]uite\}/.test(m) ? suites : [null]);
    // Difficulté déjà dite plus haut : « Je compte sur lui au prochain trimestre ! » suffit (pas de redite) ; engagement
    // déjà dit dans la phrase principale (« … en s’engageant pleinement ») : ces fins-là s'ajoutent aux autres.
    const deja = objectifDejaDit(pris), engagementDit = but?.cle === 'attitude' && cleP.startsWith('A-');
    const modeles = deja ? selon(L.fin.dejaDit) : engagementDit ? [...modelesFin, ...selon(L.fin.dejaDit)] : modelesFin;
    const finsRemplies = modeles.flatMap(m => avecSuite(m).flatMap(s => (m.includes('{but}') || m.includes('{deBut}')
      ? (but?.liste || []).map(b => marquer(remplir(m, { but: b, suite: s }), 'F:' + m, 'B:' + b)) : [marquer(remplir(m, { suite: s }), 'F:' + m)])))
      // (Pas de « pour progresser pour la suite », ni de « pour … pour la suite ».)
      .filter(t => !/\bpour [^.!:;]* pour la suite/.test(t));
    mettre(choisir(finsRemplies, 'fin', ecrit, court));
    return fini(morceaux, utiles.slice(nbComp), false);
  };
  // (modeles : chaque morceau et les clés de son modèle, pour apprendre ce que tu gardes ou retires.)
  const fini = (morceaux, laisses, sansFin) => ({ texte: vousLiees(corrigerAppr(morceaux.join(' '), { retirerAdverbes: true })),
    modeles: morceaux.map(t => ({ t, k: cleDe.get(t) || [] })),
    retirees: [...laisses.map(c => c.cle).filter(k => RUBRIQUES_APPR[k]), ...(sansFin && modelesFin.length && but ? ['objectif'] : [])] });
  // Le plus de compléments possible dans la longueur ; les formulations courtes avant de retirer un complément ;
  // en dernier recours (longueur très courte), sans la fin.
  // (Un texte qui tient mais garde une répétition : on essaie encore avec un complément de moins ; le plus juste gagne.)
  const essayer = () => {
    let res = null;
    const noter = x => ({ ...x, remarques: relireAppr(x.texte, elRelecture(r, el)).filter(y => y.grave).length });
    // 1er passage : la phrase principale garde du choix (courtP 0 ou 1) ; un complément secondaire est laissé de côté
    // plutôt que de prendre partout la même phrase courte (jamais un point de vigilance, prio ≥ 5).
    // 2e passage : la phrase principale la plus courte, avec tous les compléments possibles.
    const nbMax = Math.min(2, comps.length), nbVigil = Math.min(nbMax, comps.filter(c => c.prio >= 5).length);
    for (const [paliers, nbMin] of [[[[0, 0], [1, 0], [2, 0], [1, 1], [2, 1], [2, 2], [3, 0], [3, 1]], nbVigil], [[[3, 2], [3, 3]], 0]]) {
      for (let nb = nbMax; nb >= nbMin && !(res && !res.remarques); nb--) {
        // (Compléments et fin raccourcis d'abord, la phrase principale ensuite.)
        for (const [court, courtP] of paliers) {
          const x = construire(nb, court, false, courtP);
          if (x.texte.length <= r.longueur) { const n = noter(x); if (!res || n.remarques < res.remarques) res = n; break; }
        }
      }
      if (res && !res.remarques) break;
    }
    if (!res) { const x = construire(0, 3, true); if (x.texte.length <= r.longueur) res = noter(x); }
    return res || noter(construire(0, 3));
  };
  let meilleur = null;
  for (essai = 0; essai < 4; essai++) {
    const res = essayer();
    if (!meilleur || res.remarques * 10 + res.retirees.length < meilleur.remarques * 10 + meilleur.retirees.length) meilleur = res;
    if (!res.remarques) break;
  }
  // (Repères montrés sous la carte : tournures habituelles « ★ », nouvelles « ✦ » — seulement une fois que l'appli
  // connaît assez tes choix.)
  const sansObjectif = l => l.filter(k => !k.startsWith('B:'));
  const habituelles = meilleur.modeles.filter(m => sansObjectif(m.k).some(k => (prefs.compte.get(k) || 0) >= 2)).length;
  const nouvelles = prefs.total >= 5 ? meilleur.modeles.filter(m => sansObjectif(m.k).length && sansObjectif(m.k).every(k => !prefs.compte.get(k))).length : 0;
  return { texte: meilleur.texte, texteBrut: meilleur.texte, niveaux: niv, retirees: [...new Set(meilleur.retirees)], modeles: meilleur.modeles, marques: { habituelles, nouvelles } };
}

/* ---------- Appréciation d'un élève (texte gardé, ou proposé) ---------- */

function appreciationEleve(el, periode, eleves, r = reglageAppr()) {
  const enreg = Donnees.get('suivis', idAppr(el.id, periode));
  const analyse = analyserAppr(el, periode, eleves);
  const propose = redigerAppr(el, periode, analyse, enreg?.niveaux, r, enreg?.graine || 0);
  // (Anonyme : aussi un texte réécrit à la main, et par sécurité la proposition, si un remplacement appris remet le prénom.)
  if (r.anonyme) propose.texte = anonymiserAppr(propose.texte, el);
  return { enreg, analyse, propose, texte: anonymeAppr(r, enreg?.texte || propose.texte, el), manuel: !!enreg?.texte };
}

function ecrireAppr(eleveId, periode, changements) {
  const id = idAppr(eleveId, periode), avant = Donnees.get('suivis', id) || {};
  const apres = { ...avant, id, eleveId, apsa: 'appréciation ' + periode, periode, niveaux: avant.niveaux || {}, graine: avant.graine || 0, texte: avant.texte || '', ...changements };
  if (JSON.stringify({ ...avant, maj: 0 }) === JSON.stringify({ ...apres, maj: 0 })) return;
  Donnees.ecrire('suivis', apres);
}

async function copierTexte(texte) {
  try { await navigator.clipboard.writeText(texte); }
  catch {
    const t = document.createElement('textarea');
    t.value = texte; document.body.append(t); t.select();
    document.execCommand('copy'); t.remove();
  }
  toast('Copié ✔ — colle-le dans le bulletin', 'ok');
}

/* ---------- Fenêtre « ✍ Appréciations » de la classe ---------- */

// École : situation montrée d'office (discipline.js › situations, champ quand) ; les autres attendent « + Autre situation ».
function situationUtileAppr(x, el, periode) {
  if (!x.quand) return false;
  const ps = periodesAnnee(), fin = periode === 'annee' || ps.at(-1)?.id === periode;
  const c = Donnees.get('classes', el.classeId), niv = c && typeof niveauEleve === 'function' ? niveauEleve(el, c) : '';
  if (x.quand === 'fin') return fin;
  if (x.quand === 'cm2') return fin && niv === 'CM2';
  if (x.quand === 'lecture') return niv === 'CP' || niv === 'CE1';
  if (x.quand === 'absences') {
    // (6 demi-journées d'absence sur la période, justifiées ou non ; sur l'année, 6 par période.)
    if (typeof appelsEleve !== 'function') return false;
    const abs = appelsEleve(el).filter(a => ['AN', 'AJ'].includes(a.etat) && (periode === 'annee' || periodeDe(a.date) === periode)).length;
    return abs >= 6 * (periode === 'annee' ? ps.length : 1);
  }
  return false;
}
// École : élèves dont « + Autre situation » est déplié (gardé quand la carte est redessinée).
const situationsDeplieesAppr = new Set();
// École : pastilles du portrait, à toucher pour décrire l'élève. Une ligne par thème (points forts | à surveiller),
// puis les situations utiles à ce moment de l'année. Au-delà de 3 pastilles, les autres s'estompent (toujours touchables).
function htmlPortraitAppr(el, periode) {
  const P = portraitProfil();
  if (!P) return '';
  const choisis = portraitAppr(el.id, periode), propre = Array.isArray(Donnees.get('suivis', idAppr(el.id, periode))?.portrait);
  const assez = choisis.length >= 3;
  const pastille = classe => x => {
    const oui = choisis.includes(x.id);
    return `<button type="button" class="pastille-portrait${classe}${assez && !oui ? ' estompee' : ''}" data-appr-portrait="${esc(x.id)}" aria-pressed="${oui}">${esc(x.nom)}</button>`;
  };
  const ligne = (titre, contenu) => `<div class="groupe-portrait"><span class="titre-portrait">${titre}</span><div class="pastilles-portrait">${contenu}</div></div>`;
  const themes = (P.themes || []).map(t => ligne(esc(t.nom), P.qualites.filter(x => x.theme === t.id).map(pastille('')).join('')
    + '<span class="sep-portrait" aria-hidden="true"></span>' + P.attention.filter(x => x.theme === t.id).map(pastille(' attention')).join(''))).join('');
  const deplie = situationsDeplieesAppr.has(el.id);
  const utiles = P.situations.filter(x => choisis.includes(x.id) || situationUtileAppr(x, el, periode)), autres = P.situations.filter(x => !utiles.includes(x));
  const situations = ligne('Situation', [...utiles, ...(deplie ? autres : [])].map(pastille(' situation')).join('')
    + (autres.length ? `<button type="button" class="lien" data-appr-situations aria-expanded="${deplie}">${deplie ? '− Moins' : '+ Autre situation'}</button>` : ''));
  const aide = assez ? `${choisis.length} pastilles choisies : c’est assez pour une appréciation. Retire-en une pour en changer`
    : `Portrait de ${esc(el.prenom || el.nom)} : touche 2 ou 3 pastilles pour rendre l’appréciation plus personnelle`;
  return `<div class="portrait-appr" role="group" aria-label="Portrait de l’élève">
    <p class="aide">${aide}${choisis.length && !propre ? ' (repris de la période précédente)' : ''}.</p>
    ${themes}${situations}${htmlPhrasesEleveAppr(el, periode)}</div>`;
}
// École : phrases écrites par l'enseignant pour cet élève aux autres périodes (voir phrasesEleveAppr), à reprendre d'un toucher.
function htmlPhrasesEleveAppr(el, periode) {
  const prises = Donnees.get('suivis', idAppr(el.id, periode))?.phrases || [];
  const toutes = [...new Set([...prises, ...phrasesEleveAppr(el.id, periode)])];
  if (!toutes.length) return '';
  return `<div class="groupe-portrait"><span class="titre-portrait">Tes phrases</span><div class="pastilles-portrait">${toutes.map(t => `<button type="button" class="pastille-portrait perso"
    data-appr-phrase="${esc(t)}" aria-pressed="${prises.includes(t)}" title="${esc(t)}">${esc(t.length > 48 ? t.slice(0, 46) + '…' : t)}</button>`).join('')}</div></div>`;
}

// suite : contenu ajouté au bas de la carte (fiche bilan : le ⚙ des réglages, dans la carte même).
function htmlCarteAppr(el, periode, eleves, r, suite = '') {
  const { analyse, propose, texte, manuel, enreg } = appreciationEleve(el, periode, eleves, r);
  const perso = persoUtileAppr(r, analyse, enreg?.niveaux);
  // Rubriques montrées : celles cochées, plus les décochées que le carnet signale (⚠ point de vigilance, en priorité
  // dans le texte). Une rubrique décochée mise à « non mentionné » disparaît (↺ niveaux calculés pour la retrouver).
  const vigilance = vigilanceAppr(r, analyse, perso), abordees = new Set(rubriquesAppr(r, analyse, perso));
  const puces = r.ordre.filter(k => k !== 'objectif' && (r.actives.includes(k) || abordees.has(k))).map(k => {
    const n = propose.niveaux[k] || 0, change = k in perso, vigil = vigilance.has(k);
    const noms = k === 'progression' ? NOMS_NIV_PROG : NOMS_NIV_APPR;
    const source = (vigil ? `⚠ Point de vigilance : ce que tu as rempli signale une difficulté, l’appréciation en parle en priorité${r.actives.includes(k) ? '' : ' (même si la rubrique est décochée)'}.\n` : '')
      + (change ? `Choisi par toi (calculé : ${analyse.niveaux[k] ? noms[analyse.niveaux[k]] : 'pas de donnée'})` : analyse.sources[k] || 'Pas de donnée : non mentionné');
    return `<button type="button" class="puce-appr n${n}${change ? ' change' : ''}${!change && analyse.defaut[k] ? ' defaut' : ''}${vigil ? ' vigilance' : ''}" data-appr-niveau="${k}"
      title="${esc(source + '\n(toucher pour changer)')}">${vigil ? '⚠ ' : ''}${esc(rubriqueAppr(k).nom)} <b>${n || '–'}</b><small>${esc(noms[n])}</small></button>`;
  }).join('');
  const retirees = propose.retirees.length && !manuel
    ? `<span class="aide">Faute de place, laissé de côté : ${propose.retirees.map(nomMorceauAppr).join(', ')}.</span>` : '';
  // Ce que l'apprentissage a changé dans cette proposition : corrections reprises, tournures habituelles, nouvelles.
  const marques = manuel ? [] : [
    propose.appris?.length ? `<span class="marque-appr appris" title="${esc('Corrigé d’après tes corrections :\n' + propose.appris.map(x => `« ${x.de} » → « ${x.vers} »`).join('\n'))}">🧠 ${propose.appris.length > 1 ? propose.appris.length + ' corrections apprises' : `appris : « ${esc(propose.appris[0].vers)} »`}</span>` : '',
    propose.marques?.habituelles ? `<span class="marque-appr habituelle" title="Tournure que tu gardes d’habitude (copiée chez au moins deux élèves) : proposée en premier">★ ${propose.marques.habituelles > 1 ? propose.marques.habituelles + ' tournures habituelles' : 'tournure habituelle'}</span>` : '',
    propose.marques?.nouvelles ? `<span class="marque-appr nouvelle" title="Tournure que tu n’as encore jamais utilisée">✦ ${propose.marques.nouvelles > 1 ? propose.marques.nouvelles + ' nouvelles tournures' : 'nouvelle tournure'}</span>` : '',
  ].filter(Boolean);
  return `<div class="carte-appr" data-appr-eleve="${el.id}">
    <div class="tete-appr"><b>${esc(el.nom)} ${esc(el.prenom)}</b>
      ${manuel ? '<span class="badge-appr">modifiée à la main</span>' : ''}
      <span class="espace"></span>
      ${manuel ? '<button type="button" data-appr-reproposer title="Remplacer ton texte par la proposition de l’appli">🔄 Reproposer</button>'
    : '<button type="button" data-appr-autre title="Mêmes niveaux, autres phrases">🎲 Autre formulation</button>'}
      <button type="button" data-appr-copier>📋 Copier</button></div>
    <div class="puces-appr">${puces}${Object.keys(perso).length ? '<button type="button" class="lien" data-appr-auto title="Revenir aux niveaux calculés par l’appli">↺ niveaux calculés</button>' : ''}</div>
    ${htmlPortraitAppr(el, periode)}
    <textarea class="texte-appr" data-appr-texte rows="3" maxlength="3000" aria-label="${esc(`Appréciation de ${el.nom} ${el.prenom}`)}">${esc(texte)}</textarea>
    <div class="pied-appr"><span class="compte-appr${texte.length > r.longueur ? ' trop' : ''}" data-appr-compte>${texte.length} / ${r.longueur} caractères</span>${retirees}${marques.join('')}</div>
    <div class="relecture-appr" data-appr-relecture>${htmlRelectureAppr(texte, el, prenomsAutresAppr(el, eleves), manuel)}</div>
    ${suite}
  </div>`;
}

async function ouvrirAppreciations(periodeVoulue, eleveVise) {
  const c = classeActive();
  if (!c) return;
  const eleves = elevesDe(c.id);
  if (!eleves.length) return toast('Pas encore d’élèves dans cette classe.', 'erreur');
  const periodes = periodesAnnee();
  // Période : celle demandée, sinon celle affichée dans Notes, sinon la période en cours.
  let periode = periodeVoulue || (periodeAffichee() !== 'annee' ? periodeAffichee() : periodeDe(aujourdhui()) || 'annee');
  let r = reglageAppr();

  const { d, resultat } = ouvrirModale(`Appréciations — ${c.nom}`, `
    <p class="aide">L’appli propose une appréciation pour chaque élève à partir de ton carnet : notes, degrés de maîtrise, ${motMin('lecons')}
      (présence, données relevées) et mots-clés de tes observations. Touche une rubrique pour changer son niveau ;
      tu peux aussi réécrire le texte. Tout reste dans ton carnet (chiffré sur la clé).</p>
    <div class="fiche-onglets" data-appr-periodes></div>
    <details class="reglages-appr"><summary>⚙ Réglages des appréciations <small>rubriques, ton, style, longueur</small><span class="puce-anonyme-appr" data-appr-puce-anonyme hidden>Anonymes</span></summary>
      <div data-appr-reglages>${htmlReglageAppr(r)}</div></details>
    <div data-appr-liste></div>`,
  '<button type="button" data-appr-actualiser title="Refaire toutes les appréciations de la période avec tes réglages actuels">🔄 Actualiser toutes</button>'
    + '<button type="button" data-appr-tout title="Copie « NOM Prénom [tab] appréciation », une ligne par élève (se colle aussi dans Excel)">📋 Copier toutes</button>'
    + '<button type="button" data-appr-ed title="Nécessite l’extension Passerelle (bouton puzzle, en bas à gauche). Rien n’est envoyé : c’est toi qui colles et qui enregistres.">📋 Reporter sur École Directe</button>'
    + '<span class="espace aide" data-appr-ed-message role="status"></span>' + htmlIndicateurApprisAppr() + '<button type="button" data-fermer class="primaire">Fermer</button>', 'modale-large modale-appr');
  const form = $('form', d);


  const dessiner = () => {
    $('[data-appr-periodes]', d).innerHTML = [...periodes.map(p => [p.id, p.code]), ['annee', 'Toute l’année']]
      .map(([v, nom]) => `<button type="button" class="${v === periode ? 'actif' : ''}" data-appr-periode="${v}">${nom}</button>`).join('');
    $('[data-appr-puce-anonyme]', d).hidden = !r.anonyme; // (rappel visible même réglages repliés)
    const evals = evalsPeriode(c.id, periode), seances = seancesPeriode(c.id, periode);
    $('[data-appr-liste]', d).innerHTML = (evals.length || seances.length ? ''
      : `<p class="aide">⚠ Aucune évaluation ni ${motMin('lecon')} sur cette période : les propositions ne s’appuient que sur tes observations.</p>`)
      + eleves.map(el => htmlCarteAppr(el, periode, eleves, r)).join('');
  };
  // Cartes des élèves (niveaux, formulation, texte réécrit, copier) : même fonctionnement que dans la fiche bilan.
  const { enregistrerTexte } = gererCartesAppr(d, { periode: () => periode, eleves, r: () => r });
  // (Le texte en cours de frappe est enregistré AVANT de changer les réglages : comparé à la proposition faite avec les
  // nouveaux réglages, il passerait pour réécrit à la main et ne suivrait plus les réglages.)
  const reglagesModifies = () => {
    enregistrerTexte();
    r = { ...reglageAppr(), ...lireReglageAppr(form) };
    ecrireReglage('appreciations', lireReglageAppr(form));
    dessiner();
    majIndicateurApprisAppr(d); // (une tournure décochée est oubliée)
  };

  d.addEventListener('click', e => lancer(async () => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.apprPeriode) { enregistrerTexte(); periode = b.dataset.apprPeriode; $('[data-appr-ed-message]', d).textContent = ''; dessiner(); return; }
    if (b.dataset.apprMonter || b.dataset.apprDescendre) { deplacerRubriqueAppr(b); reglagesModifies(); return; }
    if (b.matches('[data-appr-actualiser]')) {
      enregistrerTexte();
      if (await actualiserToutesAppr(eleves, periode, r)) { dessiner(); majIndicateurApprisAppr(d); }
      return;
    }
    if (b.matches('[data-appr-tout]')) {
      enregistrerTexte();
      const lignes = eleves.map(el => `${el.nom} ${el.prenom}\t${appreciationEleve(el, periode, eleves, r).texte}`).join('\n');
      for (const el of eleves) noterUtiliseAppr(el, periode, eleves, r);
      return copierTexte(lignes);
    }
    if (b.matches('[data-appr-ed]')) {
      enregistrerTexte();
      $('[data-appr-ed-message]', d).textContent = await apprVersEcoleDirecte(c, periode, eleves, r);
      return;
    }
  }));
  // Réglages : les appréciations sont refaites aussitôt (cases, listes) ; la longueur pendant la frappe, après une
  // courte pause (seule la liste est redessinée : le champ garde la main).
  let minuteurReglages = null;
  d.addEventListener('change', e => { if (e.target.closest('[data-appr-reglages]')) { clearTimeout(minuteurReglages); reglagesModifies(); } });
  d.addEventListener('input', e => {
    if (!e.target.closest('[data-appr-reglages]') || e.target.type !== 'number') return;
    clearTimeout(minuteurReglages);
    minuteurReglages = setTimeout(reglagesModifies, 500);
  });

  dessiner();
  if (eleveVise) d.querySelector(`[data-appr-eleve="${eleveVise}"]`)?.scrollIntoView({ block: 'center' });
  await resultat;
  enregistrerTexte();
  rendre();
}

// « 🔄 Actualiser toutes » : les appréciations proposées par l'appli sont refaites à chaque affichage ; restent figées
// celles réécrites à la main (texte gardé) et les niveaux choisis par l'enseignant. On lui demande lesquels remplacer.
// Renvoie true si quelque chose doit être redessiné.
async function actualiserToutesAppr(eleves, periode, r) {
  const fiches = eleves.map(el => ({ el, s: Donnees.get('suivis', idAppr(el.id, periode)) })).filter(x => x.s);
  const manuels = fiches.filter(x => x.s.texte);
  const choisis = fiches.filter(x => Object.keys(persoUtileAppr(r, null, x.s.niveaux)).length);
  if (!manuels.length && !choisis.length) {
    toast('Appréciations actualisées : elles suivent toutes tes réglages.', 'ok');
    return true;
  }
  const noms = l => l.map(x => `${x.el.prenom} ${x.el.nom}`).join(', ');
  const { resultat } = ouvrirModale('Actualiser toutes les appréciations', `
    <p>Les appréciations proposées par l’appli sont refaites avec tes réglages actuels. Certaines restent comme tu les as laissées :</p>
    ${manuels.length ? `<label class="case"><input type="checkbox" name="textes" checked>
      Remplacer ${manuels.length > 1 ? `les ${manuels.length} textes modifiés` : 'le texte modifié'} à la main par une nouvelle proposition
      <small class="aide">(${esc(noms(manuels))})</small></label>` : ''}
    ${choisis.length ? `<label class="case"><input type="checkbox" name="niveaux">
      Revenir aussi aux niveaux calculés par l’appli, là où tu as changé une rubrique
      <small class="aide">(${esc(noms(choisis))})</small></label>` : ''}
    <p class="aide">Ce que l’appli a appris de tes corrections est gardé.</p>`,
    '<span class="espace"></span><button type="button" data-fermer>Annuler</button><button value="ok" class="primaire">🔄 Actualiser</button>');
  const res = await resultat;
  if (res.action !== 'ok') return false;
  const textes = res.data.textes === 'on', niveaux = res.data.niveaux === 'on';
  let n = 0;
  for (const { el, s } of fiches) {
    const ch = {};
    if (textes && s.texte) {
      ch.texte = '';
      if (s.base && s.texte !== s.base) { ch.correction = { base: s.base, texte: s.texte, baseModeles: s.baseModeles || [] }; ch.base = ''; ch.baseModeles = []; }
    }
    if (niveaux && choisis.some(x => x.el.id === el.id)) ch.niveaux = {};
    if (Object.keys(ch).length) { ecrireAppr(el.id, periode, ch); n++; }
  }
  toast(n ? `${pluriel(n, 'appréciation')} refaite${n > 1 ? 's' : ''} avec tes réglages.` : 'Appréciations actualisées.', 'ok');
  return true;
}

// Cartes d'appréciation (fenêtre ✍ Appréciations et fiche bilan) : toucher une rubrique change son niveau,
// « Autre formulation », « Reproposer », retour aux niveaux calculés, texte réécrit (enregistré pendant la frappe), copier.
// Tout est rangé au même endroit (suivis « appréciation <période> ») : la fiche bilan et la fenêtre de la classe montrent
// toujours la même appréciation. ctx : { periode(), eleves, r(), suite() (bas de carte, facultatif) } ;
// renvoie { enregistrerTexte, dessinerCarte }.
function gererCartesAppr(d, ctx) {
  const dessinerCarte = id => {
    const carte = d.querySelector(`[data-appr-eleve="${id}"]`);
    if (carte) carte.outerHTML = htmlCarteAppr(Donnees.get('eleves', id), ctx.periode(), ctx.eleves, ctx.r(), ctx.suite?.() || '');
  };
  let minuteur = null, enAttente = null;
  const enregistrerTexte = () => {
    clearTimeout(minuteur);
    if (!enAttente) return;
    const { eleve, per, texte } = enAttente;
    enAttente = null;
    const p = appreciationEleve(Donnees.get('eleves', eleve), per, ctx.eleves, ctx.r()).propose, propose = p.texte;
    // (La proposition de départ est gardée, pour que l'appli apprenne des corrections : voir apprisAppr.)
    const apprend = apprendAppr(), avant = apprend ? new Set(apprisAppr().tous.map(x => x.cle)) : null;
    // (baseModeles : les modèles des phrases proposées, pour apprendre lesquelles tu retires ; voir rejetsCorrectionAppr.)
    ecrireAppr(eleve, per, { texte: texte === propose ? '' : texte,
      ...(apprend ? { base: texte === propose ? '' : p.texteBrut, baseModeles: texte === propose ? [] : p.modeles || [] } : {}) });
    if (!apprend) return;
    // Nouvelle tournure confirmée (vue chez deux élèves) : dite une fois, puis appliquée partout.
    const nouvelles = apprisAppr().tous.filter(x => !avant.has(x.cle));
    if (nouvelles.length) toast(`🧠 Appris : « ${nouvelles[0].de} » → « ${nouvelles[0].vers} » (appliqué aux autres appréciations)`, 'ok');
    majIndicateurApprisAppr(d);
  };
  // Changer un niveau ou la formulation remplace le texte proposé ; un texte réécrit à la main est d'abord confirmé.
  const garderTexteManuel = async id => {
    if (!Donnees.get('suivis', idAppr(id, ctx.periode()))?.texte) return true;
    return confirmer('Tu as réécrit cette appréciation à la main. La remplacer par une nouvelle proposition ?', 'Remplacer');
  };
  d.addEventListener('click', e => lancer(async () => {
    const b = e.target.closest('button'), carte = b?.closest('[data-appr-eleve]');
    if (!carte) return;
    const id = carte.dataset.apprEleve, el = Donnees.get('eleves', id), periode = ctx.periode(), r = ctx.r();
    enregistrerTexte();
    if (b.matches('[data-appr-copier]')) { noterUtiliseAppr(el, periode, ctx.eleves, r); return copierTexte($('[data-appr-texte]', carte).value.trim()); }
    if (b.matches('[data-appr-corriger]')) {
      // Corrections sûres seulement (espaces, majuscules, élisions, mot doublé) : le texte de l'enseignant reste le sien.
      const zone = $('[data-appr-texte]', carte), corrige = corrigerAppr(zone.value.trim());
      ecrireAppr(id, periode, { texte: corrige });
      return dessinerCarte(id);
    }
    if (b.matches('[data-appr-reproposer]')) { ecrireAppr(id, periode, { texte: '' }); return dessinerCarte(id); }
    if (b.matches('[data-appr-autre]')) {
      const enreg = Donnees.get('suivis', idAppr(id, periode));
      ecrireAppr(id, periode, { graine: (enreg?.graine || 0) + 1, texte: '' });
      return dessinerCarte(id);
    }
    if (b.matches('[data-appr-auto]')) {
      if (!(await garderTexteManuel(id))) return;
      ecrireAppr(id, periode, { niveaux: {}, texte: '' });
      return dessinerCarte(id);
    }
    if (b.dataset.apprPhrase) {
      // École : une phrase écrite par l'enseignant à une autre période, reprise ou retirée.
      if (!(await garderTexteManuel(id))) return;
      const t = b.dataset.apprPhrase, prises = Donnees.get('suivis', idAppr(id, periode))?.phrases || [];
      ecrireAppr(id, periode, { phrases: prises.includes(t) ? prises.filter(x => x !== t) : [...prises, t], texte: '' });
      dessinerCarte(id);
      [...d.querySelectorAll(`[data-appr-eleve="${id}"] [data-appr-phrase]`)].find(x => x.dataset.apprPhrase === t)?.focus();
      return;
    }
    if (b.matches('[data-appr-situations]')) {
      // École : « + Autre situation » déplié ou replié (rien n'est écrit dans le carnet).
      if (!situationsDeplieesAppr.delete(id)) situationsDeplieesAppr.add(id);
      dessinerCarte(id);
      d.querySelector(`[data-appr-eleve="${id}"] [data-appr-situations]`)?.focus();
      return;
    }
    if (b.dataset.apprPortrait) {
      // École : une pastille du portrait de plus ou de moins (gardé pour cette période, et repris par les suivantes).
      if (!(await garderTexteManuel(id))) return;
      const x = b.dataset.apprPortrait, portrait = new Set(portraitAppr(id, periode));
      if (portrait.has(x)) portrait.delete(x); else portrait.add(x);
      ecrireAppr(id, periode, { portrait: [...portrait], texte: '' });
      dessinerCarte(id);
      d.querySelector(`[data-appr-eleve="${id}"] [data-appr-portrait="${x}"]`)?.focus();
      return;
    }
    if (b.dataset.apprNiveau) {
      if (!(await garderTexteManuel(id))) return;
      // 1 → 2 → 3 → 4 → non mentionné → 1…
      const k = b.dataset.apprNiveau;
      const actuel = appreciationEleve(el, periode, ctx.eleves, r).propose.niveaux[k] || 0;
      const suivant = actuel >= 4 ? 0 : actuel + 1;
      const enreg = Donnees.get('suivis', idAppr(id, periode));
      const a = analyserAppr(el, periode, ctx.eleves);
      const niveaux = persoUtileAppr(r, a, enreg?.niveaux);
      // Revenir au niveau calculé par l'appli efface le choix.
      if (suivant === (a.niveaux[k] || 0)) delete niveaux[k]; else niveaux[k] = suivant;
      ecrireAppr(id, periode, { niveaux, texte: '' });
      dessinerCarte(id);
      d.querySelector(`[data-appr-eleve="${id}"] [data-appr-niveau="${k}"]`)?.focus();
    }
  }));
  d.addEventListener('input', e => {
    if (!e.target.matches('[data-appr-texte]')) return;
    const carte = e.target.closest('[data-appr-eleve]'), n = e.target.value.trim().length, r = ctx.r();
    const compte = $('[data-appr-compte]', carte);
    compte.textContent = `${n} / ${r.longueur} caractères`;
    compte.classList.toggle('trop', n > r.longueur);
    enAttente = { eleve: carte.dataset.apprEleve, per: ctx.periode(), texte: e.target.value.trim() };
    clearTimeout(minuteur);
    minuteur = setTimeout(() => {
      enregistrerTexte();
      // Relecture du texte tapé (une fois la frappe arrêtée)
      const el = Donnees.get('eleves', carte.dataset.apprEleve), zone = $('[data-appr-relecture]', carte);
      if (el && zone) zone.innerHTML = htmlRelectureAppr(e.target.value, el, prenomsAutresAppr(el, ctx.eleves), true);
    }, 800);
  });
  return { enregistrerTexte, dessinerCarte };
}
