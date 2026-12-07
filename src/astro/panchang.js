import { rev } from './math.js';
import { findNextChange } from './search.js';
import { NAK_SPAN } from './zodiac.js';
import { NAKSHATRAS, YOGAS, tithiName, karanaName } from './names.js';

/** The four limb functions, each returning a value whose floor is the limb index. */
export function limbFunctions(sidereal) {
  const elong = (jd) => rev(sidereal('moon', jd) - sidereal('sun', jd));
  return {
    tithi: (jd) => elong(jd) / 12,
    karana: (jd) => elong(jd) / 6,
    nakshatra: (jd) => sidereal('moon', jd) / NAK_SPAN,
    yoga: (jd) => rev(sidereal('sun', jd) + sidereal('moon', jd)) / NAK_SPAN,
  };
}

/** Panchang limbs at jd (vara depends on local time and is left to the caller). */
export function panchangAt(sidereal, jd) {
  const f = limbFunctions(sidereal);
  const t = Math.floor(f.tithi(jd));
  const k = Math.floor(f.karana(jd));
  const n = Math.floor(f.nakshatra(jd));
  const y = Math.floor(f.yoga(jd));
  const pada = Math.floor((f.nakshatra(jd) - n) * 4) + 1;
  return {
    tithi: { index: t, name: tithiName(t), paksha: t < 15 ? 'Shukla' : 'Krishna' },
    karana: { index: k, name: karanaName(k) },
    nakshatra: { index: n, name: NAKSHATRAS[n], pada },
    yoga: { index: y, name: YOGAS[y] },
  };
}

/** When each limb ends (Julian Day), or null if not found within two days. */
export function panchangEnds(sidereal, jd) {
  const f = limbFunctions(sidereal);
  const end = (fn) => findNextChange(fn, jd, 0.05, 2)?.jd ?? null;
  return { tithi: end(f.tithi), karana: end(f.karana), nakshatra: end(f.nakshatra), yoga: end(f.yoga) };
}
