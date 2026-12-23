// The exercises of the New tab, a card each: its name and three-dot menu, its note, one line per set (number, weight, reps,
// RIR, the check), the rest that is running, and Add set. A number is typed where it stands (number-pad.js), a set is
// swiped away (swipe-row.js), everything else opens from the bottom (workout-sheets.js). Also the ticker that keeps a
// running timer on screen. Only builds elements and passes input to the logger; every rule lives in src/app and src/domain.

import { h, button, exerciseHeading } from "./dom.js";
import { noteField } from "./note-field.js";
import { svgIcon } from "./svg-icon.js";
import { pulse, flowing } from "./motion.js";
import { openPad, syncPad, closePad, isLong } from "./number-pad.js";
import { swipeRows, slideOff } from "./swipe-row.js";
import { showToast } from "./toast.js";
import { openExerciseMenu, openRir, openRunningRest } from "./workout-sheets.js";
import {
  formatSetWeightParts, formatWeight, parseDecimal, formatSetDuration, isTimedSet, formatEffort, formatDateTime, RIR_CHOICES,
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

// Which unchecked row it is: the one the person last typed in, while it is still unchecked; else the next
// unchecked set of the exercise logged last; else the first unchecked set on the screen. null when nothing is unchecked.
function activeSetId(ctx, blocks, lastExerciseId) {
  const planned = blocks.flatMap((block) => block.rows.filter((row) => row.kind !== "logged").map((row) => ({ id: row.id, exerciseId: block.exerciseId })));
  const typedIn = planned.find((row) => row.id === ctx.state.log.activeSetId);
  return (typedIn ?? planned.find((row) => row.exerciseId === lastExerciseId) ?? planned[0])?.id ?? null;
}

// Typing in another unchecked row makes it the active one, in place.
function makeActive(item) {
  for (const other of item.closest(".entries").querySelectorAll("li.set-row[data-active]")) if (other !== item) delete other.dataset.active;
  item.dataset.active = "true";
}

// ---- deleting, always with Undo ----

// The row slides off first; what it was goes back with Undo for as long as the message is there.
async function removeSet(ctx, item, row) {
  const root = rootOf(item);
  await slideOff(item);
  let undo = null;
  await perform(ctx, async () => { undo = await ctx.services.logger.deleteSetForUndo(row.id); });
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
    unit: blank ? ctx.unit : row.unit,
    name: row.isWarmup ? "Warm-up set" : `Set ${row.number}`,
    orderLabel: orderLabel(ctx, row),
    shownGhost: { weight: blank ? ghostWeightText(row.ghost, ctx.unit) : "", reps: row.kind === "logged" ? "" : row.ghost?.reps ?? "" },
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
  const reps = row.reps.trim() || row.ghost?.reps || "";
  return weight === "" || reps === "" ? name : `${name} · ${weight} ${row.weight.trim() === "" ? ctx.unit : row.unit} × ${reps}`;
}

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

// The weight and the reps, each a button that is typed in where it stands. An unchecked set shows what it will be checked
// with: the typed number, else the suggested one in a quieter colour, which is only stored by checking the set.
function valueCells(ctx, act, row, exerciseName) {
  const cell = (field, number, unit, { ghost = false, note = null, said }) => {
    const empty = number === "";
    const quiet = [h("b", {}, empty ? NONE : number), h("span", { class: "cell-unit" }, unit === "" ? "" : ` ${unit}`)];
    return button([h("span", { class: "cell-value" }, quiet), note === null ? null : h("span", { class: "cell-note" }, note)], {
      class: `value-cell${ghost ? " is-ghost" : ""}${empty ? " is-empty" : ""}${isLong(field, number) ? " is-long" : ""}${unit === "" ? " is-word" : ""}`,
      "data-action": "edit-value", "data-cell": field, "data-field": field, "data-set-id": row.id,
      "aria-label": `${said}, ${row.name.toLowerCase()} of ${exerciseName}`,
      onClick: (event) => {
        const item = event.currentTarget.closest("li.set-row");
        if (row.kind !== "logged") makeActive(item);
        openPad(ctx, rootOf(item), row, field, act);
      },
    });
  };
  if (row.kind === "logged") {
    const { text, entered } = formatSetWeightParts(row.weight, row.unit, ctx.unit);
    if (isTimedSet(row)) {
      // A timed set shows its time where reps go, and no "0 kg" at weight 0. There is no timed input yet: History's Edit changes it.
      return [
        h("span", { class: "value-cell", "data-cell": "weight" }, row.weight === 0 ? null : h("span", { class: "cell-value" }, text)),
        h("span", { class: "value-cell", "data-cell": "reps" }, h("span", { class: "cell-value" }, formatSetDuration(row.durationSeconds))),
      ];
    }
    const [number, unit = ""] = text.split(" ");
    const note = entered === null ? null : `entered ${entered}`;
    return [
      cell("weight", number, unit, { note, said: `Weight ${note === null ? text : `${text}, ${note}`}` }),
      cell("reps", String(row.reps), "reps", { said: `${row.reps} reps` }),
    ];
  }
  const { shownGhost } = row;
  const planned = (field, typed, suggested, unit, what) => {
    const ghost = typed === "";
    const number = ghost ? suggested : typed;
    return cell(field, number, unit, { ghost, said: number === "" ? `${what}, empty` : `${what} ${number} ${unit}${ghost ? ", suggested, not logged yet" : ""}` });
  };
  return [
    planned("weight", row.weight.trim(), shownGhost.weight, row.unit, "Weight"),
    planned("reps", row.reps.trim(), shownGhost.reps, "reps", "Reps"),
  ];
}

// How hard a finished working set was: "RIR" until it is chosen, then "RIR 2", or an imported "RPE 8.5".
function rirChip(ctx, row, exerciseName, arrived) {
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
function restLine(ctx, row, { exerciseId, exerciseName }) {
  if (row.phase !== "resting") return null;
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
    onClick: () => perform(ctx, () => (logged ? logger.uncheckSet(row.id) : logger.checkSet(row.id, {}, { shownGhost: row.ghost }))),
  });
  if (toggled && logged) ctx.afterAttach(() => pulse(toggle));
  const line = restLine(ctx, row, block);
  if (line !== null && phaseChanged) line.dataset.anim = "phase";
  return h(
    "li",
    {
      class: "set-row", "data-flow": `set:${row.id}`, "data-set-id": row.id, "data-phase": row.phase, "data-kind": row.kind,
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
        rirChip(ctx, row, exerciseName, toggled),
        toggle,
      ),
    ),
    line,
  );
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

// One card per exercise.
export function exerciseBlocks(ctx, drawn, lastExerciseId = null) {
  const active = activeSetId(ctx, drawn, lastExerciseId);
  const blocks = drawn.map((block) => ({ ...block, rows: block.rows.map((row) => described(ctx, row)) }));
  const rows = new Map(blocks.flatMap((block) => block.rows.map((row) => [row.id, row])));
  const itemOf = (id) => element.querySelector(`li.set-row[data-set-id="${CSS.escape(id)}"]`);
  const act = {
    toggleWarmup: (row) => perform(ctx, () => ctx.services.logger.setWarmup(row.id, !row.isWarmup)),
    remove: (row) => removeSet(ctx, itemOf(row.id), row),
  };
  const element = h(
    "div",
    { class: "entries", "data-region": "exercise-blocks" },
    blocks.map((block) => h(
      "div",
      { class: "entry", "data-flow": `entry:${block.exerciseId}`, "data-exercise-id": block.exerciseId },
      cardHead(ctx, block, blocks),
      noteField(ctx, block.note ?? "", (text) => ctx.services.logger.setExerciseNote(block.exerciseId, text), {
        hidden: block.note === undefined, "data-field": "exercise-note", "data-exercise-id": block.exerciseId,
        "aria-label": `Note on ${block.exerciseName}`, placeholder: "Note",
      }),
      block.lastNote === undefined ? null
        : h("p", { class: "muted last-note", "data-region": "last-note" }, `Last note, ${formatDateTime(block.lastNote.at)}: ${block.lastNote.text}`),
      h("ol", { class: "sets" }, block.rows.map((row) => setRow(ctx, act, row, block, row.id === active))),
      button("Add set", {
        class: "add-set",
        "data-action": "add-set",
        "data-flow": `add:${block.exerciseId}`,
        "data-exercise-id": block.exerciseId,
        onClick: () => perform(ctx, () => ctx.services.logger.addSet(block.exerciseId)),
      }),
    )),
  );
  ctx.afterAttach(() => {
    syncPad(ctx, rows, act); // the pad stays over a drawing
    swipeRows(element, { onStart: () => closePad(), onDelete: (item) => removeSet(ctx, item, rows.get(item.dataset.setId)) });
  });
  // Remembered for the next drawing, which animates only what differs from this one.
  ctx.state.log.seen = new Map([...rows.values()].map((row) => [row.id, { kind: row.kind, phase: row.phase, isWarmup: row.isWarmup }]));
  return element;
}

// ---- the ticker ----

export function stopTicker(ctx) {
  if (typeof ctx.state.log.stopTicker === "function") ctx.state.log.stopTicker();
}

// A timer that ran out: its line leaves the set, in place and without touching any other element, so a field being typed
// in keeps its text, cursor and focus. Returns false when there is no such row.
function settleExpired(ctx, container, setId) {
  const row = [...container.querySelectorAll("li.set-row")].find((el) => el.dataset.setId === setId);
  if (row === undefined) return false;
  const line = row.querySelector(".rest-line");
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
