// The concept 404: no data at this depth.
import { useEffect } from "react";
import { content } from "../content";

export default function Landing404() {
  useEffect(() => {
    const prev = document.title;
    document.title = "No pass scheduled at this depth · ARGUS";
    return () => {
      document.title = prev;
    };
  }, []);
  return (
    <div className="lp lp-404">
      <a className="lp-skip" href="#lp-main">
        Skip to content
      </a>
      <div id="lp-curtain" aria-hidden="true">
        <div className="lp-curtain__panel" />
      </div>
      <main id="lp-main" className="lp-404__main">
        <p className="lp-kicker" data-reveal="fade">
          404
        </p>
        <h1 className="lp-404__title" data-split="lines">
          {content.notFound.title}
        </h1>
        <p className="lp-404__text" data-reveal="up">
          {content.notFound.text}
        </p>
        <a className="lp-cta" data-scan href="/">
          <span className="lp-scan__fill" aria-hidden="true" />
          <span className="lp-cta__label">{content.notFound.back}</span>
        </a>
      </main>
    </div>
  );
}
