/**
 * Writes data/duas.json from the app's own dua library, so the duʿās page lists
 * exactly the duʿās the app holds, word for word, plus:
 *
 * - topics: how duas.html groups them, each with its duʿās in the order the app
 *   shows them, and the parts a topic is split into ("Rukuʿ", "Sujud").
 * - lists: the order of each adhkār list, for the checklist.
 *
 * Run through the app repo's TypeScript, which is checked out beside this one:
 *
 *   tools/sync-duas.sh [path-to-hayya-repo]
 *
 * The app's source lines join a reference and a remark with a long dash
 * ("Bukhārī 6306 — the best way of asking forgiveness"). The page shows them as
 * two lines, so they are split here rather than shown with the dash.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const appRepo = resolve(process.argv[2] ?? `${__dirname}/../../hayya`);
const out = resolve(`${__dirname}/../data/duas.json`);

interface Part { title?: string; line?: string; ids: string[]; notes?: Record<string, string> }
/** `label` is the short name in the list of topics, `title` the heading over its duʿās. */
interface Topic { id: string; label: string; title: string; parts: Part[] }

function splitSource(source: string): { source: string; remark?: string } {
  const at = source.indexOf(' — ');
  if (at < 0) return { source };
  const remark = source.slice(at + 3).trim();
  return { source: source.slice(0, at).trim(), remark: remark.charAt(0).toUpperCase() + remark.slice(1) };
}

const ids = (list: { id: string }[]) => list.map((d) => d.id);

/** A page of the app that is split into headed sections, each card with a line of its own. */
const sections = (list: any[], lineOf: (s: any) => string): Part[] =>
  list.map((s) => ({
    title: s.title,
    line: lineOf(s),
    ids: s.items.map((i: any) => i.dhikr.id),
    notes: Object.fromEntries(s.items.filter((i: any) => i.note).map((i: any) => [i.dhikr.id, i.note])),
  }));

async function main() {
  const lib = (name: string) => import(`${appRepo}/src/lib/${name}`);
  const { duaLibrary, placeLabel } = await lib('duaLibrary');
  const { adhkarFor, everyAdhkarFor, everyAfterPrayer, afterPrayerExtra, slotTitle } = await lib('adhkarList');
  const { FEELING_IDS, feeling, feelingWords } = await lib('feelingDuas');
  const { moreDuaGroups } = await lib('moreDuas');
  const { journeyDuas } = await lib('journeyDuas');
  const { duas: gateDuas } = await lib('duas');
  const { prayerSteps } = await lib('prayerDuas');
  const { duroodSections } = await lib('durood');
  const { linkifySource } = await lib('hadithLinks');

  const more = Object.fromEntries(moreDuaGroups().map((g: any) => [g.id, g.items]));
  const one = (id: string, label: string, title: string, list: { id: string }[]): Topic => ({ id, label, title, parts: [{ ids: ids(list) }] });

  const groups: { title: string; topics: Topic[] }[] = [
    {
      title: 'Through the day',
      topics: [
        one('morning', 'Morning', slotTitle('morning'), everyAdhkarFor('morning')),
        one('evening', 'Evening', slotTitle('evening'), everyAdhkarFor('evening')),
        one('sleep', 'Before sleep', slotTitle('night'), everyAdhkarFor('night')),
        one('everyday', 'Everyday duas', 'Everyday duas', more.daily),
        one('leaving-home', 'Leaving home and travel', 'Leaving home and travel', journeyDuas()),
      ],
    },
    {
      title: 'Around the prayer',
      topics: [
        { id: 'prayer', label: 'Said in the prayer', title: 'Duas of the prayer, in order', parts: sections(prayerSteps(), (s) => s.when) },
        {
          id: 'after-prayer',
          label: 'After the prayer',
          title: 'After the prayer',
          parts: [
            { title: 'After every prayer', ids: ids(everyAfterPrayer()) },
            { title: 'Also after Fajr and Maghrib', ids: ids(afterPrayerExtra('fajrAndMaghrib')) },
            { title: 'Also after Fajr', ids: ids(afterPrayerExtra('fajr')) },
          ],
        },
        { id: 'durood', label: 'Durood', title: 'Durood on the Prophet ﷺ', parts: sections(duroodSections(), (s) => s.line) },
        one('stop-the-alarm', 'To stop the alarm', 'Said out loud to stop the Fajr alarm', gateDuas()),
      ],
    },
    {
      title: 'How you feel',
      topics: FEELING_IDS.map((id: string) => one(id, feelingWords(id).title, feelingWords(id).when, feeling(id).items)),
    },
    {
      title: 'Asking Allah',
      topics: [
        one('quran', 'Duas from the Qur’an', 'Duas from the Qur’an', more.quran),
        one('this-life-and-the-next', 'This life and the next', 'Asking for this life and the next', more.asking),
      ],
    },
  ];

  const rows = duaLibrary().map(({ dhikr, places }: { dhikr: any; places: string[] }) => {
    const { source, remark } = splitSource(dhikr.source);
    return {
      id: dhikr.id,
      title: dhikr.title,
      arabic: dhikr.arabic,
      transliteration: dhikr.transliteration,
      // The site uses no long dashes, so the few in the app's meanings become commas.
      english: dhikr.english.replace(/\s*—\s*/g, ', '),
      repeat: dhikr.repeat,
      source,
      // The same source in pieces, with the app's sunnah.com links on the references.
      sourceParts: linkifySource(source).map(({ text, url }: { text: string; url?: string }) => ({ text, url })),
      remark,
      places: places.map((id) => ({ id, label: placeLabel(id) })),
      keywords: dhikr.keywords ?? [],
    };
  });

  // A duʿā filed under no topic could only be found by search, so stop here instead.
  const filed = new Set(groups.flatMap((g) => g.topics.flatMap((t) => t.parts.flatMap((p) => p.ids))));
  const known = new Set(rows.map((d: { id: string }) => d.id));
  const loose = [...known].filter((id) => !filed.has(id as string));
  const unknown = [...filed].filter((id) => !known.has(id));
  if (loose.length || unknown.length) throw new Error(`In no topic: ${loose.join(', ') || 'none'}. Not in the library: ${unknown.join(', ') || 'none'}.`);

  // Each adhkār list in the order the app shows it, for the checklist.
  const lists = Object.fromEntries(
    (['morning', 'evening', 'night'] as const).map((slot) => [slot, ids(adhkarFor(slot))]),
  );
  writeFileSync(out, `${JSON.stringify({ lists, groups, duas: rows }, null, 1)}\n`);
  console.log(`${rows.length} duas -> ${out}`);
}

main();
