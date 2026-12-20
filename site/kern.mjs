// GFL: Abgleich der Ligaleitung, Kern (19.12.2026). Kalender: gleiche Regeln wie kMerge in site/site.js,
// nur Kalenderfelder, Rennen oder Sprints mit Ergebnissen werden nie gelöscht. Stewards-Büro: Dreiwege-Zusammenführung.
// Benutzt von .github/kalender/sync.mjs (GitHub-Ablauf, schreibt daten.json fest) und von site/abgleich.js
// (der Browser zeigt noch nicht übernommene Änderungen sofort an). Darf nichts aus Node oder dem Browser brauchen.
const KF = ['name', 'short', 'flag', 'track', 'date', 'time', 'weekend', 'slot', 'dateLabel', 'weLabel', 'weather', 'laps', 'full'];
const KSF = ['name', 'short', 'flag', 'track', 'date', 'time'];
const eq = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
const hasRes = (r) => !!((r.results && r.results.length) || (r.quali && r.quali.length) || (r.sprint && r.sprint.results && r.sprint.results.length));
const kid = () => 'x' + Math.random().toString(36).slice(2, 9);
const gpName = (o) => String(o.name || '').replace(/^Großer Preis (von |der |des )?/, 'GP ');
const okVal = (v) => v === undefined || v === null || typeof v === 'boolean' || (typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && v.length <= 200);
const pick = (o, F) => { const n = {}; F.forEach(f => { if (o[f] !== undefined) n[f] = o[f]; }); return n; };

// Nur Kalenderfelder, saubere Typen, begrenzte Größe
function clean(list) {
  if (!Array.isArray(list) || list.length > 20) return null;
  const S = [];
  for (const s of list) {
    if (!s || typeof s.id !== 'string' || s.id.length > 40 || !Array.isArray(s.races) || s.races.length > 80) return null;
    const races = [];
    for (const r of s.races) {
      if (!r || typeof r.id !== 'string' || r.id.length > 40) return null;
      if (!KF.every(f => okVal(r[f]))) return null;
      const n = { id: r.id, ...pick(r, KF) };
      if (r.sprint) { if (!KSF.every(f => okVal(r.sprint[f]))) return null; n.sprint = pick(r.sprint, KSF); }
      races.push(n);
    }
    S.push({ id: s.id, races });
  }
  return S;
}

// Gleiche Regeln wie kMerge in site/site.js
function merge(remote, base, draft) {
  const warn = []; let n = 0;
  base.forEach(bs => {
    const ds = draft.find(x => x.id === bs.id), rs = remote.seasons && remote.seasons.find((x) => x.id === bs.id);
    if (!ds || !rs) return;
    const bm = new Map(bs.races.map((r) => [r.id, r])), rm = new Map(rs.races.map((r) => [r.id, r]));
    ds.races.forEach((d) => {
      const b = bm.get(d.id), m = rm.get(d.id);
      if (!b) { if (m && KF.every((f) => eq(d[f], m[f]))) return; const nn = { ...d, results: [] }; if (d.sprint) nn.sprint = { ...d.sprint, results: [] }; if (m) nn.id = kid(); rs.races.push(nn); n++; return; }
      if (!m) return;
      KF.forEach(f => { if (!eq(d[f], b[f])) { n++; if (d[f] === undefined) delete m[f]; else m[f] = d[f]; } });
      if (d.sprint && !b.sprint) { n++; m.sprint = m.sprint || { results: [] }; KSF.forEach(f => { if (d.sprint[f] !== undefined) m.sprint[f] = d.sprint[f]; }); }
      else if (!d.sprint && b.sprint) {
        n++;
        if (m.sprint && m.sprint.results && m.sprint.results.length) warn.push('Der Sprint bei ' + gpName(m) + ' hat inzwischen Ergebnisse und wurde nicht entfernt.');
        else delete m.sprint;
      } else if (d.sprint && b.sprint) { m.sprint = m.sprint || { results: [] }; KSF.forEach(f => { if (!eq(d.sprint[f], b.sprint[f])) { n++; if (d.sprint[f] === undefined) delete m.sprint[f]; else m.sprint[f] = d.sprint[f]; } }); }
    });
    bs.races.forEach((b) => {
      if (ds.races.some((x) => x.id === b.id)) return;
      const i = rs.races.findIndex((x) => x.id === b.id); if (i < 0) return;
      if (hasRes(rs.races[i])) { warn.push(gpName(rs.races[i]) + ' hat inzwischen Ergebnisse und wurde nicht gelöscht.'); return; }
      rs.races.splice(i, 1); n++;
    });
  });
  return { warn, n };
}


// Wendet alle abgeholten Änderungen der Reihe nach an
export function anwenden(daten, rows) {
  let n = 0, last = 0; const von = new Set(), warn = [];
  for (const row of rows) {
    last = Math.max(last, Number(row.id) || 0);
    const b = clean(row.base), d = clean(row.draft);
    if (!b || !d) { warn.push('Änderung ' + row.id + ' war ungültig und wurde übersprungen.'); continue; }
    const r = merge(daten, b, d); n += r.n; warn.push(...r.warn);
    if (r.n) von.add(String(row.von || '?'));
  }
  return { n, last, von: [...von], warn };
}
export { clean, merge };

// ---------- Stewards-Büro über Mein Bereich (19.12.2026) ----------
// Dreiwege-Zusammenführung: base = Stand, den die Person geladen hat, ours = ihr bearbeiteter Stand,
// theirs = aktueller Stand im Projekt. Änderungen anderer bleiben erhalten; ändern zwei dieselbe Stelle, gilt ours.
// Listen mit eindeutiger id (Saisons, Rennen, Fahrer, Teams, Strafen) werden pro Eintrag zusammengeführt,
// andere Listen (Ergebnisse, Qualifying, Punkte) gelten als ein Wert.
const BAD = new Set(['__proto__', 'constructor', 'prototype']);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const idArr = (a) => Array.isArray(a) && a.length > 0 && a.every((x) => isObj(x) && typeof x.id === 'string') && new Set(a.map((x) => x.id)).size === a.length;

export function merge3(b, o, t, pfad, konf) {
  if (same(o, b)) return t;
  if (same(t, b)) return o;
  if (same(o, t)) return o;
  if (isObj(b) && isObj(o) && isObj(t)) {
    const r = {};
    const keys = [...Object.keys(t), ...Object.keys(o).filter((k) => !has(t, k))];
    for (const k of keys) {
      if (BAD.has(k)) continue;
      const inB = has(b, k), inO = has(o, k), inT = has(t, k), p = pfad + '.' + k;
      if (inO && inT) {
        if (inB) r[k] = merge3(b[k], o[k], t[k], p, konf);
        else { if (!same(o[k], t[k])) konf.push(p); r[k] = o[k]; }
      } else if (inO) {
        if (!inB) r[k] = o[k];
        else if (!same(o[k], b[k])) { konf.push(p); r[k] = o[k]; }
      } else if (inT) {
        if (!inB) r[k] = t[k];
        else if (!same(t[k], b[k])) { konf.push(p); r[k] = t[k]; }
      }
    }
    return r;
  }
  if (idArr(o) && idArr(t) && (idArr(b) || (Array.isArray(b) && b.length === 0))) {
    const bm = new Map(b.map((x) => [x.id, x])), om = new Map(o.map((x) => [x.id, x])), tm = new Map(t.map((x) => [x.id, x]));
    const items = new Map();
    for (const id of new Set([...t.map((x) => x.id), ...o.map((x) => x.id)])) {
      const inB = bm.has(id), inO = om.has(id), inT = tm.has(id), p = pfad + '[' + id + ']';
      if (inO && inT) items.set(id, inB ? merge3(bm.get(id), om.get(id), tm.get(id), p, konf) : om.get(id));
      else if (inO) { if (!inB) items.set(id, om.get(id)); else if (!same(om.get(id), bm.get(id))) { konf.push(p); items.set(id, om.get(id)); } }
      else if (inT) { if (!inB) items.set(id, tm.get(id)); else if (!same(tm.get(id), bm.get(id))) { konf.push(p); items.set(id, tm.get(id)); } }
    }
    // Reihenfolge: hat nur ours umsortiert, gilt die Reihenfolge von ours, sonst die aktuelle
    const bo = b.map((x) => x.id), oo = o.map((x) => x.id), to = t.map((x) => x.id);
    const ref = bo.filter((id) => om.has(id) && tm.has(id));
    const oRel = oo.filter((id) => bm.has(id) && tm.has(id)), tRel = to.filter((id) => bm.has(id) && om.has(id));
    const useOurs = !same(oRel, ref) && same(tRel, ref);
    const prim = useOurs ? oo : to, sec = useOurs ? to : oo, out = [], placed = new Set();
    for (const id of prim) if (items.has(id) && !placed.has(id)) { out.push(id); placed.add(id); }
    sec.forEach((id, i) => {
      if (!items.has(id) || placed.has(id)) return;
      let pos = -1;
      for (let j = i - 1; j >= 0; j--) { const q = out.indexOf(sec[j]); if (q >= 0) { pos = q; break; } }
      out.splice(pos + 1, 0, id); placed.add(id);
    });
    return out.map((id) => items.get(id));
  }
  konf.push(pfad || '(alles)');
  return o;
}

// Wendet abgeholte Stewards-Änderungen der Reihe nach an. Impressum und Version bleiben immer wie im Projekt.
export function anwendenStewards(cur, rows) {
  let d = cur, n = 0, last = 0; const von = new Set(), warn = [];
  for (const row of rows) {
    last = Math.max(last, Number(row.id) || 0);
    let b, o;
    try { b = JSON.parse(row.base); o = JSON.parse(row.draft); } catch { warn.push('Stewards-Änderung ' + row.id + ' war beschädigt und wurde übersprungen.'); continue; }
    if (!isObj(b) || !isObj(o) || !Array.isArray(b.seasons) || !Array.isArray(o.seasons)) { warn.push('Stewards-Änderung ' + row.id + ' hatte ein falsches Format und wurde übersprungen.'); continue; }
    for (const k of ['version', 'impressum']) { if (has(b, k)) o[k] = b[k]; else delete o[k]; }
    const konf = [], r = merge3(b, o, d, '', konf);
    if (!isObj(r) || !Array.isArray(r.seasons)) { warn.push('Stewards-Änderung ' + row.id + ' hätte die Daten beschädigt und wurde übersprungen.'); continue; }
    if (!same(r, d)) { d = r; n++; von.add(String(row.von || '?')); }
    if (konf.length) warn.push('Stewards-Änderung ' + row.id + ' von ' + row.von + ': an ' + konf.length + ' Stelle(n) hatte gleichzeitig jemand anderes geändert, diese Version gilt (' + konf.slice(0, 5).join(', ') + ').');
  }
  return { daten: d, n, last, von: [...von], warn };
}
