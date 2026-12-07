// Time conversions. "jd" is the Julian Day in UT; "d" is Schlyter's day number.
export const J2000 = 2451545.0;
export const jdFromMs = (ms) => ms / 864e5 + 2440587.5;
export const msFromJd = (jd) => (jd - 2440587.5) * 864e5;
/** Day number used by the orbital elements (0.0 = 1999-12-31 00:00 UT). */
export const dayNumber = (jd) => jd - 2451543.5;
