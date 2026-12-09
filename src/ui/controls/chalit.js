import { h, field, group, selectEl } from '../dom.js';

export function mountChalit(container, store) {
  const enabled = h('input', { type: 'checkbox', id: 'chalitEnabled', checked: store.state.chalit === 'yes',
    'aria-controls': 'chalitFields' });
  enabled.addEventListener('change', () => store.set({ chalit: enabled.checked ? 'yes' : 'no' }));
  const type = selectEl({ id: 'chalitType', value: store.state.chalitType,
    options: [['sripati', 'Porphyry Houses (Sripati)'], ['placidus', 'Placidus (KP)']],
    onChange: (value) => store.set({ chalitType: value }) });
  const position = selectEl({ id: 'chalitPosition', value: store.state.chalitPosition,
    options: [['middle', 'Middle of the first house'], ['start', 'Start of Lagna (Asc)']],
    onChange: (value) => store.set({ chalitPosition: value }) });
  const message = h('p', { class: 'msg err', role: 'status', hidden: true });
  container.append(group('g-chalit', 'Chalit Bhavas',
    h('label', { class: 'scroll-toggle' }, enabled, 'Enable Chalit Chart'),
    h('div', { class: 'field-row', id: 'chalitFields' },
      field('Choose Chalit Chart Type', type),
      field('Lagna (Asc) position', position, 'Both positions are available. Traditional: Sripati middle, KP start.')),
    h('p', { class: 'hint' }, 'Uses the selected moment, coordinates and ayanamsa. Placidus alone does not select a KP ayanamsa or calculate KP sub-lords.'),
    h('p', { class: 'hint' }, 'Middle places the exact Lagna degree at Bhava 1 madhya; Start places its first boundary at that same degree, not at the middle or start of the entire rashi.'),
    message));
  const sync = () => {
    enabled.checked = store.state.chalit === 'yes';
    type.value = store.state.chalitType;
    type.disabled = position.disabled = !enabled.checked;
    position.value = store.state.chalitPosition;
  };
  sync();
  store.subscribe((changed) => {
    if (changed.has('chalit') || changed.has('chalitType') || changed.has('chalitPosition')) sync();
  });
  return {
    showError(error) {
      if (message.textContent !== (error || '')) message.textContent = error || '';
      message.hidden = !error;
    },
  };
}
