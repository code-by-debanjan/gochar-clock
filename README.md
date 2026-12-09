# Gochar Clock

A live Vedic transit (gochar) clock. It shows where the grahas are right now in the sidereal zodiac, counted from the
Lagna and from the Moon, in North Indian, South Indian and East Indian chart styles, or as a single Lagna clock. Everything is computed in the
browser; there is no server and no API key.

## Quick start

```bash
npm install
npm run dev       # local dev server with hot reload
npm test          # astronomy, chart, format and state tests
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

Requires Node 20.19 or newer.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository on the `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` now runs the tests, builds, and publishes to `https://<user>.github.io/<repo>/`.

## Features

- **Lagna and Moon charts.** House 1 of the Lagna chart is either the sign rising now or any rashi you choose. House 1 of the Moon chart
  is either the transit Moon's sign or your Janma rashi. These choices can be changed in the North Indian style;
  they remain selected when switching to another style.
- **Four chart styles.** These are Clock (the default), North Indian, South Indian and East Indian. The Clock shows only
  the Lagna chart, with Mesha at the top. In every style, the chosen rashi is house 1.
- **Chalit Bhavas.** Enable Chalit Chart to overlay dashed house-start markers on every chart. Porphyry Houses
  (Sripati) traditionally uses the Ascendant as the first bhava madhya; Placidus (KP) uses it as the first house start.
  Either position can be selected independently for either system, and changing systems retains your position choice.
  Start uses calculated divisions as boundaries; Middle uses them as bhava madhyas and bisects adjacent divisions.
  Non-traditional pairings are labelled as modified conventions. Calculations use the selected moment, coordinates and
  ayanamsa; choosing Placidus does not automatically select a KP ayanamsa or calculate KP sub-lords.
  North Indian charts show red dashed B1–B12 rays from the chart centre for diamond regions or the inner corner of
  triangular regions. Each calculated house start maps to its sign's outer edges, running counter-clockwise from
  0° to 30°. Planet chips remain schematic and are not duplicated or reassigned to Chalit houses.
  A gold dot marks the exact Lagna degree: it lies on B1 in Start mode. In Middle mode, a gold ray marks
  Bhava 1 madhya at that same exact Lagna degree, between its B1/B2 boundaries. The La chip remains schematic.
  On South and East Indian charts, each sign's left-to-right span represents 0°–30°
  for boundary markers only. Chalit data is place-based and Ascendant-based, not Moon-relative.
  Unavailable calculations show a warning and omit the markers rather than switching systems.
- **Moment controls.** Step by ±1 hour, day, week, month or year. You can also pick any date, or fast-forward at up to
  a year per second.
- **Chart scrolling.** Check Scroll under Moment to reveal a positive whole-number step and Days, Weeks, Months or
  Years. With the pointer over either chart, wheel up moves back by that amount and wheel down moves forward.
  Scrolling pauses live time and fast-forward; uncheck Scroll to restore normal page scrolling over the charts.
- **Graha table.** The Default view shows positions now and each graha's next sign change. The Weekly, Monthly and
  Yearly views take a calendar range and show positions on the first day, then every rashi, nakshatra and pada change,
  plus retrograde and direct stations.
- **Panchang.** It shows tithi, nakshatra, yoga and karana, each with its end time.
- **Ayanamsa list.** True Lahiri appears above Trad. Lahiri (Chitrapaksha), followed by B. V. Raman,
  Sri Yukteshwar and a custom value. Traditional Lahiri remains the default and existing `ayan=lahiri` links
  retain their values. True Lahiri (`ayan=true-lahiri`) anchors Spica (Chitra) at 180° sidereal longitude using
  Hipparcos-2 proper motion and IAU 2006 precession. It uses the geometric, mean-ecliptic convention without
  annual aberration or nutation; reference software using apparent positions can differ by arcseconds.
- **City search.** It is powered by Open-Meteo, with device location or typed coordinates as fallbacks.
- **Place time.** The clock, charts and event times use the selected place's time zone; the browser's current local time
  is shown separately. Coordinate-based time zones are estimated offline. Date and time entry uses the place's time zone;
  ambiguous or nonexistent daylight-saving times must be changed before they can be selected.
- **Default place.** The clock opens at the capital of your country, worked out offline from the device's time zone.
  If the time zone does not identify a country, it opens at New Delhi.
- **Outer planets.** Uranus, Neptune and Pluto can be turned on, and are off by default.
- **Themes.** Day and Night themes are available, or the page can follow the device.
- **Styles.** Appearance → Style switches the whole UI design: Minimal, Neumorphism, Neubrutalism, Glass UI or Claymorphism. Each works in Day and Night.
- **Display versions.** Mobile, Tablet and PC layouts are chosen automatically, or you can pick one.
- **Shareable views.** Every setting is saved in the URL, so a view can be bookmarked or shared.

## Using the astronomy engine on its own

```js
import { createSky, jdFromMs, RASHIS } from 'gochar-clock/astro';

const sky = createSky({ ayanamsa: 'lahiri', outer: false });
const jd = jdFromMs(Date.now());
const { grahas, ascendant } = sky.positions(jd, 22.5726, 88.3639);
console.log(grahas.map((g) => `${g.name} ${RASHIS[g.rashi].name} ${g.degree.toFixed(2)}°`));
```

## Documentation

- [docs/TECHNICAL.md](docs/TECHNICAL.md): architecture, module map, algorithms, data flow, testing
- [docs/DESIGN.md](docs/DESIGN.md): visual language, layouts, chart styles, components, copy rules
- [docs/ROADMAP.md](docs/ROADMAP.md): what is done and what comes next

## Accuracy

Planet positions use Paul Schlyter's orbital elements with the main perturbations. They are typically within a few
arcminutes, and within about 1° for Pluto between 1800 and 2100. Rahu and Ketu use the mean node. Base charts use
whole-sign houses, with optional Sripati/Placidus Chalit boundary overlays using the engine's approximate sidereal
time and obliquity. Placidus cusps are solved numerically; polar calculations are explicitly unavailable.
This is fine for study and for transit timing to the hour. For muhurta-grade precision, check a professional ephemeris.
True Lahiri's ayanamsa is checked against independent geometric references within 0.05 arcsecond at test dates
between 1800 and 2100. This does not increase the precision of the underlying planet or house geometry models.
