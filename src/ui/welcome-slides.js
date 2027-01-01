// The slides of the first screen: four small scenes of what Apogee does, made of the app's own parts with sample numbers.
// They go round by themselves until somebody touches them; the line under a slide fills as its time passes, and its end
// turns to the next (app.css: slide-time). A person who asked for less motion gets each scene's last picture, and turns
// the slides themselves. Nothing here reads or writes the database, and nothing is requested.

import { h } from "./dom.js";
import { svgElement, svgIcon } from "./svg-icon.js";
import { rankEmblem, rankName } from "./rank-emblem.js";
import { RANK_COUNT, DEFAULT_RANK_SET } from "../domain/rank-names.js";
import { play, isStill, OUT, SHEET } from "./motion.js";

const CREDIT = "3D model: CC BY-SA 4.0"; // the full credit is in the licence it links to
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Each scene is { title, text, scene, run, rest }. run(on) plays it from its start, `await on(ms)` being false once the
// slide has been left; rest() shows its last picture.

function setScene(picture) {
  const clock = h("span", {}, "2:00"), check = h("div", { class: "show-check" }, svgIcon("check", { size: 16 }));
  const card = h("div", { class: "slide-card show-set" }, h("b", {}, "Barbell Bench Press"),
    h("div", { class: "show-row" }, h("b", {}, "1"), h("span", {}, h("b", {}, "185"), " lb"), h("span", {}, h("b", {}, "8"), " reps"), check),
    h("div", { class: "show-rest" }, clock, h("i")));
  const scene = h("div", { class: "slide-scene" },
    h("div", { class: "show-body", "aria-hidden": "true" }, picture("body"), picture("body-lit")),
    h("a", { class: "show-credit", href: "./assets/body/rank-body-LICENSE.txt", target: "_blank", rel: "noopener" }, CREDIT),
    h("div", { "aria-hidden": "true" }, card));
  const rest = () => scene.classList.add("is-checked", "is-lit", "is-resting");
  return { title: "Track every workout.", text: "Every set lights up the muscles it trained.", scene, rest, async run(on) {
    scene.classList.remove("is-checked", "is-lit", "is-resting");
    clock.textContent = "2:00";
    if (!await on(450)) return;
    scene.classList.add("is-checked", "is-lit");
    play(check, { transform: ["none", "scale(1.25)", "none"] }, 320);
    if (!await on(250)) return;
    scene.classList.add("is-resting");
    for (const left of ["1:59", "1:58"]) {
      if (!await on(1000)) return;
      clock.textContent = left;
    }
  } };
}

function rankScene() {
  const ranks = Array.from({ length: RANK_COUNT }, (_, index) => index + 1);
  const items = ranks.map((rank) => h("div", { class: "show-rank", "data-rank": `${DEFAULT_RANK_SET}-${rank}` }, rankEmblem(DEFAULT_RANK_SET, rank, { progress: 1 }), h("span", {}, rankName(DEFAULT_RANK_SET, rank))));
  const scene = h("div", { class: "slide-scene", "aria-hidden": "true" }, h("div", { class: "show-ranks" }, items));
  return { title: "Rank every muscle.", text: `From ${rankName(DEFAULT_RANK_SET, 1)} to ${rankName(DEFAULT_RANK_SET, RANK_COUNT)}, one lift at a time.`, scene, rest() {}, async run() {
    items.forEach((item, index) => { // lowest to highest: the picture comes in while its ring closes
      const ring = item.querySelector(".rank-ring"), length = ring.getAttribute("stroke-dasharray").split(" ")[1], delay = 80 + index * 130;
      play(item, { opacity: [0, 1], transform: ["translateY(10px) scale(0.86)", "none"] }, 420, OUT, { delay, fill: "backwards" });
      play(ring, { strokeDasharray: [`0 ${length}`, `${length} ${length}`] }, 700, SHEET, { delay, fill: "backwards" });
    });
  } };
}

const FROM_LB = 205, TO_LB = 235;
function liftScene() {
  const number = h("b", {}, TO_LB), line = svgElement("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", focusable: "false" });
  line.append(svgElement("path", { d: "M0 92L9 84L18 86L27 72L36 74L45 60L54 63L63 48L72 50L81 34L90 30L100 6" }));
  const record = h("div", { class: "show-record" }, h("span", {}, "New record"));
  const scene = h("div", { class: "slide-scene", "aria-hidden": "true" }, h("div", { class: "slide-card show-lift" },
    h("div", {}, "Barbell Bench Press", h("small", {}, "3 months")), h("div", { class: "show-max" }, number, " lb estimated 1RM"), h("div", { class: "show-plot" }, line, record)));
  const rest = () => { number.textContent = TO_LB; };
  return { title: "See every lift climb.", text: "Moving from Strong? Bring your history.", scene, rest, async run(on) {
    play(line, { clipPath: ["inset(-20px 100% -20px -5px)", "inset(-20px -5px -20px -5px)"] }, 1000, SHEET, { delay: 150, fill: "backwards" });
    play(record, { opacity: [0, 1], transform: ["scale(0)", "none"] }, 300, OUT, { delay: 950, fill: "backwards" });
    for (let step = 0; step <= 20; step += 1) {
      number.textContent = Math.round(FROM_LB + (TO_LB - FROM_LB) * (1 - (1 - step / 20) ** 3));
      if (!await on(50)) { rest(); return; }
    }
  } };
}

function noneScene() {
  const rows = [["Account", "None"], ["Ads", "None"], ["Tracking", "None"], ["Price", "Free"]].map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, value)));
  return { title: "Keep it to yourself.", text: "Your training stays on your device.", scene: h("div", { class: "slide-scene" }, h("dl", { class: "slide-card show-none" }, rows)), rest() {}, async run() {
    rows.forEach((row, index) => play(row, { opacity: [0, 1], transform: ["translateY(8px)", "none"] }, 380, OUT, { delay: 60 + index * 70, fill: "backwards" }));
  } };
}

// picture(name): a fresh copy of one of the pictures in index.html. Returns { element, start, stop }.
export function createSlides({ picture }) {
  const scenes = [setScene(picture), rankScene(), liftScene(), noneScene()];
  const slides = scenes.map(({ title, text, scene }, index) => h("section", { class: "slide" }, scene, h("div", { class: "slide-words" }, h(index === 0 ? "h1" : "h2", {}, title), h("p", {}, text))));
  const track = h("div", { class: "slides-track", tabindex: "0", role: "group", "aria-label": `What Apogee does, ${scenes.length} slides` }, slides);
  const marks = scenes.map(({ title }, index) => h("button", { type: "button", "aria-label": title, onClick: () => { settle(); go(index); } }, h("i")));
  const bars = h("div", { class: "slides-bars" }, marks);
  const element = h("div", { class: "slides is-auto" }, track, bars);
  let at = -1, run = 0, goal = null; // goal: the slide that go() is on its way to, so that those it passes stay quiet

  const go = (index) => {
    goal = index;
    track.scrollTo({ left: index * track.clientWidth, behavior: isStill(track) ? "auto" : "smooth" });
  };
  const settle = () => { goal = null; element.classList.remove("is-auto"); }; // somebody took over: they stay where they are put

  function show(index) {
    const mine = ++run;
    at = index;
    element.dataset.at = index;
    slides.forEach((slide, one) => slide.classList.toggle("is-here", one === index));
    marks.forEach((mark, one) => {
      mark.classList.toggle("is-done", one < index);
      mark.classList.toggle("is-now", one === index);
      if (one === index) mark.setAttribute("aria-current", "true"); else mark.removeAttribute("aria-current");
    });
    if (isStill(element)) { scenes[index].rest(); return; }
    scenes[index].run(async (ms) => { await wait(ms); return mine === run && element.isConnected; });
  }

  track.addEventListener("scroll", () => {
    if (track.clientWidth === 0) return; // it has left the page
    const index = Math.min(scenes.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth)));
    if (goal !== null && index !== goal) return;
    goal = null;
    if (at !== -1 && index !== at) show(index);
  }, { passive: true });
  for (const touch of ["touchstart", "pointerdown", "wheel", "focusin"]) track.addEventListener(touch, settle, { passive: true });
  track.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    go(Math.min(scenes.length - 1, Math.max(0, at + step)));
  });
  bars.addEventListener("animationend", () => { if (element.classList.contains("is-auto")) go((at + 1) % scenes.length); });

  return {
    element,
    start: () => show(Math.max(0, at)),
    stop: () => { run += 1; element.classList.remove("is-auto"); scenes[Math.max(0, at)].rest(); },
  };
}
