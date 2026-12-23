// Adaptive placement (staircase): per category start at difficulty 1; a correct answer moves up one level,
// a wrong answer (or "Not sure") stops that category. Max 3 questions per category.
import { QUESTIONS } from "../data/placement.js";

export const LEVEL_NAMES = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" };

export const startPlacement = (categories) => ({ queue: [...categories], difficulty: 1, correct: {}, asked: 0, total: categories.length * 3 });
export const isDone = (s) => s.queue.length === 0;
export const currentQuestion = (s) => (isDone(s) ? null : { category: s.queue[0], difficulty: s.difficulty, ...QUESTIONS[s.queue[0]][s.difficulty] });

/** Returns a new state. correct=false covers "Not sure". */
export function answer(s, correct) {
  const cat = s.queue[0]; const n = (s.correct[cat] || 0) + (correct ? 1 : 0);
  const next = { ...s, correct: { ...s.correct, [cat]: n }, asked: s.asked + 1 };
  if (correct && s.difficulty < 3) return { ...next, difficulty: s.difficulty + 1 };
  return { ...next, queue: s.queue.slice(1), difficulty: 1 };
}

/** 0-1 right = beginner (knows at most the basics), 2 = intermediate, 3 = advanced. */
export const levelFromCorrect = (n) => (n >= 3 ? 3 : n === 2 ? 2 : 1);

/** Turn finished state into a User.level object. Categories not assessed get the overall level. */
export function buildLevel(s, allCategories) {
  const cats = {}; const assessed = Object.keys(s.correct);
  for (const c of assessed) cats[c] = levelFromCorrect(s.correct[c]);
  const overall = assessed.length ? Math.round(assessed.reduce((a, c) => a + cats[c], 0) / assessed.length - 1e-9) /* ties round down: don't over-place */ : 1;
  for (const c of allCategories) if (!(c in cats)) cats[c] = Math.min(overall, 2);
  return { overall, name: LEVEL_NAMES[overall], categories: cats, assessed: assessed.length > 0 };
}

export const defaultLevel = (allCategories) => buildLevel(startPlacement([]), allCategories);
