import test from "node:test";
import assert from "node:assert/strict";
import { weeklyStreak, withStreakGoal, defaultGoalSteps, normalizeGoalSteps, withWeekOff, normalizeWeeksOff, unmetWeeks } from "../src/domain/streak.js";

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

test("weeks off: one that is not met neither adds nor ends the run, however many there are; any other missed week still ends it", () => {
  const history = [workout(2026, 11, 8), workout(2026, 11, 9), workout(2026, 11, 10), ...days(6, 7, 8, 15)]; // met: Nov 8, Dec 6
  const off = (...weeks) => weeklyStreak(history, three, NOW, weeks);
  assert.equal(off().current, 0);
  assert.deepEqual(off("2026-12-13"), { current: 1, best: 1, done: 0, goal: 3 });
  assert.deepEqual(off("2026-11-15", "2026-11-22", "2026-11-29", "2026-12-13"), { current: 2, best: 2, done: 0, goal: 3 });
  assert.deepEqual(off("2026-11-15", "2026-11-29", "2026-12-13"), { current: 1, best: 1, done: 0, goal: 3 }, "Nov 22 was missed");
  assert.equal(off("2026-12-13", "2026-12-20").current, 1, "this week too");
  assert.equal(off("2026-12-06", "2026-12-13").current, 1, "a week off that was met counts as met");
  assert.deepEqual(weeklyStreak([], three, NOW, ["2026-12-13"]), { current: 0, best: 0, done: 0, goal: 3 });
});

test("weeks off: only this week and earlier ones can be marked, and a damaged list keeps what can be read", () => {
  const one = withWeekOff([], "2026-12-20", true, NOW);
  assert.deepEqual(withWeekOff(one, "2026-12-06", true, NOW), ["2026-12-06", "2026-12-20"]);
  assert.deepEqual(withWeekOff(one, "2026-12-20", true, NOW), one);
  assert.deepEqual(withWeekOff(one, "2026-12-20", false, NOW), []);
  for (const bad of ["2026-12-27", "2026-12-21", "2026-02-30", null]) assert.throws(() => withWeekOff([], bad, true, NOW));
  assert.deepEqual(normalizeWeeksOff(["2026-12-20", 4, "2026-12-06", "2026-12-07", "2026-12-20"]), ["2026-12-06", "2026-12-20"]);
  assert.deepEqual(normalizeWeeksOff("x"), []);
});

test("weeks off: the weeks to choose from are the unmet ones since the first finished workout, across a clock change", () => {
  assert.equal(unmetWeeks([workout(2026, 12, 21, 12, false)], three, NOW), null);
  const list = unmetWeeks([...days(1, 6, 7, 8, 21)], three, NOW, ["2026-12-13"]);
  assert.deepEqual(list, [
    { week: "2026-12-20", done: 1, goal: 3, off: false, current: true },
    { week: "2026-12-13", done: 0, goal: 3, off: true, current: false },
    { week: "2026-11-29", done: 1, goal: 3, off: false, current: false },
  ]);
  const spring = unmetWeeks([workout(2027, 3, 2)], three, at(2027, 3, 22));
  assert.deepEqual(spring.map(({ week }) => week), ["2027-03-21", "2027-03-14", "2027-03-07", "2027-02-28"]);
});
