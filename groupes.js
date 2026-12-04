/* ---------- Groupes de la classe (onglet Leçons) ----------
   L'enseignant crée des groupements (« Niveaux », « Ateliers »…) faits de groupes qu'il nomme, avec le nombre d'élèves
   prévu, puis y range les élèves en glissant leur photo (ou : toucher l'élève, puis le groupe).
   Bouton « Groupes » sous « Chercher… » : choisir un groupement range la grille des leçons groupe par groupe,
   avec une ligne d'espace portant le nom du groupe entre deux groupes.
   Le même bouton existe dans l'onglet Notes : les groupements sont communs, chaque onglet retient celui qu'il affiche.
   Les groupes peuvent aussi être faits par l'appli d'après une moyenne, une note, une compétence ou une donnée de leçon
   (un groupe par degré / réponse, ou N groupes de niveau).
   Gardé dans la classe : classe.groupements = [{ id, nom, groupes: [{ id, nom, taille, membres: [eleveId] }] }].
   Groupement affiché : propre à l'appareil, ui.groupementLecons[classeId] (Leçons) et ui.groupementNotes[classeId] (Notes). */

const groupementsDe = c => Donnees.get('classes', c.id)?.groupements || [];
const cleGroupementUi = () => (ui.vue === 'notes' ? 'groupementNotes' : 'groupementLecons');
function groupementActif(c) {
  const id = ui[cleGroupementUi()]?.[c.id];
  return id ? groupementsDe(c).find(g => g.id === id) || null : null;
}

// Bouton sous « Chercher… » (montre le groupement affiché, s'il y en a un).
function boutonGroupes(c) {
  const g = groupementActif(c);
  return `<button type="button" class="btn-groupes${g ? ' actif' : ''}" data-groupes
    title="Créer des groupes d’élèves et ranger la grille par groupe">⚙ <span>${g ? esc(g.nom) : 'Groupes'}</span></button>`;
}

// Élèves rangés par groupe : [{ nom, taille, eleves, sans }] (null si aucun groupement n'est affiché).
// Un élève dans deux groupes n'apparaît que dans le premier ; les élèves non rangés finissent dans « Sans groupe ».
function sectionsGroupes(c, eleves) {
  const g = groupementActif(c);
  if (!g) return null;
  const restants = new Set(eleves.map(e => e.id));
  const sections = g.groupes.map(gr => {
    const membres = eleves.filter(e => restants.has(e.id) && gr.membres.includes(e.id));
    membres.forEach(e => restants.delete(e.id));
    return { nom: gr.nom || 'Groupe sans nom', taille: gr.taille, eleves: membres };
  });
  sections.push({ nom: 'Sans groupe', eleves: eleves.filter(e => restants.has(e.id)), sans: true });
  return sections.filter(s => s.eleves.length);
}

// Ligne d'espace entre deux groupes de la grille.
function ligneGroupe(s, nbColonnes) {
  const n = s.eleves.length;
  return `<tr class="ligne-groupe${s.sans ? ' sans-groupe' : ''}"><th class="col-nom">${esc(s.nom)} <small>${n} élève${n > 1 ? 's' : ''}</small></th>`
    + (nbColonnes ? `<td colspan="${nbColonnes}"></td>` : '') + '</tr>';
}

const memoriserGroupement = (c, id) => {
  const k = cleGroupementUi();
  ui[k] = { ...ui[k], [c.id]: id || '' };
  memoriserUi();
};

function enregistrerGroupements(c, liste) {
  const cl = Donnees.get('classes', c.id);
  Donnees.ecrire('classes', { ...cl, groupements: liste });
  Object.assign(c, { groupements: liste });
}

// Fenêtre du bouton : choisir le groupement affiché, en créer ou en modifier un.
function choisirGroupement() {
  const c = classeActive();
  if (!c) return;
  const liste = groupementsDe(c), actif = groupementActif(c)?.id || '';
  const nbRanges = g => new Set(g.groupes.flatMap(gr => gr.membres)).size;
  const corps = `<p class="aide">Choisis un groupement : la grille ${ui.vue === 'notes' ? 'des notes' : 'des ' + esc(motMin('lecons'))} se range groupe par groupe.</p>
    <div class="grp-choix">
      <button type="button" class="grp-choix-item${actif ? '' : ' actif'}" data-grp-choisir="">
        <b>Sans groupes</b><small>Tous les élèves, par ordre alphabétique</small></button>
      ${liste.map(g => `<div class="grp-choix-ligne">
        <button type="button" class="grp-choix-item${g.id === actif ? ' actif' : ''}" data-grp-choisir="${g.id}">
          <b>${esc(g.nom)}</b><small>${g.groupes.length} groupe${g.groupes.length > 1 ? 's' : ''} · ${nbRanges(g)} élève${nbRanges(g) > 1 ? 's' : ''} rangé${nbRanges(g) > 1 ? 's' : ''}</small></button>
        <button type="button" class="grp-modifier" data-grp-modifier="${g.id}" title="Modifier « ${esc(g.nom)} »">✎ Modifier</button>
      </div>`).join('')}
    </div>`;
  const { d } = ouvrirModale('Groupes', corps,
    '<button type="button" data-grp-nouveau>+ Nouveau groupement</button><span class="espace"></span><button type="button" data-fermer>Fermer</button>', 'modale-groupes');
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-grp-choisir], [data-grp-modifier], [data-grp-nouveau]');
    if (!b) return;
    d.fermer();
    if (b.dataset.grpChoisir !== undefined) { memoriserGroupement(c, b.dataset.grpChoisir); return rendreVue(); }
    lancer(() => editerGroupement(c, b.dataset.grpModifier || null));
  });
}

// Fenêtre de création / modification d'un groupement : noms, nombre d'élèves, photos à glisser.
async function editerGroupement(c, id) {
  const eleves = elevesDe(c.id), liste = groupementsDe(c);
  const existant = id ? liste.find(g => g.id === id) : null;
  const parDefaut = Math.max(1, Math.ceil(eleves.length / 2));
  const etat = existant ? structuredClone(existant) : {
    id: Donnees.nouvelId(), nom: `Groupement ${liste.length + 1}`,
    groupes: [1, 2].map(n => ({ id: Donnees.nouvelId(), nom: `Groupe ${n}`, taille: parDefaut, membres: [] })),
  };
  const ids = new Set(eleves.map(e => e.id));
  etat.groupes.forEach(gr => { gr.membres = gr.membres.filter(x => ids.has(x)); }); // (élèves partis de la classe)
  let choisi = null; // élève touché, en attente d'un groupe

  const carte = el => `<button type="button" class="grp-carte${choisi === el.id ? ' choisi' : ''}" data-grp-eleve="${el.id}" title="${esc(el.nom + ' ' + el.prenom)}">
      ${Trombi.mini(el, 'grp-photo') || `<span class="grp-photo grp-initiales${el.sexe === 'F' ? ' fille' : el.sexe === 'G' ? ' garcon' : ''}">${esc((el.prenom[0] || '') + (el.nom[0] || ''))}</span>`}
      <span class="grp-nom">${esc(el.prenom)}<small>${esc(el.nom)}</small></span></button>`;
  const cartes = membres => membres.map(x => eleves.find(e => e.id === x)).filter(Boolean)
    .sort((a, b) => collator.compare(a.nom + ' ' + a.prenom, b.nom + ' ' + b.prenom)).map(carte).join('');
  const zones = () => {
    const ranges = new Set(etat.groupes.flatMap(gr => gr.membres));
    const sans = eleves.filter(e => !ranges.has(e.id)).map(e => e.id);
    return `<section class="grp-zone grp-sans" data-grp-zone="">
        <div class="grp-tete"><b>Élèves sans groupe</b><span class="grp-compte">${sans.length}</span>
          ${sans.length ? '<span class="espace"></span><button type="button" class="lien" data-grp-hasard>Compléter les groupes au hasard</button>' : ''}</div>
        <div class="grp-cartes">${cartes(sans) || '<p class="aide">Tous les élèves sont dans un groupe.</p>'}</div>
      </section>
      <div class="grp-groupes">${etat.groupes.map(gr => {
        const n = gr.membres.length, trop = gr.taille && n > gr.taille;
        return `<section class="grp-zone" data-grp-zone="${gr.id}">
          <div class="grp-tete">
            <input class="grp-champ-nom" data-grp-champ="nom" data-grp="${gr.id}" value="${esc(gr.nom)}" placeholder="Nom du groupe" aria-label="Nom du groupe" autocomplete="off">
            <label class="grp-taille">Élèves <input type="number" min="1" max="99" inputmode="numeric" data-grp-champ="taille" data-grp="${gr.id}" value="${gr.taille || ''}" aria-label="Nombre d’élèves prévu"></label>
            <span class="grp-compte${trop ? ' trop' : n === gr.taille ? ' plein' : ''}" title="Élèves rangés / prévus">${n}${gr.taille ? ' / ' + gr.taille : ''}</span>
            <button type="button" class="grp-retirer" data-grp-retirer="${gr.id}" title="Supprimer ce groupe (ses élèves redeviennent sans groupe)" aria-label="Supprimer ce groupe">✕</button>
          </div>
          <div class="grp-cartes">${cartes(gr.membres) || '<p class="aide grp-vide">Glisse des élèves ici</p>'}</div>
        </section>`;
      }).join('')}
      <button type="button" class="grp-ajouter" data-grp-ajouter>+ Ajouter un groupe</button></div>`;
  };

  const corps = `<label class="grp-nom-groupement">Nom du groupement
      <input name="nom" data-grp-groupement value="${esc(etat.nom)}" placeholder="Ex. : Niveaux, Ateliers, Équipes" autocomplete="off"></label>
    <p class="aide">Glisse les photos dans les groupes, ou touche un élève puis le groupe.</p>
    ${htmlRangementAuto(c)}
    <div class="grp-zones" data-grp-zones>${zones()}</div>`;
  const { d, resultat } = ouvrirModale(existant ? 'Modifier le groupement' : 'Nouveau groupement', corps,
    `${existant ? '<button value="supprimer" class="danger">Supprimer</button>' : ''}<span class="espace"></span>
     <button type="button" data-fermer>Annuler</button><button value="ok" class="primaire">Enregistrer</button>`, 'modale-groupes modale-groupement');
  const boite = $('[data-grp-zones]', d);
  const redessiner = () => { boite.innerHTML = zones(); };
  const deplacer = (eleveId, zoneId) => {
    etat.groupes.forEach(gr => { gr.membres = gr.membres.filter(x => x !== eleveId); });
    const gr = etat.groupes.find(x => x.id === zoneId);
    if (gr) gr.membres.push(eleveId);
    choisi = null;
    redessiner();
  };

  // Champs : on retient sans redessiner (le curseur reste dans le champ).
  d.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-grp-groupement]')) etat.nom = t.value;
    if (t.matches('[data-grp-nb]')) { const r = $('[name="grpMode"][value="niveau"]', d); if (r) r.checked = true; }
    const gr = t.dataset.grp && etat.groupes.find(x => x.id === t.dataset.grp);
    if (!gr) return;
    if (t.dataset.grpChamp === 'nom') gr.nom = t.value;
    else {
      gr.taille = Math.max(0, Math.min(99, parseInt(t.value, 10) || 0));
      const compte = t.closest('.grp-zone').querySelector('.grp-compte'), n = gr.membres.length;
      compte.textContent = n + (gr.taille ? ' / ' + gr.taille : '');
      compte.classList.toggle('trop', !!gr.taille && n > gr.taille);
      compte.classList.toggle('plein', n === gr.taille);
    }
  });

  d.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-grp-ajouter]')) {
      etat.groupes.push({ id: Donnees.nouvelId(), nom: `Groupe ${etat.groupes.length + 1}`, taille: etat.groupes.at(-1)?.taille || parDefaut, membres: [] });
      redessiner();
      return boite.querySelector('.grp-zone:last-of-type .grp-champ-nom')?.select();
    }
    const retirer = t.closest('[data-grp-retirer]');
    if (retirer) { etat.groupes = etat.groupes.filter(x => x.id !== retirer.dataset.grpRetirer); return redessiner(); }
    if (t.closest('[data-grp-hasard]')) return completerAuHasard();
    if (t.closest('[data-grp-auto]')) {
      const source = $('[data-grp-source]', d).value, mode = $('[name="grpMode"]:checked', d)?.value || 'degre';
      const n = Math.max(2, Math.min(12, parseInt($('[data-grp-nb]', d).value, 10) || 3));
      const r = rangerAuto(c, eleves, source, mode, n);
      if (!r.groupes.length) return toast('Aucun élève n’a de résultat pour ce choix.', 'erreur');
      etat.groupes = r.groupes;
      const champNom = $('[data-grp-groupement]', d);
      if (/^Groupement \d+$/.test(etat.nom)) { etat.nom = r.nom; champNom.value = r.nom; } // (nom par défaut : on le remplace)
      choisi = null;
      redessiner();
      return toast(r.sans ? `Groupes faits. ${r.sans} élève${r.sans > 1 ? 's' : ''} sans résultat reste${r.sans > 1 ? 'nt' : ''} sans groupe.` : 'Groupes faits : tu peux encore déplacer des élèves.');
    }
    if (glisse.aBouge) return; // (fin d'un glissement : pas un toucher)
    const c2 = t.closest('[data-grp-eleve]');
    if (c2) { choisi = choisi === c2.dataset.grpEleve ? null : c2.dataset.grpEleve; return redessiner(); }
    const zone = t.closest('[data-grp-zone]');
    if (zone && choisi && !t.closest('input, label, button')) deplacer(choisi, zone.dataset.grpZone);
  });

  // Élèves sans groupe → groupes pas encore pleins, au hasard.
  function completerAuHasard() {
    const ranges = new Set(etat.groupes.flatMap(gr => gr.membres));
    const sans = eleves.filter(e => !ranges.has(e.id)).map(e => e.id).sort(() => Math.random() - .5);
    for (const x of sans) {
      const libres = etat.groupes.filter(gr => !gr.taille || gr.membres.length < gr.taille);
      if (!libres.length) break;
      libres.sort((a, b) => a.membres.length - b.membres.length)[0].membres.push(x);
    }
    redessiner();
    const reste = eleves.length - new Set(etat.groupes.flatMap(gr => gr.membres)).size;
    if (reste) toast(`Groupes pleins : ${reste} élève${reste > 1 ? 's restent' : ' reste'} sans groupe.`);
  }

  // Glisser une photo (souris ou doigt) : une copie suit le pointeur, le groupe survolé s'éclaire.
  const glisse = { id: null, x: 0, y: 0, fantome: null, zone: null, aBouge: false };
  const zoneSous = (x, y) => document.elementFromPoint(x, y)?.closest('[data-grp-zone]');
  d.addEventListener('pointerdown', e => {
    const c2 = e.target.closest('[data-grp-eleve]');
    if (!c2 || e.button !== 0) return;
    Object.assign(glisse, { id: c2.dataset.grpEleve, x: e.clientX, y: e.clientY, source: c2, aBouge: false });
  });
  const bouger = e => {
    if (!glisse.id) return;
    if (!glisse.fantome) {
      if (Math.hypot(e.clientX - glisse.x, e.clientY - glisse.y) < 6) return;
      glisse.aBouge = true;
      glisse.fantome = glisse.source.cloneNode(true);
      glisse.fantome.classList.add('grp-fantome');
      glisse.source.classList.add('en-glisse');
      d.append(glisse.fantome); // (dans la fenêtre : elle est au-dessus de tout)
      // Une fenêtre déplacée devient le repère des éléments « fixed » : on mesure où tombe le point (0, 0).
      glisse.fantome.style.left = glisse.fantome.style.top = '0px';
      const r = glisse.fantome.getBoundingClientRect();
      glisse.origine = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    e.preventDefault();
    glisse.fantome.style.left = (e.clientX - glisse.origine.x) + 'px';
    glisse.fantome.style.top = (e.clientY - glisse.origine.y) + 'px';
    const z = zoneSous(e.clientX, e.clientY);
    if (z !== glisse.zone) { glisse.zone?.classList.remove('survol'); z?.classList.add('survol'); glisse.zone = z; }
  };
  const lacher = e => {
    if (!glisse.id) return;
    const { id: eleveId, fantome } = glisse;
    glisse.id = null;
    if (!fantome) return;
    fantome.remove();
    glisse.fantome = null;
    glisse.zone?.classList.remove('survol');
    glisse.zone = null;
    glisse.source.classList.remove('en-glisse');
    const z = e.type === 'pointerup' ? zoneSous(e.clientX, e.clientY) : null;
    if (z) deplacer(eleveId, z.dataset.grpZone);
    setTimeout(() => { glisse.aBouge = false; }, 0); // (le « click » qui suit le lâcher est ignoré)
  };
  document.addEventListener('pointermove', bouger, { passive: false });
  document.addEventListener('pointerup', lacher);
  document.addEventListener('pointercancel', lacher);

  const r = await resultat;
  document.removeEventListener('pointermove', bouger);
  document.removeEventListener('pointerup', lacher);
  document.removeEventListener('pointercancel', lacher);
  if (r.action === 'supprimer') {
    if (!await confirmer(`Supprimer le groupement « ${etat.nom} » ? Les élèves ne sont pas supprimés, seulement ce rangement.`)) return editerGroupement(c, id);
    enregistrerGroupements(c, liste.filter(g => g.id !== id));
    for (const k of ['groupementLecons', 'groupementNotes']) if (ui[k]?.[c.id] === id) ui[k] = { ...ui[k], [c.id]: '' };
    memoriserUi();
    toast('Groupement supprimé.');
    return rendreVue();
  }
  if (r.action !== 'ok') return;
  etat.nom = (etat.nom || '').trim() || 'Groupement sans nom';
  etat.groupes.forEach((gr, i) => { gr.nom = (gr.nom || '').trim() || `Groupe ${i + 1}`; });
  enregistrerGroupements(c, existant ? liste.map(g => (g.id === id ? etat : g)) : [...liste, etat]);
  memoriserGroupement(c, etat.id); // (on montre tout de suite la grille rangée par ce groupement)
  toast(`Groupement « ${etat.nom} » enregistré.`);
  rendreVue();
}

/* ---------- Groupes faits par l'appli d'après les résultats ----------
   Sources : moyenne de la période affichée, note d'une évaluation, degré d'une compétence, donnée d'une leçon.
   « degre » : un groupe par degré (notes : seuils note → degré de la classe) ou par réponse d'une liste ;
   « niveau » : N groupes de même taille, du meilleur résultat au plus faible (un temps : le plus court d'abord). */
function sourcesGroupes(c) {
  const evals = evalsDe(c.id), seances = typeof seancesDe === 'function' ? seancesDe(c.id) : [];
  const date = x => (x.date ? ' (' + dateCourte(x.date) + ')' : '');
  const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
  const notes = evals.filter(e => !sansNoteEval(e)).map(e => opt('note|' + e.id, e.titre + date(e)));
  const comps = evals.flatMap(e => competencesEval(e).map(a => opt(`comp|${e.id}|${a.id}`, `${a.code} — ${e.titre}${date(e)}`)));
  const lecons = seances.flatMap(s => s.indicateurs.filter(ind => ['echelle', 'choix', ...TYPES_NUMERIQUES].includes(ind.type))
    .map(ind => opt(`lecon|${s.id}|${ind.id}`, `${s.titre}${date(s)} — ${ind.nom}`)));
  return (avecEcole() ? '' : opt('moy', 'Moyenne (période affichée)'))
    + (notes.length ? `<optgroup label="Notes">${notes.join('')}</optgroup>` : '')
    + (comps.length ? `<optgroup label="Compétences">${comps.join('')}</optgroup>` : '')
    + (lecons.length ? `<optgroup label="${esc(mot('lecons'))}">${lecons.join('')}</optgroup>` : '');
}

function htmlRangementAuto(c) {
  const options = sourcesGroupes(c);
  if (!options) return '';
  return `<details class="grp-auto"${ui.grpAutoOuvert ? ' open' : ''} data-grp-auto-panneau>
      <summary>Faire les groupes d’après une note, une compétence, une ${esc(motMin('lecon'))}…</summary>
      <div class="grp-auto-corps">
        <label>D’après<select data-grp-source>${options}</select></label>
        <div class="grp-auto-modes" role="radiogroup" aria-label="Façon de faire les groupes">
          <label class="case"><input type="radio" name="grpMode" value="degre" checked> Un groupe par degré (ou par réponse)</label>
          <label class="case"><input type="radio" name="grpMode" value="niveau"> <input type="number" data-grp-nb min="2" max="12" value="3" aria-label="Nombre de groupes"> groupes de niveau</label>
        </div>
        <button type="button" class="primaire" data-grp-auto>Faire les groupes</button>
        <p class="aide">Les groupes actuels sont remplacés. Groupes de niveau : le groupe 1 a les meilleurs résultats. Un élève sans résultat reste sans groupe.</p>
      </div></details>`;
}

// Valeur d'un élève pour une source : { v: nombre comparable (plus grand = mieux), cat: [rang, nom] pour « par degré » }.
const nomDegreGrp = k => `Degré ${k}` + (nomNiveau(k) ? ' — ' + nomNiveau(k) : '');
function valeurGroupe(c, source, el) {
  const [type, a, b] = source.split('|');
  const parSeuils = v => {
    const s = seuilsClasse(c), k = 1 + s.filter(x => v >= x).length;
    const nom = k === 1 ? `moins de ${fmt(s[0])}` : k > s.length ? `${fmt(s.at(-1))} et plus` : `${fmt(s[k - 2])} à ${fmt(s[k - 1])}`;
    return { v, cat: [k, `Degré ${k} (${nom})`] };
  };
  if (type === 'moy') {
    const m = moyenneEleve(el.id, evalsDeColonne(evalsDe(c.id), periodeAffichee()));
    return m === null ? null : parSeuils(m);
  }
  if (type === 'note') {
    const e = Donnees.get('evals', a), v = e && sur20(e, Donnees.note(e.id, el.id));
    return v === null || v === undefined ? null : parSeuils(v);
  }
  if (type === 'comp') {
    const n = nombre(Donnees.note(a, el.id, b));
    return n === null ? null : { v: n, cat: [n, nomDegreGrp(n)] };
  }
  if (type === 'lecon') {
    const s = Donnees.get('seances', a), ind = s?.indicateurs.find(x => x.id === b);
    if (!ind) return null;
    const brut = valeurCase(s.id, el.id, ind.id);
    if (ind.type === 'choix') { const k = (ind.options || []).indexOf(brut); return k < 0 ? null : { v: k, cat: [k, brut] }; }
    const n = nombre(brut);
    if (n === null) return null;
    if (ind.type === 'echelle') return { v: n, cat: [n, nomDegreGrp(n)] };
    return { v: ind.type === 'temps' ? -n : n, cat: null }; // (temps : le plus court est le meilleur)
  }
  return null;
}

function rangerAuto(c, eleves, source, mode, n) {
  const notes = eleves.map(el => ({ el, r: valeurGroupe(c, source, el) })).filter(x => x.r);
  const sans = eleves.length - notes.length;
  const nomSource = $('[data-grp-source] option:checked')?.textContent || '';
  const groupe = (nom, membres) => ({ id: Donnees.nouvelId(), nom, taille: membres.length, membres: membres.map(x => x.el.id) });
  notes.sort((x, y) => y.r.v - x.r.v); // (meilleurs d'abord)
  // Par degré ou réponse (si la source en a), sinon groupes de niveau.
  if (mode === 'degre' && notes.every(x => x.r.cat)) {
    const cats = new Map();
    for (const x of notes) { const [k, nom] = x.r.cat; if (!cats.has(k)) cats.set(k, { nom, membres: [] }); cats.get(k).membres.push(x); }
    const groupes = [...cats.entries()].sort((x, y) => y[0] - x[0]).map(([, g]) => groupe(g.nom, g.membres));
    return { groupes, sans, nom: 'D’après ' + nomSource };
  }
  const nb = Math.min(n, notes.length), groupes = [];
  for (let i = 0; i < nb; i++) groupes.push(groupe(`Niveau ${i + 1}`, notes.slice(Math.round(i * notes.length / nb), Math.round((i + 1) * notes.length / nb))));
  return { groupes, sans, nom: `Niveaux — ${nomSource}` };
}

document.addEventListener('toggle', e => {
  if (e.target.matches?.('[data-grp-auto-panneau]')) { ui.grpAutoOuvert = e.target.open; memoriserUi(); }
}, true);

document.addEventListener('click', e => {
  if (e.target.closest?.('[data-groupes]')) choisirGroupement();
});
