// Pull-ups and chin-ups that move the way people move (John, 2026-12-22: the demos looked stiff next to his recordings). The body used to ride up and down
// one straight line, leaning back as it went, and came back as the exact rewind. exercise-demos.js builds each of them as before (its grip,
// equipment and steps); this file then lays the way up and the way down over it, by the same rules for every variation.
//
// A body that hangs from its hands can only stay where its weight is under them. So what is written down is, at each moment, how high the shoulders
// are, how far the trunk leans back and what the shoulder blades do; where the body is, forwards and back, is worked out from its weight. As the
// shoulders go behind the bar the hips come forward under it. (Before, the whole body ended up 10 cm behind the bar, 28 in the sternum chin-up:
// nobody can hang like that.) On an assisted machine the pad carries part of the weight and only goes up and down, so there the knees stay over it.
//
// Up: hanging, the shoulders are up by the ears; they come down first, with the arms still straight, then the elbows bend and the trunk leans back so that the
// face passes behind the bar. Down: the arms lengthen first, the trunk comes upright, and the shoulders are the last to be drawn up.
//
// Sources. How much the blade slides round the ribs in a pull-up, measured in 11 trained people: 22 degrees with the palms away, 17 with the palms towards you, 10
// with a wide grip (doi.org/10.1016/j.jsams.2015.08.002); this skeleton's one angle for collarbone and blade gets 0.8 of it, as in the rear delt flies. How the weight of a body is spread over
// its parts: de Leva 1996. Order, sway and the shoulders by the ears: John's two recordings, by eye, both from behind. Judgement: how far the trunk
// leans back (neither shows it from the side; it is about the least with which the face clears the bar).

import { smooth } from "./smooth.js";
import { whenOpened } from "./when-opened.js";
import { armsOf } from "./exercise-demos-raises.js";
import { add, sub, scale, rotate, quatAxis, solvePose, JOINTS, LIMBS } from "./body-rig.js";

const RAD = Math.PI / 180, SAMPLES = 24; // poses worked out on each way, evenly spread
const HIP = sub(JOINTS.hip, JOINTS.pelvis);
const HANGING = 0.982; // of its length: how straight the arm is at the bottom
const EARS = 22; // the shoulders' rise in a loose hang; an arm overhead alone gives 14 (riseOf in body-rig.js)
// The shoulders are as high as the blades are drawn (`blades`), but never lower than an arm that high needs. That is what body-rig.js does by itself, with corners in it that
// jerk a body which hangs from those arms, so here it is done with round ones, and the pose says `girdle: "own"`.
const drawn = (own, arm) => {
  const t = Math.max(0, Math.min(1, (arm - 80) / 75)), needs = -12 + 26 * t * t * (3 - 2 * t);
  return needs + 1.5 * Math.log(1 + Math.exp((own - needs) / 1.5));
};

// [when, how high the shoulders are 0 to 1, lean 0 to 1, blades 0 to 1]. `when` counts from the bottom on the way down too.
const UP = [[0, 0, 0, 0], [0.13, 0.055, 0.12, 0.34], [0.3, 0.215, 0.48, 0.56], [0.5, 0.455, 0.88, 0.74], [0.75, 0.76, 1.03, 0.92], [1, 1, 1, 1]];
const DOWN = [[0, 0, 0, 0], [0.15, 0.11, 0.12, 0.12], [0.35, 0.33, 0.5, 0.42], [0.55, 0.54, 0.84, 0.7], [0.8, 0.8, 0.98, 0.93], [1, 1, 1, 1]];

// `lean`: of the ribcage at the top, degrees; `slide`: the shoulder girdle forwards at the bottom and at the top; `higher`: how much further than built the shoulders
// go at the top; `thigh`, `shin`: how far the thigh is forward of straight down and the shin behind it; `pad`: kneeling on an assisted machine; `load`: a
// plate on a belt, in body weights; `wander`: how much the body drifts, 1 for a demo that stands or sits (demo-motion.js); `elbow`: where it points,
// all the way (two directions made it whip round with the palms facing each other).
const OVER = { lean: 25, slide: [8, -10], thigh: 9, shin: 52 }, UNDER = { ...OVER, slide: [7, -7], lean: 27, thigh: 24, shin: 40 }, WIDE = { ...OVER, slide: [3, -5] };
const KNEELING = { pad: true, lean: 14, thigh: 2, shin: 86 };
const PULL_UPS = {
  "seed-pull-up": OVER, "Chin-Up": UNDER, "apogee-wide-grip-pull-up": WIDE, "apogee-close-grip-pull-up": OVER, "apogee-neutral-grip-pull-up": OVER, "V-Bar_Pullup": OVER,
  Weighted_Pull_Ups: { ...OVER, load: 0.15 }, "apogee-weighted-chin-up": { ...UNDER, load: 0.15 }, "apogee-weighted-neutral-grip-pull-up": { ...OVER, load: 0.15 }, Mixed_Grip_Chin: UNDER,
  Gironda_Sternum_Chins: { ...UNDER, lean: 48, higher: 0.02 }, "apogee-chest-to-bar-pull-up": { ...OVER, lean: 31, higher: -0.045 }, "apogee-towel-pull-up": { ...OVER, elbow: [0.5, -0.4, 0.4] }, "apogee-ring-pull-up": { ...OVER, wander: 1.1, elbow: [0.5, -0.4, 0.4] },
  "apogee-l-sit-pull-up": { ...OVER, thigh: 88, shin: -84 },
  "apogee-assisted-pull-up-machine": { ...OVER, ...KNEELING }, "apogee-assisted-chin-up-machine": { ...UNDER, ...KNEELING }, "Band_Assisted_Pull-Up": OVER, "apogee-band-assisted-chin-up": UNDER,
};

// Where the weight of the body is, forwards and back: each part's share of it, and how far down that part its own middle is.
const PARTS = [["armSwing", "foreSwing", 0.027, 0.5], ["foreSwing", "hand", 0.022, 0.55], ["thighSwing", "shin", 0.142, 0.41], ["shin", "foot", 0.057, 0.55]];
export function weightAt(bones, belt, load) {
  const on = (name, by) => add(bones[name].to, rotate(bones[name].turn, by))[2];
  let sum = 0.069 * on("head", [0, 0.12, 0.01]) + 0.435 * on("chest", [0, 0, 0.02]) + load * belt;
  for (const side of ["l", "r"]) for (const [from, to, share, down] of PARTS) {
    const [a, b] = [from, to].map((name) => bones[`${name}.${side}`].to[2]);
    sum += share * (a + (b - a) * down);
  }
  return sum / (1 + load);
}

function pullUp(demo, demoPose, { lean, slide, higher = 0, thigh, shin, pad = false, load = 0, wander = 1.6, elbow }) {
  const { via, sway, arc, through, back, ...others } = demo, { rest } = demo;
  const line = rest.hand.at[2], down = (long, degrees) => [0, -long * Math.cos(degrees * RAD), long * Math.sin(degrees * RAD)];
  const shoulderOf = (pose) => solvePose(pose).bones["armSwing.l"].to;
  const top = shoulderOf(demoPose(demo, 1))[1] + higher;
  let bottom, knees;

  const pose = ([high, leaning, blades]) => {
    const was = demoPose(demo, high), tip = -lean * leaning;
    const one = { ...was, spine: 0.15 * tip, chest: 0.25 * tip, neck: -0.44 * tip, head: -0.32 * tip,
      girdle: "own", shrug: 14, protract: slide[0] + (slide[1] - slide[0]) * blades, pelvis: { at: [...was.pelvis.at], pitch: 0.6 * tip } };
    const hip = rotate(quatAxis([1, 0, 0], one.pelvis.pitch), HIP);
    const place = (at) => { // the whole body, legs and all, with the pelvis there
      const knee = add(add(at, hip), down(LIMBS.thigh, thigh));
      one.pelvis = { ...one.pelvis, at };
      one.foot = { ...rest.foot, at: [rest.foot.at[0], ...add(knee, down(LIMBS.shin, -shin)).slice(1)] };
      return knee;
    };
    if (elbow !== undefined) one.elbow = elbow;
    place(one.pelvis.at);
    for (let round = 0; round < 24; round++) {
      const more = 0.7 * (drawn(EARS + (demo.far.shrug - EARS) * blades, armsOf(one)[0].angle) - one.shrug);
      one.shrug += more;
      const { bones, lines } = solvePose(one), at = one.pelvis.at, [, y] = bones["armSwing.l"].to;
      let up;
      if (bottom === undefined) { // the lowest hang: down until the arms are all but straight
        const [from, to] = lines.l[0], flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
        up = to[1] - Math.sqrt((HANGING * (LIMBS.arm + LIMBS.fore)) ** 2 - flat ** 2) - from[1];
      } else up = bottom + (top - bottom) * high - y;
      const knee = add(add(at, hip), down(LIMBS.thigh, thigh))[2];
      const on = pad ? (knees ?? knee) - knee : line - weightAt(bones, at[2] + 0.12, load);
      place(add(at, [0, up, on]));
      if (Math.abs(more) < 0.003 && Math.hypot(up, on) < 3e-5) break;
    }
    if (bottom === undefined) { bottom = shoulderOf(one)[1]; knees = add(add(one.pelvis.at, hip), down(LIMBS.thigh, thigh))[2]; }
    const { hand, knee, grip, upright, ...moving } = one;
    return moving;
  };
  const list = (way) => {
    const moments = way.map(([at]) => at);
    return Array.from({ length: SAMPLES - 1 }, (_, i) => (i + 1) / SAMPLES).map((k) => [k, pose([1, 2, 3].map((n) => smooth(moments, way.map((row) => row[n]), k)))]);
  };
  const low = pose([0, 0, 0]), high = pose([1, 1, 1]);
  return { ...others, wander, rest: { ...rest, ...low, ...(thigh > 60 ? { knee: [0, 1, 0] } : {}) }, far: { ...demo.far, ...high }, through: list(UP), back: list(DOWN),
    equipment: demo.equipment.flatMap((part) => {
      if (part.on !== "pelvis") return [part];
      if (pad) return [{ ...part, on: "knees", at: [0, part.size[1] / -2 - (part.colour === "pad" ? 0.062 : 0.11), part.colour === "pad" ? -0.06 : -0.42] }]; // level under the knees, not tilting with the hips
      return [{ ...part, hangs: [0, 1.12, 0.1] }]; // a plate hangs straight down
    }),
    effort: { ...demo.effort, pelvis: { at: [0, 0, 0], pitch: -1 }, spine: -1, chest: -1 } };
}

// The demos of `built` that move by the rules above. `demoPose`: what works out a demo's pose (exercise-demos.js).
export const pullUpDemos = (built, demoPose) => whenOpened(PULL_UPS, (id, how) => pullUp(built[id], demoPose, how));
