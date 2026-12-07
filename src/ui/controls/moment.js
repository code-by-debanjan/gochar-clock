// Moment: jump to now, step by hour/day/week/month/year, pick a date, or fast-forward.
import { h, field, group, selectEl } from '../dom.js';
import { shiftTime, toLocalInput } from '../format.js';

const UNITS = [['year', 'year'], ['month', 'month'], ['week', 'week'], ['day', 'day'], ['hour', 'hour']];
const SPEEDS = [['0', 'Off'], ['3600', '1 hour per second'], ['86400', '1 day per second'],
  ['604800', '1 week per second'], ['2592000', '1 month per second'], ['31557600', '1 year per second']];

export function mountMoment(container, store) {
  const step = (unit, n) => store.set({ live: false, t: shiftTime(store.state.t, unit, n) });

  const back = h('div', { class: 'step-row', role: 'group', 'aria-label': 'Go back' },
    UNITS.map(([u, label]) => h('button', { type: 'button', onClick: () => step(u, -1) }, `−1 ${label}`)));
  const fwd = h('div', { class: 'step-row', role: 'group', 'aria-label': 'Go forward' },
    [...UNITS].reverse().map(([u, label]) => h('button', { type: 'button', onClick: () => step(u, 1) }, `+1 ${label}`)));

  const dt = h('input', { type: 'datetime-local', id: 'dtInput', step: '60' });
  dt.addEventListener('change', () => {
    const ms = new Date(dt.value).getTime();
    if (Number.isFinite(ms)) store.set({ live: false, t: ms });
  });
  const speed = selectEl({ id: 'speed', options: SPEEDS, value: '0',
    onChange: (v) => store.set({ speed: +v, live: +v ? false : store.state.live }) });

  const now = h('button', { type: 'button', class: 'primary', onClick: () => store.set({ live: true, speed: 0, t: Date.now() }) }, 'Show now');

  container.append(group('g-moment', 'Moment',
    h('div', { class: 'step-grid' }, back, fwd),
    h('div', { class: 'field-row' }, now, field('Date and time', dt), field('Fast-forward', speed))));

  return {
    /** Keep inputs in step with the shown moment (called every tick). */
    sync(state) {
      if (document.activeElement !== dt) dt.value = toLocalInput(state.t);
      if (speed.value !== String(state.speed)) speed.value = String(state.speed);
    },
  };
}
