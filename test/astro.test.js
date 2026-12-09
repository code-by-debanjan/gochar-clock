import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSky, jdFromMs, msFromJd, AYANAMSAS, RASHIS } from '../src/astro/index.js';

const jd = (iso) => jdFromMs(Date.parse(iso));
const JAN_2024 = jd('2024-01-01T00:00:00Z');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test('Lahiri positions on 1 Jan 2024 match published ephemerides', () => {
  const sky = createSky({ outer: true });
  const lon = (k) => sky.sidereal(k, JAN_2024);
  near(lon('sun'), 8 * 30 + 15.86, 0.1, 'Sun in Dhanu');
  near(lon('jupiter'), 0 * 30 + 11.4, 0.2, 'Jupiter in Mesha');
  near(lon('saturn'), 10 * 30 + 9.06, 0.2, 'Saturn in Kumbha');
  near(lon('uranus'), 25.2, 0.3, 'Uranus in Mesha');
  near(lon('neptune'), 330.9, 0.3, 'Neptune in Meena');
  near(lon('pluto'), 275.5, 0.5, 'Pluto in Makara');
});

test('Jupiter enters Vrishabha on 1 May 2024', () => {
  const next = createSky().nextSignChange('jupiter', JAN_2024);
  assert.equal(RASHIS[next.rashi].name, 'Vrishabha');
  near(next.jd, jd('2024-05-01T06:00:00Z'), 1, 'ingress date');
});

test('Mercury stations in 2024 are found to the day', () => {
  const events = createSky().transits('mercury', JAN_2024, JAN_2024 + 366)
    .filter((e) => e.type === 'retrograde' || e.type === 'direct')
    .map((e) => `${e.type} ${new Date(msFromJd(e.jd)).toISOString().slice(0, 10)}`);
  assert.deepEqual(events.slice(1, 4), ['retrograde 2024-04-01', 'direct 2024-04-25', 'retrograde 2024-08-05']);
});

test('Moon changes rashi about every 2.25 days', () => {
  const rashi = createSky().transits('moon', JAN_2024, JAN_2024 + 7).filter((e) => e.type === 'rashi');
  assert.ok(rashi.length >= 3 && rashi.length <= 4, `got ${rashi.length}`);
  for (const e of rashi) assert.notEqual(e.from.rashi, e.to.rashi);
});

test('Ketu is always opposite Rahu', () => {
  const sky = createSky();
  near((sky.sidereal('ketu', JAN_2024) - sky.sidereal('rahu', JAN_2024) + 360) % 360, 180, 1e-9, 'opposition');
});

test('ayanamsa systems differ by their J2000 offsets', () => {
  const lahiri = createSky({ ayanamsa: 'lahiri' }), raman = createSky({ ayanamsa: 'raman' });
  const diff = lahiri.ayanamsa(JAN_2024) - raman.ayanamsa(JAN_2024);
  near(diff, AYANAMSAS.find((a) => a.id === 'lahiri').j2000 - AYANAMSAS.find((a) => a.id === 'raman').j2000, 1e-9, 'offset');
  near(createSky({ ayanamsa: 23 }).ayanamsa(2451545), 23, 1e-9, 'custom value');
  near(createSky().ayanamsa(JAN_2024), lahiri.ayanamsa(JAN_2024), 1e-9, 'default Lahiri');
  assert.throws(() => createSky({ ayanamsa: 'true-lahiri' }), /Unknown ayanamsa/);
  assert.throws(() => createSky({ ayanamsa: 'nope' }));
});

test('outer planets appear only when asked for', () => {
  assert.equal(createSky().grahas.length, 9);
  assert.equal(createSky({ outer: true }).grahas.length, 12);
});

test('panchang limbs are consistent', () => {
  const p = createSky().panchang(JAN_2024);
  assert.equal(p.tithi.name, 'Krishna Panchami');
  assert.equal(p.nakshatra.name, 'Magha');
  assert.ok(p.nakshatra.pada >= 1 && p.nakshatra.pada <= 4);
});
