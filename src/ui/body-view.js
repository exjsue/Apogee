// The Body tab: a muscle diagram, front or back, shaded from the weighted sets of the last WINDOW_DAYS days, with
// markers for muscles not trained in NEGLECTED_WEEKS weeks and muscles above the target range. The numbers come from
// logger.getMuscleStatus (only a weekly target is ever stored from here); every threshold is in src/domain/body-status.js.
//
// The data is loaded each time the tab is drawn, but not when only the Front/Back button was pressed: that redraw
// reuses state.body.status (state.body.reuse), so a set logged a minute ago shows after leaving and re-entering.
//
// Tapping a muscle (resolved by geometry, src/ui/body-hit.js) or pressing its button in the text list opens a panel
// below the diagram with the MuscleDetail that logger.getMuscleStatus built (src/domain/muscle-detail.js); this file
// only draws the strings in it. The panel is not a modal. The selection (state.body.selected) lives in memory only:
// app.js clears it when the tab is left, and a change of view keeps it only if that muscle is on the new view.
// It closes by tapping the same muscle again, tapping elsewhere, the Close button (2D) or the back arrow (3D), or Escape.
//
// The figure is 3D (src/ui/body-3d.js) unless the app was mounted without a 3D loader (ctx.body3d null, as the
// browser tests' shared setup does) or 3D failed this session (state.body.flat: no WebGL, a failed import, or a
// context lost for good); then it is the 2D diagram, exactly as before. In 3D the figure is coloured by the detail's
// position (below, within, above the target, or nothing), Front and Back (inside the stage) turn it and keep the
// selection, and the text list has every muscle once, with that status in words. A tap on the figure opens the panel
// as a sidebar inside the stage, at the figure's right (sheetPanelFor: the same data and regions as the 2D panel); the
// figure moves left, and the page neither scrolls nor moves. Only the sidebar's content scrolls. In 3D a native select
// (the sidebar's title, or "Choose a muscle" at the top of the stage with nothing open) switches muscle too. Drags on the stage turn
// and tilt the figure and never scroll the page (the stage's touchmove, below); Front and Back follow every turn.

import { h, button } from "./dom.js";
import { renderBodyDiagram, intensityLines, markSelected } from "./body-diagram.js";
import { svgIcon } from "./svg-icon.js";
import { segments } from "./fold.js";
import { freshTrendsState, renderTrends } from "./trends-view.js";
import { fadeWithin, pictureOf, play, showError, slideIn, slideKnob, MS, OUT, STAGGER_MS } from "./motion.js";
import { BODY_REGIONS } from "./body-regions.js";
import { resolveTap } from "./body-hit.js";
import { statusFromDetails, STATUS_OF_POSITION } from "./body-3d.js";
import { TARGET_RANGE, TARGET_LIMITS, TARGET_MUSCLES, WINDOW_DAYS, NEGLECTED_WEEKS, aboveTarget, targetFor } from "../domain/body-status.js";
import { targetFields } from "../domain/muscle-detail.js";
import { localDate } from "../domain/workout-edit.js";
import { formatCount } from "../domain/format.js";

export const freshBodyState = () => ({ view: "front", status: null, reuse: false, selected: null, exercise: null, dropOutside: null, flat: false, tab: "figure", trends: freshTrendsState() });

const VIEW_LABELS = { front: "Front", back: "Back" };
const BODY_TABS = [["figure", "Figure"], ["trends", "Trends"]];

// The heading, and beside it the switch between the figure and the trends over time (src/ui/trends-view.js).
function bodyTabs(ctx) {
  const body = ctx.state.body;
  const buttons = BODY_TABS.map(([tab, label]) => button(label, {
    "aria-pressed": String(tab === body.tab),
    "data-action": "body-tab",
    "data-tab-name": tab,
    onClick: async () => {
      if (tab === body.tab && !(tab === "trends" && body.trends.muscle !== null)) return;
      if (tab !== body.tab) body.came = tab === "trends" ? 1 : -1; // the side the new one comes in from
      body.tab = tab;
      body.trends.muscle = null;
      body.selected = null;
      ctx.state.focus = `[data-action="body-tab"][data-tab-name="${tab}"]`; // the view is rebuilt below
      await ctx.rerender();
    },
  }));
  const control = segments("body-tab", "Body views", buttons, BODY_TABS.findIndex(([tab]) => tab === body.tab));
  return h("div", { class: "body-head" }, h("h2", {}, "Body"), control);
}

// After a change between Figure and Trends: the knob slides over, and what is under the heading comes in from its side.
function arrive(ctx, view) {
  const side = ctx.state.body.came ?? 0;
  if (side === 0) return view;
  ctx.state.body.came = 0;
  view.dataset.swaps = "";
  ctx.afterAttach(() => {
    slideKnob(view.querySelector(".body-head .knob"), side > 0 ? 0 : 1, side > 0 ? 1 : 0);
    slideIn([...view.children].slice(1), side);
  });
  return view;
}

// What a tap or a click counts as "inside": it does not close the panel.
const INSIDE = ".body-diagram, .body-3d, .muscle-panel, .body-list, .view-toggle";

// The 3D list: every muscle once (the front's, then the back's not already listed), and the status in words.
// The order the arrows under an open muscle go through: a closed loop in which every next muscle is close by, down the front
// and up the back. From the middles of the model's muscles (shortest loop, 2026-12-17); a test keeps the steps short.
export const MUSCLE_ROUTE = Object.freeze([
  "chest", "abs", "obliques", "forearms", "abductors", "quads", "calves", "hamstrings", "adductors", "glutes",
  "lower_back", "lats", "triceps", "biceps", "front_delts", "side_delts", "rear_delts", "upper_back", "traps",
]);
const LISTED_MUSCLES = [...new Set([...BODY_REGIONS.front.regions, ...BODY_REGIONS.back.regions].map(({ muscle }) => muscle))];
const STATUS_WORDS = { below: "below target", within: "in target range", above: "above target" };
const statusWords = (position) => STATUS_WORDS[position] ?? `no sets in the last ${WINDOW_DAYS} days`;
const CREDIT = "3D model: ecorche, Z-Anatomy, BodyParts3D · CC BY-SA 4.0"; // the full credit is in the licence it links to
// A drag that starts on the stage never scrolls the page, unless the screen is too short to leave this much of the
// page outside the stage to scroll by (landscape): then a vertical swipe on the figure scrolls the page.
const ROOM_OUTSIDE_PX = 80;

// 3D sidebar text: a number never ends a line away from its unit ("66 kg", "5 reps", "12 sets").
const keepUnits = (text) => text.replace(/(\d) /g, "$1 ");
// "12 sets" when every set counts fully, else "12 sets, counts as 6", from the row's own numbers.
function rowFigures({ sets, weighted }) {
  const counted = Math.round(weighted * 100) / 100;
  return keepUnits(formatCount(sets, "set") + (counted === sets ? "" : `, counts as ${counted}`));
}

// Brings the panel into view only if it is not fully visible, smoothly unless the person asked for less motion.
function revealPanel(panel) {
  const win = panel.ownerDocument.defaultView;
  const box = panel.getBoundingClientRect();
  if (box.top >= 0 && box.bottom <= win.innerHeight) return;
  const reduced = typeof win.matchMedia === "function" && win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
}

// An SVG element with its attributes. The namespace is read from the diagram's template (as body-diagram.js does), so
// no URL is written in src/; null when the template is missing.
function svgElement(tag, attributes) {
  const ns = document.getElementById("body-diagram-template")?.content.firstElementChild?.namespaceURI;
  if (ns === undefined) return null;
  const element = document.createElementNS(ns, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

// The 3D sidebar's graph dates: "Nov 20", with the year on both only when the first and last are in different years.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function graphDates(first, last) {
  const [a, b] = [localDate(first), localDate(last)]; // YYYY-MM-DD, local
  const short = (day) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8))}${a.slice(0, 4) === b.slice(0, 4) ? "" : `, ${day.slice(0, 4)}`}`;
  return [short(a), short(b)];
}

// The value first, so the three values share one line whatever the label length.
const tile = (value, label, attributes = {}, caption = null) =>
  h("div", { class: "tile", ...attributes }, h("span", { class: "tile-value" }, value), " ", h("span", { class: "tile-label" }, label), caption);

// "+3 vs last wk": the number is the value, the rest is the label. The region is there only when there is a change.
function changeTile(text) {
  if (text === null) return tile("–", "vs last wk");
  return tile(text.slice(0, text.indexOf(" ")), "vs last wk", { "data-region": "muscle-weekly-delta" });
}

function ratioTile(balance) {
  if (balance === null) return null;
  const { first, second, ratio } = balance;
  return tile(ratio === null ? "–" : `${ratio} : 1`, `${first.name} : ${second.name}`, { "data-region": "muscle-ratio" });
}

// `change` alters the height of `part`. The page is laid out once, then what is below slides from where it was: only
// transforms move, so a phone never lays the panel out again for every frame. A part that appears fades in, and one that
// grows uncovers its new end.
// What slides is solid, in the colour it lies on: what opens or closes under it must not be read through it.
function solid(element) {
  const colourOf = (part) => part.ownerDocument.defaultView.getComputedStyle(part).backgroundColor;
  const clear = (colour) => colour === "transparent" || /^rgba\(.*, 0(\.\d+)?\)$/.test(colour);
  if (!clear(colourOf(element))) return {};
  for (let at = element.parentElement; at !== null; at = at.parentElement) if (!clear(colourOf(at))) return { backgroundColor: [colourOf(at), colourOf(at)] };
  return {};
}
const SLIDE = { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
function slideUnder(part, change) {
  const win = part.ownerDocument.defaultView;
  const card = part.firstElementChild;
  const below = [];
  for (let at = part; at !== null && !at.classList.contains("muscle-panel"); at = at.parentElement) {
    for (let next = at.nextElementSibling; next !== null; next = next.nextElementSibling) if (!next.classList.contains("visually-hidden")) below.push(next);
  }
  if (!part.isConnected || win.matchMedia("(prefers-reduced-motion: reduce)").matches) { change(); return; }
  const tops = below.map((element) => element.getBoundingClientRect().top); // with a slide still running, where it is now
  const was = card.offsetHeight;
  const open = [...part.parentElement.querySelectorAll(".target-fold.is-open")].map((fold) => ({ fold, picture: pictureOf(fold) }));
  change();
  const closed = open.filter(({ fold }) => !fold.classList.contains("is-open"));
  for (const { fold, picture } of closed) if (!closed.some((other) => other.fold !== fold && other.fold.contains(fold))) fadeWithin(fold.closest(".muscle-panel"), picture); // under what comes up over it
  for (const element of [card, ...below]) for (const running of element.getAnimations()) if (running.id === "slide") running.cancel();
  const now = card.offsetHeight;
  const moves = below.map((element, i) => tops[i] - element.getBoundingClientRect().top);
  below.forEach((element, i) => {
    if (moves[i] !== 0) element.animate({ transform: [`translateY(${moves[i]}px)`, "none"], ...solid(element) }, { ...SLIDE, id: "slide" });
  });
  if (was === 0 && now > 0) card.animate({ opacity: [0, 1], transform: ["translateY(-8px)", "none"] }, { ...SLIDE, id: "slide" });
  else if (now > was) card.animate({ clipPath: [`inset(0 0 ${now - was}px 0 round 12px)`, "inset(0 round 12px)"] }, { ...SLIDE, id: "slide" });
  else if (now > 0 && now < was) card.animate({ boxShadow: [was - now, 0].map((by) => `0 ${by}px 0 0 ${win.getComputedStyle(card).backgroundColor}`) }, { ...SLIDE, id: "slide" }); // its end comes up with them
}

// The weekly target of one muscle: the button that opens it and the editor under it. Each tap saves at once (save
// resolves when it is stored and the view is up to date), one after the other, so quick taps never cross. The two
// numbers push each other along, so lowest is never over highest. Nothing here is replaced while it is used: a
// clicked button that left the page would count as a click outside and close the panel.
function targetEditor(detail, save, label) {
  const { muscle } = detail;
  let range = { min: detail.target.min, max: detail.target.max };
  let queue = Promise.resolve();
  // A part that opens and closes (app.css). Closed is inert and takes no room.
  const folding = (attributes, ...children) => h("div", { ...attributes, class: "target-fold", inert: true }, children);
  const show = (part, open) => { part.classList.toggle("is-open", open); part.inert = !open; };
  const toggle = button([label ?? h("span", { "data-region": "muscle-guide" }, detail.guideText), svgIcon("chevron", { size: 16 })], {
    class: "target-open", "data-action": "target-open", "aria-expanded": "false", "aria-controls": "target-editor",
    onClick: () => {
      const open = editor.inert;
      slideUnder(editor, () => {
        ask(false);
        show(editor, open);
        toggle.setAttribute("aria-expanded", String(open));
      });
    },
  });
  const error = h("p", { class: "error", role: "alert", hidden: true });
  const numbers = {};
  const steps = [];
  const isDefault = () => range.min === TARGET_RANGE.min && range.max === TARGET_RANGE.max;
  // Always there, dimmed when there is nothing to reset, so a tap on a number never changes the card's height.
  const reset = button(`Reset to ${TARGET_RANGE.min}–${TARGET_RANGE.max}`, {
    class: "target-line", "data-action": "target-reset", onClick: () => { if (!isDefault()) change({ ...TARGET_RANGE }); },
  });
  const everywhere = button("Use for every muscle", { class: "target-line", "data-action": "target-all", onClick: () => { slideUnder(confirm, () => ask(true)); keep.focus({ preventScroll: true }); } });
  const question = h("p", {});
  const keep = button("Cancel", { "data-action": "target-all-cancel", onClick: () => { slideUnder(confirm, () => ask(false)); everywhere.focus({ preventScroll: true }); } });
  const confirm = folding({ role: "alertdialog", "aria-label": "Confirm use for every muscle", "data-region": "target-confirm" },
    h("div", { class: "target-confirm" },
      question,
      keep,
      button("Apply", { class: "primary", "data-action": "target-all-confirm", onClick: () => { slideUnder(confirm, () => ask(false)); store(null); everywhere.focus({ preventScroll: true }); } })));
  const everywhereRow = folding({}, everywhere);
  function ask(open) {
    if (open) question.textContent = `Use ${range.min}–${range.max} for all ${TARGET_MUSCLES.length} muscles? Your other targets are replaced.`;
    show(confirm, open);
    show(everywhereRow, !open);
  }
  function draw() {
    for (const key of ["min", "max"]) {
      const was = Number(numbers[key].textContent || range[key]);
      // The new number comes from the side it moved to.
      if (numbers[key].textContent !== String(range[key])) numbers[key].replaceChildren(h("span", { "data-move": range[key] > was ? "up" : range[key] < was ? "down" : null }, range[key]));
    }
    for (const { key, by, element } of steps) element.setAttribute("aria-disabled", String(stepped(key, by) === null));
    reset.setAttribute("aria-disabled", String(isDefault()));
    toggle.setAttribute("aria-label", `Change the weekly target, ${range.min} to ${range.max} sets`);
  }
  function stepped(key, by) {
    const value = range[key] + by;
    if (value < (key === "min" ? TARGET_LIMITS.min : 1) || value > TARGET_LIMITS.max) return null;
    return key === "min" ? { min: value, max: Math.max(value, range.max) } : { min: Math.min(value, range.min), max: value };
  }
  function change(next) {
    if (next === null) return;
    range = next;
    if (!confirm.inert) slideUnder(confirm, () => ask(false));
    draw();
    store(muscle);
  }
  function store(which) {
    const wanted = range;
    queue = queue.then(() => save(which, wanted)).then(() => { error.hidden = true; }, (problem) => {
      showError(error, `The target was not saved: ${problem.message}`);
      range = { min: detail.target.min, max: detail.target.max }; // what is stored
      draw();
    });
  }
  const row = (key, name) => {
    numbers[key] = h("span", { class: "target-value", "aria-live": "polite", "data-region": `target-${key}` });
    const step = (by, icon, word) => {
      const element = button(svgIcon(icon, { size: 18 }), { class: "target-step", "data-action": `target-${key}-${word}`, "aria-label": `${name}, one set ${by > 0 ? "more" : "fewer"}`, onClick: () => change(stepped(key, by)) });
      steps.push({ key, by, element });
      return element;
    };
    return h("div", { class: "target-row", role: "group", "aria-label": `${name} weekly sets` },
      h("span", { class: "target-name" }, name), numbers[key],
      h("span", { class: "target-stepper" }, step(-1, "minus", "down"), step(1, "plus", "up")));
  };
  const editor = folding({ id: "target-editor", role: "group", "aria-label": `Weekly target, ${detail.label}`, "data-region": "target-editor" },
    h("div", { class: "target-card" }, row("min", "Lowest"), row("max", "Highest"), error, everywhereRow, confirm, reset));
  draw();
  ask(false);
  return { toggle, editor };
}

// The tiles. The weekly sets tile is for the eye: the three full sentences (the total, where it is against the default
// target, and the target itself) stay below it, visually hidden, so a screen reader loses nothing.
function weeklyRow(detail, save) {
  const { toggle, editor } = targetEditor(detail, save, "Change target");
  return h(
    "div",
    { class: "weekly", "data-region": "muscle-weekly" },
    h(
      "div",
      { class: "tiles" },
      tile(h("span", { "data-region": "muscle-weekly-value" }, detail.weeklyValueText), "Weekly sets", { "aria-hidden": "true" }, h("small", { class: "tile-note", "data-region": "muscle-guide" }, detail.guideText)),
      changeTile(detail.weekDeltaText),
      ratioTile(detail.balance),
    ),
    toggle,
    editor,
    h("p", { class: "visually-hidden", "data-region": "muscle-weighted" }, detail.weightedText),
    detail.positionText === null ? null : h("p", { class: "visually-hidden", "data-region": "muscle-position" }, detail.positionText),
    h("p", { class: "visually-hidden", "data-region": "muscle-target" }, detail.targetText),
  );
}

// The plot of one exercise's e1RM over its sessions, scaled to its own lowest and highest value. A single point is a
// dot. The axis text is HTML around the SVG, so it keeps its size at any width. compact (the 3D sidebar): a plot of a
// fixed height that stretches to the width, so its line and dots are drawn in screen pixels (non-scaling strokes; a
// dot is a round-capped stroke of no length) and a flat series sits in the middle.
function e1rmPlot(name, points, unit, compact) {
  const values = points.map((point) => point.e1RM);
  const [w, h2, pad] = compact ? [300, 51, 4] : [300, 100, 6];
  const svg = svgElement("svg", { class: "e1rm-plot", viewBox: `0 0 ${w} ${h2}`, role: "img", "aria-label": `Estimated 1RM, ${name}: ${values.join(", ")} ${unit}`, "data-region": "muscle-e1rm", ...(compact ? { preserveAspectRatio: "none" } : {}) });
  if (svg === null) return null;
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const at = points.map(({ e1RM }, i) => [
    points.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (points.length - 1),
    high === low ? h2 / 2 : h2 - pad - ((e1RM - low) / (high - low)) * (h2 - 2 * pad),
  ]);
  if (points.length > 1) svg.append(svgElement("polyline", { points: at.map((point) => point.join(",")).join(" ") }));
  svg.append(...at.map(([cx, cy]) => (compact ? svgElement("path", { class: "dot", d: `M${cx} ${cy}h0` }) : svgElement("circle", { cx, cy, r: 4 }))));
  return svg;
}

// name is null when the muscle has no exercise to show.
function graphContent(name, points, unit, compact) {
  if (name === null) return [h("p", { class: "muted" }, compact ? "Not enough sessions yet" : "Not enough sessions")];
  const title = compact
    ? h("p", { class: "graph-title" }, h("span", { class: "graph-kicker" }, `Estimated 1RM (${unit})`), " ", h("span", { class: "graph-name" }, name))
    : h("p", { class: "graph-title" }, `Estimated 1RM (${unit}): ${name}`);
  if (compact && points.length < 2) { // the sidebar: no plot, one line with the one value there is
    const value = points.length === 1 ? ` · ${keepUnits(`${points[0].e1RM} ${unit}`)}` : "";
    return [title, h("p", { class: "muted", "data-region": "graph-few" }, `Not enough sessions yet${value}`)];
  }
  const plot = points.length === 0 ? null : e1rmPlot(name, points, unit, compact);
  if (points.length < 2) return [title, plot, h("p", { class: "muted" }, "Not enough sessions")];
  const values = points.map((point) => point.e1RM);
  const [high, low] = [Math.max(...values), Math.min(...values)];
  return [
    title,
    h(
      "div",
      { class: "graph-frame" },
      compact && high === low
        ? h("div", { class: "graph-y graph-y--flat muted" }, h("span", { "data-region": "graph-max" }, keepUnits(`${high} ${unit}`)))
        : compact
        ? h("div", { class: "graph-y muted" }, h("span", { "data-region": "graph-max" }, keepUnits(`${high} ${unit}`)), h("span", { "data-region": "graph-min" }, keepUnits(`${low} ${unit}`)))
        : h("div", { class: "graph-y muted" }, h("span", { "data-region": "graph-max" }, `${high} ${unit}`), h("span", { "data-region": "graph-min" }, `${low} ${unit}`)),
      plot,
      h("div", { class: "graph-x muted" }, (compact ? graphDates(points[0].date, points.at(-1).date) : [localDate(points[0].date), localDate(points.at(-1).date)])
        .map((text, i) => h("span", { "data-region": i === 0 ? "graph-first" : "graph-last" }, text))),
    ),
  ];
}

// The bar of one exercise's share of the muscle's weighted weekly sets. An SVG attribute, as inline styles are refused.
function shareBar(percent) {
  const svg = svgElement("svg", { class: "share-bar", viewBox: "0 0 100 4", preserveAspectRatio: "none", "aria-hidden": "true" });
  if (svg === null) return null;
  svg.append(svgElement("rect", { class: "track", x: 0, y: 0, width: 100, height: 4 }), svgElement("rect", { class: "fill", x: 0, y: 0, width: percent, height: 4 }));
  return svg;
}

// The graph and, under it, one button per exercise with a weighted set this week. A tap redraws only the graph and
// moves aria-pressed, so the tapped button keeps focus. The percentages are of all the rows, primary and secondary, so
// they are shares of the weekly sets figure (each is rounded on its own). The default is the row with the most
// weighted sets, or with no rows the muscle's Top set exercise.
function graphAndRows(detail, body, compact = false) {
  const { primary, secondary } = detail.contributors;
  const all = [...primary, ...secondary];
  const total = all.reduce((sum, row) => sum + row.weighted, 0);
  const top = all.reduce((best, row) => (best === null || row.weighted > best.weighted ? row : best), null);
  const fallback = top?.exerciseId ?? detail.topSet?.exerciseId ?? null;
  const graph = h("div", { class: "e1rm-graph", "data-region": "muscle-graph" });
  const buttons = [];
  const show = (id) => {
    const name = id === null ? null : all.find((row) => row.exerciseId === id)?.name ?? detail.topSet.name;
    if (id === null) delete graph.dataset.exercise;
    else graph.dataset.exercise = id;
    graph.replaceChildren(...graphContent(name, detail.series?.[id] ?? [], detail.unit, compact).filter((part) => part !== null));
    for (const item of buttons) item.setAttribute("aria-pressed", String(item.dataset.exerciseId === id));
  };
  const group = (title, rows) => {
    if (rows.length === 0) return null;
    return h("div", { class: "contributors" }, h("h4", {}, title), h("ul", {}, rows.map((row) => {
      const percent = Math.round((row.weighted / total) * 100);
      const item = button("", {
        class: "contribution-row",
        "data-action": "muscle-exercise",
        "data-exercise-id": row.exerciseId,
        onClick: () => {
          const other = graph.dataset.exercise !== row.exerciseId;
          body.exercise = row.exerciseId;
          show(row.exerciseId);
          if (other) for (const part of graph.children) play(part, { opacity: [0, 1], filter: ["blur(3px)", "blur(0)"] }, MS.menu);
        },
      });
      item.replaceChildren(
        h("span", { class: "row-name" }, row.name), " ",
        h("span", { class: "row-figures muted" }, compact ? rowFigures(row) : row.text.slice(row.name.length + 2)), " ",
        h("span", { class: "row-share" }, `${percent}%`),
        shareBar(percent) ?? "",
      );
      buttons.push(item);
      return h("li", {}, item);
    })));
  };
  const rows = h("div", { "data-region": "muscle-rows" }, group("Primary credit", primary), group("Secondary credit", secondary));
  show(all.some((row) => row.exerciseId === body.exercise) ? body.exercise : fallback);
  return [graph, rows];
}

function topSetRows(topSet, compact = false) {
  if (topSet === undefined) return null;
  return [
    h("div", { class: "top-set", "data-region": "muscle-top-set" }, h("p", {}, compact ? keepUnits(topSet.text) : topSet.text)),
    topSet.stallText === null ? null : h("p", { class: "stall", "data-region": "muscle-stall" }, topSet.stallText),
  ];
}

// The 3D sidebar's version of the panel: the same data and regions, laid out for a narrow column beside the figure.
// The title is the muscle select (picker), with the name as a visually hidden heading for screen readers and the
// panel's label; it stays pinned and the rest scrolls, with the graph sticky at the top of the scroll area.
function sheetPanelFor(detail, body, picker, save) {
  const { toggle, editor } = targetEditor(detail, save);
  const change = detail.weekDeltaText;
  const { balance } = detail;
  const [graph, rows] = graphAndRows(detail, body, true);
  return h(
    "section",
    { class: "muscle-panel muscle-panel--3d", id: "muscle-panel", "data-region": "muscle-panel", "data-muscle": detail.muscle, "data-state": "ready", "aria-labelledby": "muscle-panel-heading" },
    h(
      "div",
      { class: "panel-head" },
      h("h3", { id: "muscle-panel-heading", tabindex: "-1", "data-region": "muscle-panel-heading", class: "visually-hidden" }, detail.label),
      picker,
    ),
    h(
      "div",
      { class: "sheet-scroll", "data-region": "muscle-scroll" },
      h(
        "div",
        { class: "weekly", "data-region": "muscle-weekly" },
        h("p", { class: "weekly-total", "aria-hidden": "true" }, h("span", { class: "weekly-value", "data-region": "muscle-weekly-value" }, detail.weeklyValueText), h("span", { class: "weekly-label" }, `sets, last ${WINDOW_DAYS} days`)),
        h(
          "p",
          { class: "weekly-status" },
          h("span", { class: "status-line" }, h("span", { class: "status-dot", "aria-hidden": "true" }), h("span", { "data-region": "muscle-status" }, statusWords(detail.position))),
          toggle,
          change === null ? null : h("span", { class: "muted", "data-region": "muscle-weekly-delta" }, change),
        ),
        editor,
        h("p", { class: "visually-hidden", "data-region": "muscle-weighted" }, detail.weightedText),
        detail.positionText === null ? null : h("p", { class: "visually-hidden", "data-region": "muscle-position" }, detail.positionText),
        h("p", { class: "visually-hidden", "data-region": "muscle-target" }, detail.targetText),
        balance === null ? null : h(
          "p",
          { class: "weekly-ratio", "data-region": "muscle-ratio" },
          h("span", { class: "muted" }, `${balance.first.name} : ${balance.second.name}`), " ",
          h("span", { class: "ratio-value" }, balance.ratio === null ? "–" : `${balance.ratio} : 1`),
        ),
      ),
      graph,
      rows,
      h(
        "div",
        { class: "sheet-foot" },
        h("p", { "data-region": "muscle-last" }, `Last trained: ${detail.lastTrainedText}`),
        topSetRows(detail.topSet, true),
      ),
    ),
  );
}

// data-state is "ready" once the panel is built: everything in it comes from the one read already done.
function panelFor(detail, body, onClose, save) {
  return h(
    "section",
    { class: "muscle-panel", id: "muscle-panel", "data-region": "muscle-panel", "data-muscle": detail.muscle, "data-state": "ready", "aria-labelledby": "muscle-panel-heading" },
    h(
      "div",
      { class: "panel-head" },
      h("h3", { id: "muscle-panel-heading", tabindex: "-1", "data-region": "muscle-panel-heading" }, detail.label),
      button("Close", { class: "small", "data-action": "muscle-close", onClick: onClose }),
    ),
    weeklyRow(detail, save),
    graphAndRows(detail, body),
    h("p", { "data-region": "muscle-last" }, `Last trained: ${detail.lastTrainedText}`),
    topSetRows(detail.topSet),
  );
}

export async function renderBodyView(ctx) {
  const { state, services } = ctx;
  const body = state.body;
  if (body.tab === "trends") {
    if (body.dropOutside !== null) body.dropOutside();
    body.dropOutside = null;
    body.reuse = false;
    // One muscle's page is deeper than the list, so it slides in over it and back off (motion.js).
    const content = await renderTrends(ctx);
    const open = body.trends.muscle !== null;
    return arrive(ctx, h("section", { class: "view", "aria-label": "Body", "data-flows": "", "data-page": open ? "muscle" : "list", "data-depth": open ? "1" : "0" }, bodyTabs(ctx), content));
  }
  const current = body.view;
  const load3d = body.flat ? null : ctx.body3d ?? null;
  let viewer = null; // the 3D viewer, once loaded and attached to this drawing
  let turnPending = false; // Front or Back pressed before the viewer was there

  const toggle = h(
    "div",
    { class: "view-toggle", role: "group", "aria-label": "Diagram view", "data-side": current },
    Object.entries(VIEW_LABELS).map(([view, label]) => button(label, {
      "aria-pressed": String(view === current),
      "data-action": "body-view",
      "data-view": view,
      onClick: async () => {
        body.view = view;
        if (load3d !== null) { // 3D: the figure turns; nothing is drawn again, so the selection stays
          showSide(view);
          if (viewer !== null) viewer.turnTo(view);
          else turnPending = true;
          return;
        }
        body.reuse = true; // only the view changes: the numbers are the ones already loaded
        state.focus = `[data-action="body-view"][data-view="${view}"]`; // the view is rebuilt below
        await ctx.rerender();
      },
    })),
    load3d === null ? null : h("span", { class: "knob", "aria-hidden": "true" }),
  );

  // Front and Back show the side facing the viewer (3D), after any turn. quiet (the idle spin): the look changes
  // (data-side, app.css) but not aria-pressed, so a screen reader is not told every half turn.
  function showSide(view, quiet = false) {
    body.view = view;
    if (toggle.dataset.side !== view) {
      toggle.dataset.side = view;
      const at = Object.keys(VIEW_LABELS).indexOf(view);
      if (toggle.isConnected) slideKnob(toggle.querySelector(".knob"), 1 - at, at);
    }
    if (quiet) return;
    for (const item of toggle.querySelectorAll("button")) item.setAttribute("aria-pressed", String(item.dataset.view === view));
  }

  // A failed read must not take the toggle down with it (as in Settings); and no diagram is better than one of zeros.
  let status = body.reuse ? body.status : null;
  let problem = null;
  if (status === null) {
    try {
      status = await services.logger.getMuscleStatus();
    } catch (error) {
      problem = error;
    }
  }
  body.status = status;
  body.reuse = false;

  if (status === null) {
    return h(
      "section",
      { class: "view", "aria-label": "Body" },
      [bodyTabs(ctx), toggle],
      h("p", { class: "error", role: "alert", "data-region": "body-error" }, `The muscle diagram could not be shown: ${problem.message}`),
    );
  }

  const details = status.details ?? {};
  if (load3d === null && body.selected !== null && !BODY_REGIONS[current].regions.some(({ muscle }) => muscle === body.selected)) body.selected = null;
  if (body.selected !== null && details[body.selected] === undefined) body.selected = null;

  const neglected = new Set(status.neglected);
  // Read again after a target changes: the top of each muscle's own target is its darkest shade.
  const diagramArgs = () => ({ values: status.values, view: current, max: (muscle) => targetFor(status.targets, muscle).max, neglected, above: new Set(status.above) });
  const drawDiagram = () => renderBodyDiagram({ ...diagramArgs(), selected: body.selected, label: `Muscle diagram, ${current} view, last ${WINDOW_DAYS} days.` });
  let svg = load3d !== null ? null : drawDiagram();
  // 3D: the stage keeps its size while the model loads, so the page does not jump. It holds the canvas, the body area
  // (the part the figure is framed in, with Front and Back at its foot) and, while a muscle is open, the sidebar.
  // 3D: the muscle select, as the sidebar's title (muscle) or at the top of the stage (null: "Choose a muscle"). A choice
  // opens or switches as the list does, and focus moves to the new sidebar's hidden heading. Script never focuses a select: iOS opens its picker.
  const pickable = LISTED_MUSCLES.filter((muscle) => details[muscle] !== undefined);
  function picker(muscle) {
    const pick = h(
      "select",
      { class: "muscle-pick", "aria-label": "Muscle", "data-action": "muscle-pick", onChange: () => {
        viaList = false;
        select(pick.value || null);
        sheet?.querySelector("h3")?.focus({ preventScroll: true });
      } },
      muscle === null ? h("option", { value: "" }, "Choose a muscle") : null,
      pickable.map((id) => h("option", { value: id }, details[id].label)),
    );
    pick.value = muscle ?? "";
    return h("span", { class: `muscle-pick-wrap${muscle === null ? " muscle-pick-wrap--stage" : ""}`, ...(muscle === null ? { tabindex: "-1", role: "group", "aria-label": "Choose a muscle" } : {}) }, pick);
  }
  const stagePick = load3d === null ? null : picker(null);
  // 3D: the way back to the full body while a muscle is open (app.css hides it otherwise); the sidebar has no Close.
  const arrow = svgElement("svg", { class: "body-back-icon", viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" });
  arrow?.append(svgElement("path", { d: "M15 5l-7 7 7 7", fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  // 3D: the arrows to the previous and the next muscle of the route, while one is open.
  const route = MUSCLE_ROUTE.filter((muscle) => details[muscle] !== undefined);
  const beside = (by) => route[(route.indexOf(body.selected) + by + route.length) % route.length];
  const steps = load3d === null ? null : h("div", { class: "muscle-steps", role: "group", "aria-label": "Other muscles" }, [[-1, "previous", "back"], [1, "next", "forward"]].map(([by, name, icon]) => button(
    svgIcon(icon, { size: 20 }), { "data-action": `muscle-${name}`, onClick: () => { viaList = false; select(beside(by)); } },
  )));
  function nameSteps() {
    if (steps === null || body.selected === null) return;
    [...steps.children].forEach((item, i) => item.setAttribute("aria-label", `${i === 0 ? "Previous" : "Next"} muscle: ${details[beside(i === 0 ? -1 : 1)].label}`));
  }
  const stage = load3d === null ? null : h("div", { class: `body-3d${body.selected !== null ? " is-open" : ""}`, "data-region": "body-3d", "data-no-pull": "" },
    h("div", { class: "body-area" }, stagePick, button(arrow ?? "‹", { class: "body-back", "data-action": "muscle-close", "aria-label": "Back to full body", onClick: () => close() }), steps, toggle));
  let sheet = null; // the open sidebar (3D)

  // A drag on the stage never scrolls the page and never starts pull-to-refresh (data-no-pull): on the figure it turns
  // and tilts it (body-3d.js), in the sidebar it scrolls only the sidebar's content, while that has somewhere to go.
  // Exception: with less than ROOM_OUTSIDE_PX of screen outside the stage, a swipe on the figure scrolls the page.
  if (stage !== null) {
    let lastY = 0;
    stage.addEventListener("touchstart", (event) => { lastY = event.touches[0]?.clientY ?? 0; }, { passive: true });
    stage.addEventListener("touchmove", (event) => {
      const y = event.touches[0]?.clientY ?? lastY;
      const dy = y - lastY;
      lastY = y;
      const scroller = event.target.closest?.(".sheet-scroll");
      if (scroller) {
        if (dy > 0 ? scroller.scrollTop > 0 : dy < 0 && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1) return;
      } else if (!event.target.closest?.(".muscle-sheet") && stage.ownerDocument.defaultView.innerHeight - stage.offsetHeight < ROOM_OUTSIDE_PX) {
        return;
      }
      if (event.cancelable) event.preventDefault();
    }, { passive: false });
  }
  const slot = h("div", { class: "muscle-slot", "data-region": "muscle-slot" });
  let viaList = false; // the panel was opened from the text list (keyboard, VoiceOver): focus goes into it and back

  // The open panel closes when the person taps or clicks anywhere else, or presses Escape. The listeners are on the
  // page's document, only while a panel is open, and they remove themselves once this section has left the page.
  function stopOutside() {
    if (body.dropOutside !== null) body.dropOutside();
    body.dropOutside = null;
  }
  function watchOutside() {
    stopOutside();
    const doc = section.isConnected ? section.ownerDocument : document;
    const onClick = (event) => {
      if (!section.isConnected) stopOutside();
      else if (!event.target.closest?.(INSIDE)) select(null);
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (section.isConnected) close();
      else stopOutside();
    };
    doc.addEventListener("click", onClick);
    doc.addEventListener("keydown", onKey);
    body.dropOutside = () => {
      doc.removeEventListener("click", onClick);
      doc.removeEventListener("keydown", onKey);
    };
  }

  function select(muscle) {
    const id = muscle !== null && details[muscle] !== undefined ? muscle : null;
    body.selected = id;
    body.exercise = null; // another muscle, or closed: back to that muscle's default exercise
    if (svg !== null) markSelected(svg, current, id);
    for (const item of list.querySelectorAll("button[data-muscle]")) item.setAttribute("aria-expanded", String(item.dataset.muscle === id));
    if (id === null) {
      if (stage !== null) { hideSheet(); stagePick.querySelector("select").value = ""; }
      else slot.replaceChildren();
      if (viewer !== null) viewer.select(null);
      stopOutside();
      return;
    }
    const panel = stage !== null ? sheetPanelFor(details[id], body, picker(id), saveTarget) : panelFor(details[id], body, close, saveTarget);
    if (stage !== null) showSheet(panel, true);
    else slot.replaceChildren(panel);
    if (viewer !== null) {
      viewer.select(id); // after the sidebar is in place: the viewer measures the space it leaves
      showSide(viewer.side()); // it may have turned to show the muscle
    }
    watchOutside();
    if (viaList) panel.querySelector("h3").focus({ preventScroll: true });
    if (stage === null) revealPanel(panel); // the sidebar is inside the stage: opening it never scrolls the page
  }

  // The 3D sidebar: slides in from the right (app.css) as the figure moves left; a switch replaces only its content,
  // so its accent colour can fade and its scroll starts at the top. On close the old one slides out without its id
  // and regions, and is removed.
  function showSheet(panel, entering) {
    const switched = sheet !== null;
    nameSteps();
    if (sheet === null) {
      sheet = h("div", { class: `muscle-sheet${entering ? " is-entering" : ""}` });
      stage.append(sheet);
    }
    sheet.dataset.status = STATUS_OF_POSITION[details[body.selected].position] ?? "none";
    sheet.replaceChildren(panel);
    if (switched) { // another muscle: its details settle in one after another
      play(panel.querySelector(".muscle-pick"), { opacity: [0, 1], filter: ["blur(3px)", "blur(0)"] }, MS.menu);
      [...panel.querySelector(".sheet-scroll").children].forEach((part, i) => play(part, { opacity: [0, 1], transform: ["translateY(8px)", "none"] }, 220, OUT, { delay: i * STAGGER_MS, fill: "backwards" }));
    }
    stage.classList.add("is-open");
  }
  // Stores a target (muscle null: every muscle's), then updates what depends on it in place: no read and no redraw, so
  // the open editor, its focus and the figure stay as they are.
  async function saveTarget(muscle, range) {
    status.targets = await services.logger.setMuscleTarget(muscle, range);
    status.above = aboveTarget(status.values, status.targets);
    for (const [id, detail] of Object.entries(details)) Object.assign(detail, targetFields(detail.weighted, targetFor(status.targets, id)));
    if (!section.isConnected) return;
    const open = details[body.selected];
    const panel = section.querySelector('[data-region="muscle-panel"]');
    if (open !== undefined && panel !== null) {
      for (const [name, text] of [["guide", open.guideText], ["target", open.targetText], ["position", open.positionText], ["status", statusWords(open.position)]]) {
        const element = panel.querySelector(`[data-region="muscle-${name}"]`);
        if (element !== null) element.textContent = text;
      }
      if (sheet !== null) sheet.dataset.status = STATUS_OF_POSITION[open.position] ?? "none";
    }
    viewer?.setStatus(statusFromDetails(details));
    if (svg !== null) {
      const next = drawDiagram();
      next.addEventListener("click", tapDiagram);
      svg.replaceWith(next);
      svg = next;
    }
    for (const { muscle: id, text } of listLines()) list.querySelector(`button[data-muscle="${id}"]`).textContent = text;
  }
  function hideSheet() {
    stage.classList.remove("is-open");
    if (sheet === null) return;
    const leaving = sheet;
    sheet = null;
    for (const element of leaving.querySelectorAll("[id], [data-region]")) { element.removeAttribute("id"); element.removeAttribute("data-region"); }
    leaving.inert = true;
    leaving.setAttribute("aria-hidden", "true");
    leaving.classList.replace("is-entering", "is-leaving") || leaving.classList.add("is-leaving");
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) leaving.remove();
    else setTimeout(() => leaving.remove(), 320); // the slide is 260 ms
  }

  function close() {
    const was = body.selected;
    const returnFocus = viaList;
    const inStage = stage?.contains(section.ownerDocument.activeElement) ?? false; // the arrow, or a select or row in the sidebar
    select(null);
    viaList = false;
    if (returnFocus && was !== null) list.querySelector(`button[data-muscle="${was}"]`)?.focus();
    else if (inStage) stagePick.focus({ preventScroll: true }); // the wrapper, never the select (iOS opens its picker)
  }

  // The list is out of sight until a button in it has focus (app.css), so a keyboard user can see where they are.
  const listLines = () => (load3d !== null
    ? LISTED_MUSCLES.filter((muscle) => details[muscle] !== undefined).map((muscle) => ({
      muscle,
      text: `${details[muscle].label}: ${statusWords(details[muscle].position)}${neglected.has(muscle) ? `, not trained in ${NEGLECTED_WEEKS} weeks` : ""}`,
    }))
    : intensityLines(diagramArgs()).map(({ muscle, label, word }) => ({ muscle, text: `${label}: ${word}` })));
  const list = h(
    "ul",
    {
      class: "visually-hidden body-list",
      "aria-label": load3d !== null ? `Muscle status, last ${WINDOW_DAYS} days` : `Muscle intensity, ${current} view, last ${WINDOW_DAYS} days`,
      "data-region": "body-list",
    },
    listLines().map(({ muscle, text }) => h("li", {}, button(text, {
      class: "list-open",
      "data-action": "muscle-open",
      "data-muscle": muscle,
      "aria-expanded": String(muscle === body.selected),
      "aria-controls": "muscle-panel",
      onClick: () => {
        viaList = true;
        select(muscle === body.selected ? null : muscle);
        if (body.selected === null) viaList = false;
      },
    }))),
  );

  // A tap is turned into the diagram's own coordinates with the SVG's transform, then resolved by geometry.
  function tapDiagram(event) {
    const matrix = svg.getScreenCTM();
    if (matrix === null) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const muscle = resolveTap(BODY_REGIONS[current].regions, [point.x, point.y]);
    viaList = false;
    select(muscle === null || muscle === body.selected ? null : muscle);
  }
  svg?.addEventListener("click", tapDiagram);

  const notes = [
    h("p", { class: "body-note", "data-region": "body-note" }, `Last ${WINDOW_DAYS} days. Every completed set counts, and secondary muscles count half.`),
    status.hasHistory ? null : h("p", { class: "body-note", "data-region": "body-empty" }, `No sets logged in the last ${NEGLECTED_WEEKS} weeks.`),
  ];
  // 3D: the stage right under the heading, so it fits the screen; the credit and the notes below it.
  const section = h(
    "section",
    { class: "view", "aria-label": "Body" },
    stage !== null
      ? [bodyTabs(ctx), stage, h("p", { class: "body-credit", "data-region": "body-credit" }, h("a", { href: "./assets/body/rank-body-LICENSE.txt", target: "_blank", rel: "noopener" }, CREDIT)), notes]
      : [bodyTabs(ctx), toggle, notes, svg === null ? h("p", { class: "muted" }, "The diagram could not be drawn here. The list below has the same information.") : svg, slot],
    list,
  );

  // 3D failed for this session: the 2D diagram from now on, with the data already read.
  function useFlat() {
    body.flat = true;
    body.reuse = true;
    if (section.isConnected) ctx.rerender();
  }
  if (load3d !== null) {
    ctx.afterAttach(() => {
      load3d().then((loaded) => {
        if (!section.isConnected) return; // a newer drawing took over while it loaded
        if (loaded.gone) { useFlat(); return; }
        viewer = loaded;
        viewer.attach(stage, {
          label: `3D muscle figure, coloured by status against the target, last ${WINDOW_DAYS} days. The muscle list has the same information.`,
          onPick: (muscle) => {
            viaList = false;
            select(muscle === null || muscle === body.selected ? null : muscle);
          },
          onLost: useFlat,
          areaWidth: () => stage.clientWidth - (sheet?.offsetWidth ?? 0),
          reserveBelow: () => stage.clientHeight - Math.min(steps.offsetTop, toggle.offsetTop) + 1,
          onSide: showSide,
        });
        viewer.setStatus(statusFromDetails(details));
        viewer.select(body.selected);
        if (turnPending) viewer.turnTo(body.view);
      }, useFlat);
    });
  }
  if (body.selected !== null) {
    if (stage !== null) showSheet(sheetPanelFor(details[body.selected], body, picker(body.selected), saveTarget), false);
    else slot.append(panelFor(details[body.selected], body, close, saveTarget));
    watchOutside();
  } else {
    stopOutside();
  }
  return arrive(ctx, section);
}
