// The picker's search over the shipped library: how names are compared, and one row per kind of exercise with the
// variation logged last first. Expected values are written out by hand.

import test from "node:test";
import assert from "node:assert/strict";
import { searchExercises, groupExercises, searchWords } from "../src/domain/search.js";
import { COMMON_EXERCISES } from "../src/domain/common-exercises.js";
import { SEED_EXERCISES, SEED_VERSION } from "../src/domain/seed.js";
import { CATALOG } from "../src/catalog/catalog.js";
import { EXERCISE_INFO } from "../src/catalog/exercise-info.js";
import { catalogEntryToRecord } from "../src/domain/builtin.js";
import { createMemoryAdapter } from "../src/storage/memory-adapter.js";
import { createStore } from "../src/storage/store.js";

const LIBRARY = [...SEED_EXERCISES, ...CATALOG.map(catalogEntryToRecord)];
const idOf = (name) => LIBRARY.find((exercise) => exercise.name === name).id;
const groups = (query, used = {}, filters = {}) => groupExercises(LIBRARY, query, filters, EXERCISE_INFO, new Map(Object.entries(used).map(([name, at]) => [idOf(name), at])));
const top = (query, used, filters) => groups(query, used, filters)[0].shown.map((exercise) => exercise.name);

test("search words: one spelling for plurals, hyphens, spaces and gym shorthand", () => {
  for (const text of ["Pull-Up", "pull up", "pullups", "PULL-UPS"]) assert.deepEqual(searchWords(text), ["pullup"], text);
  assert.deepEqual(searchWords("DB flyes"), ["dumbbell", "fly"]);
  assert.deepEqual(searchWords("RDL"), ["romanian", "deadlift"]);
  assert.deepEqual(searchWords("Captain's Chair"), ["captain", "chair"]);
  assert.deepEqual(searchWords("Triceps press"), ["tricep", "press"]);
  assert.deepEqual(searchWords("  "), []);
});

test("search: old names, common names and shorthand find the exercise first", () => {
  const expected = {
    "butterfly machine": "Machine Chest Fly", "pec deck": "Pec Deck (Forearm Pads)", pullup: "Pull-Up", "lat pulldown": "Lat Pulldown",
    rdl: "Barbell Romanian Deadlift", "t bar row": "Landmine T-Bar Row", skullcrusher: "EZ-Bar Skull Crusher", "thigh adductor": "Hip Adductors",
    "bicep curl": "Dumbbell Curl", "recline curl": "Recline Dumbbell Curl", "smith bulgarian": "Smith Machine Bulgarian Split Squat",
    "lat prayer": "Cable Lat Pullover (Rope)", "reverse pec deck": "Machine Rear Delt Fly", chest: "Barbell Bench Press", ohp: "Barbell Overhead Press",
  };
  for (const [query, name] of Object.entries(expected)) assert.deepEqual(top(query), [name], query);
});

test("search: every old name of a renamed exercise still finds it", () => {
  for (const exercise of LIBRARY) {
    for (const alias of EXERCISE_INFO[exercise.id].aliases) {
      assert.ok(searchExercises(LIBRARY, alias, {}, EXERCISE_INFO).some((found) => found.id === exercise.id), `${alias} -> ${exercise.name}`);
    }
  }
});

test("search: one slip is forgiven only when nothing matches as typed", () => {
  assert.deepEqual(top("bulgarain"), ["Bulgarian Split Squat"]);
  assert.deepEqual(top("romainan deadlift"), ["Barbell Romanian Deadlift"]);
  assert.deepEqual(groups("zzzz"), []);
  assert.deepEqual(groups("?!"), []);
});

test("groups: every match is in exactly one row, and a search for curl is a short list", () => {
  for (const query of ["", "curl", "chest"]) {
    const rows = groups(query);
    const all = rows.flatMap((row) => [...row.shown, ...row.more]).map((exercise) => exercise.id);
    assert.equal(new Set(all).size, all.length);
    assert.deepEqual([...all].sort(), searchExercises(LIBRARY, query, {}, EXERCISE_INFO).map((exercise) => exercise.id).sort());
  }
  assert.equal(groups("").length, 105);
  assert.ok(groups("curl").length < 20);
});

test("groups: the variation logged last leads, the exact name stays visible, and other logged ones follow", () => {
  const used = { "Smith Machine Bulgarian Split Squat": "2026-12-02", "Barbell Bulgarian Split Squat": "2026-12-01" };
  const [row] = groups("bulgarian split squat", used);
  assert.deepEqual(row.shown.map((exercise) => exercise.name), ["Smith Machine Bulgarian Split Squat", "Bulgarian Split Squat"]);
  assert.equal(row.more[0].name, "Barbell Bulgarian Split Squat");
  assert.deepEqual(top("hammer curl", { "Hammer Curl": "2026-12-02" }), ["Hammer Curl"]); // not twice
  assert.deepEqual(top("dumbbell bulgarian", used), ["Bulgarian Split Squat"]); // one that does not match never leads
  assert.deepEqual(top("", used, { muscle: "glutes", equipment: "smith_machine" }).length, 1);
});

test("groups: among equal matches a kind the user has logged comes first, latest first", () => {
  const rows = groups("curl", { "Hammer Curl": "2026-12-01", "Recline Dumbbell Curl": "2026-12-03" });
  assert.deepEqual(rows.slice(0, 3).map((row) => row.shown[0].name), ["Recline Dumbbell Curl", "Hammer Curl", "Dumbbell Curl"]);
});

test("groups: the user's own exercises are rows of their own and come first", () => {
  const mine = { ...LIBRARY[0], id: "mine", name: "My curl", isCustom: true, origin: "custom" };
  const [row] = groupExercises([...LIBRARY, mine], "curl", {}, EXERCISE_INFO);
  assert.deepEqual([row.group, row.shown.map((exercise) => exercise.id), row.more], [null, ["mine"], []]);
});

test("common exercises: each id ships, once, and every kind that counts has one except a few specialist ones", () => {
  assert.equal(new Set(COMMON_EXERCISES).size, COMMON_EXERCISES.length);
  for (const id of COMMON_EXERCISES) assert.ok(id in EXERCISE_INFO, id);
  const covered = new Set(COMMON_EXERCISES.map((id) => EXERCISE_INFO[id].group));
  const missing = [...new Set(Object.values(EXERCISE_INFO).filter((info) => info.count !== false).map((info) => info.group))].filter((group) => !covered.has(group));
  assert.deepEqual(missing.sort(), ["Cardio", "Drills", "Jumps", "Medicine Ball Throws", "Stretching", "Strongman Lifts"]);
});

test("last used: the latest workout wins, and within one workout the later exercise", async () => {
  const store = createStore(createMemoryAdapter());
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  const save = (id, startedAt, ids) => store.saveWorkoutWithDetails({ id, startedAt, endedAt: startedAt }, ids.map((exerciseId, order) => ({ id: `${id}-${order}`, workoutId: id, exerciseId, order })), []);
  await save("new", "2026-12-02T10:00:00.000Z", ["seed-pull-up", "seed-lat-pulldown"]);
  await save("old", "2026-12-01T10:00:00.000Z", ["seed-barbell-row", "seed-pull-up"]);
  const last = await store.listLastUsed();
  assert.deepEqual([...last].sort((a, b) => (a[1] < b[1] ? 1 : -1)).map(([id]) => id), ["seed-lat-pulldown", "seed-pull-up", "seed-barbell-row"]);
});
