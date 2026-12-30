// The Exercises tab: the exercises with a finished set ("Done") or the whole library ("All"), with the picker's search and
// filters. A row opens the exercise's sheet (exercise-sheet.js). All numbers come from logger.getExerciseHistory and
// src/domain/exercise-report.js; this file only draws them. What was chosen lives in memory only (state.exercises).
//
// The history is read each time the tab is drawn, after it is on screen; until then the rows of the last visit show. So
// the tab opens at once however much is logged, and a workout finished since then appears a moment later.

import { h, button } from "./dom.js";
import { svgElement, svgIcon, equipmentIcon } from "./svg-icon.js";
import { segments } from "./fold.js";
import { filterChip, filterMenu } from "./filter-chips.js";
import { openExercise } from "./exercise-sheet.js";
import { libraryFilters } from "./workout-view.js";
import { rankEmblem } from "./rank-emblem.js";
import { openRankPage } from "./exercise-rank.js";
import { buildRankings, exerciseRank } from "../domain/rankings.js";
import { rankName } from "../domain/rank-names.js";
import { arriveRows, measureRows, slideKnob, syncChildren, trackTouch } from "./motion.js";
import { formatLabel } from "../domain/format.js";
import { agoText, buildExerciseList } from "../domain/exercise-report.js";

const PAGE = 50; // rows drawn at a time
const SHOWS = [["done", "Done"], ["all", "All"]];
const SORTS = ["most_done", "name"]; // none chosen: the latest first

export const freshExercisesState = () => ({ query: "", muscle: "", equipment: "", sort: "", show: "done", limit: PAGE, data: null });

// A row's little trend line: no numbers, so it is hidden from screen readers.
function spark(values) {
  if (values.length === 0) return null;
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const y = (value) => (high === low ? 9 : 16 - ((value - low) / (high - low)) * 14);
  const svg = svgElement("svg", { class: "ex-spark", viewBox: "0 0 52 18", width: 52, height: 18, "aria-hidden": "true" });
  svg.append(svgElement("polyline", { points: values.map((value, i) => `${1 + (i * 50) / (values.length - 1)},${y(value)}`).join(" ") }));
  return svg;
}

export async function renderExercisesView(ctx) {
  const { logger } = ctx.services;
  const view = ctx.state.exercises;
  const list = h("ul", { class: "ex-list", "data-region": "exercise-rows", "data-state": view.data === null ? "loading" : "ready" });
  if (view.data === null) list.append(h("li", { class: "ex-none muted" }, "Loading…"));
  const problem = h("p", { class: "error", role: "alert", hidden: true, "data-region": "exercises-error" });

  const search = h("input", {
    type: "search", "data-field": "exercise-search", "aria-label": "Search exercises", placeholder: "Name, muscle or equipment",
    autocomplete: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "search", value: view.query,
    onInput: () => { clear.hidden = search.value === ""; view.query = search.value; return narrow("type"); },
    onKeydown: (event) => { if (event.key === "Enter") search.blur(); }, // puts the keyboard away
  });
  const clear = button(svgIcon("close", { size: 14 }), {
    class: "round-button search-clear", "data-action": "clear-exercise-search", "aria-label": "Clear the search", hidden: view.query === "",
    onClick: () => { search.value = ""; view.query = ""; clear.hidden = true; search.focus(); return narrow("filter"); },
  });
  const menu = filterMenu();
  const chips = {
    ...libraryFilters("exercises", view, menu, (name) => chosen(name)),
    sort: filterChip("Sort", "exercises-sort", SORTS, view.sort, menu, () => chosen("sort")),
  };
  const chosen = (name) => {
    view[name] = chips[name].value() ?? "";
    return narrow("filter");
  };
  // Only what was done has an order of its own; the library comes most common first, as in the picker.
  const showSort = () => { chips.sort.element.hidden = view.show !== "done"; };
  showSort();

  const showButtons = SHOWS.map(([id, label], i) => button(label, {
    "aria-pressed": String(view.show === id), "data-action": "exercises-show", "data-show": id,
    onClick: () => {
      if (view.show === id) return undefined;
      const from = SHOWS.findIndex(([other]) => other === view.show);
      view.show = id;
      switcher.dataset.at = String(i);
      slideKnob(switcher.querySelector(".knob"), from, i);
      showButtons.forEach((other) => other.setAttribute("aria-pressed", String(other === showButtons[i])));
      showSort();
      return narrow("filter");
    },
  }));
  const switcher = segments("exercises-show", "Which exercises", showButtons, SHOWS.findIndex(([id]) => id === view.show));
  switcher.classList.add("segments--wide");

  function narrow(why) {
    view.limit = PAGE;
    return draw(why);
  }

  const open = (exercise, row) => {
    menu.close();
    openExercise({
      root: row.closest("#view").parentElement, exercise, tab: view.data.done.has(exercise.id) ? "charts" : "about", history: async () => view.data, openRank: openRankPage(ctx),
      onClose: () => list.querySelector(`[data-exercise-id="${CSS.escape(exercise.id)}"]`)?.focus({ preventScroll: true }),
    });
  };
  // The rank of a ranking lift that was logged lately, else null. A muscle's rank that an exercise borrows is only on its own page.
  const rankOf = (exercise) => {
    if (view.data.ranks === null) return null;
    const found = exerciseRank(exercise, view.data.ranks);
    return found?.kind === "own" && !found.result.stale ? found.result.rank : null;
  };
  const makeRow = (exercise, done, rank) => {
    const facts = [exercise.primaryMuscles.map(formatLabel).join(", "), exercise.equipment ? formatLabel(exercise.equipment) : null, exercise.isCustom ? "Custom" : null];
    const { names } = view.data.rankings;
    return h("li", {}, button([
      svgIcon(equipmentIcon(exercise.equipment), { size: 24 }),
      h("span", { class: "ex-words" }, h("span", { class: "ex-name" }, exercise.name), h("span", { class: "ex-meta" }, facts.filter(Boolean).join(" · "),
        rank === null ? null : [" · ", h("span", { class: "rank-name", "data-rank": `${names}-${rank}` }, rankName(names, rank))])),
      done === undefined ? null : h("span", { class: "ex-last" }, spark(done.spark), h("span", {}, h("span", { class: "visually-hidden" }, "last done "), agoText(done.last, view.data.now))),
      rank === null ? null : rankEmblem(names, rank),
    ], { class: rank === null ? "ex-row" : "ex-row has-rank", "data-action": "open-exercise", "data-exercise-id": exercise.id, onClick: ({ currentTarget }) => open(exercise, currentTarget) }));
  };
  // A row that says the same as before is the same element, so typing repaints nothing that stays.
  let kept = new Map();
  const more = (shown, total) => h("li", { class: "ex-more" },
    h("p", { class: "muted" }, `Showing ${shown} of ${total}.`),
    button(`Show ${Math.min(PAGE, total - shown)} more`, { "data-action": "exercises-more", onClick: () => { view.limit += PAGE; return draw(null); } }));
  const nothing = () => {
    if (view.query !== "" || view.muscle !== "" || view.equipment !== "") return h("li", { class: "ex-none muted" }, "No exercises match.");
    if (view.show === "all") return h("li", { class: "ex-none muted" }, "The exercise library is still loading.");
    return h("li", { class: "ex-none" }, h("p", { class: "muted" }, "Exercises show here once you finish a workout with them."),
      button("See all exercises", { "data-action": "exercises-see-all", onClick: () => showButtons[1].click() }));
  };

  let latest = 0;
  async function draw(why) {
    const mine = ++latest;
    if (view.data === null) return; // still being read: drawn when it is there
    const { done, byId } = view.data;
    // A removed exercise of the user's own keeps its history, so it is found among the done ones.
    const found = await logger.findExercises(view.query, { muscle: view.muscle || null, equipment: view.equipment || null, includeRetired: view.show === "done" });
    if (mine !== latest) return;
    let shown = found;
    if (view.show === "done") {
      shown = found.filter(({ id }) => done.has(id)).map(({ id }) => byId.get(id) ?? null).filter((exercise) => exercise !== null);
      const by = (a, b) => done.get(b.id).last - done.get(a.id).last || a.name.localeCompare(b.name);
      if (view.sort === "name") shown.sort((a, b) => a.name.localeCompare(b.name));
      else shown.sort(view.sort === "most_done" ? (a, b) => done.get(b.id).sessions - done.get(a.id).sessions || by(a, b) : by);
    }
    const before = why === null ? null : measureRows(list);
    const next = new Map();
    const rows = shown.slice(0, view.limit).map((exercise) => {
      const facts = done.get(exercise.id);
      const rank = rankOf(exercise);
      const state = JSON.stringify([rank, view.data.rankings.names, exercise.name, exercise.primaryMuscles, exercise.equipment, facts, facts === undefined ? null : agoText(facts.last, view.data.now)]);
      const known = kept.get(exercise.id);
      const entry = known !== undefined && known.state === state ? known : { state, item: makeRow(exercise, facts, rank) };
      next.set(exercise.id, entry);
      return entry.item;
    });
    kept = next;
    syncChildren(list, rows.length === 0 ? [nothing()] : shown.length > rows.length ? [...rows, more(rows.length, shown.length)] : rows);
    list.dataset.state = "ready";
    if (before !== null && list.isConnected) arriveRows(list, before, why);
  }

  async function read() {
    const first = view.data === null;
    try {
      const data = await logger.getExerciseHistory();
      if (!list.isConnected) return; // another drawing reads for itself
      const byId = new Map(data.exercises.map((exercise) => [exercise.id, exercise]));
      view.data = { ...data, ranks: data.rankings.on ? buildRankings({ ...data, prefs: data.rankings }) : null, byId, done: new Map(buildExerciseList(data.sets, data.unit).filter(({ id }) => byId.has(id)).map((entry) => [entry.id, entry])) };
      await draw(first ? "open" : null);
    } catch (error) {
      if (!list.isConnected) return;
      problem.textContent = `Exercises could not be shown: ${error.message}`;
      problem.hidden = false;
    }
  }

  const section = h("section", { class: "view exercises", "aria-label": "Exercises" },
    h("h2", {}, "Exercises"),
    h("div", { class: "search" }, svgIcon("search", { size: 20 }), search, clear),
    h("div", { class: "pick-filters" }, chips.muscle.element, chips.equipment.element, chips.sort.element),
    switcher, problem, list, ...menu.elements);
  trackTouch(section, ".filter-chip");
  await draw(null);
  ctx.afterAttach(read);
  return section;
}
