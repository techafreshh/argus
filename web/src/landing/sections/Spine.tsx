// The spine: the whole record compressed into a fixed rail at the left grid
// edge. The marker rides it as the driver moves through the record (rewinding
// through the descent, replaying forward toward the finale). Desktop only;
// there is a NOW tick at the live end. Hidden on touch layouts.
import { useEffect, useMemo, useRef } from "react";
import { ONI, LIMITS } from "../record";
import { subscribe } from "../motion/driver";

export default function Spine() {
  const markRef = useRef<SVGCircleElement>(null);
  const clipRef = useRef<SVGRectElement>(null);

  const geo = useMemo(() => {
    const W = 26;
    const H = 1000; // viewBox units; the CSS stretches to 100vh
    const x = (oni: number) => {
      const t = (oni - LIMITS.min) / (LIMITS.max - LIMITS.min);
      return W / 2 + (t - 0.5) * (W - 6);
    };
    let d = "";
    ONI.forEach((r, i) => {
      d += `${i === 0 ? "M" : "L"}${x(r.oni).toFixed(2)},${((i / (ONI.length - 1)) * H).toFixed(2)}`;
    });
    return { d, W, H, x };
  }, []);

  useEffect(
    () =>
      subscribe((s) => {
        if (!matchMedia("(min-width: 1024px)").matches) return; // hidden on touch: no DOM churn
        const f = s.i / (ONI.length - 1);
        const y = f * geo.H;
        clipRef.current?.setAttribute("height", y.toFixed(2));
        const r = ONI[Math.min(ONI.length - 1, Math.max(0, Math.round(s.i)))];
        markRef.current?.setAttribute("cy", y.toFixed(2));
        markRef.current?.setAttribute("cx", geo.x(r.oni).toFixed(2));
        markRef.current?.setAttribute(
          "fill",
          s.phase === "warm" ? "var(--lp-warm)" : "var(--lp-cool)",
        );
      }),
    [geo],
  );

  return (
    <div className="lp-spine" aria-hidden="true">
      <svg viewBox={`0 0 ${geo.W} ${geo.H}`} preserveAspectRatio="none">
        <defs>
          <clipPath id="lp-spine-clip">
            <rect ref={clipRef} x="0" y="0" width={geo.W} height={geo.H} />
          </clipPath>
        </defs>
        <path className="lp-spine__base" d={geo.d} vectorEffect="non-scaling-stroke" />
        <g clipPath="url(#lp-spine-clip)">
          <path className="lp-spine__lit" d={geo.d} vectorEffect="non-scaling-stroke" />
        </g>
        <circle ref={markRef} className="lp-spine__mark" cx="13" cy={geo.H} r="2.6" />
        <line
          className="lp-spine__now"
          x1="0"
          y1={geo.H}
          x2={geo.W}
          y2={geo.H}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
 <span className="lp-spine__end lp-mono">NOW</span>
    </div>
  );
}
