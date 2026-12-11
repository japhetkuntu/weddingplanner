import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App";
import { seedMarketingPages, type MarketingPageDto } from "@/lib/marketingApi";

declare global {
  interface Window {
    __OVUTOR_STATE__?: Record<string, MarketingPageDto>;
  }
}

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// A marketing page arrives already rendered by the server, along with the content it was rendered
// from: load that content first so the browser takes over the exact same page instead of refetching.
const state = window.__OVUTOR_STATE__;
if (state && root.firstElementChild) {
  seedMarketingPages(state);
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
