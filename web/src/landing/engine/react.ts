// React adapter (Vite + React Router contract): boot on first landing mount,
// rewake on re-entry from the ops room, cleanup on unmount so the room gets
// native scroll and a clean GSAP state.
import { useEffect } from "react";
import { boot, cleanup, rewake } from "./index";

export function useLandingEngine(setup: () => void) {
  useEffect(() => {
    void boot(setup);
    rewake();
    return () => {
      cleanup();
    };
    // setup is module-stable for the landing's lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
