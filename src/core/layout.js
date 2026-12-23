// Deterministic force-directed layout with one cluster anchor per category.
import { CATEGORIES } from "./models.js";

export function computeLayout(graph, { ringRadius = 620, iterations = 320 } = {}) {
  const cats = Object.keys(CATEGORIES);
  const anchor = new Map(cats.map((c, i) => {
    const a = (i / cats.length) * Math.PI * 2 - Math.PI / 2;
    return [c, { x: Math.cos(a) * ringRadius, y: Math.sin(a) * ringRadius }];
  }));
  const nodes = graph.topics.map((t, i) => {
    const c = anchor.get(t.category);
    const a = (i * 2.399963) ; // golden angle spiral: deterministic, well spread
    const r = 30 + Math.sqrt(i + 1) * 14;
    return { id: t.id, cat: t.category, x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: 0, vy: 0 };
  });
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  const REST = { parent: 95, prerequisite: 110, related: 170 };
  for (let it = 0; it < iterations; it++) {
    const cool = 1 - it / iterations;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        let dx = a.x - b.x, dy = a.y - b.y; let d2 = dx * dx + dy * dy;
        if (d2 > 250000) continue;
        if (d2 < 1) { dx = 1; dy = 0; d2 = 1; }
        const d = Math.sqrt(d2), f = (14000 / d2) * cool; // repulsion
        a.vx += (dx / d) * f; a.vy += (dy / d) * f; b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
      }
    }
    for (const e of graph.edges) {
      const a = nodes[idx.get(e.fromTopicId)], b = nodes[idx.get(e.toTopicId)];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const rest = REST[e.relationType] || 100;
      const f = (d - rest) * 0.012 * e.strength;
      a.vx += (dx / d) * f; a.vy += (dy / d) * f; b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
    }
    for (const n of nodes) {
      const c = anchor.get(n.cat);
      n.vx += (c.x - n.x) * 0.0025; n.vy += (c.y - n.y) * 0.0025; // cluster gravity
      n.x += Math.max(-12, Math.min(12, n.vx)); n.y += Math.max(-12, Math.min(12, n.vy));
      n.vx *= 0.6; n.vy *= 0.6;
    }
  }
  return new Map(nodes.map((n) => [n.id, { x: Math.round(n.x), y: Math.round(n.y) }]));
}
