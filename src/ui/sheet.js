// Shared bottom sheet. Opening and closing are both animated by CSS (300ms cubic ease-in-out, transform + opacity only).
import { h, mount } from "./dom.js";

const host = () => document.getElementById("sheet");
let closeTimer = null;

export function closeSheet() {
  const el = host();
  el.classList.remove("open");
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => { if (!el.classList.contains("open")) el.replaceChildren(); }, 340); // after the 300ms slide-out
}

/** Show `body` in the sheet. If a sheet is already open its content is swapped in place (no re-animation). */
export function openSheet(body) {
  const el = host(); clearTimeout(closeTimer);
  const wasOpen = el.classList.contains("open");
  mount(el, h(".scrim", { onclick: closeSheet }),
    h(".sheet", { role: "dialog", "aria-modal": "true" }, h(".grabber", { onclick: closeSheet }), h("button.close", { onclick: closeSheet, "aria-label": "Close" }, "×"), h(".sheet-scroll", body)));
  if (wasOpen) return;
  void el.offsetHeight;                       // commit the closed (off-screen) state first so the transition runs
  requestAnimationFrame(() => el.classList.add("open"));
}
