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

export function buildChartModels(positions, state, { ayanamsaName, ayanamsaDeg }) {
  const moon = positions.grahas.find((g) => g.key === 'moon');
  const h1 = house1Signs(positions, state);
  const asc = positions.ascendant;
  const base = { grahas: positions.grahas, ascendant: asc, moonLon: moon.lon };
  const lagnaRef = state.orient === 'fixed' ? 90 : state.lagna === 'now' ? asc.lon : h1.lagna * 30 + 15;

  const lagna = {
    ...base,
    house1: h1.lagna,
    tint: 'var(--turmeric-soft)',
    ref: lagnaRef,
    label: `Lagna chart, house 1 in ${RASHIS[h1.lagna].name}`,
    info: [
      { text: fmtClock(state.t), size: 28, weight: 500 },
      { text: fmtDateLong(state.t), size: 13, fill: 'var(--muted)' },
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
export function chartCaptions(state, h1) {
  return {
    lagna: state.lagna === 'now'
      ? `House 1 is the sign rising at your place now: ${RASHIS[h1.lagna].name}.`
      : `House 1 is ${RASHIS[h1.lagna].name}, the Lagna you chose.`,
    moon: state.moon === 'transit'
      ? `House 1 is the sign the Moon is passing through: ${RASHIS[h1.moon].name}.`
      : `House 1 is ${RASHIS[h1.moon].name}, the Janma rashi you chose.`,
  };
}
