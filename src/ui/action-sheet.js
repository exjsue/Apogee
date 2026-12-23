// A small sheet from the bottom of the screen, as tall as what it holds: an exercise's menu, RIR, the rest timer, putting
// things in order, and the Finish and Discard questions. It is closed by its button, Escape, a tap beside it, or by
// pulling its top down. `openSheet` lays one over the app outside the app's own drawing, like the exercise demo, so a
// redraw behind it (a rest that ends) neither closes it nor stops a finger that is dragging. `sheetFrame` only builds
// one, for the questions that the New tab draws from its state.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { play, stopMotion, isStill, exitMs, MS, OUT, SHEET } from "./motion.js";
import { trapTab, pullToClose } from "./sheet.js";

// `close(pulled)`: pulled when it already left the screen under the finger. `props` go on the sheet's outer element.
export function sheetFrame({ region, title, content, close, role = "dialog", ...props }) {
  const heading = h("h3", { id: `${region}-title` }, title);
  const body = h("div", { class: "sheet-body" }, content);
  const bar = h("div", { class: "sheet-bar sheet-bar--pull" }, heading,
    button(svgIcon("close", { size: 18 }), { class: "round-button", "data-action": "close-sheet", "aria-label": "Close", onClick: () => close() }));
  const panel = h("section", { class: "sheet-panel", role, "aria-modal": "true", "aria-labelledby": heading.id }, bar, body);
  const backdrop = h("div", { class: "sheet-backdrop", "aria-hidden": "true", onClick: () => close() });
  const element = h("div", {
    class: "sheet sheet--action", "data-region": region, "data-no-pull": "", ...props,
    onKeydown: (event) => {
      if (event.key === "Tab") trapTab(panel, event);
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    },
  }, backdrop, panel);
  pullToClose(bar, panel, () => close(true));
  return { element, panel, backdrop, body, heading };
}

let current = null; // the one open sheet

// Opens a sheet in the app's root, or, when one is open, turns that one into this (a menu row that leads on): it grows or
// shrinks to its new height from the bottom while the content changes. onClose runs once, when it starts to leave.
// Returns { body, close({ focus }), isOpen() }; focus: false leaves the focus to the caller.
export function openSheet({ root, region, title, content, focus = '[data-action="close-sheet"]', onClose = () => {} }) {
  const before = current !== null && current.root === root ? current : null;
  if (before === null) closeSheetNow();
  const was = before?.frame.panel.offsetHeight ?? 0;
  const { ownerDocument: doc } = root;
  const sheet = { root, onClose, returnTo: before?.returnTo ?? focusKey(doc.activeElement) };
  const close = (pulled = false) => leave(sheet, { pulled });
  sheet.frame = sheetFrame({ region, title, content, close, "data-anim": before === null ? "in" : null });
  current = sheet;
  if (before === null) {
    sheet.inert = [...root.children].filter((part) => !part.inert);
    for (const part of sheet.inert) part.inert = true;
    doc.body.classList.add("demo-open"); // the page behind does not scroll
    root.append(sheet.frame.element);
  } else {
    sheet.inert = before.inert;
    before.onClose();
    before.frame.element.replaceWith(sheet.frame.element);
    const { panel, body, heading } = sheet.frame;
    play(panel, { transform: [`translateY(${panel.offsetHeight - was}px)`, "none"] }, MS.pane, SHEET);
    for (const part of [heading, body]) play(part, { opacity: [0, 1] }, 200, OUT, { delay: 40, fill: "backwards" });
  }
  (sheet.frame.element.querySelector(focus) ?? sheet.frame.element.querySelector("button")).focus({ preventScroll: true });
  return { body: sheet.frame.body, isOpen: () => current === sheet, close: ({ focus: back = true } = {}) => leave(sheet, { back }) };
}

// The control that opened it, as a selector: the page may be drawn again before it closes.
const focusKey = (active) => ["data-action", "data-field", "data-exercise-id", "data-set-id"]
  .filter((name) => active?.hasAttribute(name)).map((name) => `[${name}="${CSS.escape(active.getAttribute(name))}"]`).join("");

function release(sheet) {
  current = null;
  for (const part of sheet.inert) part.inert = false;
  sheet.root.ownerDocument.body.classList.remove("demo-open");
}

function leave(sheet, { pulled = false, back = true }) {
  if (current !== sheet) return;
  const { element, panel, backdrop } = sheet.frame;
  release(sheet);
  sheet.onClose();
  if (back && sheet.returnTo !== "") sheet.root.querySelector(sheet.returnTo)?.focus({ preventScroll: true });
  if (pulled || isStill(element)) {
    element.remove();
    return;
  }
  const at = new DOMMatrix(element.ownerDocument.defaultView.getComputedStyle(panel).transform).m42; // it may still be on its way up
  stopMotion(panel);
  element.classList.add("is-leaving");
  element.inert = true;
  const ms = exitMs(MS.pane);
  play(backdrop, { opacity: [0.6, 0] }, ms, OUT, { fill: "forwards" });
  play(panel, { transform: [`translateY(${at}px)`, "translateY(105%)"] }, ms, SHEET, { fill: "forwards" }).onfinish = () => element.remove();
}

// At once, without motion or onClose: the tab is changing or the app is going away.
export function closeSheetNow() {
  if (current === null) return;
  const { frame } = current;
  release(current);
  frame.element.remove();
}

// ---- what goes in a sheet ----

export const sheetGroup = (...rows) => h("div", { class: "sheet-group" }, rows);

// One row of a menu: an icon, what it does, and a value at its right.
export function sheetRow(icon, label, { value = null, class: name = "", ...props }) {
  return button([svgIcon(icon, { size: 22 }), h("span", {}, label), value === null ? null : h("span", { class: "sheet-value" }, value)], { class: `sheet-row ${name}`.trim(), ...props });
}

// A wide button of a question.
export const sheetButton = (label, { class: name = "", ...props }) => button(label, { class: `sheet-button ${name}`.trim(), ...props });
