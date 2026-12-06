// The principle, with the film's declared/measured duality rendered as two
// cards: a dim clipping versus a bright instrument readout, resolving on reveal.
import { content } from "../content";

export default function Manifesto() {
  return (
    <section
      className="lp-manifesto"
      data-record-from={527}
      data-record-to={517}
      aria-labelledby="lp-manifesto-title"
    >
      <p className="lp-kicker" data-reveal="fade">
        {content.manifesto.kicker}
      </p>
      <h2
        id="lp-manifesto-title"
        className="lp-manifesto__statement"
        data-split="lines"
      >
        {content.manifesto.statement}
      </h2>
      <p className="lp-manifesto__body" data-reveal="up">
        {content.manifesto.body}
      </p>

      <div className="lp-pair">
        <article className="lp-card lp-card--declared" data-reveal="fade">
          <p className="lp-card__stamp">{content.manifesto.declared.stamp}</p>
          <p className="lp-card__text">{content.manifesto.declared.text}</p>
        </article>
        <article className="lp-card lp-card--measured" data-reveal="clip">
          <p className="lp-card__stamp">{content.manifesto.measured.stamp}</p>
          <p className="lp-card__text">{content.manifesto.measured.text}</p>
        </article>
      </div>
    </section>
  );
}
