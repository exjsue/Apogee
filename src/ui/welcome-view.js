// The first screen for newcomers, in a browser tab (who sees it: src/app/welcome.js). It says what Apogee is under the
// 3D figure, and then shows how to add it to the Home Screen, with a small drawing of the phone that does the taps.
//
// iPhone gives a page no way to add itself, so there it can only show the steps. Android can: `install` holds the
// browser's own question (main.js keeps it), and without one the steps are shown instead. Nothing here reads or writes
// the database, and nothing is requested: the pictures are the app's own files, from the template in index.html.

import { h, button } from "./dom.js";
import { svgIcon } from "./svg-icon.js";
import { openSheet } from "./action-sheet.js";
import { play, hold, isStill, SHEET } from "./motion.js";
import { loadDemo3d } from "./demo-3d.js";
import { DEMOS } from "../domain/exercise-demos.js";
import { SEED_EXERCISES } from "../domain/seed.js";

const FIGURE = "seed-barbell-squat";
const FIGURE_VIEW = { yaw: 30, tilt: 4, closer: 0.9, sway: 14 }; // degrees; the still picture (assets/welcome) is the first frame of this
const icon = (name, size = 20) => svgIcon(name, { size, class: `is-${name}` });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- the drawing ----

const row = (name, picture, { dim = true, aim = null } = {}) => h("div", { class: dim ? "draw-row is-dim" : "draw-row", "data-aim": aim }, h("span", {}, name), icon(picture, 18));
const lines = () => h("div", { class: "draw-page" }, Array.from({ length: 5 }, () => h("i")));
const home = (logo) => [
  h("div", { class: "draw-home" }, Array.from({ length: 5 }, () => h("div", {}, h("i"))), h("div", { class: "draw-new", "data-aim": "icon" }, logo(), "Apogee"),
    h("div", { class: "draw-dock" }, Array.from({ length: 4 }, () => h("i")))),
  h("div", { class: "draw-open" }, logo()),
];
const dot = () => h("div", { class: "draw-dot" });

function iphoneDrawing({ start, host, logo, webApp }) {
  const address = h("b", {}, host);
  const controls = {
    menu: () => [h("div", { class: "draw-pill" }, h("span", { "data-aim": "menu" }, icon("lines")), address, h("span", {}, icon("reload"))), h("div", { class: "draw-round" }, icon("tabs"))],
    dots: () => [h("div", { class: "draw-round" }, icon("back")), h("div", { class: "draw-pill" }, h("span", {}, icon("lines")), address, h("span", {}, icon("reload"))), h("div", { class: "draw-round", "data-aim": "menu" }, icon("dots"))],
    share: () => [h("div", { class: "draw-pill" }, h("span", {}, icon("lines")), address, h("span", {}, icon("reload"))),
      h("div", { class: "draw-tools" }, h("span", {}, icon("back")), h("span", {}, icon("forward")), h("span", { "data-aim": "share" }, icon("share")), h("span", {}, icon("book")), h("span", {}, icon("tabs")))],
    any: () => h("div", { class: "draw-round", "data-aim": "share" }, icon("share", 26)),
  };
  return [
    lines(),
    h("div", { class: `draw-bar draw-bar--${start}` }, controls[start]()),
    start === "menu" || start === "dots" ? h("div", { class: `draw-menu draw-menu--${start}` }, row("Share", "share", { dim: false, aim: "share" }), row("Add Bookmark", "book"), row("Find on Page", "search")) : null,
    h("div", { class: "draw-sheet draw-sheet--list" },
      h("div", { class: "draw-site" }, logo(), h("div", {}, "Apogee", h("small", {}, host))),
      h("div", { class: "draw-list" }, row("Copy", "copy"), row("Find on Page", "search"), row("Add to Home Screen", "add-square", { dim: false, aim: "add-row" }))),
    h("div", { class: "draw-sheet draw-sheet--add" },
      h("div", { class: "draw-head" }, h("span", {}, "Cancel"), "Add to Home Screen", h("b", { "data-aim": "add" }, "Add")),
      h("div", { class: "draw-list" }, h("div", { class: "draw-row" }, h("div", { class: "draw-site" }, logo(), "Apogee")),
        webApp ? h("div", { class: "draw-row" }, h("span", {}, "Open as Web App"), h("div", { class: "draw-on" })) : null)),
    home(logo),
    dot(),
  ];
}

// A bar at the top with dots at its right, and their menu: a browser inside another app, and Android's own.
const topDrawing = ({ host, choice, picture, others, logo = null }) => [
  lines(),
  h("div", { class: "draw-top" }, h("span", {}, icon("close")), h("b", {}, host), h("span", { "data-aim": "menu" }, icon("dots"))),
  h("div", { class: "draw-menu draw-menu--top" }, others.map(([name, other]) => row(name, other)), row(choice, picture, { dim: false, aim: "choice" })),
  logo === null ? null : home(logo),
  dot(),
];

// ---- the steps: what the list says, and the scenes of the drawing each covers: [scene, what is tapped, rest before it] ----

const share = () => icon("share", 18);
const START = {
  menu: { text: () => ["Tap ", icon("lines", 18), " by the address, then Share"], scenes: [["page", "menu", 900], ["menu", "share", 700]] },
  dots: { text: () => ["Tap ", icon("dots", 18), " by the address, then Share"], scenes: [["page", "menu", 900], ["menu", "share", 700]] },
  share: { text: () => ["Tap ", share(), " at the bottom"], scenes: [["page", "share", 1100]] },
  chrome: { text: () => ["Tap ", share(), " by the address"], scenes: [["page", "share", 1100]] }, // the address may be at the top or the bottom
  any: { text: () => ["Tap ", share(), " in your browser"], scenes: [["page", "share", 1100]] },
};
const openStep = { text: () => "Open Apogee from your Home Screen", scenes: [["home", "icon", 1300], ["open", null, 1700]] };
const iphoneSteps = (start, webApp) => [
  START[start],
  { text: () => "Tap Add to Home Screen", hint: webApp ? "Not in the list? Tap View More first." : "It is further down the list.", scenes: [["list", "add-row", 1000]] },
  { text: () => "Tap Add", hint: webApp ? "Leave Open as Web App on." : null, scenes: [["add", "add", 1100]] },
  openStep,
];
const insideSteps = [
  { text: () => ["Tap ", icon("dots", 18), " at the top right"], scenes: [["page", "menu", 1000]] },
  { text: () => "Choose Open in external browser", hint: "It may name Safari or Chrome.", scenes: [["menu", "choice", 1300]] },
  { text: () => "Add it to your Home Screen there", hint: "This page opens again, in your browser.", scenes: [["page", null, 2200]] },
];
const androidSteps = [
  { text: () => "Open your browser\u2019s menu", scenes: [["page", "menu", 1000]] },
  { text: () => "Choose Add to Home screen", hint: "Some browsers say Install.", scenes: [["menu", "choice", 1300]] },
  openStep,
];

// Plays the steps round and round until the drawing leaves the page. A person who asked for less motion gets each
// step's last picture instead, by tapping the step.
function stepPlayer(phone, list, steps) {
  let run = 0;
  const mark = (at) => [...list.querySelectorAll("button")].forEach((element, index) => {
    element.classList.toggle("is-now", index === at);
    if (index === at) element.setAttribute("aria-current", "step"); else element.removeAttribute("aria-current");
  });
  async function start(from = 0) {
    const mine = ++run;
    const on = async (ms) => { await wait(ms); return mine === run && phone.isConnected; };
    const finger = phone.querySelector(".draw-dot");
    for (const element of phone.querySelectorAll(".is-hit")) element.classList.remove("is-hit");
    finger.classList.remove("is-shown", "is-down");
    phone.classList.remove("is-blank");
    if (isStill(phone)) {
      phone.dataset.scene = steps[from].scenes.at(-1)[0];
      mark(from);
      return;
    }
    let was = null;
    for (let at = from; ; at = (at + 1) % steps.length) {
      if (at === 0 && phone.dataset.scene !== "page") {
        phone.classList.add("is-blank");
        if (!await on(300)) return;
        phone.dataset.scene = "page";
        if (!await on(350)) return;
        phone.classList.remove("is-blank");
      }
      mark(at);
      for (const [scene, aim, rest] of steps[at].scenes) {
        phone.dataset.scene = scene;
        if (!await on(rest)) return;
        if (aim === null) continue;
        const target = phone.querySelector(`[data-aim="${aim}"]`), a = target.getBoundingClientRect(), box = phone.getBoundingClientRect();
        const x = Math.round(a.left + a.width / 2 - box.left - phone.clientLeft), y = Math.round(a.top + a.height / 2 - box.top - phone.clientTop - (aim === "icon" ? 8 : 0));
        const place = `${x}px ${y}px`;
        finger.animate({ translate: [was ?? place, place] }, { duration: 550, easing: SHEET, fill: "forwards" });
        was = place;
        hold(phone, { "--tap-x": `${x}px`, "--tap-y": `${y}px` });
        finger.classList.add("is-shown");
        if (!await on(720)) return;
        finger.classList.add("is-down");
        target.classList.add("is-hit");
        if (!await on(230)) return;
        finger.classList.remove("is-down");
        if (!await on(130)) return;
        finger.classList.remove("is-shown");
        target.classList.remove("is-hit");
      }
    }
  }
  return { start, stop: () => { run += 1; } };
}

// ---- the screen ----

// kind, app: from browserKind. install: { event, onInstalled }. host: the address to show. onEnter: opens the app here;
// called once.
export function showWelcome(root, { kind, app = null, install = { event: null }, host, address, onEnter, loadFigure = loadDemo3d }) {
  const pictures = root.ownerDocument.getElementById("welcome-pictures").content;
  const picture = (name) => root.ownerDocument.importNode(pictures.querySelector(`[data-picture="${name}"]`), true);
  const logo = () => picture("logo");
  const safari = ["ios-menu", "ios-dots", "ios-share"].includes(kind), browser = safari ? "Safari" : "This browser";
  const inside = kind === "inside", android = kind === "android", computer = kind === "computer";
  let player = null, entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    player?.stop();
    const go = () => { root.classList.remove("is-welcome"); onEnter(); };
    const leaving = play(screen, { opacity: [1, 0] }, 220, "ease-out", { fill: "forwards" });
    if (leaving === null) go(); else leaving.onfinish = go;
  }

  // ---- what Apogee is ----
  const stage = h("div", { class: "welcome-stage" }, picture("figure"));
  const words = [h("h1", {}, h("span", {}, "Track every workout."), " ", h("span", {}, "Keep it to yourself.")),
    h("p", { class: "welcome-lead" }, "Free, with no account, ads or tracking. Your training stays on your device.")];
  const addButton = button(android ? "Install Apogee" : "Add to Home Screen", { class: "primary welcome-main", "data-action": "welcome-add", onClick: () => add() });
  const useButton = button(computer ? "Use it on this computer" : inside ? "Just look around here" : "Just use it in this tab",
    { class: "welcome-quiet", "data-action": "welcome-use", onClick: () => (computer || android ? enter() : warn()) });
  const hello = h("section", { class: "welcome-panel welcome-hello" },
    h("div", { class: "welcome-figure" }, h("div", { class: "welcome-brand" }, logo(), "Apogee"), stage),
    h("div", { class: "welcome-words" }, words, computer
      ? h("div", { class: "welcome-computer" }, h("div", { class: "welcome-code" }, picture("code")),
        h("div", {}, h("h2", {}, "Apogee is made for your phone"), h("p", {}, "Point its camera here, or go to apogeelift.com on it."), useButton))
      : [addButton, useButton]));

  // ---- how to add it ----
  const how = h("section", { class: "welcome-panel welcome-how", "aria-labelledby": "welcome-how-title", inert: true });
  const starts = { "ios-menu": "menu", "ios-dots": "dots", "ios-share": "share", "ios-chrome": "chrome", "ios-other": "any" };
  function drawHow(start = starts[kind]) {
    player?.stop();
    const webApp = kind === "ios-menu" || kind === "ios-dots";
    const steps = inside ? insideSteps : android ? androidSteps : iphoneSteps(start, webApp);
    const drawing = inside ? topDrawing({ host, choice: "Open in external browser", picture: "open-out", others: [["Refresh", "reload"], ["Copy link", "copy"]] })
      : android ? topDrawing({ host, choice: "Add to Home screen", picture: "add-square", others: [["Bookmarks", "book"], ["Find in page", "search"]], logo })
        : iphoneDrawing({ start: start === "chrome" ? "any" : start, host, logo, webApp });
    const phone = h("div", { class: inside || android ? "welcome-phone welcome-phone--top" : "welcome-phone", "data-scene": "page", "data-start": start, "aria-hidden": "true" }, drawing);
    const list = h("ol", { class: "welcome-steps" }, steps.map((step, index) => h("li", {}, h("button", { type: "button", onClick: () => player.start(index) },
      h("span", { class: "welcome-number" }, index + 1), h("span", {}, step.text(), step.hint ? h("small", {}, step.hint) : null)))));
    const copied = button("Copy the address instead", { class: "welcome-other", "data-action": "welcome-copy", onClick: async () => {
      try {
        await navigator.clipboard.writeText(address);
        copied.textContent = "Copied. Paste it in Safari or Chrome.";
      } catch {
        copied.textContent = `Go to ${host} in your browser`;
      }
    } });
    how.replaceChildren(
      button(icon("back", 24), { class: "welcome-back", "data-action": "welcome-back", "aria-label": "Back", onClick: () => turn(hello, how, addButton) }),
      h("h2", { id: "welcome-how-title" }, inside ? "First, open this page in your browser" : android ? "Add it to your Home Screen" : "Add it before you log"),
      h("p", { class: "welcome-lead" }, inside ? `${app ?? "This app"}${app === null ? "" : "\u2019s own browser"} can\u2019t add Apogee to your Home Screen, and workouts logged here would stay in here.`
        : android ? "It then opens full screen, like any other app." : `${browser} and the Home Screen app keep separate data. Workouts you log in this tab won\u2019t show up there.`),
      phone, list,
      ...(inside ? [copied] : webApp ? [button(start === "share" ? "There\u2019s no Share button there" : "My Share button is at the bottom",
        { class: "welcome-other", "data-action": "welcome-layout", onClick: () => { drawHow(start === "share" ? starts[kind] : "share"); player.start(); how.querySelector('[data-action="welcome-layout"]').focus({ preventScroll: true }); } })] : []),
    );
    player = stepPlayer(phone, list, steps);
  }

  const screen = h("main", { class: "welcome", "data-kind": kind }, hello, how);

  function turn(to, from, focus) {
    from.inert = true;
    to.inert = false;
    root.ownerDocument.defaultView.scrollTo(0, 0);
    if (to === how) player.start(); else player?.stop();
    focus?.focus({ preventScroll: true });
  }
  function showHow() {
    drawHow();
    turn(how, hello, how.querySelector('[data-action="welcome-back"]'));
  }

  async function add() {
    const question = install.event;
    if (!android || question === null) { showHow(); return; }
    install.event = null; // the browser takes each question once
    try {
      await question.prompt();
      await question.userChoice;
    } catch {
      showHow();
    }
  }
  install.onInstalled = () => {
    if (entered) return;
    addButton.hidden = true;
    words[1].textContent = "Apogee is on your Home Screen. Open it from there.";
    words[1].setAttribute("role", "status");
  };

  // Using the tab on an iPhone is allowed, but not without knowing what can happen to the workouts.
  function warn() {
    const sheet = openSheet({ root, region: "welcome-warning", title: inside ? "Fine for a look, not for logging" : `${browser} may not keep your workouts`, content: [
      h("p", { class: "welcome-lead" }, inside ? `Anything you log here stays inside ${app ?? "this app"}. Open Apogee in your own browser before you start tracking.`
        : "It can delete them if you don\u2019t come back for a week, and they won\u2019t move to the Home Screen app by themselves. On your Home Screen, they stay."),
      button(inside ? "Show me how" : "Add to Home Screen", { class: "primary welcome-main", "data-action": "welcome-warning-add", onClick: () => { sheet.close({ focus: false }); add(); } }),
      button(inside ? "Look around" : "Use this tab anyway", { class: "welcome-quiet", "data-action": "welcome-warning-use", onClick: () => { sheet.close({ focus: false }); enter(); } }),
    ] });
  }

  root.classList.add("is-welcome");
  root.replaceChildren(screen);

  // The still picture is there at once; the moving figure takes its place when it has loaded. If it can't, the picture stays.
  const demo = DEMOS[FIGURE], squat = SEED_EXERCISES.find((exercise) => exercise.id === FIGURE), { closer, sway, yaw, tilt } = FIGURE_VIEW;
  loadFigure().then((viewer) => {
    if (entered || !stage.isConnected) return;
    const bare = getComputedStyle(root.ownerDocument.documentElement).getPropertyValue("--bg").trim();
    viewer.show(stage, { ...demo, view: { ...demo.view, yaw, tilt, width: demo.view.width * closer, height: demo.view.height * closer } }, {
      label: "A 3D figure doing barbell squats, the working muscles in colour", primary: squat.primaryMuscles, secondary: squat.secondaryMuscles,
      play: !isStill(stage), ground: bare, sway, onLost: () => stage.classList.remove("is-live"),
    });
    stage.classList.add("is-live");
  }).catch(() => {});
}
