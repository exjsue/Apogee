// Supersets: joining, splitting, reordering, checking and deleting must never lose or change a set, and the rest starts
// after a round. Shared by Node (memory adapter) and the browser page (IndexedDB adapter), like undo-rules.js.
//
// One database per rule: in the browser every createAdapter() opens the same test database, so a rule must
// call setup() only once.

import { createStore } from "../src/storage/store.js";
import { createLogger } from "../src/app/logger.js";
import { createBackup } from "../src/backup/backup.js";
import { createTemplate } from "../src/domain/model.js";
import { normalizePlan } from "../src/domain/workout-plan.js";
import { draftFromWorkout } from "../src/domain/workout-edit.js";
import { SEED_EXERCISES, SEED_VERSION } from "../src/domain/seed.js";
import { failAfter } from "./store-rules.js";

export const supersetRules = [];
const rule = (name, run) => supersetRules.push({ name, run });

const T0 = Date.parse("2026-12-23T10:00:00.000Z");
const BENCH = "seed-barbell-bench-press";
const SQUAT = "seed-barbell-squat";
const DEAD = "seed-conventional-deadlift";
const ROW = "seed-barbell-row";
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
// The exercises shown, those of one superset together: [["a", "b"], "c"].
async function shown(logger) {
  const units = [];
  let last;
  for (const { exerciseId, superset } of (await logger.getSession()).blocks) {
    if (superset !== undefined && superset === last) units.at(-1).push(exerciseId);
    else units.push(superset === undefined ? exerciseId : [exerciseId]);
    last = superset;
  }
  return units;
}
const groupOf = async (logger, id) => (await logger.getSession()).blocks.find((block) => block.exerciseId === id).superset;
const restNow = async (logger) => {
  const { timer } = await logger.getSession();
  return timer === null ? null : [timer.setId, (timer.endsAt - timer.startedAt) / 1000];
};

rule("superset: joining brings the exercises together and changes nothing else, checked or not; Undo puts everything back exactly", async (ctx) => {
  const { assert } = ctx;
  const { adapter, logger } = await setup(ctx);
  const [a] = await addRows(logger, BENCH, 2);
  await addRows(logger, SQUAT, 1);
  await addRows(logger, DEAD, 2);
  await addRows(logger, ROW, 1);
  await logger.checkSet(a, FIELDS);
  await logger.setExerciseNote(DEAD, "belt");
  const before = await snapshot(adapter);
  const undo = await logger.setSuperset([BENCH, DEAD]);
  assert.deepEqual(await shown(logger), [[BENCH, DEAD], SQUAT, ROW]);
  const joined = await snapshot(adapter);
  assert.deepEqual([joined.sets, joined.plan.rows, joined.timer, joined.workouts], [before.sets, before.plan.rows, before.timer, before.workouts]);
  assert.equal(joined.plan.notes[DEAD], "belt");

  const second = await logger.setSuperset([SQUAT, ROW]);
  assert.deepEqual(await shown(logger), [[BENCH, DEAD], [SQUAT, ROW]]);
  // An exercise taken from another superset leaves nothing behind there.
  const third = await logger.setSuperset([BENCH, DEAD, SQUAT], { group: await groupOf(logger, BENCH) });
  assert.deepEqual(await shown(logger), [[BENCH, DEAD, SQUAT], ROW]);
  await logger.undoSuperset(third);
  assert.deepEqual(await shown(logger), [[BENCH, DEAD], [SQUAT, ROW]]);
  await logger.undoSuperset(second);
  assert.deepEqual(await snapshot(adapter), joined);
  await logger.undoSuperset(undo);
  assert.deepEqual(await snapshot(adapter), before);
});

rule("superset: it stays through the first check, unchecking, deleting the only checked set, and a new order", async (ctx) => {
  const { assert } = ctx;
  const { adapter, logger } = await setup(ctx);
  const [a] = await addRows(logger, BENCH, 2);
  const [b] = await addRows(logger, SQUAT, 2);
  await addRows(logger, DEAD, 1);
  await logger.setSuperset([BENCH, SQUAT]);
  const group = await groupOf(logger, BENCH);
  const together = async (what) => {
    assert.deepEqual(await shown(logger), [[BENCH, SQUAT], DEAD], what);
    assert.equal(await groupOf(logger, SQUAT), group, what);
  };
  await logger.checkSet(b, FIELDS);
  await together("one exercise checked, the other only planned");
  await logger.checkSet(a, FIELDS);
  await together("both checked");
  const { entries, plan } = await snapshot(adapter);
  assert.deepEqual([entries.map((entry) => entry.supersetGroup), plan.supersets], [[group, group], undefined], "it is stored in one place");
  await logger.uncheckSet(b);
  await together("the only checked set unchecked");
  await logger.deleteSet(a);
  await together("the only checked set deleted, another planned");
  await logger.reorderExercises([DEAD, SQUAT, BENCH]);
  assert.deepEqual(await shown(logger), [DEAD, [SQUAT, BENCH]]);
});

rule("superset: the rest starts when every exercise has done its set of the round, in either order, and is the longest of theirs or the one chosen", async (ctx) => {
  const { assert } = ctx;
  const { store, logger, clock } = await setup(ctx);
  const a = await addRows(logger, BENCH, 4);
  const b = await addRows(logger, SQUAT, 3);
  await logger.updateRestTimers(BENCH, 60);
  await logger.updateRestTimers(SQUAT, 90);
  await logger.setSuperset([BENCH, SQUAT]);
  await logger.setWarmup(a[0], true);
  const [warm, ...bench] = a;
  await logger.checkSet(warm, FIELDS);
  assert.equal(await restNow(logger), null, "a warm-up starts none");
  await logger.checkSet(bench[0], FIELDS);
  assert.equal(await restNow(logger), null, "the squat is still to do");
  await logger.checkSet(b[0], FIELDS);
  assert.deepEqual(await restNow(logger), [b[0], 90]);
  clock.time += 5000;
  await logger.checkSet(b[1], FIELDS);
  assert.equal(await restNow(logger), null, "the next round has begun: the old rest is over");
  await logger.setRoundRest(await groupOf(logger, BENCH), 45);
  await logger.checkSet(bench[1], FIELDS);
  assert.deepEqual(await restNow(logger), [bench[1], 45], "the other way round, with the rest chosen for the superset");
  await logger.checkSet(bench[2], FIELDS);
  await logger.setSuperset([], { group: await groupOf(logger, BENCH) });
  await logger.checkSet(b[2], FIELDS);
  assert.deepEqual(await restNow(logger), [b[2], 90], "split up, each has its own again");
  await logger.finishWorkout();
  const [{ id }] = await store.listWorkouts();
  const sets = new Map((await store.getWorkoutWithDetails(id)).entries.flatMap((entry) => entry.sets).map((set) => [set.id, set.restSeconds]));
  assert.deepEqual([...bench.slice(0, 2), ...b].map((set) => sets.get(set)), [60, 45, 90, 90, 90], "each set keeps a rest of its own");
});

rule("superset: an exercise that is deleted comes back into it with Undo; one left alone is a normal exercise, also in History", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, logger } = await setup(ctx);
  const [a] = await addRows(logger, BENCH, 2);
  const [b] = await addRows(logger, SQUAT, 1);
  await logger.setSuperset([BENCH, SQUAT]);
  await logger.checkSet(a, FIELDS);
  for (const take of [
    () => logger.removeExerciseForUndo(SQUAT), // planned only
    () => logger.deleteSetForUndo(b), // the same, by its last set
    async () => { await logger.checkSet(b, FIELDS); return logger.removeExerciseForUndo(SQUAT); },
    () => logger.deleteSetForUndo(b), // checked
  ]) {
    const undo = await take();
    assert.deepEqual(await shown(logger), [BENCH]);
    await logger.restoreDeleted(undo);
    assert.deepEqual(await shown(logger), [[BENCH, SQUAT]]);
  }
  // Undo of a set, when its exercise was taken out of the superset since.
  const [c] = (await snapshot(adapter)).sets.filter((set) => set.id === a).map((set) => set.id);
  const undo = await logger.deleteSetForUndo(c);
  await logger.setSuperset([], { group: await groupOf(logger, BENCH) });
  await logger.restoreDeleted(undo);
  assert.deepEqual(await shown(logger), [BENCH, SQUAT]);
  await logger.setSuperset([BENCH, SQUAT]);
  await logger.uncheckSet(b);
  await logger.finishWorkout({ removeUnchecked: true });
  const [{ id }] = await store.listWorkouts();
  assert.deepEqual((await store.getWorkoutWithDetails(id)).entries.map((entry) => [entry.exerciseId, entry.supersetGroup]), [[BENCH, null]]);
});

rule("superset: a change that can't be made is refused with nothing stored, and so is Undo once that workout is finished", async (ctx) => {
  const { assert } = ctx;
  const { adapter, logger, make } = await setup(ctx);
  const [a] = await addRows(logger, BENCH, 1);
  const [b] = await addRows(logger, SQUAT, 1);
  await logger.checkSet(a, FIELDS);
  const before = await snapshot(adapter);
  for (const [members, options, why] of [
    [[BENCH], {}, /at least two/], [[BENCH, BENCH], {}, /not in the current workout/], [[BENCH, DEAD], {}, /not in the current workout/], [[BENCH, SQUAT], { group: "gone" }, /no longer/],
  ]) await assert.rejects(logger.setSuperset(members, options), why);
  await assert.rejects(logger.setRoundRest("gone", 60), /no longer/);
  await assert.rejects(logger.addRound("gone"), /no longer/);
  await assert.rejects(make(createStore(failAfter(adapter, { puts: 1 }))).setSuperset([BENCH, SQUAT]), /injected failure/);
  assert.deepEqual(await snapshot(adapter), before);
  const undo = await logger.setSuperset([BENCH, SQUAT]);
  const added = await logger.addRound(await groupOf(logger, BENCH));
  assert.deepEqual(added.map((row) => row.exerciseId), [BENCH, SQUAT]);
  await logger.checkSet(b, FIELDS);
  await logger.finishWorkout({ removeUnchecked: true });
  const finished = await snapshot(adapter);
  await assert.rejects(logger.undoSuperset(undo), /no longer open/);
  assert.deepEqual(await snapshot(adapter), finished);
});

rule("superset: a finished workout, a template made from it, a backup and a workout started from the template all keep it; editing it away in History clears it", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, logger } = await setup(ctx);
  const ids = [];
  for (const id of [DEAD, BENCH, SQUAT]) ids.push(...await addRows(logger, id, 1));
  await logger.setSuperset([BENCH, SQUAT]);
  for (const id of ids) await logger.checkSet(id, FIELDS);
  await logger.finishWorkout();
  const [{ id }] = await store.listWorkouts();
  const template = await logger.saveWorkoutAsTemplate(id, "Push");
  const expected = [{ exerciseId: DEAD, setCount: 1 }, { exerciseId: BENCH, setCount: 1, supersetGroup: "1" }, { exerciseId: SQUAT, setCount: 1, supersetGroup: "1" }];
  assert.deepEqual(template.exercises, expected);

  const backup = createBackup(adapter);
  const now = "2026-12-23T12:00:00.000Z";
  const file = await backup.exportToText({ now });
  await logger.deleteTemplate(template.id);
  await logger.deleteFinishedWorkout(id);
  await backup.importFromText(file, { confirmReplace: true });
  assert.equal(await backup.exportToText({ now }), file);
  assert.deepEqual((await store.listTemplates())[0].exercises, expected);

  await logger.startFromTemplate(template.id);
  assert.deepEqual(await shown(logger), [DEAD, [BENCH, SQUAT]]);

  const original = await logger.getWorkoutDetail(id);
  const draft = draftFromWorkout(original);
  await logger.saveWorkoutEdit(original, { ...draft, entries: draft.entries.filter((entry) => entry.exerciseId !== SQUAT) });
  assert.deepEqual((await store.getWorkoutWithDetails(id)).entries.map((entry) => entry.supersetGroup), [null, null]);
});

rule("superset: damaged or broken-up groups count as none and hide no set; a template refuses a blank one", async (ctx) => {
  const { assert } = ctx;
  const row = (id, exerciseId) => ({ id, exerciseId, order: 0, reps: "", weight: "", unit: "kg", restSeconds: null, isWarmup: false });
  const exercises = [BENCH, SQUAT, DEAD];
  const rows = [row("a", BENCH), row("b", SQUAT), row("c", DEAD)];
  const plan = normalizePlan({ exercises, rows, rev: 1, supersets: { [BENCH]: "g", [SQUAT]: 7, [DEAD]: "g", nobody: "g" }, supersetRests: { g: -5, h: 60, i: "60" } });
  assert.deepEqual(plan, { exercises, rows, rev: 1, supersets: { [BENCH]: "g", [DEAD]: "g" }, supersetRests: { h: 60 } });
  assert.deepEqual(normalizePlan({ exercises, rows, rev: 1, supersets: "g", supersetRests: [60] }), { exercises, rows, rev: 1 });
  const { store, logger } = await setup(ctx);
  await store.setWorkoutMeta({ plan });
  assert.deepEqual(await shown(logger), exercises, "the two are not neighbours");
  for (const supersetGroup of ["", " ", null, 1]) {
    await assert.rejects((async () => createTemplate({ name: "x", exercises: [{ exerciseId: BENCH, setCount: 1, supersetGroup }] }))(), /supersetGroup/);
  }
});
