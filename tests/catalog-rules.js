// Catalog sync rule tests, shared by Node (memory adapter) and the browser page (IndexedDB adapter).
// No node:test import: the runner supplies ctx.assert and ctx.createAdapter (see store-rules.js).
// They use real catalog entries: a few of them as a small catalog, and once the whole catalog.

import { createStore } from "../src/storage/store.js";
import { createCatalogStore } from "../src/storage/catalog-store.js";
import { createLogger } from "../src/app/logger.js";
import { createBackup } from "../src/backup/backup.js";
import { createExercise } from "../src/domain/model.js";
import { catalogEntryToRecord } from "../src/domain/builtin.js";
import { SEED_EXERCISES, SEED_VERSION } from "../src/domain/seed.js";
import { CATALOG_VERSION_META_KEY } from "../src/storage/schema.js";
import { CATALOG } from "../src/catalog/catalog.js";
import { CATALOG_VERSION, CATALOG_COUNT } from "../src/catalog/catalog-info.js";
import { EXERCISE, makeDetails, failAfter } from "./store-rules.js";

export const catalogRules = [];
const rule = (name, run) => catalogRules.push({ name: `catalog: ${name}`, run });

const FEW = CATALOG.slice(0, 5);
const INFO = { version: CATALOG_VERSION, count: FEW.length };
const FULL = { version: CATALOG_VERSION, count: CATALOG_COUNT };

const CUSTOM = createExercise({ id: "custom-1", name: "My own press", primaryMuscles: ["chest"], isCustom: true, notes: "mine" });

// A database with the seeds, one custom exercise, EXERCISE and a finished workout that uses it.
async function setup(ctx, adapter = ctx.createAdapter()) {
  const store = createStore(adapter);
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  await store.saveExercise(CUSTOM);
  await store.saveExercise(EXERCISE);
  const details = makeDetails("w1", 2, 2);
  await store.saveWorkoutWithDetails({ ...details.workout, endedAt: "2026-10-22T11:00:00.000Z" }, details.entries, details.sets);
  return { adapter, store, catalog: createCatalogStore(adapter) };
}

// Everything in the database, straight from the adapter, records sorted by id.
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const dump = (adapter) => adapter.transaction(["exercises", "workouts", "entries", "sets", "meta"], "readonly", async (tx) => ({
  exercises: (await tx.getAll("exercises")).sort(byId),
  workouts: (await tx.getAll("workouts")).sort(byId),
  entries: (await tx.getAll("entries")).sort(byId),
  sets: (await tx.getAll("sets")).sort(byId),
  flag: (await tx.get("meta", CATALOG_VERSION_META_KEY))?.value ?? null,
}));
const notCatalog = (snapshot) => snapshot.exercises.filter((e) => !["upstream", "authored"].includes(e.origin));
const catalogIds = (snapshot) => snapshot.exercises.filter((e) => ["upstream", "authored"].includes(e.origin)).map((e) => e.id);
const putRaw = (adapter, store, record) => adapter.transaction([store], "readwrite", (tx) => tx.put(store, record));
const deleteRaw = (adapter, store, key) => adapter.transaction([store], "readwrite", (tx) => tx.delete(store, key));

rule("a first sync inserts every entry and writes the flag; a second adds nothing", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  assert.equal(await catalog.catalogIsCurrent(INFO), false);
  const first = await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual(first, { added: 5, present: 0, conflicts: [], nameClashes: [], stored: 5, skipped: false });
  const after = await dump(adapter);
  assert.deepEqual(catalogIds(after), FEW.map((e) => e.id).sort());
  assert.deepEqual(after.flag, { version: CATALOG_VERSION, conflicts: [], stored: 5 });
  assert.equal(await catalog.catalogIsCurrent(INFO), true);
  const second = await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual([second.added, second.present, second.stored], [0, 5, 5]);
  assert.deepEqual(await dump(adapter), after);
});

rule("seeds, custom exercises and history are deep-equal before and after a sync", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  const before = await dump(adapter);
  await catalog.syncCatalog(FEW, INFO);
  const after = await dump(adapter);
  assert.deepEqual(notCatalog(after), notCatalog(before));
  assert.deepEqual([after.workouts, after.entries, after.sets], [before.workouts, before.entries, before.sets]);
  assert.equal(after.exercises.length, before.exercises.length + 5);
});

for (const [label, puts] of [["the first insert", 0], ["a middle insert", 2], ["the flag (the last write)", 5]]) {
  rule(`a sync that fails at ${label} leaves nothing behind, and the next sync completes`, async (ctx) => {
    const { assert } = ctx;
    const { adapter, catalog } = await setup(ctx);
    const before = await dump(adapter);
    await assert.rejects(createCatalogStore(failAfter(adapter, { puts })).syncCatalog(FEW, INFO), /injected failure/);
    assert.deepEqual(await dump(adapter), before);
    assert.equal(await catalog.catalogIsCurrent(INFO), false);
    assert.equal((await catalog.syncCatalog(FEW, INFO)).added, 5);
    assert.equal(await catalog.catalogIsCurrent(INFO), true);
  });
}

rule("an id held by a custom exercise is a conflict: the custom is untouched, and the flag counts it so it is not retried", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, catalog } = await setup(ctx);
  const mine = await store.saveExercise({ id: FEW[0].id, name: "Mine, same id", primaryMuscles: ["quads"], isCustom: true });
  const result = await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual(result.conflicts, [{ id: FEW[0].id, reason: "custom" }]);
  assert.deepEqual([result.added, result.stored], [4, 4]);
  assert.deepEqual(await store.getExercise(FEW[0].id), mine);
  assert.deepEqual((await dump(adapter)).flag, { version: CATALOG_VERSION, conflicts: [FEW[0].id], stored: 4 });
  assert.equal(await catalog.catalogIsCurrent(INFO), true);
  assert.equal((await catalog.syncCatalog(FEW, INFO)).added, 0);
});

rule("a catalog name equal to a custom name (ignoring case and spacing) is inserted and reported; the custom-name check agrees", async (ctx) => {
  const { assert } = ctx;
  const { store, catalog } = await setup(ctx);
  const target = FEW[1];
  const mine = await store.saveExercise({ id: "custom-clash", name: `  ${target.name.toUpperCase().replace(" ", "   ")} `, primaryMuscles: ["abs"], isCustom: true });
  const result = await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual(result.nameClashes, [{ id: target.id, existingId: "custom-clash" }]);
  assert.equal(result.added, 5);
  assert.deepEqual(await store.getExercise("custom-clash"), mine);
  assert.equal((await store.getExercise(target.id)).name, target.name);
  // the logger's uniqueness check treats the two names as the same name too
  await assert.rejects(createLogger(store).addCustomExercise({ name: target.name, primaryMuscles: ["abs"] }), /already exists/);
});

rule("a catalog record already stored with different fields counts as present and is not overwritten", async (ctx) => {
  const { assert } = ctx;
  const { store, catalog } = await setup(ctx);
  await catalog.syncCatalog(FEW, INFO);
  const edited = await store.saveExercise({ ...(await store.getExercise(FEW[2].id)), defaultRestSeconds: 90, notes: "my cue" });
  const result = await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual([result.added, result.present], [0, 5]);
  assert.deepEqual(await store.getExercise(FEW[2].id), edited);
});

rule("extra catalog records from a later catalog do not make every launch sync again", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, catalog } = await setup(ctx);
  const later = (id) => createExercise({ id, name: `Later ${id}`, primaryMuscles: ["chest"], origin: "upstream", upstreamId: id, catalogVersion: CATALOG_VERSION + 1 });
  // already there before the first sync (an import of a backup from a newer app deletes the flag, then this)
  await store.saveExercise(later("Later_A"));
  assert.equal((await catalog.syncCatalog(FEW, INFO)).stored, 6);
  for (let launch = 0; launch < 3; launch++) assert.equal(await catalog.catalogIsCurrent(INFO), true);
  // one added after a sync: one more sync, then current on every launch
  await store.saveExercise(later("Later_B"));
  assert.equal(await catalog.catalogIsCurrent(INFO), false);
  const again = await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual([again.added, again.stored], [0, 7]);
  for (let launch = 0; launch < 3; launch++) assert.equal(await catalog.catalogIsCurrent(INFO), true);
  assert.equal(catalogIds(await dump(adapter)).length, 7);
});

rule("a deleted catalog record sends it back to sync, which restores only that record", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  await catalog.syncCatalog(FEW, INFO);
  const full = await dump(adapter);
  await deleteRaw(adapter, "exercises", FEW[3].id);
  assert.equal(await catalog.catalogIsCurrent(INFO), false);
  assert.equal((await catalog.syncCatalog(FEW, INFO)).added, 1);
  assert.equal(await catalog.catalogIsCurrent(INFO), true);
  assert.deepEqual(await dump(adapter), full);
});

rule("records present but no flag (as after an import): the sync adds nothing and writes the flag", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  await catalog.syncCatalog(FEW, INFO);
  await deleteRaw(adapter, "meta", CATALOG_VERSION_META_KEY);
  assert.equal(await catalog.catalogIsCurrent(INFO), false);
  assert.equal((await catalog.syncCatalog(FEW, INFO)).added, 0);
  assert.equal(await catalog.catalogIsCurrent(INFO), true);
});

rule("a flag from a newer catalog: skipped, nothing written; from an older one: refreshed to the shipped catalog", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  const newer = { key: CATALOG_VERSION_META_KEY, value: { version: CATALOG_VERSION + 1, conflicts: [], stored: 0 } };
  await putRaw(adapter, "meta", newer);
  const before = await dump(adapter);
  assert.equal((await catalog.syncCatalog(FEW, INFO)).skipped, "newer");
  assert.deepEqual(await dump(adapter), before);

  await putRaw(adapter, "meta", { key: CATALOG_VERSION_META_KEY, value: { version: CATALOG_VERSION, conflicts: [], stored: 0 } });
  const v2 = FEW.map((e) => ({ ...e, catalogVersion: CATALOG_VERSION + 1 }));
  assert.equal((await catalog.syncCatalog(v2, { version: CATALOG_VERSION + 1, count: v2.length })).skipped, false);
  assert.deepEqual((await dump(adapter)).flag, { version: CATALOG_VERSION + 1, conflicts: [], stored: 5 });
});

// ---- the refresh path: a newer shipped catalog rewrites only the catalog's fields ----

const V2 = { version: CATALOG_VERSION + 1, count: FEW.length };
// FEW as a later catalog: every entry renamed, the first with other muscles, the second with other equipment.
const fewV2 = () => FEW.map((e, i) => ({
  ...e,
  catalogVersion: CATALOG_VERSION + 1,
  name: `${e.name} v2`,
  ...(i === 0 ? { primaryMuscles: ["obliques"], secondaryMuscles: ["abs"] } : {}),
  ...(i === 1 ? { equipment: "cable", equipmentTags: ["cable"] } : {}),
}));
const FIELDS = ["name", "primaryMuscles", "secondaryMuscles", "equipment", "equipmentTags", "baseMovementId", "variations", "catalogVersion", "retired"];
const shippedFields = (entry) => Object.fromEntries(FIELDS.map((field) => [field, entry[field]]));

rule("refresh: an older install takes the newer catalog's names, muscles and equipment; rest time, notes and history stay, found by id", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, catalog } = await setup(ctx);
  await catalog.syncCatalog(FEW, INFO);
  const mine = await store.saveExercise({ ...(await store.getExercise(FEW[0].id)), defaultRestSeconds: 75, notes: "my cue" });
  const details = makeDetails("w2", 1, 2);
  const entries = details.entries.map((e) => ({ ...e, exerciseId: FEW[0].id }));
  await store.saveWorkoutWithDetails({ ...details.workout, endedAt: "2026-10-23T11:00:00.000Z" }, entries, details.sets);
  const before = await dump(adapter);
  const v2 = fewV2();
  const result = await catalog.syncCatalog(v2, V2);
  assert.deepEqual([result.added, result.present, result.stored], [0, 5, 5]);
  for (const entry of v2) {
    const stored = await store.getExercise(entry.id);
    assert.deepEqual(shippedFields(stored), shippedFields(entry), entry.id);
  }
  const first = await store.getExercise(FEW[0].id);
  assert.deepEqual([first.defaultRestSeconds, first.notes, first.origin, first.upstreamId], [75, "my cue", mine.origin, mine.upstreamId]);
  const after = await dump(adapter);
  assert.deepEqual(notCatalog(after), notCatalog(before));
  assert.deepEqual([after.workouts, after.entries, after.sets], [before.workouts, before.entries, before.sets]);
  assert.deepEqual(after.flag, { version: CATALOG_VERSION + 1, conflicts: [], stored: 5 });
  assert.equal((await store.getWorkoutWithDetails("w2")).entries[0].exerciseId, FEW[0].id);
  assert.equal(await catalog.catalogIsCurrent(V2), true);
});

rule("refresh: a second run writes nothing", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  await catalog.syncCatalog(FEW, INFO);
  await catalog.syncCatalog(fewV2(), V2);
  const once = await dump(adapter);
  let puts = 0;
  const counting = {
    transaction: (names, mode, fn) => adapter.transaction(names, mode, (tx) => fn({
      get: (...args) => tx.get(...args),
      getAll: (...args) => tx.getAll(...args),
      put: (...args) => { puts += 1; return tx.put(...args); },
    })),
  };
  await createCatalogStore(counting).syncCatalog(fewV2(), V2);
  assert.equal(puts, 1); // the flag only
  assert.deepEqual(await dump(adapter), once);
});

rule("refresh: an old backup imported (no flag) ends with the shipped names and muscles, seeds included", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, catalog } = await setup(ctx);
  await catalog.syncCatalog(FEW, INFO);
  const backup = createBackup(adapter);
  const file = JSON.parse(await backup.exportToText({ now: "2026-10-24T12:00:00.000Z" }));
  const OLD = { name: "Old name", primaryMuscles: ["chest"], secondaryMuscles: [] };
  for (const e of file.data.exercises) if (e.id === FEW[2].id || e.id === "seed-pull-up") Object.assign(e, OLD);
  await backup.importFromText(JSON.stringify(file), { confirmReplace: true });
  assert.equal((await dump(adapter)).flag, null);
  assert.equal((await store.getExercise(FEW[2].id)).name, "Old name");
  await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual(shippedFields(await store.getExercise(FEW[2].id)), shippedFields(FEW[2]));
  const seed = SEED_EXERCISES.find((s) => s.id === "seed-pull-up");
  assert.deepEqual(await store.getExercise(seed.id), seed);
  assert.equal(await catalog.catalogIsCurrent(INFO), true);
});

rule("refresh: seeds take name, muscles, equipment and tags from SEED_EXERCISES; rest time and notes stay; a missing seed is not added", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, catalog } = await setup(ctx);
  const seed = SEED_EXERCISES[0];
  await putRaw(adapter, "exercises", { ...seed, name: "Old seed name", primaryMuscles: ["triceps"], secondaryMuscles: [], equipment: "dumbbell", equipmentTags: ["dumbbell"], defaultRestSeconds: 120, notes: "pause" });
  await deleteRaw(adapter, "exercises", SEED_EXERCISES[1].id);
  await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual(await store.getExercise(seed.id), { ...seed, defaultRestSeconds: 120, notes: "pause" });
  assert.equal(await store.getExercise(SEED_EXERCISES[1].id), null);
});

rule("refresh: a custom exercise named like a renamed entry is untouched, both are kept and the clash is reported", async (ctx) => {
  const { assert } = ctx;
  const { store, catalog } = await setup(ctx);
  await catalog.syncCatalog(FEW, INFO);
  const v2 = fewV2();
  const mine = await store.saveExercise({ id: "custom-v2", name: v2[3].name, primaryMuscles: ["abs"], isCustom: true });
  const result = await catalog.syncCatalog(v2, V2);
  assert.deepEqual(result.nameClashes, [{ id: v2[3].id, existingId: "custom-v2" }]);
  assert.deepEqual(await store.getExercise("custom-v2"), mine);
  assert.equal((await store.getExercise(v2[3].id)).name, v2[3].name);
});

for (const [label, puts] of [["the first rewrite", 0], ["the flag (the last write)", 5]]) {
  rule(`refresh: a failure at ${label} rolls back every rewrite and the flag`, async (ctx) => {
    const { assert } = ctx;
    const { adapter, catalog } = await setup(ctx);
    await catalog.syncCatalog(FEW, INFO);
    const before = await dump(adapter);
    await assert.rejects(createCatalogStore(failAfter(adapter, { puts })).syncCatalog(fewV2(), V2), /injected failure/);
    assert.deepEqual(await dump(adapter), before);
    assert.equal(await catalog.catalogIsCurrent(V2), false);
  });
}

rule("refresh: a stored record from a newer catalog is not rewritten by an older one", async (ctx) => {
  const { assert } = ctx;
  const { adapter, store, catalog } = await setup(ctx);
  await catalog.syncCatalog(fewV2(), V2);
  await deleteRaw(adapter, "meta", CATALOG_VERSION_META_KEY); // as after an import of a backup from a newer app
  const newer = await store.getExercise(FEW[0].id);
  await catalog.syncCatalog(FEW, INFO);
  assert.deepEqual(await store.getExercise(FEW[0].id), newer);
});

rule("a bad catalog is refused before anything is written", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  const before = await dump(adapter);
  const bad = [
    [FEW.slice(1), /entries, expected 5/],
    [FEW.map((e, i) => (i === 2 ? { ...e, catalogVersion: CATALOG_VERSION + 1 } : e)), /catalogVersion must be/],
    [FEW.map((e, i) => (i === 2 ? { ...e, primaryMuscles: [] } : e)), /catalog\[2\]: primaryMuscles/],
    [FEW.map((e, i) => (i === 4 ? FEW[0] : e)), /duplicate id/],
    [FEW.map((e, i) => (i === 1 ? { ...e, origin: "seed" } : e)), /origin must be upstream or authored/],
    [FEW.map((e, i) => (i === 1 ? { ...e, origin: "custom" } : e)), /catalog\[1\]: origin/],
    [FEW.map((e, i) => (i === 3 ? null : e)), /catalog\[3\]/],
  ];
  for (const [entries, pattern] of bad) await assert.rejects(catalog.syncCatalog(entries, INFO), pattern);
  assert.deepEqual(await dump(adapter), before);
});

rule("a catalog containing a seed id throws, and every seed and custom exercise is deep-equal before and after", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  const before = await dump(adapter);
  for (const id of ["seed-barbell-squat", "seed-not-a-seed-yet"]) {
    const hostile = FEW.map((e, i) => (i === 0 ? { ...e, id } : e));
    await assert.rejects(catalog.syncCatalog(hostile, INFO), /is a seed id/);
  }
  const after = await dump(adapter);
  assert.deepEqual(after, before);
  assert.equal(notCatalog(after).filter((e) => e.id.startsWith("seed-")).length, SEED_EXERCISES.length);
});

rule("seeds (catalogVersion null) are never counted as catalog records", async (ctx) => {
  const { assert } = ctx;
  const { catalog } = await setup(ctx);
  // 16 seeds and 2 customs stored, no catalog: a catalog of zero entries is current only once synced
  assert.equal(await catalog.catalogIsCurrent({ version: CATALOG_VERSION, count: 0 }), false);
  assert.equal((await catalog.syncCatalog([], { version: CATALOG_VERSION, count: 0 })).stored, 0);
  assert.equal(await catalog.catalogIsCurrent({ version: CATALOG_VERSION, count: 0 }), true);
});

rule("two syncs started at once: all entries once, and the second adds nothing", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  const results = await Promise.all([catalog.syncCatalog(FEW, INFO), createCatalogStore(adapter).syncCatalog(FEW, INFO)]);
  assert.deepEqual(results.map((r) => r.added).sort(), [0, 5]);
  assert.equal(catalogIds(await dump(adapter)).length, 5);
});

rule("the whole catalog: every entry stored, seeds and customs untouched, current afterwards", async (ctx) => {
  const { assert } = ctx;
  const { adapter, catalog } = await setup(ctx);
  const before = await dump(adapter);
  const result = await catalog.syncCatalog(CATALOG, FULL);
  assert.deepEqual([result.added, result.stored, result.conflicts.length, result.nameClashes.length], [CATALOG_COUNT, CATALOG_COUNT, 0, 0]);
  const after = await dump(adapter);
  assert.deepEqual(notCatalog(after), notCatalog(before));
  assert.equal(after.exercises.length, before.exercises.length + CATALOG_COUNT);
  assert.equal(await catalog.catalogIsCurrent(FULL), true);
});

// ---- library version 2 over a version 1 install ----

// The shape of an install from before library version 2: 16 seeds and OLD_COUNT catalog records at version 1, each with
// another name and no secondary muscles, and a version 1 flag. Simulated from the shipped catalog, since the old catalog.js
// is not in the repo. Also used by the browser page to time the refresh.
export const OLD_COUNT = 830;
export async function oldInstall(adapter) {
  const store = createStore(adapter);
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  await adapter.transaction(["exercises", "meta"], "readwrite", async (tx) => {
    for (const seed of SEED_EXERCISES) await tx.put("exercises", { ...seed, name: seed.name.toLowerCase(), secondaryMuscles: [] });
    for (const entry of CATALOG.slice(0, OLD_COUNT)) {
      await tx.put("exercises", { ...catalogEntryToRecord(entry), name: `${entry.name} (v1)`, secondaryMuscles: [], catalogVersion: 1 });
    }
    await tx.put("meta", { key: CATALOG_VERSION_META_KEY, value: { version: 1, conflicts: [], stored: OLD_COUNT } });
  });
  return store;
}

const shipped = (record) => ({ name: record.name, primaryMuscles: record.primaryMuscles, secondaryMuscles: record.secondaryMuscles, equipment: record.equipment, equipmentTags: record.equipmentTags });
async function expectShipped(assert, adapter) {
  const after = await dump(adapter);
  const byId = new Map(after.exercises.map((e) => [e.id, e]));
  for (const entry of CATALOG) assert.deepEqual({ ...shipped(byId.get(entry.id)), catalogVersion: byId.get(entry.id).catalogVersion }, { ...shipped(entry), catalogVersion: CATALOG_VERSION }, entry.id);
  for (const seed of SEED_EXERCISES) assert.deepEqual(shipped(byId.get(seed.id)), shipped(seed), seed.id);
  assert.deepEqual(after.flag, { version: CATALOG_VERSION, conflicts: [], stored: CATALOG_COUNT });
  return after;
}

rule("library v2: a version 1 install takes the whole library in one sync; rest time, notes, customs and history stay; a second sync writes only the flag", async (ctx) => {
  const { assert } = ctx;
  const adapter = ctx.createAdapter();
  const store = await oldInstall(adapter);
  await store.saveExercise(CUSTOM);
  await store.saveExercise({ ...(await store.getExercise(CATALOG[0].id)), defaultRestSeconds: 75, notes: "my cue" });
  await store.saveExercise({ ...(await store.getExercise("seed-pull-up")), defaultRestSeconds: 200, notes: "strict" });
  const details = makeDetails("w9", 1, 2);
  await store.saveWorkoutWithDetails({ ...details.workout, endedAt: "2026-10-22T11:00:00.000Z" }, details.entries.map((e) => ({ ...e, exerciseId: "seed-pull-up" })), details.sets);
  const before = await dump(adapter);
  const result = await createCatalogStore(adapter).syncCatalog(CATALOG, FULL);
  assert.deepEqual([result.added, result.present, result.stored, result.conflicts.length, result.nameClashes.length], [CATALOG_COUNT - OLD_COUNT, OLD_COUNT, CATALOG_COUNT, 0, 0]);
  const after = await expectShipped(assert, adapter);
  assert.deepEqual([after.workouts, after.entries, after.sets], [before.workouts, before.entries, before.sets]);
  assert.deepEqual(after.exercises.find((e) => e.id === CUSTOM.id), CUSTOM);
  for (const [id, rest, notes] of [[CATALOG[0].id, 75, "my cue"], ["seed-pull-up", 200, "strict"]]) {
    const record = after.exercises.find((e) => e.id === id);
    assert.deepEqual([record.defaultRestSeconds, record.notes], [rest, notes], id);
  }
  assert.equal((await store.getWorkoutWithDetails("w9")).entries[0].exerciseId, "seed-pull-up");
  let puts = 0;
  const counting = {
    transaction: (names, mode, fn) => adapter.transaction(names, mode, (tx) => fn({
      get: (...args) => tx.get(...args),
      getAll: (...args) => tx.getAll(...args),
      put: (...args) => { puts += 1; return tx.put(...args); },
    })),
  };
  await createCatalogStore(counting).syncCatalog(CATALOG, FULL);
  assert.equal(puts, 1); // the flag only
  assert.deepEqual(await dump(adapter), after);
});

rule("library v2: a backup from a version 1 install, imported, ends on version 2 with the shipped names and muscles", async (ctx) => {
  const { assert } = ctx;
  const adapter = ctx.createAdapter();
  await oldInstall(adapter);
  const backup = createBackup(adapter);
  const file = await backup.exportToText({ now: "2026-10-24T12:00:00.000Z" });
  await createCatalogStore(adapter).syncCatalog(CATALOG, FULL);
  await backup.importFromText(file, { confirmReplace: true });
  assert.equal((await dump(adapter)).flag, null);
  assert.equal((await createStore(adapter).getExercise("seed-pull-up")).name, "pull-up");
  await createCatalogStore(adapter).syncCatalog(CATALOG, FULL);
  await expectShipped(assert, adapter);
  assert.equal(await createCatalogStore(adapter).catalogIsCurrent(FULL), true);
});

// ---- library version 3 over a version 2 install ----

// The seven one-arm iso-lateral exercises retired in library version 3 (owner's decision, 2026-12-15).
export const RETIRED_IN_V3 = [
  "apogee-one-arm-incline-machine-press", "apogee-one-arm-iso-lateral-chest-press", "apogee-one-arm-iso-lateral-low-row",
  "apogee-one-arm-iso-lateral-pulldown", "apogee-one-arm-iso-lateral-row", "apogee-one-arm-plate-loaded-high-row",
  "apogee-one-arm-plate-loaded-shoulder-press",
];

rule("library v3: a version 2 install keeps the seven retired exercises, with their history, template, rest time and notes, and they stay usable by id", async (ctx) => {
  const { assert } = ctx;
  const adapter = ctx.createAdapter();
  const store = createStore(adapter);
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  // Version 2 as it shipped: the same entries, none retired, catalogVersion 2.
  await adapter.transaction(["exercises", "meta"], "readwrite", async (tx) => {
    for (const entry of CATALOG) await tx.put("exercises", { ...catalogEntryToRecord(entry), catalogVersion: 2, retired: false });
    await tx.put("meta", { key: CATALOG_VERSION_META_KEY, value: { version: 2, conflicts: [], stored: CATALOG_COUNT } });
  });
  const logged = RETIRED_IN_V3[4];
  await store.saveExercise({ ...(await store.getExercise(logged)), defaultRestSeconds: 90, notes: "seat 4" });
  const details = makeDetails("w3", 1, 2);
  await store.saveWorkoutWithDetails({ ...details.workout, endedAt: "2026-12-10T11:00:00.000Z" }, details.entries.map((e) => ({ ...e, exerciseId: logged })), details.sets);
  await store.saveTemplate({ id: "t3", name: "Pull", exercises: [{ exerciseId: logged, setCount: 3 }] });
  const before = await dump(adapter);

  const result = await createCatalogStore(adapter).syncCatalog(CATALOG, FULL);
  assert.deepEqual([result.added, result.present, result.stored, result.conflicts.length, result.nameClashes.length], [0, CATALOG_COUNT, CATALOG_COUNT, 0, 0]);
  const after = await expectShipped(assert, adapter);
  const byId = new Map(after.exercises.map((e) => [e.id, e]));
  assert.deepEqual(after.exercises.filter((e) => e.retired === true).map((e) => e.id).sort(), [...RETIRED_IN_V3].sort());
  for (const id of RETIRED_IN_V3) {
    const was = before.exercises.find((e) => e.id === id);
    assert.deepEqual([byId.get(id).name, byId.get(id).primaryMuscles, byId.get(id).secondaryMuscles], [was.name, was.primaryMuscles, was.secondaryMuscles], id);
  }
  assert.deepEqual([byId.get(logged).defaultRestSeconds, byId.get(logged).notes], [90, "seat 4"]);
  assert.deepEqual([after.workouts, after.entries, after.sets], [before.workouts, before.entries, before.sets]);
  const workout = await store.getWorkoutWithDetails("w3");
  assert.equal(workout.entries[0].exerciseId, logged);
  assert.deepEqual((await store.getTemplate("t3")).exercises, [{ exerciseId: logged, setCount: 3 }]);
  assert.equal(await createCatalogStore(adapter).catalogIsCurrent(FULL), true);
});
