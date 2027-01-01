/*
 * duas.html: the topics, the search, and the checklist. The duʿās themselves are
 * already in the page (tools/build-static.py writes them from data/duas.json),
 * so nothing is fetched for them: this shows, hides and orders what is there.
 */
import './sections.js?v=20261230';
import { confetti } from './confetti.js?v=20270101';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Written by tools/build-static.py: the topics, and the order of the checklist.
const pageData = JSON.parse($('#dua-data').textContent);

/* ---------- The app's search rules (lib/duaLibrary in the app) ---------- */

// Case, Latin accents, Arabic vowel marks and letter variants are all ignored.
const ARABIC_FOLD = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه' };
function fold(text) {
  let out = String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // NFD splits أ into ا and a hamza mark, so the marks go after it, not before.
  out = out.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, '').replace(/[ʿʾʼ’‘'`ʻ]/g, '');
  out = out.replace(/[\u0621-\u064a\u0671]/g, (c) => ARABIC_FOLD[c] ?? c);
  return out.replace(/[^\p{L}\p{N}\s]+/gu, '').replace(/\s+/g, ' ').trim();
}

// How a word sounds, give or take the spelling: "ayatul kursi" finds "Ayat al-Kursi".
const soundOf = (text) => fold(text).split(' ').map((w) => w.replace(/ah$/, 'a')).join('')
  .replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1').replace(/[aeiou]+/g, '·');
const MIN_SOUND_CONSONANTS = 3;

/* ---------- Topics and search ---------- */

const FIRST_SHOWN = 24;

function startDuas() {
  const host = $('#duas-list');
  const topics = Object.fromEntries(pageData.topics.map((t) => [t.id, t]));
  const rows = $$('.dua', host).map((el) => {
    const keywords = (el.dataset.k || '').split('|').filter(Boolean);
    const title = $('.dua-title', el).textContent;
    return {
      el,
      id: el.id.slice('dua-'.length),
      hay: fold([title, $('.dua-places', el).textContent, $('.dua-body', el).textContent, ...keywords].join(' ')),
      sounds: [title, $('.dua-tr', el).textContent, ...keywords].map(soundOf).filter(Boolean),
    };
  });
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const input = $('#dua-q');
  const select = $('#dua-select');
  const links = $$('[data-topic]');
  const heading = $('#dua-heading');
  const count = $('#dua-count');
  const more = $('#dua-more');

  let topic = '';
  let query = '';
  let showAll = false;

  const matches = (list) => {
    const words = fold(query).split(' ').filter(Boolean);
    if (!words.length) return list;
    const exact = list.filter((r) => words.every((w) => r.hay.includes(w)));
    const sound = soundOf(query).replace(/^·|·$/g, '');
    if (sound.replace(/·/g, '').length < MIN_SOUND_CONSONANTS) return exact;
    return [...exact, ...list.filter((r) => !exact.includes(r) && r.sounds.some((s) => s.includes(sound)))];
  };

  const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });

  const render = () => {
    const t = topics[topic];
    const inTopic = t ? [...new Set(t.parts.flatMap((p) => p.ids))].map((id) => byId[id]) : rows;
    const shown = matches(inTopic);
    const nodes = [];
    let hidden = 0;
    if (t && !query) {
      // The topic the way the app lays it out: its parts, and the line over a duʿā that says when.
      for (const part of t.parts) {
        if (part.title) {
          const head = make('div', 'dua-part', '');
          head.append(make('h3', '', part.title));
          if (part.line) head.append(make('p', '', part.line));
          nodes.push(head);
        }
        for (const id of part.ids) {
          if (part.notes?.[id]) nodes.push(make('p', 'dua-note', part.notes[id]));
          nodes.push(byId[id].el);
        }
      }
    } else {
      const limit = !t && !query && !showAll ? FIRST_SHOWN : Infinity;
      hidden = Math.max(0, shown.length - limit);
      nodes.push(...shown.slice(0, limit).map((r) => r.el));
    }
    if (!shown.length) {
      const empty = make('div', 'duas-empty', '');
      empty.append(make('p', '', `No duʿā matches “${query}”${t ? ` in “${t.label}”` : ''}. Try another word, or fewer words.`));
      const clear = make('button', 'btn btn-outline', t ? `Search all ${rows.length} duʿās` : 'Clear the search');
      clear.type = 'button';
      clear.addEventListener('click', () => { if (t) go(''); else { input.value = query = ''; save(true); render(); } input.focus(); });
      empty.append(clear);
      nodes.push(empty);
    }
    host.replaceChildren(...nodes);
    more.hidden = !hidden;
    if (hidden) $('button', more).textContent = `Show the other ${hidden} duʿās`;
    heading.textContent = t ? t.title : query ? 'Search results' : 'All duʿās';
    // With no topic and no search, the top of the page already says how many.
    count.textContent = query ? `${shown.length} of ${inTopic.length} match` : t ? `${inTopic.length} duʿās` : '';
    links.forEach((a) => { if (a.dataset.topic === topic) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    select.value = topic;
  };

  /* The topic and the search are in the address, so a refresh, Back and a shared link keep them. */
  const save = (replace) => {
    const params = new URLSearchParams();
    if (topic) params.set('for', topic);
    if (query) params.set('q', query);
    const url = `${location.pathname}${params.size ? `?${params}` : ''}`;
    history[replace ? 'replaceState' : 'pushState'](null, '', url);
  };
  const read = () => {
    const params = new URLSearchParams(location.search);
    topic = Object.hasOwn(topics, params.get('for') ?? '') ? params.get('for') : '';
    query = (params.get('q') ?? '').trim();
    input.value = query;
  };
  function go(next) {
    topic = next;
    save(false);
    render();
    // A topic picked far down a long list would otherwise leave you in the middle of the new one.
    const bar = $('#dua-bar');
    if (bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  links.forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    go(a.dataset.topic);
  }));
  select.addEventListener('change', () => go(select.value));
  let typing = 0;
  const search = () => { clearTimeout(typing); query = input.value.trim(); save(true); render(); };
  input.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(search, 120); });
  $('#dua-search').addEventListener('submit', (e) => {
    e.preventDefault();
    search();
    $('#dua-bar').scrollIntoView({ block: 'start' });
  });
  $('button', more).addEventListener('click', () => {
    showAll = true;
    render();
    rows[FIRST_SHOWN]?.el.querySelector('summary').focus({ preventScroll: true });
  });
  const section = $('#duas');
  $('#show-translit').addEventListener('change', (e) => section.classList.toggle('no-translit', !e.target.checked));
  $('#show-meaning').addEventListener('change', (e) => section.classList.toggle('no-meaning', !e.target.checked));

  /* A link to one duʿā (duas.html#dua-sneezing) opens it. */
  const openLinked = () => {
    const row = byId[decodeURIComponent(location.hash).replace(/^#dua-/, '')];
    if (!row) return;
    if (!row.el.isConnected) { topic = ''; query = input.value = ''; showAll = true; render(); }
    row.el.open = true;
    row.el.scrollIntoView({ block: 'center', behavior: 'instant' });
  };
  addEventListener('popstate', () => { read(); render(); });
  addEventListener('hashchange', openLinked);

  read();
  render();
  openLinked();
}

/* ---------- The before-sleep checklist, one tick from finished ---------- */

function startChecklist() {
  const listEl = $('#cl-list');
  // The same duʿās as on the page, in the app's order for this list.
  const items = pageData.checklist.map((id) => {
    const el = document.getElementById(`dua-${id}`);
    return { id, title: $('.dua-title', el).textContent, arabic: $('.dua-ar', el).textContent, repeat: +(el.dataset.times ?? 1) };
  });
  const byId = Object.fromEntries(items.map((d) => [d.id, d]));
  const counts = {};
  const oneLeft = () => items.forEach((d, i) => { counts[d.id] = i === items.length - 1 ? 0 : d.repeat; });
  oneLeft();

  const doneCount = () => items.filter((d) => counts[d.id] >= d.repeat).length;
  const tick = '<svg aria-hidden="true"><use href="#i-check"/></svg>';

  const render = (popId) => {
    const done = doneCount();
    const complete = done === items.length;
    const left = items.length - done;
    $('#cl-sub').textContent = complete ? `All ${items.length} said` : `${done} of ${items.length} · ${left} left`;
    $('#cl-all').textContent = complete ? 'Clear all' : 'Mark all as done';
    listEl.innerHTML = items.map((d) => {
      const n = counts[d.id];
      const isDone = n >= d.repeat;
      const started = n > 0 && !isDone;
      const face = isDone ? tick : started ? `${n}/${d.repeat}` : d.repeat > 1 ? `×${d.repeat}` : '';
      return `
        <button type="button" role="checkbox" aria-checked="${isDone}" data-id="${d.id}"
          class="cl-card${isDone ? ' done' : ''}${started ? ' started' : ''}${popId === d.id ? ' pop' : ''}"
          aria-label="${escapeHtml(d.title)}, said ${n} of ${d.repeat} ${d.repeat === 1 ? 'time' : 'times'}">
          <span class="cl-tick">${face}</span>
          <span class="cl-name">${escapeHtml(d.title)}</span>
          <span class="cl-hint">${isDone ? '' : d.repeat > 1 ? 'Tap to count' : 'Tap when said'}</span>
          <span class="cl-ar" lang="ar">${escapeHtml(d.arabic.split('\n')[0])}</span>
        </button>`;
    }).join('') + (complete ? `<div class="cl-finish${popId ? ' enter' : ''}"><span lang="ar">تقبل الله</span><small>May Allah accept it from you</small></div>` : '');
  };

  // Show the list scrolled to its end, where the one still to say is.
  const toEnd = () => { listEl.scrollTop = listEl.scrollHeight; };

  listEl.addEventListener('click', (e) => {
    const card = e.target.closest('.cl-card');
    if (!card) return;
    const d = byId[card.dataset.id];
    const wasComplete = doneCount() === items.length;
    // A tap counts one more; a tap on a finished card starts it again.
    counts[d.id] = counts[d.id] >= d.repeat ? 0 : counts[d.id] + 1;
    render(d.id);
    listEl.querySelector(`[data-id="${d.id}"]`)?.focus({ preventScroll: true });
    if (!wasComplete && doneCount() === items.length) {
      toEnd();
      confetti();
      navigator.vibrate?.(40);
    }
  });

  $('#cl-all').addEventListener('click', () => {
    const complete = doneCount() === items.length;
    items.forEach((d) => { counts[d.id] = complete ? 0 : d.repeat; });
    render(complete ? null : 'all');
    if (!complete) { toEnd(); confetti(); navigator.vibrate?.(40); }
  });

  $('#cl-reset').addEventListener('click', () => { oneLeft(); render(); toEnd(); });

  render();
  toEnd();
}

startChecklist(); // first: it reads duʿās that startDuas() then takes off the page until they're asked for
startDuas();
