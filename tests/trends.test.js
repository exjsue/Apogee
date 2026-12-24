import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTrends, trendOf, changePercent, MAX_WEEKS } from "../src/domain/trends.js";

const NOW = Date.parse("2026-03-01T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const exercises = [
  { id: "bench", name: "Bench", primaryMuscles: ["chest"], secondaryMuscles: ["triceps"] },
  { id: "shrug", name: "Shrug", primaryMuscles: ["neck"], secondaryMuscles: ["traps"] },
];
let nextId = 0;
const set = (daysAgo, fields = {}) => {
  const id = `s${nextId += 1}`;
  return { id, workoutId: `w${daysAgo}`, exerciseId: "bench", order: 0, reps: 5, weightValue: 100, weightUnit: "kg", isWarmup: false, completedAt: new Date(NOW - daysAgo * DAY).toISOString(), ...fields };
};
const build = (sets, more = {}) => buildTrends({ sets, exercises, unit: "kg", now: NOW, ...more });

test("trends: the newest week is the last 7 days, a set exactly 7 days old is in the week before, warm-ups and no credit are out", () => {
  const trends = build([set(0), set(6.99), set(7), set(1, { isWarmup: true }), set(1, { completedAt: null }), set(2, { exerciseId: "shrug" })]);
  assert.deepEqual(trends.weekly.chest.slice(-2), [1, 2]);
  assert.equal(trends.weekly.triceps.at(-1), 1);
  assert.equal(trends.weekly.traps.at(-1), 1.5, "the neck is counted with the traps");
  assert.equal(build([set(0)], { noCredit: ["bench"] }).weekly.chest.at(-1), 0);
});

test("trends: an unfinished workout's sets count as sets but make no lift session", () => {
  const trends = build([set(20)], { openSets: [set(0, { workoutId: "open" })] });
  assert.equal(trends.weekly.chest.at(-1), 1);
  assert.equal(trendOf(trends, "chest", 13).lifts[0].last, 116.7);
  assert.deepEqual(trendOf(trends, "chest", 13).lifts[0].weekly.at(-1), null);
});

test("trends: history shorter than the range gives no empty weeks before it, and older than a year is left out of the weeks", () => {
  assert.equal(trendOf(build([set(30), set(0)]), "chest", 52).weeks, 5);
  const old = build([set(MAX_WEEKS * 7 + 3)]);
  assert.equal(old.weekly.chest.reduce((sum, value) => sum + value, 0), 0);
  assert.deepEqual(trendOf(old, "chest", 52).lifts, []);
});

test("trends: a lift's change needs 6 sessions and compares the middle of the first 3 with the middle of the last 3", () => {
  assert.equal(changePercent([100, 100, 100, 110, 110]), null);
  assert.equal(Math.round(changePercent([100, 60, 101, 110, 200, 109])), 10);
  const trend = trendOf(build([60, 50, 40, 30, 20, 10].map((days, i) => set(days, { weightValue: 100 + i * 2 }))), "chest", 13);
  assert.equal(trend.rated, 1);
  assert.equal(trend.up, 1);
});
