// City search through the free Open-Meteo geocoding API (no key, CORS-enabled).
const ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

/**
 * @param {string} query city name
 * @returns {Promise<Array<{name:string, region:string, label:string, lat:number, lon:number, timeZone:string}>>}
 */
export async function searchPlaces(query, { count = 6, fetchImpl = fetch } = {}) {
  const url = `${ENDPOINT}?name=${encodeURIComponent(query)}&count=${count}&language=en&format=json`;
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`Geocoding failed with status ${res.status}`);
  const data = await res.json();
  return (data.results || []).map((r) => {
    const region = [r.admin1, r.country].filter(Boolean).join(', ');
    return { name: r.name, region, label: [r.name, region].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude, timeZone: r.timezone };
  });
}
