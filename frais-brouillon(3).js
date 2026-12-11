// ALSL — Notes de frais : brouillons complétés au fil du mois (11/12/2026)
// Chargé après le script principal de frais.html.
(function () {
  STATUTS_NF.brouillon = ['st-brouillon', 'Non envoyée'];

  const css = document.createElement('style');
  css.textContent = `
    .st-brouillon{background:#fff4d6;color:#8a5a00;}
    .bandeau-brouillon{background:#fff4d6;border:1px solid #e0b84a;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;color:#5a3d00;font-size:14px;}
    .actions-brouillon{display:flex;gap:8px;flex-wrap:wrap;}
    .detail .mini{margin-left:8px;padding:2px 8px;font-size:12px;}
    #btn-brouillon{margin-top:10px;}`;
  document.head.appendChild(css);

  let cible = null; // brouillon auquel on ajoute des dépenses
  const num = n => 'NF' + String(n.numero || 0).padStart(3, '0');
  const $ = id => document.getElementById(id);

  // Explication des deux choix + bouton « Garder sans envoyer »
  const choix = document.createElement('div');
  choix.className = 'bandeau-brouillon';
  choix.id = 'choix-envoi';
  choix.innerHTML = `<strong>Deux possibilités :</strong>
    <div>📤 <strong>Envoyer maintenant</strong> : la note part tout de suite en validation. Vous ne pourrez plus rien y ajouter.</div>
    <div>📝 <strong>Garder sans envoyer</strong> : la note est enregistrée avec vos justificatifs, mais personne ne la voit encore. Vous pourrez y ajouter d'autres dépenses pendant le mois (onglet « Mes notes »), puis l'envoyer quand elle sera complète.</div>`;
  $('btn-envoyer').insertAdjacentElement('beforebegin', choix);
  const svgEnvoi = $('btn-envoyer').querySelector('svg');
  $('btn-envoyer').textContent = ' Envoyer maintenant en validation';
  if (svgEnvoi) $('btn-envoyer').prepend(svgEnvoi);

  const btnB = document.createElement('button');
  btnB.type = 'button';
  btnB.id = 'btn-brouillon';
  btnB.className = 'cta navy';
  $('btn-envoyer').insertAdjacentElement('afterend', btnB);

  // Bandeau « ajout à un brouillon »
  const bandeau = document.createElement('div');
  bandeau.className = 'bandeau-brouillon hidden';
  $('form-note').querySelector('h2').insertAdjacentElement('afterend', bandeau);

  // Objet de la note = mois concerné (11/12/2026)
  const moisLabel = v => {
    const [y, m] = v.split('-').map(Number);
    const s = new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const moisBornes = v => {
    const [y, m] = v.split('-').map(Number);
    return [`${v}-01`, `${v}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`];
  };
  const auj = new Date(), optsMois = [];
  for (let k = 0; k < 12; k++) {
    const d = new Date(auj.getFullYear(), auj.getMonth() - k, 1);
    optsMois.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  const blocMois = document.createElement('label');
  blocMois.className = 'label';
  blocMois.innerHTML = `Mois concerné
    <select class="field select" id="mois-note">${optsMois.map(v => `<option value="${v}">${moisLabel(v)}</option>`).join('')}</select>
    <div id="info-mois"></div>`;
  $('objet').closest('label').insertAdjacentElement('beforebegin', blocMois);
  $('objet').closest('label').style.display = 'none';
  if ($('date_debut').closest('.grid2')) $('date_debut').closest('.grid2').style.display = 'none';

  function remplirEntete() {
    const v = $('mois-note').value;
    const [a, b] = moisBornes(v);
    $('objet').value = moisLabel(v); $('date_debut').value = a; $('date_fin').value = b;
    return v;
  }
  const viderDates = () => { $('date_debut').value = ''; $('date_fin').value = ''; };
  const horsMois = v => lignes.findIndex(l => l.date && l.date.slice(0, 7) !== v);
  // Simple avertissement, jamais bloquant : on peut toujours confirmer
  const okHorsMois = (i, v) => i < 0 || confirm(
    `La dépense ${i + 1} n'est pas datée de ${moisLabel(v).toLowerCase()}.\n\n` +
    `OK : l'enregistrer quand même dans cette note.\nAnnuler : revenir corriger la date ou le mois.`);

  function majInfoMois() {
    const el = $('info-mois');
    if (!el) return;
    const v = $('mois-note').value;
    const b = notes.find(n => n.statut === 'brouillon' && n.objet === moisLabel(v));
    el.innerHTML = b ? `<div class="bandeau-brouillon" style="margin-top:8px;">Vous avez déjà une note non envoyée pour ${moisLabel(v).toLowerCase()} (${num(b)}, ${euro(b.total)}).
      <div><button type="button" class="mini" onclick="ajouterAuBrouillon('${b.id}')">Y ajouter mes dépenses</button></div></div>` : '';
  }
  $('mois-note').addEventListener('change', majInfoMois);

  // Envoi direct : on renseigne titre et période juste avant le traitement d'origine
  document.addEventListener('submit', e => {
    if (e.target.id !== 'form-note') return;
    const v = remplirEntete();
    const i = horsMois(v);
    if (!okHorsMois(i, v)) { e.preventDefault(); e.stopImmediatePropagation(); viderDates(); return; }
    setTimeout(viderDates, 0);
  }, true);

  const blocsEntete = () => [blocMois, $('commentaire').closest('label')].filter(Boolean);

  function majMode() {
    const ajout = !!cible;
    blocsEntete().forEach(el => el.classList.toggle('hidden', ajout));
    $('btn-envoyer').classList.toggle('hidden', ajout);
    choix.classList.toggle('hidden', ajout);
    $('form-note').querySelector('h2').textContent = ajout ? 'Ajouter des dépenses' : 'Nouvelle note';
    bandeau.classList.toggle('hidden', !ajout);
    if (ajout) {
      bandeau.innerHTML = `<div>Vous ajoutez des dépenses à la note non envoyée <strong>${num(cible)} — ${esc(cible.objet)}</strong> (déjà ${euro(cible.total)}).</div>
        <div>Elle restera non envoyée : pensez à cliquer sur « Envoyer en validation » dans « Mes notes » quand elle sera complète.</div>
        <div><button type="button" class="mini" onclick="quitterAjoutBrouillon()">Annuler l'ajout</button></div>`;
    }
    btnB.textContent = ajout ? `📝 Ajouter à la note ${num(cible)} (toujours non envoyée)` : '📝 Garder sans envoyer (je compléterai plus tard)';
  }
  majMode();

  window.quitterAjoutBrouillon = () => { cible = null; lignes = []; ajouterLigne(); majMode(); };

  // Contrôles et envoi des justificatifs (mêmes règles que l'envoi direct)
  async function preparer() {
    const mois = cible ? cible.date_debut.slice(0, 7) : remplirEntete();
    const objet = $('objet').value.trim();
    const d1 = $('date_debut').value;
    const d2 = $('date_fin').value || d1;
    viderDates();
    if ((!cible || cible.objet === moisLabel(mois)) && !okHorsMois(horsMois(mois), mois)) return null;
    for (const [i, l] of lignes.entries()) {
      if (estCA() && INTERDITES_CA.includes(l.categorie)) { toast(`Dépense ${i + 1} : hôtel, restaurant et transport ne sont pas remboursés aux membres du CA.`, 'error'); return null; }
      if (estCA() && l.categorie === 'km' && !String(l.libelle || '').trim()) { toast(`Dépense ${i + 1} : précisez les courses ou le matériel de compétition transportés.`, 'error'); return null; }
      if (l.categorie === 'km' && !vehicules.length) { toast("Enregistrez d'abord votre véhicule et sa carte grise (onglet Véhicules).", 'error'); return null; }
      if (l.categorie === 'km' && (!l.vehicule || !(Number(l.km) > 0))) { toast(`Dépense ${i + 1} : indiquez les kilomètres et le véhicule.`, 'error'); return null; }
      if (l.categorie !== 'km' && !(montantLigne(l) > 0)) { toast(`Dépense ${i + 1} : indiquez le montant.`, 'error'); return null; }
      if (l.categorie !== 'km' && !l.fichiers.length) { toast(`Dépense ${i + 1} : joignez le justificatif.`, 'error'); return null; }
      if (!l.date) { toast(`Dépense ${i + 1} : indiquez la date.`, 'error'); return null; }
    }
    const payload = [];
    for (const l of lignes) {
      const chemins = [];
      for (const f of l.fichiers) chemins.push(await envoyerFichier(f));
      payload.push({ categorie: l.categorie, date: l.date, libelle: l.libelle, km: l.km || null,
        vehicule_id: l.categorie === 'km' ? l.vehicule : null,
        montant: l.categorie === 'km' ? null : montantLigne(l), justificatifs: chemins });
    }
    return { objet, d1, d2, payload };
  }

  btnB.addEventListener('click', async () => {
    btnB.disabled = true;
    try {
      const p = await preparer();
      if (!p) return;
      let r;
      if (cible) {
        r = await sb.rpc('ajouter_depenses_note_frais', { p_id: cible.id, p_lignes: p.payload });
      } else {
        r = await sb.rpc('enregistrer_brouillon_note_frais', {
          p_note: { objet: p.objet, date_debut: p.d1, date_fin: p.d2, commentaire: $('commentaire').value, don_au_club: false },
          p_lignes: p.payload
        });
      }
      if (r.error) throw new Error(r.error.message);
      toast(cible ? 'Dépenses ajoutées. La note n\'est toujours pas envoyée.' : 'Note enregistrée, pas encore envoyée. Complétez-la puis cliquez sur « Envoyer en validation ».');
      $('form-note').reset();
      cible = null; lignes = []; ajouterLigne(); majMode();
      filtre = 'en_cours';
      await charger();
      montrer('notes');
    } catch (err) {
      toast('Enregistrement impossible : ' + err.message, 'error');
    } finally { btnB.disabled = false; }
  });

  // Actions sur un brouillon
  window.ajouterAuBrouillon = id => {
    cible = notes.find(n => n.id === id);
    if (!cible) return;
    lignes = []; ajouterLigne(); majMode();
    montrer('nouvelle');
  };
  window.envoyerBrouillon = async id => {
    if (!confirm('Envoyer cette note en validation ? Vous ne pourrez plus y ajouter de dépenses.')) return;
    const { error } = await sb.rpc('envoyer_note_frais', { p_id: id });
    if (error) return toast('Erreur : ' + error.message, 'error');
    toast('Note envoyée pour validation.');
    charger();
  };
  window.retirerDepense = async ligneId => {
    if (!confirm('Retirer cette dépense du brouillon ?')) return;
    const { error } = await sb.rpc('retirer_depense_note_frais', { p_ligne: ligneId });
    if (error) return toast('Erreur : ' + error.message, 'error');
    toast('Dépense retirée.');
    charger();
  };

  // Liste « Mes notes » avec les brouillons
  const EN_COURS = ['brouillon', 'en_attente', 'validee'];
  rendreNotes = function () {
    majInfoMois();
    const enCours = notes.filter(n => EN_COURS.includes(n.statut)).length;
    const f = [['toutes', `Toutes · ${notes.length}`], ['en_cours', `En cours · ${enCours}`], ['terminees', 'Terminées']];
    $('filtres').innerHTML = f.map(([v, l]) =>
      `<button type="button" class="filter" aria-pressed="${v === filtre}" onclick="filtre='${v}';rendreNotes()">${l}</button>`).join('');
    const liste = notes.filter(n => filtre === 'toutes' || (filtre === 'en_cours') === EN_COURS.includes(n.statut));
    const el = $('mes-notes');
    if (!liste.length) { el.innerHTML = `<div class="empty">${notes.length ? 'Aucune note dans ce filtre.' : 'Aucune note de frais pour l\'instant.'}</div>`; return; }
    el.innerHTML = liste.map(n => {
      const [cls, lib] = STATUTS_NF[n.statut] || ['st-annulee', n.statut];
      const br = n.statut === 'brouillon';
      const lg = (n.notes_frais_lignes || []).sort((a, b) => a.ordre - b.ordre);
      const suivi = br ? `Créée le ${fmtDate(n.created_at.slice(0, 10))}`
        : n.statut === 'remboursee' ? `Remboursée le ${fmtDate(n.rembourse_le.slice(0, 10))}${n.mode_remboursement ? ' par ' + MODES[n.mode_remboursement] : ''}`
        : n.statut === 'validee' ? (n.don_au_club ? 'Validée — don au club' : 'Validée, remboursement à venir') : `Envoyée le ${fmtDate(n.created_at.slice(0, 10))}`;
      return `
      <article class="card${n.statut === 'annulee' ? ' off' : ''}">
        <div class="card-body">
          <div class="card-top"><span class="card-t">${esc(n.objet)}</span><span class="statut ${cls}">${lib}</span></div>
          <span class="card-date">Note ${num(n)}</span>
          <div class="card-top"><span class="card-s">${fmtPeriode(n.date_debut, n.date_fin)}</span><span class="montant">${euro(n.total)}</span></div>
          ${lg.map(l => `<div class="detail"><span>${fmtDate(l.date)} · ${esc(CATEGORIES[l.categorie])}${l.km ? ` · ${Number(l.km).toLocaleString('fr-FR')} km` : ''}${l.libelle ? ' · ' + esc(l.libelle) : ''}${l.justificatifs.length ? ' · justificatif joint' : ''}</span><span>${euro(l.montant)}${br && lg.length > 1 ? ` <button type="button" class="mini danger" onclick="retirerDepense('${l.id}')">Retirer</button>` : ''}</span></div>`).join('')}
          ${n.reponse ? `<span class="card-rep">Réponse : « ${esc(n.reponse)} »</span>` : ''}
          <div class="card-foot"><span class="card-date">${suivi}</span>
            ${n.statut === 'en_attente' ? `<button type="button" class="mini danger" onclick="annuler('${n.id}')">Annuler</button>` : ''}</div>
          ${br ? `<div class="bandeau-brouillon">⚠️ <strong>Cette note n'est pas encore envoyée.</strong> Personne ne la voit et elle ne sera pas remboursée tant que vous n'aurez pas cliqué sur « Envoyer en validation ».</div>
          <div class="actions-brouillon">
            <button type="button" class="mini" onclick="ajouterAuBrouillon('${n.id}')">+ Ajouter une dépense</button>
            <button type="button" class="mini" onclick="envoyerBrouillon('${n.id}')">Envoyer en validation</button>
            <button type="button" class="mini danger" onclick="annuler('${n.id}')">Supprimer le brouillon</button>
          </div>` : ''}
        </div>
      </article>`;
    }).join('');
  };
})();
