// Page transitions for the landing → ops room handoff. Authored look: "a pass
// completes" — the ground panel wipes up with a 1 px cyan leading edge (the
// scanline). The leave runs while React Router swaps to /app.
import { gsap } from "gsap";
import { ease, prefersReducedMotion } from "./env";

export type Transition = {
  leave: (curtain: HTMLElement) => Promise<unknown> | gsap.core.Animation;
  enter: (curtain: HTMLElement) => Promise<unknown> | gsap.core.Animation;
};

let current: Transition = {
  leave: (c) =>
    gsap
      .timeline()
      .set(c, { autoAlpha: 1 })
      .fromTo(
        c.querySelector(".lp-curtain__panel"),
        { yPercent: 100 },
        { yPercent: 0, duration: 0.8, ease: ease.inOut },
      ),
  enter: (c) =>
    gsap
      .timeline()
      .to(c.querySelector(".lp-curtain__panel"), {
        yPercent: -100,
        duration: 0.9,
        ease: ease.inOut,
      })
      .set(c, { autoAlpha: 0 }),
};

const reduced: Transition = {
  leave: (c) =>
    gsap
      .timeline()
      .set(c, { autoAlpha: 1 })
      .fromTo(c, { opacity: 0 }, { opacity: 1, duration: 0.2 }),
  enter: (c) => gsap.to(c, { autoAlpha: 0, duration: 0.2 }),
};

export const setTransition = (t: Transition) => {
  current = t;
};

const pick = () => (prefersReducedMotion() ? reduced : current);
const curtain = () => document.getElementById("lp-curtain") as HTMLElement | null;

// The curtain element lives in the landing's DOM. From any other surface
// (the ops room) there is nothing to cover: leave/enter are no-ops.
export const playLeave = () => {
  const c = curtain();
  return c ? Promise.resolve(pick().leave(c)) : Promise.resolve();
};
export const playEnter = () => {
  const c = curtain();
  return c ? Promise.resolve(pick().enter(c)) : Promise.resolve();
};
