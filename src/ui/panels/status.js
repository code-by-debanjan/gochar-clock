// Live / chosen-moment / fast-forward indicator.
import { h } from '../dom.js';
import { fmtZonedTime } from '../format.js';

export function mountStatus(container) {
  const dot = h('span', { class: 'dot' });
  const text = h('span', {});
  container.append(dot, text);
  const times = h('div', { class: 'times' });
  const clockTime = h('span', {});
  const localTime = h('span', {});
  times.append(
    h('p', {}, h('strong', {}, 'Clock Time'), ' - ', clockTime),
    h('p', {}, h('strong', {}, 'Local Time'), ' - ', localTime));
  container.after(times);
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return {
    sync(state, localNow) {
      dot.classList.toggle('off', !state.live);
      text.textContent = state.live ? 'Live, updating every second'
        : state.speed ? 'Fast-forwarding through time' : 'Showing a chosen moment';
      clockTime.textContent = fmtZonedTime(state.t, state.timeZone);
      localTime.textContent = fmtZonedTime(localNow, localZone);
    },
  };
}
