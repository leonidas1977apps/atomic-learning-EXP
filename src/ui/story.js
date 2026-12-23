// Animated intro story shown before the welcome screen: five short flat-colour scenes with the mascot cast.
// Auto-advances (about 2.6 s a scene), tap to go faster, Skip to leave. With reduced motion it only advances on tap.
import { h, svg } from "./dom.js";
import { MASCOTS, ensureSprite } from "./mascots.js";
import { jingle, isSoundOn, setSoundOn } from "./sound.js";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const M = Object.fromEntries(MASCOTS.map((m) => [m.id, m]));
/** A mascot drawn inside a scene at x,y with a given size (colours follow the theme). */
const buddy = (id, x, y, s, cls = "", delay = 0) => { const m = M[id];
  return `<svg class="sc-buddy ${cls}" x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 120 120" style="--body:var(${m.body});--belly:var(--bel);--accent:var(${m.accent});--dark:var(--dk);animation-delay:${delay}s"><use href="#${id}"/></svg>`; };
const STAR = "20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14";
const star = (x, y, s, delay, cls = "sc-star") => `<svg class="${cls}" x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 40 40" style="animation-delay:${delay}s"><polygon points="${STAR}" fill="var(--gold)" stroke="var(--dk)" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const spark = (x, y, s, delay) => `<svg class="sc-spark" x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 20 20" style="animation-delay:${delay}s"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill="currentColor"/></svg>`;

const SCENES = [
  { title: "Big topics feel huge.", sub: "Where do you even start?", art: () => `
    <ellipse cx="160" cy="272" rx="140" ry="12" fill="var(--line)" opacity=".7"/>
    <g class="sc-mtn"><polygon points="96,272 158,96 186,146 226,60 306,272" fill="var(--line)"/>
      <polygon points="226,60 249,108 233,98 218,114 206,94" fill="#fff" opacity=".95"/><polygon points="158,96 175,128 164,121 150,131" fill="#fff" opacity=".95"/></g>
    <g class="sc-flag"><rect x="225" y="22" width="3.5" height="40" fill="var(--dk)"/><polygon points="228.5,22 258,31 228.5,42" fill="var(--accent)"/></g>
    ${buddy("dino", 12, 176, 100, "sc-bob")}
    <text class="sc-q" x="100" y="188" font-size="42" font-weight="900" fill="var(--accent)">?</text>` },
  { title: "So we cut them into bites.", sub: "Each one takes under a minute.", art: () => `
    <ellipse cx="160" cy="272" rx="140" ry="12" fill="var(--line)" opacity=".7"/>
    <rect class="sc-cut" style="--dx:-14px" x="36" y="118" width="82" height="92" rx="14" fill="var(--c3)"/>
    <rect class="sc-cut" style="--dx:0px" x="119" y="118" width="82" height="92" rx="14" fill="var(--c1)"/>
    <rect class="sc-cut" style="--dx:14px" x="202" y="118" width="82" height="92" rx="14" fill="var(--c2)"/>
    ${star(60, 70, 36, 1.15)}${star(141, 70, 36, 1.4)}${star(222, 70, 36, 1.65)}
    ${buddy("fox", 122, 210, 74, "sc-hop", 1.0)}` },
  { title: "Three minutes a day.", sub: "One star for every bite you learn.", art: () => `
    <ellipse cx="160" cy="272" rx="140" ry="12" fill="var(--line)" opacity=".7"/>
    <circle cx="160" cy="150" r="62" fill="none" stroke="var(--line)" stroke-width="16"/>
    <circle class="sc-ring" cx="160" cy="150" r="62" fill="none" stroke="var(--accent)" stroke-width="16" stroke-linecap="round" stroke-dasharray="390" transform="rotate(-90 160 150)"/>
    <text x="160" y="160" text-anchor="middle" font-size="46" font-weight="900" fill="var(--ink)">3</text><text x="160" y="182" text-anchor="middle" font-size="15" font-weight="700" fill="var(--muted)">minutes</text>
    ${star(86, 28, 36, .6)}${star(142, 14, 40, 1.15)}${star(200, 28, 36, 1.7)}
    ${buddy("owl", 14, 190, 90, "sc-bob")}` },
  { title: "Every bite connects.", sub: "Your knowledge grows into a map.", art: () => `
    <ellipse cx="160" cy="272" rx="140" ry="12" fill="var(--line)" opacity=".7"/>
    <g stroke="var(--muted)" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8">
      <line class="sc-edge" style="animation-delay:.5s" x1="70" y1="150" x2="130" y2="90"/><line class="sc-edge" style="animation-delay:.8s" x1="130" y1="90" x2="200" y2="120"/>
      <line class="sc-edge" style="animation-delay:1.1s" x1="200" y1="120" x2="252" y2="60"/><line class="sc-edge" style="animation-delay:1.3s" x1="130" y1="90" x2="160" y2="172"/><line class="sc-edge" style="animation-delay:1.5s" x1="200" y1="120" x2="160" y2="172"/></g>
    <circle class="sc-node" style="animation-delay:.3s" cx="70" cy="150" r="17" fill="var(--c1)"/><circle class="sc-node" style="animation-delay:.6s" cx="130" cy="90" r="19" fill="var(--c2)"/>
    <circle class="sc-node" style="animation-delay:.9s" cx="200" cy="120" r="17" fill="var(--c3)"/><circle class="sc-node" style="animation-delay:1.2s" cx="252" cy="60" r="15" fill="var(--c4)"/>
    <circle class="sc-node" style="animation-delay:1.4s" cx="160" cy="172" r="16" fill="var(--c6)"/>
    ${buddy("ele", 214, 188, 96, "sc-bob")}${buddy("lion", 6, 196, 86, "sc-bob", .4)}` },
  { title: "Ready to start?", sub: "Pick a buddy to learn with.", art: () => `
    <ellipse cx="160" cy="272" rx="150" ry="12" fill="var(--line)" opacity=".7"/>
    ${star(112, 14, 96, .2, "sc-bigstar")}${spark(70, 40, 20, 1.0)}${spark(236, 52, 24, 1.2)}${spark(96, 110, 16, 1.4)}${spark(222, 118, 18, 1.1)}
    ${buddy("dino", 4, 172, 60, "sc-hop", .1)}${buddy("fox", 66, 172, 60, "sc-hop", .25)}${buddy("owl", 128, 172, 60, "sc-hop", .4)}${buddy("ele", 190, 172, 60, "sc-hop", .55)}${buddy("lion", 252, 172, 60, "sc-hop", .7)}` },
];
export const STORY_MS = 2400;   // exactly one bar of the jingle (8 eighths at 100 BPM)

export function storyStep(go) {
  ensureSprite();
  let i = 0, timer = null; const last = SCENES.length - 1;
  const stage = h(".story-stage"), cap = h(".story-cap"), segs = h(".story-segs", SCENES.map(() => h("i", h("b"))));
  const cta = h("button.btn.primary.story-go", { type: "button", onclick: () => leave() }, "Let's go");
  const skip = h("button.btn.ghost.story-skip", { type: "button", onclick: () => leave() }, "Skip");
  let played = -1, gone = false;
  const speaker = (on) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16 9l5 6m0-6l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`;
  const hint = h(".story-hint", "Tap anywhere for sound");
  const snd = h("button.story-snd", { type: "button", "aria-label": "Sound", onclick: (e) => { e.stopPropagation();
    const on = !isSoundOn(); setSoundOn(on); if (on) { jingle.unlock(); played = i; jingle.playBar(i); } paintSnd(); } });
  const paintSnd = () => { const on = isSoundOn(); snd.innerHTML = speaker(on); snd.setAttribute("aria-pressed", String(on)); snd.setAttribute("aria-label", on ? "Sound on" : "Sound off"); hint.hidden = !on || jingle.ready; };
  const bar = () => { if (isSoundOn() && jingle.ready) { played = i; jingle.playBar(i); } paintSnd(); };
  // browsers only allow sound after a tap: the first tap anywhere unlocks it and joins the music at the current scene
  const unlockOnTap = () => { if (gone) return; jingle.unlock(); setTimeout(() => { if (!gone && played !== i && isSoundOn()) { played = i; jingle.playBar(i); } paintSnd(); }, 380); };
  document.addEventListener("pointerdown", unlockOnTap, { once: true, capture: true });
  const leave = () => { gone = true; clearTimeout(timer); jingle.stop(); document.removeEventListener("pointerdown", unlockOnTap, true); go("welcome"); };
  const draw = () => {
    const sc = SCENES[i];
    stage.replaceChildren(svg("svg", { viewBox: "0 0 320 290", class: `story-art s${i}`, role: "img", "aria-label": sc.title, html: sc.art() }));
    cap.replaceChildren(h("h1.story-title", sc.title), h("p.lead", sc.sub));
    [...segs.children].forEach((s, k) => { s.className = k < i ? "done" : k === i ? "now" : ""; });
    cta.hidden = i !== last; skip.hidden = i === last; clearTimeout(timer); bar();
    if (i < last && !reduced()) timer = setTimeout(() => { i++; draw(); }, STORY_MS);
  };
  const next = () => { if (i < last) { i++; draw(); } };
  const el = h(".story", { style: { "--ms": STORY_MS + "ms" } },
    h(".story-top", snd, segs), hint,
    h(".story-body", { onclick: next }, stage, cap),
    h(".foot", cta, skip));
  draw();
  return el;
}
