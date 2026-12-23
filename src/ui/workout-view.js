// The New tab: the workout with its bar and title, the exercise picker, templates and the workout's own
// actions; the exercises are in exercise-cards.js. Only builds elements and passes input to the logger.
// Parsing, validation and every decision happen in src/app and src/domain.

import { h, button, exerciseHeading, setMark } from "./dom.js";
import { svgIcon, equipmentIcon } from "./svg-icon.js";
import { setNumbers } from "../domain/workout-plan.js";
import { supersetGroups } from "../domain/superset.js";
import { ALL_MUSCLES, ALL_EQUIPMENT, NAME_MAX_LENGTH } from "../domain/model.js";
import { formatLabel, formatSetWeight, formatDateTime, formatDateParts, formatCount, formatSetLine } from "../domain/format.js";
import { NAME_TAKEN } from "../domain/exercise-names.js";
import { isRunning } from "../domain/rest-timer.js";
import { trapTab, pullToClose } from "./sheet.js";
import { exerciseBlocks, startTicker, stopTicker, perform } from "./exercise-cards.js";
import { showJoined } from "./workout-sheets.js";
import { sheetFrame, sheetButton, closeSheetNow } from "./action-sheet.js";
import { dropPad } from "./number-pad.js";
import { hideToast } from "./toast.js";
import { noteField } from "./note-field.js";
import { swap, slideKnob, pulse, trackTouch, syncChildren, measureRows, arriveRows, foldRows, leaveBehind, scrollsIn, travel, placeOf, play, flowing, flowKeys, showError, clearsError, hold, stopMotion, isStill, exitMs, MS, OUT, SHEET } from "./motion.js";
import { elapsedElement, startElapsed, stopElapsed } from "./elapsed.js";

// How many rows the picker draws at a time. With the whole exercise library the list has hundreds of rows, and
// drawing all of them on every keystroke is slow; the screen says how many more there are.
const PICKER_PAGE = 50;

const TYPING_PAUSE_MS = 400;

export const freshLogState = () => ({
  pickerOpen: false,
  joining: null, // { group, ids }: the superset that the picker's next exercise joins (group null: a new one), see addPicked
  joined: null, // { exerciseId, text, undo }: what addPicked did, for the message after the next drawing
  addingCustom: false,
  query: "",
  muscle: "", // the picker's filters: a muscle id or an equipment id, "" for any
  equipment: "",
  limit: PICKER_PAGE, // rows drawn so far; "Show 50 more" raises it, any new search or filter resets it
  pickerGroup: null, // the group whose other variations are shown, by name
  pickerMenuId: null, // the custom exercise whose three-dot menu is open in the picker
  editingCustom: null, // the custom exercise record being edited
  confirmRemove: null, // { exercise, usage }: the remove question, worded from the usage read when it opened
  pickerCache: null, // { key, results, recent, lastUsed }: the rows last drawn, memory only, so a redraw is never an empty list
  pickerReuse: false, // set by a tap inside the picker that changes no exercise; only then may the cache be drawn
  pickerScroll: null, // the list's scrollTop remembered by the last cache-eligible tap, drawn once by the next picker (memory only)
  pickerEntering: false, // the sheet is being opened: the first rows drawn come in one after another
  customName: "", // what the create form starts with: the search that found nothing
  leaving: null, // { part, form, at, scrolls, travels, ticked }: what the next drawing removes, shown once more as it leaves
  paneBack: false, // the form was closed: the list slides back in
  pickerRemember: null, // set by the live picker: stores its list's scrollTop in pickerScroll
  pickerEpoch: 0, // raised whenever an exercise changes, so a read that started before it cannot fill the cache
  error: null,
  notice: null,
  restoreOffer: null, // { id, name }: the notice after a hide offers "Show it again"
  confirmDiscard: false,
  confirmFinish: false,
  confirmFinishLogged: false, // the Finish question when nothing is planned; dropped by renderLogView once it no longer applies
  renamingTemplateId: null,
  titleSave: null, // the save of a typed title, note or number still running; the next drawing waits for it
  confirmDeleteTemplateId: null,
  activeSetId: null, // the unchecked set last typed in (activeSetId in exercise-cards.js)
  templateMenuId: null, // the template whose Rename and Delete are shown
  seen: null, // the rows of the last drawing, so only what changed animates
  seenRounds: null, // the same for the round in each superset's head
  timer: null, // the rest timer of the last drawing, for the sheet that changes it
  stopTicker: null,
  stopElapsed: null, // stops the elapsed-time clock of the open workout
});

// What closing the picker resets: its menu, edit form and remove question. Its pending focus is cancelled with
// ctx.askPickerFocus(null) next to each use.
const closedPicker = () => ({ pickerOpen: false, joining: null,pickerGroup: null, pickerMenuId: null, editingCustom: null, confirmRemove: null, pickerCache: null, pickerReuse: false, pickerScroll: null, pickerRemember: null });

// A tap inside the picker that changes no exercise: the next picker may draw the cached rows, at the scroll position
// the list has now. Returns true, for the pickerReuse field.
const reusePicker = (log) => {
  log.pickerRemember?.();
  return true;
};

// Asks for focus inside the picker's list after the next drawing. The request belongs to the next render (app.js),
// so a picker from the current render or an older one (a read still in flight) can never take it.
const askPickerFocus = (ctx, selector) => ctx.askPickerFocus(selector);

// The page behind the open sheet: a class on body locks its scrolling (app.css), and everything in the app outside the
// sheet is inert (marked data-sheet-inert, so only what the sheet made inert is given back). It is set after every New
// tab drawing from what that drawing shows, and released on a tab change (app.js), so no close path can leave it behind.
// An element that stays outside across a redraw (the header, the tabs) is not touched again, so it never flickers.
const SHEET_OPEN = "sheet-open";
let heldRoot = null; // the app root whose page the sheet holds now, or null
function holdPage(sheet) {
  const root = sheet?.isConnected ? sheet.closest("#view")?.parentElement ?? null : null;
  const outside = new Set();
  for (let node = sheet; root !== null && node !== root; node = node.parentElement) {
    for (const sibling of node.parentElement.children) if (sibling !== node) outside.add(sibling);
  }
  if (heldRoot !== null) {
    for (const element of heldRoot.querySelectorAll("[data-sheet-inert]")) {
      if (outside.has(element)) continue;
      element.inert = false;
      delete element.dataset.sheetInert;
    }
    if (heldRoot !== root) heldRoot.ownerDocument.body.classList.remove(SHEET_OPEN);
  }
  for (const element of outside) {
    if (element.dataset.sheetInert !== undefined || element.inert) continue; // one that is on its way out stays so
    element.inert = true;
    element.dataset.sheetInert = "";
  }
  if (root !== null && !root.ownerDocument.body.classList.contains(SHEET_OPEN)) root.ownerDocument.body.classList.add(SHEET_OPEN);
  heldRoot = root;
}
export function releasePage() {
  holdPage(null);
  // What lies over the page outside its drawing goes with it; a number that was typed is saved.
  closeSheetNow();
  dropPad();
  hideToast({ now: true });
}

// The control that has focus inside the sheet now (before a redraw replaces it), as a selector for its copy in the next
// drawing; "" if focus is in the sheet on something without one; null if focus is not in the sheet.
function sheetFocusKey() {
  const active = heldRoot?.ownerDocument.activeElement;
  return active?.closest('[data-region="picker-sheet"]') ? controlKey(active) : null;
}
const controlKey = (active) =>
  ["data-action", "data-field", "data-exercise-id"]
    .filter((name) => active.hasAttribute(name))
    .map((name) => `[${name}="${CSS.escape(active.getAttribute(name))}"]`)
    .join("");

// An exercise was added, edited, removed, hidden or restored: the cached rows are out of date.
const dropPickerCache = (log) => Object.assign(log, { pickerCache: null, pickerReuse: false, pickerEpoch: log.pickerEpoch + 1 });

const countSets = (workout) => workout.entries.reduce((total, entry) => total + entry.sets.length, 0);

// A read-only list of the logged sets (the unfinished workout that must be resolved first).
function loggedList(ctx, entries) {
  return h(
    "div",
    { class: "entries" },
    entries.map((entry) => {
      const numbers = setNumbers(entry.sets);
      return h(
        "div",
        { class: "entry" },
        exerciseHeading(entry.exerciseName, entry.markCustom),
        h(
          "ol",
          { class: "sets" },
          entry.sets.map((set, index) => h(
            "li",
            { "data-set-id": set.id },
            h(
              "span",
              { class: "set-text" },
              setMark(numbers[index]),
              ` ${formatSetLine(set, formatSetWeight(set.weightValue, set.weightUnit, ctx.unit))}`,
            ),
          )),
        ),
      );
    }),
  );
}

const discardQuestion = (setCount) => `Discard this workout and its ${formatCount(setCount, "set")}? This cannot be undone.`;
const discard = (ctx) => perform(ctx, async () => {
  await ctx.services.logger.discardWorkout();
  Object.assign(ctx.state.log, { confirmDiscard: false, notice: "Workout discarded." });
});

// Of an unfinished workout from another day, in its card.
function discardConfirm(ctx, setCount) {
  const log = ctx.state.log;
  const question = h(
    "div",
    { class: "confirm", role: "alertdialog", "aria-label": "Confirm discard", "data-enter": "confirm-discard" },
    h("p", {}, discardQuestion(setCount)),
    button("Discard workout", { class: "danger", "data-action": "confirm-discard", onClick: () => discard(ctx) }),
    button("Keep workout", {
      "data-action": "keep-workout",
      onClick: () => {
        log.confirmDiscard = false;
        return ctx.rerender();
      },
    }),
  );
  // It is taller than the button it replaces, so at the end of the page its buttons would open under the tab bar.
  ctx.afterAttach(() => { if (question.dataset.anim === "in") question.scrollIntoView({ block: "nearest", behavior: isStill(question) ? "auto" : "smooth" }); });
  return question;
}

// The questions of the open workout, each a sheet from the bottom that is drawn from the state: discard, finish with sets
// still unchecked, and finish. Closing one, in any way, keeps the workout and puts focus back on the button that asked.
function workoutQuestion(ctx, session) {
  const log = ctx.state.log;
  const { logger } = ctx.services;
  const ask = ({ region, title, text, open, back, content }) => {
    const keep = (pulled = false) => {
      if (!pulled) leaveNext(log, frame.element); // pulled down, it has already left
      log[open] = false;
      ctx.state.focus = `[data-action="${back}"]`;
      return ctx.rerender();
    };
    const frame = sheetFrame({ region, title, role: "alertdialog", close: keep, "data-enter": region, content: [h("p", {}, text), content(() => keep())] });
    return frame.element;
  };
  // The sheet leaves with the drawing that no longer has the question. stay: what takes focus when it was refused and the
  // question is drawn again, so that focus stays inside and Escape still closes it.
  const leaving = (stay, action) => (event) => {
    leaveNext(log, event.currentTarget);
    return perform(ctx, async () => {
      try {
        await action();
      } catch (error) {
        ctx.state.focus = `[data-action="${stay}"]`;
        throw error;
      }
    });
  };
  if (log.confirmDiscard) {
    return ask({
      region: "confirm-discard", title: "Discard workout?", text: discardQuestion(session.loggedCount), open: "confirmDiscard", back: "discard",
      content: (keep) => [
        sheetButton("Discard workout", { class: "sheet-button--danger", "data-action": "confirm-discard", onClick: (event) => { leaveNext(log, event.currentTarget); return discard(ctx); } }),
        sheetButton("Keep workout", { "data-action": "keep-workout", onClick: keep }),
      ],
    });
  }
  const finished = { notice: "Workout finished. It is in History." };
  if (log.confirmFinish && session.plannedCount > 0) {
    const notesGo = session.blocks.some((block) => block.note !== undefined && !block.rows.some((row) => row.kind === "logged"));
    return ask({
      region: "confirm-finish", title: "Finish workout?", open: "confirmFinish", back: "finish",
      text: `${formatCount(session.plannedCount, "unchecked set")} will be removed. Only checked sets are kept.${notesGo ? " Notes on exercises with no checked sets go too." : ""}`,
      content: (keep) => [
        sheetButton("Finish and remove them", { class: "sheet-button--main", "data-action": "confirm-finish", onClick: leaving("cancel-finish", async () => {
          await logger.finishWorkout({ removeUnchecked: true });
          Object.assign(log, { confirmFinish: false, ...finished });
        }) }),
        sheetButton("Keep going", { "data-action": "cancel-finish", onClick: keep }),
      ],
    });
  }
  if (log.confirmFinishLogged) {
    // What will be saved, counted as the History row counts it (warm-ups excluded).
    const exercises = session.workout.entries.filter((entry) => entry.sets.length > 0).length;
    return ask({
      region: "confirm-finish-logged", title: "Finish workout?", open: "confirmFinishLogged", back: "finish",
      text: `${formatCount(exercises, "exercise")}, ${formatCount(session.workingCount, "set")}`,
      content: (keep) => [
        sheetButton("Finish workout", { class: "sheet-button--main", "data-action": "confirm-finish-logged", onClick: leaving("keep-logging", async () => {
          await logger.finishWorkout();
          Object.assign(log, { confirmFinishLogged: false, ...finished });
        }) }),
        sheetButton("Keep logging", { "data-action": "keep-logging", onClick: keep }),
      ],
    });
  }
  return null;
}

function staleCard(ctx, session) {
  const log = ctx.state.log;
  const { logger } = ctx.services;
  const workout = session.workout;
  const setCount = countSets(workout);
  const card = h(
    "section",
    { class: "card warning", "data-region": "stale-workout", "aria-label": "Unfinished workout" },
    workout.name === undefined
      ? h("h2", { tabindex: "-1", "data-region": "stale-heading" }, `Unfinished workout from ${formatDateTime(workout.startedAt)}`)
      : [
        h("h2", { tabindex: "-1", "data-region": "stale-heading", class: "workout-name" }, workout.name),
        h("p", { class: "muted" }, `Unfinished workout from ${formatDateTime(workout.startedAt)}`),
      ],
    h(
      "p",
      {},
      `It has ${formatCount(workout.setCount, "set")} logged. Choose what to do with it before logging anything new.`,
    ),
    loggedList(ctx, workout.entries),
  );
  if (log.confirmDiscard) {
    card.append(discardConfirm(ctx, setCount));
    return card;
  }
  card.append(h(
    "div",
    { class: "actions" },
    button("Continue", {
      class: "primary",
      "data-action": "continue-stale",
      onClick: () => perform(ctx, () => logger.continueWorkout()),
    }),
    button("Finish", {
      "data-action": "finish-stale",
      disabled: setCount === 0,
      onClick: () => perform(ctx, async () => {
        await logger.finishWorkout({ removeUnchecked: true }); // a stale workout's unchecked sets are not kept
        log.notice = "Workout finished. It is in History.";
      }),
    }),
    button("Discard", {
      class: "danger-outline",
      "data-action": "discard-stale",
      onClick: () => {
        log.confirmDiscard = true;
        return ctx.rerender();
      },
    }),
  ));
  return card;
}

// The bar at the top of the screen, over the exercises that scroll under it: the time since the start, and Discard and
// Finish. Once the large title has gone under it, it shows the title too.
function workoutBar(ctx, session, title) {
  const started = session.status.kind !== "none";
  const elapsed = started ? elapsedElement(session.workout.startedAt) : h("span", { class: "elapsed" }, "Not started");
  const name = h("span", { class: "bar-title", "aria-hidden": "true" });
  const bar = h("div", { class: "workout-bar", "data-enter": "workout-bar" }, elapsed, name,
    h("div", { class: "bar-actions" }, started ? discardIcon(ctx) : null, started ? finishButton(ctx, session) : null));
  ctx.afterAttach(() => {
    const win = bar.ownerDocument.defaultView;
    const under = () => {
      if (!bar.isConnected) return win.removeEventListener("scroll", under);
      const { bottom } = bar.getBoundingClientRect();
      const field = title.querySelector("input");
      name.textContent = field.value || field.placeholder;
      bar.classList.toggle("is-covering", title.getBoundingClientRect().top < bottom - 2);
      return bar.classList.toggle("is-past", title.getBoundingClientRect().bottom - 10 < bottom);
    };
    win.addEventListener("scroll", under, { passive: true });
    under();
  });
  return { bar, elapsed: started ? elapsed : null };
}

// lines: the notice and the error, which stand under the title of a workout.
function currentCard(ctx, session, lines) {
  const started = session.status.kind !== "none";
  if (!started && session.blocks.length === 0) { // nothing open and nothing planned: the centred empty state
    return h("section", { class: "card empty-state", "aria-label": "Current workout", "data-enter": "empty" },
      svgIcon("dumbbell", { size: 48, class: "empty-icon" }), // decoration only
      h("div", { class: "card-head" }, h("h2", { tabindex: "-1", "data-region": "current-heading" }, "Current workout")), // focus lands here after Start
      h("p", { class: "muted" }, NOT_STARTED),
      exerciseBlocks(ctx, []));
  }
  // The title is typed in where it stands.
  const title = h("div", { class: "card-head", "data-flow": "workout-head" },
    h("h2", { tabindex: "-1", "data-region": "current-heading" }, titleField(ctx, session.name ?? "")));
  const { bar, elapsed } = workoutBar(ctx, session, title);
  const card = h("section", { class: "card workout", "aria-label": "Current workout" }, bar, title);
  if (!started) card.append(h("p", { class: "muted", "data-flow": "workout-line" }, NOT_STARTED));
  else {
    // Two nowrap pieces, the second with a reserved width, so the line wraps (or not) the same way
    // for "0 sets", "1 set" and "12 sets".
    card.append(h(
      "p",
      { class: "muted started-line", "data-region": "started", "data-flow": "workout-line" },
      h("span", {}, `Started ${formatDateTime(session.workout.startedAt)}`),
      " ",
      h("span", { class: "started-count" }, `· ${formatCount(session.workingCount, "set")}`),
    ));
    card.elapsed = elapsed;
    if (session.loggedCount === 0 && session.plannedCount === 0) card.append(h("p", { class: "muted" }, "No sets yet."));
  }
  card.append(
    noteField(ctx, session.note ?? "", (text) => ctx.services.logger.setWorkoutNote(text), {
      "data-field": "workout-note", "aria-label": "Workout note", placeholder: "Workout note",
    }),
    ...lines,
    exerciseBlocks(ctx, session.blocks, lastLoggedExercise(session)),
  );
  return card;
}
const NOT_STARTED = "No workout in progress. Checking your first set starts one.";

function finishButton(ctx, session) {
  const log = ctx.state.log;
  return button("Finish", {
    class: "finish-button",
    "data-enter": "finish",
    "data-action": "finish",
    "aria-label": "Finish workout",
    disabled: session.loggedCount === 0,
    onClick: () => {
      if (session.plannedCount > 0) {
        log.confirmFinish = true;
        ctx.state.focus = '[data-action="cancel-finish"]';
        return ctx.rerender();
      }
      log.confirmFinishLogged = true;
      ctx.state.focus = '[data-action="keep-logging"]';
      return ctx.rerender();
    },
  });
}

// Discard, a trash icon beside Finish, so it is in sight wherever the page is scrolled. It acts on
// the whole workout (Delete exercise, in each exercise's menu, on one exercise).
function discardIcon(ctx) {
  const log = ctx.state.log;
  return button(svgIcon("trash", { size: 21 }), {
    class: "discard-button",
    "data-enter": "discard",
    "data-action": "discard",
    "aria-label": "Discard workout",
    onClick: () => {
      log.confirmDiscard = true;
      ctx.state.focus = '[data-action="keep-workout"]';
      return ctx.rerender();
    },
  });
}

// The exercise of the set checked most recently, or null.
function lastLoggedExercise(session) {
  let [latest, id] = ["", null];
  for (const entry of session.workout?.entries ?? []) {
    for (const set of entry.sets) if (set.completedAt > latest) [latest, id] = [set.completedAt, entry.exerciseId];
  }
  return id;
}

// The title as a field that looks like the heading: tap it and type, no box and no Save button. Enter (Done) or leaving
// it saves, Escape puts the saved name back, blank means no name. The hidden copy of the text gives the field its width,
// so the pencil stays right after the words. Saving draws nothing: a redraw here could replace the button being tapped.
function titleField(ctx, saved) {
  const log = ctx.state.log;
  const shown = (text) => (text === "" ? "Current workout" : text);
  const copy = h("span", { class: "title-copy", "aria-hidden": "true" }, shown(saved));
  const input = h("input", {
    type: "text", class: "title-input", "data-field": "workout-title", "data-saved": saved, value: saved, placeholder: "Current workout",
    maxlength: NAME_MAX_LENGTH, autocomplete: "off", enterkeyhint: "done", "aria-label": "Workout title",
    onInput: () => { copy.textContent = shown(input.value); },
    onKeydown: (event) => {
      if (event.key === "Enter" && !event.isComposing) {
        event.preventDefault();
        input.blur(); // leaving the field saves it (change)
      } else if (event.key === "Escape") {
        input.value = input.dataset.saved;
        copy.textContent = shown(input.value);
        input.blur();
      }
    },
    onChange: () => {
      const typed = input.value;
      const saving = Promise.resolve(log.titleSave).then(() => ctx.services.logger.renameWorkout(typed)).then((name = "") => {
        input.dataset.saved = name;
        if (input.value === typed) input.value = name; // spaces are tidied by the name rule
        copy.textContent = shown(input.value);
      }).catch((error) => {
        log.error = error.message;
        input.dataset.saved = input.value; // not stored; the redraw shows the stored name and the message
        ctx.rerenderInBackground();
      }).finally(() => { if (log.titleSave === saving) log.titleSave = null; });
      log.titleSave = saving;
    },
  });
  return h("label", { class: "title-edit" }, h("span", { class: "title-grow" }, copy, input), svgIcon("pencil", { size: 16 }));
}

// ---- templates: Start, Rename and Delete. Every rule (what Start refuses, the name rule) is in the logger. ----

const selectorFor = (action, id) => `[data-action="${action}"][data-template-id="${id}"]`;

function renameForm(ctx, template, label) {
  const log = ctx.state.log;
  const name = h("input", {
    type: "text", "data-field": "template-name", "data-saved": template.name, autocomplete: "off",
    value: template.name, "aria-label": `New name for ${label}`,
  });
  const error = h("p", { class: "error", role: "alert", hidden: true, "data-region": "template-error" });
  clearsError(name, error);
  const back = selectorFor("rename-template", template.id);
  return h(
    "form",
    {
      class: "name-form",
      "data-enter": `rename-template:${template.id}`,
      onSubmit: async (event) => {
        event.preventDefault();
        if (!name.value.trim()) {
          showError(error, "Give the template a name.");
          return name.focus();
        }
        try {
          const saved = await ctx.services.logger.renameTemplate(template.id, name.value);
          log.renamingTemplateId = null;
          log.notice = `Renamed to "${saved.name}".`;
          ctx.state.focus = back;
          await ctx.rerender();
        } catch (caught) {
          showError(error, caught.message);
        }
      },
    },
    name,
    error,
    h(
      "div",
      { class: "actions" },
      h("button", { type: "submit", class: "primary small", "data-action": "save-rename-template" }, "Save name"),
      button("Cancel", {
        class: "small",
        "data-action": "cancel-rename-template",
        onClick: () => {
          log.renamingTemplateId = null;
          ctx.state.focus = back;
          return ctx.rerender();
        },
      }),
    ),
  );
}

function deleteTemplateConfirm(ctx, template, isLast) {
  const log = ctx.state.log;
  return h(
    "div",
    { class: "confirm", role: "alertdialog", "aria-label": "Confirm delete template", "data-region": "confirm-delete-template", "data-enter": `confirm-delete-template:${template.id}` },
    h("p", {}, `Delete the template "${template.name}"? Your workouts are not affected.`),
    button("Delete template", {
      class: "danger",
      "data-action": "confirm-delete-template",
      onClick: () => perform(ctx, async () => {
        await ctx.services.logger.deleteTemplate(template.id);
        Object.assign(log, { confirmDeleteTemplateId: null, notice: `Deleted the template "${template.name}".` });
        // the section is gone with the last template, so the focus goes to the Current workout heading instead
        // (a stale workout has no Current workout heading; its own card's heading stands in)
        ctx.state.focus = isLast ? '[data-region="current-heading"], [data-region="stale-heading"]' : '[data-region="templates-heading"]';
      }),
    }),
    button("Keep template", {
      "data-action": "cancel-delete-template",
      onClick: () => {
        log.confirmDeleteTemplateId = null;
        ctx.state.focus = selectorFor("delete-template", template.id);
        return ctx.rerender();
      },
    }),
  );
}

function templateItem(ctx, template, isLast) {
  const log = ctx.state.log;
  const count = formatCount(template.exercises.length, "exercise");
  const label = `"${template.name}" (${count})`; // the name plus the count tells two templates with one name apart
  const supersets = new Set(supersetGroups(template.exercises, (item) => item.supersetGroup).values()).size;
  const item = h(
    "li",
    { class: "template-row", "data-flow": `template:${template.id}` },
    h("span", { class: "pick-name" }, template.name),
    h("span", { class: "pick-meta" }, h("span", { class: "visually-hidden" }, " · "), count, supersets === 0 ? null : ` · ${formatCount(supersets, "superset")}`),
  );
  if (log.renamingTemplateId === template.id) {
    item.append(renameForm(ctx, template, label));
    flowKeys(item, `template-part:${template.id}`);
    return item;
  }
  if (log.confirmDeleteTemplateId === template.id) {
    item.append(deleteTemplateConfirm(ctx, template, isLast));
    flowKeys(item, `template-part:${template.id}`);
    return item;
  }
  // Start beside the name; Rename and Delete behind the three-dot button, opened in place under the row.
  const menuOpen = log.templateMenuId === template.id;
  const menu = h(
    "div",
    { class: "actions template-menu", hidden: !menuOpen, "data-fold": `template-menu:${template.id}` },
    button("Rename", {
        class: "small",
        "data-action": "rename-template",
        "data-template-id": template.id,
        "aria-label": `Rename ${label}`,
        onClick: () => {
          Object.assign(log, { templateMenuId: template.id, renamingTemplateId: template.id, confirmDeleteTemplateId: null });
          ctx.state.focus = '[data-field="template-name"]';
          return ctx.rerender();
        },
      }),
    button("Delete", {
        class: "danger-outline small",
        "data-action": "delete-template",
        "data-template-id": template.id,
        "aria-label": `Delete ${label}`,
        onClick: () => {
          Object.assign(log, { templateMenuId: template.id, confirmDeleteTemplateId: template.id, renamingTemplateId: null });
          ctx.state.focus = '[data-action="cancel-delete-template"]';
          return ctx.rerender();
        },
      }),
  );
  item.append(
    button("Start", {
      class: "small",
      "data-action": "start-template",
      "data-template-id": template.id,
      "aria-label": `Start ${label}`,
      onClick: () => {
        ctx.state.focus = selectorFor("start-template", template.id); // where it stays if Start is refused
        return perform(ctx, async () => {
          await ctx.services.logger.startFromTemplate(template.id);
          log.notice = `Started from "${template.name}". Fill in or check each set as you do it.`;
          ctx.state.focus = '[data-region="current-heading"]';
        });
      },
    }),
    button("⋮", {
      class: "menu-button",
      "data-action": "template-menu",
      "data-template-id": template.id,
      "aria-label": `Options for ${label}`,
      "aria-expanded": String(menuOpen),
      onClick: (event) => {
        const opening = log.templateMenuId !== template.id;
        log.templateMenuId = opening ? template.id : null;
        flowing(item, () => { for (const other of item.closest("ul").querySelectorAll(".template-menu")) other.hidden = other !== menu || !opening; });
        for (const other of event.currentTarget.closest("ul").querySelectorAll('[data-action="template-menu"]')) other.setAttribute("aria-expanded", String(opening && other === event.currentTarget));
      },
    }),
    menu,
  );
  flowKeys(item, `template-part:${template.id}`);
  return item;
}

// Only drawn when there is at least one template.
function templatesSection(ctx, templates) {
  return h(
    "section",
    { class: "card", "aria-label": "Templates", "data-region": "templates", "data-flow": "templates" },
    h("h2", { tabindex: "-1", "data-region": "templates-heading" }, "Templates"),
    h("ul", { class: "history-list" }, templates.map((template) => templateItem(ctx, template, templates.length === 1))),
  );
}

// The weekly streak above the month (src/domain/streak.js): the run of weeks, then how far this week is and, when an
// earlier run was longer, that one.
function streakLines({ current, best, done, goal }) {
  return h(
    "div",
    { class: "streak", "data-region": "streak" },
    h("p", { class: "streak-count", "data-region": "streak-count" }, current === 0 ? "No streak yet" : `${current}-week streak`),
    h("p", { class: "muted", "data-region": "streak-week" }, `${done} of ${goal} days this week${best > current ? ` · best ${formatCount(best, "week")}` : ""}`),
  );
}

// This month at a glance: the days with a finished workout have a dumbbell under their number. Nothing in it can be
// tapped. A screen reader gets one sentence instead of 31 numbers.
function monthSection({ blanks, days, date, streak }) {
  const { month } = formatDateParts(date);
  const trained = days.filter((day) => day.trained).map((day) => day.day);
  const cell = ({ day, trained: done, when }) => h("div", { class: `month-day is-${when}${done ? " is-trained" : ""}` }, String(day), done ? svgIcon("dumbbell", { size: 16 }) : null);
  return h(
    "section",
    { class: "month", "aria-label": "This month", "data-region": "month", "data-flow": "month" },
    streakLines(streak),
    h("h2", {}, month),
    h("p", { class: "visually-hidden", "data-region": "month-text" }, trained.length === 0 ? "No workouts yet this month." : `Workouts on ${formatCount(trained.length, "day")}: ${trained.join(", ")}.`),
    h("div", { class: "month-days", "aria-hidden": "true" }, Array.from({ length: blanks }, () => h("span")), days.map(cell)),
  );
}

// A muscle a custom exercise "also works" counts as half a set. An exercise made while the amount could be chosen may hold
// another one; the mark on the muscle's chip says which.
const HALF = 0.5;
const weightWord = (weight) => ({ 0.25: "¼", 0.5: "½", 0.75: "¾" })[weight] ?? String(weight);

// The muscles by area of the body, for the form: 20 in one block are hard to scan.
const MUSCLE_AREAS = [
  ["Chest", ["chest"]], ["Shoulders", ["front_delts", "side_delts", "rear_delts"]], ["Arms", ["biceps", "triceps", "forearms"]],
  ["Back", ["lats", "upper_back", "traps", "lower_back"]], ["Core", ["abs", "obliques"]],
  ["Legs", ["quads", "hamstrings", "glutes", "calves", "adductors", "abductors"]], ["Neck", ["neck"]],
];
function areasOf(values) {
  const known = MUSCLE_AREAS.map(([area, ids]) => [area, values.filter((id) => ids.includes(id))]);
  const rest = values.filter((id) => !MUSCLE_AREAS.some(([, ids]) => ids.includes(id)));
  return [...known, ["Other", rest]].filter(([, ids]) => ids.length > 0);
}
const GEAR_SHOWN = ["barbell", "dumbbell", "machine", "cable", "bodyweight", "smith_machine"]; // the rest are behind More

// A group of checkboxes drawn as chips, `checked` ticked to begin with; selected() returns the ticked values. Muscles are
// laid out by area; equipment has icons and the less common behind More. With `weights` (the stored secondaryWeights, {}
// for none) each ticked value also has an amount: the stored one, or half where there is none. Unticking a value forgets
// its stored amount. weights() returns { value: weight } for the ticked values. chips: value -> { input, label, badge }.
function checkboxGroup(legend, values, group, checked = [], weights = null) {
  const gear = group === "equipment";
  const chosen = new Map(values.map((value) => [value, weights?.[value] ?? HALF]));
  const chips = new Map(values.map((value) => {
    const input = h("input", { type: "checkbox", class: "visually-hidden", value, "data-group": group, checked: checked.includes(value) });
    const badge = h("i", { "aria-hidden": "true" });
    const label = h("label", { class: "chip" }, input, h("span", { class: "chip-face" }, gear ? svgIcon(equipmentIcon(value), { size: 18 }) : null, formatLabel(value), badge));
    return [value, { input, label, badge }];
  }));
  if (weights !== null) {
    for (const [value, { input, badge }] of chips) {
      const show = () => {
        if (!input.checked) chosen.set(value, HALF);
        badge.textContent = input.checked ? weightWord(chosen.get(value)) : "";
      };
      show();
      input.addEventListener("change", show);
    }
  }
  const labels = (ids) => ids.map((id) => chips.get(id).label);
  let body;
  if (gear) {
    const extra = values.filter((id) => !GEAR_SHOWN.includes(id) && !checked.includes(id));
    for (const id of extra) chips.get(id).label.hidden = true;
    const more = button("More", {
      class: "chip-more",
      "data-action": "more-equipment",
      onClick: (event) => {
        more.hidden = true;
        extra.forEach((id, i) => {
          const { label, input } = chips.get(id);
          label.hidden = false;
          if (i === 0 && event.detail === 0) input.focus({ preventScroll: true }); // from the keyboard: More has gone
          play(label, { opacity: [0, 1], transform: ["scale(0.95)", "none"] }, 200, OUT, { delay: Math.min(i, 10) * 15, fill: "backwards" });
        });
      },
    });
    const shown = [...GEAR_SHOWN.filter((id) => values.includes(id)), ...values.filter((id) => !GEAR_SHOWN.includes(id) && !extra.includes(id))];
    body = h("div", { class: "chip-set" }, labels(shown), labels(extra), extra.length === 0 ? null : more);
  } else {
    body = areasOf(values).map(([area, ids]) => h("div", { class: "chip-area" }, h("span", { class: "chip-area-name" }, area), h("div", { class: "chip-set" }, labels(ids))));
  }
  const element = h("fieldset", { class: "chips", "data-chips": group }, h("legend", { class: "visually-hidden" }, legend), body);
  trackTouch(element, ".chip-face");
  const selected = () => values.filter((value) => chips.get(value).input.checked);
  return { element, selected, chips, weights: () => Object.fromEntries(selected().map((value) => [value, chosen.get(value)])) };
}

// The two muscle groups as one picture: Main or Also works says which one a tap changes, and each chip shows both. A
// muscle is in one of them only, so ticking it in one takes it out of the other.
function muscleRoles(primary, secondary) {
  const hint = h("p", { class: "form-hint" });
  const knob = h("span", { class: "knob", "aria-hidden": "true" });
  const roles = [["primary", "Main", "Counts as a full set."], ["secondary", "Also works", Object.values(secondary.weights()).every((weight) => weight === HALF) ? "Counts as half a set." : "Counts as half a set. An amount you set before stays until you take the muscle off."]];
  const buttons = roles.map(([role, label], index) => button(label, { "data-action": "muscle-role", "data-role": role, onClick: () => choose(index) }));
  const control = h("div", { class: "segments", role: "group", "aria-label": "Which muscles to choose", "data-at": "0" }, buttons, knob);
  function choose(index, first = false) {
    const was = Number(control.dataset.at);
    control.dataset.at = String(index);
    buttons.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
    primary.element.hidden = index !== 0;
    secondary.element.hidden = index !== 1;
    hint.textContent = roles[index][2];
    if (first || was === index) return;
    slideKnob(knob, was, index);
    play(hint, { opacity: [0, 1], filter: ["blur(3px)", "blur(0)"] }, MS.menu);
  }
  const mark = () => {
    for (const [id, main] of primary.chips) {
      const also = secondary.chips.get(id);
      main.label.classList.toggle("is-also", also.input.checked && !main.input.checked);
      main.badge.textContent = also.badge.textContent;
      also.label.classList.toggle("is-main", main.input.checked);
    }
  };
  for (const [group, other] of [[primary, secondary], [secondary, primary]]) {
    for (const [id, { input }] of group.chips) {
      input.addEventListener("change", () => {
        const twin = other.chips.get(id).input;
        if (input.checked && twin.checked) {
          twin.checked = false;
          twin.dispatchEvent(new Event("change"));
        }
        mark();
      });
    }
  }
  choose(0, true);
  mark();
  return [control, hint, primary.element, secondary.element];
}

// The ids the form offers, plus any the record already has that it does not offer (an id a later model adds and
// an older form does not list, say), so a save never drops one.
const offered = (base, has) => [...base, ...has.filter((id) => !base.includes(id))];

// The custom form's primary-muscle checkboxes, for the Strong import (src/ui/strong-view.js), so the muscle list is
// offered from one place. `group` is the data-group of its boxes.
export const primaryMusclePicker = (group, checked = []) => checkboxGroup("Primary muscles (at least one)", offered(ALL_MUSCLES, checked), group, checked);

// An exercise chosen in the picker joins the session with one unchecked row, and the superset the picker was opened for.
async function addPicked(ctx, exerciseId) {
  const { log } = ctx.state;
  const { logger } = ctx.services;
  const { joining } = log;
  log.joining = null;
  await logger.addSet(exerciseId);
  const ids = joining === null ? [] : [...new Set([...joining.ids, exerciseId])];
  if (ids.length < 2) return;
  log.activeSetId = null; // as when it is made in the sheet
  const undo = await logger.setSuperset(ids, { group: joining.group });
  log.joined = { exerciseId, text: joining.group === null ? "Superset made" : "Superset changed", undo };
}

// The selector of a picker row's three-dot button.
const menuButtonFor = (id) => `[data-action="pick-menu"][data-exercise-id="${id}"]`;

// Adding a custom exercise, or with `existing` (a stored custom record) editing one: then it is prefilled, no set
// is added, and a notice says the change reaches past workouts. A name that is one of the user's hidden exercises
// (code NAME_TAKEN with hiddenExerciseId) offers "Show it again" instead of the plain refusal.
function customForm(ctx, existing = null) {
  const log = ctx.state.log;
  const { logger } = ctx.services;
  const editing = existing !== null;
  const name = h("input", {
    type: "text", "data-field": "custom-name", "data-saved": "", maxlength: NAME_MAX_LENGTH, autocomplete: "off",
    value: editing ? existing.name : log.customName,
    class: "form-name", placeholder: "Exercise name", "aria-label": "Name",
  });
  const has = (field) => (editing ? existing[field] : []);
  // Every id the model accepts (ALL_MUSCLES, ALL_EQUIPMENT), neck and abductors included.
  const muscles = offered(ALL_MUSCLES, [...has("primaryMuscles"), ...has("secondaryMuscles")]);
  const primary = checkboxGroup("Primary muscles (at least one)", muscles, "primary", has("primaryMuscles"));
  const secondary = checkboxGroup("Secondary muscles", muscles, "secondary", has("secondaryMuscles"), (editing ? existing.secondaryWeights : null) ?? {});
  const equipment = checkboxGroup("Equipment", offered(ALL_EQUIPMENT, has("equipmentTags")), "equipment", has("equipmentTags"));
  const error = h("p", { class: "error", role: "alert", hidden: true, "data-region": "custom-error" });
  const close = () => Object.assign(log, { addingCustom: false, editingCustom: null, customName: "" });

  // The hidden exercise comes back; when adding, it also joins the session the way Save does.
  const showAgain = (hidden) => button("Show it again", {
    class: "small",
    "data-action": "restore-hidden-name",
    onClick: () => perform(ctx, async () => {
      await logger.restoreCustomExercise(hidden.id);
      dropPickerCache(log);
      close();
      if (editing) {
        log.notice = `"${hidden.name}" is back in the exercise list.`;
        ctx.state.focus = '[data-field="search"]';
      } else {
        await addPicked(ctx, hidden.id);
        Object.assign(log, { pickerOpen: false,notice: `"${hidden.name}" is back in the exercise list and added.` });
      }
    }),
  });

  async function refuse(caught) {
    const hidden = caught.code === NAME_TAKEN && caught.hiddenExerciseId
      ? (await logger.listHiddenCustomExercises().catch(() => [])).find((exercise) => exercise.id === caught.hiddenExerciseId)
      : undefined;
    if (hidden === undefined) showError(error, caught.message);
    else showError(error, `You have a hidden exercise named "${hidden.name}". `, showAgain(hidden));
    error.scrollIntoView({ block: "nearest" });
  }

  const fields = () => ({
    name: name.value,
    primaryMuscles: primary.selected(),
    secondaryMuscles: secondary.selected(),
    equipmentTags: equipment.selected(),
    // No secondary muscle, no weights: nothing to store.
    secondaryWeights: secondary.selected().length > 0 ? secondary.weights() : undefined,
  });
  const save = h(
    "button",
    { type: "submit", class: "pill-button save-button", "data-action": editing ? "save-edit-custom" : "save-custom" },
    swap(h("span", {}, "Save"), svgIcon("check", { size: 20 })),
  );
  const form = h(
    "form",
    {
      class: "custom-form sheet-pane",
      "data-enter": editing ? `edit-custom:${existing.id}` : "add-custom",
      onSubmit: async (event) => {
        event.preventDefault();
        if (!name.value.trim()) {
          showError(error, "Give the exercise a name.");
          return name.focus();
        }
        try {
          if (editing) {
            const saved = await logger.updateCustomExercise(existing.id, fields());
            dropPickerCache(log);
            close();
            Object.assign(log, { notice: `Saved "${saved.name}".`, error: null });
            leaveNext(log, form, { form: true });
            askPickerFocus(ctx, menuButtonFor(saved.id));
          } else {
            const saved = await logger.addCustomExercise(fields());
            dropPickerCache(log);
            await addPicked(ctx, saved.id);
            save.classList.add("is-done");
            leaveNext(log, form, { ticked: true }); // its name does not travel: from up here it would cross the workout's title
            Object.assign(log, { pickerOpen: false, addingCustom: false, customName: "", notice: `Added "${saved.name}".`, error: null });
          }
          await ctx.rerender();
        } catch (caught) {
          await refuse(caught);
        }
      },
    },
    h(
      "div",
      { class: "sheet-bar" },
      button(svgIcon("back", { size: 20 }), {
        class: "round-button",
        "aria-label": "Cancel",
        "data-action": editing ? "cancel-edit-custom" : "cancel-custom",
        onClick: () => {
          log.pickerReuse = reusePicker(log); // nothing was saved, so the rows on screen are still right
          close();
          leaveNext(log, form, { form: true });
          if (editing) askPickerFocus(ctx, menuButtonFor(existing.id));
          return ctx.rerender();
        },
      }),
      h("h3", {}, editing ? "Edit exercise" : "Create exercise"),
      save,
    ),
    h(
      "div",
      { class: "form-body" },
      name,
      error,
      editing
        ? h(
          "p",
          { class: "muted", "data-region": "edit-custom-notice" },
          "Changes apply everywhere this exercise appears, including past workouts: a new name shows in History, "
          + "and changed muscles change how past sets count on the Body tab.",
        )
        : null,
      h("h4", {}, "Muscles"),
      muscleRoles(primary, secondary),
      h("h4", {}, "Equipment"),
      equipment.element,
    ),
  );
  // Save lights up once there is a name and a main muscle. It can be pressed before that: then it says what is missing.
  const ready = () => save.classList.toggle("is-ready", name.value.trim() !== "" && primary.selected().length > 0);
  form.addEventListener("input", ready);
  form.addEventListener("change", ready);
  ready();
  return form;
}

// "3 workouts, 1 template and the current session": what a custom exercise is used by (see getExerciseUsage).
function describeUsage(usage) {
  const parts = [
    usage.workouts > 0 ? formatCount(usage.workouts, "workout") : null,
    usage.templates > 0 ? formatCount(usage.templates, "template") : null,
    usage.planned ? "the current session" : null,
    usage.catalogConflict ? "the exercise library's records" : null,
  ].filter(Boolean);
  return parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

// The remove question under a custom row. It says before the tap whether the exercise will be deleted (nothing
// uses it) or hidden. removeCustomExercise decides again when it writes; if that differs, the notice says so.
function removeConfirm(ctx, exercise, usage) {
  const log = ctx.state.log;
  const { logger } = ctx.services;
  const willHide = usage.used;
  const question = willHide
    ? `Hide "${exercise.name}"? It is used in ${describeUsage(usage)}, so it is not deleted. `
      + "It leaves the exercise list and search, and stays in your history, templates and backups."
    : `Delete "${exercise.name}"? It isn't used in any workout, template or the current session, so it is removed for good.`;
  return h(
    "div",
    { class: "confirm", role: "alertdialog", "aria-label": willHide ? "Confirm hide exercise" : "Confirm delete exercise", "data-region": "confirm-remove-custom", "data-enter": `confirm-remove-custom:${exercise.id}` },
    h("p", {}, question),
    button(willHide ? "Hide exercise" : "Delete exercise", {
      class: "danger",
      "data-action": "confirm-remove-custom",
      onClick: () => perform(ctx, async () => {
        log.confirmRemove = null;
        const outcome = await logger.removeCustomExercise(exercise.id);
        dropPickerCache(log);
        ctx.state.focus = '[data-field="search"]';
        if (outcome === "hidden") {
          log.restoreOffer = { id: exercise.id, name: exercise.name };
          log.notice = willHide
            ? `Hid "${exercise.name}".`
            : `Hidden instead of deleted: "${exercise.name}" is now used in ${describeUsage(await logger.getExerciseUsage(exercise.id))}.`;
        } else {
          log.notice = willHide
            ? `Deleted instead of hidden: nothing uses "${exercise.name}" any more, so it was removed for good.`
            : `Deleted "${exercise.name}".`;
        }
      }),
    }),
    button("Keep exercise", {
      "data-action": "cancel-remove-custom",
      onClick: () => {
        Object.assign(log, { confirmRemove: null, pickerReuse: reusePicker(log) });
        askPickerFocus(ctx, menuButtonFor(exercise.id));
        return ctx.rerender();
      },
    }),
  );
}

// Closes the picker's three-dot menu, with focus back on its button (Escape inside the menu, or anywhere in the sheet).
function closePickerMenu(ctx, exerciseId) {
  const log = ctx.state.log;
  Object.assign(log, { pickerMenuId: null, pickerReuse: reusePicker(log) });
  askPickerFocus(ctx, menuButtonFor(exerciseId));
  return ctx.rerender();
}

// The three-dot menu of a custom row: Edit exercise and Remove exercise. Escape closes it.
function customMenu(ctx, exercise) {
  const log = ctx.state.log;
  const closeMenu = () => closePickerMenu(ctx, exercise.id);
  return h(
    "div",
    {
      class: "menu",
      role: "menu",
      "data-enter": `pick-menu:${exercise.id}`,
      onKeydown: (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        closeMenu();
      },
    },
    button("Edit exercise", {
      class: "menu-item",
      role: "menuitem",
      "data-action": "edit-custom",
      "data-exercise-id": exercise.id,
      "aria-label": `Edit ${exercise.name}`,
      onClick: () => {
        Object.assign(log, { pickerMenuId: null, confirmRemove: null, addingCustom: false, editingCustom: exercise, pickerReuse: reusePicker(log) });
        ctx.state.focus = '[data-field="custom-name"]';
        return ctx.rerender();
      },
    }),
    button("Remove exercise", {
      class: "menu-item",
      role: "menuitem",
      "data-action": "remove-custom",
      "data-exercise-id": exercise.id,
      "aria-label": `Remove ${exercise.name}`,
      onClick: () => perform(ctx, async () => {
        const usage = await ctx.services.logger.getExerciseUsage(exercise.id);
        Object.assign(log, { pickerMenuId: null, confirmRemove: { exercise, usage }, pickerReuse: reusePicker(log) });
        askPickerFocus(ctx, '[data-action="cancel-remove-custom"]');
      }),
    }),
  );
}

// Escape in the sheet closes the innermost open thing only: the three-dot menu, then the edit (or add) form or the
// remove question, then the sheet. The form, the question and the sheet close through their own Cancel or Keep button,
// so Escape takes exactly the path a tap would.
function closeInnermost(ctx, panel) {
  const log = ctx.state.log;
  if (log.pickerMenuId !== null) return closePickerMenu(ctx, log.pickerMenuId);
  const inner = panel.querySelector('[data-action="cancel-edit-custom"], [data-action="cancel-custom"], [data-action="cancel-remove-custom"]');
  return (inner ?? panel.querySelector('[data-action="cancel-picker"]'))?.click();
}

// A filter for the picker: a chip with a menu of the ids, shown with formatLabel; its X clears it. The
// hidden select keeps the value; value() is the chosen id or null. menu: { open(chip, name, ids, value, choose), close }.
function filterChip(label, field, ids, selected, menu, onChange) {
  const select = h(
    "select",
    { "data-field": field, hidden: true, "aria-hidden": "true", tabindex: "-1", onChange: () => { draw(); return onChange(); } },
    h("option", { value: "" }, "Any"),
    ids.map((id) => h("option", { value: id, selected: id === selected }, formatLabel(id))),
  );
  const pick = (id) => {
    select.value = id;
    select.dispatchEvent(new Event("change"));
  };
  const text = h("span", {});
  const chip = button([text, swap(svgIcon("chevron", { size: 16 }), svgIcon("close", { size: 14 }))], {
    class: "filter-chip", "data-action": field, "aria-haspopup": "listbox", "aria-expanded": "false",
    onClick: (event) => menu.toggle(chip, label, ids, select.value, pick, event.detail === 0),
  });
  const clear = button("", { class: "filter-clear", "data-action": `clear-${field}`, "aria-label": `Any ${label.toLowerCase()}`, onClick: (event) => { pick(""); if (event.detail === 0) chip.focus({ preventScroll: true }); } });
  const element = h("div", { class: "filter", "data-filter": field }, chip, clear, select);
  function draw() {
    const on = select.value !== "";
    const words = on ? formatLabel(select.value) : label;
    const next = element.nextElementSibling;
    const was = next?.getBoundingClientRect().left;
    if (text.textContent !== words) {
      text.textContent = words;
      if (element.isConnected) play(text, { opacity: [0, 1], filter: ["blur(3px)", "blur(0)"] }, MS.menu);
    }
    chip.classList.toggle("is-on", on);
    chip.setAttribute("aria-label", on ? `${label}: ${words}` : label);
    clear.hidden = !on;
    const moved = next ? was - next.getBoundingClientRect().left : 0;
    if (Math.abs(moved) > 1) play(next, { transform: [`translateX(${moved}px)`, "none"] }, MS.move);
  }
  draw();
  return { element, value: () => select.value || null };
}

// The one menu the filters share. It grows out of its chip from 95% and goes back into it. It lives only in this drawing
// of the sheet, and a redraw nobody asked for waits while it is open (app.js).
function filterMenu() {
  const list = h("div", { class: "filter-menu", role: "listbox", hidden: true });
  const guard = h("div", { class: "filter-guard", "aria-hidden": "true", hidden: true, onClick: () => close() });
  let owner = null;
  // byKey: opened without a pointer, so focus moves into the menu. A tap leaves focus alone: no ring, no keyboard change.
  function toggle(chip, label, ids, value, choose, byKey) {
    if (owner === chip) return close();
    owner = chip;
    chip.setAttribute("aria-expanded", "true");
    list.setAttribute("aria-label", label);
    list.replaceChildren(...ids.map((id) => button([formatLabel(id), id === value ? svgIcon("check", { size: 18 }) : ""], {
      role: "option", "data-action": "filter-option", "data-value": id, "aria-selected": String(id === value), onClick: () => { close(); choose(id); },
    })));
    stopMotion(list);
    list.hidden = guard.hidden = false;
    const at = chip.getBoundingClientRect();
    const pane = list.parentElement.getBoundingClientRect();
    const left = Math.min(at.left - pane.left, pane.width - list.offsetWidth - 16);
    hold(list, { left: `${left}px`, top: `${at.bottom - pane.top + 8}px`, maxHeight: `${Math.max(132, Math.min(364, pane.bottom - at.bottom - 40))}px`, transformOrigin: `${at.left - pane.left + at.width / 2 - left}px -8px` });
    play(list, { opacity: [0, 1], transform: ["scale(0.95)", "none"] }, MS.menu);
    const current = list.querySelector('[aria-selected="true"]');
    list.scrollTop = current === null ? 0 : current.offsetTop - 44;
    if (byKey) (current ?? list.firstElementChild).focus({ preventScroll: true });
  }
  function close() {
    if (owner === null) return;
    owner.setAttribute("aria-expanded", "false");
    if (list.contains(list.ownerDocument.activeElement)) owner.focus({ preventScroll: true });
    owner = null;
    guard.hidden = true;
    const leaving = play(list, { opacity: [1, 0], transform: ["none", "scale(0.95)"] }, exitMs(MS.menu), "ease-in");
    if (leaving === null) list.hidden = true;
    else leaving.onfinish = () => { if (owner === null) list.hidden = true; };
  }
  list.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      (event.key === "ArrowDown" ? event.target.nextElementSibling : event.target.previousElementSibling)?.focus();
    }
  });
  return { elements: [guard, list], toggle, close, isOpen: () => owner !== null };
}

// What the next drawing removes (the sheet, or with form: true only the form) is shown once more as it leaves, see
// showLeaving. `inside` is anything in the sheet.
function leaveNext(log, inside, { form = false, travels = null, ticked = travels !== null } = {}) {
  const part = form ? inside : inside.closest(".sheet");
  // Where it is now: a tap can come while the sheet is still sliding up, and it leaves from there.
  const look = (css) => part.ownerDocument.defaultView.getComputedStyle(part.querySelector(css));
  const at = form ? null : { y: new DOMMatrix(look(".sheet-panel").transform).m42, dim: look(".sheet-backdrop").opacity };
  log.leaving = { part, form, at, travels, ticked, scrolls: scrollsIn(part) };
  if (form) log.paneBack = true;
}
function showLeaving(log, view) {
  const { leaving } = log;
  log.leaving = null;
  // Nothing left: the step failed and the same sheet, or form, was drawn again.
  if (leaving === null || view.querySelector(leaving.form ? ".custom-form" : ".sheet") !== null) return;
  const { part, form, at, travels, ticked } = leaving;
  const host = view.ownerDocument.body;
  const wait = ticked ? 140 : 0; // the tick is seen before the sheet goes
  if (form) {
    const frame = h("div", { class: "sheet" }, h("div", { class: "sheet-panel picker" }, part));
    leaveBehind(frame, leaving.scrolls, host, exitMs(MS.pane), () => play(part, { transform: ["none", "translateX(100%)"] }, exitMs(MS.pane), SHEET, { fill: "forwards" }));
    return;
  }
  const ms = exitMs(MS.sheet);
  leaveBehind(part, leaving.scrolls, host, wait + ms, () => {
    play(part.querySelector(".sheet-panel"), { transform: [`translateY(${at.y}px)`, "translateY(105%)"] }, ms, SHEET, { delay: wait, fill: "both" });
    play(part.querySelector(".sheet-backdrop"), { opacity: [at.dim, 0] }, ms, SHEET, { delay: wait, fill: "both" });
  });
  if (travels === null) return;
  const goal = view.querySelector(`.entry[data-exercise-id="${CSS.escape(travels.id)}"] h3`);
  if (goal === null || !travel(travels.name, travels.from, goal, wait)) return;
  part.querySelector(travels.was)?.classList.add("has-left");
  // A new card's set comes up once the name has passed over its place.
  const sets = goal.closest(".entry").querySelector(".sets");
  if (sets.children.length === 1) play(sets, { opacity: [0, 1] }, 220, OUT, { delay: wait + 140, fill: "backwards" });
}

function picker(ctx, lines) {
  const log = ctx.state.log;
  const { logger } = ctx.services;
  const search = h("input", {
    type: "search",
    "data-field": "search",
    "aria-label": "Search exercises",
    placeholder: "Name, muscle or equipment",
    autocomplete: "off",
    autocorrect: "off",
    spellcheck: "false",
    enterkeyhint: "search",
    value: log.query,
  });
  // Anything that changes the results starts again from the first page.
  const narrow = (why) => {
    clearSearch.hidden = search.value === "";
    log.limit = PICKER_PAGE;
    log.pickerGroup = null;
    list.scrollTop = 0; // new results start at the top
    return refreshList(why);
  };
  const clearSearch = button(svgIcon("close", { size: 14 }), {
    class: "round-button search-clear", "data-action": "clear-search", "aria-label": "Clear the search", hidden: log.query === "",
    onClick: () => {
      search.value = "";
      search.focus();
      return narrow("filter");
    },
  });
  const menu = filterMenu();
  const muscle = filterChip("Muscle", "filter-muscle", ALL_MUSCLES, log.muscle, menu, () => narrow("filter"));
  const equipment = filterChip("Equipment", "filter-equipment", ALL_EQUIPMENT, log.equipment, menu, () => narrow("filter"));
  // data-state is "loading" until refreshList has drawn the fresh rows ("ready"); a cached draw is still "loading".
  const list = h("ul", { class: "pick-list pick-list--rows", "data-region": "exercise-list", "data-state": "loading", "data-no-pull": "" });

  // A custom row also gets a three-dot menu and, when
  // asked, the remove question under it. Built-in and catalog rows have no menu.
  // group: set on the last row a group shows when it has more variations; its button opens and closes them.
  // place: "r", "x" or "v" (recent, in the list, a variation), so a row is told apart from the same exercise elsewhere.
  const row = (exercise, group = null, place = "x") => {
    const key = `${place}:${exercise.id}`;
    if (!exercise.isCustom) return h("li", { "data-row": key, "data-flow": `row:${key}` }, group === null ? pickButton(exercise) : h("div", { class: "pick-row" }, pickButton(exercise), variationsButton(group)));
    const open = log.pickerMenuId === exercise.id;
    const item = h("li", { "data-row": key, "data-flow": `row:${key}` }, h(
      "div",
      { class: "pick-row" },
      pickButton(exercise),
      button("⋮", {
        class: "menu-button",
        "data-action": "pick-menu",
        "data-exercise-id": exercise.id,
        "aria-label": `Options for ${exercise.name}`,
        "aria-haspopup": "menu",
        "aria-expanded": String(open),
        onClick: () => {
          Object.assign(log, { pickerMenuId: open ? null : exercise.id, confirmRemove: null, pickerReuse: reusePicker(log) });
          if (!open) askPickerFocus(ctx, `[data-action="edit-custom"][data-exercise-id="${exercise.id}"]`);
          return ctx.rerender();
        },
      }),
    ));
    if (open) item.append(customMenu(ctx, exercise));
    if (log.confirmRemove?.exercise.id === exercise.id) item.append(removeConfirm(ctx, exercise, log.confirmRemove.usage));
    return item;
  };

  let lastShown = null; // while drawing: the variation that leads its group because it was logged last
  const pickButton = (exercise) => button(
    [
      h("span", { class: "pick-icon" }, swap(svgIcon(equipmentIcon(exercise.equipment), { size: 24 }), svgIcon("check", { size: 24 }))), // decoration, no text
      h("span", { class: "pick-name" }, markMatches(exercise.name, search.value)),
      h(
        "span",
        { class: "pick-meta" },
        [
          exercise.id === lastShown ? "Last used" : null,
          ...exercise.primaryMuscles.map(formatLabel),
          exercise.equipment ? formatLabel(exercise.equipment) : null,
          exercise.isCustom ? "Custom" : null,
        ].filter(Boolean).join(" · "),
      ),
    ],
    {
      class: "pick",
      "data-action": "pick-exercise",
      "data-exercise-id": exercise.id,
      onClick: ({ currentTarget: picked }) => perform(ctx, async () => {
        picked.classList.add("is-picked");
        pulse(picked.querySelector(".pick-icon"));
        leaveNext(log, picked, { travels: { id: exercise.id, name: exercise.name, from: placeOf(picked.querySelector(".pick-name")), was: ".is-picked .pick-name" } });
        await addPicked(ctx, exercise.id);
        Object.assign(log, { ...closedPicker(), query: "", muscle: "", equipment: "", limit: PICKER_PAGE });
        ctx.askPickerFocus(null);
      }),
    },
  );

  // "+12" beside a row: the other variations of the same kind of exercise, opened under it.
  const variationsButton = ({ group, more }) => {
    const count = `${more.length} more ${more.length === 1 ? "variation" : "variations"}`;
    return button([h("span", { class: "pick-count", "aria-hidden": "true" }, `+${more.length}`), svgIcon("chevron", { size: 16 })], {
      class: "pick-variations",
      "data-action": "pick-variations",
      "data-exercise-id": group,
      "data-count": count, // aria-label and aria-expanded: showOpen
      onClick: () => {
        log.pickerGroup = log.pickerGroup === group ? null : group;
        redrawRows();
      },
    });
  };

  // "Showing 50 of 775" with a button for the next page, when there are more results than rows drawn.
  const moreRow = (shown, total) => h(
    "li",
    { class: "pick-more", "data-region": "pick-more" },
    h("span", { class: "muted" }, `Showing ${shown} of ${total}. Search or filter to narrow it down.`),
    button(`Show ${PICKER_PAGE} more`, {
      class: "small",
      "data-action": "pick-more",
      onClick: () => {
        log.limit += PICKER_PAGE;
        return refreshList("filter");
      },
    }),
  );

  const groupHeading = (text) => h("li", { class: "pick-group", "data-region": "pick-group", "data-row": `h:${text}` }, text);
  const startCustom = (name) => {
    Object.assign(log, { addingCustom: true, customName: name, pickerMenuId: null, confirmRemove: null, pickerReuse: reusePicker(log) });
    return ctx.rerender();
  };
  // Nothing found: what was typed can become an exercise of the user's own.
  const nothingFound = () => {
    const typed = search.value.trim();
    return h("li", { class: "pick-none muted" }, h("p", {}, "No exercises match."), typed === "" ? null : button(`Create “${typed}”`, { class: "primary", "data-action": "create-typed", onClick: () => startCustom(typed) }));
  };

  // The exercises used most recently, read once per opening of the picker. If the read fails there is no Recent group.
  let recentRead = null;
  const readRecent = () => (recentRead ??= logger.findRecentExercises().catch(() => []));
  // When each exercise was last logged, read once per opening too; without it every group shows its usual variation.
  let lastRead = null;
  const readLastUsed = () => (lastRead ??= logger.findLastUsed().catch(() => new Map()));

  // All exercises, read once per drawing of the picker: any change to one draws a new picker (dropPickerCache).
  let allRead = null;
  const readExercises = () => (allRead ??= logger.readExercises());

  // The library note and the cache key both depend on this, so it is read before the first drawing.
  const libraryStatus = ctx.services.catalog ? ctx.services.catalog.getStatus() : "ready";
  // The cached rows are drawn only for the same query, filters, page size and library state.
  const cacheKey = () => JSON.stringify([log.query, log.muscle, log.equipment, log.limit, libraryStatus]);

  // results: one entry per kind of exercise (groupExercises). Recent is its own group above the list, not part of the
  // 50-row page. Below it, a row that would only repeat a recent exercise is left out; one with more variations stays.
  let drawn = { results: [], recent: [], lastUsed: new Map() };
  // A row in the same state as before is the same element: it stays on screen untouched and only its marked letters change.
  // So typing never rebuilds, repaints or blinks the rows that still match. key -> { item, state, words }.
  let kept = new Map();
  let fresh = new Map();
  const keep = (key, state, make) => {
    const words = search.value.trim();
    const known = kept.get(key);
    const entry = known !== undefined && known.state === state ? known : { item: make(), state, words };
    if (entry.words !== words) {
      for (const name of entry.item.querySelectorAll(".pick-name")) name.replaceChildren(...[markMatches(name.textContent, words)].flat());
      entry.words = words;
    }
    fresh.set(key, entry);
    return entry.item;
  };
  // A row with its three-dot menu or a question open is always made anew.
  const keepRow = (exercise, group = null, place = "x") => {
    const busy = log.pickerMenuId === exercise.id || log.confirmRemove?.exercise.id === exercise.id;
    const state = busy ? Symbol("busy") : JSON.stringify([exercise.name, exercise.primaryMuscles, exercise.equipment, exercise.isCustom, exercise.id === lastShown, group?.group, group?.more.length]);
    return keep(`${place}:${exercise.id}`, state, () => row(exercise, group, place));
  };
  const groupRows = ({ group, shown, more }) => {
    const open = more.length > 0 && log.pickerGroup === group;
    lastShown = more.length + shown.length > 1 && drawn.lastUsed.has(shown[0].id) ? shown[0].id : null;
    const rows = shown.map((exercise, i) => keepRow(exercise, more.length > 0 && i === shown.length - 1 ? { group, more } : null));
    lastShown = null;
    if (open) {
      rows.push(keep(`open:${group}`, more.map((exercise) => exercise.id).join(), () =>
        h("li", { class: "pick-open", "data-region": "pick-open" }, h("ul", { "aria-label": `More of ${group}` }, more.map((exercise) => row(exercise, null, "v"))))));
    }
    return rows;
  };
  const showOpen = () => {
    for (const item of list.querySelectorAll(".pick-variations")) {
      const open = item.dataset.exerciseId === log.pickerGroup;
      item.setAttribute("aria-expanded", String(open));
      item.setAttribute("aria-label", `${open ? "Hide" : "Show"} ${item.dataset.count} of ${item.dataset.exerciseId}`);
    }
  };
  const drawRows = (results, recent, lastUsed, why = null) => {
    const before = why !== null && why !== "fast" ? measureRows(list) : null;
    fresh = new Map();
    drawn = { results, recent, lastUsed };
    const recentIds = new Set(recent.map((exercise) => exercise.id));
    const rest = recent.length === 0 ? results : results.filter(({ shown, more }) => more.length > 0 || !shown.every((exercise) => recentIds.has(exercise.id)));
    const shown = rest.slice(0, log.limit);
    const left = recent.length + rest.length;
    syncChildren(list, results.length === 0
      ? [nothingFound()]
      : [
        ...(recent.length === 0 ? [] : [
          keep("h:Recent", "", () => groupHeading("Recent")),
          ...recent.map((exercise) => keepRow(exercise, null, "r")),
          ...(rest.length === 0 ? [] : [keep("h:All", "", () => groupHeading("All exercises"))]),
        ]),
        ...shown.flatMap(groupRows),
        ...(rest.length > shown.length ? [moreRow(recent.length + shown.length, left)] : []),
      ]);
    kept = fresh;
    showOpen();
    if (before !== null && list.isConnected) arriveRows(list, before, why);
    if (why === "fast") for (const item of list.children) stopMotion(item); // at speed nothing moves: it would flicker
  };
  // Opening or closing the variations changes no result: the rows stay, and one block comes or goes between them.
  const redrawRows = () => {
    const before = measureRows(list);
    const was = list.querySelector(".pick-open:not(.is-folding)");
    const top = list.scrollTop;
    drawRows(drawn.results, drawn.recent, drawn.lastUsed);
    list.scrollTop = top;
    const now = list.querySelector(".pick-open:not(.is-folding)");
    foldRows(list, before, now === was ? null : now, was !== null && !was.isConnected ? was : null);
    // Variations opened low on the screen glide up to where they can be seen.
    const head = list.querySelector('.pick-variations[aria-expanded="true"]')?.closest("li");
    const box = list.getBoundingClientRect();
    const under = head ? head.getBoundingClientRect().top - box.top : 0;
    if (under > box.height * 0.6) list.scrollBy({ top: under - 60, behavior: isStill(list) ? "auto" : "smooth" });
  };

  // The scrollTop the last cache-eligible tap remembered. Taken now, so any other redraw (reuse false) or a changed
  // cache key leaves nothing behind. It is applied once rows are drawn and the list is in the page: by app.js
  // (afterAttach) for the cached draw, or by refreshList if it had to draw first. Later fresh draws keep the current one.
  // A picker already superseded by a newer render touches nothing: the newer one takes the value.
  const current = ctx.isCurrent();
  const keptKey = log.pickerCache?.key;
  let want = current && log.pickerReuse && (keptKey === undefined || keptKey === cacheKey()) ? log.pickerScroll : null;
  if (current) log.pickerScroll = null;
  const restoreScroll = () => {
    if (want === null || !list.isConnected || list.childElementCount === 0) return;
    list.scrollTop = want;
    want = null;
  };
  if (current) log.pickerRemember = () => { if (list.isConnected) log.pickerScroll = list.scrollTop; };
  ctx.afterAttach(restoreScroll);

  let latest = 0;
  async function refreshList(why = null) {
    const mine = ++latest;
    list.dataset.state = "loading";
    const epoch = log.pickerEpoch;
    const filters = { muscle: muscle.value(), equipment: equipment.value() };
    const plain = search.value.trim() === "" && !filters.muscle && !filters.equipment; // Recent only for the unfiltered list
    const [results, recent, lastUsed] = await Promise.all([logger.findExerciseGroups(search.value, filters, readLastUsed(), readExercises()), plain ? readRecent() : [], readLastUsed()]);
    if (mine !== latest) return; // a newer search is already on its way
    // A newer render has started (its picker does not exist yet): this one is about to be replaced, and must
    // not draw, cache, or take the focus request that the newer render now owns (ctx.takePickerFocus).
    if (!ctx.isCurrent()) return;
    Object.assign(log, { query: search.value, muscle: filters.muscle ?? "", equipment: filters.equipment ?? "" });
    // Focus on a control in the rows being replaced would drop to the page (where Escape misses the sheet).
    const active = list.ownerDocument.activeElement;
    const held = list.contains(active) ? controlKey(active) : null;
    const entering = log.pickerEntering;
    log.pickerEntering = false;
    drawRows(results, recent, lastUsed, entering ? "open" : why);
    restoreScroll();
    list.dataset.state = "ready";
    // Kept for the next redraw only if no exercise changed since this read began.
    log.pickerCache = epoch === log.pickerEpoch ? { key: cacheKey(), results, recent, lastUsed } : null;
    log.pickerReuse = false;
    // Focus asked for inside the list (ctx.rerender cannot: the rows did not exist yet). A row that is no longer
    // drawn (an edited name that no longer matches the search, say) sends it to the search field.
    // Only the render that owns the request may use it (askPickerFocus). A render with a focus target of its own
    // (state.focus, the Edit form's name field) drops the request instead of moving focus away from that target.
    const focusSelector = ctx.takePickerFocus();
    if (focusSelector !== null && !ctx.ownFocus) {
      const target = list.querySelector(focusSelector) ?? search;
      if (list.isConnected) target.focus();
      else requestAnimationFrame(() => target.focus());
    } else if (held !== null && !list.contains(list.ownerDocument.activeElement)) {
      ((held && list.querySelector(held)) || search).focus({ preventScroll: true }); // gone from the new rows: the search field
    }
  }
  // A letter after a pause moves the rows; letters typed at speed change them in place.
  let typedAt = -Infinity;
  search.addEventListener("input", () => {
    const now = performance.now();
    const fast = now - typedAt < TYPING_PAUSE_MS;
    typedAt = now;
    return narrow(fast ? "fast" : "type");
  });
  // A redraw caused by a tap inside the picker draws the rows it already had at once, so the page does not shrink
  // (and scroll back up) while the fresh read is under way. Any other redraw reads first, as before.
  const cached = log.pickerReuse && log.pickerCache?.key === cacheKey() ? log.pickerCache : null;
  if (!log.pickerReuse) log.pickerCache = null;
  if (cached !== null) drawRows(cached.results, cached.recent, cached.lastUsed);
  refreshList();

  // Only if the app has a library service (src/ui/main.js passes one): a note while the library loads or if it could not load.
  const libraryNote = libraryStatus === "failed"
    ? h("p", { class: "muted", "data-region": "catalog-status" }, "The full exercise library could not be loaded. Apogee will try again the next time it opens.")
    : libraryStatus === "syncing"
      ? h("p", { class: "muted", "data-region": "catalog-status" }, "Loading the exercise library…")
      : null;

  // gone: the sheet has already left the screen under a finger (pullToClose), so there is nothing to show leaving.
  const closeSheet = (gone = false) => {
    if (!gone) leaveNext(log, list);
    Object.assign(log, closedPicker());
    ctx.askPickerFocus(null);
    ctx.state.focus = '[data-action="choose-exercise"]'; // back to the button that opened the sheet
    return ctx.rerender();
  };
  const bar = h(
    "div",
    { class: "sheet-bar sheet-bar--pull" },
    h("h2", {}, "Exercises"),
    button("Create", { class: "pill-button", "data-action": "add-custom", "aria-label": "Create an exercise", onClick: () => startCustom(search.value.trim()) }),
    button(svgIcon("close", { size: 18 }), { class: "round-button", "data-action": "cancel-picker", "aria-label": "Close", onClick: () => closeSheet() }),
  );
  const toTop = button(svgIcon("up", { size: 20 }), {
    class: "round-button to-top", "data-action": "list-top", "aria-label": "Back to the top of the list", inert: true,
    onClick: () => list.scrollTo({ top: 0, behavior: isStill(list) ? "auto" : "smooth" }),
  });
  list.addEventListener("scroll", () => {
    const far = list.scrollTop > 900;
    toTop.classList.toggle("is-shown", far);
    toTop.inert = !far;
  }, { passive: true });
  const form = log.editingCustom !== null ? customForm(ctx, log.editingCustom) : log.addingCustom ? customForm(ctx) : null;
  const browse = h(
    "div",
    { class: `sheet-pane browse${log.paneBack && form === null ? " is-back" : ""}`, inert: form !== null },
    bar,
    lines,
    h("div", { class: "search" }, svgIcon("search", { size: 20 }), search, clearSearch),
    h("div", { class: "pick-filters" }, muscle.element, equipment.element),
    libraryNote,
    list,
    toTop,
    menu.elements,
  );
  log.paneBack = false;
  trackTouch(browse, ".filter-chip");
  const panel = h("section", { class: "card sheet-panel picker", role: "dialog", "aria-modal": "true", "aria-label": "Choose exercise" }, browse, form);
  pullToClose(bar, panel, () => closeSheet(true));
  return panel;
}

// A name with the typed words picked out where a word of the name starts with one.
function markMatches(name, query) {
  const words = query.trim().split(/\s+/).filter(Boolean).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length === 0) return name;
  const parts = [];
  let from = 0;
  for (const match of name.matchAll(new RegExp(`(^|[\\s(-])(${words.join("|")})`, "gi"))) {
    const at = match.index + match[1].length;
    parts.push(name.slice(from, at), h("b", {}, match[2]));
    from = at + match[2].length;
  }
  return parts.length === 0 ? name : [...parts, name.slice(from)];
}

function addExerciseArea(ctx, session, lines) {
  const log = ctx.state.log;
  // The picker is a modal bottom sheet. Its X, Escape, a tap on the backdrop and pulling its top down close it; with the form
  // open the backdrop does nothing, so a stray tap never loses what was typed. The sheet
  // and its key handler are built again with every drawing, so the trap is always on the sheet that is on screen.
  // The button that opens it stays in the page under it, so the page is whole when the sheet is pulled away.
  const opener = button(session.blocks.length === 0 ? "Choose exercise" : "Add exercise", {
    class: session.status.kind !== "none" || session.blocks.length > 0 ? "add-exercise" : "primary wide choose-empty",
    "data-action": "choose-exercise",
    "data-flow": "choose-exercise",
    onClick: () => {
      Object.assign(log, { pickerOpen: true, pickerEntering: true });
      askPickerFocus(ctx, '[data-field="search"]'); // not in the list, so refreshList falls back to the search field
      return ctx.rerender();
    },
  });
  if (!log.pickerOpen) return { opener, sheet: null };
  const panel = picker(ctx, lines);
  const sheet = h(
    "div",
    {
      class: "sheet",
      "data-region": "picker-sheet",
      "data-no-pull": "",
      "data-enter": "picker-sheet",
      onKeydown: (event) => {
        if (event.key === "Tab") trapTab(panel, event);
        if (event.key !== "Escape" || event.target.closest('[role="menu"]')) return; // the menu's own Escape closes it
        event.preventDefault();
        closeInnermost(ctx, panel);
      },
    },
    h("div", { class: "sheet-backdrop", "aria-hidden": "true", onClick: () => { if (panel.querySelector(".custom-form") === null) panel.querySelector('[data-action="cancel-picker"]').click(); } }),
    panel,
  );
  return { opener, sheet };
}

export async function renderLogView(ctx) {
  const log = ctx.state.log;
  let sheet = null;
  const kept = sheetFocusKey(); // read now, while the sheet being replaced is still on the page
  // First, so a drawing that fails or shows no sheet still lets go of the page. Focus that was inside the old sheet
  // goes to the same control in the new one (or the search field), never to the page behind.
  ctx.afterAttach(() => {
    holdPage(sheet);
    if (log.joined !== null) {
      const { joined } = log;
      log.joined = null;
      showJoined(ctx, view.closest("#view").parentElement, joined);
    }
    showLeaving(log, view);
    if (kept === null || sheet === null || !sheet.isConnected || sheet.contains(sheet.ownerDocument.activeElement)) return;
    const search = '[data-field="search"]';
    (sheet.querySelector(kept || search) ?? sheet.querySelector(search))?.focus({ preventScroll: true });
  });
  stopTicker(ctx);
  stopElapsed(ctx);
  if (log.titleSave !== null) await log.titleSave; // a title just typed is saved before the session is read
  const session = await ctx.services.logger.getSession();
  // The nothing-planned Finish question is shown only while it still applies, worked out from this drawing's session:
  // an open (not stale) workout, at least one logged set, nothing planned, and no tab change since it opened. Once it
  // stops applying it is dropped, so it never comes back by itself.
  const open = session.status.kind !== "none" && session.status.kind !== "stale";
  if (ctx.state.enter || !open || session.plannedCount > 0 || session.loggedCount === 0) log.confirmFinishLogged = false;
  // The unchecked-sets question is dropped the same way once nothing is left unchecked.
  if (!open || session.plannedCount === 0) log.confirmFinish = false;
  const templates = await ctx.services.logger.listTemplates();
  const month = session.status.kind === "none" && session.blocks.length === 0 ? await ctx.services.logger.getMonth() : null;
  const view = h("section", { class: "view", "aria-label": "New", "data-flows": "" });
  // The notice and the error line: drawn inside the picker sheet while it is open (the page behind it is inert, and
  // "Show it again" must stay reachable), otherwise at the top of the view.
  const inSheet = log.pickerOpen && session.status.kind !== "stale";
  // A drawing with no picker uses up its picker focus request: carried on, it would fire on a later picker nobody asked
  // focus for (the picker coming back after Continue on a stale workout). A newer render already has its own copy.
  if (!inSheet) ctx.takePickerFocus();
  const lines = [];
  // What is drawn here is used up only once it is on the page: a drawing that a newer one replaces (a number saved in the
  // same tap as the check after it) would take the message along unseen.
  const said = { notice: log.notice, error: log.error, offer: log.restoreOffer };
  ctx.afterAttach(() => {
    if (log.notice === said.notice) log.notice = null;
    if (log.error === said.error) log.error = null;
    if (log.restoreOffer === said.offer) log.restoreOffer = null;
  });

  if (log.notice) {
    const offer = log.restoreOffer; // after a hide: the exercise can come straight back
    lines.push(h(
      "p",
      { class: "notice", role: "status", "data-region": "notice", "data-enter": `notice:${log.notice}` },
      log.notice,
      offer === null ? null : [" ", button("Show it again", {
        class: "small",
        "data-action": "restore-hidden",
        "data-exercise-id": offer.id,
        onClick: () => perform(ctx, async () => {
          await ctx.services.logger.restoreCustomExercise(offer.id);
          log.notice = `"${offer.name}" is back in the exercise list.`;
          ctx.state.focus = log.pickerOpen ? '[data-field="search"]' : '[data-action="choose-exercise"]';
        }),
      })],
    ));
  }
  if (log.error) lines.push(h("p", { class: "error", role: "alert", "data-region": "view-error", "data-enter": `view-error:${log.error}` }, log.error));
  const drawing = session.status.kind !== "none" || session.blocks.length > 0; // a workout, or one that is planned
  if (!inSheet && (!drawing || session.status.kind === "stale")) view.append(...lines);

  // Templates are for starting: they come last while nothing is in progress, and are not drawn during a workout.
  if (session.status.kind === "stale") {
    view.append(staleCard(ctx, session));
    if (templates.length > 0) view.append(templatesSection(ctx, templates));
    return view;
  }
  log.timer = session.timer;
  const card = currentCard(ctx, session, inSheet ? [] : lines);
  view.append(card);
  const area = addExerciseArea(ctx, session, inSheet ? lines : []);
  view.append(area.opener);
  if (session.status.kind === "none") {
    if (templates.length > 0) view.append(templatesSection(ctx, templates));
    // Last, under what starts a workout; gone as soon as an exercise is chosen.
    if (month !== null) view.append(monthSection(month));
  }
  sheet = area.sheet ?? (open ? workoutQuestion(ctx, session) : null);
  if (sheet !== null) view.append(sheet);
  if (card.elapsed) startElapsed(ctx, card.elapsed, session.workout.startedAt);
  // Only a timer that is still running gets a ticker; an expired one is already done.
  if (session.timer !== null && isRunning(session.timer, session.nowMs)) startTicker(ctx, view, session.timer);
  return view;
}
