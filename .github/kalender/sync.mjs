// GFL: holt Änderungen der Ligaleitung aus "Mein Bereich" (Supabase) und schreibt sie in daten.json (19.12.2026).
// 1. Kalender (Website, #kalender): Supabase-Funktion kalender_offen, nur Kalenderfelder.
// 2. Stewards-Büro (Ergebnisse, Strafen, Rennen, Fahrer, Teams): Supabase-Funktion stewards_offen,
//    Dreiwege-Zusammenführung mit dem aktuellen Stand, Impressum und Version bleiben unangetastet.
// Läuft über den GitHub-Ablauf .github/workflows/kalender.yml (alle 5 Minuten, wenn GitHub ihn startet). Kein eigener
// Zugangsschlüssel nötig: gelesen wird über öffentliche Supabase-Funktionen, gespeichert mit dem eingebauten GitHub-Token.
// Bis zu welcher Änderung alles übernommen ist, steht in daten.json (abgleich) und in kalender-sync.json.
// Die Website selbst zeigt noch offene Änderungen schon vorher an (site/abgleich.js), dieser Ablauf schreibt sie nur fest.
// Aufruf: node .github/kalender/sync.mjs <Datei für die Commit-Nachricht>
import fs from 'node:fs';
import { anwenden, anwendenStewards } from '../../site/kern.mjs';

const SB = 'https://vrcofsvkwnauopitufbi.supabase.co';
const KEY = 'sb_publishable_zoC5b-PDcL0FT6MnL7FMNw_kNTcREWl'; // öffentlicher Schlüssel, steht auch in site/site.js
const SYNC = 'kalender-sync.json';
const msgFile = process.argv[2] || 'kalender-msg.txt';

let st = { last: 0, lastSt: 0 };
try { st = Object.assign(st, JSON.parse(fs.readFileSync(SYNC, 'utf8'))); } catch { /* erster Lauf */ }
try { // Zeiger in daten.json: der größere Stand gilt, damit nichts doppelt übernommen wird
  const a = JSON.parse(fs.readFileSync('daten.json', 'utf8')).abgleich || {};
  st.last = Math.max(Number(st.last) || 0, Number(a.k) || 0); st.lastSt = Math.max(Number(st.lastSt) || 0, Number(a.st) || 0);
} catch { /* ohne Zeiger */ }

async function holen(fn, seit) {
  const r = await fetch(SB + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_seit: Number(seit) || 0 }),
  });
  if (r.status === 404) { console.log('Supabase-Funktion ' + fn + ' fehlt noch (SQL nicht ausgeführt), übersprungen.'); return []; }
  if (!r.ok) throw new Error('Supabase antwortet bei ' + fn + ' mit ' + r.status + ': ' + (await r.text()).slice(0, 300));
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
}

const kal = await holen('kalender_offen', st.last);
const stw = await holen('stewards_offen', st.lastSt);
if (!kal.length && !stw.length) { console.log('Keine neuen Änderungen.'); process.exit(0); }

const vorher = fs.readFileSync('daten.json', 'utf8');
let daten = JSON.parse(vorher);
const teile = [], warn = [];

if (kal.length) {
  const res = anwenden(daten, kal);
  st.last = Math.max(Number(st.last) || 0, res.last);
  warn.push(...res.warn);
  if (res.n) teile.push('Kalender bearbeitet von ' + res.von.join(', ') + ' (' + res.n + (res.n === 1 ? ' Änderung' : ' Änderungen') + ')');
}
if (stw.length) {
  const res = anwendenStewards(daten, stw);
  daten = res.daten;
  st.lastSt = Math.max(Number(st.lastSt) || 0, res.last);
  warn.push(...res.warn);
  if (res.n) teile.push('Daten aktualisiert über die Verwaltung (' + res.von.join(', ') + ')');
}

daten.abgleich = { k: st.last, st: st.lastSt };
const neu = JSON.stringify(daten, null, 1) + '\n';
if (neu !== vorher.replace(/\r\n/g, '\n')) fs.writeFileSync('daten.json', neu);
fs.writeFileSync(SYNC, JSON.stringify({ last: st.last, lastSt: st.lastSt }) + '\n');

const msg = (teile.length ? teile.join('; ') + ', über Mein Bereich' : 'Abgleich Mein Bereich ohne Änderung (Kalender bis ' + st.last + ', Stewards bis ' + st.lastSt + ')')
  + (warn.length ? '\n\n' + warn.join('\n') : '');
fs.writeFileSync(msgFile, msg + '\n');
console.log(msg);
