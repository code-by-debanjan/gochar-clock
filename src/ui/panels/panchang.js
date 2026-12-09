// Panchang: vara, tithi, nakshatra, yoga, karana with end times.
import { VARAS } from '../../astro/index.js';
import { esc } from '../dom.js';
import { fmtWhen, weekday } from '../format.js';

const DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function renderPanchang(el, { panchang: p, ends, ms, jd, timeZone }) {
  const until = (end) => (end ? ` <span class="ends">until ${esc(fmtWhen(end, jd, timeZone))}</span>` : '');
  const day = weekday(ms, timeZone);
  el.innerHTML = `
    <div><dt>Vara</dt><dd>${VARAS[day]} (${DAY_EN[day]})</dd></div>
    <div><dt>Tithi</dt><dd>${esc(p.tithi.name)}${until(ends?.tithi)}</dd></div>
    <div><dt>Nakshatra</dt><dd>${esc(p.nakshatra.name)}, pada ${p.nakshatra.pada}${until(ends?.nakshatra)}</dd></div>
    <div><dt>Yoga</dt><dd>${esc(p.yoga.name)}${until(ends?.yoga)}</dd></div>
    <div><dt>Karana</dt><dd>${esc(p.karana.name)}${until(ends?.karana)}</dd></div>`;
}
