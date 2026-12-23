// Trophy shelf (History tab) and the reveal screen shown when a streak trophy is earned.
import { h, mount, fmtDate } from "./dom.js";
import { starBurst, celebration } from "./mascots.js";
import { sfx, jingle } from "./sound.js";
import { KINDS, kindFor, trophySvg, mysteryTrophy, trophyName, designOf, DESIGNS } from "./trophies.js";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Swipeable shelf: earned trophies first, then the next two as covered-up mysteries (kind revealed, design not). */
export function trophyShelf(app) {
  const got = app.trophies(), streak = app.streak().live;
  const nextDay = (Math.floor(streak / 7) + 1) * 7;
  const items = got.map((t) => h("button.tr-item", { type: "button", onclick: () => openTrophy(app, t, { reveal: false }), "aria-label": `${trophyName(t.kind, t.n)}, earned ${fmtDate(t.date)}` },
    h(".tr-art", trophySvg(t.n, 76)), h("b", KINDS[t.kind].short), h("span", designOf(t.n).palette.name), h("em", `Day ${t.day}`)));
  const locked = [0, 1].map((k) => { const day = nextDay + k * 7, left = day - streak;
    return h(".tr-item.locked", h(".tr-art", mysteryTrophy(70)), h("b", KINDS[kindFor(day)].short), h("span", k === 0 ? `${left} day${left === 1 ? "" : "s"} to go` : "Keep going"), h("em", `Day ${day}`)); });
  return h(".card.trophies",
    h(".tr-head", h("h3", "Your trophies"), h("span.muted.small", got.length ? `${got.length} earned · ${DESIGNS} designs per series` : "One every 7 days in a row")),
    h(".tr-rail", ...items, ...locked),
    !got.length ? h("p.muted.small", "Learn 7 days in a row to win your first one: a Midweek Hustle trophy. Every trophy looks different, and the order is the same for everyone.") : null);
}

/** Full-screen reveal: the trophy pops in with sparkles and a jingle. reveal=false just shows it (no jingle, no "new" label). */
export function openTrophy(app, t, { reveal = true } = {}) {
  if (document.querySelector(".tv")) return;
  jingle.unlock();
  const d = designOf(t.n);
  // Reveal = the finish-page celebration with the trophy as the star: it spins in, lands with a glow, sparkles pop, little stars and confetti fall, the buddy hops.
  let cel = null, art;
  if (reveal) {
    cel = celebration(app.state.user?.mascot || "owl", { tier: "session", auto: false, count: 1, kind: "gold" });
    const tro = trophySvg(t.n, 204, "cel-star"); Object.assign(tro.style, { left: "13px", top: "0px", width: "204px", height: "204px", margin: "0" });
    cel.querySelector(".cel-stars").replaceChildren(tro);
    art = h(".tv-cel", cel);
  } else art = h(".tv-art", trophySvg(t.n, 190));
  const root = h(".tv", { role: "dialog", "aria-modal": "true", "aria-label": "Trophy" },
    h(".tv-body",
      reveal ? h("p.kicker", "New trophy!") : h("p.kicker", `Trophy #${t.n}`),
      art, h("h1", KINDS[t.kind].name), h("p.lead", `${d.palette.name} edition${d.series > 1 ? ` · Series ${d.series}` : ""}`),
      h("p.tv-line", `${t.day} days in a row · ${fmtDate(t.date)}`),
      h("p.muted.small", `There are ${DESIGNS} different trophies in a series, always in the same order. Keep your streak going to uncover the next one.`),
      h(".foot", h("button.btn.primary", { type: "button", onclick: close }, reveal ? "Brilliant" : "Close"))));
  function close() { clearInterval(timer); root.classList.remove("in"); setTimeout(() => root.remove(), 250); document.body.classList.remove("pq-open"); if (reveal) app.markTrophySeen(t.id); }
  let timer = null;
  document.body.append(root); document.body.classList.add("pq-open"); requestAnimationFrame(() => root.classList.add("in"));
  if (reveal) { setTimeout(() => cel.play(), 150); setTimeout(() => sfx.medal("gold"), 200); setTimeout(() => sfx.finish(6), 1700); if (!reduced()) { let n = 0; const burst = () => { starBurst(art); if (++n >= 4) clearInterval(timer); }; setTimeout(burst, 1400); timer = setInterval(burst, 1800); } }
}
