// Names and per-graha search settings. Pure data, no logic.

export const RASHIS = [
  { name: 'Mesha',     deva: 'मेष',     english: 'Aries' },
  { name: 'Vrishabha', deva: 'वृषभ',    english: 'Taurus' },
  { name: 'Mithuna',   deva: 'मिथुन',   english: 'Gemini' },
  { name: 'Karka',     deva: 'कर्क',     english: 'Cancer' },
  { name: 'Simha',     deva: 'सिंह',     english: 'Leo' },
  { name: 'Kanya',     deva: 'कन्या',    english: 'Virgo' },
  { name: 'Tula',      deva: 'तुला',     english: 'Libra' },
  { name: 'Vrischika', deva: 'वृश्चिक',  english: 'Scorpio' },
  { name: 'Dhanu',     deva: 'धनु',      english: 'Sagittarius' },
  { name: 'Makara',    deva: 'मकर',      english: 'Capricorn' },
  { name: 'Kumbha',    deva: 'कुम्भ',    english: 'Aquarius' },
  { name: 'Meena',     deva: 'मीन',      english: 'Pisces' },
];

export const NAKSHATRAS = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya',
  'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha',
  'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada',
  'Uttara Bhadrapada', 'Revati'];

export const NAKSHATRA_ABBR = ['Ashw', 'Bhar', 'Krit', 'Rohi', 'Mrig', 'Ardr', 'Puna', 'Push', 'Ashl', 'Magh', 'P.Pha',
  'U.Pha', 'Hast', 'Chit', 'Swat', 'Vish', 'Anur', 'Jyes', 'Mula', 'P.Ash', 'U.Ash', 'Shra', 'Dhan', 'Shat', 'P.Bha',
  'U.Bha', 'Reva'];

export const YOGAS = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti',
  'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha',
  'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];

const TITHI_BASE = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami',
  'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];

/** Tithi name for index 0..29 (0 = Shukla Pratipada). */
export function tithiName(i) {
  if (i === 14) return 'Purnima';
  if (i === 29) return 'Amavasya';
  return `${i < 15 ? 'Shukla' : 'Krishna'} ${TITHI_BASE[i % 15]}`;
}

const KARANA_MOVABLE = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];
/** Karana name for half-tithi index 0..59. */
export function karanaName(k) {
  if (k === 0) return 'Kimstughna';
  if (k >= 57) return ['Shakuni', 'Chatushpada', 'Naga'][k - 57];
  return KARANA_MOVABLE[(k - 1) % 7];
}

export const VARAS = ['Ravivara', 'Somavara', 'Mangalavara', 'Budhavara', 'Guruvara', 'Shukravara', 'Shanivara'];

/**
 * Grahas in display order.
 * signStep/signMaxDays: search settings for the next rashi change.
 * scanStep: step (days) for range scans; must be shorter than the time to cross one pada (3°20′).
 * stations: whether the graha has retrograde/direct stations worth reporting.
 */
export const GRAHAS = [
  { key: 'sun',     name: 'Surya',   english: 'Sun',        abbr: 'Su', signStep: 1,   signMaxDays: 40,    scanStep: 0.5,  stations: false },
  { key: 'moon',    name: 'Chandra', english: 'Moon',       abbr: 'Mo', signStep: 0.1, signMaxDays: 4,     scanStep: 0.04, stations: false },
  { key: 'mars',    name: 'Mangal',  english: 'Mars',       abbr: 'Ma', signStep: 1,   signMaxDays: 400,   scanStep: 0.5,  stations: true },
  { key: 'mercury', name: 'Budh',    english: 'Mercury',    abbr: 'Me', signStep: 0.5, signMaxDays: 200,   scanStep: 0.25, stations: true },
  { key: 'jupiter', name: 'Guru',    english: 'Jupiter',    abbr: 'Ju', signStep: 2,   signMaxDays: 500,   scanStep: 1,    stations: true },
  { key: 'venus',   name: 'Shukra',  english: 'Venus',      abbr: 'Ve', signStep: 0.5, signMaxDays: 300,   scanStep: 0.4,  stations: true },
  { key: 'saturn',  name: 'Shani',   english: 'Saturn',     abbr: 'Sa', signStep: 3,   signMaxDays: 1300,  scanStep: 2,    stations: true },
  { key: 'rahu',    name: 'Rahu',    english: 'North node', abbr: 'Ra', signStep: 3,   signMaxDays: 700,   scanStep: 2,    stations: false },
  { key: 'ketu',    name: 'Ketu',    english: 'South node', abbr: 'Ke', signStep: 3,   signMaxDays: 700,   scanStep: 2,    stations: false },
  { key: 'uranus',  name: 'Harshal', english: 'Uranus',     abbr: 'Ur', signStep: 5,   signMaxDays: 3200,  scanStep: 3,    stations: true, outer: true },
  { key: 'neptune', name: 'Varun',   english: 'Neptune',    abbr: 'Ne', signStep: 10,  signMaxDays: 6200,  scanStep: 5,    stations: true, outer: true },
  { key: 'pluto',   name: 'Yama',    english: 'Pluto',      abbr: 'Pl', signStep: 10,  signMaxDays: 11000, scanStep: 5,    stations: true, outer: true },
];
export const GRAHA_BY_KEY = Object.fromEntries(GRAHAS.map((g) => [g.key, g]));
