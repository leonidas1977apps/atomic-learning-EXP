// Progress derived from Completion[]: per-topic mastery + spaced-repetition schedule.
import { dayIndex, daysBetween } from "./dates.js";

export const INTERVALS = [1, 3, 7, 14, 30, 60, 120]; // days between reviews by stage

/** Map topicId -> {count, firstDate, lastDate, lastConfidence, stage, interval, dueDate} */
export function buildProgress(completions) {
  const map = new Map();
  const sorted = [...completions].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  for (const c of sorted) {
    const p = map.get(c.topicId) || { topicId: c.topicId, count: 0, firstDate: c.date, lastDate: c.date, lastConfidence: 2, stage: 0, interval: 1 };
    p.count += 1; p.lastDate = c.date; p.lastConfidence = c.confidenceRating;
    // stage grows with each successful recall; shaky recall steps back, solid recall gets a bonus
    p.stage = Math.max(0, Math.min(INTERVALS.length - 1, p.count - 1 + (c.confidenceRating === 1 ? -1 : c.confidenceRating === 3 ? 0 : 0)));
    if (c.confidenceRating === 1) p.stage = Math.max(0, p.stage - 1);
    p.interval = INTERVALS[p.stage];
    map.set(c.topicId, p);
  }
  for (const p of map.values()) p.dueDate = dayIndex(p.lastDate) + p.interval;
  return map;
}

/** How overdue a learned topic is: 0 = just learned, 1 = due today, >1 overdue. */
export const dueRatio = (p, today) => daysBetween(p.lastDate, today) / p.interval;
export const isDue = (p, today) => dueRatio(p, today) >= 1;
