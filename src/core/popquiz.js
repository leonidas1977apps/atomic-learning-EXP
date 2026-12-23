// The "rule of 9": after every 9 bites learned, an optional 6-question pop quiz checks how well the last bites stuck.
// Pure logic (no DOM). Questions are built from the lessons the learner just met, so the quiz works for every subject and both age packs.
import { seededRng } from "./dates.js";

export const RULE = 9;          // bites between pop quizzes (3 normal sessions)
export const QUIZ_LEN = 6;      // questions per quiz: ~90 seconds; enough to separate 6/6, 5/6, 4/6 and weak scores without feeling like an exam
export const MEDALS = [{ min: 6, kind: "gold", label: "Gold" }, { min: 5, kind: "silver", label: "Silver" }, { min: 4, kind: "bronze", label: "Bronze" }];

/** Bites learned since the last pop quiz (taken or skipped). */
export const biteCount = (state) => state.completions.length - ((state.quizzes || []).at(-1)?.atCount ?? 0);
/** Quiz is due once 9 bites are in AND today's session is finished, so it never interrupts a session. */
export const quizDue = (state) => !!state.user && biteCount(state) >= RULE;
export const untilNext = (state) => Math.max(0, RULE - biteCount(state));

const shuffled = (arr, rnd) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Build the quiz: a mix of "which fact is true of X?" and "which topic is this fact about?" over the most recently learned topics. */
export function buildQuiz(state, graph, today) {
  const recent = []; for (let i = state.completions.length - 1; i >= 0 && recent.length < RULE; i--) { const t = graph.byId.get(state.completions[i].topicId); if (t && !recent.includes(t)) recent.push(t); }
  const rnd = seededRng(`quiz:${today}:${state.completions.length}`);
  const chosen = shuffled(recent, rnd).slice(0, QUIZ_LEN);
  const all = [...graph.byId.values()];
  return chosen.map((t, k) => {
    const fact = t.lesson.keyFacts[Math.floor(rnd() * t.lesson.keyFacts.length)];
    const others = shuffled(all.filter((o) => o.id !== t.id), rnd);
    const near = [...others.filter((o) => o.category === t.category), ...others.filter((o) => o.category !== t.category)];
    if (k % 2 === 0) {   // statement choice
      const wrong = near.map((o) => o.lesson.keyFacts[Math.floor(rnd() * o.lesson.keyFacts.length)]).filter((f) => f !== fact).slice(0, 3);
      return { topicId: t.id, category: t.category, difficulty: t.difficulty, q: `Which of these is true about “${t.title}”?`, options: [fact, ...wrong], answer: 0 };
    }
    const wrong = near.slice(0, 3).map((o) => o.title);
    return { topicId: t.id, category: t.category, difficulty: t.difficulty, q: `Which topic is this about? “${fact}”`, options: [t.title, ...wrong], answer: 0 };
  });
}

export const medalFor = (correct) => MEDALS.find((m) => correct >= m.min) || null;

/** 5+ right: move up a level; 2 or fewer: step down; otherwise stay. Applied to every subject that was asked about. */
export function gauge(correct, total = QUIZ_LEN) {
  const r = correct / total; return r >= 5 / 6 - 1e-9 ? "up" : r <= 2 / 6 + 1e-9 ? "down" : "same";
}

/** Apply a verdict to a User.level object (mutates). Returns {changed, before, after} using the overall level. */
export function applyVerdict(level, verdict, categories, names) {
  const before = level.overall; if (verdict === "same") return { changed: false, before, after: before };
  const d = verdict === "up" ? 1 : -1;
  for (const c of categories) level.categories[c] = Math.max(1, Math.min(3, (level.categories[c] ?? before) + d));
  const vals = Object.values(level.categories); level.overall = Math.max(1, Math.min(3, Math.round(vals.reduce((a, v) => a + v, 0) / vals.length - 1e-9))); level.name = names[level.overall];
  return { changed: level.overall !== before || categories.length > 0, before, after: level.overall };
}
