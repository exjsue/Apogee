// The full-screen rank-up, after a workout that reached a rank for the first time (rankUps in src/domain/rank-progress.js).
// The old rank's icon turns into the new one (rank-motion.js); as it does, the muscle on the body behind it lights up and
// the words arrive. For the overall rank the body then turns once; for a muscle it stays facing the side that shows it.
//
// Speed. The icon's scene and a drawing of the body each take most of a frame on a phone, so they never share one: while the
// scene runs, the body is two still pictures, dark and lit, that cross. It is drawn live only once the scene is over.
//
// A tap ends the scene at once. Under Reduce Motion there is only the finished screen. Without WebGL there is no body.

import { h, button } from "./dom.js";
import { loadRankBody } from "./rank-body.js";
import { rankColours, rankStage, rankName } from "./rank-emblem.js";
import { raiseRank, settleRank } from "./rank-motion.js";
import { calmScore, turnScore } from "./rank-scores.js";
import { playSound, stopSound } from "./sound.js";
import { openShareCard } from "./share-card.js";
import { howOf, titleOf } from "./next-target.js";
import { trapTab } from "./sheet.js";
import { MOVE, OUT, isStill, play } from "./motion.js";
import { RANKED_MUSCLES } from "../domain/rankings.js";

// How the body stands to show a muscle: [degrees it is turned, the height it is looked at in metres, metres in sight].
const VIEWS = {
  chest: [-14, 1.36, 1.3], front_delts: [-30, 1.4, 1.3], side_delts: [-70, 1.42, 1.3], rear_delts: [180, 1.4, 1.3], biceps: [-20, 1.24, 1.5], triceps: [150, 1.24, 1.5],
  forearms: [-20, 1.08, 1.7], abs: [-10, 1.15, 1.3], obliques: [-35, 1.18, 1.3], neck: [-25, 1.46, 1.2], traps: [180, 1.42, 1.3], upper_back: [180, 1.38, 1.3], lats: [180, 1.32, 1.35],
  lower_back: [180, 1.15, 1.3], glutes: [150, 0.98, 1.35], abductors: [-50, 0.98, 1.35], adductors: [-15, 0.8, 1.35], quads: [-25, 0.76, 1.4], hamstrings: [165, 0.76, 1.4], calves: [160, 0.42, 1.3],
};
const WHOLE = [-24, 1.16, 2.3];
const WHOLE_LIGHT = 0.28; // every muscle at once, fully lit, would be a painted man
const WHERE = 0.4; // what is looked at stands this far down the picture
const SHARP = 3; // pixels a point, at most, while it stands
const MOVING = 2; // and while it turns
const TURN_MS = 7200;
const BODY_WAIT_MS = 1200; // how long the scene waits for a body that is still loading

// Gets the body ready ahead of time, so that the screen opens with it.
export const prepareRankUp = () => loadRankBody().then(() => true, () => false);

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// ups: what rankUps shows, the one for the screen first. onClose runs once it starts to leave. Returns { close, done }: done
// resolves when nothing moves by itself any more.
export function showRankUp({ root, ups, names, unit, onClose = () => {} }) {
  const [main, ...others] = ups;
  const { rank, progress } = main;
  const still = isStill(root);
  const doc = root.ownerDocument;

  const sky = h("div", { class: "rank-up-sky", "aria-hidden": "true" }, h("i", { "data-rank": `${names}-${rank - 1}` }));
  const figure = h("div", { class: "rank-up-body", "aria-hidden": "true" });
  const stage = rankStage(names, still ? rank : rank - 1, still ? progress : main.start);
  const also = others.map((one) => `${titleOf(one)} reached ${rankName(names, one.rank)}`);
  const words = [
    h("h2", { id: "rank-up-name" }, rankName(names, rank)),
    h("p", { class: "rank-up-title" }, titleOf(main)),
    h("p", {}, howOf(main, unit)),
    also.length === 0 ? null : h("p", { class: "muted" }, also.length > 2 ? `${also.slice(0, 2).join(". ")}. And ${also.length - 2} more` : also.join(". ")),
    h("div", { class: "rank-up-buttons" },
      button("Share card", { "data-action": "rank-up-share", onClick: () => openShareCard({ root, rank, names, title: titleOf(main), how: howOf(main, unit) }) }),
      button("Done", { class: "primary", "data-action": "rank-up-done", onClick: () => close() })),
  ].filter((part) => part !== null);
  const buttons = words.at(-1);
  const say = h("div", { class: "rank-up-say" }, stage, words);
  const element = h("section", {
    class: "rank-up", role: "dialog", "aria-modal": "true", "aria-labelledby": "rank-up-name", "data-region": "rank-up", tabindex: "-1",
    onClick: () => skip(),
    onKeydown: (event) => {
      if (event.key === "Tab") trapTab(element, event);
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    },
  }, sky, figure, h("div", { class: "rank-up-shade", "aria-hidden": "true" }), say);

  let closed = false;
  let reached = false; // the new rank is on the screen
  let over = false; // the scene is
  let lit = null; // the picture of the lit body, once there is one
  let frame = 0;
  const inert = [...root.children].filter((part) => !part.inert);
  for (const part of inert) part.inert = true;
  doc.body.classList.add("demo-open"); // the page behind does not scroll
  root.append(element);
  if (!still) buttons.inert = true;
  element.classList.toggle("is-before", !still);
  element.focus({ preventScroll: true });
  play(element, { opacity: [0, 1] }, 360, "ease-out");

  // The new rank is there: its colour, the lit muscle and the words.
  function reach() {
    if (reached || closed) return;
    reached = true;
    element.classList.remove("is-before");
    buttons.inert = false;
    const [before] = sky.children;
    sky.append(h("i", { "data-rank": `${names}-${rank}` }));
    play(sky.lastChild, { opacity: [0, 1] }, 420, "ease-out");
    const leaving = play(before, { opacity: [1, 0] }, 420, "ease-out", { fill: "forwards" });
    if (leaving === null) before.remove(); else leaving.onfinish = () => before.remove();
    const flash = h("i", { class: "rank-up-flash", "data-rank": `${names}-${rank}` });
    sky.append(flash);
    const fading = play(flash, { opacity: [0, 0.9, 0] }, 1100, "ease-out");
    if (fading === null) flash.remove(); else fading.onfinish = () => flash.remove();
    light(380);
    words.forEach((word, i) => play(word, { opacity: [0, 1], transform: ["translateY(14px)", "none"] }, 700, OUT, { delay: 60 + i * 110, fill: "backwards" }));
    element.querySelector('[data-action="rank-up-done"]').focus({ preventScroll: true });
  }
  function light(ms) {
    if (lit === null || !reached) return;
    lit.classList.remove("is-off");
    play(lit, { opacity: [0, 1] }, ms, "ease-out");
  }

  // Draws the body lit and dark, and leaves the dark one on its own canvas. Resolves to what can turn it, or null.
  async function stand() {
    try {
      const body = await loadRankBody();
      if (closed) return null;
      const muscles = main.muscles ?? RANKED_MUSCLES;
      const [yaw, at, tall] = main.muscles === null ? WHOLE : VIEWS[main.muscles[0]];
      const { clientWidth: w, clientHeight: height } = figure;
      const sharp = Math.min(doc.defaultView.devicePixelRatio || 1, SHARP);
      const pose = { yaw, at, where: WHERE, tall: tall * Math.max(1, 0.62 / (w / height)), light: main.muscles === null ? WHOLE_LIGHT : 1 };
      body.dress(muscles, rankColours(sky, names, rank));
      body.size(w, height, sharp);
      const glow = h("canvas", { class: "rank-up-glow" });
      body.draw(pose, glow);
      const copy = h("canvas", { width: String(body.canvas.width), height: String(body.canvas.height) });
      copy.getContext("2d").drawImage(body.canvas, 0, 0);
      const live = h("div", {}, glow, body.canvas); // turned later
      lit = h("div", { class: "is-off" }, h("canvas", { class: "rank-up-glow", width: String(glow.width), height: String(glow.height) }), copy);
      lit.firstChild.getContext("2d").drawImage(glow, 0, 0);
      body.draw({ ...pose, light: 0 }, glow);
      figure.replaceChildren(live, lit);
      play(figure, { opacity: [0, 1] }, 700, "ease-out");
      if (!still) play(figure, { transform: ["scale(1.07)", "none"] }, 6000, OUT);
      light(700);
      return { body, pose, glow, w, height };
    } catch {
      return null; // no WebGL or no unzipper: the rank-up goes on without a body
    }
  }
  // Once round, from the pose it stands in back to it. The still picture covers both ends, as it is the sharper one.
  function turn({ body, pose, glow, w, height }) {
    return new Promise((resolve) => {
      body.size(w, height, Math.min(doc.defaultView.devicePixelRatio || 1, MOVING));
      const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
      let start = null;
      const go = (now) => {
        if (closed || !element.isConnected) { resolve(); return; }
        start ??= now;
        const k = Math.min(1, (now - start) / TURN_MS);
        body.draw({ ...pose, yaw: pose.yaw + 360 * ease(k) }, glow);
        if (now === start) play(lit, { opacity: [1, 0] }, 260, "linear", { fill: "forwards" });
        if (k < 1) { frame = requestAnimationFrame(go); return; }
        for (const fade of lit.getAnimations()) fade.cancel();
        play(lit, { opacity: [0, 1] }, 260, "linear");
        resolve();
      };
      frame = requestAnimationFrame(go);
    });
  }

  function skip() {
    if (over || closed) return;
    const early = !reached;
    reach();
    over = true;
    settleRank(stage, names, rank, { progress });
    if (early) playSound(calmScore(names, rank));
  }

  async function run() {
    const standing = stand();
    if (still) { reached = over = true; sky.firstChild.dataset.rank = `${names}-${rank}`; playSound(calmScore(names, rank)); await standing; light(0); return; }
    await Promise.race([Promise.all([standing, wait(420)]), wait(BODY_WAIT_MS)]);
    if (closed) return;
    element.dataset.part = "scene"; // the parts, for tests/browser/rank-up-preview.js, which measures them apart
    if (!over) await raiseRank(stage, names, rank, { progress, from: main.start, glow: sky, onChange: reach });
    if (closed) return;
    reach(); // should the scene have been stopped before its moment
    over = true;
    const figureThere = await standing;
    if (figureThere === null || closed || main.muscles !== null) return; // only the overall rank is on every side of the body
    element.dataset.part = "turn";
    stopSound(1.4); // the chord rings on into it
    playSound(turnScore(names, rank, TURN_MS / 1000));
    await turn(figureThere);
  }
  const done = run();

  function close() {
    if (closed) return;
    closed = true;
    stopSound(0.4);
    cancelAnimationFrame(frame);
    for (const part of inert) part.inert = false;
    doc.body.classList.remove("demo-open");
    element.inert = true;
    onClose();
    const gone = () => {
      if (!over) settleRank(stage, names, rank, { progress });
      element.remove();
    };
    play(say, { transform: ["none", "translateY(22px)"] }, 260, "ease-in", { fill: "forwards" });
    const fade = play(element, { opacity: [1, 0] }, 260, MOVE, { fill: "forwards" });
    if (fade === null) gone(); else fade.onfinish = gone;
  }
  return { element, close, done };
}
