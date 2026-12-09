import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSky, jdFromMs, RASHIS } from '../src/astro/index.js';
import { renderChart, buildChartModels, RENDERERS } from '../src/ui/charts/index.js';
import { signInHouse } from '../src/ui/charts/north.js';

const jd = jdFromMs(Date.parse('2024-01-01T00:00:00Z'));
const sky = createSky();
const positions = sky.positions(jd, 23.1765, 75.7885);
const baseState = { t: Date.parse('2024-01-01T00:00:00Z'), lagna: 'now', moon: 'transit' };
const models = (patch = {}) => buildChartModels(positions, { ...baseState, ...patch }, { ayanamsaName: 'Lahiri', ayanamsaDeg: 24.19 });

test('every chart style renders an SVG with one chip per graha plus the Lagna', () => {
  for (const style of Object.keys(RENDERERS)) {
    const svg = renderChart(style, models().lagna);
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/, style);
    const chips = style === 'clock' ? (svg.match(/<circle cx=/g) || []).length : (svg.match(/rx="7"/g) || []).length;
    assert.equal(chips, style === 'clock' ? 9 : 10, style);
  }
});

test('a chosen rashi is always house 1 in both charts', () => {
  const m = models({ lagna: '4', moon: '11' });
  assert.equal(m.house1.lagna, 4);
  assert.equal(m.house1.moon, 11);
  assert.equal(signInHouse(1, 4), 4);
  assert.equal(signInHouse(12, 4), 3);
});

test('transit Moon sets house 1 of the Moon chart', () => {
  const moon = positions.grahas.find((g) => g.key === 'moon');
  assert.equal(models().house1.moon, moon.rashi);
});

test('clock keeps Mesha at the top even with a legacy orientation setting', () => {
  assert.equal(models({ orient: 'lagna' }).lagna.ref, 90);
  assert.equal(models({ lagna: '4' }).lagna.ref, 90);
});

test('clock model shows the selected place time for the astronomical instant', () => {
  const newYork = models({ timeZone: 'America/New_York' }).lagna;
  const kolkata = models({ timeZone: 'Asia/Kolkata' }).lagna;
  assert.notEqual(newYork.info[0].text, kolkata.info[0].text);
  assert.notEqual(newYork.info[1].text, kolkata.info[1].text);
  assert.equal(newYork.ascendant.lon, kolkata.ascendant.lon);
});

test('South and East charts omit visible house numbers but retain house information', () => {
  for (const style of ['south', 'east']) {
    for (const model of [models().lagna, models().moon]) {
      const svg = renderChart(style, model);
      assert.doesNotMatch(svg, /fill="var\(--turmeric\)">\d{1,2}<\/(?:text|tspan)>/, style);
      assert.match(svg, /<title>[^<]+: house 1<\/title>/, style);
      assert.match(svg, /fill="var\(--(?:turmeric|moon)-soft\)"/, style);
    }
  }
});

test('North chart labels each house with its sign number and rashi name', () => {
  for (const model of [models({ lagna: '4', moon: '11' }).lagna, models({ lagna: '4', moon: '11' }).moon]) {
    const labels = [...renderChart('north', model).matchAll(/<text class="rashi-label"[^>]*><tspan[^>]*>(\d+)<\/tspan> ([^<]+)<\/text>/g)];
    assert.equal(labels.length, 12);
    labels.forEach(([, number, name], i) => {
      const sign = signInHouse(i + 1, model.house1);
      assert.equal(Number(number), sign + 1);
      assert.equal(name, RASHIS[sign].name);
    });
  }
});
