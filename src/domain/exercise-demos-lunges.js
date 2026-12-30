// Lunges, split squats and step-ups that move the way people move (John, 2026-12-22: the demos looked stiff next to his recordings). They went straight
// from one end to the other and came back as the exact rewind, the trunk hardly leaned, the standing foot of a forward lunge slid back over the floor
// and a step-up rose without first leaning over the foot on the box. exercise-demos.js builds each of them as before (its grip, equipment and steps);
// this file then lays the way there and the way back over it, by the same rules for every variation.
//
// Written down is, at each moment, how high the hips are, how far the trunk leans, where the weight of body and load stands between the two feet,
// and what each foot does. Where the hips are, forwards and back, is worked out: it is where that weight then really is (or where a guided bar stays on
// its rails). So nobody falls over, and a load held in front sets the hips further back than one on the back.
//
// Sources. Split squat with the back foot on a bench: the trunk about 14 and the front shin about 30 degrees from upright at the bottom
// (doi.org/10.70252/NEXQ5666), 84 percent of the weight on the front foot (doi.org/10.1519/JSC.0000000000003727). Forward and reverse lunge: front knee bent about 115, hip 93 to 99,
// ankle 22 to 25 degrees (doi.org/10.4085/1062-6050-50.9.05). Way back, the lift of the toes and the lean while rising are from John's recording of a
// barbell lunge, by eye. For the lean in a step-up no measurement was found: it is what keeps the weight over the foot on the box.

import { smooth } from "./smooth.js";
import { whenOpened } from "./when-opened.js";
import { add, sub, scale, rotate, quatAxis, quatMultiply, solveLimb, trunkOf, JOINTS, LIMBS } from "./body-rig.js";

const RAD = Math.PI / 180;
const HIP = sub(JOINTS.hip, JOINTS.pelvis), BALL = sub(JOINTS.toes, JOINTS.ankle), SOLE = JOINTS.ankle[1];
const MIDFOOT = 0.06; // how far in front of the ankle the weight stands
const STANDING = 0.902; // from hip to ankle in a leg that stands tall
const LONGEST = 0.995 * (LIMBS.thigh + LIMBS.shin); // a leg is never pulled quite straight
const UNDER = [[-14, -8, 0, 10, 30, 50, 70], [0.013, 0.01, 0, 0.013, 0.021, 0.018, 0.013]]; // a foot at each pitch turned about its joints would hang this far above the floor
const SAMPLES = 16; // poses worked out on each way, evenly spread

// Each line of a table: [when, how far down (or up) the hips are 0 to 1, lean of the trunk in degrees, where the weight stands (0 the foot that stays, 1 the
// foot that steps), how far the hips are to the side (x), the foot that steps: along 0 to 1, height, pitch (toes down), pitch of the foot that stays].
// `when` counts from rest to far on the way back too.
const FORWARD = {
  out: [
    [0, 0, 1, 0, 0, 0, 0, 0, 0], [0.12, 0.02, 2, 0.05, -0.04, 0.1, 0.05, 14, 0], [0.26, 0.1, 3, 0.24, -0.035, 0.58, 0.07, -6, 8], [0.4, 0.26, 6, 0.48, -0.005, 0.97, 0.014, -9, 24],
    [0.5, 0.39, 8, 0.57, 0.015, 1, 0, 0, 35], [0.66, 0.6, 11, 0.64, 0.025, 1, 0, 0, 48], [0.83, 0.88, 12, 0.69, 0.025, 1, 0, 0, 56], [1, 1, 12, 0.7, 0.025, 1, 0, 0, 58],
  ],
  back: [
    [0, 0, 1, 0, 0, 0, 0, 0, 0], [0.06, 0.01, 2, 0, -0.012, 0.01, 0.005, 0, 0], [0.16, 0.035, 4, 0.05, -0.035, 0.2, 0.05, -5, 0], [0.3, 0.15, 8, 0.29, -0.035, 0.66, 0.06, -12, 9],
    [0.45, 0.33, 12, 0.5, -0.005, 0.98, 0.01, -12, 26], [0.55, 0.43, 14, 0.57, 0.015, 1, 0, -2, 36], [0.7, 0.64, 15, 0.64, 0.025, 1, 0, 0, 48], [0.86, 0.86, 14, 0.69, 0.025, 1, 0, 0, 56], [1, 1, 12, 0.7, 0.025, 1, 0, 0, 58],
  ],
};
const REVERSE = {
  out: [
    [0, 0, 1, 0, 0, 0, 0, 0, 0], [0.12, 0.03, 5, 0, 0.035, 0.1, 0.05, 20, 0], [0.26, 0.13, 9, 0.03, 0.05, 0.52, 0.06, 36, 0], [0.4, 0.3, 12, 0.12, 0.045, 0.9, 0.02, 47, 0],
    [0.5, 0.44, 13, 0.18, 0.035, 1, 0, 52, 0], [0.66, 0.66, 14, 0.24, 0.03, 1, 0, 56, 0], [0.83, 0.9, 14, 0.28, 0.025, 1, 0, 58, 0], [1, 1, 13, 0.29, 0.025, 1, 0, 59, 0],
  ],
  back: [
    [0, 0, 1, 0, 0, 0, 0, 0, 0], [0.06, 0.01, 3, 0, 0.015, 0.01, 0.005, 3, 0], [0.18, 0.05, 7, 0, 0.045, 0.2, 0.045, 24, 0], [0.33, 0.17, 12, 0.02, 0.055, 0.52, 0.06, 38, 0],
    [0.48, 0.36, 16, 0.1, 0.05, 0.92, 0.02, 50, 0], [0.58, 0.5, 17, 0.16, 0.04, 1, 0, 56, 0], [0.72, 0.66, 17, 0.2, 0.03, 1, 0, 58, 0], [0.87, 0.87, 15, 0.26, 0.025, 1, 0, 59, 0], [1, 1, 13, 0.29, 0.025, 1, 0, 59, 0],
  ],
};
// To the side: the hips go back and over the foot that steps, so the trunk leans further.
const SIDEWAYS = {
  out: [
    [0, 0, 1, 0, 0, 0, 0, 0, 0], [0.12, 0.03, 4, 0, -0.02, 0.1, 0.05, 10, 0], [0.26, 0.13, 9, 0, 0.15, 0.55, 0.06, 0, 0], [0.4, 0.31, 15, 0, 0.39, 0.96, 0.012, 0, 0],
    [0.5, 0.45, 20, 0, 0.5, 1, 0, 0, 0], [0.66, 0.68, 27, 0, 0.63, 1, 0, 0, 0], [0.83, 0.9, 31, 0, 0.73, 1, 0, 0, 0], [1, 1, 32, 0, 0.76, 1, 0, 0, 0],
  ],
  back: [
    [0, 0, 1, 0, 0, 0, 0, 0, 0], [0.06, 0.01, 3, 0, -0.005, 0.01, 0.005, 0, 0], [0.17, 0.06, 8, 0, 0.05, 0.2, 0.045, 6, 0], [0.3, 0.18, 15, 0, 0.19, 0.6, 0.05, 8, 0],
    [0.45, 0.37, 24, 0, 0.4, 0.97, 0.01, 6, 0], [0.55, 0.5, 29, 0, 0.51, 1, 0, 0, 0], [0.7, 0.7, 33, 0, 0.63, 1, 0, 0, 0], [0.86, 0.9, 34, 0, 0.72, 1, 0, 0, 0], [1, 1, 32, 0, 0.76, 1, 0, 0, 0],
  ],
};
// Both feet stay where they are. The front foot is the one that "stays", the back foot the one that "steps" (it only rolls over its ball).
const SPLIT = {
  out: [[0, 0, 4, 0.36, 0.015, 1, 0, 40, 0], [0.15, 0.11, 7, 0.35, 0.02, 1, 0, 43, 0], [0.35, 0.33, 11, 0.33, 0.025, 1, 0, 49, 0], [0.6, 0.64, 14, 0.31, 0.025, 1, 0, 55, 0], [0.8, 0.87, 15, 0.3, 0.025, 1, 0, 58, 0], [1, 1, 14, 0.3, 0.025, 1, 0, 59, 0]],
  back: [[0, 0, 4, 0.36, 0.015, 1, 0, 40, 0], [0.15, 0.11, 9, 0.35, 0.02, 1, 0, 43, 0], [0.35, 0.33, 15, 0.32, 0.03, 1, 0, 49, 0], [0.6, 0.63, 18, 0.29, 0.03, 1, 0, 55, 0], [0.82, 0.86, 17, 0.29, 0.03, 1, 0, 58, 0], [1, 1, 14, 0.3, 0.025, 1, 0, 59, 0]],
};
const RAISED = Object.fromEntries(Object.entries(SPLIT).map(([way, rows]) => [way, rows.map(([at, down, lean, over, ...feet]) => [at, down, lean, (over - 0.3) * 0.7 + 0.225, ...feet])])); // the back foot on a bench carries less
// Up onto a box: the body first tips over the foot on the box, then that leg lifts it. Here the hips go up, and the foot that steps has its own path (`RISING`).
const UP = {
  out: [[0, 0, 4, 0.62, 0.01], [0.12, 0.015, 16, 0.42, 0.03], [0.26, 0.09, 27, 0.13, 0.055], [0.4, 0.28, 30, 0.03, 0.065], [0.56, 0.56, 23, 0.02, 0.07], [0.76, 0.85, 8, 0, 0.07], [1, 1, 1, 0, 0.065]],
  back: [[0, 0, 4, 0.62, 0.01], [0.1, 0.015, 14, 0.48, 0.03], [0.24, 0.1, 25, 0.15, 0.055], [0.42, 0.33, 30, 0.03, 0.065], [0.62, 0.6, 23, 0.02, 0.07], [0.82, 0.86, 9, 0, 0.07], [1, 1, 1, 0, 0.065]],
};

// How a load is carried: `mass`, in body weights, and `held`, as in exercise-demos-squats.js.
const BAR = { mass: 0.8, held: "chest", at: [1.58, -0.163] };
const RACK = { mass: 0.7, held: "chest", at: [1.655, 0.06] };
const GOBLET = { mass: 0.3, upright: 0.6, held: "chest", at: [1.25, 0.2] };
const BODY = { mass: 0, held: "chest", at: [1.3, 0] };
const SIDES = { mass: 0.5, held: "sides" };
const OVER = { mass: 0.2, held: "over" };
const PULLEY = { mass: 0.1, held: "front" };
const RAILS = { mass: 0.8, held: "rails", at: [1.58, -0.163] };
const BELT = { mass: 0.6, held: "belt" }; // hangs from the hips; the hands hold on to the machine
const HINGED = { mass: 0.4, held: "hinged", at: [1.3, 0.13] }; // the end of a bar that is hinged on the floor in front

// The foot that comes up from the floor: [when, forwards 0 to 1, height 0 to 1, pitch]. It pushes off its toes, clears the edge of the box behind it, and hangs beside the box at the top.
const RISING = {
  out: [[0, 0, 0, 0], [0.12, 0, 0, 14], [0.26, 0, 0.03, 36], [0.38, -0.3, 0.24, 46], [0.52, -0.25, 0.6, 48], [0.68, 0.25, 0.9, 42], [0.84, 0.8, 0.99, 28], [1, 1, 1, 20]],
  back: [[0, 0, 0, 0], [0.08, 0, 0, 12], [0.18, 0, 0, 28], [0.28, -0.22, 0.12, 40], [0.44, -0.3, 0.46, 48], [0.62, 0.05, 0.84, 44], [0.82, 0.7, 0.98, 30], [1, 1, 1, 20]],
};

const HINGED_VIEW = { shift: [0, 0.55], room: 1.35 };
// The same, for a foot that ends with the knee driven up in front: it goes much higher than the box, so it swings back less and takes longer about it.
const KNEE_RAISE = {
  out: [[0, 0, 0, 0], [0.1, 0, 0, 14], [0.22, -0.02, 0.03, 34], [0.36, -0.14, 0.13, 42], [0.52, -0.1, 0.33, 42], [0.68, 0.18, 0.58, 34], [0.84, 0.62, 0.84, 20], [1, 1, 1, 0]],
  back: [[0, 0, 0, 0], [0.08, 0, 0, 12], [0.18, -0.01, 0.01, 28], [0.3, -0.13, 0.11, 40], [0.46, -0.12, 0.3, 42], [0.64, 0.12, 0.55, 34], [0.82, 0.6, 0.83, 20], [1, 1, 1, 0]],
};
// Down off a box, written as the way up: the body never leaves the foot on the box, and the other one only touches the floor with its heel.
const DOWN = {
  out: [[0, 0, 28, 0, 0.05], [0.15, 0.07, 30, 0, 0.055], [0.35, 0.28, 29, 0, 0.065], [0.6, 0.62, 19, 0, 0.07], [0.82, 0.89, 7, 0, 0.07], [1, 1, 1, 0, 0.065]],
  back: [[0, 0, 28, 0, 0.05], [0.15, 0.09, 27, 0, 0.055], [0.35, 0.31, 24, 0, 0.065], [0.6, 0.64, 15, 0, 0.07], [0.82, 0.89, 6, 0, 0.07], [1, 1, 1, 0, 0.065]],
  foot: [[0, 0, 0, -12], [0.15, 0.1, 0.1, -4], [0.35, 0.3, 0.32, 6], [0.6, 0.6, 0.65, 12], [0.82, 0.85, 0.9, 11], [1, 1, 1, 10]],
};
const split = (load, more) => ({ move: SPLIT, ...load, stay: [0.12, 0.31], step: [0.12, -0.72], ...more });
const raised = (load, more) => ({ move: RAISED, ...load, still: true, stay: [0.12, 0.31], rearKnee: [0, -1, 0], ...more });
const forward = (load, more) => ({ move: FORWARD, ...load, front: "steps", stay: [0.12, -0.38], step: [0.12, 0.6], ...more });
const reverse = (load, more) => ({ move: REVERSE, ...load, step: [0.12, -0.96], shift: [0, -0.12], ...more });
const curtsy = (load, more) => ({ move: REVERSE, ...load, step: [-0.16, -0.86], rearKnee: [-0.25, 0, 1], shift: [0, -0.12], ...more });
const sideways = (load, more) => ({ move: SIDEWAYS, ...load, front: "steps", step: [0.95, 0], bottom: 0.42, shift: [0.25, 0], room: 1.15, ...more });
const up = (load, more) => ({ move: UP, ...load, rises: true, from: [0.12, -0.16], ...more });
const LUNGES = {
  Split_Squat_with_Dumbbells: raised(SIDES), "apogee-barbell-bulgarian-split-squat": raised(BAR), "apogee-bodyweight-bulgarian-split-squat": raised(BODY), "apogee-kettlebell-bulgarian-split-squat": raised(GOBLET),
  "apogee-cable-bulgarian-split-squat": raised(PULLEY), "apogee-safety-bar-bulgarian-split-squat": raised({ ...BAR, at: [1.5, -0.08] }), "apogee-deficit-bulgarian-split-squat": raised(SIDES), Suspended_Split_Squat: raised(BODY),
  "Smith_Single-Leg_Split_Squat": raised(RAILS, { stay: undefined, upright: 0.5, bench: -0.04 }),
  "apogee-dumbbell-split-squat": split(SIDES), "apogee-barbell-split-squat": split(BAR), "apogee-bodyweight-split-squat": split(BODY), "apogee-front-foot-elevated-split-squat": split(SIDES), "apogee-trap-bar-split-squat": split(SIDES, { frame: [-0.2, 0.56] }),
  "apogee-landmine-bulgarian-split-squat": raised(HINGED, { stay: [0.12, 0.26], ahead: 0.13, bench: -0.07, ...HINGED_VIEW }), "apogee-belt-squat-split-squat": split(BELT, { stay: [0.14, 0.1], step: [0.14, -0.86], floor: 0.3, extra: [{ shape: "box", size: [0.8, 0.3, 0.34], at: [0, 0.15, -0.68], round: 0.018, colour: "shell" }] }),
  "apogee-smith-machine-split-squat": split(RAILS, { stay: undefined, upright: 0.6 }),
  Dumbbell_Lunges: forward(SIDES), "apogee-dumbbell-walking-lunge": forward(SIDES), Barbell_Lunge: forward(BAR), Barbell_Walking_Lunge: forward(BAR), Bodyweight_Walking_Lunge: forward(BODY), "apogee-kettlebell-walking-lunge": forward(GOBLET, { bottom: 0.42, ahead: 0.05 }),
  "apogee-overhead-walking-lunge": forward(OVER, { view: { yaw: -80, tilt: 8, centre: [0, 1.2, 0.15], width: 2.8, height: 2.85 } }), "apogee-front-rack-barbell-lunge": forward(RACK, { ahead: 0.03 }),
  Dumbbell_Rear_Lunge: reverse(SIDES), "apogee-barbell-reverse-lunge": reverse(BAR), "apogee-bodyweight-reverse-lunge": reverse(BODY), "apogee-goblet-reverse-lunge": reverse(GOBLET), "apogee-cable-reverse-lunge": reverse(PULLEY),
  Elevated_Back_Lunge: reverse(BAR, { step: [0.12, -0.86], floor: 0 }), "apogee-deficit-reverse-lunge": reverse(SIDES, { step: [0.12, -0.86], floor: 0 }), "apogee-landmine-reverse-lunge": reverse(HINGED, { step: [0.12, -0.9], ...HINGED_VIEW }), "apogee-smith-machine-reverse-lunge": reverse(RAILS, { stay: [0.12, 0.08], step: [0.12, -0.87] }),
  "apogee-curtsy-lunge": curtsy(SIDES), "apogee-cable-curtsy-lunge": curtsy(PULLEY), "apogee-smith-machine-curtsy-lunge": curtsy(RAILS, { stay: [0.12, 0.06] }), Crossover_Reverse_Lunge: curtsy(BODY),
  "apogee-lateral-lunge": sideways(GOBLET), "apogee-barbell-lateral-lunge": sideways(BAR), "apogee-bodyweight-lateral-lunge": sideways(BODY), Barbell_Side_Split_Squat: sideways(BAR),
  Dumbbell_Step_Ups: up(SIDES), Barbell_Step_Ups: up(BAR), "apogee-bodyweight-step-up": up(BODY), "apogee-cable-step-up": up(PULLEY), "Step-up_with_Knee_Raise": up(BODY, { rising: KNEE_RAISE, time: { out: 2.3, back: 2.3 } }), "apogee-poliquin-step-up": up(BODY, { from: [0.12, -0.22], upright: 0.55, time: { out: 2.1, back: 2.4 } }),
  "apogee-smith-machine-step-up": up(RAILS, { stay: [0.12, 0.1], from: [0.12, -0.3], to: [0.12, 0.75, -0.06], box: [0, 0.31], bow: 6 }), "apogee-lateral-step-up": up(SIDES, { hips: [0.16, 0.36], from: [0.1, 0], bow: 18, out: 0.42, behind: 0.1, view: { yaw: -25, tilt: 8, centre: [0.25, 1.2, 0], width: 2.6, height: 2.75 } }),
  "apogee-step-down": up(BODY, { move: DOWN, reversed: true, from: [0.12, 0.42], to: [0.12, 0.66, 0.37], hang: 10, box: [0.32, 0.43], view: { yaw: 60, tilt: 8, centre: [0, 1.2, 0.35], width: 2.6, height: 2.75 } }),
};

// `stay` and `step`: the ankles [x, z] of the foot that stays and of where the other one goes (where the demo itself has them, unless named). `still`: the
// back foot lies on something and does not roll. `rises`: a step-up. `bottom`: how high the hips end above the front ankle. `shift`: of the view, [x, z].
function lunge(demo, { move, mass, held, at: load, front = "stays", upright = 1, bow = 0, ahead = held === "hinged" ? 0.09 : 0, out: apart = 0.37, stay, step, still, rises, rearKnee, floor, bottom = 0.395, shift = [0, 0], room = 1, extra = [], from: begins, to: ends, hang, hips, box, reversed, frame, rising: ownRising, bench = 0, behind = 0, view: seen, time = rises ? { out: 1.8, back: 1.9 } : { ...demo.time, back: move === SPLIT || move === RAISED ? 1.4 : 1.7 } }) {
  const { via, sway, arc, step: _, back: __, ...others } = demo, { rest } = demo, far = { ...rest, ...demo.far };
  const stays = front === "stays" ? "l" : "r"; // the side of the foot that stays, l: x > 0
  const footOf = (pose, side) => (side === "l" ? pose.foot : pose.other?.foot ?? pose.foot), across = (side) => (side === "l" ? 1 : -1);
  const steps = stays === "l" ? "r" : "l", [stand, start, end] = [footOf(rest, stays), footOf(rest, steps), footOf(far, steps)].map((foot) => ({ ...foot }));
  if (begins !== undefined) start.at = [begins[0], SOLE, begins[1]];
  if (ends !== undefined) end.at = ends;
  if (bench !== 0) end.at = add(end.at, [0, 0, bench]);
  if (hang !== undefined) end.pitch = hang;
  // A foot rolls over its ball, or over its heel when the toes come up.
  const flat = ([x, z], y = 0) => [x, y + SOLE, z];
  const roll = (ankle, turn, pitch) => {
    const way = (p) => quatMultiply(quatAxis([0, 1, 0], turn), quatAxis([1, 0, 0], p)), pivot = pitch < 0 ? [BALL[0], BALL[1], -0.05] : BALL;
    return { at: sub(sub(add(ankle, rotate(way(0), pivot)), rotate(way(pitch), pivot)), [0, smooth(...UNDER, Math.max(-14, Math.min(70, pitch))), 0]), turn, pitch };
  };
  const planted = stay === undefined ? stand.at : flat(stay, stand.at[1] - SOLE);
  const to = still || rises ? end.at : flat(step, floor ?? 0), from = move === SPLIT ? to : stay === undefined || rises ? start.at : flat(stay, start.at[1] - SOLE);
  const footAt = (row, lift) => { // the foot that steps
    const [, , , , , along, high, pitch] = row;
    if (still) return { ...end, at: add(end.at, [0, 0.012, 0]) };
    return roll([from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * smooth([0, 0.35, 0.9, 1], [0, 0, 1, 1], along) + high, from[2] + (to[2] - from[2]) * along], start.turn ?? 8, pitch);
  };
  const lowest = rises ? 0.985 : (front === "stays" ? planted[1] : to[1]) + bottom;
  let tallest = planted[1] + STANDING;
  const knees = { stays: rest.knee, steps: rearKnee ?? [0.12, 0, 1] };

  const pose = (row, rising) => {
    const [, part, tip, over, side, , , , pitch] = row, lean = tip * upright + bow * Math.exp(-part / 0.05), aside = hips === undefined ? side : hips[0] + (hips[1] - hips[0]) * (1 - Math.max(0, over) / 0.62), wanted = rises ? lowest + (tallest - lowest) * part : tallest + (lowest - tallest) * part;
    const depth = rises ? 1 - part : part, spine = 2.5 * depth, turn = quatAxis([1, 0, 0], lean - spine);
    const still_ = pitch ? roll(planted, stand.turn ?? 8, pitch) : { ...stand, at: planted, pitch: stand.pitch ?? 0 };
    const other = rises ? risen(rising) : footAt(row);
    const bones = trunkOf({ pelvis: { at: [0, 0, 0], pitch: lean - spine }, spine, chest: rest.chest, neck: 0, head: 0 });
    const onChest = (yz) => { const [, a, b] = sub(add(rotate(bones.chest.turn, sub([0, ...yz], JOINTS.chest)), bones.chest.to), rotate(turn, HIP)); return [a, b]; }; // from the hips
    const shoulder = onChest(JOINTS.shoulder.slice(1)), carried = held === "belt" ? [-0.05, 0] : load === undefined ? shoulder : onChest(load);
    if (held === "hinged") carried[1] += 0.15 * (1 - depth); // the bar's end comes closer to the chest as it goes down
    const mid = planted[2] + MIDFOOT, line = mid + ((rises ? from : to)[2] + (still ? -0.07 : 0) + MIDFOOT - mid) * over + (ahead);
    const kneeZ = (side, foot, pole, y, z) => solveLimb([across(side) * aside + HIP[0], y, z], foot.at, LIMBS.thigh, LIMBS.shin, pole).middle[2];
    // No higher than both legs reach, and near that they give way softly.
    const highest = (at) => [[stays, still_], [steps, other]].reduce((most, [side, foot]) => {
      const room = foot.at[1] + Math.sqrt(Math.max(0, LONGEST ** 2 - (across(side) * aside + HIP[0] - foot.at[0]) ** 2 - (at - foot.at[2]) ** 2)), over = (most - room) / 0.015;
      return over < -20 ? most : room - 0.015 * Math.log(1 + Math.exp(-over));
    }, wanted);
    let z = line, y = wanted;
    for (let i = 0; i < 14; i++) {
      if (held === "rails") { z = rest.hand.at[2] - carried[1]; y = highest(z); break; }
      if (held === "hinged" && hinge !== undefined) { z = hingeZ(y + carried[0]) - carried[1]; y = highest(z); continue; }
      y = highest(z);
      let sum = 0.578 * (z + onChest([1.36, -0.03])[1]) + 0.1 * (z + (shoulder[1] + (held === "sides" ? shoulder[1] : carried[1])) / 2) + mass * (z + carried[1]);
      for (const [side, foot, pole] of [[stays, still_, knees.stays], [steps, other, knees.steps]]) {
        const knee = kneeZ(side, foot, pole, y, z);
        sum += 0.1 * (z + 0.433 * (knee - z)) + 0.0465 * (knee + 0.433 * (foot.at[2] - knee)) + 0.0145 * (foot.at[2] + 0.06);
      }
      z += line - sum / (1 + mass);
    }
    const hip = [HIP[0], y, z], look = 0.6 * Math.max(0, lean);
    const one = { pelvis: { at: add(sub(hip, rotate(turn, HIP)), [aside, 0, 0]), pitch: lean - spine }, spine, chest: rest.chest, neck: -0.58 * look, head: -0.42 * look };
    const [left, right] = stays === "l" ? [[still_, knees.stays], [other, knees.steps]] : [[other, knees.steps], [still_, knees.stays]];
    one.foot = left[0]; one.knee = left[1]; one.other = { foot: right[0], knee: right[1] };
    const hand = handsFor(one, { y: y + shoulder[0], z: z + shoulder[1] }, { y: y + carried[0], loadZ: carried[1], depth, aside, hipY: y, hipZ: z });
    if (hand !== undefined) { one.hand = hand[0]; if (hand[1] !== undefined) one.other.hand = hand[1]; }
    return one;
  };
  let hinge; // how far the held end of a hinged bar is from its hinge: known once the first pose is
  const hingeZ = (y) => (hinge === undefined ? undefined : PIVOT[1] - Math.sqrt(hinge ** 2 - (y - PIVOT[0]) ** 2));
  const ownHand = held === "sides" ? { elbow: rest.other?.elbow ?? rest.elbow } : {};
  const REACH = 0.695;
  function handsFor(_pose, arm, { y, loadZ, depth, aside, hipY, hipZ }) {
    const place = (at) => ({ ...rest.hand, at });
    if (held === "sides") {
      const out = apart + 0.02 * depth, down = Math.sqrt(REACH ** 2 - (out - JOINTS.shoulder[0]) ** 2 - (0.02 - behind) ** 2);
      return [1, -1].map((side) => place([out + side * aside, arm.y - down, arm.z + 0.02 - behind]));
    }
    if (held === "over") return [place([rest.hand.at[0], arm.y + 0.655, arm.z + 0.02])];
    if (held === "rails") return [place([rest.hand.at[0], y, rest.hand.at[2]])];
    if (held === "hinged") return [{ ...rest.hand, at: [rest.hand.at[0], y, hingeZ(y) ?? hipZ + loadZ] }];
    if (held === "front") return [place([rest.hand.at[0], hipY + 0.05 + 0.18 * depth * (2 - depth), hipZ + 0.25 + 0.04 * depth])];
    return undefined; // on the chest or the hips: it goes along by itself
  }
  const base = rises ? roll(start.at, start.turn ?? 6, 0) : undefined;
  function risen([, along, high, pitch]) {
    if (pitch === undefined) return base;
    const last = { ...end, at: end.at }, k = high, ball = add(base.at, [(last.at[0] - base.at[0]) * Math.max(0, along), 0, (last.at[2] - base.at[2]) * along]);
    const share = pitch * (1 - Math.max(0, (high - 0.9) / 0.1)) + (end.pitch ?? 0) * Math.max(0, (high - 0.9) / 0.1);
    const rolled = roll([ball[0], base.at[1], ball[2]], start.turn ?? 6, share), done = roll([0, 0, 0], start.turn ?? 6, end.pitch ?? 0).at;
    const offset = [done[0], done[1], done[2]]; // at the top the ankle itself is where the demo says
    return { ...rolled, at: add(rolled.at, [-offset[0] * Math.max(0, along), (last.at[1] - base.at[1] - offset[1]) * k, -offset[2] * along]) };
  }
  const read = (rows, at) => rows[0].map((_, n) => (n === 0 ? at : smooth(rows.map(([when]) => when), rows.map((row) => row[n]), at)));
  const poseAt = (way, at) => pose(read(move[way], at), rises ? read(move.foot ?? (ownRising ?? RISING)[way], at) : undefined);
  const list = (way) => Array.from({ length: SAMPLES - 1 }, (_, i) => (i + 1) / SAMPLES).map((at) => [at, poseAt(way, at)]);
  if (held === "hinged") { const [, y, z] = poseAt("out", 0).hand.at; hinge = Math.hypot(y - PIVOT[0], z - PIVOT[1]); }
  if (move === SPLIT || move === RAISED) { const { pelvis } = poseAt("out", 0); tallest = add(pelvis.at, rotate(quatAxis([1, 0, 0], pelvis.pitch), HIP))[1] - 0.04; } // as tall as both feet allow
  const first = poseAt("out", 0), last = poseAt("out", 1);
  const twist = rest.twist === undefined ? [{}, {}] : [{ twist: rest.twist }, { twist: far.twist }];
  const view = seen ?? (rises ? { ...demo.view, centre: [demo.view.centre[0], 1.2, demo.view.centre[2]], width: Math.max(2.6, demo.view.width), height: 2.75 } : demo.view);
  let equipment = held === "hinged" ? [...hingedBar(first.hand.at), ...demo.equipment.filter(({ on, at }) => on === undefined && at !== undefined && at[2] > -1.5)] : demo.equipment;
  if (box !== undefined) equipment = equipment.map((part) => (part.colour === "pad" ? { ...part, at: [box[0], part.at[1], box[1]] } : part));
  if (frame !== undefined) equipment = equipment.filter(({ on, ends }) => on !== "hands" || !(ends[0][2] < 0 && ends[1][2] < 0)).map((part) => (part.on === "hands" ? { ...part, ends: part.ends.map(([x, y, z]) => [x, y, frame[z < 0 ? 0 : 1]]) } : part)).concat([1, -1].flatMap((way) => [
    { shape: "tube", radius: 0.02, ends: [[way * 0.3, 0, 0], [way * 0.66, 0, 0]], on: "hands", colour: "steel" }, { shape: "tube", radius: 0.2, ends: [[way * 0.55, 0, 0], [way * 0.6, 0, 0]], on: "hands", colour: "iron" }])); // open at the back, for the back leg, and longer in front, for the front knee
  if (bench !== 0) equipment = equipment.map((part, i) => (i < equipment.length - 5 ? part : { ...part, at: add(part.at, [0, 0, bench]) })); // the bench is always the last five parts
  const [near, away] = [{ ...rest, ...first, ...twist[0], other: { ...rest.other, ...ownHand, ...first.other } }, { ...last, ...twist[1], other: { ...demo.far.other, ...last.other } }];
  const ways = [list("out"), list("back")], turned = (way) => way.map(([at, one]) => [1 - at, one]).reverse(); // `reversed`: it starts at the top
  return { ...others, equipment: [...equipment, ...extra],
    rest: reversed ? { ...near, ...away } : near, far: reversed ? { ...first } : away, through: reversed ? turned(ways[1]) : ways[0], back: reversed ? turned(ways[0]) : ways[1],
    ...(held === "sides" ? { rides: "both" } : held === "hinged" ? { rides: undefined } : {}),
    time,
    view: { ...view, centre: [view.centre[0] + shift[0], view.centre[1], view.centre[2] + shift[1]], width: view.width * room },
    effort: { pelvis: { at: [0, 0, 0], pitch: 1 }, spine: 1, chest: 1, neck: -1, head: 0 } };
}
// A bar hinged on the floor in front, its loaded end in the hands. (It used to be hinged behind the body and ran through it.)
const PIVOT = [0.03, 2.1]; // [y, z]
// The two hands round the end of it from both sides, at `at` (on the bar: x = 0), palms facing each other and fingers interlocked: one hand sits half
// a finger's width further along than the other, so that each of its fingers lies between two of the other's.
export const LACED = 0.0057;
export const endOfBar = (at) => ({ at, bar: [0, at[1] - PIVOT[0], at[2] - PIVOT[1]], palm: [-1, 0, 0], hinge: PIVOT, stagger: LACED });
export function hingedBar([, y, z]) {
  const long = Math.hypot(y - PIVOT[0], z - PIVOT[1]), dir = [(y - PIVOT[0]) / long, (z - PIVOT[1]) / long], on = { on: "lever", pivot: PIVOT };
  const at = (s) => [0, PIVOT[0] + s * dir[0], PIVOT[1] + s * dir[1]];
  return [
    { shape: "tube", radius: 0.015, ends: [at(0.03), at(long - 0.2)], colour: "steel", ...on }, { shape: "tube", radius: 0.025, ends: [at(long - 0.2), at(long + 0.1)], colour: "steel", ...on },
    { shape: "tube", radius: 0.17, ends: [at(long - 0.28), at(long - 0.23)], colour: "iron", ...on }, { shape: "tube", radius: 0.17, ends: [at(long - 0.22), at(long - 0.17)], colour: "iron", ...on },
    { shape: "box", size: [0.3, 0.03, 0.3], at: [0, 0.015, PIVOT[1]], colour: "frame" }, { shape: "tube", radius: 0.035, ends: [[-0.05, 0.05, PIVOT[1]], [0.05, 0.05, PIVOT[1]]], colour: "frame" },
  ];
}

// The demos of `built` that move by the rules above.
export const lungeDemos = (built) => whenOpened(LUNGES, (id, how) => lunge(built[id], how));
