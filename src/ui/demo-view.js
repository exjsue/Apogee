// "How to do it": the sheet that shows an exercise's 3D demo (src/ui/demo-3d.js) with its working muscles and written
// steps (src/domain/exercise-demos.js). It lies over the app outside the app's own drawing, so a redraw behind it (a rest
// timer that ends) neither closes it nor starts the movement again. Nothing is stored.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { formatLabel } from "../domain/format.js";
import { DEMOS } from "../domain/exercise-demos.js";
import { play, isStill, exitMs, MS, SHEET } from "./motion.js";
import { trapTab, pullToClose } from "./sheet.js";

const names = (ids) => ids.map(formatLabel).join(", ");

// Opens the sheet for an exercise that has a demo. root is the app's element, which cannot be reached while it is open;
// load gives the viewer (loadDemo3d); onClose is called once the sheet is gone.
export function openDemo({ root, exercise, load, onClose }) {
  const { body } = root.ownerDocument;
  const demo = DEMOS[exercise.id];
  let viewer = null, closed = false, playing = !isStill(root); // Reduce Motion: it waits for a tap on Play

  const playButton = button([], { class: "demo-control demo-play", "data-action": "demo-play", hidden: true, onClick: () => {
    playing = !playing;
    viewer.setPlaying(playing);
    drawPlay();
  } });
  const drawPlay = () => {
    playButton.replaceChildren(svgIcon(playing ? "pause" : "play", { size: 20 }));
    playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
  };
  const resetButton = button("Reset view", { class: "demo-control demo-reset", "data-action": "demo-reset", hidden: true, onClick: () => {
    viewer.resetView();
    resetButton.hidden = true;
    playButton.focus({ preventScroll: true });
  } });
  const note = h("p", { class: "demo-note", role: "status", "data-region": "demo-note" }, "Loading…");
  const stage = h("div", { class: "demo-stage", "data-region": "demo-stage" }, note, resetButton, playButton);

  const bar = h("div", { class: "sheet-bar sheet-bar--pull" },
    h("h2", { id: "demo-heading" }, exercise.name),
    button(svgIcon("close", { size: 18 }), { class: "round-button", "data-action": "demo-close", "aria-label": "Close", onClick: () => close() }));
  const muscle = (kind, label, ids) => (ids.length === 0 ? null : h("p", { class: `demo-muscle demo-muscle--${kind}` }, h("span", { class: "muted" }, label), " ", names(ids)));
  const panel = h("section", { class: "card sheet-panel demo-panel", role: "dialog", "aria-modal": "true", "aria-labelledby": "demo-heading" },
    h("div", { class: "sheet-pane" }, bar,
      h("div", { class: "sheet-scroll demo-scroll" },
        stage,
        h("div", { class: "demo-muscles" }, muscle("works", "Works", exercise.primaryMuscles), muscle("helps", "Helps", exercise.secondaryMuscles)),
        demo.warning === undefined ? null : h("div", { class: "demo-warning", role: "note" },
          svgIcon("warning", { size: 22 }),
          h("p", {}, h("strong", {}, "Warning"), demo.warning)),
        h("h3", {}, "How to do it"),
        h("ol", { class: "demo-steps" }, demo.steps.map((step) => h("li", {}, step))))));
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
    root.inert = false;
    body.classList.remove("demo-open");
    onClose();
    const ms = exitMs(MS.sheet);
    const going = pulled ? null : play(panel, { transform: ["none", "translateY(105%)"] }, ms, SHEET, { fill: "forwards" });
    if (going === null) { sheet.remove(); return; }
    sheet.classList.add("is-leaving");
    play(backdrop, { opacity: [0.8, 0] }, ms, SHEET, { fill: "forwards" });
    going.onfinish = () => sheet.remove();
  }
  pullToClose(bar, panel, () => close(true));

  root.inert = true;
  body.classList.add("demo-open");
  body.append(sheet);
  sheet.querySelector('[data-action="demo-close"]').focus({ preventScroll: true });

  const failed = () => {
    note.textContent = "The 3D figure can't be shown on this device right now. The steps are below.";
    for (const element of [note, playButton, resetButton]) element.hidden = element !== note;
  };
  load().then((loaded) => {
    if (closed) return;
    viewer = loaded;
    viewer.show(stage, demo, {
      label: `${exercise.name}, shown in 3D. Drag to turn it, use two fingers to zoom.`,
      primary: exercise.primaryMuscles, secondary: exercise.secondaryMuscles, play: playing, onLost: failed,
      onView: () => { resetButton.hidden = false; },
    });
    note.hidden = true;
    playButton.hidden = false;
    drawPlay();
  }).catch(() => { if (!closed) failed(); });
  return { close, element: sheet };
}
