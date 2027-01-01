/* The confetti on the home page and on duas.html. */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Confetti, as the app throws it (lib/celebration, components/Confetti) ---------- */

const CONFETTI_COLOURS = ['#c8a352', '#e3c983', '#30a46c', '#0c2b21', '#dcc98f'];

export function confetti() {
  if (reduceMotion) return; // The app drops nothing while Reduce Motion is on, either.
  const count = 88;
  const width = innerWidth;
  const height = innerHeight;
  const between = (lo, hi) => lo + (hi - lo) * Math.random();
  // One piece per band across the screen, in a shuffled order, so the shower
  // covers the width instead of clumping.
  const bands = [...Array(count).keys()].sort(() => Math.random() - 0.5);
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  let longest = 0;
  for (let i = 0; i < count; i++) {
    const round = Math.random() < 0.25;
    const size = between(6, 13);
    const tall = round ? size : between(12, 24);
    const drift = between(22, 60) * (Math.random() < 0.5 ? -1 : 1);
    const spin = between(360, 1080) * (Math.random() < 0.5 ? -1 : 1);
    const flips = Math.round(between(2, 6)) * 360;
    const delay = between(0, 900);
    const duration = between(1900, 3200);
    longest = Math.max(longest, delay + duration);
    const el = document.createElement('i');
    Object.assign(el.style, {
      left: `${Math.min(width, bands[i] * (width / count) + between(0, width / count))}px`,
      top: `${-tall - 4}px`, width: `${size}px`, height: `${tall}px`,
      borderRadius: round ? '50%' : '1.5px', background: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length], opacity: '0',
    });
    layer.append(el);
    const fall = height + tall + 8;
    const at = (f, sway) => `translate(${sway}px, ${fall * f}px) rotateZ(${spin * f}deg) rotateX(${flips * f}deg)`;
    const timing = { duration, delay, fill: 'both', easing: 'linear' };
    el.animate([
      { transform: at(0, 0) }, { transform: at(0.25, drift) }, { transform: at(0.5, 0) },
      { transform: at(0.75, -drift) }, { transform: at(1, 0) },
    ], timing);
    el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], timing);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), longest + 100);
}

/* Two cannons in the bottom corners, fired once when you reach the end of the
   page. Each piece is simulated: a fast burst up and inwards, air drag that
   slows it within a fraction of a second, then a slow fluttering fall, the way
   paper confetti moves. */

export function cannons() {
  if (reduceMotion) return;
  const W = innerWidth;
  const H = innerHeight;
  const G = 2.6 * H; // gravity, px/s²
  const DRAG = 7; // per second; falling speed settles at G / DRAG, about a third of the screen a second
  const between = (lo, hi) => lo + (hi - lo) * Math.random();
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  let longest = 0;
  for (const side of [-1, 1]) {
    const originX = side < 0 ? 0 : W;
    for (let i = 0; i < 75; i++) {
      const round = Math.random() < 0.25;
      const size = between(6, 12);
      const tall = round ? size : between(10, 20);
      const angle = (between(48, 82) * Math.PI) / 180; // above the ground, aimed inwards
      const speed = between(5, 8.8) * H;
      const duration = between(3.2, 4.4);
      const delay = between(0, 180);
      const spin = between(540, 1440) * (Math.random() < 0.5 ? -1 : 1);
      const flips = Math.round(between(2, 6)) * 360;
      const sway = between(12, 34);
      const phase = between(0, Math.PI * 2);
      longest = Math.max(longest, delay + duration * 1000);

      // Step the flight at 120 Hz and keep 24 points of it as keyframes.
      let x = 0; let y = 0;
      let vx = Math.cos(angle) * speed * -side;
      let vy = -Math.sin(angle) * speed;
      const dt = 1 / 120;
      const steps = Math.round(duration / dt);
      const frames = [];
      for (let n = 0; n <= steps; n++) {
        if (n % Math.round(steps / 24) === 0 || n === steps) {
          const f = n / steps;
          const t = n * dt;
          // The flutter only shows once it's drifting down.
          const flutter = Math.sin(t * 6 + phase) * sway * Math.min(1, t / 0.8);
          frames.push({
            transform: `translate(${(x + flutter).toFixed(1)}px, ${y.toFixed(1)}px) rotateZ(${(spin * f).toFixed(0)}deg) rotateX(${(flips * f).toFixed(0)}deg)`,
            opacity: f < 0.03 ? f / 0.03 : f > 0.75 ? Math.max(0, (1 - f) / 0.25) : 1,
            offset: f,
          });
        }
        vx += -DRAG * vx * dt;
        vy += (G - DRAG * vy) * dt;
        x += vx * dt;
        y += vy * dt;
      }
      const el = document.createElement('i');
      Object.assign(el.style, {
        left: `${originX - size / 2}px`, top: `${H}px`, width: `${size}px`, height: `${tall}px`,
        borderRadius: round ? '50%' : '1.5px', background: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length], opacity: '0',
      });
      layer.append(el);
      el.animate(frames, { duration: duration * 1000, delay, fill: 'both', easing: 'linear' });
    }
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), longest + 100);
}
