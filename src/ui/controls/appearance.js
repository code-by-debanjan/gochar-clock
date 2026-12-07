// Appearance: Day/Night theme and Mobile/Tablet/PC display.
import { h, field, group, selectEl } from '../dom.js';

export function mountAppearance(container, store) {
  const s = store.state;
  const theme = selectEl({ id: 'theme', value: s.theme, onChange: (v) => store.set({ theme: v }),
    options: [['auto', 'Match device'], ['day', 'Day'], ['night', 'Night']] });
  const display = selectEl({ id: 'display', value: s.display, onChange: (v) => store.set({ display: v }),
    options: [['auto', 'Fit this screen'], ['mobile', 'Mobile'], ['tablet', 'Tablet'], ['desktop', 'PC']] });
  container.append(group('g-look', 'Appearance',
    h('div', { class: 'field-grid' }, field('Theme', theme), field('Display', display))));
}
