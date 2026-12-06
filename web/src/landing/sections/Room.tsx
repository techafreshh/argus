// The room: real captures from the deployed ops room (shot against the
// production database), hung on the grid with mono captions and live numbers.
import { content } from "../content";

export default function Room() {
  const [globe, alerts, receipts] = content.room.captures;
  return (
    <section
      className="lp-room"
      data-record-from={491}
      data-record-to={523}
      aria-labelledby="lp-room-title"
    >
      <div className="lp-room__head">
        <p className="lp-kicker" data-reveal="fade">
          {content.room.kicker}
        </p>
        <h2 id="lp-room-title" className="lp-section__title" data-split="lines">
          {content.room.statement}
        </h2>
        <p className="lp-room__body" data-reveal="up">
          {content.room.body}
        </p>
      </div>

      <div className="lp-room__wall">
        <figure className="lp-room__shot lp-room__shot--a" data-reveal="clip">
          <img src={globe.src} alt={globe.alt} loading="lazy" decoding="async" />
          <figcaption className="lp-mono">{globe.caption}</figcaption>
        </figure>
        <figure className="lp-room__shot lp-room__shot--b" data-reveal="clip" data-delay="0.1">
          <img src={alerts.src} alt={alerts.alt} loading="lazy" decoding="async" />
          <figcaption className="lp-mono">{alerts.caption}</figcaption>
        </figure>
        <figure className="lp-room__shot lp-room__shot--c" data-reveal="clip" data-delay="0.2">
          <img src={receipts.src} alt={receipts.alt} loading="lazy" decoding="async" />
          <figcaption className="lp-mono">{receipts.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
