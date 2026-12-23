// Under-16 content pack: 8 school-style subjects, 12 bites each (4 per level). Levels use friendlier names than the adult pack.
import * as maths from "./maths.js";
import * as nature from "./nature.js";
import * as science from "./science.js";
import * as space from "./space.js";
import * as tech from "./tech.js";
import * as words from "./words.js";
import * as past from "./past.js";
import * as life from "./life.js";

export const KIDS_CATEGORIES = {
  maths:   { label: "Numbers & patterns", color: "#f97316" },
  nature:  { label: "Animals & nature",   color: "#22a559" },
  science: { label: "Science lab",        color: "#3b82f6" },
  space:   { label: "Earth & space",      color: "#6366f1" },
  tech:    { label: "Tech & coding",      color: "#06b6d4" },
  words:   { label: "Words & stories",    color: "#14b8a6" },
  past:    { label: "Past & people",      color: "#8b5cf6" },
  life:    { label: "Life skills",        color: "#ec4899" },
};
// Working names; to be tested with the focus group.
export const KIDS_LEVEL_NAMES = { 1: "Explorer", 2: "Trailblazer", 3: "Superstar" };
export const KIDS_FILES = { maths, nature, science, space, tech, words, past, life };
export const KIDS_ROWS = Object.fromEntries(Object.entries(KIDS_FILES).map(([k, m]) => [k, m.rows]));
export const KIDS_EXPLAIN = Object.assign({}, ...Object.values(KIDS_FILES).map((m) => m.explain));
export const KIDS_QUESTIONS = Object.fromEntries(Object.entries(KIDS_FILES).map(([k, m]) => [k, m.questions]));
