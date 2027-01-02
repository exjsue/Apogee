// The first screen for newcomers: that it never stands between a person and what they saved, and that each browser gets
// the steps that fit it.

import test from "node:test";
import assert from "node:assert/strict";
import { browserKind, isInstalled, needsRankingsOffer, needsStrongOffer, needsWelcome } from "../src/app/welcome.js";
import { createStore } from "../src/storage/store.js";
import { createMemoryAdapter } from "../src/storage/memory-adapter.js";
import { SEED_EXERCISES, SEED_VERSION } from "../src/domain/seed.js";

const fake = (own = {}) => ({ listWorkouts: async () => [], getWorkoutPlan: async () => null, listTemplates: async () => [], listExercises: async () => [{ isCustom: false }], ...own });
const tab = { installed: false, passed: false };

test("welcome: shown in a tab whose real, freshly seeded database holds nothing of the person's own", async () => {
  const store = createStore(createMemoryAdapter());
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  assert.equal(await needsWelcome({ ...tab, store }), true);
});

test("welcome: never in the Home Screen app, once passed, or over anything saved", async () => {
  assert.equal(await needsWelcome({ installed: true, passed: false, store: fake() }), false);
  assert.equal(await needsWelcome({ installed: false, passed: true, store: fake() }), false);
  for (const own of [
    { listWorkouts: async () => [{ id: "w" }] }, { getWorkoutPlan: async () => ({ rev: 1 }) }, { listTemplates: async () => [{ id: "t" }] },
    { listExercises: async () => [{ isCustom: false }, { isCustom: true }] },
  ]) assert.equal(await needsWelcome({ ...tab, store: fake(own) }), false, Object.keys(own)[0]);
});

test("welcome: a database that cannot be read opens the app, which says so", async () => {
  assert.equal(await needsWelcome({ ...tab, store: fake({ listWorkouts: async () => { throw new Error("no"); } }) }), false);
});

test("welcome: the Home Screen app is known by either of the two signs", () => {
  assert.equal(isInstalled({ standalone: true, displayMode: "browser" }), true); // iOS
  assert.equal(isInstalled({ standalone: undefined, displayMode: "standalone" }), true); // Android and computers
  assert.equal(isInstalled({ standalone: false, displayMode: "browser" }), false);
});

test("welcome: each browser gets the steps that fit it", () => {
  const ios = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ";
  const droid = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) ";
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15";
  for (const [userAgent, kind, app = null, touchPoints = 5] of [
    [`${ios}Version/27.2 Mobile/15E148 Safari/604.1`, "ios-menu"],
    [`${ios}Version/28.0 Mobile/15E148 Safari/604.1`, "ios-menu"],
    [`${ios}Version/26.1 Mobile/15E148 Safari/604.1`, "ios-dots"],
    [`${ios}Version/18.5 Mobile/15E148 Safari/604.1`, "ios-share"],
    [`${ios}CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`, "ios-chrome"],
    [`${ios}FxiOS/145.0 Mobile/15E148 Safari/605.1.15`, "ios-other"],
    [`${ios}Version/27.0 EdgiOS/143.0 Mobile/15E148 Safari/605.1.15`, "ios-other"],
    [`${ios}Mobile/15E148 Instagram 400.0.0.0 (iPhone17,3; iOS 27_2)`, "inside", "Instagram"],
    [`${ios}Mobile/15E148`, "inside"],
    [mac, "ios-other"], // an iPad
    [mac, "computer", null, 0],
    [`${droid}Chrome/143.0.0.0 Mobile Safari/537.36`, "android"],
    [`${droid}Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 Instagram 400.0.0.0 Android`, "inside", "Instagram"],
    ["Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36", "inside"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", "computer", null, 10],
  ]) assert.deepEqual(browserKind({ userAgent, touchPoints }), { kind, app }, userAgent);
});

test("rankings offer: asked until either answer is stored, of someone with workouts too", async () => {
  const store = createStore(createMemoryAdapter());
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  assert.equal(await needsRankingsOffer(store), true);
  await store.setRankings({ on: false }); // "Not now"
  assert.equal(await needsRankingsOffer(store), false);
  const asked = fake({ hasRankingsChoice: async () => false, listWorkouts: async () => [{ id: "w" }] });
  assert.equal(await needsRankingsOffer(asked), true);
});

test("strong offer: only of someone with nothing saved, and not when the database can't be read", async () => {
  assert.equal(await needsStrongOffer(fake()), true);
  assert.equal(await needsStrongOffer(fake({ listWorkouts: async () => [{ id: "w" }] })), false);
  assert.equal(await needsStrongOffer(fake({ listWorkouts: async () => { throw new Error("no"); } })), false);
});
