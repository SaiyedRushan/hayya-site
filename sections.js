/*
 * What the home page shares with features.html and whats-new.html: pieces that
 * appear as you scroll, the ringtone player, the timeline and the picture rail.
 * Each one starts only where its markup exists.
 */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Scroll reveals ---------- */

const revealer = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('is-visible');
    revealer.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
$$('.reveal').forEach((el) => revealer.observe(el));

/* ---------- Sound: one player for every ringtone on the page ---------- */

export const audio = (() => {
  let el = null;
  let current = null;
  let onStop = null;
  function stop() {
    if (el) { el.pause(); el.currentTime = 0; }
    const done = onStop;
    current = null; onStop = null;
    done?.();
  }
  function play(id, { loop = false, stopped } = {}) {
    stop();
    el = el || new Audio();
    el.src = `audio/ringtone-${id}.mp3`;
    el.loop = loop;
    el.volume = 0.7;
    current = id; onStop = stopped;
    el.onended = () => { if (!el.loop) stop(); };
    el.play().catch(() => {});
  }
  return { play, stop, get current() { return current; } };
})();

/* ---------- What's new: the line fills as you read, the cards light under the pointer ---------- */

const timeline = $('#timeline');
if (timeline) {
  let raf = 0;
  const fill = () => {
    raf = 0;
    const r = timeline.getBoundingClientRect();
    const seen = (innerHeight * 0.6 - r.top) / r.height;
    timeline.style.setProperty('--tl', Math.min(1, Math.max(0, seen)).toFixed(3));
  };
  addEventListener('scroll', () => { raf ||= requestAnimationFrame(fill); }, { passive: true });
  fill();
  timeline.addEventListener('pointermove', (e) => {
    const card = e.target.closest('.tl-body');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}

/* ---------- Ringtones ---------- */

const tones = $('#tones');
if (tones) {
  const reset = (btn) => {
    btn.setAttribute('aria-pressed', 'false');
    btn.closest('li').classList.remove('is-playing');
    btn.innerHTML = '<svg aria-hidden="true"><use href="#i-play"/></svg><span>Play</span>';
  };
  tones.addEventListener('click', (e) => {
    const btn = e.target.closest('.tone-btn');
    if (!btn) return;
    const playing = btn.getAttribute('aria-pressed') === 'true';
    if (playing) { audio.stop(); return; }
    audio.play(btn.dataset.tone, { stopped: () => reset(btn) });
    btn.setAttribute('aria-pressed', 'true');
    btn.closest('li').classList.add('is-playing');
    btn.innerHTML = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span>Stop</span>';
  });
}

/* ---------- The picture rail ---------- */

$$('.rail-wrap').forEach((wrap) => {
  const rail = wrap.querySelector('.rail');
  const prev = wrap.querySelector('.rail-btn.prev');
  const nextBtn = wrap.querySelector('.rail-btn.next');
  if (!rail || !prev || !nextBtn) return;
  const sync = () => {
    prev.disabled = rail.scrollLeft < 10;
    nextBtn.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 10;
  };
  wrap.querySelectorAll('.rail-btn').forEach((b) => b.addEventListener('click', () => {
    const fig = rail.querySelector('figure');
    rail.scrollBy({ left: (+b.dataset.rail) * (fig.getBoundingClientRect().width + 22) });
  }));
  rail.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  window.addEventListener('resize', sync);
  sync();
});
