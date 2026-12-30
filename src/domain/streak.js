// The weekly streak. Pure: no DOM, no storage, no clock of its own.
// A week runs Sunday to Saturday on the device's calendar, as the New tab's month does. It is met when finished workouts
// started on at least the goal's number of different days in it. The streak is the run of met weeks up to now: the week
// still going counts once it is met and never breaks the run before that. A week marked off (illness, a holiday, a
// deload) that is not met neither adds to the run nor ends it. Only the goal and the weeks off are stored; the rest is
// worked out from the workouts every time.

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

// The weeks off as stored: their Sundays (YYYY-MM-DD), oldest first, each once. There is no limit on how many.
export const isWeeksOff = (weeks) => Array.isArray(weeks) && weeks.every((week, i) => isWeekStart(week) && (i === 0 || week > weeks[i - 1]));

// Missing reads as none; of a damaged list what can be read is kept.
export const normalizeWeeksOff = (stored) => (Array.isArray(stored) ? [...new Set(stored.filter(isWeekStart))].sort() : []);

// The list after marking one week off, or taking the mark away. This week and any week before it can be marked.
export function withWeekOff(weeks, week, off, now) {
  if (!isWeekStart(week) || week > weekOf(localDate(now.toISOString()))) throw new Error("a week off must be this week or one before it");
  const others = weeks.filter((other) => other !== week);
  return off ? [...others, week].sort() : others;
}

// week -> the set of days trained in it, up to this week. Only finished workouts count.
function trainedDays(workouts, thisWeek) {
  const days = new Map();
  for (const workout of workouts) {
    if (workout.endedAt === null) continue;
    const day = localDate(workout.startedAt);
    const week = weekOf(day);
    if (week > thisWeek) continue;
    if (!days.has(week)) days.set(week, new Set());
    days.get(week).add(day);
  }
  return days;
}

// workouts: workout records (startedAt, endedAt). weeksOff: as stored. Returns { current, best, done, goal }: the streak
// and the longest one ever, in weeks, the days trained this week and the days this week needs.
export function weeklyStreak(workouts, steps, now, weeksOff = []) {
  const thisWeek = weekOf(localDate(now.toISOString()));
  const days = trainedDays(workouts, thisWeek);
  const off = new Set(weeksOff.filter((week) => week <= thisWeek));
  const met = (week) => (days.get(week)?.size ?? 0) >= goalForWeek(steps, week);
  let current = met(thisWeek) ? 1 : 0;
  for (let back = 1; ; back += 1) {
    const week = weekOf(thisWeek, back);
    if (met(week)) current += 1;
    else if (!off.has(week)) break;
  }
  let best = 0;
  let run = 0;
  let last = null; // the week before, when it was met or off
  for (const week of [...new Set([...days.keys(), ...off])].sort()) {
    const kept = met(week) || off.has(week);
    if (!kept || last !== weekOf(week, 1)) run = 0;
    if (met(week)) run += 1;
    last = kept ? week : null;
    best = Math.max(best, run);
  }
  return { current, best, done: days.get(thisWeek)?.size ?? 0, goal: goalForWeek(steps, thisWeek) };
}

// The weeks that can be marked off, newest first: every week since the first finished workout that has not met its goal,
// this one included. Each { week, done, goal, off, current }, `current` for the week still going; null before the first workout.
export function unmetWeeks(workouts, steps, now, weeksOff = []) {
  const thisWeek = weekOf(localDate(now.toISOString()));
  const days = trainedDays(workouts, thisWeek);
  if (days.size === 0) return null;
  const first = [...days.keys()].sort()[0];
  const list = [];
  for (let week = thisWeek; week >= first; week = weekOf(week, 1)) {
    const [done, goal] = [days.get(week)?.size ?? 0, goalForWeek(steps, week)];
    if (done < goal) list.push({ week, done, goal, off: weeksOff.includes(week), current: week === thisWeek });
  }
  return list;
}
