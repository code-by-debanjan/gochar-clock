// Live / chosen-moment / fast-forward indicator.
import { h } from '../dom.js';

export function mountStatus(container) {
  const dot = h('span', { class: 'dot' });
  const text = h('span', {});
  container.append(dot, text);
  return {
    sync(state) {
      dot.classList.toggle('off', !state.live);
      text.textContent = state.live ? 'Live, updating every second'
        : state.speed ? 'Fast-forwarding through time' : 'Showing a chosen moment';
    },
  };
}
