import { rev, sind, cosd, atan2d, kepler } from './math.js';

/** Geocentric Sun, ecliptic of date. Returns longitude, distance (AU) and the
 *  mean anomaly / perihelion argument the Moon theory needs. */
export function sunGeocentric(d) {
  const w = 282.9404 + 4.70935e-5 * d;
  const e = 0.016709 - 1.151e-9 * d;
  const M = rev(356.047 + 0.9856002585 * d);
  const E = kepler(M, e);
  const xv = cosd(E) - e;
  const yv = Math.sqrt(1 - e * e) * sind(E);
  return { lon: rev(atan2d(yv, xv) + w), r: Math.hypot(xv, yv), M, w };
}
