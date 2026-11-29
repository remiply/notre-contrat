/* Notre contrat — client de l'API n8n (partagé par les 3 pages).
   Aucune donnée ici : le jeton vient du lien (#k=…) et tout est lu sur n8n. */
(function () {
  'use strict';
  var C = window.CONTRAT;

  function jeton(cleStockage) {
    var m = /[#&]k=([a-f0-9]{16,64})/i.exec(location.hash);
    if (m) { try { localStorage.setItem(cleStockage, m[1]); } catch (e) { } return m[1]; }
    try { return localStorage.getItem(cleStockage) || ''; } catch (e) { return ''; }
  }

  var K = '';
  function poster(action, p) {
    p = Object.assign({}, p || {}, { k: K });
    var corps = new URLSearchParams({ p: JSON.stringify(p) });
    return fetch(C.api + action, { method: 'POST', body: corps, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }

  /* Les écritures passent l'une après l'autre ; une lecture lancée avant
     une écriture est ignorée pour ne pas faire « revenir en arrière » l'écran. */
  var file = Promise.resolve(), enCours = 0, derniere = 0;
  function envoyer(action, p) {
    enCours++; derniere = Date.now();
    var pr = file.then(function () { return poster(action, p); });
    file = pr.then(function () { }, function () { });
    return pr.then(function (res) { enCours--; derniere = Date.now(); res._frais = enCours === 0; return res; },
      function (err) { enCours--; derniere = Date.now(); throw err; });
  }

  function suivre(onEtat, onReseau) {
    var timer = null;
    function tour() {
      clearTimeout(timer);
      if (document.hidden) { timer = setTimeout(tour, 2000); return; }
      var t0 = Date.now();
      poster('etat', {}).then(function (st) {
        onReseau(true);
        if (enCours === 0 && derniere < t0) onEtat(st);
      }, function () { onReseau(false); }).then(function () { timer = setTimeout(tour, 2000); });
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tour(); });
    tour();
    return tour;
  }

  /* Remplace le contenu d'un bloc sans perdre le champ en cours de saisie. */
  var derniersHtml = new WeakMap();
  function rendre(el, html) {
    if (derniersHtml.get(el) === html) return;
    var a = document.activeElement, id = a && el.contains(a) ? a.id : '', val, s, e;
    if (id) { val = a.value; s = a.selectionStart; e = a.selectionEnd; }
    el.innerHTML = html;
    derniersHtml.set(el, html);
    if (id) {
      var b = document.getElementById(id);
      if (b) { if (val !== undefined && 'value' in b) b.value = val; b.focus(); try { b.setSelectionRange(s, e); } catch (x) { } }
    }
  }

  function esc(s) {
    return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function date(ms, court) {
    if (!ms) return '';
    return new Date(ms).toLocaleDateString('fr-FR', court ? { day: '2-digit', month: '2-digit', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function heure(ms) { return ms ? new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''; }

  var toastT = null;
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.remove('cache');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.add('cache'); }, 3200);
  }
  function bandeauReseau(ok) {
    var b = document.getElementById('reseau');
    if (!b) { b = document.createElement('div'); b.id = 'reseau'; b.className = 'reseau cache'; b.textContent = 'Connexion perdue… on réessaie'; document.body.appendChild(b); }
    b.classList.toggle('cache', ok);
  }

  var ERREURS = {
    jeton: 'Ce lien n’est pas valide.', pas_pret: 'Il faut que les deux aient envoyé leurs idées.',
    revele: 'Les idées de ce thème ont déjà été révélées.', deja_envoye: 'Tes idées sont déjà envoyées.',
    vide: 'Il n’y a rien à envoyer.', introuvable: 'Cette règle n’existe plus.'
  };
  function messageErreur(code) { return ERREURS[code] || 'Oups, ça n’a pas marché (' + code + '). Réessaie.'; }

  window.NC = {
    init: function (cleStockage) { K = jeton(cleStockage); return K; },
    jeton: function () { return K; },
    envoyer: envoyer, suivre: suivre, rendre: rendre, esc: esc, uid: uid, date: date, heure: heure,
    toast: toast, bandeauReseau: bandeauReseau, messageErreur: messageErreur,
    theme: function (id) { for (var i = 0; i < C.themes.length; i++) if (C.themes[i].id === id) return { t: C.themes[i], n: i + 1 }; return null; }
  };
})();
