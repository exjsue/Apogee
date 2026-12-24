// A short message over the tab bar that leaves by itself: with Undo after a delete, or what an action just did. One at a time. It is in the app's root
// but outside its drawing, so a redraw does not touch it.

import { h, button } from "./dom.js";
import { play, isStill, OUT, SHEET } from "./motion.js";

const SHOWN_MS = 6000;
const NOTE_MS = 4000;
let current = null; // { element, timer, win }

export function showToast(root, text, { undo }) {
  hideToast({ now: true });
  const win = root.ownerDocument.defaultView;
  const element = h("div", { class: "toast", role: "status", "data-region": "toast" }, h("span", {}, text),
    button("Undo", { "data-action": "undo", onClick: () => {
      hideToast();
      undo();
    } }));
  root.append(element);
  play(element, { opacity: [0, 1], transform: ["translateY(16px)", "none"] }, 280, SHEET);
  current = { element, timer: win.setTimeout(hideToast, SHOWN_MS), win };
}

// A view's own message (.pop-note), taken out of the page and floated over the tab bar. A tap sends it away early.
export function showNote(root, element) {
  hideToast({ now: true });
  const win = root.ownerDocument.defaultView;
  element.classList.add("toast");
  element.addEventListener("click", () => hideToast());
  root.append(element);
  play(element, { opacity: [0, 1], transform: ["translateY(16px)", "none"] }, 280, SHEET);
  current = { element, timer: win.setTimeout(hideToast, NOTE_MS), win };
}

export function hideToast({ now = false } = {}) {
  if (current === null) return;
  const { element, timer, win } = current;
  current = null;
  win.clearTimeout(timer);
  element.inert = true;
  if (now || isStill(element) || !element.isConnected) element.remove();
  else play(element, { opacity: [1, 0], transform: ["none", "translateY(8px)"] }, 180, OUT, { fill: "forwards" }).onfinish = () => element.remove();
}
