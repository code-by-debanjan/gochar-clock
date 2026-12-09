// East Indian chart: signs are fixed. Mesha is the top middle box and signs run
// counter-clockwise; each corner square is split diagonally into two signs.
import { RASHIS, houseOf } from '../../astro/index.js';
import { svgOpen, pathFrom, centroid, lerp, f2, renderDegreeItems, textBlock, bhavasInSign, lagnaReference } from './shared.js';

const S = 400, a = S / 3, b = (2 * S) / 3;
/** Region polygon of each sign, Mesha (0) to Meena (11). */
export const EAST_REGIONS = [
  [[a, 0], [b, 0], [b, a], [a, a]],   // Mesha: top middle
  [[0, 0], [a, 0], [a, a]],           // Vrishabha: top-left, upper triangle
  [[0, 0], [a, a], [0, a]],           // Mithuna: top-left, lower triangle
  [[0, a], [a, a], [a, b], [0, b]],   // Karka: middle left
  [[0, b], [a, b], [0, S]],           // Simha: bottom-left, upper triangle
  [[a, b], [a, S], [0, S]],           // Kanya: bottom-left, lower triangle
  [[a, b], [b, b], [b, S], [a, S]],   // Tula: bottom middle
  [[b, b], [b, S], [S, S]],           // Vrischika: bottom-right, lower triangle
  [[b, b], [S, b], [S, S]],           // Dhanu: bottom-right, upper triangle
  [[b, a], [S, a], [S, b], [b, b]],   // Makara: middle right
  [[b, a], [S, 0], [S, a]],           // Kumbha: top-right, lower triangle
  [[b, 0], [S, 0], [b, a]],           // Meena: top-right, upper triangle
];

/** The right-angle corner of a corner triangle: the roomiest spot for its labels. */
function rightAngle(poly) {
  return poly.find((v, i) => {
    const [o1, o2] = poly.filter((_, j) => j !== i);
    return (o1[0] === v[0] && o2[1] === v[1]) || (o1[1] === v[1] && o2[0] === v[0]);
  });
}

export function renderEast(model) {
  let s = svgOpen('-22 -22 444 444', model.label);
  let overlays = '', reference = '', content = '';
  const regions = [], reserved = [];
  EAST_REGIONS.forEach((poly, sign) => {
    const house = houseOf(sign, model.house1);
    const box = poly.length === 4;
    const inner = box ? null : poly.reduce((best, p) =>
      Math.hypot(p[0] - S / 2, p[1] - S / 2) < Math.hypot(best[0] - S / 2, best[1] - S / 2) ? p : best);
    const horizontal = sign === 3 || sign === 9;
    regions.push({ sign, poly, inner, horizontal });
    s += `<path d="${pathFrom(poly)}" fill="${house === 1 ? model.tint : box ? 'var(--ring-a)' : 'var(--surface)'}" stroke="var(--line)" stroke-width="1.2"><title>${RASHIS[sign].name}: house ${house}</title></path>`;
    overlays += bhavasInSign(model, sign, poly, inner, horizontal);
    if (sign === model.ascendant.rashi) reference = lagnaReference(model, poly, inner, horizontal);
    const label = (x, y) => `<text x="${f2(x)}" y="${f2(y)}" text-anchor="middle" font-size="10" fill="var(--muted)">${RASHIS[sign].name}</text>`;
    let lx, ly;
    if (box) {
      const [cx, cy] = centroid(poly);
      [lx, ly] = [cx, cy - 40];
    } else {
      [lx, ly] = lerp(centroid(poly), rightAngle(poly), 0.25);
    }
    content += label(lx, ly);
    reserved.push({ x: lx, y: ly - 4, width: RASHIS[sign].name.length * 6 + 4, height: 14 });
  });
  s += overlays + content;
  s += `<rect x="${a}" y="${a}" width="${a}" height="${a}" fill="var(--disc)" stroke="var(--line)" stroke-width="1.2"/>`;
  s += textBlock(model.info.map((l) => ({ ...l, size: Math.min(l.size || 13, l.deva ? 26 : 20) })), S / 2, S / 2, a - 44);
  s += reference + renderDegreeItems(model, regions, reserved);
  return s + '</svg>';
}
