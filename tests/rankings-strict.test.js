// The rules of 0.147 that keep ranks honest: what counts, what decides, and what a rank may not do.
import test from "node:test";
import assert from "node:assert/strict";
import { CATALOG } from "../src/catalog/catalog.js";
import { SEED_EXERCISES } from "../src/domain/seed.js";
import { LIFTS, MUSCLE_LIFTS, buildRankings, cutoffsFor, normalizeRankings, repFactor } from "../src/domain/rankings.js";

const NOW = Date.parse("2026-12-30T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const man = normalizeRankings({ on: true, standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: "24-39" });
let id = 0;
const set = (lift, weightValue, reps, days = 5) => ({ id: `s${++id}`, workoutId: "w", exerciseId: LIFTS[lift].exercises[0], reps, weightValue, weightUnit: "lb", isWarmup: false, completedAt: new Date(NOW - days * DAY).toISOString() });
const build = (...sets) => buildRankings({ sets, prefs: man, unit: "lb", now: NOW });
const again = (one, days) => ({ ...one, id: `s${++id}`, workoutId: `w${days}`, completedAt: new Date(NOW - days * DAY).toISOString() });
const twice = (...sets) => sets.flatMap((one) => [one, again(one, 20)]); // in two workouts, so the lift is settled
const of = (built, muscle) => built.muscles.find((row) => row.muscle === muscle);

test("strict ranks: sets older than 60 days keep a muscle's last rank, marked stale, and count for nothing overall", () => {
  const current = [set("bench", 225, 1), set("squat", 300, 1), set("deadlift", 400, 1)];
  const built = build(...current, set("standingCalf", 400, 12, 61), set("standingCalf", 600, 12, 200));
  const calves = of(built, "calves");
  assert.deepEqual([calves.stale, calves.lift, calves.result.set.weightValue], [true, "standingCalf", 400], "the last 60 days of training it, not its best ever");
  assert.deepEqual(built.overall, build(...current).overall);
  assert.equal(built.lifts, 3);
  assert.equal(of(build(set("standingCalf", 400, 12, 59)), "calves").stale, false);
  const back = of(build(set("standingCalf", 400, 12, 61), set("standingCalf", 200, 12, 1)), "calves");
  assert.deepEqual([back.stale, back.result.set.weightValue], [false, 200], "one new set brings it back, at what it shows");
});

test("strict ranks: a rough estimate never decides over a better standard trained in two workouts, and alone can give the top rank", () => {
  const fly = of(build(...twice(set("bench", 200, 1)), set("chestFlyMachine", 900, 12)), "chest");
  assert.deepEqual([fly.lift, fly.result.rank], ["bench", 3]);
  const alone = of(build(set("chestFlyMachine", 900, 12)), "chest").result;
  assert.deepEqual([alone.rank, alone.next], [6, null]);
  assert.equal(of(build(set("standingCalf", 900, 12)), "calves").result.rank, 6, "nothing better exists for calves, so the top stays in reach");
});

test("strict ranks: many rough lifts can't carry the overall rank over the judged ones, and without any they can reach the top", () => {
  const rough = Object.keys(LIFTS).filter((lift) => LIFTS[lift].trust === "inferred").map((lift) => set(lift, 2000, 12));
  const big = twice(set("bench", 200, 1), set("squat", 300, 1), set("deadlift", 350, 1));
  assert.equal(build(...big).overall.rank, 3);
  assert.ok(build(...big, ...rough).overall.rank <= 4);
  assert.equal(build(...rough).overall.rank, 6);
});

test("strict ranks: a longer set never reads lower, reads below Epley past 10 reps, and stops growing at 20", () => {
  for (let reps = 2; reps <= 20; reps += 1) assert.ok(repFactor(reps) > repFactor(reps - 1), `${reps}`);
  assert.ok(repFactor(15) < 1.5 && repFactor(15) > repFactor(10));
  assert.equal(repFactor(60), repFactor(20));
  const abductors = (weight, reps) => of(build(set("abduction", weight, reps)), "abductors").result.e1rm;
  assert.equal(abductors(210, 12), 210, "a set of 12 is compared as it is");
  assert.ok(abductors(210, 20) > 210);
});

test("strict ranks: no judged cutoff asks for less than it did in 0.146", () => {
  const before = { bench: [131, 175, 219, 277, 342], squat: [194, 259, 324, 415, 514] };
  for (const [lift, old] of Object.entries(before)) cutoffsFor(lift, man, "lb").forEach((cutoff, i) => assert.ok(cutoff >= old[i], `${lift} ${i + 2}`));
});

test("strict ranks: one easy set of a better lift doesn't decide a muscle's rank, a second workout with it does", () => {
  const machine = set("legExtension", 200, 12);
  const light = set("squat", 135, 1);
  assert.equal(of(build(machine, light), "quads").lift, "legExtension");
  assert.equal(of(build(machine, light, { ...light, id: "same" }), "quads").lift, "legExtension", "two sets of one workout are still one workout");
  assert.equal(of(build(machine, light, again(light, 20)), "quads").lift, "squat");
  assert.equal(of(build(machine, light, again(light, 70)), "quads").lift, "legExtension", "a workout from before the 60 days settles nothing");
  assert.equal(of(build(machine, set("squat", 300, 1)), "quads").lift, "squat", "less than a rank behind, one set is enough");
});

test("strict ranks: one easy set of a lift leaves the overall rank as it was, and a good one counts at once", () => {
  const usual = twice(set("bench", 250, 1), set("squat", 370, 1), set("pulldown", 235, 1));
  const before = build(...usual);
  const easy = build(...usual, set("deadlift", 135, 1));
  assert.deepEqual([easy.overall, easy.lifts], [before.overall, 3]);
  assert.equal(build(...usual, set("deadlift", 450, 1)).lifts, 4);
  const low = build(...usual, set("deadlift", 135, 1), again(set("deadlift", 135, 1), 20));
  assert.ok(low.overall.rank < before.overall.rank, "from the second workout it counts");
});

test("strict ranks: sets logged as easy (RIR 4 or more) never settle a lift, and RIR never raises an estimate", () => {
  const machine = set("legExtension", 200, 12);
  const light = (rir, days) => ({ ...again(set("squat", 135, 1), days), rir });
  const quads = (...sets) => of(build(machine, ...sets), "quads");
  assert.equal(quads(light(4, 5), light(5, 12), light(4, 20)).lift, "legExtension");
  assert.equal(quads(light(4, 5), light(3, 12), light(2, 20)).lift, "squat");
  assert.equal(of(build({ ...set("squat", 200, 5), rir: 5 }), "quads").result.e1rm, of(build(set("squat", 200, 5)), "quads").result.e1rm);
});

test("ranks: every lift can give the top rank by itself, at the cutoff that is shown, and just under it says how much is missing", () => {
  for (const [lift, { reps, seconds, body, direct }] of Object.entries(LIFTS)) {
    const top = cutoffsFor(lift, man, "lb")[4];
    const one = (amount) => (seconds === undefined ? set(lift, amount - (body ? 176 : 0), reps) : { ...set(lift, 0, undefined), durationSeconds: amount });
    assert.equal(of(build(one(top)), direct[0]).result.rank, 6, lift);
    const under = of(build(one(top - 0.5)), direct[0]).result;
    assert.deepEqual([under.rank, under.next], [5, top], lift);
  }
});

test("ranks: the weight and the reps shown for a rank do reach it, and a little less does not", () => {
  for (const unit of ["lb", "kg"]) for (const [lift, { seconds, body }] of Object.entries(LIFTS)) if (seconds === undefined) for (const reps of [1, 5, 9, 14]) {
    const rankAt = (weightValue, count) => buildRankings({ sets: [{ ...set(lift, weightValue, count), weightUnit: unit }], prefs: man, unit, now: NOW }).exercises.get(LIFTS[lift].exercises[0]).result;
    const scale = unit === "kg" ? 0.45 : 1;
    for (const weight of [body ? 0 : 10, 22.5, 90, 205].map((value) => value * scale)) {
      const { rank, targets, toGo, repsToGo } = rankAt(weight, reps);
      const about = `${lift} ${weight} ${unit} x ${reps}`;
      targets.forEach((target, i) => assert.ok((target === 0 && !body) || rankAt(target, reps).rank >= i + 2 || (i + 2 <= rank && target === 0), `${about}: rank ${i + 2} at ${target}`));
      if (rank === 6) { assert.deepEqual([toGo, repsToGo], [null, null]); continue; }
      const next = targets[rank - 1];
      assert.ok(next > weight && rankAt(next - (weight < 40 && !body ? 0.5 : 1), reps).rank === rank, `${about}: ${next} is the least`);
      assert.ok(Math.abs(toGo - (next - weight)) < 0.06, about);
      if (repsToGo !== null) assert.deepEqual([rankAt(weight, repsToGo).rank > rank, rankAt(weight, repsToGo - 1).rank], [true, rank], about);
    }
  }
});

test("ranks: a muscle is ranked only by exercises that have it as a primary muscle", () => {
  const primary = new Map([...CATALOG, ...SEED_EXERCISES].map((exercise) => [exercise.id, exercise.primaryMuscles]));
  for (const [lift, { direct, exercises }] of Object.entries(LIFTS)) for (const exercise of exercises) for (const muscle of direct) assert.ok(primary.get(exercise).includes(muscle), `${lift}: ${exercise}, ${muscle}`);
  for (const [muscle, { also }] of Object.entries(MUSCLE_LIFTS)) for (const lift of also) for (const exercise of LIFTS[lift].exercises) assert.ok(primary.get(exercise).includes(muscle), `${lift}: ${exercise}, ${muscle}`);
  const dips = build(set("tricepsDip", 90, 7), set("closeGrip", 185, 5));
  assert.deepEqual([of(dips, "triceps").result === null, of(dips, "chest").result, of(dips, "front_delts").result], [false, null, null]);
});

test("ranks: the squat ranks the glutes only while they have no lift of their own", () => {
  const squats = twice(set("squat", 300, 1));
  assert.equal(of(build(...squats), "glutes").lift, "squat");
  assert.equal(build(...squats).lifts, 1, "one lift, though it ranks two muscles");
  assert.equal(of(build(...squats, set("deadlift", 135, 1)), "glutes").lift, "squat", "one easy deadlift");
  assert.equal(of(build(...squats, ...twice(set("deadlift", 315, 1))), "glutes").lift, "deadlift");
});

test("ranks: no lift is ranked by a load that isn't there, like the help of a band or a machine", () => {
  const known = new Map([...CATALOG, ...SEED_EXERCISES].map((exercise) => [exercise.id, exercise]));
  for (const [lift, { exercises }] of Object.entries(LIFTS)) for (const id of exercises) {
    const exercise = known.get(id);
    assert.ok(!exercise.equipmentTags.includes("resistance_band") && !/assisted|chain|\bband/i.test(exercise.name), `${lift}: ${id}`);
  }
});

test("ranks: weighted variations rank their muscles by their own standard, and a studied lift that is trained still decides", () => {
  const one = (exerciseId, weight, reps) => ({ ...set("bench", weight, reps), exerciseId });
  for (const [exercise, muscle] of [["Incline_Dumbbell_Curl", "biceps"], ["Cable_Crossover", "chest"], ["Good_Morning", "hamstrings"], ["Dumbbell_Lunges", "glutes"], ["Trap_Bar_Deadlift", "quads"], ["Smith_Machine_Squat", "glutes"]]) {
    assert.notEqual(of(build(one(exercise, 60, 10)), muscle).result, null, `${exercise}: ${muscle}`);
  }
  assert.equal(of(build(...twice(set("bench", 200, 1)), one("Cable_Crossover", 200, 12)), "chest").lift, "bench");
});
