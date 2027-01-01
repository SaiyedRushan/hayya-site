/*
 * The Ramadan timetable: 30 days of prayer times for the visitor's city, worked out here with the
 * app's settings (prayer-settings.js). Nothing about the visitor is sent or saved.
 */
import { METHODS, asrFor, methodFor, methodName, timesOn } from './prayer-settings.js?v=20270101';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DAYS = 30;
const YEAR = 2027;
const STARTS = [7, 8, 9]; // February. Saudi Arabia's calendar and most forecasts say the 8th.

const regionName = (cc) => { try { return cc ? new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) : ''; } catch { return cc || ''; } };
const visitorTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } })();
const hour12 = (() => { try { const h = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle; return !h || h === 'h12' || h === 'h11'; } catch { return true; } })();
const validTz = (tz) => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } };

const state = {
  place: { lat: 21.4225, lng: 39.8262, cc: 'SA', tz: 'Asia/Riyadh', city: 'Makkah', source: 'fallback' },
  start: 8, method: 'UmmAlQura', asr: 'shafi', methodPicked: false, asrPicked: false,
};
let zones = {};
let cities = null;
let rows = [];

/* ---------- Dates and times ---------- */

const dayOf = (n) => { const d = new Date(Date.UTC(YEAR, 1, state.start + n - 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), utc: d }; };
const dateText = (day, opts) => new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(day.utc);
function clock(t, withHalf = false) {
  if (!Number.isFinite(t?.getTime())) return '–';
  const s = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12, hourCycle: hour12 ? undefined : 'h23', timeZone: state.place.tz }).format(t);
  return withHalf ? s : s.replace(/\s?[AP]M$/, '');
}
const placeName = () => { const { city, cc } = state.place; const c = regionName(cc); return c && c !== city ? `${city}, ${c}` : city; };

/** The moon as it looks that night: a lit shape inside a dark disc. Mirrored south of the equator. */
function moon(n) {
  const phase = Math.min(0.985, Math.max(0.015, (n + 0.6) / 29.53));
  const c = Math.cos(2 * Math.PI * phase);
  const r = 9;
  const waxing = phase < 0.5;
  const rx = Math.abs(c) * r;
  const d = waxing
    ? `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${c > 0 ? 0 : 1} 0 ${-r}Z`
    : `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}A${rx} ${r} 0 0 ${c > 0 ? 1 : 0} 0 ${-r}Z`;
  const flip = state.place.lat < 0 ? ' transform="scale(-1 1)"' : '';
  return `<svg class="moon" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9"/><path d="${d}"${flip}/></svg>`;
}

/* ---------- The table ---------- */

function build() {
  const settings = { method: state.method, asr: state.asr, ramadan: true };
  rows = Array.from({ length: DAYS }, (_, i) => { const day = dayOf(i + 1); return { n: i + 1, day, t: timesOn(state.place, day, settings) }; });
}

function todayNumber(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: state.place.tz }).formatToParts(now).map((x) => [x.type, +x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(YEAR, 1, state.start)) / 864e5) + 1;
}

function render() {
  build();
  const today = todayNumber();
  $('#rows').innerHTML = rows.map(({ n, day, t }) => {
    const note = n === 21 ? '<tr class="split"><td colspan="7">The last ten nights begin at Maghrib on day 20</td></tr>'
      : n === 30 ? '<tr class="split"><td colspan="7">Day 30 is only fasted if the new moon isn’t seen after day 29</td></tr>' : '';
    return `${note}<tr${n === today ? ' class="today" aria-current="date"' : ''}>
      <th scope="row">${moon(n)}<span class="dn">${n}</span><span class="dd">${dateText(day, { weekday: 'short' })} <b>${dateText(day, { day: 'numeric', month: 'short' })}</b>${n === today ? '<em>Today</em>' : ''}</span></th>
      <td class="key">${clock(t.fajr)}</td><td class="sun">${clock(t.sunrise)}</td><td>${clock(t.dhuhr)}</td>
      <td>${clock(t.asr)}</td><td class="key">${clock(t.maghrib)}</td><td>${clock(t.isha)}</td></tr>`;
  }).join('');
  const bad = rows.some(({ t }) => !Number.isFinite(t.fajr.getTime()) || !Number.isFinite(t.maghrib.getTime()));
  $('#far-north').hidden = !bad;

  const first = dateText(rows[0].day, { day: 'numeric', month: 'long' });
  const last = dateText(rows[DAYS - 1].day, { day: 'numeric', month: 'long', year: 'numeric' });
  $$('[data-place]').forEach((el) => { el.textContent = placeName(); });
  $('#range').textContent = `${first} to ${last}`;
  $('#how').textContent = `${methodName(state.method)} method, ${state.asr === 'hanafi' ? 'Hanafi' : 'standard'} Asr${state.method === 'UmmAlQura' ? '. Isha is 2 hours after Maghrib in Ramadan' : ''}. ${hour12 ? 'Fajr and sunrise are AM. Asr, Maghrib and Isha are PM.' : ''}`;
  const why = {
    zone: 'Worked out from your time zone, so it can be several minutes off. Pick your city for exact times.',
    fallback: 'We couldn’t tell where you are, so these are Makkah’s times. Pick your city.',
    gps: 'From your location. It stays on this page.',
    search: '',
  }[state.place.source];
  $('#source').textContent = why;
  $('#source').hidden = !why;
  $('#method').value = state.method;
  $('#asr').value = state.asr;
  $$('input[name="start"]').forEach((el) => { el.checked = +el.value === state.start; });
  document.title = `Ramadan ${YEAR} timetable${state.place.source === 'search' || state.place.source === 'gps' ? ` for ${state.place.city}` : ' for your city'}: suhoor and iftar times`;
  count();
}

/* ---------- The countdown ---------- */

function left(ms) {
  const m = Math.max(1, Math.ceil(ms / 6e4));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}

function count() {
  const now = new Date();
  const n = todayNumber(now);
  const big = $('#count-big');
  const line = $('#count-line');
  if (n < 1) {
    const days = 1 - n;
    big.textContent = days === 1 ? 'Tomorrow' : `${days} days`;
    line.textContent = days === 1 ? 'is the first day of fasting. Tarawih starts tonight.' : `until the first day of fasting, expected on ${dateText(dayOf(1), { weekday: 'long', day: 'numeric', month: 'long' })}`;
  } else if (n <= DAYS) {
    const t = rows[n - 1].t;
    const next = now < t.fajr ? ['until suhoor ends', t.fajr] : now < t.maghrib ? ['until iftar', t.maghrib] : n < DAYS ? ['until suhoor ends', rows[n].t.fajr] : null;
    big.textContent = next ? left(next[1] - now) : `Day ${n}`;
    line.textContent = next ? `${next[0]} at ${clock(next[1], true)} in ${state.place.city}. Today is day ${n}.` : 'The last day of the timetable.';
  } else {
    big.textContent = 'Finished';
    line.textContent = `Ramadan ${YEAR} has ended. Next year’s timetable will be here.`;
  }
}

/* ---------- Choosing a place ---------- */

function usePlace(place) {
  state.place = place;
  if (!state.methodPicked) state.method = methodFor(place.cc);
  if (!state.asrPicked) state.asr = asrFor(place.cc);
  render();
  saveToAddress();
}

const say = (text) => { const p = $('#say'); p.textContent = text; p.hidden = !text; };

$('#city-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = $('#city-q').value.trim();
  const list = $('#results');
  list.innerHTML = '';
  if (q.length < 2) { say('Type at least two letters of your city’s name.'); return; }
  say('Searching…');
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
    if (!r.ok) throw new Error(r.status);
    const found = ((await r.json()).results || []).filter((x) => x.timezone && validTz(x.timezone));
    if (!found.length) { say(`No city called “${q}” was found. Check the spelling, or try a bigger city nearby.`); return; }
    say('');
    for (const x of found) {
      const b = document.createElement('button');
      b.type = 'button';
      b.append(Object.assign(document.createElement('span'), { textContent: x.name }), Object.assign(document.createElement('small'), { textContent: [x.admin1, x.country].filter(Boolean).join(', ') }));
      b.addEventListener('click', () => {
        list.innerHTML = '';
        $('#city-q').value = '';
        usePlace({ lat: x.latitude, lng: x.longitude, cc: (x.country_code || '').toUpperCase(), tz: x.timezone, city: x.name, source: 'search' });
        say(`Showing ${placeName()}.`);
        $('#timetable').focus({ preventScroll: true });
      });
      const li = document.createElement('li');
      li.append(b);
      list.append(li);
    }
  } catch { say('The city search didn’t answer. Check your connection and try again, or use your location.'); }
});

async function nearestCity(lat, lng) {
  cities ||= await (await fetch('data/cities.json')).json();
  const k = Math.cos((lat * Math.PI) / 180);
  let best = null;
  let at = Infinity;
  for (const c of cities) {
    const a = c[1] - lat;
    const b = (((c[2] - lng + 540) % 360) - 180) * k;
    if (a * a + b * b < at) { at = a * a + b * b; best = c; }
  }
  return best && { name: best[0], cc: best[3], km: Math.sqrt(at) * 111.2 };
}

$('#locate').addEventListener('click', () => {
  if (!navigator.geolocation) { say('This browser can’t share a location. Search for your city instead.'); return; }
  say('Finding your location…');
  navigator.geolocation.getCurrentPosition(async ({ coords: { latitude: lat, longitude: lng } }) => {
    const near = await nearestCity(lat, lng).catch(() => null);
    usePlace({ lat, lng, cc: near?.cc || zones[visitorTz]?.[2] || '', tz: visitorTz, city: near ? (near.km > 25 ? `Near ${near.name}` : near.name) : 'Your location', source: 'gps' });
    say(`Showing ${placeName()}.`);
  }, () => say('Your browser didn’t share your location. Allow it in the address bar, or search for your city.'), { timeout: 15000, maximumAge: 6e5 });
});

/* ---------- Settings, printing and sharing ---------- */

$('#method').innerHTML = METHODS.map(([id, name]) => `<option value="${id}">${name}</option>`).join('');
$('#method').addEventListener('change', (e) => { state.method = e.target.value; state.methodPicked = true; render(); saveToAddress(); });
$('#asr').addEventListener('change', (e) => { state.asr = e.target.value; state.asrPicked = true; render(); saveToAddress(); });
$$('input[name="start"]').forEach((el) => el.addEventListener('change', () => { state.start = +el.value; render(); saveToAddress(); }));
$('#print').addEventListener('click', () => window.print());

/** The address that opens this same timetable. A location from the browser is rounded to about 10 km. */
function link() {
  const { lat, lng, cc, tz, city, source } = state.place;
  const dp = source === 'gps' ? 1 : 3;
  const q = new URLSearchParams({ city, cc, lat: lat.toFixed(dp), lng: lng.toFixed(dp), tz, start: state.start, method: state.method, asr: state.asr });
  return `${location.origin}${location.pathname}?${q}`;
}
// Only a searched city goes in the address bar by itself. Someone's own location never does.
function saveToAddress() { history.replaceState(null, '', state.place.source === 'search' ? link() : location.pathname); }

$('#copy').addEventListener('click', async (e) => {
  const text = $('span', e.currentTarget);
  try { await navigator.clipboard.writeText(link()); text.textContent = 'Link copied'; }
  catch { text.textContent = 'Copy it from the address bar'; history.replaceState(null, '', link()); }
  setTimeout(() => { text.textContent = 'Copy a link to this timetable'; }, 2500);
});

function fromAddress() {
  const q = new URLSearchParams(location.search);
  const lat = parseFloat(q.get('lat'));
  const lng = parseFloat(q.get('lng'));
  const tz = q.get('tz');
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || !tz || !validTz(tz)) return false;
  const cc = /^[A-Z]{2}$/.test(q.get('cc') || '') ? q.get('cc') : '';
  state.place = { lat, lng, cc, tz, city: (q.get('city') || 'Your city').slice(0, 60), source: 'search' };
  state.start = STARTS.includes(+q.get('start')) ? +q.get('start') : 8;
  state.method = METHODS.some((m) => m[0] === q.get('method')) ? q.get('method') : methodFor(cc);
  state.asr = ['shafi', 'hanafi'].includes(q.get('asr')) ? q.get('asr') : asrFor(cc);
  state.methodPicked = state.method !== methodFor(cc);
  state.asrPicked = state.asr !== asrFor(cc);
  return true;
}

try { zones = await (await fetch('data/zones.json')).json(); } catch { /* Makkah stays */ }
if (!fromAddress()) {
  const z = zones[visitorTz];
  if (z) state.place = { lat: z[0], lng: z[1], cc: z[2], tz: visitorTz, city: visitorTz.split('/').pop().replace(/_/g, ' '), source: 'zone' };
  state.method = methodFor(state.place.cc);
  state.asr = asrFor(state.place.cc);
}
render();
setInterval(() => { if (todayNumber() >= 1) count(); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
