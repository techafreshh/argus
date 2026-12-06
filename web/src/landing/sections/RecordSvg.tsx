// The record line as a React component: a neutral hairline plus phase-colored
// runs, with the draw clip and marker wired to the driver. Both the hero
// mini-map and the descent stage render through this, so every line on the
// page is the same data.
import { useEffect, useMemo, useRef } from "react";
import { buildRecordLine } from "../record-svg";
import { subscribe } from "../motion/driver";

export default function RecordSvg({
  width,
  height,
  pad,
  marker = true,
  className = "",
  testId,
}: {
  width: number;
  height: number;
  pad?: { top?: number; bottom?: number; left?: number; right?: number };
  marker?: boolean;
  className?: string;
  testId?: string;
}) {
  const line = useMemo(
    () =>
      buildRecordLine(width, height, {
        top: pad?.top ?? 0.12,
        bottom: pad?.bottom ?? 0.12,
        left: pad?.left ?? 0,
        right: pad?.right ?? 0,
      }),
    [width, height, pad?.top, pad?.bottom, pad?.left, pad?.right],
  );
  const clipRef = useRef<SVGRectElement>(null);
  const markRef = useRef<SVGCircleElement>(null);
  const haloRef = useRef<SVGCircleElement>(null);
  const id = useMemo(() => `lp-rec-${Math.random().toString(36).slice(2, 8)}`, []);

  useEffect(
    () =>
      subscribe((s) => {
        const x = line.x(s.i);
        const p = line.point(s.i);
        clipRef.current?.setAttribute("width", String(Math.max(0, x)));
        markRef.current?.setAttribute("cx", p.x.toFixed(2));
        markRef.current?.setAttribute("cy", p.y.toFixed(2));
        haloRef.current?.setAttribute("cx", p.x.toFixed(2));
        haloRef.current?.setAttribute("cy", p.y.toFixed(2));
        haloRef.current?.setAttribute(
          "fill",
          s.phase === "warm" ? "var(--lp-warm)" : s.phase === "cool" ? "var(--lp-cool)" : "var(--lp-ink-dim)",
        );
        markRef.current?.setAttribute(
          "fill",
          s.phase === "warm" ? "var(--lp-warm)" : s.phase === "cool" ? "var(--lp-cool)" : "var(--lp-ink)",
        );
      }),
    [line],
  );

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`lp-rec ${className}`}
      aria-hidden="true"
      focusable="false"
      data-testid={testId}
      preserveAspectRatio="none"
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect ref={clipRef} x="0" y="0" width={width} height={height} />
        </clipPath>
        <linearGradient id={`${id}-scan`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--lp-cool)" stopOpacity="0" />
          <stop offset="0.75" stopColor="var(--lp-cool)" stopOpacity="0.4" />
          <stop offset="1" stopColor="var(--lp-cool)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="lp-rec__base" d={line.baseD} vectorEffect="non-scaling-stroke" />
      <g clipPath={`url(#${id}-clip)`}>
        <rect className="lp-rec__scan" x="0" y="0" width="60" height={height} fill={`url(#${id}-scan)`} />
        {line.runs.map((r, i) => (
          <path
            key={i}
            className={`lp-rec__run lp-rec__run--${r.phase}`}
            d={r.d}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      {marker && (
        <>
          <circle ref={haloRef} className="lp-rec__halo" r="7" />
          <circle ref={markRef} className="lp-rec__marker" r="3" />
        </>
      )}
    </svg>
  );
}
