// Workout and exercise notes must survive every move between the session plan and the stored records.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryAdapter } from "../src/storage/memory-adapter.js";
import { createStore } from "../src/storage/store.js";
import { createLogger } from "../src/app/logger.js";
import { SEED_EXERCISES, SEED_VERSION } from "../src/domain/seed.js";
import { draftFromWorkout } from "../src/domain/workout-edit.js";

const BENCH = SEED_EXERCISES[0].id;
const CURL = "seed-dumbbell-curl";

async function setup() {
  const store = createStore(createMemoryAdapter());
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  let now = Date.parse("2026-12-01T10:00:00.000Z");
  const logger = createLogger(store, { now: () => new Date((now += 1000)) });
  const block = async (id) => (await logger.getSession()).blocks.find((candidate) => candidate.exerciseId === id);
  const check = async (row) => logger.checkSet(row.id, { reps: "5", weight: "50" });
  return { store, logger, block, check, later: (ms) => { now += ms; } };
}

test("notes written before the first checked set move onto the workout and the entry, and survive Finish", async () => {
  const { store, logger, block, check } = await setup();
  const row = await logger.addSet(BENCH);
  await logger.setWorkoutNote("  felt \n strong ");
  await logger.setExerciseNote(BENCH, "seat at 4");
  assert.equal((await logger.getSession()).note, "felt strong");
  assert.equal((await block(BENCH)).note, "seat at 4");
  await check(row);
  const plan = await store.getWorkoutPlan();
  assert.equal(plan.note, undefined);
  assert.equal(plan.notes, undefined);
  const { id } = await logger.finishWorkout();
  const saved = await store.getWorkoutWithDetails(id);
  assert.equal(saved.notes, "felt strong");
  assert.equal(saved.entries[0].notes, "seat at 4");
});

test("an exercise note is kept when its last checked set is unchecked, or deleted while planned rows remain", async () => {
  const { logger, block, check } = await setup();
  const first = await logger.addSet(BENCH);
  await check(first);
  await logger.setExerciseNote(BENCH, "slow negatives");
  await logger.uncheckSet(first.id);
  assert.equal((await block(BENCH)).note, "slow negatives");
  await check(first);
  assert.equal((await block(BENCH)).note, "slow negatives");
  await logger.addSet(BENCH);
  await logger.deleteSet(first.id);
  assert.equal((await block(BENCH)).note, "slow negatives");
});

test("the last note of an exercise comes from an earlier workout, never the current one", async () => {
  const { logger, block, check, later } = await setup();
  await check(await logger.addSet(BENCH));
  await logger.setExerciseNote(BENCH, "old");
  await logger.finishWorkout();
  later(86400000);
  await check(await logger.addSet(BENCH));
  await logger.setExerciseNote(BENCH, "new");
  assert.equal((await block(BENCH)).lastNote.text, "old");
  await logger.addSet(CURL);
  assert.equal((await block(CURL)).lastNote, undefined);
});

test("editing a finished workout keeps notes it was not asked to change, and changes or removes the ones it was", async () => {
  const { store, logger, check } = await setup();
  await check(await logger.addSet(BENCH));
  await logger.setWorkoutNote("keep me");
  await logger.setExerciseNote(BENCH, "me too");
  const { id } = await logger.finishWorkout();
  let detail = await logger.getWorkoutDetail(id);
  await logger.saveWorkoutEdit(detail, draftFromWorkout(detail));
  assert.equal((await store.getWorkout(id)).notes, "keep me");
  detail = await logger.getWorkoutDetail(id);
  const draft = draftFromWorkout(detail);
  draft.note = "";
  draft.entries[0].note = "changed";
  await logger.saveWorkoutEdit(detail, draft);
  const saved = await store.getWorkoutWithDetails(id);
  assert.equal(saved.notes, "");
  assert.equal(saved.entries[0].notes, "changed");
});

test("a note over the limit is refused and the stored one stays", async () => {
  const { logger, block } = await setup();
  await logger.addSet(BENCH);
  await logger.setExerciseNote(BENCH, "short");
  await assert.rejects(logger.setExerciseNote(BENCH, "x".repeat(501)), /at most 500/);
  assert.equal((await block(BENCH)).note, "short");
});
