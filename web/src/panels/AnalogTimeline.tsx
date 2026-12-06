import { useMemo } from "react";
import { useEnso } from "../shell/enso-context";
import { ONI } from "../landing/data/oni";
import type { EnsoAnalog } from "../api";
import { formatDecimal } from "@/lib/format";

const WIDTH = 1000;
const HEIGHT = 190;
const PAD = { top: 14, right: 10, bottom: 26, left: 10 };

const MONTH_INDEX = new Map(ONI.map((entry, index) => [entry.m, index]));
const VALUES = ONI.map((entry) => entry.oni);
const MIN = Math.min(-2.6, ...VALUES);
const MAX = Math.max(2.6, ...VALUES);
const YEAR_TICKS = ["1982", "1990", "2000", "2010", "2025"].flatMap((year) => {
	const index = ONI.findIndex((entry) => entry.m.startsWith(year));
	return index >= 0 ? [{ year, index }] : [];
});

function xAt(index: number): number {
  return PAD.left + (index / Math.max(1, ONI.length - 1)) * (WIDTH - PAD.left - PAD.right);
}

function yAt(value: number): number {
  const t = (value - MIN) / (MAX - MIN || 1);
  return PAD.top + (1 - t) * (HEIGHT - PAD.top - PAD.bottom);
}

function phaseOf(value: number): "warm" | "cool" | "neutral" {
  if (value >= 0.5) return "warm";
  if (value <= -0.5) return "cool";
  return "neutral";
}

function monthLabel(month: string | undefined): string {
  return month && month.length >= 7 ? month : "—";
}

/** The record line, split into phase-colored runs. */
function recordPaths() {
  const runs: Record<"warm" | "cool" | "neutral", string[]> = {
    warm: [],
    cool: [],
    neutral: [],
  };
  for (let index = 1; index < ONI.length; index += 1) {
    const category = phaseOf(ONI[index].oni);
    runs[category].push(
      `M${xAt(index - 1).toFixed(1)},${yAt(ONI[index - 1].oni).toFixed(1)}` +
        `L${xAt(index).toFixed(1)},${yAt(ONI[index].oni).toFixed(1)}`,
    );
  }
  return runs;
}

/** Change over the following 12 months for an analog (real record, not copy). */
function changeAfter(index: number | undefined): number | null {
  if (index === undefined) return null;
  const then = ONI[index];
  const later = ONI[index + 12];
  if (!then || !later) return null;
  return later.oni - then.oni;
}

function AnalogCard({ analog, rank }: { analog: EnsoAnalog; rank: number }) {
  const index = MONTH_INDEX.get(analog.month);
  const entry = index === undefined ? undefined : ONI[index];
  const later = index === undefined ? undefined : ONI[index + 12];
  const delta = changeAfter(index);
  const similarity = analog.similarity <= 1 ? analog.similarity * 100 : analog.similarity;
  const phase = entry ? phaseOf(entry.oni) : "neutral";

  return (
    <article
      className={`analog-card${rank === 1 ? " analog-card--top" : ""}`}
      data-testid={`analog-${analog.year || analog.month}`}
    >
      <header className="analog-card__head">
        <span className="analog-card__rank">{String(rank).padStart(2, "0")}</span>
        <span className="analog-card__month">{monthLabel(analog.month)}</span>
        <span className={`tag tag--${phase === "warm" ? "warn" : phase}`}>
          {phase === "warm" ? "El Niño" : phase === "cool" ? "La Niña" : "Neutral"}
        </span>
      </header>
      <div className="analog-card__score">
        <span className="stat-label">Similarity</span>
        <span className="analog-card__pct">{similarity.toFixed(1)}%</span>
        <span className="analog-track" aria-hidden="true">
          <span
            className="analog-bar"
            style={{ width: `${Math.max(3, Math.min(100, similarity))}%` }}
          />
        </span>
      </div>
      <dl className="analog-card__facts">
        <div>
          <dt>ONI then</dt>
          <dd>{entry ? `${formatDecimal(entry.oni, 2)} °C` : "—"}</dd>
        </div>
        <div>
          <dt>12 months later</dt>
          <dd>
            {later ? `${formatDecimal(later.oni, 2)} °C` : "—"}{" "}
            {delta !== null && (
              <span className={delta >= 0 ? "delta delta--up" : "delta delta--down"}>
                {delta >= 0 ? "+" : ""}
                {formatDecimal(delta, 2)}
              </span>
            )}
          </dd>
        </div>
      </dl>
    </article>
  );
}

/** The analog engine: today's ocean state against the closest historical
 * months, with the 44-year ONI record behind it and the real 12-month outcome. */
export default function AnalogTimeline() {
  const { enso, note } = useEnso();
  const analogs = useMemo(() => (enso?.analogs ?? []).slice(0, 3), [enso]);
  const paths = useMemo(recordPaths, []);
  const top = analogs[0];
  const currentOni = Number(enso?.oni);
  const last = ONI[ONI.length - 1];

  if (note) {
    return (
      <section aria-label="analog-timeline">
        <p className="note note--warn">{note}</p>
      </section>
    );
  }

  if (!enso) {
    return (
      <section aria-label="analog-timeline">
        <div className="skeleton skeleton--report" />
      </section>
    );
  }

  return (
    <section aria-label="analog-timeline" className="analog-page">
      <div className="analog-hero">
        <div>
          <p className="eyebrow">Analog engine · kNN over {ONI.length} monthly states</p>
          <h2>
            {top
              ? `≈ ${top.month} is the closest ocean state`
              : "No analogs computed yet"}
          </h2>
          <p className="analog-hero__body">
            A hand-built state vector — Niño3.4 anomaly, three-month trend, Niño4, ATL3 and
            the IOD — retrieves the nearest historical months from the record below. No
            embeddings; every match is explainable.
          </p>
        </div>
        <div className="analog-hero__now">
          <span className="stat-label">Now · {monthLabel(enso.month)}</span>
          <span className="stat-figure stat-figure--accent">
            {Number.isFinite(currentOni) ? `${formatDecimal(currentOni, 2)} °C` : "—"}
          </span>
          <span className="stat-sub">
            {enso.phase} · {enso.intensity} · {enso.trajectory}
          </span>
        </div>
      </div>

      <figure className="record-figure" aria-label="ONI record with analog markers">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="44-year Oceanic Niño Index record, 1982 to now, with the closest analog months marked"
        >
          <line
            x1={PAD.left}
            x2={WIDTH - PAD.right}
            y1={yAt(0)}
            y2={yAt(0)}
            className="record-zero"
          />
          {(Object.keys(paths) as Array<keyof typeof paths>).map((phase) => (
            <path key={phase} d={paths[phase].join(" ")} className={`record-seg record-seg--${phase}`} />
          ))}
          {analogs.map((analog, index) => {
            const pointIndex = MONTH_INDEX.get(analog.month);
            if (pointIndex === undefined) return null;
            const px = xAt(pointIndex);
            const py = yAt(ONI[pointIndex].oni);
            return (
              <g key={analog.month} className={index === 0 ? "record-marker record-marker--top" : "record-marker"}>
                <line x1={px} x2={px} y1={py} y2={HEIGHT - PAD.bottom + 4} />
                <circle cx={px} cy={py} r={index === 0 ? 4.5 : 3} />
                <text x={px} y={PAD.top - 3} textAnchor="middle">
                  {analog.month.slice(0, 4)}
                </text>
              </g>
            );
          })}
          {last && (
            <g className="record-now">
              <circle cx={xAt(ONI.length - 1)} cy={yAt(last.oni)} r={4.5} />
              <text x={xAt(ONI.length - 1)} y={yAt(last.oni) + 18} textAnchor="end">
                NOW
              </text>
            </g>
          )}
        </svg>
        <figcaption className="record-axis">
          <span className="record-axis__ticks">
            {YEAR_TICKS.map((tick) => (
              <span
                key={tick.year}
                className="record-axis__tick"
                style={{ left: `${(xAt(tick.index) / WIDTH) * 100}%` }}
              >
                {tick.year}
              </span>
            ))}
          </span>
          <span className="record-axis__legend">
            <i className="legend-swatch legend-swatch--warm" /> El Niño
            <i className="legend-swatch legend-swatch--cool" /> La Niña
            <i className="legend-swatch legend-swatch--neutral" /> neutral
          </span>
        </figcaption>
      </figure>

      {analogs.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__title">No analogs available</p>
          <p className="empty-state__body">
            The analog engine runs with the ENSO readout; check the API status when the
            record loads.
          </p>
        </div>
      ) : (
        <div className="analog-cards" aria-label="timeline">
          {analogs.map((analog, index) => (
            <AnalogCard key={analog.month} analog={analog} rank={index + 1} />
          ))}
        </div>
      )}

      <p className="note">
        Similarity is cosine over the z-normalized state vector; "12 months later" is the
        real ONI change in this record, not a forecast.
      </p>
    </section>
  );
}
