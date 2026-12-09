# Design guide

## What the product is

A transit clock for people who read gochar: astrologers, students, and anyone tracking where the grahas are against
their own chart. Its main job is to answer three questions:

1. Where is everything now?
2. Where is it relative to my Lagna or my Moon?
3. When does it change?

## Principles

- **The chart is the hero.** One memorable element, the live chart, and quiet, disciplined chrome around it.
- **Tradition is respected, not decorated.** Rashi names appear in Devanagari as well as transliteration. Chart styles
  follow regional conventions exactly; a North Indian reader should not have to relearn anything.
- **Settings come first, because they shape the reading.** All inputs sit above the charts in labelled groups. On
  phones, the groups collapse so the charts stay one scroll away.
- **Every number has a time.** Positions come with when they change; panchang limbs come with when they end.

## Colour

Tokens live in `src/styles/tokens.css`. Both themes use the same names.

### Styles

Appearance → Style selects one of five UI designs (Minimal, Neumorphism, Neubrutalism, Glass UI, Claymorphism),
set as `<html data-style>` by `src/ui/style.js`. Each design is one file in `src/styles/designs/` that only overrides
tokens (`--card-*`, `--control-*`, `--radius-*`, `--page-bg` and, per Day/Night, the colour tokens), so components never
change. To add a design, add a CSS file there, import it in `main.css` and add it to `STYLES` in `style.js`.

| Token | Day | Night | Use |
|---|---|---|---|
| `--bg` | `#F5F3FA` lotus white | `#10142B` indigo night | Page |
| `--surface` | `#FFFFFF` | `#171C3A` | Cards, groups, chart fields |
| `--ink` | `#1E2350` indigo ink | `#ECE9FB` | Text |
| `--muted` | `#555A82` | `#A6A9CC` | Secondary text |
| `--turmeric` | `#B97C0C` | `#F0B43C` | Lagna, house numbers, masthead |
| `--peacock` | `#1B6F6F` | `#5CC2BC` | Primary action, live indicator |
| `--kumkum` | `#B3262E` | `#F2747A` | Retrograde, errors |
| `--lagna-line` | `#1E40AF` deep blue | `#7899FF` night-adjusted blue | B1/Lagna line in Chalit Start mode |
| `--moon-soft` | translucent blue | translucent blue | House 1 of the Moon chart |

Each graha has a fixed colour with a contrasting ink, set in `src/ui/charts/palette.js`. The colours follow traditional
associations: Surya is saffron, Mangal red, Budh green, Guru yellow and Shani deep blue.

## Type

- **Tiro Devanagari Sanskrit** is used for the masthead (गोचर), headings and Devanagari rashi names. It has a scholarly,
  printed-almanac feel.
- **Mukta** is used for body text, controls and chart labels. It is a humanist sans with matching Devanagari, so mixed
  scripts sit well together.
- Labels are in sentence case. There are no all-caps eyebrows.

## Display versions

The layout is set by `<html data-layout>`. It is chosen from the window width (below 640 is mobile, below 1024 is tablet)
or forced in Appearance → Display.

**PC**
```
┌ masthead ──────────────────────────────────────────────┐
│ [ Moment         ] [ Place        ] [ Ayanamsa       ] │
│ [ Chart          ] [ Appearance   ] [ Chalit Bhavas  ] │
│ ● Live                                                 │
│ [ Lagna chart              ] [ Moon chart            ] │
│ [ Vara ][ Tithi ][ Nakshatra ][ Yoga ][ Karana ]       │
│ Grahas                                    View [▾]     │
│ [ table / range log                                  ] │
└────────────────────────────────────────────────────────┘
```

**Tablet**: settings use equal-sized cards in two columns. PC uses three columns. Open cards
share a height and use a style-specific decorative pattern in unused space. The charts stay side by side, and the
panchang uses three columns.
Minimal and Neumorphism settings cards use stronger borders in both themes for clearer separation.
Chalit dropdown fields align at the top so the position hint does not push the chart-type dropdown down.

**Mobile**
```
┌ masthead ──────┐
│ ▼ Moment       │  open; full-width "Show now", 5-up step buttons (44 px targets)
│ ▶ Place        │  collapsed
│ ▶ Chart        │
│ ▶ Ayanamsa     │
│ ▶ Appearance   │
│ ▶ Chalit Bhavas│
│ [ Lagna chart ]│
│ [ Moon chart  ]│
│ [ panchang 2-up]
│ [ table rows as cards ]
└────────────────┘
```

Forced Mobile or Tablet on a large screen narrows the page to 440 px or 900 px, so you can preview the version.

## Chart styles

| Style | Reads as | House 1 |
|---|---|---|
| Clock | A single Lagna zodiac wheel with Mesha at the top; grahas at their exact degree; nakshatra ring; Lagna line | Tinted segment |
| North Indian | Diamond chart; houses fixed; sign numbers 1–12 and rashi names | Top diamond, always |
| South Indian | 4×4 grid; signs fixed with Meena top-left | Tinted box with a diagonal mark in its corner |
| East Indian | 3×3 grid with split corners; signs fixed, Mesha top-middle, counter-clockwise | Tinted region |

Shared conventions:

- Grahas appear as colour chips with their degree.
- Retrograde is marked with a kumkum-red **R** in square charts and a dashed kumkum ring on the clock.
- The ascendant always appears as a turmeric "La" chip, even when house 1 is a chosen rashi.
- North, South and East charts always mark the exact Lagna degree with a gold endpoint dot.
  A solid gold line follows the La chip's degree line when Chalit is off, unavailable, or set to Middle.
  In Start mode the blue B1 line identifies Lagna instead of a duplicate gold line. The clock is unchanged.
- North, South and East Indian chips use fractional degrees within their rashi, not fixed centre slots.
  North regions and South/East corners use degree rays. South/East rays originate at the central panel corners.
  South/East side boxes use top-to-bottom degree rows; top/bottom boxes use left-to-right degree columns.
  Close/same-degree chips stack along their own degree lines, preserving longitude. Packing avoids rashi and
  Bhava labels and other chips; unusually dense conjunctions compact uniformly. The clock layout is unchanged.
- The Moon's current nakshatra is tinted on the clock.
- Ayanamsa defaults to Lahiri (Chitrapaksha), followed by B. V. Raman, Sri Yukteshwar and a custom value.
- Chalit Bhavas is off by default. Enabling it activates the house-system and Ascendant-position lists.
  Both positions are selectable for either system and the choice survives system changes. New/legacy links without a
  position use traditional defaults (Sripati: middle; Placidus/KP: start). Non-traditional pairings are labelled as
  modified conventions. This overlay uses the selected ayanamsa, not an implicit KP ayanamsa.
- Red dashed B1–B12 markers and red labels indicate Chalit houses in every style, including the clock.
  In Start mode only the B1 line changes to deep blue (brighter in Night theme), identifying the coincident
  exact Lagna; all labels and B2–B12 lines stay red. Middle mode and gold Lagna references are unchanged.
  The clock plots their exact sidereal longitudes.
  North Indian charts use kumkum-red dashed rays, from the chart centre for diamonds or the inner junction for
  triangles, to each boundary's position in its actual sign. The sign's outer edges run counter-clockwise from
  0° to 30°; there is no inset border or second fixed grid. Calculated house starts are available on B-label
  tooltips. A gold dot identifies the exact Lagna longitude; the La chip sits on the same degree ray.
  In Start mode it coincides with B1; in Middle mode a solid gold ray identifies Bhava 1 madhya, while
  B1 and B2 remain that house's boundaries. South/East top/bottom boxes use 0°–30° left-to-right slices.
  Side boxes use horizontal lines, mapping degrees top-to-bottom; corner regions fan from the adjacent
  central panel corner to the outer edges. South corner fans span two edges, reaching the outer corner at 15°;
  East triangles span one edge. Grahas and boundaries share these mappings.
  Chips retain their Rashi placement, without duplication. Both charts use the same
  geographic Ascendant-based Chalit data, regardless of the chosen Lagna or Moon house-1 sign. The legend explains this.
- If houses cannot be calculated, omit Chalit markers and show an explicit warning; never silently change systems.

## Components

The browser tab uses `public/favicon.svg`: an indigo clock face with a gold zodiac-style ring.
Vite rewrites its HTML link relative to the build base so it also loads under the GitHub Pages repository path.

| Component | Behaviour |
|---|---|
| Settings group | `<details>` card; the summary is the group name |
| Step buttons | Back and forward groups, mirrored around the present; wrap on narrow PC and tablet layouts |
| Status line | Peacock dot when live; turmeric when showing another moment or fast-forwarding |
| Panchang card | Limb name, value, then "until …" |
| Graha chip | Clock circle; square-chart pill with abbreviation, degree and retrograde marker, positioned by degree |
| Change log | One `<details>` per graha. The summary gives the count and the start-to-end path. Rashi changes are tinted. Logs over 60 rows start collapsed. |

## Motion

The only autonomous motion is the clock itself: the time ticks and the wheel turns with the Lagna. Fast-forward is
user-triggered. There are no entrance animations, and `prefers-reduced-motion` is respected.

## Writing

- Name things by what the reader knows: "Janma rashi", "Count houses from", "Show now".
- Buttons say what happens, such as "Find city" and "Use my location".
- Errors say what went wrong and what to do. For example: "No places found for “X”. Check the spelling or try a
  nearby larger city."
- Captions under each chart state which rashi is house 1 and why.

## Accessibility

- Every control has a visible label.
- Focus is a 3 px turmeric outline.
- Charts carry `role="img"` and an `aria-label`. Each graha has a `<title>` tooltip with its full name, position and
  retrograde state.
- Colour is never the only signal: retrograde has a letter as well as a colour, and house 1 has a mark as well as a tint.
- Touch targets on mobile are at least 44 px.
