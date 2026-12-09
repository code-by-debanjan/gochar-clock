import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmtDeg, fmtLongitudeDms, fmtClock, fmtZonedTime, shiftTime, toDateInput, toLocalInput, parseDateInput, parseLocalInput, weekday } from '../src/ui/format.js';
import { defaultRange } from '../src/ui/panels/transitRange.js';

test('degrees format as D°MM′ and roll over at 60′', () => {
  assert.equal(fmtDeg(12.5), '12°30′');
  assert.equal(fmtDeg(3.9999), '4°00′');
});

test('longitude DMS includes the sign and carries seconds through minutes, degrees and signs', () => {
  assert.equal(fmtLongitudeDms(42 + 34 / 60 + 56 / 3600), 'Vrishabha 12°34′56″');
  assert.equal(fmtLongitudeDms(12 + 59 / 60 + 59.9 / 3600), 'Mesha 13°00′00″');
  assert.equal(fmtLongitudeDms(29 + 59 / 60 + 59.9 / 3600), 'Vrishabha 00°00′00″');
  assert.equal(fmtLongitudeDms(359 + 59 / 60 + 59.9 / 3600), 'Mesha 00°00′00″');
  assert.equal(fmtLongitudeDms(-1 / 3600), 'Meena 29°59′59″');
});

test('month and year steps are calendar-aware', () => {
  const jan31 = new Date(2027, 0, 31, 9, 0).getTime();
  assert.equal(toDateInput(shiftTime(jan31, 'month', 1)), '2027-02-28');
  const leap = new Date(2028, 1, 29).getTime();
  assert.equal(toDateInput(shiftTime(leap, 'year', 1)), '2029-02-28');
  assert.equal(toDateInput(shiftTime(jan31, 'week', -1)), '2027-01-24');
});

test('date inputs round-trip', () => {
  assert.equal(toDateInput(parseDateInput('2027-03-15')), '2027-03-15');
  assert.ok(Number.isNaN(parseDateInput('15/03/2027')));
});

test('multi-unit scroll steps work in both directions', () => {
  const start = new Date(2028, 5, 15, 9, 0).getTime();
  for (const [unit, back, forward] of [
    ['day', '2028-06-09', '2028-06-21'],
    ['week', '2028-05-04', '2028-07-27'],
    ['month', '2027-12-15', '2028-12-15'],
    ['year', '2022-06-15', '2034-06-15'],
  ]) {
    assert.equal(toDateInput(shiftTime(start, unit, -6)), back);
    assert.equal(toDateInput(shiftTime(start, unit, 6)), forward);
  }
});

test('place time and weekday use the selected zone across a date boundary', () => {
  const ms = Date.parse('2024-01-01T01:00:00Z');
  assert.equal(toLocalInput(ms, 'America/Los_Angeles'), '2023-12-31T17:00');
  assert.equal(toLocalInput(ms, 'Asia/Kolkata'), '2024-01-01T06:30');
  assert.equal(weekday(ms, 'America/Los_Angeles'), 0);
  assert.equal(weekday(ms, 'Asia/Kolkata'), 1);
  assert.notEqual(fmtClock(ms, 'America/Los_Angeles'), fmtClock(ms, 'Asia/Kolkata'));
  assert.match(fmtZonedTime(ms, 'Asia/Kolkata'), /GMT\+5:30.*Asia\/Kolkata/);
  assert.deepEqual(defaultRange('weekly', ms, 'America/Los_Angeles'), { rangeStart: '2023-12-31', rangeEnd: '2024-01-06' });
});

test('wall times and calendar shifts respect daylight saving time', () => {
  const zone = 'America/New_York';
  const start = parseLocalInput('2024-03-09T12:00', zone);
  assert.equal(new Date(start).toISOString(), '2024-03-09T17:00:00.000Z');
  const next = shiftTime(start, 'day', 1, zone);
  assert.equal(toLocalInput(next, zone), '2024-03-10T12:00');
  assert.equal(next - start, 23 * 3600000);
  assert.equal(new Date(parseDateInput('2024-03-10', zone)).toISOString(), '2024-03-10T05:00:00.000Z');
  assert.ok(Number.isNaN(parseLocalInput('2024-03-10T02:30', zone)));
  assert.ok(Number.isNaN(parseLocalInput('2024-11-03T01:30', zone)));
  assert.ok(Number.isNaN(parseDateInput('2024-02-30', zone)));
});
