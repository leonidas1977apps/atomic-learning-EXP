// Persistence layer. One serializable state tree behind a tiny observable store.
// Swap `adapter` (anything with getItem/setItem/removeItem, sync or async-wrapped) for IndexedDB or a REST client
// without touching core/ or ui/. See README "Storage approach".

const KEY = "atomic-learning-exp:v1";

export const defaultState = () => ({
  version: 1,
  user: null,            // User
  sessions: [],          // LearningSession[] (items embedded)
  completions: [],       // Completion[]
  trophies: [],          // streak trophies: { id, n (order earned), kind, date, day (streak length), seen }
  quizzes: [],           // pop quiz results: { date, total, correct, medal, verdict, levelBefore, levelAfter, atCount } or { skipped: true, atCount }
  streak: null,          // Streak
  settings: { provider: "offline", model: "", baseUrl: "", apiKey: "", dayOffset: 0 },
});

export class Store {
  constructor(adapter = globalThis.localStorage, key = KEY) {
    this.adapter = adapter; this.key = key; this.listeners = new Set();
    this.state = this.load();
  }
  load() {
    try { const raw = this.adapter?.getItem(this.key); if (raw) return { ...defaultState(), ...JSON.parse(raw) }; } catch { /* corrupted: start fresh */ }
    return defaultState();
  }
  save() { try { this.adapter?.setItem(this.key, JSON.stringify(this.state)); } catch { /* quota: ignore */ } }
  /** Mutate via fn(state); persists and notifies subscribers. */
  update(fn) { fn(this.state); this.save(); this.listeners.forEach((l) => l(this.state)); }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  reset() { this.adapter?.removeItem(this.key); this.state = defaultState(); this.listeners.forEach((l) => l(this.state)); }
  export() { return JSON.stringify(this.state, null, 2); }
}
