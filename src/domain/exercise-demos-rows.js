// Cable rows and one-arm dumbbell rows that move the way people move (John, 2026-12-22: the demos looked stiff next to his recordings). The trunk used to stand all but
// still while the arms went out and back in a straight sweep, and the way back was the exact rewind. exercise-demos.js builds each of them as before
// (its grip, path, equipment and steps); this file then lays trunk, shoulder blades and timing over it, by the same rules for every variation.
//
// Cable rows. At the reach the shoulders slide forwards, the upper back rounds a little and the trunk tips after them. On the pull the trunk comes upright first, then the arms
// bring the handle in, and the blades finish. On the way back the arms lengthen first; trunk and shoulders follow at the end. Sitting, the hips roll over the seat bones.
// It stops upright: a test keeps it from leaning back.
//
// One-arm rows. The shoulder of the hanging arm is drawn down and the ribcage turns a little after it; on the pull it comes back past level, and the trunk
// rises a few degrees, as in the two-arm rows (exercise-demos-pulls.js). The hand and knee on the bench stay where they are.
//
// Sources. Seated cable row, half of body weight: the upper back bends and straightens over 7.7 degrees, the lower back over 6.4 (doi.org/10.3390/jfmk2030033).
// Row with one arm on a cable, standing: the spine twists 7 to 8 degrees, two to three times as much as in rows with both (Fenwick and others 2009, doi.org/10.1519/JSC.0b013e3181942019).
// How far the trunk tips at the hips, and the order: John's recording of a strict cable row, by eye. Judgement: the turn in the dumbbell row (no measurement found) and the
// alternating one, set to about that of the cable row.

import { smooth } from "./smooth.js";
import { whenOpened } from "./when-opened.js";
import { armsOf } from "./exercise-demos-raises.js";
import { add, sub, rotate, quatAxis } from "./body-rig.js";

const SAMPLES = 16; // poses worked out on each way, evenly spread
// [when, arms, trunk, blades], each 0 to 1 of its own way. `when` counts from the reach on the way back too.
const CABLE = {
  out: [[0, 0, 0, 0], [0.18, 0.12, 0.36, 0.12], [0.45, 0.42, 0.84, 0.42], [0.75, 0.76, 0.99, 0.8], [1, 1, 1, 1]],
  back: [[0, 0, 0, 0], [0.2, 0.17, 0.24, 0.2], [0.48, 0.46, 0.66, 0.6], [0.78, 0.76, 0.95, 0.92], [1, 1, 1, 1]],
};
const FREE = {
  out: [[0, 0, 0, 0], [0.18, 0.13, 0.3, 0.14], [0.45, 0.42, 0.74, 0.46], [0.75, 0.76, 0.96, 0.82], [1, 1, 1, 1]],
  back: [[0, 0, 0, 0], [0.2, 0.18, 0.22, 0.2], [0.48, 0.46, 0.6, 0.62], [0.78, 0.76, 0.92, 0.93], [1, 1, 1, 1]],
};

// Everything in pairs, at the reach and at the end of the pull. `tip`: the lean of the hips, `spine`, `chest`: the bend on top of it; `slide`: the shoulders forwards; `turn`: the
// ribcage to the side of the arm that pulls; `hips`: forwards. `seat`: how far under the hips the point is that they roll over;
// `short`: how much sooner than built the pull ends, where it went into the body; `elbow`: where it points, all the way; `foot`: the pitch of the feet.
const SEATED = { ways: CABLE, tip: [11, 0], spine: [3, 0], chest: [4, -2], slide: [14, -13], seat: 0.13 };
const OUT = { ...SEATED, elbow: [1, 0, -0.3] };
const STANDING = { ways: CABLE, tip: [17, 7], spine: [2, 0], chest: [3, -2], slide: [14, -13], hips: [-0.02, 0.01], short: 0.09, foot: 0 };
const KNEELING = { ways: CABLE, tip: [12, 4], spine: [2, 0], chest: [2, -1], slide: [12, -12] };
const one = (how) => ({ ...how, turn: [-4, 4] });
const BENCH = { ways: FREE, tip: [84, 82], spine: [1, 0], chest: [-1, -3], slide: [14, -13], turn: [-6, 4] };
const ROWS = {
  Seated_Cable_Rows: SEATED, "apogee-seated-cable-row-neutral-bar": SEATED, "apogee-seated-cable-row-rope": SEATED, "apogee-seated-cable-row-underhand": SEATED, "apogee-seated-cable-row-wide-grip": OUT,
  "apogee-seated-cable-row-wide-mag-grip": OUT, "apogee-seated-high-cable-row": SEATED, Elevated_Cable_Rows: SEATED, "apogee-band-row": SEATED, "Cable_Rope_Rear-Delt_Rows": OUT, Low_Pulley_Row_To_Neck: OUT,
  "Seated_One-arm_Cable_Pulley_Rows": { ...one(SEATED), short: 0.015 }, "apogee-one-arm-high-cable-row": { ...one(SEATED), short: 0.02 }, "apogee-one-arm-cable-lat-row": { ...one(SEATED), short: 0.02 }, "apogee-one-arm-cable-rear-delt-row": one(OUT),
  "apogee-standing-cable-row": STANDING, "apogee-standing-one-arm-cable-row": { ...one(STANDING), short: 0.105 }, Kneeling_High_Pulley_Row: KNEELING,
  "One-Arm_Dumbbell_Row": BENCH, "One-Arm_Kettlebell_Row": BENCH, Alternating_Kettlebell_Row: { alternating: true, dip: 3, slide: [13, -12], turn: [-5, 5] },
};

const between = ([from, to], k) => from + (to - from) * k;
// What a hand holds goes where its shoulder goes; `n`: 0 for the x > 0 arm, 1 for the other. In both hands it stays in the middle.
const follow = (hand, was, now, n, aside) => {
  const [x, y, z] = sub(now[n].shoulder, was[n].shoulder);
  return { ...hand, at: add(hand.at, [aside ? x : 0, y, z]) };
};

function row(demo, demoPose, { ways, tip, spine, chest, slide, turn, hips = [0, 0], seat, short = 0, elbow, foot: level }) {
  const { via, sway, arc, through, back, ...others } = demo, { rest } = demo, idle = rest.other;
  const start = { neck: rest.neck, head: rest.head, bend: rest.pelvis.pitch + rest.spine + rest.chest };
  const pose = ([arms, trunk, blades]) => {
    const was = demoPose(demo, arms), one = { ...was };
    const pitch = between(tip, trunk), under = [0, -(seat ?? 0), 0];
    // over the seat bones: the point under the hips stays where it is
    const at = seat === undefined ? rest.pelvis.at : add(add(rest.pelvis.at, rotate(quatAxis([1, 0, 0], rest.pelvis.pitch), under)), rotate(quatAxis([1, 0, 0], pitch), [0, seat, 0]));
    one.pelvis = { at: add(at, [0, 0, between(hips, trunk)]), pitch };
    Object.assign(one, { spine: between(spine, trunk), chest: between(chest, trunk), protract: between(slide, blades) });
    const more = one.pelvis.pitch + one.spine + one.chest - start.bend; // the head stays more level than the trunk
    one.neck = start.neck - 0.4 * more;
    one.head = start.head - 0.25 * more;
    if (turn !== undefined) {
      const side = between(turn, (trunk + blades) / 2);
      one.twist = { chest: [side, 0], neck: [-0.7 * side, 0] };
      one.other = { ...was.other, shrug: 0, protract: idle.protract ?? 2 };
    }
    one.hand = follow(was.hand, armsOf(was), armsOf(one), 0, turn !== undefined);
    one.hand.at[2] += short * arms;
    if (elbow !== undefined) one.elbow = elbow; // two directions made it whip round where the arm folds
    const { foot, knee, grip, upright, ...moving } = one;
    return moving;
  };
  const list = (way) => {
    const moments = way.map(([at]) => at);
    return Array.from({ length: SAMPLES - 1 }, (_, i) => (i + 1) / SAMPLES).map((k) => [k, pose([1, 2, 3].map((n) => smooth(moments, way.map((line) => line[n]), k)))]);
  };
  return { ...others, rest: { ...rest, ...(level === undefined ? {} : { foot: { ...rest.foot, pitch: level } }), ...pose([0, 0, 0]) }, far: { ...demo.far, ...pose([1, 1, 1]) }, through: list(ways.out), back: list(ways.back) };
}

// Two weights that take turns: one side comes up while the other goes down, and in between both hang and the trunk sinks a little (`dip`). The second half is the
// mirror image of the first.
function alternate(demo, demoPose, { dip, slide, turn }) {
  const { via, sway, arc, through, back, ...others } = demo;
  const pose = (k) => {
    const was = demoPose(demo, k), one = { ...was }, down = k * k * (3 - 2 * k), low = 4 * down * (1 - down);
    one.pelvis = { ...was.pelvis, pitch: was.pelvis.pitch + dip * low - dip / 2 };
    one.neck = was.neck - 0.6 * (dip * low - dip / 2);
    const side = between(turn, 1 - down);
    one.twist = { chest: [side, 0], neck: [-0.7 * side, 0] };
    one.protract = between(slide, 1 - down);
    one.other = { ...was.other, shrug: was.shrug, protract: between(slide, down) };
    const [before, now] = [was, one].map(armsOf);
    one.hand = follow(was.hand, before, now, 0, true);
    one.other.hand = follow(was.other.hand, before, now, 1, true);
    const { foot, knee, grip, upright, ...moving } = one;
    return moving;
  };
  const way = Array.from({ length: SAMPLES - 1 }, (_, i) => (i + 1) / SAMPLES).map((k) => [k, pose(k)]);
  return { ...others, shoulders: "both", rest: { ...demo.rest, ...pose(0) }, far: { ...demo.far, ...pose(1) }, through: way };
}

// The demos of `built` that move by the rules above. `demoPose`: what works out a demo's pose (exercise-demos.js).
export const rowDemos = (built, demoPose) => whenOpened(ROWS, (id, how) => (how.alternating ? alternate : row)(built[id], demoPose, how));
