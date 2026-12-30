// The stopwatch of a timed set. Pure: no DOM, no storage and no clock of its own; every function takes the time as `nowMs`.
//
// A running stopwatch is { setId, startedAt }: the unchecked row it times and when it was started. The time is always
// now - startedAt, never counted up, so it is right after the phone was locked or the app was closed.

import { MAX_DURATION_SECONDS } from "./model.js";

export function startStopwatch(setId, nowMs) {
  if (typeof setId !== "string" || setId === "") throw new Error("setId must be a non-empty string");
  if (!Number.isFinite(nowMs)) throw new Error("nowMs must be a number");
  return { setId, startedAt: nowMs };
}

// Whole seconds that have passed, as a set can hold them: at most 24 hours, and 0 when the phone's clock was set back.
export const stopwatchSeconds = ({ startedAt }, nowMs) =>
  Math.min(MAX_DURATION_SECONDS, Math.max(0, Math.floor((nowMs - startedAt) / 1000)));

// The running stopwatch from its stored text, or null for anything that is not one.
export function readStopwatch(text) {
  try {
    const { setId, startedAt } = JSON.parse(text);
    return startStopwatch(setId, startedAt);
  } catch {
    return null;
  }
}
