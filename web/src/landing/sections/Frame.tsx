// Fixed corner telemetry: the wordmark + live chip + one CTA up top; a section
// locator and a UTC clock at the bottom. Bottom corners step aside while
// scrolling down (html.lp-frame-away) so they never collide with content.
import { useEffect, useRef, useState } from "react";
import { LogoIcon } from "@/components/logo";
import { content } from "../content";

const LOCATIONS = [
  { sel: ".lp-hero", text: "STANDING WATCH · SINCE 1982-01" },
  { sel: ".lp-manifesto", text: "THE PRINCIPLE · 2022-08" },
  { sel: ".lp-descent", text: "THE DESCENT · 1982 → 2025" },
  { sel: ".lp-eyes", text: "THE EYES · NIÑO3.4 / AFRICA" },
  { sel: ".lp-reel", text: "REEL 01 · PUNJAB 2022" },
  { sel: ".lp-room", text: "THE ROOM · LIVE" },
  { sel: ".lp-gates", text: "THE GATES · EVAL" },
  { sel: ".lp-end", text: "NOW · 2025-12" },
];

function useUtcClock(): string {
  const [now, setNow] = useState("--:--:--");
  useEffect(() => {
    const tick = () =>
      setNow(
        new Date().toISOString().slice(11, 19),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function Frame() {
  const clockEl = useRef<HTMLSpanElement>(null);
  const clock = useUtcClock();

  useEffect(() => {
    // the locator follows the section nearest the viewport middle
    let raf = 0;
    const pick = () => {
      const mid = innerHeight / 2;
      let text = LOCATIONS[0].text;
      for (const l of LOCATIONS) {
        const el = document.querySelector(l.sel);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= mid) text = l.text;
      }
      if (clockEl.current && clockEl.current.textContent !== text)
        clockEl.current.textContent = text;
      raf = 0;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(pick);
    };
    addEventListener("scroll", onScroll, { passive: true });
    pick();
    return () => {
      removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <header className="lp-frame">
      <div className="lp-frame__top">
        <a className="lp-frame__brand" href="/">
          <LogoIcon className="lp-frame__eye" aria-hidden="true" />
          <span className="lp-frame__name">ARGUS</span>
        </a>
        <nav className="lp-frame__nav" aria-label="Landing">
          <a className="lp-roll" href="/app">
            <span>Open the ops room</span>
            <span aria-hidden="true">Open the ops room</span>
          </a>
          <a className="lp-roll" href={content.repo} rel="noreferrer">
            <span>Repo</span>
            <span aria-hidden="true">Repo</span>
          </a>
        </nav>
      </div>
      <div className="lp-frame__bottom" aria-hidden="true">
        <span className="lp-frame__locator" ref={clockEl} />
        <span className="lp-frame__clock">{clock} UTC</span>
      </div>
    </header>
  );
}
