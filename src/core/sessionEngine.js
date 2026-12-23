// Session generation: pick <=3 connected topics that fit the reading budget, then build SessionItems.
import { CATEGORIES, LIMITS, uid } from "./models.js";
import { buildContext, scoreCandidates } from "./scoring.js";
import { describeLink, rootOf } from "./graph.js";
import { seededRng, nowISO, daysBetween } from "./dates.js";

const ADJACENCY_BONUS = 0.18; // keeps a session's topics connected to each other
const SAME_SUBJECT_PENALTY = 0.30, FRESH_SUBJECT_BONUS = 0.10;  // spreads a session across the subjects the user picked

/** Pick topics. Order: review warm-up -> new anchor -> deeper/adjacent topics. */
export function pickTopics(ctx, size) {
  const cands = scoreCandidates(ctx);
  const picked = []; let budget = LIMITS.maxSessionSec;
  const take = (c) => { picked.push(c); budget -= c.topic.estimatedReadSec; };
  // Variety: when someone chose several subjects, a session should touch more than one of them. Repeating a subject
  // already in the session costs SAME_SUBJECT_PENALTY each time; a chosen subject not yet in the session earns a small bonus.
  const prefs = new Set(ctx.user?.preferredCategories || []);
  const spread = (c) => {
    if (prefs.size < 2) return 0;
    const same = picked.filter((p) => p.topic.category === c.topic.category).length;
    const fresh = prefs.has(c.topic.category) && same === 0 ? FRESH_SUBJECT_BONUS : 0;
    return fresh - same * SAME_SUBJECT_PENALTY;
  };
  const bonus = (c) => picked.reduce((m, p) => Math.max(m, (ctx.graph.adj.get(c.topic.id).get(p.topic.id)?.strength || 0)), 0) * ADJACENCY_BONUS + spread(c);
  const best = (filter) => cands.filter((c) => !picked.includes(c) && c.topic.estimatedReadSec <= budget && filter(c))
    .sort((a, b) => b.score + bonus(b) - (a.score + bonus(a)))[0];

  const forced = ctx.forceTopic && cands.find((c) => c.topic.id === ctx.forceTopic && c.topic.estimatedReadSec <= budget);   // the learner chose "Start this session" on a specific topic
  const anchor = forced || best((c) => c.kind === "new") || best((c) => c.kind === "review" && c.due) || best(() => true);
  if (anchor) take(anchor);
  // one relevant due review (retrieval practice), chosen to connect with the anchor
  if (size >= 2 && ctx.progress.size >= 2) { const r = best((c) => c.kind === "review" && c.due); if (r) take(r); }
  while (picked.length < size) {
    const c = best((x) => x.kind === "new") || best((x) => x.kind === "review" && x.due);
    if (!c) break; take(c);
  }
  // order: something new first (a repeat as the opening bite felt like homework), a quick revisit last
  return [...picked.filter((c) => c.kind === "new"), ...picked.filter((c) => c.kind === "review")];
}

const LINK_TEXT = {
  deepens: (n) => `Deepens ${n}`, "zooms-out": (n) => `Zooms out from ${n}`, "builds-on": (n) => `Builds on ${n}`,
  sibling: (n) => `Sibling of ${n}`, related: (n) => `Connects to ${n}`, parent: (n) => `Deepens ${n}`, prerequisite: (n) => `Builds on ${n}`,
};

/** Why is this topic here? Link to the strongest recently-learned neighbour, else to an earlier item today. */
export function explainConnection(ctx, topic, earlierInSession, kind) {
  const { graph, progress, today } = ctx;
  let best = null;
  for (const [nid, link] of graph.adj.get(topic.id)) {
    const p = progress.get(nid); if (!p || nid === topic.id) continue;
    const w = link.strength * Math.exp(-daysBetween(p.lastDate, today) / 21);
    if (!best || w > best.w) best = { nid, w };
  }
  if (kind === "review") {
    if (best) return { topicId: best.nid, relation: "review", text: `Revisit: connects to ${graph.byId.get(best.nid).title}` };
    return { topicId: topic.id, relation: "review", text: "Spaced review of earlier learning" };
  }
  if (!best) for (const e of earlierInSession) {
    const l = graph.adj.get(topic.id).get(e.id);
    if (l) { best = { nid: e.id }; break; }
  }
  if (best) {
    const rel = describeLink(graph, topic.id, best.nid);
    return { topicId: best.nid, relation: rel, text: LINK_TEXT[rel](graph.byId.get(best.nid).title) };
  }
  return { topicId: null, relation: "new-branch", text: `New branch in ${CATEGORIES[topic.category].label}` };
}

export const videoSearchUrl = (title) => `https://www.youtube.com/results?search_query=${encodeURIComponent(title + " explained")}`;

/** Generate a LearningSession for `today`. Deterministic per (user, date, progress). */
export function generateSession({ graph, completions, sessions, user, today, forceTopicId = null }) {
  const rng = seededRng(`${user.id}:${today}:${completions.length}`);
  const ctx = buildContext({ graph, completions, sessions, user, today, rng }); ctx.forceTopic = forceTopicId;
  const size = Math.max(1, Math.min(LIMITS.maxTopics, user.preferences?.sessionSize || 3));
  const picks = pickTopics(ctx, size);
  const sessionId = uid("sess");
  const seen = [];
  const items = picks.map((c, i) => {
    const t = c.topic;
    const item = {
      id: uid("item"), sessionId, topicId: t.id, order: i + 1, kind: c.kind,
      coreInsight: t.lesson.coreInsight, keyFacts: [...t.lesson.keyFacts], whyItMatters: t.lesson.whyItMatters,
      atomicHabit: t.lesson.atomicHabit, plain: t.lesson.plain,
      // only a real, identified video is attached (embedded in the UI); no "go search for one" placeholders
      videoUrl: t.video ? `https://www.youtube.com/watch?v=${t.video.id}` : null,
      videoTitle: t.video ? t.video.title : null,
      videoMeta: t.video ? { channel: t.video.channel || null, minutes: t.video.minutes || null } : null,
      connection: explainConnection(ctx, t, seen, c.kind), completionStatus: "pending", source: "seed",
    };
    seen.push(t);
    return item;
  });
  const anchor = picks.find((c) => c.kind === "new") || picks[0];
  const root = anchor ? rootOf(graph, anchor.topic.id) : null;
  return {
    id: sessionId, userId: user.id, date: today, generatedAt: nowISO(), status: "pending",
    theme: anchor ? `${CATEGORIES[anchor.topic.category].label} · ${root.title}` : "Free review",
    totalEstimatedSec: picks.reduce((s, c) => s + c.topic.estimatedReadSec, 0), items,
  };
}
