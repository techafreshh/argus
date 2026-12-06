import React from "react";

// The static hero shell in index.html painted the first screen while this
// bundle loaded (LCP, crawlers, no-JS). Drop it synchronously so the app
// lands at the top of the document with no layout shift.
document.getElementById("lp-pre")?.remove();

import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource-variable/archivo/wdth.css";
import "./index.css";
import App from "./App";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ChatDrawerProvider } from "@/chat/chat-drawer";

const el = document.getElementById("root");
if (el) {
  createRoot(el).render(
    <React.StrictMode>
      <BrowserRouter>
        <TooltipProvider delayDuration={200}>
          <App />
        </TooltipProvider>
      </BrowserRouter>
    </React.StrictMode>,
  );
}
