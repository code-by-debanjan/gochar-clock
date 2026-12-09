import { D2R, R2D, rev, sind, cosd, atan2d } from './math.js';
import { dayNumber } from './time.js';
import { localSiderealTime, tropicalAscendant } from './ascendant.js';

/**
 * Sidereal house starts for the selected moment and place.
 * Start uses the calculated divisions directly; middle bisects adjacent divisions.
 * An unavailable result has an explicit error and no boundaries; no system is substituted.
 */
export function bhavasAt(jd, lat, lon, ayanamsaDeg, system = 'sripati', position = system === 'placidus' ? 'start' : 'middle') {
  if (![jd, lat, lon, ayanamsaDeg].every(Number.isFinite) || Math.abs(lat) >= 90 || Math.abs(lon) > 180) {
    throw new RangeError('Bhava calculations require a finite moment, ayanamsa and valid coordinates.');
  }
  if (!['sripati', 'placidus'].includes(system)) throw new RangeError(`Unknown house system "${system}"`);
  if (!['middle', 'start'].includes(position)) throw new RangeError(`Unknown Ascendant position "${position}"`);
  const unavailable = (error) => ({ system, position, boundaries: [], houses: [], error });
  const eps = 23.4393 - 3.563e-7 * dayNumber(jd);
  if (Math.abs(lat) >= 90 - eps) {
    return unavailable(`${system === 'placidus' ? 'Placidus' : 'Sripati'} is unavailable at this polar latitude. Choose a lower-latitude place; Chalit markers are omitted.`);
  }
  const armc = localSiderealTime(jd, lon);
  const fromRA = (ra) => rev(atan2d(sind(ra), cosd(ra) * cosd(eps)));
  const asc = tropicalAscendant(jd, lat, lon), mc = fromRA(armc);
  const cusps = Array(12);
  cusps[0] = asc;
  cusps[3] = rev(mc + 180);
  cusps[6] = rev(asc + 180);
  cusps[9] = mc;

  if (system === 'sripati') {
    for (const i of [0, 3, 6, 9]) {
      const arc = rev(cusps[(i + 3) % 12] - cusps[i]);
      cusps[i + 1] = rev(cusps[i] + arc / 3);
      cusps[i + 2] = rev(cusps[i] + 2 * arc / 3);
    }
  } else {
    // Solve in right ascension. Above the horizon RA = ARMC + f * semi-diurnal arc;
    // below it RA = ARMC + 180 - f * semi-nocturnal arc.
    for (const [i, fraction, above] of [[10, 1 / 3, true], [11, 2 / 3, true], [1, 2 / 3, false], [2, 1 / 3, false]]) {
      let lo = 0, hi = 180, offset = 90, converged = false;
      for (let n = 0; n < 60; n++) {
        offset = (lo + hi) / 2;
        const lambda = fromRA(armc + offset);
        const dec = Math.asin(sind(eps) * sind(lambda));
        const cosArc = -Math.tan(lat * D2R) * Math.tan(dec);
        if (Math.abs(cosArc) >= 1) break;
        const semiDay = Math.acos(cosArc) * R2D;
        const target = above ? fraction * semiDay : 180 - fraction * (180 - semiDay);
        const residual = offset - target;
        if (Math.abs(residual) < 1e-10) { converged = true; break; }
        if (residual > 0) hi = offset;
        else lo = offset;
      }
      if (!converged) return unavailable('Placidus cusps could not be resolved for this moment and place. Choose Sripati or another place; Chalit markers are omitted.');
      cusps[i] = fromRA(armc + offset);
      cusps[(i + 6) % 12] = rev(cusps[i] + 180);
    }
  }
  const boundaries = cusps.map((cusp, i) => rev((position === 'middle'
    ? cusps[(i + 11) % 12] + rev(cusp - cusps[(i + 11) % 12]) / 2
    : cusp) - ayanamsaDeg));
  const houses = boundaries.map((start, i) => {
    const end = boundaries[(i + 1) % 12];
    return {
      house: i + 1,
      start,
      cusp: rev(cusps[i] - ayanamsaDeg),
      middle: rev(start + rev(end - start) / 2),
      end,
    };
  });
  return { system, position, boundaries, houses, error: null };
}
