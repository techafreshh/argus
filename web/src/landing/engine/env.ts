// Landing motion engine, ported from the /awwwards engine reference and
// scoped to the landing route: the ops room keeps native scrolling, so the
// landing owns boot + cleanup and destroys Lenis when it unmounts.

export const prefersReducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isTouch = () =>
  matchMedia("(hover: none), (pointer: coarse)").matches;
export const isMobile = () => matchMedia("(max-width: 767px)").matches;

// Shared easing vocabulary. These names everywhere; no per-component curves.
export const ease = {
  out: "expo.out", // default entrance
  inOut: "expo.inOut", // curtains, page transitions
  soft: "power3.out", // small UI
  lock: "back.out(1.4)", // reserved: the record marker's locking overshoot
} as const;
