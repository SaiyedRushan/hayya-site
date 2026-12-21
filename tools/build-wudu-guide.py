#!/usr/bin/env python3
"""
Writes blog/how-to-make-wudu.html: the wudu guide, step by step, with how each of
the four madhabs classes every act. The per-step boxes and the table at the end
come from the same RULINGS below, so they can't disagree.

Rulings are each school's relied-upon (mu'tamad) position, read from its own books
(Nur al-Idah, al-Durr al-Mukhtar and Radd al-Muhtar; Mukhtasar Khalil with
al-Dardir, al-Qawanin al-Fiqhiyya, al-Risalah; Minhaj al-Talibin, al-Majmu',
'Umdat al-Salik; Zad al-Mustaqni' with al-Rawd al-Murbi', Kashshaf al-Qina',
Sharh Muntaha al-Iradat) on 26 November 2026. A scholar's check is still owed.

    python3 tools/build-wudu-guide.py
"""
import html
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SLUG = 'how-to-make-wudu'
SITE = 'https://hayyaprayer.com'
TITLE = 'How to make wudu, step by step, and what each madhab requires'
SUMMARY = ('Every step of wudu with a picture, and for each one, whether the Hanafi, Maliki, Shafiʿi and '
           'Hanbali madhabs count it as required, sunnah or recommended. With the Qur’an, hadith and fiqh '
           'books behind each ruling.')
# Shorter than TITLE and SUMMARY, for search results (the page itself shows TITLE and SUMMARY).
HEAD_TITLE = 'How to make wudu: 11 steps and what each madhab requires | Hayya'
DESCRIPTION = 'How to make wudu in 11 steps, with pictures, and whether the Hanafi, Maliki, Shafiʿi and Hanbali madhabs count each one as required or sunnah.'
DATE = '2026-11-26'
MODIFIED = '2026-11-27'
MINUTES = 10

MADHABS = ['Hanafi', 'Maliki', 'Shafiʿi', 'Hanbali']
MKEYS = ['hanafi', 'maliki', 'shafii', 'hanbali']  # what blog/madhab-filter.js and the URL use
KIND_TEXT = {'req': 'Required', 'sun': 'Sunnah', 'rec': 'Recommended', 'no': 'Not done'}

# In <head>: mark the page as having JS (the filter panel only shows then), and load the filter.
HEAD_JS = ('  <script>document.documentElement.classList.add(\'js\')</script>\n'
           '  <script src="madhab-filter.js" defer></script>\n')

# One row per act: label, then (kind, optional text) for Hanafi, Maliki, Shafi'i, Hanbali.
R = lambda k, t=None: (k, t or KIND_TEXT[k])
RULINGS = {
    'intention': ('Making the intention', [R('sun'), R('req'), R('req'), R('req')]),
    'bismillah': ('Saying Bismillah', [R('sun'), R('rec'), R('sun'), R('req', 'Required if you remember')]),
    'hands': ('Washing the hands first', [R('sun'), R('sun'), R('sun'), R('sun')]),
    'siwak': ('Using a siwak', [R('sun'), R('rec'), R('sun'), R('sun')]),
    'mouth': ('Rinsing the mouth', [R('sun'), R('sun'), R('sun'), R('req')]),
    'nose_in': ('Sniffing water into the nose', [R('sun'), R('sun'), R('sun'), R('req')]),
    'nose_out': ('Blowing it out', [R('rec'), R('sun'), R('sun'), R('sun')]),
    'face': ('Washing the face', [R('req'), R('req'), R('req'), R('req')]),
    'beard': ('Fingers through a thick beard', [R('sun'), R('no', 'Not needed'), R('sun'), R('sun')]),
    'arms': ('Washing the arms, elbows included', [R('req'), R('req'), R('req'), R('req')]),
    'fingers': ('Water between the fingers', [R('sun'), R('req'), R('sun'), R('sun')]),
    'right': ('Right side first', [R('rec'), R('rec'), R('sun'), R('sun')]),
    'head_min': ('How much of the head you must wipe', [R('req', 'A quarter'), R('req', 'All of it'), R('req', 'Any part'), R('req', 'All of it')]),
    'head_all': ('Wiping the whole head', [R('sun'), R('req'), R('sun'), R('req')]),
    'ears': ('Wiping the ears', [R('sun'), R('sun'), R('sun'), R('req')]),
    'ears_water': ('Fresh water for the ears', [R('no', 'Not needed'), R('sun'), R('sun'), R('sun')]),
    'neck': ('Wiping the back of the neck', [R('rec'), R('no', 'Disliked'), R('no', 'Not sunnah'), R('no', 'Not sunnah')]),
    'feet': ('Washing the feet, ankles included', [R('req'), R('req'), R('req'), R('req')]),
    'toes': ('Between the toes', [R('sun'), R('rec'), R('sun'), R('sun')]),
    'shahadah': ('The shahadah after wudu', [R('rec'), R('rec'), R('sun'), R('sun')]),
    'rakahs': ('Two rakʿahs after wudu', [R('rec'), R('rec'), R('sun'), R('sun')]),
    'three': ('Washing each part 3 times', [R('sun'), R('rec'), R('sun'), R('sun')]),
    'order': ('Keeping this order', [R('sun'), R('sun'), R('req'), R('req')]),
    'gap': ('No long gap between parts', [R('sun'), R('req', 'Required if you remember'), R('sun'), R('req')]),
    'rub': ('Rubbing each part', [R('sun'), R('req'), R('sun'), R('sun')]),
}

SN = 'https://sunnah.com/'
def h(ref, label):
    return f'<a href="{SN}{ref}" target="_blank" rel="noopener">{label}</a>'
Q56 = '<a href="https://quran.com/5/6" target="_blank" rel="noopener">Qur’an 5:6</a>'

IMG = lambda name, alt: f'''<picture>
              <source srcset="img/{name}.webp" type="image/webp" />
              <img src="img/{name}.jpg" width="800" height="600" loading="lazy" decoding="async" alt="{html.escape(alt)}" />
            </picture>'''

# Drawn close-ups for the steps that have no illustration.
SVG_FONT = 'font-family="Figtree, -apple-system, Segoe UI, sans-serif"'
HEAD_SVG = f'''<svg viewBox="0 0 800 600" role="img" aria-labelledby="head-t" {SVG_FONT}>
              <title id="head-t">A head seen from above. A gold arrow runs from the front hairline to the back of the head, and a white arrow runs back to the front.</title>
              <rect width="800" height="600" fill="#ECE3CF"/>
              <ellipse cx="258" cy="305" rx="20" ry="38" fill="#DDA77A"/>
              <ellipse cx="542" cy="305" rx="20" ry="38" fill="#DDA77A"/>
              <ellipse cx="400" cy="300" rx="148" ry="190" fill="#DDA77A"/>
              <ellipse cx="400" cy="318" rx="146" ry="172" fill="#2B2622"/>
              <path d="M370 172 V452" stroke="#E3C983" stroke-width="14" stroke-linecap="round" fill="none"/>
              <path d="M352 440 L370 476 L388 440 Z" fill="#E3C983"/>
              <path d="M430 456 V196" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" fill="none"/>
              <path d="M412 208 L430 172 L448 208 Z" fill="#FFFFFF"/>
              <text x="400" y="88" text-anchor="middle" font-size="26" font-weight="700" fill="#0C2B21">Front of the head</text>
              <text x="400" y="540" text-anchor="middle" font-size="26" font-weight="700" fill="#0C2B21">Back of the head</text>
              <circle cx="96" cy="272" r="18" fill="#C9A24B"/><text x="96" y="281" text-anchor="middle" font-size="22" font-weight="700" fill="#0C2B21">1</text>
              <text x="70" y="322" font-size="23" fill="#0C2B21">Front to back</text>
              <circle cx="704" cy="272" r="18" fill="#FFFFFF" stroke="#0C2B21" stroke-width="2"/><text x="704" y="281" text-anchor="middle" font-size="22" font-weight="700" fill="#0C2B21">2</text>
              <text x="730" y="322" text-anchor="end" font-size="23" fill="#0C2B21">Back to front</text>
              <text x="400" y="580" text-anchor="middle" font-size="19" fill="#56655C">Seen from above. Take your cap off first.</text>
            </svg>'''

EARS_SVG = f'''<svg viewBox="0 0 800 600" role="img" aria-labelledby="ears-t" {SVG_FONT}>
              <title id="ears-t">An ear seen from the side. A gold arrow shows the index finger wiping inside the ear, and a green arrow shows the thumb wiping behind it.</title>
              <rect width="800" height="600" fill="#ECE3CF"/>
              <path d="M0 40 H560 C640 90 668 200 660 320 C652 450 600 540 520 600 H0 Z" fill="#DDA77A"/>
              <path d="M0 40 H560 C625 80 655 150 662 230 C600 205 520 190 430 178 C300 160 160 150 0 160 Z" fill="#2B2622"/>
              <path d="M452 206 C522 192 572 238 568 302 C565 350 538 372 522 402 C510 424 494 442 468 436 C444 430 442 402 454 380 C436 364 428 334 430 302 C432 252 424 214 452 206 Z" fill="#E2B088" stroke="#B9835C" stroke-width="3"/>
              <path d="M468 258 C506 252 528 284 522 316 C518 342 496 354 478 348 C460 342 464 320 472 306 C480 292 466 280 468 258 Z" fill="#C88F63"/>
              <ellipse cx="482" cy="318" rx="10" ry="13" fill="#8A5A3C"/>
              <path d="M300 300 C360 300 420 306 462 316" stroke="#C9A24B" stroke-width="12" stroke-linecap="round" fill="none"/>
              <path d="M452 300 L484 318 L450 334 Z" fill="#C9A24B"/>
              <path d="M600 470 C612 410 606 300 588 240" stroke="#1F5A43" stroke-width="12" stroke-linecap="round" fill="none" stroke-dasharray="2 22"/>
              <path d="M572 256 L584 222 L606 252 Z" fill="#1F5A43"/>
              <rect x="40" y="262" width="250" height="78" rx="14" fill="#FFFDF8"/>
              <text x="60" y="296" font-size="22" font-weight="700" fill="#0C2B21">Index finger</text>
              <text x="60" y="326" font-size="21" fill="#0C2B21">inside the ear</text>
              <rect x="508" y="486" width="250" height="78" rx="14" fill="#FFFDF8"/>
              <text x="528" y="520" font-size="22" font-weight="700" fill="#0C2B21">Thumb</text>
              <text x="528" y="550" font-size="21" fill="#0C2B21">behind the ear</text>
            </svg>'''

FOOT = 'M265 150 L268 360 C262 400 236 430 240 462 C243 482 262 490 290 490 L655 490 C700 490 712 466 702 450 C692 436 652 428 612 418 C530 398 440 372 400 338 C386 326 380 300 380 270 L378 150 Z'
FEET_SVG = f'''<svg viewBox="0 0 800 600" role="img" aria-labelledby="feet-t" {SVG_FONT}>
              <title id="feet-t">A right foot seen from the side. Blue shading covers the whole foot up to a dashed line just above the ankle bone. Arrows point to the heel and to the gaps between the toes.</title>
              <defs>
                <clipPath id="foot-clip"><path d="{FOOT}"/></clipPath>
                <clipPath id="wet-clip"><rect x="0" y="296" width="800" height="304"/></clipPath>
                <pattern id="wet" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#CFE9F7"/><rect width="7" height="16" fill="#7CC0E6"/></pattern>
              </defs>
              <rect width="800" height="600" fill="#ECE3CF"/>
              <path d="{FOOT}" fill="#DDA77A"/>
              <g clip-path="url(#foot-clip)"><rect x="0" y="296" width="800" height="304" fill="url(#wet)" opacity=".85"/></g>
              <path d="{FOOT}" fill="none" stroke="#2F8FC7" stroke-width="5" clip-path="url(#wet-clip)"/>
              <ellipse cx="362" cy="346" rx="17" ry="13" fill="#C88F63"/>
              <path d="M652 452 C660 462 660 474 654 484 M672 448 C680 458 681 471 676 482 M690 450 C697 458 698 468 694 478" stroke="#B9835C" stroke-width="3" fill="none" stroke-linecap="round"/>
              <path d="M248 60 H396 V150 C396 162 386 170 374 170 H270 C258 170 248 162 248 150 Z" fill="#173F31"/>
              <path d="M210 296 H430" stroke="#0C2B21" stroke-width="3" stroke-dasharray="10 8"/>
              <text x="446" y="292" font-size="23" font-weight="700" fill="#0C2B21">Up to here:</text>
              <text x="446" y="322" font-size="21" fill="#0C2B21">the ankle bone is included</text>
              <path d="M150 520 C190 520 214 508 236 486" stroke="#1F5A43" stroke-width="8" stroke-linecap="round" fill="none"/>
              <path d="M222 478 L246 474 L238 498 Z" fill="#1F5A43"/>
              <text x="40" y="552" font-size="21" fill="#0C2B21">Don’t miss the heel</text>
              <path d="M640 548 C664 532 674 512 672 494" stroke="#1F5A43" stroke-width="8" stroke-linecap="round" fill="none"/>
              <path d="M660 498 L672 474 L686 498 Z" fill="#1F5A43"/>
              <text x="760" y="582" text-anchor="end" font-size="21" fill="#0C2B21">Little finger between the toes</text>
            </svg>'''

SHAHADAH_AR = 'أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ'
TAWWABIN_AR = 'اللَّهُمَّ اجْعَلْنِي مِنَ التَّوَّابِينَ وَاجْعَلْنِي مِنَ الْمُتَطَهِّرِينَ'

STEPS = [
    dict(title='Make your intention, then say Bismillah',
         pic=f'''<div class="say-card small"><p class="say-ar" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ</p><p class="say-tr">Bismillāh: in the name of Allah</p></div>''',
         body='<p>Intend in your heart that you are making wudu for prayer. You don’t have to say the intention out loud. Then say Bismillāh.</p>',
         rows=['intention', 'bismillah'],
         notes=['Maliki and Shafiʿi: the intention has to be there when you start washing your face.',
                'Hanbali: if you forget Bismillah, your wudu still counts. If you leave it out on purpose, it doesn’t.'],
         evidence=f'“Actions are only by intentions”: {h("bukhari:1", "Bukhari 1")}, {h("muslim:1907a", "Muslim 1907a")}. “There is no wudu for one who does not mention the name of Allah over it”: {h("abudawud:101", "Abu Dawud 101")}, {h("tirmidhi:25", "Tirmidhi 25")}. Each chain of this second hadith is weak; many scholars accept it because the chains support each other.'),
    dict(title='Wash your hands up to the wrists, 3 times',
         pic=IMG('wudu-hands', 'A young man in a kufi and green kurta washes his hands under a tap. His face is left blank.'),
         body='<p>Wash both hands up to the wrists, rubbing them together under the water.</p>',
         rows=['hands'],
         notes=['Hanbali: after waking from a night’s sleep, washing them 3 times is required.'],
         evidence=f'ʿUthman showing how the Prophet ﷺ made wudu: {h("bukhari:159", "Bukhari 159")}, {h("muslim:226a", "Muslim 226a")}.'),
    dict(title='Rinse your mouth, 3 times',
         pic=IMG('wudu-mouth', 'The same young man brings a handful of water to his mouth.'),
         body='<p>Take water in your right hand, move it around your mouth and spit it out. Use a siwak before this if you have one. Hanafi and Maliki scholars say your finger will do if you don’t. If you are fasting, rinse gently so no water goes down your throat.</p>',
         rows=['mouth', 'siwak'],
         notes=['Hanbali: the mouth and nose count as part of the face, so rinsing them is required.'],
         evidence=f'{h("bukhari:159", "Bukhari 159")}, {h("muslim:226a", "Muslim 226a")}. The siwak “with every prayer”: {h("bukhari:887", "Bukhari 887")}, {h("muslim:252", "Muslim 252")}.'),
    dict(title='Rinse your nose, 3 times',
         pic=IMG('wudu-nose', 'The young man brings water to his nose with his right hand, the fingers of his left hand raised to blow it out.'),
         body='<p>Sniff a little water into your nose with your right hand, then blow it out with your left. The Hanafi way takes a fresh handful for the nose. The Shafiʿi way takes one handful for both, mouth then nose, three times.</p>',
         rows=['nose_in', 'nose_out'],
         notes=[],
         evidence=f'“Sniff water deeply into the nose, unless you are fasting”: {h("abudawud:142", "Abu Dawud 142")}, {h("tirmidhi:788", "Tirmidhi 788")}.'),
    dict(title='Wash your face, 3 times',
         pic=IMG('wudu-face', 'The young man spreads water over his face with both hands.'),
         body='<p>Wash from where your hair normally starts down to under your chin, and from one ear to the other. If your beard is thick, wash over it and run wet fingers through it. If it is thin, the water has to reach the skin underneath.</p>',
         rows=['face', 'beard'],
         notes=['Maliki: with a thin beard, running your fingers through it is required.'],
         evidence=f'{Q56}.'),
    dict(title='Wash your arms, elbows included, right first, 3 times',
         pic=IMG('wudu-arms', 'The young man washes his forearm under the tap, rubbing water towards the elbow with his other hand.'),
         body='<p>Wash from your fingertips to just past the elbow, right arm first, then the left. Let water run between your fingers.</p>',
         rows=['arms', 'fingers', 'right'],
         notes=[],
         evidence=f'{Q56}. Between the fingers: {h("abudawud:142", "Abu Dawud 142")}, {h("tirmidhi:38", "Tirmidhi 38")}. Starting with the right: {h("bukhari:168", "Bukhari 168")}, {h("muslim:268a", "Muslim 268a")}.'),
    dict(title='Wipe your head',
         pic=HEAD_SVG,
         body='<p>Wet your hands, put them at the front of your hairline, pass them back to the nape of your neck, then bring them back to the front. Take your cap off first: the wipe has to touch your hair.</p>',
         rows=['head_min', 'head_all'],
         notes=['Shafiʿi: wiping the head 3 times is sunnah. In the other three madhabs you wipe it once.'],
         evidence=f'{Q56}. ʿAbdullah ibn Zayd describing the wipe from front to back and back again: {h("bukhari:185", "Bukhari 185")}, {h("muslim:235a", "Muslim 235")}.'),
    dict(title='Wipe your ears',
         pic=EARS_SVG,
         body='<p>With wet hands, put your index fingers inside your ears and wipe behind them with your thumbs, both ears at once.</p>',
         rows=['ears', 'ears_water'],
         notes=['Hanafi: use the water left on your hands from wiping your head.',
                'Hanbali: the ears count as part of the head, so wiping them is required.'],
         evidence=f'Ibn ʿAbbas: “inside with his index fingers and outside with his thumbs”: {h("nasai:102", "Nasaʾi 102")}, {h("ibnmajah:439", "Ibn Majah 439")}. “The ears are part of the head”: {h("tirmidhi:37", "Tirmidhi 37")}, {h("ibnmajah:443", "Ibn Majah 443")}; scholars differ on how strong it is.'),
    dict(title='The back of the neck: Hanafi only',
         pic=None,
         body='<p>Hanafi scholars recommend wiping the back of your neck with the backs of your fingers. The other three madhabs don’t count it as part of wudu: Maliki scholars call it disliked, and al-Nawawi of the Shafiʿi madhab called it an innovation. Wiping the front of the throat isn’t part of wudu in any of the four.</p>',
         rows=['neck'],
         notes=[],
         evidence=f'The hadith used for it, {h("abudawud:132", "Abu Dawud 132")}, was graded weak by al-Albani and Ibn Hajar. Al-Nawawi, al-Majmuʿ.'),
    dict(title='Wash your feet, ankles included, right first, 3 times',
         pic=FEET_SVG,
         body='<p>Wash each foot to just above the ankle bone, right foot first. Rub your heels, and pass your little finger between your toes.</p>',
         rows=['feet', 'toes'],
         notes=[],
         evidence=f'{Q56}. “Woe to the heels from the Fire”: {h("bukhari:60", "Bukhari 60")}, {h("muslim:241a", "Muslim 241a")}.'),
    dict(title='After wudu: the shahadah, and two rakʿahs',
         pic=f'''<div class="say-card"><p class="say-ar" lang="ar" dir="rtl">{SHAHADAH_AR}</p><p class="say-tr">Ashhadu an lā ilāha illā-llāhu waḥdahū lā sharīka lah, wa ashhadu anna Muḥammadan ʿabduhū wa rasūluh.</p><p class="say-en">I bear witness that there is no god but Allah alone, with no partner, and I bear witness that Muhammad is His servant and His Messenger.</p></div>''',
         body=f'<p>The Prophet ﷺ said that whoever makes wudu well and then says this, the eight gates of Paradise are opened for them, to enter by whichever they wish.</p><p>Some also add: <span class="ar" lang="ar" dir="rtl">{TAWWABIN_AR}</span> “O Allah, make me one of those who repent and one of those who purify themselves.” Al-Tirmidhi said its chain has problems; al-Albani graded it authentic.</p><p>Then pray two rakʿahs, unless it is one of the times when voluntary prayer isn’t offered.</p>',
         rows=['shahadah', 'rakahs'],
         notes=['Shafiʿi: you can pray these two rakʿahs even at those times.'],
         evidence=f'The shahadah: {h("muslim:234b", "Muslim 234b")}. The addition: {h("tirmidhi:55", "Tirmidhi 55")}. Two rakʿahs: {h("bukhari:159", "Bukhari 159")}, {h("muslim:226a", "Muslim 226a")}; Bilal: {h("bukhari:1149", "Bukhari 1149")}, {h("muslim:2458", "Muslim 2458")}.'),
]

WHOLE_ROWS = ['three', 'order', 'gap', 'rub']


# How much water: rows of 1-litre bottles. (dark, light) = the main figure and the top of its range.
BOTTLE = 'M7.5 1h5v5.5c0 1.6 4.5 2.4 4.5 6.5v23.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 3 36.5V13c0-4.1 4.5-4.9 4.5-6.5z'
WATER_ROWS = [
    ('wudu', True, 'The Prophet’s ﷺ wudu', '1 mudd: about ¾ of a litre', 0.75, 0.75),
    ('wudu', False, 'Wudu at a mosque tap, measured in Indonesia', '2.5 litres on average; up to 3.7', 2.47, 3.73),
    ('wudu', False, 'A bathroom tap left running for one minute', '8.3 litres', 8.3, 8.3),
    ('ghusl', True, 'The Prophet’s ﷺ ghusl', '1 saʿ to 5 mudd: about 3 to 3¾ litres', 3.0, 3.75),
    ('ghusl', False, 'One minute under a standard shower', '9.5 litres', 9.46, 9.46),
    ('ghusl', False, 'A 5-minute shower', 'about 47 litres', 47.3, 47.3),
]


def bottles(dark, light):
    out = []
    for i in range(math.ceil(max(dark, light) - 1e-9)):
        d = max(0.0, min(1.0, dark - i))
        l = max(0.0, min(1.0, light - i))
        rects = ''
        if l > d:
            rects += f'<rect class="w2" x="0" y="{39 - l * 31:.1f}" width="20" height="{l * 31:.1f}"/>'
        if d > 0:
            rects += f'<rect class="w1" x="0" y="{39 - d * 31:.1f}" width="20" height="{d * 31:.1f}"/>'
        out.append(f'<svg class="btl" viewBox="0 0 20 40"><g clip-path="url(#btl-clip)">{rects}</g><path class="btl-o" d="{BOTTLE}"/></svg>')
    return ''.join(out)


def water_html():
    groups = []
    for g, title in (('wudu', 'Wudu'), ('ghusl', 'Ghusl')):
        rows = ''.join(
            f'<li class="wrow{" is-sunnah" if sunnah else ""}"><p class="wrow-label"><strong>{html.escape(label)}</strong><span>{html.escape(value)}</span></p>'
            f'<div class="btls" aria-hidden="true">{bottles(d, l)}</div></li>'
            for gg, sunnah, label, value, d, l in WATER_ROWS if gg == g)
        groups.append(f'<h3>{title}</h3><ul class="wrows">{rows}</ul>')
    defs = (f'<svg width="0" height="0" class="svg-defs" aria-hidden="true" focusable="false">'
            f'<defs><clipPath id="btl-clip"><path d="{BOTTLE}"/></clipPath></defs></svg>')
    key = (f'<p class="water-key"><span class="key-btl">{bottles(1, 1)}</span>Each bottle is 1 litre. '
           f'<span class="key-btl">{bottles(0.4, 1)}</span>Light blue is the top of the range.</p>')
    caption = ('<figcaption>Litres for a mudd and a saʿ are the conversions given by Darul Iftaa Zambia; others give '
               'a mudd as 0.69 or 0.78 litres. Tap and shower flows are the US standard figures from the EPA.</figcaption>')
    return f'<figure class="water">\n          {defs}\n          {key}\n          {"".join(groups)}\n          {caption}\n        </figure>'


def chip(kind, text, tag='span'):
    return f'<{tag} class="chip {kind}">{html.escape(text)}</{tag}>'


def madhab_row(key, rulings=None):
    """One act's four boxes. data-m / data-k let madhab-filter.js hide and fade them."""
    label, cells = (rulings or RULINGS)[key]
    items = ''.join(
        f'<li class="mcell" data-m="{mk}" data-k="{k}"><span class="mname">{m}</span>{chip(k, t)}</li>'
        for mk, m, (k, t) in zip(MKEYS, MADHABS, cells))
    return (f'<div class="mrow"><p class="mrow-label">{html.escape(label)}</p>'
            f'<ul class="mgrid" aria-label="{html.escape(label)}, by madhab">{items}</ul></div>')


def mset(keys, rulings=None, indent='          '):
    """A group of acts. When the filter hides all of them, its message line says so."""
    if not keys:
        return ''
    rows = f'\n{indent}  '.join(madhab_row(k, rulings) for k in keys)
    return f'<div class="mset">\n{indent}  {rows}\n{indent}  <p class="mf-none" hidden></p>\n{indent}</div>'


def note_html(n):
    """A note that opens with madhab names ("Maliki and Shafiʿi: ...") hides with those madhabs."""
    head = n.split(':', 1)[0] if ':' in n else ''
    words = [x for x in head.replace(',', ' ').split() if x != 'and']
    ms = [MKEYS[MADHABS.index(x)] for x in words if x in MADHABS]
    tag = f' data-ms="{" ".join(ms)}"' if ms and len(ms) == len(words) else ''
    return f'<p class="mnote"{tag}>{html.escape(n)}</p>'


def step_html(s, i):
    pic = f'<figure class="wstep-pic">{s["pic"]}</figure>' if s['pic'] else ''
    notes = ''.join(note_html(n) for n in s['notes'])
    return f'''        <li class="wstep" id="step-{i}">
          <h3>{html.escape(s["title"])}</h3>
          {pic}
          {s["body"]}
          {mset(s["rows"])}
          {notes}
          <p class="evidence"><span>Evidence:</span> {s["evidence"]}</p>
        </li>'''


TICK = ('<svg class="mf-tick" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5"/>'
        '<path d="M5.4 9.3l2.4 2.4 4.8-5.1"/></svg>')


def filter_panel(total):
    """The toggles above the table. Shown only with JS; blog/madhab-filter.js does the rest."""
    def opt(group, v, label):
        data = f' data-v="{v}"' if v else ''
        return (f'<button type="button" class="mf-opt" data-group="{group}"{data} '
                f'aria-pressed="{"false" if v else "true"}">{TICK}{html.escape(label)}</button>')
    ms = opt('m', None, 'All four') + ''.join(opt('m', k, n) for k, n in zip(MKEYS, MADHABS))
    ks = opt('k', None, 'Every act') + ''.join(opt('k', k, KIND_TEXT[k]) for k in ['req', 'sun', 'rec', 'no'])
    return f'''<div class="mf" id="mf">
        <div class="mf-row" role="group" aria-labelledby="mf-m"><p class="mf-label" id="mf-m">Madhab</p><div class="mf-opts">{ms}</div></div>
        <div class="mf-row" role="group" aria-labelledby="mf-k"><p class="mf-label" id="mf-k">Show</p><div class="mf-opts">{ks}</div></div>
        <p class="mf-status" aria-live="polite">Showing all {total} acts, for all four madhabs.</p>
      </div>'''


def table_html(groups, rulings, aria):
    """groups: (title, keys, anchor). Each group title links down to its step."""
    head = ''.join(f'<th scope="col" data-m="{mk}">{m}</th>' for mk, m in zip(MKEYS, MADHABS))
    body = []
    for title, keys, anchor in groups:
        name = f'<a href="#{anchor}">{html.escape(title)}</a>' if anchor else html.escape(title)
        body.append(f'<tr class="group"><th colspan="5" scope="rowgroup">{name}</th></tr>')
        for k in keys:
            label, cells = rulings[k]
            tds = ''.join(f'<td data-m="{mk}" data-k="{kk}">{chip(kk, t)}</td>' for mk, (kk, t) in zip(MKEYS, cells))
            body.append(f'<tr><th scope="row">{html.escape(label)}</th>{tds}</tr>')
    rows = '\n            '.join(body)
    return f'''<div class="mtable-wrap" tabindex="0" role="region" aria-label="{html.escape(aria)}">
          <table class="mtable">
            <thead><tr><th scope="col">What you do</th>{head}</tr></thead>
            <tbody>
            {rows}
            </tbody>
          </table>
        </div>
        <p class="mf-empty" hidden></p>'''


def compare_html(groups, rulings, aria, thing):
    """The section with the toggles and the table under them."""
    total = sum(len(keys) for _, keys, _ in groups)
    return f'''<h2 id="compare">Every act in one table</h2>
      <p>Pick your madhab to see only its rulings, or pick two to compare them. Pick Required to see only what your {thing} can’t count without. The steps below change to match.</p>
      {filter_panel(total)}
      {table_html(groups, rulings, aria)}'''


# Above the steps: says what the filter is hiding, once something is picked.
FILTER_NOTE = '<p class="mf-note" hidden><span></span> <a href="#compare">Change this</a></p>'


def legend_html():
    items = [
        ('req', 'Your wudu doesn’t count without it. The books call it fard, rukn, wajib or a condition (shart).'),
        ('sun', 'The Prophet ﷺ did it regularly. You’re rewarded for it, and your wudu still counts if you miss it.'),
        ('rec', 'Good and rewarded, but less stressed than a sunnah: mustahabb, mandub, fadila or adab.'),
        ('no', 'Not part of wudu in that madhab, or disliked (makruh).'),
    ]
    lis = ''.join(f'<li>{chip(k, KIND_TEXT[k])}<span>{html.escape(t)}</span></li>' for k, t in items)
    return f'<ul class="legend">{lis}</ul>'


def page():
    hand = (ROOT / 'blog/hifz-with-claude.html').read_text()
    nav = hand[hand.index('  <nav class="site-nav">'):hand.index('  </nav>') + len('  </nav>')]
    foot = hand[hand.index('  <footer class="site-foot">'):hand.index('  </footer>') + len('  </footer>')]
    icons = hand[hand.index('  <link rel="icon"'):hand.index('  <meta property="og:type"')]
    badges = hand[hand.index('<div class="store-badges">', hand.index('callout bridge')):]
    badges = badges[:badges.index('</div>') + len('</div>')]
    url = f'{SITE}/blog/{SLUG}'
    e = lambda s: html.escape(s, quote=True)
    steps = '\n'.join(step_html(s, i) for i, s in enumerate(STEPS, 1))
    groups = [(f'{i}. {s["title"]}', s['rows'], f'step-{i}') for i, s in enumerate(STEPS, 1)] + [
        ('The whole wudu', WHOLE_ROWS, 'whole')]
    ld = json.dumps({
        '@context': 'https://schema.org', '@type': 'BlogPosting', 'headline': TITLE, 'description': DESCRIPTION,
        'datePublished': DATE, 'dateModified': MODIFIED, 'url': url, 'mainEntityOfPage': url,
        'image': f'{SITE}/blog/img/wudu-hands.jpg', 'inLanguage': 'en',
        'author': {'@type': 'Organization', 'name': 'Hayya', 'url': f'{SITE}/'},
        'publisher': {'@type': 'Organization', 'name': 'Hayya', 'url': f'{SITE}/',
                      'logo': {'@type': 'ImageObject', 'url': f'{SITE}/assets/icon-512.png'}},
    }, ensure_ascii=False)
    whole = mset(WHOLE_ROWS, indent='      ')
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{e(HEAD_TITLE)}</title>
  <meta name="description" content="{e(DESCRIPTION)}" />
  <link rel="canonical" href="{url}" />
  <meta name="theme-color" content="#0c2b21" />

{icons}  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Hayya" />
  <meta property="og:title" content="{e(HEAD_TITLE)}" />
  <meta property="og:description" content="{e(DESCRIPTION)}" />
  <meta property="og:url" content="{url}" />
  <meta property="og:image" content="{SITE}/blog/img/wudu-hands.jpg" />
  <meta name="twitter:card" content="summary_large_image" />

  <script type="application/ld+json">
  {ld}
  </script>

  <link rel="stylesheet" href="../styles.css" />
  <link rel="stylesheet" href="blog.css" />
{HEAD_JS}</head>
<body>
{nav}

  <main class="doc">
    <article class="wrap post wudu" data-mf>
      <p class="post-crumb"><a href="./">Hayya blog</a></p>
      <h1>{html.escape(TITLE)}</h1>
      <p class="lede">{html.escape(SUMMARY)}</p>
      <p class="post-meta"><time datetime="{DATE}">26 November 2026</time><span>{MINUTES} min read</span></p>
      <figure class="post-verse">
        <p class="verse-ar" lang="ar" dir="rtl">يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِذَا قُمْتُمْ إِلَى ٱلصَّلَوٰةِ فَٱغْسِلُوا۟ وُجُوهَكُمْ وَأَيْدِيَكُمْ إِلَى ٱلْمَرَافِقِ وَٱمْسَحُوا۟ بِرُءُوسِكُمْ وَأَرْجُلَكُمْ إِلَى ٱلْكَعْبَيْنِ</p>
        <figcaption>O you who have believed, when you rise to [perform] prayer, wash your faces and your forearms to the elbows and wipe over your heads and wash your feet to the ankles. <span class="verse-ref">Al-Māʾidah 5:6</span></figcaption>
      </figure>

      <p>Wudu is the washing you do before salah. Allah names four parts of it in the Qur’an: the face, the arms up to the elbows, wiping the head, and the feet up to the ankles. Everything else comes from how the Prophet ﷺ made wudu, and that is where the four madhabs differ. One counts an act as required, another as sunnah, another as only recommended.</p>
      <p>Below, a table lists every act with each madhab’s ruling, and you can narrow it to your own madhab. After it, each step has a picture, how to do it, and boxes showing how each madhab classes it. The steps follow the order most people learn, which is the order the Prophet ﷺ is reported to have used. For the full-body wash, see the <a href="how-to-do-ghusl">ghusl guide</a>.</p>

      <h2>What the four labels mean</h2>
      {legend_html()}
      <p class="mnote">Each madhab uses its own words for these. This guide groups them into four so you can compare.</p>

      {compare_html(groups, RULINGS, 'Every act of wudu by madhab', 'wudu')}

      <h2>Before you start</h2>
      <p>Use clean water, and make sure nothing stops it reaching your skin, such as nail polish, paint or glue. Water has to touch every part you wash, in all four madhabs.</p>

      <h2>Step by step</h2>
      {FILTER_NOTE}
      <ol class="wsteps">
{steps}
      </ol>

      <h2 id="whole">Rules for the whole wudu</h2>
      <p>Washing each part once is the minimum, in all four madhabs. The Prophet ﷺ washed once, twice and three times ({h("bukhari:157", "Bukhari 157")}, {h("bukhari:158", "158")}, {h("bukhari:159", "159")}). Washing more than three times is disliked: he said whoever does more “has done wrong and transgressed” ({h("nasai:140", "Nasaʾi 140")}, {h("abudawud:135", "Abu Dawud 135")}). “No long gap” means washing each part before the one before it has dried.</p>
      {whole}

      <h2 id="how-much-water">How much water the Prophet ﷺ used</h2>
      <p>Anas said the Prophet ﷺ made wudu with one mudd of water, and ghusl with one saʿ, up to five mudd ({h("bukhari:201", "Bukhari 201")}, {h("muslim:325b", "Muslim 325b")}). Safinah reported the same ({h("muslim:326a", "Muslim 326a")}). Once he made wudu from a vessel holding two-thirds of a mudd ({h("abudawud:94", "Abu Dawud 94")}, {h("nasai:74", "Nasaʾi 74")}).</p>
      <p>A mudd is a measure of volume, roughly what two cupped hands hold: about ¾ of a litre. A saʿ is four mudd, about 3 litres. Here is that next to the water we use now.</p>
        {water_html()}
      <p>A study at a mosque in Indonesia measured 35 people making wudu: 2.47 litres each on average, and those who left the tap running used the most. A tap left running for one minute pours out enough water for the Prophet ﷺ to make wudu 11 times, and one minute of a standard shower is about three times his ghusl with one saʿ.</p>
      <p>No madhab sets a mudd as the amount you must use. What matters is that water reaches every part you wash, and wasting water is disliked in all four. Turning the tap off while you wash, or using a jug, gets you close to the sunnah.</p>

      <h2>Where the four differ most</h2>
      <ul>
        <li>The intention is required in the Maliki, Shafiʿi and Hanbali madhabs, and sunnah in the Hanafi madhab.</li>
        <li>How much of the head to wipe: a quarter (Hanafi), any part (Shafiʿi), all of it (Maliki and Hanbali).</li>
        <li>The Hanbali madhab counts rinsing the mouth and nose, wiping the ears, and Bismillah (if you remember) as required.</li>
        <li>The Maliki madhab counts rubbing, water between the fingers, and no long gap (if you remember) as required.</li>
        <li>Keeping the order is required only in the Shafiʿi and Hanbali madhabs.</li>
      </ul>

      <h2>Which one should you follow?</h2>
      <p>These are the relied-upon positions of each madhab, taken from its own books. Every school also has minority views, and a few of these points are debated inside the school. If you follow a madhab, follow its rulings, and ask a teacher of that madhab when you’re unsure.</p>

      <h2>References</h2>
      <div class="refs">
        <h3>Qur’an and hadith</h3>
        <p>{Q56} (Sahih International translation). Hadith numbers follow <a href="https://sunnah.com" target="_blank" rel="noopener">sunnah.com</a>; each one is linked where it is cited above.</p>
        <h3>Water amounts</h3>
        <p>Mudd and saʿ in litres: <a href="https://islamqa.org/hanafi/daruliftaazambia/134538/sunnah-amount-of-water-for-wudhu/" target="_blank" rel="noopener">Darul Iftaa Zambia</a> (750 ml and 3 litres), <a href="https://islamweb.net/en/fatwa/96559/minimum-amount-of-water-needed-for-ablution" target="_blank" rel="noopener">IslamWeb</a> (0.688 litres, and no minimum amount in the view of al-Shafiʿi and most scholars, citing Ibn Qudamah), <a href="https://islamqa.org/hanafi/tafseer-raheemi/179374/sunnah-amount-of-water-in-wuzu/" target="_blank" rel="noopener">Darul Uloom’s measure</a> (775 ml). Wudu measured at a mosque tap: Widoretno and Ardiansyah, <a href="https://doi.org/10.55606/jurritek.v4i3.6842" target="_blank" rel="noopener">“Analysis of the Efficiency of Using Water for Wudu in Modern Mosque Plumbing Systems”</a>, <cite>Jurnal Riset Rumpun Ilmu Teknik</cite> 4(3), 2025. Tap and shower flows: US EPA WaterSense, <a href="https://www.epa.gov/watersense/bathroom-faucets" target="_blank" rel="noopener">bathroom faucets</a> (2.2 gallons a minute standard) and <a href="https://www.epa.gov/watersense/showerheads" target="_blank" rel="noopener">showerheads</a> (2.5 gallons a minute standard).</p>
        <h3>Hanafi</h3>
        <p>al-Shurunbulali, <cite>Nur al-Idah</cite> (in English as <cite>The Light of Clarification</cite>, translated by Wesam Charkawi) and <cite>Maraqi al-Falah</cite>; al-Haskafi, <cite>al-Durr al-Mukhtar</cite>; Ibn ʿAbidin, <cite>Radd al-Muhtar</cite>. On the neck: <a href="https://seekersguidance.org/answers/hanafi-fiqh/what-is-the-ruling-of-wiping-the-neck-in-wudu/" target="_blank" rel="noopener">SeekersGuidance</a>.</p>
        <h3>Maliki</h3>
        <p>Ibn Abi Zayd al-Qayrawani, <cite>al-Risalah</cite> (<a href="https://www.iium.edu.my/deed/lawbase/risalah_maliki/book04.html" target="_blank" rel="noopener">English translation</a>); Khalil, <cite>al-Mukhtasar</cite>, with al-Dardir’s <cite>al-Sharh al-Kabir</cite>; Ibn Juzayy, <cite>al-Qawanin al-Fiqhiyya</cite>.</p>
        <h3>Shafiʿi</h3>
        <p>al-Nawawi, <cite>Minhaj al-Talibin</cite> and <cite>al-Majmuʿ</cite>; Ibn al-Naqib, <cite>ʿUmdat al-Salik</cite> (in English as <cite>Reliance of the Traveller</cite>); al-Khatib al-Shirbini, <cite>Mughni al-Muhtaj</cite>. On the neck: <a href="https://islamqa.org/shafii/qibla-shafii/34003/is-it-recommended-to-wipe-the-back-of-the-neck-in-the-shafii-school/" target="_blank" rel="noopener">Shaykh Amjad Rasheed</a>.</p>
        <h3>Hanbali</h3>
        <p>al-Hajjawi, <cite>Zad al-Mustaqniʿ</cite>, with al-Buhuti’s <cite>al-Rawd al-Murbiʿ</cite>; Marʿi al-Karmi, <cite>Dalil al-Talib</cite>; al-Buhuti, <cite>Kashshaf al-Qinaʿ</cite> and <cite>Sharh Muntaha al-Iradat</cite>; Ibn Qudamah, <cite>al-Mughni</cite>.</p>
        <p class="mnote">The Arabic texts were read in the <a href="https://github.com/OpenITI" target="_blank" rel="noopener">OpenITI</a> digital editions.</p>
      </div>

      <div class="callout bridge">
        <p><strong>In Hayya.</strong> Hayya rings your phone like a call at each prayer time, so you have time to make wudu and pray on time. It also shows the times when voluntary prayer isn’t offered, for those two rakʿahs. Hayya is free, with no ads.</p>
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
