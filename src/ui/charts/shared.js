// Helpers shared by the square charts (North, South, East) and the clock.
import { RASHIS } from '../../astro/index.js';
import { esc } from '../dom.js';
import { fmtDeg } from '../format.js';
import { GRAHA_COLORS, ASC_COLOR } from './palette.js';

export const f2 = (n) => n.toFixed(2);
export const pathFrom = (pts) => `M${pts.map(([x, y]) => `${f2(x)} ${f2(y)}`).join('L')}Z`;
export const centroid = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export const svgOpen = (viewBox, label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="${esc(label)}">`;

/** A dashed Chalit boundary, with the exact sidereal longitude available as a tooltip. */
export function bhavaMarker(model, house, lon, [x1, y1], [x2, y2], [lx, ly]) {
  const sign = Math.floor(lon / 30);
  const title = `${model.bhavas.system === 'placidus' ? 'Placidus' : 'Sripati'} Chalit B${house} starts: ${RASHIS[sign].name} ${fmtDeg(lon % 30)}`;
  return `<g class="chalit-boundary" data-house="${house}" data-longitude="${lon}"><title>${esc(title)}</title>`
    + `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3"/>`
    + `<text x="${f2(lx)}" y="${f2(ly)}" text-anchor="middle" font-size="8" font-weight="700" fill="var(--ink)" stroke="var(--surface)" stroke-width="2.5" paint-order="stroke">B${house}</text></g>`;
}

/**
 * South/East charts are schematic, not angular plots. Within each sign polygon a
 * boundary's x coordinate maps 0..30 degrees left-to-right, regardless of chip layout.
 */
export function bhavasInSign(model, sign, poly) {
  if (!model.bhavas) return '';
  const xs = poly.map(([x]) => x), minX = Math.min(...xs), maxX = Math.max(...xs);
  return model.bhavas.boundaries.map((lon, i) => {
    if (Math.floor(lon / 30) !== sign) return '';
    const x = minX + (lon % 30) / 30 * (maxX - minX);
    const ys = [];
    poly.forEach(([ax, ay], j) => {
      const [bx, by] = poly[(j + 1) % poly.length];
      if (ax === bx) {
        if (Math.abs(x - ax) < 1e-8) ys.push(ay, by);
      } else if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx)) {
        ys.push(ay + (by - ay) * (x - ax) / (bx - ax));
      }
    });
    const top = Math.min(...ys), bottom = Math.max(...ys);
    // At a triangle vertex the slice collapses to a point; keep its boundary tick visible.
    const half = Math.max(4, (bottom - top) / 2), mid = (top + bottom) / 2;
    return bhavaMarker(model, i + 1, lon, [x, mid - half], [x, mid + half], [x, bottom - 4]);
  }).join('');
}

/** Stack of centred text lines, vertically centred on cy. line: {text,size,weight,fill,deva}.
 *  Lines shrink so that none is wider than maxWidth (an estimate from character count). */
export function textBlock(lines, cx, cy, maxWidth = Infinity) {
  const fit = lines.map((l) => {
    const want = l.size || 13;
    const per = l.deva ? 0.62 : 0.54; // average glyph width as a fraction of font size
    return { ...l, size: Math.max(8, Math.min(want, maxWidth / (String(l.text).length * per))) };
  });
  const hs = fit.map((l) => l.size * 1.32);
  let y = cy - hs.reduce((a, b) => a + b, 0) / 2;
  return fit.map((l, i) => {
    y += hs[i];
    const fam = l.deva ? ' font-family="Tiro Devanagari Sanskrit, serif"' : '';
    return `<text x="${f2(cx)}" y="${f2(y - hs[i] * 0.28)}" text-anchor="middle" font-size="${f2(l.size)}" font-weight="${l.weight || 400}" fill="${l.fill || 'var(--ink)'}"${fam}>${esc(l.text)}</text>`;
  }).join('');
}

/** Grahas (and the Lagna marker) that sit in one sign, ready to draw. */
export function itemsInSign(model, sign) {
  const items = model.grahas.filter((g) => g.rashi === sign).map((g) => ({
    abbr: g.abbr, ...GRAHA_COLORS[g.key], deg: Math.floor(g.degree), retro: g.retro,
    title: `${g.name} (${g.english}) ${RASHIS[g.rashi].name} ${fmtDeg(g.degree)}${g.retro ? ', retrograde' : ''}`,
  }));
  if (model.ascendant.rashi === sign) items.unshift({
    abbr: 'La', ...ASC_COLOR, deg: Math.floor(model.ascendant.degree), retro: false,
    title: `Lagna ${RASHIS[sign].name} ${fmtDeg(model.ascendant.degree)}`,
  });
  return items;
}

/** Draw items as colour chips with degrees, `perRow` to a row, centred on (cx, cy). */
export function renderItems(items, cx, cy, perRow = 2) {
  const W = 50, H = 17;
  const rows = [];
  for (let i = 0; i < items.length; i += perRow) rows.push(items.slice(i, i + perRow));
  let y = cy - (rows.length * H) / 2;
  let s = '';
  for (const row of rows) {
    let x = cx - (row.length * W) / 2 + 2;
    for (const it of row) {
      s += `<g><title>${esc(it.title)}</title>`
        + `<rect x="${f2(x)}" y="${f2(y + 1)}" width="21" height="14" rx="7" fill="${it.fill}"/>`
        + `<text x="${f2(x + 10.5)}" y="${f2(y + 11.6)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${it.ink}">${it.abbr}</text>`
        + `<text x="${f2(x + 24)}" y="${f2(y + 12)}" font-size="10" fill="var(--muted)">${it.deg}°${it.retro ? '<tspan fill="var(--kumkum)" font-weight="700" font-size="8.5">R</tspan>' : ''}</text></g>`;
      x += W;
    }
    y += H;
  }
  return s;
}
