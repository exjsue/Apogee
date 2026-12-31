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

test("a plate-loaded machine says to add both sides, without changing what is counted", () => {
  for (const name of ["Plate-Loaded Shoulder Press", "Hack Squat Machine", "V-Squat"]) {
    assert.equal(weightNote(named(name)), "Weight of both sides added", name);
    assert.equal(weightEntry(named(name)).times, 1, name);
  }
  assert.equal(weightNote(named("One-Leg Hack Squat")), "Weight of both sides added · reps are each side");
  assert.equal(weightNote(named("Iso-Lateral Shoulder Press")), "Weight of one side");
  assert.equal(weightNote(named("Plate-Loaded Standing Leg Curl")), "Reps are each side");
  assert.equal(weightNote(named("Machine Chest Press")), null);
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
test("a lift that sets a rank is typed the way its cutoffs are meant: one dumbbell, kettlebell or side where the lift says so, all of it on the rest", () => {
  // One handle or cuff on one cable, or one leg at a time, though the name doesn't say so: the number is one side's.
  const oneHandle = new Set(["apogee-cable-press-around", "apogee-cuff-triceps-pushdown", "apogee-cross-body-cable-triceps-extension", "Cable_Seated_Lateral_Raise", "apogee-cuff-cable-lateral-raise", "apogee-leaning-cable-lateral-raise", "apogee-lying-cable-lateral-raise", "apogee-cross-body-lat-pulldown", "apogee-bayesian-cable-curl", "apogee-bayesian-hammer-curl", "apogee-cross-body-cable-curl", "apogee-kneeling-leg-curl"]);
  const meant = { true: ["dumbbell"], kettlebell: ["kettlebell"], bell: ["dumbbell", "kettlebell"], side: ["side"], undefined: [null] };
  for (const { each, exercises } of Object.values(LIFTS)) for (const id of exercises) {
    const { weight, eachSide } = weightEntry(CATALOG.find((exercise) => exercise.id === id) ?? SEED_EXERCISES.find((exercise) => exercise.id === id));
    assert.ok(meant[each].includes(weight) || (each === "side" && weight === null && (eachSide || oneHandle.has(id))), `${id}: ${each}, ${weight}`);
  }
});
