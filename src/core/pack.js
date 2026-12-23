// Content packs. "adult" (16 or over) and "u16" (under 16) have their own subjects, level names and placement questions.
// The shared CATEGORIES / LEVEL_NAMES / QUESTIONS objects are swapped in place, so every module sees the active pack.
import { CATEGORIES } from "./models.js";
import { LEVEL_NAMES } from "./placement.js";
import { QUESTIONS } from "../data/placement.js";
import { KIDS_CATEGORIES, KIDS_LEVEL_NAMES, KIDS_QUESTIONS } from "../data/kids/index.js";

const swap = (target, src) => { for (const k of Object.keys(target)) delete target[k]; Object.assign(target, src); };
const ADULT = { cats: { ...CATEGORIES }, levels: { ...LEVEL_NAMES }, q: { ...QUESTIONS } };
const KIDS = { cats: KIDS_CATEGORIES, levels: KIDS_LEVEL_NAMES, q: KIDS_QUESTIONS };
let active = "adult";
export const activePack = () => active;
export function activatePack(audience) {
  active = audience === "u16" ? "u16" : "adult"; const p = active === "u16" ? KIDS : ADULT;
  swap(CATEGORIES, p.cats); swap(LEVEL_NAMES, p.levels); swap(QUESTIONS, p.q);
}
