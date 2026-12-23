import { h, mount, fmtDate } from "./dom.js";
import { openSheet, closeSheet } from "./sheet.js";
import { CATEGORIES } from "../core/models.js";
import { catBadge, diffDots, topicChip, completionPanel, videoCard, kidsVideoCard } from "./components.js";
import { relationsOf } from "../core/graph.js";
import { INTERVALS, isDue } from "../core/progress.js";
import { videoSearchUrl } from "../core/sessionEngine.js";
import { dayIndex } from "../core/dates.js";

/** Bottom-sheet Topic Detail. */
/** `flow` (optional) is used from the finish page: { onStart, onKnown } turns the main button into "Start this session" with "I already know this" as a quiet link beneath. */
export function openTopicSheet(app, topicId, ui, flow = null) {
  const body = h(".sheet-body"); const stack = []; let current = topicId;   // stack lets "Back" retrace topics opened from inside the sheet
  const open = (id) => { stack.push(current); render(id); }; const back = () => render(stack.pop());
  const render = (id) => { current = id;
    const t = app.graph.byId.get(id); const rel = relationsOf(app.graph, id);
    const p = app.progress().get(id); const s = app.state;
    const item = [...s.sessions].reverse().flatMap((x) => x.items).find((i) => i.topicId === id);
    const lesson = item ? { coreInsight: item.coreInsight, keyFacts: item.keyFacts, whyItMatters: item.whyItMatters, atomicHabit: item.atomicHabit, plain: item.plain || t.lesson.plain } : t.lesson;
    const kids = s.user?.audience === "u16";
    const mine = s.completions.filter((c) => c.topicId === id).reverse();
    const group = (title, topics) => topics.length ? h(".group", h("h4", title), h(".chips", topics.map((x) => topicChip(x, open, app.progress().has(x.id) ? "learned" : "")))) : null;
    body.style.setProperty("--c", CATEGORIES[t.category].color);
    const slot = h(".actions");
    const showPanel = () => mount(slot, completionPanel({ label: p ? "Save review" : "Save", onSave: (r) => { app.completeTopic(id, r); render(id); } }));
    if (flow && !p) mount(slot, h("button.btn.primary", { type: "button", onclick: (e) => { e.currentTarget.disabled = true; e.currentTarget.textContent = "Starting…"; flow.onStart(); } }, "Start this session"),
      h("button.textlink", { type: "button", onclick: (e) => { e.currentTarget.disabled = true; flow.onKnown(); } }, "I already know this"));
    else mount(slot, h("button.btn.primary", { onclick: showPanel }, p ? "Review again" : "I already know this"));
    mount(body,
      stack.length ? h("button.back-link.sheet-back", { type: "button", onclick: back }, "← Back") : null,
      h(".row", catBadge(t.category), diffDots(t.difficulty), p && h("span.tag", p.count > 1 ? `Reviewed ${p.count - 1}×` : "Learned"), p && isDue(p, app.today()) && h("span.tag.review", "Due for review")),
      h("h2.title", t.title), h("p.insight", lesson.coreInsight), lesson.plain && h(".plain", h("b", "In plain terms"), h("p", lesson.plain)),
      h("ul.facts", lesson.keyFacts.map((f) => h("li", f))),
      h(".pair", h(".mini", h("b", "Why it matters"), h("p", lesson.whyItMatters)), h(".mini.habit", h("b", "Atomic habit"), h("p", lesson.atomicHabit))),
      kids ? (t.video ? kidsVideoCard({ url: `https://www.youtube.com/watch?v=${t.video.id}`, title: t.video.title, meta: { channel: t.video.channel, minutes: t.video.minutes } }) : null)
      : t.video || item?.videoUrl
        ? videoCard({ url: item?.videoUrl || `https://www.youtube.com/watch?v=${t.video.id}`, title: item?.videoTitle || t.video.title, meta: item?.videoMeta || { channel: t.video?.channel, minutes: t.video?.minutes } })
        : h("a.video", { href: videoSearchUrl(t.title), target: "_blank", rel: "noopener" }, "▶ Search YouTube for this topic"),
      slot,
      group("Before this", rel.prerequisites), group("Part of", rel.parent ? [rel.parent] : []),
      group("Go deeper", rel.children), group("Similar topics", rel.siblings), group("Related", rel.related),
      p && h(".group", h("h4", "Next review"), h("p.muted", (() => { const d = Math.max(0, p.dueDate - dayIndex(app.today())); return isDue(p, app.today()) ? "Ready to review now." : d <= 1 ? "Come back tomorrow to review this." : `Come back in about ${d} days to review this.`; })())),
      mine.length ? h(".group", h("h4", "Your completions"), mine.map((c) => h(".hist", h("span", fmtDate(c.date)), h("span.muted", ["", "Shaky", "Got it", "Solid"][c.confidenceRating]), c.notes && h("em", `“${c.notes}”`)))) : null);
    body.classList.remove("swap"); void body.offsetWidth; body.classList.add("swap");   // soft 300ms cross-fade when navigating inside the sheet
    body.closest(".sheet-scroll")?.scrollTo(0, 0);
  };
  render(topicId);
  openSheet(body);
  return closeSheet;
}
