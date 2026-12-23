// First-run question: "Allow anonymous usage stats?" Shown to adults once things are quiet. Nothing is sent before they say yes.
import { h } from "./dom.js";
import { needsConsent, setConsent } from "../analytics.js";

let bar = null, shown = false;
const hide = () => { bar?.classList.remove("in"); const b = bar; bar = null; if (b) setTimeout(() => b.remove(), 250); };
const busy = () => document.querySelector(".tour, .tour-shield, .pq, .tv, .onb, .story") || document.getElementById("sheet")?.classList.contains("open")
  || document.body.classList.contains("on-finish") || document.body.classList.contains("onb");

export function offerConsent(delay = 1200) {
  setTimeout(function tryShow() {
    if (shown || bar || !needsConsent()) return;
    if (busy()) { setTimeout(tryShow, 4000); return; }
    shown = true;
    bar = h(".install-bar.consent-bar", { role: "region", "aria-label": "Anonymous usage stats" },
      h(".ib-text", h("b", "Help us improve Atomic?"), h("span", "Share anonymous usage stats: which screens get used, never your name or answers. Change it any time in Settings.")),
      h(".ib-act",
        h("button.btn.primary.ib-go", { type: "button", onclick: () => { setConsent(true); hide(); } }, "Allow"),
        h("button.ib-no", { type: "button", onclick: () => { setConsent(false); hide(); } }, "No thanks")));
    document.body.append(bar); requestAnimationFrame(() => bar?.classList.add("in"));
  }, delay);
}
