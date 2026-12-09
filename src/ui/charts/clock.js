// Clock: circular zodiac with rashi and nakshatra rings and grahas at their exact degree.
import { RASHIS, NAKSHATRA_ABBR, NAK_SPAN, houseOf } from '../../astro/index.js';
import { esc } from '../dom.js';
import { fmtDeg } from '../format.js';
import { GRAHA_COLORS } from './palette.js';
import { f2, svgOpen, textBlock, bhavaMarker } from './shared.js';
import { D2R, rev } from '../../astro/math.js';

const angDist = (a, b) => { const d = Math.abs(rev(a - b)); return d > 180 ? 360 - d : d; };

/** model.ref: the longitude drawn at the left (9 o'clock); longitude increases counter-clockwise. */
export function renderClock(model) {
  const REF = model.ref;
  const P = (L, r) => { const phi = (180 + L - REF) * D2R; return [r * Math.cos(phi), -r * Math.sin(phi)]; };
  const sector = (a, b, r1, r2) => {
    const [x1, y1] = P(a, r2), [x2, y2] = P(b, r2), [x3, y3] = P(b, r1), [x4, y4] = P(a, r1);
    return `M${f2(x1)} ${f2(y1)}A${r2} ${r2} 0 0 0 ${f2(x2)} ${f2(y2)}L${f2(x3)} ${f2(y3)}A${r1} ${r1} 0 0 1 ${f2(x4)} ${f2(y4)}Z`;
  };
  const tangentRot = (L) => {
    let rot = -(180 + L - REF) + 90;
    rot = ((rot % 360) + 540) % 360 - 180;
    if (rot > 90) rot -= 180;
    if (rot < -90) rot += 180;
    return f2(rot);
  };
  const moonNak = Math.floor(model.moonLon / NAK_SPAN);
  let s = svgOpen('-345 -335 690 670', model.label);

  for (let i = 0; i < 12; i++) {
    const a = i * 30, b = a + 30, mid = a + 15;
    s += `<path d="${sector(a, b, 235, 290)}" fill="${i % 2 ? 'var(--ring-b)' : 'var(--ring-a)'}" stroke="var(--line)"/>`;
    if (i === model.house1) s += `<path d="${sector(a, b, 235, 290)}" fill="${model.tint}"/>`;
    const [dx, dy] = P(mid, 271), [ex, ey] = P(mid, 251), [hx, hy] = P(a + 4.5, 244);
    s += `<text x="${f2(dx)}" y="${f2(dy)}" text-anchor="middle" dominant-baseline="middle" font-family="Tiro Devanagari Sanskrit, serif" font-size="17" fill="var(--ink)" transform="rotate(${tangentRot(mid)} ${f2(dx)} ${f2(dy)})">${RASHIS[i].deva}</text>`;
    s += `<text x="${f2(ex)}" y="${f2(ey)}" text-anchor="middle" dominant-baseline="middle" font-size="10" fill="var(--muted)" transform="rotate(${tangentRot(mid)} ${f2(ex)} ${f2(ey)})">${RASHIS[i].name}</text>`;
    s += `<text x="${f2(hx)}" y="${f2(hy)}" text-anchor="middle" dominant-baseline="middle" font-size="9" font-weight="700" fill="var(--turmeric)">${houseOf(i, model.house1)}</text>`;
  }
  for (let n = 0; n < 27; n++) {
    const a = n * NAK_SPAN, mid = a + NAK_SPAN / 2;
    s += `<path d="${sector(a, a + NAK_SPAN, 205, 235)}" fill="${n === moonNak ? 'var(--turmeric-soft)' : 'var(--surface)'}" stroke="var(--line)"/>`;
    const [x, y] = P(mid, 220);
    s += `<text x="${f2(x)}" y="${f2(y)}" text-anchor="middle" dominant-baseline="middle" font-size="8.5" fill="var(--muted)" transform="rotate(${tangentRot(mid)} ${f2(x)} ${f2(y)})">${NAKSHATRA_ABBR[n]}</text>`;
  }
  for (let d = 0; d < 360; d += 5) {
    const [x1, y1] = P(d, 205), [x2, y2] = P(d, d % 30 === 0 ? 196 : 201);
    s += `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="var(--line)"/>`;
  }
  {
    const asc = model.ascendant.lon;
    const [x1, y1] = P(asc, 98), [x2, y2] = P(asc, 298), [lx, ly] = P(asc, 314);
    if (model.bhavas?.position !== 'start') {
      s += `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="var(--turmeric)" stroke-width="2"/>`;
    }
    s += `<text x="${f2(lx)}" y="${f2(ly)}" text-anchor="middle" dominant-baseline="middle" font-size="12" font-weight="700" fill="var(--turmeric)">Lagna</text>`;
  }
  if (model.bhavas) {
    model.bhavas.boundaries.forEach((lon, i) => {
      s += bhavaMarker(model, i + 1, lon, P(lon, 98), P(lon, 298), P(lon, 303));
    });
  }
  const placed = [];
  const tiers = [178, 146, 114];
  for (const g of [...model.grahas].sort((a, b) => a.lon - b.lon)) {
    let tier = 0;
    while (tier < 2 && placed.some((q) => q.tier === tier && angDist(q.lon, g.lon) < 11)) tier++;
    placed.push({ tier, lon: g.lon });
    const r = tiers[tier], c = GRAHA_COLORS[g.key];
    const [tx1, ty1] = P(g.lon, 205), [tx2, ty2] = P(g.lon, r + 16), [cx, cy] = P(g.lon, r);
    const ring = g.retro ? ' stroke="var(--kumkum)" stroke-width="2.5" stroke-dasharray="4 2.5"' : ' stroke="var(--surface)" stroke-width="1.5"';
    s += `<line x1="${f2(tx1)}" y1="${f2(ty1)}" x2="${f2(tx2)}" y2="${f2(ty2)}" stroke="${c.fill}" stroke-width="1.5"/>`;
    s += `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="15" fill="${c.fill}"${ring}><title>${esc(`${g.name} (${g.english}) ${RASHIS[g.rashi].name} ${fmtDeg(g.degree)}${g.retro ? ', retrograde' : ''}`)}</title></circle>`;
    s += `<text x="${f2(cx)}" y="${f2(cy)}" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="700" fill="${c.ink}" pointer-events="none">${g.abbr}</text>`;
  }
  s += `<circle r="96" fill="var(--disc)" stroke="var(--line)"/>` + textBlock(model.info, 0, 0, 176);
  return s + '</svg>';
}
