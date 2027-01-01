// Writes the two country tables in prayer-settings.js from the app's own files, so the
// Ramadan timetable picks the method and Asr the app would pick.
//   npx tsx tools/export-prayer-settings.mjs [path-to-hayya-repo]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const app = resolve(process.argv[2] || '../hayya');
const { MAPPED_COUNTRIES } = await import(pathToFileURL(`${app}/src/lib/methodByCountry.ts`));
const { HANAFI_COUNTRIES } = await import(pathToFileURL(`${app}/src/lib/madhabByCountry.ts`));
const out = `/* countries:start */
export const METHOD_BY_COUNTRY = ${JSON.stringify(MAPPED_COUNTRIES)};
export const HANAFI_COUNTRIES = ${JSON.stringify(Object.keys(HANAFI_COUNTRIES).filter((c) => HANAFI_COUNTRIES[c] === 'hanafi'))};
/* countries:end */`;
const file = new URL('../prayer-settings.js', import.meta.url);
const src = readFileSync(file, 'utf8');
writeFileSync(file, src.replace(/\/\* countries:start \*\/[\s\S]*?\/\* countries:end \*\//, out));
console.log(`${Object.keys(MAPPED_COUNTRIES).length} countries with their own method, ${Object.keys(HANAFI_COUNTRIES).length} with the Hanafi Asr`);
