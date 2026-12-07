// Appearance: Day/Night theme and Mobile/Tablet/PC display.
import { h, field, group, selectEl } from '../dom.js';
import { STYLES } from '../style.js';

export function mountAppearance(container, store) {
  const s = store.state;
  const theme = selectEl({ id: 'theme', value: s.theme, onChange: (v) => store.set({ theme: v }),
    options: [['auto', 'Match device'], ['day', 'Day'], ['night', 'Night']] });
  const display = selectEl({ id: 'display', value: s.display, onChange: (v) => store.set({ display: v }),
    options: [['auto', 'Fit this screen'], ['mobile', 'Mobile'], ['tablet', 'Tablet'], ['desktop', 'PC']] });
  const style = selectEl({ id: 'style', value: s.style, onChange: (v) => store.set({ style: v }), options: STYLES });
  container.append(group('g-look', 'Appearance',
    h('div', { class: 'field-grid' }, field('Style', style), field('Theme', theme), field('Display', display))));
}
