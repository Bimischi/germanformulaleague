// GFL: Kalender-Abgleich, Kern (19.12.2026). Gleiche Regeln wie kMerge in site/site.js:
// nur Kalenderfelder, Rennen oder Sprints mit Ergebnissen werden nie gelöscht.
// Wird von sync.mjs benutzt (GitHub-Ablauf .github/workflows/kalender.yml).
const KF = ['name', 'short', 'flag', 'track', 'date', 'time', 'weekend', 'slot', 'dateLabel', 'weLabel', 'weather', 'laps', 'full'];
const KSF = ['name', 'short', 'flag', 'track', 'date'];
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
      if (!b) { const nn = { ...d, results: [] }; if (d.sprint) nn.sprint = { ...d.sprint, results: [] }; if (m) nn.id = kid(); rs.races.push(nn); n++; return; }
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
