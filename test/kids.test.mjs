// Under-16 content pack checks (runs in test/index.html after the main engine test).
const assert = (c, m) => { if (!c) throw new Error(m || "assertion failed"); };
import { loadSeedTopics } from "../src/data/index.js";
import { buildGraph } from "../src/core/graph.js";
import { computeLayout } from "../src/core/layout.js";
import { createUser, createStreak, LIMITS, CATEGORIES, countWords } from "../src/core/models.js";
import { generateSession } from "../src/core/sessionEngine.js";
import { addDays } from "../src/core/dates.js";
import { activatePack } from "../src/core/pack.js";
import { QUESTIONS } from "../src/data/placement.js";
import { LEVEL_NAMES, buildLevel, startPlacement, currentQuestion, answer } from "../src/core/placement.js";

activatePack("u16");
try {
  const topics = loadSeedTopics("u16"), graph = buildGraph(topics), cats = Object.keys(CATEGORIES);
  assert(cats.length === 8, "8 kids subjects");
  assert(topics.length === 96, "96 kids topics, got " + topics.length);
  assert(new Set(topics.map((t) => t.id)).size === 96, "unique ids");
  assert(LEVEL_NAMES[3] === "Superstar", "kids level names active");
  const MAX = { 1: { core: 22, fact: 18, why: 18 }, 2: { core: 30, fact: 24, why: 26 }, 3: { core: 36, fact: 30, why: 30 } };
  for (const c of cats) {
    const mine = topics.filter((t) => t.category === c);
    assert(mine.length === 12, `${c} has 12 topics, got ${mine.length}`);
    for (const d of [1, 2, 3]) assert(mine.filter((t) => t.difficulty === d).length === 4, `${c} level ${d} has 4`);
    for (const d of [1, 2, 3]) { const q = QUESTIONS[c]?.[d]; assert(q && q.q && q.options?.length === 4 && q.answer >= 0 && q.answer < 4, `${c} placement question ${d}`); }
  }
  for (const t of topics) {
    const L = t.lesson, m = MAX[t.difficulty];
    assert(t.id.startsWith(`k-${t.category}-`), t.id + " id prefix");
    assert(L.keyFacts.length === 3, t.id + " has 3 facts");
    assert(countWords(L.coreInsight) <= m.core, `${t.id} coreInsight too long (${countWords(L.coreInsight)})`);
    for (const f of L.keyFacts) assert(countWords(f) <= m.fact, `${t.id} fact too long (${countWords(f)}): ${f}`);
    assert(countWords(L.whyItMatters) <= m.why, `${t.id} whyItMatters too long`);
    assert(countWords(L.plain) <= 36 && countWords(L.plain) >= 6, `${t.id} plain length ${countWords(L.plain)}`);
    assert(L.atomicHabit && countWords(L.atomicHabit) <= 28, t.id + " habit");
    assert(t.estimatedReadSec <= 60, `${t.id} read time ${t.estimatedReadSec}`);
    assert(t.video === null || (/^[\w-]{11}$/.test(t.video.id) && t.video.minutes <= 9), t.id + " kids video must be a reviewed 11-char id, 9 min or less");
    if (t.difficulty === 1) assert(!t.parentTopicId, t.id + " level-1 is a root");
    else { const p = graph.byId.get(t.parentTopicId); assert(p && p.difficulty === t.difficulty - 1 && t.prerequisites.includes(p.id), t.id + " parent chain"); }
    assert(graph.adj.get(t.id).size >= 1, t.id + " connected");
  }
  assert(computeLayout(graph).size === 96, "layout covers all kids topics");
  // each level of learner gets sensible 30-day sessions that stay in budget
  for (const lv of [1, 2, 3]) {
    const user = createUser("Kid", ["maths", "nature"], { overall: lv, name: LEVEL_NAMES[lv], assessed: true, categories: Object.fromEntries(cats.map((c) => [c, lv])) }, "u16");
    const completions = [], sessions = []; let day = "2026-01-01"; const seen = new Set(); let minDiff = 3;
    for (let d = 0; d < 30; d++, day = addDays(day, 1)) {
      const s = generateSession({ graph, completions, sessions, user, today: day });
      assert(s.items.length >= 1 && s.totalEstimatedSec <= LIMITS.maxSessionSec, "kids session within budget");
      for (const it of s.items) { const t = graph.byId.get(it.topicId); if (it.kind === "new") { seen.add(t.id); if (d === 0) minDiff = Math.min(minDiff, t.difficulty); }
        completions.push({ id: it.id, userId: user.id, topicId: it.topicId, sessionItemId: it.id, completedAt: `${day}T08:00:0${s.items.indexOf(it)}Z`, date: day, confidenceRating: 2, notes: "" }); it.completionStatus = "completed"; }
      sessions.push(s);
    }
    assert(seen.size >= 30, `level ${lv} learner met ${seen.size} different topics`);
  }
  // beginners start on Explorer topics
  { const user = createUser("Kid", [], null, "u16"); const s = generateSession({ graph, completions: [], sessions: [], user, today: "2026-01-01" }); assert(s.items.every((i) => graph.byId.get(i.topicId).difficulty === 1), "first kids session is Explorer level"); }
  // placement staircase works on the kids bank
  { let st = startPlacement(["maths"]); for (const ok of [true, true, true]) st = answer(st, ok); assert(buildLevel(st, cats).categories.maths === 3, "3 right = Superstar"); }
  console.log(`kids pack OK: ${topics.length} topics, ${cats.length} subjects`);
} finally { activatePack("adult"); }
