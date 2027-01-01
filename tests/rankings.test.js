import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { AGE_BRACKETS, LIFTS, MUSCLE_LIFTS, RANKED_MUSCLES, STANDARDS, buildRankings, cutoffsFor, exerciseRank, liftName, normalizeRankings, rankFor } from "../src/domain/rankings.js";
import { createMemoryAdapter } from "../src/storage/memory-adapter.js";
import { createStore } from "../src/storage/store.js";
import { createLogger } from "../src/app/logger.js";
import { DEFAULT_RANK_SET, RANK_COUNT, RANK_SETS, RANK_TABS, rankName, rankSet } from "../src/domain/rank-names.js";
import { CATALOG, MUSCLE_IDS } from "../src/catalog/catalog.js";
import { SEED_EXERCISES, SEED_VERSION } from "../src/domain/seed.js";

const NOW = Date.parse("2026-12-30T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const man = normalizeRankings({ on: true, standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: "24-39" });
let id = 0;
const set = (exerciseId, weightValue, reps, more = {}) => ({ id: `s${++id}`, workoutId: "w", exerciseId, order: 0, reps, weightValue, weightUnit: "lb", isWarmup: false, completedAt: new Date(NOW - 5 * DAY).toISOString(), ...more });
const build = (sets, prefs = man, unit = "lb") => buildRankings({ sets, prefs, unit, now: NOW });
const of = (built, muscle) => built.muscles.find((row) => row.muscle === muscle);
const BENCH = "seed-barbell-bench-press";
const CLOSE = "Close-Grip_Barbell_Bench_Press";
const SQUAT = "seed-barbell-squat";
const UPRIGHT = LIFTS.uprightRow.exercises[0];
const DEADLIFT = "seed-conventional-deadlift";

test("rankings: the cutoffs match the fitted data for a known man, in both units, and an estimate is its share of the bench", () => {
  assert.deepEqual(cutoffsFor("bench", man, "lb"), [131, 175, 245, 310, 363]);
  assert.deepEqual(cutoffsFor("squat", man, "lb"), [194, 259, 364, 464, 546]);
  assert.deepEqual(cutoffsFor("bench", man, "kg"), [60, 79, 111, 140, 165]);
  assert.deepEqual(cutoffsFor("closeGrip", man, "lb"), [124, 166, 232, 294, 344]);
  assert.deepEqual(cutoffsFor("bench", { ...man, bodyWeight: { value: 176 * 0.45359237, unit: "kg" } }, "lb"), cutoffsFor("bench", man, "lb"));
  assert.deepEqual(cutoffsFor("bench", { ...man, age: null }, "lb"), cutoffsFor("bench", man, "lb"), "no age: 24 to 39");
});

test("rankings: for every lift, age, body weight and unit the cutoffs go up from rank to rank", () => {
  for (const { id: standards } of STANDARDS) for (const age of [null, ...AGE_BRACKETS]) for (let kg = 25; kg <= 350; kg += 5) for (const unit of ["kg", "lb"]) for (const lift of Object.keys(LIFTS)) {
    const cutoffs = cutoffsFor(lift, { standards, age, bodyWeight: { value: kg, unit: "kg" } }, unit);
    assert.ok(cutoffs[0] > 0 && cutoffs.every((cutoff, i) => i === 0 || cutoff > cutoffs[i - 1]), `${lift} ${standards} ${age} ${kg} ${unit}: ${cutoffs}`);
  }
});

test("rankings: ages 13 and 14 have cutoffs of their own, below 15 to 17, which are below 18 to 23", () => {
  const boy = (age, kg) => ({ ...man, age, bodyWeight: { value: kg, unit: "kg" } });
  assert.deepEqual(cutoffsFor("bench", boy("13-14", 60), "kg"), [28, 38, 55, 76, 95]);
  assert.ok(cutoffsFor("squat", boy("13-14", 46), "kg")[3] < cutoffsFor("squat", boy("13-14", 54), "kg")[3], "a light body weight still counts");
  for (const { id: standards } of STANDARDS) for (let kg = 35; kg <= 150; kg += 5) for (const lift of ["bench", "squat", "deadlift"]) {
    const [young, middle, older] = ["13-14", "15-17", "18-23"].map((age) => cutoffsFor(lift, { ...boy(age, kg), standards }, "kg"));
    assert.ok(young.every((cutoff, i) => cutoff < middle[i] && middle[i] < older[i]), `${lift} ${standards} ${kg}: ${young} | ${middle} | ${older}`);
  }
});

test("rankings: a cutoff that is reached gives the rank, and just under it does not", () => {
  const cutoffs = [100, 120, 150, 200, 260];
  assert.deepEqual([1, 99.9, 100, 149.9, 150, 200, 259.9, 260, 999].map((e1rm) => rankFor(e1rm, cutoffs).rank), [1, 1, 2, 3, 4, 5, 5, 6, 6]);
  assert.deepEqual(rankFor(175, cutoffs), { rank: 4, progress: 0.5, next: 200, position: 4.5 });
  assert.ok(rankFor(9999, cutoffs).position < 7);
});

test("rankings: only a working set with reps, a weight and a date counts, of any length, whichever unit it was logged in", () => {
  const old = new Date(NOW - 366 * DAY).toISOString();
  const none = build([set(BENCH, 300, 5, { isWarmup: true }), set(BENCH, 300, 5, { completedAt: old }), set(BENCH, 300, 5, { completedAt: null }), set(BENCH, 0, 5), set(BENCH, 300, 0), set("Svend_Press", 300, 5)]);
  assert.deepEqual([of(none, "chest").result.e1rm, of(none, "chest").stale], [350, true], "only the old set is left, as a last rank that counts for nothing");
  assert.equal(none.lifts, 0);
  assert.equal(of(build([set(BENCH, 300, 5, { isWarmup: true }), set(BENCH, 300, 5, { completedAt: null }), set(BENCH, 0, 5), set(BENCH, 300, 0), set("Svend_Press", 300, 5)]), "chest").result, null);
  assert.equal(of(build([set(BENCH, 300, 10)]), "chest").result.e1rm, 400, "a set of 10 counts");
  const kilos = build([set(BENCH, 100, 1, { weightUnit: "kg" }), set(BENCH, 185, 5)]);
  assert.equal(of(kilos, "chest").result.e1rm, 220.5);
  assert.equal(of(kilos, "chest").result.rank, 3);
});

test("rankings: the bench press gives triceps no rank; a close-grip bench does", () => {
  const before = build([set(BENCH, 225, 1)]);
  assert.deepEqual([of(before, "triceps").lift, of(before, "triceps").result, of(before, "chest").result.rank], ["closeGrip", null, 3]);
  const after = build([set(BENCH, 225, 1), set(CLOSE, 130, 1)]);
  assert.deepEqual([of(after, "triceps").lift, of(after, "triceps").result.rank, of(after, "chest").result.rank], ["closeGrip", 2, 3]);
  assert.equal(of(build([]), "triceps").lift, "closeGrip", "with neither, the page asks for the close-grip bench");
});

test("rankings: the overall rank needs three lifts and counts a lift once, however many muscles it ranks", () => {
  const two = [set(BENCH, 225, 1), set(DEADLIFT, 600, 1)];
  assert.equal(build(two).lifts, 2, "bench ranks chest and triceps, the deadlift three muscles");
  assert.equal(build(two).overall, null);
  const three = [...two, set(SQUAT, 200, 1)];
  const { overall, lifts, muscles } = build(three);
  const positions = ["chest", "quads", "glutes"].map((muscle) => of({ muscles }, muscle).result.position);
  assert.equal(lifts, 3);
  assert.ok(Math.abs(overall.rank + overall.progress - (positions[0] + positions[1] + positions[2]) / 3) < 1e-9);
});

test("rankings: a muscle left out counts for nothing; its lift still counts while another of its muscles is in", () => {
  const sets = [set(BENCH, 225, 1), set(SQUAT, 200, 1), set(UPRIGHT, 95, 8)];
  const without = (...excluded) => build(sets, { ...man, excluded });
  assert.deepEqual(without("traps").overall, build(sets).overall);
  assert.notEqual(build(sets).overall, null);
  assert.equal(without("traps", "side_delts").lifts, 2);
  assert.equal(without("traps", "side_delts").overall, null);
  assert.equal(build(sets, { ...man, standards: null }), null, "no details, no ranks");
});

test("rankings: an exercise's page shows its own rank, its muscle's rank, or says why there is none", () => {
  const all = new Map([...CATALOG, ...SEED_EXERCISES].map((exercise) => [exercise.id, exercise]));
  const sets = [set(BENCH, 225, 1), set("Wide-Grip_Barbell_Bench_Press", 140, 1)];
  const kind = (exercise, prefs = man) => exerciseRank(all.get(exercise) ?? exercise, build(sets, prefs));
  assert.deepEqual([kind(BENCH).kind, kind(BENCH).result.rank], ["own", 3]);
  assert.deepEqual([kind("Wide-Grip_Barbell_Bench_Press").kind, kind("Wide-Grip_Barbell_Bench_Press").result.rank], ["own", 2], "from its own sets");
  assert.deepEqual([kind("Svend_Press").kind, kind("Svend_Press").muscle], ["borrowed", "chest"]);
  assert.deepEqual(kind("apogee-cable-romanian-deadlift"), { kind: "unlogged", muscle: "hamstrings", lift: "romanian" });
  assert.equal(kind("Dumbbell_Bench_Press", { ...man, excluded: ["chest"] }).kind, "left-out");
  assert.deepEqual(kind("seed-dumbbell-lateral-raise"), { kind: "unlogged", muscle: "side_delts", lift: "lateralRaise" }, "a lift with a standard asks for itself");
  assert.equal(kind({ id: "x", primaryMuscles: [] }).kind, "no-data");
  assert.equal(kind({ id: "x", baseMovementId: "cardio", primaryMuscles: ["quads"] }), null);
  assert.equal(kind({ id: "x", baseMovementId: "stretch", primaryMuscles: ["chest"] }), null);
});

test("rankings: every ranking exercise and muscle exists, no exercise ranks two lifts, and each name set is complete", () => {
  const ids = Object.values(LIFTS).flatMap(({ exercises }) => exercises);
  const known = new Set([...CATALOG, ...SEED_EXERCISES].map((exercise) => exercise.id));
  assert.deepEqual(ids.filter((exercise) => !known.has(exercise)), []);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...RANKED_MUSCLES].sort(), [...MUSCLE_IDS].sort(), "every muscle of the app");
  const trains = new Map([...CATALOG, ...SEED_EXERCISES].map((exercise) => [exercise.id, exercise.primaryMuscles]));
  for (const [lift, { direct, exercises }] of Object.entries(LIFTS)) for (const exercise of exercises) for (const muscle of direct) assert.ok(trains.get(exercise).includes(muscle), `${lift}: ${exercise} trains ${muscle}`);
  for (const [muscle, { ask, also }] of Object.entries(MUSCLE_LIFTS)) {
    assert.ok(LIFTS[ask].direct.includes(muscle), `${muscle}: ${ask} ranks it`);
    for (const lift of also) assert.ok(LIFTS[lift] !== undefined && !LIFTS[lift].direct.includes(muscle), `${muscle}: ${lift} comes second`);
  }
  const css = fs.readFileSync(new URL("../src/ui/app.css", import.meta.url), "utf8");
  const pictures = fs.readFileSync(new URL("../src/ui/rank-emblem.js", import.meta.url), "utf8");
  for (const { id: name, ranks } of RANK_SETS) {
    assert.equal(ranks.length, RANK_COUNT);
    assert.match(pictures, new RegExp(`^  ${name}: \\[`, "m"));
    for (let rank = 1; rank <= RANK_COUNT; rank += 1) assert.ok(css.includes(`[data-rank="${name}-${rank}"]`), `${name}-${rank} has a colour`);
  }
});

test("rankings: a set with names of its own for women's standards has all six, and every other set keeps the same names", () => {
  for (const { id, ranks, women } of RANK_SETS) {
    const names = (standards) => ranks.map((_, i) => rankName(id, i + 1, standards));
    assert.deepEqual(names("men"), ranks);
    assert.deepEqual(names(null), ranks, `${id}: before the standards are chosen`);
    assert.deepEqual(names("women"), women ?? ranks);
    assert.equal(new Set(names("women")).size, RANK_COUNT);
  }
  assert.equal(rankName("meme", 6, "women"), "Stacy");
});

test("rankings: every name set can be reached and has its rank-ups, and a stored choice keeps its meaning", () => {
  const ids = RANK_SETS.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids.slice(0, 3), ["ascension", "stars", "grades"], "ids that phones have stored since 0.144 stay");
  assert.equal(rankSet("from-a-newer-version").id, DEFAULT_RANK_SET);
  for (const { id } of RANK_TABS) assert.ok(RANK_SETS.some(({ category }) => category === id), `${id} has a set`);
  const motion = fs.readFileSync(new URL("../src/ui/rank-motion.js", import.meta.url), "utf8");
  for (const { id, category } of RANK_SETS) {
    assert.ok(RANK_TABS.some((tab) => tab.id === category), `${id} is under a tab that exists`);
    assert.ok(motion.includes(`${id}: () => import("./rank-scenes/${id}.js")`), `${id} has its scenes`);
  }
});

test("rankings: a bench press, squat and deadlift rank chest, quads and glutes; every other muscle names the lift that ranks it", () => {
  const big = [set(BENCH, 225, 1), set(SQUAT, 200, 1), set(DEADLIFT, 400, 1)];
  const built = build(big);
  assert.deepEqual(built.muscles.filter(({ result }) => result !== null).map(({ muscle }) => muscle).sort(), ["chest", "glutes", "quads"]);
  assert.ok(built.muscles.every(({ muscle, lift }) => LIFTS[lift].direct.includes(muscle)));
  assert.equal(built.lifts, 3);
  for (const muscle of RANKED_MUSCLES) {
    const { reps, ...rest } = set(LIFTS[MUSCLE_LIFTS[muscle].ask].exercises[0], 100, 5);
    const logged = LIFTS[MUSCLE_LIFTS[muscle].ask].seconds === undefined ? { ...rest, reps } : { ...rest, weightValue: 0, durationSeconds: 60 };
    assert.notEqual(of(build([logged]), muscle).result, null, `${muscle}: the lift it asks for ranks it`);
  }
  const raised = build([...big, set("seed-dumbbell-lateral-raise", 10, 12)]);
  assert.deepEqual([of(raised, "side_delts").lift, of(raised, "side_delts").result.rank], ["lateralRaise", 1]);
});

test("rankings: a studied standard decides only when it beats a judged one by its handicap, a rough one never does once the better lift was trained in two workouts, and light work never lowers a rank", () => {
  const benchOnly = of(build([set(BENCH, 225, 1)]), "chest");
  const light = of(build([set(BENCH, 225, 1), set("Machine_Bench_Press", 100, 9), set("Dumbbell_Bench_Press", 30, 9)]), "chest");
  assert.deepEqual([light.lift, light.result.position], ["bench", benchOnly.result.position]);
  const close = of(build([set(BENCH, 225, 1), set("Machine_Bench_Press", 270, 1)]), "chest");
  assert.equal(close.lift, "bench", "less than a rank better");
  const far = of(build([set(BENCH, 225, 1), set(BENCH, 225, 1, { workoutId: "w2" }), set("Machine_Bench_Press", 450, 1)]), "chest");
  assert.equal(far.lift, "bench", "however far it is ahead");
  const smith = (weight) => of(build([set(BENCH, 225, 1), set("Smith_Machine_Bench_Press", weight, 1)]), "chest").lift;
  assert.deepEqual([smith(235), smith(300)], ["bench", "smithBench"]);
});

test("rankings: a hold is ranked by its time, a pull-up counts body weight, and small lifts are compared as sets of 12", () => {
  const hold = (seconds, more) => { const { reps, ...rest } = set("Plank", 0, 1, { durationSeconds: seconds, ...more }); return rest; };
  const abs = (...sets) => of(build(sets), "abs");
  assert.deepEqual([abs(hold(165)).result.rank, abs(hold(164)).result.rank], [4, 3]);
  assert.equal(abs(hold(300, { isWarmup: true })).result, null);
  assert.equal(abs(set("Plank", 0, 10)).result, null, "reps of a plank say nothing");
  assert.equal(of(build([set("seed-pull-up", 0, 5)]), "lats").result.e1rm, 205.3);
  assert.deepEqual([12, 15, 16].map((reps) => of(build([set("seed-dumbbell-lateral-raise", 20, reps)]), "side_delts").result.e1rm), [20, 20.7, 21]);
});

test("rankings: a muscle added later can be left out, and choices stored before it existed still read", () => {
  assert.deepEqual(normalizeRankings({ on: true, excluded: ["quads"] }).excluded, ["quads"]);
  assert.deepEqual(normalizeRankings({ on: true, excluded: ["neck", "calves", "nothing"] }).excluded.sort(), ["calves", "neck"]);
});

test("rankings: a lift that covers several exercises is named as the one that was logged", async () => {
  const store = createStore(createMemoryAdapter());
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  const logger = createLogger(store, { now: () => new Date(NOW) });
  const at = new Date(NOW - 60000).toISOString();
  // The seed list has no stiff-leg deadlift, so one of its curls stands in: history names whatever was logged.
  await store.saveWorkoutWithDetails({ id: "w", startedAt: at, endedAt: at }, [{ id: "e", workoutId: "w", exerciseId: "seed-dumbbell-curl", order: 0 }],
    [{ id: "s", entryId: "e", order: 0, reps: 8, weightValue: 40, weightUnit: "lb", isWarmup: false, completedAt: at }]);
  const [logged] = (await logger.getExerciseHistory()).sets;
  assert.equal(liftName("dumbbellCurl", logged), "Dumbbell Curl");
  assert.equal(liftName("romanian", { exerciseName: "Barbell Stiff-Leg Deadlift" }), "Barbell Stiff-Leg Deadlift");
  assert.equal(liftName("romanian", undefined), "Romanian deadlift");
});
