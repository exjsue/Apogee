// The Log tab: the session's exercises with their set rows, the exercise picker
// and the workout actions. Only builds elements and passes input to the logger.
// Parsing, validation and every decision happen in src/app and src/domain.

import { h, button, exerciseHeading, setMark } from "./dom.js";
import { svgIcon, equipmentIcon } from "./svg-icon.js";
import { setNumbers } from "../domain/workout-plan.js";
import { ALL_MUSCLES, ALL_EQUIPMENT, NAME_MAX_LENGTH } from "../domain/model.js";
import { formatLabel, formatSetWeight, formatDateTime, formatCount, formatSetLine } from "../domain/format.js";
import { NAME_TAKEN } from "../domain/exercise-names.js";
import { isRunning } from "../domain/rest-timer.js";
import { exerciseBlocks, startTicker, stopTicker, perform } from "./set-rows.js";
import { elapsedElement, startElapsed, stopElapsed } from "./elapsed.js";

// How many rows the picker draws at a time. With the whole exercise library the list has hundreds of rows, and
// drawing all of them on every keystroke is slow; the screen says how many more there are.
const PICKER_PAGE = 50;

export const freshLogState = () => ({
  pickerOpen: false,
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
  pickerRemember: null, // set by the live picker: stores its list's scrollTop in pickerScroll
  pickerEpoch: 0, // raised whenever an exercise changes, so a read that started before it cannot fill the cache
  error: null,
  notice: null,
  restoreOffer: null, // { id, name }: the notice after a hide offers "Show it again"
  confirmDiscard: false,
  confirmFinish: false,
  confirmFinishLogged: false, // the Finish question when nothing is planned; dropped by renderLogView once it no longer applies
  confirmDeleteSetId: null,
  renamingTemplateId: null,
  titleSave: null, // the save of a typed workout title still running; the next drawing waits for it
  confirmDeleteTemplateId: null,
  editingRestId: null,
  activeSetId: null, // the unchecked set last typed in (activeSetId in set-rows.js)
  templateMenuId: null, // the template whose Rename and Delete are shown
  editingSetId: null, // the checked set whose edit form is open
  menuExerciseId: null,
  menuFocusId: null, // the exercise whose three-dot button takes focus in the next drawing
  reorderExerciseId: null, // the exercise whose sets show move up / move down buttons
  editingDefaultFor: null,
  seen: null, // the rows of the last drawing, so only what changed animates
  stopTicker: null,
  stopElapsed: null, // stops the elapsed-time clock of the open workout
});

// What closing the picker resets: its menu, edit form and remove question. Its pending focus is cancelled with
// ctx.askPickerFocus(null) next to each use.
const closedPicker = () => ({ pickerOpen: false, pickerGroup: null, pickerMenuId: null, editingCustom: null, confirmRemove: null, pickerCache: null, pickerReuse: false, pickerScroll: null, pickerRemember: null });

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
    if (element.dataset.sheetInert !== undefined) continue;
    element.inert = true;
    element.dataset.sheetInert = "";
  }
  if (root !== null && !root.ownerDocument.body.classList.contains(SHEET_OPEN)) root.ownerDocument.body.classList.add(SHEET_OPEN);
  heldRoot = root;
}
export const releasePage = () => holdPage(null);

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

// Tab and Shift+Tab wrap inside the sheet's panel (everything outside it is inert as well).
const FOCUSABLE = "button, input, select, textarea, a[href], [tabindex]";
function trapTab(panel, event) {
  const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0);
  if (items.length === 0) return;
  const active = panel.ownerDocument.activeElement;
  const edge = event.shiftKey ? items[0] : items[items.length - 1];
  if (active !== edge && panel.contains(active)) return;
  event.preventDefault();
  (event.shiftKey ? items[items.length - 1] : items[0]).focus();
}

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

function discardConfirm(ctx, setCount) {
  const log = ctx.state.log;
  return h(
    "div",
    { class: "confirm", role: "alertdialog", "aria-label": "Confirm discard", "data-enter": "confirm-discard" },
    h("p", {}, `Discard this workout and its ${formatCount(setCount, "set")}? This cannot be undone.`),
    button("Discard workout", {
      class: "danger",
      "data-action": "confirm-discard",
      onClick: () => perform(ctx, async () => {
        await ctx.services.logger.discardWorkout();
        Object.assign(log, { confirmDiscard: false, notice: "Workout discarded." });
      }),
    }),
    button("Keep workout", {
      "data-action": "keep-workout",
      onClick: () => {
        log.confirmDiscard = false;
        return ctx.rerender();
      },
    }),
  );
}

function finishConfirm(ctx, plannedCount) {
  const log = ctx.state.log;
  const keep = () => {
    log.confirmFinish = false;
    ctx.state.focus = '[data-action="finish"]';
    return ctx.rerender();
  };
  return h(
    "div",
    {
      class: "confirm",
      role: "alertdialog",
      "aria-label": "Confirm finish",
      "data-region": "confirm-finish",
      "data-enter": "confirm-finish",
      onKeydown: (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        keep();
      },
    },
    h("p", {}, `Finish this workout? ${formatCount(plannedCount, "unchecked set")} will be removed. Only checked sets are kept.`),
    button("Finish and remove them", {
      class: "primary",
      "data-action": "confirm-finish",
      onClick: () => perform(ctx, async () => {
        try {
          await ctx.services.logger.finishWorkout({ removeUnchecked: true });
        } catch (error) {
          ctx.state.focus = '[data-action="cancel-finish"]'; // as in the nothing-planned question: focus stays inside, so Escape closes it
          throw error;
        }
        Object.assign(log, { confirmFinish: false, notice: "Workout finished. It is in History." });
      }),
    }),
    button("Keep going", { "data-action": "cancel-finish", onClick: keep }),
  );
}

// Finish with nothing planned: a summary of what will be saved (the sets as the History row counts them, warm-ups
// excluded). Not modal: Escape on it or Keep logging closes it, with focus back on Finish.
function finishLoggedConfirm(ctx, session) {
  const log = ctx.state.log;
  const exercises = session.workout.entries.filter((entry) => entry.sets.length > 0).length;
  const keep = () => {
    log.confirmFinishLogged = false;
    ctx.state.focus = '[data-action="finish"]';
    return ctx.rerender();
  };
  return h(
    "div",
    {
      class: "confirm",
      role: "alertdialog",
      "aria-label": "Confirm finish",
      "data-region": "confirm-finish-logged",
      "data-enter": "confirm-finish-logged",
      onKeydown: (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        keep();
      },
    },
    h("p", {}, `Finish workout? ${formatCount(exercises, "exercise")}, ${formatCount(session.workingCount, "set")}`),
    button("Finish workout", {
      class: "primary",
      "data-action": "confirm-finish-logged",
      onClick: () => perform(ctx, async () => {
        try {
          await ctx.services.logger.finishWorkout();
        } catch (error) {
          ctx.state.focus = '[data-action="keep-logging"]'; // the question is drawn again with the error: focus stays in it, so Escape still closes it
          throw error;
        }
        Object.assign(log, { confirmFinishLogged: false, notice: "Workout finished. It is in History." });
      }),
    }),
    button("Keep logging", { "data-action": "keep-logging", onClick: keep }),
  );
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

function currentCard(ctx, session) {
  const log = ctx.state.log;
  const started = session.status.kind !== "none";
  const empty = !started && session.blocks.length === 0; // nothing open and nothing planned: the centred empty state
  const card = h("section", { class: empty ? "card empty-state" : "card workout", "aria-label": "Current workout" });
  if (empty) card.append(svgIcon("dumbbell", { size: 48, class: "empty-icon" })); // decoration only
  // The title row: with a workout open, the live elapsed time is at its right, an element of its own
  // with a reserved width, so a changing time cannot reflow the row.
  const elapsed = started ? elapsedElement(session.workout.startedAt) : null;
  // A workout can be named once one is open or exercises are planned: the title is then typed in where it stands.
  const canName = !empty;
  card.append(h(
    "div",
    { class: "card-head" },
    h(
      "h2",
      { tabindex: "-1", "data-region": "current-heading" }, // focus lands here after Start
      canName ? titleField(ctx, session.name ?? "") : "Current workout",
    ),
    elapsed,
    started ? finishButton(ctx, session) : null,
  ));
  if (!started) {
    card.append(h("p", { class: "muted" }, "No workout in progress. Checking your first set starts one."));
  } else {
    // Two nowrap pieces, the second with a reserved width, so the line wraps (or not) the same way
    // for "0 sets", "1 set" and "12 sets".
    card.append(h(
      "p",
      { class: "muted started-line", "data-region": "started" },
      h("span", {}, `Started ${formatDateTime(session.workout.startedAt)}`),
      " ",
      h("span", { class: "started-count" }, `· ${formatCount(session.workingCount, "set")}`),
    ));
    card.elapsed = elapsed;
    if (session.loggedCount === 0 && session.plannedCount === 0) card.append(h("p", { class: "muted" }, "No sets yet."));
  }
  const blocks = exerciseBlocks(ctx, session.blocks, lastLoggedExercise(session));
  if (!started) {
    card.append(blocks);
    return card;
  }
  // Finish is in the title row, so its question is drawn right under it, above the exercises.
  if (log.confirmFinish && session.plannedCount > 0) {
    card.append(finishConfirm(ctx, session.plannedCount), blocks);
    return card;
  }
  if (log.confirmFinishLogged) {
    card.append(finishLoggedConfirm(ctx, session), blocks);
    return card;
  }
  card.append(blocks);
  return card;
}

// Finish sits in the title row, which stays at the top of the screen while the exercises scroll. While a question is
// open the button is gone, as before.
function finishButton(ctx, session) {
  const log = ctx.state.log;
  if (log.confirmDiscard || (log.confirmFinish && session.plannedCount > 0) || log.confirmFinishLogged) return null;
  return button("Finish", {
    class: "finish-button",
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

// Discard, at the very end of the New tab: the quiet one of the two, out of the way of logging.
function discardButton(ctx) {
  const log = ctx.state.log;
  return button("Discard workout", {
    class: "quiet-danger",
    "data-action": "discard",
    onClick: () => {
      log.confirmDiscard = true;
      ctx.state.focus = '[data-action="keep-workout"]'; // which also scrolls the question into sight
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
  const back = selectorFor("rename-template", template.id);
  return h(
    "form",
    {
      class: "name-form",
      "data-enter": `rename-template:${template.id}`,
      onSubmit: async (event) => {
        event.preventDefault();
        if (!name.value.trim()) {
          error.textContent = "Give the template a name.";
          error.hidden = false;
          return name.focus();
        }
        try {
          const saved = await ctx.services.logger.renameTemplate(template.id, name.value);
          log.renamingTemplateId = null;
          log.notice = `Renamed to "${saved.name}".`;
          ctx.state.focus = back;
          await ctx.rerender();
        } catch (caught) {
          error.textContent = caught.message;
          error.hidden = false;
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
  const item = h(
    "li",
    {},
    h("span", { class: "pick-name" }, template.name),
    h("span", { class: "pick-meta" }, h("span", { class: "visually-hidden" }, " · "), count),
  );
  if (log.renamingTemplateId === template.id) {
    item.append(renameForm(ctx, template, label));
    return item;
  }
  if (log.confirmDeleteTemplateId === template.id) {
    item.append(deleteTemplateConfirm(ctx, template, isLast));
    return item;
  }
  // Start beside the name; Rename and Delete behind the three-dot button, opened in place under the row.
  const menuOpen = log.templateMenuId === template.id;
  const menu = h(
    "div",
    { class: "actions template-menu", hidden: !menuOpen },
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
        for (const other of event.currentTarget.closest("ul").querySelectorAll(".template-menu")) other.hidden = other !== menu || !opening;
        for (const other of event.currentTarget.closest("ul").querySelectorAll('[data-action="template-menu"]')) other.setAttribute("aria-expanded", String(opening && other === event.currentTarget));
      },
    }),
    menu,
  );
  item.classList.add("template-row");
  return item;
}

// Only drawn when there is at least one template.
function templatesSection(ctx, templates) {
  return h(
    "section",
    { class: "card", "aria-label": "Templates", "data-region": "templates" },
    h("h2", { tabindex: "-1", "data-region": "templates-heading" }, "Templates"),
    h("ul", { class: "history-list" }, templates.map((template) => templateItem(ctx, template, templates.length === 1))),
  );
}

// How much of a set a secondary muscle counts for, in the words the weight buttons show.
const WEIGHT_WORDS = [[0.25, "Quarter"], [0.5, "Half"], [0.75, "Three quarters"], [1, "Full"]];

// Four buttons for how much of a working set one muscle counts for; chosen holds the pick for every muscle.
function weightChoice(value, label, chosen) {
  const buttons = WEIGHT_WORDS.map(([weight, words]) => button(words, {
    class: "weight-button",
    "data-action": "secondary-weight",
    "data-muscle": value,
    "data-weight": String(weight),
    "aria-pressed": String(chosen.get(value) === weight),
    "aria-label": `${label} weight, ${weight} of a set`,
    onClick: () => {
      chosen.set(value, weight);
      for (const other of buttons) other.setAttribute("aria-pressed", String(other.dataset.weight === String(weight)));
    },
  }));
  return h("div", { class: "weight-choice", role: "group", "aria-label": `${label} weight` }, buttons);
}

// A group of checkboxes, `checked` ticked to begin with; selected() returns the ticked values. With `weights` (the
// stored secondaryWeights, {} for none) each ticked value also shows a weight choice, starting at 0.5 where there is
// no stored weight, and weights() returns { value: weight } for the ticked values.
function checkboxGroup(legend, values, group, checked = [], weights = null) {
  const chosen = new Map(values.map((value) => [value, weights?.[value] ?? 0.5]));
  const inputs = values.map((value) => h("input", { type: "checkbox", value, "data-group": group, checked: checked.includes(value) }));
  const rows = values.map((value, index) => {
    const label = h("label", { class: "check" }, inputs[index], formatLabel(value));
    if (weights === null) return label;
    const choice = weightChoice(value, formatLabel(value), chosen);
    choice.hidden = !inputs[index].checked;
    inputs[index].addEventListener("change", () => {
      choice.hidden = !inputs[index].checked;
    });
    return h("div", { class: "weight-row" }, label, choice);
  });
  const element = h("fieldset", { class: "checks" }, h("legend", {}, legend), rows);
  const selected = () => inputs.filter((input) => input.checked).map((input) => input.value);
  return { element, selected, weights: () => Object.fromEntries(selected().map((value) => [value, chosen.get(value)])) };
}

// The ids the form offers, plus any the record already has that it does not offer (an id a later model adds and
// an older form does not list, say), so a save never drops one.
const offered = (base, has) => [...base, ...has.filter((id) => !base.includes(id))];

// The custom form's primary-muscle checkboxes, for the Strong import (src/ui/strong-view.js), so the muscle list is
// offered from one place. `group` is the data-group of its boxes.
export const primaryMusclePicker = (group, checked = []) => checkboxGroup("Primary muscles (at least one)", offered(ALL_MUSCLES, checked), group, checked);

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
    value: editing ? existing.name : undefined,
  });
  const has = (field) => (editing ? existing[field] : []);
  // Every id the model accepts (ALL_MUSCLES, ALL_EQUIPMENT), neck and abductors included.
  const muscles = offered(ALL_MUSCLES, [...has("primaryMuscles"), ...has("secondaryMuscles")]);
  const primary = checkboxGroup("Primary muscles (at least one)", muscles, "primary", has("primaryMuscles"));
  const secondary = checkboxGroup("Secondary muscles", muscles, "secondary", has("secondaryMuscles"), (editing ? existing.secondaryWeights : null) ?? {});
  const equipment = checkboxGroup("Equipment", offered(ALL_EQUIPMENT, has("equipmentTags")), "equipment", has("equipmentTags"));
  const error = h("p", { class: "error", role: "alert", hidden: true, "data-region": "custom-error" });
  const close = () => Object.assign(log, { addingCustom: false, editingCustom: null });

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
        await logger.addSet(hidden.id);
        Object.assign(log, { pickerOpen: false, notice: `"${hidden.name}" is back in the exercise list and added.` });
      }
    }),
  });

  async function refuse(caught) {
    const hidden = caught.code === NAME_TAKEN && caught.hiddenExerciseId
      ? (await logger.listHiddenCustomExercises().catch(() => [])).find((exercise) => exercise.id === caught.hiddenExerciseId)
      : undefined;
    if (hidden === undefined) error.replaceChildren(caught.message);
    else error.replaceChildren(`You have a hidden exercise named "${hidden.name}". `, showAgain(hidden));
    error.hidden = false;
  }

  const fields = () => ({
    name: name.value,
    primaryMuscles: primary.selected(),
    secondaryMuscles: secondary.selected(),
    equipmentTags: equipment.selected(),
    // No secondary muscle, no weights: nothing to store.
    secondaryWeights: secondary.selected().length > 0 ? secondary.weights() : undefined,
  });
  const form = h(
    "form",
    {
      class: "custom-form",
      "data-enter": editing ? `edit-custom:${existing.id}` : "add-custom",
      onSubmit: async (event) => {
        event.preventDefault();
        if (!name.value.trim()) {
          error.replaceChildren("Give the exercise a name.");
          error.hidden = false;
          return name.focus();
        }
        try {
          if (editing) {
            const saved = await logger.updateCustomExercise(existing.id, fields());
            dropPickerCache(log);
            close();
            Object.assign(log, { notice: `Saved "${saved.name}".`, error: null });
            askPickerFocus(ctx, menuButtonFor(saved.id));
          } else {
            const saved = await logger.addCustomExercise(fields());
            dropPickerCache(log);
            await logger.addSet(saved.id);
            Object.assign(log, { pickerOpen: false, addingCustom: false, notice: `Added "${saved.name}".`, error: null });
          }
          await ctx.rerender();
        } catch (caught) {
          await refuse(caught);
        }
      },
    },
    h("h3", {}, editing ? "Edit exercise" : "Add custom exercise"),
    editing
      ? h(
        "p",
        { class: "muted", "data-region": "edit-custom-notice" },
        "Changes apply everywhere this exercise appears, including past workouts: a new name shows in History, "
        + "and changed muscles change how past sets count on the Body tab.",
      )
      : null,
    h("label", { class: "field" }, h("span", {}, "Name"), name),
    primary.element,
    secondary.element,
    equipment.element,
    error,
    h(
      "div",
      { class: "actions" },
      h("button", { type: "submit", class: "primary", "data-action": editing ? "save-edit-custom" : "save-custom" }, editing ? "Save changes" : "Save exercise"),
      button("Cancel", {
        "data-action": editing ? "cancel-edit-custom" : "cancel-custom",
        onClick: () => {
          log.pickerReuse = reusePicker(log); // nothing was saved, so the rows on screen are still right
          close();
          if (editing) askPickerFocus(ctx, menuButtonFor(existing.id));
          return ctx.rerender();
        },
      }),
    ),
  );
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

// A drop-down filter for the picker: "Any" or one of the ids, shown with formatLabel. value() is the chosen id or null.
function filterSelect(label, field, ids, selected, onChange) {
  const select = h(
    "select",
    { "data-field": field, onChange },
    h("option", { value: "" }, "Any"),
    ids.map((id) => h("option", { value: id, selected: id === selected }, formatLabel(id))),
  );
  return { element: h("label", { class: "field" }, h("span", {}, label), select), value: () => select.value || null };
}

function picker(ctx, lines) {
  const log = ctx.state.log;
  const { logger } = ctx.services;
  const search = h("input", {
    type: "search",
    "data-field": "search",
    "aria-label": "Search exercises",
    placeholder: "Search by name, muscle or equipment",
    autocomplete: "off",
    value: log.query,
  });
  // Anything that changes the results starts again from the first page.
  const narrow = () => {
    log.limit = PICKER_PAGE;
    log.pickerGroup = null;
    list.scrollTop = 0; // new results start at the top
    return refreshList();
  };
  const muscle = filterSelect("Muscle", "filter-muscle", ALL_MUSCLES, log.muscle, narrow);
  const equipment = filterSelect("Equipment", "filter-equipment", ALL_EQUIPMENT, log.equipment, narrow);
  // data-state is "loading" until refreshList has drawn the fresh rows ("ready"); a cached draw is still "loading".
  const list = h("ul", { class: "pick-list pick-list--rows", "data-region": "exercise-list", "data-state": "loading", "data-no-pull": "" });

  // A custom row also gets the three-dot menu (the Log tab's pattern, see blockHeader in set-rows.js) and, when
  // asked, the remove question under it. Built-in and catalog rows have no menu.
  // group: set on the last row a group shows when it has more variations; its button opens and closes them.
  const row = (exercise, group = null) => {
    if (!exercise.isCustom) return h("li", {}, group === null ? pickButton(exercise) : h("div", { class: "pick-row" }, pickButton(exercise), variationsButton(group)));
    const open = log.pickerMenuId === exercise.id;
    const item = h("li", {}, h(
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
      h("span", { class: "pick-icon" }, svgIcon(equipmentIcon(exercise.equipment), { size: 24 })), // decoration, no text
      h("span", { class: "pick-name" }, exercise.name),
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
      onClick: () => perform(ctx, async () => {
        await logger.addSet(exercise.id); // the exercise joins the session with one unchecked row
        Object.assign(log, { ...closedPicker(), query: "", muscle: "", equipment: "", limit: PICKER_PAGE });
        ctx.askPickerFocus(null);
      }),
    },
  );

  // "+12" beside a row: the other variations of the same kind of exercise, opened under it.
  const variationsButton = ({ group, more }) => {
    const open = log.pickerGroup === group;
    const count = `${more.length} more ${more.length === 1 ? "variation" : "variations"}`;
    return button([h("span", { class: "pick-count", "aria-hidden": "true" }, `+${more.length}`), h("span", { class: "pick-caret", "aria-hidden": "true" })], {
      class: "pick-variations",
      "data-action": "pick-variations",
      "data-exercise-id": group,
      "aria-label": `${open ? "Hide" : "Show"} ${count} of ${group}`,
      "aria-expanded": String(open),
      onClick: () => {
        log.pickerGroup = open ? null : group;
        return redrawRows();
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
        return refreshList();
      },
    }),
  );

  const groupHeading = (text) => h("li", { class: "pick-group", "data-region": "pick-group" }, text);

  // The exercises used most recently, read once per opening of the picker. If the read fails there is no Recent group.
  let recentRead = null;
  const readRecent = () => (recentRead ??= logger.findRecentExercises().catch(() => []));
  // When each exercise was last logged, read once per opening too; without it every group shows its usual variation.
  let lastRead = null;
  const readLastUsed = () => (lastRead ??= logger.findLastUsed().catch(() => new Map()));

  // The library note and the cache key both depend on this, so it is read before the first drawing.
  const libraryStatus = ctx.services.catalog ? ctx.services.catalog.getStatus() : "ready";
  // The cached rows are drawn only for the same query, filters, page size and library state.
  const cacheKey = () => JSON.stringify([log.query, log.muscle, log.equipment, log.limit, libraryStatus]);

  // results: one entry per kind of exercise (groupExercises). Recent is its own group above the list, not part of the
  // 50-row page. Below it, a row that would only repeat a recent exercise is left out; one with more variations stays.
  let drawn = { results: [], recent: [], lastUsed: new Map() };
  const groupRows = ({ group, shown, more }) => {
    const open = more.length > 0 && log.pickerGroup === group;
    lastShown = more.length + shown.length > 1 && drawn.lastUsed.has(shown[0].id) ? shown[0].id : null;
    const rows = shown.map((exercise, i) => row(exercise, more.length > 0 && i === shown.length - 1 ? { group, more } : null));
    lastShown = null;
    if (open) rows.push(h("li", { class: "pick-open", "data-region": "pick-open" }, h("ul", { "aria-label": `More of ${group}` }, more.map((exercise) => row(exercise)))));
    return rows;
  };
  const drawRows = (results, recent, lastUsed) => {
    drawn = { results, recent, lastUsed };
    const recentIds = new Set(recent.map((exercise) => exercise.id));
    const rest = recent.length === 0 ? results : results.filter(({ shown, more }) => more.length > 0 || !shown.every((exercise) => recentIds.has(exercise.id)));
    const shown = rest.slice(0, log.limit);
    list.replaceChildren(...(results.length === 0
      ? [h("li", { class: "muted" }, "No exercises match.")]
      : [
        ...(recent.length === 0 ? [] : [groupHeading("Recent"), ...recent.map((exercise) => row(exercise)), ...(rest.length === 0 ? [] : [groupHeading("All exercises")])]),
        ...shown.flatMap(groupRows),
        ...(rest.length > shown.length ? [moreRow(recent.length + shown.length, recent.length + rest.length)] : []),
      ]));
  };
  // Opening or closing the variations changes no result: the same rows again, with focus back on the button.
  const redrawRows = () => {
    const active = list.ownerDocument.activeElement;
    const held = list.contains(active) ? controlKey(active) : null;
    const top = list.scrollTop;
    drawRows(drawn.results, drawn.recent, drawn.lastUsed);
    list.scrollTop = top;
    if (held) list.querySelector(held)?.focus({ preventScroll: true });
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
  async function refreshList() {
    const mine = ++latest;
    list.dataset.state = "loading";
    const epoch = log.pickerEpoch;
    const filters = { muscle: muscle.value(), equipment: equipment.value() };
    const plain = search.value.trim() === "" && !filters.muscle && !filters.equipment; // Recent only for the unfiltered list
    const [results, recent, lastUsed] = await Promise.all([logger.findExerciseGroups(search.value, filters, readLastUsed()), plain ? readRecent() : [], readLastUsed()]);
    if (mine !== latest) return; // a newer search is already on its way
    // A newer render has started (its picker does not exist yet): this one is about to be replaced, and must
    // not draw, cache, or take the focus request that the newer render now owns (ctx.takePickerFocus).
    if (!ctx.isCurrent()) return;
    Object.assign(log, { query: search.value, muscle: filters.muscle ?? "", equipment: filters.equipment ?? "" });
    // Focus on a control in the rows being replaced would drop to the page (where Escape misses the sheet).
    const active = list.ownerDocument.activeElement;
    const held = list.contains(active) ? controlKey(active) : null;
    drawRows(results, recent, lastUsed);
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
  search.addEventListener("input", narrow);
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

  const panel = h(
    "section",
    { class: "card picker--sheetlike sheet-panel", role: "dialog", "aria-modal": "true", "aria-label": "Choose exercise" },
    h("h2", {}, "Choose exercise"),
    lines,
    search,
    h("div", { class: "pick-filters" }, muscle.element, equipment.element),
    libraryNote,
    list,
  );
  if (log.editingCustom !== null) {
    panel.append(customForm(ctx, log.editingCustom));
  } else if (log.addingCustom) {
    panel.append(customForm(ctx));
  } else {
    panel.append(h(
      "div",
      { class: "actions" },
      button("Add custom exercise", {
        "data-action": "add-custom",
        onClick: () => {
          Object.assign(log, { addingCustom: true, pickerMenuId: null, confirmRemove: null, pickerReuse: reusePicker(log) });
          return ctx.rerender();
        },
      }),
      button("Cancel", {
        "data-action": "cancel-picker",
        onClick: () => {
          Object.assign(log, closedPicker());
          ctx.askPickerFocus(null);
          ctx.state.focus = '[data-action="choose-exercise"]'; // back to the button that opened the sheet
          return ctx.rerender();
        },
      }),
    ));
  }
  return panel;
}

function addExerciseArea(ctx, session, lines) {
  const log = ctx.state.log;
  // The picker is a modal bottom sheet. The backdrop has no handler: only Cancel and Escape close the sheet. The sheet
  // and its key handler are built again with every drawing, so the trap is always on the sheet that is on screen.
  if (log.pickerOpen) {
    const panel = picker(ctx, lines);
    return h(
      "div",
      {
        class: "sheet",
        "data-region": "picker-sheet",
        "data-no-pull": "",
        onKeydown: (event) => {
          if (event.key === "Tab") trapTab(panel, event);
          if (event.key !== "Escape" || event.target.closest('[role="menu"]')) return; // the menu's own Escape closes it
          event.preventDefault();
          closeInnermost(ctx, panel);
        },
      },
      h("div", { class: "sheet-backdrop", "aria-hidden": "true" }),
      panel,
    );
  }
  return button(session.blocks.length === 0 ? "Choose exercise" : "Add exercise", {
    class: session.status.kind === "none" && session.blocks.length === 0 ? "primary wide choose-empty" : "primary wide",
    "data-action": "choose-exercise",
    onClick: () => {
      log.pickerOpen = true;
      askPickerFocus(ctx, '[data-field="search"]'); // not in the list, so refreshList falls back to the search field
      return ctx.rerender();
    },
  });
}

export async function renderLogView(ctx) {
  const log = ctx.state.log;
  let sheet = null;
  const kept = sheetFocusKey(); // read now, while the sheet being replaced is still on the page
  // First, so a drawing that fails or shows no sheet still lets go of the page. Focus that was inside the old sheet
  // goes to the same control in the new one (or the search field), never to the page behind.
  ctx.afterAttach(() => {
    holdPage(sheet);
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
  const view = h("section", { class: "view", "aria-label": "New" });
  // The notice and the error line: drawn inside the picker sheet while it is open (the page behind it is inert, and
  // "Show it again" must stay reachable), otherwise at the top of the view.
  const inSheet = log.pickerOpen && session.status.kind !== "stale";
  // A drawing with no picker uses up its picker focus request: carried on, it would fire on a later picker nobody asked
  // focus for (the picker coming back after Continue on a stale workout). A newer render already has its own copy.
  if (!inSheet) ctx.takePickerFocus();
  const lines = [];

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
    log.notice = null;
  }
  log.restoreOffer = null;
  if (log.error) {
    lines.push(h("p", { class: "error", role: "alert", "data-region": "view-error", "data-enter": `view-error:${log.error}` }, log.error));
    log.error = null;
  }
  if (!inSheet) view.append(...lines);

  // Templates are for starting: they come last while nothing is in progress, and are not drawn during a workout.
  if (session.status.kind === "stale") {
    view.append(staleCard(ctx, session));
    if (templates.length > 0) view.append(templatesSection(ctx, templates));
    return view;
  }
  const card = currentCard(ctx, session);
  view.append(card);
  const area = addExerciseArea(ctx, session, inSheet ? lines : []);
  if (log.pickerOpen) sheet = area;
  view.append(area);
  if (session.status.kind === "none") {
    if (templates.length > 0) view.append(templatesSection(ctx, templates));
  } else if (log.confirmDiscard) view.append(discardConfirm(ctx, session.loggedCount));
  else if (!log.confirmFinish && !log.confirmFinishLogged) view.append(discardButton(ctx));
  if (card.elapsed) startElapsed(ctx, card.elapsed, session.workout.startedAt);
  // Only a timer that is still running gets a ticker; an expired one is already done.
  if (session.timer !== null && isRunning(session.timer, session.nowMs)) startTicker(ctx, view, session.timer);
  return view;
}
