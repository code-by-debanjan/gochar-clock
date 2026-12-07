import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmtDeg, shiftTime, toDateInput, parseDateInput } from '../src/ui/format.js';

test('degrees format as D°MM′ and roll over at 60′', () => {
  assert.equal(fmtDeg(12.5), '12°30′');
  assert.equal(fmtDeg(3.9999), '4°00′');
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
