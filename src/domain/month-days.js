// The days of the month `now` is in, for the calendar on the New tab. Pure: no DOM, no storage, no clock of its own.

import { localDate } from "./workout-edit.js";

// workouts: workout records (startedAt, endedAt). now: a Date. A finished workout counts on the local day it started, the
// day History shows it under; one still open does not count. Weeks start on Sunday: `blanks` is the number of empty places
// before the 1st. Returns { blanks, days: [{ day, trained, when }] }, `when` being "past", "today" or "future".
export function monthDays(workouts, now) {
  const [year, month, today] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const trained = new Set(workouts.filter((workout) => workout.endedAt !== null).map((workout) => localDate(workout.startedAt)));
  const length = new Date(year, month + 1, 0).getDate(); // day 0 of the next month is the last of this one
  const days = Array.from({ length }, (_, i) => {
    const day = i + 1;
    const noon = new Date(year, month, day, 12); // noon: no clock change moves it to another day
    return { day, trained: trained.has(localDate(noon.toISOString())), when: day < today ? "past" : day === today ? "today" : "future" };
  });
  return { blanks: new Date(year, month, 1).getDay(), days };
}
