import { rev, sind, cosd, atan2d, D2R } from './math.js';
import { dayNumber, J2000 } from './time.js';

/** Local sidereal time in degrees. */
export const localSiderealTime = (jd, lonEast) =>
  rev(280.46061837 + 360.98564736629 * (jd - J2000) + lonEast);

/** Tropical ascendant (degrees) for latitude/longitude in degrees, east positive. */
export function tropicalAscendant(jd, lat, lonEast) {
  const eps = 23.4393 - 3.563e-7 * dayNumber(jd);
  const lst = localSiderealTime(jd, lonEast);
  return rev(atan2d(cosd(lst), -(sind(lst) * cosd(eps) + Math.tan(lat * D2R) * sind(eps))));
}
