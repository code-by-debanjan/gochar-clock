// Entry point: wires the store, the astronomy engine and every UI component together.
import { createSky, jdFromMs } from './astro/index.js';
import { createStore } from './ui/state.js';
import { applyTheme, applyLayout, onSystemThemeChange } from './ui/theme.js';
import { applyStyle } from './ui/style.js';
import { mountMoment } from './ui/controls/moment.js';
import { mountPlace } from './ui/controls/place.js';
import { mountChartSettings } from './ui/controls/chartSettings.js';
import { mountAyanamsa } from './ui/controls/ayanamsa.js';
import { mountAppearance } from './ui/controls/appearance.js';
import { mountChalit } from './ui/controls/chalit.js';
import { renderChart, buildChartModels, chartCaptions } from './ui/charts/index.js';
import { mountStatus } from './ui/panels/status.js';
import { renderPanchang } from './ui/panels/panchang.js';
import { mountGrahaSection } from './ui/panels/grahaSection.js';

const $ = (id) => document.getElementById(id);
let dirty = true;
const store = createStore();
const state = store.state;

// ---- engine ----
const makeSky = () => createSky({ ayanamsa: state.ayan === 'custom' ? state.ayanval : state.ayan, outer: state.outer === 'yes' });
let sky = makeSky();
const getSky = () => sky;

// ---- theme and layout ----
applyTheme(state.theme);
applyStyle(state.style);
onSystemThemeChange(() => applyTheme(state.theme));
function layout() {
  const { layout: l, changed } = applyLayout(state.display);
  const chart = $('g-chart'), ayan = $('g-ayan');
  if ((l === 'desktop' && chart.nextElementSibling === ayan) ||
      (l !== 'desktop' && ayan.nextElementSibling === chart)) {
    const focused = ayan.contains(document.activeElement) ? document.activeElement : null;
    settings.insertBefore(ayan, l === 'desktop' ? chart : chart.nextElementSibling);
    if (focused) focused.focus({ preventScroll: true });
  }
  // On phones, keep only the Moment group open so the charts are one scroll away.
  if (changed) document.querySelectorAll('details.group').forEach((d) => {
    d.open = l !== 'mobile' || d.id === 'g-moment' || d.id === lastGroup; // keep the group in use open
  });
}
window.addEventListener('resize', layout);

// ---- components ----
const settings = $('settings');
let lastGroup = null;
settings.addEventListener('change', (e) => { lastGroup = e.target.closest('details.group')?.id ?? null; }, true);
const moment = mountMoment(settings, store);
for (const id of ['lagnaChart', 'moonChart']) {
  $(id).addEventListener('wheel', moment.onWheel, { passive: false });
}
mountPlace(settings, store);
mountChartSettings(settings, store);
const ayanamsa = mountAyanamsa(settings, store);
mountAppearance(settings, store);
const chalit = mountChalit(settings, store);
layout();
const status = mountStatus($('status'));
const grahas = mountGrahaSection($('grahas'), store, getSky);

// ---- cached "next event" searches (expensive, so refreshed only when needed) ----
let upcoming = null, upcomingAt = -Infinity, upcomingReal = 0;
function refreshUpcoming(jd) {
  const nextSign = Object.fromEntries(sky.grahas.map((g) => [g.key, sky.nextSignChange(g.key, jd)]));
  const ends = sky.panchangEnds(jd);
  const all = [...Object.values(nextSign), ...Object.values(ends).map((v) => v && { jd: v })].filter(Boolean).map((e) => e.jd);
  upcoming = { nextSign, ends, earliest: Math.min(...all) };
  upcomingAt = jd;
}

store.subscribe((changed) => {
  if (changed.has('ayan') || changed.has('ayanval') || changed.has('outer')) { sky = makeSky(); upcoming = null; }
  if (changed.has('t')) upcoming = null;
  if (changed.has('theme')) applyTheme(state.theme);
  if (changed.has('style')) applyStyle(state.style);
  if (changed.has('display')) layout();
  dirty = true;
});

// ---- render ----
function render(now) {
  const jd = jdFromMs(state.t);
  const stale = !upcoming || jd >= upcoming.earliest || jd < upcomingAt || jd - upcomingAt > 1 / 24;
  if (stale && (!upcoming || !state.speed || now - upcomingReal > 250)) { refreshUpcoming(jd); upcomingReal = now; }

  const positions = sky.positions(jd, state.lat, state.lon);
  const ayanDeg = sky.ayanamsa(jd);
  const bhavas = state.chalit === 'yes' ? sky.bhavas(jd, state.lat, state.lon, state.chalitType, state.chalitPosition) : null;
  chalit.showError(bhavas?.error);
  const models = buildChartModels(positions, state, { ayanamsaName: sky.ayanamsaName, ayanamsaDeg: ayanDeg, bhavas });
  const captions = chartCaptions(state, models.house1, bhavas);
  const isClock = state.chart === 'clock';

  $('charts').classList.toggle('single-chart', isClock);
  $('moonFigure').classList.toggle('hidden', isClock);
  $('lagnaChart').innerHTML = renderChart(state.chart, models.lagna);
  $('moonChart').innerHTML = isClock ? '' : renderChart(state.chart, models.moon);
  $('lagnaCaption').textContent = captions.lagna;
  $('moonCaption').textContent = captions.moon;
  $('chalitLegend').textContent = captions.chalit;
  $('chalitLegend').hidden = !captions.chalit;

  renderPanchang($('panchang'), { panchang: sky.panchang(jd), ends: upcoming.ends, ms: state.t, jd, timeZone: state.timeZone });
  grahas.renderSnapshot({ positions, nextSign: upcoming.nextSign, house1: models.house1, jd, timeZone: state.timeZone });
  ayanamsa.showValue(sky.ayanamsaName, ayanDeg);
  moment.sync(state);
}

// ---- clock loop ----
let lastReal = performance.now(), lastSecond = -1, lastBrowserSecond = -1;
function frame(now) {
  const dt = (now - lastReal) / 1000;
  lastReal = now;
  const browserNow = Date.now();
  if (state.live) state.t = browserNow;
  else if (state.speed) { state.t += dt * state.speed * 1000; dirty = true; }
  const sec = Math.floor(state.t / 1000);
  const browserSecond = Math.floor(browserNow / 1000);
  if (dirty || sec !== lastSecond || browserSecond !== lastBrowserSecond) {
    status.sync(state, browserNow);
    lastBrowserSecond = browserSecond;
  }
  if (dirty || sec !== lastSecond) { lastSecond = sec; dirty = false; render(now); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
