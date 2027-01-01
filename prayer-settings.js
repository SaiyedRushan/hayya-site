/*
 * Prayer time settings, the same as the app's (src/lib/prayers.ts, methodByCountry.ts and
 * madhabByCountry.ts). The country tables are written by tools/export-prayer-settings.mjs;
 * the methods below are copied by hand, so change both together.
 */
import { CalculationMethod, CalculationParameters, Coordinates, Madhab, PrayerTimes } from './assets/vendor/adhan.esm.min.js';

/* countries:start */
export const METHOD_BY_COUNTRY = {"SA":"UmmAlQura","YE":"UmmAlQura","BH":"UmmAlQura","OM":"Oman","AE":"Dubai","KW":"Kuwait","QA":"Qatar","EG":"Egyptian","SD":"Egyptian","LY":"Egyptian","MA":"Egyptian","SY":"Egyptian","LB":"Egyptian","JO":"Jordan","PS":"Egyptian","IL":"Egyptian","PK":"Karachi","IN":"Karachi","BD":"Karachi","AF":"Karachi","LK":"Karachi","NP":"Karachi","MV":"Karachi","SG":"Singapore","MY":"Singapore","ID":"Singapore","BN":"Singapore","TR":"Turkey","FR":"UOIF","IR":"Tehran","AZ":"Tehran","US":"NorthAmerica","CA":"NorthAmerica","MX":"NorthAmerica","PR":"NorthAmerica"};
export const HANAFI_COUNTRIES = ["PK","IN","BD","AF","NP","TR","UZ","KZ","TJ","TM","KG","AL","XK","BA","MK","ME","RS","BG"];
/* countries:end */

export const METHODS = [
  ['Egyptian', 'Egyptian General Authority'],
  ['MuslimWorldLeague', 'Muslim World League'],
  ['UmmAlQura', 'Umm al-Qura (Makkah)'],
  ['Karachi', 'University of Karachi'],
  ['NorthAmerica', 'ISNA (North America)'],
  ['Dubai', 'Dubai'],
  ['Kuwait', 'Kuwait'],
  ['Qatar', 'Qatar'],
  ['Singapore', 'Singapore'],
  ['Turkey', 'Turkey (Diyanet)'],
  ['Tehran', 'Tehran'],
  ['MoonsightingCommittee', 'Moonsighting Committee'],
  ['UOIF', 'UOIF (France)'],
  ['Oman', 'Oman (Ministry of Awqaf)'],
  ['Jordan', 'Jordan (Ministry of Awqaf)'],
];
export const methodName = (id) => METHODS.find((m) => m[0] === id)?.[1] ?? id;
export const methodFor = (cc) => METHOD_BY_COUNTRY[cc] || 'MuslimWorldLeague';
export const asrFor = (cc) => (HANAFI_COUNTRIES.includes(cc) ? 'hanafi' : 'shafi');

// Methods adhan doesn't ship: its angles, and the minutes the ministry adds on top.
const CUSTOM = {
  UOIF: { fajr: 12, isha: 12 },
  Oman: { fajr: 18, isha: 18, minutes: { dhuhr: 5, asr: 6, maghrib: 6, isha: 1 } },
  Jordan: { fajr: 18, isha: 18, minutes: { maghrib: 7 } },
};

function paramsFor({ method, asr, ramadan }) {
  let p;
  const own = CUSTOM[method];
  if (own) {
    p = new CalculationParameters('Other', own.fajr, own.isha);
    p.methodAdjustments = { ...p.methodAdjustments, ...own.minutes };
  } else {
    p = (CalculationMethod[method] || CalculationMethod.MuslimWorldLeague)();
  }
  p.madhab = asr === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  // Umm al-Qura sets Isha 90 minutes after Maghrib, and 120 minutes after it in Ramadan.
  if (ramadan && method === 'UmmAlQura') p.adjustments = { ...p.adjustments, isha: (p.adjustments?.isha || 0) + 30 };
  return p;
}

/** The day's times as Date objects, for a place { lat, lng } and a calendar date { y, m, d }. */
export function timesOn(place, { y, m, d }, settings) {
  const t = new PrayerTimes(new Coordinates(place.lat, place.lng), new Date(y, m - 1, d), paramsFor(settings));
  return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha };
}
