// Recommendation scoring: ranks every topic as a "new" or "review" candidate for today.
import { buildProgress, dueRatio, isDue } from "./progress.js";
import { daysBetween } from "./dates.js";

/** Weighted factors (each part is 0..1). Tune here; each set sums to 1. */
export const WEIGHTS = {
  new:    { relevance: 0.14, relation: 0.20, novelty: 0.12, spaced: 0.00, balance: 0.08, interest: 0.14, continuity: 0.20, value: 0.12 },
  review: { relevance: 0.10, relation: 0.15, novelty: 0.00, spaced: 0.40, balance: 0.05, interest: 0.10, continuity: 0.10, value: 0.10 },
};

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Everything scoring needs, computed once per generation. */
export function buildContext({ graph, completions, sessions = [], user, today, rng = Math.random }) {
  const progress = buildProgress(completions);
  const recent = [...completions].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  const recentTopicIds = [];
  for (const c of recent) if (!recentTopicIds.includes(c.topicId)) recentTopicIds.push(c.topicId);
  const last14 = recent.filter((c) => daysBetween(c.date, today) <= 14);
  const catCount = {};
  for (const c of last14) { const cat = graph.byId.get(c.topicId).category; catCount[cat] = (catCount[cat] || 0) + 1; }
  const shownRecently = new Set();
  for (const s of sessions) if (daysBetween(s.date, today) <= 3 && daysBetween(s.date, today) >= 0)
    for (const it of s.items) if (it.completionStatus !== "completed") shownRecently.add(it.topicId);
  const diffs = [...progress.keys()].map((id) => graph.byId.get(id).difficulty);
  const avgDifficulty = diffs.length ? diffs.reduce((a, b) => a + b, 0) / diffs.length : 1;
  const catLearned = {};
  for (const id of progress.keys()) { const c = graph.byId.get(id).category; catLearned[c] = (catLearned[c] || 0) + 1; }
  return { graph, user, today, rng, progress, catLearned, recentTopicIds, catCount, catTotal: last14.length, shownRecently, avgDifficulty };
}

function parts(ctx, topic, kind) {
  const { graph, progress, recentTopicIds, user, today } = ctx;
  const adj = graph.adj.get(topic.id);
  // relation: saturating sum of link strength to learned topics, discounted by how long ago they were learned
  let miss = 1;
  for (const [nid, link] of adj) {
    const p = progress.get(nid); if (!p) continue;
    miss *= 1 - link.strength * Math.exp(-daysBetween(p.lastDate, today) / 21);
  }
  const relation = 1 - miss;
  // relevance: category share + tag overlap with what was just studied
  const recent10 = recentTopicIds.slice(0, 10);
  const catShare = recent10.length ? recent10.filter((id) => graph.byId.get(id).category === topic.category).length / recent10.length : 0;
  const lastTags = recent10.length ? new Set(graph.byId.get(recent10[0]).tags) : new Set();
  const jac = lastTags.size ? topic.tags.filter((t) => lastTags.has(t)).length / new Set([...topic.tags, ...lastTags]).size : 0;
  const relevance = 0.6 * catShare + 0.4 * jac;
  // continuity: strong link to one of the last five studied topics (most recent weighs most)
  let continuity = 0;
  recentTopicIds.slice(0, 5).forEach((id, i) => { const l = adj.get(id); if (l) continuity = Math.max(continuity, l.strength * Math.pow(0.85, i)); });
  const p = progress.get(topic.id);
  const novelty = kind === "new" ? 1 : 0.25;
  let spaced = 0;
  if (kind === "review" && p) { const r = dueRatio(p, today); spaced = r >= 1 ? clamp01(0.55 + 0.45 * Math.min(1, (r - 1) / 1.5)) : 0; }
  const balance = Math.max(0.2, 1 - (ctx.catTotal ? (ctx.catCount[topic.category] || 0) / ctx.catTotal : 0));
  const interest = user.interestWeights?.[topic.category] ?? 0.5;
  const centrality = Math.min(1, adj.size / 8);
  const depthFit = topic.difficulty <= ctx.avgDifficulty + 1 ? 1 : 0.5;
  const value = 0.6 * centrality + 0.4 * depthFit;
  return { relevance, relation, novelty, spaced, balance, interest, continuity, value };
}

/** Score all candidates. Returns [{topic, kind, score, parts}] sorted high to low. */
export function scoreCandidates(ctx) {
  const out = [];
  for (const topic of ctx.graph.topics) {
    const p = ctx.progress.get(topic.id);
    const kind = p ? "review" : "new";
    const pr = parts(ctx, topic, kind);
    const w = WEIGHTS[kind];
    let score = Object.keys(w).reduce((s, k) => s + w[k] * pr[k], 0);
    if (kind === "new") {
      // gate: prefer topics whose prerequisites and parent are known (cold-start picks roots)
      const pre = topic.prerequisites;
      const pf = pre.length ? pre.filter((id) => ctx.progress.has(id)).length / pre.length : 1;
      score *= 0.25 + 0.75 * pf;
      // level gate: build on foundations. Allowed difficulty = placement level, +1 for every 3 topics learned in that category.
      const lvl = ctx.user.level?.categories?.[topic.category] ?? 1;
      const allowed = Math.min(3, lvl + Math.floor((ctx.catLearned[topic.category] || 0) / 3));
      if (topic.difficulty === 3 && lvl < 3 && ctx.progress.size < 30) score *= 0.02; // deep-end topics wait until a beginner has a base of ~30 topics
      else if (topic.difficulty > allowed) score *= 0.12;
      else if (lvl >= 3 && topic.difficulty === 1) score *= 0.7; // skip basics for advanced learners
      else if (lvl === 2 && topic.difficulty === 1) score *= 0.85;
      if (lvl === 1 && pf < 1) score *= 0.5; // beginners: prerequisites first
      if (topic.parentTopicId && !ctx.progress.has(topic.parentTopicId)) score *= 0.7;
      if (ctx.shownRecently.has(topic.id)) score *= 0.6; // avoid over-exposure to unfinished topics
    } else if (!isDue(p, ctx.today)) score *= 0.3; // not due: only a fallback
    score *= 0.92 + ctx.rng() * 0.16; // light randomization inside relevance-aware ranking
    out.push({ topic, kind, score, parts: pr, due: p ? isDue(p, ctx.today) : false });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Next best adjacent topics (used by the knowledge map and Topic Detail). */
export const recommendNext = (ctx, n = 3) => scoreCandidates(ctx).filter((c) => c.kind === "new").slice(0, n);
