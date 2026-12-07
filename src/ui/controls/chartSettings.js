// Chart: style, house 1 for each chart, outer planets.
import { h, field, group, selectEl } from '../dom.js';
import { RASHIS } from '../../astro/index.js';

export const CHART_STYLES = [['clock', 'Clock'], ['north', 'North Indian'], ['south', 'South Indian'], ['east', 'East Indian']];
const rashiOptions = (prefix) => RASHIS.map((r, i) => [String(i), `${prefix}${r.name} (${r.english})`]);

export function mountChartSettings(container, store) {
  const s = store.state;
  const style = selectEl({ id: 'chartStyle', options: CHART_STYLES, value: s.chart, onChange: (v) => store.set({ chart: v }) });
  const lagna = selectEl({ id: 'lagnaFrom', value: s.lagna, onChange: (v) => store.set({ lagna: v }),
    options: [['now', 'Rising sign now'], ...rashiOptions('Lagna: ')] });
  const moon = selectEl({ id: 'moonFrom', value: s.moon, onChange: (v) => store.set({ moon: v }),
    options: [['transit', 'Transit Moon sign'], ...rashiOptions('Janma rashi: ')] });
  const outer = selectEl({ id: 'outer', value: s.outer, onChange: (v) => store.set({ outer: v }),
    options: [['no', 'No'], ['yes', 'Yes']] });

  container.append(group('g-chart', 'Chart',
    h('div', { class: 'field-grid' },
      field('Chart style', style),
      field('Lagna chart, house 1', lagna),
      field('Moon chart, house 1', moon),
      field('Show Uranus, Neptune, Pluto', outer))));

  const sync = (st) => {
    lagna.disabled = st.chart !== 'north';
    moon.disabled = st.chart !== 'north';
  };
  sync(s);
  store.subscribe((changed, st) => { if (changed.has('chart')) sync(st); });
}
