// Display formatting. Everything uses the device's locale and time zone.
import { msFromJd } from '../astro/index.js';

export const pad2 = (n) => String(n).padStart(2, '0');

/** 12.5 -> "12°30′" */
export function fmtDeg(x) {
  let d = Math.floor(x), m = Math.round((x - d) * 60);
  if (m === 60) { d += 1; m = 0; }
  return `${d}°${pad2(m)}′`;
}

export const fmtClock = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const fmtDateLong = (ms) => new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDateTime = (ms) => new Date(ms).toLocaleString(undefined,
  { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Compact "when" for an upcoming event: date only when it is far away. */
export function fmtWhen(jd, nowJd) {
  const opts = jd - nowJd > 45
    ? { day: 'numeric', month: 'short', year: 'numeric' }
    : { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
  return new Date(msFromJd(jd)).toLocaleString(undefined, opts);
}

/** "in 3 h 20 min", "in 12 days", "in about 5 months". */
export function fmtIn(jd, nowJd) {
  const mins = Math.max(0, Math.round((jd - nowJd) * 1440));
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  if (h < 48) return `in ${h} h ${mins % 60} min`;
  const d = Math.floor(h / 24);
  if (d < 60) return `in ${d} days`;
  if (d < 730) return `in about ${Math.round(d / 30.44)} months`;
  return `in about ${(d / 365.25).toFixed(1)} years`;
}

export function toLocalInput(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
export function toDateInput(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
/** "2027-01-31" -> local midnight in ms, or NaN. */
export function parseDateInput(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN;
}

/** Calendar-aware time shift. unit: hour | day | week | month | year. */
export function shiftTime(ms, unit, n) {
  const d = new Date(ms);
  if (unit === 'hour') d.setHours(d.getHours() + n);
  else if (unit === 'day') d.setDate(d.getDate() + n);
  else if (unit === 'week') d.setDate(d.getDate() + 7 * n);
  else if (unit === 'month') {
    const day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); // 31 Jan + 1 month = 28/29 Feb
  } else if (unit === 'year') {
    const month = d.getMonth();
    d.setFullYear(d.getFullYear() + n);
    if (d.getMonth() !== month) d.setDate(0); // 29 Feb + 1 year = 28 Feb
  }
  return d.getTime();
}
