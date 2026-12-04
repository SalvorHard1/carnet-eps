/* ---------- 📄 Statistiques en PDF (statistiques.js › bouton « PDF ») ----------
   Sur le modèle du Bilan pour le PP (bilanpp.js) : on choisit ce qu'on veut, puis aperçu des pages A4,
   « Télécharger le PDF » ou « Imprimer » (même dessin DessinPdf, dessinpdf.js).
   Choix retenus sur l'appareil : ui.statsPdf = { blocs: ['1', …, '8'], noms, detail }.
   Les noms d'élèves ne vont dans le PDF que si on coche « Noms des élèves » (feuille à montrer en réunion : décocher). */

const BLOCS_STATS_PDF = [['1', 'Chiffres clés'], ['2', 'Répartition des notes'], ['3', 'Évolution au fil de l’année'], ['4', 'Carte des compétences'],
  ['5', 'Nuage de progression'], ['6', 'Projet de classe'], ['7', 'Comparaison avec les classes du même niveau'], ['8', 'Observation']];
const DEGRES_PDF = { 1: ['#d62828', '#ffffff'], 2: ['#f28c18', '#1c1a17'], 3: ['#6dbb3f', '#1c1a17'], 4: ['#1b7a3d', '#ffffff'] };
const C_STATS = { ...C_BPP, bleu: '#2a78d6', rouge: '#e34948', orange: '#eb6834', piste: '#e9eeec' };

async function choisirPdfStats(c) {
  const memo = ui.statsPdf || {}, coches = new Set(memo.blocs || BLOCS_STATS_PDF.map(([k]) => k));
  const obs = observationStats(c);
  const p = periodesAnnee().find(x => x.id === etatStats.per);
  const corps = `<p class="aide">Période : <b>${esc(p ? `${p.code} (${p.texte})` : 'Toute l’année')}</b> (celle choisie dans la fenêtre des statistiques).</p>
    <fieldset class="stats-pdf-choix"><legend>À mettre dans le PDF</legend>
      ${BLOCS_STATS_PDF.map(([k, t]) => `<label class="case"><input type="checkbox" name="bloc" value="${k}" ${coches.has(k) ? 'checked' : ''}${k === '8' && !obs ? ' disabled' : ''}>
        <span class="stats-num">${k}</span> ${esc(t)}${k === '8' && !obs ? ' <span class="aide">(aucune observation écrite pour cette période)</span>' : ''}</label>`).join('')}
    </fieldset>
    <fieldset class="stats-pdf-choix info-sensible"><legend>Élèves</legend>
      <label class="case"><input type="checkbox" name="noms" ${memo.noms !== false ? 'checked' : ''}> Noms des élèves (à accompagner, carte des compétences)</label>
      <label class="case"><input type="checkbox" name="detail" ${memo.detail ? 'checked' : ''}> Détail élève par élève des compétences (avec les noms)</label>
    </fieldset>
    <p class="aide">Pour une feuille montrée en réunion ou affichée, décoche « Noms des élèves ».</p>`;
  const { d, resultat } = ouvrirModale('Statistiques en PDF', corps,
    `<span class="espace"></span><button type="button" data-fermer>Annuler</button><button value="ok" class="primaire">${iconeEcole('regarder')}Aperçu et PDF</button>`, 'modale-stats-pdf');
  const r = await resultat;
  if (r.action !== 'ok') return;
  const blocs = r.fd.getAll('bloc'), noms = r.fd.has('noms'), detail = r.fd.has('detail');
  if (!blocs.length) return toast('Coche au moins un bloc.', 'erreur');
  ui.statsPdf = { blocs, noms, detail };
  memoriserUi();
  return apercuStatsPdf(c, { blocs, noms, detail });
}

async function apercuStatsPdf(c, choix) {
  const p = periodesAnnee().find(x => x.id === etatStats.per);
  const nom = `Statistiques ${c.nom} ${p ? p.code : 'année'}`;
  const dessin = dessinerStatsPdf(c, choix), pages = dessin.pages.map((_, i) => dessin.versSvg(i));
  const { d, resultat } = ouvrirModale(`Aperçu — ${nom}`,
    `<p class="aide">${pages.length} page${pages.length > 1 ? 's' : ''} A4 : c’est exactement ce que contiendra le PDF ou la feuille imprimée.</p>
     <div class="apercu-pdf">${pages.map(s => `<div class="feuille-pdf">${s}</div>`).join('')}</div>`,
    `<button type="button" class="primaire" data-pdf>${iconeEcole('telecharger')}Télécharger le PDF</button>
     <button type="button" data-imprimer>${iconeEcole('imprimer')}Imprimer</button><span class="espace"></span>
     <button type="button" data-fermer autofocus>Retour</button>`, 'modale-large modale-apercu-pdf');
  iconeTitreModale(d, 'regarder');
  d.addEventListener('click', e => {
    if (e.target.closest('[data-pdf]')) lancer(async () => { telechargerBlob(new Blob([await dessin.versPdf()], { type: 'application/pdf' }), `${nom}.pdf`); toast('PDF enregistré dans tes téléchargements', 'ok'); });
    if (e.target.closest('[data-imprimer]')) imprimerZoneEcole(`<div class="impression-pdf">${pages.join('')}</div>`, nom);
  });
  await resultat;
}

function dessinerStatsPdf(c, { blocs, noms, detail }) {
  const C = C_STATS, a = reglage('apparence'), r = etatStats.r = reglagesStats(c);
  const L = 595, H = 842, M = 36, W = L - 2 * M, BAS = H - 44;
  const per = etatStats.per, periode = periodesAnnee().find(x => x.id === per), quand = periode ? `${periode.code} (${periode.texte})` : 'Toute l’année';
  const d = DessinPdf({ l: L, h: H, titre: `Statistiques ${c.nom} — ${quand}` });
  const eleves = elevesDe(c.id), tousEvals = evalsDeColonne(evalsDe(c.id), per), evals = evalsNotees(tousEvals), deg = degresStats(tousEvals, eleves);
  const nomEl = el => `${el.prenom} ${el.nom}`;
  let y = M + 8;
  const place = h => { if (y + h > BAS) { d.nouvellePage(); y = M + 8; } };
  const filet = () => d.rect(M, y, W, 0.5, { fond: C.filet });
  const titre = (num, t) => {
    y += 6;
    place(60);
    d.cercle(M + 7, y - 3.5, 7, { fond: C.vertDoux });
    d.texte(M + 7, y, num, { taille: 8, gras: true, couleur: C.vert, ancre: 'milieu' });
    d.texte(M + 20, y, t, { taille: 10.5, gras: true, couleur: C.vert });
    y += 6; filet(); y += 16;
  };
  const texte = (t, o = {}) => {
    const taille = o.taille || 9, pas = taille * 1.38;
    for (const ln of d.couper(t, o.w || W, taille)) { place(pas); d.texte(o.x ?? M, y, ln, { taille, couleur: o.couleur || C.texte, gras: o.gras }); y += pas; }
  };
  const vide = t => { texte(t, { couleur: C.gris }); y += 8; };

  // En-tête
  d.texte(M, y, `${a.etablissement ? a.etablissement + ' · ' : ''}${profil().nom}${a.prof ? ' · ' + a.prof : ''}`, { taille: 8.5, couleur: C.gris });
  d.texte(L - M, y, `Le ${dateCourte(aujourdhui())}`, { taille: 8.5, couleur: C.gris, ancre: 'fin' });
  y += 24;
  d.texte(M, y, d.tenir(`Statistiques — ${c.nom}`, W, 18, true), { taille: 18, gras: true, couleur: C.texte });
  y += 15;
  d.texte(M, y, `${quand} · ${eleves.length} élèves · ${evals.length} évaluation${evals.length > 1 ? 's' : ''} notée${evals.length > 1 ? 's' : ''}`, { taille: 9, couleur: C.gris });
  y += 9; d.rect(M, y, W, 1.6, { fond: C.vert }); y += 24;

  const dessins = {
    // ① Chiffres clés : 4 tuiles (+ noms des élèves à accompagner)
    1: () => {
      const x = chiffresStats(c, eleves, evals, deg);
      const tuiles = [['Moyenne de la classe', x.moy === null ? '–' : fmt1(x.moy), x.ecart ? `${x.ecart.d >= 0 ? '+' : '−'}${fmt1(Math.abs(x.ecart.d))} depuis le ${x.ecart.code}` : ''],
        [libAcquisMaj(), x.acquis === null ? '–' : x.acquis + ' %', `${deg.tous.length} degrés donnés`],
        ['En progrès', x.prog.length ? String(x.enProgres) : '–', x.prog.length ? `${x.enBaisse} en baisse (sur l’année)` : ''],
        ['À accompagner', String(x.aider.length), `moyenne < ${fmt(r.aiderMoy)}${r.aiderDegre ? ' ou degrés faibles' : ''}`]];
      const tw = (W - 24) / 4, th = 56;
      place(th + 14);
      tuiles.forEach(([lib, val, sous], i) => {
        const tx = M + i * (tw + 8);
        d.rect(tx, y - 10, tw, th, { fond: C.tuile, rayon: 6 });
        d.texte(tx + 8, y + 2, d.tenir(lib, tw - 16, 7.5), { taille: 7.5, couleur: C.gris });
        d.texte(tx + 8, y + 22, val, { taille: 16, gras: true, couleur: i === 3 && x.aider.length ? C.alerte[1] : C.texte });
        if (sous) d.texte(tx + 8, y + 36, d.tenir(sous, tw - 16, 7), { taille: 7, couleur: C.gris });
      });
      y += th + 6;
      if (noms && x.aider.length) texte(`À accompagner : ${x.aider.map(nomEl).join(', ')}.`, { taille: 8.8 });
      y += 8;
    },
    // ② Répartition des notes (histogramme)
    2: () => {
      if (!evals.length) return vide('Aucune évaluation notée sur cette période.');
      const choisie = evals.find(e => e.id === etatStats.evalId);
      const notes = (choisie ? [choisie] : evals).flatMap(e => notesSur20(e, eleves));
      if (!notes.length) return vide('Pas encore de notes.');
      const tr = Array(10).fill(0); notes.forEach(v => { tr[Math.min(9, Math.floor(v / 2))]++; });
      const hG = 130, gx = M + 22, gw = W - 30, max = Math.max(...tr), bw = gw / 10, base = y + hG, moy = moyenneListe(notes);
      place(hG + 40);
      const X = v => gx + (v / 20) * gw, Y = n => base - (n / max) * (hG - 18);
      seuilsClasse(c).forEach(s => d.ligne(X(s), y + 6, X(s), base, { trait: '#9aa8a4', ep: 0.6, tirets: [1.5, 2.5] }));
      d.ligne(X(moy), y, X(moy), base, { trait: C.orange, ep: 1.4, tirets: [4, 2.5] });
      tr.forEach((n, i) => {
        if (!n) return;
        const cx = gx + i * bw + bw / 2, tw = d.largeurTexte(String(n), 7.5);
        d.rect(gx + i * bw + 3, Y(n), bw - 6, base - Y(n), { fond: C.vert, rayon: 2 });
        d.rect(cx - tw / 2 - 2, Y(n) - 11, tw + 4, 10, { fond: '#ffffff' }); // (fond blanc : le chiffre reste lisible sur le trait de la moyenne)
        d.texte(cx, Y(n) - 3, String(n), { taille: 7.5, couleur: C.gris, ancre: 'milieu' });
      });
      d.ligne(gx, base, gx + gw, base, { trait: '#9aa8a4', ep: 0.8 });
      [0, 5, 10, 15, 20].forEach(v => d.texte(X(v), base + 11, String(v), { taille: 7.5, couleur: C.gris, ancre: 'milieu' }));
      d.texte(X(moy) + (X(moy) > M + W / 2 ? -4 : 4), y - 2, `moyenne ${fmt1(moy)}`, { taille: 8, gras: true, couleur: C.texte, ancre: X(moy) > M + W / 2 ? 'fin' : 'debut' });
      y = base + 24;
      texte(`${choisie ? choisie.titre : 'Toutes les évaluations de la période'} · ${notes.length} notes sur 20 · pointillés fins : seuils des degrés (${seuilsClasse(c).map(fmt).join(' / ')}).`, { taille: 8, couleur: C.gris });
      y += 8;
    },
    // ③ Évolution (moyenne de chaque évaluation de l'année, bande min → max)
    3: () => {
      const pts = evalsNotees(evalsDe(c.id)).map(e => ({ e, n: notesSur20(e, eleves) })).filter(p => p.n.length)
        .map(p => ({ ...p, moy: moyenneListe(p.n), min: Math.min(...p.n), max: Math.max(...p.n) }));
      if (pts.length < 2) return vide('Il faut au moins deux évaluations notées dans l’année.');
      const hG = 130, gx = M + 24, gw = W - 34, base = y + hG;
      place(hG + 40);
      const X = i => gx + 6 + (i / (pts.length - 1)) * (gw - 12), Y = v => base - (v / 20) * (hG - 6);
      [5, 10, 15].forEach(v => d.ligne(gx, Y(v), gx + gw, Y(v), { trait: '#e3e8e6', ep: 0.6 }));
      [0, 10, 20].forEach(v => d.texte(gx - 5, Y(v) + 3, String(v), { taille: 7.5, couleur: C.gris, ancre: 'fin' }));
      d.trace([...pts.map((p, i) => [X(i), Y(p.max)]), ...[...pts].reverse().map((p, k) => [X(pts.length - 1 - k), Y(p.min)])], { fond: '#dcebe6', ferme: true });
      d.trace(pts.map((p, i) => [X(i), Y(p.moy)]), { trait: C.vert, ep: 2, bouts: 'ronds' });
      pts.forEach((p, i) => d.cercle(X(i), Y(p.moy), 3.2, { fond: C.vert, trait: '#ffffff', ep: 1.2 }));
      const pas = Math.ceil(pts.length / 7);
      pts.forEach((p, i) => { if (!(i % pas)) d.texte(X(i), base + 11, dateCourte(p.e.date) || '', { taille: 7.5, couleur: C.gris, ancre: 'milieu' }); });
      y = base + 24;
      const t = pts.at(-1).moy - pts[0].moy;
      texte(`Trait : moyenne de la classe à chaque évaluation ; zone pâle : de la note la plus basse à la plus haute. Tendance : ${t >= 0 ? '+' : '−'}${fmt1(Math.abs(t))} entre la première et la dernière.`, { taille: 8, couleur: C.gris });
      y += 8;
    },
    // ④ Carte des compétences : une ligne par compétence (+ détail élève par élève si coché)
    4: () => {
      if (!deg.codes.length) return vide('Aucune compétence évaluée sur cette période.');
      const bas = Math.max(1, r.aiderDegre), xB = M + 170, wB = W - 170 - 48;
      for (const code of deg.codes) {
        const compte = [0, 0, 0, 0, 0], faibles = [];
        for (const el of eleves) { const n = deg.dernier.get(el.id)?.[code]; if (n) { compte[n]++; if (n <= bas) faibles.push(el); } }
        const total = compte[1] + compte[2] + compte[3] + compte[4], p = pctStats(compte[3] + compte[4], total);
        const lignesNoms = noms && faibles.length ? d.couper(`Degré ${bas > 1 ? '1 ou 2' : '1'} : ${faibles.map(nomEl).join(', ')}`, W - 50, 7.8) : [];
        place(22 + lignesNoms.length * 10);
        d.texte(M, y, code, { taille: 9.5, gras: true, couleur: C.texte });
        d.texte(M + 46, y, d.tenir(deg.textes[code] || '', 118, 7.8), { taille: 7.8, couleur: C.gris });
        let x0 = xB;
        [1, 2, 3, 4].forEach(n => {
          if (!compte[n]) return;
          const w = (compte[n] / total) * wB;
          d.rect(x0, y - 9, Math.max(1, w - 1.5), 12, { fond: DEGRES_PDF[n][0], rayon: 2 });
          if (w >= 14) d.texte(x0 + w / 2 - 0.7, y, String(compte[n]), { taille: 7.5, gras: true, couleur: DEGRES_PDF[n][1], ancre: 'milieu' });
          x0 += w;
        });
        d.texte(M + W, y, p === null ? '–' : p + ' %', { taille: 9.5, gras: true, couleur: p !== null && p < 50 ? C.alerte[1] : C.texte, ancre: 'fin' });
        y += 12;
        lignesNoms.forEach(t => { d.texte(M + 46, y, t, { taille: 7.8, couleur: C.texte }); y += 10; });
        y += 5;
      }
      texte(`Dernier degré de chaque élève sur la période. À droite : part aux ${libAcquis()} (en rouge sous 50 %).`, { taille: 8, couleur: C.gris });
      // Légende des degrés
      place(16);
      let lx = M;
      [1, 2, 3, 4].forEach(n => { d.rect(lx, y - 7, 9, 9, { fond: DEGRES_PDF[n][0], rayon: 1.5 }); const t = nomNiveau(n) || `Degré ${n}`; d.texte(lx + 12, y, t, { taille: 7.5, couleur: C.gris }); lx += 18 + d.largeurTexte(t, 7.5); });
      y += 14;
      // Détail élève par élève (une case par élève et par compétence), si coché
      if (noms && detail) {
        const col = 70, cw = Math.min(26, (W - col) / Math.max(1, deg.codes.length));
        const enTete = () => { deg.codes.forEach((code, j) => d.texte(M + col + j * cw + cw / 2, y, d.tenir(code, cw - 2, 7, true), { taille: 7, gras: true, couleur: C.gris, ancre: 'milieu' })); y += 8; };
        place(30); y += 4; enTete();
        for (const el of eleves) {
          place(13, () => {}); if (y === M + 8) enTete();
          d.texte(M, y + 7, d.tenir(nomCourtStats(el), col - 4, 7.8), { taille: 7.8, couleur: C.texte });
          deg.codes.forEach((code, j) => {
            const n = deg.dernier.get(el.id)?.[code], cx = M + col + j * cw + 2;
            if (n) { d.rect(cx, y, cw - 4, 10, { fond: DEGRES_PDF[n][0], rayon: 2 }); d.texte(cx + (cw - 4) / 2, y + 7.6, String(n), { taille: 7, gras: true, couleur: DEGRES_PDF[n][1], ancre: 'milieu' }); }
            else d.texte(cx + (cw - 4) / 2, y + 7.6, '·', { taille: 7, couleur: C.gris, ancre: 'milieu' });
          });
          y += 12;
        }
      }
      y += 8;
    },
    // ⑤ Nuage de progression
    5: () => {
      const pts = progressionStats(c, eleves);
      if (!pts || !pts.length) return vide('Il faut au moins deux évaluations notées dans l’année.');
      const e = r.ecart, haut = pts.filter(p => p.y - p.x >= e).length, baisse = pts.filter(p => p.x - p.y >= e).length;
      const tG = 190, gx = M + 28, base = y + tG;
      place(tG + 30);
      const vals = pts.flatMap(p => [p.x, p.y]), min = Math.max(0, Math.floor(Math.min(...vals) - 1)), max = Math.min(20, Math.ceil(Math.max(...vals) + 1));
      const X = v => gx + ((v - min) / (max - min || 1)) * (tG - 10), Y = v => base - ((v - min) / (max - min || 1)) * (tG - 10);
      d.ligne(gx, base, gx + tG, base, { trait: '#9aa8a4', ep: 0.8 }); d.ligne(gx, y, gx, base, { trait: '#9aa8a4', ep: 0.8 });
      d.ligne(X(min), Y(min), X(max), Y(max), { trait: '#9aa8a4', ep: 0.7, tirets: [3, 3] });
      pts.forEach(p => d.cercle(X(p.x), Y(p.y), 3.6, { fond: p.y - p.x >= e ? C.bleu : p.x - p.y >= e ? C.rouge : '#7d8a86', trait: '#ffffff', ep: 1 }));
      d.texte(gx + 4, y + 10, 'en progrès', { taille: 7.5, gras: true, couleur: C.texte });
      d.texte(gx + tG, base - 5, 'en baisse', { taille: 7.5, gras: true, couleur: C.texte, ancre: 'fin' });
      d.texte(gx + tG / 2, base + 12, `début d’année (de ${min} à ${max})`, { taille: 7.5, couleur: C.gris, ancre: 'milieu' });
      // Légende à droite du graphique
      const lx = gx + tG + 30, lw = M + W - lx;
      let ly = y + 14;
      [[C.bleu, `${haut} en progrès`], [C.rouge, `${baisse} en baisse`], ['#7d8a86', `${pts.length - haut - baisse} stables (écart de moins de ${fmt(e)} point${e > 1 ? 's' : ''})`]]
        .forEach(([col, t]) => { d.cercle(lx + 4, ly - 3, 4, { fond: col }); d.texte(lx + 14, ly, t, { taille: 9, couleur: C.texte }); ly += 16; });
      ly += 6;
      for (const t of d.couper('Chaque point est un élève : à gauche-droite sa moyenne de la 1re moitié des évaluations de l’année, en haut-bas celle de la 2e. Au-dessus de la diagonale, il a progressé.', lw, 8)) { d.texte(lx, ly, t, { taille: 8, couleur: C.gris }); ly += 11; }
      y = base + 26;
    },
    // ⑥ Projet de classe
    6: () => {
      const toutes = evalsDe(c.id), dg = degresStats(toutes, eleves);
      if (!dg.codes.length) return vide('Il faut des compétences évaluées pour proposer des axes.');
      const projet = c.projetClasse || {}, objectif = projet.objectif || 75;
      const proposes = [...dg.codes].sort((u, v) => partAcquis(dg.tous, u) - partAcquis(dg.tous, v)).slice(0, 3);
      const axes = [0, 1, 2].map(i => (dg.codes.includes(projet.axes?.[i]) ? projet.axes[i] : proposes[i])).filter(Boolean);
      const periodes = periodesAnnee().filter(p => toutes.some(e => periodeDe(e.date) === p.id));
      texte(`Objectif : ${objectif} % aux ${libAcquis()} pour chaque axe.`, { taille: 9, gras: true });
      y += 4;
      for (const code of axes) {
        const v = partAcquis(dg.tous, code), hBloc = 22 + periodes.length * 13;
        place(hBloc + 8);
        d.rect(M, y - 12, W, hBloc, { fond: C.tuile, rayon: 6 });
        d.texte(M + 10, y + 1, code, { taille: 10, gras: true, couleur: C.texte });
        d.texte(M + 56, y + 1, d.tenir(dg.textes[code] || '', W - 130, 8), { taille: 8, couleur: C.gris });
        d.texte(M + W - 10, y + 1, v === null ? '–' : `${v} %${v >= objectif ? ' (atteint)' : ''}`, { taille: 10, gras: true, couleur: v !== null && v >= objectif ? '#1e6a2c' : C.texte, ancre: 'fin' });
        let yy = y + 15;
        const jx = M + 46, jw = W - 46 - 60;
        for (const p of periodes) {
          const vp = partAcquis(degresStats(evalsDeColonne(toutes, p.id), eleves).tous, code);
          d.texte(M + 10, yy, p.code, { taille: 8, couleur: C.gris });
          d.rect(jx, yy - 7, jw, 7, { fond: '#ffffff', rayon: 3.5 });
          if (vp) d.rect(jx, yy - 7, Math.max(4, jw * vp / 100), 7, { fond: vp >= objectif ? '#1b7a3d' : C.vert, rayon: 3.5 });
          d.ligne(jx + jw * objectif / 100, yy - 10, jx + jw * objectif / 100, yy + 2, { trait: C.texte, ep: 1.4 });
          d.texte(M + W - 10, yy, vp === null ? '–' : vp + ' %', { taille: 8, couleur: C.gris, ancre: 'fin' });
          yy += 13;
        }
        y += hBloc + 6;
      }
      texte('Axes : compétences de l’année avec le moins de degrés acquis (ou choisis par l’enseignant). Trait noir : l’objectif.', { taille: 8, couleur: C.gris });
      y += 8;
    },
    // ⑦ Comparaison avec les classes du même niveau
    7: () => {
      if (!c.niveau) return vide('Niveau de la classe non indiqué : pas de comparaison.');
      const classes = classesTriees().filter(x => x.niveau === c.niveau && elevesDe(x.id).length);
      if (classes.length < 2) return vide(`Aucune autre classe de ${c.niveau} dans ce carnet.`);
      const lignes = classes.map(x => {
        const el = elevesDe(x.id), ev = evalsDeColonne(evalsDe(x.id), per), no = evalsNotees(ev), moys = el.map(e => moyenneEleve(e.id, no)).filter(m => m !== null);
        return { x, n: el.length, nbEvals: no.length, moy: moyenneListe(moys), acquis: partAcquis(degresStats(ev, el).tous), sous: moys.filter(m => m < r.aiderMoy).length };
      });
      const barres = (bx, bw, titreB, cle, max, fmtV) => {
        let by = y;
        d.texte(bx, by, titreB, { taille: 8.5, gras: true, couleur: C.gris }); by += 14;
        for (const l of lignes) {
          const ici = l.x.id === c.id, v = l[cle];
          d.texte(bx, by, d.tenir(l.x.nom, 70, 8.5, ici), { taille: 8.5, gras: ici, couleur: ici ? C.vert : C.texte });
          d.rect(bx + 74, by - 7, bw - 74 - 36, 8, { fond: C.piste, rayon: 4 });
          if (v) d.rect(bx + 74, by - 7, Math.max(4, (bw - 74 - 36) * v / max), 8, { fond: ici ? C.vert : '#a9b5b1', rayon: 4 });
          d.texte(bx + bw, by, v === null ? '–' : fmtV(v), { taille: 8.5, gras: true, couleur: C.texte, ancre: 'fin' });
          by += 14;
        }
        return by;
      };
      place(22 + lignes.length * 14);
      const fin = Math.max(barres(M, W / 2 - 12, 'Moyenne', 'moy', 20, fmt1), barres(M + W / 2 + 12, W / 2 - 12, libAcquisMaj(), 'acquis', 100, v => v + ' %'));
      y = fin + 10;
      // Tableau résumé
      const cols = [['Classe', M], ['Élèves', M + 170], ['Évaluations', M + 230], ['Moyenne', M + 310], [`Sous ${fmt(r.aiderMoy)}`, M + 380], [libAcquisMaj(), M + 450]];
      place(16 + lignes.length * 14);
      cols.forEach(([t, x]) => d.texte(x, y, t, { taille: 7.5, gras: true, couleur: C.gris }));
      y += 5; filet(); y += 12;
      for (const l of lignes) {
        const ici = l.x.id === c.id, v = [d.tenir(l.x.nom, 160, 8.5, true), l.n, l.nbEvals, l.moy === null ? '–' : fmt1(l.moy), l.sous, l.acquis === null ? '–' : l.acquis + ' %'];
        if (ici) d.rect(M - 4, y - 9, W + 8, 13, { fond: C.vertDoux, rayon: 3 });
        cols.forEach(([, x], i) => d.texte(x, y, String(v[i]), { taille: 8.5, gras: ici || i === 0, couleur: C.texte }));
        y += 14;
      }
      y += 8;
    },
    // ⑧ Observation de l'enseignant
    8: () => {
      const obs = observationStats(c);
      if (!obs) return vide('Aucune observation écrite pour cette période.');
      const lignes = obs.split(/\n/).flatMap(par => d.couper(par, W - 20, 9.5).concat(['']));
      lignes.pop();
      const h = lignes.length * 13 + 12;
      place(Math.min(h, 200) + 6);
      d.rect(M, y - 12, W, h, { trait: C.cadre, ep: 0.7, tirets: [2.5, 2], rayon: 5 });
      lignes.forEach((t, i) => { if (t) d.texte(M + 10, y + 2 + i * 13, t, { taille: 9.5, couleur: C.texte }); });
      y += h + 6;
    },
  };
  for (const [k, t] of BLOCS_STATS_PDF) {
    if (!blocs.includes(k)) continue;
    titre(k, k === '7' && c.niveau ? `Comparaison avec les autres classes de ${c.niveau}` : t);
    dessins[k]();
  }

  // Pied de chaque page
  const n = d.pages.length;
  for (let i = 0; i < n; i++) {
    d.allerPage(i);
    d.texte(M, H - 24, `${c.nom} · ${quand} · Statistiques calculées par le carnet${noms ? ' — contient des noms d’élèves' : ''}`, { taille: 7, couleur: C.gris });
    if (n > 1) d.texte(L - M, H - 24, `${i + 1} / ${n}`, { taille: 7, couleur: C.gris, ancre: 'fin' });
  }
  return d;
}
