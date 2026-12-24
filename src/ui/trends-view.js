// The Body tab's Trends view: a list of muscles with their weekly sets and main lifts, and one muscle's charts over
// 3, 6 or 12 months. All numbers come from logger.getTrends and src/domain/trends.js; this file only draws them.
// What is shown (range, open muscle) lives in memory only (state.body.trends).

import { h, button } from "./dom.js";
import { svgElement, svgIcon } from "./svg-icon.js";
import { segments } from "./fold.js";
import { play, MS, OUT, SHEET } from "./motion.js";
import { TREND_RANGES, MIN_WEEKS, FLAT_PERCENT, CHANGE_SESSIONS, direction, trendOf } from "../domain/trends.js";
import { TARGET_MUSCLES, positionOf, targetFor } from "../domain/body-status.js";
import { formatLabel, formatCount } from "../domain/format.js";

export const freshTrendsState = () => ({ range: 0, muscle: null, data: null, reuse: false, listScroll: 0, scrollTo: null, ranged: false });

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const POSITION_WORDS = { below: "below target", within: "in target range", above: "above target" };
const labelOf = (muscle) => (muscle === "traps" ? "Traps and neck" : formatLabel(muscle));
const fmt = (value) => String(Math.round(value * 2) / 2);
const signedSets = (value) => {
  const half = Math.round(value * 2) / 2;
  return half > 0 ? `+${half}` : half < 0 ? `−${-half}` : "0";
};
const signedPercent = (percent) => {
  if (percent === null) return "–";
  const whole = Math.round(percent);
  return whole > 0 ? `+${whole}%` : whole < 0 ? `−${-whole}%` : "0%";
};

function liftsText({ rated, up, down }) {
  if (rated === 0) return "not enough sessions yet";
  const one = rated === 1;
  const every = rated === 2 ? "both" : `all ${rated}`;
  if (up === rated) return one ? "main lift up" : `${every} lifts up`;
  if (down === rated) return one ? "main lift down" : `${every} lifts down`;
  if (up === 0 && down === 0) return one ? "main lift flat" : "lifts flat";
  return up === 0 ? `${down} of ${rated} lifts down` : `${up} of ${rated} lifts up`;
}

// Weekly sets as bars in a box that stretches to the width. band: the target range to shade, or null.
function bars(values, height, band, className, label) {
  const max = Math.max(band?.max ?? 0, 22, ...values);
  const width = 100 / values.length;
  const y = (value) => height - (value / max) * height;
  const svg = svgElement("svg", { class: className, viewBox: `0 0 100 ${height}`, preserveAspectRatio: "none", ...(label === null ? { "aria-hidden": "true" } : { role: "img", "aria-label": label }) });
  if (band !== null) svg.append(svgElement("rect", { class: "band", x: 0, y: y(band.max), width: 100, height: y(band.min) - y(band.max) }));
  svg.append(...values.map((value, i) => svgElement("rect", { class: "bar", x: i * width + width * 0.14, y: y(value), width: width * 0.72, height: height - y(value) })));
  return svg;
}

// One lift's best e1RM per week, with the gaps left out. Returns the plot and show(week), which marks a week (or none).
function liftPlot(name, weekly, unit) {
  const height = 46;
  const real = weekly.filter((value) => value !== null);
  const [low, high] = [Math.min(...real), Math.max(...real)];
  const x = (i) => ((i + 0.5) * 100) / weekly.length;
  const y = (value) => (high === low ? height / 2 : height - 5 - ((value - low) / (high - low)) * (height - 10));
  const points = weekly.map((value, i) => (value === null ? null : [x(i), y(value)])).filter((point) => point !== null);
  const svg = svgElement("svg", { class: "trend-line", viewBox: `0 0 100 ${height}`, preserveAspectRatio: "none", role: "img", "aria-label": `Estimated 1RM, ${name}: from ${real[0]} to ${real.at(-1)} ${unit}` });
  const cursor = svgElement("path", { class: "cursor", d: "" });
  const dot = svgElement("path", { class: "dot", d: "" });
  // A single session is a dot: a round-capped stroke of no length.
  const line = points.length === 1
    ? svgElement("path", { class: "dot", d: `M${points[0].join(" ")}h0` })
    : svgElement("polyline", { points: points.map((point) => point.join(",")).join(" ") });
  svg.append(cursor, line, dot);
  const show = (week) => {
    cursor.setAttribute("d", week === null ? "" : `M${x(week)} 0V${height}`);
    dot.setAttribute("d", week === null || weekly[week] === null ? "" : `M${x(week)} ${y(weekly[week])}h0`);
  };
  return { svg, show };
}

// Another range: the charts grow from their baseline, and the numbers that belong to it come into focus.
function redrawn(node) {
  for (const chart of node.querySelectorAll("svg.trend-mini, svg.trend-bars, svg.trend-line")) play(chart, { opacity: [0, 1], transform: ["scaleY(0.6)", "none"] }, MS.flow, SHEET);
  for (const text of node.querySelectorAll(".trend-sub, .trend-now, .trend-note, .trend-axis, .tile-value, .trend-percent")) play(text, { opacity: [0, 1], filter: ["blur(3px)", "blur(0)"] }, MS.menu, OUT);
}

const tile = (value, label) => h("div", { class: "tile" }, h("span", { class: "tile-value" }, value), h("span", { class: "tile-label" }, label));

export async function renderTrends(ctx) {
  const { state, services } = ctx;
  const view = state.body.trends;
  let data = view.reuse ? view.data : null;
  view.reuse = false;
  if (data === null) {
    try {
      data = await services.logger.getTrends();
    } catch (error) {
      return h("p", { class: "error", role: "alert", "data-region": "trends-error" }, `Trends could not be shown: ${error.message}`);
    }
  }
  view.data = data;

  // A tap redraws from the numbers already read, so the knobs slide and nothing is read again.
  async function redraw(focus) {
    view.reuse = true;
    state.body.reuse = true;
    state.focus = focus;
    await ctx.rerender();
  }

  // Before the page slides, so that it slides to where it will rest.
  const { scrollTo, ranged } = view;
  view.scrollTo = null;
  view.ranged = false;
  if (scrollTo !== null) ctx.afterAttach(() => window.scrollTo(0, scrollTo));
  const drawn = (node) => {
    if (ranged) ctx.afterAttach(() => redrawn(node));
    return node;
  };

  if (data.weeksLogged < MIN_WEEKS) {
    return h("div", { class: "card", "data-region": "trends-empty" },
      h("h2", {}, "Trends need a few weeks"),
      h("p", { class: "muted" }, `${data.weeksLogged === 0 ? "No sets logged yet." : `You have ${formatCount(data.weeksLogged, "week")} of workouts.`} Trends show from ${MIN_WEEKS} weeks, and a lift's change once it has ${CHANGE_SESSIONS} sessions.`));
  }

  const range = TREND_RANGES[view.range];
  const rangeButtons = TREND_RANGES.map(({ label }, i) => button(label, {
    "aria-pressed": String(i === view.range),
    "data-action": "trend-range",
    "data-range": String(i),
    onClick: () => {
      view.ranged = view.range !== i;
      view.range = i;
      return redraw(`[data-action="trend-range"][data-range="${i}"]`);
    },
  }));
  const rangeControl = segments("trend-range", "Time shown", rangeButtons, view.range);
  rangeControl.classList.add("segments--wide");

  if (view.muscle === null) {
    const rows = TARGET_MUSCLES.map((muscle) => ({ muscle, trend: trendOf(data, muscle, range.weeks) })).map(({ muscle, trend }) => {
      const position = positionOf(trend.now, targetFor(data.targets, muscle));
      return h("li", {}, button([
        h("span", { class: "trend-name" }, h("span", { class: "trend-muscle" }, labelOf(muscle)), h("span", { class: "trend-sub" }, liftsText(trend))),
        bars(trend.sets, 30, null, "trend-mini", null),
        h("span", { class: "trend-now" }, h("span", { class: `trend-dot${position === null ? "" : ` is-${position}`}`, "aria-hidden": "true" }), fmt(trend.now),
          h("span", { class: "visually-hidden" }, ` sets a week, ${POSITION_WORDS[position] ?? "no sets lately"}`)),
      ], {
        class: "trend-row",
        "data-action": "trend-open",
        "data-muscle": muscle,
        onClick: async () => {
          const win = window;
          view.listScroll = win.scrollY;
          view.muscle = muscle;
          view.scrollTo = 0;
          await redraw('[data-action="trend-back"]');
        },
      }));
    });
    return drawn(h("div", { "data-region": "trends-list" },
      rangeControl,
      h("div", { class: "trend-cols trend-head", "aria-hidden": "true" }, h("span", {}, "Muscle"), h("span", {}, "Sets each week"), h("span", {}, "Now")),
      h("ul", { class: "card trend-list" }, rows),
      h("p", { class: "trend-foot" }, `Now is your average weekly sets over the last 4 weeks. The dot compares it with that muscle's target. A lift counts as up or down when it moves more than ${FLAT_PERCENT}%.`)));
  }

  const muscle = view.muscle;
  const trend = trendOf(data, muscle, range.weeks);
  const target = targetFor(data.targets, muscle);
  const length = trend.weeks;
  const dateOf = (week) => new Date(data.end - 1 - (length - 1 - week) * WEEK_MS).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const axis = () => h("div", { class: "trend-axis", "aria-hidden": "true" }, h("span", {}, dateOf(0)), h("span", {}, dateOf(length - 1)));

  const chart = bars(trend.sets, 110, target, "trend-bars", `Weekly sets, ${labelOf(muscle)}, oldest first: ${trend.sets.join(", ")}`);
  const hint = h("span", { class: "trend-note", "data-region": "trend-week" });
  const marks = []; // one function per chart: show the picked week
  const barElements = chart.querySelectorAll(".bar");
  marks.push((week) => {
    barElements.forEach((bar, i) => bar.classList.toggle("is-picked", i === week));
    hint.textContent = week === null ? `shaded: target ${target.min}–${target.max}` : `week to ${dateOf(week)}: ${formatCount(trend.sets[week], "set")}`;
  });

  // A touch or a drag on any chart picks that week on all of them.
  function scrubbable(element) {
    const box = h("div", { class: "trend-chart" }, element);
    const pick = (event) => {
      if (event.type === "pointermove" && event.buttons === 0) return;
      const { left, width } = box.getBoundingClientRect();
      const week = Math.max(0, Math.min(length - 1, Math.floor(((event.clientX - left) / width) * length)));
      for (const mark of marks) mark(week);
    };
    box.addEventListener("pointerdown", pick);
    box.addEventListener("pointermove", pick);
    return box;
  }

  const lifts = trend.lifts.map((lift) => {
    const plot = liftPlot(lift.name, lift.weekly, data.unit);
    const value = h("span", { class: "trend-sub" });
    marks.push((week) => {
      plot.show(week);
      value.textContent = week === null ? `${lift.last} ${data.unit} last session` : lift.weekly[week] === null ? "no session that week" : `${lift.weekly[week]} ${data.unit}`;
    });
    return h("div", { class: "trend-lift", "data-exercise-id": lift.exerciseId },
      h("div", { class: "trend-card-head" }, h("h3", {}, lift.name),
        h("span", { class: "trend-percent", "data-direction": direction(lift.percent) }, signedPercent(lift.percent))),
      value,
      scrubbable(plot.svg));
  });

  const node = h("div", { "data-region": "trends-muscle", "data-muscle": muscle },
    button([svgIcon("back", { size: 16 }), "All muscles"], {
      class: "trend-back",
      "data-action": "trend-back",
      onClick: async () => {
        const win = window;
        view.muscle = null;
        view.scrollTo = view.listScroll;
        await redraw(`[data-action="trend-open"][data-muscle="${muscle}"]`);
        win.scrollTo(0, view.listScroll); // focusing the row may have moved it
      },
    }),
    h("h2", { class: "trend-title" }, labelOf(muscle)),
    rangeControl,
    h("div", { class: "trend-tiles" },
      tile(fmt(trend.now), "sets a week, last 4 weeks"),
      tile(trend.change === null ? "–" : signedSets(trend.change), "against the first 4 weeks shown"),
      tile(trend.rated === 0 ? "–" : `${trend.up} of ${trend.rated}`, "main lifts up")),
    h("div", { class: "card" },
      h("div", { class: "trend-card-head" }, h("h3", {}, "Weekly sets"), hint),
      scrubbable(chart),
      axis()),
    h("div", { class: "card" },
      h("div", { class: "trend-card-head" }, h("h3", {}, "Strength, estimated 1RM"), lifts.length === 0 ? null : h("span", { class: "trend-note" }, "touch a chart")),
      lifts.length === 0 ? h("p", { class: "muted" }, "No lift that trains this muscle directly has an estimated 1RM in this time.") : [lifts, axis()]),
    h("p", { class: "trend-foot" }, "Main lifts are the exercises that train this muscle directly and that you do most. Sets and strength moving together does not show that one caused the other."));
  for (const mark of marks) mark(null);
  return drawn(node);
}
