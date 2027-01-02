// When to ask for feedback. Pure: no DOM, no storage, no network.
// The ask waits until a few workouts have been finished in Apogee. Workouts brought over by the Strong import do not
// count (their ids are SHA-256 hex, src/importers/strong.js), so someone who has just imported years of history is
// not asked on their first day.

export const FEEDBACK_ASK_AFTER = 5;

const IMPORTED_ID = /^[0-9a-f]{64}$/;

export function isFeedbackAskDue(workouts) {
  const own = workouts.filter((workout) => workout.endedAt !== null && !IMPORTED_ID.test(workout.id));
  return own.length >= FEEDBACK_ASK_AFTER;
}
