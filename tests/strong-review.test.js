// The Strong import screen's starting choices and mapping (src/importers/strong-review.js). Every row is made up.
import test from "node:test";
import assert from "node:assert/strict";
import { SEED_EXERCISES } from "../src/domain/seed.js";
import { CATALOG } from "../src/catalog/catalog.js";
import { catalogEntryToRecord } from "../src/domain/builtin.js";
import { createExercise } from "../src/domain/model.js";
import { parseStrongCsv, buildStrongPlan, strongExerciseId } from "../src/importers/strong.js";
import { samePlan } from "../src/importers/strong-apply.js";
import { reviewRows, mappingOf, needsChoice, dropMissing, heaviestLift, existing } from "../src/importers/strong-review.js";

const LIBRARY = [...SEED_EXERCISES, ...CATALOG.map(catalogEntryToRecord)];
const file = (...sets) => parseStrongCsv(["Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,RPE",
  ...sets.map(([name, weight = 20, marker = 1]) => `2025-01-10 08:00:00,A,30m,"${name}",${marker},${weight},5,0,0,`)].join("\n"));
const hidden = (id, name) => ({ ...createExercise({ id, name, primaryMuscles: ["biceps"], secondaryMuscles: [], equipmentTags: [], isCustom: true }), retired: true });

test("strong review: a sure name starts on its exercise, a guess asks for a look, an unknown one needs muscles, a taken name needs a choice", async () => {
  const early = hidden(await strongExerciseId("earlier thing"), "Earlier Thing"); // made by an earlier import, then hidden
  const rows = await reviewRows(file(["Squat (Barbell)"], ["Chest Fly"], ["Zzz Unknown Thing"], ["Hidden Lift"], ["Earlier Thing"]), [...LIBRARY, hidden("mine", "Hidden Lift"), early]);
  const of = (name) => rows.find((row) => row.name === name);
  assert.deepEqual([of("Squat (Barbell)").choice, of("Squat (Barbell)").sure], [existing("seed-barbell-squat"), true]);
  assert.deepEqual([of("Chest Fly").choice, of("Chest Fly").sure], [existing("Butterfly"), false]);
  assert.deepEqual([of("Zzz Unknown Thing").choice.kind, needsChoice(of("Zzz Unknown Thing"))], ["custom", true]);
  assert.deepEqual([of("Hidden Lift").choice, of("Hidden Lift").canOwn], [null, false]);
  assert.equal(of("Earlier Thing").canOwn, true);
});

test("strong review: the stand-in used for the numbers can never be imported, and a choice whose exercise is gone must be made again", async () => {
  const parsed = file(["Squat (Barbell)"], ["Zzz Unknown Thing"]);
  const rows = await reviewRows(parsed, LIBRARY);
  const context = { exercises: LIBRARY, workoutIds: [] };
  const plan = (mapping) => buildStrongPlan({ parsed, unit: "lb", mapping, existing: context });
  const shown = await plan(mappingOf(rows, { draft: true }));
  assert.deepEqual([shown.ok, shown.report.sets], [true, 2]);
  assert.equal(samePlan(shown, await plan(mappingOf(rows))), false);
  rows.find((row) => row.name === "Zzz Unknown Thing").muscles = ["biceps"];
  assert.equal((await plan(mappingOf(rows))).ok, true);
  dropMissing(rows, LIBRARY.filter((exercise) => exercise.id !== "seed-barbell-squat"));
  assert.ok(needsChoice(rows.find((row) => row.name === "Squat (Barbell)")));
});

test("strong review: lb or kg is checked against the heaviest working set of the most used barbell lift, never a warm-up", async () => {
  const parsed = file(["Leg Press (Machine)", 400], ["Leg Press (Machine)", 400, 2], ["Leg Press (Machine)", 400, 3], ["Squat (Barbell)", 300, "W"], ["Squat (Barbell)", 185], ["Squat (Barbell)", 205, 2]);
  assert.deepEqual(heaviestLift(parsed, await reviewRows(parsed, LIBRARY)), { key: "squat (barbell)", weight: 205 });
  const none = file(["Plank Hold", 0]);
  assert.equal(heaviestLift(none, await reviewRows(none, LIBRARY)), null);
});
