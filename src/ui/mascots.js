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
  const fill = kind === "gold" ? "var(--gold)" : kind === "silver" ? "#c9ced8" : kind === "bronze" ? "#cd8a4b" : "var(--line)";
  const stroke = kind === "gold" ? "var(--dk)" : kind === "silver" ? "#7b8494" : kind === "bronze" ? "#7a4a1d" : "var(--muted)";
  return svg("svg", { viewBox: "0 0 40 40", width: size, height: size, class: `star ${kind}`, "aria-hidden": "true" },
    svg("polygon", { points: "20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14", fill, stroke, "stroke-width": 2, "stroke-linejoin": "round" }));
}

/** Star positions inside a 230 x 204 box. */
export function starLayout(n) {
  if (n === 1) return [{ x: 13, y: 0, s: 204 }];
  if (n === 2) return [{ x: 3, y: 92, s: 112 }, { x: 115, y: 92, s: 112 }];
  if (n === 3) return [{ x: 3, y: 92, s: 112 }, { x: 115, y: 92, s: 112 }, { x: 51, y: 0, s: 128 }];
  const per = n === 4 ? 2 : 3, s = n === 4 ? 100 : 74, g = 4, rows = [];
  for (let i = 0; i < n; i += per) rows.push(Math.min(per, n - i));
  const top = 204 - (rows.length * s + (rows.length - 1) * g), out = [];  // bottom-aligned so the gap to the buddy stays the same
  rows.forEach((k, r) => { const x0 = (230 - (k * s + (k - 1) * g)) / 2; for (let c = 0; c < k; c++) out.push({ x: x0 + c * (s + g), y: top + r * (s + g), s }); });
  return out;
}
const MEDAL_FILL = { gold: "var(--gold)", silver: "#d5d9e2", bronze: "#cd8a4b" }, MEDAL_STROKE = { gold: "var(--dk)", silver: "#7b8494", bronze: "#7a4a1d" };
const SPARKS = [[-150, -20, 1.2], [145, -60, 1.35], [-115, 110, 1.5], [132, 100, 1.62], [0, -138, 1.45], [-168, 60, 1.7], [168, 40, 1.8]];
const BITS = [[-130, 190, 1.15], [-80, 150, 1.3], [-30, 210, 1.22], [30, 160, 1.4], [85, 200, 1.28], [135, 150, 1.5], [-110, 120, 1.6], [115, 110, 1.65]];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sparkles and small stars that fly off a progress star (wrapper must be position:relative). */
export function starBurst(wrap) {
  if (reduced()) return;
  const bit = (cls, x, y, d, inner, vb) => svg("svg", { viewBox: vb, class: cls, "aria-hidden": "true", style: { "--bx": x + "px", "--by": y + "px", "--sx": x + "px", "--sy": y + "px", "--bd": d + "s", "--sd": d + "s" } }, inner);
  const poly = (fill) => svg("polygon", { points: "20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14", fill });
  const spark = () => svg("path", { d: "M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z", fill: "currentColor" });
  const els = [];
  [[-20, -12, .55], [20, -16, .7], [-14, 14, .85], [18, 12, .95]].forEach(([x, y, d]) => els.push(bit("sw-spark", x, y, d, spark(), "0 0 20 20")));
  [[-22, 30, .6], [-8, 38, .7], [8, 34, .8], [24, 28, .9], [-30, 18, 1], [30, 20, 1.05]].forEach(([x, y, d], i) => els.push(bit("sw-bit", x, y, d, poly(i % 2 ? "var(--gold)" : "var(--accent)"), "0 0 40 40")));
  wrap.append(...els); setTimeout(() => els.forEach((e) => e.remove()), 2600);
}

/** Mascot with a star above its head that pops in, then shines. tier "session" adds confetti. */
export function celebration(id, { tier = "session", message = "", auto = true, count = null, kind = "gold" } = {}) {
  ensureSprite();
  const win = h(".cel", { "data-tier": tier });
  // One star per bite completed: 1 = one big star, 2 = a pair, 3 = a pair with a bigger star above (triangle), more = tidy rows.
  const n = Math.max(1, Math.min(6, count == null ? 1 : count));
  const group = h(".cel-stars");
  starLayout(n).forEach(({ x, y, s }, i) => group.append(svg("svg", { viewBox: "0 0 40 40", class: "cel-star", "aria-hidden": "true",
    style: { left: x + "px", top: y + "px", width: s + "px", height: s + "px", margin: "0", "animation-delay": `${i * 0.14}s, ${1.5 + i * 0.14}s` } },
    svg("polygon", { points: "20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14", fill: MEDAL_FILL[kind] || MEDAL_FILL.gold, stroke: MEDAL_STROKE[kind] || MEDAL_STROKE.gold, "stroke-width": 1.5, "stroke-linejoin": "round" }))));
  if (count != null) { win.setAttribute("aria-label", `${count} bite${count === 1 ? "" : "s"} learned today`); win.setAttribute("role", "img"); }
  win.append(mascotSvg(id, "cel-hero"), group);
  SPARKS.forEach(([x, y, d]) => win.append(svg("svg", { viewBox: "0 0 20 20", class: "cel-spark", "aria-hidden": "true", style: { "--sx": x + "px", "--sy": y + "px", "--sd": d + "s" } },
    svg("path", { d: "M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z", fill: "currentColor" }))));
  if (tier === "session") BITS.forEach(([x, y, d], i) => win.append(svg("svg", { viewBox: "0 0 40 40", class: "cel-bit", "aria-hidden": "true", style: { "--bx": x + "px", "--by": y + "px", "--bd": d + "s" } },
    svg("polygon", { points: "20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14", fill: i % 2 ? (MEDAL_FILL[kind] || MEDAL_FILL.gold) : "var(--accent)" }))));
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
