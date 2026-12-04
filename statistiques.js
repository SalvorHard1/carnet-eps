/* ---------- 📊 Statistiques de la classe (onglet Notes, hors École) ----------
   Tout est calculé par l'appli, sur l'appareil, à partir des notes et des degrés du carnet :
   1. chiffres clés · 2. répartition des notes · 3. évolution · 4. carte des compétences ·
   5. nuage de progression · 6. projet de classe (3 axes, objectif) · 7. comparaison avec les classes du même niveau.
   Notes ramenées sur 20 (sur20, fichenotes.js) ; degrés = dernier degré de l'élève dans la période.
   Projet de classe gardé dans la classe : classe.projetClasse = { axes: [code, code, code], objectif: 75 }.
   Dessins en SVG (pas de style en ligne : couleurs par classes CSS « st-… »). */

const etatStats = { per: null, evalId: '' }; // choix de la fenêtre (période, évaluation de l'histogramme)

// (moyenneListe : appreciations.js)
const pctStats = (n, t) => (t ? Math.round((n / t) * 100) : null);
const nomCourtStats = el => `${el.prenom} ${(el.nom || '')[0] || ''}.`;
const evalsNotees = evals => evals.filter(e => !sansNoteEval(e) && e.max);

// Notes sur 20 d'une évaluation (élèves de la liste, notes chiffrées seulement).
const notesSur20 = (e, eleves) => eleves.map(el => sur20(e, Donnees.note(e.id, el.id))).filter(v => v !== null && v !== undefined);

// Degrés de la période : { codes: [code…], textes: {code: texte}, dernier: Map(eleveId → {code: degré}), tous: [degrés] }
function degresStats(evals, eleves) {
  const codes = [], textes = {}, dernier = new Map(eleves.map(el => [el.id, {}])), tous = [];
  for (const e of [...evals].sort((a, b) => (a.date || '').localeCompare(b.date || ''))) {
    for (const a of competencesEval(e)) {
      if (!codes.includes(a.code)) { codes.push(a.code); textes[a.code] = a.texte; }
      for (const el of eleves) {
        const n = nombre(Donnees.note(e.id, el.id, a.id));
        if (n >= 1 && n <= 4) { dernier.get(el.id)[a.code] = n; tous.push({ code: a.code, n, date: e.date }); }
      }
    }
  }
  return { codes, textes, dernier, tous };
}

/* Réglages (⚙ en haut à droite de la fenêtre), propres à chaque classe : classe.reglagesStats
   aiderMoy : « à accompagner » sous cette moyenne (défaut : 1er seuil note → degré) ;
   aiderDegre : … ou au moins la moitié de ses degrés à ce degré ou moins (0 = ne pas regarder les degrés) ;
   ecart : écart (points) pour dire « en progrès » / « en baisse » ; acquis : degré compté comme acquis (et au-dessus). */
const REGLAGES_STATS = { aiderMoy: null, aiderDegre: 1, ecart: 0.5, acquis: 3 };
function reglagesStats(c) {
  const r = { ...REGLAGES_STATS, ...(c?.reglagesStats || {}) };
  if (r.aiderMoy === null || r.aiderMoy === undefined) r.aiderMoy = seuilsClasse(c)[0];
  return r;
}
const rStats = () => etatStats.r || reglagesStats(null);
const libAcquis = () => { const a = rStats().acquis; return a >= 4 ? 'degré 4' : a === 3 ? 'degrés 3 ou 4' : `degrés ${a} à 4`; };
const libAcquisMaj = () => libAcquis()[0].toUpperCase() + libAcquis().slice(1);
const libAider = () => { const r = rStats(); return `moyenne sous ${fmt(r.aiderMoy)}${r.aiderDegre ? ` ou au moins la moitié des degrés à ${r.aiderDegre === 1 ? '1' : '1 ou 2'}` : ''}`; };

// Part des degrés « acquis » (3 ou 4 par défaut) pour une compétence (toutes les évaluations de la liste).
function partAcquis(tous, code) {
  const l = tous.filter(x => !code || x.code === code);
  return pctStats(l.filter(x => x.n >= rStats().acquis).length, l.length);
}

// Progression : moyenne de la 1re moitié des évaluations de l'année → moyenne de la 2e moitié.
function progressionStats(c, eleves) {
  const evals = evalsNotees(evalsDe(c.id));
  if (evals.length < 2) return null;
  const m = Math.ceil(evals.length / 2), debut = evals.slice(0, m), fin = evals.slice(m);
  return eleves.map(el => ({ el, x: moyenneEleve(el.id, debut), y: moyenneEleve(el.id, fin) })).filter(p => p.x !== null && p.y !== null);
}

/* ---------- Fenêtre ---------- */
function ouvrirStatistiques() {
  const c = classeActive();
  if (!c) return;
  etatStats.per = periodeAffichee();
  etatStats.evalId = '';
  const { d } = ouvrirModale(`Statistiques — ${c.nom}`, '<div class="stats" data-stats></div>',
    `<button type="button" class="primaire" data-st-pdf>${iconeEcole('telecharger')}PDF</button>
     <span class="aide">Calculé par l’appli, sur cet appareil.</span><span class="espace"></span><button type="button" data-fermer>Fermer</button>`, 'modale-stats');
  const zone = $('[data-stats]', d);
  etatStats.reglages = false;
  // ⚙ en haut à droite (dans le titre) : ouvre / ferme le panneau des réglages.
  $('h2', d).insertAdjacentHTML('beforeend', `<button type="button" class="btn-st-reglages" data-st-ouvrir-reglages aria-expanded="false"
    title="Régler les calculs : à accompagner, en progrès, degré acquis">${pictoEcole('reglages', '⚙')} Réglages</button>`);
  const dessiner = () => { zone.innerHTML = htmlStatistiques(c); };
  // Observation : enregistrée pendant la frappe (petit délai), et à la sortie du champ.
  let minuteurObs = null;
  const garderObs = () => { clearTimeout(minuteurObs); const t = $('[data-st-observation]', d); if (t) enregistrerObservationStats(c, etatStats.per, t.value); };
  d.addEventListener('input', e => { if (e.target.matches('[data-st-observation]')) { clearTimeout(minuteurObs); minuteurObs = setTimeout(garderObs, 600); } });
  d.addEventListener('focusout', e => { if (e.target.matches('[data-st-observation]')) garderObs(); });
  d.addEventListener('click', e => {
    if (e.target.closest('[data-st-pdf]')) { garderObs(); return lancer(() => choisirPdfStats(c)); }
    const b = e.target.closest('[data-st-ouvrir-reglages], [data-st-defaut]');
    if (!b) return;
    if (b.matches('[data-st-defaut]')) enregistrerReglagesStats(c, null);
    else { etatStats.reglages = !etatStats.reglages; b.setAttribute('aria-expanded', etatStats.reglages); b.classList.toggle('actif', etatStats.reglages); }
    dessiner();
  });
  d.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-st-reglage]')) enregistrerReglagesStats(c, { ...(c.reglagesStats || {}), [t.dataset.stReglage]: +t.value });
    else if (t.matches('[data-st-per]')) { garderObs(); etatStats.per = t.value; etatStats.evalId = ''; }
    else if (t.matches('[data-st-eval]')) etatStats.evalId = t.value;
    else if (t.matches('[data-st-axe], [data-st-objectif]')) enregistrerProjet(c, d, t);
    else return;
    dessiner();
  });
  dessiner();
}

function enregistrerReglagesStats(c, reglagesStats) {
  const cl = Donnees.get('classes', c.id);
  if (reglagesStats) Donnees.ecrire('classes', { ...cl, reglagesStats });
  else { const { reglagesStats: _, ...reste } = cl; Donnees.ecrire('classes', reste); } // (valeurs par défaut)
  if (reglagesStats) c.reglagesStats = reglagesStats; else delete c.reglagesStats;
}

// Panneau des réglages (listes : redessiner après un choix ne gêne pas la saisie).
function htmlReglagesStats(c) {
  const r = rStats(), defaut = seuilsClasse(c)[0];
  const liste = (cle, titre, choix) => `<label class="choix-tri">${titre}<select data-st-reglage="${cle}">${choix.map(([v, t]) =>
    `<option value="${v}" ${+v === +r[cle] ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const moyennes = [...new Set([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, r.aiderMoy])].sort((a, b) => a - b);
  return `<div class="stats-reglages">
      <div class="stats-reglages-ligne"><b>À accompagner</b>
        ${liste('aiderMoy', 'moyenne sous', moyennes.map(v => [v, fmt(v) + (v === defaut ? ' (seuil de la classe)' : '')]))}
        ${liste('aiderDegre', 'ou la moitié de ses degrés', [[1, 'au degré 1'], [2, 'au degré 1 ou 2'], [0, 'ne pas regarder les degrés']])}</div>
      <div class="stats-reglages-ligne"><b>Progression</b>
        ${liste('ecart', 'en progrès ou en baisse dès', [0.5, 1, 1.5, 2, 3].map(v => [v, `${fmt(v)} point${v > 1 ? 's' : ''} d’écart`]))}</div>
      <div class="stats-reglages-ligne"><b>Compétence acquise</b>
        ${liste('acquis', 'à partir du', [[2, 'degré 2'], [3, 'degré 3'], [4, 'degré 4 seulement']])}</div>
      <p class="aide">Réglages de cette classe, gardés dans le carnet. Ils servent à tous les blocs, et à la comparaison.
        <button type="button" class="lien" data-st-defaut>Remettre les valeurs par défaut</button></p>
    </div>`;
}

function htmlStatistiques(c) {
  etatStats.r = reglagesStats(c);
  const eleves = elevesDe(c.id), periodes = periodesAnnee();
  const evals = evalsNotees(evalsDeColonne(evalsDe(c.id), etatStats.per));
  const tousEvals = evalsDeColonne(evalsDe(c.id), etatStats.per);
  const deg = degresStats(tousEvals, eleves);
  const choixPer = `<label class="choix-tri">Période<select data-st-per>
      <option value="annee">Toute l’année</option>
      ${periodes.map(p => `<option value="${p.id}" ${p.id === etatStats.per ? 'selected' : ''}>${p.code} (${esc(p.texte)})</option>`).join('')}</select></label>`;
  if (!eleves.length) return `${choixPer}<p class="aide">Pas encore d’élèves dans cette classe.</p>`;
  return `${etatStats.reglages ? htmlReglagesStats(c) : ''}<div class="stats-haut">${choixPer}</div>
    ${blocStats('1', 'Chiffres clés', htmlChiffresCles(c, eleves, evals, deg))}
    <div class="stats-deux">
      ${blocStats('2', 'Répartition des notes', htmlRepartition(c, eleves, evals))}
      ${blocStats('3', 'Évolution au fil de l’année', htmlEvolution(c, eleves))}
    </div>
    ${blocStats('4', 'Carte des compétences', htmlCarteCompetences(eleves, deg), 'info-sensible')}
    <div class="stats-deux">
      ${blocStats('5', 'Nuage de progression', htmlNuage(c, eleves), 'info-sensible')}
      ${blocStats('6', 'Projet de classe', htmlProjet(c, eleves))}
    </div>
    ${blocStats('7', `Comparaison avec les autres classes${c.niveau ? ' de ' + esc(c.niveau) : ''}`, htmlComparaison(c))}
    ${blocStats('8', 'Observation', htmlObservationStats(c))}`;
}

/* ---------- 8. Observation de l'enseignant (texte libre, par classe et par période) ----------
   Gardée dans la classe : classe.observationsStats = { [période ou 'annee']: texte }. Enregistrée pendant la frappe
   (sans redessiner la fenêtre), et reprise dans le PDF si on la coche. */
const observationStats = (c, per = etatStats.per) => Donnees.get('classes', c.id)?.observationsStats?.[per] || '';
function htmlObservationStats(c) {
  const p = periodesAnnee().find(x => x.id === etatStats.per);
  return `<textarea class="stats-observation" data-st-observation rows="4" maxlength="2000"
      placeholder="Ton appréciation de la classe : ambiance, investissement, progrès, points à travailler…">${esc(observationStats(c))}</textarea>
    <p class="aide">Gardée dans le carnet pour cette classe et pour « ${esc(p ? p.code : 'Toute l’année')} ». Elle peut aller dans le PDF.</p>`;
}
function enregistrerObservationStats(c, per, texte) {
  const cl = Donnees.get('classes', c.id), obs = { ...(cl.observationsStats || {}) };
  if (texte.trim()) obs[per] = texte; else delete obs[per];
  if ((cl.observationsStats?.[per] || '') === (obs[per] || '')) return;
  Donnees.ecrire('classes', { ...cl, observationsStats: obs });
  c.observationsStats = obs;
}

const blocStats = (n, titre, corps, classe = '') => `<section class="stats-bloc ${classe}"><h3><span class="stats-num">${n}</span>${titre}</h3>${corps}</section>`;
const videStats = t => `<p class="aide stats-vide">${t}</p>`;

/* ---------- 1. Chiffres clés ---------- */
// Chiffres clés (écran et PDF) : { moy, ecart: { d, code } | null, acquis, prog, enProgres, enBaisse, aider }
function chiffresStats(c, eleves, evals, deg) {
  const moyennes = eleves.map(el => ({ el, m: moyenneEleve(el.id, evals) }));
  const moy = moyenneListe(moyennes.map(x => x.m).filter(m => m !== null));
  // Écart avec la période précédente (si une période est choisie).
  const periodes = periodesAnnee(), k = periodes.findIndex(p => p.id === etatStats.per);
  let ecart = null;
  if (k > 0 && moy !== null) {
    const av = evalsNotees(evalsDeColonne(evalsDe(c.id), periodes[k - 1].id));
    const m0 = moyenneListe(eleves.map(el => moyenneEleve(el.id, av)).filter(m => m !== null));
    if (m0 !== null) ecart = { d: moy - m0, code: periodes[k - 1].code };
  }
  const prog = progressionStats(c, eleves) || [];
  const r = rStats();
  // À accompagner : moyenne sous le seuil réglé, ou au moins la moitié de ses degrés au degré réglé ou moins.
  const aider = moyennes.filter(({ el, m }) => {
    const d = Object.values(deg.dernier.get(el.id) || {});
    return (m !== null && m < r.aiderMoy) || (r.aiderDegre > 0 && d.length >= 2 && d.filter(n => n <= r.aiderDegre).length * 2 >= d.length);
  }).map(x => x.el);
  return { moy, ecart, acquis: partAcquis(deg.tous), prog, aider,
    enProgres: prog.filter(p => p.y - p.x >= r.ecart).length, enBaisse: prog.filter(p => p.x - p.y >= r.ecart).length };
}

function htmlChiffresCles(c, eleves, evals, deg) {
  const { moy, ecart: e, acquis, prog, enProgres, enBaisse, aider } = chiffresStats(c, eleves, evals, deg);
  const ecart = e ? `<span class="stats-ecart ${e.d >= 0 ? 'hausse' : 'baisse'}">${e.d >= 0 ? '+' : '−'}${fmt1(Math.abs(e.d))} / ${e.code}</span>` : '';
  const tuile = (titre, valeur, sous = '', classe = '') => `<div class="stats-tuile ${classe}"><span class="stats-tuile-titre">${titre}</span><b>${valeur}</b>${sous}</div>`;
  return `<div class="stats-tuiles">
      ${tuile('Moyenne de la classe', moy === null ? '–' : fmt1(moy), ecart)}
      ${tuile(libAcquisMaj(), acquis === null ? '–' : acquis + ' %', `<span class="aide">${deg.tous.length} degré${deg.tous.length > 1 ? 's' : ''} donnés</span>`)}
      ${tuile('En progrès', prog.length ? enProgres : '–', prog.length ? `<span class="aide">${enBaisse} en baisse (sur l’année)</span>` : '<span class="aide">il faut 2 évaluations</span>')}
      ${tuile('À accompagner', aider.length, '', aider.length ? 'alerte' : '')}
    </div>
    ${aider.length ? `<p class="stats-noms info-sensible">À accompagner : ${aider.map(el => `<span>${esc(nomCourtStats(el))}</span>`).join('')}
      <span class="aide">(${esc(libAider())})</span></p>` : ''}`;
}

/* ---------- 2. Répartition des notes (histogramme, tranches de 2 points) ---------- */
function htmlRepartition(c, eleves, evals) {
  if (!evals.length) return videStats('Aucune évaluation notée sur cette période.');
  if (etatStats.evalId && !evals.some(e => e.id === etatStats.evalId)) etatStats.evalId = '';
  const choix = `<label class="choix-tri">Évaluation<select data-st-eval>
      <option value="">Toutes (${evals.length})</option>
      ${evals.map(e => `<option value="${e.id}" ${e.id === etatStats.evalId ? 'selected' : ''}>${esc(e.titre)}${e.date ? ' · ' + dateCourte(e.date) : ''}</option>`).join('')}</select></label>`;
  const notes = (etatStats.evalId ? evals.filter(e => e.id === etatStats.evalId) : evals).flatMap(e => notesSur20(e, eleves));
  if (!notes.length) return choix + videStats('Pas encore de notes.');
  const tranches = Array(10).fill(0);
  notes.forEach(v => { tranches[Math.min(9, Math.floor(v / 2))]++; });
  const W = 340, H = 180, g = 26, b = 22, h = 30, max = Math.max(...tranches), larg = (W - g - 6) / 10;
  const y = n => H - b - (n / max) * (H - b - h);
  const x = v => g + (v / 20) * (W - g - 6);
  const moy = moyenneListe(notes), seuils = seuilsClasse(c);
  return `${choix}
    <svg viewBox="0 0 ${W} ${H}" class="stats-svg" role="img" aria-label="Répartition de ${notes.length} notes par tranche de 2 points, moyenne ${fmt1(moy)}">
      ${seuils.map(s => `<line x1="${x(s)}" y1="${h}" x2="${x(s)}" y2="${H - b}" class="st-seuil"/>`).join('')}
      <line x1="${x(moy)}" y1="14" x2="${x(moy)}" y2="${H - b}" class="st-moy"/>
      ${tranches.map((n, i) => n ? `<rect x="${g + i * larg + 2}" y="${y(n)}" width="${larg - 4}" height="${H - b - y(n)}" rx="3" class="st-barre"><title>${i * 2} à ${i * 2 + 2} : ${n} note${n > 1 ? 's' : ''}</title></rect>
        <text x="${g + i * larg + larg / 2}" y="${y(n) - 3}" class="st-val" text-anchor="middle">${n}</text>` : '').join('')}
      <line x1="${g}" y1="${H - b}" x2="${W - 6}" y2="${H - b}" class="st-axe"/>
      <text x="${x(moy) > W / 2 ? x(moy) - 4 : x(moy) + 4}" y="11" class="st-lib" text-anchor="${x(moy) > W / 2 ? 'end' : 'start'}">moyenne des notes ${fmt1(moy)}</text>
      ${[0, 5, 10, 15, 20].map(v => `<text x="${x(v)}" y="${H - 6}" class="st-axe-txt" text-anchor="middle">${v}</text>`).join('')}
    </svg>
    <p class="aide">${notes.length} note${notes.length > 1 ? 's' : ''} sur 20 · traits fins : seuils note → degré (${seuils.map(fmt).join(' / ')}).</p>`;
}

/* ---------- 3. Évolution : moyenne de chaque évaluation de l'année, bande de la plus basse à la plus haute ---------- */
function htmlEvolution(c, eleves) {
  const pts = evalsNotees(evalsDe(c.id)).map(e => ({ e, n: notesSur20(e, eleves) })).filter(p => p.n.length)
    .map(p => ({ ...p, moy: moyenneListe(p.n), min: Math.min(...p.n), max: Math.max(...p.n) }));
  if (pts.length < 2) return videStats('Il faut au moins deux évaluations notées dans l’année.');
  const W = 340, H = 170, g = 26, d = 12, h = 10, b = 22;
  const x = i => g + 6 + (i / (pts.length - 1)) * (W - g - d - 12);
  const y = v => H - b - (v / 20) * (H - b - h);
  const ligne = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.moy).toFixed(1)}`).join(' ');
  const bande = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.max).toFixed(1)}`).join(' ')
    + ' ' + [...pts].reverse().map((p, k) => `L${x(pts.length - 1 - k).toFixed(1)} ${y(p.min).toFixed(1)}`).join(' ') + ' Z';
  const tendance = pts.at(-1).moy - pts[0].moy;
  const pas = Math.ceil(pts.length / 6); // (pas plus de 6 dates sous l'axe)
  return `<svg viewBox="0 0 ${W} ${H}" class="stats-svg" role="img" aria-label="Moyenne de la classe pour ${pts.length} évaluations, de ${fmt1(pts[0].moy)} à ${fmt1(pts.at(-1).moy)}">
      ${[5, 10, 15].map(v => `<line x1="${g}" y1="${y(v)}" x2="${W - d}" y2="${y(v)}" class="st-grille"/>`).join('')}
      ${[0, 10, 20].map(v => `<text x="${g - 4}" y="${y(v) + 4}" class="st-axe-txt" text-anchor="end">${v}</text>`).join('')}
      <path d="${bande}" class="st-bande"/>
      <path d="${ligne}" class="st-ligne"/>
      ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.moy)}" r="4" class="st-point"><title>${esc(p.e.titre)} : moyenne ${fmt1(p.moy)} (de ${fmt1(p.min)} à ${fmt1(p.max)})</title></circle>`).join('')}
      ${pts.map((p, i) => i % pas ? '' : `<text x="${x(i)}" y="${H - 6}" class="st-axe-txt" text-anchor="middle">${esc(dateCourte(p.e.date) || '')}</text>`).join('')}
    </svg>
    <p class="aide">Trait : moyenne de la classe à chaque évaluation · zone pâle : de la note la plus basse à la plus haute.
      Tendance : <b class="${tendance >= 0 ? 'st-hausse' : 'st-baisse'}">${tendance >= 0 ? '+' : '−'}${fmt1(Math.abs(tendance))}</b> entre la première et la dernière.</p>`;
}

/* ---------- 4. Carte des compétences ----------
   Compacte : une ligne par compétence = barre des degrés (dernier degré de chaque élève sur la période),
   part au degré 3 ou 4, élèves au degré 1 nommés. Le détail élève par élève est replié dessous
   (compétences en lignes, élèves en colonnes : petites cases). */
function htmlCarteCompetences(eleves, deg) {
  if (!deg.codes.length) return videStats('Aucune compétence évaluée sur cette période.');
  const lignes = deg.codes.map(code => {
    const compte = [0, 0, 0, 0, 0], faibles = [];
    const bas = Math.max(1, rStats().aiderDegre); // (élèves nommés : degré 1, ou 1 et 2 selon le réglage)
    for (const el of eleves) { const n = deg.dernier.get(el.id)?.[code]; if (n) { compte[n]++; if (n <= bas) faibles.push(el); } }
    const total = compte[1] + compte[2] + compte[3] + compte[4], p = pctStats(compte[3] + compte[4], total);
    let x = 0;
    const barre = [1, 2, 3, 4].map(n => {
      if (!compte[n]) return '';
      const w = (compte[n] / total) * 300, r = `<rect x="${x.toFixed(1)}" y="0" width="${Math.max(0, w - 2).toFixed(1)}" height="18" rx="3" class="st-n${n}"><title>${esc(nomNiveau(n) || 'Degré ' + n)} : ${compte[n]} élève${compte[n] > 1 ? 's' : ''}</title></rect>`
        + (w >= 16 ? `<text x="${(x + w / 2 - 1).toFixed(1)}" y="13" class="st-n-txt${n === 1 || n === 4 ? ' clair' : ''}" text-anchor="middle">${compte[n]}</text>` : '');
      x += w;
      return r;
    }).join('');
    return `<div class="stats-comp">
        <span class="stats-comp-code" title="${esc(deg.textes[code] || '')}">${esc(code)}</span>
        <span class="stats-comp-texte" title="${esc(deg.textes[code] || '')}">${esc(resumeTexte(deg.textes[code] || '', 60))}</span>
        <svg viewBox="0 0 300 18" class="stats-svg-barre" role="img" aria-label="${esc(code)} : ${[1, 2, 3, 4].map(n => `degré ${n} ${compte[n]}`).join(', ')}">${barre}</svg>
        <b class="${p !== null && p < 50 ? 'st-baisse' : ''}">${p === null ? '–' : p + ' %'}</b>
        ${faibles.length ? `<span class="stats-comp-faibles info-sensible"><span class="niveau n1">1</span>${bas > 1 ? '<span class="niveau n2">2</span>' : ''}${faibles.map(el => esc(nomCourtStats(el))).join(', ')}</span>` : ''}
      </div>`;
  }).join('');
  // Détail replié : une petite case par élève et par compétence.
  const detail = `<details class="stats-detail info-sensible"${ui.statsDetail ? ' open' : ''} data-st-detail>
      <summary>Voir élève par élève</summary>
      <div class="stats-carte"><table class="stats-mini"><thead><tr><th></th>${eleves.map(el => `<th title="${esc(el.prenom + ' ' + el.nom)}">${esc((el.prenom[0] || '') + (el.nom[0] || ''))}</th>`).join('')}</tr></thead>
        <tbody>${deg.codes.map(code => `<tr><th title="${esc(deg.textes[code] || '')}">${esc(code)}</th>${eleves.map(el => {
          const n = deg.dernier.get(el.id)?.[code];
          return n ? `<td><span class="niveau n${n}" title="${esc(`${el.prenom} ${el.nom} — ${code} : ${nomNiveau(n) || 'degré ' + n}`)}">${n}</span></td>` : '<td class="st-vide" title="Pas de degré">·</td>';
        }).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  return `<div class="stats-comps">${lignes}</div>
    <p class="aide">Dernier degré de chaque élève sur la période ; à droite, la part aux ${esc(libAcquis())} (en rouge sous 50 %), puis les élèves au degré ${rStats().aiderDegre > 1 ? '1 ou 2' : '1'}.</p>
    ${detail}`;
}
document.addEventListener('toggle', e => {
  if (e.target.matches?.('[data-st-detail]')) { ui.statsDetail = e.target.open; memoriserUi(); }
}, true);

/* ---------- 5. Nuage de progression : début d'année → maintenant ---------- */
function htmlNuage(c, eleves) {
  const pts = progressionStats(c, eleves);
  if (!pts || !pts.length) return videStats('Il faut au moins deux évaluations notées dans l’année.');
  const W = 300, H = 230, g = 30, b = 30, h = 10, d = 10;
  const min = Math.max(0, Math.floor(Math.min(...pts.flatMap(p => [p.x, p.y])) - 1)), max = Math.min(20, Math.ceil(Math.max(...pts.flatMap(p => [p.x, p.y])) + 1));
  const x = v => g + ((v - min) / (max - min || 1)) * (W - g - d);
  const y = v => H - b - ((v - min) / (max - min || 1)) * (H - b - h);
  const e = rStats().ecart, haut = pts.filter(p => p.y - p.x >= e).length, bas = pts.filter(p => p.x - p.y >= e).length;
  return `<svg viewBox="0 0 ${W} ${H}" class="stats-svg" role="img" aria-label="${haut} élèves en progrès, ${bas} en baisse">
      <line x1="${g}" y1="${H - b}" x2="${W - d}" y2="${H - b}" class="st-axe"/><line x1="${g}" y1="${h}" x2="${g}" y2="${H - b}" class="st-axe"/>
      <line x1="${x(min)}" y1="${y(min)}" x2="${x(max)}" y2="${y(max)}" class="st-diag"/>
      <text x="${g + 6}" y="${h + 12}" class="st-lib">en progrès ↑</text>
      <text x="${W - d - 4}" y="${H - b - 6}" class="st-lib" text-anchor="end">en baisse ↓</text>
      ${pts.map(p => `<circle cx="${x(p.x).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="5" class="${p.y - p.x >= e ? 'st-pt-haut' : p.x - p.y >= e ? 'st-pt-bas' : 'st-pt-stable'}"><title>${esc(p.el.prenom + ' ' + p.el.nom)} : ${fmt1(p.x)} → ${fmt1(p.y)}</title></circle>`).join('')}
      <text x="${(W + g) / 2}" y="${H - 6}" class="st-axe-txt" text-anchor="middle">début d’année (${min} à ${max})</text>
      <text x="10" y="${(H - b + h) / 2}" class="st-axe-txt" text-anchor="middle" transform="rotate(-90 10 ${(H - b + h) / 2})">maintenant</text>
    </svg>
    <p class="aide"><span class="st-cle haut"></span>${haut} en progrès · <span class="st-cle bas"></span>${bas} en baisse · <span class="st-cle stable"></span>${pts.length - haut - bas} stables (écart de moins de ${fmt(e)} point${e > 1 ? 's' : ''}).
      Moyenne de la 1re moitié des évaluations de l’année, puis de la 2e. Survole un point pour voir l’élève.</p>`;
}

/* ---------- 6. Projet de classe : 3 axes (compétences les plus fragiles), objectif, suivi par période ---------- */
function htmlProjet(c, eleves) {
  const toutes = evalsDe(c.id), deg = degresStats(toutes, eleves);
  if (!deg.codes.length) return videStats('Il faut des compétences évaluées pour proposer des axes.');
  const projet = c.projetClasse || {}, objectif = projet.objectif || 75;
  // Proposition de l'appli : les 3 compétences de l'année avec le moins de degrés 3 ou 4.
  const proposes = [...deg.codes].sort((a, b) => partAcquis(deg.tous, a) - partAcquis(deg.tous, b)).slice(0, 3);
  const axes = [0, 1, 2].map(i => (deg.codes.includes(projet.axes?.[i]) ? projet.axes[i] : proposes[i])).filter(Boolean);
  const periodes = periodesAnnee().filter(p => toutes.some(e => periodeDe(e.date) === p.id));
  const suivi = code => periodes.map(p => ({ p, v: partAcquis(degresStats(evalsDeColonne(toutes, p.id), eleves).tous, code) }));
  return `<div class="stats-projet">
      <label class="choix-tri">Objectif<select data-st-objectif>${[50, 60, 70, 75, 80, 90].map(v => `<option value="${v}" ${v === objectif ? 'selected' : ''}>${v} % aux ${esc(libAcquis())}</option>`).join('')}</select></label>
      ${axes.map((code, i) => {
        const v = partAcquis(deg.tous, code), atteint = v !== null && v >= objectif;
        return `<div class="stats-axe">
          <div class="stats-axe-tete"><select data-st-axe="${i}" data-ancien="${esc(code)}" aria-label="Axe ${i + 1}">${deg.codes.map(x => `<option ${x === code ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
            <span class="stats-axe-texte" title="${esc(deg.textes[code] || '')}">${esc(resumeTexte(deg.textes[code] || '', 70))}</span>
            <b class="${atteint ? 'st-hausse' : ''}">${v === null ? '–' : v + ' %'}${atteint ? ' ✔' : ''}</b></div>
          <div class="stats-jauges">${suivi(code).map(({ p, v: vp }) => `<div class="stats-jauge"><span>${p.code}</span>
            <svg viewBox="0 0 200 12" preserveAspectRatio="none" class="stats-svg-jauge" role="img" aria-label="${p.code} : ${vp === null ? 'pas de degré' : vp + ' %'}">
              <rect x="0" y="2" width="200" height="8" rx="4" class="st-piste"/>
              ${vp ? `<rect x="0" y="2" width="${vp * 2}" height="8" rx="4" class="${vp >= objectif ? 'st-jauge-ok' : 'st-jauge'}"/>` : ''}
              <line x1="${objectif * 2}" y1="0" x2="${objectif * 2}" y2="12" class="st-objectif" vector-effect="non-scaling-stroke"/></svg>
            <small>${vp === null ? '–' : vp + ' %'}</small></div>`).join('')}</div>
        </div>`;
      }).join('')}
      <p class="aide">Proposés par l’appli : les compétences de l’année avec le moins de ${esc(libAcquis())}. Tu peux en changer. Trait noir : l’objectif.</p>
    </div>`;
}

function enregistrerProjet(c, d, cible) {
  const axes = [...d.querySelectorAll('[data-st-axe]')].map(s => s.value);
  // Compétence déjà prise par un autre axe : les deux axes échangent (jamais deux fois la même).
  if (cible?.matches('[data-st-axe]')) {
    const i = +cible.dataset.stAxe, j = axes.findIndex((a, k) => k !== i && a === axes[i]);
    if (j >= 0) axes[j] = cible.dataset.ancien;
  }
  const objectif = +($('[data-st-objectif]', d)?.value || 75);
  const cl = Donnees.get('classes', c.id), projetClasse = { axes, objectif };
  Donnees.ecrire('classes', { ...cl, projetClasse });
  Object.assign(c, { projetClasse });
}

/* ---------- 7. Comparaison avec les classes du même niveau ---------- */
function htmlComparaison(c) {
  if (!c.niveau) return videStats('Indique le niveau de la classe (✎ à côté de son nom, liste des classes) pour la comparer aux autres classes du même niveau.');
  const classes = classesTriees().filter(x => x.niveau === c.niveau && elevesDe(x.id).length);
  if (classes.length < 2) return videStats(`Aucune autre classe de ${esc(c.niveau)} dans ce carnet pour l’instant.`);
  const lignes = classes.map(x => {
    const eleves = elevesDe(x.id), evals = evalsDeColonne(evalsDe(x.id), etatStats.per), notees = evalsNotees(evals);
    const moys = eleves.map(el => moyenneEleve(el.id, notees)).filter(m => m !== null);
    const deg = degresStats(evals, eleves);
    // Par activité : moyenne des notes sur 20 de chaque APSA / thème.
    const parAct = {};
    for (const e of notees) { const k = e.apsa || e.titre; (parAct[k] ||= []).push(...notesSur20(e, eleves)); }
    return { x, n: eleves.length, moy: moyenneListe(moys), acquis: partAcquis(deg.tous), deg, parAct, sous: moys.filter(m => m < rStats().aiderMoy).length, nbEvals: notees.length };
  });
  const barres = (titre, cle, max, texte) => `<div class="stats-comp-barres"><h4>${titre}</h4>${lignes.map(l => {
    const v = l[cle];
    return `<div class="stats-comp-ligne${l.x.id === c.id ? ' ici' : ''}"><span class="stats-comp-nom">${esc(l.x.nom)}</span>
      <svg viewBox="0 0 200 14" preserveAspectRatio="none" class="stats-svg-jauge" role="img" aria-label="${esc(l.x.nom)} : ${v === null ? 'pas de donnée' : texte(v)}"><rect x="0" y="2" width="200" height="10" rx="5" class="st-piste"/>
        ${v ? `<rect x="0" y="2" width="${Math.max(4, (v / max) * 200)}" height="10" rx="5" class="${l.x.id === c.id ? 'st-jauge-ici' : 'st-jauge-autre'}"/>` : ''}</svg>
      <b>${v === null ? '–' : texte(v)}</b></div>`;
  }).join('')}</div>`;
  // Compétences et activités communes à au moins deux classes.
  const communs = (liste) => [...new Set(liste.flat())].filter(k => liste.filter(l => l.includes(k)).length >= 2);
  const codes = communs(lignes.map(l => l.deg.codes)), acts = communs(lignes.map(l => Object.keys(l.parAct)));
  const tableau = (titre, cles, valeur, aide) => !cles.length ? '' : `<h4>${titre}</h4><div class="stats-carte"><table class="stats-comp-table">
      <thead><tr><th></th>${cles.map(k => `<th title="${esc(k)}">${esc(resumeTexte(k, 16))}</th>`).join('')}</tr></thead>
      <tbody>${lignes.map(l => `<tr class="${l.x.id === c.id ? 'ici' : ''}"><th>${esc(l.x.nom)}</th>${cles.map(k => { const v = valeur(l, k); return `<td>${v ?? '–'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="aide">${aide}</p>`;
  return `<div class="stats-deux">${barres('Moyenne', 'moy', 20, fmt1)}${barres(libAcquisMaj(), 'acquis', 100, v => v + ' %')}</div>
    <table class="stats-comp-resume"><thead><tr><th>Classe</th><th>Élèves</th><th>Évaluations</th><th>Moyenne</th><th>Sous ${fmt(rStats().aiderMoy)}</th><th>${esc(libAcquisMaj())}</th></tr></thead>
      <tbody>${lignes.map(l => `<tr class="${l.x.id === c.id ? 'ici' : ''}"><th>${esc(l.x.nom)}</th><td>${l.n}</td><td>${l.nbEvals}</td><td>${l.moy === null ? '–' : fmt1(l.moy)}</td><td>${l.sous}</td><td>${l.acquis === null ? '–' : l.acquis + ' %'}</td></tr>`).join('')}</tbody></table>
    ${tableau(`Par compétence (${esc(libAcquis())})`, codes, (l, k) => { const v = partAcquis(l.deg.tous, k); return v === null ? null : v + ' %'; }, 'Compétences évaluées dans au moins deux classes.')}
    ${tableau(`Par ${esc(mot('activite'))} (moyenne sur 20)`, acts, (l, k) => { const v = moyenneListe(l.parAct[k] || []); return v === null ? null : fmt1(v); }, `Seulement ce qui est noté dans au moins deux classes.`)}`;
}

