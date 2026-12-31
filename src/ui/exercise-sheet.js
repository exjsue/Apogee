// An exercise's sheet: one line of insight, and under it About (the 3D demo and the steps), History, Charts and Records.
// Opened by a row of the Exercises tab and by "How to do it" on the New tab. It lies over the app outside the app's own
// drawing, so a redraw behind it (a rest timer that ends) neither closes it nor starts the movement again. The numbers
// come from src/domain/exercise-report.js; nothing is stored.

import { h, button } from "./dom.js";
import { svgElement, svgIcon } from "./svg-icon.js";
import { segments } from "./fold.js";
import { noteKnobs, play, poseOf, slideKnob, stopMotion, swapPanes, exitMs, MS, OUT, SHEET } from "./motion.js";
import { trapTab, pullToClose } from "./sheet.js";
import { aboutPane } from "./demo-view.js";
import { exerciseRankCard } from "./exercise-rank.js";
import { loadDemo3d } from "./demo-3d.js";
import { formatCount, formatEffort, formatLabel } from "../domain/format.js";
import { setNumbers } from "../domain/workout-plan.js";
import { keepsRecords } from "../domain/strength.js";
import {
  CHART_SESSIONS, DAY_MS, MEASURES, REPORT_RANGES, chartsOf, chartValueText, dayText, insightOf, measureText, recordsOf, sessionsFor, setText, shareOf, stallChanges,
} from "../domain/exercise-report.js";
import { weightEntry } from "../domain/per-side.js";

const PANES = [["about", "About"], ["history", "History"], ["charts", "Charts"], ["records", "Records"]];
const HISTORY_PAGE = 20;
const LINE_DOTS = 30; // above this many sessions the line is drawn without a dot for each
const HEIGHT = 96;

const card = (props, ...children) => h("div", { class: "card", ...props }, ...children);
const head = (title, beside = null) => h("div", { class: "trend-card-head" }, h("h3", {}, title), beside);
const nothingLogged = () => card({ "data-region": "nothing-logged" }, h("h3", {}, "Nothing logged yet"), h("p", { class: "muted" }, "Finish a workout with this exercise and it shows here."));

// Opens the sheet. root is the app's element, which cannot be reached while it is open; history gives what
// logger.getExerciseHistory returns; tab is the pane shown first; onClose is called once the sheet is closed;
// openRank(muscle) shows that muscle in the Rankings tab.
export function openExercise({ root, exercise, history, onClose, openRank = null, tab = "about", load = loadDemo3d }) {
  const { body } = root.ownerDocument;
  const about = aboutPane({ root, exercise, load });
  let closed = false;
  let report = null; // { data, sets, sessions } once the history is read
  let failure = null;
  let range = 1;
  let listed = HISTORY_PAGE;
  const records = keepsRecords(exercise);
  let current = tab;

  const insight = h("p", { class: "ex-insight is-quiet", role: "status", "data-region": "exercise-insight" }, h("span", {}, "\u00a0"), h("small", {}, "\u00a0"));
  const panes = Object.fromEntries(PANES.map(([id, label]) => [id, h("div", { class: "sheet-scroll demo-scroll", role: "group", "aria-label": label, "data-pane": id, hidden: id !== tab })]));
  panes.about.append(...about.parts);

  const tabButtons = PANES.map(([id, label]) => button(label, { "aria-pressed": String(id === tab), "data-action": "exercise-pane", "data-pane-name": id, onClick: () => choose(id) }));
  const tabs = segments("exercise-pane", "About this exercise", tabButtons, PANES.findIndex(([id]) => id === tab));
  tabs.classList.add("segments--wide");
  function choose(id) {
    if (id === current) return;
    const at = (name) => PANES.findIndex(([other]) => other === name);
    const [from, to] = [at(current), at(id)];
    current = id;
    tabs.dataset.at = String(to);
    slideKnob(tabs.querySelector(".knob"), from, to);
    tabButtons.forEach((other, i) => other.setAttribute("aria-pressed", String(i === to)));
    swapPanes(panes[PANES[from][0]], panes[id], to > from ? 1 : -1);
    fill(id);
    about.show(id === "about");
  }

  // A pane is filled the first time it is looked at.
  const makers = { history: historyPane, charts: chartsPane, records: recordsPane };
  function fill(id) {
    if (id === "about" || panes[id].childElementCount > 0) return;
    if (failure !== null) panes[id].append(h("p", { class: "error", role: "alert" }, `This could not be read: ${failure.message}`));
    else if (report !== null) panes[id].append(...(id === "charts" ? rankCard() : []), ...(report.sessions.length === 0 ? [nothingLogged()] : makers[id]()));
  }

  // The exercise's rank, at the top of About and Charts, the two panes a sheet opens on. Nothing while Rankings is off.
  const rankCard = () => [exerciseRankCard(exercise, report.data, (muscle) => { close(); openRank(muscle); })].filter((one) => one !== null);

  // ---- history ----
  function historyPane() {
    const { data, sessions, sets } = report;
    const { prSets } = report.records ??= recordsOf(sets, sessions, data.unit);
    const cards = [...sessions].reverse().slice(0, listed).map((session) => {
      const numbers = setNumbers(session.sets);
      const name = data.workouts.get(session.workoutId)?.name;
      const note = data.notes.get(`${session.workoutId} ${exercise.id}`);
      return card({ "data-region": "exercise-session" },
        head(dayText(session.at, data.now), h("span", { class: "trend-note" }, [name, session.volume > 0 ? chartValueText("volume", session.volume, data.unit) : null].filter(Boolean).join(" · "))),
        note === undefined ? null : h("p", { class: "ex-note" }, note),
        h("ol", { class: "ex-sets" }, session.sets.map((set, i) => {
          const effort = Number.isInteger(set.rir) ? formatEffort(set).replace(/^(\S+) RIR$/, "RIR $1") : formatEffort(set);
          return h("li", {},
            h("span", { class: "ex-set-number" }, numbers[i] === null ? [h("span", { class: "warmup-mark", "aria-hidden": "true" }, "W"), h("span", { class: "visually-hidden" }, "Warm-up set")] : String(numbers[i])),
            h("span", {}, setText(set, data.unit)),
            records && prSets.has(set.id) ? h("span", { class: "ex-pr", "data-region": "pr" }, h("span", { "aria-hidden": "true" }, "★ PR"), h("span", { class: "visually-hidden" }, "personal record")) : null,
            effort === null ? null : h("span", { class: "ex-effort" }, effort));
        })));
    });
    const left = sessions.length - cards.length;
    return [...cards,
      left <= 0 ? null : button(`Show ${Math.min(HISTORY_PAGE, left)} more`, { class: "ex-wide", "data-action": "exercise-more", onClick: () => {
        listed += HISTORY_PAGE;
        panes.history.replaceChildren(...historyPane());
      } }),
      h("p", { class: "trend-foot" }, "RIR is reps in reserve: how many more you could have done." + (records ? " PR marks a set that was a record when you did it." : "")),
    ].filter(Boolean);
  }

  // ---- charts ----
  function chartsPane() {
    const { data, sessions, sets } = report;
    const { unit, now } = data;
    const shown = chartsOf(sessions, { unit, now, days: REPORT_RANGES[range].days });
    const changes = report.stalled ? stallChanges(sessions) : null;
    const share = report.share === undefined ? (report.share = shareOf(data.sets, exercise, data.exercises, now)) : report.share;
    const parts = [changes === null ? null : stallCard(changes)];
    if (sessions.length < CHART_SESSIONS) {
      return [card({ "data-region": "charts-few" }, h("h3", {}, `Charts need ${CHART_SESSIONS} sessions`),
        h("p", { class: "muted" }, `You have ${sessions.length}. A line through so few would suggest a trend that isn't there yet.`))];
    }
    // With a history shorter than the first range every range shows the same: no choice then.
    if (now - sessions[0].at > REPORT_RANGES[0].days * DAY_MS) {
      const buttons = REPORT_RANGES.map(({ label }, i) => button(label, { "aria-pressed": String(i === range), "data-action": "exercise-range", "data-range": String(i), onClick: () => {
        if (i === range) return;
        const from = range;
        range = i;
        const top = panes.charts.scrollTop;
        noteKnobs(panes.charts);
        panes.charts.replaceChildren(...rankCard(), ...chartsPane());
        panes.charts.scrollTop = top;
        const knob = panes.charts.querySelector('[data-knob="trend-range"] .knob');
        slideKnob(knob, from, i);
        panes.charts.querySelector(`[data-action="exercise-range"][data-range="${i}"]`).focus({ preventScroll: true });
        for (const chart of panes.charts.querySelectorAll("svg.ex-chart")) play(chart, { opacity: [0, 1], transform: ["scaleY(0.6)", "none"] }, MS.flow, SHEET);
        for (const text of panes.charts.querySelectorAll(".tile-value, .trend-note, .trend-axis")) play(text, { opacity: [0, 1], filter: ["blur(3px)", "blur(0)"] }, MS.menu, OUT);
      } }));
      const control = segments("trend-range", "Time shown", buttons, range);
      control.classList.add("segments--wide");
      parts.unshift(control);
    }
    const tile = (value, label) => h("div", { class: "tile" }, h("span", { class: "tile-value" }, value), h("span", { class: "tile-label" }, label));
    parts.push(h("div", { class: "trend-tiles" },
      tile(`${shown.perWeek}×`, "a week"),
      tile(shown.rir === null ? "–" : String(shown.rir), shown.rir === null ? "no RIR logged" : "average RIR"),
      share === null ? null : tile(share.percent === null ? "–" : `${share.percent}%`, `of your ${formatLabel(share.muscle).toLowerCase()} sets, last 4 weeks`)));
    if (shown.charts.length === 0) parts.push(card({}, h("p", { class: "muted" }, `Only ${formatCount(shown.sessions, "session")} in this time. Charts need ${CHART_SESSIONS}.`)));
    parts.push(...shown.charts.map((chart) => chartCard(chart, unit, now)));
    const total = shown.repRanges.reduce((sum, row) => sum + row.sets, 0);
    if (total > 0) {
      parts.push(card({ "data-region": "rep-ranges" }, head("Rep ranges", h("span", { class: "trend-note" }, "working sets")),
        shown.repRanges.map((row) => h("div", { class: "ex-share" }, h("span", {}, row.label), h("progress", { max: String(total), value: row.sets, "aria-hidden": "true" }), h("span", {}, String(row.sets))))));
    }
    return parts.filter(Boolean);
  }

  // ---- records ----
  function recordsPane() {
    if (!records) return [card({ "data-region": "no-records" }, h("h3", {}, "No records here"), h("p", { class: "muted" }, "Stretches and foam rolling don't count for PRs."))];
    const { data, sessions, sets } = report;
    const { bests, byReps, milestones, measure } = report.records ??= recordsOf(sets, sessions, data.unit);
    const line = (label, text, at) => h("div", { class: "ex-line" }, h("dt", {}, label), h("dd", {}, h("strong", {}, text), h("span", {}, dayText(at, data.now))));
    return [
      card({ "data-region": "bests" }, head("Bests"), h("dl", {}, bests.map(({ label, text, at }) => line(label, text, at)))),
      byReps.length === 0 ? null : card({ "data-region": "by-reps" }, head(measure === "help" ? "Least help for each rep count" : "Best weight for each rep count"), h("dl", {}, byReps.map(({ reps, weight, at }) => line(formatCount(reps, "rep"), measure === "help" ? measureText("help", weight, data.unit) : `${weight} ${data.unit}`, at)))),
      milestones.length < 2 ? null : card({ "data-region": "milestones" }, head("Each time you beat your best", h("span", { class: "trend-note" }, MEASURES[measure].words)),
        h("dl", {}, milestones.map(({ at, value }) => h("div", { class: "ex-line" }, h("dt", {}, dayText(at, data.now)), h("dd", {}, h("strong", {}, measureText(measure, value, data.unit))))))),
    ].filter(Boolean);
  }

  // ---- the sheet ----
  const bar = h("div", { class: "sheet-bar sheet-bar--pull" },
    h("h2", { id: "demo-heading" }, exercise.name),
    button(svgIcon("close", { size: 18 }), { class: "round-button", "data-action": "demo-close", "aria-label": "Close", onClick: () => close() }));
  const panel = h("section", { class: "card sheet-panel demo-panel", role: "dialog", "aria-modal": "true", "aria-labelledby": "demo-heading" },
    h("div", { class: "sheet-pane" }, bar, h("div", { class: "ex-head" }, insight, tabs), Object.values(panes)));
  const backdrop = h("div", { class: "sheet-backdrop", "aria-hidden": "true", onClick: () => close() });
  const sheet = h("div", { class: "sheet", "data-region": "demo-sheet", "data-no-pull": "", "data-anim": "in", onKeydown: (event) => {
    if (event.key === "Tab") trapTab(panel, event);
    if (event.key !== "Escape") return;
    event.preventDefault();
    close();
  } }, backdrop, panel);

  // pulled: the sheet already left the screen under a finger.
  function close(pulled = false) {
    if (closed) return;
    closed = true;
    about.close();
    root.inert = false;
    body.classList.remove("demo-open");
    onClose();
    const ms = exitMs(MS.sheet);
    const [at, dark] = [poseOf(panel).y, poseOf(backdrop).opacity]; // it may still be on its way up
    if (!pulled) stopMotion(panel);
    const going = pulled ? null : play(panel, { transform: [`translateY(${at}px)`, "translateY(105%)"] }, ms, SHEET, { fill: "forwards" });
    if (going === null) { sheet.remove(); return; }
    sheet.classList.add("is-leaving");
    play(backdrop, { opacity: [dark, 0] }, ms, SHEET, { fill: "forwards" });
    going.onfinish = () => sheet.remove();
  }
  pullToClose(bar, panel, () => close(true));

  root.inert = true;
  body.classList.add("demo-open");
  body.append(sheet);
  sheet.querySelector('[data-action="demo-close"]').focus({ preventScroll: true });
  about.show(tab === "about");

  history().then((data) => {
    if (closed) return;
    const sets = data.sets.filter((set) => set.exerciseId === exercise.id);
    const sessions = sessionsFor(sets, data.unit, weightEntry(exercise).times);
    const { text, detail, quiet, stalled = false } = insightOf(sessions, data.unit, data.now, records);
    report = { data, sets, sessions, stalled };
    insight.replaceChildren(h("span", {}, text), h("small", {}, detail));
    insight.classList.toggle("is-quiet", quiet);
    insight.dataset.ready = "";
    play(insight, { opacity: [0, 1] }, MS.menu);
    for (const one of rankCard()) {
      panes.about.prepend(one);
      play(one, { opacity: [0, 1] }, MS.menu);
    }
  }).catch((error) => {
    failure = error;
    insight.hidden = true;
  }).then(() => { if (!closed) fill(current); });
  return { close, element: sheet };
}

function stallCard(changes) {
  return card({ "data-region": "stall-changes" }, head("What else changed", h("span", { class: "trend-note" }, "last 3 sessions")),
    changes.length === 0 ? h("p", { class: "muted" }, "Your weekly sets and the time between sessions look about the same as before.")
      : h("dl", {}, changes.map(({ label, text }) => h("div", { class: "ex-line" }, h("dt", {}, label), h("dd", {}, h("strong", {}, text))))),
    changes.length === 0 ? null : h("p", { class: "trend-foot" }, "This changed at the same time as your progress stopped. It doesn't show that it was the cause."));
}

// One chart. A touch or a drag picks a session and writes its date and value above; until then the latest is there.
function chartCard({ id, label, kind, points }, unit, now) {
  const values = points.flatMap(({ value, effort }) => (effort === undefined || effort === null ? [value] : [value, effort]));
  const high = Math.max(...values);
  const low = kind === "bar" ? 0 : Math.min(...values);
  const x = (i) => ((i + 0.5) * 100) / points.length;
  const y = (value) => (high === low ? (kind === "bar" ? 0 : HEIGHT / 2) : kind === "bar" ? HEIGHT - (value / high) * HEIGHT : HEIGHT - 5 - ((value - low) / (high - low)) * (HEIGHT - 10));
  const withEffort = points.some(({ effort }) => effort !== undefined && effort !== null);
  const said = (i) => chartValueText(id, points[i].value, unit) + (withEffort && points[i].effort !== null ? `, ${points[i].effort} with effort` : "");
  const svg = svgElement("svg", { class: `ex-chart ${kind === "bar" ? "trend-bars" : "trend-line"}`, viewBox: `0 0 100 ${HEIGHT}`, preserveAspectRatio: "none", role: "img",
    "aria-label": `${label}, oldest first: ${points.map((_, i) => said(i)).join("; ")}` });
  const marks = [];
  if (kind === "bar") {
    const width = 100 / points.length;
    const bars = points.map(({ value }, i) => svgElement("rect", { class: "bar", x: i * width + width * 0.14, y: y(value), width: width * 0.72, height: HEIGHT - y(value) }));
    svg.append(...bars);
    marks.push((at) => bars.forEach((bar, i) => bar.classList.toggle("is-picked", i === at)));
  } else {
    const cursor = svgElement("path", { class: "cursor", d: "" });
    const dot = svgElement("path", { class: "dot", d: "" });
    const lineOf = (name, of) => {
      const own = points.map((point, i) => [i, of(point)]).filter(([, value]) => value !== null && value !== undefined);
      return [svgElement("polyline", { class: name, points: own.map(([i, value]) => `${x(i)},${y(value)}`).join(" ") }),
        own.length > LINE_DOTS ? null : svgElement("path", { class: `points ${name}`, d: own.map(([i, value]) => `M${x(i)} ${y(value)}h0`).join("") })];
    };
    svg.append(...[cursor, ...(withEffort ? lineOf("effort", ({ effort }) => effort) : []), ...lineOf("plain", ({ value }) => value), dot].filter(Boolean));
    marks.push((at) => {
      cursor.setAttribute("d", `M${x(at)} 0V${HEIGHT}`);
      dot.setAttribute("d", `M${x(at)} ${y(points[at].value)}h0`);
    });
  }
  const read = h("span", { class: "trend-note", "data-region": "chart-value" });
  const write = (at) => { read.textContent = `${dayText(points[at].at, now)}: ${said(at)}`; };
  write(points.length - 1);
  const box = h("div", { class: "trend-chart" }, svg);
  const pick = (event) => {
    if (event.type === "pointermove" && event.buttons === 0) return;
    const { left, width } = box.getBoundingClientRect();
    const at = Math.max(0, Math.min(points.length - 1, Math.floor(((event.clientX - left) / width) * points.length)));
    write(at);
    for (const mark of marks) mark(at);
  };
  box.addEventListener("pointerdown", pick);
  box.addEventListener("pointermove", pick);
  const limits = kind === "bar" ? `most ${chartValueText(id, high, unit)}` : low === high ? chartValueText(id, high, unit) : `${id === "time" ? chartValueText(id, low, unit) : low} to ${chartValueText(id, high, unit)}`;
  return card({ "data-region": "exercise-chart", "data-chart": id }, head(label, read), box,
    h("div", { class: "trend-axis", "aria-hidden": "true" }, h("span", {}, dayText(points[0].at, now)), h("span", {}, limits), h("span", {}, dayText(points.at(-1).at, now))),
    withEffort ? h("p", { class: "trend-foot" }, h("span", { class: "ex-key", "aria-hidden": "true" }), "With effort: the dashed line counts your RIR as reps you could have done. RIR is your own guess, so it is a rougher estimate.") : null,
    id === "drop" ? h("p", { class: "trend-foot" }, "Fewer reps lost between sets at the same weight can mean better endurance or more rest.") : null);
}
