// Reel: the product's own 44 second film, click-to-play, poster first. The
// video file and poster are ARGUS' own; nothing was shot for the site.
import { useRef } from "react";
import { content } from "../content";

export default function Reel() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const play = () => {
    const v = videoRef.current;
    if (!v) return;
    v.controls = true;
    v.play().catch(() => {
      /* the visitor can use the native controls */
    });
  };

  return (
    <section
      id="reel"
      className="lp-reel"
      data-record-from={370}
      data-record-to={491}
      aria-labelledby="lp-reel-title"
    >
      <p className="lp-kicker" data-reveal="fade">
        {content.reel.kicker}
      </p>
      <h2 id="lp-reel-title" className="lp-reel__caption" data-split="lines">
        {content.reel.caption}
      </h2>

      <figure className="lp-reel__frame" data-reveal="clip">
        <div className="lp-reel__box">
          <video
            ref={videoRef}
            className="lp-reel__video"
            src="/film/reel.mp4"
            poster="/film/poster.jpg"
            preload="none"
            playsInline
            aria-label="ARGUS demo film: the 2022 Indus flood replay, 44 seconds, voiced"
          />
          <button
            className="lp-reel__play"
            type="button"
            onClick={play}
            data-testid="reel-play"
          >
            <span>▶ {content.reel.play}</span>
          </button>
        </div>
        <figcaption className="lp-reel__note lp-mono">{content.reel.note}</figcaption>
      </figure>
    </section>
  );
}
