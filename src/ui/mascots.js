// The five mascots, the star, and the celebration animation. Artwork is original (flat colour, no outlines).
import { h, svg } from "./dom.js";
import { SPRITE } from "./mascot-sprite.js";

export const MASCOTS = [
  { id: "dino", name: "Dax", kind: "dinosaur", trait: "Curious", body: "--c1", accent: "--a" },
  { id: "fox", name: "Fenn", kind: "fox", trait: "Cheeky", body: "--c2", accent: "--a" },
  { id: "owl", name: "Olu", kind: "owl", trait: "Wise", body: "--c3", accent: "--a" },
  { id: "ele", name: "Tembo", kind: "elephant", trait: "Calm", body: "--c5", accent: "--c4" },
  { id: "lion", name: "Rory", kind: "lion", trait: "Brave", body: "--c6", accent: "--mane" },
];
export const mascotById = (id) => MASCOTS.find((m) => m.id === id) || null;

let ready = false;
export function ensureSprite() {
  if (ready) return; ready = true;
  const d = document.createElement("div"); d.innerHTML = SPRITE; document.body.prepend(d.firstElementChild);
}

/** The mascot as an inline SVG; colours follow the current theme. */
export function mascotSvg(id, cls = "") {
  ensureSprite(); const m = mascotById(id) || MASCOTS[2];
  return svg("svg", { viewBox: "0 0 120 120", class: `mascot ${cls}`, "aria-hidden": "true",
    style: { "--body": `var(${m.body})`, "--belly": "var(--bel)", "--accent": `var(${m.accent})`, "--dark": "var(--dk)" } }, svg("use", { href: "#" + m.id }));
}

/** Star icon. kind: "gold" (earned) | "silver" (next up) | "faded" (locked). */
export function star(kind = "silver", size = 24) {
  const fill = kind === "gold" ? "var(--gold)" : kind === "silver" ? "#c9ced8" : "var(--line)";
  const stroke = kind === "gold" ? "var(--dk)" : kind === "silver" ? "#7b8494" : "var(--muted)";
  return svg("svg", { viewBox: "0 0 40 40", width: size, height: size, class: `star ${kind}`, "aria-hidden": "true" },
    svg("polygon", { points: "20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14", fill, stroke, "stroke-width": 2, "stroke-linejoin": "round" }));
}

const SPARKS = [[-50, -8, 1.2], [48, -20, 1.35], [-38, 36, 1.5], [44, 34, 1.62], [0, -46, 1.45]];
const BITS = [[-46, 120, 1.15], [-28, 96, 1.3], [-10, 130, 1.22], [12, 104, 1.4], [30, 126, 1.28], [48, 92, 1.5], [-38, 70, 1.6], [40, 66, 1.65]];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Mascot with a star above its head that pops in, then shines. tier "session" adds confetti. */
export function celebration(id, { tier = "session", message = "", auto = true } = {}) {
  ensureSprite();
  const win = h(".cel", { "data-tier": tier });
  const starEl = svg("svg", { viewBox: "0 0 40 40", class: "cel-star", "aria-hidden": "true" },
    svg("polygon", { points: "20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14", fill: "var(--gold)", stroke: "var(--dk)", "stroke-width": 1.5, "stroke-linejoin": "round" }));
  win.append(mascotSvg(id, "cel-hero"), starEl);
  SPARKS.forEach(([x, y, d]) => win.append(svg("svg", { viewBox: "0 0 20 20", class: "cel-spark", "aria-hidden": "true", style: { "--sx": x + "px", "--sy": y + "px", "--sd": d + "s" } },
    svg("path", { d: "M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z", fill: "currentColor" }))));
  if (tier === "session") BITS.forEach(([x, y, d], i) => win.append(svg("svg", { viewBox: "0 0 40 40", class: "cel-bit", "aria-hidden": "true", style: { "--bx": x + "px", "--by": y + "px", "--bd": d + "s" } },
    svg("polygon", { points: "20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14", fill: i % 2 ? "var(--gold)" : "var(--accent)" }))));
  if (tier === "session") {
    const cols = ["var(--accent)", "var(--ok)", "var(--gold)", "var(--c3)", "var(--c4)"], n = 18;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, dist = 70 + (i % 3) * 26;
      win.append(h("span.cel-conf", { style: { background: cols[i % cols.length], "--dx": Math.cos(a) * dist + "px", "--dy": Math.sin(a) * dist - 18 + "px", "--rot": i * 47 + "deg", "animation-delay": (i % 4) * 30 + "ms" } })); }
  }
  if (message) win.append(h(".cel-msg", message));
  const play = () => { win.classList.remove("go"); void win.offsetWidth; win.classList.add("go"); };
  win.addEventListener("click", play);
  win.play = reduced() ? () => win.classList.add("go", "still") : play;
  if (auto) win.play(); 
  return win;
}
