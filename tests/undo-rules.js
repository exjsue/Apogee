// Undo after a delete on the New tab, and putting sets or exercises in a dragged order: nothing may be lost or changed
// on the way. Shared by Node (memory adapter) and the browser page (IndexedDB adapter), like reorder-rules.js.
//
// One database per rule: in the browser every createAdapter() opens the same test database, so a rule must
// call setup() only once.

import { createStore } from "../src/storage/store.js";
import { createLogger } from "../src/app/logger.js";
import { SEED_EXERCISES, SEED_VERSION } from "../src/domain/seed.js";
import { failAfter } from "./store-rules.js";

export const undoRules = [];
const rule = (name, run) => undoRules.push({ name, run });

const T0 = Date.parse("2026-12-23T10:00:00.000Z");
const BENCH = "seed-barbell-bench-press";
const SQUAT = "seed-barbell-squat";
const DEAD = "seed-conventional-deadlift";
const FIELDS = { reps: "8", weight: "100", unit: "kg" };

async function setup(ctx) {
  const adapter = ctx.createAdapter();
  const store = createStore(adapter);
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  const clock = { time: T0 };
  const make = (forStore = store) => createLogger(forStore, { now: () => new Date(clock.time) });
  return { adapter, store, clock, logger: make(), make };
}

// Everything stored about workouts; `rev` (which every write raises) is left out.
const snapshot = (adapter) => adapter.transaction(["workouts", "entries", "sets", "meta"], "readonly", async (tx) => {
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  const plan = (await tx.get("meta", "workoutPlan"))?.value ?? null;
  const { rev, rows = [], ...rest } = plan ?? {};
  return {
    workouts: (await tx.getAll("workouts")).sort(byId),
    entries: (await tx.getAll("entries")).sort(byId),
    sets: (await tx.getAll("sets")).sort(byId),
    plan: { ...rest, rows: [...rows].sort(byId) },
    timer: (await tx.get("meta", "runningTimer"))?.value ?? null,
  };
});

async function addRows(logger, exerciseId, count) {
  const ids = [];
  for (let i = 0; i < count; i += 1) ids.push((await logger.addSet(exerciseId)).id);
  return ids;
}
const block = async (logger, id) => (await logger.getSession()).blocks.find((candidate) => candidate.exerciseId === id);
const shown = async (logger) => (await logger.getSession()).blocks.map((candidate) => [candidate.exerciseId, candidate.rows.map((row) => row.id)]);

rule("undo: a deleted checked set comes back exactly as it was, with its RIR, time, place, note and running rest", async (ctx) => {
  const { assert } = ctx;
  const { adapter, logger, clock } = await setup(ctx);
  const [a, b] = await addRows(logger, BENCH, 3);
  await addRows(logger, SQUAT, 1);
  await logger.checkSet(a, FIELDS);
  await logger.setExerciseNote(BENCH, "slow");
  clock.time += 60_000;
  await logger.checkSet(b, FIELDS);
  await logger.editSet(b, { rir: 2 });
  const before = await snapshot(adapter);
  assert.ok(before.timer !== null, "a rest is running");
  clock.time += 3000;
  const undo = await logger.deleteSetForUndo(b);
  assert.equal((await logger.getSession()).timer, null);
  await logger.restoreDeleted(undo);
  assert.deepEqual(await snapshot(adapter), before);
});

rule("undo: the only checked set of an exercise takes its entry and note along, and both come back; so does an unchecked set with what was typed", async (ctx) => {
  const { assert } = ctx;
  const { adapter, logger } = await setup(ctx);
  await addRows(logger, SQUAT, 1);
  const [a, b] = await addRows(logger, BENCH, 2);
  await logger.checkSet(a, FIELDS);
  await logger.setExerciseNote(BENCH, "seat at 4");
  await logger.updatePlannedSet(b, { reps: "5", weight: "102.5", unit: "kg" });
  const before = await snapshot(adapter);
  for (const id of [a, b]) {
    const undo = await logger.deleteSetForUndo(id);
    assert.equal((await block(logger, BENCH)).note, "seat at 4", "the note is never lost while the exercise is there");
    await logger.restoreDeleted(undo);
    assert.deepEqual(await snapshot(adapter), before);
  }
});

rule("undo: a deleted exercise comes back in its place with every set, checked or not; before a workout has started its name and notes come back too", async (ctx) => {
  const { assert } = ctx;
  const { adapter, logger } = await setup(ctx);
  const [planned] = await addRows(logger, SQUAT, 1);
  await logger.renameWorkout("Legs");
  await logger.setWorkoutNote("easy day");
  await logger.setExerciseNote(SQUAT, "belt");
  const start = await snapshot(adapter);
  for (const take of [() => logger.removeExerciseForUndo(SQUAT), () => logger.deleteSetForUndo(planned)]) {
    const undo = await take();
    assert.deepEqual(await shown(logger), []);
    await logger.restoreDeleted(undo);
    assert.deepEqual(await snapshot(adapter), start);
  }
  const [a] = await addRows(logger, BENCH, 2);
  await addRows(logger, DEAD, 1);
  await logger.checkSet(a, FIELDS);
  await logger.setExerciseNote(BENCH, "pause");
  await logger.checkSet(planned, FIELDS);
  const order = await shown(logger);
  const { timer, ...before } = await snapshot(adapter);
  const undo = await logger.removeExerciseForUndo(BENCH);
  assert.deepEqual((await shown(logger)).map(([id]) => id), [SQUAT, DEAD]);
  await logger.restoreDeleted(undo);
  const { timer: after, ...now } = await snapshot(adapter);
  assert.deepEqual(now, before);
  assert.deepEqual(after, timer, "the squat's rest was not touched");
  assert.deepEqual(await shown(logger), order);
});

rule("undo: what was done since is kept: a new set, a newer rest, a note typed again; a rest that is over does not come back", async (ctx) => {
  const { assert } = ctx;
  const { logger, clock } = await setup(ctx);
  const [a, b] = await addRows(logger, BENCH, 2);
  await logger.checkSet(a, FIELDS);
  let undo = await logger.deleteSetForUndo(b);
  const [c] = await addRows(logger, BENCH, 1); // takes the place b had
  await logger.restoreDeleted(undo);
  assert.deepEqual((await block(logger, BENCH)).rows.map((row) => row.id), [a, c, b]);

  undo = await logger.deleteSetForUndo(a); // the entry goes; its note is written anew in the plan
  await logger.setExerciseNote(BENCH, "typed since");
  await logger.checkSet(c, FIELDS); // a new entry and a new rest
  const { timer } = await logger.getSession();
  await logger.restoreDeleted(undo);
  const session = await logger.getSession();
  assert.deepEqual(session.blocks[0].rows.map((row) => [row.id, row.kind]), [[a, "logged"], [c, "logged"], [b, "planned"]]);
  assert.equal(session.workout.entries.length, 1, "one entry for the exercise");
  assert.equal(session.blocks[0].note, "typed since");
  assert.deepEqual(session.timer, timer);

  undo = await logger.deleteSetForUndo(c);
  clock.time += 3_600_000;
  await logger.restoreDeleted(undo);
  assert.equal((await logger.getSession()).timer, null);
});

rule("undo: refused with nothing stored when it is already back, when that workout is finished, and when the write fails", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, logger, make } = await setup(ctx);
  const [a, b] = await addRows(logger, BENCH, 2);
  await logger.checkSet(a, FIELDS);
  await logger.checkSet(b, FIELDS);
  const undo = await logger.deleteSetForUndo(b);
  const gone = await snapshot(adapter);
  await assert.rejects(make(createStore(failAfter(adapter, { puts: 1 }))).restoreDeleted(undo), /injected failure/);
  assert.deepEqual(await snapshot(adapter), gone);
  await logger.restoreDeleted(undo);
  const back = await snapshot(adapter);
  await assert.rejects(logger.restoreDeleted(undo), /already back/);
  assert.deepEqual(await snapshot(adapter), back);
  const late = await logger.deleteSetForUndo(b);
  await logger.finishWorkout();
  const finished = await snapshot(adapter);
  await assert.rejects(logger.restoreDeleted(late), /no longer open/);
  assert.deepEqual(await snapshot(adapter), finished);
  assert.equal((await store.listWorkouts()).length, 1);
});

rule("drag: sets and exercises take the given order in one write, only `order` changes, and it is kept after Finish", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, logger } = await setup(ctx);
  const [a, b, c, d] = await addRows(logger, BENCH, 4);
  const [s] = await addRows(logger, SQUAT, 1);
  await addRows(logger, DEAD, 1);
  for (const id of [a, b, s]) await logger.checkSet(id, FIELDS);
  const before = await snapshot(adapter);
  await logger.reorderSets(BENCH, [d, b, c, a]);
  await logger.reorderExercises([DEAD, SQUAT, BENCH]);
  assert.deepEqual((await shown(logger)).map(([id]) => id), [DEAD, SQUAT, BENCH]);
  assert.deepEqual((await block(logger, BENCH)).rows.map((row) => row.id), [d, b, c, a]);
  const after = await snapshot(adapter);
  const plain = (records) => records.map(({ order, ...rest }) => rest);
  for (const key of ["sets", "entries"]) assert.deepEqual(plain(after[key]), plain(before[key]));
  assert.deepEqual(plain(after.plan.rows), plain(before.plan.rows));
  assert.deepEqual([after.workouts, after.timer], [before.workouts, before.timer]);
  await logger.finishWorkout({ removeUnchecked: true });
  const [workout] = await store.listWorkouts();
  const { entries } = await logger.getWorkoutDetail(workout.id);
  assert.deepEqual(entries.map((entry) => entry.exerciseId), [SQUAT, BENCH]);
  assert.deepEqual(entries[1].sets.map((set) => set.id), [b, a]);
});

rule("drag: an order that misses, repeats or adds something is refused with nothing stored", async (ctx) => {
  const { assert } = ctx;
  const { adapter, logger } = await setup(ctx);
  const [a, b] = await addRows(logger, BENCH, 2);
  await addRows(logger, SQUAT, 1);
  const before = await snapshot(adapter);
  for (const ids of [[a], [a, a], [a, b, "other"], [a, "other"], null]) await assert.rejects(logger.reorderSets(BENCH, ids), /order changed/);
  for (const ids of [[BENCH], [BENCH, DEAD], [BENCH, BENCH]]) await assert.rejects(logger.reorderExercises(ids), /order changed/);
  await assert.rejects(logger.reorderSets(DEAD, []), /not in the current workout/);
  assert.deepEqual(await snapshot(adapter), before);
});
