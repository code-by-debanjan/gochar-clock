// Graha section: a view list (Default, Weekly, Monthly, Yearly) switching between
// the live snapshot table and the calendar-range change log.
import { h, field, selectEl } from '../dom.js';
import { renderSnapshot } from './grahaSnapshot.js';
import { mountTransitRange, defaultRange } from './transitRange.js';

const MODES = [['default', 'Default (this moment)'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['yearly', 'Yearly']];

export function mountGrahaSection(container, store, getSky) {
  const mode = selectEl({ id: 'tableMode', options: MODES, value: store.state.table,
    onChange: (v) => store.set(v === 'default' ? { table: v } : { table: v, ...defaultRange(v, store.state.t, store.state.timeZone) }) });
  const snapshot = h('div', { class: 'snapshot' });
  const rangeBox = h('div', { class: 'range' });
  const range = mountTransitRange(rangeBox, store, getSky);

  container.append(
    h('div', { class: 'section-head' }, h('h2', { id: 'h-grahas' }, 'Grahas'), field('View', mode)),
    snapshot, rangeBox);

  function showMode(state) {
    const isDefault = state.table === 'default';
    snapshot.classList.toggle('hidden', !isDefault);
    rangeBox.classList.toggle('hidden', isDefault);
    if (!isDefault) {
      if (!state.rangeStart) { store.set(defaultRange(state.table, state.t, state.timeZone)); return; }
      range.compute(state);
    }
  }
  const RANGE_KEYS = ['table', 'rangeStart', 'rangeEnd', 'levels', 'stations', 'ayan', 'ayanval', 'outer', 'timeZone'];
  store.subscribe((changed, state) => {
    if (RANGE_KEYS.some((k) => changed.has(k))) showMode(state);
  });
  showMode(store.state); // after subscribing, so a default range set here is picked up

  return {
    /** Called every tick with fresh data; only the default view is live. */
    renderSnapshot(data) { if (store.state.table === 'default') renderSnapshot(snapshot, data); },
  };
}
