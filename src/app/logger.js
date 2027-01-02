// Workout logging rules, between the UI and the store. No DOM.
// Everything that decides, validates or calculates for the logging screens
// lives here or in the domain and storage modules, never in src/ui.

import { monthDays } from "../domain/month-days.js";
import { weeklyStreak, currentGoal, unmetWeeks } from "../domain/streak.js";
import { createWorkout, createWorkoutEntry, createWorkSet, createExercise, workoutNameFromText, noteFromText } from "../domain/model.js";
import { parseDecimal, parseWholeNumber, parseRir, parseSeconds, isTimedSet } from "../domain/format.js";
import { searchExercises, groupExercises } from "../domain/search.js";
import { ambiguousCustomIds, requireFreeName } from "../domain/exercise-names.js";
import { exerciseIdsByRecency } from "../domain/recent-exercises.js";
import {
  DEFAULT_REST_SECONDS, startTimer, rescheduleTimer, isRunning, requireRest,
} from "../domain/rest-timer.js";
import {
  normalizePlan, addRow, updateRow, removeRow, bumpPlan, pruneOrphans, nextOrder as nextRowOrder, buildExerciseBlocks,
  heaviestSet, heaviestTimedSet, isTimedRow, sameGhost, displayedExerciseIds, orderEntriesLike, swapped, reorderedRowOrders, rowOrdersFor, applyRowOrders,
  isWarmupSet, workingSetCount, withoutName, setPlanNote, setPlanExerciseNote, removeExerciseFromPlan, setPlanSuperset, supersetsShown,
} from "../domain/workout-plan.js";
import { isTimedByDefault, isUsuallyUnweighted } from "../domain/timed-exercises.js";
import { weightNote } from "../domain/per-side.js";
import { gathered, supersetGroups, cleanEntryGroups, leavesRoundOpen } from "../domain/superset.js";
import { templateFromWorkout, planFromTemplate } from "../domain/template.js";
import { applyWorkoutEdit } from "../domain/workout-edit.js";
import { computeMuscleLoad } from "../domain/muscle-load.js";
import { buildMuscleDetails } from "../domain/muscle-detail.js";
import { buildTopSets, e1rmSeries, TOP_SET_DAYS } from "../domain/top-set.js";
import { buildTrends } from "../domain/trends.js";
import { computeBodyStatus, WINDOW_DAYS, NEGLECTED_WEEKS } from "../domain/body-status.js";
import { keepsRecords, prHistory, personalRecords, timeHistory, beatsRecord } from "../domain/strength.js";
import { SESSION_CONFLICT } from "../storage/schema.js";

export const DEFAULT_STALE_AFTER_HOURS = 12;
export const RECENT_LIMIT = 8; // how many exercises the picker's Recent group shows
export const RECENT_WORKOUTS = 30; // how many of the newest workouts it looks through (each is one read; 2,000 took 2 to 3.5 s)
const UNKNOWN_EXERCISE = "Unknown exercise";
// { weightNote } for the exercise, or nothing to add (see src/domain/per-side.js).
const noteFor = (exercise) => {
  const note = exercise === undefined ? null : weightNote(exercise, { timed: isTimedByDefault(exercise) });
  return note === null ? {} : { weightNote: note };
};
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const nextOrder = (records) => (records.length === 0 ? 0 : Math.max(...records.map((record) => record.order)) + 1);

function splitDetails(details) {
  const { entries: withSets, ...workout } = details;
  const entries = withSets.map(({ sets, ...entry }) => entry);
  const sets = withSets.flatMap((entry) => entry.sets);
  return { workout, entries, sets };
}

// `now` is a function returning a Date, so tests can control the clock.
// An unfinished workout that started more than `staleAfterHours` ago is
// "stale": it is never continued silently.
export function createLogger(store, { now = () => new Date(), staleAfterHours = DEFAULT_STALE_AFTER_HOURS } = {}) {
  if (typeof staleAfterHours !== "number" || !(staleAfterHours > 0) || !Number.isFinite(staleAfterHours)) {
    throw new Error("staleAfterHours must be a positive number");
  }
  const nowDate = () => new Date(now());
  const nowIso = () => nowDate().toISOString();

  // { kind: "none" } | { kind: "active", workout } | { kind: "stale", workout }.
  // The workout is the newest one with no endedAt. It is stale when it started
  // more than staleAfterHours ago, unless the user already chose Continue.
  async function getStatus() {
    const workout = (await store.listWorkouts()).find((candidate) => candidate.endedAt === null);
    if (workout === undefined) return { kind: "none" };
    const continued = (await store.getContinuedWorkoutId()) === workout.id;
    const ageMs = nowDate().getTime() - Date.parse(workout.startedAt);
    const stale = !continued && ageMs > staleAfterHours * HOUR_MS;
    return { kind: stale ? "stale" : "active", workout };
  }

  async function detailWithNames(workoutId) {
    const details = await store.getWorkoutWithDetails(workoutId);
    if (details === null) return null;
    const exercises = await store.listExercises();
    const names = new Map(exercises.map((exercise) => [exercise.id, exercise.name]));
    const marked = ambiguousCustomIds(exercises);
    return {
      ...details,
      setCount: details.entries.reduce((total, entry) => total + workingSetCount(entry.sets), 0), // working sets only
      loggedSetCount: details.entries.reduce((total, entry) => total + entry.sets.length, 0), // every set, for "delete N sets"
      entries: details.entries.map((entry) => ({
        ...entry,
        exerciseName: names.get(entry.exerciseId) ?? UNKNOWN_EXERCISE,
        markCustom: marked.has(entry.exerciseId), // false for an id that is not stored
        ...noteFor(exercises.find((exercise) => exercise.id === entry.exerciseId)),
      })),
    };
  }

  // The status plus the workout's entries and sets (with exercise names, and markCustom: true when the entry's
  // exercise is a custom that shares its name with another stored exercise; see src/domain/exercise-names.js).
  async function getCurrent() {
    const status = await getStatus();
    if (status.kind === "none") return { status };
    return { status, workout: await detailWithNames(status.workout.id) };
  }

  const nowMs = () => nowDate().getTime();
  const formatPlanned = (count) => `${count} unchecked ${count === 1 ? "set" : "sets"}`;

  // Two tabs can run these operations at the same moment. Every operation reads
  // the session, works out the change, and writes it with the plan revision it
  // read: the store refuses the write (code SESSION_CONFLICT) if another tab wrote
  // in between, before anything is changed. The operation then simply reads again
  // and redoes its work on the newer data, so a stale copy never overwrites.
  const MAX_CONFLICT_RETRIES = 5;
  async function retryOnConflict(operation) {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        if (error.code !== SESSION_CONFLICT || attempt >= MAX_CONFLICT_RETRIES) throw error;
      }
    }
  }

  // The options of a session write: the next plan (or null to remove it), the
  // timer change, and the revision the work was based on.
  const commit = (session, plan, timer) => ({
    meta: { plan: plan === null ? null : bumpPlan(plan), timer },
    expectRev: session.plan.rev,
  });

  // The running timer, only if the set it belongs to is still in the workout.
  // A timer whose set was deleted, by any route, simply stops existing.
  function validTimer(value, sets) {
    if (value === null || typeof value !== "object") return null;
    const { setId, startedAt, endsAt } = value;
    if (typeof setId !== "string" || !Number.isFinite(startedAt) || !Number.isFinite(endsAt) || endsAt < startedAt) return null;
    const set = sets.find((candidate) => candidate.id === setId);
    // A set marked as a warm-up after it was checked keeps the timer it started; a warm-up never starts one.
    return set === undefined ? null : { setId, startedAt, endsAt };
  }

  // Everything the session functions need, read once. Planned rows whose exercise
  // no longer exists (after an import, say) are dropped here, never reported.
  async function readSession() {
    const status = await getStatus();
    const details = status.kind === "none"
      ? { workout: null, entries: [], sets: [] }
      : splitDetails(await store.getWorkoutWithDetails(status.workout.id));
    let exercises = await store.listExercises();
    const stored = normalizePlan(await store.getWorkoutPlan());
    const prune = () => pruneOrphans(stored, new Set(exercises.map((exercise) => exercise.id)), details.entries.map((entry) => entry.exerciseId));
    let plan = prune();
    if (plan !== stored) { // never drop a row on the word of a list kept in memory: another tab may just have added the exercise
      exercises = await store.listExercises({ fresh: true });
      plan = prune();
    }
    const storedTimer = await store.getRunningTimer();
    const timer = validTimer(storedTimer, details.sets);
    return {
      status, ...details, exercises, plan, timer,
      planWasPruned: plan !== stored,
      timerWasInvalid: storedTimer !== null && timer === null,
    };
  }

  function requireNotStale(status) {
    if (status.kind === "stale") throw new Error("Finish, continue or discard the unfinished workout first");
  }

  // The exercises whose first row is unchecked: only such a row takes its ghost from
  // the last session, so only these need history read.
  function firstRowUnchecked(session) {
    const entryOf = new Map(session.entries.map((entry) => [entry.exerciseId, entry.id]));
    const ids = [];
    for (const exerciseId of new Set(session.plan.rows.map((row) => row.exerciseId))) {
      const firstPlanned = Math.min(...session.plan.rows.filter((row) => row.exerciseId === exerciseId).map((row) => row.order));
      // Warm-ups never give a working row its ghost, so only working sets decide whether history is needed.
      const loggedOrders = session.sets
        .filter((set) => set.entryId === entryOf.get(exerciseId) && !isWarmupSet(set)).map((set) => set.order);
      if (loggedOrders.length === 0 || firstPlanned < Math.min(...loggedOrders)) ids.push(exerciseId);
    }
    return ids;
  }

  // exerciseId -> pick(sets, exerciseId) for the sets of that exercise's last session, for
  // the given exercises. The last session is the newest workout, other than the current
  // one, for which pick returns something other than null. Like findRecentExercises it
  // looks through at most RECENT_WORKOUTS workouts, newest first, one read each, and
  // stops as soon as every exercise has one. Reads only; nothing is written.
  async function lastSession(exerciseIds, currentWorkoutId, pick) {
    const found = new Map();
    const wanted = new Set(exerciseIds);
    if (wanted.size === 0) return found;
    const workouts = (await store.listWorkouts()).filter((workout) => workout.id !== currentWorkoutId).slice(0, RECENT_WORKOUTS);
    const READ_AT_ONCE = 6; // asked for together: one after another, a workout each, made every tap wait
    let batch = [];
    for (let i = 0; i < workouts.length; i += 1) {
      if (i % READ_AT_ONCE === 0) batch = await Promise.all(workouts.slice(i, i + READ_AT_ONCE).map(({ id }) => store.getWorkoutWithDetails(id)));
      const details = batch[i % READ_AT_ONCE];
      if (details === null) continue;
      const setsOf = new Map();
      for (const entry of details.entries) {
        if (!wanted.has(entry.exerciseId) || found.has(entry.exerciseId)) continue;
        setsOf.set(entry.exerciseId, [...(setsOf.get(entry.exerciseId) ?? []), ...entry.sets]);
      }
      for (const [exerciseId, sets] of setsOf) {
        const picked = pick(sets, exerciseId);
        if (picked !== null) found.set(exerciseId, picked); // only warm-ups, say: look further back
      }
      if (found.size === wanted.size) break;
    }
    return found;
  }

  // Which of the given exercises a new row logs as a time: like the exercise's last row in this session, else like its last
  // session, else what the exercise is (isTimedByDefault).
  async function timedAmong(session, exerciseIds) {
    const kinds = new Map();
    for (const id of exerciseIds) {
      const entry = session.entries.find((candidate) => candidate.exerciseId === id);
      const rows = [
        ...session.plan.rows.filter((row) => row.exerciseId === id).map((row) => ({ order: row.order, timed: isTimedRow(row) })),
        ...session.sets.filter((set) => entry !== undefined && set.entryId === entry.id).map((set) => ({ order: set.order, timed: isTimedSet(set) })),
      ].sort((a, b) => a.order - b.order);
      if (rows.length > 0) kinds.set(id, rows.at(-1).timed);
    }
    const before = await lastSession(exerciseIds.filter((id) => !kinds.has(id)), session.workout?.id ?? null, (sets) => {
      const working = sets.filter((set) => !isWarmupSet(set));
      return working.length === 0 ? null : working.filter(isTimedSet).length * 2 > working.length; // most of them
    });
    const exerciseOf = new Map(session.exercises.map((exercise) => [exercise.id, exercise]));
    return new Set(exerciseIds.filter((id) => kinds.get(id) ?? before.get(id) ?? isTimedByDefault(exerciseOf.get(id))));
  }

  // The blocks of the Log tab for a session, ghosts included. `onlyExerciseId` limits the
  // history read to one exercise (checkSet needs no other).
  async function blocksOf(session, at, onlyExerciseId = null) {
    const needed = firstRowUnchecked(session).filter((id) => onlyExerciseId === null || id === onlyExerciseId);
    // The first unchecked working row decides whether the last session's best is one with reps or one with a time.
    const firstOf = (id) => {
      const rows = session.plan.rows.filter((row) => row.exerciseId === id).sort((a, b) => a.order - b.order);
      return rows.find((row) => !isWarmupSet(row)) ?? rows[0];
    };
    const lastBest = await lastSession(needed, session.workout === null ? null : session.workout.id,
      (sets, id) => (isTimedRow(firstOf(id)) ? heaviestTimedSet(sets) : heaviestSet(sets)));
    for (const id of needed) {
      const row = firstOf(id);
      if (lastBest.has(id) || !isTimedRow(row) || !isUsuallyUnweighted(session.exercises.find((exercise) => exercise.id === id))) continue;
      lastBest.set(id, { reps: "", time: "", weight: "0", unit: row.unit });
    }
    return buildExerciseBlocks({
      entries: session.entries, sets: session.sets, plan: session.plan, names: new Map(session.exercises.map((exercise) => [exercise.id, exercise.name])),
      timer: session.timer, nowMs: at, lastBest,
      defaults: new Map(session.exercises.map((exercise) => [exercise.id, exercise.defaultRestSeconds])),
    });
  }

  // What the Log tab shows: the exercises of the session with their rows (logged
  // sets and planned rows) and the running timer. The time is read from the
  // clock here and again on every tick; nothing is counted down.
  async function getSession() {
    const session = await readSession();
    if (session.timerWasInvalid || session.planWasPruned) {
      // Tidy up what was dropped. A conflict just means another tab did it first.
      await store.setWorkoutMeta(
        { plan: bumpPlan(session.plan), timer: session.timerWasInvalid ? null : undefined },
        { expectRev: session.plan.rev },
      ).catch(() => {});
    }
    const marked = ambiguousCustomIds(session.exercises);
    const at = nowMs();
    const name = session.workout === null ? session.plan.name : session.workout.name; // the open workout's, else the pending one
    const note = (session.workout === null ? session.plan.note : session.workout.notes) || undefined;
    const blocks = await blocksOf(session, at);
    const earlier = await store.latestEntryNotes(blocks.map((block) => block.exerciseId), session.workout?.id ?? null);
    return {
      ...(note === undefined ? {} : { note }),
      status: session.status,
      workout: session.status.kind === "none" ? null : await detailWithNames(session.status.workout.id),
      blocks: blocks.map((block) => ({
        ...block,
        markCustom: marked.has(block.exerciseId),
        ...noteFor(session.exercises.find((exercise) => exercise.id === block.exerciseId)),
        ...(earlier.has(block.exerciseId) ? { lastNote: earlier.get(block.exerciseId) } : {}),
      })),
      timer: session.timer,
      nowMs: at,
      plannedCount: session.plan.rows.length,
      loggedCount: session.sets.length, // every checked set: Finish and Discard care about all of them
      workingCount: workingSetCount(session.sets), // what the "N sets" line shows
      ...(name === undefined ? {} : { name }), // absent when unnamed
    };
  }

  // Adds an unchecked row for an exercise (adding the exercise to the session if
  // needed). The row is stored blank: what it would copy (the row above, or the last
  // session) is its ghost, worked out every time it is shown and never stored (see
  // ghostFor in src/domain/workout-plan.js). Nothing is stored in the sets store,
  // and no workout is started: that happens when a row is checked.
  async function addSet(exerciseId) {
    if (typeof exerciseId !== "string" || exerciseId === "") throw new Error("exerciseId must be a non-empty string");
    return retryOnConflict(async () => {
      const session = await readSession();
      if (!session.exercises.some((exercise) => exercise.id === exerciseId)) {
        throw new Error(`exerciseId: no exercise with id "${exerciseId}"`);
      }
      requireNotStale(session.status);
      const row = blankRow(session, exerciseId, await store.getPreferredUnit(), await timedAmong(session, [exerciseId]));
      const { meta, expectRev } = commit(session, addRow(session.plan, row));
      await store.setWorkoutMeta(meta, { expectRev });
      return row;
    });
  }
  function blankRow(session, exerciseId, unit, timed) {
    const entry = session.entries.find((candidate) => candidate.exerciseId === exerciseId);
    const logged = entry === undefined ? [] : session.sets.filter((set) => set.entryId === entry.id);
    return {
      id: crypto.randomUUID(),
      exerciseId,
      order: nextRowOrder(session.plan, exerciseId, logged),
      reps: "",
      weight: "",
      unit, // a blank weight takes the app's kg/lb when typed
      restSeconds: null, // null = the default rest; a value is this set's own
      isWarmup: false,
      ...(timed.has(exerciseId) ? { time: "" } : {}),
    };
  }

  // Add round: one blank row, as addSet's, for every exercise of a superset, in one write.
  async function addRound(group) {
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const members = [...supersetsNow(session)].filter(([, own]) => own === group).map(([id]) => id);
      if (members.length === 0) throw new Error(NO_SUPERSET);
      const unit = await store.getPreferredUnit();
      const timed = await timedAmong(session, members);
      const rows = members.map((id) => blankRow(session, id, unit, timed));
      const { meta, expectRev } = commit(session, rows.reduce(addRow, session.plan));
      await store.setWorkoutMeta(meta, { expectRev });
      return rows;
    });
  }

  // ---- supersets (src/domain/superset.js): which exercises of the session belong together. Sets are never touched. ----

  const NO_SUPERSET = "That superset is no longer in the workout";
  // Map exerciseId -> group id, for the exercises that are in one now, in the order shown.
  const supersetsNow = (session) => supersetsShown(displayedExerciseIds(session.entries, session.plan), session.entries, session.plan);

  // Writes the order `ids` and the group of every exercise: on its entry when it has one, else on the plan. One write.
  async function saveSupersets(session, ids, groups, rests) {
    const placed = orderEntriesLike(session.entries, ids);
    const entries = placed.map((entry) => ({ ...entry, supersetGroup: groups.get(entry.exerciseId) ?? null }));
    const { supersets: _, supersetRests: __, ...bare } = session.plan;
    let plan = { ...bare, exercises: ids, ...(rests === undefined ? {} : { supersetRests: rests }) };
    for (const id of ids) if (groups.has(id) && !entries.some((entry) => entry.exerciseId === id)) plan = setPlanSuperset(plan, id, groups.get(id));
    const options = commit(session, plan);
    const changed = session.entries.some((entry, i) => entry.order !== entries[i].order || entry.supersetGroup !== entries[i].supersetGroup);
    if (changed) await store.saveWorkoutWithDetails(session.workout, entries, session.sets, options);
    else await store.setWorkoutMeta(options.meta, { expectRev: options.expectRev });
  }

  // Makes `members` one superset: a new one, or, with `group`, that one with exactly these exercises. They are brought
  // together where the first of them stands. One that was in another superset leaves it; a superset with fewer than two
  // exercises is none, so an empty or one-item list splits `group` up. Resolves what undoSuperset takes; its `now` is the
  // superset's group, or null when it was split up.
  async function setSuperset(members, { group = null } = {}) {
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const ids = displayedExerciseIds(session.entries, session.plan);
      const before = supersetsNow(session);
      if (group !== null && ![...before.values()].includes(group)) throw new Error(NO_SUPERSET);
      if (new Set(members).size !== members.length || !members.every((id) => ids.includes(id))) throw new Error("That exercise is not in the current workout");
      if (group === null && members.length < 2) throw new Error("A superset needs at least two exercises");
      const own = group ?? crypto.randomUUID();
      const wanted = new Map([...before].filter(([, other]) => other !== own));
      for (const id of members) wanted.set(id, own);
      let next = ids;
      for (const one of new Set(wanted.values())) next = gathered(next, next.filter((id) => wanted.get(id) === one));
      const after = supersetGroups(next, (id) => wanted.get(id));
      await saveSupersets(session, next, after, session.plan.supersetRests);
      return { workoutId: session.workout?.id ?? null, ids, groups: before, rests: session.plan.supersetRests, now: [...after.values()].includes(own) ? own : null };
    });
  }

  // Undo of setSuperset: the order, the supersets and their rests from before it. An exercise added since stays, last; one
  // that has gone since stays gone. Refused when that workout is no longer the open one.
  async function undoSuperset(undo) {
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      if (undo.workoutId !== null && undo.workoutId !== (session.workout?.id ?? null)) throw new Error("That workout is no longer open, so this can't be undone");
      const now = displayedExerciseIds(session.entries, session.plan);
      const ids = [...undo.ids.filter((id) => now.includes(id)), ...now.filter((id) => !undo.ids.includes(id))];
      await saveSupersets(session, ids, supersetGroups(ids, (id) => undo.groups.get(id)), undo.rests);
      return true;
    });
  }

  // The rest after each round of a superset, from the next round that is finished on. The exercises' own usual rests stay
  // as they are.
  async function setRoundRest(group, seconds) {
    const rest = requireRest(seconds);
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      if (![...supersetsNow(session).values()].includes(group)) throw new Error(NO_SUPERSET);
      const { meta, expectRev } = commit(session, { ...session.plan, supersetRests: { ...session.plan.supersetRests, [group]: rest } });
      await store.setWorkoutMeta(meta, { expectRev });
      return rest;
    });
  }

  // Saves what was typed into an unchecked row. Not validated here: blank is
  // allowed until the row is checked.
  async function updatePlannedSet(rowId, fields) {
    return retryOnConflict(async () => {
      const session = await readSession();
      const plan = updateRow(session.plan, rowId, {
        ...("reps" in fields ? { reps: fields.reps } : {}),
        ...("time" in fields ? { time: fields.time } : {}),
        ...("weight" in fields ? { weight: fields.weight } : {}),
        ...("unit" in fields ? { unit: fields.unit } : {}),
      });
      const { meta, expectRev } = commit(session, plan);
      await store.setWorkoutMeta(meta, { expectRev });
      return plan.rows.find((row) => row.id === rowId);
    });
  }

  // Turns the unchecked rows of an exercise into rows logged as a time (true) or as reps (false). Checked sets stay as they
  // are. Nothing else is stored: the next session follows the sets that were checked (timedAmong).
  async function setTimed(exerciseId, timed) {
    if (typeof timed !== "boolean") throw new Error("timed must be true or false");
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const rows = session.plan.rows.filter((row) => row.exerciseId === exerciseId);
      if (rows.length === 0) throw new Error("That exercise has no unchecked sets");
      const { meta, expectRev } = commit(session, rows.reduce((plan, row) => updateRow(plan, row.id, { timed }), session.plan));
      await store.setWorkoutMeta(meta, { expectRev });
      return timed;
    });
  }

  // Marks a set, checked or not, as a warm-up (true) or a working set (false): only the flag changes. A
  // checked set keeps its id, order, reps, weight, rest and completedAt, and the running timer is not
  // touched (even when it belongs to this set). Planned rows live in the plan, checked sets in the workout.
  async function setWarmup(setId, isWarmup) {
    if (typeof isWarmup !== "boolean") throw new Error("isWarmup must be true or false");
    return retryOnConflict(async () => {
      const session = await readSession();
      if (session.plan.rows.some((row) => row.id === setId)) {
        const { meta, expectRev } = commit(session, updateRow(session.plan, setId, { isWarmup }));
        await store.setWorkoutMeta(meta, { expectRev });
        return isWarmup;
      }
      const set = session.sets.find((candidate) => candidate.id === setId);
      if (session.status.kind === "none" || set === undefined) throw new Error("That set is not in the current workout");
      requireNotStale(session.status);
      const sets = session.sets.map((candidate) => (candidate.id === setId ? createWorkSet({ ...set, isWarmup }) : candidate));
      await store.saveWorkoutWithDetails(session.workout, session.entries, sets, commit(session, session.plan)); // timer undefined: untouched
      return isWarmup;
    });
  }

  // Checks a planned row: it becomes a real set, logged now, and its rest timer
  // starts (a warm-up set neither starts nor stops a timer). The rule for when a
  // row can be checked: reps must be a whole number from 1 to MAX_REPS and weight
  // a number from 0 to MAX_WEIGHT_KG, both present (typed, or else taken from the
  // row's ghost: an untouched row with a ghost can be checked; blank with no ghost is
  // refused and bodyweight is an explicit 0), in kg or lb. A weight taken from the
  // ghost is stored in the number and unit it was entered in, never converted.
  // A row logged as a time needs a time (1 second to 24 hours) instead of reps, and becomes a timed set.
  // Anything else leaves the row unchecked. The set, the removal of the row and the
  // timer are written in ONE transaction.
  // In a superset the timer starts once every exercise has done its set of the round, in whichever order; until then a
  // check ends a rest that was still running. That rest is the superset's (roundRest), and is written into the set.
  // `shownGhost` is the ghost the screen showed (omit it when nothing was shown, as in
  // tests): if the ghost worked out now differs in a field it would fill in (another
  // tab changed the row above, say), the check is refused and nothing is stored.
  async function checkSet(rowId, fields = {}, { shownGhost } = {}) {
    if (Object.keys(fields).length > 0) {
      await updatePlannedSet(rowId, fields); // keep what was typed even if the check is refused
    }
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const row = session.plan.rows.find((candidate) => candidate.id === rowId);
      if (row === undefined) throw new Error("That set is not planned (it may already be checked)");

      const at = nowMs();
      const blocks = await blocksOf(session, at, row.exerciseId);
      const own = blocks.find((block) => block.exerciseId === row.exerciseId);
      const { ghost } = own.rows.find((candidate) => candidate.id === rowId);
      const superset = own.superset === undefined ? null : blocks.filter((block) => block.superset === own.superset);
      const roundOpen = superset !== null && leavesRoundOpen(superset, rowId);
      const timed = isTimedRow(row);
      const timeFromGhost = timed && row.time.trim() === "" && ghost !== null && ghost.time !== "";
      const repsFromGhost = row.reps.trim() === "" && ghost !== null && ghost.reps !== "";
      const weightFromGhost = row.weight.trim() === "" && ghost !== null && ghost.weight !== "";
      if (shownGhost !== undefined) {
        // Only the fields the ghost fills in are compared, in their stored form.
        const used = (candidate) => {
          if (candidate === null) return null;
          const reps = row.reps.trim() === "" ? candidate.reps : "";
          const time = timed && row.time.trim() === "" ? candidate.time ?? "" : "";
          const weight = row.weight.trim() === "" ? candidate.weight : "";
          return reps === "" && time === "" && weight === "" ? null : { reps, time, weight, unit: weight === "" ? "" : candidate.unit };
        };
        if (!sameGhost(used(shownGhost), used(ghost))) throw new Error("The suggestion changed. Check again.");
      }
      const amount = timed ? { durationSeconds: parseSeconds(timeFromGhost ? ghost.time : row.time) }
        : { reps: parseWholeNumber(repsFromGhost ? ghost.reps : row.reps, "reps") };
      const weightValue = parseDecimal(weightFromGhost ? ghost.weight : row.weight, "weight");
      const weightUnit = weightFromGhost ? ghost.unit : row.unit;
      const timestamp = new Date(at).toISOString();

      let { workout, entries } = session;
      if (workout === null) workout = createWorkout({ now: timestamp, name: session.plan.name, notes: session.plan.note }); // undefined = none
      let entry = entries.find((candidate) => candidate.exerciseId === row.exerciseId);
      if (entry === undefined) {
        entry = createWorkoutEntry({ workoutId: workout.id, exerciseId: row.exerciseId, order: nextOrder(entries), notes: session.plan.notes?.[row.exerciseId], supersetGroup: session.plan.supersets?.[row.exerciseId] });
        // The entries of this workout take the order the exercises are SHOWN in (displayedExerciseIds), so the
        // order survives Finish, when the plan is gone: an exercise with an entry that is not in
        // plan.exercises is shown first, in its entry order, then plan.exercises in its order. Only `order`
        // changes, and only for this workout's entries (a finished workout is never read here).
        entries = orderEntriesLike([...entries, entry], displayedExerciseIds([...entries, entry], session.plan));
        entry = entries.find((candidate) => candidate.exerciseId === row.exerciseId);
      }
      // The rest: this set's own, else the exercise's default, else 3:00. It is written
      // into the set, which keeps the rest it was logged with whatever happens to the default.
      const exercise = session.exercises.find((candidate) => candidate.id === row.exerciseId);
      const restSeconds = superset !== null && !row.isWarmup && !roundOpen ? own.roundRest
        : row.restSeconds ?? exercise.defaultRestSeconds ?? DEFAULT_REST_SECONDS;
      const set = createWorkSet({
        id: row.id,
        entryId: entry.id,
        order: row.order,
        ...amount,
        weightValue,
        weightUnit,
        isWarmup: row.isWarmup,
        restSeconds,
        completedAt: timestamp,
        rir: row.rir, // only a row that was unchecked from a set with a RIR has one
      });
      const logged = entries.map((candidate) => candidate.exerciseId);
      const timer = row.isWarmup ? undefined : roundOpen ? null : startTimer({ setId: set.id, nowMs: at, restSeconds });
      // the pending name, notes and superset have moved onto the workout and the entry: they leave the plan in the same transaction
      const noted = setPlanExerciseNote(setPlanNote(withoutName(removeRow(session.plan, row.id, logged)), ""), row.exerciseId, "");
      const left = setPlanSuperset(noted, row.exerciseId, null);
      await store.saveWorkoutWithDetails(workout, entries, [...session.sets, set], commit(session, left, timer));
      return set;
    });
  }

  // The plan once it has to hold what `entry`, which is going, held for its exercise.
  const fromEntry = (plan, entry) => setPlanSuperset(
    entry.notes ? setPlanExerciseNote(plan, entry.exerciseId, entry.notes) : plan, entry.exerciseId, entry.supersetGroup ?? null,
  );

  // Unchecks a logged set of the current workout: the set is deleted and the row
  // is planned again with the same values, rest and RIR (reps and weight come back as
  // the same numbers; the text is written in the plain form, so "62,5" returns
  // as 62.5). If it owned the running timer the timer stops, and no other set
  // takes it over. One transaction.
  async function uncheckSet(setId) {
    return retryOnConflict(async () => {
      const session = await readSession();
      const set = session.sets.find((candidate) => candidate.id === setId);
      if (session.status.kind === "none" || set === undefined) throw new Error("That set is not in the current workout");
      requireNotStale(session.status);
      // A planned row cannot hold an RPE, a set type or a time beside reps (all from imports), so unchecking would lose
      // them: refused, nothing changes.
      const timed = isTimedSet(set);
      if ((set.durationSeconds !== undefined && !timed) || set.rpe !== undefined || set.setType !== undefined) {
        throw new Error("This set has an RPE, a set type or a time beside its reps that unchecking would lose. Delete it, or change it in History instead.");
      }
      const entry = session.entries.find((candidate) => candidate.id === set.entryId);
      // Unchecking the entry's last set removes the entry: its note and superset go back to the plan in the same transaction.
      const lastOfEntry = session.sets.filter((candidate) => candidate.entryId === set.entryId).length === 1;
      const added = addRow(session.plan, {
        id: set.id,
        exerciseId: entry.exerciseId,
        order: set.order,
        ...(timed ? { reps: "", time: String(set.durationSeconds) } : { reps: String(set.reps) }),
        weight: String(set.weightValue),
        unit: set.weightUnit,
        restSeconds: set.restSeconds,
        isWarmup: set.isWarmup,
        ...(set.rir === undefined ? {} : { rir: set.rir }),
      });
      const plan = lastOfEntry ? fromEntry(added, entry) : added;
      await store.deleteSet(setId, commit(session, plan, session.timer !== null && session.timer.setId === setId ? null : undefined));
      return plan.rows.find((row) => row.id === setId);
    });
  }

  // Changes the reps and/or weight of a CHECKED set of the current workout, in place: the
  // same id, order, rest, warm-up flag and completedAt; the set stays checked and the
  // running timer is not touched. The values are read as strictly as checkSet reads them
  // (blank reps or weight is refused: "reps is required", "weight is required"; 0 reps,
  // negatives, fractions of a rep and anything over the limits are refused by createWorkSet),
  // so an edit can never make a set with no reps, except that blank reps on a set with a duration leave it a
  // timed set with none. A refused edit changes nothing. The
  // weight keeps the unit it was entered in (fields.unit is ignored). It never goes
  // through uncheckSet or deleteSet: the whole workout is written back with the same
  // entries and sets, so saveWorkoutWithDetails deletes nothing.
  // fields.rir, when given, sets the RIR: "" or null removes it (absent), otherwise a whole number 0 to RIR_MAX
  // (as a number or its text). Left out, the RIR stays as it is. An rpe is never touched.
  // fields.time, the seconds as text, changes the length of a timed set, and of no other.
  async function editSet(setId, fields = {}) {
    return retryOnConflict(async () => {
      const session = await readSession();
      const set = session.sets.find((candidate) => candidate.id === setId);
      if (session.status.kind === "none" || set === undefined) throw new Error("That set is not in the current workout");
      requireNotStale(session.status);
      // A set with a duration has no reps when the reps are given blank (a timed set); any other set needs them.
      const noReps = "reps" in fields && set.durationSeconds !== undefined && String(fields.reps ?? "").trim() === "";
      if ("time" in fields && !isTimedSet(set)) throw new Error("This set has reps, not a time");
      const edited = createWorkSet({
        ...set,
        durationSeconds: "time" in fields ? parseSeconds(fields.time) : set.durationSeconds,
        reps: noReps ? undefined : "reps" in fields ? parseWholeNumber(fields.reps, "reps") : set.reps,
        weightValue: "weight" in fields ? parseDecimal(fields.weight, "weight") : set.weightValue,
        rir: "rir" in fields ? parseRir(fields.rir) : set.rir,
      });
      const sets = session.sets.map((candidate) => (candidate.id === setId ? edited : candidate));
      await store.saveWorkoutWithDetails(session.workout, session.entries, sets, commit(session, session.plan)); // timer undefined: untouched
      return edited;
    });
  }

  // The session's note: on the open workout's record, or, before the first set is checked, on the plan. Blank
  // removes it. Entries, sets, planned rows and the timer are not changed.
  async function setWorkoutNote(text) {
    const note = noteFromText(text); // too long throws before anything is read or written
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      if (session.workout !== null) {
        await store.saveWorkoutWithDetails({ ...session.workout, notes: note }, session.entries, session.sets, commit(session, session.plan));
        return note;
      }
      if (session.plan.exercises.length === 0) throw new Error("Add an exercise before writing a note");
      const { meta, expectRev } = commit(session, setPlanNote(session.plan, note));
      await store.setWorkoutMeta(meta, { expectRev });
      return note;
    });
  }

  // One exercise's note in this session: on its entry, or, while it has no checked set, on the plan.
  async function setExerciseNote(exerciseId, text) {
    const note = noteFromText(text);
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const entry = session.entries.find((candidate) => candidate.exerciseId === exerciseId);
      if (entry !== undefined) {
        const entries = session.entries.map((candidate) => (candidate.id === entry.id ? { ...entry, notes: note } : candidate));
        await store.saveWorkoutWithDetails(session.workout, entries, session.sets, commit(session, session.plan));
        return note;
      }
      if (!session.plan.exercises.includes(exerciseId)) throw new Error("That exercise is not in the current workout");
      const { meta, expectRev } = commit(session, setPlanExerciseNote(session.plan, exerciseId, note));
      await store.setWorkoutMeta(meta, { expectRev });
      return note;
    });
  }

  // Names the session: the open workout's record, or, before the first set is checked (no workout yet), the plan.
  // Blank removes the name (the key is left absent). Entries, sets, planned rows and the timer are not changed.
  async function renameWorkout(text) {
    const name = workoutNameFromText(text); // a bad name throws before anything is read or written
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      if (session.workout !== null) {
        const workout = { ...withoutName(session.workout), ...(name === undefined ? {} : { name }) };
        await store.saveWorkoutWithDetails(workout, session.entries, session.sets, commit(session, session.plan)); // timer untouched
        return name;
      }
      if (session.plan.exercises.length === 0) throw new Error("Add an exercise before naming the workout");
      const plan = { ...withoutName(session.plan), ...(name === undefined ? {} : { name }) };
      const { meta, expectRev } = commit(session, plan);
      await store.setWorkoutMeta(meta, { expectRev });
      return name;
    });
  }

  const ORDER_CHANGED = "The order changed. Check again.";
  const requireDirection = (direction) => {
    if (direction !== "up" && direction !== "down") throw new Error('direction must be "up" or "down"');
    return direction === "up" ? -1 : 1;
  };

  // The blocks as shown, without ghosts (only the order matters, so no history is read).
  const orderBlocks = (session) => buildExerciseBlocks({
    entries: session.entries, sets: session.sets, plan: session.plan, names: new Map(session.exercises.map((exercise) => [exercise.id, exercise.name])),
    timer: session.timer, nowMs: nowMs(),
  });

  // Moves a set (checked or unchecked) one place up or down among its exercise's rows, as shown: it
  // trades `order` with the neighbouring row, whether that is checked or not. `neighborId` is the id of the
  // row the screen showed there; if it is not the neighbour now (another tab reordered) the move is refused
  // with nothing stored. Only `order` changes: ids, completedAt, rest, warm-up flags, the timer and every
  // other field stay as they are. One write: checked sets and the plan commit together (saveWorkoutWithDetails
  // writes sets and meta in one transaction), or, if only unchecked rows move, the plan alone.
  async function moveSet(setId, direction, neighborId) {
    const step = requireDirection(direction);
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const rows = orderBlocks(session).map((block) => block.rows).find((candidate) => candidate.some((row) => row.id === setId));
      if (rows === undefined) throw new Error("That set is not in the current workout");
      const from = rows.findIndex((row) => row.id === setId);
      const to = from + step;
      if (to < 0 || to >= rows.length) throw new Error("That set cannot move further");
      if (rows[to].id !== neighborId) throw new Error(ORDER_CHANGED);
      const orders = reorderedRowOrders(rows, from, to);
      const plan = applyRowOrders(session.plan, orders);
      const sets = session.sets.map((set) => (orders.has(set.id) ? { ...set, order: orders.get(set.id) } : set));
      const loggedChanged = session.sets.some((set, index) => set.order !== sets[index].order);
      const { meta, expectRev } = commit(session, plan);
      if (loggedChanged) await store.saveWorkoutWithDetails(session.workout, session.entries, sets, { meta, expectRev });
      else await store.setWorkoutMeta(meta, { expectRev });
      return orders;
    });
  }

  // Moves an exercise one place up or down among the exercises as shown. The whole shown order is written
  // to plan.exercises, and the entries of this workout take that order (orderEntriesLike), so it survives
  // Finish. `neighborExerciseId` is checked like moveSet's neighborId. Only `order` of entries and the plan's
  // list change; no entry or set is created, deleted or otherwise edited.
  async function moveExercise(exerciseId, direction, neighborExerciseId) {
    const step = requireDirection(direction);
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const ids = displayedExerciseIds(session.entries, session.plan);
      const from = ids.indexOf(exerciseId);
      if (from === -1) throw new Error("That exercise is not in the current workout");
      const to = from + step;
      if (to < 0 || to >= ids.length) throw new Error("That exercise cannot move further");
      if (ids[to] !== neighborExerciseId) throw new Error(ORDER_CHANGED);
      const next = swapped(ids, from, to);
      const entries = orderEntriesLike(session.entries, next);
      const entriesChanged = session.entries.some((entry, index) => entry.order !== entries[index].order);
      const { meta, expectRev } = commit(session, { ...session.plan, exercises: next });
      if (entriesChanged) await store.saveWorkoutWithDetails(session.workout, entries, session.sets, { meta, expectRev });
      else await store.setWorkoutMeta(meta, { expectRev });
      return next;
    });
  }

  // The same exercises or rows, once each, in another sequence? If not, another tab changed them.
  const sameMembers = (ids, wanted) => Array.isArray(wanted) && wanted.length === ids.length
    && new Set(wanted).size === ids.length && ids.every((id) => wanted.includes(id));

  // Puts an exercise's sets (checked or not) in the sequence `ids`, which lists every one of them, as dragged into
  // place. Like moveSet only `order` changes, in one write, and a list that no longer fits is refused.
  async function reorderSets(exerciseId, ids) {
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const block = orderBlocks(session).find((candidate) => candidate.exerciseId === exerciseId);
      if (block === undefined) throw new Error("That exercise is not in the current workout");
      if (!sameMembers(block.rows.map((row) => row.id), ids)) throw new Error(ORDER_CHANGED);
      const orders = rowOrdersFor(block.rows, ids);
      const sets = session.sets.map((set) => (orders.has(set.id) ? { ...set, order: orders.get(set.id) } : set));
      const options = commit(session, applyRowOrders(session.plan, orders));
      if (session.sets.some((set, index) => set.order !== sets[index].order)) await store.saveWorkoutWithDetails(session.workout, session.entries, sets, options);
      else await store.setWorkoutMeta(options.meta, { expectRev: options.expectRev });
      return orders;
    });
  }

  // Puts the exercises in the sequence `ids`, which lists every one of them. What is written is what moveExercise writes.
  async function reorderExercises(ids) {
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      if (!sameMembers(displayedExerciseIds(session.entries, session.plan), ids)) throw new Error(ORDER_CHANGED);
      const entries = orderEntriesLike(session.entries, ids);
      const options = commit(session, { ...session.plan, exercises: [...ids] });
      if (session.entries.some((entry, index) => entry.order !== entries[index].order)) await store.saveWorkoutWithDetails(session.workout, entries, session.sets, options);
      else await store.setWorkoutMeta(options.meta, { expectRev: options.expectRev });
      return ids;
    });
  }

  // Sets the rest of ONE set. An unchecked row just takes it. A set that is
  // resting has its end recomputed from its start time, and ends at once if the
  // new rest is not longer than the time already elapsed. A done set keeps the
  // rest it was logged with.
  async function setRest(setId, seconds) {
    const rest = requireRest(seconds);
    return retryOnConflict(async () => {
      const session = await readSession();
      if (session.plan.rows.some((row) => row.id === setId)) {
        const { meta, expectRev } = commit(session, updateRow(session.plan, setId, { restSeconds: rest }));
        await store.setWorkoutMeta(meta, { expectRev });
        return rest;
      }
      const set = session.sets.find((candidate) => candidate.id === setId);
      if (session.status.kind === "none" || set === undefined) throw new Error("That set is not in the current workout");
      const at = nowMs();
      if (session.timer === null || session.timer.setId !== setId || !isRunning(session.timer, at)) {
        throw new Error("A completed set keeps the rest it was logged with. Uncheck it to change it.");
      }
      const sets = session.sets.map((candidate) => (candidate.id === setId ? { ...set, restSeconds: rest } : candidate));
      // a null timer (the new rest is not longer than the elapsed time) ends it
      await store.saveWorkoutWithDetails(session.workout, session.entries, sets, commit(session, session.plan, rescheduleTimer(session.timer, rest, at)));
      return rest;
    });
  }

  // Update Rest Timers: sets the exercise's default rest and gives every UNCHECKED
  // set of that exercise in this workout that rest, in one transaction. Checked sets
  // keep the rest they were logged with, and a running timer is not touched.
  async function updateRestTimers(exerciseId, seconds) {
    const rest = requireRest(seconds);
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const exercise = session.exercises.find((candidate) => candidate.id === exerciseId);
      if (exercise === undefined) throw new Error(`exerciseId: no exercise with id "${exerciseId}"`);
      let updated = 0;
      const rows = session.plan.rows.map((row) => {
        if (row.exerciseId !== exerciseId) return row;
        updated += 1;
        return { ...row, restSeconds: rest };
      });
      await store.saveExercise({ ...exercise, defaultRestSeconds: rest }, commit(session, { ...session.plan, rows }));
      return { defaultRestSeconds: rest, updatedSets: updated };
    });
  }

  // Forgets every planned set and the running timer.
  async function clearPlan() {
    await store.setWorkoutMeta({ plan: null, timer: null });
  }

  // Adds a set to the current workout, starting a workout if there is none.
  // reps and weight may be typed text or numbers; text is parsed strictly, so
  // blank input is an error and never becomes 0. Bodyweight is an explicit 0.
  // The workout, entry and set are saved in ONE transaction.
  async function logSet({ exerciseId, reps, weight, weightUnit }) {
    const repsValue = typeof reps === "string" ? parseWholeNumber(reps, "reps") : reps;
    const weightValue = typeof weight === "string" ? parseDecimal(weight, "weight") : weight;

    const status = await getStatus();
    if (status.kind === "stale") {
      throw new Error("Finish, continue or discard the unfinished workout first");
    }
    const timestamp = nowIso();

    let workout;
    let entries = [];
    let sets = [];
    if (status.kind === "active") {
      ({ workout, entries, sets } = splitDetails(await store.getWorkoutWithDetails(status.workout.id)));
    } else {
      workout = createWorkout({ now: timestamp });
    }

    let entry = entries.find((candidate) => candidate.exerciseId === exerciseId);
    if (entry === undefined) {
      entry = createWorkoutEntry({ workoutId: workout.id, exerciseId, order: nextOrder(entries) });
      entries = [...entries, entry];
    }
    const set = createWorkSet({
      entryId: entry.id,
      order: nextOrder(sets.filter((candidate) => candidate.entryId === entry.id)),
      reps: repsValue,
      weightValue,
      weightUnit,
      completedAt: timestamp,
    });
    await store.saveWorkoutWithDetails(workout, entries, [...sets, set]);
    return set;
  }

  // Ends the current workout. A workout with no sets is refused (discard it).
  // A stale workout ends at its last activity, not "now", so a forgotten
  // workout does not show a duration of days. Otherwise it ends now.
  // Unchecked (planned) sets are not part of the workout: if there are any, the
  // caller must pass removeUnchecked: true after the user confirmed, and they are
  // removed together with the running timer in the same transaction.
  async function finishWorkout({ removeUnchecked = false } = {}) {
    const saved = await retryOnConflict(async () => {
      const session = await readSession();
      const { status, workout, entries, sets, plan } = session;
      if (status.kind === "none") throw new Error("There is no unfinished workout to finish");
      if (sets.length === 0) throw new Error("This workout has no sets; discard it instead");
      if (plan.rows.length > 0 && removeUnchecked !== true) {
        throw new Error(`${formatPlanned(plan.rows.length)} would be removed; confirm to finish`);
      }
      const lastActivity = sets.reduce(
        (latest, set) => (set.completedAt !== null && set.completedAt > latest ? set.completedAt : latest),
        workout.startedAt,
      );
      const current = nowIso();
      const endedAt = status.kind === "stale" ? lastActivity : (current > workout.startedAt ? current : workout.startedAt);
      // An exercise with nothing checked has no entry: a superset it leaves with one exercise is none.
      return store.saveWorkoutWithDetails({ ...workout, endedAt }, cleanEntryGroups(entries), sets, {
        meta: { plan: null, timer: null },
        expectRev: plan.rev,
      });
    });
    try {
      await store.setContinuedWorkoutId(null);
    } catch {
      // Safe to ignore: the workout is already saved as finished, and a leftover id only matches an unfinished workout.
    }
    return saved.workout;
  }

  // The user chose to keep logging into a stale workout.
  async function continueWorkout() {
    const status = await getStatus();
    if (status.kind !== "stale") throw new Error("There is no unfinished workout to continue");
    await store.setContinuedWorkoutId(status.workout.id);
    return getStatus();
  }

  // Throws away the unfinished workout and everything logged in it.
  async function discardWorkout() {
    await retryOnConflict(async () => {
      const session = await readSession();
      if (session.status.kind === "none") throw new Error("There is no unfinished workout to discard");
      await store.discardWorkout(session.status.workout.id, {
        meta: { plan: null, timer: null },
        expectRev: session.plan.rev,
      });
    });
    try {
      await store.setContinuedWorkoutId(null);
    } catch {
      // Safe to ignore: the workout is already gone, and a leftover id only matches a workout with the same id.
    }
    return true;
  }

  // What a delete is about to take away, as it is stored now: everything restoreDeleted needs to put it back. Kept in
  // memory by the screen for as long as it offers Undo, never stored.
  function deletedPart(session, exerciseId, gone) {
    return {
      workoutId: session.workout?.id ?? null,
      exerciseId,
      index: displayedExerciseIds(session.entries, session.plan).indexOf(exerciseId),
      entry: session.entries.find((entry) => entry.exerciseId === exerciseId) ?? null,
      sets: session.sets.filter(gone),
      rows: session.plan.rows.filter(gone),
      timer: session.timer !== null && session.sets.some((set) => set.id === session.timer.setId && gone(set)) ? session.timer : null,
      exerciseNote: session.plan.notes?.[exerciseId], // of an exercise with no checked set
      superset: session.plan.supersets?.[exerciseId], // the same
      name: session.plan.name, // the pending name and note leave the plan with its last exercise
      note: session.plan.note,
    };
  }

  // Deletes a planned set, or a set of the current workout (and with it the
  // running timer, if that set owns it). A set from any other workout is refused.
  const deleteSet = async (setId) => (await takeSet(setId)).done;
  // The same, returning what restoreDeleted takes to put it back.
  const deleteSetForUndo = async (setId) => (await takeSet(setId)).undo;
  async function takeSet(setId) {
    return retryOnConflict(async () => {
      const session = await readSession();
      const gone = (candidate) => candidate.id === setId;
      const row = session.plan.rows.find(gone);
      if (row !== undefined) {
        const logged = session.entries.map((entry) => entry.exerciseId);
        const { meta, expectRev } = commit(session, removeRow(session.plan, setId, logged));
        await store.setWorkoutMeta(meta, { expectRev });
        return { done: true, undo: deletedPart(session, row.exerciseId, gone) };
      }
      const set = session.sets.find((candidate) => candidate.id === setId);
      if (session.status.kind === "none" || set === undefined) throw new Error("That set is not in the current workout");
      const ownCount = session.sets.filter((candidate) => candidate.entryId === set.entryId).length;
      const loggedAfter = session.entries
        .filter((entry) => entry.id !== set.entryId || ownCount > 1)
        .map((entry) => entry.exerciseId);
      const entry = session.entries.find((candidate) => candidate.id === set.entryId);
      const removed = removeRow(session.plan, setId, loggedAfter); // drops an exercise that has nothing left
      // Planned rows keep the exercise on screen after its entry goes: the note and superset move back to the plan.
      const plan = ownCount === 1 && removed.exercises.includes(entry.exerciseId) ? fromEntry(removed, entry) : removed;
      const done = await store.deleteSet(setId, commit(
        session,
        plan,
        session.timer !== null && session.timer.setId === setId ? null : undefined,
      ));
      return { done, undo: deletedPart(session, entry.exerciseId, gone) };
    });
  }

  // Deletes a whole exercise from the New tab: its planned rows and, in the current workout, its logged sets and
  // its entry (and the running timer, if one of those sets owns it). One transaction, so either all of it goes or
  // nothing does. The workout stays open even if nothing is left in it, as after deleting its last set.
  const removeExercise = async (exerciseId) => {
    await removeExerciseForUndo(exerciseId);
    return true;
  };
  // The same, returning what restoreDeleted takes to put it back.
  async function removeExerciseForUndo(exerciseId) {
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const entry = session.entries.find((candidate) => candidate.exerciseId === exerciseId);
      const planned = session.plan.exercises.includes(exerciseId) || session.plan.rows.some((row) => row.exerciseId === exerciseId);
      if (entry === undefined && !planned) throw new Error("That exercise is not in the current workout");
      const undo = deletedPart(session, exerciseId, (item) => item.exerciseId === exerciseId || (entry !== undefined && item.entryId === entry.id));
      const plan = removeExerciseFromPlan(session.plan, exerciseId);
      if (entry === undefined) {
        const { meta, expectRev } = commit(session, plan);
        await store.setWorkoutMeta(meta, { expectRev });
        return undo;
      }
      const sets = session.sets.filter((set) => set.entryId !== entry.id);
      const entries = session.entries.filter((candidate) => candidate.id !== entry.id);
      const ownsTimer = session.timer !== null && !sets.some((set) => set.id === session.timer.setId);
      await store.saveWorkoutWithDetails(session.workout, entries, sets, commit(session, plan, ownsTimer ? null : undefined));
      return undo;
    });
  }

  // Undo: puts back what deleteSetForUndo or removeExerciseForUndo took away, exactly as it was stored (ids, times, RIR,
  // rest, notes), in one transaction. The exercise goes back to its place if it had left the list. A set keeps its place
  // among the others unless a new one has taken it, then it goes last. The rest timer goes on if it would still be running
  // and no other has started. Refused, with nothing written, when that workout is no longer the open one, when the set
  // is already back, or when the exercise has left the library.
  async function restoreDeleted(undo) {
    return retryOnConflict(async () => {
      const session = await readSession();
      requireNotStale(session.status);
      const { exerciseId } = undo;
      const openId = session.workout?.id ?? null;
      if (undo.workoutId !== null && undo.workoutId !== openId) throw new Error("That workout is no longer open, so this can't be put back");
      if (!session.exercises.some((exercise) => exercise.id === exerciseId)) throw new Error("That exercise is no longer in the library");
      const present = new Set([...session.sets, ...session.plan.rows].map((item) => item.id));
      if ([...undo.sets, ...undo.rows].some((item) => present.has(item.id))) throw new Error("That set is already back");

      const shown = displayedExerciseIds(session.entries, session.plan);
      const ids = shown.includes(exerciseId) ? shown : [...shown.slice(0, undo.index), exerciseId, ...shown.slice(undo.index)];
      const entryNow = session.entries.find((entry) => entry.exerciseId === exerciseId);
      const entry = entryNow ?? (undo.sets.length > 0 ? undo.entry : undefined);
      const taken = new Set([
        ...session.sets.filter((set) => set.entryId === entryNow?.id), ...session.plan.rows.filter((row) => row.exerciseId === exerciseId),
      ].map((item) => item.order));
      const placed = (item) => {
        const order = taken.has(item.order) ? Math.max(...taken) + 1 : item.order;
        taken.add(order);
        return { ...item, order };
      };
      const sets = undo.sets.map((set) => ({ ...placed(set), entryId: entry.id }));
      let plan = shown.length === 0 && openId === null ? { ...session.plan, name: undo.name, note: undo.note } : session.plan;
      if (ids !== shown) plan = { ...plan, exercises: ids };
      for (const row of undo.rows) plan = addRow(plan, placed(row));
      // The exercise's note is on its entry when it has one, else in the plan: what is written there now wins.
      const pending = plan.notes?.[exerciseId];
      if (entry === undefined && pending === undefined && undo.exerciseNote !== undefined) plan = setPlanExerciseNote(plan, exerciseId, undo.exerciseNote);
      if (entry !== undefined && entryNow === undefined && pending !== undefined) plan = setPlanExerciseNote(plan, exerciseId, "");
      // An exercise that had left the list comes back to its superset; one still shown keeps the superset it is in now.
      const group = (shown.includes(exerciseId) ? plan.supersets?.[exerciseId] : undo.entry?.supersetGroup ?? undo.superset) ?? null;
      if (entryNow === undefined) plan = setPlanSuperset(plan, exerciseId, entry === undefined ? group : null);
      const timer = undo.timer !== null && session.timer === null && isRunning(undo.timer, nowMs()) ? undo.timer : undefined;
      const options = commit(session, plan, timer);
      if (entry === undefined) {
        await store.setWorkoutMeta(options.meta, { expectRev: options.expectRev });
        return true;
      }
      const restored = entryNow === undefined ? { ...entry, notes: pending ?? entry.notes, supersetGroup: group } : entryNow;
      const entries = orderEntriesLike(entryNow === undefined ? [...session.entries, restored] : session.entries, ids);
      await store.saveWorkoutWithDetails(session.workout, entries, [...session.sets, ...sets], options);
      return true;
    });
  }

  // Reps, weight and unit of the last set logged for this exercise in the
  // current workout, or null.
  async function suggestNextSet(exerciseId) {
    const status = await getStatus();
    if (status.kind !== "active") return null;
    const { entries, sets } = splitDetails(await store.getWorkoutWithDetails(status.workout.id));
    const entry = entries.find((candidate) => candidate.exerciseId === exerciseId);
    if (entry === undefined) return null;
    const own = sets.filter((set) => set.entryId === entry.id && !isWarmupSet(set) && set.reps !== undefined); // a timed set suggests no reps
    if (own.length === 0) return null;
    const last = own.reduce((best, set) => (set.order > best.order ? set : best));
    return { reps: last.reps, weightValue: last.weightValue, weightUnit: last.weightUnit };
  }

  // Creates a custom exercise. Names must be unique, ignoring case; a taken name throws with code NAME_TAKEN, and
  // hiddenExerciseId when it is one of the user's hidden exercises (requireFreeName).
  async function addCustomExercise({ name, primaryMuscles, secondaryMuscles, equipmentTags, notes, secondaryWeights, cardio }) {
    // Cardio is marked the way the catalog marks it (isCardio): no muscle credit, and timed until logged otherwise.
    const baseMovementId = cardio === true ? "cardio" : undefined;
    const exercise = createExercise({ name, primaryMuscles, secondaryMuscles, equipmentTags, notes, isCustom: true, secondaryWeights, baseMovementId });
    requireFreeName(await store.listExercises(), exercise.name);
    return store.saveExercise(exercise);
  }

  // The user's own exercises that are hidden, alphabetical by name (for the Settings list).
  async function listHiddenCustomExercises() {
    return (await store.listExercises()).filter((exercise) => exercise.isCustom === true && exercise.retired === true);
  }

  // The default exercises' groups and other names (src/catalog/exercise-info.js), loaded the first time they are needed.
  // If the file cannot be loaded the search still works, by name only and without groups.
  let infoLoad = null;
  const exerciseInfo = () => (infoLoad ??= import("../catalog/exercise-info.js").then((module) => module.EXERCISE_INFO).catch(() => {
    infoLoad = null;
    return {};
  }));

  // filters: { muscle, equipment } (ids, or null for any). Retired exercises are not offered; they still resolve in history.
  async function findExercises(query, filters) {
    const [exercises, info] = await Promise.all([store.listExercises(), exerciseInfo()]);
    return searchExercises(exercises, query, filters, info);
  }

  // The same search for the picker: one row per kind of exercise, with the variation logged last first (groupExercises).
  // lastUsed: what findLastUsed returned (the Map or its promise), so the picker reads the history once per opening and not on every key press.
  // exercises: what readExercises returned, for the same reason: reading 1,500 records on every key press made typing lag.
  async function findExerciseGroups(query, filters, lastUsed, read = store.listExercises()) {
    const [exercises, info, used] = await Promise.all([read, exerciseInfo(), lastUsed]);
    return groupExercises(exercises, query, filters, info, used);
  }

  // Map of exercise id -> when it was last logged, for findExerciseGroups.
  const findLastUsed = () => store.listLastUsed();

  // The exercises used most recently, most recent first, at most `limit` (default RECENT_LIMIT), derived from
  // saved sets only (planned rows live in meta and are never read here). Matched by exercise id. Retired
  // exercises and ids that no longer exist are skipped and do not use up a place. It reads workouts newest
  // first, one at a time, and stops as soon as it has enough. It also looks through at most `maxWorkouts`
  // (default RECENT_WORKOUTS) workouts, so a history that uses few distinct exercises cannot make it read
  // everything: an exercise last used longer ago than that is not "recent".
  async function findRecentExercises(limit = RECENT_LIMIT, maxWorkouts = RECENT_WORKOUTS) {
    if (!Number.isInteger(limit) || limit < 1) throw new Error("limit must be a whole number of at least 1");
    if (!Number.isInteger(maxWorkouts) || maxWorkouts < 1) throw new Error("maxWorkouts must be a whole number of at least 1");
    const usable = new Map((await store.listExercises()).filter((exercise) => exercise.retired !== true).map((exercise) => [exercise.id, exercise]));
    const found = [];
    const seen = new Set();
    for (const workout of (await store.listWorkouts()).slice(0, maxWorkouts)) {
      if (found.length >= limit) break;
      const details = await store.getWorkoutWithDetails(workout.id);
      if (details === null) continue;
      for (const id of exerciseIdsByRecency(details.entries)) {
        if (found.length >= limit) break;
        if (seen.has(id)) continue;
        seen.add(id);
        if (usable.has(id)) found.push(usable.get(id));
      }
    }
    return found;
  }

  // Finished workouts, newest first, with entry and set counts.
  // Every workout as stored (the feedback note counts them, src/domain/feedback-ask.js).
  const listWorkouts = () => store.listWorkouts();

  async function getHistory() {
    return (await store.listWorkoutSummaries()).filter((workout) => workout.endedAt !== null);
  }

  // This month's days, with the ones a finished workout started on (src/domain/month-days.js), and a date in that month.
  async function getMonth() {
    const now = nowDate();
    const [workouts, goal, weeksOff] = await Promise.all([store.listWorkouts(), store.getStreakGoal(), store.getWeeksOff()]);
    return { ...monthDays(workouts, now), date: now.toISOString(), streak: weeklyStreak(workouts, goal, now, weeksOff), unmet: unmetWeeks(workouts, goal, now, weeksOff) };
  }

  // Deletes a FINISHED workout with its entries and sets, in one transaction.
  // An unfinished workout is refused (that is what Discard is for), and so is
  // an unknown id. Checking and deleting are two transactions, which is safe
  // because a finished workout never becomes unfinished again.
  async function deleteFinishedWorkout(id) {
    const workout = await store.getWorkout(id); // an empty or non-string id is refused here
    if (workout === null) throw new Error("There is no workout with that id");
    if (workout.endedAt === null) {
      throw new Error("This workout is not finished; use Discard instead");
    }
    return store.deleteWorkout(id);
  }

  // Saves an edit of a FINISHED workout made in History (applyWorkoutEdit). `original` is the detail the edit started
  // from (getWorkoutDetail). One transaction, which refuses an unfinished workout, and one that changed since
  // `original` was read (code WORKOUT_CHANGED); a refused save writes nothing. Resolves { workout, entries, sets }.
  async function saveWorkoutEdit(original, draft) {
    const before = splitDetails(original);
    const { workout, entries, sets } = applyWorkoutEdit(before, draft, { now: nowDate() });
    return store.saveWorkoutWithDetails(workout, entries, sets, { expectFinished: before });
  }

  // Saves a FINISHED workout as a template (exercises in order, working sets counted; see templateFromWorkout).
  // A workout with nothing countable, an unfinished one, or a bad name is refused and nothing is written.
  // Duplicate names are allowed.
  async function saveWorkoutAsTemplate(workoutId, name) {
    const workout = await store.getWorkoutWithDetails(workoutId);
    if (workout === null) throw new Error("There is no workout with that id");
    return store.saveTemplate(templateFromWorkout(workout, { name }));
  }

  // Same id and exercises, new name (checked by the template name rule).
  async function renameTemplate(id, name) {
    const template = await store.getTemplate(id);
    if (template === null) throw new Error("That template no longer exists");
    return store.saveTemplate({ ...template, name });
  }

  // Puts a template's exercises into the session as blank unchecked rows (planFromTemplate). Refused, with
  // nothing written, while anything is running or planned: a workout (active or stale), or unchecked rows.
  async function startFromTemplate(templateId) {
    const template = await store.getTemplate(templateId);
    if (template === null) throw new Error("That template no longer exists");
    return retryOnConflict(async () => {
      const session = await readSession();
      if (session.status.kind === "stale") {
        throw new Error('An unfinished workout is waiting on the New tab. Use "Finish" or "Discard" on it before starting from a template.');
      }
      if (session.status.kind === "active") {
        throw new Error('A workout is already running. Use "Finish workout" or "Discard workout" on the New tab before starting from a template.');
      }
      if (session.plan.rows.length > 0 || session.plan.exercises.length > 0) {
        throw new Error(
          'Sets are already planned on the New tab. Delete them there, or check one and then use '
          + '"Finish workout" or "Discard workout", before starting from a template.',
        );
      }
      const known = new Set(session.exercises.map((exercise) => exercise.id));
      if (template.exercises.some(({ exerciseId }) => !known.has(exerciseId))) {
        throw new Error(`The template "${template.name}" lists an exercise that is no longer in the library`);
      }
      // The workout takes the template's name (template names pass the same name rule); it can be changed or cleared.
      const plan = {
        ...planFromTemplate(session.plan, template, {
          unit: await store.getPreferredUnit(), newId: () => crypto.randomUUID(),
          timed: await timedAmong(session, template.exercises.map(({ exerciseId }) => exerciseId)),
        }),
        name: template.name,
      };
      const { meta, expectRev } = commit(session, plan);
      await store.setWorkoutMeta(meta, { expectRev });
      return template;
    });
  }

  // What the Body tab shows (src/domain/body-status.js): the weighted sets per muscle over the last WINDOW_DAYS days,
  // and which muscles had none over the last NEGLECTED_WEEKS weeks. Read only. Sets are placed by their own
  // completedAt, so a workout is loaded when it can hold a set in the longer window: it has no endedAt (still
  // unfinished, of any age, as a stale workout can be continued), or it ended inside the window, or its endedAt is
  // unreadable. A finish sets endedAt at or after every set in the workout. The window ends 1 ms after now, so a set
  // logged this instant counts. Several reads, not one transaction: a set logged between them may show in one
  // window and not the other, which a redraw puts right. It also returns `details`, a MuscleDetail per displayed
  // muscle for the tap-to-inspect panel (src/domain/muscle-detail.js), made from the same reads, each with a `topSet` for
  // its Top set row (src/domain/top-set.js): workouts are loaded back to the longer of the 3 weeks and TOP_SET_DAYS.
  async function getMuscleStatus() {
    const nowAt = nowDate().getTime();
    const end = nowAt + 1;
    const longerStart = nowAt - NEGLECTED_WEEKS * 7 * DAY_MS;
    const monthStart = nowAt - TOP_SET_DAYS * DAY_MS;
    const loadStart = Math.min(longerStart, monthStart);
    const details = [];
    for (const workout of await store.listWorkouts()) {
      const endedMs = workout.endedAt === null || workout.endedAt === undefined ? null : Date.parse(workout.endedAt);
      if (endedMs !== null && endedMs < loadStart) continue; // a NaN (unreadable) endedAt fails this test, so it is loaded
      const found = await store.getWorkoutWithDetails(workout.id);
      if (found !== null) details.push(found);
    }
    const exercises = await store.listExercises();
    // Default exercises marked count: false earn no credit; read from the bundled file, by id, at view time (loaded only here).
    const { EXERCISE_INFO } = await import("../catalog/exercise-info.js");
    const noCredit = Object.keys(EXERCISE_INFO).filter((id) => EXERCISE_INFO[id].count === false);
    const load = (start, stop, detail = false) => computeMuscleLoad({ workouts: details, exercises, window: { start, end: stop }, noCredit, detail });
    const recentStart = nowAt - WINDOW_DAYS * DAY_MS;
    const recent = load(recentStart, end, true);
    const longer = load(longerStart, end, true);
    // The window before the recent one, [now - 14 days, now - 7 days): it ends where the recent one starts, so no set counts twice.
    const previous = load(nowAt - 2 * WINDOW_DAYS * DAY_MS, recentStart);
    // The detail panel's numbers come from the same reads: no read per tap.
    const targets = await store.getMuscleTargets();
    const muscleDetails = buildMuscleDetails({ recent, previous, longer, exercises, now: nowAt, targets });
    // Each detail's topSet (the Top set row): the month load picks the exercise, the finished sets give its sessions (any age).
    const sets = await store.listFinishedSetRecords();
    const unit = await store.getPreferredUnit();
    const topSets = buildTopSets({ month: load(monthStart, end, true), sets, exercises, unit });
    // The graph's points for every exercise a muscle's panel can select, worked out once per exercise.
    const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
    const series = new Map();
    const seriesOf = (id) => {
      if (!series.has(id)) series.set(id, e1rmSeries({ sets, exercise: byId.get(id), unit, now: nowAt }));
      return series.get(id);
    };
    for (const [id, detail] of Object.entries(muscleDetails)) {
      detail.topSet = topSets[id];
      detail.unit = unit;
      const rows = [...detail.contributors.primary, ...detail.contributors.secondary, detail.topSet];
      detail.series = Object.fromEntries(rows.filter((row) => row.exerciseId !== null).map((row) => [row.exerciseId, seriesOf(row.exerciseId)]));
    }
    return { ...computeBodyStatus({ recent, longer, targets }), targets, details: muscleDetails };
  }

  // What the Body tab's Trends view shows (src/domain/trends.js), with each muscle's target. Read only. The finished
  // sets come in one read; an unfinished workout's sets are read too, so the last 7 days are the figure's.
  async function getTrends() {
    const sets = await store.listFinishedSetRecords();
    const openSets = [];
    for (const workout of await store.listWorkouts()) {
      if (workout.endedAt !== null && workout.endedAt !== undefined) continue;
      const found = await store.getWorkoutWithDetails(workout.id);
      for (const entry of found?.entries ?? []) {
        for (const set of entry.sets) openSets.push({ ...set, workoutId: workout.id, exerciseId: entry.exerciseId });
      }
    }
    const { EXERCISE_INFO } = await import("../catalog/exercise-info.js");
    const noCredit = Object.keys(EXERCISE_INFO).filter((id) => EXERCISE_INFO[id].count === false);
    const trends = buildTrends({ sets, openSets, exercises: await store.listExercises(), unit: await store.getPreferredUnit(), now: nowDate().getTime(), noCredit });
    return { ...trends, targets: await store.getMuscleTargets() };
  }

  // Everything the Exercises tab and an exercise's sheet are worked out from (src/domain/exercise-report.js), in one go,
  // so that opening an exercise reads nothing again. Read only.
  async function getExerciseHistory() {
    const [history, exercises, unit, rankings] = await Promise.all([store.listExerciseHistory(), store.listExercises(), store.getPreferredUnit(), store.getRankings()]);
    const names = new Map(exercises.map(({ id, name }) => [id, name]));
    const sets = history.sets.map((set) => ({ ...set, exerciseName: names.get(set.exerciseId) }));
    return { ...history, sets, exercises, unit, rankings, now: nowDate().getTime() };
  }

  // Personal records from the sets of finished workouts, in the preferred unit (src/domain/strength.js). Read only:
  // weights are converted for comparing, never written back. Separate reads, not one transaction.
  async function getRecords() {
    const without = new Set((await store.listExercises()).filter((exercise) => !keepsRecords(exercise)).map(({ id }) => id));
    const sets = (await store.listFinishedSetRecords()).filter(({ exerciseId }) => !without.has(exerciseId));
    const unit = await store.getPreferredUnit();
    const { history, ignored } = prHistory(sets, unit);
    const { records } = personalRecords(sets, unit);
    const times = timeHistory(sets);
    for (const { type, ...entry } of times) (records[entry.exerciseId] ??= {})[type] = entry; // later ones are longer
    return { unit, records, history: [...history, ...times], ignored };
  }

  // Whether a set just checked in the open workout is a new record (for its sound). Read only.
  async function isNewRecord(setId) {
    const { sets, entries, exercises } = await readSession();
    const set = sets.find((candidate) => candidate.id === setId);
    const entry = entries.find((candidate) => candidate.id === set?.entryId);
    if (entry === undefined || !keepsRecords(exercises.find((exercise) => exercise.id === entry.exerciseId))) return false;
    const exerciseOf = new Map(entries.map((one) => [one.id, one.exerciseId]));
    const open = sets.map((one) => ({ ...one, workoutId: entry.workoutId, exerciseId: exerciseOf.get(one.entryId) }));
    const finished = await store.listFinishedSetRecords();
    return beatsRecord(finished, open, setId, await store.getPreferredUnit());
  }

  return {
    isNewRecord,
    getStatus,
    getCurrent,
    getSession,
    addSet,
    updatePlannedSet,
    checkSet,
    setWarmup,
    setTimed,
    uncheckSet,
    editSet,
    renameWorkout,
    setWorkoutNote,
    setExerciseNote,
    moveSet,
    moveExercise,
    reorderSets,
    reorderExercises,
    addRound,
    setSuperset,
    undoSuperset,
    setRoundRest,
    setRest,
    updateRestTimers,
    clearPlan,
    logSet,
    finishWorkout,
    continueWorkout,
    discardWorkout,
    deleteSet,
    deleteSetForUndo,
    removeExercise,
    removeExerciseForUndo,
    restoreDeleted,
    suggestNextSet,
    addCustomExercise,
    // The user's own exercises (see store.js): remove deletes an unused one and hides a used one.
    getExerciseUsage: (id) => store.getExerciseUsage(id),
    removeCustomExercise: (id) => store.removeCustomExercise(id),
    updateCustomExercise: (id, fields) => store.updateCustomExercise(id, fields),
    restoreCustomExercise: (id) => store.restoreCustomExercise(id),
    listHiddenCustomExercises,
    findExercises,
    readExercises: () => store.listExercises(),
    findExerciseGroups,
    findLastUsed,
    findRecentExercises,
    getHistory,
    listWorkouts,
    getMonth,
    getMuscleStatus,
    getTrends,
    getRecords,
    getExerciseHistory,
    deleteFinishedWorkout,
    getWorkoutDetail: detailWithNames,
    saveWorkoutEdit,
    saveWorkoutAsTemplate,
    listTemplates: () => store.listTemplates(),
    renameTemplate,
    deleteTemplate: (id) => store.deleteTemplate(id),
    startFromTemplate,
    getPreferredUnit: () => store.getPreferredUnit(),
    setPreferredUnit: (unit) => store.setPreferredUnit(unit),
    setMuscleTarget: (muscle, range) => store.setMuscleTarget(muscle, range),
    getStreakGoal: async () => currentGoal(await store.getStreakGoal(), nowDate()), // days a week, as chosen
    setStreakGoal: async (days) => currentGoal(await store.setStreakGoal(days, nowDate()), nowDate()),
    setWeekOff: (week, off) => store.setWeekOff(week, off, nowDate()),
    getRankings: () => store.getRankings(), // the choices and details of the Rankings tab
    setRankings: (change) => store.setRankings(change),
    resetRanks: () => store.setRankings({ since: nowIso() }), // only sets done from now on count; nothing logged is changed
  };
}
