// "Install the app" prompt (PWA). Chrome, Edge and Samsung Internet fire `beforeinstallprompt`: we keep it and show our own button,
// and the real install dialog opens when the person taps it. iPhone/iPad Safari has no such event, so there we show a short how-to.
// Already-installed copies (standalone display mode) never see any of this. A "Not now" is remembered for a week.
import { h } from "./dom.js";
import { openSheet, closeSheet } from "./sheet.js";
import { track, needsConsent } from "../analytics.js";

const KEY = "atomic-learning-exp:install";
const WEEK = 7 * 24 * 3600 * 1000;
let deferred = null, bar = null, shown = false;

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...o })); } catch { /* private mode */ } };

export const isInstalled = () => !!(navigator.standalone || matchMedia?.("(display-mode: standalone)").matches || read().installed);
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
/** True when we can offer something useful: a real install dialog (Chromium) or the Add-to-Home-Screen steps (iOS). */
export const canInstall = () => !isInstalled() && (!!deferred || isIOS());

// Must be registered as early as possible (the browser fires this once, soon after load).
export function initInstall() {
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; });
  addEventListener("appinstalled", () => { deferred = null; write({ installed: true }); hide(); });
}

function steps() {
  openSheet(h(".sheet-body.install-how",
    h("h2.title", "Add Atomic to your home screen"),
    h("ol.how",
      h("li", h("b", "Tap the Share button "), h("span.shareico", "⬆︎"), " at the bottom (or top) of Safari."),
      h("li", h("b", "Scroll down and tap “Add to Home Screen”.")),
      h("li", h("b", "Tap “Add”."), " Atomic now opens full-screen from your home screen, just like an app.")),
    h("button.btn.primary", { type: "button", onclick: closeSheet }, "Got it")));
}

/** Start the install (called from a tap). */
export async function install() {
  track("install_tap");
  if (deferred) {
    const d = deferred; deferred = null; hide();
    try { await d.prompt(); const r = await d.userChoice; track(r?.outcome === "accepted" ? "install_accepted" : "install_declined"); if (r?.outcome === "accepted") write({ installed: true }); else write({ dismissedAt: Date.now() }); } catch { /* ignore */ }
  } else if (isIOS()) { hide(); steps(); }
}

function hide() { bar?.classList.remove("in"); const b = bar; bar = null; if (b) setTimeout(() => b.remove(), 250); }

const busy = () => needsConsent() || document.querySelector(".tour, .tour-shield, .pq, .tv, .onb, .story, .consent-bar") || document.getElementById("sheet")?.classList.contains("open")
  || document.body.classList.contains("on-finish") || document.body.classList.contains("onb");

/** Offer the install once the person is settled in. Safe to call repeatedly: it only shows once per page load and respects "Not now". */
export function offerInstall(delay = 1200) {
  setTimeout(function tryShow() {
    if (shown || bar || !canInstall()) return;
    const d = read().dismissedAt; if (d && Date.now() - d < WEEK) return;
    if (busy()) { setTimeout(tryShow, 4000); return; }      // wait for a quiet moment rather than interrupt
    shown = true; track("install_shown", { ios: isIOS() && !deferred });
    bar = h(".install-bar", { role: "region", "aria-label": "Install Atomic" },
      h("img", { src: "icons/icon.svg", alt: "", width: 40, height: 40 }),
      h(".ib-text", h("b", "Install Atomic"), h("span", isIOS() && !deferred ? "Add it to your home screen for one-tap access." : "One tap from your home screen, even offline.")),
      h(".ib-act",
        h("button.btn.primary.ib-go", { type: "button", onclick: install }, isIOS() && !deferred ? "Show me how" : "Install"),
        h("button.ib-no", { type: "button", "aria-label": "Not now", onclick: () => { track("install_not_now"); write({ dismissedAt: Date.now() }); hide(); } }, "Not now")));
    document.body.append(bar); requestAnimationFrame(() => bar?.classList.add("in"));
  }, delay);
}

/** A row for Settings, or null when installing is not possible (already installed, or the browser has no way). */
export function installRow() {
  if (!canInstall()) return null;
  return [h("h4", "Install"), h("p.muted", isIOS() && !deferred ? "Add Atomic to your home screen so it opens like an app." : "Install Atomic on this device so it opens like an app."),
    h("button.btn", { type: "button", onclick: () => { closeSheet(); setTimeout(install, 340); } }, isIOS() && !deferred ? "Show me how" : "Install app")];
}
