// Writes the parts of ramadan-timetable.html that are in the page before any script runs: the 30
// dates, and the first day's suhoor and iftar in big cities.  node tools/build-ramadan.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { asrFor, methodFor, timesOn } from '../prayer-settings.js';

const CITIES = [
  ['Makkah', 'SA', 21.4225, 39.8262, 'Asia/Riyadh'], ['London', 'GB', 51.5074, -0.1278, 'Europe/London'],
  ['Birmingham', 'GB', 52.4862, -1.8904, 'Europe/London'], ['New York', 'US', 40.7128, -74.006, 'America/New_York'],
  ['Chicago', 'US', 41.8781, -87.6298, 'America/Chicago'], ['Houston', 'US', 29.7604, -95.3698, 'America/Chicago'],
  ['Toronto', 'CA', 43.6532, -79.3832, 'America/Toronto'], ['Dubai', 'AE', 25.2048, 55.2708, 'Asia/Dubai'],
  ['Karachi', 'PK', 24.8607, 67.0011, 'Asia/Karachi'], ['Delhi', 'IN', 28.6139, 77.209, 'Asia/Kolkata'],
  ['Kuala Lumpur', 'MY', 3.139, 101.6869, 'Asia/Kuala_Lumpur'], ['Sydney', 'AU', -33.8688, 151.2093, 'Australia/Sydney'],
];
const clock = (t, timeZone) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone }).format(t).replace(/\u202f/g, ' ');
const cityRows = CITIES.map(([city, cc, lat, lng, tz]) => {
  const t = timesOn({ lat, lng }, { y: 2027, m: 2, d: 8 }, { method: methodFor(cc), asr: asrFor(cc), ramadan: true });
  const mins = Math.round((t.maghrib - t.fajr) / 6e4);
  return `          <tr><th scope="row">${city}</th><td>${clock(t.fajr, tz)}</td><td>${clock(t.maghrib, tz)}</td><td>${Math.floor(mins / 60)} h ${mins % 60} min</td></tr>`;
}).join('\n');
const dayRows = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(Date.UTC(2027, 1, 8 + i));
  const f = (o) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(d);
  return `              <tr><th scope="row"><svg class="moon" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9"/></svg><span class="dn">${i + 1}</span><span class="dd">${f({ weekday: 'short' })} <b>${f({ day: 'numeric', month: 'short' })}</b></span></th><td class="key">–</td><td class="sun">–</td><td>–</td><td>–</td><td class="key">–</td><td>–</td></tr>`;
}).join('\n');
const file = new URL('../ramadan-timetable.html', import.meta.url);
let s = readFileSync(file, 'utf8');
const put = (name, rows) => { s = s.replace(new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`), `$1\n${rows}\n$2`); };
put('days', dayRows);
put('cities', cityRows);
writeFileSync(file, s);
console.log(cityRows.replace(/<[^>]+>/g, ' ').replace(/ +/g, ' '));
