<!--
DESIGN.md — the ARGUS landing page. Phase 0-2 artifact of the /awwwards build.
Written before the build (2026-11-04); later passes must stay consistent with it.
-->

# Brief

- **Subject:** ARGUS — an autonomous analyst that watches the planet from orbit.
  Live ops room at https://argus.techa.pro (Meta Global AI Developer Hackathon,
  live through Nov 8, 2026). Two eyes run on one spine: El Vigía (ENSO) and Fireline.
- **Audience:** hackathon judges (technically fluent, will probe for real planning and
  real data) + technical visitors. **Job:** a showpiece landing that argues the product
  (measure, don't trust headlines; receipts; never fabricate) and funnels judges into
  the live ops room (`/app`) and GitHub.
- **Home:** inside the existing Vite app. `/` is the landing (crawlable, open even when
  the GitHub gate is armed); the dashboard lives under `/app`.
- **Language:** English. **Spectacle:** full theatre, earned: loader, scroll
  choreography, one WebGL instrument. No fake imagery anywhere.
- **Real assets on hand:** 44 s demo film `films/argus-punjab/out/deliver/film-vo.mp4`
  (1080p H.264, 6.4 MB) + `poster.jpg`; product captures of the live ops room (globe,
  alerts, receipts, analogs — shot from the production DB snapshot); 530 real monthly
  ONI values (`fixtures/noaa_oni.csv`, 1982-01 → 2026-01); live product numbers (own
  ONI −0.63 °C vs NOAA official −0.60 °C; 97.0 % 40-yr phase agreement; analogs
  1984-09 · 2019-12 · 2013-11; 20 watches, 61 queued alerts); brand orbit-eye logo.

# Concept (Phase 1)

## Three candidates (different territories, scored O/F/Fe/P 1-5)

| # | Idea | Signature | Anchor | O / F / Fe / P | Total |
|---|---|---|---|---|---|
| C1 | **The signal.** The page hangs from one continuous line: the real 530-month ONI record ARGUS computes itself. Scrolling is a descent from 1982 to now; every section docks at a real month on the line. | A scroll-scrubbed descent: a marker travels the actual record while each claim locks into focus; phase colors come from the data itself. | `fixtures/noaa_oni.csv` is in the repo; 530 months of measured ocean state. | 5 / 5 / 4 / 1 | **15** |
| C2 | **Measured before declared.** The landing re-lives Punjab 2022 as ARGUS saw it: the world declared the flood on Aug 26; your scroll rewinds to where it was measurable. Two rails: dim "declared" clippings vs bright "measured" instrument cards. | The pinned rewind: Aug 26 → Jul 24, dates counting down while headlines fade into measurements. | The 44 s demo film + narration script + replay fixture. | 4 / 5 / 3 / 3 | 15 |
| C3 | **The hundredth eye.** ARGUS never sleeps — the page is the watch itself; apertures open per section and some eyes always stay open at rest. | The brand eye as a live iris dilating with scroll/pointer. | The name (Argus Panoptes) + the orbit-eye logo + "A hundred eyes. One brief." | 4 / 4 / 4 / 2 | 14 |

**Pick: C1.** It is the only idea that cannot be moved (the record is this product's
own 44-year measurement), it survives to the footer (the line ends at the live
`−0.63 °C` marker and the CTA), to the 404 (no data at this depth) and to the loader
(the counter counts months of record). C2's strongest expression is one section and
reuses the film's pacing (derivative of its own asset); C3's eye-iris is a known trope.
**Steals:** from C2, the declared/measured duality in the manifesto section (a dim
news clipping vs a bright instrument readout). From C3, the orbit-eye endcard +
"EL VIGÍA · LIVE" status-chip language in the footer and corners.

## Concept card

```
Idea:        The landing hangs from the real 4-decade ocean record ARGUS computes
             itself — scroll is a descent from 1982 to now, and every section docks
             at a month on that line.
Metaphor:    An instrument sweep: you fall through 44 years of measurement until you
             reach the present, where the instrument in still running.
Signature:   The descent — a pinned, scroll-scrubbed sequence where a marker travels
             the actual ONI line month by month while El Niño peaks bloom amber and
             La Niña troughs settle cyan, claims racking into focus at each station.
Emotion:     Vertigo of time passing under your thumb, then the calm of "this is
             still measuring, right now."
Motion verb: resolve — draw, lock, settle. Lines draw, digits lock (tabular), focus
             racks from blur to sharp at stations.
Screenshot:  Hero poster type "Ask the Earth anything." over the drawn record with a
             pulsing marker at −0.63 °C and an OGL graticule globe wired to the same
             driver.
```

**Genericness test.** A generic model given "dark landing for a satellite AI agent"
lands on: fullscreen hero + gradient/acid accent + three feature cards + a WebGL blob.
The record-spine descent with real data docks, month routing and phase-colored line is
not on that list.

## Driver module (one variable → every concept-bearing visual)

One variable: **the record index** (0 → 529 months), driven by scroll through the
descent section and by the page intro (0 → 52.9 s worth of months compressed on load).
It fans out to: the SVG record line (draw fraction + marker position), the month/date
stamp, the WebGL globe (rotation ∝ month; Niño3.4 patch color = that month's phase),
the ambient page tint (cyan ↔ amber bias, kept within AA contrast), and station
activation. Idle input: the marker breathes (±2 px, 4 s period) from `gsap.ticker`;
the globe keeps its own slow idle rotation; both stop under reduced motion.

# Art direction (Phase 2)

## Palette (roles, sampled from the product and the film)

| Role | Value | Source |
|---|---|---|
| ground | `#05060a` | product `--deep` |
| card | `#0a0c11` | product `--card` |
| ink | `#eef1f5` | product near-white |
| declared | `rgb(238 241 245 / 0.38)` | the film's dimmed news clippings |
| muted | `#79818f` | product `--muted-foreground` |
| line | `rgb(238 241 245 / 0.10)` | product `--border` |
| measure (accent-1) | `#58c4e8` | brand eye cyan / La Niña phase |
| signal (accent-2) | `#e6a23c` | product `--warm` / El Niño phase / queued alerts |

Two accents is a deliberate, documented exception: the system's own two-phase data
(colors taken from the product's SST legend) — cyan always means *measured / cool
phase*, amber always means *warm phase / queued for approval*. Nothing else carries
color. Curtain = ground. Selection = measure cyan on deep.

## Type

| Role | Family | Use |
|---|---|---|
| Display | **Archivo Variable** (wdth 62-125, wght 100-900) via `@fontsource-variable/archivo/wdth.css` | wordmark, section claims at display sizes; weight 650-750, wdth ≈ 115-125 ("expanded" = telemetry), tracking −0.02 to −0.045em, leading 0.9-1.0. Kinetic: hero claim breathes wdth 100 → 122 with the intro; the record's year stamp expands wdth 62 → 125 as its peak passes. |
| Text | **IBM Plex Sans** (already bundled) | body, paragraphs. 16-18 px, leading 1.55, measure ≤ 60ch. |
| Data | **IBM Plex Mono** (already bundled) | month stamps, values, coordinates, hashes, corner telemetry. 12-14 px, tabular figures. |

Three families, justified: mono/sans pair is the product's existing brand voice (one
world across landing → ops room); Archivo exists only as the display instrument.

## Grid & rhythm

- 12 columns, fluid gutter `clamp(1rem, 0.6rem + 1.6vw, 2.5rem)`. Text blocks hang on
  columns **1 / 5 / 9** on desktop. Mobile: single column, 6-col spine collapses to a
  top rail.
- **The record spine:** a fixed vertical rail at the left grid edge on ≥1024 px,
  carrying the SVG line, month marks and the traveling marker. On <1024 px it becomes
  a slim top progress rail (the descent still scrubs).
- Section rhythm moods: hero = 100svh · manifesto = airy (28u) · descent = 260vh
  pinned · eyes = normal (16u) · reel = full-bleed dark card · room = normal ·
  gates = tight (8u, data band) · footer = 100svh finale.

## Shape & motion language

- Radius rule: **0 everywhere** (instrument housings, no softness); emphasis via 1 px
  hairlines and the film's rectangular chips.
- Eases: engine family only (`expo.out` entrances, `expo.inOut` curtains, `power3.out`
  UI). Scrubs run `none`. One custom reservation: the descent marker locks with a tiny
  overshoot (`back.out(1.4)` reserved for the marker only).
- Durations: reveals 1.0-1.3 s · scrobs continuous · curtain 0.8/0.9 s · loader ≤ 2.6 s.
- Hover roles (one treatment per role, in the verb "resolve"):
  - primary CTA → fill sweeps from the pointer's side (film's scan language) +
    digits roll; focus-visible mirrors it.
  - section claims → focus "racks": a 1-px underline draws left→right while a dim
    state resolves to full ink.
  - data/eye rows (index) → row's month stamp resolves from dim to amber/cyan and the
    value's decimals tick to the final digits.
  - utility links → color only.
- Idle state: marker breathes + globe slow rotation + corner UTC clock ticks. Pauses
  off screen (IntersectionObserver + ticker consumers); zero under reduced motion.

## Composition plan (families, each used once)

1. **Hero — poster family.**
   ```
   ┌────────────────────────────────────────────┐
   │ ARGUS                    EL VIGÍA · LIVE ● │  ← four-corner telemetry (mono)
   │                                            │
   │              Ask the Earth                 │  ← display, wdth-breathes on intro
   │              anything.                     │
   │         (supports: measure, don't trust    │
   │          headlines)                        │
   │ record line (mini, full 44 yr, drawn)   ◉──│─ ● −0.63 °C · 2026-01 · La Niña
   │ NOAA agreement 97.0 %        descend ↓     │
   └────────────────────────────────────────────┘
   corner: WebGL graticule globe right of center (OGL), wired to same driver
   ```
2. **Manifesto — statement family** (cols 2-10): large statement + the declared vs
   measured pair: dim clipping card ("THE WORLD DECLARED · AUG 26") vs bright
   instrument card ("MEASURED · WEEKS EARLIER"), resolve-on-reveal.
3. **The descent — pinned scrub (signature).** 260vh; sticky stage carries the record
   line large; five real stations: 1982-83 · 1997-98 · 2015-16 · 2022 (Punjab replay
   beat) · 2023-24 → now. Big year type locks in, peak blooms amber, real ONI values
   roll. 1997 station carries the cost-of-a-miss line; 2022 carries PENJAB → film lead-in.
4. **The eyes — index list family.** Rows: 01 EL VIGÍA (Niño3.4, ONI, three analogs) ·
   02 FIRELINE (20-yr baselines) · Ghost Fleet / Harmattan dimmed as "next". Hover:
   stamp resolves + preview chip; touch: inline chips.
5. **The reel — full-bleed media.** The 44 s film (poster → click-to-play), captioned
   with the narration's one line: "The world found out on August 26. The water was
   measurable — weeks earlier."
6. **The room — gallery wall.** 3-4 real ops-room captures with mono captions and the
   live numbers (61 queued, 97.0 % agreement, analogs).
7. **The gates — data band (facts family).** 4 real facts in tabular numerals:
   0.99 own-vs-NOAA correlation · 95 % phase agreement · 85 % confidence gate ·
   0 fabricated claims (novel-question probes).
8. **Footer — finale.** The line reaches `NOW`, marker locks at −0.63 °C, giant
   "Open the ops room" → `/app` (+ GitHub), orbit-eye endcard, args: colophon (type,
   data sources), UTC/local time. Cinematic handoff to the ops room via curtain wipe.

404 (concept-carried): "No pass scheduled at this depth." + the record line with a gap
+ link back. Low-cost, carries the system.

## Explainer figure

Not used — the descent IS the explainer; no `anatomy` needed.

## WebGL

One instrument: the **graticule globe** (OGL, in its own small canvas inside the hero
frame, not the shared fullscreen `#gl` stage — the record line is DOM/SVG and must
stay crisp under it). A rotating wireframe sphere (lat/long hairlines), Niño3.4 band
highlighted, one anomaly dot colored by the driver's current month phase, slow idle
spin. No earth texture on purpose: ARGUS measures; it doesn't paste NASA posters.
Under reduced motion / no WebGL: static SVG graticule circle, band + dot, no motion.

## Copy rules

Real numbers only (own ONI vs NOAA, 97.0 %, 530 months, gates, film's "92 %"). Voice:
plain, instrument-cold, no superlatives. Sentence case; no em/en dashes in visible
text. Every claim traceable to repo facts. Placeholders: none planned (all assets
real); if the film stills need credit, colophon notes the film is ARGUS' own reel.

# Stack

Inside the existing project → **its framework, router, styling**: Vite + React 19 +
React Router 7, plain CSS (scoped `.lp-` classes, tokens from the concept; NOT the
product's Tailwind/shadcn system — the landing is a separate visual world on the same
fonts). Engine: GSAP (+ ScrollTrigger, SplitText) + Lenis + OGL, ported under
`web/src/landing/engine/` per `references/engine.md`, lifecycle scoped to the landing
route (boot on mount, cleanup on unmount, native scroll restored for the ops room).
Assets: film + `poster.jpg` copied into `web/public/film/`; captures into
`web/public/room/`; record data generated into `web/src/landing/data/oni.ts`.

# QA log (Phase 4 decisions, dated 2026-11-04)

- Loader: MIN dropped to 0.9 s, exit tightened; the loader only appears after
  the bundle is parsed — the first paint is the static hero shell baked into
  `web/index.html` (#lp-pre, removed synchronously in `main.tsx` before React
  paints). Measured mobile LCP 1.9 s (4x CPU + slow 4G), CLS 0.003. The shell
  doubles as the served-HTML h1 and no-JS content.
- Loader date counter-set set in IBM Plex Mono (metric-compatible fallback) so
  late font swaps cannot reflow it.
- Touch devices keep native momentum scrolling (no Lenis): better in the hand
  and one less raf loop on the CPU budget.
- The globe skips frames while the record is scrolling (velocity gate) and on
  mobile renders at DPR 1.25 / 32 segments. Off-screen it is paused by an
  IntersectionObserver, and it never starts under reduced motion (static SVG
  graticule stays).
- Driver idle breath suspends while scrolling (invisible mid-scroll) and while
  the loader is up; the ticker publishes nothing off-screen.
- `content-visibility: auto` on the manifesto/eyes/reel/room/gates/footer
  sections keeps raster work local while scrolling a 12k px document.
- The SPA fallback returns HTTP 404 with the shell body for unknown first
  segments (unknown pages are a real 404 for crawlers; deep linkable routes
  stay 200). Robots + sitemap routes added to `argus/server/app.py`.
- Two-accent palette is a documented concept exception (the record's warm/cool
  phase duality, colors taken from the product's own SST legend).
- Known noise in shoot reports: the nav pass may record two aborted
  /sst/frame-*.png requests (the ops room's globe starts fetching when the
  transition pass clicks into /app, then navigates back). Not console errors.
- Back/forward into the landing re-runs the engine via `rewake()` (boot is
  once-per-page-load by design); the shoot's d-92 frame catches the re-reveal
  mid-flight, verified complete ±300 ms afterwards.

## Pass 2-3 additions (same day)

- Landing ↔ ops room links are SPA now (`links.ts` click interceptor): the
  curtain scans in, the router swaps, and history-back returns through
  `rewake()` — which hides the remounted loader, adds `lp-rewake`, and
  force-finishes (progress(1)) any parked reveal tween so nothing sits below
  its mask. d-92 verified complete at +150 ms.
- One Tab press after load force-finishes pending reveals
  (`installKeyboardReveals`): keyboard walkers who tab past the fold always
  find visible, focusable links (walk now reaches the footer CTA and repo).
- The finale is never mask-gated: statement/actions are DOM-visible on
  approach (the reveal-late voids in d-06/d-07 are gone); the manifesto's air
  was tightened so the descent pins almost immediately.
- Play overlay is scoped to the video box; caption lives outside it (m-04).
- Roll links: incoming copy `visibility:hidden` at rest (no letter-top leak on
  wrapped mobile nav); aria-hidden second spans are report-string artifacts,
  actual accessible names verified via axe.
- Deliberate content boundary (documented for critics who asked for satellite
  raster): no earth imagery pasted onto the page on purpose — the record line,
  the globe wireframe and the reel are the visuals; the /sst frame aborts in
  reports are the ops room's globe fetches cut mid-flight by the router swap.
