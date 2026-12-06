// The landing surface: fixed corner telemetry, the record spine, the descent,
// and the finale. Owns the engine lifecycle (boot on mount, cleanup on unmount
// so the ops room gets native scroll back).
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "@fontsource-variable/archivo/wdth.css";
import { useLandingEngine } from "./engine/react";
import { setRouteNavigator } from "./links";
import { setupMotion } from "./motion/setup";
import Frame from "./sections/Frame";
import Spine from "./sections/Spine";
import Hero from "./sections/Hero";
import Manifesto from "./sections/Manifesto";
import Descent from "./sections/Descent";
import Eyes from "./sections/Eyes";
import Reel from "./sections/Reel";
import Room from "./sections/Room";
import Gates from "./sections/Gates";
import FooterEnd from "./sections/FooterEnd";
import Landing404 from "./sections/Landing404";
import "./landing.css";

export default function LandingPage({ notFound = false }: { notFound?: boolean }) {
  useLandingEngine(setupMotion);
  const navigate = useNavigate();

  // Internal links leave through the curtain: the click interceptor hands off
  // to the router here, and back/forward remounts reveal via rewake().
  useEffect(() => {
    setRouteNavigator(navigate);
    return () => setRouteNavigator(null);
  }, [navigate]);

  if (notFound) return <Landing404 />;

  return (
    <div className="lp">
      <a className="lp-skip" href="#lp-main">
        Skip to content
      </a>
      <div
        id="lp-loader"
        role="status"
        aria-label="Loading the record"
        aria-hidden="true"
      >
        <div className="lp-loader__inner">
          <span className="lp-loader__label" data-lp-out>
            ARGUS · THE RECORD
          </span>
          <span className="lp-loader__count" data-lp-out data-lp-count>
            1982-01
          </span>
        </div>
        <div className="lp-loader__bar" data-lp-bar />
      </div>
      <div id="lp-curtain" aria-hidden="true">
        <div className="lp-curtain__panel" />
      </div>

      <Frame />
      <Spine />

      <main id="lp-main" tabIndex={-1}>
        <Hero />
        <Manifesto />
        <Descent />
        <Eyes />
        <Reel />
        <Room />
        <Gates />
      </main>
      <FooterEnd />
    </div>
  );
}
