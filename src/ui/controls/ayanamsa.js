// Ayanamsa: choose a system from the list, or enter a custom J2000 value.
import { h, field, group, selectEl } from '../dom.js';
import { AYANAMSAS } from '../../astro/index.js';
import { fmtDeg } from '../format.js';

export function mountAyanamsa(container, store) {
  const s = store.state;
  const sel = selectEl({ id: 'ayanSel', value: s.ayan, onChange: (v) => store.set({ ayan: v }),
    options: [...AYANAMSAS.map((a) => [a.id, a.name]), ['custom', 'Custom value…']] });
  const custom = h('input', { type: 'number', id: 'ayanCustom', step: '0.0001', min: '15', max: '30', value: s.ayanval });
  custom.addEventListener('change', () => {
    const v = parseFloat(custom.value);
    if (Number.isFinite(v) && v >= 15 && v <= 30) store.set({ ayanval: v });
    else custom.value = store.state.ayanval;
  });
  const customField = field('Value on 1 Jan 2000, in degrees', custom);
  const now = h('p', { class: 'hint' });
  const anchor = h('p', { class: 'hint' }, 'Spica (Chitra) stays at 180° sidereal longitude. Uses its proper motion and IAU 2006 precession in the mean ecliptic of date; annual aberration and nutation are excluded.');

  container.append(group('g-ayan', 'Ayanamsa', h('div', { class: 'field-grid' }, field('System', sel), customField), now, anchor));

  const sync = (st) => {
    customField.classList.toggle('hidden', st.ayan !== 'custom');
    anchor.hidden = st.ayan !== 'true-lahiri';
  };
  sync(s);
  store.subscribe((changed, st) => { if (changed.has('ayan')) sync(st); });

  return {
    /** Show the value for the current date. */
    showValue(name, deg) { now.textContent = `${name} on this date: ${fmtDeg(deg)} (${deg.toFixed(4)}°)`; },
  };
}
