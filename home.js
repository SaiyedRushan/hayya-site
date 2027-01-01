/*
 * The home page's moving parts. No framework and no build step: one module,
 * loaded after the page, that adds each piece where its markup exists.
 *
 * Prayer times use adhan-js 4.4.4, the version the app calculates with, and the
 * same per-country defaults (methodByCountry and madhabByCountry in the app),
 * so the phone on this page shows what Hayya would show.
 */
import { audio } from './sections.js?v=20261230';
import { cannons, confetti } from './confetti.js?v=20270101';
import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla, SunnahTimes } from './assets/vendor/adhan.esm.min.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const live = (key) => $$(`[data-live="${key}"]`);
const setLive = (key, text) => live(key).forEach((el) => { if (el.textContent !== text) el.textContent = text; });

/* ---------- Links to sections that moved to pages of their own ---------- */

const MOVED = { '#new': 'whats-new.html', '#quran-and-focus': 'features.html#quran-and-focus', '#ringtones': 'features.html#ringtones', '#lantern': 'features.html#lantern' };
if (Object.hasOwn(MOVED, location.hash)) location.replace(MOVED[location.hash]);
else if (location.hash.startsWith('#dua-')) location.replace(`duas.html${location.hash}`); // one duʿā

/* ---------- Nav colour over the hero ---------- */

const nav = $('#nav');
const hero = $('.hero');
if (nav && hero) {
  new IntersectionObserver(([e]) => nav.classList.toggle('on-dark', e.isIntersecting), { rootMargin: '-64px 0px 0px 0px' }).observe(hero);
}

/* ---------- Hero video ---------- */

const video = $('#promo');
if (video) {
  const soundBtn = $('#promo-sound');
  const playBtn = $('#promo-play');
  const setPlayBtn = () => {
    const paused = video.paused;
    playBtn.setAttribute('aria-pressed', String(paused));
    playBtn.querySelector('use').setAttribute('href', paused ? '#i-play' : '#i-pause');
    playBtn.querySelector('span').textContent = paused ? 'Play' : 'Pause';
  };
  // Reduced motion: the poster stays until the visitor presses Play.
  if (reduceMotion) { video.removeAttribute('autoplay'); video.pause(); }
  video.addEventListener('play', setPlayBtn);
  video.addEventListener('pause', setPlayBtn);
  setPlayBtn();
  soundBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted) { audio.stop(); video.play().catch(() => {}); }
    soundBtn.setAttribute('aria-pressed', String(!video.muted));
    soundBtn.querySelector('use').setAttribute('href', video.muted ? '#i-sound-off' : '#i-sound-on');
    soundBtn.querySelector('span').textContent = video.muted ? 'Turn sound on' : 'Turn sound off';
  });
  playBtn.addEventListener('click', () => (video.paused ? video.play() : video.pause()));

  // A slight tilt that follows the pointer, on screens with one.
  const card = $('.video-card');
  if (!reduceMotion && matchMedia('(hover: hover) and (min-width: 1021px)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', `${(-6 + x * 10).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${(3 - y * 8).toFixed(2)}deg`);
    });
  }
}

/* ---------- Prayer times ---------- */

const METHODS = [
  ['Egyptian', 'Egyptian General Authority'],
  ['MuslimWorldLeague', 'Muslim World League'],
  ['UmmAlQura', 'Umm al-Qura (Makkah)'],
  ['Karachi', 'University of Karachi'],
  ['NorthAmerica', 'ISNA (North America)'],
  ['Dubai', 'Dubai'],
  ['Kuwait', 'Kuwait'],
  ['Qatar', 'Qatar'],
  ['Singapore', 'Singapore'],
  ['Turkey', 'Turkey (Diyanet)'],
  ['Tehran', 'Tehran'],
  ['MoonsightingCommittee', 'Moonsighting Committee'],
];
const METHOD_BY_COUNTRY = {
  SA: 'UmmAlQura', YE: 'UmmAlQura', BH: 'UmmAlQura', OM: 'UmmAlQura', AE: 'Dubai', KW: 'Kuwait', QA: 'Qatar',
  EG: 'Egyptian', SD: 'Egyptian', LY: 'Egyptian', MA: 'Egyptian', SY: 'Egyptian', LB: 'Egyptian', JO: 'Egyptian', PS: 'Egyptian', IL: 'Egyptian',
  PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi', LK: 'Karachi', NP: 'Karachi', MV: 'Karachi',
  SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', BN: 'Singapore',
  TR: 'Turkey', IR: 'Tehran', AZ: 'Tehran',
  US: 'NorthAmerica', CA: 'NorthAmerica', MX: 'NorthAmerica', PR: 'NorthAmerica',
};
const HANAFI_COUNTRIES = new Set(['PK', 'IN', 'BD', 'AF', 'NP', 'TR', 'UZ', 'KZ', 'TJ', 'TM', 'KG', 'AL', 'XK', 'BA', 'MK', 'ME', 'RS', 'BG']);
const HIJRI_MONTHS = ['Muḥarram', 'Ṣafar', 'Rabīʿ al-Awwal', 'Rabīʿ al-Thānī', 'Jumādā al-Ūlā', 'Jumādā al-Thāniya', 'Rajab', 'Shaʿbān', 'Ramaḍān', 'Shawwāl', 'Dhū al-Qaʿda', 'Dhū al-Ḥijja'];
const ORDER = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const ARABIC = { Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء', Jumuah: 'الجمعة', LastThird: 'الثلث الأخير' };
const MAKKAH = { lat: 21.4225, lng: 39.8262, cc: 'SA', tz: 'Asia/Riyadh', city: 'Makkah' };

const visitorTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } })();
const hour12 = (() => {
  try {
    const hc = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle;
    return hc ? hc === 'h12' || hc === 'h11' : true;
  } catch { return true; }
})();
const regionName = (() => {
  try { const dn = new Intl.DisplayNames(['en'], { type: 'region' }); return (cc) => (cc ? dn.of(cc) : ''); } catch { return (cc) => cc || ''; }
})();

const place = {
  lat: MAKKAH.lat, lng: MAKKAH.lng, cc: MAKKAH.cc, tz: MAKKAH.tz,
  city: MAKKAH.city, country: regionName(MAKKAH.cc), source: 'fallback',
  method: 'UmmAlQura', madhab: 'shafi', methodTouched: false, madhabTouched: false,
};
const marks = {}; // 'YYYY-MM-DD:Asr' -> 1 prayed, 2 prayed late
let zones = {}; // time zone -> [lat, lng, country], from data/zones.json
let day = null; // today's computed times for the current place

const fmt = (() => {
  const cache = new Map();
  return (opts) => {
    const key = JSON.stringify(opts) + place.tz;
    if (!cache.has(key)) cache.set(key, new Intl.DateTimeFormat('en-US', { ...opts, timeZone: place.tz }));
    return cache.get(key);
  };
})();
const clock = (d) => fmt({ hour: 'numeric', minute: '2-digit', hour12 }).format(d);

/** The place's own calendar date, as numbers, for a moment. */
function localParts(d) {
  const parts = Object.fromEntries(fmt({ year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' }).formatToParts(d).map((p) => [p.type, p.value]));
  return { y: +parts.year, m: +parts.month, d: +parts.day, weekday: parts.weekday };
}

function params() {
  const p = (CalculationMethod[place.method] || CalculationMethod.MuslimWorldLeague)();
  p.madhab = place.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return p;
}

function timesOn(offsetDays, now = new Date()) {
  const { y, m, d } = localParts(new Date(now.getTime() + offsetDays * 864e5));
  const pt = new PrayerTimes(new Coordinates(place.lat, place.lng), new Date(y, m - 1, d), params());
  return { pt, key: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}

function computeDay(now = new Date()) {
  const today = timesOn(0, now);
  const yesterday = timesOn(-1, now);
  const tomorrow = timesOn(1, now);
  const friday = localParts(now).weekday === 'Fri';
  return { today, yesterday, tomorrow, friday, sunnah: new SunnahTimes(today.pt) };
}

function nextPrayer(now) {
  const t = day.today.pt;
  for (let i = 0; i < ORDER.length; i++) {
    const name = ORDER[i];
    const at = t[name.toLowerCase()];
    if (at > now) {
      const start = i === 0 ? day.yesterday.pt.isha : t[ORDER[i - 1].toLowerCase()];
      return { name, at, start };
    }
  }
  return { name: 'Fajr', at: day.tomorrow.pt.fajr, start: t.isha, tomorrow: true };
}

const label = (name) => (name === 'Dhuhr' && day?.friday ? 'Jumuʿah' : name);
const arabicFor = (name) => (name === 'Dhuhr' && day?.friday ? ARABIC.Jumuah : ARABIC[name]);

function countdown(secs) {
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`;
}

function hijri(d) {
  for (const cal of ['islamic-umalqura', 'islamic-civil']) {
    try {
      const f = new Intl.DateTimeFormat(`en-u-ca-${cal}-nu-latn`, { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: place.tz });
      const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
      const month = HIJRI_MONTHS[+p.month - 1];
      if (month && p.day && p.year) return `${+p.day} ${month} ${parseInt(p.year, 10)}`;
    } catch { /* try the next calendar */ }
  }
  return '';
}

/* The home screen's list of prayers */

const list = $('#prayer-list');

function renderList(now = new Date()) {
  if (!list || !day) return;
  const t = day.today.pt;
  const next = nextPrayer(now);
  const rows = [
    { name: 'Fajr', at: t.fajr },
    { name: 'Sunrise', at: t.sunrise, minor: true },
    { name: 'Dhuhr', at: t.dhuhr },
    { name: 'Asr', at: t.asr },
    { name: 'Maghrib', at: t.maghrib },
    { name: 'Isha', at: t.isha },
    { name: 'LastThird', at: day.sunnah.lastThirdOfTheNight, minor: true },
  ];
  list.innerHTML = '';
  for (const row of rows) {
    const li = document.createElement('li');
    const shown = row.name === 'LastThird' ? 'Last third' : label(row.name);
    const el = document.createElement(row.minor ? 'div' : 'button');
    el.className = 'prow';
    if (row.minor) el.classList.add('minor');
    else {
      el.type = 'button';
      el.dataset.prayer = row.name;
      const state = marks[`${day.today.key}:${row.name}`] || 0;
      if (state === 1) el.classList.add('done');
      if (state === 2) el.classList.add('late');
      if (row.at < now) el.classList.add('past');
      if (!next.tomorrow && next.name === row.name) el.classList.add('current');
      el.setAttribute('aria-label', `${shown} at ${clock(row.at)}. ${['Not marked', 'Marked as prayed', 'Marked as prayed late'][state]}. Tap to change.`);
    }
    el.innerHTML = `
      <span class="mark">${row.minor ? '' : '<svg aria-hidden="true"><use href="#i-check"/></svg>'}</span>
      <span class="pname">${shown} <span class="ar" lang="ar">${arabicFor(row.name)}</span></span>
      ${!row.minor && marks[`${day.today.key}:${row.name}`] === 2 ? '<span class="ptag">late</span>' : ''}
      <span class="ptime">${clock(row.at)}</span>`;
    li.append(el);
    list.append(li);
  }
}

list?.addEventListener('click', (e) => {
  const row = e.target.closest('button.prow');
  if (!row || !day) return;
  const key = `${day.today.key}:${row.dataset.prayer}`;
  marks[key] = ((marks[key] || 0) + 1) % 3;
  renderList();
  const fresh = list.querySelector(`[data-prayer="${row.dataset.prayer}"]`);
  if (marks[key]) fresh?.classList.add('pop');
  fresh?.focus();
});

/* Everything that changes once a second */

function tick() {
  if (!day) return;
  const now = new Date();
  const { y, m, d } = localParts(now);
  if (day.today.key !== `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`) {
    refresh();
    return;
  }
  const next = nextPrayer(now);
  const secs = (next.at - now) / 1000;
  const span = next.at - next.start;
  const pct = span > 0 ? Math.min(100, Math.max(4, ((now - next.start) / span) * 100)) : 100;
  // A phone's status bar shows the time without AM or PM.
  setLive('clock', clock(now).replace(/\s?[AP]M$/, ''));
  setLive('next-name', label(next.name));
  setLive('next-ar', arabicFor(next.name));
  setLive('next-time', clock(next.at));
  setLive('next-in', `in ${countdown(secs)}`);
  setLive('ring-prayer', label(next.name));
  setLive('next-line', `${label(next.name)} at ${clock(next.at)} · in ${countdown(secs)}`);
  live('next-bar').forEach((el) => { el.style.width = `${pct.toFixed(1)}%`; });
  // A prayer just came in: move the gold border along and dim the passed row.
  if (secs <= 0 || list?.querySelector('.current')?.dataset.prayer !== (next.tomorrow ? undefined : next.name)) renderList(now);
}

function refresh() {
  day = computeDay();
  const now = new Date();
  setLive('place-short', place.city);
  setLive('place', place.country && place.country !== place.city ? `${place.city}, ${place.country}` : place.city);
  setLive('hijri', hijri(now));
  setLive('date', `${fmt({ weekday: 'long' }).format(now)}\n${fmt({ month: 'long', day: 'numeric' }).format(now)}`);
  const sources = {
    zone: 'Worked out from your time zone, so it may be a few minutes off. For exact times, use your location.',
    gps: 'From your exact location. It stays on this page: the city name is looked up here, not sent anywhere.',
    search: 'From your city search.',
    fallback: 'Your time zone wasn\'t recognised, so these are Makkah\'s times. Use your location or search for your city.',
  };
  setLive('place-source', sources[place.source]);
  const methodName = METHODS.find(([id]) => id === place.method)?.[1] ?? place.method;
  setLive('method-note', place.methodTouched
    ? `Using ${methodName}.`
    : `${methodName} is the usual method in ${regionName(place.cc) || 'this country'}. Change it if your masjid uses another.`);

  const qibla = Qibla(new Coordinates(place.lat, place.lng));
  const grid = $('#today-grid');
  if (grid) {
    grid.innerHTML = `
      <div><dt>Hijri date</dt><dd>${hijri(now) || 'Not shown in this browser'}</dd></div>
      <div><dt>Sunrise</dt><dd>${clock(day.today.pt.sunrise)}</dd></div>
      <div><dt>Last third of the night</dt><dd>${clock(day.sunnah.lastThirdOfTheNight)}</dd></div>
      <div><dt>Qibla</dt><dd><span class="qibla-dial" aria-hidden="true"><i style="transform:rotate(${qibla.toFixed(1)}deg)"></i></span>${Math.round(qibla)}° from north</dd></div>`;
  }
  renderList(now);
  tick();
  $('.chip-next')?.removeAttribute('hidden');
  const chipK = $('.chip-next .chip-k');
  if (chipK) chipK.textContent = place.source === 'gps' || place.source === 'zone' ? 'Next prayer near you' : `Next prayer in ${place.city}`;
}

function applyCountryDefaults() {
  if (!place.methodTouched) place.method = METHOD_BY_COUNTRY[place.cc] || 'MuslimWorldLeague';
  if (!place.madhabTouched) place.madhab = HANAFI_COUNTRIES.has(place.cc) ? 'hanafi' : 'shafi';
  const m = $('#method'); if (m) m.value = place.method;
  const a = $('#madhab'); if (a) a.value = place.madhab;
}

async function startLiveTimes() {
  const methodSel = $('#method');
  if (methodSel) {
    methodSel.innerHTML = METHODS.map(([id, name]) => `<option value="${id}">${name}</option>`).join('');
    methodSel.addEventListener('change', () => { place.method = methodSel.value; place.methodTouched = true; refresh(); });
    $('#madhab').addEventListener('change', (e) => { place.madhab = e.target.value; place.madhabTouched = true; refresh(); });
  }
  try {
    zones = await (await fetch('data/zones.json')).json();
    const z = zones[visitorTz];
    if (z) {
      const parts = visitorTz.split('/');
      Object.assign(place, {
        lat: z[0], lng: z[1], cc: z[2], tz: visitorTz, source: 'zone',
        city: parts[parts.length - 1].replace(/_/g, ' '), country: regionName(z[2]),
      });
    }
  } catch { /* keep Makkah */ }
  applyCountryDefaults();
  refresh();
  setInterval(tick, 1000);
}

/* Exact location and city search */

// The visitor's city, found on this page: the nearest of GeoNames' towns of
// 15,000 people or more (data/cities.json). Fetched only when this button is
// pressed, so a location never has to be sent anywhere to be named.
let cities = null;
async function nearestCity(lat, lng) {
  cities ||= await (await fetch('data/cities.json')).json();
  const k = Math.cos((lat * Math.PI) / 180);
  let best = null;
  let bestD = Infinity;
  for (const c of cities) {
    const dLat = c[1] - lat;
    const dLng = (((c[2] - lng + 540) % 360) - 180) * k;
    const d = dLat * dLat + dLng * dLng;
    if (d < bestD) { bestD = d; best = c; }
  }
  return best && { name: best[0], cc: best[3], km: Math.sqrt(bestD) * 111.2 };
}

$('#locate')?.addEventListener('click', (e) => {
  const btn = e.currentTarget;
  const text = btn.querySelector('span');
  if (!navigator.geolocation) { setLive('place-source', 'This browser can\'t share a location. Search for your city instead.'); return; }
  btn.setAttribute('aria-busy', 'true');
  text.textContent = 'Finding your location…';
  const done = () => { btn.removeAttribute('aria-busy'); text.textContent = 'Use my exact location'; };
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude: lat, longitude: lng } = pos.coords;
    let near = null;
    try { near = await nearestCity(lat, lng); } catch { /* times still work without a name */ }
    done();
    Object.assign(place, {
      lat, lng, tz: visitorTz, source: 'gps',
      // Within 25 km it's your city; further out, the nearest town is a landmark, not an address.
      city: near ? (near.km > 25 ? `Near ${near.name}` : near.name) : 'Your location',
      country: near ? regionName(near.cc) : '',
      cc: near?.cc || zones[visitorTz]?.[2] || place.cc,
    });
    applyCountryDefaults();
    refresh();
  }, () => {
    done();
    setLive('place-source', 'Your browser didn\'t share your location. You can allow it in the address bar, or search for your city below.');
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
});

const cityForm = $('#city-form');
const results = $('#city-results');
cityForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = $('#city-q').value.trim();
  if (q.length < 2) { results.innerHTML = '<li class="msg">Type at least two letters of the city\'s name.</li>'; return; }
  results.innerHTML = '<li class="msg">Searching…</li>';
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    const found = data.results || [];
    if (!found.length) {
      results.innerHTML = `<li class="msg">No city called “${q.replace(/[<>&"]/g, '')}” was found. Check the spelling, or try a larger city nearby.</li>`;
      return;
    }
    results.innerHTML = '';
    for (const r of found) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      const where = [r.admin1, r.country].filter(Boolean).join(', ');
      b.innerHTML = `<span></span><small></small>`;
      b.firstChild.textContent = r.name;
      b.lastChild.textContent = where;
      b.addEventListener('click', () => {
        Object.assign(place, {
          lat: r.latitude, lng: r.longitude, cc: (r.country_code || '').toUpperCase(), tz: r.timezone || visitorTz,
          source: 'search', city: r.name, country: r.country || regionName(r.country_code),
        });
        applyCountryDefaults();
        results.innerHTML = '';
        $('#city-q').value = '';
        refresh();
      });
      li.append(b);
      results.append(li);
    }
  } catch {
    results.innerHTML = '<li class="msg">The city search couldn\'t be reached. Check your connection and try again, or use your exact location.</li>';
  }
});

/* ---------- The phone's call screen ---------- */

const screens = { home: $('#screen-home'), call: $('#screen-call'), after: $('#screen-after') };
const ringBtn = $('#ring');
let hangUpTimer = null;
let callFor = null;

function show(name) {
  for (const [k, el] of Object.entries(screens)) el?.classList.toggle('is-on', k === name);
}

function setRingBtn(ringing) {
  if (!ringBtn) return;
  ringBtn.classList.toggle('is-ringing', ringing);
  ringBtn.querySelector('span').innerHTML = ringing
    ? 'Stop the preview call'
    : 'Preview the call for <span data-live="ring-prayer"></span>';
  if (!ringing && day) setLive('ring-prayer', label(nextPrayer(new Date()).name));
}

function endCall() {
  clearTimeout(hangUpTimer);
  if (audio.current === 'phone') audio.stop();
  setRingBtn(false);
}

function after(html) {
  endCall();
  $('.after-inner', screens.after).innerHTML = html;
  show('after');
  $('.after-inner button', screens.after)?.focus({ preventScroll: true });
}

const backBtn = '<button type="button" class="after-btn ghost" data-after="home">Back to the home screen</button>';

function startCall() {
  if (!day) return;
  const next = nextPrayer(new Date());
  callFor = next;
  setLive('call-prayer', label(next.name));
  setLive('call-time', clock(next.at));
  show('call');
  setRingBtn(true);
  video && !video.muted && $('#promo-sound').click();
  audio.play('phone', { loop: true, stopped: () => setRingBtn(false) });
  // Like the real thing, an unanswered call hangs up after a while.
  hangUpTimer = setTimeout(() => after(`
    <div class="after-badge warn"><svg aria-hidden="true"><use href="#i-call"/></svg></div>
    <h3>Missed call: ${label(callFor.name)}</h3>
    <p>In the app it hangs up like this, then calls again a few minutes later, until you answer or the time for ${label(callFor.name)} ends.</p>
    ${backBtn}`), 30000);
}

ringBtn?.addEventListener('click', () => {
  if (ringBtn.classList.contains('is-ringing')) { endCall(); show('home'); return; }
  startCall();
});

screens.call?.addEventListener('click', (e) => {
  const action = e.target.closest('[data-call]')?.dataset.call;
  if (!action) return;
  const name = label(callFor.name);
  if (action === 'answer') {
    after(`
      <div class="after-badge"><svg aria-hidden="true"><use href="#i-check"/></svg></div>
      <h3>You answered ${name}</h3>
      <p>In the app, this logs ${name} as prayed and adds to your streak. Then you can play the full adhan while you make wudu.</p>
      ${backBtn}`);
  } else if (action === 'snooze') {
    after(`
      <div class="after-badge gold"><svg aria-hidden="true"><use href="#i-call"/></svg></div>
      <h3>Hayya will call again in 10 minutes</h3>
      <p>You can snooze once for each prayer. The next time ${name} calls, the button is gone.</p>
      ${backBtn}`);
  } else if (action === 'decline') {
    after(`
      <div class="after-badge warn"><svg aria-hidden="true"><use href="#i-call"/></svg></div>
      <h3>Why are you declining ${name}?</h3>
      <p>Pick a reason. Hayya keeps it, and you can read it later.</p>
      <div class="after-chips">
        <button type="button" data-reason="In a meeting">In a meeting</button>
        <button type="button" data-reason="Driving">Driving</button>
        <button type="button" data-reason="At the gym or outside">At the gym or outside</button>
      </div>
      <button type="button" class="after-btn primary" data-after="later">Call me back in 20 minutes</button>
      ${backBtn}`);
  }
});

screens.after?.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn || !callFor) return;
  const name = label(callFor.name);
  if (btn.dataset.after === 'home') { show('home'); ringBtn?.focus({ preventScroll: true }); return; }
  if (btn.dataset.after === 'later') {
    after(`
      <div class="after-badge gold"><svg aria-hidden="true"><use href="#i-call"/></svg></div>
      <h3>Hayya will call again at ${clock(new Date(Date.now() + 20 * 60000))}</h3>
      <p>That's 20 minutes from now. In the app you can pick 20, 30, 40 or 60 minutes, as long as it's still inside ${name}'s time.</p>
      ${backBtn}`);
    return;
  }
  if (btn.dataset.reason) {
    after(`
      <div class="after-badge warn"><svg aria-hidden="true"><use href="#i-check"/></svg></div>
      <h3>Saved: “${btn.dataset.reason}”</h3>
      <p>In the app, ${name} is logged as declined with this reason, your streak starts again, and you can read the reason later in your history.</p>
      ${backBtn}`);
  }
});

/* ---------- How it works: the phone follows the step you're reading ---------- */

const storyImgs = $$('.story-frame img');
if (storyImgs.length) {
  const steps = $$('.story-step');
  const stepObs = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const i = +e.target.dataset.step;
      steps.forEach((s) => s.classList.toggle('is-on', s === e.target));
      storyImgs.forEach((img, j) => img.classList.toggle('is-on', j === i));
    }
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => stepObs.observe(s));
}

/* ---------- Watch screen tabs ---------- */

function swapImage(img, src, alt) {
  const next = new Image();
  next.src = src;
  (next.decode ? next.decode() : Promise.resolve()).catch(() => {}).then(() => {
    img.src = src;
    img.alt = alt;
    img.classList.remove('swap-in');
    void img.offsetWidth;
    img.classList.add('swap-in');
  });
}

// data-tabs="aw" drives #aw-img, "wear" #wear-img, "tv" #tv-img (and #tv-cap,
// the line under the TV that says what the chosen screen does).
for (const group of $$('[data-tabs]')) {
  const img = $(`#${group.dataset.tabs}-img`);
  const cap = $(`#${group.dataset.tabs}-cap`);
  if (!img) continue;
  const tabs = $$('button', group);
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      swapImage(img, tab.dataset.src, tab.dataset.alt);
      if (cap && tab.dataset.cap) cap.textContent = tab.dataset.cap;
    });
    tab.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      const to = tabs[(i + step + tabs.length) % tabs.length];
      to.focus();
      to.click();
    });
  });
}

/* ---------- Wear OS face picker ---------- */

const FACE_STYLES = [['classic', 'Classic'], ['analog', 'Analog'], ['arabic', 'Arabic numerals'], ['star', 'Eight-pointed star'], ['digital', 'Digital']];
const FACE_EVERY = 3000; // how long each style stays before the next one shows by itself
const FACE_COLOURS = [
  ['green', 'Hayya green', '#123A2C'], ['emerald', 'Emerald', '#2F8A57'], ['amoled', 'AMOLED black', '#000000'],
  ['charcoal', 'Charcoal', '#2A2C2E'], ['navy', 'Navy', '#24446F'], ['slate', 'Slate', '#4C5C6B'],
  ['teal', 'Teal', '#1F7275'], ['burgundy', 'Burgundy', '#6E2236'], ['plum', 'Plum', '#5C2B67'],
  ['mocha', 'Mocha', '#6D4B33'], ['cream', 'Cream', '#F6F1E6'], ['silver', 'Silver', '#F0F0F0'],
];
const face = { style: 'classic', colour: 'green', aod: false };
const faceImg = $('#face-img');
if (faceImg) {
  const stylesEl = $('#face-styles');
  const coloursEl = $('#face-colours');
  stylesEl.innerHTML = FACE_STYLES.map(([id, name]) => `<button type="button" data-style="${id}" aria-pressed="${id === face.style}">${name}</button>`).join('');
  coloursEl.innerHTML = FACE_COLOURS.map(([id, name, hex]) => `<button type="button" data-colour="${id}" aria-pressed="${id === face.colour}" aria-label="${name}" title="${name}" style="background:${hex}"></button>`).join('');
  const fileFor = (style) => `watch/faces/${style}-${face.aod ? 'always-on' : face.colour}.webp`;

  // The new face shows under the old one while the old one fades, so the dial never blinks.
  let asked = 0;
  const showFace = async (src, alt, ms) => {
    const mine = ++asked;
    const next = new Image();
    next.src = src;
    await next.decode().catch(() => {});
    if (mine !== asked) return; // another one was picked while this loaded
    const old = faceImg.cloneNode();
    old.removeAttribute('id');
    old.alt = '';
    faceImg.after(old);
    faceImg.src = src;
    faceImg.alt = alt;
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease', fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
  };
  const updateFace = (ms = 220) => {
    const styleName = FACE_STYLES.find(([id]) => id === face.style)[1];
    const colourName = FACE_COLOURS.find(([id]) => id === face.colour)[1];
    $$('button', stylesEl).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === face.style)));
    $$('button', coloursEl).forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.colour === face.colour)); b.disabled = face.aod; });
    $('#face-colour-name').textContent = face.aod ? 'not used on the always-on screen' : colourName;
    return showFace(fileFor(face.style), face.aod
      ? `The Hayya watch face, ${styleName} style, on the dimmed always-on screen`
      : `The Hayya watch face, ${styleName} style in ${colourName}`, ms);
  };

  // The styles change by themselves until one is picked or the button is pressed.
  // They wait while the watch is off screen, the tab is hidden, or the pointer or
  // the keyboard is on the controls. With Reduce Motion on they wait for the button.
  const playBtn = $('#face-play');
  const holds = new Set(['away']);
  let playing = !reduceMotion;
  let timer = 0;
  const nextStyle = () => FACE_STYLES[(FACE_STYLES.findIndex(([id]) => id === face.style) + 1) % FACE_STYLES.length][0];
  const schedule = () => {
    clearTimeout(timer);
    if (!playing || holds.size) return;
    new Image().src = fileFor(nextStyle());
    timer = setTimeout(async () => {
      face.style = nextStyle();
      await updateFace(600);
      schedule();
    }, FACE_EVERY);
  };
  const hold = (why, on) => { if (on === holds.has(why)) return; if (on) holds.add(why); else holds.delete(why); schedule(); };
  const setPlaying = (on) => {
    playing = on;
    playBtn.innerHTML = `<svg aria-hidden="true"><use href="#i-${on ? 'pause' : 'play'}"/></svg><span>${on ? 'Stop changing the style' : 'Show each style in turn'}</span>`;
    schedule();
  };
  setPlaying(playing);
  playBtn.hidden = false;
  playBtn.addEventListener('click', () => setPlaying(!playing));
  new IntersectionObserver(([e]) => hold('away', !e.isIntersecting), { threshold: 0.5 }).observe(faceImg);
  document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));
  const controls = $('.face-controls');
  controls.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold('pointer', true); });
  controls.addEventListener('pointerleave', () => hold('pointer', false));
  controls.addEventListener('focusin', () => { if (controls.matches(':has(:focus-visible)')) hold('focus', true); });
  controls.addEventListener('focusout', () => hold('focus', false));

  stylesEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { face.style = b.dataset.style; setPlaying(false); updateFace(); } });
  coloursEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) { face.colour = b.dataset.colour; updateFace(); schedule(); } });
  $('#face-aod').addEventListener('change', (e) => { face.aod = e.target.checked; updateFace(); schedule(); });
}

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- Confetti from the corners at the end of the page ---------- */

const pageEnd = $('.site-foot');
if (pageEnd) {
  const endObs = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    endObs.disconnect();
    cannons();
  }, { threshold: 0.9 });
  // Only once the visitor has scrolled, so a short window can't fire it on load.
  addEventListener('scroll', () => endObs.observe(pageEnd), { once: true, passive: true });
}

/* ---------- Hadith: the shelf, and one book's card ---------- */

// The card is written into the page for the first book by tools/build-static.py
// (hadith_card there), so it reads without JavaScript; this redraws it for the
// book picked, the goal chosen and the hadiths ticked. Keep the two alike.
async function startHadith() {
  const shelf = $('#hb-shelf');
  const card = $('#hb-card');
  if (!shelf || !card) return;
  let books;
  try {
    books = (await (await fetch('data/hadith-books.json')).json()).books;
  } catch {
    return; // The written-in card stays as it is.
  }
  const byId = Object.fromEntries(books.map((b) => [b.id, b]));
  const num = new Intl.NumberFormat('en');
  const GOALS = [1, 3, 5, 10];
  let current = books[0].id;
  let goal = 1;
  const ticked = {}; // book id -> Set of hadith numbers ticked here

  const duration = (days) =>
    days <= 60 ? `${days} ${days === 1 ? 'day' : 'days'}` : days <= 730 ? `about ${Math.round(days / 30)} months` : `about ${Math.round(days / 365)} years`;
  const estimate = (b) => `At ${goal} a day, you finish it in ${duration(Math.ceil(b.hadiths / goal))}.`;
  const tick = '<svg aria-hidden="true"><use href="#i-check"/></svg>';

  const progress = (b) => {
    const done = ticked[b.id]?.size ?? 0;
    const finished = done === b.first.size;
    return { done, finished, text: finished ? `All ${num.format(b.first.size)} read` : `${num.format(done)} of ${num.format(b.first.size)} read` };
  };

  const render = () => {
    const b = byId[current];
    const f = b.first;
    const marks = ticked[b.id] ?? new Set();
    const head = f.label ? `${escapeHtml(f.label)}: ${escapeHtml(f.en)}` : `The first ${f.shown.length} hadiths`;
    const ar = f.label ? ` <span lang="ar" dir="rtl">${escapeHtml(f.ar)}</span>` : '';
    const size = b.chapters > 1 ? `${num.format(b.hadiths)} hadiths in ${b.chapters} chapters` : `${num.format(b.hadiths)} hadiths`;
    const more = f.size - f.shown.length;
    const p = progress(b);
    card.innerHTML = `
      <div class="hb-top">
        <div>
          <h3 class="hb-title">${escapeHtml(b.title)}</h3>
          <p class="hb-by">${escapeHtml(b.by)}</p>
        </div>
        <p class="hb-title-ar" lang="ar" dir="rtl">${escapeHtml(b.arabic)}</p>
      </div>
      <p class="hb-size">${size}</p>
      <div class="hb-goal">
        <p class="hb-label" id="hb-goal-label">How many do you want to read a day?</p>
        <div class="hb-chips" role="group" aria-labelledby="hb-goal-label">${GOALS.map((g) => `<button type="button" data-goal="${g}" aria-pressed="${g === goal}">${g}</button>`).join('')}</div>
        <p class="hb-est" aria-live="polite">${estimate(b)}</p>
      </div>
      <div class="hb-chapter">
        <p class="hb-ch">${head}${ar}</p>
        <p class="hb-progress" aria-live="polite">${p.text}</p>
        <div class="hb-bar"><i style="--done: ${(p.done / f.size) * 100}%"></i></div>
        <ul class="hb-rows">${f.shown.map((h) => {
          const read = marks.has(h.n);
          return `
          <li class="hb-row${read ? ' is-read' : ''}"><button type="button" class="hb-tick" role="checkbox" aria-checked="${read}" data-n="${escapeHtml(h.n)}" aria-label="Mark hadith ${escapeHtml(h.n)} as read">${read ? tick : ''}</button><a href="${escapeHtml(h.url)}" target="_blank" rel="noopener">Hadith ${escapeHtml(h.n)}<small>sunnah.com<svg aria-hidden="true"><use href="#i-out"/></svg></small></a></li>`;
        }).join('')}
        </ul>${more > 0 ? `\n        <p class="hb-more">${num.format(more)} more in this ${f.label ? 'chapter' : 'book'}.</p>` : ''}${p.finished ? '\n        <p class="hb-done">You finished this chapter.</p>' : ''}
      </div>`;
  };

  shelf.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-book]');
    if (!btn || btn.dataset.book === current) return;
    current = btn.dataset.book;
    $$('[data-book]', shelf).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    render();
  });

  card.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-goal]');
    if (chip) {
      goal = Number(chip.dataset.goal);
      $$('[data-goal]', card).forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      $('.hb-est', card).textContent = estimate(byId[current]);
      return;
    }
    const box = e.target.closest('.hb-tick');
    if (!box) return;
    const b = byId[current];
    const marks = (ticked[b.id] ||= new Set());
    const was = progress(b).finished;
    if (marks.has(box.dataset.n)) marks.delete(box.dataset.n);
    else marks.add(box.dataset.n);
    render();
    card.querySelector(`.hb-tick[data-n="${CSS.escape(box.dataset.n)}"]`)?.focus({ preventScroll: true });
    if (!was && progress(b).finished) {
      confetti();
      navigator.vibrate?.(40);
    }
  });

  render();
}

/* ---------- Reviews: two rows that glide opposite ways, each stopping to be read ---------- */

// Makes one row loop. dir 1 glides to the left, -1 to the right.
function loopRow(row, speed, dir) {
  const track = $('.rev-track', row);
  const first = $('.rev-set', track);
  // Enough copies that the widest screen never sees the end of the last one.
  const copies = Math.ceil(Math.max(screen.width, innerWidth) / first.offsetWidth);
  for (let i = 0; i < copies; i++) {
    const copy = first.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    $$('button', copy).forEach((b) => { b.tabIndex = -1; });
    track.append(copy);
  }
  row.scrollLeft = 0;
  row.classList.add('is-moving');

  const ends = [{ transform: 'translateX(0)' }, { transform: `translateX(${-100 / (copies + 1)}%)` }];
  const length = () => (first.offsetWidth / speed) * 1000;
  let ms = length();
  const anim = track.animate(dir > 0 ? ends : ends.reverse(), { duration: ms, iterations: Infinity });
  new ResizeObserver(() => {
    const next = length();
    if (!next || Math.abs(next - ms) < 1) return;
    const at = (anim.currentTime % ms) / ms;
    ms = next;
    anim.effect.updateTiming({ duration: ms });
    anim.currentTime = at * ms;
  }).observe(first);

  const move = (px) => {
    const t = (anim.currentTime - (dir * px / speed) * 1000) % ms;
    anim.currentTime = t < 0 ? t + ms : t;
  };

  // Slides by a distance, easing out: after a flick, or for the arrow keys.
  let slide = 0;
  const stopGlide = () => cancelAnimationFrame(slide);
  const glide = (px, time) => {
    stopGlide();
    const from = performance.now();
    let done = 0;
    const step = (now) => {
      const p = Math.min(1, Math.max(0, now - from) / time);
      const at = px * (1 - (1 - p) ** 3);
      move(at - done);
      done = at;
      if (p < 1) slide = requestAnimationFrame(step);
    };
    slide = requestAnimationFrame(step);
  };
  return { row, anim, move, glide, stopGlide };
}

function startReviews() {
  const strip = $('#rev-strip');
  if (!strip) return;

  strip.addEventListener('click', (e) => {
    const btn = e.target.closest('.rev-more');
    if (!btn) return;
    // The same review opens in every copy too, so the loop still lines up.
    const i = [...btn.closest('.rev-set').children].indexOf(btn.closest('.review'));
    const open = btn.getAttribute('aria-expanded') !== 'true';
    $$('.rev-set', btn.closest('.rev-row')).forEach((set) => {
      const card = set.children[i];
      card.classList.toggle('is-open', open);
      const b = $('.rev-more', card);
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? 'Show less' : 'Read the whole review';
      set.classList.toggle('has-open', !!$('.is-open', set));
    });
  });

  // Reduce Motion: two rows to scroll by hand, as they are without JavaScript.
  if (reduceMotion || !strip.animate) return;

  const rows = $$('.rev-row', strip).map((row, i) => loopRow(row, i ? 34 : 42, i ? -1 : 1)); // pixels a second

  // A row moves only while nothing asks it to stand still, and slows down rather than stopping dead.
  for (const r of rows) {
    const holds = new Set();
    let rate = 1;
    let raf = 0;
    const settle = () => {
      const want = holds.size ? 0 : 1;
      rate = Math.abs(want - rate) < 0.04 ? want : rate + (want - rate) * 0.16;
      r.anim.playbackRate = rate;
      raf = rate === want ? 0 : requestAnimationFrame(settle);
    };
    r.hold = (why, on) => {
      holds[on ? 'add' : 'delete'](why);
      if (!raf) raf = requestAnimationFrame(settle);
    };
  }
  const holdAll = (why, on) => rows.forEach((r) => r.hold(why, on));

  const pause = $('#rev-pause');
  let paused = false;
  const setPaused = (on) => {
    paused = on;
    holdAll('button', on);
    pause.innerHTML = `<svg aria-hidden="true"><use href="#i-${on ? 'play' : 'pause'}"/></svg><span>${on ? 'Move the reviews again' : 'Pause the reviews'}</span>`;
  };
  pause.hidden = false;
  pause.addEventListener('click', () => setPaused(!paused));

  new IntersectionObserver(([e]) => holdAll('away', !e.isIntersecting)).observe(strip);

  // Pointing at a row, dragging it or moving to it with the keyboard stops that row only.
  let drag = null;
  for (const r of rows) {
    r.row.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') r.hold('hover', !!e.target.closest('.rev-set')); });
    r.row.addEventListener('pointerleave', () => r.hold('hover', false));
    r.row.addEventListener('focusin', () => { if (r.row.matches(':focus-visible, :has(:focus-visible)')) r.hold('focus', true); });
    r.row.addEventListener('focusout', () => r.hold('focus', false));
    r.row.addEventListener('keydown', (e) => {
      if (e.target !== r.row || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      r.glide(e.key === 'ArrowLeft' ? 400 : -400, 250);
    });
    r.row.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      r.stopGlide();
      r.move(-e.deltaX);
    }, { passive: false });
    r.row.addEventListener('pointerdown', (e) => {
      if (drag || e.button) return;
      r.stopGlide();
      drag = { r, id: e.pointerId, start: e.clientX, x: e.clientX, t: e.timeStamp, v: 0, on: false };
      r.hold('drag', true);
    });
    r.row.addEventListener('pointermove', (e) => {
      if (e.pointerId !== drag?.id || drag.r !== r) return;
      if (!drag.on) {
        if (Math.abs(e.clientX - drag.start) < 6) return;
        drag.on = true;
        r.row.setPointerCapture(e.pointerId);
        r.row.classList.add('is-dragging');
      }
      const dx = e.clientX - drag.x;
      drag.v = dx / Math.max(1, e.timeStamp - drag.t);
      drag.x = e.clientX; drag.t = e.timeStamp;
      r.move(dx);
    });
  }
  const drop = (e) => {
    if (e.pointerId !== drag?.id) return;
    const { r, on, v, t } = drag;
    drag = null;
    r.row.classList.remove('is-dragging');
    r.hold('drag', false);
    if (e.type !== 'pointerup') return; // the finger was scrolling the page
    if (on && Math.abs(v) > 0.1 && e.timeStamp - t < 80) r.glide(v * 260, 600);
    // No hover on a phone: a tap or a swipe stops the rows until the button is pressed.
    if (e.pointerType !== 'mouse') setPaused(true);
  };
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, drop);
}

startLiveTimes();
startReviews();
startHadith();
