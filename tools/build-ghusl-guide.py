#!/usr/bin/env python3
"""
Writes blog/how-to-do-ghusl.html: ghusl step by step, with how each of the four
madhabs classes every act. It borrows the wudu guide's pieces (the boxes, the
litre bottles, the hadith links) so the two pages look and behave the same.

Rulings are each school's relied-upon position, read on 26 November 2026 from
Nur al-Idah, Maraqi al-Falah, al-Durr al-Mukhtar and Radd al-Muhtar; Mukhtasar
Khalil with al-Dardir and al-Dasuqi, al-Qawanin al-Fiqhiyya and al-Risalah;
Minhaj al-Talibin, al-Majmu', 'Umdat al-Salik and Mughni al-Muhtaj; Zad
al-Mustaqni' with al-Rawd al-Murbi', Kashshaf al-Qina', Sharh Muntaha al-Iradat
and Dalil al-Talib. A scholar's check is still owed.

    python3 tools/build-ghusl-guide.py
"""
import html
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location('wudu', ROOT / 'tools/build-wudu-guide.py')
wudu = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(wudu)
chip, bottles, BOTTLE, h, R, MADHABS, KIND_TEXT = (
    wudu.chip, wudu.bottles, wudu.BOTTLE, wudu.h, wudu.R, wudu.MADHABS, wudu.KIND_TEXT)

SLUG = 'how-to-do-ghusl'
SITE = 'https://hayyaprayer.com'
TITLE = 'How to do ghusl, step by step, and what each madhab requires'
SUMMARY = ('When ghusl is required, how the Prophet ﷺ did it step by step, and for each step whether the '
           'Hanafi, Maliki, Shafiʿi and Hanbali madhabs count it as required, sunnah or recommended.')
DATE = '2026-11-26'
MINUTES = 9

RULINGS = {
    'intention': ('Making the intention', [R('sun'), R('req'), R('req'), R('req')]),
    'bismillah': ('Saying Bismillah', [R('sun'), R('rec'), R('sun'), R('req', 'Required if you remember')]),
    'hands': ('Washing the hands first', [R('sun'), R('sun'), R('sun'), R('sun')]),
    'private': ('Washing the private parts first', [R('sun'), R('rec'), R('sun'), R('sun')]),
    'wudu_first': ('Making wudu first', [R('sun'), R('rec'), R('sun'), R('sun')]),
    'mouth': ('Rinsing the mouth', [R('req'), R('sun'), R('sun'), R('req')]),
    'nose': ('Rinsing the nose', [R('req'), R('sun'), R('sun'), R('req')]),
    'hair': ('Water to every hair and its roots', [R('req'), R('req'), R('req'), R('req')]),
    'head3': ('Pouring over the head 3 times', [R('sun'), R('rec'), R('sun'), R('sun')]),
    'right': ('Right side first', [R('sun'), R('rec'), R('sun'), R('sun')]),
    'body': ('Washing the whole body', [R('req'), R('req'), R('req'), R('req')]),
    'braids_j': ('Undoing braids after janabah', [R('no', 'Not needed'), R('no', 'Not needed'), R('no', 'Only if water can’t reach'), R('no', 'Not needed')]),
    'braids_p': ('Undoing braids after a period', [R('no', 'Not needed'), R('no', 'Not needed'), R('no', 'Only if water can’t reach'), R('req')]),
    'three': ('Washing 3 times', [R('sun'), R('rec', 'The head only'), R('sun'), R('sun')]),
    'rub': ('Rubbing the body', [R('sun'), R('req'), R('sun'), R('sun')]),
    'gap': ('No long gap', [R('sun'), R('req', 'Required if you remember'), R('sun'), R('sun')]),
    'order': ('A fixed order', [R('no', 'Not required'), R('no', 'Not required'), R('no', 'Not required'), R('no', 'Not required')]),
    'as_wudu': ('Ghusl also counts as wudu', [('yes', 'Yes'), ('yes', 'Yes'), ('yes', 'Yes'), ('cond', 'If you intend both')]),
    'new_muslim': ('Ghusl on becoming Muslim', [R('rec'), R('rec'), R('sun'), R('req')]),
    'friday': ('Ghusl for Jumuʿah', [R('sun'), R('sun'), R('sun'), R('rec')]),
    'eid': ('Ghusl for the two Eids', [R('sun'), R('rec'), R('sun'), R('rec')]),
}

ICON = {
    'intention': '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    'hands': '<path class="fl-water" d="M7 4c2 3 3 4.5 3 6a3 3 0 0 1-6 0c0-1.5 1-3 3-6zM17 4c2 3 3 4.5 3 6a3 3 0 0 1-6 0c0-1.5 1-3 3-6zM12 12c2 3 3 4.5 3 6a3 3 0 0 1-6 0c0-1.5 1-3 3-6z"/>',
    'clean': '<rect x="3.5" y="9" width="17" height="10" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="5" r="1.8" class="fl-water"/><circle cx="13" cy="3.6" r="1.3" class="fl-water"/><circle cx="17" cy="5.6" r="1.6" class="fl-water"/>',
    'wudu': '<path class="fl-water" d="M10 3c3.2 4.4 5 7 5 9.4a5 5 0 0 1-10 0C5 10 6.8 7.4 10 3z"/><path d="M14.5 17.5l2.2 2.2 4.3-4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    'head': '<path d="M4 8h9l3-3h3v3l-3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path class="fl-water" d="M20.5 12.5c.9 1.3 1.4 2 1.4 2.7a1.4 1.4 0 0 1-2.8 0c0-.7.5-1.4 1.4-2.7z"/>',
    'sides': '<rect x="4" y="3" width="16" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3v18" stroke="currentColor" stroke-width="1.8"/><rect x="12.9" y="3.9" width="6.2" height="16.2" rx="2.2" class="fl-water"/>',
    'body': '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 12.2l2.7 2.7L16.3 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    'feet': '<ellipse cx="8.5" cy="13" rx="3" ry="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="15.5" cy="11" rx="3" ry="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
}
FLOW = [('intention', 'Intention'), ('hands', 'Hands, 3 times'), ('clean', 'Private parts'), ('wudu', 'Wudu'),
        ('head', 'Head, 3 times'), ('sides', 'Right, then left'), ('body', 'Whole body'), ('feet', 'Feet, if left')]

STEPS = [
    dict(title='Make your intention, then say Bismillah',
         body='<p>Intend in your heart that you are doing ghusl to lift the state that requires it. You don’t have to say it out loud.</p>',
         rows=['intention', 'bismillah'],
         notes=['Shafiʿi: the intention has to be there when water first touches your body.'],
         evidence=f'“Actions are only by intentions”: {h("bukhari:1", "Bukhari 1")}.'),
    dict(title='Wash your hands, 3 times',
         body='<p>Pour water over your hands and wash them before putting them into any water you’re using.</p>',
         rows=['hands'], notes=[],
         evidence=f'Maymunah: “he washed his hands two or three times”: {h("bukhari:265", "Bukhari 265")}, {h("muslim:317a", "Muslim 317a")}.'),
    dict(title='Wash your private parts with your left hand',
         body='<p>Wash away any impurity, then wash that hand well. The Prophet ﷺ rubbed his hand on the ground or a wall after this; soap does the same job now.</p>',
         rows=['private'],
         notes=['In every madhab, anything that stops water reaching the skin, such as paint or glue, has to be removed first.'],
         evidence=f'Maymunah: {h("bukhari:274", "Bukhari 274")}, {h("bukhari:265", "Bukhari 265")}, {h("muslim:317a", "Muslim 317a")}.'),
    dict(title='Make wudu, as you would for prayer',
         body='<p>Do a full wudu, rinsing your mouth and nose. You can leave your feet until the very end, as Maymunah saw the Prophet ﷺ do.</p>',
         rows=['wudu_first', 'mouth', 'nose'],
         notes=['Hanafi and Hanbali: rinsing the mouth and nose is required in ghusl. Hanafis count it as only sunnah in wudu, so this is easy to miss.',
                'Maliki: wash each wudu part once here; three times is disliked in ghusl.',
                'Hanafi: Nur al-Idah says leave your feet for last only if you are standing where the water collects.'],
         evidence=f'ʿAʾishah: “he washed his hands, then made wudu as for prayer”: {h("bukhari:248", "Bukhari 248")}, {h("muslim:316a", "Muslim 316a")}. The feet at the end: {h("bukhari:249", "Bukhari 249")}.'),
    dict(title='Wet the roots of your hair, then pour water over your head 3 times',
         body='<p>Put your wet fingers into your hair so the water reaches the roots, then pour three handfuls of water over your head.</p>',
         rows=['hair', 'head3'],
         notes=['Braided hair has its own rules: see “If your hair is braided” below.'],
         evidence=f'ʿAʾishah: “he put his fingers in the water and moved the roots of his hair with them, then poured three handfuls over his head”: {h("bukhari:248", "Bukhari 248")}, {h("muslim:316a", "Muslim 316a")}.'),
    dict(title='Pour water over your right side, then your left',
         body='<p>Start with your right shoulder and the right side of your body, then the left.</p>',
         rows=['right'],
         notes=['Hanafi: after the head, the right shoulder, then the left.'],
         evidence=f'The Prophet ﷺ liked to start with the right in purifying himself: {h("bukhari:168", "Bukhari 168")}, {h("muslim:268a", "Muslim 268a")}.'),
    dict(title='Wash your whole body, and check the places water misses',
         body='<p>Water has to reach every hair and all of your skin. Check inside your navel and your ears, your armpits, behind your knees, between your toes, the folds of your skin, and under anything tight such as a ring.</p>',
         rows=['body'],
         notes=['Maliki: you don’t have to move a ring, even a tight one.'],
         evidence=f'ʿAʾishah: “then he poured water over his whole body”: {h("bukhari:248", "Bukhari 248")}.'),
    dict(title='Wash your feet, if you left them',
         body='<p>Step away from where the water collected, and wash your feet.</p>',
         rows=[], notes=[],
         evidence=f'Maymunah: “he moved away from that place and washed his feet”: {h("bukhari:249", "Bukhari 249")}, {h("bukhari:274", "Bukhari 274")}.'),
]

WATER_ROWS = [r for r in wudu.WATER_ROWS if r[0] == 'ghusl']


def madhab_row(key):
    label, cells = RULINGS[key]
    items = ''.join(f'<li class="mcell"><span class="mname">{m}</span>{chip(k, t)}</li>' for m, (k, t) in zip(MADHABS, cells))
    return (f'<div class="mrow"><p class="mrow-label">{html.escape(label)}</p>'
            f'<ul class="mgrid" aria-label="{html.escape(label)}, by madhab">{items}</ul></div>')


def step_html(s):
    rows = '\n          '.join(madhab_row(r) for r in s['rows'])
    notes = ''.join(f'<p class="mnote">{html.escape(n)}</p>' for n in s['notes'])
    return f'''        <li class="wstep">
          <h3>{html.escape(s["title"])}</h3>
          {s["body"]}
          {rows}
          {notes}
          <p class="evidence"><span>Evidence:</span> {s["evidence"]}</p>
        </li>'''


def flow_html():
    tiles = ''.join(f'<li><svg viewBox="0 0 24 24" aria-hidden="true">{ICON[k]}</svg>{html.escape(t)}</li>' for k, t in FLOW)
    return f'<ol class="flow" aria-label="The order of ghusl">{tiles}</ol>'


def legend_html():
    items = [
        ('req', 'Your ghusl doesn’t count without it. The books call it fard, rukn, wajib or a condition (shart).'),
        ('sun', 'The Prophet ﷺ did it regularly. You’re rewarded for it, and your ghusl still counts if you miss it.'),
        ('rec', 'Good and rewarded, but less stressed than a sunnah: mustahabb, mandub, fadila or adab.'),
        ('no', 'Not part of ghusl in that madhab, not needed, or disliked (makruh).'),
    ]
    lis = ''.join(f'<li>{chip(k, KIND_TEXT[k])}<span>{html.escape(t)}</span></li>' for k, t in items)
    return f'<ul class="legend">{lis}</ul>'


def table_html():
    groups = [(s['title'], s['rows']) for s in STEPS if s['rows']] + [
        ('If your hair is braided', ['braids_j', 'braids_p']),
        ('The whole ghusl', ['three', 'rub', 'gap', 'order', 'as_wudu']),
        ('When ghusl is sunnah, or required for some', ['new_muslim', 'friday', 'eid'])]
    head = ''.join(f'<th scope="col">{m}</th>' for m in MADHABS)
    body = []
    for title, keys in groups:
        body.append(f'<tr class="group"><th colspan="5" scope="rowgroup">{html.escape(title)}</th></tr>')
        for k in keys:
            label, cells = RULINGS[k]
            body.append(f'<tr><th scope="row">{html.escape(label)}</th>' + ''.join(f'<td>{chip(kk, t)}</td>' for kk, t in cells) + '</tr>')
    rows = '\n            '.join(body)
    return f'''<div class="mtable-wrap" tabindex="0" role="region" aria-label="Every act of ghusl by madhab">
          <table class="mtable">
            <thead><tr><th scope="col">What you do</th>{head}</tr></thead>
            <tbody>
            {rows}
            </tbody>
          </table>
        </div>'''


def water_html():
    rows = ''.join(
        f'<li class="wrow{" is-sunnah" if sunnah else ""}"><p class="wrow-label"><strong>{html.escape(label)}</strong><span>{html.escape(value)}</span></p>'
        f'<div class="btls" aria-hidden="true">{bottles(d, l)}</div></li>'
        for _, sunnah, label, value, d, l in WATER_ROWS)
    defs = (f'<svg width="0" height="0" class="svg-defs" aria-hidden="true" focusable="false">'
            f'<defs><clipPath id="btl-clip"><path d="{BOTTLE}"/></clipPath></defs></svg>')
    key = (f'<p class="water-key"><span class="key-btl">{bottles(1, 1)}</span>Each bottle is 1 litre. '
           f'<span class="key-btl">{bottles(0.4, 1)}</span>Light blue is the top of the range.</p>')
    return (f'<figure class="water">\n          {defs}\n          {key}\n          <ul class="wrows">{rows}</ul>\n'
            '          <figcaption>A saʿ and a mudd in litres are the conversions given by Darul Iftaa Zambia (3 litres and 750 ml). '
            'Shower flow is the US standard showerhead figure from the EPA.</figcaption>\n        </figure>')


def page():
    hand = (ROOT / 'blog/hifz-with-claude.html').read_text()
    nav = hand[hand.index('  <nav class="site-nav">'):hand.index('  </nav>') + len('  </nav>')]
    foot = hand[hand.index('  <footer class="site-foot">'):hand.index('  </footer>') + len('  </footer>')]
    icons = hand[hand.index('  <link rel="icon"'):hand.index('  <meta property="og:type"')]
    badges = hand[hand.index('<div class="store-badges">', hand.index('callout bridge')):]
    badges = badges[:badges.index('</div>') + len('</div>')]
    url = f'{SITE}/blog/{SLUG}'
    e = lambda s: html.escape(s, quote=True)
    ld = json.dumps({
        '@context': 'https://schema.org', '@type': 'BlogPosting', 'headline': TITLE, 'description': SUMMARY,
        'datePublished': DATE, 'dateModified': DATE, 'url': url, 'mainEntityOfPage': url,
        'image': f'{SITE}/assets/og-image.png', 'inLanguage': 'en',
        'author': {'@type': 'Organization', 'name': 'Hayya', 'url': f'{SITE}/'},
        'publisher': {'@type': 'Organization', 'name': 'Hayya', 'url': f'{SITE}/',
                      'logo': {'@type': 'ImageObject', 'url': f'{SITE}/assets/icon-512.png'}},
    }, ensure_ascii=False)
    steps = '\n'.join(step_html(s) for s in STEPS)
    whole = '\n        '.join(madhab_row(r) for r in ['three', 'rub', 'gap', 'order'])
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{e(TITLE)} | Hayya</title>
  <meta name="description" content="{e(SUMMARY)}" />
  <link rel="canonical" href="{url}" />
  <meta name="theme-color" content="#0c2b21" />

{icons}  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Hayya" />
  <meta property="og:title" content="{e(TITLE)}" />
  <meta property="og:description" content="{e(SUMMARY)}" />
  <meta property="og:url" content="{url}" />
  <meta property="og:image" content="{SITE}/assets/og-image.png" />
  <meta name="twitter:card" content="summary_large_image" />

  <script type="application/ld+json">
  {ld}
  </script>

  <link rel="stylesheet" href="../styles.css" />
  <link rel="stylesheet" href="blog.css" />
</head>
<body>
{nav}

  <main class="doc">
    <article class="wrap post wudu">
      <p class="post-crumb"><a href="./">Hayya blog</a></p>
      <h1>{html.escape(TITLE)}</h1>
      <p class="lede">{html.escape(SUMMARY)}</p>
      <p class="post-meta"><time datetime="{DATE}">26 November 2026</time><span>{MINUTES} min read</span></p>
      <figure class="post-verse">
        <p class="verse-ar" lang="ar" dir="rtl">وَإِن كُنتُمْ جُنُبًا فَٱطَّهَّرُوا۟</p>
        <figcaption>And if you are in a state of janābah, then purify yourselves. <span class="verse-ref">Al-Māʾidah 5:6</span></figcaption>
      </figure>

      <p>Ghusl is washing your whole body with water after janabah, a period, or bleeding after childbirth, so that you can pray again. In every madhab it comes down to water reaching all of your body. Around that, the Prophet ﷺ had a set way of doing it, and the four madhabs class its parts differently.</p>
      <p>Each step below has how to do it and four boxes showing how each madhab classes it. Ghusl includes a full wudu, so the <a href="how-to-make-wudu.html">wudu guide</a> has the detail for that step.</p>

      <h2>When ghusl is required</h2>
      <ul>
        <li>After sexual intercourse, even if nothing comes out.</li>
        <li>After semen comes out, awake or in a wet dream.</li>
        <li>When a period ends, and when bleeding after childbirth ends.</li>
      </ul>
      <p>The madhabs differ on the details, such as whether semen has to come out with pleasure, and on becoming Muslim. The Hanbali madhab makes ghusl required for every new Muslim; the other three only if they were in one of the states above.</p>
        {madhab_row('new_muslim')}
        {madhab_row('friday')}
        {madhab_row('eid')}
      <p class="mnote">Jumuʿah: “Whoever makes wudu on Friday, that is fine, and whoever does ghusl, ghusl is better” ({h("tirmidhi:497", "Tirmidhi 497")}, {h("abudawud:354", "Abu Dawud 354")}). Some hadith call it wajib ({h("bukhari:879", "Bukhari 879")}); the four madhabs read that as strongly stressed, not required.</p>

      <h2>What the four labels mean</h2>
      {legend_html()}

      <h2>The least that counts, in each madhab</h2>
      <p>If you’re short of time or water, this is what has to happen for your ghusl to count. Everything else in the steps below adds reward.</p>
      <ul class="minimum">
        <li><strong>Hanafi</strong>Rinse your mouth, rinse your nose, and wash your whole body once. The intention isn’t needed for it to count.</li>
        <li><strong>Maliki</strong>Make the intention, and wash your whole body, rubbing it and running your fingers through your hair, without a long gap.</li>
        <li><strong>Shafiʿi</strong>Make the intention, and get water onto every hair and all of your skin.</li>
        <li><strong>Hanbali</strong>Make the intention, say Bismillah if you remember, and wash your whole body, inside your mouth and nose included.</li>
      </ul>

      <h2>The order, at a glance</h2>
      {flow_html()}

      <h2>Step by step</h2>
      <ol class="wsteps">
{steps}
      </ol>

      <h2>If your hair is braided</h2>
      <p>Umm Salamah asked the Prophet ﷺ whether she had to undo her tight braids for ghusl. He said: “No, it is enough for you to pour three handfuls of water over your head, then pour water over yourself, and you are purified” ({h("muslim:330a", "Muslim 330a")}, {h("tirmidhi:105", "Tirmidhi 105")}).</p>
        {madhab_row('braids_j')}
        {madhab_row('braids_p')}
      <p class="mnote">In every madhab the water still has to reach the roots. Hanafi: men with braids have to undo them. Maliki: braids that are very tight, or plaited with many threads, are undone.</p>

      <h2>Rules for the whole ghusl</h2>
      <p>Washing once is the minimum, in all four madhabs. Wasting water is disliked in all four too.</p>
        {whole}

      <h2>Does ghusl count as wudu?</h2>
      <p>After ghusl you can pray without a new wudu, as long as nothing broke your wudu after you washed those parts.</p>
        {madhab_row('as_wudu')}
      <p class="mnote">Hanbali: ghusl lifts the wudu state too only if you intended both, or intended to pray. If you intended ghusl for janabah alone, make wudu before you pray.</p>

      <h2>How much water the Prophet ﷺ used</h2>
      <p>He did ghusl with one saʿ of water, up to five mudd: about 3 to 3¾ litres ({h("bukhari:201", "Bukhari 201")}, {h("muslim:325b", "Muslim 325b")}, {h("muslim:326a", "Muslim 326a")}).</p>
        {water_html()}
      <p>One minute of a standard shower uses about three times his ghusl with one saʿ. Turning the shower off while you wash, or filling a bucket, gets you much closer to the sunnah. The <a href="how-to-make-wudu.html#how-much-water">wudu guide</a> has the same comparison for wudu.</p>

      <h2>Every act in one table</h2>
      {table_html()}

      <h2>Which one should you follow?</h2>
      <p>These are the relied-upon positions of each madhab, taken from its own books. Every school also has minority views, and a few of these points are debated inside the school, such as undoing braids after a period in the Hanbali madhab. If you follow a madhab, follow its rulings, and ask a teacher of that madhab when you’re unsure.</p>

      <h2>References</h2>
      <div class="refs">
        <h3>Qur’an and hadith</h3>
        <p><a href="https://quran.com/5/6" target="_blank" rel="noopener">Qur’an 5:6</a> and <a href="https://quran.com/4/43" target="_blank" rel="noopener">4:43</a> (Sahih International translation). Hadith numbers follow <a href="https://sunnah.com" target="_blank" rel="noopener">sunnah.com</a>; each one is linked where it is cited above.</p>
        <h3>Water amounts</h3>
        <p><a href="https://islamqa.org/hanafi/daruliftaazambia/134538/sunnah-amount-of-water-for-wudhu/" target="_blank" rel="noopener">Darul Iftaa Zambia</a> (a saʿ is 3 litres). US EPA WaterSense, <a href="https://www.epa.gov/watersense/showerheads" target="_blank" rel="noopener">showerheads</a> (2.5 gallons a minute standard).</p>
        <h3>Hanafi</h3>
        <p>al-Shurunbulali, <cite>Nur al-Idah</cite> and <cite>Maraqi al-Falah</cite>; al-Haskafi, <cite>al-Durr al-Mukhtar</cite>; Ibn ʿAbidin, <cite>Radd al-Muhtar</cite>.</p>
        <h3>Maliki</h3>
        <p>Khalil, <cite>al-Mukhtasar</cite>, with al-Dardir’s <cite>al-Sharh al-Kabir</cite> and al-Dasuqi’s <cite>Hashiyah</cite>; Ibn Juzayy, <cite>al-Qawanin al-Fiqhiyya</cite>; Ibn Abi Zayd al-Qayrawani, <cite>al-Risalah</cite>.</p>
        <h3>Shafiʿi</h3>
        <p>al-Nawawi, <cite>Minhaj al-Talibin</cite> and <cite>al-Majmuʿ</cite>; Ibn al-Naqib, <cite>ʿUmdat al-Salik</cite>; al-Khatib al-Shirbini, <cite>Mughni al-Muhtaj</cite>.</p>
        <h3>Hanbali</h3>
        <p>al-Hajjawi, <cite>Zad al-Mustaqniʿ</cite>, with al-Buhuti’s <cite>al-Rawd al-Murbiʿ</cite>; al-Buhuti, <cite>Kashshaf al-Qinaʿ</cite> and <cite>Sharh Muntaha al-Iradat</cite>; Marʿi al-Karmi, <cite>Dalil al-Talib</cite>.</p>
        <p class="mnote">The Arabic texts were read in the <a href="https://github.com/OpenITI" target="_blank" rel="noopener">OpenITI</a> digital editions.</p>
      </div>

      <div class="callout bridge">
        <p><strong>In Hayya.</strong> Hayya rings your phone like a call at each prayer time, including Fajr, so you have time for ghusl and still pray on time. Hayya is free, with no ads.</p>
        {badges}
      </div>
    </article>
  </main>

{foot}
</body>
</html>
'''


if __name__ == '__main__':
    (ROOT / f'blog/{SLUG}.html').write_text(page())
    print(f'wrote blog/{SLUG}.html')
