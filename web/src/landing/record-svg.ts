// Build the record line as SVG: one neutral hairline plus phase-colored
// segments (cyan cool runs, amber warm runs, dim neutral). Everything that
// draws the ONI record — the hero mini-map, the spine, the descent stage —
// goes through here so the line is always the same data.
import { ONI, LIMITS, phaseOf } from "./record";

export type RecordLine = {
  width: number;
  height: number;
  /** Flat polyline through every month (for the neutral base path). */
  baseD: string;
  /** One d-string per contiguous same-phase run, keyed by phase. */
  runs: { d: string; phase: "warm" | "cool" | "neutral" }[];
  /** SVG x/y of month index i. */
  point: (i: number) => { x: number; y: number };
  x: (i: number) => number;
};

export function buildRecordLine(
  width: number,
  height: number,
  pad = { top: 0.08, bottom: 0.08, left: 0, right: 0 },
): RecordLine {
  const innerH = height * (1 - pad.top - pad.bottom);
  const w = width - pad.left - pad.right;
  const x = (i: number) =>
    pad.left + (i / (ONI.length - 1)) * w;
  const y = (oni: number) =>
    pad.top +
    innerH * (1 - (oni - LIMITS.min) / (LIMITS.max - LIMITS.min));

  const baseD =
    ONI.map((r, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(2)},${y(r.oni).toFixed(2)}`).join("");

  const runs: RecordLine["runs"] = [];
  let start = 0;
  let phase = phaseOf(ONI[0].oni);
  const flush = (end: number) => {
    let d = "";
    for (let i = start; i <= end; i++) {
      d += `${i === start ? "M" : "L"}${x(i).toFixed(2)},${y(ONI[i].oni).toFixed(2)}`;
    }
    runs.push({ d, phase });
  };
  for (let i = 1; i < ONI.length; i++) {
    const p = phaseOf(ONI[i].oni);
    if (p !== phase) {
      flush(i - 1);
      // one connecting point so runs stay visually continuous
      start = i - 1 > start ? i - 1 : i;
      phase = p;
    }
  }
  flush(ONI.length - 1);

  return {
    width,
    height,
    baseD,
    runs,
    point: (i: number) => {
      const idx = Number.isFinite(i)
        ? Math.max(0, Math.min(ONI.length - 1, i))
        : ONI.length - 1;
      return { x: x(idx), y: y(ONI[Math.round(idx)].oni) };
    },
    x,
  };
}
