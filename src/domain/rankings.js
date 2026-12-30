// Strength ranks: one for each muscle and one overall. Pure JavaScript: no DOM, no storage, no clock (now is a parameter).
// Everything is worked out on the device from the stored sets each time it is shown; only the person's choices are stored
// (normalizeRankings). Nobody is ever compared with another user of the app.
//
// How a rank is found. Every lift in rank-lifts.js has five cutoffs for the person's standards, body weight and age. For the
// judged lifts, ranks 4, 5 and 6 are the 10th, 50th and 90th percentile of competitors (rank-standards.js), ranks 2 and 3
// are 60% and 80% of rank 4's cutoff, and rank 1 is any counted set. The 60% and 80% are the app's own choice, not from
// data. Any other lift takes a share of a judged lift's cutoffs, or has times of its own (planks).
//
// Which lift ranks a muscle. Of the lifts that train it directly, the one that ranks it highest, after a handicap for how
// good its standard is (HANDICAP): a rough standard has to beat a judged one by a whole rank before it decides. So logging
// one more lift never lowers a rank, except that a better standard may take over from a rougher one, by at most the
// handicap. With no direct lift logged, the closest related one gives a provisional rank until there is one.

import { isCardio } from "./muscle-load.js";
import { isTimedSet } from "./format.js";
import { E1RM_FORMULA, KG_PER_LB, isCountableSet, keepsRecords, round1, weightIn } from "./strength.js";
import { LIFTS, MUSCLE_LIFTS } from "./rank-lifts.js";
import { PERCENTILES } from "./rank-standards.js";
import { DEFAULT_RANK_SET, RANK_COUNT, RANK_SETS } from "./rank-names.js";

export const RANK_DAYS = 365;
export const OVERALL_MIN_LIFTS = 3;
export const HANDICAP = Object.freeze({ judged: 0, studied: 0.5, inferred: 1 }); // in ranks
export const OVERALL_WEIGHT = Object.freeze({ judged: 1, studied: 0.6, inferred: 0.3 }); // what a lift counts for overall
const DAY_MS = 24 * 60 * 60 * 1000;

export const STANDARDS = Object.freeze([{ id: "men", name: "Men's" }, { id: "women", name: "Women's" }]);
export const AGE_BRACKETS = Object.freeze(["13-14", "15-17", "18-23", "24-39", "40-49", "50-59", "60-69", "70+"]);
export const DEFAULT_AGE = "24-39"; // used when no age was given
export const BODY_WEIGHT_KG = Object.freeze({ min: 25, max: 350 });

export { LIFTS, MUSCLE_LIFTS };
export const RANKED_MUSCLES = Object.freeze(Object.keys(MUSCLE_LIFTS));

// muscle -> the lifts that train it directly
const DIRECT_LIFTS = Object.fromEntries(RANKED_MUSCLES.map((muscle) => [muscle, Object.keys(LIFTS).filter((lift) => LIFTS[lift].direct.includes(muscle))]));
const liftOfExercise = new Map(Object.entries(LIFTS).flatMap(([id, { exercises }]) => exercises.map((exercise) => [exercise, id])));

// ---- what the person chose ----
// { on, names, standards, bodyWeight, age, excluded }: whether the tab is shown, the rank name set, "men" or "women",
// { value, unit }, an age bracket, and the muscles left out. standards, bodyWeight and age are null until given; age may
// stay null. All of it stays on the device and in no backup (DECISIONS.md, 2026-12-30).

export const DEFAULT_RANKINGS = Object.freeze({ on: false, names: DEFAULT_RANK_SET, standards: null, bodyWeight: null, age: null, excluded: [] });

const toKg = (value, unit) => (unit === "kg" ? value : value * KG_PER_LB);
export function isBodyWeight(weight) {
  if (weight === null || typeof weight !== "object" || !["kg", "lb"].includes(weight.unit) || !Number.isFinite(weight.value)) return false;
  const kg = toKg(weight.value, weight.unit);
  return kg >= BODY_WEIGHT_KG.min && kg <= BODY_WEIGHT_KG.max;
}

const CHECKS = {
  on: (value) => typeof value === "boolean",
  names: (value) => RANK_SETS.some(({ id }) => id === value),
  standards: (value) => value === null || STANDARDS.some(({ id }) => id === value),
  bodyWeight: (value) => value === null || isBodyWeight(value),
  age: (value) => value === null || AGE_BRACKETS.includes(value),
  excluded: (value) => Array.isArray(value) && value.every((id) => RANKED_MUSCLES.includes(id)),
};

// What was stored, made safe: a field that is missing, damaged or unknown reads as its default.
export function normalizeRankings(stored) {
  const from = stored !== null && typeof stored === "object" ? stored : {};
  const prefs = { ...DEFAULT_RANKINGS, excluded: [] };
  for (const [field, check] of Object.entries(CHECKS)) if (field !== "excluded" && from[field] !== undefined && check(from[field])) prefs[field] = from[field];
  if (prefs.bodyWeight !== null) prefs.bodyWeight = { value: prefs.bodyWeight.value, unit: prefs.bodyWeight.unit };
  if (Array.isArray(from.excluded)) prefs.excluded = RANKED_MUSCLES.filter((id) => from.excluded.includes(id));
  return prefs;
}

// The choices after a change; throws on a value that is not one.
export function withRankings(prefs, change) {
  for (const [field, value] of Object.entries(change)) {
    if (!Object.hasOwn(CHECKS, field) || !CHECKS[field](value)) throw new Error(`rankings: ${field} is not valid`);
  }
  return normalizeRankings({ ...prefs, ...change });
}

export const NO_DETAILS = Object.freeze({ standards: null, bodyWeight: null, age: null }); // the change that clears them
export const hasDetails = (prefs) => prefs.standards !== null && prefs.bodyWeight !== null;

// ---- the ranks ----

// What ranks 2 to 6 take on a lift: five weights, as whole numbers of the unit, or five times in seconds.
export function cutoffsFor(lift, prefs, unit) {
  const { from, share, slope, women, seconds } = LIFTS[lift];
  if (seconds !== undefined) return seconds[prefs.standards];
  const adults = PERCENTILES[prefs.standards];
  const bracket = prefs.age ?? DEFAULT_AGE;
  const table = adults.byAge[bracket] ?? adults;
  const bodyKg = Math.min(table.rangeKg[1], Math.max(table.rangeKg[0], toKg(prefs.bodyWeight.value, prefs.bodyWeight.unit)));
  const x = Math.log(bodyKg / adults.referenceKg);
  const [low, middle, high] = table[from].map(({ curve, age }) => Math.exp(curve.reduce((sum, c) => sum * x + c, 0)) * (age?.[bracket] ?? 1));
  const part = share * (bodyKg / KG_PER_LB / 176) ** slope * (prefs.standards === "women" ? women : 1);
  // A light lift's cutoffs are only a few units apart, so they keep a half.
  const step = middle * part < 40 ? 0.5 : 1;
  return [low * 0.6, low * 0.8, low, middle, high].map((kg) => Math.round((kg * part) / (unit === "kg" ? 1 : KG_PER_LB) / step) * step);
}

// The rank an estimated 1RM reaches: { rank (1 to 6), progress (0 to 1, the way to the next one; 1 at the top), next
// (that rank's cutoff, or null), position }. position is what the overall rank averages: the rank plus the way to the next
// one; past the top cutoff it goes on up to just under 7, so a very strong lift makes up for a slightly weaker one.
export function rankFor(e1rm, cutoffs) {
  const rank = 1 + cutoffs.filter((cutoff) => e1rm >= cutoff).length;
  const from = rank === 1 ? 0 : cutoffs[rank - 2];
  const top = rank === RANK_COUNT;
  const way = (e1rm - from) / (top ? cutoffs[4] - cutoffs[3] : cutoffs[rank - 1] - from);
  return { rank, progress: top ? 1 : way, next: top ? null : cutoffs[rank - 1], position: rank + Math.min(way, 0.999) };
}

// What a set shows of its lift: an estimated 1RM in the unit (body weight included where it is part of the load), a hold's
// seconds, or null if it doesn't count.
function measure(lift, set, prefs, unit) {
  const { seconds, body, maxReps } = LIFTS[lift];
  if (seconds !== undefined) return !set.isWarmup && isTimedSet(set) && set.durationSeconds > 0 ? set.durationSeconds : null;
  if (!isCountableSet(set) || !Number.isInteger(set.reps) || set.reps > maxReps || !["kg", "lb"].includes(set.weightUnit)) return null;
  const weight = weightIn(set, unit) + (body ? toKg(prefs.bodyWeight.value, prefs.bodyWeight.unit) / (unit === "kg" ? 1 : KG_PER_LB) : 0);
  if (!(weight > 0)) return null;
  return round1(set.reps === 1 ? weight : E1RM_FORMULA(weight, set.reps));
}

// The best counted set of each ranking exercise in the last RANK_DAYS days: exercise id -> { e1rm, set }. sets: flat, of
// finished workouts, as store.listExerciseHistory gives them. e1rm is seconds for a hold.
function bestSets(sets, prefs, unit, now) {
  const best = new Map();
  for (const set of sets) {
    const lift = liftOfExercise.get(set.exerciseId);
    if (lift === undefined || !(Date.parse(set.completedAt) >= now - RANK_DAYS * DAY_MS)) continue;
    const e1rm = measure(lift, set, prefs, unit);
    if (e1rm !== null && e1rm > (best.get(set.exerciseId)?.e1rm ?? 0)) best.set(set.exerciseId, { e1rm, set });
  }
  return best;
}

// Everything the screens show, or null without the person's details:
//   { muscles: [{ muscle, lift, provisional, excluded, result }], overall, lifts, exercises }
// lift: the one that ranks the muscle, or while there is none, the one to log. provisional: it only stands in for a direct one.
// result: null until a lift is logged, else { rank, progress, next, position, e1rm, set, cutoffs }. overall: { rank,
// progress }, the average over the `lifts` lifts that rank a muscle directly, or null with fewer than OVERALL_MIN_LIFTS. A
// lift counts there once, however many muscles it ranks, by OVERALL_WEIGHT, and only while one of them is not left out.
// exercises: exercise id -> { lift, result } for the lifts themselves.
export function buildRankings({ sets, prefs, unit, now }) {
  if (!hasDetails(prefs)) return null;
  const best = bestSets(sets, prefs, unit, now);
  const results = new Map();
  const exercises = new Map();
  for (const [id, found] of best) {
    const lift = liftOfExercise.get(id);
    const cutoffs = cutoffsFor(lift, prefs, unit);
    const result = { ...rankFor(found.e1rm, cutoffs), ...found, cutoffs };
    exercises.set(id, { lift, result });
    if (found.e1rm > (results.get(lift)?.e1rm ?? 0)) results.set(lift, result);
  }
  const standing = (lift) => results.get(lift).position - HANDICAP[LIFTS[lift].trust];
  const highest = (lifts) => lifts.filter((lift) => results.has(lift)).reduce((top, lift) => (top === null || standing(lift) > standing(top) ? lift : top), null);
  const muscles = RANKED_MUSCLES.map((muscle) => {
    const { ask, until } = MUSCLE_LIFTS[muscle];
    const direct = highest(DIRECT_LIFTS[muscle]);
    const lift = direct ?? until.find((other) => results.has(other)) ?? null;
    return { muscle, lift: lift ?? ask, provisional: direct === null && lift !== null, excluded: prefs.excluded.includes(muscle), result: results.get(lift) ?? null };
  });
  const counted = [...new Set(muscles.filter(({ excluded, provisional, result }) => !excluded && !provisional && result !== null).map(({ lift }) => lift))];
  const weightOf = (lift) => OVERALL_WEIGHT[LIFTS[lift].trust];
  const average = counted.reduce((sum, lift) => sum + results.get(lift).position * weightOf(lift), 0) / counted.reduce((sum, lift) => sum + weightOf(lift), 0);
  const rank = Math.floor(average + 1e-9);
  const overall = counted.length < OVERALL_MIN_LIFTS ? null : { rank, progress: rank === RANK_COUNT ? 1 : Math.max(0, average - rank) };
  return { muscles, overall, lifts: counted.length, exercises };
}

// Whether a lift's cutoffs are anything but judged results.
export const isEstimated = (lift) => LIFTS[lift].trust !== "judged";

// What an exercise's own page says about its rank (built: what buildRankings gives), or null for one that is not strength
// work (stretches, foam rolling, cardio). kind:
//   "own"       it is one of the ranking lifts: { lift, result }
//   "borrowed"  it has no standard of its own, so its muscle's rank is shown: { muscle, lift, result }
//   "unlogged"  that muscle's lift is not logged yet: { muscle, lift }
//   "left-out"  the muscle is left out: { muscle }
//   "no-data"   it names no muscle
export function exerciseRank(exercise, built) {
  if (!keepsRecords(exercise) || isCardio(exercise)) return null;
  const own = liftOfExercise.get(exercise.id);
  const rows = own === undefined
    ? built.muscles.filter(({ muscle }) => exercise.primaryMuscles.includes(muscle))
    : built.muscles.filter(({ muscle }) => LIFTS[own].direct.includes(muscle));
  if (rows.length === 0) return { kind: "no-data" };
  const shown = rows.filter(({ excluded }) => !excluded);
  if (shown.length === 0) return { kind: "left-out", muscle: rows[0].muscle };
  if (own !== undefined) {
    const found = built.exercises.get(exercise.id);
    return found === undefined ? { kind: "unlogged", muscle: shown[0].muscle, lift: own } : { kind: "own", muscle: shown[0].muscle, ...found };
  }
  const row = shown.find(({ result }) => result !== null);
  return row === undefined ? { kind: "unlogged", muscle: shown[0].muscle, lift: shown[0].lift } : { kind: "borrowed", muscle: row.muscle, lift: row.lift, result: row.result };
}
