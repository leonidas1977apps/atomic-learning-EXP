// Streak trophies: one is earned for every 7 days of streak. Names alternate by position in the current streak
// (days 1-7 "Midweek Hustle", days 8-14 "Fortnight Legend", then it repeats), while the ART follows the global order in which
// trophies are earned, so every learner sees the same sequence: #1 is always Ember/star, #2 is always Lagoon/bolt, and so on.
// 13 designs = 13 weeks = about three months before the series starts over (with a gold rim for "Series 2", "Series 3"...).
import { svg } from "./dom.js";

export const KINDS = { midweek: { name: "Midweek Hustle", short: "Midweek" }, fortnight: { name: "Fortnight Legend", short: "Fortnight" } };
export { kindFor } from "../core/trophies.js";

// palette: m main, d deep shade, l light, a accent (emblem / gems), b base
const PALETTES = [
  { name: "Ember", m: "#f2994a", d: "#b3541a", l: "#ffd29a", a: "#fff3d6", b: "#5b2f12" },
  { name: "Lagoon", m: "#2fb7c9", d: "#14707e", l: "#9ae8f2", a: "#e5fbff", b: "#0f3d46" },
  { name: "Orchid", m: "#b35fd6", d: "#6f2e8f", l: "#e2b3f5", a: "#fbeaff", b: "#35154a" },
  { name: "Moss", m: "#6cb04a", d: "#3d7226", l: "#c3e8a8", a: "#f1ffe3", b: "#1f3d12" },
  { name: "Cobalt", hd: "#3d68d6", m: "#4a78e8", d: "#1f45a8", l: "#a8c1ff", a: "#e8efff", b: "#142455" },
  { name: "Sunset", m: "#f0646e", d: "#a93042", l: "#ffb1a8", a: "#ffe9d2", b: "#4d1626" },
  { name: "Mint", m: "#3fcf9f", d: "#1b8564", l: "#a6f2d6", a: "#e6fff5", b: "#0e3f31" },
  { name: "Rose", m: "#ec7fb0", d: "#a63b72", l: "#ffc3dc", a: "#fff0f6", b: "#4a1730" },
  { name: "Slate", m: "#8393ad", d: "#485670", l: "#c9d3e4", a: "#f3f6fb", b: "#232b3b" },
  { name: "Aurora", m: "#5bd1c2", d: "#7a4fd0", l: "#c0f5ee", a: "#f2e9ff", b: "#25194a" },
  { name: "Citrus", m: "#f2c93b", d: "#b08700", l: "#fff0a0", a: "#fffbe0", b: "#4a3a00" },
  { name: "Midnight", hd: "#6573d6", m: "#3c4a9a", d: "#1b2360", l: "#8f9de8", a: "#ffd75e", b: "#0b0f33" },
  { name: "Pearl", m: "#e9e4f0", d: "#a79fb8", l: "#ffffff", a: "#7c6fa8", b: "#4a4560" },
];
const EMBLEMS = [
  `<polygon points="0,-11 3,-3.5 11,-3 5,2.5 7,10.5 0,6 -7,10.5 -5,2.5 -11,-3 -3,-3.5"/>`,                                   // star
  `<path d="M3 -12 L-7 2 H-1 L-3 12 L8 -3 H2 Z"/>`,                                                                           // bolt
  `<path d="M0 -12 C6 -4 10 0 8 6 C6 11 -6 11 -8 6 C-10 0 -4 -2 0 -12 Z"/>`,                                                  // flame
  `<path d="M-9 8 C-9 -6 0 -12 10 -10 C10 0 4 10 -9 8 Z"/>`,                                                                  // leaf
  `<path d="M0 9 C-14 -1 -8 -11 0 -4 C8 -11 14 -1 0 9 Z"/>`,                                                                  // heart
  `<g fill="none" stroke-width="2.2"><ellipse rx="11" ry="4"/><ellipse rx="11" ry="4" transform="rotate(60)"/><ellipse rx="11" ry="4" transform="rotate(120)"/></g><circle r="2.6"/>`, // atom
  `<path d="M-10 6 L-10 -6 L-4 0 L0 -8 L4 0 L10 -6 L10 6 Z"/>`,                                                              // crown
  `<path d="M0 -12 C6 -6 6 2 4 8 H-4 C-6 2 -6 -6 0 -12 Z"/><path d="M-4 4 L-9 10 L-4 9 Z M4 4 L9 10 L4 9 Z"/>`,             // rocket
  `<path d="M-9 -4 L-4 -10 H4 L9 -4 L0 10 Z"/>`,                                                                              // gem
  `<g fill="none" stroke-width="2.6" stroke-linecap="round"><path d="M-11 -2 Q-6 -9 -1 -2 T9 -2"/><path d="M-11 5 Q-6 -2 -1 5 T9 5"/></g>`, // wave
  `<circle r="4.6"/><g stroke-width="2.4" stroke-linecap="round"><path d="M0 -12V-8M0 8V12M-12 0H-8M8 0H12M-8.5 -8.5l3 3M5.5 5.5l3 3M8.5 -8.5l-3 3M-5.5 5.5l-3 3"/></g>`, // sun
  `<path d="M4 -10 A10 10 0 1 0 8 6 A8 8 0 1 1 4 -10 Z"/>`,                                                                   // moon
  `<path d="M-12 9 L-3 -6 L2 2 L6 -3 L12 9 Z"/>`,                                                                             // mountain
];
const BOWLS = [
  "M30 22 H90 V50 C90 76 76 92 60 92 C44 92 30 76 30 50 Z",
  "M36 18 H84 L80 56 C78 78 70 90 60 92 C50 90 42 78 40 56 Z",
  "M24 28 H96 C96 66 80 92 60 92 C40 92 24 66 24 28 Z",
  "M32 20 H88 V54 L60 94 L32 54 Z",
  "M60 20 C90 20 98 44 90 62 C84 80 72 92 60 92 C48 92 36 80 30 62 C22 44 30 20 60 20 Z",
];
const HANDLES = [
  (p) => `<path d="M30 30 C8 30 8 64 34 68 M90 30 C112 30 112 64 86 68" fill="none" stroke="${p.hd || p.d}" stroke-width="7" stroke-linecap="round"/>`,
  (p) => `<circle cx="22" cy="46" r="11" fill="none" stroke="${p.hd || p.d}" stroke-width="7"/><circle cx="98" cy="46" r="11" fill="none" stroke="${p.hd || p.d}" stroke-width="7"/>`,
  (p) => `<path d="M30 28 L12 34 L16 58 L36 62 M90 28 L108 34 L104 58 L84 62" fill="none" stroke="${p.hd || p.d}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`,
];
const BASES = [
  (p) => `<rect x="38" y="112" width="44" height="12" rx="3" fill="${p.b}"/><rect x="30" y="122" width="60" height="12" rx="4" fill="${p.d}"/>`,
  (p) => `<rect x="26" y="114" width="68" height="20" rx="8" fill="${p.b}"/><rect x="34" y="118" width="52" height="5" rx="2.5" fill="${p.l}" opacity=".5"/>`,
  (p) => `<path d="M42 112 H78 L88 134 H32 Z" fill="${p.b}"/><rect x="28" y="130" width="64" height="6" rx="3" fill="${p.d}"/>`,
];
let uid = 0;
export const DESIGNS = PALETTES.length;
export const designOf = (n) => { const i = (n - 1) % DESIGNS; return { index: i, series: Math.floor((n - 1) / DESIGNS) + 1, palette: PALETTES[i], emblem: EMBLEMS[i % EMBLEMS.length] }; };
export const trophyName = (kind, n) => `${KINDS[kind].name} · ${designOf(n).palette.name}`;

/** The trophy artwork for the n-th trophy ever earned (1-based). Same n = same picture for everyone. */
export function trophySvg(n, size = 96, cls = "") {
  const { index: i, series, palette: p, emblem } = designOf(n), g = `tg${++uid}`;
  const bowl = BOWLS[i % BOWLS.length], handles = HANDLES[(i * 2) % HANDLES.length](p), base = BASES[(i * 5) % BASES.length](p);
  const rim = series > 1 ? "#f5c542" : p.l;
  const html = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.l}"/><stop offset=".45" stop-color="${p.m}"/><stop offset="1" stop-color="${p.d}"/></linearGradient></defs>
    ${handles}${base}<rect x="54" y="90" width="12" height="24" fill="${p.d}"/><ellipse cx="60" cy="104" rx="11" ry="5" fill="${p.m}" stroke="${p.d}" stroke-width="2"/>
    <path d="${bowl}" fill="url(#${g})" stroke="${p.d}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="${i % 5 === 3 ? 30 : 24}" y="${i % 5 === 3 ? 18 : 16}" width="${i % 5 === 3 ? 60 : 72}" height="8" rx="4" fill="${rim}" stroke="${p.d}" stroke-width="2"/>
    <path d="M38 34 C34 48 38 62 46 74" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="5" stroke-linecap="round"/>
    <g transform="translate(60 54)" fill="${p.a}" stroke="${p.a}" stroke-linejoin="round">${emblem}</g>
    <circle cx="${i % 2 ? 44 : 76}" cy="124" r="2.6" fill="${p.a}"/><circle cx="${i % 2 ? 76 : 44}" cy="124" r="2.6" fill="${p.l}"/>`;
  return svg("svg", { viewBox: "0 0 120 140", width: size, height: Math.round(size * 140 / 120), class: `trophy ${cls}`, role: "img", "aria-label": `Trophy ${n}: ${designOf(n).palette.name}`, html });
}
/** A covered-up trophy for ones not earned yet: shape only, no colour or emblem. */
export function mysteryTrophy(size = 72) {
  return svg("svg", { viewBox: "0 0 120 140", width: size, height: Math.round(size * 140 / 120), class: "trophy mystery", "aria-hidden": "true",
    html: `<path d="M30 22 H90 V50 C90 76 76 92 60 92 C44 92 30 76 30 50 Z" fill="currentColor"/><rect x="54" y="90" width="12" height="24" fill="currentColor"/><rect x="30" y="112" width="60" height="22" rx="6" fill="currentColor"/><text x="60" y="64" text-anchor="middle" font-size="34" font-weight="800" fill="var(--bg)">?</text>` });
}
