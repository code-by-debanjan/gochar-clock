import { rev } from './math.js';
import { dayNumber } from './time.js';
import { sunGeocentric } from './sun.js';
import { moonGeocentricLon } from './moon.js';
import { planetGeocentricLon } from './planets.js';
import { plutoGeocentricLon } from './pluto.js';
import { meanRahu } from './nodes.js';

/** Tropical (sayana) geocentric longitude of a graha at Julian Day jd. */
export function tropicalLongitude(key, jd) {
  const d = dayNumber(jd);
  if (key === 'rahu') return meanRahu(d);
  if (key === 'ketu') return rev(meanRahu(d) + 180);
  const sun = sunGeocentric(d);
  switch (key) {
    case 'sun': return sun.lon;
    case 'moon': return moonGeocentricLon(d, sun);
    case 'pluto': return plutoGeocentricLon(d, sun);
    default: return planetGeocentricLon(key, d, sun);
  }
}
