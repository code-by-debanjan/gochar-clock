// Helpers shared by the square charts (North, South, East) and the clock.
import { RASHIS } from '../../astro/index.js';
import { esc } from '../dom.js';
import { fmtDeg, fmtLongitudeDms } from '../format.js';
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
  const stroke = house === 1 && model.bhavas.position === 'start' ? 'var(--lagna-line)' : 'var(--kumkum)';
  const title = `${model.bhavas.system === 'placidus' ? 'Placidus' : 'Sripati'} Chalit B${house} starts: ${RASHIS[sign].name} ${fmtDeg(lon % 30)}`;
  return `<g class="chalit-boundary" data-house="${house}" data-longitude="${lon}"><title>${esc(title)}</title>`
    + `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="4 3"/>`
    + `<text x="${f2(lx)}" y="${f2(ly)}" text-anchor="middle" font-size="8" font-weight="700" fill="var(--kumkum)" stroke="var(--surface)" stroke-width="2.5" paint-order="stroke">B${house}</text></g>`;
}

/** A degree line shared by grahas, Lagna and house boundaries. */
export function degreeSegment(poly, degree, inner = null, horizontal = false) {
  if (!Number.isFinite(degree) || degree < 0 || degree > 30) throw new RangeError('Chart degrees must be between 0 and 30.');
  if (horizontal) return degreeSegment(poly.map(([x, y]) => [y, x]), degree).map(([y, x]) => [x, y]);
  if (inner) {
    const anchor = poly.indexOf(inner);
    const outer = Array.from({ length: poly.length - 1 }, (_, i) =>
      poly[(anchor + poly.length - i - 1) % poly.length]);
    const progress = degree / 30 * (outer.length - 1);
    const edge = Math.min(Math.floor(progress), outer.length - 2);
    return [inner, lerp(outer[edge], outer[edge + 1], progress - edge)];
  }
  const xs = poly.map(([x]) => x), minX = Math.min(...xs), maxX = Math.max(...xs);
  const x = minX + degree / 30 * (maxX - minX), ys = [];
  poly.forEach(([ax, ay], j) => {
    const [bx, by] = poly[(j + 1) % poly.length];
    if (ax === bx) {
      if (Math.abs(x - ax) < 1e-8) ys.push(ay, by);
    } else if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx)) {
      ys.push(ay + (by - ay) * (x - ax) / (bx - ax));
    }
  });
  return [[x, Math.min(...ys)], [x, Math.max(...ys)]];
}

export function lagnaReference(model, poly, inner = null, horizontal = false) {
  const lon = model.ascendant.lon;
  const [[x1, y1], [x2, y2]] = degreeSegment(poly, lon % 30, inner, horizontal);
  const position = model.bhavas?.position || 'rashi';
  const meaning = position === 'middle' ? ': Bhava 1 madhya (middle), not its start'
    : position === 'start' ? ': Bhava 1 starts here (B1)' : '';
  const title = `Exact Lagna ${fmtLongitudeDms(lon)}${meaning}. The La chip follows this degree line.`;
  return `<g class="lagna-reference" data-longitude="${lon}" data-position="${position}"><title>${esc(title)}</title>`
    + (position !== 'start' ? `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="var(--turmeric)" stroke-width="2"/>` : '')
    + `<circle cx="${f2(x2)}" cy="${f2(y2)}" r="3.5" fill="var(--turmeric)" stroke="var(--surface)" stroke-width="1"/></g>`;
}

function boundaryLabel(a, b, inner, horizontal = false) {
  if (horizontal) return [b[0] - 8, b[1] - 4];
  if (!inner) return [b[0], b[1] - 4];
  const [x, y] = lerp(a, b, 0.86);
  return [x, y + 3];
}

export function bhavasInSign(model, sign, poly, inner = null, horizontal = false) {
  if (!model.bhavas) return '';
  return model.bhavas.boundaries.map((lon, i) => {
    if (Math.floor(lon / 30) !== sign) return '';
    let [a, b] = degreeSegment(poly, lon % 30, inner, horizontal);
    const label = boundaryLabel(a, b, inner, horizontal);
    if (!inner && !horizontal && b[1] - a[1] < 8) {
      const mid = (a[1] + b[1]) / 2;
      a = [a[0], mid - 4]; b = [b[0], mid + 4];
    }
    return bhavaMarker(model, i + 1, lon, a, b, label);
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
    key: g.key, abbr: g.abbr, ...GRAHA_COLORS[g.key], degree: g.degree, lon: g.lon, rashi: sign, retro: g.retro,
    title: `${g.name} (${g.english}) ${RASHIS[g.rashi].name} ${fmtDeg(g.degree)}${g.retro ? ', retrograde' : ''}`,
  }));
  if (model.ascendant.rashi === sign) items.unshift({
    key: 'ascendant', abbr: 'La', ...ASC_COLOR, degree: model.ascendant.degree, lon: model.ascendant.lon, rashi: sign, retro: false,
    title: `Lagna ${RASHIS[sign].name} ${fmtDeg(model.ascendant.degree)}`,
  });
  return items;
}

// Exclude intervals along a degree line whose badges would intersect an existing label.
function freePosition([a, b], width, height, occupied, gap) {
  const d = [b[0] - a[0], b[1] - a[1]], blocked = [];
  for (const box of occupied) {
    let lo = 0.06, hi = 0.94;
    for (let axis = 0; axis < 2 && lo <= hi; axis++) {
      const extent = ((axis ? box.height + height : box.width + width) / 2) + gap;
      const centre = axis ? box.y : box.x;
      if (Math.abs(d[axis]) < 1e-9) {
        if (Math.abs(a[axis] - centre) >= extent) { lo = 1; hi = 0; }
      } else {
        const t1 = (centre - extent - a[axis]) / d[axis], t2 = (centre + extent - a[axis]) / d[axis];
        lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
      }
    }
    if (lo <= hi) blocked.push([lo, hi]);
  }
  const allowed = [];
  let cursor = 0.06;
  blocked.sort((a, b) => a[0] - b[0]).forEach(([lo, hi]) => {
    if (lo > cursor) allowed.push([cursor, lo]);
    cursor = Math.max(cursor, hi);
  });
  if (cursor < 0.94) allowed.push([cursor, 0.94]);
  if (!allowed.length) return null;
  const t = allowed.map(([lo, hi]) => Math.max(lo, Math.min(0.58, hi)))
    .sort((a, b) => Math.abs(a - 0.58) - Math.abs(b - 0.58))[0];
  return lerp(a, b, t);
}

/** Degree is fixed; collisions are resolved only by moving along that degree's line. */
export function renderDegreeItems(model, regions, reserved) {
  const items = regions.flatMap(({ sign, poly, inner, horizontal }) => itemsInSign(model, sign)
    .map((item) => ({ ...item, line: degreeSegment(poly, item.degree, inner, horizontal) })));
  const labels = [...reserved];
  if (model.bhavas) for (const lon of model.bhavas.boundaries) {
    const { poly, inner, horizontal } = regions.find((r) => r.sign === Math.floor(lon / 30));
    const [a, b] = degreeSegment(poly, lon % 30, inner, horizontal);
    const [x, y] = boundaryLabel(a, b, inner, horizontal);
    labels.push({ x, y: y - 3, width: 24, height: 13 });
  }
  // Compact unusually dense conjunctions uniformly, never displacing their degrees.
  for (let attempt = 0; attempt < 24; attempt++) {
    const scale = 0.82 ** attempt, width = 40 * scale, height = 16 * scale;
    const occupied = [...labels], placed = [];
    for (const item of items) {
      const point = freePosition(item.line, width, height, occupied, 2 * scale);
      if (!point) break;
      const [x, y] = point;
      occupied.push({ x, y, width, height });
      placed.push({ ...item, x, y });
    }
    if (placed.length !== items.length) continue;
    return placed.map((it) =>
      `<g class="degree-item" data-key="${it.key}" data-degree="${it.degree}" data-longitude="${it.lon}" data-sign="${it.rashi}" data-x="${f2(it.x)}" data-y="${f2(it.y)}" data-scale="${scale}" transform="translate(${f2(it.x)} ${f2(it.y)}) scale(${scale})"><title>${esc(it.title)}</title>`
      + `<rect x="-20" y="-8" width="40" height="16" rx="7" fill="${it.fill}" stroke="var(--surface)" stroke-width="0.8"/>`
      + `<text x="0" y="3.3" text-anchor="middle" font-size="9.5" font-weight="700" fill="${it.ink}">${esc(it.abbr)} ${Math.floor(it.degree)}°${it.retro ? '<tspan fill="var(--kumkum)" stroke="var(--surface)" stroke-width="1" paint-order="stroke">R</tspan>' : ''}</text></g>`
    ).join('');
  }
  throw new Error('Unable to place chart grahas without overlapping their degree labels.');
}
