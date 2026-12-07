import { rev, sind, cosd, atan2d, kepler } from './math.js';

// Orbital elements [N, i, w, a, e, M] as functions of day number d (Paul Schlyter).
export const ELEMENTS = {
  mercury: (d) => [48.3313 + 3.24587e-5 * d, 7.0047 + 5.0e-8 * d, 29.1241 + 1.01444e-5 * d, 0.387098, 0.205635 + 5.59e-10 * d, 168.6562 + 4.0923344368 * d],
  venus:   (d) => [76.6799 + 2.4659e-5 * d, 3.3946 + 2.75e-8 * d, 54.891 + 1.38374e-5 * d, 0.72333, 0.006773 - 1.302e-9 * d, 48.0052 + 1.6021302244 * d],
  mars:    (d) => [49.5574 + 2.11081e-5 * d, 1.8497 - 1.78e-8 * d, 286.5016 + 2.92961e-5 * d, 1.523688, 0.093405 + 2.516e-9 * d, 18.6021 + 0.5240207766 * d],
  jupiter: (d) => [100.4542 + 2.76854e-5 * d, 1.303 - 1.557e-7 * d, 273.8777 + 1.64505e-5 * d, 5.20256, 0.048498 + 4.469e-9 * d, 19.895 + 0.0830853001 * d],
  saturn:  (d) => [113.6634 + 2.3898e-5 * d, 2.4886 - 1.081e-7 * d, 339.3939 + 2.97661e-5 * d, 9.55475, 0.055546 - 9.499e-9 * d, 316.967 + 0.0334442282 * d],
  uranus:  (d) => [74.0005 + 1.3978e-5 * d, 0.7733 + 1.9e-8 * d, 96.6612 + 3.0565e-5 * d, 19.18171 - 1.55e-8 * d, 0.047318 + 7.45e-9 * d, 142.5905 + 0.011725806 * d],
  neptune: (d) => [131.7806 + 3.0173e-5 * d, 1.77 - 2.55e-7 * d, 272.8461 - 6.027e-6 * d, 30.05826 + 3.313e-8 * d, 0.008606 + 2.15e-9 * d, 260.2471 + 0.005995147 * d],
};

/** Heliocentric rectangular ecliptic coordinates (AU). */
export function heliocentric(key, d) {
  const [N, i, w, a, e, M] = ELEMENTS[key](d);
  const E = kepler(M, e);
  const xv = a * (cosd(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * sind(E);
  const r = Math.hypot(xv, yv);
  const u = atan2d(yv, xv) + w;
  return {
    x: r * (cosd(N) * cosd(u) - sind(N) * sind(u) * cosd(i)),
    y: r * (sind(N) * cosd(u) + cosd(N) * sind(u) * cosd(i)),
    z: r * sind(u) * sind(i),
    r,
  };
}

/** Mutual perturbations of Jupiter, Saturn and Uranus (degrees of longitude / latitude). */
function perturb(key, d) {
  const Mj = rev(ELEMENTS.jupiter(d)[5]);
  const Ms = rev(ELEMENTS.saturn(d)[5]);
  const Mu = rev(ELEMENTS.uranus(d)[5]);
  if (key === 'jupiter') return {
    dLon: -0.332 * sind(2 * Mj - 5 * Ms - 67.6) - 0.056 * sind(2 * Mj - 2 * Ms + 21) + 0.042 * sind(3 * Mj - 5 * Ms + 21)
          - 0.036 * sind(Mj - 2 * Ms) + 0.022 * cosd(Mj - Ms) + 0.023 * sind(2 * Mj - 3 * Ms + 52) - 0.016 * sind(Mj - 5 * Ms - 69),
    dLat: 0,
  };
  if (key === 'saturn') return {
    dLon: 0.812 * sind(2 * Mj - 5 * Ms - 67.6) - 0.229 * cosd(2 * Mj - 4 * Ms - 2) + 0.119 * sind(Mj - 2 * Ms - 3)
          + 0.046 * sind(2 * Mj - 6 * Ms - 69) + 0.014 * sind(Mj - 3 * Ms + 32),
    dLat: -0.02 * cosd(2 * Mj - 4 * Ms - 2) + 0.018 * sind(2 * Mj - 6 * Ms - 49),
  };
  if (key === 'uranus') return {
    dLon: 0.04 * sind(Ms - 2 * Mu + 6) + 0.035 * sind(Ms - 3 * Mu + 33) - 0.015 * sind(Mj - Mu + 20),
    dLat: 0,
  };
  return null;
}

/** Convert a heliocentric vector to a geocentric ecliptic longitude. */
export function toGeocentricLon(h, sun) {
  const xs = sun.r * cosd(sun.lon);
  const ys = sun.r * sind(sun.lon);
  return rev(atan2d(h.y + ys, h.x + xs));
}

/** Geocentric ecliptic longitude of date for Mercury to Neptune. */
export function planetGeocentricLon(key, d, sun) {
  let h = heliocentric(key, d);
  const p = perturb(key, d);
  if (p) {
    const lon = atan2d(h.y, h.x) + p.dLon;
    const lat = atan2d(h.z, Math.hypot(h.x, h.y)) + p.dLat;
    h = { x: h.r * cosd(lon) * cosd(lat), y: h.r * sind(lon) * cosd(lat), z: h.r * sind(lat) };
  }
  return toGeocentricLon(h, sun);
}
