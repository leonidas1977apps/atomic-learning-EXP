import { loadSeedTopics } from "./data/index.js";
import { Store } from "./storage/store.js";
import { createApp } from "./services.js";
import { renderToday } from "./ui/today.js";
import { renderMap } from "./ui/map.js";
import { renderHistory } from "./ui/history.js";
import { openTopicSheet } from "./ui/detail.js";
import { openSettings } from "./ui/settings.js";
import { renderOnboarding, resetOnboarding } from "./ui/onboarding.js";
import { closeSheet } from "./ui/sheet.js";
import { applyTheme } from "./ui/theme.js";
import { activatePack } from "./core/pack.js";
import { mascotSvg } from "./ui/mascots.js";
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
function brandMark() { const m = app.state.user?.mascot, el = document.getElementById("brand-mark"); if (el) el.replaceChildren(m ? mascotSvg(m) : "◉"); }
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
// Pre-alpha: one-tap reset back to the very start of onboarding, always visible.
document.getElementById("reset").addEventListener("click", () => {
  closeSheet(); resetOnboarding(); main.replaceChildren(); app.reset(); applyTheme({ fade: true });
  tab = "today"; history.replaceState(null, "", location.pathname); main.scrollTo?.(0, 0);
});
document.getElementById("gear").addEventListener("click", () => openSettings(app));
app.store.subscribe(() => {
  const open = document.getElementById("sheet").classList.contains("open");
  ui.rerender();
  if (open && !document.querySelector("#sheet .sheet-body input")) { /* keep sheet; detail re-renders itself */ }
});
ui.rerender();
window.app = app; // handy for debugging in the console
