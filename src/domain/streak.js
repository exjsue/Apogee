// The weekly streak. Pure: no DOM, no storage, no clock of its own.
// A week runs Sunday to Saturday on the device's calendar, as the New tab's month does. It is met when finished workouts
// started on at least the goal's number of different days in it. The streak is the run of met weeks up to now: the week
// still going counts once it is met and never breaks the run before that. Nothing about a streak is stored except the
// goal; the weeks are worked out from the workouts every time.

import { localDate } from "./workout-edit.js";

export const STREAK_GOAL = { min: 2, max: 6, default: 3 };

// The goal as stored: steps [{ from, days }], oldest first. `from` is the Sunday (YYYY-MM-DD) of the first week the step
// holds for, null for the first step (every week before the second). days never goes down from one step to the next: a
// lower goal replaces the higher ones before it (withStreakGoal).
export const defaultGoalSteps = () => [{ from: null, days: STREAK_GOAL.default }];

const isDays = (days) => Number.isInteger(days) && days >= STREAK_GOAL.min && days <= STREAK_GOAL.max;

function isWeekStart(text) {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text && date.getUTCDay() === 0;
}

export function isGoalSteps(steps) {
  if (!Array.isArray(steps) || steps.length === 0) return false;
  return steps.every((step, i) => step !== null && typeof step === "object" && Object.keys(step).length === 2
    && isDays(step.days)
    && (i === 0 ? step.from === null : isWeekStart(step.from) && step.days > steps[i - 1].days && (i === 1 || step.from > steps[i - 1].from)));
}

// Missing or damaged reads as the default.
export const normalizeGoalSteps = (stored) => (isGoalSteps(stored) ? stored.map(({ from, days }) => ({ from, days })) : defaultGoalSteps());

export const isDefaultGoal = (steps) => steps.length === 1 && steps[0].days === STREAK_GOAL.default;

// The Sunday of the week a local day (YYYY-MM-DD) is in, moved back `back` more weeks. Counted in UTC, where every day
// is 24 hours, so no clock change can move it.
function weekOf(day, back = 0) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - date.getUTCDay() - 7 * back);
  return date.toISOString().slice(0, 10);
}

export const goalForWeek = (steps, week) => steps.findLast((step) => step.from === null || step.from <= week).days;

// The goal in force now.
export const currentGoal = (steps, now) => goalForWeek(steps, weekOf(localDate(now.toISOString())));

// The steps after choosing `days` now. A higher goal starts with this week, so it takes nothing from the weeks already
// met. A lower one also applies to the past: no week asks more than the new goal.
export function withStreakGoal(steps, days, now) {
  if (!isDays(days)) throw new Error(`a streak goal must be ${STREAK_GOAL.min} to ${STREAK_GOAL.max} days a week`);
  const week = weekOf(localDate(now.toISOString()));
  const current = goalForWeek(steps, week);
  if (days === current) return steps;
  if (days < current) {
    const capped = steps.map((step) => ({ from: step.from, days: Math.min(step.days, days) }));
    return capped.filter((step, i) => i === 0 || step.days > capped[i - 1].days);
  }
  const before = steps.filter((step) => step.from === null || step.from < week);
  return [...before, { from: week, days }];
}

// workouts: workout records (startedAt, endedAt). Returns { current, best, done, goal }: the streak and the longest one
// ever, in weeks, the days trained this week and the days this week needs. Only finished workouts count.
export function weeklyStreak(workouts, steps, now) {
  const thisWeek = weekOf(localDate(now.toISOString()));
  const days = new Map(); // week -> the set of days trained in it
  for (const workout of workouts) {
    if (workout.endedAt === null) continue;
    const day = localDate(workout.startedAt);
    const week = weekOf(day);
    if (week > thisWeek) continue;
    if (!days.has(week)) days.set(week, new Set());
    days.get(week).add(day);
  }
  const met = (week) => (days.get(week)?.size ?? 0) >= goalForWeek(steps, week);
  let current = met(thisWeek) ? 1 : 0;
  for (let back = 1; met(weekOf(thisWeek, back)); back += 1) current += 1;
  let best = 0;
  let run = 0;
  let last = null;
  for (const week of [...days.keys()].sort()) {
    if (!met(week)) run = 0;
    else run = last === weekOf(week, 1) ? run + 1 : 1;
    last = met(week) ? week : null;
    best = Math.max(best, run);
  }
  return { current, best, done: days.get(thisWeek)?.size ?? 0, goal: goalForWeek(steps, thisWeek) };
}
