import { wrap180 } from './math.js';
import { refine } from './search.js';
import { padaIndex, fromPadaIndex, describeLongitude } from './zodiac.js';

/**
 * All rashi / nakshatra / pada changes and retrograde / direct stations of one graha
 * between jdStart and jdEnd.
 * Event shape: { jd, type: 'rashi'|'nakshatra'|'pada'|'retrograde'|'direct', from, to, lon }
 * where from/to are { rashi, nakshatra, pada }.
 */
export function transitEvents(sidereal, graha, jdStart, jdEnd) {
  const key = graha.key;
  const step = graha.scanStep;
  const P = (t) => padaIndex(sidereal(key, t));
  const events = [];

  // Boundary crossings, found at pada resolution and then classified.
  let t = jdStart;
  let p = P(t);
  while (t < jdEnd) {
    const t2 = Math.min(t + step, jdEnd);
    const p2 = P(t2);
    if (p2 !== p) {
      const at = refine(P, t, t2, p);
      const pn = P(at);
      const from = fromPadaIndex(p), to = fromPadaIndex(pn);
      const type = from.rashi !== to.rashi ? 'rashi' : from.nakshatra !== to.nakshatra ? 'nakshatra' : 'pada';
      events.push({ jd: at, type, from, to, lon: sidereal(key, at) });
      p = pn;
      t = at;
    } else {
      t = t2;
    }
  }

  // Stations: the sign of the daily motion changes.
  if (graha.stations) {
    const speed = (x) => wrap180(sidereal(key, x + 0.01) - sidereal(key, x - 0.01));
    const dir = (x) => (speed(x) < 0 ? 1 : 0); // 1 = retrograde
    const sStep = step * 2;
    let a = jdStart, da = dir(a);
    while (a < jdEnd) {
      const b = Math.min(a + sStep, jdEnd);
      const db = dir(b);
      if (db !== da) {
        const at = refine(dir, a, b, da);
        const here = describeLongitude(sidereal(key, at));
        const pos = { rashi: here.rashi, nakshatra: here.nakshatra, pada: here.pada };
        events.push({ jd: at, type: db ? 'retrograde' : 'direct', from: pos, to: pos, lon: here.lon });
        da = db;
      }
      a = b;
    }
  }

  events.sort((x, y) => x.jd - y.jd);
  return events;
}
