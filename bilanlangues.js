'use strict';
// Carnet d'anglais (profil().bilanActivites) : 💬 Bilan par activité langagière, dans l'onglet Notes (fenêtre des bilans, bilansvt.js).
// Une ligne par élève, une colonne par activité (CO, CE, EOC, EOI, EE, médiation) : degré moyen 1 à 4 sur la période,
// calculé par l'appli à partir
//   - des degrés des compétences des évaluations (chaque descripteur du programme est rattaché à une ou plusieurs activités) ;
//   - de la note des évaluations dont l'activité se lit dans le barème ou le titre (« Compréhension de l’oral »…) ;
//   - si on le veut, des relevés des séances (« Compréhension (oral, écrit) », « Participation orale »…).
// Le rattachement est rangé ici, à part : les codes et identifiants publiés de referentiel.js ne changent pas.

const ACTIVITES_LANGAGIERES = [
  { id: 'CO', nom: 'Compréhension de l’oral', court: 'CO', enPhrase: 'en compréhension de l’oral' },
  { id: 'CE', nom: 'Compréhension de l’écrit', court: 'CE', enPhrase: 'en compréhension de l’écrit' },
  { id: 'EOC', nom: 'Expression orale en continu', court: 'EOC', enPhrase: 'à l’oral' },
  { id: 'EOI', nom: 'Interaction orale', court: 'EOI', enPhrase: 'à l’oral' },
  { id: 'EE', nom: 'Expression écrite', court: 'EE', enPhrase: 'à l’écrit' },
  { id: 'MED', nom: 'Médiation', court: 'Méd.', enPhrase: 'en médiation' },
];

// Rattachement des descripteurs (id `référentiel.bloc.n`) aux activités. Par défaut, selon le bloc du programme 2025 :
// Compréhension (C) → CO et CE ; Expression (E) → EOC et EE ; Interaction-médiation (I) → EOI. Cycle 4 de 2020 : le champ
// est déjà l'activité (la compétence culturelle CULT n'en est pas une). Exceptions lues dans les textes officiels
// (BO n° 22 du 29/05/2025) : document écrit ou oral seulement, « transmettre », « résumer (en langue Y) », « rendre compte »,
// « faciliter la coopération », organiser un travail de groupe, aider dans un différend → médiation.
const ACTIVITES_PAR_BLOC = { C: ['CO', 'CE'], E: ['EOC', 'EE'], I: ['EOI'], CO: ['CO'], CE: ['CE'], EOC: ['EOC'], EE: ['EE'], EOI: ['EOI'] };
const RATTACHEMENT_ACTIVITES = {
  // 6e
  'ang6e.I.4': ['MED'], 'ang6e.I.8': ['MED'],
  // 5e
  'ang5e.E.5': ['EE'], 'ang5e.I.4': ['MED'], 'ang5e.I.7': ['MED'], 'ang5e.I.8': ['MED'],
  // 4e (programme 2025)
  'ang4e.I.4': ['MED'], 'ang4e.I.8': ['MED'],
  // 3e (programme 2025)
  'ang3e.C.2': ['CE'], 'ang3e.C.3': ['CO'], 'ang3e.C.4': ['CE'], 'ang3e.E.3': ['EE'], 'ang3e.E.5': ['EOC'],
  'ang3e.I.3': ['MED'], 'ang3e.I.4': ['MED'], 'ang3e.I.7': ['MED'], 'ang3e.I.8': ['MED'], 'ang3e.I.9': ['MED'], 'ang3e.I.10': ['MED'],
  // Seconde
  'ang2nde.C.2': ['CO'], 'ang2nde.C.3': ['CE'], 'ang2nde.E.5': ['EE'],
  'ang2nde.I.3': ['MED'], 'ang2nde.I.6': ['MED'], 'ang2nde.I.7': ['MED'], 'ang2nde.I.8': ['MED'], 'ang2nde.I.10': ['MED'],
  // Première
  'ang1re.C.1': ['CE'], 'ang1re.C.2': ['CO'], 'ang1re.C.3': ['CE'], 'ang1re.C.4': ['CO'], 'ang1re.C.5': ['CE'],
  'ang1re.E.2': ['EOC'], 'ang1re.E.6': ['EE'],
  'ang1re.I.3': ['MED'], 'ang1re.I.4': ['MED'], 'ang1re.I.5': ['MED'], 'ang1re.I.6': ['MED'], 'ang1re.I.9': ['MED'], 'ang1re.I.10': ['MED'],
  'ang1re.I.11': ['MED'], 'ang1re.I.13': ['MED'],
  // Terminale
  'angTle.C.1': ['CE'], 'angTle.C.2': ['CO'], 'angTle.C.4': ['CO'], 'angTle.C.5': ['CE'], 'angTle.E.2': ['EOC'],
  'angTle.I.3': ['MED'], 'angTle.I.4': ['MED'], 'angTle.I.5': ['MED'], 'angTle.I.6': ['MED'], 'angTle.I.9': ['MED'], 'angTle.I.10': ['MED'],
  'angTle.I.11': ['MED'], 'angTle.I.12': ['MED'],
};
const avecBilanActivites = () => !!profil().bilanActivites;
function activitesAttendu(a) {
  if (!a || !REFERENTIEL.refs[a.refId]?.id?.startsWith('ang')) return [];
  return RATTACHEMENT_ACTIVITES[a.id] || ACTIVITES_PAR_BLOC[a.ca] || [];
}
// Activité d'une évaluation, lue dans le type de son barème ou dans son titre (« Compréhension de l’oral — … »).
const MOTS_ACTIVITES = [
  ['CO', /compr[ée]hension (de l.)?oral|\bCO\b|listening/i], ['CE', /compr[ée]hension (de l.)?[ée]crit|\bCE\b|reading/i],
  ['EOI', /interaction|\bEOI\b|dialogue/i], ['EOC', /expression orale|oral en continu|\bEOC\b|speaking/i],
  ['EE', /expression [ée]crite|\bEE\b|writing/i], ['MED', /m[ée]diation/i],
];
function activitesTexte(t) {
  const ids = MOTS_ACTIVITES.filter(([, re]) => re.test(t || '')).map(([id]) => id);
  return ids.includes('EOI') ? ids.filter(x => x !== 'EOC') : ids; // (« Interaction orale » n'est pas de l'expression en continu)
}
function activitesEval(e) {
  const br = e.bareme ? (Donnees.get('baremes', e.bareme.id)?.apsa || e.bareme.titre) : '';
  const parBareme = activitesTexte(br);
  return parBareme.length ? parBareme : activitesTexte(e.titre);
}
// Relevés des séances (données de type « échelle », 1 à 4) : d'après le nom de la donnée.
function activitesIndicateur(ind) {
  if (ind.type !== 'echelle') return [];
  const n = sansAccent(ind.nom || '');
  if (/participation orale|prise de parole/.test(n)) return ['EOI'];
  if (/comprehension/.test(n)) return /oral/.test(n) && !/ecrit/.test(n) ? ['CO'] : /ecrit/.test(n) && !/oral/.test(n) ? ['CE'] : ['CO', 'CE'];
  if (/expression/.test(n)) return /oral/.test(n) && !/ecrit/.test(n) ? ['EOC'] : /ecrit/.test(n) && !/oral/.test(n) ? ['EE'] : ['EOC', 'EE'];
  if (/interaction|dialogue/.test(n)) return ['EOI'];
  if (/mediation/.test(n)) return ['MED'];
  return activitesTexte(ind.nom);
}

// Calcul : pour chaque élève et chaque activité, la liste des degrés relevés sur la période.
// Une évaluation dont le titre ou le barème nomme l'activité compte pour elle : un descripteur « CO et CE » évalué dans une
// compréhension de l'oral compte en CO ; un descripteur d'une autre activité (I5 dans une expression écrite) compte pour
// l'activité de l'évaluation. Sans compétence rattachée, la note devient un degré (seuils de la classe).
function bilanActivites(c, periode, avecSeances = true) {
  const eleves = elevesDe(c.id), vals = new Map(eleves.map(el => [el.id, Object.fromEntries(ACTIVITES_LANGAGIERES.map(a => [a.id, []]))]));
  const sources = Object.fromEntries(ACTIVITES_LANGAGIERES.map(a => [a.id, { evals: [], seances: [] }]));
  const ajouter = (elId, act, v) => { if (v >= 1 && v <= 4) vals.get(elId)[act].push(v); };
  for (const e of evalsPeriodeSvt(c, periode)) {
    const actEval = activitesEval(e), comps = competencesEval(e).filter(a => !a.id.startsWith('libre:'));
    const mesurees = new Set();
    for (const a of comps) {
      const propres = activitesAttendu(a);
      const communes = propres.filter(x => actEval.includes(x));
      const acts = !actEval.length ? propres : communes.length ? communes : propres.length ? actEval : [];
      for (const act of acts) {
        mesurees.add(act);
        for (const el of eleves) ajouter(el.id, act, +Donnees.note(e.id, el.id, a.id));
      }
    }
    if (!comps.some(a => activitesAttendu(a).length)) {
      for (const act of actEval) {
        mesurees.add(act);
        for (const el of eleves) ajouter(el.id, act, +degreDepuisNote(e, Donnees.note(e.id, el.id)));
      }
    }
    for (const act of mesurees) sources[act].evals.push(e);
  }
  if (avecSeances) {
    for (const s of seancesPeriodeSvt(c, periode)) {
      for (const ind of s.indicateurs || []) {
        const acts = activitesIndicateur(ind);
        if (!acts.length) continue;
        let rempli = false;
        for (const el of eleves) {
          const v = +valeurCase(s.id, el.id, ind.id);
          if (v >= 1 && v <= 4) { rempli = true; for (const act of acts) ajouter(el.id, act, v); }
        }
        if (rempli) for (const act of acts) if (!sources[act].seances.includes(s)) sources[act].seances.push(s);
      }
    }
  }
  const moy = l => (l.length ? l.reduce((x, y) => x + y, 0) / l.length : null);
  const lignes = eleves.map(el => ({ el, moy: Object.fromEntries(ACTIVITES_LANGAGIERES.map(a => [a.id, moy(vals.get(el.id)[a.id])])),
    nb: Object.fromEntries(ACTIVITES_LANGAGIERES.map(a => [a.id, vals.get(el.id)[a.id].length])) }));
  const classe = Object.fromEntries(ACTIVITES_LANGAGIERES.map(a => [a.id, moy(lignes.map(l => l.moy[a.id]).filter(v => v !== null))]));
  return { lignes, classe, sources };
}
// Écart net entre l'activité la plus forte et la plus faible d'un élève (au moins 2 relevés chacune) : pour l'appréciation.
function activiteFaibleEleve(c, eleveId, periode) {
  if (!avecBilanActivites()) return null;
  const l = bilanActivites(c, periode, false).lignes.find(x => x.el.id === eleveId); // (évaluations seules)
  const ok = ACTIVITES_LANGAGIERES.filter(a => l && l.nb[a.id] >= 2 && l.moy[a.id] !== null).sort((a, b) => l.moy[a.id] - l.moy[b.id]);
  if (ok.length < 2) return null;
  const faible = ok[0], fort = ok.at(-1);
  return l.moy[fort.id] - l.moy[faible.id] >= 1 ? { activite: faible, degre: l.moy[faible.id], fort, degreFort: l.moy[fort.id] } : null;
}

const optionsBilanActivites = { seances: false }; // (relevés des séances : en option, ils lissent les écarts)
function htmlBilanActivites(c, periode) {
  const b = bilanActivites(c, periode, optionsBilanActivites.seances), A = ACTIVITES_LANGAGIERES;
  const pastille = v => pastilleDegreSvt(v === null ? null : Math.round(v * 10) / 10);
  const jamais = A.filter(a => !b.sources[a.id].evals.length);
  // Profil de l'élève : l'activité nettement plus faible (au moins un degré d'écart avec la plus forte).
  const ecart = l => { const v = A.map(a => l.moy[a.id]).filter(x => x !== null); return v.length >= 2 ? Math.max(...v) - Math.min(...v) : 0; };
  const faibleDe = l => { const v = A.filter(a => l.moy[a.id] !== null); if (v.length < 2 || ecart(l) < 1) return null; return v.reduce((m, a) => (l.moy[a.id] < l.moy[m.id] ? a : m)); };
  return `
    <div class="outils">${selectPeriodeSvt(periode)}
      <label class="case"><input type="checkbox" data-bs-option="seances" ${optionsBilanActivites.seances ? 'checked' : ''}> Compter les relevés des séances</label></div>
    ${jamais.length ? `<p class="alerte-sante">Jamais évalué sur ${nomPeriodeSvt(periode)} : <b>${jamais.map(a => esc(a.nom)).join(', ')}</b>.</p>` : ''}
    <div class="table-defile"><table class="table-labo activites-lv"><thead><tr><th>Élève</th>${A.map(a => `<th title="${esc(a.nom)}">${esc(a.court)}</th>`).join('')}<th>À travailler</th></tr></thead>
      <tbody>${b.lignes.map(l => { const f = faibleDe(l); return `<tr><th>${esc(nomEleveSvt(l.el))}</th>${A.map(a => `<td title="${l.nb[a.id] ? `${l.nb[a.id]} relevé${l.nb[a.id] > 1 ? 's' : ''}` : 'pas de relevé'}">${pastille(l.moy[a.id])}</td>`).join('')}
        <td>${f ? esc(f.nom) : ''}</td></tr>`; }).join('')}
      <tr class="groupe-svt"><th>Classe (moyenne)</th>${A.map(a => `<td>${pastille(b.classe[a.id])}</td>`).join('')}<td></td></tr>
      <tr><th>Évaluations</th>${A.map(a => `<td title="${esc(b.sources[a.id].evals.map(e => `${dateCourte(e.date)} ${e.titre}`).join('\n'))}">${b.sources[a.id].evals.length || '<b>0</b>'}</td>`).join('')}<td></td></tr>
      ${optionsBilanActivites.seances ? `<tr><th>Séances</th>${A.map(a => `<td>${b.sources[a.id].seances.length || ''}</td>`).join('')}<td></td></tr>` : ''}</tbody></table></div>
    <p class="aide">${A.map(a => `<b>${esc(a.court)}</b> ${esc(a.nom.toLocaleLowerCase('fr'))}`).join(' · ')}.</p>
    <p class="aide">Calcul de l’appli : degré moyen (1 à 4) des compétences évaluées, rattachées à leur activité d’après le programme ;
      une évaluation dont le titre ou le barème nomme une activité (« Compréhension de l’oral »…) compte pour elle seule, et sa note
      devient un degré si aucune compétence n’y est cochée. « À travailler » : l’activité nettement plus faible (un degré d’écart ou plus).</p>`;
}
function texteBilanActivites(c, periode) {
  const b = bilanActivites(c, periode, optionsBilanActivites.seances), A = ACTIVITES_LANGAGIERES, f = v => (v === null ? '' : fmt1(v));
  return [`Activités langagières — ${c.nom} — ${nomPeriodeSvt(periode)}`, ['Élève', ...A.map(a => a.nom)].join('\t'),
    ...b.lignes.map(l => [nomEleveSvt(l.el), ...A.map(a => f(l.moy[a.id]))].join('\t')),
    ['Classe', ...A.map(a => f(b.classe[a.id]))].join('\t'), ['Évaluations', ...A.map(a => b.sources[a.id].evals.length)].join('\t')].join('\n');
}
