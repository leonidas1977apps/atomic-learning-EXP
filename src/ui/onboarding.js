// First-run flow: welcome -> profile (name + interests) -> placement quiz -> result.
import { h, mount } from "./dom.js";
import { CATEGORIES } from "../core/models.js";
import { setAudience, previewAudience, applyTheme } from "./theme.js";
import { MASCOTS, mascotSvg } from "./mascots.js";
import { track } from "../analytics.js";
import { activePack } from "../core/pack.js";
import { storyStep } from "./story.js";
import { startPlacement, currentQuestion, answer, isDone, buildLevel, defaultLevel, LEVEL_NAMES } from "../core/placement.js";

const STEPS = ["audience", "profile", "mascot"];   // the bar covers setup only; the quick check has its own progress bar and the result is the last screen
const flow = { step: "story", audience: null, agreed: false, mascot: null, name: "", picked: new Set(), placement: null, level: null, intro: true };
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/** Back to a blank first-run flow (used by the header Reset button). */
export function resetOnboarding() { Object.assign(flow, { step: "story", audience: null, agreed: false, mascot: null, name: "", picked: new Set(), placement: null, level: null, intro: true }); }

export function renderOnboarding(root, app) {
  const go = (step) => { flow.step = step; draw(); root.scrollTo?.(0, 0); };
  let lastStep = null;
  const draw = () => {
    if (flow.step !== lastStep) { lastStep = flow.step; track("onboarding_step", { step: flow.step }); }
    const dots = (flow.step === "story" || flow.step === "welcome" || flow.step === "quiz" || flow.step === "result") ? null : h(".dots", STEPS.map((s, i) => h("i", { class: STEPS.indexOf(flow.step) >= i ? "on" : "" })));
    const body = { story: storyStep, welcome, audience, profile, mascot, quiz, result }[flow.step](go, app, draw);
    mount(root, h(".onb", dots, body));
  };
  draw();
}

function welcome(go) {
  const pts = [["Up to 3 topics a day", "Each one takes under a minute to read."], ["Built on what you know", "Every lesson connects to something you've already learned."],
    ["A map that grows", "Watch your knowledge branch out over time."], ["Rewards that stack up", "Earn stars, medals and a new trophy for every 7 days in a row.", "rewards"]];
  return h(".onb-body.center.welcome", { onclick: (e) => e.currentTarget.classList.add("fast") },
    h(".logo.brandlogo", h("img", { src: "icons/icon.svg", alt: "", width: 110, height: 110 })),
    h("h1.brand-name", "Atomic"),
    h("h2.tagline", "Learn something real in 3 minutes a day"),
    h("p.lead", "Short, factual lessons that build on each other. No courses, just a small daily habit."),
    h("ul.points", pts.map(([t, d, cls], i) => h("li", { class: cls || "", style: { "--i": i } }, h("b", t), h("span", d)))),
    h(".foot.reveal", { style: { "--n": pts.length } }, h("button.btn.primary", { onclick: () => go("audience") }, "Get started")));
}

function audience(go, app) {
  const next = h("button.btn.primary", { onclick: () => { setAudience(flow.audience); if (activePack() !== flow.audience) { app.loadPack(flow.audience); flow.picked.clear(); flow.placement = null; flow.level = null; } go("profile"); } }, "Continue");
  const sync = () => { next.disabled = !(flow.audience && flow.agreed); };
  const opts = [["u16", "Under 16"], ["adult", "16 or over"]];
  const btns = opts.map(([v, label]) => h("button.aud", { type: "button", "aria-pressed": String(flow.audience === v),
    onclick: () => { flow.audience = v; previewAudience(v); btns.forEach((b, i) => b.setAttribute("aria-pressed", String(opts[i][0] === v))); sync(); } }, label));
  const tick = h("input", { type: "checkbox", checked: flow.agreed, onchange: (e) => { flow.agreed = e.target.checked; sync(); } });
  sync();
  return h(".onb-body",
    h("h1", "Who's learning today?"),
    h("p.lead", "This only sets up the right experience. We never ask for your age or birthday."),
    h(".aud-row", { role: "group", "aria-label": "Age range" }, btns),
    h("label.agree", tick, h("span", "I've answered honestly and I agree to the terms and privacy notice below. If you're under 16, please read them with a parent or guardian.")),
    h("details.more", h("summary", "Terms and privacy (draft)"),
      h("ul.terms", h("li", "Everything you do stays on this device. There are no accounts."),
        h("li", "No ads and no tracking."),
        h("li", "Under-16 mode shows no videos and makes no connections to outside services."),
        h("li", "You can change your age range any time in Settings."),
        h("li", h("i", "This is a draft and will be reviewed before any public release.")))),
    h(".foot", next, h("button.btn.ghost", { onclick: () => { applyTheme({ fade: true }); go("welcome"); } }, "Back")));
}

function profile(go) {
  const name = h("input", { placeholder: flow.audience === "u16" ? "Nickname" : "First name", maxlength: 30, value: flow.name, autocomplete: flow.audience === "u16" ? "off" : "given-name", oninput: (e) => (flow.name = e.target.value) });
  const next = h("button.btn.primary", { onclick: () => go("mascot") }, "Continue");
  const sync = () => { next.disabled = flow.picked.size === 0; };
  const cards = Object.entries(CATEGORIES).map(([id, c]) => h("button.pick", { class: flow.picked.has(id) ? "sel" : "", style: { "--c": c.color },
    onclick: (e) => { flow.picked.has(id) ? flow.picked.delete(id) : flow.picked.add(id); e.currentTarget.classList.toggle("sel"); sync(); } },
    h("i.swatch"), h("span", titleCase(c.label)), h("em.tick", "✓")));
  sync();
  return h(".onb-body",
    h("h1", "Let's set you up"),
    h("label.field", h("span", flow.audience === "u16" ? "Pick a nickname (not your real name)" : "What should we call you?"), name),
    h("label.field", h("span", "What are you curious about?"), h("small", "Pick one or more. You can change this later.")),
    h(".picks", cards),
    h(".foot", next, h("button.btn.ghost", { onclick: () => go("audience") }, "Back")));
}

function mascot(go) {
  const next = h("button.btn.primary", { onclick: () => { flow.placement = null; go("quiz"); } }, "Continue");
  const sync = () => { next.disabled = !flow.mascot; }; sync();
  const btns = MASCOTS.map((m) => h("button.mp", { type: "button", "aria-pressed": String(flow.mascot === m.id), "aria-label": `${m.name} the ${m.kind}, ${m.trait.toLowerCase()}`,
    onclick: (e) => { flow.mascot = m.id; btns.forEach((b) => { b.setAttribute("aria-pressed", String(b === e.currentTarget)); b.classList.remove("hop"); }); void e.currentTarget.offsetWidth; e.currentTarget.classList.add("hop"); sync(); } },
    mascotSvg(m.id), h("b", m.name), h("small", m.trait)));
  return h(".onb-body",
    h("h1", "Pick your learning buddy"),
    h("p.lead", "They'll cheer you on every time you finish a session. You can swap any time in Settings."),
    h(".mpick", btns),
    h(".foot", next, h("button.btn.ghost", { onclick: () => go("profile") }, "Back")));
}

function quiz(go, app, draw) {
  if (!flow.placement) { flow.placement = startPlacement([...flow.picked]); flow.intro = true; }
  const st = flow.placement;
  if (flow.intro) {
    return h(".onb-body.center",
      h(".intro-buddy", mascotSvg(flow.mascot || "owl")),
      h("h1", "A quick starting-point check"),
      h("p.lead", `${st.queue.length} short topic${st.queue.length > 1 ? "s" : ""}, up to 3 questions each, about 2 minutes. It's not a test: we use it to begin at the right level and build up from foundations.`),
      h("p.muted", "Not sure? Just tap “I'm not sure”. That's useful information too."),
      h(".foot", h("button.btn.primary", { onclick: () => { flow.intro = false; draw(); } }, "Start quick check"),
        h("button.btn.ghost", { onclick: () => { flow.level = defaultLevel(Object.keys(CATEGORIES)); go("result"); } }, "Skip and start as a beginner")));
  }
  if (isDone(st)) { flow.level = buildLevel(st, Object.keys(CATEGORIES)); queueMicrotask(() => go("result")); return h(".onb-body.center", h("p.muted", "Working out your level…")); }
  const q = currentQuestion(st);
  const opts = shuffle(q.options.map((text, i) => ({ text, ok: i === q.answer })));
  const pick = (ok) => { document.activeElement?.blur?.(); flow.placement = answer(flow.placement, ok); draw(); };
  const cat = CATEGORIES[q.category];
  const topics = st.total / 3, topicNo = topics - st.queue.length + 1;      // "Topic 2 of 4 · Question 1 of 3": always clear where you are
  return h(".onb-body",
    h(".qprog", h("i", { style: { width: `${Math.round((topicNo - 1 + (st.difficulty - 1) / 3) / topics * 100)}%` } })),
    h(".qmeta", h("span.badge", { style: { "--c": cat.color } }, cat.label), h("span.muted", `Topic ${topicNo} of ${topics}`)),
    h("h2.q", q.q),
    h(".options", opts.map((o) => h("button.opt", { onclick: () => pick(o.ok) }, o.text))),
    h("button.btn.ghost", { onclick: () => pick(false) }, "I'm not sure"));
}

function result(go, app) {
  const lv = flow.level; let refresh = () => {};
  // each level is a button: tap to move it up or down, so a lucky guess (or an unlucky one) never locks you in
  const pill = (c) => { const b = h("button.pill", { type: "button", class: "l" + lv.categories[c], "aria-label": `${CATEGORIES[c].label} level: tap to change` }, LEVEL_NAMES[lv.categories[c]], h("em", " ⇅"));
    b.onclick = () => { lv.categories[c] = lv.categories[c] % 3 + 1; b.className = "pill l" + lv.categories[c]; b.firstChild.textContent = LEVEL_NAMES[lv.categories[c]];
      const vals = Object.keys(lv.categories).filter((k) => flow.picked.has(k)).map((k) => lv.categories[k]); if (vals.length) { lv.overall = Math.round(vals.reduce((a, v) => a + v, 0) / vals.length - 1e-9); lv.name = LEVEL_NAMES[lv.overall]; } refresh(); };
    return b; };
  const rows = [...(flow.picked.size ? flow.picked : Object.keys(CATEGORIES))].map((c) => h(".lv-row", { style: { "--c": CATEGORIES[c].color } }, h("i.swatch"), h("span", CATEGORIES[c].label), h("span.spacer"), pill(c)));
  const msgFor = () => lv.overall === 1 ? "We'll start with foundations and add depth as you go. Every new topic will build on one you've already met."
    : lv.overall === 2 ? "You know the basics, so we'll skip the very first steps and go for working knowledge."
    : "You have a strong base. We'll focus on deeper, more connected topics.";
  const heading = h("h1", lv.name), lead = h("p.lead", msgFor()); refresh = () => { heading.textContent = lv.name; lead.textContent = msgFor(); };
  return h(".onb-body.center",
    h(".logo", "✓"),
    h("p.kicker", "Your starting level"), heading,
    lead,
    h(".card.lv", rows),
    h("p.muted.small", "This is a first guess from a few questions. Too easy or too hard? Tap a level to change it, or change it later in Settings."),
    h(".foot", h("button.btn.primary", { onclick: () => { const n = flow.name.trim(); const cats = [...flow.picked]; app.onboard(n, cats, lv, flow.audience || "adult", flow.mascot || "owl"); } }, "Start my first session")));
}

const SMALL = new Set(["and", "of", "the", "in", "to", "a", "for", "on"]);
function titleCase(s) { return s.split(" ").map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(" "); }
