# Atomic Learning EXP

Experimental fork of Atomic Learning. Uses its own storage key (`atomic-learning-exp:v1`) and cache so it never touches the main app's data.

A mobile-first daily micro-learning habit app: up to 3 factual topics per day (2–3 min), each linked to prior learning, with a growing branch-based knowledge map, spaced review and streaks. Not a course platform.

## Run

No build step, no dependencies. Serve the folder over HTTP (ES modules need it):

```bash
ruby server.rb 8080      # no-cache dev server; or: python3 -m http.server 8080 / npx serve .
```
Open http://localhost:8080. Tests (pure logic, 45-day simulation): `node test/engine.test.mjs`, or open `/test/index.html` in a browser.

Settings (⚙) has "Simulate next day" so you can watch sessions branch, reviews appear and streaks grow.

## Structure

```
index.html, styles.css
src/
  data/        seed topics: 161 topics in 9 families (compact rows) + loader/validator   -> seed data
  core/        pure logic, no DOM/storage (runs in Node)
    models.js    typedefs + factories + limits      graph.js    graph building, relations, node projection
    scoring.js   recommendation scoring             sessionEngine.js  session generation
    progress.js  mastery + spaced repetition        streak.js, dates.js
    layout.js    force-directed layout (graph visualization data)
  ai/          prompts.js (templates + validation), providers.js (Anthropic / OpenAI-compatible / Gemini / offline)
  storage/     store.js  observable store over a pluggable adapter (localStorage)
  services.js  application service layer (the only thing the UI calls)
  ui/          today, map (SVG pan/zoom/pinch), history, detail (topic sheet), settings
test/          engine simulation
```

## Data models
Defined as JSDoc typedefs in `src/core/models.js`: User, Topic, LearningSession, SessionItem, Completion, KnowledgeGraphNode, KnowledgeGraphEdge, Streak. Nodes are *derived* (`projectNodes`) from progress + layout, edges from topic relations, so the graph can never drift from the data. `Topic.lesson` holds the offline lesson; AI rewrites are stored on `SessionItem` (`source: "ai"`).

Graph relations: parent, child, sibling, prerequisite, related (strengths 1.0 / 1.0 / 0.4 / 0.8 / 0.6). Revisits are `kind: "review"` items driven by spaced repetition; node states: learned, review (due), suggested, frontier (adjacent to learned), locked.

## Recommendation engine (`scoring.js`)
Every topic is scored as a **new** or **review** candidate from eight 0–1 factors:

| factor | meaning |
|---|---|
| relation | link strength to learned topics, decayed by recency (21-day) |
| relevance | category share + tag overlap with the last 10 studied |
| novelty | new = 1, review = 0.25 |
| spaced | due ratio vs. interval (reviews only; weight 0.40) |
| balance | penalizes categories over-represented in last 14 days |
| interest | user's category weight |
| continuity | link to one of the last 5 studied (most recent weighs most) |
| long-term value | graph centrality + difficulty fit to current level |

New topics are multiplied by a prerequisite/parent gate (cold start picks roots), unfinished recent topics are damped (no over-exposure), and a ±8% seeded jitter randomizes within relevant picks. `sessionEngine.pickTopics` then builds the session: best new anchor → one due review adjacent to it → adjacent new topics (+0.18 adjacency bonus), all within a 180 s reading budget. Order is review → anchor → deeper. Review ladder: 1/3/7/14/30/60/120 days, stepping back after a "Shaky" rating.

## Onboarding and placement
First run: welcome -> name + interests -> quick placement check -> result (`ui/onboarding.js`). The check (`core/placement.js`, questions in `data/placement.js`) is an adaptive staircase per chosen category: start at difficulty 1, a correct answer moves up, a wrong answer or "I'm not sure" stops that category (max 3 questions each). 0-1 correct = Beginner, 2 = Intermediate, 3 = Advanced; the overall level is the average, ties rounding down. Results are stored on `User.level` (overall + per category) and can be overridden in Settings.

The level shapes recommendations (`scoring.js`): allowed difficulty = category level, +1 for every 3 topics learned in that category; harder topics are heavily demoted, beginners need prerequisites first, and advanced users skip difficulty-1 basics. Cards show a "Foundation" row listing the prerequisite topics, so no topic arrives without context.

## Today: bite pages
`ui/today.js` shows one full-height bite page at a time in a carousel: title, core insight, "In plain terms" (an everyday explainer, `data/explain.js`), numbered key facts, why it matters, atomic habit, "Builds on" (prerequisite summaries), "Where it leads", and, straight after the key facts, a "Watch & learn more" video card when one exists: YouTube's own thumbnail (pre-cached) at container width; tapping plays it in place via the YouTube embedded player (youtube-nocookie.com), with an "Open on YouTube" link underneath as a fallback. Progressive disclosure: bite N+1 is locked (`inert`, disabled step) until bite N is marked learned; then "Next bite" slides the track left with a 300 ms `cubic-bezier(0.645, 0.045, 0.355, 1)` (ease-in-out cubic) transition. Videos come from `data/videos.js` (curated) or a validated YouTube URL from the LLM; the seed list covers 90 of the 102 topics (4-12 min videos from educational channels, checked via YouTube oEmbed); topics without one fall back to a YouTube search link in the topic sheet.

## AI prompt + providers
`src/ai/prompts.js` holds `SYSTEM_PROMPT` and `USER_TEMPLATE` (≤3 topics, ≤90 words/topic, factual, branch-aware, optional YouTube only if certain, JSON only). The engine picks topics and grounds the LLM with the seed facts; `parseLessons` validates count, order, 3 facts, word budgets and YouTube URL shape. Any failure falls back to seed lessons, so the app never breaks offline. Add a provider = one entry in `providers.js` (`generate({system,user,signal,settings}) -> text`). The OpenAI-compatible adapter covers OpenAI, OpenRouter, Groq, Ollama, LM Studio via Base URL.

**Security note:** keys typed in the browser live in localStorage. For production, point Base URL at your own proxy that holds the keys.

## API design (server mode)
The service layer maps 1:1 to REST if you add a backend:

```
POST /v1/users                      -> User               GET  /v1/topics, /v1/graph
GET  /v1/sessions/today             -> LearningSession (generate-if-missing, idempotent per day)
POST /v1/session-items/:id/complete {confidence, notes} -> Completion + Streak
POST /v1/topics/:id/review          {confidence, notes} -> Completion
GET  /v1/graph/nodes                -> KnowledgeGraphNode[]   GET /v1/recommendations?limit=3
GET  /v1/history, /v1/streak
```

## Storage approach
Single JSON state in localStorage behind `Store` (adapter interface: `getItem/setItem/removeItem`). Next steps: IndexedDB adapter for large histories, or a sync adapter posting the state diff to the API above. Progress and streaks are derived from the append-only `completions` log.

## Installable PWA
`manifest.webmanifest` (standalone, portrait, icons in `icons/`) plus `sw.js` (network-first, so edits always show; falls back to cache offline; YouTube content is never cached). The service worker only registers on HTTPS or localhost. To test on a phone: serve over Wi-Fi (`http://<mac-ip>:8080`, works as a home-screen shortcut) or deploy the folder to any static HTTPS host (Netlify, Cloudflare Pages, GitHub Pages) for a true install prompt; pwabuilder.com can then wrap that URL as an Android package.

## Extension notes
- Topics: add rows in `src/data/*.js` (`[id,title,difficulty,parent,prereqs,related,insight,facts[3],why,habit]`); the loader validates references.
- LLM-generated topics: have the model propose rows in this format, validate with the loader, then append.
- Videos: 90 topics ship a curated thumbnail preview, the rest offer a YouTube search link; curated video URLs can go on the topic or arrive from the LLM.
- Ideas: push reminders, quizzes on review, per-branch goals, shared maps, timeline replay slider on the map.

## Run and deploy
- Local: `ruby server.rb 8080`, then open http://localhost:8080 (tests at `/test/`).
- GitHub Pages: push this folder to a repository, then Settings → Pages → Deploy from branch `main` / root. All paths are relative, so it works under `https://<user>.github.io/<repo>/`, and HTTPS enables the PWA install prompt on Android.
- No secrets live in the repo: LLM provider keys are entered in Settings and stay in the browser's localStorage.
