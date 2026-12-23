// Streak trophies: one per 7 days, names alternate, order is identical for everyone.
const assert = (c, m) => { if (!c) throw new Error(m || "assertion failed"); };
import { Store } from "../src/storage/store.js";
import { createApp } from "../src/services.js";
import { loadSeedTopics } from "../src/data/index.js";
import { kindFor } from "../src/core/trophies.js";
import { designOf, DESIGNS } from "../src/ui/trophies.js";

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const topics = loadSeedTopics("adult"), store = new Store(mem(), "t"), app = createApp(store, topics);
app.onboard("T", [], null, "adult", "owl");
for (let d = 0; d <= 21; d++) { app.setSettings({ dayOffset: d }); app.completeTopic(topics[d % topics.length].id); app.completeTopic(topics[(d + 3) % topics.length].id); }   // two completions a day: still one streak day
const t = app.trophies();
assert(t.length === 3, "3 trophies after a 22-day streak, got " + t.length);
assert(t.map((x) => x.day).join() === "7,14,21", "earned at days 7, 14, 21");
assert(t.map((x) => x.kind).join() === "midweek,fortnight,midweek", "names alternate: " + t.map((x) => x.kind));
assert(t.map((x) => x.n).join() === "1,2,3", "art order is 1,2,3");
assert(kindFor(7) === "midweek" && kindFor(14) === "fortnight" && kindFor(28) === "fortnight", "kindFor");
assert(app.unseenTrophy()?.n === 1, "first unseen is #1"); app.markTrophySeen(t[0].id); assert(app.unseenTrophy()?.n === 2, "seen moves on");
const seen = new Set(Array.from({ length: DESIGNS }, (_, i) => { const d = designOf(i + 1); return d.palette.name; })); assert(seen.size === DESIGNS, "every design has its own palette");
assert(designOf(1).palette.name === designOf(DESIGNS + 1).palette.name && designOf(DESIGNS + 1).series === 2, "series repeats after " + DESIGNS);
// a broken streak starts again at 1 and earns the next trophy in the same global order
app.setSettings({ dayOffset: 40 }); app.completeTopic(topics[0].id);
for (let d = 41; d <= 46; d++) { app.setSettings({ dayOffset: d }); app.completeTopic(topics[1].id); }
assert(app.trophies().length === 4 && app.trophies()[3].n === 4 && app.trophies()[3].kind === "midweek", "restarted streak earns #4 named Midweek again");
console.log("trophies OK");
