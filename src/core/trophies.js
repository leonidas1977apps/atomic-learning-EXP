// Streak trophy rules (no DOM). One trophy per 7 days of streak; the name alternates by position in the current streak.
export const TROPHY_EVERY = 7;
export const kindFor = (streakDay) => ((streakDay / TROPHY_EVERY) % 2 === 1 ? "midweek" : "fortnight");
