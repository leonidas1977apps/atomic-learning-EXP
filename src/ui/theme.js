// Appearance. Adults: "auto" follows the device, "light"/"dark" override it. Under-16 mode always uses the bright "kids" theme.
// Stored on their own keys so they apply before the app renders (no flash).
const KEY = "atomic-learning-exp:theme", AUD = "atomic-learning-exp:audience";
export const THEMES = [["auto", "Auto (device)"], ["light", "Light"], ["dark", "Dark"]];
const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode: still applies this session */ } };
export const getTheme = () => read(KEY, "auto");
export const getAudience = () => read(AUD, "adult");           // "adult" (16 or over) | "u16" (under 16)
export const isKids = () => getAudience() === "u16";
export function applyTheme(opts = {}) {
  const root = document.documentElement; const aud = opts.audience || getAudience(); const mode = aud === "u16" ? "kids" : getTheme();
  if (opts.fade) { root.classList.add("theme-fade"); clearTimeout(applyTheme.t); applyTheme.t = setTimeout(() => root.classList.remove("theme-fade"), 700); }
  if (mode === "auto") root.removeAttribute("data-theme"); else root.dataset.theme = mode;
  const dark = mode === "dark" || (mode === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
  const m = document.createElement("meta"); m.name = "theme-color"; m.content = mode === "kids" ? "#dff3ff" : dark ? "#0e1630" : "#f6ecdc"; document.head.append(m);
}
export function setTheme(mode) { write(KEY, mode); applyTheme(); }
export function setAudience(a, fade = false) { write(AUD, a === "u16" ? "u16" : "adult"); applyTheme({ fade }); }
/** Show an age range's look straight away (with a fade) without saving it yet. */
export function previewAudience(a) { applyTheme({ audience: a, fade: true }); }
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (getTheme() === "auto") applyTheme(); });
