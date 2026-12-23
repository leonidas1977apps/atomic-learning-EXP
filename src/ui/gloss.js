// Tap-to-define: wraps known jargon in a tappable underline. Tapping shows a one-line definition right under that paragraph.
import { h } from "./dom.js";
import GLOSSARY from "../data/glossary.js";

const terms = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);   // longest first so "trade deficits" beats "trade"
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp(`(^|[^\\w])(${terms.map(esc).join("|")})(?![\\w])`, "gi");
const lookup = (m) => GLOSSARY[m] || GLOSSARY[Object.keys(GLOSSARY).find((k) => k.toLowerCase() === m.toLowerCase())];

/** Returns nodes for `text`. `seen` is a Set shared across one bite so each term is only marked once. */
export function glossify(text, seen) {
  if (!text) return [];
  const out = []; let last = 0; RE.lastIndex = 0; let m;
  while ((m = RE.exec(text))) {
    const word = m[2]; const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const start = m.index + m[1].length;
    out.push(text.slice(last, start));
    out.push(h("button.gl", { type: "button", "aria-expanded": "false", onclick: toggle(word) }, word));
    last = start + word.length;
  }
  out.push(text.slice(last));
  return out;
}

function toggle(word) {
  return (e) => {
    const btn = e.currentTarget; const host = btn.closest("li") || btn.closest("p"); if (!host) return;
    const scope = btn.closest(".slide-scroll") || document;
    const open = host.querySelector(":scope > .gl-note") || host.nextElementSibling?.matches?.(".gl-note") && host.nextElementSibling;
    scope.querySelectorAll(".gl-note").forEach((n) => n.remove()); scope.querySelectorAll(".gl[aria-expanded=true]").forEach((b) => b.setAttribute("aria-expanded", "false"));
    if (open && open.dataset.term === word) return;     // second tap closes it
    const note = h(".gl-note", { role: "note", "data-term": word }, h("b", word), ": ", lookup(word));
    btn.setAttribute("aria-expanded", "true");
    host.matches("li") ? host.append(note) : host.after(note);
  };
}
