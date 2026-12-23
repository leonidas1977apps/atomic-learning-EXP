// Prompt templates + response validation. Provider-agnostic: producers return JSON text, we validate it here.
import { CATEGORIES, countWords } from "../core/models.js";

/** Human-readable template (also documented in README). {{placeholders}} are filled by buildPrompt. */
export const SYSTEM_PROMPT = `You write daily atomic-learning sessions for a habit app.
Rules (hard constraints):
1. Maximum 3 topics per session. Write exactly the topics you are given, in the given order.
2. Total reading time 2-3 minutes: each topic at most 130 words across all fields.
3. Highly summarized, factual and precise. Use the reference facts provided; never invent numbers, dates or names. If unsure, omit.
4. Each topic must connect directly to prior learning: set "connection" to one short sentence naming a topic from the learner's history (or an earlier topic in this session).
5. Branch-aware: respect the relation hints (deepens, builds-on, sibling, review). For review topics, prompt retrieval and add one new angle instead of repeating.
6. Text-first. No fluff, no long explanations, no motivational filler, no greetings, no emoji.
7. "video" is optional: include it only if you are certain a real 5-10 minute YouTube video exists, with a full https://www.youtube.com/watch?v=... URL. Otherwise null.
8. Output ONLY valid JSON matching the schema. No markdown fences.`;

export const USER_TEMPLATE = `Today: {{date}}
Learner interests: {{interests}}
Recently learned (newest first): {{history}}

Topics for today (in order):
{{topics}}

Schema:
{"theme": string (<=6 words, names the branch),
 "items": [{"topicId": string, "coreInsight": string (1 sentence, <=25 words),
   "inPlainTerms": string (<=35 words: everyday language plus one concrete example, for a newcomer),
   "keyFacts": [string, string, string] (each <=18 words), "whyItMatters": string (<=18 words),
   "atomicHabit": string (<=18 words, a concrete 1-minute action), "connection": string (<=14 words),
   "video": {"title": string, "url": string, "minutes": number} | null}]}`;

const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");

export function buildPrompt({ graph, session, learned, user }) {
  const history = learned.slice(0, 12).map((id) => graph.byId.get(id).title).join("; ") || "none yet (first session)";
  const interests = (user.preferredCategories.length ? user.preferredCategories : Object.keys(CATEGORIES)).map((c) => CATEGORIES[c].label).join(", ");
  const topics = session.items.map((it, i) => {
    const t = graph.byId.get(it.topicId);
    return `${i + 1}. id=${t.id} | ${t.title} | ${CATEGORIES[t.category].label} | kind=${it.kind} | difficulty=${t.difficulty}/3\n   relation hint: ${it.connection?.text || "new branch"}\n   reference facts: ${it.coreInsight} ${it.keyFacts.join(" ")}`;
  }).join("\n");
  return { system: SYSTEM_PROMPT, user: fill(USER_TEMPLATE, { date: session.date, interests, history, topics }) };
}

const isYouTube = (u) => /^https:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{6,}/.test(u || "");

/** Parse + validate model output against the session. Throws on anything unusable (caller falls back to seed content). */
export function parseLessons(text, session) {
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  let data; try { data = JSON.parse(json); } catch { throw new Error("Model did not return valid JSON"); }
  if (!Array.isArray(data.items) || data.items.length !== session.items.length) throw new Error("Wrong number of items");
  const str = (v, max) => { if (typeof v !== "string" || !v.trim()) throw new Error("Missing field"); if (countWords(v) > max) throw new Error("Field too long"); return v.trim(); };
  const items = data.items.map((raw, i) => {
    if (raw.topicId !== session.items[i].topicId) throw new Error("Topic mismatch/order");
    if (!Array.isArray(raw.keyFacts) || raw.keyFacts.length !== 3) throw new Error("Need exactly 3 key facts");
    const out = {
      coreInsight: str(raw.coreInsight, 30), plain: str(raw.inPlainTerms, 45), keyFacts: raw.keyFacts.map((f) => str(f, 22)),
      whyItMatters: str(raw.whyItMatters, 22), atomicHabit: str(raw.atomicHabit, 22),
      connection: raw.connection ? str(raw.connection, 18) : null,
      video: raw.video && isYouTube(raw.video.url) ? { title: String(raw.video.title || "Video").slice(0, 90), url: raw.video.url, minutes: Number(raw.video.minutes) || null } : null,
    };
    const total = countWords([out.coreInsight, out.plain, ...out.keyFacts, out.whyItMatters, out.atomicHabit].join(" "));
    if (total > 150) throw new Error("Topic exceeds word budget");
    return out;
  });
  return { theme: typeof data.theme === "string" ? data.theme.slice(0, 60) : null, items };
}

/** Apply validated lessons onto a session (immutably). */
export function applyLessons(session, parsed) {
  return {
    ...session, theme: parsed.theme || session.theme,
    items: session.items.map((it, i) => {
      const p = parsed.items[i];
      return { ...it, coreInsight: p.coreInsight, plain: p.plain, keyFacts: p.keyFacts, whyItMatters: p.whyItMatters, atomicHabit: p.atomicHabit,
        connection: p.connection ? { ...(it.connection || {}), text: p.connection } : it.connection,
        // a curated seed video wins over an LLM suggestion; otherwise embed the LLM's (validated) YouTube URL
        videoUrl: it.videoUrl || p.video?.url || null,
        videoTitle: it.videoUrl ? it.videoTitle : p.video ? p.video.title : null,
        videoMeta: it.videoUrl ? it.videoMeta : p.video ? { channel: null, minutes: p.video.minutes } : null, source: "ai" };
    }),
  };
}
