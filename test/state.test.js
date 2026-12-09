import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, DEFAULT_PLACE, placeForTimeZone, timeZoneForCoordinates } from '../src/ui/state.js';
import { CAPITALS } from '../src/ui/capitals.js';

test('invalid URL values fall back to defaults', () => {
  const { state } = createStore('?chart=martian&lat=95&lon=10&outer=maybe', 'Etc/UTC');
  assert.equal(state.chart, 'clock');
  assert.equal(state.outer, 'no');
  assert.equal(state.lat, DEFAULT_PLACE.lat);
});

test('default place is the capital of the device time zone’s country', () => {
  const place = (tz) => createStore('', tz).state.place;
  assert.equal(place('Asia/Kolkata'), 'New Delhi, India');
  assert.equal(place('Asia/Calcutta'), 'New Delhi, India');
  assert.equal(place('Europe/Paris'), 'Paris, France');
  assert.equal(place('America/Chicago'), 'Washington, United States');
  assert.equal(place('Australia/Perth'), 'Canberra, Australia');
  assert.equal(place('Iceland'), 'Reykjavik, Iceland');
});

test('unknown time zones fall back to New Delhi, and URL coordinates win', () => {
  for (const tz of ['Etc/UTC', 'UTC', 'Mars/Olympus', undefined]) assert.deepEqual(placeForTimeZone(tz), DEFAULT_PLACE);
  assert.equal(DEFAULT_PLACE.place, 'New Delhi, India');
  const { state } = createStore('?lat=22.57&lon=88.36&place=Kolkata', 'Europe/Paris');
  assert.deepEqual([state.lat, state.lon, state.place], [22.57, 88.36, 'Kolkata']);
});

test('every capital is within the supported latitude range', () => {
  for (const [cc, [, lat, lon]] of Object.entries(CAPITALS)) {
    assert.ok(Math.abs(lat) <= 66 && Math.abs(lon) <= 180, cc);
  }
});

test('every country time zone known to the runtime resolves to a capital', () => {
  // Antarctica, Svalbard (beyond ±66°), Tokelau and the US minor islands have no usable capital.
  const noCapital = /^(Antarctica\/|Arctic\/Longyearbyen$|Pacific\/(Fakaofo|Midway|Wake)$)/;
  const india = CAPITALS.IN[3].split(' ');
  const missing = Intl.supportedValuesOf('timeZone')
    .filter((tz) => !noCapital.test(tz) && !india.includes(tz) && placeForTimeZone(tz).place === DEFAULT_PLACE.place);
  assert.deepEqual(missing, []);
});

test('valid URL values are read', () => {
  const { state } = createStore('?chart=east&lagna=4&moon=11&ayan=raman&lat=22.57&lon=88.36&place=Kolkata');
  assert.deepEqual([state.chart, state.lagna, state.moon, state.ayan, state.lat, state.place], ['east', '4', '11', 'raman', 22.57, 'Kolkata']);
});

test('place time zone follows coordinates and survives shared URLs', () => {
  assert.equal(timeZoneForCoordinates(40.7128, -74.006), 'America/New_York');
  const oldLink = createStore('?lat=40.7128&lon=-74.006&place=New%20York', 'Asia/Kolkata').state;
  assert.equal(oldLink.timeZone, 'America/New_York');
  const shared = createStore('?lat=40.7128&lon=-74.006&timeZone=America%2FNew_York', 'Asia/Kolkata').state;
  assert.equal(shared.timeZone, 'America/New_York');
  const invalid = createStore('?lat=40.7128&lon=-74.006&timeZone=Mars%2FOlympus', 'Asia/Kolkata').state;
  assert.equal(invalid.timeZone, 'America/New_York');
  assert.equal(createStore('', 'America/Chicago').state.timeZone, 'America/New_York');
});

test('style defaults to minimal and accepts the known designs', () => {
  assert.equal(createStore('').state.style, 'minimal');
  assert.equal(createStore('?style=glass').state.style, 'glass');
  assert.equal(createStore('?style=retro').state.style, 'minimal');
});

test('theme defaults to day and still accepts night and auto', () => {
  assert.equal(createStore('').state.theme, 'day');
  assert.equal(createStore('?theme=night').state.theme, 'night');
  assert.equal(createStore('?theme=auto').state.theme, 'auto');
  assert.equal(createStore('?theme=dusk').state.theme, 'day');
});

test('listeners receive only the keys that changed', () => {
  const store = createStore('');
  let got = null;
  store.subscribe((changed) => { got = [...changed]; });
  store.set({ chart: 'north', lagna: 'now' });
  assert.deepEqual(got, ['chart']);
});

test('chart scrolling is opt-in and its settings can be shared', () => {
  const defaults = createStore('').state;
  assert.deepEqual([defaults.scroll, defaults.scrollStep, defaults.scrollUnit], ['no', 1, 'day']);
  const shared = createStore('?scroll=yes&scrollStep=6&scrollUnit=week').state;
  assert.deepEqual([shared.scroll, shared.scrollStep, shared.scrollUnit], ['yes', 6, 'week']);
});

test('invalid scroll settings fall back to a positive whole-day step', () => {
  for (const step of ['', '0', '-6', '1.5', 'Infinity', '6abc', '9007199254740992']) {
    const { state } = createStore(`?scroll=maybe&scrollStep=${step}&scrollUnit=hour`);
    assert.deepEqual([state.scroll, state.scrollStep, state.scrollUnit], ['no', 1, 'day']);
  }
});

test('Chalit overlay is opt-in and validates shareable house-system choices', () => {
  const defaults = createStore('').state;
  assert.deepEqual([defaults.chalit, defaults.chalitType], ['no', 'sripati']);
  const shared = createStore('?chalit=yes&chalitType=placidus').state;
  assert.deepEqual([shared.chalit, shared.chalitType], ['yes', 'placidus']);
  const invalid = createStore('?chalit=maybe&chalitType=equal').state;
  assert.deepEqual([invalid.chalit, invalid.chalitType], ['no', 'sripati']);
});

test('Chalit position is independently shareable while old links keep traditional defaults', () => {
  for (const system of ['sripati', 'placidus']) {
    const traditional = system === 'placidus' ? 'start' : 'middle';
    assert.equal(createStore(`?chalitType=${system}`).state.chalitPosition, traditional);
    assert.equal(createStore(`?chalitType=${system}&chalitPosition=invalid`).state.chalitPosition, traditional);
    for (const position of ['middle', 'start']) {
      const store = createStore(`?chalit=yes&chalitType=${system}&chalitPosition=${position}`);
      assert.equal(store.state.chalitPosition, position);
      store.set({ chalitType: system === 'placidus' ? 'sripati' : 'placidus' });
      assert.equal(store.state.chalitPosition, position);
    }
  }
});

test('True Lahiri links are accepted without changing the existing default or legacy Lahiri links', () => {
  assert.equal(createStore('').state.ayan, 'lahiri');
  assert.equal(createStore('?ayan=lahiri').state.ayan, 'lahiri');
  assert.equal(createStore('?ayan=true-lahiri').state.ayan, 'true-lahiri');
  assert.equal(createStore('?ayan=invalid').state.ayan, 'lahiri');
});
