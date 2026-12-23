// Tiny DOM helper: h("div.card#id", {onclick, style:{}}, child, ...)
export function h(sel, props, ...kids) {
  if (props && (typeof props !== "object" || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  const m = sel.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
  const el = (props && props.ns) ? document.createElementNS(props.ns, m[1] || "g") : document.createElement(m[1] || "div");
  for (const part of (m[2] || "").match(/[.#][\w-]+/g) || []) part[0] === "#" ? (el.id = part.slice(1)) : el.classList.add(part.slice(1));
  for (const [k, v] of Object.entries(props || {})) {
    if (k === "ns" || v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") for (const [p, val] of Object.entries(v)) p.startsWith("--") ? el.style.setProperty(p, val) : (el.style[p] = val);
    else if (k === "class") v.split(" ").filter(Boolean).forEach((c) => el.classList.add(c));
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  const add = (k) => { if (k == null || k === false) return; if (Array.isArray(k)) k.forEach(add); else el.append(k.nodeType ? k : document.createTextNode(String(k))); };
  kids.forEach(add);
  return el;
}
export const svg = (tag, props, ...kids) => h(tag, { ns: "http://www.w3.org/2000/svg", ...(props || {}) }, ...kids);
export const mount = (root, ...nodes) => { root.replaceChildren(...nodes.flat().filter(Boolean)); };
export const fmtTime = (sec) => { const m = Math.max(1, Math.round(sec / 30) / 2); return `≈ ${m} min`; };
export const fmtDate = (s) => new Date(s + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
