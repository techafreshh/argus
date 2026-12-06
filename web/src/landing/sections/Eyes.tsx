// The eyes: an index of watching programs. Rows resolve on hover in the
// "instrument" treatment: the stamp warms/cools and the detail row unlocks.
// Details are always visible on touch and to screen readers (single column).
import { content } from "../content";

export default function Eyes() {
  return (
    <section
      className="lp-eyes"
      data-record-from={0}
      data-record-to={370}
      aria-labelledby="lp-eyes-title"
    >
      <p className="lp-kicker" data-reveal="fade">
        {content.eyes.kicker}
      </p>
      <h2 id="lp-eyes-title" className="lp-section__title" data-split="lines">
        {content.eyes.intro}
      </h2>

      <ul className="lp-eyes__list">
        {content.eyes.rows.map((row) => (
          <li className="lp-eye" key={row.no} data-testid={`eye-${row.name}`}>
            <span className="lp-eye__no lp-mono">{row.no}</span>
            <span className="lp-eye__name">{row.name}</span>
            <span className="lp-eye__role lp-mono">{row.role}</span>
            <span
              className={`lp-chip ${row.status === "LIVE" ? "lp-chip--live" : "lp-chip--next"}`}
            >
              {row.status}
            </span>
            <p className="lp-eye__detail">{row.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
