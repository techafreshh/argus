// Every visible string on the landing. Real numbers only: the ONI record is
// generated from fixtures/noaa_oni.csv (NOAA CPC ONI v5 + OISST); NOW values
// come from the deployed system's own computation (El Vigía, 2025-12 window);
// the Punjab story is told as a replay, which is what it is.

export const content = {
  name: "ARGUS",
  url: "https://argus.techa.pro",
  repo: "https://github.com/techafreshh/argus",
  tagline: "Ask the Earth anything.",

  hero: {
    claimLines: ["Ask the Earth", "anything."],
    support:
      "An autonomous analyst in orbit. It plans its own satellite passes, measures the ocean and the land itself, and files graded briefs with a receipt on every claim.",
    meta: "NIÑO3.4 −0.63 °C OWN · −0.60 °C NOAA OFFICIAL · AGREEMENT 97.0 %",
    phase: "EL VIGÍA · LIVE",
    state: "La Niña · Weak · Cooling",
    descend: "descend",
    cta: "Open the ops room",
    reel: "Watch the 44 second replay",
  },

  manifesto: {
    kicker: "THE PRINCIPLE",
    statement: "Don\u2019t read the headline. Measure the planet.",
    body: "Most of what the world knows about a flood, a drought or a fire season arrived after the fact, in words. ARGUS was built for the other direction: compute the index, check it against the official record, and only then say anything.",
    declared: {
      stamp: "DECLARED · AUG 26",
      text: "A third of Pakistan under water. The world finds out when it floods.",
    },
    measured: {
      stamp: "MEASURED · WEEKS EARLIER",
      text: "Replayed in the ARGUS archive from Sentinel-1 surface water and rainfall grids, week by week. The signal was there while the news was not.",
    },
  },

  descent: {
    kicker: "THE RECORD · 1982 → NOW",
    hint: "SCROLL · TIME RUNS BACKWARD",
    warm: "WARM PHASE",
    cool: "COOL PHASE",
    stations: [
      {
        from: 0.86,
        year: "2023",
        oni: "+2.0",
        text: "The most recent El Niño. ARGUS called its phase from its own OISST pipeline, then checked NOAA before shipping a word.",
      },
      {
        from: 0.68,
        year: "2015",
        oni: "+2.3",
        text: "The repeat everyone misread. Today the analog engine reads 1984, 2019 and 2013 as the closest kin of the current ocean state.",
      },
      {
        from: 0.5,
        year: "1997",
        oni: "+2.4",
        text: "The century\u2019s strongest peak. Precision over recall: a miss logged honestly beats a false alarm. The false-positive probes enforce it.",
      },
      {
        from: 0.04,
        year: "1982",
        oni: "+2.1",
        text: "The record begins. 528 months, recomputed end to end in ARGUS\u2019 own pipeline from NOAA OISST v2.1.",
      },
    ],
    end: "now the instrument runs on its own",
  },

  eyes: {
    kicker: "THE EYES",
    intro:
      "One spine, many eyes. A second eye is the proof that the design generalizes.",
    rows: [
      {
        no: "01",
        name: "EL VIGÍA",
        role: "ENSO WATCHMAN · NIÑO3.4 170°W-120°W",
        status: "LIVE",
        detail:
          "Computes the Oceanic Niño Index from OISST daily grids, validates against the NOAA CPC table before any phase claim, and reconfigures its sub-watchers by phase. Today: flood watch on southern Africa, rain watch on the west Pacific.",
      },
      {
        no: "02",
        name: "FIRELINE",
        role: "AFRICAN FIRE REGIMES · 20 YR BASELINE",
        status: "LIVE",
        detail:
          "Twenty-year MODIS burned-area baselines per region. Anomaly is a percentile against its own baseline, correlated with FIRMS active fire counts before a community-path warning is drafted.",
      },
      {
        no: "03",
        name: "GHOST FLEET",
        role: "DARK VESSELS · GULF OF GUINEA",
        status: "NEXT",
        detail:
          "SAR against AIS correlation for vessels that stopped transmitting. Designed, not yet watching.",
      },
      {
        no: "04",
        name: "HARMATTAN",
        role: "BODÉLÉ DUST → SOLAR LOSS",
        status: "NEXT",
        detail:
          "Dust arrival cards with a solar-loss number attached, for the desks that plan around the sky. Designed, not yet watching.",
      },
    ],
  },

  reel: {
    kicker: "REEL 01 · PUNJAB 2022 · 44 S",
    caption:
      "The world found out on August 26. The water was measurable. Weeks earlier.",
    play: "Play the replay",
    note: "Voice-over by ARGUS\u2019 film pipeline. Everything shown computes from archived passes.",
  },

  room: {
    kicker: "THE ROOM",
    statement: "It is not a mockup. You can walk in.",
    body: "The control room is live at argus.techa.pro. Watches, receipts, approvals and the analog engine are running on the deployed instance right now.",
    captures: [
      {
        src: "/room/globe.jpg",
        alt: "Live ops room globe page: 61 queued alerts, own ONI -0.63 against NOAA official -0.60, 97.0 percent agreement",
        caption: "61 QUEUED · DECIDABLE IN PLACE",
      },
      {
        src: "/room/alerts.jpg",
        alt: "Alert feed with approve and reject buttons, receipt ids and z-scores",
        caption: "AMBIGUITY NEVER SHIPS AS A HEDGE",
      },
      {
        src: "/room/receipts.jpg",
        alt: "Receipts trail listing tool calls with sources, parameters and data hashes",
        caption: "PARAMS · SOURCE URL · DATA HASH · TOKENS",
      },
    ],
  },

  gates: {
    kicker: "THE GATES",
    statement: "Correctness against ground truth. Not vibes.",
    facts: [
      {
        value: 0.99,
        format: "fixed2",
        label: "CORRELATION",
        text: "Own ONI against the official NOAA series across the whole record.",
      },
      {
        value: 95,
        format: "percent",
        label: "PHASE AGREEMENT",
        text: "The bar for shipping a phase claim. The live system runs at 97.0 %.",
      },
      {
        value: 85,
        format: "percent",
        label: "CONFIDENCE FLOOR",
        text: "Below it, an ambiguity card. Never a hedged alert.",
      },
      {
        value: 0,
        format: "count",
        label: "FABRICATED ANSWERS",
        text: "Out-of-catalog questions get honest missing-data receipts. Enforced by construction.",
      },
    ],
    foot: "RUN THEM: pytest -q · POST /api/eval/run",
  },

  footer: {
    statement: "It is still measuring.",
    cta: "Open the ops room",
    repo: "Read the repo",
    colophon:
      "Set in Archivo and IBM Plex. Record: NOAA OISST v2.1 and CPC ONI v5, 528 months. Reel: ARGUS\u2019 own, Punjab 2022. Built for the Meta Global AI Developer Hackathon.",
  },

  notFound: {
    title: "No pass scheduled at this depth.",
    text: "The record has 528 months and none of them is at this address.",
    back: "Back to the surface",
  },
} as const;
