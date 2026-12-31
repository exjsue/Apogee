// What opens from the bottom of the New tab: an exercise's menu, RIR, the rest after each set, the rest that is running,
// and putting sets or exercises in order. Each builds its rows and passes the choice to the logger.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { openSheet, sheetGroup, sheetRow, sheetButton } from "./action-sheet.js";
import { making, play, hold, letGo, stopMotion, isStill, MS, OUT, SHEET } from "./motion.js";
import { showToast } from "./toast.js";
import { formatCount, formatWeek, RIR_CHOICES } from "../domain/format.js";
import { isTimedRow } from "../domain/workout-plan.js";
import { supersetUnits } from "../domain/superset.js";
import { formatRest, isRunning, remainingSeconds, MAX_REST_SECONDS } from "../domain/rest-timer.js";
import { hasDemo } from "../domain/exercise-demos.js";
import { openExercise } from "./exercise-sheet.js";
import { openRankPage } from "./exercise-rank.js";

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
  const joined = block.superset !== undefined;
  const unchecked = block.rows.filter((row) => row.kind !== "logged");
  const timed = unchecked.length > 0 && isTimedRow(unchecked.at(-1));
  const sheet = openSheet({
    root, region: "exercise-menu", title: name,
    content: [
      sheetGroup(
        hasDemo(id) ? sheetRow("play", "How to do it", { "data-action": "show-demo", ...about, onClick: async () => {
          const exercise = (await ctx.services.logger.readExercises()).find((candidate) => candidate.id === id);
          sheet.close();
          openExercise({ root, exercise, history: () => ctx.services.logger.getExerciseHistory(), openRank: openRankPage(ctx), onClose: () => root.querySelector(`[data-action="exercise-menu"][data-exercise-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }) });
        } }) : null,
        sheetRow("note", block.note === undefined ? "Add note" : "Edit note", { "data-action": "write-note", ...about, onClick: () => {
          // In the tap itself, with no redraw: iOS raises the keyboard only for a focus asked for during the tap.
          sheet.close({ focus: false });
          const field = root.querySelector(`.entry[data-exercise-id="${CSS.escape(id)}"] .note-grow`);
          making(field, () => { field.hidden = false; });
          const input = field.querySelector("textarea");
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        } }),
        // In a superset the rest is the round's, and the card's button adds a set to every exercise of it.
        joined ? sheetRow("plus", "Add set", { "data-action": "add-one-set", ...about, onClick: () => {
          sheet.close();
          act(ctx, () => ctx.services.logger.addSet(id));
        } }) : sheetRow("timer", "Rest timer", { "data-action": "update-rest-timers", ...about, value: restText(block.defaultRestSeconds), onClick: () => openDefaultRest(ctx, root, block) }),
        // For the sets still to do; the next workout goes on the same way.
        unchecked.length === 0 ? null : sheetRow(timed ? "lines" : "clock", timed ? "Log reps instead of time" : "Log time instead of reps", {
          "data-action": "switch-timed", ...about, onClick: () => {
            sheet.close();
            act(ctx, () => ctx.services.logger.setTimed(id, !timed));
          },
        }),
      ),
      sheetGroup(
        joined ? sheetRow("split", "Take out of superset", { "data-action": "leave-superset", ...about, onClick: () => {
          sheet.close();
          const others = membersOf(blocks, block.superset).filter((other) => other !== id);
          changeSuperset(ctx, root, `${name} taken out`, () => ctx.services.logger.setSuperset(others, { group: block.superset }));
        } }) : sheetRow("link", "Make superset", { "data-action": "make-superset", ...about, onClick: () => openJoin(ctx, root, blocks, { picked: [id] }) }),
        block.rows.length > 1 ? sheetRow("sort", "Reorder sets", { "data-action": "reorder-sets", ...about, onClick: () => openSetOrder(ctx, root, block) }) : null,
        unitsOf(blocks).length > 1 ? sheetRow("sort", "Reorder exercises", { "data-action": "reorder-exercises", ...about, onClick: () => openExerciseOrder(ctx, root, blocks) }) : null,
      ),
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

// ---- supersets ----

const unitsOf = (blocks) => supersetUnits(blocks, (block) => block.superset);
const membersOf = (blocks, group) => blocks.filter((block) => block.superset === group).map((block) => block.exerciseId);

// Runs `change` (a logger.setSuperset), draws, brings a superset that is out of sight into it, and offers Undo.
async function changeSuperset(ctx, root, text, change) {
  let undo = null;
  ctx.state.log.activeSetId = null; // its next set is the round's, not one typed in earlier
  await act(ctx, async () => { undo = await change(); });
  const now = undo === null || undo.now === null ? null : root.querySelector(`.superset[data-superset="${CSS.escape(undo.now)}"]`);
  if (now !== null && ctx.state.tab === "log") {
    const win = root.ownerDocument.defaultView;
    const { top } = now.getBoundingClientRect();
    const high = root.querySelector(".workout-bar").getBoundingClientRect().bottom + 14;
    if (top < high || top > win.innerHeight / 2) win.scrollBy({ top: top - high, behavior: isStill(root) ? "auto" : "smooth" });
  }
  offerSupersetUndo(ctx, root, text, undo);
}
// The picker adds an exercise and joins it in one tap. The page goes to it at once, behind the sheet that is leaving: the
// name that flies into its card needs a place that stays where it is.
export function showJoined(ctx, root, { exerciseId, text, undo }) {
  const entry = root.querySelector(`.superset > .entry[data-exercise-id="${CSS.escape(exerciseId)}"]`);
  if (entry !== null) {
    const win = root.ownerDocument.defaultView;
    const { top, bottom } = entry.getBoundingClientRect();
    const high = root.querySelector(".workout-bar").getBoundingClientRect().bottom + entry.parentElement.querySelector(".superset-head").offsetHeight + 14;
    if (top < high || bottom > win.innerHeight - 140) win.scrollBy(0, top - high); // the tabs and the message are under it
  }
  offerSupersetUndo(ctx, root, text, undo);
}
function offerSupersetUndo(ctx, root, text, undo) {
  if (undo === null || !root.isConnected || ctx.state.tab !== "log") return;
  showToast(root, text, { undo: () => act(ctx, () => ctx.services.logger.undoSuperset(undo)) });
}

export function openSupersetMenu(ctx, root, group, blocks) {
  const members = blocks.filter((block) => block.superset === group);
  const about = { "data-superset": group };
  const sheet = openSheet({
    root, region: "superset-menu", title: "Superset",
    content: [
      sheetGroup(
        sheetRow("link", "Choose exercises", { "data-action": "edit-superset", ...about, value: String(members.length), onClick: () => openJoin(ctx, root, blocks, { group, picked: membersOf(blocks, group) }) }),
        sheetRow("timer", "Rest after each round", { "data-action": "superset-rest", ...about, value: restText(members[0].roundRest), onClick: () => openRestChoice(ctx, root, {
          region: "round-rest", title: "Rest after each round", note: "From the next round you finish.", seconds: members[0].roundRest,
          save: (seconds) => ctx.services.logger.setRoundRest(group, seconds),
        }) }),
      ),
      sheetGroup(
        sheetRow("sort", "Change their order", { "data-action": "reorder-superset", ...about, onClick: () => openSupersetOrder(ctx, root, blocks, group) }),
        unitsOf(blocks).length > 1 ? sheetRow("sort", "Reorder exercises", { "data-action": "reorder-exercises", ...about, onClick: () => openExerciseOrder(ctx, root, blocks) }) : null,
      ),
      sheetGroup(sheetRow("split", "Split up superset", { "data-action": "split-superset", ...about, onClick: () => {
        sheet.close();
        changeSuperset(ctx, root, "Superset split up", () => ctx.services.logger.setSuperset([], { group }));
      } })),
    ],
  });
}

// Which exercises are in it: a new superset (group null), or one that is there.
function openJoin(ctx, root, blocks, { group = null, picked }) {
  const chosen = new Set(picked);
  const row = ({ exerciseId: id, exerciseName: name, superset }) => button([
    h("span", { class: "sheet-check" }, svgIcon("check", { size: 16, class: "icon--bold" })),
    h("span", {}, name),
    superset !== undefined && superset !== group ? h("span", { class: "sheet-value" }, "In another") : null,
  ], {
    class: "sheet-row", role: "checkbox", "aria-checked": String(chosen.has(id)), "data-action": "choose-member", "data-exercise-id": id,
    onClick: ({ currentTarget }) => {
      if (!chosen.delete(id)) chosen.add(id);
      currentTarget.setAttribute("aria-checked", String(chosen.has(id)));
      play(currentTarget.querySelector(".sheet-check"), { transform: ["scale(0.8)", "scale(1.12)", "none"] }, 260, OUT);
      show();
    },
  });
  const save = sheetButton("", { class: "sheet-button--main", "data-action": "save-superset", onClick: () => {
    const ids = blocks.map((block) => block.exerciseId).filter((id) => chosen.has(id));
    sheet.close();
    const text = group === null ? "Superset made" : ids.length < 2 ? "Superset split up" : "Superset changed";
    changeSuperset(ctx, root, text, () => ctx.services.logger.setSuperset(ids, { group }));
  } });
  const show = () => {
    const few = chosen.size < 2;
    save.disabled = group === null && few;
    save.textContent = group !== null ? (few ? "Split up superset" : "Save") : few ? "Choose at least two" : `Join ${chosen.size} exercises`;
  };
  show();
  const sheet = openSheet({
    root, region: "superset-members", title: group === null ? "Make superset" : "Exercises in this superset",
    content: [
      h("p", {}, "One set of each back to back, then rest."),
      sheetGroup(...blocks.map(row)),
      sheetGroup(sheetRow("plus", "Add another exercise", { "data-action": "add-member", onClick: () => {
        sheet.close({ focus: false });
        Object.assign(ctx.state.log, { pickerOpen: true, pickerEntering: true, joining: { group, ids: [...chosen] } }); // the picker's next exercise joins them
        ctx.askPickerFocus('[data-field="search"]');
        ctx.rerender();
      } })),
      save,
    ],
  });
}

// ---- the streak's weeks off ----

export const streakText = (current) => (current === 0 ? "No streak yet" : `${current}-week streak`);

const WEEKS_SHOWN = 8;

// Every week that missed its goal, newest first; a tap marks it off, or not, and saves at once. The streak at the top
// follows, and so does the page behind.
export async function openWeeksOff(ctx, root) {
  const { logger } = ctx.services;
  const { streak, unmet } = await logger.getMonth();
  if (!root.isConnected || ctx.state.tab !== "log") return;
  const count = h("p", { class: "streak-count", role: "status", "data-region": "weeks-off-streak" }, streakText(streak.current));
  const failed = h("p", { class: "error", role: "alert", hidden: true });
  const row = ({ week, done, goal, off, current }) => button([
    h("span", { class: "sheet-check" }, svgIcon("check", { size: 16, class: "icon--bold" })),
    h("span", {}, current ? "This week" : formatWeek(week)),
    h("span", { class: "sheet-value" }, `${done} of ${goal} days`),
  ], {
    class: "sheet-row", role: "checkbox", "aria-checked": String(off), "data-action": "toggle-week-off", "data-week": week,
    onClick: async ({ currentTarget }) => {
      const next = currentTarget.getAttribute("aria-checked") !== "true";
      currentTarget.setAttribute("aria-checked", String(next));
      play(currentTarget.querySelector(".sheet-check"), { transform: ["scale(0.8)", "scale(1.12)", "none"] }, 260, OUT);
      failed.hidden = true;
      try {
        await logger.setWeekOff(week, next);
        count.textContent = streakText((await logger.getMonth()).streak.current);
      } catch (error) {
        currentTarget.setAttribute("aria-checked", String(!next));
        failed.textContent = error.message;
        failed.hidden = false;
      }
      await ctx.rerender();
    },
  });
  const rows = unmet.map(row);
  const more = sheetRow("chevron", "Show earlier weeks", { "data-action": "more-weeks", onClick: () => {
    const next = rows.filter((item) => item.hidden).slice(0, WEEKS_SHOWN);
    for (const item of next) item.hidden = false;
    more.hidden = rows.every((item) => !item.hidden);
    next[0].focus({ preventScroll: true });
  } });
  rows.forEach((item, i) => { item.hidden = i >= WEEKS_SHOWN; });
  more.hidden = rows.length <= WEEKS_SHOWN;
  openSheet({
    root, region: "weeks-off", title: "Weeks off",
    content: [
      count,
      h("p", {}, rows.length === 0
        ? "Every week so far met your goal, so there is nothing to mark."
        : "Sick, away or resting? Mark the week off. It won't end your streak or add to it."),
      failed,
      rows.length === 0 ? null : sheetGroup(...rows, more),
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
const openDefaultRest = (ctx, root, block) => openRestChoice(ctx, root, {
  region: "default-rest", title: "Rest after each set", note: `For ${block.exerciseName}, from the next set you check.`, seconds: block.defaultRestSeconds,
  save: (seconds) => ctx.services.logger.updateRestTimers(block.exerciseId, seconds),
});

function openRestChoice(ctx, root, { region, title, note, seconds, save }) {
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
    saving = saving.then(() => (wanted === seconds ? save(wanted) : null))
      .catch((error) => { ctx.state.log.error = error.message; });
  };
  const { time, element } = dial("", (by) => choose(seconds + by));
  const choices = REST_CHOICES.map((value) => button(formatRest(value), { class: "sheet-choice", "data-action": "rest-choice", "data-seconds": String(value), onClick: () => choose(value) }));
  const sheet = openSheet({
    root, region, title, onClose: () => { if (changed) act(ctx, () => saving); },
    content: [
      element,
      h("div", { class: "sheet-choices sheet-choices--rest" }, choices),
      h("p", { class: "sheet-note" }, note),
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

// A superset moves as one row, known by its first exercise.
function openExerciseOrder(ctx, root, blocks) {
  const units = new Map(unitsOf(blocks).map((unit) => [unit[0].exerciseId, unit]));
  openOrder(ctx, root, {
    region: "exercise-order", title: "Reorder exercises", what: "exercise", attribute: "data-exercise-id",
    items: [...units].map(([id, unit]) => {
      const name = unit.map((block) => block.exerciseName).join(" + ");
      return { id, label: name, name };
    }),
    save: (ids) => ctx.services.logger.reorderExercises(ids.flatMap((id) => units.get(id).map((block) => block.exerciseId))),
  });
}

function openSupersetOrder(ctx, root, blocks, group) {
  const all = blocks.map((block) => block.exerciseId);
  const members = blocks.filter((block) => block.superset === group);
  const first = blocks.indexOf(members[0]);
  openOrder(ctx, root, {
    region: "superset-order", title: "Order in this superset", what: "exercise", attribute: "data-exercise-id",
    items: members.map((block) => ({ id: block.exerciseId, label: block.exerciseName, name: block.exerciseName })),
    save: (ids) => ctx.services.logger.reorderExercises([...all.slice(0, first), ...ids, ...all.slice(first + members.length)]),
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
    play(row, { transform: [`translateY(${-by * other.offsetHeight}px)`, "none"] }, MS.move, SHEET);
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
    const from = rows.indexOf(row);
    // How far the row has gone when it stands at each place: past the rows between, which can have different heights.
    const heights = rows.map((other) => other.offsetHeight);
    const between = (a, b) => heights.slice(a, b).reduce((sum, height) => sum + height, 0);
    const stops = rows.map((_, to) => (to > from ? between(from + 1, to + 1) : -between(to, from)));
    held = { id: event.pointerId, y0: event.clientY, y: 0, rows, from, to: from, stops, aside: new Map() };
    try { row.setPointerCapture(event.pointerId); } catch { /* a synthetic test pointer cannot be captured */ }
    row.classList.add("is-held");
  });
  row.addEventListener("pointermove", (event) => {
    if (held === null || event.pointerId !== held.id) return;
    const { rows, from, stops } = held;
    const size = row.offsetHeight;
    held.y = Math.max(stops[0], Math.min(stops.at(-1), event.clientY - held.y0));
    const away = stops.map((stop) => Math.abs(held.y - stop));
    held.to = away.indexOf(Math.min(...away));
    hold(row, { transform: `translateY(${held.y}px)` });
    rows.forEach((other, i) => {
      if (other !== row) moveAside(other, i > from && i <= held.to ? -size : i < from && i >= held.to ? size : 0);
    });
  });
  const release = (event) => {
    if (held === null || event.pointerId !== held.id) return;
    const { rows, from, y, stops } = held;
    const to = event.type === "pointerup" ? held.to : from;
    held = null;
    const tops = new Map(rows.map((one) => [one, one.getBoundingClientRect().top]));
    for (const one of rows) { letGo(one); stopMotion(one); }
    moveTo(row, to);
    for (const one of rows) { // one that was still making room goes on from where it is
      const by = tops.get(one) - one.getBoundingClientRect().top;
      if (one !== row && Math.abs(by) >= 1) play(one, { transform: [`translateY(${by}px)`, "none"] }, MS.move, SHEET);
    }
    const landing = play(row, { transform: [`translateY(${y - stops[to]}px)`, "none"] }, MS.move, SHEET);
    if (landing === null) row.classList.remove("is-held");
    else landing.onfinish = landing.oncancel = () => row.classList.remove("is-held");
  };
  row.addEventListener("pointerup", release);
  row.addEventListener("pointercancel", release);
}
