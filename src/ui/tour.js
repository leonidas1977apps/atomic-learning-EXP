// First-run coach marks: dims the screen to 50 %, lights up one real control at a time, and joins it by a line to a note from the user's buddy.
import { h } from "./dom.js";
import { mascotSvg } from "./mascots.js";

const visible = (el) => !!el && el.getClientRects().length > 0;
const first = (...sels) => { for (const s of sels) for (const el of document.querySelectorAll(s)) if (visible(el) && el.getBoundingClientRect().width > 0) return el; return null; };
const LIVE = ".slide:not([inert])";

const stepsFor = (kids) => [
  { sel: () => first(".steps"), title: kids ? "Your stars for today" : "Today's bites", text: kids ? "You get up to 3 tiny lessons a day. Each one wins you a star!" : "Up to three short bites a day. Each one you learn earns a star." },
  { sel: () => first(`${LIVE} .plain`, `${LIVE} .insight`), title: kids ? "Short and simple" : "Short and plain", text: kids ? "Every bite explains one idea in easy words. It takes less than a minute." : "Every bite explains one idea in everyday words. Under a minute to read." },
  { sel: () => first(`${LIVE} .slide-bar .btn.primary`), title: "Tap when you've got it", text: kids ? "Press this when you understand. You get your star and the next bite opens." : "Mark it as learned to earn the star and unlock the next bite." },
  { sel: () => first('nav [data-tab="map"]'), title: kids ? "Your map" : "Your knowledge map", text: kids ? "Every bite you learn adds a dot. They join up into a big map." : "Each bite you learn becomes a dot. Topics link up and your map grows." },
  { sel: () => first('nav [data-tab="history"]'), title: kids ? "Streaks and history" : "Streaks and history", text: kids ? "Come back every day to grow your streak and see all you have learned." : "Come back daily to build your streak and look back at everything you've learned." },
  { sel: () => first("#gear"), title: "Make it yours", text: kids ? "Change your buddy, your level, or the look of the app here." : "Swap your buddy, change your level, or switch between light and dark." },
];

/** Freeze the screen: an invisible full-screen shield swallows every touch/scroll, and the lesson stops any momentum scroll. */
export function lockScreen() {
  if (document.querySelector(".tour-shield")) return;
  const sh = h(".tour-shield"); const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  ["touchmove", "wheel"].forEach((ev) => sh.addEventListener(ev, stop, { passive: false })); sh.addEventListener("click", stop);
  document.body.classList.add("tour-lock"); document.body.append(sh);
}
export function unlockScreen() { document.body.classList.remove("tour-lock"); document.querySelector(".tour-shield")?.remove(); }

/** Lock first, let the whole screen render and settle (top bar, tab bar, progress, lesson, fonts, images), and only then show the coach marks. */
export async function startTourWhenReady(app, onDone = () => {}) {
  if (document.querySelector(".tour")) return;
  lockScreen();
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const ready = () => { const need = [".top", "nav", ".steps", `${LIVE} .slide-bar`, `${LIVE} .plain, ${LIVE} .insight`];
    return need.every((s) => { const el = document.querySelector(s); const r = el?.getBoundingClientRect(); return r && r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0; }); };
  try {
    await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]);
    const t0 = Date.now(); document.body.classList.remove("hdr-compact", "nav-open");
    while (Date.now() - t0 < 4000 && !(ready() && [...document.images].every((i) => i.complete))) await new Promise((r) => setTimeout(r, 120));
    await frame(); await frame(); await new Promise((r) => setTimeout(r, 450));   // let slide / star animations finish
    if (!ready() || !document.querySelector(".slide.bite") || app.state.user?.toured) { unlockScreen(); return; }
    startTour(app, onDone);
  } catch { unlockScreen(); }
}

export function startTour(app, onDone = () => {}) {
  if (document.querySelector(".tour")) return;
  const kids = app.state.user?.audience === "u16", steps = stepsFor(kids), mascot = app.state.user?.mascot || "owl";
  const hole = h(".tour-hole"), line = h(".tour-line", h("i")), card = h(".tour-card");
  const root = h(".tour", { role: "dialog", "aria-modal": "true", "aria-label": "Quick tour" }, hole, line, card);
  let i = -1;
  const end = () => { unlockScreen(); removeEventListener("resize", place); root.classList.remove("in"); setTimeout(() => root.remove(), 250); onDone(); };
  const go = (n) => { i = n; if (i >= steps.length) return end();
    document.querySelector(`${LIVE} .slide-scroll`)?.scrollTo?.(0, 0);
    const s = steps[i]; const last = i === steps.length - 1;
    card.replaceChildren(
      h(".tour-head", mascotSvg(mascot, "tour-buddy"), h("b", s.title)), h("p", s.text),
      h(".tour-foot", h("span.tour-count", `${i + 1} of ${steps.length}`), h("button.tour-skip", { type: "button", onclick: end }, last ? "" : "Skip"),
        h("button.btn.primary.tour-next", { type: "button", onclick: () => go(i + 1) }, last ? "Got it" : "Next")));
    card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop"); place(); };
  function place() {
    if (i < 0) return; const t = steps[i].sel(); if (!t) { go(i + 1); return; }
    const r = t.getBoundingClientRect(), pad = 6, vw = innerWidth, vh = innerHeight;
    const hx = r.left - pad, hy = r.top - pad, hw = r.width + pad * 2, hh = r.height + pad * 2;
    Object.assign(hole.style, { left: hx + "px", top: hy + "px", width: hw + "px", height: hh + "px" });
    const cw = Math.min(310, vw - 32), cl = Math.max(16, Math.min(vw - 16 - cw, r.left + r.width / 2 - cw / 2)), gap = 46;
    const below = r.top + r.height / 2 < vh / 2; card.style.width = cw + "px"; card.style.left = cl + "px";
    const cardH = card.offsetHeight;
    const cardTop = below ? Math.min(vh - cardH - 12, hy + hh + gap) : Math.max(12, hy - gap - cardH);
    card.style.top = cardTop + "px";
    const lx = Math.max(cl + 22, Math.min(cl + cw - 22, Math.max(hx + 14, Math.min(hx + hw - 14, r.left + r.width / 2))));
    const y1 = below ? hy + hh : cardTop + cardH, y2 = below ? cardTop : hy;
    Object.assign(line.style, { left: lx + "px", top: Math.min(y1, y2) + "px", height: Math.abs(y2 - y1) + "px" });
    line.classList.toggle("up", !below);
  }
  addEventListener("resize", place);
  lockScreen(); document.body.append(root); requestAnimationFrame(() => root.classList.add("in")); go(0);
}
