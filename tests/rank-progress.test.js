// The next target and the rank-ups of a finished workout (src/domain/rank-progress.js).
import test from "node:test";
import assert from "node:assert/strict";
import { LIFTS, STANDARDS, buildRankings, cutoffsFor, normalizeRankings, rankFor } from "../src/domain/rankings.js";
import { firstRanks, mayBeFirst, nearestTargets, nextTarget, rankUps, targetFor } from "../src/domain/rank-progress.js";

const NOW = Date.parse("2026-12-30T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const man = normalizeRankings({ on: true, standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: "24-39" });
let id = 0;
const set = (lift, weightValue, reps, days = 5, more = {}) => ({ id: `s${++id}`, workoutId: `w${days}`, exerciseId: LIFTS[lift].exercises[0], reps, weightValue, weightUnit: "lb", isWarmup: false, completedAt: new Date(NOW - days * DAY).toISOString(), ...more });
const build = (sets, prefs = man, unit = "lb") => buildRankings({ sets, prefs, unit, now: NOW });
const of = (built, muscle) => built.muscles.find((row) => row.muscle === muscle);
const ups = (sets, prefs = man) => rankUps({ sets, workoutId: "w0", prefs, unit: "lb", now: NOW });
const firsts = (sets, prefs = man) => firstRanks({ sets, workoutId: "w0", prefs, unit: "lb", now: NOW });
const named = (list) => list.map(({ muscles, from, rank }) => [muscles?.join(" ") ?? "overall", from, rank]);

test("next target: more weight for the same reps, or a few more reps, and never under 5 reps", () => {
  const { result } = of(build([set("bench", 195, 6)]), "chest");
  assert.deepEqual(nextTarget("bench", result, man, "lb"), { rank: 4, options: [{ weight: 205, reps: 6 }, { weight: 195, reps: 8 }], best: { weight: 195, reps: 6 }, first: null });
  const single = nextTarget("bench", of(build([set("bench", 230, 1)]), "chest").result, man, "lb");
  assert.deepEqual(single.options, [{ weight: 210, reps: 5 }], "a heavy single is answered with a set of 5");
  const far = nextTarget("bench", of(build([set("bench", 205, 6)]), "chest").result, man, "lb");
  assert.deepEqual([far.options, far.first], [[{ weight: 260, reps: 6 }], { weight: 205, reps: 7 }]);
  assert.equal(nextTarget("bench", of(build([set("bench", 400, 1)]), "chest").result, man, "lb"), null, "nothing above the top rank");
});

test("next target: for every lift, standard and unit, doing what it says gives exactly the promised rank", () => {
  for (const { id: standards } of STANDARDS) for (const unit of ["lb", "kg"]) for (const [lift, { seconds, body, exercises }] of Object.entries(LIFTS)) {
    const prefs = { ...man, standards };
    const cutoffs = cutoffsFor(lift, prefs, unit);
    for (const reps of [1, 8, 14, 20]) for (const share of [0.7, 1.15, 1.6]) {
      const mine = seconds !== undefined ? { reps: null, weightValue: null, weightUnit: null, durationSeconds: Math.round(cutoffs[1] * share) }
        : { reps, weightUnit: unit, weightValue: body ? 0 : Math.max(1, Math.round(cutoffs[1] * share * 0.7)) };
      const before = build([set(lift, 0, 1, 5, mine)], prefs, unit).exercises.get(exercises[0])?.result;
      if (before === undefined || before.next === null) continue;
      const target = nextTarget(lift, before, prefs, unit);
      for (const option of target.options) {
        const done = seconds !== undefined ? { ...mine, durationSeconds: option.seconds } : { reps: option.reps, weightValue: option.weight, weightUnit: unit };
        const after = build([set(lift, 0, 1, 5, done)], prefs, unit).exercises.get(exercises[0]).result;
        assert.ok(after.rank >= target.rank, `${lift} ${standards} ${unit} ${JSON.stringify(option)}: ${after.rank}, not ${target.rank}`);
        assert.ok(option.reps === undefined || (option.reps >= 5 && option.reps <= 20), lift);
      }
    }
  }
});

test("nearest targets: the closest first, one row for a lift that ranks several muscles, and none that is stale or left out", () => {
  const built = build([set("bench", 195, 6), set("uprightRow", 100, 8), set("deadlift", 460, 5), set("squat", 200, 3, 90)], { ...man, excluded: ["glutes"] });
  assert.deepEqual(nearestTargets(built, man, "lb").map(({ lift, muscles }) => [lift, muscles]), [["bench", ["chest"]], ["uprightRow", ["side_delts", "traps"]]]);
});

test("target while logging: it says when a checked set reaches the rank, and is silent for a lift that ranks nothing", () => {
  const past = [set("bench", 195, 6)];
  const data = { built: build(past), sets: past, prefs: man, unit: "lb", now: NOW };
  const at = (...sets) => targetFor(LIFTS.bench.exercises[0], sets, data);
  assert.equal(at().reached, null);
  assert.equal(at(set("bench", 200, 6, 0)).reached, null);
  assert.equal(at(set("bench", 205, 6, 0, { isWarmup: true })).reached, null, "a warm-up counts for no rank");
  assert.equal(at(set("bench", 205, 6, 0)).reached, 4);
  assert.equal(at(set("bench", 320, 3, 0)).reached, rankFor(352, cutoffsFor("bench", man, "lb")).rank);
  assert.equal(targetFor(LIFTS.squat.exercises[0], [], data), null);
});

test("rank-ups: only what this workout raised, by the same rules for before and after", () => {
  const past = [set("bench", 195, 6), set("squat", 200, 5), set("deadlift", 380, 5)];
  assert.deepEqual(named(ups([...past, set("bench", 205, 6, 0)]).shown), [["chest", 3, 4]]);
  assert.deepEqual(ups([...past, set("bench", 185, 6, 0)]), { shown: [], again: [] }, "nothing rose");
  assert.deepEqual(ups([...past, set("bench", 205, 6, 0)], { ...man, excluded: ["chest"] }), { shown: [], again: [] }, "left out");
  assert.deepEqual(ups([...past, set("bench", 205, 6, 0)], { ...man, bodyWeight: null }), { shown: [], again: [] }, "no details, no ranks");
  const rows = [set("uprightRow", 100, 8), set("uprightRow", 160, 8, 0)];
  const { shown } = ups(rows);
  assert.deepEqual([shown.length, shown[0].muscles, shown[0].set.id], [1, ["side_delts", "traps"], rows[1].id], "one lift, one rise for its two muscles");
  assert.deepEqual(named(ups([...past, set("squat", 260, 5, 0)]).shown), [["quads", 2, 3]], "glutes are ranked by the deadlift, so a squat raises only the quads");
});

test("rank-ups: the first rank of a muscle and one that comes back after 60 days are no rise", () => {
  assert.deepEqual(ups([set("bench", 250, 5, 0)]), { shown: [], again: [] });
  assert.deepEqual(ups([set("bench", 185, 5, 70), set("bench", 250, 5, 0)]), { shown: [], again: [] });
});

test("rank-ups: a rank that was held before and lost is not shown as new", () => {
  const sets = [set("bench", 205, 6, 100), set("bench", 185, 6, 20), set("bench", 205, 6, 0)];
  const { shown, again } = ups(sets);
  assert.deepEqual([named(shown), named(again)], [[], [["chest", 3, 4]]]);
  assert.deepEqual(named(ups(sets.slice(1)).shown), [["chest", 3, 4]], "without the old set it is the first time");
});

test("rank-ups: the overall rank comes first, and stands beside the muscles that raised it", () => {
  const past = [set("bench", 240, 1), set("squat", 355, 1), set("deadlift", 430, 1)];
  const { shown } = ups([...past, set("bench", 250, 1, 0), set("squat", 370, 1, 0), set("deadlift", 440, 1, 0)]);
  assert.deepEqual(named(shown)[0], ["overall", 3, 4]);
  assert.equal(shown.length, 4);
});

test("first ranks: every muscle this workout ranked for the first time ever, one entry for each rank, and the first overall rank before them", () => {
  const list = (found) => found.map(({ muscles, rank, lifts, lift }) => [muscles?.join(" ") ?? "overall", rank, lifts, lift]);
  assert.deepEqual(list(firsts([set("bench", 205, 6, 0)])), [["chest", 4, 1, "bench"]]);
  const three = [set("bench", 205, 6, 0), set("squat", 200, 5, 0), set("deadlift", 380, 5, 0)];
  const found = firsts(three);
  const built = build(three);
  assert.deepEqual([found[0].muscles, found[0].rank, found[0].lifts], [null, built.overall.rank, 3]);
  const rest = found.slice(1);
  assert.deepEqual(rest.map(({ rank }) => rank), [...new Set(rest.map(({ rank }) => rank))].sort((a, b) => b - a), "each rank once, the highest first");
  assert.deepEqual(rest.flatMap(({ muscles }) => muscles).sort(), built.muscles.filter(({ result }) => result !== null).map(({ muscle }) => muscle).sort());
  assert.ok(rest.every(({ rank, muscles }) => muscles.every((muscle) => of(built, muscle).result.rank === rank)));
  assert.ok(rest.every(({ lifts, lift, set: best }) => (lifts === 1) === (lift !== null && best !== null)));
});

test("first ranks: happen once, so none for a muscle ranked before, also long ago, left out, or without the details", () => {
  const today = set("bench", 250, 5, 0);
  assert.deepEqual(firsts([set("bench", 185, 5, 5), today]), []);
  assert.deepEqual(firsts([set("bench", 185, 5, 400), today]), [], "back after more than 60 days");
  assert.deepEqual(firsts([today], { ...man, excluded: ["chest"] }), []);
  assert.deepEqual(firsts([today], { ...man, bodyWeight: null }), []);
  assert.deepEqual(firsts([set("bench", 250, 5, 0, { isWarmup: true })]), [], "a warm-up counts for no rank");
  const old = ["bench", "squat", "deadlift"].map((lift) => set(lift, 200, 5, 100));
  assert.deepEqual(firsts([...old, ...["bench", "squat", "deadlift"].map((lift) => set(lift, 200, 5, 0))]), [], "an overall rank that came back is no first");
  const two = [set("bench", 205, 6), set("squat", 200, 5)];
  assert.deepEqual(firsts([...two, set("uprightRow", 100, 8, 0)]).map(({ muscles }) => muscles === null), [true, false], "the third lift brings the first overall rank");
});

test("first ranks: the hint while logging covers every lift that can give one", () => {
  for (const [lift, { exercises, seconds }] of Object.entries(LIFTS)) {
    const done = seconds === undefined ? set(lift, 100, 5, 0) : set(lift, null, undefined, 0, { weightUnit: null, durationSeconds: 60 });
    assert.ok(firsts([done]).length > 0 && mayBeFirst(build([]), [exercises[0]]), lift);
  }
  assert.equal(mayBeFirst(build([set("bench", 205, 6)]), [LIFTS.bench.exercises[0], "seed-none"]), false);
});

test("reset: only sets from then on count, first ranks and rank-ups come again, and without it all is as before", () => {
  const reset = { ...man, since: new Date(NOW - 3 * DAY).toISOString() };
  const old = [set("bench", 300, 5, 5), set("squat", 300, 5, 5), set("deadlift", 400, 5, 100)];
  assert.ok(build(old, reset).muscles.every(({ result }) => result === null), "no rank, and no last rank either");
  assert.equal(build(old, reset).overall, null);
  assert.equal(of(build([...old, set("bench", 135, 5, 3)], reset), "chest").result.set.weightValue, 135, "a set at that very moment counts, the better one before it does not");
  const today = set("bench", 205, 5, 0);
  assert.deepEqual(firsts([...old, today], reset).map(({ muscles }) => muscles), [["chest"]]);
  assert.deepEqual(firsts([...old, today]), []);
  const climbed = [...old, set("bench", 135, 5, 2), today];
  assert.deepEqual(named(ups(climbed, reset).shown).map(([who]) => who), ["chest"], "a rank held only before the reset is a new one");
  assert.deepEqual(named(ups(climbed).shown), []);
});
