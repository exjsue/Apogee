// What comes next in the ranks, and what a finished workout changed. Pure, like rankings.js, and by its rules: every rank here
// is one that buildRankings gives. Nothing is stored for it: whether a rank was reached before is worked out from the sets.

import { LIFTS, MAX_REPS, MUSCLE_LIFTS, RANK_DAYS, buildRankings, liftOfExercise, measure } from "./rankings.js";
import { weightIn } from "./strength.js";

export const TARGET_MIN_REPS = 5; // nobody is sent after a one-rep max
const MORE_REPS = 3; // how many extra reps with the same weight are still a fair thing to ask
const FAR = 1.1; // from this much over the best set, a target takes a while and gets a first step
const HOLD_STEP = 5; // seconds
const DAY_MS = 24 * 60 * 60 * 1000;

// What a weight can go up by: plates and dumbbells, or the finer steps of small dumbbells. The cutoffs themselves
// (result.targets) fall between these.
const stepOf = (unit, light) => (light ? (unit === "kg" ? 1 : 2.5) : unit === "kg" ? 2.5 : 5);
const LIGHT = { kg: 18, lb: 40 };

// A set that would reach the next rank of a lift, in the reps the person trains in:
//   { rank, options: [{ weight, reps } or { seconds }], best, first }
// options: more weight for the reps of the best set, and where it takes only a few, more reps with its weight. best: the set
// the rank rests on now, in the unit. first: a smaller step on the way, or null while the target is near. A weight is what is
// put on the bar, or added to the body; each dumbbell for a pair. null at the top rank.
export function nextTarget(lift, result, prefs, unit) {
  const { next, rank, e1rm, set, repsToGo } = result;
  if (next === null) return null;
  if (LIFTS[lift].seconds !== undefined) {
    const seconds = Math.ceil(next / HOLD_STEP) * HOLD_STEP;
    const best = { seconds: set.durationSeconds };
    return { rank: rank + 1, options: [{ seconds }], best, first: next > e1rm * FAR ? { seconds: (Math.floor(e1rm / HOLD_STEP) + 1) * HOLD_STEP } : null };
  }
  const reaches = (weight, reps) => measure(lift, { ...set, reps, weightValue: weight, weightUnit: unit }, prefs, unit) >= next;
  const own = weightIn(set, unit) ?? 0; // no weight: the body alone
  const step = stepOf(unit, !LIFTS[lift].body && own < LIGHT[unit]);
  const reps = Math.min(MAX_REPS, Math.max(TARGET_MIN_REPS, set.reps));
  let weight = reps === set.reps ? Math.ceil(result.targets[rank - 1] / step) * step : 0;
  while (!reaches(weight, reps)) weight += step;
  const options = [{ weight, reps }];
  const more = repsToGo === null ? Infinity : Math.max(TARGET_MIN_REPS, repsToGo);
  if (own !== weight && more <= set.reps + MORE_REPS) options.push({ weight: own, reps: more });
  const far = next > e1rm * FAR && options.length === 1;
  const first = !far ? null : set.reps < MAX_REPS ? { weight: own, reps: set.reps + 1 } : { weight: (Math.floor(own / step) + 1) * step, reps };
  return { rank: rank + 1, options, best: { weight: own, reps: set.reps }, first };
}

const rises = (row) => !row.excluded && !row.stale && row.result !== null;

// The muscles closest to their next rank, one row for each lift: { muscles, lift, result, target }.
export function nearestTargets(built, prefs, unit, count = 3) {
  const byLift = new Map();
  for (const row of built.muscles) {
    if (!rises(row) || row.result.next === null) continue;
    if (byLift.has(row.lift)) byLift.get(row.lift).muscles.push(row.muscle);
    else byLift.set(row.lift, { muscles: [row.muscle], lift: row.lift, result: row.result });
  }
  const far = ({ result }) => result.next / result.e1rm;
  return [...byLift.values()].sort((a, b) => far(a) - far(b)).slice(0, count).map((row) => ({ ...row, target: nextTarget(row.lift, row.result, prefs, unit) }));
}

// What to show under an exercise while it is logged: { target, reached }, or null when its lift ranks no muscle just now.
// checked: its sets so far, as they will be stored. reached: the rank they will give when the workout is finished, or null
// while that is none higher than the one already held. built: what buildRankings gives for `sets`, the finished ones.
export function targetFor(exerciseId, checked, { built, sets, prefs, unit, now }) {
  const lift = liftOfExercise.get(exerciseId);
  const row = lift === undefined ? undefined : built.muscles.find((one) => one.lift === lift && rises(one));
  if (row === undefined || row.result.next === null) return null;
  const target = nextTarget(lift, row.result, prefs, unit);
  if (!checked.some((set) => (measure(lift, set, prefs, unit) ?? 0) >= row.result.next)) return { target, reached: null };
  const { rank } = buildRankings({ sets: [...sets, ...checked], prefs, unit, now }).muscles.find(({ muscle }) => muscle === row.muscle).result;
  return { target, reached: rank > row.result.rank ? rank : null };
}

// What the workout raised: { shown, again }, two lists of { muscles, lift, set, from, start, rank, progress }, where the overall rank
// has muscles null and lifts, how many it rests on. start: how far the rank just below had come, 0 to 1. shown: ranks held for the first time, the overall one before the muscles
// and these from the highest. again: ranks held before and lost. sets: all finished ones, this workout's among them.
//
// The ranks with this workout are set against those without it, both worked out now and by the same answers. So an update of
// the rules, another body weight or a rank that ran out never shows as a rise. The first rank of a muscle is none (that is
// firstRanks), nor is one that comes back after RANK_DAYS days without training: there was nothing to rise from.
export function rankUps({ sets, workoutId, prefs, unit, now }) {
  const earlier = sets.filter((set) => set.workoutId !== workoutId);
  const after = buildRankings({ sets, prefs, unit, now });
  const before = buildRankings({ sets: earlier, prefs, unit, now });
  const none = { shown: [], again: [] };
  if (after === null) return none;

  const found = [];
  if (after.overall !== null && before.overall !== null && after.overall.rank > before.overall.rank) {
    found.push({ muscles: null, lift: null, set: null, lifts: after.lifts, from: before.overall.rank, start: after.overall.rank === before.overall.rank + 1 ? before.overall.progress : 1, rank: after.overall.rank, progress: after.overall.progress });
  }
  const raised = new Map();
  after.muscles.forEach((row, i) => {
    const was = before.muscles[i];
    if (!rises(row) || !rises(was) || row.result.rank <= was.result.rank || row.result.set.workoutId !== workoutId) return;
    const key = `${row.lift} ${was.result.rank}`;
    if (raised.has(key)) raised.get(key).muscles.push(row.muscle);
    else raised.set(key, { muscles: [row.muscle], lift: row.lift, set: row.result.set, from: was.result.rank, start: row.result.rank === was.result.rank + 1 ? was.result.progress : 1, rank: row.result.rank, progress: row.result.progress });
  });
  found.push(...[...raised.values()].sort((a, b) => b.rank - a.rank));
  if (found.length === 0) return none;

  const best = highestBefore(earlier, prefs, unit, found);
  const held = ({ muscles, rank }) => (muscles === null ? best.overall : Math.max(...muscles.map((muscle) => best.muscles.get(muscle) ?? 0))) >= rank;
  return { shown: found.filter((one) => !held(one)), again: found.filter(held) };
}

// The first ranks that the workout gave, one entry for each rank with every muscle that starts there, from the highest; before
// them the overall rank, if there never was one. Like those of rankUps: { muscles, lift, set, rank, progress }, with first:
// true and lifts, how many it rests on; lift and set are null when that is more than one. progress: of the furthest muscle.
// A muscle that was ranked by any earlier workout, however long ago, has had its first.
export function firstRanks({ sets, workoutId, prefs, unit, now }) {
  const earlier = sets.filter((set) => set.workoutId !== workoutId);
  const after = buildRankings({ sets, prefs, unit, now });
  const before = buildRankings({ sets: earlier, prefs, unit, now });
  if (after === null) return [];
  const byRank = new Map();
  after.muscles.forEach((row, i) => {
    if (!rises(row) || before.muscles[i].result !== null || row.result.set.workoutId !== workoutId) return;
    byRank.set(row.result.rank, [...(byRank.get(row.result.rank) ?? []), row]);
  });
  const found = [...byRank].sort(([a], [b]) => b - a).map(([rank, rows]) => {
    const lifts = new Set(rows.map(({ lift }) => lift)).size;
    const [{ lift, result }] = rows;
    return { first: true, muscles: rows.map(({ muscle }) => muscle), lift: lifts === 1 ? lift : null, set: lifts === 1 ? result.set : null, lifts, rank, progress: Math.max(...rows.map((row) => row.result.progress)) };
  });
  const { overall } = after;
  if (overall !== null && before.overall === null && highestBefore(earlier, prefs, unit, [{ muscles: null, rank: 1 }]).overall === 0) {
    found.unshift({ first: true, muscles: null, lift: null, set: null, lifts: after.lifts, rank: overall.rank, progress: overall.progress });
  }
  return found;
}

// Whether a workout with these exercises may give a muscle its first rank. built: what buildRankings gives without it.
export const mayBeFirst = (built, exerciseIds) => exerciseIds.map((id) => liftOfExercise.get(id)).some((lift) => lift !== undefined
  && built.muscles.some(({ muscle, excluded, result }) => !excluded && result === null && (LIFTS[lift].direct.includes(muscle) || MUSCLE_LIFTS[muscle].also.includes(lift))));

// The highest ranks held after any earlier workout: { overall, muscles: Map }. Each day that was trained is worked out from
// the days that counted then, latest first, until every rank in `sought` was found.
function highestBefore(sets, prefs, unit, sought) {
  const timed = sets.map((set) => ({ set, at: Date.parse(set.completedAt) })).filter(({ at }) => !Number.isNaN(at)).sort((a, b) => a.at - b.at);
  const best = { overall: 0, muscles: new Map() };
  let last = null; // the day looked at last
  let from = timed.length;
  for (let to = timed.length; to > 0; to -= 1) {
    const { at } = timed[to - 1];
    const day = Math.floor(at / DAY_MS);
    if (day === last) continue;
    last = day;
    from = Math.min(from, to);
    while (from > 0 && timed[from - 1].at >= at - RANK_DAYS * DAY_MS) from -= 1;
    const then = buildRankings({ sets: timed.slice(from, to).map(({ set }) => set), prefs, unit, now: at });
    best.overall = Math.max(best.overall, then.overall?.rank ?? 0);
    for (const row of then.muscles) if (rises(row)) best.muscles.set(row.muscle, Math.max(best.muscles.get(row.muscle) ?? 0, row.result.rank));
    if (sought.every(({ muscles, rank }) => (muscles === null ? best.overall >= rank : muscles.some((muscle) => (best.muscles.get(muscle) ?? 0) >= rank)))) break;
  }
  return best;
}
