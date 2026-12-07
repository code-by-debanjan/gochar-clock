import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, DEFAULT_PLACE } from '../src/ui/state.js';

test('invalid URL values fall back to defaults', () => {
  const { state } = createStore('?chart=martian&lat=95&lon=10&outer=maybe');
  assert.equal(state.chart, 'clock');
  assert.equal(state.outer, 'no');
  assert.equal(state.lat, DEFAULT_PLACE.lat);
});

test('valid URL values are read', () => {
  const { state } = createStore('?chart=east&lagna=4&moon=11&ayan=raman&lat=22.57&lon=88.36&place=Kolkata');
  assert.deepEqual([state.chart, state.lagna, state.moon, state.ayan, state.lat, state.place], ['east', '4', '11', 'raman', 22.57, 'Kolkata']);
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
  store.set({ chart: 'north', orient: 'lagna' });
  assert.deepEqual(got, ['chart']);
});
