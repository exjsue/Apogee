// UI smoke tests. Browser only: they mount the real UI into the page against a
// throwaway IndexedDB database and drive it with clicks and typing, the way a
// person would. They check that the screens are wired to the logic, not how
// they look. Not run by node --test.

import { createStore } from "../../src/storage/store.js";
import { createBackup } from "../../src/backup/backup.js";
import { createLogger } from "../../src/app/logger.js";
import { checkPersistence } from "../../src/app/persistence.js";
import { showDatabaseNotice } from "../../src/ui/db-notices.js";
import { installPullToRefresh } from "../../src/ui/pull-refresh.js";
import { SEED_EXERCISES, SEED_VERSION } from "../../src/domain/seed.js";
import { createExercise } from "../../src/domain/model.js";
import { draftFromWorkout, localDate } from "../../src/domain/workout-edit.js";
import { mountApp } from "../../src/ui/app.js";
import { createOffline, CACHE_PREFIX } from "../../src/app/offline.js";
import { createCatalogService, startAfterFirstPaint } from "../../src/app/catalog.js";
import { createCatalogStore } from "../../src/storage/catalog-store.js";
import { EXERCISE, makeDetails, rawCounts, failAfter } from "../store-rules.js";
import { incomingFile } from "../backup-rules.js";
import { readImportContext, applyStrongPlan } from "../../src/importers/strong-apply.js";
import { strongWorkoutId, strongExerciseId } from "../../src/importers/strong.js";
import { prepareStrongUndo, checkStrongUndo, applyStrongUndo } from "../../src/importers/strong-undo.js";
import { nameKey } from "../../src/domain/exercise-names.js";
import { iconShape } from "../../src/ui/svg-icon.js";
import { loadBody3d } from "../../src/ui/body-3d.js";
import { graphDates, MUSCLE_ROUTE } from "../../src/ui/body-view.js";
import { CHANGELOG, compareVersions } from "../../src/domain/changelog.js";
import { createStopwatchStore } from "../../src/ui/stopwatch.js";
import { demos } from "../../src/ui/demo-view.js";

export const uiRules = [];
const rule = (name, run) => uiRules.push({ name, run });

const HOUR = 60 * 60 * 1000;
const BENCH = "seed-barbell-bench-press";
demos.paused = false; // the app ships with the 3D demos paused; the rules here still check them, for when they return

// ---- helpers ----

const $ = (root, css) => root.querySelector(css);
const action = (root, name) => $(root, `[data-action="${name}"]`);
const field = (root, name) => $(root, `[data-field="${name}"]`);
const region = (root, name) => $(root, `[data-region="${name}"]`);
const click = (element) => element.click();

function setValue(element, value) {
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

async function waitFor(check, what, timeoutMs = 4000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    let value = null;
    try {
      value = check();
    } catch {
      value = null;
    }
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

// The same for something read from the database.
async function waitForStored(check, what, timeoutMs = 4000) {
  const deadline = Date.now() + timeoutMs;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const waitForText = (root, text) => waitFor(() => root.textContent.includes(text), `the text "${text}"`);

// Mounts the app against a fresh seeded database and cleans up afterwards. `catalog` is a library service,
// or a function that makes one from the adapter. The Body tab draws the 2D diagram unless `body3d` (a 3D loader,
// such as loadBody3d) is given: the "body" rules below are about the 2D diagram, the "body 3d" rules give the loader.
// Stands in for localStorage's last-read What's new version, so a test never marks the live app's notes as read.
export function memoryNotes(lastRead = null) {
  let value = lastRead;
  return { lastRead: () => value, markRead: (version) => { value = version; } };
}

// The same for where the inbox's feedback note stands.
export function memoryFeedbackAsk(state = null) {
  let value = state;
  return { read: () => value, write: (next) => { value = next; } };
}

// The same for a running stopwatch.
export function memoryStopwatch() {
  const kept = new Map();
  return createStopwatchStore({ getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) });
}

async function withApp(ctx, body, { prepare, offline, catalog, width, fontSize, height, body3d = null, notes = memoryNotes(), stopwatch = memoryStopwatch(), feedbackAsk = memoryFeedbackAsk() } = {}) {
  const adapter = ctx.createAdapter();
  const store = createStore(adapter);
  await store.open();
  await store.seedExercises(SEED_EXERCISES, SEED_VERSION);
  if (prepare) await prepare(store);
  const calls = { downloads: [], persist: 0 };
  const services = {
    logger: createLogger(store),
    backup: createBackup(adapter),
    downloadBlob: (blob, filename) => calls.downloads.push({ blob, filename }),
    readFileAsText: (file) => file.text(),
    strongImport: {
      readContext: () => readImportContext(adapter),
      apply: (plan) => applyStrongPlan(adapter, plan),
      prepare: (text) => prepareStrongUndo(text),
      undoCheck: (prepared) => checkStrongUndo(adapter, prepared),
      undoApply: (prepared, shown) => applyStrongUndo(adapter, prepared, shown),
    },
    persistence: {
      getStatus: () => store.getPersistStatus(),
      check: () => checkPersistence({
        request: async () => {
          calls.persist += 1;
          return { supported: true, persisted: false, error: null };
        },
        store,
      }),
    },
    ...(offline ? { offline } : {}),
    ...(catalog ? { catalog: typeof catalog === "function" ? catalog(adapter) : catalog } : {}),
  };
  // With a width, the app is mounted into an iframe of that width that loads the real stylesheet, so
  // the layout can be measured; the page's own styles are not touched.
  let frame = null;
  const root = document.createElement("div");
  if (width) {
    frame = document.createElement("iframe");
    frame.style.width = `${width}px`;
    // tall enough that the frame has no scroll bar of its own to narrow it; a short `height` makes the page scroll inside it
    frame.style.height = `${height ?? 4000}px`;
    frame.style.border = "0";
    frame.srcdoc = '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="../../src/ui/app.css"><body>';
    document.body.append(frame);
    await waitFor(() => frame.contentDocument.body && frame.contentDocument.styleSheets.length > 0 && frame.contentDocument.styleSheets[0].cssRules.length > 0, "the stylesheet in the frame");
    if (fontSize) frame.contentDocument.documentElement.style.fontSize = fontSize;
    root.id = "app"; // the page's own wrapper, which sets the side gutters
    frame.contentDocument.body.append(root);
  } else {
    document.body.append(root); // forms only submit when they are in the document
  }
  let app = null;
  try {
    app = await mountApp(root, services, { body3d, notes, stopwatch, feedbackAsk });
    await body({ root, store, adapter, services, calls, app, frame });
  } finally {
    root.remove(); // also stops any ticker, which only runs while its view is on the page
    if (frame !== null) frame.remove();
    if (app !== null) await app.idle(); // let a render that is still reading finish before the database is closed
  }
}

// The unchecked rows on screen, and the last one (the one to fill in).
const plannedRows = (root) => [...root.querySelectorAll('li.set-row[data-kind="planned"]')];
const loggedRows = (root) => [...root.querySelectorAll('li.set-row[data-kind="logged"]')];
const lastPlanned = (root) => plannedRows(root).at(-1);
const errorText = (root) => (region(root, "view-error") ? region(root, "view-error").textContent : "");

// Choosing an exercise puts it in the session with one unchecked row.
async function pickExercise(root, query, id) {
  click(await waitFor(() => action(root, "choose-exercise"), "the Choose exercise button"));
  setValue(await waitFor(() => field(root, "search"), "the search box"), query);
  click(await waitFor(() => $(root, `[data-action="pick-exercise"][data-exercise-id="${id}"]`), "the exercise in the list"));
  await waitFor(() => $(root, `.entry[data-exercise-id="${id}"] li.set-row[data-kind="planned"]`), "the first unchecked row");
}

// The kg/lb toggle lives in the Settings tab. A row has no unit menu of its own: a blank row
// is entered in the unit chosen there. So entering a set in a unit means choosing that unit
// first, then coming back to the Log tab.
async function chooseUnit(root, unit) {
  await goToTab(root, "settings");
  const toggle = $(root, `[data-action="set-unit"][data-unit="${unit}"]`);
  if (toggle.getAttribute("aria-pressed") !== "true") {
    click(toggle);
    await waitFor(() => $(root, `[data-action="set-unit"][data-unit="${unit}"]`).getAttribute("aria-pressed") === "true", `the ${unit} choice`);
  }
}

async function useUnit(root, unit) {
  await chooseUnit(root, unit);
  await goToTab(root, "log");
}

// A number of a set is a button that opens the number pad (at the end of the app, outside its drawing). What it shows is
// the number, then its unit; a suggested number has the class is-ghost and is not stored.
const numberCell = (row, name) => row.querySelector(`[data-action="edit-value"][data-field="${name}"]`);
const shownNumber = (row, name) => numberCell(row, name).querySelector("b").textContent;
const isSuggested = (row, name) => numberCell(row, name).classList.contains("is-ghost");
const padKey = (root, key) => click($(root, `.number-pad:not([inert]) [data-key="${key}"]`)); // one that just closed may still be sliding away
// Types a number with the pad, in place of the one that is there. It stays open and the number unsaved, until Done, another
// number or a tap elsewhere. "" leaves the number empty.
function typeNumber(root, row, name, text) {
  click(numberCell(row, name));
  if (text === "") padKey(root, "back");
  for (const key of text) padKey(root, key);
}
const closeNumberPad = async (root) => {
  const close = $(root, '.number-pad:not([inert]) [data-action="pad-close"]');
  if (close !== null) click(close);
  await waitFor(() => region(root, "number-pad") === null, "the number pad to close");
};
const closeSheet = async (root) => {
  click(action(root, "close-sheet"));
  await waitFor(() => $(root, ".sheet--action") === null, "the sheet to close");
};
// The three-dot menu of an exercise, and one of its rows.
async function exerciseMenu(root, id, item = null) {
  click(await waitFor(() => $(root, `[data-action="exercise-menu"][data-exercise-id="${id}"]`), "the three dots"));
  await waitFor(() => region(root, "exercise-menu"), "the menu");
  if (item !== null) click(action(root, item));
}

// A set by its id: a drawing replaces the element.
const rowOf = (root, id) => $(root, `li.set-row[data-set-id="${CSS.escape(id)}"]`);

// Types into the last unchecked row and taps its check.
async function submitSet(root, reps, weight, unit = "kg") {
  await useUnit(root, unit);
  const row = lastPlanned(root);
  typeNumber(root, row, "reps", reps);
  typeNumber(root, row, "weight", weight);
  const { setId } = row.dataset; // typing the weight saved the reps and drew the row again
  click(rowOf(root, setId).querySelector('[data-action="toggle-set"]'));
}

// Logs one set: adds a row if none is waiting, fills it and checks it.
async function logOneSet(root, reps, weight, unit) {
  const before = loggedRows(root).length;
  if (!lastPlanned(root)) {
    click(await waitFor(() => action(root, "add-set"), "the Add set button"));
    await waitFor(() => lastPlanned(root), "a new unchecked row");
  }
  await submitSet(root, reps, weight, unit);
  await waitFor(() => loggedRows(root).length === before + 1, "the set to be logged");
}

// The aria-label of the section each tab draws (History may show a workout's detail instead of the list).
// aria-current alone is not enough: an older render still in flight sets it from state.tab while it draws
// the previous tab's content, so the content itself must be waited for.
const TAB_CONTENT = { log: ["New"], history: ["History", "Workout detail"], exercises: ["Exercises"], body: ["Body"], rankings: ["Rankings"], settings: ["Settings"] };
// The bell opens the inbox, where the notices (the backup reminder, a new version) and What's new are.
const openInbox = async (root) => {
  click(action(root, "open-inbox"));
  await waitFor(() => $(root, '#view > section.view[aria-label="Inbox"]'), "the inbox");
};
const goToTab = async (root, tab, timeoutMs) => {
  click($(root, `[data-action="tab"][data-tab="${tab}"]`));
  await waitFor(() => $(root, `[data-action="tab"][data-tab="${tab}"]`).getAttribute("aria-current") === "page", `the ${tab} tab`, timeoutMs);
  await waitFor(() => TAB_CONTENT[tab].includes($(root, "#view > section.view")?.getAttribute("aria-label")), `the ${tab} tab's content`, timeoutMs);
};

// ---- tests ----

rule("ui: the app mounts with the log screen and five tabs; the unit toggle is only in Settings", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    ctx.assert.ok(root.textContent.includes("Apogee"));
    ctx.assert.ok(await waitFor(() => action(root, "choose-exercise"), "the Choose exercise button"));
    ctx.assert.deepEqual([...root.querySelectorAll('[data-action="tab"]')].map((b) => b.dataset.tab), ["log", "history", "exercises", "body", "settings"]);
    ctx.assert.equal(root.querySelectorAll('[data-action="set-unit"]').length, 0); // not in the header, not on Log
    ctx.assert.ok(root.textContent.includes("No workout in progress"));
    await goToTab(root, "settings");
    ctx.assert.equal(root.querySelectorAll('[data-action="set-unit"]').length, 2);
    const pressed = [...root.querySelectorAll('[data-action="set-unit"]')].filter((b) => b.getAttribute("aria-pressed") === "true");
    ctx.assert.deepEqual(pressed.map((b) => b.dataset.unit), ["lb"]); // the default
  });
});

rule("ui: the empty New tab keeps its pinned text, and the dumbbell icon is decoration (aria-hidden, no text)", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await waitFor(() => action(root, "choose-exercise"), "the Choose exercise button");
    const card = $(root, ".card.empty-state");
    ctx.assert.ok(card !== null, "the empty-state card is drawn");
    ctx.assert.ok(card.textContent.includes("No workout in progress. Checking your first set starts one."));
    const icon = card.querySelector("svg.empty-icon");
    ctx.assert.ok(icon !== null && icon.getAttribute("aria-hidden") === "true" && icon.getAttribute("focusable") === "false");
    ctx.assert.equal(icon.textContent, "");
    ctx.assert.equal(action(root, "choose-exercise").textContent, "Choose exercise"); // the plus and chevron add no characters
    ctx.assert.ok(region(root, "current-heading") !== null);
  });
});

rule("ui: with an exercise planned and no set logged, the card and the Choose exercise button are plain, not the empty state", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await pickExercise(root, "bench", BENCH);
    ctx.assert.ok(root.textContent.includes("No workout in progress"), "nothing is logged");
    ctx.assert.equal($(root, ".card.empty-state"), null);
    ctx.assert.equal($(root, "svg.empty-icon"), null);
    ctx.assert.equal(action(root, "choose-exercise").classList.contains("choose-empty"), false);
  });
});

rule("ui: choosing an exercise adds an unchecked row; checking it logs the set in the current workout", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await pickExercise(root, "bench", BENCH);
    ctx.assert.ok(root.textContent.includes("Barbell Bench Press"));
    // nothing is logged until a row is checked
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 });
    ctx.assert.ok(root.textContent.includes("No workout in progress"));
    await logOneSet(root, "8", "100", "kg");
    await waitForText(root, "Started");
    const logged = () => $(root, 'li[data-kind="logged"]');
    ctx.assert.equal(logged().querySelector('[data-cell="reps"]').textContent, "8 reps");
    ctx.assert.equal(logged().querySelector('[data-cell="weight"] .cell-note'), null); // entered in kg, shown in kg
    // stored in kg; with the display switched to lb it shows the converted weight and what was entered
    await chooseUnit(root, "lb");
    await goToTab(root, "log");
    await waitFor(() => logged().querySelector('[data-cell="weight"] .cell-value').textContent === "220.5 lb", "the weight in lb");
    ctx.assert.equal(logged().querySelector('[data-cell="weight"] .cell-note').textContent, "entered 100 kg");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
    // Add set gives a new blank unchecked row whose ghost (the quieter number) is the last set, shown in the selected unit
    click(action(root, "add-set"));
    const next = await waitFor(() => lastPlanned(root), "the new row");
    ctx.assert.deepEqual([shownNumber(next, "reps"), isSuggested(next, "reps")], ["8", true]);
    ctx.assert.deepEqual([shownNumber(next, "weight"), isSuggested(next, "weight")], ["220.5", true]); // the 100 kg ghost, shown in the selected lb
    ctx.assert.equal(next.querySelector('[data-cell="weight"] .cell-unit').textContent.trim(), "lb");
  });
});

rule("ui: a blank weight or blank reps shows an error, keeps the row unchecked and logs nothing", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, services, app }) => {
    await pickExercise(root, "bench", BENCH);
    await submitSet(root, "8", "");
    await waitFor(() => /weight is required/.test(errorText(root)), "the weight error");
    await submitSet(root, "", "100");
    await waitFor(() => /reps is required/.test(errorText(root)), "the reps error");
    // the pad has no comma, but a row planned with the old text fields may hold one
    await services.logger.updatePlannedSet(lastPlanned(root).dataset.setId, { reps: "8", weight: "1,500", unit: "kg" });
    await app.render();
    click(lastPlanned(root).querySelector('[data-action="toggle-set"]'));
    await waitFor(() => /weight must be a number/.test(errorText(root)), "the weight format error");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 });
    ctx.assert.equal(plannedRows(root).length, 1);
    await submitSet(root, "8", "0"); // an explicit zero is bodyweight
    await waitForText(root, "Bodyweight");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
  });
});

rule("ui: negative and too-large numbers say what is wrong", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, services, app }) => {
    await pickExercise(root, "bench", BENCH);
    // the pad cannot type a minus sign, but a row planned with the old text fields may hold one
    const checkOld = async (values) => {
      await services.logger.updatePlannedSet(lastPlanned(root).dataset.setId, { ...values, unit: "kg" });
      await app.render();
      click(lastPlanned(root).querySelector('[data-action="toggle-set"]'));
    };
    await checkOld({ reps: "8", weight: "-3" });
    await waitFor(() => errorText(root) === "weight can't be negative", "the negative weight message");
    await checkOld({ reps: "-3", weight: "100" });
    await waitFor(() => errorText(root) === "reps can't be negative", "the negative reps message");
    await submitSet(root, "920319039", "100"); // the pad stops at four digits, which is still too many
    await waitFor(() => errorText(root) === "reps is above the maximum of 1000", "the reps maximum message");
    await submitSet(root, "8", "2500.5", "kg");
    await waitFor(() => errorText(root) === "weight is above the maximum of 2500 kg", "the kg maximum message");
    // A row that already holds a weight keeps the unit it was typed in, so the pound limit is
    // checked on a blank row (another exercise) with the lb choice made first.
    await pickExercise(root, "squat", "seed-barbell-squat");
    await submitSet(root, "8", "5512", "lb");
    await waitFor(() => errorText(root) === "weight is above the maximum of 5511.55 lb", "the lb maximum message");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 });
  });
});

rule("ui: the kg/lb toggle changes what is displayed and is remembered, never what is stored", async (ctx) => {
  await withApp(ctx, async ({ root, store, adapter }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "5", "100", "kg");
    const weightCell = () => root.querySelector('li[data-kind="logged"] [data-cell="weight"]');
    await waitFor(() => weightCell().querySelector(".cell-value").textContent === "100 kg" && !weightCell().querySelector(".cell-note"), "weights shown in kg");
    ctx.assert.equal(await store.getPreferredUnit(), "kg");
    await chooseUnit(root, "lb");
    await goToTab(root, "log");
    await waitFor(() => weightCell().querySelector(".cell-value").textContent === "220.5 lb", "weights shown in lb");
    ctx.assert.equal(weightCell().querySelector(".cell-note").textContent, "entered 100 kg");
    ctx.assert.equal(await store.getPreferredUnit(), "lb");
    const sets = await adapter.transaction(["sets"], "readonly", (tx) => tx.getAll("sets"));
    ctx.assert.deepEqual(sets.map((s) => [s.weightValue, s.weightUnit]), [[100, "kg"]]);
  });
});

rule("ui: changing the unit in Settings while a workout is open updates the weights shown on Log and keeps the workout", async (ctx) => {
  await withApp(ctx, async ({ root, store, adapter }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "5", "100", "kg");
    click(await waitFor(() => action(root, "add-set"), "the Add set button")); // an unchecked row stays open, entered in kg
    const open = await waitFor(() => lastPlanned(root), "the unchecked row");
    ctx.assert.equal(open.querySelector('[data-cell="weight"] .cell-unit').textContent.trim(), "kg");
    const weightCell = () => root.querySelector('li[data-kind="logged"] [data-cell="weight"]');
    ctx.assert.equal(weightCell().querySelector(".cell-value").textContent, "100 kg");
    const before = await rawCounts(adapter);
    await chooseUnit(root, "lb");
    ctx.assert.equal(await store.getPreferredUnit(), "lb");
    await goToTab(root, "log");
    // the open workout is still there, its logged weight is shown converted with what was entered, and nothing was stored differently
    await waitFor(() => weightCell().querySelector(".cell-value").textContent === "220.5 lb", "the logged weight in lb");
    ctx.assert.equal(weightCell().querySelector(".cell-note").textContent, "entered 100 kg");
    ctx.assert.equal(plannedRows(root).length, 1);
    ctx.assert.deepEqual([shownNumber(plannedRows(root)[0], "weight"), isSuggested(plannedRows(root)[0], "weight")], ["220.5", true]); // the 100 kg ghost, shown in the selected lb
    ctx.assert.equal(plannedRows(root)[0].querySelector('[data-cell="weight"] .cell-unit').textContent.trim(), "lb");
    ctx.assert.deepEqual(await rawCounts(adapter), before);
    const sets = await adapter.transaction(["sets"], "readonly", (tx) => tx.getAll("sets"));
    ctx.assert.deepEqual(sets.map((s) => [s.weightValue, s.weightUnit]), [[100, "kg"]]);
    // and back: kg again
    await chooseUnit(root, "kg");
    await goToTab(root, "log");
    await waitFor(() => weightCell().querySelector(".cell-value").textContent === "100 kg" && !weightCell().querySelector(".cell-note"), "the logged weight in kg again");
  });
});

rule("ui: finishing the workout puts it in History, where its sets can be opened", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(await waitFor(() => action(root, "finish") && !action(root, "finish").disabled && action(root, "finish"), "the Finish button"));
    click(await waitFor(() => action(root, "confirm-finish-logged"), "the Finish question"));
    await waitForText(root, "Workout finished");
    await waitForText(root, "No workout in progress");
    await goToTab(root, "history");
    const row = await waitFor(() => $(root, '[data-action="open-workout"]'), "a workout in History");
    ctx.assert.ok(row.textContent.includes("1 exercise · 1 set"));
    click(row);
    await waitForText(root, "Barbell Bench Press");
    ctx.assert.ok(root.textContent.includes("8 reps"));
    click(await waitFor(() => action(root, "back-to-history"), "the back button"));
    await waitFor(() => region(root, "history-list"), "the history list");
  });
});

rule("ui: naming a workout: the title is typed in place, Enter saves,the name reaches History and wraps at 320px; History Edit clears it", async (ctx) => {
  const long = "W".repeat(80); // the longest name, with no space to break at
  await withApp(ctx, async ({ root, store, frame }) => {
    const doc = frame.contentDocument;
    const noSideScroll = (where) => ctx.assert.ok(doc.documentElement.scrollWidth <= frame.contentWindow.innerWidth, `no horizontal scroll: ${where}`);
    ctx.assert.equal(field(root, "workout-title"), null); // nothing planned: nothing to name
    await pickExercise(root, "bench", BENCH);
    const title = await waitFor(() => field(root, "workout-title"), "the title field");
    ctx.assert.ok(title.getBoundingClientRect().height >= 43.99, "a 44px target");
    title.focus();
    setValue(title, long);
    title.dispatchEvent(new frame.contentWindow.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    ctx.assert.equal(doc.activeElement === title, false, "Enter leaves the field");
    title.dispatchEvent(new Event("change", { bubbles: true })); // a value set by script fires no change of its own
    await waitFor(() => title.dataset.saved === long, "the saved name");
    ctx.assert.equal((await store.getWorkoutPlan()).name, long);
    ctx.assert.equal(field(root, "workout-title"), title); // saving draws nothing: the same field is still there
    noSideScroll("New tab");

    await logOneSet(root, "8", "100", "kg");
    click(await waitFor(() => action(root, "finish") && !action(root, "finish").disabled && action(root, "finish"), "the Finish button"));
    click(await waitFor(() => action(root, "confirm-finish-logged"), "the Finish question"));
    await waitForText(root, "Workout finished");
    ctx.assert.ok(region(root, "current-heading").textContent.includes("Current workout")); // the next workout starts unnamed
    await goToTab(root, "history");
    const row = await waitFor(() => $(root, '[data-action="open-workout"]'), "a workout in History");
    ctx.assert.equal(row.querySelector(".pick-name").textContent, long);
    ctx.assert.equal(row.querySelectorAll(".pick-meta").length, 2); // the date, then the counts
    noSideScroll("History list");
    click(row);
    await waitFor(() => region(root, "workout-date"), "the detail with its date line");
    ctx.assert.equal($(root, "h2.workout-name").textContent, long);
    noSideScroll("detail");

    click(await workoutMenu(root, "edit-workout"));
    const name = await waitFor(() => field(root, "past-name"), "the Name field");
    ctx.assert.equal(name.value, long);
    setValue(name, "");
    click(action(root, "save-past-edit"));
    await waitFor(() => region(root, "notice")?.textContent === "Workout saved.", "the saved notice");
    const [stored] = await store.listWorkouts();
    ctx.assert.equal(Object.prototype.hasOwnProperty.call(stored, "name"), false);
    ctx.assert.equal($(root, "h2.workout-name"), null);
  }, { width: 320 });
});

// Two finished workouts, one set each: bench 8 x 100 kg, then bench 5 x 120 kg.
async function twoFinishedWorkouts(store) {
  let time = Date.now() - 48 * HOUR;
  const logger = createLogger(store, { now: () => new Date(time) });
  for (const [reps, weight] of [["8", "100"], ["5", "120"]]) {
    await logger.logSet({ exerciseId: BENCH, reps, weight, weightUnit: "kg" });
    time += 30 * 60 * 1000;
    await logger.finishWorkout();
    time += 24 * HOUR;
  }
}

// ---- records and PR labels in a finished workout's detail ----

// Finished workouts from [[reps, weight], ...] lists, one list per workout, oldest first, all in kg.
const finishedWorkouts = (lists) => async (store) => {
  let time = Date.now() - 48 * HOUR;
  const logger = createLogger(store, { now: () => new Date(time) });
  for (const sets of lists) {
    for (const [reps, weight] of sets) {
      await logger.logSet({ exerciseId: BENCH, reps, weight, weightUnit: "kg" });
      time += 60 * 1000;
    }
    await logger.finishWorkout();
    time += 24 * HOUR;
  }
};

// Opens a finished workout's menu (the three dots) and gives one of its rows.
async function workoutMenu(root, name) {
  // a closed sheet stays in the page while it slides away, and a script's click would reach its buttons
  await waitFor(() => $(root, ".sheet.is-leaving") === null, "the last sheet gone");
  const dots = await waitFor(() => action(root, "workout-menu"), "the workout's three dots");
  dots.focus(); // as a keyboard would have: a sheet hands focus back to what had it
  click(dots);
  return waitFor(() => action(root, name), `the ${name} row`);
}
const workoutDots = (root) => action(root, "workout-menu");

// Opens the nth row (0 is the newest) of the History list.
async function openWorkout(root, n) {
  await goToTab(root, "history");
  const rows = await waitFor(() => { const found = root.querySelectorAll('[data-action="open-workout"]'); return found.length > n && found; }, "workouts in History");
  click(rows[n]);
  await waitFor(() => action(root, "back-to-history"), "the workout detail");
}

const recordsText = (root) => (region(root, "records") ? region(root, "records").textContent : null);

rule("ui: a finished workout's detail shows its exercise's records in the preferred unit, never volume, and no ignored line when nothing is left out", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await chooseUnit(root, "kg");
    await openWorkout(root, 0);
    ctx.assert.equal(recordsText(root), "Records: Heaviest 120 kg · Est. 1RM 140 kg · Most reps 10");
    ctx.assert.equal(region(root, "records-ignored"), null);
    click(action(root, "back-to-history"));
    await chooseUnit(root, "lb");
    await openWorkout(root, 0);
    ctx.assert.equal(recordsText(root), "Records: Heaviest 264.6 lb · Est. 1RM 308.7 lb · Most reps 10");
  }, { prepare: finishedWorkouts([[["8", "100"], ["5", "120"], ["3", "50"], ["10", "0"]]]) });
});

rule("ui: a PR label marks a set that was a record when done, once, and the Records line still shows the best", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openWorkout(root, 1); // A: 5 x 100 kg
    ctx.assert.equal(root.querySelectorAll('[data-region="pr"]').length, 1);
    ctx.assert.ok(region(root, "pr").textContent.includes("personal record"));
    click(action(root, "back-to-history"));
    await openWorkout(root, 0); // B: 5 x 90 kg, later
    ctx.assert.equal(region(root, "pr"), null);
    ctx.assert.equal(recordsText(root), "Records: Heaviest 100 kg · Est. 1RM 116.7 kg");
  }, { prepare: async (store) => { await store.setPreferredUnit("kg"); await finishedWorkouts([[["5", "100"]], [["5", "90"]]])(store); } });
});

rule("ui: sets left out of records are said so in the detail", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    const [first] = await adapter.transaction(["sets"], "readonly", (tx) => tx.getAll("sets"));
    // A set in a unit the record maths does not know, written past the store's validation.
    await adapter.transaction(["sets"], "readwrite", (tx) => tx.put("sets", { ...first, id: "odd-unit", order: 1, weightUnit: "st" }));
    await openWorkout(root, 0);
    ctx.assert.equal(region(root, "records-ignored").textContent, "1 set was left out of records: missing exercise or unit");
    ctx.assert.ok(root.textContent.includes("2. 5 reps · 100 st")); // the bad-unit set draws as stored
  }, { prepare: finishedWorkouts([[["5", "100"]]]) });
});

rule("ui: if the records cannot be read the detail still shows, without Records lines or PR labels", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openWorkout(root, 0);
    ctx.assert.ok(root.textContent.includes("5 reps"));
    ctx.assert.equal(region(root, "records"), null);
    ctx.assert.equal(region(root, "pr"), null);
    ctx.assert.equal(region(root, "view-error"), null);
  }, { prepare: async (store) => { await finishedWorkouts([[["5", "100"]]])(store); store.listFinishedSetRecords = async () => { throw new Error("boom"); }; } });
});

rule("ui: deleting a finished workout asks first, cancel keeps it, confirm removes it", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    const rows = () => root.querySelectorAll('[data-action="open-workout"]');
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 2, entries: 2, sets: 2 });
    await goToTab(root, "history");
    await waitFor(() => rows().length === 2, "two workouts in History");

    click(rows()[0]); // the newest
    click(await workoutMenu(root, "delete-workout"));
    const confirm = await waitFor(() => region(root, "confirm-delete"), "the confirmation");
    ctx.assert.ok(confirm.textContent.includes("Delete this workout and its 1 set?"));
    ctx.assert.ok(/cannot be undone/.test(confirm.textContent));
    ctx.assert.ok(/export your data first/.test(confirm.textContent));
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 2, entries: 2, sets: 2 }); // nothing yet

    // Cancel changes nothing
    click(action(root, "cancel-delete-workout"));
    await waitFor(() => !region(root, "confirm-delete") && document.activeElement === workoutDots(root), "the confirmation to close, focus back on the three dots");
    ctx.assert.ok(action(root, "back-to-history")); // still looking at the workout
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 2, entries: 2, sets: 2 });

    // Confirm removes it and returns to the refreshed list
    click(await workoutMenu(root, "delete-workout"));
    click(await waitFor(() => action(root, "confirm-delete-workout"), "the confirm button"));
    await waitFor(() => region(root, "history-list") && rows().length === 1, "the list with one workout left");
    ctx.assert.equal(region(root, "notice").textContent, "Workout deleted.");
    ctx.assert.equal(action(root, "back-to-history"), null);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });

    // Deleting the last one shows the empty state
    click(rows()[0]);
    click(await workoutMenu(root, "delete-workout"));
    click(await waitFor(() => action(root, "confirm-delete-workout"), "the confirm button"));
    await waitForText(root, "No finished workouts yet");
    ctx.assert.equal(region(root, "history-list"), null);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 });
  }, { prepare: twoFinishedWorkouts });
});

rule("ui: leaving a workout detail closes its delete confirmation", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await goToTab(root, "history");
    click(await waitFor(() => $(root, '[data-action="open-workout"]'), "a workout in History"));
    click(await workoutMenu(root, "delete-workout"));
    await waitFor(() => region(root, "confirm-delete"), "the confirmation");
    click(action(root, "close-sheet"));
    await waitFor(() => !region(root, "confirm-delete"), "the sheet gone");
    click(action(root, "back-to-history"));
    await waitFor(() => region(root, "history-list"), "the list");
    click($(root, '[data-action="open-workout"]'));
    await waitFor(() => workoutDots(root), "the detail again");
    ctx.assert.equal(region(root, "confirm-delete"), null); // asks again from scratch
    click(await workoutMenu(root, "delete-workout"));
    await goToTab(root, "settings"); // leaving the tab takes the question with it
    ctx.assert.equal(region(root, "confirm-delete"), null);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 2, entries: 2, sets: 2 });
  }, { prepare: twoFinishedWorkouts });
});

rule("ui: Save as template asks for a name, shows the refusal and keeps the field, then stores the template and returns focus to the button", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    await goToTab(root, "history");
    click(await waitFor(() => $(root, '[data-action="open-workout"]'), "a workout in History"));
    click(await workoutMenu(root, "save-template"));
    const name = await waitFor(() => field(root, "template-name"), "the name field");
    await waitFor(() => document.activeElement === field(root, "template-name"), "focus in the name field");

    click(action(root, "confirm-save-template")); // no name
    await waitFor(() => region(root, "template-error") && !region(root, "template-error").hidden
      && region(root, "template-error").textContent.includes("Give the template a name."), "the name error");
    ctx.assert.deepEqual(await store.listTemplates(), []);

    setValue(name, "  Bench   day ");
    click(action(root, "confirm-save-template"));
    await waitForText(root, 'Saved template "Bench day" with 1 exercise.');
    await waitFor(() => document.activeElement === workoutDots(root), "focus back on the three dots");
    const saved = await store.listTemplates();
    ctx.assert.deepEqual(saved.map((template) => [template.name, template.exercises]), [["Bench day", [{ exerciseId: BENCH, setCount: 1 }]]]);
  }, { prepare: twoFinishedWorkouts });
});

// ---- editing a finished workout ----

const pastSets = (root) => [...root.querySelectorAll("li.past-set")];
const pastField = (li, name) => li.querySelector(`[data-field="past-${name}"]`);
const storedTree = async (store) => Promise.all((await store.listWorkouts()).map((workout) => store.getWorkoutWithDetails(workout.id)));

async function openEdit(root) {
  await openWorkout(root, 0);
  click(await workoutMenu(root, "edit-workout"));
  await waitFor(() => field(root, "past-date") && document.activeElement === field(root, "past-date"), "edit mode with focus on the date");
}

async function addPastExercise(root, query, id) {
  setValue(field(root, "past-exercise-search"), query);
  click(await waitFor(() => $(root, `[data-action="past-add-exercise"][data-exercise-id="${id}"]`), "the exercise in the matches"));
}

rule("ui: Edit in History: Back with changes asks first; Keep editing keeps them, Discard drops every one, stores nothing and returns focus to Edit; Back without changes does not ask", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    const before = await storedTree(store);
    await openEdit(root);
    setValue(field(root, "past-date"), "2026-01-01");
    setValue(pastField(pastSets(root)[0], "reps"), "1");
    click(pastSets(root)[1].querySelector('[data-action="past-delete-set"]'));
    await waitFor(() => pastSets(root).length === 1, "one set left in the draft");
    await addPastExercise(root, "squat", "seed-barbell-squat");
    await waitFor(() => pastSets(root).length === 2, "the new exercise's blank set");
    click(action(root, "cancel-past-edit"));
    await waitFor(() => region(root, "confirm-discard") && document.activeElement === action(root, "keep-past-edit"), "the question, with focus on Keep editing");
    click(action(root, "keep-past-edit"));
    await waitFor(() => region(root, "confirm-discard") === null, "the question closed");
    ctx.assert.equal(pastField(pastSets(root)[0], "reps").value, "1", "the changes are still there");
    click(action(root, "cancel-past-edit"));
    click(await waitFor(() => action(root, "discard-past-edit"), "the question again"));
    await waitFor(() => document.activeElement === workoutDots(root), "focus back on the three dots");
    ctx.assert.ok(root.textContent.includes("8 reps · 100 kg") && root.textContent.includes("5 reps · 110 kg"));
    ctx.assert.deepEqual(await storedTree(store), before);
    click(await workoutMenu(root, "edit-workout")); // opens again from the stored workout, not the discarded draft
    await waitFor(() => pastSets(root).length === 2 && pastField(pastSets(root)[0], "reps").value === "8", "a fresh draft");
    click(action(root, "cancel-past-edit"));
    await waitFor(() => workoutDots(root), "back at once: nothing was changed");
  }, { prepare: async (store) => { await store.setPreferredUnit("kg"); await finishedWorkouts([[["8", "100"], ["5", "110"]]])(store); } });
});

rule("ui: Edit in History: change, delete and add sets, add an exercise, mark a warm-up; Save stores it and the list counts working sets", async (ctx) => {
  await withApp(ctx, async ({ root, store, adapter }) => {
    await openEdit(root);
    setValue(pastField(pastSets(root)[0], "reps"), "9");
    const unit = pastField(pastSets(root)[0], "unit");
    unit.value = "lb";
    unit.dispatchEvent(new Event("change", { bubbles: true }));
    click(pastSets(root)[1].querySelector('[data-action="past-delete-set"]'));
    await waitFor(() => pastSets(root).length === 1, "the set deleted from the draft");
    click(action(root, "past-add-set"));
    await waitFor(() => pastSets(root).length === 2 && document.activeElement === pastField(pastSets(root)[1], "reps"), "a blank set with focus on its reps");
    setValue(pastField(pastSets(root)[1], "reps"), "10");
    setValue(pastField(pastSets(root)[1], "weight"), "40");
    const warmup = pastField(pastSets(root)[1], "warmup");
    warmup.checked = true;
    warmup.dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => pastSets(root)[1].dataset.warmup === "true", "the set drawn as a warm-up");
    await addPastExercise(root, "squat", "seed-barbell-squat");
    await waitFor(() => pastSets(root).length === 3, "the new exercise's blank set");
    setValue(pastField(pastSets(root)[2], "reps"), "5");
    setValue(pastField(pastSets(root)[2], "weight"), "140");
    click(action(root, "save-past-edit"));
    await waitFor(() => region(root, "notice")?.textContent === "Workout saved.", "the saved notice");
    await waitFor(() => document.activeElement === workoutDots(root), "focus back on the three dots");
    ctx.assert.equal(field(root, "past-date"), null);
    ctx.assert.ok(root.textContent.includes("9 reps · 45.4 kg (entered 100 lb)"));
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 2, sets: 3 });
    const [saved] = await storedTree(store);
    ctx.assert.deepEqual(saved.entries.map((entry) => entry.sets.map((set) => [set.reps, set.weightValue, set.weightUnit, set.isWarmup])), [[[9, 100, "lb", false], [10, 40, "lb", true]], [[5, 140, "kg", false]]]); // a new set takes the unit of the set above it
    click(action(root, "back-to-history"));
    await waitFor(() => region(root, "history-list"), "the list");
    ctx.assert.ok($(root, '[data-action="open-workout"] .pick-meta').textContent.includes("2 exercises · 2 sets"));
  }, { prepare: async (store) => { await store.setPreferredUnit("kg"); await finishedWorkouts([[["8", "100"], ["5", "110"]]])(store); } });
});

rule("ui: Edit in History: a refused value, a future date or a change from elsewhere is said so, the draft stays and nothing is stored", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    const before = await storedTree(store);
    await openEdit(root);
    setValue(pastField(pastSets(root)[0], "reps"), "");
    click(action(root, "save-past-edit"));
    await waitFor(() => /set 1: reps is required/.test(region(root, "past-edit-error")?.textContent), "the reps error");
    ctx.assert.equal(pastField(pastSets(root)[0], "reps").value, "");
    setValue(pastField(pastSets(root)[0], "reps"), "8");
    const tomorrow = new Date(Date.now() + 24 * HOUR);
    setValue(field(root, "past-date"), `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`);
    click(action(root, "save-past-edit"));
    await waitFor(() => /in the future/.test(region(root, "past-edit-error")?.textContent), "the future-date error");
    ctx.assert.deepEqual(await storedTree(store), before);

    // Another tab saves an edit of the same workout meanwhile.
    const other = createLogger(store);
    const detail = await other.getWorkoutDetail(before[0].id);
    const draft = draftFromWorkout(detail);
    draft.entries[0].sets[0].reps = "7";
    await other.saveWorkoutEdit(detail, draft);
    const changed = await storedTree(store);
    setValue(field(root, "past-date"), localDate(before[0].startedAt));
    setValue(pastField(pastSets(root)[0], "reps"), "3");
    click(action(root, "save-past-edit"));
    await waitFor(() => /changed somewhere else/.test(region(root, "past-edit-error")?.textContent), "the conflict error");
    ctx.assert.deepEqual(await storedTree(store), changed);
  }, { prepare: finishedWorkouts([[["8", "100"]]]) });
});

const startButton = (root, id) => $(root, `[data-action="start-template"][data-template-id="${id}"]`);
const templateButton = (root, name, id) => $(root, `[data-action="${name}"][data-template-id="${id}"]`);

// Opens a template's sheet (the three dots; the first template when no id is given) and gives one of its rows.
async function templateMenu(root, name, id = null) {
  await waitFor(() => $(root, ".sheet.is-leaving") === null, "the last sheet gone");
  const one = (action) => (id === null ? $(root, `[data-action="${action}"]`) : templateButton(root, action, id));
  const dots = await waitFor(() => one("template-menu"), "the template's three dots");
  dots.focus();
  click(dots);
  return waitFor(() => one(name), `the template's ${name} row`);
}

rule("ui: templates on the New tab: list with exercise counts, Start (refused while rows are planned, not drawn while a workout runs), rename, delete with confirm", async (ctx) => {
  const prepare = async (store) => {
    await store.saveTemplate({ id: "t-a", name: "Push", exercises: [{ exerciseId: BENCH, setCount: 3 }, { exerciseId: "seed-barbell-squat", setCount: 2 }] });
    await store.saveTemplate({ id: "t-b", name: "Push", exercises: [{ exerciseId: BENCH, setCount: 1 }] }); // same name, told apart by the count
  };
  await withApp(ctx, async ({ root, store, adapter }) => {
    await waitFor(() => region(root, "templates"), "the templates section");
    ctx.assert.deepEqual(
      [...root.querySelectorAll('[data-region="templates"] li')].map((li) => li.querySelector(".pick-name").textContent + li.querySelector(".pick-meta").textContent),
      ["Push · 2 exercises", "Push · 1 exercise"],
    );
    ctx.assert.equal(startButton(root, "t-a").getAttribute("aria-label"), 'Start "Push" (2 exercises)');

    // Start: the exercises and blank unchecked rows appear, focus goes to the workout
    click(startButton(root, "t-a"));
    await waitFor(() => plannedRows(root).length === 5, "five unchecked rows");
    await waitForText(root, 'Started from "Push".');
    await waitFor(() => document.activeElement === region(root, "current-heading"), "focus on Current workout");
    ctx.assert.equal(loggedRows(root).length, 0);

    // rows planned, no workout yet: refused with nothing added; focus stays on the Start button
    click(startButton(root, "t-b"));
    await waitFor(() => errorText(root).includes("Sets are already planned"), "the refusal");
    ctx.assert.ok(errorText(root).includes("Finish workout"));
    ctx.assert.equal(plannedRows(root).length, 5);
    await waitFor(() => document.activeElement === startButton(root, "t-b"), "focus on Start");

    // a running workout: refused too
    const first = plannedRows(root)[0].dataset.setId;
    typeNumber(root, rowOf(root, first), "reps", "5");
    typeNumber(root, rowOf(root, first), "weight", "100");
    click(rowOf(root, first).querySelector('[data-action="toggle-set"]'));
    await waitFor(() => loggedRows(root).length === 1, "a logged set");
    await waitFor(() => region(root, "templates") === null, "the templates to go while a workout runs");
    ctx.assert.equal(startButton(root, "t-b"), null, "no Start during a workout (the logger refuses too: tests/template-rules.js)");
    ctx.assert.equal(plannedRows(root).length, 4);
    click(action(root, "discard"));
    click(await waitFor(() => action(root, "confirm-discard"), "the discard question"));
    await waitFor(() => region(root, "templates") !== null, "the templates again after the workout");

    // Rename and Delete are behind the three-dot button
    ctx.assert.equal(templateButton(root, "rename-template", "t-b"), null, "Rename is not shown until the menu is opened");
    const renameRow = await templateMenu(root, "rename-template", "t-b");
    ctx.assert.ok(renameRow.getClientRects().length > 0, "the menu shows Rename");
    ctx.assert.ok(region(root, "template-actions").contains(renameRow), "in the sheet");

    // rename: an empty name is refused and the field stays; a good one is saved
    click(renameRow);
    const input = await waitFor(() => field(root, "template-name"), "the rename field");
    await waitFor(() => document.activeElement === field(root, "template-name"), "focus in the rename field");
    ctx.assert.equal(input.value, "Push");
    setValue(input, "");
    click(action(root, "save-rename-template"));
    await waitFor(() => region(root, "template-error") && !region(root, "template-error").hidden, "the rename error");
    ctx.assert.equal((await store.getTemplate("t-b")).name, "Push");
    setValue(input, "   ");
    click(action(root, "save-rename-template"));
    await waitFor(() => region(root, "template-error").textContent === "Give the template a name.", "the blank-name message");
    ctx.assert.equal((await store.getTemplate("t-b")).name, "Push");
    setValue(input, "Pull");
    click(action(root, "save-rename-template"));
    await waitForText(root, 'Renamed to "Pull".');
    await waitFor(() => document.activeElement === templateButton(root, "template-menu", "t-b"), "focus back on the three dots");
    ctx.assert.equal((await store.getTemplate("t-b")).name, "Pull");

    // delete: Keep changes nothing; Delete removes only the template
    const before = await rawCounts(adapter);
    click(await templateMenu(root, "delete-template", "t-b"));
    await waitFor(() => region(root, "confirm-delete-template"), "the confirmation");
    ctx.assert.equal((await store.listTemplates()).length, 2);
    click(action(root, "cancel-delete-template"));
    await waitFor(() => !region(root, "confirm-delete-template") && document.activeElement === templateButton(root, "template-menu", "t-b"), "the confirmation to close");
    click(await templateMenu(root, "delete-template", "t-b"));
    click(await waitFor(() => action(root, "confirm-delete-template"), "the confirm button"));
    await waitForText(root, 'Deleted the template "Pull".');
    await waitFor(() => document.activeElement === region(root, "templates-heading"), "focus on the Templates heading");
    ctx.assert.deepEqual((await store.listTemplates()).map((template) => template.id), ["t-a"]);

    // the last one: the section goes, focus moves to the Current workout heading
    click(await templateMenu(root, "delete-template", "t-a"));
    click(await waitFor(() => action(root, "confirm-delete-template"), "the confirm button"));
    await waitFor(() => region(root, "templates") === null && document.activeElement === region(root, "current-heading"), "the section gone, focus on Current workout");
    ctx.assert.deepEqual(await store.listTemplates(), []);
    ctx.assert.deepEqual(await rawCounts(adapter), before);
  }, { prepare });
});

rule("ui: adding a custom exercise needs a primary muscle, then selects the new exercise", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    click(await waitFor(() => action(root, "choose-exercise"), "the Choose exercise button"));
    click(await waitFor(() => action(root, "add-custom"), "the Add custom exercise button"));
    setValue(await waitFor(() => field(root, "custom-name"), "the name field"), "  My   cable fly ");
    click(action(root, "save-custom"));
    await waitFor(() => region(root, "custom-error") && !region(root, "custom-error").hidden, "the muscle error");
    ctx.assert.ok(/at least one muscle/.test(region(root, "custom-error").textContent));
    root.querySelector('input[data-group="primary"][value="chest"]').checked = true;
    root.querySelector('input[data-group="secondary"][value="front_delts"]').checked = true;
    root.querySelector('input[data-group="equipment"][value="cable"]').checked = true;
    click(action(root, "save-custom"));
    await waitFor(() => lastPlanned(root), "the first row for the new exercise");
    ctx.assert.ok(root.textContent.includes("My cable fly"));
    const saved = (await store.listExercises()).find((exercise) => exercise.name === "My cable fly");
    ctx.assert.ok(saved && saved.isCustom === true);
    ctx.assert.deepEqual(saved.primaryMuscles, ["chest"]);
  });
});

rule("ui: deleting a set offers Undo, which brings it back; discarding the workout asks first", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    await logOneSet(root, "6", "100", "kg");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 2 });

    const saved = async () => { const { workouts, entries, sets } = await storedWorkout(adapter); return { workouts, entries, sets }; };
    const stored = await saved();
    click(await waitFor(() => action(root, "delete-set"), "a Delete button"));
    const toast = await waitFor(() => region(root, "toast"), "the message with Undo");
    ctx.assert.ok(toast.textContent.includes("Set 1 deleted"), toast.textContent);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
    click(action(root, "undo"));
    await waitFor(() => root.querySelectorAll("li[data-set-id]").length === 2, "both sets again");
    ctx.assert.deepEqual(await saved(), stored, "stored exactly as before");

    click(action(root, "delete-set"));
    await waitFor(() => root.querySelectorAll("li[data-set-id]").length === 1, "one set left");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });

    click(action(root, "discard"));
    await waitForText(root, "Discard this workout and its 1 set?");
    click(action(root, "keep-workout"));
    await waitFor(() => action(root, "discard"), "the discard button again");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });

    click(action(root, "discard"));
    click(await waitFor(() => action(root, "confirm-discard"), "the confirm button"));
    await waitForText(root, "Workout discarded.");
    await waitForText(root, "No workout in progress");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 });
  });
});

async function staleSetup(store) {
  await store.saveExercise(EXERCISE);
  const d = makeDetails("old", 1, 2);
  await store.saveWorkoutWithDetails(
    { ...d.workout, startedAt: new Date(Date.now() - 14 * HOUR).toISOString() },
    d.entries,
    d.sets,
  );
}

rule("ui: an unfinished workout over 12 hours old is offered Continue, Finish or Discard, never continued silently", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    const card = await waitFor(() => region(root, "stale-workout"), "the unfinished workout notice");
    ctx.assert.ok(card.textContent.includes("Unfinished workout from"));
    ctx.assert.ok(action(root, "continue-stale") && action(root, "finish-stale") && action(root, "discard-stale"));
    ctx.assert.equal(action(root, "choose-exercise"), null); // logging is blocked until it is resolved
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 2 });
    click(action(root, "continue-stale"));
    await waitFor(() => action(root, "choose-exercise"), "logging to be allowed");
    ctx.assert.equal(region(root, "stale-workout"), null);
  }, { prepare: staleSetup });
});

rule("ui: Discard on an old unfinished workout asks first and removes it; Finish ends it", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    click(await waitFor(() => action(root, "discard-stale"), "the Discard button"));
    await waitForText(root, "Discard this workout and its 2 sets?");
    click(action(root, "keep-workout"));
    await waitFor(() => action(root, "discard-stale"), "the choices again");
    click(action(root, "discard-stale"));
    click(await waitFor(() => action(root, "confirm-discard"), "the confirm button"));
    await waitForText(root, "Workout discarded.");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 });
  }, { prepare: staleSetup });

  await withApp(ctx, async ({ root, store }) => {
    click(await waitFor(() => action(root, "finish-stale"), "the Finish button"));
    await waitForText(root, "Workout finished.");
    const [workout] = await store.listWorkouts();
    ctx.assert.ok(workout.endedAt !== null);
  }, { prepare: staleSetup });
});

rule("ui: deleting the last template while a workout is unfinished moves focus to that card's heading", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    click(await templateMenu(root, "delete-template"));
    click(await waitFor(() => action(root, "confirm-delete-template"), "the confirm button"));
    await waitFor(() => region(root, "templates") === null && document.activeElement === region(root, "stale-heading"), "the section gone, focus on the unfinished workout");
  }, {
    prepare: async (store) => {
      await staleSetup(store);
      await store.saveTemplate({ name: "Push", exercises: [{ exerciseId: BENCH, setCount: 1 }] });
    },
  });
});

rule("ui: export warns that the file is unencrypted, downloads, and shows copyable text", async (ctx) => {
  await withApp(ctx, async ({ root, calls }) => {
    await goToTab(root, "settings");
    const warning = await waitFor(() => region(root, "export-warning"), "the export warning");
    ctx.assert.ok(/not encrypted/.test(warning.textContent));
    ctx.assert.ok(/cannot control where/.test(warning.textContent));
    ctx.assert.ok(/No export has been confirmed/.test(region(root, "last-export").textContent));

    click(action(root, "download-export"));
    await waitFor(() => calls.downloads.length === 1, "the download to start");
    ctx.assert.ok(/^apogee-export-\d{4}-\d{2}-\d{2}\.json$/.test(calls.downloads[0].filename));
    ctx.assert.equal(calls.downloads[0].blob.type, "application/json");
    await waitFor(() => /started .* not confirmed/.test(region(root, "last-export").textContent), "the export attempt");
    ctx.assert.ok(/No export has been confirmed/.test(region(root, "last-export").textContent));
    ctx.assert.equal(region(root, "export-confirm") !== null, true);
    click(action(root, "confirm-export-saved"));
    await waitFor(() => /Last export confirmed as saved/.test(region(root, "last-export").textContent), "the confirmed export");
    ctx.assert.equal(region(root, "export-confirm"), null);

    click(action(root, "show-export-text"));
    const box = await waitFor(() => field(root, "export-text"), "the export text box");
    const doc = JSON.parse(box.value);
    ctx.assert.equal(doc.app, "apogee-export");
    ctx.assert.equal(doc.data.exercises.length, SEED_EXERCISES.length);
    ctx.assert.ok(action(root, "select-export-text") && action(root, "copy-export-text"));
  });
});

rule("ui: a set goes template, resting, done; tapping its running time changes only that rest; unchecking resets it", async (ctx) => {
  await withApp(ctx, async ({ root, services, store }) => {
    await pickExercise(root, "bench", BENCH);
    const row = () => root.querySelector("li.set-row");
    const line = () => row().querySelector(".rest-line");
    const planned = async () => (await services.logger.getSession()).blocks[0].rows[0].restSeconds;
    // template: no rest line, only the exercise's rest (3:00) in its menu
    ctx.assert.deepEqual([row().dataset.phase, line()], ["template", null]);
    await exerciseMenu(root, BENCH);
    ctx.assert.equal(action(root, "update-rest-timers").querySelector(".sheet-value").textContent, "3:00");
    await closeSheet(root);
    await services.logger.setRest(row().dataset.setId, 18);
    ctx.assert.equal(await planned(), 18);

    await submitSet(root, "8", "100", "kg");
    await waitFor(() => row().dataset.phase === "resting", "the timer to start");
    ctx.assert.equal(row().querySelector('[data-action="toggle-set"]').getAttribute("aria-pressed"), "true");
    ctx.assert.ok(/^Rest 0:1[78]$/.test(line().querySelector(".rest-time").textContent), line().textContent);
    ctx.assert.ok(line().querySelector(".rest-bar").value > 0.8, "the bar is nearly full");

    // tapping the time changes this set's rest, and nothing else's
    click(line());
    const dial = await waitFor(() => region(root, "rest-dial"), "the running rest");
    ctx.assert.ok(/^0:1[678]$/.test(dial.textContent), dial.textContent);
    click(action(root, "rest-less"));
    await waitFor(() => /^0:0[0-3]$/.test(dial.textContent), "15 seconds less");
    const [workout] = await store.listWorkouts();
    ctx.assert.equal((await store.getWorkoutWithDetails(workout.id)).entries[0].sets[0].restSeconds, 3);
    ctx.assert.equal((await store.getExercise(BENCH)).defaultRestSeconds ?? 180, 180, "the exercise keeps its own rest");

    // done: the row is greyed, its rest line is gone, and so is the sheet about it
    await waitFor(() => row().dataset.phase === "done", "the timer to run out", 6000);
    await waitFor(() => line() === null && region(root, "running-rest") === null, "the line and the sheet to go");
    ctx.assert.equal(row().querySelector('[data-action="edit-rest"]'), null); // a done set keeps its rest

    // unchecking returns it to the template state with its own rest
    click(row().querySelector('[data-action="toggle-set"]'));
    await waitFor(() => row().dataset.phase === "template", "the template state");
    ctx.assert.equal(await planned(), 3);
  });
});

rule("ui: Skip rest ends the running rest at once, and the set keeps the rest that was taken", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(await waitFor(() => action(root, "edit-rest"), "the running rest"));
    click(await waitFor(() => action(root, "rest-skip"), "Skip rest"));
    await waitFor(() => loggedRows(root)[0].dataset.phase === "done" && region(root, "running-rest") === null, "the rest to be over");
    const [workout] = await store.listWorkouts();
    const { restSeconds } = (await store.getWorkoutWithDetails(workout.id)).entries[0].sets[0];
    ctx.assert.ok(restSeconds >= 0 && restSeconds < 10, String(restSeconds));
  });
});

rule("ui: the running timer counts down, and checking another set puts the earlier one in done", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    const first = () => loggedRows(root)[0];
    await waitFor(() => first().dataset.phase === "resting", "the first timer");
    await waitFor(() => first().querySelector(".rest-time").textContent === "Rest 2:59", "the countdown to tick", 4000);
    await logOneSet(root, "8", "100", "kg");
    await waitFor(() => first().dataset.phase === "done", "the first set to be done");
    ctx.assert.equal(loggedRows(root)[1].dataset.phase, "resting");
    click(loggedRows(root)[1].querySelector('[data-action="toggle-set"]')); // uncheck the new one
    await waitFor(() => plannedRows(root).length === 1, "the row to be planned again");
    ctx.assert.equal(first().dataset.phase, "done"); // not revived
    ctx.assert.equal(first().querySelector(".rest-time"), null);
  });
});

rule("ui: a timer running out while you type changes only its own rest line, never the number or the note you are typing", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    await pickExercise(root, "bench", BENCH);
    await services.logger.setRest(lastPlanned(root).dataset.setId, 3);
    await logOneSet(root, "8", "100", "kg");
    const first = () => loggedRows(root)[0];
    await waitFor(() => first().dataset.phase === "resting", "the timer to start");
    click(await waitFor(() => action(root, "add-set"), "the Add set button"));
    const row = await waitFor(() => lastPlanned(root), "the new row");
    typeNumber(root, row, "reps", "12");
    await waitFor(() => first().dataset.phase === "done", "the timer to run out", 6000);
    await waitFor(() => first().querySelector(".rest-line") === null, "its line to go");
    ctx.assert.equal(lastPlanned(root), row); // the same element, not a copy
    ctx.assert.deepEqual([shownNumber(row, "reps"), numberCell(row, "reps").classList.contains("is-typed"), region(root, "number-pad") !== null], ["12", true, true]);
    padKey(root, "0"); // and typing goes on where it was
    ctx.assert.equal(shownNumber(row, "reps"), "120");
    await closeNumberPad(root);

    // the same for a note, which has a cursor
    await services.logger.setRest(row.dataset.setId, 3);
    await waitFor(() => lastPlanned(root) !== row && shownNumber(lastPlanned(root), "reps") === "120", "the typed number saved");
    click(lastPlanned(root).querySelector('[data-action="toggle-set"]'));
    await waitFor(() => loggedRows(root)[1]?.dataset.phase === "resting", "the second timer");
    await exerciseMenu(root, BENCH, "write-note");
    const note = document.activeElement;
    ctx.assert.equal(note.dataset.field, "exercise-note");
    setValue(note, "slow");
    note.setSelectionRange(1, 1); // the cursor sits between the letters
    await waitFor(() => loggedRows(root)[1].dataset.phase === "done", "the timer to run out", 6000);
    ctx.assert.deepEqual([note.isConnected, note.value, document.activeElement === note, note.selectionStart], [true, "slow", true, 1]);
  });
});

rule("ui: a redraw nobody asked for waits while text is unsaved, then draws and keeps the text; a number in the pad is kept through any redraw", async (ctx) => {
  await withApp(ctx, async ({ root, app }) => {
    await pickExercise(root, "bench", BENCH);
    await exerciseMenu(root, BENCH, "write-note");
    const note = document.activeElement;
    setValue(note, "slow"); // typed, not yet saved
    note.dispatchEvent(new Event("input", { bubbles: true }));
    await app.renderInBackground();
    await new Promise((resolve) => setTimeout(resolve, 400));
    ctx.assert.equal(field(root, "exercise-note"), note); // not replaced
    note.blur(); // leaving the field saves it
    note.dispatchEvent(new Event("change", { bubbles: true }));
    const drawn = await waitFor(() => (field(root, "exercise-note") !== note ? field(root, "exercise-note") : null), "the waiting redraw");
    ctx.assert.equal(drawn.value, "slow"); // saved, so the redraw shows it

    // the pad is outside the drawing: a redraw goes ahead, and the number typed so far is in the new row
    const row = lastPlanned(root);
    typeNumber(root, row, "reps", "12");
    await app.render();
    ctx.assert.ok(lastPlanned(root) !== row, "drawn again");
    ctx.assert.equal(shownNumber(lastPlanned(root), "reps"), "12");
    padKey(root, "0");
    await closeNumberPad(root);
    await app.render();
    ctx.assert.deepEqual([shownNumber(lastPlanned(root), "reps"), isSuggested(lastPlanned(root), "reps")], ["120", false], "saved by Done");
  });
});

rule("ui: Add set shows no timer; finishing with unchecked sets asks first, then keeps only the checked ones", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(action(root, "add-set"));
    await waitFor(() => lastPlanned(root), "the new row");
    ctx.assert.equal(action(root, "add-set").closest("[data-timer-for]"), null);
    click(action(root, "finish"));
    const confirm = await waitFor(() => region(root, "confirm-finish"), "the confirmation");
    ctx.assert.ok(/1 unchecked set will be removed/.test(confirm.textContent));
    click(action(root, "cancel-finish"));
    await waitFor(() => action(root, "finish"), "the workout actions again");
    ctx.assert.equal(plannedRows(root).length, 1);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
    click(action(root, "finish"));
    click(await waitFor(() => action(root, "confirm-finish"), "the confirm button"));
    await waitForText(root, "Workout finished.");
    ctx.assert.equal(plannedRows(root).length, 0);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
  });
});

// ---- Finish with nothing planned: a summary question first ----

const finishQuestion = (root) => region(root, "confirm-finish-logged");
const asked = (question) => `${question.querySelector("h3").textContent} ${question.querySelector("p").textContent}`;
const finishButton = (root) => waitFor(() => action(root, "finish") && !action(root, "finish").disabled && action(root, "finish"), "the Finish button");
const openFinishQuestion = async (root) => {
  click(await finishButton(root));
  return waitFor(() => finishQuestion(root), "the Finish question");
};
// Everything a workout is stored as, to show that a step wrote nothing.
const storedWorkout = (adapter) => adapter.transaction(["workouts", "entries", "sets", "meta"], "readonly", async (tx) => ({
  workouts: await tx.getAll("workouts"), entries: await tx.getAll("entries"), sets: await tx.getAll("sets"), meta: await tx.getAll("meta"),
}));
// Picks an exercise once the picker's own read has finished, so no read of it is still under way afterwards.
async function pickWhenReady(root, query, id) {
  click(await waitFor(() => action(root, "choose-exercise"), "the Choose exercise button"));
  await sheetReady(root);
  setValue(field(root, "search"), query);
  await sheetReady(root);
  click(await waitFor(() => $(root, `[data-action="pick-exercise"][data-exercise-id="${id}"]`), "the exercise in the list"));
  await waitFor(() => $(root, `.entry[data-exercise-id="${id}"] li.set-row[data-kind="planned"]`), "the first unchecked row");
}
const benchOneSet = async (root) => {
  await pickWhenReady(root, "bench", BENCH);
  await logOneSet(root, "8", "100", "kg");
};

rule("ui: a set is swiped away: a short swipe shows Delete, a tap elsewhere only closes it, a scroll or a taken-away finger does nothing, a long swipe deletes, and Undo brings it back", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, app, frame }) => {
    await benchOneSet(root);
    await logOneSet(root, "6", "100", "kg");
    await closeNumberPad(root);
    const sets = async () => (await storedWorkout(adapter)).sets;
    const stored = await sets();
    const [first, second] = loggedRows(root).map((row) => row.dataset.setId);
    const left = () => rowOf(root, first).querySelector(".set-main").getBoundingClientRect().left - rowOf(root, first).getBoundingClientRect().left;
    // A finger on the reps, moved in steps of a share of the row's width (or down, in px).
    const swipe = async (steps, { down = 0, end = "pointerup" } = {}) => {
      const target = numberCell(rowOf(root, first), "reps");
      const { left: x, top: y, width, height } = target.getBoundingClientRect();
      const touch = (type, share) => target.dispatchEvent(new frame.contentWindow.PointerEvent(type, { pointerId: 3, isPrimary: true, clientX: x + width / 2 + share * 390, clientY: y + height / 2 + (share === 0 ? 0 : down), bubbles: true, cancelable: true }));
      touch("pointerdown", 0);
      for (const share of steps) {
        await nap(30);
        touch("pointermove", share);
      }
      await nap(60); // held still: how far it is counts, not how fast it was
      touch("pointermove", steps.at(-1));
      touch(end, steps.at(-1));
      click(target); // what a browser sends after the finger
      await nap(100);
    };
    const shut = () => waitFor(() => Math.abs(left()) < 0.5 && !rowOf(root, first).classList.contains("is-open"), "the row closed");
    await waitFor(() => $(root, ".view").getAnimations({ subtree: true }).length === 0, "at rest");

    await swipe([-0.01, -0.02], { down: 80 }); // a scroll that starts on a set
    ctx.assert.equal(left(), 0);
    await closeNumberPad(root); // the click above is a plain tap there
    await swipe([-0.1, -0.7], { end: "pointercancel" });
    await shut();
    await swipe([-0.1, -0.3]);
    await waitFor(() => Math.abs(left() + 88) < 0.5, "Delete showing");
    ctx.assert.equal(region(root, "number-pad"), null, "the swipe did not tap the number");
    const row = rowOf(root, first);
    await app.renderInBackground();
    await nap(300);
    ctx.assert.equal(rowOf(root, first), row, "a drawing nobody asked for waits");
    const check = rowOf(root, second).querySelector('[data-action="toggle-set"]');
    check.dispatchEvent(new frame.contentWindow.PointerEvent("pointerdown", { pointerId: 4, isPrimary: true, bubbles: true, cancelable: true }));
    click(check);
    await shut();
    await nap(100);
    ctx.assert.deepEqual(await sets(), stored, "the tap only closed it, and nothing was deleted so far");

    await swipe([-0.1, -0.4, -0.75]);
    await waitFor(() => rowOf(root, first) === null, "the set deleted");
    ctx.assert.deepEqual((await sets()).map((set) => set.id), [second]);
    click(await waitFor(() => action(root, "undo"), "Undo"));
    await waitFor(() => rowOf(root, first) !== null, "the set again");
    const byId = (list) => [...list].sort((one, other) => (one.id < other.id ? -1 : 1));
    ctx.assert.deepEqual(byId(await sets()), byId(stored));
  }, { width: 390, height: 800 });
});

rule("ui: a number and a note that are still being typed are stored when a set is checked without Done", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, app }) => {
    await benchOneSet(root);
    click(action(root, "add-set"));
    await waitFor(() => lastPlanned(root), "the new row");
    await exerciseMenu(root, BENCH, "write-note");
    const note = document.activeElement;
    ctx.assert.equal(note, field(root, "exercise-note"), "the keyboard is asked for in the tap itself");
    setValue(note, "elbows in");
    note.dispatchEvent(new Event("change", { bubbles: true })); // what a browser sends when the next tap takes the focus
    note.blur();
    const id = lastPlanned(root).dataset.setId;
    typeNumber(root, rowOf(root, id), "reps", "7");
    click(rowOf(root, id).querySelector('[data-action="toggle-set"]')); // the pad is still open
    await waitFor(() => loggedRows(root).length === 2, "the second set");
    await app.render();
    const { sets, entries } = await storedWorkout(adapter);
    ctx.assert.deepEqual(sets.map((set) => [set.reps, set.weightValue]).sort(), [[7, 100], [8, 100]]);
    ctx.assert.equal(entries[0].notes, "elbows in");
    ctx.assert.equal(field(root, "exercise-note").value, "elbows in");
  });
});

rule("finish question: with nothing planned, Finish asks first: \"Finish workout? 1 exercise, 1 set\", an alertdialog, and nothing is stored before confirming", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await benchOneSet(root);
    const before = await storedWorkout(adapter);
    const question = await openFinishQuestion(root);
    ctx.assert.ok(question.querySelector('[role="alertdialog"][aria-modal="true"]') !== null);
    ctx.assert.equal(asked(question), "Finish workout? 1 exercise, 1 set");
    ctx.assert.deepEqual([...question.querySelectorAll(".sheet-body button")].map((b) => [b.dataset.action, b.textContent]), [["confirm-finish-logged", "Finish workout"], ["keep-logging", "Keep logging"]]);
    ctx.assert.equal(region(root, "confirm-finish"), null, "not the unchecked-sets question");
    await nap(200);
    ctx.assert.deepEqual(await storedWorkout(adapter), before, "nothing stored while the question is open");
    ctx.assert.ok(!before.workouts[0].endedAt, "the workout is still open");
  });
});

rule("finish question: two exercises with three working sets read \"2 exercises, 3 sets\"", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await benchOneSet(root);
    await logOneSet(root, "6", "100", "kg");
    await pickWhenReady(root, "squat", SQUAT_BLOCK);
    await logOneSet(root, "5", "120", "kg");
    const question = await openFinishQuestion(root);
    ctx.assert.equal(asked(question), "Finish workout? 2 exercises, 3 sets");
  });
});

rule("finish question: a warm-up is not counted as a set (the History row's count)", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await benchOneSet(root);
    await logOneSet(root, "6", "100", "kg");
    click(numberButtons(root)[0]);
    await waitFor(() => numberButtons(root)[0].textContent === "W", "the first set marked as a warm-up");
    const question = await openFinishQuestion(root);
    ctx.assert.equal(asked(question), "Finish workout? 1 exercise, 1 set");
  });
});

rule("finish question: Keep logging has focus when the question opens", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await benchOneSet(root);
    await openFinishQuestion(root);
    await waitFor(() => document.activeElement === action(root, "keep-logging"), "focus on Keep logging");
  });
});

for (const [how, close] of [
  ["Keep logging", (root) => click(action(root, "keep-logging"))],
  ["Escape", (root) => action(root, "keep-logging").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))],
]) {
  rule(`finish question: ${how} closes it, the workout stays open and unchanged, and focus is back on Finish`, async (ctx) => {
    await withApp(ctx, async ({ root, adapter }) => {
      await benchOneSet(root);
      const before = await storedWorkout(adapter);
      await openFinishQuestion(root);
      await waitFor(() => document.activeElement === action(root, "keep-logging"), "focus on Keep logging");
      close(root);
      await waitFor(() => finishQuestion(root) === null && action(root, "finish"), "the question closed and Finish back");
      await waitFor(() => document.activeElement === action(root, "finish"), "focus on Finish");
      ctx.assert.ok(root.textContent.includes("Current workout") && !root.textContent.includes("No workout in progress"));
      ctx.assert.deepEqual(await storedWorkout(adapter), before, "the stored workout is the same");
    });
  });
}

rule("finish question: Finish workout finishes it as before (the notice, History, its sets kept)", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await benchOneSet(root);
    await openFinishQuestion(root);
    click(action(root, "confirm-finish-logged"));
    await waitForText(root, "Workout finished. It is in History.");
    await waitForText(root, "No workout in progress");
    ctx.assert.equal(finishQuestion(root), null);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
    const [workout] = (await storedWorkout(adapter)).workouts;
    ctx.assert.equal(typeof workout.endedAt, "string", "the workout has ended");
    await goToTab(root, "history");
    const row = await waitFor(() => $(root, '[data-action="open-workout"]'), "a workout in History");
    ctx.assert.ok(row.textContent.includes("1 exercise · 1 set"));
  });
});

rule("finish question: with an unchecked set planned, Finish shows the unchecked-sets question and not the summary", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await benchOneSet(root);
    click(action(root, "add-set"));
    await waitFor(() => lastPlanned(root), "the new row");
    click(await finishButton(root));
    await waitFor(() => region(root, "confirm-finish"), "the unchecked-sets question");
    await nap(200);
    ctx.assert.equal(finishQuestion(root), null, "no summary question");
  });
});

rule("finish question: the unchecked-sets question is dropped once nothing is unchecked, and does not come back with a new row", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await benchOneSet(root);
    click(action(root, "add-set"));
    await waitFor(() => lastPlanned(root), "the new row");
    click(await finishButton(root));
    await waitFor(() => region(root, "confirm-finish"), "the unchecked-sets question");
    click(lastPlanned(root).querySelector('[data-action="delete-set"]'));
    await waitFor(() => plannedRows(root).length === 0 && action(root, "finish"), "the planned row deleted");
    click(action(root, "add-set"));
    await waitFor(() => lastPlanned(root), "a new planned row");
    await nap(300);
    ctx.assert.equal(region(root, "confirm-finish"), null, "the question did not come back by itself");
  });
});

rule("finish question: once something is planned it is dropped, and it does not come back when the plan is empty again", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await benchOneSet(root);
    await openFinishQuestion(root);
    click(action(root, "add-set")); // the exercise's own Add set, still drawn above the question
    await waitFor(() => lastPlanned(root) && finishQuestion(root) === null, "a planned row, and the question gone");
    click(lastPlanned(root).querySelector('[data-action="delete-set"]'));
    await waitFor(() => plannedRows(root).length === 0 && action(root, "finish"), "the planned row deleted");
    await nap(300);
    ctx.assert.equal(finishQuestion(root), null, "the summary question did not come back by itself");
    ctx.assert.equal(region(root, "confirm-finish"), null, "nor the unchecked-sets one");
  });
});

// The real finish through a store whose first write fails (failAfter), so the store's own rollback is what is checked.
rule("finish question: a finish that fails stores nothing, leaves the workout open and the question up with the error shown, Escape still closes it, and nothing is rejected unhandled", async (ctx) => {
  const rejections = [];
  const onRejection = (event) => rejections.push(String(event.reason));
  window.addEventListener("unhandledrejection", onRejection);
  try {
    await withApp(ctx, async ({ root, adapter, services }) => {
      await benchOneSet(root);
      const before = await storedWorkout(adapter);
      const real = services.logger.finishWorkout;
      services.logger.finishWorkout = createLogger(createStore(failAfter(adapter, { puts: 0 }))).finishWorkout;
      await openFinishQuestion(root);
      click(action(root, "confirm-finish-logged"));
      await waitFor(() => errorText(root) !== "", "the error notice");
      ctx.assert.ok(errorText(root).includes("injected failure"), errorText(root));
      ctx.assert.equal(region(root, "view-error").getAttribute("role"), "alert");
      ctx.assert.ok(finishQuestion(root) !== null, "the question is still shown");
      ctx.assert.ok(root.textContent.includes("Current workout") && !root.textContent.includes("No workout in progress") && !root.textContent.includes("Workout finished"), "the workout is still open");
      ctx.assert.deepEqual(await storedWorkout(adapter), before, "nothing stored changed");
      await waitFor(() => document.activeElement === action(root, "keep-logging"), "focus on Keep logging after the failure");
      keyOn(action(root, "keep-logging"), "Escape");
      await waitFor(() => finishQuestion(root) === null && action(root, "finish"), "the question closed and Finish back");
      await waitFor(() => document.activeElement === action(root, "finish"), "focus on Finish");
      ctx.assert.deepEqual(await storedWorkout(adapter), before, "still nothing stored");
      // the same workout finishes once the store works again
      services.logger.finishWorkout = real;
      await openFinishQuestion(root);
      click(action(root, "confirm-finish-logged"));
      await waitForText(root, "Workout finished. It is in History.");
      ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
      await nap(50);
    });
  } finally {
    window.removeEventListener("unhandledrejection", onRejection);
  }
  ctx.assert.deepEqual(rejections, [], "no unhandled rejection");
});

rule("finish question: a failed finish in the unchecked-sets question stores nothing, keeps focus on Keep going, and Escape closes it back to Finish", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, services }) => {
    await benchOneSet(root);
    click(action(root, "add-set"));
    await waitFor(() => lastPlanned(root), "the new row");
    const before = await storedWorkout(adapter);
    services.logger.finishWorkout = createLogger(createStore(failAfter(adapter, { puts: 0 }))).finishWorkout;
    click(await finishButton(root));
    click(await waitFor(() => action(root, "confirm-finish"), "the confirm button"));
    await waitFor(() => errorText(root) !== "", "the error notice");
    await waitFor(() => document.activeElement === action(root, "cancel-finish"), "focus on Keep going after the failure");
    keyOn(action(root, "cancel-finish"), "Escape");
    await waitFor(() => region(root, "confirm-finish") === null && action(root, "finish"), "the question closed and Finish back");
    await waitFor(() => document.activeElement === action(root, "finish"), "focus on Finish");
    ctx.assert.deepEqual(await storedWorkout(adapter), before, "nothing stored changed");
    ctx.assert.equal(plannedRows(root).length, 1);
  });
});

rule("unchecked-sets question: Escape closes it without clicking inside first", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await benchOneSet(root);
    click(action(root, "add-set"));
    await waitFor(() => lastPlanned(root), "the new row");
    const before = await storedWorkout(adapter);
    click(await finishButton(root));
    await waitFor(() => region(root, "confirm-finish")?.contains(document.activeElement), "focus in the unchecked-sets question");
    keyOn(document.activeElement, "Escape");
    await waitFor(() => region(root, "confirm-finish") === null && action(root, "finish"), "the question closed and Finish back");
    ctx.assert.deepEqual(await storedWorkout(adapter), before, "the workout is not finished");
  });
});

rule("finish question: deleting the logged set drops it and disables Finish, and logging a new set does not bring it back", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await benchOneSet(root);
    await openFinishQuestion(root);
    click(loggedRows(root)[0].querySelector('[data-action="delete-set"]')); // the set's own delete, still drawn behind the question
    await waitFor(() => loggedRows(root).length === 0 && finishQuestion(root) === null, "the set deleted and the question gone");
    if (action(root, "finish")) ctx.assert.equal(action(root, "finish").disabled, true, "Finish is disabled with no logged set");
    if (!action(root, "add-set") && !lastPlanned(root)) await pickWhenReady(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    await finishButton(root);
    await nap(300);
    ctx.assert.equal(finishQuestion(root), null, "the question did not come back by itself");
  });
});

rule("finish question: a workout that turns stale drops it, and Continue does not bring it back", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, app }) => {
    await benchOneSet(root);
    await openFinishQuestion(root);
    // the clock passing 12 hours, written as an older start (as staleSetup does)
    await adapter.transaction(["workouts"], "readwrite", async (tx) => {
      const [workout] = await tx.getAll("workouts");
      await tx.put("workouts", { ...workout, startedAt: new Date(Date.now() - 14 * HOUR).toISOString() });
    });
    await app.render();
    await waitFor(() => region(root, "stale-workout") && finishQuestion(root) === null, "the unfinished-workout card, without the question");
    click(action(root, "continue-stale"));
    await finishButton(root);
    await nap(300);
    ctx.assert.equal(finishQuestion(root), null, "the question did not come back after Continue");
    ctx.assert.equal(region(root, "confirm-finish"), null, "nor the unchecked-sets one");
  });
});

rule("finish question: a tab change drops it; back on the New tab the workout is open and unchanged and Finish is offered again", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await benchOneSet(root);
    const before = await storedWorkout(adapter);
    await openFinishQuestion(root);
    await goToTab(root, "history");
    await goToTab(root, "log");
    await finishButton(root);
    await nap(300);
    ctx.assert.equal(finishQuestion(root), null, "the question is gone after the tab change");
    ctx.assert.ok(root.textContent.includes("Current workout") && !root.textContent.includes("No workout in progress"), "the workout is still open");
    ctx.assert.deepEqual(await storedWorkout(adapter), before, "the stored workout is the same");
  });
});

rule("ui: Add set then tap the check with nothing typed logs the prefilled values", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(await waitFor(() => action(root, "add-set"), "the Add set button"));
    const row = await waitFor(() => lastPlanned(root), "the new row");
    click(row.querySelector('[data-action="toggle-set"]')); // nothing typed
    await waitFor(() => loggedRows(root).length === 2, "the second set to be logged");
    ctx.assert.equal(errorText(root), "");
    const [workout] = await store.listWorkouts();
    const { entries } = await store.getWorkoutWithDetails(workout.id);
    ctx.assert.deepEqual(entries[0].sets.map((s) => [s.reps, s.weightValue, s.weightUnit]), [[8, 100, "kg"], [8, 100, "kg"]]);
    // a row for an exercise with nothing to copy from is still refused when blank
    click(action(root, "choose-exercise"));
    setValue(await waitFor(() => field(root, "search"), "the search box"), "squat");
    click(await waitFor(() => $(root, `[data-action="pick-exercise"][data-exercise-id="seed-barbell-squat"]`), "the squat"));
    await waitFor(() => lastPlanned(root) && lastPlanned(root).closest("[data-exercise-id]").dataset.exerciseId === "seed-barbell-squat", "the squat row");
    click(lastPlanned(root).querySelector('[data-action="toggle-set"]'));
    await waitFor(() => /reps is required/.test(errorText(root)), "the blank refused");
  });
});

rule("ui: a ghost is a suggestion in the selected unit, never a value; an untouched check stores the original number and unit, a typed weight the selected unit", async (ctx) => {
  await withApp(ctx, async ({ root, store, services }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    await useUnit(root, "lb");
    click(await waitFor(() => action(root, "add-set"), "the Add set button"));
    const row = await waitFor(() => lastPlanned(root), "the new row");
    const [weight, reps] = ["weight", "reps"].map((name) => numberCell(row, name));
    ctx.assert.deepEqual(["weight", "reps"].map((name) => [shownNumber(row, name), isSuggested(row, name)]), [["220.5", true], ["8", true]]);
    const [planned] = (await services.logger.getSession()).blocks[0].rows.filter((one) => one.kind !== "logged");
    ctx.assert.deepEqual([planned.weight, planned.reps], ["", ""], "nothing is typed for the person");
    ctx.assert.ok(weight.getAttribute("aria-label").startsWith("Weight 220.5 lb, suggested, not logged yet"), weight.getAttribute("aria-label"));
    ctx.assert.ok(reps.getAttribute("aria-label").startsWith("Reps 8 reps, suggested, not logged yet"), reps.getAttribute("aria-label"));
    ctx.assert.equal(weight.querySelector(".cell-unit").textContent.trim(), "lb");
    // opening the pad and leaving it with nothing typed is not typing either
    click(weight);
    await closeNumberPad(root);
    ctx.assert.deepEqual([shownNumber(row, "weight"), isSuggested(row, "weight")], ["220.5", true]);
    click(row.querySelector('[data-action="toggle-set"]')); // nothing typed
    await waitFor(() => loggedRows(root).length === 2, "the second set to be logged");
    ctx.assert.equal(errorText(root), "");
    const second = loggedRows(root)[1];
    ctx.assert.equal(second.querySelector('[data-cell="weight"] .cell-value').textContent, "220.5 lb");
    ctx.assert.equal(second.querySelector('[data-cell="weight"] .cell-note').textContent, "entered 100 kg");
    // a weight typed over the ghost is stored in the selected unit
    click(action(root, "add-set"));
    const third = await waitFor(() => lastPlanned(root), "the third row");
    typeNumber(root, third, "weight", "225");
    click(third.querySelector('[data-action="toggle-set"]')); // with the pad still open
    await waitFor(() => loggedRows(root).length === 3, "the third set to be logged");
    const [workout] = await store.listWorkouts();
    const { entries } = await store.getWorkoutWithDetails(workout.id);
    ctx.assert.deepEqual(entries[0].sets.map((s) => [s.reps, s.weightValue, s.weightUnit]), [[8, 100, "kg"], [8, 100, "kg"], [8, 225, "lb"]]);
  });
});

rule("ui: a check whose ghost changed in another tab is refused, nothing is logged, and the row shows the new ghost", async (ctx) => {
  await withApp(ctx, async ({ root, store, adapter }) => {
    await useUnit(root, "kg");
    await pickExercise(root, "bench", BENCH);
    const aboveId = lastPlanned(root).dataset.setId;
    const otherTab = createLogger(store);
    await otherTab.updatePlannedSet(aboveId, { reps: "8", weight: "100", unit: "kg" });
    click(action(root, "add-set")); // the redraw shows the row above as typed and the new row's ghost
    const row = await waitFor(() => (plannedRows(root).length === 2 ? lastPlanned(root) : null), "the second row");
    ctx.assert.deepEqual([shownNumber(row, "weight"), isSuggested(row, "weight")], ["100", true]);
    await otherTab.updatePlannedSet(aboveId, { weight: "110" }); // no redraw here
    click(row.querySelector('[data-action="toggle-set"]'));
    await waitFor(() => errorText(root) === "The suggestion changed. Check again.", "the refusal");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 });
    await waitFor(() => shownNumber(lastPlanned(root), "weight") === "110" && isSuggested(lastPlanned(root), "weight"), "the new ghost");
  });
});

rule("ui: a checked set's numbers are changed in place; its rest keeps running, what is typed is saved when the app goes away, and blank or zero reps are refused", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    const [workout] = await store.listWorkouts();
    const before = (await store.getWorkoutWithDetails(workout.id)).entries[0].sets[0];
    const timer = await store.getRunningTimer();
    const row = () => loggedRows(root)[0];
    ctx.assert.deepEqual([shownNumber(row(), "weight"), row().querySelector('[data-cell="weight"] .cell-unit').textContent.trim(), shownNumber(row(), "reps")], ["100", "kg", "8"]);
    // a checked set always has reps: with none, or 0, its stored number comes back
    for (const refused of ["", "0"]) {
      typeNumber(root, row(), "reps", refused);
      await closeNumberPad(root);
      await waitFor(() => shownNumber(row(), "reps") === "8", "the stored reps again");
      ctx.assert.deepEqual(await store.getSet(before.id), before);
    }
    typeNumber(root, row(), "weight", "102.5");
    ctx.assert.deepEqual(await store.getSet(before.id), before, "nothing is stored while it is typed");
    padKey(root, "go"); // Next: the weight is saved, and the reps are typed
    await waitFor(() => numberCell(row(), "reps").classList.contains("is-typed"), "the reps to be typed next");
    for (const key of "10") padKey(root, key);
    // the app is left without Done: what was typed is stored all the same
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    try { document.dispatchEvent(new Event("visibilitychange")); } finally { delete document.visibilityState; }
    await waitForStored(async () => (await store.getSet(before.id)).reps === 10, "the edited reps");
    ctx.assert.deepEqual(await store.getSet(before.id), { ...before, reps: 10, weightValue: 102.5 });
    ctx.assert.deepEqual(await store.getRunningTimer(), timer);
    await closeNumberPad(root);
    ctx.assert.deepEqual([shownNumber(row(), "weight"), shownNumber(row(), "reps")], ["102.5", "10"]);
    ctx.assert.deepEqual([row().dataset.kind, row().dataset.phase], ["logged", "resting"]);
    ctx.assert.ok(row().querySelector("button[data-timer-for] .rest-time"), "the rest time is still counting");
  });
});

rule("ui: a set entered in the other unit is changed in the unit it was entered in, and one left as it was is not touched", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    await useUnit(root, "lb");
    const { id } = (await store.getWorkoutWithDetails((await store.listWorkouts())[0].id)).entries[0].sets[0];
    const before = await store.getSet(id);
    const said = () => rowOf(root, id).querySelector('[data-cell="weight"] .cell-value').textContent;
    ctx.assert.equal(said(), "220.5 lb");
    click(numberCell(rowOf(root, id), "weight"));
    ctx.assert.equal(said(), "100 kg", "typed in kg, as it was entered");
    await closeNumberPad(root);
    ctx.assert.equal(said(), "220.5 lb");
    ctx.assert.deepEqual(await store.getSet(id), before);
    click(numberCell(rowOf(root, id), "weight"));
    padKey(root, "plus");
    await closeNumberPad(root);
    await waitForStored(async () => (await store.getSet(id)).weightValue === 102.5, "2.5 kg more");
    ctx.assert.deepEqual(await store.getSet(id), { ...before, weightValue: 102.5 });
  });
});

rule("ui: a checked set's RIR is chosen from the bottom and stored at once (Clear takes it away); the row shows it; an imported RPE shows only without a RIR", async (ctx) => {
  await withApp(ctx, async ({ root, store, adapter }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    const [workout] = await store.listWorkouts();
    const before = (await store.getWorkoutWithDetails(workout.id)).entries[0].sets[0];
    const openPicker = async () => {
      click(loggedRows(root)[0].querySelector('[data-action="edit-rir"]'));
      return waitFor(() => region(root, "rir-picker"), "the RIR sheet");
    };
    const choice = (picker, value) => picker.querySelector(`[data-action="choose-rir"][data-rir="${value}"]`);
    const effortText = () => loggedRows(root)[0].querySelector('[data-action="edit-rir"]').textContent;
    const shows = (text) => waitFor(() => region(root, "rir-picker") === null && effortText() === text, `the row to say ${text}`);
    ctx.assert.equal(effortText(), "RIR");
    let picker = await openPicker();
    ctx.assert.deepEqual([...picker.querySelectorAll('[data-action="choose-rir"]')].map((b) => [b.textContent, b.getAttribute("aria-pressed")]),
      [["0", "false"], ["1", "false"], ["2", "false"], ["3", "false"], ["4", "false"], ["5+", "false"]]);
    ctx.assert.equal(action(root, "clear-rir"), null, "nothing to clear yet");
    await closeSheet(root); // closed with nothing chosen
    ctx.assert.deepEqual(await store.getSet(before.id), before, "nothing is stored before a choice");
    picker = await openPicker();
    click(choice(picker, 1));
    click(choice(picker, 2)); // a second choice replaces the first
    ctx.assert.deepEqual([choice(picker, 1).getAttribute("aria-pressed"), choice(picker, 2).getAttribute("aria-pressed")], ["false", "true"]);
    await shows("RIR 2");
    ctx.assert.deepEqual(await store.getSet(before.id), { ...before, rir: 2 });

    picker = await openPicker();
    ctx.assert.equal(choice(picker, 2).getAttribute("aria-pressed"), "true"); // it opens with the stored RIR
    click(action(root, "clear-rir"));
    await shows("RIR");
    ctx.assert.deepEqual(await store.getSet(before.id), before);

    // an imported rpe is shown as it was given while there is no RIR, and kept when a RIR is added
    await adapter.transaction(["sets"], "readwrite", (tx) => tx.put("sets", { ...before, rpe: 8.5 }));
    click(action(root, "add-set")); // a redraw
    await waitFor(() => effortText() === "RPE 8.5", "the imported RPE");
    click(choice(await openPicker(), 5));
    await shows("RIR 5+");
    ctx.assert.deepEqual(await store.getSet(before.id), { ...before, rpe: 8.5, rir: 5 });
  });
});

rule("ui: if all data is cleared while the app is open there is no phantom workout", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, app }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(await waitFor(() => action(root, "add-set"), "the Add set button"));
    await waitFor(() => lastPlanned(root), "an unchecked row");
    await adapter.transaction(["exercises", "workouts", "entries", "sets", "meta"], "readwrite", async (tx) => {
      for (const name of ["exercises", "workouts", "entries", "sets", "meta"]) await tx.clear(name);
    });
    await app.render();
    ctx.assert.ok(root.textContent.includes("No workout in progress"));
    ctx.assert.equal(root.querySelectorAll("li.set-row").length, 0);
    ctx.assert.equal(action(root, "finish"), null);
  });
});

rule("ui: the three-dot menu has Rest timer: it sets the exercise default and its unchecked sets, never a checked one", async (ctx) => {
  await withApp(ctx, async ({ root, store, services }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg"); // checked, logged with 3:00
    click(await waitFor(() => action(root, "add-set"), "the Add set button"));
    await waitFor(() => lastPlanned(root), "an unchecked row");

    const dial = () => region(root, "rest-dial").textContent;
    const pressed = () => [...region(root, "default-rest").querySelectorAll('[data-action="rest-choice"][aria-pressed="true"]')].map((one) => one.textContent);
    await exerciseMenu(root, BENCH, "update-rest-timers");
    await waitFor(() => region(root, "default-rest"), "the rest sheet");
    ctx.assert.deepEqual([dial(), pressed()], ["3:00", ["3:00"]]);
    click($(root, '[data-action="rest-choice"][data-seconds="60"]'));
    click(action(root, "rest-more"));
    ctx.assert.deepEqual([dial(), pressed()], ["1:15", []]);
    click(action(root, "rest-more"));
    ctx.assert.deepEqual([dial(), pressed()], ["1:30", ["1:30"]]);
    await closeSheet(root);

    await waitForStored(async () => (await store.getExercise(BENCH)).defaultRestSeconds === 90, "the exercise's new rest");
    const waiting = (await services.logger.getSession()).blocks[0].rows.find((row) => row.kind !== "logged");
    ctx.assert.equal(waiting.restSeconds, 90); // the unchecked set
    const [workout] = await store.listWorkouts();
    const { entries } = await store.getWorkoutWithDetails(workout.id);
    ctx.assert.equal(entries[0].sets[0].restSeconds, 180); // the checked set keeps its logged rest
    // the sheet starts from the current default next time, never goes below 0, and can turn the rest off
    await waitFor(() => $(root, ".sheet--action") === null, "the sheet gone");
    await exerciseMenu(root, BENCH, "update-rest-timers");
    ctx.assert.equal(dial(), "1:30");
    for (let i = 0; i < 8; i += 1) click(action(root, "rest-less"));
    ctx.assert.equal(dial(), "Off");
    click(action(root, "rest-more"));
    ctx.assert.equal(dial(), "0:15");
    click(action(root, "rest-off"));
    await waitForStored(async () => (await store.getExercise(BENCH)).defaultRestSeconds === 0, "no rest timer");
    await waitFor(() => region(root, "default-rest") === null, "the sheet to close");
  });
});

rule("ui: the database notices say what is going on, and the reload button is only on the one that needs it", async (ctx) => {
  const root = document.createElement("div");
  let reloads = 0;
  const blocked = showDatabaseNotice(root, "blocked", { reload: () => { reloads += 1; } });
  ctx.assert.ok(/waiting for another Apogee tab/.test(blocked.textContent));
  ctx.assert.equal(blocked.querySelector("button"), null);
  const changed = showDatabaseNotice(root, "versionchange", { reload: () => { reloads += 1; } });
  ctx.assert.equal(root.querySelectorAll('[data-region="database-notice"]').length, 1); // replaced, not stacked
  ctx.assert.ok(/updated in another tab/.test(changed.textContent));
  changed.querySelector('[data-action="reload-database"]').click();
  ctx.assert.equal(reloads, 1);
  let message = "";
  try {
    showDatabaseNotice(root, "nonsense");
  } catch (error) {
    message = error.message;
  }
  ctx.assert.ok(/unknown notice/.test(message));
});

rule("ui: pull-to-refresh never reloads without an update, asks first when a timer runs or text is unsaved, and stays out of typing", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    const calls = { checks: 0, applied: 0, reloaded: 0 };
    let result = { status: "current" };
    const offline = {
      checkNow: async () => { calls.checks += 1; return result; },
      applyUpdate: async () => { calls.applied += 1; },
      reload: () => { calls.reloaded += 1; },
    };
    const pull = installPullToRefresh({ offline, logger: services.logger, host: root, getScrollTop: () => 0 });
    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const touch = (type, y) => {
      const event = new Event(type, { bubbles: true });
      event.touches = type === "touchend" ? [] : [{ clientX: 50, clientY: y }];
      document.dispatchEvent(event);
    };
    const pullDown = () => {
      touch("touchstart", 100);
      touch("touchmove", 160);
      touch("touchmove", 320);
      touch("touchend", 320);
    };
    const label = () => root.querySelector(".pull-text").textContent;
    const question = () => root.querySelector('[data-region="pull-confirm"]');
    try {
      // nothing newer: a message, and no reload
      pullDown();
      await waitFor(() => label() === "Up to date", "the Up to date message");
      ctx.assert.deepEqual([calls.applied, calls.reloaded], [0, 0]);

      // a short pull does not even check
      const checksBefore = calls.checks;
      touch("touchstart", 100);
      touch("touchmove", 140);
      touch("touchend", 140);
      await pause(60);
      ctx.assert.equal(calls.checks, checksBefore);

      // an update and nothing at risk: applied without asking
      result = { status: "update" };
      pullDown();
      await waitFor(() => calls.applied === 1, "the update to be applied");
      ctx.assert.equal(question(), null);

      // a running timer: it asks, says the timer keeps running, and "Not now" changes nothing
      await pickExercise(root, "bench", BENCH);
      await logOneSet(root, "8", "100", "kg");
      await closeNumberPad(root);
      pullDown();
      const first = await waitFor(question, "the question");
      ctx.assert.ok(/keeps running through the reload/.test(first.textContent));
      ctx.assert.ok(!/lost/.test(first.textContent));
      ctx.assert.equal(calls.applied, 1);
      click(root.querySelector('[data-action="pull-cancel-reload"]'));
      await waitFor(() => !question(), "the question to close");
      ctx.assert.equal(calls.applied, 1);
      ctx.assert.equal(loggedRows(root).length, 1);

      // ... and "Reload now" goes through the update
      pullDown();
      await waitFor(question, "the question again");
      click(root.querySelector('[data-action="pull-confirm-reload"]'));
      await waitFor(() => calls.applied === 2, "the update to be applied after the answer");

      // text typed and not saved yet: the question warns that it would be lost, and the text stays
      await exerciseMenu(root, BENCH, "write-note");
      const note = field(root, "exercise-note");
      note.blur();
      await waitFor(() => $(root, ".sheet--action") === null, "the menu gone");
      setValue(note, "slower"); // typed, not yet saved, and the field is not focused
      pullDown();
      const second = await waitFor(question, "the question about the text");
      ctx.assert.ok(/will be lost/.test(second.textContent));
      click(root.querySelector('[data-action="pull-cancel-reload"]'));
      await waitFor(() => !question(), "the question to close");
      ctx.assert.equal(note.value, "slower");
      ctx.assert.equal(calls.applied, 2);

      // while an input is focused a pull does nothing at all
      note.focus();
      const checksWhileTyping = calls.checks;
      pullDown();
      await pause(60);
      ctx.assert.equal(calls.checks, checksWhileTyping);
      note.blur();

      // nor while a number is typed on the app's own pad
      click(await waitFor(() => action(root, "add-set"), "the Add set button"));
      typeNumber(root, await waitFor(() => lastPlanned(root), "a new row"), "reps", "12");
      pullDown();
      await pause(60);
      ctx.assert.deepEqual([calls.checks, question()], [checksWhileTyping, null]);
      await closeNumberPad(root);
    } finally {
      pull.uninstall();
    }
  });
});

rule("ui: the backup reminder shows with a logged workout and no confirmed export, and dismiss hides it", async (ctx) => {
  const prepare = (store) => store.saveWorkout({ id: "w-remind", startedAt: "2026-10-20T10:00:00.000Z" });
  await withApp(ctx, async ({ root }) => {
    await waitFor(() => action(root, "open-inbox").getAttribute("aria-label") === "Inbox, 1 notice", "the bell to count the reminder");
    await openInbox(root);
    const reminder = await waitFor(() => region(root, "backup-reminder"), "the reminder");
    ctx.assert.equal(reminder.hidden, false);
    click(action(root, "reminder-dismiss"));
    await waitFor(() => region(root, "backup-reminder").hidden === true, "the reminder to hide");
    await waitFor(() => action(root, "open-inbox").getAttribute("aria-label") === "Inbox", "the bell without a notice");
  }, { prepare });
});

rule("inbox: after five workouts the feedback note waits under a quiet dot, and \"No thanks\" ends it for good", async (ctx) => {
  const feedbackAsk = memoryFeedbackAsk();
  const prepare = async (store) => {
    for (let day = 1; day <= 5; day += 1) await store.saveWorkout({ id: `w-ask-${day}`, startedAt: `2026-10-0${day}T10:00:00.000Z`, endedAt: `2026-10-0${day}T11:00:00.000Z` });
  };
  await withApp(ctx, async ({ root }) => {
    const bell = action(root, "open-inbox");
    await waitFor(() => bell.querySelector(".bell-dot").hidden === false, "the dot");
    await openInbox(root);
    const note = await waitFor(() => region(root, "feedback-ask"), "the note");
    ctx.assert.equal(note.hidden, false);
    await waitFor(() => feedbackAsk.read() === "seen", "the note to count as seen");
    click(action(root, "feedback-ask-dismiss"));
    await waitFor(() => region(root, "feedback-ask").hidden === true, "the note to go");
    ctx.assert.equal(feedbackAsk.read(), "done");
  }, { prepare, feedbackAsk, notes: memoryNotes(CHANGELOG[0].version) });
});

rule("ui: import shows the file's counts next to the current ones and needs explicit confirmation", async (ctx) => {
  await withApp(ctx, async ({ root, store, adapter }) => {
    await goToTab(root, "settings");
    const paste = await waitFor(() => field(root, "import-text"), "the paste box");

    setValue(paste, "this is not an export");
    click(action(root, "check-import"));
    await waitFor(() => /not valid JSON/.test(region(root, "view-error").textContent), "the JSON error");
    ctx.assert.equal(region(root, "import-counts"), null);

    setValue(await waitFor(() => field(root, "import-text"), "the paste box"), incomingFile());
    click(action(root, "check-import"));
    const table = await waitFor(() => region(root, "import-counts"), "the counts table");
    ctx.assert.ok(table.textContent.includes("In the file") && table.textContent.includes("On this device now"));
    // each row is a label with the file's count and the current count; the library is not "exercises done"
    const rows = [...table.querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((cell) => cell.textContent));
    ctx.assert.deepEqual(rows, [
      ["Exercise library (includes the built-in lifts)", "1", String(SEED_EXERCISES.length)],
      ["Workouts", "1", "0"],
      ["Sets logged", "2", "0"],
      ["Templates", "0", "0"],
    ]);
    ctx.assert.ok(!/Exercises in workouts/.test(table.textContent));
    ctx.assert.ok(action(root, "export-first"));
    const confirmButton = action(root, "confirm-import");
    ctx.assert.equal(confirmButton.disabled, true);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 });
    ctx.assert.equal((await store.listExercises()).length, SEED_EXERCISES.length); // nothing replaced yet

    const tick = field(root, "confirm-replace");
    tick.checked = true;
    tick.dispatchEvent(new Event("change", { bubbles: true }));
    ctx.assert.equal(confirmButton.disabled, false);
    click(confirmButton);
    await waitForText(root, "Imported 1 workout and 2 logged sets. Everything else was replaced.");
    ctx.assert.deepEqual((await store.listExercises()).map((exercise) => exercise.id), ["ex-row"]);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 2 });
  });
});

rule("ui: import preview has a Templates row, and a file from before schema 4 warns that it removes the saved templates", async (ctx) => {
  const beforeSchema4 = () => {
    const doc = JSON.parse(incomingFile());
    doc.schemaVersion = 3;
    delete doc.data.templates; // a schema 3 file has no templates section
    return JSON.stringify(doc);
  };
  const prepare = async (store) => {
    await store.saveTemplate({ id: "t-a", name: "Push", exercises: [{ exerciseId: BENCH, setCount: 3 }] });
    await store.saveTemplate({ id: "t-b", name: "Pull", exercises: [{ exerciseId: BENCH, setCount: 1 }] });
  };
  await withApp(ctx, async ({ root, store }) => {
    await goToTab(root, "settings");
    const check = async (text) => {
      setValue(await waitFor(() => field(root, "import-text"), "the paste box"), text); // editing clears the old preview
      click(action(root, "check-import"));
      const table = await waitFor(() => region(root, "import-counts"), "the counts table");
      return [...table.querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((cell) => cell.textContent)).at(-1);
    };
    const warning = () => (region(root, "import-no-templates") ? region(root, "import-no-templates").textContent : null);
    const OLD = "This file is from an older version of Apogee and has no templates. ";

    ctx.assert.deepEqual(await check(beforeSchema4()), ["Templates", "0", "2"]);
    ctx.assert.equal(warning(), `${OLD}Importing it removes your 2 saved templates.`);
    ctx.assert.equal((await store.listTemplates()).length, 2); // a preview replaces nothing

    ctx.assert.deepEqual(await check(incomingFile()), ["Templates", "0", "2"]); // schema 4: no warning
    ctx.assert.equal(warning(), null);

    await store.deleteTemplate("t-b");
    await check(beforeSchema4());
    ctx.assert.equal(warning(), `${OLD}Importing it removes your 1 saved template.`);

    await store.deleteTemplate("t-a");
    ctx.assert.deepEqual(await check(beforeSchema4()), ["Templates", "0", "0"]);
    ctx.assert.equal(warning(), `${OLD}You have none saved either.`);
  }, { prepare });
});

rule("ui: the import preview says what happens to kg/lb and the targets, and an imported kg choice shows at once", async (ctx) => {
  const withSettings = (settings) => JSON.stringify({ ...JSON.parse(incomingFile()), settings });
  await withApp(ctx, async ({ root, store }) => {
    await goToTab(root, "settings");
    const pressedUnit = () => [...root.querySelectorAll('[data-action="set-unit"]')].find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.unit;
    const check = async (text) => {
      setValue(await waitFor(() => field(root, "import-text"), "the paste box"), text);
      click(action(root, "check-import"));
      return (await waitFor(() => region(root, "import-settings"), "the settings line")).textContent;
    };
    await waitFor(() => pressedUnit() === "lb", "lb to start");
    ctx.assert.equal(await check(incomingFile()), "This file is from before version 0.24 and has no settings: your kg/lb choice and weekly set targets on this device stay as they are.");
    ctx.assert.equal(await check(withSettings({ preferredUnit: "lb", muscleTargets: {} })), "Your settings are replaced too: weights in lb, and no custom weekly set targets (every muscle 10–20).");
    ctx.assert.equal(
      await check(withSettings({ preferredUnit: "kg", muscleTargets: { chest: { min: 8, max: 16 }, abs: { min: 2, max: 6 } } })),
      "Your settings are replaced too: weights in kg, and 2 custom weekly set targets.",
    );
    const tick = field(root, "confirm-replace");
    tick.checked = true;
    tick.dispatchEvent(new Event("change", { bubbles: true }));
    click(action(root, "confirm-import"));
    await waitForText(root, "Imported 1 workout and 2 logged sets. Everything else was replaced.");
    ctx.assert.equal(pressedUnit(), "kg", "the toggle shows the imported unit without a restart");
    ctx.assert.equal(await store.getPreferredUnit(), "kg");
    ctx.assert.deepEqual(await store.getMuscleTargets(), { abs: { min: 2, max: 6 }, chest: { min: 8, max: 16 } });
  });
});

rule("inbox: the bell's dot shows unread notes, the inbox lists What's new with the newer versions marked, and Back returns to the tab it came from", async (ctx) => {
  const notes = memoryNotes("0.20");
  await withApp(ctx, async ({ root }) => {
    await waitFor(() => action(root, "choose-exercise"), "the New tab");
    await goToTab(root, "history");
    const bell = action(root, "open-inbox");
    const dot = bell.querySelector(".bell-dot");
    await waitFor(() => bell.getAttribute("aria-label") === "Inbox, new update notes", "the bell to say there are new notes");
    ctx.assert.equal(dot.hidden, false);
    ctx.assert.equal(dot.dataset.kind, "notes");
    await openInbox(root);
    ctx.assert.equal(region(root, "no-notices").hidden, false, "no notice: it says so");
    const versions = [...root.querySelectorAll('[data-region="whats-new"] > li')].map((li) => li.dataset.version);
    ctx.assert.equal(versions[0], CHANGELOG[0].version);
    ctx.assert.equal(versions.length, CHANGELOG.length);
    const marked = [...root.querySelectorAll('[data-region="note-new"]')].map((tag) => tag.closest("li[data-version]").dataset.version);
    ctx.assert.deepEqual(marked, CHANGELOG.filter((entry) => compareVersions(entry.version, "0.20") > 0).map((entry) => entry.version));
    ctx.assert.equal(notes.lastRead(), CHANGELOG[0].version, "opening the inbox marks the notes read");
    await waitFor(() => root.querySelectorAll('[data-action="tab"][aria-current="page"]').length === 0 && bell.getAttribute("aria-current") === "page", "no tab lit in the inbox, the bell lit");
    click(action(root, "close-inbox"));
    await waitFor(() => $(root, '[data-action="tab"][data-tab="history"]').getAttribute("aria-current") === "page", "back on History");
    await waitFor(() => dot.hidden === true && bell.getAttribute("aria-label") === "Inbox", "the dot to go");
  }, { notes });
});

rule("inbox: the bell takes no line of its own: it sits over the top right of the page, a 44 px target, at 320 and 390 px", async (ctx) => {
  for (const width of [320, 390]) {
    await withApp(ctx, async ({ root }) => {
      await waitFor(() => action(root, "choose-exercise"), "the New tab");
      const view = $(root, "#view").getBoundingClientRect();
      const title = $(root, "header.top h1").getBoundingClientRect();
      const bell = action(root, "open-inbox").getBoundingClientRect();
      ctx.assert.ok(view.top < bell.bottom, `the page starts beside the bell, not under it, at ${width}`);
      ctx.assert.ok(title.width <= 1 && title.height <= 1, "the app's name is for screen readers only");
      ctx.assert.ok(bell.width >= 43.99 && bell.height >= 43.99, "a 44 px target");
      ctx.assert.ok(bell.right <= root.getBoundingClientRect().right + 0.5 + 10, "inside the page column, up to its own margin");
    }, { width });
  }
});

// ---- offline: the update banner and the Offline section ----

// Stands in for src/app/offline.js so each state can be shown on demand and every call counted.
function stubOffline(status = {}) {
  const listeners = new Set();
  const state = { updateAvailable: false, updatedElsewhere: false, error: null };
  const calls = { apply: 0, reload: 0, reset: 0, applyError: null };
  return {
    calls,
    state,
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => ({ ...state }),
    emit: (change) => {
      Object.assign(state, change);
      for (const listener of listeners) listener({ ...state });
    },
    getStatus: async () => ({
      ...state, supported: true, enabled: true, registered: true, ready: true,
      version: "0123456789abcdef0123456789abcdef", versionShort: "01234567", ...status,
    }),
    applyUpdate: async () => {
      calls.apply += 1;
      if (calls.applyError) throw new Error(calls.applyError);
    },
    resetOfflineCopy: async () => {
      calls.reset += 1;
      return { unregistered: true, cachesDeleted: 1 };
    },
    reload: () => {
      calls.reload += 1;
    },
  };
}

rule("ui: with no offline service there is no update banner and no Offline section", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "settings");
    await waitFor(() => action(root, "persist"), "the Backup section");
    await openInbox(root);
    ctx.assert.equal(region(root, "update-banner").hidden, true);
    await goToTab(root, "settings");
    ctx.assert.equal(region(root, "offline-status"), null);
    ctx.assert.equal(action(root, "reset-offline"), null);
  });
});

rule("ui: the Update available banner is hidden until a version is waiting, and only its Reload button applies it", async (ctx) => {
  const offline = stubOffline();
  await withApp(ctx, async ({ root }) => {
    await openInbox(root);
    const banner = region(root, "update-banner");
    ctx.assert.equal(banner.hidden, true);
    offline.emit({ updateAvailable: true });
    ctx.assert.equal(banner.hidden, false);
    ctx.assert.equal(action(root, "open-inbox").getAttribute("aria-label"), "Inbox, 1 notice");
    ctx.assert.ok(banner.textContent.includes("Update available"));
    ctx.assert.ok(/not changed/.test(banner.textContent), "says the workouts are not changed");
    ctx.assert.equal(offline.calls.apply, 0, "showing the banner applies nothing");
    // the user keeps working: still nothing is applied
    await goToTab(root, "history");
    await goToTab(root, "log");
    ctx.assert.equal(offline.calls.apply, 0);
    await openInbox(root);
    click(action(root, "apply-update"));
    await waitFor(() => offline.calls.apply === 1, "the click to apply the update");
    ctx.assert.equal(offline.calls.reload, 0, "reloading is the offline service's job, after the switch");
    offline.emit({ updateAvailable: false });
    ctx.assert.equal(banner.hidden, true);
  }, { offline });
});

rule("ui: if the update cannot start, the banner says so and stays", async (ctx) => {
  const offline = stubOffline();
  offline.calls.applyError = "The update did not start. Reload the page and try again.";
  await withApp(ctx, async ({ root }) => {
    offline.emit({ updateAvailable: true });
    await openInbox(root);
    click(action(root, "apply-update"));
    await waitFor(() => /did not start/.test(region(root, "update-banner").textContent), "the problem to be shown");
    ctx.assert.equal(region(root, "update-banner").hidden, false);
  }, { offline });
});

rule("ui: when another tab updated the app, this tab says so and its Reload only reloads this tab", async (ctx) => {
  const offline = stubOffline();
  await withApp(ctx, async ({ root }) => {
    offline.emit({ updatedElsewhere: true });
    await openInbox(root);
    ctx.assert.ok(region(root, "update-banner").textContent.includes("updated in another tab"));
    ctx.assert.equal(action(root, "apply-update"), null);
    click(action(root, "reload-app"));
    ctx.assert.equal(offline.calls.reload, 1);
    ctx.assert.equal(offline.calls.apply, 0);
  }, { offline });
});

rule("ui: the Offline section shows whether the app is ready and the first 8 characters of the cache version", async (ctx) => {
  const statusOf = async (offline) => {
    let shown;
    await withApp(ctx, async ({ root }) => {
      await goToTab(root, "settings");
      await waitFor(() => region(root, "offline-status"), "the Offline section");
      shown = { status: region(root, "offline-status").textContent, version: region(root, "offline-version").textContent };
    }, { offline });
    return shown;
  };
  const ready = await statusOf(stubOffline());
  ctx.assert.ok(/Ready/.test(ready.status));
  ctx.assert.equal(ready.version, "Offline copy version: 01234567");
  const notReady = await statusOf(stubOffline({ ready: false, version: null, versionShort: null }));
  ctx.assert.ok(/Not ready/.test(notReady.status));
  ctx.assert.equal(notReady.version, "Offline copy version: none");
  const off = await statusOf(stubOffline({ ready: false, enabled: false, registered: false, version: null, versionShort: null }));
  ctx.assert.ok(/Switched off on this address.*\?sw=1/.test(off.status));
  const unsupported = await statusOf(stubOffline({ supported: false, ready: false, registered: false, version: null, versionShort: null }));
  ctx.assert.ok(/not available/.test(unsupported.status));
});

rule("ui: Reset offline copy asks first, Cancel changes nothing, and the workout data is untouched afterwards", async (ctx) => {
  const offline = stubOffline();
  await withApp(ctx, async ({ root, adapter }) => {
    const before = await rawCounts(adapter);
    ctx.assert.deepEqual(before, { workouts: 2, entries: 2, sets: 2 });
    await goToTab(root, "settings");
    click(await waitFor(() => action(root, "reset-offline"), "the Reset offline copy button"));
    const confirm = await waitFor(() => region(root, "confirm-reset-offline"), "the confirmation");
    ctx.assert.ok(/Your workouts and settings are not affected/.test(confirm.textContent));
    ctx.assert.equal(offline.calls.reset, 0, "asking resets nothing");
    click(action(root, "cancel-reset-offline"));
    await waitFor(() => !region(root, "confirm-reset-offline") && action(root, "reset-offline"), "the confirmation to close");
    ctx.assert.equal(offline.calls.reset, 0);

    click(action(root, "reset-offline"));
    click(await waitFor(() => action(root, "confirm-reset-offline"), "the confirm button"));
    await waitForText(root, "Offline copy removed");
    ctx.assert.equal(offline.calls.reset, 1);
    ctx.assert.deepEqual(await rawCounts(adapter), before, "workouts, entries and sets are exactly as they were");
  }, { offline, prepare: twoFinishedWorkouts });
});

// This test runs the REAL reset against the browser's real caches and registrations.
// This page shares its origin with the installed app, so the test must be built
// not to touch the app's own offline copy: it uses its own cache prefix (so the
// app's real caches are outside what it deletes) and an address of its own (so
// the app's real worker registration is outside what it unregisters). It also
// checks that the app's registration and caches are still there afterwards.
rule("ui: the real reset removes only this app's caches and leaves the database, other caches and the real offline copy alone", async (ctx) => {
  const prefix = "apogee-test-precache-";
  const decoys = ["other-site-cache", "apogee-test-precache", "my-apogee-test-precache-1", `${CACHE_PREFIX}decoy-with-the-real-prefix`];
  const ours = [`${prefix}old`, `${prefix}new`];
  const testScope = new URL("./offline-test-scope/", location.href); // an address no real registration has
  const offline = createOffline({
    cachePrefix: prefix,
    location: { hostname: testScope.hostname, search: "", href: testScope.href, reload: () => {} },
  });
  const realRegistrationBefore = (await navigator.serviceWorker?.getRegistration())?.scope ?? null;
  const realCachesBefore = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX) && !decoys.includes(name));
  try {
    // an interrupted earlier run could have left these behind; start from none
    for (const name of [...decoys, ...ours]) await caches.delete(name);
    for (const name of [...decoys, ...ours]) await (await caches.open(name)).put(`${testScope.href}x-${name}`, new Response("x"));
    await withApp(ctx, async ({ root, store, adapter }) => {
      const before = await rawCounts(adapter);
      const exercisesBefore = (await store.listExercises()).length;
      await goToTab(root, "settings");
      click(await waitFor(() => action(root, "reset-offline"), "the Reset offline copy button"));
      click(await waitFor(() => action(root, "confirm-reset-offline"), "the confirm button"));
      await waitForText(root, "Offline copy removed");
      const names = await caches.keys();
      for (const name of ours) ctx.assert.ok(!names.includes(name), `${name} should be gone`);
      for (const name of decoys) ctx.assert.ok(names.includes(name), `${name} must survive`);
      ctx.assert.deepEqual(await rawCounts(adapter), before);
      ctx.assert.equal((await store.listExercises()).length, exercisesBefore);
    }, { offline, prepare: twoFinishedWorkouts });
    // the app's own offline copy, if this browser has one, is exactly as it was
    ctx.assert.equal((await navigator.serviceWorker?.getRegistration())?.scope ?? null, realRegistrationBefore);
    const realCachesAfter = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX) && !decoys.includes(name));
    ctx.assert.deepEqual(realCachesAfter, realCachesBefore);
  } finally {
    for (const name of [...decoys, ...ours]) await caches.delete(name);
  }
});

rule("ui: asking for persistent storage reports the browser's answer", async (ctx) => {
  await withApp(ctx, async ({ root, calls }) => {
    await goToTab(root, "settings");
    click(await waitFor(() => action(root, "persist"), "the storage button"));
    await waitFor(() => /Not guaranteed/.test(region(root, "persist-status").textContent), "the answer");
    ctx.assert.equal(calls.persist, 1);
  });
});

rule("page: every resource this page loaded came from this origin", async ({ assert }) => {
  const foreign = performance.getEntriesByType("resource")
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith("data:") && new URL(name).origin !== location.origin);
  assert.deepEqual(foreign, []);
});

// ---- the exercise picker: filters, the 50-row cap and the library note ----

const pickRows = (root) => [...root.querySelectorAll('[data-action="pick-exercise"]')];
const pickIds = (root) => pickRows(root).map((row) => row.dataset.exerciseId);
const openPicker = async (root) => {
  click(await waitFor(() => action(root, "choose-exercise"), "the Choose exercise button"));
  await waitFor(() => field(root, "search") && pickRows(root).length > 0, "the exercise list");
  await sheetReady(root);
};
const chooseOption = (select, value) => {
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
};
const moreText = (root) => (region(root, "pick-more") ? region(root, "pick-more").textContent : null);

// 120 exercises like the catalog's: built-in records, not seeds and not the user's own.
async function addSynthetic(store) {
  for (let i = 0; i < 120; i += 1) {
    await store.saveExercise({
      id: `Synthetic_${i}`,
      name: `Synthetic ${String(i).padStart(3, "0")}`,
      primaryMuscles: [i % 2 === 0 ? "neck" : "chest"],
      equipmentTags: [i % 3 === 0 ? "foam_roll" : "dumbbell"],
      equipment: i % 3 === 0 ? "foam_roll" : "dumbbell",
      origin: "upstream",
      catalogVersion: 1,
    });
  }
}

rule("ui: with the 16 seeds nothing is capped, the selects list every muscle and equipment id, and both filter the list", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    ctx.assert.equal(pickRows(root).length, 16);
    ctx.assert.equal(region(root, "pick-more"), null);
    const muscle = field(root, "filter-muscle");
    const equipment = field(root, "filter-equipment");
    ctx.assert.equal(muscle.options.length, 21); // Any + the 18 muscles + neck and abductors
    ctx.assert.equal(equipment.options.length, 17); // Any + the 11 tags + the 5 added
    const texts = (select) => [...select.options].map((option) => option.textContent);
    ctx.assert.deepEqual(texts(muscle).slice(0, 3), ["Any", "Chest", "Front delts"]);
    ctx.assert.ok(texts(muscle).includes("Neck") && texts(muscle).includes("Abductors"));
    ctx.assert.ok(texts(equipment).includes("Trap bar") && texts(equipment).includes("Foam roll") && texts(equipment).includes("Exercise ball"));
    chooseOption(muscle, "chest");
    await waitFor(() => pickRows(root).length === 2, "the chest exercises");
    ctx.assert.deepEqual(pickIds(root), ["seed-barbell-bench-press", "seed-incline-dumbbell-press"]);
    chooseOption(equipment, "dumbbell");
    await waitFor(() => pickRows(root).length === 1, "the chest exercise with dumbbells");
    ctx.assert.deepEqual(pickIds(root), ["seed-incline-dumbbell-press"]);
    chooseOption(muscle, "");
    chooseOption(equipment, "");
    await waitFor(() => pickRows(root).length === 16, "the whole list again");
  });
});

rule("ui: a row shows the primary muscles, then the equipment, then Custom, and the user's own exercises come first", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    await services.logger.addCustomExercise({ name: "Cable fly", primaryMuscles: ["chest"], equipmentTags: ["cable"] });
    await openPicker(root);
    const meta = (id) => $(root, `[data-exercise-id="${id}"] .pick-meta`).textContent;
    ctx.assert.equal(meta("seed-barbell-bench-press"), "Chest · Barbell");
    ctx.assert.equal(meta("seed-pull-up"), "Lats · Bodyweight");
    const custom = pickRows(root).find((row) => row.querySelector(".pick-name").textContent === "Cable fly");
    ctx.assert.equal(custom.querySelector(".pick-meta").textContent, "Chest · Custom"); // a custom exercise has no equipment field
    ctx.assert.equal(pickRows(root)[0], custom);
  });
});

rule("ui: with 136 exercises the list shows 50, says so, and Show 50 more adds 50 at a time", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    ctx.assert.equal(pickRows(root).length, 50);
    ctx.assert.equal(moreText(root), "Showing 50 of 136. Search or filter to narrow it down.Show 50 more");
    ctx.assert.equal(pickIds(root).slice(0, 16).every((id) => id.startsWith("seed-")), true); // the 16 seeds come first
    ctx.assert.equal(pickIds(root)[16], "Synthetic_0");
    click(action(root, "pick-more"));
    await waitFor(() => pickRows(root).length === 100, "100 rows");
    ctx.assert.equal(moreText(root), "Showing 100 of 136. Search or filter to narrow it down.Show 50 more");
    click(action(root, "pick-more"));
    await waitFor(() => pickRows(root).length === 136, "all 136 rows");
    ctx.assert.equal(region(root, "pick-more"), null);
  }, { prepare: addSynthetic });
});

rule("ui: a filter or a new search narrows the list and starts again from 50 rows", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    click(action(root, "pick-more"));
    await waitFor(() => pickRows(root).length === 100, "100 rows");
    chooseOption(field(root, "filter-muscle"), "neck");
    await waitFor(() => moreText(root) !== null && moreText(root).startsWith("Showing 50 of 60."), "50 of the 60 neck exercises");
    ctx.assert.equal(pickRows(root).length, 50);
    ctx.assert.ok(pickIds(root).every((id) => id.startsWith("Synthetic_") && Number(id.slice(10)) % 2 === 0));
    chooseOption(field(root, "filter-equipment"), "foam_roll");
    await waitFor(() => pickRows(root).length === 20, "the 20 neck exercises with a foam roll");
    ctx.assert.equal(region(root, "pick-more"), null);
    ctx.assert.equal($(root, '[data-exercise-id="Synthetic_0"] .pick-meta').textContent, "Neck · Foam roll");
    chooseOption(field(root, "filter-muscle"), "");
    chooseOption(field(root, "filter-equipment"), "");
    await waitFor(() => moreText(root) !== null && moreText(root).startsWith("Showing 50 of 136."), "the whole list, first page");
    click(action(root, "pick-more"));
    await waitFor(() => pickRows(root).length === 100, "100 rows again");
    setValue(field(root, "search"), "synthetic 07");
    await waitFor(() => pickRows(root).length === 10, "the ten names with a word starting with 07"); // 070 to 079
    ctx.assert.equal(region(root, "pick-more"), null);
    setValue(field(root, "search"), "synthetic");
    await waitFor(() => moreText(root) !== null && moreText(root).startsWith("Showing 50 of 120."), "50 of 120 again");
    ctx.assert.equal(pickRows(root).length, 50);
  }, { prepare: addSynthetic });
});

// ---- one row per kind of exercise ----

// Three bicep curls and a hammer curl, with the ids (and so the groups) of the shipped library; addUsedCurl also logs one.
const CURLS = { Barbell_Curl: "Barbell Curl", Standing_Biceps_Cable_Curl: "Cable Curl (Straight Bar)", "EZ-Bar_Curl": "EZ-Bar Curl", Hammer_Curls: "Hammer Curl" };
async function addCurls(store) {
  for (const [id, name] of Object.entries(CURLS)) {
    await store.saveExercise({ id, name, primaryMuscles: ["biceps"], secondaryMuscles: [], equipmentTags: ["barbell"], equipment: "barbell", origin: "upstream", upstreamId: id, catalogVersion: 2, isCustom: false });
  }
}
const addUsedCurl = async (store) => {
  await addCurls(store);
  await store.saveWorkoutWithDetails({ id: "c1", startedAt: "2026-09-01T10:00:00.000Z", endedAt: "2026-09-01T11:00:00.000Z" },
    [{ id: "c1-e", workoutId: "c1", exerciseId: "EZ-Bar_Curl", order: 0 }],
    [{ id: "c1-s", entryId: "c1-e", order: 0, reps: 8, weightValue: 20, weightUnit: "kg", completedAt: "2026-09-01T10:05:00.000Z" }]);
};
const topRows = (root) => [...root.querySelectorAll('.pick-list > li:not(.pick-open) [data-action="pick-exercise"]')].map((row) => row.dataset.exerciseId);

rule("ui: variations of one exercise share a row; its button opens and closes the others, keeps focus and starts closed again", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    setValue(field(root, "search"), "curl");
    await waitFor(() => topRows(root).length === 3, "three kinds of curl"); // bicep, leg, hammer
    ctx.assert.deepEqual(topRows(root), ["seed-dumbbell-curl", "seed-seated-leg-curl", "Hammer_Curls"]);
    ctx.assert.equal(region(root, "pick-open"), null);
    const toggle = () => action(root, "pick-variations");
    ctx.assert.equal(root.querySelectorAll('[data-action="pick-variations"]').length, 1); // only the kind with more
    ctx.assert.equal(toggle().getAttribute("aria-expanded"), "false");
    ctx.assert.equal(toggle().getAttribute("aria-label"), "Show 3 more variations of Bicep Curl");
    toggle().focus();
    click(toggle());
    await waitFor(() => region(root, "pick-open") !== null, "the variations");
    ctx.assert.deepEqual([...region(root, "pick-open").querySelectorAll('[data-action="pick-exercise"]')].map((row) => row.dataset.exerciseId),
      ["Barbell_Curl", "EZ-Bar_Curl", "Standing_Biceps_Cable_Curl"]);
    ctx.assert.equal(document.activeElement, toggle());
    ctx.assert.equal(toggle().getAttribute("aria-expanded"), "true");
    click(toggle());
    ctx.assert.equal(region(root, "pick-open"), null);
    click(toggle());
    setValue(field(root, "search"), "curl "); // any new search starts closed
    await waitFor(() => region(root, "pick-open") === null, "the variations to close");
    await sheetReady(root);
    click(toggle());
    click(region(root, "pick-open").querySelector('[data-exercise-id="Barbell_Curl"]'));
    await waitFor(() => $(root, '.entry[data-exercise-id="Barbell_Curl"]'), "the variation in the workout");
  }, { prepare: addCurls });
});

rule("ui: the variation logged last leads its row and says so; an exact name is offered too", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    setValue(field(root, "search"), "curl");
    await waitFor(() => groupTexts(root).length === 0 && topRows(root)[0] === "EZ-Bar_Curl", "the logged curl first"); // not the Recent row
    ctx.assert.equal($(root, '[data-exercise-id="EZ-Bar_Curl"] .pick-meta').textContent, "Last used · Biceps · Barbell");
    setValue(field(root, "search"), "barbell curl");
    await waitFor(() => topRows(root).includes("Barbell_Curl"), "the exact name");
    ctx.assert.deepEqual(topRows(root).slice(0, 2), ["EZ-Bar_Curl", "Barbell_Curl"]);
  }, { prepare: addUsedCurl });
});

// ---- the picker's Recent group ----

const groupTexts = (root) => [...root.querySelectorAll('[data-region="pick-group"]')].map((el) => el.textContent);

// Three finished workouts: squat (oldest), then pull-up and bench together, then deadlift (newest).
async function addHistory(store) {
  const make = async (id, startedAt, uses) => {
    const entries = uses.map(([exerciseId], order) => ({ id: `${id}-e${order}`, workoutId: id, exerciseId, order }));
    const sets = uses.map(([, completedAt], order) => ({
      id: `${id}-s${order}`, entryId: `${id}-e${order}`, order: 0, reps: 5, weightValue: 50, weightUnit: "kg", completedAt,
    }));
    await store.saveWorkoutWithDetails({ id, startedAt, endedAt: startedAt }, entries, sets);
  };
  await make("h1", "2026-09-01T10:00:00.000Z", [["seed-barbell-squat", "2026-09-01T10:00:00.000Z"]]);
  await make("h2", "2026-09-02T10:00:00.000Z", [["seed-pull-up", "2026-09-02T10:10:00.000Z"], [BENCH, "2026-09-02T10:20:00.000Z"]]);
  await make("h3", "2026-09-03T10:00:00.000Z", [["seed-conventional-deadlift", "2026-09-03T10:00:00.000Z"]]);
}

rule("ui: with history the picker shows a Recent group first, most recent first, and does not repeat those exercises below", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    ctx.assert.deepEqual(groupTexts(root), ["Recent", "All exercises"]);
    const ids = pickIds(root);
    ctx.assert.deepEqual(ids.slice(0, 4), ["seed-conventional-deadlift", BENCH, "seed-pull-up", "seed-barbell-squat"]);
    ctx.assert.equal(ids.length, 16); // each of the 16 once
    ctx.assert.equal(new Set(ids).size, 16);
    ctx.assert.equal($(root, `[data-exercise-id="${BENCH}"] .pick-meta`).textContent, "Chest · Barbell"); // the same row as in the list
    const labels = [...root.querySelectorAll('.pick-list > li')].map((li) => li.dataset.region || (li.querySelector("button") ? "row" : "other"));
    ctx.assert.deepEqual(labels.slice(0, 6), ["pick-group", "row", "row", "row", "row", "pick-group"]);
  }, { prepare: addHistory });
});

rule("ui: a search or either filter hides the Recent group, and clearing them brings it back; a blank search does not hide it", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    ctx.assert.equal(groupTexts(root).length, 2);
    setValue(field(root, "search"), "   ");
    await sheetReady(root);
    ctx.assert.equal(groupTexts(root).length, 2);
    setValue(field(root, "search"), "squat");
    await waitFor(() => groupTexts(root).length === 0, "no group while searching");
    ctx.assert.equal(pickIds(root)[0], "seed-barbell-squat");
    setValue(field(root, "search"), "");
    await waitFor(() => groupTexts(root).length === 2, "the group back");
    chooseOption(field(root, "filter-muscle"), "chest");
    await waitFor(() => groupTexts(root).length === 0, "no group with the muscle filter");
    ctx.assert.deepEqual(pickIds(root), ["seed-barbell-bench-press", "seed-incline-dumbbell-press"]); // exactly the filter's own results
    chooseOption(field(root, "filter-muscle"), "");
    await waitFor(() => groupTexts(root).length === 2, "the group back");
    chooseOption(field(root, "filter-equipment"), "barbell");
    await waitFor(() => groupTexts(root).length === 0, "no group with the equipment filter");
    chooseOption(field(root, "filter-equipment"), "");
    await waitFor(() => groupTexts(root).length === 2, "the group back again");
  }, { prepare: addHistory });
});

rule("ui: Recent rows are extra to the 50-row page: 4 recent plus 50 more, the label counts both, and Show 50 more continues the rest", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    ctx.assert.equal(pickRows(root).length, 54);
    ctx.assert.equal(moreText(root), "Showing 54 of 136. Search or filter to narrow it down.Show 50 more");
    ctx.assert.equal(new Set(pickIds(root)).size, 54);
    click(action(root, "pick-more"));
    await waitFor(() => pickRows(root).length === 104, "104 rows");
    click(action(root, "pick-more"));
    await waitFor(() => pickRows(root).length === 136, "all 136 rows");
    ctx.assert.equal(new Set(pickIds(root)).size, 136); // nothing twice
    ctx.assert.equal(region(root, "pick-more"), null);
  }, { prepare: async (store) => { await addSynthetic(store); await addHistory(store); } });
});

rule("ui: without any history there is no Recent group and the list is as before", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    ctx.assert.deepEqual(groupTexts(root), []);
    ctx.assert.equal(pickRows(root).length, 16);
  });
});

rule("ui: choosing an exercise still adds it and closes the picker, and the next time the picker opens it is clean", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    chooseOption(field(root, "filter-muscle"), "neck");
    await waitFor(() => moreText(root) !== null && moreText(root).startsWith("Showing 50 of 60."), "the neck exercises");
    setValue(field(root, "search"), "synthetic 004");
    await waitFor(() => pickIds(root).join() === "Synthetic_4", "the one match");
    click($(root, '[data-action="pick-exercise"][data-exercise-id="Synthetic_4"]'));
    await waitFor(() => lastPlanned(root), "the new unchecked row");
    ctx.assert.equal(field(root, "search"), null); // the picker closed
    ctx.assert.ok(root.textContent.includes("Synthetic 004"));
    await openPicker(root);
    ctx.assert.equal(field(root, "search").value, "");
    ctx.assert.equal(field(root, "filter-muscle").value, "");
    ctx.assert.equal(field(root, "filter-equipment").value, "");
    ctx.assert.equal(pickRows(root).length, 50);
    ctx.assert.equal(moreText(root), "Showing 50 of 136. Search or filter to narrow it down.Show 50 more");
  }, { prepare: addSynthetic });
});

rule("ui: the typed query and the filters survive a redraw nobody asked for, which waits while the search box is in use", async (ctx) => {
  await withApp(ctx, async ({ root, app }) => {
    await openPicker(root);
    const search = field(root, "search");
    search.focus();
    setValue(search, "synthetic");
    chooseOption(field(root, "filter-muscle"), "chest");
    await waitFor(() => pickRows(root).length === 50 && moreText(root).startsWith("Showing 50 of 60."), "the typed search and the filter");
    search.focus();
    await app.renderInBackground();
    await new Promise((resolve) => setTimeout(resolve, 400));
    ctx.assert.equal(field(root, "search"), search); // not replaced while it is in use
    ctx.assert.equal(search.value, "synthetic");
    search.blur();
    const drawn = await waitFor(() => (field(root, "search") !== search ? field(root, "search") : null), "the waiting redraw");
    ctx.assert.equal(drawn.value, "synthetic"); // the query is remembered
    ctx.assert.equal(field(root, "filter-muscle").value, "chest"); // and so is the filter
    await waitFor(() => pickRows(root).length === 50 && moreText(root).startsWith("Showing 50 of 60."), "the same results again");
    await sheetReady(root);
  }, { prepare: addSynthetic });
});

rule("ui: the library note shows only if the app has a catalog service, and only while it loads or after it failed", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    ctx.assert.equal(region(root, "catalog-status"), null); // no service: nothing is shown
  });
  const failed = "The full exercise library could not be loaded. Apogee will try again the next time it opens.";
  for (const [status, expected] of [["ready", null], ["idle", null], ["syncing", "Loading the exercise library…"], ["failed", failed]]) {
    await withApp(ctx, async ({ root }) => {
      await openPicker(root);
      const note = region(root, "catalog-status");
      ctx.assert.equal(note === null ? null : note.textContent, expected, status);
    }, { catalog: { getStatus: () => status } });
  }
});

rule("ui: the custom exercise form offers all 20 muscles and all 16 equipment tags, neck, abductors and foam roll included", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    click(action(root, "add-custom"));
    await waitFor(() => $(root, ".custom-form"), "the custom form");
    ctx.assert.equal(root.querySelectorAll('.custom-form input[data-group="primary"]').length, 20);
    ctx.assert.equal(root.querySelectorAll('.custom-form input[data-group="secondary"]').length, 20);
    ctx.assert.equal(root.querySelectorAll('.custom-form input[data-group="equipment"]').length, 16);
    ctx.assert.ok(root.querySelector('.custom-form input[data-group="primary"][value="neck"]') !== null && root.querySelector('.custom-form input[data-group="secondary"][value="neck"]') !== null);
    ctx.assert.ok(root.querySelector('.custom-form input[data-group="equipment"][value="foam_roll"]') !== null);
  });
});

// The library wired as src/ui/main.js wires it: mounted first, then onChange redraws and startAfterFirstPaint.
rule("ui: the library starts only after the first frame; while it loads the app is usable and the note shows; when stored the picker lists the 105 kinds of exercise", async (ctx) => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const seen = { checkAt: null, mountedAt: null, frameAt: null };
  const make = (adapter) => {
    const catalogStore = createCatalogStore(adapter);
    return createCatalogService({
      catalogStore: {
        catalogIsCurrent: (info) => {
          if (seen.checkAt === null) seen.checkAt = performance.now();
          return catalogStore.catalogIsCurrent(info);
        },
        syncCatalog: (entries, info) => catalogStore.syncCatalog(entries, info),
      },
      load: async () => {
        await gate;
        return import("../../src/catalog/catalog.js");
      },
    });
  };
  await withApp(ctx, async ({ root, services, app }) => {
    seen.mountedAt = performance.now();
    ctx.assert.ok(region(root, "catalog-status") === null && action(root, "choose-exercise") !== null); // the Log tab is drawn
    services.catalog.onChange(() => app.renderInBackground());
    requestAnimationFrame(() => { seen.frameAt = performance.now(); }); // queued before the library's own frame
    startAfterFirstPaint(() => services.catalog.ensureCurrent());
    ctx.assert.equal(seen.checkAt, null); // not started in the same task as the mount
    await waitFor(() => seen.checkAt !== null, "the library check");
    ctx.assert.ok(seen.frameAt !== null && seen.checkAt >= seen.frameAt); // only after a frame
    await waitFor(() => services.catalog.getStatus() === "syncing", "the syncing status");
    await openPicker(root);
    ctx.assert.equal(region(root, "catalog-status").textContent, "Loading the exercise library…");
    ctx.assert.equal(pickRows(root).length, 16); // the seeds, while the library loads
    click(pickRows(root).find((b) => b.dataset.exerciseId === BENCH)); // logging still works meanwhile
    await waitFor(() => plannedRows(root).length === 1, "the bench row");
    release();
    await waitFor(() => services.catalog.getStatus() === "ready", "the library");
    await openPicker(root);
    await waitFor(() => moreText(root) !== null && moreText(root).startsWith("Showing 50 of 105."), "the 105 kinds of exercise in the picker");
    ctx.assert.equal(region(root, "catalog-status"), null); // nothing shown when ready
  }, { catalog: make });
  ctx.assert.ok(seen.checkAt > seen.mountedAt);
});

rule("ui: a library that cannot load shows the plain note, and the app goes on with the seeds", async (ctx) => {
  const make = (adapter) => createCatalogService({ catalogStore: createCatalogStore(adapter), load: async () => { throw new Error("offline"); } });
  await withApp(ctx, async ({ root, services, app }) => {
    services.catalog.onChange(() => app.renderInBackground());
    const outcome = await services.catalog.ensureCurrent();
    ctx.assert.equal(outcome.status, "failed");
    await openPicker(root);
    await waitFor(() => region(root, "catalog-status"), "the note");
    ctx.assert.equal(region(root, "catalog-status").textContent, "The full exercise library could not be loaded. Apogee will try again the next time it opens.");
    ctx.assert.equal(pickRows(root).length, 16);
    click(pickRows(root).find((b) => b.dataset.exerciseId === BENCH));
    await waitFor(() => plannedRows(root).length === 1, "the bench row");
  }, { catalog: make });
});

// ---- the elapsed time of the open workout ----

const elapsedOf = (root) => region(root, "elapsed");

rule("elapsed: a tick updates only the timer element's text; the card is not redrawn and a number being typed survives", async (ctx) => {
  await withApp(ctx, async ({ root, app }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(action(root, "add-set"));
    await waitFor(() => plannedRows(root).length === 1, "a new row");
    const timer = elapsedOf(root);
    ctx.assert.equal(timer.getAttribute("role"), "timer");
    ctx.assert.equal(timer.getAttribute("aria-live"), "off");
    ctx.assert.equal(timer.closest("[aria-live]:not([aria-live=off])"), null, "not inside a live region");
    ctx.assert.ok(/^\d+:\d\d$/.test(timer.textContent), timer.textContent);
    ctx.assert.ok(region(root, "started").textContent.trim().endsWith(" · 1 set"));
    ctx.assert.ok(!region(root, "started").contains(timer)); // the time is in the bar at the top, not in the sentence
    ctx.assert.equal(timer.closest(".workout-bar"), action(root, "finish").closest(".workout-bar"), "the time shares the bar with Finish");
    const row = lastPlanned(root);
    typeNumber(root, row, "reps", "12");
    const before = timer.textContent;
    await waitFor(() => timer.textContent !== before, "the timer to tick", 3500);
    ctx.assert.equal(elapsedOf(root), timer); // the same element
    ctx.assert.equal(lastPlanned(root), row); // the list was not redrawn
    ctx.assert.deepEqual([shownNumber(row, "reps"), numberCell(row, "reps").classList.contains("is-typed")], ["12", true]);
    ctx.assert.equal(app.state.log.seen.size, 2);
  });
});

rule("elapsed: the interval is cleared on finish, discard and leaving the Log tab (no leaked timer)", async (ctx) => {
  const live = new Set();
  const realSet = window.setInterval;
  const realClear = window.clearInterval;
  window.setInterval = (fn, delay, ...rest) => {
    const id = realSet(fn, delay, ...rest);
    if (delay === 1000) live.add(id);
    return id;
  };
  window.clearInterval = (id) => {
    live.delete(id);
    return realClear(id);
  };
  try {
    await withApp(ctx, async ({ root, app }) => {
      await pickExercise(root, "bench", BENCH);
      ctx.assert.equal(live.size, 0); // no workout open yet
      await logOneSet(root, "8", "100", "kg");
      await waitFor(() => elapsedOf(root), "the timer");
      ctx.assert.equal(live.size, 1);
      ctx.assert.equal(typeof app.state.log.stopElapsed, "function");
      await goToTab(root, "history"); // leaving the tab
      await waitFor(() => live.size === 0, "the interval to be cleared after leaving the tab");
      ctx.assert.equal(app.state.log.stopElapsed, null);
      await goToTab(root, "log");
      await waitFor(() => elapsedOf(root) && live.size === 1, "the interval to start again");
      click(action(root, "finish")); // all sets are checked: only the summary question, no unchecked sets to remove
      click(await waitFor(() => action(root, "confirm-finish-logged"), "the Finish question"));
      await waitFor(() => !elapsedOf(root) && live.size === 0, "the interval to be cleared after finishing");
      ctx.assert.equal(app.state.log.stopElapsed, null);
      await pickExercise(root, "bench", BENCH);
      await logOneSet(root, "5", "50", "kg");
      await waitFor(() => elapsedOf(root) && live.size === 1, "a new workout's interval");
      click(action(root, "discard"));
      click(await waitFor(() => action(root, "confirm-discard"), "the discard question"));
      await waitFor(() => !elapsedOf(root) && live.size === 0, "the interval to be cleared after discarding");
      ctx.assert.equal(app.state.log.stopElapsed, null);
    });
    ctx.assert.equal(live.size, 0);
  } finally {
    window.setInterval = realSet;
    window.clearInterval = realClear;
  }
});

rule("elapsed: the time is worked out from the stored start, never counted: an older start reads its real age at once and after a tick, and a tick stores nothing", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, app }) => {
    await benchOneSet(root);
    await adapter.transaction(["workouts"], "readwrite", async (tx) => {
      const [workout] = await tx.getAll("workouts");
      await tx.put("workouts", { ...workout, startedAt: new Date(Date.now() - (HOUR + 5 * 60 * 1000)).toISOString() });
    });
    await app.render();
    const timer = await waitFor(() => (/^1:05:\d\d$/.test(elapsedOf(root)?.textContent ?? "") ? elapsedOf(root) : null), "the timer reading 1:05:xx straight after the redraw");
    const stored = await storedWorkout(adapter);
    const before = timer.textContent;
    await waitFor(() => timer.textContent !== before, "the timer to tick", 3500);
    ctx.assert.ok(/^1:05:\d\d$/.test(timer.textContent), `after a tick: ${timer.textContent}`);
    ctx.assert.equal(elapsedOf(root), timer, "the same element");
    ctx.assert.deepEqual(await storedWorkout(adapter), stored, "a tick stored something");
  });
});

// ---- layout, measured in an iframe of the given width with the real stylesheet ----

export const layoutMeasures = [];

for (const [width, fontSize] of [[320, null], [375, null], [320, "24px"]]) {
  rule(`styles: at ${width} px${fontSize ? " with larger text" : ""} the number pad's keys are equal and 44 px high, the set being typed stays in sight above it, and nothing overflows`, async (ctx) => {
    await withApp(ctx, async ({ root, frame }) => {
      await pickExercise(root, "bench", BENCH);
      await logOneSet(root, "8", "100", "kg");
      for (let i = 2; i <= 8; i += 1) {
        click(action(root, "add-set"));
        await waitFor(() => root.querySelectorAll("li.set-row").length === i, "another set");
      }
      const win = frame.contentWindow;
      const box = (el) => el.getBoundingClientRect();
      win.scrollTo(0, 99999); // the last set is where the pad will be
      const row = lastPlanned(root);
      click(numberCell(row, "weight"));
      const pad = $(root, ".number-pad:not([inert])");
      const line = () => box(row.querySelector(".set-main"));
      await waitFor(() => pad.getAnimations().length === 0 && line().bottom <= box(pad).top + 0.5 && line().top >= box($(root, ".workout-bar")).bottom - 0.5, "the row between the bar at the top and the pad");
      ctx.assert.ok(Math.abs(box(pad).bottom - win.innerHeight) < 1, "the pad is at the bottom of the screen");
      const keys = [...pad.querySelectorAll("[data-key]")];
      ctx.assert.deepEqual(keys.map((key) => key.dataset.key), ["1", "2", "3", "minus", "4", "5", "6", "plus", "7", "8", "9", "go", ".", "0", "back"]);
      const digits = keys.filter((key) => /^[\d.]$/.test(key.dataset.key)).map(box);
      ctx.assert.ok(digits.every((one) => Math.abs(one.width - digits[0].width) < 1 && Math.abs(one.height - digits[0].height) < 1), "the digits are the same size");
      for (const part of pad.querySelectorAll("button")) {
        const { left, right, top, bottom, height } = box(part);
        const name = part.dataset.key ?? part.dataset.action;
        ctx.assert.ok(height >= 43.99, `${name} is ${height} px high`);
        ctx.assert.ok(left >= 0 && right <= width && top >= box(pad).top && bottom <= win.innerHeight, `${name} is on the screen`);
        ctx.assert.ok(part.scrollWidth <= part.clientWidth + 1, `${name} fits its key`);
      }
      layoutMeasures.push(`Number pad, ${width}px${fontSize ? " " + fontSize : ""}: ${Math.round(box(pad).height)} high, keys ${Math.round(digits[0].width)} x ${Math.round(digits[0].height)}, doc ${frame.contentDocument.documentElement.scrollWidth}/${win.innerWidth}`);
      ctx.assert.ok(frame.contentDocument.documentElement.scrollWidth <= win.innerWidth, "no horizontal scroll");
    }, { width, fontSize, height: 640 });
  });
}

const ELAPSED_VALUES = ["0:09", "0:10", "9:59", "10:00", "59:59", "1:00:00", "1:00:01"];

for (const [width, fontSize] of [[320, null], [375, null], [320, "24px"]]) {
  rule(`elapsed: at ${width} px${fontSize ? " with larger text" : ""} the title row and the card keep their height and the time its right edge across 0:09 to 1:00:01, with 0, 1 and 12 sets`, async (ctx) => {
    await withApp(ctx, async ({ root, frame }) => {
      await pickExercise(root, "bench", BENCH);
      const rows = [];
      const measure = (label) => {
        const timer = elapsedOf(root);
        const head = timer.closest(".workout-bar");
        const card = $(root, ".view");
        const seen = [];
        for (const value of ELAPSED_VALUES) {
          timer.textContent = value; // what a tick does: one element's text
          seen.push([Math.round(head.getBoundingClientRect().height * 100), Math.round(card.getBoundingClientRect().height * 100), Math.round(timer.getBoundingClientRect().right * 100), Math.round(timer.getBoundingClientRect().width * 100)]);
        }
        const [first] = seen;
        seen.forEach((entry, i) => ctx.assert.deepEqual(entry, first, `${label}: ${ELAPSED_VALUES[i]} changed the row, the card or the time's edge`));
        rows.push(`${label}: title row ${first[0] / 100}, card ${first[1] / 100}, time right edge ${first[2] / 100}, time width ${first[3] / 100}, sentence ${Math.round(region(root, "started").getBoundingClientRect().height)}`);
        return first;
      };
      await logOneSet(root, "8", "100", "kg");
      const one = measure("1 set");
      click($(root, '[data-action="toggle-set"][aria-pressed="true"]')); // unchecked again: a running workout with 0 sets
      await waitFor(() => /· 0 sets$/.test(region(root, "started").textContent.trim()), "0 sets");
      const zero = measure("0 sets");
      await logOneSet(root, "8", "100", "kg");
      for (let i = 0; i < 11; i += 1) await logOneSet(root, "8", "100", "kg");
      await waitFor(() => /· 12 sets$/.test(region(root, "started").textContent.trim()), "12 sets");
      const twelve = measure("12 sets");
      // the sentence's height must not depend on the count (the card above it may differ only by the rows below)
      const sentence = () => Math.round(region(root, "started").getBoundingClientRect().height);
      ctx.assert.equal(sentence(), Number(rows[0].split("sentence ")[1]));
      ctx.assert.equal(zero[2], one[2]);
      ctx.assert.equal(one[2], twelve[2]);
      ctx.assert.equal(zero[0], twelve[0]);
      layoutMeasures.push(`Elapsed, ${width}px${fontSize ? " " + fontSize : ""}: ${rows.join(" | ")}`);
      ctx.assert.ok(frame.contentDocument.documentElement.scrollWidth <= frame.contentWindow.innerWidth, "no horizontal scroll");
    }, { width, fontSize });
  });
}

for (const [width, fontSize] of [[320, null], [375, null], [320, "24px"]]) {
  rule(`styles: at ${width} px${fontSize ? " with larger text" : ""} the numbers of checked and unchecked sets share their columns, a number keeps its place and size while it is typed, and long ones fit`, async (ctx) => {
    await withApp(ctx, async ({ root, frame }) => {
      await pickExercise(root, "bench", BENCH);
      await logOneSet(root, "1000", "1102.25", "kg");
      click(action(root, "add-set"));
      await waitFor(() => lastPlanned(root), "an unchecked row");
      await waitFor(() => $(root, ".view").getAnimations({ subtree: true }).length === 0, "at rest");
      const win = frame.contentWindow;
      const box = (el) => el.getBoundingClientRect();
      const close = (a, b, what) => { if (!(Math.abs(a - b) < 0.6)) throw new Error(`${what}: ${a} vs ${b}`); };
      const [logged, planned] = [loggedRows(root)[0], lastPlanned(root)];
      for (const name of ["weight", "reps"]) {
        const [one, other] = [logged, planned].map((row) => numberCell(row, name));
        close(box(one).left, box(other).left, `${name} column x`);
        close(box(one).width, box(other).width, `${name} column width`);
        const [was, font, high] = [box(one), win.getComputedStyle(one.querySelector("b")).fontSize, box(logged).height];
        click(one);
        ctx.assert.ok(one.classList.contains("is-typed"));
        for (const side of ["left", "top", "width", "height"]) close(box(one)[side], was[side], `${name} ${side} while it is typed`);
        ctx.assert.equal(win.getComputedStyle(one.querySelector("b")).fontSize, font);
        close(box(logged).height, high, "the row's height");
        await closeNumberPad(root);
      }
      for (const row of [logged, planned]) {
        const parts = [...row.querySelectorAll(".set-main > *")].map(box);
        parts.slice(1).forEach((part, i) => ctx.assert.ok(part.left >= parts[i].right - 0.6, `part ${i + 2} starts after part ${i + 1}`));
        for (const cell of row.querySelectorAll(".value-cell")) ctx.assert.ok(cell.scrollWidth <= cell.clientWidth + 1, `${cell.dataset.field} "${cell.textContent}" fits: ${cell.scrollWidth}/${cell.clientWidth}`);
        ctx.assert.ok(parts.at(-1).right <= width, "the check is on the screen");
      }
      if (frame.contentDocument.documentElement.scrollWidth > win.innerWidth) throw new Error(`page scrolls sideways ${frame.contentDocument.documentElement.scrollWidth}/${win.innerWidth}`);
    }, { width, fontSize });
  });
}

rule("styles: the check control is a 44 px target with a ring when unchecked and a filled disc with a tick when checked", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await pickExercise(root, "bench", BENCH);
    const win = frame.contentWindow;
    const toggle = () => $(root, '[data-action="toggle-set"]');
    const unchecked = toggle();
    const target = unchecked.getBoundingClientRect();
    ctx.assert.ok(target.width >= 43.99 && target.height >= 43.99, `target ${target.width}x${target.height}`);
    ctx.assert.equal(win.getComputedStyle(unchecked, "::before").borderTopWidth, "2px");
    ctx.assert.equal(win.getComputedStyle(unchecked, "::after").opacity, "0"); // no disc, no tick
    ctx.assert.equal(win.getComputedStyle(unchecked).color, "rgba(0, 0, 0, 0)");
    await logOneSet(root, "8", "100", "kg");
    const checked = toggle();
    await Promise.allSettled(checked.getAnimations({ subtree: true }).map((a) => a.finished)); // the pop and the disc fade are over
    ctx.assert.equal(win.getComputedStyle(checked, "::after").opacity, "1"); // a disc (a different shape, not only a colour)
    ctx.assert.ok(win.getComputedStyle(checked).color !== "rgba(0, 0, 0, 0)"); // the tick shows
    ctx.assert.ok(parseFloat(win.getComputedStyle(checked, "::after").width) < 44);
    ctx.assert.equal(win.getComputedStyle(checked, "::before").borderTopColor, "rgba(0, 0, 0, 0)"); // the ring is gone
  }, { width: 375 });
});

rule("motion: checking a set fades its RIR in once, unchecking lets the check go once, and a redraw starts neither", async (ctx) => {
  await withApp(ctx, async ({ root, app }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const row = () => $(root, "li.set-row");
    const named = (li) => li.getAnimations({ subtree: true }).map((a) => a.animationName).filter(Boolean);
    // In every mode (the code sets the mark whatever the motion setting)
    ctx.assert.equal(row().dataset.anim, "check");
    ctx.assert.equal(action(root, "edit-rir").dataset.anim, "in");
    ctx.assert.equal(named(row()).includes("fade-in"), !reduced, "RIR fades in (and not at all under reduced motion)");
    await app.render();
    ctx.assert.equal(row().dataset.anim, undefined, "a redraw must not mark the row");
    ctx.assert.equal(action(root, "edit-rir").dataset.anim, undefined);
    click(row().querySelector('[data-action="toggle-set"]')); // uncheck
    await waitFor(() => row().dataset.kind === "planned", "the set unchecked");
    ctx.assert.equal(row().dataset.anim, "uncheck");
    ctx.assert.equal(action(root, "edit-rir"), null, "no RIR on a set that is not done");
    ctx.assert.equal(named(row()).includes("disc-out"), !reduced, "the disc of the check goes");
    ctx.assert.deepEqual([shownNumber(row(), "weight"), shownNumber(row(), "reps")], ["100", "8"], "the numbers never left");
    await waitFor(() => row().getAnimations({ subtree: true }).length === 0, "at rest");
    await app.render();
    ctx.assert.equal(row().dataset.anim, undefined, "a redrawn row must not be marked");
    ctx.assert.equal(row().getAnimations({ subtree: true }).length, 0, "a redraw must not replay it");
  }, { width: 375 });
});

rule("ui: exercises and sets are put in order by dragging a row, or with labelled Move buttons for a screen reader; the menu's rows are 44 px high and fit a 320 px screen", async (ctx) => {
  const SQUAT = "seed-barbell-squat";
  await withApp(ctx, async ({ root, adapter, frame }) => {
    const { assert } = ctx;
    const doc = frame.contentDocument;
    const blockIds = () => [...root.querySelectorAll(".entry[data-exercise-id]")].map((block) => block.dataset.exerciseId);
    const block = (id) => $(root, `.entry[data-exercise-id="${id}"]`);
    const fits = (items) => {
      for (const item of items) {
        const rect = item.getBoundingClientRect();
        const name = item.dataset.action ?? item.textContent;
        assert.ok(rect.height >= 43.99, `${name} is ${rect.height} px high`);
        assert.ok(rect.left >= 0 && rect.right <= 320 && rect.top >= 0 && rect.bottom <= frame.contentWindow.innerHeight, `${name} is on the screen`);
      }
    };
    const still = (name) => waitFor(() => region(root, name)?.getAnimations({ subtree: true }).filter((a) => a.id !== "hold").length === 0, "the sheet at rest");
    // One finger down on a row, moved by whole rows, and let go.
    const drag = (row, places, end = "pointerup") => {
      const rect = row.getBoundingClientRect();
      const y = rect.top + rect.height / 2;
      const touch = (type, by) => row.dispatchEvent(new frame.contentWindow.PointerEvent(type, { pointerId: 5, isPrimary: true, clientX: 60, clientY: y + by * rect.height, bubbles: true, cancelable: true }));
      touch("pointerdown", 0);
      touch("pointermove", places / 2);
      touch("pointermove", places);
      touch(end, places);
    };
    await pickExercise(root, "bench", BENCH);
    await exerciseMenu(root, BENCH);
    assert.deepEqual([action(root, "reorder-sets"), action(root, "reorder-exercises")], [null, null], "one of each: nothing to put in order");
    await closeSheet(root);
    await pickExercise(root, "squat", SQUAT);
    await waitFor(() => blockIds().length === 2, "both exercises");
    assert.deepEqual(blockIds(), [BENCH, SQUAT]);

    await exerciseMenu(root, SQUAT);
    await still("exercise-menu");
    fits(region(root, "exercise-menu").querySelectorAll("button.sheet-row"));
    click(action(root, "reorder-exercises"));
    await still("exercise-order");
    const move = (what, way, id) => $(root, `[data-action="move-${what}-${way}"][data-${what}-id="${id}"]`);
    const [up, down] = ["up", "down"].map((way) => move("exercise", way, SQUAT));
    assert.equal(up.getAttribute("aria-label"), "Move Barbell Back Squat up");
    assert.equal(down.getAttribute("aria-label"), "Move Barbell Back Squat down");
    assert.deepEqual([up.disabled, down.disabled], [false, true]); // last of two
    fits(root.querySelectorAll(".sheet-drag"));
    click(up);
    // Move up is now disabled, so focus went to Move down
    assert.equal(doc.activeElement, down);
    await waitFor(() => blockIds()[0] === SQUAT, "squat to move up");
    assert.deepEqual(blockIds(), [SQUAT, BENCH]);
    assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 }); // nothing stored but the plan
    click(action(root, "done-reordering"));
    await waitFor(() => $(root, ".sheet--action") === null, "the sheet gone");

    // the sets of bench: three rows, the first dragged to the end
    for (const count of [2, 3]) {
      click(action(block(BENCH), "add-set"));
      await waitFor(() => block(BENCH).querySelectorAll("li.set-row").length === count, `${count} bench rows`);
    }
    const rowIds = () => [...block(BENCH).querySelectorAll("li.set-row")].map((row) => row.dataset.setId);
    const [first, second, third] = rowIds();
    await exerciseMenu(root, BENCH, "reorder-sets");
    await still("set-order");
    assert.equal(move("set", "down", first).getAttribute("aria-label"), "Move set 1 of Barbell Bench Press down");
    assert.equal(move("set", "up", first).disabled, true);
    const rows = root.querySelectorAll(".sheet-drag");
    fits(rows);
    drag(rows[0], 2, "pointercancel"); // taken away by the phone: nothing moves
    await still("set-order");
    drag(rows[0], 2);
    await waitFor(() => rowIds()[2] === first, "the first row to move to the end");
    assert.deepEqual(rowIds(), [second, third, first]);
    assert.deepEqual([...root.querySelectorAll(".sheet-drag")].map((row) => row.dataset.id), [second, third, first]);
    click(action(root, "done-reordering"));
    await waitFor(() => $(root, ".sheet--action") === null, "the sheet to go");
  }, { width: 320, height: 640 });
});

// ---- focus after a move, with renders held open so the order of events does not depend on timing ----

// Makes the first call of object[method] wait until release() is called; later calls pass straight through.
// `answer`, when given, is returned instead of calling the real method (no database read after the release).
function holdFirstCall(object, method, answer) {
  const original = object[method].bind(object);
  let release = null;
  const gate = new Promise((resolve) => { release = resolve; });
  const hold = { release, held: false };
  object[method] = async (...args) => {
    if (hold.held) return answer === undefined ? original(...args) : answer;
    hold.held = true;
    await gate;
    return answer === undefined ? original(...args) : answer;
  };
  return hold;
}

const SQUAT_BLOCK = "seed-barbell-squat";
const squatControl = (root, action) => $(root, `.entry[data-exercise-id="${SQUAT_BLOCK}"] [data-action="${action}"]`);

async function twoExercises(root, app) {
  await pickExercise(root, "bench", BENCH);
  await pickExercise(root, "squat", SQUAT_BLOCK);
  await waitFor(() => squatControl(root, "exercise-menu"), "the squat block");
  await app.idle();
}

const focusedAction = () => document.activeElement && document.activeElement.dataset.action;

rule("new tab: the Rest line stands under its set, never over the numbers, and leaves nothing behind when the set is unchecked", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    const line = () => $(root, "li.set-row .rest-line");
    const clear = () => line().getBoundingClientRect().top >= $(root, "li.set-row .set-main").getBoundingClientRect().bottom - 0.5;
    ctx.assert.ok(clear(), "under the numbers");
    await waitFor(() => $(root, ".view").getAnimations({ subtree: true }).length === 0, "at rest");
    ctx.assert.ok(clear(), "and at rest too");
    click($(root, '[data-action="toggle-set"]')); // uncheck: the line goes
    await waitFor(() => $(root, 'li.set-row[data-kind="planned"]'), "the set unchecked");
    ctx.assert.equal(line(), null);
    await waitFor(() => $(root, ".view").getAnimations({ subtree: true }).length === 0 && $(root, ".is-gone, .ghost, .is-flowing") === null, "nothing left");
  }, { width: 390 });
});

rule("new tab: taps do not read the library again, but a change to an exercise is seen at once, and one made in another tab when the page comes back; a set of an exercise another tab just added is not dropped", async (ctx) => {
  await withApp(ctx, async ({ app, services, adapter }) => {
    const { logger } = services;
    let reads = 0;
    const { getAll } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.getAll = function counted(...given) {
      if (this.name === "exercises") reads += 1;
      return getAll.apply(this, given);
    };
    const other = ctx.createAdapter();
    try {
      await logger.addSet(BENCH);
      await app.render();
      reads = 0;
      await logger.addSet(BENCH);
      await app.render();
      ctx.assert.equal(reads, 0, "nothing changed the exercises");
      const names = async () => (await logger.getSession()).blocks.map((block) => block.exerciseName);
      const made = await logger.addCustomExercise({ name: "Mine", primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: [] });
      await logger.addSet(made.id);
      await logger.updateCustomExercise(made.id, { name: "Mine too", primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: [] });
      ctx.assert.ok((await names()).includes("Mine too"), "renamed: seen at once");

      await other.open(); // another tab adds an exercise and plans a set of it
      const tab = createLogger(createStore(other));
      const theirs = await tab.addCustomExercise({ name: "Theirs", primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: [] });
      await tab.addSet(theirs.id);
      ctx.assert.ok((await names()).includes("Theirs"), "its set is kept and named");
      await tab.updateCustomExercise(theirs.id, { name: "Theirs again", primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: [] });
      document.dispatchEvent(new Event("visibilitychange"));
      ctx.assert.ok((await names()).includes("Theirs again"), "renamed there: seen when the page comes back");
      ctx.assert.ok(adapter.exerciseEdits() > 0);
    } finally {
      IDBObjectStore.prototype.getAll = getAll;
      other.close();
    }
  });
});

rule("new tab: a redraw carries its parts over: what is below a new set, a message, a deleted set or a moved exercise starts where it was, solid, and ends in place; nothing is left after", async (ctx) => {
  await withApp(ctx, async ({ root, app, frame }) => {
    const win = frame.contentWindow;
    const doc = frame.contentDocument;
    const still = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    await twoExercises(root, app);
    const view = () => $(root, ".view");
    const atRest = () => waitFor(() => view().getAnimations({ subtree: true }).length === 0 && doc.querySelector(".ghost, .is-flowing, .is-passing") === null, "all at rest");
    const squat = () => $(root, `.entry[data-exercise-id="${SQUAT_BLOCK}"]`);
    const top = () => squat().getBoundingClientRect().top;
    const step = async (what, act, drawn, higher) => {
      await atRest();
      const was = top();
      const old = view();
      act();
      // looked at in the same task as the drawing, before the first frame of the movement
      await new Promise((done) => { const watch = new win.MutationObserver(() => { if (view() !== old && view() !== null && drawn()) { watch.disconnect(); done(); } }); watch.observe(old.parentElement, { childList: true }); });
      for (const moving of view().getAnimations({ subtree: true })) { moving.pause(); moving.currentTime = 0; }
      if (!still) {
        ctx.assert.ok(Math.abs(top() - was) < 1.5, `${what}: it starts where it was (${top()}, ${was})`);
        ctx.assert.ok(/^rgb\(/.test(win.getComputedStyle(squat(), "::before").backgroundColor), `${what}: solid`);
      } else ctx.assert.equal(view().getAnimations({ subtree: true }).length, 0);
      for (const moving of view().getAnimations({ subtree: true })) moving.play();
      await atRest();
      ctx.assert.ok(higher ? top() < was - 10 : top() > was + 10, `${what}: it ends in its new place (${was} to ${top()})`);
    };
    const first = () => $(root, ".entry");
    await step("a new set", () => click($(first(), '[data-action="add-set"]')), () => first().querySelectorAll("li.set-row").length === 2, false);
    await step("a message", () => click($(first(), '[data-action="toggle-set"]')), () => region(root, "view-error"), false);
    await step("a set deleted, and the message gone", () => click($(first(), '[data-action="delete-set"]')), () => first().querySelectorAll("li.set-row:not(.is-gone)").length === 1, true);
    await exerciseMenu(root, SQUAT_BLOCK, "reorder-exercises");
    await app.idle();
    await step("an exercise moved up", () => click($(root, `[data-action="move-exercise-up"][data-exercise-id="${SQUAT_BLOCK}"]`)), () => first().dataset.exerciseId === SQUAT_BLOCK, true);
    click($(root, ".sheet-backdrop")); // a tap beside the sheet closes it
    await waitFor(() => $(root, ".sheet--action") === null, "the sheet closed");
    await atRest();
  }, { width: 390, height: 900 });
});

// ---- motion on every tab: the menu's way back, pages of History, sections and cards that open in place, sliding knobs ----

const isReduced = (win) => win.matchMedia("(prefers-reduced-motion: reduce)").matches;
const noPictures = (doc) => doc.querySelector(".ghost, .is-flowing, .is-turning, .is-over") === null;
const heldAt = (animations, ms) => { for (const moving of animations) { moving.pause(); moving.currentTime = ms; } };

rule("new tab: the exercise menu goes back down in sight: solid and on its way after 90 ms, not gone after a few frames; with reduced motion it is gone at once", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const [win, doc] = [frame.contentWindow, frame.contentDocument];
    await pickExercise(root, "bench", BENCH);
    await exerciseMenu(root, BENCH);
    const open = region(root, "exercise-menu");
    await waitFor(() => open.getAnimations({ subtree: true }).length === 0, "the menu at rest");
    const panel = open.querySelector(".sheet-panel");
    const { top, height } = panel.getBoundingClientRect();
    click($(root, ".sheet-backdrop"));
    ctx.assert.equal($(root, "#view").inert, false, "the page can be used at once");
    if (isReduced(win)) {
      ctx.assert.equal(open.isConnected, false);
      return;
    }
    ctx.assert.equal(open.inert, true, "what is leaving takes no taps");
    heldAt(open.getAnimations({ subtree: true }), 90);
    ctx.assert.ok(Number(win.getComputedStyle(panel).opacity) > 0.95 && Number(win.getComputedStyle(open).opacity) > 0.95, "still solid");
    const gone = (panel.getBoundingClientRect().top - top) / height;
    ctx.assert.ok(gone > 0.05 && gone < 0.95, `on its way (${gone})`);
    for (const moving of open.getAnimations({ subtree: true })) moving.play();
    await waitFor(() => !open.isConnected && noPictures(doc), "nothing left");
  }, { width: 390, height: 800 });
});

// Makes an own exercise in the picker: its message is then at the top, and leaves with the next drawing.
async function makeOwn(root, name) {
  click(action(root, "choose-exercise"));
  click(await waitFor(() => action(root, "add-custom"), "the Create button"));
  setValue(await waitFor(() => field(root, "custom-name"), "the name field"), name);
  click($(root, 'input[data-group="primary"][value="chest"]'));
  click(action(root, "save-custom"));
  await waitFor(() => sheet(root) === null && $(root, ".entry"), "the exercise in the workout");
}

rule("new tab: a new exercise's name does not fly over the title; its menu, opened while the message leaves, is above everything of the page from the first frame", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const [win, doc] = [frame.contentWindow, frame.contentDocument];
    await makeOwn(root, "Hello");
    ctx.assert.equal(doc.querySelector(".flyer"), null, "no flying name");
    await waitFor(() => doc.querySelector(".is-leaving") === null && $(root, ".view").getAnimations({ subtree: true }).length === 0, "at rest");
    click(action(root, "exercise-menu"));
    const menu = await waitFor(() => region(root, "exercise-menu"), "the menu");
    if (isReduced(win)) return;
    heldAt(menu.getAnimations({ subtree: true }), 200);
    const over = menu.querySelector(".sheet-panel").getBoundingClientRect();
    ctx.assert.ok(over.top < win.innerHeight - 60, "partly up");
    for (const y of [over.top + 24, win.innerHeight - 20]) for (const x of [30, 195, 360]) {
      ctx.assert.ok(menu.contains(doc.elementFromPoint(x, y)), `the menu is on top at ${x}, ${y}`);
    }
    for (const moving of menu.getAnimations({ subtree: true })) moving.play();
    await waitFor(() => noPictures(doc), "nothing left");
  }, { width: 390, height: 800 });
});

rule("new tab: the Discard question comes into sight; after it the templates come up with the button above them, never under it; no picture is fixed to the screen", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const [win, doc] = [frame.contentWindow, frame.contentDocument];
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    for (let i = 2; i <= 16; i += 1) {
      click(action(root, "add-set"));
      await waitFor(() => root.querySelectorAll(".set-row").length === i, "another set");
    }
    win.scrollBy(0, 300); // a scrolled page: Discard is in the bar that stays at the top
    click(action(root, "discard"));
    const yes = await waitFor(() => action(root, "confirm-discard"), "the question");
    let last = null; // the sheet is up when two looks agree
    await waitFor(() => { const at = yes.getBoundingClientRect().bottom; const same = at === last; last = at; return same && noPictures(doc) && at <= win.innerHeight; }, "its buttons in sight");
    ctx.assert.ok(win.scrollY > 0, "a page that is scrolled");
    const was = yes.getBoundingClientRect().top;
    click(yes);
    const section = await waitFor(() => region(root, "templates"), "the templates");
    if (isReduced(win)) return;
    heldAt($(root, ".view").getAnimations({ subtree: true }).filter((a) => a.id !== "hold"), 0);
    const gap = () => section.getBoundingClientRect().top - action(root, "choose-exercise").getBoundingClientRect().bottom;
    const atFirst = gap();
    const pictures = [...doc.querySelectorAll(".ghost")];
    ctx.assert.ok(pictures.length > 0, "what was there fades");
    for (const picture of pictures) {
      ctx.assert.ok([picture, ...picture.querySelectorAll("*")].every((part) => win.getComputedStyle(part).position !== "fixed"), "Safari colours the bar behind the clock from what is fixed");
      ctx.assert.ok(Math.abs(picture.getBoundingClientRect().top) < 1, "and it still lies over the screen");
    }
    const leaving = doc.querySelector(".sheet.is-leaving");
    ctx.assert.ok(leaving !== null, "the question leaves in sight");
    heldAt(leaving.getAnimations({ subtree: true }), 0);
    const old = [...leaving.querySelectorAll("button")].find((button) => button.textContent === "Discard workout");
    ctx.assert.ok(old !== undefined && Math.abs(old.getBoundingClientRect().top - was) < 1.5, "from the place it had");
    for (const moving of leaving.getAnimations({ subtree: true })) moving.play();
    for (const moving of $(root, ".view").getAnimations({ subtree: true })) moving.play();
    await waitFor(() => noPictures(doc), "nothing left");
    await waitFor(() => $(root, ".view").getAnimations({ subtree: true }).length === 0, "at rest again");
    ctx.assert.ok(Math.abs(gap() - atFirst) < 1.5, `the templates kept their distance from the button (${atFirst} and ${gap()})`);
  }, { width: 390, height: 800, prepare: async (store) => store.saveTemplate({ id: "t-a", name: "Push", exercises: [{ exerciseId: BENCH, setCount: 1 }] }) });
});

rule("new tab: this month's calendar comes last, with a dumbbell under the number of each day with a finished workout; it goes when an exercise is chosen and comes back after the workout with its day marked", async (ctx) => {
  const now = new Date();
  for (const width of [320, 390]) { // the workout made at 390 stays in the rule's database, so 390 comes last
    await withApp(ctx, async ({ root, frame }) => {
      const month = await waitFor(() => region(root, "month"), "the calendar");
      const marked = (of) => [...of.querySelectorAll(".month-day.is-trained")];
      ctx.assert.equal(month, $(root, ".view").lastElementChild, "under the templates");
      ctx.assert.equal($(month, "h2").textContent, new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(now));
      const days = [...month.querySelectorAll(".month-day")];
      ctx.assert.deepEqual(days.map((day) => Number(day.textContent)), Array.from({ length: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() }, (_, i) => i + 1));
      ctx.assert.deepEqual(marked(month).map((day) => day.textContent), ["1"]);
      ctx.assert.equal(region(root, "month-text").textContent, "Workouts on 1 day: 1.");
      ctx.assert.equal($(month, ".month-days").getAttribute("aria-hidden"), "true");
      ctx.assert.deepEqual([...month.querySelectorAll(".is-today")].map((day) => day.textContent), [String(now.getDate())]);
      const column = (day) => Math.round((day.getBoundingClientRect().left + day.getBoundingClientRect().width / 2 - $(month, ".month-days").getBoundingClientRect().left) / ($(month, ".month-days").clientWidth / 7) - 0.5);
      for (const day of [1, 2, days.length]) ctx.assert.equal(column(days[day - 1]), new Date(now.getFullYear(), now.getMonth(), day).getDay(), `the ${day} is under its weekday`);
      const [disc, icon] = [marked(month)[0].getBoundingClientRect(), marked(month)[0].querySelector("svg").getBoundingClientRect()];
      ctx.assert.ok(icon.top > disc.top + disc.height / 2 - 2 && icon.bottom < disc.bottom && Math.abs(icon.left + icon.width / 2 - disc.left - disc.width / 2) < 1, "the dumbbell is under the number, in the disc");
      const box = month.getBoundingClientRect();
      ctx.assert.ok(days.every((day) => day.getBoundingClientRect().left >= box.left - 0.5 && day.getBoundingClientRect().right <= box.right + 0.5), "nothing sticks out");
      if (width === 320) return;
      await pickExercise(root, "bench", BENCH);
      ctx.assert.equal(region(root, "month"), null, "gone once an exercise is chosen");
      await logOneSet(root, "8", "100", "kg");
      ctx.assert.equal(region(root, "month"), null);
      click(action(root, "finish"));
      const again = await waitFor(() => { const yes = action(root, "confirm-finish-logged") ?? action(root, "confirm-finish"); if (yes) click(yes); return region(root, "month"); }, "the calendar again");
      ctx.assert.deepEqual(marked(again).map((day) => day.textContent), [...new Set(["1", String(now.getDate())])]);
      await waitFor(() => noPictures(frame.contentDocument), "nothing left");
    }, {
      width,
      prepare: async (store) => {
        const at = new Date(now.getFullYear(), now.getMonth(), 1, 0, 1);
        let time = at.getTime();
        const logger = createLogger(store, { now: () => new Date(time) });
        await logger.logSet({ exerciseId: BENCH, reps: 5, weight: 100, weightUnit: "kg" });
        time += 1000;
        await logger.finishWorkout();
        await store.saveTemplate({ id: "t-a", name: "Push", exercises: [{ exerciseId: BENCH, setCount: 1 }] });
      },
    });
  }
});

rule("templates: the message about a missing name goes as soon as a name is typed, in History and in Rename", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    const check = async (save) => {
      const name = await waitFor(() => field(root, "template-name"), "the name field");
      setValue(name, "");
      click(action(root, save));
      const error = await waitFor(() => { const at = region(root, "template-error"); return at.hidden ? null : at; }, "the message");
      setValue(name, "H");
      ctx.assert.equal(error.hidden, true, "gone");
      ctx.assert.equal(name.value, "H");
    };
    click(await waitFor(() => action(root, "template-menu"), "the template"));
    click(action(root, "rename-template"));
    await check("save-rename-template");
    await openWorkout(root, 0);
    click(await workoutMenu(root, "save-template"));
    await check("confirm-save-template");
  }, {
    prepare: async (store) => {
      await finishedWorkouts([[["5", "100"]]])(store);
      await store.saveTemplate({ id: "t-a", name: "Push", exercises: [{ exerciseId: BENCH, setCount: 1 }] });
    },
    width: 390,
  });
});

rule("picker: no blank page between the list and the form: the form slides in as one piece, its parts showing and still, and on the way back the list is in sight beside the leaving form", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const [win, doc] = [frame.contentWindow, frame.contentDocument];
    const rests = () => waitFor(() => $(root, ".sheet").getAnimations({ subtree: true }).length === 0 && doc.querySelector(".is-leaving") === null, "the sheet at rest");
    click(action(root, "choose-exercise"));
    await waitFor(() => action(root, "pick-exercise"), "the list");
    await rests();
    click(action(root, "add-custom"));
    const form = await waitFor(() => $(root, ".custom-form"), "the form");
    heldAt(form.getAnimations({ subtree: true }), 0);
    for (const part of form.querySelectorAll(".form-body > *")) ctx.assert.equal(win.getComputedStyle(part).opacity, "1", "every part shows from the first frame");
    ctx.assert.equal(form.querySelector(".form-body").getAnimations({ subtree: true }).length, 0, "nothing moves by itself inside it (Safari leaves a field's text behind)");
    for (const moving of form.getAnimations({ subtree: true })) moving.finish();
    await rests();
    click(action(root, "cancel-custom"));
    await waitFor(() => $(root, ".custom-form") === null, "the list again");
    ctx.assert.ok(action(root, "pick-exercise") !== null, "the rows are there at once");
    const picture = doc.querySelector(".is-leaving");
    if (isReduced(win)) ctx.assert.equal(picture, null);
    else {
      ctx.assert.ok(picture.querySelector(".custom-form") !== null, "the form leaves");
      ctx.assert.equal(win.getComputedStyle(picture.querySelector(".sheet-panel")).backgroundColor, "rgba(0, 0, 0, 0)", "what carries it hides nothing");
    }
    await rests();
  }, { width: 390 });
});

rule("history: a workout slides in over the list from the top of the page, and Back returns to the row it was opened from; the page that leaves is only a picture, and a quick Back leaves nothing behind", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const [win, doc] = [frame.contentWindow, frame.contentDocument];
    await goToTab(root, "history");
    await waitFor(() => region(root, "history-list"), "the list");
    win.scrollTo(0, 400);
    const from = win.scrollY;
    ctx.assert.ok(from > 300, "precondition: the list is scrolled");
    click(root.querySelectorAll('[data-action="open-workout"]')[8]);
    await waitFor(() => action(root, "back-to-history"), "the detail");
    ctx.assert.equal(win.scrollY, 0, "it opens at its top");
    const picture = doc.querySelector(".ghost-page");
    const byThemselves = () => $(root, ".view").getAnimations({ subtree: true }).map((a) => a.effect.target).filter((part) => !part.matches(".view")).map((part) => part.className);
    if (isReduced(win)) ctx.assert.equal(picture, null);
    else {
      ctx.assert.ok(!root.contains(picture) && picture.firstElementChild.inert && picture.querySelector("[data-action], [data-region], [id]") === null, "a picture only");
      ctx.assert.ok(picture.querySelectorAll("li").length < 20, "only the rows that were on the screen");
      ctx.assert.ok(doc.documentElement.scrollWidth <= doc.documentElement.clientWidth, "nothing to scroll to sideways");
      ctx.assert.deepEqual(byThemselves(), [], "the page slides in as one piece: no exercise fades or moves by itself");
    }
    click(workoutDots(root)); // at once, while it still slides
    click(action(root, "edit-workout"));
    await waitFor(() => $(root, '[data-field="past-reps"]'), "the editor");
    if (!isReduced(win)) ctx.assert.deepEqual(byThemselves(), [], "nothing moves or fades by itself inside the editor");
    await waitFor(() => noPictures(doc), "the editor at rest"); // a page is at least a screen tall while it slides
    await waitFor(() => doc.activeElement === field(root, "past-date"), "the focus on the date"); // it comes last, and scrolls to the field
    win.scrollTo(0, 9999);
    const bar = $(root, ".edit-bar").getBoundingClientRect();
    ctx.assert.ok(win.scrollY > 0 && Math.abs(bar.top) < 1.5, `Back and Save stay at the top (${bar.top})`);
    const place = win.scrollY;
    setValue(field(root, "past-name"), "Changed");
    click(action(root, "cancel-past-edit"));
    click(await waitFor(() => action(root, "keep-past-edit"), "the question"));
    await waitFor(() => doc.activeElement === action(root, "cancel-past-edit"), "the question closed");
    ctx.assert.ok(Math.abs(win.scrollY - place) < 150, `Keep editing keeps the place (${place}, ${win.scrollY})`);
    setValue(field(root, "past-name"), "");
    click(action(root, "cancel-past-edit"));
    click(await waitFor(() => action(root, "back-to-history"), "the detail again"));
    await waitFor(() => region(root, "history-list"), "the list again");
    ctx.assert.equal(win.scrollY, from, "where it was");
    await waitFor(() => noPictures(doc), "nothing left");
    ctx.assert.equal(root.querySelectorAll("#view > *").length, 1);
  }, { prepare: finishedWorkouts(Array.from({ length: 25 }, () => [["5", "100"]])), width: 390, height: 420 });
});

rule("history detail: the delete question is in sight (on a sheet, from the three dots), also on a short screen", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await openWorkout(root, 0);
    await waitFor(() => $(root, "#view").getAnimations().length === 0, "the page at rest"); // the backup reminder makes room for itself first
    click(await workoutMenu(root, "delete-workout"));
    const question = await waitFor(() => region(root, "confirm-delete"), "the question");
    await waitFor(() => { const box = question.getBoundingClientRect(); return box.top >= 0 && box.bottom <= frame.contentWindow.innerHeight; }, "the question in sight");
  }, { prepare: finishedWorkouts([[["5", "100"], ["3", "110"]]]), width: 390, height: 360 });
});

rule("tabs: the old tab leaves as a picture and the new one comes in from its side; the picture goes, and each tab keeps its place", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const [win, doc] = [frame.contentWindow, frame.contentDocument];
    const at = async (id, side) => {
      await waitFor(() => noPictures(doc) && doc.getAnimations().length === 0, "at rest");
      await goToTab(root, id);
      const page = $(root, "#view > section.view");
      ctx.assert.equal(page.dataset.from, side, `${id}: from the ${side}`);
      ctx.assert.deepEqual(page.getAnimations().map((one) => one.animationName), isReduced(win) ? [] : [`from-${side}`]);
      if (isReduced(win)) ctx.assert.ok(noPictures(doc), "no picture with reduced motion");
      await waitFor(() => noPictures(doc), "the picture to go");
    };
    await at("history", "right");
    doc.scrollingElement.scrollTop = 120;
    const place = doc.scrollingElement.scrollTop;
    ctx.assert.ok(place > 0, "the list is longer than the screen");
    await at("settings", "right");
    ctx.assert.equal(doc.scrollingElement.scrollTop, 0, "another tab starts at its own place");
    await at("history", "left");
    ctx.assert.equal(doc.scrollingElement.scrollTop, place, "and the list is where it was left");
  }, { prepare: finishedWorkouts(Array.from({ length: 14 }, () => [["5", "100"]])), width: 390, height: 500 });
});

rule("in place: an error message makes room for itself: what is under it starts where it was, and ends under it", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const [win, doc] = [frame.contentWindow, frame.contentDocument];
    await openWorkout(root, 0);
    await waitFor(() => noPictures(doc) && doc.getAnimations().length === 0, "at rest");
    click(await workoutMenu(root, "save-template"));
    const save = await waitFor(() => action(root, "confirm-save-template"), "the form");
    await waitFor(() => noPictures(doc) && $(root, ".view").getAnimations({ subtree: true }).length === 0, "at rest again");
    const top = () => save.getBoundingClientRect().top;
    const was = top();
    click(save);
    const error = await waitFor(() => [...root.querySelectorAll(".error")].find((one) => !one.hidden), "the message");
    if (!isReduced(win)) {
      const moving = $(root, ".view").getAnimations({ subtree: true });
      ctx.assert.ok(moving.length >= 2, "it fades in and the buttons slide");
      heldAt(moving, 0);
      ctx.assert.ok(Math.abs(top() - was) < 1.5, "the button starts where it was");
      for (const one of moving) one.finish();
    }
    ctx.assert.ok(top() >= error.getBoundingClientRect().bottom, "the button ends under the message");
  }, { prepare: finishedWorkouts([[["5", "100"]]]), width: 390, height: 700 });
});

rule("in place: what is under a card or a section that opens or closes starts where it was, solid, and nothing is left after; a closed section stays closed to the keyboard", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const [win, doc] = [frame.contentWindow, frame.contentDocument];
    const step = async (what, act, below, down) => {
      await waitFor(() => noPictures(doc) && $(root, ".view").getAnimations({ subtree: true }).length === 0, "at rest");
      const was = below().getBoundingClientRect().top;
      act();
      const moving = $(root, ".view").getAnimations({ subtree: true });
      if (isReduced(win)) ctx.assert.ok(noPictures(doc), `${what}: at once`);
      else {
        heldAt(moving, 0);
        ctx.assert.ok(Math.abs(below().getBoundingClientRect().top - was) < 1.5, `${what}: it starts where it was`);
        ctx.assert.equal(win.getComputedStyle(below()).backgroundColor, "rgb(11, 11, 12)", `${what}: solid`);
        for (const one of moving) one.play();
      }
      await waitFor(() => noPictures(doc), `${what}: nothing left`);
      const now = below().getBoundingClientRect().top;
      ctx.assert.ok(down ? now > was + 10 : now < was - 10, `${what}: from ${was} to ${now}`);
    };
    await openWorkout(root, 0);
    const cards = [...root.querySelectorAll(".entry-card")];
    ctx.assert.equal(cards.length, 2);
    for (const card of cards) ctx.assert.ok(card.querySelector(".sets li").getBoundingClientRect().height > 0, "a workout's sets show without opening anything");
    await goToTab(root, "settings");
    const section = () => region(root, "hidden-exercises").querySelector("details");
    const heading = () => region(root, "settings-about"); // the group under it: Hidden exercises is the last row of Your data (0.123)
    await waitFor(heading, "Settings");
    await step("a section opens", () => click(section().querySelector("summary")), heading, true);
    ctx.assert.equal(section().open, true);
    await step("a section closes", () => click(section().querySelector("summary")), heading, false);
    ctx.assert.equal(section().open, false);
  }, {
    prepare: async (store) => {
      const logger = createLogger(store);
      for (const exerciseId of [BENCH, SQUAT_BLOCK]) await logger.logSet({ exerciseId, reps: "5", weight: "100", weightUnit: "kg" });
      await logger.finishWorkout();
    },
    width: 390, height: 900,
  });
});

rule("in place: a section tapped again while it opens carries on from the size it has, and is left whole, closed and out of the keyboard's reach", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "settings");
    const section = await waitFor(() => region(root, "hidden-exercises"), "Settings");
    const details = section.querySelector("details");
    const body = section.querySelector(".fold-body");
    const tap = () => click(details.querySelector("summary"));
    const tall = () => section.getBoundingClientRect().height;
    const moving = () => [section, body].flatMap((part) => part.getAnimations());
    const closed = tall();
    tap();
    if (!isReduced(frame.contentWindow)) {
      heldAt(moving(), 90);
      const half = tall();
      ctx.assert.ok(half > closed + 5, `on its way: ${closed} to ${half}`);
      tap();
      heldAt(moving(), 0);
      ctx.assert.ok(Math.abs(tall() - half) < 1.5, `from where it was: ${half}, not ${tall()}`);
      for (const one of moving()) one.play();
    } else tap();
    await waitFor(() => noPictures(frame.contentDocument) && moving().length === 0, "at rest");
    ctx.assert.ok(Math.abs(tall() - closed) < 1.5, "closed again");
    ctx.assert.equal(details.open, false);
    ctx.assert.equal(body.parentElement, details, "what it holds is back inside");
    ctx.assert.equal(body.inert, false);
    tap();
    await waitFor(() => moving().length === 0, "open");
    ctx.assert.ok(tall() > closed + 20 && body.checkVisibility(), "and it still opens");
  }, { width: 390 });
});

rule("new tab: two sets deleted one right after the other both go, neither comes back into sight, and no other set is touched", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await pickExercise(root, "bench", BENCH);
    const rows = () => [...root.querySelectorAll(".set-row[data-set-id]")];
    for (let count = rows().length; count < 4; count += 1) {
      click(action(root, "add-set"));
      await waitFor(() => rows().length === count + 1, "a set more");
    }
    const ids = rows().map((row) => row.dataset.setId);
    const gone = [ids[1], ids[2]];
    const seen = [];
    let from = 0; // once a set is told to go, every drawing after that is looked at
    const watch = new frame.contentWindow.MutationObserver(() => {
      for (const row of rows()) if (gone.slice(0, from).includes(row.dataset.setId) && !row.classList.contains("is-going")) seen.push(row.dataset.setId);
    });
    watch.observe(root, { childList: true, subtree: true });
    for (const id of gone) {
      click(root.querySelector(`.set-row[data-set-id="${id}"] [data-action="delete-set"]`));
      from += 1;
      await new Promise((done) => { setTimeout(done, 100); });
    }
    await waitFor(() => rows().length === 2, "both gone");
    watch.disconnect();
    ctx.assert.deepEqual(seen, [], "on their way out they stay out");
    ctx.assert.deepEqual(rows().map((row) => row.dataset.setId), [ids[0], ids[3]]);
    ctx.assert.equal(frame.contentDocument.querySelectorAll(".set-row.is-slid[data-set-id]").length, 0);
  }, { width: 390 });
});

rule("settings: the kg/lb knob rests on the stored unit and slides there across the redraw; with reduced motion it is there at once", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "settings");
    const unit = (name) => $(root, `[data-action="set-unit"][data-unit="${name}"]`);
    await waitFor(() => unit("kg"), "the units");
    const knob = () => $(root, '[data-knob="unit"] > .knob');
    const isUnder = (name) => Math.abs(knob().getBoundingClientRect().left - unit(name).getBoundingClientRect().left) < 1.5;
    const other = unit("kg").getAttribute("aria-pressed") === "true" ? "lb" : "kg";
    const was = other === "kg" ? "lb" : "kg";
    ctx.assert.ok(isUnder(was), "it starts on the stored unit");
    click(unit(other));
    await waitFor(() => unit(other)?.getAttribute("aria-pressed") === "true", "the other unit");
    ctx.assert.equal(knob().getAnimations().length > 0, !isReduced(frame.contentWindow));
    await waitFor(() => isUnder(other), "the knob under it");
  }, { width: 390 });
});

rule("ui: Escape closes the New tab's exercise menu, from its Close button or from an item, with focus back on the three dots", async (ctx) => {
  await withApp(ctx, async ({ root, app }) => {
    await twoExercises(root, app);
    const dots = () => squatControl(root, "exercise-menu");
    for (const from of ["close-sheet", "reorder-exercises"]) {
      dots().focus();
      await exerciseMenu(root, SQUAT_BLOCK);
      ctx.assert.equal(focusedAction(), "close-sheet", "focus in the menu");
      ctx.assert.ok($(root, "#view").inert, "the page behind is out of reach");
      keyOn(action(root, from), "Escape");
      await waitFor(() => region(root, "exercise-menu") === null && document.activeElement === dots(), "the menu closed, focus on its button");
      ctx.assert.equal($(root, "#view").inert, false);
    }
  });
});

rule("ui: moves made faster than they are drawn all count, focus stays in the sheet, and closing it gives focus back to the three dots", async (ctx) => {
  await withApp(ctx, async ({ root, services, app }) => {
    await twoExercises(root, app);
    const inputs = await services.backup.getReminderInputs();
    const menuRender = holdFirstCall(services.backup, "getReminderInputs", inputs);
    const order = () => [...root.querySelectorAll(".entry[data-exercise-id]")].map((entry) => entry.dataset.exerciseId);
    const press = (key) => keyOn(root.querySelector(`.sheet-drag[data-id="${SQUAT_BLOCK}"]`), key);
    try {
      squatControl(root, "exercise-menu").focus();
      await exerciseMenu(root, SQUAT_BLOCK, "reorder-exercises");
      root.querySelector(`.sheet-drag[data-id="${SQUAT_BLOCK}"]`).focus();
      press("ArrowUp"); // this move's render draws, then waits for the reminder
      press("ArrowDown");
      press("ArrowUp");
      menuRender.release();
      await waitFor(() => order()[0] === SQUAT_BLOCK, "squat to move up");
      await nap(100);
      await app.idle();
      ctx.assert.deepEqual(order(), [SQUAT_BLOCK, BENCH], "the last move is what counts");
      ctx.assert.equal(document.activeElement.dataset.id, SQUAT_BLOCK, "focus on the row that was moved");
      click(action(root, "done-reordering"));
      await waitFor(() => region(root, "exercise-order") === null, "the sheet to close");
      ctx.assert.equal(document.activeElement, squatControl(root, "exercise-menu"));
    } finally {
      menuRender.release(); // a failed wait must not leave a render hanging
    }
  });
});

rule("ui: a focus request is passed on from a render that a newer render replaced", async (ctx) => {
  await withApp(ctx, async ({ root, services, app }) => {
    await benchOneSet(root);
    await openFinishQuestion(root);
    await app.idle();
    const readingSession = holdFirstCall(services.logger, "getSession"); // render A, started by Keep logging, waits here
    const readingReminder = holdFirstCall(services.backup, "getReminderInputs"); // render B waits here, after drawing
    try {
      click(action(root, "keep-logging")); // sets the focus request
      await waitFor(() => readingSession.held, "render A to wait");
      ctx.assert.equal(app.state.focus, null); // A took the request when it started
      const renderB = app.render(); // B starts with no request of its own
      await waitFor(() => readingReminder.held, "render B to draw and wait for the reminder");
      readingSession.release(); // A finishes, finds B has taken over, hands the request on
      await waitFor(() => app.state.focus !== null, "render A to hand the request on");
      readingReminder.release();
      await renderB;
      await app.idle();
      ctx.assert.equal(focusedAction(), "finish");
      ctx.assert.equal(app.state.focus, null);
    } finally {
      readingSession.release(); // a failed wait must not leave a render hanging
      readingReminder.release();
    }
  });
});

rule("ui: a focus request is dropped, not left for later, when the newer render has already finished", async (ctx) => {
  await withApp(ctx, async ({ root, services, app }) => {
    await twoExercises(root, app);
    const readingSession = holdFirstCall(services.logger, "getSession"); // render A waits here
    try {
      app.state.focus = '[data-action="exercise-menu"]';
      const renderA = app.render();
      await waitFor(() => readingSession.held, "render A to wait");
      await app.render(); // render B starts and finishes
      readingSession.release();
      await renderA;
      ctx.assert.equal(app.state.focus, null);
    } finally {
      readingSession.release(); // a failed wait must not leave a render hanging
    }
  });
});

rule("ui: a render does not take a focus request made after one was handed back to it", async (ctx) => {
  await withApp(ctx, async ({ root, services, app }) => {
    await twoExercises(root, app);
    const readingSession = holdFirstCall(services.logger, "getSession"); // render A waits here
    const readingReminder = holdFirstCall(services.backup, "getReminderInputs"); // render B waits here, after drawing
    try {
      app.state.focus = '[data-action="exercise-menu"]';
      const renderA = app.render();
      await waitFor(() => readingSession.held, "render A to wait");
      const renderB = app.render();
      await waitFor(() => readingReminder.held, "render B to draw and wait for the reminder");
      readingSession.release();
      await renderA; // hands its request back
      app.state.focus = '[data-action="add-set"]'; // a later request, for a render not started yet
      readingReminder.release();
      await renderB;
      ctx.assert.equal(app.state.focus, '[data-action="add-set"]');
      ctx.assert.ok(focusedAction() !== "add-set", "the render in flight must not have used it");
    } finally {
      readingSession.release(); // a failed wait must not leave a render hanging
      readingReminder.release();
    }
  });
});

// ---- motion: a panel fades in when it opens, and a redraw with it still open does not replay the fade ----

rule("motion: opening a question starts its way up, and a redraw with the question still open starts none", async (ctx) => {
  await withApp(ctx, async ({ root, app }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(action(root, "add-set"));
    await waitFor(() => lastPlanned(root), "the new row");
    click(action(root, "finish")); // an unchecked set is left, so it asks first
    const opened = await waitFor(() => region(root, "confirm-finish"), "the confirmation");
    // Positive control: with the real stylesheet loaded, the new sheet is sliding up. If the CSS stops
    // matching, this fails instead of the next check passing for nothing. A browser set to reduce motion
    // (this desktop's Chrome is) shows no motion at all, so there the control is the opposite: still none.
    // In every mode (the mark is set by the code whatever the motion setting): the new panel is marked, a redrawn one is not.
    ctx.assert.equal(opened.dataset.anim, "in", "the opened confirm should be marked data-anim=in");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ctx.assert.deepEqual(opened.getAnimations({ subtree: true }).map((a) => a.animationName).sort(), reduced ? [] : ["backdrop-in", "sheet-up"], "the opened question should slide up over a page that dims (and not at all under reduced motion)");
    await app.render(); // a redraw nobody asked for, with the confirm still open
    const redrawn = region(root, "confirm-finish");
    ctx.assert.ok(redrawn !== opened && !opened.isConnected, "the redraw built a new element");
    ctx.assert.equal(redrawn.dataset.anim, undefined, "a redrawn confirm must not be marked");
    ctx.assert.equal(redrawn.getAnimations({ subtree: true }).length, 0, "a redraw must not replay it");
  }, { width: 320 });
});

rule("motion: a deleted set slides off its red Delete before it goes, and is gone at once with reduced motion", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(action(root, "add-set"));
    const row = await waitFor(() => lastPlanned(root), "the new row");
    const del = row.querySelector('[data-action="delete-set"]');
    ctx.assert.ok(del !== null && del.classList.contains("set-delete"));
    const front = row.querySelector(".set-main");
    await waitFor(() => row.getAnimations({ subtree: true }).length === 0, "the new row at rest");
    click(del);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const slides = front.getAnimations().filter((a) => a.id !== "hold" && a.effect.getKeyframes().some((k) => /translateX/.test(k.transform ?? "")));
    ctx.assert.equal(slides.length, reduced ? 0 : 1);
    if (!reduced) ctx.assert.equal(plannedRows(root).length, 1, "still there while it slides");
    await waitFor(() => plannedRows(root).length === 0, "the row gone");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
  }, { width: 320 });
});

rule("motion: a new set row slides in over the shared motion length once, and a redraw starts no slide", async (ctx) => {
  await withApp(ctx, async ({ root, frame, app }) => {
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    click(await waitFor(() => action(root, "add-set"), "the Add set button"));
    const row = await waitFor(() => lastPlanned(root), "the new row");
    ctx.assert.equal(row.dataset.anim, "add"); // in every mode
    const slides = row.getAnimations().filter((a) => a.animationName === "row-in");
    if (reduced) {
      ctx.assert.equal(row.getAnimations().length, 0, "no animation under reduced motion");
    } else {
      ctx.assert.equal(slides.length, 1, "the new row should slide in");
      ctx.assert.equal(slides[0].effect.getTiming().duration, 200, "the slide uses --motion");
      await Promise.allSettled(slides.map((a) => a.finished));
      ctx.assert.equal(frame.contentWindow.getComputedStyle(row).opacity, "1", "the row is fully shown afterwards");
    }
    await app.render();
    const redrawn = lastPlanned(root);
    ctx.assert.equal(redrawn.dataset.anim, undefined, "a redrawn row must not be marked");
    ctx.assert.equal(redrawn.getAnimations().length, 0, "a redraw must not replay the slide");
  }, { width: 375 });
});

// ---- motion, stage 3: every animated element has a duration above 0 when motion is allowed and exactly 0 when it is
// reduced, and nothing waits for it. The suite is run once in each mode (Chrome's prefers-reduced-motion emulation). ----

// The longest animation or transition length of an element, in seconds.
const motionSeconds = (win, element, pseudo) => {
  const style = win.getComputedStyle(element, pseudo);
  return Math.max(0, ...[style.animationDuration, style.transitionDuration].flatMap((value) => value.split(",").map(parseFloat)));
};

// Polls for an element and measures it the moment it is found (a mark such as data-anim is only on the first drawing).
const motionCatch = (win, find, what) => waitFor(() => {
  const element = find();
  return element ? { element, seconds: motionSeconds(win, element), running: element.getAnimations().some((a) => a.playState === "running") } : null;
}, what);

// The mark (data-anim) is only on the first drawing of an element and a redraw can come at any moment, so for the
// panels the test checks that the code gave the element its data-enter key, then sets the mark itself and measures
// what the stylesheet does with it.
function motionProbe(win, element, what) {
  if (!element || !element.dataset.enter) throw new Error(`${what} has no data-enter key, so the code would never mark it`);
  element.dataset.anim = "in";
  return { element, seconds: motionSeconds(win, element) };
}

function expectMotion(win, caught, what, wanted = caught.seconds, most = 0.25) {
  const allowed = win.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  if (allowed ? !(wanted > 0 && wanted <= most) : wanted !== 0) throw new Error(`${what}: duration ${wanted}s, but motion is ${allowed ? `allowed (want 0 to ${most} s)` : "reduced (want exactly 0)"}`);
  if (!allowed && caught.element.getAnimations().length !== 0) throw new Error(`${what}: an animation runs under reduced motion`);
}

rule("motion (stage 3): the warm-up swap and the set check are animated when motion is allowed, 0 when reduced, and the new state is on screen while the animation still runs", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const win = frame.contentWindow;
    await pickExercise(root, "bench", BENCH);
    click($(root, '[data-action="toggle-warmup"]'));
    const on = await motionCatch(win, () => $(root, '[data-action="toggle-warmup"][aria-pressed="true"][data-anim="warmup"]'), "the W (aria-pressed true) with its mark");
    ctx.assert.equal(on.element.textContent, "W");
    expectMotion(win, on, "warm-up on");
    click(on.element);
    const off = await motionCatch(win, () => $(root, '[data-action="toggle-warmup"][aria-pressed="false"][data-anim="warmup"]'), "the number back (aria-pressed false) with its mark");
    ctx.assert.equal(off.element.textContent, "1");
    expectMotion(win, off, "warm-up off");
    if (win.matchMedia("(prefers-reduced-motion: no-preference)").matches) ctx.assert.ok(on.running && off.running); // seen while the swap was still playing: nothing waited for it
    await submitSet(root, "8", "100", "kg");
    const check = await motionCatch(win, () => $(root, 'li.set-row[data-kind="logged"] .check-toggle[aria-pressed="true"][data-anim="check"]'), "the checked set's check with its mark");
    expectMotion(win, check, "check button");
    expectMotion(win, check, "check disc", motionSeconds(win, check.element, "::after"));
  }, { width: 375 });
});

rule("motion (stage 3): the picker menu, the exercise form and the Body diagram are animated when motion is allowed, 0 when reduced; focus still lands in the name field", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const win = frame.contentWindow;
    await goToTab(root, "body");
    expectMotion(win, await motionCatch(win, () => diagram(root)?.querySelector("g.muscle .shape"), "a muscle shape"), "body diagram fill");
    await goToTab(root, "log");
    await openMenu(root, PRESS.id);
    expectMotion(win, motionProbe(win, $(root, ".pick-list .menu"), "the picker menu"), "picker menu");
    click($(root, '[data-action="edit-custom"]'));
    const form = await waitFor(() => $(root, ".custom-form"), "the edit form");
    const pane = motionProbe(win, form, "the edit form"); // a whole page slides in: longer than a panel
    expectMotion(win, pane, "edit form", pane.seconds, 0.34);
    await waitFor(() => root.ownerDocument.activeElement === field(root, "custom-name"), "focus in the name field");
    click(action(root, "cancel-edit-custom"));
    // Closing the form draws the picker again, and the picker reads its list on its own (not tracked by app.idle).
    // Wait for the rows so that read is finished before the app is torn down and the next test deletes the database.
    await waitFor(() => !$(root, ".custom-form") && pickRows(root).length > 0 && $(root, '[data-region="exercise-list"][data-state="ready"]'), "the form to close and the picker rows to come back, fresh read finished");
  }, { prepare: pressWorkout(undefined), width: 375 });
});

rule("motion (stage 3): the History detail, its Records line and a PR label fade in when motion is allowed, 0 when reduced", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const win = frame.contentWindow;
    await openWorkout(root, 1); // 5 x 100 kg, a record
    expectMotion(win, motionProbe(win, $(root, ".entry"), "an exercise card"), "history detail");
    expectMotion(win, motionProbe(win, region(root, "records"), "the Records line"), "records line");
    expectMotion(win, motionProbe(win, region(root, "pr"), "the PR label"), "PR label");
    ctx.assert.ok(region(root, "pr").textContent.includes("personal record")); // in the DOM at once
  }, { prepare: async (store) => { await store.setPreferredUnit("kg"); await finishedWorkouts([[["5", "100"]], [["5", "90"]]])(store); }, width: 375 });
});

// ---- the Backup section inside Settings (step 1a: the Backup tab still exists) ----

rule("settings: the Backup section sits below the Weight unit card; there is no Backup tab", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "settings");
    await waitFor(() => action(root, "persist"), "the Backup section");
    ctx.assert.equal(root.querySelectorAll('[data-action="set-unit"]').length, 2);
    for (const name of ["download-export", "check-import", "persist"]) ctx.assert.ok(action(root, name), name);
    ctx.assert.ok(region(root, "export-warning"));
    const unitCard = $(root, '#view .card[aria-label="Weight unit"]');
    const heading = region(root, "backup-heading");
    ctx.assert.ok(unitCard && heading);
    ctx.assert.equal(heading.textContent, "Back up");
    ctx.assert.ok(unitCard.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING, "the heading follows the Weight unit card");
    ctx.assert.ok(heading.compareDocumentPosition(action(root, "download-export")) & Node.DOCUMENT_POSITION_FOLLOWING, "the export button follows the heading");
    ctx.assert.equal($(root, '[data-action="tab"][data-tab="backup"]'), null, "there is no Backup tab any more");
  });
});

// ---- the Strong import (a page of Settings) ----

// Inline, not fetched: the test page's policy (connect-src 'none') blocks fetch. One workout, one set per name:
// a rule-a match (Barbell Overhead Press), a rule-b match (Bench Press (Barbell)), an alias whose target is a seed,
// a name with table muscles only, and a name with no suggestion at all.
const STRONG_CSV = [
  "Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,RPE",
  '2025-02-01 09:00:00,"Strong test",30m,"Barbell Overhead Press",1,95.0,5.0,0,0.0,',
  '2025-02-01 09:00:00,"Strong test",30m,"Bench Press (Barbell)",1,135.0,5.0,0,0.0,',
  '2025-02-01 09:00:00,"Strong test",30m,"Triceps Pushdown (Cable - Straight Bar)",1,50.0,10.0,0,0.0,',
  '2025-02-01 09:00:00,"Strong test",30m,"Hip Abductor (Machine)",1,90.0,12.0,0,0.0,',
  '2025-02-01 09:00:00,"Strong test",30m,"Zzz Unknown Thing",1,20.0,8.0,0,0.0,8',
].join("\n");

async function openStrong(root) {
  await goToTab(root, "settings");
  click(await waitFor(() => action(root, "open-strong"), "the Import from Strong row"));
  await waitFor(() => region(root, "strong-title"), "the import page");
}
// Hands the file to the page's own field, as the phone's file chooser does, and waits for the review or a refusal.
async function pickStrongFile(root, text = STRONG_CSV) {
  const input = await waitFor(() => field(root, "strong-file"), "the Strong file input");
  const files = new DataTransfer();
  files.items.add(new File([text], "strong.csv", { type: "text/csv" }));
  input.files = files.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await waitFor(() => !input.isConnected && (region(root, "strong-error") || !/^Import/.test(region(root, "strong-title")?.textContent ?? "Import")), "the file to be read");
}
const strongName = (root, name) => $(root, `[data-action="strong-name"][data-field="${CSS.escape(nameKey(name))}"]`);
const openStrongSheet = (root, name = "strong-pick") => waitFor(() => $(root, `[data-region="${name}"]:not(.is-leaving)`), `the sheet ${name}`);
const noStrongSheet = (root) => waitFor(() => $(root, ".sheet:not(.is-leaving)") === null, "the sheet to close");
const strongUnit = (root, unit) => $(root, `[data-action="strong-unit"][data-unit="${unit}"]`);
const importButton = (root) => action(root, "strong-import");

async function chooseStrongUnit(root, unit = "lb") {
  click(strongUnit(root, unit));
  await waitFor(() => strongUnit(root, unit).getAttribute("aria-pressed") === "true", unit);
}
// The one name with no suggestion becomes an exercise of the user's own that works the biceps.
async function chooseMuscles(root) {
  click(strongName(root, "Zzz Unknown Thing"));
  await openStrongSheet(root);
  click(action(root, "strong-own"));
  const sheet = await openStrongSheet(root, "strong-muscles");
  click(sheet.querySelector('input[value="biceps"]'));
  click(action(root, "strong-muscles-done"));
  await noStrongSheet(root);
}
async function readyStrong(root, text = STRONG_CSV) {
  await openStrong(root);
  await pickStrongFile(root, text);
  await chooseMuscles(root);
  await chooseStrongUnit(root);
  await waitFor(() => importButton(root).disabled === false, "Import to be ready");
}

const STRONG_NOW = new Date("2026-01-01T00:00:00.000Z");
const exportText = (services) => services.backup.exportToText({ now: STRONG_NOW });
const exportData = async (services) => JSON.parse(await exportText(services)).data;
const sizes = (data) => Object.fromEntries(["exercises", "workouts", "entries", "sets"].map((name) => [name, data[name].length]));

rule("strong import: a page of its own in Settings, apart from Backup's replace-everything import; Back returns to Settings", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "settings");
    const row = await waitFor(() => region(root, "strong-row"), "the row");
    ctx.assert.ok(region(root, "backup-heading").compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING, "below Backup");
    await openStrong(root);
    for (const css of ['[data-field="confirm-replace"]', '[data-action="confirm-import"]', '[data-action="check-import"]', '[data-field="import-file"]']) {
      ctx.assert.equal($(root, css), null, css);
    }
    ctx.assert.ok(/added to what you already have here/.test($(root, "#view").textContent));
    ctx.assert.equal(importButton(root), null, "no Import before a file was read");
    click(action(root, "strong-back"));
    await waitFor(() => action(root, "check-import"), "Settings again");
  });
});

rule("strong import: no weight unit is chosen for you, and nothing can run until one is", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openStrong(root);
    await pickStrongFile(root);
    await chooseMuscles(root);
    ctx.assert.equal($(root, '[data-action="strong-unit"][aria-pressed="true"]'), null);
    ctx.assert.ok(importButton(root).disabled);
    ctx.assert.equal(importButton(root).textContent, "Choose lb or kg first");
    await chooseStrongUnit(root, "kg");
    ctx.assert.equal(region(root, "strong-heaviest").textContent, "Your heaviest Barbell Overhead Press comes in as 95 kg. Right?");
    ctx.assert.equal(importButton(root).disabled, false);
  });
});

rule("strong import: known names start on their exercise, the rest on one of your own, and a name without muscles must be chosen", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openStrong(root);
    await pickStrongFile(root);
    await chooseStrongUnit(root);
    ctx.assert.deepEqual([...root.querySelectorAll('[data-region="strong-names"] [data-action="strong-name"]')].map((el) => el.querySelector("strong").textContent), ["Zzz Unknown Thing", "Hip Abductor (Machine)"], "only these ask for a look");
    ctx.assert.ok(/your own exercise, needs its muscles.*Choose/.test(strongName(root, "Zzz Unknown Thing").textContent));
    ctx.assert.ok(/your own exercise \(Abductors\).*Check/.test(strongName(root, "Hip Abductor (Machine)").textContent));
    ctx.assert.ok(importButton(root).disabled);
    ctx.assert.equal(importButton(root).textContent, "1 exercise needs a choice");
    click(action(root, "strong-matched"));
    const sheet = await openStrongSheet(root, "strong-matched");
    ctx.assert.deepEqual([...sheet.querySelectorAll("small")].map((el) => el.textContent), ["1 set → Barbell Overhead Press", "1 set → Barbell Bench Press", "1 set → Triceps Pushdown"]);
  });
});

rule("strong import: nothing is written before Import, it writes what the page said, and the same file again adds nothing", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    const before = await exportData(services);
    await readyStrong(root);
    ctx.assert.equal(region(root, "strong-facts").querySelector(".strong-facts").textContent, "1workout5sets0notes");
    ctx.assert.equal(importButton(root).textContent, "Import 1 workout");
    ctx.assert.deepEqual(await exportData(services), before, "nothing written before Import");
    click(importButton(root));
    const written = await waitFor(() => region(root, "strong-written"), "the result");
    ctx.assert.ok(written.textContent.startsWith("5 sets and 2 exercises of your own."), written.textContent);
    const after = await exportData(services);
    ctx.assert.deepEqual(sizes(after), { exercises: before.exercises.length + 2, workouts: before.workouts.length + 1, entries: before.entries.length + 5, sets: before.sets.length + 5 });
    ctx.assert.deepEqual(after.exercises.filter((e) => before.exercises.some((b) => b.id === e.id)), before.exercises, "the stored exercises are unchanged");
    const rated = after.sets.filter((set) => set.rpe !== undefined);
    ctx.assert.deepEqual(rated.map((set) => [set.weightValue, set.rpe, set.rir]), [[20, 8, 2]]);

    const exported = await exportText(services);
    click(action(root, "strong-back"));
    await openStrong(root);
    await pickStrongFile(root);
    ctx.assert.equal(region(root, "strong-title").textContent, "Already imported");
    ctx.assert.equal(importButton(root), null, "nothing to import");
    ctx.assert.equal(await exportText(services), exported);
  });
});

rule("strong import: two quick taps on Import write once", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    const before = (await exportData(services)).workouts.length;
    await readyStrong(root);
    const twice = importButton(root);
    click(twice);
    click(twice);
    await waitFor(() => region(root, "strong-written"), "the result");
    ctx.assert.equal(region(root, "strong-error"), null);
    ctx.assert.equal((await exportData(services)).workouts.length, before + 1);
  });
});

rule("strong import: an id that is already stored (real IndexedDB) shows the error and leaves the export byte-identical", async (ctx) => {
  const workoutId = await strongWorkoutId("2025-02-01 09:00:00", "Strong test");
  await withApp(ctx, async ({ root, services }) => {
    await readyStrong(root);
    const before = await exportText(services);
    click(importButton(root));
    const error = await waitFor(() => region(root, "strong-error"), "the error");
    ctx.assert.ok(/^Nothing was added\..*same id already exists/.test(error.textContent), error.textContent);
    ctx.assert.equal(region(root, "strong-written"), null);
    ctx.assert.equal(await exportText(services), before);
  }, {
    // An entry with the id the plan gives the workout's first entry; the page reads only workout ids, so it is unseen.
    prepare: (store) => store.saveWorkoutWithDetails(
      { id: "w-clash", startedAt: "2024-12-01T10:00:00.000Z", endedAt: "2024-12-01T11:00:00.000Z" },
      [{ id: `${workoutId}-e0`, workoutId: "w-clash", exerciseId: BENCH, order: 0 }],
      [{ id: "s-clash", entryId: `${workoutId}-e0`, order: 0, reps: 5, weightValue: 50, weightUnit: "kg", completedAt: "2024-12-01T10:30:00.000Z" }],
    ),
  });
});

rule("strong import: something stored since the page was drawn stops the import, and the page shows the new state", async (ctx) => {
  const workoutId = await strongWorkoutId("2025-02-01 09:00:00", "Strong test");
  await withApp(ctx, async ({ root, store, services }) => {
    await readyStrong(root);
    // Meanwhile (another tab) the same workout is stored.
    await store.saveWorkoutWithDetails(
      { id: workoutId, startedAt: "2024-12-01T10:00:00.000Z", endedAt: "2024-12-01T11:00:00.000Z" },
      [{ id: "e-other", workoutId, exerciseId: BENCH, order: 0 }],
      [{ id: "s-other", entryId: "e-other", order: 0, reps: 5, weightValue: 50, weightUnit: "kg", completedAt: "2024-12-01T10:30:00.000Z" }],
    );
    const before = await exportText(services);
    click(importButton(root));
    const error = await waitFor(() => region(root, "strong-error"), "the refusal");
    ctx.assert.ok(/^Nothing was added: something stored here changed/.test(error.textContent), error.textContent);
    ctx.assert.equal(region(root, "strong-title").textContent, "Already imported");
    ctx.assert.equal(await exportText(services), before);
  });
});

rule("strong import: Back keeps the choices; another file starts them again", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await readyStrong(root);
    click(action(root, "strong-back"));
    await openStrong(root);
    ctx.assert.equal(importButton(root).disabled, false, "the choices are still there");
    await pickStrongFile(root, STRONG_CSV_TWO);
    ctx.assert.equal($(root, '[data-action="strong-unit"][aria-pressed="true"]'), null);
    ctx.assert.ok(importButton(root).disabled);
    ctx.assert.ok(/needs its muscles/.test(strongName(root, "Zzz Unknown Thing").textContent));
  });
});

rule("strong import: a file with a different header is refused as a whole; a row it can't store is listed and left out", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    const before = await exportText(services);
    await openStrong(root);
    await pickStrongFile(root, STRONG_CSV.replace("Workout Name", "Routine"));
    ctx.assert.ok(region(root, "strong-error").textContent.startsWith("This file can't be imported. The header is not the 10 Strong columns (Date, Workout Name,"));
    ctx.assert.equal(region(root, "strong-names"), null);
    ctx.assert.equal(await exportText(services), before);
    await pickStrongFile(root, STRONG_CSV.replace("5.0,0,0.0", "5.0,3,0.0"));
    await chooseMuscles(root);
    await chooseStrongUnit(root);
    ctx.assert.ok(/^1 row will be left out/.test(region(root, "strong-skipped").textContent));
    click(action(root, "strong-skipped"));
    const sheet = await openStrongSheet(root, "strong-skipped-sheet");
    ctx.assert.ok(/Barbell Overhead Press.*2025-02-01, line 2: it has a distance/.test(sheet.textContent), sheet.textContent);
    click(sheet.querySelector('[data-action="close-sheet"]'));
    await noStrongSheet(root);
    click(importButton(root));
    await waitFor(() => region(root, "strong-written"), "the result");
    ctx.assert.ok(/^4 sets/.test(region(root, "strong-written").textContent));
    ctx.assert.ok(/^1 row was left out/.test(region(root, "strong-skipped").textContent));
    ctx.assert.equal((await exportData(services)).sets.length, JSON.parse(before).data.sets.length + 4);
  });
});

rule("strong import: a match can be changed to another exercise and a name left out, and Import writes it so", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    await readyStrong(root);
    click(action(root, "strong-matched"));
    const sheet = await openStrongSheet(root, "strong-matched");
    click(strongName(sheet, "Triceps Pushdown (Cable - Straight Bar)"));
    await openStrongSheet(root);
    click(action(root, "strong-search"));
    const search = await waitFor(() => field(root, "strong-search"), "the search");
    search.value = "back squat";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    click(await waitFor(() => $(root, '[data-region="strong-found"] [data-exercise-id="seed-barbell-squat"]'), "the squat"));
    const again = await openStrongSheet(root, "strong-matched"); // back to the list it came from
    ctx.assert.ok(/Barbell Back Squat/.test(strongName(again, "Triceps Pushdown (Cable - Straight Bar)").textContent));
    click(again.querySelector('[data-action="close-sheet"]'));
    await noStrongSheet(root);
    click(strongName(root, "Zzz Unknown Thing"));
    await openStrongSheet(root);
    click(action(root, "strong-skip"));
    await noStrongSheet(root);
    ctx.assert.ok(/1 set of 1 exercise you left out will not be added/.test(region(root, "strong-good").textContent));
    click(importButton(root));
    await waitFor(() => region(root, "strong-written"), "the result");
    const { entries, exercises } = await exportData(services);
    const id = await strongWorkoutId(...FIRST_WORKOUT);
    ctx.assert.deepEqual(entries.filter((e) => e.workoutId === id).sort((a, b) => a.order - b.order).map((e) => e.exerciseId),
      ["seed-overhead-press", BENCH, "seed-barbell-squat", await strongExerciseId(nameKey("Hip Abductor (Machine)"))]);
    ctx.assert.equal(exercises.some((e) => e.name === "Zzz Unknown Thing"), false);
  });
});

// ---- Undo a Strong import

// STRONG_CSV plus a second workout that uses only one of its names.
const STRONG_CSV_TWO = `${STRONG_CSV}\n2025-02-08 09:00:00,"Strong test 2",30m,"Zzz Unknown Thing",1,25.0,8.0,0,0.0,`;
const FIRST_WORKOUT = ["2025-02-01 09:00:00", "Strong test"];

async function importViaUi(root, text = STRONG_CSV) {
  await readyStrong(root, text);
  click(importButton(root));
  await waitFor(() => region(root, "strong-written"), "the import result");
}
async function askUndo(root) {
  click(action(root, "strong-undo"));
  return openStrongSheet(root, "strong-undo-sheet");
}
async function confirmUndo(root) {
  click(action(root, "strong-undo-confirm"));
  return (await waitFor(() => region(root, "strong-notice") ?? region(root, "strong-error"), "the undo result")).textContent;
}
// One more rep on the first set of the first entry of a stored workout.
async function addRep(adapter, workoutId) {
  await adapter.transaction(["sets"], "readwrite", async (tx) => {
    const set = await tx.get("sets", `${workoutId}-e0-s0`);
    await tx.put("sets", { ...set, reps: set.reps + 1 });
  });
}

rule("strong undo: asking writes nothing, Keep them leaves everything, and Remove them gives back the export from before the import", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    const beforeImport = await exportText(services);
    await importViaUi(root);
    const imported = await exportText(services);
    ctx.assert.ok(imported !== beforeImport, "the import wrote something");
    const sheet = await askUndo(root);
    ctx.assert.ok(/^Removes 1 workout and the 2 exercises of your own made for it\./.test(region(root, "strong-undo-what").textContent), sheet.textContent);
    ctx.assert.equal(region(root, "strong-undo-kept"), null);
    click(action(root, "strong-undo-cancel"));
    await noStrongSheet(root);
    ctx.assert.equal(await exportText(services), imported, "nothing deleted yet");
    await askUndo(root);
    ctx.assert.equal(await confirmUndo(root), "1 workout removed.");
    ctx.assert.equal(await exportText(services), beforeImport, "byte-identical to before the import");
  });
});

rule("strong undo: later, from the same file: an edited workout is kept with its reason, the other is deleted", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, services }) => {
    await importViaUi(root, STRONG_CSV_TWO);
    const first = await strongWorkoutId(...FIRST_WORKOUT);
    await addRep(adapter, first);
    click(action(root, "strong-back"));
    await openStrong(root);
    await pickStrongFile(root, STRONG_CSV_TWO);
    await askUndo(root);
    ctx.assert.ok(/^Removes 1 workout\./.test(region(root, "strong-undo-what").textContent));
    ctx.assert.ok(/2025-02-01, Strong test: its sets differ from the file\./.test(region(root, "strong-undo-kept").textContent));
    ctx.assert.equal(region(root, "strong-undo-zone"), null);
    ctx.assert.equal(await confirmUndo(root), "1 workout removed. 1 changed workout stayed.");
    const second = await strongWorkoutId("2025-02-08 09:00:00", "Strong test 2");
    const ids = (await exportData(services)).workouts.map((w) => w.id);
    ctx.assert.deepEqual([ids.includes(first), ids.includes(second)], [true, false]);
  });
});

rule("strong undo: a custom exercise used by a template is kept and listed", async (ctx) => {
  await withApp(ctx, async ({ root, store, services }) => {
    await importViaUi(root);
    const own = await strongExerciseId(nameKey("Zzz Unknown Thing"));
    await store.saveTemplate({ name: "Arms", exercises: [{ exerciseId: own, setCount: 3 }] });
    await askUndo(root);
    ctx.assert.equal(region(root, "strong-undo-kept").textContent, "Zzz Unknown Thing: used by 1 template.");
    await confirmUndo(root);
    const data = await exportData(services);
    ctx.assert.ok(data.exercises.some((e) => e.id === own), "the template's exercise is kept");
    ctx.assert.equal(data.exercises.some((e) => e.name === "Hip Abductor (Machine)"), false, "the unused one is deleted");
    ctx.assert.equal(data.templates.length, 1);
  });
});

rule("strong undo: data changed while the question is open refuses everything", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, services }) => {
    await importViaUi(root);
    await askUndo(root);
    await addRep(adapter, await strongWorkoutId(...FIRST_WORKOUT)); // another tab edits the workout
    const before = await exportText(services);
    ctx.assert.equal(await confirmUndo(root), "The data changed since the check; nothing was deleted. Check again.");
    await noStrongSheet(root);
    ctx.assert.equal(await exportText(services), before);
  });
});

rule("strong undo: every workout changed in its date or time points to a time-zone change and offers no removal", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await importViaUi(root);
    const id = await strongWorkoutId(...FIRST_WORKOUT);
    await adapter.transaction(["workouts"], "readwrite", async (tx) => {
      const w = await tx.get("workouts", id);
      const shift = (iso) => new Date(Date.parse(iso) + HOUR).toISOString();
      await tx.put("workouts", { ...w, startedAt: shift(w.startedAt), endedAt: shift(w.endedAt) });
    });
    await askUndo(root);
    ctx.assert.ok(/time zone/.test(region(root, "strong-undo-zone").textContent));
    ctx.assert.equal(action(root, "strong-undo-confirm"), null, "nothing would be deleted");
  });
});

for (const status of ["failed", "syncing"]) {
  rule(`strong import: with the exercise library ${status}, no file can be chosen`, async (ctx) => {
    await withApp(ctx, async ({ root }) => {
      await openStrong(root);
      const text = region(root, "strong-library").textContent;
      ctx.assert.equal(field(root, "strong-file"), null);
      ctx.assert.ok(status === "failed" ? /could not be loaded/.test(text) : /Loading the exercise library/.test(text));
    }, { catalog: { getStatus: () => status } });
  });
}

rule("settings: if the Backup section cannot be drawn, an alert takes its place and the unit toggle survives", async (ctx) => {
  await withApp(ctx, async ({ root, services, app }) => {
    await goToTab(root, "settings");
    await waitFor(() => action(root, "download-export"), "the full Backup section");
    const real = services.backup.getExportTimes;
    services.backup.getExportTimes = async () => { throw new Error("reading failed"); };
    try {
      await app.render();
      ctx.assert.equal(root.querySelectorAll('[data-action="set-unit"]').length, 2, "the unit buttons are still there");
      ctx.assert.equal(action(root, "download-export"), null);
      const alert = $(root, '#view p.error[role="alert"]');
      ctx.assert.ok(alert && /reading failed/.test(alert.textContent));
    } finally {
      services.backup.getExportTimes = real;
    }
    await app.render(); // positive control: with the stub gone the full section returns
    ctx.assert.ok(action(root, "download-export"));
    ctx.assert.equal($(root, '#view p.error[role="alert"]'), null);
  });
});

rule("motion: the Backup panels inside Settings fade in once (not on a redraw), and the Settings view fades in on a tab switch", async (ctx) => {
  const offline = stubOffline();
  await withApp(ctx, async ({ root, app }) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fades = (element) => element.getAnimations().map((a) => a.animationName);
    await goToTab(root, "settings");
    click(await waitFor(() => action(root, "reset-offline"), "the Reset offline copy button"));
    const opened = await waitFor(() => region(root, "confirm-reset-offline"), "the confirmation");
    ctx.assert.equal(opened.dataset.anim, "in", "the opened confirm is marked");
    ctx.assert.deepEqual(fades(opened), reduced ? [] : ["fade-in"], "fade-in unless motion is reduced");
    await app.render();
    const redrawn = region(root, "confirm-reset-offline");
    ctx.assert.ok(redrawn !== opened && !opened.isConnected);
    ctx.assert.equal(redrawn.dataset.anim, undefined, "a redrawn confirm is not marked");
    ctx.assert.equal(fades(redrawn).includes("fade-in"), false, "a redraw does not replay the fade"); // it may still slide to its place
    click(action(root, "cancel-reset-offline"));
    await waitFor(() => !region(root, "confirm-reset-offline"), "the confirm to close");
    click(action(root, "download-export"));
    const notice = await waitFor(() => region(root, "notice"), "the notice");
    ctx.assert.equal(notice.dataset.anim, "in", "a new notice is marked");
    ctx.assert.deepEqual(fades(notice), reduced ? [] : ["fade-in"]);
    await goToTab(root, "history");
    await goToTab(root, "settings");
    ctx.assert.equal($(root, "#view > section.view").dataset.anim, "tab", "the outer view gets the tab fade");
    ctx.assert.deepEqual(fades($(root, "#view > section.view")), reduced ? [] : ["from-right"], "it comes in from the side it is on");
  }, { width: 320, offline });
});

// ---- the reminder's Go to Backup button: Settings, with focus on the Backup heading ----

rule("reminder: Go to Backup opens Settings and focuses the Backup heading, from New and when already in Settings", async (ctx) => {
  const prepare = (store) => store.saveWorkout({ id: "w-remind", startedAt: "2026-10-20T10:00:00.000Z" });
  await withApp(ctx, async ({ root }) => {
    const heading = () => region(root, "backup-heading");
    const focused = () => root.ownerDocument.activeElement;
    await openInbox(root);
    await waitFor(() => action(root, "reminder-backup"), "the Go to Backup button");
    ctx.assert.equal(heading(), null, "in the inbox there is no Backup heading yet");
    click(action(root, "reminder-backup"));
    await waitFor(() => heading() && focused() === heading(), "focus on the Backup heading");
    ctx.assert.equal($(root, '[data-action="tab"][data-tab="settings"]').getAttribute("aria-current"), "page");
    // opened from Settings: move focus elsewhere (positive control), then the button brings it back
    $(root, '[data-action="set-unit"]').focus();
    ctx.assert.ok(focused() !== heading(), "focus is on a unit button before the click");
    await openInbox(root);
    click(await waitFor(() => action(root, "reminder-backup"), "the Go to Backup button again"));
    await waitFor(() => heading() && focused() === heading(), "focus back on the Backup heading");
    // and with the Strong import's page open in its place
    await openStrong(root);
    ctx.assert.equal(heading(), null);
    await openInbox(root);
    click(await waitFor(() => action(root, "reminder-backup"), "the Go to Backup button a third time"));
    await waitFor(() => heading() && focused() === heading(), "the Settings list with focus on the Backup heading");
  }, { prepare });
});

// ---- the tab bar: icons only, the active one lit by data-active ----

rule("tabs: five equal icon buttons with names for screen readers, only the active one is lit, and tapping the active tab changes nothing", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const win = frame.contentWindow;
    const nav = $(root, "nav.tabs");
    const tabs = [...nav.querySelectorAll('[data-action="tab"]')];
    ctx.assert.deepEqual(tabs.map((tab) => tab.textContent), ["New", "History", "Exercises", "Body", "Settings"], "the names are still in the buttons");
    for (const tab of tabs) {
      ctx.assert.ok(tab.querySelector("svg").getBoundingClientRect().width >= 20, `${tab.textContent}: an icon`);
      ctx.assert.ok(tab.querySelector("span").getBoundingClientRect().width <= 1, `${tab.textContent}: the name is not drawn`);
      ctx.assert.ok(tab.getBoundingClientRect().height >= 43.99, `${tab.textContent}: at least 44 px high`);
    }
    const gap = parseFloat(win.getComputedStyle(nav).columnGap);
    const widths = tabs.map((tab) => tab.getBoundingClientRect().width);
    ctx.assert.ok(Math.max(...widths) - Math.min(...widths) <= 1, "equal tabs");
    ctx.assert.ok(Math.abs(widths.reduce((a, b) => a + b, 0) + 4 * gap - nav.getBoundingClientRect().width) <= 1, "five tabs and four gaps fill the nav");
    ctx.assert.ok(Math.abs(nav.getBoundingClientRect().bottom - win.innerHeight) <= 1, "at the bottom of the screen");
    const check = async (active) => {
      await Promise.allSettled(nav.getAnimations({ subtree: true }).map((a) => a.finished));
      ctx.assert.equal(nav.dataset.active, active, `data-active after going to ${active}`);
      const colors = new Map(tabs.map((tab) => [tab.dataset.tab, win.getComputedStyle(tab).color]));
      const grey = new Set([...colors].filter(([id]) => id !== active).map(([, color]) => color));
      ctx.assert.equal(grey.size, 1, `${active}: the other four share one colour`);
      ctx.assert.ok(!grey.has(colors.get(active)), `${active}: its icon is lit`);
      ctx.assert.deepEqual(tabs.filter((tab) => tab.getAttribute("aria-current") === "page").map((tab) => tab.dataset.tab), [active]);
    };
    await check("log");
    for (const tab of ["history", "exercises", "body", "settings", "log"]) {
      await goToTab(root, tab);
      await check(tab);
    }
    await goToTab(root, "settings");
    click($(root, '[data-action="tab"][data-tab="settings"]')); // already active
    await goToTab(root, "settings");
    await check("settings");
  }, { width: 320 });
});

rule("styles: the next set is a plain row like the others (no box), and typing in a later one makes it the next", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const win = frame.contentWindow;
    click(await waitFor(() => startButton(root, "t-a"), "the template"));
    await waitFor(() => plannedRows(root).length === 3, "three unchecked rows");
    const active = () => plannedRows(root).map((row) => row.dataset.active === "true");
    ctx.assert.deepEqual(active(), [true, false, false], "the first unchecked set");
    const size = (row) => win.getComputedStyle(numberCell(row, "weight").querySelector("b")).fontSize;
    ctx.assert.equal(new Set(plannedRows(root).map(size)).size, 1, "same number size in every row");
    ctx.assert.equal(new Set(plannedRows(root).map((row) => win.getComputedStyle(row).backgroundColor)).size, 1, "the card's own colour in every row");
    const last = plannedRows(root)[2];
    typeNumber(root, last, "weight", "60");
    ctx.assert.deepEqual(active(), [false, false, true], "the set being typed in");
    ctx.assert.equal(plannedRows(root)[2], last, "nothing was drawn again: the typing goes on");
    await closeNumberPad(root);
    await waitFor(() => plannedRows(root)[2] !== last, "the drawing after Done");
    ctx.assert.deepEqual(active(), [false, false, true], "and it stays the next one");
  }, { prepare: (store) => store.saveTemplate({ id: "t-a", name: "Push", exercises: [{ exerciseId: BENCH, setCount: 3 }] }), width: 390 });
});

// ---- the Body tab's diagram ----

// Workouts for the Body tab rules, placed relative to the real clock (the app's logger reads it):
//   2 days ago   leg press, 22 sets and 1 warm-up     quads 22 (above the target of 20); glutes, adductors 11 (0.5 a set);
//                                                     hamstrings 5.5 (0.25 a set, its own weight)
//   1 day ago    dumbbell curl, 4 sets                biceps 4; forearms 1 (secondary, 0.25 a set)
// The leg press and the curl are custom exercises with their own secondary weights (the shipped seeds now count every
// secondary at 0.5 and no longer list hamstrings or forearms), so the shades below stay as they were.
//   1 day ago    a stored exercise worked on the neck, 9 sets     neck 9, folded into the traps
//   10 days ago  standing calf raise, 5 sets          calves 0 in the last 7 days, but trained within 3 weeks
//   25 days ago  bench press, 3 sets                  too old to count: the chest was not trained in 3 weeks
// With a target of 20 for the darkest shade: quads level 5, glutes/adductors/traps level 3, hamstrings level 2, biceps and forearms level 1.
const DAY_MS = 24 * 60 * 60 * 1000;
async function seedBodyWorkouts(store) {
  await store.saveExercise(createExercise({ id: "neck-test", name: "Neck test", primaryMuscles: ["neck"], secondaryMuscles: [], equipmentTags: ["bodyweight"], isCustom: true }));
  await store.saveExercise(createExercise({
    id: "bw-leg-press", name: "Leg press", primaryMuscles: ["quads"], secondaryMuscles: ["glutes", "adductors", "hamstrings"], equipmentTags: ["machine"],
    isCustom: true, secondaryWeights: { glutes: 0.5, adductors: 0.5, hamstrings: 0.25 },
  }));
  await store.saveExercise(createExercise({
    id: "bw-dumbbell-curl", name: "Dumbbell curl", primaryMuscles: ["biceps"], secondaryMuscles: ["forearms"], equipmentTags: ["dumbbell"],
    isCustom: true, secondaryWeights: { forearms: 0.25 },
  }));
  const at = (daysAgo) => new Date(Date.now() - daysAgo * DAY_MS).toISOString();
  const save = async (id, daysAgo, exerciseId, count, warmups = 0) => {
    const entry = { id: `${id}-e`, workoutId: id, exerciseId, order: 0 };
    const sets = Array.from({ length: count + warmups }, (_, order) => ({
      id: `${id}-s${order}`, entryId: entry.id, order, reps: 5, weightValue: 50, weightUnit: "kg", isWarmup: order >= count, completedAt: at(daysAgo + 0.01),
    }));
    await store.saveWorkoutWithDetails({ id, startedAt: at(daysAgo + 0.02), endedAt: at(daysAgo) }, [entry], sets);
  };
  await save("bw-legs", 2, "bw-leg-press", 22, 1);
  await save("bw-curl", 1, "bw-dumbbell-curl", 4);
  await save("bw-neck", 1, "neck-test", 9);
  await save("bw-calves", 10, "seed-standing-calf-raise", 5);
  await save("bw-bench", 25, "seed-barbell-bench-press", 3);
}

const FRONT_MUSCLES = ["abductors", "abs", "adductors", "biceps", "calves", "chest", "forearms", "front_delts", "obliques", "quads", "side_delts"];
const BACK_MUSCLES = ["abductors", "calves", "forearms", "glutes", "hamstrings", "lats", "lower_back", "rear_delts", "traps", "triceps", "upper_back"];
const diagram = (root) => $(root, "svg.body-diagram");
const regionIds = (root) => [...diagram(root).querySelectorAll("g[data-muscle]")].map((g) => g.dataset.muscle).sort();
const showView = async (root, view) => {
  click($(root, `[data-action="body-view"][data-view="${view}"]`));
  await waitFor(() => diagram(root)?.dataset.view === view, `the ${view} view`);
};

rule("body: the tab shows the diagram with exactly the right muscles on the front and on the back, and never the neck", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    ctx.assert.equal(diagram(root).dataset.view, "front", "the front is shown first");
    ctx.assert.deepEqual(regionIds(root), FRONT_MUSCLES);
    ctx.assert.equal(diagram(root).getAttribute("role"), "img");
    ctx.assert.ok(diagram(root).getAttribute("aria-label").length > 0, "the diagram has an accessible name");
    await showView(root, "back");
    ctx.assert.deepEqual(regionIds(root), BACK_MUSCLES);
    ctx.assert.equal(root.querySelectorAll('[data-muscle="neck"]').length, 0, "the neck has no region");
    for (const view of ["front", "back"]) {
      await showView(root, view);
      for (const group of diagram(root).querySelectorAll("g[data-muscle]")) {
        const shapes = group.querySelectorAll(".shape").length;
        ctx.assert.equal(shapes, 2, `${group.dataset.muscle}: left and right`);
        ctx.assert.equal(group.querySelectorAll(".hit").length, shapes, `${group.dataset.muscle}: one hit area per shape`);
      }
    }
  });
});

rule("body: each view draws one head, the front one pelvis and the back none, and neither is a muscle or has a hit shape", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    for (const [view, pelvises] of [["front", 1], ["back", 0]]) {
      await showView(root, view);
      const svg = diagram(root);
      ctx.assert.equal(svg.querySelectorAll(".head").length, 1, `${view}: one head`);
      ctx.assert.equal(svg.querySelectorAll(".pelvis").length, pelvises, `${view}: pelvis count`);
      for (const part of svg.querySelectorAll(".head, .pelvis")) {
        ctx.assert.ok(!part.hasAttribute("data-muscle") && part.parentElement === svg, `${view}: the ${part.getAttribute("class")} is not a muscle group`);
        ctx.assert.ok(!part.closest("[data-muscle]"), `${view}: the ${part.getAttribute("class")} is not inside a muscle group`);
      }
      ctx.assert.equal([...svg.children].filter((child) => child.classList.contains("hit")).length, 0, `${view}: no hit shape beside the head or pelvis`);
    }
  });
});

rule("body: the 7-day note is shown, and the front/back buttons switch the view, press state and text list", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    const note = await waitFor(() => region(root, "body-note"), "the 7-day note");
    ctx.assert.ok(note.textContent.includes("Last 7 days") && note.getBoundingClientRect().height > 0, "the note is shown");
    ctx.assert.equal(region(root, "example-data"), null, "there is no Example data label any more");
    const pressed = () => [...root.querySelectorAll('[data-action="body-view"]')].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.view);
    const listed = () => [...region(root, "body-list").querySelectorAll("li")].map((li) => li.textContent);
    ctx.assert.deepEqual(pressed(), ["front"]);
    ctx.assert.equal(listed().length, FRONT_MUSCLES.length);
    ctx.assert.ok(listed().includes("Quads: very high, above target") && listed().includes("Calves: none"), "the list says the shade in words, and the markers");
    ctx.assert.ok(listed().includes("Chest: none, not trained in 3 weeks"), "a muscle with no sets in 3 weeks is said to be not trained");
    await showView(root, "back");
    ctx.assert.deepEqual(pressed(), ["back"]);
    ctx.assert.equal(listed().length, BACK_MUSCLES.length);
    ctx.assert.ok(listed().includes("Traps: medium"), "the neck's value is folded into the traps (9 of 20)");
    ctx.assert.ok(region(root, "body-note").getBoundingClientRect().height > 0, "the note stays visible on the back");
    await showView(root, "front");
    ctx.assert.deepEqual(pressed(), ["front"]);
  }, { prepare: seedBodyWorkouts });
});

rule("body: shading is by class (level-0 to level-5) and the diagram uses no inline style", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const level = (muscle) => [...diagram(root).querySelector(`g[data-muscle="${muscle}"]`).classList].find((name) => name.startsWith("level-"));
    ctx.assert.equal(level("adductors"), "level-3");
    ctx.assert.equal(level("forearms"), "level-1");
    ctx.assert.equal(level("quads"), "level-5");
    ctx.assert.equal(level("calves"), "level-0", "trained 10 days ago, so nothing in the last 7 days");
    await showView(root, "back");
    ctx.assert.equal(level("traps"), "level-3", "traps: neck 9 of 20");
    ctx.assert.equal(level("glutes"), "level-3");
    ctx.assert.equal(diagram(root).querySelectorAll("[style]").length, 0);
    ctx.assert.equal(diagram(root).querySelectorAll("text, tspan").length, 0, "no numbers or labels on the diagram");
  }, { prepare: seedBodyWorkouts });
});

rule("body: a muscle not trained in 3 weeks is dashed, one above the target has two rings, and neither marker takes a tap or changes the shapes", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const win = frame.contentWindow;
    const group = (muscle) => diagram(root).querySelector(`g[data-muscle="${muscle}"]`);
    const css = (element) => win.getComputedStyle(element);
    // not trained in 3 weeks: the class, and a dashed outline that comes from the stylesheet
    ctx.assert.ok(group("chest").classList.contains("neglected"));
    ctx.assert.ok(!group("calves").classList.contains("neglected"), "calves were trained 10 days ago");
    ctx.assert.ok(!group("quads").classList.contains("neglected"));
    const dash = css(group("chest").querySelector(".shape")).strokeDasharray;
    ctx.assert.ok(dash !== "none" && dash !== "", `the neglected outline is dashed (${dash})`);
    ctx.assert.equal(css(group("quads").querySelector(".shape")).strokeDasharray, "none", "a muscle that was trained is not dashed");
    // above the target: the class and exactly two rings, each larger than its shape, none on other muscles
    const quads = group("quads");
    ctx.assert.ok(quads.classList.contains("above"));
    const rings = [...quads.querySelectorAll(".above-ring")];
    const shapes = [...quads.querySelectorAll(".shape")];
    ctx.assert.equal(rings.length, 2, "one ring per side");
    for (const [i, ring] of rings.entries()) {
      const [ringBox, shapeBox] = [ring.getBBox(), shapes[i].getBBox()];
      ctx.assert.ok(ringBox.width > shapeBox.width && ringBox.height > shapeBox.height, "a ring is larger than its shape");
      ctx.assert.equal(css(ring).fill, "none");
      ctx.assert.equal(css(ring).pointerEvents, "none", "a ring takes no taps");
      ctx.assert.ok(css(ring).stroke !== "none", "a ring has a stroke");
      ctx.assert.ok(css(ring).strokeWidth !== css(shapes[i]).strokeWidth, "the ring is drawn heavier than a plain outline");
    }
    const children = [...quads.children];
    ctx.assert.ok(children.indexOf(rings[1]) < children.indexOf(quads.querySelector(".hit")), "the rings are below the hit shapes");
    ctx.assert.ok([...quads.querySelectorAll(".hit")].every((hit) => css(hit).stroke === "none"), "a hit shape has no stroke");
    ctx.assert.equal(group("adductors").querySelectorAll(".above-ring").length, 0, "a muscle in range has no ring");
    ctx.assert.equal(diagram(root).querySelectorAll(".above-ring").length, 2, "only the quads are above the target");
    // the markers do not change what a muscle is made of
    for (const view of ["front", "back"]) {
      await showView(root, view);
      for (const g of diagram(root).querySelectorAll("g[data-muscle]")) {
        ctx.assert.equal(g.querySelectorAll(".shape").length, 2, `${g.dataset.muscle}: two shapes`);
        ctx.assert.equal(g.querySelectorAll(".hit").length, 2, `${g.dataset.muscle}: two hit shapes`);
      }
    }
  }, { prepare: seedBodyWorkouts, width: 375 });
});

rule("body: with no workouts nothing is marked not trained, and the empty line is shown", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    for (const view of ["front", "back"]) {
      await showView(root, view);
      ctx.assert.equal(diagram(root).querySelectorAll(".neglected, .above, .above-ring").length, 0, `${view}: no markers`);
      ctx.assert.ok(diagram(root).querySelectorAll('[class*="level-0"]').length > 0 && diagram(root).querySelectorAll('[class*="level-1"], [class*="level-2"], [class*="level-3"], [class*="level-4"], [class*="level-5"]').length === 0, `${view}: every muscle is level 0`);
    }
    const empty = region(root, "body-empty");
    ctx.assert.ok(empty && empty.textContent === "No sets logged in the last 3 weeks." && empty.getBoundingClientRect().height > 0);
    ctx.assert.ok(![...region(root, "body-list").querySelectorAll("li")].some((li) => li.textContent.includes("not trained")), "the text list says nothing about not trained");
  });
});

rule("body: pressing Front or Back does not read the data again, and leaving and coming back does; a failed read keeps the buttons and shows an alert", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    const real = services.logger.getMuscleStatus;
    let reads = 0;
    let failing = false;
    services.logger.getMuscleStatus = async (...args) => {
      reads += 1;
      if (failing) throw new Error("the store is broken");
      return real(...args);
    };
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const first = reads;
    ctx.assert.ok(first >= 1);
    await showView(root, "back");
    await showView(root, "front");
    await showView(root, "back");
    ctx.assert.equal(reads, first, "the buttons reuse the loaded data");
    await goToTab(root, "settings");
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram again");
    ctx.assert.ok(reads > first, "coming back to the tab reads again");
    failing = true;
    await goToTab(root, "history");
    await goToTab(root, "body");
    const alert = await waitFor(() => region(root, "body-error"), "the alert");
    ctx.assert.equal(alert.getAttribute("role"), "alert");
    ctx.assert.ok(alert.textContent.includes("the store is broken"));
    ctx.assert.equal(root.querySelectorAll('[data-action="body-view"]').length, 2, "the Front and Back buttons are still there");
    ctx.assert.equal(diagram(root), null, "no diagram of zeros is drawn");
    failing = false;
    click($(root, '[data-action="body-view"][data-view="back"]'));
    await waitFor(() => diagram(root)?.dataset.view === "back", "the diagram after the read works again");
    ctx.assert.equal(region(root, "body-error"), null);
  });
});

rule("body: at 320 px the diagram fits the width with no sideways scroll, and the tabs and the toggle are 44 px tall", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const page = frame.contentDocument.documentElement;
    const svg = diagram(root).getBoundingClientRect();
    ctx.assert.ok(svg.width > 0 && svg.width <= page.clientWidth, `the diagram is ${svg.width} px in a ${page.clientWidth} px page`);
    ctx.assert.ok(page.scrollWidth <= page.clientWidth, "no sideways scroll");
    for (const button of root.querySelectorAll('.tab, [data-action="body-view"]')) {
      ctx.assert.ok(button.getBoundingClientRect().height >= 43.99, `${button.textContent} is at least 44 px tall`);
    }
  }, { width: 320 });
});

// ---- the Body tab's detail panel (tap a muscle, or press its button in the text list) ----

// A tap at a point of the diagram's own 200 x 400 box, sent to the svg itself, so the muscle can only come from the
// geometry (src/ui/body-hit.js) and not from the element that was hit.
const tapDiagram = (root, x, y) => {
  const svg = diagram(root);
  const at = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
  svg.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: at.x, clientY: at.y }));
};
const panelOf = (root) => region(root, "muscle-panel");
const panelName = (root) => panelOf(root)?.querySelector("h3").textContent ?? null;
const selectedIds = (root) => [...diagram(root).querySelectorAll("g.selected")].map((g) => g.dataset.muscle);
const pressEscape = (root) => root.ownerDocument.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
const QUADS = [78, 252];
// The contribution rows of the open panel: [name, "N sets, M weighted", "P%"].
const rowButtons = (root) => [...panelOf(root).querySelectorAll('[data-action="muscle-exercise"]')];
const rowsOf = (root) => rowButtons(root).map((row) => ["row-name", "row-figures", "row-share"].map((name) => row.querySelector(`.${name}`).textContent));
const graphOf = (root) => region(panelOf(root), "muscle-graph");
const dots = (root) => graphOf(root).querySelectorAll("circle").length;

rule("body panel: tapping a muscle opens its panel below the diagram and marks it; the same muscle again, a tap elsewhere and Escape close it", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    ctx.assert.equal(panelOf(root), null, "no panel before a tap");
    tapDiagram(root, ...QUADS);
    ctx.assert.equal(panelName(root), "Quads");
    ctx.assert.deepEqual(selectedIds(root), ["quads"]);
    const [svgBox, panelBox] = [diagram(root).getBoundingClientRect(), panelOf(root).getBoundingClientRect()];
    ctx.assert.ok(panelBox.top >= svgBox.bottom - 1, "the panel is below the diagram, not over it");
    ctx.assert.equal(panelOf(root).closest("[role='dialog'], dialog"), null, "not a modal");
    tapDiagram(root, ...QUADS);
    ctx.assert.equal(panelOf(root), null, "the same muscle again closes it");
    ctx.assert.deepEqual(selectedIds(root), []);
    tapDiagram(root, ...QUADS);
    click(region(root, "body-note"));
    ctx.assert.equal(panelOf(root), null, "a tap elsewhere in the view closes it");
    tapDiagram(root, ...QUADS);
    tapDiagram(root, 1, 1);
    ctx.assert.equal(panelOf(root), null, "a tap on the empty part of the diagram closes it");
    tapDiagram(root, ...QUADS);
    click(panelOf(root).querySelector("p"));
    ctx.assert.equal(panelName(root), "Quads", "a tap inside the panel keeps it open");
    pressEscape(root);
    ctx.assert.equal(panelOf(root), null, "Escape closes it");
    tapDiagram(root, ...QUADS);
    click(action(root, "muscle-close"));
    ctx.assert.equal(panelOf(root), null, "the Close button closes it");
    tapDiagram(root, 87.4, 144.4);
    tapDiagram(root, ...QUADS);
    ctx.assert.equal(panelName(root), "Quads", "tapping another muscle replaces the panel");
    ctx.assert.equal(root.querySelectorAll('[data-region="muscle-panel"]').length, 1, "one panel at a time");
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body panel: the muscle comes from geometry: overlapping hit areas go to the smaller one, the shoulder ovals to the nearer centre", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    for (const [x, y, name] of [[62, 80, "Front delts"], [57, 80, "Side delts"], [138, 80, "Front delts"], [87.4, 144.4, "Obliques"], [112.6, 144.4, "Obliques"], [92.5, 113.3, "Abs"], [70.2, 211.9, "Abductors"], [87.7, 237, "Adductors"], [48.7, 131.3, "Biceps"]]) {
      tapDiagram(root, x, y);
      ctx.assert.equal(panelName(root), name, `a tap at ${x},${y}`);
      tapDiagram(root, 1, 1);
    }
    await showView(root, "back");
    for (const [x, y, name] of [[71.3, 80.5, "Traps and neck"], [54.5, 98, "Triceps"], [55, 94, "Rear delts"], [84.9, 115.9, "Upper back"], [88.9, 163.8, "Lower back"], [80.8, 231.8, "Glutes"]]) {
      tapDiagram(root, x, y);
      ctx.assert.equal(panelName(root), name, `back: a tap at ${x},${y}`);
      tapDiagram(root, 1, 1);
    }
  }, { width: 390 });
});

rule("body panel: it says what the data says: the sentences, the contributors, the change, the ratio, and no zeros as data", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const text = () => panelOf(root).textContent;
    const delta = () => panelOf(root).querySelector('[data-region="muscle-weekly-delta"]');
    const ratio = () => panelOf(root).querySelector('[data-region="muscle-ratio"]');
    const ratioTile = () => [".tile-label", ".tile-value"].map((part) => ratio().querySelector(part).textContent);
    tapDiagram(root, ...QUADS);
    ctx.assert.ok(text().includes("22 weighted sets in the last 7 days") && text().includes("Above the default target"), text());
    ctx.assert.ok(text().includes("Default target: 10 to 20 weighted sets in 7 days"), "labelled as a default target");
    ctx.assert.ok(text().includes("Last trained: 2 days ago"), text());
    ctx.assert.equal(delta(), null, "nothing the week before: no change figure");
    ctx.assert.deepEqual(rowsOf(root), [["Leg press", "22 sets, 22 weighted", "100%"]]);
    ctx.assert.ok(text().includes("Primary credit"), text());
    ctx.assert.ok(!text().includes("Secondary credit"), "quads have no secondary credit in this data");
    ctx.assert.deepEqual(ratioTile(), ["Quads : Hamstrings", "4 : 1"]);
    tapDiagram(root, 87.7, 237); // adductors: secondary only (replaces the quads panel)
    ctx.assert.deepEqual(rowsOf(root), [["Leg press", "22 sets, 11 weighted", "100%"]]);
    ctx.assert.ok(text().includes("Secondary credit") && !text().includes("Primary credit"), text());
    ctx.assert.equal(ratio(), null, "adductors are in no pair: no ratio tile");
    // never trained in the 3 weeks loaded: no zeros as data, and no change
    tapDiagram(root, 84, 99);
    ctx.assert.equal(panelName(root), "Chest");
    ctx.assert.ok(text().includes("No sets in the last 7 days") && !text().includes("0 weighted sets in the last 7 days"), text());
    ctx.assert.ok(text().includes("Last trained: more than 3 weeks ago or never"), text());
    ctx.assert.equal(delta(), null);
    ctx.assert.deepEqual(ratioTile(), ["Push : Pull", "–"], "one side 0: no ratio");
    // calves: nothing in the last 7 days, but 5 sets 10 days ago: the time and the change still show
    tapDiagram(root, 78, 336);
    ctx.assert.ok(text().includes("No sets in the last 7 days") && text().includes("Last trained: 10 days ago"), text());
    ctx.assert.equal(delta()?.textContent, "-5 vs last wk");
    await showView(root, "back");
    tapDiagram(root, 71.3, 80.5);
    ctx.assert.equal(panelName(root), "Traps and neck");
    ctx.assert.ok(text().includes("9 weighted sets in the last 7 days"), text());
    ctx.assert.deepEqual(rowsOf(root), [["Neck test", "9 sets, 9 weighted", "100%"]]);
    ctx.assert.equal(ratio(), null, "traps are in no pair");
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body panel: the selection is kept over Front/Back only for a muscle on both views, and is gone after leaving the tab", async (ctx) => {
  await withApp(ctx, async ({ root, app }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    tapDiagram(root, 43, 153); // forearms: on both views
    ctx.assert.equal(panelName(root), "Forearms");
    await showView(root, "back");
    ctx.assert.equal(panelName(root), "Forearms", "forearms are on the back too: still open");
    ctx.assert.deepEqual(selectedIds(root), ["forearms"]);
    ctx.assert.equal(app.state.body.selected, "forearms");
    await showView(root, "front");
    tapDiagram(root, ...QUADS);
    await showView(root, "back");
    ctx.assert.equal(panelOf(root), null, "quads are not on the back: closed");
    ctx.assert.equal(app.state.body.selected, null);
    ctx.assert.deepEqual(selectedIds(root), []);
    tapDiagram(root, 43, 153);
    await goToTab(root, "settings");
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram again");
    ctx.assert.equal(app.state.body.selected, null, "leaving the tab clears it");
    ctx.assert.equal(panelOf(root), null);
    // a leftover listener from the old view must not act on the new one
    tapDiagram(root, ...QUADS);
    pressEscape(root);
    ctx.assert.equal(panelOf(root), null);
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body panel: the text list is a row of buttons: out of sight until one has focus, then drawn; opening one moves focus into the panel, closing returns it", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    const list = region(root, "body-list");
    const buttons = [...list.querySelectorAll("button")];
    ctx.assert.equal(buttons.length, FRONT_MUSCLES.length, "one button per muscle on the view");
    ctx.assert.ok(buttons.every((b) => b.getAttribute("aria-expanded") === "false" && b.getAttribute("aria-controls") === "muscle-panel"));
    const hidden = list.getBoundingClientRect();
    ctx.assert.ok(hidden.width <= 2 && hidden.height <= 2, `the list is clipped away before focus (${hidden.width} x ${hidden.height})`);
    const quads = $(root, '[data-action="muscle-open"][data-muscle="quads"]');
    quads.focus();
    ctx.assert.equal(doc.activeElement, quads);
    const shown = list.getBoundingClientRect();
    ctx.assert.ok(shown.width > 100 && shown.height > 44 * 5, `the list is drawn while a button has focus (${shown.width} x ${shown.height})`);
    ctx.assert.equal(win.getComputedStyle(list).clipPath, "none", "and not clipped");
    ctx.assert.equal(win.getComputedStyle(list).position, "static");
    const own = quads.getBoundingClientRect();
    ctx.assert.ok(own.width > 100 && own.height >= 43.99, `the focused button is a full-size target (${own.width} x ${own.height})`);
    click(quads);
    ctx.assert.equal(panelName(root), "Quads");
    ctx.assert.equal(quads.getAttribute("aria-expanded"), "true");
    ctx.assert.equal(doc.activeElement, panelOf(root).querySelector("h3"), "focus is in the panel, on its heading");
    ctx.assert.ok(list.getBoundingClientRect().width <= 2, "the list is out of sight again");
    pressEscape(root);
    ctx.assert.equal(panelOf(root), null);
    ctx.assert.equal(doc.activeElement, $(root, '[data-action="muscle-open"][data-muscle="quads"]'), "Escape returns focus to the button that opened it");
    click(doc.activeElement); // pressing the same button again opens, then once more closes
    ctx.assert.equal(panelName(root), "Quads");
    click(action(root, "muscle-close"));
    ctx.assert.equal(doc.activeElement, $(root, '[data-action="muscle-open"][data-muscle="quads"]'), "Close returns focus to the button too");
    ctx.assert.equal([...list.querySelectorAll("li")].map((li) => li.textContent).includes("Quads: very high, above target"), true, "the words are the same as before");
    // a tap on the diagram does not take focus away from where it was
    quads.blur();
    tapDiagram(root, 87.4, 144.4);
    ctx.assert.ok(doc.activeElement !== panelOf(root).querySelector("h3"), "a tap does not move focus into the panel");
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body panel: the panel is scrolled into view only when it is not fully visible, smoothly unless reduced motion is asked for", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const win = frame.contentWindow;
    const original = Element.prototype.scrollIntoView;
    const calls = [];
    Element.prototype.scrollIntoView = function (arg) { calls.push({ id: this.id, arg }); };
    const setReduced = (reduced) => { win.matchMedia = (query) => ({ matches: reduced && query.includes("reduce"), media: query }); };
    try {
      setReduced(false);
      tapDiagram(root, ...QUADS);
      ctx.assert.ok(panelOf(root).getBoundingClientRect().bottom <= win.innerHeight, "precondition: the tall frame shows the whole panel");
      ctx.assert.equal(calls.length, 0, "fully visible: no scroll");
      tapDiagram(root, ...QUADS);
      frame.style.height = "700px"; // a phone-sized screen: the diagram alone is 640 px tall
      tapDiagram(root, ...QUADS);
      ctx.assert.ok(panelOf(root).getBoundingClientRect().bottom > win.innerHeight, "precondition: the panel is below the fold");
      ctx.assert.deepEqual(calls, [{ id: "muscle-panel", arg: { block: "nearest", behavior: "smooth" } }], "not fully visible: smooth, nearest");
      tapDiagram(root, ...QUADS);
      calls.length = 0;
      setReduced(true);
      tapDiagram(root, ...QUADS);
      ctx.assert.deepEqual(calls, [{ id: "muscle-panel", arg: { block: "nearest", behavior: "auto" } }], "reduced motion: instant");
    } finally {
      Element.prototype.scrollIntoView = original;
      delete win.matchMedia;
    }
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body panel: the selected outline is solid and heavy, replaces the dashes while selected, and the above-target ring stays a separate shape", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const css = (element) => frame.contentWindow.getComputedStyle(element);
    const group = (muscle) => diagram(root).querySelector(`g[data-muscle="${muscle}"]`);
    ctx.assert.equal(css(group("chest").querySelector(".shape")).strokeDasharray.includes("3"), true, "not trained: dashed before");
    tapDiagram(root, 84, 99);
    ctx.assert.deepEqual(selectedIds(root), ["chest"]);
    ctx.assert.ok(group("chest").classList.contains("neglected"), "still flagged");
    const shape = css(group("chest").querySelector(".shape"));
    ctx.assert.equal(shape.strokeDasharray, "none", "solid while selected");
    ctx.assert.ok(parseFloat(shape.strokeWidth) > 2, `heavy (${shape.strokeWidth})`);
    tapDiagram(root, ...QUADS);
    ctx.assert.deepEqual(selectedIds(root), ["quads"]);
    ctx.assert.equal(css(group("chest").querySelector(".shape")).strokeDasharray.includes("3"), true, "dashed again once it is not selected");
    ctx.assert.equal(group("quads").querySelectorAll(".above-ring").length, 2, "the rings stay");
    const [ring, quad] = [css(group("quads").querySelector(".above-ring")), css(group("quads").querySelector(".shape"))];
    ctx.assert.ok(ring.stroke !== quad.stroke, `the ring (${ring.stroke}) and the selected outline (${quad.stroke}) differ in colour`);
    ctx.assert.ok(parseFloat(quad.strokeWidth) > parseFloat(ring.strokeWidth), "and in weight");
    ctx.assert.equal(diagram(root).querySelectorAll("[style]").length, 0);
    ctx.assert.equal(panelOf(root).querySelectorAll("[style]").length, 0, "no inline style in the panel");
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body panel: a selected muscle has an outline and a second, inner line that is a separate shape, below the hit shapes, taking no taps, and none on any other muscle", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const css = (element) => frame.contentWindow.getComputedStyle(element);
    const group = (muscle) => diagram(root).querySelector(`g[data-muscle="${muscle}"]`);
    ctx.assert.equal(diagram(root).querySelectorAll(".selected-line").length, 0, "none before a tap");
    tapDiagram(root, ...QUADS);
    ctx.assert.equal(diagram(root).querySelectorAll(".selected-line").length, 2, "one per side, on the selected muscle only");
    const lines = [...group("quads").querySelectorAll(".selected-line")];
    ctx.assert.equal(lines.length, 2);
    const children = [...group("quads").children];
    const firstHit = children.indexOf(group("quads").querySelector(".hit"));
    ctx.assert.ok(lines.every((line) => !line.classList.contains("shape") && !line.classList.contains("hit") && children.indexOf(line) < firstHit), "separate shapes, below the hit shapes");
    ctx.assert.ok(lines.every((line) => css(line).pointerEvents === "none" && css(line).fill === "none" && css(line).stroke !== "none"), "no taps, unfilled, stroked");
    ctx.assert.equal(group("quads").querySelectorAll(".shape").length, 2, "the muscle's own shapes are untouched");
    // a tap where the line is still resolves by geometry to the muscle
    tapDiagram(root, 78, 252);
    ctx.assert.equal(panelOf(root), null, "the same muscle again closes it");
    ctx.assert.equal(diagram(root).querySelectorAll(".selected-line").length, 0, "closing removes the lines");
    tapDiagram(root, ...QUADS);
    tapDiagram(root, 87.7, 237);
    ctx.assert.equal(group("quads").querySelectorAll(".selected-line").length, 0, "selecting another muscle moves them");
    ctx.assert.equal(group("adductors").querySelectorAll(".selected-line").length, 2);
    ctx.assert.deepEqual(selectedIds(root), ["adductors"]);
    // switching view with the muscle kept (forearms are on both views) draws it again
    tapDiagram(root, 43, 153);
    await showView(root, "back");
    ctx.assert.equal(group("forearms").querySelectorAll(".selected-line").length, 2, "kept over a change of view");
    ctx.assert.equal(diagram(root).querySelectorAll(".selected-line").length, 2);
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body panel: in this colour scheme (the suite is run in light and in dark) the selected muscle's two lines contrast with its fill at every shade, and the inner one at the darkest; the ring stays a third, different element", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const win = frame.contentWindow;
    const css = (element) => win.getComputedStyle(element);
    const group = (muscle) => diagram(root).querySelector(`g[data-muscle="${muscle}"]`);
    const rgb = (text) => text.match(/[\d.]+/g).slice(0, 3).map(Number);
    const luminance = (colour) => {
      const [r, g, b] = colour.map((value) => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const page = rgb(css(frame.contentDocument.body).backgroundColor);
    const scheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    // levels in this data: quads 5, adductors 3, forearms 1, calves 0
    for (const [muscle, x, y, level] of [["quads", 78, 252, 5], ["adductors", 87.7, 237, 3], ["forearms", 43, 153, 1], ["calves", 78, 336, 0]]) {
      tapDiagram(root, x, y);
      const g = group(muscle);
      ctx.assert.ok(g.classList.contains(`level-${level}`));
      const shape = css(g.querySelector(".shape"));
      const alpha = parseFloat(shape.fillOpacity);
      const fill = rgb(shape.fill);
      const effective = fill.map((value, i) => value * alpha + page[i] * (1 - alpha)); // the fill as seen on the page
      const outline = contrast(rgb(shape.stroke), effective);
      const inner = contrast(rgb(css(g.querySelector(".selected-line")).stroke), effective);
      if (Math.max(outline, inner) < 3) throw new Error(`${scheme}, ${muscle} (level ${level}): outline ${outline.toFixed(2)}, inner line ${inner.toFixed(2)}`);
      if (level === 5) {
        if (css(g.querySelector(".selected-line")).stroke === shape.fill) throw new Error(`${scheme}: the inner line is the colour of the level-5 fill`);
        if (inner < 3) throw new Error(`${scheme}: inner line against the level-5 fill is ${inner.toFixed(2)}`);
      }
      tapDiagram(root, x, y);
    }
    // selected and above the target at once (quads): outline, inner line and ring are three different things
    tapDiagram(root, ...QUADS);
    const g = group("quads");
    const [shape, ring, line] = ["shape", "above-ring", "selected-line"].map((name) => g.querySelector(`.${name}`));
    ctx.assert.ok(g.querySelectorAll(".above-ring").length === 2 && g.querySelectorAll(".selected-line").length === 2 && g.classList.contains("selected") && g.classList.contains("above"));
    ctx.assert.ok(shape !== ring && shape !== line && ring !== line, "three elements");
    const [shapeBox, ringBox, lineBox] = [shape, ring, line].map((element) => element.getBBox());
    ctx.assert.ok(ringBox.width > shapeBox.width && lineBox.width < shapeBox.width, "the ring is outside the muscle and the inner line inside it");
    ctx.assert.ok(css(ring).stroke !== css(line).stroke, `the ring (${css(ring).stroke}) and the inner line (${css(line).stroke}) differ in colour`);
    ctx.assert.ok(css(ring).stroke !== css(shape).stroke || parseFloat(css(shape).strokeWidth) > parseFloat(css(ring).strokeWidth), "and the ring differs from the outline in colour or weight");
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body panel: at 320 px an open panel fits the width, with a long exercise name, and nothing scrolls sideways", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const page = frame.contentDocument.documentElement;
    for (const [view, x, y] of [["front", ...QUADS], ["front", 62, 80]]) {
      await showView(root, view);
      tapDiagram(root, x, y);
      const box = panelOf(root).getBoundingClientRect();
      ctx.assert.ok(box.left >= 0 && box.right <= page.clientWidth + 0.5, `${panelName(root)}: panel ${box.left} to ${box.right} in a ${page.clientWidth} px page`);
      ctx.assert.ok(page.scrollWidth <= page.clientWidth, `${panelName(root)}: no sideways scroll`);
      ctx.assert.ok(action(root, "muscle-close").getBoundingClientRect().height >= 36, "the Close button is a real target");
    }
    await showView(root, "back");
    tapDiagram(root, 71.3, 80.5);
    ctx.assert.ok(panelOf(root).textContent.includes(LONG_NAME), "the long name is listed");
    ctx.assert.ok(page.scrollWidth <= page.clientWidth, "a long name wraps");
  }, {
    width: 320,
    prepare: async (store) => {
      await seedBodyWorkouts(store);
      await store.saveExercise(createExercise({ id: "long-name", name: LONG_NAME, primaryMuscles: ["traps"], secondaryMuscles: [], equipmentTags: ["bodyweight"], isCustom: true }));
      await store.saveWorkoutWithDetails({ id: "bw-long", startedAt: new Date(Date.now() - DAY_MS).toISOString(), endedAt: new Date(Date.now() - DAY_MS + 1000).toISOString() }, [{ id: "bw-long-e", workoutId: "bw-long", exerciseId: "long-name", order: 0 }], [{ id: "bw-long-s0", entryId: "bw-long-e", order: 0, reps: 5, weightValue: 50, weightUnit: "kg", isWarmup: false, completedAt: new Date(Date.now() - DAY_MS + 500).toISOString() }]);
    },
  });
});
const LONG_NAME = "Supercalifragilisticexpialidocious_with_no_spaces_to_break_the_line_at_all";

rule("body panel: the Top set row, the e1RM graph inside the panel, a single session as a dot, the stall line in the accent, and the rows' staggered fade (none when reduced)", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const win = frame.contentWindow;
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    click($(root, '[data-action="muscle-open"][data-muscle="biceps"]'));
    const top = region(panelOf(root), "muscle-top-set");
    ctx.assert.equal(top.querySelector("p").textContent, "Top set: Dumbbell curl, 5 reps · 50 kg");
    const [plot, panelBox] = [region(panelOf(root), "muscle-e1rm").getBoundingClientRect(), panelOf(root).getBoundingClientRect()];
    ctx.assert.ok(plot.width > 0 && plot.left >= panelBox.left && plot.right <= panelBox.right, "the graph is inside the panel");
    ctx.assert.equal(dots(root), 4, "one dot per session");
    const stall = region(panelOf(root), "muscle-stall");
    ctx.assert.equal(stall.textContent, "Stalled: Dumbbell curl has not progressed in 4 sessions.");
    const rows = [...panelOf(root).children];
    const colours = rows.map((row) => win.getComputedStyle(row).color);
    ctx.assert.equal(colours.filter((c) => c === win.getComputedStyle(stall).color).length, 1, "only the stall line has its colour");
    ctx.assert.ok(region(panelOf(root), "muscle-weighted").textContent.length > 0, "the rows above are still there");
    const indexes = rows.map((row) => Number(win.getComputedStyle(row).getPropertyValue("--i") || 0));
    ctx.assert.ok(indexes.every((i, k) => k === 0 || i > indexes[k - 1]), `each row has a later index: ${indexes}`);
    for (const row of rows) expectMotion(win, { element: row, seconds: motionSeconds(win, row) }, `panel row ${row.dataset.region ?? row.className}`);
    click(action(root, "muscle-close"));
    click($(root, '[data-action="muscle-open"][data-muscle="chest"]'));
    ctx.assert.equal(region(panelOf(root), "muscle-top-set").textContent, "Top set: Barbell Bench Press, 5 reps · 50 kg", "one session: text only");
    ctx.assert.equal(dots(root), 1, "one session: a dot");
    ctx.assert.equal(graphOf(root).querySelector("polyline"), null, "one session: no line");
    ctx.assert.ok(graphOf(root).textContent.includes("Not enough sessions"));
    ctx.assert.equal(region(panelOf(root), "muscle-stall"), null);
    click(action(root, "muscle-close"));
    await showView(root, "back");
    click($(root, '[data-action="muscle-open"][data-muscle="lats"]'));
    ctx.assert.equal(region(panelOf(root), "muscle-top-set").textContent, "Top set: no sets in the last 28 days");
    ctx.assert.equal(graphOf(root).textContent, "Not enough sessions", "no exercise at all: the text only");
    ctx.assert.equal(graphOf(root).querySelector("svg"), null);
  }, {
    width: 320,
    prepare: async (store) => {
      await seedBodyWorkouts(store);
      // three more curl sessions of 50 kg x 5 before the one a day ago: 4 sessions, no gain
      for (const days of [16, 12, 8]) {
        const id = `bw-curl-${days}`;
        const at = (d) => new Date(Date.now() - d * DAY_MS).toISOString();
        await store.saveWorkoutWithDetails({ id, startedAt: at(days + 0.02), endedAt: at(days) }, [{ id: `${id}-e`, workoutId: id, exerciseId: "bw-dumbbell-curl", order: 0 }], [{ id: `${id}-s0`, entryId: `${id}-e`, order: 0, reps: 5, weightValue: 50, weightUnit: "kg", isWarmup: false, completedAt: at(days + 0.01) }]);
      }
    },
  });
});

rule("body panel: the weekly and change tiles, the guide under the weekly number, and the graph's line from 2 sessions", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    const inPanel = (name) => region(panelOf(root), name);
    tapDiagram(root, ...QUADS);
    ctx.assert.equal(inPanel("muscle-weekly-value").textContent, "22", "the number alone");
    ctx.assert.equal(inPanel("muscle-weekly-delta"), null, "no change figure: the 7 days before had no sets");
    ctx.assert.ok(inPanel("muscle-weighted").classList.contains("visually-hidden") && inPanel("muscle-position").textContent === "Above the default target", "the range state is kept for screen readers");
    const guide = inPanel("muscle-guide");
    ctx.assert.equal(guide.textContent, "guide 10–20");
    ctx.assert.ok(guide.getBoundingClientRect().top >= inPanel("muscle-weekly-value").getBoundingClientRect().bottom, "under the number");
    // no sets this week and no trend: the value is 0, there is no delta
    tapDiagram(root, 84, 99);
    ctx.assert.equal(inPanel("muscle-weekly-value").textContent, "0");
    tapDiagram(root, 78, 336);
    ctx.assert.equal(inPanel("muscle-weekly-delta").textContent, "-5 vs last wk", "calves: 0 now, 5 the week before");
    // biceps: 2 curl sessions, a line; triceps: 3 pushdown sessions
    click($(root, '[data-action="muscle-open"][data-muscle="biceps"]'));
    ctx.assert.ok(dots(root) === 2 && graphOf(root).querySelector("polyline") !== null, "2 sessions: a line");
    click(action(root, "muscle-close"));
    await showView(root, "back");
    click($(root, '[data-action="muscle-open"][data-muscle="triceps"]'));
    ctx.assert.equal(dots(root), 3, "3 sessions");
    ctx.assert.deepEqual(["graph-max", "graph-min"].map((name) => inPanel(name).textContent), ["128.6 lb", "128.6 lb"], "labelled with the unit");
    ctx.assert.ok([inPanel("graph-first"), inPanel("graph-last")].every((el) => /^\d{4}-\d\d-\d\d$/.test(el.textContent)) && inPanel("graph-first").textContent < inPanel("graph-last").textContent, "first and last dates");
    // triceps: 2 sets now, 1 the week before: the change with its sign
    ctx.assert.equal(inPanel("muscle-weekly-value").textContent, "2");
    ctx.assert.equal(inPanel("muscle-weekly-delta").textContent, "+1 vs last wk");
  }, {
    width: 390,
    prepare: async (store) => {
      await seedBodyWorkouts(store);
      await store.saveExercise(createExercise({ id: "pushdown-test", name: "Pushdown test", primaryMuscles: ["triceps"], secondaryMuscles: [], equipmentTags: ["cable"], isCustom: true }));
      const at = (d) => new Date(Date.now() - d * DAY_MS).toISOString();
      const session = async (id, days, exerciseId) => store.saveWorkoutWithDetails({ id, startedAt: at(days + 0.02), endedAt: at(days) }, [{ id: `${id}-e`, workoutId: id, exerciseId, order: 0 }], [{ id: `${id}-s0`, entryId: `${id}-e`, order: 0, reps: 5, weightValue: 50, weightUnit: "kg", isWarmup: false, completedAt: at(days + 0.01) }]);
      await session("bw-curl-2", 6, "bw-dumbbell-curl");
      for (const days of [9, 5, 3]) await session(`bw-push-${days}`, days, "pushdown-test");
    },
  });
});

// Chest this week: Press A 3 sets, Press B 1 set, one session each before that, and a fly as secondary credit.
const seedChestRows = async (store) => {
  await store.setPreferredUnit("kg");
  const add = (id, name, primaryMuscles, secondaryMuscles = [], extra = {}) => store.saveExercise(createExercise({ id, name, primaryMuscles, secondaryMuscles, equipmentTags: ["cable"], isCustom: true, ...extra }));
  await add("press-a", "Press A", ["chest"]);
  await add("press-b", "Press B", ["chest"]);
  await add("dips", "Dips", ["triceps"], ["chest"]);
  const at = (d) => new Date(Date.now() - d * DAY_MS).toISOString();
  const save = (id, days, exerciseId, count, weightValue) => store.saveWorkoutWithDetails(
    { id, startedAt: at(days + 0.02), endedAt: at(days) },
    [{ id: `${id}-e`, workoutId: id, exerciseId, order: 0 }],
    Array.from({ length: count }, (_, order) => ({ id: `${id}-s${order}`, entryId: `${id}-e`, order, reps: 5, weightValue, weightUnit: "kg", isWarmup: false, completedAt: at(days + 0.01) })),
  );
  await save("a-old", 12, "press-a", 1, 60);
  await save("a-new", 1, "press-a", 3, 66);
  await save("b-new", 2, "press-b", 1, 30);
  await save("dips-new", 3, "dips", 2, 20);
};
const rowFor = (root, id) => panelOf(root).querySelector(`[data-action="muscle-exercise"][data-exercise-id="${id}"]`);
const pressedRows = (root) => rowButtons(root).filter((row) => row.getAttribute("aria-pressed") === "true").map((row) => row.dataset.exerciseId);
const openChest = async (root) => {
  await goToTab(root, "body");
  await waitFor(() => diagram(root), "the diagram");
  click($(root, '[data-action="muscle-open"][data-muscle="chest"]'));
  await waitFor(() => panelOf(root)?.dataset.state === "ready", "the panel");
};

rule("body panel: the contribution rows add up to the weekly sets; the top exercise is selected; a tap or a real key press on a row redraws the graph and keeps focus", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openChest(root);
    // 3 + 1 + 2 x 0.5 = 5 weighted sets: 60 %, 20 %, 20 %
    ctx.assert.equal(region(panelOf(root), "muscle-weekly-value").textContent, "5");
    ctx.assert.deepEqual(rowsOf(root), [["Press A", "3 sets, 3 weighted", "60%"], ["Press B", "1 set, 1 weighted", "20%"], ["Dips", "2 sets, 1 weighted", "20%"]]);
    ctx.assert.deepEqual(rowButtons(root).map((row) => row.querySelector(".share-bar .fill").getAttribute("width")), ["60", "20", "20"]);
    // the elements were made by the page's document, so the check is by tag name, not instanceof the frame's class
    ctx.assert.deepEqual(rowButtons(root).map((row) => [row.tagName, row.type]), [["BUTTON", "button"], ["BUTTON", "button"], ["BUTTON", "button"]], "real buttons");
    ctx.assert.ok(rowButtons(root).every((row) => row.getBoundingClientRect().height >= 43.99), "at least 44 px high");
    ctx.assert.deepEqual(pressedRows(root), ["press-a"], "the default is the top exercise");
    ctx.assert.equal(graphOf(root).dataset.exercise, "press-a");
    ctx.assert.equal(dots(root), 2);
    const line = () => graphOf(root).innerHTML;
    const before = line();
    const press = rowFor(root, "press-b");
    press.focus();
    click(press);
    ctx.assert.ok(line() !== before && graphOf(root).textContent.includes("Press B"), "the graph is redrawn");
    ctx.assert.equal(dots(root), 1);
    ctx.assert.deepEqual(pressedRows(root), ["press-b"]);
    ctx.assert.equal(root.ownerDocument.activeElement, press, "focus stays on the tapped row");
    ctx.assert.ok(press.isConnected && press.tabIndex === 0, "the same row, in the tab order");
    if (typeof window.apogeeKey !== "function") {
      layoutMeasures.push("contribution rows: real Enter and Space presses were NOT sent (the page was not run by tools/drive.mjs)");
      return;
    }
    for (const [key, id] of [["Enter", "press-a"], ["Space", "press-b"]]) {
      // the app is in a frame here: the frame has to hold the page's focus for the key to reach the row
      rowFor(root, id).focus();
      window.apogeeKey(key);
      await waitFor(() => graphOf(root).dataset.exercise === id, `a real ${key} press to select ${id}`);
      ctx.assert.deepEqual(pressedRows(root), [id]);
      ctx.assert.equal(root.ownerDocument.activeElement, rowFor(root, id));
    }
  }, { prepare: seedChestRows, width: 390 });
});

rule("body panel: a cardio custom exercise adds no row; a custom timed exercise gets a row and no graph points", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openChest(root);
    ctx.assert.deepEqual(rowsOf(root), [["Sled hold", "1 set, 1 weighted", "100%"]]);
    ctx.assert.equal(dots(root), 0);
    ctx.assert.ok(graphOf(root).textContent.includes("Sled hold") && graphOf(root).textContent.includes("Not enough sessions"));
  }, {
    width: 390,
    prepare: async (store) => {
      const at = (d) => new Date(Date.now() - d * DAY_MS).toISOString();
      for (const [id, name, extra] of [["run", "Uphill run", { baseMovementId: "cardio" }], ["sled", "Sled hold", {}]]) {
        await store.saveExercise(createExercise({ id, name, primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: ["other"], isCustom: true, ...extra }));
        await store.saveWorkoutWithDetails({ id: `w-${id}`, startedAt: at(1.02), endedAt: at(1) }, [{ id: `${id}-e`, workoutId: `w-${id}`, exerciseId: id, order: 0 }], [{ id: `${id}-s`, entryId: `${id}-e`, order: 0, durationSeconds: 60, weightValue: 50, weightUnit: "kg", isWarmup: false, completedAt: at(1.01) }]);
      }
    },
  });
});

rule("body panel: at 320 px the three tiles, the graph and the rows stay inside the panel and nothing scrolls sideways", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await openChest(root);
    panelOf(root).getAnimations({ subtree: true }).forEach((a) => a.finish());
    const box = panelOf(root).getBoundingClientRect();
    const tiles = [...panelOf(root).querySelectorAll(".tile")];
    ctx.assert.equal(tiles.length, 3, "chest is in a pair");
    for (const el of [...tiles, region(panelOf(root), "muscle-e1rm"), graphOf(root), ...rowButtons(root)]) {
      const own = el.getBoundingClientRect();
      ctx.assert.ok(own.width > 0 && own.left >= box.left && own.right <= box.right, `${el.getAttribute("class")}: ${own.left} to ${own.right} in ${box.left} to ${box.right}`);
    }
    for (const el of [...tiles, graphOf(root)]) ctx.assert.ok(el.scrollWidth <= el.clientWidth, `${el.getAttribute("class")}: ${el.scrollWidth} in ${el.clientWidth}`);
    const page = frame.contentDocument.documentElement;
    ctx.assert.ok(page.scrollWidth <= page.clientWidth, "no sideways scroll");
  }, { prepare: seedChestRows, width: 320 });
});

// ---- the Body tab's 3D figure (src/ui/body-3d.js) ----
//
// These rules mount the app with the real 3D loader. The viewer is one per page, like the app's, so it is shared by
// every rule here: each one starts on the Body tab with the test clock on (nothing moves until step), the figure turned
// to the front and nothing selected, and hands the clock back at the end.

const stage3d = (root) => region(root, "body-3d");
async function open3d(root) {
  await goToTab(root, "body", 20000); // a machine without a graphics card can be slow here, and one rule that gives up costs every later one its figure
  const viewer = await loadBody3d();
  for (const part of [$(root, "#view"), $(root, "#view > section.view")]) for (const one of part.getAnimations()) one.finish(); // sizes read while the page moves are off by a hair (43.99997 for 44)
  await waitFor(() => stage3d(root)?.querySelector("canvas") === viewer.canvas, "the 3D figure on the stage", 20000);
  await waitFor(() => viewer.stats().loaded, "the first frame", 15000);
  viewer.useTestClock(true);
  viewer.turnTo("front");
  viewer.step(500); // load-in, turn and any unzoom from an earlier rule are over
  return viewer;
}
// A tap as the browser sends it: pointer down and up at one point, then the click.
function tap3d(viewer, { x, y }) {
  for (const type of ["pointerdown", "pointerup"]) viewer.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 7, isPrimary: true, clientX: x, clientY: y, bubbles: true }));
  viewer.canvas.dispatchEvent(new MouseEvent("click", { clientX: x, clientY: y, bubbles: true }));
}
const with3d = async (ctx, body, options) => {
  let viewer = null;
  try {
    await withApp(ctx, async (args) => {
      viewer = await open3d(args.root);
      try {
        await body({ ...args, viewer });
      } finally {
        // The canvas back to this page before the frame is removed: a WebGL canvas whose document is destroyed loses
        // its context, which never happens in the app (one page, no frames). The next rule's stage takes it again.
        document.adoptNode(viewer.canvas);
      }
    }, { prepare: seedBodyWorkouts, width: 390, body3d: loadBody3d, ...options });
  } finally {
    viewer?.useTestClock(false);
  }
};

rule("body 3d: the figure replaces the diagram; a tap picks the muscle by its id and opens its panel; tap again, Escape and Close close it; the list opens it too and focus goes in and back", async (ctx) => {
  await with3d(ctx, async ({ root, app, frame, viewer }) => {
    ctx.assert.equal(diagram(root), null, "no 2D diagram");
    ctx.assert.equal(viewer.canvas.getAttribute("role"), "img");
    ctx.assert.ok(viewer.canvas.getAttribute("aria-label").includes("last 7 days"), "the canvas has an accessible label");
    const credit = region(root, "body-credit").querySelector("a");
    ctx.assert.equal(credit.textContent, "3D model: ecorche, Z-Anatomy, BodyParts3D · CC BY-SA 4.0");
    ctx.assert.ok(credit.getAttribute("href") === "./assets/body/rank-body-LICENSE.txt" && credit.target === "_blank", "the credit opens the local licence in a new tab");
    const point = viewer.pointOn("quads");
    ctx.assert.ok(point !== null, "the quads are on screen");
    tap3d(viewer, point);
    ctx.assert.equal(panelName(root), "Quads");
    ctx.assert.equal(panelOf(root).dataset.muscle, "quads");
    ctx.assert.equal(app.state.body.selected, "quads");
    ctx.assert.equal(viewer.state().selected, "quads", "the figure marks it");
    tap3d(viewer, point); // the clock stands still, so the view has not zoomed yet: the same muscle
    ctx.assert.equal(panelOf(root), null, "the same muscle again closes it");
    ctx.assert.equal(viewer.state().selected, null);
    tap3d(viewer, point);
    pressEscape(root);
    ctx.assert.equal(panelOf(root), null, "Escape closes it");
    tap3d(viewer, point);
    click(action(root, "muscle-close"));
    ctx.assert.equal(panelOf(root), null, "Close closes it");
    tap3d(viewer, point);
    tap3d(viewer, viewer.emptyPoint()); // with reduced motion the view is already zoomed, so a corner may be near a muscle
    ctx.assert.equal(panelOf(root), null, "a tap on the empty background closes it");
    const doc = frame.contentDocument;
    const quads = $(root, '[data-action="muscle-open"][data-muscle="quads"]');
    click(quads);
    ctx.assert.equal(viewer.state().selected, "quads", "the list selects on the figure");
    ctx.assert.equal(doc.activeElement, panelOf(root).querySelector("h3"), "focus goes into the panel");
    click(action(root, "muscle-close"));
    ctx.assert.equal(doc.activeElement, quads, "and back to the list button");
    ctx.assert.equal(viewer.state().selected, null);
  });
});

rule("body 3d: the list has every muscle once with its status in words, and the figure gets the same status: below, in range, above, or none", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    const items = [...region(root, "body-list").querySelectorAll("button")];
    ctx.assert.equal(items.length, 19, "20 muscles, the neck inside traps");
    ctx.assert.equal(new Set(items.map((b) => b.dataset.muscle)).size, 19, "each once");
    const texts = items.map((b) => b.textContent);
    for (const line of ["Quads: above target", "Glutes: in target range", "Hamstrings: below target", "Traps and neck: below target",
      "Calves: no sets in the last 7 days", "Chest: no sets in the last 7 days, not trained in 3 weeks"]) {
      ctx.assert.ok(texts.includes(line), `the list says "${line}"`);
    }
    const { status } = viewer.state();
    ctx.assert.deepEqual([status.quads, status.glutes, status.hamstrings, status.traps, status.neck, status.calves, status.chest],
      [[0, 0, 1], [0, 1, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0], [0, 0, 0], [0, 0, 0]], "over, in, under, traps and neck under, and no colour for none");
  });
});

const listText = (root, muscle) => $(root, `[data-action="muscle-open"][data-muscle="${muscle}"]`).textContent;

rule("weekly target, 3d: the guide line opens it; each tap saves, and the number, label, dot, figure and list change together without a redraw; the default comes back with Reset", async (ctx) => {
  await with3d(ctx, async ({ root, frame, store, viewer }) => {
    const part = (name) => region(panelOf(root), name);
    const press = (name) => click(action(panelOf(root), name));
    click($(root, '[data-action="muscle-open"][data-muscle="quads"]'));
    const panel = panelOf(root);
    ctx.assert.equal(part("muscle-guide").textContent, "guide 10–20");
    ctx.assert.ok(part("target-editor").inert, "closed at first");
    press("target-open");
    ctx.assert.ok(!part("target-editor").inert && action(panel, "target-open").getAttribute("aria-expanded") === "true");
    ctx.assert.ok(action(panel, "target-reset").getAttribute("aria-disabled") === "true", "nothing to reset yet");
    const up = action(panel, "target-max-up");
    up.focus();
    for (let i = 0; i < 4; i += 1) click(up); // quick taps, none awaited: 24
    ctx.assert.equal(part("target-max").textContent, "24", "the number follows the taps at once");
    await waitFor(() => part("muscle-guide").textContent === "target 10–24", "all four taps saved");
    ctx.assert.deepEqual(await store.getMuscleTargets(), { quads: { min: 10, max: 24 } });
    ctx.assert.equal(part("muscle-status").textContent, "in target range", "22 sets");
    ctx.assert.equal(part("muscle-position").textContent, "Within your target");
    ctx.assert.equal(panel.closest(".muscle-sheet").dataset.status, "in");
    ctx.assert.deepEqual(viewer.state().status.quads, [0, 1, 0], "the figure's colour");
    ctx.assert.equal(listText(root, "quads"), "Quads: in target range");
    ctx.assert.equal(listText(root, "hamstrings"), "Hamstrings: below target", "the others keep theirs");
    ctx.assert.ok(panelOf(root) === panel && frame.contentDocument.activeElement === up, "nothing was redrawn and focus stayed");
    press("target-reset");
    await waitFor(() => part("muscle-guide").textContent === "guide 10–20", "the default again");
    ctx.assert.deepEqual(await store.getMuscleTargets(), {});
    ctx.assert.deepEqual([part("muscle-status").textContent, viewer.state().status.quads], ["above target", [0, 0, 1]]);
    ctx.assert.equal(panelOf(root), panel, "the panel stayed open");
  });
});

rule("weekly target, 3d: lowest and highest push each other and stop at the ends; every muscle only after the question; the targets are there after leaving Body", async (ctx) => {
  await with3d(ctx, async ({ root, frame, store, viewer }) => {
    const part = (name) => region(panelOf(root), name);
    const press = (name) => click(action(panelOf(root), name));
    const numbers = () => [part("target-min").textContent, part("target-max").textContent];
    await store.setMuscleTarget("quads", { min: 1, max: 2 });
    await goToTab(root, "history");
    await goToTab(root, "body");
    await waitFor(() => region(root, "body-list") !== null, "Body again");
    click($(root, '[data-action="muscle-open"][data-muscle="quads"]'));
    press("target-open");
    ctx.assert.deepEqual(numbers(), ["1", "2"], "read back");
    press("target-max-down"); press("target-max-down"); press("target-max-down");
    ctx.assert.deepEqual(numbers(), ["1", "1"], "highest stops at 1");
    ctx.assert.equal(action(panelOf(root), "target-max-down").getAttribute("aria-disabled"), "true");
    press("target-min-up");
    ctx.assert.deepEqual(numbers(), ["2", "2"], "lowest pushes highest");
    press("target-min-down"); press("target-min-down"); press("target-min-down");
    ctx.assert.deepEqual(numbers(), ["0", "2"], "lowest stops at 0");
    press("target-all");
    ctx.assert.ok(part("target-confirm").textContent.includes("Use 0–2 for all 19 muscles?"));
    ctx.assert.equal(frame.contentDocument.activeElement, action(panelOf(root), "target-all-cancel"), "Cancel has focus");
    press("target-all-cancel");
    ctx.assert.ok(part("target-confirm").inert);
    await waitFor(() => part("muscle-guide").textContent === "target 0–2", "saved");
    ctx.assert.deepEqual(Object.keys(await store.getMuscleTargets()), ["quads"], "Cancel changed no other muscle");
    press("target-all");
    press("target-all-confirm");
    await waitFor(() => listText(root, "hamstrings") === "Hamstrings: above target" || listText(root, "glutes") === "Glutes: above target", "the others follow");
    ctx.assert.equal(Object.keys(await store.getMuscleTargets()).length, 19);
    ctx.assert.deepEqual(viewer.state().status.glutes, [0, 0, 1]);
  });
});

rule("weekly target, 3d: at 320 px the editor fits the sidebar with 44 px buttons, and a failed save says so and keeps the app's target", async (ctx) => {
  await with3d(ctx, async ({ root, services }) => {
    click($(root, '[data-action="muscle-open"][data-muscle="quads"]'));
    click(action(panelOf(root), "target-open"));
    const sheet = region(panelOf(root), "muscle-scroll");
    ctx.assert.ok(sheet.scrollWidth <= sheet.clientWidth, "nothing runs out of the sidebar");
    const side = sheet.getBoundingClientRect();
    for (const item of region(panelOf(root), "target-editor").querySelectorAll("button")) {
      const box = item.getBoundingClientRect();
      if (box.width === 0) continue; // hidden
      ctx.assert.ok(box.height >= 43.99 && box.width >= 43.99 && box.left >= side.left && box.right <= side.right, `${item.dataset.action}: ${box.width} x ${box.height}`);
    }
    services.logger.setMuscleTarget = async () => { throw new Error("disk full"); };
    click(action(panelOf(root), "target-min-up"));
    const error = region(panelOf(root), "target-editor").querySelector(".error");
    await waitFor(() => !error.hidden, "the error");
    ctx.assert.equal(error.textContent, "The target was not saved: disk full");
    ctx.assert.equal(region(panelOf(root), "muscle-guide").textContent, "guide 10–20");
    ctx.assert.equal(region(panelOf(root), "target-min").textContent, "10", "the number goes back to what is stored");
  }, { width: 320 });
});

rule("weekly target, 3d: smooth on a phone: opening moves only transforms, a tap never changes the card's height, and the figure is drawn again only when a colour changes; with reduced motion nothing moves", async (ctx) => {
  await with3d(ctx, async ({ root, frame, viewer }) => {
    const win = frame.contentWindow;
    const part = (name) => region(panelOf(root), name);
    click($(root, '[data-action="muscle-open"][data-muscle="quads"]'));
    const editor = part("target-editor");
    const graph = part("muscle-graph");
    const slides = () => [editor.firstElementChild, graph].map((element) => element.getAnimations().filter((a) => a.id === "slide"));
    const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const opener = action(panelOf(root), "target-open");
    click(opener);
    const height = editor.offsetHeight;
    ctx.assert.ok(height > 150, "open at its full height at once: no frame lays it out again");
    if (reduced) ctx.assert.deepEqual(slides().map((list) => list.length), [0, 0], "reduced motion: at once");
    else {
      ctx.assert.deepEqual(slides().map((list) => list.length), [1, 1], "the card and what is under it slide");
      for (const [slide] of slides()) for (const key of slide.effect.getKeyframes()) ctx.assert.ok(!("height" in key || "gridTemplateRows" in key || "marginTop" in key), "no property that needs a layout");
      click(opener);
      click(opener);
      ctx.assert.deepEqual(slides().map((list) => list.length), [1, 1], "quick taps never pile slides up");
    }
    await waitFor(() => slides().flat().length === 0, "the slide is over");
    for (let i = 0; i < 3; i += 1) await new Promise((done) => win.requestAnimationFrame(done)); // the stage's size is reported once, after it is drawn
    viewer.step(500); // the zoom to the quads is over
    viewer.step(16);
    const before = viewer.stats().draws; // the test clock stands still: a wanted drawing is made at the next step
    click(action(panelOf(root), "target-max-up")); // 21: 22 sets are still above
    await waitFor(() => part("muscle-guide").textContent === "target 10–21", "saved");
    viewer.step(16);
    ctx.assert.equal(viewer.stats().draws, before, "no colour changed: the figure is not drawn again");
    ctx.assert.equal(editor.offsetHeight, height, "Reset is there from the start, so nothing moves under a finger");
    click(action(panelOf(root), "target-max-up")); // 22: in range
    await waitFor(() => part("muscle-status").textContent === "in target range", "the label");
    viewer.step(16);
    ctx.assert.ok(viewer.stats().draws > before, "the new colour is drawn");
  });
});

rule("weekly target, 2d: the diagram's shade and ring, the panel and the list follow the new target, and the diagram still takes taps", async (ctx) => {
  await withApp(ctx, async ({ root, store }) => {
    await goToTab(root, "body");
    await waitFor(() => diagram(root), "the diagram");
    tapDiagram(root, ...QUADS);
    const quads = () => diagram(root).querySelector('g[data-muscle="quads"]');
    ctx.assert.ok(quads().classList.contains("above") && quads().classList.contains("level-5"));
    click(action(panelOf(root), "target-open"));
    const up = action(panelOf(root), "target-max-up");
    for (let i = 0; i < 20; i += 1) click(up);
    await waitFor(() => region(panelOf(root), "muscle-guide").textContent === "target 10–40", "saved");
    ctx.assert.ok(!quads().classList.contains("above") && quads().classList.contains("level-3") && quads().classList.contains("selected"), "22 of 40 is the middle shade, still selected");
    ctx.assert.equal(region(panelOf(root), "muscle-position").textContent, "Within your target");
    ctx.assert.equal(listText(root, "quads"), "Quads: medium");
    ctx.assert.deepEqual(await store.getMuscleTargets(), { quads: { min: 10, max: 40 } });
    tapDiagram(root, ...QUADS);
    ctx.assert.equal(panelOf(root), null, "a tap on the new drawing closes it");
  }, { prepare: seedBodyWorkouts, width: 390 });
});

rule("body 3d: a tap on the neck selects traps, marks and frames both, and opens Traps and neck; Back turns the figure and keeps it", async (ctx) => {
  await with3d(ctx, async ({ root, app, viewer }) => {
    tap3d(viewer, viewer.pointOn("neck"));
    ctx.assert.equal(panelName(root), "Traps and neck");
    ctx.assert.equal(panelOf(root).dataset.muscle, "traps");
    ctx.assert.equal(app.state.body.selected, "traps");
    ctx.assert.deepEqual(viewer.state().framed, ["neck", "traps"], "framed together");
    viewer.step(400);
    ctx.assert.deepEqual(viewer.state().weights, { neck: 1, traps: 1 }, "both marked, nothing else");
    click($(root, '[data-action="body-view"][data-view="back"]'));
    viewer.step(400);
    ctx.assert.ok(Math.abs(Math.abs(viewer.state().turn) - 180) < 1, `turned to the back (${viewer.state().turn})`);
    ctx.assert.deepEqual([...root.querySelectorAll('[data-action="body-view"]')].map((b) => b.getAttribute("aria-pressed")), ["false", "true"]);
    ctx.assert.equal(panelName(root), "Traps and neck", "the selection stays over Back");
    tap3d(viewer, viewer.pointOn("traps"));
    ctx.assert.equal(panelOf(root), null, "the traps are the same muscle: a tap closes it");
  });
});

rule("body 3d: without 3D (no WebGL, a failed import, or a context gone for good) the 2D diagram is drawn and works, for the rest of the session", async (ctx) => {
  for (const loader of [() => Promise.reject(new Error("no WebGL")), () => Promise.resolve({ gone: true })]) {
    let calls = 0;
    await withApp(ctx, async ({ root, app }) => {
      await goToTab(root, "body");
      await waitFor(() => diagram(root), "the 2D diagram");
      ctx.assert.equal(stage3d(root), null, "no 3D stage left");
      ctx.assert.equal(app.state.body.flat, true);
      tapDiagram(root, ...QUADS);
      ctx.assert.equal(panelName(root), "Quads", "a tap on the 2D diagram opens the panel");
      ctx.assert.equal(region(root, "body-list").querySelectorAll("button").length, FRONT_MUSCLES.length, "the 2D list, per view");
      await goToTab(root, "settings");
      await goToTab(root, "body");
      await waitFor(() => diagram(root), "the 2D diagram again");
      ctx.assert.equal(calls, 1, "3D is not tried again");
    }, { prepare: seedBodyWorkouts, width: 390, body3d: () => { calls += 1; return loader(); } });
  }
});

rule("body 3d: leaving and coming back to Body many times keeps one canvas and one WebGL context, and nothing is drawn while away", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    viewer.useTestClock(false);
    const canvas = viewer.canvas;
    for (let i = 0; i < 5; i++) {
      await goToTab(root, i % 2 === 0 ? "settings" : "history");
      await new Promise((resolve) => setTimeout(resolve, 100)); // a few frames
      ctx.assert.equal(viewer.stats().drawing, false, "no frame is asked for while the tab is away");
      const draws = viewer.stats().draws;
      await new Promise((resolve) => setTimeout(resolve, 100));
      ctx.assert.equal(viewer.stats().draws, draws, "and none is drawn");
      await goToTab(root, "body");
      await waitFor(() => stage3d(root)?.querySelector("canvas") === canvas, "the same canvas on the new stage");
      await waitFor(() => viewer.stats().draws > draws, "drawing again");
    }
    ctx.assert.equal(root.querySelectorAll("canvas").length, 1);
    ctx.assert.equal(viewer.stats().renderers, 1, "one WebGL context for the page's lifetime");
  });
});

rule("body 3d: motion: select 180 ms, zoom 360 ms, deselect 260 ms, idle spin after 4 s; with reduced motion all at once and no spin (the suite is run in both)", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = () => viewer.state();
    click($(root, '[data-action="muscle-open"][data-muscle="quads"]'));
    const target = state().zoomTarget;
    ctx.assert.ok(target > 1, `the quads are zoomed to (${target})`);
    if (reduced) {
      ctx.assert.deepEqual([state().weights.quads, state().zoom], [1, target], "reduced: selected and zoomed at once");
      pressEscape(root);
      ctx.assert.deepEqual([state().weights, state().zoom], [{}, 1], "reduced: deselected and back at once");
      const turn = state().turn;
      for (let t = 0; t < 6000; t += 500) viewer.step(500);
      ctx.assert.deepEqual([state().idle, state().turn], [0, turn], "reduced: no idle spin");
      return;
    }
    viewer.step(90);
    ctx.assert.ok(state().weights.quads > 0 && state().weights.quads < 1, `halfway through the select fade (${state().weights.quads})`);
    viewer.step(90);
    ctx.assert.equal(state().weights.quads, 1, "selected at 180 ms");
    ctx.assert.ok(state().zoom > 1 && state().zoom < target, `the zoom is still moving at 180 ms (${state().zoom})`);
    viewer.step(180);
    ctx.assert.equal(state().zoom, target, "zoomed at 360 ms");
    pressEscape(root);
    viewer.step(130);
    ctx.assert.ok(state().weights.quads > 0 && state().weights.quads < 1, "halfway through the deselect fade");
    viewer.step(130);
    ctx.assert.deepEqual([state().weights, state().zoom], [{}, 1], "deselected and unzoomed at 260 ms");
    for (let i = 0; i < 7; i++) viewer.step(500); // 3760 ms since the deselect
    ctx.assert.equal(state().idle, 0, "no spin before 4 s");
    viewer.step(400); // past 4 s: the spin ramps up over 250 ms
    viewer.step(300);
    ctx.assert.equal(state().idle, 1, "spinning after 4 s and the ramp");
    const turn = state().turn;
    for (let i = 0; i < 10; i++) viewer.step(100);
    ctx.assert.ok(Math.abs(state().turn - turn - 4) < 0.01, `4 degrees a second (${state().turn - turn})`);
  });
});

// The sidebar (3D): measured in a frame the size of the phone the README gives (393 x 852) and at 320 px. A phone's
// scroll bar takes no width, so the frame's is hidden.
const sheetOf = (root) => root.querySelector(".muscle-sheet:not(.is-leaving)");
async function phoneScrollBar(frame) {
  frame.contentDocument.documentElement.style.scrollbarWidth = "none";
  await new Promise((resolve) => setTimeout(resolve, 100)); // the stage's new width reaches the viewer
}

for (const [width, height] of [[393, 852], [430, 932], [375, 667], [320, 568]]) {
  rule(`body 3d, ${width} x ${height}: the tab is one screen: nothing to scroll, and the notes are above the tab bar`, async (ctx) => {
    await with3d(ctx, async ({ root, frame, viewer }) => {
      if (action(root, "reminder-dismiss") !== null) {
        click(action(root, "reminder-dismiss"));
        await waitFor(() => action(root, "reminder-dismiss") === null && stage3d(root)?.querySelector("canvas") === viewer.canvas && $(root, "#view").getAnimations().length === 0, "the page without the reminder");
      }
      const page = frame.contentDocument.scrollingElement;
      ctx.assert.equal(page.scrollHeight - page.clientHeight, 0, "nothing to scroll");
      const bar = $(root, "nav.tabs").getBoundingClientRect().top;
      for (const name of ["body-credit", "body-note"]) ctx.assert.ok(region(root, name).getBoundingClientRect().bottom <= bar, `${name} is above the tab bar`);
      ctx.assert.ok(stage3d(root).offsetHeight >= 320, `the stage is ${stage3d(root).offsetHeight} px`);
    }, { width, height });
  });
}

rule("body 3d: at 393 x 852 the whole stage is on screen, and opening the sidebar (a tap or the list) keeps the page's scroll position and the stage's size", async (ctx) => {
  await with3d(ctx, async ({ root, frame, viewer }) => {
    await phoneScrollBar(frame);
    const win = frame.contentWindow;
    if (action(root, "reminder-dismiss") !== null) { // the backup reminder is not part of this layout
      click(action(root, "reminder-dismiss"));
      await waitFor(() => action(root, "reminder-dismiss") === null && stage3d(root)?.querySelector("canvas") === viewer.canvas && $(root, "#view").getAnimations().length === 0, "the page without the reminder");
    }
    const stage = stage3d(root);
    const box = () => { const r = stage.getBoundingClientRect(); return [r.top, r.left, r.width, r.height]; };
    const [top, , width, height] = box();
    ctx.assert.ok(height > 577 && top >= 0 && top + height <= 852 - 52, `the stage fits above the tab bar the screen (top ${top}, height ${height})`);
    ctx.assert.equal(width, 361);
    // (Closing after the list returns focus to the list, which may scroll to it: that is the keyboard path, checked elsewhere.)
    for (const [open, how] of [[() => tap3d(viewer, viewer.pointOn("quads")), "tap"], [() => click($(root, '[data-action="muscle-open"][data-muscle="chest"]')), "list"]]) {
      const before = [win.scrollX, win.scrollY, ...box()];
      open();
      ctx.assert.ok(sheetOf(root) !== null, "the sidebar is open");
      viewer.step(170);
      ctx.assert.deepEqual([win.scrollX, win.scrollY, ...box()], before, "halfway: nothing moved");
      viewer.step(400);
      ctx.assert.deepEqual([win.scrollX, win.scrollY, ...box()], before, "open: nothing moved");
      const sheet = sheetOf(root);
      ctx.assert.ok(sheet.offsetTop === 0 && sheet.offsetLeft > 0 && sheet.offsetLeft + sheet.offsetWidth <= stage.clientWidth && sheet.offsetHeight <= stage.clientHeight, "the sidebar is inside the stage");
      pressEscape(root);
      viewer.step(400);
      if (how === "tap") ctx.assert.deepEqual([win.scrollX, win.scrollY, ...box()], before, "closed: nothing moved");
    }
  }, { width: 393, height: 852 });
});

rule("body 3d: at 393 and 320 px the selected muscle fits the body area beside the sidebar (chest, lats, neck with traps), after a switch and after a turn", async (ctx) => {
  for (const width of [393, 320]) {
    await with3d(ctx, async ({ root, frame, viewer }) => {
      await phoneScrollBar(frame);
      const stage = stage3d(root);
      const check = (muscle, when) => {
        const area = stage.clientWidth - sheetOf(root).offsetWidth;
        const b = viewer.boundsOf(muscle === "traps" ? ["traps", "neck"] : [muscle]);
        ctx.assert.ok(b !== null, `${muscle} shows (${when}, ${width} px)`);
        const inside = b.left >= 8 && b.top >= 8 && b.right <= area - 8 && b.bottom <= stage.clientHeight - 55 - 8;
        ctx.assert.ok(inside, `${muscle} inside the ${Math.round(area)} x ${stage.clientHeight} body area with the margins (${when}, ${width} px): ${JSON.stringify(b)}`);
      };
      for (const muscle of ["chest", "lats", "traps"]) {
        click($(root, `[data-action="muscle-open"][data-muscle="${muscle}"]`)); // the first opens, the others switch
        viewer.step(400);
        check(muscle, "opened");
        const from = viewer.pointOn(muscle === "traps" ? "neck" : muscle); // a sideways drag of about 45 degrees
        for (const [type, dx] of [["pointerdown", 0], ["pointermove", 30], ["pointermove", 65], ["pointerup", 65]]) {
          viewer.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 9, isPrimary: true, clientX: from.x + dx, clientY: from.y, bubbles: true }));
        }
        viewer.step(400);
        check(muscle, "turned");
      }
    }, { width, height: 852 });
  }
});

rule("body 3d: a tap on an exercise in the sidebar changes the graph and the pressed row, and nothing else", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    click($(root, '[data-action="muscle-open"][data-muscle="chest"]'));
    viewer.step(400);
    const panel = panelOf(root);
    const scroll = region(panel, "muscle-scroll");
    scroll.scrollTop = 0;
    const graphOf = () => region(panel, "muscle-graph");
    const others = () => [...panel.querySelectorAll("[data-region]")].filter((el) => !el.contains(graphOf()) && !graphOf().contains(el)).map((el) => el.textContent);
    const view = () => { const s = viewer.state(); return [s.selected, s.zoomTarget, s.turn, s.area, stage3d(root).getBoundingClientRect().height, scroll.scrollTop]; };
    const before = [others(), view(), region(panel, "muscle-graph").dataset.exercise];
    ctx.assert.equal(before[2], "press-a", "the top exercise first");
    click(rowFor(root, "press-b"));
    viewer.step(400);
    ctx.assert.equal(panelOf(root), panel, "the same panel");
    ctx.assert.equal(region(panel, "muscle-graph").dataset.exercise, "press-b", "the graph shows the tapped exercise");
    ctx.assert.equal(region(panel, "muscle-graph").querySelector(".graph-name").textContent, "Press B");
    ctx.assert.deepEqual(pressedRows(root), ["press-b"]);
    ctx.assert.deepEqual([others(), view()], before.slice(0, 2), "everything else is as it was");
  }, { prepare: seedChestRows });
});

// A one-finger drag as a browser sends it, in five steps: pointer events on the canvas (when the drag starts there) and
// cancelable touch events on `target`. Returns whether the touchmoves were cancelled ("all", "some" or "none"): a
// cancelled touchmove is what keeps the page from scrolling. (Scripted events never scroll a page by themselves.)
function drag3d(viewer, target, from, dx, dy) {
  const points = [0, 0.25, 0.5, 0.75, 1].map((k) => ({ x: from.x + dx * k, y: from.y + dy * k }));
  const touch = (type, p) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    event.touches = type === "touchend" ? [] : [{ clientX: p.x, clientY: p.y }];
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const pointer = (type, p) => { if (target === viewer.canvas) viewer.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 11, isPrimary: true, clientX: p.x, clientY: p.y, bubbles: true })); };
  pointer("pointerdown", points[0]);
  touch("touchstart", points[0]);
  const stopped = points.slice(1).map((p) => { pointer("pointermove", p); return touch("touchmove", p); });
  pointer("pointerup", points.at(-1));
  touch("touchend", points.at(-1));
  return stopped.every(Boolean) ? "all" : stopped.some(Boolean) ? "some" : "none";
}
const middleOf = (element) => { const r = element.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

rule("body 3d: a vertical drag on the figure tilts it (gently, to 85 degrees each way, 60 with a muscle open) and stops the page scroll, never starting pull-to-refresh; nor does a drag in the sidebar; Front levels the tilt; with under 80 px outside the stage the page scroll is left alone", async (ctx) => {
  await with3d(ctx, async ({ root, frame, services, viewer }) => {
    const win = frame.contentWindow;
    let checks = 0;
    const offline = { checkNow: async () => { checks += 1; return { status: "current" }; }, applyUpdate: async () => {}, reload: () => {} };
    const pull = installPullToRefresh({ offline, logger: services.logger, document: frame.contentDocument, host: root, getScrollTop: () => 0 });
    const indicator = root.querySelector(".pull-indicator");
    try {
      const centre = middleOf(viewer.canvas);
      const scroll = [win.scrollX, win.scrollY];
      const turn = viewer.state().turn;
      ctx.assert.equal(drag3d(viewer, viewer.canvas, centre, 0, 60), "all", "every touchmove on the figure is cancelled");
      ctx.assert.ok(Math.abs(viewer.state().tilt - 60 * 0.008 / (Math.PI / 180)) < 0.01, `60 px down tilts by 0.008 rad a px (${viewer.state().tilt})`);
      ctx.assert.equal(viewer.state().turn, turn, "and does not turn");
      ctx.assert.equal(indicator.hidden, true, "no pull-to-refresh message");
      drag3d(viewer, viewer.canvas, centre, 0, 300);
      ctx.assert.ok(Math.abs(viewer.state().tilt - 85) < 1e-9, `almost straight above, no further (${viewer.state().tilt})`);
      drag3d(viewer, viewer.canvas, centre, 0, -600);
      ctx.assert.ok(Math.abs(viewer.state().tilt + 85) < 1e-9, `and below (${viewer.state().tilt})`);
      const tilt = viewer.state().tilt;
      drag3d(viewer, viewer.canvas, centre, 100, -30); // mostly sideways
      ctx.assert.ok(viewer.state().tilt === tilt && viewer.state().turn !== turn, "a mostly sideways drag turns without tilting");
      await new Promise((resolve) => setTimeout(resolve, 50));
      ctx.assert.deepEqual([checks, indicator.hidden, win.scrollX, win.scrollY], [0, true, ...scroll], "no update check, the page did not move");
      click($(root, '[data-action="body-view"][data-view="front"]'));
      viewer.step(400);
      ctx.assert.equal(viewer.state().tilt, 0, "Front levels the tilt");

      drag3d(viewer, viewer.canvas, centre, 0, 600);
      click($(root, '[data-action="muscle-open"][data-muscle="chest"]'));
      viewer.step(400);
      ctx.assert.ok(Math.abs(viewer.state().tilt - 60) < 1e-9, `with a muscle open at most 60 degrees (${viewer.state().tilt})`);
      for (const part of [panelOf(root).querySelector("h3"), region(panelOf(root), "muscle-scroll")]) {
        ctx.assert.equal(drag3d(viewer, part, middleOf(part), 0, 200), "all", `a drag down on ${part.tagName} in the sidebar (nothing above to scroll to) does not reach the page`);
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
      ctx.assert.deepEqual([checks, indicator.hidden], [0, true], "no pull-to-refresh from the sidebar");
      pressEscape(root);
      viewer.step(400);

      frame.style.height = "420px"; // landscape: the stage is 360 px high, 60 px are left outside it
      await waitFor(() => win.innerHeight === 420, "the short frame");
      ctx.assert.equal(stage3d(root).offsetHeight, 360);
      ctx.assert.equal(drag3d(viewer, viewer.canvas, middleOf(viewer.canvas), 0, 60), "none", "the browser may scroll the page");
    } finally {
      pull.uninstall();
    }
  });
});

rule("body 3d: Front and Back show the side facing the viewer after a drag past side-on and back; after the idle spin the look follows but aria-pressed waits until the spin stops", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    const toggle = $(root, ".view-toggle");
    const pressed = () => [...toggle.querySelectorAll('[data-action="body-view"]')].map((b) => b.getAttribute("aria-pressed"));
    const centre = middleOf(viewer.canvas);
    drag3d(viewer, viewer.canvas, centre, 160, 0); // 110 degrees
    viewer.step(16);
    ctx.assert.deepEqual([toggle.dataset.side, pressed()], ["back", ["false", "true"]], `past side-on: Back (${viewer.state().turn})`);
    drag3d(viewer, viewer.canvas, centre, -160, 0);
    viewer.step(16);
    ctx.assert.deepEqual([toggle.dataset.side, pressed()], ["front", ["true", "false"]], "and back to Front");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // no idle spin
    const start = viewer.state().turn; // facing the front, at some whole number of turns
    for (let i = 0; i < 400 && viewer.state().turn - start < 100; i++) viewer.step(100); // frames: the spin counts at most 100 ms a frame
    ctx.assert.ok(viewer.state().idle > 0 && viewer.state().turn - start >= 100, `the idle spin turned it past side-on (${viewer.state().turn - start})`);
    ctx.assert.deepEqual([toggle.dataset.side, pressed()], ["back", ["true", "false"]], "the look shows Back, aria-pressed is unchanged");
    for (const type of ["pointerdown", "pointercancel"]) viewer.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 12, isPrimary: true, clientX: centre.x, clientY: centre.y, bubbles: true }));
    viewer.step(16);
    ctx.assert.deepEqual([toggle.dataset.side, pressed()], ["back", ["false", "true"]], "a touch stops the spin: aria-pressed catches up");
  });
});

rule("body 3d: sidebar text: a row says \"3 sets\" when every set counts and \"2 sets, counts as 1\" when not; numbers keep their units; no \"vs last wk\" without a change; fewer than 2 sessions is one line", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    click($(root, '[data-action="muscle-open"][data-muscle="chest"]'));
    viewer.step(400);
    const figures = () => rowButtons(root).map((row) => row.querySelector(".row-figures").textContent);
    ctx.assert.deepEqual(figures(), ["3 sets", "1 set", "2 sets, counts as 1"], "Press A, Press B, Dips (secondary, half credit)");
    ctx.assert.ok(region(panelOf(root), "muscle-top-set").textContent.endsWith("5 reps · 66 kg"), region(panelOf(root), "muscle-top-set").textContent);
    ctx.assert.ok(/ kg$/.test(region(graphOf(root), "graph-max").textContent), "the graph's value keeps its unit");
    ctx.assert.equal(region(panelOf(root), "muscle-weekly-delta").textContent, "+4 vs last wk");
    click(rowFor(root, "press-b")); // one session
    const few = region(graphOf(root), "graph-few");
    ctx.assert.ok(few !== null && /^Not enough sessions yet · \d+(\.\d+)? kg$/.test(few.textContent), few?.textContent);
    ctx.assert.equal(graphOf(root).querySelector("svg"), null, "no empty plot");
    click($(root, '[data-action="muscle-open"][data-muscle="calves"]'));
    viewer.step(400);
    ctx.assert.equal(panelName(root), "Calves");
    ctx.assert.ok(!panelOf(root).textContent.includes("vs last wk"), "no change: no line");
    ctx.assert.equal(graphOf(root).textContent, "Not enough sessions yet");
  }, { prepare: seedChestRows });
});

rule("body 3d: the status colour spreads in from the first frame and is complete at 620 ms; with reduced motion at once (the suite is run in both)", async (ctx) => {
  await with3d(ctx, async ({ viewer }) => {
    viewer.replayEntrance();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ctx.assert.equal(viewer.state().spread, 1, "reduced: complete at once");
      return;
    }
    ctx.assert.equal(viewer.state().spread, 0, "silver at 0 ms");
    viewer.step(310);
    ctx.assert.ok(viewer.state().spread > 0 && viewer.state().spread < 1, `spreading at 310 ms (${viewer.state().spread})`);
    viewer.step(300);
    ctx.assert.ok(viewer.state().spread < 1, "not yet at 610 ms");
    viewer.step(10);
    ctx.assert.equal(viewer.state().spread, 1, "complete at 620 ms");
  });
});

// How coloured the drawn figure is at a point (client coordinates): the spread of its red, green and blue (linear, as
// drawn into a target of the canvas's size), 0 for grey.
// The most colourful pixel in a band through the point, 40 px to each side: the point itself can fall on a grey tendon or
// in a dark crease, depending on the screen scale.
function colourfulnessAt(viewer, { x, y }) {
  const { THREE, renderer, scene, camera } = viewer.internals();
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y);
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  const rect = viewer.canvas.getBoundingClientRect();
  const k = size.x / rect.width;
  const left = Math.max(0, Math.floor((x - rect.left - 40) * k));
  const wide = Math.min(size.x - left, Math.floor(80 * k));
  const pixels = new Uint8Array(4 * wide * 5);
  renderer.readRenderTargetPixels(target, left, size.y - 3 - Math.floor((y - rect.top) * k), wide, 5, pixels);
  target.dispose();
  let most = 0;
  for (let at = 0; at < pixels.length; at += 4) {
    const colour = pixels.subarray(at, at + 3);
    most = Math.max(most, Math.max(...colour) - Math.min(...colour));
  }
  return most;
}

rule("body 3d: with a muscle open the other muscles fade to silver, and their colour comes back on close", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    viewer.step(700); // the status spread is over, even if an earlier rule replayed it
    const before = colourfulnessAt(viewer, viewer.pointOn("quads")); // above target: the over colour
    ctx.assert.ok(before > 30, `the quads are coloured (${before})`);
    click($(root, '[data-action="muscle-open"][data-muscle="chest"]'));
    viewer.step(400);
    const point = viewer.pointOn("quads");
    ctx.assert.ok(point !== null, "the quads still show beside the chest");
    const faded = colourfulnessAt(viewer, point);
    ctx.assert.ok(faded < before * 0.75, `faded towards silver (${before} to ${faded})`);
    pressEscape(root);
    viewer.step(400);
    const after = colourfulnessAt(viewer, viewer.pointOn("quads"));
    ctx.assert.ok(Math.abs(after - before) <= 3, `the colour is back on close (${before}, then ${after})`);
  });
});

rule("body 3d: the muscle select: \"Choose a muscle\" at the stage top clear of the head with nothing open, the sidebar's title with one open; a choice opens, switches and turns to show it, never closes or turns by itself, and focus stays on a select; the back arrow closes", async (ctx) => {
  await with3d(ctx, async ({ root, frame, viewer }) => {
    const doc = frame.contentDocument;
    const stagePick = () => $(root, ".muscle-pick-wrap--stage .muscle-pick");
    const sheetPick = () => sheetOf(root)?.querySelector(".muscle-pick") ?? null;
    const shows = (element) => element !== null && element.getClientRects().length > 0;
    const choose = (pick, muscle) => { pick.value = muscle; pick.dispatchEvent(new Event("change", { bubbles: true })); };
    const sized = (pick, where) => {
      ctx.assert.ok(parseFloat(getComputedStyle(pick).fontSize) >= 16, `${where}: 16 px or more, so iOS does not zoom`);
      ctx.assert.ok(pick.getBoundingClientRect().height >= 43.99, `${where}: 44 px tall`);
      ctx.assert.equal(pick.getAttribute("aria-label"), "Muscle", `${where}: its accessible name`);
    };
    const back = action(root, "muscle-close");
    ctx.assert.ok(shows(stagePick()) && !shows(back), "nothing open: the select, and no back arrow");
    const pick = stagePick();
    const listed = [...region(root, "body-list").querySelectorAll("button")].map((b) => b.dataset.muscle);
    ctx.assert.deepEqual([pick.value, pick.options[0].textContent, [...pick.options].slice(1).map((o) => o.value)], ["", "Choose a muscle", listed], "every listed muscle");
    ctx.assert.equal(pick.options[1].textContent, $(root, `[data-action="muscle-open"][data-muscle="${listed[0]}"]`).textContent.split(":")[0], "with the app's labels");
    sized(pick, "stage");
    const stageTop = stage3d(root).getBoundingClientRect().top;
    const head = viewer.boundsOf(["ctx_head"]);
    ctx.assert.ok(pick.getBoundingClientRect().bottom - stageTop <= head.top, `clear of the head (select bottom ${pick.getBoundingClientRect().bottom - stageTop}, head top ${head.top})`);
    const turn = viewer.state().turn;
    pick.focus();
    click(pick);
    ctx.assert.deepEqual([viewer.state().selected, viewer.state().turn, doc.activeElement], [null, turn, pick], "using the select changes nothing by itself");

    choose(pick, "lats");
    viewer.step(400);
    ctx.assert.deepEqual([panelName(root), viewer.state().selected], ["Lats", "lats"], "a choice opens the muscle");
    ctx.assert.ok(Math.abs(viewer.state().turn) > 90, `and turns to show it (${viewer.state().turn})`);
    ctx.assert.ok(shows(sheetPick()) && !shows(stagePick()), "the select is now the sidebar's title");
    ctx.assert.deepEqual([sheetPick().value, doc.activeElement], ["lats", sheetPick().closest(".muscle-sheet").querySelector("h3")], "focus is on the sidebar's hidden heading, not its select");
    sized(sheetPick(), "sidebar");
    const opened = [viewer.state().turn, panelOf(root)];
    click(sheetPick());
    viewer.step(400);
    ctx.assert.deepEqual([viewer.state().turn, panelOf(root), viewer.state().selected], [...opened, "lats"], "using it does not close the sidebar or turn the figure");
    choose(sheetPick(), "chest");
    viewer.step(400);
    ctx.assert.deepEqual([panelName(root), viewer.state().selected, sheetPick().value], ["Chest", "chest", "chest"], "a choice in the sidebar switches");
    ctx.assert.equal(doc.activeElement, sheetPick().closest(".muscle-sheet").querySelector("h3"), "focus is on the new heading after the switch");

    ctx.assert.ok(shows(back), "the back arrow shows with a muscle open");
    const box = back.getBoundingClientRect();
    ctx.assert.deepEqual([Math.round(box.width), Math.round(box.height), back.getAttribute("aria-label"), back.querySelector("svg") !== null], [44, 44, "Back to full body", true]);
    ctx.assert.equal(region(root, "muscle-panel").querySelector("button.sheet-close, [data-action='muscle-close']"), null, "the sidebar has no Close button");
    click(back);
    viewer.step(400);
    ctx.assert.deepEqual([panelOf(root), viewer.state().selected, stagePick().value], [null, null, ""], "the arrow closes");
    const wrap = stagePick().parentElement;
    ctx.assert.equal(doc.activeElement, wrap, "focus goes to the stage's \"Choose a muscle\" wrapper, not its select");
    ctx.assert.deepEqual([wrap.getAttribute("tabindex"), wrap.getAttribute("role"), wrap.getAttribute("aria-label"), getComputedStyle(wrap).outlineStyle], ["-1", "group", "Choose a muscle", "none"], "a quiet group, no ring");
    ctx.assert.ok(!shows(back), "and the arrow is gone");
    choose(stagePick(), "quads");
    pressEscape(root);
    ctx.assert.deepEqual([panelOf(root), doc.activeElement], [null, stagePick().parentElement], "Escape from the select closes too, focus on the wrapper");
  });
});

rule("body 3d: script never focuses a select in the Body view (iOS would open its picker): choosing from the stage, switching in the sidebar, closing with the arrow or Escape", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    const proto = root.ownerDocument.defaultView.HTMLSelectElement.prototype;
    const real = proto.focus;
    const calls = [];
    proto.focus = function (...args) { calls.push(this.className); return real.apply(this, args); };
    try {
      const choose = (pick, muscle) => { pick.value = muscle; pick.dispatchEvent(new Event("change", { bubbles: true })); };
      choose($(root, ".muscle-pick-wrap--stage .muscle-pick"), "lats");
      viewer.step(400);
      choose(sheetOf(root).querySelector(".muscle-pick"), "chest");
      viewer.step(400);
      click(action(root, "muscle-close"));
      viewer.step(400);
      choose($(root, ".muscle-pick-wrap--stage .muscle-pick"), "quads");
      pressEscape(root);
      ctx.assert.deepEqual(calls, [], "HTMLSelectElement.focus was never called");
    } finally {
      proto.focus = real;
    }
  });
});

rule("body 3d: with a muscle open, a head that shows is at most 24 px below the stage top, the muscle never cropped or under Front/Back; also after a turn and a tilt (393 and 320 px)", async (ctx) => {
  for (const width of [393, 320]) {
    await with3d(ctx, async ({ root, frame, viewer }) => {
      await phoneScrollBar(frame);
      const stage = stage3d(root);
      const check = (muscle, when) => {
        const meshes = muscle === "traps" ? ["traps", "neck"] : [muscle];
        const m = viewer.boundsOf(meshes);
        const area = stage.clientWidth - sheetOf(root).offsetWidth;
        ctx.assert.ok(m !== null && m.left >= 8 && m.top >= 8 && m.right <= area - 8 && m.bottom <= stage.querySelector(".muscle-steps").getBoundingClientRect().top - stage.getBoundingClientRect().top - 8, `${muscle} whole, clear of the arrows and Front/Back (${when}, ${width} px): ${JSON.stringify(m)}`);
        const head = viewer.boundsOf(["ctx_head"]);
        if (head !== null && head.top > 0.5) ctx.assert.ok(head.top <= 24.5 || m.top <= 9.5, `${muscle}: the head ${head.top} px down (${when}, ${width} px)`);
        return head;
      };
      for (const muscle of ["chest", "traps", "front_delts", "biceps", "lats", "abs"]) {
        click($(root, `[data-action="muscle-open"][data-muscle="${muscle}"]`));
        viewer.step(400);
        const head = check(muscle, "opened");
        if (muscle === "chest") ctx.assert.ok(head !== null && head.top <= 25 && head.top >= 4, `the chest leaves 4 to 24 px over the head (${head?.top}, ${width} px)`);
        drag3d(viewer, viewer.canvas, viewer.pointOn(muscle === "traps" ? "neck" : muscle), 40, 25); // turns and tilts
        viewer.step(400);
        check(muscle, "turned and tilted");
      }
    }, { width, height: 852 });
  }
});

rule("body 3d: two fingers zoom and do nothing else: the point between them stays there, from 1 to 4 times, back to 1 with Front or another muscle; a tap still picks what is under it, and the figure does not spin while zoomed", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    const send = (type, id, x, y) => viewer.canvas.dispatchEvent(new PointerEvent(type, { pointerId: id, isPrimary: id === 21, clientX: x, clientY: y, bubbles: true }));
    const pinch = ({ x, y }, from, to) => {
      send("pointerdown", 21, x - from, y); send("pointerdown", 22, x + from, y);
      send("pointermove", 21, x - to, y); send("pointermove", 22, x + to, y);
      send("pointerup", 21, x - to, y); send("pointerup", 22, x + to, y);
    };
    const box = viewer.canvas.getBoundingClientRect();
    const middle = (ids) => { const b = viewer.boundsOf(ids); return { x: box.left + (b.left + b.right) / 2, y: box.top + (b.top + b.bottom) / 2 }; };
    const core = middle(["abs"]); // in the middle of the stage: no part of it leaves the screen when it is twice as large
    const [tilt, turn] = [viewer.state().tilt, viewer.state().turn];
    pinch({ x: core.x, y: core.y + 40 }, 30, 60);
    viewer.step(16);
    ctx.assert.deepEqual([viewer.state().pinch[0], viewer.state().tilt, viewer.state().turn], [2, tilt, turn], "twice as large, not turned or tilted");
    const now = middle(["abs"]);
    ctx.assert.ok(Math.abs(now.x - core.x) < 2 && Math.abs(now.y - (core.y - 40)) < 2, `what was between the fingers still is (${JSON.stringify([core, now])})`);
    viewer.step(6000);
    viewer.step(1000);
    ctx.assert.equal(viewer.state().idle, 0, "no spin while zoomed");
    tap3d(viewer, viewer.pointOn("chest"));
    ctx.assert.equal(viewer.state().selected, "chest", "a tap picks what is drawn there");
    viewer.step(400);
    ctx.assert.deepEqual(viewer.state().pinch, [1, 0, 0], "a muscle opens at its own size");
    pinch(middle(["chest"]), 10, 300);
    ctx.assert.equal(viewer.state().pinch[0], 4, "at most 4 times");
    click(action(root, "muscle-next"));
    viewer.step(400);
    ctx.assert.deepEqual(viewer.state().pinch, [1, 0, 0], "another muscle starts at its own size too");
    click(action(root, "muscle-close"));
    viewer.step(400);
    pinch({ x: box.left + box.width / 2, y: box.top + box.height / 2 }, 60, 20);
    ctx.assert.deepEqual(viewer.state().pinch, [1, 0, 0], "never smaller than the whole figure");
    pinch({ x: box.left + 20, y: box.top + box.height / 2 }, 30, 60);
    click($(root, '[data-action="body-view"][data-view="front"]'));
    viewer.step(400);
    ctx.assert.deepEqual(viewer.state().pinch, [1, 0, 0], "Front ends the zoom");
  }, { width: 393, height: 852 });
});

rule("body 3d: the arrows go to the next and the previous muscle, each one close by, through every muscle and back to the first; their names say where they go; gone with nothing open", async (ctx) => {
  await with3d(ctx, async ({ root, viewer }) => {
    const steps = () => $(root, ".muscle-steps");
    ctx.assert.equal(steps().getBoundingClientRect().height, 0, "no arrows with nothing open");
    const listed = [...root.querySelectorAll('[data-action="muscle-open"]')].map((item) => item.dataset.muscle);
    ctx.assert.deepEqual([...MUSCLE_ROUTE].sort(), [...listed].sort(), "every muscle once");
    click($(root, '[data-action="muscle-open"][data-muscle="chest"]'));
    viewer.step(400);
    for (const item of steps().children) { const b = item.getBoundingClientRect(); ctx.assert.ok(b.width >= 43.99 && b.height >= 43.99, "large enough to touch"); }
    const seen = [];
    for (let i = 0; i < listed.length; i++) {
      const says = action(root, "muscle-next").getAttribute("aria-label");
      click(action(root, "muscle-next"));
      viewer.step(400);
      seen.push(viewer.state().selected);
      ctx.assert.equal(says, `Next muscle: ${panelOf(root).querySelector("h3").textContent}`);
    }
    ctx.assert.deepEqual(seen, [...MUSCLE_ROUTE.slice(1), MUSCLE_ROUTE[0]]);
    click(action(root, "muscle-previous"));
    viewer.step(400);
    ctx.assert.equal(viewer.state().selected, MUSCLE_ROUTE.at(-1), "the other way round");
  }, { width: 320, height: 852 });
});

rule("body 3d: the sidebar's graph dates are short (\"Nov 20\"), with the year only when the first and last differ", async (ctx) => {
  ctx.assert.deepEqual(graphDates("2026-11-20T12:00:00.000Z", "2026-12-03T12:00:00.000Z"), ["Nov 20", "Dec 3"]);
  ctx.assert.deepEqual(graphDates("2025-12-30T12:00:00.000Z", "2026-01-02T12:00:00.000Z"), ["Dec 30, 2025", "Jan 2, 2026"]);
  await with3d(ctx, async ({ root, viewer }) => {
    click($(root, '[data-action="muscle-open"][data-muscle="chest"]'));
    viewer.step(400);
    const dates = ["graph-first", "graph-last"].map((name) => region(graphOf(root), name).textContent);
    ctx.assert.ok(dates.every((text) => /^[A-Z][a-z]{2} \d{1,2}(, \d{4})?$/.test(text)), dates.join(" to "));
  }, { prepare: seedChestRows });
});

rule("body 3d: every muscle can be opened by a tap on the figure, from the front or the back, at a point nothing covers", async (ctx) => {
  await with3d(ctx, async ({ root, frame, viewer }) => {
    const doc = frame.contentDocument;
    const listed = [...region(root, "body-list").querySelectorAll("button")].map((b) => b.dataset.muscle);
    for (const muscle of listed) {
      let opened = null;
      for (const side of ["front", "back"]) {
        viewer.turnTo(side);
        viewer.step(400);
        const point = viewer.pointOn(muscle);
        if (point === null || doc.elementFromPoint(point.x, point.y) !== viewer.canvas) continue;
        tap3d(viewer, point);
        opened = viewer.state().selected === muscle && panelOf(root)?.dataset.muscle === muscle ? side : null;
        pressEscape(root);
        viewer.step(400);
        if (opened !== null) break;
      }
      ctx.assert.ok(opened !== null, `${muscle} opens by a tap`);
    }
  });
});
// ---- the picker's menu for the user's own exercises: edit, remove (delete or hide), show again ----

const FLY = createExercise({ id: "c-fly", name: "Cable Fly", primaryMuscles: ["chest", "neck"], secondaryMuscles: [], equipmentTags: ["cable", "trap_bar"], isCustom: true });
const CURL = createExercise({ id: "c-curl", name: "Rope Curl", primaryMuscles: ["biceps"], isCustom: true });
const addMine = async (store) => {
  await store.saveExercise(FLY);
  await store.saveExercise(CURL);
};
// A finished workout that uses Rope Curl, so removing it hides it.
const useCurl = async (store) => {
  await addMine(store);
  await store.saveWorkoutWithDetails(
    { id: "wc", startedAt: "2026-09-01T10:00:00.000Z", endedAt: "2026-09-01T11:00:00.000Z" },
    [{ id: "wc-e", workoutId: "wc", exerciseId: CURL.id, order: 0 }],
    [{ id: "wc-s", entryId: "wc-e", order: 0, reps: 5, weightValue: 20, weightUnit: "kg", completedAt: "2026-09-01T10:10:00.000Z" }],
  );
};
const menuButton = (root, id) => $(root, `[data-action="pick-menu"][data-exercise-id="${id}"]`);
const openMenu = async (root, id) => {
  await openPicker(root);
  click(await waitFor(() => menuButton(root, id), `the menu button of ${id}`));
  await waitFor(() => $(root, `[data-action="edit-custom"][data-exercise-id="${id}"]`), "the open menu");
  await sheetReady(root);
  return $(root, `[data-action="edit-custom"][data-exercise-id="${id}"]`);
};
const askRemove = async (root, id) => {
  await openMenu(root, id);
  click($(root, `[data-action="remove-custom"][data-exercise-id="${id}"]`));
  await waitFor(() => region(root, "confirm-remove-custom"), "the remove question");
  await sheetReady(root);
  return region(root, "confirm-remove-custom");
};
const noticeText = (root) => (region(root, "notice") ? region(root, "notice").textContent : "");

rule("picker menu: only the user's own rows have the three-dot button; opening it focuses Edit exercise, and Escape closes it back onto the button", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    const edit = await openMenu(root, FLY.id);
    const withMenu = [...root.querySelectorAll('[data-action="pick-menu"]')].map((el) => el.dataset.exerciseId).sort();
    ctx.assert.deepEqual(withMenu, [CURL.id, FLY.id]);
    ctx.assert.equal(pickRows(root).length, 18); // the 16 seeds have none
    ctx.assert.equal(menuButton(root, FLY.id).getAttribute("aria-expanded"), "true");
    ctx.assert.equal($(root, '.pick-list [role="menu"]').querySelectorAll('[role="menuitem"]').length, 2);
    // looked up again on every poll: the first Edit button seen can belong to a draw that the fresh read replaces
    await waitFor(() => document.activeElement === $(root, `[data-action="edit-custom"][data-exercise-id="${FLY.id}"]`), "focus on Edit exercise");
    edit.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await waitFor(() => $(root, '[data-action="edit-custom"]') === null, "the menu closed");
    await waitFor(() => document.activeElement === menuButton(root, FLY.id), "focus back on the three-dot button");
    ctx.assert.equal(menuButton(root, FLY.id).getAttribute("aria-expanded"), "false");
    await sheetReady(root);
  }, { prepare: addMine });
});

rule("picker rows: each row has an aria-hidden equipment icon and the same meta text; a custom row without equipment gets the fallback icon, and its menu button is a sibling of the row button", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    const bench = await waitFor(() => $(root, `[data-action="pick-exercise"][data-exercise-id="${BENCH}"]`), "the bench press row");
    const icon = bench.querySelector("svg");
    ctx.assert.equal(icon === null ? "no icon" : `${icon.getAttribute("aria-hidden")}|${icon.textContent}`, "true|"); // aria-hidden, no text
    ctx.assert.equal(icon.querySelector("path").getAttribute("d"), iconShape("barbell"));
    ctx.assert.equal(bench.querySelector(".pick-meta").textContent, "Chest · Barbell"); // the icon adds no text
    const curl = await waitFor(() => $(root, `[data-action="pick-exercise"][data-exercise-id="${CURL.id}"]`), "the custom row");
    ctx.assert.equal(curl.querySelector("svg path").getAttribute("d"), iconShape("fallback"));
    ctx.assert.equal(curl.querySelector(".pick-meta").textContent, "Biceps · Custom");
    ctx.assert.equal(menuButton(root, CURL.id).parentElement, curl.parentElement); // siblings, not nested
    ctx.assert.equal(curl.contains(menuButton(root, CURL.id)), false);
    const menuBox = menuButton(root, CURL.id).getBoundingClientRect();
    ctx.assert.equal(menuBox.height >= 43.99 && menuBox.width >= 43.99 ? "44+" : `${menuBox.width} x ${menuBox.height}`, "44+");
  }, { prepare: addMine, width: 390 }); // the real stylesheet is loaded, for the 44 px target
});

for (const width of [390, 320]) {
  rule(`picker layout, ${width}px: Showing text stacked over a full-width 44px Show more button with the same text, and Create and the X are 44px beside the title`, async (ctx) => {
    await withApp(ctx, async ({ root }) => {
      await openPicker(root);
      const more = await waitFor(() => region(root, "pick-more"), "the Show more row");
      ctx.assert.equal(more.textContent, "Showing 50 of 136. Search or filter to narrow it down.Show 50 more"); // no characters added
      const text = more.querySelector(".muted").getBoundingClientRect();
      const showMore = action(root, "pick-more").getBoundingClientRect();
      const region_ = more.getBoundingClientRect();
      ctx.assert.equal(text.bottom <= showMore.top, true); // the text is above the button, not beside it
      ctx.assert.equal(Math.abs(showMore.width - region_.width) <= 1, true); // full width
      ctx.assert.equal(showMore.height >= 43.99 ? "44+" : `${showMore.height}`, "44+");
      const add = action(root, "add-custom").getBoundingClientRect();
      const cancel = action(root, "cancel-picker").getBoundingClientRect();
      const title = dialogOf(root).querySelector("h2").getBoundingClientRect();
      ctx.assert.ok(title.right <= add.left && add.right <= cancel.left && cancel.right <= width, "the title, Create, the X, in one row on the screen");
      for (const box of [add, cancel]) ctx.assert.ok(box.height >= 43.99 && box.width >= 43.99, `${box.width} x ${box.height}`);
      ctx.assert.ok(title.height <= 34, `the title is on one line (${title.height})`);
      const list = region(root, "exercise-list");
      ctx.assert.ok(list.scrollWidth <= list.clientWidth, "nothing runs out of the list");
    }, { prepare: addSynthetic, width });
  });
}

// ---- the picker keeps the page where it is when a tap inside it redraws the list ----

const ROW = createExercise({ id: "c-row", name: "Pulley Row", primaryMuscles: ["lats"], isCustom: true });
const addThree = async (store) => {
  await useCurl(store);
  await store.saveExercise(ROW);
};
const nap = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pageY = (frame) => frame.contentWindow.scrollY;

// Samples the page scroll right after `act()` (0 ms), at 100 and 500 ms, and on every frame in between.
async function scrollAfter(frame, act) {
  const samples = [];
  const win = frame.contentWindow;
  let watching = true;
  const frames = () => {
    samples.push(win.scrollY);
    if (watching) win.requestAnimationFrame(frames);
  };
  win.requestAnimationFrame(frames);
  // Also right after every change to the page, before it is painted: the list can be empty for less than a frame, and
  // reading the scroll position there forces the layout in which the browser would clamp it.
  const observer = new win.MutationObserver(() => samples.push(win.scrollY));
  observer.observe(frame.contentDocument.body, { childList: true, subtree: true });
  await act();
  const timed = [pageY(frame)];
  await nap(100);
  timed.push(pageY(frame));
  await nap(400);
  timed.push(pageY(frame));
  watching = false;
  observer.disconnect();
  return { timed, all: [...timed, ...samples] };
}

for (const what of ["opening the three-dot menu", "opening the remove question"]) {
  rule(`picker menu, 390px, page scrolled: ${what} leaves the page scroll where it was (0, 100 and 500 ms)`, async (ctx) => {
    await withApp(ctx, async ({ root, frame, services, app }) => {
      // The picker is a sheet fixed to the screen, so the page is made taller and scrolled before the sheet opens.
      for (let n = 0; n < 12; n += 1) await services.logger.addSet(CURL.id);
      await app.render();
      frame.contentWindow.scrollTo(0, 300);
      await nap(50);
      ctx.assert.equal(pageY(frame) > 0 ? "scrolled before the sheet opened" : "not scrolled", "scrolled before the sheet opened");
      await openPicker(root);
      const button = await waitFor(() => menuButton(root, CURL.id), "the three-dot button");
      button.scrollIntoView({ block: "center" });
      await nap(50);
      if (what === "opening the remove question") {
        click(button);
        await waitFor(() => $(root, `[data-action="remove-custom"][data-exercise-id="${CURL.id}"]`), "the open menu");
        await nap(200);
      }
      const before = pageY(frame);
      ctx.assert.equal(before > 0 ? "scrolled" : "not scrolled", "scrolled"); // the page really scrolls in this frame
      const { timed, all } = await scrollAfter(frame, () => {
        click(what === "opening the remove question" ? $(root, `[data-action="remove-custom"][data-exercise-id="${CURL.id}"]`) : button);
      });
      await waitFor(() => (what === "opening the remove question" ? region(root, "confirm-remove-custom") : $(root, `[data-action="edit-custom"][data-exercise-id="${CURL.id}"]`)), "the menu or question");
      const worst = Math.max(...all.map((y) => Math.abs(y - before)));
      ctx.assert.equal(worst <= 2 ? "within 2px" : `moved ${worst}px (before ${before}, then ${timed.join("/")})`, "within 2px");
    }, { prepare: addThree, width: 390, height: 520 });
  });
}

// ---- the picker's own list keeps its scrollTop when a tap inside it redraws the list ----

// Custom exercises sort first, so 45 of them put one of them in the middle of the first page.
const mine = (n) => createExercise({ id: `c-mid-${n}`, name: `Mine ${String(n).padStart(2, "0")}`, primaryMuscles: ["chest"], isCustom: true });
const MINE = mine(20);
const addMidList = async (store) => {
  for (let n = 0; n < 45; n += 1) await store.saveExercise(mine(n));
};
const liveList = (frame) => frame.contentDocument.querySelector('[data-region="exercise-list"]');
const listY = (frame) => liveList(frame).scrollTop;

// Scrolls the list so the custom row sits at the top of its box, with its menu, form or remove question fully visible under
// it: focus then has nothing to scroll into view (the remove question is taller than the room under a centred row).
async function scrollListToCustomRow(frame, root) {
  const rowButton = await waitFor(() => menuButton(root, MINE.id), "the custom row's three-dot button");
  const list = liveList(frame);
  const box = list.getBoundingClientRect();
  const row = rowButton.getBoundingClientRect();
  list.scrollTop += row.top - box.top - 4;
  await nap(50);
  return listY(frame);
}

// The list's scrollTop right after `act()` (0 ms), at 100 and 500 ms, on every frame and after every change to the page.
async function listAfter(frame, act) {
  const samples = [];
  const win = frame.contentWindow;
  let watching = true;
  const frames = () => {
    samples.push(listY(frame));
    if (watching) win.requestAnimationFrame(frames);
  };
  win.requestAnimationFrame(frames);
  const observer = new win.MutationObserver(() => samples.push(listY(frame)));
  observer.observe(frame.contentDocument.body, { childList: true, subtree: true });
  await act();
  const timed = [listY(frame)];
  await nap(100);
  timed.push(listY(frame));
  await nap(400);
  timed.push(listY(frame));
  watching = false;
  observer.disconnect();
  return [...timed, ...samples];
}

const heldWithin2 = (ctx, before, samples, what) => {
  const worst = Math.max(...samples.map((y) => Math.abs(y - before)));
  ctx.assert.equal(worst <= 2 ? "within 2px" : `${what}: moved ${worst}px (before ${before}, samples ${[...new Set(samples)].join("/")})`, "within 2px");
};

for (const [label, steps] of [
  ["opening the three-dot menu", [{ open: false, act: (root) => click(menuButton(root, MINE.id)), until: (root) => $(root, `[data-action="edit-custom"]`) }]],
  ["closing the menu with the three-dot button", [{ open: true, act: (root) => click(menuButton(root, MINE.id)), until: (root) => ($(root, `[data-action="edit-custom"]`) === null ? true : null) }]],
  ["closing the menu with Escape", [{ open: true, act: (root) => action(root, "edit-custom").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })), until: (root) => ($(root, `[data-action="edit-custom"]`) === null ? true : null) }]],
  ["Edit exercise, then Cancel", [
    { open: true, act: (root) => click(action(root, "edit-custom")), until: (root) => action(root, "cancel-edit-custom") },
    { open: false, act: (root) => click(action(root, "cancel-edit-custom")), until: (root) => (action(root, "cancel-edit-custom") === null ? true : null) },
  ]],
  ["Remove exercise, then Keep exercise", [
    { open: true, act: (root) => click(action(root, "remove-custom")), until: (root) => region(root, "confirm-remove-custom") },
    { open: false, act: (root) => click(action(root, "cancel-remove-custom")), until: (root) => (region(root, "confirm-remove-custom") === null ? true : null) },
  ]],
]) {
  rule(`picker list, 390px, list scrolled: ${label} leaves the list's scrollTop where it was (0, 100 and 500 ms, every frame)`, async (ctx) => {
    await withApp(ctx, async ({ root, frame }) => {
      await openPicker(root);
      ctx.assert.equal(pickRows(root).length >= 40 ? "40+ rows" : `${pickRows(root).length} rows`, "40+ rows");
      let before = await scrollListToCustomRow(frame, root);
      ctx.assert.equal(before >= 300 ? "scrolled" : `scrollTop ${before}`, "scrolled");
      if (steps[0].open) {
        click(menuButton(root, MINE.id));
        await waitFor(() => action(root, "edit-custom"), "the open menu");
        await nap(300);
        before = listY(frame);
      }
      for (const step of steps) {
        const samples = await listAfter(frame, () => step.act(root));
        await waitFor(() => step.until(root), `${label}: the result`);
        await nap(300);
        heldWithin2(ctx, before, [...samples, listY(frame)], label);
      }
    }, { prepare: addMidList, width: 390, height: 700 });
  });
}

rule("picker list, 390px, list scrolled: typing in the search box puts the list back at the top", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await openPicker(root);
    const before = await scrollListToCustomRow(frame, root);
    ctx.assert.equal(before >= 300 ? "scrolled" : `scrollTop ${before}`, "scrolled");
    const samples = await listAfter(frame, () => setValue(field(root, "search"), "Mine")); // still 45 rows, so no clamping to 0
    await waitFor(() => pickRows(root).length === 45, "the 45 matching rows");
    await nap(300);
    ctx.assert.equal(Math.max(...samples, listY(frame)), 0);
  }, { prepare: addMidList, width: 390, height: 700 });
});

// The rows a redraw puts in a new list must never be ones the change just removed or renamed.
for (const [label, setup, act, oldName] of [
  ["Delete exercise", (root) => askRemove(root, FLY.id), (root) => click(action(root, "confirm-remove-custom")), FLY.name],
  ["Hide exercise", (root) => askRemove(root, CURL.id), (root) => click(action(root, "confirm-remove-custom")), CURL.name],
  ["Save changes after a rename", async (root) => {
    click(await openMenu(root, FLY.id));
    await waitFor(() => field(root, "custom-name"), "the edit form");
    await sheetReady(root);
    setValue(field(root, "custom-name"), "Low Cable Fly");
  }, (root) => click(action(root, "save-edit-custom")), FLY.name],
]) {
  rule(`picker menu: after ${label} the redrawn list never shows the old name "${oldName}"`, async (ctx) => {
    await withApp(ctx, async ({ root }) => {
      await setup(root);
      const oldList = $(root, '[data-region="exercise-list"]');
      const seen = [];
      let watching = true;
      const watch = () => {
        const list = $(root, '[data-region="exercise-list"]');
        const names = list === null ? [] : [...list.querySelectorAll(".pick-name")].map((el) => el.textContent);
        if (list !== oldList && names.includes(oldName)) seen.push(names.length);
        if (watching) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
      act(root);
      await nap(600);
      watching = false;
      const names = [...root.querySelectorAll(".pick-name")].map((el) => el.textContent);
      ctx.assert.equal(names.includes(oldName), false); // still gone after it settles
      ctx.assert.equal(seen.length === 0 ? "never shown" : `shown in ${seen.length} frames after the redraw`, "never shown");
      if (label.startsWith("Save")) ctx.assert.equal(names.includes("Low Cable Fly"), true);
    }, { prepare: useCurl });
  });
}

rule("picker menu: Edit opens a prefilled form with the notice and the catalog-only ids it already has; Save changes only those fields and focus returns to its button", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    click(await openMenu(root, FLY.id));
    await waitFor(() => field(root, "custom-name"), "the edit form");
    await sheetReady(root);
    await waitFor(() => document.activeElement === field(root, "custom-name"), "focus in the name field");
    const name = field(root, "custom-name");
    ctx.assert.equal(name.value, "Cable Fly");
    ctx.assert.equal($(root, ".custom-form h3").textContent, "Edit exercise");
    ctx.assert.equal(region(root, "edit-custom-notice").textContent, "Changes apply everywhere this exercise appears, including past workouts: a new name shows in History, and changed muscles change how past sets count on the Body tab.");
    const ticked = (group) => [...root.querySelectorAll(`input[data-group="${group}"]`)].filter((box) => box.checked).map((box) => box.value);
    ctx.assert.deepEqual(ticked("primary"), ["chest", "neck"]);
    ctx.assert.deepEqual(ticked("equipment"), ["cable", "trap_bar"]);
    ctx.assert.equal(action(root, "save-custom"), null);
    setValue(name, "Low Cable Fly");
    click(action(root, "save-edit-custom"));
    await waitFor(() => noticeText(root) === 'Saved "Low Cable Fly".', "the saved notice");
    await waitFor(() => document.activeElement === menuButton(root, FLY.id), "focus on the row's three-dot button");
    const stored = await adapter.transaction(["exercises"], "readonly", (tx) => tx.get("exercises", FLY.id));
    ctx.assert.deepEqual(stored, { ...FLY, name: "Low Cable Fly" });
    ctx.assert.equal(plannedRows(root).length, 0); // an edit adds no set
    // Cancel also goes back to the button
    click(await waitFor(() => menuButton(root, FLY.id), "the button"));
    click(await waitFor(() => action(root, "edit-custom"), "Edit exercise"));
    click(await waitFor(() => action(root, "cancel-edit-custom"), "Cancel"));
    await waitFor(() => action(root, "cancel-edit-custom") === null && document.activeElement === menuButton(root, FLY.id), "focus back after Cancel");
    await sheetReady(root);
  }, { prepare: addMine });
});

// The picker's focus request belongs to one render (app.js: askPickerFocus, takePickerFocus); a newer render takes over
// one that was not used, and an older render can no longer use it. A render that is still reading when the next
// tap comes (Edit then Cancel, or the menu then Escape, with almost no gap) must not take the request meant for the
// newer one: focus has to end on the row's three-dot button and stay there. Run many times, since it is a race.
const RACE_RUNS = 30;
for (const gap of [0, 10]) {
  rule(`picker menu: Edit then Cancel ${gap} ms apart, ${RACE_RUNS} times in a row, always ends with focus on the row's three-dot button and keeps it`, async (ctx) => {
    await withApp(ctx, async ({ root }) => {
      await openPicker(root);
      for (let run = 1; run <= RACE_RUNS; run += 1) {
        click(await waitFor(() => menuButton(root, FLY.id), `the button (run ${run})`));
        click(await waitFor(() => action(root, "edit-custom"), `Edit exercise (run ${run})`));
        const cancel = await waitFor(() => action(root, "cancel-edit-custom"), `Cancel (run ${run})`);
        if (gap > 0) await new Promise((resolve) => setTimeout(resolve, gap));
        click(cancel);
        // Both at once: on the Edit form Cancel replaces, the button can already hold focus.
        await waitFor(() => action(root, "cancel-edit-custom") === null && document.activeElement === menuButton(root, FLY.id), `focus back after Cancel (run ${run})`);
        await new Promise((resolve) => setTimeout(resolve, 40)); // and it is not taken away by a late draw
        ctx.assert.equal(document.activeElement === menuButton(root, FLY.id), true);
      }
      await sheetReady(root);
    }, { prepare: addMine });
  });
  rule(`picker menu: opening the menu then Escape ${gap} ms apart, ${RACE_RUNS} times in a row, always ends with focus on the row's three-dot button and keeps it`, async (ctx) => {
    await withApp(ctx, async ({ root }) => {
      await openPicker(root);
      for (let run = 1; run <= RACE_RUNS; run += 1) {
        click(await waitFor(() => menuButton(root, FLY.id), `the button (run ${run})`));
        await waitFor(() => action(root, "edit-custom"), `Edit exercise (run ${run})`);
        if (gap > 0) await new Promise((resolve) => setTimeout(resolve, gap));
        action(root, "edit-custom").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        // Both at once: on the drawing Escape replaces, the button can already hold focus.
        await waitFor(() => action(root, "edit-custom") === null && document.activeElement === menuButton(root, FLY.id), `focus back after Escape (run ${run})`);
        await new Promise((resolve) => setTimeout(resolve, 40));
        ctx.assert.equal(document.activeElement === menuButton(root, FLY.id), true);
        ctx.assert.equal(action(root, "edit-custom"), null);
      }
      await sheetReady(root);
    }, { prepare: addMine });
  });
}

// Opening the menu asks for focus on Edit exercise (a request owned by the next render). If Edit is tapped before that render's list is
// read, the Edit form asks for the name field instead, and the stale request must not pull focus to the search field.
rule(`picker menu: opening the menu then Edit with no delay, ${RACE_RUNS} times in a row, always puts focus in the name field and keeps it there`, async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    for (let run = 1; run <= RACE_RUNS; run += 1) {
      click(await waitFor(() => menuButton(root, FLY.id), `the button (run ${run})`));
      click(await waitFor(() => action(root, "edit-custom"), `Edit exercise (run ${run})`));
      await waitFor(() => document.activeElement === field(root, "custom-name"), `focus in the name field (run ${run})`);
      await new Promise((resolve) => setTimeout(resolve, 40)); // and a late list read does not take it away
      ctx.assert.equal(document.activeElement === field(root, "custom-name"), true);
      click(await waitFor(() => action(root, "cancel-edit-custom"), `Cancel (run ${run})`));
      await waitFor(() => document.activeElement === menuButton(root, FLY.id), `focus back after Cancel (run ${run})`);
    }
    await sheetReady(root);
  }, { prepare: addMine });
});

// Opening the menu asks for focus on Edit exercise. If the tab is switched in the same tick, before that render's
// list is read, nobody takes the request; coming back to the New tab later must not move focus to Edit exercise.
rule("picker menu: a focus request not taken before a tab switch does not move focus when the New tab comes back", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openPicker(root);
    await waitFor(() => $(root, '[data-region="exercise-list"][data-state="ready"]'), "the first read to finish");
    click(menuButton(root, FLY.id));
    await goToTab(root, "settings"); // its click runs in the same tick as the menu tap
    await goToTab(root, "log");
    const edit = await waitFor(() => action(root, "edit-custom"), "the menu, still open");
    await waitFor(() => $(root, '[data-region="exercise-list"][data-state="ready"]'), "the picker's read to finish");
    await new Promise((resolve) => setTimeout(resolve, 40));
    ctx.assert.equal(document.activeElement === (action(root, "edit-custom") ?? edit), false, "focus moved to Edit exercise");
  }, { prepare: addMine });
});

// The same request, left unused by a drawing that has no picker and is not a tab change: the menu tap asks for focus on
// Edit exercise, its picker's read is held, and the next redraw finds the workout stale (the card, no picker).
// Continue brings the picker back without anyone asking again; the old request must not fire then.
rule("picker menu: a focus request not taken before a redraw without the picker (the workout turned stale) does not move focus when the picker comes back", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, app, services }) => {
    await benchOneSet(root); // an open workout
    await openPicker(root);
    await sheetReady(root);
    const reading = holdFirstCall(services.logger, "findExerciseGroups");
    click(menuButton(root, FLY.id));
    await waitFor(() => reading.held, "the menu render's list read, held");
    await adapter.transaction(["workouts"], "readwrite", async (tx) => {
      const [workout] = await tx.getAll("workouts");
      await tx.put("workouts", { ...workout, startedAt: new Date(Date.now() - 14 * HOUR).toISOString() });
    });
    await app.render(); // (renderInBackground would wait here: the search field has focus)
    await waitFor(() => region(root, "stale-workout") && sheet(root) === null, "the unfinished-workout card, without the picker");
    reading.release();
    click(action(root, "continue-stale"));
    const edit = await waitFor(() => action(root, "edit-custom"), "the picker back, its menu still open");
    await sheetReady(root);
    await nap(40);
    ctx.assert.equal(document.activeElement === (action(root, "edit-custom") ?? edit), false, "focus moved to Edit exercise");
  }, { prepare: addMine });
});

// ---- the picker as a modal bottom sheet ----

const sheet = (root) => region(root, "picker-sheet");
const dialogOf = (root) => $(root, '[data-region="picker-sheet"] [role="dialog"]');
const sheetReady = (root) => waitFor(() => $(root, '[data-region="exercise-list"][data-state="ready"]'), "the picker's read to finish");
const locked = (root) => root.ownerDocument.body.classList.contains("sheet-open");
const openSheet = async (root) => {
  await openPicker(root);
  await sheetReady(root);
  return sheet(root);
};
const keyOn = (element, key, shiftKey = false) => element.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
// What Tab can reach inside the dialog: the same rule as the trap (enabled, not tabindex -1, drawn).
const tabStops = (root) => [...dialogOf(root).querySelectorAll("button, input, select, textarea, a[href], [tabindex]")]
  .filter((el) => !el.disabled && el.tabIndex >= 0 && el.closest("[inert]") === null && el.getClientRects().length > 0);

rule("picker sheet: a modal dialog named Choose exercise, over a backdrop hidden from assistive tech, and no pull-to-refresh on it", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    const shown = await openSheet(root);
    const dialog = dialogOf(root);
    ctx.assert.deepEqual([dialog.getAttribute("role"), dialog.getAttribute("aria-modal"), dialog.getAttribute("aria-label")], ["dialog", "true", "Choose exercise"]);
    ctx.assert.equal(shown.querySelector(".sheet-backdrop").getAttribute("aria-hidden"), "true");
    ctx.assert.equal(shown.hasAttribute("data-no-pull"), true);
    ctx.assert.equal(region(root, "exercise-list").hasAttribute("data-no-pull"), true);
  });
});

rule("picker sheet: the body class is on while the sheet is open and off after Cancel, after picking and after Escape", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    ctx.assert.equal(locked(root), false);
    await openSheet(root);
    ctx.assert.equal(locked(root), true, "open");
    click(action(root, "cancel-picker"));
    await waitFor(() => sheet(root) === null, "the sheet closed by Cancel");
    ctx.assert.equal(locked(root), false, "after Cancel");
    await openSheet(root);
    ctx.assert.equal(locked(root), true, "open again");
    click($(root, `[data-action="pick-exercise"][data-exercise-id="${BENCH}"]`));
    await waitFor(() => sheet(root) === null && lastPlanned(root), "the sheet closed by picking");
    ctx.assert.equal(locked(root), false, "after picking");
    await openSheet(root);
    ctx.assert.equal(locked(root), true, "open a third time");
    keyOn(field(root, "search"), "Escape");
    await waitFor(() => sheet(root) === null, "the sheet closed by Escape");
    ctx.assert.equal(locked(root), false, "after Escape");
  });
});

rule("picker sheet: everything outside the sheet is inert while it is open, and nothing is inert after it closes", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    for (const css of ["header.top", "nav.tabs", "section.view > section.card"]) {
      ctx.assert.equal($(root, css).inert, true, `${css} is inert`);
    }
    ctx.assert.equal(sheet(root).closest("[inert]"), null, "the sheet itself is not inert");
    click(action(root, "cancel-picker"));
    await waitFor(() => sheet(root) === null, "the sheet closed");
    ctx.assert.equal(root.querySelectorAll("[inert]").length, 0);
  });
});

rule("picker sheet: Tab on the last control goes to the first, and Shift+Tab on the first goes to the last", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    const stops = tabStops(root);
    ctx.assert.ok(stops.length > 2, `${stops.length} tab stops`);
    const [first, last] = [stops[0], stops[stops.length - 1]];
    last.focus();
    keyOn(last, "Tab");
    ctx.assert.equal(document.activeElement === first, true, "wrapped forward to the first");
    keyOn(first, "Tab", true);
    ctx.assert.equal(document.activeElement === last, true, "wrapped backward to the last");
  });
});

rule("picker sheet: Escape with the three-dot menu open closes only the menu, focus back on its button", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    click(menuButton(root, FLY.id));
    await waitFor(() => action(root, "edit-custom"), "the open menu");
    await sheetReady(root);
    keyOn(field(root, "search"), "Escape"); // from outside the menu: the sheet's handler, not the menu's
    await waitFor(() => action(root, "edit-custom") === null, "the menu closed");
    await waitFor(() => document.activeElement === menuButton(root, FLY.id), "focus on the three-dot button");
    ctx.assert.equal(sheet(root) !== null, true, "the sheet is still open");
    await sheetReady(root);
  }, { prepare: addMine });
});

rule("picker sheet: Escape with the edit form open closes only the form, focus back on the row's button", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    click(menuButton(root, FLY.id));
    click(await waitFor(() => action(root, "edit-custom"), "the open menu"));
    await waitFor(() => field(root, "custom-name"), "the edit form");
    await sheetReady(root);
    keyOn(field(root, "custom-name"), "Escape");
    await waitFor(() => $(root, ".custom-form") === null, "the form closed");
    await waitFor(() => document.activeElement === menuButton(root, FLY.id), "focus on the three-dot button");
    ctx.assert.equal(sheet(root) !== null, true, "the sheet is still open");
    await sheetReady(root);
  }, { prepare: addMine });
});

rule("picker sheet: Escape with the remove question open closes only the question; nothing is removed", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await askRemove(root, FLY.id);
    await sheetReady(root);
    // looked up after the fresh read: the question first drawn with the cached rows is replaced with the rows
    keyOn(region(root, "confirm-remove-custom").querySelector("button"), "Escape");
    await waitFor(() => region(root, "confirm-remove-custom") === null, "the question closed");
    ctx.assert.equal(sheet(root) !== null, true, "the sheet is still open");
    await sheetReady(root);
    ctx.assert.equal(menuButton(root, FLY.id) !== null, true, "the row is still there");
    const stored = await adapter.transaction(["exercises"], "readonly", (tx) => tx.get("exercises", FLY.id));
    ctx.assert.equal(stored?.id, FLY.id);
  }, { prepare: addMine });
});

rule("picker sheet: Escape with nothing else open closes the sheet and puts focus back on the button that opened it", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    await waitFor(() => document.activeElement === field(root, "search"), "focus in the search field on opening");
    keyOn(field(root, "search"), "Escape");
    await waitFor(() => sheet(root) === null, "the sheet closed");
    await waitFor(() => document.activeElement === action(root, "choose-exercise"), "focus on the opener");
    ctx.assert.equal(locked(root), false);
  });
});

rule("picker sheet: a tap on the backdrop closes it, with focus back on the opener; with the form open it does nothing, so typed text is never lost", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    await sheetReady(root);
    click(action(root, "add-custom"));
    await waitFor(() => field(root, "custom-name"), "the form");
    setValue(field(root, "custom-name"), "Half typed");
    click(sheet(root).querySelector(".sheet-backdrop"));
    await nap(150);
    ctx.assert.equal(field(root, "custom-name")?.value, "Half typed");
    click(action(root, "cancel-custom"));
    await waitFor(() => field(root, "custom-name") === null, "the form closed");
    await sheetReady(root);
    click(sheet(root).querySelector(".sheet-backdrop"));
    await waitFor(() => sheet(root) === null, "the sheet closed");
    ctx.assert.equal(locked(root), false);
    await waitFor(() => document.activeElement === action(root, "choose-exercise"), "focus on the opener");
  });
});

// A finger on the sheet's title row, from 100 px down to each y in turn, then let go.
async function pullSheet(root, ys, beforeLetGo = () => {}) {
  const bar = sheet(root).querySelector(".sheet-bar--pull");
  const send = (type, y) => bar.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 3, isPrimary: true, clientX: 40, clientY: y }));
  send("pointerdown", 100);
  for (const y of ys) {
    await nap(60);
    send("pointermove", y);
  }
  beforeLetGo();
  send("pointerup", ys.at(-1));
}
const shiftOf = (element) => new DOMMatrix(element.ownerDocument.defaultView.getComputedStyle(element).transform).f;

rule("picker sheet: pulled down it is exactly where the finger is and closes past the mark; a short pull goes back; pulled up it gives less and less", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const panel = () => dialogOf(root);
    await openSheet(root);
    await sheetReady(root);
    await nap(450); // the sheet has arrived
    await pullSheet(root, [130, 160], () => ctx.assert.equal(Math.round(shiftOf(panel())), 60, "60 px down is 60 px"));
    await waitFor(() => shiftOf(panel()) === 0, "back in place");
    await pullSheet(root, [50, 0], () => { const up = -shiftOf(panel()); ctx.assert.ok(up > 5 && up < 60, `100 px up moves it ${up}`); });
    await waitFor(() => shiftOf(panel()) === 0, "back in place again");
    ctx.assert.ok(sheet(root) !== null, "still open");
    await pullSheet(root, [200, 300]);
    await waitFor(() => sheet(root) === null, "closed");
    ctx.assert.equal(locked(root), false);
    await waitFor(() => frame.contentDocument.querySelector(".is-leaving") === null, "nothing is left behind");
  }, { width: 390, height: 700 });
});

rule("picker sheet: choosing is done at once and the leaving sheet is only a picture: outside the app, inert, without actions, gone in time; with reduced motion there is none", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const doc = frame.contentDocument;
    const still = frame.contentWindow.matchMedia("(prefers-reduced-motion: reduce)").matches;
    await openSheet(root);
    await sheetReady(root);
    await nap(450); // the sheet has arrived
    click($(root, `[data-action="pick-exercise"][data-exercise-id="${BENCH}"]`));
    await waitFor(() => sheet(root) === null && lastPlanned(root), "the exercise in the workout");
    const left = doc.querySelector(".is-leaving");
    if (still) ctx.assert.equal(left, null);
    else {
      ctx.assert.ok(left !== null && !root.contains(left) && left.inert && left.getAttribute("aria-hidden") === "true");
      ctx.assert.equal(left.querySelectorAll("[data-action], [data-region], [data-field], [id], [role]").length, 0);
      const flyer = doc.querySelector(".flyer");
      const old = left.querySelector(".is-picked .pick-name");
      ctx.assert.equal(frame.contentWindow.getComputedStyle(old).visibility, "hidden", "the name is never seen twice");
      for (const moving of [...flyer.getAnimations(), ...left.getAnimations({ subtree: true })]) { // back to the first frame
        moving.pause();
        moving.currentTime = moving.id === "hold" ? 1 : 0;
      }
      const middle = (element) => { const box = element.getBoundingClientRect(); return (box.top + box.bottom) / 2; };
      ctx.assert.ok(Math.abs(flyer.getBoundingClientRect().left - old.getBoundingClientRect().left) < 1.5 && Math.abs(middle(flyer) - middle(old)) < 1.5, `it sets off from exactly where it was (${middle(flyer)} and ${middle(old)})`);
      for (const moving of [...flyer.getAnimations(), ...left.getAnimations({ subtree: true })]) if (moving.id !== "hold") moving.play();
      // it lands exactly on the name that takes its place, and there is never a frame with neither
      const goal = $(root, ".entry h3");
      const flight = flyer.getAnimations().find((moving) => moving.id !== "hold");
      flight.pause();
      flight.currentTime = flight.effect.getComputedTiming().endTime - 0.01;
      const [hiding] = goal.getAnimations();
      hiding.pause();
      await waitFor(() => $(root, ".view").getAnimations({ subtree: true }).every((moving) => moving === hiding), "the card at rest");
      const text = (element) => { const range = doc.createRange(); range.selectNodeContents(element); return range.getBoundingClientRect(); };
      for (const side of ["left", "top", "width", "height"]) ctx.assert.ok(Math.abs(text(flyer)[side] - text(goal)[side]) < 0.6, `it lands in place, ${side}: ${text(flyer)[side]} and ${text(goal)[side]}`);
      flight.play();
      hiding.play();
      await waitFor(() => {
        const seen = frame.contentWindow.getComputedStyle(goal).opacity === "1";
        if (!seen && !flyer.isConnected) throw new Error("neither name is seen");
        return seen && !flyer.isConnected;
      }, "the name in its place");
    }
    await waitFor(() => doc.querySelector(".is-leaving, .flyer") === null, "all of it gone");
    ctx.assert.equal($(root, ".entry h3").textContent, "Barbell Bench Press");
  }, { width: 390, height: 700 });
});

rule("picker search: typing keeps the rows that still match, the very same elements, and nothing in the list is animated, not even when the list was still arriving", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    await sheetReady(root);
    setValue(field(root, "search"), "pre");
    await sheetReady(root);
    const list = region(root, "exercise-list");
    const bench = () => $(root, `[data-action="pick-exercise"][data-exercise-id="${BENCH}"]`);
    const was = bench();
    for (const query of ["pres", "press", "press b", "press be", "press bench"]) {
      setValue(field(root, "search"), query);
      await sheetReady(root);
      ctx.assert.ok(bench() === was, `"${query}": the same row`);
      const moving = [...list.querySelectorAll("li")].filter((row) => row.getAnimations().length > 0);
      ctx.assert.equal(moving.length, 0, `"${query}": nothing moves or fades`);
    }
    ctx.assert.deepEqual([...was.querySelectorAll("b")].map((b) => b.textContent), ["Bench", "Press"], "its letters follow the search");
  }, { width: 390, height: 700 });
});

// Every moving part of the list, stopped at `share` of its way.
const stopAt = (list, share) => {
  for (const moving of list.getAnimations({ subtree: true })) {
    if (moving.id === "hold") continue;
    moving.pause();
    moving.currentTime = share * moving.effect.getComputedTiming().endTime;
  }
};
const goOn = (list) => { for (const moving of list.getAnimations({ subtree: true })) if (moving.playState === "paused") moving.play(); };

rule("picker variations: the rows below slide off the block and back over it, opaque, by transforms alone, so on no frame is one row seen through another; nothing is left after", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const win = frame.contentWindow;
    const still = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const atRest = (list) => waitFor(() => list.getAnimations({ subtree: true }).length === 0, "all at rest");
    for (const query of ["", "curl"]) { // many rows below the block, then two
      await openSheet(root);
      await sheetReady(root);
      setValue(field(root, "search"), query);
      await sheetReady(root);
      const list = region(root, "exercise-list");
      await waitFor(() => $(root, '[data-action="pick-variations"]'), "a group");
      await atRest(list);
      const button = $(root, '[data-action="pick-variations"]');
      const head = button.closest("li");
      const below = [...list.children].slice([...list.children].indexOf(head) + 1);
      ctx.assert.ok(below.length >= 2, `${below.length} rows below`);
      for (const opening of [true, false]) {
        click(button);
        ctx.assert.ok($(root, '[data-action="pick-variations"]') === button && button.getAttribute("aria-expanded") === String(opening) && below.every((row) => row.isConnected), "every row is the element it was");
        ctx.assert.equal(region(root, "pick-open") !== null, opening, "for the app it is done at once");
        if (still) {
          ctx.assert.equal(list.getAnimations({ subtree: true }).length, 0);
          continue;
        }
        for (const share of [0, 0.3, 0.6, 0.9]) {
          stopAt(list, share);
          const box = list.getBoundingClientRect();
          let edge = head.getBoundingClientRect().bottom;
          const first = below[0].getBoundingClientRect();
          ctx.assert.ok(first.top > edge - 1.5, "the row below never covers the row that was tapped");
          for (const row of below) {
            const at = row.getBoundingClientRect();
            if (at.top >= box.bottom || at.bottom > box.bottom) break;
            ctx.assert.equal(win.getComputedStyle(row).backgroundColor, "rgb(22, 22, 24)", "opaque while it moves");
            ctx.assert.ok(row.contains(frame.contentDocument.elementFromPoint(at.left + 60, (at.top + at.bottom) / 2)), `${query || "all"}, ${opening ? "opening" : "closing"}, ${share}: the row is on top of the block`);
            edge = at.bottom;
          }
          const kinds = new Set(list.getAnimations({ subtree: true }).filter((a) => a.id !== "hold").flatMap((a) => a.effect.getKeyframes().flatMap(Object.keys)));
          ctx.assert.equal(["clipPath", "height", "top"].some((name) => kinds.has(name)), false, "only transforms and opacity");
          const under = list.querySelector(".fold-plate")?.getBoundingClientRect();
          if (query === "curl") ctx.assert.ok(under !== undefined && Math.abs(under.top - below.at(-1).getBoundingClientRect().bottom) < 1.5, `${opening ? "opening" : "closing"}, ${share}: the plate follows the last row (${under?.top}, ${below.at(-1).getBoundingClientRect().bottom})`);
        }
        goOn(list);
        await atRest(list);
        await waitFor(() => list.querySelector(".is-folding, .is-moving, .fold-plate") === null, "nothing left");
      }
      for (let i = 0; i < 5; i += 1) click(button); // quick taps end open, with one block
      await waitFor(() => list.querySelector(".is-folding, .is-moving, .fold-plate") === null, "nothing left after quick taps");
      ctx.assert.equal(list.querySelectorAll(".pick-open").length, 1);
      click(action(root, "cancel-picker"));
      await waitFor(() => sheet(root) === null, "closed");
    }
  }, { width: 390, height: 900, prepare: addCurls });
});

rule("picker sheet: the button that opens it stays in the page under the sheet, inert, at the same place before, during and after", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    const top = () => action(root, "choose-exercise").getBoundingClientRect().top;
    const was = top();
    await openSheet(root);
    ctx.assert.deepEqual([top(), action(root, "choose-exercise").inert], [was, true]);
    await sheetReady(root);
    click(action(root, "cancel-picker"));
    await waitFor(() => sheet(root) === null, "closed");
    ctx.assert.deepEqual([top(), action(root, "choose-exercise").inert], [was, false]);
  }, { width: 390, height: 700 });
});

rule("picker search: a letter after a pause moves the rows that stay to their new place; the next ones, typed at speed, do not", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    if (frame.contentWindow.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    await openSheet(root);
    await sheetReady(root);
    const list = region(root, "exercise-list");
    const moving = () => list.getAnimations({ subtree: true }).length;
    await waitFor(() => moving() === 0, "the list has arrived");
    setValue(field(root, "search"), "p");
    await sheetReady(root);
    ctx.assert.ok(moving() > 0, "the first letter");
    setValue(field(root, "search"), "pr");
    await sheetReady(root);
    ctx.assert.equal(moving(), 0, "at speed");
  }, { width: 390, height: 700 });
});

rule("picker filters: the chip opens a menu under it, Escape closes only the menu, a choice fills the chip and filters, and its X clears it", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    await sheetReady(root);
    const chip = () => action(root, "filter-muscle");
    const menu = () => $(root, ".filter-menu");
    chip().focus();
    click(chip());
    ctx.assert.equal(menu().hidden, false);
    ctx.assert.equal(chip().getAttribute("aria-expanded"), "true");
    ctx.assert.equal(menu().querySelectorAll('[role="option"]').length, 20);
    const [at, under] = [chip().getBoundingClientRect(), menu().getBoundingClientRect()];
    ctx.assert.ok(Math.abs(under.left - at.left) < 12 && under.right <= 320, "under its chip and on the screen");
    ctx.assert.equal(root.ownerDocument.activeElement.dataset.value, "chest", "from the keyboard, focus goes in");
    keyOn(root.ownerDocument.activeElement, "Escape");
    await waitFor(() => menu().hidden, "the menu closed");
    ctx.assert.ok(sheet(root) !== null && root.ownerDocument.activeElement === chip(), "the sheet stays, focus is back on the chip");
    click(chip());
    click($(root, '[data-action="filter-option"][data-value="quads"]'));
    await waitFor(() => pickRows(root).length > 0 && [...root.querySelectorAll(".pick-meta")].every((m) => m.textContent.includes("Quads")), "only quads");
    ctx.assert.equal(chip().textContent, "Quads");
    ctx.assert.equal(field(root, "filter-muscle").value, "quads");
    click(action(root, "clear-filter-muscle"));
    await waitFor(() => $(root, `[data-action="pick-exercise"][data-exercise-id="${BENCH}"]`), "every muscle again");
    ctx.assert.deepEqual([chip().textContent, action(root, "clear-filter-muscle").hidden], ["Muscle", true]);
    await sheetReady(root);
  }, { width: 320, height: 640 });
});

rule("picker search: typed words are picked out in the names as text, and a search with no match offers to create it with its name filled in", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    await sheetReady(root);
    setValue(field(root, "search"), "bench pre");
    const row = () => $(root, `[data-action="pick-exercise"][data-exercise-id="${BENCH}"] .pick-name`);
    await waitFor(() => row()?.querySelectorAll("b").length === 2, "two words picked out");
    ctx.assert.deepEqual([row().textContent, [...row().querySelectorAll("b")].map((b) => b.textContent)], ["Barbell Bench Press", ["Bench", "Pre"]]);
    setValue(field(root, "search"), "qqq <b>(x");
    click(await waitFor(() => action(root, "create-typed"), "the offer"));
    const name = await waitFor(() => field(root, "custom-name"), "the form");
    ctx.assert.equal(name.value, "qqq <b>(x");
    const save = action(root, "save-custom");
    ctx.assert.equal(save.classList.contains("is-ready"), false, "no main muscle yet");
    $(root, 'input[data-group="primary"][value="lats"]').click();
    ctx.assert.equal(save.classList.contains("is-ready"), true);
    click(save);
    await waitFor(() => sheet(root) === null && $(root, ".entry h3")?.textContent.includes("qqq <b>(x"), "added");
  });
});

rule("custom form: a muscle is a main one or one it also works, never both; Main and Also works show the same picture", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    await sheetReady(root);
    click(action(root, "add-custom"));
    await waitFor(() => field(root, "custom-name"), "the form");
    const box = (group, id) => $(root, `input[data-group="${group}"][value="${id}"]`);
    const role = (name) => $(root, `[data-action="muscle-role"][data-role="${name}"]`);
    ctx.assert.deepEqual([box("primary", "lats").closest("fieldset").hidden, box("secondary", "lats").closest("fieldset").hidden], [false, true]);
    box("primary", "lats").click();
    click(role("secondary"));
    ctx.assert.deepEqual([box("primary", "lats").closest("fieldset").hidden, box("secondary", "lats").closest("fieldset").hidden], [true, false]);
    ctx.assert.ok(box("secondary", "lats").closest(".chip").classList.contains("is-main"), "lats still shows as main");
    box("secondary", "lats").click();
    ctx.assert.deepEqual([box("primary", "lats").checked, box("secondary", "lats").checked], [false, true], "it changed sides");
    ctx.assert.ok(box("primary", "lats").closest(".chip").classList.contains("is-also"));
    ctx.assert.equal(amountOf(root, "lats"), "½");
    click(role("primary"));
    box("primary", "lats").click();
    ctx.assert.deepEqual([box("primary", "lats").checked, box("secondary", "lats").checked], [true, false], "and back");
    ctx.assert.equal(amountOf(root, "lats"), "", "a main muscle has no amount");
    click(action(root, "cancel-custom"));
    await waitFor(() => field(root, "custom-name") === null, "closed");
    await sheetReady(root);
  });
});

rule("picker sheet: a redraw while the sheet is open and a rest timer runs keeps the trap, the body class, the inert page and focus in the sheet", async (ctx) => {
  await withApp(ctx, async ({ root, app, services }) => {
    await pickExercise(root, "bench", BENCH);
    await services.logger.setRest(lastPlanned(root).dataset.setId, 5);
    await logOneSet(root, "8", "100", "kg");
    const first = () => loggedRows(root)[0];
    await waitFor(() => first().dataset.phase === "resting", "the timer to start");
    const old = await openSheet(root);
    action(root, "cancel-picker").focus(); // a button, not a field: a redraw nobody asked for does not wait for it
    const body = root.ownerDocument.body;
    const records = [];
    const observer = new MutationObserver((list) => records.push(...list));
    observer.observe(body, { attributes: true, attributeFilter: ["class"] });
    for (const css of ["header.top", "nav.tabs"]) observer.observe($(root, css), { attributes: true, attributeFilter: ["inert"] });
    ctx.assert.equal(first().dataset.phase, "resting", "the timer is still running at the redraw");
    await app.renderInBackground();
    await waitFor(() => sheet(root) !== null && sheet(root) !== old, "the redrawn sheet");
    await sheetReady(root);
    await new Promise((resolve) => setTimeout(resolve, 0));
    observer.disconnect();
    ctx.assert.deepEqual(records.map((r) => `${r.target.nodeName} ${r.attributeName}`), [], "the body class and the inert state never changed");
    ctx.assert.equal(locked(root), true);
    for (const css of ["header.top", "nav.tabs", "section.view > section.card"]) ctx.assert.equal($(root, css).inert, true, `${css} is inert`);
    ctx.assert.equal(document.activeElement === action(root, "cancel-picker"), true, "focus on the same control in the new sheet");
    const stops = tabStops(root);
    stops[stops.length - 1].focus();
    keyOn(stops[stops.length - 1], "Tab");
    ctx.assert.equal(document.activeElement === stops[0], true, "the trap works on the new sheet");
    await waitFor(() => first().dataset.phase === "done", "the timer to run out", 8000);
    ctx.assert.equal(locked(root), true, "still locked after the timer ran out");
    ctx.assert.equal(sheet(root).contains(document.activeElement), true, "focus still in the sheet");
    await sheetReady(root);
  });
});

rule("picker sheet: a fresh list read keeps the row holding focus, the very same element (0, 50 and 200 ms), and Escape right then closes the sheet", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    const doc = root.ownerDocument;
    const pick = () => $(root, `[data-action="pick-exercise"][data-exercise-id="${BENCH}"]`);
    const old = pick();
    old.focus();
    ctx.assert.equal(doc.activeElement === old, true, "the row has focus before the read");
    setValue(field(root, "search"), field(root, "search").value); // the same query: a fresh read
    ctx.assert.equal(region(root, "exercise-list").dataset.state, "loading");
    await sheetReady(root);
    for (const ms of [0, 50, 150]) {
      await nap(ms);
      ctx.assert.ok(old.isConnected && pick() === old && doc.activeElement === old, `the same row, still focused (after ${ms} ms more)`);
    }
    keyOn(doc.activeElement, "Escape"); // a real key goes to whatever has focus
    await waitFor(() => sheet(root) === null, "the sheet closed by Escape", 1000);
  });
});

rule("picker sheet: a fresh list read that filters out the row holding focus puts focus on the search field, and Escape then closes the sheet", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openSheet(root);
    const doc = root.ownerDocument;
    const old = $(root, `[data-action="pick-exercise"][data-exercise-id="${BENCH}"]`);
    old.focus();
    ctx.assert.equal(doc.activeElement === old, true, "the row has focus before the read");
    setValue(field(root, "search"), "zzzz no such exercise"); // focus stays on the row; the new query matches nothing
    const list = region(root, "exercise-list");
    await waitFor(() => !old.isConnected && list.dataset.state === "ready", "the rows replaced by the fresh read");
    ctx.assert.equal($(root, '[data-action="pick-exercise"]'), null, "no rows match the new query");
    ctx.assert.equal(doc.activeElement === field(root, "search"), true, `focus on the search field (got ${doc.activeElement?.nodeName})`);
    ctx.assert.equal(sheet(root).contains(doc.activeElement), true, "focus inside the sheet");
    keyOn(doc.activeElement, "Escape");
    await waitFor(() => sheet(root) === null, "the sheet closed by Escape", 1000);
  });
});

rule("picker sheet: after a hide, the notice and its Show it again button are inside the sheet, reachable, and bring the exercise back", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await askRemove(root, CURL.id);
    await sheetReady(root);
    click(region(root, "confirm-remove-custom").querySelector('[data-action="confirm-remove-custom"]'));
    await waitFor(() => noticeText(root).startsWith('Hid "Rope Curl".'), "the hide notice");
    const notice = region(root, "notice");
    ctx.assert.equal(dialogOf(root).contains(notice), true, "the notice is inside the sheet");
    const again = notice.querySelector('[data-action="restore-hidden"]');
    ctx.assert.equal(again.closest("[inert]"), null, "Show it again is not inert");
    ctx.assert.equal(tabStops(root).includes(again), true, "Show it again is a tab stop in the sheet");
    await sheetReady(root);
    click(again);
    await waitFor(() => noticeText(root) === '"Rope Curl" is back in the exercise list.', "the restored notice");
    await waitFor(() => menuButton(root, CURL.id), "the row back in the list");
    await sheetReady(root);
  }, { prepare: useCurl });
});

// A custom press with the triceps as its one secondary muscle and 16 sets done yesterday: on the Body tab the triceps
// get 16 x its weight (0.25: 4, level 1; 0.5: 8, level 2; 1: 16, level 4, with 20 as the darkest shade).
const PRESS = createExercise({ id: "c-press", name: "Band Press", primaryMuscles: ["chest"], secondaryMuscles: ["triceps"], equipmentTags: ["resistance_band"], isCustom: true });
const pressWorkout = (weights) => async (store) => {
  await store.saveExercise(weights === undefined ? PRESS : { ...PRESS, secondaryWeights: weights });
  const at = new Date(Date.now() - DAY_MS).toISOString();
  const sets = Array.from({ length: 16 }, (_, order) => ({ id: `wp-s${order}`, entryId: "wp-e", order, reps: 8, weightValue: 0, weightUnit: "kg", isWarmup: false, completedAt: at }));
  await store.saveWorkoutWithDetails({ id: "wp", startedAt: new Date(Date.now() - DAY_MS - 60000).toISOString(), endedAt: at }, [{ id: "wp-e", workoutId: "wp", exerciseId: PRESS.id, order: 0 }], sets);
};
const tricepsLevel = async (root) => {
  await goToTab(root, "body");
  await showView(root, "back");
  return [...diagram(root).querySelector('g[data-muscle="triceps"]').classList].find((name) => name.startsWith("level-"));
};
// The amount written on a muscle's "Also works" chip; "" when it is not ticked.
const amountOf = (root, muscle) => $(root, `input[data-group="secondary"][value="${muscle}"]`).closest("label").querySelector("i").textContent;
const roleHint = (root) => { click($(root, '[data-action="muscle-role"][data-role="secondary"]')); return $(root, ".form-hint").textContent; };
const openPress = async (root) => {
  await goToTab(root, "log");
  click(await openMenu(root, PRESS.id));
  await waitFor(() => field(root, "custom-name"), "the edit form");
  await sheetReady(root);
};
const storedPress = (adapter) => adapter.transaction(["exercises"], "readonly", (tx) => tx.get("exercises", PRESS.id));

rule("picker menu: a muscle it also works counts as half a set, with no amount to choose", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    ctx.assert.equal(await tricepsLevel(root), "level-2", "no stored weight counts 0.5: 8 of 20");
    await openPress(root);
    ctx.assert.equal($(root, '[data-action="secondary-weight"]'), null);
    ctx.assert.equal(roleHint(root), "Counts as half a set.");
    ctx.assert.deepEqual([amountOf(root, "triceps"), amountOf(root, "biceps")], ["½", ""]);
    $(root, 'input[data-group="secondary"][value="biceps"]').click();
    ctx.assert.equal(amountOf(root, "biceps"), "½");
    click(action(root, "save-edit-custom"));
    await waitFor(() => noticeText(root) === 'Saved "Band Press".', "the saved notice");
    const stored = await storedPress(adapter);
    ctx.assert.deepEqual(stored.secondaryWeights, { biceps: 0.5, triceps: 0.5 });
    ctx.assert.equal(await tricepsLevel(root), "level-2", "still half");
  }, { prepare: pressWorkout(undefined), width: 375 });
});

rule("picker menu: an amount stored before is shown and kept when another field is edited; taking the muscle off and on makes it half", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    ctx.assert.equal(await tricepsLevel(root), "level-1", "0.25: 4 of 20");
    await openPress(root);
    ctx.assert.equal(amountOf(root, "triceps"), "¼");
    ctx.assert.equal(roleHint(root), "Counts as half a set. An amount you set before stays until you take the muscle off.");
    setValue(field(root, "custom-name"), "Banded Press");
    $(root, 'input[data-group="equipment"][value="bodyweight"]').click();
    click(action(root, "save-edit-custom"));
    await waitFor(() => noticeText(root) === 'Saved "Banded Press".', "the saved notice");
    ctx.assert.deepEqual(await storedPress(adapter), { ...PRESS, name: "Banded Press", equipmentTags: ["resistance_band", "bodyweight"], secondaryWeights: { triceps: 0.25 } });
    ctx.assert.equal(await tricepsLevel(root), "level-1", "the weight did not change");
    await openPress(root);
    const triceps = $(root, 'input[data-group="secondary"][value="triceps"]');
    triceps.click();
    ctx.assert.equal(amountOf(root, "triceps"), "");
    triceps.click();
    ctx.assert.equal(amountOf(root, "triceps"), "½");
    click(action(root, "save-edit-custom"));
    await waitFor(async () => (await storedPress(adapter)).secondaryWeights.triceps === 0.5, "half is stored");
    ctx.assert.equal(await tricepsLevel(root), "level-2", "8 of 20");
  }, { prepare: pressWorkout({ triceps: 0.25 }) });
});

rule("picker menu: an unused exercise is offered Delete, with Keep focused; deleting says so, focuses the search field, and the row is gone", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    const question = await askRemove(root, FLY.id);
    ctx.assert.equal(question.getAttribute("role"), "alertdialog");
    ctx.assert.equal(question.querySelector("p").textContent, `Delete "Cable Fly"? It isn't used in any workout, template or the current session, so it is removed for good.`);
    ctx.assert.equal(action(root, "confirm-remove-custom").textContent, "Delete exercise");
    await waitFor(() => document.activeElement === action(root, "cancel-remove-custom"), "focus on Keep exercise");
    click(action(root, "confirm-remove-custom"));
    await waitFor(() => noticeText(root) === 'Deleted "Cable Fly".', "the deleted notice");
    ctx.assert.equal(region(root, "notice").getAttribute("role"), "status");
    ctx.assert.equal(action(root, "restore-hidden"), null);
    await waitFor(() => document.activeElement === field(root, "search"), "focus on the search field");
    await waitFor(() => pickRows(root).length === 17, "the list without it");
    ctx.assert.ok(!pickIds(root).includes(FLY.id));
    ctx.assert.equal(await adapter.transaction(["exercises"], "readonly", (tx) => tx.get("exercises", FLY.id)), undefined);
    await sheetReady(root);
  }, { prepare: addMine });
});

rule("picker menu: a used exercise is offered Hide with its uses; hiding keeps history, and Show it again in the notice brings it back", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, services }) => {
    await services.logger.saveWorkoutAsTemplate("wc", "Arms");
    const question = await askRemove(root, CURL.id);
    ctx.assert.equal(question.querySelector("p").textContent, `Hide "Rope Curl"? It is used in 1 workout and 1 template, so it is not deleted. It leaves the exercise list and search, and stays in your history, templates and backups.`);
    ctx.assert.equal(action(root, "confirm-remove-custom").textContent, "Hide exercise");
    click(action(root, "confirm-remove-custom"));
    await waitFor(() => noticeText(root).startsWith('Hid "Rope Curl".'), "the hidden notice");
    await waitFor(() => document.activeElement === field(root, "search"), "focus on the search field");
    await waitFor(() => !pickIds(root).includes(CURL.id), "the row gone");
    ctx.assert.equal((await adapter.transaction(["exercises"], "readonly", (tx) => tx.get("exercises", CURL.id))).retired, true);
    click(action(root, "restore-hidden"));
    await waitFor(() => noticeText(root) === '"Rope Curl" is back in the exercise list.', "the restored notice");
    await waitFor(() => pickIds(root).includes(CURL.id), "the row back");
    await waitFor(() => document.activeElement === field(root, "search"), "focus on the search field again");
    await sheetReady(root);
  }, { prepare: useCurl });
});

rule("picker menu: when the outcome differs from the question (used meanwhile), the notice says what really happened", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    await askRemove(root, FLY.id);
    ctx.assert.equal(action(root, "confirm-remove-custom").textContent, "Delete exercise");
    await services.logger.addSet(FLY.id); // another tab plans it while the question is open
    click(action(root, "confirm-remove-custom"));
    await waitFor(() => noticeText(root).startsWith('Hidden instead of deleted: "Cable Fly" is now used in the current session.'), "the outcome notice");
    ctx.assert.ok(action(root, "restore-hidden") !== null);
  }, { prepare: addMine });
});

rule("picker: adding a custom exercise with a hidden exercise's name offers Show it again, which restores it and adds it to the session", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    await services.logger.removeCustomExercise(CURL.id); // hidden: the workout uses it
    await openPicker(root);
    click(action(root, "add-custom"));
    setValue(await waitFor(() => field(root, "custom-name"), "the name field"), "rope CURL");
    $(root, 'input[data-group="primary"][value="biceps"]').checked = true;
    click(action(root, "save-custom"));
    const error = await waitFor(() => (region(root, "custom-error").hidden ? null : region(root, "custom-error")), "the refusal");
    ctx.assert.equal(error.textContent, 'You have a hidden exercise named "Rope Curl". Show it again');
    click(action(root, "restore-hidden-name"));
    await waitFor(() => noticeText(root) === '"Rope Curl" is back in the exercise list and added.', "the notice");
    await waitFor(() => plannedRows(root).length === 1, "one planned row");
    ctx.assert.deepEqual((await services.logger.listHiddenCustomExercises()).map((exercise) => exercise.id), []);
    // a name taken by a shown exercise keeps the plain refusal
    await openPicker(root);
    click(action(root, "add-custom"));
    setValue(await waitFor(() => field(root, "custom-name"), "the name field"), "cable fly");
    $(root, 'input[data-group="primary"][value="chest"]').checked = true;
    click(action(root, "save-custom"));
    await waitFor(() => !region(root, "custom-error").hidden, "the refusal");
    ctx.assert.equal(region(root, "custom-error").textContent, "name: an exercise with this name already exists");
    ctx.assert.equal(action(root, "restore-hidden-name"), null);
    await waitFor(() => $(root, '[data-region="exercise-list"][data-state="ready"]'), "the picker's read to finish before teardown");
  }, { prepare: useCurl });
});

rule("custom form: neck and abductors are offered as primary and secondary when adding and when editing, and a new exercise saves with them", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    const both = (group) => ["neck", "abductors"].every((id) => $(root, `.custom-form input[data-group="${group}"][value="${id}"]`) !== null);
    await openPicker(root);
    click(action(root, "add-custom"));
    setValue(await waitFor(() => field(root, "custom-name"), "the add form"), "Neck Harness Curl");
    ctx.assert.ok(both("primary") && both("secondary"));
    $(root, 'input[data-group="primary"][value="neck"]').checked = true;
    $(root, 'input[data-group="secondary"][value="abductors"]').checked = true;
    click(action(root, "save-custom"));
    await waitFor(() => noticeText(root) === 'Added "Neck Harness Curl".', "the added notice");
    const stored = (await adapter.transaction(["exercises"], "readonly", (tx) => tx.getAll("exercises"))).find((exercise) => exercise.name === "Neck Harness Curl");
    ctx.assert.deepEqual([stored.primaryMuscles, stored.secondaryMuscles, stored.isCustom], [["neck"], ["abductors"], true]);
    click(await openMenu(root, stored.id));
    await waitFor(() => action(root, "save-edit-custom"), "the edit form");
    ctx.assert.ok(both("primary") && both("secondary"));
    ctx.assert.equal($(root, 'input[data-group="primary"][value="neck"]').checked, true);
    ctx.assert.equal($(root, 'input[data-group="secondary"][value="abductors"]').checked, true);
    ctx.assert.equal(root.querySelectorAll('.custom-form input[data-group="primary"]').length, 20); // nothing listed twice
    await sheetReady(root);
  });
});

// ---- Settings: Hidden exercises ----

const hiddenIds = (root) => [...root.querySelectorAll('[data-region="hidden-exercises"] li[data-exercise-id]')].map((li) => li.dataset.exerciseId);
const hiddenNotice = (root) => (region(root, "hidden-notice") ? region(root, "hidden-notice").textContent : "");
const forHidden = (root, name, id) => $(root, `[data-action="${name}"][data-exercise-id="${id}"]`);

rule("settings hidden list: with none hidden it says so; it lists only hidden custom exercises, never a retired catalog one", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    await goToTab(root, "settings");
    await waitFor(() => region(root, "no-hidden"), "the empty list");
    ctx.assert.equal(region(root, "no-hidden").textContent, "No hidden exercises.");
    await services.logger.removeCustomExercise(CURL.id); // used: hidden
    await goToTab(root, "log");
    await goToTab(root, "settings");
    await waitFor(() => hiddenIds(root).length === 1, "one hidden exercise");
    ctx.assert.deepEqual(hiddenIds(root), [CURL.id]);
    ctx.assert.equal(region(root, "no-hidden"), null);
  }, {
    prepare: async (store) => {
      await useCurl(store);
      await store.saveExercise({ id: "Cat_old", name: "Old Row", primaryMuscles: ["lats"], origin: "upstream", upstreamId: "Cat_old", catalogVersion: 1, retired: true });
    },
  });
});

rule("settings hidden list: Show again brings the exercise back to the picker, says so, and focuses the section heading", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    await services.logger.removeCustomExercise(CURL.id);
    await goToTab(root, "settings");
    click(await waitFor(() => forHidden(root, "show-hidden", CURL.id), "Show again"));
    await waitFor(() => hiddenNotice(root) === '"Rope Curl" is back in the exercise list.', "the notice");
    ctx.assert.equal(region(root, "hidden-notice").getAttribute("role"), "status");
    await waitFor(() => document.activeElement === region(root, "hidden-exercises-heading"), "focus on the heading");
    ctx.assert.equal(region(root, "no-hidden").textContent, "No hidden exercises.");
    await goToTab(root, "log");
    await openPicker(root);
    await waitFor(() => pickIds(root).includes(CURL.id), "Rope Curl in the picker");
  }, { prepare: useCurl });
});

rule("settings hidden list: Delete for good is offered only when nothing uses the exercise, asks first with Keep focused, and reports the outcome", async (ctx) => {
  await withApp(ctx, async ({ root, services, adapter }) => {
    await services.logger.saveWorkoutAsTemplate("wc", "Arms"); // Rope Curl: a workout and a template
    await services.logger.removeCustomExercise(CURL.id);
    await services.logger.addSet(FLY.id); // Cable Fly: planned, so hiding it...
    await services.logger.removeCustomExercise(FLY.id);
    await services.logger.clearPlan(); // ...and then nothing uses it any more
    await goToTab(root, "settings");
    await waitFor(() => hiddenIds(root).length === 2, "two hidden exercises");
    ctx.assert.equal(forHidden(root, "delete-hidden", CURL.id), null); // used: never offered
    ctx.assert.ok(forHidden(root, "show-hidden", CURL.id) !== null);
    click(forHidden(root, "delete-hidden", FLY.id));
    const question = await waitFor(() => region(root, "confirm-delete-hidden"), "the question");
    ctx.assert.equal(question.getAttribute("role"), "alertdialog");
    ctx.assert.equal(question.querySelector("p").textContent, 'Delete "Cable Fly" for good? Nothing uses it any more. This cannot be undone.');
    await waitFor(() => document.activeElement === action(root, "cancel-delete-hidden"), "focus on Keep exercise");
    click(action(root, "cancel-delete-hidden"));
    await waitFor(() => document.activeElement === forHidden(root, "delete-hidden", FLY.id), "focus back on Delete for good");
    click(forHidden(root, "delete-hidden", FLY.id));
    click(await waitFor(() => action(root, "confirm-delete-hidden"), "the confirm button"));
    await waitFor(() => hiddenNotice(root) === 'Deleted "Cable Fly" for good.', "the notice");
    await waitFor(() => document.activeElement === region(root, "hidden-exercises-heading"), "focus on the heading");
    ctx.assert.deepEqual(hiddenIds(root), [CURL.id]);
    ctx.assert.equal(await adapter.transaction(["exercises"], "readonly", (tx) => tx.get("exercises", FLY.id)), undefined);
  }, { prepare: useCurl });
});

rule("settings hidden list: if the exercise is used again before Delete for good is confirmed, it is not deleted and the notice says so", async (ctx) => {
  await withApp(ctx, async ({ root, services, adapter, store }) => {
    await services.logger.addSet(FLY.id);
    await services.logger.removeCustomExercise(FLY.id);
    await services.logger.clearPlan();
    await goToTab(root, "settings");
    click(await waitFor(() => forHidden(root, "delete-hidden", FLY.id), "Delete for good"));
    await waitFor(() => action(root, "confirm-delete-hidden"), "the question");
    await store.saveTemplate({ id: "t-fly", name: "Chest", exercises: [{ exerciseId: FLY.id, setCount: 2 }] }); // another tab
    click(action(root, "confirm-delete-hidden"));
    await waitFor(() => hiddenNotice(root) === '"Cable Fly" was not deleted: it is in use again, so it stays hidden.', "the notice");
    ctx.assert.equal((await adapter.transaction(["exercises"], "readonly", (tx) => tx.get("exercises", FLY.id))).retired, true);
    ctx.assert.equal(forHidden(root, "delete-hidden", FLY.id), null);
  }, { prepare: addMine });
});

rule("tabs: selecting Body shows the Body heading and no other panel", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "body");
    const sections = root.querySelectorAll("#view > section.view");
    ctx.assert.equal(sections.length, 1, "exactly one panel is shown");
    ctx.assert.equal(sections[0].getAttribute("aria-label"), "Body");
    ctx.assert.equal(sections[0].querySelector("h2").textContent, "Body");
    ctx.assert.equal(action(root, "choose-exercise"), null, "the New panel is not shown");
    ctx.assert.equal(root.querySelectorAll('[data-action="set-unit"]').length, 0, "the Settings panel is not shown");
    ctx.assert.equal($(root, '[data-action="tab"][data-tab="body"]').getAttribute("aria-current"), "page");
  });
});

// ---- warm-up sets ----

const numberButtons = (root) => [...root.querySelectorAll('li.set-row [data-action="toggle-warmup"]')];

rule("ui: the set number is a button that toggles a warm-up (W) and back, numbering skips warm-ups, with labels and aria-pressed", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await pickExercise(root, "bench", BENCH);
    click(await waitFor(() => action(root, "add-set"), "the Add set button"));
    await waitFor(() => numberButtons(root).length === 2, "two rows");
    const state = () => numberButtons(root).map((b) => [b.textContent, b.getAttribute("aria-pressed"), b.getAttribute("aria-label")]);
    ctx.assert.deepEqual(state(), [
      ["1", "false", "Set 1, tap to mark as warm-up"],
      ["2", "false", "Set 2, tap to mark as warm-up"],
    ]);
    ctx.assert.ok(numberButtons(root)[0].getBoundingClientRect().width >= 43.99 && numberButtons(root)[0].getBoundingClientRect().height >= 43.99);
    click(numberButtons(root)[0]);
    await waitFor(() => numberButtons(root)[0].textContent === "W", "the W");
    ctx.assert.deepEqual(state(), [
      ["W", "true", "Warm-up set, tap to mark as working set"],
      ["1", "false", "Set 1, tap to mark as warm-up"],
    ]);
    // a checked warm-up starts no timer and has no rest line; marking a checked working set keeps its timer
    const fill = ({ dataset: { setId } }, weight) => {
      typeNumber(root, rowOf(root, setId), "reps", "5");
      typeNumber(root, rowOf(root, setId), "weight", weight);
      click(rowOf(root, setId).querySelector('[data-action="toggle-set"]'));
    };
    fill(plannedRows(root)[0], "40");
    await waitFor(() => loggedRows(root).length === 1, "the warm-up checked");
    ctx.assert.equal(loggedRows(root)[0].querySelector(".rest-line"), null);
    ctx.assert.equal(root.querySelector('[data-phase="resting"]'), null);
    fill(plannedRows(root)[0], "100");
    await waitFor(() => root.querySelector('[data-phase="resting"]'), "the rest timer running");
    click(numberButtons(root)[1]); // mark the resting working set as a warm-up: the timer keeps running
    await waitFor(() => numberButtons(root)[1].textContent === "W", "the second W");
    ctx.assert.ok(root.querySelector('[data-phase="resting"]'), "the timer is untouched");
    click(numberButtons(root)[0]); // back to a working set
    await waitFor(() => numberButtons(root)[0].textContent === "1", "the number back");
    ctx.assert.deepEqual(state().map((s) => s[1]), ["false", "true"]);
  }, { width: 390 }); // the real stylesheet is loaded, for the 44 px target
});

rule("ui: a finished workout's detail shows W on warm-up sets, numbers the working sets 1, 2, and never gives a warm-up a PR label", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openWorkout(root, 0);
    const lines = [...root.querySelectorAll(".card.entry li")];
    ctx.assert.equal(lines.length, 3);
    ctx.assert.equal(lines[0].querySelector('[data-region="warmup"]').textContent, "W");
    ctx.assert.equal(lines[0].querySelector('[data-region="pr"]'), null);
    ctx.assert.ok(lines[1].textContent.startsWith("1."));
    ctx.assert.ok(lines[2].textContent.startsWith("2."));
    ctx.assert.equal(lines[1].querySelector('[data-region="warmup"]'), null);
    ctx.assert.equal(lines[0].dataset.warmup, "true");
  }, {
    prepare: async (store) => {
      const at = new Date(Date.now() - 24 * HOUR).toISOString();
      const sets = [[300, true], [100, false], [90, false]].map(([weightValue, isWarmup], order) => ({
        id: `ws-${order}`, entryId: "we", order, reps: 5, weightValue, weightUnit: "kg", isWarmup, restSeconds: null, completedAt: at,
      }));
      await store.setPreferredUnit("kg");
      await store.saveWorkoutWithDetails(
        { id: "ww", startedAt: at, endedAt: at, notes: "" },
        [{ id: "we", workoutId: "ww", exerciseId: BENCH, order: 0, supersetGroup: null, notes: "" }],
        sets,
      );
    },
  });
});

// A workout with one normal set and two timed sets (no reps): 45 s at weight 0, and 1:15 at 10 kg. `ago` is how
// long ago it started; endedAt is set when `finished`.
const timedWorkout = (ago, finished) => async (store) => {
  const at = new Date(Date.now() - ago).toISOString();
  await store.setPreferredUnit("kg");
  await store.saveWorkoutWithDetails(
    { id: "tw", startedAt: at, endedAt: finished ? at : null, notes: "" },
    [{ id: "te", workoutId: "tw", exerciseId: BENCH, order: 0, supersetGroup: null, notes: "" }],
    [
      { id: "t0", entryId: "te", order: 0, reps: 8, weightValue: 100, weightUnit: "kg", isWarmup: false, restSeconds: null, completedAt: at },
      { id: "t1", entryId: "te", order: 1, weightValue: 0, weightUnit: "kg", isWarmup: false, restSeconds: null, completedAt: at, durationSeconds: 45 },
      { id: "t2", entryId: "te", order: 2, weightValue: 10, weightUnit: "kg", isWarmup: false, restSeconds: null, completedAt: at, durationSeconds: 75 },
    ],
  );
};

rule("ui: a timed set shows its time where reps go, no 0 kg at weight 0, and can be typed in on the Log tab; History and the unfinished-workout list show the time too", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await waitFor(() => loggedRows(root).length === 3, "the three logged rows");
    const [normal, plank, timed] = loggedRows(root);
    ctx.assert.equal(normal.querySelector('[data-cell="reps"]').textContent, "8 reps");
    ctx.assert.ok(normal.querySelector('[data-action="edit-value"]'));
    ctx.assert.equal(plank.querySelector('[data-cell="reps"]').textContent, "45 s");
    ctx.assert.equal(plank.querySelector('[data-cell="weight"]').textContent, "");
    ctx.assert.equal(timed.querySelector('[data-cell="reps"]').textContent, "1:15");
    ctx.assert.equal(timed.querySelector('[data-cell="weight"]').textContent, "10 kg");
    for (const row of [plank, timed]) ctx.assert.deepEqual([...row.querySelectorAll('[data-action="edit-value"]')].map((cell) => cell.dataset.field), ["weight", "time"]);
    ctx.assert.ok(!root.textContent.includes("undefined"));
  }, { prepare: timedWorkout(10 * 60 * 1000, false) });

  await withApp(ctx, async ({ root }) => {
    await openWorkout(root, 0);
    const lines = [...root.querySelectorAll(".card.entry li")].map((line) => line.querySelector(".set-text").textContent);
    ctx.assert.deepEqual(lines.map((text) => text.replace(/^\S+\s/, "")), ["8 reps · 100 kg", "45 s", "1:15 · 10 kg"]);
    ctx.assert.equal(region(root, "records").textContent, "Records: Heaviest 100 kg · Est. 1RM 126.7 kg · Longest 1:15");
    ctx.assert.equal(root.querySelectorAll('[data-region="pr"]').length, 3, "each timed set was the longest when done");
    ctx.assert.ok(!root.textContent.includes("undefined"));
  }, { prepare: timedWorkout(24 * HOUR, true) });

  await withApp(ctx, async ({ root }) => {
    const card = await waitFor(() => region(root, "stale-workout"), "the unfinished workout notice");
    const lines = [...card.querySelectorAll(".set-text")].map((line) => line.textContent.replace(/^\S+\s/, ""));
    ctx.assert.deepEqual(lines, ["8 reps · 100 kg", "45 s", "1:15 · 10 kg"]);
    ctx.assert.ok(!root.textContent.includes("undefined"));
  }, { prepare: timedWorkout(14 * HOUR, false) });
});

// The keys, the switch and the History form are screens of their own, so they are clicked through once, down to what is stored.
rule("ui: an exercise is switched to a time, typed on the pad (130 is 1:30) and checked; the next set suggests it; History's Edit changes it and turns it back into reps", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    const stored = async () => (await adapter.transaction(["sets"], "readonly", (tx) => tx.getAll("sets"))).map(({ reps, durationSeconds, weightValue }) => ({ reps, durationSeconds, weightValue }));
    await pickExercise(root, "bench", BENCH);
    const row = () => lastPlanned(root);
    await waitFor(row, "the first row");
    await exerciseMenu(root, BENCH, "switch-timed");
    await waitFor(() => numberCell(row(), "time"), "a place for the time");
    ctx.assert.equal(numberCell(row(), "reps"), null);
    typeNumber(root, row(), "weight", "10");
    padKey(root, "go");
    for (const key of "130") padKey(root, key);
    ctx.assert.equal(shownNumber(row(), "time"), "1:30");
    padKey(root, "plus");
    ctx.assert.equal(shownNumber(row(), "time"), "1:35");
    click($(row(), '[data-action="toggle-set"]'));
    await waitFor(() => loggedRows(root).length === 1, "the checked set");
    ctx.assert.deepEqual(await stored(), [{ reps: undefined, durationSeconds: 95, weightValue: 10 }]);
    click(action(root, "add-set"));
    await waitFor(row, "the next row");
    ctx.assert.deepEqual([shownNumber(row(), "time"), isSuggested(row(), "time")], ["1:35", true]);
    typeNumber(root, loggedRows(root)[0], "time", "45"); // a checked set is typed in too
    await closeNumberPad(root);
    await waitForStored(async () => (await stored())[0].durationSeconds === 45, "the new time");
    ctx.assert.deepEqual(await stored(), [{ reps: undefined, durationSeconds: 45, weightValue: 10 }]);
  });
  await withApp(ctx, async ({ root, adapter }) => {
    const sets = async () => (await adapter.transaction(["sets"], "readonly", (tx) => tx.getAll("sets"))).filter((set) => set.entryId === "te").sort((a, b) => a.order - b.order).map(({ reps, durationSeconds }) => [reps, durationSeconds]);
    await openWorkout(root, 0);
    click(await workoutMenu(root, "edit-workout"));
    await waitFor(() => pastSets(root).length === 3, "the editor");
    const time = field(pastSets(root)[2], "past-time");
    ctx.assert.equal(time.value, "1:15");
    click(time);
    for (const key of "200") padKey(root, key);
    ctx.assert.equal(time.value, "2:00");
    const kind = field(pastSets(root)[1], "past-kind");
    kind.value = "reps";
    kind.dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => field(pastSets(root)[1], "past-reps"), "reps again");
    ctx.assert.equal(field(pastSets(root)[1], "past-reps").value, "45");
    click(action(root, "save-past-edit"));
    await waitFor(() => action(root, "workout-menu"), "the saved workout");
    ctx.assert.deepEqual(await sets(), [[8, undefined], [45, undefined], [undefined, 120]]);
  }, { prepare: timedWorkout(24 * HOUR, true) });
});

// The start is moved back in the store, so that a minute need not pass.
rule("ui: the stopwatch of a timed set: Stop puts the time in the row and logs nothing; the check of a running set logs it; it goes with its row", async (ctx) => {
  const stopwatch = memoryStopwatch();
  await withApp(ctx, async ({ root, adapter }) => {
    const stored = async () => (await adapter.transaction(["sets"], "readonly", (tx) => tx.getAll("sets"))).map(({ reps, durationSeconds, weightValue }) => [reps, durationSeconds, weightValue]);
    const start = () => action(root, "start-stopwatch");
    const stop = () => action(root, "stop-stopwatch");
    await pickExercise(root, "bench", BENCH);
    const row = () => lastPlanned(root);
    ctx.assert.equal(start(), null); // a set of reps has none
    await exerciseMenu(root, BENCH, "switch-timed");
    await waitFor(start, "Start");
    typeNumber(root, row(), "weight", "10");
    await closeNumberPad(root);

    click(start());
    await waitFor(stop, "Stop");
    click(stop()); // a double tap: still running
    ctx.assert.ok(stopwatch.running() !== null);
    stopwatch.start(row().dataset.setId, Date.now() - 62_300);
    click(stop());
    await waitFor(start, "Start again");
    ctx.assert.deepEqual([shownNumber(row(), "time"), isSuggested(row(), "time")], ["1:02", false]);
    ctx.assert.deepEqual([await stored(), stopwatch.running()], [[], null]);

    // Started again by mistake: the time before comes back with Undo.
    await new Promise((resolve) => setTimeout(resolve, 550));
    click(start());
    await waitFor(stop, "the second run");
    ctx.assert.equal(shownNumber(row(), "time"), "0:00");
    click(await waitFor(() => action(root, "undo"), "Undo"));
    await waitFor(start, "the time from before");
    ctx.assert.equal(shownNumber(row(), "time"), "1:02");

    click(start());
    await waitFor(stop, "the third run");
    stopwatch.start(row().dataset.setId, Date.now() - 45_300);
    click($(row(), '[data-action="toggle-set"]'));
    await waitFor(() => loggedRows(root).length === 1, "the checked set");
    ctx.assert.deepEqual([await stored(), stopwatch.running()], [[[undefined, 45, 10]], null]);

    click(action(root, "add-set"));
    await waitFor(start, "the next set");
    click(start());
    await waitFor(stop, "the last run");
    await exerciseMenu(root, BENCH, "switch-timed");
    await waitFor(() => numberCell(row(), "reps"), "reps again");
    await waitFor(() => stopwatch.running() === null, "the end of the stopwatch");
  }, { stopwatch });
});

// ---- the History detail: collapsible cards, the "Finished" line and the top bar ----

const shownSets = (root) => [...root.querySelectorAll(".entry-card .sets li")].filter((line) => line.getBoundingClientRect().height > 0).length;
const factsText = (root) => region(root, "workout-date").textContent;

rule("history detail: every set shows at once under its exercise, with nothing to open, and still does after the delete question is asked and cancelled", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openWorkout(root, 0);
    ctx.assert.equal(root.querySelectorAll(".entry").length, 1);
    ctx.assert.equal(shownSets(root), 2);
    ctx.assert.equal($(root, ".entry [aria-expanded]"), null);
    click(await workoutMenu(root, "delete-workout"));
    await waitFor(() => region(root, "confirm-delete"), "the delete question");
    click(action(root, "cancel-delete-workout"));
    await waitFor(() => !region(root, "confirm-delete"), "the question to close");
    ctx.assert.equal(shownSets(root), 2);
    ctx.assert.equal(root.querySelectorAll('[data-region="history-list"]').length, 0, "still in the workout");
  }, { prepare: finishedWorkouts([[["5", "100"], ["3", "110"]]]) });
});

rule("history detail: the facts under the title give the length only for an end a minute or more after the start", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await openWorkout(root, 0);
    const reopenWith = async (endedAt) => {
      await adapter.transaction(["workouts"], "readwrite", async (tx) => {
        const [workout] = await tx.getAll("workouts");
        await tx.put("workouts", { ...workout, endedAt: endedAt(workout) });
      });
      click(action(root, "back-to-history"));
      await waitFor(() => region(root, "history-list"), "the list");
      click(action(root, "open-workout"));
      await waitFor(() => action(root, "back-to-history"), "the detail");
    };
    const later = (workout, minutes) => new Date(Date.parse(workout.startedAt) + minutes * 60 * 1000).toISOString();
    await reopenWith((workout) => later(workout, 75));
    ctx.assert.ok(factsText(root).includes("· 1 h 15 min ·"), factsText(root));
    for (const [what, endedAt] of [["before the start", (workout) => later(workout, -1)], ["equal to the start", (workout) => workout.startedAt], ["no time", () => "not a time"]]) {
      await reopenWith(endedAt);
      ctx.assert.ok(!/\bmin\b/.test(factsText(root)) && factsText(root).endsWith("1 set"), `an end ${what}: ${factsText(root)}`);
      ctx.assert.ok(!/Invalid|undefined|NaN/.test(root.textContent), `an end ${what}`);
    }
  }, { prepare: finishedWorkouts([[["5", "100"]]]) });
});

for (const width of [390, 320]) {
  rule(`styles: at ${width} px the History detail's Back and three dots are 44 px, at the two ends, its menu rows are 44 px high, and nothing scrolls sideways`, async (ctx) => {
    await withApp(ctx, async ({ root, frame }) => {
      await openWorkout(root, 0);
      const bar = root.querySelector(".detail-bar");
      const barBox = bar.getBoundingClientRect();
      const buttons = [...bar.querySelectorAll("button")];
      ctx.assert.deepEqual(buttons.map((b) => b.dataset.action), ["back-to-history", "workout-menu"]);
      for (const b of buttons) ctx.assert.ok(b.getBoundingClientRect().height >= 43.99, `${b.dataset.action} is ${b.getBoundingClientRect().height} high`);
      ctx.assert.ok(Math.abs(buttons[1].getBoundingClientRect().right - barBox.right) <= 1, "the three dots are at the right end");
      const doc = frame.contentDocument.documentElement;
      ctx.assert.ok(doc.scrollWidth <= doc.clientWidth, "no sideways scroll");
      click(buttons[1]);
      const rows = [...(await waitFor(() => region(root, "workout-menu"), "the menu")).querySelectorAll(".sheet-row")];
      ctx.assert.deepEqual(rows.map((b) => b.dataset.action), ["edit-workout", "save-template", "delete-workout"]);
      for (const b of rows) ctx.assert.ok(b.offsetHeight >= 44, `${b.dataset.action} is ${b.offsetHeight} high`);
    }, { prepare: finishedWorkouts([[["5", "100"]]]), width });
  });
}

rule("history detail: a tap on the name, the Records line or a set leaves the workout as it is", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    await openWorkout(root, 0);
    const doc = frame.contentDocument;
    await waitFor(() => noPictures(doc), "the page to have slid in");
    const card = () => root.querySelector(".entry");
    for (const [what, css] of [["the name", "h3"], ["the Records line", '[data-region="records"]'], ["a set", ".set-text"]]) {
      card().querySelector(css).click();
      ctx.assert.equal(shownSets(root), 3, `after a tap on ${what}`);
      ctx.assert.equal($(root, ".sheet"), null, `nothing opens on a tap on ${what}`);
      ctx.assert.ok(action(root, "back-to-history"));
    }
  }, { prepare: finishedWorkouts([[["5", "100"], ["3", "110"], ["8", "80"]]]), width: 390 });
});

// A scripted key event never activates a button, so the page alone can only check what the browser's own Enter and
// Space handling depends on: a real enabled button in the tab order that takes focus. Run by tools/drive.mjs, the rule
// also asks it for real key presses (window.apogeeKey) and checks the menu.
rule("history detail: the three dots are an enabled, focusable button; real Enter and Space presses (sent by tools/drive.mjs) open the menu", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await openWorkout(root, 0);
    const dots = () => workoutDots(root);
    ctx.assert.ok(dots() instanceof HTMLButtonElement && !dots().disabled && dots().tabIndex === 0, "a real, enabled button in the tab order");
    dots().focus();
    ctx.assert.equal(document.activeElement, dots(), "it takes focus");
    if (typeof window.apogeeKey !== "function") {
      layoutMeasures.push("workout menu: real Enter and Space presses were NOT sent (the page was not run by tools/drive.mjs)");
      return;
    }
    for (const key of ["Enter", "Space"]) {
      dots().focus();
      window.apogeeKey(key);
      await waitFor(() => region(root, "workout-menu"), `a real ${key} press to open the menu`);
      click(action(root, "close-sheet"));
      await waitFor(() => !region(root, "workout-menu") && document.activeElement === dots(), "closed, focus back on the three dots");
    }
  }, { prepare: finishedWorkouts([[["5", "100"], ["3", "110"]]]) });
});

// A finger from (x, y) to (x + across, y + down) on the page.
function swipe(target, x, across, down = 0) {
  for (const [type, at, y] of [["touchstart", x, 300], ["touchend", x + across, 300 + down]]) {
    const touch = { clientX: at, clientY: y };
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, "touches", { value: type === "touchend" ? [] : [touch] });
    Object.defineProperty(event, "changedTouches", { value: [touch] });
    target.dispatchEvent(event);
  }
}

rule("back: the open tab tapped again, and a swipe from the left edge, go one screen back; a changed edit asks first; a swipe from mid-screen or down the edge does nothing", async (ctx) => {
  await withApp(ctx, async ({ root, adapter }) => {
    await openWorkout(root, 0);
    const before = await rawCounts(adapter);
    swipe($(root, ".view"), 180, 150);
    swipe($(root, ".view"), 8, 80, 200);
    await nap(50);
    ctx.assert.ok(action(root, "back-to-history"), "still in the workout");
    swipe($(root, ".view"), 8, 150);
    await waitFor(() => region(root, "history-list"), "the list after a swipe");
    click(action(root, "open-workout"));
    await waitFor(() => action(root, "back-to-history"), "the workout again");
    click($(root, '[data-action="tab"][data-tab="history"]'));
    await waitFor(() => region(root, "history-list"), "the list after the tab");
    click(action(root, "open-workout"));
    click(await workoutMenu(root, "edit-workout"));
    setValue(await waitFor(() => field(root, "past-name"), "the editor"), "Changed");
    swipe($(root, ".view"), 8, 150);
    await waitFor(() => action(root, "keep-past-edit"), "the question");
    ctx.assert.equal(field(root, "past-name").value, "Changed", "nothing lost");
    ctx.assert.deepEqual(await rawCounts(adapter), before);
  }, { prepare: finishedWorkouts([[["5", "100"]]]), width: 390 });
});

// ---- button.small: the 44 px touch target, on the screens that draw one ----

rule("styles: every small button drawn is at least 44 px high (the inbox and its backup reminder, a template's row and its rename form, a workout's detail, Settings with a hidden exercise)", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    const seen = [];
    const measure = (screen) => {
      const buttons = [...root.querySelectorAll("button.small")].filter((b) => b.getClientRects().length > 0);
      for (const b of buttons) seen.push({ screen, button: b.dataset.action ?? b.textContent, height: Math.round(b.getBoundingClientRect().height * 10) / 10 });
      return buttons.length;
    };
    await openInbox(root);
    await waitFor(() => region(root, "backup-reminder") && !region(root, "backup-reminder").hidden, "the reminder");
    ctx.assert.ok(measure("Inbox") >= 3, "Back and the reminder's two buttons");
    await goToTab(root, "log");
    await waitFor(() => action(root, "start-template"), "the template");
    ctx.assert.ok(measure("New") >= 1, "the template's Start");
    await templateMenu(root, "rename-template"); // Rename and Delete are behind the three dots, rows of a sheet
    for (const row of region(root, "template-actions").querySelectorAll(".sheet-row")) ctx.assert.ok(row.offsetHeight >= 44, `${row.dataset.action} is ${row.offsetHeight} high`);
    click(action(root, "rename-template"));
    await waitFor(() => action(root, "save-rename-template"), "the rename form");
    measure("New, rename form");
    click(action(root, "cancel-rename-template"));
    await waitFor(() => action(root, "save-rename-template") === null && action(root, "template-menu"), "the rename form to close");
    await openWorkout(root, 0);
    measure("History detail");
    await goToTab(root, "settings");
    await waitFor(() => $(root, '[data-region="hidden-exercises"] li[data-exercise-id]'), "the hidden exercise");
    ctx.assert.ok(measure("Settings") >= 1, "the hidden exercise's");
    layoutMeasures.push(`small buttons: ${seen.length} measured on 5 screens at 390 px, heights ${[...new Set(seen.map((s) => s.height))].sort((a, b) => a - b).join(", ")} px`);
    ctx.assert.deepEqual(seen.filter((s) => s.height < 44), [], "small buttons under 44 px");
  }, {
    prepare: async (store) => {
      await finishedWorkouts([[["5", "100"]]])(store);
      await store.saveTemplate({ id: "t-a", name: "Push", exercises: [{ exerciseId: BENCH, setCount: 1 }] });
      await store.saveExercise({ ...CURL, retired: true });
    },
    width: 390,
  });
});

rule("new tab: Delete exercise in the three-dot menu removes an exercise with nothing checked at once; with checked sets it asks first, Keep changes nothing, and Delete removes all its sets", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, frame }) => {
    const doc = frame ? frame.contentDocument : document;
    const forId = (name, id) => $(root, `[data-action="${name}"][data-exercise-id="${id}"]`);
    const SQ = "seed-barbell-squat";
    const atRest = () => waitFor(() => $(root, ".sheet--action") === null, "the last sheet gone");
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    click(action(root, "add-set"));
    await waitFor(() => plannedRows(root).length === 1, "an unchecked bench set");
    await pickExercise(root, "squat", SQ);
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });

    // added by mistake: nothing checked, so no question
    click(forId("exercise-menu", SQ));
    click(await waitFor(() => forId("delete-exercise", SQ), "Delete exercise in the squat's menu"));
    await waitFor(() => $(root, `.entry[data-exercise-id="${SQ}"]`) === null, "the squat to go at once");
    ctx.assert.equal(root.querySelector('[data-action="confirm-delete-exercise"]'), null, "no question");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });
    // Undo brings it back in its place; then it goes for good
    click(await waitFor(() => action(root, "undo"), "Undo"));
    await waitFor(() => $(root, `.entry[data-exercise-id="${SQ}"]`), "the squat again");
    await atRest();
    click(forId("exercise-menu", SQ));
    click(await waitFor(() => forId("delete-exercise", SQ), "Delete exercise in the squat's menu again"));
    await waitFor(() => $(root, `.entry[data-exercise-id="${SQ}"]`) === null, "the squat to go again");
    await atRest();

    click(forId("exercise-menu", BENCH));
    click(await waitFor(() => forId("delete-exercise", BENCH), "Delete exercise in the bench's menu"));
    await waitForText(root, "Delete Barbell Bench Press and its 2 sets (1 checked)?");
    await waitFor(() => doc.activeElement === forId("keep-exercise", BENCH), "focus on Keep");
    click(forId("keep-exercise", BENCH));
    await waitFor(() => !root.textContent.includes("Delete Barbell Bench Press"), "the question to close");
    await atRest();
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 1, sets: 1 });

    click(forId("exercise-menu", BENCH));
    click(await waitFor(() => forId("delete-exercise", BENCH), "Delete exercise again"));
    click(await waitFor(() => forId("confirm-delete-exercise", BENCH), "the confirm button"));
    await waitFor(() => $(root, `.entry[data-exercise-id="${BENCH}"]`) === null, "the bench block to go");
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 1, entries: 0, sets: 0 }, "the workout stays open, empty");
    ctx.assert.equal(errorText(root), "");
  }, { width: 390, height: 800 });
});

rule("new tab: How to do it is the first row of the three-dot menu of an exercise with a 3D demo and of no other; it opens over a page out of reach, draws, turns, and Escape gives focus back", async (ctx) => {
  await withApp(ctx, async ({ root, adapter, frame }) => {
    const doc = frame.contentDocument;
    const forId = (name, id) => $(root, `[data-action="${name}"][data-exercise-id="${id}"]`);
    const SQ = "seed-barbell-squat", OWN = "own-exercise"; // an exercise the user made never has a demo
    await pickExercise(root, "own exercise", OWN);
    await pickExercise(root, "squat", SQ);
    click(await waitFor(() => forId("exercise-menu", OWN), "the own exercise's three dots"));
    await waitFor(() => forId("delete-exercise", OWN), "the own exercise's menu");
    ctx.assert.equal(forId("show-demo", OWN), null, "no demo, no row");
    await closeSheet(root);
    forId("exercise-menu", SQ).focus();
    click(forId("exercise-menu", SQ));
    const row = await waitFor(() => forId("show-demo", SQ), "How to do it");
    ctx.assert.equal(row, row.parentElement.firstElementChild);
    click(row);
    const sheet = await waitFor(() => doc.querySelector('[data-region="demo-sheet"]'), "the demo");
    ctx.assert.equal(root.inert, true);
    await waitFor(() => forId("show-demo", SQ) === null, "the menu closed");
    await waitFor(() => !sheet.querySelector('[data-action="demo-play"]').hidden, "the figure", 20000);
    const canvas = sheet.querySelector("canvas");
    const drag = (type, x) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: 300, bubbles: true }));
    ctx.assert.equal(sheet.querySelector('[data-action="demo-reset"]').hidden, true);
    drag("pointerdown", 100); drag("pointermove", 160); drag("pointerup", 160);
    ctx.assert.equal(sheet.querySelector('[data-action="demo-reset"]').hidden, false, "turned: the view can be put back");
    sheet.querySelector('[data-action="demo-close"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => doc.querySelector('[data-region="demo-sheet"]') === null, "the demo to go");
    ctx.assert.equal(root.inert, false);
    ctx.assert.equal(doc.activeElement, forId("exercise-menu", SQ));
    ctx.assert.deepEqual(await rawCounts(adapter), { workouts: 0, entries: 0, sets: 0 }, "nothing is stored");
    ctx.assert.equal(errorText(root), "");
  }, {
    width: 390, height: 800,
    prepare: (store) => store.saveExercise(createExercise({ id: "own-exercise", name: "Own exercise", primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: ["other"], isCustom: true })),
  });
});

rule("new tab: the bar under a demo stops the movement where the finger is; Play goes on from there; arrow keys move it", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const doc = frame.contentDocument, SQ = "seed-barbell-squat";
    await pickExercise(root, "squat", SQ);
    click(await waitFor(() => $(root, `[data-action="exercise-menu"][data-exercise-id="${SQ}"]`), "the three dots"));
    click(await waitFor(() => $(root, `[data-action="show-demo"][data-exercise-id="${SQ}"]`), "How to do it"));
    const sheet = await waitFor(() => doc.querySelector('[data-region="demo-sheet"]'), "the demo");
    const playButton = sheet.querySelector('[data-action="demo-play"]'), bar = sheet.querySelector('[data-region="demo-scrub"]'), range = sheet.querySelector('[data-field="demo-scrub"]');
    await waitFor(() => bar.getBoundingClientRect().width > 0, "the bar", 20000);
    const box = range.getBoundingClientRect(), x = (share) => box.left + 11 + (box.width - 22) * share;
    const touch = (type, share) => bar.dispatchEvent(new PointerEvent(type, { pointerId: 9, clientX: x(share), clientY: box.top + 5, bubbles: true, cancelable: true }));
    const near = (share) => Math.abs(Number(range.value) / 1000 - share) < 0.005;
    touch("pointerdown", 0.2);
    touch("pointermove", 0.6);
    ctx.assert.ok(near(0.6), `follows the finger: ${range.value}`);
    ctx.assert.equal(playButton.getAttribute("aria-label"), "Play", "it stopped");
    touch("pointermove", 1.4);
    ctx.assert.ok(near(1), "past the end: the end");
    touch("pointermove", 0.5);
    touch("pointerup", 0.5);
    touch("pointermove", 0.9);
    await new Promise((resolve) => setTimeout(resolve, 500));
    ctx.assert.ok(near(0.5), `stays where it was let go: ${range.value}`);
    range.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    ctx.assert.ok(near(0.51), "an arrow key moves it by a hundredth");
    click(playButton);
    ctx.assert.equal(playButton.getAttribute("aria-label"), "Pause");
    await waitFor(() => Number(range.value) > 520, "the movement to go on from there", 10000);
    click(sheet.querySelector('[data-action="demo-close"]'));
    await waitFor(() => doc.querySelector('[data-region="demo-sheet"]') === null, "the demo to go");
    ctx.assert.equal(errorText(root), "");
  }, { width: 390, height: 800 });
});

rule("new tab: with the 3D demos paused, How to do it shows a note and the written steps, and no figure", async (ctx) => {
  demos.paused = true;
  try {
    await withApp(ctx, async ({ root, frame }) => {
      const doc = frame.contentDocument, SQ = "seed-barbell-squat";
      await pickExercise(root, "squat", SQ);
      click(await waitFor(() => $(root, `[data-action="exercise-menu"][data-exercise-id="${SQ}"]`), "the three dots"));
      click(await waitFor(() => $(root, `[data-action="show-demo"][data-exercise-id="${SQ}"]`), "How to do it"));
      const sheet = await waitFor(() => doc.querySelector('[data-region="demo-sheet"]'), "the sheet");
      ctx.assert.equal(sheet.querySelector('[data-region="demo-paused"]').textContent, "3D demos will be back shortly!");
      ctx.assert.ok(sheet.querySelectorAll(".demo-steps li").length > 0, "the steps");
      ctx.assert.equal(sheet.querySelector('[data-region="demo-stage"], [data-action="demo-play"], canvas'), null);
      click(sheet.querySelector('[data-action="demo-close"]'));
      await waitFor(() => doc.querySelector('[data-region="demo-sheet"]') === null, "the sheet to go");
      ctx.assert.equal(errorText(root), "");
    }, { width: 390, height: 800 });
  } finally {
    demos.paused = false;
  }
});

rule("new tab: Discard is a trash icon beside Finish in the bar at the top, in sight after scrolling, and its question opens over the page, in sight", async (ctx) => {
  await withApp(ctx, async ({ root, frame }) => {
    const win = frame.contentWindow;
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "8", "100", "kg");
    for (let i = 2; i <= 12; i += 1) {
      click(action(root, "add-set"));
      await waitFor(() => root.querySelectorAll(".set-row").length === i, "another set");
    }
    const trash = action(root, "discard");
    ctx.assert.ok(trash.closest(".workout-bar") !== null);
    ctx.assert.equal(trash.closest(".workout-bar"), action(root, "finish").closest(".workout-bar"), "in the bar with Finish");
    ctx.assert.equal(trash.getAttribute("aria-label"), "Discard workout");
    await waitFor(() => $(root, ".view").getAnimations({ subtree: true }).length === 0, "at rest");
    win.scrollTo(0, 99999);
    await waitFor(() => win.scrollY > 200, "a scrolled page");
    let box = null;
    await waitFor(() => { box = action(root, "discard").getBoundingClientRect(); return box.top >= 0 && box.bottom <= 120; }, "the icon still at the top of the screen", 3000)
      .catch(() => ctx.assert.fail(`the icon left the top of the screen (top ${box.top}, scrollY ${win.scrollY})`));
    ctx.assert.ok(box.width >= 43.99 && box.height >= 43.99, "a 44 px target");
    click(action(root, "discard"));
    const yes = await waitFor(() => action(root, "confirm-discard"), "the question");
    await waitFor(() => yes.closest(".sheet").getAnimations({ subtree: true }).length === 0, "the sheet up");
    const { x, y, width, height } = yes.getBoundingClientRect();
    ctx.assert.equal(frame.contentDocument.elementFromPoint(x + width / 2, y + height / 2)?.closest("button"), yes, "it can be tapped");
    const icon = action(root, "discard").getBoundingClientRect();
    ctx.assert.equal(frame.contentDocument.elementFromPoint(icon.x + icon.width / 2, icon.y + icon.height / 2).closest(".sheet"), yes.closest(".sheet"), "the icon behind it cannot");
  }, { width: 320, height: 700 });
});

rule("superset: joined from the menu, its rest is in the head and moves nothing, one light leads through the round, an exercise from the picker joins it, and Undo takes it back", async (ctx) => {
  const { assert } = ctx;
  await withApp(ctx, async ({ root, services, app, frame }) => {
    await twoExercises(root, app);
    for (const id of [BENCH, SQUAT_BLOCK]) await services.logger.addSet(id);
    for (const { rows } of (await services.logger.getSession()).blocks) for (const { id } of rows) await services.logger.updatePlannedSet(id, { reps: "8", weight: "100", unit: "kg" });
    await app.render();
    const ids = (from) => [...from.querySelectorAll(".entry[data-exercise-id]")].map((entry) => entry.dataset.exerciseId);
    const card = () => $(root, ".superset");
    const items = (id) => [...root.querySelectorAll(`.entry[data-exercise-id="${id}"] li.set-row`)];
    const lit = () => root.querySelector(".superset-light")?.closest("li.set-row").dataset.setId;
    const check = (id, i) => click(items(id)[i].querySelector(".check-toggle"));
    const still = () => waitFor(() => $(root, ".view").getAnimations({ subtree: true }).filter((a) => a.id !== "hold").length === 0, "the page at rest");

    await exerciseMenu(root, BENCH, "make-superset");
    assert.ok(action(root, "save-superset").disabled, "one is not enough");
    const box = $(root, `[data-action="choose-member"][data-exercise-id="${SQUAT_BLOCK}"]`);
    click(box);
    assert.equal(box.getAttribute("aria-checked"), "true");
    const mark = box.querySelector(".sheet-check").getBoundingClientRect();
    assert.ok(Math.abs(mark.width - mark.height) < 0.5, "a round mark");
    click(action(root, "save-superset"));
    await waitFor(() => card(), "the superset");
    assert.deepEqual(ids(card()), [BENCH, SQUAT_BLOCK]);
    assert.equal(lit(), items(BENCH)[0].dataset.setId);

    check(BENCH, 0);
    await waitFor(() => lit() === items(SQUAT_BLOCK)[0].dataset.setId, "the light on the squat");
    assert.equal(action(root, "edit-rest"), null, "no rest inside a round");
    await still();
    const height = card().offsetHeight;
    check(SQUAT_BLOCK, 0);
    const rest = await waitFor(() => action(root, "edit-rest"), "the rest");
    assert.ok(rest.closest(".superset-head") !== null);
    assert.equal(card().offsetHeight, height, "the rest takes no room");
    assert.equal(region(root, "superset-round").textContent, "Round 2 of 2");
    assert.equal(lit(), items(BENCH)[1].dataset.setId);
    assert.ok($(root, ".view").scrollWidth <= frame.contentWindow.innerWidth, "it fits a 320 px screen");
    await still();
    const group = card().dataset.superset;
    await services.logger.setRoundRest(group, 1);
    check(BENCH, 1);
    await waitFor(() => action(root, "edit-rest") === null, "the old rest gone");
    check(SQUAT_BLOCK, 1);
    await waitFor(() => action(root, "edit-rest"), "a rest of one second");
    await waitFor(() => action(root, "edit-rest") === null, "the head without it when it is over");
    assert.equal(region(root, "superset-round").textContent, "2 rounds done");
    assert.equal(lit(), undefined);
    click(action(root, "add-round"));
    await waitFor(() => items(BENCH).length === 3 && items(SQUAT_BLOCK).length === 3, "a set more of each");

    click(action(root, "superset-menu"));
    click(await waitFor(() => action(root, "edit-superset"), "the superset's menu"));
    click(action(root, "add-member"));
    await sheetReady(root);
    setValue(field(root, "search"), "deadlift");
    await sheetReady(root);
    click(await waitFor(() => $(root, '[data-action="pick-exercise"][data-exercise-id="seed-conventional-deadlift"]'), "the deadlift"));
    await waitFor(() => card() !== null && ids(card()).length === 3, "three exercises in it");
    click(await waitFor(() => action(root, "undo"), "Undo"));
    await waitFor(() => ids(card()).length === 2 && ids(root).length === 3, "the deadlift by itself");
    click(action(root, "superset-menu"));
    click(await waitFor(() => action(root, "split-superset"), "the superset's menu"));
    await waitFor(() => card() === null, "no superset");
    assert.equal(root.querySelectorAll('[data-action="add-set"]').length, 3);
  }, { width: 320 });
});

rule("ui: the pad's trash still deletes the set after a number was saved while the pad stayed open", async (ctx) => {
  await withApp(ctx, async ({ root }) => {
    await pickExercise(root, "bench", BENCH);
    const row = await waitFor(() => lastPlanned(root), "the row");
    typeNumber(root, row, "weight", "60");
    padKey(root, "go"); // Next: saves the weight and draws again, with the pad still open
    await waitFor(() => lastPlanned(root) !== row, "the new drawing");
    click($(root, '.number-pad:not([inert]) [data-action="pad-delete"]'));
    await waitFor(() => plannedRows(root).length === 0, "the set to be deleted");
  });
});

rule("ui: a note still being typed is saved when the app goes to the background", async (ctx) => {
  await withApp(ctx, async ({ root, services }) => {
    await pickExercise(root, "bench", BENCH);
    const note = await waitFor(() => field(root, "workout-note"), "the workout note");
    note.focus();
    setValue(note, "left shoulder felt tight");
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    try {
      document.dispatchEvent(new Event("visibilitychange"));
    } finally {
      delete document.visibilityState;
    }
    await waitForStored(async () => (await services.logger.getSession()).note === "left shoulder felt tight", "the note to be stored");
  });
});

// ---- the Exercises tab ----

rule("exercises tab: lists only what finished workouts hold; an exercise's sheet shows its insight, sets, charts and records, reads only, and gives focus back", async (ctx) => {
  const HIDDEN = "own-hidden";
  const prepare = async (store) => {
    await store.saveExercise(createExercise({ id: HIDDEN, name: "Own press", primaryMuscles: ["chest"], secondaryMuscles: [], equipmentTags: ["other"], isCustom: true }));
    const save = (id, days, exerciseId, weights, ended = true) => {
      const at = new Date(Date.now() - days * 24 * HOUR).toISOString();
      return store.saveWorkoutWithDetails({ id, startedAt: at, endedAt: ended ? at : null, name: `Day ${id}` }, [{ id: `e-${id}`, workoutId: id, exerciseId, order: 0, notes: `note ${id}` }],
        weights.map((weightValue, order) => ({ id: `s-${id}-${order}`, entryId: `e-${id}`, order, reps: 8, weightValue, weightUnit: "kg", isWarmup: order === 0, completedAt: at, rir: 2 })));
    };
    await save("w1", 15, BENCH, [40, 80, 80]);
    await save("w2", 8, BENCH, [40, 82.5, 82.5]);
    await save("w3", 1, BENCH, [40, 85, 85]);
    await save("w4", 2, HIDDEN, [20, 50]);
    await store.removeCustomExercise(HIDDEN); // used, so it is hidden, not deleted
    await save("w5", 0, "seed-barbell-squat", [60, 100], false);
  };
  await withApp(ctx, async ({ root, adapter, frame }) => {
    const doc = frame.contentDocument;
    const rows = () => [...root.querySelectorAll('[data-action="open-exercise"]')].map((row) => row.dataset.exerciseId);
    const counts = JSON.stringify(await rawCounts(adapter));
    await goToTab(root, "exercises");
    await waitFor(() => rows().length === 2, "the done exercises");
    ctx.assert.deepEqual(rows(), [BENCH, HIDDEN], "latest first; a hidden own exercise keeps its history; an unfinished workout does not count");
    setValue(field(root, "exercise-search"), "bench");
    await waitFor(() => rows().length === 1, "the search");
    click($(root, '[data-show="all"]'));
    await waitFor(() => rows().length > 1 && !rows().includes(HIDDEN), "the library");
    click($(root, '[data-show="done"]'));
    await waitFor(() => rows().length === 1, "the done ones again");
    click($(root, `[data-action="open-exercise"][data-exercise-id="${BENCH}"]`));
    const sheet = await waitFor(() => doc.querySelector('[data-region="demo-sheet"]'), "the sheet");
    ctx.assert.equal(root.inert, true);
    await waitFor(() => sheet.querySelector('[data-pane="charts"] [data-chart]'), "the charts");
    ctx.assert.ok(region(sheet, "exercise-insight").textContent.startsWith("New best:"), region(sheet, "exercise-insight").textContent);
    ctx.assert.deepEqual([...sheet.querySelectorAll('[data-pane="charts"] [data-chart]')].map((chart) => chart.dataset.chart), ["e1rm", "weight", "volume", "sets"], "no drop-off chart when none was lost");
    const chart = sheet.querySelector('[data-chart="weight"]'), box = chart.querySelector(".trend-chart").getBoundingClientRect();
    const said = () => region(chart, "chart-value").textContent;
    const last = said();
    chart.querySelector("svg").dispatchEvent(new PointerEvent("pointerdown", { clientX: box.left + 3, clientY: box.top + 5, bubbles: true }));
    ctx.assert.ok(said() !== last && said().includes("176.4 lb"), `the first session under the finger: ${said()}`);
    click(sheet.querySelector('[data-pane-name="history"]'));
    ctx.assert.deepEqual([...sheet.querySelectorAll('[data-region="exercise-session"]')].map((one) => one.querySelector(".ex-note").textContent), ["note w3", "note w2", "note w1"]);
    ctx.assert.equal(sheet.querySelectorAll('[data-pane="history"] [data-region="pr"]').length, 3, "a record in each session, on one set");
    click(sheet.querySelector('[data-pane-name="records"]'));
    ctx.assert.ok(region(sheet, "bests").textContent.includes("187.4 lb × 8"));
    sheet.querySelector('[data-action="demo-close"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => doc.querySelector('[data-region="demo-sheet"]') === null, "the sheet to go");
    ctx.assert.equal(root.inert, false);
    ctx.assert.equal(doc.activeElement?.dataset.exerciseId, BENCH);
    ctx.assert.equal(JSON.stringify(await rawCounts(adapter)), counts, "nothing is stored");
    ctx.assert.equal(errorText(root), "");
  }, { width: 390, height: 800, prepare });
});

rule("rankings: a name set from another tab is stored once chosen, and looking at other ranks changes nothing", async (ctx) => {
  const prepare = async (store) => {
    const lifts = [[BENCH, 225], ["seed-barbell-squat", 200], ["seed-conventional-deadlift", 400]];
    const { workout, entries, sets } = makeDetails("w1", lifts.length, 1);
    const at = new Date(Date.now() - 24 * HOUR).toISOString();
    await store.saveWorkoutWithDetails({ ...workout, startedAt: at, endedAt: at },
      entries.map((entry, i) => ({ ...entry, exerciseId: lifts[i][0] })),
      sets.map((set, i) => ({ ...set, reps: 1, weightValue: lifts[i][1], weightUnit: "lb", completedAt: at })));
    await store.setRankings({ on: true, names: "ascension", standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: null, excluded: [] });
  };
  await withApp(ctx, async ({ root, store }) => {
    await goToTab(root, "settings");
    click($(root, '[data-region="rank-names"] summary'));
    ctx.assert.equal($(root, '[data-names="gates"]'), null, "it opens on the tab of the chosen set");
    click($(root, '[data-action="rank-tab"][data-tab-id="anime"]'));
    ctx.assert.equal((await store.getRankings()).names, "ascension", "a tab alone chooses nothing");
    click($(root, '[data-names="gates"]'));
    await waitFor(() => $(root, '[data-names="gates"]').getAttribute("aria-pressed") === "true", "the choice");
    const stored = await store.getRankings();
    ctx.assert.equal(stored.names, "gates");
    await goToTab(root, "rankings");
    const name = () => $(root, '[data-region="overall-rank"] h3').textContent;
    await waitFor(() => region(root, "overall-rank") !== null && name() === "Limit", "the overall rank in its new name");
    click($(root, '[data-step="4"]')); // one step up: the rank-up scene
    await waitFor(() => name() === "View", "the next rank", 10000);
    click($(root, '[data-step="1"]'));
    await waitFor(() => name() === "Life", "the first rank", 10000);
    ctx.assert.equal(root.querySelectorAll(".rank-stage > .rank-emblem:not(.is-leaving)").length, 1, "one icon");
    ctx.assert.deepEqual(await store.getRankings(), stored);
    ctx.assert.equal(errorText(root), "");
  }, { prepare });
});

rule("rankings: a reset asks first, takes the ranks and no workout, and can be taken back", async (ctx) => {
  const prepare = async (store) => {
    const { workout, entries, sets } = makeDetails("w1", 1, 1);
    const at = new Date(Date.now() - 24 * HOUR).toISOString();
    await store.saveWorkoutWithDetails({ ...workout, startedAt: at, endedAt: at }, entries.map((entry) => ({ ...entry, exerciseId: BENCH })), sets.map((set) => ({ ...set, reps: 1, weightValue: 400, weightUnit: "lb", completedAt: at })));
    await store.setRankings({ on: true, names: "ascension", standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: null, excluded: [] });
  };
  await withApp(ctx, async ({ root, store, adapter }) => {
    const chest = () => $(root, '[data-muscle="chest"] .rank-name')?.textContent ?? null;
    const ranks = async () => { await goToTab(root, "rankings"); await waitFor(() => region(root, "muscle-ranks") !== null, "the ranks"); return chest(); };
    const [stored, counts] = [await store.getRankings(), JSON.stringify(await rawCounts(adapter))];
    const sets = JSON.stringify(await store.listFinishedSetRecords());
    ctx.assert.equal(await ranks(), "Apogee");
    await goToTab(root, "settings");
    ctx.assert.equal($(root, '[data-action="undo-reset-ranks"]'), null, "nothing to bring back yet");
    click($(root, '[data-action="reset-ranks"]'));
    click($(root, '[data-region="rank-reset-confirm"] [data-action="close-sheet"]'));
    ctx.assert.deepEqual(await store.getRankings(), stored, "closing the question resets nothing");
    click($(root, '[data-action="reset-ranks"]'));
    click($(root, '[data-region="rank-reset-confirm"]:not(.is-leaving) [data-action="confirm-reset-ranks"]'));
    await waitFor(() => $(root, '[data-action="undo-reset-ranks"]') !== null, "the way back");
    ctx.assert.equal(await ranks(), null, "no rank is left");
    ctx.assert.equal(JSON.stringify(await rawCounts(adapter)), counts);
    ctx.assert.equal(JSON.stringify(await store.listFinishedSetRecords()), sets, "every set is as it was");
    await goToTab(root, "settings");
    click($(root, '[data-action="undo-reset-ranks"]'));
    await waitFor(() => $(root, '[data-action="undo-reset-ranks"]') === null, "the reset taken back");
    ctx.assert.deepEqual(await store.getRankings(), stored);
    ctx.assert.equal(await ranks(), "Apogee");
    ctx.assert.equal(errorText(root), "");
  }, { prepare });
});

rule("rankings: the Meme names follow the stored standards, and an answer that is not saved changes none", async (ctx) => {
  const prepare = async (store) => {
    const { workout, entries, sets } = makeDetails("w1", 1, 1);
    const at = new Date(Date.now() - 24 * HOUR).toISOString();
    await store.saveWorkoutWithDetails({ ...workout, startedAt: at, endedAt: at }, entries.map((entry) => ({ ...entry, exerciseId: BENCH })), sets.map((set) => ({ ...set, reps: 1, weightValue: 400, weightUnit: "lb", completedAt: at })));
    await store.setRankings({ on: true, names: "meme", standards: "women", bodyWeight: { value: 176, unit: "lb" }, age: null, excluded: [] });
  };
  await withApp(ctx, async ({ root, store }) => {
    const chest = () => $(root, '[data-muscle="chest"] .rank-name')?.textContent;
    const span = () => $(root, '[data-names="meme"] small').textContent;
    await goToTab(root, "rankings");
    await waitFor(() => chest() === "Stacy", "the women's name");
    const details = async () => {
      await goToTab(root, "settings");
      click($(root, '[data-action="open-rank-details"]'));
      await waitFor(() => $(root, '[data-action="rank-save"]') !== null, "the details");
    };
    await details();
    ctx.assert.equal(span(), "Sub 3 to Stacy");
    click($(root, '[data-standards="men"]'));
    ctx.assert.equal(span(), "Sub 3 to Adam", "the names go by the answer above them");
    click($(root, '[data-action="rank-back"]')); // to Settings, where it was opened
    await waitFor(() => $(root, '[data-action="open-rank-details"]') !== null, "Settings again");
    await goToTab(root, "rankings");
    await waitFor(() => chest() === "Stacy", "the stored standards again");
    ctx.assert.equal((await store.getRankings()).standards, "women");
    await details();
    click($(root, '[data-standards="men"]'));
    click($(root, '[data-action="rank-save"]'));
    await waitFor(() => chest() === "Adam", "the men's name");
    ctx.assert.equal((await store.getRankings()).standards, "men");
    ctx.assert.equal(errorText(root), "");
  }, { prepare });
});

rule("rank-up: finishing a workout that reaches a rank for the first time shows it over the app, once, and the workout is saved as ever", async (ctx) => {
  const prepare = async (store) => {
    const { workout, entries, sets } = makeDetails("w1", 1, 1);
    const at = new Date(Date.now() - 24 * HOUR).toISOString();
    await store.saveWorkoutWithDetails({ ...workout, startedAt: at, endedAt: at }, entries.map((entry) => ({ ...entry, exerciseId: BENCH })), sets.map((set) => ({ ...set, reps: 6, weightValue: 195, weightUnit: "lb", completedAt: at })));
    await store.setPreferredUnit("lb");
    await store.setRankings({ on: true, names: "ascension", standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: null, excluded: [] });
  };
  await withApp(ctx, async ({ root, store }) => {
    const stored = JSON.stringify(await store.getRankings());
    const finish = async () => {
      await pickExercise(root, "bench", BENCH);
      await waitFor(() => region(root, "target-line")?.textContent.includes("reaches"), "the line under the exercise");
      await logOneSet(root, "6", "205", "lb");
      click(await waitFor(() => action(root, "finish") && !action(root, "finish").disabled && action(root, "finish"), "the Finish button"));
      click(await waitFor(() => action(root, "confirm-finish-logged"), "the Finish question"));
    };
    await finish();
    const screen = await waitFor(() => region(root, "rank-up"), "the rank-up", 10000);
    click(screen); // a tap ends the scene
    await waitFor(() => !screen.classList.contains("is-before"), "the words", 10000);
    ctx.assert.equal(screen.querySelector("h2").textContent, "Demigod");
    ctx.assert.ok(screen.textContent.includes("Chest") && screen.textContent.includes("205 lb × 6"));
    ctx.assert.equal((await store.listWorkouts()).length, 2, "the workout was saved before the screen");
    click(action(screen, "rank-up-share"));
    const card = await waitFor(() => region(root, "share-card"), "the card");
    ctx.assert.ok(!/176|24|Men/.test(card.textContent + card.querySelector("canvas").getAttribute("aria-label")), "no body weight, age or standards");
    click(action(card, "close-sheet"));
    click(action(screen, "rank-up-done"));
    await waitFor(() => region(root, "rank-up") === null, "the screen gone");
    await waitForText(root, "Workout finished. It is in History.");
    ctx.assert.equal($(root, "main").inert, false);
    ctx.assert.equal(document.body.classList.contains("demo-open"), false);
    ctx.assert.equal(JSON.stringify(await store.getRankings()), stored, "nothing about it is stored");
  }, { prepare });
});

rule("rank-up: the first ranks of several muscles come on one screen after the workout, once", async (ctx) => {
  const prepare = async (store) => {
    await store.setPreferredUnit("lb");
    await store.setRankings({ on: true, names: "ascension", standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: null, excluded: [] });
  };
  await withApp(ctx, async ({ root, store }) => {
    const finish = async () => {
      click(await waitFor(() => action(root, "finish") && !action(root, "finish").disabled && action(root, "finish"), "the Finish button"));
      click(await waitFor(() => action(root, "confirm-finish-logged"), "the Finish question"));
    };
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "6", "205", "lb");
    await finish();
    const screen = await waitFor(() => region(root, "rank-up"), "the first rank", 10000);
    await waitFor(() => !screen.classList.contains("is-before"), "the words", 10000);
    ctx.assert.equal(screen.querySelector("h2").textContent, "Demigod");
    ctx.assert.ok(screen.textContent.includes("First rank") && screen.textContent.includes("Chest") && screen.textContent.includes("205 lb × 6"));
    ctx.assert.equal((await store.listWorkouts()).length, 1, "the workout was saved before the screen");
    click(screen); // a tap ends the animation, with the icon left in place
    ctx.assert.equal(screen.querySelectorAll(".rank-stage > .rank-emblem:not(.is-leaving)").length, 1);
    click(action(screen, "rank-up-done"));
    await waitFor(() => region(root, "rank-up") === null, "the screen gone");
    await waitForText(root, "Workout finished. It is in History.");
    await pickExercise(root, "bench", BENCH);
    await logOneSet(root, "6", "205", "lb");
    await finish();
    await waitForText(root, "Workout finished. It is in History.");
    ctx.assert.equal(region(root, "rank-up"), null, "only once");
    ctx.assert.equal(errorText(root), "");
  }, { prepare });
});

rule("rankings: the overall rank-up can be replayed and its card opened, and neither stores anything", async (ctx) => {
  const prepare = async (store) => {
    const lifts = [[BENCH, 225], ["seed-barbell-squat", 200], ["seed-conventional-deadlift", 400]];
    const { workout, entries, sets } = makeDetails("w1", lifts.length, 1);
    const at = new Date(Date.now() - 24 * HOUR).toISOString();
    await store.saveWorkoutWithDetails({ ...workout, startedAt: at, endedAt: at },
      entries.map((entry, i) => ({ ...entry, exerciseId: lifts[i][0] })),
      sets.map((set, i) => ({ ...set, reps: 1, weightValue: lifts[i][1], weightUnit: "lb", completedAt: at })));
    await store.setRankings({ on: true, names: "ascension", standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: null, excluded: [] });
  };
  await withApp(ctx, async ({ root, store }) => {
    const stored = JSON.stringify(await store.getRankings());
    await goToTab(root, "rankings");
    await waitFor(() => region(root, "overall-rank"), "the overall rank");
    for (const time of [1, 2]) {
      click(action(root, "rank-replay"));
      const screen = await waitFor(() => region(root, "rank-up"), `the rank-up, time ${time}`, 10000);
      click(screen); // a tap ends the scene
      await waitFor(() => !screen.classList.contains("is-before"), "the words", 10000);
      ctx.assert.equal(screen.querySelector("h2").textContent, "Champion");
      ctx.assert.ok(screen.textContent.includes("Overall") && screen.textContent.includes("Across 3 lifts"));
      click(action(screen, "rank-up-done"));
      await waitFor(() => region(root, "rank-up") === null, "the screen gone");
      ctx.assert.equal($(root, "main").inert, false);
    }
    click(action(root, "rank-share"));
    const card = await waitFor(() => region(root, "share-card"), "the card");
    ctx.assert.equal(card.querySelector("canvas").getAttribute("aria-label"), "Champion, Overall");
    ctx.assert.ok(!/176|Men/.test(card.textContent), "no body weight or standards");
    click(action(card, "close-sheet"));
    ctx.assert.equal(JSON.stringify(await store.getRankings()), stored, "nothing about it is stored");
  }, { prepare });
});

rule("rankings: a rank-up broken off by a tap leaves nothing on the icon", async (ctx) => {
  const prepare = async (store) => {
    const lifts = [[BENCH, 225], ["seed-barbell-squat", 200], ["seed-conventional-deadlift", 400]];
    const { workout, entries, sets } = makeDetails("w1", lifts.length, 1);
    const at = new Date(Date.now() - 24 * HOUR).toISOString();
    await store.saveWorkoutWithDetails({ ...workout, startedAt: at, endedAt: at },
      entries.map((entry, i) => ({ ...entry, exerciseId: lifts[i][0] })),
      sets.map((set, i) => ({ ...set, reps: 1, weightValue: lifts[i][1], weightUnit: "lb", completedAt: at })));
    await store.setRankings({ on: true, names: "ascension", standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: null, excluded: [] });
  };
  await withApp(ctx, async ({ root }) => {
    await goToTab(root, "rankings");
    const name = () => $(root, '[data-region="overall-rank"] h3').textContent;
    // What a scene has drawn over the icon, in the canvases that are no WebGL ones.
    const drawn = () => [...root.querySelectorAll(".rank-stage > canvas:not(.rank-light--front)")].some((canvas) => {
      const pen = canvas.getContext("2d");
      return pen !== null && pen.getImageData(0, 0, canvas.width, canvas.height).data.some((value, i) => i % 4 === 3 && value > 8);
    });
    await waitFor(() => region(root, "overall-rank") !== null && name() === "Champion", "the overall rank");
    click($(root, '[data-step="5"]'));
    await waitFor(() => name() === "Titan", "a rank two steps up", 10000);
    click($(root, '[data-step="4"]'));
    await waitFor(() => name() === "Demigod", "one step down", 10000);
    click($(root, '[data-step="5"]')); // the rank-up, which draws rocks over the icon
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) await waitFor(drawn, "the pieces of the scene", 10000);
    click($(root, '[data-step="2"]'));
    await waitFor(() => name() === "Warrior", "the tap in the middle of the rank-up", 10000);
    await waitFor(() => !drawn(), "nothing left over the icon", 3000);
    ctx.assert.equal($(root, ".rank-ladder").dataset.at, "1");
    ctx.assert.equal(errorText(root), "");
  }, { prepare });
});

rule("rankings: off until turned on in Settings; the answers give the ranks, a muscle can be left out, and turning it off keeps the answers", async (ctx) => {
  const prepare = async (store) => {
    const lifts = [[BENCH, 225], ["seed-barbell-squat", 200], ["seed-conventional-deadlift", 400]];
    const { workout, entries, sets } = makeDetails("w1", lifts.length, 1);
    const at = new Date(Date.now() - 24 * HOUR).toISOString();
    await store.saveWorkoutWithDetails({ ...workout, startedAt: at, endedAt: at },
      entries.map((entry, i) => ({ ...entry, exerciseId: lifts[i][0] })),
      sets.map((set, i) => ({ ...set, reps: 1, weightValue: lifts[i][1], weightUnit: "lb", completedAt: at })));
  };
  await withApp(ctx, async ({ root, store }) => {
    const tabs = () => [...root.querySelectorAll('nav.tabs [data-action="tab"]')].map((one) => one.dataset.tab);
    const shown = () => [...root.querySelectorAll('[data-region="muscle-ranks"] .rank-name')].map((one) => one.textContent);
    const toggle = async (on) => {
      click(action(root, "set-rankings"));
      await waitFor(() => action(root, "set-rankings").getAttribute("aria-checked") === String(on), "the switch");
    };
    await goToTab(root, "settings");
    await toggle(true);
    ctx.assert.deepEqual(tabs(), ["log", "history", "exercises", "body", "rankings"]);
    ctx.assert.ok($(root, 'header [data-tab="settings"]') !== null, "Settings is beside the bell");
    await goToTab(root, "rankings");
    ctx.assert.ok(action(root, "rank-save").disabled);
    click($(root, '[data-action="rank-standards"][data-standards="men"]'));
    setValue(field(root, "rank-weight"), "abc");
    ctx.assert.ok(action(root, "rank-save").disabled, "a weight that is no number");
    setValue(field(root, "rank-weight"), "176");
    click(action(root, "rank-save"));
    await waitFor(() => region(root, "overall-rank"), "the ranks");
    ctx.assert.equal(shown().length, 3, "three lifts rank the three muscles they mainly train");
    const rankOf = (muscle) => $(root, `[data-action="rank-open"][data-muscle="${muscle}"] .rank-name`).textContent;
    ctx.assert.deepEqual(["chest", "quads", "glutes"].map(rankOf), ["Champion", "Warrior", "Champion"]);
    ctx.assert.equal(root.querySelectorAll('[data-region="muscle-ranks"] .rank-row').length, 20, "every other muscle says what to log");
    ctx.assert.ok(region(root, "overall-rank").textContent.includes("from 3 lifts"));
    click(action(root, "rank-choose"));
    await waitFor(() => action(root, "rank-include"), "the muscles");
    click($(root, '[data-action="rank-include"][data-muscle="quads"]'));
    await waitFor(() => $(root, '[data-action="rank-include"][data-muscle="quads"]').getAttribute("aria-checked") === "false", "quads left out");
    click(action(root, "rank-back"));
    await waitFor(() => region(root, "overall-rank"), "the ranks again");
    ctx.assert.equal($(root, '[data-action="rank-open"][data-muscle="quads"]'), null);
    ctx.assert.ok(region(root, "overall-rank").textContent.includes("No overall rank yet"), "two lifts are too few");
    click($(root, '[data-action="rank-open"][data-muscle="chest"]'));
    await waitFor(() => region(root, "muscle-rank"), "the muscle's page");
    await goToTab(root, "settings");
    await toggle(false);
    ctx.assert.deepEqual(tabs(), ["log", "history", "exercises", "body", "settings"]);
    ctx.assert.equal($(root, 'header [data-tab="settings"]'), null);
    ctx.assert.deepEqual(await store.getRankings(), { on: false, names: "ascension", standards: "men", bodyWeight: { value: 176, unit: "lb" }, age: null, excluded: ["quads"] });
    ctx.assert.equal(errorText(root), "");
  }, { prepare });
});
