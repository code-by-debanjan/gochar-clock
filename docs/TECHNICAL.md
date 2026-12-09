# Technical guide

This document is for developers. It explains how Gochar Clock is put together, where each piece lives, and how to extend it.

## Stack

| Concern | Choice | Why |
|---|---|---|
| Language | Plain JavaScript, ES modules | No framework to learn; every module can be read on its own |
| Build and dev server | Vite 7 | Fast dev reload; static output for GitHub Pages |
| Tests | `node:test` (built into Node) | Zero test dependencies |
| Styling | Plain CSS split by layer, CSS custom properties for themes | Day/Night and Mobile/Tablet/PC are attribute switches |
| Rendering | SVG strings built by pure functions | Charts are testable in Node without a DOM |
| Geocoding | Open-Meteo API | Free, no key, CORS-enabled |
| Time zones | Open-Meteo for city search; offline coordinate lookup otherwise | Place-local time and calendar calculations |

Use Vite to serve the source: the UI imports npm packages for time-zone lookup and calendar arithmetic.

## Directory map

```
index.html                  Page skeleton: settings, charts, panchang and grahas containers
vite.config.js              base './' so the build works under any Pages path
src/
  main.js                   Entry: creates the store and the sky, mounts components, runs the clock loop
  astro/                    Astronomy engine (no DOM, works in Node)
    index.js                Public API (exported to npm as "gochar-clock/astro")
    math.js                 Degree trig, angle normalisation, Kepler solver
    time.js                 Julian Day conversions, Schlyter day number
    sun.js                  Geocentric Sun
    moon.js                 Geocentric Moon with the twelve main periodic terms
    planets.js              Orbital elements Mercury to Neptune, heliocentric to geocentric, perturbations
    pluto.js                Pluto periodic fit (valid 1800 to 2100)
    nodes.js                Mean Rahu
    ephemeris.js            tropicalLongitude(key, jd): one entry point for every body
    ascendant.js            Local sidereal time and tropical ascendant
    bhavas.js               Sripati house boundaries and numerical Placidus cusps
    ayanamsa.js             AYANAMSAS list and ayanamsaFunction(spec)
    zodiac.js               Rashi / nakshatra / pada division, whole-sign houses
    search.js               findNextChange and refine (bisection to one minute)
    panchang.js             Tithi, karana, nakshatra, yoga and their end times
    transits.js             Range scan: rashi, nakshatra and pada changes plus stations
    sky.js                  createSky(): binds an ayanamsa and graha set into one object
    names.js                Rashi, nakshatra, yoga, tithi, karana, vara names; GRAHAS table
  services/
    geocode.js              searchPlaces(query) using Open-Meteo
  ui/
    state.js                Store: settings, the shown moment, URL persistence, change notifications
    capitals.js             Generated: country capitals and their IANA time zones, for the default place
    theme.js                Day/Night theme and Mobile/Tablet/PC layout attributes
    style.js                Style module: list of UI designs and the data-style attribute
    format.js               Degree, date and relative-time formatting; calendar-aware shiftTime
    dom.js                  h() element builder, select/field/group helpers, esc()
    controls/               One module per settings group
      moment.js             Step buttons (±hour/day/week/month/year), date, fast-forward
      place.js              City search, device location, coordinates
      chartSettings.js      Chart style, house 1 for each chart, outer planets
      ayanamsa.js           Ayanamsa list and custom value
      appearance.js         Theme and display
      chalit.js             Chalit overlay, house system and independent Ascendant position
    charts/                 Pure renderers: model in, SVG string out
      index.js              RENDERERS registry and renderChart(style, model)
      models.js             positions + settings -> chart models and captions
      clock.js              Circular wheel
      north.js              North Indian diamond chart (houses fixed, signs move)
      south.js              South Indian grid (signs fixed)
      east.js               East Indian chart (signs fixed, corner triangles)
      shared.js             Graha chips, text blocks, polygon helpers
      palette.js            Graha colours
    panels/
      status.js             Live / chosen moment / fast-forward indicator
      panchang.js           Panchang cards
      grahaSection.js       View list (Default, Weekly, Monthly, Yearly) and switching
      grahaSnapshot.js      Default table
      transitRange.js       Range controls, computation and change log
      grahaChip.js          Graha badge used in tables
  styles/
    main.css                Imports the layers below in order
    tokens.css              Colour, radius and font tokens for Day and Night
    base.css                Element defaults and focus
    layout.css              Page grid for each display version
    controls.css            Settings groups and fields
    charts.css              Chart containers
    tables.css              Panchang, tables, change log, mobile cards
test/                       node:test suites (astro, charts, format, state)
.github/workflows/deploy.yml  Test, build and publish to GitHub Pages
```

## Data flow

```
 URL ──► createStore() ──► state ◄── controls/* call store.set(patch)
                             │
                             │ subscribe(changedKeys)
                             ▼
                          main.js ── rebuilds sky when ayanamsa / outer change
                             │
       requestAnimationFrame │ once per second (every frame when fast-forwarding)
                             ▼
       sky.positions(jd) ─► charts/models.js ─► renderChart(style) ─► innerHTML
       sky.panchang(jd)  ─► panels/panchang.js
       cached nextSign / panchangEnds ─► panels/grahaSnapshot.js

       grahaSection subscribes on its own: range, levels, stations, ayanamsa, outer
       ─► sky.transits(key, a, b) for every graha ─► panels/transitRange.js
```

Component contract: every control or panel module exports a `mount*(container, store, …)` function. It builds its own DOM
and returns small methods such as `sync(state)` or `compute(state)`. Modules never reach into each other's DOM, and they
talk only through the store.

## The astronomy engine

### Positions

`tropicalLongitude(key, jd)` returns a geocentric ecliptic longitude of date.

- **Sun, Mercury to Neptune.** These use Kepler orbits from Schlyter's elements, which are linear in time and include
  precession. The heliocentric vector is converted to geocentric by adding the Sun's geocentric vector. Jupiter, Saturn and
  Uranus get their main mutual perturbations.
- **Moon.** The Kepler orbit plus twelve periodic terms gives about 2′ accuracy.
- **Pluto.** A periodic fit gives J2000 coordinates, which are precessed to date by `3.82394e-5 × d` degrees.
- **Rahu.** This is the mean ascending node. Ketu is Rahu + 180°.

Sidereal longitude is `tropical − ayanamsa(jd)`.

### Ayanamsa

Lahiri, Raman, Yukteshwar and custom values use a J2000 value that advances at 50.2888″ per year:
`ayanamsa(jd) = j2000 + (jd − 2451545) × rate`. `AYANAMSAS` entries have a `j2000` value and are in UI display order.
**Lahiri (Chitrapaksha)** (`lahiri`) is the default; its calculation is unchanged.
Planets, Ascendant, panchang, transit searches and Chalit calculations all obtain the selected ayanamsa
from the same configured sky.

### Ascendant

The local sidereal time is `LST = 280.46061837° + 360.98564736629° × (jd − J2000) + longitude`. The ascendant is then
`atan2(cos LST, −(sin LST·cos ε + tan φ·sin ε))`. Latitude is limited to ±66° because the ascendant is undefined near the poles.

### Chalit house boundaries

`sky.bhavas(jd, lat, lon, system, position)` returns `{ system, position, boundaries, houses, error }`. `boundaries[0..11]` are
sidereal starts of houses 1..12. Calculations use the same local sidereal time, obliquity and configured
ayanamsa as the Ascendant.

- **Sripati:** trisect the ecliptic arcs between ASC, IC, DSC and MC (Porphyry) to obtain bhava madhyas.
  House starts bisect the forward arc from the preceding madhya to the current one.
- **Placidus:** solve the semi-arc equations in right ascension by bisection. Above the horizon,
  `RA - ARMC = f * semiDay`; below it, `RA - ARMC = 180 - f * (180 - semiDay)`, with `f` equal to
  one-third or two-thirds. Opposite cusps differ by 180 degrees. ASC and MC start houses 1 and 10.
- Calculate tropical geometry first, then subtract the selected ayanamsa. Placidus does not automatically
  change ayanamsa; this is a house-boundary overlay, not a complete KP interpretation.
- `position` can independently be `start` (calculated divisions are boundaries) or `middle` (calculated
  divisions are madhyas and boundaries bisect adjacent divisions). Omission preserves traditional defaults:
  Sripati middle, Placidus start. Other pairings are explicitly labelled as modified conventions in the UI.
- At polar latitudes or if the numerical solution fails, return empty boundaries and an explicit error.
  The controls and shared chart legend show the warning; there is no fallback to another system.
- `houses` contains twelve `{ house, start, cusp, middle, end }` records, or is empty when unavailable.
  Cusp preserves the sidereal calculated division (madhya in Middle, house start in Start); Middle is the
  forward-arc midpoint of Start and End. End equals the next house's Start, including the house-12 wrap.

### Event search

`findNextChange(f, jd, step, maxDays)` steps forward until `floor(f(t))` changes, then bisects to one minute. Steps are
chosen per graha in `GRAHAS` (`signStep`, `scanStep`). Each step must be shorter than the time the body needs to cross the
unit being watched, or a change can be missed.

### Range scan (Weekly, Monthly, Yearly)

`transitEvents(sidereal, graha, a, b)` watches the **pada index** (0–107; 3°20′ each) because every rashi and nakshatra
boundary is also a pada boundary. Each crossing is bisected, then classified:

- **rashi**, if `floor(p/9)` changed
- **nakshatra**, if `floor(p/4)` changed
- **pada**, otherwise

Stations are found separately. The scan watches the sign of the daily motion and bisects where it flips. Results are
sorted by time, and the UI filters them by the chosen level.

A full year for all twelve bodies takes about 150 ms on a laptop. The range is capped at 400 days.

### Panchang

The four limbs are floor functions of the Sun and Moon positions:

- tithi = elongation / 12°
- karana = elongation / 6°
- nakshatra = Moon / 13°20′
- yoga = (Sun + Moon) / 13°20′

End times use the same search. The vara shown is the civil weekday.

## Charts

All renderers take the same model, built in `charts/models.js`:

```js
{
  grahas,        // positions incl. key, abbr, rashi, degree, lon, retro
  ascendant,     // { lon, rashi, degree }
  moonLon,       // highlights the Moon's nakshatra on the clock
  bhavas,        // null, or { system, position, boundaries, houses, error: null } for Chalit overlays
  house1,        // sign index that is house 1
  tint,          // fill for house 1
  ref,           // clock only: longitude drawn at 9 o'clock
  info,          // centre text lines: [{ text, size, weight, fill, deva }]
  label,         // accessible name
}
```

| Style | Fixed | Moves | Rule for the chosen rashi |
|---|---|---|---|
| Clock | Mesha at the top | Graha and Lagna positions | House numbers count from `house1`; only the Lagna clock is shown |
| North Indian | House positions; house 1 is the top diamond | Sign numbers and rashi names | `signInHouse(h, house1)` puts `house1` in the top diamond |
| South Indian | Sign boxes (Meena top-left) | House 1 marker | House 1 box is tinted and marked with a diagonal |
| East Indian | Sign regions (Mesha top-middle, counter-clockwise) | House 1 marker | House 1 region is tinted |

Each chart shows the ascendant as a "La" chip, so the true Lagna stays visible even when house 1 is a chosen rashi.
The square renderers share `lagnaReference`, which uses `degreeSegment` at the actual Ascendant longitude.
It draws a gold line and endpoint dot without Chalit (including unavailable calculations) and in Middle mode.
Start mode retains the dot but relies on the existing blue B1 line. The clock does not use this helper.

Chalit boundaries are optional and do not reassign or duplicate planet chips. The clock uses angular longitude.
The shared `bhavaMarker` uses `--lagna-line` for B1 only when `bhavas.position` is `start`, across every
renderer; other lines and all B-labels retain `--kumkum`. The blue token is brighter in Night theme.
North Indian charts draw kumkum-red dashed rays inside the polygon containing each calculated boundary's sign.
Rays originate at the chart centre for diamond regions or the inner junction for triangles. Map 0..30 degrees
counter-clockwise along the opposite outer edges (two edges for diamonds, one for triangles), then join that
point to the inner junction. B1–B12 labels sit near the outer ends; tooltips and data attributes retain the calculated
start longitudes. Graha and La chip centres use the same degree line. The
chosen house-1 sign controls the sign-to-polygon mapping independently in the Lagna and Moon charts.
A gold Lagna reference uses the same degree-to-edge projection as the dashed boundaries. In Start mode,
its dot coincides with B1; in Middle mode a solid gold ray marks the first calculated madhya (exact Lagna).
Neither convention replaces the Lagna with the rashi midpoint. Middle refers to bhava madhya, not an assertion that unequal adjacent cusp gaps
have the same width.
South/East top/bottom boxes map 0..30 degrees to left-to-right columns; side boxes map degrees top-to-bottom
using horizontal lines. Corner regions fan from their central-panel vertex to the opposite outer edges.
South corner boxes traverse two edges, with 15 degrees at the outer corner (the diagonal); East triangles
traverse one edge, matching the split-corner layout.
`degreeSegment` supplies the exact same geometry to grahas, Lagna and Chalit markers.
`renderDegreeItems` packs compact badges along those segments: it excludes occupied one-dimensional intervals
and chooses the free point closest to the preferred depth. It reserves rashi/Bhava labels and all already placed
badges globally, including across adjacent signs. If a conjunction cannot fit, it retries at a uniform smaller
scale without changing any degree. Chips include fractional-degree metadata and precise tooltips; visible degrees
remain whole-degree labels. SVG margins accommodate badges centred on sign/chart boundaries.
Placement is always enabled for the three square styles, without normalizing unequal Chalit houses to 30 degrees.
Lagna and Moon charts share the same geographic Chalit data, not Moon-relative house calculations.

To add a chart style, write `renderX(model)` in `src/ui/charts/x.js` and register it in `charts/index.js`. Then add the option in
`controls/chartSettings.js` and the id in `CHOICES.chart` in `ui/state.js`.

## State and URL parameters

| Param | Values (first is default) |
|---|---|
| `chart` | `clock`, `north`, `south`, `east` |
| `lagna` | `now`, `0`–`11` (Mesha–Meena) |
| `moon` | `transit`, `0`–`11` |
| `outer` | `no`, `yes` |
| `ayan` | `lahiri` (default), `raman`, `yukteshwar`, `custom` (+ `ayanval`) |
| `theme` | `day`, `night`, `auto` |
| `style` | `minimal`, `neumorphism`, `neubrutalism`, `glass`, `claymorphism` |
| `display` | `auto`, `mobile`, `tablet`, `desktop` |
| `table` | `default`, `weekly`, `monthly`, `yearly` |
| `levels` | `pada`, `nakshatra`, `rashi` |
| `stations` | `yes`, `no` |
| `chalit` | `no`, `yes` |
| `chalitType` | `sripati`, `placidus` |
| `chalitPosition` | `middle`, `start`; missing/invalid values use the system's traditional default |
| `lat`, `lon`, `place`, `timeZone` | coordinates, label and IANA zone; default is the capital of the device time zone's country |

Invalid values fall back to defaults, and default values are left out of the URL. The shown moment is not stored.

Without `lat` and `lon`, the place is the capital of the country that the device's time zone belongs to, for example
`Asia/Kolkata` → New Delhi or `Europe/Paris` → Paris. The lookup uses the bundled `src/ui/capitals.js`, so it makes no
network request and needs no permission. Time zones that do not identify a country, such as `UTC`, fall back to New Delhi.
City results provide their IANA zone. For manual coordinates, device location, default places and old links without a
zone, an offline coordinate lookup estimates it and can be inaccurate, especially near boundaries. Place-local calendar
operations account for daylight saving time. The browser time shown separately is the current time, even when the chart
shows a chosen moment. Astronomy always uses the absolute instant and selected coordinates, not a shifted timestamp.

## Performance

- Charts redraw once per second, and on every animation frame while fast-forwarding.
- "Next sign change" and "panchang ends" searches are cached. They refresh when the shown moment passes the earliest
  cached event, moves more than an hour, or jumps. While fast-forwarding, they refresh at most four times a second.
- The range table runs after a 20 ms timeout so "Calculating…" paints first. A token discards results from stale requests.

## Testing

```bash
npm test
```

| Suite | Covers |
|---|---|
| `test/astro.test.js` | Positions against published values, Jupiter's 2024 ingress, Mercury's 2024 stations, the Moon's rashi rate, ayanamsa offsets, panchang |
| `test/bhavas.test.js` | Published Placidus cusps, semi-arc equations, Sripati midpoints, hemispheres, oppositions, ayanamsa, time/place updates and polar errors |
| `test/charts.test.js` | Every style renders one chip per graha plus the Lagna; a chosen rashi is house 1 |
| `test/format.test.js` | Degree formatting, calendar-aware month and year steps |
| `test/state.test.js` | URL validation, default place from the time zone, change notifications |

## Build and deploy

`npm run build` writes `dist/`. The workflow in `.github/workflows/deploy.yml` runs `npm install`, `npm test` and
`npm run build`, then publishes `dist/` with `actions/deploy-pages`. In the repository settings, set Pages to deploy from
**GitHub Actions**.

## Known limitations

- The ephemeris is approximate: a few arcminutes for planets, about 2′ for the Moon, and about 1° for Pluto outside 1900 to 2100.
- Rahu and Ketu are mean nodes only.
- Coordinate-based time zones are estimates and may be inaccurate, especially near boundaries.
- Vara is the civil day, not counted from sunrise.
- Houses are whole-sign.

See ROADMAP.md for plans on each.
