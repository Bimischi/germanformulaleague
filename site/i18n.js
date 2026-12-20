/* GFL: Sprachwahl Deutsch / Englisch (20.12.2026, Wunsch des Nutzers für den neuen Fahrer Aceman).
   Deutsch bleibt Standard. Oben rechts im Kopf zwei Flaggen; die Wahl steht in localStorage "gfl-lang" und gilt
   auf allen Seiten (Website und Mein Bereich). Auf Englisch lädt diese Datei site/i18n-en.js (Wörterbuch
   Deutsch -> Englisch) und übersetzt die Oberfläche beim Anzeigen: Texte, title, placeholder, aria-label, alt.
   Der Code der Seiten bleibt deutsch. Zahlen und Daten aus toLocaleString laufen auf Englisch als en-GB
   (24-Stunden-Uhr, Tag vor Monat). Lange Texte (News, Zeitungen, Gerüchte) haben in den JSON-Dateien ein Feld
   "en" mit der englischen Fassung; GFLI18N.data() setzt es ein. Neue Oberflächentexte: Wörterbuch ergänzen
   (Werkzeug F:\Claude\Arbeitsdateien\Skripte\Website-i18n). */
(function () {
  'use strict';
  var LS = 'gfl-lang', lang = 'de';
  try { lang = localStorage.getItem(LS) === 'en' ? 'en' : 'de'; } catch (e) { }
  var EN = lang === 'en', me = (document.currentScript && document.currentScript.src) || '';
  var V = (me.match(/\?v=([^&]+)/) || [])[1] || '', BASE = me.replace(/i18n\.js[^/]*$/, '');
  var M = '\u0001';

  /* ---------- Flaggen ---------- */
  var FLAG = {
    de: '<svg viewBox="0 0 5 3" aria-hidden="true"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#DD0000"/><rect y="2" width="5" height="1" fill="#FFCE00"/></svg>',
    en: (function () {
      var s = '<svg viewBox="0 0 190 100" aria-hidden="true"><rect width="190" height="100" fill="#B22234"/>';
      for (var i = 1; i < 13; i += 2) s += '<rect y="' + (i * 100 / 13).toFixed(2) + '" width="190" height="' + (100 / 13).toFixed(2) + '" fill="#fff"/>';
      s += '<rect width="76" height="53.85" fill="#3C3B6E"/>';
      for (var r = 0; r < 5; r++) for (var c = 0; c < 6; c++) s += '<circle cx="' + (7 + c * 12.4) + '" cy="' + (6 + r * 10.4) + '" r="2.6" fill="#fff"/>';
      return s + '</svg>';
    })()
  };
  var CSS = '.gfl-lang{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:99px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);flex:none;margin:0 6px}' +
    '.gfl-lang button{display:grid;place-items:center;width:38px;height:30px;padding:0;margin:0;border:0;border-radius:99px;background:none;cursor:pointer;opacity:.5;transition:opacity .15s,background .15s}' +
    '.gfl-lang button:hover,.gfl-lang button:focus-visible{opacity:1}' +
    '.gfl-lang button[aria-pressed="true"]{opacity:1;background:rgba(255,255,255,.12)}' +
    '.gfl-lang svg{width:24px;height:16px;display:block;border-radius:3px;box-shadow:0 0 0 1px rgba(255,255,255,.25)}' +
    '.gfl-lang.im-fenster{position:absolute;top:14px;right:14px;margin:0}.gate-box{position:relative}' +
    '.gfl-de-note{max-width:1200px;margin:14px auto 0;padding:10px 16px;border-radius:12px;font-size:13px;color:#c9ccd6;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}' +
    '@media (max-width:640px){.gfl-lang{margin:0 2px}.gfl-lang button{width:34px;height:30px}.gfl-lang svg{width:22px;height:15px}}';
  function flags() {
    var d = document.createElement('div');
    d.className = 'gfl-lang'; d.setAttribute('data-noi18n', ''); d.setAttribute('role', 'group');
    d.setAttribute('aria-label', 'Sprache / Language');
    d.innerHTML = '<button type="button" data-lang="de" title="Deutsch" aria-label="Deutsch" aria-pressed="' + !EN + '">' + FLAG.de + '</button>' +
      '<button type="button" data-lang="en" title="English" aria-label="English" aria-pressed="' + EN + '">' + FLAG.en + '</button>';
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-lang]'); if (!b) return;
      var l = b.getAttribute('data-lang'); if (l === lang) return;
      try { localStorage.setItem(LS, l); } catch (x) { }
      location.reload();
    });
    return d;
  }
  /* Platz im Kopf: Website vor dem Anmelde-Chip, Mein Bereich am Ende der Kopfzeile */
  function placeFlags() {
    if (!document.body) return;
    var gate = document.querySelector('.gate-box');  // Willkommensfenster: Sprache gleich dort wählbar
    if (gate && !gate.querySelector('.gfl-lang')) { var g = flags(); g.classList.add('im-fenster'); gate.insertBefore(g, gate.firstChild); }
    var have = document.querySelector('header .gfl-lang');
    var box = document.querySelector('header.nav #mebox'), top = document.querySelector('header.top');
    if (box) { if (!have || have.nextElementSibling !== box) { if (have) have.remove(); box.parentNode.insertBefore(flags(), box); } return; }
    if (top) {  // Mein Bereich: rechts in der oberen Leiste, hinter Konto und Depot
      var inn = top.querySelector('.top-in') || top;
      if (!have || have.parentNode !== inn || have.nextElementSibling) { if (have) have.remove(); inn.appendChild(flags()); }
      return;
    }
  }
  function deNote() {  // Bewertungstexte gibt es nur auf Deutsch
    if (!EN) return;
    var pg = document.getElementById('pg'); if (!pg) return;
    var want = /^#(bewertung|fahrer\/)/.test(location.hash), have = pg.querySelector('.gfl-de-note');
    if (want && !have) { var d = document.createElement('div'); d.className = 'gfl-de-note'; d.setAttribute('data-noi18n', ''); d.textContent = 'Driver ratings and reviews are only available in German.'; pg.insertBefore(d, pg.firstChild); }
    else if (!want && have) have.remove();
  }
  function css() { if (document.getElementById('gfl-lang-css')) return; var s = document.createElement('style'); s.id = 'gfl-lang-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }

  /* ---------- Übersetzen ---------- */
  var D = {}, PAT = [], CACHE = new Map(), MINE = new WeakMap();
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1 };
  var ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
  function norm(s) { return s.replace(/[\s\u00a0]+/g, ' ').trim(); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function fill(v, g) {
    if (/\{\d\}/.test(v)) return v.replace(/\{(\d)\}/g, function (m, i) { return g[+i - 1] != null ? g[+i - 1] : ''; });
    var i = 0; return v.split(M).map(function (p, j) { return j ? (g[i++] || '') + p : p; }).join('');
  }
  function word(s) {  // ein Stück ohne Zahlen: exakt, sonst ohne Satzzeichen am Rand
    if (Object.prototype.hasOwnProperty.call(D, s)) return D[s];
    var m = s.match(/^([\s("„»«·•–-]*)(.*?)([\s.,:;!?)"“»«…·]*)$/);
    if (!m || !m[2]) return null;
    var H = Object.prototype.hasOwnProperty;
    if (m[2] !== s && H.call(D, m[2])) return m[1] + D[m[2]] + m[3];
    var e = m[2] + m[3].replace(/\s+$/, '');  // Satzzeichen am Ende gehört zum Eintrag
    if (e !== s && H.call(D, e)) return m[1] + D[e] + m[3].slice(m[3].replace(/\s+$/, '').length);
    var a = m[1].replace(/^\s+/, '') + m[2];
    if (a !== s && H.call(D, a)) return m[1].slice(0, m[1].length - m[1].replace(/^\s+/, '').length) + D[a] + m[3];
    return null;
  }
  var DE = /[äöüßÄÖÜ]|\b(der|die|das|und|mit|für|nicht|noch|von|ist|ein|eine|einen|dem|den|des|Rennen|Fahrer|Saison|Punkte|Runden?|bis|zum|zur|auf|bei|nach|alle|keine?|wird|sind|oder|gegen|aus|im|am|Sieg|Platz|Wertung|Strafe|ansehen|vor|seit|wie|hat|werden)\b/gi;
  function score(s) { var m = s.match(DE); return m ? m.length : 0; }
  function runs(k, depth) {  // Stücke zwischen Zahlen und Trennern einzeln
    var parts = k.split(/(\s*[·|•/:]\s*|\s+[–—-]\s+|[−+]?\d[\d.,:]*\s*%?|[()[\]]|,\s)/), ch = false;
    for (var j = 0; j < parts.length; j += 2) {
      var p = parts[j], t = p.trim(); if (!t) continue;
      var w = word(t); if (w == null && depth < 2 && t !== k) w = tr(t, depth + 1);
      if (w != null) { parts[j] = p.replace(t, w); ch = true; }
    }
    return ch ? parts.join('') : null;
  }
  function tr(s, depth) {
    depth = depth || 0;
    var k = norm(s); if (!k) return null;
    var ck = depth + '|' + k;
    if (CACHE.has(ck)) return CACHE.get(ck);
    var r = word(k);
    if (r == null) {
      var best = null, bs = 1e9;
      for (var i = 0; i < PAT.length && depth < 3; i++) {
        var m = PAT[i].re.exec(k); if (!m) continue;
        var g = m.slice(1).map(function (x) { var t = tr(x, depth + 1); return t == null ? x : t; });
        best = fill(PAT[i].v, g); bs = score(best); break;
      }
      if (bs > 0) { var rw = runs(k, depth); if (rw != null && score(rw) < bs) { best = rw; bs = score(rw); } }
      r = best;
    }
    if (!depth) { var f = form(rule(r == null ? k : r)); r = (r == null && f === k) ? null : f; }
    if (CACHE.size > 6000) CACHE.clear();
    CACHE.set(ck, r); return r;
  }
  var LAND = { 'Österreich': 'Austria', 'Großbritannien': 'Great Britain', 'Australien': 'Australia', 'Belgien': 'Belgium', 'Brasilien': 'Brazil', 'Spanien': 'Spain', 'Italien': 'Italy', 'Kanada': 'Canada', 'Mexiko': 'Mexico', 'Ungarn': 'Hungary', 'Niederlande': 'Netherlands', 'Japan': 'Japan', 'Katar': 'Qatar', 'Aserbaidschan': 'Azerbaijan', 'Singapur': 'Singapore', 'Saudi-Arabien': 'Saudi Arabia', 'Frankreich': 'France', 'Deutschland': 'Germany', 'Portugal': 'Portugal', 'Türkei': 'Turkey', 'Schweiz': 'Switzerland', 'Kroatien': 'Croatia', 'Polen': 'Poland', 'China': 'China', 'Monaco': 'Monaco', 'Bahrain': 'Bahrain', 'Emilia-Romagna': 'Emilia-Romagna', 'Miami': 'Miami', 'Las Vegas': 'Las Vegas', 'Abu Dhabi': 'Abu Dhabi', 'USA': 'USA', 'Madrid': 'Madrid' };
  var LANDRE = new RegExp('\\b(GP|Sprint|Rennen in|in) (' + Object.keys(LAND).map(esc).join('|') + ')(?![\\wäöüß-])', 'g');
  var LANDW = new RegExp('(^|[^\\wäöüßÄÖÜ-])(' + Object.keys(LAND).map(esc).join('|') + ')(?![\\wäöüßÄÖÜ-])', 'g');
  var TAG = { Montag: 'Monday', Dienstag: 'Tuesday', Mittwoch: 'Wednesday', Donnerstag: 'Thursday', Freitag: 'Friday', Samstag: 'Saturday', Sonntag: 'Sunday' };
  var TAGK = { Mo: 'Mon', Di: 'Tue', Mi: 'Wed', Do: 'Thu', Fr: 'Fri', Sa: 'Sat', So: 'Sun' };
  function rule(s) {  // feste Wendungen, die in vielen Texten vorkommen
    return s
      .replace(/Großer Preis (von|der|des) ([^·:,()]+?)(?=\s*($|[·:,()]))/g, function (m, a, x) { var w = word(m); return w != null ? w : (LAND[x] || x) + ' Grand Prix'; })
      .replace(/\bStand nach\b/g, 'As of').replace(/\bStand:/g, 'As of:').replace(/\bnach Rennen (\d+)/g, 'after race $1').replace(/\bRennen (\d+)/g, 'Race $1')
      .replace(/\(Anfang (\d{4})\)/g, '(early $1)').replace(/ ab (\d+)\b/g, ' from $1').replace(/(\d+) Punkten\b/g, '$1 points')
      .replace(/\bMini-Saison\b/g, 'Mini season').replace(/\bSaison (\d+)/g, 'Season $1').replace(/\bSaison\b/g, 'Season')
      .replace(/(\d+) von (\d+)/g, '$1 of $2').replace(/\b[Ww]ochenende (\d+)/g, 'Weekend $1')
      .replace(/(\d+) Runden\b/g, '$1 laps').replace(/(\d+) Rennen\b/g, '$1 races').replace(/(\d+) Punkte\b/g, '$1 points').replace(/(\d+) Pkt\.?/g, '$1 pts')
      .replace(LANDRE, function (m, a, l) { return (a === 'Rennen in' ? 'race in' : a) + ' ' + LAND[l]; })
      .replace(LANDW, function (m, a, l) { return a + LAND[l]; })
      .replace(/\b(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)\b/g, function (m) { return TAG[m]; })
      .replace(/\b(Mo|Di|Mi|Do|Fr|Sa|So)\.?(?= \d)/g, function (m) { return TAGK[m.replace('.', '')]; });
  }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONL = { Januar: 'January', Februar: 'February', 'März': 'March', April: 'April', Mai: 'May', Juni: 'June', Juli: 'July', August: 'August', September: 'September', Oktober: 'October', November: 'November', Dezember: 'December' };
  var ML = '(January|February|March|April|May|June|July|August|September|October|November|December|Januar|Februar|März|Mai|Juni|Juli|Oktober|Dezember)';  // englisch zuerst: Stücke können schon übersetzt sein
  ['January', 'February', 'March', 'May', 'June', 'July', 'October', 'December'].forEach(function (m) { MONL[m] = m; });
  function form(s) {  // Zahlen und Daten in englischer Schreibweise
    return s
      .replace(/([−+-]?)(\d[\d.,]*)\s?(Mio\.|€ M)\s?(€)?/g, function (m, v, n, u, e) { return (u === 'Mio.' && !e) ? m : v + '€' + n.replace(/,(\d{1,2})$/, '.$1') + 'M'; })
      .replace(new RegExp('(\\d{1,2})\\.\\s?[–-]\\s?(\\d{1,2})\\.\\s' + ML + '(?![a-zäöüß])', 'g'), function (m, a, b, mo) { return a + '–' + b + ' ' + MONL[mo]; })
      .replace(new RegExp('(\\d{1,2})\\.\\s' + ML + '(?![a-zäöüß])', 'g'), function (m, a, mo) { return a + ' ' + MONL[mo]; })
      .replace(/(^|\s)(\d+)T (?=\d{2}:\d{2}:\d{2})/g, '$1$2d ')
      .replace(/(^|[^\d.:])(\d{1,2})\.(\d{1,2})\.(\d{4})?(?![\d.])/g, function (m, pre, d, mo, y) {
        if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return m; return pre + (+d) + ' ' + MON[+mo - 1] + (y ? ' ' + y : ''); })
      .replace(/(\d{1,2}:\d{2})\s?Uhr\b/g, '$1')
      .replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2')
      .replace(/(\d)\.(\d{3})(?=\s?(€|Mio|Tsd|J\b|Jetons|Pkt|Punkte))/g, '$1,$2')
      .replace(/(€\s?)(\d{1,3}(?:\.\d{3})+)/g, function (m, a, n) { return a + n.replace(/\./g, ','); })
      .replace(/(\d)\s?Mio\.\s?€/g, '$1M €').replace(/(\d)\s?Mio\./g, '$1M').replace(/(\d)\s?Tsd\.\s?€/g, '$1k €');
  }
  function text(n) {
    var v = n.nodeValue; if (!v || MINE.get(n) === v || !/[A-Za-zÄÖÜäöüß]/.test(v)) return;
    var r = tr(v); if (r == null) return;
    var lead = v.match(/^\s*/)[0], tail = v.match(/\s*$/)[0], out = lead + r + tail;
    MINE.set(n, out); if (out !== v) n.nodeValue = out;
  }
  function attrs(el) {
    for (var i = 0; i < ATTR.length; i++) {
      var a = ATTR[i], v = el.getAttribute(a); if (!v) continue;
      var r = tr(v); if (r != null && r !== v) el.setAttribute(a, r);
    }
  }
  function skip(el) { return SKIP[el.nodeName] || el.hasAttribute('data-noi18n') || el.isContentEditable; }
  function walk(root) {
    if (root.nodeType === 3) { var pe = root.parentElement; if (!pe || !blocked(pe)) text(root); return; }
    if (root.nodeType !== 1 || blocked(root)) return;
    attrs(root);
    var w = document.createTreeWalker(root, 5, { acceptNode: function (n) { return n.nodeType === 1 ? (skip(n) ? 2 : 1) : 1; } }), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) text(n); else attrs(n); }
  }
  function blocked(el) { for (var e = el; e; e = e.parentElement) if (e.nodeType === 1 && skip(e)) return true; return false; }
  function start(dict) {
    D = dict || {};
    Object.keys(D).forEach(function (k) {
      if (k.indexOf(M) < 0) return;
      var src = '^' + k.split(M).map(esc).join('(.+?)') + '$';
      try { PAT.push({ re: new RegExp(src), v: D[k], n: k.replace(new RegExp(M, 'g'), '').length }); } catch (e) { }
    });
    PAT.sort(function (a, b) { return b.n - a.n; });
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'childList') for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
        else if (m.type === 'characterData') { var p = m.target.parentElement; if (p && !blocked(p)) text(m.target); }
        else if (m.type === 'attributes' && !blocked(m.target)) attrs(m.target);
      }
      placeFlags(); deNote();
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    walk(document.documentElement);
    window.addEventListener('hashchange', function () { setTimeout(deNote, 0); });
    ['alert', 'confirm', 'prompt'].forEach(function (f) {
      var o = window[f]; if (!o) return;
      window[f] = function (msg) { var a = [].slice.call(arguments); if (typeof msg === 'string') { var t = tr(msg); if (t != null) a[0] = t; } return o.apply(window, a); };
    });
  }

  /* toLocaleString & Co.: auf Englisch en-GB statt de-DE */
  if (EN) {
    var swap = function (proto, name) {
      var o = proto[name]; if (!o) return;
      proto[name] = function (loc, opt) { return o.call(this, (!loc || /^de/i.test(String(loc))) ? 'en-GB' : loc, opt); };
    };
    swap(Number.prototype, 'toLocaleString'); swap(Date.prototype, 'toLocaleString');
    swap(Date.prototype, 'toLocaleDateString'); swap(Date.prototype, 'toLocaleTimeString');
  }

  /* Lange Texte: JSON-Einträge mit "en" bekommen auf Englisch die englische Fassung */
  function merge(o, e) {
    Object.keys(e).forEach(function (k) {
      var a = o[k], b = e[k];
      if (Array.isArray(a) && Array.isArray(b)) b.forEach(function (x, i) { if (x && typeof x === 'object' && a[i] && typeof a[i] === 'object') merge(a[i], x); else if (x != null && x !== '') a[i] = x; });
      else if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(b)) merge(a, b);
      else if (b != null && b !== '') o[k] = b;
    });
  }
  function data(name, x) {
    if (!x || typeof x !== 'object') return x;
    (function go(o) {
      if (Array.isArray(o)) { o.forEach(go); return; }
      if (!o || typeof o !== 'object') return;
      if (o.en && typeof o.en === 'object' && !Array.isArray(o.en)) { var e = o.en; delete o.en; if (EN) merge(o, e); }
      Object.keys(o).forEach(function (k) { go(o[k]); });
    })(x);
    return x;
  }

  window.GFLI18N = { lang: lang, en: EN, start: start, data: data, t: function (s) { if (!EN) return s; var r = tr(String(s)); return r == null ? s : r; } };
  css();
  if (EN) {
    document.documentElement.lang = 'en';
    document.write('<script src="' + BASE + 'i18n-en.js?v=' + V + '"><\/script>');
  } else {
    new MutationObserver(placeFlags).observe(document.documentElement, { childList: true, subtree: true });
  }
  document.addEventListener('DOMContentLoaded', placeFlags);
})();
