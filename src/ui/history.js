import { h, mount, fmtDate } from "./dom.js";
import { catBadge } from "./components.js";
import { star } from "./mascots.js";
import { addDays } from "../core/dates.js";
import { CATEGORIES } from "../core/models.js";
import { isDue } from "../core/progress.js";

export function renderHistory(root, app, ui) {
  const s = app.state; if (!s.user) return mount(root, h(".card", "Nothing yet."));
  const st = app.streak(); const today = app.today(); const prog = app.progress();
  const doneDays = new Set(s.completions.map((c) => c.date));
  const strip = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const due = [...prog.values()].filter((p) => isDue(p, today)).sort((a, b) => a.dueDate - b.dueDate);
  const reviewed = [...prog.values()].filter((p) => p.count > 1).length;
  mount(root,
    h(".stats", stat(st.live, "day streak"), stat(st.longest, "longest"), stat(prog.size, `of ${app.topics.length} topics`), stat(reviewed, "revisited")),
    h(".card.streak14", h("h3", "14-day streak"), st.live >= 14 && h("span.crown", { title: "14 days in a row!" }, star("gold", 26)), h(".strip", Array.from({ length: 14 }, (_, i) => h("span.day", { class: i < st.live ? "on" : i === st.live && doneDays.size >= 0 ? "soon" : "", title: `Day ${i + 1}` }))), h("p.muted.small", st.live >= 14 ? "14 days in a row. Brilliant." : `${Math.min(st.live, 14)} of 14 days. Learn something each day to fill the next one.`)),
    due.length ? h(".card", h("h3", `Due for review (${due.length})`), h(".chips", due.slice(0, 12).map((p) => {
      const t = app.graph.byId.get(p.topicId); return h("button.chip", { style: { "--c": CATEGORIES[t.category].color }, onclick: () => ui.openTopic(t.id) }, t.title);
    }))) : null,
    h("h3.sec", "Sessions"),
    s.sessions.length ? [...s.sessions].reverse().map((x) => h(".card.session",
      h(".row", h("b", fmtDate(x.date)), h("span.spacer"), h("span.tag", { class: x.status }, x.status.replace("_", " "))),
      h("p.muted", x.theme),
      x.items.map((it) => { const t = app.graph.byId.get(it.topicId);
        return h(".hrow", { onclick: () => ui.openTopic(t.id) }, h("span.mark", it.completionStatus === "completed" ? "✓" : "○"), h("span", t.title), it.kind === "review" && h("span.tag.review", "Review"), h("span.spacer"), catBadge(t.category)); })))
      : h("p.muted", "Your sessions will appear here."));
}
const stat = (n, label) => h(".stat", h("b", String(n)), h("span", label));   // String(): a bare 0 would be dropped as "empty"
