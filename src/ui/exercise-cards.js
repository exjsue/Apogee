// The exercises of the New tab, a card each: its name and three-dot menu, its note, one line per set (number, weight, reps,
// RIR, the check), the rest that is running, and Add set. A number is typed where it stands (number-pad.js), a set is
// swiped away (swipe-row.js), everything else opens from the bottom (workout-sheets.js). Also the ticker that keeps a
// running timer on screen. Only builds elements and passes input to the logger; every rule lives in src/app and src/domain.

import { h, button, exerciseHeading } from "./dom.js";
import { noteField } from "./note-field.js";
import { targetLine } from "./next-target.js";
import { svgIcon } from "./svg-icon.js";
import { pulse, flowing, play, isStill, MS, OUT, SHEET } from "./motion.js";
import { isTimedRow } from "../domain/workout-plan.js";
import { openPad, syncPad, closePad, isLong, timeParts } from "./number-pad.js";
import { swipeRows, slideOff } from "./swipe-row.js";
import { showToast, hideToast } from "./toast.js";
import { playSound, unlockSound } from "./sound.js";
import { checkScore, recordScore } from "./app-scores.js";
import { showStopwatch, hideStopwatch, stopwatchText, keepAwake } from "./stopwatch.js";
import { stopwatchSeconds } from "../domain/stopwatch.js";
import { openExerciseMenu, openSupersetMenu, openRir, openRunningRest } from "./workout-sheets.js";
import { supersetUnits, roundOf, roundWith, leavesRoundOpen, nextInSuperset } from "../domain/superset.js";
import {
  formatCount, formatSetWeightParts, formatWeight, parseDecimal, formatSetDuration, isTimedSet, digitsFromSeconds, formatEffort, formatDateTime, RIR_CHOICES,
} from "../domain/format.js";
import { formatRest, isRunning, remainingSeconds, fractionRemaining } from "../domain/rest-timer.js";

const NONE = "\u2013"; // no number yet
const rootOf = (element) => element.closest("#view").parentElement;

// Runs an action, once a number, title or note that was just typed is saved; a failure becomes the message shown at the top.
export async function perform(ctx, action) {
  const { log } = ctx.state;
  try {
    if (log.titleSave !== null) await log.titleSave;
    await action(); // a message that is still waiting to be shown (that save failed) is kept: the next drawing uses it up
  } catch (error) {
    log.error = error.message;
  }
  await ctx.rerender();
}

// ---- the active set: the next one to do, drawn brighter than the ones after it ----

// The exercises as they are done: a superset, or one by itself.
const unitsOf = (blocks) => supersetUnits(blocks, (block) => block.superset);

// Which unchecked row it is: the one the person last typed in, while it is still unchecked; else the next
// unchecked set of the exercise logged last (in a superset, of its round); else the first unchecked set on the screen.
// null when nothing is unchecked.
function activeSetId(ctx, blocks, lastExerciseId) {
  const planned = blocks.flatMap((block) => block.rows.filter((row) => row.kind !== "logged"));
  const typedIn = planned.find((row) => row.id === ctx.state.log.activeSetId);
  if (typedIn !== undefined) return typedIn.id;
  const next = (unit) => (unit.length > 1 ? nextInSuperset(unit) : unit[0].rows.find((row) => row.kind !== "logged"))?.id ?? null;
  const units = unitsOf(blocks);
  const last = units.find((unit) => unit.some((block) => block.exerciseId === lastExerciseId));
  return (last === undefined ? null : next(last)) ?? units.map(next).find((id) => id !== null) ?? null;
}

// The soft light on a superset's next set. It is one part of the page wherever it is, so it glides from set to set (motion.js).
const supersetLight = () => h("span", { class: "superset-light", "data-flow": "superset-light", "aria-hidden": "true" });

// Typing in another unchecked row makes it the active one, in place.
function makeActive(item) {
  if (item.dataset.active !== undefined) return;
  flowing(item, () => {
    const list = item.closest(".entries");
    for (const other of list.querySelectorAll("li.set-row[data-active]")) delete other.dataset.active;
    list.querySelector(".superset-light")?.remove();
    item.dataset.active = "true";
    if (item.closest(".superset") !== null) item.append(supersetLight());
  });
}

// ---- deleting, always with Undo ----

// The row slides off first; what it was goes back with Undo for as long as the message is there.
const removing = new Set(); // sets on their way out: drawn again for another reason, they stay off the screen
async function removeSet(ctx, item, row) {
  const root = rootOf(item);
  removing.add(row.id);
  await slideOff(item);
  let undo = null;
  await perform(ctx, async () => {
    try { undo = await ctx.services.logger.deleteSetForUndo(row.id); } finally { removing.delete(row.id); }
  });
  offerUndo(ctx, root, undo, `${row.name} deleted`);
}
async function removeExercise(ctx, root, block) {
  let undo = null;
  await perform(ctx, async () => { undo = await ctx.services.logger.removeExerciseForUndo(block.exerciseId); });
  offerUndo(ctx, root, undo, `${block.exerciseName} deleted`);
}
function offerUndo(ctx, root, undo, text) {
  if (undo === null || !root.isConnected || ctx.state.tab !== "log") return;
  showToast(root, text, { undo: () => perform(ctx, () => ctx.services.logger.restoreDeleted(undo)) });
}

// ---- the stopwatch of a timed set ----

// One runs at a time. Stopped, its time goes into its row, where it can still be typed over; only a check logs the set.
async function saveStopwatch(ctx, at) {
  const running = ctx.stopwatch.running();
  if (running === null) return;
  const seconds = stopwatchSeconds(running, at);
  if (seconds > 0) await ctx.services.logger.updatePlannedSet(running.setId, { time: String(seconds) });
  ctx.stopwatch.clear();
  hideToast(); // it may still offer the time from before
}

// Before its first second a tap on Stop or the check is the second half of a double tap: there is nothing to save yet.
const justStarted = (ctx, at) => ctx.stopwatch.running() !== null && stopwatchSeconds(ctx.stopwatch.running(), at) === 0;
const DOUBLE_TAP_MS = 500;
let stoppedAt = -Infinity; // so that a double tap on Stop does not start it again

function startSet(ctx, root, row) {
  const at = Date.now();
  if (at - stoppedAt < DOUBLE_TAP_MS && at >= stoppedAt) return undefined;
  keepAwake(); // here, in the tap itself: a browser may refuse it later
  ctx.state.focus = `[data-action="stop-stopwatch"][data-set-id="${CSS.escape(row.id)}"]`;
  return perform(ctx, async () => {
    await saveStopwatch(ctx, at); // the set that was timed until now keeps its time
    ctx.stopwatch.start(row.id, at);
    ctx.state.log.activeSetId = row.id;
    // The time that was there stays in the row until this one is stopped.
    if (row.time.trim() !== "") {
      showToast(root, `${row.name} timed again from 0:00`, { undo: () => perform(ctx, () => { if (ctx.stopwatch.running()?.setId === row.id) ctx.stopwatch.clear(); }) });
    }
  });
}
function stopSet(ctx, row) {
  const at = Date.now();
  if (justStarted(ctx, at)) return undefined;
  stoppedAt = at;
  ctx.state.focus = `[data-action="start-stopwatch"][data-set-id="${CSS.escape(row.id)}"]`;
  return perform(ctx, () => saveStopwatch(ctx, at));
}

// In the place of the RIR, which a timed set does not have.
function stopwatchChip(ctx, row, exerciseName, changed) {
  const { running } = row;
  return button(h("span", {}, running ? "Stop" : "Start"), {
    class: `rir-chip stopwatch-chip${running ? " is-running" : ""}`, "data-action": running ? "stop-stopwatch" : "start-stopwatch", "data-set-id": row.id,
    "data-anim": changed ? "in" : null,
    "aria-label": `${running ? "Stop" : "Start"} the stopwatch, ${row.name.toLowerCase()} of ${exerciseName}`,
    onClick: (event) => (running ? stopSet(ctx, row) : startSet(ctx, rootOf(event.currentTarget), row)),
  });
}

// ---- a set ----

// A ghost's weight as shown: in the app's kg/lb, converted and rounded the way a logged
// weight is shown when it was entered in the other unit. Display only: checking stores
// the ghost's own number and unit (see checkSet).
function ghostWeightText(ghost, unit) {
  if (ghost === null || ghost.weight === "") return "";
  try {
    return formatWeight(parseDecimal(ghost.weight, "weight"), ghost.unit, unit);
  } catch {
    return ghost.weight; // text the check refuses anyway; shown as it is
  }
}

// A row with what the screen says about it. unit: what a typed weight is STORED in: the row's own once it has a weight (a
// restored weight is never silently read in another unit), and the app's kg/lb choice while the weight is still blank.
function described(ctx, row) {
  const blank = row.kind !== "logged" && row.weight.trim() === "";
  return {
    ...row,
    ...(isTimedSet(row) ? { time: String(row.durationSeconds) } : {}),
    unit: blank ? ctx.unit : row.unit,
    name: row.isWarmup ? "Warm-up set" : `Set ${row.number}`,
    orderLabel: orderLabel(ctx, row),
    running: row.kind !== "logged" && isTimedRow(row) && ctx.stopwatch.running()?.setId === row.id,
    shownGhost: { weight: blank ? ghostWeightText(row.ghost, ctx.unit) : "", reps: row.kind === "logged" ? "" : row.ghost?.reps ?? "", time: row.ghost?.time ?? "" },
  };
}
// "Set 2 · 155 lb × 8" where the sets are put in order.
function orderLabel(ctx, row) {
  const name = row.isWarmup ? "Warm-up" : `Set ${row.number}`;
  if (row.kind === "logged") {
    const { text } = formatSetWeightParts(row.weight, row.unit, ctx.unit);
    return isTimedSet(row) ? `${name} · ${formatSetDuration(row.durationSeconds)}` : `${name} · ${text} × ${row.reps}`;
  }
  const weight = row.weight.trim() === "" ? ghostWeightText(row.ghost, ctx.unit) : row.weight;
  if (isTimedRow(row)) {
    const time = row.time.trim() || row.ghost?.time || "";
    return time === "" ? name : `${name} · ${secondsText(time)}`;
  }
  const reps = row.reps.trim() || row.ghost?.reps || "";
  return weight === "" || reps === "" ? name : `${name} · ${weight} ${row.weight.trim() === "" ? ctx.unit : row.unit} × ${reps}`;
}

// Seconds as a row holds them, as text: "45" -> "45 s", "90" -> "1:30".
const secondsText = (seconds) => (/^\d+$/.test(seconds) ? formatSetDuration(Number(seconds)) : seconds);
// The same as [number, unit] for its place in the row.
const timeCell = (seconds) => (/^\d+$/.test(seconds) ? timeParts(digitsFromSeconds(Number(seconds))) : [seconds, "s"]);

// The set number: a button that turns the set into a warm-up (a light-blue W) and back.
function numberButton(act, row, swapped) {
  return button(h("span", {}, row.isWarmup ? "W" : String(row.number)), {
    class: "set-num",
    "data-anim": swapped ? "warmup" : null,
    "data-action": "toggle-warmup",
    "data-set-id": row.id,
    "aria-pressed": String(row.isWarmup),
    "aria-label": row.isWarmup ? "Warm-up set, tap to mark as working set" : `Set ${row.number}, tap to mark as warm-up`,
    onClick: () => act.toggleWarmup(row),
  });
}

// The weight and the reps (or the time, in the same place), each a button that is typed in where it stands. An unchecked set shows what it will be checked
// with: the typed number, else the suggested one in a quieter colour, which is only stored by checking the set.
function valueCells(ctx, act, row, exerciseName) {
  const cell = (field, number, unit, { ghost = false, note = null, said, bare = false }) => {
    const empty = number === "" && !bare;
    const quiet = [h("b", {}, empty ? NONE : number), h("span", { class: "cell-unit" }, unit === "" ? "" : ` ${unit}`)];
    return button([h("span", { class: "cell-value" }, quiet), note === null ? null : h("span", { class: "cell-note" }, note)], {
      class: `value-cell${ghost ? " is-ghost" : ""}${empty ? " is-empty" : ""}${isLong(field, number) ? " is-long" : ""}${unit === "" && field === "weight" ? " is-word" : ""}`,
      "data-action": "edit-value", "data-cell": field === "time" ? "reps" : field, "data-field": field, "data-set-id": row.id,
      "aria-label": `${said}, ${row.name.toLowerCase()} of ${exerciseName}`,
      onClick: (event) => {
        if (row.running && field === "time") return stopSet(ctx, row);
        const item = event.currentTarget.closest("li.set-row");
        if (row.kind !== "logged") makeActive(item);
        return openPad(ctx, rootOf(item), row, field, act);
      },
    });
  };
  if (row.kind === "logged") {
    const { text, entered } = formatSetWeightParts(row.weight, row.unit, ctx.unit);
    const [number, unit = ""] = text.split(" ");
    const note = entered === null ? null : `entered ${entered}`;
    const weightCell = () => cell("weight", number, unit, { note, said: `Weight ${note === null ? text : `${text}, ${note}`}` });
    if (isTimedSet(row)) {
      // A timed set shows its time where reps go, and no "0 kg" at weight 0 (the place can still be tapped).
      const time = cell("time", ...timeCell(String(row.durationSeconds)), { said: `Time ${formatSetDuration(row.durationSeconds)}` });
      return [row.weight === 0 ? cell("weight", "", "", { bare: true, said: "No added weight" }) : weightCell(), time];
    }
    return [
      weightCell(),
      cell("reps", String(row.reps), "reps", { said: `${row.reps} reps` }),
    ];
  }
  const { shownGhost } = row;
  const planned = (field, typed, suggested, unit, what) => {
    const ghost = typed === "";
    const number = ghost ? suggested : typed;
    return cell(field, number, unit, { ghost, said: number === "" ? `${what}, empty` : `${what} ${number} ${unit}${ghost ? ", suggested, not logged yet" : ""}` });
  };
  const plannedTime = () => {
    if (row.running) {
      // It counts by itself; a tap stops it, as there is nothing to type yet.
      const live = cell("time", stopwatchText(ctx.stopwatch.running(), Date.now()), "", { said: "Stopwatch running, tap to stop" });
      live.classList.add("is-running");
      return live;
    }
    const ghost = row.time.trim() === "";
    const seconds = row.time.trim() || shownGhost.time;
    const said = seconds === "" ? "Time, empty" : `Time ${secondsText(seconds)}${ghost ? ", suggested, not logged yet" : ""}`;
    return cell("time", ...(seconds === "" ? ["", "s"] : timeCell(seconds)), { ghost, said });
  };
  return [
    planned("weight", row.weight.trim(), shownGhost.weight, row.unit, "Weight"),
    isTimedRow(row) ? plannedTime() : planned("reps", row.reps.trim(), shownGhost.reps, "reps", "Reps"),
  ];
}

// How hard a finished working set was: "RIR" until it is chosen, then "RIR 2", or an imported "RPE 8.5".
function rirChip(ctx, row, exerciseName, arrived, was) {
  if (row.kind !== "logged" && isTimedRow(row)) return stopwatchChip(ctx, row, exerciseName, was !== undefined && was.running !== row.running);
  if (row.kind !== "logged" || row.isWarmup || isTimedSet(row)) return h("span", {});
  const effort = formatEffort(row);
  const label = Number.isInteger(row.rir) ? `RIR ${RIR_CHOICES[Math.min(row.rir, RIR_CHOICES.length - 1)][1]}` : effort ?? "RIR";
  return button(h("span", {}, label), {
    class: `rir-chip${effort === null ? "" : " is-set"}`, "data-action": "edit-rir", "data-set-id": row.id, "data-anim": arrived ? "in" : null,
    "aria-label": `Reps in reserve, ${row.name.toLowerCase()} of ${exerciseName}: ${effort ?? "not chosen"}`,
    onClick: (event) => openRir(ctx, rootOf(event.currentTarget), row),
  });
}

// The rest that is running after a set: the time and a bar that empties. Tapped, it can be made longer, shorter or skipped.
function restLine(ctx, row, { exerciseId, exerciseName, superset }) {
  if (row.phase !== "resting") return null;
  if (superset !== undefined) return null; // it is in the superset's head
  return button([
    h("span", { class: "rest-time", "data-region": "rest-time" }, `Rest ${formatRest(row.seconds)}`),
    h("progress", { class: "rest-bar", max: "1", value: row.fraction, "aria-hidden": "true" }),
  ], {
    class: "rest-line", "data-action": "edit-rest", "data-flow": `rest:${row.id}`, "data-timer-for": row.id, "data-set-id": row.id,
    "data-exercise-id": exerciseId,
    "aria-label": `Rest after ${row.name.toLowerCase()} of ${exerciseName}. Tap to change.`,
    onClick: (event) => openRunningRest(ctx, rootOf(event.currentTarget), row),
  });
}

// The tick of a checked set, and after it the record's own sound if it is one. set: null when nothing was checked.
async function soundCheck(logger, set) {
  if (set === null) return;
  playSound(checkScore, 1, 0);
  if (set.isWarmup) return;
  try {
    if (await logger.isNewRecord(set.id)) playSound(recordScore, 1, 1);
  } catch {
    // no sound then: the set is saved
  }
}

function setRow(ctx, act, row, block, active) {
  const { exerciseName } = block;
  const { logger } = ctx.services;
  const logged = row.kind === "logged";
  // What changed since the last drawing, so that only that animates (see the motion block in
  // app.css). `seen` is null on the first drawing and after a tab switch: nothing animates then.
  const { seen } = ctx.state.log;
  const was = seen?.get(row.id);
  const added = seen !== null && was === undefined;
  const toggled = was !== undefined && was.kind !== row.kind;
  const phaseChanged = was !== undefined && was.phase !== row.phase;
  const toggle = button("✓", {
    class: "check-toggle",
    "data-action": "toggle-set",
    "data-set-id": row.id,
    "aria-pressed": String(logged),
    "aria-label": `${logged ? "Uncheck" : "Check"} ${row.name.toLowerCase()} of ${exerciseName}`,
    "data-anim": toggled ? (logged ? "check" : "uncheck") : null,
    onClick: () => {
      const at = Date.now();
      if (row.running && justStarted(ctx, at)) return undefined;
      if (!logged && block.superset !== undefined) ctx.state.log.activeSetId = null; // the round leads on from here, not a set typed in earlier
      let checked = null;
      if (!logged) unlockSound(); // inside the tap, so that the phone lets it be heard after the save
      return perform(ctx, async () => {
        if (logged) return logger.uncheckSet(row.id);
        if (row.running) await saveStopwatch(ctx, at); // a set that is being timed ends with its check
        checked = await logger.checkSet(row.id, {}, { shownGhost: row.ghost });
        return checked;
      }).then(() => soundCheck(logger, checked));
    },
  });
  if (toggled && logged) ctx.afterAttach(() => pulse(toggle));
  const line = restLine(ctx, row, block);
  if (line !== null && phaseChanged) line.dataset.anim = "phase";
  return h(
    "li",
    {
      class: `set-row${removing.has(row.id) ? " is-open is-going is-slid" : ""}`, "data-flow": `set:${row.id}`, "data-set-id": row.id, "data-phase": row.phase, "data-kind": row.kind,
      "data-active": active ? "true" : null,
      "data-warmup": row.isWarmup ? "true" : null, "data-anim": added ? "add" : toggled ? (logged ? "check" : "uncheck") : null,
    },
    h(
      "div",
      { class: "set-swipe" },
      // Under the row, uncovered by a swipe. It can also be reached with the keyboard or a screen reader.
      button(h("span", {}, "Delete"), {
        class: "set-delete", "data-action": "delete-set", "data-set-id": row.id, "aria-label": `Delete ${row.name.toLowerCase()} of ${exerciseName}`,
        onClick: (event) => removeSet(ctx, event.currentTarget.closest("li.set-row"), row),
      }),
      h(
        "div",
        { class: "set-main" },
        numberButton(act, row, was !== undefined && was.isWarmup !== row.isWarmup),
        valueCells(ctx, act, row, exerciseName),
        rirChip(ctx, row, exerciseName, toggled, was),
        toggle,
      ),
    ),
    line,
    active && block.superset !== undefined ? supersetLight() : null,
  );
}

// ---- a superset: its exercises in one card, under a head with the round and the rest ----

// The head keeps its height and stays in sight, so nothing under it moves when a rest starts or ends.
function supersetHead(ctx, unit, blocks) {
  const { superset } = unit[0];
  const { index, total } = roundOf(unit);
  const text = total === 0 ? "No sets yet" : index < total ? `Round ${index + 1} of ${total}` : `${formatCount(total, "round")} done`;
  const round = h("span", { class: "superset-round", "data-region": "superset-round" }, text);
  const resting = unit.flatMap((block) => block.rows).find((row) => row.phase === "resting");
  const rest = resting === undefined ? null : button([
    h("span", { class: "rest-time", "data-region": "rest-time" }, `Rest ${formatRest(resting.seconds)}`),
    h("progress", { class: "rest-bar", max: "1", value: resting.fraction, "aria-hidden": "true" }),
  ], {
    class: "superset-rest", "data-action": "edit-rest", "data-enter": `rest:${resting.id}`, "data-timer-for": resting.id, "data-set-id": resting.id,
    "aria-label": "Rest after this round. Tap to change.",
    onClick: (event) => openRunningRest(ctx, rootOf(event.currentTarget), resting),
  });
  // The new count rolls in.
  const rounds = (ctx.state.log.seenRounds ??= new Map());
  const was = ctx.state.log.seen === null ? undefined : rounds.get(superset);
  rounds.set(superset, text);
  if (was !== undefined && was !== text) ctx.afterAttach(() => play(round, { opacity: [0, 1], transform: ["translateY(9px)", "none"] }, MS.flow, SHEET));
  return h("div", { class: "superset-head", "data-enter": `superset:${superset}` },
    svgIcon("link", { size: 22 }),
    h("div", { class: "superset-title" }, h("h3", {}, "Superset"), round),
    rest,
    button(svgIcon("dots", { size: 24, class: "icon--bold" }), {
      class: "menu-button", "data-action": "superset-menu", "data-superset": superset, "aria-label": "Superset options", "aria-haspopup": "dialog",
      onClick: (event) => openSupersetMenu(ctx, rootOf(event.currentTarget), superset, blocks),
    }));
}

// What a check does to the rest of its superset: the round's other checks answer one after another when it finishes the
// round, and the next set comes into sight between the head and the tabs.
function answerCheck(element, unit, row) {
  const win = element.ownerDocument.defaultView;
  const itemOf = (id) => element.querySelector(`li.set-row[data-set-id="${CSS.escape(id)}"]`);
  if (!leavesRoundOpen(unit, row.id)) {
    roundWith(unit, row.id).filter((other) => other.id !== row.id).forEach((other, i) => win.setTimeout(() => {
      const toggle = itemOf(other.id)?.querySelector(".check-toggle");
      if (!toggle?.isConnected) return;
      pulse(toggle);
      play(toggle, { transform: ["none", "scale(1.12)", "none"] }, 260, OUT);
    }, 60 + i * 60));
  }
  const next = itemOf(nextInSuperset(unit)?.id ?? "");
  if (next === null) return;
  const root = rootOf(element);
  const { top, bottom } = next.getBoundingClientRect();
  const head = next.closest(".superset").querySelector(".superset-head").offsetHeight;
  const high = root.querySelector(".workout-bar").getBoundingClientRect().bottom + head + 60; // and its exercise's name
  const low = win.innerHeight - (root.querySelector(".tabs")?.offsetHeight ?? 0) - 24;
  const by = top < high ? top - high : bottom > low ? bottom - low : 0;
  if (by !== 0) win.scrollBy({ top: by, behavior: isStill(element) ? "auto" : "smooth" });
}

// ---- the cards ----

function cardHead(ctx, block, blocks) {
  return h(
    "div",
    { class: "entry-head" },
    exerciseHeading(block.exerciseName, block.markCustom),
    button(svgIcon("dots", { size: 24, class: "icon--bold" }), {
      class: "menu-button",
      "data-action": "exercise-menu",
      "data-exercise-id": block.exerciseId,
      "aria-label": `Options for ${block.exerciseName}`,
      "aria-haspopup": "dialog",
      onClick: (event) => {
        const root = rootOf(event.currentTarget);
        openExerciseMenu(ctx, root, block, blocks, { removeExercise: () => removeExercise(ctx, root, block) });
      },
    }),
  );
}

// One card per exercise, or per superset.
export function exerciseBlocks(ctx, drawn, lastExerciseId = null) {
  const active = activeSetId(ctx, drawn, lastExerciseId);
  const blocks = drawn.map((block) => ({ ...block, rows: block.rows.map((row) => described(ctx, row)) }));
  const rows = new Map(blocks.flatMap((block) => block.rows.map((row) => [row.id, row])));
  const itemOf = (id) => element.querySelector(`li.set-row[data-set-id="${CSS.escape(id)}"]`);
  const act = {
    toggleWarmup: (row) => perform(ctx, () => ctx.services.logger.setWarmup(row.id, !row.isWarmup)),
    remove: (row) => removeSet(ctx, itemOf(row.id), row),
  };
  const card = (block) => h(
    "div",
    { class: "entry", "data-flow": `entry:${block.exerciseId}`, "data-exercise-id": block.exerciseId },
    cardHead(ctx, block, blocks),
    block.weightNote === undefined ? null : h("p", { class: "muted weight-note", "data-region": "weight-note" }, block.weightNote),
    noteField(ctx, block.note ?? "", (text) => ctx.services.logger.setExerciseNote(block.exerciseId, text), {
      hidden: block.note === undefined, "data-field": "exercise-note", "data-exercise-id": block.exerciseId,
      "aria-label": `Note on ${block.exerciseName}`, placeholder: "Note",
    }),
    block.lastNote === undefined ? null
      : h("p", { class: "muted last-note", "data-region": "last-note" }, `Last note, ${formatDateTime(block.lastNote.at)}: ${block.lastNote.text}`),
    h("ol", { class: "sets" }, block.rows.map((row) => setRow(ctx, act, row, block, row.id === active))),
    targetLine(ctx, block),
    block.superset !== undefined ? null : button("Add set", {
      class: "add-set",
      "data-action": "add-set",
      "data-flow": `add:${block.exerciseId}`,
      "data-exercise-id": block.exerciseId,
      onClick: () => perform(ctx, () => ctx.services.logger.addSet(block.exerciseId)),
    }),
  );
  const supersetCard = (unit) => h(
    "div",
    { class: "superset", role: "group", "aria-label": `Superset of ${unit.map((block) => block.exerciseName).join(" and ")}`, "data-superset": unit[0].superset, "data-flow": `superset:${unit[0].superset}` },
    supersetHead(ctx, unit, blocks),
    unit.map(card),
    button("Add round", {
      class: "add-set",
      "data-action": "add-round",
      "data-flow": `add-round:${unit[0].superset}`,
      "data-superset": unit[0].superset,
      onClick: () => perform(ctx, () => ctx.services.logger.addRound(unit[0].superset)),
    }),
  );
  const units = unitsOf(blocks);
  const element = h(
    "div",
    { class: "entries", "data-region": "exercise-blocks" },
    units.map((unit) => (unit.length > 1 ? supersetCard(unit) : card(unit[0]))),
  );
  const { seen } = ctx.state.log;
  for (const unit of units) {
    const checked = unit.length < 2 ? undefined : unit.flatMap((block) => block.rows).find((row) => row.kind === "logged" && seen?.has(row.id) && seen.get(row.id).kind !== "logged");
    if (checked !== undefined) ctx.afterAttach(() => answerCheck(element, unit, checked));
  }
  ctx.afterAttach(() => {
    // The stopwatch goes with its row: deleted, checked, logged as reps, or its workout finished.
    const running = ctx.stopwatch.running();
    const timed = running === null ? undefined : rows.get(running.setId);
    if (running !== null && (timed === undefined || timed.kind === "logged" || !isTimedRow(timed))) ctx.stopwatch.clear();
    const live = ctx.stopwatch.running() === null ? null : element.querySelector(".value-cell.is-running b");
    if (live === null) hideStopwatch();
    else showStopwatch(live, running);
    syncPad(ctx, rows, act); // the pad stays over a drawing
    swipeRows(element, { onStart: () => closePad(), onDelete: (item) => removeSet(ctx, item, rows.get(item.dataset.setId)) });
  });
  // Remembered for the next drawing, which animates only what differs from this one.
  ctx.state.log.seen = new Map([...rows.values()].map((row) => [row.id, { kind: row.kind, phase: row.phase, isWarmup: row.isWarmup, running: row.running }]));
  return element;
}

// ---- the ticker ----

export function stopTicker(ctx) {
  if (typeof ctx.state.log.stopTicker === "function") ctx.state.log.stopTicker();
}

// A timer that ran out: its line leaves, in place and without touching any other element, so a field being typed
// in keeps its text, cursor and focus. Returns false when there is no such row.
function settleExpired(ctx, container, setId) {
  const row = [...container.querySelectorAll("li.set-row")].find((el) => el.dataset.setId === setId);
  if (row === undefined) return false;
  const line = [...container.querySelectorAll("[data-timer-for]")].find((el) => el.dataset.timerFor === setId) ?? null; // under the set, or in its superset's head
  if (line !== null) flowing(line, () => line.remove());
  row.dataset.phase = "done";
  const { seen } = ctx.state.log;
  if (seen?.has(setId)) seen.set(setId, { ...seen.get(setId), phase: "done" });
  return true;
}

// Keeps the running timer's line current. Each tick reads the clock and computes
// the remaining time from the timer's absolute end; it also runs when the page
// becomes visible again, so a timer that ran out in the background shows as
// done at once.
export function startTicker(ctx, container, timer) {
  stopTicker(ctx);
  if (timer === null) return;
  const line = () => [...container.querySelectorAll("[data-timer-for]")].find((el) => el.dataset.timerFor === timer.setId);

  function update() {
    if (!container.isConnected) {
      stop();
      return;
    }
    const at = Date.now();
    if (!isRunning(timer, at)) {
      stop();
      // Nobody tapped, so the view is not redrawn over a field being typed in: only this
      // set's rest line changes, in place. If it cannot (the row is gone), a redraw that
      // waits for typing to finish.
      if (!settleExpired(ctx, container, timer.setId)) ctx.rerenderInBackground();
      return;
    }
    const element = line();
    if (element === undefined) return;
    element.querySelector(".rest-time").textContent = `Rest ${formatRest(remainingSeconds(timer, at))}`;
    element.querySelector(".rest-bar").value = fractionRemaining(timer, at);
  }
  const onVisible = () => {
    if (document.visibilityState === "visible") update();
  };
  const interval = setInterval(update, 250);
  document.addEventListener("visibilitychange", onVisible);
  function stop() {
    clearInterval(interval);
    document.removeEventListener("visibilitychange", onVisible);
    if (ctx.state.log.stopTicker === stop) ctx.state.log.stopTicker = null;
  }
  ctx.state.log.stopTicker = stop;
}
