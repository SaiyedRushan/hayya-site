#!/usr/bin/env python3
"""
Writes the courses from the app's own lessons:

  courses/index.html    every course, with its lessons listed
  courses/<slug>.html   one page per course, all its lessons in order

The words come from data/courses.json, which tools/export-courses.mjs copies out of the app.
data/courses-web.json adds what a web page needs (search title, introduction) and replaces the
few lines that only make sense in the app ("tap a card"). This script stops with an error when
an activity has no line of its own there, when a replacement no longer matches the app's text,
or when a word like "tap" or "screen" is left on a page.

    node tools/export-courses.mjs [path-to-hayya-repo]
    python3 tools/build-courses.py
"""
import html
import importlib.util
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location('blog', ROOT / 'tools/build-blog.py')
blog = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(blog)

SITE = blog.SITE
WEB = json.loads((ROOT / 'data/courses-web.json').read_text())
DATA = json.loads((ROOT / 'data/courses.json').read_text())
COURSES = {c['id']: c for c in DATA['courses']}

SURAHS = {
    1: 'Al-Fatihah', 2: 'Al-Baqarah', 3: 'Ali ʿImran', 4: 'An-Nisa', 5: 'Al-Ma’idah', 6: 'Al-Anʿam', 7: 'Al-Aʿraf', 9: 'At-Tawbah',
    11: 'Hud', 12: 'Yusuf', 14: 'Ibrahim', 16: 'An-Nahl', 17: 'Al-Isra', 19: 'Maryam', 20: 'Taha', 21: 'Al-Anbya',
    25: 'Al-Furqan', 26: 'Ash-Shuʿara', 27: 'An-Naml', 28: 'Al-Qasas', 29: 'Al-ʿAnkabut', 33: 'Al-Ahzab',
    37: 'As-Saffat', 38: 'Sad', 41: 'Fussilat', 54: 'Al-Qamar', 71: 'Nuh', 88: 'Al-Ghashiyah', 93: 'Ad-Duha',
    110: 'An-Nasr', 112: 'Al-Ikhlas',
    31: 'Luqman', 48: 'Al-Fath', 49: 'Al-Hujurat', 52: 'At-Tur', 60: 'Al-Mumtahanah', 90: 'Al-Balad', 106: 'Quraysh',
}
# "(Al-Baqarah 2:37)" in a sentence: a capitalised name, one or two words, then the numbers.
REF = re.compile(r'((?:Ali ʿ)?[A-Z][\w’ʿ-]*) (\d{1,3}):(\d{1,3}(?:-\d{1,3})?)(?![^<]*</a>)')
LESSON = re.compile(r'\blesson (\d+)\b(?![^<]*</a>)')
APP_ONLY = re.compile(r'\b(tap|taps|tapped|screen|screens|slider|drag|card|cards|badge)\b', re.I)

e = lambda s: html.escape(s, quote=True)


class Page:
    """One course while it is being written: its web settings, and what was used of them."""

    def __init__(self, web):
        self.web = web
        self.course = COURSES[web['id']]
        self.used = set()

    def text(self, s):
        """A sentence of the course as markup, with its replacements, ayahs and lessons linked."""
        for old, new in self.web['edits'].items():
            if old in s:
                self.used.add(old)
                s = s.replace(old, new).strip()
        if APP_ONLY.search(s):
            raise SystemExit(f'{self.web["id"]}: this only makes sense in the app, add it to "edits": {s}')
        out = blog.inline(s)
        out = REF.sub(lambda m: f'<a href="https://quran.com/{m[2]}/{m[3]}" target="_blank" rel="noopener">{m[1]} {m[2]}:{m[3]}</a>', out)
        return LESSON.sub(r'<a href="#lesson-\1">lesson \1</a>', out)

    def ask(self, key):
        if key not in self.web['asks']:
            raise SystemExit(f'{self.web["id"]}: write the line under activity {key} in "asks", or leave it empty there')
        self.used.add(key)
        words = self.web['asks'][key]
        return f'<p>{self.text(words)}</p>' if words else ''

    def finish(self):
        for name in ('asks', 'edits', 'titles'):
            left = [k for k in self.web[name] if k not in self.used]
            if left:
                raise SystemExit(f'{self.web["id"]}: nothing in the app matches these "{name}" any more: {left}')


def stop(s):
    """The sentence with a full stop, unless it already ends in something."""
    return s if re.search(r'[.!?…][”’"]?$', s) else s + '.'


def ref_link(surah, a, b=None):
    n = f'{a}-{b}' if b and b != a else f'{a}'
    return f'<a href="https://quran.com/{surah}/{n}" target="_blank" rel="noopener">{SURAHS[surah]} {surah}:{n}</a>'


def quote(arabic, english, ref):
    return (f'<figure class="c-quote">\n<p class="c-ar" lang="ar" dir="rtl">{e(arabic)}</p>\n'
            f'<blockquote>{blog.inline(english)}</blockquote>\n<figcaption>{ref}</figcaption>\n</figure>')


def img(name, alt, lazy=True):
    return f'<img src="img/{name}.svg" alt="{e(alt)}" width="320" height="160"{" loading=" + chr(34) + "lazy" + chr(34) if lazy else ""} />'


def avoid(summary, items):
    rows = '\n'.join(f'<li>{i}</li>' for i in items)
    return f'<details class="c-more"><summary>{summary}</summary>\n<ul>\n{rows}\n</ul>\n</details>'


def pairs(rows):
    return '<dl class="c-pairs">\n' + '\n'.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in rows) + '\n</dl>'


def step_html(p, lesson, step, key):
    t = p.text
    kind = step['kind']
    if kind == 'say':
        if step.get('numbered'):
            return '<ol class="c-list">\n' + '\n'.join(f'<li>{t(x)}</li>' for x in step['lines']) + '\n</ol>'
        return '\n'.join(f'<p>{x}</p>' for x in map(t, step['lines']) if x)
    if kind == 'ayah':
        surah, a = step['from']
        b = step.get('to', a)
        verses = [DATA['ayahs'][f'{surah}:{n}'] for n in range(a, b + 1)]
        return quote(' ۝ '.join(v[0] for v in verses), ' '.join(v[1] for v in verses), ref_link(surah, a, b)) + f'\n<p>{t(step["note"])}</p>'
    if kind == 'hadith':
        h = DATA['hadiths'][step['hadith']]
        link = f'<a href="{e(h["url"])}" target="_blank" rel="noopener">{e(h["name"])}</a>'
        return quote(h['arabic'], h['english'], link) + f'\n<p>{t(step["note"])}</p>'
    if kind == 'story':
        out = []
        for i, b in enumerate(step['beats'], 1):
            refs = [ref_link(*r) for r in b.get('refs', [])] + ([e(b['from'])] if b.get('from') else [])
            cite = f'\n<p class="c-cite">{", ".join(refs)}</p>' if refs else ''
            # The sentence beside it says what the drawing shows, so it has no text of its own.
            out.append(f'<li>{img(f"{lesson["picture"]}-{i}", "")}\n<p>{t(b["text"])}</p>{cite}</li>')
        return '<ol class="c-story">\n' + '\n'.join(out) + '\n</ol>'
    if kind == 'shadow':
        rows = []
        for m in step['marks']:
            alt = f'A stick, and a shadow that has grown by {"the length" if m["times"] == 1 else "twice the length"} of the stick'
            rows.append(f'<li>{img(f"{lesson["picture"]}-{m["times"]}", alt)}\n<p><strong>{e(m["who"])}.</strong> {t(stop(m["wait"]))}</p></li>')
        return p.ask(key) + '\n<ul class="c-story">\n' + '\n'.join(rows) + f'\n</ul>\n<p>{t(step["note"])}</p>'
    if kind == 'map':
        names = ', '.join(x['name'] for x in step['places'])
        rows = '\n'.join(f'<li><strong>{e(x["name"])}, {x["year"]}.</strong> {t(x["line"])}</li>' for x in step['places'])
        picture = f'<div class="lesson-pic">{img(lesson["picture"] + "-map", f"A map with a number on each city: {names}")}</div>'
        return p.ask(key) + f'\n{picture}\n<ol class="c-list c-map">\n{rows}\n</ol>\n<p>{t(step["note"])}</p>'
    if kind == 'sort':
        rows = '\n'.join(
            f'<li><p class="c-said">{t(c["text"])}</p><span class="chip {"req" if c["bin"] == 0 else "sun"}">{e(step["bins"][c["bin"]])}</span><p class="c-why">{t(c["why"])}</p></li>'
            for c in step['cards'])
        return p.ask(key) + f'\n<ul class="c-sort">\n{rows}\n</ul>'
    if kind == 'order':
        rows = '\n'.join(f'<li><strong>{t(stop(x["text"]))}</strong> {t(x["why"])}</li>' for x in step['parts'])
        return p.ask(key) + f'\n<ol class="c-list">\n{rows}\n</ol>'
    if kind == 'match':
        return p.ask(key) + '\n' + pairs((t(x['a']), f'<strong>{t(stop(x["b"]))}</strong> {t(x["why"])}') for x in step['pairs'])
    if kind == 'flip':
        return p.ask(key) + '\n' + pairs((t(x['front']), t(x['back'])) for x in step['cards'])
    if kind == 'tones':
        said = lambda s: s if s.startswith('“') else f'“{s}”'
        rows = [(e(x['name']), f'<span class="c-says">{t(said(x["says"]))}</span> What they hear: {t(x["hears"])}') for x in step['tones']]
        return p.ask(key) + '\n' + pairs(rows)
    if kind == 'chat':
        out = []
        for turn in step['turns']:
            good = next(r for r in turn['replies'] if r.get('good'))
            bad = [r for r in turn['replies'] if not r.get('good')]
            out.append(f'<div class="c-turn">\n<p class="c-them"><b>{e(step["who"])}</b> {t(turn["them"])}</p>\n'
                       f'<p class="c-you"><b>You</b> {t(good["text"])}</p>\n<p class="c-note">{t(good["note"])}</p>\n'
                       + avoid('What not to say, and why', [f'<strong>{t(r["text"])}</strong> {t(r["note"])}' for r in bad]) + '\n</div>')
        return '<div class="c-chat">\n' + '\n'.join(out) + f'\n<p class="c-them"><b>{e(step["who"])}</b> {t(step["end"])}</p>\n</div>'
    if kind == 'ask':
        wrong = [f'<strong>{t(stop(c))}</strong> {t(n)}' for c, n in zip(step['choices'][1:], step['notes'])]
        return f'<p><strong>{t(stop(step["choices"][0]))}</strong> {t(step["why"])}</p>\n' + avoid('Other answers, and why they’re wrong', wrong)
    raise SystemExit(f'No way to write out a "{kind}" step yet: add it to step_html()')


def videos(lesson):
    """Other people answering the lesson's questions. Named by the question, as in the app: the
    videos' own titles often don't say."""
    rows = '\n'.join(
        f'<li><a href="{e(v["url"])}" target="_blank" rel="noopener">{blog.inline(v["about"])}</a> '
        f'<span>{blog.inline(v["speaker"])}, {v["minutes"]} min</span></li>' for v in lesson['videos'])
    return f'<h3>Videos about these questions</h3>\n<p>These open on YouTube.</p>\n<ul class="c-videos">\n{rows}\n</ul>'


def lesson_words(web, i, lesson):
    """A lesson's title and line, with the web's own where it has them."""
    own = web['lessons'].get(str(i), {})
    return own.get('title', lesson['title']), own.get('line', lesson['line'])


def lesson_html(p, i, lesson):
    title, line = lesson_words(p.web, i, lesson)
    out = [f'<section class="lesson" id="lesson-{i}" aria-labelledby="lesson-{i}-title">',
           f'<h2 id="lesson-{i}-title"><span class="lesson-n">Lesson {i}</span> {p.text(title)}</h2>',
           f'<p class="lesson-line">{p.text(stop(line))}</p>']
    if not any(s['kind'] in ('story', 'shadow') for s in lesson['steps']):  # those bring their own drawings
        out.append(f'<div class="lesson-pic">{img(lesson["picture"], p.web["alts"][lesson["picture"]])}</div>')
    for j, step in enumerate(lesson['steps'], 1):
        key = f'{i}.{j}'
        if key in p.web['titles']:
            p.used.add(key)
        name = p.web['titles'].get(key) or step.get('title') or step['ask']
        out.append(f'<h3>{p.text(name)}</h3>\n{step_html(p, lesson, step, key)}')
    if lesson.get('videos'):
        out.append(videos(lesson))
    out.append('</section>')
    return '\n'.join(out)


def minutes(markup):
    return max(1, round(len(re.sub(r'<[^>]+>', ' ', markup).split()) / 220))


ORG = {'@type': 'Organization', 'name': 'Hayya', 'url': f'{SITE}/'}


def page_head(title, description, url, ld):
    extra = '\n  <script type="application/ld+json">\n  ' + json.dumps(ld, ensure_ascii=False) + '\n  </script>\n'
    out = blog.head(title, description, url, url, 'website' if url.endswith('/') else 'article', extra)
    return out.replace('<link rel="stylesheet" href="blog.css" />',
                       '<link rel="stylesheet" href="../blog/blog.css" />\n  <link rel="stylesheet" href="courses.css" />')


def shared(markup):
    """The menu and footer come from a blog post, where the blog is "./" and courses "../courses/"."""
    return markup.replace('href="./"', 'href="../blog/"').replace('href="../courses/"', 'href="./"')


def og(slug, markup):
    if (ROOT / f'courses/img/share-{slug}.png').exists():
        markup = markup.replace(f'{SITE}/assets/og-image.png', f'{SITE}/courses/img/share-{slug}.png')
    return markup


def crumbs(*rest):
    items = [('Hayya', f'{SITE}/'), ('Courses', f'{SITE}/courses/'), *rest]
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': n, 'name': name, 'item': url} for n, (name, url) in enumerate(items, 1)]}


def course_ld(web):
    course = COURSES[web['id']]
    return {'@type': 'Course', 'name': web['name'], 'description': web['description'], 'url': f'{SITE}/courses/{web["slug"]}',
            'provider': ORG, 'inLanguage': 'en', 'isAccessibleForFree': True, 'educationalLevel': 'Beginner',
            'dateModified': WEB['date'],
            'syllabusSections': [{'@type': 'Syllabus', 'name': lesson_words(web, i, l)[0], 'description': lesson_words(web, i, l)[1]}
                                 for i, l in enumerate(course['lessons'], 1)]}


def lesson_list(web, base=''):
    rows = '\n'.join(f'<li><a href="{base}#lesson-{i}">{blog.inline(lesson_words(web, i, l)[0])}</a></li>'
                     for i, l in enumerate(COURSES[web['id']]['lessons'], 1))
    return f'<ol class="lesson-list">\n{rows}\n</ol>'


def sources(web):
    groups = {}  # one line for everything that was read for the same thing
    for what, name, url in web.get('sources', []):
        groups.setdefault(what, []).append(f'<a href="{e(url)}" target="_blank" rel="noopener">{blog.inline(name)}</a>')
    rows = ''.join(f'\n<li>{blog.inline(what)}: {"; ".join(links)}</li>' for what, links in groups.items())
    rest = f'\n<ul>{rows}\n</ul>' if rows else ''
    hadith = ', and each hadith from sunnah.com' if any(s['kind'] == 'hadith' for l in COURSES[web['id']]['lessons'] for s in l['steps']) else ''
    return (f'<section class="refs" aria-labelledby="sources">\n<h2 id="sources">Where this comes from</h2>\n'
            f'<p>The ayahs are from quran.com, in the Saheeh International translation{hadith}. Each one links to its page.</p>{rest}\n</section>')


def related(web):
    rows = '\n'.join(f'<li><a href="{e(url)}">{blog.inline(name)}</a></li>' for name, url in web.get('related', []))
    return f'<section class="more-courses" aria-labelledby="related">\n<h2 id="related">Guides that go with this course</h2>\n<ul>\n{rows}\n</ul>\n</section>\n' if rows else ''


def course_page(web):
    p = Page(web)
    body = '\n\n'.join(lesson_html(p, i, l) for i, l in enumerate(p.course['lessons'], 1))
    p.finish()
    url = f'{SITE}/courses/{web["slug"]}'
    ld = {'@context': 'https://schema.org', '@graph': [course_ld(web), crumbs((web['name'], url))]}
    others = '\n'.join(f'<li><a href="{w["slug"]}">{blog.inline(w["name"])}</a> <span>{len(COURSES[w["id"]]["lessons"])} lessons</span></li>'
                       for w in WEB['courses'] if w is not web)
    n = len(p.course['lessons'])
    return og(web['slug'], shared(page_head(web['headTitle'], web['description'], url, ld)) + f'''
  <main class="doc course">
    <article class="wrap post">
      <p class="post-crumb"><a href="./">All courses</a></p>
      <h1>{blog.inline(web["name"])}</h1>
      <p class="lede">{blog.inline(web["intro"])}</p>
      <p class="post-meta"><span>{n} lessons</span><span>{minutes(body)} min read</span><span>Free</span></p>

      <nav class="lesson-nav" aria-labelledby="lessons">
<h2 id="lessons">Lessons</h2>
{lesson_list(web)}
      </nav>

{body}

{sources(web)}

      <div class="callout bridge">
        <p><strong>Hayya is a free prayer app.</strong> Your phone rings at each prayer time, like a phone call. No ads.</p>
        <p>{blog.inline(web["app"])}</p>
        {blog.BADGES}
      </div>

{related(web)}
      <section class="more-courses" aria-labelledby="more">
<h2 id="more">More courses</h2>
<ul>
{others}
</ul>
      </section>
    </article>
  </main>

{shared(blog.FOOT)}
</body>
</html>
''')


def index_page():
    url = f'{SITE}/courses/'
    description = 'Free courses on Islam in short lessons: answering people’s questions, a guide for new Muslims, the prophets, the madhabs and Islamic history.'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'ItemList', 'name': 'Courses from Hayya', 'itemListElement': [
            {'@type': 'ListItem', 'position': n, 'item': course_ld(w)} for n, w in enumerate(WEB['courses'], 1)]},
        crumbs()]}
    rows = '\n'.join(f'''<li class="course-row">
<div class="course-pic">{img(w["cover"], "", lazy=n > 0)}<img class="course-badge" src="img/badge-{w["id"]}.svg" alt="" width="100" height="100" /></div>
<h2><a href="{w["slug"]}">{blog.inline(w["name"])}</a></h2>
<p>{blog.inline(w["summary"])}</p>
<a class="btn btn-green" href="{w["slug"]}#lesson-1" aria-label="{e(f"Start lesson 1 of {w['name']}")}">Start lesson 1</a>
{lesson_list(w, w["slug"])}
</li>''' for n, w in enumerate(WEB['courses']))
    return shared(page_head('Free Islamic courses in short lessons | Hayya', description, url, ld)) + f'''
  <main class="doc courses-home">
    <div class="wrap">
      <h1>Courses</h1>
      <p class="lede">Learn about Islam in short lessons, free to read here. Each one shows you the ayahs and hadiths it comes from.</p>

      <ol class="course-rows">
{rows}
      </ol>
    </div>
  </main>

{shared(blog.FOOT)}
</body>
</html>
'''


def main():
    for web in WEB['courses']:
        out = course_page(web)
        if '—' in out:
            raise SystemExit(f'{web["id"]}: an em dash on the page. This is public copy.')
        (ROOT / f'courses/{web["slug"]}.html').write_text(out)
        print('wrote', f'courses/{web["slug"]}.html')
    (ROOT / 'courses/index.html').write_text(index_page())
    print('wrote courses/index.html')


if __name__ == '__main__':
    main()
