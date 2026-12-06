// The finale: the record reaches the live marker, the claim goes up in
// display size, and the doors to the ops room open. The orbit-eye endcard
// closes the page the way the film closes.
import { LogoIcon } from "@/components/logo";
import { content } from "../content";
import { NOW } from "../record";

export default function FooterEnd() {
  return (
    <footer className="lp-end" data-record-from={527} data-record-to={527}>
      <p className="lp-end__now lp-mono">
        NOW · {NOW.phase.toUpperCase()} · −0.63 °C · {NOW.months} MONTHS AND COUNTING
      </p>
      <p className="lp-end__statement">
        {content.footer.statement}
      </p>

      <div className="lp-end__actions">
        <a className="lp-cta lp-cta--big" data-scan href="/app">
          <span className="lp-scan__fill" aria-hidden="true" />
          <span className="lp-cta__label">{content.footer.cta}</span>
        </a>
        <a className="lp-link" href={content.repo} rel="noreferrer">
          {content.footer.repo}
        </a>
      </div>

      <div className="lp-end__meta">
        <div className="lp-end__eye" aria-hidden="true">
          <LogoIcon className="lp-end__eyemark" />
          <span className="lp-end__brand">ARGUS</span>
        </div>
        <p className="lp-end__colophon">{content.footer.colophon}</p>
        <p className="lp-end__url lp-mono">argus.techa.pro</p>
      </div>
    </footer>
  );
}
