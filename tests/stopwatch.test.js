// The stopwatch of a timed set: the time comes from the clock, and a running one is found again after the app was closed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { startStopwatch, stopwatchSeconds, readStopwatch } from "../src/domain/stopwatch.js";
import { createStopwatchStore, stopwatchText } from "../src/ui/stopwatch.js";

const storage = () => {
  const kept = new Map();
  return { kept, getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) };
};

test("stopwatch: whole seconds since the start, never below 0 or over what a set can hold", () => {
  const running = startStopwatch("row", 10_000);
  assert.deepEqual([10_000, 10_999, 11_000, 72_300].map((now) => stopwatchSeconds(running, now)), [0, 0, 1, 62]);
  assert.equal(stopwatchSeconds(running, 5_000), 0); // the clock was set back
  assert.equal(stopwatchSeconds(running, 10_000 + 48 * 3600 * 1000), 86400);
  assert.deepEqual([10_000, 17_000, 72_300].map((now) => stopwatchText(running, now)), ["0:00", "0:07", "1:02"]);
});

test("stopwatch: it goes on after the app was closed, and is gone once it is stopped", () => {
  const place = storage();
  createStopwatchStore(place).start("row", 10_000);
  const reopened = createStopwatchStore(place);
  assert.deepEqual(reopened.running(), { setId: "row", startedAt: 10_000 });
  reopened.clear();
  assert.equal(createStopwatchStore(place).running(), null);
});

test("stopwatch: damaged or blocked storage is no stopwatch, and blocked storage still times", () => {
  for (const text of [null, "", "x", "null", "{}", '{"setId":"","startedAt":1}', '{"setId":"a","startedAt":"1"}']) assert.equal(readStopwatch(text), null, String(text));
  const no = () => { throw new Error("blocked"); };
  const store = createStopwatchStore({ getItem: no, setItem: no, removeItem: no });
  store.start("row", 5);
  assert.deepEqual(store.running(), { setId: "row", startedAt: 5 });
  store.clear();
  assert.equal(store.running(), null);
});
