// Secondary-muscle weights: every secondary muscle of a default exercise counts 0.5, count: false exercises earn nothing,
// the per-muscle credit and its one rounding, custom exercises' stored weights (create, edit, backup) and the 0.5 that a
// missing weight means.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryAdapter } from "../src/storage/memory-adapter.js";
import { createStore } from "../src/storage/store.js";
import { createBackup } from "../src/backup/backup.js";
import { createLogger } from "../src/app/logger.js";
import { createExercise, SECONDARY_WEIGHT_STEPS } from "../src/domain/model.js";
import { computeMuscleLoad, roundToHalf, isCardio } from "../src/domain/muscle-load.js";
import { computeBodyStatus } from "../src/domain/body-status.js";
import { CATALOG } from "../src/catalog/catalog.js";
import { EXERCISE_INFO } from "../src/catalog/exercise-info.js";
import { catalogEntryToRecord } from "../src/domain/builtin.js";
import { SEED_EXERCISES, SEED_VERSION } from "../src/domain/seed.js";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-10-25T12:00:00.000Z");
const WINDOW = { start: NOW - 7 * DAY, end: NOW + 1 };
const at = (ms) => new Date(NOW - ms).toISOString();
const workout = (exerciseId, count, warmups = 0) => ({
  entries: [{ exerciseId, sets: [...Array(count).fill({ completedAt: at(DAY) }), ...Array(warmups).fill({ completedAt: at(DAY), isWarmup: true })] }],
});
const custom = (secondaryWeights) => createExercise({
  id: "my-press", name: "My press", primaryMuscles: ["chest"], secondaryMuscles: ["triceps", "front_delts"], isCustom: true, secondaryWeights,
});
const shown = (load) => computeBodyStatus({ recent: load, longer: load }).values;

test("weights: every secondary muscle of every default exercise (cardio aside) counts exactly 0.5 a set, even when its stored copy holds other numbers", () => {
  const defaults = [...CATALOG.map(catalogEntryToRecord), ...SEED_EXERCISES].filter((exercise) => !isCardio(exercise));
  assert.ok(defaults.length > 1400);
  for (const exercise of defaults) {
    const stored = { ...exercise, secondaryWeights: Object.fromEntries(exercise.secondaryMuscles.map((m) => [m, 1])) };
    const load = computeMuscleLoad({ workouts: [workout(exercise.id, 2)], exercises: [stored], window: WINDOW, detail: true });
    for (const muscle of exercise.secondaryMuscles) {
      assert.equal(load.muscles[muscle].weighted, 1, `${exercise.id} ${muscle}`);
      assert.deepEqual(load.breakdown[muscle].map((row) => [row.role, row.weighted]), [["secondary", 1]], `${exercise.id} ${muscle}`);
    }
  }
});

test("weights: a muscle's total is rounded once, at the end, to the nearest 0.5, never per set", () => {
  assert.equal(roundToHalf(0.75), 1);
  assert.equal(roundToHalf(0.25), 0.5);
  assert.equal(roundToHalf(1.25), 1.5);
  assert.equal(roundToHalf(1.5), 1.5);
  // 3 sets at 0.25: 0.75 exact, shown as 1 (rounding each set would give 0.5 * 3 = 1.5)
  const quarter = computeMuscleLoad({ workouts: [workout("my-press", 3)], exercises: [custom({ triceps: 0.25, front_delts: 0.5 })], window: WINDOW });
  assert.equal(quarter.muscles.triceps.weighted, 0.75);
  assert.equal(shown(quarter).triceps, 1);
  // 3 sets at 0.5: 1.5
  assert.equal(shown(quarter).front_delts, 1.5);
  assert.equal(shown(quarter).chest, 3);
});

test("weights: a custom exercise without stored weights counts 0.5 per secondary, and warm-ups never count", () => {
  const load = computeMuscleLoad({ workouts: [workout("my-press", 2, 3)], exercises: [custom(undefined)], window: WINDOW });
  assert.equal(load.muscles.triceps.weighted, 1);
  assert.equal(load.muscles.front_delts.weighted, 1);
  assert.equal(load.muscles.chest.weighted, 2);
  const weighted = computeMuscleLoad({ workouts: [workout("my-press", 2, 3)], exercises: [custom({ triceps: 0.75 })], window: WINDOW });
  assert.equal(weighted.muscles.triceps.weighted, 1.5);
  assert.equal(weighted.muscles.front_delts.weighted, 1, "a muscle left out of the stored weights still counts 0.5");
});

test("weights: the Body tab counts a stored seed's secondary muscles at 0.5 a set, and the stored seed is not rewritten", async () => {
  const store = createStore(createMemoryAdapter());
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  const before = await store.getExercise("seed-leg-press");
  const entry = { id: "e1", workoutId: "w1", exerciseId: "seed-leg-press", order: 0 };
  const sets = [0, 1, 2].map((order) => ({ id: `s${order}`, entryId: "e1", order, reps: 5, weightValue: 100, weightUnit: "kg", isWarmup: false, completedAt: at(DAY) }));
  await store.saveWorkoutWithDetails({ id: "w1", startedAt: at(DAY + 60000), endedAt: at(DAY - 60000) }, [entry], sets);
  const status = await createLogger(store, { now: () => new Date(NOW) }).getMuscleStatus();
  assert.deepEqual([status.values.quads, status.values.glutes, status.values.adductors], [3, 1.5, 1.5]);
  assert.deepEqual(await store.getExercise("seed-leg-press"), before);
});

test("weights: a count: false exercise earns no muscle credit in the load, the Body tab or its detail panel, and stays in History", async () => {
  const noCredit = Object.keys(EXERCISE_INFO).filter((id) => EXERCISE_INFO[id].count === false);
  assert.equal(noCredit.length, 119);
  for (const id of noCredit) {
    const entry = CATALOG.find((e) => e.id === id);
    assert.ok(entry !== undefined, `${id} is not a catalog entry`);
    const load = computeMuscleLoad({ workouts: [workout(id, 3)], exercises: [catalogEntryToRecord(entry)], window: WINDOW, noCredit, detail: true });
    assert.ok(Object.values(load.muscles).every((m) => m.weighted === 0 && m.primarySets === 0 && m.secondarySets === 0), id);
    assert.ok(Object.values(load.breakdown).every((rows) => rows.length === 0), id);
  }
  // a custom exercise is never matched by id, and the same exercise counts when noCredit does not list it
  const stretch = catalogEntryToRecord(CATALOG.find((e) => e.id === noCredit[0]));
  const muscle = stretch.primaryMuscles[0];
  assert.equal(computeMuscleLoad({ workouts: [workout(stretch.id, 2)], exercises: [{ ...stretch, isCustom: true }], window: WINDOW, noCredit }).muscles[muscle].weighted, 2);
  assert.equal(computeMuscleLoad({ workouts: [workout(stretch.id, 2)], exercises: [stretch], window: WINDOW }).muscles[muscle].weighted, 2);
  // through the logger, as the app reads it
  const store = createStore(createMemoryAdapter());
  await store.open();
  await store.saveExercise(stretch);
  const entry = { id: "e1", workoutId: "w1", exerciseId: stretch.id, order: 0 };
  const sets = [0, 1].map((order) => ({ id: `s${order}`, entryId: "e1", order, reps: 5, weightValue: 0, weightUnit: "kg", isWarmup: false, completedAt: at(DAY) }));
  await store.saveWorkoutWithDetails({ id: "w1", startedAt: at(DAY + 60000), endedAt: at(DAY - 60000) }, [entry], sets);
  const logger = createLogger(store, { now: () => new Date(NOW) });
  const status = await logger.getMuscleStatus();
  assert.ok(Object.values(status.values).every((value) => value === 0));
  assert.ok(Object.values(status.details).every((d) => d.contributors.primary.length === 0 && d.contributors.secondary.length === 0));
  assert.deepEqual((await logger.getHistory()).map((w) => [w.id, w.setCount]), [["w1", 2]]);
});

test("weights: createExercise refuses a weight that is not 0.25, 0.5, 0.75 or 1, a weight for a muscle that is not secondary, and weights on a default exercise", () => {
  for (const bad of [{ triceps: 0.3 }, { triceps: "0.5" }, { triceps: 0 }, { triceps: 1.25 }, { triceps: null }, [], "x"]) {
    assert.throws(() => custom(bad), /secondaryWeights/, JSON.stringify(bad));
  }
  assert.throws(() => custom({ chest: 0.5 }), /only name secondary muscles/);
  assert.throws(() => createExercise({ ...SEED_EXERCISES[0], secondaryWeights: { triceps: 0.5 } }), /only stored on a custom exercise/);
  assert.equal("secondaryWeights" in custom(undefined), false, "absent stays absent");
});

async function freshBackup() {
  const adapter = createMemoryAdapter();
  const store = createStore(adapter);
  await store.open();
  return { store, backup: createBackup(adapter), logger: createLogger(store, { now: () => new Date(NOW) }) };
}

test("weights: a backup carries a custom exercise's weights, and importing it gives the same record back", async () => {
  const first = await freshBackup();
  await first.store.saveExercise(custom({ triceps: 0.75, front_delts: 0.25 }));
  await first.store.saveExercise(createExercise({ id: "old", name: "Old", primaryMuscles: ["biceps"], secondaryMuscles: ["forearms"], isCustom: true }));
  const text = await first.backup.exportToText({ now: new Date(NOW) });
  const second = await freshBackup();
  await second.backup.importFromText(text, { confirmReplace: true });
  assert.deepEqual((await second.store.getExercise("my-press")).secondaryWeights, { triceps: 0.75, front_delts: 0.25 });
  assert.equal("secondaryWeights" in (await second.store.getExercise("old")), false);
  assert.equal(await second.backup.exportToText({ now: new Date(NOW) }), text);
});

test("weights: an old backup without weights imports (each secondary then counts 0.5), and a bad weight in a file is refused", async () => {
  const { store, backup } = await freshBackup();
  await store.saveExercise(custom({ triceps: 0.75 }));
  const doc = JSON.parse(await backup.exportToText({ now: new Date(NOW) }));
  const withWeights = (weights) => {
    const copy = structuredClone(doc);
    if (weights === undefined) delete copy.data.exercises[0].secondaryWeights;
    else copy.data.exercises[0].secondaryWeights = weights;
    return JSON.stringify(copy);
  };
  const target = await freshBackup();
  await target.backup.importFromText(withWeights(undefined), { confirmReplace: true });
  assert.equal("secondaryWeights" in (await target.store.getExercise("my-press")), false);
  for (const bad of [{ triceps: 0.3 }, { triceps: "0.75" }, { triceps: -1 }, { chest: 0.5 }, { triceps: 0.75, madeUp: 0.5 }, [0.5], null]) {
    await assert.rejects(target.backup.importFromText(withWeights(bad), { confirmReplace: true }), /secondaryWeights/, JSON.stringify(bad));
  }
  // a refused import leaves the data as it was
  assert.equal("secondaryWeights" in (await target.store.getExercise("my-press")), false);
});

test("weights: editing a custom exercise keeps its id and its history, sets the weights, and an edit without weights removes them", async () => {
  const { store, logger } = await freshBackup();
  const made = await logger.addCustomExercise({ name: "My press", primaryMuscles: ["chest"], secondaryMuscles: ["triceps"], equipmentTags: [], secondaryWeights: { triceps: 0.25 } });
  assert.deepEqual(made.secondaryWeights, { triceps: 0.25 });
  const entry = { id: "e1", workoutId: "w1", exerciseId: made.id, order: 0 };
  const set = { id: "s1", entryId: "e1", order: 0, reps: 5, weightValue: 50, weightUnit: "kg", isWarmup: false, completedAt: at(DAY) };
  await store.saveWorkoutWithDetails({ id: "w1", startedAt: at(DAY + 60000), endedAt: at(DAY - 60000) }, [entry], [set]);
  const edited = await logger.updateCustomExercise(made.id, { name: "My press", primaryMuscles: ["chest"], secondaryMuscles: ["triceps", "front_delts"], equipmentTags: [], secondaryWeights: { triceps: 1, front_delts: 0.75 } });
  assert.equal(edited.id, made.id);
  assert.deepEqual(edited.secondaryWeights, { triceps: 1, front_delts: 0.75 });
  assert.equal((await store.getWorkoutWithDetails("w1")).entries[0].exerciseId, made.id);
  const status = await logger.getMuscleStatus();
  assert.equal(status.values.triceps, 1);
  assert.equal(status.values.front_delts, 1, "0.75 rounds to 1");
  // a name-only edit through the old call shape (no weights) drops them, so every secondary counts 0.5 again
  const plain = await logger.updateCustomExercise(made.id, { name: "Renamed", primaryMuscles: ["chest"], secondaryMuscles: ["triceps"], equipmentTags: [] });
  assert.equal(plain.id, made.id);
  assert.equal("secondaryWeights" in plain, false);
  assert.equal((await logger.getMuscleStatus()).values.triceps, 0.5);
});
