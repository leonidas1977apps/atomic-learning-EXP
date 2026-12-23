import economics from "./economics.js";
import geopolitics from "./geopolitics.js";
import history from "./history.js";
import language from "./language.js";
import science from "./science.js";
import earth from "./earth.js";
import psychology from "./psychology.js";
import politics from "./politics.js";
import it from "./it.js";
import EXPLAIN_PSY from "./explain-psychology.js";
import EXPLAIN_POL from "./explain-politics.js";
import EXPLAIN_IT from "./explain-it.js";
import EXPLAIN_BASE from "./explain.js";
import VIDEOS from "./videos.js";
import { readingSeconds } from "../core/models.js";

const EXPLAIN = { ...EXPLAIN_BASE, ...EXPLAIN_PSY, ...EXPLAIN_POL, ...EXPLAIN_IT };
const FILES = { economics, geopolitics, history, language, science, earth, psychology, politics, it };

/** Build Topic[] from compact seed rows; derives childTopicIds, tags, reading time. Validates references. */
export function loadSeedTopics() {
  const topics = [];
  for (const [category, rows] of Object.entries(FILES)) {
    for (const [id, title, difficulty, parentTopicId, prerequisites, related, coreInsight, keyFacts, whyItMatters, atomicHabit] of rows) {
      if (!EXPLAIN[id]) throw new Error(`Seed error: missing plain-terms explainer for ${id}`);
      const lesson = { coreInsight, keyFacts, whyItMatters, atomicHabit, plain: EXPLAIN[id] };
      topics.push({
        video: VIDEOS[id] || null,
        id, title, category, summary: coreInsight, difficulty,
        tags: [category, ...title.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3)],
        prerequisites: [...prerequisites], relatedTopicIds: [...related],
        parentTopicId, childTopicIds: [], estimatedReadSec: readingSeconds(lesson), lesson,
      });
    }
  }
  const byId = new Map(topics.map((t) => [t.id, t]));
  for (const t of topics) {
    for (const ref of [t.parentTopicId, ...t.prerequisites, ...t.relatedTopicIds].filter(Boolean))
      if (!byId.has(ref)) throw new Error(`Seed error: ${t.id} references unknown topic "${ref}"`);
    if (t.parentTopicId) byId.get(t.parentTopicId).childTopicIds.push(t.id);
  }
  return topics;
}
