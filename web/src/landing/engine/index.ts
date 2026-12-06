// Engine core, scoped to the landing surface. The React adapter (react.ts)
// calls:
//   boot(setup)     once, on landing mount: setup → loader → page init → intro
//   leave()         covers the screen (run while React Router swaps to /app)
//   cleanup()       reverts every tween, ScrollTrigger and split; disposes scroll
// No WebGL stage here: the graticule globe owns its own small canvas (globe.ts).
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  initScroll,
  resetScroll,
  startScroll,
  stopScroll,
  disposeScroll,
} from "./scroll";
import { initReveals } from "./reveal";
import { initMagnetic } from "./interactions";
import { runLoader } from "./loader";
import { playLeave } from "./transition";
import { prefersReducedMotion } from "./env";

export {
  onScroll,
  scrollState,
  scrollToTarget,
  stopScroll,
  startScroll,
  disposeScroll,
} from "./scroll";
export { setTransition, playLeave } from "./transition";
export { setLoaderExit } from "./loader";
export { ease, isTouch, isMobile, prefersReducedMotion } from "./env";

export type PageFn = (page: {
  intro: gsap.core.Timeline;
  path: string;
}) => void | (() => void);
const pageFns = new Set<PageFn>();
const cleanups: (() => void)[] = [];
let ctx: gsap.Context | null = null;
let intro: gsap.core.Timeline | null = null;
let ready = false;
let booted = false;

/** Run fn on the landing load, inside a gsap.context. Returns an unsubscribe. */
export function onPage(fn: PageFn) {
  pageFns.add(fn);
  if (ready) runPageFn(fn);
  return () => {
    pageFns.delete(fn);
  };
}

function runPageFn(fn: PageFn) {
  ctx?.add(() => {
    const c = fn({ intro: intro!, path: location.pathname });
    if (typeof c === "function") cleanups.push(c);
  });
}

function syncFlags() {
  document.documentElement.classList.add("lp-js");
  document.documentElement.classList.toggle("lp-motion", !prefersReducedMotion());
}

function initPage() {
  syncFlags();
  ctx = gsap.context(() => {
    intro = initReveals(document);
    initMagnetic(document);
  });
  ready = true;
  pageFns.forEach(runPageFn);
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

/** First (and only) load of the landing. */
export async function boot(setup?: () => void) {
  if (booted) return;
  booted = true;
  syncFlags();
  initScroll();
  setup?.();
  stopScroll();
  initPage();
  await runLoader();
  startScroll();
  intro?.play();
}

/** Re-enter after a cleanup (SPA back/forward to the landing): page fns and
 * setup persist, so only scroll, page init and the intro need to happen again. */
export function rewake() {
  if (!booted || ready) return;
  document.documentElement.classList.add("lp-rewake", "lp-loaded"); // settled content, no intro replay
  const loader = document.getElementById("lp-loader");
  if (loader) loader.hidden = true; // the remounted node must never cover the page
  initScroll();
  resetScroll();
  initPage();
  startScroll();
  intro?.progress(1); // force-finish intro tweens: no line stays below its mask
}

/** Cover the screen (the router fetch runs in parallel). */
export async function leave() {
  stopScroll();
  await playLeave();
}

/** Revert every tween, ScrollTrigger and split; hand scrolling back to the app. */
export function cleanup() {
  if (!ready) return;
  ready = false;
  cleanups.splice(0).forEach((c) => c());
  ctx?.revert();
  ctx = null;
  disposeScroll();
}
