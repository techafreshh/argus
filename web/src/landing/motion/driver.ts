// The driver: ONE variable — the record index (0..ONI.length-1, 0 = 1982-01)
// — fans out to every concept-bearing visual: the spine and the descent line
// (draw fraction + marker), the month stamp, the globe (rotation + phase
// patch) and the ambient phase tint. The ticker publishes `anchor + breath`
// every frame while motion is allowed; scroll only moves the anchor. Under
// reduced motion the ticker never starts and anchor changes publish directly.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onPage, onScroll, scrollState } from "../engine";
import { ONI, phaseOf } from "../record";

gsap.registerPlugin(ScrollTrigger);

export type DriverState = {
  /** Record index, 0 = 1982-01, may carry the idle breath. */
  i: number;
  /** Smoothed signed phase presence: -1 (cool) .. +1 (warm). */
  phaseBias: number;
  phase: "warm" | "cool" | "neutral";
  oni: number;
};

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const state: DriverState = {
  i: ONI.length - 1,
  phaseBias: -0.9,
  phase: "cool",
  oni: -0.6,
};
const subscribers = new Set<(s: DriverState) => void>();
let anchor = ONI.length - 1;
let published = -1;

export const subscribe = (fn: (s: DriverState) => void) => {
  fn({ ...state });
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
};

function publish(force = false) {
  if (!force && Math.abs(state.i - published) < 0.02) return;
  published = state.i;
  const s = { ...state };
  subscribers.forEach((fn) => fn(s));
}

function compute(i: number) {
  if (!Number.isFinite(i)) {
    // eslint-disable-next-line no-console
    console.warn("[driver] non-finite record index", new Error().stack);
    i = ONI.length - 1;
  }
  const clamped = Math.max(0, Math.min(ONI.length - 1, i));
  const r = ONI[Math.round(clamped)];
  state.i = clamped;
  state.oni = r.oni;
  state.phase = phaseOf(r.oni);
  const target =
    state.phase === "warm" ? 1 : state.phase === "cool" ? -1 : state.phaseBias * 0.94;
  state.phaseBias += (target - state.phaseBias) * 0.12;
}

/** Scroll (and the intro tween) move the anchor; nothing renders here. */
export function setRecord(i: number) {
  if (anchor !== i) {
    anchor = i;
    if (reduced()) {
      compute(i);
      publish(true);
    }
  }
}

/** While the hero intro draws the record, scroll must not fight the tween. */
let hold = false;
export const driverHold = (v: boolean) => {
  hold = v;
};

// The globe registers itself here to avoid a driver → globe import cycle.
let globeHook: (s: DriverState) => void = () => {};
export const onDriverGlobe = (fn: (s: DriverState) => void) => {
  globeHook = fn;
};

/** Idle breath: ±0.6 months around the anchor, 4.5 s period, main clock only. */
let breatheHeld = -1;
export function startDriverIdle() {
  if (reduced()) return;
  gsap.ticker.add((t) => {
    if (document.hidden || !document.documentElement.classList.contains("lp-loaded")) return;
    // mid-scroll the breath is invisible: hand the frame back to the raster
    if (Math.abs(scrollState().velocity) > 20) {
      if (breatheHeld !== anchor) {
        breatheHeld = anchor;
        compute(anchor);
        globeHook({ ...state });
        publish(true);
      }
      return;
    }
    breatheHeld = -1;
    compute(anchor + Math.sin(t * ((Math.PI * 2) / 4.5)) * 0.6);
    globeHook({ ...state });
    publish();
  });
}

/**
 * Wire the driver to page scroll. Sections declare their month windows in
 * markup: [data-record-from][data-record-to] on each section; between the two
 * trigger edges the driver interpolates that window.
 */
export function startDriver() {
  return onPage(() => {
    const els = [
      ...document.querySelectorAll<HTMLElement>("[data-record-from]"),
    ];
    const windows = els.map((el) => ({
      from: parseFloat(el.dataset.recordFrom || "0"),
      to: parseFloat(el.dataset.recordTo || "0"),
      st: ScrollTrigger.create({
        trigger: el,
        start: "top 55%",
        end: "bottom 45%",
      }),
    }));
    const off = onScroll(() => {
      if (hold) return;
      for (const w of windows) {
        const p = w.st.progress;
        if (w.st.isActive || (p > 0 && p < 1)) {
          setRecord(w.from + (w.to - w.from) * p);
          return;
        }
      }
      // outside every window: clamp to the nearest passed one
      let last = windows.length ? windows[windows.length - 1].to : ONI.length - 1;
      for (const w of windows) if (w.st.progress >= 1) last = w.to;
      setRecord(last);
    });
    setRecord(ONI.length - 1);
    if (reduced()) {
      compute(ONI.length - 1);
      publish(true);
    }
    return () => {
      off();
    };
  });
}
