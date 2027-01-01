# Hayya website

Static marketing + legal site for the [Hayya](https://apps.apple.com/ca/app/hayya-prayer-alarm/id6795738268) app. Plain HTML, CSS and one JavaScript module. No build step, no dependencies, and no requests to anyone else's servers except the city search, which only runs when a visitor searches.

Live at <https://hayyaprayer.com/>. The domain is registered at Porkbun, which points it at
GitHub Pages (four A and four AAAA records for the root, and `www` as a CNAME to
`saiyedrushan.github.io`). The `CNAME` file in this repo tells Pages to serve the site there.
The old address, saiyedrushan.github.io/hayya-site/, redirects to it, so the links already
in the app (share, support, and the `version.json` update check) keep working.

| Page | File | Use in the stores |
|---|---|---|
| Home | `index.html` | Website URL (store listing) |
| Privacy Policy | `privacy.html` | **Privacy policy URL (required)** |
| Features | `features.html`: Qur’an and app blocking, call styles, the lantern | None |
| What's new | `whats-new.html` | None |
| Support | `support.html` | Support / contact URL |
| Terms of Use | `terms.html` | Optional |
| Friend invite | `friend.html`, `friend.css`, `friend.js` | None |
| Duʿās | `duas.html`, its duʿās and topics written by `tools/build-static.py` | None |
| Courses | `courses/index.html` and a page per course, written by `tools/build-courses.py` | None |
| Blog | `blog/index.html` and a page per post, written by `tools/build-blog.py` | None |

## The friend invite page

`friend.html` is where an invite sent from the app's Friends page leads: `friend.html#ABCDE-23456`.
The code sits after the `#`, so it never reaches GitHub's logs. `friend.js` reads it, points the
button at `hayya://friend/<code>` and shows the code to copy. The code's letters are the app's own
(`src/lib/friends/model.ts`), so change both together. On a computer the page says to use a phone,
and without a whole code it says the link was cut off. It is `noindex` and left out of `sitemap.xml`
on purpose, and has no "Get the app" button at the top because the page's own button comes first.

## Store links

Both are hard-coded in `index.html` (hero + closing CTA, each with a "Works on Apple Watch" or
"Works on Wear OS" badge beside it that opens the same listing) and in the footer of every page:

- App Store: `https://apps.apple.com/ca/app/hayya-prayer-alarm/id6795738268`
- Google Play: `https://play.google.com/store/apps/details?id=com.saiyedrushan.hayya`

Both listings are public. Google Play went live on 2026-10-01.

## Assets

Everything under `assets/`, `screenshots/` and `collages/` is generated, so it can be
regenerated rather than hand-edited. Both scripts expect the app repo checked out beside
this one (`../hayya`), or take its path as an argument.

### Icons, favicons, and the social card

```bash
node tools/generate-icons.js
```

Draws the gold crescent + call-dot on Hayya's deep green using the *same geometry as the app
icons* (ported from the app repo's `scripts/generate-icons.js`), so the favicon in a browser
tab is the icon on the home screen. Pure Node, no image libraries. Writes:

| File | What it is |
|---|---|
| `favicon-16.png`, `favicon-32.png` | classic favicons, rendered at size rather than downscaled |
| `apple-touch-icon.png` | 180px, iOS home-screen icon |
| `icon-192.png`, `icon-512.png` | manifest icons; also the nav mark and hero icon |
| `crescent.png` | gold crescent on transparency, for the closing CTA |
| `og-image.png` | 1200×630 social card (crescent + HAYYA wordmark + tagline) |

`assets/favicon.svg` is hand-written to the same geometry and is what modern browsers use.
If the app icon ever changes, update both it and `tools/generate-icons.js`.

### Screenshots and collages

```bash
tools/sync-screenshots.sh [path-to-hayya-repo]
```

Two sets, both from the app repo's store art:

- **`screenshots/`**: ten App Store masters from `store/revamp/ios-1284x2778-raw`, resized
  to 600px wide, as a WebP (what browsers load) plus a PNG fallback. The `#how` section shows
  five of them, in a phone that follows the step you're reading.
- **`collages/`**: six wide feature collages from `store/revamp/collages`, resized to 1600px
  wide, as a WebP plus a **JPEG** fallback. Their large soft gradients cost far more as PNG
  than the artefacts cost as JPEG. One leads the call styles on `features.html`; the other five are the
  home page's `#tour` "A closer look" section.

Which files, and their order, are set at the top of the script. It falls back to the old
`store/screenshots-ios-1284x2778` folder if the revamp one isn't there. Needs `cwebp`
(`brew install webp`); `sips` is built into macOS.

### TV screens

```bash
tools/sync-tv.sh [path-to-hayya-tv-repo]
```

Writes `tv/` (five 1600x900 WebPs) from the TV app's store screenshots in
`../samsung-tv/hayya-tv/store`: four from `appletv/`, and the screensaver from the Android
TV set. The Shows and films capture is left out because its posters show people. The `#tv`
section on the home page shows them in a drawn TV, one per tab.

## The home page

`index.html` is the markup, `home.css` its styles (on top of the shared `styles.css`), and
`home.js` the moving parts:

- **Live prayer times** on an HTML copy of the app's home screen. Times come from
  `assets/vendor/adhan.esm.min.js`, the same adhan-js version the app uses (4.4.4), with the
  app's per-country method and Asr defaults copied into `home.js`. Update both together if
  the app's `methodByCountry.ts` or `madhabByCountry.ts` change. The first guess comes from
  the browser's time zone via `data/zones.json`, so it needs no permission and no request.
  "Use my exact location" asks the browser; the city search calls Open-Meteo's free
  geocoding API.
- **The reviews** (`#rev-strip`) are two rows that glide opposite ways and loop: long reviews in the
  first, the rest in the second. The row under the pointer or with keyboard focus stops while the
  other keeps going; a tap on a phone or the Pause button stops both. You can also drag a row. The cards come from `data/reviews.json`, newest
  first: add one there, run `tools/build-static.py`, and check the rating and the number of
  countries in the banner above. Those come from App Store Connect.
- **The preview call** plays `audio/ringtone-phone.mp3`; the call styles on `features.html` play all
  five. They're the app's own ringtones, encoded to MP3.
- **The Wear OS face picker** loads one of `watch/faces/*.webp` per choice. It moves to the next
  style every 3 seconds until a style is picked or the button under the watch is pressed.
- **The TV section** (`#tv`) swaps `tv/*.webp` in the drawn TV and the line under it from
  each tab's `data-src` and `data-cap`. The same tab code drives the watch screens.

Four sections moved off the home page on 2026-12-30 to make it shorter: What's new is
`whats-new.html`, and Qur'an and focus, call styles and the lantern are on `features.html`. Both
pages use `home.css` and `sections.js` (scroll reveals, ringtone player, timeline, picture rail),
which `home.js` imports too. Old links such as `/#new` are sent on by `MOVED` in `home.js`, and the
links under "A closer look" keep the pages one click from home for people and search engines.

The duʿās and the before-sleep checklist moved to `duas.html` on 2027-01-01, with their code in
`duas.js`. `confetti.js` is shared by both pages.

Fonts are the app's own, Amiri and Figtree, served from `assets/fonts/` (`assets/fonts.css`).

## The Ramadan timetable

`ramadan-timetable.html`, `ramadan.css` and `ramadan.js`: 30 days of times for a city, printed on one A4 page.
The address holds a searched city, so the page can be shared; someone's own location is never put there.

- `prayer-settings.js` has the app's calculation methods and the usual one for each country. Run
  `npx tsx tools/export-prayer-settings.mjs [path-to-hayya-repo]` when the app's country tables change, and copy
  any new method in by hand. It also adds 30 minutes to Umm al-Qura's Isha in Ramadan, which the app didn't on
  2027-01-01. `home.js` still has its own older copy of these tables.
- **For next Ramadan:** change `YEAR`, `STARTS`, the default start and the month in `dayOf()` in `ramadan.js`, the dates in
  `tools/build-ramadan.mjs` and the page's text, then run `node tools/build-ramadan.mjs`. Keep the address.

### Search engines and AI assistants

- `tools/build-static.py` writes the duʿās into `duas.html`, the reviews and the FAQ's structured
  data (schema.org `FAQPage`, from the visible FAQ) into `index.html`, and the number of duʿās
  wherever it is written. Run it after `tools/sync-duas.sh` and after editing the FAQ. AI crawlers
  mostly don't run JavaScript, so without this they'd see an empty duʿās page.
- The app's own structured data (`MobileApplication`, `WebSite`, `VideoObject`) is hand-written
  in the `<head>` of `index.html`. Update its feature list when a big feature ships. Never add
  ratings or reviews to it that aren't real.
- `llms.txt` is a plain description of Hayya for AI assistants. Keep its facts (version,
  requirements, features) in step with the page.
- `sitemap.xml` carries a `lastmod` per page. Bump it when a page changes.
- `robots.txt` allows every crawler, AI crawlers included, and points at the sitemap. It and
  `llms.txt` work because the site is at the root of hayyaprayer.com.

### The blog

```bash
python3 tools/build-blog.py
```

Writes `blog/index.html` and one page per post from `data/blog.json`. A post is a list of
blocks (heading, paragraph, list, callout), the same model as the Learn Quran site, so a post
can be copied across unchanged; inline `**bold**`, `*italic*` and `[words](https://...)` links
work (a link to another site opens in a new tab), and Arabic is set in Amiri automatically. Each post opens with an ayah or hadith (`arabic`, `arabicMeaning`,
`arabicRef`; ayat and meanings from Quran.com, Sahih International) and ends with a `bridge`:
the Hayya feature that does what the post teaches.

- Five posts (transliteration, the qirāʾāt, tajweed, stopping signs, Juz ʿAmma) were first
  published on Learn Quran. Learn Quran stopped on 2026-12-13, so they no longer carry a
  `source`: Hayya is their canonical home, they are in `sitemap.xml`, and learn-quran.app
  redirects its blog pages to them (its `vercel.json`).
- A post with a `source` was first published elsewhere. Its page links there and uses that
  URL as its canonical address, so search engines don't count it as a copy. Such a page
  stays out of `sitemap.xml` for the same reason.
- A post marked `handwritten` (the hifz guide) keeps its own page in `blog/`; the script only
  lists it. Edit that page by hand.
- The wudu guide (`blog/how-to-make-wudu.html`) is written by `tools/build-wudu-guide.py`, which holds
  each madhab's ruling for every act once and draws both the per-step boxes and the table from it.
  Rulings are each school's relied-upon position from its own books, with a scholar's check still owed.
  Its step pictures are in `blog/img/wudu-*`; the head, ears and feet are drawn in SVG inside the script.
- The ghusl guide (`blog/how-to-do-ghusl.html`) is written by `tools/build-ghusl-guide.py` the same way,
  borrowing the wudu script's boxes and litre bottles. It has no figures: icons only.
- Both guides have a filter above their table (`blog/madhab-filter.js`, no build step): pick madhabs
  and kinds of ruling, and the table, every step's boxes and the madhab-specific notes follow. The
  boxes and table cells carry `data-m` / `data-k`, and a note that opens with madhab names
  ("Maliki and Shafiʿi: ...") gets `data-ms` from `note_html()`. The pick goes in the URL
  (`?madhab=hanafi,shafii&show=required`) and the madhab is remembered in the browser. Without JS
  the panel stays hidden and every madhab shows.
- Links between blog pages use the address without `.html` (`how-to-make-wudu`), the same one
  as each page's canonical tag and `sitemap.xml`, so Google indexes one address per post. GitHub
  Pages serves it; `python3 -m http.server` doesn't, so add `.html` by hand when previewing.
- No em dashes in posts: this is public copy.

### The courses

```bash
node tools/export-courses.mjs [path-to-hayya-repo]   # words and drawings, from the app
python3 tools/build-courses.py                       # the pages
```

The app's Learn tab courses, as pages to read. The first script copies the lessons, ayahs and
hadiths into `data/courses.json` and draws every picture into `courses/img/` as SVG, from the app's
own files. The second writes `courses/index.html` and a page per course. Run both when a course
changes in the app.

- `data/courses-web.json` lists the courses on the site and holds what the app doesn't have: search
  title, introduction, picture descriptions, and new words for lines like "tap a card". The build
  stops if one of those lines no longer matches the app, or if an app-only word is left on a page.
- **To add a course:** add it there, run both scripts, then add it to `sitemap.xml` and `llms.txt`.
  A `map` step becomes one picture with a number on each city, and a list under it. A lesson's `videos`
  become links at its end.
- **When a course comes out in the app, change its `app` line.** An over-the-air update counts, so
  check what the last deploy from the app's `main` held, not only the store version. On 2027-01-01
  daʿwah, the prophets, the madhabs and history were on Android only, and the questions course and the
  guide for new Muslims weren't out anywhere. Seeing
  both Asr times was on Android only too (two lines in the madhabs `edits`).
- `courses/img/share-<slug>.png` (1200x630) is the picture in link previews, made by hand from the
  course's cover.

### Duʿās

```bash
tools/sync-duas.sh [path-to-hayya-repo]
```

Writes `data/duas.json` from the app's `duaLibrary()`, run through the app repo's own
TypeScript, so the page lists exactly the duʿās the app holds. Run it whenever one is added
or corrected in the app, then `tools/build-static.py`. The topics on `duas.html`, and the order of
the duʿās in each, are set in `tools/export-duas.ts` from the app's own lists. It stops with an
error if a duʿā is in no topic.

`duas.html` takes links: `duas.html?for=sad` opens a topic, `duas.html?q=rain` a search, and
`duas.html#dua-sneezing` one duʿā, opened. The topic names are the `id`s in `data/duas.json`.

### Time zones

```bash
tools/build-zones.py [path-to-zone.tab]
```

Writes `data/zones.json` (time zone to country and coordinates) from the system's `zone.tab`.
Only needs re-running if a country gets a new time zone.

### City names for "Use my exact location"

```bash
tools/build-cities.py
```

Writes `data/cities.json` from GeoNames' list of places with 15,000 people or more
(neighbourhoods left out). The page names the visitor's city by finding the nearest one in
the browser, so the coordinates are never sent to a lookup service. About 400 KB over the
wire, fetched only when someone presses the button. GeoNames is CC BY 4.0 and is credited
under the city search.

### Ringtones

```bash
for id in phone huddle zoom facetime whatsapp; do
  ffmpeg -y -i ../hayya/assets/ringtones/${id}_r2.wav -ac 1 -b:a 80k audio/ringtone-$id.mp3
done
```

### Watch pictures

```bash
tools/sync-watch.sh [path-to-hayya-repo] [path-to-hayya-wear-repo]
```

Fills `watch/`, the pictures in the `#watches` section, from two repos:

- **Wear OS**: the app, tile and call from `hayya-wear/store/screens`, and five of the
  faces from `hayya-wear/store/faces` (one per style, each in a different colour). These
  are drawn by hayya-wear's scripts, not captured, and are round with transparent
  corners. Resized to 440px, WebP plus PNG, corners kept transparent.
- **Apple Watch**: four simulator captures from the app repo's `store/watch`, copied at
  their own 374x446. While that folder only exists on `build-train`, the script reads it
  from git (`WATCH_BRANCH`, default `origin/build-train`).

It also writes every face style in every colour, plus each style's always-on screen, to
`watch/faces/` for the face picker (65 WebPs, about 1 MB, loaded one at a time).

Which files, and their names on the site, are set at the top of the script. Needs `cwebp`.

### Store badges

`assets/badge-app-store.svg` and `assets/badge-google-play.png` are the official badges:

```bash
curl -O https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg
curl -o play.png https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png
ffmpeg -i play.png -vf "crop=564:168:3:15" -pix_fmt rgba assets/badge-google-play.png
```

Google's PNG has transparent padding baked in (570x198 with the badge in 564x168 of it).
The crop takes it off, so at one CSS height both badges are the same size. The badge is
3.357 times as wide as it is tall: 175x52, 128x38.

## Preview locally

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

## Deploy

GitHub Pages serves `main` from the repo root. Pushing to `main` publishes.

## Before publishing changes

- Contact email is `support@hayyaprayer.com` in `privacy.html`, `support.html`, `terms.html`, and
  every footer.
- Effective dates on the legal pages are 21 July 2026.
- iOS requirement quoted on the site (iOS 16.4 or later) comes from the App Store listing.
  Re-check it after a build that raises the deployment target.
