import { daysBetween } from "./dates.js";

/** Record a completion on `date`. A day counts once; consecutive days extend the streak. */
export function recordCompletionDay(streak, date) {
  if (streak.lastCompletedDate === date) return streak;
  const gap = streak.lastCompletedDate ? daysBetween(streak.lastCompletedDate, date) : null;
  const current = gap === 1 ? streak.current + 1 : 1;
  return { ...streak, current, longest: Math.max(streak.longest, current), lastCompletedDate: date };
}

/** Streak to display today: still alive if last completion was today or yesterday. */
export function liveStreak(streak, today) {
  if (!streak.lastCompletedDate) return 0;
  return daysBetween(streak.lastCompletedDate, today) <= 1 ? streak.current : 0;
}
