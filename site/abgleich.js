/* GFL: Änderungen der Ligaleitung sofort für alle anzeigen (19.12.2026).
   Kalender (#kalender) und Stewards-Büro speichern ohne GitHub-Schlüssel bei Supabase. Der GitHub-Ablauf
   .github/workflows/kalender.yml schreibt sie in daten.json, aber GitHub startet ihn oft erst nach langer Zeit.
   Darum holt der Browser beim Laden die noch nicht übernommenen Änderungen selbst (öffentliche, nur lesende
   Supabase-Funktionen kalender_offen und stewards_offen) und wendet sie mit denselben Regeln an wie der Ablauf
   (site/kern.mjs). Bis zu welcher Änderung daten.json schon alles enthält, steht in daten.json unter "abgleich".
   Meistens ist nichts offen: dann kostet das nur eine kleine Abfrage, die parallel zu den Ligadaten läuft. */
(function () {
  var SB = 'https://vrcofsvkwnauopitufbi.supabase.co/rest/v1/rpc/';
  var KEY = 'sb_publishable_zoC5b-PDcL0FT6MnL7FMNw_kNTcREWl'; // öffentlicher Schlüssel, nur Lesen
  var KERN = 'site/kern.mjs?v=20261220b', LS = 'gfl-abgleich', MAXW = 3000;

  /* Ligadaten in feste Form bringen, bevor eine Seite sie zeichnet: Kennungen nur aus Buchstaben, Ziffern, _ und -,
     Zahlen als Zahlen, Farben als #hex, Daten als JJJJ-MM-TT. Gültige Daten bleiben unverändert (gleiches Objekt). */
  var KENN = ['id', 'd', 't', 'team', 's', 'r', 'fl', 'pole', 'clean', 'ot', 'dotd', 'flag', 'nat', 'type', 'role'],
    ZAHL = ['p', 'weekend', 'at', 'grid', 'laps', 'flPoint', 'polePoint', 'cleanPoint', 'otPoint', 'dotdPoint', 'attendPoint', 'ptMoney', 'wdcMoney'];
  function kenn(v) { return String(v).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60); }
  function form(o) {
    if (Array.isArray(o)) { o.forEach(form); return; }
    if (!o || typeof o !== 'object') return;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (v == null || v === '') return;
      if (KENN.indexOf(k) >= 0) { if (typeof v !== 'string' || kenn(v) !== v) o[k] = kenn(typeof v === 'object' ? '' : v); }
      else if (ZAHL.indexOf(k) >= 0) { if (typeof v !== 'number' && !(typeof v === 'string' && isFinite(v))) o[k] = 0; }
      else if (k === 'points' || k === 'sprintPoints') o[k] = (Array.isArray(v) ? v : []).map(function (n) { return isFinite(n) ? Number(n) : 0; });
      else if (k === 'color') { if (!/^#[0-9a-fA-F]{3,8}$/.test(v)) o[k] = '#4A505C'; }
      else if (k === 'date') { if (!/^\d{4}-\d\d-\d\d$/.test(v)) o[k] = ''; }
      else form(v);
    });
  }
  function sauber(D) { try { if (D && Array.isArray(D.seasons)) { form(D.seasons); form(D.penaltyRules); } } catch (e) { console.warn('Abgleich', e); } return D; }

  function rpc(fn, seit, sel) {
    return fetch(SB + fn + (sel ? '?select=' + sel : ''), {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_seit: Number(seit) || 0 })
    }).then(function (r) {
      if (r.status === 404) return [];
      if (!r.ok) throw new Error(fn + ' ' + r.status);
      return r.json();
    }).then(function (a) { return Array.isArray(a) ? a : []; });
  }
  function zeiger(D) { var a = (D && D.abgleich) || {}; return { k: Number(a.k) || 0, st: Number(a.st) || 0 }; }
  function gemerkt() { try { var z = JSON.parse(localStorage.getItem(LS) || 'null'); if (z) return { k: Number(z.k) || 0, st: Number(z.st) || 0 }; } catch (e) { } return null; }
  function ids(z) { return Promise.all([rpc('kalender_offen', z.k, 'id'), rpc('stewards_offen', z.st, 'id')]); }
  function maxId(a) { return a.reduce(function (m, x) { return Math.max(m, Number(x.id) || 0); }, 0); }
  // alle offenen Zeilen ab "seit" (die Supabase-Funktionen geben höchstens 20 auf einmal)
  async function alle(fn, seit) {
    var out = [], s = seit;
    for (var i = 0; i < 6; i++) { var r = await rpc(fn, s); out = out.concat(r); if (r.length < 20) break; s = maxId(r); }
    return out;
  }
  // offen = [Kalender-ids, Stewards-ids] mit id größer als der Zeiger in daten.json
  async function anwenden(D, offen) {
    if (!D || !Array.isArray(D.seasons)) return D;
    var P = zeiger(D);
    if (!offen) offen = await ids(P);
    var ok = offen[0].filter(function (x) { return x.id > P.k; }), os = offen[1].filter(function (x) { return x.id > P.st; });
    if (!ok.length && !os.length) return D;
    var K = await import(new URL(KERN, document.baseURI).href);
    var kal = ok.length ? await alle('kalender_offen', P.k) : [], stw = os.length ? await alle('stewards_offen', P.st) : [];
    var N = JSON.parse(JSON.stringify(D)), info = { kal: 0, stw: 0, von: [] };
    if (kal.length) { var r1 = K.anwenden(N, kal); P.k = Math.max(P.k, r1.last); info.kal = r1.n; info.von = info.von.concat(r1.von); }
    if (stw.length) { var r2 = K.anwendenStewards(N, stw); N = r2.daten; P.st = Math.max(P.st, r2.last); info.stw = r2.n; info.von = info.von.concat(r2.von); }
    N.abgleich = { k: P.k, st: P.st };
    window.GFLAbgleich.offen = info;
    return N;
  }
  // Für die Website: Ligadaten laden und offene Änderungen darauflegen. Die kleine Abfrage startet sofort mit dem
  // zuletzt gesehenen Zeiger; passt er nicht zu daten.json, wird mit dem richtigen nachgefragt.
  function laden(datenPromise) { return ladenRoh(datenPromise).then(sauber); }
  function ladenRoh(datenPromise) {
    // index.html startet die kleine Abfrage schon vorab (GFLPRE.ids), sonst hier mit dem gemerkten Zeiger
    var pre = window.GFLPRE && window.GFLPRE.ids; if (pre) delete window.GFLPRE.ids;
    var g = pre ? pre.z : gemerkt(), vor = pre ? pre.p.catch(function () { return null; }) : g ? ids(g).catch(function () { return null; }) : null;
    var weiter = datenPromise.then(async function (D) {
      var P = zeiger(D);
      try { localStorage.setItem(LS, JSON.stringify(P)); } catch (e) { }
      var v = vor ? await vor : null;
      var offen = v && g.k <= P.k && g.st <= P.st && v[0].length < 20 && v[1].length < 20 ? v : null;
      return anwenden(D, offen);
    });
    // Antwortet Supabase nicht, kommt die Seite nach spätestens 3 Sekunden trotzdem mit den Ligadaten
    return Promise.race([
      weiter.catch(function (e) { console.warn('Abgleich', e); return datenPromise; }),
      datenPromise.then(function (D) { return new Promise(function (res) { setTimeout(function () { res(D); }, MAXW); }); })
    ]);
  }
  window.GFLAbgleich = {
    laden: laden,
    anwenden: function (D) { return anwenden(D).catch(function (e) { console.warn('Abgleich', e); return D; }).then(sauber); },
    sauber: sauber,
    offen: null
  };
})();
