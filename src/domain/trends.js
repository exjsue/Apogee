// What the Body tab's Trends view shows: each muscle's weighted sets week by week, and how its main lifts' estimated
// 1RM moved over the same weeks. Pure JavaScript: no DOM, no storage, no clock (now comes in as a parameter). Nothing
// here is stored; the inputs are only read.
//
// A week is 7 days of elapsed time counted back from now, so the newest one is the Body figure's "last 7 days".
// Sets are counted by computeMuscleLoad (the one place), once per week, with the neck folded into the traps.
//
// A muscle's main lifts are the exercises that train it as a PRIMARY muscle, the MAIN_LIFTS with the most sets in the
// weeks shown that have an e1RM. A lift's change is the middle of its first 3 sessions shown against the middle of
// its last 3, so one good or bad day does not decide it; with fewer than CHANGE_SESSIONS sessions there is none.

import { foldNeckIntoTraps } from "./body-display.js";
import { computeMuscleLoad, isCardio, roundToHalf } from "./muscle-load.js";
import { sessionsOf } from "./top-set.js";

export const TREND_RANGES = Object.freeze([
  Object.freeze({ label: "3 months", weeks: 13 }),
  Object.freeze({ label: "6 months", weeks: 26 }),
  Object.freeze({ label: "1 year", weeks: 52 }),
]);
export const MAX_WEEKS = 52;
export const MIN_WEEKS = 4; // with less history than this there is nothing to compare
export const NOW_WEEKS = 4; // "now" is the average of this many weeks
export const CHANGE_SESSIONS = 6;
export const FLAT_PERCENT = 2.5; // a lift that moved no more than this is flat
export const MAIN_LIFTS = 3;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const middle = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

// bests: the best e1RM of each session, oldest first. Percent, or null with too few sessions.
export function changePercent(bests) {
  if (bests.length < CHANGE_SESSIONS) return null;
  return (middle(bests.slice(-3)) / middle(bests.slice(0, 3)) - 1) * 100;
}

export const direction = (percent) => (percent === null ? null : percent > FLAT_PERCENT ? "up" : percent < -FLAT_PERCENT ? "down" : "flat");

// sets: flat set records of finished workouts (store.listFinishedSetRecords). openSets: the same shape for an
// unfinished workout; they count as sets, as on the figure, but give no lift session.
// Returns the data trendOf reads: every week is indexed 0 (oldest) to MAX_WEEKS - 1 (the last 7 days).
export function buildTrends({ sets, openSets = [], exercises, unit, now, noCredit = [] }) {
  const end = now + 1;
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const noCreditIds = new Set(noCredit);
  const weekOf = (at) => MAX_WEEKS - 1 - Math.floor((end - 1 - at) / WEEK_MS);

  const buckets = Array.from({ length: MAX_WEEKS }, () => new Map()); // week -> exerciseId -> sets
  const lifts = new Map(); // exerciseId -> { sets: its finished set records, perWeek: sets counted each week }
  let first = null;
  const take = (set, finished) => {
    const at = Date.parse(set.completedAt);
    if (set.isWarmup === true || Number.isNaN(at) || at >= end) return;
    if (first === null || at < first) first = at;
    let lift = null;
    if (finished) {
      lift = lifts.get(set.exerciseId);
      if (lift === undefined) lifts.set(set.exerciseId, lift = { sets: [], perWeek: new Array(MAX_WEEKS).fill(0) });
      lift.sets.push(set);
    }
    const week = weekOf(at);
    if (week < 0) return;
    if (lift !== null) lift.perWeek[week] += 1;
    const found = buckets[week].get(set.exerciseId);
    if (found === undefined) buckets[week].set(set.exerciseId, [set]);
    else found.push(set);
  };
  for (const set of sets) take(set, true);
  for (const set of openSets) take(set, false);

  const weekly = {};
  buckets.forEach((bucket, week) => {
    const entries = [...bucket].map(([exerciseId, list]) => ({ exerciseId, sets: list }));
    const start = end - (MAX_WEEKS - week) * WEEK_MS;
    const load = computeMuscleLoad({ workouts: [{ entries }], exercises: byId, window: { start, end: start + WEEK_MS }, noCredit: noCreditIds });
    const folded = foldNeckIntoTraps(Object.fromEntries(Object.entries(load.muscles).map(([id, row]) => [id, row.weighted])));
    for (const [muscle, value] of Object.entries(folded)) (weekly[muscle] ??= new Array(MAX_WEEKS).fill(0))[week] = roundToHalf(value);
  });

  // Each counted exercise's sessions with an e1RM, once.
  for (const [id, lift] of lifts) {
    const exercise = byId.get(id);
    const counted = exercise !== undefined && !isCardio(exercise) && !(exercise.isCustom !== true && noCreditIds.has(id));
    lift.exercise = exercise;
    lift.sessions = counted ? sessionsOf(lift.sets, id, unit).filter((session) => session.best !== null) : [];
  }

  const weeksLogged = first === null ? 0 : Math.ceil((end - first) / WEEK_MS);
  return { unit, weeksLogged, end, weekly, lifts };
}

// One muscle over the last `range` weeks (fewer when the history is shorter, so no empty weeks come before the first
// workout). muscle: an id the figure draws ("traps" holds the neck).
export function trendOf(trends, muscle, range) {
  const length = Math.max(1, Math.min(range, MAX_WEEKS, trends.weeksLogged));
  const from = MAX_WEEKS - length;
  const sets = (trends.weekly[muscle] ?? new Array(MAX_WEEKS).fill(0)).slice(from);
  const now = average(sets.slice(-NOW_WEEKS));
  const change = length < 2 * NOW_WEEKS ? null : now - average(sets.slice(0, NOW_WEEKS));
  const start = trends.end - length * WEEK_MS;
  const trains = (exercise) => exercise.primaryMuscles.some((id) => id === muscle || (muscle === "traps" && id === "neck"));

  const lifts = [];
  for (const [exerciseId, { exercise, perWeek, sessions }] of trends.lifts) {
    const shown = sessions.filter((session) => session.at >= start);
    if (shown.length === 0 || !trains(exercise)) continue;
    const weekly = new Array(length).fill(null);
    for (const { at, best } of shown) {
      const week = length - 1 - Math.floor((trends.end - 1 - at) / WEEK_MS);
      weekly[week] = Math.max(weekly[week] ?? best, best);
    }
    lifts.push({
      exerciseId,
      name: exercise.name,
      count: perWeek.slice(from).reduce((sum, value) => sum + value, 0),
      percent: changePercent(shown.map((session) => session.best)),
      last: shown.at(-1).best,
      weekly,
    });
  }
  lifts.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name) || (a.exerciseId < b.exerciseId ? -1 : 1));
  const main = lifts.slice(0, MAIN_LIFTS);
  const ways = main.map((lift) => direction(lift.percent)).filter((way) => way !== null);
  return {
    weeks: length,
    sets,
    now,
    change,
    lifts: main,
    rated: ways.length,
    up: ways.filter((way) => way === "up").length,
    down: ways.filter((way) => way === "down").length,
  };
}
