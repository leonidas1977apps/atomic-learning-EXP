// Knowledge map: SVG graph with pan / zoom / pinch, click-through to Topic Detail.
import { h, svg, mount } from "./dom.js";
import { CATEGORIES } from "../core/models.js";
import { projectNodes } from "../core/graph.js";

const view = { x: 0, y: 0, k: 0.6 };
let mode = null;      // "mine" | "all"
let needsFit = true;

export function renderMap(root, app, ui) {
  if (!app.state.user) return mount(root, h(".card", "Start a session first."));
  const ms = app.mapState();
  const nodes = projectNodes(app.graph, app.layout, ms.progress, ms.due, ms.suggestedIds);
  if (!mode) mode = ms.progress.size ? "mine" : "all";
  const visible = nodes.filter((n) => mode === "all" || n.state !== "locked");
  const vis = new Map(visible.map((n) => [n.topicId, n]));

  // active branch = last studied topic, its ancestors and its children
  const active = new Set();
  if (ms.lastTopicId) {
    active.add(ms.lastTopicId);
    for (let t = app.graph.byId.get(ms.lastTopicId); t.parentTopicId; t = app.graph.byId.get(t.parentTopicId)) active.add(t.parentTopicId);
    app.graph.byId.get(ms.lastTopicId).childTopicIds.forEach((c) => active.add(c));
  }

  const vp = svg("g.vp");
  const edgeLayer = svg("g.edges"), nodeLayer = svg("g.nodes");
  for (const e of app.graph.edges) {
    const a = vis.get(e.fromTopicId), b = vis.get(e.toTopicId); if (!a || !b) continue;
    const both = ms.progress.has(e.fromTopicId) && ms.progress.has(e.toTopicId);
    const act = active.has(e.fromTopicId) && active.has(e.toTopicId);
    edgeLayer.append(svg("line", { x1: a.positionX, y1: a.positionY, x2: b.positionX, y2: b.positionY,
      class: `edge ${e.relationType} ${both ? "on" : ""} ${act ? "active" : ""}` }));
  }
  const labels = [];   // collected so overlapping labels can be hidden (most important wins)
  const PRI = { suggested: 4, learned: 3, review: 3 };
  for (const n of visible) {
    const t = app.graph.byId.get(n.topicId); const color = CATEGORIES[t.category].color;
    const r = (n.branchDepth === 0 ? 10 : n.branchDepth === 1 ? 8 : 6.5) + (n.state === "learned" || n.state === "review" ? 1.5 : 0);
    const text = svg("text", { class: `lbl ${n.state === "suggested" || n.branchDepth === 0 && n.state !== "locked" ? "" : "faint"}`, y: r + 13 }, t.title);
    labels.push({ n, text, el: text, dy: r + 13, pri: (PRI[n.state] || 0) + (active.has(n.topicId) ? 1 : 0) + (n.branchDepth === 0 ? 0.5 : 0) });
    nodeLayer.append(svg("g", { class: `node ${n.state} ${active.has(n.topicId) ? "active" : ""}`, transform: `translate(${n.positionX},${n.positionY})`, style: `--c:${color}`,
      onclick: () => ui.openTopic(n.topicId) },
      (n.state === "suggested" || n.state === "review") && svg("circle", { class: "halo", r: r + 5 }),
      svg("circle", { class: "dot", r }),
      (ms.progress.get(n.topicId)?.count > 1) && svg("circle", { class: "ring", r: r + 2.5 }),
      text));
  }
  labels.sort((a, b) => b.pri - a.pri);
  vp.append(edgeLayer, nodeLayer);
  const root$ = svg("svg.map", { role: "img", "aria-label": "Knowledge map" }, vp);

  // hide any label that would sit on top of a more important one, or run off the screen edge
  const declutter = () => {
    const r = root$.getBoundingClientRect(); const boxes = [];
    for (const l of labels) {
      if (l.el.classList.contains("faint") && !root$.classList.contains("zoomed")) continue;     // already hidden by CSS
      const w = l.text.textContent.length * 6.4 + 6, x = view.x + l.n.positionX * view.k, y = view.y + (l.n.positionY) * view.k + l.dy;
      const box = [x - w / 2, y - 13, x + w / 2, y + 3];
      const off = box[0] < 4 || box[2] > r.width - 4;
      const hit = off || boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
      l.el.style.visibility = hit ? "hidden" : ""; if (!hit) boxes.push(box);
    }
  };
  const apply = () => { vp.setAttribute("transform", `translate(${view.x},${view.y}) scale(${view.k})`); root$.style.setProperty("--s", 1 / view.k); root$.classList.toggle("zoomed", view.k > 0.95); declutter(); };
  const size = () => root$.getBoundingClientRect();
  const fit = () => {
    const r = size(); if (!visible.length || !r.width) return;
    // fit into the area that is NOT covered by the "up next" strip and legend at the bottom
    const cover = (root.querySelector(".map-foot")?.offsetHeight || 0) + 24; const H = Math.max(120, r.height - cover);
    const xs = visible.map((n) => n.positionX), ys = visible.map((n) => n.positionY);
    const [x0, x1, y0, y1] = [Math.min(...xs) - 110, Math.max(...xs) + 110, Math.min(...ys) - 50, Math.max(...ys) + 60];
    view.k = Math.min(r.width / (x1 - x0), H / (y1 - y0), 2.2);
    view.x = r.width / 2 - ((x0 + x1) / 2) * view.k; view.y = H / 2 - ((y0 + y1) / 2) * view.k; apply();
  };
  const zoomAt = (cx, cy, f) => { const k = Math.max(0.25, Math.min(4, view.k * f)); const real = k / view.k;
    view.x = cx - (cx - view.x) * real; view.y = cy - (cy - view.y) * real; view.k = k; apply(); };

  // pointer gestures (window-level listeners so node clicks still fire)
  const ptrs = new Map(); let last = null;
  root$.addEventListener("pointerdown", (e) => { ptrs.set(e.pointerId, e); last = null; });
  const move = (e) => {
    if (!ptrs.has(e.pointerId)) return; const prev = ptrs.get(e.pointerId); const r = size();
    if (ptrs.size === 1) { view.x += e.clientX - prev.clientX; view.y += e.clientY - prev.clientY; }
    else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]; const d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      ptrs.set(e.pointerId, e); const [c, d] = [...ptrs.values()]; const d1 = Math.hypot(c.clientX - d.clientX, c.clientY - d.clientY);
      if (d0 > 0) zoomAt((c.clientX + d.clientX) / 2 - r.left, (c.clientY + d.clientY) / 2 - r.top, d1 / d0);
    }
    ptrs.set(e.pointerId, e); apply();
  };
  const up = (e) => ptrs.delete(e.pointerId);
  window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  root$.addEventListener("wheel", (e) => { e.preventDefault(); const r = size(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  // swallow click right after a drag so panning does not open a node
  let downAt = null; root$.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]), true);
  root$.addEventListener("click", (e) => { if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
  app._mapCleanup?.(); app._mapCleanup = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };

  const stats = [...ms.progress.keys()].length;
  const ctrl = h(".map-ctrl",
    h(".segs", ["mine", "all"].map((m) => h("button.seg", { class: mode === m ? "on" : "", onclick: () => { mode = m; needsFit = true; ui.rerender(); } }, m === "mine" ? "My map" : "All topics"))),
    h(".zoom", h("button.icon", { onclick: () => { const r = size(); zoomAt(r.width / 2, r.height / 2, 1.3); }, "aria-label": "Zoom in" }, mi("M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z")),
      h("button.icon", { onclick: () => { const r = size(); zoomAt(r.width / 2, r.height / 2, 1 / 1.3); }, "aria-label": "Zoom out" }, mi("M19 13H5v-2h14v2z")),
      h("button.icon", { onclick: fit, "aria-label": "Fit to screen" }, mi("M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"))));
  const chipsEl = h(".next-chips", ms.suggestions.map((c) => h("button.chip.sug", { style: { "--c": CATEGORIES[c.topic.category].color }, onclick: () => ui.openTopic(c.topic.id) }, c.topic.title)));
  const wrap = h(".chips-wrap", chipsEl, h("button.more-chips", { type: "button", "aria-label": "Show more suggestions", onclick: () => chipsEl.scrollBy({ left: chipsEl.clientWidth * 0.7, behavior: "smooth" }) }, "›"));
  const upd = () => { wrap.classList.toggle("can-left", chipsEl.scrollLeft > 4); wrap.classList.toggle("can-right", chipsEl.scrollLeft + chipsEl.clientWidth < chipsEl.scrollWidth - 4); };
  chipsEl.addEventListener("scroll", upd, { passive: true });
  const next = ms.suggestions.length && h(".next", h("span.hint", stats ? `${stats} learned · Up next` : "Start here"), wrap);
  const legend = h(".legend", [["learned", "Learned"], ["review", "To revisit"], ["suggested", "Up next"], ["frontier", "Nearby"]].map(([c, l]) => h("span", h("i", { class: "k " + c }), l)),
    h("span.tip", "Tap a dot to open it"));
  mount(root, h(".mapwrap", ctrl, root$, h(".map-foot", next, legend)));
  requestAnimationFrame(upd);
  requestAnimationFrame(() => { if (needsFit) { fit(); needsFit = false; } else apply(); });
}

export function setMapMode(m) { mode = m; }
// Material Design icon (24px grid)
function mi(d) { return svg("svg", { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true" }, svg("path", { d, fill: "currentColor" })); }
