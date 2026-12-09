import { J2000 } from './time.js';
import { trueLahiriAyanamsa } from './trueLahiri.js';

/**
 * Systems in display order: a date-dependent calculation, or a J2000 value
 * advanced with general precession. The store separately preserves its default.
 */
export const AYANAMSAS = [
  { id: 'true-lahiri', name: 'True Lahiri', calculate: trueLahiriAyanamsa },
  { id: 'lahiri',     name: 'Trad. Lahiri (Chitrapaksha)', j2000: 23.857092 },
  { id: 'raman',      name: 'B. V. Raman',           j2000: 22.410791 },
  { id: 'yukteshwar', name: 'Sri Yukteshwar',        j2000: 22.478803 },
];

export const PRECESSION_ARCSEC_PER_YEAR = 50.2888;
const RATE_DEG_PER_DAY = PRECESSION_ARCSEC_PER_YEAR / 3600 / 365.25;

/**
 * Build an ayanamsa function jd -> degrees.
 * @param {string|number} spec an id from AYANAMSAS, or a custom J2000 value in degrees.
 */
export function ayanamsaFunction(spec) {
  const system = AYANAMSAS.find((a) => a.id === spec);
  if (system?.calculate) return system.calculate;
  const base = typeof spec === 'number' ? spec : system?.j2000;
  if (!Number.isFinite(base)) throw new Error(`Unknown ayanamsa "${spec}"`);
  return (jd) => base + (jd - J2000) * RATE_DEG_PER_DAY;
}

export const ayanamsaName = (spec) =>
  typeof spec === 'number' ? 'Custom ayanamsa' : (AYANAMSAS.find((a) => a.id === spec)?.name ?? spec);
