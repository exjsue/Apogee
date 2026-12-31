import { test } from "node:test";
import assert from "node:assert/strict";
import { isAssisted, prHistory, personalRecords } from "../src/domain/strength.js";
import { insightOf, recordsOf, sessionsFor, stallChanges } from "../src/domain/exercise-report.js";
import { sessionsOf } from "../src/domain/top-set.js";
import { CATALOG } from "../src/catalog/catalog.js";

const ID = "apogee-assisted-pull-up-machine";
const DAY = 86400000;
const NOW = Date.UTC(2026, 11, 31);
let n = 0;
// One set per workout, `day` days before NOW.
const set = (day, weightValue, reps, more = {}) => ({
  id: `s${String(++n).padStart(3, "0")}`, workoutId: `w${day}`, exerciseId: ID, order: 0, reps, weightValue, weightUnit: "lb",
  isWarmup: false, completedAt: new Date(NOW - day * DAY).toISOString(), ...more,
});

test("assisted machines: every assistance machine in the library is covered, and no other exercise", () => {
  const found = CATALOG.filter(({ id }) => isAssisted(id)).map(({ name }) => name).sort();
  assert.deepEqual(found, ["Assisted Chin-Up Machine", "Assisted Dip", "Assisted Nordic Curl", "Assisted Pull-Up Machine"]);
  assert.deepEqual(CATALOG.filter(({ name, equipment }) => equipment === "machine" && /^assisted/i.test(name) && !found.includes(name)), []);
});

test("assisted machines: less help, or more reps at the same help, is the record; more help is not", () => {
  const sets = [set(9, 70, 8), set(8, 90, 8), set(7, 50, 5), set(6, 50, 7), set(5, 50, 7), set(4, 0, 2)];
  const { history } = prHistory(sets, "lb");
  assert.deepEqual(history.map(({ type, value, reps }) => [type, value, reps]), [["assist", 70, 8], ["assist", 50, 5], ["assist", 50, 7], ["assist", 0, 2]]);
  assert.deepEqual(Object.keys(personalRecords(sets, "lb").records[ID]), ["assist"]);
});

test("assisted machines: the sheet follows the least help, without volume or estimated 1RM", () => {
  const sets = [set(20, 80, 8), set(13, 70, 8), set(6, 60, 6)];
  const sessions = sessionsFor(sets, "lb");
  assert.deepEqual(sessions.map(({ best, volume }) => [best.help, best.e1rm, best.weight, volume]), [[80, null, null, 0], [70, null, null, 0], [60, null, null, 0]]);
  assert.equal(insightOf(sessions, "lb", NOW).text, "New best: 60 lb help.");
  const { measure, bests, byReps, milestones } = recordsOf(sets, sessions, "lb");
  assert.equal(measure, "help");
  assert.deepEqual(bests.map(({ label, text }) => [label, text]), [["Least help", "60 lb help × 6"]]);
  assert.deepEqual(byReps.map(({ reps, weight }) => [reps, weight]), [[6, 60], [8, 70]]);
  assert.deepEqual(milestones.map(({ value }) => value), [60, 70, 80]);
  assert.deepEqual(sessionsOf(sets, ID, "lb").map(({ best, top }) => [best, top.weightValue]), [[null, 80], [null, 70], [null, 60]]);
});

test("assisted machines: more help lately reads as stalled; more reps at the same help does not", () => {
  const worse = sessionsFor([35, 28, 21, 14, 7, 1].map((day, i) => set(day, [80, 70, 50, 60, 60, 70][i], 8)), "lb");
  assert.equal(insightOf(worse, "lb", NOW).stalled, true);
  assert.notEqual(stallChanges(worse), null);
  const better = sessionsFor([35, 28, 21, 14, 7, 1].map((day, i) => set(day, 50, [5, 5, 5, 6, 6, 6][i])), "lb");
  assert.notEqual(insightOf(better, "lb", NOW).stalled, true);
  assert.equal(stallChanges(better), null);
});
