// Place: search a city, use the device location, or type coordinates.
import { h, field, group } from '../dom.js';
import { searchPlaces } from '../../services/geocode.js';
import { timeZoneForCoordinates } from '../state.js';

export function mountPlace(container, store) {
  const current = h('p', { class: 'place-now' });
  const msg = h('p', { class: 'msg', role: 'status' });
  const results = h('ul', { class: 'results' });
  const city = h('input', { type: 'search', id: 'city', placeholder: 'e.g. Varanasi', autocomplete: 'off' });
  const lat = h('input', { type: 'number', id: 'lat', step: '0.0001', min: '-66', max: '66' });
  const lon = h('input', { type: 'number', id: 'lon', step: '0.0001', min: '-180', max: '180' });

  const say = (text, isError = false) => { msg.textContent = text; msg.classList.toggle('err', isError); };

  function apply(la, lo, label, timeZone) {
    if (!Number.isFinite(la) || la < -66 || la > 66) { say('Choose a place between latitude −66 and 66. The ascendant is undefined near the poles.', true); return false; }
    if (!Number.isFinite(lo) || lo < -180 || lo > 180) { say('Enter a longitude between −180 and 180.', true); return false; }
    say('');
    const selectedZone = timeZone || timeZoneForCoordinates(la, lo);
    try { new Intl.DateTimeFormat('en', { timeZone: selectedZone }); } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      say(`The time zone ${selectedZone} is not supported by this browser.`, true); return false;
    }
    store.set({ lat: la, lon: lo, place: label || '', timeZone: selectedZone });
    return true;
  }

  async function find() {
    const q = city.value.trim();
    results.replaceChildren();
    if (q.length < 2) return say('Type at least two letters of a city name.', true);
    say('Searching…');
    let found;
    try {
      found = await searchPlaces(q);
    } catch {
      return say('City search could not reach the geocoding service. Check your connection, or enter latitude and longitude.', true);
    }
    if (!found.length) return say(`No places found for “${q}”. Check the spelling or try a nearby larger city.`, true);
    if (found.length === 1) { if (apply(found[0].lat, found[0].lon, found[0].label, found[0].timeZone)) city.value = ''; return; }
    say('Choose the right place:');
    for (const r of found) {
      results.append(h('li', {}, h('button', {
        type: 'button',
        onClick: () => { if (apply(r.lat, r.lon, r.label, r.timeZone)) { results.replaceChildren(); city.value = ''; } },
      }, h('span', {}, r.name), h('span', { class: 'where' }, `${r.region} (${r.lat.toFixed(2)}°, ${r.lon.toFixed(2)}°)`))));
    }
  }
  city.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } });

  function locate() {
    if (!navigator.geolocation) return say('This browser cannot share location. Search for a city instead.', true);
    say('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (p) => apply(p.coords.latitude, p.coords.longitude, 'your location'),
      () => say('Location access was blocked. Search for a city instead.', true),
      { timeout: 10000 });
  }
  const typed = () => apply(parseFloat(lat.value), parseFloat(lon.value), '');
  lat.addEventListener('change', typed);
  lon.addEventListener('change', typed);

  container.append(group('g-place', 'Place', current,
    h('div', { class: 'field-row' }, field('City', city),
      h('button', { type: 'button', onClick: find }, 'Find city'),
      h('button', { type: 'button', onClick: locate }, 'Use my location')),
    results,
    h('div', { class: 'field-row' }, field('Latitude', lat), field('Longitude', lon)),
    msg,
    h('p', { class: 'hint' }, 'Times use the selected place’s time zone. For coordinates, the time zone is estimated.')));

  function sync(s) {
    current.textContent = s.place
      ? `Showing ${s.place} (${s.lat.toFixed(2)}°, ${s.lon.toFixed(2)}°), ${s.timeZone}`
      : `Showing ${s.lat.toFixed(4)}°, ${s.lon.toFixed(4)}°, ${s.timeZone}`;
    if (document.activeElement !== lat) lat.value = s.lat.toFixed(4);
    if (document.activeElement !== lon) lon.value = s.lon.toFixed(4);
  }
  sync(store.state);
  store.subscribe((changed, s) => { if (changed.has('lat') || changed.has('lon') || changed.has('place') || changed.has('timeZone')) sync(s); });
}
