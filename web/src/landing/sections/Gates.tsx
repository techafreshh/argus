// The gates: four real facts in tabular numerals, counting up on reveal.
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ease, prefersReducedMotion } from "../engine";
import { content } from "../content";

gsap.registerPlugin(ScrollTrigger);

function Fact({
  value,
  format,
  label,
  text,
}: {
  value: number;
  format: string;
  label: string;
  text: string;
}) {
  const num = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !num.current) return;
    const decimals = format === "fixed2" ? 2 : 0;
    const o = { v: 0 };
    const tw = gsap.to(o, {
      v: value,
      duration: 1.6,
      ease: ease.out,
      scrollTrigger: { trigger: num.current, start: "top 85%", once: true },
      onUpdate: () => {
        if (num.current) num.current.textContent = o.v.toFixed(decimals);
      },
    });
    return () => {
      tw.scrollTrigger?.kill();
      tw.kill();
    };
  }, [value, format]);

  const shown = format === "fixed2" ? value.toFixed(2) : String(value);
  return (
    <div className="lp-fact">
      <span className="lp-fact__num" data-testid={`fact-${label}`}>
        <span ref={num}>{shown}</span>
        {format === "percent" && <span className="lp-fact__unit"> %</span>}
      </span>
      <span className="lp-fact__label lp-mono">{label}</span>
      <p className="lp-fact__text">{text}</p>
    </div>
  );
}

export default function Gates() {
  return (
    <section
      className="lp-gates"
      data-record-from={523}
      data-record-to={527}
      aria-labelledby="lp-gates-title"
    >
      <p className="lp-kicker" data-reveal="fade">
        {content.gates.kicker}
      </p>
      <h2 id="lp-gates-title" className="lp-section__title" data-split="lines">
        {content.gates.statement}
      </h2>
      <div className="lp-gates__grid">
        {content.gates.facts.map((f) => (
          <Fact key={f.label} {...f} />
        ))}
      </div>
      <p className="lp-gates__foot lp-mono" data-reveal="fade" data-reveal-start="96">
        {content.gates.foot}
      </p>
    </section>
  );
}
