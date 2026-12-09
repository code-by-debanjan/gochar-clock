// North Indian chart: houses are fixed (house 1 is the top diamond); signs rotate into them.
import { RASHIS } from '../../astro/index.js';
import { esc } from '../dom.js';
import { fmtLongitudeDms } from '../format.js';
import { svgOpen, pathFrom, centroid, lerp, f2, itemsInSign, renderItems, textBlock, bhavaMarker } from './shared.js';

const S = 400;
const A = [0, 0], B = [S, 0], C = [S, S], D = [0, S];
const T = [S / 2, 0], R = [S, S / 2], Bm = [S / 2, S], L = [0, S / 2], O = [S / 2, S / 2];
const P1 = [S / 4, S / 4], P2 = [3 * S / 4, S / 4], P3 = [3 * S / 4, 3 * S / 4], P4 = [S / 4, 3 * S / 4];

/** Polygons for houses 1..12, counter-clockwise from the top diamond. */
export const NORTH_HOUSES = [
  [T, P2, O, P1], [A, T, P1], [A, P1, L], [L, P1, O, P4], [L, P4, D], [D, P4, Bm],
  [Bm, P4, O, P3], [Bm, P3, C], [C, P3, R], [R, P3, O, P2], [R, P2, B], [B, P2, T],
];

/** Sign shown in house h (1..12) when house1 is the first house. */
export const signInHouse = (h, house1) => (house1 + h - 1) % 12;

function pointInHouse(poly, inner, degree) {
  // Sweep 0..30 degrees counter-clockwise along the edges opposite the inner junction.
  const anchor = poly.indexOf(inner);
  const outer = Array.from({ length: poly.length - 1 }, (_, i) =>
    poly[(anchor + poly.length - i - 1) % poly.length]);
  const progress = degree / 30 * (outer.length - 1);
  const edge = Math.floor(progress);
  return lerp(outer[edge], outer[edge + 1], progress - edge);
}

function bhavasInHouse(model, sign, poly, inner) {
  if (!model.bhavas) return '';
  return model.bhavas.boundaries.map((lon, i) => {
    if (Math.floor(lon / 30) !== sign) return '';
    const end = pointInHouse(poly, inner, lon % 30);
    const [lx, ly] = lerp(inner, end, 0.86);
    return bhavaMarker(model, i + 1, lon, inner, end, [lx, ly + 3]);
  }).join('');
}

function lagnaReference(model, poly, inner) {
  const lon = model.ascendant.lon;
  const [x, y] = pointInHouse(poly, inner, lon % 30);
  const middle = model.bhavas.position === 'middle';
  const title = `Exact Lagna ${fmtLongitudeDms(lon)}: Bhava 1 ${middle ? 'madhya (middle), not its start' : 'starts here (B1)'}. The La chip is schematic.`;
  return `<g class="north-lagna-reference" data-longitude="${lon}" data-position="${middle ? 'middle' : 'start'}"><title>${esc(title)}</title>`
    + (middle ? `<line x1="${f2(inner[0])}" y1="${f2(inner[1])}" x2="${f2(x)}" y2="${f2(y)}" stroke="var(--turmeric)" stroke-width="2"/>` : '')
    + `<circle cx="${f2(x)}" cy="${f2(y)}" r="3.5" fill="var(--turmeric)" stroke="var(--surface)" stroke-width="1"/></g>`;
}

export function renderNorth(model) {
  const infoH = model.info.reduce((a, l) => a + (l.size || 13) * 1.32, 0);
  let s = svgOpen(`-8 -8 ${S + 16} ${S + 28 + infoH}`, model.label);
  let overlays = '', content = '';
  s += `<rect x="0" y="0" width="${S}" height="${S}" fill="var(--surface)" stroke="var(--line)" stroke-width="1.5"/>`;
  NORTH_HOUSES.forEach((poly, i) => {
    const house = i + 1, sign = signInHouse(house, model.house1);
    const diamond = poly.length === 4;
    const c = centroid(poly);
    const inner = diamond ? O : poly.reduce((best, p) => (Math.hypot(p[0] - O[0], p[1] - O[1]) < Math.hypot(best[0] - O[0], best[1] - O[1]) ? p : best));
    const fill = house === 1 ? model.tint : (diamond ? 'var(--ring-a)' : 'var(--surface)');
    s += `<path d="${pathFrom(poly)}" fill="${fill}" stroke="var(--line)" stroke-width="1.2"><title>House ${house}: ${RASHIS[sign].name}</title></path>`;
    overlays += bhavasInHouse(model, sign, poly, inner);
    if (model.bhavas && sign === model.ascendant.rashi) overlays += lagnaReference(model, poly, inner);
    // Diamonds hold two chips per row at their centre. Top/bottom triangles are wide (two per row);
    // side triangles are tall and narrow (one per row, nudged towards the centre).
    const wide = diamond || Math.abs(c[1] - inner[1]) > Math.abs(c[0] - inner[0]);
    let [nx, ny] = lerp(inner, c, diamond ? 0.3 : 0.36);
    let anchor = 'middle';
    if (!wide) {
      nx = c[0] < O[0] ? 6 : S - 6;
      ny = c[1] < O[1] ? 65 : S - 65;
      anchor = c[0] < O[0] ? 'start' : 'end';
    } else if (diamond && c[0] !== O[0]) {
      nx = c[0];
      ny = c[1] - 42;
    }
    const [ix, iy] = diamond || wide ? c : lerp(c, inner, 0.18);
    content += `<text class="rashi-label" x="${f2(nx)}" y="${f2(ny)}" text-anchor="${anchor}" dominant-baseline="middle" font-size="8.5" fill="var(--muted)"><tspan font-weight="700" fill="var(--turmeric)">${sign + 1}</tspan> ${RASHIS[sign].name}</text>`;
    content += renderItems(itemsInSign(model, sign), ix, iy, wide ? 2 : 1);
  });
  s += (overlays ? `<g class="north-chalit-overlay">${overlays}</g>` : '') + content + textBlock(model.info, S / 2, S + 14 + infoH / 2, S);
  return s + '</svg>';
}
