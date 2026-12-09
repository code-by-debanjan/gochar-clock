// Display formatting uses the device's locale and the selected time zone.
import { msFromJd, RASHIS } from '../astro/index.js';
import { rev } from '../astro/math.js';
import { Temporal } from '@js-temporal/polyfill';

export const pad2 = (n) => String(n).padStart(2, '0');

/** 12.5 -> "12°30′" */
export function fmtDeg(x) {
  let d = Math.floor(x), m = Math.round((x - d) * 60);
  if (m === 60) { d += 1; m = 0; }
  return `${d}°${pad2(m)}′`;
}

/** Sidereal longitude, rounded to the nearest arcsecond with sign-boundary carry. */
export function fmtLongitudeDms(lon) {
  if (!Number.isFinite(lon)) throw new RangeError('Longitude must be finite.');
  const seconds = Math.round(rev(lon) * 3600) % 1296000;
  const sign = Math.floor(seconds / 108000);
  const degree = Math.floor(seconds / 3600) % 30;
  const minute = Math.floor(seconds / 60) % 60;
  return `${RASHIS[sign].name} ${pad2(degree)}°${pad2(minute)}′${pad2(seconds % 60)}″`;
}

export const fmtClock = (ms, timeZone) => new Date(ms).toLocaleTimeString(undefined, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const fmtDateLong = (ms, timeZone) => new Date(ms).toLocaleDateString(undefined, { timeZone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDateTime = (ms, timeZone) => new Date(ms).toLocaleString(undefined,
  { timeZone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const fmtZonedTime = (ms, timeZone) => `${new Date(ms).toLocaleString(undefined,
  { timeZone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'shortOffset' })} (${timeZone})`;

/** Compact "when" for an upcoming event: date only when it is far away. */
export function fmtWhen(jd, nowJd, timeZone) {
  const opts = jd - nowJd > 45
    ? { timeZone, day: 'numeric', month: 'short', year: 'numeric' }
    : { timeZone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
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

const zone = (timeZone) => timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
const zoned = (ms, timeZone) => Temporal.Instant.fromEpochMilliseconds(Math.trunc(ms)).toZonedDateTimeISO(zone(timeZone));
export const weekday = (ms, timeZone) => zoned(ms, timeZone).dayOfWeek % 7;

export function toLocalInput(ms, timeZone) {
  const d = zoned(ms, timeZone);
  return `${d.toPlainDate()}T${pad2(d.hour)}:${pad2(d.minute)}`;
}
export function toDateInput(ms, timeZone) {
  return zoned(ms, timeZone).toPlainDate().toString();
}
/** Parse a wall time in the selected zone; reject nonexistent or ambiguous times. */
export function parseLocalInput(s, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s || '')) return NaN;
  try {
    return Temporal.PlainDateTime.from(s).toZonedDateTime(zone(timeZone), { disambiguation: 'reject' }).epochMilliseconds;
  } catch (error) {
    if (error instanceof RangeError) return NaN;
    throw error;
  }
}

/** "2027-01-31" -> midnight in the selected zone, or NaN. */
export function parseDateInput(s, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return NaN;
  try {
    return Temporal.PlainDate.from(s).toZonedDateTime(zone(timeZone)).epochMilliseconds;
  } catch (error) {
    if (error instanceof RangeError) return NaN;
    throw error;
  }
}

/** Calendar-aware time shift. unit: hour | day | week | month | year. */
export function shiftTime(ms, unit, n, timeZone) {
  try {
    return zoned(ms, timeZone).add({ [`${unit}s`]: n }).epochMilliseconds;
  } catch (error) {
    if (error instanceof RangeError) return NaN;
    throw error;
  }
}
