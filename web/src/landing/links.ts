// SPA route links for the landing: internal links hand off through the
// curtain (leave runs while React Router swaps) instead of full page loads.
// The interceptor only claims clicks inside the landing's own DOM (.lp) —
// the ops room's router links are never touched. Coming back to the landing,
// the engine's rewake() reveals the settled hero at once.
import { playLeave } from "./engine";

type Navigate = (to: string) => void;

let navigate: Navigate | null = null;
let installed = false;

export const setRouteNavigator = (fn: Navigate | null) => {
  navigate = fn;
};

export function installRouteLinks() {
  if (installed) return;
  installed = true;
  document.addEventListener(
    "click",
    (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as HTMLElement | null)?.closest?.(
        'a[href^="/"], a[href^="./"]',
      ) as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      // Only the landing's own links route through the curtain. Anything
      // else (the ops room's sidebar, shell links) keeps the router.
      if (!a.closest(".lp")) return;
      const href = a.getAttribute("href");
      if (!href) return;
      e.preventDefault();
      const go = () => {
        if (navigate) navigate(href);
        else location.assign(href);
      };
      void playLeave().then(go);
    },
    true,
  );
}
