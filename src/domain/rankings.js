// Strength ranks: one for each muscle that solid data exists for, and one overall. Pure JavaScript: no DOM, no storage, no
// clock (now is a parameter). Everything is worked out on the device from the stored sets each time it is shown; only the
// person's choices are stored (normalizeRankings). Nobody is ever compared with another user of the app.
//
// How a rank is found. A muscle is ranked by one lift (MUSCLE_LIFTS). The best estimated 1RM of that lift in the last
// RANK_DAYS days is compared with five cutoffs for the person's standards, body weight and age: ranks 4, 5 and 6 are the
// 10th, 50th and 90th percentile of competitors (rank-standards.js), ranks 2 and 3 are 60% and 80% of rank 4's cutoff, and
// rank 1 is any counted set. The 60% and 80% are the app's own choice, not from data.
//
// Estimated lifts have no judged results. Their cutoffs are a share of the bench press's, from people who did both:
//   close-grip bench press: 0.94 to 0.95 in three small studies (PMC5765782, PMC5968970, Sports 2018, 6(3), 97)
//   the others: 10RM norms of about 1,050 college men (IUSCA Journal, article 40, CC BY 4.0). The share falls a little with
//   body weight. The women's factor for the pulldown is from 147 untrained adults on machines (PMC9219326), so it is weak.
// No solid data was found for the app's other muscles, so they have no rank.

import { isCardio } from "./muscle-load.js";
import { KG_PER_LB, estimatedOneRepMax, isCountableSet, keepsRecords, round1, weightIn } from "./strength.js";
import { PERCENTILES } from "./rank-standards.js";
import { DEFAULT_RANK_SET, RANK_COUNT, RANK_SETS } from "./rank-names.js";

export const RANK_DAYS = 365;
export const RANK_MAX_REPS = 9; // the formula drifts from about 10 reps on
export const OVERALL_MIN_LIFTS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

export const STANDARDS = Object.freeze([{ id: "men", name: "Men's" }, { id: "women", name: "Women's" }]);
export const AGE_BRACKETS = Object.freeze(["13-14", "15-17", "18-23", "24-39", "40-49", "50-59", "60-69", "70+"]);
export const DEFAULT_AGE = "24-39"; // used when no age was given
export const BODY_WEIGHT_KG = Object.freeze({ min: 25, max: 350 });

// The lifts that rank a muscle. exercises: the catalog ids that count as this lift; a variation with another range of
// motion, another bar or help from bands is not one. share: an estimated lift, see above.
export const LIFTS = Object.freeze({
  bench: { name: "Bench press", from: "bench", exercises: ["seed-barbell-bench-press", "Bench_Press_-_Powerlifting", "apogee-paused-bench-press", "Wide-Grip_Barbell_Bench_Press", "apogee-feet-up-bench-press"] },
  closeGrip: { name: "Close-grip bench press", from: "bench", share: { base: 0.948, slope: 0, women: 1 }, exercises: ["Close-Grip_Barbell_Bench_Press"] },
  seatedPress: { name: "Seated barbell press", from: "bench", share: { base: 0.691, slope: -0.177, women: 1 }, exercises: ["Seated_Barbell_Military_Press", "Barbell_Shoulder_Press"] },
  pulldown: { name: "Lat pulldown", from: "bench", share: { base: 0.943, slope: -0.279, women: 1.17 }, exercises: ["seed-lat-pulldown", "Wide-Grip_Lat_Pulldown"] },
  preacherCurl: { name: "EZ-bar preacher curl", from: "bench", share: { base: 0.493, slope: -0.278, women: 1 }, exercises: ["Preacher_Curl"] },
  squat: { name: "Squat", from: "squat", exercises: ["seed-barbell-squat", "Barbell_Full_Squat", "Olympic_Squat", "apogee-low-bar-back-squat", "Narrow_Stance_Squats", "Wide_Stance_Barbell_Squat", "apogee-paused-squat"] },
  deadlift: { name: "Deadlift", from: "deadlift", exercises: ["seed-conventional-deadlift", "Sumo_Deadlift", "apogee-paused-deadlift"] },
});

// muscle -> the lift that ranks it, in the order shown. instead: used until the first one is logged.
export const MUSCLE_LIFTS = Object.freeze({
  chest: { lift: "bench" },
  triceps: { lift: "closeGrip", instead: "bench" },
  front_delts: { lift: "seatedPress" },
  lats: { lift: "pulldown" },
  biceps: { lift: "preacherCurl" },
  quads: { lift: "squat" },
  glutes: { lift: "deadlift" },
  hamstrings: { lift: "deadlift" },
  lower_back: { lift: "deadlift" },
});
export const RANKED_MUSCLES = Object.freeze(Object.keys(MUSCLE_LIFTS));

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

// The five weights that ranks 2 to 6 take on a lift, as whole numbers of the unit.
export function cutoffsFor(lift, prefs, unit) {
  const { from, share } = LIFTS[lift];
  const adults = PERCENTILES[prefs.standards];
  const bracket = prefs.age ?? DEFAULT_AGE;
  const table = adults.byAge[bracket] ?? adults;
  const bodyKg = Math.min(table.rangeKg[1], Math.max(table.rangeKg[0], toKg(prefs.bodyWeight.value, prefs.bodyWeight.unit)));
  const x = Math.log(bodyKg / adults.referenceKg);
  const [low, middle, high] = table[from].map(({ curve, age }) => Math.exp(curve.reduce((sum, c) => sum * x + c, 0)) * (age?.[bracket] ?? 1));
  const part = share === undefined ? 1 : share.base * (bodyKg / KG_PER_LB / 176) ** share.slope * (prefs.standards === "women" ? share.women : 1);
  return [low * 0.6, low * 0.8, low, middle, high].map((kg) => Math.round((kg * part) / (unit === "kg" ? 1 : KG_PER_LB)));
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

// The best counted set of each ranking exercise in the last RANK_DAYS days: exercise id -> { e1rm, set }. sets: flat, of
// finished workouts, as store.listExerciseHistory gives them.
function bestSets(sets, unit, now) {
  const best = new Map();
  for (const set of sets) {
    if (!liftOfExercise.has(set.exerciseId) || !isCountableSet(set) || set.reps > RANK_MAX_REPS || !["kg", "lb"].includes(set.weightUnit)) continue;
    if (Date.parse(set.completedAt) < now - RANK_DAYS * DAY_MS) continue;
    const e1rm = estimatedOneRepMax(weightIn(set, unit), set.reps);
    if (e1rm !== null && round1(e1rm) > (best.get(set.exerciseId)?.e1rm ?? 0)) best.set(set.exerciseId, { e1rm: round1(e1rm), set });
  }
  return best;
}

// Everything the screens show, or null without the person's details:
//   { muscles: [{ muscle, lift, excluded, result }], overall, lifts, exercises }
// result: null until the lift is logged, else { rank, progress, next, position, e1rm, set, cutoffs }. overall: { rank, progress }, the
// average over `lifts` lifts, or null with fewer than OVERALL_MIN_LIFTS. A lift counts there once, however many muscles it
// ranks, and only while one of them is not left out. exercises: exercise id -> { lift, result } for the lifts themselves.
export function buildRankings({ sets, prefs, unit, now }) {
  if (!hasDetails(prefs)) return null;
  const best = bestSets(sets, unit, now);
  const cutoffs = Object.fromEntries(Object.keys(LIFTS).map((lift) => [lift, cutoffsFor(lift, prefs, unit)]));
  const resultOf = (lift, found) => ({ ...rankFor(found.e1rm, cutoffs[lift]), ...found, cutoffs: cutoffs[lift] });
  const results = new Map();
  const exercises = new Map();
  for (const [id, found] of best) {
    const lift = liftOfExercise.get(id);
    exercises.set(id, { lift, result: resultOf(lift, found) });
    if (found.e1rm > (results.get(lift)?.e1rm ?? 0)) results.set(lift, resultOf(lift, found));
  }
  const muscles = RANKED_MUSCLES.map((muscle) => {
    const { lift: own, instead } = MUSCLE_LIFTS[muscle];
    const lift = instead !== undefined && !results.has(own) && results.has(instead) ? instead : own;
    return { muscle, lift, excluded: prefs.excluded.includes(muscle), result: results.get(lift) ?? null };
  });
  const counted = new Set(muscles.filter(({ excluded, result }) => !excluded && result !== null).map(({ lift }) => lift));
  const average = [...counted].reduce((sum, lift) => sum + results.get(lift).position, 0) / counted.size;
  const rank = Math.floor(average + 1e-9);
  const overall = counted.size < OVERALL_MIN_LIFTS ? null : { rank, progress: rank === RANK_COUNT ? 1 : Math.max(0, average - rank) };
  return { muscles, overall, lifts: counted.size, exercises };
}

// Whether a lift is only estimated from the bench press.
export const isEstimated = (lift) => LIFTS[lift].share !== undefined;

// What an exercise's own page says about its rank (built: what buildRankings gives), or null for one that is not strength
// work (stretches, foam rolling, cardio). kind:
//   "own"       it is one of the ranking lifts: { lift, result }
//   "borrowed"  it trains a ranked muscle, whose rank is shown: { muscle, lift, result }
//   "unlogged"  that muscle's lift is not logged yet: { muscle, lift }
//   "left-out"  the muscle is left out: { muscle }
//   "no-data"   no solid data for its muscles
export function exerciseRank(exercise, built) {
  if (!keepsRecords(exercise) || isCardio(exercise)) return null;
  const own = liftOfExercise.get(exercise.id);
  const rows = own === undefined
    ? built.muscles.filter(({ muscle }) => exercise.primaryMuscles.includes(muscle))
    : built.muscles.filter(({ muscle, lift }) => MUSCLE_LIFTS[muscle].lift === own || lift === own);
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
