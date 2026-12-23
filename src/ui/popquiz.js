// Pop quiz (rule of 9): a short, skippable multiple-choice check on the last bites. Same look as the starting-point quiz.
import { h, mount } from "./dom.js";
import { star, celebration } from "./mascots.js";
import { CATEGORIES } from "../core/models.js";
import { LEVEL_NAMES } from "../core/placement.js";
import { QUIZ_LEN } from "../core/popquiz.js";
import { sfx } from "./sound.js";
import { jingle } from "./sound.js";

const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const MEDAL_TEXT = { gold: ["Gold star!", "Every single one. Brilliant."], silver: ["Silver star!", "Nearly perfect. Really strong."], bronze: ["Bronze star!", "A solid result. It is sticking."], none: ["Good effort", "Some of it needs another look. That is how learning works."] };

export function openPopQuiz(app, onClose = () => {}) {
  if (document.querySelector(".pq")) return;
  jingle.unlock();   // this runs from a tap, so sound is allowed from here on
  const qs = app.buildQuiz(); if (!qs.length) return;
  let i = 0, correct = 0, locked = false;
  const root = h(".pq", { role: "dialog", "aria-modal": "true", "aria-label": "Pop quiz" });
  const close = () => { root.classList.remove("in"); document.body.classList.remove("pq-open"); setTimeout(() => root.remove(), 250); onClose(); };
  const skip = () => { app.skipQuiz(); close(); };

  function question() {
    const q = qs[i], cat = CATEGORIES[q.category] || { label: "", color: "var(--accent)" };
    const opts = shuffle(q.options.map((text, k) => ({ text, ok: k === q.answer })));
    const btns = opts.map((o) => h("button.opt", { type: "button", onclick: () => pick(o, btns) }, o.text));
    const pick = (o, all) => { if (locked) return; locked = true; if (o.ok) { correct++; sfx.star(); }
      all.forEach((b, k) => { if (opts[k].ok) b.classList.add("right"); else if (opts[k] === o) b.classList.add("wrong"); else b.classList.add("dim"); });
      setTimeout(() => { locked = false; i++; i < qs.length ? question() : result(); }, o.ok ? 650 : 1100); };
    mount(root, h(".pq-body",
      h(".pq-top", h("b", "Pop quiz"), h("span.spacer"), h("button.textlink.pq-skip", { type: "button", onclick: skip }, "Skip quiz")),
      h(".qprog", h("i", { style: { width: `${Math.round(i / qs.length * 100)}%` } })),
      h(".qmeta", h("span.badge", { style: { "--c": cat.color } }, cat.label), h("span.muted", `Question ${i + 1} of ${qs.length}`)),
      h("h2.q", q.q), h(".options", btns),
      h("button.btn.ghost", { type: "button", onclick: () => pick({ ok: false, text: "" }, btns) }, "I'm not sure")));
  }

  function result() {
    const r = app.finishQuiz(qs, correct), key = r.medal || "none", [title, sub] = MEDAL_TEXT[key];
    const names = r.moved.map((c) => CATEGORIES[c]?.label || c).join(", "), lvl = LEVEL_NAMES[r.after[r.moved[0]]];
    const verdict = r.verdict === "up" ? (r.moved.length ? `You are moving up to ${lvl} in ${names}. New topics will go a little deeper.` : "You are already at the top level in these subjects. New topics will go deeper still.")
      : r.verdict === "down" ? (r.moved.length ? `We will ease back to ${lvl} in ${names} and build a stronger base. That is how it sticks.` : "We will stay at your starting level and revisit the basics.")
      : "You are right where you should be. Keep going.";
    setTimeout(() => sfx.medal(key), 120);
    const hasCel = !!r.medal;
    mount(root, h(".pq-body.pq-result",
      r.medal ? h(".pq-cel", celebration(app.state.user?.mascot || "owl", { tier: "session", auto: false, count: 1, kind: r.medal })) : h(".pq-medal", { class: key }, star("faded", 120)),
      h("h1", title), h("p.lead", sub), h("p.pq-score", `${correct} of ${qs.length} right`),
      h(".card.pq-verdict", h("b", r.verdict === "up" ? "Level up" : r.verdict === "down" ? "Back to basics" : "Steady"), h("p", verdict)),
      r.medal ? h("p.muted.small", "Your star now shines on your streak.") : null,
      h(".foot", h("button.btn.primary", { type: "button", onclick: close }, "Done"))));
    if (hasCel) setTimeout(() => root.querySelector(".cel")?.play?.(), 80);
  }

  document.body.append(root); document.body.classList.add("pq-open"); requestAnimationFrame(() => root.classList.add("in")); question();
}
