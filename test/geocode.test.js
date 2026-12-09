import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchPlaces } from '../src/services/geocode.js';

test('city search retains the returned time zone', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({
    results: [{ name: 'New York', admin1: 'New York', country: 'United States', latitude: 40.71, longitude: -74, timezone: 'America/New_York' }],
  }) });
  const [place] = await searchPlaces('New York', { fetchImpl });
  assert.equal(place.timeZone, 'America/New_York');
  assert.equal(place.label, 'New York, New York, United States');
});
