// The coloured graha badge used in every table.
import { GRAHA_COLORS } from '../charts/palette.js';
import { esc } from '../dom.js';

export const grahaChip = (g) =>
  `<span class="chip" style="background:${GRAHA_COLORS[g.key].fill};color:${GRAHA_COLORS[g.key].ink}">${g.abbr}</span>`;

export const grahaCell = (g) =>
  `${grahaChip(g)}<span class="graha-name">${esc(g.name)}</span> <span class="sub-inline">${esc(g.english)}</span>`;
