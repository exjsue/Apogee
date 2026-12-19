// The owner's reviewed library (tools/exercise-catalog/library.json) applied by the catalog build (lib/library.js):
// what it changes on an entry, what it adds, and every reason it refuses to build. The real file is applied to the real
// build by the fresh-run test in exercise-emit.test.js (needs EXERCISE_CATALOG_INPUT).

import { test } from "node:test";
import assert from "node:assert/strict";
import { applyLibrary } from "../tools/exercise-catalog/lib/library.js";
import { loadVocabulary } from "../tools/exercise-catalog/lib/vocabulary.js";

const vocabulary = loadVocabulary();
const ENTRY = {
  id: "Old_Press", name: "Old Press", baseMovementId: "bench-press", equipment: "barbell", equipmentTags: ["barbell", "bench"],
  variations: ["incline"], primaryMuscles: ["chest"], secondaryMuscles: ["triceps"], origin: "upstream", retired: false,
};
const SEED = { id: "seed-curl", name: "Curl", primaryMuscles: ["biceps"], secondaryMuscles: [] };
const listed = (overrides = []) => ({
  format: 1,
  exercises: [
    { id: "Old_Press", name: "Incline Press", group: "Press", primary: ["triceps", "chest"], secondary: [], aliases: ["incline"], equipment: "dumbbell" },
    { id: "seed-curl", name: "Curl", group: "Curl", primary: ["biceps"], secondary: [], aliases: [] },
    { id: "apogee-new-stretch", name: "New Stretch", group: "Stretching", primary: ["hamstrings"], secondary: ["calves"], aliases: [], count: false, new: true, base: "stretch", equipment: "bodyweight" },
    ...overrides,
  ],
});
const apply = (library) => applyLibrary({ library, entries: [ENTRY], seeds: [SEED], vocabulary });

test("library: names and muscles win in the library's order, equipment and its tags follow a correction, new entries are authored, info covers every id", () => {
  const { entries, info, problems } = apply(listed());
  assert.deepEqual(problems, []);
  assert.deepEqual(entries.map((e) => e.id), ["Old_Press", "apogee-new-stretch"]);
  const [press, added] = entries;
  assert.deepEqual([press.name, press.primaryMuscles, press.secondaryMuscles, press.equipment, press.equipmentTags], ["Incline Press", ["triceps", "chest"], [], "dumbbell", ["bench", "dumbbell"]]);
  assert.deepEqual([press.baseMovementId, press.variations, press.origin, press.retired], ["bench-press", ["incline"], "upstream", false]);
  assert.deepEqual([added.origin, added.baseMovementId, added.equipment, added.equipmentTags, added.variations, added.retired], ["authored", "stretch", "bodyweight", ["bodyweight"], [], false]);
  assert.deepEqual(info, {
    "Old_Press": { group: "Press", aliases: ["incline"] },
    "apogee-new-stretch": { group: "Stretching", aliases: [], count: false },
    "seed-curl": { group: "Curl", aliases: [] },
  });
});

test("library: every refusal is reported together and nothing is applied", () => {
  const without = (id) => ({ format: 1, exercises: listed().exercises.filter((x) => x.id !== id) });
  const cases = [
    [without("Old_Press"), /catalog id "Old_Press" is missing/],
    [without("seed-curl"), /seed id "seed-curl" is missing/],
    [listed([{ id: "apogee-x", name: "incline press", group: "G", primary: ["chest"], secondary: [], aliases: [], new: true, base: "fly", equipment: "cable" }]), /also used by Old_Press/],
    [listed([{ id: "Old_Press", name: "Other", group: "G", primary: ["chest"], secondary: [], aliases: [] }]), /the id appears twice/],
    [listed([{ id: "apogee-y", name: "Y", group: "G", primary: ["pecs"], secondary: [], aliases: [], new: true, base: "fly", equipment: "cable" }]), /muscle "pecs"/],
    [listed([{ id: "apogee-y", name: "Y", group: "G", primary: ["chest"], secondary: ["chest"], aliases: [], new: true, base: "fly", equipment: "cable" }]), /both primary and secondary/],
    [listed([{ id: "apogee-y", name: "Y", group: "G", primary: [], secondary: [], aliases: [], new: true, base: "fly", equipment: "cable" }]), /no primary muscle/],
    [listed([{ id: "Not_Known", name: "Y", group: "G", primary: ["chest"], secondary: [], aliases: [] }]), /not a catalog or seed id/],
    [listed([{ id: "New_Upper", name: "Y", group: "G", primary: ["chest"], secondary: [], aliases: [], new: true, base: "fly", equipment: "cable" }]), /must start with apogee-/],
    [listed([{ id: "apogee-y", name: "Y", group: "G", primary: ["chest"], secondary: [], aliases: [], new: true, base: "juggling", equipment: "cable" }]), /base movement "juggling"/],
    [listed([{ id: "apogee-y", name: "Y", group: "G", primary: ["chest"], secondary: [], aliases: [], new: true, base: "fly", equipment: "anvil" }]), /equipment "anvil"/],
    [listed([{ id: "apogee-y", name: "Y", group: "G", primary: ["chest"], secondary: [], aliases: [], count: true, new: true, base: "fly", equipment: "cable" }]), /count may only be false/],
    [{ format: 1, exercises: listed().exercises.map((x) => (x.id === "seed-curl" ? { ...x, name: "Biceps Curl" } : x)) }, /seed\.js must have the same name/],
    [{ format: 1, exercises: listed().exercises.map((x) => (x.id === "Old_Press" ? { ...x, new: true, base: "fly" } : x)) }, /marked new, but the id already exists/],
    [{ format: 2, exercises: [] }, /not a format 1 file/],
  ];
  for (const [library, pattern] of cases) {
    const { entries, problems } = apply(library);
    assert.deepEqual(entries, [], String(pattern));
    assert.ok(problems.some((p) => pattern.test(p)), `${pattern}: ${problems.join(" | ")}`);
  }
});

test("library: retired: true keeps a new or existing entry with its name and muscles, marked retired; anything else, or on a seed, is refused", () => {
  const library = listed();
  library.exercises[0] = { ...library.exercises[0], retired: true };
  library.exercises[2] = { ...library.exercises[2], retired: true };
  const { entries, info, problems } = apply(library);
  assert.deepEqual(problems, []);
  assert.deepEqual(entries.map((e) => [e.id, e.name, e.primaryMuscles, e.retired]), [
    ["Old_Press", "Incline Press", ["triceps", "chest"], true],
    ["apogee-new-stretch", "New Stretch", ["hamstrings"], true],
  ]);
  assert.deepEqual(Object.keys(info), ["Old_Press", "apogee-new-stretch", "seed-curl"]);
  const refused = listed();
  refused.exercises[0] = { ...refused.exercises[0], retired: false };
  refused.exercises[1] = { ...refused.exercises[1], retired: true };
  const result = apply(refused);
  assert.deepEqual(result.entries, []);
  assert.equal(result.problems.length, 2);
  assert.match(result.problems[0], /Old_Press.*retired may only be true/);
  assert.match(result.problems[1], /seed-curl.*a seed cannot be retired/);
});
