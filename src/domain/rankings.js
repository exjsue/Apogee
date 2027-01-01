// Strength ranks: one for each muscle and one overall. Pure JavaScript: no DOM, no storage, no clock (now is a parameter).
// Everything is worked out on the device from the stored sets each time it is shown; only the person's choices are stored
// (normalizeRankings). Nobody is ever compared with another user of the app.
//
// How a rank is found. Every lift in rank-lifts.js has five cutoffs for the person's standards, body weight and age. For the
// judged lifts, ranks 4, 5 and 6 are the 25th, 75th and 95th percentile of competitors, ranks 2 and 3 are 60% and 80% of
// their 10th percentile, and rank 1 is any counted set. The 60% and 80% are the app's own choice, not from data. Any other
// lift takes a share of a judged lift's cutoffs, or has times of its own (planks).
//
// Which lift ranks a muscle. Of the lifts that train it as a primary muscle (never as a helper), the one that ranks it highest, after a handicap for a studied
// standard (HANDICAP). A rough estimate decides only while no lift with a judged or studied standard was logged, or while
// the one that was is not settled (trained in SETTLED workouts) and is a whole rank or more behind: then it was most likely
// one easy set. So that set costs a muscle less than a rank, and a machine that reads high has little room to win.
// Every lift can give every rank. With none of these logged, the
// muscle has no rank.
//
// How far back. Only the last RANK_DAYS days count. A muscle trained directly before that, but not since, keeps the rank of
// the RANK_DAYS days up to its last set, marked stale, and counts for nothing in the overall rank. After a reset (since),
// no set done before it counts for anything here, as if it had never been logged. The sets themselves are not touched.

import { isCardio } from "./muscle-load.js";
import { isTimedSet } from "./format.js";
import { KG_PER_LB, isCountableSet, keepsRecords, round1, weightIn } from "./strength.js";
import { LIFTS, MUSCLE_LIFTS } from "./rank-lifts.js";
import { PERCENTILES } from "./rank-standards.js";
import { DEFAULT_RANK_SET, RANK_COUNT, RANK_SETS } from "./rank-names.js";

export const RANK_DAYS = 60;
export const OVERALL_MIN_LIFTS = 3;
export const HANDICAP = Object.freeze({ judged: 0, studied: 0.5, inferred: 0 }); // in ranks
export const OVERALL_WEIGHT = Object.freeze({ judged: 1, studied: 0.6, inferred: 0.3 }); // what a lift counts for overall
export const ROUGH_LIMIT = 1.5; // all rough estimates together count for no more than this overall
export const SETTLED = 2; // workouts in the days that count, before a lift is taken at its word
export const EASY_RIR = 4; // reps left in reserve from which a set is easy by its own account, and settles nothing
export const EASY_GAP = 1; // ranks: a lift done once and this far behind the others was most likely an easy set
export const MAX_REPS = 20; // a longer set counts as one of 20
const DAY_MS = 24 * 60 * 60 * 1000;

export const STANDARDS = Object.freeze([{ id: "men", name: "Men's" }, { id: "women", name: "Women's" }]);
export const AGE_BRACKETS = Object.freeze(["13-14", "15-17", "18-23", "24-39", "40-49", "50-59", "60-69", "70+"]);
export const DEFAULT_AGE = "24-39"; // used when no age was given
export const BODY_WEIGHT_KG = Object.freeze({ min: 25, max: 350 });

export { LIFTS, MUSCLE_LIFTS };
export const RANKED_MUSCLES = Object.freeze(Object.keys(MUSCLE_LIFTS));

// muscle -> the lifts that train it directly
const DIRECT_LIFTS = Object.fromEntries(RANKED_MUSCLES.map((muscle) => [muscle, Object.keys(LIFTS).filter((lift) => LIFTS[lift].direct.includes(muscle))]));
const isRough = (lift) => LIFTS[lift].trust === "inferred";
export const liftOfExercise = new Map(Object.entries(LIFTS).flatMap(([id, { exercises }]) => exercises.map((exercise) => [exercise, id])));

// What the screens call a lift: the exercise that the set was logged as, since one lift covers several (a stiff-leg deadlift
// counts as the Romanian deadlift's lift). Without a logged set, the lift's own name.
export const liftName = (lift, set) => set?.exerciseName ?? LIFTS[lift].name;

// ---- what the person chose ----
// { on, names, standards, bodyWeight, age, excluded, since }: whether the tab is shown, the rank name set, "men" or "women",
// { value, unit }, an age bracket, and the muscles left out. standards, bodyWeight and age are null until given; age may
// stay null. since: when the ranks were last reset, as an ISO time; it is missing while they never were, or once that was
// taken back (a change to null). All of it stays on the device and in no backup (DECISIONS.md, 2026-12-30).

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
  since: (value) => value === null || (typeof value === "string" && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value),
};

// What was stored, made safe: a field that is missing, damaged or unknown reads as its default.
export function normalizeRankings(stored) {
  const from = stored !== null && typeof stored === "object" ? stored : {};
  const prefs = { ...DEFAULT_RANKINGS, excluded: [] };
  for (const [field, check] of Object.entries(CHECKS)) if (field !== "excluded" && from[field] !== undefined && check(from[field])) prefs[field] = from[field];
  if (prefs.bodyWeight !== null) prefs.bodyWeight = { value: prefs.bodyWeight.value, unit: prefs.bodyWeight.unit };
  if (Array.isArray(from.excluded)) prefs.excluded = RANKED_MUSCLES.filter((id) => from.excluded.includes(id));
  if (prefs.since === null) delete prefs.since;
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

// The estimated one-rep max of a set, as a multiple of its weight. Epley's formula up to 10 reps. Beyond that it reads high
// (by about 5% at 15 reps, doi 10.1007/s40279-023-01937-7), so every further rep adds half as much.
export const repFactor = (reps) => (reps === 1 ? 1 : 1 + (Math.min(reps, 10) + Math.max(0, Math.min(reps, MAX_REPS) - 10) / 2) / 30);

// The data has the 10th, 50th and 90th percentile. The others lie between and past them as on a normal curve of the
// logarithm, each side with its own spread: 0.6745, 1.2816 and 1.6449 are where the 75th, 90th and 95th percentile lie.
const NEAR = 0.6745 / 1.2816;
const FAR = 1.6449 / 1.2816;

// What ranks 2 to 6 take on a lift: five weights, as whole numbers of the unit, or five times in seconds. For a lift with
// reps, the weight for a set of that many.
export function cutoffsFor(lift, prefs, unit) {
  const { from, share, slope, women, seconds, reps } = LIFTS[lift];
  if (seconds !== undefined) return seconds[prefs.standards];
  const adults = PERCENTILES[prefs.standards];
  const bracket = prefs.age ?? DEFAULT_AGE;
  const table = adults.byAge[bracket] ?? adults;
  const bodyKg = Math.min(table.rangeKg[1], Math.max(table.rangeKg[0], toKg(prefs.bodyWeight.value, prefs.bodyWeight.unit)));
  const x = Math.log(bodyKg / adults.referenceKg);
  const [low, middle, high] = table[from].map(({ curve, age }) => Math.exp(curve.reduce((sum, c) => sum * x + c, 0)) * (age?.[bracket] ?? 1));
  const part = share * (bodyKg / KG_PER_LB / 176) ** slope * (prefs.standards === "women" ? women : 1) / repFactor(reps);
  // A light lift's cutoffs are only a few units apart, so they keep a half.
  const step = middle * part < 40 ? 0.5 : 1;
  return [low * 0.6, low * 0.8, middle * (low / middle) ** NEAR, middle * (high / middle) ** NEAR, middle * (high / middle) ** FAR].map((kg) => Math.round((kg * part) / (unit === "kg" ? 1 : KG_PER_LB) / step) * step);
}

// The rank a measured value reaches: { rank (1 to 6), progress (0 to 1, the way to the next one; 1 at the top), next
// (that rank's cutoff, or null), position }. position is what the overall rank averages: the rank plus the way to the next
// one; past the top cutoff it goes on up to just under 7, so a very strong lift makes up for a slightly weaker one.
export function rankFor(e1rm, cutoffs) {
  const rank = 1 + cutoffs.filter((cutoff) => e1rm >= cutoff).length;
  const from = rank === 1 ? 0 : cutoffs[rank - 2];
  const top = rank === RANK_COUNT;
  const way = (e1rm - from) / (top ? cutoffs[4] - cutoffs[3] : cutoffs[rank - 1] - from);
  return { rank, progress: top ? 1 : way, next: top ? null : cutoffs[rank - 1], position: rank + Math.min(way, 0.999) };
}

// What a set shows of its lift: an estimated 1RM in the unit (body weight included where it is part of the load), for a lift
// with reps the weight for a set of that many, a hold's seconds, or null if it doesn't count.
export function measure(lift, set, prefs, unit) {
  const { seconds, body, reps } = LIFTS[lift];
  if (seconds !== undefined) return !set.isWarmup && isTimedSet(set) && set.durationSeconds > 0 ? set.durationSeconds : null;
  if (!isCountableSet(set) || !Number.isInteger(set.reps) || !["kg", "lb"].includes(set.weightUnit)) return null;
  const weight = weightIn(set, unit) + (body ? toKg(prefs.bodyWeight.value, prefs.bodyWeight.unit) / (unit === "kg" ? 1 : KG_PER_LB) : 0);
  if (!(weight > 0)) return null;
  return round1((weight * repFactor(set.reps)) / repFactor(reps));
}

// What ranks 2 to 6 take in the reps of the person's best set, which is how the screens show it:
//   { targets, toGo, repsToGo }
// targets: the weights as they are typed (without body weight; 0 when that alone is enough), rounded up so that a set of
// that many reps does reach the rank, or the seconds of a hold. toGo: what is missing to the next rank, null at the top.
// repsToGo: the reps that would reach it at the same weight, or null when more than MAX_REPS.
function inOwnReps(lift, { e1rm, set }, { rank, cutoffs }, prefs, unit) {
  const { seconds, body, reps } = LIFTS[lift];
  const top = rank === RANK_COUNT;
  if (seconds !== undefined) return { targets: cutoffs, toGo: top ? null : cutoffs[rank - 1] - e1rm, repsToGo: null };
  const own = weightIn(set, unit) ?? 0;
  const step = !body && own < 40 ? 0.5 : 1;
  const reaches = (weight, count, cutoff) => measure(lift, { ...set, weightValue: weight, weightUnit: unit, reps: count }, prefs, unit) >= cutoff;
  const bodyWeight = body ? toKg(prefs.bodyWeight.value, prefs.bodyWeight.unit) / (unit === "kg" ? 1 : KG_PER_LB) : 0;
  const targets = cutoffs.map((cutoff, i) => {
    let weight = Math.max(0, Math.floor(((cutoff * repFactor(reps)) / repFactor(set.reps) - bodyWeight) / step) * step);
    while (!reaches(weight, set.reps, cutoff)) weight += step;
    return i + 2 <= rank ? Math.min(weight, own) : weight; // never more than the set that reached it
  });
  if (top) return { targets, toGo: null, repsToGo: null };
  let count = set.reps + 1;
  while (count <= MAX_REPS && !reaches(own, count, cutoffs[rank - 1])) count += 1;
  return { targets, toGo: round1(targets[rank - 1] - own), repsToGo: count <= MAX_REPS ? count : null };
}

// Every counted set of a ranking exercise, best first: lift -> [{ e1rm, set, at }]. sets: flat, of finished workouts, as
// store.listExerciseHistory gives them. e1rm is what measure gives.
function countedSets(sets, prefs, unit, now) {
  const found = new Map();
  const since = prefs.since === undefined ? -Infinity : Date.parse(prefs.since);
  for (const set of sets) {
    const lift = liftOfExercise.get(set.exerciseId);
    const at = Date.parse(set.completedAt);
    if (lift === undefined || !(at >= since && at <= now + DAY_MS)) continue; // a day of grace, for a clock that was set back
    const e1rm = measure(lift, set, prefs, unit);
    if (e1rm === null) continue;
    if (!found.has(lift)) found.set(lift, []);
    found.get(lift).push({ e1rm, set, at });
  }
  for (const all of found.values()) all.sort((a, b) => b.e1rm - a.e1rm || a.at - b.at);
  return found;
}

// Everything the screens show, or null without the person's details:
//   { muscles: [{ muscle, lift, excluded, stale, result }], overall, lifts, exercises }
// lift: the one that ranks the muscle, or while there is none, the one to log.
// result: null until a lift is logged, else { rank, progress, next, position, e1rm, set, cutoffs, targets, toGo, repsToGo, stale }; targets, toGo and
// repsToGo: inOwnReps; stale: from
// before the last RANK_DAYS days. overall: { rank, progress }, the average over the `lifts` lifts that rank a muscle
// directly and are not stale or an easy set, or null with fewer than OVERALL_MIN_LIFTS. A lift counts there once, however many muscles it
// ranks, by OVERALL_WEIGHT, and only while one of them is not left out; the rough ones together by ROUGH_LIMIT at
// most. exercises: exercise id -> { lift, result } for the lifts themselves.
export function buildRankings({ sets, prefs, unit, now }) {
  if (!hasDetails(prefs)) return null;
  const found = countedSets(sets, prefs, unit, now);
  const limits = new Map([...found.keys()].map((lift) => [lift, cutoffsFor(lift, prefs, unit)]));
  const start = now - RANK_DAYS * DAY_MS;
  // The best of these sets in the RANK_DAYS days up to `end`, as a result, or null.
  const resultOf = (lift, all, end = now) => {
    const best = all?.find(({ at }) => at >= end - RANK_DAYS * DAY_MS && (end === now || at <= end));
    if (best === undefined) return null;
    const [ranked, cutoffs] = [rankFor(best.e1rm, limits.get(lift)), limits.get(lift)];
    return { ...ranked, ...inOwnReps(lift, best, { rank: ranked.rank, cutoffs }, prefs, unit), e1rm: best.e1rm, set: best.set, cutoffs, stale: end < start };
  };
  // In how many workouts of those days a lift was trained, by a set not marked as easy.
  const workoutsOf = (lift, end = now) => new Set((found.get(lift) ?? []).filter(({ at }) => at >= end - RANK_DAYS * DAY_MS && (end === now || at <= end)).filter(({ set }) => !(set.rir >= EASY_RIR)).map(({ set }) => set.workoutId)).size;
  const lastOf = (all) => all.reduce((last, { at }) => Math.max(last, at), 0);

  const exercises = new Map();
  for (const [lift, all] of found) for (const id of new Set(all.map(({ set }) => set.exerciseId))) {
    const own = all.filter(({ set }) => set.exerciseId === id);
    exercises.set(id, { lift, result: resultOf(lift, own) ?? resultOf(lift, own, lastOf(own)) });
  }

  // The lift that ranks a muscle, of those logged in the RANK_DAYS days up to `end`: { lift, result }, or null.
  const highest = ({ own, also }, end) => {
    const logged = [...own, ...also].map((lift) => ({ lift, result: resultOf(lift, found.get(lift), end) })).filter(({ result }) => result !== null);
    const isSecond = ({ lift }) => isRough(lift) || also.includes(lift);
    const better = logged.filter((one) => !isSecond(one));
    const settled = better.some(({ lift }) => workoutsOf(lift, end) >= SETTLED);
    const standing = ({ lift, result }) => result.position - HANDICAP[LIFTS[lift].trust];
    const top = (list) => list.reduce((most, one) => (most === null || standing(one) > standing(most) ? one : most), null);
    const [best, second] = [top(better), top(logged.filter(isSecond))];
    if (best === null || second === null) return best ?? second;
    return !settled && second.result.position >= best.result.position + EASY_GAP ? second : best;
  };
  const muscles = RANKED_MUSCLES.map((muscle) => {
    const { ask, also } = MUSCLE_LIFTS[muscle];
    const lifts = { own: DIRECT_LIFTS[muscle], also };
    const last = Math.max(...[...lifts.own, ...also].map((lift) => lastOf(found.get(lift) ?? [])));
    const { lift, result } = highest(lifts) ?? (last > 0 ? highest(lifts, last) : null) ?? { lift: ask, result: null };
    return { muscle, lift, excluded: prefs.excluded.includes(muscle), stale: result?.stale === true, result };
  });

  const counted = new Map(muscles.filter(({ excluded, stale, result }) => !excluded && !stale && result !== null).map(({ lift, result }) => [lift, result]));
  const lifts = [...counted.keys()];
  // The average position of these lifts: each by OVERALL_WEIGHT, the rough ones together by ROUGH_LIMIT at most.
  const averageOf = (list) => {
    const total = (some) => some.reduce((sum, lift) => sum + OVERALL_WEIGHT[LIFTS[lift].trust], 0);
    const scale = Math.min(1, ROUGH_LIMIT / total(list.filter(isRough)));
    const weightOf = (lift) => OVERALL_WEIGHT[LIFTS[lift].trust] * (isRough(lift) ? scale : 1);
    return list.reduce((sum, lift) => sum + counted.get(lift).position * weightOf(lift), 0) / list.reduce((sum, lift) => sum + weightOf(lift), 0);
  };
  // A lift that is not settled, and a whole rank or more behind those that are, was most likely an easy set: left out.
  const settled = lifts.filter((lift) => workoutsOf(lift) >= SETTLED);
  const usual = settled.length >= OVERALL_MIN_LIFTS ? averageOf(settled) : 0;
  const used = lifts.filter((lift) => settled.includes(lift) || counted.get(lift).position > usual - EASY_GAP);
  const average = averageOf(used);
  const rank = Math.floor(average + 1e-9);
  const overall = lifts.length < OVERALL_MIN_LIFTS ? null : { rank, progress: rank === RANK_COUNT ? 1 : Math.max(0, average - rank) };
  return { muscles, overall, lifts: used.length, exercises };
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
