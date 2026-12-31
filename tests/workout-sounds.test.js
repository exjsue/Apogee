// The workout's sounds: which checked set counts as a new record, and that the rest sound is never played late.
// How they sound is not tested.
import test from "node:test";
import assert from "node:assert/strict";
import { beatsRecord } from "../src/domain/strength.js";
import { armRestSound } from "../src/ui/rest-sound.js";

const set = (id, weightValue, reps, more = {}) => ({
  id, exerciseId: "bench", workoutId: "w", order: 0, weightValue, weightUnit: "kg", reps, isWarmup: false, completedAt: `2026-12-0${more.day ?? 1}T10:00:00.000Z`, ...more,
});

test("new record: only a set that beats what a finished workout held", () => {
  const earlier = [set("a", 100, 5)];
  const beats = (...open) => beatsRecord(earlier, open, open.at(-1).id, "kg");
  assert.equal(beats(set("b", 105, 5, { day: 2 })), true, "heavier");
  assert.equal(beats(set("b", 100, 6, { day: 2 })), true, "a higher estimate at the same weight");
  assert.equal(beats(set("b", 100, 5, { day: 2 })), false, "a tie");
  assert.equal(beats(set("b", 105, 5, { day: 2 }), set("c", 105, 5, { day: 3 })), false, "already beaten in this workout");
  assert.equal(beats(set("b", 140, 5, { day: 2, isWarmup: true })), false, "a warm-up");
  assert.equal(beats(set("b", 140, 5, { day: 2, exerciseId: "squat" })), false, "an exercise done for the first time");
});

test("rest sound: at the end of the rest, never for one that ran out while the app was away, and a new timer replaces it", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let time = 1000;
  let away = false;
  let played = 0;
  const arm = (timer) => armRestSound(timer, { now: () => time, play: () => { played += 1; }, hidden: () => away });
  const run = (ms, jump = ms) => { time += jump; t.mock.timers.tick(ms); };

  arm({ endsAt: time + 5000 });
  run(5000);
  assert.equal(played, 1);
  arm({ endsAt: time + 5000 });
  arm(null); // skipped, or the workout ended
  run(5000);
  arm({ endsAt: time + 5000 });
  run(5000, 60000); // the phone held the timer back
  arm({ endsAt: time + 5000 });
  away = true;
  run(5000);
  assert.equal(played, 1);
});
