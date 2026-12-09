import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSky, jdFromMs, RASHIS } from '../src/astro/index.js';
import { renderChart, buildChartModels, chartCaptions, RENDERERS } from '../src/ui/charts/index.js';
import { signInHouse } from '../src/ui/charts/north.js';
import { bhavasInSign } from '../src/ui/charts/shared.js';

const jd = jdFromMs(Date.parse('2024-01-01T00:00:00Z'));
const sky = createSky();
const positions = sky.positions(jd, 23.1765, 75.7885);
const baseState = { t: Date.parse('2024-01-01T00:00:00Z'), lagna: 'now', moon: 'transit' };
const models = (patch = {}) => buildChartModels(positions, { ...baseState, ...patch }, { ayanamsaName: 'Lahiri', ayanamsaDeg: 24.19 });
const plottedItems = (svg) => [...svg.matchAll(/class="degree-item" data-key="([^"]+)" data-degree="([^"]+)" data-longitude="([^"]+)" data-sign="([^"]+)" data-x="([^"]+)" data-y="([^"]+)" data-scale="([^"]+)"/g)]
  .map(([, key, degree, lon, sign, x, y, scale]) => ({ key, degree: +degree, lon: +lon, sign: +sign, x: +x, y: +y, scale: +scale }));

function assertNoChipOverlap(items) {
  items.forEach((a, i) => items.slice(i + 1).forEach((b) => {
    assert.ok(Math.abs(a.x - b.x) >= 20 * (a.scale + b.scale) - 0.02
      || Math.abs(a.y - b.y) >= 8 * (a.scale + b.scale) - 0.02, `${a.key} overlaps ${b.key}`);
  }));
}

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

test('all chart styles overlay twelve dashed boundaries without moving Rashi chips', () => {
  for (const chalitType of ['sripati', 'placidus']) for (const chalitPosition of ['middle', 'start']) {
    const bhavas = sky.bhavas(jd, 23.1765, 75.7885, chalitType, chalitPosition);
    const state = { ...baseState, chalit: 'yes', chalitType, chalitPosition, lagna: '4', moon: '11' };
    const m = buildChartModels(positions, state,
      { ayanamsaName: 'Lahiri', ayanamsaDeg: sky.ayanamsa(jd), bhavas });
    for (const style of Object.keys(RENDERERS)) for (const model of [m.lagna, m.moon]) {
      const svg = renderChart(style, model);
      const markers = [...svg.matchAll(/class="chalit-boundary" data-house="(\d+)" data-longitude="([^"]+)"/g)];
      assert.equal(markers.length, 12, `${style} ${chalitType}`);
      for (const [house, lon] of markers.map((match) => [Number(match[1]), Number(match[2])])) {
        assert.equal(lon, bhavas.boundaries[house - 1]);
      }
      assert.equal((svg.match(/stroke-dasharray="4 3"/g) || []).length, 12);
      const boundaries = [...svg.matchAll(/<g class="chalit-boundary"[\s\S]*?<\/g>/g)];
      boundaries.forEach(([boundary]) => {
        const isLagna = chalitPosition === 'start' && boundary.includes('data-house="1"');
        const stroke = boundary.match(/<line[^>]*stroke="([^"]+)"/)[1];
        assert.equal(stroke, isLagna ? 'var(--lagna-line)' : 'var(--kumkum)', `${style} ${chalitPosition} boundary line`);
        assert.match(boundary, /<text[^>]*fill="var\(--kumkum\)"/, `${style} boundary label`);
      });
      assert.doesNotMatch(svg, /NaN|Infinity/);
      assert.deepEqual(model.grahas, positions.grahas);
      assert.deepEqual(model.ascendant, positions.ascendant);
    }
    assert.deepEqual(m.lagna.bhavas.boundaries, m.moon.bhavas.boundaries);
    const legend = chartCaptions(state, m.house1, bhavas).chalit;
    assert.ok(legend.includes(`Asc at ${chalitPosition}`));
    assert.equal(legend.includes('modified convention'), chalitPosition !== (chalitType === 'placidus' ? 'start' : 'middle'));
    for (const chart of Object.keys(RENDERERS)) {
      const caption = chartCaptions({ ...state, chart }, m.house1, bhavas).chalit;
      assert.equal(caption.includes('B1 line is deep blue to identify the exact Lagna'), chalitPosition === 'start', chart);
    }
  }
});

test('Chalit boundaries are omitted when disabled or unavailable and errors reach captions', () => {
  const bhavas = sky.bhavas(jd, 23.1765, 75.7885, 'placidus');
  const unavailable = sky.bhavas(jd, 80, 0, 'placidus');
  for (const [chalit, data] of [['no', bhavas], ['yes', unavailable]]) {
    const state = { ...baseState, chalit, chalitType: 'placidus' };
    const m = buildChartModels(positions, state, { ayanamsaName: 'Lahiri', ayanamsaDeg: 24, bhavas: data });
    for (const style of Object.keys(RENDERERS)) assert.doesNotMatch(renderChart(style, m.lagna), /chalit-boundary/);
    const caption = chartCaptions(state, m.house1, data).chalit;
    if (chalit === 'yes') assert.match(caption, /Chalit markers unavailable:.*polar latitude/);
    else assert.doesNotMatch(caption, /Chalit/);
  }
});

test('North Chalit rays preserve planet chips and leave other chart styles unchanged', () => {
  const bhavas = sky.bhavas(jd, 23.1765, 75.7885, 'placidus');
  const state = { ...baseState, chart: 'north', chalit: 'yes', chalitType: 'placidus', chalitPosition: 'start', lagna: '4', moon: '11' };
  const m = buildChartModels(positions, state, { ayanamsaName: 'Lahiri', ayanamsaDeg: 24, bhavas });
  for (const model of [m.lagna, m.moon]) {
    const svg = renderChart('north', model);
    const normal = renderChart('north', { ...model, bhavas: null });
    assert.match(svg, /class="north-chalit-overlay"/);
    assert.equal((svg.match(/<rect /g) || []).length, (normal.match(/<rect /g) || []).length);
    const positionsOnly = (html) => plottedItems(html).map(({ key, degree, lon, sign }) => ({ key, degree, lon, sign }));
    assert.equal(plottedItems(svg).length, model.grahas.length + 1);
    assert.deepEqual(positionsOnly(svg), positionsOnly(normal));
    assert.ok(svg.indexOf('north-chalit-overlay') < svg.indexOf('class="rashi-label"'));
    assert.doesNotMatch(normal, /north-chalit-overlay/);
  }
  const legend = chartCaptions(state, m.house1, bhavas).chalit;
  assert.match(legend, /red dashed B1–B12 fan from the centre or inner corners/);
  assert.match(legend, /same 0°–30° degree rays/);
  assert.doesNotMatch(legend, /left to right/);
  for (const style of ['clock', 'south', 'east']) {
    assert.doesNotMatch(renderChart(style, m.lagna), /north-chalit-overlay/);
    assert.doesNotMatch(chartCaptions({ ...state, chart: style }, m.house1, bhavas).chalit, /fan from the centre/);
  }
});

test('square charts place grahas and Lagna at fractional degrees on the same line as Bhava markers', () => {
  for (const sign of Array.from({ length: 12 }, (_, i) => i)) {
    const degree = 9.25, lon = sign * 30 + degree;
    const model = {
      ...models().lagna, house1: 0,
      grahas: [{ ...positions.grahas[0], rashi: sign, degree, lon }],
      ascendant: { rashi: sign, degree, lon },
      bhavas: { system: 'placidus', position: 'start', boundaries: [lon] },
    };
    for (const style of ['north', 'south', 'east']) {
      const svg = renderChart(style, model), items = plottedItems(svg);
      assert.equal(items.length, 2);
      const boundary = svg.match(/class="chalit-boundary" data-house="1"[\s\S]*?<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/).slice(1).map(Number);
      const [x1, y1, x2, y2] = boundary;
      for (const item of items) {
        assert.equal(item.degree, degree);
        assert.equal(item.lon, lon);
        const distance = Math.abs((item.x - x1) * (y2 - y1) - (item.y - y1) * (x2 - x1)) / Math.hypot(x2 - x1, y2 - y1);
        assert.ok(distance < 0.02, `${style} ${item.key} degree alignment: ${distance}`);
        if (sign === 0 && style === 'south') assert.ok(Math.abs(item.x - (100 + 100 * degree / 30)) < 0.01);
        if (sign === 0 && style === 'east') assert.ok(Math.abs(item.x - (400 / 3 + 400 / 3 * degree / 30)) < 0.01);
        if (sign === 0 && style === 'north') {
          const endX = 300 - 100 * degree / 15, endY = 100 - 100 * degree / 15;
          assert.ok(Math.abs((item.x - 200) * (endY - 200) - (item.y - 200) * (endX - 200)) / Math.hypot(endX - 200, endY - 200) < 0.02);
        }
      }
      assertNoChipOverlap(items);
      assert.ok(items[0].x !== items[1].x || items[0].y !== items[1].y);
    }
  }
});

test('South Chalit markers use corner fans, horizontal sides and vertical top/bottom boxes', () => {
  for (const degree of [0, 15, 29.99]) {
    const t = degree / 30, first = t <= 0.5;
    const expected = [
      [[100 + 100 * t, 0], [100 + 100 * t, 100]],
      [[200 + 100 * t, 0], [200 + 100 * t, 100]],
      [[300, 100], first ? [400, 100 - 200 * t] : [500 - 200 * t, 0]],
      [[300, 100 + 100 * t], [400, 100 + 100 * t]],
      [[300, 200 + 100 * t], [400, 200 + 100 * t]],
      [[300, 300], first ? [300 + 200 * t, 400] : [400, 500 - 200 * t]],
      [[200 + 100 * t, 300], [200 + 100 * t, 400]],
      [[100 + 100 * t, 300], [100 + 100 * t, 400]],
      [[100, 300], first ? [0, 300 + 200 * t] : [200 * t - 100, 400]],
      [[0, 200 + 100 * t], [100, 200 + 100 * t]],
      [[0, 100 + 100 * t], [100, 100 + 100 * t]],
      [[100, 100], first ? [100 - 200 * t, 0] : [0, 200 * t - 100]],
    ];
    for (const base of [models().lagna, models().moon]) {
      const model = { ...base, bhavas: { system: 'placidus', boundaries: expected.map((_, sign) => sign * 30 + degree) } };
      const svg = renderChart('south', model);
      const markers = [...svg.matchAll(/class="chalit-boundary" data-house="(\d+)" data-longitude="([^"]+)"[\s\S]*?<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)];
      assert.equal(markers.length, 12);
      markers.forEach(([, house, lon, ...coords], sign) => {
        assert.equal(+house, sign + 1);
        assert.equal(+lon, sign * 30 + degree);
        coords.map(Number).forEach((value, i) => assert.ok(Math.abs(value - expected[sign].flat()[i]) < 0.01,
          `${RASHIS[sign].name} at ${degree} degrees, coordinate ${i}: ${value}`));
      });
      assert.equal((svg.match(/stroke-dasharray="4 3"/g) || []).length, 12);
      assertNoChipOverlap(plottedItems(svg));
    }
  }
});

test('East Chalit markers fan from the central panel and cross side boxes horizontally', () => {
  const a = 400 / 3, b = 800 / 3;
  for (const degree of [0, 15, 29.99]) {
    const t = degree / 30;
    const expected = [
      [[a + a * t, 0], [a + a * t, a]],
      [[a, a], [a * (1 - t), 0]],
      [[a, a], [0, a * t]],
      [[0, a + a * t], [a, a + a * t]],
      [[a, b], [0, b + a * t]],
      [[a, b], [a * t, 400]],
      [[a + a * t, b], [a + a * t, 400]],
      [[b, b], [400 - a * t, 400]],
      [[b, b], [400, 400 - a * t]],
      [[b, a + a * t], [400, a + a * t]],
      [[b, a], [400, a * (1 - t)]],
      [[b, a], [400 - a * t, 0]],
    ];
    for (const base of [models().lagna, models().moon]) {
      const model = { ...base, bhavas: { system: 'placidus', boundaries: expected.map((_, sign) => sign * 30 + degree) } };
      const svg = renderChart('east', model);
      const markers = [...svg.matchAll(/class="chalit-boundary" data-house="(\d+)" data-longitude="([^"]+)"[\s\S]*?<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)];
      assert.equal(markers.length, 12);
      markers.forEach(([, house, lon, ...coords], sign) => {
        assert.equal(+house, sign + 1);
        assert.equal(+lon, sign * 30 + degree);
        coords.map(Number).forEach((value, i) => assert.ok(Math.abs(value - expected[sign].flat()[i]) < 0.01,
          `${RASHIS[sign].name} at ${degree} degrees, coordinate ${i}: ${value}`));
      });
      assert.equal((svg.match(/stroke-dasharray="4 3"/g) || []).length, 12);
      assertNoChipOverlap(plottedItems(svg));
    }
  }
});

test('same-degree conjunctions stack without overlapping, including Lagna and all optional grahas', () => {
  const all = createSky({ outer: true }).positions(jd, 23.1765, 75.7885);
  const degree = 9;
  for (const sign of [0, 1, 2]) {
    const model = {
      ...models().lagna, house1: 0,
      grahas: all.grahas.map((g) => ({ ...g, rashi: sign, degree, lon: sign * 30 + degree })),
      ascendant: { rashi: sign, degree, lon: sign * 30 + degree },
    };
    for (const style of ['north', 'south', 'east']) {
      const svg = renderChart(style, model), items = plottedItems(svg);
      assert.equal(items.length, all.grahas.length + 1);
      assertNoChipOverlap(items);
      const sorted = [...items].sort((a, b) => a.x - b.x || a.y - b.y);
      const a = sorted[0], b = sorted[sorted.length - 1], length = Math.hypot(b.x - a.x, b.y - a.y);
      assert.ok(length > 0);
      for (const item of items) {
        assert.equal(item.degree, degree);
        assert.ok(Math.abs((item.x - a.x) * (b.y - a.y) - (item.y - a.y) * (b.x - a.x)) / length < 0.03);
      }
      assert.doesNotMatch(svg, /NaN|Infinity/);
    }
  }
});

test('degree placement handles close positions across sign boundaries without clipping or overlapping chips', () => {
  const model = {
    ...models().lagna, house1: 11,
    grahas: positions.grahas.map((g, i) => {
      const sign = i % 2 ? 0 : 11, degree = [0, 0.01, 29.99][i % 3];
      return { ...g, rashi: sign, degree, lon: sign * 30 + degree };
    }),
    ascendant: { rashi: 0, degree: 0, lon: 0 },
  };
  for (const style of ['north', 'south', 'east']) {
    const items = plottedItems(renderChart(style, model));
    assert.equal(items.length, model.grahas.length + 1);
    assertNoChipOverlap(items);
    for (const item of items) {
      assert.ok(item.x - 20 * item.scale >= -22 && item.x + 20 * item.scale <= 422);
      assert.ok(item.y - 8 * item.scale >= -22 && item.y + 8 * item.scale <= 422);
    }
  }
});

test('North Chalit rays follow sign degrees from the centre or inner corner, including the zodiac wrap', () => {
  const anchors = [
    [200, 200], [100, 100], [100, 100], [200, 200], [100, 300], [100, 300],
    [200, 200], [300, 300], [300, 300], [200, 200], [300, 100], [300, 100],
  ];
  const starts = [
    [300, 100], [200, 0], [0, 0], [100, 100], [0, 200], [0, 400],
    [100, 300], [200, 400], [400, 400], [300, 300], [400, 200], [400, 0],
  ];
  const midpoints = [
    [200, 0], [100, 0], [0, 100], [0, 200], [0, 300], [100, 400],
    [200, 400], [300, 400], [400, 300], [400, 200], [400, 100], [300, 0],
  ];
  for (const house1 of [0, 11]) for (const degree of [0, 15, 29.99]) {
    const model = {
      ...models().lagna, house1,
      bhavas: { system: 'placidus', boundaries: anchors.map((_, i) => signInHouse(i + 1, house1) * 30 + degree) },
    };
    const lines = [...renderChart('north', model).matchAll(/<g class="chalit-boundary"[^>]*><title>[^<]*<\/title><line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)];
    assert.equal(lines.length, 12);
    lines.forEach(([, x1, y1, x2, y2], i) => {
      assert.deepEqual([Number(x1), Number(y1)], anchors[i]);
      if (degree === 0 || degree === 15) {
        assert.deepEqual([Number(x2), Number(y2)], (degree === 0 ? starts : midpoints)[i]);
      }
      assert.ok(Math.hypot(Number(x2) - Number(x1), Number(y2) - Number(y1)) >= 100);
      assert.ok([x2, y2].every((n) => Number(n) >= 0 && Number(n) <= 400));
    });
  }
});

test('square chart Lagna references mark madhya in Middle and coincide with B1 in Start', () => {
  for (const style of ['north', 'south', 'east']) for (const system of ['sripati', 'placidus']) {
    let startPoint;
    for (const position of ['start', 'middle']) {
      const bhavas = sky.bhavas(jd, 23.1765, 75.7885, system, position);
      const state = { ...baseState, chart: style, chalit: 'yes', chalitType: system, chalitPosition: position, lagna: '4', moon: '11' };
      const m = buildChartModels(positions, state, { ayanamsaName: 'Lahiri', ayanamsaDeg: 24, bhavas });
      assert.ok(Math.abs(bhavas.houses[0].cusp - positions.ascendant.lon) < 1e-9);
      for (const [chart, model] of Object.entries({ lagna: m.lagna, moon: m.moon })) {
        const svg = renderChart(style, model);
        const reference = svg.match(/<g class="lagna-reference" data-longitude="([^"]+)" data-position="([^"]+)">([\s\S]*?)<\/g>/);
        assert.ok(reference);
        assert.equal(Number(reference[1]), positions.ascendant.lon);
        assert.equal(reference[2], position);
        const dot = reference[3].match(/<circle cx="([^"]+)" cy="([^"]+)"/).slice(1);
        const boundary = svg.match(/class="chalit-boundary" data-house="1"[\s\S]*?<line[^>]* x2="([^"]+)" y2="([^"]+)"/).slice(1);
        if (position === 'start') {
          assert.deepEqual(dot, boundary);
          assert.doesNotMatch(reference[3], /<line/);
          startPoint = { ...startPoint, [chart]: dot };
        } else {
          assert.deepEqual(dot, startPoint[chart]);
          assert.notDeepEqual(dot, boundary);
          assert.match(reference[3], /madhya \(middle\), not its start/);
          assert.match(reference[3], /<line[^>]*stroke="var\(--turmeric\)"/);
        }
        const withoutChalit = renderChart(style, { ...model, bhavas: null });
        assert.match(withoutChalit, /class="lagna-reference"[^>]*data-position="rashi"[\s\S]*?<line[^>]*stroke="var\(--turmeric\)"/);
        assert.doesNotMatch(renderChart('clock', model), /class="lagna-reference"/);
      }
      const legend = chartCaptions(state, m.house1, bhavas).chalit;
      assert.match(legend, position === 'middle' ? /exact Lagna as Bhava 1 madhya/ : /exact Lagna on B1/);
    }
  }
});

test('square charts retain the exact Lagna line in every sign without Chalit or with Middle Chalit', () => {
  for (const base of [models({ lagna: '4' }).lagna, models({ moon: '11' }).moon]) {
    for (let sign = 0; sign < 12; sign++) for (const degree of [0, 9.25, 15, 29.99]) {
      const lon = sign * 30 + degree;
      const model = { ...base, ascendant: { rashi: sign, degree, lon } };
      for (const style of ['north', 'south', 'east']) {
        let normalLine;
        for (const bhavas of [null, { system: 'placidus', position: 'middle', boundaries: [] }]) {
          const svg = renderChart(style, { ...model, bhavas });
          const references = [...svg.matchAll(/<g class="lagna-reference" data-longitude="([^"]+)"[^>]*>([\s\S]*?)<\/g>/g)];
          assert.equal(references.length, 1, style);
          const [, longitude, reference] = references[0];
          assert.equal(+longitude, lon);
          const line = reference.match(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" stroke="var\(--turmeric\)"/).slice(1).map(Number);
          const [x1, y1, x2, y2] = line;
          assert.ok(Math.hypot(x2 - x1, y2 - y1) > 0, `${style} ${sign} ${degree}`);
          const dot = reference.match(/<circle cx="([^"]+)" cy="([^"]+)"/).slice(1).map(Number);
          assert.deepEqual(dot, [x2, y2]);
          const lagna = plottedItems(svg).find((item) => item.key === 'ascendant');
          const distance = Math.abs((lagna.x - x1) * (y2 - y1) - (lagna.y - y1) * (x2 - x1)) / Math.hypot(x2 - x1, y2 - y1);
          assert.ok(distance < 0.02, `${style} Lagna degree alignment: ${distance}`);
          if (bhavas) assert.deepEqual(line, normalLine);
          else normalLine = line;
        }
      }
    }
  }
});

test('square chart markers map degrees within a sign, including exact sign boundaries', () => {
  const poly = [[100, 0], [200, 0], [200, 100], [100, 100]];
  const model = { bhavas: { system: 'placidus', boundaries: [30, 45, 59.9, 60] } };
  const svg = bhavasInSign(model, 1, poly);
  assert.match(svg, /data-house="1"[\s\S]*?x1="100.00"/);
  assert.match(svg, /data-house="2"[\s\S]*?x1="150.00"/);
  assert.match(svg, /data-house="3"[\s\S]*?x1="199.67"/);
  assert.doesNotMatch(svg, /data-house="4"/);
  const triangle = bhavasInSign({ bhavas: { system: 'placidus', boundaries: [0] } }, 0,
    [[0, 0], [100, 0], [100, 100]]);
  assert.match(triangle, /y1="-4.00".*y2="4.00"/);
});

test('clock Chalit boundaries use actual angular longitude', () => {
  const model = { ...models().lagna, bhavas: { system: 'placidus', boundaries: [0] } };
  const svg = renderChart('clock', model);
  assert.match(svg, /class="chalit-boundary"[^>]*><title>[^<]+<\/title><line x1="0.00" y1="-98.00" x2="0.00" y2="-298.00"/);
});
