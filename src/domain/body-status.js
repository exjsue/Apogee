// What the Body diagram says about each muscle, worked out from two per-muscle loads (src/domain/muscle-load.js): the
// last WINDOW_DAYS days, and the last NEGLECTED_WEEKS weeks. All the thresholds live here; the diagram only draws
// what it is given. Pure JavaScript: no DOM, no storage, no clock. The two loads are read, never changed.

import { foldNeckIntoTraps } from "./body-display.js";
import { roundToHalf } from "./muscle-load.js";
import { ALL_MUSCLES } from "./model.js";

export const WINDOW_DAYS = 7;
export const NEGLECTED_WEEKS = 3;

// The weighted sets per muscle per WINDOW_DAYS days that the diagram treats as a good range, and the top of it is
// what the darkest shade stands for. A CONTESTED DEFAULT, not a rule: the evidence is mixed (a 2026 meta-regression
// supports fractional counting and diminishing returns; other studies put the optimum for trained lifters nearer
// 9 to 15, and gains are reported to continue above 20). Changed here, in one place, and by the user per muscle (below). max sets the darkest shade and the
// above-target marker; min only separates "below" from "within" in the detail panel (src/domain/muscle-detail.js).
export const TARGET_RANGE = Object.freeze({ min: 10, max: 20 });

// The user's own targets: { muscleId: { min, max } }, whole sets, holding only the muscles that differ from TARGET_RANGE.
// The neck has none: it is shown, and so judged, with the traps. Every reader goes through targetFor.
export const TARGET_LIMITS = Object.freeze({ min: 0, max: 50 });
export const TARGET_MUSCLES = Object.freeze(ALL_MUSCLES.filter((id) => id !== "neck"));

const isTarget = (range) => Number.isInteger(range?.min) && Number.isInteger(range?.max)
  && range.min >= TARGET_LIMITS.min && range.max >= 1 && range.max <= TARGET_LIMITS.max && range.min <= range.max;
const isDefault = ({ min, max }) => min === TARGET_RANGE.min && max === TARGET_RANGE.max;

// What was stored, made safe: anything missing, damaged or unknown is left out, so that muscle has the default.
export function normalizeTargets(stored) {
  const targets = {};
  if (stored === null || typeof stored !== "object") return targets;
  for (const id of TARGET_MUSCLES) {
    const range = Object.hasOwn(stored, id) ? stored[id] : null;
    if (isTarget(range) && !isDefault(range)) targets[id] = { min: range.min, max: range.max };
  }
  return targets;
}

export const targetFor = (targets, muscle) => targets?.[muscle] ?? TARGET_RANGE;

// New targets with one muscle's range changed, or every muscle's when muscle is null. The default range clears it.
export function withTarget(targets, muscle, range) {
  if (muscle !== null && !TARGET_MUSCLES.includes(muscle)) throw new Error("unknown muscle for a weekly target");
  if (!isTarget(range)) throw new Error(`a weekly target must be whole sets, lowest to highest, up to ${TARGET_LIMITS.max}`);
  const changed = muscle === null ? TARGET_MUSCLES : [muscle];
  return normalizeTargets({ ...targets, ...Object.fromEntries(changed.map((id) => [id, range])) });
}

// Where a weekly total is against a target: "below" | "within" | "above", or null with no sets.
export function positionOf(weighted, { min, max }) {
  if (!(weighted > 0)) return null;
  return weighted < min ? "below" : weighted > max ? "above" : "within";
}

// The muscles above their target (exactly the max is not above).
export const aboveTarget = (values, targets) => Object.keys(values).filter((id) => positionOf(values[id], targetFor(targets, id)) === "above");

const weightedOf = (load) => Object.fromEntries(Object.entries(load.muscles).map(([id, row]) => [id, row.weighted]));
// Each shown total rounded once, after the neck is folded in (roundToHalf).
const rounded = (values) => Object.fromEntries(Object.entries(values).map(([id, value]) => [id, roundToHalf(value)]));
const countedSets = (load) => Object.values(load.muscles).reduce((sum, row) => sum + row.primarySets + row.secondarySets, 0);

// targets: the user's own (normalizeTargets). recent: the load over the last WINDOW_DAYS days; longer: the load over the last NEGLECTED_WEEKS weeks.
// Returns:
//   values      { muscleId: weighted sets in the recent window, rounded to the nearest 0.5 }, the neck folded into the
//               traps (no neck key)
//   above       ids whose value is strictly more than the top of their target (exactly the max is not above)
//   neglected   ids with no weighted sets at all in the longer window, the neck folded into the traps first, so
//               neck work counts as traps work; empty when there is no history
//   hasHistory  whether the longer window counted any set. With none, every muscle would be flagged, which is
//               noise, so nothing is marked neglected.
export function computeBodyStatus({ recent, longer, targets = {} }) {
  const values = rounded(foldNeckIntoTraps(weightedOf(recent)));
  const longerValues = foldNeckIntoTraps(weightedOf(longer));
  const ids = Object.keys(values);
  const hasHistory = countedSets(longer) > 0;
  return {
    values,
    above: aboveTarget(values, targets),
    neglected: hasHistory ? ids.filter((id) => !(longerValues[id] > 0)) : [],
    hasHistory,
  };
}
