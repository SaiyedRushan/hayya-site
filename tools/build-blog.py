#!/usr/bin/env python3
"""
Writes the blog from data/blog.json:

  blog/index.html      every post, newest first, the newest one as a large card
  blog/<slug>.html     one page per post, except posts marked "handwritten",
                       which keep their own hand-made page (the hifz guide)

Post bodies are blocks (heading, paragraph, list, callout), the same model the
Learn Quran site uses, so a post can be copied across as it is. Inline text takes
**bold**, *italic* and [links](https://...), and runs of Arabic are set in Amiri, a
size up. A link to another site opens in a new tab.

A post with a "source" was first published elsewhere: its page links there and
names it as the canonical URL, so search engines don't treat it as a copy.

"headTitle" and "description" are optional: shorter versions of the title and
summary for search results and link previews. The page itself keeps the full ones.

Run from the repo root after editing data/blog.json:

    python3 tools/build-blog.py
"""
import html
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://hayyaprayer.com'
POSTS = json.loads((ROOT / 'data/blog.json').read_text())['posts']

ARABIC = '؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿'
ARABIC_RUN = re.compile(f'([{ARABIC}][{ARABIC}\\s]*)')
TAG = re.compile(r'(<[^>]+>)')
# [words](address): a full https address, a site path (/x) or another post's slug.
# No quotes or spaces in the address, so it can never break out of href="".
LINK = re.compile(r'\[([^\]]+)\]\((https?://[^\s)"<>]+|/[^\s)"<>]*|[a-z0-9-]+)\)')

STORE_IOS = 'https://apps.apple.com/ca/app/hayya-prayer-alarm/id6795738268'
STORE_PLAY = 'https://play.google.com/store/apps/details?id=com.saiyedrushan.hayya'


def nice_date(iso):
    d = date.fromisoformat(iso)
    return f'{d.day} {d.strftime("%B")} {d.year}'


def inline(text):
    """Escapes the text, then turns links, **bold**, *italic* and Arabic runs into markup."""
    out = html.escape(text, quote=False)

    def link(m):
        words, href = m.group(1), m.group(2)
        external = ' target="_blank" rel="noopener"' if href.startswith('http') else ''
        return f'<a href="{href}"{external}>{words}</a>'

    out = LINK.sub(link, out)
    out = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', out)
    out = re.sub(r'\*([^*]+)\*', r'<em>\1</em>', out)

    def wrap(part):
        def one(m):
            run = m.group(1)
            core = run.rstrip()
            return f'<span class="ar" lang="ar" dir="rtl">{core}</span>{run[len(core):]}'
        return ARABIC_RUN.sub(one, part)

    return ''.join(p if p.startswith('<') else wrap(p) for p in TAG.split(out))


def block(b):
    kind = b['type']
    if kind == 'heading':
        return f'      <h2>{inline(b["text"])}</h2>'
    if kind == 'paragraph':
        return f'      <p>{inline(b["text"])}</p>'
    if kind == 'list':
        items = '\n'.join(f'        <li>{inline(i)}</li>' for i in b['items'])
        return f'      <ul>\n{items}\n      </ul>'
    if kind == 'callout':
        attr = f'\n        <footer>{inline(b["attribution"])}</footer>' if b.get('attribution') else ''
        quote = b['label'] in ('Hadith', "Qur'an")
        body = f'<blockquote>{inline(b["text"])}</blockquote>' if quote else f'<p>{inline(b["text"])}</p>'
        return (f'      <aside class="quote-card{" is-quote" if quote else ""}">\n'
                f'        <p class="quote-label">{inline(b["label"])}</p>\n'
                f'        {body}{attr}\n      </aside>')
    raise ValueError(f'unknown block type {kind}')


def verse(post, cls):
    return (f'<figure class="{cls}">\n'
            f'        <p class="verse-ar" lang="ar" dir="rtl">{html.escape(post["arabic"])}</p>\n'
            f'        <figcaption>{html.escape(post["arabicMeaning"])} <span class="verse-ref">{html.escape(post["arabicRef"])}</span></figcaption>\n'
            f'      </figure>')


def meta(post):
    return (f'<time datetime="{post["date"]}">{nice_date(post["date"])}</time>'
            f'<span>{post["readingMinutes"]} min read</span>')


# The nav, footer and head icons, taken from the hand-made post so every blog page matches.
HAND = (ROOT / 'blog/hifz-with-claude.html').read_text()
NAV = HAND[HAND.index('  <nav class="site-nav">'):HAND.index('  </nav>') + len('  </nav>')]
FOOT = HAND[HAND.index('  <footer class="site-foot">'):HAND.index('  </footer>') + len('  </footer>')]
ICONS = HAND[HAND.index('  <link rel="icon"'):HAND.index('  <meta property="og:type"')]

BADGES = f'''<div class="store-badges">
          <a href="{STORE_IOS}" aria-label="Download Hayya on the App Store" target="_blank" rel="noopener">
            <img src="../assets/badge-app-store.svg" alt="Download on the App Store" width="138" height="46" />
          </a>
          <a href="{STORE_PLAY}" aria-label="Get Hayya on Google Play" target="_blank" rel="noopener">
            <img src="../assets/badge-google-play.png" alt="Get it on Google Play" width="154" height="46" />
          </a>
        </div>'''


def head(title, description, canonical, url, og_type, extra=''):
    e = lambda s: html.escape(s, quote=True)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{e(title)}</title>
  <meta name="description" content="{e(description)}" />
  <link rel="canonical" href="{e(canonical)}" />
  <meta name="theme-color" content="#0c2b21" />

{ICONS}  <meta property="og:type" content="{og_type}" />
  <meta property="og:site_name" content="Hayya" />
  <meta property="og:title" content="{e(title.removesuffix(' | Hayya'))}" />
  <meta property="og:description" content="{e(description)}" />
  <meta property="og:url" content="{e(url)}" />
  <meta property="og:image" content="{SITE}/assets/og-image.png" />
  <meta name="twitter:card" content="summary_large_image" />
{extra}
  <link rel="stylesheet" href="../styles.css" />
  <link rel="stylesheet" href="blog.css" />
</head>
<body>
{NAV}
'''


def post_page(p):
    url = f'{SITE}/blog/{p["slug"]}'
    ld = {
        '@context': 'https://schema.org', '@type': 'BlogPosting',
        'headline': p['title'], 'description': p.get('description', p['summary']),
        'datePublished': p['date'], 'dateModified': p['date'],
        'url': url, 'mainEntityOfPage': p.get('source', url), 'inLanguage': 'en',
        'image': f'{SITE}/assets/og-image.png',
        'author': {'@type': 'Organization', 'name': 'Hayya', 'url': f'{SITE}/'},
        'publisher': {'@type': 'Organization', 'name': 'Hayya', 'url': f'{SITE}/',
                      'logo': {'@type': 'ImageObject', 'url': f'{SITE}/assets/icon-512.png'}},
    }
    if p.get('source'):
        ld['isBasedOn'] = p['source']
    extra = ('\n  <script type="application/ld+json">\n  '
             + json.dumps(ld, ensure_ascii=False) + '\n  </script>\n')
    source = (f'<span>First published on <a href="{p["source"]}" target="_blank" rel="noopener">Learn Quran</a></span>'
              if p.get('source') else '')
    body = '\n'.join(block(b) for b in p['body'])
    page = head(p.get('headTitle', f'{p["title"]} | Hayya'), p.get('description', p['summary']), p.get('source', url), url, 'article', extra)
    page += f'''
  <main class="doc">
    <article class="wrap post">
      <p class="post-crumb"><a href="./">Hayya blog</a></p>
      <h1>{inline(p["title"])}</h1>
      <p class="lede">{inline(p["summary"])}</p>
      <p class="post-meta">{meta(p)}{source}</p>
      {verse(p, "post-verse")}

{body}

      <div class="callout bridge">
        <p><strong>In Hayya.</strong> {html.escape(p["bridge"])} Hayya is free, with no ads.</p>
        {BADGES}
      </div>
    </article>
  </main>

{FOOT}
</body>
</html>
'''
    return page


def index_page(posts):
    first, rest = posts[0], posts[1:]
    rows = '\n'.join(f'''        <li>
          <a class="post-row" href="{p["slug"]}">
            <div class="row-text">
              <h2>{inline(p["title"])}</h2>
              <p class="row-summary">{inline(p["summary"])}</p>
              <p class="post-meta">{meta(p)}</p>
            </div>
            {verse(p, "row-verse")}
          </a>
        </li>''' for p in rest)
    page = head('Blog | Hayya', 'Guides from Hayya on salah and the Qur’an: memorising, tajweed, the stopping signs, and more.',
                f'{SITE}/blog/', f'{SITE}/blog/', 'website')
    page += f'''
  <main class="doc blog-home">
    <div class="wrap">
      <h1>Hayya blog</h1>
      <p class="lede">Guides on salah and the Qur’an, newest first.</p>

      <a class="featured" href="{first["slug"]}">
        <svg class="featured-star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 61 23 82 18 77 39 96 50 77 61 82 82 61 77 50 96 39 77 18 82 23 61 4 50 23 39 18 18 39 23Z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="50" cy="50" r="19" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
        {verse(first, "featured-verse")}
        <h2>{inline(first["title"])}</h2>
        <p class="featured-summary">{inline(first["summary"])}</p>
        <p class="post-meta">{meta(first)}</p>
        <span class="featured-go">Read the guide</span>
      </a>

      <ol class="post-rows">
{rows}
      </ol>
    </div>
  </main>

{FOOT}
</body>
</html>
'''
    return page


def main():
    posts = sorted(POSTS, key=lambda p: p['date'], reverse=True)  # stable: same-day posts keep file order
    for p in posts:
        if not p.get('handwritten'):
            (ROOT / f'blog/{p["slug"]}.html').write_text(post_page(p))
            print('wrote', f'blog/{p["slug"]}.html')
    (ROOT / 'blog/index.html').write_text(index_page(posts))
    print('wrote blog/index.html')


if __name__ == '__main__':
    main()
