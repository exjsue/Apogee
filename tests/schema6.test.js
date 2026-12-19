// Schema version 6: the optional set rir. The model limits, the 5-to-6 upgrade step (memory adapter), export and
// import of version 5 and version 6 files, the plan rows that carry a RIR, History's edit, and the effort text.
// Expected values are written out by hand; none is computed with the code under test.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryAdapter } from "../src/storage/memory-adapter.js";
import { createStore } from "../src/storage/store.js";
import { upgradeData, STEPS } from "../src/storage/migrations.js";
import { createBackup } from "../src/backup/backup.js";
import { createWorkSet, RIR_MAX } from "../src/domain/model.js";
import { normalizePlan } from "../src/domain/workout-plan.js";
import { draftFromWorkout, applyWorkoutEdit } from "../src/domain/workout-edit.js";
import { formatEffort, parseRir, RIR_CHOICES } from "../src/domain/format.js";

const NOW = "2026-12-19T12:00:00.000Z";
const ALL = ["exercises", "workouts", "entries", "sets", "templates", "meta"];
const DATA = ["exercises", "workouts", "entries", "sets", "templates"];
const has = (record, key) => Object.prototype.hasOwnProperty.call(record, key);
const SET = { id: "s", entryId: "e", order: 0, reps: 5, weightValue: 100, weightUnit: "kg" };

// ---- the model ----

test("schema 6 model: rir is absent unless given; 0 to 5 are stored; anything else is refused", () => {
  assert.equal(RIR_MAX, 5);
  assert.equal(has(createWorkSet(SET), "rir"), false);
  for (const value of [0, 1, 2, 3, 4, 5]) assert.equal(createWorkSet({ ...SET, rir: value }).rir, value);
  for (const bad of [-1, 6, 10, 1.5, "2", null, NaN, Infinity]) {
    assert.throws(() => createWorkSet({ ...SET, rir: bad }), /rir must be/, String(bad));
  }
  // a set may have both; neither changes the other
  assert.deepEqual([createWorkSet({ ...SET, rpe: 8.5, rir: 1 }).rpe, createWorkSet({ ...SET, rpe: 8.5, rir: 1 }).rir], [8.5, 1]);
  assert.equal(has(createWorkSet({ ...SET, rpe: 8 }), "rir"), false); // an rpe never becomes a rir
});

// ---- the upgrade ----

const V5_RECORDS = {
  exercises: [{
    id: "ex-1", name: "Mine", primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: [], notes: "", isCustom: true,
    defaultRestSeconds: null, baseMovementId: null, equipment: null, variations: [], origin: "custom", upstreamId: null,
    catalogVersion: null, retired: false,
  }],
  workouts: [{ id: "w1", startedAt: "2026-12-01T10:00:00.000Z", endedAt: "2026-12-01T11:00:00.000Z", notes: "", name: "Push" }],
  entries: [{ id: "e1", workoutId: "w1", exerciseId: "ex-1", order: 0, supersetGroup: null, notes: "" }],
  sets: [
    { id: "s1", entryId: "e1", order: 0, reps: 8, weightValue: 100, weightUnit: "kg", isWarmup: false, restSeconds: 180, completedAt: "2026-12-01T10:10:00.000Z", rpe: 8.5, setType: "failure" },
    { id: "s2", entryId: "e1", order: 1, weightValue: 0, weightUnit: "kg", isWarmup: false, restSeconds: 60, completedAt: "2026-12-01T10:20:00.000Z", durationSeconds: 45, rpe: 9 },
  ],
  templates: [{ id: "t", name: "Mine", exercises: [{ exerciseId: "ex-1", setCount: 2 }] }],
};

async function populatedV5() {
  const adapter = createMemoryAdapter();
  await adapter.open();
  await adapter.transaction(ALL, "readwrite", async (tx) => {
    for (const name of DATA) for (const record of V5_RECORDS[name]) await tx.put(name, record);
    await tx.put("meta", { key: "schemaVersion", value: 5 });
    await tx.put("meta", { key: "workoutPlan", value: { exercises: ["ex-1"], rows: [], rev: 2 } });
  });
  return adapter;
}
const dump = (adapter) => adapter.transaction(ALL, "readonly", async (tx) => {
  const out = {};
  for (const name of ALL) out[name] = (await tx.getAll(name)).sort((a, b) => String(a.id ?? a.key).localeCompare(String(b.id ?? b.key)));
  return out;
});
const upgrade = (adapter, oldVersion) => adapter.transaction(ALL, "readwrite", (tx) => upgradeData({ oldVersion, tx }));

test("schema 6 upgrade: from version 5 only step 6 runs; every record, rpe included, is byte for byte unchanged and only the stored version becomes 6", async () => {
  const adapter = await populatedV5();
  const before = await dump(adapter);
  assert.deepEqual(await upgrade(adapter, 5), [6]);
  const after = await dump(adapter);
  for (const name of DATA) assert.equal(JSON.stringify(after[name]), JSON.stringify(before[name]), name);
  assert.equal(after.sets.some((set) => has(set, "rir")), false); // no rpe was turned into a rir
  assert.deepEqual(after.meta, [
    { key: "schemaVersion", value: 6 },
    { key: "workoutPlan", value: { exercises: ["ex-1"], rows: [], rev: 2 } },
  ]);
  assert.deepEqual(await upgrade(adapter, 6), []);
  assert.deepEqual(await dump(adapter), after);
});

test("schema 6 upgrade: the 5-to-6 step reads and writes nothing at all", async () => {
  const calls = [];
  const spy = new Proxy({}, { get: (_target, method) => async (...args) => { calls.push([method, ...args.slice(0, 1)]); } });
  await STEPS.find((step) => step.to === 6).run(spy);
  assert.deepEqual(calls, []);
});

// ---- export and import ----

async function openBackup() {
  const adapter = createMemoryAdapter();
  await createStore(adapter).open();
  return { adapter, backup: createBackup(adapter) };
}
const fileAt = (schemaVersion, data) => JSON.stringify({ app: "apogee-export", exportFormat: 1, schemaVersion, exportedAt: NOW, data });
const rawData = (adapter) => dump(adapter).then((all) => Object.fromEntries(DATA.map((name) => [name, all[name]])));
const withRir = (rir) => ({ ...V5_RECORDS, sets: [{ ...V5_RECORDS.sets[0], rir }, V5_RECORDS.sets[1]] });

test("schema 6 import: a version 5 file imports unchanged and exports again as version 6 with the same records", async () => {
  const { adapter, backup } = await openBackup();
  await backup.importFromText(fileAt(5, V5_RECORDS), { confirmReplace: true });
  assert.deepEqual(await rawData(adapter), V5_RECORDS);
  const doc = JSON.parse(await backup.exportToText({ now: new Date(NOW) }));
  assert.equal(doc.schemaVersion, 6);
  assert.deepEqual(doc.data, V5_RECORDS);
});

test("schema 6 import: a version 5 file with a rir is refused and nothing changes", async () => {
  const { adapter, backup } = await openBackup();
  const before = await rawData(adapter);
  await assert.rejects(backup.importFromText(fileAt(5, withRir(2)), { confirmReplace: true }), /rir/);
  assert.deepEqual(await rawData(adapter), before);
});

test("schema 6 import: a version 6 file with a rir round-trips; a rir outside 0 to 5 is refused", async () => {
  const { adapter, backup } = await openBackup();
  await backup.importFromText(fileAt(6, withRir(0)), { confirmReplace: true });
  assert.deepEqual(await rawData(adapter), withRir(0));
  const doc = JSON.parse(await backup.exportToText({ now: new Date(NOW) }));
  assert.deepEqual(doc.data.sets.map((set) => [set.id, set.rir, set.rpe]), [["s1", 0, 8.5], ["s2", undefined, 9]]);
  for (const bad of [6, -1, 2.5, "2", null]) {
    await assert.rejects(backup.importFromText(fileAt(6, withRir(bad)), { confirmReplace: true }), /rir/, String(bad));
  }
  assert.deepEqual(await rawData(adapter), withRir(0));
});

// ---- the plan rows ----

test("schema 6 plan: a planned row keeps a valid rir and drops a damaged one; a row without one has none", () => {
  const row = { id: "r", exerciseId: "ex-1", order: 0, reps: "8", weight: "100", unit: "kg", restSeconds: null, isWarmup: false };
  const rows = (extra) => normalizePlan({ exercises: ["ex-1"], rows: [{ ...row, ...extra }], rev: 1 }).rows[0];
  assert.equal(has(rows({}), "rir"), false);
  assert.equal(rows({ rir: 0 }).rir, 0);
  assert.equal(rows({ rir: 5 }).rir, 5);
  for (const bad of [6, -1, 1.5, "2", null]) assert.equal(has(rows({ rir: bad }), "rir"), false, String(bad));
});

// ---- History's edit ----

test("schema 6 edit: History's draft shows the rir as text; a draft can set, keep and remove it; an rpe is always kept", () => {
  const workout = { ...V5_RECORDS.workouts[0] };
  const entry = V5_RECORDS.entries[0];
  const stored = { ...V5_RECORDS.sets[0], rir: 2 };
  const original = { workout, entries: [entry], sets: [stored] };
  const detail = { ...workout, entries: [{ ...entry, exerciseName: "Mine", markCustom: false, sets: [stored] }] };
  const draft = draftFromWorkout(detail);
  assert.equal(draft.entries[0].sets[0].rir, "2");
  const save = (change) => {
    const next = structuredClone(draft);
    change(next.entries[0].sets[0]);
    return applyWorkoutEdit(original, next, { now: new Date(NOW) }).sets[0];
  };
  assert.deepEqual([save(() => {}).rir, save(() => {}).rpe], [2, 8.5]);
  assert.deepEqual([save((set) => { set.rir = "5"; }).rir, save((set) => { set.rir = "5"; }).rpe], [5, 8.5]);
  const removed = save((set) => { set.rir = ""; });
  assert.deepEqual([has(removed, "rir"), removed.rpe], [false, 8.5]);
  assert.equal(save((set) => { delete set.rir; }).rir, 2); // a draft set without the key keeps the stored one
  assert.throws(() => save((set) => { set.rir = "7"; }), /set 1: rir must be at most 5/);
});

// ---- text ----

test("schema 6 text: the effort shows the RIR (5 as 5+), else an imported RPE as it was given, else nothing; the picker offers 0 to 5+", () => {
  assert.equal(formatEffort({ rir: 0 }), "0 RIR");
  assert.equal(formatEffort({ rir: 2, rpe: 9 }), "2 RIR");
  assert.equal(formatEffort({ rir: 5 }), "5+ RIR");
  assert.equal(formatEffort({ rpe: 8.5 }), "RPE 8.5");
  assert.equal(formatEffort({ reps: 8 }), null);
  assert.deepEqual(RIR_CHOICES.map(([value, label]) => `${value}:${label}`), ["0:0", "1:1", "2:2", "3:3", "4:4", "5:5+"]);
  assert.deepEqual([parseRir(""), parseRir("  "), parseRir(null), parseRir(undefined), parseRir("3"), parseRir(4)], [undefined, undefined, undefined, undefined, 3, 4]);
  assert.throws(() => parseRir("2.5"), /rir must be a whole number/);
});
