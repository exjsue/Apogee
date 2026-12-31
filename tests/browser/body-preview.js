// The Body preview page: the real app (mountApp, the real 3D figure) opened on the Body tab with made-up workouts, for
// looking at the figure on a phone (node tools/serve.js 8098 --lan, then http://<LAN address>:8098/tests/browser/body-preview.html).
// With ?debug=1 a small box in the corner shows the time between the last two frames and the last frame's draw time
// (the CPU time of the viewer's render call), and Speed test turns the figure as a finger would for 4 seconds, whole and
// with the chest open, and gives the frames a second and the slowest frame. This page only.
// Everything is in memory (the memory adapter): no IndexedDB database is opened, so the app's real data can never be
// touched, and nothing is kept after the page closes. Not a test and not part of the app.
//
// Over plain http on a LAN address the page is not a secure context, so the browser has no crypto.randomUUID (the
// app's ids use it). This page adds a stand-in made from crypto.getRandomValues, which every context has. Only here.

import { createMemoryAdapter } from "../../src/storage/memory-adapter.js";
import { createStore } from "../../src/storage/store.js";
import { createBackup } from "../../src/backup/backup.js";
import { createLogger } from "../../src/app/logger.js";
import { createExercise } from "../../src/domain/model.js";
import { SEED_EXERCISES, SEED_VERSION } from "../../src/domain/seed.js";
import { mountApp } from "../../src/ui/app.js";

if (typeof crypto.randomUUID !== "function") {
  crypto.randomUUID = () => {
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; // version 4
    b[8] = (b[8] & 0x3f) | 0x80; // variant 10
    const hex = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };
}

// Made-up workouts, so every status shows (target 10 to 20 weighted sets in 7 days):
//   above     quads 22 (leg press, 2 days ago)
//   chest     in range: 12 sets of bench press in two sessions plus one set each of 7 exercises with long names, so
//             the sidebar has 8 rows; the bench press has 4 sessions at the same weight, so the stall note shows
//   in range  glutes and adductors 11, lats 12, biceps 10, triceps and front delts 12 (secondary credit counts)
//   below     hamstrings 5.5, forearms 4, upper back 6, traps 6 (a neck exercise, folded into the traps)
//   none      calves (trained 10 days ago), abs, obliques, side and rear delts, lower back, abductors
const DAY_MS = 24 * 60 * 60 * 1000;
async function seed(store) {
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  await store.saveExercise(createExercise({ id: "preview-neck", name: "Neck curl", primaryMuscles: ["neck"], secondaryMuscles: [], equipmentTags: ["bodyweight"], isCustom: true }));
  const at = (daysAgo) => new Date(Date.now() - daysAgo * DAY_MS).toISOString();
  const save = async (id, daysAgo, exerciseId, count) => {
    const entry = { id: `${id}-e`, workoutId: id, exerciseId, order: 0 };
    const sets = Array.from({ length: count }, (_, order) => ({
      id: `${id}-s${order}`, entryId: entry.id, order, reps: 8, weightValue: 40, weightUnit: "kg", isWarmup: false, completedAt: at(daysAgo + 0.01),
    }));
    await store.saveWorkoutWithDetails({ id, startedAt: at(daysAgo + 0.02), endedAt: at(daysAgo) }, [entry], sets);
  };
  await save("preview-legs", 2, "seed-leg-press", 22);
  for (const [i, days] of [3, 6, 10, 14].entries()) await save(`preview-bench-${i}`, days, "seed-barbell-bench-press", 6);
  const LONG = ["Incline Smith machine bench press with a pause on the chest", "Single-arm low-to-high cable crossover, kneeling",
    "Deficit push-up on parallettes with a weighted vest", "Decline dumbbell squeeze press, neutral grip, slow lowering",
    "Machine chest press, seat high, one arm at a time", "Svend press with two plates, standing, arms fully straight",
    "Floor press with resistance bands and chains attached"];
  for (const [i, name] of LONG.entries()) {
    await store.saveExercise(createExercise({ id: `preview-chest-${i}`, name, primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: ["dumbbell"], isCustom: true }));
    await save(`preview-chest-${i}`, 1 + (i % 4), `preview-chest-${i}`, 1);
  }
  await save("preview-pull", 3, "seed-pull-up", 12);
  await save("preview-curl", 1, "seed-dumbbell-curl", 4);
  await save("preview-neck", 1, "preview-neck", 6);
  await save("preview-calves", 10, "seed-standing-calf-raise", 5);
}

const root = document.getElementById("app");
const adapter = createMemoryAdapter();
const store = createStore(adapter);
await store.open();
await seed(store);
const backup = createBackup(adapter);
await backup.dismissReminder(new Date()); // no backup banner over the preview
const app = await mountApp(root, {
  logger: createLogger(store),
  backup,
  downloadBlob: () => {},
  readFileAsText: (file) => file.text(),
});
root.querySelector('[data-action="tab"][data-tab="body"]').click();
globalThis.bodyPreview = { app };

if (new URLSearchParams(location.search).get("debug") === "1") {
  const { loadBody3d } = await import("../../src/ui/body-3d.js");
  const viewer = await loadBody3d();
  const box = document.createElement("pre");
  Object.assign(box.style, { position: "fixed", right: "4px", bottom: "4px", margin: "0", padding: "4px 6px", font: "11px/1.3 ui-monospace, monospace", background: "#000c", color: "#fff", zIndex: "10", pointerEvents: "none" });
  document.body.append(box);
  setInterval(() => {
    const { frameGap, drawMs, draws } = viewer.stats();
    box.textContent = `frame gap ${frameGap.toFixed(1)} ms\ndraw ${drawMs.toFixed(2)} ms\nframes ${draws}`;
  }, 250);
  const test = document.createElement("button");
  test.textContent = "Speed test";
  Object.assign(test.style, { position: "fixed", left: "8px", bottom: "calc(var(--tab-bar) + 60px)", zIndex: "10", padding: "10px 14px", borderRadius: "10px", border: "0", background: "#e2e7ef", color: "#111" });
  document.body.append(test);
  const frame = () => new Promise(requestAnimationFrame);
  const turned = async (ms) => { // a finger going round in small circles, so that it never leaves the figure
    const send = (type, x, y) => viewer.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 31, isPrimary: true, clientX: x, clientY: y, bubbles: true }));
    const gaps = [];
    const start = await frame();
    send("pointerdown", 100, 400);
    for (let last = start, now = start; now - start < ms; last = now) {
      send("pointermove", 100 + 260 * Math.sin((now - start) / 600), 400);
      now = await frame();
      gaps.push(now - last);
    }
    send("pointercancel", 100, 400);
    return `${Math.round(1000 * gaps.length / gaps.reduce((a, b) => a + b, 0))} a second, slowest ${Math.round(Math.max(...gaps.slice(2)))} ms`;
  };
  test.addEventListener("click", async (event) => {
    event.stopPropagation();
    test.textContent = "Testing…";
    const open = (muscle) => root.querySelector(`[data-action="muscle-open"][data-muscle="${muscle}"]`).click();
    const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
    viewer.turnTo("front");
    await pause(600);
    const whole = await turned(4000);
    open("chest");
    await pause(800);
    const one = await turned(4000);
    open("chest");
    test.textContent = `Whole: ${whole}. Chest: ${one}`;
  });
}
