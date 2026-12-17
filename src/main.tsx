import React, {startTransition} from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./output.css";
import {I18nextProvider} from "react-i18next";
import i18n from "./shared/i18n/i18n.ts";
import {HeadProvider} from "react-head"; // tailwind компилируется сюда

// Prerendered pages (scripts/prerender.mjs) carry static copies of the SEO head tags for crawlers
// that do not run JavaScript. React renders its own per-page tags, so drop the static ones first.
document.querySelectorAll("[data-prerender]").forEach((el) => el.remove());

// Render inside a transition: React keeps the prerendered HTML on screen until lazy routes are
// ready instead of replacing it with the loading spinner (no flash on first paint).
startTransition(() => {
    ReactDOM.createRoot(document.getElementById("root")!).render(
        <React.StrictMode>
            <HeadProvider>
                <I18nextProvider i18n={i18n}>
                    <App/>
                </I18nextProvider>
            </HeadProvider>
        </React.StrictMode>
    );
});

// --- PWA Service Worker ---
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("/serviceWorker.js")
            .then((reg) => console.log("SW registered:", reg))
            .catch((err) => console.error("SW registration failed:", err));
    });
}
