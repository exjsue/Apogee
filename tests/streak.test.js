import test from "node:test";
import assert from "node:assert/strict";
import { weeklyStreak, withStreakGoal, defaultGoalSteps, normalizeGoalSteps } from "../src/domain/streak.js";

const at = (year, month, day, hour = 12) => new Date(year, month - 1, day, hour);
const workout = (year, month, day, hour = 12, ended = true) => ({ startedAt: at(year, month, day, hour).toISOString(), endedAt: ended ? at(year, month, day, hour).toISOString() : null });
// Weeks of 2026 by their Sunday: Nov 29, Dec 6, 13, 20. "now" is Wednesday 23 December.
const NOW = at(2026, 12, 23);
const days = (...list) => list.map((day) => workout(2026, 12, day));
const three = defaultGoalSteps();

test("streak: met weeks in a row count, and the week still going never breaks them", () => {
  const before = days(6, 8, 10, 13, 15, 19); // two met weeks, Sunday and Saturday included
  assert.deepEqual(weeklyStreak(before, three, NOW), { current: 2, best: 2, done: 0, goal: 3 });
  assert.equal(weeklyStreak([...before, ...days(21, 22)], three, NOW).current, 2);
  assert.equal(weeklyStreak([...before, ...days(20, 21, 22)], three, NOW).current, 3);
  assert.equal(weeklyStreak(before, three, at(2026, 12, 27)).current, 0, "that week ended unmet");
});

test("streak: two workouts on one day are one day, an open one is none, and a missed week ends the run", () => {
  const twice = [...days(13, 14), workout(2026, 12, 14, 18), workout(2026, 12, 15, 12, false)];
  assert.equal(weeklyStreak(twice, three, NOW).current, 0);
  const gap = [workout(2026, 11, 15), workout(2026, 11, 16), workout(2026, 11, 17), workout(2026, 11, 22), workout(2026, 11, 23), workout(2026, 11, 24), ...days(13, 14, 15)];
  assert.deepEqual(weeklyStreak(gap, three, NOW), { current: 1, best: 2, done: 0, goal: 3 });
});

test("streak: the week is the local one, across midnight, a new year and a clock change", () => {
  const newYear = [workout(2026, 12, 27), workout(2026, 12, 31, 23), workout(2027, 1, 2, 0)];
  assert.equal(weeklyStreak(newYear, three, at(2027, 1, 2, 23)).current, 1);
  const spring = [workout(2027, 3, 13, 23), workout(2027, 3, 14, 0), workout(2027, 3, 15), workout(2027, 3, 20, 23)];
  assert.equal(weeklyStreak(spring, three, at(2027, 3, 21, 0)).current, 1);
});

test("streak goal: a higher one starts this week and keeps what was met; a lower one also counts for the past", () => {
  const history = days(6, 8, 10, 13, 15, 19);
  const five = withStreakGoal(three, 5, NOW);
  assert.deepEqual(five, [{ from: null, days: 3 }, { from: "2026-12-20", days: 5 }]);
  assert.equal(weeklyStreak(history, five, NOW).current, 2);
  assert.deepEqual(withStreakGoal(five, 3, NOW), three, "undone in the same week");
  assert.deepEqual(withStreakGoal(five, 2, NOW), [{ from: null, days: 2 }]);
  const later = withStreakGoal(five, 4, at(2027, 1, 6));
  assert.deepEqual(later, [{ from: null, days: 3 }, { from: "2026-12-20", days: 4 }]);
  assert.equal(weeklyStreak(days(1, 3), withStreakGoal(three, 2, NOW), NOW).best, 1);
  for (const bad of [1, 7, 2.5, "3"]) assert.throws(() => withStreakGoal(three, bad, NOW));
  assert.deepEqual(normalizeGoalSteps([{ from: null, days: 9 }]), three);
  assert.deepEqual(normalizeGoalSteps(undefined), three);
});
