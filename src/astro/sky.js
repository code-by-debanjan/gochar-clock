import { rev, wrap180 } from './math.js';
import { tropicalLongitude } from './ephemeris.js';
import { tropicalAscendant } from './ascendant.js';
import { ayanamsaFunction, ayanamsaName } from './ayanamsa.js';
import { findNextChange } from './search.js';
import { describeLongitude } from './zodiac.js';
import { panchangAt, panchangEnds } from './panchang.js';
import { transitEvents } from './transits.js';
import { GRAHAS, GRAHA_BY_KEY } from './names.js';
import { bhavasAt } from './bhavas.js';

/**
 * A configured view of the sky.
 * @param {{ayanamsa?: string|number, outer?: boolean}} options
 */
export function createSky({ ayanamsa = 'lahiri', outer = false } = {}) {
  const ayan = ayanamsaFunction(ayanamsa);
  const grahas = GRAHAS.filter((g) => outer || !g.outer);
  const sidereal = (key, jd) => rev(tropicalLongitude(key, jd) - ayan(jd));
  const speed = (key, jd) => wrap180(sidereal(key, jd + 0.25) - sidereal(key, jd - 0.25)) * 2; // degrees/day
  const ascendant = (jd, lat, lon) => rev(tropicalAscendant(jd, lat, lon) - ayan(jd));

  function positions(jd, lat, lon) {
    return {
      jd,
      ascendant: describeLongitude(ascendant(jd, lat, lon)),
      grahas: grahas.map((g) => {
        const sp = speed(g.key, jd);
        return { ...g, ...describeLongitude(sidereal(g.key, jd)), speed: sp, retro: sp < 0 };
      }),
    };
  }

  function nextSignChange(key, jd) {
    if (key === 'ketu') {
      const r = nextSignChange('rahu', jd);
      return r && { jd: r.jd, rashi: (r.rashi + 6) % 12 };
    }
    const g = GRAHA_BY_KEY[key];
    const c = findNextChange((t) => sidereal(key, t) / 30, jd, g.signStep, g.signMaxDays);
    return c && { jd: c.jd, rashi: c.index };
  }

  return {
    ayanamsaName: ayanamsaName(ayanamsa),
    ayanamsa: ayan,
    grahas,
    sidereal,
    speed,
    ascendant,
    positions,
    bhavas: (jd, lat, lon, system, position) => bhavasAt(jd, lat, lon, ayan(jd), system, position),
    nextSignChange,
    panchang: (jd) => panchangAt(sidereal, jd),
    panchangEnds: (jd) => panchangEnds(sidereal, jd),
    transits: (key, jdStart, jdEnd) => transitEvents(sidereal, GRAHA_BY_KEY[key], jdStart, jdEnd),
  };
}
