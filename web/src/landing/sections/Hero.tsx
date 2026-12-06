// Hero: the poster claim over the record's live end. The intro draws the whole
// 528-month line while the loader date counter finishes on exactly the month
// the marker is sitting on (2025-12, -0.63 °C, La Niña). The graticule globe
// shares the driver.
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { onPage, prefersReducedMotion } from "../engine";
import { driverHold, setRecord, subscribe } from "../motion/driver";
import { ONI, NOW } from "../record";
import { content } from "../content";
import RecordSvg from "./RecordSvg";

function monthIndex(m: string): number {
  return Math.max(0, ONI.findIndex((r) => r.m === m));
}

function PhaseReadout() {
  const stamp = useRef<HTMLSpanElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  const [init, setInit] = useState({ m: ONI[ONI.length - 1].m, oni: NOW.oni });

  useEffect(
    () =>
      subscribe((s) => {
        const r = ONI[Math.min(ONI.length - 1, Math.max(0, Math.round(s.i)))];
        if (stamp.current && stamp.current.textContent !== r.m) {
          stamp.current.textContent = r.m;
        }
        const label = `${s.oni > 0 ? "+" : s.oni < 0 ? "\u2212" : ""}${Math.abs(s.oni).toFixed(2)} °C`;
        if (value.current && value.current.textContent !== label) {
          value.current.textContent = label;
        }
      }),
    [],
  );

  return (
    <span className="lp-readout" data-testid="record-readout">
      <span className="lp-readout__stamp" ref={stamp}>
        {init.m}
      </span>
      <span className="lp-readout__value" ref={value}>
        {init.oni.toFixed(2)} °C
      </span>
    </span>
  );
}

export default function Hero() {
  const drew = useRef(false);
  useEffect(() => {
    // The intro: time runs forward once, 1982 → now, then the marker rests on
    // the live month. Reduced motion skips straight to the end.
    const off = onPage(({ intro }) => {
      if (prefersReducedMotion()) {
        setRecord(ONI.length - 1);
        return;
      }
      if (drew.current) return;
      drew.current = true;
      const o = { i: 0 };
      driverHold(true);
      const tween = gsap.to(o, {
        i: ONI.length - 1,
        duration: 2,
        ease: "power2.inOut",
        onUpdate: () => setRecord(o.i),
        onComplete: () => driverHold(false),
      });
      intro.add(() => tween.play(), 0.1);
      intro.add(
        gsap.fromTo(
          ".lp-hero__meta [data-hero-fade]",
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08 },
        ),
        0.5,
      );
    });
    return off;
  }, []);

  return (
    <section className="lp-hero" data-record-from={ONI.length - 1} data-record-to={ONI.length - 1}>
      <div className="lp-hero__stage">
        <div className="lp-globe" data-lp-globe aria-hidden="true">
          {/* static fallback: a graticule circle, visible when WebGL is off */}
          <svg className="lp-globe__static" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" className="lp-globe__s-line" />
            <ellipse cx="50" cy="50" rx="46" ry="18" className="lp-globe__s-line" />
            <ellipse cx="50" cy="50" rx="18" ry="46" className="lp-globe__s-line" />
            <ellipse cx="50" cy="50" rx="46" ry="34" className="lp-globe__s-line" />
            <ellipse cx="50" cy="50" rx="34" ry="46" className="lp-globe__s-line" />
            <rect
              x="50"
              y="46.5"
              width="22"
              height="7"
              className="lp-globe__s-patch"
            />
          </svg>
        </div>

        <div className="lp-hero__copy">
          <h1 className="lp-hero__claim" data-split="lines" data-intro>
            {content.hero.claimLines.map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </h1>
          <p className="lp-hero__support" data-split="lines" data-intro data-delay="0.15">
            {content.hero.support}
          </p>

          <div className="lp-hero__meta">
            <span data-hero-fade className="lp-live">
              {content.hero.phase}
            </span>
            <span data-hero-fade className="lp-hero__metaitem">
              {content.hero.state}
            </span>
            <span data-hero-fade className="lp-hero__metaitem lp-mono">
              {content.hero.meta}
            </span>
          </div>

          <div className="lp-hero__cta" data-hero-fade data-hero-last>
            <a className="lp-cta" data-scan href="/app">
              <span className="lp-scan__fill" aria-hidden="true" />
              <span className="lp-cta__label">{content.hero.cta}</span>
            </a>
            <a className="lp-roll lp-hero__reel" href="#reel">
              <span>{content.hero.reel} ↓</span>
              <span aria-hidden="true">{content.hero.reel} ↓</span>
            </a>
          </div>
        </div>

        <div className="lp-hero__record">
          <RecordSvg width={1000} height={120} />
          <div className="lp-hero__recordrow">
            <PhaseReadout />
            <span className="lp-mono lp-hero__agreement">
              {NOW.agreement.toFixed(1)} % 40-YR PHASE AGREEMENT · {NOW.months} MONTHS
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
