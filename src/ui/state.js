// Single store for all settings. Settings persist in the URL so a view can be bookmarked or shared.
import { AYANAMSAS } from '../astro/index.js';
import { STYLE_IDS } from './style.js';

const RASHI_IDS = Array.from({ length: 12 }, (_, i) => String(i));

/** Allowed values for each persisted setting; the first is the default. */
export const CHOICES = {
  chart:    ['clock', 'north', 'south', 'east'],
  orient:   ['lagna', 'fixed'],
  lagna:    ['now', ...RASHI_IDS],
  moon:     ['transit', ...RASHI_IDS],
  outer:    ['no', 'yes'],
  ayan:     [...AYANAMSAS.map((a) => a.id), 'custom'],
  theme:    ['day', 'night', 'auto'],
  style:    STYLE_IDS,
  display:  ['auto', 'mobile', 'tablet', 'desktop'],
  table:    ['default', 'weekly', 'monthly', 'yearly'],
  levels:   ['pada', 'nakshatra', 'rashi'],
  stations: ['yes', 'no'],
};

export const DEFAULT_PLACE = { lat: 23.1765, lon: 75.7885, place: 'Ujjain, Madhya Pradesh, India' };
const DEFAULT_CUSTOM_AYANAMSA = 23.857092;

function readParams(search) {
  const p = new URLSearchParams(search);
  const out = {};
  for (const [key, allowed] of Object.entries(CHOICES)) {
    const v = p.get(key);
    out[key] = allowed.includes(v) ? v : allowed[0];
  }
  const num = (k, lo, hi) => { const x = parseFloat(p.get(k)); return Number.isFinite(x) && x >= lo && x <= hi ? x : null; };
  const lat = num('lat', -66, 66), lon = num('lon', -180, 180);
  if (lat != null && lon != null) Object.assign(out, { lat, lon, place: p.get('place') || '' });
  else Object.assign(out, DEFAULT_PLACE);
  out.ayanval = num('ayanval', 15, 30) ?? DEFAULT_CUSTOM_AYANAMSA;
  return out;
}

const PERSISTED = [...Object.keys(CHOICES), 'lat', 'lon', 'place', 'ayanval'];

export function createStore(search = typeof location !== 'undefined' ? location.search : '') {
  const state = {
    ...readParams(search),
    live: true, t: Date.now(), speed: 0,   // the moment shown
    rangeStart: '', rangeEnd: '',          // graha table range, 'YYYY-MM-DD'
  };
  const listeners = new Set();

  function persist() {
    try {
      const p = new URLSearchParams();
      for (const k of PERSISTED) {
        const v = state[k];
        if (k === 'lat' || k === 'lon') p.set(k, v.toFixed(4));
        else if (k === 'ayanval') { if (state.ayan === 'custom') p.set(k, v); }
        else if (k === 'place') { if (v) p.set(k, v); }
        else if (v !== CHOICES[k][0]) p.set(k, v); // keep URLs short: omit defaults
      }
      const qs = p.toString();
      history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    } catch { /* sandboxed frames may block history */ }
  }

  /** Apply a partial update and notify listeners with the set of keys that changed. */
  function set(patch) {
    const changed = new Set();
    for (const [k, v] of Object.entries(patch)) if (state[k] !== v) { state[k] = v; changed.add(k); }
    if (!changed.size) return;
    if ([...changed].some((k) => PERSISTED.includes(k))) persist();
    for (const fn of listeners) fn(changed, state);
  }

  return { state, set, subscribe: (fn) => (listeners.add(fn), () => listeners.delete(fn)) };
}
