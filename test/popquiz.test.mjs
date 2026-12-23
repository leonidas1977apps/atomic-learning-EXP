// Pop quiz (rule of 9) checks: due logic, question building, medals, level verdicts.
const assert = (c, m) => { if (!c) throw new Error(m || "assertion failed"); };
import { loadSeedTopics } from "../src/data/index.js";
import { buildGraph } from "../src/core/graph.js";
import { activatePack } from "../src/core/pack.js";
import { LEVEL_NAMES } from "../src/core/placement.js";
import { biteCount, quizDue, buildQuiz, medalFor, gauge, applyVerdict, QUIZ_LEN, RULE } from "../src/core/popquiz.js";

for (const aud of ["adult", "u16"]) {
  activatePack(aud); const topics = loadSeedTopics(aud), graph = buildGraph(topics);
  const comps = topics.slice(0, 12).map((t, i) => ({ topicId: t.id, date: "2026-01-01", id: "c" + i }));
  const state = { user: { id: "u" }, completions: comps.slice(0, 8), quizzes: [] };
  assert(!quizDue(state), "not due at 8 bites");
  state.completions = comps.slice(0, 9); assert(quizDue(state), "due at 9 bites");
  const qs = buildQuiz(state, graph, "2026-01-01"); assert(qs.length === QUIZ_LEN, `${aud}: ${QUIZ_LEN} questions, got ${qs.length}`);
  for (const q of qs) { assert(q.options.length === 4 && new Set(q.options).size === 4, `${aud}: 4 distinct options for ${q.topicId}`); assert(q.answer === 0 && graph.byId.has(q.topicId), "answer/topic"); }
  assert(new Set(qs.map((q) => q.topicId)).size === qs.length, "no repeated topic");
  state.quizzes = [{ skipped: true, atCount: 9 }]; assert(biteCount(state) === 0 && !quizDue(state), "skipping restarts the count of 9");
  state.completions = comps.slice(0, 12).concat(comps.slice(0, 6)); assert(quizDue(state), "due again after 9 more");
}
assert(medalFor(6).kind === "gold" && medalFor(5).kind === "silver" && medalFor(4).kind === "bronze" && medalFor(3) === null, "medal bands");
assert(gauge(6) === "up" && gauge(5) === "up" && gauge(4) === "same" && gauge(3) === "same" && gauge(2) === "down" && gauge(0) === "down", "verdict bands");
const lv = { overall: 1, categories: { a: 1, b: 1 }, name: "x" }; applyVerdict(lv, "down", ["a"], LEVEL_NAMES); assert(lv.categories.a === 1, "never below level 1");
applyVerdict(lv, "up", ["a", "b"], LEVEL_NAMES); assert(lv.categories.a === 2 && lv.categories.b === 2 && lv.overall === 2, "level up applies to asked subjects");
console.log("pop quiz OK");
