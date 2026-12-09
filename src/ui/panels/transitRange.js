// Weekly / monthly / yearly view: positions on the first day, then every rashi,
// nakshatra and pada change (and stations) inside the chosen calendar range.
import { RASHIS, NAKSHATRAS, jdFromMs, msFromJd, describeLongitude } from '../../astro/index.js';
import { h, field, selectEl, esc } from '../dom.js';
import { fmtDeg, fmtDateTime, fmtDateLong, toDateInput, parseDateInput } from '../format.js';
import { grahaCell, grahaChip } from './grahaChip.js';
import { Temporal } from '@js-temporal/polyfill';

export const PERIOD = { weekly: ['week', 1], monthly: ['month', 1], yearly: ['year', 1] };
export const MAX_DAYS = 400;
const LEVEL_TYPES = { rashi: ['rashi'], nakshatra: ['rashi', 'nakshatra'], pada: ['rashi', 'nakshatra', 'pada'] };
const COLLAPSE_OVER = 60;

/** Default inclusive range [start, end] for a mode, starting on the day of `ms`. */
export function defaultRange(mode, ms, timeZone) {
  const start = Temporal.PlainDate.from(toDateInput(ms, timeZone));
  const [unit, n] = PERIOD[mode];
  const end = start.add({ [`${unit}s`]: n }).subtract({ days: 1 });
  return { rangeStart: start.toString(), rangeEnd: end.toString() };
}

const place = (p) => `${RASHIS[p.rashi].name}, ${NAKSHATRAS[p.nakshatra]} ${p.pada}`;
const CHANGE_LABEL = {
  rashi: 'Enters rashi', nakshatra: 'Enters nakshatra', pada: 'Enters pada',
  retrograde: 'Turns retrograde', direct: 'Turns direct',
};

export function mountTransitRange(container, store, getSky) {
  const start = h('input', { type: 'date', id: 'rangeStart' });
  const end = h('input', { type: 'date', id: 'rangeEnd' });
  const levels = selectEl({ id: 'levels', value: store.state.levels, onChange: (v) => store.set({ levels: v }),
    options: [['pada', 'Rashi, nakshatra and pada'], ['nakshatra', 'Rashi and nakshatra'], ['rashi', 'Rashi only']] });
  const stations = selectEl({ id: 'stations', value: store.state.stations, onChange: (v) => store.set({ stations: v }),
    options: [['yes', 'Yes'], ['no', 'No']] });
  const msg = h('p', { class: 'msg', role: 'status' });
  const out = h('div', { class: 'range-out' });

  start.addEventListener('change', () => {
    const ms = parseDateInput(start.value, store.state.timeZone);
    if (Number.isFinite(ms)) store.set(defaultRange(store.state.table, ms, store.state.timeZone));
  });
  end.addEventListener('change', () => store.set({ rangeEnd: end.value }));

  container.append(
    h('div', { class: 'field-row range-controls' },
      field('From', start), field('To', end), field('Show changes in', levels), field('Include stations', stations)),
    msg, out);

  let token = 0;
  function compute(state) {
    const my = ++token;
    const { timeZone, levels: selectedLevels, stations: selectedStations } = state;
    start.value = state.rangeStart;
    end.value = state.rangeEnd;
    const a = parseDateInput(state.rangeStart, timeZone), bDay = parseDateInput(state.rangeEnd, timeZone);
    msg.classList.remove('err');
    if (!Number.isFinite(a) || !Number.isFinite(bDay) || bDay < a) {
      msg.textContent = 'Choose a “To” date on or after the “From” date.'; msg.classList.add('err');
      out.replaceChildren(); return;
    }
    const b = parseDateInput(Temporal.PlainDate.from(state.rangeEnd).add({ days: 1 }).toString(), timeZone);
    const days = Temporal.PlainDate.from(state.rangeStart).until(Temporal.PlainDate.from(state.rangeEnd)).days + 1;
    if (days > MAX_DAYS) {
      msg.textContent = `Choose a range of ${MAX_DAYS} days or less.`; msg.classList.add('err');
      out.replaceChildren(); return;
    }
    msg.textContent = 'Calculating…';
    setTimeout(() => {
      if (my !== token) return;
      const sky = getSky();
      const jdA = jdFromMs(a), jdB = jdFromMs(b);
      const types = new Set([...LEVEL_TYPES[selectedLevels], ...(selectedStations === 'yes' ? ['retrograde', 'direct'] : [])]);
      const results = sky.grahas.map((g) => ({
        g,
        startPos: { ...describeLongitude(sky.sidereal(g.key, jdA)), retro: sky.speed(g.key, jdA) < 0 },
        endPos: describeLongitude(sky.sidereal(g.key, jdB)),
        events: sky.transits(g.key, jdA, jdB).filter((e) => types.has(e.type)),
      }));
      msg.textContent = `${fmtDateLong(a, timeZone)} to ${fmtDateLong(bDay, timeZone)} (${days} ${days === 1 ? 'day' : 'days'}). Times are in ${timeZone}.`;
      out.innerHTML = renderResults(results, a, timeZone);
    }, 20);
  }

  return { compute };
}

function renderResults(results, startMs, timeZone) {
  const startRows = results.map(({ g, startPos: p }) => `<tr>
    <td data-label="Graha">${grahaCell(g)}</td>
    <td data-label="Rashi">${RASHIS[p.rashi].name}</td>
    <td data-label="Position">${fmtDeg(p.degree)}${p.retro ? '<span class="retro" title="Retrograde">R</span>' : ''}</td>
    <td data-label="Nakshatra">${NAKSHATRAS[p.nakshatra]}</td>
    <td data-label="Pada">${p.pada}</td></tr>`).join('');

  const sections = results.map(({ g, startPos, endPos, events }) => {
    const count = events.length;
    const summary = `${grahaChip(g)}<span class="graha-name">${esc(g.name)}</span>
      <span class="sub-inline">${count ? `${count} ${count === 1 ? 'change' : 'changes'}` : 'No changes'}, from ${esc(place(startPos))} to ${esc(place(endPos))}</span>`;
    if (!count) return `<div class="graha-log empty">${summary}</div>`;
    const rows = events.map((e) => `<tr class="ev-${e.type}">
      <td data-label="When">${esc(fmtDateTime(msFromJd(e.jd), timeZone))}</td>
      <td data-label="Change">${CHANGE_LABEL[e.type]}</td>
      <td data-label="From">${e.type === 'retrograde' || e.type === 'direct' ? `at ${esc(RASHIS[e.from.rashi].name)} ${fmtDeg(e.lon % 30)}` : esc(place(e.from))}</td>
      <td data-label="To">${e.type === 'retrograde' || e.type === 'direct' ? esc(`${NAKSHATRAS[e.to.nakshatra]} ${e.to.pada}`) : esc(place(e.to))}</td></tr>`).join('');
    return `<details class="graha-log"${count > COLLAPSE_OVER ? '' : ' open'}><summary>${summary}</summary>
      <div class="table-wrap"><table class="cards-on-mobile"><thead><tr><th>When</th><th>Change</th><th>From</th><th>To</th></tr></thead>
      <tbody>${rows}</tbody></table></div></details>`;
  }).join('');

  return `<h3>Positions on ${esc(fmtDateTime(startMs, timeZone))}</h3>
    <div class="table-wrap"><table class="cards-on-mobile"><thead><tr><th>Graha</th><th>Rashi</th><th>Position</th><th>Nakshatra</th><th>Pada</th></tr></thead>
    <tbody>${startRows}</tbody></table></div>
    <h3>Changes during the range</h3>${sections}`;
}

