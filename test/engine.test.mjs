// Run: node test/engine.test.mjs   (no dependencies)
let assert;
try { assert = (await import("node:assert/strict")).default; } catch {
  // browser fallback so the same test runs in test/index.html
  assert = (c, m) => { if (!c) throw new Error(m || "assertion failed"); };
  assert.equal = (a, b, m) => assert(a === b, `${m || ""} expected ${b}, got ${a}`);
  assert.ok = (c, m) => assert(c, m);
  assert.throws = (fn) => { try { fn(); } catch { return; } throw new Error("expected throw"); };
}
import { loadSeedTopics } from "../src/data/index.js";
import { buildGraph, relationsOf } from "../src/core/graph.js";
import { computeLayout } from "../src/core/layout.js";
import { createUser, createStreak, LIMITS, CATEGORIES } from "../src/core/models.js";
import { generateSession } from "../src/core/sessionEngine.js";
import { addDays } from "../src/core/dates.js";
import { recordCompletionDay, liveStreak } from "../src/core/streak.js";
import { buildPrompt, parseLessons } from "../src/ai/prompts.js";

const topics = loadSeedTopics();
const graph = buildGraph(topics);
assert.equal(topics.length, 161, "all 161 required topics present");
assert.equal(new Set(topics.map((t) => t.id)).size, 161, "unique ids");
for (const t of topics) { assert.equal(t.lesson.keyFacts.length, 3, t.id + " has 3 facts"); assert.ok(t.estimatedReadSec < 70, t.id + " read time " + t.estimatedReadSec); assert.ok(t.lesson.plain.split(/\s+/).length <= 40, t.id + " plain too long"); }
for (const t of topics) assert.ok(graph.adj.get(t.id).size >= 1, t.id + " is connected");
assert.ok(relationsOf(graph, "supply-demand").siblings.length > 0);
const layout = computeLayout(graph); assert.equal(layout.size, 161);

// simulate 45 days of a user completing every item
for (const categories of [["economics", "geopolitics"], []]) {
  const user = createUser("Test", categories);
  let streak = createStreak(user.id); const completions = [], sessions = [];
  let day = "2026-01-01"; let newWithLink = 0, newTotal = 0, reviews = 0, maxSec = 0; const cats = {};
  for (let d = 0; d < 45; d++, day = addDays(day, 1)) {
    const s = generateSession({ graph, completions, sessions, user, today: day });
    assert.ok(s.items.length >= 1 && s.items.length <= LIMITS.maxTopics, "1-3 items");
    assert.ok(s.totalEstimatedSec <= LIMITS.maxSessionSec, "within 3 min");
    assert.equal(new Set(s.items.map((i) => i.topicId)).size, s.items.length, "no dupes in a session");
    maxSec = Math.max(maxSec, s.totalEstimatedSec);
    for (const it of s.items) {
      if (it.kind === "new") { newTotal++; if (d > 0 && it.connection.topicId) newWithLink++; } else reviews++;
      const c = graph.byId.get(it.topicId).category; cats[c] = (cats[c] || 0) + 1;
      completions.push({ id: it.id, userId: user.id, topicId: it.topicId, sessionItemId: it.id, completedAt: `${day}T08:00:0${s.items.indexOf(it)}Z`, date: day, confidenceRating: 2, notes: "" });
      it.completionStatus = "completed";
    }
    sessions.push(s); streak = recordCompletionDay(streak, day);
  }
  console.log(`prefs=${categories.join("+") || "none"}  learned=${new Set(completions.map((c) => c.topicId)).size} reviews=${reviews} maxSec=${maxSec}`, cats);
  assert.equal(streak.current, 45); assert.equal(liveStreak(streak, addDays(day, 5)), 0);
  assert.ok(reviews > 5, "spaced reviews appear");
  assert.ok(newWithLink / (newTotal - 1) > 0.8, "new topics connect to prior learning: " + newWithLink / newTotal);
  if (categories.length) assert.ok(cats[categories[0]] + cats[categories[1]] > 0.5 * Object.values(cats).reduce((a, b) => a + b), "interests favoured");
  assert.ok(Object.keys(cats).length >= 3, "balance across categories");
}

// placement: staircase + level-aware sessions
{
  const { startPlacement, currentQuestion, answer, isDone, buildLevel } = await import("../src/core/placement.js");
  const cats = Object.keys(CATEGORIES);
  let st = startPlacement(["science", "economics"]);
  for (const ok of [true, true, true]) st = answer(st, ok);          // science: all correct
  assert.equal(currentQuestion(st).category, "economics");
  st = answer(st, false); assert.ok(isDone(st));                      // economics: not sure
  const lv = buildLevel(st, cats);
  assert.equal(lv.categories.science, 3); assert.equal(lv.categories.economics, 1); assert.equal(lv.overall, 2);
  const avgDiff = (level) => { const u = createUser("L", [], buildLevel({ correct: Object.fromEntries(cats.map((c) => [c, level === 3 ? 3 : level === 2 ? 2 : 0])) }, cats));
    let tot = 0, n = 0; for (let k = 0; k < 10; k++) { const s = generateSession({ graph, completions: [], sessions: [], user: { ...u, id: "u" + k }, today: "2026-03-01" }); s.items.forEach((i) => { tot += graph.byId.get(i.topicId).difficulty; n++; }); } return tot / n; };
  const b = avgDiff(1), a = avgDiff(3); assert.ok(a > b, `advanced starts deeper than beginner (${a} vs ${b})`);
  assert.ok(b <= 1.2, "beginners start with foundations: " + b);
  // beginners never get a difficulty-3 topic in their first 10 days
  const u = createUser("B", []); const comp = [], sess = []; let d = "2026-04-01";
  for (let k = 0; k < 10; k++, d = addDays(d, 1)) { const s = generateSession({ graph, completions: comp, sessions: sess, user: u, today: d });
    s.items.forEach((i, j) => { assert.ok(graph.byId.get(i.topicId).difficulty <= 2, "no deep-end topics early: " + i.topicId); i.completionStatus = "completed";
      comp.push({ id: i.id, userId: u.id, topicId: i.topicId, sessionItemId: i.id, completedAt: `${d}T08:00:0${j}Z`, date: d, confidenceRating: 2, notes: "" }); }); sess.push(s); }
  console.log("level tests ok", { beginnerAvgDiff: b, advancedAvgDiff: a });
}

// variety: someone who picked three subjects should see more than one of them in (almost) every session
{
  const picks = ["history", "science", "language"]; const u = createUser("V", picks); const comp = [], sess = []; let d = "2026-05-01"; let mixed = 0, total = 0;
  for (let k = 0; k < 20; k++, d = addDays(d, 1)) {
    const s = generateSession({ graph, completions: comp, sessions: sess, user: u, today: d });
    const subjects = new Set(s.items.map((i) => graph.byId.get(i.topicId).category));
    if (s.items.length >= 2) { total++; if (subjects.size >= 2) mixed++; }
    s.items.forEach((i, j) => { i.completionStatus = "completed";
      comp.push({ id: i.id, userId: u.id, topicId: i.topicId, sessionItemId: i.id, completedAt: `${d}T08:00:0${j}Z`, date: d, confidenceRating: 2, notes: "" }); });
    sess.push(s);
  }
  assert.ok(mixed / total >= 0.85, `sessions mix subjects: ${mixed}/${total}`);
  console.log("variety ok", `${mixed}/${total} sessions touch 2+ subjects`);
}

// glossary: definitions are short and actually match lesson text
{
  const GLOSSARY = (await import("../src/data/glossary.js")).default;
  for (const [k, v] of Object.entries(GLOSSARY)) assert.ok(v.split(" ").length <= 22, `gloss "${k}" is short`);
  const text = topics.map((t) => [t.lesson.coreInsight, ...t.lesson.keyFacts, t.lesson.whyItMatters].join(" ")).join(" ").toLowerCase();
  const hit = Object.keys(GLOSSARY).filter((k) => text.includes(k.toLowerCase()));
  assert.ok(hit.length >= 30, `glossary terms found in lessons: ${hit.length}`);
  console.log("glossary ok", hit.length + " terms appear in lessons");
}

// prompt round-trip
const user = createUser("T", ["science"]); const s = generateSession({ graph, completions: [], sessions: [], user, today: "2026-02-01" });
const p = buildPrompt({ graph, session: s, learned: [], user }); assert.ok(p.system.includes("3") && p.user.includes(s.items[0].topicId));
const fake = JSON.stringify({ theme: "x", items: s.items.map((i) => ({ topicId: i.topicId, coreInsight: "One sentence insight.", inPlainTerms: "Everyday example in plain words.", keyFacts: ["a fact", "b fact", "c fact"], whyItMatters: "Because.", atomicHabit: "Do it.", connection: null, video: null })) });
assert.equal(parseLessons(fake, s).items.length, s.items.length);
assert.throws(() => parseLessons("not json", s));
console.log("All tests passed");
