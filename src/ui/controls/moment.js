// Moment: jump to now, step by hour/day/week/month/year, pick a date, or fast-forward.
import { h, field, group, selectEl } from '../dom.js';
import { shiftTime, toLocalInput, parseLocalInput } from '../format.js';

const UNITS = [['year', 'year'], ['month', 'month'], ['week', 'week'], ['day', 'day'], ['hour', 'hour']];
const SPEEDS = [['0', 'Off'], ['3600', '1 hour per second'], ['86400', '1 day per second'],
  ['604800', '1 week per second'], ['2592000', '1 month per second'], ['31557600', '1 year per second']];

export function mountMoment(container, store) {
  const step = (unit, n) => {
    const t = shiftTime(store.state.t, unit, n, store.state.timeZone);
    if (Number.isFinite(t)) store.set({ live: false, t });
    else { dt.setCustomValidity('This step goes beyond the supported date range.'); dt.reportValidity(); }
  };

  const back = h('div', { class: 'step-row', role: 'group', 'aria-label': 'Go back' },
    UNITS.map(([u, label]) => h('button', { type: 'button', onClick: () => step(u, -1) }, `−1 ${label}`)));
  const fwd = h('div', { class: 'step-row', role: 'group', 'aria-label': 'Go forward' },
    [...UNITS].reverse().map(([u, label]) => h('button', { type: 'button', onClick: () => step(u, 1) }, `+1 ${label}`)));

  const dt = h('input', { type: 'datetime-local', id: 'dtInput', step: '60' });
  dt.addEventListener('input', () => dt.setCustomValidity(''));
  dt.addEventListener('change', () => {
    const ms = parseLocalInput(dt.value, store.state.timeZone);
    if (Number.isFinite(ms)) store.set({ live: false, t: ms });
    else { dt.setCustomValidity('Choose a valid, unambiguous time in the selected place’s time zone.'); dt.reportValidity(); }
  });
  const speed = selectEl({ id: 'speed', options: SPEEDS, value: '0',
    onChange: (v) => store.set({ speed: +v, live: +v ? false : store.state.live }) });

  const now = h('button', { type: 'button', class: 'primary', onClick: () => store.set({ live: true, speed: 0, t: Date.now() }) }, 'Show now');

  const scrollStep = h('input', { type: 'number', id: 'scrollStep', min: '1', step: '1',
    max: String(Number.MAX_SAFE_INTEGER), required: true, value: store.state.scrollStep });
  scrollStep.addEventListener('input', () => {
    scrollStep.setCustomValidity('');
    if (scrollStep.validity.valid) store.set({ scrollStep: scrollStep.valueAsNumber });
  });
  const scrollUnit = selectEl({ id: 'scrollUnit',
    options: [['day', 'Days'], ['week', 'Weeks'], ['month', 'Months'], ['year', 'Years']],
    value: store.state.scrollUnit, onChange: (v) => store.set({ scrollUnit: v }) });
  const scrollFields = h('div', { class: 'field-row', id: 'scrollFields', hidden: store.state.scroll !== 'yes' },
    field('Scroll step', scrollStep), field('Scroll unit', scrollUnit));
  const scroll = h('input', { type: 'checkbox', id: 'scrollEnabled', checked: store.state.scroll === 'yes',
    'aria-controls': 'scrollFields' });
  scroll.addEventListener('change', () => {
    store.set({ scroll: scroll.checked ? 'yes' : 'no' });
    scrollFields.hidden = !scroll.checked;
    if (scroll.checked) scrollStep.focus();
  });

  container.append(group('g-moment', 'Moment',
    h('div', { class: 'step-grid' }, back, fwd),
    h('div', { class: 'field-row' }, now, field('Date and time at place', dt), field('Fast-forward', speed)),
    h('label', { class: 'scroll-toggle' }, scroll, 'Scroll'),
    scrollFields,
    h('p', { class: 'hint' }, 'Enable Scroll, then use the wheel over either chart: up goes back, down goes forward.')));

  return {
    onWheel(event) {
      if (store.state.scroll !== 'yes' || event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      scrollStep.setCustomValidity('');
      if (!scrollStep.reportValidity()) return;
      const t = shiftTime(store.state.t, store.state.scrollUnit, Math.sign(event.deltaY) * scrollStep.valueAsNumber, store.state.timeZone);
      if (!Number.isFinite(t)) {
        scrollStep.setCustomValidity('This step goes beyond the supported date range. Choose a smaller value.');
        scrollStep.reportValidity();
        return;
      }
      store.set({ live: false, speed: 0, t });
    },
    /** Keep inputs in step with the shown moment (called every tick). */
    sync(state) {
      if (document.activeElement !== dt) { dt.value = toLocalInput(state.t, state.timeZone); dt.setCustomValidity(''); }
      if (speed.value !== String(state.speed)) speed.value = String(state.speed);
    },
  };
}
