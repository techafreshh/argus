// First-load sequence: progress follows REAL work (fonts + critical images),
// floor 1.1 s so it reads as designed, cap 2.6 s. Authored look: the counter
// sweeps the record's dates 1982-01 → 2025-12 while the markerset loads — the
// descent begins before the scroll does.
import { gsap } from "gsap";
import { ease, prefersReducedMotion } from "./env";
import { ONI, formatMonth } from "../record";

let exit: ((root: HTMLElement) => gsap.core.Timeline) | null = null;
/** Replace the exit choreography (the loader → hero handoff). */
export const setLoaderExit = (
  fn: (root: HTMLElement) => gsap.core.Timeline,
) => {
  exit = fn;
};

const MIN = 0.9; // seconds: long enough to read as a designed moment
const MAX = 2.6; // seconds: a longer loader is a usability problem

function criticalAssets(): Promise<unknown>[] {
  const imgs = [
    ...document.querySelectorAll<HTMLImageElement>(
      "img[data-critical], [data-intro] img",
    ),
  ];
  return [
    document.fonts.ready,
    ...imgs.map((i) =>
      i.complete ? Promise.resolve() : i.decode().catch(() => {}),
    ),
  ];
}

export async function runLoader(): Promise<void> {
  const root = document.getElementById("lp-loader");
  if (!root) return;
  if (prefersReducedMotion()) {
    await Promise.race([Promise.all(criticalAssets()), wait(MAX)]);
    await gsap.to(root, { autoAlpha: 0, duration: 0.3 });
    return finish(root);
  }
  const count = root.querySelector<HTMLElement>("[data-lp-count]");
  const bar = root.querySelector<HTMLElement>("[data-lp-bar]");
  const tasks = criticalAssets();
  let done = 0;
  const shown = { v: 0 };
  const target = { v: 0 };
  tasks.forEach((t) =>
    t.then(() => {
      done++;
      target.v = (done / tasks.length) * 100;
    }),
  );
  const start = performance.now();

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = (performance.now() - start) / 1000;
      const timeCap = Math.min(100, (elapsed / MIN) * 100); // never faster than MIN
      const goal = elapsed > MAX ? 100 : Math.min(target.v, timeCap);
      shown.v += (goal - shown.v) * 0.12;
      if (goal === 100 && shown.v > 99.5) shown.v = 100;
      // p 0→100 sweeps the record itself: the date counter walks 528 months.
      if (count)
        count.textContent = formatMonth(
          ONI[Math.min(ONI.length - 1, Math.floor((shown.v / 100) * (ONI.length - 1)))].m,
        );
      if (bar) bar.style.transform = `scaleX(${shown.v / 100})`;
      if (shown.v === 100) {
        gsap.ticker.remove(tick);
        resolve();
      }
    };
    gsap.ticker.add(tick);
  });

  if (exit) {
    await exit(root);
    return finish(root);
  }
  await gsap
    .timeline()
    .to(root.querySelectorAll("[data-lp-out]"), {
      yPercent: -110,
      duration: 0.7,
      ease: ease.inOut,
      stagger: 0.05,
    })
    .to(
      root,
      { clipPath: "inset(0% 0% 100% 0%)", duration: 1, ease: ease.inOut },
      "-=0.35",
    );
  finish(root);
}

// Hidden rather than removed: React owns this node while the landing is mounted.
function finish(root: HTMLElement) {
  root.hidden = true;
  document.documentElement.classList.add("lp-loaded");
}

const wait = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
