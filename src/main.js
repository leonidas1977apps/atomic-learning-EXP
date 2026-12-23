import { loadSeedTopics } from "./data/index.js";
import { Store } from "./storage/store.js";
import { createApp } from "./services.js";
import { renderToday } from "./ui/today.js";
import { sfx } from "./ui/sound.js";
import { renderMap } from "./ui/map.js";
import { renderHistory } from "./ui/history.js";
import { openTopicSheet } from "./ui/detail.js";
import { openSettings } from "./ui/settings.js";
import { h } from "./ui/dom.js";
import { renderOnboarding } from "./ui/onboarding.js";
import { openSheet, closeSheet } from "./ui/sheet.js";
import { applyTheme } from "./ui/theme.js";
import { activatePack } from "./core/pack.js";
import { mascotSvg } from "./ui/mascots.js";
import { initInstall, offerInstall } from "./ui/install.js";
import { offerConsent } from "./ui/consent.js";
import { track } from "./analytics.js";
initInstall();
applyTheme();

// Visit /?reset to wipe saved progress (and any old cached app shell) and see the welcome flow again.
if (new URLSearchParams(location.search).has("reset")) {
  localStorage.clear();
  navigator.serviceWorker?.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
  history.replaceState(null, "", location.pathname);
}
const store = new Store(); const audience = store.state.user?.audience === "u16" ? "u16" : "adult";
activatePack(audience);                                           // under-16 users get their own subjects, level names and quiz
const app = createApp(store, loadSeedTopics(audience));
function brandMark() { const m = app.state.user?.mascot, el = document.getElementById("brand-mark"); if (el) el.replaceChildren(m ? mascotSvg(m) : Object.assign(document.createElement("img"), { src: "icons/icon.svg", alt: "", width: 22, height: 22 })); }
brandMark(); app.store.subscribe(brandMark);
const main = document.getElementById("main");
const views = { today: renderToday, map: renderMap, history: renderHistory };
let tab = location.hash.slice(1) in views ? location.hash.slice(1) : "today";

const ui = {
  go(t) { tab = t; location.hash = t; ui.rerender(); },
  openTopic: (id) => openTopicSheet(app, id, ui),
  rerender() {
    document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    document.body.dataset.tab = tab;
    const onb = !app.state.user;
    document.body.classList.toggle("onb", onb);
    if (onb) { if (!main.querySelector(".onb")) renderOnboarding(main, app); return; } // onboarding redraws itself
    views[tab](main, app, ui);
  },
};
document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => { ui.go(b.dataset.tab); main.scrollTo(0, 0); }));
// Pre-alpha reset: one "are you sure?" sheet, then wipe all saved data and reload at the app's root (no hash or query).
document.getElementById("reset").addEventListener("click", () => {
  openSheet(h(".sheet-body.confirm",
    h("h2.title", "Start again from the beginning?"),
    h("p.muted", "This clears everything saved on this device (your name, buddy, age range, progress and settings) and takes you back to the first screen."),
    h(".row", { style: { gap: "10px", marginTop: "14px" } },
      h("button.btn.danger", { type: "button", style: { flex: "1" }, onclick: () => {
        try { localStorage.clear(); sessionStorage.clear(); } catch { /* private mode */ }
        location.replace(location.origin + location.pathname);
      } }, "Yes, reset"),
      h("button.btn", { type: "button", style: { flex: "1" }, onclick: closeSheet }, "No"))));
});
const handle = document.getElementById("nav-handle");
handle.addEventListener("click", () => { const open = document.body.classList.toggle("nav-open"); handle.setAttribute("aria-expanded", String(open)); handle.setAttribute("aria-label", open ? "Hide menu" : "Show menu"); });
document.getElementById("gear").addEventListener("click", () => openSettings(app, ui));
app.store.subscribe(() => {
  const open = document.getElementById("sheet").classList.contains("open");
  ui.rerender();
  if (open && !document.querySelector("#sheet .sheet-body input")) { /* keep sheet; detail re-renders itself */ }
});
ui.rerender();
window.app = app;
try { track("app_open", { returning: !!app.state.user, bites_total: app.state.completions.length, streak: app.state.user ? app.streak().live : 0 }); } catch { /* never block the app */ }
if (app.state.user?.toured) { offerConsent(3000); offerInstall(6000); }   // returning, already toured: offer once things are quiet
window.app = app; // handy for debugging in the console

// soft tap sound on buttons and tabs (not on the rating buttons, which play the star sound; not in the intro story or tour)
document.addEventListener("click", (e) => { const b = e.target.closest?.("nav button, .btn, .textlink, #nav-handle"); if (b && !b.closest(".story, .tour, .rate-row")) sfx.tap(); });
