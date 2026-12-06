// The descent (signature): 260vh of scroll runs the record backward, from the
// live moment to 1982. A sticky stage carries the line large; stations lock
// into focus as the marker passes. Reduced motion: the stations render as a
// plain stacked list with the line fully drawn.
import { useEffect, useRef, useState } from "react";
import { subscribe } from "../motion/driver";
import { ONI } from "../record";
import { content } from "../content";
import RecordSvg from "./RecordSvg";

function activeStation(i: number): number {
  const idx = i / (ONI.length - 1);
  let best = 0;
  let dist = Infinity;
  content.descent.stations.forEach((s, k) => {
    const d = Math.abs(s.from - idx);
    if (d < dist) {
      dist = d;
      best = k;
    }
  });
  // only "active" when close enough that the big type deserves to lock
  return dist < 0.09 ? best : -1;
}

export default function Descent() {
  const [active, setActive] = useState(-1);
  const yearRef = useRef<HTMLSpanElement>(null);
  const oniRef = useRef<HTMLSpanElement>(null);
  const phaseRef = useRef<HTMLSpanElement>(null);
  const [end, setEnd] = useState(false);

  useEffect(
    () =>
      subscribe((s) => {
        const k = activeStation(s.i);
        setActive((prev) => (prev === k ? prev : k));
        setEnd((prev) => {
          const next = s.i < ONI.length * 0.02;
          return prev === next ? prev : next;
        });
        const r = ONI[Math.min(ONI.length - 1, Math.max(0, Math.round(s.i)))];
        if (yearRef.current && yearRef.current.textContent !== r.m.slice(0, 4))
          yearRef.current.textContent = r.m.slice(0, 4);
        if (oniRef.current)
          oniRef.current.textContent = `${s.oni > 0 ? "+" : s.oni < 0 ? "\u2212" : ""}${Math.abs(s.oni).toFixed(2)} °C`;
        if (phaseRef.current)
          phaseRef.current.textContent =
            s.phase === "warm"
              ? content.descent.warm
              : s.phase === "cool"
                ? content.descent.cool
                : "NEUTRAL";
      }),
    [],
  );

  return (
    <section
      id="descent"
      className="lp-descent"
      data-record-from={517}
      data-record-to={0}
      aria-labelledby="lp-descent-title"
    >
      <div className="lp-descent__stage">
        <div className="lp-descent__head">
          <p className="lp-kicker" id="lp-descent-title" data-reveal="fade">
            {content.descent.kicker}
          </p>
          <p className="lp-descent__hint lp-mono">{content.descent.hint}</p>
        </div>

        <div className="lp-descent__read">
          <span className="lp-descent__year" data-testid="descent-year">
            <span ref={yearRef}>2025</span>
          </span>
          <span className="lp-descent__phase lp-mono" ref={phaseRef}>
            COOL PHASE
          </span>
          <span className="lp-descent__oni lp-mono" ref={oniRef} data-testid="descent-oni">
            −0.60 °C
          </span>
        </div>

        <div className="lp-descent__line">
          <RecordSvg width={1200} height={260} pad={{ top: 0.06, bottom: 0.06 }} />
        </div>

        <ul className="lp-descent__stations">
          {content.descent.stations.map((s, k) => (
            <li
              key={s.year}
              className={k === active ? "is-active" : ""}
              data-testid={`station-${s.year}`}
            >
              <span className="lp-descent__syear lp-mono">{s.year}</span>
              <span className="lp-descent__stext">{s.text}</span>
            </li>
          ))}
        </ul>

        <p className={`lp-descent__end ${end ? "is-active" : ""}`}>
          {content.descent.end}
        </p>
      </div>
    </section>
  );
}
