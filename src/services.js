// Application service layer: orchestrates store + engine + AI. The UI only talks to this object.
import { kindFor } from "./core/trophies.js";
import { track } from "./analytics.js";
import { quizDue, untilNext, buildQuiz, medalFor, gauge, applyVerdict } from "./core/popquiz.js";
import { createUser, createStreak, uid } from "./core/models.js";
import { buildGraph } from "./core/graph.js";
import { computeLayout } from "./core/layout.js";
import { generateSession } from "./core/sessionEngine.js";
import { buildContext, recommendNext } from "./core/scoring.js";
import { buildProgress, isDue } from "./core/progress.js";
import { recordCompletionDay, liveStreak } from "./core/streak.js";
import { dayStr, addDays, nowISO, seededRng } from "./core/dates.js";
import { buildPrompt, parseLessons, applyLessons } from "./ai/prompts.js";
import { getProvider } from "./ai/providers.js";
import { loadSeedTopics } from "./data/index.js";
import { activatePack } from "./core/pack.js";
import { defaultLevel, LEVEL_NAMES } from "./core/placement.js";
import { CATEGORIES } from "./core/models.js";

export function createApp(store, topics) {
  let graph = buildGraph(topics);
  let layout = null;
  const app = {
    graph, topics, store,
    /** Swap the whole content pack (adult / u16): topics, graph, subjects, level names, placement questions. */
    loadPack(aud) { activatePack(aud); app.topics = loadSeedTopics(aud); graph = app.graph = buildGraph(app.topics); layout = null; },
    get state() { return store.state; },
    today: () => addDays(dayStr(), store.state.settings.dayOffset || 0),
    get layout() { return (layout ||= computeLayout(app.graph)); },

    onboard(name, categories, level = null, audience = "adult", mascot = "owl") {
      store.update((s) => { s.user = createUser(name || "Learner", categories, level, audience); s.user.mascot = mascot; s.streak = createStreak(s.user.id); });
      track("onboarding_complete", { level: level?.name || "Beginner", topics_picked: categories.length });
    },
    setAudience(a) {
      a = a === "u16" ? "u16" : "adult";
      if (store.state.user && store.state.user.audience === a) return;
      app.loadPack(a);
      // the two ages have different lessons, so progress starts fresh (name, buddy and streak record are kept)
      store.update((s) => { const u = s.user; if (!u) return; u.audience = a; s.sessions = []; s.completions = []; s.quizzes = []; u.level = defaultLevel(Object.keys(CATEGORIES)); u.preferredCategories = []; u.preferences.categories = [];
        u.interestWeights = Object.fromEntries(Object.keys(CATEGORIES).map((c) => [c, 0.6])); });
    },
    /** Manually override placement (all categories). */
    setLevel(n) {
      store.update((s) => { const l = s.user.level; l.overall = n; l.name = LEVEL_NAMES[n]; for (const c of Object.keys(l.categories)) l.categories[c] = n; });
    },
    setPreferences({ categories, sessionSize }) {
      store.update((s) => {
        if (categories) { s.user.preferredCategories = categories; s.user.preferences.categories = categories;
          for (const c of Object.keys(s.user.interestWeights)) s.user.interestWeights[c] = categories.length ? (categories.includes(c) ? 1 : 0.35) : 0.6; }
        if (sessionSize) s.user.preferences.sessionSize = sessionSize;
      });
    },
    setSettings(patch) { store.update((s) => Object.assign(s.settings, patch)); },

    /** The newest session dated today (there can be extra "continue learning" ones). */
    todaySession() { const today = app.today(); return [...store.state.sessions].reverse().find((x) => x.date === today) || null; },
    /** Another session on the same day for anyone who wants to keep going. Returns it, or null when nothing is left to offer. */
    async moreSession(forceTopicId = null) {
      const s = store.state; const today = app.today();
      let session = generateSession({ graph, completions: s.completions, sessions: s.sessions, user: s.user, today, forceTopicId });
      if (!session.items.length) return null;
      session = await app.enrich(session);
      store.update((st) => { st.sessions.push(session); });
      track("next_session_start", { chosen_topic: !!forceTopicId });
      return session;
    },

    /** Today's session; generates (and optionally AI-enriches) it once per day. */
    async ensureSession() {
      const s = store.state; const today = app.today();
      let session = app.todaySession();
      if (session) return session;
      session = generateSession({ graph, completions: s.completions, sessions: s.sessions, user: s.user, today });
      session = await app.enrich(session);
      // single update (one notification): never notify before the caller has registered the in-flight promise
      store.update((st) => {
        st.sessions.forEach((x) => { if (x.date < today && x.status !== "completed") x.status = "expired"; });
        st.sessions.push(session); st.user.lastSessionDate = today;
      });
      return session;
    },

    /** Rewrite lessons with the configured LLM; any failure falls back to the seed lessons. */
    async enrich(session) {
      if (store.state.user?.audience === "u16") return session;   // under-16 mode never sends anything to an outside AI service
      const cfg = store.state.settings; const provider = getProvider(cfg.provider);
      if (!provider.generate || (provider.needsKey && !cfg.apiKey)) return session;
      const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 30000);
      try {
        const learned = [...new Set([...store.state.completions].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).map((c) => c.topicId))];
        const { system, user } = buildPrompt({ graph, session, learned, user: store.state.user });
        const text = await provider.generate({ system, user, signal: ctl.signal, settings: cfg });
        return applyLessons(session, parseLessons(text, session));
      } catch (e) { return { ...session, aiError: String(e.message || e).slice(0, 160) }; }
      finally { clearTimeout(timer); }
    },

    /** Mark a session item learned. Records Completion, updates session status and streak. */
    completeItem(itemId, { confidence = 2, notes = "" } = {}) {
      let info = null;
      store.update((s) => {
        const session = s.sessions.find((x) => x.items.some((i) => i.id === itemId));
        const item = session.items.find((i) => i.id === itemId);
        if (item.completionStatus === "completed") return;
        item.completionStatus = "completed";
        session.status = session.items.every((i) => i.completionStatus === "completed") ? "completed" : "in_progress";
        app._record(s, item.topicId, itemId, confidence, notes);
        info = { kind: item.kind, rating: confidence, position: item.order, done: session.status === "completed", n: session.items.length };
      });
      if (info) { track("bite_learned", { kind: info.kind, rating: info.rating, position: info.position }); if (info.done) track("session_complete", { bites: info.n, streak: store.state.streak?.current || 0 }); }
    },
    /** Review/learn a topic outside of a session (Topic Detail). */
    completeTopic(topicId, { confidence = 2, notes = "" } = {}) {
      store.update((s) => app._record(s, topicId, null, confidence, notes));
      track("topic_marked_known", { rating: confidence });
    },
    _record(s, topicId, sessionItemId, confidenceRating, notes) {
      const date = app.today();
      s.completions.push({ id: uid("comp"), userId: s.user.id, topicId, sessionItemId, completedAt: nowISO(), date, confidenceRating, notes });
      const before = s.streak?.current || 0;
      s.streak = recordCompletionDay(s.streak, date); s.user.learningStreak = s.streak.current;
      // a trophy for every 7 days in a row. Art follows the global order earned (n), the name follows the position in this streak.
      const cur = s.streak.current, list = (s.trophies ||= []);
      if (cur > before && cur % 7 === 0 && list.at(-1)?.date !== date) track("trophy_earned", { day: cur });
      if (cur > before && cur % 7 === 0 && list.at(-1)?.date !== date) list.push({ id: uid("tro"), n: list.length + 1, kind: kindFor(cur), date, day: cur, seen: false });
    },

    /** Streak trophies. */
    trophies: () => store.state.trophies || [],
    unseenTrophy: () => (store.state.trophies || []).find((t) => !t.seen) || null,
    markTrophySeen(id) { store.update((s) => { const t = (s.trophies || []).find((x) => x.id === id); if (t) t.seen = true; }); },
    /** Pop quiz (rule of 9). */
    quizDue: () => quizDue(store.state),
    bitesUntilQuiz: () => untilNext(store.state),
    buildQuiz: () => buildQuiz(store.state, app.graph, app.today()),
    /** Record a finished quiz: medal, level verdict (applied to the subjects asked about) and a marker so the next one is 9 bites away. */
    finishQuiz(questions, correct) {
      const total = questions.length, cats = [...new Set(questions.map((q) => q.category))], medal = medalFor(correct), verdict = gauge(correct, total);
      let res; store.update((s) => { (s.quizzes ||= []);
        // moving UP is applied; stepping DOWN is only suggested (the learner chooses: see stepDown)
        const before = s.user.level.overall;
        res = verdict === "down" ? { moved: [], after: {}, before, afterOverall: before, canStepDown: cats.some((c) => (s.user.level.categories[c] ?? before) > 1) } : applyVerdict(s.user.level, verdict, cats, LEVEL_NAMES);
        s.quizzes.push({ id: uid("quiz"), date: app.today(), total, correct, medal: medal?.kind || null, verdict, levelBefore: before, levelAfter: s.user.level.overall, moved: res.moved, categories: cats, atCount: s.completions.length }); });
      track("replay_finish", { correct, total, medal: medal?.kind || "none", verdict });
      return { medal: medal?.kind || null, verdict, cats, ...res };
    },
    /** The learner accepted the suggestion after a hard quiz: ease every subject asked about back one level. */
    stepDown(cats) {
      let res; store.update((s) => { res = applyVerdict(s.user.level, "down", cats, LEVEL_NAMES); const q = (s.quizzes || []).at(-1);
        if (q && !q.skipped) { q.levelAfter = s.user.level.overall; q.moved = res.moved; q.steppedDown = true; } });
      return res;
    },
    /** Skipped: no penalty, no medal; the next quiz is due after 9 more bites. */
    skipQuiz() { track("replay_skip"); store.update((s) => { (s.quizzes ||= []).push({ id: uid("quiz"), date: app.today(), skipped: true, atCount: s.completions.length }); }); },
    quizzes: () => store.state.quizzes || [],
    progress: () => buildProgress(store.state.completions),
    streak: () => ({ ...store.state.streak, live: liveStreak(store.state.streak, app.today()) }),
    context() {
      const s = store.state;
      return buildContext({ graph, completions: s.completions, sessions: s.sessions, user: s.user, today: app.today(), rng: seededRng(`map:${app.today()}:${s.completions.length}`) });
    },
    /** Map data: progress, due-for-review ids, suggested next topics. */
    mapState() {
      const ctx = app.context();
      const due = new Set([...ctx.progress.values()].filter((p) => isDue(p, ctx.today)).map((p) => p.topicId));
      const suggestions = recommendNext(ctx, 3);
      return { progress: ctx.progress, due, suggestions, suggestedIds: new Set(suggestions.map((c) => c.topic.id)), lastTopicId: ctx.recentTopicIds[0] || null };
    },
    advanceDay() { store.update((s) => { s.settings.dayOffset = (s.settings.dayOffset || 0) + 1; }); },
    reset() { store.reset(); app.loadPack("adult"); try { localStorage.removeItem("atomic-learning-exp:audience"); } catch { /* ignore */ } },
    setToured() { store.update((s) => { if (s.user) s.user.toured = true; }); },
    setMascot(id) { store.update((s) => { if (s.user) s.user.mascot = id; }); },
  };
  return app;
}
