import { rev, sind, cosd, atan2d, kepler } from './math.js';

/** Geocentric Moon longitude (ecliptic of date) with the main periodic terms. */
export function moonGeocentricLon(d, sun) {
  const N = 125.1228 - 0.0529538083 * d;
  const i = 5.1454;
  const w = 318.0634 + 0.1643573223 * d;
  const e = 0.0549;
  const M = rev(115.3654 + 13.0649929509 * d);
  const E = kepler(M, e);
  const xv = cosd(E) - e;
  const yv = Math.sqrt(1 - e * e) * sind(E);
  const u = atan2d(yv, xv) + w;
  const xh = cosd(N) * cosd(u) - sind(N) * sind(u) * cosd(i);
  const yh = sind(N) * cosd(u) + cosd(N) * sind(u) * cosd(i);
  let lon = atan2d(yh, xh);

  const Ms = sun.M;
  const Ls = sun.M + sun.w;
  const Lm = M + w + N;
  const D = Lm - Ls;
  const F = Lm - N;
  lon += -1.274 * sind(M - 2 * D) + 0.658 * sind(2 * D) - 0.186 * sind(Ms)
       - 0.059 * sind(2 * M - 2 * D) - 0.057 * sind(M - 2 * D + Ms) + 0.053 * sind(M + 2 * D)
       + 0.046 * sind(2 * D - Ms) + 0.041 * sind(M - Ms) - 0.035 * sind(D)
       - 0.031 * sind(M + Ms) - 0.015 * sind(2 * F - 2 * D) + 0.011 * sind(M - 4 * D);
  return rev(lon);
}
