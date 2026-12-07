import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSky, jdFromMs } from '../src/astro/index.js';
import { renderChart, buildChartModels, RENDERERS } from '../src/ui/charts/index.js';
import { signInHouse } from '../src/ui/charts/north.js';

const jd = jdFromMs(Date.parse('2024-01-01T00:00:00Z'));
const sky = createSky();
const positions = sky.positions(jd, 23.1765, 75.7885);
const baseState = { t: Date.parse('2024-01-01T00:00:00Z'), lagna: 'now', moon: 'transit', orient: 'lagna' };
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
