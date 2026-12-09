import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bhavasAt, createSky, jdFromMs, tropicalAscendant } from '../src/astro/index.js';
import { localSiderealTime } from '../src/astro/ascendant.js';
import { D2R, R2D, rev, wrap180 } from '../src/astro/math.js';

const jd = jdFromMs(Date.parse('2024-01-01T00:00:00Z'));
const near = (a, b, tol = 1e-7) => assert.ok(Math.abs(wrap180(a - b)) < tol, `${a} vs ${b}`);

test('Placidus reproduces published ARMC 100°, latitude 40° reference cusps', () => {
  // https://skydegrees.com/house-systems/placidus (obliquity 23.4393°).
  const epoch = 2451543.5;
  const lon = wrap180(100 - localSiderealTime(epoch, 0));
  const { boundaries: b, error } = bhavasAt(epoch, 40, lon, 0, 'placidus');
  assert.equal(error, null);
  near(b[9], 99.189513, 1e-6);
  near(b[10], 132.507284, 1e-6);
  near(b[11], 162.501965, 1e-6);
  near(b[1], 214.762346, 1e-6);
  near(b[0], tropicalAscendant(epoch, 40, lon));
});

test('Sripati boundaries bisect adjacent Porphyry madhyas across the zodiac wrap', () => {
  const lat = 23.1765, lon = 75.7885;
  const asc = tropicalAscendant(jd, lat, lon);
  const ramc = localSiderealTime(jd, lon) * D2R;
  const eps = (23.4393 - 3.563e-7 * (jd - 2451543.5)) * D2R;
  const mc = rev(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * R2D);
  const centres = [];
  const angles = [asc, rev(mc + 180), rev(asc + 180), mc];
  angles.forEach((start, q) => {
    for (let k = 0; k < 3; k++) centres.push(rev(start + k * rev(angles[(q + 1) % 4] - start) / 3));
  });
  const { boundaries: b } = bhavasAt(jd, lat, lon, 0);
  centres.forEach((centre, i) => {
    const prev = centres[(i + 11) % 12];
    near(b[i], prev + rev(centre - prev) / 2);
  });
  assert.ok(rev(asc - b[0]) < rev(b[1] - b[0]));
});

test('both systems keep ordered opposite boundaries in both hemispheres and use selected ayanamsa', () => {
  for (const lat of [-66, -40, 0, 40, 66]) for (const lon of [-170, 0, 170]) {
    for (const system of ['sripati', 'placidus']) {
      const raw = bhavasAt(jd, lat, lon, 0, system);
      assert.equal(raw.error, null);
      const b = raw.boundaries;
      assert.equal(b.length, 12);
      assert.ok(Math.abs(b.reduce((total, x, i) => total + rev(b[(i + 1) % 12] - x), 0) - 360) < 1e-7);
      for (let i = 0; i < 6; i++) near(b[i + 6], b[i] + 180);
      const sky = createSky({ ayanamsa: 'raman' });
      const shifted = sky.bhavas(jd, lat, lon, system).boundaries;
      b.forEach((x, i) => near(shifted[i], x - sky.ayanamsa(jd)));
    }
  }
});

test('Placidus obeys semi-arc equations in the southern hemisphere', () => {
  const lat = -33.87, lon = 151.21;
  const b = bhavasAt(jd, lat, lon, 0, 'placidus').boundaries;
  const armc = localSiderealTime(jd, lon);
  const eps = (23.4393 - 3.563e-7 * (jd - 2451543.5)) * D2R;
  for (const [i, f, above] of [[10, 1 / 3, true], [11, 2 / 3, true], [1, 2 / 3, false], [2, 1 / 3, false]]) {
    const dec = Math.asin(Math.sin(eps) * Math.sin(b[i] * D2R));
    const ra = rev(Math.atan2(Math.sin(b[i] * D2R) * Math.cos(eps), Math.cos(b[i] * D2R)) * R2D);
    const semiDay = Math.acos(-Math.tan(lat * D2R) * Math.tan(dec)) * R2D;
    near(rev(ra - armc), above ? f * semiDay : 180 - f * (180 - semiDay));
  }
});

test('undefined polar houses return an explicit error without fallback markers', () => {
  for (const lat of [-80, 80]) {
    const result = bhavasAt(jd, lat, 0, 24, 'placidus');
    assert.match(result.error, /polar latitude/);
    assert.deepEqual(result.boundaries, []);
  }
  assert.throws(() => bhavasAt(jd, NaN, 0, 24), RangeError);
  assert.throws(() => bhavasAt(jd, 20, 0, 24, 'invalid'), RangeError);
});

test('house boundaries respond to the astronomical moment and selected coordinates', () => {
  const sky = createSky();
  for (const system of ['sripati', 'placidus']) {
    const base = sky.bhavas(jd, 23, 75, system).boundaries;
    assert.notDeepEqual(base, sky.bhavas(jd + 1 / 24, 23, 75, system).boundaries);
    assert.notDeepEqual(base, sky.bhavas(jd, -23, 75, system).boundaries);
    assert.notDeepEqual(base, sky.bhavas(jd, 23, -75, system).boundaries);
  }
});

test('both systems support independent start and middle conventions with correct boundaries', () => {
  const sky = createSky();
  for (const system of ['sripati', 'placidus']) {
    const starts = sky.bhavas(jd, 23, 75, system, 'start');
    const middle = sky.bhavas(jd, 23, 75, system, 'middle');
    assert.equal(starts.position, 'start');
    assert.equal(middle.position, 'middle');
    near(starts.boundaries[0], sky.ascendant(jd, 23, 75));
    assert.notDeepEqual(starts.boundaries, middle.boundaries);
    starts.boundaries.forEach((cusp, i, b) => {
      const prev = b[(i + 11) % 12];
      near(middle.boundaries[i], prev + rev(cusp - prev) / 2);
    });
    const traditional = system === 'placidus' ? starts : middle;
    assert.deepEqual(sky.bhavas(jd, 23, 75, system).boundaries, traditional.boundaries);
  }
  assert.throws(() => sky.bhavas(jd, 23, 75, 'sripati', 'invalid'), RangeError);
});

test('table positions preserve calculated cusps and contiguous house intervals across the zodiac wrap', () => {
  for (const system of ['sripati', 'placidus']) {
    const raw = bhavasAt(jd, 23, 75, 24, system, 'start');
    for (const position of ['middle', 'start']) {
      const { boundaries, houses } = bhavasAt(jd, 23, 75, 24, system, position);
      assert.equal(houses.length, 12);
      houses.forEach((house, i) => {
        assert.equal(house.house, i + 1);
        assert.equal(house.start, boundaries[i]);
        assert.equal(house.end, houses[(i + 1) % 12].start);
        near(house.cusp, raw.boundaries[i]);
        near(house.middle, house.start + rev(house.end - house.start) / 2);
        if (position === 'start') assert.equal(house.cusp, house.start);
        else assert.ok(rev(house.cusp - house.start) < rev(house.end - house.start));
      });
      assert.ok(houses.some((house) => house.end < house.start));
    }
  }
});
