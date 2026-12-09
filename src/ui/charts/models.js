// Turn positions + settings into the two chart models (Lagna chart and Moon chart).
import { RASHIS } from '../../astro/index.js';
import { fmtDeg, fmtClock, fmtDateLong } from '../format.js';

/** House-1 sign of each chart for the current settings. */
export function house1Signs(positions, state) {
  const moon = positions.grahas.find((g) => g.key === 'moon');
  return {
    lagna: state.lagna === 'now' ? positions.ascendant.rashi : +state.lagna,
    moon: state.moon === 'transit' ? moon.rashi : +state.moon,
  };
}

export function buildChartModels(positions, state, { ayanamsaName, ayanamsaDeg, bhavas = null }) {
  const moon = positions.grahas.find((g) => g.key === 'moon');
  const h1 = house1Signs(positions, state);
  const asc = positions.ascendant;
  const base = { grahas: positions.grahas, ascendant: asc, moonLon: moon.lon,
    bhavas: state.chalit === 'yes' && !bhavas?.error ? bhavas : null };
  const lagna = {
    ...base,
    house1: h1.lagna,
    tint: 'var(--turmeric-soft)',
    ref: 90,
    label: `Lagna chart, house 1 in ${RASHIS[h1.lagna].name}`,
    info: [
      { text: fmtClock(state.t, state.timeZone), size: 28, weight: 500 },
      { text: fmtDateLong(state.t, state.timeZone), size: 13, fill: 'var(--muted)' },
      { text: `Lagna ${RASHIS[asc.rashi].name} ${fmtDeg(asc.degree)}`, size: 13, weight: 700, fill: 'var(--turmeric)' },
      { text: `${ayanamsaName} ${fmtDeg(ayanamsaDeg)}`, size: 11, fill: 'var(--muted)' },
    ],
  };
  const moonChart = {
    ...base,
    house1: h1.moon,
    tint: 'var(--moon-soft)',
    ref: h1.moon * 30 + 15,
    label: `Moon chart, house 1 in ${RASHIS[h1.moon].name}`,
    info: [
      { text: state.moon === 'transit' ? 'Transit Moon sign' : 'Janma rashi', size: 12, fill: 'var(--muted)' },
      { text: RASHIS[h1.moon].deva, size: 32, deva: true },
      { text: `${RASHIS[h1.moon].name} (${RASHIS[h1.moon].english})`, size: 13 },
      { text: `Chandra now in ${RASHIS[moon.rashi].name} ${fmtDeg(moon.degree)}`, size: 12, fill: 'var(--muted)' },
    ],
  };
  return { lagna, moon: moonChart, house1: h1 };
}

/** Caption under each chart heading. */
export function chartCaptions(state, h1, bhavas = null) {
  let overlay = '';
  if (state.chalit === 'yes') {
    const position = state.chalitPosition === 'start' ? 'start' : 'middle';
    const traditional = position === (state.chalitType === 'placidus' ? 'start' : 'middle');
    const lagnaReference = position === 'middle'
      ? 'The gold ray and dot mark the exact Lagna as Bhava 1 madhya (middle); B1 and B2 bound that house.'
      : 'The gold dot marks the exact Lagna on B1: Bhava 1 starts there.';
    const markers = state.chart === 'north'
      ? `red dashed B1–B12 fan from the centre or inner corners to house starts. ${lagnaReference} Graha and La chips follow the same 0°–30° degree rays, stacking along a ray to avoid overlap. Chalit houses are Ascendant-based, not Moon-relative.`
      : `dashed B1–B12 mark house starts for the selected moment and place, not Moon-relative houses.${state.chart === 'clock' ? '' : ` ${lagnaReference} Graha and La chips share the 0°–30° scale: rays from the central panel corners in ${state.chart === 'east' ? 'triangles' : 'corner boxes'}, horizontal lines in side boxes and vertical lines in top/bottom boxes. Nearby chips stack along their degree lines without changing longitude.`}`;
    const lagnaColor = position === 'start' ? ' The B1 line is deep blue to identify the exact Lagna; other boundary lines stay red.' : '';
    overlay = bhavas?.error ? `Chalit markers unavailable: ${bhavas.error}`
      : `Chalit overlay (${state.chalitType === 'placidus' ? 'Placidus' : 'Sripati'}, Asc at ${position}${traditional ? '' : '; modified convention'}): ${markers}${lagnaColor} Rashi placements are unchanged.`;
  }
  return {
    lagna: state.lagna === 'now'
      ? `House 1 is the sign rising at your place now: ${RASHIS[h1.lagna].name}.`
      : `House 1 is ${RASHIS[h1.lagna].name}, the Lagna you chose.`,
    moon: state.moon === 'transit'
      ? `House 1 is the sign the Moon is passing through: ${RASHIS[h1.moon].name}.`
      : `House 1 is ${RASHIS[h1.moon].name}, the Janma rashi you chose.`,
    chalit: overlay,
  };
}
