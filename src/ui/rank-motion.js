// The motion of the rank icons, loaded only when one is about to move. Two things can be played on a rank stage (rankStage in
// rank-emblem.js), one at a time in the whole app:
//   openRank    the icon opens, when it is first shown
//   raiseRank   the icon of the rank below turns into this rank's, in a scene of its own for each step of each set
// Both play once and never loop. Every frame is drawn from the time alone, so a slow phone skips frames and does not fall behind.
//
// options:
//   progress    0 to 1, how far the ring is filled at the end
//   from        0 to 1, how far it was filled before (raiseRank)
//   words       elements that fade with the icon; the first, the rank's name, also settles into place
//   glow        an element behind it all that dims and brightens with the scene
//   onChange    called once when the new rank appears: the caller changes its words then
//   level       0 to 1, how loud its sound is (rank-scores.js); the sound stops when something else takes its place
// Both return a promise of true when it is over, or of false when something else took its place or it left the page. Under
// Reduce Motion the new icon is simply there: onChange is called and the promise is true at once.
//
// The page's policy allows no inline styles, so what fades or moves outside the picture is a paused animation that is set to
// a moment in every frame (scrub).

import { rankEmblem } from "./rank-emblem.js";
import { isStill, play } from "./motion.js";
import { clamp, el, ember, io, mix, outQ, rgb, ss } from "./rank-kit.js";
import { AURA, BURNS, closeRing, effectOf } from "./rank-effects.js";
import { makeLight } from "./rank-light.js";
import { RIGS } from "./rank-rigs.js";
import { openScore, riseScore } from "./rank-scores.js";
import { playSound, stopSound } from "./sound.js";
import { RANK_COUNT, rankSet } from "../domain/rank-names.js";

const SCENES = {
  ascension: () => import("./rank-scenes/ascension.js"),
  stars: () => import("./rank-scenes/stars.js"),
  giants: () => import("./rank-scenes/giants.js"),
  ocean: () => import("./rank-scenes/ocean.js"),
  royale: () => import("./rank-scenes/royale.js"),
  grades: () => import("./rank-scenes/grades.js"),
  threat: () => import("./rank-scenes/threat.js"),
  shinobi: () => import("./rank-scenes/shinobi.js"),
  gates: () => import("./rank-scenes/gates.js"),
  eyes: () => import("./rank-scenes/eyes.js"),
  jutsu: () => import("./rank-scenes/jutsu.js"),
  beasts: () => import("./rank-scenes/beasts.js"),
  minecraft: () => import("./rank-scenes/minecraft.js"),
  ores: () => import("./rank-scenes/ores.js"),
  meme: () => import("./rank-scenes/meme.js"),
};

const OPEN_SECONDS = 4.2;
const RING = 2 * Math.PI * 54;
const see = (node, part) => node.setAttribute("opacity", clamp(part).toFixed(3));

// An empty ring is hidden, or its round end would show as a dot.
const fill = (ring, part, seen = 1) => {
  ring.setAttribute("stroke-dasharray", `${(RING * clamp(part)).toFixed(1)} ${RING.toFixed(1)}`);
  see(ring, part > 0 ? seen : 0);
};

let light = null; // one for the whole app: a phone allows a page only a few WebGL canvases
let running = null; // ends what is playing: running(true) also puts its icon at rest
let said = 1; // how clearly the words are seen just now
let sky = 0.8; // how bright the glow behind the icon is just now
let asked = 0; // the last request, so that one that is still loading its scene gives way to a later one

function lightFor(stage) {
  if (light === null) {
    light = makeLight();
    light.canvas.addEventListener("webglcontextlost", () => { light = null; }, { once: true });
  }
  if (light.canvas.parentElement !== stage) {
    light.clear();
    stage.prepend(light.canvas);
    stage.append(light.props, light.front);
  } else light.hush();
  return light;
}

function scrub(element, frames) {
  const motion = element.animate(frames, { duration: 1000, fill: "both" });
  motion.pause();
  return { to: (part) => { motion.currentTime = 1000 * clamp(part); }, end: () => motion.cancel() };
}

// What stands round the icon: the words and the glow.
function surroundings({ words = [], glow = null }) {
  const [name] = words;
  const fades = words.map((word) => scrub(word, { opacity: [0, 1] }));
  const rise = name === undefined ? null : scrub(name, { translate: ["0 6px", "0 0"] });
  const settle = name === undefined ? null : scrub(name, { scale: [1.06, 1] });
  const behind = glow === null ? null : scrub(glow, { opacity: [0, 1] });
  return {
    words(seen, since) { // since: seconds since the name was shown
      said = seen;
      for (const fade of fades) fade.to(seen);
      rise?.to(outQ(since / 0.7));
      settle?.to(outQ(since / 0.9));
    },
    sky(part) { sky = part; behind?.to(part); },
    end() { for (const one of [...fades, rise, settle, behind]) one?.end(); },
  };
}

// The colours of a set's ranks, as app.css has them.
const colours = new Map();
function huesOf(set, stage) {
  if (!colours.has(set)) {
    const probe = el("svg");
    const spots = Array.from({ length: RANK_COUNT }, (_, i) => el("g", { "data-rank": `${set}-${i + 1}` }));
    probe.append(...spots);
    stage.append(probe);
    colours.set(set, spots.map((spot) => ["--rank", "--rank-deep"].map((name) => getComputedStyle(spot).getPropertyValue(name).trim())));
    probe.remove();
  }
  return colours.get(set);
}
const glowing = (hue) => hue.map((colour) => ember(rgb(colour)));

// Puts another picture on the stage. The one before fades out over it, unless the new one starts out looking the same.
function show(stage, picture, same) {
  const before = stage.querySelector(":scope > .rank-emblem:not(.is-leaving)");
  if (before === null) { stage.append(picture); return; }
  const leaving = same || stage.classList.contains("is-waiting") ? null : before.cloneNode(true);
  before.replaceWith(picture);
  stage.classList.remove("is-waiting");
  if (leaving === null) return;
  leaving.classList.add("is-leaving");
  stage.append(leaving);
  play(leaving, { opacity: [1, 0], transform: ["none", "scale(0.86)"] }, 260, "ease-in-out", { fill: "both" }).onfinish = () => leaving.remove();
}

// Something else is about to play on the stage `next`. True when it breaks off what was playing on that same stage: then the
// pieces a scene had drawn over the icon fade out, and must not stay.
function stop(next) {
  if (running === null) return false;
  const cut = running(next);
  if (!cut || light === null) return cut;
  const { props } = light;
  const copy = document.createElement("canvas");
  copy.width = copy.height = props.width;
  copy.className = props.className;
  copy.getContext("2d").drawImage(props, 0, 0);
  light.wipe();
  next.append(copy);
  const fade = play(copy, { opacity: [1, 0] }, 260, "ease-in-out", { fill: "both" });
  if (fade === null) copy.remove(); else fade.onfinish = () => copy.remove();
  return true;
}

// Runs step(dt) once a frame until it returns false. atRest: a fresh picture of how it ends.
function run(stage, around, atRest, step) {
  return new Promise((resolve) => {
    let [frame, last, late] = [0, null, 0];
    const finish = (whole) => {
      cancelAnimationFrame(frame);
      around.end();
      running = null;
      resolve(whole);
    };
    const go = (now) => {
      if (!stage.isConnected) { light?.clear(); stopSound(0.3); finish(false); return; }
      const gap = last === null ? 0 : now - last;
      last = now;
      // Between 21 and 30 ms the screen itself may be slower (Low Power Mode is 33): only a phone that can't keep up counts.
      if (gap > 0) late = gap > 21 && gap < 30 ? late + 1 : gap <= 21 ? Math.max(0, late - 0.25) : late + 0.5;
      if (late > 6) { late = 0; light?.lower(); }
      if (step(gap === 0 ? 1 / 60 : clamp(gap / 1000, 0.004, 0.1))) { frame = requestAnimationFrame(go); return; }
      light?.clear();
      finish(true);
    };
    running = (next) => {
      if (next !== stage) show(stage, atRest(), true);
      stopSound();
      finish(false);
      return next === stage;
    };
    frame = requestAnimationFrame(go);
  });
}

const still = (stage, setId, rank, progress, onChange) => {
  asked += 1;
  stop(stage);
  light?.clear();
  show(stage, rankEmblem(setId, rank, { progress }), true);
  onChange?.();
  return true;
};

// Ends what is playing on the stage at once, with the rank's icon at rest.
export const settleRank = (stage, setId, rank, { progress = 0 } = {}) => still(stage, setId, rank, progress);

export async function openRank(stage, setId, rank, options = {}) {
  const { progress = 0, onChange, level = 0.7 } = options;
  if (isStill(stage)) return still(stage, setId, rank, progress, onChange);
  asked += 1;
  const cut = stop(stage);
  const dim = cut ? sky : null; // a scene that was broken off may have darkened the glow
  const { id } = rankSet(setId);
  const picture = rankEmblem(id, rank, { progress: 0 });
  const [lit, deep] = glowing(huesOf(id, stage)[rank - 1]);
  const ring = picture.querySelector(".rank-ring");
  const glows = lightFor(stage);
  const around = surroundings(options);
  show(stage, picture, false);
  const { pose } = (RIGS[id] ?? RIGS.plain)(picture.querySelector(".rank-art"), rank - 1, { id });
  const [burns, effect] = [BURNS.has(`${id}-${rank}`), effectOf(id, rank)];
  const after = id === "gates" ? 1 : 0.5; // the gates open one by one first
  const heard = cut ? said : 1;
  const named = onChange?.(heard) === true ? heard : 0; // the same name goes on from where it is
  let t = 0;
  const step = (dt) => {
    t += dt;
    const flow = burns ? pose(t) : { ...pose(t), rise: AURA.rise, turb: AURA.turb, radial: AURA.radial };
    fill(ring, progress * outQ((t - 0.1) / 1.3));
    around.words(mix(named, 1, ss(0.05, 0.5, t)), t - 0.05 + named);
    const calm = 1 - ss(OPEN_SECONDS - 0.7, OPEN_SECONDS - 0.05, t);
    glows.wipe();
    effect(glows.pen, t - after, calm, flow.shapes);
    const glow = 0.8 + (0.03 * flow.emit + 0.3 * (flow.flash ?? 0)) * calm;
    around.sky(dim === null ? glow : mix(dim, glow, ss(0, 0.5, t)));
    glows.step(t, dt, flow.shapes, { ...flow, gain: calm }, lit, deep);
    return t < OPEN_SECONDS;
  };
  step(0);
  playSound(openScore(id, rank), level);
  return run(stage, around, () => rankEmblem(id, rank, { progress }), step);
}

// rank: the new one, 2 to RANK_COUNT.
//
// A scene (rank-scenes/) is a function of a kit: old and neu, the groups of the two icons; fx, a group between them; pen, a
// canvas in icon units over them; and set.hue, the colours by rank - 1, with i for the new one. It returns hit, when the name
// changes; end, when it is over; and step(t), which draws one moment and returns the light, like a rig. It may set K.sky, how
// bright the glow is, and K.jolt, how far the picture is shaken.
export async function raiseRank(stage, setId, rank, options = {}) {
  const { progress = 0, from = 0, onChange, level = 1 } = options;
  if (isStill(stage)) return still(stage, setId, rank, progress, onChange);
  const mine = (asked += 1);
  const { id } = rankSet(setId);
  const { default: scenes } = await SCENES[id]();
  if (mine !== asked || !stage.isConnected) return false;
  const cut = stop(stage);
  const heard = cut ? said : 1; // the words of the rank before may not have been there yet

  const i = rank - 1;
  const hue = huesOf(id, stage);
  const picture = rankEmblem(id, rank, { progress: 0 });
  const [track, ring, neu] = [".rank-track", ".rank-ring", ".rank-art"].map((part) => picture.querySelector(part));
  neu.setAttribute("data-rank", `${id}-${rank}`);
  // The old picture goes under the new one, in its own colours.
  const was = el("g", { "data-rank": `${id}-${rank - 1}` });
  was.append(...rankEmblem(id, rank - 1, { progress: from }).childNodes);
  const [oldTrack, oldRing, old] = [".rank-track", ".rank-ring", ".rank-art"].map((part) => was.querySelector(part));
  old.setAttribute("data-rank", `${id}-${rank - 1}`);
  const fx = el("g");
  neu.before(was, fx);
  const shaken = el("g");
  shaken.append(...picture.childNodes);
  picture.append(shaken);
  for (const part of [track, ring, neu]) see(part, 0);

  const glows = lightFor(stage);
  const around = surroundings(options);
  show(stage, picture, !cut);
  glows.wipe();
  const K = { old, neu, fx, pen: glows.pen, set: { id, hue }, i, sky: 1, jolt: 0 };
  // A copy of the old icon at rest covers the first moment, so a scene may start from a slightly different pose.
  const rest = old.cloneNode(true);
  const scene = scenes[i - 1](K);
  const effect = effectOf(id, rank);
  see(rest, 1);
  neu.after(rest);
  scene.step(0);

  const end = scene.end - 0.02;
  const tones = [glowing(hue[i - 1]), glowing(hue[i])];
  let [t, changed, bright, jolt] = [0, false, cut ? sky / 0.8 : 1, 0];
  playSound(riseScore(id, rank, scene.hit), level);
  return run(stage, around, () => rankEmblem(id, rank, { progress }), (dt) => {
    t += dt;
    glows.wipe();
    Object.assign(K, { sky: 1, jolt: 0 });
    if (!changed && t >= scene.hit) { changed = true; onChange?.(); }
    if (t >= end) {
      fx.remove();
      was.remove();
      if (id === "eyes") neu.removeAttribute("transform");
      see(neu, 1);
      shaken.removeAttribute("transform");
      return false;
    }
    const flow = scene.step(t);
    const covered = 1 - ss(0, 0.24, t);
    if (covered > 0) see(rest, covered); else rest.remove();
    const u = t - scene.hit;
    const [lit, deep] = flow.lit === undefined ? tones[changed ? 1 : 0] : [flow.lit, flow.deep].map(rgb);
    const full = mix(from, 1, io((u + 0.7) / 0.6));
    closeRing(glows.pen, full, u, hue[changed ? i : i - 1][0] || "#ffffff"); // white where there is no style sheet
    fill(oldRing, full, 1 - ss(-0.05, 0.12, u));
    fill(ring, u <= 0 ? 0 : progress * outQ((u - 0.1) / 1.3));
    see(track, ss(-0.3, 0.4, u));
    see(oldTrack, 1 - ss(-0.3, 0.4, u));
    if (u < 0) around.words(mix(heard, 1, ss(0, 0.3, t)) * (1 - ss(-0.4, -0.08, u)), 1); else around.words(ss(0.02, 0.45, u), u);
    bright = mix(bright, K.sky, 1 - Math.exp(-dt * 15));
    jolt = mix(jolt, K.jolt, 1 - Math.exp(-dt * 48));
    const calm = 1 - ss(end - 0.55, end - 0.03, t);
    if (u > 0) effect(glows.pen, u, calm, flow.shapes);
    shaken.setAttribute("transform", `translate(0 ${(jolt * calm / 1.4).toFixed(3)})`);
    around.sky(0.8 * mix(1, bright, calm));
    glows.step(t, dt, flow.shapes, { ...flow, gain: calm }, lit, deep);
    return true;
  });
}
