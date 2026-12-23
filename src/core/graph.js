// Topic graph building. Pure data: no layout, no rendering.
import { RELATION } from "./models.js";

export const STRENGTH = { parent: 1.0, prerequisite: 0.8, related: 0.6, sibling: 0.4 };

/** Build a graph from topics. edges = drawable relations; adj = all weighted neighbours (incl. siblings). */
export function buildGraph(topics) {
  const byId = new Map(topics.map((t) => [t.id, t]));
  const adj = new Map(topics.map((t) => [t.id, new Map()]));
  const edges = [];
  const link = (a, b, relation, drawable = true) => {
    if (a === b) return;
    const strength = STRENGTH[relation];
    const cur = adj.get(a).get(b);
    if (cur && cur.strength >= strength) return; // keep strongest relation per pair
    adj.get(a).set(b, { relation, strength });
    adj.get(b).set(a, { relation, strength });
    if (drawable) {
      const key = [a, b].sort().join("|");
      const existing = edges.findIndex((e) => e.key === key);
      const edge = { id: `e:${key}`, key, fromTopicId: a, toTopicId: b, relationType: relation, strength };
      if (existing >= 0) edges[existing] = edge; else edges.push(edge);
    }
  };
  for (const t of topics) {
    if (t.parentTopicId) link(t.parentTopicId, t.id, RELATION.PARENT);
    for (const p of t.prerequisites) link(p, t.id, RELATION.PREREQ);
    for (const r of t.relatedTopicIds) link(t.id, r, RELATION.RELATED);
  }
  for (const t of topics) {
    const sibs = t.parentTopicId ? byId.get(t.parentTopicId).childTopicIds : [];
    for (const s of sibs) link(t.id, s, RELATION.SIBLING, false);
  }
  const depth = new Map();
  const depthOf = (id) => {
    if (depth.has(id)) return depth.get(id);
    const p = byId.get(id).parentTopicId; const d = p ? depthOf(p) + 1 : 0; depth.set(id, d); return d;
  };
  topics.forEach((t) => depthOf(t.id));
  return { topics, byId, adj, edges, depth };
}

export const rootOf = (graph, id) => { let t = graph.byId.get(id); while (t.parentTopicId) t = graph.byId.get(t.parentTopicId); return t; };

/** Structured relations for a topic (parent / children / siblings / prerequisites / related). */
export function relationsOf(graph, id) {
  const t = graph.byId.get(id);
  const get = (ids) => ids.map((x) => graph.byId.get(x)).filter(Boolean);
  const siblings = t.parentTopicId ? graph.byId.get(t.parentTopicId).childTopicIds.filter((x) => x !== id) : [];
  const incoming = graph.topics.filter((o) => o.id !== id && o.relatedTopicIds.includes(id)).map((o) => o.id);
  return {
    parent: t.parentTopicId ? graph.byId.get(t.parentTopicId) : null,
    children: get(t.childTopicIds), siblings: get(siblings), prerequisites: get(t.prerequisites),
    related: get([...new Set([...t.relatedTopicIds, ...incoming])]),
  };
}

/** Relation label of `neighbor` as seen from `topic` (used for "builds on ..." copy). */
export function describeLink(graph, topicId, neighborId) {
  const t = graph.byId.get(topicId);
  if (t.parentTopicId === neighborId) return "deepens";
  if (graph.byId.get(neighborId).parentTopicId === topicId) return "zooms-out";
  if (t.prerequisites.includes(neighborId)) return "builds-on";
  const a = graph.adj.get(topicId).get(neighborId);
  return a ? a.relation : "related";
}

/**
 * Derive KnowledgeGraphNode[] for rendering from progress + suggestions + a layout.
 * state: learned | review (learned & due) | suggested (top next picks) | frontier (adjacent to learned) | locked
 */
export function projectNodes(graph, layout, progress, dueIds, suggestedIds) {
  const learned = new Set(progress.keys());
  const frontier = new Set();
  for (const id of learned) for (const n of graph.adj.get(id).keys()) if (!learned.has(n)) frontier.add(n);
  return graph.topics.map((t) => {
    const pos = layout.get(t.id) || { x: 0, y: 0 };
    let state = "locked";
    if (learned.has(t.id)) state = dueIds.has(t.id) ? "review" : "learned";
    else if (suggestedIds.has(t.id)) state = "suggested";
    else if (frontier.has(t.id)) state = "frontier";
    return { id: `n:${t.id}`, topicId: t.id, positionX: pos.x, positionY: pos.y, state, branchDepth: graph.depth.get(t.id) };
  });
}
