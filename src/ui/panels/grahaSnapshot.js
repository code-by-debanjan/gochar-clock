// Default graha table: where each graha is at the shown moment, and its next sign change.
import { RASHIS, NAKSHATRAS, houseOf } from '../../astro/index.js';
import { esc } from '../dom.js';
import { fmtDeg, fmtWhen, fmtIn } from '../format.js';
import { grahaCell } from './grahaChip.js';

export function renderSnapshot(el, { positions, nextSign, house1, jd, timeZone }) {
  const rows = positions.grahas.map((g) => {
    const nx = nextSign?.[g.key];
    const next = nx
      ? `${RASHIS[nx.rashi].name}<span class="sub">${esc(fmtWhen(nx.jd, jd, timeZone))}, ${esc(fmtIn(nx.jd, jd))}</span>`
      : '<span class="sub">Not within the search window</span>';
    return `<tr>
      <td data-label="Graha">${grahaCell(g)}</td>
      <td data-label="Rashi">${RASHIS[g.rashi].name}<span class="sub">${RASHIS[g.rashi].english}</span></td>
      <td data-label="Position">${fmtDeg(g.degree)}${g.retro ? '<span class="retro" title="Retrograde">R</span>' : ''}</td>
      <td data-label="Nakshatra">${NAKSHATRAS[g.nakshatra]}<span class="sub">Pada ${g.pada}</span></td>
      <td data-label="From Lagna">${houseOf(g.rashi, house1.lagna)}</td>
      <td data-label="From ${RASHIS[house1.moon].name}">${houseOf(g.rashi, house1.moon)}</td>
      <td data-label="Next sign">${next}</td></tr>`;
  }).join('');
  el.innerHTML = `<div class="table-wrap"><table class="cards-on-mobile">
    <thead><tr><th>Graha</th><th>Rashi</th><th>Position</th><th>Nakshatra</th><th>House from Lagna</th>
    <th>House from ${RASHIS[house1.moon].name}</th><th>Next sign change</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}
