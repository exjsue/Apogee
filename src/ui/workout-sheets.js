// What opens from the bottom of the New tab: an exercise's menu, RIR, the rest after each set, the rest that is running,
// and putting sets or exercises in order. Each builds its rows and passes the choice to the logger.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { openSheet, sheetGroup, sheetRow, sheetButton } from "./action-sheet.js";
import { play, hold, letGo, MS, SHEET } from "./motion.js";
import { formatCount, RIR_CHOICES } from "../domain/format.js";
import { formatRest, isRunning, remainingSeconds, MAX_REST_SECONDS } from "../domain/rest-timer.js";
import { hasDemo } from "../domain/exercise-demos.js";
import { openDemo } from "./demo-view.js";
import { loadDemo3d } from "./demo-3d.js";

const REST_STEP = 15;
const REST_CHOICES = [60, 90, 120, 180];
const MINUS = "\u2212";
const restText = (seconds) => (seconds === 0 ? "Off" : formatRest(seconds));

// Runs a change, then draws; a failure becomes the message at the top of the view.
async function act(ctx, action) {
  const { log } = ctx.state;
  try {
    await action();
  } catch (error) {
    log.error = error.message;
  }
  await ctx.rerender();
}

// ---- an exercise's menu ----

// removeExercise(block) deletes it and offers Undo.
export function openExerciseMenu(ctx, root, block, blocks, { removeExercise }) {
  const { exerciseId: id, exerciseName: name } = block;
  const about = { "data-exercise-id": id };
  const sheet = openSheet({
    root, region: "exercise-menu", title: name,
    content: [
      sheetGroup(
        hasDemo(id) ? sheetRow("play", "How to do it", { "data-action": "show-demo", ...about, onClick: async () => {
          const exercise = (await ctx.services.logger.readExercises()).find((candidate) => candidate.id === id);
          sheet.close();
          openDemo({ root, exercise, load: loadDemo3d, onClose: () => root.querySelector(`[data-action="exercise-menu"][data-exercise-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }) });
        } }) : null,
        sheetRow("note", block.note === undefined ? "Add note" : "Edit note", { "data-action": "write-note", ...about, onClick: () => {
          // In the tap itself, with no redraw: iOS raises the keyboard only for a focus asked for during the tap.
          sheet.close({ focus: false });
          const field = root.querySelector(`.entry[data-exercise-id="${CSS.escape(id)}"] .note-grow`);
          field.hidden = false;
          const input = field.querySelector("textarea");
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        } }),
        sheetRow("timer", "Rest timer", { "data-action": "update-rest-timers", ...about, value: restText(block.defaultRestSeconds), onClick: () => openDefaultRest(ctx, root, block) }),
      ),
      block.rows.length > 1 || blocks.length > 1 ? sheetGroup(
        block.rows.length > 1 ? sheetRow("sort", "Reorder sets", { "data-action": "reorder-sets", ...about, onClick: () => openSetOrder(ctx, root, block) }) : null,
        blocks.length > 1 ? sheetRow("sort", "Reorder exercises", { "data-action": "reorder-exercises", ...about, onClick: () => openExerciseOrder(ctx, root, blocks, id) }) : null,
      ) : null,
      sheetGroup(sheetRow("trash", "Delete exercise", { class: "sheet-row--danger", "data-action": "delete-exercise", ...about, onClick: () => {
        // With nothing checked and no note, nothing that was logged goes: at once (Undo is offered either way).
        if (block.note === undefined && !block.rows.some((row) => row.kind === "logged")) {
          sheet.close();
          removeExercise(block);
        } else askDelete(ctx, root, block, removeExercise);
      } })),
    ],
  });
}

function askDelete(ctx, root, block, removeExercise) {
  const { exerciseId: id, exerciseName: name, rows } = block;
  const checked = rows.filter((row) => row.kind === "logged").length;
  const sets = rows.length === 0 ? "" : ` and its ${formatCount(rows.length, "set")}${checked > 0 && checked < rows.length ? ` (${checked} checked)` : ""}`;
  const sheet = openSheet({
    root, region: "confirm-delete-exercise", title: "Delete exercise?", focus: '[data-action="keep-exercise"]',
    content: [
      h("p", {}, `Delete ${name}${sets}${block.note === undefined ? "" : " and its note"}?`),
      sheetButton("Delete exercise", { class: "sheet-button--danger", "data-action": "confirm-delete-exercise", "data-exercise-id": id, onClick: () => {
        sheet.close();
        removeExercise(block);
      } }),
      sheetButton("Keep", { "data-action": "keep-exercise", "data-exercise-id": id, onClick: () => sheet.close() }),
    ],
  });
}

// ---- the rest ----

const dial = (value, onStep) => {
  const time = h("strong", { class: "rest-dial-time", "data-region": "rest-dial", "aria-live": "polite" }, value);
  const step = (by, label, name) => button(label, { "data-action": name, "aria-label": `${REST_STEP} seconds ${by > 0 ? "more" : "less"}`, onClick: () => onStep(by) });
  return { time, element: h("div", { class: "rest-dial" }, step(-REST_STEP, `${MINUS}${REST_STEP}`, "rest-less"), time, step(REST_STEP, `+${REST_STEP}`, "rest-more")) };
};

// The rest after each set of an exercise, saved as it is changed. It is also given to its unchecked sets.
function openDefaultRest(ctx, root, block) {
  let seconds = block.defaultRestSeconds;
  let saving = Promise.resolve();
  let changed = false;
  const show = () => {
    time.textContent = restText(seconds);
    for (const choice of choices) choice.setAttribute("aria-pressed", String(Number(choice.dataset.seconds) === seconds));
  };
  const choose = (next) => {
    const wanted = Math.max(0, Math.min(MAX_REST_SECONDS, next));
    if (wanted === seconds) return;
    seconds = wanted;
    changed = true;
    show();
    saving = saving.then(() => (wanted === seconds ? ctx.services.logger.updateRestTimers(block.exerciseId, wanted) : null))
      .catch((error) => { ctx.state.log.error = error.message; });
  };
  const { time, element } = dial("", (by) => choose(seconds + by));
  const choices = REST_CHOICES.map((value) => button(formatRest(value), { class: "sheet-choice", "data-action": "rest-choice", "data-seconds": String(value), onClick: () => choose(value) }));
  const sheet = openSheet({
    root, region: "default-rest", title: "Rest after each set", onClose: () => { if (changed) act(ctx, () => saving); },
    content: [
      element,
      h("div", { class: "sheet-choices sheet-choices--rest" }, choices),
      h("p", { class: "sheet-note" }, `For ${block.exerciseName}, from the next set you check.`),
      sheetButton("No rest timer", { "data-action": "rest-off", onClick: () => { choose(0); sheet.close(); } }),
    ],
  });
  show();
}

// The rest that is running after a set: longer, shorter, or skipped. It closes by itself when the rest is over.
export function openRunningRest(ctx, root, row) {
  const { log } = ctx.state;
  const running = () => (log.timer?.setId === row.id && isRunning(log.timer, Date.now()) ? log.timer : null);
  if (running() === null) return;
  let saving = Promise.resolve();
  const change = (by) => {
    saving = saving.then(() => {
      const timer = running();
      if (timer === null) return null;
      const now = (timer.endsAt - timer.startedAt) / 1000;
      return act(ctx, () => ctx.services.logger.setRest(row.id, Math.max(0, Math.min(MAX_REST_SECONDS, now + by)))).then(show);
    });
  };
  const show = () => {
    const timer = running();
    if (timer === null) sheet.close();
    else time.textContent = formatRest(remainingSeconds(timer, Date.now()));
  };
  const { time, element } = dial(formatRest(remainingSeconds(running(), Date.now())), change);
  time.removeAttribute("aria-live"); // it changes every second
  const win = root.ownerDocument.defaultView;
  const ticking = win.setInterval(() => (root.isConnected ? show() : win.clearInterval(ticking)), 250);
  const sheet = openSheet({
    root, region: "running-rest", title: "Rest", onClose: () => win.clearInterval(ticking),
    content: [
      element,
      sheetButton("Skip rest", { "data-action": "rest-skip", onClick: () => {
        const timer = running();
        sheet.close();
        // The set keeps the rest that was really taken.
        if (timer !== null) act(ctx, () => ctx.services.logger.setRest(row.id, Math.floor((Date.now() - timer.startedAt) / 1000)));
      } }),
    ],
  });
}

// ---- RIR ----

export function openRir(ctx, root, row) {
  const save = (value) => {
    act(ctx, () => ctx.services.logger.editSet(row.id, { rir: value }));
    root.ownerDocument.defaultView.setTimeout(() => sheet.close(), 140); // the choice is seen first
  };
  const choices = RIR_CHOICES.map(([value, label]) => button(label, {
    class: "sheet-choice", "data-action": "choose-rir", "data-rir": String(value), "aria-pressed": String(row.rir === value), "aria-label": `${label} reps in reserve`,
    onClick: () => {
      for (const other of choices) other.setAttribute("aria-pressed", String(other.dataset.rir === String(value)));
      save(value);
    },
  }));
  const sheet = openSheet({
    root, region: "rir-picker", title: "Reps in reserve",
    content: [
      h("p", {}, "How many more reps could you have done?"),
      h("div", { class: "sheet-choices sheet-choices--rir" }, choices),
      h("div", { class: "sheet-ends", "aria-hidden": "true" }, h("span", {}, "Nothing left"), h("span", {}, "Easy")),
      row.rir === undefined ? null : sheetButton("Clear", { "data-action": "clear-rir", onClick: () => {
        for (const choice of choices) choice.setAttribute("aria-pressed", "false");
        save("");
      } }),
    ],
  });
}

// ---- putting things in order ----

function openSetOrder(ctx, root, block) {
  openOrder(ctx, root, {
    region: "set-order", title: "Reorder sets", what: "set", attribute: "data-set-id",
    items: block.rows.map((row) => ({ id: row.id, label: row.orderLabel, name: `${row.name.toLowerCase()} of ${block.exerciseName}` })),
    save: (ids) => ctx.services.logger.reorderSets(block.exerciseId, ids),
  });
}

function openExerciseOrder(ctx, root, blocks) {
  openOrder(ctx, root, {
    region: "exercise-order", title: "Reorder exercises", what: "exercise", attribute: "data-exercise-id",
    items: blocks.map((block) => ({ id: block.exerciseId, label: block.exerciseName, name: block.exerciseName })),
    save: (ids) => ctx.services.logger.reorderExercises(ids),
  });
}

// Rows that are dragged into place. The page behind follows each drop. Up and Down move a row with the keyboard, and for a
// screen reader every row also has a Move up and a Move down button.
function openOrder(ctx, root, { region, title, what, attribute, items, save }) {
  const list = h("div", { class: "sheet-group sheet-order" });
  const rowsNow = () => [...list.children];
  let saving = Promise.resolve();
  const moveTo = (row, to) => {
    const rows = rowsNow();
    const from = rows.indexOf(row);
    if (to < 0 || to >= rows.length || to === from) return false;
    if (to > from) rows[to].after(row);
    else rows[to].before(row);
    markEnds();
    const ids = rowsNow().map((one) => one.dataset.id);
    saving = saving.then(() => act(ctx, () => save(ids)));
    return true;
  };
  const markEnds = () => rowsNow().forEach((row, i, { length }) => {
    row.querySelector(`[data-action="move-${what}-up"]`).disabled = i === 0;
    row.querySelector(`[data-action="move-${what}-down"]`).disabled = i === length - 1;
  });
  // By one place, without a finger: both rows slide.
  const step = (row, by) => {
    const rows = rowsNow();
    const other = rows[rows.indexOf(row) + by];
    if (!moveTo(row, rows.indexOf(row) + by)) return;
    play(row, { transform: [`translateY(${-by * row.offsetHeight}px)`, "none"] }, MS.move, SHEET);
    play(other, { transform: [`translateY(${by * row.offsetHeight}px)`, "none"] }, MS.move, SHEET);
  };
  for (const { id, label, name } of items) {
    const move = (way, by) => button(`Move ${way}`, { class: "visually-hidden", tabindex: "-1", "data-action": `move-${what}-${way}`, [attribute]: id, "aria-label": `Move ${name} ${way}`, onClick: (event) => {
      step(row, by);
      // At the end this button is off: a screen reader goes on from the other one.
      if (event.currentTarget.disabled) row.querySelector(`[data-action="move-${what}-${way === "up" ? "down" : "up"}"]`).focus();
    } });
    const row = h("div", { class: "sheet-row sheet-drag", tabindex: "0", role: "group", "data-id": id, "aria-label": `${label}. The up and down arrow keys move it.`, onKeydown: (event) => {
      const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (by === undefined) return;
      event.preventDefault();
      step(row, by);
      row.focus();
    } }, svgIcon("grip", { size: 22 }), h("span", {}, label), move("up", -1), move("down", 1));
    dragRow(row, list, moveTo);
    list.append(row);
  }
  markEnds();
  const sheet = openSheet({ root, region, title, content: [list, sheetButton("Done", { class: "sheet-button--main", "data-action": "done-reordering", onClick: () => sheet.close() })] });
}

// The row follows the finger; the ones it passes make room for it.
function dragRow(row, list, moveTo) {
  let held = null;
  const moveAside = (other, y) => {
    const was = held.aside.get(other) ?? 0;
    if (was === y) return;
    held.aside.set(other, y);
    hold(other, { transform: `translateY(${y}px)` });
    play(other, { transform: [`translateY(${was}px)`, `translateY(${y}px)`] }, MS.move, SHEET);
  };
  row.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button > 0 || held !== null) return;
    event.preventDefault();
    const rows = [...list.children];
    held = { id: event.pointerId, y0: event.clientY, y: 0, rows, from: rows.indexOf(row), to: rows.indexOf(row), aside: new Map() };
    try { row.setPointerCapture(event.pointerId); } catch { /* a synthetic test pointer cannot be captured */ }
    row.classList.add("is-held");
  });
  row.addEventListener("pointermove", (event) => {
    if (held === null || event.pointerId !== held.id) return;
    const { rows, from } = held;
    const size = row.offsetHeight;
    held.y = Math.max(-from * size, Math.min((rows.length - 1 - from) * size, event.clientY - held.y0));
    held.to = from + Math.round(held.y / size);
    hold(row, { transform: `translateY(${held.y}px)` });
    rows.forEach((other, i) => {
      if (other !== row) moveAside(other, i > from && i <= held.to ? -size : i < from && i >= held.to ? size : 0);
    });
  });
  const release = (event) => {
    if (held === null || event.pointerId !== held.id) return;
    const { rows, from, y } = held;
    const to = event.type === "pointerup" ? held.to : from;
    held = null;
    for (const one of rows) letGo(one);
    moveTo(row, to);
    const landing = play(row, { transform: [`translateY(${y - (to - from) * row.offsetHeight}px)`, "none"] }, MS.move, SHEET);
    if (landing === null) row.classList.remove("is-held");
    else landing.onfinish = landing.oncancel = () => row.classList.remove("is-held");
  };
  row.addEventListener("pointerup", release);
  row.addEventListener("pointercancel", release);
}
