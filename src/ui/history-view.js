// The History tab: finished workouts, newest first, with a detail that can be deleted.

import { h, button, exerciseHeading, setMark } from "./dom.js";
import { formatSetWeight, formatDateTime, formatDateParts, formatCount, formatSetDuration, formatSetLine, formatEffort, formatElapsed, secondsFromDigits, RIR_CHOICES } from "../domain/format.js";
import { isWarmupSet, setNumbers } from "../domain/workout-plan.js";
import { isTimedByDefault } from "../domain/timed-exercises.js";
import { draftFromWorkout, localDate, isTimedDraft, setDraftTimed } from "../domain/workout-edit.js";
import { WEIGHT_UNITS, NAME_MAX_LENGTH, NOTES_MAX_LENGTH } from "../domain/model.js";
import { bestSet } from "../domain/best-set.js";
import { supersetUnits, supersetGroups } from "../domain/superset.js";
import { flowing, flowKeys, isStill, showError, clearsError } from "./motion.js";
import { svgIcon } from "./svg-icon.js";
import { openSheet, sheetGroup, sheetRow, sheetButton } from "./action-sheet.js";
import { weightNote } from "../domain/per-side.js";
import { openInputPad, syncInputPad, closePad } from "./number-pad.js";
import { swipeRows, slideOff } from "./swipe-row.js";

// editing: null, or { original, draft, start, error, leaving } while a finished workout is edited (Back sets it to null).
// start is the draft as it was opened, to tell whether anything changed; leaving: the question about unsaved changes is open.
export const freshHistoryState = () => ({ detailId: null, savingTemplate: false, editing: null, notice: null, error: null, listScroll: 0, scrollTo: null });

// Where the page is scrolled to once the next drawing is in it: the top of a workout that opens, and the row it was opened
// from on the way back.
const scroller = (view) => view.ownerDocument.scrollingElement;

// The key of a set in the edit draft, the same for as long as the draft lives (a new set has no id yet).
const draftKeys = new WeakMap();
let lastDraftKey = 0;
function draftKey(set) {
  if (!draftKeys.has(set)) draftKeys.set(set, ++lastDraftKey);
  return draftKeys.get(set);
}

const EXERCISE_RESULTS = 8; // how many matches the Add exercise search shows

// Edit mode for a finished workout: the draft lives in history.editing and nothing is stored until Save, which
// the logger checks and writes in one transaction (saveWorkoutEdit). Typing updates the draft without a redraw;
// adding or deleting redraws from it.
function editView(ctx) {
  const history = ctx.state.history;
  const editing = history.editing;
  const { draft } = editing;
  const redraw = () => ctx.rerender();
  const leave = () => {
    history.editing = null;
    history.scrollTo = 0;
    ctx.state.focus = '[data-action="workout-menu"]';
    return redraw();
  };
  const back = button(svgIcon("back", { size: 20 }), {
    class: "round-button",
    "aria-label": "Back without saving",
    "data-action": "cancel-past-edit",
    onClick: () => {
      if (JSON.stringify(draft) === editing.start) return leave();
      Object.assign(editing, { leaving: true, error: null });
      ctx.state.focus = '[data-action="keep-past-edit"]';
      return redraw();
    },
  });
  const save = button("Save", {
    class: "pill-button",
    "data-action": "save-past-edit",
    onClick: async () => {
      editing.leaving = false;
      try {
        await ctx.services.logger.saveWorkoutEdit(editing.original, draft);
        history.editing = null;
        history.scrollTo = 0;
        history.notice = "Workout saved.";
        ctx.state.focus = '[data-action="workout-menu"]';
      } catch (error) {
        editing.error = error.message; // the draft is kept, so the value can be fixed
      }
      return redraw();
    },
  });
  const question = !editing.leaving ? null : h(
    "div",
    { class: "confirm", role: "alertdialog", "aria-label": "Unsaved changes", "data-region": "confirm-discard", "data-enter": "confirm-discard" },
    h("p", {}, "Leave without saving your changes?"),
    button("Discard changes", { class: "danger-outline", "data-action": "discard-past-edit", onClick: leave }),
    button("Keep editing", {
      "data-action": "keep-past-edit",
      onClick: () => {
        editing.leaving = false;
        ctx.state.focus = '[data-action="cancel-past-edit"]';
        return redraw();
      },
    }),
  );
  const blankSet = (unit, timed) => ({ id: null, reps: "", weight: "", unit, isWarmup: false, rir: "", ...(timed ? { time: "" } : {}) });
  // A set added under another one is like it: its unit, and a time or reps.
  const setAfter = (last, timed = false) => blankSet(last?.unit ?? ctx.unit, last === undefined ? timed : isTimedDraft(last));
  const clock = (seconds) => (/^\d+$/.test(seconds) ? formatElapsed(0, Number(seconds) * 1000) : seconds);
  const view = h(
    "section",
    { class: "view edit-page", "aria-label": "Workout detail", "data-flows": "", "data-page": "edit", "data-depth": "2" },
    // Stays at the top while the page scrolls, with what a tap on it has to say.
    h(
      "div",
      { class: "edit-bar" },
      h("div", { class: "edit-bar-row" }, back, h("h2", {}, "Edit workout"), save),
      question,
      editing.error ? h("p", { class: "error", role: "alert", "data-region": "past-edit-error" }, editing.error) : null,
    ),
    h(
      "div",
      { class: "past-card past-fields" },
      h("label", { class: "past-field" }, h("span", {}, "Name"), h("input", {
        type: "text", "data-field": "past-name", value: draft.name, placeholder: "Optional", maxlength: NAME_MAX_LENGTH, autocomplete: "off",
        onInput: (event) => { draft.name = event.target.value; },
      })),
      h("label", { class: "past-field" }, h("span", {}, "Date"), h("input", {
        type: "date", "data-field": "past-date", value: draft.date, max: localDate(new Date().toISOString()),
        onInput: (event) => { draft.date = event.target.value; },
      })),
      noteArea("Workout note", "past-note", draft),
    ),
  );

  // Each set is a line like the New tab's: tap a number for the number pad, the set's number for warm-up, swipe to delete.
  const rows = new Map(); // the set's line -> what the pad and the swipe need
  const rootOf = () => view.closest("#view").parentElement;
  const setLine = (entry, set, number, setIndex) => {
    const name = number === null ? "warm-up set" : `set ${number}`;
    const amount = isTimedDraft(set) ? "time" : "reps";
    const key = draftKey(set);
    const remove = async (line) => {
      closePad();
      await slideOff(line);
      const at = entry.sets.indexOf(set);
      if (at < 0) return;
      entry.sets.splice(at, 1);
      return redraw();
    };
    const toggleWarmup = (isWarmup) => { set.isWarmup = isWarmup; return redraw(); }; // renumbers the sets
    const about = (field) => () => ({
      name: number === null ? "Warm-up set" : `Set ${number}`, isWarmup: set.isWarmup, unit: set.unit,
      // Next goes on to the reps or the time, and from there back to a weight that is still empty.
      next: field === "weight" ? inputs[amount] : set.weight === "" ? inputs.weight : null,
      toggleWarmup: () => toggleWarmup(!set.isWarmup),
      remove: () => remove(line),
    });
    const numberField = (field, label) => {
      const open = () => openInputPad(rootOf(), inputs[field], field, about(field));
      return h("input", {
        class: "past-input", type: "text", inputmode: "none", autocomplete: "off", "aria-label": label, placeholder: "\u2013",
        "data-field": `past-${field}`, "data-pad": "", "data-pad-key": `${key}:${field}`, value: field === "time" ? clock(set.time) : set[field],
        onInput: (event) => {
          const typed = event.target.value;
          const digits = typed.replace(/\D/g, "").slice(-6);
          set[field] = field !== "time" ? typed : digits === "" ? "" : String(secondsFromDigits(digits)); // a time is kept in seconds
        },
        onBlur: () => { if (field === "time") inputs.time.value = clock(set.time); }, // "0:90" reads 1:30 once it is left
        onFocus: open,
        onClick: open,
      });
    };
    const inputs = { weight: numberField("weight", "Weight"), [amount]: numberField(amount, amount === "time" ? "Time" : "Reps") };
    const line = h(
      "li",
      { class: "past-set set-row", "data-flow": `past-set:${key}`, "data-warmup": set.isWarmup ? "true" : null },
      h(
        "div",
        { class: "set-swipe" },
        button(h("span", {}, "Delete"), {
          class: "set-delete",
          "data-action": "past-delete-set",
          "aria-label": `Delete ${name} of ${entry.exerciseName}`,
          onClick: () => { entry.sets.splice(setIndex, 1); closePad(); return redraw(); },
        }),
        h(
          "div",
          { class: "set-main" },
          h("label", { class: "past-num" }, h("input", {
            type: "checkbox", class: "visually-hidden", "data-field": "past-warmup", checked: set.isWarmup,
            "aria-label": `Warm-up, ${name} of ${entry.exerciseName}`,
            onChange: (event) => toggleWarmup(event.target.checked),
          }), h("span", { "aria-hidden": "true" }, number === null ? "W" : String(number))),
          h(
            "div",
            { class: "past-cell" },
            inputs.weight,
            h(
              "select",
              { class: "past-unit", "aria-label": "Unit", "data-field": "past-unit", onChange: (event) => { set.unit = event.target.value; } },
              WEIGHT_UNITS.map((unit) => h("option", { value: unit, selected: unit === set.unit }, unit)),
            ),
          ),
          h("div", { class: "past-cell" }, inputs[amount], h(
            "select",
            {
              class: "past-unit", "aria-label": "Reps or time", "data-field": "past-kind",
              onChange: (event) => { closePad(); setDraftTimed(set, event.target.value === "time"); return redraw(); },
            },
            ["reps", "time"].map((kind) => h("option", { value: kind, selected: kind === amount }, kind)),
          )),
          // RIR, optional and only beside reps; an imported RPE is kept as it is and not shown here.
          amount === "time" ? h("span", { class: "past-rir-room" }) : h(
            "select",
            {
              class: `past-rir${set.rir === "" || set.rir === undefined ? "" : " is-set"}`, "aria-label": "Reps in reserve", "data-field": "past-rir",
              onChange: (event) => { set.rir = event.target.value; event.target.classList.toggle("is-set", set.rir !== ""); },
            },
            h("option", { value: "", selected: set.rir === "" || set.rir === undefined }, "RIR"),
            RIR_CHOICES.map(([value, label]) => h("option", { value: String(value), selected: String(value) === set.rir }, `RIR ${label}`)),
          ),
        ),
      ),
    );
    rows.set(line, { remove: () => remove(line), inputs, about, key });
    return line;
  };

  draft.entries.forEach((entry, entryIndex) => {
    const numbers = setNumbers(entry.sets);
    view.append(h(
      "div",
      { class: "card entry past-card", "data-exercise-id": entry.exerciseId, "data-entry-index": entryIndex, "data-flow": `past:${entry.exerciseId}`, "data-grows": "" },
      exerciseHeading(entry.exerciseName, entry.markCustom),
      entry.weightNote === undefined ? null : h("p", { class: "muted weight-note" }, entry.weightNote),
      entry.sets.length === 0 ? h("p", { class: "muted" }, "No sets: this exercise is removed on Save.") : null,
      noteArea(`Note on ${entry.exerciseName}`, "past-entry-note", entry),
      h("ol", { class: "sets" }, entry.sets.map((set, setIndex) => setLine(entry, set, numbers[setIndex], setIndex))),
      button("Add set", {
        class: "add-set",
        "data-action": "past-add-set",
        "data-flow": `past-add:${entry.exerciseId}`,
        onClick: () => { // an open pad stays, and moves on to the new set
          entry.sets.push(setAfter(entry.sets.at(-1)));
          ctx.state.focus = `[data-entry-index="${entryIndex}"] li:last-child [data-field="past-${isTimedDraft(entry.sets.at(-1)) ? "time" : "reps"}"]`;
          return redraw();
        },
      }),
    ));
  });
  ctx.afterAttach(() => {
    swipeRows(view, { onStart: () => closePad(), onDelete: (line) => rows.get(line)?.remove() });
    syncInputPad(rootOf(), (padKey) => {
      for (const { inputs, about, key } of rows.values()) {
        for (const field of Object.keys(inputs)) if (padKey === `${key}:${field}`) return { input: inputs[field], about: about(field) };
      }
      return null;
    });
  });

  // Add exercise: a search box whose matches are redrawn in place, so typing keeps focus. Picking an exercise
  // already in the workout adds a set to it instead of a second card.
  const results = h("ul", { class: "pick-list", "data-region": "past-exercise-results" });
  const search = h("input", {
    type: "search", autocomplete: "off", "aria-label": "Find an exercise to add", placeholder: "Find an exercise to add", "data-field": "past-exercise-search",
    onInput: async () => {
      const query = search.value;
      const found = query.trim() === "" ? [] : (await ctx.services.logger.findExercises(query)).slice(0, EXERCISE_RESULTS);
      if (search.value !== query) return; // a newer search is on its way
      results.replaceChildren(...found.map((exercise) => h("li", {}, button(h("span", { class: "pick-name" }, exercise.name), {
        class: "pick",
        "data-action": "past-add-exercise",
        "data-exercise-id": exercise.id,
        onClick: () => {
          const existing = draft.entries.find((entry) => entry.exerciseId === exercise.id);
          if (existing) existing.sets.push(setAfter(existing.sets.at(-1), isTimedByDefault(exercise)));
          else draft.entries.push({ id: null, exerciseId: exercise.id, exerciseName: exercise.name, markCustom: false, weightNote: weightNote(exercise, { timed: isTimedByDefault(exercise) }) ?? undefined, sets: [setAfter(undefined, isTimedByDefault(exercise))] });
          return redraw();
        },
      }))));
    },
  });
  view.append(h("div", { class: "card past-card past-add" }, h("h3", {}, "Add exercise"), search, results));

  flowKeys(view, "edit");
  return view;
}

// A note in the edit form, kept on the draft as `note` like every other field there.
function noteArea(label, field, target) {
  const input = h("textarea", {
    class: "note-input past-note", rows: "2", "data-field": field, "aria-label": label, placeholder: label, maxlength: NOTES_MAX_LENGTH,
    onInput: () => { target.note = input.value; },
  });
  input.value = target.note ?? "";
  return input;
}

// "Save as template" on a finished workout, from its menu: a form asking for the name. The name rule and the
// "nothing countable" refusal live in the logger; their message is shown here and the typed name is kept.
function templateSection(ctx, workout) {
  const history = ctx.state.history;
  const saveButton = '[data-action="workout-menu"]';
  const name = h("input", { type: "text", "data-field": "template-name", "data-saved": "", autocomplete: "off" });
  const error = h("p", { class: "error", role: "alert", hidden: true, "data-region": "template-error" });
  clearsError(name, error);
  return h(
    "form",
    {
      class: "card",
      "aria-label": "Save as template",
      "data-enter": "save-template",
      onSubmit: async (event) => {
        event.preventDefault();
        if (!name.value.trim()) {
          showError(error, "Give the template a name.");
          return name.focus();
        }
        try {
          const saved = await ctx.services.logger.saveWorkoutAsTemplate(workout.id, name.value);
          history.savingTemplate = false;
          history.notice = `Saved template "${saved.name}" with ${formatCount(saved.exercises.length, "exercise")}. It is on the New tab.`;
          ctx.state.focus = saveButton;
          await ctx.rerender();
        } catch (caught) {
          showError(error, caught.message);
        }
      },
    },
    h("h3", {}, "Save as template"),
    h("p", { class: "muted" }, "A template keeps only the exercises, in order, with their supersets, and how many working sets each had."),
    h("label", { class: "field" }, h("span", {}, "Template name"), name),
    error,
    h(
      "div",
      { class: "actions" },
      h("button", { type: "submit", class: "primary", "data-action": "confirm-save-template" }, "Save template"),
      button("Cancel", {
        "data-action": "cancel-save-template",
        onClick: () => {
          history.savingTemplate = false;
          ctx.state.focus = saveButton;
          return ctx.rerender();
        },
      }),
    ),
  );
}

// The workout's menu, behind the three dots: Edit, Save as template and Delete, which turns the sheet into its question.
function openWorkoutMenu(ctx, root, workout) {
  const history = ctx.state.history;
  const title = workout.name ?? formatDayPart(workout.startedAt);
  let sheet = null;
  const askDelete = () => {
    sheet = openSheet({
      root, region: "confirm-delete", title: "Delete workout?", focus: '[data-action="cancel-delete-workout"]',
      content: [
        h("p", {}, `Delete this workout and its ${formatCount(workout.loggedSetCount, "set")}? This cannot be undone. `
          + "If you are not sure, export your data first (Settings, Backup)."),
        sheetButton("Delete workout", { class: "sheet-button--danger", "data-action": "confirm-delete-workout", onClick: async () => {
          sheet.close({ focus: false });
          try {
            await ctx.services.logger.deleteFinishedWorkout(workout.id);
            history.scrollTo = 0; // the notice is at the top
            history.detailId = null;
            history.notice = "Workout deleted.";
          } catch (error) {
            history.error = error.message;
          }
          await ctx.rerender();
        } }),
        sheetButton("Cancel", { "data-action": "cancel-delete-workout", onClick: () => sheet.close() }),
      ],
    });
  };
  const edit = () => {
    sheet.close({ focus: false });
    const draft = draftFromWorkout(workout);
    history.editing = { original: workout, draft, start: JSON.stringify(draft), error: null, leaving: false };
    history.scrollTo = 0;
    ctx.state.focus = '[data-field="past-date"]';
    return ctx.rerender();
  };
  const saveAsTemplate = () => {
    sheet.close({ focus: false });
    history.savingTemplate = true;
    history.notice = null;
    ctx.state.focus = '[data-field="template-name"]';
    return ctx.rerender();
  };
  sheet = openSheet({
    root, region: "workout-menu", title,
    content: [
      // A workout still in progress has no Edit or template: it is changed on the New tab.
      workout.endedAt ? sheetGroup(
        sheetRow("pencil", "Edit workout", { "data-action": "edit-workout", onClick: edit }),
        sheetRow("copy", "Save as template", { "data-action": "save-template", onClick: saveAsTemplate }),
      ) : null,
      sheetGroup(sheetRow("trash", "Delete workout", { class: "sheet-row--danger", "data-action": "delete-workout", onClick: askDelete })),
    ],
  });
}

// "Monday afternoon": the title of a workout nobody named.
function formatDayPart(iso) {
  const date = new Date(iso);
  const hour = date.getHours();
  const part = hour >= 4 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "afternoon" : hour >= 17 && hour < 22 ? "evening" : "night";
  return `${new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(date)} ${part}`;
}

// "Dec 21 · 17 min · 9 sets": the year only when it is not this one, the length only when the times make sense.
function factsLine(workout) {
  const started = new Date(workout.startedAt);
  const year = started.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" };
  const minutes = Math.round((Date.parse(workout.endedAt) - started.getTime()) / 60000);
  const length = !Number.isFinite(minutes) || minutes < 1 ? null : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return [new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", ...year }).format(started), length, formatCount(workout.loggedSetCount, "set")]
    .filter(Boolean).join(" \u00b7 ");
}

// A stored set with a unit the app does not know shows as stored ("100 st") instead of breaking the whole detail.
function weightText(set, unit) {
  try { return formatSetWeight(set.weightValue, set.weightUnit, unit); } catch { return `${set.weightValue} ${set.weightUnit}`; }
}

// One exercise of a finished workout: its name, a gold PR badge when a set of it was a record, the Records line, and a
// line for each set like the New tab's. A set's text reads "1. 8 reps · 100 kg"; the grid draws the weight first.
const prBadge = (region, said, props = {}) => h("span", { class: "pr-badge", "data-region": region, ...props },
  h("span", { "aria-hidden": "true" }, region === "pr" ? "\u2605" : "\u2605 PR"), h("span", { class: "visually-hidden" }, said));

function setText(ctx, set, number) {
  const weight = weightText(set, ctx.unit);
  const line = formatSetLine(set, weight);
  const split = line.indexOf(" \u00b7 ");
  const [amount, load] = split < 0 ? [line, null] : [line.slice(0, split), line.slice(split + 3)];
  const effort = Number.isInteger(set.rir) ? `RIR ${RIR_CHOICES[Math.min(set.rir, RIR_CHOICES.length - 1)][1]}` : formatEffort(set);
  return h(
    "span",
    { class: "set-text" },
    h("span", { class: "past-line-num" }, setMark(number)),
    " ",
    h("span", { class: "past-line-reps" }, amount),
    load === null ? null : [h("span", { class: "visually-hidden" }, " \u00b7 "), h("span", { class: "past-line-weight" }, load)],
    effort === null ? null : [h("span", { class: "visually-hidden" }, " \u00b7 "), h("span", { class: "past-line-effort" }, effort)],
  );
}

function entryCard(ctx, workout, entry, rec, prSets) {
  const numbers = setNumbers(entry.sets);
  const mine = rec?.records[entry.exerciseId] ?? {};
  const weight = (value) => `${value} ${rec.unit}`;
  const help = (value) => (value === 0 ? "none" : weight(value));
  const parts = [["assist", "Least help", help], ["weight", "Heaviest", weight], ["e1rm", "Est. 1RM", weight], ["reps", "Most reps", String], ["time", "Longest", formatSetDuration]]
    .filter(([type]) => mine[type])
    .map(([type, label, text]) => `${label} ${text(mine[type].value)}`);
  const hasPr = entry.sets.some((set) => !isWarmupSet(set) && prSets.has(set.id));
  return h(
    "div",
    { class: "card entry entry-card", "data-enter": `detail:${workout.id}:${entry.exerciseId}` },
    h(
      "div",
      { class: "entry-header" },
      h("div", { class: "entry-top" }, exerciseHeading(entry.exerciseName, entry.markCustom), hasPr ? prBadge("pr-summary", "includes a personal record") : null),
      parts.length ? h("p", { class: "muted", "data-region": "records", "data-enter": `records:${workout.id}:${entry.exerciseId}` }, `Records: ${parts.join(" \u00b7 ")}`) : null,
      entry.notes ? h("p", { class: "muted entry-note", "data-region": "entry-note" }, entry.notes) : null,
    ),
    h("ol", { class: "sets" }, entry.sets.map((set, setIndex) => h(
      "li",
      { "data-warmup": isWarmupSet(set) ? "true" : null },
      setText(ctx, set, numbers[setIndex]),
      !isWarmupSet(set) && prSets.has(set.id) ? prBadge("pr", "personal record", { "data-enter": `pr:${set.id}` }) : null,
    ))),
  );
}

async function detail(ctx, id) {
  const history = ctx.state.history;
  const workout = await ctx.services.logger.getWorkoutDetail(id);
  if (workout === null) {
    history.detailId = null;
    history.savingTemplate = false;
    history.editing = null;
    return null;
  }
  if (history.editing !== null && history.editing.original.id === id) return editView(ctx);
  // Records are read once per detail open. A failure only drops the Records lines and PR labels.
  let rec = null;
  try { rec = await ctx.services.logger.getRecords(); } catch { rec = null; }
  // "PR" means the set was a record when done; volume never marks.
  const prSets = new Set((rec?.history ?? []).filter((e) => e.type !== "volume").map((e) => e.setId));
  const view = h(
    "section",
    { class: "view past-page", "aria-label": "Workout detail", "data-flows": "", "data-page": "detail", "data-depth": "1" },
    h(
      "div",
      { class: "detail-bar" },
      button(svgIcon("back", { size: 20 }), {
        class: "detail-round",
        "data-action": "back-to-history",
        "aria-label": "Back",
        onClick: () => {
          history.scrollTo = history.listScroll;
          history.detailId = null;
          history.savingTemplate = false;
          history.editing = null;
          return ctx.rerender();
        },
      }),
      history.savingTemplate ? null : button(svgIcon("dots", { size: 24, class: "icon--bold" }), {
        class: "detail-round",
        "data-action": "workout-menu",
        "aria-label": "Workout options",
        "aria-haspopup": "dialog",
        onClick: (event) => openWorkoutMenu(ctx, event.currentTarget.closest("#view").parentElement, workout),
      }),
    ),
    history.savingTemplate ? templateSection(ctx, workout) : null,
    h("h2", { class: workout.name === undefined ? "past-title" : "past-title workout-name" }, workout.name ?? formatDayPart(workout.startedAt)),
    h("p", { class: "muted", "data-region": "workout-date" }, factsLine(workout)),
    workout.notes ? h("p", { class: "entry-note", "data-region": "workout-note" }, workout.notes) : null,
  );
  const numbered = workout.entries.map((entry, index) => ({ entry, index }));
  const groups = supersetGroups(numbered, ({ entry }) => entry.supersetGroup);
  for (const unit of supersetUnits(numbered, (item) => groups.get(item))) {
    const cards = unit.map(({ entry }) => entryCard(ctx, workout, entry, rec, prSets));
    if (unit.length < 2) view.append(...cards);
    else {
      const group = h("div", { class: "past-superset", role: "group", "aria-label": "Superset", "data-region": "past-superset" },
        h("p", { class: "past-superset-name" }, svgIcon("link", { size: 18 }), "Superset"), cards);
      flowKeys(group, `superset:${groups.get(unit[0])}`);
      view.append(group);
    }
  }
  if (rec?.ignored > 0) {
    view.append(h("p", { class: "muted", "data-region": "records-ignored" }, `${formatCount(rec.ignored, "set")} ${rec.ignored === 1 ? "was" : "were"} left out of records: missing exercise or unit`));
  }
  flowKeys(view.querySelector(".detail-bar"), "detail-bar");
  return view;
}

async function list(ctx) {
  const history = ctx.state.history;
  const workouts = await ctx.services.logger.getHistory();
  const view = h("section", { class: "view", "aria-label": "History", "data-flows": "", "data-page": "list", "data-depth": "0" }, h("h2", {}, "History"));
  if (workouts.length === 0) {
    view.append(h("p", { class: "muted" }, "No finished workouts yet. Finish a workout on the New tab and it appears here."));
    return view;
  }
  let month = null; // a heading before the first workout of each month
  view.append(h(
    "ul",
    { class: "history-list history-list--rows", "data-region": "history-list" },
    workouts.flatMap((workout) => {
      const when = formatDateParts(workout.startedAt);
      const heading = when.month === month ? [] : [h("li", { class: "history-month" }, when.month)];
      month = when.month;
      return [...heading, h("li", {}, button(
        [
          h("span", { class: "history-day", "aria-hidden": "true" }, when.day), // the full date is in the text below, for screen readers
          // a named workout: the name is the title and the date goes small under it; an unnamed one is as before
          h("span", { class: "pick-name workout-name" }, workout.name ?? formatDateTime(workout.startedAt)),
          workout.name === undefined ? null : h("span", { class: "pick-meta visually-hidden" }, formatDateTime(workout.startedAt)),
          h(
            "span",
            { class: "pick-meta" },
            `${formatCount(workout.entryCount, "exercise")} · ${formatCount(workout.setCount, "set")}`,
          ),
          workout.name === undefined ? null : h("span", { class: "history-time", "aria-hidden": "true" }, when.time),
        ],
        {
          class: "pick",
          "data-action": "open-workout",
          "data-workout-id": workout.id,
          onClick: () => {
            history.listScroll = scroller(view).scrollTop;
            history.scrollTo = 0;
            history.detailId = workout.id;
                    history.savingTemplate = false;
            history.editing = null;
            return ctx.rerender();
          },
        },
      ))];
    }),
  ));
  return view;
}

export async function renderHistoryView(ctx) {
  const history = ctx.state.history;
  let view = null;
  if (history.detailId) view = await detail(ctx, history.detailId);
  if (view === null) view = await list(ctx);

  // messages from the last action, shown once at the top
  const messages = [];
  if (history.notice) {
    messages.push(h("p", { class: "notice pop-note", role: "status", "data-region": "notice" }, history.notice));
    history.notice = null;
  }
  if (history.error) {
    messages.push(h("p", { class: "error", role: "alert", "data-region": "view-error", "data-enter": `view-error:${history.error}` }, history.error));
    history.error = null;
  }
  view.prepend(...messages);
  flowKeys(view, "history");
  ctx.afterAttach(() => {
    if (history.scrollTo === null) return;
    scroller(view).scrollTop = history.scrollTo;
    history.scrollTo = null;
  });
  return view;
}
