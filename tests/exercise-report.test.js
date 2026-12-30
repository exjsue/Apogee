// The Exercises tab's numbers (src/domain/exercise-report.js): what the insight line may claim, and that the records and
// the list agree with the sets they come from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { agoText, effortOneRepMax, dropOff, readyForMore, stallChanges, buildExerciseList, chartsOf, insightOf, measureOf, recordsOf, sessionsFor, shareOf, DAY_MS } from "../src/domain/exercise-report.js";
import { personalRecords } from "../src/domain/strength.js";

const NOW = new Date(2026, 11, 24, 12).getTime();
let next = 0;
// One set, `days` days ago.
const set = (days, weightValue, reps, more = {}) => ({
  id: `s${++next}`, workoutId: `w${days}`, exerciseId: "bench", order: next, reps, weightValue, weightUnit: "lb", isWarmup: false,
  completedAt: new Date(NOW - days * DAY_MS).toISOString(), ...more,
});
const insight = (sets, unit = "lb") => insightOf(sessionsFor(sets, unit), unit, NOW);
const weekly = (weights, lastDay = 2) => weights.map((weight, i) => set(lastDay + 7 * (weights.length - 1 - i), weight, 5));

test("insight: too little history claims no trend", () => {
  assert.equal(insight([]).text, "Not done yet.");
  const two = insight(weekly([100, 150]));
  assert.deepEqual([two.text, two.detail], ["2 sessions so far.", "A trend needs 6. 4 more to go."]);
  assert.equal(insight(weekly([100, 110, 105, 108])).text, "4 sessions so far.", "no new best, not stalled, too few for a trend");
});

test("insight: a new best is only the last session's, and a tie is not one", () => {
  const best = insight(weekly([100, 105, 110]));
  assert.equal(best.text, "New best: 128.3 lb estimated 1RM.");
  assert.equal(best.detail, "Dec 22, up 5.8 lb from your old best.");
  assert.doesNotMatch(insight(weekly([100, 110, 110])).text, /New best/);
});

test("insight: stalled, up, down, steady, and long ago", () => {
  assert.equal(insight(weekly([100, 105, 110, 110, 105, 110])).text, "No progress in your last 3 sessions.");
  assert.equal(insight(weekly([100, 100, 100, 121, 110, 116, 114, 118])).text, "Estimated 1RM up 16% since Nov 3.");
  assert.equal(insight(weekly([120, 120, 120, 90, 80, 95, 92])).text, "Estimated 1RM down 23% since Nov 10.");
  assert.equal(insight(weekly([100, 101, 100, 99, 98, 100, 99])).text, "Holding steady.");
  const old = insight(weekly([100, 105, 110], 35));
  assert.deepEqual([old.text, old.detail], ["Last done 5 weeks ago.", "1 set, starting with 110 lb × 5."]);
});

// Sessions a week apart, oldest first: each a list of [weight, reps, rir].
const sessions = (list, gap = 7) => sessionsFor(list.flatMap((work, i) => work.map(([weight, reps, rir]) => set(1 + gap * (list.length - 1 - i), weight, reps, rir === undefined ? {} : { rir }))), "lb");

test("ready for more weight: twice in a row RIR up with no fewer reps, or reps up without RIR", () => {
  const ready = (list) => readyForMore(sessions(list), "lb");
  assert.deepEqual(ready([[[100, 8, 1], [100, 8, 1]], [[100, 8, 2], [100, 8, 2]], [[100, 8, 3], [100, 8, 3]]]), { weight: 100, reps: [8, 8, 8], rir: [1, 2, 3] });
  assert.deepEqual(ready([[[100, 8]], [[100, 9]], [[100, 10]]]), { weight: 100, reps: [8, 9, 10], rir: null });
  const quiet = {
    "falling RIR": [[[100, 8, 3]], [[100, 8, 2]], [[100, 8, 1]]],
    "more reps, but closer to failure": [[[100, 8, 3]], [[100, 9, 2]], [[100, 10, 1]]],
    "RIR up only because of fewer reps": [[[100, 10, 1]], [[100, 9, 2]], [[100, 8, 3]]],
    "one good day": [[[100, 8]], [[100, 8]], [[100, 10]]],
    "another weight": [[[95, 8]], [[100, 9]], [[100, 10]]],
    "a tired last set left out": [[[100, 10], [100, 9], [100, 6]], [[100, 10], [100, 9]], [[100, 10]]],
    "RIR on some sets only": [[[100, 8, 1], [100, 8]], [[100, 9, 2], [100, 9]], [[100, 10, 3], [100, 10]]],
    "bodyweight": [[[0, 8]], [[0, 9]], [[0, 10]]],
    "two sessions": [[[100, 8]], [[100, 9]]],
  };
  for (const [name, list] of Object.entries(quiet)) assert.equal(ready(list), null, name);
  const text = (list) => insightOf(sessions(list), "lb", NOW).text;
  assert.equal(text([[[100, 8]], [[100, 9]], [[100, 10]]]), "You may be ready for more weight.", "not hidden by the new best");
  assert.equal(text([[[100, 8, 0]], [[100, 8, 1]], [[100, 8, 2]], [[100, 8, 3]]]), "You may be ready for more weight.", "not called a stall");
});

test("strength that counts effort: reps left count as done, within the same limits", () => {
  const e = (reps, rir) => effortOneRepMax(185, { reps, rir });
  assert.equal(e(8, 0), 234.3);
  assert.equal(e(8, 3), 252.8);
  assert.equal(e(1, 0), 185);
  assert.deepEqual([e(8, undefined), e(8, 5), e(10, 3)], [null, null, null], "no RIR, 5 or more, above 12 reps");
});

test("drop-off compares sets at one weight, so a back-off set is not a loss", () => {
  const lost = (work) => dropOff(sessions([work])[0], "lb");
  assert.equal(lost([[100, 10], [100, 9], [100, 7]]), 3);
  assert.equal(lost([[100, 8], [100, 8], [80, 12]]), 0);
  assert.equal(lost([[100, 8]]), null);
});

test("a stall names only what moved, and nothing without enough before it", () => {
  const work = (count, rir) => Array.from({ length: count }, () => [100, 8, rir]);
  const ids = (list, gap) => stallChanges(sessions(list, gap))?.map(({ id }) => id) ?? null;
  const six = (now, was) => [was, was, was, now, now, now];
  assert.deepEqual(ids(six(work(3, 1), work(3, 1))), []);
  assert.deepEqual(ids(six(work(3, 3), work(3, 1))), ["effort"]);
  assert.deepEqual(ids(six(work(2, 1), work(4, 1))), ["sets"]);
  assert.equal(ids([work(3), work(3), work(3), work(3)]), null, "stalled, but too little to compare");
  assert.equal(ids([[[90, 8]], [[95, 8]], [[100, 8]], [[105, 8]], [[110, 8]], [[115, 8]]]), null, "not stalled");
  const days = [60, 53, 46, 32, 18, 4];
  const slower = sessionsFor(days.flatMap((day) => [set(day, 100, 8), set(day, 100, 8)]), "lb");
  assert.deepEqual(stallChanges(slower), [{ id: "gaps", label: "Longer between sessions", text: "14 days, was 7" }], "the lower weekly sets are the same fact");
});

test("the measure fits how the exercise is logged; warm-ups and unchecked sets never count", () => {
  const measure = (sets) => measureOf(sessionsFor(sets, "lb"));
  assert.equal(measure(weekly([100, 105])), "e1rm");
  assert.equal(measure([set(1, 0, 10), set(8, 0, 9), set(15, 25, 5)]), "reps", "one weighted pull-up session does not change it");
  assert.equal(measure([set(1, 50, 20), set(8, 50, 18)]), "weight", "above the e1RM's rep limit");
  assert.equal(measure([set(1, 0, undefined, { durationSeconds: 60 })]), "time");
  assert.equal(insight([set(15, 0, 8), set(8, 0, 9), set(1, 0, 11)]).text, "New best: 11 reps in a set.");
  assert.deepEqual(sessionsFor([set(1, 300, 5, { isWarmup: true }), set(2, 300, 5, { completedAt: null })], "lb"), []);
});

test("records are the ones History shows, in either unit, and kg and lb sets are compared alike", () => {
  const sets = [set(20, 100, 5), set(13, 60, 5, { weightUnit: "kg" }), set(6, 120, 8), set(6, 140, 2), set(6, 200, 5, { isWarmup: true })];
  for (const unit of ["lb", "kg"]) {
    const shown = recordsOf(sets, sessionsFor(sets, unit), unit);
    const { bench } = personalRecords(sets, unit).records;
    assert.equal(shown.bests.find(({ label }) => label === "Estimated 1RM").text, `${bench.e1rm.value} ${unit}`);
    assert.ok(shown.prSets.has(bench.weight.setId));
    assert.equal(shown.milestones[0].value, bench.e1rm.value);
    assert.ok(shown.milestones.every(({ value }, i, all) => i === 0 || value < all[i - 1].value));
  }
  const { byReps } = recordsOf(sets, sessionsFor(sets, "lb"), "lb");
  assert.deepEqual(byReps.map(({ reps, weight }) => [reps, weight]), [[2, 140], [5, 132.3], [8, 120]]);
});

test("insight: an exercise that holds no records is never told of a new best or a stall", () => {
  for (const weights of [[100, 105, 110], [100, 100, 100, 100]]) {
    const sessions = sessionsFor(weekly(weights), "lb");
    assert.match(insightOf(sessions, "lb", NOW).text, /New best|No progress/);
    assert.equal(insightOf(sessions, "lb", NOW, false).text, `${weights.length} sessions so far.`);
  }
});

test("charts: the range cuts by date, RIR only from sets that have one, and too few points draw nothing", () => {
  const sets = [...weekly([100, 105, 110, 115]).map((one, i) => ({ ...one, ...(i === 3 ? { rir: 2 } : {}) })), set(200, 90, 5)];
  const sessions = sessionsFor(sets, "lb");
  const recent = chartsOf(sessions, { unit: "lb", now: NOW, days: 91 });
  assert.equal(recent.sessions, 4);
  assert.equal(recent.rir, 2);
  assert.deepEqual(recent.charts.map(({ id }) => id), ["e1rm", "weight", "volume", "sets"], "single sets have no drop-off");
  assert.equal(chartsOf(sessions, { unit: "lb", now: NOW, days: Infinity }).sessions, 5);
  assert.deepEqual(chartsOf(sessions, { unit: "lb", now: NOW, days: 10 }).charts, []);
});

test("the share counts working sets of every exercise with the same main muscle, in the last 4 weeks", () => {
  const exercises = [{ id: "bench", primaryMuscles: ["chest"] }, { id: "fly", primaryMuscles: ["chest"] }, { id: "row", primaryMuscles: ["lats"] }];
  const sets = [set(1, 100, 5), set(2, 30, 10, { exerciseId: "fly" }), set(2, 30, 10, { exerciseId: "fly" }), set(2, 30, 10, { exerciseId: "fly" }),
    set(2, 90, 5, { exerciseId: "row" }), set(40, 100, 5), set(1, 50, 5, { isWarmup: true })];
  assert.deepEqual(shareOf(sets, exercises[0], exercises, NOW), { muscle: "chest", percent: 25 });
  assert.deepEqual(shareOf([], exercises[0], exercises, NOW), { muscle: "chest", percent: null });
  const list = buildExerciseList(sets, "lb");
  assert.deepEqual(list.map(({ id, sessions }) => [id, sessions]), [["bench", 2], ["fly", 1], ["row", 1]]);
});

test("ago: local days, then weeks, months and years", () => {
  const ago = (days) => agoText(NOW - days * DAY_MS, NOW);
  assert.deepEqual([0, 1, 13, 14, 38, 100, 800].map(ago), ["today", "yesterday", "13 days ago", "2 weeks ago", "5 weeks ago", "3 months ago", "2 years ago"]);
  assert.equal(agoText(new Date(2026, 11, 23, 23).getTime(), new Date(2026, 11, 24, 1).getTime()), "yesterday");
});
