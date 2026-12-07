# Roadmap

## Shipped

| Version | What |
|---|---|
| 0.1 | Single-file clock: sidereal wheel, Lahiri, panchang, next sign changes, time travel |
| 0.2 | Moon wheel with Janma rashi; city search; ayanamsa list (Lahiri, Raman, Yukteshwar, custom) |
| 0.3 | npm project with Vite, a modular engine, tests and GitHub Actions deploy |
| 0.4 | All settings above the charts; ±week, month and year steps; Weekly, Monthly and Yearly change logs with pada detail and stations; North, South and East Indian charts with a chosen rashi as house 1; optional Uranus, Neptune and Pluto; Day/Night themes; Mobile, Tablet and PC versions; Technical, Design and Roadmap docs |

## Next (0.5): correctness

- **Time zone of the selected city.** Show times in the place's zone rather than the device's. Open-Meteo already
  returns the zone, and `Intl.DateTimeFormat` can format in it.
- **Sunrise-based vara and panchang.** Compute local sunrise, start the vara at sunrise, and list the limbs that
  prevail at sunrise.
- **True node option** for Rahu and Ketu, alongside the mean node.
- **Higher-precision ephemeris option.** Use VSOP87 or ELP truncated series, or Swiss Ephemeris compiled to WebAssembly,
  behind the same `tropicalLongitude` interface. Keep the current engine as the light default.
- **More ayanamsas.** Add KP (Krishnamurti), Fagan-Bradley, True Chitra and Pushya-paksha.

## Then (0.6): gochar reading

- **Natal chart input.** Enter birth date, time and place to get the natal Lagna and Janma rashi automatically, and draw
  natal positions as an inner ring or a second layer.
- **Sade Sati and Ashtama Shani status** relative to the Janma rashi.
- **Vedha and favourable-house hints** for each transit from the Moon, using the classical gochar tables.
- **Tara bala and Chandra bala** for the current day.
- **Vimshottari dasha** from the natal Moon.

## Then (0.7): sharing and export

- Export the range log as CSV and as calendar events (.ics) for rashi ingresses and stations.
- Download a chart as SVG or PNG.
- Print stylesheet for a one-page panchang and transit sheet.
- A combined chronological view across all grahas in the range log, in addition to the per-graha view.

## Later

- **Languages.** Hindi, Bengali, Tamil, Telugu and Marathi UI strings, with rashi and nakshatra names in each script.
- **Installable PWA** with offline support. The engine already needs no network; only fonts and city search do.
- **Notifications** for chosen events, such as Moon entering the Janma nakshatra.
- **Divisional charts**, starting with Navamsa (D9).
- **Bhava systems** beyond whole-sign: Sripati and equal houses from the Lagna degree.
- **Accessibility audit** with screen readers, and a text-only chart summary.

## How to propose a change

Open an issue that describes the reader's need. For example, "I want to see when Saturn crosses my natal Moon degree"
is a need, while "add a Saturn tab" is a solution. Engine changes need a test against a published ephemeris value.
