// South Indian chart: signs are fixed in a 4x4 grid (Meena top-left, Mesha next); house 1 is marked.
import { RASHIS, houseOf } from '../../astro/index.js';
import { svgOpen, itemsInSign, renderItems, textBlock, bhavasInSign } from './shared.js';

const CELL = 100;
/** [column, row] of each sign, Mesha (0) to Meena (11). */
export const SOUTH_CELLS = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];

export function renderSouth(model) {
  let s = svgOpen('-8 -8 416 416', model.label);
  let overlays = '', content = '';
  SOUTH_CELLS.forEach(([col, row], sign) => {
    const x = col * CELL, y = row * CELL;
    const house = houseOf(sign, model.house1);
    s += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="${house === 1 ? model.tint : 'var(--surface)'}" stroke="var(--line)" stroke-width="1.2"><title>${RASHIS[sign].name}: house ${house}</title></rect>`;
    overlays += bhavasInSign(model, sign, [[x, y], [x + CELL, y], [x + CELL, y + CELL], [x, y + CELL]]);
    if (house === 1) content += `<line x1="${x}" y1="${y + 24}" x2="${x + 24}" y2="${y}" stroke="var(--turmeric)" stroke-width="2"/>`;
    content += `<text x="${x + (house === 1 ? 20 : 6)}" y="${y + 14}" font-size="10" fill="var(--muted)">${RASHIS[sign].name}</text>`;
    content += renderItems(itemsInSign(model, sign), x + CELL / 2, y + 58, 2);
  });
  s += overlays + content;
  s += `<rect x="${CELL}" y="${CELL}" width="${2 * CELL}" height="${2 * CELL}" fill="var(--disc)" stroke="var(--line)" stroke-width="1.2"/>`;
  s += textBlock(model.info, 2 * CELL, 2 * CELL, 2 * CELL - 20);
  return s + '</svg>';
}
