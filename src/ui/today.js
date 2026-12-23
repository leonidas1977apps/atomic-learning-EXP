// Today: one full-height "bite" page at a time, in a left-sliding carousel with progressive disclosure.
// A bite unlocks only when the previous one is marked learned. The slide animation is CSS (300ms cubic ease-in-out).
import { h, mount, fmtTime } from "./dom.js";
import { star, starBurst, celebration } from "./mascots.js";
import { startTourWhenReady } from "./tour.js";
import { offerInstall } from "./install.js";
import { offerConsent } from "./consent.js";
import { track } from "../analytics.js";
import { setMapMode } from "./map.js";
import { openTopicSheet } from "./detail.js";
import { closeSheet } from "./sheet.js";
import { sfx } from "./sound.js";
import { openPopQuiz } from "./popquiz.js";
import { openTrophy } from "./trophy-ui.js";
import { QUIZ_LEN, RULE } from "../core/popquiz.js";
import { catBadge, quickRate, ytId, videoCard, precacheThumbs } from "./components.js";
import { glossify } from "./gloss.js";
import { CATEGORIES } from "../core/models.js";
import { relationsOf } from "../core/graph.js";

let tourQueued = false;
let loading = null;   // in-flight ensureSession promise
let view = null;      // { sessionId, el, refresh } kept so store updates never rebuild (and never cancel) the animation
let idx = 0, idxFor = null;

export function renderToday(root, app, ui) {
  const s = app.state;
  if (!s.user) return;
  const session = app.todaySession();
  if (!session) {
    view = null;
    loading ||= app.ensureSession().finally(() => { loading = null; });
    return mount(root, h(".card.skeleton", h("h2", "Preparing today's session…"), h("p.muted", s.settings.provider === "offline" ? "Choosing topics that build on what you know." : "Asking your LLM to write concise lessons.")));
  }
  if (view && view.sessionId === session.id && root.contains(view.el)) return view.refresh();
  view = build(root, app, ui, session.id);
  if (!s.user.toured && !tourQueued) { tourQueued = true; startTourWhenReady(app, () => { app.setToured(); track("tour_done"); offerConsent(1500); offerInstall(3500); }).finally(() => { tourQueued = false; }); }   // first run only: freeze, render everything, then coach marks
}

function build(root, app, ui, sessionId) {
  const cur = () => app.state.sessions.find((x) => x.id === sessionId);
  const n = cur().items.length;
  const unlocked = () => { const i = cur().items.findIndex((x) => x.completionStatus !== "completed"); return i < 0 ? n : i; }; // n = finish page
  if (idxFor !== sessionId) { idxFor = sessionId; idx = unlocked(); }
  idx = Math.min(idx, unlocked());

  const meta = h(".meta"); const steps = h(".steps"); const stepEls = new Map(); const earned = new Set(cur().items.filter((x) => x.completionStatus === "completed").map((x) => x.id));
  const track = h(".track");
  const slides = cur().items.map((it, i) => makeSlide(app, ui, sessionId, it, i, n, go));
  const finish = h(".slide.finish-slide", { "data-i": n });
  track.append(...slides.map((s) => s.el), finish);

  // Collapsing header: once you scroll into a bite the date, streak and help shrink away and the progress row slims down,
  // so the lesson gets the screen. It opens again when you are back at the top (or tap the slim header).
  let compact = false;
  const setCompact = (on) => { if (compact === on) return; compact = on; document.body.classList.toggle("hdr-compact", on); };
  const onScroll = (sc) => { const range = sc.scrollHeight - sc.clientHeight, y = sc.scrollTop;
    if (!compact && y > 48 && range > 260) setCompact(true); else if (compact && y < 8) setCompact(false); };
  setCompact(false);
  [...slides.map((s) => s.scroll), finish].forEach((sc) => sc.addEventListener("scroll", () => onScroll(sc), { passive: true }));
  // The finish page never scrolls: its whole design (buddy, stars, text, buttons) is scaled to fit whatever space the device gives it.
  function fitFinish() {
    const card = finish.querySelector(".finish-card"); if (!card || !finish.clientWidth) return;
    const W = Math.min(finish.clientWidth, 560) - 24, H = finish.clientHeight - 56;   // room left under the content for the menu chevron
    const s = Math.max(0.45, Math.min(1.12, W / 360, H / card.offsetHeight));   // never larger than 1.12x, so wide screens keep a phone-sized card
    card.style.setProperty("--fs", s.toFixed(3));
  }
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(fitFinish).observe(finish);
  let lastIdx = idx;
  function go(i) {
    if (i > unlocked()) return;                       // progressive disclosure: locked until previous bite is learned
    idx = i; paint(); (i === n ? finish : slides[i].scroll).scrollTo?.(0, 0);
  }
  function paint() {
    if (idx !== lastIdx) { lastIdx = idx; setCompact(false); if (idx === n) { setTimeout(() => sfx.finish(app.todaySession()?.items.filter((x) => x.completionStatus === "completed").length || 3), 450); const tr = app.unseenTrophy(); if (tr) setTimeout(() => { if (document.body.classList.contains("on-finish")) openTrophy(app, tr); }, 3200); } }
    document.body.classList.toggle("on-finish", idx === n);   // finish page goes full-screen: no header, no tab bar
    if (idx !== n) document.body.classList.remove("nav-open");
    track.style.transform = `translate3d(${-idx * 100}%, 0, 0)`;   // GPU-composited: only transform + opacity animate
    [...slides.map((s) => s.el), finish].forEach((el, i) => { el.inert = i !== idx; el.setAttribute("aria-hidden", i !== idx); });
    const u = unlocked(); const session = cur();
    session.items.forEach((it, i) => {
      const state = it.completionStatus === "completed" ? "done" : i === u ? "now" : "lock";
      let b = stepEls.get(it.id);
      if (!b) { b = h("button.step", { onclick: () => go(i) }, h("i"), h("span.lab")); stepEls.set(it.id, b); }   // built once, so a running animation is never restarted by a re-render
      const prev = b.dataset.state;
      b.className = `step ${state} ${i === idx ? "cur" : ""} ${b.classList.contains("pop") ? "pop" : ""}`.replace(/\s+/g, " ").trim();
      b.disabled = i > u;
      b.setAttribute("aria-label", `Bite ${i + 1}${state === "done" ? " (completed, gold star)" : state === "lock" ? " (locked)" : ""}`);
      if (prev !== state) {
        b.dataset.state = state;
        const sw = h("span.sw", star(state === "done" ? "gold" : state === "now" ? "silver" : "faded", 24));
        b.querySelector(".lab").replaceChildren(sw, String(i + 1));
        if (state === "done" && prev) { b.classList.add("pop"); starBurst(sw); sfx.star(); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("pop"), 1800); }   // celebrate only the moment it's earned
      }
    });
    if (!steps.children.length) mount(steps, session.items.map((it) => stepEls.get(it.id)));
    const st = app.streak(); const done = session.items.filter((x) => x.completionStatus === "completed").length;
    const medalToday = app.quizzes().filter((q) => q.date === app.today() && q.medal).map((q) => q.medal).sort((a, b) => ["gold", "silver", "bronze"].indexOf(a) - ["gold", "silver", "bronze"].indexOf(b))[0];
    mount(meta, st.live ? h("span.streak", `🔥 ${st.live}`, medalToday ? h("span.medal", { title: `${medalToday} replay star` }, star(medalToday, 15)) : null) : null, h("span", fmtTime(session.totalEstimatedSec)));
    if (idx === n && !paint.shown) { paint.shown = true; setTimeout(() => finish.querySelector('.cel')?.play?.(), 450); }
    const shown = session.items[Math.min(idx, n - 1)], st0 = shown && app.graph.byId.get(shown.topicId);   // header always names the bite on screen
    titleEl.textContent = done === n || idx === n ? "Today's session" : st0 ? `${CATEGORIES[st0.category].label} · ${st0.title}` : session.theme;
  }
  function refresh() {
    const session = cur();
    if (app.state.user?.audience !== "u16") precacheThumbs(session.items.map((x) => x.videoUrl));   // warm every thumbnail for today's bites up front
    slides.forEach((s, i) => s.update(session.items[i], unlocked()));
    mount(finish, finishPage(app, ui)); fitFinish();
    if (idx > unlocked()) idx = unlocked();
    paint();
  }

  const session = cur();
  const titleEl = h("h1", session.theme);
  const el = h(".today", { onclick: (e) => { if (compact && e.target.closest(".hero") && !e.target.closest("button")) (idx === n ? finish : slides[idx].scroll).scrollTo?.({ top: 0, behavior: "smooth" }); } },
    h("header.hero", h(".kickrow", h(".kicker", new Date(app.today() + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })), meta),
      titleEl, steps, h(".steps-help", h("button.help-btn", { type: "button", "aria-expanded": "false", onclick: (e) => { const p = e.currentTarget.nextSibling; const open = p.hidden; p.hidden = !open; e.currentTarget.setAttribute("aria-expanded", String(open)); } }, h("span.q", "?"), "What do these stars mean?"),
        h(".help-panel", { hidden: true }, h("p", "Each star is one bite in today's session."), h("ul", h("li", h("b", "Gold"), " – you've learned it."), h("li", h("b", "Silver"), " – it's your next one. Tap Mark as learned when you're done."), h("li", h("b", "Faded"), " – locked until you finish the one before.")), h("p", "Finish all three to complete today and keep your streak going.")))),
    session.aiError && h(".note-warn", `LLM unavailable (${session.aiError}); showing built-in lessons.`),
    h(".carousel", track));
  mount(root, el);
  // first paint without animation (e.g. returning from another tab), then enable the 300ms slide
  track.style.transition = "none"; refresh(); void track.offsetWidth; track.style.transition = "";
  return { sessionId, el, refresh };
}

function makeSlide(app, ui, sessionId, it0, i, n, go) {
  const kids = app.state.user?.audience === "u16";
  const topic = app.graph.byId.get(it0.topicId); const color = CATEGORIES[topic.category].color;
  const rel = relationsOf(app.graph, topic.id);
  const learned = (id) => app.progress().has(id);
  const bar = h(".slide-bar");
  const scroll = h(".slide-scroll");
  const el = h("article.slide.bite", { "data-i": i, style: { "--c": color } }, scroll, bar);
  const fits = [
    rel.prerequisites.length ? h(".fit", h("h4", "Before this"), rel.prerequisites.map((p) =>
      h("button.fit-row", { onclick: () => ui.openTopic(p.id) }, h("b", p.title, learned(p.id) && h("em.ok", " ✓ learned")), h("span", p.summary)))) : null,
    (rel.children.length || rel.related.length) ? h(".fit", h("h4", "Where it leads"),
      h(".chips", [...rel.children, ...rel.related.filter((r) => !rel.children.includes(r))].slice(0, 6).map((c) =>
        h("button.chip", { style: { "--c": CATEGORIES[c.category].color }, onclick: () => ui.openTopic(c.id) }, c.title)))) : null,
  ].filter(Boolean);
  // beginners see the everyday explanation first, then the compact headline; everyone else gets the headline first
  const lv = app.state.user?.level; const level = lv?.categories?.[topic.category] ?? lv?.overall ?? 1;
  let built = null;
  const draw = (it) => {
    const vid = ytId(it.videoUrl); const seen = new Set();
    const plainText = it.plain || topic.lesson.plain;
    const insight = h("p.insight" + (level <= 1 ? ".sub" : ""), glossify(it.coreInsight, seen));
    const plain = plainText && h(".plain", h("b", "In plain terms"), h("p", plainText));
    mount(scroll,
      h(".row", catBadge(topic.category), it.kind === "review" && h("span.tag.review", "Quick revisit"), it.source === "ai" && h("span.tag", "AI")),
      h("h2.title", topic.title),
      it.connection && h(".link", { onclick: () => it.connection.topicId && it.connection.topicId !== topic.id && ui.openTopic(it.connection.topicId) }, "↳ ", it.connection.text),
      level <= 1 ? [plain, insight] : [insight, plain],
      h("section", h("h4", "Key facts"), h("ol.facts", it.keyFacts.map((f) => h("li", h("span", glossify(f, seen)))))),
      vid && !kids && h("section.learn", h("h4", "Optional: watch more"), videoCard({ url: it.videoUrl, title: it.videoTitle || topic.title, meta: it.videoMeta })),
      h("section", h("h4", "Why it matters"), h("p.body", glossify(it.whyItMatters, seen))),
      h("section.habit", h("h4", "Atomic habit"), h("p.body", it.atomicHabit)),
      fits.length ? h("details.more", h("summary", "Connections"), fits) : null);
    built = it.videoUrl || "";
  };
  const update = (it, unlockedIdx) => {
    if (built === null || built !== (it.videoUrl || "")) draw(it);
    const completed = it.completionStatus === "completed";
    const last = i === n - 1;
    const back = i > 0 ? () => go(i - 1) : null;
    const row = (primary) => h(".cta-row", back && h("button.back-link", { type: "button", onclick: back }, "← Back"), primary);
    if (completed) mount(bar, row(h("button.btn.primary", { onclick: () => go(i + 1) }, last ? "Finish session" : "Next bite →")));   // only seen when revisiting a finished bite
    else if (!bar.querySelector(".quick-rate")) mount(bar, row(h("button.btn.primary", { onclick: () =>
      // one tap on a rating saves it and slides straight to the next bite (or the finish page)
      mount(bar, quickRate({ onBack: back, onRate: (r) => { app.completeItem(it.id, r); go(i + 1); } })) }, "Mark as learned")));
  };
  return { el, scroll, update };
}

function finishPage(app, ui) {
  const st = app.streak(); const { suggestions } = app.mapState();
  const mine = new Set(app.state.user?.preferredCategories || []);
  const next = (suggestions.find((c) => mine.has(c.topic.category)) || suggestions[0])?.topic;     // prefer a subject they chose
  const ses = app.todaySession(); const doneToday = ses ? ses.items.filter((x) => x.completionStatus === "completed").length : 0;
  return h(".finish-card", celebration(app.state.user?.mascot || "owl", { tier: "session", auto: false, count: doneToday }), h("h2", "Session complete"),
    h("p.lead", `${st.live} day${st.live === 1 ? "" : "s"} in a row. Longest: ${st.longest}.`),
    (() => { const left = 7 - (st.live % 7); return h("p.trophy-hint", left === 7 ? "Trophy earned! Come back tomorrow to start the next one." : `Come back tomorrow: ${left} more day${left === 1 ? "" : "s"} to your ${st.live >= 7 ? "next" : "first"} trophy.`); })(),
    app.quizDue() ? h(".popcard", h("b", "Replay time!"), h("p", `See how much stayed with you from your last ${RULE} bites. ${QUIZ_LEN} quick questions, skip any time.`),
      h(".row2", h("button.btn.primary", { type: "button", onclick: () => openPopQuiz(app) }, "Start replay"), h("button.textlink", { type: "button", onclick: (e) => { e.currentTarget.closest(".popcard").remove(); } }, "Not now")))
    : next && h("button.teaser", { type: "button", style: { "--c": CATEGORIES[next.category].color }, onclick: () => openTopicSheet(app, next.id, ui, {
        onStart: async () => { const s = await app.moreSession(next.id); closeSheet(); if (!s) ui.go("today"); },     // the topic they just read about leads the next session
        onKnown: async () => { app.completeTopic(next.id, { confidence: 3 }); closeSheet(); await app.moreSession(); } }) },
      h("span.t-kicker", "Coming up next"), h("b", next.title), h("span.t-sub", next.lesson.plain || next.lesson.coreInsight)),
    h("button.btn.primary", { onclick: () => { setMapMode("mine"); ui.go("map"); } }, "See your knowledge map"),
    h("button.textlink", { type: "button", onclick: async (e) => { const b = e.currentTarget; b.disabled = true; const s = await app.moreSession(); if (!s) { b.disabled = false; b.textContent = "You've learned everything on offer for now"; } } }, h("span", "Still hungry for more?"), h("span.sep", "›"), h("span", "Start next session")));
}
