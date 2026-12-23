import { h, mount, fmtDate } from "./dom.js";
import { catBadge } from "./components.js";
import { star } from "./mascots.js";
import { addDays } from "../core/dates.js";
import { CATEGORIES } from "../core/models.js";
import { isDue } from "../core/progress.js";
import { svg } from "./dom.js";
import { LEVEL_NAMES } from "../core/placement.js";
import { RULE, QUIZ_LEN } from "../core/popquiz.js";
import { openPopQuiz } from "./popquiz.js";
import { trophyShelf } from "./trophy-ui.js";
import { trophySvg } from "./trophies.js";

const MEDAL_COL = { gold: "var(--gold)", silver: "#c9ced8", bronze: "#cd8a4b" };
/** Score line for every pop quiz taken, medal-coloured points, level reached under each point. */
function progressCard(app, ui) {
  const taken = app.quizzes().filter((q) => !q.skipped).slice(-12), left = app.bitesUntilQuiz();
  const next = h(".pnext", h("span.muted.small", app.quizDue() ? "Pop quiz ready" : `Next pop quiz in ${left} bite${left === 1 ? "" : "s"}`),
    h(".pbar", h("i", { style: { width: `${Math.round((RULE - left) / RULE * 100)}%` } })),
    app.quizDue() ? h("button.btn.primary", { type: "button", style: { width: "auto", padding: "7px 14px" }, onclick: () => openPopQuiz(app, () => ui.go("history")) }, "Start") : null);
  if (!taken.length) return h(".card.pgraph", h("h3", "Your progress"), next, h("p.muted.small", `Every ${RULE} bites you can take a ${QUIZ_LEN}-question pop quiz. It checks how well things are sticking, earns a gold, silver or bronze star and keeps your level right for you. Your results will chart here.`));
  const W = 320, H = 124, L = 30, R = 10, T = 12, B = 34, n = taken.length, X = (i) => (n === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (n - 1)), Y = (p) => T + (1 - p) * (H - T - B);
  const els = [[0, "0%"], [0.5, "50%"], [1, "100%"]].flatMap(([p, t]) => [svg("line", { x1: L, x2: W - R, y1: Y(p), y2: Y(p), stroke: "var(--line)", "stroke-width": 1 }), svg("text", { x: 2, y: Y(p) + 4, class: "pg-lbl" }, t)]);
  if (n > 1) els.push(svg("polyline", { points: taken.map((q, i) => `${X(i)},${Y(q.correct / q.total)}`).join(" "), fill: "none", stroke: "var(--accent)", "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }));
  taken.forEach((q, i) => { els.push(svg("circle", { cx: X(i), cy: Y(q.correct / q.total), r: 7, fill: MEDAL_COL[q.medal] || "var(--card)", stroke: q.medal ? "var(--ink)" : "var(--muted)", "stroke-width": 1.5 }),
    svg("text", { x: X(i), y: H - 16, "text-anchor": "middle", class: "pg-lbl" }, (LEVEL_NAMES[q.levelAfter] || "").slice(0, 3)), svg("text", { x: X(i), y: H - 3, "text-anchor": "middle", class: "pg-lbl" }, String(i + 1))); });
  return h(".card.pgraph", h("h3", "Your progress"), next,
    svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Pop quiz scores: ${taken.map((q) => `${q.correct} of ${q.total}`).join(", ")}` }, ...els),
    h(".pg-legend", h("span", h("i", { style: { background: MEDAL_COL.gold } }), "Gold: all right"), h("span", h("i", { style: { background: MEDAL_COL.silver } }), "Silver: 5"), h("span", h("i", { style: { background: MEDAL_COL.bronze } }), "Bronze: 4")),
    h("p.muted.small", "Dots show each pop quiz score. Under each dot: the level you were on afterwards."));
}

export function renderHistory(root, app, ui) {
  const s = app.state; if (!s.user) return mount(root, h(".card", "Nothing yet."));
  const st = app.streak(); const today = app.today(); const prog = app.progress();
  const doneDays = new Set(s.completions.map((c) => c.date));
  const strip = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const due = [...prog.values()].filter((p) => isDue(p, today)).sort((a, b) => a.dueDate - b.dueDate);
  const bestMedal = new Map(); for (const q of app.quizzes()) if (q.medal) { const o = bestMedal.get(q.date); if (!o || ["gold", "silver", "bronze"].indexOf(q.medal) < ["gold", "silver", "bronze"].indexOf(o)) bestMedal.set(q.date, q.medal); }
  const reviewed = [...prog.values()].filter((p) => p.count > 1).length;
  mount(root,
    h(".stats", stat(st.live, "day streak"), stat(st.longest, "longest"), stat(prog.size, `of ${app.topics.length} topics`), stat(reviewed, "revisited")),
    progressCard(app, ui),
    h(".card.streak14", h("h3", "14-day streak"), st.live >= 14 && h("span.crown", { title: "14 days in a row!" }, star("gold", 26)), h(".strip", Array.from({ length: 14 }, (_, i) => { const end = doneDays.has(today) ? today : addDays(today, -1), date = i < st.live ? addDays(end, i - (st.live - 1)) : null, m = date && bestMedal.get(date);
      return h("span.day", { class: i < st.live ? "on" : i === st.live && doneDays.size >= 0 ? "soon" : "", title: m ? `Day ${i + 1} · ${m} pop quiz star` : `Day ${i + 1}` }, m ? h("span.dm", star(m, 16)) : (i === 6 || i === 13) ? h("span.dm.tmark", { class: i < st.live ? "got" : "" }, miniCup()) : null); })), h("p.muted.small", st.live >= 14 ? `${st.live} days in a row. Brilliant. A trophy every 7 days.` : `${Math.min(st.live, 14)} of 14 days. ${st.live < 7 ? `Trophy 1 at day 7: ${7 - st.live} to go.` : `Trophy 2 at day 14: ${14 - st.live} to go.`}`)),
    trophyShelf(app),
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
const miniCup = () => svg("svg", { viewBox: "0 0 24 24", width: 15, height: 15, "aria-hidden": "true", html: '<path d="M7 4h10v5a5 5 0 0 1-10 0z M5 5H3v2a3 3 0 0 0 3 3 M19 5h2v2a3 3 0 0 1-3 3 M12 14v4 M8 20h8" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' });
const stat = (n, label) => h(".stat", h("b", String(n)), h("span", label));   // String(): a bare 0 would be dropped as "empty"
