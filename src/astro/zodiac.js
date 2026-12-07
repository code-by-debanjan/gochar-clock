// Division of a sidereal longitude into rashi, nakshatra and pada.
export const NAK_SPAN = 360 / 27;   // 13°20′
export const PADA_SPAN = 360 / 108; // 3°20′

/** Pada index 0..107 across the zodiac. Rashi = floor(p/9), nakshatra = floor(p/4). */
export const padaIndex = (lon) => Math.floor(lon / PADA_SPAN) % 108;

export const fromPadaIndex = (p) => ({ rashi: Math.floor(p / 9), nakshatra: Math.floor(p / 4), pada: (p % 4) + 1 });

export function describeLongitude(lon) {
  const p = padaIndex(lon);
  return { lon, degree: lon % 30, padaIndex: p, ...fromPadaIndex(p) };
}

/** Whole-sign house of `sign` when `house1Sign` is the first house (1..12). */
export const houseOf = (sign, house1Sign) => ((sign - house1Sign + 12) % 12) + 1;
