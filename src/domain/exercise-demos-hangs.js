// Hanging leg and knee raises that move the way people move (2026-12-23). The legs bent about 90 degrees on the way up although the steps say to keep them
// straight, because the figure hung too low for straight legs; and the body stayed where it was, although a body that lifts two fifths of its weight in front of it swings back
// by itself. exercise-demos.js builds each of them as before (its grip, equipment and steps); this file then lays the way up over it, by the same rules for all.
//
// Written down is how far the thighs are raised, how much the knees bend and how far the hips curl under. Where the body is, forwards and back, is worked out from its weight, which
// stays under the hands (as in exercise-demos-pullups.js), so the shoulders and hips go behind the bar as the legs come up. Down is the same way back.
// Judgement: how far the hips curl and the trunk leans back.

import { whenOpened } from "./when-opened.js";
import { weightAt } from "./exercise-demos-pullups.js";
import { add, sub, rotate, quatAxis, solvePose, JOINTS, LIMBS } from "./body-rig.js";

const RAD = Math.PI / 180, SAMPLES = 16; // poses worked out on the way, evenly spread
const HIP = sub(JOINTS.hip, JOINTS.pelvis);
const HANGING = 0.982; // of its length: how straight the arm is
const HIGHER = 0.14; // how much higher than built the bar is, so that straight legs clear the floor
const TOES = 40; // how far the foot points on from the shin

// `thigh`, `knee`: degrees at the bottom and at the top; `load`: held between the feet, in body weights; `turns`: the legs take turns.
const KNEES = { thigh: [-2, 112], knee: [8, 112] };
const HANGS = {
  Hanging_Leg_Raise: { thigh: [-4, 90], knee: [6, 6] }, "apogee-weighted-hanging-leg-raise": { thigh: [-4, 90], knee: [6, 6], load: 0.1 },
  "apogee-hanging-knee-raise": KNEES, "apogee-hanging-oblique-knee-raise": KNEES, Wind_Sprints: { ...KNEES, turns: true },
};

const part = ([a, b], k) => a + (b - a) * k;

function hang(demo, { thigh, knee, load = 0, turns = false }) {
  const { arc, ...others } = demo, { rest, far } = demo, up = [0, HIGHER, 0];
  const hand = { ...rest.hand, at: add(rest.hand.at, up) }, line = hand.at[2];
  const legOf = (pelvis, raised, x) => {
    const [t, b] = [part(thigh, raised) * RAD, part(knee, raised) * RAD], hip = add(pelvis.at, rotate(quatAxis([1, 0, 0], pelvis.pitch), HIP));
    const way = (long, angle) => [0, -long * Math.cos(angle), long * Math.sin(angle)];
    const at = add(add(hip, way(LIMBS.thigh, t)), way(LIMBS.shin, t - b));
    return { foot: { at: [x, at[1], at[2]], turn: 4, pitch: TOES - (t - b) / RAD }, knee: [part([0, far.knee[0]], turns ? 0 : raised), Math.sin(t), Math.cos(t)] };
  };
  const pose = (k) => {
    const curl = turns ? 0.45 : k, pelvis = { at: rest.pelvis.at, pitch: -30 * curl };
    const one = { ...rest, hand, spine: 11 * curl, chest: 11 * curl, neck: 6 * curl, head: 4 * curl, pelvis };
    if (far.twist !== undefined) one.twist = Object.fromEntries(Object.entries(far.twist).map(([name, ways]) => [name, ways.map((way) => way * k)]));
    const place = (at) => {
      one.pelvis = { ...pelvis, at };
      Object.assign(one, legOf(one.pelvis, turns ? 1 - k : k, turns ? 0.09 : part([rest.foot.at[0], far.foot.at[0]], k)));
      if (turns) one.other = legOf(one.pelvis, k, 0.09);
    };
    place(add(rest.pelvis.at, up));
    for (let round = 0; round < 24; round++) {
      const { bones, lines } = solvePose(one), at = one.pelvis.at, [from, to] = lines.l[0];
      const flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
      const lift = to[1] - Math.sqrt((HANGING * (LIMBS.arm + LIMBS.fore)) ** 2 - flat ** 2) - from[1], on = line - weightAt(bones, one.foot.at[2], load);
      place(add(at, [0, lift, on]));
      if (Math.hypot(lift, on) < 3e-5) break;
    }
    const { hand: _, elbow, upright, shrug, protract, grip, ...moving } = one;
    return moving;
  };
  const start = pose(0), moved = sub(start.foot.at, rest.foot.at);
  return { ...others, legs: "held", wander: 0.8, rest: { ...rest, hand, ...start }, far: { ...far, ...pose(1) }, through: Array.from({ length: SAMPLES - 1 }, (_, i) => (i + 1) / SAMPLES).map((k) => [k, pose(k)]),
    equipment: demo.equipment.map((piece) => (piece.on === "feet" ? { ...piece, at: add(piece.at, [0, ...moved.slice(1)]) }
      : piece.on === undefined && piece.shape === "tube" ? { ...piece, at: add(piece.at, up) }
        : piece.size?.[1] > 2 ? { ...piece, size: add(piece.size, up), at: add(piece.at, [0, HIGHER / 2, 0]) } : piece)),
    view: { ...demo.view, centre: add(demo.view.centre, [0, 0.07, 0]), height: demo.view.height + HIGHER },
    effort: { ...demo.effort, pelvis: { at: [0, 0, 0], pitch: 0 }, spine: -1, chest: -1 } };
}

// The demos of `built` that move by the rules above.
export const hangDemos = (built) => whenOpened(HANGS, (id, how) => hang(built[id], how));
