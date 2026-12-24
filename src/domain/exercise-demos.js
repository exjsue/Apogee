// How each exercise that has a 3D demo is done: the movement, the equipment around the body, and the written steps.
// Pure data and small pure functions: no DOM, no three.js. src/domain/body-rig.js explains what a pose is;
// src/ui/demo-3d.js draws it. An exercise that is not in DEMOS has no demo, and its menu does not offer one.
//
// A movement goes between two poses. `rest` is where a repetition starts and ends, `far` is the other end of it. `out` is
// the time from rest to far and `back` the way back, with a short stop at each end. `via` bends the path of the hands
// (added in full half way). `arc` names the point that the hands or the pelvis swing around, for what turns about a joint
// (a curl about the elbows, a push-up about the toes): on a straight line between its ends the arm would fold on the way.
// `sway` does for the body what `via` does for the hands: what a trunk does on the way, such as leaning back a little to let
// the bar pass the face. `lowers: true` when the way out lets the weight down (for the timing and the breathing).
// `step: { side, at, lift }` makes one foot ("l": x > 0, "r": its `other`) lift by `lift` and land after `at` of the way, as in a lunge.
// `stance` and `effort` are for src/domain/demo-motion.js, which makes the figure move like a person: how it is held up, and
// what the body does at the hardest part of the drive. `rides: true`: what the hands hold moves along with the body; `rides: "both"`: also where the `other` hand has a place of its own.
// Everything not named in `far` stays as in `rest`. What one side does differently is in `other` (body-rig.js); `rest`
// must name it for `far` to change it.
// `through: [[at, pose], ...]`: poses that the movement passes on the way, `at` 0 to 1 of it, for what is not one sweep from
// rest to far (a muscle-up, a spine that rolls down from the neck). What such a pose does not name is where it would be without it.
// `back: [[at, pose], ...]`: the same for the way back, for what does not return the way it came (a deadlift goes down hips first and comes up
// legs first). `at` is still counted from rest, so the list runs from rest to far as well. Without it the way back is the way out reversed.
// `flow: { pelvis }`: the hips tip on a spring, like the trunk above them, `pelvis` seconds after the movement, instead of exactly with it.
// Only for a body that hangs free (the dips); its feet then point as `foot.pitch` says.
// `twist` (body-rig.js) in rest and far turns or bends the trunk to the side; both must name the same parts.
// `alternates: true`: rest and far are the two sides of the same movement (a Russian twist), so both ways are the work.
// `hold`: seconds stopped at the far end instead of the usual quarter second, for a stretch that is held (src/domain/exercise-demos-stretch.js).
// `headFree: true`: in the "lying" stance the head is off the bench and moves by itself, instead of resting on it.
//
// Equipment is a list of simple shapes: { shape: "box" | "tube", size, at, colour } where a tube lies along x. `turn` tilts
// it in the plane of x and y, `pitch` then tips it about x (degrees). A tube can have `ends` instead: the two points that it
// runs between. `on` ties it to something that moves: "hands" (the middle between both hands), "hand" (one in each hand,
// along what it holds), "held" (one thing that both hands hold together, wherever they are; `at` is measured from the middle
// between them, x along the line from hand to hand), "chest", "head" or "pelvis" (moves with that part, placed at rest), "stack" (rises as the hands draw the cable out) or
// "lever" (placed at rest, turns about `pivot`, [y, z], as far as the hands go round it: their path must be an `arc` about
// that same point; with `by: "foot"` as far as the feet go round it, and `arc: { foot }` for their path) or "feet" (moves
// with the feet, as the sled of a leg press does) or "knees" (a kneeling pad, level, `at` measured from between them). A part on the
// "pelvis" with `hangs: [x, y, z]` hangs straight down from that point of the hips (a plate on a dip belt). Nothing named: it stands still. { shape: "straps" } is a pair of lifting straps, on the wrists and
// round the bar: John wants them on the back exercises that are held by a bar or handle. What is in the hands, straps too,
// can be for one hand alone: `only: "l"` or "r".
// Two more shapes: { shape: "ball", radius } is an exercise ball, with `dome: height` half of one with a flat side; { shape: "kettlebell", size }
// (size 1 is about 16 kg) hangs from the hand by its handle (src/domain/kettlebell.js), or the way `hang` points it.
// Hands: `bar` runs towards the thumb. A hand hanging with its palm in has the thumb in front ([0, 0, 1]); the same hand overhead has it behind
// ([0, 0, -1]). Written the other way round, the forearm is rolled half a turn too far. exercise-demos-thumbs.js corrects the demos that had this.
// `grip: 0` is an open palm that leans on something for the whole repetition (a test checks it); a palm that also lifts has 0.01.
//
// Form: each exercise is researched before its demo is built, and shows the best form found, with John's own choice first
// where sources differ. The findings and their sources are in the Hypertrophy Evidence Reference, "Exercise form".
//
// `strapsRecommended`: shows the tag "Lifting straps recommended". On every row and pulldown, because John chose so
// (2026-12-22; no study shows that straps help there), and on the Romanian deadlifts, where studies on deadlifts back it.
// The figure must wear straps then, and a step recommends them. Elsewhere (pull-ups, chin-ups) the steps call them optional.
//
// `warning`: one or two short sentences in a box above the steps, only for free-weight lifts where a mistake or a failed
// rep can hurt you (not every exercise, or nobody reads them). Researched like the form.
//
// Lengths: the body is 2 tall, so 1 is about 90 cm.

import { smithFrame, redrawnMachines } from "./machines-upper.js";
import { isoRowFrame, selectRowFrame, lowRowFrame, highRowFrame } from "./machines-rows.js";
import { add, sub, scale, dot, length } from "./body-rig.js";
import { smooth } from "./smooth.js";
import { armDemos } from "./exercise-demos-arms.js";
import { armsMoreDemos } from "./exercise-demos-arms-more.js";
import { backMoreDemos } from "./exercise-demos-back-more.js";
import { chestMoreDemos } from "./exercise-demos-chest-more.js";
import { explosiveDemos } from "./exercise-demos-explosive.js";
import { coreMoreDemos } from "./exercise-demos-core-more.js";
import { hipsMoreDemos } from "./exercise-demos-hips-more.js";
import { coreLastDemos } from "./exercise-demos-core-last.js";
import { coreMachineDemos } from "./exercise-demos-core-machines.js";
import { coreFinalDemos } from "./exercise-demos-core-final.js";
import { coreRestDemos } from "./exercise-demos-core-rest.js";
import { holdsDemos } from "./exercise-demos-holds.js";
import { LEG_DEMOS } from "./exercise-demos-legs.js";
import { squatDemos } from "./exercise-demos-squats.js";
import { lungeDemos } from "./exercise-demos-lunges.js";
import { raiseDemos } from "./exercise-demos-raises.js";
import { flyDemos } from "./exercise-demos-flies.js";
import { pullUpDemos } from "./exercise-demos-pullups.js";
import { rowDemos } from "./exercise-demos-rows.js";
import { hangDemos } from "./exercise-demos-hangs.js";
import { pressDemos } from "./exercise-demos-presses.js";
import { olympicDemos } from "./exercise-demos-olympic.js";
import { thrustDemos, bridgeDemos } from "./exercise-demos-thrusts.js";
import { layered } from "./when-opened.js";
import { thumbDemos } from "./exercise-demos-thumbs.js";
import { wristDemos } from "./exercise-demos-wrists.js";
import { pullDemos } from "./exercise-demos-pulls.js";
import { shoulderMoreDemos } from "./exercise-demos-shoulders-more.js";
import { squatsMoreDemos } from "./exercise-demos-squats-more.js";
import { switchDemos } from "./exercise-demos-switch.js";
import { stretchDemos } from "./exercise-demos-stretch.js";
import { sideStretchDemos } from "./exercise-demos-side.js";
import { kneelingDemos } from "./exercise-demos-kneeling.js";
import { kneelingMoreDemos } from "./exercise-demos-kneeling-more.js";
import { torsoDemos } from "./exercise-demos-torso.js";
import { twistDemos } from "./exercise-demos-twist.js";

const dumbbell = [
  { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
  { shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" },
  { shape: "tube", radius: 0.07, length: 0.085, at: [-0.115, 0, 0], on: "hand", colour: "iron" },
];
const both = (part) => [part, { ...part, at: [-part.at[0], part.at[1], part.at[2]], turn: part.turn === undefined ? undefined : -part.turn }];
// A cable machine's tower with its weights: its cable leaves from a pulley at height `pulley`, `reach` in front of it.
const tower = ({ z, height, pulley, reach }) => [
  ...both({ shape: "box", size: [0.06, height, 0.08], at: [0.27, height / 2, z], colour: "frame" }),
  { shape: "box", size: [0.6, 0.07, 0.08], at: [0, height, z], colour: "frame" },
  { shape: "box", size: [0.6, 0.05, 0.1], at: [0, 0.025, z], colour: "frame" },
  { shape: "box", size: [0.07, 0.06, reach], at: [0, pulley + 0.06, z - reach / 2], colour: "frame" },
  { shape: "tube", radius: 0.05, length: 0.03, at: [0, pulley, z - reach], colour: "steel" },
  ...both({ shape: "tube", radius: 0.009, length: height - 0.05, at: [0.1, height / 2, z], turn: 90, colour: "steel" }),
  ...Array.from({ length: 5 }, (_, i) => ({ shape: "box", size: [0.3, 0.045, 0.12], at: [0, 0.3 + i * 0.05, z], on: "stack", colour: "iron" })),
  ...Array.from({ length: 4 }, (_, i) => ({ shape: "box", size: [0.3, 0.045, 0.12], at: [0, 0.075 + i * 0.05, z], colour: "iron" })),
];

// A bench with its back up at `angle` degrees: `seat` and the hinge are at the height of a flat bench.
const inclineBench = (angle) => {
  const [up, along] = [Math.sin(angle * Math.PI / 180), Math.cos(angle * Math.PI / 180)];
  const back = (s, below) => [0, 0.5 + s * up - below * along, -0.09 - s * along - below * up]; // `s` along the pad, `below` its top
  return [
    { shape: "box", size: [0.3, 0.07, 0.3], at: [0, 0.463, 0.07], colour: "pad" },
    { shape: "box", size: [0.3, 0.07, 0.94], at: back(0.48, 0.037), pitch: angle, colour: "pad" },
    { shape: "box", size: [0.07, 0.05, 0.86], at: back(0.48, 0.095), pitch: angle, colour: "frame" },
    { shape: "tube", radius: 0.025, ends: [[0, 0.06, -0.62], back(0.66, 0.1)], colour: "frame" },
    { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.22, 0.12], colour: "frame" },
    { shape: "box", size: [0.07, 0.05, 0.8], at: [0, 0.045, -0.26], colour: "frame" },
    ...[0.12, -0.64].map((z) => ({ shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" })),
  ];
};
// Vertical rails for a bar that only goes up and down, and the frame that holds them, `off` in front of them or behind.
const smithRails = smithFrame;
const longBar = [
  { shape: "tube", radius: 0.015, length: 2.2, on: "hands", colour: "steel" },
  ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.8, 0, 0], on: "hands", colour: "iron" }),
  ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.85, 0, 0], on: "hands", colour: "iron" }),
];
// The two levers of a plate-loaded machine, one per hand, from their pivot to a handle at `hand` (the rest pose's hand).
// `grip`: "upright" (the handle runs along the lever), "level" (from side to side) or "hanging" (a bent handle under the
// end of the lever, higher on its inner side: HANGING is the way it runs) or "below" (upright, and the lever comes down to
// it from where the weights hang). `plates`: where on the lever's own
// plane the weights hang, [y, z] from the pivot; they rise as the hands do their work.
const HANGING = [-0.82, 0.57, 0];
const levers = ({ pivot, hand: [x, y, z], grip, plates }) => {
  const on = { on: "lever", pivot }, far = Math.hypot(y - pivot[0], z - pivot[1]), way = [0, (y - pivot[0]) / far, (z - pivot[1]) / far];
  const side = x + (grip === "upright" || grip === "below" ? 0.07 : 0.1), foot = [side, ...pivot];
  const along = (s) => add([x, y, z], scale(HANGING, s)), end = [side, y + 0.14, z];
  const by = (out, along) => [out, y + along * way[1], z + along * way[2]];
  const weights = plates === null ? null : [side, pivot[0] + plates[0], pivot[1] + plates[1]]; // null: a weight stack, no plates on the arm
  const parts = [
    grip === "below" ? { shape: "tube", radius: 0.032, ends: [weights, [side, y + 0.09, z]], colour: "shell", ...on } :
    { shape: "tube", radius: 0.032, ends: [foot, grip === "hanging" ? end : by(side, grip === "upright" ? -0.09 : 0)], colour: "shell", ...on },
    ...(grip === "upright" ? [
      { shape: "tube", radius: 0.015, ends: [by(x, -0.09), by(x, 0.075)], colour: "steel", ...on },
      { shape: "tube", radius: 0.016, ends: [by(x - 0.015, -0.09), by(side + 0.02, -0.09)], colour: "frame", ...on },
    ] : grip === "below" ? [
      { shape: "tube", radius: 0.015, ends: [[x, y + 0.09, z], [x, y - 0.08, z]], colour: "steel", ...on },
      { shape: "tube", radius: 0.016, ends: [[x - 0.015, y + 0.09, z], [side + 0.02, y + 0.09, z]], colour: "frame", ...on },
    ] : grip === "hanging" ? [
      { shape: "tube", radius: 0.016, ends: [along(-0.09), along(0.1)], colour: "steel", ...on },
      { shape: "tube", radius: 0.016, ends: [end, along(-0.085)], colour: "steel", ...on },
    ] : [{ shape: "tube", radius: 0.015, ends: [by(x - 0.075, 0), by(side + 0.02, 0)], colour: "steel", ...on }]),
    ...(weights === null ? [] : [
      { shape: "tube", radius: 0.032, ends: [foot, weights], colour: "shell", ...on, role: "weights" },
      { shape: "tube", radius: 0.17, ends: [add(weights, [0.03, 0, 0]), add(weights, [0.07, 0, 0])], colour: "iron", ...on, role: "weights" },
      { shape: "tube", radius: 0.17, ends: [add(weights, [0.078, 0, 0]), add(weights, [0.118, 0, 0])], colour: "iron", ...on, role: "weights" },
      { shape: "tube", radius: 0.02, ends: [weights, add(weights, [0.16, 0, 0])], colour: "steel", ...on, role: "weights" },
    ]),
    { shape: "tube", radius: 0.065, ends: [add(foot, [-0.035, 0, 0]), add(foot, [0.04, 0, 0])], colour: "alloy" },
    { shape: "tube", radius: 0.028, ends: [add(foot, [0.04, 0, 0]), add(foot, [0.065, 0, 0])], colour: "dark" },
  ];
  const across = ([a, b, c]) => [-a, b, c];
  return [...parts, ...parts.map((part) => ({ ...part, ends: part.ends.map(across) }))];
};
// The seat and the chest pad of a rowing machine, each on its post.
const ROW_PADS = [
  { shape: "box", size: [0.38, 0.09, 0.38], at: [0, 0.445, -0.03], round: 0.04, colour: "cushion" },
  { shape: "box", size: [0.09, 0.4, 0.09], at: [0, 0.2, -0.03], round: 0.03, colour: "shell" },
  { shape: "box", size: [0.26, 0.38, 0.08], at: [0, 1.0, 0.245], round: 0.035, colour: "cushion" },
  { shape: "box", size: [0.08, 0.08, 0.08], at: [0, 0.98, 0.31], round: 0.025, colour: "shell" },
  { shape: "box", size: [0.07, 1.02, 0.07], at: [0, 0.51, 0.35], round: 0.025, colour: "shell" },
];
// The seat, chest pad and frame of a rowing machine whose levers turn at `pivot`, `side` from the middle.
const rowSeat = ({ pivot: [y, z], side }) => [
  ...ROW_PADS,
  { shape: "box", size: [0.09, 0.07, 0.7], at: [0, 0.035, 0.03], round: 0.03, colour: "shell" },
  { shape: "box", size: [2 * side + 0.08, 0.07, 0.09], at: [0, 0.035, -0.3], round: 0.03, colour: "shell" },
  ...both({ shape: "box", size: [0.08, 0.07, z + 0.4], at: [side, 0.035, (z - 0.2) / 2], round: 0.03, colour: "shell" }),
  ...both({ shape: "box", size: [0.08, y, 0.09], at: [side, y / 2, z], round: 0.03, colour: "shell" }),
  ...both({ shape: "box", size: [0.13, 0.03, 0.17], at: [side, 0.015, -0.3], round: 0.014, colour: "trim" }),
  ...both({ shape: "box", size: [0.13, 0.03, 0.17], at: [side, 0.015, z], round: 0.014, colour: "trim" }),
];
// How the body sits on it.
const ROW_SEAT = {
  pelvis: { at: [0, 0.6, 0], pitch: 4 }, spine: 0, chest: 0, neck: -3, head: -1,
  foot: { at: [0.17, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4],
};

// A bar with one end held to the floor behind the body, its plates in front, and a close-grip handle under it.
const LANDMINE = [0.03, -1.6]; // where it turns
const landmine = (() => {
  const on = { on: "lever", pivot: LANDMINE }, far = Math.hypot(0.43, 1.731), at = (s, x = 0, up = 0) => [x, 0.03 + s * 0.43 / far + up, -1.6 + s * 1.731 / far];
  return [
    { shape: "tube", radius: 0.015, ends: [at(0.03), at(2.08)], colour: "steel", ...on },
    { shape: "tube", radius: 0.026, ends: [at(2.07), at(2.44)], colour: "steel", ...on },
    { shape: "tube", radius: 0.14, ends: [at(2.12), at(2.17)], colour: "iron", ...on },
    { shape: "tube", radius: 0.14, ends: [at(2.18), at(2.23)], colour: "iron", ...on },
    ...[0.075, -0.075].map((x) => ({ shape: "tube", radius: 0.014, ends: [at(far - 0.07, x), at(far + 0.08, x)], colour: "steel", ...on })),
    { shape: "tube", radius: 0.012, ends: [at(far + 0.08, -0.085), at(far + 0.08, 0.085)], colour: "steel", ...on },
    { shape: "box", size: [0.3, 0.03, 0.3], at: [0, 0.015, -1.6], colour: "frame" },
    { shape: "tube", radius: 0.035, ends: [[-0.05, 0.05, -1.6], [0.05, 0.05, -1.6]], colour: "frame" },
  ];
})();

const ARM_DEMOS = armDemos({ dumbbell, both, tower, inclineBench, smithRails, levers, rowSeat, landmine });

const CORE_DEMOS = {
  Dumbbell_Bench_Press: {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.215, 1.228, -0.5], bar: [-1, 0, 0.12], palm: [0.12, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: {
      protract: -16,
      hand: { at: [0.455, 0.86, -0.35], bar: [-1, 0.05, 0.4], palm: [0.4, 0, 1] }, elbow: [0, -0.3, 1],
    },
    via: [0.05, 0, 0],
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 16, centre: [0, 0.62, -0.12], width: 1.9, height: 1.75 },
    equipment: [
      ...dumbbell,
      { shape: "box", size: [0.3, 0.07, 1.22], at: [0, 0.463, -0.4], colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 1.1], at: [0, 0.4, -0.4], colour: "frame" },
      ...[0.08, -0.88].flatMap((z) => [
        { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, z], colour: "frame" },
        { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
      ]),
    ],
    steps: [
      "Lie on a flat bench with your feet flat on the floor and a dumbbell in each hand, held over your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set.",
      "Lower the dumbbells slowly until they are level with your chest and you feel a stretch across it. Keep your elbows at about 45 to 60 degrees from your body, not straight out.",
      "Keep your forearms upright, so that each dumbbell stays over its elbow.",
      "Press up and slightly in until your arms are straight, without knocking the dumbbells together.",
    ],
  },
  "seed-barbell-squat": {
    rest: {
      pelvis: { at: [0, 1.015, 0.055], pitch: 4 }, spine: 0, chest: 0, neck: -2, head: -2, shrug: 3, protract: -14,
      hand: { at: [0.45, 1.58, -0.163], bar: [-1, 0, 0], palm: [0, -0.25, 1], frame: "chest" }, elbow: [0.15, -1, -0.5],
      foot: { at: [0.19, 0.105, -0.05], turn: 18 }, knee: [0.3, 0, 1],
    },
    far: { pelvis: { at: [0, 0.42, -0.27], pitch: 42 }, spine: 3, chest: 0, neck: -18, head: -12, knee: [0.42, 0, 1] },
    lowers: true,
    stance: "standing",
    effort: { pelvis: { at: [0, 0.012, -0.012], pitch: 6 }, spine: 2, chest: 2, neck: -5, head: -4 },
    time: { out: 1.9, back: 1.3 },
    view: { yaw: -38, tilt: 8, centre: [0, 0.98, -0.02], width: 2.1, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, at: [0, 1.58, -0.163], on: "chest", colour: "steel" },
      ...both({ shape: "tube", radius: 0.25, length: 0.05, at: [0.78, 1.58, -0.163], on: "chest", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.2, length: 0.04, at: [0.83, 1.58, -0.163], on: "chest", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.028, length: 0.3, at: [0.9, 1.58, -0.163], on: "chest", colour: "steel" }),
    ],
    steps: [
      "Use a rack, with its safety bars just below your lowest point. If you can't get back up, lower the bar onto them.",
      "Rest the bar on your upper back, not on your neck. Hold it just outside your shoulders.",
      "Stand with your feet about shoulder width apart and your toes turned out a little.",
      "Take a breath and tighten your middle, then sit down and back, bending your hips and knees together.",
      "Keep your whole foot on the floor and your knees in line with your toes.",
      "Go only as deep as you can with your heels down and your back flat, and stop before either one gives. The goal is hips just below your knees.",
      "Drive up through the middle of your feet until you stand tall.",
    ],
    warning: "Stop before your heels lift or your back rounds. Start with an empty bar.",
  },
  "seed-lat-pulldown": {
    rest: {
      pelvis: { at: [0, 0.6, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 24, protract: 4,
      hand: { at: [0.42, 1.855, 0.17], bar: [-1, 0, 0], palm: [0, 0.1, 1], free: true }, upright: 1, elbow: [1, -0.4, 0.4],
      foot: { at: [0.17, 0.105, 0.42], turn: 10 }, knee: [0.15, 1, 0.4],
    },
    far: {
      chest: -2, neck: 1, shrug: -6, protract: -6,
      hand: { at: [0.42, 1.285, 0.19], bar: [-1, 0, 0], palm: [0, 0.1, 1] }, elbow: [0.35, -1, 0.1],
    },
    stance: "seated",
    effort: { pelvis: { at: [0, 0.008, 0], pitch: 0 }, chest: -1, neck: -2, head: 4, shrug: -3 },
    time: { out: 1.2, back: 1.9 },
    view: { yaw: 148, tilt: 10, centre: [0, 1.13, 0.12], width: 1.7, height: 2.5 },
    equipment: [
      { shape: "tube", radius: 0.014, length: 0.84, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.014, length: 0.2, at: [0.51, -0.035, 0], turn: -20, on: "hands", colour: "steel" }),
      { shape: "straps", colour: "strap" },
      { shape: "cable", radius: 0.006, from: [0, 2.24, 0.18], on: "hands", colour: "steel" },
      { shape: "box", size: [0.36, 0.07, 0.36], at: [0, 0.455, -0.03], colour: "pad" },
      { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.21, -0.03], colour: "frame" },
      { shape: "box", size: [0.07, 0.05, 0.9], at: [0, 0.025, 0.4], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.07], at: [0, 0.025, -0.05], colour: "frame" },
      { shape: "tube", radius: 0.055, length: 0.52, at: [0, 0.715, 0.3], colour: "pad" },
      { shape: "box", size: [0.05, 0.62, 0.05], at: [0, 0.41, 0.36], colour: "frame" },
      ...both({ shape: "box", size: [0.06, 2.3, 0.08], at: [0.27, 1.15, 0.86], colour: "frame" }),
      { shape: "box", size: [0.6, 0.07, 0.08], at: [0, 2.3, 0.86], colour: "frame" },
      { shape: "box", size: [0.07, 0.06, 0.82], at: [0, 2.3, 0.49], colour: "frame" },
      { shape: "tube", radius: 0.05, length: 0.03, at: [0, 2.24, 0.23], colour: "steel" },
      { shape: "box", size: [0.6, 0.05, 0.1], at: [0, 0.025, 0.86], colour: "frame" },
      ...both({ shape: "tube", radius: 0.009, length: 2.25, at: [0.1, 1.15, 0.86], turn: 90, colour: "steel" }),
      ...Array.from({ length: 5 }, (_, i) => ({ shape: "box", size: [0.3, 0.045, 0.12], at: [0, 0.3 + i * 0.05, 0.86], on: "stack", colour: "iron" })),
      ...Array.from({ length: 4 }, (_, i) => ({ shape: "box", size: [0.3, 0.045, 0.12], at: [0, 0.075 + i * 0.05, 0.86], colour: "iron" })),
    ],
    steps: [
      "Sit with your thighs under the pads and hold the bar a little wider than your shoulders, palms facing away.",
      "Sit fully upright with your arms straight. Stay upright for the whole set, without leaning back.",
      "Pull your elbows down towards your sides, keeping them under your hands.",
      "Stop when the bar is level with your chin, or your neck at the lowest. Always bring it down in front of you, never behind your neck.",
      "Let the bar rise slowly until your arms are straight and you feel the stretch along your sides.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
    strapsRecommended: true,
  },
  "seed-barbell-bench-press": {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.4, 1.2, -0.5], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: {
      protract: -16,
      hand: { at: [0.4, 0.788, -0.385], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0, -0.3, 1],
    },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 16, centre: [0, 0.62, -0.12], width: 2.4, height: 1.9 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.2, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.8, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.85, 0, 0], on: "hands", colour: "iron" }),
      { shape: "box", size: [0.3, 0.07, 1.22], at: [0, 0.463, -0.4], colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 1.1], at: [0, 0.4, -0.4], colour: "frame" },
      ...[0.08, -0.88].flatMap((z) => [
        { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, z], colour: "frame" },
        { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
      ]),
      ...both({ shape: "box", size: [0.06, 1.3, 0.06], at: [0.55, 0.65, -1.0], colour: "frame" }),
      ...both({ shape: "box", size: [0.06, 0.06, 0.2], at: [0.55, 1.3, -0.93], colour: "frame" }),
    ],
    steps: [
      "Lie on a flat bench with your eyes under the bar and your feet flat on the floor. Hold the bar a little wider than your shoulders, no more than one and a half times their width.",
      "Pull your shoulder blades back and down, and keep them there for the whole set. Unrack the bar over your shoulders.",
      "Lower the bar slowly to the lower part of your chest, with your elbows at about 45 to 60 degrees from your body, not straight out.",
      "Keep your forearms upright, so that the bar stays over your elbows. Touch your chest lightly, without bouncing.",
      "Press the bar up and slightly back until your arms are straight, with your feet and shoulder blades staying put.",
    ],
    warning: "Use a spotter, or safety bars just below chest height. Keep your thumbs around the bar.",
  },
  "seed-overhead-press": {
    rest: {
      pelvis: { at: [0, 1.03, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 4, protract: 0,
      hand: { at: [0.39, 1.58, 0.1], bar: [-1, 0, 0], palm: [0, 0.2, 1], free: true }, upright: 1, elbow: [0.6, -0.4, 1],
      foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      shrug: 22, neck: -4,
      hand: { at: [0.39, 2.3, -0.05], bar: [-1, 0, 0], palm: [0, 0.2, 1] }, elbow: [1, -0.4, 0.5],
    },
    via: [0, 0, 0.06],
    sway: { pelvis: { at: [0, -0.006, 0.014] }, chest: -2, neck: -8, head: -6 },
    stance: "standing",
    effort: { pelvis: { at: [0, -0.01, 0.032], pitch: -2 }, neck: -1, shrug: 5 },
    time: { out: 1.8, back: 1.5 },
    view: { yaw: -40, tilt: 8, centre: [0, 1.22, 0], width: 1.9, height: 2.9 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.83, 0, 0], on: "hands", colour: "iron" }),
    ],
    steps: [
      "Stand with your feet about hip width apart, the bar resting on the front of your shoulders and your hands just outside them.",
      "Squeeze your buttocks and brace your middle, so your ribs stay down and your lower back doesn't arch.",
      "Keep your forearms upright. Press the bar straight up, moving your head back a little so the bar passes your face.",
      "Once the bar is past your forehead, push your head forward again until your arms are straight and the bar is over the middle of your feet.",
      "Lower the bar to your shoulders under control, moving your head back again to let it pass.",
    ],
    warning: "Don't lean back or arch your lower back to finish a rep. If it stalls, lower the bar to your shoulders.",
  },
  "seed-dumbbell-curl": {
    rest: {
      pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.33, 0.85, -0.01], bar: [1, 0, 0], palm: [0, 0, 1] }, elbow: [0.3, -1, -0.2],
      foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      hand: { at: [0.31, 1.52, 0.17], bar: [1, 0, 0], palm: [0, 0.57, -0.82] }, elbow: [0.3, -1, -0.2],
    },
    sway: { pelvis: { at: [0, -0.004, 0.006] }, chest: -1.5, neck: 1 },
    arc: { hand: [0.285, 1.215, -0.04] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.012, 0.022], pitch: -1 }, chest: -1, neck: 3, head: 3, shrug: 4, protract: 3 },
    time: { out: 1.3, back: 2.0 },
    view: { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: 1.7, height: 2.2 },
    equipment: [...dumbbell],
    steps: [
      "Stand tall with a dumbbell in each hand, arms straight at your sides and palms facing forward.",
      "Keep your elbows next to your sides and your upper arms still.",
      "Curl the dumbbells up until your forearms are close to your shoulders, and squeeze your biceps.",
      "Lower them under control until your arms are straight again. Don't cut the bottom short: that half of the curl matters most.",
      "Don't swing or lean back to get the weight up. If you have to, it's too heavy.",
    ],
  },
  "seed-triceps-pushdown": {
    rest: {
      pelvis: { at: [0, 1.0, -0.075], pitch: 7 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.17, 1.28, 0.385], bar: [-1, 0, 0], palm: [0, -0.96, 0.28], free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105, 0.05], turn: 8 }, knee: [0, 0, 1],
      other: { foot: { at: [0.13, 0.105, -0.17], turn: 14 } },
    },
    far: {
      pelvis: { at: [0, 0.98, -0.095], pitch: 14 }, chest: 4, neck: -9, head: -4,
      hand: { at: [0.17, 0.835, 0.12], bar: [-1, 0, 0], palm: [0, 0, -1] }, elbow: [0.3, -1, -0.3],
    },
    arc: { hand: [0.285, 1.2, 0.03] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.014, -0.012], pitch: 3 }, spine: 2, chest: 2, neck: -4, head: 2, shrug: 3 },
    time: { out: 1.2, back: 1.8 },
    view: { yaw: 58, tilt: 8, centre: [0, 1.15, 0.35], width: 1.9, height: 2.7 },
    equipment: [
      { shape: "tube", radius: 0.014, length: 0.5, on: "hands", colour: "steel" },
      { shape: "cable", radius: 0.006, from: [0, 2.24, 0.42], on: "hands", colour: "steel" },
      ...tower({ z: 0.85, height: 2.3, pulley: 2.24, reach: 0.38 }),
    ],
    steps: [
      "Stand close to a high cable, one foot a little ahead of the other and leaning forward slightly, and hold the bar with your palms down.",
      "Start with your forearms just above level.",
      "Keep your elbows next to your sides and pointing down. They shouldn't move forward or back.",
      "Push the bar down until your arms are completely straight, and squeeze your triceps.",
      "Let the bar rise under control to where you started, without your elbows drifting forward.",
      "Keep your shoulders down. Your body gives a little as you push, but only your forearms move the bar.",
    ],
  },
  "seed-dumbbell-lateral-raise": {
    rest: {
      pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.31, 0.87, 0.06], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, 0, -1],
      foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      pelvis: { at: [0, 1.01, -0.026], pitch: 3 }, chest: -3, neck: 1, shrug: 6,
      hand: { at: [0.912, 1.55, 0.13], bar: [-0.2, 0, 1], palm: [0, -1, 0] }, elbow: [0.2, 0.3, -1],
    },
    arc: { hand: [0.24, 1.55, -0.04] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.014, 0.016], pitch: -1 }, chest: -2, neck: 3, head: 2, shrug: 3 },
    time: { out: 1.3, back: 2.0 },
    view: { yaw: -30, tilt: 16, centre: [0, 1.05, 0.05], width: 2.4, height: 2.2 },
    equipment: [
      { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
      ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" }),
    ],
    steps: [
      "Stand tall with a dumbbell in each hand at your sides, palms facing in, and a slight bend in your elbows.",
      "Raise your arms out to the sides, a little in front of your body, leading with your elbows.",
      "Stop when your hands are about level with your shoulders. Your shoulders come up a little by themselves; don't shrug them any higher.",
      "Lower them under control, keeping the slight bend in your elbows.",
      "Use a weight you can control without swinging your body.",
    ],
  },
  "seed-pull-up": {
    rest: {
      pelvis: { at: [0, 1.207, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 14, protract: 0,
      hand: { at: [0.43, 2.45, -0.04], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.8, -0.4, 0.4],
      foot: { at: [0.07, 0.46, -0.3], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      pelvis: { at: [0, 1.805, -0.12], pitch: -10 }, spine: -3, chest: -5, neck: 8, head: 6, shrug: -6, protract: -4,
      foot: { at: [0.07, 1.135, -0.38], turn: 8 }, elbow: [0.4, -1, -0.1],
    },
    stance: "hanging",
    effort: { pelvis: { at: [0, 0, 0.02], pitch: -4 }, spine: -2, chest: -2, neck: 1, head: 3 },
    time: { out: 1.9, back: 2.0 },
    view: { yaw: 148, tilt: 6, centre: [0, 1.36, 0], width: 1.9, height: 3 },
    equipment: [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, 2.45, -0.04], colour: "steel" },
      { shape: "straps", colour: "strap" },
      ...both({ shape: "box", size: [0.07, 2.5, 0.07], at: [0.68, 1.25, -0.04], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.68, 0.02, -0.04], colour: "frame" }),
    ],
    steps: [
      "Hold the bar with your palms facing away, a little wider than your shoulders. Hang with your arms fully straight.",
      "Pull your shoulder blades down, then pull your elbows down towards your ribs.",
      "Keep going until your chin is over the bar. Don't kick or swing.",
      "Lower yourself under control until your arms are completely straight again.",
      "Lifting straps, as shown, are optional. Use them if your grip gives out before your back does.",
    ],
  },
  Pushups: {
    rest: {
      pelvis: { at: [0, 0.454, 0.026], pitch: 70 }, spine: 0, chest: 0, neck: -6, head: -4, shrug: 0, protract: 10, grip: 0,
      hand: { at: [0.4, 0.021, 0.485], bar: [-1, 0, 0], palm: [0, -1, 0] }, upright: -1, elbow: [0.6, 0.3, -1],
      foot: { at: [0.133, 0.242, -0.873], pitch: 60 }, knee: [0, -1, 0.2],
    },
    far: {
      pelvis: { at: [0, 0.274, 0.05], pitch: 85 }, protract: -4,
      elbow: [1, 0.3, -0.2],
    },
    arc: { pelvis: [0, 0.242, -0.873] },
    lowers: true,
    stance: "plank",
    effort: { spine: -3, chest: -2, neck: 4, head: 4 },
    time: { out: 1.8, back: 1.2 },
    view: { yaw: -75, tilt: 10, centre: [0, 0.45, -0.15], width: 2.7, height: 1.3 },
    equipment: [
      { shape: "box", size: [0.9, 0.02, 2.6], at: [0, 0.01, -0.15], colour: "pad" },
    ],
    steps: [
      "Put your hands on the floor a little wider than your shoulders, under them, and your toes on the floor behind you.",
      "Make a straight line from your head to your heels: tighten your buttocks and your middle, so your hips don't sag or rise.",
      "Lower your chest towards the floor, with your elbows at about 45 degrees from your body, not flared out.",
      "Stop when your chest is a fist's width from the floor, then push the floor away until your arms are straight.",
      "At the top, push a little further, so that your shoulder blades spread apart.",
    ],
  },
  Split_Squat_with_Dumbbells: {
    rest: {
      pelvis: { at: [0, 0.86, -0.08], pitch: 8 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 0,
      hand: { at: [0.33, 0.684, 0], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.5, -1, -0.3],
      foot: { at: [0.12, 0.105, 0.36], turn: 8 }, knee: [0.2, 0, 1],
      other: { foot: { at: [0.12, 0.66, -0.66], pitch: 65 }, knee: [0, -1, 0] },
    },
    far: {
      pelvis: { at: [0, 0.55, -0.05], pitch: 14 },
      hand: { at: [0.33, 0.364, 0.06], bar: [0, 0, 1], palm: [-1, 0, 0] },
    },
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0, 0.012], pitch: 5 }, spine: 2, neck: -4, head: -3 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.75, -0.1], width: 2.5, height: 2.0 },
    equipment: [
      { shape: "tube", radius: 0.016, length: 0.17, on: "hand", colour: "steel" },
      ...both({ shape: "tube", radius: 0.07, length: 0.085, at: [0.115, 0, 0], on: "hand", colour: "iron" }),
      { shape: "box", size: [0.3, 0.06, 0.9], at: [0, 0.42, -1.03], colour: "pad" },
      ...[-0.7, -1.36].flatMap((z) => [
        { shape: "box", size: [0.06, 0.4, 0.06], at: [0, 0.2, z], colour: "frame" },
        { shape: "box", size: [0.4, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
      ]),
    ],
    steps: [
      "Stand about one leg length in front of a low bench, with a dumbbell in each hand. Put the toes of one foot on the bench behind you.",
      "Keep your front foot flat, with your weight on its whole sole and your torso upright, leaning a little forward at most.",
      "Lower straight down until your front thigh is about level with the floor, with your front knee in line with your toes.",
      "Keep your front heel down. Your back knee goes towards the floor, but doesn't need to touch it.",
      "Push through the middle of your front foot to stand back up. Finish one side before you swap.",
    ],
  },
  "seed-romanian-deadlift": {
    rest: {
      pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.3, 0.86, 0.11], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.95, -0.29], pitch: 70 }, neck: -14, head: -8,
      spine: 2, hand: { at: [0.3, 0.445, 0.045], bar: [-1, 0, 0], palm: [0, 0, -1] },
    },
    via: [0, 0.065, 0],
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3, shrug: 2 },
    time: { out: 2.0, back: 1.6 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.95, 0], width: 1.9, height: 2.3 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.83, 0, 0], on: "hands", colour: "iron" }),
      { shape: "straps", colour: "strap" },
    ],
    strapsRecommended: true,
    steps: [
      "Stand with your feet about hip width apart, holding the bar in front of your thighs, just outside them, with your knees slightly bent.",
      "Keep your back flat and your shoulders down, and push your hips back as if closing a door behind you with them.",
      "Let the bar slide down your thighs and shins, staying close to your legs, until you feel a strong stretch in the back of your thighs. For most people that's between just below the knees and the middle of the shins.",
      "Keep your knees at the same slight bend. Don't squat down.",
      "Drive your hips forward and stand tall, squeezing your buttocks at the top.",
      "Lifting straps, as shown, are recommended here, because your grip usually gives out before your hamstrings do. You can do it without them.",
    ],
    warning: "Stop before your back rounds, even if the bar is still high. Start light.",
  },
  "Chin-Up": {
    rest: {
      pelvis: { at: [0, 1.207, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 14, protract: 0,
      hand: { at: [0.26, 2.45, 0.05], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, upright: 1, elbow: [0.8, -0.4, 0.4],
      foot: { at: [0.07, 0.46, -0.3], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      pelvis: { at: [0, 1.805, -0.06], pitch: -10 }, spine: -3, chest: -5, neck: 8, head: 6, shrug: -6, protract: -4,
      foot: { at: [0.07, 1.135, -0.38], turn: 8 }, elbow: [0.4, -1, 0.1],
    },
    stance: "hanging",
    effort: { pelvis: { at: [0, 0, 0.02], pitch: -4 }, spine: -2, chest: -2, neck: 1, head: 3 },
    time: { out: 1.9, back: 2.0 },
    view: { yaw: 148, tilt: 6, centre: [0, 1.36, 0], width: 1.9, height: 3 },
    equipment: [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, 2.45, 0.05], colour: "steel" },
      { shape: "straps", colour: "strap" },
      ...both({ shape: "box", size: [0.07, 2.5, 0.07], at: [0.68, 1.25, 0.05], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.68, 0.02, 0.05], colour: "frame" }),
    ],
    steps: [
      "Hold the bar with your palms facing you, about shoulder width apart. Hang with your arms fully straight.",
      "Underhand is shown because it is the usual chin-up grip. Studies find little difference in which muscles work with palms facing you or away, so use whichever feels better on your shoulders and elbows.",
      "Pull your shoulder blades down, then pull your elbows down and slightly forward towards your ribs.",
      "Keep going until your chin is over the bar. Don't kick or swing.",
      "Lower yourself under control until your arms are completely straight again.",
      "Lifting straps, as shown, are optional. Use them if your grip gives out before your back does.",
    ],
  },
  Hammer_Curls: {
    rest: {
      pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.33, 0.85, -0.01], bar: [0, 0, 1], palm: [-1, 0, 0] }, elbow: [0.3, -1, -0.2],
      foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      hand: { at: [0.31, 1.52, 0.17], bar: [0, 0.57, -0.82], palm: [-1, 0, 0] }, elbow: [0.3, -1, -0.2],
    },
    sway: { pelvis: { at: [0, -0.004, 0.006] }, chest: -1.5, neck: 1 },
    arc: { hand: [0.285, 1.215, -0.04] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.012, 0.022], pitch: -1 }, chest: -1, neck: 3, head: 3, shrug: 4, protract: 3 },
    time: { out: 1.3, back: 2.0 },
    view: { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: 1.7, height: 2.2 },
    equipment: [...dumbbell],
    steps: [
      "Stand tall with a dumbbell in each hand, arms straight at your sides and palms facing each other, as if holding a hammer.",
      "Keep your elbows next to your sides and your upper arms still.",
      "Curl the dumbbells up until your forearms are close to your shoulders, keeping your palms facing each other all the way.",
      "Lower them under control until your arms are straight again.",
      "Don't swing or lean back to get the weight up. If you have to, it's too heavy.",
    ],
  },
  Barbell_Curl: {
    rest: {
      pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.26, 0.875, 0.12], bar: [1, 0, 0], palm: [0, 0, 1] }, elbow: [0.3, -1, -0.2],
      foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      hand: { at: [0.26, 1.52, 0.18], bar: [1, 0, 0], palm: [0, 0.57, -0.82] }, elbow: [0.3, -1, -0.2],
    },
    sway: { pelvis: { at: [0, -0.004, 0.006] }, chest: -1.5, neck: 1 },
    arc: { hand: [0.25, 1.215, -0.02] },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, -0.012, 0.022], pitch: -1 }, chest: -1, neck: 3, head: 3, shrug: 4, protract: 3 },
    time: { out: 1.3, back: 2.0 },
    view: { yaw: -35, tilt: 8, centre: [0, 1.0, 0.05], width: 1.7, height: 2.2 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.1, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.14, length: 0.05, at: [0.78, 0, 0], on: "hands", colour: "iron" }),
    ],
    steps: [
      "Stand tall holding a barbell with your palms facing forward, about shoulder width apart, arms straight in front of your thighs.",
      "Keep your elbows next to your sides and your upper arms still.",
      "Curl the bar up until your forearms are close to your shoulders, and squeeze your biceps.",
      "Lower it under control until your arms are straight again. Don't cut the bottom short.",
      "Don't swing or lean back to get the weight up. If you have to, it's too heavy.",
    ],
  },
  "Close-Grip_Barbell_Bench_Press": {
    rest: {
      pelvis: { at: [0, 0.625, 0], pitch: -90 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.25, 1.2, -0.5], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.23, 0.105, 0.4], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: {
      protract: -16,
      hand: { at: [0.25, 0.788, -0.30], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [1, -1, 0.3],
    },
    via: [0, 0.05, 0.08],
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 16, centre: [0, 0.62, -0.12], width: 2.4, height: 1.9 },
    equipment: [
      { shape: "tube", radius: 0.015, length: 2.2, on: "hands", colour: "steel" },
      ...both({ shape: "tube", radius: 0.22, length: 0.05, at: [0.8, 0, 0], on: "hands", colour: "iron" }),
      ...both({ shape: "tube", radius: 0.17, length: 0.04, at: [0.85, 0, 0], on: "hands", colour: "iron" }),
      { shape: "box", size: [0.3, 0.07, 1.22], at: [0, 0.463, -0.4], colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 1.1], at: [0, 0.4, -0.4], colour: "frame" },
      ...[0.08, -0.88].flatMap((z) => [
        { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.2, z], colour: "frame" },
        { shape: "box", size: [0.46, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" },
      ]),
      ...both({ shape: "box", size: [0.06, 1.3, 0.06], at: [0.55, 0.65, -1.0], colour: "frame" }),
      ...both({ shape: "box", size: [0.06, 0.06, 0.2], at: [0.55, 1.3, -0.93], colour: "frame" }),
    ],
    steps: [
      "Lie on a flat bench with your eyes under the bar and your feet flat on the floor. Hold the bar with your hands about shoulder width apart, which is narrower than a normal bench press.",
      "Pull your shoulder blades back and down, and keep them there for the whole set. Unrack the bar over your shoulders.",
      "Lower the bar slowly to the lower part of your chest, keeping your elbows closer to your body than in a normal bench press.",
      "Keep your forearms upright, so that the bar stays over your elbows. Touch your chest lightly, without bouncing.",
      "Press the bar up until your arms are straight, with your feet and shoulder blades staying put.",
    ],
    warning: "Use a spotter, or safety bars just below chest height. Keep your thumbs around the bar.",
  },
  "seed-incline-dumbbell-press": {
    rest: {
      pelvis: { at: [0, 0.63, -0.05], pitch: -60 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.215, 1.495, -0.487], bar: [-1, 0, 0.12], palm: [0.12, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.23, 0.105, 0.36], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: {
      protract: -16,
      hand: { at: [0.465, 1.04, -0.385], bar: [-1, 0.05, 0.4], palm: [0.4, 0, 1] }, elbow: [0, -0.3, 1],
    },
    via: [0.05, 0, 0],
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 12, centre: [0, 0.78, -0.12], width: 1.9, height: 2.0 },
    equipment: [...dumbbell, ...inclineBench(30)],
    steps: [
      "Set the bench to about 30 degrees. Lie back with your feet flat on the floor and hold the dumbbells over your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set.",
      "Lower the dumbbells slowly until they are level with your upper chest and you feel a stretch across it. Keep your elbows at about 45 to 60 degrees from your body.",
      "Keep your forearms upright, so that each dumbbell stays over its elbow.",
      "Press straight up and slightly in until your arms are straight, without knocking the dumbbells together.",
      "Don't set the bench much steeper than 30 degrees: from about 45 degrees your shoulders do more of the work and your chest less.",
    ],
  },
  "Barbell_Incline_Bench_Press_-_Medium_Grip": {
    rest: {
      pelvis: { at: [0, 0.63, -0.05], pitch: -60 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.435, 1.457, -0.487], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.23, 0.105, 0.36], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: {
      protract: -16,
      hand: { at: [0.435, 1.004, -0.405], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0, -0.3, 1],
    },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 12, centre: [0, 0.78, -0.12], width: 2.4, height: 2.1 },
    equipment: [
      ...longBar, ...inclineBench(30),
      ...both({ shape: "box", size: [0.06, 1.5, 0.06], at: [0.55, 0.75, -0.86], colour: "frame" }),
      ...both({ shape: "box", size: [0.06, 0.06, 0.2], at: [0.55, 1.42, -0.79], colour: "frame" }),
      { shape: "box", size: [1.16, 0.05, 0.07], at: [0, 0.025, -0.86], colour: "frame" },
    ],
    steps: [
      "Set the bench to about 30 degrees. Lie back with your feet flat on the floor and hold the bar a little wider than your shoulders, no more than one and a half times their width.",
      "Pull your shoulder blades back and down, and keep them there for the whole set. Unrack the bar over your shoulders.",
      "Lower the bar slowly to your upper chest, a few centimeters below your collarbones, with your elbows at about 45 to 60 degrees from your body.",
      "Keep your forearms upright, so that the bar stays over your elbows. Touch your chest lightly, without bouncing.",
      "Press the bar up and slightly back until your arms are straight and the bar is over your shoulders again.",
      "Don't set the bench much steeper than 30 degrees: from about 45 degrees your shoulders do more of the work and your chest less.",
    ],
    warning: "Use a spotter, or safety bars just below chest height. Keep your thumbs around the bar.",
  },
  Smith_Machine_Incline_Bench_Press: {
    rest: {
      pelvis: { at: [0, 0.63, -0.05], pitch: -60 }, spine: -5, chest: -5, neck: 10, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.435, 1.447, -0.405], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, upright: 1, elbow: [0.9, -0.25, 0.45],
      foot: { at: [0.23, 0.105, 0.36], turn: 14 }, knee: [0.25, 1, 0.3],
    },
    far: {
      protract: -16,
      hand: { at: [0.435, 1.004, -0.405], bar: [-1, 0, 0], palm: [0, 0, 1] }, elbow: [0, -0.3, 1],
    },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -52, tilt: 12, centre: [0, 0.98, -0.2], width: 2.4, height: 2.6 },
    equipment: [...longBar, ...inclineBench(30), ...smithRails(-0.405)],
    steps: [
      "Set the bench to about 30 degrees and place it so that the bar comes down on your upper chest, a few centimeters below your collarbones. Try this with the empty bar first, because the rails don't let you correct it later.",
      "Set the safety stops just below chest height. Lie back with your feet flat on the floor, and hold the bar a little wider than your shoulders.",
      "Pull your shoulder blades back and down, and keep them there for the whole set. Turn the bar to unhook it.",
      "Lower the bar slowly to your upper chest, with your elbows at about 45 to 60 degrees from your body and under the bar. Touch lightly, without bouncing.",
      "Press up until your arms are straight, with your feet and shoulder blades staying put. Turn the bar back onto its hooks when you are done.",
    ],
  },
  Leverage_Incline_Chest_Press: {
    rest: {
      pelvis: { at: [0, 0.63, -0.05], pitch: -35 }, spine: -4, chest: -4, neck: 6, head: 4, shrug: -4, protract: -8,
      hand: { at: [0.4, 1.49, 0.053], bar: [-1, 0, 0], palm: [0, -0.45, 0.89], free: true }, elbow: [0.9, -0.6, 0],
      foot: { at: [0.21, 0.105, 0.38], turn: 14 }, knee: [0.2, 1, 0.3],
    },
    far: {
      protract: -16,
      hand: { at: [0.4, 1.08, -0.16], bar: [-1, 0, 0], palm: [0, -0.45, 0.89] }, elbow: [0.9, -0.9, 0],
    },
    arc: { hand: [0.4, 1.75, -0.95] },
    lowers: true,
    stance: "lying",
    effort: { chest: -1.5, neck: 1, head: 2, shrug: 4 },
    time: { out: 1.9, back: 1.2 },
    view: { yaw: -58, tilt: 10, centre: [0, 0.92, -0.25], width: 2.3, height: 2.3 },
    equipment: [
      ...levers({ pivot: [1.75, -0.95], hand: [0.4, 1.49, 0.053], grip: "level", plates: [-0.1, 0.4] }),
      { shape: "box", size: [0.34, 0.07, 0.36], at: [0, 0.463, 0.05], colour: "pad" },
      { shape: "box", size: [0.3, 0.07, 0.94], at: [0, 0.87, -0.47], pitch: 55, colour: "pad" },
      { shape: "box", size: [0.07, 0.42, 0.07], at: [0, 0.22, 0.05], colour: "frame" },
      { shape: "box", size: [0.07, 0.05, 1.15], at: [0, 0.025, -0.43], colour: "frame" },
      { shape: "tube", radius: 0.03, ends: [[0, 0.95, -0.6], [0, 0.95, -0.95]], colour: "frame" },
      { shape: "box", size: [0.07, 1.75, 0.07], at: [0, 0.875, -0.98], colour: "frame" },
      { shape: "box", size: [1.0, 0.07, 0.07], at: [0, 1.75, -0.98], colour: "frame" },
      { shape: "box", size: [0.9, 0.05, 0.08], at: [0, 0.025, -0.98], colour: "frame" },
      { shape: "box", size: [0.5, 0.05, 0.08], at: [0, 0.025, 0.12], colour: "frame" },
    ],
    steps: [
      "Set the seat so that the handles are level with your upper chest. Sit with your back against the pad and your feet flat on the floor.",
      "Pull your shoulder blades back and down against the pad, and keep them there for the whole set.",
      "Press the handles up and forward until your arms are straight, without letting your shoulders roll forward.",
      "Let them come back slowly until they are beside your upper chest and you feel a stretch across it.",
      "Keep your elbows a little below your hands, at about 45 to 60 degrees from your body, and your wrists straight.",
      "Machines differ a little in the angle of the seat and the handles. Follow the path that yours gives you.",
    ],
  },
  "apogee-dumbbell-romanian-deadlift": {
    rest: {
      pelvis: { at: [0, 1.015, -0.04], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
      hand: { at: [0.27, 0.86, 0.1], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.3, -1, -0.3],
      foot: { at: [0.12, 0.105, -0.05], turn: 8 }, knee: [0, 0, 1],
    },
    far: {
      pelvis: { at: [0, 0.95, -0.29], pitch: 70 }, neck: -14, head: -8,
      spine: 2, hand: { at: [0.27, 0.445, 0.045], bar: [0, 0, 1], palm: [-1, 0, 0] },
    },
    via: [0, 0.065, 0],
    lowers: true,
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0.012], pitch: 3 }, spine: 2, chest: 3, neck: -5, head: -3, shrug: 2 },
    time: { out: 2.0, back: 1.6 },
    view: { yaw: -112, tilt: 8, centre: [0, 0.95, 0], width: 1.9, height: 2.3 },
    equipment: [
      ...dumbbell,
      { shape: "straps", colour: "strap" },
    ],
    strapsRecommended: true,
    steps: [
      "Stand with your feet about hip width apart, a dumbbell in each hand in front of your thighs, with your knees slightly bent.",
      "Keep your back flat and your shoulders down, and push your hips back as if closing a door behind you with them.",
      "Let the dumbbells slide down your thighs and shins, staying close to your legs, until you feel a strong stretch in the back of your thighs. For most people that's between just below the knees and the middle of the shins.",
      "Keep your knees at the same slight bend. Don't squat down.",
      "Drive your hips forward and stand tall, squeezing your buttocks at the top.",
      "Lifting straps, as shown, are recommended here, because your grip usually gives out before your hamstrings do. You can do it without them.",
    ],
    warning: "Stop before your back rounds, even if the dumbbells are still high. Start light.",
  },
  Seated_Cable_Rows: {
    rest: {
      pelvis: { at: [0, 0.52, -0.25], pitch: 8 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 2, protract: 10,
      hand: { at: [0.075, 0.9, 0.503], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [1, -0.5, 0],
      foot: { at: [0.13, 0.25, 0.57], pitch: -75, turn: 4 }, knee: [0, 1, 0.3],
    },
    far: {
      pelvis: { pitch: 0 }, chest: -2, neck: -2, protract: -12, shrug: -4,
      hand: { at: [0.1, 0.8, -0.08], bar: [0, 1, 0], palm: [-1, 0, 0] }, elbow: [1, 0, -1],
    },
    stance: "seated",
    effort: { pelvis: { at: [0, 0.004, 0], pitch: -1 }, chest: -1, neck: 3, head: 2 },
    time: { out: 1.2, back: 2.0 },
    view: { yaw: -122, tilt: 10, centre: [0, 0.72, 0.6], width: 2.6, height: 1.9 },
    equipment: [
      { shape: "tube", radius: 0.013, length: 0.13, on: "hand", colour: "steel" },
      { shape: "tube", radius: 0.012, length: 0.15, at: [0, 0.07, 0], on: "hands", colour: "steel" },
      { shape: "straps", colour: "strap" },
      { shape: "cable", radius: 0.006, from: [0, 0.8, 1.35], on: "hands", colour: "steel" },
      ...tower({ z: 1.6, height: 1.5, pulley: 0.8, reach: 0.25 }),
      { shape: "box", size: [0.34, 0.07, 0.42], at: [0, 0.385, -0.27], colour: "pad" },
      { shape: "box", size: [0.08, 0.33, 0.08], at: [0, 0.19, -0.27], colour: "frame" },
      { shape: "box", size: [0.4, 0.05, 0.08], at: [0, 0.025, -0.27], colour: "frame" },
      { shape: "box", size: [0.08, 0.05, 1.85], at: [0, 0.025, 0.65], colour: "frame" },
      { shape: "box", size: [0.5, 0.32, 0.04], at: [0, 0.33, 0.7], colour: "frame" },
      { shape: "box", size: [0.07, 0.2, 0.05], at: [0, 0.12, 0.71], colour: "frame" },
    ],
    steps: [
      "Sit with your feet on the plate and your knees slightly bent, holding the handle with your arms straight in front of you.",
      "Start with your shoulder blades spread and your chest tall. A slight lean forward at the stretch is fine.",
      "Pull the handle to your lower ribs, moving your elbows past your body and squeezing your shoulder blades together.",
      "Your torso comes upright with the pull and stops there. Don't lean back or swing: your back should do the work.",
      "Let your arms straighten slowly until you feel the stretch in your back, then repeat.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
    strapsRecommended: true,
  },
  "seed-barbell-row": {
    rest: {
      pelvis: { at: [0, 0.9, -0.36], pitch: 70 }, spine: 2, chest: -4, neck: -12, head: -6, shrug: 0, protract: 8,
      hand: { at: [0.41, 0.387, 0.09], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, upright: -1, elbow: [1, 0.6, -0.5],
      foot: { at: [0.14, 0.105, -0.05], turn: 12 }, knee: [0.15, 0, 1],
    },
    far: {
      chest: -6, protract: -12, shrug: -3,
      hand: { at: [0.41, 0.84, -0.01], bar: [-1, 0, 0], palm: [0, 0, -1] },
    },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.006, 0.004], pitch: -3 }, chest: -1, neck: 2, head: 2 },
    time: { out: 1.4, back: 1.8 },
    view: { yaw: -118, tilt: 10, centre: [0, 0.75, -0.05], width: 2.3, height: 2.0 },
    equipment: [...longBar, { shape: "straps", colour: "strap" }],
    strapsRecommended: true,
    steps: [
      "Stand with your feet about hip width apart and hold the bar a little wider than your shoulders, palms facing you.",
      "Bend your knees slightly and push your hips back until your upper body is only a little above level with the floor. Let the bar hang under your shoulders, with your back flat.",
      "Pull the bar to the lower part of your chest, with your elbows going up and back, at about 60 to 70 degrees from your body.",
      "Squeeze your shoulder blades together at the top. Your upper body may come up a few degrees with the pull, but don't swing the weight up with it.",
      "Lower the bar under control until your arms are straight, and let your shoulder blades spread apart.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
    warning: "Stop before your back rounds. This row loads your lower back more than rows with a chest pad do, so start light.",
  },
  Smith_Machine_Bent_Over_Row: {
    rest: {
      pelvis: { at: [0, 0.9, -0.36], pitch: 66 }, spine: 2, chest: -4, neck: -11, head: -6, shrug: 0, protract: 8,
      hand: { at: [0.4, 0.428, 0.02], bar: [-1, 0, 0], palm: [0, 0, -1], free: true }, upright: -1, elbow: [0.7, 0.7, -0.7],
      foot: { at: [0.14, 0.105, -0.1], turn: 12 }, knee: [0.15, 0, 1],
    },
    far: {
      chest: -6, protract: -12, shrug: -3,
      hand: { at: [0.4, 0.875, 0.02], bar: [-1, 0, 0], palm: [0, 0, -1] },
    },
    stance: "standing",
    effort: { pelvis: { at: [0, 0.003, 0.002], pitch: -1.5 }, chest: -1, neck: 2, head: 2 },
    time: { out: 1.4, back: 1.8 },
    view: { yaw: -132, tilt: 10, centre: [0, 1.05, -0.05], width: 2.5, height: 2.6 },
    equipment: [...longBar, ...smithRails(0.02, 0.12), { shape: "straps", colour: "strap" }],
    strapsRecommended: true,
    steps: [
      "Stand with your feet about hip width apart and the bar over the middle of your feet. Hold it just outside your shoulders, palms facing you.",
      "Bend your knees slightly and push your hips back until your upper body is only a little above level with the floor. Keep your back flat.",
      "Turn the bar to unhook it and let it hang with your arms straight.",
      "Pull the bar straight up to the lower part of your chest, with your elbows going up and back. Stand so that the rails bring it there.",
      "Squeeze your shoulder blades together at the top. Your upper body may come up a few degrees with the pull, but don't swing the weight up with it.",
      "Lower the bar under control until your arms are straight, and let your shoulder blades spread apart.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
    warning: "Stop before your back rounds. Your lower back still holds you up here, so start light.",
  },
  "Bent_Over_Two-Arm_Long_Bar_Row": {
    rest: {
      pelvis: { at: [0, 0.86, -0.32], pitch: 55 }, spine: 2, chest: -3, neck: -10, head: -5, shrug: 0, protract: 8,
      hand: { at: [0.075, 0.46, 0.131], bar: [0, 0.24, 0.97], palm: [-1, 0, 0], free: true }, elbow: [0.75, 1, -0.4],
      foot: { at: [0.27, 0.105, -0.06], turn: 18 }, knee: [0.35, 0, 1],
    },
    far: {
      chest: -5, protract: -12, shrug: -3,
      hand: { at: [0.075, 0.865, -0.024], bar: [0, 0.47, 0.88], palm: [-1, 0, 0] }, elbow: [0.65, 1, -0.6],
    },
    arc: { hand: [0.075, 0.03, -1.6] },
    stance: "standing",
    effort: { pelvis: { at: [0, 0.005, 0.003], pitch: -2 }, chest: -1, neck: 2, head: 2 },
    time: { out: 1.4, back: 1.8 },
    view: { yaw: -112, tilt: 10, centre: [0, 0.68, -0.4], width: 3.1, height: 2.0 },
    equipment: [...landmine, { shape: "straps", colour: "strap" }],
    strapsRecommended: true,
    steps: [
      "Put one end of the bar in a landmine holder or a corner, and load the other end. Stand over the bar with your back to the fixed end, and hook a close-grip handle under it, just behind the plates.",
      "Bend your knees slightly and push your hips back until your upper body leans forward about 45 degrees or a little more. Keep your back flat.",
      "Let your arms hang straight, so that your shoulder blades spread apart.",
      "Pull the handle to the top of your stomach, with your elbows close to your body and going back behind you.",
      "Squeeze your shoulder blades together, then lower the bar under control until your arms are straight. Your upper body may come up a few degrees with the pull, but don't swing the weight up with it.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
    warning: "Stop before your back rounds. Use smaller plates, so that they don't hit your chest before the handle gets there.",
  },
  "One-Arm_Dumbbell_Row": {
    rest: {
      pelvis: { at: [0, 0.985, -0.33], pitch: 84 }, spine: 0, chest: -2, neck: -18, head: -8, shrug: 2, protract: 12,
      hand: { at: [0.27, 0.315, 0.18], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, upright: -1, elbow: [0.4, 0.6, -1],
      foot: { at: [0.2, 0.105, -0.36], turn: 10 }, knee: [0.1, 0, 1],
      other: {
        upright: undefined, hand: { at: [0.2, 0.449, 0.27], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [0.6, 0, -1], protract: 0, grip: 0,
        foot: { at: [0.13, 0.515, -0.78], pitch: 78 }, knee: [0, -1, 0.4],
      },
    },
    far: {
      protract: -12, shrug: -4,
      hand: { at: [0.27, 0.8, -0.11], bar: [0, 0, 1], palm: [-1, 0, 0] },
    },
    stance: "standing", rides: true,
    effort: { pelvis: { at: [0, 0.004, 0], pitch: -1.5 }, chest: -1, neck: 2, head: 2, shrug: 1 },
    time: { out: 1.4, back: 1.9 },
    view: { yaw: -70, tilt: 12, centre: [0, 0.7, -0.15], width: 2.1, height: 1.9 },
    equipment: [
      ...dumbbell.map((part) => ({ ...part, only: "l" })),
      { shape: "straps", colour: "strap", only: "l" },
      { shape: "box", size: [0.3, 0.07, 1.2], at: [-0.17, 0.413, -0.14], colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 1.08], at: [-0.17, 0.35, -0.14], colour: "frame" },
      ...[0.3, -0.58].flatMap((z) => [
        { shape: "box", size: [0.06, 0.33, 0.06], at: [-0.17, 0.175, z], colour: "frame" },
        { shape: "box", size: [0.4, 0.04, 0.07], at: [-0.17, 0.02, z], colour: "frame" },
      ]),
    ],
    strapsRecommended: true,
    steps: [
      "Put one hand and the knee on the same side on a flat bench, with your other foot flat on the floor beside it. Standing with both feet on the floor and one hand on the bench works just as well.",
      "Keep your back flat, with your shoulders only a little higher than your hips.",
      "Let the dumbbell hang straight down with your palm facing in, until you feel a stretch along your side.",
      "Pull your elbow up and back towards your hip, close to your body, until the dumbbell is beside your lower ribs.",
      "Your ribs may turn a few degrees with the arm, but don't twist your body to get the weight up. Your hips stay level.",
      "Lower the dumbbell under control until your arm is straight. Finish one side before you swap.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
  },
  Dumbbell_Incline_Row: {
    rest: {
      pelvis: { at: [0, 0.85, -0.2], pitch: 55 }, spine: 0, chest: -3, neck: -12, head: -6, shrug: 2, protract: 12,
      hand: { at: [0.27, 0.437, 0.218], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.3, 0.5, -1],
      foot: { at: [0.3, 0.195, -0.72], turn: 8, pitch: 40 }, knee: [0.2, -0.3, 1],
    },
    far: {
      protract: -12, shrug: -4,
      hand: { at: [0.28, 0.865, -0.02], bar: [0, 0, 1], palm: [-1, 0, 0] },
    },
    stance: "supported", rides: true,
    effort: { chest: -1.5, neck: -1, head: 2, shrug: 1 },
    time: { out: 1.4, back: 1.9 },
    view: { yaw: -112, tilt: 12, centre: [0, 0.75, -0.12], width: 2.1, height: 2.0 },
    equipment: [
      ...dumbbell,
      { shape: "straps", colour: "strap" },
      { shape: "box", size: [0.26, 0.07, 0.92], at: [0, 0.75, 0.05], pitch: -37, colour: "pad" },
      { shape: "box", size: [0.07, 0.05, 0.84], at: [0, 0.7, 0.09], pitch: -37, colour: "frame" },
      { shape: "box", size: [0.24, 0.07, 0.26], at: [0, 0.44, -0.46], colour: "pad" },
      { shape: "tube", radius: 0.025, ends: [[0, 0.05, 0.36], [0, 0.78, 0.25]], colour: "frame" },
      { shape: "box", size: [0.06, 0.38, 0.06], at: [0, 0.21, -0.42], colour: "frame" },
      { shape: "box", size: [0.07, 0.05, 0.85], at: [0, 0.045, -0.03], colour: "frame" },
      ...[0.36, -0.42].map((z) => ({ shape: "box", size: [0.4, 0.04, 0.07], at: [0, 0.02, z], colour: "frame" })),
    ],
    strapsRecommended: true,
    steps: [
      "Set a bench to about 35 to 45 degrees and lie face down on it, with your chest near the top edge and your toes on the floor.",
      "Let the dumbbells hang straight down with your palms facing each other, and let your shoulder blades spread apart.",
      "Pull your elbows up and back, close to your body, until the dumbbells are beside your lower ribs.",
      "Squeeze your shoulder blades together at the top. Keep your chest on the pad, so that only your arms and shoulder blades move.",
      "Lower the dumbbells under control until your arms are straight.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
  },
  Inverted_Row: {
    rest: {
      pelvis: { at: [0, 0.233, -0.001], pitch: -81 }, spine: 0, chest: 0, neck: 4, head: 2, shrug: 2, protract: 8,
      hand: { at: [0.38, 0.913, -0.168], bar: [-1, 0, 0], palm: [0, 0, 1], free: true }, elbow: [1, -0.9, 0.3],
      foot: { at: [0.09, 0.077, 0.9], pitch: -70, turn: 4 }, knee: [0, 1, 0.1],
    },
    far: {
      pelvis: { at: [0, 0.54, 0.107], pitch: -60.4 }, chest: -2, protract: -12, shrug: -4,
    },
    arc: { pelvis: [0, 0.077, 0.9] },
    stance: "plank",
    effort: { spine: -1, chest: -2, neck: 2, head: 3 },
    time: { out: 1.4, back: 1.9 },
    view: { yaw: -62, tilt: 10, centre: [0, 0.5, 0], width: 2.6, height: 1.7 },
    equipment: [
      { shape: "tube", radius: 0.017, length: 1.3, at: [0, 0.913, -0.168], colour: "steel" },
      { shape: "straps", colour: "strap" },
      ...both({ shape: "box", size: [0.07, 1.3, 0.07], at: [0.66, 0.65, -0.168], colour: "frame" }),
      ...both({ shape: "box", size: [0.1, 0.04, 0.8], at: [0.66, 0.02, -0.168], colour: "frame" }),
    ],
    strapsRecommended: true,
    steps: [
      "Set a bar at about waist height in a rack. Lie under it with your chest below the bar, and hold it a little wider than your shoulders, palms facing your feet.",
      "Put your heels on the floor with your legs straight, and tighten your buttocks and middle, so that your body is one straight line from head to heels.",
      "Start with your arms straight. Pull your chest up to the bar, with your elbows at about 45 to 60 degrees from your body.",
      "Squeeze your shoulder blades together at the top. Don't let your hips sag or push up.",
      "Lower yourself under control until your arms are straight again.",
      "To make it easier, set the bar higher or bend your knees with your feet flat.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
  },
  Leverage_Iso_Row: {
    rest: {
      ...ROW_SEAT, protract: 12, shrug: 2,
      hand: { at: [0.26, 0.9, 0.72], bar: [0, 0.919, 0.394], palm: [-1, 0, 0], free: true }, elbow: [0.5, -0.8, -0.5],
    },
    far: {
      chest: -2, protract: -12, shrug: -4,
      hand: { at: [0.26, 0.93, 0.16], bar: [0, 0.956, -0.293], palm: [-1, 0, 0] }, elbow: [0.4, -0.5, -1],
    },
    arc: { hand: [0.26, 0.15, 0.399] },
    stance: "seated",
    effort: { pelvis: { at: [0, 0.003, 0], pitch: 0 }, chest: -1, neck: 2, head: 2 },
    time: { out: 1.4, back: 2.0 },
    view: { yaw: -118, tilt: 12, centre: [0, 0.75, 0.25], width: 2.2, height: 1.9 },
    equipment: [
      ...levers({ pivot: [0.15, 0.399], hand: [0.26, 0.9, 0.72], grip: "upright", plates: [0.12, 0.42] }),
      ...isoRowFrame({ pivot: [0.15, 0.399], side: 0.4 }),
      { shape: "straps", colour: "strap" },
    ],
    strapsRecommended: true,
    steps: [
      "Set the seat so that the handles are level with the bottom of your chest, and the chest pad so that you can just reach them with straight arms.",
      "Sit tall with your chest on the pad and your feet flat on the floor. Hold the upright handles, palms facing each other.",
      "Pull your elbows straight back, close to your body, until your hands are beside your ribs.",
      "Squeeze your shoulder blades together, and keep your chest on the pad.",
      "Let the handles go forward slowly until your arms are straight and your shoulder blades spread apart.",
      "The two sides move separately, so you can also do one arm at a time.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
  },
  "apogee-iso-lateral-low-row-vertical-grip": { // laid out as in photos of the Hammer Strength machine: it hangs from a frame in front
    rest: {
      ...ROW_SEAT, protract: 12, shrug: 0,
      hand: { at: [0.27, 0.72, 0.6], bar: [0, 1, 0], palm: [-1, 0, 0], free: true }, elbow: [0.5, -0.8, -0.5],
    },
    far: {
      chest: -2, protract: -12, shrug: -6,
      hand: { at: [0.27, 0.897, 0.18], bar: [0, 0.909, 0.416], palm: [-1, 0, 0] }, elbow: [0.3, -0.2, -1],
    },
    arc: { hand: [0.27, 1.78, 0.8] },
    stance: "seated",
    effort: { pelvis: { at: [0, 0.003, 0], pitch: 0 }, chest: -1, neck: 2, head: 2 },
    time: { out: 1.4, back: 2.0 },
    view: { yaw: -118, tilt: 10, centre: [0, 0.98, 0.35], width: 2.4, height: 2.35 },
    equipment: [
      ...levers({ pivot: [1.78, 0.8], hand: [0.27, 0.72, 0.6], grip: "below", plates: [-0.12, -0.48] }),
      ...lowRowFrame({ pivot: [1.78, 0.8] }),
      { shape: "straps", colour: "strap" },
    ],
    strapsRecommended: true,
    steps: [
      "Set the seat so that the handles are just above the height of your hips, and the chest pad so that you can just reach them with straight arms.",
      "Sit tall with your chest on the pad and your feet flat on the floor. Hold the upright handles, palms facing each other.",
      "Pull your elbows back past your sides, close to your body, until your hands are beside your lower ribs.",
      "Keep your shoulders down and your chest on the pad.",
      "Let the handles go forward slowly until your arms are straight and you feel a stretch along your sides.",
      "The two sides move separately, so you can also do one arm at a time.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
  },
  "apogee-machine-row-horizontal-grip": {
    rest: {
      ...ROW_SEAT, protract: 12, shrug: 2,
      hand: { at: [0.44, 0.985, 0.7], bar: [-1, 0, 0], palm: [0, -1, 0], free: true }, elbow: [1, -0.3, 0],
    },
    far: {
      chest: -2, protract: -14, shrug: -2,
      hand: { at: [0.44, 1.01, 0.2], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, -0.5, -0.6],
    },
    arc: { hand: [0.44, 0.2, 0.41] },
    stance: "seated",
    effort: { pelvis: { at: [0, 0.003, 0], pitch: 0 }, chest: -1, neck: 2, head: 2 },
    time: { out: 1.4, back: 2.0 },
    view: { yaw: -112, tilt: 14, centre: [0, 0.8, 0.45], width: 2.8, height: 2.1 },
    equipment: [
      ...levers({ pivot: [0.2, 0.41], hand: [0.44, 0.985, 0.7], grip: "level", plates: null }),
      ...selectRowFrame({ pivot: [0.2, 0.41], side: 0.61 }),
      { shape: "straps", colour: "strap" },
    ],
    strapsRecommended: true,
    steps: [
      "Set the seat so that the handles are level with your chest, and the chest pad so that you can just reach them with straight arms.",
      "Sit tall with your chest on the pad and your feet flat on the floor. Hold the level handles with your palms facing down.",
      "Pull your elbows out and back, at about 60 to 70 degrees from your body, until your hands are beside your chest.",
      "Squeeze your shoulder blades together, and keep your chest on the pad. The wider elbows put more of the work on your upper back.",
      "Let the handles go forward slowly until your arms are straight and your shoulder blades spread apart.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
  },
  Leverage_High_Row: { // laid out as in a photo of the Hammer Strength machine: the frame and the pivots are behind the body
    rest: {
      ...ROW_SEAT, protract: 8, shrug: 16,
      hand: { at: [0.34, 1.655, 0.53], bar: HANGING, palm: [0, -0.7, 0.7], free: true }, elbow: [0.1, -1, 0],
    },
    far: {
      chest: -2, neck: 0, protract: -10, shrug: -6,
      hand: { at: [0.34, 1.0, 0.2], bar: [-0.82, 0.4, 0.4], palm: [0, -0.7, 0.7] }, elbow: [0.05, -1, -0.4],
    },
    arc: { hand: [0.34, 1.713, -0.4] },
    stance: "seated",
    effort: { pelvis: { at: [0, 0.004, 0], pitch: 0 }, chest: -1, neck: -1, head: 3, shrug: -2 },
    time: { out: 1.4, back: 2.0 },
    view: { yaw: -112, tilt: 10, centre: [0, 0.98, -0.1], width: 2.5, height: 2.35 },
    equipment: [
      ...levers({ pivot: [1.713, -0.4], hand: [0.34, 1.655, 0.53], grip: "hanging", plates: [-0.45, -0.25] }),
      ...highRowFrame({ pivot: [1.713, -0.4] }),
      { shape: "straps", colour: "strap" },
    ],
    strapsRecommended: true,
    steps: [
      "Sit facing the chest pad, with the weights behind you. Set the seat so that your feet are flat on the floor, and the pads so that your thighs are held down.",
      "Hold the handles above and in front of you with your arms straight, palms facing away. The handles often slope a little, so let your wrists follow them.",
      "Pull your elbows down and back towards your sides until your hands are beside your chest.",
      "Keep your chest on the pad and your shoulders down, away from your ears.",
      "Let the handles rise slowly until your arms are straight and you feel the stretch along your sides.",
      "Lifting straps, as shown, are recommended here, so that your grip doesn't give out before your back does. You can do it without them.",
    ],
  },
  ...ARM_DEMOS,
  ...LEG_DEMOS,
  ...torsoDemos({ both, dumbbell, longBar, inclineBench, smithRails, levers, tower }),
  ...twistDemos({ both, dumbbell }),
  ...chestMoreDemos({ both, dumbbell, longBar, inclineBench, smithRails, levers, tower }),
  ...armsMoreDemos({ both, dumbbell, tower, inclineBench, smithRails, levers, arms: ARM_DEMOS }),
  ...shoulderMoreDemos({ both, dumbbell, longBar, inclineBench, smithRails, levers, tower, landmine }),
};
// Variations of the back exercises are made from the demos above, so they are added after them.
const CORE_MORE = coreMoreDemos(CORE_DEMOS, { both, dumbbell, longBar, tower, levers });
const SQUATS_MORE = squatsMoreDemos(CORE_DEMOS, { both, dumbbell, longBar, smithRails, levers, tower, landmine });
const CORE_REST = coreRestDemos({ ...CORE_DEMOS, ...CORE_MORE }, { both, dumbbell, longBar, tower, levers, landmine });
const CORE_LAST = coreLastDemos({ ...CORE_DEMOS, ...CORE_MORE, ...CORE_REST }, { both, dumbbell, longBar, tower, levers, landmine });
const CORE_MACHINES = coreMachineDemos({ ...CORE_DEMOS, ...CORE_MORE, ...CORE_REST, ...CORE_LAST });
const CORE_FINAL = coreFinalDemos({ ...CORE_DEMOS, ...CORE_MORE, ...CORE_REST, ...CORE_LAST, ...CORE_MACHINES }, { both, dumbbell, longBar, tower, levers, landmine });
const EXPLOSIVE = explosiveDemos(CORE_DEMOS, { both, dumbbell, longBar, inclineBench, smithRails, levers, tower, landmine });
const BUILT = {
  ...CORE_DEMOS,
  ...backMoreDemos(CORE_DEMOS, { both, dumbbell, longBar, inclineBench, smithRails, levers, tower, rowSeat, landmine }),
  ...hipsMoreDemos(CORE_DEMOS, { both, dumbbell, longBar, smithRails, tower, landmine }),
  ...CORE_MORE,
  ...CORE_REST,
  ...CORE_LAST,
  ...SQUATS_MORE,
  ...CORE_MACHINES,
  ...CORE_FINAL,
  ...EXPLOSIVE,
  ...switchDemos({ ...CORE_DEMOS, ...CORE_MORE }, EXPLOSIVE),
  ...stretchDemos(),
  ...sideStretchDemos(),
  ...kneelingDemos(),
  ...kneelingMoreDemos(),
  ...holdsDemos(CORE_DEMOS, { both }, { ...CORE_MORE, ...CORE_REST, ...CORE_LAST, ...SQUATS_MORE }),
};
export const hasDemo = (exerciseId) => Object.hasOwn(DEMOS, exerciseId);

export const HOLD = { far: 0.25, rest: 0.5 }; // seconds stopped at each end
// A demo of a hold (an isometric, a hang) can name `time.hold`: seconds that it stays at the far end, longer than the short stop.
export const holdOf = ({ time }) => time.hold ?? HOLD.far;
export const demoSeconds = (demo) => demo.time.out + holdOf(demo) + demo.time.back + HOLD.rest;

// Where something is, 0 to 1, that gets up to speed in the first part `up` of the time and slows down in the last `down`.
const run = (x, up, down) => {
  const speed = 1 / (1 - up / 2 - down / 2);
  if (x < up) return speed * x * x / (2 * up);
  return x > 1 - down ? 1 - speed * (1 - x) * (1 - x) / (2 * down) : speed * (x - up / 2);
};
// A weight is driven: off quickly, slower and slower towards the end. It is let down at an even speed.
const DRIVE = [0.2, 0.6], LOWER = [0.35, 0.4];

// `time.clock`: { out, back }, the seconds at which evenly spread shares of the way are reached, for a lift that is slow in one part and very fast in
// another (exercise-demos-olympic.js): the fast part then has as many poses as it needs.
const onClock = (seconds, t) => (t >= seconds.at(-1) ? 1 : smooth(seconds, seconds.map((_, i) => i / (seconds.length - 1)), t));

// How far the movement is from rest (0) to far (1), `seconds` after a repetition began. Repeats.
export function demoPhase(demo, seconds) {
  const { out, back } = demo.time;
  const t = ((seconds % demoSeconds(demo)) + demoSeconds(demo)) % demoSeconds(demo);
  const stay = holdOf(demo);
  const { clock } = demo.time;
  if (clock !== undefined) return t < out ? onClock(clock.out, t) : t < out + stay ? 1 : t < out + stay + back ? 1 - onClock(clock.back, t - out - stay) : 0;
  if (demo.time.even) return t < out ? t / out : t < out + stay ? 1 : Math.max(0, 1 - (t - out - stay) / back); // the poses on the way do the speeding up and slowing down
  const [going, coming] = demo.alternates ? [LOWER, LOWER] : demo.lowers ? [LOWER, DRIVE] : [DRIVE, LOWER];
  if (t < out) return run(t / out, ...going);
  if (t < out + stay) return 1;
  if (t < out + stay + back) return 1 - run((t - out - stay) / back, ...coming);
  return 0;
}

// Whether `seconds` is on the way back from far to rest. At both ends the two ways meet, so nothing jumps where one takes over from the other.
export function demoReturns(demo, seconds) {
  const total = demoSeconds(demo), t = ((seconds % total) + total) % total;
  return t >= demo.time.out + holdOf(demo);
}
// The poses passed on the way out, or on the way back.
const wayOf = ({ through, back }, returns) => (returns && back !== undefined ? back : through);

const between = (a, b, k) => {
  if (b === undefined) return a;
  if (typeof a === "number") return a + (b - a) * k;
  if (Array.isArray(a)) return a.map((x, i) => x + (b[i] - x) * k);
  if (typeof a === "object") return Object.fromEntries(Object.entries(a).map(([key, value]) => [key, between(value, b[key], k)]));
  return a;
};

// A direction turned about the x axis, `degrees`, positive: from +z towards +y.
const rollAboutX = ([x, y, z], degrees) => {
  const [c, s] = [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)];
  return [x, y * c + z * s, z * c - y * s];
};

// From a to b around a centre: the direction turns evenly, the distance changes evenly.
function around(centre, a, b, k) {
  const [from, to] = [sub(a, centre), sub(b, centre)], [near, far] = [length(from), length(to)];
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(from, to) / (near * far))));
  if (angle < 1e-4) return between(a, b, k);
  const way = add(scale(from, Math.sin((1 - k) * angle) / near), scale(to, Math.sin(k * angle) / far));
  return add(centre, scale(way, (near + (far - near) * k) / Math.sin(angle)));
}

const smoothly = (moments, poses, k) => {
  const [first] = poses;
  if (typeof first === "number") return smooth(moments, poses, k);
  if (Array.isArray(first)) return first.map((_, i) => smooth(moments, poses.map((pose) => pose[i]), k));
  if (typeof first === "object") return Object.fromEntries(Object.keys(first).map((key) => [key, smoothly(moments, poses.map((pose) => pose[key]), k)]));
  return first;
};
const passed = ({ rest, far }, through) => [
  [0, ...through.map(([at]) => at), 1],
  [rest, ...through.map(([at, pose]) => between(between(rest, far, at), pose, 1)), between(rest, far, 1)],
];

// One number of the trunk, `path` its names from the pose down, `k` of the way (what demoPose gives, without the rest of it).
export function valueAt(demo, path, k, returns = false) {
  const { rest, far, sway } = demo, through = wayOf(demo, returns);
  const read = (pose) => path.reduce((value, name) => value?.[name], pose);
  const start = read(rest), end = read(far) ?? start;
  if (through !== undefined) return smooth([0, ...through.map(([at]) => at), 1], [start, ...through.map(([at, pose]) => read(pose) ?? start + (end - start) * at), end], k);
  return start + (end - start) * k + 4 * k * (1 - k) * (read(sway) ?? 0);
}

// The pose `k` of the way from rest to far, for solvePose. `returns`: on the way back (it differs only for a demo with `back`).
export function demoPose(demo, k, returns = false) {
  const { rest, far, via, arc, sway, step } = demo, through = wayOf(demo, returns);
  const pose = through === undefined ? between(rest, far, k) : smoothly(...passed(demo, through), k);
  if (arc?.pelvis !== undefined) pose.pelvis.at = around(arc.pelvis, rest.pelvis.at, far.pelvis.at, k);
  if (arc?.hand !== undefined) {
    pose.hand.at = around(arc.hand, rest.hand.at, far.hand.at, k);
    // `roll`: degrees that the hand turns about the x axis, as a forearm does about its elbow (what is held at an angle to x,
    // such as an EZ bar, then turns about x as well, not along the shortest way between its two ends)
    for (const way of ["bar", "palm"]) pose.hand[way] = demo.roll === undefined ? around([0, 0, 0], rest.hand[way], far.hand[way], k) : rollAboutX(rest.hand[way], demo.roll * k);
  }
  if (step !== undefined) { // a foot that steps: it lifts and lands by `at` of the way, then stays put while the body goes on
    const { side = "l", at = 0.5, lift = 0.1 } = step, j = Math.min(1, k / at), ease = j * j * (3 - 2 * j);
    const [from, to] = side === "l" ? [rest.foot, far.foot] : [rest.other.foot, far.other.foot];
    const foot = { ...(side === "l" ? pose.foot : pose.other.foot), at: add(add(from.at, scale(sub(to.at, from.at), ease)), [0, lift * Math.sin(Math.PI * j), 0]) };
    if (side === "l") pose.foot = foot; else pose.other = { ...pose.other, foot };
  }
  if (arc?.foot !== undefined) pose.foot.at = around(arc.foot, rest.foot.at, far.foot.at, k); // a leg that swings about the knee
  const middle = 4 * k * (1 - k);
  if (via !== undefined) pose.hand.at = add(pose.hand.at, scale(via, middle));
  if (sway !== undefined) for (const [name, by] of Object.entries(sway)) {
    if (name === "pelvis") pose.pelvis = { at: add(pose.pelvis.at, scale(by.at ?? [0, 0, 0], middle)), pitch: pose.pelvis.pitch + (by.pitch ?? 0) * middle };
    else pose[name] = (pose[name] ?? 0) + by * middle;
  }
  return pose;
}

// All demos. Down here because the raises and flies are laid over what demoPose makes of them, which needs everything above.
const REDRAWN = { ...BUILT, ...redrawnMachines(BUILT) };
const MOVING = layered(REDRAWN, pullDemos(BUILT), squatDemos(BUILT), lungeDemos(BUILT), raiseDemos(REDRAWN, demoPose), flyDemos(REDRAWN, demoPose), pullUpDemos(BUILT, demoPose), rowDemos(BUILT, demoPose), thrustDemos(BUILT), bridgeDemos(BUILT),
  pressDemos(BUILT, demoPose, squatDemos(BUILT)), hangDemos(BUILT),
  olympicDemos(BUILT, { longBar, dumbbell, smithRails }, { demoPose, demoPhase, holdOf }, squatDemos(BUILT)));
const THUMBED = layered(MOVING, thumbDemos(MOVING));
export const DEMOS = Object.freeze(layered(THUMBED, wristDemos(THUMBED)));
