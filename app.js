
const MODE = window.MODE || 'etudiant';
const db = supabase.createClient(CONFIG.url, CONFIG.cle);
const $ = i => document.getElementById(i), A = $('app');
// on passe tout ce qui vient de la base par là avant de l'afficher
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// get si pas de valeur, set sinon
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)) } catch (e) { return null } };
let U = null, P = null, MODS = [], M = null, ST = [], EV = null, PF = [], MD = [], AF = [], PL = {}, MAINT = false, COURS = [], HIST = [];
const estAdmin = r => r === 'admin' || r === 'superadmin';

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

const DEF = CONFIG.defauts;
const CH = [['titre', 'Titre du site'], ['tel', 'Téléphone'], ['btn_pv', 'Texte du bouton résultats'], ['btn_ens', "Texte du bouton enseignant (ex. Espace docteur)"],
  ['message', 'Message défilant (bande jaune)'], ['pubs', 'Annonces et affiches : une par ligne, icône ou image (ex. affiches/a1.jpg) | titre | sous-titre', 1],
  ['annee', 'Année académique en cours (ex. 2026-2027)'], ['types', "Types d'évaluation (séparés par des virgules)"], ['sur', 'Note maximale par défaut'], ['icones', 'Icônes des modules : mot=emoji, mot=emoji', 1],
  ['fond', 'Fond animé : thèmes parmi maths, physique, chimie, info, bio (séparés par des virgules ; vide = aucun)'], ['fond_perso', 'Formules ou mots à ajouter au fond animé (un par ligne)', 1], ['partage', 'Message envoyé avec le lien (bouton WhatsApp)', 1]];
// les réglages enregistrés en base écrasent ceux de config.js
const R = Object.assign({}, DEF, LS('R') || {});
const COUL = [['#7c3aed', '#ec4899'], ['#0ea5e9', '#22c55e'], ['#f97316', '#ef4444'], ['#14b8a6', '#6366f1'], ['#eab308', '#f97316'], ['#ec4899', '#8b5cf6']];
let ALLM = [];
const types = () => R.types.split(',').map(t => t.trim()).filter(Boolean);
// premier mot qui colle avec le nom du module
function ic(n) {
  n = n.toLowerCase();
  for (const p of R.icones.split(',')) { const [k, v] = p.split('='); if (k && v && n.includes(k.trim().toLowerCase())) return v.trim() }
  return '📁';
}
function appliquer() { $('ti').textContent = '📚 ' + R.titre; document.title = R.titre + (MODE === 'docteur' ? ' · Docteur' : ''); $('bd').textContent = R.message; fondAnim();
  const av = $('av');
  if (R.photo) { av.style.backgroundImage = 'url("' + R.photo.replace(/"/g, '%22') + '")'; av.textContent = '' }
  else { av.style.backgroundImage = ''; av.textContent = '👤' } }
// base injoignable : on garde la dernière copie locale
async function charger() {
  try { const { data } = await db.from('reglages').select('*'); if (data && data.length) { data.forEach(r => R[r.cle] = r.valeur); LS('R', R) } } catch (e) { }
  appliquer();
}
async function regl() {
  const rows = CH.map(c => ({ cle: c[0], valeur: $('r_' + c[0]).value }));
  const { error } = await db.from('reglages').upsert(rows);
  if (!error) { rows.forEach(r => R[r.cle] = r.valeur); LS('R', R); appliquer() }
  $('mr').textContent = error ? '❌ ' + error.message : '✅ Réglages enregistrés';
}
function pubs() {
  return R.pubs.split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[1]).map((a, i) =>
    `<div class=slide style="${IMG(a[0]) ? `background:linear-gradient(#0005,#0009),url('${E(a[0])}') center/cover` : `background:linear-gradient(135deg,${COUL[i % 6][0]},${COUL[i % 6][1]})`}">${IMG(a[0]) ? '' : `<div class=gros>${E(a[0])}</div>`}<div><h3>${E(a[1])}</h3><p>${E(a[2] || '')}</p><a class=appel href="tel:${E(R.tel.replace(/\s/g, ''))}">📞 ${E(R.tel)}</a></div></div>`).join('');
}
// défilement des annonces
let K = 0;
setInterval(() => {
  const s = document.querySelectorAll('.slide'), p = document.querySelectorAll('.pts i');
  if (!s.length) return;
  K = (K + 1) % s.length; s.forEach((e, i) => { e.classList.toggle('on', i == K); p[i].classList.toggle('on', i == K) });
}, 3500);
async function accueil() {
  try { const { data } = await db.from('modules').select('*').order('nom'); if (data) { ALLM = data; LS('allm', data) } else ALLM = LS('allm') || [] } catch (e) { ALLM = LS('allm') || [] }
  const n = pubs().split('class=slide').length - 1; K = 0;
  A.innerHTML = `<div class=pub>${pubs()}<div class=pts>${'<i></i>'.repeat(n)}</div></div>
<button class=l1 onclick="S?espace():etu()">🎓 Espace étudiant</button><button onclick=pv()>📄 ${E(R.btn_pv)}</button><button id=inst class=l1 style="${STANDALONE ? 'display:none' : ''}" onclick=installer()>📲 Installer l'application</button>
<input id=q placeholder="🔎 Rechercher un cours…" oninput=filtre()>
<div class=grille>${ALLM.map((m, i) => `<div class=dos data-n="${E(m.nom.toLowerCase())}" style="background:linear-gradient(135deg,${COUL[i % 6][0]},${COUL[i % 6][1]})" onclick=modPage(${i})><span class=ic>${ic(m.nom)}</span>${E(m.nom)}</div>`).join('')}</div>${PARTAGE()}`;
  const s0 = document.querySelector('.slide'), p0 = document.querySelector('.pts i');
  if (s0) { s0.classList.add('on'); p0.classList.add('on') }
}
function filtre() { const t = $('q').value.toLowerCase(); document.querySelectorAll('.dos').forEach(e => e.style.display = e.dataset.n.includes(t) ? '' : 'none') }
async function modPage(i) {
  const m = ALLM[i]; let peut = false;
  const { data } = await db.from('cours').select('*').eq('module', m.id).order('id');
  COURS = data || [];
  try {
    const { data: { session } } = await db.auth.getSession();
    if (session) { const r = await db.from('affectations').select('module').eq('prof', session.user.id).eq('module', m.id); peut = !!(r.data && r.data.length) }
  } catch (e) { }
  A.innerHTML = `<button class=g onclick=accueil()>⬅ Retour</button><div class=c><h2>${ic(m.nom)} ${E(m.nom)}</h2>
${(data || []).map(c => `<div class=fic><span>${/youtu|vimeo|\.mp4/i.test(c.url) ? '🎬' : '📕'}</span><b>${E(c.titre)}</b>${/^https?:\/\//.test(c.url) ? (c.lecture_seule ? `<button class=l1 style="padding:7px 12px;margin:0" onclick="lecture(${c.id},${i})">🔒 Lire</button>` : `<a class=lire target=_blank rel=noopener href="${E(c.url)}">Lire</a>`) : ''}${peut ? `<button class=g onclick="dc(${c.id},${i})">🗑</button>` : ''}</div>`).join('') || '<p>Aucun cours pour le moment.</p>'}</div>
${peut ? `<div class=c><h3>➕ Ajouter un cours</h3><input id=ct placeholder="Titre du cours"><small>📁 Fichier du téléphone ou de l'ordinateur (PDF, Word, image, vidéo…), 25 Mo maximum</small><input id=cf type=file><small>… ou un lien (Google Drive, YouTube)</small><input id=cu placeholder="https://..."><small><input type=checkbox id=ls style="width:auto;margin:0 8px 0 0"> 🔒 Lecture seule : les étudiants lisent sans pouvoir télécharger (PDF, vidéo, image, audio, lien YouTube ou Drive)</small><button onclick=ac(${i})>Ajouter</button><p id=mc></p></div>` : ''}`;
}
async function ac(i) {
  const t = $('ct').value.trim(), f = $('cf').files[0]; let u = $('cu').value.trim();
  if (!t || (!f && !/^https?:\/\//.test(u))) { $('mc').textContent = 'Titre + (fichier ou lien https://...) obligatoires.'; return }
  if (f) { $('mc').textContent = '⏳ Envoi du fichier…'; const r = await up(f, 'cours'); if (r.error) { $('mc').textContent = '❌ ' + r.error.message; return } u = r.url }
  const { error } = await db.from('cours').insert({ module: ALLM[i].id, titre: t, url: u, lecture_seule: $('ls').checked });
  error ? $('mc').textContent = '❌ ' + error.message : modPage(i);
}
async function dc(id, i) { await db.from('cours').delete().eq('id', id); modPage(i) }

async function cm(id) {
  if (!ALLM.length) { try { const { data } = await db.from('modules').select('*').order('nom'); if (data) ALLM = data } catch (e) { ALLM = LS('allm') || [] } }
  modPage(ALLM.findIndex(x => x.id == id));
}
// nom aléatoire pour ne jamais écraser un fichier
async function up(f, dir) {
  const nom = dir + '/' + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)) + '-' + f.name.replace(/[^\w.\-]+/g, '_');
  const { error } = await db.storage.from('fichiers').upload(nom, f, { contentType: f.type || undefined });
  return error ? { error } : { url: db.storage.from('fichiers').getPublicUrl(nom).data.publicUrl };
}
let CHT = null, CM = '', INB = [], NOMS = {}, REC = null;
const COMPO = `<div class=cmp><input id=mt placeholder="Écris un message…"><button class=g onclick="$('mf').click()">📎</button><button class=g id=mv onclick=voc()>🎤</button><button onclick=env()>➤</button></div><input id=mf type=file hidden onchange=envf()><small id=ms></small>`;
// un lien n'est affiché que s'il commence par http
function bulles(rows, moi) {
  return rows.map(r => {
    const ok = r.fichier && /^https?:\/\//.test(r.fichier);
    const pj = !ok ? '' : r.type == 'image' ? `<a href="${E(r.fichier)}" target=_blank><img src="${E(r.fichier)}"></a>` : r.type == 'audio' ? `<audio controls src="${E(r.fichier)}"></audio>` : `<a class=lire target=_blank href="${E(r.fichier)}">📎 Ouvrir le fichier</a>`;
    return `<div class="b${r.de == moi ? ' m' : ''}">${r.texte ? E(r.texte) : ''}${pj}<small>${new Date(r.cree).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></div>`;
  }).join('');
}
async function rafr() {
  const x = $('cx'); if (!CHT || !x) return;
  let rows;
  if (CHT == 'e') rows = (await db.rpc('msg_liste', { c: S.code })).data || [];
  else rows = (await db.from('messages').select('*').eq('matricule', CM).order('id')).data || [];
  if (x.dataset.n == rows.length) return;
  x.innerHTML = bulles(rows, CHT == 'e' ? 'etudiant' : 'docteur'); x.dataset.n = rows.length; x.scrollTop = x.scrollHeight;
}
// pas de realtime pour l'instant, on relit toutes les 5 s
// TODO passer au realtime supabase
setInterval(rafr, 5000);
function chatE() {
  if (!S || !S.code) { A.innerHTML = `<button class=g onclick=espace()>⬅ Retour</button><div class=c><p>Pour écrire à l'enseignant, ouvre ton <b>lien personnel</b> (reçu à l'inscription).</p></div>`; return }
  CHT = 'e';
  A.innerHTML = `<button class=g onclick="CHT=null;espace()">⬅ Retour</button><div class=c><h3>💬 Messages avec l'enseignant</h3><div class=chat id=cx></div>${COMPO}</div>`;
  rafr();
}
async function inbox() {
  CHT = null;
  const [a, b] = await Promise.all([db.from('messages').select('*').order('id', { ascending: false }).limit(500), db.from('inscrits').select('matricule,nom,prenom')]);
  NOMS = {}; (b.data || []).forEach(x => NOMS[x.matricule.toLowerCase()] = x.nom + ' ' + x.prenom);
  // un enseignant ne lit pas la table des inscrits, ses noms viennent de la liste de ses modules
  for (const m of MODS) {
    const r = await db.rpc('liste_module', { mid: m.id });
    (r.data || []).forEach(x => { if (!NOMS[x.matricule.toLowerCase()]) NOMS[x.matricule.toLowerCase()] = x.nom });
  }
  const seen = {}; INB = [];
  (a.data || []).forEach(r => { const k = r.matricule.toLowerCase(); if (!seen[k]) { seen[k] = 1; INB.push(r) } });
  A.innerHTML = `<button class=g onclick=ens()>⬅ Retour</button><div class=c><h3>💬 Messages des étudiants</h3>${INB.map((r, i) => `<div class=l onclick="conv(${i})" style="cursor:pointer"><span>${E(NOMS[r.matricule.toLowerCase()] || r.matricule)}<small>${r.de == 'etudiant' ? '' : 'Vous : '}${E(r.texte || (r.type == 'image' ? '📷 Photo' : r.type == 'audio' ? '🎤 Vocal' : '📎 Fichier'))}</small></span></div>`).join('') || '<p>Aucun message pour le moment.</p>'}</div>`;
}
function conv(i) {
  CM = INB[i].matricule; CHT = 'd';
  A.innerHTML = `<button class=g onclick="CHT=null;inbox()">⬅ Retour</button><div class=c><h3>💬 ${E(NOMS[CM.toLowerCase()] || CM)}</h3><div class=chat id=cx></div>${COMPO}</div>`;
  rafr();
}
async function post(t, f, ty) {
  const r = CHT == 'e' ? await db.rpc('msg_envoi', { c: S.code, t: t || '', f: f || '', ty: ty || '' })
    : await db.from('messages').insert({ matricule: CM, de: 'docteur', texte: t || null, fichier: f || null, type: ty || null });
  $('ms').textContent = r.error ? '❌ ' + r.error.message : '';
  const x = $('cx'); if (x) x.dataset.n = ''; rafr();
}
function env() { const t = $('mt').value.trim(); if (!t) return; $('mt').value = ''; post(t) }
async function envf() {
  const f = $('mf').files[0]; if (!f) return;
  $('ms').textContent = '⏳ Envoi…';
  const r = await up(f, 'chat'); $('mf').value = '';
  if (r.error) { $('ms').textContent = '❌ ' + r.error.message; return }
  post('', r.url, f.type.startsWith('image/') ? 'image' : f.type.startsWith('audio/') ? 'audio' : 'file');
}
// webm sur android, mp4 sur iphone : on prend ce que le navigateur sort
async function voc() {
  if (REC) { REC.stop(); return }
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: true }), ch = [];
    REC = new MediaRecorder(st);
    REC.ondataavailable = e => ch.push(e.data);
    REC.onstop = async () => {
      st.getTracks().forEach(t => t.stop()); const mime = REC.mimeType || 'audio/webm'; REC = null;
      const mv = $('mv'); if (mv) mv.textContent = '🎤';
      $('ms').textContent = '⏳ Envoi…';
      const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
      const r = await up(new File([new Blob(ch, { type: mime })], 'vocal.' + ext, { type: mime }), 'chat');
      r.error ? $('ms').textContent = '❌ ' + r.error.message : post('', r.url, 'audio');
    };
    REC.start(); $('mv').textContent = '⏹ Envoyer';
  } catch (e) { $('ms').textContent = 'Micro non autorisé.' }
}

let S = LS('etu'), PB = [];
const IMG = x => /^https?:|\.(jpe?g|png|webp)$/i.test(x);
const opt = l => R[l].split(',').map(x => x.trim()).filter(Boolean).map(x => `<option>${E(x)}</option>`).join('');
const lien = () => location.origin + location.pathname + '#c=' + S.code;
async function etu() {
  A.innerHTML = `<button class=g onclick=accueil()>⬅ Accueil</button>
<div class=c><h2>🎓 Connexion étudiant</h2><input id=lm placeholder="Numéro de matricule"><button onclick=entre()>Entrer</button><p id=lmsg></p></div>
<div class=c><h3>🆕 Première visite ? Inscris-toi</h3><input id=im1 placeholder="Numéro de matricule"><input id=in1 placeholder="Nom"><input id=ip1 placeholder="Prénom"><input id=it1 type=tel placeholder="Numéro de téléphone"><small>Filière</small><select id=if1>${opt('filieres')}</select><small>Département</small><select id=id1>${opt('departements')}</select><button onclick=inscr()>S'inscrire</button><p id=imsg></p></div>`;
}
async function entre() {
  const { data } = await db.rpc('moi', { m: $('lm').value.trim(), c: '' });
  if (!data || !data.length) { $('lmsg').textContent = 'Matricule non trouvé. Inscris-toi ci-dessous.'; return }
  S = data[0]; LS('etu', S); espace();
}
// le code perso renvoyé par la base sert de lien de connexion
async function inscr() {
  const g = i => $(i).value.trim(), m = g('im1'), n = g('in1'), p = g('ip1'), t = g('it1');
  if (!m || !n || !p || !t) { $('imsg').textContent = 'Remplis tous les champs.'; return }
  const { data, error } = await db.rpc('inscrire', { m, n, p, t, f: g('if1'), d: g('id1') });
  if (error) { $('imsg').textContent = /deja/.test(error.message) ? 'Ce matricule est déjà inscrit : utilise « Connexion ».' : '❌ ' + error.message; return }
  S = { matricule: m, nom: n, prenom: p, filiere: g('if1'), departement: g('id1'), code: data }; LS('etu', S); espace();
}
async function espace() {
  if (!ALLM.length) { try { const { data } = await db.from('modules').select('*').order('nom'); if (data) ALLM = data } catch (e) { ALLM = LS('allm') || [] } }
  A.innerHTML = `<button class=g onclick=accueil()>⬅ Accueil</button>
<div class=c><h2>👋 ${E(S.prenom)} ${E(S.nom)}</h2><small>${E(S.matricule)} • ${E(S.filiere)} • ${E(S.departement)}</small>
${S.code ? `<small>🔗 Ton lien personnel (garde-le pour te connecter directement) :</small><input readonly value="${E(lien())}" onclick="this.select()">` : ''}
<button onclick=chatE()>💬 Écrire à l'enseignant</button><button class=g onclick=quitter()>Se déconnecter</button></div>
<div class=c><h3>📚 Mes cours</h3><div class=grille>${ALLM.map((m, i) => (!m.filiere || m.filiere == S.filiere) ? `<div class=dos style="background:linear-gradient(135deg,${COUL[i % 6][0]},${COUL[i % 6][1]})" onclick=modPage(${i})><span class=ic>${ic(m.nom)}</span>${E(m.nom)}</div>` : '').join('')}</div></div>
<div class=c><h3>📄 Mes résultats</h3><div id=rp>⏳</div></div>${PARTAGE()}`;
  voir(S.matricule, 'rp');
}
function quitter() { S = null; try { localStorage.removeItem('etu') } catch (e) { } accueil() }
// le super admin passe même quand le site est fermé
async function maintenance() {
  try { const { data } = await db.from('plateforme').select('*'); (data || []).forEach(r => PL[r.cle] = r.valeur) } catch (e) { return false }
  if (PL.maintenance !== '1') return false;
  const { data: { session } } = await db.auth.getSession();
  if (session) {
    const r = await db.from('profils').select('role').eq('id', session.user.id).maybeSingle();
    if (r.data && r.data.role === 'superadmin') return false;
  }
  return true;
}
function ecranMaintenance() {
  MAINT = true;
  A.innerHTML = `<div class=c style="text-align:center"><h2>🛠 Maintenance en cours</h2><p>${E(PL.maintenance_msg || 'Le site revient très bientôt.')}</p><button class=g onclick="$('tech').style.display=''">Accès technique</button><div id=tech style="display:none"><input id=ta type=email placeholder="E-mail"><input id=tp type=password placeholder="Mot de passe"><button onclick=techLogin()>Entrer</button><p id=tm></p></div></div>`;
}
async function techLogin() {
  const { error } = await db.auth.signInWithPassword({ email: $('ta').value.trim(), password: $('tp').value });
  if (error) { $('tm').textContent = '❌ ' + error.message; return }
  if (await maintenance()) { await db.auth.signOut(); $('tm').textContent = "Ce compte n'a pas accès pendant la maintenance."; return }
  location.reload();
}
async function maint(on) {
  const msg = $('mm').value.trim();
  const { error } = await db.from('plateforme').upsert([{ cle: 'maintenance', valeur: on ? '1' : '0' }, { cle: 'maintenance_msg', valeur: msg }]);
  if (error) { alert('❌ ' + error.message); return }
  PL.maintenance = on ? '1' : '0'; PL.maintenance_msg = msg;
  admin();
}
async function demarrer() {
  if (await maintenance()) return ecranMaintenance();
  const h = location.hash.match(/^#c=([0-9a-f]{32})$/);
  if (h) {
    try {
      const { data } = await db.rpc('moi', { m: '', c: h[1] });
      if (data && data.length) { S = Object.assign({}, data[0], { code: h[1] }); LS('etu', S); history.replaceState(null, '', location.pathname); return espace() }
    } catch (e) { }
  }
  accueil();
  if (navigator.onLine) sync();
}

function pv() {
  A.innerHTML = `<button class=g onclick=accueil()>⬅ Accueil</button><div class=c><h2>📄 ${E(R.btn_pv)}</h2><input id=mat placeholder="Numéro de matricule"><button onclick=voir()>Voir mes notes</button><div id=m></div></div>`;
}
async function voir(mm, id) {
  const T = $(id || 'm');
  const { data, error } = await db.rpc('pv', { m: mm || $('mat').value.trim() });
  if (error || !data || !data.length) { T.innerHTML = '<p>Aucun résultat publié pour le moment.</p>'; return }
  const o = {};
  data.forEach(r => (o[r.module] = o[r.module] || []).push(r));
  T.innerHTML = `<h3>🎓 ${E(data[0].nom)}</h3>` + Object.entries(o).map(([m, l]) =>
    `<h3>📘 ${E(m)}</h3>` + l.map(r => `<div class=l><span>${E(r.eval)}</span><b>${r.note}/${r.sur}</b></div>`).join('')).join('');
}

async function ens() {
  const { data: { session } } = await db.auth.getSession();
  U = session ? session.user : null;
  if (!U) {
    A.innerHTML = `<button class=g onclick=accueil()>⬅ Accueil</button><div class=c><h2>👨‍🏫 ${E(R.btn_ens)}</h2><input id=em type=email placeholder="E-mail"><input id=pw type=password placeholder="Mot de passe (8 caractères min.)"><input id=nm placeholder="Ton nom (pour créer un compte)"><button onclick=entrer()>Se connecter</button><button class=g onclick=inscrire()>Créer mon compte</button><p id=m></p></div>`;
    return;
  }
  let perr = '';
  try {
    const { data, error } = await db.from('profils').select('*').eq('id', U.id).maybeSingle();
    if (data) { P = data; LS('p', P) }
    else { perr = error ? error.message : 'Aucun profil trouvé pour ce compte'; const c = LS('p'); P = !navigator.onLine && c && c.id == U.id ? c : null }
  } catch (e) { const c = LS('p'); P = c && c.id == U.id ? c : null; perr = 'Connexion impossible' }
  if (!P || P.role === 'attente') {
    A.innerHTML = `<div class=c><h2>⏳ Compte en attente</h2><p>L'administrateur doit valider ton compte et t'attribuer tes modules.</p><small>Compte connecté : ${E(U.email)}</small><small>Rôle trouvé : ${E(P ? P.role : 'introuvable')}</small>${perr ? `<small style="color:#fca5a5">Détail : ${E(perr)}</small>` : ''}<button class=g onclick=sortir()>Se déconnecter</button></div>`;
    return;
  }
  try {
    const { data } = await db.from('affectations').select('module,modules(nom)').eq('prof', U.id);
    if (data) { MODS = data.map(a => ({ id: a.module, nom: a.modules.nom })); LS('mods', MODS) } else MODS = LS('mods') || [];
  } catch (e) { MODS = LS('mods') || [] }
  A.innerHTML = `<button class=g onclick=accueil()>⬅ Accueil</button><div class=c><h2>👋 ${E(P.nom || U.email)}</h2><button class=g onclick=sortir()>Se déconnecter</button></div>
<div class=c><h3>📂 Mes modules</h3>${MODS.map((m, i) => `<button onclick=saisie(${i})>${E(m.nom)}</button><button class=l1 onclick=cm(${m.id})>📤 Ajouter un cours</button>`).join('') || '<p>Aucun module attribué.</p>'}</div>
<div class=c>${estAdmin(P.role) ? '<button onclick=admin()>⚙️ Administration</button>' : ''}<button onclick=inbox()>💬 Messages</button></div>
${estAdmin(P.role) ? PARTAGE() : ''}<div class=c><p id=sy></p><button onclick=sync()>☁️ Envoyer au serveur</button><button id=inst class=l1 style="${STANDALONE ? 'display:none' : ''}" onclick=installer()>📲 Installer l'application</button></div>`;
  upd();
}
async function entrer() {
  const { error } = await db.auth.signInWithPassword({ email: $('em').value.trim(), password: $('pw').value });
  error ? $('m').textContent = '❌ ' + error.message : ens();
}
async function inscrire() {
  const { error } = await db.auth.signUp({ email: $('em').value.trim(), password: $('pw').value, options: { data: { nom: $('nm').value.trim() } } });
  $('m').textContent = error ? '❌ ' + error.message : "✅ Compte créé. Connecte-toi, puis attends la validation de l'administrateur.";
}
async function sortir() { await db.auth.signOut(); P = null; ens() }

async function saisie(i) {
  M = MODS[i];
  try {
    const { data } = await db.rpc('liste_module', { mid: M.id });
    if (data) LS('e:' + M.id, data);
  } catch (e) { }
  ST = LS('e:' + M.id) || [];
  EV = LS('n:' + M.id) || { cur: '', ev: {} };
  PB = [];
  try { const { data } = await db.from('publications').select('eval').eq('module', M.id); if (data) PB = data.map(x => x.eval) } catch (e) { }
  draw();
}
const sv = () => LS('n:' + M.id, EV);
function pend() {
  let n = 0;
  for (const k of Object.keys(localStorage)) if (k.startsWith('n:')) { const d = LS(k); if (d) for (const x in d.ev) if (!d.ev[x].s) n++ }
  return n;
}
function upd(t) {
  const s = $('sy');
  if (s) s.textContent = t || (pend() ? '💾 ' + pend() + ' évaluation(s) enregistrée(s) sur ce téléphone, à envoyer' : '✅ Tout est envoyé au serveur');
}
function draw() {
  const ks = Object.keys(EV.ev), e = EV.ev[EV.cur];
  A.innerHTML = `<button class=g onclick=ens()>⬅ Retour</button>
<div class=c><h2>📂 ${E(M.nom)}</h2><small>👥 ${ST.length} étudiant(s)${e ? ' • ' + Object.keys(e.n).length + ' note(s) saisie(s)' : ''}</small>${e && Object.keys(e.n).length ? `<small>${stats(e)}</small>` : ''}
<select onchange="EV.cur=this.value;sv();draw()">${ks.map(k => `<option${k == EV.cur ? ' selected' : ''}>${E(k)}</option>`).join('')}</select>
${e ? `<button class=g onclick=pubTog()>${PB.includes(EV.cur) ? '🔒 Retirer la publication du PV' : '📢 Publier le PV aux étudiants'}</button>` : ''}<small>➕ Nouvelle évaluation</small>
<div class=r><select id=ty>${types().map(t => `<option>${t}</option>`).join('')}</select><input id=lb placeholder="N° (ex. 1)"><input id=sr type=number value=${E(R.sur)}></div>
<button onclick=cree()>Créer</button></div>
<div class=c>${e ? (ST.map((s, j) => `<div class=l><span>${E(s.nom || s.matricule)}<small>${E(s.matricule)}</small></span><input inputmode=decimal value="${E(s.matricule in e.n ? e.n[s.matricule] : '')}" oninput="nt(${j},this)"></div>`).join('') || "<p>Aucune liste d'étudiants pour ce module.</p>") : '<p>👆 Crée une évaluation (type + numéro) pour saisir les notes.</p>' + (ST.map(s => `<div class=l><span>${E(s.nom || s.matricule)}<small>${E(s.matricule)}</small></span></div>`).join('') || "<p>Aucune liste d'étudiants pour ce module. Va dans Administration > Importer une liste d'étudiants.</p>")}</div>
<div class=c><h3>🗂 PV pour l'administration</h3><small>Évaluations publiées : ${PB.length ? E(PB.join(', ')) : 'aucune'}</small><button class=l1 onclick=pvExcel()>📊 Excel</button><button class=l1 onclick=pvPdf()>📄 PDF</button></div>
<div class=c><button onclick=evol()>📈 Évolution et historique</button><div id=evo></div></div>
<div class=c><p id=sy></p><button onclick=sync()>☁️ Envoyer au serveur</button></div>`;
  upd();
}
async function pubTog() {
  const k = EV.cur, e = EV.ev[k];
  if (!e || !e.s) { upd("Envoie d'abord les notes au serveur."); return }
  const r = PB.includes(k) ? await db.from('publications').delete().eq('module', M.id).eq('eval', k) : await db.from('publications').insert({ module: M.id, eval: k });
  if (r.error) { upd('❌ ' + r.error.message); return }
  PB = PB.includes(k) ? PB.filter(x => x != k) : PB.concat(k); draw();
}
// admis = au moins la moitié du barème
function stats(e) {
  const v = Object.keys(e.n).map(k => Number(e.n[k])), n = v.length;
  const ok = v.filter(x => x >= e.sur / 2).length, moy = v.reduce((a, b) => a + b, 0) / n;
  return `✅ Admis : ${ok}/${n} (${Math.round(100 * ok / n)} %) • Moyenne : ${moy.toFixed(2)}/${e.sur}`;
}
function cree() {
  const k = ($('ty').value + ' ' + $('lb').value.replace(/[;"]/g, ' ').trim()).trim().slice(0, 40);
  if (!EV.ev[k]) EV.ev[k] = { sur: parseFloat($('sr').value) || +R.sur || 20, n: {}, s: 0 };
  EV.cur = k; sv(); draw();
}
// note hors barème : champ en rouge, on ne la garde pas
function nt(j, i) {
  const e = EV.ev[EV.cur], v = i.value.replace(',', '.').trim(), m = ST[j].matricule;
  if (v === '') { delete e.n[m]; i.classList.remove('x') }
  else {
    const x = parseFloat(v);
    if (isNaN(x) || x < 0 || x > e.sur) { i.classList.add('x'); return }
    i.classList.remove('x'); e.n[m] = x;
  }
  e.s = 0; sv(); upd();
}
// on supprime l'évaluation puis on la réinsère, plus simple que de comparer ligne par ligne
async function sync() {
  if (MAINT) return;
  const { data: { session } } = await db.auth.getSession();
  if (!session) { upd('Connecte-toi pour envoyer.'); return }
  upd('⏳ Envoi…');
  let err = '';
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith('n:')) continue;
    const mid = +key.slice(2), d = LS(key);
    if (!d) continue;
    for (const k in d.ev) {
      const e = d.ev[k];
      if (e.s) continue;
      const rows = Object.entries(e.n).map(([m, x]) => ({ module: mid, matricule: m, eval: k, sur: e.sur, note: x }));
      let r = await db.from('notes').delete().eq('module', mid).eq('eval', k);
      if (!r.error && rows.length) r = await db.from('notes').insert(rows);
      if (r.error) { err = r.error.message; continue }
      const f = LS(key);
      // si le prof a retouché une note pendant l'envoi, l'évaluation reste en attente
      if (f.ev[k] && JSON.stringify(f.ev[k].n) == JSON.stringify(e.n)) { f.ev[k].s = 1; LS(key, f); if (M && M.id == mid) EV = f }
    }
  }
  upd(err ? '❌ ' + err + ' (tes notes restent sur ce téléphone)' : '');
}
window.addEventListener('online', sync);

async function admin() {
  try { const r = await db.from('plateforme').select('*'); (r.data || []).forEach(x => PL[x.cle] = x.valeur) } catch (e) { }
  const [a, b, c, d] = await Promise.all([
    db.from('profils').select('*').order('email'), db.from('modules').select('*').order('nom'), db.from('affectations').select('prof,module'), db.from('inscrits').select('*').order('nom').limit(300)]);
  const INS = d.data || [];
  PF = a.data || []; MD = b.data || []; AF = c.data || [];
  const nm = id => (MD.find(m => m.id == id) || {}).nom, opts = MD.map(m => `<option value=${m.id}>${E(m.nom)}</option>`).join('');
  A.innerHTML = `<button class=g onclick=ens()>⬅ Retour</button>
<div class=c><h3>📂 Modules</h3><div class=r><input id=nmod placeholder="Nom de la matière (libre)"></div><input id=nfil list=dlf placeholder="Filière (vide = toutes les filières)"><datalist id=dlf>${liste('filieres').map(x => `<option value="${E(x)}">`).join('')}</datalist><button onclick=nmod()>➕ Ajouter la matière</button><div>${MD.map(m => `<span class=tg>${E(m.nom)}${m.filiere ? ' • ' + E(m.filiere) : ''} <a onclick="mmod(${m.id})">✏️</a> <a onclick="mdel(${m.id})">✕</a></span>`).join('')}</div></div>
<div class=c><h3>👥 Importer une liste d'étudiants</h3><select id=im>${opts}</select><textarea id=li rows=6 placeholder="matricule;nom   (une ligne par étudiant)"></textarea><button onclick=imp()>Importer</button><p id=mi></p></div>
<div class=c><h3>👨‍🏫 Enseignants</h3>${PF.map(p => `<div class=ens><b>${E(p.nom || p.email)}</b><small>${E(p.email)} • ${p.role}</small>
${AF.filter(x => x.prof == p.id).map(x => `<span class=tg>${E(nm(x.module))} <a onclick="rm('${p.id}',${x.module})">✕</a></span>`).join('')}
${estAdmin(p.role) ? '' : `<div class=r><select id="s${p.id}">${opts}</select><button onclick="ad('${p.id}')">➕ Attribuer</button></div><button onclick="rl('${p.id}','${p.role == 'attente' ? 'enseignant' : 'attente'}')">${p.role == 'attente' ? '✅ Valider' : '⏸ Suspendre'}</button>`}</div>`).join('')}</div>
${[['filieres', '🏫 Filières'], ['departements', '🏢 Départements']].map(([k, t]) => `<div class=c><h3>${t}</h3>${liste(k).map((x, i) => `<span class=tg>${E(x)} <a onclick="lren('${k}',${i})">✏️</a> <a onclick="ldel('${k}',${i})">✕</a></span>`).join('')}<div class=r><input id=n_${k} placeholder="Ajouter…"><button onclick="ladd('${k}')">➕ Ajouter</button></div></div>`).join('')}
<div class=c><h3>🎓 Étudiants inscrits (${INS.length})</h3>${INS.map(x => `<div class=l><span>${E(x.nom)} ${E(x.prenom)}<small>${E(x.matricule)} • ${E(x.filiere)} • ${E(x.departement)} • ${E(x.tel)}</small></span></div>`).join('') || '<p>Aucun étudiant inscrit pour le moment.</p>'}</div>
<div class=c><h3>🎨 Réglages du site</h3>${CH.map(c => `<small>${E(c[1])}</small>${c[2] ? `<textarea id=r_${c[0]} rows=5>${E(R[c[0]])}</textarea>` : `<input id=r_${c[0]} value="${E(R[c[0]])}">`}`).join('')}<small>📷 Photo du docteur (facultative)</small><input id=phf type=file accept="image/*"><button class=g onclick=photo()>Envoyer la photo</button><button class=g onclick=photo(1)>Retirer la photo</button><button onclick=regl()>Enregistrer les réglages</button><p id=mr></p></div>
${P.role === 'superadmin' ? `<div class=c style="border:2px solid #ef4444"><h3>🛠 Maintenance</h3><small>${PL.maintenance === '1' ? 'ACTIVE : le site est fermé pour tout le monde sauf toi' : 'Désactivée : le site fonctionne normalement'}</small><textarea id=mm rows=3 placeholder="Message affiché pendant la maintenance">${E(PL.maintenance_msg || '')}</textarea><button class=${PL.maintenance === '1' ? 'l1' : 'rouge'} onclick=maint(${PL.maintenance === '1' ? 0 : 1})>${PL.maintenance === '1' ? '✅ Rouvrir le site' : '⛔ Mettre le site en maintenance'}</button></div>` : ''}
<div class=c><h3>🗓 Clôturer l'année</h3><small>Archive toutes les notes et les PV en cours, puis repart à zéro pour la nouvelle année.</small><input id=an value="${E(R.annee)}" placeholder="Année à archiver (ex. 2025-2026)"><button class=rouge onclick=cloture()>Archiver et remettre à zéro</button><p id=ma></p></div>
<div class=c><button onclick=expo()>💾 Télécharger la sauvegarde</button></div>`;
}
async function rl(id, r) { await db.from('profils').update({ role: r }).eq('id', id); admin() }
async function ad(id) { const v = +$('s' + id).value; if (v) await db.from('affectations').upsert({ prof: id, module: v }); admin() }
async function rm(id, m) { await db.from('affectations').delete().eq('prof', id).eq('module', m); admin() }
const liste = k => (R[k] || '').split(',').map(x => x.trim()).filter(Boolean);
async function lsave(k, a) {
  R[k] = a.join(', '); LS('R', R);
  const { error } = await db.from('reglages').upsert({ cle: k, valeur: R[k] });
  if (error) alert('❌ ' + error.message);
  admin();
}
function ladd(k) { const v = $('n_' + k).value.replace(/,/g, ' ').trim(); if (v && !liste(k).includes(v)) lsave(k, liste(k).concat(v)) }
function ldel(k, i) { if (confirm('Supprimer cet élément ?')) lsave(k, liste(k).filter((_, j) => j != i)) }
// renommer une filière change aussi les modules et les inscrits
async function lren(k, i) {
  const a = liste(k), o = a[i], n = (prompt('Nouveau nom :', o) || '').replace(/,/g, ' ').trim();
  if (!n || n == o) return;
  a[i] = n;
  if (k == 'filieres') { await db.from('modules').update({ filiere: n }).eq('filiere', o); await db.from('inscrits').update({ filiere: n }).eq('filiere', o) }
  else await db.from('inscrits').update({ departement: n }).eq('departement', o);
  lsave(k, a);
}
async function nmod() {
  const n = $('nmod').value.trim(), f = $('nfil').value.replace(/,/g, ' ').trim();
  if (!n) return;
  if (f && !liste('filieres').includes(f)) { R.filieres = liste('filieres').concat(f).join(', '); LS('R', R); await db.from('reglages').upsert({ cle: 'filieres', valeur: R.filieres }) }
  await db.from('modules').insert({ nom: n, filiere: f || null });
  admin();
}
async function mmod(id) {
  const m = MD.find(x => x.id == id), n = (prompt('Nom de la matière :', m.nom) || '').trim();
  if (!n) return;
  const f = prompt('Filière (vide = toutes). Disponibles : ' + liste('filieres').join(', '), m.filiere || '');
  if (f === null) return;
  await db.from('modules').update({ nom: n, filiere: f.trim() || null }).eq('id', id);
  admin();
}
async function mdel(id) { if (confirm('Supprimer cette matière avec ses cours et ses notes ?')) { await db.from('modules').delete().eq('id', id); admin() } }
async function imp() {
  const m = +$('im').value;
  const rows = $('li').value.split('\n').map(l => l.split(/[;,\t]/).map(x => x.trim())).filter(r => r[0] && r[0].toLowerCase() != 'matricule')
    .map(r => ({ module: m, matricule: r[0], nom: r.slice(1).join(' ') }));
  const uniq = [...new Map(rows.map(r => [r.matricule, r])).values()];
  const { error } = await db.from('etudiants').upsert(uniq);
  $('mi').textContent = error ? '❌ ' + error.message : '✅ ' + uniq.length + ' étudiant(s) enregistré(s)';
}
async function tout(t) {
  let r = [], i = 0, d;
  do { d = (await db.from(t).select('*').range(i, i + 999)).data || []; r = r.concat(d); i += 1000 } while (d.length == 1000);
  return r;
}
async function expo() {
  const o = {};
  for (const t of ['profils', 'modules', 'affectations', 'etudiants', 'notes', 'cours', 'reglages', 'inscrits', 'publications', 'messages']) o[t] = await tout(t);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' }));
  a.download = 'sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
}

async function photo(del, fich) {
  const dit = (t, err) => { const m = $('mr'); if (m) m.textContent = t; else if (err) alert(t) };
  let u = '';
  if (!del) {
    const f = fich || ($('phf') && $('phf').files[0]);
    if (!f) { dit('Choisis une image.', 1); return }
    const r = await up(f, 'cours');
    if (r.error) { dit('❌ ' + (/row-level/.test(r.error.message) ? 'Pas autorisé : connecte-toi avec le compte administrateur.' : r.error.message), 1); return }
    u = r.url;
  }
  const { error } = await db.from('reglages').upsert({ cle: 'photo', valeur: u });
  if (!error) { R.photo = u; LS('R', R); appliquer() }
  dit(error ? '❌ ' + error.message : (del ? '✅ Photo retirée' : '✅ Photo enregistrée'), error);
}
async function avatar() {
  if (MODE !== 'docteur') return;
  const { data: { session } } = await db.auth.getSession();
  if (!session || !P || !estAdmin(P.role)) { alert('Connecte-toi avec le compte administrateur, puis touche le rond pour changer la photo.'); return }
  $('phh').click();
}
async function photoHaut() {
  const f = $('phh').files[0];
  if (f) await photo(0, f);
  $('phh').value = '';
}
// le docteur partage toujours le lien étudiant, jamais le sien
const CHARGES = {};
function charge(src) {
  return CHARGES[src] || (CHARGES[src] = new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => ko(new Error('chargement impossible'));
    document.head.appendChild(s);
  }));
}
// le pdf est dessiné page par page sur des canvas, donc pas de bouton télécharger
async function pdfLire(url, cible) {
  await charge('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument(url).promise;
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p), vp = page.getViewport({ scale: 1.4 });
    const c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height; c.style.cssText = 'width:100%;margin-bottom:8px;border-radius:8px';
    cible.appendChild(c);
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  }
}
async function lecture(id, i) {
  const c = COURS.find(x => x.id == id);
  if (!c) return;
  const u = c.url;
  const yt = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/), dr = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  let h;
  if (yt) h = `<iframe src="https://www.youtube.com/embed/${yt[1]}?rel=0" allowfullscreen style="width:100%;height:56vw;border:0;border-radius:10px"></iframe>`;
  else if (dr) h = `<iframe src="https://drive.google.com/file/d/${dr[1]}/preview" style="width:100%;height:70vh;border:0;border-radius:10px"></iframe>`;
  else if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(u)) h = `<video src="${E(u)}" controls controlsList="nodownload noremoteplayback" disablePictureInPicture playsinline style="width:100%;border-radius:10px"></video>`;
  else if (/\.(mp3|m4a|ogg|wav)(\?|$)/i.test(u)) h = `<audio src="${E(u)}" controls controlsList="nodownload" style="width:100%"></audio>`;
  else if (/\.(jpe?g|png|webp|gif)(\?|$)/i.test(u)) h = `<img src="${E(u)}" style="width:100%;border-radius:10px">`;
  else if (/\.pdf(\?|$)/i.test(u)) h = '<div id=pdfz>⏳ Chargement…</div>';
  else h = "<p>Ce type de fichier ne se lit pas directement. Demande à l'enseignant de le publier en PDF.</p>";
  A.innerHTML = `<button class=g onclick=modPage(${i})>⬅ Retour</button><div class=c><h3>🔒 ${E(c.titre)}</h3><div style="user-select:none;-webkit-user-select:none" oncontextmenu="return false">${h}</div></div>`;
  if ($('pdfz')) {
    try { $('pdfz').textContent = ''; await pdfLire(u, $('pdfz')) } catch (e) { $('pdfz').textContent = '❌ Lecture impossible : ' + e.message }
  }
}

// évolution des notes, historique des années, PV en Excel et en PDF
function agreg(rows, cle) {
  const g = {};
  rows.forEach(r => { (g[r[cle]] = g[r[cle]] || []).push(r) });
  return Object.keys(g).map(k => {
    const v = g[k].map(r => r.note / r.sur * 20);
    return { k, n: v.length, moy: v.reduce((a, b) => a + b, 0) / v.length, adm: Math.round(100 * v.filter(x => x >= 10).length / v.length) };
  });
}
const barres = L => L.map(x => `<div style="margin:8px 0"><small style="display:flex;justify-content:space-between"><span>${E(x.k)}</span><span>${x.moy.toFixed(1)}/20 • ${x.adm} % admis (${x.n})</span></small><div style="background:#334155;border-radius:8px;height:14px"><div style="width:${Math.min(100, x.moy * 5)}%;height:14px;border-radius:8px;background:${x.moy >= 10 ? '#22c55e' : '#f97316'}"></div></div></div>`).join('') || '<p>Pas encore de données.</p>';
async function evol() {
  const z = $('evo');
  z.textContent = '⏳';
  const [a, b] = await Promise.all([
    db.from('notes').select('eval,sur,note').eq('module', M.id),
    db.from('archives').select('*').eq('module_nom', M.nom).order('annee')]);
  HIST = b.data || [];
  z.innerHTML = `<h3>📈 Cette année (${E(R.annee)})</h3>${barres(agreg(a.data || [], 'eval'))}<h3>📅 Moyenne par année</h3>${barres(agreg(HIST, 'annee'))}<h3>🔎 Historique d'un étudiant</h3><input id=hq placeholder="Matricule ou nom"><button onclick=hist()>Chercher</button><div id=hr></div>`;
}
function hist() {
  const q = $('hq').value.trim().toLowerCase();
  if (!q) return;
  const L = HIST.filter(r => r.matricule.toLowerCase().includes(q) || (r.nom || '').toLowerCase().includes(q));
  $('hr').innerHTML = L.map(r => `<div class=l><span>${E(r.annee)} • ${E(r.eval)}<small>${E(r.nom || r.matricule)}</small></span><b>${r.note}/${r.sur}</b></div>`).join('') || '<p>Aucun résultat.</p>';
}
const nomf = s => s.replace(/[^\w\-]+/g, '_');
async function pvDonnees() {
  if (!PB.length) return null;
  const { data } = await db.from('notes').select('matricule,eval,sur,note').eq('module', M.id).in('eval', PB);
  const par = {};
  (data || []).forEach(r => {
    const k = r.matricule.toLowerCase();
    if (!par[k]) par[k] = {};
    par[k][r.eval] = r;
  });
  const ent = ['Matricule', 'Nom'].concat(PB, ['Moyenne /20', 'Décision']);
  const lignes = ST.map(s => {
    const mine = par[s.matricule.toLowerCase()] || {}, v = PB.map(k => mine[k]);
    const val = v.filter(Boolean).map(r => r.note / r.sur * 20);
    const moy = val.length ? val.reduce((a, b) => a + b, 0) / val.length : null;
    return [s.matricule, s.nom || ''].concat(v.map(r => r ? r.note + '/' + r.sur : ''), [moy === null ? '' : +moy.toFixed(2), moy === null ? '' : (moy >= 10 ? 'Admis' : 'Ajourné')]);
  });
  return { ent, lignes };
}
async function pvExcel() {
  const d = await pvDonnees();
  if (!d) { upd("Publie d'abord au moins une évaluation."); return }
  await charge('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
  const ws = XLSX.utils.aoa_to_sheet([[R.titre + ' • ' + M.nom + ' • ' + R.annee], [], d.ent].concat(d.lignes));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'PV');
  XLSX.writeFile(wb, 'PV-' + nomf(M.nom) + '-' + R.annee + '.xlsx');
}
async function pvPdf() {
  const d = await pvDonnees();
  if (!d) { upd("Publie d'abord au moins une évaluation."); return }
  await charge('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
  await charge('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js');
  const doc = new window.jspdf.jsPDF({ orientation: d.ent.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(14); doc.text('Procès-verbal : ' + M.nom, 14, 16);
  doc.setFontSize(10); doc.text(R.titre + ' - Année ' + R.annee, 14, 23);
  doc.autoTable({ head: [d.ent], body: d.lignes, startY: 28, styles: { fontSize: 8 } });
  doc.save('PV-' + nomf(M.nom) + '-' + R.annee + '.pdf');
}
async function cloture() {
  const a = $('an').value.trim();
  if (!a || !confirm('Archiver les notes de ' + a + ' et vider les notes en cours ?')) return;
  const { data, error } = await db.rpc('cloturer', { a });
  $('ma').textContent = error ? '❌ ' + error.message : '✅ ' + data + " note(s) archivée(s). Pense à changer l'année dans les réglages.";
}

const lienEtu = () => new URL('etudiant.html', location.href).href;
function partager() { window.open('https://wa.me/?text=' + encodeURIComponent((R.partage || DEF.partage) + ' ' + lienEtu()), '_blank') }
const PARTAGE = () => `<div class=c style="display:flex;align-items:center;gap:10px"><div style="flex:1"><b>Partage l'application</b><small>Envoie ce lien à tes camarades : ils pourront l'installer.</small></div><button class=wa onclick=partager()><svg viewBox="0 0 24 24" width="22" height="22" fill="#fff"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg> WhatsApp</button></div>`;

const THEMES = {
  maths: ['∫ x² dx', 'π', '√x', 'Σ', '∞', 'sin θ', 'x² + y² = r²', 'lim', 'Δ = b² − 4ac', 'a² + b² = c²', 'f′(x)', 'e^(iπ) + 1 = 0'],
  physique: ['E = mc²', 'F = ma', 'λ', 'ΔE', 'v = d/t', 'Ω', 'ħ', 'U = RI', 'g = 9,8 m/s²', 'P = F/S', 'Q = mcΔT'],
  chimie: ['H₂O', 'NaCl', 'CO₂', 'pH', 'C₆H₁₂O₆', 'Fe²⁺', 'O₂', 'H₂SO₄', '2H₂ + O₂ → 2H₂O'],
  info: ['</>', '{ }', '0110101', 'if (x) {…}', 'print()', 'for i in range', '#include', 'SELECT *', 'while True:', 'int main()'],
  bio: ['ADN', 'ATP', 'CO₂ + H₂O', 'cellule', 'ARN', 'chlorophylle']
};
// formules qui montent en fond, juste de la déco
function fondAnim() {
  const f = $('fond'); if (!f) return;
  f.innerHTML = '';
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const mots = (R.fond || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean)
    .reduce((acc, k) => acc.concat(THEMES[Object.keys(THEMES).find(t => t.startsWith(k.slice(0, 3)))] || []), [])
    .concat((R.fond_perso || '').split('\n').map(x => x.trim()).filter(Boolean));
  if (!mots.length) return;
  for (let i = 0; i < 18; i++) {
    const e = document.createElement('span');
    e.textContent = mots[Math.floor(Math.random() * mots.length)];
    e.style.cssText = `left:${Math.random() * 90}%;font-size:${14 + Math.random() * 22}px;color:${COUL[i % 6][0]};animation-duration:${14 + Math.random() * 18}s;animation-delay:-${Math.random() * 30}s`;
    f.appendChild(e);
  }
}
let VOIX = LS('voix') !== false, DERN = '';
// la voix ne part qu'après un premier clic, c'est le navigateur qui veut ça
function dire(t) {
  if (t) DERN = t;
  $('vx').textContent = VOIX ? '🔊' : '🔇';
  if (!VOIX || !t || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = .95; speechSynthesis.speak(u);
}
function voixTog() { VOIX = !VOIX; LS('voix', VOIX); if (VOIX) dire(DERN); else { if ('speechSynthesis' in window) speechSynthesis.cancel(); $('vx').textContent = '🔇' } }
function repeter() { const v = VOIX; VOIX = true; dire(DERN); VOIX = v; $('vx').textContent = VOIX ? '🔊' : '🔇' }
// retour du téléphone : on garde la pile des écrans visités
const PILE = [];
let SANS = false;
const cle = (n, a) => n + JSON.stringify(a);
const GUIDE = {
  accueil: () => `Bienvenue. ${R.titre}. Touchez Espace étudiant pour vous inscrire ou vous connecter, Résultats pour voir vos notes, ou choisissez une matière pour lire ses cours.`,
  etu: () => S ? GUIDE.espace() : "Espace étudiant. Si vous êtes déjà inscrit, écrivez votre numéro de matricule, puis touchez Entrer. Sinon, remplissez tous les champs du formulaire d'inscription : matricule, nom, prénom, téléphone, filière et département, puis touchez S'inscrire.",
  espace: () => "Voici votre espace. Choisissez une matière pour lire ses cours. Vos résultats publiés sont plus bas. Touchez Écrire à l'enseignant pour envoyer un message, un vocal, une photo ou un fichier.",
  pv: () => "Écrivez votre numéro de matricule, puis touchez Voir mes notes. Seuls les résultats publiés par le docteur s'affichent.",
  modPage: () => "Voici les cours de cette matière. Touchez Lire pour ouvrir un cours." + (MODE === 'docteur' ? " Vous pouvez ajouter un cours, avec un fichier ou un lien." : ""),
  ens: () => !U ? "Espace docteur. Écrivez votre e-mail et votre mot de passe, puis touchez Se connecter, ou touchez Créer mon compte." : (!P || P.role === 'attente') ? "Votre compte attend la validation de l'administrateur." : "Choisissez un module pour saisir les notes. L'administrateur peut ouvrir l'administration ou les messages.",
  saisie: () => "Choisissez ou créez une évaluation, saisissez les notes, puis touchez Envoyer au serveur. Sans connexion, les notes sont gardées sur le téléphone et envoyées plus tard. Touchez Publier pour que les étudiants voient leurs notes.",
  admin: () => "Administration. Ajoutez des matières, gérez les filières, les départements et les enseignants, importez les listes d'étudiants, ou changez les réglages du site.",
  chatE: () => "Messagerie. Écrivez votre message puis touchez la flèche. Touchez le trombone pour joindre une photo ou un fichier, ou le micro pour un message vocal.",
  inbox: () => "Voici les conversations des étudiants. Touchez-en une pour répondre.",
  lecture: () => "Lecture du cours. Faites défiler pour lire. Ce cours est en lecture seule.",
  conv: () => "Écrivez votre réponse, ou envoyez un vocal, une photo ou un fichier."
};
if (MODE === 'docteur') { window.accueil = window.ens; GUIDE.accueil = () => GUIDE.ens() }
else { window.ens = window.admin = window.inbox = () => accueil() }
Object.keys(GUIDE).filter(n => typeof window[n] === 'function').forEach(n => {
  const f = window[n];
  const kn = (MODE === 'docteur' && n === 'accueil') ? 'ens' : n;
  window[n] = async function (...a) {
    if (!SANS) {
      const k = cle(kn, a), top = PILE[PILE.length - 1], prev = PILE[PILE.length - 2];
      // un bouton retour de l'écran vaut un vrai retour, sinon l'historique s'empile
      if (prev && prev.k === k && top && top.k !== k) { history.back(); return }
      if (!top) PILE.push({ n: kn, a, k });
      else if (top.k !== k) { PILE.push({ n: kn, a, k }); history.pushState(null, '') }
    }
    const r = await f.apply(this, a);
    dire(GUIDE[n]());
    return r;
  };
});
addEventListener('popstate', async () => {
  PILE.pop();
  const p = PILE[PILE.length - 1];
  if (!p) return;
  SANS = true;
  try { await window[p.n](...p.a) } finally { SANS = false }
});
// déjà installée : on cache le bouton
const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let DIP = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); DIP = e });
addEventListener('appinstalled', () => { const b = $('inst'); if (b) b.style.display = 'none' });
async function installer() {
  if (DIP) { DIP.prompt(); await DIP.userChoice; DIP = null }
  else alert("Pour installer : ouvre ce site dans Google Chrome (Oppo, Samsung, Xiaomi…), touche le menu ⋮ puis « Installer l'application » ou « Ajouter à l'écran d'accueil ». Sur iPhone : Safari, bouton Partager puis « Sur l'écran d'accueil ».");
}

appliquer();
charger().then(demarrer);
