#!/usr/bin/env node
/**
 * Copies the app's courses (the Learn tab) into this repo, for tools/build-courses.py:
 *
 *   data/courses.json    every lesson of the courses named in data/courses-web.json, with the
 *                        Arabic and English of each ayah and hadith they show
 *   courses/img/*.svg    the app's own drawings: one per lesson, or one per part of a story,
 *                        and each course's badge
 *
 *   node tools/export-courses.mjs [path-to-hayya-repo]
 *
 * It runs the app's own files, so the words and drawings can't differ from the app. The
 * drawings are react-native-svg components. They are plain functions, so here each one is
 * called and what it returns is written out as SVG, with no React and nothing to install.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const APP = resolve(process.argv[2] ?? join(ROOT, '../hayya'));
const ts = createRequire(join(APP, 'package.json'))('typescript');

// What the drawings import, replaced by the least that can stand in for it.
const SHAPES = ['Circle', 'Ellipse', 'G', 'Line', 'Path', 'Polygon', 'Polyline', 'Rect', 'Defs', 'ClipPath', 'LinearGradient', 'RadialGradient', 'Stop'];
const lower = (n) => n[0].toLowerCase() + n.slice(1);
const STANDINS = {
  'react': 'export const Fragment = "fragment"; export default { Fragment };',
  'react/jsx-runtime': 'export const Fragment = "fragment"; export const jsx = (type, props) => ({ type, props }); export const jsxs = jsx;',
  'react-native': 'export const View = "fragment";',
  'react-native-svg': `export default "svg"; export const Text = "text"; ${SHAPES.map((n) => `export const ${n} = "${lower(n)}";`).join(' ')}`,
};
registerHooks({
  resolve(spec, ctx, next) {
    if (STANDINS[spec]) return { url: `standin:${spec}`, format: 'module', shortCircuit: true };
    if (spec.endsWith('/theme/tokens')) return { url: 'standin:tokens', format: 'module', shortCircuit: true };
    if (spec.startsWith('.') && ctx.parentURL?.startsWith('file:')) {
      for (const ext of ['.ts', '.tsx']) {
        const url = new URL(spec + ext, ctx.parentURL);
        if (existsSync(fileURLToPath(url))) return { url: url.href, format: 'module', shortCircuit: true };
      }
    }
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    if (url === 'standin:tokens') return { format: 'module', source: 'export const colors = {}; export const fonts = { uiBold: "system-ui, sans-serif" };', shortCircuit: true };
    if (url.startsWith('standin:')) return { format: 'module', source: STANDINS[url.slice(8)], shortCircuit: true };
    if (/\.tsx?$/.test(url)) {
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        fileName: fileURLToPath(url),
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
      });
      return { format: 'module', source: outputText, shortCircuit: true };
    }
    return next(url, ctx);
  },
});

const load = (path) => import(pathToFileURL(join(APP, 'src', path)).href);
const { COURSES } = await load('lib/courses.ts');
const { COURSE_AYAHS } = await load('lib/courseAyahs.ts');
const { COURSE_HADITHS } = await load('lib/courseHadiths.ts');
const { CoursePicture, CourseBadge } = await load('components/CoursePicture.tsx');
const { ShadowScene } = await load('components/MadhabPictures.tsx');
const { CourseMap, mapSpot } = await load('components/CourseMap.tsx');
const { NIGHT, LIGHT } = await load('components/courseInk.ts');

const SKIP = new Set(['children', 'style', 'accessible', 'width', 'height']);
const attr = (name) => (name === 'viewBox' ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

/** One element and everything in it, as SVG. */
function draw(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(draw).join('');
  if (typeof node !== 'object') return String(node).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const { type, props } = node;
  if (typeof type === 'function') return draw(type(props));
  const inside = draw(props.children);
  if (type === 'fragment') return inside;
  const attrs = Object.entries(props)
    .filter(([k, v]) => v !== undefined && !(SKIP.has(k) && (type === 'svg' || k === 'children' || k === 'style')))
    .map(([k, v]) => ` ${attr(k)}="${String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`)
    .join('');
  const ns = type === 'svg' ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  return inside ? `<${type}${ns}${attrs}>${inside}</${type}>` : `<${type}${ns}${attrs}/>`;
}

const IMG = join(ROOT, 'courses/img');
mkdirSync(IMG, { recursive: true });
for (const f of readdirSync(IMG)) if (f.endsWith('.svg')) rmSync(join(IMG, f));
const save = (name, svg) => writeFileSync(join(IMG, `${name}.svg`), svg + '\n');
const PANEL = `<rect width="320" height="160" fill="${NIGHT}"/>`;
/** A lesson's drawing on its own dark panel, which the app puts behind it. */
const picture = (id, part) => draw(CoursePicture({ picture: id, part })).replace(/(<svg[^>]*>)/, `$1${PANEL}`);

/**
 * The slider's map as one picture: the app's coast, closer in on the cities, each with the
 * number it has in the list under the map.
 */
function mapPicture({ places }) {
  const coast = draw(CourseMap({ places, lit: 1 })).match(/<path[^>]*>/)[0];
  const spots = places.map((p) => mapSpot(p.at));
  const [xs, ys] = [0, 1].map((i) => spots.map((s) => s[i]));
  const mid = (v) => (Math.min(...v) + Math.max(...v)) / 2;
  const width = Math.min(320, Math.max(Math.max(...xs) - Math.min(...xs) + 36, 2 * (Math.max(...ys) - Math.min(...ys) + 24)));
  const clamp = (v, max) => Math.max(0, Math.min(v, max));
  const x = clamp(mid(xs) - width / 2, 320 - width);
  const y = clamp(mid(ys) - width / 4, 160 - width / 2);
  const u = width / 320; // one unit of a full-size drawing, so dots and numbers keep their size
  const n = (v) => Number(v.toFixed(2));
  const dots = spots.map(([cx, cy], i) =>
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(5.2 * u)}" fill="${LIGHT}" stroke="${NIGHT}" stroke-width="${n(u)}"/>` +
    `<text x="${n(cx)}" y="${n(cy + 2.7 * u)}" font-size="${n(7.6 * u)}" font-weight="700" font-family="system-ui, sans-serif" text-anchor="middle" fill="${NIGHT}">${i + 1}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(x)} ${n(y)} ${n(width)} ${n(width / 2)}"><rect width="320" height="160" fill="${NIGHT}"/>${coast}${dots}</svg>`;
}

const wanted = JSON.parse(readFileSync(join(ROOT, 'data/courses-web.json'), 'utf8')).courses.map((c) => c.id);
const ayahs = {};
const hadiths = {};
const courses = wanted.map((id) => {
  const course = COURSES.find((c) => c.id === id);
  if (!course) throw new Error(`${APP} has no course "${id}". It has: ${COURSES.map((c) => c.id).join(', ')}`);
  save(`badge-${id}`, draw(CourseBadge({ course: id, size: 100, earned: true })));
  for (const lesson of course.lessons) {
    save(lesson.picture, picture(lesson.picture));
    for (const step of lesson.steps) {
      if (step.kind === 'story') step.beats.forEach((_, i) => save(`${lesson.picture}-${i + 1}`, picture(lesson.picture, i)));
      // The slider in the app, as one picture for each time the shadow reaches.
      if (step.kind === 'shadow') {
        for (const { times } of step.marks) {
          const stick = draw(ShadowScene({ grown: times, marks: step.marks.map((m) => m.times) }));
          save(`${lesson.picture}-${times}`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160">${PANEL}${stick}</svg>`);
        }
      }
      if (step.kind === 'map') save(`${lesson.picture}-map`, mapPicture(step));
      if (step.kind === 'hadith') hadiths[step.hadith] = COURSE_HADITHS[step.hadith];
      if (step.kind !== 'ayah') continue;
      const [surah, from] = step.from;
      for (let n = from; n <= (step.to ?? from); n++) {
        const key = `${surah}:${n}`;
        if (!COURSE_AYAHS[key]) throw new Error(`Ayah ${key} is not in courseAyahs`);
        ayahs[key] = COURSE_AYAHS[key];
      }
    }
  }
  return course;
});

writeFileSync(join(ROOT, 'data/courses.json'), JSON.stringify({ courses, ayahs, hadiths }, null, 1) + '\n');
console.log(`data/courses.json: ${courses.map((c) => `${c.id} (${c.lessons.length} lessons)`).join(', ')}`);
console.log(`courses/img: ${readdirSync(IMG).length} drawings`);
