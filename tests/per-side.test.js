import test from "node:test";
import assert from "node:assert/strict";
import { CATALOG } from "../src/catalog/catalog.js";
import { weightEntry, weightNote } from "../src/domain/per-side.js";
import { sessionsFor, recordsOf } from "../src/domain/exercise-report.js";
import { SEED_EXERCISES } from "../src/domain/seed.js";
import { LIFTS } from "../src/domain/rankings.js";

const named = (name) => CATALOG.find((exercise) => exercise.name === name);

// A wrong factor silently doubles or halves a volume total, so one of each kind is pinned.
test("how many times a set's weight and reps are lifted", () => {
  const expected = {
    "Dumbbell Bench Press": 2, "One-Arm Dumbbell Row": 2, "Alternating Dumbbell Curl": 2, "Dumbbell Walking Lunge": 4,
    "Dumbbell Goblet Squat": 1, "Dumbbell Pullover": 1, "Goblet Reverse Lunge": 2, "Barbell Lunge": 2,
    "Iso-Lateral Leg Press": 2, "Cable Fly (Low to High)": 2, "One-Arm Cable Curl": 2,
  };
  for (const [name, times] of Object.entries(expected)) assert.equal(weightEntry(named(name)).times, times, name);
  assert.equal(weightEntry(CATALOG.find((exercise) => exercise.id === "Barbell_Squat")).times, 1);
});

test("the weight note names one side, and a custom exercise is left alone", () => {
  assert.equal(weightNote(named("Dumbbell Bench Press")), "Weight of one dumbbell");
  assert.equal(weightNote(named("One-Arm Dumbbell Row")), "Weight of one dumbbell · reps are each side");
  assert.equal(weightNote(named("Barbell Lunge")), "Reps are each side");
  assert.equal(weightNote(named("Dumbbell Goblet Squat")), null);
  assert.deepEqual(weightEntry({ ...named("Dumbbell Bench Press"), isCustom: true }), { weight: null, eachSide: false, times: 1 });
});

test("volume counts both sides, while the records keep the weight that was typed", () => {
  const sets = [{ id: "s", workoutId: "w", exerciseId: "e", completedAt: "2026-12-01T10:00:00.000Z", order: 0, reps: 10, weightValue: 30, weightUnit: "lb", isWarmup: false }];
  const sessions = sessionsFor(sets, "lb", 2);
  assert.equal(sessions[0].volume, 600);
  assert.equal(sessions[0].best.weight, 30);
  assert.equal(recordsOf(sets, sessions, "lb").byReps[0].weight, 30);
});

// Rankings compares the typed weight with a lift's cutoffs, which are for one dumbbell on these lifts and for the whole load
// on all others. An exercise on the wrong side of that would rank twice as high or half as high.
test("a lift that sets a rank is typed the way its cutoffs are meant: one dumbbell on the dumbbell lifts, all of it on the rest", () => {
  for (const { each, exercises } of Object.values(LIFTS)) {
    for (const id of exercises) assert.equal(weightEntry(CATALOG.find((exercise) => exercise.id === id) ?? SEED_EXERCISES.find((exercise) => exercise.id === id)).weight, each ? "dumbbell" : null, id);
  }
});
