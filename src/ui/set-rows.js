// The exercise blocks of the Log tab: a header row, then one row per set (set
// number, weight, reps, the check, a compact delete), the rest line under each row,
// and the ticker that keeps a running timer on screen. Only builds elements and
// passes input to the logger; every rule (what can be checked, how a timer
// behaves) lives in src/app and src/domain.

import { h, button, exerciseHeading } from "./dom.js";
import { noteField } from "./note-field.js";
import {
  formatSetWeightParts, formatWeight, parseDecimal, formatSetDuration, isTimedSet, formatCount, formatEffort, RIR_CHOICES, formatDateTime,
} from "../domain/format.js";
import {
  formatRest, parseRestEntry, previewRestEntry, restToDigits, pieGeometry, isRunning, remainingSeconds, fractionRemaining,
} from "../domain/rest-timer.js";
import { svgIcon } from "./svg-icon.js";
import { pulse, showError } from "./motion.js";
import { hasDemo } from "../domain/exercise-demos.js";
import { openDemo } from "./demo-view.js";
import { loadDemo3d } from "./demo-3d.js";

// Runs an action; a failure becomes the message shown at the top of the view.
export async function perform(ctx, action) {
  try {
    await action();
    ctx.state.log.error = null;
  } catch (error) {
    ctx.state.log.error = error.message;
  }
  await ctx.rerender();
}

// ---- the active set: the next one to do, drawn brighter than the ones after it and with its rest time ----

// Which unchecked row it is: the one the person last typed in, while it is still unchecked; else the next
// unchecked set of the exercise logged last; else the first unchecked set on the screen. null when nothing is unchecked.
function activeSetId(ctx, blocks, lastExerciseId) {
  const planned = blocks.flatMap((block) => block.rows.filter((row) => row.kind !== "logged").map((row) => ({ id: row.id, exerciseId: block.exerciseId })));
  const typedIn = planned.find((row) => row.id === ctx.state.log.activeSetId);
  return (typedIn ?? planned.find((row) => row.exerciseId === lastExerciseId) ?? planned[0])?.id ?? null;
}

// Typing in another unchecked row makes it the active one, in place: no redraw, so the field keeps its focus.
function makeActive(ctx, row) {
  const item = row.closest("li.set-row");
  ctx.state.log.activeSetId = item.dataset.setId;
  for (const other of item.closest(".entries").querySelectorAll("li.set-row[data-active]")) if (other !== item) delete other.dataset.active;
  item.dataset.active = "true";
}

// What the row's labels call it: "set 2" (its number among the working sets) or "warm-up set".
const setName = (row) => (row.isWarmup ? "warm-up set" : `set ${row.number}`);

// ---- the set number: a button that turns the set into a warm-up (a light-blue W) and back ----

function numberButton(ctx, row, swapped) {
  return button(row.isWarmup ? "W" : String(row.number), {
    class: "set-num",
    "data-anim": swapped ? "warmup" : null,
    "data-action": "toggle-warmup",
    "data-set-id": row.id,
    "aria-pressed": String(row.isWarmup),
    "aria-label": row.isWarmup ? "Warm-up set, tap to mark as working set" : `Set ${row.number}, tap to mark as warm-up`,
    onClick: () => perform(ctx, () => ctx.services.logger.setWarmup(row.id, !row.isWarmup)),
  });
}

// ---- delete: a small × in the row, and the question on a line of its own ----

function deleteButton(ctx, row, exerciseName, index) {
  const log = ctx.state.log;
  return button("×", {
    class: "delete-button",
    "data-action": "delete-set",
    "aria-label": `Delete ${setName(row)} of ${exerciseName}`,
    onClick: () => {
      log.confirmDeleteSetId = row.id;
      return ctx.rerender();
    },
  });
}

function deleteConfirm(ctx, row) {
  const log = ctx.state.log;
  return h(
    "div",
    { class: "delete-confirm", role: "group", "aria-label": "Confirm delete", "data-enter": `delete-set:${row.id}` },
    h("span", {}, "Delete this set?"),
    button("Delete", {
      class: "danger small",
      "data-action": "confirm-delete-set",
      onClick: () => perform(ctx, async () => {
        log.confirmDeleteSetId = null;
        await ctx.services.logger.deleteSet(row.id);
      }),
    }),
    button("Keep", {
      class: "small",
      "data-action": "keep-set",
      onClick: () => {
        log.confirmDeleteSetId = null;
        return ctx.rerender();
      },
    }),
  );
}

// ---- the rest icon: a ring and a pie, cloned from the template in index.html ----
// (The icon is markup in the page, not built here: creating SVG elements from
// script needs the SVG namespace URL, and the page scan allows no URLs.)

function newIcon() {
  const template = document.getElementById("rest-icon-template");
  const source = template === null ? null : template.content.firstElementChild;
  return source === null ? h("span", { class: "rest-icon" }) : source.cloneNode(true);
}

// "template": a full pie. "resting": the pie as far as it has depleted (clockwise).
// "done": nothing, the outline is gone too (a CSS rule hides the ring).
function paintIcon(icon, phase, fraction) {
  if (icon === null) return;
  icon.dataset.phase = phase;
  const pie = icon.querySelector(".rest-pie");
  if (pie !== null) pie.setAttribute("d", phase === "done" ? "" : pieGeometry(fraction).d);
}

// ---- typing a rest time: digits only, like a microwave timer ----

// The field both rest editors use. It starts with the current rest as digits ("300"
// for 3:00) and shows, as you type, the time it will be read as.
function restField(fieldName, label, seconds) {
  const digits = restToDigits(seconds);
  const input = h("input", {
    type: "text", inputmode: "numeric", enterkeyhint: "done", autocomplete: "off",
    "data-field": fieldName, "aria-label": label, value: digits, "data-saved": digits,
  });
  const preview = h("span", { class: "rest-preview", "data-region": "rest-preview", "aria-live": "polite" });
  const show = () => {
    const read = previewRestEntry(input.value);
    preview.textContent = read.ok ? `= ${read.label}` : "";
  };
  input.addEventListener("input", show);
  show();
  return { input, preview };
}

function restEditor(ctx, row) {
  const log = ctx.state.log;
  const { input, preview } = restField("rest", "Rest time in digits: 300 means 3:00", row.restSeconds);
  const error = h("p", { class: "error", role: "alert", hidden: true, "data-region": "rest-error" });
  return h(
    "form",
    {
      class: "rest-editor",
      "data-enter": `rest-editor:${row.id}`,
      onSubmit: async (event) => {
        event.preventDefault();
        try {
          await ctx.services.logger.setRest(row.id, parseRestEntry(input.value));
          log.editingRestId = null;
          await ctx.rerender();
        } catch (caught) {
          showError(error, caught.message);
        }
      },
    },
    input,
    preview,
    h("button", { type: "submit", class: "small primary", "data-action": "save-rest" }, "Save"),
    button("Cancel", {
      class: "small",
      "data-action": "cancel-rest",
      onClick: () => {
        log.editingRestId = null;
        return ctx.rerender();
      },
    }),
    error,
  );
}

// The small line under a row: the rest time (m:ss) and the icon. Warm-up rows
// have none, and neither does the Add set button.
function restLine(ctx, row, index, exerciseName) {
  if (!row.hasTimer) return null;
  const icon = newIcon();
  paintIcon(icon, row.phase, row.fraction);
  let time;
  if (ctx.state.log.editingRestId === row.id && row.phase !== "done") {
    return h("div", { class: "rest-line editing", "data-flow": `rest:${row.id}`, "data-timer-for": row.id }, restEditor(ctx, row));
  }
  if (row.phase === "done") {
    time = h("span", { class: "rest-time", "data-region": "rest-time" }, "0:00");
  } else {
    time = button(formatRest(row.seconds), {
      class: "rest-time",
      "data-action": "edit-rest",
      "aria-label": `Rest time for ${setName(row)} of ${exerciseName}: ${formatRest(row.seconds)}. Tap to change.`,
      onClick: () => {
        ctx.state.log.editingRestId = row.id;
        return ctx.rerender();
      },
    });
  }
  // The running rest also shows as a bar (decoration: the time beside it says the same).
  const bar = row.phase === "resting" ? h("progress", { class: "rest-bar", max: "1", value: row.fraction, "aria-hidden": "true" }) : null;
  return h("div", { class: "rest-line", "data-flow": `rest:${row.id}`, "data-timer-for": row.id }, time, icon, bar);
}

// ---- the cells of a row ----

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

// An unchecked row: a weight field with its unit written after it, and a reps field.
// The unit is the one the weight will be STORED in: the row's own once it has a weight
// (a restored weight is never silently read in another unit), and the app's kg/lb
// choice while the weight is still blank. There is no per-row choice.
// A blank field shows the row's ghost as its placeholder (never its value, so nothing
// is saved and data-saved stays ""), and its label says so.
function plannedCells(ctx, row, index, exerciseName) {
  const { logger } = ctx.services;
  const unit = row.weight.trim() === "" ? ctx.unit : row.unit;
  const ghostWeight = row.weight.trim() === "" ? ghostWeightText(row.ghost, ctx.unit) : "";
  const ghostReps = row.reps.trim() === "" && row.ghost !== null ? row.ghost.reps : "";
  // data-saved is what the plan holds for this input; pull-to-refresh compares it with
  // what is typed to know whether a reload would lose text.
  const save = (input, fields) => {
    const sent = input.value;
    return logger.updatePlannedSet(row.id, fields(sent)).then(() => { input.dataset.saved = sent; }, () => {});
  };
  const weight = h("input", {
    type: "text", inputmode: "decimal", enterkeyhint: "next", autocomplete: "off", "data-field": "weight",
    value: row.weight, "data-saved": row.weight, placeholder: ghostWeight === "" ? null : ghostWeight,
    "aria-label": `Weight in ${unit}, ${setName(row)} of ${exerciseName}`
      + (ghostWeight === "" ? "" : `, suggested ${ghostWeight} ${ctx.unit}, not logged yet`),
    onChange: (event) => save(event.target, (sent) => ({ weight: sent, unit })),
  });
  const reps = h("input", {
    type: "text", inputmode: "numeric", enterkeyhint: "done", autocomplete: "off", "data-field": "reps",
    value: row.reps, "data-saved": row.reps, placeholder: ghostReps === "" ? null : ghostReps,
    "aria-label": `Reps, ${setName(row)} of ${exerciseName}` + (ghostReps === "" ? "" : `, suggested ${ghostReps} reps, not logged yet`),
    onChange: (event) => save(event.target, (sent) => ({ reps: sent })),
  });
  return {
    weight,
    reps,
    unit,
    // labels, so a tap anywhere in the cell reaches the field however narrow its text is
    weightCell: h("label", { class: "cell cell-weight" }, weight, h("span", { class: "unit-suffix" }, unit)),
    repsCell: h("label", { class: "cell cell-reps" }, reps),
  };
}

// A checked row: the same cells as text. The weight is shown in the app's kg/lb choice,
// with the unit it was entered in on a small line of its own when that differs. Each
// value is a button that opens the edit form for the set (setEditor).
function loggedCells(ctx, row, index, exerciseName) {
  const parts = formatSetWeightParts(row.weight, row.unit, ctx.unit);
  if (isTimedSet(row)) {
    // A timed set shows its time where reps go, and no "0 kg" at weight 0. It has no edit button: there is no
    // timed input yet, and History's Edit still changes it.
    return {
      weightCell: h("span", { class: "cell cell-weight cell-text", "data-cell": "weight" }, row.weight === 0 ? null : h("span", { class: "cell-value" }, parts.text)),
      repsCell: h("span", { class: "cell cell-reps cell-text", "data-cell": "reps" }, formatSetDuration(row.durationSeconds)),
    };
  }
  const effort = formatEffort(row);
  const edit = (label, ...content) => button(content, {
    class: "cell-edit",
    "data-action": "edit-set",
    "aria-label": `Edit ${setName(row)} of ${exerciseName}: ${label}`,
    onClick: () => {
      ctx.state.log.editingSetId = row.id;
      return ctx.rerender();
    },
  });
  return {
    weightCell: h(
      "span",
      { class: "cell cell-weight cell-text", "data-cell": "weight" },
      edit(
        `weight ${parts.entered === null ? parts.text : `${parts.text}, entered ${parts.entered}`}`,
        h("span", { class: "cell-value" }, parts.text),
        parts.entered === null ? null : h("span", { class: "cell-note" }, `entered ${parts.entered}`),
      ),
    ),
    // The effort ("2 RIR", or an imported "RPE 8") on a small line under the reps, like the weight's "entered" note.
    repsCell: h(
      "span",
      { class: "cell cell-reps cell-text", "data-cell": "reps" },
      edit(
        effort === null ? `${row.reps} reps` : `${row.reps} reps, ${effort}`,
        h("span", { class: "cell-value" }, String(row.reps)),
        effort === null ? null : h("span", { class: "cell-note", "data-field": "effort" }, effort),
      ),
    ),
  };
}

// The form for changing a checked set, on a line of its own under the row. The weight
// field holds the number as it was entered, in the unit it was entered in (written after
// it, and noted when the app shows the other unit), so nothing is rounded by editing.
// Save changes the set in place (logger.editSet): it stays checked and keeps its time
// and timer. A refused value is shown here and changes nothing.
function setEditor(ctx, row, index, exerciseName) {
  const log = ctx.state.log;
  const weightText = String(row.weight);
  const repsText = String(row.reps);
  const weight = h("input", {
    type: "text", inputmode: "decimal", enterkeyhint: "next", autocomplete: "off", "data-field": "edit-weight",
    value: weightText, "data-saved": weightText, "aria-label": `Weight in ${row.unit}, ${setName(row)} of ${exerciseName}`,
  });
  const reps = h("input", {
    type: "text", inputmode: "numeric", enterkeyhint: "done", autocomplete: "off", "data-field": "edit-reps",
    value: repsText, "data-saved": repsText, "aria-label": `Reps, ${setName(row)} of ${exerciseName}`,
  });
  const error = h("p", { class: "error", role: "alert", hidden: true, "data-region": "edit-set-error" });
  // RIR, optional: one choice from 0 to 5+, or none. Tapping the chosen one again clears it. Saved with Save.
  let rir = row.rir ?? null;
  const rirButtons = RIR_CHOICES.map(([value, label]) => button(label, {
    class: "rir-choice",
    "data-action": "choose-rir",
    "data-rir": String(value),
    "aria-pressed": String(rir === value),
    "aria-label": `${label} reps in reserve`,
    onClick: () => {
      rir = rir === value ? null : value;
      for (const other of rirButtons) other.setAttribute("aria-pressed", String(other.dataset.rir === String(rir)));
    },
  }));
  const rirPicker = h(
    "div",
    { class: "rir-picker", role: "group", "aria-label": "Reps in reserve (optional)", "data-region": "rir-picker" },
    h("span", { class: "rir-label" }, "RIR"),
    ...rirButtons,
  );
  return h(
    "form",
    {
      class: "rest-editor set-editor",
      "data-region": "set-editor",
      "data-enter": `set-editor:${row.id}`,
      onSubmit: async (event) => {
        event.preventDefault();
        try {
          await ctx.services.logger.editSet(row.id, { weight: weight.value, reps: reps.value, rir: rir ?? "" });
          log.editingSetId = null;
          await ctx.rerender();
        } catch (caught) {
          showError(error, caught.message);
        }
      },
    },
    // The rows' own grid (set-grid): an empty first cell where the set number is, then the weight and
    // reps cells in the Weight and Reps columns (the unit after the weight, as in an unchecked row; the word "reps" in the
    // space to the right of the Reps column, which has no room for it inside the column).
    h(
      "div",
      { class: "edit-fields set-grid" },
      h("span", {}),
      h("span", { class: "cell cell-weight" }, weight, h("span", { class: "unit-suffix" }, row.unit)),
      h("span", { class: "cell cell-reps" }, reps),
      h("span", { class: "unit-suffix edit-reps-label" }, "reps"),
    ),
    row.unit === ctx.unit ? null : h("span", { class: "cell-note" }, `entered in ${row.unit}`),
    rirPicker,
    h(
      "div",
      { class: "edit-actions" },
      h("button", { type: "submit", class: "primary", "data-action": "save-set-edit" }, "Save"),
      button("Cancel", {
        "data-action": "cancel-set-edit",
        onClick: () => {
          log.editingSetId = null;
          return ctx.rerender();
        },
      }),
    ),
    error,
  );
}

// ---- reorder: move up / move down buttons on a line of their own, shown while "Reorder sets" is on ----

// After a move the row has a new place; focus goes to the same direction's button if it can still be used,
// else to the other one (a disabled button cannot hold focus).
function moveFocus(selectorFor, direction, newIndex, last) {
  const keep = direction === "up" ? newIndex > 0 : newIndex < last;
  return selectorFor(keep ? direction : direction === "up" ? "down" : "up");
}

const forId = (action, attribute, id) => `[data-action="${action}"][${attribute}="${CSS.escape(id)}"]`;

function moveLine(ctx, rows, index, exerciseName) {
  const row = rows[index];
  const direction = (name, label, arrow, to) => button(`${arrow} ${label}`, {
    class: "move-button",
    "data-action": `move-set-${name}`,
    "data-set-id": row.id,
    "aria-label": `Move ${setName(row)} of ${exerciseName} ${name}`,
    disabled: to < 0 || to >= rows.length,
    onClick: () => {
      ctx.state.focus = moveFocus((d) => forId(`move-set-${d}`, "data-set-id", row.id), name, to, rows.length - 1);
      return perform(ctx, () => ctx.services.logger.moveSet(row.id, name, rows[to].id));
    },
  });
  return h("div", { class: "move-line", "data-enter": `move:${row.id}` }, direction("up", "Up", "▲", index - 1), direction("down", "Down", "▼", index + 1));
}

function setRow(ctx, row, index, exerciseName, rows, reordering, active) {
  const { logger } = ctx.services;
  const logged = row.kind === "logged";
  // What changed since the last drawing, so that only that animates (see the motion block in
  // app.css). `seen` is null on the first drawing and after a tab switch: nothing animates then.
  const seen = ctx.state.log.seen;
  const was = seen === null ? undefined : seen.get(row.id);
  const added = seen !== null && was === undefined;
  const toggled = was !== undefined && was.kind !== row.kind;
  const phaseChanged = was !== undefined && was.phase !== row.phase;
  const planned = logged ? null : plannedCells(ctx, row, index, exerciseName);
  const cells = logged ? loggedCells(ctx, row, index, exerciseName) : planned;
  const toggle = button("✓", {
    class: "check-toggle",
    "data-action": "toggle-set",
    "data-set-id": row.id,
    "aria-pressed": String(logged),
    "aria-label": `${logged ? "Uncheck" : "Check"} ${setName(row)} of ${exerciseName}`,
    "data-anim": toggled ? (logged ? "check" : "uncheck") : null,
    onClick: () => perform(ctx, async () => {
      if (logged) await logger.uncheckSet(row.id);
      else await logger.checkSet(row.id, { reps: planned.reps.value, weight: planned.weight.value, unit: planned.unit }, { shownGhost: row.ghost });
    }),
  });
  if (toggled && logged) ctx.afterAttach(() => pulse(toggle));
  const line = restLine(ctx, row, index, exerciseName);
  if (line !== null && phaseChanged) line.dataset.anim = "phase";
  return h(
    "li",
    {
      class: "set-row", "data-flow": `set:${row.id}`, "data-set-id": row.id, "data-phase": row.phase, "data-kind": row.kind,
      "data-active": active ? "true" : null, onFocusin: (event) => { if (event.target.matches("label.cell input")) makeActive(ctx, event.target); },
      "data-warmup": row.isWarmup ? "true" : null, "data-anim": added ? "add" : toggled ? (logged ? "check" : "uncheck") : null,
    },
    h(
      "div",
      { class: "set-main set-grid" },
      numberButton(ctx, row, was !== undefined && was.isWarmup !== row.isWarmup),
      cells.weightCell,
      cells.repsCell,
      toggle,
      deleteButton(ctx, row, exerciseName, index),
    ),
    ctx.state.log.confirmDeleteSetId === row.id ? deleteConfirm(ctx, row) : null,
    logged && ctx.state.log.editingSetId === row.id ? setEditor(ctx, row, index, exerciseName) : null,
    line,
    reordering ? moveLine(ctx, rows, index, exerciseName) : null,
  );
}

// The column titles above an exercise's rows. They repeat what each field's own
// label says, so a screen reader skips them.
function setHead(exerciseId) {
  return h(
    "div",
    { class: "set-head set-grid", "data-flow": `head:${exerciseId}`, "aria-hidden": "true" },
    h("span", {}, "Set"),
    h("span", {}, "Weight"),
    h("span", {}, "Reps"),
    h("span", { class: "head-check" }, "Done"),
    h("span", {}),
  );
}

// The inline form behind Update Rest Timers: one default rest for the exercise.
function defaultRestEditor(ctx, block) {
  const log = ctx.state.log;
  const { input, preview } = restField(
    "default-rest", `Default rest for ${block.exerciseName} in digits: 300 means 3:00`, block.defaultRestSeconds,
  );
  const error = h("p", { class: "error", role: "alert", hidden: true, "data-region": "default-rest-error" });
  return h(
    "form",
    {
      class: "rest-editor",
      "data-region": "default-rest-editor",
      "data-enter": `default-rest-editor:${block.exerciseId}`,
      onSubmit: async (event) => {
        event.preventDefault();
        try {
          await ctx.services.logger.updateRestTimers(block.exerciseId, parseRestEntry(input.value));
          log.editingDefaultFor = null;
          await ctx.rerender();
        } catch (caught) {
          showError(error, caught.message);
        }
      },
    },
    h(
      "p",
      { class: "muted" },
      `Default rest for ${block.exerciseName}. It also applies to this exercise's unchecked sets in this workout. `
      + "Checked sets keep the rest they were logged with. Type the time as digits: 300 is 3:00.",
    ),
    input,
    preview,
    h("button", { type: "submit", class: "small primary", "data-action": "save-default-rest" }, "Save"),
    button("Cancel", {
      class: "small",
      "data-action": "cancel-default-rest",
      onClick: () => {
        log.editingDefaultFor = null;
        return ctx.rerender();
      },
    }),
    error,
  );
}

// Opens the exercise's 3D demo over the app and closes the menu under it; closing the demo puts focus on the three dots.
async function showDemo(ctx, root, exerciseId) {
  const log = ctx.state.log;
  const exercise = (await ctx.services.logger.readExercises()).find(({ id }) => id === exerciseId);
  log.menuExerciseId = null;
  await ctx.rerender();
  openDemo({ root, exercise, load: loadDemo3d, onClose: () => root.querySelector(`[data-action="exercise-menu"][data-exercise-id="${CSS.escape(exerciseId)}"]`)?.focus({ preventScroll: true }) });
}

// The exercise's name and its three-dot menu.
function blockHeader(ctx, block, blocks, position) {
  const log = ctx.state.log;
  const open = log.menuExerciseId === block.exerciseId;
  const toggle = button("⋮", {
    class: "menu-button",
    "data-action": "exercise-menu",
    "data-exercise-id": block.exerciseId,
    "aria-label": `Options for ${block.exerciseName}`,
    "aria-haspopup": "menu",
    "aria-expanded": String(open),
    onClick: () => {
      log.menuExerciseId = open ? null : block.exerciseId;
      log.menuFocusId = block.exerciseId;
      return ctx.rerender();
    },
  });
  // Not state.focus: this render would then clear a Move request made while it is still running.
  if (log.menuFocusId === block.exerciseId) {
    log.menuFocusId = null;
    ctx.afterAttach(() => toggle.focus());
  }
  const header = h(
    "div",
    {
      class: "entry-head",
      onKeydown: (event) => {
        if (event.key !== "Escape" || log.menuExerciseId !== block.exerciseId) return;
        event.preventDefault();
        Object.assign(log, { menuExerciseId: null, menuFocusId: block.exerciseId });
        ctx.rerender();
      },
    },
    exerciseHeading(block.exerciseName, block.markCustom),
    // Only while there is no note: once there is one, the note itself is tapped.
    block.note === undefined ? button(svgIcon("pencil", { size: 16 }), {
      class: "note-button",
      "data-action": "write-note",
      "data-exercise-id": block.exerciseId,
      "aria-label": `Add a note to ${block.exerciseName}`,
      // In the tap itself, with no redraw: iOS raises the keyboard only for a focus asked for during the tap.
      onClick: (event) => {
        const field = event.currentTarget.closest(".entry").querySelector(".note-grow");
        event.currentTarget.hidden = true;
        field.hidden = false;
        field.querySelector("textarea").focus();
      },
    }) : null,
    toggle,
  );
  if (open) {
    const moveExercise = (name, to) => button(`Move ${name}`, {
      class: "menu-item",
      role: "menuitem",
      "data-action": `move-exercise-${name}`,
      "data-exercise-id": block.exerciseId,
      "aria-label": `Move ${block.exerciseName} ${name}`,
      disabled: to < 0 || to >= blocks.length,
      onClick: () => {
        ctx.state.focus = moveFocus((d) => forId(`move-exercise-${d}`, "data-exercise-id", block.exerciseId), name, to, blocks.length - 1);
        return perform(ctx, () => ctx.services.logger.moveExercise(block.exerciseId, name, blocks[to].exerciseId));
      },
    });
    const reordering = log.reorderExerciseId === block.exerciseId;
    const menu = h(
      "div",
      { class: "menu", role: "menu", "data-enter": `menu:${block.exerciseId}` },
      hasDemo(block.exerciseId) ? button("How to do it", {
        class: "menu-item",
        role: "menuitem",
        "data-action": "show-demo",
        "data-exercise-id": block.exerciseId,
        "aria-label": `How to do ${block.exerciseName}`,
        onClick: (event) => showDemo(ctx, event.currentTarget.closest("#view").parentElement, block.exerciseId),
      }) : null,
      moveExercise("up", position - 1),
      moveExercise("down", position + 1),
      button("Reorder sets", {
        class: "menu-item",
        role: "menuitem",
        "data-action": "reorder-sets",
        "data-exercise-id": block.exerciseId,
        "aria-label": `Reorder sets of ${block.exerciseName}`,
        "aria-pressed": String(reordering),
        onClick: () => {
          log.menuExerciseId = null;
          log.reorderExerciseId = reordering ? null : block.exerciseId;
          return ctx.rerender();
        },
      }),
      button("Update Rest Timers", {
        class: "small",
        role: "menuitem",
        "data-action": "update-rest-timers",
        "data-exercise-id": block.exerciseId,
        onClick: () => {
          log.menuExerciseId = null;
          log.editingDefaultFor = block.exerciseId;
          return ctx.rerender();
        },
      }),
      button("Delete exercise", {
        class: "menu-item menu-danger",
        role: "menuitem",
        "data-action": "delete-exercise",
        "data-exercise-id": block.exerciseId,
        "aria-label": `Delete ${block.exerciseName} and its sets`,
        onClick: () => {
          log.menuExerciseId = null;
          // Nothing checked means nothing logged is lost (an exercise added by mistake): it goes at once. Otherwise ask.
          if (block.note === undefined && !block.rows.some((row) => row.kind === "logged")) return perform(ctx, () => ctx.services.logger.removeExercise(block.exerciseId));
          log.confirmDeleteExerciseId = block.exerciseId;
          ctx.state.focus = forId("keep-exercise", "data-exercise-id", block.exerciseId); // which also scrolls the question into sight
          return ctx.rerender();
        },
      }),
    );
    // A tap anywhere else closes it, and does nothing else.
    const guard = h("div", {
      class: "menu-guard", "aria-hidden": "true",
      onClick: () => {
        Object.assign(log, { menuExerciseId: null, menuFocusId: block.exerciseId });
        return ctx.rerender();
      },
    });
    header.append(guard, menu);
    ctx.afterAttach(() => { if (menu.dataset.anim === "in") menu.scrollIntoView({ block: "nearest" }); }); // low on the screen it would open under the tab bar
  }
  return header;
}

// Delete exercise, when checked sets would go: the question under the exercise's name, worded with how many.
function exerciseDeleteConfirm(ctx, block) {
  const log = ctx.state.log;
  const checked = block.rows.filter((row) => row.kind === "logged").length;
  const sets = block.rows.length === 0 ? "" : ` and its ${formatCount(block.rows.length, "set")}${checked > 0 && checked < block.rows.length ? ` (${checked} checked)` : ""}`;
  return h(
    "div",
    { class: "delete-confirm", role: "alertdialog", "aria-label": "Confirm delete exercise", "data-enter": `delete-exercise:${block.exerciseId}` },
    h("span", {}, `Delete ${block.exerciseName}${sets}${block.note === undefined ? "" : " and its note"}?`),
    button("Delete exercise", {
      class: "danger small",
      "data-action": "confirm-delete-exercise",
      "data-exercise-id": block.exerciseId,
      onClick: () => perform(ctx, async () => {
        log.confirmDeleteExerciseId = null;
        await ctx.services.logger.removeExercise(block.exerciseId);
      }),
    }),
    button("Keep", {
      class: "small",
      "data-action": "keep-exercise",
      "data-exercise-id": block.exerciseId,
      onClick: () => {
        log.confirmDeleteExerciseId = null;
        ctx.state.focus = forId("exercise-menu", "data-exercise-id", block.exerciseId);
        return ctx.rerender();
      },
    }),
  );
}

// The line above the rows while their order is being changed.
function reorderBar(ctx, block) {
  return h(
    "div",
    { class: "reorder-bar", "data-enter": `reorder:${block.exerciseId}` },
    h("span", {}, "Reordering sets"),
    button("Done", {
      "data-action": "done-reordering",
      "aria-label": `Done reordering sets of ${block.exerciseName}`,
      onClick: () => {
        ctx.state.log.reorderExerciseId = null;
        return ctx.rerender();
      },
    }),
  );
}

// One block per exercise: its header row, its rows and an Add set button (which shows no timer).
export function exerciseBlocks(ctx, blocks, lastExerciseId = null) {
  const active = activeSetId(ctx, blocks, lastExerciseId);
  const element = h(
    "div",
    { class: "entries", "data-region": "exercise-blocks" },
    blocks.map((block, position) => h(
      "div",
      { class: "entry", "data-flow": `entry:${block.exerciseId}`, "data-exercise-id": block.exerciseId },
      blockHeader(ctx, block, blocks, position),
      noteField(ctx, block.note ?? "", (text) => ctx.services.logger.setExerciseNote(block.exerciseId, text), {
        hidden: block.note === undefined, "data-field": "exercise-note", "data-exercise-id": block.exerciseId,
        "aria-label": `Note on ${block.exerciseName}`, placeholder: "Note",
      }),
      block.lastNote === undefined ? null
        : h("p", { class: "muted last-note", "data-region": "last-note" }, `Last note, ${formatDateTime(block.lastNote.at)}: ${block.lastNote.text}`),
      ctx.state.log.confirmDeleteExerciseId === block.exerciseId ? exerciseDeleteConfirm(ctx, block) : null,
      ctx.state.log.editingDefaultFor === block.exerciseId ? defaultRestEditor(ctx, block) : null,
      ctx.state.log.reorderExerciseId === block.exerciseId ? reorderBar(ctx, block) : null,
      setHead(block.exerciseId),
      h("ol", { class: "sets" }, block.rows.map((row, index) => setRow(
        ctx, row, index, block.exerciseName, block.rows, ctx.state.log.reorderExerciseId === block.exerciseId, row.id === active,
      ))),
      button("Add set", {
        class: "small",
        "data-action": "add-set",
        "data-flow": `add:${block.exerciseId}`,
        "data-exercise-id": block.exerciseId,
        onClick: () => perform(ctx, () => ctx.services.logger.addSet(block.exerciseId)),
      }),
    )),
  );
  // Remembered for the next drawing, which animates only what differs from this one.
  ctx.state.log.seen = new Map(blocks.flatMap((block) => block.rows.map((row) => [row.id, { kind: row.kind, phase: row.phase, isWarmup: row.isWarmup }])));
  return element;
}

// ---- the ticker ----

export function stopTicker(ctx) {
  if (typeof ctx.state.log.stopTicker === "function") ctx.state.log.stopTicker();
}

// A timer that ran out: the set's row becomes "done" and its rest line shows 0:00 with no pie,
// exactly what restLine draws for a done set, without touching any other element (so a field
// being typed in keeps its text, cursor and focus). Returns false when there is no such row.
// A rest line that is open for editing is left alone (its text is the user's); the next
// drawing, which the editor's Save or Cancel causes, shows the set as done.
function settleExpired(ctx, container, setId) {
  const row = [...container.querySelectorAll("li.set-row")].find((el) => el.dataset.setId === setId);
  if (row === undefined) return false;
  const line = row.querySelector(".rest-line");
  if (line === null || line.classList.contains("editing")) return line !== null;
  const icon = newIcon();
  paintIcon(icon, "done", 0);
  line.replaceChildren(h("span", { class: "rest-time", "data-region": "rest-time" }, "0:00"), icon);
  line.dataset.anim = "phase";
  row.dataset.phase = "done";
  const seen = ctx.state.log.seen;
  if (seen !== null && seen.has(setId)) seen.set(setId, { ...seen.get(setId), phase: "done" });
  return true;
}

// Keeps the running timer's line current. Each tick reads the clock and computes
// the remaining time from the timer's absolute end; it also runs when the page
// becomes visible again, so a timer that ran out in the background shows as
// done at once. When the time is up the view is redrawn (the row becomes done).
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
    const time = element.querySelector("button.rest-time");
    if (time !== null) time.textContent = formatRest(remainingSeconds(timer, at));
    const fraction = fractionRemaining(timer, at);
    paintIcon(element.querySelector(".rest-icon"), "resting", fraction);
    const bar = element.querySelector(".rest-bar");
    if (bar !== null) bar.value = fraction;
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
