// GFL: holt Kalender-Änderungen der Ligaleitung aus "Mein Bereich" (Supabase) und schreibt sie in daten.json (19.12.2026).
// Läuft über den GitHub-Ablauf .github/workflows/kalender.yml alle 5 Minuten. Kein eigener Zugangsschlüssel nötig:
// gelesen wird über die öffentliche Supabase-Funktion kalender_offen, gespeichert mit dem eingebauten GitHub-Token.
// Merkt sich in kalender-sync.json, bis zu welcher Änderung schon alles übernommen ist.
// Aufruf: node .github/kalender/sync.mjs <Datei für die Commit-Nachricht>
import fs from 'node:fs';
import { anwenden } from './kern.mjs';

const SB = 'https://vrcofsvkwnauopitufbi.supabase.co';
const KEY = 'sb_publishable_zoC5b-PDcL0FT6MnL7FMNw_kNTcREWl'; // öffentlicher Schlüssel, steht auch in site/site.js
const SYNC = 'kalender-sync.json';
const msgFile = process.argv[2] || 'kalender-msg.txt';

let st = { last: 0 };
try { st = JSON.parse(fs.readFileSync(SYNC, 'utf8')); } catch { /* erster Lauf */ }

const r = await fetch(SB + '/rest/v1/rpc/kalender_offen', {
  method: 'POST',
  headers: { apikey: KEY, 'Content-Type': 'application/json' },
  body: JSON.stringify({ p_seit: Number(st.last) || 0 }),
});
if (r.status === 404) { console.log('Supabase-Funktion kalender_offen fehlt noch (SQL nicht ausgeführt), nichts zu tun.'); process.exit(0); }
if (!r.ok) { console.error('Supabase antwortet mit ' + r.status + ': ' + (await r.text()).slice(0, 300)); process.exit(1); }
const rows = await r.json();
if (!Array.isArray(rows) || !rows.length) { console.log('Keine neuen Kalender-Änderungen.'); process.exit(0); }

const daten = JSON.parse(fs.readFileSync('daten.json', 'utf8'));
const res = anwenden(daten, rows);
if (res.n) fs.writeFileSync('daten.json', JSON.stringify(daten, null, 1) + '\n');
fs.writeFileSync(SYNC, JSON.stringify({ last: Math.max(Number(st.last) || 0, res.last) }) + '\n');

const msg = res.n
  ? 'Kalender bearbeitet von ' + res.von.join(', ') + ' (' + res.n + (res.n === 1 ? ' Änderung' : ' Änderungen') + ', über Mein Bereich)'
  : 'Kalender-Abgleich ohne Änderung (bis Eintrag ' + res.last + ')';
fs.writeFileSync(msgFile, msg + '\n');
console.log(msg);
res.warn.forEach(w => console.log('Hinweis: ' + w));
