// Anonymous usage statistics through Google Tag Manager (container GTM-N8RQTBCG, which feeds Google Analytics 4).
// Rules: nothing is sent, and the Tag Manager script is not even loaded, until an adult has tapped Allow. Under-16 mode never sends anything.
// Events that happen before the choice are held in memory only (a funnel can still be measured) and thrown away if the answer is No.
// Events carry no names, nicknames or free text: only categories, counts and the build number.
import { VERSION } from "./version.js";
import { getAudience } from "./ui/theme.js";

export const GTM_ID = "GTM-N8RQTBCG";
const KEY = "atomic-learning-exp:analytics";            // "yes" | "no" (absent = not asked yet)
const DEBUG = "atomic-learning-exp:analytics-debug";      // set to "1" to allow sending from localhost while testing
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

const local = () => ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && read(DEBUG) !== "1";
export const isKidsMode = () => getAudience() === "u16";
export const choice = () => read(KEY);
/** True when we should still ask: an adult who has not answered yet (and not a developer machine). */
export const needsConsent = () => !isKidsMode() && !local() && choice() === null;
export const enabled = () => !isKidsMode() && !local() && choice() === "yes";

let queue = [], loaded = false;
const realToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

function load() {
  if (loaded) return; loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  // consent mode: statistics allowed (they just said yes); everything advertising-related stays denied
  window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`; document.head.append(s);
}

const push = (name, params) => { window.dataLayer.push({ event: name, ...params, app_build: VERSION, sim_day: window.app?.today?.() !== realToday() }); };

/** Record an event. Safe to call anywhere, any time. */
export function track(name, params = {}) {
  try {
    if (isKidsMode() || local()) { queue = []; return; }
    const c = choice();
    if (c === "no") return;
    if (c === "yes") { load(); push(name, params); return; }
    if (queue.length < 100) queue.push([name, params]);       // undecided: hold in memory only
  } catch { /* analytics must never break the app */ }
}

export function setConsent(yes) {
  write(KEY, yes ? "yes" : "no");
  if (yes && !isKidsMode() && !local()) { load(); const q = queue; queue = []; q.forEach(([n, p]) => push(n, { ...p, queued: true })); track("analytics_opt_in"); }
  else queue = [];
}
