// The Body tab: a muscle diagram, front or back, shaded from the weighted sets of the last WINDOW_DAYS days, with
// markers for muscles not trained in NEGLECTED_WEEKS weeks and muscles above the target range. The numbers come from
// logger.getMuscleStatus (read only; nothing is stored); every threshold is in src/domain/body-status.js.
//
// The data is loaded each time the tab is drawn, but not when only the Front/Back button was pressed: that redraw
// reuses state.body.status (state.body.reuse), so a set logged a minute ago shows after leaving and re-entering.
//
// Tapping a muscle (resolved by geometry, src/ui/body-hit.js) or pressing its button in the text list opens a panel
// below the diagram with the MuscleDetail that logger.getMuscleStatus built (src/domain/muscle-detail.js); this file
// only draws the strings in it. The panel is not a modal. The selection (state.body.selected) lives in memory only:
// app.js clears it when the tab is left, and a change of view keeps it only if that muscle is on the new view.
// It closes by tapping the same muscle again, tapping elsewhere, the Close button, or Escape.

import { h, button } from "./dom.js";
import { renderBodyDiagram, intensityLines, markSelected } from "./body-diagram.js";
import { BODY_REGIONS } from "./body-regions.js";
import { resolveTap } from "./body-hit.js";
import { TARGET_RANGE, WINDOW_DAYS, NEGLECTED_WEEKS } from "../domain/body-status.js";
import { localDate } from "../domain/workout-edit.js";

export const freshBodyState = () => ({ view: "front", status: null, reuse: false, selected: null, exercise: null, dropOutside: null });

const VIEW_LABELS = { front: "Front", back: "Back" };

// What a tap or a click counts as "inside": it does not close the panel.
const INSIDE = ".body-diagram, .muscle-panel, .body-list, .view-toggle";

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

const tile = (label, value, attributes = {}) =>
  h("div", { class: "tile", ...attributes }, h("span", { class: "tile-label" }, label), " ", h("span", { class: "tile-value" }, value));

// "+3 vs last wk": the number large, the rest small; the text stays the same.
function deltaValue(text) {
  if (text === null) return "–";
  const space = text.indexOf(" ");
  return h("span", { "data-region": "muscle-weekly-delta" }, text.slice(0, space), h("small", {}, text.slice(space)));
}

function ratioTile(balance) {
  if (balance === null) return null;
  const { first, second, ratio } = balance;
  return tile(`${first.name} : ${second.name}`, ratio === null ? "–" : `${ratio} : 1`, { "data-region": "muscle-ratio" });
}

// The tiles. The weekly sets tile is for the eye: the three full sentences (the total, where it is against the default
// target, and the target itself) stay below it, visually hidden, so a screen reader loses nothing.
function weeklyRow(detail) {
  return h(
    "div",
    { class: "weekly", "data-region": "muscle-weekly" },
    h(
      "div",
      { class: "tiles" },
      tile("Weekly sets", h("span", { "data-region": "muscle-weekly-value" }, detail.weeklyValueText), { "aria-hidden": "true" }),
      tile("Change", deltaValue(detail.weekDeltaText)),
      ratioTile(detail.balance),
    ),
    h("p", { class: "visually-hidden", "data-region": "muscle-weighted" }, detail.weightedText),
    detail.positionText === null ? null : h("p", { class: "visually-hidden", "data-region": "muscle-position" }, detail.positionText),
    h("p", { class: "visually-hidden", "data-region": "muscle-target" }, detail.targetText),
  );
}

// The plot of one exercise's e1RM over its sessions, scaled to its own lowest and highest value. A single point is a
// dot. The axis text is HTML around the SVG, so it keeps its size at any width.
function e1rmPlot(name, points, unit) {
  const values = points.map((point) => point.e1RM);
  const svg = svgElement("svg", { class: "e1rm-plot", viewBox: "0 0 300 100", role: "img", "aria-label": `Estimated 1RM, ${name}: ${values.join(", ")} ${unit}`, "data-region": "muscle-e1rm" });
  if (svg === null) return null;
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const at = points.map(({ e1RM }, i) => [
    points.length === 1 ? 150 : 6 + (i * 288) / (points.length - 1),
    high === low ? 50 : 94 - ((e1RM - low) / (high - low)) * 88,
  ]);
  if (points.length > 1) svg.append(svgElement("polyline", { points: at.map((point) => point.join(",")).join(" ") }));
  svg.append(...at.map(([cx, cy]) => svgElement("circle", { cx, cy, r: 4 })));
  return svg;
}

// name is null when the muscle has no exercise to show.
function graphContent(name, points, unit) {
  if (name === null) return [h("p", { class: "muted" }, "Not enough sessions")];
  const title = h("p", { class: "graph-title" }, `Estimated 1RM (${unit}): ${name}`);
  const plot = points.length === 0 ? null : e1rmPlot(name, points, unit);
  if (points.length < 2) return [title, plot, h("p", { class: "muted" }, "Not enough sessions")];
  const values = points.map((point) => point.e1RM);
  return [
    title,
    h(
      "div",
      { class: "graph-frame" },
      h("div", { class: "graph-y muted" }, h("span", { "data-region": "graph-max" }, `${Math.max(...values)} ${unit}`), h("span", { "data-region": "graph-min" }, `${Math.min(...values)} ${unit}`)),
      plot,
      h("div", { class: "graph-x muted" }, h("span", { "data-region": "graph-first" }, localDate(points[0].date)), h("span", { "data-region": "graph-last" }, localDate(points.at(-1).date))),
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
function graphAndRows(detail, body) {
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
    graph.replaceChildren(...graphContent(name, detail.series?.[id] ?? [], detail.unit).filter((part) => part !== null));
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
          body.exercise = row.exerciseId;
          show(row.exerciseId);
        },
      });
      item.replaceChildren(
        h("span", { class: "row-name" }, row.name), " ",
        h("span", { class: "row-figures muted" }, row.text.slice(row.name.length + 2)), " ",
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

function topSetRows(topSet) {
  if (topSet === undefined) return null;
  return [
    h("div", { class: "top-set", "data-region": "muscle-top-set" }, h("p", {}, topSet.text)),
    topSet.stallText === null ? null : h("p", { class: "stall", "data-region": "muscle-stall" }, topSet.stallText),
  ];
}

// The guide, then Trend and Balance, behind one Details button, closed when the panel opens. They come after every
// visible row, so opening them moves nothing above.
function detailsRows(detail) {
  const inner = h(
    "div",
    { class: "panel-details", id: "muscle-details", "data-region": "muscle-details", hidden: true },
    h("p", { class: "muted", "data-region": "muscle-guide" }, detail.guideText),
    detail.trend === null ? null : h("p", { "data-region": "muscle-trend" }, `Trend: ${detail.trend.text}`),
    detail.balance === null ? null : h("p", { "data-region": "muscle-balance" }, `Balance: ${detail.balance.text}`),
  );
  const toggle = button("Details", {
    class: "small details-toggle",
    "data-action": "muscle-details",
    "aria-expanded": "false",
    "aria-controls": "muscle-details",
    onClick: () => {
      inner.hidden = !inner.hidden;
      toggle.setAttribute("aria-expanded", String(!inner.hidden));
    },
  });
  return [toggle, inner];
}

// data-state is "ready" once the panel is built: everything in it comes from the one read already done.
function panelFor(detail, body, onClose) {
  return h(
    "section",
    { class: "muscle-panel", id: "muscle-panel", "data-region": "muscle-panel", "data-muscle": detail.muscle, "data-state": "ready", "aria-labelledby": "muscle-panel-heading" },
    h(
      "div",
      { class: "panel-head" },
      h("h3", { id: "muscle-panel-heading", tabindex: "-1", "data-region": "muscle-panel-heading" }, detail.label),
      button("Close", { class: "small", "data-action": "muscle-close", onClick: onClose }),
    ),
    weeklyRow(detail),
    graphAndRows(detail, body),
    h("p", { "data-region": "muscle-last" }, `Last trained: ${detail.lastTrainedText}`),
    topSetRows(detail.topSet),
    detailsRows(detail),
  );
}

export async function renderBodyView(ctx) {
  const { state, services } = ctx;
  const body = state.body;
  const current = body.view;

  const toggle = h(
    "div",
    { class: "view-toggle", role: "group", "aria-label": "Diagram view" },
    Object.entries(VIEW_LABELS).map(([view, label]) => button(label, {
      "aria-pressed": String(view === current),
      "data-action": "body-view",
      "data-view": view,
      onClick: async () => {
        body.view = view;
        body.reuse = true; // only the view changes: the numbers are the ones already loaded
        state.focus = `[data-action="body-view"][data-view="${view}"]`; // the view is rebuilt below
        await ctx.rerender();
      },
    })),
  );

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

  const head = [h("h2", {}, "Body"), toggle];
  if (status === null) {
    return h(
      "section",
      { class: "view", "aria-label": "Body" },
      head,
      h("p", { class: "error", role: "alert", "data-region": "body-error" }, `The muscle diagram could not be shown: ${problem.message}`),
    );
  }

  const details = status.details ?? {};
  if (body.selected !== null && !BODY_REGIONS[current].regions.some(({ muscle }) => muscle === body.selected)) body.selected = null;
  if (body.selected !== null && details[body.selected] === undefined) body.selected = null;

  const neglected = new Set(status.neglected);
  const above = new Set(status.above);
  const args = { values: status.values, view: current, max: TARGET_RANGE.max, neglected, above };
  const svg = renderBodyDiagram({ ...args, selected: body.selected, label: `Muscle diagram, ${current} view, last ${WINDOW_DAYS} days.` });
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
      slot.replaceChildren();
      stopOutside();
      return;
    }
    const panel = panelFor(details[id], body, close);
    slot.replaceChildren(panel);
    watchOutside();
    if (viaList) panel.querySelector("h3").focus({ preventScroll: true });
    revealPanel(panel);
  }

  function close() {
    const was = body.selected;
    const returnFocus = viaList;
    select(null);
    viaList = false;
    if (returnFocus && was !== null) list.querySelector(`button[data-muscle="${was}"]`)?.focus();
  }

  // The list is out of sight until a button in it has focus (app.css), so a keyboard user can see where they are.
  const list = h(
    "ul",
    { class: "visually-hidden body-list", "aria-label": `Muscle intensity, ${current} view, last ${WINDOW_DAYS} days`, "data-region": "body-list" },
    intensityLines(args).map(({ muscle, label, word }) => h("li", {}, button(`${label}: ${word}`, {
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
  svg?.addEventListener("click", (event) => {
    const matrix = svg.getScreenCTM();
    if (matrix === null) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const muscle = resolveTap(BODY_REGIONS[current].regions, [point.x, point.y]);
    viaList = false;
    select(muscle === null || muscle === body.selected ? null : muscle);
  });

  const section = h(
    "section",
    { class: "view", "aria-label": "Body" },
    head,
    h("p", { class: "body-note", "data-region": "body-note" }, `Last ${WINDOW_DAYS} days. All completed sets count; effort is not tracked yet. Secondary muscles count half.`),
    status.hasHistory ? null : h("p", { class: "body-note", "data-region": "body-empty" }, `No sets logged in the last ${NEGLECTED_WEEKS} weeks.`),
    svg === null ? h("p", { class: "muted" }, "The diagram could not be drawn here. The list below has the same information.") : svg,
    slot,
    list,
  );
  if (body.selected !== null) {
    slot.append(panelFor(details[body.selected], body, close));
    watchOutside();
  } else {
    stopOutside();
  }
  return section;
}
