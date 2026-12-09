// Single store for all settings. Settings persist in the URL so a view can be bookmarked or shared.
import { AYANAMSAS } from '../astro/index.js';
import { STYLE_IDS } from './style.js';
import { CAPITALS } from './capitals.js';
import tzLookup from '@photostructure/tz-lookup';

const RASHI_IDS = Array.from({ length: 12 }, (_, i) => String(i));

/** Allowed persisted values; the first is the default, except for system-dependent Chalit position. */
export const CHOICES = {
  chart:    ['clock', 'north', 'south', 'east'],
  lagna:    ['now', ...RASHI_IDS],
  moon:     ['transit', ...RASHI_IDS],
  outer:    ['no', 'yes'],
  ayan:     ['lahiri', ...AYANAMSAS.filter((a) => a.id !== 'lahiri').map((a) => a.id), 'custom'],
  theme:    ['day', 'night', 'auto'],
  style:    STYLE_IDS,
  display:  ['auto', 'mobile', 'tablet', 'desktop'],
  table:    ['default', 'weekly', 'monthly', 'yearly'],
  levels:   ['pada', 'nakshatra', 'rashi'],
  stations: ['yes', 'no'],
  scroll:   ['no', 'yes'],
  scrollUnit: ['day', 'week', 'month', 'year'],
  chalit: ['no', 'yes'],
  chalitType: ['sripati', 'placidus'],
  chalitPosition: ['middle', 'start'],
};

export const timeZoneForCoordinates = (lat, lon) => tzLookup(lat, lon);
const toPlace = ([place, lat, lon]) => ({ lat, lon, place, timeZone: timeZoneForCoordinates(lat, lon) });
const validTimeZone = (timeZone) => {
  if (!timeZone) return false;
  try { new Intl.DateTimeFormat('en', { timeZone }); return true; } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
};

/** Used when the device's time zone does not identify a country. */
export const DEFAULT_PLACE = toPlace(CAPITALS.IN);
const DEFAULT_CUSTOM_AYANAMSA = 23.857092;

let zoneCountry = null;

/** The capital of the country a time zone such as 'Europe/Paris' belongs to, or DEFAULT_PLACE. */
export function placeForTimeZone(timeZone) {
  if (!zoneCountry) {
    zoneCountry = new Map();
    for (const [cc, [, , , zones]] of Object.entries(CAPITALS)) for (const z of zones.split(' ')) zoneCountry.set(z, cc);
  }
  const cc = zoneCountry.get(timeZone);
  return cc ? toPlace(CAPITALS[cc]) : { ...DEFAULT_PLACE };
}

function deviceTimeZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; }
}

function readParams(search, timeZone) {
  const p = new URLSearchParams(search);
  const out = {};
  for (const [key, allowed] of Object.entries(CHOICES)) {
    const v = p.get(key);
    out[key] = allowed.includes(v) ? v : allowed[0];
  }
  if (!CHOICES.chalitPosition.includes(p.get('chalitPosition'))) {
    out.chalitPosition = out.chalitType === 'placidus' ? 'start' : 'middle';
  }
  const num = (k, lo, hi) => { const x = parseFloat(p.get(k)); return Number.isFinite(x) && x >= lo && x <= hi ? x : null; };
  const lat = num('lat', -66, 66), lon = num('lon', -180, 180);
  if (lat != null && lon != null) Object.assign(out, { lat, lon, place: p.get('place') || '',
    timeZone: validTimeZone(p.get('timeZone')) ? p.get('timeZone') : timeZoneForCoordinates(lat, lon) });
  else Object.assign(out, placeForTimeZone(timeZone));
  out.ayanval = num('ayanval', 15, 30) ?? DEFAULT_CUSTOM_AYANAMSA;
  const scrollStep = Number(p.get('scrollStep'));
  out.scrollStep = Number.isSafeInteger(scrollStep) && scrollStep > 0 ? scrollStep : 1;
  return out;
}

const PERSISTED = [...Object.keys(CHOICES), 'lat', 'lon', 'place', 'timeZone', 'ayanval', 'scrollStep'];

export function createStore(search = typeof location !== 'undefined' ? location.search : '', timeZone = deviceTimeZone()) {
  const state = {
    ...readParams(search, timeZone),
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
        else if (k === 'scrollStep') { if (v !== 1) p.set(k, v); }
        else if (k === 'chalitPosition') { if (v !== (state.chalitType === 'placidus' ? 'start' : 'middle')) p.set(k, v); }
        else if (k === 'place' || k === 'timeZone') { if (v) p.set(k, v); }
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
