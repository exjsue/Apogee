// The calendar on the New tab: which day a workout belongs to, and where the month starts.

import test from "node:test";
import assert from "node:assert/strict";
import { monthDays } from "../src/domain/month-days.js";

const local = (...parts) => new Date(...parts).toISOString(); // year, month from 0, day, hour, minute
const workout = (startedAt, endedAt = startedAt) => ({ startedAt, endedAt });
const trained = (month) => month.days.filter((day) => day.trained).map((day) => day.day);

test("month days: a finished workout marks the local day it started, also around midnight; two on a day are one mark", () => {
  const month = monthDays([
    workout(local(2026, 8, 2, 0, 5)), workout(local(2026, 8, 9, 23, 50), local(2026, 8, 10, 0, 40)),
    workout(local(2026, 8, 11, 8)), workout(local(2026, 8, 11, 18)),
  ], new Date(2026, 8, 30, 12));
  assert.deepEqual(trained(month), [2, 9, 11]);
});

test("month days: an open workout, other months and the same month of another year are not marked", () => {
  const month = monthDays([
    workout(local(2026, 8, 15, 10), null), workout(local(2026, 7, 31, 23, 59)), workout(local(2026, 9, 1, 0, 1)), workout(local(2025, 8, 15, 10)),
  ], new Date(2026, 8, 15, 12));
  assert.deepEqual(trained(month), []);
});

test("month days: the 1st stands under its weekday, with Sunday first, and every month has its own length", () => {
  const shape = (year, month) => { const { blanks, days } = monthDays([], new Date(year, month, 1)); return [blanks, days.length]; };
  assert.deepEqual(shape(2026, 8), [2, 30]); // September 2026 starts on a Tuesday
  assert.deepEqual(shape(2026, 10), [0, 30]); // a Sunday
  assert.deepEqual(shape(2026, 7), [6, 31]); // a Saturday: six rows
  assert.deepEqual(shape(2026, 1), [0, 28]);
  assert.deepEqual(shape(2028, 1), [2, 29]);
});

test("month days: days before today are past, today is today, also in the first and last minute of it", () => {
  for (const now of [new Date(2026, 11, 18, 0, 0), new Date(2026, 11, 18, 23, 59)]) {
    const { days } = monthDays([], now);
    assert.deepEqual([days[16].when, days[17].when, days[18].when], ["past", "today", "future"]);
  }
});
