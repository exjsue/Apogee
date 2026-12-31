// "How to do it": the About pane of an exercise's sheet (exercise-sheet.js). It shows the exercise's 3D demo
// (src/ui/demo-3d.js) with its working muscles and written steps (src/domain/exercise-demos.js), or, without a demo, the
// muscles on the body diagram. Nothing is stored.
// While the demos are paused (`demos.paused`), a note stands where the 3D figure was; the muscles and steps stay.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { formatLabel } from "../domain/format.js";
import { DEMOS } from "../domain/exercise-demos.js";
import { isStill } from "./motion.js";
import { renderBodyDiagram } from "./body-diagram.js";
import { foldNeckIntoTraps } from "../domain/body-display.js";

const STEPS = 1000; // of the scrubber
const THUMB = 22; // its width in pixels, as in app.css

const names = (ids) => ids.map(formatLabel).join(", ");

// The one switch for the 3D demos (the owner paused them, 2026-12-31, to polish them). false brings them back.
export const demos = { paused: true };

// The parts of the pane. root is the app's element; load gives the viewer (loadDemo3d). show(on) is called when the pane
// comes into sight or leaves it: the figure is loaded the first time it is seen and stands still while it is not.
export function aboutPane({ root, exercise, load }) {
  const demo = DEMOS[exercise.id];
  const works = musclesOf(exercise);
  if (demo === undefined) return { parts: [diagrams(exercise), works, h("p", { class: "muted" }, exercise.isCustom ? "Your own exercise: no demo or steps." : "No 3D demo for this one yet.")], show: () => {}, close: () => {} };
  if (demos.paused) return { parts: [h("p", { class: "demo-paused", "data-region": "demo-paused" }, "3D demos will be back shortly!"), works, ...instructions(demo)], show: () => {}, close: () => {} };
  let viewer = null, closed = false, asked = false, playing = !isStill(root); // Reduce Motion: it waits for a tap on Play

  const playButton = button([], { class: "demo-play", "data-action": "demo-play", hidden: true, onClick: () => {
    playing = !playing;
    viewer.setPlaying(playing);
    drawPlay();
  } });
  const drawPlay = () => {
    playButton.replaceChildren(svgIcon(playing ? "pause" : "play", { size: 20 }));
    playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
  };
  // The scrubber: one repetition from start to end. The whole bar follows a finger; the range input under it is for the
  // keyboard and screen readers (iOS moves its own ranges only by their thumb).
  const range = h("input", { type: "range", class: "demo-range", "data-field": "demo-scrub", min: "0", max: String(STEPS), step: "1", value: "0", "aria-label": "Position in the repetition", tabindex: "0" });
  const done = h("progress", { class: "demo-done", max: "1", value: 0, "aria-hidden": "true" }); // the track behind it, filled so far
  const drawTime = (share) => {
    range.value = String(Math.round(share * STEPS));
    done.value = share;
  };
  const seek = (share) => {
    const to = Math.max(0, Math.min(1, share));
    if (playing) { playing = false; drawPlay(); }
    viewer.seek(to);
    drawTime(to);
    range.setAttribute("aria-valuetext", `${Math.round(to * 100)} percent`);
  };
  range.addEventListener("input", () => seek(Number(range.value) / STEPS));
  range.addEventListener("keydown", (event) => { // a hundredth at a time, or a tenth
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    seek(Number(range.value) / STEPS + by / 100);
  });
  const scrub = h("div", { class: "demo-scrub", "data-region": "demo-scrub" }, done, range);
  let finger = null;
  const follow = (event) => {
    const box = range.getBoundingClientRect();
    seek((event.clientX - box.left - THUMB / 2) / (box.width - THUMB));
  };
  scrub.addEventListener("pointerdown", (event) => {
    if (finger !== null || event.button > 0) return;
    event.preventDefault();
    finger = event.pointerId;
    try { scrub.setPointerCapture(finger); } catch { /* a synthetic test pointer cannot be captured */ }
    range.focus({ preventScroll: true });
    follow(event);
  });
  scrub.addEventListener("pointermove", (event) => { if (event.pointerId === finger) follow(event); });
  for (const type of ["pointerup", "pointercancel"]) scrub.addEventListener(type, (event) => { if (event.pointerId === finger) finger = null; });
  const controls = h("div", { class: "demo-controls", hidden: true }, playButton, scrub);
  const resetButton = button("Reset view", { class: "demo-control demo-reset", "data-action": "demo-reset", hidden: true, onClick: () => {
    viewer.resetView();
    resetButton.hidden = true;
    playButton.focus({ preventScroll: true });
  } });
  const note = h("p", { class: "demo-note", role: "status", "data-region": "demo-note" }, "Loading…");
  const stage = h("div", { class: "demo-stage", "data-region": "demo-stage" }, note, resetButton);

  const failed = () => {
    note.textContent = "The 3D figure can't be shown on this device right now. The steps are below.";
    for (const element of [note, controls, playButton, resetButton]) element.hidden = element !== note;
  };
  const start = () => load().then((loaded) => {
    if (closed) return;
    viewer = loaded;
    viewer.show(stage, demo, {
      label: `${exercise.name}, shown in 3D. Drag to turn it, use two fingers to zoom.`,
      primary: exercise.primaryMuscles, secondary: exercise.secondaryMuscles, play: playing && seen, onLost: failed,
      onView: () => { resetButton.hidden = false; }, onTime: drawTime,
    });
    note.hidden = true;
    controls.hidden = playButton.hidden = false;
    drawPlay();
  }).catch(() => { if (!closed) failed(); });
  let seen = false;
  return {
    parts: [
      stage,
      controls,
      works,
      ...instructions(demo),
    ],
    show(on) {
      seen = on;
      if (on && !asked) { asked = true; start(); }
      else viewer?.setPlaying(on && playing);
    },
    close() { closed = true; },
  };
}

// What is written about the movement: the straps tag, the warning and the steps.
function instructions(demo) {
  return [
    demo.strapsRecommended === true ? h("p", { class: "demo-tag", "data-region": "demo-straps-tag" }, "Lifting straps recommended") : null,
    demo.warning === undefined ? null : h("div", { class: "demo-warning", role: "note" },
      svgIcon("warning", { size: 22 }),
      h("p", {}, h("strong", {}, "Warning"), demo.warning)),
    h("h3", {}, "How to do it"),
    h("ol", { class: "demo-steps" }, demo.steps.map((step) => h("li", {}, step))),
  ].filter((part) => part !== null);
}

// "Works Chest  Helps Triceps, Front delts"
function musclesOf(exercise) {
  const muscle = (kind, label, ids) => (ids.length === 0 ? null : h("p", { class: `demo-muscle demo-muscle--${kind}` }, h("span", { class: "muted" }, label), " ", names(ids)));
  return h("div", { class: "demo-muscles" }, muscle("works", "Works", exercise.primaryMuscles), muscle("helps", "Helps", exercise.secondaryMuscles));
}

// The body from the front and the back with the same two colours, for an exercise without a demo.
function diagrams({ primaryMuscles, secondaryMuscles }) {
  const values = foldNeckIntoTraps(Object.fromEntries([...secondaryMuscles.map((id) => [id, 0.2]), ...primaryMuscles.map((id) => [id, 1])]));
  return h("div", { class: "ex-diagrams", "data-region": "exercise-diagram" },
    ["front", "back"].map((view) => renderBodyDiagram({ values, view, max: 1, label: `Body, ${view}: ${names([...primaryMuscles, ...secondaryMuscles])}` })));
}
