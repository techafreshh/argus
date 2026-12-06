// Global motion setup for the landing: authored transition, authored loader
// exit, the driver, the globe, the idle inputs and the pointer micro-treatment
// (scan-fill from the pointer's side, per the concept's "a pass completes").
import { gsap } from "gsap";
import {
  onPage,
  onScroll,
  setLoaderExit,
  setTransition,
  ease,
  isTouch,
  prefersReducedMotion,
} from "../engine";
import { startDriver, startDriverIdle, subscribe } from "./driver";
import { createGlobe, type Globe } from "./globe";
import { installRouteLinks } from "../links";
import { installKeyboardReveals } from "../engine/reveal";

let globe: Globe | null = null;

/** Registered once, from the landing's boot setup. */
export function setupMotion() {
  const scan = (el: HTMLElement) =>
    gsap
      .timeline()
      .to(el.querySelectorAll("[data-lp-out]"), {
        yPercent: -110,
        duration: 0.45,
        ease: ease.inOut,
        stagger: 0.04,
      })
      .to(
        el,
        {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: 0.8,
          ease: ease.inOut,
        },
        "-=0.2",
      );

  // Loader → hero handoff: the date counter's last frame ("2025-12") is the
  // record's live end, which is exactly where the hero marker sits.
  setLoaderExit(scan);

  // The pass completes: the curtain wipes up with its 1 px cyan leading edge.
  setTransition({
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
  });

  installRouteLinks();
  installKeyboardReveals();
  startDriver();
  startDriverIdle();

  // Attach the globe to its mount and to the driver (subscribe replays the
  // current state, so the globe starts at the live end of the record).
  onPage(() => {
    const host = document.querySelector<HTMLElement>("[data-lp-globe]");
    if (host) globe = createGlobe(host);
    const off = subscribe((s) => globe?.setDriver(s));
    return () => {
      off();
      globe?.dispose();
      globe = null;
    };
  });

  // Scan-fill CTAs: the fill sweeps from the side the pointer entered.
  if (!isTouch() && !prefersReducedMotion()) {
    onPage(() => {
      const off: (() => void)[] = [];
      document.querySelectorAll<HTMLElement>("[data-scan]").forEach((btn) => {
        const fill = btn.querySelector<HTMLElement>(".lp-scan__fill");
        if (!fill) return;
        const at = (e: PointerEvent) => {
          const r = btn.getBoundingClientRect();
          const left = e.clientX < r.left + r.width / 2;
          return left ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)";
        };
        let entered = false;
        const enter = (e: PointerEvent) => {
          const origin = at(e);
          if (!entered) gsap.set(fill, { clipPath: origin });
          entered = true;
          gsap.to(fill, {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.55,
            ease: ease.soft,
            overwrite: true,
          });
        };
        const leave = (e: PointerEvent) => {
          gsap.to(fill, {
            clipPath: at(e),
            duration: 0.45,
            ease: ease.soft,
            overwrite: true,
            onComplete: () => {
              entered = false;
            },
          });
        };
        btn.addEventListener("pointerenter", enter);
        btn.addEventListener("pointerleave", leave);
        off.push(() => {
          btn.removeEventListener("pointerenter", enter);
          btn.removeEventListener("pointerleave", leave);
        });
      });
      return () => off.forEach((f) => f());
    });
  }

  // Corner telemetry: bottom corners step aside while scrolling down.
  let lastY = 0;
  onScroll(({ y }) => {
    if (Math.abs(y - lastY) < 4) return;
    // scrolling down: the corner frame steps aside; up: it returns
    const away = y > 120 && y > lastY;
    const el = document.documentElement;
    if (el.classList.contains("lp-frame-away") !== away)
      el.classList.toggle("lp-frame-away", away);
    lastY = y;
  });
}
