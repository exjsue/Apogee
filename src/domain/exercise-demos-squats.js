// Squats that move the way people move (John, 2026-12-22: the demos looked stiff next to his recordings). They used to go straight from standing to
// the bottom and come back as the exact rewind: the knees shot forward half way down and came back at the bottom, and the bar drifted off the feet
// on the way up. exercise-demos.js builds each of them as before (its grip, stance, equipment, depth and steps); this file then lays the way down
// and the way up over it, by the same rules for every variation.
//
// Written down is, at each moment, how far down the hips are and how far forward the knees are. The lean of the trunk is not written down but
// worked out: it is the one that keeps the body and what it carries balanced over the middle of the feet (or a guided bar on its rails). So a bar
// on the back tips the trunk more than one in front, a low bar more than a high one, and nobody falls over.
//
// Down: hips and knees bend together, the knees are nearly as far forward as they get by two thirds of the way, and the rest is the hips sinking.
// Up: the knees go back sooner than the hips rise, so the trunk stays leaned, a little more than on the way down, and straightens last. That the lean
// grows after the bottom (49 to 56 degrees with a very heavy bar) while the knees straighten is measured: doi.org/10.3389/fspor.2021.691459. Here it
// grows less, as with a weight that is not a maximum. The shins' lean at the bottom, about 35 degrees, follows from doi.org/10.3389/fspor.2024.1454309.
// The way down and the head are from John's recordings, by eye. The share of the weight in each part of the body is the usual table (Winter).

import { smooth } from "./smooth.js";
import { whenOpened } from "./when-opened.js";
import { add, sub, rotate, quatAxis, solveLimb, trunkOf, JOINTS, LIMBS } from "./body-rig.js";

const RAD = Math.PI / 180;
const STANDING = 7; // the bend that is left in a knee that stands tall
const legLength = (flex) => Math.sqrt(LIMBS.thigh ** 2 + LIMBS.shin ** 2 + 2 * LIMBS.thigh * LIMBS.shin * Math.cos(flex * RAD));
const HIP = sub(JOINTS.hip, JOINTS.pelvis);
const MIDFOOT = 0.06; // how far in front of the ankle the weight stands

// [when, hips down, knees forward], each 0 to 1 of its own way, from standing to the bottom.
const DOWN = [[0, 0, 0], [0.15, 0.11, 0.46], [0.35, 0.33, 0.77], [0.6, 0.62, 0.94], [0.8, 0.84, 0.99], [1, 1, 1]];
const UP = [[0, 0, 0], [0.15, 0.12, 0.33], [0.35, 0.35, 0.6], [0.6, 0.62, 0.81], [0.82, 0.86, 0.94], [1, 1, 1]];
// Off a box: the trunk tips forward over the feet again as the hips leave it.
const UP_BOX = [[0, 0, 0], [0.15, 0.13, 0.34], [0.35, 0.38, 0.63], [0.6, 0.66, 0.84], [0.8, 0.87, 0.96], [0.92, 0.97, 0.995], [1, 1, 1]];
const SAMPLES = 10; // poses worked out on each way, evenly spread
const sampled = (rows) => Array.from({ length: SAMPLES - 1 }, (_, i) => (i + 1) / SAMPLES).map((at) => [at, ...[1, 2].map((n) => smooth(rows.map(([when]) => when), rows.map((row) => row[n]), at))]);

// What a squat carries: `mass`, in body weights, and `held`: "chest" (goes with the ribcage: `at`, for a body that stands at rest), "sides" (hangs from
// the shoulders), "over" (overhead), "rails" (a bar that only goes up and down), "ring" (the end of a bar hinged on the floor) or "belt" (hangs from the hips).
// `reach`: from the shoulder to what hangs from a straight arm. `out`: how far those hands are to the side, standing and at the bottom, `ahead`: and in front of the shoulders. `shank`: the lean of the shins at the bottom, degrees. `box`: the hips end where the box is, and how much of the balance the box takes over. `sink`: how much lower the hips go than the parent demo says.
// `prop`: how far behind the feet the weight may be at the bottom, because the hands hold on to something.
const BACK = { mass: 1.2, held: "chest", at: [1.58, -0.163], shank: 34 };
const FRONT = { mass: 1, lead: 0.8, held: "chest", at: [1.655, 0.06], shank: 38 };
const GOBLET = { mass: 0.3, lead: 0.5, held: "chest", at: [1.25, 0.2], shank: 37 };
const BODY = { mass: 0, lead: 0.5, held: "chest", at: [1.55, 0.3], arms: [1.58, 0.28], shank: 36 };
const SIDES = { mass: 0.5, lead: 0.7, held: "sides", shank: 35 };
const RAILS = { mass: 1.2, held: "rails", at: [1.58, -0.163] };
const BOX = { box: 0.12, shank: 17, lead: 0.5, sink: 0.008 };
const SQUATS = {
  "seed-barbell-squat": BACK, "apogee-paused-squat": BACK, "apogee-tempo-squat": BACK, Speed_Squats: BACK, Squat_with_Bands: BACK, "Squats_-_With_Bands": BACK, Squat_with_Chains: BACK,
  Reverse_Band_Power_Squat: BACK, "apogee-anderson-squat": BACK,
  Barbell_Full_Squat: { ...BACK, shank: 38 }, Narrow_Stance_Squats: { ...BACK, shank: 37 }, Wide_Stance_Barbell_Squat: { ...BACK, shank: 27 },
  Olympic_Squat: { ...BACK, at: [1.62, -0.163], shank: 40 }, "apogee-low-bar-back-squat": { ...BACK, at: [1.5, -0.2], shank: 29 }, "apogee-heel-elevated-squat": { ...BACK, shank: 41 },
  "apogee-safety-bar-squat": { ...BACK, at: [1.5, -0.08], shank: 35 }, "apogee-hatfield-squat": { ...BACK, at: [1.5, -0.08], shank: 30, prop: 0.05, posts: true },
  Box_Squat: { ...BACK, ...BOX }, Speed_Box_Squat: { ...BACK, ...BOX }, Box_Squat_with_Bands: { ...BACK, ...BOX }, Box_Squat_with_Chains: { ...BACK, ...BOX }, Reverse_Band_Box_Squat: { ...BACK, ...BOX },
  Barbell_Squat_To_A_Bench: { ...BACK, ...BOX }, "apogee-safety-bar-box-squat": { ...BACK, ...BOX, at: [1.5, -0.08] },
  Front_Barbell_Squat: FRONT, Front_Squat_Clean_Grip: FRONT, "apogee-paused-front-squat": FRONT, Frankenstein_Squat: { ...FRONT, at: [1.55, 0.02] }, Front_Squats_With_Two_Kettlebells: { ...FRONT, mass: 0.5, at: [1.58, 0.1] },
  "apogee-dumbbell-front-squat": { ...FRONT, mass: 0.5, at: [1.52, 0.1] }, Zercher_Squats: { ...FRONT, at: [1.17, 0.22], lead: 0.4, shank: 35, sink: -0.055 }, Front_Barbell_Squat_To_A_Bench: { ...FRONT, ...BOX, box: 0.07, shank: 24 },
  Goblet_Squat: GOBLET, "apogee-dumbbell-goblet-squat": GOBLET, "apogee-heel-elevated-goblet-squat": { ...GOBLET, shank: 42 }, "apogee-goblet-box-squat": { ...GOBLET, ...BOX, box: 0.04, shank: 32, sink: -0.025 },
  Bodyweight_Squat: BODY, Sit_Squats: { ...BODY, shank: 30 },
  Dumbbell_Squat: SIDES, "apogee-trap-bar-squat": { ...SIDES, mass: 1, out: [0.38, 0.38], sink: -0.08 }, Dumbbell_Squat_To_A_Bench: { ...SIDES, ...BOX, box: 0.07, shank: 24 }, Plie_Dumbbell_Squat: { ...SIDES, mass: 0.3, lead: 0.3, shank: 42, reach: 0.61, out: [0.06, 0.06], ahead: 0.22 },
  Overhead_Squat: { mass: 0.7, held: "over", lead: 0.4, shank: 38 },
  Smith_Machine_Squat: { ...RAILS, shank: 18 }, "apogee-smith-machine-squat-narrow-stance": { ...RAILS, shank: 18 }, "apogee-smith-machine-squat-feet-forward": { ...RAILS, shank: 8 },
  "apogee-smith-machine-sumo-squat": { ...RAILS, shank: 12 }, "apogee-smith-machine-box-squat": { ...RAILS, shank: 8 }, Chair_Squat: { ...RAILS, shank: 8 },
  "apogee-smith-machine-front-squat": { ...RAILS, at: [1.655, 0.06], shank: 36 },
};

function squat(demo, { mass, held, at: load, arms, shank, box, posts, lead = 1, reach = 0.695, sink = 0, prop = 0, out = [0.4, 0.43], ahead = 0.02 }) {
  const { via, sway, arc, ...others } = demo, { rest } = demo, far = { ...rest, ...demo.far }, foot = rest.foot.at;
  const hipOf = ({ at, pitch }) => add(at, rotate(quatAxis([1, 0, 0], pitch), HIP));
  const kneeWay = (down) => { const k = Math.min(1, 1.4 * down); return rest.knee.map((x, i) => x + (far.knee[i] - x) * k * (2 - k)); };
  const kneeOf = (hip, down) => solveLimb(hip, foot, LIMBS.thigh, LIMBS.shin, kneeWay(down)).middle;
  const line = held === "rails" ? rest.hand.at[2] : foot[2] + MIDFOOT;

  const bendOf = (down) => ({ spine: 2.5 * down, chest: rest.chest });
  const upperBody = (down) => { // places on the trunk, [y, z] from the hip, for hips that are level
    const bones = trunkOf({ pelvis: { at: [0, 0, 0], pitch: 0 }, ...bendOf(down), neck: 0, head: 0 });
    const onChest = ([y, z]) => sub(add(rotate(bones.chest.turn, sub([0, y, z], JOINTS.chest)), bones.chest.to), HIP).slice(1);
    const shoulder = onChest(JOINTS.shoulder.slice(1)), hangs = held === "sides" || held === "over";
    return { shoulder, carried: load === undefined ? shoulder : onChest(load), trunk: onChest([1.36, -0.03]), arms: hangs ? shoulder : onChest(arms ?? [1.4, (load[1] + JOINTS.shoulder[2]) / 2]) };
  };
  // The lean of the trunk that puts the weight over the feet, or the bar on its rails.
  const leanAt = (hip, down, returns, { carried, trunk, arms: hands }) => {
    const leanFor = ([y, z], ahead) => (Math.asin(Math.max(-0.95, Math.min(0.95, ahead / Math.hypot(y, z)))) - Math.atan2(z, y)) / RAD; // brings that place `ahead` of the hip
    if (held === "rails") return leanFor(carried, line - hip[2]);
    const knee = kneeOf(hip, down), parts = [[0.578, trunk], ...(held === "over" ? [[0.05, hands]] : [[0.1, hands], [mass, carried]])]; // what is overhead stands over the feet by itself
    const upper = parts.reduce((sum, [share]) => sum + share, 0), middle = [0, 1].map((i) => parts.reduce((sum, [share, at]) => sum + share * at[i], 0) / upper);
    const legs = 0.2 * (hip[2] + 0.433 * (knee[2] - hip[2])) + 0.093 * (knee[2] + 0.433 * (foot[2] - knee[2])) + 0.029 * (foot[2] + 0.06);
    // A box takes some of the weight, behind the feet; nearing it the weight goes to the heels, and coming off it the trunk first tips over the feet.
    const seat = box === undefined ? 0 : box * down ** (returns ? 6 : 2);
    return leanFor(middle, ((upper + 0.322) * (line - seat - prop * down) - legs) / upper - hip[2]);
  };

  // Standing: the knees all but straight, the hips over the feet. A bar on rails has its own line, and the hips stand under it.
  const across = foot[0] - HIP[0];
  const level = upperBody(0), standing = (z) => [HIP[0], foot[1] + Math.sqrt(legLength(STANDING) ** 2 - across ** 2 - (z - foot[2]) ** 2), z];
  const top = (() => { // where the trunk is upright, as good as
    let [back, front] = [foot[2] - 0.3, foot[2] + 0.1];
    for (let i = 0; i < 22; i++) { const z = (back + front) / 2; if (leanAt(standing(z), 0, false, level) > 3) back = z; else front = z; }
    return standing(back);
  })();
  const low = add(hipOf(far.pelvis), [0, -sink, 0]), upright = kneeOf(top, 0)[2], forward = foot[2] + LIMBS.shin * Math.sin(shank * RAD); // the knees standing and at the bottom
  // The hips `down` with the knees as far forward as they belong: the further back the hips, the further back the knees.
  const hipsAt = (down, knees) => {
    const y = top[1] + (low[1] - top[1]) * down, want = upright + (forward - upright) * knees;
    if (down === 0) return top;
    const reach = Math.sqrt(Math.max(0, legLength(3) ** 2 - across ** 2 - (y - foot[1]) ** 2));
    let [back, front] = [foot[2] - reach, foot[2] + Math.min(reach, 0.12)];
    for (let i = 0; i < 26; i++) { const z = (back + front) / 2; if (kneeOf([HIP[0], y, z], down)[2] > want) front = z; else back = z; }
    return [HIP[0], y, (back + front) / 2];
  };

  const pose = (down, knees, returns) => {
    const hip = hipsAt(down, knees), bend = bendOf(down), body = upperBody(down), pitch = leanAt(hip, down, returns, body), { shoulder, carried } = body;
    const turn = quatAxis([1, 0, 0], pitch), place = ([y, z]) => add(hip, rotate(turn, [0, y, z]));
    const lean = pitch + bend.spine, look = (returns ? 0.7 : 0.62) * Math.max(0, lean); // the eyes stay ahead: the neck takes back most of the lean, a little more when driving up
    const one = { pelvis: { at: sub(hip, rotate(turn, HIP)), pitch }, ...bend, neck: -0.58 * look, head: -0.42 * look, knee: kneeWay(down) };
    const [x] = rest.hand.at, arm = place(shoulder);
    if (held === "rails") one.hand = { ...rest.hand, at: [x, place(carried)[1], line] };
    if (held === "sides") {
      const wide = out[0] + (out[1] - out[0]) * down, long = reach ** 2 - (wide - JOINTS.shoulder[0]) ** 2;
      one.hand = { ...rest.hand, at: [wide, arm[1] - Math.sqrt(long - ahead ** 2), arm[2] + ahead] };
    }
    if (held === "over") one.hand = { ...rest.hand, at: [x, arm[1] + Math.sqrt(OVER_ARM - (x - JOINTS.shoulder[0]) ** 2 - (line - 0.02 - arm[2]) ** 2), line - 0.02] };
    if (posts) one.hand = { ...rest.hand, at: rest.hand.at.map((from, i) => from + (far.hand.at[i] - from) * down) };
    return one;
  };
  // With little weight in the hands the two ways differ less (`lead`).
  const onTheWayDown = (down) => smooth(DOWN.map(([, hips]) => hips), DOWN.map(([, , knees]) => knees), down);
  const list = (rows, returns) => sampled(rows).map(([at, down, knees]) => [at, pose(down, returns ? knees * lead + onTheWayDown(down) * (1 - lead) : knees, returns)]);
  return { ...others, rest: { ...rest, ...pose(0, 0, false) }, far: { ...demo.far, ...pose(1, 1, false) }, through: list(DOWN, false), back: list(box === undefined ? UP : UP_BOX, true),
    effort: { pelvis: { at: [0, 0, 0], pitch: 1 }, spine: 1, chest: 1, neck: -1, head: 0 } };
}
const OVER_ARM = 0.695 ** 2; // from the shoulder to what a straight arm holds overhead, squared

// The demos of `built` that move by the rules above.
export const squatDemos = (built) => whenOpened(SQUATS, (id, how) => squat(built[id], how));
