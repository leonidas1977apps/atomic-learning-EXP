import { h } from "./dom.js";
import { openSheet, closeSheet } from "./sheet.js";
import { CATEGORIES } from "../core/models.js";
import { isSoundOn, setSoundOn } from "./sound.js";
import { VERSION } from "../version.js";
import { installRow } from "./install.js";
import { choice, setConsent, track } from "../analytics.js";
import { LEVEL_NAMES } from "../core/placement.js";
import { PROVIDERS } from "../ai/providers.js";
import { MASCOTS, mascotSvg } from "./mascots.js";
import { THEMES, applyTheme, getTheme, setTheme, getAudience, setAudience } from "./theme.js";

export function openSettings(app, ui) {
  const s = app.state; const close = closeSheet;
  const cats = new Set(s.user?.preferredCategories || []);
  const cfg = s.settings;
  const provider = h("select", Object.values(PROVIDERS).map((p) => h("option", { value: p.id, selected: p.id === cfg.provider }, p.label)));
  const model = h("input", { placeholder: "Model (blank = default)", value: cfg.model });
  const url = h("input", { placeholder: "Base URL (optional, e.g. proxy or Ollama)", value: cfg.baseUrl });
  const key = h("input", { type: "password", placeholder: "API key (stored in this browser only)", value: cfg.apiKey, autocomplete: "off" });
  const levelSel = h("select", [["", "Keep my level"], [1, LEVEL_NAMES[1]], [2, LEVEL_NAMES[2]], [3, LEVEL_NAMES[3]]].map(([v, t]) => h("option", { value: v }, t)));
  const size = h("select", [1, 2, 3].map((n) => h("option", { value: n, selected: n === (s.user?.preferences.sessionSize || 3) }, `${n} topic${n > 1 ? "s" : ""} per day`)));
  openSheet(h(".sheet-body.settings",
    h("h2.title", "Settings"),
    s.user && [h("h4", "Your buddy"), h(".mpick", MASCOTS.map((m) => h("button.mp", { type: "button", "aria-pressed": String((s.user.mascot || "owl") === m.id), onclick: (e) => {
      app.setMascot(m.id); e.currentTarget.parentNode.querySelectorAll(".mp").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); } }, mascotSvg(m.id), h("b", m.name), h("small", m.trait))))],
    h("h4", "Age range"), (() => { const note = h("p.muted", { hidden: true }, "Each age range has its own lessons, so switching starts your learning fresh. Your name, buddy and streak record are kept."); const opts = [["u16", "Under 16"], ["adult", "16 or over"]]; const cur = s.user?.audience || getAudience();
      return [h(".optseg.two", { role: "group", "aria-label": "Age range" }, opts.map(([v, t]) => h("button", { type: "button", "aria-pressed": String(cur === v), onclick: (e) => { if (v === cur) return; const btn = e.currentTarget;
        if (!btn.dataset.armed) { btn.dataset.armed = "1"; btn.textContent = "Tap again to switch"; note.hidden = false; setTimeout(() => { delete btn.dataset.armed; btn.textContent = t; note.hidden = true; }, 4000); return; }
        setAudience(v, true); app.setAudience(v); setTimeout(() => { close(); location.reload(); }, 550); } }, t))), note]; })(),
    h("h4", "Sound"), (() => { const seg = h(".optseg.two", { role: "group", "aria-label": "Sound" }, [[true, "On"], [false, "Off"]].map(([v, t]) => h("button", { type: "button", "aria-pressed": String(isSoundOn() === v), onclick: () => { setSoundOn(v); [...seg.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === (v ? 0 : 1)))); } }, t))); return seg; })(),
    getAudience() === "u16" ? null : [h("h4", "Anonymous usage stats"), h("p.muted", "Helps us improve Atomic. Never your name or answers."),
      (() => { const seg = h(".optseg.two", { role: "group", "aria-label": "Anonymous usage stats" }, [[true, "On"], [false, "Off"]].map(([v, t]) => h("button", { type: "button", "aria-pressed": String(choice() === (v ? "yes" : "no")),
        onclick: () => { if (!v) track("analytics_opt_out"); setConsent(v); seg.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === (v ? 0 : 1)))); } }, t))); return seg; })()],
    h("h4", "Appearance"), getAudience() === "u16" ? h("p.muted", "Under-16 mode uses the bright Sunny theme.") : (() => { const seg = h(".optseg", { role: "group", "aria-label": "Appearance" }, THEMES.map(([v, t]) => h("button", { type: "button", "aria-pressed": String(getTheme() === v), onclick: () => { setTheme(v); seg.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(THEMES[i][0] === v))); } }, t))); return seg; })(),
    s.user && [h("h4", "Your level"), h("p.muted", `Placed as ${s.user.level?.name || "Beginner"}. Adjust if it feels too easy or too hard.`), levelSel,
      h("h4", "Interests"), h(".chips", Object.entries(CATEGORIES).map(([id, c]) => h("button.chip.big", { class: cats.has(id) ? "sel" : "", style: { "--c": c.color },
      onclick: (e) => { cats.has(id) ? cats.delete(id) : cats.add(id); e.currentTarget.classList.toggle("sel"); } }, c.label))), h("h4", "Session size"), size],
    installRow(),
    h("button.btn.primary", { onclick: () => {
      app.setSettings({ provider: provider.value, model: model.value.trim(), baseUrl: url.value.trim(), apiKey: key.value.trim() });
      if (s.user && levelSel.value) app.setLevel(Number(levelSel.value));
      if (s.user) app.setPreferences({ categories: [...cats], sessionSize: Number(size.value) }); close(); } }, "Save"),
    // Technical options live behind one collapsed section so ordinary users never meet API keys or Reset by accident.
    h("details.advanced", h("summary", "Advanced"),
      getAudience() === "u16" ? null : [h("h4", "Lesson writer"), h("p.muted", "Offline uses the built-in lessons. Pick an LLM to have it rewrite each day's session with your learning history in the prompt."),
        provider, model, url, key],
      h("h4", "Version"), h("p.muted", VERSION),
      h("h4", "Developer"), h(".row.wrap",
        h("button.btn", { onclick: () => { app.advanceDay(); close(); ui?.go("today"); } }, "Simulate next day"),   // TEST ONLY (pre-alpha): jumps straight to tomorrow's first bite. Remove before release.
        h("button.btn", { onclick: () => { const a = h("a", { href: "data:application/json," + encodeURIComponent(app.store.export()), download: "atomic-learning.json" }); a.click(); } }, "Export data")))));
}
