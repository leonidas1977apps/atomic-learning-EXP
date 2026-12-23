import { h, svg, mount } from "./dom.js";

/** Trophy icon. kind: "silver" (upcoming) | "gold" (earned). Gradients live in index.html. */
export function trophy(kind = "silver", size = 18) {
  const fill = `url(#g-${kind})`, stroke = kind === "gold" ? "#a86300" : "#6f7683";
  const p = (d, extra = {}) => svg("path", { d, fill, stroke, "stroke-width": 1.2, "stroke-linejoin": "round", "stroke-linecap": "round", ...extra });
  return svg("svg.trophy", { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true", class: `trophy ${kind}` },
    p("M7 3.5h10v5.2a5 5 0 0 1-10 0z"),
    p("M7 5.5H4.2v1.6A3.4 3.4 0 0 0 7.6 10.5M17 5.5h2.8v1.6a3.4 3.4 0 0 1-3.4 3.4", { fill: "none" }),
    p("M12 13.7V17M9.2 20.5h5.6M10.2 17h3.6v3.5h-3.6z"));
}
import { CATEGORIES } from "../core/models.js";

export const ytId = (u) => (u || "").match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/)?.[1] || null;
// hqdefault always exists (480x360 with letterbox bars); the 16:9 container + object-fit:cover crops the bars away
export const thumbUrl = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const warmed = new Set();
/** Pre-cache thumbnails so the preview is already painted when a bite slides in. */
export function precacheThumbs(urls) {
  for (const u of urls) { const id = ytId(u); if (id && !warmed.has(id)) { warmed.add(id); const im = new Image(); im.decoding = "async"; im.src = thumbUrl(id); } }
}

/** Video card: pre-cached thumbnail at container width; tapping plays it in place with YouTube's embedded player. */
export function videoCard({ url, title, meta }) {
  const id = ytId(url); if (!id) return null;
  // Always labelled optional (it is not part of the 2-3 minute session) and shows a loading state while the player starts.
  const thumb = h(".thumb");
  mount(thumb, h("button.poster", { type: "button", "aria-label": `Play optional video: ${title}`, onclick: play },
    h("img", { src: thumbUrl(id), alt: "", loading: "eager", decoding: "async", width: 480, height: 270 }), h("span.play", "▶"),
    h("span.dur", meta?.minutes ? `Optional · ${meta.minutes} min` : "Optional")));
  function play() {
    const frame = h("iframe", { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`, title,
      allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" });
    const cover = h(".loading", h("i.spin"), h("span", "Loading video…"));
    frame.addEventListener("load", () => { frame.classList.add("ready"); setTimeout(() => cover.remove(), 250); });
    // the thumbnail stays underneath until the player has loaded, so there is never a black box
    mount(thumb, h("img.under", { src: thumbUrl(id), alt: "", width: 480, height: 270 }), frame, cover);
    setTimeout(() => { if (cover.isConnected) cover.replaceChildren(h("a", { href: `https://www.youtube.com/watch?v=${id}`, target: "_blank", rel: "noopener noreferrer" }, "Taking a while? Open on YouTube ↗")); }, 6000);
  }
  return h(".video-card", thumb,
    h(".vc-info", h("b", title), h("span.muted", meta?.channel ? `${meta.channel} · ` : "", h("a", { href: `https://www.youtube.com/watch?v=${id}`, target: "_blank", rel: "noopener noreferrer" }, "Open on YouTube ↗"))));
}

/** Under-16 video card. Privacy first: nothing is requested from YouTube until the child taps. The poster is our own artwork (no YouTube thumbnail),
 *  and the player uses the no-cookie domain with suggestions limited to the same channel. No outbound YouTube link. */
export function kidsVideoCard({ url, title, meta }) {
  const id = ytId(url); if (!id) return null;
  const thumb = h(".thumb.kv");
  mount(thumb, h("button.poster.kv-poster", { type: "button", "aria-label": `Play optional video: ${title}`, onclick: play },
    h("span.kv-art", h("span.play", "▶")), h("span.kv-title", title), h("span.dur", meta?.minutes ? `Optional · ${meta.minutes} min` : "Optional")));
  function play() {
    const frame = h("iframe", { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1&iv_load_policy=3&cc_load_policy=0`, title,
      allow: "autoplay; encrypted-media; fullscreen", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" });
    const cover = h(".loading", h("i.spin"), h("span", "Loading video…"));
    frame.addEventListener("load", () => { frame.classList.add("ready"); setTimeout(() => cover.remove(), 250); });
    mount(thumb, frame, cover);
  }
  return h(".video-card.kv-card", thumb,
    h(".vc-info", h("b", title), h("span.muted", meta?.channel ? `${meta.channel} · ` : "", "Plays from YouTube when you tap")));
}

export const catBadge = (cat) => h("span.badge", { style: { "--c": CATEGORIES[cat].color } }, CATEGORIES[cat].label);
export const diffDots = (d) => h("span.diff", { title: `Difficulty ${d}/3` }, [1, 2, 3].map((i) => h("i", { class: i <= d ? "on" : "" })));
export const topicChip = (topic, onOpen, state) =>
  h("button.chip", { style: { "--c": CATEGORIES[topic.category].color }, class: state || "", onclick: () => onOpen(topic.id) }, topic.title);

/** One-tap rating: tapping a choice saves and moves on. No text box in the main flow. */
export function quickRate({ onRate, onBack }) {
  const opt = (label, v, cls = "") => h("button.rate-btn", { class: cls, type: "button", onclick: () => onRate({ confidence: v, notes: "" }) }, label);
  return h(".quick-rate", h("p.hint", "How well do you know it?"),
    h(".cta-row", onBack && h("button.back-link", { type: "button", onclick: onBack }, "← Back"),
      h(".rate-row", opt("Shaky", 1), opt("Got it", 2), opt("Solid", 3))));
}

/** Confidence + optional note, then save. Used by Topic Detail. */
export function completionPanel({ label, onSave, onBack }) {
  let conf = 2;
  const note = h("input.note", { placeholder: "Optional note (one line)", maxlength: 140 });
  const chips = [["Shaky", 1], ["Got it", 2], ["Solid", 3]].map(([t, v]) =>
    h("button.seg", { class: v === 2 ? "on" : "", onclick: (e) => { conf = v; chips.forEach((c) => c.classList.remove("on")); e.currentTarget.classList.add("on"); } }, t));
  return h(".confirm", h(".seg-row", h("span.hint", "How well do you know it?"), h(".segs", chips)), note,
    h(".cta-row", onBack && h("button.back-link", { type: "button", onclick: onBack }, "← Back"),
      h("button.btn.primary", { onclick: () => onSave({ confidence: conf, notes: note.value.trim() }) }, label)));
}
