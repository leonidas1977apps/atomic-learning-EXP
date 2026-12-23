// Domain models (plain objects + factories). No DOM, no storage: safe to run in Node.

/**
 * @typedef {Object} User
 * @property {string} id @property {string} name
 * @property {{categories:string[], sessionSize:number}} preferences
 * @property {Object<string,number>} interestWeights  category -> 0..1
 * @property {string[]} preferredCategories
 * @property {number} learningStreak  mirror of Streak.current (denormalized)
 * @property {string|null} lastSessionDate  YYYY-MM-DD
 *
 * @typedef {Object} Topic
 * @property {string} id @property {string} title @property {string} category
 * @property {string} summary @property {1|2|3} difficulty @property {string[]} tags
 * @property {string[]} prerequisites @property {string[]} relatedTopicIds
 * @property {string|null} parentTopicId @property {string[]} childTopicIds
 * @property {number} estimatedReadSec
 * @property {{coreInsight:string,keyFacts:string[],whyItMatters:string,atomicHabit:string}} lesson  offline/seed lesson
 *
 * @typedef {Object} LearningSession
 * @property {string} id @property {string} userId @property {string} date
 * @property {string} theme @property {string} generatedAt @property {number} totalEstimatedSec
 * @property {'pending'|'in_progress'|'completed'|'expired'} status
 * @property {SessionItem[]} items
 *
 * @typedef {Object} SessionItem
 * @property {string} id @property {string} sessionId @property {string} topicId @property {number} order
 * @property {'new'|'review'} kind
 * @property {string} coreInsight @property {string[]} keyFacts @property {string} whyItMatters
 * @property {string} atomicHabit @property {string|null} videoUrl @property {string|null} videoTitle
 * @property {{topicId:string,relation:string,text:string}|null} connection
 * @property {'pending'|'completed'} completionStatus @property {'seed'|'ai'} source
 *
 * @typedef {Object} Completion
 * @property {string} id @property {string} userId @property {string} topicId
 * @property {string|null} sessionItemId @property {string} completedAt  ISO
 * @property {string} date  local YYYY-MM-DD @property {1|2|3} confidenceRating @property {string} notes
 *
 * @typedef {Object} KnowledgeGraphNode   (derived, see core/graph.js projectNodes)
 * @property {string} id @property {string} topicId @property {number} positionX @property {number} positionY
 * @property {'learned'|'review'|'suggested'|'frontier'|'locked'} state @property {number} branchDepth
 *
 * @typedef {Object} KnowledgeGraphEdge
 * @property {string} id @property {string} fromTopicId @property {string} toTopicId
 * @property {'parent'|'prerequisite'|'related'|'sibling'} relationType @property {number} strength
 *
 * @typedef {Object} Streak
 * @property {string} userId @property {number} current @property {number} longest @property {string|null} lastCompletedDate
 */

export const CATEGORIES = {
  economics:  { label: "Economics",           color: "#e08a1e" },
  geopolitics:{ label: "Geopolitics",         color: "#d6455d" },
  history:    { label: "History",             color: "#8b5cf6" },
  language:   { label: "Language & Literature", color: "#0f9f9a" },
  science:    { label: "Science",             color: "#3b82f6" },
  earth:      { label: "Earth Sciences",      color: "#4d9a3b" },
  psychology: { label: "Psychology",          color: "#ec4899" },
  politics:   { label: "Politics",            color: "#ca8a04" },
  it:         { label: "Information Tech",    color: "#06b6d4" },
};

export const RELATION = { PARENT: "parent", PREREQ: "prerequisite", RELATED: "related", SIBLING: "sibling" };

// Session budget: reading + doing the habit must fit in 2-3 minutes.
export const LIMITS = { maxTopics: 3, maxSessionSec: 180, minSessionSec: 60, wordsPerMinute: 170, overheadSecPerTopic: 8 /* pause to recall and plan the habit; video and "where it fits" are optional extras, not counted */ };

export const uid = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-3)}`;

export const countWords = (s) => (s.trim().match(/\S+/g) || []).length;

export function lessonWords(lesson) {
  return countWords([lesson.coreInsight, ...lesson.keyFacts, lesson.whyItMatters, lesson.atomicHabit, lesson.plain || ""].join(" "));
}
export function readingSeconds(lesson) {
  return Math.round((lessonWords(lesson) / LIMITS.wordsPerMinute) * 60 + LIMITS.overheadSecPerTopic);
}

/** level: { overall:1|2|3, name, categories:{cat:1|2|3}, assessed } from core/placement.js (null = beginner everywhere). */
export function createUser(name = "Learner", categories = [], level = null, audience = "adult") {
  const interestWeights = {};
  for (const c of Object.keys(CATEGORIES)) interestWeights[c] = categories.length ? (categories.includes(c) ? 1 : 0.35) : 0.6;
  return {
    id: uid("user"), name,
    preferences: { categories: [...categories], sessionSize: 3 },
    interestWeights, preferredCategories: [...categories],
    audience: audience === "u16" ? "u16" : "adult",   // coarse age range only (under 16 / 16 or over); no birthdate is ever stored
    learningStreak: 0, lastSessionDate: null,
    level: level || { overall: 1, name: "Beginner", assessed: false, categories: Object.fromEntries(Object.keys(CATEGORIES).map((c) => [c, 1])) },
  };
}

export const createStreak = (userId) => ({ userId, current: 0, longest: 0, lastCompletedDate: null });
