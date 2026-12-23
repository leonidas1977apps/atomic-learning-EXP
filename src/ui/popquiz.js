// Pop quiz (rule of 9): a short, skippable multiple-choice check on the last bites. Same look as the starting-point quiz.
import { h, mount } from "./dom.js";
import { star, celebration } from "./mascots.js";
import { CATEGORIES } from "../core/models.js";
import { LEVEL_NAMES } from "../core/placement.js";
import { QUIZ_LEN } from "../core/popquiz.js";
import { sfx } from "./sound.js";
import { track } from "../analytics.js";
import { jingle } from "./sound.js";
import { openTopicSheet } from "./detail.js";

const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const MEDAL_TEXT = { gold: ["Gold star", "Every single one stayed with you."], silver: ["Silver star", "Nearly all of it stayed with you."], bronze: ["Bronze star", "A good amount stayed with you."], none: ["Every replay helps", "Some of it can use another look. That is how learning works."] };

export function openPopQuiz(app, onClose = () => {}) {
  if (document.querySelector(".pq")) return;
  jingle.unlock();   // this runs from a tap, so sound is allowed from here on
  const qs = app.buildQuiz(); if (!qs.length) return; track("replay_start");
  let i = 0, correct = 0, locked = false; const answers = [];
  const root = h(".pq", { role: "dialog", "aria-modal": "true", "aria-label": "Replay" });
  const close = () => { root.classList.remove("in"); document.body.classList.remove("pq-open"); setTimeout(() => root.remove(), 250); onClose(); };
  const skip = () => { app.skipQuiz(); close(); };

  function question() {
    const q = qs[i], cat = CATEGORIES[q.category] || { label: "", color: "var(--accent)" };
    const opts = shuffle(q.options.map((text, k) => ({ text, ok: k === q.answer })));
    const btns = opts.map((o) => h("button.opt", { type: "button", onclick: () => pick(o, btns) }, o.text));
    const pick = (o, all) => { if (locked) return; locked = true; answers.push({ q, chosen: o.text, ok: o.ok }); if (o.ok) { correct++; sfx.star(); }
      all.forEach((b, k) => { if (opts[k].ok) b.classList.add("right"); else if (opts[k] === o) b.classList.add("wrong"); else b.classList.add("dim"); });
      setTimeout(() => { locked = false; i++; i < qs.length ? question() : result(); }, o.ok ? 650 : 1100); };
    mount(root, h(".pq-body",
      h(".pq-top", h("b", "Replay"), h("span.muted.small.pq-strap", "How much stayed with you?"), h("span.spacer"), h("button.textlink.pq-skip", { type: "button", onclick: skip }, "Skip")),
      h(".qprog", h("i", { style: { width: `${Math.round(i / qs.length * 100)}%` } })),
      h(".qmeta", h("span.badge", { style: { "--c": cat.color } }, cat.label), h("span.muted", `Question ${i + 1} of ${qs.length}`)),
      h("h2.q", q.q), h(".options", btns),
      h("button.btn.ghost", { type: "button", onclick: () => pick({ ok: false, text: "" }, btns) }, "I'm not sure")));
  }

  function result() {
    const r = app.finishQuiz(qs, correct), key = r.medal || "none", [title, sub] = MEDAL_TEXT[key];
    const label = (c) => CATEGORIES[c]?.label || c;
    const names = r.moved.map(label).join(", "), lvl = LEVEL_NAMES[r.after[r.moved[0]]];
    const weak = [...new Set(answers.filter((a) => !a.ok).map((a) => label(a.q.category)))].join(", ");
    setTimeout(() => sfx.medal(key), 120);
    // Level advice: moving up is applied; stepping down is only offered, and the learner chooses.
    const adviceBox = h(".card.pq-verdict");
    const paint = (head, text, extra) => mount(adviceBox, h("b", head), h("p", text), extra || null);
    if (r.verdict === "up") paint("You're on track", r.moved.length ? `That is all sinking in nicely. We are moving you up to ${lvl} in ${names}, so new topics will go a little deeper.` : "That is all sinking in nicely, and you are already at the top level in these subjects. New topics will go deeper still.");
    else if (r.verdict === "same") paint("Steady progress", `A good chunk stayed with you${weak ? `. ${weak} could use another look` : ""}. Keep going at this level, or try a replay again later.`);
    else if (!r.canStepDown) paint("Building the basics", "A bit slipped away, which is completely normal at the start. We will keep revisiting the basics until they settle in.");
    else {
      const cats = r.cats.filter((c) => (app.state.user.level.categories[c] ?? 1) > 1);
      const done = h("p.muted.small", { hidden: true });
      const btns = h(".row2",
        h("button.btn.primary", { type: "button", onclick: () => { const x = app.stepDown(cats); btns.remove(); done.hidden = false; done.textContent = `Done. You are now at ${LEVEL_NAMES[x.after[x.moved[0]]]} in ${x.moved.map(label).join(", ")}, with room to build a stronger base.`; } }, "Go back a level"),
        h("button.btn.ghost", { type: "button", onclick: () => { btns.remove(); done.hidden = false; done.textContent = "No problem. We will keep your level and bring these topics back soon."; } }, "Keep my level"));
      paint("Room to take it easy", `A bit slipped away${weak ? `, mostly in ${weak}` : ""}, which is normal. You might like to go back a level and give yourself more room to learn. It is up to you.`, [btns, done]);
    }
    // Per-question summary: what you got right and wrong, with a way back into the lesson.
    const review = h(".card.pq-review", h("h3", "Your answers"),
      answers.map((a) => { const t = app.graph.byId.get(a.q.topicId);
        return h(".pq-row", { class: a.ok ? "ok" : "bad" }, h("span.pq-mark", a.ok ? "✓" : "✗"),
          h(".pq-info", h("b", t?.title || ""), a.ok ? null : h("span.muted.small", `Right answer: ${a.q.options[a.q.answer]}`)),
          t && h("button.btn.ghost.pq-re", { type: "button", onclick: () => openTopicSheet(app, t.id) }, "Read it again")); }));
    mount(root, h(".pq-body.pq-result",
      r.medal ? h(".pq-cel", celebration(app.state.user?.mascot || "owl", { tier: "session", auto: false, count: 1, kind: r.medal })) : h(".pq-medal", { class: key }, star("faded", 120)),
      h("p.kicker", "Your replay"), h("h1", title), h("p.lead", sub), h("p.muted.small", "Here is what stayed with you."), h("p.pq-score", `${correct} of ${qs.length} right`),
      adviceBox, review,
      r.medal ? h("p.muted.small", "Your star now shines on your streak.") : null,
      h(".foot", h("button.btn.primary", { type: "button", onclick: close }, "Done"))));
    if (r.medal) setTimeout(() => root.querySelector(".cel")?.play?.(), 80);
  }

  document.body.append(root); document.body.classList.add("pq-open"); requestAnimationFrame(() => root.classList.add("in")); question();
}
