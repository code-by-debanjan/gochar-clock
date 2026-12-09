import { D2R, atan2d, rev } from './math.js';
import { J2000 } from './time.js';

// Spica: Hipparcos-2 ICRS/J2000 position and proper motion (SIMBAD, HIP 65474).
const RA = (13 + 25 / 60 + 11.57937 / 3600) * 15 * D2R;
const DEC = -(11 + 9 / 60 + 40.7501 / 3600) * D2R;
const PM_RA = -42.35 / 3600000 * D2R; // includes cos(declination)
const PM_DEC = -30.67 / 3600000 * D2R;
const C_RA = Math.cos(RA), S_RA = Math.sin(RA), C_DEC = Math.cos(DEC), S_DEC = Math.sin(DEC);
const POSITION = [C_DEC * C_RA, C_DEC * S_RA, S_DEC];
const MOTION = [
  -PM_RA * S_RA - PM_DEC * S_DEC * C_RA,
  PM_RA * C_RA - PM_DEC * S_DEC * S_RA,
  PM_DEC * C_DEC,
];

const rotateZ = ([x, y, z], angle) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [c * x + s * y, -s * x + c * y, z];
};
const rotateX = ([x, y, z], angle) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x, c * y + s * z, -s * y + c * z];
};

/**
 * Spica's geometric longitude minus 180 degrees in the mean ecliptic of date.
 * IAU 2006 Fukushima-Williams precession includes ICRS frame bias. Nutation and
 * annual aberration are excluded to match the engine's mean/geometric frame.
 */
export function trueLahiriAyanamsa(jd) {
  if (!Number.isFinite(jd)) throw new RangeError('True Lahiri requires a finite Julian Day.');
  const t = (jd - J2000) / 36525;
  const arcsec = D2R / 3600;
  const gamma = (-0.052928 + t * (10.556378 + t * (0.4932044 + t * (-0.00031238 + t * (-0.000002788 + t * 0.0000000260))))) * arcsec;
  const phi = (84381.412819 + t * (-46.811016 + t * (0.0511268 + t * (0.00053289 + t * (-0.000000440 - t * 0.0000000176))))) * arcsec;
  const psi = (-0.041775 + t * (5038.481484 + t * (1.5584175 + t * (-0.00018522 + t * (-0.000026452 - t * 0.0000000148))))) * arcsec;
  const star = POSITION.map((value, i) => value + MOTION[i] * t * 100);
  // The final equatorial obliquity rotation cancels when converting to the ecliptic.
  const [x, y] = rotateZ(rotateX(rotateZ(star, gamma), phi), -psi);
  return rev(atan2d(y, x) - 180);
}
