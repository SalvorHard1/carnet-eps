'use strict';
const VERSION_APP = '1.96.0'; // garder identique à VERSION dans sw.js

const $ = (s, racine = document) => racine.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
const triEleves = (a, b) => collator.compare(a.nom, b.nom) || collator.compare(a.prenom, b.prenom);

const NIVEAUX = ['6e', '5e', '4e', '3e', '2nde', '1re', 'Tle', 'CAP', 'Bac pro', 'Autre'];
// (Liste des activités / APSA : dans le profil de la discipline, voir discipline.js.)
// (NR « Non rendu » : travail non rendu, surtout en SVT ; la barre de saisie montre les codes de la discipline, voir discipline.js.)
const CODES = { ABS: 'Absent', DISP: 'Dispensé', NE: 'Non noté', BLE: 'Blessé', MAL: 'Malade', AUT: 'Autre', NR: 'Non rendu' };
const RACCOURCIS = { A: 'ABS', ABS: 'ABS', D: 'DISP', DISP: 'DISP', N: 'NE', NE: 'NE', NN: 'NE', B: 'BLE', BLE: 'BLE', M: 'MAL', MAL: 'MAL', O: 'AUT', AUT: 'AUT', R: 'NR', NR: 'NR' };

class Annule extends Error {}
let mdpSession = null; // gardé en mémoire seulement le temps de la session

const ui = (() => { try { return JSON.parse(localStorage.getItem('carnet-eps-ui')) || {}; } catch { return {}; } })();
ui.vue ||= 'notes';
function memoriserUi() { try { localStorage.setItem('carnet-eps-ui', JSON.stringify(ui)); } catch { /* sans importance */ } }

/* ---------- Petits outils d'interface ---------- */

function toast(message, type = '', duree = null) {
  const t = $('#toast');
  t.textContent = message;
  t.className = 'toast ' + type;
  t.hidden = false;
  // Popover : le message passe au-dessus d'une fenêtre ouverte (showModal), qui cacherait sinon tout le reste de la page.
  const ouvert = () => t.matches?.(':popover-open');
  if (t.showPopover) { if (ouvert()) t.hidePopover(); t.showPopover(); }
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => { if (t.hidePopover && ouvert()) t.hidePopover(); t.hidden = true; }, duree ?? (type === 'erreur' ? 6000 : 3500));
}

function signalerErreur(e) {
  if (e instanceof Annule || e?.name === 'AbortError') return;
  console.error(e);
  toast(e?.message || String(e), 'erreur');
}

const lancer = fn => Promise.resolve().then(fn).catch(signalerErreur);

// Fenêtre modale : renvoie { d, resultat } ; resultat se résout en { action, data } à la fermeture.
function ouvrirModale(titre, corps, actions, classe = '') {
  const d = document.createElement('dialog');
  d.className = 'modale ' + classe;
  d.innerHTML = `<form><h2>${esc(titre)}</h2><div class="modale-corps">${corps}</div><div class="modale-actions">${actions}</div></form>`;
  document.body.append(d);
  const form = $('form', d);
  // Une seule sortie, quel que soit le chemin (valider, Annuler, Échap, fermeture par le navigateur) :
  // on donne le résultat, on ferme ET on retire la fenêtre de la page (sans attendre l'évènement « close »,
  // qui n'arrive pas toujours tout de suite).
  let terminer;
  const resultat = new Promise(resolve => {
    let fini = false;
    terminer = res => {
      if (fini) return;
      fini = true;
      resolve(res);
      if (d.open) d.close();
      if (d.contains($('#ascenseur'))) document.body.append($('#ascenseur')); // ne pas l'emporter avec la fenêtre
      d.remove();
      planifierAscenseur();
    };
  });
  const annuler = () => terminer({ action: 'annuler', data: {} });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    terminer({ action: e.submitter?.value || 'ok', data: Object.fromEntries(fd), fd });
  });
  d.addEventListener('cancel', e => { e.preventDefault(); annuler(); }); // touche Échap
  d.addEventListener('close', annuler);
  d.fermer = annuler; // pour fermer la fenêtre depuis le code (plutôt que d.close())
  d.querySelectorAll('[data-fermer]').forEach(b => b.addEventListener('click', annuler));
  // Entrée passe au champ suivant ; sur le dernier champ, elle valide la fenêtre.
  form.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey || !e.target.matches('input, select') || e.target.type === 'checkbox') return;
    const champs = [...form.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=file]), select, textarea')]
      .filter(c => !c.disabled && c.offsetParent !== null);
    const i = champs.indexOf(e.target);
    if (i >= 0 && i < champs.length - 1) { e.preventDefault(); champs[i + 1].focus(); }
  });
  d.showModal();
  rendreDeplacable(d);
  planifierAscenseur();
  if (typeof remonterVerrou === 'function') remonterVerrou(); // (carnet verrouillé : l'écran reste au-dessus)
  return { d, resultat };
}

// Sur ordinateur et grande tablette, une fenêtre se déplace en l'attrapant par son titre (souris ou doigt),
// pour voir ce qu'elle cache. Le titre reste toujours à l'écran. Double-clic sur le titre : elle revient au centre.
const ECRAN_DEPLACABLE = matchMedia('(min-width: 768px) and (min-height: 500px)');
function rendreDeplacable(d) {
  const titre = $('h2', d);
  if (!titre) return;
  titre.classList.add('poignee-modale');
  let depart = null, x = 0, y = 0;
  const placer = () => { d.style.translate = x || y ? `${x}px ${y}px` : ''; };
  titre.addEventListener('pointerdown', e => {
    if (!ECRAN_DEPLACABLE.matches || e.button !== 0) return;
    if (e.target.closest('button, a, input, select, label')) return; // (bouton dans le titre, ex. ⚙ du bilan PP : reste cliquable)
    const r = d.getBoundingClientRect(), t = titre.getBoundingClientRect();
    depart = { px: e.clientX, py: e.clientY, x, y, r, t };
    titre.setPointerCapture(e.pointerId);
    d.classList.add('deplacement');
    e.preventDefault();
  });
  titre.addEventListener('pointermove', e => {
    if (!depart) return;
    const { r, t } = depart, garde = 80; // (au moins 80 px de la fenêtre restent visibles sur les côtés)
    const dx = Math.min(Math.max(e.clientX - depart.px, garde - r.right), innerWidth - garde - r.left);
    const dy = Math.min(Math.max(e.clientY - depart.py, 8 - t.top), innerHeight - 8 - t.bottom);
    x = depart.x + dx; y = depart.y + dy;
    placer();
  });
  const lacher = () => { depart = null; d.classList.remove('deplacement'); };
  titre.addEventListener('pointerup', lacher);
  titre.addEventListener('pointercancel', lacher);
  titre.addEventListener('dblclick', () => { x = 0; y = 0; placer(); });
}

const boutonsModale = (ok = 'Enregistrer', gauche = '') =>
  `${gauche}<span class="espace"></span><button type="button" data-fermer>Annuler</button><button value="ok" class="primaire">${ok}</button>`;
const BOUTON_SUPPRIMER = '<button value="supprimer" class="danger" formnovalidate>Supprimer</button>';

async function confirmer(message, ok = 'Supprimer') {
  const { resultat } = ouvrirModale('Confirmation', `<p>${esc(message)}</p>`,
    `<span class="espace"></span><button type="button" data-fermer>Annuler</button><button value="ok" class="danger">${ok}</button>`);
  return (await resultat).action === 'ok';
}

/* ---------- Guides d'import (École Directe ou Pronote) : les consignes, puis le choix du fichier ----------
   Pour aider les collègues : chaque import explique où trouver le document et quel fichier choisir, selon le logiciel
   de l'établissement (choix retenu sur cet appareil). Les noms de menus peuvent varier selon la version du logiciel. */
const LOGICIELS_ED = [['ed', 'École Directe'], ['pronote', 'Pronote']];
const CLE_LOGICIEL = 'carnet-eps-logiciel';
const logicielGuide = () => { try { return localStorage.getItem(CLE_LOGICIEL) === 'pronote' ? 'pronote' : 'ed'; } catch { return 'ed'; } };
const TELECHARGEMENTS = 'le fichier arrive dans le dossier <b>Téléchargements</b>';
const EN_PDF = 'en <b>PDF</b> (bouton imprimante, puis « Enregistrer au format PDF » / « Microsoft Print to PDF » comme imprimante)';
const GUIDES_IMPORT = {
  liste: {
    get titre() { return avecEcole() ? '📥 Liste de classe' : '📥 Liste de classe (École Directe / Pronote)'; }, bouton: 'Choisir le fichier…',
    // (Sur iPad, un type absent de cette liste apparaît grisé : on ne peut pas le choisir.)
    accept: '.xlsx,.csv,.txt,.xml,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/plain,text/xml,application/xml',
    ed: {
      etapes: [
        'Connecte-toi à <b>École Directe</b> (espace professeur), de préférence sur un ordinateur.',
        'Ouvre la <b>classe</b>, puis la <b>liste des élèves</b>.',
        `Exporte la liste au format <b>Excel (.xlsx)</b> : ${TELECHARGEMENTS}.`,
        'Reviens ici, touche <b>« Choisir le fichier »</b> et sélectionne ce fichier.',
      ],
      attendu: 'Un fichier <b>.xlsx</b> (ou <b>.csv</b>, <b>.xml</b>) avec une ligne de titres « Nom », « Date de naissance », « Sexe »… (pas un PDF ni une capture d’écran).',
    },
    pronote: {
      etapes: [
        'Connecte-toi à <b>Pronote</b> (espace professeur), de préférence sur un ordinateur.',
        'Affiche la <b>liste des élèves</b> de la classe (onglet <b>Ressources › Élèves</b>, ou depuis la classe).',
        `Exporte-la avec le bouton d’export (en haut de la liste) au format <b>CSV</b> ou <b>Excel</b> : ${TELECHARGEMENTS}.`,
        'Reviens ici, touche <b>« Choisir le fichier »</b> et sélectionne ce fichier.',
      ],
      attendu: 'Un fichier <b>.csv</b>, <b>.xlsx</b> ou <b>.xml</b> avec une colonne « Élève » ou « Nom » (et si possible « Prénom », « Né(e) le », « Sexe »). '
        + 'Pas d’export possible ? Sélectionne la liste dans Pronote (Ctrl+A), copie-la (Ctrl+C), puis ici « 📋 Coller une liste ».',
    },
    apres: 'L’appli te montre ce qu’elle a trouvé et tu choisis ce que tu reprends (date de naissance, dispositifs, régime, responsables) avant d’enregistrer.',
  },
  trombi: {
    titre: '📷 Trombinoscope (École Directe / Pronote)', bouton: 'Choisir le fichier…', multiple: true,
    accept: '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg',
    ed: {
      etapes: [
        'Connecte-toi à <b>École Directe</b> (espace professeur).',
        'Ouvre la <b>classe</b>, puis son <b>trombinoscope</b>.',
        `Télécharge-le ou imprime-le ${EN_PDF} : ${TELECHARGEMENTS}. Sinon, fais une <b>capture d’écran</b> du trombinoscope.`,
        'Reviens ici, touche <b>« Choisir le fichier »</b> et sélectionne ce fichier.',
      ],
    },
    pronote: {
      etapes: [
        'Connecte-toi à <b>Pronote</b> (espace professeur).',
        'Affiche le <b>trombinoscope</b> de la classe (onglet <b>Ressources › Élèves › Trombinoscope</b>).',
        `Imprime-le ${EN_PDF} : ${TELECHARGEMENTS}. Sinon, fais une <b>capture d’écran</b> du trombinoscope.`,
        'Reviens ici, touche <b>« Choisir le fichier »</b> et sélectionne ce fichier.',
      ],
    },
    attendu: 'Le <b>PDF</b> du trombinoscope, ou une <b>image PNG / JPEG</b> (capture d’écran, image enregistrée, scan bien droit), '
      + 'avec le nom de chaque élève écrit sous sa photo. Plusieurs captures d’écran ? Sélectionne-les ensemble. '
      + 'Une photo de la feuille prise de travers marche mal.',
    apres: 'L’appli rattache chaque photo au nom écrit dessous ; tu vérifies (et corriges si besoin) avant d’enregistrer.',
  },
  edt: {
    titre: '🕒 Emploi du temps (École Directe / Pronote)', bouton: 'Choisir le PDF…', accept: '.pdf,application/pdf',
    ed: {
      etapes: [
        'Connecte-toi à <b>École Directe</b> (espace professeur) et ouvre ton <b>emploi du temps</b>.',
        'Affiche une <b>semaine normale</b> : sans vacances ni jour férié.',
        `Télécharge-la ou imprime-la ${EN_PDF} : ${TELECHARGEMENTS}.`,
        'Reviens ici, touche <b>« Choisir le PDF »</b> et sélectionne ce fichier.',
      ],
    },
    pronote: {
      etapes: [
        'Connecte-toi à <b>Pronote</b> (espace professeur) et ouvre <b>Emploi du temps › Mon emploi du temps</b>.',
        'Affiche une <b>semaine normale</b> : sans vacances ni jour férié.',
        `Imprime-la ${EN_PDF} : ${TELECHARGEMENTS}.`,
        'Reviens ici, touche <b>« Choisir le PDF »</b> et sélectionne ce fichier.',
      ],
      note: 'La lecture a été mise au point sur le PDF d’École Directe : si la grille de Pronote n’est pas reconnue, saisis les créneaux à la main (en dessous).',
    },
    attendu: 'Le <b>PDF</b> de la semaine, avec la grille des jours et des heures.',
    apres: 'L’appli te montre les créneaux trouvés pour chaque classe avant d’enregistrer.',
  },
};

// Consignes (aussi affichées dans d'autres fenêtres, ex. emploi du temps), avec le choix École Directe / Pronote.
function htmlGuideImport(type) {
  if (avecEcole() && type === 'liste') { // (école : ONDE, École Directe ou un simple tableur)
    return `<div class="guide-import" data-guide>
      <ol class="etapes-guide"><li><span>Exporte ou enregistre la liste de ta classe depuis <b>ONDE</b>, <b>École Directe</b> ou ton <b>tableur</b>, en <b>.xlsx</b>, <b>.csv</b> ou <b>.xml</b>.</span></li>
        <li><span>Reviens ici, touche <b>« Choisir le fichier »</b> et sélectionne ce fichier.</span></li></ol>
      <p class="attendu-guide">📄 <b>Fichier attendu :</b> une ligne de titres avec au moins « Nom » et, si possible, « Prénom », « Sexe », « Date de naissance », « Niveau ».</p>
      <p class="aide">${GUIDES_IMPORT.liste.apres} Le fichier est lu sur cet appareil : rien n’est envoyé nulle part.</p>
    </div>`;
  }
  const g = GUIDES_IMPORT[type], choisi = logicielGuide();
  return `<div class="guide-import" data-guide>
    <div class="choix-logiciel" role="group" aria-label="Logiciel de l’établissement">
      <span class="aide">Ton établissement utilise :</span>
      ${LOGICIELS_ED.map(([k, nom]) => `<button type="button" data-guide-logiciel="${k}" class="${k === choisi ? 'primaire' : ''}" aria-pressed="${k === choisi}">${nom}</button>`).join('')}
    </div>
    ${LOGICIELS_ED.map(([k]) => `<div data-guide-pour="${k}" ${k === choisi ? '' : 'hidden'}>
      <ol class="etapes-guide">${g[k].etapes.map(e => `<li><span>${e}</span></li>`).join('')}</ol>
      <p class="attendu-guide">📄 <b>Fichier attendu :</b> ${g[k].attendu || g.attendu}</p>
      ${g[k].note ? `<p class="aide">ℹ ${g[k].note}</p>` : ''}
    </div>`).join('')}
    <p class="aide">${g.apres} Le fichier est lu sur cet appareil : rien n’est envoyé nulle part.
      <br>Les noms des menus peuvent changer un peu selon la version du logiciel.</p>
  </div>`;
}

// Choix du logiciel : retenu sur cet appareil, appliqué à tous les guides affichés.
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-guide-logiciel]');
  if (!b) return;
  const k = b.dataset.guideLogiciel;
  try { localStorage.setItem(CLE_LOGICIEL, k); } catch { /* sans importance */ }
  document.querySelectorAll('[data-guide]').forEach(g => {
    g.querySelectorAll('[data-guide-logiciel]').forEach(x => { x.classList.toggle('primaire', x === b || x.dataset.guideLogiciel === k); x.setAttribute('aria-pressed', x.dataset.guideLogiciel === k); });
    g.querySelectorAll('[data-guide-pour]').forEach(x => { x.hidden = x.dataset.guidePour !== k; });
  });
});

// Fenêtre de consignes, puis choix du fichier ; suite(fichier) reçoit le fichier choisi.
function guideImport(type, suite) {
  const g = GUIDES_IMPORT[type];
  const { d } = ouvrirModale(g.titre, htmlGuideImport(type),
    `<span class="espace"></span><button type="button" data-fermer>Annuler</button><button type="button" class="primaire" data-guide-choisir>📂 ${g.bouton}</button>`);
  // (Le sélecteur de fichier s'ouvre directement dans le toucher : certaines tablettes le refusent sinon.)
  $('[data-guide-choisir]', d).addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = g.accept;
    input.multiple = !!g.multiple; // (suite reçoit alors la liste des fichiers)
    input.addEventListener('change', () => { const f = input.files[0]; if (f) { d.fermer(); lancer(() => suite(g.multiple ? [...input.files] : f)); } });
    input.click();
  });
}

const aujourdhui = () => new Date().toLocaleDateString('sv'); // AAAA-MM-JJ
const dateCourte = d => (d ? new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '');
const heure = ts => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dateHeure = ts => new Date(ts).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
// Date courte pour le bouton 🔑 : « auj. 8:44 », « hier 17:02 », sinon « 06/10 17:02 ».
function quandCourt(ts) {
  const d = new Date(ts), jour = x => new Date(x).toDateString();
  const veille = new Date(); veille.setDate(veille.getDate() - 1);
  const j = jour(ts) === jour(Date.now()) ? 'auj.' : jour(ts) === jour(veille) ? 'hier'
    : d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  return j + ' ' + heure(ts);
}
const fmt = n => (n === null ? '–' : n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }));
const nombre = v => (v !== '' && !isNaN(v) ? +v : null);
const affichage = v => (nombre(v) === null ? v : v.replace('.', ','));
const classeCode = v => (CODES[v] ? ' code-' + v : '');

/* ---------- Données dérivées ---------- */

// Ordre choisi par le prof (champ `ordre`, réglé par appui long + glisser), sinon alphabétique.
function classesTriees() {
  return Donnees.liste('classes').sort((a, b) => (a.ordre ?? Infinity) - (b.ordre ?? Infinity) || collator.compare(a.nom, b.nom));
}

function classeActive() {
  if (enModeEleve()) return Donnees.get('classes', modeEleve.classeId) || null; // jamais une autre classe en mode élève
  return Donnees.get('classes', ui.classeId) || classesTriees()[0] || null;
}

/* ---------- Dispenses ---------- */

const JOURS_ALERTE_DISPENSE = 7; // « expire bientôt » : fin dans 7 jours ou moins
const ecartJours = (de, a) => Math.round((new Date(a + 'T12:00') - new Date(de + 'T12:00')) / 86400000);

// Statut d'une dispense à la date du jour : avenir, encours, bientot ou finie.
function statutDispense(el) {
  if (!el.dispense) return null;
  const auj = aujourdhui();
  if (el.dispDebut && el.dispDebut > auj) {
    return { code: 'avenir', court: 'DISP dès ' + dateCourte(el.dispDebut), texte: `Dispense à partir du ${dateCourte(el.dispDebut)}` };
  }
  if (!el.dispFin) return { code: 'encours', court: 'DISP', texte: 'Dispense en cours (sans date de fin)' };
  if (el.dispFin < auj) return { code: 'finie', court: 'DISP finie', texte: `Dispense terminée depuis le ${dateCourte(el.dispFin)}` };
  const jours = ecartJours(auj, el.dispFin);
  if (jours <= JOURS_ALERTE_DISPENSE) {
    return {
      code: 'bientot', court: jours ? `DISP J-${jours}` : 'DISP dernier jour',
      texte: jours ? `Dispense : se termine dans ${jours} jour${jours > 1 ? 's' : ''} (${dateCourte(el.dispFin)})` : 'Dispense : dernier jour aujourd’hui',
    };
  }
  return { code: 'encours', court: 'DISP → ' + dateCourte(el.dispFin), texte: `Dispense en cours jusqu’au ${dateCourte(el.dispFin)}` };
}

// Dans la grille de notes : dispenses en cours, qui se terminent ou à venir (pas celles terminées).
// Sur tablette, seule la forme courte s'affiche (« DISP », ou « DISP J-3 » quand la fin approche).
function badgeDispenseGrille(el) {
  const s = statutDispense(el);
  if (!s || s.code === 'finie') return '';
  const court = s.code === 'bientot' ? s.court : 'DISP';
  return ` <span class="badge-disp ${s.code}" title="${esc(s.texte)}">${court === s.court ? esc(court)
    : `<span class="forme-longue">${esc(s.court)}</span><span class="forme-courte">${court}</span>`}</span>`;
}

// Dans la liste des élèves, les dates ne restent dépliées que tant que la fin n'est pas saisie
// (ou quand on clique sur le badge pour les modifier).
const dispensesEnEdition = new Set();
const datesDispenseOuvertes = el => !el.dispFin || dispensesEnEdition.has(el.id);

/* ---------- Pratique adaptée ---------- */

const amenagement = el => (el.dispense ? 'dispense' : el.adapte ? 'adapte' : '');
const resumeTexte = (t, n) => { t = t.replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

async function editerAdaptation(id) {
  const el = Donnees.get('eleves', id);
  const { resultat } = ouvrirModale(`Pratique adaptée — ${el.nom} ${el.prenom}`, `
    <p class="aide">Note les particularités : ce que l’élève peut ou ne peut pas faire, les aménagements prévus…</p>
    <textarea name="adaptation" rows="6" autofocus
      placeholder="ex. Pas de saut ni de réception. Course limitée à 10 min. Peut arbitrer et chronométrer.">${esc(el.adaptation || '')}</textarea>`,
  boutonsModale('Enregistrer'));
  const r = await resultat;
  if (r.action !== 'ok') return;
  Donnees.ecrire('eleves', { ...Donnees.get('eleves', id), adaptation: r.data.adaptation.trim() });
  rendre();
}

// Toutes les dispenses de l'élève, de la plus ancienne à la plus récente : les anciennes (dispensesPassees,
// { debut, fin }) et celle en cours (dispense, dispDebut, dispFin), marquée « actuelle ».
const dateDispenseValable = d => !!d && +d.slice(0, 4) >= 2000;
function dispensesEleve(el) {
  const l = (el.dispensesPassees || []).filter(d => dateDispenseValable(d.debut) && (!d.fin || d.fin >= d.debut)).map(d => ({ ...d }));
  if (el.dispense) l.push({ debut: el.dispDebut || '', fin: el.dispFin || '', actuelle: true });
  return l.sort((a, b) => (a.debut || '').localeCompare(b.debut || ''));
}
const dansDispense = (d, date) => (!d.debut || date >= d.debut) && (!d.fin || date <= d.fin);

function dispenseLe(el, date) {
  return !!date && dispensesEleve(el).some(d => dansDispense(d, date));
}

// La dispense actuelle rejoint les anciennes (si elle a commencé avant aujourd'hui ; sinon elle est simplement retirée).
// Fin : la date saisie, ramenée à aujourd'hui au plus tard (dispense levée plus tôt que prévu).
function dispensesAvecActuelle(el) {
  const auj = aujourdhui(), l = el.dispensesPassees || [];
  if (!el.dispDebut || el.dispDebut >= auj) return l;
  return [...l, { debut: el.dispDebut, fin: el.dispFin && el.dispFin < auj ? el.dispFin : auj, ...(el.dispJustif ? { justif: el.dispJustif } : {}) }];
}

// Dispense longue (plus d'un trimestre, soit 3 mois ou plus du début à la fin — à aujourd'hui si la fin n'est pas
// saisie) : l'élève n'a pas à venir, ses absences (ABS) pendant la dispense deviennent « Dispensé » et ne pèsent plus
// sur la vie scolaire. Dispense courte : l'élève doit être présent, ses absences comptent normalement.
// Les cases changées par l'appli sont marquées (parDispense) : si la dispense redevient courte ou disparaît,
// elles reviennent à « ABS ». Une case retouchée à la main perd la marque et n'est plus jamais changée.
const DUREE_DISPENSE_LONGUE_MOIS = 3;
function finDispenseLongue(debut) {
  const d = new Date(debut + 'T12:00');
  d.setMonth(d.getMonth() + DUREE_DISPENSE_LONGUE_MOIS);
  return d.toLocaleDateString('sv');
}
const dispenseLongue = d => dateDispenseValable(d.debut) && (!d.fin || d.fin >= d.debut)
  && (d.fin || aujourdhui()) >= finDispenseLongue(d.debut);

// Après la saisie d'une dispense (dates conclues, dispense levée ou nouvelle) : mise à jour et message.
// (Avant le nouveau rendu, qui ferait sinon la mise à jour sans rien dire.)
function absencesDispenseAvecMessage(id) {
  const el = Donnees.get('eleves', id);
  if (!el) return;
  const { justifiees: n, retablies: r } = majAbsencesDispense(el);
  if (n) toast(`${el.prenom} ${el.nom} : dispense de plus d’un trimestre, ${n} absence${n > 1 ? 's' : ''} ${n > 1 ? 'remplacées' : 'remplacée'} par « Dispensé ».`, 'ok', 6000);
  else if (r) toast(`${el.prenom} ${el.nom} : ${r} absence${r > 1 ? 's' : ''} ${r > 1 ? 'remises' : 'remise'} (dispense de moins d’un trimestre : l’élève devait être présent).`, 'ok', 6000);
}

// Réparation (v1.33.0) : avant, la date se perdait pendant la frappe et une année incomplète (« 0002 ») pouvait rester ;
// ces dates impossibles sont effacées (à ressaisir), les anciennes dispenses incohérentes retirées.
function reparerDatesDispense() {
  for (const el of Donnees.liste('eleves', e => e.dispDebut || e.dispFin || e.dispensesPassees?.length)) {
    const modif = { ...el };
    for (const k of ['dispDebut', 'dispFin']) if (el[k] && !dateDispenseValable(el[k])) modif[k] = '';
    if (el.dispensesPassees) modif.dispensesPassees = el.dispensesPassees.filter(d => dateDispenseValable(d.debut) && dateDispenseValable(d.fin) && d.fin >= d.debut);
    if (JSON.stringify(modif) !== JSON.stringify(el)) Donnees.ecrire('eleves', modif);
  }
}

// Tous les élèves (ou ceux d'une classe) : au démarrage, après une fusion, à chaque affichage de la classe.
function justifierAbsencesDispenses(classeId) {
  for (const el of Donnees.liste('eleves', e => !e.supprime && (!classeId || e.classeId === classeId))) majAbsencesDispense(el);
}
function majAbsencesDispense(el) {
  const longues = dispensesEleve(el).filter(dispenseLongue);
  let justifiees = 0, retablies = 0;
  for (const x of [...evalsDe(el.classeId), ...seancesDe(el.classeId)]) {
    const n = Donnees.noteComplete(x.id, el.id);
    if (!n || !x.date) continue;
    const couverte = longues.some(d => dansDispense(d, x.date));
    if (couverte && n.valeur === 'ABS') { Donnees.ecrireNote(x.id, el.id, 'DISP', undefined, { parDispense: true }); justifiees++; }
    else if (!couverte && n.parDispense && n.valeur === 'DISP') { Donnees.ecrireNote(x.id, el.id, 'ABS'); retablies++; }
  }
  return { justifiees, retablies };
}

// PAI : case cochée sur la fiche ; pour les fiches plus anciennes, « PAI » écrit dans les remarques.
const aPai = el => el.pai ?? /\bPAI\b/i.test(el.remarque || '');

// Le badge « groupe » de la v0.15.0 est abandonné : on le retire des fiches élèves.
function migrerGroupes() {
  for (const el of Donnees.liste('eleves', e => 'groupe' in e)) {
    const { groupe, ...reste } = el;
    Donnees.ecrire('eleves', reste);
  }
}

/* ---------- PAI et BEP : étiquette + fiche d'informations ---------- */

const BESOINS = {
  pai: {
    sigle: 'PAI', nom: 'Projet d’accueil individualisé', actif: aPai, champInfo: 'paiInfo', champDocs: 'paiDocs',
    aide: 'Pathologie, traitement, où se trouve le traitement (sac, infirmerie…), signes d’alerte, conduite à tenir, personnes à prévenir…',
  },
  bep: {
    sigle: 'BEP', nom: 'Besoin éducatif particulier', actif: el => !!el.bep, champInfo: 'bepInfo', champDocs: 'bepDocs',
    titre: 'BEP (Besoins éducatifs particuliers)', // titre de la fenêtre (sinon le sigle)
    aide: 'Type de besoin (dys, TDAH, PAP, PPS…), aménagements utiles en cours, consignes, placement, tutorat…',
  },
};

// Documents officiels (PAI, PAP, BEP… en PDF ou Word) importés sur la fiche : rangés dans la collection « documents »
// du carnet (comme ceux des séances), l'élève en garde la liste dans `paiDocs` / `bepDocs`.
const TYPES_DOCS_BESOIN = '.pdf,.doc,.docx,.odt';
const docsBesoin = (el, type) => (el[BESOINS[type].champDocs] || []).map(id => Donnees.get('documents', id)).filter(Boolean);
// (Avec les justificatifs de dispense, en cours et anciens : justificatif.js.)
const idsDocsBesoins = el => [...Object.values(BESOINS).flatMap(b => el[b.champDocs] || []),
  ...(el.dispJustif ? [el.dispJustif] : []), ...(el.dispensesPassees || []).map(d => d.justif).filter(Boolean)];

function boutonBesoin(el, type) {
  const b = BESOINS[type], actif = b.actif(el), info = el[b.champInfo] || '', nbDocs = (el[b.champDocs] || []).length;
  const resume = [info, nbDocs ? `${nbDocs} document${nbDocs > 1 ? 's' : ''} importé${nbDocs > 1 ? 's' : ''}` : ''].filter(Boolean).join(' — ');
  return `<button class="chip-besoin ${type}${actif ? ' actif' : ''}" data-editer-besoin="${type}" data-id="${el.id}"
    title="${esc(actif ? (resume || 'Aucune information saisie') + ' — cliquer pour voir ou modifier' : 'Cliquer pour indiquer un ' + b.sigle)}"
    aria-pressed="${actif}">${b.sigle}${actif && info ? ' ✎' : ''}${actif && nbDocs ? ' 📎' : ''}</button>`;
}

// Fiche à remplir : activer / désactiver, noter les informations utiles et importer le document officiel.
async function editerBesoin(id, type) {
  const el = Donnees.get('eleves', id), b = BESOINS[type];
  const actif = b.actif(el);
  let docs = docsBesoin(el, type);
  const { d, resultat } = ouvrirModale(`${b.titre || b.sigle} — ${el.nom} ${el.prenom}`, `
    <label class="case interrupteur"><input type="checkbox" name="actif" ${actif || (!el[b.champInfo] && !docs.length) ? 'checked' : ''}>
      <span class="badge-${type}">${b.sigle}</span> ${b.nom}</label>
    <label>Informations<textarea name="info" rows="7" autofocus placeholder="${esc(b.aide)}">${esc(el[b.champInfo] || '')}</textarea></label>
    <fieldset class="competences">
      <legend>Document ${b.sigle} de l’élève</legend>
      <ul class="liste-docs" data-liste-docs></ul>
      <label class="bouton">📥 Importer le ${b.sigle}<input type="file" accept="${TYPES_DOCS_BESOIN}" multiple data-importer-besoin hidden></label>
      <p class="aide">PDF ou Word — 5 Mo maximum par fichier. Il est rangé dans le carnet : il suit sur la clé et la tablette.</p>
    </fieldset>`,
  boutonsModale('Enregistrer'));

  // Liste de travail, enregistrée seulement si on valide la fiche.
  const listeDocs = $('[data-liste-docs]', d);
  const majDocs = () => { listeDocs.innerHTML = docs.map(ligneDoc).join('') || '<li class="aide">Aucun document importé.</li>'; };
  majDocs();
  d.addEventListener('click', e => {
    const ouvrir = e.target.closest('[data-ouvrir-doc]'), retirer = e.target.closest('[data-retirer-doc]');
    if (ouvrir) ouvrirDocument(docs.find(x => x.id === ouvrir.dataset.ouvrirDoc));
    if (retirer) { docs = docs.filter(x => x.id !== retirer.dataset.retirerDoc); majDocs(); }
  });
  $('[data-importer-besoin]', d).addEventListener('change', e => lancer(async () => {
    for (const f of [...e.target.files]) {
      if (!/\.(pdf|docx?|odt)$/i.test(f.name)) { toast(`« ${f.name} » n’est pas un PDF ni un document Word.`, 'erreur'); continue; }
      if (f.size > TAILLE_MAX_DOC) { toast(`« ${f.name} » est trop lourd (${tailleLisible(f.size)}) : 5 Mo maximum.`, 'erreur'); continue; }
      docs.push({ id: Donnees.nouvelId(), nom: f.name, type: f.type, taille: f.size, contenu: await lireEnBase64(f), nouveau: true });
    }
    e.target.value = '';
    majDocs();
  }));

  const r = await resultat;
  if (r.action !== 'ok') return;
  for (const doc of docs.filter(x => x.nouveau)) {
    const { nouveau, ...fiche } = doc;
    Donnees.ecrire('documents', { ...fiche, ajouteLe: Date.now() });
  }
  const avant = el[b.champDocs] || [];
  Donnees.ecrire('eleves', { ...Donnees.get('eleves', id), [type]: r.data.actif === 'on', [b.champInfo]: r.data.info.trim(), [b.champDocs]: docs.map(x => x.id) });
  supprimerDocumentsInutilises(avant.filter(x => !docs.some(y => y.id === x))); // retirés de la fiche
  rendre();
}

// Lecture rapide depuis la grille (ex. en cours, en cas de besoin) : texte en grand, documents, bouton pour modifier.
async function voirBesoin(id, type) {
  const el = Donnees.get('eleves', id), b = BESOINS[type];
  const info = el[b.champInfo], docs = docsBesoin(el, type);
  const { d, resultat } = ouvrirModale(`${b.titre || b.sigle} — ${el.nom} ${el.prenom}`, `
    ${b.titre ? '' : `<p class="aide">${b.nom}</p>`}
    <div class="lecture-besoin ${type}">${info ? esc(info) : '<span class="aide">Aucune information saisie.</span>'}</div>
    ${docs.length ? `<ul class="liste-docs">${docs.map(doc => ligneDoc({ ...doc, retirable: false })).join('')}</ul>` : ''}`,
  `<button value="modifier">Modifier</button><span class="espace"></span><button type="button" data-fermer class="primaire">Fermer</button>`);
  d.addEventListener('click', e => {
    const o = e.target.closest('[data-ouvrir-doc]');
    if (o) ouvrirDocument(docs.find(x => x.id === o.dataset.ouvrirDoc));
  });
  if ((await resultat).action === 'modifier') await editerBesoin(id, type);
}

// Ordre des élèves : alphabétique (par défaut) ou personnalisé par le prof (champ `ordre`, réglé avec ▲ ▼).
const elevesDe = classeId => {
  const liste = Donnees.liste('eleves', e => e.classeId === classeId);
  if (Donnees.get('classes', classeId)?.tri !== 'perso') return liste.sort(triEleves);
  return liste.sort((a, b) => (a.ordre ?? Infinity) - (b.ordre ?? Infinity) || triEleves(a, b));
};

// Renumérote 0, 1, 2… dans l'ordre donné (n'écrit que les élèves dont la place change).
function numeroter(eleves) {
  eleves.forEach((el, k) => { if (el.ordre !== k) Donnees.ecrire('eleves', { ...el, ordre: k }); });
}

function changerTri(classeId, tri) {
  const c = Donnees.get('classes', classeId);
  if (tri === 'perso') {
    // On part de l'ordre personnalisé déjà connu, sinon de l'ordre alphabétique.
    Donnees.ecrire('classes', { ...c, tri: 'perso' });
    numeroter(elevesDe(classeId));
  } else {
    Donnees.ecrire('classes', { ...c, tri: 'alpha' }); // l'ordre perso est gardé si on y revient
  }
  rendre();
}

function deplacerEleve(id, delta) {
  const el = Donnees.get('eleves', id);
  const liste = elevesDe(el.classeId);
  const i = liste.findIndex(e => e.id === id), j = i + delta;
  if (j < 0 || j >= liste.length) return;
  [liste[i], liste[j]] = [liste[j], liste[i]];
  numeroter(liste);
  rendreVue();
  // On garde le focus sur la même flèche pour pouvoir enchaîner les déplacements.
  $(`[data-${delta < 0 ? 'monter' : 'descendre'}="${id}"]`)?.focus();
}

// Place en fin de liste pour un élève ajouté (ordre personnalisé).
const prochainOrdre = classeId =>
  Donnees.liste('eleves', e => e.classeId === classeId).reduce((m, e) => Math.max(m, e.ordre ?? -1), -1) + 1;
const evalsDe = classeId => Donnees.liste('evals', e => e.classeId === classeId)
  .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.cree - b.cree);

/* ---------- Périodes de l'année (trimestres / semestres) ----------
   Réglage commun à toutes les classes, enregistré dans le carnet (il suit donc sur la clé).
   Seules les dates de fin sont retenues, en « MM-JJ » : le réglage resservira l'année suivante.
   Une évaluation appartient à une période d'après sa date. */

// (cinq : cinq périodes, proposées dans le carnet École ; dates d'exemple à ajuster aux vacances de la zone.)
const PERIODES_DEFAUT = { type: 'trimestres', trimestres: ['11-30', '02-28'], semestres: ['01-31'], cinq: ['10-16', '12-18', '02-12', '04-09'] };
const reglagePeriodes = () => ({ ...PERIODES_DEFAUT, ...ficheReglage('periodes') }); // (propres à la discipline : reglages.js › idReglage)

// Place d'un jour dans l'année scolaire (août = début) ; le 29 février compte comme le 28.
const rangAnnee = md => {
  const [m, j] = md.split('-').map(Number);
  return ((m + 4) % 12) * 100 + (m === 2 && j === 29 ? 28 : j);
};

const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const jourMois = md => { const [m, j] = md.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS_COURTS[m - 1]}`; };
const lendemain = md => { const d = new Date(`2001-${md}T12:00`); d.setDate(d.getDate() + 1); return d.toLocaleDateString('sv').slice(5); };

// [{ id: 'P1', code: 'T1', fin: '11-30', texte: 'rentrée → 30 nov.' }, …] ; la dernière va jusqu'à la fin de l'année.
function periodesAnnee() {
  const r = reglagePeriodes();
  const fins = r[r.type] || PERIODES_DEFAUT[r.type];
  const lettre = r.type === 'semestres' ? 'S' : r.type === 'cinq' ? 'P' : 'T';
  return [...fins, null].map((fin, k) => ({
    id: 'P' + (k + 1), code: lettre + (k + 1), fin,
    texte: `${k ? jourMois(lendemain(fins[k - 1])) : 'rentrée'} → ${fin ? jourMois(fin) : 'fin d’année'}`,
  }));
}

function periodeDe(date) {
  if (!date) return null;
  const rang = rangAnnee(date.slice(5));
  return periodesAnnee().find(p => !p.fin || rang <= rangAnnee(p.fin)).id;
}

// Période affichée dans l'onglet Notes : 'annee' ou 'P1', 'P2'… (retour à l'année si la période n'existe plus).
const periodeAffichee = () => (periodesAnnee().some(p => p.id === ui.periode) ? ui.periode : 'annee');

async function editerPeriodes() {
  const r = reglagePeriodes();
  // Les dates sont montrées dans l'année scolaire en cours.
  const auj = aujourdhui(), debut = +auj.slice(0, 4) - (+auj.slice(5, 7) < 8 ? 1 : 0);
  const versDate = md => `${+md.slice(0, 2) >= 8 ? debut : debut + 1}-${md}`.replace(/-02-29$/, '-02-28');
  const champ = (type, k) => `<label>Fin ${type === 'cinq' ? 'de la P' : type === 'semestres' ? 'du S' : 'du T'}${k + 1}
    <input type="date" name="${type}-${k}" required value="${versDate(r[type][k])}"></label>`;
  const { d, resultat } = ouvrirModale('Périodes de l’année', `
    <p class="aide">Les évaluations sont rangées dans une période d’après leur date. Réglage commun à toutes les classes.</p>
    <label>Découpage<select name="type">
      <option value="trimestres" ${r.type === 'trimestres' ? 'selected' : ''}>Trimestres</option>
      <option value="semestres" ${r.type === 'semestres' ? 'selected' : ''}>Semestres</option>
      ${avecEcole() || r.type === 'cinq' ? `<option value="cinq" ${r.type === 'cinq' ? 'selected' : ''}>5 périodes</option>` : ''}
    </select></label>
    ${avecEcole() || r.type === 'cinq' ? `<div class="ligne" data-type="cinq">${[0, 1, 2, 3].map(k => champ('cinq', k)).join('')}
      <span class="aide">la P5 va jusqu’à la fin de l’année</span></div>` : ''}
    <div class="ligne" data-type="trimestres">${champ('trimestres', 0)}${champ('trimestres', 1)}
      <span class="aide">le T3 va jusqu’à la fin de l’année</span></div>
    <div class="ligne" data-type="semestres">${champ('semestres', 0)}
      <span class="aide">le S2 va jusqu’à la fin de l’année</span></div>
    <p class="aide">Les dates sont gardées d’une année sur l’autre : il suffit de les ajuster à la rentrée.</p>`,
  boutonsModale('Enregistrer'));
  const selType = $('[name="type"]', d);
  // Seules les dates du découpage choisi sont visibles (et obligatoires).
  const majType = () => d.querySelectorAll('[data-type]').forEach(z => {
    z.hidden = z.dataset.type !== selType.value;
    z.querySelectorAll('input').forEach(i => { i.disabled = z.hidden; });
  });
  selType.addEventListener('change', majType);
  majType();
  const res = await resultat;
  if (res.action !== 'ok') return;
  const type = res.data.type;
  const fins = Object.keys(res.data).filter(k => k.startsWith(type + '-')).map(k => res.data[k].slice(5))
    .sort((a, b) => rangAnnee(a) - rangAnnee(b));
  if (new Set(fins).size < fins.length) return toast('Deux périodes ne peuvent pas finir le même jour.', 'erreur');
  ecrireFicheReglage('periodes', { type, [type]: fins });
  rendre();
}

// Ancien code « NN » (non noté) → « NE ».
function migrerCodes() {
  for (const n of Donnees.liste('notes', n => n.valeur === 'NN')) Donnees.ecrireNote(n.evalId, n.eleveId, 'NE');
}

// Moyenne sur 20, pondérée par les coefficients ; ABS / DISP / NE et les évaluations « non significatives » ne comptent pas.
// Notes facultatives (e.facultatif) : elles ne peuvent que faire monter la moyenne.
//  · 'bonus' : seuls les points au-dessus de 10/20 s'ajoutent (12, 16 + bonus 17 → (12 + 16 + 7) / 2 = 17,5 ; un 8 n'ajoute rien) ;
//  · 'note'  : comptée comme une note, seulement si elle améliore la moyenne (essayées de la meilleure à la moins bonne).
function moyenneEleve(eleveId, evals) {
  let somme = 0, poids = 0;
  const commeNote = [], bonus = [];
  for (const e of evals) {
    const n = nombre(Donnees.note(e.id, eleveId));
    if (n === null || !e.coef || e.nonSignificative) continue; // (note non significative : affichée, pas comptée)
    const sur20 = (n / e.max) * 20;
    if (e.facultatif === 'note') commeNote.push({ sur20, coef: e.coef });
    else if (e.facultatif === 'bonus') bonus.push({ sur20, coef: e.coef });
    else { somme += sur20 * e.coef; poids += e.coef; }
  }
  commeNote.sort((a, b) => b.sur20 - a.sur20);
  for (const f of commeNote) {
    if (poids && (somme + f.sur20 * f.coef) / (poids + f.coef) <= somme / poids) continue; // (elle ferait baisser la moyenne : ignorée)
    somme += f.sur20 * f.coef; poids += f.coef;
  }
  if (!poids) return null; // (un bonus seul, sans autre note, ne fait pas de moyenne)
  const pointsBonus = bonus.reduce((t, b) => t + Math.max(0, b.sur20 - 10) * b.coef, 0);
  return Math.min(20, (somme + pointsBonus) / poids);
}

// Libellé d'une note facultative (fiche élève, export Excel).
const LIBELLES_FACULTATIF = { bonus: 'facultative, comme un bonus', note: 'facultative, si elle améliore la moyenne' };

function moyenneEval(e, eleves) {
  const notes = eleves.map(el => nombre(Donnees.note(e.id, el.id))).filter(n => n !== null);
  return notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : null;
}

/* ---------- Rendu ---------- */

function rendre() {
  appliquerReglages(); // (ne refait rien si aucun réglage n'a changé)
  appliquerModeEleve(); // 🎓 tablette prêtée aux élèves : outils autorisés seulement (outils.js)
  if (!enModeEleve() && !ongletsVisibles().includes(ui.vue)) ui.vue = ongletsVisibles()[0]; // onglet masqué dans les réglages
  rendreClasses();
  document.querySelectorAll('#onglets [data-vue]').forEach(b => b.classList.toggle('actif', b.dataset.vue === ui.vue));
  if (typeof majOnglets === 'function') majOnglets(); // tablette : onglets en rideaux, en bas ou favoris (onglets.js)
  // La barre de codes rapides s'adapte à l'onglet. (Attention : surtout pas « data-vue » sur <body>,
  // sinon chaque clic dans la page serait pris pour un clic sur un onglet.)
  document.body.dataset.onglet = ui.vue;
  rendreVue();
  majPastille();
}

function rendreClasses() {
  const active = classeActive();
  const classes = classesTriees();
  $('#liste-classes').innerHTML = classes.map(c => `
    <li class="${c.id === active?.id ? 'active' : ''}" data-id="${c.id}">
      <button class="classe" data-classe="${c.id}" title="Appui long pour changer l’ordre des classes">
        <span class="classe-nom">${esc(c.nom)}${c.pp ? '<span class="etoile-pp" title="Je suis professeur principal de cette classe" aria-label="professeur principal">⭐</span>' : ''}</span>
        <span class="classe-info">${esc(c.niveau || '')}${c.niveau ? ' · ' : ''}${elevesDe(c.id).length} élèves${c.exemple ? ' · exemple' : ''}</span>
      </button>
      ${c.id === active?.id ? `<button class="modif" data-modif-classe="${c.id}" title="Modifier la classe" aria-label="Modifier la classe">✎</button>` : ''}
    </li>`).join('') || '<li class="aide">Aucune classe</li>';
  $('#astuce-classes').hidden = classes.length < 2;
  // Carnet École : un enseignant, une classe → ni colonne des classes ni bouton ☰ ; la classe se gère dans l'onglet Élèves (style.css).
  document.body.classList.toggle('classes-repliees', typeof avecEcole === 'function' && avecEcole());
  // Carnet École : direction « cahier Seyès » (fond crème, encre bleue, lignage, marge rouge ; style.css, section Carnet École).
  document.documentElement.classList.toggle('carnet-ecole', typeof avecEcole === 'function' && avecEcole());
}

/* ---------- Ordre des classes : appui long, puis glisser ----------
   Un appui bref ouvre la classe ; un glissement rapide fait défiler la liste ;
   un appui long « décolle » la classe, qu'on fait alors glisser à sa nouvelle place. */

const APPUI_LONG = 450; // ms
let glisse = null; // { li, pointeur, x0, y0, minuteur, actif }
let finGlisse = 0;  // pour ignorer le « clic » qui suit le lâcher

function annulerGlisse(remettre = false) {
  if (!glisse) return;
  clearTimeout(glisse.minuteur);
  glisse.li.classList.remove('en-deplacement');
  $('#liste-classes').classList.remove('tri-en-cours');
  glisse = null;
  if (remettre) rendreClasses();
}

$('#liste-classes').addEventListener('pointerdown', e => {
  const li = e.target.closest('li[data-id]');
  if (!li || e.button > 0 || e.target.closest('.modif')) return;
  annulerGlisse();
  glisse = { li, pointeur: e.pointerId, x0: e.clientX, y0: e.clientY, actif: false };
  glisse.minuteur = setTimeout(() => {
    glisse.actif = true;
    li.classList.add('en-deplacement');
    $('#liste-classes').classList.add('tri-en-cours');
    try { li.setPointerCapture(glisse.pointeur); } catch { /* rien à faire */ }
    navigator.vibrate?.(30); // petit retour sur tablette Android
  }, APPUI_LONG);
});

$('#liste-classes').addEventListener('pointermove', e => {
  if (!glisse || e.pointerId !== glisse.pointeur) return;
  if (!glisse.actif) {
    // Le doigt bouge avant la fin de l'appui long : c'est un défilement, pas un déplacement.
    if (Math.hypot(e.clientX - glisse.x0, e.clientY - glisse.y0) > 10) annulerGlisse();
    return;
  }
  // La classe prend la place de celle qui est sous le doigt.
  const liste = $('#liste-classes'), li = glisse.li;
  const autres = [...liste.querySelectorAll('li[data-id]')].filter(x => x !== li);
  const avant = autres.find(x => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
  if (avant) { if (li.nextElementSibling !== avant) liste.insertBefore(li, avant); }
  else if (liste.lastElementChild !== li) liste.append(li);
});

$('#liste-classes').addEventListener('pointerup', e => {
  if (!glisse || e.pointerId !== glisse.pointeur) return;
  if (!glisse.actif) return annulerGlisse();
  finGlisse = Date.now();
  // Nouvel ordre = ordre à l'écran ; on n'écrit que les classes dont la place change.
  [...$('#liste-classes').querySelectorAll('li[data-id]')].forEach((x, k) => {
    const c = Donnees.get('classes', x.dataset.id);
    if (c && c.ordre !== k) Donnees.ecrire('classes', { ...c, ordre: k });
  });
  annulerGlisse(true);
});

$('#liste-classes').addEventListener('pointercancel', () => annulerGlisse(true));
// Pendant le déplacement, le doigt ne doit pas faire défiler la liste.
$('#liste-classes').addEventListener('touchmove', e => { if (glisse?.actif) e.preventDefault(); }, { passive: false });
// Pas de menu « copier / sélectionner » sur l'appui long.
$('#liste-classes').addEventListener('contextmenu', e => { if (e.target.closest('li[data-id]')) e.preventDefault(); });
// Le lâcher n'ouvre pas la classe.
$('#liste-classes').addEventListener('click', e => {
  if (Date.now() - finGlisse < 400) { e.stopPropagation(); e.preventDefault(); }
}, true);

// Même page, même classe : les tableaux redessinés (ex. degré d'un barème touché) gardent leur défilement,
// sinon on revenait aux premières colonnes.
let pageDessinee = '';
function rendreVue() {
  const c = classeActive(), page = ui.vue + '|' + (c?.id || '');
  if (c) justifierAbsencesDispenses(c.id); // (une absence saisie pendant une dispense est aussitôt justifiée)
  const defilements = page === pageDessinee ? [...document.querySelectorAll('#vue .grille-scroll')].map(z => [z.scrollLeft, z.scrollTop]) : [];
  pageDessinee = page;
  dessinerVue(c);
  document.querySelectorAll('#vue .grille-scroll').forEach((z, i) => { if (defilements[i]) [z.scrollLeft, z.scrollTop] = defilements[i]; });
  appliquerRechGrille(false); // (garde la recherche dans la grille après un nouveau dessin)
}

function dessinerVue(c) {
  planifierAscenseur(); // recalculé une fois la vue dessinée
  const v = $('#vue');
  if (ui.vue === 'outils') { v.innerHTML = htmlOutils(c); return; } // (certains outils marchent sans classe)
  if (ui.vue === 'agenda') { v.innerHTML = htmlAgenda(); apresAgenda(); return; } // (toutes les classes : agenda.js)
  if (ui.vue === 'baremes') { v.innerHTML = htmlBaremes(); return; } // (bibliothèque, sans classe : baremes.js)
  if (ui.vue === 'pp') { v.innerHTML = htmlPP(); return; } // (la classe dont on est professeur principal : pp.js)
  if (ui.vue === 'ressources') { v.innerHTML = avecEcole() ? htmlRessources(c) : htmlRessourcesSciences(c); return; } // (idées d'activités et fiches à imprimer : ressources.js (École), ressourcessciences.js (SVT))
  if (!c) {
    v.innerHTML = `
      <div class="vide">
        <h2>Bienvenue dans ton carnet ${esc(profil().nom)}</h2>
        <p>Commence par créer ta première classe.</p>
        <button class="primaire" data-action="ajout-classe">+ Nouvelle classe</button>
        <p class="aide">Tu as déjà un carnet (clé USB, dossier ou Drive) ? <button class="lien" data-action="cle">Récupère-le ici</button>.
          · <button class="lien" data-action="guide">Comment ça marche ?</button>
          · <button class="lien" data-action="reglages">⚙ Personnaliser</button></p>
        ${aClasseExemple() ? '<p class="aide">Envie de voir un carnet déjà rempli ? <button class="lien" data-action="exemple">🎓 Ouvre la classe exemple</button> (élèves inventés).</p>' : ''}
      </div>`;
    return;
  }
  v.innerHTML = (c.exemple && !enModeEleve() ? `<p class="bandeau-exemple">${pictoEcole('chapeau', '🎓')} <span><b>Classe exemple</b> : élèves et résultats inventés, pour voir un carnet rempli.
    Touche à tout (${avecEcole() ? 'notes, appel, cahier journal, livret' : 'notes, appel, fiches bilan, ✍ appréciations'}…), rien n’est grave.</span>
    <button class="lien" data-action="suppr-exemple"${c.id !== ID_CLASSE_EXEMPLE ? ` data-arg="${c.id}"` : ''}>Supprimer la classe exemple</button></p>` : '')
    + (ui.vue === 'eleves' ? htmlEleves(c) : ui.vue === 'appel' ? (avecEcole() ? htmlAppelEcole(c) : htmlAppel(c))
      : ui.vue === 'entrainement' ? (avecEcole() ? htmlJournal(c) : htmlEntrainement(c)) : htmlNotes(c));
  if (ui.vue === 'notes') { majMoyennes(); majBilans(); caleEntete(); }
  if (ui.vue === 'entrainement' && !avecEcole()) { majStatsEnt(); caleEntete(); }
}

// Cellule « élève » des grilles (notes et entraînement) : numéro, nom, badges PAI / BEP / dispense / adapté.
/* ---------- Alerte absences (Notes et Entraînement) ----------
   Jours du trimestre où l'élève est noté absent, blessé ou malade (évaluations et séances réunies ; un même jour
   ne compte qu'une fois ; les dispenses ne comptent pas). Orange dès 2 jours, rouge dès 3.
   Trimestre suivi : celui choisi dans l'onglet Notes, sinon celui d'aujourd'hui (année scolaire en cours). */

const MOTIFS_ALERTE = { ABS: 'Absent', BLE: 'Blessé', MAL: 'Malade' };
const SEUILS_ALERTE = { actif: true, orange: 2, rouge: 3 }; // (réglables : ⚙ Réglages → Notes)
const anneeScolaire = date => +date.slice(0, 4) - (+date.slice(5, 7) < 8 ? 1 : 0);
const periodeAlerte = () => { const v = periodeAffichee(); return v !== 'annee' ? v : periodeDe(aujourdhui()); };

function absencesEleve(el) {
  if (avecEcole()) return absencesEleveEcole(el); // (école : demi-journées de l'appel, ecole.js)
  const p = periodeAlerte(), annee = anneeScolaire(aujourdhui());
  const jours = new Map();
  const noter = (date, code, quoi) => {
    if (!MOTIFS_ALERTE[code] || !date || anneeScolaire(date) !== annee || periodeDe(date) !== p) return;
    if (!jours.has(date)) jours.set(date, []);
    jours.get(date).push({ code, quoi });
  };
  for (const e of evalsDe(el.classeId)) noter(e.date, Donnees.note(e.id, el.id), e.titre);
  for (const s of seancesDe(el.classeId)) for (const code of codesLecon(s.id, el.id)) noter(s.date, code, s.titre); // (motifs cumulés de l'appel)
  const n = jours.size;
  return {
    n, periode: periodesAnnee().find(x => x.id === p),
    niveau: !SEUILS_ALERTE.actif ? '' : n >= SEUILS_ALERTE.rouge ? 'rouge' : n >= SEUILS_ALERTE.orange ? 'orange' : '',
    jours: [...jours].sort(([a], [b]) => a.localeCompare(b)),
  };
}

function badgeAlerte(el, a) {
  if (!a.niveau) return '';
  return ` <button class="alerte-abs ${a.niveau}" data-alerte-abs="${el.id}"
    title="${a.n} jours ${motifsAbsence()} au ${a.periode?.code || 'trimestre'} — toucher pour le détail">${pictoEcole('alerte', '⚠')} ${a.n}</button>`;
}

async function voirAbsences(id) {
  const el = Donnees.get('eleves', id), a = absencesEleve(el);
  ouvrirModale(`Absences — ${el.nom} ${el.prenom}`, `
    <p><b>${a.n} ${a.unite || 'jour'}${a.n > 1 ? 's' : ''}</b> ${motifsAbsence()} au <b>${esc(a.periode?.code || '')}</b>
      <span class="aide">(${esc(a.periode?.texte || '')})</span></p>
    <ul class="liste-absences">${a.jours.map(([date, l]) => `<li><b>${dateCourte(date)}</b> — ${[...new Set(l.map(x => MOTIFS_ALERTE[x.code]))].join(' / ')}
      <span class="aide">· ${esc([...new Set(l.map(x => x.quoi))].join(', '))}</span></li>`).join('')}</ul>
    <p class="aide">Alerte orange dès ${SEUILS_ALERTE.orange} jours, rouge dès ${SEUILS_ALERTE.rouge}, sur le trimestre
      (évaluations et ${motMin('lecons')} réunies, un jour ne compte qu’une fois ; les dispenses ne comptent pas).</p>`,
  '<span class="espace"></span><button type="button" data-fermer class="primaire">Fermer</button>');
}

/* ---------- Alerte oublis de tenue (Notes, Leçons, Appel) ----------
   Leçons du trimestre où l'élève a oublié sa tenue (statut sur toute la leçon, ou sur une case) ; un jour ne compte
   qu'une fois. Même trimestre suivi que l'alerte absences ; seuils à part (⚙ Réglages → Notes). */

const SEUILS_TENUE = { actif: true, orange: 2, rouge: 3 };

function oublisTenue(el) {
  const p = periodeAlerte(), annee = anneeScolaire(aujourdhui());
  const jours = new Map();
  for (const s of seancesDe(el.classeId)) {
    if (!s.date || anneeScolaire(s.date) !== annee || periodeDe(s.date) !== p) continue;
    const enCase = (s.indicateurs || []).some(ind => statutCase(Donnees.note(s.id, el.id, ind.id) || '') === 'TEN');
    if (!codesLecon(s.id, el.id).includes('TEN') && !enCase) continue;
    if (!jours.has(s.date)) jours.set(s.date, []);
    jours.get(s.date).push(s.titre);
  }
  const n = jours.size;
  return {
    n, periode: periodesAnnee().find(x => x.id === p),
    niveau: !SEUILS_TENUE.actif ? '' : n >= SEUILS_TENUE.rouge ? 'rouge' : n >= SEUILS_TENUE.orange ? 'orange' : '',
    jours: [...jours].sort(([a], [b]) => a.localeCompare(b)),
  };
}

function badgeTenue(el, a) {
  if (!a.niveau) return '';
  return ` <button class="alerte-abs alerte-tenue ${a.niveau}" data-alerte-tenue="${el.id}"
    title="${a.n} ${oubliTenue(a.n)} au ${a.periode?.code || 'trimestre'} — toucher pour le détail">${mot('iconeTenue')} ${a.n}</button>`;
}

async function voirOublisTenue(id) {
  const el = Donnees.get('eleves', id), a = oublisTenue(el);
  ouvrirModale(`O${oubliTenue(2).slice(1)} — ${el.nom} ${el.prenom}`, `
    <p><b>${a.n} ${oubliTenue(a.n)}</b> au <b>${esc(a.periode?.code || '')}</b>
      <span class="aide">(${esc(a.periode?.texte || '')})</span></p>
    <ul class="liste-absences">${a.jours.map(([date, l]) => `<li><b>${dateCourte(date)}</b>
      <span class="aide">· ${esc([...new Set(l)].join(', '))}</span></li>`).join('')}</ul>
    <p class="aide">Alerte orange dès ${SEUILS_TENUE.orange} oublis, rouge dès ${SEUILS_TENUE.rouge}, sur le trimestre
      (${motMin('lecons')} et appel ; un jour ne compte qu’une fois). Réglable dans ⚙ Réglages → Notes.</p>`,
  '<span class="espace"></span><button type="button" data-fermer class="primaire">Fermer</button>');
}

// Les badges ⚠ / 👕 ouvrent leur détail, sans ouvrir la fiche d'entraînement ni l'infobulle du nom (capture : passe avant).
document.addEventListener('click', e => {
  const b = e.target.closest('[data-alerte-abs],[data-alerte-tenue]');
  if (!b || b.closest('dialog')) return;
  e.stopPropagation();
  lancer(() => (b.dataset.alerteTenue ? voirOublisTenue(b.dataset.alerteTenue) : voirAbsences(b.dataset.alerteAbs)));
}, true);

function celluleNom(el, i) {
  const alerte = absencesEleve(el), tenue = oublisTenue(el);
  const infos = [
    alerte.niveau ? `${avecEcole() ? 'Alerte :' : '⚠'} ${alerte.n} jours ${motifsAbsence()} au ${alerte.periode?.code}` : '',
    tenue.niveau ? `${mot('iconeTenue')} ${tenue.n} ${oubliTenue(tenue.n)} au ${tenue.periode?.code}` : '',
    aPai(el) ? 'PAI' + (el.paiInfo ? ' : ' + el.paiInfo : '') : '',
    el.bep ? 'BEP' + (el.bepInfo ? ' : ' + el.bepInfo : '') : '',
    el.remarque, statutDispense(el)?.texte,
    el.adapte ? 'Pratique adaptée : ' + (el.adaptation || '(particularités non précisées)') : '',
  ].filter(Boolean).join('\n');
  // Étiquettes regroupées : à la suite du nom sur grand écran, en dessous (et en court) sur tablette.
  const etiquettes = badgeAlerte(el, alerte) + badgeTenue(el, tenue)
    + (aPai(el) ? ` <button class="badge-pai" data-voir-besoin="pai" data-id="${el.id}" title="Voir le PAI">PAI</button>` : '')
    + (el.bep ? ` <button class="badge-bep" data-voir-besoin="bep" data-id="${el.id}" title="Voir le BEP">BEP</button>` : '')
    + badgeDispenseGrille(el)
    + (el.adapte ? ' <span class="badge-adapte-grille" title="Pratique adaptée"><span class="forme-longue">ADAPTÉ</span><span class="forme-courte">AD</span></span>' : '');
  return `<th class="col-nom${alerte.niveau ? ' alerte-' + alerte.niveau : ''}" data-nom-eleve="${el.id}" title="${infosCachees() ? "" : esc(infos)}"><span class="num-eleve">${i + 1}</span>${Trombi.mini(el, 'mini-photo photo-grille')}<span class="nom-eleve">${esc(el.nom)} ${esc(el.prenom)}</span>`
    + (etiquettes ? `<span class="etiquettes-nom">${etiquettes}</span>` : '')
    + '</th>';
}

// Colonnes de moyenne de la grille : une par période + l'année (vue « Année »), ou celle de la période affichée.
function colonnesMoyenne() {
  const vue = periodeAffichee(), periodes = periodesAnnee();
  if (vue !== 'annee') {
    const p = periodes.find(x => x.id === vue);
    return [{ id: p.id, titre: 'Moyenne ' + p.code, info: '/20' }];
  }
  return [...periodes.map(p => ({ id: p.id, titre: p.code, info: p.texte })), { id: 'annee', titre: 'Année', info: '/20' }];
}

const classeAnnee = m => (m.id === 'annee' ? ' moy-annee' : '');
const evalsDeColonne =(evals, colId) => (colId === 'annee' ? evals : evals.filter(e => periodeDe(e.date) === colId));

// (Notes et leçons) Une valeur plus longue que sa colonne l'élargit tout de suite, pendant la frappe.
document.addEventListener('input', e => {
  const i = e.target;
  if (!i.matches?.('.grille input.cellule[size]')) return;
  const n = Math.min(16, i.value.length + 1);
  if (n <= i.size) return;
  i.closest('table').querySelectorAll(`input.cellule[size][data-col="${CSS.escape(i.dataset.col)}"]`).forEach(x => { x.size = n; });
});

/* ---------- Tri des colonnes de la grille de notes ----------
   ▲ / ▼ sous le titre d'une colonne (note, partie, compétence, moyenne) : du plus faible au plus fort, ou l'inverse.
   Toucher à nouveau la flèche active revient à l'ordre de la classe. Les élèves sans valeur (ABS, DISP, case vide…)
   restent en bas. Simple affichage, oublié en changeant de classe. Pendant la saisie, les lignes ne bougent pas :
   l'élève noté se replace au prochain affichage. */
let triNotes = null; // { classeId, col, sens: 1 | -1, ordre: [ids des élèves] }
let figerTriNotes = false;

// col : « note|éval », « part|éval|partie », « comp|éval|attendu » ou « moy|période ».
function valeurTriNotes(col, el) {
  const [type, id, ...reste] = col.split('|'), x = reste.join('|');
  if (type === 'moy') return moyenneEleve(el.id, evalsDeColonne(evalsDe(el.classeId), id));
  const e = Donnees.get('evals', id);
  if (!e) return null;
  if (type === 'part') return nombre(Donnees.note(e.id, el.id, clePartie({ id: x })));
  return nombre(Donnees.note(e.id, el.id, type === 'comp' ? x : undefined));
}

function ordreNotes(c, eleves) {
  if (triNotes?.classeId !== c.id) { triNotes = null; return eleves; }
  if (!figerTriNotes || !triNotes.ordre) {
    const v = new Map(eleves.map(el => [el.id, valeurTriNotes(triNotes.col, el)]));
    triNotes.ordre = [...eleves].sort((a, b) => {
      const x = v.get(a.id), y = v.get(b.id);
      return x === null || y === null ? (x === null) - (y === null) : (x - y) * triNotes.sens;
    }).map(el => el.id);
  }
  const pos = new Map(triNotes.ordre.map((id, i) => [id, i]));
  return [...eleves].sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9));
}

const flechesTri = col => `<span class="tri-col">${[[1, '▲', 'croissant (du plus faible au plus fort)'], [-1, '▼', 'décroissant (du plus fort au plus faible)']]
  .map(([s, f, t]) => `<button type="button"${triNotes?.col === col && triNotes.sens === s ? ' class="actif"' : ''} data-tri-notes="${esc(col)}" data-sens="${s}"
    title="Trier : ordre ${t}" aria-label="Trier : ordre ${t}">${f}</button>`).join('')}</span>`;

// Menu « Plus » de l'onglet Notes (téléphone) : se referme après un choix ou un toucher ailleurs.
document.addEventListener('click', e => {
  const ici = e.target.closest('.menu-plus-notes');
  document.querySelectorAll('.menu-plus-notes[open]').forEach(d => {
    if (d !== ici || e.target.closest('.menu-plus-liste button')) d.open = false;
  });
});

/* ---------- ⚙ Préférences de l'onglet Notes (hors École) ----------
   Un seul bouton regroupe la période affichée, le réglage des trimestres / semestres et la correspondance note → degré.
   Le bouton rappelle la période affichée (elle cache des évaluations : il faut la voir sans ouvrir la fenêtre). */
function boutonPreferencesNotes(vue, periodes) {
  const p = periodes.find(x => x.id === vue);
  return `<button type="button" class="btn-preferences${p ? ' filtre' : ''}" data-preferences-notes
    title="Période affichée, trimestres / semestres${avecEcole() ? '' : ', note → degré'}">${pictoEcole('reglages', '⚙')} Préférences
    <span class="aide">${p ? esc(p.code) : 'Toute l’année'}</span></button>`;
}

function preferencesNotes() {
  const c = classeActive();
  if (!c) return;
  const periodes = periodesAnnee(), vue = periodeAffichee();
  const corps = `
    <label class="pref-ligne">Période affichée
      <select data-pref-periode>
        <option value="annee">Toute l’année</option>
        ${periodes.map(p => `<option value="${p.id}" ${p.id === vue ? 'selected' : ''}>${p.code} (${esc(p.texte)})</option>`).join('')}
      </select></label>
    <div class="pref-boutons">
      <button type="button" data-pref="periodes">${pictoEcole('reglages', '⚙')} Régler les trimestres / semestres</button>
      ${avecEcole() ? '' : `<button type="button" data-pref="note-degre" title="Correspondance note → degré de maîtrise pour cette classe">${pictoEcole('reglages', '⚙')} Note → degré
        <span class="aide">(${seuilsClasse(c).map(fmt).join(' / ')})</span></button>`}
    </div>`;
  const { d } = ouvrirModale('Préférences', corps, '<span class="espace"></span><button type="button" data-fermer>Fermer</button>', 'modale-preferences');
  // Période : la grille change derrière la fenêtre, qui reste ouverte.
  d.addEventListener('change', e => {
    if (!e.target.matches('[data-pref-periode]')) return;
    ui.periode = e.target.value;
    memoriserUi();
    rendreVue();
  });
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-pref]');
    if (!b) return;
    d.fermer();
    lancer(b.dataset.pref === 'periodes' ? editerPeriodes : () => editerClasse(c.id));
  });
}
document.addEventListener('click', e => {
  if (e.target.closest?.('[data-preferences-notes]')) preferencesNotes();
});

/* ---------- ⇅ Importer / exporter (onglet Notes, hors École) ----------
   Un seul bouton : la fenêtre présente les deux sens en deux grandes cartes ; un choix ouvre la fenêtre habituelle,
   qui ramène à la grille des notes une fois fermée. */
async function echangesNotes() {
  const carte = (choix, icone, titre, texte) => `<button type="button" class="carte-echange" data-echange="${choix}">
      <span class="carte-echange-icone" aria-hidden="true">${icone}</span>
      <span class="carte-echange-texte"><b>${titre}</b><span>${texte}</span></span></button>`;
  const corps = `<p class="aide">Que veux-tu faire avec tes notes ?</p>
    <div class="cartes-echange">
      ${carte('importer', pictoEcole('telecharger', '📥'), 'Importer mes notes',
        'Récupère tes notes depuis <b>École Directe</b> ou <b>Pronote</b> (fichier Excel, CSV ou texte). Tu peux aussi exporter le carnet en Excel.')}
      ${carte('reporter', '📋', 'Reporter mes notes sur École Directe',
        'Copie les notes d’une évaluation pour les coller dans École Directe avec l’extension Passerelle. Rien n’est envoyé par l’appli.')}
    </div>`;
  const { d, resultat } = ouvrirModale('Importer / exporter', corps, '<span class="espace"></span><button type="button" data-fermer>Annuler</button>', 'modale-echanges');
  let choix = '';
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-echange]');
    if (b) { choix = b.dataset.echange; d.fermer(); }
  });
  await resultat;
  if (choix === 'importer') return echangeExcelNotes();
  if (choix === 'reporter') return versEcoleDirecte();
}

// (capture : passe avant l'ouverture de l'évaluation quand on touche son titre)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tri-notes]');
  if (!b) return;
  e.stopPropagation();
  const col = b.dataset.triNotes, sens = +b.dataset.sens;
  triNotes = triNotes?.col === col && triNotes.sens === sens ? null : { classeId: classeActive().id, col, sens };
  rendreVue();
}, true);

function htmlNotes(c) {
  let eleves = ordreNotes(c, elevesDe(c.id));
  const vue = periodeAffichee(), periodes = periodesAnnee();
  const toutes = evalsDe(c.id);
  let evals = evalsDeColonne(toutes, vue);
  // École : filtres par matière et par niveau ; sans note chiffrée à l'écran, pas de colonnes de moyenne.
  if (avecEcole()) {
    const f = filtresNotesEcole(c, eleves, evals);
    eleves = f.eleves; evals = f.evals;
  }
  const sansNotes = avecEcole() && evals.every(sansNoteEval);
  const colsMoy = sansNotes ? [] : colonnesMoyenne();
  if (!eleves.length && !avecEcole()) {
    return `<div class="vide"><h2>${esc(c.nom)}</h2><p>Pas encore d’élèves dans cette classe.</p>
      <button class="primaire" data-action="vue-eleves">Ajouter des élèves</button></div>`;
  }
  if (!elevesDe(c.id).length) {
    return `<div class="vide"><h2>${esc(c.nom)}</h2><p>Pas encore d’élèves dans cette classe.</p>
      <button class="primaire" data-action="vue-eleves">Ajouter des élèves</button></div>`;
  }
  // Largeur de chaque colonne de notes selon ce qui y est écrit (« 12 », « 15,5 », « ABS »…).
  const taillesNotes = new Map(evals.map(e => [e.id, Math.min(12, Math.max(4, ...eleves.map(el => affichage(Donnees.note(e.id, el.id)).length)) + 1)]));
  // Groupement choisi (bouton « Groupes », groupes.js) : élèves rangés groupe par groupe (le tri par colonne joue dans chaque groupe).
  const sectionsGrp = sectionsGroupes(c, eleves), ordreGrp = sectionsGrp ? sectionsGrp.flatMap(s => s.eleves) : eleves;
  const nbColGrp = evals.reduce((n, e) => n + partiesEval(e).length + (sansNoteEval(e) ? 0 : 1) + competencesEval(e).length, 0) + colsMoy.length;
  const debutsGrp = new Map();
  (sectionsGrp || []).reduce((i, s) => { debutsGrp.set(i, ligneGroupe(s, nbColGrp)); return i + s.eleves.length; }, 0);
  // Boutons secondaires : en ligne sur un grand écran ; sur téléphone, rangés dans « Plus » pour que la grille remonte.
  // (Mêmes boutons écrits deux fois : les data-action suffisent, l'aide prend le premier visible.)
  // (hors École : importer et reporter sur École Directe sont réunis dans un seul bouton, voir echangesNotes)
  const actionsNotes = `${avecEcole() ? `<button data-action="excel-notes" title="Import de toutes ses notes d’École Directe ou de Pronote (l’export Excel des notes est aussi ici)">${pictoEcole('telecharger', '📥')} Importer mes notes</button>`
      : '<button data-action="echanges-notes" title="Importer mes notes depuis École Directe ou Pronote, ou les reporter sur École Directe">⇅ Importer / exporter</button>'}
      ${avecEcole() ? htmlBoutonsEcole(c) : `<button data-action="appreciations" title="Appréciations du trimestre proposées par l’appli, d’après les notes et les ${motMin('lecons')}">✍ Appréciations</button>
      <button data-action="bilan-pp" title="Feuille à remettre au professeur principal quand tu ne peux pas aller au conseil de classe">${iconeEcole('bilanPP')} Bilan pour le PP</button>
      `}<button data-action="statistiques" title="Graphiques de la classe : répartition, évolution, compétences, progression, projet de classe, comparaison avec les classes du même niveau">📊 Statistiques</button>${typeof htmlBoutonsBilansSvt === 'function' ? htmlBoutonsBilansSvt(c) : ''}`;
  return `
    <div class="outils">
      <h2>${esc(c.nom)}</h2>
      <button class="primaire" data-action="ajout-eval">+ Évaluation</button>
      <span class="actions-larges">${actionsNotes}</span>
      <details class="menu-plus-notes"><summary class="bouton" aria-label="Plus d’actions">${iconeEcole('menu')}Plus</summary>
        <div class="menu-plus-liste">${actionsNotes}</div></details>
      ${boutonPreferencesNotes(vue, periodes)}
      ${sansNotes ? '' : `
      <span class="aide aide-saisie">Saisie : note, ou ${aideCodes()} — Entrée = élève suivant</span>`}
      ${avecEcole() ? htmlBoutonReglagesNotesEcole(c) : ''}
    </div>
    ${avecEcole() ? htmlFiltresEcole(c) : ''}
    ${evals.length ? '' : avecEcole() && toutes.length ? '<p class="aide">Aucune évaluation pour ce choix.</p>' : toutes.length
    ? `<p class="aide">Aucune évaluation sur le ${periodes.find(p => p.id === vue).code} — ${toutes.length} sur le reste de l’année (choisis « Toute l’année » pour les voir).</p>`
    : '<p class="aide">Crée une évaluation pour commencer à noter.</p>'}
    ${evals.some(e => competencesEval(e).length) ? `
      <div class="legende-niveaux"><span class="legende-titre">Degrés de maîtrise (toucher une case pour changer, rester appuyé pour choisir, ou taper 1 à 4) :</span>
        ${NIVEAUX_MAITRISE.map(n => `<span class="legende-item" title="${n.nom}"><span class="niveau n${n.v}">${n.v}</span> <span class="legende-nom">${n.nom}</span></span>`).join(' ')}
        <span class="legende-item" title="Degré proposé d’après la note : touche-le pour le changer"><span class="niveau n3 auto">3</span> <span class="legende-nom">pré-rempli d’après la note</span></span></div>` : ''}
    <div class="grille-scroll">
      <table class="grille grille-notes">
        <thead><tr>
          <th class="col-nom" rowspan="2">Élève${champRechercheGrille()}${boutonGroupes(c)}</th>
          ${evals.map(e => {
            const comp = resumeCompetences(e);
            const nb = nbSousColonnes(e);
            return `
            <th class="col-eval${classeCa(e)}" data-eval-entete="${e.id}" ${nb ? (sansNoteEval(e) && nb === 1 ? '' : `colspan="${nb + (sansNoteEval(e) ? 0 : 1)}"`) : 'rowspan="2"'}
              title="${esc(comp.detail ? comp.detail + '\n\n(cliquer pour modifier)' : 'Modifier l’évaluation')}">
              ${e.ca ? `<span class="chip-ca">${e.ca}</span>` : ''}
              <div class="eval-titre">${esc(e.titre)}</div>
              <div class="eval-info">${esc(e.apsa || '')}</div>
              <div class="eval-info">${dateCourte(e.date)}${sansNoteEval(e) ? '' : ` · /${fmt(e.max)}${e.coef !== 1 ? ' · coef ' + fmt(e.coef) : ''}`}</div>
              ${e.nonSignificative ? '<div class="eval-info eval-non-signif" title="Note non significative : affichée entre parenthèses, elle ne compte pas dans la moyenne">non significative</div>' : ''}
              ${!e.nonSignificative && LIBELLES_FACULTATIF[e.facultatif] ? `<div class="eval-info eval-facultative" title="${e.facultatif === 'bonus' ? 'Note facultative, comme un bonus : seuls les points au-dessus de 10/20 s’ajoutent à la moyenne' : 'Note facultative, comme une note : elle ne compte que si elle fait monter la moyenne de l’élève'}">${e.facultatif === 'bonus' ? 'facultative · bonus' : 'facultative · si meilleure'}</div>` : ''}
              ${nb ? '' : flechesTri('note|' + e.id)}
            </th>`;
          }).join('')}
          ${colsMoy.map(m => `<th class="col-moy${classeAnnee(m)}" rowspan="2">${m.titre}<div class="eval-info">${esc(m.info)}</div>${flechesTri('moy|' + m.id)}</th>`).join('')}
        </tr>
        <tr class="entete-comp">
          ${evals.filter(e => nbSousColonnes(e)).map(e => `
            ${partiesEval(e).map(p => `<th class="sous-comp sous-partie${classeCa(e)}" title="${esc((p.groupe ? p.groupe + ' › ' : '') + p.nom)} : sur ${fmt(p.max)} pts${p.source ? '\n' + { perf: 'Tape la performance : les points se calculent', degre: 'Touche le degré (1 à 4) : haut de la fourchette', palier: 'Choisis le palier atteint', case: 'Coche si le critère est rempli' }[p.source.type] : ''}">${esc(resumeTexte(p.nom, 14))}<div class="eval-info">/${fmt(p.max)}</div>${flechesTri(`part|${e.id}|${p.id}`)}</th>`).join('')}
            ${sansNoteEval(e) ? '' : `<th class="sous-note${classeCa(e)}">${partiesEval(e).length ? `Total<div class="eval-info">/${fmt(e.max)}</div>` : 'Note'}${flechesTri('note|' + e.id)}</th>`}
            ${competencesEval(e).map(a => `<th class="sous-comp${classeCa(e)}" title="${esc(a.code + ' : ' + a.texte)}">${esc(a.code)}${flechesTri(`comp|${e.id}|${a.id}`)}</th>`).join('')}`).join('')}
        </tr></thead>
        <tbody>
          ${ordreGrp.map((el, i) => {
            let col = 0;
            return (debutsGrp.get(i) || '') + `<tr>
            ${celluleNom(el, i)}
            ${evals.map(e => {
              if (sansNoteEval(e)) return celluleDegres(e, el, i, () => col++); // (école : degrés seulement)
              const v = Donnees.note(e.id, el.id);
              const ns = e.nonSignificative ? ' non-signif' : ''; // (note non significative : entre parenthèses, hors moyenne)
              const nomEleve = el.nom + ' ' + el.prenom;
              // Case vide un jour où l'élève était dispensé : on le suggère discrètement.
              const suggestion = !v && dispenseLe(el, e.date) ? ' placeholder="disp."' : '';
              // Note décomposée : une case par partie, puis le total (calculé, pas saisi).
              if (partiesEval(e).length && e.bareme) {
                // Évaluation liée à un barème : saisie par type de bloc ; Total calculé (on n'y tape qu'un code : ABS, DISP…).
                const detail = partiesEval(e).map(p => {
                  const brut = Donnees.note(e.id, el.id, cleBrut(p)), pts = Donnees.note(e.id, el.id, clePartie(p));
                  return brut === '' ? '' : `${p.nom} : ${texteBrutBareme(e, p, brut)} → ${affichage(pts) || '–'} pt(s)`;
                }).filter(Boolean).join('\n');
                return partiesEval(e).map((p, k) => celluleBareme(e, el, p, k, i, col++)).join('')
                  + `<td class="total-parties td-total-bareme${ns}"><input class="cellule cellule-total${classeCode(v)}"${ns ? ' placeholder=" "' : ''} value="${esc(affichage(v))}" size="4" data-eval="${e.id}" data-eleve="${el.id}"
                    data-ligne="${i}" data-col="${col++}" autocomplete="off" enterkeyhint="next" title="${esc((detail ? detail + '\n' : '') + `Total sur ${fmt(e.max)} (calculé avec le barème « ${e.bareme.titre} ») — ici, seulement un code : ${lettresCodes()}`)}"
                    aria-label="${esc(nomEleve + ' — ' + e.titre + ' — total')}"></td>`
                  + celluleDegres(e, el, i, () => col++);
              }
              if (partiesEval(e).length) {
                return partiesEval(e).map((p, k) => {
                  const vp = valeurPartie(e, el.id, p);
                  return `<td class="${k ? '' : 'debut-eval' + classeCa(e)}"><input class="cellule cellule-partie${classeCode(vp)}"${k ? '' : suggestion} value="${esc(affichage(vp))}" size="4"
                    data-eval="${e.id}" data-eleve="${el.id}" data-partie="${esc(p.id)}" data-ligne="${i}" data-col="${col++}" inputmode="decimal" autocomplete="off" enterkeyhint="next"
                    aria-label="${esc(nomEleve + ' — ' + e.titre + ' — ' + p.nom + ' (sur ' + fmt(p.max) + ')')}"></td>`;
                }).join('') + `<td class="total-parties${classeCode(v)}${ns}" data-total-parties="${e.id}|${el.id}" title="Total des parties (sur ${fmt(e.max)})">${esc(affichage(v))}</td>`
                + celluleDegres(e, el, i, () => col++);
              }
              return `<td class="debut-eval${classeCa(e)}${ns}"><input class="cellule${classeCode(v)}"${suggestion || (ns ? ' placeholder=" "' : '')} value="${esc(affichage(v))}" size="${taillesNotes.get(e.id)}" data-eval="${e.id}" data-eleve="${el.id}"
                data-ligne="${i}" data-col="${col++}" inputmode="decimal" autocomplete="off" enterkeyhint="next" aria-label="${esc(nomEleve + ' — ' + e.titre)}"></td>
                ${celluleDegres(e, el, i, () => col++)}`;
            }).join('')}
            ${colsMoy.map(m => `<td class="col-moy${classeAnnee(m)}" data-moy-eleve="${el.id}" data-moy-col="${m.id}"></td>`).join('')}
          </tr>`;
          }).join('')}
          ${evals.some(e => competencesEval(e).length) ? `
          <tr class="ligne-repartition">
            <th class="col-nom">Répartition</th>
            ${evals.map(e => `${partiesEval(e).map(() => '<td></td>').join('')}${sansNoteEval(e) ? '' : '<td></td>'}
              ${competencesEval(e).map(a => `<td class="bilan-comp" data-bilan="${e.id}|${esc(a.id)}"></td>`).join('')}`).join('')}
            ${colsMoy.map(m => `<td class="col-moy${classeAnnee(m)}"></td>`).join('')}
          </tr>` : ''}
        </tbody>
        ${sansNotes ? '' : `<tfoot><tr>
          <th class="col-nom">Moyenne de la classe</th>
          ${evals.map(e => `${partiesEval(e).map(p => `<td class="moy-partie" data-moy-partie="${e.id}|${esc(p.id)}"></td>`).join('')}${sansNoteEval(e) ? '' : `<td data-moy-eval="${e.id}"></td>`}
            ${competencesEval(e).map(a => `<td class="bilan-mini" data-bilan-barre="${e.id}|${esc(a.id)}"></td>`).join('')}`).join('')}
          ${colsMoy.map(m => `<td class="col-moy${classeAnnee(m)}" data-moy-classe="${m.id}"></td>`).join('')}
        </tr></tfoot>`}
      </table>
    </div>`;
}

// Colonnes sous l'en-tête d'une évaluation, en plus de la note : parties de la note, compétences.
const nbSousColonnes = e => partiesEval(e).length + competencesEval(e).length;

// Cases des degrés de maîtrise d'un élève sur une évaluation (col() : numéro de colonne suivant, pour le clavier).
function celluleDegres(e, el, i, col) {
  const nomEleve = el.nom + ' ' + el.prenom;
  const code = codeEval(e, el.id); // (ABS, DISP… : montré dans les cases sans degré)
  return competencesEval(e).map(a => {
    const n = Donnees.note(e.id, el.id, a.id);
    const auto = n && Donnees.noteComplete(e.id, el.id, a.id)?.auto;
    const c = !n && CODES[code] ? code : '';
    return `<td class="td-niveau"><button class="niveau${n ? ' n' + n : ''}${auto ? ' auto' : ''}${classeCode(c)}" data-niveau data-eval="${e.id}" data-eleve="${el.id}" data-attendu="${esc(a.id)}"
      data-ligne="${i}" data-col="${col()}" title="${esc(a.code + (n ? ' — ' + nomNiveau(n) + (auto ? ' (pré-rempli d’après la note)' : '') : c ? ' — ' + CODES[c] : ' — non évalué'))}"
      aria-label="${esc(nomEleve + ' — ' + a.code + ' — ' + (n ? nomNiveau(n) : c ? CODES[c] : 'non évalué'))}">${n || c}</button></td>`;
  }).join('');
}

// École : évaluation en degrés seulement, sans colonne de note (il lui faut au moins une compétence).
const sansNoteEval = e => !!e.sansNote && competencesEval(e).length > 0;

// Couleur du champ d'apprentissage (CA1 rouge, CA2 vert, CA3 violet, CA4 bleu, CA5 orange).
const classeCa = e => (e.ca ? ' ca-' + e.ca : '');

/* ---------- Degrés de maîtrise des compétences ---------- */

const NIVEAUX_MAITRISE = [
  { v: '1', nom: 'Maîtrise insuffisante' },
  { v: '2', nom: 'Maîtrise fragile' },
  { v: '3', nom: 'Maîtrise satisfaisante' },
  { v: '4', nom: 'Très bonne maîtrise' },
];
const nomNiveau = v => NIVEAUX_MAITRISE.find(n => n.v === v)?.nom || '';

// Compétences d'une évaluation : attendus cochés + compétences libres (une par ligne).
function competencesEval(e) {
  const officielles = (e.competences || []).map(REFERENTIEL.attendu).filter(Boolean);
  const libres = (e.competencesLibres || '').split('\n').map(s => s.trim()).filter(Boolean)
    .map((t, i) => ({ id: 'libre:' + t, code: '+' + (i + 1), texte: t }));
  return [...officielles, ...libres];
}

// Changement à la main : le degré devient « choisi par le prof » (la note ne l'écrasera plus).
function changerNiveau(bouton, valeur) {
  const { eval: evalId, eleve, attendu } = bouton.dataset;
  const avant = Donnees.note(evalId, eleve, attendu);
  if (valeur === undefined) valeur = avant === '4' ? '' : String(+avant + 1); // vide → 1 → 2 → 3 → 4 → vide
  if (valeur !== avant || Donnees.noteComplete(evalId, eleve, attendu)?.auto) Donnees.ecrireNote(evalId, eleve, valeur, attendu);
  // École (degrés seulement, pas de case de note) : un degré posé enlève le code (ABS…) affiché dans les cases.
  const ev = Donnees.get('evals', evalId);
  if (valeur && ev && sansNoteEval(ev) && codeEval(ev, eleve)) { Donnees.ecrireNote(evalId, eleve, ''); return rafraichirNotes(bouton); }
  afficherNiveau(bouton, valeur, false);
  majBilans();
}

// Appui long sur une case de degré (Notes) : code (ABS, DISP…) pour toute l'évaluation, comme tapé dans la case de note ;
// code vide = « Vide » : la case est vidée et le code de l'évaluation enlevé.
function poserCodeCaseNotes(bouton, code) {
  const ev = Donnees.get('evals', bouton.dataset.eval), eleveId = bouton.dataset.eleve;
  if (!ev) return;
  if (bouton.dataset.degreBareme !== undefined && !code) return saisieBoutonBareme(bouton, '');
  if (code) {
    if (ev.bareme) effacerParties(ev, eleveId);
    if (bouton.dataset.attendu !== undefined && Donnees.note(ev.id, eleveId, bouton.dataset.attendu)) Donnees.ecrireNote(ev.id, eleveId, '', bouton.dataset.attendu);
    if (Donnees.note(ev.id, eleveId) !== code) Donnees.ecrireNote(ev.id, eleveId, code);
    preremplirDegres(ev, eleveId); // (les degrés pré-remplis d'après la note s'en vont)
  } else {
    // (Vidée à la main : la case n'est plus pré-remplie d'après la note, comme avec la touche 0.)
    if (Donnees.note(ev.id, eleveId, bouton.dataset.attendu) || Donnees.noteComplete(ev.id, eleveId, bouton.dataset.attendu)?.auto) Donnees.ecrireNote(ev.id, eleveId, '', bouton.dataset.attendu);
    if (codeEval(ev, eleveId)) Donnees.ecrireNote(ev.id, eleveId, '');
  }
  majMoyennes();
  rafraichirNotes(bouton);
}

function afficherNiveau(bouton, valeur, auto) {
  bouton.className = 'niveau' + (valeur ? ' n' + valeur : '') + (valeur && auto ? ' auto' : '');
  bouton.textContent = valeur;
  const code = bouton.title.split(' — ')[0];
  bouton.title = code + ' — ' + (valeur ? nomNiveau(valeur) + (auto ? ' (pré-rempli d’après la note)' : '') : 'non évalué');
}

/* ---------- Pré-remplissage des degrés d'après la note ---------- */

const SEUILS_DEFAUT = [10, 14, 18]; // sur 20 : degré 2 dès 10, degré 3 dès 14 (= 7/10), degré 4 dès 18
const ANCIENS_SEUILS_DEFAUT = '10,15,18'; // défaut de la v0.10.0, remplacé automatiquement

// Les évaluations restées sur l'ancien défaut passent au nouveau, et leurs degrés pré-remplis sont recalculés.
// Seuils de la classe (réglés dans la fiche de la classe), sinon ceux par défaut (⚙ Réglages → Notes).
const seuilsClasse = c => c?.seuils || seuilsDefaut();
const memesSeuils = (a, b) => String(a) === String(b);

function migrerSeuils() {
  // Évaluations restées sur les seuils par défaut : elles suivent désormais ceux de leur classe.
  for (const e of Donnees.liste('evals', ev => ev.seuils && memesSeuils(ev.seuils, SEUILS_DEFAUT))) {
    const { seuils, ...reste } = e;
    Donnees.ecrire('evals', reste);
  }
  if (String(ui.seuils) === ANCIENS_SEUILS_DEFAUT) { ui.seuils = SEUILS_DEFAUT; memoriserUi(); }
  for (const e of Donnees.liste('evals', ev => String(ev.seuils) === ANCIENS_SEUILS_DEFAUT)) {
    const maj = Donnees.ecrire('evals', { ...e, seuils: SEUILS_DEFAUT });
    for (const el of elevesDe(e.classeId)) preremplirDegres(maj, el.id);
  }
}

// Seuils exprimés dans le barème de l'évaluation (ex. sur 10 : 5 / 7 / 9).
const seuilsDansBareme = (seuils, max) =>
  max && max !== 20 ? `soit ${seuils.map(s => fmt((s * max) / 20)).join(' / ')} sur ${fmt(max)}` : '';

function degreDepuisNote(e, valeur) {
  const n = nombre(valeur);
  if (n === null) return ''; // pas de note (ou ABS / DISP / NE) : pas de degré
  const sur20 = (n / e.max) * 20;
  const [s2, s3, s4] = e.seuils || seuilsClasse(Donnees.get('classes', e.classeId));
  return sur20 >= s4 ? '4' : sur20 >= s3 ? '3' : sur20 >= s2 ? '2' : '1';
}

// Remplit les degrés vides (ou déjà pré-remplis) ; ne touche jamais un degré choisi à la main.
function preremplirDegres(e, eleveId) {
  if (e.preremplir === false) return;
  const degre = degreDepuisNote(e, Donnees.note(e.id, eleveId));
  for (const a of competencesEval(e)) {
    const n = Donnees.noteComplete(e.id, eleveId, a.id);
    if (n?.valeur && !n.auto) continue;
    if ((n?.valeur || '') === degre) continue;
    Donnees.ecrireNote(e.id, eleveId, degre, a.id, degre ? { auto: true } : {});
    const bouton = $(`[data-niveau][data-eval="${e.id}"][data-eleve="${eleveId}"][data-attendu="${CSS.escape(a.id)}"]`);
    if (bouton) afficherNiveau(bouton, degre, true);
  }
}

// Pied de colonne : répartition des élèves évalués par degré (barre de couleur + pourcentages).
function majBilans() {
  const c = classeActive();
  if (!c) return;
  const eleves = elevesDe(c.id);
  document.querySelectorAll('[data-bilan]').forEach(td => {
    const sep = td.dataset.bilan.indexOf('|');
    const evalId = td.dataset.bilan.slice(0, sep), attendu = td.dataset.bilan.slice(sep + 1);
    const niveaux = eleves.map(el => Donnees.note(evalId, el.id, attendu)).filter(Boolean);
    td.replaceChildren();
    if (!niveaux.length) { td.textContent = '–'; td.title = ''; return; }
    const total = niveaux.length;
    const barre = document.createElement('div');
    barre.className = 'barre-rep';
    const lignes = document.createElement('div');
    lignes.className = 'lignes-rep';
    const detail = [];
    for (const { v, nom } of NIVEAUX_MAITRISE) {
      const nb = niveaux.filter(n => n === v).length;
      const pct = Math.round((nb / total) * 100);
      if (nb) {
        const part = document.createElement('span');
        part.className = 'n' + v;
        part.style.width = (nb / total) * 100 + '%'; // style posé par script : autorisé par le verrou de sécurité
        barre.append(part);
      }
      const ligne = document.createElement('div');
      ligne.className = 'ligne-rep' + (nb ? '' : ' rep-zero'); // (pas « vide » : classe déjà prise par les écrans d'accueil)
      ligne.innerHTML = `<span class="pastille-rep n${v}">${v}</span>${pct}%`;
      lignes.append(ligne);
      detail.push(`${v} – ${nom} : ${nb} élève${nb > 1 ? 's' : ''} (${pct} %)`);
    }
    td.append(barre, lignes);
    td.title = `${detail.join('\n')}\nSur ${total} élève${total > 1 ? 's' : ''} évalué${total > 1 ? 's' : ''}`;
    // Ligne « Moyenne de la classe » (collée en bas) : seulement la barre, pour ne pas cacher la grille.
    const mini = document.querySelector(`[data-bilan-barre="${CSS.escape(td.dataset.bilan)}"]`);
    if (mini) { mini.replaceChildren(barre.cloneNode(true)); mini.title = td.title; }
  });
  // Colonnes encore sans degré : barre vide
  document.querySelectorAll('[data-bilan-barre]').forEach(mini => {
    if (!document.querySelector(`[data-bilan="${CSS.escape(mini.dataset.bilanBarre)}"] .barre-rep`)) { mini.replaceChildren(); mini.title = ''; }
  });
}

// La 2e ligne d'en-tête (codes des compétences) reste collée sous la 1re lors du défilement.
function caleEntete() {
  const ligne1 = $('.grille thead tr');
  if (ligne1) $('.grille').style.setProperty('--haut-entete', ligne1.getBoundingClientRect().height + 'px');
}

function majMoyennes() {
  const c = classeActive();
  if (!c) return;
  const eleves = elevesDe(c.id), evals = evalsDe(c.id);
  for (const col of colonnesMoyenne()) {
    const evalsCol = evalsDeColonne(evals, col.id), moyennes = [];
    for (const el of eleves) {
      const m = moyenneEleve(el.id, evalsCol);
      if (m !== null) moyennes.push(m);
      const td = $(`[data-moy-eleve="${el.id}"][data-moy-col="${col.id}"]`);
      if (td) td.textContent = fmt(m);
    }
    const tdClasse = $(`[data-moy-classe="${col.id}"]`);
    if (tdClasse) tdClasse.textContent = fmt(moyennes.length ? moyennes.reduce((a, b) => a + b, 0) / moyennes.length : null);
  }
  for (const e of evals) {
    const td = $(`[data-moy-eval="${e.id}"]`);
    if (td) td.textContent = fmt(moyenneEval(e, eleves));
    for (const p of partiesEval(e)) {
      const tdP = $(`[data-moy-partie="${e.id}|${CSS.escape(p.id)}"]`);
      const notes = eleves.map(el => nombre(Donnees.note(e.id, el.id, clePartie(p)))).filter(n => n !== null);
      if (tdP) { tdP.textContent = fmt(notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : null); tdP.title = `Moyenne de la classe : ${p.nom} (sur ${fmt(p.max)})`; }
    }
  }
}

function htmlEleves(c) {
  const eleves = elevesDe(c.id);
  const optionsSexe = s => [['', '—'], ['F', 'F'], ['G', 'G']]
    .map(([v, l]) => `<option value="${v}" ${s === v ? 'selected' : ''}>${l}</option>`).join('');
  const enCours = eleves.filter(el => ['encours', 'bientot'].includes(statutDispense(el)?.code)).length;
  const adaptes = eleves.filter(el => el.adapte).length;
  const optionsAmenagement = el => [['', '—'], ['dispense', 'Dispensé'], ['adapte', 'Adapté']]
    .map(([v, l]) => `<option value="${v}" ${amenagement(el) === v ? 'selected' : ''}>${l}</option>`).join('');
  // Colonne « Dispense / adapté » : en EPS ; ailleurs seulement si un élève de la classe en a une (données gardées).
  const avecDisp = codeDeLaDiscipline('DISP') || eleves.some(el => el.dispense || el.adapte);
  const aideRem = mot('remarquesAide');
  // 👀 Consulter (par défaut) : cartes et bandeau de la classe (eleves.js) ; ✎ Modifier la liste : le tableau ci-dessous.
  if (eleves.length && typeof htmlConsulterEleves === 'function' && modeEleves() === 'consulter') {
    return `
    <div class="outils">
      <h2>${esc(c.nom)}</h2>
      ${htmlModeEleves()}
      ${avecEcole() ? htmlClasseEcole(c) : ''}
    </div>
    ${htmlConsulterEleves(c, eleves)}`;
  }
  return `
    <div class="outils">
      <h2>${esc(c.nom)}</h2>
      ${eleves.length && typeof htmlModeEleves === 'function' ? htmlModeEleves() : ''}
      <button class="primaire" data-action="ajout-eleve">+ Élève</button>
      <button data-action="coller-liste" title="Coller une liste copiée depuis Pronote ou un tableur">📋 Coller une liste</button>
      <button data-action="import-ed" title="Créer ou compléter les fiches à partir de la liste de classe exportée d’École Directe ou de Pronote (.xlsx, .csv, .xml)">${avecEcole() ? `${iconeEcole('telecharger')}Importer une liste` : "📥 École Directe / Pronote"}</button>
      <button data-action="trombi" title="Photos des élèves : importer le trombinoscope de la classe (PDF ou image)">📷 Trombinoscope</button>
      <label class="choix-tri">Ordre
        <select data-tri-classe="${c.id}">
          <option value="alpha" ${c.tri !== 'perso' ? 'selected' : ''}>Alphabétique</option>
          <option value="perso" ${c.tri === 'perso' ? 'selected' : ''}>Personnalisé</option>
        </select></label>
      <span class="aide">${eleves.length} élève${eleves.length > 1 ? 's' : ''}<span class="info-sensible">${enCours ? ` · ${enCours} dispense${enCours > 1 ? 's' : ''} en cours` : ''}${adaptes ? ` · ${adaptes} adapté${adaptes > 1 ? 's' : ''}` : ''}</span></span>
      ${avecEcole() ? htmlClasseEcole(c) : ''}
    </div>
    ${eleves.length ? `
      <div class="carte"><table class="tableau-eleves">
        <thead><tr><th class="c-num">N°</th><th>Nom</th><th>Prénom</th><th class="c-sexe">Sexe</th><th class="info-sensible">PAI</th><th class="info-sensible" title="Besoin éducatif particulier">BEP</th>${avecDisp ? '<th class="info-sensible">Dispense / adapté</th>' : ''}<th class="info-sensible" title="${esc(aideRem[0].toUpperCase() + aideRem.slice(1))}">Remarques</th><th></th></tr></thead>
        <tbody>${eleves.map((el, i) => {
          const s = statutDispense(el);
          return `
          <tr data-eleve="${el.id}">
            <td class="c-num" title="Élève n°${i + 1} sur ${eleves.length}">${i + 1}${c.tri === 'perso' ? `
              <span class="deplacer">
                <button data-monter="${el.id}" ${i === 0 ? 'disabled' : ''} title="Monter" aria-label="Monter ${esc(el.nom)}">▲</button>
                <button data-descendre="${el.id}" ${i === eleves.length - 1 ? 'disabled' : ''} title="Descendre" aria-label="Descendre ${esc(el.nom)}">▼</button>
              </span>` : ''}</td>
            <td class="c-nom" data-label="Nom">${el.photo ? `<div class="nom-photo"><button class="photo-eleve" data-photo-eleve="${el.id}" title="Trombinoscope" aria-label="Photo de ${esc(el.nom)}">${Trombi.mini(el)}</button>` : ''}<input data-champ="nom" class="majuscules" value="${esc(el.nom)}" aria-label="Nom" autocapitalize="characters">${el.photo ? '</div>' : ''}</td>
            <td class="c-prenom" data-label="Prénom"><input data-champ="prenom" value="${esc(el.prenom)}" aria-label="Prénom"></td>
            <td class="c-sexe" data-label="Sexe"><select data-champ="sexe" aria-label="Sexe">${optionsSexe(el.sexe || '')}</select></td>
            <td class="case-pai" data-label="PAI">${boutonBesoin(el, 'pai')}</td>
            <td class="case-bep" data-label="BEP">${boutonBesoin(el, 'bep')}</td>
            ${avecDisp ? `<td class="case-disp" data-label="Dispense / adapté">
              <div class="ligne-disp">
                <span class="logo-disp ${amenagement(el)}" title="Dispense ou pratique adaptée">${iconeEcole('sante')}<span class="forme-courte">Dispense</span></span>
                <select data-champ="amenagement" class="choix-amenagement ${amenagement(el)}" aria-label="Dispense ou pratique adaptée">${optionsAmenagement(el)}</select>
                ${el.adapte ? `
                  <button class="badge-adapte${el.adaptation ? '' : ' sans-detail'}" data-editer-adaptation="${el.id}"
                    title="${esc(el.adaptation || 'Aucune particularité saisie')} — cliquer pour voir ou modifier">${el.adaptation ? '✎ Détails' : '+ Détails'}</button>` : ''}
                ${el.dispense && !datesDispenseOuvertes(el) ? `
                  <button class="badge-disp ${s.code}" data-editer-dispense="${el.id}"
                    title="Du ${esc(el.dispDebut ? dateCourte(el.dispDebut) : '?')} au ${esc(dateCourte(el.dispFin))} — cliquer pour modifier les dates">${esc(s.texte)} ✎</button>
                  ${s.code === 'finie' ? `<button class="lien" data-nouvelle-dispense="${el.id}" title="La dispense terminée reste dans l’historique (fiche bilan)">+ Nouvelle dispense</button>` : ''}` : ''}
              </div>
              ${(el.dispensesPassees || []).length ? `<span class="aide">${el.dispensesPassees.length} ancienne${el.dispensesPassees.length > 1 ? 's' : ''} : ${el.dispensesPassees.map(d => `${esc(dateCourte(d.debut))} → ${esc(dateCourte(d.fin))}${boutonJustifAncien(el, d)}`).join(', ')}</span>` : ''}
              ${el.dispense && datesDispenseOuvertes(el) ? `
                <div class="dates-disp">
                  <label>du <input type="date" data-champ="dispDebut" value="${esc(el.dispDebut || '')}" aria-label="Début de la dispense"></label>
                  <label>au <input type="date" data-champ="dispFin" value="${esc(el.dispFin || '')}" aria-label="Fin de la dispense"></label>
                  ${el.dispFin ? `<button class="replier-disp" data-replier-dispense="${el.id}">OK</button>` : ''}
                </div>
                <span class="badge-disp ${s.code}">${esc(s.texte)}</span>` : ''}
              ${el.dispense ? htmlJustifDispense(el) : ''}
            </td>` : ''}
            <td class="c-rem" data-label="Remarques"><input data-champ="remarque" value="${esc(el.remarque || '')}" aria-label="Remarques" placeholder="${esc(aideRem)}"></td>
            <td class="c-suppr">${ListeClasse.aDesInfos(el) ? `<button class="icone-petit" data-contacts="${el.id}" title="Naissance, dispositifs, responsables" aria-label="Fiche de ${esc(el.nom)}">📇</button>` : ''}<button class="icone-petit" data-supprimer-eleve="${el.id}" title="Supprimer l’élève" aria-label="Supprimer l’élève">🗑</button></td>
          </tr>`;
        }).join('')}
        </tbody>
      </table></div>`
    : `<div class="vide"><p>Aucun élève pour l’instant.</p>
        <p class="aide">Astuce : ${avecEcole() ? "« 📥 Importer une liste » avec la liste exportée d’ONDE, d’École Directe ou d’un tableur (.xlsx, .csv ou .xml), ou copie-la, puis « Coller une liste »" : "« 📥 École Directe / Pronote » avec la liste de classe exportée (.xlsx, .csv ou .xml), ou copie la liste depuis Pronote ou un tableur, puis « Coller une liste »"}.</p></div>`}`;
}

/* ---------- ↶ Retour en arrière / ↷ retour vers l'avant (boutons à côté d'« Enregistrer »,
   ou Ctrl+Z / Ctrl+Y hors d'un champ de saisie) ---------- */
function majBoutonAnnuler() {
  const b = $('#btn-annuler'), r = $('#btn-refaire');
  if (!b || !r) return;
  b.disabled = !Donnees.peutAnnuler();
  b.title = b.disabled ? 'Rien à annuler pour l’instant' : 'Revenir en arrière : annule la dernière modification (Ctrl+Z)';
  r.disabled = !Donnees.peutRefaire();
  r.title = r.disabled ? 'Rien à refaire pour l’instant' : 'Retour vers l’avant : refait ce qui vient d’être annulé (Ctrl+Y)';
}
function retourArriere() {
  const n = Donnees.annuler();
  majBoutonAnnuler();
  if (!n) return toast('Rien à annuler.');
  rendre();
  toast('↶ Dernière modification annulée.');
}
function retourAvant() {
  const n = Donnees.refaire();
  majBoutonAnnuler();
  if (!n) return toast('Rien à refaire.');
  rendre();
  toast('↷ Modification refaite.');
}
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase(), avant = k === 'y' || (k === 'z' && e.shiftKey); // (Ctrl+Maj+Z : refaire aussi)
  if (k !== 'z' && k !== 'y') return;
  // Dans un champ de saisie, ces raccourcis gardent leur rôle habituel (le texte tapé) ; pas pendant une fenêtre ouverte.
  if (e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]') || enModeEleve()) return;
  e.preventDefault();
  if (avant) retourAvant(); else retourArriere();
});

function majPastille() {
  // Un seul bouton « Enregistrer » : sa couleur et son texte indiquent l'état ; son icône, l'endroit choisi
  // sur cet appareil (clé, dossier, Drive : enregistrement.js).
  const m = Donnees.meta(), x = destEnr();
  const [etat, texte, info] =
    etatAuto === 'encours' || actionCleEnCours ? ['encours', 'Enregistrement…', `Enregistrement ${x.sur} en cours`]
    : aDeplacerTablette() && m.modifieLe <= m.dernierEnvoi ? ['attente', 'À déplacer', `Le fichier est dans Téléchargements : déplace-le ${x.sur}, puis dis-le dans le menu Enregistrer`]
    : !m.dernierEnvoi ?['jamais', 'Enregistrer', `Ce carnet n’est encore que dans ce navigateur — cliquer pour l’enregistrer (${ui.destination ? x.nom : 'clé, dossier ou Drive'}) ou récupérer un carnet`]
    : m.modifieLe <= m.dernierEnvoi ? ['ok', 'Enregistré', `Tout est enregistré ${x.sur} — dernier enregistrement : ` + dateHeure(m.dernierEnvoi)]
    : etatAuto === 'erreur' ? ['erreur', x.introuvable, `Enregistrement impossible : ${x.verifier}, puis clique ici`]
    : ['attente', 'Enregistrer', `Des modifications ne sont pas encore enregistrées ${x.sur} — cliquer pour enregistrer`];
  const b = $('#btn-sauver');
  b.className = 'sauver etat-' + etat + (etat === 'attente' && (!Cle.accesDirect || tabletteDossier()) ? ' rappel' : '');
  b.title = info;
  // (Carnet École : l'icône au trait du jeu d'ecole.js, quel que soit l'endroit choisi.)
  if (typeof avecEcole === 'function' && avecEcole()) $('.sauver-icone', b).innerHTML = iconeEcole('enregistrer');
  else $('.sauver-icone', b).textContent = etat === 'ok' || !ui.destination ? '💾' : x.icone;
  $('#etat-cle').textContent = texte;
  // Heure du dernier enregistrement, à côté de « Enregistré » (cachée sur tablette en portrait, faute de place).
  $('#etat-cle').insertAdjacentHTML('beforeend', etat === 'ok'
    ? `<span class="etat-heure"> · ${esc(quandCourt(m.dernierEnvoi).replace(/^auj\. /, ''))}</span>` : '');
}

/* ---------- Tablette : rappel d'enregistrer sur la clé ----------
   Sur tablette, rien ne part tout seul sur la clé, et le navigateur ne laisse pas toujours retenir la fermeture.
   Tant que des modifications n'y sont pas, le bouton 🔑 reste orange et clignote doucement ;
   au lancement et à chaque retour dans l'appli, un petit message le rappelle en plus. */

const aEnregistrer = () => { const m = Donnees.meta(); return m.modifieLe > m.dernierEnvoi; };
// Android : dernier fichier téléchargé, pas encore déplacé sur la clé / le Drive (exporterTablette).
const aDeplacerTablette = () => !Cle.accesDirect && !!ui.aDeplacer && ui.destination !== 'dossier';

// Modifications faites sur cet appareil depuis le dernier envoi (Donnees.enAttente), en clair :
// « 3 nouveaux élèves, 18 notes, 1 leçon modifiée, 2 supprimés ».
function texteChangements(ch) {
  const pl = (n, s, p) => `${n} ${n > 1 ? p : s}`;
  const NOMS = {
    classes: ['classe', 'classes', 'f'], eleves: ['élève', 'élèves', 'm'], evals: ['évaluation', 'évaluations', 'f'],
    seances: [motMin('lecon'), motMin('lecons'), 'f'], documents: ['document joint', 'documents joints', 'm'],
    suivis: ['observation', 'observations', 'f'], agenda: ['élément d’agenda', 'éléments d’agenda', 'm'], reglages: ['réglage', 'réglages', 'm'],
    baremes: ['barème', 'barèmes', 'm'], modeles: ['modèle de séance', 'modèles de séance', 'm'],
  };
  const parts = [];
  let supprimes = 0;
  for (const col of ['classes', 'eleves', 'notes', 'evals', 'seances', 'suivis', 'documents', 'agenda', 'baremes', 'modeles', 'reglages']) {
    const r = ch?.[col];
    if (!r) continue;
    supprimes += r.s;
    if (col === 'notes') { if (r.n + r.m) parts.push(pl(r.n + r.m, 'note ou degré', 'notes ou degrés')); continue; }
    const [s, p, g] = NOMS[col], e = g === 'f' ? 'e' : '';
    if (r.n) parts.push(`${r.n} ${r.n > 1 ? `nouve${g === 'f' ? 'lles' : 'aux'} ${p}` : `nouve${g === 'f' ? 'lle' : 'au'} ${s}`}`);
    if (r.m) parts.push(`${pl(r.m, s, p)} modifié${e}${r.m > 1 ? 's' : ''}`);
  }
  if (supprimes) parts.push(pl(supprimes, 'élément supprimé', 'éléments supprimés'));
  return parts.join(', ');
}

const JOURS_RAPPEL = 7; // (tous appareils) pas enregistré ailleurs depuis une semaine : on le rappelle
const JOURS_COPIE_AILLEURS = 30; // tablette qui n'enregistre que sur elle-même : une copie sur clé / Drive par mois
function rappelerCle() {
  if (enModeEleve()) return;
  if (!Cle.accesDirect && ui.destination === 'dossier' && Donnees.meta().dernierEnvoi && classesTriees().some(c => !c.exemple)
    && Date.now() - (ui.copieAilleurs || Donnees.meta().dernierEnvoi) > JOURS_COPIE_AILLEURS * 86400000) {
    return notifAuto('📦 Ton carnet n’est que sur cette tablette : fais une copie sur ta clé ou ton Drive (Enregistrer › Aide et dépannage › Copie de secours).');
  }
  if (aDeplacerTablette() && !aEnregistrer()) {
    return notifAuto(`📥 Ton dernier fichier est encore dans Téléchargements : déplace-le ${destEnr().sur} (menu Enregistrer).`);
  }
  if (!aEnregistrer()) return;
  const m = Donnees.meta(), x = destEnr();
  const jours = m.dernierEnvoi ? Math.floor((Date.now() - m.dernierEnvoi) / 86400000) : null;
  if (!Cle.accesDirect || tabletteDossier()) notifAuto(`${x.icone} Pense à enregistrer ${x.sur} : bouton « Enregistrer » en haut.`);
  else if (jours !== null && jours >= JOURS_RAPPEL) notifAuto(`${x.icone} Rien enregistré ${x.sur} depuis ${jours} jours : bouton « Enregistrer » en haut.`);
  else if (jours === null && classesTriees().some(c => !c.exemple)) notifAuto('💾 Ton carnet n’est que dans ce navigateur : bouton « Enregistrer » en haut.');
}

// Petite notification discrète en bas de l'écran (ne vole pas le focus de la saisie).
function notifAuto(message, erreur = false) {
  const n = $('#notif-auto');
  n.textContent = message;
  n.classList.toggle('erreur', erreur);
  n.hidden = false;
  clearTimeout(notifAuto.minuteur);
  notifAuto.minuteur = setTimeout(() => { n.hidden = true; }, erreur ? 6000 : Math.max(2500, message.length * 55)); // (long message : le temps de le lire)
}

/* ---------- Ascenseur (écran tactile) ----------
   Sur tablette, le navigateur cache les barres de défilement : un curseur fin, collé au bord droit,
   permet de parcourir d'un geste une longue liste d'élèves ou une grande grille. Sur ordinateur,
   la barre de défilement habituelle suffit. */

const ascenseurPossible = () => matchMedia('(pointer: coarse)').matches;

// Fenêtre ouverte au premier plan (la dernière ouverte), s'il y en a une.
const modaleOuverte = () => [...document.querySelectorAll('dialog.modale[open]')].pop() || null;

// Ce qui défile en hauteur : la fenêtre ouverte, sinon la grille (Notes, Entraînement) si elle déborde, sinon la page.
function zoneDefilement() {
  const m = modaleOuverte();
  if (m) return m;
  const g = $('#vue .grille-scroll');
  return g && g.scrollHeight > g.clientHeight + 1 ? g : $('#vue');
}

// Une fenêtre s'affiche au-dessus de tout : l'ascenseur doit y entrer pour rester visible et utilisable.
const suiviTailleModale = new ResizeObserver(() => planifierAscenseur());
function placerAscenseur() {
  const a = $('#ascenseur'), m = modaleOuverte();
  const hote = m || document.body;
  if (a.parentElement !== hote) {
    hote.append(a);
    suiviTailleModale.disconnect();
    if (m) suiviTailleModale.observe(m.firstElementChild); // la fenêtre grandit (ajout d'un observable…)
  }
}

function majAscenseur() {
  const a = $('#ascenseur');
  placerAscenseur();
  const z = ascenseurPossible() ? zoneDefilement() : null;
  const reste = z ? z.scrollHeight - z.clientHeight : 0;
  if (!z || reste < (z.matches('dialog') ? 10 : 40)) { a.hidden = true; return; } // rien (ou presque) à faire défiler
  const r = z.getBoundingClientRect();
  const hauteur = Math.max(48, (r.height * z.clientHeight) / z.scrollHeight); // assez grand pour le doigt
  a.hidden = false;
  a.style.top = r.top + 'px';
  a.style.height = r.height + 'px';
  const curseur = a.firstElementChild;
  curseur.style.height = hauteur + 'px';
  curseur.style.transform = `translateY(${((r.height - hauteur) * z.scrollTop) / reste}px)`;
}

// (déclaration classique : une fenêtre peut s'ouvrir avant que ce bout du fichier ait été lu)
var majAscenseurPrevue = false;
function planifierAscenseur() {
  if (majAscenseurPrevue) return;
  majAscenseurPrevue = true;
  requestAnimationFrame(() => { majAscenseurPrevue = false; majAscenseur(); });
}
document.addEventListener('scroll', planifierAscenseur, true); // (capture : la grille défile aussi)
window.addEventListener('resize', planifierAscenseur);

let tirage = null; // { zone, y0, haut0, ratio }
$('#ascenseur .ascenseur-curseur').addEventListener('pointerdown', e => {
  const zone = zoneDefilement(), a = $('#ascenseur');
  tirage = {
    zone, y0: e.clientY, haut0: zone.scrollTop,
    ratio: (zone.scrollHeight - zone.clientHeight) / Math.max(1, a.clientHeight - e.currentTarget.offsetHeight),
  };
  a.classList.add('actif');
  e.preventDefault();
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* le doigt suit quand même tant qu'il reste sur le curseur */ }
});
$('#ascenseur .ascenseur-curseur').addEventListener('pointermove', e => {
  if (tirage) tirage.zone.scrollTop = tirage.haut0 + (e.clientY - tirage.y0) * tirage.ratio;
});
for (const fin of ['pointerup', 'pointercancel']) {
  $('#ascenseur .ascenseur-curseur').addEventListener(fin, () => { tirage = null; $('#ascenseur').classList.remove('actif'); });
}

/* ---------- Saisie des notes ---------- */

const cellule = (ligne, col) => $(`.grille [data-ligne="${ligne}"][data-col="${col}"]`);

// Une case de grille : note d'évaluation ou performance d'entraînement.
const valider = input => (input.dataset.seance ? validerCelluleEnt(input) : input.dataset.partie ? validerPartie(input) : validerCellule(input));

function validerCellule(input) {
  const ev = Donnees.get('evals', input.dataset.eval);
  const eleveId = input.dataset.eleve;
  const avant = Donnees.note(ev.id, eleveId);
  const brut = input.value.trim().toUpperCase().replace(',', '.');
  // Évaluation liée à un barème : la note se calcule ; la case « Total » ne prend qu'un code (ABS, DISP…), ou vide pour l'enlever.
  if (ev.bareme && partiesEval(ev).length) {
    if (RACCOURCIS[brut]) { effacerParties(ev, eleveId); if (avant !== RACCOURCIS[brut]) Donnees.ecrireNote(ev.id, eleveId, RACCOURCIS[brut]); }
    else if (brut === '' && codeEval(ev, eleveId)) Donnees.ecrireNote(ev.id, eleveId, '');
    else if (brut !== '' && brut !== (avant || '').replace(',', '.')) toast(`La note se calcule avec le barème : remplis les parties. Ici, seulement un code : ${lettresCodes()}.`, 'erreur');
    preremplirDegres(ev, eleveId);
    majMoyennes();
    return rafraichirNotes(input);
  }
  let valeur;
  if (brut === '') valeur = '';
  else if (RACCOURCIS[brut]) valeur = RACCOURCIS[brut];
  else if (/^\d+(\.\d+)?$/.test(brut) && +brut <= ev.max) valeur = String(+brut);
  else {
    toast(`« ${input.value} » : entre une note de 0 à ${fmt(ev.max)}, ou un code : ${lettresCodes()}.`, 'erreur');
    input.value = affichage(avant);
    return;
  }
  if (valeur !== avant) Donnees.ecrireNote(ev.id, eleveId, valeur);
  input.value = affichage(valeur);
  input.className = 'cellule' + classeCode(valeur);
  preremplirDegres(ev, eleveId);
  majMoyennes();
  majBilans();
}

/* ---------- Note décomposée en parties (ex. 7 pts investissement + 3 pts exécution + 10 pts performance) ----------
   e.parties : [{ id, nom, max }] ; « Noté sur » = total des parties. Note d'une partie → notes[éval|élève|part:id] ;
   la note de l'évaluation (moyennes, degrés, Excel…) = somme des parties, recalculée à chaque saisie.
   Un code (ABS, DISP…) tapé dans une partie s'applique à toute l'évaluation. */

const partiesEval = e => e.parties || [];
const clePartie = p => 'part:' + p.id;
const arrondi2 = x => Math.round(x * 100) / 100;

// Barèmes proposés dans la fenêtre de l'évaluation : mes barèmes, puis les modèles fournis de la bibliothèque
// (valeur « fourni|APSA|niveau » : copié dans mes barèmes à l'enregistrement). Même APSA d'abord, au niveau de la classe.
function optionsBaremesEval(e, apsaSaisie, niveauClasse, choisi) {
  if (typeof mesBaremes !== 'function') return '';
  const apsa = sansAccent(apsaSaisie || ''), memeApsa = a => !!apsa && sansAccent(a || '') === apsa;
  const niveauBr = { cycle3: 'cycle3', cycle4: 'college', lycee: 'lycee' }[REFERENTIEL_PAR_NIVEAU[niveauClasse]] || '';
  const sel = v => (v === choisi ? 'selected' : '');
  const option = b => `<option value="${b.id}" ${sel(b.id)}>${esc(b.titre)} — sur ${fmt(totalBareme(b))}</option>`;
  const fourni = (a, n) => `<option value="fourni|${esc(a)}|${n}" ${sel(`fourni|${a}|${n}`)}>${esc(a)} — ${nomNiveauBareme(n)} (modèle)</option>`;
  const miens = mesBaremes(), mA = miens.filter(b => memeApsa(b.apsa)), mAutres = miens.filter(b => !memeApsa(b.apsa));
  // (Modèles de la discipline : APSA en EPS, types d'épreuve en SVT.)
  const modeles = modelesFournisListe().map(x => [x.apsa, x.niveau])
    .sort(([a1, n1], [a2, n2]) => (n2 === niveauBr) - (n1 === niveauBr));
  const fA = modeles.filter(([a]) => memeApsa(a)), fAutres = modeles.filter(([a]) => !memeApsa(a));
  const groupe = (titre, html) => (html ? `<optgroup label="${esc(titre)}">${html}</optgroup>` : '');
  return groupe(`Mes barèmes — ${apsaSaisie}`, mA.map(option).join(''))
    + groupe(`Modèles fournis — ${apsaSaisie}`, fA.map(x => fourni(...x)).join(''))
    + groupe(mA.length ? 'Mes autres barèmes' : 'Mes barèmes', mAutres.map(option).join(''))
    + groupe('Autres modèles fournis', fAutres.map(x => fourni(...x)).join(''))
    // (Barème supprimé de la bibliothèque : l'évaluation garde sa copie.)
    + (e.bareme && !Donnees.get('baremes', e.bareme.id) ? `<option value="${e.bareme.id}" ${sel(e.bareme.id)}>${esc(e.bareme.titre)} (copie gardée : supprimé de la bibliothèque)</option>` : '');
}

// Barème choisi dans la fenêtre de l'évaluation : un des miens, la copie gardée par l'évaluation, ou un modèle fourni.
function baremeChoisiEval(e, valeur, apercu) {
  if (!valeur) return null;
  if (valeur.startsWith('fourni|')) {
    const [, a, n] = valeur.split('|');
    if (!modelesFournisListe().some(x => x.apsa === a && x.niveau === n)) return null;
    return apercu[valeur] ??= { ...preparerBareme(modeleDeLaDiscipline(a, n)), id: valeur };
  }
  return Donnees.get('baremes', valeur) || (e.bareme?.id === valeur ? e.bareme : null);
}

// Ligne d'une partie dans la fenêtre de l'évaluation.
const lignePartie = p => `<div class="ligne ligne-partie"><input type="hidden" name="partieId" value="${esc(p.id)}">
  <label>Intitulé<input name="partieNom" value="${esc(p.nom)}" maxlength="60" placeholder="ex. Investissement"></label>
  <label class="etroit">Points<input type="number" name="partieMax" min="0.25" step="any" value="${p.max}" placeholder="ex. 7"></label>
  <button type="button" class="icone-petit" data-suppr-partie aria-label="Retirer cette partie" title="Retirer cette partie">🗑</button></div>`;

function totalParties(e, eleveId) {
  const vals = partiesEval(e).map(p => nombre(Donnees.note(e.id, eleveId, clePartie(p))));
  return vals.some(v => v !== null) ? String(arrondi2(vals.reduce((s, v) => s + (v || 0), 0))) : '';
}

// Valeur affichée dans la case d'une partie : sa note, ou le code de toute l'évaluation (ABS…).
function valeurPartie(e, eleveId, p) {
  const note = Donnees.note(e.id, eleveId);
  return nombre(note) === null && note ? note : Donnees.note(e.id, eleveId, clePartie(p));
}

function majLigneParties(e, eleveId) {
  for (const p of partiesEval(e)) {
    const i = $(`.grille input[data-eval="${e.id}"][data-eleve="${eleveId}"][data-partie="${CSS.escape(p.id)}"]`);
    if (i) { const v = valeurPartie(e, eleveId, p); i.value = affichage(v); i.className = 'cellule cellule-partie' + classeCode(v); }
  }
  const td = $(`[data-total-parties="${e.id}|${eleveId}"]`);
  if (td) { const v = Donnees.note(e.id, eleveId); td.textContent = affichage(v); td.className = 'total-parties' + classeCode(v) + (e.nonSignificative ? ' non-signif' : ''); }
}

/* ---------- Évaluation liée à un barème (bibliothèque, baremes.js) ----------
   Chaque case garde ce qui a été saisi (perf, degré, palier, coché) et affiche en petit les points qu'il rapporte. */

const cleBrut = p => 'brut:' + p.id;
const codeEval = (e, eleveId) => { const n = Donnees.note(e.id, eleveId); return nombre(n) === null && n ? n : ''; };

// Efface les points (et saisies brutes) de toutes les parties d'un élève.
function effacerParties(e, eleveId) {
  for (const x of partiesEval(e)) for (const cle of [clePartie(x), cleBrut(x)]) if (Donnees.note(e.id, eleveId, cle)) Donnees.ecrireNote(e.id, eleveId, '', cle);
}

// Texte d'une case de partie (saisie, ou code de toute l'évaluation).
function texteSaisiePartie(e, eleveId, p) {
  const code = codeEval(e, eleveId);
  if (code) return affichage(code);
  return p.source?.type === 'perf' ? texteBrutBareme(e, p, Donnees.note(e.id, eleveId, cleBrut(p))) : affichage(valeurPartie(e, eleveId, p));
}

function celluleBareme(e, el, p, k, i, col) {
  const code = codeEval(e, el.id), brut = Donnees.note(e.id, el.id, cleBrut(p)), pts = Donnees.note(e.id, el.id, clePartie(p));
  const b = blocDuLien(e, p), debut = k ? '' : ' debut-eval' + classeCa(e);
  const attrs = `data-eval="${e.id}" data-eleve="${el.id}" data-partie="${esc(p.id)}" data-ligne="${i}" data-col="${col}"`;
  const label = esc(`${el.nom} ${el.prenom} — ${p.nom} (sur ${fmt(p.max)})`);
  const points = !code && pts !== '' ? `<span class="pts-partie">${affichage(pts)} pt${+pts > 1 ? 's' : ''}</span>` : '';
  const t = p.source.type;
  if (t === 'perf') {
    return `<td class="td-bareme${debut}"><input class="cellule cellule-partie cellule-perf${classeCode(code)}" value="${esc(texteSaisiePartie(e, el.id, p))}" size="6" ${attrs}
      inputmode="decimal" autocomplete="off" enterkeyhint="next" placeholder="${b?.unite === 'temps' ? '0:00' : ''}" aria-label="${label}">${points}</td>`;
  }
  if (t === 'palier') {
    return `<td class="td-bareme${debut}"><select class="cellule-palier${classeCode(code)}" ${attrs} aria-label="${label}">
      <option value="">${code ? esc(affichage(code)) : ''}</option>${(b?.lignes || []).map((l, j) => `<option value="${j}" ${!code && brut === String(j) ? 'selected' : ''}>${esc(l.libelle || 'Palier ' + (j + 1))} (${fmt(+l.pts || 0)})</option>`).join('')}</select>${points}</td>`;
  }
  if (t === 'degre') {
    return `<td class="td-bareme td-niveau${debut}"><button class="niveau${!code && brut ? ' n' + brut : ''}${classeCode(code)}" data-degre-bareme ${attrs}
      title="${esc(p.nom)} : toucher pour choisir le degré (1 à 4)" aria-label="${label}">${code ? esc(code) : brut}</button>${points}</td>`;
  }
  return `<td class="td-bareme td-niveau${debut}"><button class="case-bareme${!code && brut === '1' ? ' oui' : ''}${classeCode(code)}" data-case-bareme ${attrs}
    title="${esc(p.nom)} : toucher pour cocher" aria-label="${label}" aria-pressed="${brut === '1'}">${code ? esc(code) : brut === '1' ? '✔' : ''}</button>${points}</td>`;
}

// Saisie dans une partie liée au barème : points calculés, total recalculé (un code posé sur l'évaluation est remplacé).
function ecrireSaisieBareme(e, eleveId, p, brut) {
  const el = Donnees.get('eleves', eleveId);
  const v = brut === '' ? null : pointsPartieBareme(e, p, brut, el?.sexe);
  if (v === undefined) {
    toast(`${el?.prenom || 'Élève'} : sexe non renseigné (onglet Élèves) — ce barème distingue filles et garçons.`, 'erreur');
    return false;
  }
  const pts = v === null ? '' : String(v);
  if (brut !== Donnees.note(e.id, eleveId, cleBrut(p))) Donnees.ecrireNote(e.id, eleveId, brut, cleBrut(p));
  if (pts !== Donnees.note(e.id, eleveId, clePartie(p))) Donnees.ecrireNote(e.id, eleveId, pts, clePartie(p));
  const total = totalParties(e, eleveId);
  if (total !== Donnees.note(e.id, eleveId)) Donnees.ecrireNote(e.id, eleveId, total);
  preremplirDegres(e, eleveId);
  return true;
}

// Recalcule les points de toutes les parties d'un élève (barème mis à jour, sexe changé…).
function recalculerBareme(e, eleveId) {
  if (!e.bareme || codeEval(e, eleveId)) return;
  let saisi = false;
  for (const p of partiesEval(e).filter(x => x.source)) {
    const brut = Donnees.note(e.id, eleveId, cleBrut(p));
    if (brut === '') continue;
    saisi = true;
    const v = pointsPartieBareme(e, p, brut, Donnees.get('eleves', eleveId)?.sexe);
    const pts = v === null || v === undefined ? '' : String(v);
    if (pts !== Donnees.note(e.id, eleveId, clePartie(p))) Donnees.ecrireNote(e.id, eleveId, pts, clePartie(p));
  }
  const total = totalParties(e, eleveId);
  if (saisi && total !== Donnees.note(e.id, eleveId)) Donnees.ecrireNote(e.id, eleveId, total);
}

// Redessine la grille des notes en gardant le focus sur la case active (ou celle qu'on vient de toucher).
function rafraichirNotes(repli) {
  const a = document.activeElement?.dataset?.ligne !== undefined ? document.activeElement.dataset : repli?.dataset;
  figerTriNotes = true; // (colonnes triées : les lignes ne bougent pas pendant la saisie)
  try { rendreVue(); } finally { figerTriNotes = false; }
  if (a?.ligne !== undefined) cellule(a.ligne, a.col)?.focus();
}

function validerPartie(input) {
  const ev = Donnees.get('evals', input.dataset.eval), p = partiesEval(ev).find(x => x.id === input.dataset.partie);
  const eleveId = input.dataset.eleve;
  if (!p) return;
  const brut = input.value.trim().toUpperCase().replace(',', '.');
  const note = Donnees.note(ev.id, eleveId);
  if (p.source?.type === 'perf' && !RACCOURCIS[brut]) {
    // Barème : on tape la performance, l'appli met les points.
    const b = blocDuLien(ev, p), v = input.value.trim() ? lirePerf(b, input.value) : null;
    if (v === undefined) toast(`« ${input.value} » : ${b?.unite === 'temps' ? 'temps illisible (ex. 3:12 ou 12,5)' : 'nombre illisible (ex. 4,35)'} — ou un code : ${lettresCodes()}.`, 'erreur');
    else if (v === null && input.value.trim()) toast(`« ${input.value} » : valeur illisible.`, 'erreur');
    else ecrireSaisieBareme(ev, eleveId, p, v === null ? '' : String(v));
    majMoyennes();
    return rafraichirNotes(input);
  }
  if (RACCOURCIS[brut]) {
    // Code : pour toute l'évaluation (les points des parties sont effacés).
    effacerParties(ev, eleveId);
    if (note !== RACCOURCIS[brut]) Donnees.ecrireNote(ev.id, eleveId, RACCOURCIS[brut]);
    if (ev.bareme) { preremplirDegres(ev, eleveId); return rafraichirNotes(input); }
  } else if (brut === '' || (/^\d+(\.\d+)?$/.test(brut) && +brut <= p.max)) {
    // (Un nombre, ou la case vidée, remplace un code posé sur l'évaluation.)
    const valeur = brut === '' ? '' : String(+brut);
    if (valeur !== Donnees.note(ev.id, eleveId, clePartie(p))) Donnees.ecrireNote(ev.id, eleveId, valeur, clePartie(p));
    const total = totalParties(ev, eleveId);
    if (total !== Donnees.note(ev.id, eleveId)) Donnees.ecrireNote(ev.id, eleveId, total);
  } else {
    toast(`« ${input.value} » : ${p.nom} est sur ${fmt(p.max)} pts — entre de 0 à ${fmt(p.max)}, ou un code : ${lettresCodes()}.`, 'erreur');
  }
  majLigneParties(ev, eleveId);
  preremplirDegres(ev, eleveId);
  majMoyennes();
  majBilans();
}

function deplacer(input, dl, dc) {
  const suivante = cellule(+input.dataset.ligne + dl, +input.dataset.col + dc);
  if (suivante) suivante.focus();
  else input.select?.(); // bord du tableau : on reste, contenu sélectionné pour être remplacé
}

// Barre de codes rapides (utile sur tablette, où le clavier numérique n'a pas de lettres)
function placerBarreSaisie() {
  const vv = window.visualViewport;
  const clavier = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
  // Clavier fermé : au-dessus des onglets du bas s'il y en a (onglets.js) ; clavier ouvert : juste au-dessus du clavier.
  const bas = $('#onglets-bas'), hauteurBas = bas && !bas.hidden ? bas.offsetHeight : 0;
  $('#saisie').style.bottom = (clavier || hauteurBas) + 'px';
}

/* ---------- Classes, évaluations, élèves ---------- */

async function editerClasse(id) {
  const c = id ? Donnees.get('classes', id) : { nom: '', niveau: '' };
  const s = seuilsClasse(c);
  const { resultat } = ouvrirModale(id ? 'Modifier la classe' : 'Nouvelle classe', `
    <label>Nom de la classe<input name="nom" required autofocus value="${esc(c.nom)}" placeholder="${esc(profil().classeExemple || 'ex. 3e B')}"></label>
    <label>Niveau<select name="niveau">
      <option value="">—</option>${niveauxProposes().map(n => `<option ${c.niveau === n ? 'selected' : ''}>${n}</option>`).join('')}
    </select></label>
    ${avecEcole() ? '<input type="hidden" name="pp">' : `<label class="case"><input type="checkbox" name="pp" ${c.pp ? 'checked' : ''}> ⭐ Je suis professeur principal de cette classe
      <span class="aide">(ajoute l’onglet « Prof principal » : bulletins, appréciation générale, conseil, suivi)</span></label>`}
    <fieldset class="competences"${avecEcole() ? ' hidden' : ''}>
      <legend>Correspondance note → degré de maîtrise (pour cette classe)</legend>
      <div class="ligne seuils">
        <label><span><span class="niveau n2">2</span> dès</span><input type="number" name="s2" min="0" max="20" step="any" required value="${s[0]}"></label>
        <label><span><span class="niveau n3">3</span> dès</span><input type="number" name="s3" min="0" max="20" step="any" required value="${s[1]}"></label>
        <label><span><span class="niveau n4">4</span> dès</span><input type="number" name="s4" min="0" max="20" step="any" required value="${s[2]}"></label>
        <span class="aide">sur 20 — en dessous : <span class="niveau n1">1</span></span>
      </div>
      <p class="aide">Ex. avec cette classe, « 3 dès 12 » : un 12/20 pré-remplit le degré 3. S’applique aux évaluations de la classe
        (sauf celles où tu as réglé d’autres seuils). Les degrés choisis à la main ne bougent pas.</p>
    </fieldset>`,
  boutonsModale(id ? 'Enregistrer' : 'Créer', id
    ? BOUTON_SUPPRIMER + (elevesDe(id).some(el => el.responsables)
      ? '<button value="effacer-coord" formnovalidate title="Retire téléphones, emails et adresses des responsables de toute la classe">Effacer les coordonnées</button>' : '')
    : avecEcole() ? '<button value="ecole-directe" formnovalidate title="Créer la classe et ses élèves à partir d’une liste exportée (ONDE, École Directe, Excel… en .xlsx ou .csv)">📥 Depuis une liste (ONDE, École Directe, Excel)…</button>'
    : '<button value="ecole-directe" formnovalidate title="Créer la classe et ses élèves à partir de la liste exportée d’École Directe ou de Pronote (.xlsx, .csv, .xml)">📥 Depuis École Directe / Pronote…</button>'
      + (classeExemple() || !aClasseExemple() ? '' : `<button value="exemple" formnovalidate title="Une classe inventée, déjà remplie, pour découvrir le carnet">🎓 Classe exemple${exemplesEnPlus().length ? ` (${esc(jeuExemple().niveau)})` : ''}</button>`)
      // (Autres classes exemples de la discipline : SVT 4e.)
      + exemplesEnPlus().filter(j => !Donnees.get('classes', idClasseExemple(j))).map(j => `<button value="exemple:${esc(j.prefixe)}" formnovalidate title="Une classe inventée, déjà remplie, pour découvrir le carnet">🎓 Classe exemple (${esc(j.niveau)})</button>`).join('')), 'modale-large');
  const r = await resultat;
  if (r.action === 'ecole-directe') return ListeClasse.choisirFichier(null);
  if (r.action === 'effacer-coord') {
    if (!(await confirmer(`Effacer les coordonnées des responsables (téléphones, emails, adresses) de toute la classe « ${c.nom} » ?`, 'Effacer'))) return;
    const n = ListeClasse.effacerCoordonnees(id);
    toast(`Coordonnées effacées pour ${n} élève${n > 1 ? 's' : ''}.`, 'ok');
  } else if (r.action === 'supprimer') {
    if (!(await confirmer(`Supprimer la classe « ${c.nom} », ses élèves et toutes ses notes ?`))) return;
    supprimerClasse(id);
  } else if (r.action === 'exemple' || String(r.action || '').startsWith('exemple:')) {
    const jeu = exemplesEnPlus().find(j => 'exemple:' + j.prefixe === r.action);
    ui.classeId = creerClasseExemple(jeu).id; // (jeu non trouvé : la classe exemple de la discipline)
    memoriserUi();
  } else if (r.action === 'ok') {
    const seuils = [+r.data.s2, +r.data.s3, +r.data.s4].sort((x, y) => x - y);
    const enreg = Donnees.ecrire('classes', { ...c, id: c.id || Donnees.nouvelId(), nom: r.data.nom.trim(), niveau: r.data.niveau, seuils, pp: r.data.pp === 'on' });
    if (enreg.pp && !c.pp) toast('Onglet « ⭐ Prof principal » ajouté.', 'ok');
    ui.classeId = enreg.id;
    memoriserUi();
    // Recalcul des degrés pré-remplis des évaluations qui suivent les seuils de la classe
    for (const e of evalsDe(enreg.id).filter(e => !e.seuils)) for (const el of elevesDe(enreg.id)) preremplirDegres(e, el.id);
  }
  rendre();
}

// Une classe et tout ce qui s'y rattache (élèves, notes, observations, évaluations, leçons, documents, agenda).
function supprimerClasse(id) {
  const eleves = new Set(elevesDe(id).map(el => el.id));
  supprimerNotes(n => eleves.has(n.eleveId));
  for (const s of Donnees.liste('suivis', x => eleves.has(x.eleveId))) Donnees.supprimer('suivis', s.id);
  const docs = [...elevesDe(id).flatMap(idsDocsBesoins), ...seancesDe(id).flatMap(s => s.documents || [])];
  for (const el of eleves) Donnees.supprimer('eleves', el);
  for (const e of evalsDe(id)) Donnees.supprimer('evals', e.id);
  for (const s of seancesDe(id)) Donnees.supprimer('seances', s.id);
  supprimerDocumentsInutilises(docs);
  for (const a of Donnees.liste('agenda', x => x.classeId === id)) Donnees.supprimer('agenda', a.id);
  Donnees.supprimer('classes', id);
}

async function editerEval(id) {
  const c = classeActive();
  const defaut = reglage('notes');
  const e = id ? Donnees.get('evals', id) : { titre: '', apsa: '', date: aujourdhui(), max: defaut.max, coef: defaut.coef,
    ...(avecEcole() ? { sansNote: true, ca: ui.matiereEcole || undefined } : {}) };
  // Référentiels proposés : ceux qui ne sont pas masqués dans les réglages (+ celui de l'évaluation, quoi qu'il arrive).
  // (Et seulement ceux de la discipline du carnet, plus les référentiels personnels.)
  const refsProposes = Object.values(REFERENTIEL.refs).filter(r => (!r.masque && referentielDeLaDiscipline(r)) || r.id === e.referentiel);
  // Référentiel proposé : celui de la dernière évaluation de la classe (ex. une classe d'enseignement scientifique),
  // sinon celui du niveau de la classe.
  const dernierRef = evalsDe(c.id).filter(x => x.referentiel && x.id !== e.id).at(-1)?.referentiel;
  const refNiveau = refsProposes.some(r => r.id === dernierRef) ? dernierRef : referentielDuNiveau(c.niveau);
  const refInitial = e.referentiel || (refsProposes.some(r => r.id === refNiveau) ? refNiveau : refsProposes[0]?.id || refNiveau);
  const seuils = e.seuils || seuilsClasse(c);
  const caInitial = e.ca ?? caDeApsa(e.apsa, refInitial);
  const { d, resultat } = ouvrirModale(id ? 'Modifier l’évaluation' : 'Nouvelle évaluation', `
    <label>Titre<input name="titre" required autofocus value="${esc(e.titre)}" placeholder="${esc(mot('titreEvalExemple'))}"></label>
    <label>${esc(mot('activite'))}<input name="apsa" list="liste-apsa" value="${esc(e.apsa)}" placeholder="${esc(mot('activitePlaceholder'))}"></label>
    <datalist id="liste-apsa">${[...activitesDiscipline(), ACTIVITE_AUTRE].map(a => `<option value="${esc(a)}">`).join('')}</datalist>
    <div class="ligne">
      <label>Date<input type="date" name="date" value="${esc(e.date)}"></label>
      <label>Noté sur<input type="number" name="max" min="1" step="any" required value="${e.max}"></label>
      <label>Coefficient<input type="number" name="coef" min="0" step="any" required value="${e.coef}"></label>
    </div>
    <label class="case"><input type="checkbox" name="nonSignificative" ${e.nonSignificative ? 'checked' : ''}>
      <span><b>Note non significative</b> : affichée entre parenthèses, elle ne compte pas dans la moyenne (évaluation formative, devoir de rattrapage…)</span></label>
    <div class="bloc-facultative">
      <label class="case"><input type="checkbox" name="facultative" ${e.facultatif && !e.nonSignificative ? 'checked' : ''}>
        <span><b>Note facultative</b> : elle ne peut que faire monter la moyenne de l’élève</span></label>
      <div class="choix-facultatif" ${e.facultatif && !e.nonSignificative ? '' : 'hidden'}>
        <label class="case"><input type="radio" name="facultatif" value="bonus" ${e.facultatif !== 'note' ? 'checked' : ''}>
          <span><b>Comme un bonus</b> : seuls les points au-dessus de 10/20 s’ajoutent à la moyenne <span class="aide">(moyenne 14 avec 12 et 16 ; bonus 17 → (12 + 16 + 7) / 2 = 17,5 ; un 8 n’ajoute rien)</span></span></label>
        <label class="case"><input type="radio" name="facultatif" value="note" ${e.facultatif === 'note' ? 'checked' : ''}>
          <span><b>Comme une note</b> : comptée seulement si elle fait monter la moyenne <span class="aide">(moyenne 17 avec 16 et 18 ; un 20 en plus → 18, il compte ; un 17 ensuite ferait 17,75 : ignoré)</span></span></label>
      </div>
    </div>
    <fieldset class="parties-note lien-bareme">
      <legend>Barème <span class="aide">(bibliothèque, onglet Barèmes)</span></legend>
      <label>Calculer la note avec<select name="bareme"><option value="">— aucun barème —</option>${optionsBaremesEval(e, e.apsa, c.niveau, e.bareme?.id)}</select></label>
      <div class="info-bareme aide"></div>
    </fieldset>
    <fieldset class="parties-note parties-manuelles">
      <legend>Décomposition de la note <span class="aide">(facultatif)</span></legend>
      <p class="aide">Ex. 7 pts sur l’investissement, 3 pts sur l’exécution, 10 pts sur la performance : une colonne par partie
        dans la grille, le total se calcule tout seul (c’est lui qui compte dans les moyennes).</p>
      <div class="liste-parties">${partiesEval(e).map(lignePartie).join('')}</div>
      <div class="ligne"><button type="button" data-ajout-partie>+ Ajouter une partie</button>
        <span class="total-parties-eval aide"></span></div>
    </fieldset>
    <fieldset class="competences">
      <legend>Compétences travaillées</legend>
      <div class="ligne">
        <label>Référentiel<select name="referentiel">${refsProposes
    .map(r => `<option value="${esc(r.id)}" ${r.id === refInitial ? 'selected' : ''}>${esc(r.nom)}</option>`).join('')}</select></label>
        <label>${esc(mot('champ'))}<select name="ca"></select></label>
      </div>
      <div class="zone-competences"></div>
      <label>Autres compétences travaillées<textarea name="competencesLibres" rows="2"
        placeholder="Une par ligne (ex. ${esc(mot('competenceLibreExemple'))})">${esc(e.competencesLibres || '')}</textarea></label>
      <div class="bloc-seuils">
        <label class="case"><input type="checkbox" name="preremplir" ${e.preremplir !== false ? 'checked' : ''}>
          Pré-remplir les degrés de maîtrise à partir de la note (modifiables ensuite)</label>
        <div class="ligne seuils">
          <label><span><span class="niveau n2">2</span> dès</span><input type="number" name="s2" min="0" max="20" step="any" required value="${seuils[0]}"></label>
          <label><span><span class="niveau n3">3</span> dès</span><input type="number" name="s3" min="0" max="20" step="any" required value="${seuils[1]}"></label>
          <label><span><span class="niveau n4">4</span> dès</span><input type="number" name="s4" min="0" max="20" step="any" required value="${seuils[2]}"></label>
          <span class="aide">sur 20 — en dessous du premier seuil : <span class="niveau n1">1</span></span>
        </div>
        <p class="aide seuils-bareme">${seuilsDansBareme(seuils, e.max)}</p>
      </div>
    </fieldset>`,
  boutonsModale(id ? 'Enregistrer' : 'Créer', id ? BOUTON_SUPPRIMER : ''), 'modale-large');

  // Liste des attendus, mise à jour quand on change de référentiel, de champ ou d'APSA.
  const selRef = $('[name="referentiel"]', d), selCa = $('[name="ca"]', d), zone = $('.zone-competences', d);
  let coches = new Set(e.competences || []);
  let caChoisiALaMain = !!e.ca;
  const majChamps = ca => {
    const ref = REFERENTIEL.refs[selRef.value];
    // Référentiel « toutes compétences » (SVT…) : pas de champ à choisir, tout est proposé, rangé par compétence.
    selCa.closest('label').hidden = !!ref.toutes;
    if (ref.toutes) ca = '';
    // (Référentiel personnel : un champ sans titre n'est pas utilisé.)
    selCa.innerHTML = '<option value="">—</option>' + Object.entries(ref.champs).filter(([k, ch]) => (ch.titre.trim() && (!avecEcole() || matieresClasse(c).some(([m]) => m === k))) || k === ca)
      .map(([k, ch]) => `<option value="${esc(k)}" ${k === ca ? 'selected' : ''}>${esc(k)} — ${esc(ch.titre)}</option>`).join('');
    majAttendus();
  };
  const majAttendus = () => {
    const ref = REFERENTIEL.refs[selRef.value];
    if (ref.toutes) {
      const groupe = ([k, ch]) => {
        const attendus = ch.attendus.filter(a => !a.masque || coches.has(a.id));
        return attendus.length ? `<div class="groupe-competences"><b>${esc(k)} — ${esc(ch.titre)}</b>${attendus.map(a => `
          <label class="case competence"><input type="checkbox" name="competence" value="${esc(a.id)}" ${coches.has(a.id) ? 'checked' : ''}>
            <span><b>${esc(a.code)}</b> ${esc(a.texte)}</span></label>`).join('')}</div>` : '';
      };
      zone.innerHTML = Object.entries(ref.champs).map(groupe).join('') || '<p class="aide">Aucune compétence proposée (⚙ Réglages → Compétences).</p>';
      return;
    }
    const champ = ref.champs[selCa.value];
    // Compétences masquées dans les réglages : plus proposées, sauf si l'évaluation les a déjà.
    const attendus = champ ? champ.attendus.filter(a => !a.masque || coches.has(a.id)) : [];
    zone.innerHTML = !champ ? `<p class="aide">${esc(mot('choisirChamp'))} pour cocher les compétences travaillées.</p>`
      : attendus.length ? attendus.map(a => `
          <label class="case competence"><input type="checkbox" name="competence" value="${esc(a.id)}" ${coches.has(a.id) ? 'checked' : ''}>
            <span><b>${esc(a.code)}</b> ${esc(a.texte)}</span></label>`).join('')
        : '<p class="aide">Aucune compétence proposée dans ce champ (⚙ Réglages → Compétences).</p>';
    // École : objectifs détaillés du programme retenus par l'école (ecolecompetences.js), pour le niveau de la classe.
    if (avecEcole() && champ?.objectifs) zone.insertAdjacentHTML('beforeend', htmlObjectifsEval(champ, niveauxDeClasse(c).length ? niveauxDeClasse(c) : [c.niveau].filter(Boolean), coches));
  };
  zone.addEventListener('change', ev => {
    if (ev.target.name === 'competence') ev.target.checked ? coches.add(ev.target.value) : coches.delete(ev.target.value);
    const det = ev.target.closest('.objectifs-dom');
    if (det) { const n = det.querySelectorAll('input:checked').length; $('[data-compte-objectifs]', det).textContent = n ? `${n} coché${n > 1 ? 's' : ''}` : ''; }
  });
  selRef.addEventListener('change', () => majChamps(caDeApsa($('[name="apsa"]', d).value, selRef.value) || selCa.value));
  selCa.addEventListener('change', () => { caChoisiALaMain = true; majAttendus(); });
  $('[name="apsa"]', d).addEventListener('change', ev => {
    const ca = caDeApsa(ev.target.value, selRef.value);
    if (ca && !caChoisiALaMain) { selCa.value = ca; majAttendus(); }
  });
  majChamps(caInitial);

  // Parties de la note : ajout / retrait de lignes ; « Noté sur » = total des points des parties.
  const listeParties = $('.liste-parties', d), champMax = $('[name="max"]', d);
  const majTotalParties = () => {
    const points = [...listeParties.querySelectorAll('[name="partieMax"]')].map(x => +x.value).filter(x => x > 0);
    const total = arrondi2(points.reduce((a, b) => a + b, 0));
    champMax.readOnly = points.length > 0;
    if (points.length) champMax.value = total;
    $('.total-parties-eval', d).textContent = points.length ? `Total : ${fmt(total)} pts → l’évaluation est notée sur ${fmt(total)}.` : '';
    champMax.dispatchEvent(new Event('input', { bubbles: true })); // (conversion des seuils)
  };
  d.addEventListener('click', ev => {
    if (ev.target.closest('[data-ajout-partie]')) {
      listeParties.insertAdjacentHTML('beforeend', lignePartie({ id: '', nom: '', max: '' }));
      listeParties.lastElementChild.querySelector('[name="partieNom"]').focus();
    } else if (ev.target.closest('[data-suppr-partie]')) {
      ev.target.closest('.ligne-partie').remove();
    } else return;
    majTotalParties();
  });
  d.addEventListener('input', ev => { if (ev.target.name === 'partieMax') majTotalParties(); });
  majTotalParties();

  // Barème : ses blocs deviennent les parties de la note (la décomposition « à la main » est alors masquée).
  const selBareme = $('[name="bareme"]', d), infoBareme = $('.info-bareme', d), apercuModeles = {};
  // APSA tapée ou changée : la liste se réordonne (ses barèmes et modèles en premier), le choix est gardé.
  $('[name="apsa"]', d).addEventListener('change', ev => {
    selBareme.innerHTML = `<option value="">— aucun barème —</option>${optionsBaremesEval(e, ev.target.value.trim(), c.niveau, selBareme.value)}`;
  });
  const majLienBareme = () => {
    const br = baremeChoisiEval(e, selBareme.value, apercuModeles);
    $('.parties-manuelles', d).hidden = !!br;
    if (!br) { infoBareme.innerHTML = 'La note se saisit directement (ou par parties ci-dessous). Un barème calcule la note : tu tapes la perf, touches le degré, coches…'; return majTotalParties(); }
    const deja = e.bareme?.id === br.id, change = deja && e.bareme.maj !== br.maj;
    const caseMaj = $('[name="majBareme"]', d), garderAncien = change && caseMaj && !caseMaj.checked;
    const lien = deja && (!change || garderAncien) ? e.bareme : lienBareme(br), parties = partiesDuBareme(lien);
    champMax.readOnly = true;
    champMax.value = arrondi2(parties.reduce((s, p) => s + p.max, 0));
    champMax.dispatchEvent(new Event('input', { bubbles: true }));
    infoBareme.innerHTML = `${br.id.startsWith('fourni|') ? '📚 Modèle fourni (chiffres indicatifs) : il sera copié dans tes barèmes (onglet Barèmes), où tu pourras l’adapter.<br>' : ''}
      ${parties.length} partie${parties.length > 1 ? 's' : ''} : ${parties.map(p => `${esc(p.nom)} /${fmt(p.max)}`).join(' · ')}
      ${change ? `<label class="case maj-bareme"><input type="checkbox" name="majBareme" ${garderAncien ? '' : 'checked'}> <span>⚠ Le barème a été modifié depuis le lien :
        <b>mettre à jour</b> et recalculer les notes déjà saisies (décoche pour garder l’ancienne version)</span></label>` : ''}`;
  };
  selBareme.addEventListener('change', majLienBareme);
  d.addEventListener('change', ev => { if (ev.target.name === 'majBareme') majLienBareme(); });
  majLienBareme();

  // Conversion des seuils dans le barème de l'évaluation, mise à jour pendant la saisie.
  d.addEventListener('input', ev => {
    if (!['max', 's2', 's3', 's4'].includes(ev.target.name)) return;
    const val = n => +$(`[name="${n}"]`, d).value;
    $('.seuils-bareme', d).textContent = seuilsDansBareme([val('s2'), val('s3'), val('s4')], val('max'));
  });
  // Note non significative ou note facultative : l'une ou l'autre (cocher l'une décoche l'autre).
  const caseNs = $('[name="nonSignificative"]', d), caseFac = $('[name="facultative"]', d);
  const majFacultative = () => { $('.choix-facultatif', d).hidden = !caseFac.checked; };
  caseNs.addEventListener('change', () => { if (caseNs.checked) { caseFac.checked = false; majFacultative(); } });
  caseFac.addEventListener('change', () => { if (caseFac.checked) caseNs.checked = false; majFacultative(); });
  if (avecEcole()) $('.bloc-facultative', d).remove(); // (carnet école : pas de note facultative)
  if (avecEcole()) preparerEvalEcole(d, e); // (école : degrés par défaut, note chiffrée en option)

  const r = await resultat;
  if (r.action === 'supprimer') {
    if (await confirmer(`Supprimer l’évaluation « ${e.titre} » et toutes ses notes ?`)) {
      supprimerNotes(n => n.evalId === id);
      Donnees.supprimer('evals', id);
    }
  } else if (r.action === 'ok') {
    // On ne garde que les attendus du référentiel et du champ retenus (compétences ajoutées dans les réglages comprises).
    const toutes = !!REFERENTIEL.refs[r.data.referentiel]?.toutes;
    const duChamp = x => { const a = REFERENTIEL.attendu(x); return a?.refId === r.data.referentiel && (toutes || a.ca === r.data.ca); };
    // Parties de la note (lignes sans points ignorées ; sans intitulé : « Partie 1 »…).
    // Barème lié : ses blocs (copiés) donnent les parties ; sinon, parties « à la main ».
    let brLie = baremeChoisiEval(e, r.data.bareme, apercuModeles);
    if (brLie?.id.startsWith('fourni|')) {
      // Modèle fourni : copié dans mes barèmes (pour l'adapter ensuite), et c'est cette copie qui est liée.
      const { id: _, ...modele } = brLie;
      brLie = Donnees.ecrire('baremes', { ...modele, id: Donnees.nouvelId(), cree: Date.now() });
      toast(`Barème « ${brLie.titre} » ajouté à tes barèmes (onglet Barèmes) et lié à l’évaluation ✔`, 'ok');
    }
    const garderAncien = brLie && e.bareme?.id === brLie.id && (e.bareme.maj === brLie.maj || r.data.majBareme !== 'on');
    const lien = brLie ? (garderAncien ? e.bareme : lienBareme(brLie)) : undefined;
    const noms = r.fd.getAll('partieNom'), maxs = r.fd.getAll('partieMax'), ids = r.fd.getAll('partieId');
    const parties = lien ? partiesDuBareme(lien) : noms.map((nom, k) => ({ id: ids[k] || Donnees.nouvelId(), nom: nom.trim() || `Partie ${k + 1}`, max: +maxs[k] }))
      .filter(p => p.max > 0);
    const max = parties.length ? arrondi2(parties.reduce((s, p) => s + p.max, 0)) : +r.data.max;
    const enreg = Donnees.ecrire('evals', {
      ...e, id: e.id || Donnees.nouvelId(), classeId: c.id, cree: e.cree || Date.now(),
      parties: parties.length ? parties : undefined, bareme: lien,
      titre: r.data.titre.trim(), apsa: r.data.apsa.trim(), date: r.data.date, max, coef: +r.data.coef,
      nonSignificative: r.data.nonSignificative === 'on' || undefined,
      facultatif: r.data.nonSignificative !== 'on' && r.data.facultative === 'on' && !avecEcole() ? (r.data.facultatif === 'note' ? 'note' : 'bonus') : undefined,
      ...(avecEcole() ? { sansNote: r.data.avecNote !== 'on' || undefined } : {}),
      referentiel: r.data.referentiel, ca: toutes ? '' : r.data.ca,
      competences: r.data.ca || toutes ? r.fd.getAll('competence').filter(duChamp) : [],
      competencesLibres: r.data.competencesLibres.trim(),
      preremplir: r.data.preremplir === 'on',
      // Mêmes seuils que la classe : l'évaluation suit la classe (et ses futurs changements)
      seuils: (s => (memesSeuils(s, seuilsClasse(c)) ? undefined : s))([+r.data.s2, +r.data.s3, +r.data.s4].sort((x, y) => x - y)),
    });
    // Parties retirées : leurs points sont effacés ; les totaux des élèves déjà notés par parties sont recalculés.
    // (Plus aucune partie : les totaux restent, comme des notes ordinaires.)
    const gardees = new Set([...parties.map(clePartie), ...(lien ? parties.map(cleBrut) : [])]);
    const notesParties = n => n.evalId === enreg.id && /^(part|brut):/.test(n.attendu || '');
    const notesParEleve = new Set(Donnees.liste('notes', n => notesParties(n) && n.valeur !== '').map(n => n.eleveId));
    supprimerNotes(n => notesParties(n) && !gardees.has(n.attendu));
    // Barème (nouveau ou mis à jour) : les points sont recalculés d'après ce qui avait été saisi.
    if (lien && lien !== e.bareme) for (const el of elevesDe(c.id)) recalculerBareme(enreg, el.id);
    if (parties.length) {
      for (const el of elevesDe(c.id)) {
        const note = Donnees.note(enreg.id, el.id), total = totalParties(enreg, el.id);
        // Seulement les élèves notés par parties (une note entrée avant la décomposition reste telle quelle).
        if (notesParEleve.has(el.id) && nombre(note) !== null && total !== note) Donnees.ecrireNote(enreg.id, el.id, total);
      }
    }
    // Notes déjà saisies (ou seuils modifiés) : on met à jour les degrés vides ou pré-remplis.
    for (const el of elevesDe(c.id)) preremplirDegres(enreg, el.id);
    // Date hors de la période affichée : l'évaluation disparaîtrait de la grille sans explication.
    const vue = periodeAffichee(), sa = periodeDe(enreg.date);
    if (vue !== 'annee' && sa !== vue) {
      const code = periodesAnnee().find(p => p.id === sa)?.code;
      toast(`« ${enreg.titre} » est rangée ${code ? 'dans le ' + code : 'hors période (sans date)'} d’après sa date : choisis « Toute l’année » pour la voir.`);
    }
  }
  rendre();
}

// Résumé des compétences d'une évaluation, pour l'en-tête de la grille.
function resumeCompetences(e) {
  const attendus = (e.competences || []).map(REFERENTIEL.attendu).filter(Boolean);
  const libres = (e.competencesLibres || '').split('\n').map(s => s.trim()).filter(Boolean);
  const codes = [...new Set(attendus.map(a => a.code))];
  const court = [e.ca, codes.join(' '), libres.length ? `+${libres.length}` : ''].filter(Boolean).join(' · ');
  const detail = [
    e.ca && REFERENTIEL.refs[e.referentiel]?.champs[e.ca] ? `${e.ca} — ${REFERENTIEL.refs[e.referentiel].champs[e.ca].titre}` : '',
    ...attendus.map(a => `${a.code} : ${a.texte}`),
    ...libres.map(l => `• ${l}`),
  ].filter(Boolean).join('\n');
  return { court, detail };
}

const CHAMPS_ELEVE = `
  <div class="ligne">
    <label>Nom<input name="nom" class="majuscules" required autofocus autocapitalize="characters"></label>
    <label>Prénom<input name="prenom"></label>
    <label class="etroit">Sexe<select name="sexe"><option value="">—</option><option>F</option><option>G</option></select></label>
  </div>
  <div class="ligne">
    <label class="case"><input type="checkbox" name="pai"> <span class="badge-pai">PAI</span> Projet d’accueil individualisé</label>
    <label class="case"><input type="checkbox" name="bep"> <span class="badge-bep">BEP</span> Besoin éducatif particulier</label>
  </div>
  <label>Remarques<input name="remarque" placeholder="santé, inaptitude…"></label>`;

// Saisie à la chaîne : après chaque élève ajouté, la fenêtre se rouvre vide pour le suivant.
async function ajouterEleve() {
  const c = classeActive();
  for (let ajoutes = 0; ; ajoutes++) {
    const titre = ajoutes ? `Nouvel élève — ${ajoutes} ajouté${ajoutes > 1 ? 's' : ''}` : 'Nouvel élève';
    const { resultat } = ouvrirModale(titre, CHAMPS_ELEVE + '<p class="aide">Entrée = champ suivant · sur le dernier champ, Entrée ajoute l’élève et passe au suivant.</p>',
      '<span class="espace"></span><button type="button" data-fermer>Terminer</button><button value="ok" class="primaire">Ajouter ↵</button>');
    const r = await resultat;
    if (r.action !== 'ok') return;
    Donnees.ecrire('eleves', {
      id: Donnees.nouvelId(), classeId: c.id, ordre: prochainOrdre(c.id), nom: majuscules(r.data.nom), prenom: r.data.prenom.trim(),
      sexe: r.data.sexe, pai: r.data.pai === 'on', bep: r.data.bep === 'on', remarque: r.data.remarque.trim(),
    });
    rendre();
  }
}

// Noms de famille toujours en majuscules (accents compris : « Lefèvre » → « LEFÈVRE »).
const majuscules = s => (s || '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('fr');

function migrerNoms() {
  for (const el of Donnees.liste('eleves', e => e.nom && e.nom !== majuscules(e.nom))) {
    Donnees.ecrire('eleves', { ...el, nom: majuscules(el.nom) });
  }
}

const normSexe = s => {
  s = (s || '').trim().toUpperCase();
  return s.startsWith('F') ? 'F' : s.startsWith('G') || s.startsWith('M') ? 'G' : '';
};

// Une ligne par élève : « NOM Prénom » (format Pronote) ou « Nom;Prénom;Sexe » / colonnes de tableur.
function analyserListe(texte) {
  return texte.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(ligne => {
    const morceaux = ligne.split(/\t|;|,/).map(s => s.trim()).filter(Boolean);
    if (morceaux.length >= 2) return { nom: morceaux[0], prenom: morceaux[1], sexe: normSexe(morceaux[2]) };
    const mots = ligne.split(/\s+/);
    let i = 0;
    while (i < mots.length - 1 && /\p{L}/u.test(mots[i]) && mots[i] === mots[i].toLocaleUpperCase('fr')) i++;
    if (i === 0) i = 1;
    return { nom: mots.slice(0, i).join(' '), prenom: mots.slice(i).join(' '), sexe: '' };
  });
}

async function collerListe() {
  const c = classeActive();
  const { resultat } = ouvrirModale(`Coller une liste — ${c.nom}`, `
    <p class="aide">Un élève par ligne : <b>NOM Prénom</b> (comme dans Pronote), ou <b>Nom;Prénom;Sexe</b>, ou des colonnes copiées d’un tableur.</p>
    <textarea name="liste" rows="12" required autofocus placeholder="DUPONT Léa&#10;MARTIN Hugo&#10;…"></textarea>`,
  boutonsModale('Ajouter les élèves'));
  const r = await resultat;
  if (r.action !== 'ok') return;
  const eleves = analyserListe(r.data.liste);
  // En ordre personnalisé, la liste collée garde son ordre (ex. ordre Pronote), à la suite des élèves existants.
  let ordre = prochainOrdre(c.id);
  for (const el of eleves) Donnees.ecrire('eleves', { id: Donnees.nouvelId(), classeId: c.id, remarque: '', ...el, nom: majuscules(el.nom), ordre: ordre++ });
  toast(`${eleves.length} élève${eleves.length > 1 ? 's' : ''} ajouté${eleves.length > 1 ? 's' : ''}.`, 'ok');
  rendre();
}

async function supprimerEleve(id) {
  const el = Donnees.get('eleves', id);
  if (!(await confirmer(`Supprimer ${el.nom} ${el.prenom} et ses notes ?`))) return;
  supprimerNotes(n => n.eleveId === id);
  for (const s of Donnees.liste('suivis', x => x.eleveId === id)) Donnees.supprimer('suivis', s.id);
  Donnees.supprimer('eleves', id);
  supprimerDocumentsInutilises(idsDocsBesoins(el));
  rendre();
}

// Notes, degrés et données d'entraînement : supprimés avec leur élève, évaluation ou séance
// (sinon ils resteraient dans le carnet et sur la clé).
function supprimerNotes(filtre) {
  for (const n of Donnees.liste('notes', filtre)) Donnees.supprimer('notes', n.id);
}

// Notes restées orphelines (élève, évaluation ou séance supprimés par une version précédente).
function migrerNotesOrphelines() {
  supprimerNotes(n => !Donnees.get('eleves', n.eleveId) || !(Donnees.get('evals', n.evalId) || Donnees.get('seances', n.evalId)));
}

/* ---------- Clé USB ---------- */

// Mot de passe du carnet (gardé en mémoire le temps de la session).
//   pourEnregistrer : on va chiffrer avec ce mot de passe. Si cet appareil connaît déjà le mot de passe du carnet
//     (témoin), on le redemande et on le vérifie : une faute de frappe ne crée pas un 2e mot de passe.
//     Sinon (tout premier enregistrement sur cet appareil), on le fait taper deux fois.
//   Pour lire la clé, pas de vérification ici : c'est le fichier lui-même qui dit si le mot de passe est bon.
async function obtenirMdp(pourEnregistrer, aide = '') {
  if (mdpSession) return mdpSession;
  const temoin = Donnees.meta().temoinMdp;
  const nouveau = pourEnregistrer && !temoin;
  const { resultat } = ouvrirModale(nouveau ? 'Mot de passe du carnet' : 'Déverrouiller le carnet', `
    <p class="aide">${nouveau
    ? 'Il chiffre le fichier enregistré (clé, dossier ou Drive) : sans lui, personne ne peut lire les données des élèves.<br>'
      + '<b>Tu as déjà un carnet enregistré sur un autre appareil ? Mets le même mot de passe.</b><br>'
      + 'Note-le bien : sans lui, impossible de récupérer le carnet.'
    : aide || 'Le mot de passe de ton carnet (le même sur tous tes appareils).'}</p>
    <label>Mot de passe<input type="password" name="mdp" required autofocus minlength="${nouveau ? 6 : 1}" autocomplete="${nouveau ? 'new-password' : 'current-password'}"></label>
    ${nouveau ? '<label>Confirmer<input type="password" name="mdp2" required autocomplete="new-password"></label>' : ''}`,
  boutonsModale('Valider'));
  const r = await resultat;
  if (r.action !== 'ok') throw new Annule();
  if (nouveau && r.data.mdp !== r.data.mdp2) {
    toast('Les deux mots de passe ne correspondent pas.', 'erreur');
    return obtenirMdp(pourEnregistrer, aide);
  }
  if (pourEnregistrer && temoin && !(await Cle.verifierTemoin(r.data.mdp, temoin))) {
    toast(`Ce n’est pas le mot de passe de ton carnet. (Changé de mot de passe ? Fais d’abord « Récupérer » ${destEnr().depuis}.)`, 'erreur');
    return obtenirMdp(pourEnregistrer, aide);
  }
  mdpSession = r.data.mdp;
  if (nouveau) memoriserTemoin(mdpSession);
  return mdpSession;
}

// Garde le témoin du mot de passe qui ouvre (ou va chiffrer) le carnet de la clé.
// Calcul un peu long : fait en arrière-plan, sans bloquer l'appli.
function memoriserTemoin(mdp) {
  const temoin = Donnees.meta().temoinMdp;
  (async () => {
    if (temoin && (await Cle.verifierTemoin(mdp, temoin))) return; // déjà le bon
    Donnees.reglerMeta('temoinMdp', await Cle.creerTemoin(mdp));
  })().catch(e => console.warn('Témoin du mot de passe non enregistré :', e));
}

// Mise à jour des données des anciennes versions (au démarrage et après chaque fichier réuni).
function migrerTout() {
  migrerCodes();
  migrerNoms();
  migrerSeuils();
  migrerSeances();
  migrerGroupes();
  migrerNotesOrphelines();
  completerExemplesPP(); // (classes exemples d'avant l'espace professeur principal : exemple.js)
  completerPortraitsExemple(); // (et d'avant leur trombinoscope dessiné)
  migrerReglagePP(); // (anciens réglages de base de l'appréciation générale : pp.js)
  reparerDatesDispense();
  purgerJustificatifs(); // (fin d'année : justificatifs de dispense des années passées effacés — justificatif.js)
  justifierAbsencesDispenses(); // (absences pendant une dispense → « Dispensé », aussi celles venues de l'autre appareil)
}

// Déchiffre un fichier de la clé et le fusionne avec le carnet de cet appareil.
//   sauvegarde : fichier choisi à la main (ex. une ancienne copie datée, peut-être chiffrée avec un ancien mot de passe) :
//   son mot de passe ne devient pas celui du carnet (ni témoin, ni mot de passe de la session).
async function importerTexte(texte, { sauvegarde = false } = {}) {
  const avant = mdpSession;
  for (;;) {
    const mdp = await obtenirMdp(false, sauvegarde
      ? 'Le mot de passe de ce fichier. S’il date d’avant un changement de mot de passe, tape l’ancien.' : '');
    try {
      const n = Donnees.fusionner(await Cle.dechiffrer(texte, mdp));
      migrerTout();
      if (sauvegarde) mdpSession = avant;
      else memoriserTemoin(mdp); // ce mot de passe ouvre le carnet de la clé : c'est désormais le bon
      return { mdp, n };
    } catch (e) {
      if (!(e instanceof Cle.ErreurMdp)) throw e;
      mdpSession = null;
      toast('Mot de passe incorrect.', 'erreur');
    }
  }
}

// (Clé qui ne répond pas : l'étape bloquée, en plus du message général.)
const detailDelai = e => (/ne répond pas/.test(e?.message) ? '\n' + e.message : '');

// Ordinateur : lit carnet-eps.json dans le dossier de la clé, fusionne, puis réécrit le tout
// (avec, sur demande, une copie datée dans « Sauvegardes »).
async function synchroniser(dossier, { silencieux = false, copie = false, annexes: avecAnnexes = true } = {}) {
  const x = destEnr();
  if (!(await Cle.autoriser(dossier))) throw new Error(`Accès au dossier refusé (${x.nom}).`);
  let h, texte;
  try {
    h = await Cle.fichierCarnet(dossier);
    texte = await Cle.lire(h);
  } catch (e) {
    throw new Error(`Dossier introuvable : ${x.verifier}.${detailDelai(e)}`);
  }
  // Clé USB seulement : relecture après écriture, carnet abîmé repris, message de retrait.
  const surCle = destinationActive() === 'cle';
  let reprise = null;
  if (surCle && texte.trim() && !Cle.carnetLisible(texte)) {
    if (silencieux) throw new Cle.ErreurCarnetAbime('Carnet de la clé illisible.');
    reprise = await reprendreCarnetAbime(dossier, h);
    texte = reprise.texte;
  }
  // Récupérer / Enregistrer (pas l'enregistrement automatique) : en plus de carnet-eps.json, on réunit les
  // autres carnets posés à côté ou dans « Sauvegardes » (ex. le fichier enregistré sur la tablette).
  // Chacun est réuni une fois, quelle que soit sa date (carnet-eps.json a pu être réécrit entre-temps par
  // l'enregistrement automatique) ; réunir ne peut rien écraser. Les copies datées de l'ordinateur sont écartées.
  const dejaVus = Donnees.meta().carnetsReunis || {};
  const autres = silencieux ? [] : await Cle.autresCarnets(dossier);
  const plusRecents = autres.filter(c => dejaVus[c.nom] !== c.date).sort((a, b) => b.date.localeCompare(a.date));
  const aReunir = [...(texte.trim() ? [{ nom: Cle.NOM_FICHIER, texte }] : []), ...plusRecents];
  let mdp, n = 0;
  const repris = [], ignores = [];
  // Fichiers de la tablette dont le contenu est déjà dans le carnet (réunis maintenant ou lors d'une fois précédente).
  const tabletteReunis = autres.filter(c => Cle.estFichierTablette(c.fichier) && dejaVus[c.nom] === c.date);
  for (const c of aReunir) {
    if (!mdp) {
      // Le premier fichier donne le mot de passe (demandé si besoin, vérifié par le fichier lui-même).
      const r = await importerTexte(c.texte);
      ({ mdp } = r);
      n += r.n;
    } else {
      try {
        n += Donnees.fusionner(await Cle.dechiffrer(c.texte, mdp));
      } catch (e) {
        if (!(e instanceof Cle.ErreurMdp)) throw e;
        ignores.push(c); // chiffré avec un autre mot de passe (ex. l'ancien, avant un changement)
        continue;
      }
    }
    if (c.nom !== Cle.NOM_FICHIER) repris.push(c.nom);
    if (c.fichier && Cle.estFichierTablette(c.fichier)) tabletteReunis.push(c);
  }
  // Fichiers chiffrés avec un autre mot de passe : on demande lequel, plutôt que de les laisser de côté.
  while (ignores.length && !silencieux) {
    const autre = await demanderAutreMdp(ignores);
    if (!autre) break;
    const avantEssai = ignores.length;
    for (const c of [...ignores]) {
      try { n += Donnees.fusionner(await Cle.dechiffrer(c.texte, autre)); } catch (e) { if (!(e instanceof Cle.ErreurMdp)) throw e; continue; }
      ignores.splice(ignores.indexOf(c), 1);
      repris.push(c.nom);
      if (c.fichier && Cle.estFichierTablette(c.fichier)) tabletteReunis.push(c);
    }
    if (ignores.length === avantEssai) toast('Ce mot de passe n’ouvre aucun de ces fichiers.', 'erreur');
  }
  if (aReunir.length > 1) migrerTout();
  // (Un fichier laissé de côté n'est pas noté « réuni » : il sera proposé à nouveau la prochaine fois.)
  const reunis = plusRecents.filter(c => !ignores.includes(c));
  if (reunis.length) {
    Donnees.reglerMeta('carnetsReunis', { ...dejaVus, ...Object.fromEntries(reunis.map(c => [c.nom, c.date])) });
  }
  if (!mdp) mdp = await obtenirMdp(true);
  const sortie = await Cle.chiffrer(Donnees.exporter(), mdp);
  let nomCopie = null;
  try {
    await (surCle ? Cle.ecrireVerifie : Cle.ecrire)(h, sortie);
    if (copie) nomCopie = await Cle.copieDatee(dossier, sortie, { verifier: surCle });
  } catch (e) {
    if (e instanceof Cle.ErreurRelecture) throw new Error('⚠ Le fichier écrit sur la clé n’est pas correct. Ne retire pas la clé et touche à nouveau « Enregistrer ».');
    throw new Error(`Impossible d’écrire ${x.sur} (${x.verifier} ; protégé en écriture ?).${detailDelai(e)}`);
  }
  let supprimes = 0;
  if (copie) {
    try { await Cle.nettoyerCopies(dossier); } catch (e) { console.warn('Ménage des copies datées impossible :', e); }
    // Fichiers de la tablette repris : leur contenu est dans carnet-eps.json et dans la copie datée qui vient
    // d'être faite → on les retire de la clé (un fichier ignoré, ex. autre mot de passe, n'est jamais supprimé).
    for (const c of tabletteReunis) {
      try { await c.rep.removeEntry(c.fichier); supprimes++; } catch (e) { console.warn('Fichier de la tablette non supprimé :', c.nom, e); }
    }
  }
  // Enregistrement couplé : les autres dossiers retenus et joignables (clé branchée, Drive…) — enregistrement.js.
  let annexes = null;
  if (avecAnnexes) {
    try { annexes = await enregistrerAnnexes(dossier, mdp, { silencieux, copie }); n += annexes.n; } catch (e) { console.warn('Enregistrement couplé impossible :', e); }
  }
  if (!silencieux) etatAuto = null;
  const envoye = texteChangements(Donnees.marquerEnvoi());
  if (silencieux && !n) return; // ne pas redessiner : la saisie en cours n'est pas interrompue
  rendre();
  if (silencieux) return;
  const recup = n ? ` · ${n} élément${n > 1 ? 's' : ''} récupéré${n > 1 ? 's' : ''}` : '';
  toast(`${x.icone} Enregistré ${x.sur} ✔ (dossier « ${dossier.name} »)${recup}`
    + `\n${envoye ? '⬆ Envoyé : ' + envoye : 'Rien de nouveau à envoyer depuis cet appareil.'}`
    + (repris.length ? `\nRepris aussi : ${repris.join(', ')}` : '')
    + (annexes && texteAnnexes(annexes) ? '\n' + texteAnnexes(annexes) : '')
    + (supprimes ? `\n${supprimes} fichier${supprimes > 1 ? 's' : ''} de la tablette retiré${supprimes > 1 ? 's' : ''} du dossier (contenu gardé dans le carnet)` : '')
    + (ignores.length ? `\n⚠ Laissé de côté (autre mot de passe) : ${ignores.map(c => c.nom).join(', ')}` : '')
    + (reprise ? `\n⚠ Fichier abîmé gardé de côté : ${reprise.nomAbime}${reprise.copie ? ` · repris depuis la copie ${reprise.copie.nom}` : ''}` : '')
    + (surCle && !annexes?.principalNonVerifie ? '\n✅ Fichier vérifié. ' + conseilEjecter() : '')
    + (annexes?.principalNonVerifie ? '\n⚠ La dernière écriture sur la clé n’a pas été vérifiée : ne la retire pas et touche à nouveau « Enregistrer ».' : ''),
  ignores.length || annexes?.principalNonVerifie ? 'erreur' : 'ok', surCle ? 10000 : null);
  return { ignores: ignores.map(c => c.nom) };
}

// Clé USB : carnet-eps.json illisible (enregistrement interrompu…). On le met de côté sans rien effacer, puis on
// reprend la dernière copie datée lisible ; la réunion garde ce qui est plus récent sur cet appareil.
async function reprendreCarnetAbime(dossier, h) {
  const copie = await Cle.derniereCopieLisible(dossier);
  if (!copie && !Donnees.liste('classes').length) {
    throw new Error('Le carnet de la clé est abîmé et aucune copie lisible n’a été trouvée. Rien n’a été modifié.');
  }
  const { resultat } = ouvrirModale('⚠ Le carnet de la clé est abîmé', `
    <p><b>carnet-eps.json</b> ne peut pas être lu : un enregistrement a sans doute été interrompu, par exemple si la clé a été retirée trop tôt.</p>
    <p><b>Rien ne sera effacé.</b> L’appli garde ce fichier de côté, puis ${copie
    ? `reprend la dernière copie lisible, <b>${esc(copie.date ? dateHeure(Date.parse(copie.date)) : copie.nom)}</b>`
    : 'enregistre le carnet de cet appareil'}.</p>
    <p class="aide">Ce qui est plus récent sur cet appareil est gardé. Si ton dernier travail a été fait ailleurs, il reviendra quand tu enregistreras depuis cet autre appareil.</p>`,
  boutonsModale('Mettre de côté et continuer'));
  if ((await resultat).action !== 'ok') throw new Annule();
  return { nomAbime: await Cle.mettreDeCote(dossier, h), texte: copie?.texte || '', copie };
}

// Fichiers de la clé chiffrés avec un autre mot de passe que celui du carnet : on demande lequel.
async function demanderAutreMdp(fichiers) {
  const { resultat } = ouvrirModale('Fichier avec un autre mot de passe', `
    <p>${fichiers.length > 1 ? `${fichiers.length} fichiers de la clé ont été enregistrés` : 'Un fichier de la clé a été enregistré'}
      avec un <b>autre mot de passe</b> — sans doute l’<b>ancien</b>, avant un changement de mot de passe :</p>
    <ul class="bilan-import">${fichiers.slice(0, 8).map(c => `<li>${esc(c.nom)}</li>`).join('')}${fichiers.length > 8 ? '<li>…</li>' : ''}</ul>
    <label>Mot de passe de ${fichiers.length > 1 ? 'ces fichiers' : 'ce fichier'}<input type="password" name="mdp" required autofocus autocomplete="off"></label>
    <p class="aide">« Passer » les laisse sur la clé sans les reprendre : ils seront proposés à nouveau la prochaine fois.</p>`,
  '<span class="espace"></span><button type="button" data-fermer>Passer</button><button value="ok" class="primaire">Reprendre</button>');
  const r = await resultat;
  return r.action === 'ok' ? r.data.mdp : null;
}

/* ---------- Changer le mot de passe du carnet (⚙ Réglages → Sécurité) ----------
   Sur ordinateur seulement (accès direct à la clé). Dans l'ordre :
   1. vérifie l'ancien mot de passe ; 2. réunit tout ce qui est sur la clé avec l'ancien (fichiers de la tablette
   compris : rien ne se perd) ; 3. réécrit carnet-eps.json (et une copie datée) avec le nouveau ;
   4. sur demande, rechiffre les anciennes copies datées de « Sauvegardes » ; 5. retient le nouveau sur cet appareil.
   Les autres appareils le prennent au prochain « Récupérer depuis la clé » (en tapant le nouveau mot de passe). */
async function changerMotDePasse() {
  if (!Cle.accesDirect) {
    ouvrirModale('Changer le mot de passe', `
      <p>Le changement de mot de passe se fait <b>sur l’ordinateur</b>, clé branchée : c’est lui qui réécrit le carnet de la clé.</p>
      <p class="aide">Ensuite, sur cet appareil : bouton 🔑 › « Récupérer depuis la clé », et tape le <b>nouveau</b> mot de passe.</p>`,
    '<span class="espace"></span><button type="button" data-fermer class="primaire">Compris</button>');
    return;
  }
  const { d, resultat } = ouvrirModale('Changer le mot de passe du carnet', `
    <p class="aide">Branche ta clé. Le carnet de la clé sera réécrit avec le nouveau mot de passe, après avoir repris tout ce
      qui s’y trouve (y compris les fichiers déposés par la tablette).</p>
    <label>Mot de passe actuel<input type="password" name="ancien" required autofocus autocomplete="current-password"></label>
    <label>Nouveau mot de passe<input type="password" name="nouveau" required minlength="8" autocomplete="new-password"></label>
    <label>Nouveau mot de passe (encore)<input type="password" name="nouveau2" required minlength="8" autocomplete="new-password"></label>
    <p class="aide">Au moins 8 caractères. Le plus sûr : une petite phrase facile à retenir (ex. « LeHandDuJeudiMatin! »).
      Note-le bien : sans lui, le carnet de la clé est illisible, pour toi aussi.</p>
    <label class="case"><input type="checkbox" name="copies" checked> Rechiffrer aussi les anciennes copies datées (dossier « Sauvegardes »)
      avec le nouveau mot de passe <span class="aide">— sinon il faudra l’ancien pour en ouvrir une</span></label>`,
  boutonsModale('Changer le mot de passe'));
  const r = await resultat;
  if (r.action !== 'ok') return;
  const { ancien, nouveau, nouveau2 } = r.data;
  if (nouveau !== nouveau2) { toast('Les deux nouveaux mots de passe ne correspondent pas.', 'erreur'); return changerMotDePasse(); }
  if (nouveau === ancien) { toast('Le nouveau mot de passe est le même que l’actuel.', 'erreur'); return changerMotDePasse(); }

  let dossier = await Cle.dossierMemorise(cleDossierDest());
  if (dossier && Cle.estDossierCopies(dossier)) dossier = null;
  if (!dossier) dossier = await choisirDossierCle();
  if (!(await Cle.autoriser(dossier))) throw new Error('Accès au dossier de la clé refusé.');

  // 1. L'ancien mot de passe doit ouvrir le carnet de la clé (ou, clé vide, correspondre à celui de cet appareil).
  let texte = '';
  try { texte = await Cle.lire(await Cle.fichierCarnet(dossier)); } catch { throw new Error('Dossier introuvable : vérifie que la clé est bien branchée.'); }
  try {
    if (texte.trim()) await Cle.dechiffrer(texte, ancien);
    else if (Donnees.meta().temoinMdp && !(await Cle.verifierTemoin(ancien, Donnees.meta().temoinMdp))) throw new Cle.ErreurMdp();
  } catch (e) {
    if (e instanceof Cle.ErreurMdp) { toast('Ce n’est pas le mot de passe actuel du carnet.', 'erreur'); return; }
    throw e;
  }

  await actionCle(async () => {
    // 2. Tout réunir avec l'ancien mot de passe (rien ne se perd).
    mdpSession = ancien;
    const bilan = await synchroniser(dossier, { copie: true });
    // 3. Réécrire le carnet de la clé avec le nouveau.
    const sortie = await Cle.chiffrer(Donnees.exporter(), nouveau);
    try {
      await Cle.ecrire(await Cle.fichierCarnet(dossier), sortie);
      await Cle.copieDatee(dossier, sortie);
    } catch {
      throw new Error('Impossible d’écrire sur la clé : le mot de passe n’a PAS été changé (le carnet de la clé garde l’ancien).');
    }
    // Les autres dossiers retenus et joignables (déjà réunis à l'étape 2) passent aussi au nouveau mot de passe.
    for (const { dossier: autre } of await dossiersAnnexes(dossier)) {
      try { if ((await autre.queryPermission({ mode: 'readwrite' })) === 'granted') await Cle.ecrire(await Cle.fichierCarnet(autre), sortie); } catch { /* absent : il gardera l'ancien */ }
    }
    // 5. Le nouveau devient celui de cet appareil.
    mdpSession = nouveau;
    Donnees.reglerMeta('temoinMdp', await Cle.creerTemoin(nouveau));
    Donnees.marquerEnvoi();
    // 4. Anciennes copies datées.
    let rechiffrees = 0, autres = 0;
    if (r.data.copies === 'on') {
      for (const { h } of await Cle.copiesDatees(dossier)) {
        try {
          const t = await Cle.lire(h);
          await Cle.ecrire(h, await Cle.rechiffrer(t, ancien, nouveau));
          rechiffrees++;
        } catch (e) {
          if (!(e instanceof Cle.ErreurMdp)) console.warn('Copie datée non rechiffrée :', e);
          autres++; // déjà au nouveau mot de passe, ou encore plus ancien : laissée telle quelle
        }
      }
    }
    ouvrirModale('Mot de passe changé ✔', `
      <p>Le carnet de la clé est maintenant chiffré avec le <b>nouveau mot de passe</b>.</p>
      ${r.data.copies === 'on' ? `<p class="aide">${rechiffrees} copie${rechiffrees > 1 ? 's' : ''} datée${rechiffrees > 1 ? 's' : ''} rechiffrée${rechiffrees > 1 ? 's' : ''}${autres ? ` · ${autres} laissée${autres > 1 ? 's' : ''} telle${autres > 1 ? 's' : ''} quelle${autres > 1 ? 's' : ''} (déjà au nouveau mot de passe, ou plus anciennes)` : ''}.</p>` : ''}
      ${bilan?.ignores?.length ? `<p class="attention">⚠ Restés sur la clé avec un autre mot de passe : ${esc(bilan.ignores.join(', '))}</p>` : ''}
      <h3>Sur tes autres appareils (tablette, autre ordinateur)</h3>
      <p>Bouton 🔑 › <b>« Récupérer depuis la clé »</b>, et tape le <b>nouveau</b> mot de passe : l’appareil le retient.</p>
      <p class="aide">Si un appareil dépose encore un fichier avec l’ancien mot de passe, l’ordinateur te demandera l’ancien pour le reprendre.</p>`,
    '<span class="espace"></span><button type="button" data-fermer class="primaire">OK</button>');
  });
}

// Bouton 💾 : sur ordinateur, enregistre dans le dossier de la clé (choisi la première fois) ;
// sur tablette, prépare le fichier à enregistrer sur la clé.
async function sauvegarder() {
  if (!(await destinationConnue())) throw new Annule(); // 1er enregistrement : où ? (enregistrement.js)
  if (!Cle.accesDirect) return exporterTablette();
  let dossier = await Cle.dossierMemorise(cleDossierDest());
  // « Sauvegardes » mémorisé par erreur (anciennes versions) : on l'oublie et on redemande le bon dossier.
  if (dossier && Cle.estDossierCopies(dossier)) dossier = null;
  if (!dossier) dossier = await choisirDossierCle();
  await synchroniser(dossier, { copie: true });
}

// Choix du dossier du carnet (ordinateur) selon l'endroit choisi, avec une explication avant et des garde-fous après.
const CONSIGNES_DOSSIER = {
  cle: ['Dossier du carnet sur la clé', 'va dans le dossier de ta <b>clé USB</b> qui contient <b>carnet-eps.json</b> et le dossier <b>Sauvegardes</b>'
    + ' (ou crée-y un dossier « Carnet EPS » la première fois)'],
  dossier: ['Dossier du carnet sur cet ordinateur', 'choisis un dossier de cet ordinateur, par exemple <b>Documents</b> › <b>Carnet EPS</b>'
    + ' (bouton « Nouveau dossier » pour le créer la première fois)'],
  drive: ['Dossier du carnet sur le Drive', 'ouvre le dossier de ton <b>Drive</b> sur cet ordinateur (« Google Drive », « OneDrive »… dans le menu de gauche),'
    + ' puis un dossier <b>Carnet EPS</b> (« Nouveau dossier » pour le créer la première fois). Le logiciel du Drive doit être installé sur l’ordinateur'],
};
// Dossier conseillé dans les consignes : « Carnet EPS », « Carnet SVT »… selon la discipline du carnet.
const nomDossierCarnet = texte => texte.split('Carnet EPS').join(profil().carnet);
async function choisirDossierCle() {
  const [titre, consigne] = CONSIGNES_DOSSIER[destinationActive()];
  const ou = nomDossierCarnet(consigne);
  const { resultat } = ouvrirModale(titre, `
    <p>Dans la fenêtre qui va s’ouvrir, ${ou}, puis clique sur <b>« Sélectionner un dossier »</b>.</p>
    <p class="aide">On choisit bien un <b>dossier</b>, pas un fichier : l’appli y range elle-même <b>carnet-eps.json</b> (ton carnet)
      et le dossier <b>Sauvegardes</b> (copies datées).</p>
    <p class="aide">Les fichiers n’y sont pas affichés, seulement les dossiers : c’est normal.
      N’entre pas dans « Sauvegardes ». L’appli s’en souviendra pour la suite.</p>`,
  boutonsModale('Choisir le dossier'));
  if ((await resultat).action !== 'ok') throw new Annule();
  const dossier = await Cle.choisirDossier();
  if (Cle.estDossierCopies(dossier)) {
    throw new Error('Ça, c’est le dossier des copies datées. Recommence et choisis le dossier juste au-dessus, celui qui contient « Sauvegardes ».');
  }
  if (!(await Cle.contientCarnet(dossier))
    && !(await confirmer(`Il n’y a pas de carnet dans « ${dossier.name} ». En commencer un nouveau dans ce dossier ?`, 'Oui, ici'))) {
    throw new Annule();
  }
  await Cle.memoriser(dossier, cleDossierDest());
  return dossier;
}

// Ordinateur : après chaque modification, enregistrement automatique sur la clé
// (une fois le carnet déverrouillé dans la session et l'accès au fichier autorisé).
let minuteurAuto = null;
let etatAuto = null; // null | 'encours' | 'erreur'
let actionCleEnCours = false; // Enregistrer / Récupérer lancé à la main (actionCle)
// Tablette dont le navigateur ouvre les dossiers (Chrome Android récent) : elle fonctionne comme un ordinateur,
// mais la clé n'y reste pas branchée et l'autorisation du dossier se perd dès que l'appli est fermée.
// L'enregistrement automatique y échoue donc souvent sans bruit : on la traite comme une tablette pour les rappels.
// Une page web ne peut pas éjecter une clé (le navigateur l'interdit) : on dit où le faire, selon l'appareil.
const conseilEjecter = () => (Cle.accesDirect && !tabletteDossier()
  ? 'Pour la retirer : icône de la clé en bas à droite de Windows (près de l’heure) › « Éjecter », puis débranche-la.'
  : 'Pour la retirer : sur Android, notification « Clé USB » (glisse depuis le haut de l’écran) › « Éjecter » ; sur iPad, débranche-la simplement.');
let dernierAvisAutorisation = 0; // (avis « pas enregistré » : au plus un toutes les 10 min)
const tabletteDossier = () => Cle.accesDirect && matchMedia('(hover: none) and (pointer: coarse)').matches;

// immediat : sans attendre les 4 s (l'appli passe en arrière-plan : elle peut être arrêtée juste après).
function planifierSauvegardeAuto({ immediat = false } = {}) {
  const m = Donnees.meta();
  if (!Cle.accesDirect || !mdpSession || etatAuto === 'encours' || m.modifieLe <= m.dernierEnvoi) return;
  clearTimeout(minuteurAuto);
  minuteurAuto = setTimeout(async () => {
    const dossier = await Cle.dossierMemorise(cleDossierDest());
    if (!dossier || Cle.estDossierCopies(dossier)) return;
    if ((await dossier.queryPermission({ mode: 'readwrite' })) !== 'granted') {
      // (autorisation perdue : rien n'est écrit — sur tablette, on le dit au lieu de se taire)
      if (tabletteDossier() && Date.now() - dernierAvisAutorisation > 10 * 60000) dernierAvisAutorisation = Date.now(), notifAuto(`${destEnr().icone} Pas enregistré ${destEnr().sur} : touche « Enregistrer » avant de débrancher la clé.`, true);
      return;
    }
    etatAuto = 'encours';
    majPastille();
    try {
      await synchroniser(dossier, { silencieux: true });
      etatAuto = null;
      notifAuto(`💾 Enregistrement automatique ${destEnr().sur} ✔ ${heure(Date.now())}`);
    } catch (e) {
      console.warn('Sauvegarde automatique impossible :', e);
      etatAuto = 'erreur';
      notifAuto(e instanceof Cle.ErreurCarnetAbime ? '⚠ Le carnet de la clé est abîmé : touche « Enregistrer » pour le réparer.'
        : `⚠ Enregistrement automatique impossible : ${destEnr().verifier}.`, true);
    }
    majPastille();
    planifierSauvegardeAuto(); // des modifications faites pendant l'enregistrement
  }, immediat ? 0 : 4000);
}

// sauvegarde : fichier choisi dans « Aide et dépannage » (ex. ancienne copie datée) — voir importerTexte.
async function importerFichier(fichier, { sauvegarde = false } = {}) {
  return importerFichiers([fichier], { sauvegarde });
}

// Tablette : on peut choisir plusieurs .json d'un coup (voire tout le dossier). Ils sont réunis du plus ancien au plus
// récent (date écrite dans l'en-tête de chaque carnet) ; la réunion garde toujours la version la plus récente de chaque
// information : choisir un fichier ancien en trop ne fait rien perdre. Les fichiers qui ne sont pas des carnets sont ignorés.
async function importerFichiers(fichiers, { sauvegarde = false } = {}) {
  const lus = [];
  for (const f of fichiers) {
    const texte = await f.text();
    lus.push({ nom: f.name, texte, date: Cle.dateCarnet(texte) || new Date(f.lastModified).toISOString() });
  }
  lus.sort((a, b) => a.date.localeCompare(b.date));
  let n = 0;
  const repris = [], ignores = [], recents = [];
  for (const c of lus) {
    try {
      n += (await importerTexte(c.texte, { sauvegarde })).n;
      repris.push(c);
    } catch (e) {
      if (e instanceof Annule) throw e;
      if (e instanceof Cle.ErreurVersion) { recents.push({ nom: c.nom, message: e.message }); continue; }
      ignores.push(c.nom); // pas un carnet de l'appli
    }
  }
  rendre();
  if (!repris.length && recents.length) throw new Error(recents[0].message);
  if (recents.length) toast(`Pas récupéré (version plus récente de l’appli : mets à jour cet appareil) : ${recents.map(r => r.nom).join(', ')}`, 'erreur');
  if (!repris.length) throw new Error(`Aucun carnet lisible dans ${lus.length > 1 ? 'ces fichiers' : 'ce fichier'} : choisis un fichier carnet-eps….json.`);
  const recent = repris[repris.length - 1];
  toast(`Récupéré ✔ ${repris.length > 1 ? `${repris.length} fichiers réunis` : recent.nom}`
    + ` · le plus récent du ${dateHeure(Date.parse(recent.date))}`
    + `\n${n ? `${n} élément${n > 1 ? 's' : ''} mis à jour.` : 'Rien de nouveau : ce carnet était déjà à jour.'}`
    + (ignores.length ? `\nIgnoré (pas un carnet) : ${ignores.join(', ')}` : ''), 'ok');
}

// Tablette : prépare le fichier chiffré, puis un bouton dédié l'envoie à l'endroit choisi (clé, dossier, Drive)
// (la fenêtre d'enregistrement ou de partage doit partir directement d'un toucher de l'utilisateur).
// Le fichier porte un nom unique (carnet-eps-tablette_date_heure.json) : il se pose à côté de carnet-eps.json,
// sans remplacer ni renommer ; l'ordinateur qui enregistre au même endroit le reprend tout seul.
// CONSIGNES_TABLETTE[destination][mode] : où aller, selon ce que la tablette sait faire (cle.js › modeTablette).
const CONSIGNES_TABLETTE = {
  cle: {
    enregistrer: 'dans la fenêtre qui s’ouvre, va sur ta <b>clé USB</b>, dans le dossier du carnet (celui de <b>carnet-eps.json</b>), et enregistre.',
    partager: 'choisis <b>« Enregistrer dans Fichiers »</b>, puis ouvre ta <b>clé USB</b>, dossier du carnet (celui de <b>carnet-eps.json</b>).',
    telecharger: 'le fichier arrive dans <b>Téléchargements</b>. Avec l’appli <b>Mes fichiers</b>, déplace-le sur ta <b>clé USB</b>, dans le dossier du carnet.',
  },
  dossier: {
    enregistrer: 'dans la fenêtre qui s’ouvre, choisis un dossier de la tablette, par exemple <b>Documents › Carnet EPS</b>, et enregistre. '
      + 'S’il demande de <b>remplacer</b> carnet-eps.json : oui, remplace (c’est la version à jour).',
    partager: 'choisis <b>« Enregistrer dans Fichiers »</b>, puis <b>Sur mon iPad</b> › un dossier <b>Carnet EPS</b>. '
      + 'S’il demande de <b>remplacer</b> carnet-eps.json : oui, <b>Remplacer</b> (c’est la version à jour).',
    telecharger: 'le fichier arrive dans <b>Téléchargements</b>, sur la tablette. Tu peux effacer les plus anciens (carnet-eps (1).json…) avec l’appli <b>Mes fichiers</b>.',
  },
  // Copie de secours d'une tablette qui n'enregistre que sur elle-même : vers la clé ou un Drive, au choix.
  ailleurs: {
    enregistrer: 'dans la fenêtre qui s’ouvre, va sur ta <b>clé USB</b> ou ton <b>Drive</b>, dossier <b>Carnet EPS</b>, et enregistre.',
    partager: 'choisis <b>« Enregistrer dans Fichiers »</b> puis ta <b>clé USB</b> ou ton <b>Drive</b> (ou directement l’appli de ton Drive), dossier <b>Carnet EPS</b>.',
    telecharger: 'le fichier arrive dans <b>Téléchargements</b>. Avec l’appli <b>Mes fichiers</b>, déplace-le sur ta <b>clé USB</b>, ou importe-le dans l’appli de ton <b>Drive</b>.',
  },
  drive: {
    enregistrer: 'dans la fenêtre qui s’ouvre, choisis ton <b>Drive</b> (Google Drive, OneDrive… dans le menu), dossier <b>Carnet EPS</b>, et enregistre.',
    partager: 'choisis l’appli de ton <b>Drive</b> (ou « Enregistrer dans Fichiers » › ton Drive), puis le dossier <b>Carnet EPS</b>.',
    telecharger: 'le fichier arrive dans <b>Téléchargements</b>. Ouvre l’appli de ton <b>Drive</b> › <b>+</b> › <b>Importer</b>, et choisis-le.',
  },
};
const APRES_DEPOT = '<br><span class="aide">Ne remplace rien et ne renomme rien : chaque fichier a un nom différent (date et heure). '
  + 'Un ordinateur qui enregistre au même endroit le reprend tout seul. Pour récupérer, tu peux choisir plusieurs fichiers d’un coup.</span>';
const APRES_DOSSIER = '<br><span class="aide">Toujours le même nom (carnet-eps.json) : un seul fichier, toujours le plus récent. '
  + 'Cette copie reste sur la tablette : elle ne passe pas sur l’ordinateur.</span>';

// ailleurs : copie de secours d'une tablette qui n'enregistre que sur elle-même → vers la clé ou un Drive.
async function exporterTablette({ secours = false } = {}) {
  const texte = await Cle.chiffrer(Donnees.exporter(), await obtenirMdp(true));
  const dest = destinationActive(), ailleurs = secours && dest === 'dossier', x = destEnr();
  const mode = Cle.modeTablettePour(ailleurs ? 'cle' : dest);
  // Dossier de la tablette : toujours carnet-eps.json (la tablette propose de remplacer : pas d'accumulation).
  const nomFixe = dest === 'dossier' && !ailleurs ? Cle.NOM_FICHIER : undefined;
  const consigne = nomDossierCarnet(CONSIGNES_TABLETTE[ailleurs ? 'ailleurs' : dest][mode]) + (nomFixe ? APRES_DOSSIER : APRES_DEPOT);
  const libelle = ailleurs ? '📦 Enregistrer la copie' : `${x.icone} Enregistrer ${esc(x.sur)}`;
  const { d } = ouvrirModale(secours ? 'Copie de secours prête' : 'Fichier prêt', `<p>Touche le bouton ci-dessous : ${consigne}</p>`,
    `<span class="espace"></span><button type="button" data-fermer>Annuler</button><button type="button" class="primaire" data-partager>${libelle}</button>`);
  $('[data-partager]', d).addEventListener('click', () => {
    const verifie = dest === 'cle' && mode === 'enregistrer'; // (clé USB : fichier relu quand la tablette y donne accès)
    const nom = nomFixe || Cle.nomFichierTablette();
    Cle.enregistrerSurCle(texte, mode, nom, { verifier: verifie }).then(fait => {
      if (!fait) return; // fenêtre fermée sans enregistrer : on peut réessayer
      d.fermer();
      if (ailleurs) { // (copie hors de la tablette : ne change pas l'état « enregistré » du carnet)
        ui.copieAilleurs = Date.now();
        memoriserUi();
        return toast('📦 Copie de secours faite ✔ (garde-la sur ta clé ou ton Drive)', 'ok');
      }
      const envoye = texteChangements(Donnees.marquerEnvoi());
      // Android : le fichier n'est que dans Téléchargements. Tant qu'on ne nous dit pas qu'il est déplacé,
      // le bouton reste orange (sinon « Tout est enregistré sur la clé » alors que l'ordinateur ne verra rien).
      const aDeplacer = mode === 'telecharger' && dest !== 'dossier';
      if (aDeplacer) ui.aDeplacer = { nom, date: Date.now() }; else delete ui.aDeplacer;
      memoriserUi();
      majPastille();
      toast((!aDeplacer ? `Fichier enregistré ${x.sur} ✔`
        : `📥 Fichier dans Téléchargements — il n’est PAS encore ${x.sur}.\nAvec l’appli Mes fichiers, déplace « ${nom} » ${x.sur}, dans le dossier du carnet (celui de carnet-eps.json).`
          + ' Puis menu Enregistrer › « Il est ' + x.sur + ' ».')
        + (envoye ? '\n⬆ Dans ce fichier : ' + envoye : '')
        + (verifie ? '\n✅ Fichier vérifié. ' + conseilEjecter() : ''), 'ok', dest === 'cle' ? 10000 : null);
    }).catch(e => signalerErreur(e instanceof Cle.ErreurRelecture
      ? new Error('⚠ Le fichier écrit sur la clé n’est pas correct. Ne retire pas la clé et touche à nouveau « Enregistrer ».') : e));
  });
}

/* ---------- Menu « Ma clé » ----------
   Le bouton 🔑 ouvre un petit menu avec les deux gestes, les mêmes sur tous les appareils :
   ⬇ Récupérer en arrivant, ⬆ Enregistrer en partant. (Sur ordinateur, les deux font la même chose :
   lire la clé, réunir, réécrire.) Le reste est rangé dans « Aide et dépannage ». */

function ouvrirMenuCle(ouvrir) {
  const menu = $('#menu-cle'), bouton = $('#btn-sauver');
  ouvrir ??= menu.hidden;
  if (ouvrir) {
    const m = Donnees.meta(), x = destEnr();
    const etat = $('#menu-cle-etat');
    const attente = texteChangements(Donnees.enAttente()), dernier = m.dernierBilan && texteChangements(m.dernierBilan.envoye);
    etat.textContent = !m.dernierEnvoi ? 'Ce carnet n’est encore que dans ce navigateur : enregistre-le pour ne rien perdre.'
      : aEnregistrer() ? `🟠 Pas encore enregistré ${x.sur}${attente ? ' : ' + attente : ' : des modifications.'}`
        : `✅ Tout est enregistré ${x.sur} (${dateHeure(m.dernierEnvoi)})${dernier ? `\nDernier envoi : ${dernier}` : ''}`;
    etat.className = 'menu-cle-etat ' + (m.dernierEnvoi && !aEnregistrer() ? 'ok' : 'attente');
    const deplacer = aDeplacerTablette();
    if (deplacer) {
      etat.textContent = `📥 Ton dernier fichier (« ${ui.aDeplacer.nom} ») est dans Téléchargements, PAS ${x.sur}.`
        + `\nDéplace-le ${x.sur} avec l’appli Mes fichiers, dans le dossier du carnet (celui de carnet-eps.json) : sinon l’ordinateur ne le verra pas.`
        + (aEnregistrer() ? `\n🟠 Et des modifications faites depuis : touche Enregistrer.` : '');
      etat.className = 'menu-cle-etat attente';
    }
    const boutonDeplace = $('[data-menu-cle="deplace"]', menu);
    boutonDeplace.hidden = !deplacer;
    boutonDeplace.textContent = `✔ C’est fait : il est ${x.sur}`;
    // Ordinateur : « Enregistrer » lit aussi le dossier (ce qui vient des autres appareils) ; tablette : « Récupérer » à part.
    const texte = cle => $(`[data-menu-texte="${cle}"]`, menu);
    const choisi = !!ui.destination; // (pas encore choisi : la question est posée au premier enregistrement)
    texte('enregistrer').textContent = !Cle.accesDirect ? 'Enregistrer' : choisi ? `Enregistrer / Récupérer ${x.depuis}` : 'Enregistrer / Récupérer';
    // (Ordinateur : un fichier de la tablette rangé ailleurs se reprend dans Aide et dépannage.)
    $('[data-menu-cle-fichier]', menu).hidden = Cle.accesDirect;
    $('[data-menu-cle="enregistrer"] .choix-icone', menu).textContent = Cle.accesDirect ? '⇅' : '⬆';
    $('[data-menu-cle="enregistrer"] small', menu).textContent = !Cle.accesDirect ? (choisi ? x.sur : 'En partant')
      : tabletteDossier() ? 'Touche ici avant de débrancher la clé · récupère aussi le travail des autres appareils'
      : mdpSession ? 'Automatique ici · récupère aussi le travail des autres appareils' : 'Écrit ton carnet et récupère le travail des autres appareils';
    $('[data-menu-cle-fichier] small', menu).innerHTML =
      choisi ? `${esc(x.depuis)} · un ou plusieurs <b>.json</b>` : 'Choisis les <b>.json</b>, un ou plusieurs';
    // Les trois endroits : celui choisi sur cet appareil est coloré.
    texte('dossier').textContent = Cle.accesDirect ? 'Ordinateur' : 'Tablette';
    texte('icone-dossier').textContent = Cle.accesDirect ? '💻' : '📱';
    menu.querySelectorAll('[data-menu-endroit]').forEach(b => {
      const actif = choisi && b.dataset.menuEndroit === ui.destination;
      b.classList.toggle('actif', actif);
      b.setAttribute('aria-pressed', actif);
      b.title = DESTINATIONS[b.dataset.menuEndroit].explication;
    });
    $('#menu-cle-forme').innerHTML = htmlFormeSauvegarde(); // dossier (ordinateur) ou fichiers .json (tablette)
    // Enregistrement couplé (enregistrement.js) : les autres dossiers déjà retenus sur cet ordinateur.
    const couple = $('#menu-cle-couple');
    couple.hidden = true;
    if (Cle.accesDirect && choisi) {
      Cle.dossierMemorise(cleDossierDest()).then(dossiersAnnexes).then(l => {
        if (!l.length) return;
        couple.textContent = `🔗 Mis à jour en même temps, s’ils sont là : ${l.map(a => `${DESTINATIONS[a.id].icone} ${DESTINATIONS[a.id].nom}`).join(', ')}`;
        couple.hidden = false;
      }).catch(() => {});
    }
    // Juste sous la barre (sa hauteur varie avec la largeur de l'écran).
    menu.style.top = $('.barre').getBoundingClientRect().bottom + 6 + 'px';
  }
  menu.hidden = !ouvrir;
  bouton.setAttribute('aria-expanded', ouvrir);
  if (ouvrir) menu.querySelector('.choix-cle:not([hidden])')?.focus();
}

// Pendant la lecture / l'écriture de la clé, le bouton 🔑 montre que ça travaille.
// (Tant que ça travaille, un nouveau rendu garde le bouton bleu : avant, il repassait orange tout en restant
// désactivé, et le toucher ne faisait plus rien.)
async function actionCle(action) {
  if (actionCleEnCours) return toast('Enregistrement déjà en cours… patiente quelques secondes.');
  const b = $('#btn-sauver');
  actionCleEnCours = true;
  b.disabled = true;
  majPastille();
  try { await action(); } finally { actionCleEnCours = false; b.disabled = false; majPastille(); }
}

$('#menu-cle').addEventListener('click', e => {
  const choix = e.target.closest('[data-menu-cle]')?.dataset.menuCle;
  const endroit = e.target.closest('[data-menu-endroit]')?.dataset.menuEndroit;
  if (endroit) { // (enregistrement.js) : le menu reste ouvert pour voir la nouvelle couleur
    if (changerDestinationMenu(endroit)) return ouvrirMenuCle(true);
    ouvrirMenuCle(false);
    return lancer(() => choisirDestination(endroit));
  }
  if (!choix) return;
  if (choix === 'deplace') { // (tablette Android : le fichier téléchargé est maintenant sur la clé / le Drive)
    delete ui.aDeplacer;
    memoriserUi();
    majPastille();
    return ouvrirMenuCle(true);
  }
  ouvrirMenuCle(false);
  if (choix === 'aide') return lancer(panneauCle);
  lancer(() => actionCle(sauvegarder));
});
$('#menu-cle').addEventListener('change', e => {
  const fichiers = e.target.matches('[data-importer]') ? [...e.target.files] : [];
  e.target.value = ''; // pour pouvoir rechoisir le même fichier la fois suivante
  ouvrirMenuCle(false);
  if (fichiers.length) lancer(() => actionCle(() => importerFichiers(fichiers)));
});
// Fermeture : toucher ailleurs, ou Échap.
document.addEventListener('click', e => {
  // (la bulle du guide de l'aide montre le contenu du menu : la toucher ne le ferme pas ; composedPath, car son
  // bouton « Suivant » est déjà remplacé quand ce clic arrive ici)
  if (!$('#menu-cle').hidden && !e.target.closest('#menu-cle, [data-action="cle"]') && !e.composedPath().some(n => n.id === 'hugo-guide')) ouvrirMenuCle(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#menu-cle').hidden) { ouvrirMenuCle(false); $('#btn-sauver').focus(); }
});

/* ---------- Aide et dépannage de la clé ---------- */

// En haut, « 🆘 Mes données » : deux gros boutons pour quelqu'un qui n'y connaît rien. Ils appellent exactement
// les mêmes fonctions que le menu 🔑 (sauvegarder, importerFichier) : mêmes garde-fous (réunion sans rien effacer,
// mot de passe vérifié, dossier « Sauvegardes » refusé…). Le reste est replié dans « Plus d'options ».
async function panneauCle() {
  const dossier = await Cle.dossierMemorise(cleDossierDest());
  const avantMaj = await Donnees.copieAvantMaj();
  const m = Donnees.meta();
  const derniere = !m.dernierEnvoi ? 'aucune pour l’instant'
    : quandCourt(m.dernierEnvoi).replace(/^auj\./, 'aujourd’hui') + (aEnregistrer() ? ' — des modifications ont été faites depuis' : ' ✔');
  const corps = `
    <section class="mes-donnees">
      <h3>🆘 Mes données</h3>
      <p class="aide">Dernier enregistrement (${esc(destEnr().nom)}) : <b>${esc(derniere)}</b></p>
      ${typeof htmlEtatNavigateur === 'function' ? htmlEtatNavigateur() : ''}
      <button type="button" class="carte-secours" data-cle="secours">
        <span class="secours-icone" aria-hidden="true">📦</span>
        <span class="secours-texte"><b>Faire une copie de secours</b>
          <small>Une copie de tout ton carnet, protégée par ton mot de passe, ${esc(destEnr().sur)}.</small></span>
      </button>
      <label class="bouton carte-secours">
        <span class="secours-icone" aria-hidden="true">♻</span>
        <span class="secours-texte"><b>Restaurer une copie</b>
          <small>Tablette changée, données effacées ? Choisis ta copie <b>la plus récente</b> (la date est dans son nom), puis tape ton mot de passe.
            Rien n’est effacé : la copie est ajoutée à ce qui est déjà ici.</small></span>
        <input type="file" accept=".json,application/json" data-importer hidden>
      </label>
    </section>
    <button type="button" class="lien" data-cle="guide">❓ Comment ça marche ? (tablette ⇄ ordinateur)</button>
    <details class="plus-options">
      <summary>Plus d’options</summary>
      <div class="options">
        <p class="aide">Endroit choisi sur cet appareil : <b>${destEnr().icone} ${esc(destEnr().nom)}</b></p>
        <button type="button" data-cle="destination">Changer d’endroit (clé, dossier, Drive)</button>
        ${dossier ? `<p class="aide">Dossier du carnet sur cet ordinateur : <b>${esc(dossier.name)}</b></p>
          <button type="button" data-cle="changer">Changer de dossier</button>` : ''}
        ${Cle.accesDirect && destinationActive() === 'cle' ? `<label class="bouton">📱 Reprendre un fichier de la tablette
          <input type="file" accept=".json,application/json" multiple data-fichier-tablette hidden></label>
          <p class="aide">Si le fichier <b>carnet-eps-tablette_….json</b> n’est pas repris tout seul (rangé ailleurs sur la clé,
            resté dans les Téléchargements…) : choisis-le, il est réuni au carnet puis écrit sur la clé.</p>` : ''}
        ${mdpSession || m.temoinMdp ? `<button type="button" data-cle="verrouiller">Oublier le mot de passe sur cet appareil</button>
          <p class="aide">Au prochain enregistrement, l’appli redemandera le mot de passe (à taper deux fois), sans le comparer à l’ancien.</p>` : ''}
        ${avantMaj ? `<button type="button" data-cle="avant-maj">🛟 Revenir à avant la mise à jour</button>
          <p class="aide">Copie prise automatiquement sur cet appareil le ${esc(dateHeure(avantMaj.date))}, quand l’appli est passée
            de la ${esc(nomVersion(avantMaj.version))} à une plus récente. À n’utiliser que si la mise à jour a abîmé ton carnet :
            ce qui a été fait depuis sur cet appareil serait perdu (sauf s’il a été enregistré : tu pourras le récupérer).</p>` : ''}
        <div class="bloc-version">
          <span>${esc(profil().carnet)} S-A — <b>version ${VERSION_APP}</b></span>
          <button type="button" data-cle="maj-appli" title="Recharge la dernière version de l’appli (tes données ne sont pas touchées)">🔄 Mettre à jour l’appli</button>
        </div>
      </div>
    </details>`;

  const { d } = ouvrirModale('Aide et dépannage', corps, '<span class="espace"></span><button type="button" data-fermer>Fermer</button>');
  const occupe = async action => {
    d.classList.add('occupe');
    try { await action(); d.fermer(); } catch (e) { signalerErreur(e); } finally { d.classList.remove('occupe'); }
  };

  d.addEventListener('click', ev => {
    const b = ev.target.closest('[data-cle]');
    if (!b) return;
    switch (b.dataset.cle) {
      case 'guide': d.fermer(); return lancer(afficherGuide);
      // (Même enregistrement que « Enregistrer sur la clé » ; sur tablette, consignes simplifiées.)
      case 'secours': d.fermer(); return lancer(() => actionCle(() => (Cle.accesDirect ? sauvegarder() : exporterTablette({ secours: true }))));
      case 'maj-appli': return lancer(forcerMiseAJour);
      // Changer d'endroit : sur ordinateur, on enchaîne sur le choix du dossier puis on y enregistre
      // (avant, « Choisir » ne faisait rien de visible si l'endroit restait le même).
      case 'destination': d.fermer(); return lancer(async () => {
        const choix = await choisirDestination();
        if (!choix) return;
        if (!Cle.accesDirect) return toast(`${DESTINATIONS[choix].icone} Le carnet sera enregistré : ${DESTINATIONS[choix].nom}`, 'ok');
        await actionCle(async () => synchroniser(await choisirDossierCle(), { copie: true }));
      });
      case 'changer': return occupe(async () => synchroniser(await choisirDossierCle(), { copie: true }));
      case 'avant-maj': return occupe(async () => {
        if (!(await confirmer('Revenir à l’état du carnet d’avant la mise à jour, sur cet appareil ? Ce qui a été fait depuis sur cet appareil sera perdu (sauf s’il est enregistré ailleurs).', 'Revenir en arrière'))) return;
        await Donnees.restaurerAvantMaj();
        migrerTout();
        rendre();
        toast('Carnet revenu à son état d’avant la mise à jour.', 'ok');
      });
      case 'verrouiller':
        mdpSession = null;
        Donnees.reglerMeta('temoinMdp', undefined);
        toast('Mot de passe oublié sur cet appareil.');
        return d.fermer();
    }
  });
  d.addEventListener('change', ev => {
    if (ev.target.matches('[data-fichier-tablette]') && ev.target.files.length) {
      const fichiers = [...ev.target.files];
      ev.target.value = '';
      return occupe(async () => { await importerFichiers(fichiers); await actionCle(sauvegarder); });
    }
    const f = ev.target.matches('[data-importer]') && ev.target.files[0];
    if (f) occupe(() => importerFichier(f, { sauvegarde: true }));
  });
}

/* ---------- Guide : le principe de la clé ---------- */

async function afficherGuide() {
  const x = destEnr();
  const { resultat } = ouvrirModale('Comment ça marche : enregistrer ton carnet', `
    <div class="guide">
      <div class="schema-cle" aria-hidden="true">
        <span class="appareil">💻 Ordinateur</span><span class="fleche">⇄</span>
        <span class="appareil cle">${x.icone} ${esc(x.nom)}</span><span class="fleche">⇄</span>
        <span class="appareil">📱 Tablette</span>
      </div>
      <p>Chaque appareil garde <b>sa propre copie</b> du carnet, dans le navigateur. Le bouton <b>Enregistrer</b> l’écrit aussi,
        chiffré par ton mot de passe, à l’endroit choisi sur cet appareil : <b>clé USB</b>, <b>dossier de l’appareil</b> ou <b>Drive</b>
        (ici : ${x.icone} ${esc(x.nom)}). C’est ce qui fait <b>passer</b> le carnet d’un appareil à l’autre, et ta sauvegarde.</p>
      <h3>Deux gestes à retenir (bouton « Enregistrer » en haut)</h3>
      <ol class="gestes">
        <li><b>⬇ En arrivant</b> sur un appareil : <b>Récupérer</b> (le bandeau « Ouvrir mon carnet » le propose au lancement).<br>
          <span class="aide">Tu retrouves ce que tu as fait sur l’autre appareil. Sur ordinateur, l’appli se souvient du dossier.</span></li>
        <li><b>⬆ En partant</b> : <b>Enregistrer</b>.<br>
          <span class="aide">Sur ordinateur, c’est automatique une fois le carnet ouvert. Sur tablette, le bouton devient orange et clignote tant qu’il reste quelque chose à enregistrer.</span></li>
      </ol>
      <h3>Bon à savoir</h3>
      <ul class="bon-a-savoir">
        <li><b>Rien n’est écrasé</b> : les modifications des deux appareils sont réunies, information par information
          (ex. une remarque saisie sur la tablette et une dispense saisie sur l’ordinateur pour le même élève sont gardées toutes les deux).
          Seule une même information modifiée des deux côtés (la même note, le même champ) garde sa version la plus récente.</li>
        <li>Oublié de récupérer avant de travailler ? <b>Pas grave</b> : récupère maintenant, tout sera réuni.</li>
        <li><b>Le même mot de passe sur tous tes appareils.</b> Note-le bien : s’il est perdu, le carnet enregistré est illisible, pour toi aussi.</li>
        <li>Sur la tablette, le fichier enregistré porte un nom du type <b>carnet-eps-tablette_date_heure.json</b> :
          pose-le <b>à côté</b> de carnet-eps.json (même clé, même dossier ou même Drive), sans rien remplacer ni renommer.
          L’ordinateur le reprend tout seul, puis le retire (son contenu est alors dans carnet-eps.json).</li>
        <li>Le carnet est le fichier <b>carnet-eps.json</b> : garde-le <b>toujours au même endroit</b>, ne le renomme pas.
          Le dossier « Sauvegardes » à côté contient des copies datées faites par l’ordinateur.</li>
        <li>Sur un ordinateur qui n’est pas le tien : avant de partir, enregistre puis efface les données du site dans le navigateur.</li>
      </ul>
    </div>`,
  `<span class="espace"></span><button type="button" data-cle-guide>${x.icone} Ouvrir le menu Enregistrer</button><button value="ok" class="primaire">J’ai compris</button>`, 'modale-large');
  const r = await resultat;
  if (!ui.guideVu) { ui.guideVu = true; memoriserUi(); }
  return r;
}

// Depuis le guide : bouton qui ouvre directement le panneau de la clé.
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cle-guide]');
  if (!b) return;
  b.closest('dialog').fermer();
  ouvrirMenuCle(true);
});

/* ---------- Mises à jour de l'appli (service worker) ---------- */

function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  const avaitVersion = !!navigator.serviceWorker.controller; // première installation : rien à proposer
  // Une nouvelle version vient d'arriver : on le signale par la couleur du bouton de version.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avaitVersion) verifierMiseAJour(); });
  navigator.serviceWorker.register('sw.js').then(reg => {
    // Version d'un ancien fonctionnement restée en attente : on l'active.
    if (reg.waiting) reg.waiting.postMessage('maj');
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(e => console.warn('Mise en cache hors ligne indisponible :', e));
}

/* ---------- Mise à jour à la demande ----------
   Toutes les minutes (et au retour sur la fenêtre), l'appli lit la version disponible sur son serveur.
   Le bouton de version (en haut à gauche) devient orange quand une mise à jour est disponible ;
   c'est le prof qui clique pour l'installer. */

const session = {
  lire: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
  ecrire: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* sans importance */ } },
  effacer: k => { try { sessionStorage.removeItem(k); } catch { /* sans importance */ } },
};

async function versionServeur() {
  const rep = await fetch('sw.js', { cache: 'no-store' });
  return (await rep.text()).match(/VERSION = '([^']+)'/)?.[1] || null;
}

let versionDispo = null; // numéro de la nouvelle version disponible, ou null

function afficherVersion() {
  const b = $('#version-appli');
  b.classList.toggle('dispo', !!versionDispo);
  b.textContent = versionDispo ? `⟳ v${versionDispo}` : `v${VERSION_APP}`;
  b.title = versionDispo
    ? `Mise à jour disponible : v${VERSION_APP} → v${versionDispo}. Cliquer pour l’installer (tes données ne sont pas touchées).`
    : `Version ${VERSION_APP} — à jour. Cliquer pour vérifier.`;
}

async function verifierMiseAJour() {
  if (!location.protocol.startsWith('http')) return;
  let v;
  try { v = await versionServeur(); } catch { return; } // serveur éteint / hors ligne : on réessaiera
  versionDispo = v && v !== VERSION_APP ? v : null;
  afficherVersion();
}

// Clic sur le bouton de version : installe la mise à jour si elle existe, sinon vérifie.
async function boutonVersion() {
  await verifierMiseAJour();
  if (!versionDispo) return toast(`Tu as la dernière version (v${VERSION_APP}).`, 'ok');
  session.ecrire('maj-depuis', VERSION_APP);
  await forcerMiseAJour();
}

/* ---------- Nouveautés : montrées une fois par appareil, après une mise à jour ---------- */

const NOUVEAUTES = [
  { version: '1.96.0', titre: 'Situations différenciées : degrés automatiques en pointillés', discipline: 'eps', points: [
    'Dans <b>📋 Degrés</b>, un degré proposé automatiquement (notes, leçons, degré de jeu) a un <b>contour en pointillés</b> ; dès que tu le choisis toi-même, les pointillés disparaissent.',
  ] },
  { version: '1.95.0', titre: 'Situations différenciées : les leçons comme source', discipline: 'eps', points: [
    'Dans <b>🎯 Sur quoi se baser pour chaque thème</b>, tu peux aussi choisir une <b>colonne d’une leçon</b> : un degré 1 à 4 est repris tel quel, une médaille ou une liste devient un degré, un temps ou un nombre donne un degré selon le rang de l’élève dans la classe.',
  ] },
  { version: '1.94.0', titre: 'Situations différenciées : choisis la source de chaque thème', discipline: 'eps', points: [
    'Dans <b>📋 Degrés › 🎯 Sur quoi se baser pour chaque thème</b>, choisis pour chaque thème (revers, service…) la note, la partie du barème ou la compétence d’une évaluation qui donne les premiers degrés. Tu corriges ensuite élève par élève.',
  ] },
  { version: '1.93.0', titre: 'Situations différenciées : appui long sur un degré', discipline: 'eps', points: [
    'Dans <b>📋 Degrés</b>, reste appuyé sur une case : les 4 degrés s’affichent, glisse sur le bon et relâche, comme dans Notes et Leçons. « Vide » revient à ce que disent tes notes.',
  ] },
  { version: '1.92.0', titre: 'Situations différenciées : 4 degrés, coup droit, revers, fiches pour les tables', discipline: 'eps', points: [
    'L’outil a sa propre famille <b>Différenciation</b>, juste après APSA dans les Outils.',
    'Les niveaux deviennent les <b>4 degrés de maîtrise</b> du carnet (mêmes couleurs). Nouveaux thèmes <b>Coup droit</b> et <b>Revers</b> ; chaque thème a ses situations aux 4 degrés.',
    'Choisis le <b>nombre de tables</b> à côté du nombre d’élèves par table. « 📤 Vers une leçon » envoie des <b>compétences notées de 1 à 4</b>, comme d’habitude.',
    '<b>🖨 Fiches pour les tables (PDF)</b> : une page pour toi, puis une fiche consigne par table (deux par feuille, à couper), sans degré ni note.',
  ] },
  { version: '1.91.0', titre: 'Situations différenciées : tennis de table', discipline: 'eps', points: [
    'Nouvel outil <b>🏓 Situations différenciées</b> (Outils › APSA) : l’appli lit tes notes, tes parties de barème et tes degrés de compétences en tennis de table et donne à chaque élève un niveau par thème (tenir l’échange, placer, servir, accélérer, se déplacer, effets, rôles).',
    '<b>🧩 Groupes</b> en un bouton : par besoin, même thème pour toute la classe (3 versions selon les tables) ou matchs à thème entre tables de même niveau. Chaque groupe reçoit une situation avec son schéma.',
    'Pour aller plus loin : corrige un niveau en touchant sa case, lis « Comment l’appli décide », marque un groupe « ✓ Réussi » pour passer au niveau suivant, « 📌 Garder ces groupes » dans la classe. Fiches à relire, tirées de documents académiques en libre accès.',
  ] },
  { version: '1.90.0', titre: 'Statistiques : une observation, et le PDF', points: [
    'En bas des <b>📊 Statistiques</b>, un bloc <b>Observation</b> pour écrire ton appréciation de la classe (gardée pour chaque classe et chaque période).',
    'Bouton <b>PDF</b> : coche les blocs à garder (chiffres clés, graphiques, carte des compétences, projet, comparaison, observation), avec ou sans les <b>noms des élèves</b>, puis aperçu, <b>Télécharger le PDF</b> ou <b>Imprimer</b>.',
  ] },
  { version: '1.89.0', titre: 'Notes : Préférences et Statistiques aussi à l’école', discipline: ['ecole'], points: [
    'Onglet <b>Notes</b> : la période et le réglage des trimestres sont réunis dans le bouton <b>⚙ Préférences</b> (il rappelle la période affichée).',
    '<b>📊 Statistiques</b> : chiffres clés, répartition, évolution, carte des compétences, progression, projet de classe et comparaison avec les classes du même niveau, avec un ⚙ pour régler les calculs.',
  ] },
  { version: '1.88.0', titre: 'Statistiques de la classe (version de test)', points: [
    'Onglet <b>Notes</b> › <b>📊 Statistiques</b> : chiffres clés, répartition des notes, évolution au fil de l’année, carte des compétences, nuage de progression (début d’année → maintenant).',
    '<b>Projet de classe</b> : l’appli propose 3 axes (les compétences les plus fragiles), tu fixes l’objectif et tu suis chaque trimestre.',
    '<b>Comparaison</b> avec les autres classes du <b>même niveau</b> : moyenne, degrés 3-4, par compétence et par activité notées dans plusieurs classes.',
    '<b>⚙ Réglages</b> en haut à droite de la fenêtre : « à accompagner » sous quelle moyenne ou à quel degré, écart pour « en progrès », degré compté comme acquis (pour chaque classe).',
    'Tout est calculé par l’appli, sur l’appareil.',
  ] },
  { version: '1.87.0', titre: 'Notes plus simples, et des groupes faits d’après les résultats', points: [
    'Onglet <b>Notes</b> : la période, le réglage des trimestres et « Note → degré » sont réunis dans le bouton <b>⚙ Préférences</b> (il rappelle la période affichée).',
    '<b>⇅ Importer / exporter</b> remplace « Importer mes notes » et « Reporter mes notes sur École Directe » : touche-le, puis choisis l’un des deux.',
    'Le bouton <b>Groupes</b> est aussi dans la grille des <b>Notes</b> (chaque onglet retient son groupement).',
    'Dans un groupement, « <b>Faire les groupes d’après…</b> » : l’appli range les élèves d’après la moyenne, une note, une compétence ou une donnée de leçon, un groupe par degré ou en groupes de niveau. Tu peux ensuite déplacer des élèves.',
  ] },
  { version: '1.86.0', titre: 'Des groupes dans la classe', points: [
    'Dans la grille des <b>Leçons</b>, sous « Chercher… », le bouton <b>⚙ Groupes</b> : crée un groupement (par exemple « Niveaux » ou « Ateliers »), nomme chaque groupe et choisis son nombre d’élèves.',
    '<b>Glisse les photos</b> des élèves dans les groupes (ou touche un élève, puis le groupe). « Compléter les groupes au hasard » range les élèves qui restent.',
    'Choisis ensuite le groupement dans le bouton : la grille se range <b>groupe par groupe</b>, avec un espace et le nom du groupe entre deux groupes. « Sans groupes » remet l’ordre alphabétique.',
    '<b>Élèves › Modifier la liste</b> : un petit logo devant le choix « Dispense / adapté » (bleu si l’élève est dispensé), pour la saisie de la rentrée sur tablette.',
  ] },
  { version: '1.85.0', titre: 'Nouveau : un carnet de SES', points: [
    'Dans <b>⚙ Réglages › Discipline</b>, un collègue de sciences économiques et sociales peut choisir <b>SES</b> (lycée : seconde, première, terminale) : appel, séances, évaluations, appréciations et barèmes propres aux SES.',
    '<b>Compétences</b> tirées des programmes officiels : compétences transversales (mobilisation des connaissances, analyse de documents, argumentation, problématique et dissertation en terminale) et savoir-faire sur les données chiffrées et les graphiques.',
    '<b>Barèmes</b> : épreuve composée du bac (4 + 6 + 10), dissertation, étude d’un document, exercice sur données, exposé ou débat. Les chapitres proposés sont les questionnements du programme.',
  ] },
  { version: '1.84.0', titre: 'SVT : les documents partagés par des collègues', discipline: ['svt'], points: [
    '<b>Ressources › Par auteur</b> : à côté de « Par programme », la liste des collègues qui partagent leurs documents, et tout ce que chacun a mis en ligne, rangé par niveau.',
    'Premiers partages : six <b>annales du bac</b> (Terminale) d’Alexandre Jouanne, en génétique (robe claire d’un poulain 2025, protéine « poison » du pollen 2024), sur les climats (éruptions volcaniques 2026, grotte Cosquer 2024) et sur les plantes (le gui 2023, Amaranthe résistante à l’herbicide 2026), avec questions guides et conclusion. Les thématiques sont mises en avant sur la carte ; le document s’ouvre ou se télécharge, même sans internet.',
  ] },
  { version: '1.83.0', titre: 'Anglais : le bilan par activité langagière', discipline: ['anglais'], points: [
    '<b>Notes › 💬 Activités langagières</b> : pour chaque élève, le degré moyen en compréhension de l’oral et de l’écrit, expression orale, interaction, expression écrite et médiation, sur la période choisie. Une ligne pour la classe, le nombre d’évaluations par activité, et celles qui n’ont jamais été évaluées.',
    'L’appli rattache chaque compétence du programme à son activité ; une évaluation nommée « Compréhension de l’oral », « Expression écrite »… compte pour cette activité. Les relevés des séances peuvent s’y ajouter (case à cocher).',
    '<b>Appréciations</b> : quand une activité est nettement plus faible, la phrase peut le dire (« Les acquis, notamment à l’oral, sont à consolider. »).',
  ] },
  { version: '1.82.0', titre: 'Anglais : appréciations et outils pour l’oral', discipline: ['anglais'], points: [
    '<b>Appréciations</b> : bien plus de tournures propres à l’anglais (compréhension, expression, prise de parole, vocabulaire), sans jamais comparer l’élève à la classe.',
    '<b>Outils</b> : Prise de parole (qui a parlé, proposer ceux qu’on entend moins, puis « Vers une séance »), Niveau sonore, Minuteur visuel, Consignes en grand en anglais (Listen!, Pair work…), Binômes d’interaction.',
  ] },
  { version: '1.81.0', titre: 'Nouveau : un carnet d’anglais', points: [
    'Dans <b>⚙ Réglages › Discipline</b>, un collègue d’anglais peut choisir <b>Anglais</b> : appel, séances, évaluations par activité langagière, appréciations et barèmes propres à l’anglais.',
    'Compétences officielles : programme de 2025 (BO n° 22 du 29 mai 2025) en 6e, 5e et au lycée ; cycle 4 de 2020 en 4e et 3e, jusqu’à l’arrivée du nouveau programme.',
  ] },
  { version: '1.80.0', titre: 'Tournoi : les couleurs de chasubles', discipline: ['eps'], points: [
    '<b>Outils › Tournoi</b> : chaque participant a sa pastille de chasuble, dans le classement et à chaque match. Touche son nom dans « Chasubles » pour changer la couleur, avant ou pendant le tournoi.',
    '« Équipe Rouge » passée en bleu cyan devient « Équipe Bleu cyan », dans le tournoi comme dans le générateur d’équipes. Couleur déjà prise : les deux échangent.',
  ] },
  { version: '1.79.0', titre: 'Appel cumulé et couleurs de chasubles', discipline: ['eps'], points: [
    '<b>Appel</b> : plusieurs boutons pour un même élève, par exemple présent, en retard, oubli de tenue et malade. Tout est compté dans sa fiche (retards, oublis de tenue, santé). Présent et absent restent impossibles ensemble.',
    '<b>Outils › Équipes</b> : touche le nom d’une équipe pour choisir sa couleur de chasuble (bleu cyan, bleu clair, vert foncé, bordeaux, fluo…). Si la couleur est déjà prise, les deux équipes échangent ; les équipes refaites gardent tes couleurs.',
  ] },
  { version: '1.78.0', titre: 'Appréciations de SVT et de physique-chimie : bien plus de tournures', discipline: ['svt', 'pc'], points: [
    'Beaucoup plus de formulations proposées (bilans d’ouverture, attitude, écrits, exercices, résultats, conseils de fin), écrites d’après des appréciations de collègues de SVT et de physique-chimie.',
    'La SVT et la physique-chimie ont chacune <b>leurs propres tournures</b> : deux collègues de la même classe qui utilisent l’appli ne proposent plus les mêmes phrases pour un même élève.',
    '« 🎲 Autre formulation » change davantage le texte, même avec les réglages de base.',
  ] },
  { version: '1.77.0', titre: 'Ressources de SVT : plus de choix pour chaque partie du programme', discipline: ['svt'], points: [
    '<b>11 nouvelles activités</b> : microfossiles de la crise Crétacé-Paléocène, hormones et activité sexuelle chez plusieurs mammifères, microbiote et fibres, pictogrammes de danger, matériel biologique, production végétale ou animale, engrais NPK, commande hormonale des testicules, contraception masculine, éléphantes d’Addo (dérive génétique), chants de rainettes (spéciation).',
    '<b>4 nouvelles évaluations types</b> sur 20 avec grille : crise Crétacé-Paléocène, circuit de la récompense, microbiote et masse grasse, fertilisation raisonnée.',
    'Chaque thématique du programme de seconde propose maintenant au moins trois ressources. Chacune s’appuie sur une ressource Eduscol ou académique citée sur sa carte (Amiens, Versailles, Lyon, Nancy-Metz).',
  ] },
  { version: '1.76.0', titre: 'Ressources de SVT : chercher par programme', discipline: ['svt'], points: [
    'Nouvelle entrée <b>« Par programme »</b> : choisis une partie du programme de seconde (thème, partie, intitulés officiels comme « Sédimentation et milieux de sédimentation ») et retrouve ses activités et ses évaluations.',
    '<b>10 nouvelles activités</b> : roches détritiques et paléo-environnement, altération selon la roche et le climat, matériaux de construction, êtres vivants du sol, gène SrY et puberté, hormones et pilule, circuit de la récompense, sélection sexuelle, dérive génétique (vraie simulation), crises biologiques.',
    '<b>5 nouvelles évaluations types</b> sur 20 avec grille : carotte de forage, recul d’une falaise, vers de terre et fertilité, hormones et contraception, chant des rainettes.',
    'Chaque partie du programme a maintenant au moins une activité. Sources : Eduscol et sites académiques en libre accès (Amiens, Normandie, Toulouse), indiquées sur chaque carte.',
  ] },
  { version: '1.75.0', titre: 'Ressources de SVT : évaluations types et nouvelles activités', discipline: ['svt'], points: [
    '<b>5 évaluations types</b> de seconde : barème sur 20, note en haut de la copie, corrigé détaillé et <b>grille de compétences</b> (degrés 1 à 4).',
    '<b>12 nouvelles activités</b> : presque toutes les compétences de seconde ont maintenant au moins deux propositions (texte argumenté ou explicatif, tableau, histogramme, dessin d’observation, sécurité, projet…).',
    'Filtre « Activités / Évaluations types » ; critères de réussite sur les fiches. Sources : Eduscol et sites académiques en libre accès (Amiens, Guyane, Lyon), indiqués sur chaque carte.',
  ] },
  { version: '1.74.0', titre: 'Nouvel onglet Ressources : des activités de SVT pour la seconde', discipline: ['svt'], points: [
    'Choisis le niveau puis la <b>compétence travaillée</b> : le carnet propose des activités, toutes tirées de ressources <b>Eduscol</b> (la source est sur chaque carte).',
    '« Préparer le sujet » fabrique la <b>fiche élève</b> avec de nouvelles données à chaque fois (jusqu’à 4 versions), une <b>version guidée</b> avec des coups de pouce et le <b>corrigé</b>.',
    '9 activités pour commencer, sur les trois thèmes de seconde : ADN, métabolisme des levures, biodiversité, sédiments, agrosystèmes, microbiote… D’autres arriveront.',
  ] },
  { version: '1.73.0', titre: 'Appréciations : l’appli retient tes habitudes', discipline: ['eps'], points: [
    'Une <b>phrase que tu supprimes</b> (ou l’objectif que tu effaces d’une fin) n’est plus proposée à cet élève, puis à personne dès que tu le refais chez un 2e élève.',
    'Les tournures que tu <b>copies</b> ou <b>reportes sur École Directe</b> passent en tête de 🎲 Autre formulation (deux fois sur trois : la troisième t’en fait découvrir d’autres).',
    'Sous chaque appréciation : 🧠 corrigée d’après tes corrections, ★ tournure habituelle, ✦ tournure nouvelle. Survole-les pour le détail.',
    'Nouvelles tournures d’après tes appréciations (« Je compte sur lui au prochain trimestre ! », « qu’elle garde ce cap »), parfois « en EPS » au lieu de l’activité ; plus de « se poser », « travailler dans le calme » ni « trouver davantage d’envie ».',
  ] },
  { version: '1.72.0', titre: 'Appréciations : plus de tournures', discipline: ['svt', 'pc'], points: [
    '🎲 <b>Autre formulation</b> propose beaucoup plus de phrases : travail régulier ou irrégulier, leçons, bonne volonté, « il est urgent de réagir »…',
    'L’<b>attitude</b> est proposée d’après la moyenne quand aucun critère d’engagement n’est relevé (7/20 → 1, 11/20 → 2, 14/20 → 3, 17/20 → 4). Touche la pastille pour la changer.',
    'Au <b>1er trimestre</b>, la progression n’est plus mentionnée d’office. Touche la pastille « Progression » pour en parler quand même.',
  ] },
  { version: '1.71.0', titre: 'Appréciations anonymes, pour Parcoursup', points: [
    'Dans ✍ Appréciations › ⚙ Réglages, le bouton violet <b>Appréciations anonymes</b> retire le prénom de toutes les appréciations : « L’élève réalise un bon trimestre. Elle… Cette élève doit… ».',
    'Le sens et la longueur maximale sont gardés ; les textes réécrits à la main perdent aussi le prénom. Désactive-le pour revenir au bulletin habituel.',
  ] },
  { version: '1.70.0', titre: 'Fiche bilan : choisis ce que contient le PDF', points: [
    'Dans la fiche bilan d’un élève, le bouton <b>Contenu du PDF</b>, collé au bouton « 📄 PDF », te fait cocher les parties à imprimer : synthèse, vie scolaire, dispenses, appréciation, points d’appui, évolution, compétences, notes, présence et santé.',
    'Par exemple seulement « Présence et santé », ou seulement « Compétences ». Ton choix est gardé pour tous les élèves. Avec « anonyme », la vie scolaire, les dispenses et la santé restent toujours retirées.',
  ] },
  { version: '1.69.0', titre: 'Appréciations : le vouvoiement', points: [
    'Dans ✍ Appréciations › ⚙ Réglages, le nouveau menu <b>Adresse</b> propose le <b>vouvoiement</b> : « Vous réalisez un bon trimestre. Vous devez vous investir davantage dans vos rôles. »',
    'Il marche avec tous les styles et tous les tons, et la longueur maximale est respectée. Par défaut, rien ne change (3e personne).',
  ] },
  { version: '1.68.0', titre: 'Le justificatif de dispense dans la fiche de l’élève', points: [
    'Élèves › Modifier la liste : sous les dates d’une dispense, « 📷 Photo » ouvre la caméra avec un cadre pour viser la feuille ; « 📎 Joindre » prend une photo ou un PDF déjà enregistré.',
    'Touche la vignette pour voir le justificatif en grand, le remplacer ou le retirer. Une ancienne dispense garde le sien (📎) jusqu’à la fin de l’année scolaire.',
  ] },
  { version: '1.67.0', titre: 'Ressources : les fractions et les nombres décimaux', discipline: 'ecole', points: [
    '33 nouvelles ressources sur les fractions (CE1 au CM2) et les nombres décimaux (CM1, CM2), d’après Eduscol : livrets d’accompagnement CE1 et CM2, recommandations pour l’enseignement des fractions, « Fractions et nombres décimaux au cycle 3 », évaluations de début de CM2.',
    'Fiches élèves fabriquées par le carnet, avec de vraies fractions écrites « en étage » : figures à colorier, lire et écrire, comparer, additionner, fractions égales, demi-droite graduée, fraction d’une quantité, fractions décimales et écriture à virgule, comparer et ranger des décimaux, × et ÷ par 10, 100, 1 000, calcul mental, divisions décimales, problèmes.',
    'Fiche adaptée : deux nouvelles aides visuelles, le « mur des fractions » et le tableau de numération avec la virgule.',
  ] },
  { version: '1.66.0', titre: 'Ressources : la numération et les fiches adaptées', discipline: 'ecole', points: [
    '24 nouvelles ressources de numération (cycles 2 et 3), d’après Eduscol : les fiches des évaluations de début de CE2 et de CM1 et le guide « Pour enseigner les nombres, le calcul et la résolution de problèmes au CP ».',
    'Fiches élèves fabriquées par le carnet : dictée de nombres (les nombres à dicter sont sur le corrigé), lettres et chiffres, unités de numération, comparer, encadrer, ranger, suites de nombres, demi-droite graduée.',
    'Nouveau : « Fiche adaptée » pour les élèves en difficulté ou avec un PAP : écriture plus grande, moins d’exercices, aide toujours visible et une aide visuelle (frise numérique, tableau de numération, table de Pythagore, mots-nombres, schéma en barres) ; « très adaptée » ajoute un exemple déjà fait. Rien sur la feuille ne dit qu’elle est adaptée.',
  ] },
  { version: '1.65.0', titre: 'Ressources : multiplication et division', discipline: 'ecole', points: [
    '20 nouvelles ressources de mathématiques (cycles 2 et 3), toutes d’après Eduscol, avec le document cité sur chaque carte et chaque fiche.',
    'Fiches élèves fabriquées par le carnet : tables de multiplication, × 10 / × 100 / × 1 000, × 4, × 8, × 5, décomposer pour multiplier, multiplications posées (corrigé avec les produits partiels), divisions en potence, « 17 = 4 × … + … », trouver le bon résultat sans poser, problèmes de partage et de groupement.',
    'Idées pour la classe : la table de Pythagore, le glisse-nombre, partager avec le matériel avant de poser la division, une séance sur « fois plus, fois moins », toutes les façons de faire un nombre.',
  ] },
  { version: '1.64.0', titre: 'Listes de classe en XML', points: [
    'L’import d’une liste de classe lit aussi les fichiers .xml (tableur enregistré en XML, exports de l’Éducation nationale, d’ONDE ou d’autres logiciels).',
    'Sur iPad, ces fichiers (et les .xls) peuvent maintenant être choisis : ils n’apparaissent plus grisés.',
  ] },
  { version: '1.63.1', titre: 'Ressources : des fiches d’activité plus claires', discipline: 'ecole', points: [
    'La fiche de l’activité se lit d’un coup d’œil : type, durée et niveaux en haut, « En bref », ce que l’élève apprend, le matériel, les étapes numérotées, les variantes.',
    'Quand le carnet fabrique la fiche élève, un exemple corrigé montre ce que l’élève fera.',
  ] },
  { version: '1.63.0', titre: 'Nouvel onglet « Ressources »', discipline: 'ecole', points: [
    'Choisis la matière, puis le cycle, puis la compétence travaillée : le carnet propose des idées d’activités (fiches, jeux, rituels, séances), tirées de ressources publiques (Eduscol, programmes), avec la source.',
    'Pour les mathématiques (nombres et calcul, cycles 2 et 3), le carnet fabrique lui-même les fiches élèves : tables d’addition, calcul mental, opérations posées, petits problèmes. De nouveaux nombres à chaque fois, jusqu’à 4 versions différentes, avec le corrigé, en PDF ou à imprimer.',
    '« Ajouter ma ressource » : range tes propres idées d’activités sous la bonne compétence (dans ton carnet, aucune donnée d’élève).',
  ] },
  { version: '1.62.4', titre: 'Appréciations : plus de comparaison avec la classe', points: [
    'Un élève aux résultats corrects mais sous la moyenne de la classe n’est plus « en retrait par rapport à la classe » dans son appréciation : l’appli parle de ses progrès, de sa marge de progrès ou de ce qu’il peut viser (« progresse à son rythme et peut viser plus haut », « a les moyens d’aller plus loin »…).',
    'La comparaison reste visible pour toi seul, dans la bulle de la rubrique.',
  ] },
  { version: '1.62.2', titre: 'Appréciations : des conseils plus clairs pour les familles', points: [
    'Quand les compétences sont fragiles, l’appli ne dit plus « mieux fixer ses apprentissages » ni « mémoriser les savoir-faire » : elle propose des conseils concrets (mettre en pratique les conseils donnés en cours, s’appliquer davantage dans les exercices…) et plus de tournures différentes avec « 🎲 Autre formulation ».',
  ] },
  { version: '1.62.1', titre: 'Appréciations : compétences cohérentes avec la note', points: [
    'La rubrique <b>Compétences</b> ne monte plus à « très bien » si la moyenne de la période ne l’est pas aussi (seuils et place dans la classe), ni plus d’un niveau au-dessus de la note.',
    'L’investissement, le sérieux, le respect relevés en séance comptent dans l’<b>Attitude</b> et le <b>Comportement</b>, plus dans les compétences. Touche « 🔄 Actualiser toutes » pour refaire les textes modifiés à la main.',
  ] },
  { version: '1.62.0', titre: 'Appréciations : tout actualiser d’un coup', points: [
    'Dans <b>✍ Appréciations</b>, le bouton <b>« 🔄 Actualiser toutes »</b> refait les appréciations de la période avec tes réglages actuels.',
    'Les textes modifiés à la main ne suivent pas les réglages : l’appli te propose de les remplacer aussi, et si tu veux de revenir aux niveaux calculés là où tu avais changé une rubrique. Ce qu’elle a appris de tes corrections est gardé.',
  ] },
  { version: '1.61.1', titre: 'Bilan pour le PP : feuille plus courte', discipline: 'eps', points: [
    'La phrase « Pendant les séances du T1 : … » reste dans la fenêtre, pour toi, mais n’est plus imprimée sur la feuille du PP. Les pastilles (ex. « performances sous la classe en séance ») et ta remarque y sont toujours.',
  ] },
  { version: '1.61.0', titre: 'Compétences de l’école : le cycle 2 est complet', discipline: 'ecole', points: [
    'Questionner le monde (CE1, CE2), histoire-géographie et sciences et technologie (CP) : les objectifs du programme.',
    'Le CP suit déjà les nouveaux programmes d’histoire-géographie et de sciences ; le CE1 et le CE2 gardent « Questionner le monde » cette année et passeront aux nouveaux programmes tout seuls à la rentrée 2027.',
    'Toutes les matières du CP au CM2 ont maintenant leurs objectifs : Notes › <b>Compétences</b>.',
  ] },
  { version: '1.60.0', titre: 'Compétences de l’école : arts et EPS au cycle 2', discipline: 'ecole', points: [
    'Enseignements artistiques CP, CE1 et CE2 : les objectifs du programme en arts plastiques et en éducation musicale.',
    'EPS CP, CE1 et CE2 : les objectifs du programme, par domaine. CP : nouveau programme 2026 ; CE1 et CE2 : programme de 2020 cette année, celui de 2026 à la rentrée 2027.',
    'Notes › <b>Compétences</b> : choisis la matière « — cycle 2 » en haut de la fenêtre.',
  ] },
  { version: '1.59.0', titre: 'Compétences de l’école : la langue vivante au cycle 2', discipline: 'ecole', points: [
    'Langue vivante CP, CE1 et CE2 : les objectifs du programme, par activité (écouter et comprendre, parler en continu, réagir et dialoguer, lire, écrire, médiation).',
    'CP : nouveau programme 2026. CE1 et CE2 : programme de 2020 cette année ; celui de 2026 prendra sa place tout seul à la rentrée 2027.',
    'Notes › <b>Compétences</b> : choisis « Langue vivante — cycle 2 » en haut de la fenêtre.',
  ] },
  { version: '1.58.0', titre: 'Compétences de l’école : l’EMC au cycle 2', discipline: 'ecole', points: [
    'Enseignement moral et civique CP, CE1 et CE2 : les objectifs du programme, thème par thème (CP : se reconnaître comme individu et élève ; CE1 : respecter les autres ; CE2 : apprendre ensemble et vivre ensemble).',
    'Notes › <b>Compétences</b> : choisis « Enseignement moral et civique — cycle 2 » en haut de la fenêtre.',
    'Filtre par niveau : les domaines sans objectif pour ce niveau ne s’affichent plus.',
  ] },
  { version: '1.57.0', titre: 'Compétences de l’école : le cycle 2 (français et maths)', discipline: 'ecole', points: [
    'CP, CE1 et CE2 : les objectifs du programme de français (lecture, écriture, oral, vocabulaire, grammaire et orthographe) et de mathématiques (nombres et calcul, grandeurs et mesures, espace et géométrie, données), année par année.',
    'Chaque objectif compte dans son domaine du livret ; filtre par niveau pour ne voir que ceux du CP, du CE1 ou du CE2.',
    'Notes › <b>Compétences</b> : choisis « Français — cycle 2 » ou « Mathématiques — cycle 2 » en haut de la fenêtre.',
  ] },
  { version: '1.56.0', titre: 'Compétences de l’école : l’EPS', discipline: 'ecole', points: [
    'EPS CM1 et CM2 : les objectifs du programme, par domaine (se déplacer, construire des équilibres, s’exprimer avec son corps, coopérer et s’opposer).',
    'CM1 : nouveau programme 2026. CM2 : programme de 2020 cette année ; celui de 2026 prendra sa place tout seul à la rentrée 2027.',
    'Notes › <b>Compétences</b> : choisis « Éducation physique et sportive » en haut de la fenêtre.',
  ] },
  { version: '1.55.0', titre: 'Compétences de l’école : les arts', discipline: 'ecole', points: [
    'Enseignements artistiques CM1 et CM2 : les objectifs du programme en arts plastiques (créer, mener un projet, parler de son travail et des œuvres), en éducation musicale (chanter, écouter, créer, argumenter) et en histoire des arts.',
    'Chaque objectif compte dans son domaine du livret : arts plastiques, éducation musicale ou histoire des arts.',
    'Notes › <b>Compétences</b> : choisis « Enseignements artistiques » en haut de la fenêtre.',
  ] },
  { version: '1.54.0', titre: 'Compétences de l’école : la langue vivante', discipline: 'ecole', points: [
    'Langue vivante CM1 et CM2 : les objectifs du programme, par activité (écouter et comprendre, parler en continu, réagir et dialoguer, lire et comprendre, écrire, médiation), au niveau A1.',
    'CM1 : nouveau programme 2026. CM2 : programme de 2020 cette année ; celui de 2026 prendra sa place tout seul à la rentrée 2027.',
    'Notes › <b>Compétences</b> : choisis « Langue vivante » en haut de la fenêtre.',
  ] },
  { version: '1.53.1', titre: 'Objectifs du programme dans l’ordre du livret', discipline: 'ecole', points: [
    'Dans la fenêtre d’une évaluation, les objectifs du programme suivent maintenant l’ordre des domaines du dessus (en français : Oral, Lecture, Écriture, Langue). Même ordre dans « Compétences de l’école ».',
  ] },
  { version: '1.53.0', titre: 'Notes facultatives', sauf: 'ecole', points: [
    'Dans la fenêtre d’une évaluation, sous « Note non significative » : <b>Note facultative</b>, qui ne peut que faire monter la moyenne.',
    '<b>Comme un bonus</b> : seuls les points au-dessus de 10/20 s’ajoutent (moyenne 14 avec 12 et 16 ; bonus 17 → 17,5 ; un 8 n’ajoute rien).',
    '<b>Comme une note</b> : elle compte seulement si elle fait monter la moyenne de l’élève (sinon elle est ignorée, pour lui seul).',
  ] },
  { version: '1.52.0', titre: 'Compétences de l’école : l’enseignement moral et civique', discipline: 'ecole', points: [
    'EMC CM1 et CM2 : les objectifs du programme de 2024, par axe (CM1 : civisme, égalité et dignité, fraternité ; CM2 : citoyenneté, libertés et droits, respect des droits de tous, laïcité), plus les démarches (débat réglé, argumentation, coopération).',
    'Notes › <b>Compétences</b> : choisis « Enseignement moral et civique » en haut de la fenêtre. Tes autres listes ne bougent pas.',
  ] },
  { version: '1.51.0', titre: 'Compétences de l’école : sciences et technologie', discipline: 'ecole', points: [
    'Sciences et technologie CM1 et CM2 : les objectifs du programme (la matière, la lumière et l’électricité, le vivant, la Terre, le corps humain, les objets techniques), plus les démarches scientifiques.',
    'CM1 : nouveau programme 2026. CM2 : programme de 2023 cette année ; celui de 2026 prendra sa place tout seul à la rentrée 2027.',
    'Notes › <b>Compétences</b> : choisis « Sciences et technologie » en haut de la fenêtre.',
  ] },
  { version: '1.50.0', titre: 'Compétences de l’école : l’histoire-géographie', discipline: 'ecole', points: [
    'Histoire-géographie CM1 et CM2 : les objectifs du programme, par thème (le Moyen Âge, la monarchie, 1789… ; se nourrir, se déplacer…), plus les démarches (frise, carte, document, oral et écrit).',
    'CM1 : nouveau programme 2026. CM2 : programme de 2020 cette année ; celui de 2026 prendra sa place tout seul à la rentrée 2027.',
    'Notes › <b>Compétences</b> : choisis « Histoire et géographie » en haut de la fenêtre. Tes listes de français et de maths ne bougent pas.',
  ] },
  { version: '1.49.0', titre: 'Compétences de l’école : les mathématiques aussi', discipline: 'ecole', points: [
    'Mathématiques CM1 et CM2 : les <b>objectifs du programme 2025</b>, rangés par domaine (nombres et calcul, grandeurs et mesures, espace et géométrie, données et probabilités, proportionnalité, pensée informatique).',
    'Notes › <b>Compétences</b> : choisis la matière en haut de la fenêtre, coche ce que l’équipe travaille. Ta liste de français ne bouge pas.',
    'Dans une évaluation de mathématiques, coche les objectifs travaillés : chacun a sa colonne de degrés, et le livret s’en sert pour proposer le degré du domaine.',
  ] },
  { version: '1.48.0', titre: 'Compétences de l’école : les objectifs du programme de français', discipline: 'ecole', points: [
    'Français CM1 et CM2 : les <b>objectifs du programme 2025</b>, rangés par domaine (lecture, culture littéraire, écriture, oral, vocabulaire, grammaire). Par exemple, en CM1 : « Lire sans effort un texte d’une page silencieusement ou à voix haute ».',
    '⚙ Réglages › <b>Compétences de l’école</b> (ou Notes › bouton <b>Compétences</b>) : l’équipe coche les objectifs qu’elle travaille et en ajoute si besoin. <b>Exporter</b> donne un fichier pour les collègues, qui l’<b>importent</b> : tout le monde a la même liste.',
    'Dans une évaluation de français, coche les objectifs travaillés : chacun a sa colonne de degrés. Le livret s’en sert pour proposer le degré du domaine.',
  ] },
  { version: '1.47.0', titre: 'Fiche bilan en PDF : plus facile à lire', discipline: 'ecole', points: [
    'Les <b>compétences</b> sont rangées <b>par matière</b>, comme dans le livret : les degrés obtenus, du premier au dernier, puis où en est l’élève, écrit en toutes lettres. Une légende des degrés est en haut du tableau.',
    'Les <b>évaluations</b> passent en page 2, en liste courte par matière (date, titre, résultat).',
  ] },
  { version: '1.46.0', titre: 'Fiche bilan : aperçu avant d’imprimer', discipline: 'ecole', points: [
    'Dans la fiche bilan d’un élève, le bouton <b>PDF</b> montre maintenant les pages telles qu’elles seront, comme pour le livret : synthèse, appréciation, points d’appui, compétences et évaluations.',
    'Puis <b>Télécharger le PDF</b> ou <b>Imprimer</b>. Case « anonyme » cochée : ni nom, ni absences, ni santé. Tes observations n’y sont jamais.',
  ] },
  { version: '1.45.0', titre: 'Appréciations : un portrait plus simple, des phrases liées', discipline: 'ecole', points: [
    'Le <b>portrait</b> de l’élève passe de 45 à 18 pastilles, rangées par thème : <b>Au travail</b>, <b>Écoute et oral</b>, <b>Avec les autres</b>. Sur chaque ligne, les qualités d’abord, puis les points à surveiller.',
    'Les <b>situations</b> n’apparaissent que quand elles servent (« Prêt·e pour le collège » en CM2 en fin d’année, « La lecture se met en place » en CP et CE1…) ; les autres sont dans <b>+ Autre situation</b>. Au-delà de 3 pastilles, les autres s’estompent.',
    'Tes choix d’avant sont repris (« Sérieux » devient « Consciencieux », « Bavardages » devient « Se laisse distraire »…).',
    'Nouveau style <b>« Liées »</b>, par défaut : moins de phrases courtes, plus de liens. « Consciencieuse et curieuse, Chloé réussit bien ses apprentissages, même si… Elle doute encore d’elle : il faut maintenant oser se lancer. » Le style « Phrases » reste dans ⚙ réglages.',
  ] },
  { version: '1.44.0', titre: 'Livret : aperçu avant d’imprimer', discipline: 'ecole', points: [
    'Dans le livret, le bouton <b>« Aperçu, PDF, impression »</b> montre les pages telles qu’elles seront, élève par élève, avant de les imprimer.',
    'Tu peux aussi <b>télécharger le PDF</b> du livret d’un élève ou de toute la classe (chaque élève sur sa page).',
  ] },
  { version: '1.43.0', titre: 'Appréciations : l’appli apprend de tes corrections', points: [
    'Quand tu corriges une appréciation (✍ Appréciations ou fiche bilan), l’appli retient tes changements : « Bon courage ! » → « Courage ! », un mot remplacé, un mot retiré…',
    'Fait chez <b>deux élèves</b>, le changement est appliqué ensuite à toutes ses propositions (chez un seul : pour cet élève seulement).',
    'En bas de la fenêtre, <b>🧠 Apprentissage</b> dit combien de tournures sont retenues ; touche-le pour voir la liste et décocher ce qui ne te va pas.',
  ] },
  { version: '1.42.0', titre: 'Appréciations : style « Liées » par défaut', points: [
    'Les appréciations sont rédigées en phrases <b>reliées</b> (« X a de bonnes capacités motrices, mais son investissement encore irrégulier… ») plutôt qu’en petites phrases à la suite.',
    'Tu peux toujours revenir au style « Phrases » dans les réglages des appréciations : ton choix sera gardé.',
  ] },
  { version: '1.41.0', titre: 'Appréciations : comportement en classe et relations avec les autres', points: [
    'Un critère de <b>comportement en classe</b> (comportement, écoute, concentration, consignes, bavardages) n’est plus confondu avec le <b>rapport aux autres</b> : « Le comportement en classe freine les apprentissages » plutôt que « Le rapport aux autres reste à améliorer ».',
    'Beaucoup plus de tournures pour le social (respect, fair-play, entraide, émotions, comportement) : 🎲 Autre formulation propose vraiment d’autres phrases.',
  ] },
  { version: '1.40.0', titre: 'Appréciations : les compétences de savoir-être comptent', points: [
    'Un élève qui a de bonnes notes mais un <b>degré 1 ou 2</b> sur une compétence de savoir-être (AFL3, « solidaire de ses partenaires », « accepter le résultat », ou un critère que tu as écrit : coéquipiers, gestion des émotions, rapport aux autres, investissement…) n’a plus une appréciation « tout va bien ».',
    'L’appréciation nomme le point en clair (« Toutefois, la coopération avec ses partenaires reste fragile ») et l’objectif suit (« mieux coopérer avec ses partenaires »), sans « Bravo » à la fin.',
    'Seuls les degrés choisis à la main comptent (pas ceux pré-remplis d’après la note). La pastille « Compétences » dit d’où vient son niveau ; touche-la pour le changer.',
  ] },
  { version: '1.39.0', titre: 'Tablette Android : le carnet arrive bien sur l’ordinateur', points: [
    'Sur Android, « Enregistrer » ne pose le fichier que dans <b>Téléchargements</b> : il faut le déplacer sur la clé. L’appli disait pourtant « Tout est enregistré sur la clé ». Maintenant le bouton reste orange (« À déplacer ») jusqu’à ce que tu touches « C’est fait : il est sur la clé » dans le menu Enregistrer.',
    'Sur l’ordinateur avec la clé, Enregistrer › Aide et dépannage › Plus d’options › <b>Reprendre un fichier de la tablette</b> : choisis le .json de la tablette où qu’il soit (racine de la clé, Téléchargements…). Il est réuni au carnet puis écrit sur la clé.',
    'Un fichier de la tablette rangé dans un sous-dossier du dossier du carnet est aussi repris tout seul.',
    'Tablette qui ouvre directement le dossier de la clé (Chrome Android récent) : elle enregistre comme un ordinateur, mais l’autorisation se perd quand on ferme l’appli. Le bouton clignote donc en orange tant que ce n’est pas enregistré, un message prévient si l’enregistrement automatique n’a pas pu se faire, et l’appli enregistre tout de suite quand tu passes à une autre appli (si la clé est branchée et autorisée).',
  ] },
  { version: '1.38.0', titre: 'Appréciations : des textes variés dans une même classe', points: [
    'Le style <b>Liées</b> est maintenant proposé par défaut (EPS). Tu peux toujours choisir « Phrases » dans ✍ Appréciations › Réglages.',
    'Les élèves d’une même classe se partagent les tournures : deux élèves au même profil (mêmes notes, mêmes compétences) n’ont plus la même appréciation, et une formule revient le moins souvent possible.',
    'Banque enrichie : synonymes (capacités, qualités, aptitudes ; résultats, performances…), nouveaux débuts de phrase, objectifs et fins de phrase plus variés.',
  ] },
  { version: '1.37.1', titre: 'Appréciations : une rubrique décochée n’est plus jamais dite', points: [
    'Dans ✍ Appréciations › Réglages, décocher une rubrique (progression, comportement, méthodologie…) la retire de toutes les appréciations de la classe, aussitôt. Avant, elle revenait quand le carnet y signalait une difficulté.',
    'Le point de vigilance (⚠) reste pour les rubriques cochées : elles passent alors en priorité.',
  ] },
  { version: '1.37.0', titre: 'Appréciations : un nouveau style « Liées »', points: [
    'Dans ✍ Appréciations › Réglages, le style <b>Liées</b> rédige des phrases reliées entre elles au lieu d’une phrase par rubrique : « Volontaire et appliquée, Léa s’appuie sur de bonnes capacités motrices pour progresser régulièrement. Qu’elle garde cette dynamique : bravo ! »',
    'L’engagement et les résultats sont dits dans la même phrase ; les progrès, les rôles, le comportement ou les absences viennent ensuite avec un mot de liaison ; l’objectif et les félicitations sont rattachés à la fin. Le style « Phrases » reste disponible.',
    'Il faut que le sexe de l’élève soit renseigné (accords) et que la motricité soit mentionnée ; sinon, l’appli écrit en style « Phrases ».',
  ] },
  { version: '1.36.4', titre: 'Passerelle te prévient de ses mises à jour', points: [
    'L’extension <b>Passerelle</b> (version 0.17) t’indique quand le Carnet en contient une version plus récente, avec les 3 gestes pour la mettre à jour : télécharger, extraire au même endroit, cliquer sur <b>Recharger</b>. Plus besoin de la retirer puis de la remettre.',
    'La fenêtre du bouton puzzle affiche le numéro de version et ces 3 gestes. Cette fois encore, remplace le dossier de l’extension.',
  ] },
  { version: '1.36.2', titre: 'Passerelle : noms reconnus sur toutes les pages', points: [
    'L’extension <b>Passerelle</b> (version 0.16.1) reconnaît les élèves même quand École Directe <b>coupe le nom</b> (« Etien… »), ajoute la <b>classe ou le groupe</b> entre parenthèses, inverse nom et prénom, ou affiche un 2e prénom. Si deux élèves restent possibles, elle bloque toujours. Pense à remplacer le dossier de l’extension.',
  ] },
  { version: '1.36.1', titre: 'Passerelle : modèles de messages', points: [
    'L’extension <b>Passerelle</b> (version 0.16, bouton puzzle) propose des <b>modèles de messages</b> dans la messagerie d’École Directe, d’après l’objet que tu tapes : oubli de tenue, dispense, absences, blessure, attitude, félicitations, natation, sortie, AS, évaluation, réponse aux parents, collègues.',
    'Chaque modèle existe en <b>mail</b> et en <b>mot dans le carnet</b> ; tu complètes les cases (prénom, date…), tu copies, puis tu colles. Rien n’est envoyé à ta place. Pense à remplacer le dossier de l’extension.',
  ] },
  { version: '1.36.0', titre: 'Bilan pour le PP : tes seuils, classe par classe', points: [
    'Dans <b>Bilan pour le PP</b>, le bouton <b>Réglages</b> en haut de la fenêtre règle, pour la classe : résultats fragiles sous… (ex. 14 pour une bonne classe), baisse ou progrès d’au moins…, absences et oublis à partir de…, excellents résultats, félicitations et compliments à partir de…',
    'Tu choisis aussi ce que les <b>séances</b> font remonter (absences, investissement et sérieux, performances). Les propositions se refont aussitôt ; « Valeurs de départ » remet tout comme avant.',
  ] },
  { version: '1.35.0', titre: 'Bilan pour le PP : ce que montrent les séances', points: [
    'Dans <b>Bilan pour le PP</b>, les élèves à signaler tiennent compte des <b>leçons du trimestre</b>, comparées à la classe : <b>absences</b> aux séances, <b>investissement</b> ou <b>sérieux</b> insuffisants (données relevées sur 1 à 4 ou en liste), <b>performances</b> nettement sous la classe (temps, distances, points, degrés).',
    'Une phrase l’explique sous l’élève, dans la fenêtre : « Pendant les séances du T1 : Temps 2:24,9 (classe 2:08,2)… ». Tu peux toujours décocher.',
  ] },
  { version: '1.34.1', titre: 'Chercher un élève dans la grille', points: [
    'Dans <b>Notes</b> et <b>Leçons</b>, un petit champ <b>« Chercher… »</b> sous « Élève » : tape quelques lettres (par exemple « am ») : il ne reste que les élèves dont le <b>nom ou le prénom</b> les contient.',
    '<b>Échap</b> (ou effacer le texte) fait revenir toute la classe.',
  ] },
  { version: '1.33.1', titre: 'Dispenses : dates et historique', points: [
    'Dans la <b>fiche bilan</b> (toucher le nom d’un élève dans Notes), ses <b>dispenses</b> apparaissent avec leurs dates, même s’il y en a eu plusieurs.',
    'Liste des élèves : quand une dispense est terminée, <b>« + Nouvelle dispense »</b> en ouvre une autre ; l’ancienne est gardée.',
    'Dispense de <b>plus d’un trimestre</b> : les <b>absences</b> pendant la dispense deviennent aussitôt <b>« Dispensé »</b> et ne comptent plus dans la vie scolaire (aussi celles notées avant la saisie de la dispense). Dispense plus courte : l’élève doit être présent, ses absences comptent.',
    'Correction : les <b>dates de dispense</b> se tapent enfin au clavier sans que le champ perde la main.',
  ] },
  { version: '1.32.0', titre: 'Bilan pour le PP : aperçu et vrai PDF', points: [
    'Le bouton <b>« Aperçu et PDF »</b> montre les pages telles qu’elles seront, puis <b>« Télécharger le PDF »</b> l’enregistre directement dans tes téléchargements (sans passer par l’impression), ou « Imprimer ».',
  ] },
  { version: '1.31.0', titre: 'Bilan pour le PP : les élèves à valoriser', points: [
    'Nouvelle partie <b>« Élèves à valoriser au conseil »</b> : l’appli coche ceux qui ont un point fort (en progrès, excellents résultats, très investi, comportement exemplaire) ; tu coches qui tu veux et tu ajoutes une remarque, comme pour les élèves à signaler.',
  ] },
  { version: '1.30.0', titre: 'Bilan pour le PP', points: [
    'Tu ne peux pas aller au conseil de classe ? Notes › <b>Bilan pour le PP</b> prépare une feuille à lui remettre : la classe en un coup d’œil (moyenne, présence, oublis, activités), tes propositions de mentions, les élèves à signaler, ton message, et, si tu coches « Appréciations en annexe », une page avec les appréciations du bulletin.',
    'L’appli propose tout d’après ton carnet ; tu corriges, puis <b>Imprimer / PDF</b>. PAI et BEP ne sont jamais écrits sur la feuille.',
  ] },
  { version: '1.29.0', titre: 'Plus d’émojis : des icônes partout', points: [
    'Tout le carnet passe aux <b>icônes dessinées</b>, du même style que l’appel et les outils : barre du haut, onglets, fenêtres, outils de séance, aide.',
    'Les pastilles de couleur (orange, rouge, jaune, bleu) restent des pastilles de couleur : elles gardent leur sens.',
    'Ce que tu écris toi-même (remarques, observations) n’est pas touché.',
  ] },
  { version: '1.28.0', titre: 'Plus d’élèves à l’écran', points: [
    'Par défaut, le carnet s’affiche maintenant en <b>texte petit</b> et en <b>grilles compactes</b> : on voit plus d’élèves d’un coup. Pour revenir comme avant : ⚙ Réglages › Apparence › Taille du texte « Normale » et Espacement « Normale ».',
  ] },
  { version: '1.27.0', titre: 'Un carnet plus lisible', points: [
    'Les <b>degrés 2 et 3</b> s’écrivent maintenant en foncé : on les lit bien, même au soleil. Les couleurs ne changent pas.',
    '<b>Appel</b> et <b>Outils</b> : des icônes dessinées, toutes du même style. Sur téléphone, chaque bouton de l’appel garde son nom (Présent, Absent, Retard…).',
    'Sur téléphone, onglet <b>Notes</b> : les boutons Importer, Reporter, Appréciations et Note → degré sont rangés dans <b>Plus</b> ; le tableau des notes remonte.',
    'Moins de gras dans le tableau des notes : la moyenne de l’année ressort mieux.',
  ] },
  { version: '1.26.0', titre: 'Absent ou dispensé d’un seul geste', points: [
    '👆 Reste appuyé sur une case de degré (Notes, Leçons) : les degrés s’affichent au-dessus, et <b>en dessous</b> : dispensé, absent, malade, blessé et vide. <b>Glisse vers le bas</b> et relâche sur le bon statut.',
  ] },
  { version: '1.25.0', titre: 'Des appréciations qui se suivent et qui apprennent', discipline: 'ecole', points: [
    'Fiche d’un élève › Appréciation : <b>plus de pastilles</b> (gentil, calme, réfléchi, créatif, bon camarade, aime lire… ; timide à l’oral, leçons pas apprises, gère mal ses émotions, conflits… ; arrivé en cours d’année, prêt pour le collège…) et plus de tournures.',
    '<b>Lien avec la période précédente</b> : quand tu retires une pastille « À surveiller », l’appli le dit (« Elle a pris confiance en elle depuis le premier trimestre ») ; si elle reste, « Comme au premier trimestre, il bavarde encore… ». Une participation, un comportement ou une matière qui change nettement est aussi relevé. Case dans ⚙ réglages.',
    '<b>Textes tous différents</b> : dans une même classe, les élèves se partagent les tournures, deux élèves voisins n’ont plus la même phrase.',
    '<b>L’appli apprend de tes corrections</b> : un mot que tu remplaces chez deux élèves est ensuite remplacé partout (« maintenant » → « désormais ») ; une phrase que tu ajoutes pour un élève lui est reproposée aux autres périodes (« Tes phrases »). Tout reste dans ton carnet ; ⚙ réglages › 🧠 pour décocher.',
  ] },
  { version: '1.24.0', titre: 'Des appréciations plus humaines', discipline: 'ecole', points: [
    'Fiche d’un élève › Appréciation : un <b>portrait</b> en pastilles. Touche 2 ou 3 <b>qualités</b> (consciencieux, volontaire, souriant, moteur de la classe…), un <b>point à surveiller</b> (manque de confiance, étourderie…) ou une <b>situation</b> (nouveau dans l’école, la lecture se met en place…).',
    'L’appréciation parle alors d’abord de l’élève : « Clara est une élève consciencieuse et volontaire. Sa participation orale est très appréciée. » Les matières passent après. Le portrait est repris aux périodes suivantes.',
    'Elle commence selon le moment de l’année (« Excellent début d’année ! ») et peut finir en ton nom (« Je la félicite et l’encourage à poursuivre. »), avec des souhaits de fêtes en décembre. Les deux se décochent dans les réglages de l’appréciation.',
  ] },
  { version: '1.23.0', titre: 'Des appréciations d’école', discipline: 'ecole', points: [
    'Fiche d’un élève › <b>Appréciation</b> : de nouvelles rubriques d’école, <b>Apprentissages</b>, <b>À consolider</b>, <b>Participation</b>, <b>Comportement</b>, <b>Autonomie</b> et <b>Soin</b>. Touche une rubrique pour changer son niveau.',
    'Les phrases sont écrites pour les familles : la <b>matière</b> la plus réussie et la plus fragile sont citées (« en mathématiques »), sans comparaison avec le reste de la classe.',
    'Autonomie et soin viennent de tes observations (« autonome », « besoin d’aide », « soigné », « brouillon »…) ; sans observation, touche la rubrique pour lui donner un niveau.',
  ] },
  { version: '1.22.0', titre: 'Les réglages des notes au bon endroit', discipline: 'ecole', points: [
    'Onglet <b>Notes</b>, tout à droite : <b>« Réglages des notes »</b>. On y trouve la correspondance <b>note → degré</b> (ex. 10 / 14 / 18), les <b>noms des 4 degrés</b> et les <b>compétences évaluées</b> (en créer, en modifier).',
    'Ces réglages ne sont plus en double dans les Réglages du carnet ni dans « Modifier la classe ».',
  ] },
  { version: '1.21.7', titre: 'Le tableau des notes sur tout l’écran', discipline: 'ecole', points: [
    'Onglet <b>Notes</b> : le tableau prend maintenant <b>toute la hauteur de l’écran</b>. Fais défiler : les filtres remontent d’abord, puis tu parcours les élèves.',
  ] },
  { version: '1.21.6', titre: 'Les réglages toujours à portée', discipline: 'ecole', points: [
    'Les <b>Réglages</b> du carnet ont maintenant leur <b>roue</b> dans la barre du haut, à côté du bouclier : on les ouvre depuis n’importe quel onglet.',
  ] },
  { version: '1.21.5', titre: 'Un carnet sans émojis', discipline: 'ecole', points: [
    'Partout dans le carnet École (barre, fiches, outils, réglages), les émojis laissent la place aux <b>icônes au trait</b> de l’appel.',
    'La couleur ne sert que quand elle dit quelque chose : vert pour ce qui est validé, rouge pour une alerte.',
  ] },
  { version: '1.21.3', titre: 'Des outils pour la classe', discipline: 'ecole', points: [
    'Onglet <b>Outils</b> : place aux outils du professeur des écoles. Les outils de sport restent dans le carnet EPS.',
    'Nouveaux : <b>Métiers de la classe</b>, <b>Coupons rendus</b>, <b>Bibliothèque</b>, <b>Minuteur visuel</b>, <b>Journée</b>, <b>Tour de parole</b>, <b>Niveau sonore</b> et <b>Consignes en grand</b>.',
    'Le niveau sonore écoute le micro sur l’appareil : rien n’est enregistré ni envoyé.',
  ] },
  { version: '1.21.2', titre: 'Le bilan de l’appel sur une page', discipline: 'ecole', points: [
    'Appel › <b>Bilan</b> : le <b>calendrier de la classe</b> montre chaque jour d’un coup d’œil (vert, orange, rouge selon les absents) ; touche un jour pour savoir qui manquait.',
    'Le <b>PDF</b> tient sur <b>une seule page</b>, comme une fiche de cahier : chiffres clés, calendrier, élèves à suivre, visa.',
    'Onglet <b>Outils</b> : des bulles à l’encre, avec une touche de rouge.',
  ] },
  { version: '1.21.1', titre: 'Un carnet aux couleurs du cahier', discipline: 'ecole', points: [
    'Le carnet École prend l’allure d’un <b>cahier d’écolier</b> : fond crème, encre bleue, lignes et marge rouge, en clair comme en sombre.',
    'Des <b>icônes dessinées</b> partout (onglets, livret, cahier journal, outils, aide) à la place des émojis.',
    'Le tableau jour par jour du <b>bilan de l’appel</b> suit le même style.',
  ] },
  { version: '1.21.0', titre: 'Des réglages propres à chaque discipline', points: [
    'Les <b>Réglages du carnet</b> (couleurs, saisie, compétences, onglets, appréciations, périodes) sont maintenant <b>propres à la discipline</b> : les changer en École ne touche pas au carnet EPS, et inversement. Tes réglages actuels sont gardés.',
    'En École, la fenêtre ne montre que ce qui sert à l’école.',
  ] },
  { version: '1.20.0', titre: 'Le bilan de l’appel en PDF', discipline: 'ecole', points: [
    'Appel › <b>Bilan</b> : la <b>semaine</b>, le <b>mois</b> ou le <b>trimestre</b>, avec les flèches pour passer de l’un à l’autre.',
    '<b>Aperçu, PDF, impression</b> : tu vois les pages (synthèse avec graphiques, puis le registre jour par jour), puis tu les télécharges en PDF ou tu les imprimes.',
  ] },
  { version: '1.19.2', titre: 'Ta classe, dans l’onglet Élèves', discipline: 'ecole', points: [
    'Plus de place : la colonne des classes, à gauche, a disparu.',
    'Onglet <b>Élèves</b>, en haut à droite : <b>Modifier la classe</b>, <b>Nouvelle classe</b> et <b>Réglages</b>. Si tu as plusieurs classes, tu passes de l’une à l’autre au même endroit.',
  ] },
  { version: '1.19.0', titre: 'Un calendrier à côté de l’appel', discipline: 'ecole', points: [
    'Dans <b>Appel</b>, un calendrier à droite : sous chaque jour, deux petits traits (matin, après-midi) montrent si l’appel est fait. Touche un jour pour l’ouvrir.',
    'Sur téléphone : la <b>semaine</b> au-dessus de la liste.',
  ] },
  { version: '1.18.2', titre: 'Le registre du mois, plus lisible', discipline: 'ecole', points: [
    'Appel › <b>Bilan du mois</b> : tout le mois jour après jour, week-ends grisés, matin à gauche et après-midi à droite.',
    'Un point pour chaque présent : seuls les absences et les retards ressortent. Le <b>% de présence</b> de chaque élève est à droite.',
  ] },
  { version: '1.18.1', titre: 'Un appel plus sobre', discipline: 'ecole', points: [
    'L’<b>appel</b> et le <b>bilan du mois</b> ont de nouvelles icônes, plus lisibles, en clair comme en sombre.',
  ] },
  { version: '1.18.0', titre: 'Un bilan d’appel qui se lit d’un coup d’œil', discipline: 'ecole', points: [
    '👀 Dans Appel › 📊 <b>Bilan du mois</b> : les chiffres clés, puis <b>qui regarder d’abord</b>, avec le seuil des 4 demi-journées non justifiées.',
    '🗓 Le <b>mois jour par jour</b> en couleurs (haut = matin, bas = après-midi), à imprimer comme registre.',
  ] },
  { version: '1.17.1', titre: 'Cacher les infos sensibles', points: [
    '🛡 En haut, le <b>bouclier</b> (ou la touche <b>F8</b>) cache les PAI, BEP, dispenses, pratiques adaptées, alertes, remarques et observations. Le reste du carnet reste utilisable : pratique pour un écran projeté.',
    'Touche-le à nouveau pour tout réafficher. Rien n’est effacé. Pour protéger le carnet quand tu t’absentes, garde le <b>🔒</b>.',
  ] },
  { version: '1.15.2', titre: 'Tes appréciations vers École Directe', points: [
    '✍ Dans <b>Appréciations</b>, <b>Reporter sur École Directe</b> prépare les textes de la période pour l’extension du carnet, qui s’appelle désormais <b>Passerelle</b>.',
    'Dans École Directe, un panneau montre le texte de l’élève où se trouve ton curseur : <b>Ctrl+V</b>, tu relis, <b>Entrée</b>. C’est toi qui enregistres.',
    'Les appréciations proposées font désormais <b>250 caractères</b> au plus, la limite d’École Directe. Tu peux changer cette longueur dans leurs réglages.',
  ] },
  { version: '1.14.2', titre: 'Les extensions du carnet', points: [
    '🧩 Le <b>bouton puzzle</b>, en bas à gauche, ouvre la liste des extensions, à commencer par <b>Passerelle</b>.',
    'Elle reste passive : un clic te la donne, avec un guide pour l’ajouter à ton navigateur et un <b>guide PDF</b> complet.',
  ] },
  { version: '1.13.0', titre: 'Clé USB : un carnet mieux protégé', points: [
    '🔑 Après un enregistrement sur la clé, l’appli <b>relit le fichier</b> et te dit quand tu peux la retirer. Éjecte-la si possible.',
    'Si le carnet de la clé est abîmé, l’appli le <b>garde de côté</b> et te propose de reprendre la dernière copie lisible : rien n’est effacé.',
  ] },
  { version: '1.12.0', titre: 'Préparer ses notes pour École Directe', points: [
    '📋 Dans Notes, <b>Reporter mes notes sur École Directe</b> copie les notes d’une évaluation pour l’extension du carnet, qui les remet dans l’ordre de la grille.',
    'Tu gardes la main : c’est toi qui colles et qui enregistres dans École Directe. Rien n’est envoyé.',
  ] },
  { version: '1.11.3', titre: 'Un nouveau logo', points: [
    '📓 Le chrono laisse la place à une <b>page de cahier</b> : le carnet sert maintenant à plusieurs disciplines et à l’école.',
    'Sur l’écran d’accueil, l’ancienne icône peut rester un moment : selon l’appareil, il faut réinstaller l’application pour voir la nouvelle.',
  ] },
  { version: '1.11.0', titre: 'Volley-ball : de nouvelles façons de progresser', discipline: 'eps', points: [
    '🏐 Dans Ateliers, <b>Match par équipe</b> : une règle de jeu pour chaque équipe, d’après son geste le plus fragile.',
    '✅ <b>Bilan de l’atelier</b> : note qui a réussi, l’appli propose le niveau suivant. ➕ <b>Ma fiche</b> : ajoute tes propres situations à la banque.',
  ] },
  { version: '1.10.0', titre: 'De nouveaux outils pour la classe', discipline: 'ecole', points: [
    '📖 <b>Fluence et rituels</b> : la minute de lecture, les scores de calcul mental, de dictée et de tables, la courbe de chaque élève.',
    '🧩 <b>Groupes de besoin</b> d’après les derniers degrés. 🪑 <b>Plan de classe</b>, à imprimer pour un remplaçant. Tout est dans l’onglet Outils.',
  ] },
  { version: '1.9.0', titre: 'Un nouveau carnet : École élémentaire', discipline: 'ecole', points: [
    '🏫 Une classe, toutes les matières : <b>évaluations en degrés</b> (note en option), filtres par matière et par niveau.',
    '✅ <b>Appel par demi-journée</b>, cantine et bilan du mois. 📓 <b>Cahier journal</b>. 📘 <b>Livret de période</b> à recopier dans le LSU.',
  ] },
  { version: '1.8.0', titre: 'Volley-ball : un atelier pour toute la classe', discipline: 'eps', points: [
    '🎯 Dans Ateliers, choisis <b>Un seul atelier</b> : l’appli relève le point le plus fragile du groupe et prépare la séance (jeu, situation en 3 versions par groupes, retour au jeu).',
    '📚 La banque passe à <b>36 situations</b>, dont des idées reprises et adaptées de documents académiques. Bouton 🔄 Autre situation.',
  ] },
  { version: '1.7.0', titre: 'Choisir un degré d’un seul geste', points: [
    '👆 Dans les tableaux, <b>reste appuyé</b> sur une case de degré : les 4 degrés s’affichent. <b>Glisse</b> vers celui que tu veux et relâche.',
    'Relâche sans bouger : les degrés restent affichés, touche le bon. Relâche à côté : rien ne change. Le toucher court et les touches 1 à 4 marchent comme avant.',
  ] },
  { version: '1.6.1', titre: 'Volley-ball plus lisible', discipline: 'eps', points: [
    '🧩 Dans l’outil Volley-ball, <b>Match, Ateliers et Fiche élève</b> sont maintenant trois grands boutons, tout en haut.',
  ] },
  { version: '1.6.0', titre: 'Volley-ball : situations proposées', discipline: 'eps', points: [
    '🧩 D’après les résultats, l’outil Volley-ball <b>forme des ateliers</b> : les élèves qui ont le même geste à travailler sont réunis, avec une fiche et son schéma. Tu peux tout changer et projeter la fiche.',
    '🎯 La <b>fiche élève</b> donne le geste à travailler et son défi. Les 12 fiches sont modifiables (✎).',
  ] },
  { version: '1.5.0', titre: 'Outil Volley-ball', discipline: 'eps', points: [
    '🏐 Dans Outils › APSA : touche un joueur, puis le geste réussi ✓ ou raté ✗. Service, réception, passe et attaque ont <b>chacun leur couleur</b>.',
    '📊 Le tableau donne le <b>% de réussite par joueur et par geste</b>, le geste le plus fragile de l’équipe et la progression séance par séance.',
  ] },
  { version: '1.4.5', titre: 'Événements de l’agenda', points: [
    '📅 Après l’ajout d’un événement, le calendrier <b>va directement à sa date</b> (semaine et mois).',
    '🗓 La vue Semaine montre aussi le <b>samedi et le dimanche</b> quand il s’y passe quelque chose, et les événements même sans emploi du temps.',
  ] },
  { version: '1.4.4', titre: 'Modèle de séance à la carte', points: [
    '➕ Dans la fiche d’une séance, « + Depuis le modèle » <b>n’efface plus tes données</b> : tu coches ce que tu ajoutes, dont les <b>AFC / AFL</b> du champ de l’activité (une colonne de degrés 1 à 4 chacune).',
    '↔ Dans les Notes, le tableau reste où il est quand tu touches un degré (plus de retour aux premières colonnes).',
  ] },
  { version: '1.4.2', titre: 'Apparence et personnalisation', points: [
    '🎨 Dans ⚙ Réglages du carnet, la rubrique <b>Apparence et personnalisation</b> réunit tout le look de l’appli. Ambiances toutes prêtes : contraste fort pour le gymnase, papier, ardoise.',
    '▢ Coins carrés ou très arrondis, police plus lisible, boutons plus grands sur la tablette.',
    '🗂 Les <b>onglets</b> se rangent dans l’ordre que tu veux (▲ ▼), et se masquent ou se renomment au même endroit. En bas : « ↺ Remettre l’apparence d’origine ».',
  ] },
  { version: '1.3.1', titre: 'Appréciations et lecture des PDF', points: [
    '✍ <b>Appréciations</b> : moins de mots répétés (« résultats… résultats », « très… très »), surtout en ton exigeant ; quelques formulations nouvelles.',
    '📄 <b>PDF</b> : les tableaux faits avec Word (ex. programmes officiels) sont lus en entier, sans fins de ligne perdues — utile pour importer un barème.',
  ] },
  { version: '1.3.0', discipline: 'pc', titre: 'Outils de labo de physique-chimie', points: [
    '🔬 <b>ECE</b> de physique-chimie : grille du sujet (3 compétences, coefficients de total 6), interventions comptées à chaque appel, niveaux A à D proposés, note indicative de 5 à 20, vers les notes.',
    '📊 <b>Mise en commun</b> : incertitude-type de la moyenne, écart normalisé à une valeur de référence, droite de modélisation (linéaire ou affine).',
    '🧪 <b>Gestes techniques</b> et ⚠️ <b>sécurité</b> : listes propres à la physique-chimie (verrerie jaugée, burette, multimètre, laser, hotte…).',
  ] },
  { version: '1.2.1', discipline: 'pc', titre: 'Classes exemples de physique-chimie', points: [
    '🎓 Deux <b>classes exemples</b> inventées (2nde et 4e) pour découvrir le carnet : séances de TP, évaluations par compétences, socle, appréciations, espace Prof principal. '
      + 'Supprimables d’un clic, recréées depuis « + Nouvelle classe ».',
  ] },
  { version: '1.2.0', titre: 'Nouvelle discipline : physique-chimie', points: [
    '⚗️ Un carnet peut maintenant être un <b>carnet de physique-chimie</b> (⚙ Réglages › Discipline) : compétences officielles du collège (cycle 4) '
      + 'et du lycée (S’approprier, Analyser / Raisonner, Réaliser, Valider, Communiquer), séances, appréciations, barèmes et outils de labo adaptés.',
  ] },
  { version: '1.1.3', discipline: 'eps', titre: 'Combiné : essais séparés', points: [
    '🏅 <b>Combiné athlétique</b> : en plus de « meilleur retenu » et « additionnés », les essais peuvent être <b>séparés</b> : '
      + 'chaque essai (ex. « Tir — Score 1 », « Tir — Score 2 ») compte comme une épreuve à part dans le classement et l’envoi vers une leçon.',
  ] },
  { version: '1.1.2', discipline: 'eps', titre: 'Combiné et temps des barèmes', points: [
    '🏅 <b>Combiné athlétique</b> : une épreuve peut <b>additionner</b> ses essais au lieu de garder le meilleur, et les essais peuvent '
      + 's’appeler autrement (« 2 scores », « 2 tirs », « 2 manches »…). Réglage dans ⚙ Épreuves et calcul.',
    '⏱ Barème importé : temps en minutes et secondes (« moins de 2\'50 » → 2:49 ; dernier niveau → 59:59). Dans les notes, '
      + '« 3,09 » se lit 3 min 09 s et « 3:09:05 » 3 min 09 s 05 quand le barème est en minutes. La colonne filles ou garçons suit l’élève.',
  ] },
  { version: '1.1.1', discipline: 'eps', titre: 'Importer un barème : l’appli apprend', points: [
    '✍️ <b>Remplir manuellement</b> : un barème mal reconnu ? Montre une fois à l’appli le rôle des lignes et des colonnes ; '
      + 'elle s’entraîne et reconnaîtra seule tes prochains barèmes de la même forme.',
    '📄 <b>Barème vierge</b> (Excel) à télécharger dans « 📥 Importer un barème » : reconnu à coup sûr, à remplir toi-même '
      + 'ou par une IA (consigne fournie). Accepte aussi le CSV.',
    '🎨 <b>Champ d’apprentissage</b> au choix (à côté de l’APSA et du niveau) en créant, en important ou en modifiant un barème : plus de carte grise.',
    '📑 Mieux lus : les PDF « imprimés » depuis Chrome, et les grilles dont chaque case commence par ses points (« 2,5 pts … »).',
  ] },
  { version: '1.0.0', titre: 'Version 1.0', points: [
    '🧭 <b>Visite guidée</b> : touche le <b>?</b> en bas à droite, puis « Visite guidée de l’appli ».',
    '🛟 <b>Copie de secours automatique</b> sur cet appareil avant chaque mise à jour de l’appli. En cas de souci : '
      + 'Aide et dépannage › Plus d’options › « Revenir à avant la mise à jour ».',
    '⚠ <b>Filet de sécurité</b> : si un problème survient, un bandeau te propose d’enregistrer ton carnet tout de suite.',
    '🔒 Un carnet enregistré par une version <b>plus récente</b> de l’appli n’est plus ouvert par une ancienne : '
      + 'l’appli te demande de la mettre à jour (rien n’est perdu).',
  ] },
];
const CLE_VERSION_VUE = 'carnet-eps-version-vue'; // dernière version de l'appli lancée sur cet appareil
const versionVue = () => { try { return localStorage.getItem(CLE_VERSION_VUE); } catch { return null; } };
const retenirVersionVue = () => { try { localStorage.setItem(CLE_VERSION_VUE, VERSION_APP); } catch { /* sans importance */ } };
const nomVersion = v => (/^\d/.test(v) ? `v${v}` : 'version d’avant la 1.0'); // (« ancienne » : rien n'était retenu)

async function afficherNouveautes(depuis) {
  // (Nouveauté propre à une discipline, « discipline: 'eps' » ou « discipline: ['svt', 'pc'] » : montrée seulement dans un carnet de ces disciplines.)
  const liste = NOUVEAUTES.filter(n => (!n.discipline || [].concat(n.discipline).includes(disciplineActive())) && n.sauf !== disciplineActive() && (!/^\d/.test(depuis) || Cle.compareVersions(n.version, depuis) > 0)
    && Cle.compareVersions(n.version, VERSION_APP) <= 0);
  if (!liste.length) return;
  const { resultat } = ouvrirModale(`${avecEcole() ? '' : '🎉 '}Quoi de neuf ? (v${VERSION_APP})`,
    liste.map(n => `<h3>${esc(n.titre)}</h3><ul class="nouveautes">${n.points.map(p => `<li>${p}</li>`).join('')}</ul>`).join(''),
    '<span class="espace"></span><button value="ok" class="primaire">Super !</button>');
  await resultat;
}

// Premier lancement sur cet appareil : proposer la visite guidée de Hugo (aide.js).
async function proposerVisite() {
  ui.visiteProposee = true;
  memoriserUi();
  if (typeof visiteGuidee !== 'function') return;
  const { resultat } = ouvrirModale('🧭 Petite visite ?',
    `<p>Une minute pour repérer l’essentiel : tu touches chaque onglet, Hugo t’explique.</p>
     <p class="aide">Tu pourras la refaire quand tu veux : <b>?</b> en bas à droite › « Visite guidée de l’appli ».</p>`,
    '<span class="espace"></span><button type="button" data-fermer>Plus tard</button><button value="ok" class="primaire">▶ Faire la visite</button>');
  if ((await resultat).action === 'ok') visiteGuidee();
}

/* ---------- Filet de sécurité : une erreur inattendue (retenue par compat.js) → bandeau, sans rien bloquer ---------- */

function filetErreur() {
  if (filetErreur.pause || $('#filet-erreur')) return; // un seul bandeau à la fois
  const eleve = typeof enModeEleve === 'function' && enModeEleve();
  const b = document.createElement('div');
  b.id = 'filet-erreur';
  b.className = 'filet-erreur';
  b.setAttribute('role', 'alert');
  b.innerHTML = `<p><b>⚠ Un petit problème est survenu dans l’appli.</b> ${eleve ? 'Recharge la page.'
    : 'Ton carnet n’est pas perdu : enregistre-le maintenant, puis recharge la page si quelque chose ne marche plus.'}</p>
    <div class="filet-boutons">${eleve ? '' : '<button type="button" class="primaire" data-filet="enregistrer">💾 Enregistrer maintenant</button>'}
      <button type="button" data-filet="recharger">↻ Recharger</button>
      <button type="button" data-filet="fermer" aria-label="Fermer">✕</button></div>`;
  ($('dialog[open]') || document.body).append(b); // (dans la fenêtre ouverte : sinon on ne pourrait pas le toucher)
}

document.addEventListener('click', e => {
  const t = e.target.closest?.('[data-filet]');
  if (!t) return;
  $('#filet-erreur')?.remove();
  filetErreur.pause = true; // (pas de nouveau bandeau pendant 30 s)
  setTimeout(() => { filetErreur.pause = false; }, 30000);
  if (t.dataset.filet === 'enregistrer') lancer(() => actionCle(sauvegarder));
  else if (t.dataset.filet === 'recharger') location.reload();
});

function surveillerMisesAJour() {
  // Message de confirmation après une mise à jour automatique
  const depuis = session.lire('maj-depuis');
  if (depuis && depuis !== VERSION_APP) toast(`Appli mise à jour : v${depuis} → v${VERSION_APP}`, 'ok');
  session.effacer('maj-depuis');
  afficherVersion();
  verifierMiseAJour();
  setInterval(verifierMiseAJour, 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verifierMiseAJour(); });
  window.addEventListener('focus', verifierMiseAJour);
}

// Dernier recours : on oublie la copie en cache de l'appli et on recharge la dernière version.
// Les données (carnet, réglages) ne sont pas touchées : elles sont stockées ailleurs.
async function forcerMiseAJour() {
  toast('Mise à jour de l’appli…');
  await new Promise(r => setTimeout(r, 400)); // laisse finir un enregistrement en cours
  try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch { /* rien à faire */ }
  try { for (const k of await caches.keys()) if (k.startsWith('carnet-eps-')) await caches.delete(k); } catch { /* rien à faire */ }
  location.reload();
}

/* ---------- Évènements ---------- */

function basculerMenu(ouvrir) {
  const ouvert = ouvrir ?? !$('#classes').classList.contains('ouvert');
  $('#classes').classList.toggle('ouvert', ouvert);
  $('#voile').hidden = !ouvert;
}

/* ---------- 🔍 Recherche d'un élève dans toutes les classes ----------
   Champ en haut de la liste des classes (raccourci : « / » ou Ctrl+K). Un choix ouvre sa classe, dans l'onglet en cours
   (Élèves, Notes ou Leçons ; sinon Élèves), fait défiler jusqu'à l'élève et le met en surbrillance quelques secondes. */

function trouverEleves(texte) {
  const mots = sansAccent(texte).split(/\s+/).filter(Boolean);
  if (!mots.length) return [];
  const classes = new Map(Donnees.liste('classes').map(c => [c.id, c]));
  return Donnees.liste('eleves', el => classes.has(el.classeId))
    .filter(el => { const n = sansAccent(`${el.nom} ${el.prenom}`); return mots.every(m => n.includes(m)); })
    .map(el => ({ el, c: classes.get(el.classeId) }))
    .sort((a, b) => collator.compare(a.el.nom, b.el.nom) || collator.compare(a.el.prenom, b.el.prenom) || collator.compare(a.c.nom, b.c.nom))
    .slice(0, 15);
}

let choixRecherche = 0;
function majRecherche() {
  const champ = $('#recherche-eleve'), liste = $('#resultats-recherche');
  const trouves = trouverEleves(champ.value);
  choixRecherche = Math.min(choixRecherche, Math.max(0, trouves.length - 1));
  liste.hidden = !champ.value.trim();
  liste.innerHTML = trouves.length ? trouves.map(({ el, c }, k) => `<li><button type="button" class="resultat-recherche${k === choixRecherche ? ' choisi' : ''}"
      data-trouver-eleve="${el.id}" role="option" aria-selected="${k === choixRecherche}">${Trombi.mini(el)}<b>${esc(el.nom)}</b> ${esc(el.prenom)}<span class="classe-recherche">${esc(c.nom)}</span></button></li>`).join('')
    : '<li class="aide aucun-resultat">Aucun élève trouvé.</li>';
}

function allerAEleve(id) {
  const el = Donnees.get('eleves', id);
  if (!el) return;
  ui.classeId = el.classeId;
  if (!['eleves', 'notes', 'entrainement'].includes(ui.vue)) ui.vue = 'eleves';
  memoriserUi();
  $('#recherche-eleve').value = '';
  $('#resultats-recherche').hidden = true;
  basculerMenu(false);
  rendre();
  // Ligne de l'élève : tableau des élèves, ou grille des notes / leçons.
  const ligne = $(`#vue tr[data-eleve="${CSS.escape(id)}"]`) || $(`#vue [data-nom-eleve="${CSS.escape(id)}"]`)?.closest('tr');
  if (!ligne) return toast(`${el.prenom} ${el.nom} — ${Donnees.get('classes', el.classeId)?.nom || ''}`);
  ligne.scrollIntoView({ block: 'center', behavior: 'smooth' });
  ligne.classList.remove('surbrillance');
  void ligne.offsetWidth; // (relance l'animation si on recherche deux fois le même élève)
  ligne.classList.add('surbrillance');
  setTimeout(() => ligne.classList.remove('surbrillance'), 4000);
}

/* ---------- 🔍 Recherche d'un élève dans la grille (Notes, Leçons) ----------
   Petit champ sous « Élève » dans l'en-tête : ne laisse que les élèves de la classe affichée dont le nom ou le prénom
   contient le texte tapé (sans accents ni majuscules ; plusieurs mots = tous présents) ; Échap = effacer.
   Jamais de nouveau dessin pendant la frappe. */
const rechGrille = { texte: '', classeId: null };

function champRechercheGrille() {
  if (rechGrille.classeId !== (classeActive()?.id || null)) rechGrille.texte = '';
  return `<div class="cherche-grille"><input type="search" data-cherche-grille placeholder="Chercher…" aria-label="Chercher un élève de la classe" autocomplete="off" spellcheck="false" value="${esc(rechGrille.texte)}"><span class="cherche-grille-info" aria-live="polite"></span></div>`;
}

function appliquerRechGrille(defiler) {
  const champ = $('#vue [data-cherche-grille]');
  if (!champ) return;
  rechGrille.classeId = classeActive()?.id || null;
  const mots = sansAccent(rechGrille.texte).split(/\s+/).filter(Boolean);
  let nb = 0;
  document.querySelectorAll('#vue .grille tbody [data-nom-eleve]').forEach(th => {
    const n = sansAccent(th.querySelector('.nom-eleve')?.textContent || '');
    const ok = !mots.length || mots.every(m => n.includes(m));
    th.closest('tr').classList.toggle('cache-recherche', !ok); // les autres élèves disparaissent le temps de la recherche
    if (ok) nb++;
  });
  // Lignes de groupe (Leçons rangées par groupe) : cachées pendant une recherche.
  document.querySelectorAll('#vue .grille tbody .ligne-groupe').forEach(tr => tr.classList.toggle('cache-recherche', mots.length > 0));
  const info = champ.parentElement.querySelector('.cherche-grille-info');
  champ.classList.toggle('sans-resultat', mots.length > 0 && !nb);
  info.textContent = !mots.length ? '' : !nb ? 'Aucun élève' : nb === 1 ? '1 élève' : `${nb} élèves`;
  if (defiler) champ.closest('.grille-scroll')?.scrollTo({ top: 0 }); // (les élèves trouvés en haut de la grille)
}

document.addEventListener('input', e => {
  if (!e.target.matches?.('[data-cherche-grille]')) return;
  rechGrille.texte = e.target.value;
  appliquerRechGrille(true);
});
document.addEventListener('keydown', e => {
  if (!e.target.matches?.('[data-cherche-grille]')) return;
  if (e.key === 'Enter') e.preventDefault();
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.value = ''; rechGrille.texte = ''; appliquerRechGrille(false); e.target.blur(); }
});

$('#recherche-eleve').addEventListener('input', () => { choixRecherche = 0; majRecherche(); });
$('#recherche-eleve').addEventListener('keydown', e => {
  const n = $('#resultats-recherche').querySelectorAll('[data-trouver-eleve]').length;
  if (e.key === 'ArrowDown' && n) { e.preventDefault(); choixRecherche = (choixRecherche + 1) % n; majRecherche(); }
  else if (e.key === 'ArrowUp' && n) { e.preventDefault(); choixRecherche = (choixRecherche - 1 + n) % n; majRecherche(); }
  else if (e.key === 'Enter') { e.preventDefault(); const b = $('#resultats-recherche .choisi'); if (b) allerAEleve(b.dataset.trouverEleve); }
  else if (e.key === 'Escape') { e.target.value = ''; majRecherche(); e.target.blur(); }
});
$('#resultats-recherche').addEventListener('click', e => {
  const b = e.target.closest('[data-trouver-eleve]');
  if (b) allerAEleve(b.dataset.trouverEleve);
});
// Clic ailleurs : la liste se referme (le texte reste).
document.addEventListener('pointerdown', e => {
  if (!e.target.closest?.('.recherche-eleve')) $('#resultats-recherche').hidden = true;
});
$('#recherche-eleve').addEventListener('focus', () => { if ($('#recherche-eleve').value.trim()) majRecherche(); });
// Raccourcis : « / » ou Ctrl+K (hors d'un champ de saisie).
document.addEventListener('keydown', e => {
  const dansChamp = e.target.matches?.('input, textarea, select, [contenteditable]');
  if ((e.key === '/' && !dansChamp) || ((e.key || '').toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
    if (document.querySelector('dialog[open]') || document.body.classList.contains('mode-eleve')) return;
    e.preventDefault();
    if (matchMedia('(max-width: 860px)').matches) basculerMenu(true);
    $('#recherche-eleve').focus();
    $('#recherche-eleve').select();
  }
});

document.addEventListener('click', e => {
  const t = e.target.closest('[data-action],[data-classe],[data-modif-classe],[data-eval-entete],[data-supprimer-eleve],button[data-vue],[data-editer-dispense],[data-replier-dispense],[data-nouvelle-dispense],[data-editer-adaptation],[data-editer-besoin],[data-voir-besoin],[data-monter],[data-descendre],[data-seance-entete],[data-contacts],[data-carte-eleve]');
  if (!t || t.closest('dialog')) return;
  const ds = t.dataset;
  if (ds.carteEleve) return lancer(() => ficheNotes(ds.carteEleve)); // carte de l'onglet Élèves (eleves.js)
  if (ds.contacts) return lancer(() => ListeClasse.voir(ds.contacts));
  if (ds.seanceEntete) return lancer(() => editerSeance(ds.seanceEntete));
  if (ds.monter) return deplacerEleve(ds.monter, -1);
  if (ds.descendre) return deplacerEleve(ds.descendre, 1);
  if (ds.editerBesoin) return lancer(() => editerBesoin(ds.id, ds.editerBesoin));
  if (ds.voirBesoin) return lancer(() => voirBesoin(ds.id, ds.voirBesoin));
  if (ds.editerAdaptation) return lancer(() => editerAdaptation(ds.editerAdaptation));
  if (ds.replierDispense) { conclureDatesDispense(ds.replierDispense); dispensesEnEdition.delete(ds.replierDispense); return rendreVue(); }
  if (ds.nouvelleDispense) {
    // L'ancienne dispense (terminée) va dans l'historique ; la nouvelle commence aujourd'hui, dates à corriger si besoin.
    const el = Donnees.get('eleves', ds.nouvelleDispense);
    Donnees.ecrire('eleves', { ...el, dispensesPassees: dispensesAvecActuelle(el), dispDebut: aujourdhui(), dispFin: '', dispJustif: '' });
    if (el.dispJustif) supprimerDocumentsInutilises([el.dispJustif]); // (gardé s'il a suivi l'ancienne dispense)
    absencesDispenseAvecMessage(el.id);
    rendreClasses();
    rendreVue();
    return $(`tr[data-eleve="${el.id}"] [data-champ="dispDebut"]`)?.focus();
  }
  if (ds.editerDispense) {
    dispensesEnEdition.add(ds.editerDispense);
    rendreVue();
    return $(`tr[data-eleve="${ds.editerDispense}"] [data-champ="dispFin"]`)?.focus();
  }
  if (ds.vue) { ui.vue = ds.vue; memoriserUi(); return rendre(); }
  if (ds.classe) { ui.classeId = ds.classe; memoriserUi(); basculerMenu(false); return rendre(); }
  if (ds.modifClasse) return lancer(() => editerClasse(ds.modifClasse));
  if (ds.evalEntete) return lancer(() => editerEval(ds.evalEntete));
  if (ds.supprimerEleve) return lancer(() => supprimerEleve(ds.supprimerEleve));
  switch (ds.action) {
    case 'menu': return basculerMenu();
    case 'cle': return ouvrirMenuCle();
    case 'guide': return lancer(afficherGuide);
    case 'sauvegarder': return lancer(sauvegarder);
    case 'maj-appli': return lancer(boutonVersion);
    case 'annuler': return retourArriere();
    case 'refaire': return retourAvant();
    case 'ajout-classe': basculerMenu(false); return lancer(() => editerClasse());
    case 'exemple': ui.classeId = creerClasseExemple().id; memoriserUi(); return rendre();
    case 'suppr-exemple': return lancer(async () => {
      const id = ds.arg || ID_CLASSE_EXEMPLE; // (une autre classe exemple : la 4e de SVT)
      if (!Donnees.get('classes', id)?.exemple || !(await confirmer('Supprimer la classe exemple (élèves et résultats inventés) ? Tu pourras la recréer depuis « + Nouvelle classe ».', 'Supprimer'))) return;
      supprimerClasse(id);
      rendre();
    });
    case 'ajout-eval': return lancer(() => editerEval());
    case 'periodes': return lancer(editerPeriodes);
    case 'reglages': basculerMenu(false); return lancer(() => ouvrirReglages());
    case 'ajout-seance': return lancer(() => editerSeance());
    case 'excel-ent': return lancer(echangeExcel);
    case 'excel-notes': return lancer(echangeExcelNotes);
    case 'vers-ecole-directe': return lancer(versEcoleDirecte);
    case 'echanges-notes': return lancer(echangesNotes);
    case 'statistiques': return lancer(ouvrirStatistiques);
    case 'appreciations': return lancer(() => ouvrirAppreciations());
    case 'bilan-pp': return lancer(ouvrirBilanPP);
    case 'ajout-eleve': return lancer(ajouterEleve);
    case 'coller-liste': return lancer(collerListe);
    case 'import-ed': return ListeClasse.choisirFichier(classeActive());
    case 'trombi': return lancer(() => Trombi.voir(classeActive()));
    case 'vue-eleves': ui.vue = 'eleves'; memoriserUi(); return rendre();  }
});

// Modification d'une note ou d'une fiche élève
document.addEventListener('change', e => {
  const t = e.target;
  if (t.classList.contains('cellule')) return valider(t);
  if (t.dataset.filtreExercice) {
    ui.exercices = { ...ui.exercices, [t.dataset.filtreExercice]: t.value };
    memoriserUi();
    return rendreVue();
  }
  if (t.dataset.triClasse) return changerTri(t.dataset.triClasse, t.value);
  if (t.matches('[data-periode]')) { ui.periode = t.value; memoriserUi(); return rendreVue(); }
  const ligne = t.closest('tr[data-eleve]');
  if (ligne && t.dataset.champ) {
    const el = Donnees.get('eleves', ligne.dataset.eleve);
    const champ = t.dataset.champ;
    if (champ === 'amenagement') {
      // Dispensé et Adapté s'excluent : on choisit l'un, l'autre, ou rien.
      const modif = { ...el, dispense: t.value === 'dispense', adapte: t.value === 'adapte' };
      if (el.dispense && !modif.dispense) {
        // Dispense levée : elle rejoint l'historique ; la prochaine repartira de dates vides.
        modif.dispensesPassees = dispensesAvecActuelle(el);
        modif.dispDebut = modif.dispFin = modif.dispJustif = '';
      }
      if (modif.dispense && !modif.dispDebut) modif.dispDebut = aujourdhui();
      Donnees.ecrire('eleves', modif);
      if (el.dispJustif && !modif.dispJustif) supprimerDocumentsInutilises([el.dispJustif]); // (gardé s'il a suivi l'ancienne dispense)
      absencesDispenseAvecMessage(el.id);
      rendreClasses();
      rendreVue();
      if (modif.adapte && !el.adaptation) lancer(() => editerAdaptation(el.id)); // on saisit tout de suite les particularités
      return;
    }
    if (champ === 'dispDebut' || champ === 'dispFin') {
      // Dates de dispense : le navigateur signale un changement à chaque chiffre tapé (« 0002 », « 0020 »… pour l'année).
      // On enregistre sans redessiner (le champ garderait sinon la frappe perdue) ; tout est conclu en quittant les dates.
      if (t.value && +t.value.slice(0, 4) < 2000) return;
      if (!datesDispenseAvant.has(el.id)) datesDispenseAvant.set(el.id, { debut: el.dispDebut || '', fin: el.dispFin || '' });
      Donnees.ecrire('eleves', { ...el, [champ]: t.value });
      return;
    }
    const modif = { ...el, [champ]: t.type === 'checkbox' ? t.checked : champ === 'nom' ? majuscules(t.value) : t.value.trim() };
    if (champ === 'dispense' && t.checked && !el.dispDebut) modif.dispDebut = aujourdhui();
    Donnees.ecrire('eleves', modif);
    // Sexe corrigé : les points des barèmes filles / garçons sont recalculés.
    if (champ === 'sexe') for (const ev of evalsDe(el.classeId).filter(x => x.bareme)) recalculerBareme(ev, el.id);
    rendreClasses();
    if (champ === 'dispense') rendreVue(); // met à jour le statut affiché
  }
});

// Dates de dispense conclues quand on quitte les deux champs (ou « OK ») : nouvelle dispense si le début passe après
// l'ancienne fin (l'ancienne est gardée), absences de la période justifiées, liste redessinée.
const datesDispenseAvant = new Map(); // élève → dates avant la saisie
function conclureDatesDispense(id) {
  const avant = datesDispenseAvant.get(id);
  if (!avant) return false;
  datesDispenseAvant.delete(id);
  const el = Donnees.get('eleves', id);
  if (!el) return false;
  const modif = { ...el };
  if (el.dispense && dateDispenseValable(avant.debut) && dateDispenseValable(avant.fin) && avant.fin >= avant.debut
    && el.dispDebut && el.dispDebut > avant.fin) {
    // (Le justificatif déjà pris suit l'ancienne dispense.)
    modif.dispensesPassees = [...(el.dispensesPassees || []), { debut: avant.debut, fin: avant.fin, ...(el.dispJustif ? { justif: el.dispJustif } : {}) }];
    modif.dispJustif = '';
    if (el.dispFin === avant.fin) modif.dispFin = '';
  }
  if (modif.dispFin) dispensesEnEdition.delete(id); // date de fin saisie : on replie
  Donnees.ecrire('eleves', modif);
  absencesDispenseAvecMessage(id);
  rendreClasses();
  rendreVue();
  return true;
}
document.addEventListener('focusout', e => {
  const zone = e.target.closest?.('.dates-disp');
  if (!zone || zone.contains(e.relatedTarget)) return;
  const id = zone.closest('tr[data-eleve]')?.dataset.eleve;
  if (id) setTimeout(() => conclureDatesDispense(id)); // (après le clic qui a fait quitter le champ)
});

// Évaluation liée à un barème : degré d'un critère (toucher : vide → 1 → 2 → 3 → 4 → vide), case à cocher, palier.
function saisieBoutonBareme(b, valeur) {
  const ev = Donnees.get('evals', b.dataset.eval), p = partiesEval(ev || {}).find(x => x.id === b.dataset.partie);
  if (!p) return;
  const avant = codeEval(ev, b.dataset.eleve) ? '' : Donnees.note(ev.id, b.dataset.eleve, cleBrut(p));
  if (valeur === undefined) valeur = p.source.type === 'case' ? (avant === '1' ? '' : '1') : avant === '4' ? '' : String(+avant + 1);
  ecrireSaisieBareme(ev, b.dataset.eleve, p, valeur);
  majMoyennes();
  rafraichirNotes(b);
}
document.addEventListener('click', e => {
  const b = e.target.closest('#vue [data-degre-bareme], #vue [data-case-bareme]');
  if (b) lancer(() => saisieBoutonBareme(b));
});
document.addEventListener('change', e => {
  const s = e.target;
  if (!s.matches?.('#vue .cellule-palier')) return;
  const ev = Donnees.get('evals', s.dataset.eval), p = partiesEval(ev || {}).find(x => x.id === s.dataset.partie);
  if (!p) return;
  ecrireSaisieBareme(ev, s.dataset.eleve, p, s.value);
  majMoyennes();
  rafraichirNotes(s);
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (!t.matches?.('#vue [data-degre-bareme], #vue [data-case-bareme], #vue .cellule-palier')) return;
  const fleches = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] };
  if (t.matches('.cellule-palier') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) return; // (choix dans la liste)
  if (t.dataset.degreBareme !== undefined && /^[1-4]$/.test(e.key)) { lancer(() => { saisieBoutonBareme(t, e.key); deplacer(t, 1, 0); }); }
  else if (!t.matches('.cellule-palier') && ['0', 'Delete', 'Backspace'].includes(e.key)) { lancer(() => { saisieBoutonBareme(t, ''); deplacer(t, 1, 0); }); }
  else if (fleches[e.key]) deplacer(t, ...fleches[e.key]);
  else return;
  e.preventDefault();
});

// Degrés de maîtrise : un toucher fait défiler les degrés ; au clavier 1 à 4, 0 ou Suppr pour effacer, flèches pour se déplacer.
document.addEventListener('click', e => {
  const b = e.target.closest('[data-niveau]');
  if (b) return changerNiveau(b);
  // Sur tablette / téléphone il n'y a pas de survol : un toucher affiche l'info (texte de la compétence, remarques…).
  if (e.target.closest('[data-voir-besoin]')) return; // le badge PAI / BEP ouvre sa fiche
  // (Entraînement : toucher le nom ouvre la fiche de l'élève, pas d'infobulle.)
  const info = e.target.closest('.grille .sous-comp, .grille:not(.grille-ent) tbody .col-nom[title], .legende-item, .grille .bilan-comp[title], .grille .bilan-mini[title]');
  if (info?.title) toast(info.title);
});

// Champs « Nom » : passage en majuscules pendant la frappe (le curseur reste à sa place).
document.addEventListener('input', e => {
  const t = e.target;
  if (!t.classList?.contains('majuscules') || e.isComposing) return;
  const haut = t.value.toLocaleUpperCase('fr');
  if (haut === t.value) return;
  const [debut, fin] = [t.selectionStart, t.selectionEnd];
  t.value = haut;
  t.setSelectionRange(debut, fin);
});

// Liste des élèves : Entrée passe au champ suivant (Nom → Prénom → Sexe → … → Remarques → élève suivant).
document.addEventListener('keydown', e => {
  const t = e.target;
  if (e.key !== 'Enter' || e.shiftKey || !t.matches?.('.tableau-eleves [data-champ]') || t.type === 'checkbox') return;
  e.preventDefault();
  const champs = [...document.querySelectorAll('.tableau-eleves [data-champ]')]
    .filter(c => c.type !== 'checkbox' && c.offsetParent !== null);
  const suivant = champs[champs.indexOf(t) + 1];
  if (suivant) { suivant.focus(); suivant.select?.(); } else t.blur();
});

document.addEventListener('keydown', e => {
  const t = e.target;
  if (t.matches?.('[data-niveau]')) {
    const fleches = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] };
    if (/^[1-4]$/.test(e.key)) { changerNiveau(t, e.key); deplacer(t, 1, 0); }
    else if (['0', 'Delete', 'Backspace'].includes(e.key)) { changerNiveau(t, ''); deplacer(t, 1, 0); }
    else if (fleches[e.key]) deplacer(t, ...fleches[e.key]);
    else return;
    e.preventDefault();
    return;
  }
  if (!t.classList?.contains('cellule')) return;
  if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    valider(t);
    deplacer(t, e.key === 'ArrowUp' || (e.key === 'Enter' && e.shiftKey) ? -1 : 1, 0);
  } else if (e.key === 'Escape') {
    if (t.dataset.seance) {
      const statut = statutEnt(t.dataset.seance, t.dataset.eleve);
      const ind = Donnees.get('seances', t.dataset.seance)?.indicateurs.find(x => x.id === t.dataset.indic);
      const v = Donnees.note(t.dataset.seance, t.dataset.eleve, t.dataset.indic), sc = statutCase(v);
      t.value = statut ? STATUTS_ENT[statut] : sc ? STATUTS_ENT[sc] : afficherValeur(ind, v);
    } else if (t.dataset.partie) {
      const ev = Donnees.get('evals', t.dataset.eval), p = partiesEval(ev).find(x => x.id === t.dataset.partie);
      t.value = p ? texteSaisiePartie(ev, t.dataset.eleve, p) : '';
    } else {
      t.value = affichage(Donnees.note(t.dataset.eval, t.dataset.eleve));
    }
    t.blur();
  }
});

document.addEventListener('focusin', e => {
  if (!e.target.classList?.contains('cellule')) return;
  e.target.select();
  $('#saisie').hidden = false;
  placerBarreSaisie();
});

document.addEventListener('focusout', () => {
  setTimeout(() => {
    if (!document.activeElement?.matches?.('.cellule, [data-niveau-ent], .cellule-choix, [data-presence]')) $('#saisie').hidden = true;
  }, 0);
});

// Les boutons de la barre de codes ne doivent pas faire perdre le focus à la cellule.
$('#saisie').addEventListener('pointerdown', e => e.preventDefault());
$('#saisie').addEventListener('click', e => {
  const b = e.target.closest('[data-code]');
  const input = document.activeElement;
  if (!b || !input?.matches?.('.cellule, [data-niveau-ent], .cellule-choix, [data-presence]')) return;
  if (input.dataset.seance) appliquerStatutEnt(input, b.dataset.code); // entraînement : statut de l'élève sur la séance
  else { input.value = b.dataset.code; valider(input); }
  deplacer(input, 1, 0);
});

window.visualViewport?.addEventListener('resize', placerBarreSaisie);
window.visualViewport?.addEventListener('scroll', placerBarreSaisie);

// Même carnet ouvert dans deux onglets : on se resynchronise.
Donnees.surAutreOnglet(() => lancer(async () => { await Donnees.charger(); rendre(); }));

// Fermeture avec des modifications pas encore enregistrées : le navigateur demande confirmation dans sa propre
// fenêtre (il interdit d'en montrer une autre à ce moment-là). Si l'on reste, l'appli affiche au milieu de l'écran
// ce qui n'est pas enregistré, avec un bouton pour le faire tout de suite.
// (Sur ordinateur, un carnet jamais enregistré ne retient la fermeture que s'il a de vraies classes.)
const retenirFermeture = () => aEnregistrer()
  && (!Cle.accesDirect || Donnees.meta().dernierEnvoi || classesTriees().some(c => !c.exemple));
window.addEventListener('beforeunload', e => {
  if (!retenirFermeture()) return;
  e.preventDefault();
  e.returnValue = ''; // (anciens navigateurs)
  setTimeout(alerteFermeture, 300); // ne s'exécute que si l'on est resté dans l'appli
});

function alerteFermeture() {
  if (!retenirFermeture() || $('dialog.alerte-fermeture')) return;
  const m = Donnees.meta(), x = destEnr(), attente = texteChangements(Donnees.enAttente());
  const { resultat } = ouvrirModale('⚠ Carnet pas enregistré',
    `<p class="alerte-fermeture-texte">${m.dernierEnvoi
      ? `Des modifications ne sont pas encore enregistrées ${esc(x.sur)}${attente ? ` : <b>${esc(attente)}</b>` : ''}.`
      : 'Ce carnet n’est encore que dans ce navigateur : il n’a jamais été enregistré.'}</p>
     <p>Enregistre-le avant de quitter l’application, pour ne rien perdre.</p>`,
    '<span class="espace"></span><button type="button" data-fermer>Plus tard</button><button value="ok" class="primaire">Enregistrer maintenant</button>',
    'alerte-fermeture');
  resultat.then(r => { if (r.action === 'ok') lancer(() => actionCle(sauvegarder)); });
}

// Tablette : retour dans l'appli (après être passé à une autre appli) → rappel si besoin.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return rappelerCle();
  planifierSauvegardeAuto({ immediat: true }); // on quitte l'appli : on enregistre tout de suite si c'est possible
});

/* ---------- Démarrage ---------- */

(async () => {
  afficherVersion();
  try {
    await Donnees.charger();
  } catch (e) {
    console.error(e);
    toast('Impossible de lire les données de cet appareil. Récupère ton carnet là où il est enregistré (bouton « Enregistrer »).', 'erreur');
    await Donnees.charger().catch(() => {});
  }
  // Nouvelle version de l'appli sur cet appareil : copie de secours du carnet AVANT ses mises à jour des données
  // (migrerTout). Avant la v1.0.0 rien n'était retenu : un carnet déjà rempli vient donc d'une ancienne version.
  const depuis = versionVue() || (Donnees.liste('classes').length ? 'ancienne' : null);
  if (depuis !== VERSION_APP) {
    if (depuis) await Donnees.copierAvantMaj(depuis).catch(e => console.warn('Copie d’avant la mise à jour impossible :', e));
    retenirVersionVue();
  }
  migrerTout();
  Donnees.surChangement(majPastille);
  Donnees.surChangement(planifierSauvegardeAuto);
  Donnees.surChangement(majBoutonAnnuler);
  const demarrage = reglage('onglets').demarrage; // onglet choisi pour le lancement (⚙ Réglages → Onglets)
  if (demarrage) ui.vue = demarrage;
  rendre();
  window.appliPrete = true; // (onglets.js : écran tourné pendant le chargement → rien à redessiner avant ce premier rendu)
  Donnees.oublierHistorique(); // (mises à jour faites au démarrage : pas à annuler)
  majBoutonAnnuler();
  if (typeof verifierVerrouDemarrage === 'function') verifierVerrouDemarrage(); // 🔒 fermée depuis longtemps : verrouillée
  rappelerCle();
  // Premier lancement sur cet appareil : quelques réglages pour démarrer, puis le principe de l'enregistrement.
  // Ensuite : bandeau « Ouvrir mon carnet » pour aller chercher le carnet là où il est enregistré (enregistrement.js).
  if (!enModeEleve()) {
    lancer(async () => {
      const nouveau = !ui.guideVu; // (premier lancement sur cet appareil)
      await premierLancement();
      Donnees.oublierHistorique(); // (réglages de bienvenue, classe exemple : pas à annuler)
      majBoutonAnnuler();
      if (!ui.guideVu) await afficherGuide();
      if (depuis && depuis !== VERSION_APP && !nouveau) await afficherNouveautes(depuis);
      if (typeof afficherBandeauRecuperer === 'function') await afficherBandeauRecuperer();
      if (nouveau && !ui.visiteProposee) await proposerVisite();
    });
  }
  if (window.erreursAppli?.length) filetErreur(); // (erreur survenue pendant le chargement)
  // (Copie du navigateur rendue durable : enregistrement.js › demanderStockageDurable.)
  enregistrerServiceWorker();
  surveillerMisesAJour();
})();
