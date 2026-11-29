/* Notre contrat — moteur commun aux 4 webhooks n8n.
   Ce fichier est collé tel quel dans le nœud Code « Logique » de chaque workflow.
   Aucun secret ici : les jetons sont lus dans la data table (ligne cle = "jetons"). */

function moteur(rows, body, action, now) {
  var T = {};
  (rows || []).forEach(function (r) {
    if (!r || !r.cle || r.data === '' || r.data === null || r.data === undefined) return;
    try { T[r.cle] = JSON.parse(r.data); } catch (e) { /* ligne illisible : ignorée */ }
  });
  var J = T.jetons || {};
  var P = body && body.p !== undefined ? body.p : body;
  if (typeof P === 'string') { try { P = JSON.parse(P); } catch (e) { P = null; } }
  P = P && typeof P === 'object' ? P : {};

  var iso = new Date(now).toISOString();
  var writes = [];
  var PERS = ['remi', 'celia'];
  var NOMS = { remi: 'Rémi', celia: 'Célia' };
  var RE_ID = /^[a-z0-9-]{1,30}$/;

  function put(kind, cle, data) {
    if (data === null) delete T[cle]; else T[cle] = data;
    writes.push({ kind: kind, cle: cle, data: data === null ? '' : JSON.stringify(data), maj: iso });
  }
  function fail(code) { return { response: { ok: false, erreur: code }, writes: writes }; }
  function txt(v, max) { return String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }

  var k = String(P.k || '');
  var role = null;
  if (k.length >= 16) {
    if (k === J.ordi) role = 'ordi';
    else if (k === J.remi) role = 'remi';
    else if (k === J.celia) role = 'celia';
  }
  if (!role) return fail('jeton');

  function session() {
    var s = T.session || {};
    return { theme: s.theme || null, etape: s.etape || 'accueil', revele: s.revele || {} };
  }
  function idees(t, p) { return T['idees:' + t + ':' + p] || null; }
  function statut(t, p) {
    var x = idees(t, p);
    if (!x) return 'vide';
    if (x.envoye) return 'envoye';
    return 'ecrit';
  }
  function regles(t) {
    var pre = 'regle:' + t + ':', out = [];
    Object.keys(T).forEach(function (c) {
      if (c.indexOf(pre) !== 0) return;
      var r = T[c];
      out.push({ id: c.slice(pre.length), texte: r.texte, ok: { remi: !!(r.ok && r.ok.remi), celia: !!(r.ok && r.ok.celia) }, ordre: r.ordre || 0, source: r.source || '' });
    });
    out.sort(function (a, b) { return a.ordre - b.ordre; });
    return out;
  }
  function themesConnus() {
    var s = {};
    Object.keys(T).forEach(function (c) {
      var m = /^(idees|regle):([a-z0-9-]+):/.exec(c);
      if (m) s[m[2]] = true;
    });
    Object.keys(session().revele).forEach(function (t) { s[t] = true; });
    return Object.keys(s);
  }
  function versions() {
    return Object.keys(T).filter(function (c) { return c.indexOf('version:') === 0; })
      .map(function (c) { return T[c]; }).sort(function (a, b) { return a.n - b.n; });
  }
  function presence(p) {
    var x = T['presence:' + p];
    return { connecte: !!(x && now - x.vu < 15000), vu: x ? x.vu : null };
  }
  function viderValidation() {
    var v = T.validation;
    if (v && (v.remi || v.celia)) put('validation', 'validation', {});
  }

  function etat() {
    var s = session(), vs = versions(), last = vs.length ? vs[vs.length - 1] : null;
    if (role === 'ordi') {
      var themes = {};
      themesConnus().forEach(function (t) {
        var st = { remi: statut(t, 'remi'), celia: statut(t, 'celia') };
        var deux = st.remi === 'envoye' && st.celia === 'envoye';
        var nb = {};
        PERS.forEach(function (p) { var x = idees(t, p); nb[p] = x ? (x.items || []).length : 0; });
        themes[t] = {
          statut: st,
          nb: nb,
          idees: deux ? { remi: idees(t, 'remi').items || [], celia: idees(t, 'celia').items || [] } : null,
          revele: !!s.revele[t],
          regles: regles(t)
        };
      });
      return {
        ok: true, role: 'ordi', now: now, session: s,
        presence: { remi: presence('remi'), celia: presence('celia') },
        themes: themes, validation: T.validation || {}, versions: vs,
        liens: { remi: J.remi, celia: J.celia }
      };
    }
    var autre = role === 'remi' ? 'celia' : 'remi';
    var th = null;
    if (s.theme) {
      var mes = idees(s.theme, role) || { items: [], envoye: false };
      var rev = !!s.revele[s.theme];
      th = { id: s.theme, mes: { items: mes.items || [], envoye: !!mes.envoye }, autreEnvoye: statut(s.theme, autre) === 'envoye', revele: rev, regles: rev ? regles(s.theme) : [] };
    }
    return {
      ok: true, role: role, nom: NOMS[role], autreNom: NOMS[autre], now: now,
      session: { theme: s.theme, etape: s.etape }, theme: th,
      contrat: last ? { n: last.n, date: last.date } : null
    };
  }

  /* ---------- actions ---------- */
  if (action === 'etat') {
    if (role !== 'ordi') {
      var pr = T['presence:' + role];
      if (!pr || now - pr.vu > 5000) put('presence', 'presence:' + role, { vu: now });
    }
    return { response: etat(), writes: writes };
  }

  if (action === 'idees') {
    if (role === 'ordi') return fail('role');
    var t = txt(P.theme, 30);
    if (!RE_ID.test(t)) return fail('theme');
    var s1 = session();
    if (s1.revele[t]) return fail('revele');
    var cur = idees(t, role);
    var op = String(P.op || '');
    var items = Array.isArray(P.items) ? P.items.map(function (x) { return txt(x, 400); }).filter(Boolean).slice(0, 30) : [];
    if (op === 'brouillon') {
      if (cur && cur.envoye) return fail('deja_envoye');
      put('idees', 'idees:' + t + ':' + role, { items: items, envoye: false, maj: now });
    } else if (op === 'envoyer') {
      if (cur && cur.envoye) return fail('deja_envoye');
      if (!items.length) return fail('vide');
      put('idees', 'idees:' + t + ':' + role, { items: items, envoye: true, maj: now, envoyeLe: now });
    } else if (op === 'modifier') {
      if (!cur) return fail('rien');
      put('idees', 'idees:' + t + ':' + role, { items: cur.items || [], envoye: false, maj: now });
    } else return fail('op');
    return { response: etat(), writes: writes };
  }

  if (role !== 'ordi') return fail('role');

  if (action === 'regle') {
    var op2 = String(P.op || '');
    var s2 = session();
    var t2 = P.theme === undefined || P.theme === null ? null : txt(P.theme, 30);
    if (t2 !== null && !RE_ID.test(t2)) return fail('theme');
    var id = txt(P.id, 20);
    var cle = 'regle:' + t2 + ':' + id;
    if (op2 === 'lancer') {
      if (!t2) return fail('theme');
      put('session', 'session', { theme: t2, etape: s2.revele[t2] ? 'commun' : 'idees', revele: s2.revele });
    } else if (op2 === 'accueil') {
      put('session', 'session', { theme: null, etape: 'accueil', revele: s2.revele });
    } else if (op2 === 'validation') {
      put('session', 'session', { theme: null, etape: 'validation', revele: s2.revele });
    } else if (op2 === 'reveler') {
      if (!t2) return fail('theme');
      if (statut(t2, 'remi') !== 'envoye' || statut(t2, 'celia') !== 'envoye') return fail('pas_pret');
      var rv = s2.revele; rv[t2] = true;
      put('session', 'session', { theme: t2, etape: 'commun', revele: rv });
    } else if (op2 === 'ajouter') {
      var tx = txt(P.texte, 500);
      if (!t2 || !/^[a-z0-9]{4,20}$/.test(id)) return fail('id');
      if (!tx) return fail('vide');
      if (T[cle]) return fail('existe');
      put('regle', cle, { texte: tx, ok: { remi: false, celia: false }, ordre: now, source: txt(P.source, 10) });
      viderValidation();
    } else if (op2 === 'modifier' || op2 === 'cocher' || op2 === 'supprimer') {
      var r = T[cle];
      if (!t2 || !r) return fail('introuvable');
      if (op2 === 'supprimer') put('regle', cle, null);
      else if (op2 === 'modifier') {
        var tx2 = txt(P.texte, 500);
        if (!tx2) return fail('vide');
        if (tx2 !== r.texte) put('regle', cle, { texte: tx2, ok: { remi: false, celia: false }, ordre: r.ordre, source: r.source });
      } else {
        var qui = String(P.qui || '');
        if (PERS.indexOf(qui) < 0) return fail('qui');
        var ok = { remi: !!(r.ok && r.ok.remi), celia: !!(r.ok && r.ok.celia) };
        ok[qui] = !!P.valeur;
        put('regle', cle, { texte: r.texte, ok: ok, ordre: r.ordre, source: r.source });
      }
      viderValidation();
    } else return fail('op');
    return { response: etat(), writes: writes };
  }

  if (action === 'valider') {
    var op3 = String(P.op || '');
    var v = T.validation || {};
    if (op3 === 'raz') {
      if (P.confirmation !== 'REMISE A ZERO') return fail('confirmation');
      Object.keys(T).forEach(function (c) { if (c !== 'jetons') put('raz', c, null); });
      return { response: etat(), writes: writes };
    }
    var qui2 = String(P.qui || '');
    if (PERS.indexOf(qui2) < 0) return fail('qui');
    if (op3 === 'annuler') {
      v = { remi: v.remi || null, celia: v.celia || null }; v[qui2] = null;
      put('validation', 'validation', v);
      return { response: etat(), writes: writes };
    }
    if (op3 !== 'valider') return fail('op');
    var titres = Array.isArray(P.titres) ? P.titres.slice(0, 20).map(function (x) { return { id: txt(x && x.id, 30), titre: txt(x && x.titre, 120) }; })
      .filter(function (x) { return RE_ID.test(x.id) && x.titre; }) : [];
    if (!titres.length) return fail('titres');
    v = { remi: v.remi || null, celia: v.celia || null }; v[qui2] = now;
    if (!(v.remi && v.celia)) {
      put('validation', 'validation', v);
      return { response: etat(), writes: writes };
    }
    var articles = titres.map(function (x) {
      return { id: x.id, titre: x.titre, regles: regles(x.id).filter(function (r) { return r.ok.remi && r.ok.celia; }).map(function (r) { return { id: r.id, texte: r.texte }; }) };
    });
    var total = articles.reduce(function (a, x) { return a + x.regles.length; }, 0);
    if (!total) { put('validation', 'validation', {}); return fail('vide'); }
    var vs = versions(), last = vs.length ? vs[vs.length - 1] : null;
    function carte(arts) { var m = {}; arts.forEach(function (a) { a.regles.forEach(function (r) { m[a.id + ':' + r.id] = r.texte; }); }); return m; }
    var avant = last ? carte(last.articles) : {}, apres = carte(articles);
    var ch = { ajoutees: 0, modifiees: 0, retirees: 0 };
    Object.keys(apres).forEach(function (c) { if (!(c in avant)) ch.ajoutees++; else if (avant[c] !== apres[c]) ch.modifiees++; });
    Object.keys(avant).forEach(function (c) { if (!(c in apres)) ch.retirees++; });
    var s3 = session();
    if (last && !ch.ajoutees && !ch.modifiees && !ch.retirees) {
      put('validation', 'validation', {});
      var res = etat(); res.inchange = true;
      return { response: res, writes: writes };
    }
    var n = last ? last.n + 1 : 1;
    put('version', 'version:v' + n, { n: n, date: now, articles: articles, valideLe: { remi: v.remi, celia: v.celia }, changements: ch });
    put('validation', 'validation', {});
    put('session', 'session', { theme: null, etape: 'contrat', revele: s3.revele });
    var res2 = etat(); res2.nouvelleVersion = n;
    return { response: res2, writes: writes };
  }

  return fail('action');
}

if (typeof module !== 'undefined') module.exports = moteur;
