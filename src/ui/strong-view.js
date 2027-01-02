// Import from Strong: a page of the Settings tab. It ADDS workouts from a Strong CSV export; the Backup import, which
// replaces everything, is somewhere else. Three steps: choose the file, look it over, done.
//
// Nothing is written before Import, and Import writes only a plan that, built again from what is stored at that moment,
// equals the one whose numbers are on the screen (samePlan in strong-apply.js). Undo works from the same file: what is
// still exactly as imported is deleted, anything changed since stays (strong-undo.js).
//
// Parsing, matching, the plan and the starting choices live in src/importers; this file builds elements and keeps the
// user's choices in ctx.state.strong (memory only), so a redraw or a look at another tab never loses one.

import { h, button } from "./dom.js";
import { segments } from "./fold.js";
import { flowKeys } from "./motion.js";
import { svgIcon } from "./svg-icon.js";
import { openSheet, sheetGroup, sheetRow, sheetButton } from "./action-sheet.js";
import { primaryMusclePicker } from "./workout-view.js";
import { WEIGHT_UNITS } from "../domain/model.js";
import { formatLabel, formatCount } from "../domain/format.js";
import { parseStrongCsv, buildStrongPlan } from "../importers/strong.js";
import { samePlan } from "../importers/strong-apply.js";
import { CUSTOM, SKIP, existing, reviewRows, mappingOf, needsChoice, dropMissing, heaviestLift, dateRange } from "../importers/strong-review.js";

const TITLE = '[data-region="strong-title"]';
const MAX_LINES = 8; // how many of the file's messages are listed
const MAX_FOUND = 40; // how many search results are listed

const fresh = () => ({
  step: "start", text: null, parsed: null, exercises: [], workoutIds: new Set(), rows: [], unit: null, plan: null,
  written: null, busy: false, error: null, notice: null,
});

const count = (value) => value.toLocaleString();
const muscleText = (ids) => ids.map(formatLabel).join(", ");
const day = (date) => date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
// Where a sheet goes: the app's root, from a control on the page.
const rootOf = (element) => element.closest("#view").parentElement;
const needs = (s) => s.rows.filter(needsChoice);

export const strongIsOpen = (ctx) => ctx.services.strongImport !== undefined && ctx.state.strong?.open === true;

// Opens the page, on the next drawing of Settings; a file already being looked over is kept.
export function openStrong(state) {
  state.strong = { ...(state.strong ?? fresh()), open: true };
  state.focus = TITLE;
}

// The row in Settings that opens the page. Null when the import is not offered (SHOW_STRONG_IMPORT in main.js).
export function strongRow(ctx) {
  if (!ctx.services.strongImport) return null;
  return h("div", { class: "card link-row", "data-region": "strong-row" }, button([h("span", {}, "Import from Strong"), svgIcon("forward", { size: 18 })], {
    "data-action": "open-strong",
    onClick: () => {
      openStrong(ctx.state);
      return ctx.rerender();
    },
  }));
}

export function renderStrongPage(ctx) {
  const { services } = ctx;
  const s = ctx.state.strong;
  const draw = (focus = null) => {
    if (focus !== null) ctx.state.focus = focus;
    return ctx.rerender();
  };

  // The plan behind the numbers on the screen, for the choices made so far. The unit does not change the numbers.
  async function replan() {
    const mine = {};
    Object.assign(s, { plan: null, planning: mine });
    const plan = await buildStrongPlan({ parsed: s.parsed, unit: s.unit ?? WEIGHT_UNITS[0], mapping: mappingOf(s.rows, { draft: true }), existing: s });
    if (s.planning === mine) s.plan = plan; // a later choice has its own on the way
  }
  async function change(run, focus) {
    if (s.busy) return;
    run();
    s.error = null;
    await replan();
    if (s.plan !== null) await draw(focus);
  }
  async function readStored() {
    const { exercises, workoutIds } = await services.strongImport.readContext();
    Object.assign(s, { exercises, workoutIds });
  }

  async function choose(file) {
    Object.assign(s, fresh());
    try {
      const text = await services.readFileAsText(file);
      const parsed = parseStrongCsv(text);
      if (parsed.fatal) throw new Error(`This file can't be imported. ${parsed.fatal}.`);
      if (parsed.workouts.length === 0) throw new Error("This file has no workouts in it.");
      await readStored();
      Object.assign(s, { text, parsed, rows: await reviewRows(parsed, s.exercises) });
      await replan();
      s.step = "review";
    } catch (error) {
      s.error = error.message;
    }
    await draw(TITLE);
  }

  // Builds the plan again from what is stored now and writes it only if it is the one shown.
  async function importNow() {
    if (s.busy || s.plan?.ok !== true || s.unit === null || needs(s).length > 0) return;
    const shown = s.plan;
    Object.assign(s, { busy: true, error: null });
    await draw();
    try {
      await readStored();
      const again = await buildStrongPlan({ parsed: s.parsed, unit: s.unit, mapping: mappingOf(s.rows), existing: s });
      if (!samePlan(shown, again)) {
        dropMissing(s.rows, s.exercises);
        await replan();
        throw new Error("Nothing was added: something stored here changed while this page was open. The page is up to date again, so look it over and tap Import once more.");
      }
      try {
        s.written = { ...await services.strongImport.apply(again), skippedRows: again.skippedRows };
      } catch (error) {
        throw new Error(`Nothing was added. The import stopped and everything is as it was: ${error.message}.`);
      }
      s.step = "done";
    } catch (error) {
      s.error = error.message;
    } finally {
      s.busy = false;
    }
    await draw(s.step === "done" ? TITLE : '[data-region="strong-error"]');
  }

  const parts = s.step === "start" ? startPage(ctx, s, choose) : s.step === "review"
    ? reviewPage(ctx, s, { change, importNow, choose, draw })
    : donePage(ctx, s, draw);
  const view = h(
    "section",
    { class: "view strong-page", "aria-label": "Import from Strong", "data-flows": "", "data-page": `strong-${s.step}`, "data-depth": { start: "1", review: "2", done: "3" }[s.step] },
    h("div", { class: "detail-bar" }, button(svgIcon("back", { size: 20 }), {
      class: "detail-round", "data-action": "strong-back", "aria-label": "Back", disabled: s.busy,
      onClick: () => {
        // Back from the review keeps its choices: opening the page again returns to them.
        ctx.state.strong = s.step === "review" ? { ...s, open: false, error: null } : null;
        return draw('[data-action="open-strong"]');
      },
    })),
    parts,
  );
  flowKeys(view, "strong");
  return view;
}

const title = (text) => h("h2", { tabindex: "-1", "data-region": "strong-title" }, text);
const errorOf = (s) => (s.error === null ? null : h("p", { class: "error", role: "alert", tabindex: "-1", "data-region": "strong-error", "data-enter": "strong-error" }, s.error));

// The visible button opens the phone's own file chooser through a hidden field.
function filePicker(label, choose, props) {
  const input = h("input", {
    type: "file", accept: ".csv,text/csv,text/plain", hidden: true, "data-field": "strong-file", "aria-label": "Strong export file",
    onChange: () => (input.files.length === 0 ? undefined : choose(input.files[0])),
  });
  return [input, button(label, { "data-action": "strong-choose-file", onClick: () => input.click(), ...props })];
}

// ---- 1. choose the file

function startPage(ctx, s, choose) {
  const { notice } = s;
  s.notice = null; // shown once
  // The names are matched against the whole exercise library, so it must be stored first.
  const library = ctx.services.catalog ? ctx.services.catalog.getStatus() : "ready";
  return [
    title("Import from Strong"),
    notice === null ? null : h("p", { class: "notice pop-note", role: "status", "data-region": "strong-notice" }, notice),
    errorOf(s),
    h("p", {}, "Your workouts, sets, weights and notes, added to what you already have here. The file never leaves this phone."),
    h("ol", { class: "strong-steps" },
      h("li", {}, "In Strong, open Profile, then Settings."),
      h("li", {}, "Tap Export Workouts and keep notes included."),
      h("li", {}, "Save the file to Files, then choose it here.")),
    library === "ready"
      ? h("div", { class: "strong-go" }, filePicker("Choose the Strong file", choose, { class: "strong-main" }))
      : library === "failed"
        ? h("p", { class: "error", role: "alert", "data-region": "strong-library" }, "The exercise library could not be loaded, so the exercises can't be matched. Apogee tries again the next time it opens.")
        : h("p", { class: "muted", role: "status", "data-region": "strong-library" }, "Loading the exercise library… You can choose the file when it is done."),
  ];
}

// ---- 2. look it over

const choiceText = (s, row) => {
  if (row.choice === null) return "choose an exercise";
  if (row.choice.kind === "skip") return "left out";
  if (row.choice.kind === "custom") return row.muscles.length === 0 ? "your own exercise, needs its muscles" : `your own exercise (${muscleText(row.muscles)})`;
  return s.exercises.find((exercise) => exercise.id === row.choice.exerciseId)?.name ?? "";
};

// A list of messages, the first few of them.
const lines = (region, items) => (items.length === 0 ? null : h("ul", { class: "strong-lines", "data-region": region },
  items.slice(0, MAX_LINES).map((text) => h("li", {}, text)),
  items.length > MAX_LINES ? h("li", {}, `And ${count(items.length - MAX_LINES)} more.`) : null));

function reviewPage(ctx, s, { change, importNow, choose, draw }) {
  const { report, errors, skippedRows, warnings } = s.plan;
  const here = report.workouts.alreadyImported;
  const range = dateRange(s.parsed);
  const other = h("div", { class: "strong-other" }, filePicker("Choose another file", choose, { class: "strong-quiet", disabled: s.busy }));
  const undo = here === 0 ? null : h("div", { class: "card", "data-region": "strong-here" },
    h("p", {}, report.workouts.new === 0
      ? `All ${formatCount(here, "workout")} in this file ${here === 1 ? "is" : "are"} already here, so there is nothing to add.`
      : `${formatCount(here, "workout")} in this file ${here === 1 ? "is" : "are"} already here and will stay as ${here === 1 ? "it is" : "they are"}. Only new ones are added.`),
    button("Undo the earlier import", { class: "wide", "data-action": "strong-undo", disabled: s.busy, onClick: ({ currentTarget }) => openUndo(ctx, s, currentTarget, draw) }));
  if (report.workouts.new === 0 && here > 0 && errors.length === 0) return [title("Already imported"), errorOf(s), undo, skippedCard(skippedRows, "can't be added"), other];

  const facts = [[report.workouts.new, "workout"], [report.sets, "set"], [report.notes, "note"]];
  const waiting = needs(s);
  const todo = s.unit === null ? "Choose lb or kg first" : waiting.length > 0 ? `${formatCount(waiting.length, "exercise")} ${waiting.length === 1 ? "needs" : "need"} a choice` : null;
  const blocked = errors.length > 0 || report.workouts.new === 0;
  const lift = heaviestLift(s.parsed, s.rows);
  const liftRow = s.rows.find((row) => row.key === lift?.key);
  const liftName = liftRow?.choice?.kind === "existing" ? choiceText(s, liftRow) : liftRow?.name;

  const sure = s.rows.filter((row) => row.sure);
  const nameRow = (row, sheetRoot = null) => h("li", {}, button([
    h("span", {}, h("strong", {}, row.name), h("small", {}, `${formatCount(row.sets, "set")} → ${choiceText(s, row)}`)),
    needsChoice(row) ? h("span", { class: "strong-pill is-needed" }, "Choose") : row.sure || row.seen ? svgIcon("forward", { size: 18 }) : h("span", { class: "strong-pill" }, "Check"),
  ], {
    class: "strong-name", "data-action": "strong-name", "data-field": row.key, disabled: s.busy,
    onClick: ({ currentTarget }) => openName(ctx, s, row, sheetRoot ?? rootOf(currentTarget), change, sheetRoot === null ? null : () => openMatched(sheetRoot)),
  }));
  const openMatched = (root) => openSheet({
    root, region: "strong-matched", title: "Matched exercises",
    content: [
      h("p", {}, "Each one with its name in Strong. Tap any to change it."),
      h("ul", { class: "strong-names" }, sure.map((row) => nameRow(row, root))),
    ],
  });

  const good = [
    report.rpeKept > 0 ? "RPE becomes RIR, so RPE 8 shows as RIR 2 and counts in your charts." : null,
    s.parsed.restTimers > 0 ? "Strong's rest timers are not brought over." : null,
    report.merges.length > 0 ? `In ${formatCount(report.merges.length, "place")} an exercise comes up twice in one workout; its sets are joined.` : null,
    report.dropped.skippedSets > 0 ? `${formatCount(report.dropped.skippedSets, "set")} of ${formatCount(report.dropped.skippedExercises, "exercise")} you left out will not be added.` : null,
    "Dates and times are read in this phone's time zone.",
    ...warnings.map(({ line, message }) => `Line ${line}: ${message}.`),
  ].filter((text) => text !== null);

  return [
    title("Ready to import"),
    errorOf(s),
    errors.length === 0 ? null : h("div", { class: "error", role: "alert", "data-region": "strong-errors" },
      h("p", {}, `${formatCount(errors.length, "problem")} in the file ${errors.length === 1 ? "stops" : "stop"} the import. Nothing has been added.`),
      lines("strong-error-lines", errors.map(({ line, message }) => `Line ${line}: ${message}.`))),
    h("div", { class: "card", "data-region": "strong-facts" },
      h("div", { class: "strong-facts" }, facts.map(([value, what]) => h("span", {}, h("strong", {}, count(value)), h("small", {}, value === 1 ? what : `${what}s`)))),
      range === null ? null : h("p", { class: "muted" }, `${day(range.first)} to ${day(range.last)}. Nothing is added until you tap Import.`)),
    skippedCard(skippedRows, "will be left out"),
    undo,
    h("h3", {}, "Pounds or kilograms?"),
    segments("strong-unit", "Weight unit in the file", WEIGHT_UNITS.map((unit) => button(unit, {
      "aria-pressed": String(s.unit === unit), "data-action": "strong-unit", "data-unit": unit, disabled: s.busy,
      onClick: () => change(() => { s.unit = unit; }, `[data-action="strong-unit"][data-unit="${unit}"]`),
    })), WEIGHT_UNITS.indexOf(s.unit)),
    h("p", { class: "muted", "data-region": "strong-heaviest" }, s.unit === null || lift === null
      ? "Strong's file doesn't say which one it used."
      : ["Your heaviest ", liftName, " comes in as ", h("strong", {}, `${count(lift.weight)} ${s.unit}`), ". Right?"]),
    h("h3", {}, "Exercises"),
    h("ul", { class: "strong-names strong-names--page", "data-region": "strong-names" },
      sure.length === 0 ? null : h("li", {}, button([
        h("span", {}, h("strong", {}, `${count(sure.length)} matched`), h("small", {}, "Tap to see or change any of them")), svgIcon("forward", { size: 18 }),
      ], { class: "strong-name", "data-action": "strong-matched", disabled: s.busy, onClick: ({ currentTarget }) => openMatched(rootOf(currentTarget)) })),
      s.rows.filter((row) => !row.sure).sort((a, b) => Number(b.asked) - Number(a.asked)).map((row) => nameRow(row))),
    h("h3", {}, "Also good to know"),
    lines("strong-good", good),
    other,
    h("div", { class: "strong-go" }, button(s.busy ? "Importing…" : blocked ? "Nothing to import" : todo ?? `Import ${formatCount(report.workouts.new, "workout")}`, {
      class: "strong-main", "data-action": "strong-import", disabled: s.busy || blocked || todo !== null, onClick: importNow,
    })),
  ];
}

// The rows of the file that Apogee can't store: how many, and a sheet with every one of them.
function skippedCard(rows, what) {
  if (rows.length === 0) return null;
  const one = rows.length === 1;
  return h("div", { class: "card", "data-region": "strong-skipped" },
    h("p", {}, `${formatCount(rows.length, "row")} ${one && what.startsWith("were") ? what.replace("were", "was") : what}, because Apogee can't store ${one ? "it" : "them"}. The rest of the file is not affected.`),
    button(one ? "See which one" : "See which ones", {
      class: "wide", "data-action": "strong-skipped",
      onClick: ({ currentTarget }) => openSheet({
        root: rootOf(currentTarget), region: "strong-skipped-sheet", title: "Rows left out",
        content: h("ul", { class: "strong-names strong-skipped", "data-region": "strong-skipped-rows" }, rows.map((row) => h("li", {},
          h("strong", {}, row.exercise === "" ? "No exercise name" : row.exercise),
          h("small", {}, `${row.date.slice(0, 10)}, line ${row.line}: ${row.message}.${row.hasNote ? " Its note is left out too." : ""}`)))),
      }),
    }));
}

// ---- what one Strong name becomes

function openName(ctx, s, row, root, change, back) {
  const stay = `[data-action="${row.sure ? "strong-matched" : "strong-name"}"]${row.sure ? "" : `[data-field="${CSS.escape(row.key)}"]`}`;
  // One choice made: the page is drawn again behind the sheet, which then closes, or goes back to the matched list.
  const pick = (choice, muscles = row.muscles) => change(() => Object.assign(row, { choice, muscles, seen: true }), stay)
    .then(() => (back === null ? sheet.close({ focus: false }) : back()));
  let sheet = null;
  const tick = () => h("span", { class: "sheet-check" }, svgIcon("check", { size: 16, class: "icon--bold" }));
  const option = (label, sub, chosen, props) => button([h("span", {}, label, sub === null ? null : h("small", {}, sub)), tick()], { class: "sheet-row", role: "radio", "aria-checked": String(chosen), ...props });
  const isChosen = (exercise) => row.choice?.kind === "existing" && row.choice.exerciseId === exercise.id;
  const exerciseOption = (exercise) => option(exercise.name, muscleText(exercise.primaryMuscles), isChosen(exercise), {
    "data-action": "strong-pick", "data-exercise-id": exercise.id,
    onClick: () => {
      if (!s.exercises.some(({ id }) => id === exercise.id)) s.exercises = [...s.exercises, exercise]; // stored since the file was read
      if (!row.options.some(({ id }) => id === exercise.id)) row.options = [exercise, ...row.options];
      return pick(existing(exercise.id));
    },
  });

  function main() {
    const own = row.choice?.kind === "custom";
    sheet = openSheet({
      root, region: "strong-pick", title: row.name,
      content: [
        h("p", {}, `${formatCount(row.sets, "set")} in ${formatCount(row.workouts, "workout")}. Which exercise is it here?`),
        h("div", { role: "radiogroup", "aria-label": `What ${row.name} becomes` },
          row.options.length === 0 ? null : sheetGroup(row.options.map(exerciseOption)),
          sheetGroup(sheetRow("search", "Search all exercises", { "data-action": "strong-search", onClick: search })),
          sheetGroup(
            row.canOwn ? option("Keep as my own exercise", own && row.muscles.length > 0 ? `Works ${muscleText(row.muscles)}. Tap to change.` : "Adds it with this name; you pick its muscles", own, { "data-action": "strong-own", onClick: muscles }) : null,
            option("Leave out", "Its sets are not imported", row.choice?.kind === "skip", { "data-action": "strong-skip", onClick: () => pick(SKIP) }),
          )),
      ],
    });
  }

  function search() {
    const list = h("div", { class: "sheet-group", role: "radiogroup", "aria-label": "Exercises", "data-region": "strong-found" });
    let latest = 0;
    const find = async () => {
      const mine = ++latest;
      const found = await ctx.services.logger.findExercises(field.value, {});
      if (mine !== latest) return;
      list.replaceChildren(...(found.length === 0 ? [h("p", { class: "muted strong-none" }, "No exercises match.")] : found.slice(0, MAX_FOUND).map(exerciseOption)));
    };
    const field = h("input", {
      type: "search", "data-field": "strong-search", "aria-label": "Search exercises", placeholder: "Name, muscle or equipment",
      autocomplete: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "search", onInput: find,
      onKeydown: (event) => { if (event.key === "Enter") field.blur(); },
    });
    sheet = openSheet({
      root, region: "strong-search", title: row.name, focus: '[data-field="strong-search"]',
      content: [h("div", { class: "search strong-search" }, svgIcon("search", { size: 20 }), field), list],
    });
    return find();
  }

  function muscles() {
    const picker = primaryMusclePicker("strong-primary", row.muscles);
    const done = sheetButton("Done", { class: "sheet-button--main", "data-action": "strong-muscles-done", disabled: row.muscles.length === 0, onClick: () => pick(CUSTOM, picker.selected()) });
    picker.element.addEventListener("change", () => { done.disabled = picker.selected().length === 0; });
    sheet = openSheet({
      root, region: "strong-muscles", title: row.name,
      content: [h("p", {}, "Which muscles does it mainly work? They count as a full set."), picker.element, done],
    });
  }
  main();
}

// ---- 3. done

function donePage(ctx, s, draw) {
  const { written } = s;
  const { workouts } = written;
  return [
    h("div", { class: "strong-done" }, svgIcon("check", { size: 40 }), title(`${formatCount(workouts, "workout")} added`)),
    errorOf(s),
    h("p", { class: "strong-center", "data-region": "strong-written" }, `${count(written.sets)} ${written.sets === 1 ? "set" : "sets"}${written.exercises === 0 ? "" : ` and ${formatCount(written.exercises, "exercise")} of your own`}. ${workouts === 1 ? "It is" : "They are"} in History, and your charts and records already count ${workouts === 1 ? "it" : "them"}.`),
    skippedCard(written.skippedRows, "were left out"),
    button("See them in History", {
      class: "strong-main", "data-action": "strong-to-history",
      onClick: () => {
        ctx.state.history.detailId = null; // the list, whatever was open there
        ctx.state.strong = null;
        return ctx.selectTab("history");
      },
    }),
    button("Undo this import", { class: "strong-quiet", "data-action": "strong-undo", onClick: ({ currentTarget }) => openUndo(ctx, s, currentTarget, draw) }),
    h("p", { class: "muted strong-center" }, "To undo it later, choose the same file here again."),
  ];
}

// ---- undo

// strong-undo.js's reason when a workout's own record differs from the file.
const DATE_REASON = "its date, length, name or notes differ from the file";
const NOTHING_DELETED = /nothing was deleted/i;

function usageText(usage) {
  return [
    usage.workouts > 0 ? formatCount(usage.workouts, "other workout") : null,
    usage.templates > 0 ? formatCount(usage.templates, "template") : null,
    usage.planned ? "the workout you have open" : null,
    usage.catalogConflict ? "the exercise library" : null,
  ].filter((part) => part !== null).join(", ");
}

// What stays, and why.
function keptView({ workouts: w, exercises: x }) {
  const label = (item) => `${item.date.slice(0, 10)}, ${item.name.trim() === "" ? "no name" : item.name}`;
  const items = [
    ...w.edited.map((item) => `${label(item)}: ${item.reason}.`),
    ...w.unverified.map((item) => `${label(item)}: it could not be checked.`),
    ...w.notChecked.map((item) => `${label(item)}: none of its rows can be stored.`),
    ...x.inUse.map((item) => `${item.name}: used by ${usageText(item.usage)}.`),
    ...x.renamed.map((item) => `${item.name}: renamed since, it was "${item.fileName}".`),
  ];
  const zone = w.toDelete.length === 0 && w.edited.length > 0 && w.edited.every((item) => item.reason === DATE_REASON);
  return items.length === 0 ? null : [
    zone ? h("p", { "data-region": "strong-undo-zone" }, "Every workout differs in its date or time. This phone's time zone has probably changed since the import, so nothing can be removed until it is set back.") : null,
    h("h4", {}, "These stay"),
    lines("strong-undo-kept", items),
  ];
}

// Asks first: the sheet says what goes and what stays, and only its button deletes. The check runs again inside the
// deleting transaction, which refuses everything if the answer has changed (applyStrongUndo).
async function openUndo(ctx, s, from, draw) {
  if (s.busy) return;
  const { strongImport } = ctx.services;
  const root = rootOf(from);
  let prepared;
  let report;
  s.busy = true; // a second tap while the file is compared does nothing
  try {
    prepared = await strongImport.prepare(s.text);
    report = await strongImport.undoCheck(prepared);
  } catch (error) {
    s.error = `The undo could not start: ${error.message}. Nothing was deleted.`;
  }
  s.busy = false;
  if (report === undefined) {
    await draw('[data-region="strong-error"]');
    return;
  }
  const { workouts, exercises } = report.totals;
  const own = exercises === 0 ? "" : ` and the ${formatCount(exercises, "exercise")} of your own made for ${workouts === 1 ? "it" : "them"}`;
  const fewer = report.workouts.toDelete.filter((item) => item.skippedNames > 0).length;
  const remove = async () => {
    if (s.busy) return;
    s.busy = true;
    try {
      const done = await strongImport.undoApply(prepared, report);
      const kept = done.workouts.edited.length + done.workouts.unverified.length;
      Object.assign(s, fresh(), {
        open: true, notice: `${formatCount(done.totals.workouts, "workout")} removed.${kept === 0 ? "" : ` ${formatCount(kept, "changed workout")} stayed.`}`,
      });
    } catch (error) {
      s.error = NOTHING_DELETED.test(error.message) ? error.message : `${error.message}. Nothing was deleted.`;
    } finally {
      s.busy = false;
    }
    sheet.close({ focus: false });
    await draw(s.error === null ? TITLE : '[data-region="strong-error"]');
  };
  const nothing = workouts + exercises === 0;
  const sheet = openSheet({
    root, region: "strong-undo-sheet", title: nothing ? "Nothing to remove" : "Undo this import?", focus: '[data-action="strong-undo-cancel"]',
    content: [
      nothing
        ? h("p", {}, "Nothing here is still exactly as this file added it.")
        : h("p", { "data-region": "strong-undo-what" }, `Removes ${formatCount(workouts, "workout")}${own}. Anything you have changed since stays. To get them back, import the file again.`),
      fewer === 0 ? null : h("p", {}, `${formatCount(fewer, "workout")} ${fewer === 1 ? "has" : "have"} fewer exercises here than in the file: ones you left out, or deleted later.`),
      keptView(report),
      nothing ? null : sheetButton("Remove them", { class: "sheet-button--danger", "data-action": "strong-undo-confirm", onClick: remove }),
      sheetButton(nothing ? "OK" : "Keep them", { "data-action": "strong-undo-cancel", onClick: () => sheet.close() }),
    ],
  });
}
