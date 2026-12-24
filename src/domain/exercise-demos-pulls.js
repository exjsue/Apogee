// Deadlifts and bent-over rows that move the way people move (John, 2026-12-23: the demos looked stiff next to his recordings). They used to go out in one
// straight sweep, every joint at the same rate, and to come back as the exact rewind. exercise-demos.js builds each of them as before (its grip,
// stance, equipment and steps); this file then lays the way out and the way back over it, by the same rules for every variation.
//
// Deadlifts. The bar and the legs decide where the body can be, so that is what is written down: at each moment how far down the bar is, how far the knees
// bend and how far the shoulders are ahead of the line over the feet. With straight arms only one place of the hips and one lean of the trunk fits that; both
// are worked out here. Down: the hips go back first and the knees wait until the bar has passed them; it lands with the hips a little high, then
// the hips sink and the chest lifts while it lies still. Up: the legs push first and the trunk keeps its lean until the bar is at the knees,
// then the hips come through, and the chest comes up last. Of the bend in the knees, about 33 of 53 degrees are gone when the bar passes them,
// and of that in the hips 38 of 88 (conventional; sumo 38 of 57 and 40 of 84: doi.org/10.3389/fbioe.2025.1597209). That study is of the way up
// only; the way down, and what the head does, are from John's recordings.
//
// Rows. The trunk comes up a few degrees as the weight leaves the bottom, with the hips forward under it, and the shoulder blades finish the pull.
// On the way back the arms lengthen first, a little further from the legs; trunk and blades follow. A test keeps all of it under 8 degrees: the
// recordings show more, because the weight in them is swung up.

import { smooth } from "./smooth.js";
import { add, sub, rotate, quatAxis, solveLimb, trunkOf, JOINTS, LIMBS } from "./body-rig.js";
import { BELL } from "./kettlebell.js";

const RAD = Math.PI / 180;
const ARM = 0.985 * (LIMBS.arm + LIMBS.fore) + 0.105; // from the shoulder to the middle of what a nearly straight arm holds

const STANDING = 7; // the bend that is left in a knee that stands tall
const legLength = (flex) => Math.sqrt(LIMBS.thigh ** 2 + LIMBS.shin ** 2 + 2 * LIMBS.thigh * LIMBS.shin * Math.cos(flex * RAD));

// The hips and their lean for hands at `hand`, an ankle at `foot`, knees bent `flex` degrees and the shoulders `ahead` of the hands.
// Seen from the side the hip is as far from the ankle as the leg is long, and as far from the shoulder as the trunk is: where the two circles cross.
export function hipsFor({ hand, foot, flex, ahead, trunk, arm = ARM, x = 0 }) {
  const bones = trunkOf({ pelvis: { at: [0, 0, 0], pitch: 0 }, ...trunk });
  const hipAt = sub(JOINTS.hip, JOINTS.pelvis), hipX = x + hipAt[0];
  const [shoulderX, ...upright] = sub(add(rotate(bones.chest.turn, sub(JOINTS.shoulder, JOINTS.chest)), bones.chest.to), hipAt); // from the hip, y and z
  const leg = Math.sqrt(legLength(flex) ** 2 - (foot[0] - hipX) ** 2);
  const shoulder = [hand[1] + Math.sqrt(arm ** 2 - ahead ** 2 - (JOINTS.shoulder[0] - hand[0]) ** 2), hand[2] + ahead];
  const back = Math.hypot(...upright), [dy, dz] = [shoulder[0] - foot[1], shoulder[1] - foot[2]], far = Math.hypot(dy, dz);
  const along = Math.max(-leg, Math.min(leg, (leg ** 2 - back ** 2 + far ** 2) / (2 * far))), out = Math.sqrt(leg ** 2 - along ** 2);
  const hip = [foot[1] + (dy * along + dz * out) / far, foot[2] + (dz * along - dy * out) / far]; // the crossing behind the feet
  const pitch = (Math.atan2(shoulder[1] - hip[1], shoulder[0] - hip[0]) - Math.atan2(upright[1], upright[0])) / RAD;
  return { at: sub([x, ...hip], rotate(quatAxis([1, 0, 0], pitch), [0, ...hipAt.slice(1)])), pitch, hip: [hipX, ...hip] };
}

// Where the front of the leg is, `y` above the floor: from the line through its joints, and how thick it is in front of that (from the model).
const SHIN = [[0.055, 0.067, 0.075, 0.085], [0, 0.3, 0.8, 1]], THIGH = [[0.085, 0.115, 0.15, 0.185], [0, 0.35, 0.75, 1]];
export function frontOf(hip, ankle, knees, y) {
  const knee = solveLimb(hip, ankle, LIMBS.thigh, LIMBS.shin, knees).middle, low = y < knee[1], [from, to] = low ? [ankle, knee] : [knee, hip];
  const part = Math.max(0, Math.min(1, (y - from[1]) / (to[1] - from[1]))), [sizes, places] = low ? SHIN : THIGH;
  return from[2] + (to[2] - from[2]) * part + smooth(places, sizes, part);
}

// The ways, from standing to the bottom: [at, bar, knees, ahead, spine, neck, head].
//   at      when, 0 to 1 of the way            bar    how far down the bar is, 0 to 1
//   knees   their bend, degrees                ahead  the shoulders in front of the line over the feet
//   spine, neck, head   forward bend, degrees
// `far` is the bottom itself, which both ways share, without the first two. `z`: the line over the feet that `ahead` counts from.
const WAYS = {
  conventional: {
    lifted: true, z: 0.045, time: { out: 2.2, back: 1.7 },
    down: [[0.2, 0.16, 11, -0.05, 1, 1, 1], [0.48, 0.47, 22, 0.07, 2, -3, -1], [0.7, 0.8, 46, 0.075, 3, -6, -3], [0.86, 1, 64, 0.07, 3, -8, -4]],
    far: [76, 0.035, 1, -16, -10],
    up: [[0.22, 0.2, 9, -0.05, 0, -5, -4], [0.48, 0.47, 27, 0.07, 2, -12, -8], [0.76, 0.76, 55, 0.06, 2, -15, -10]],
  },
  // The hips land high with the trunk tipped well forward, and are pulled down to the bar before the next one; the way up is much more upright.
  sumo: {
    lifted: true, z: 0.045, time: { out: 2.3, back: 1.7 },
    down: [[0.2, 0.18, 10, -0.05, 1, 3, 2], [0.44, 0.47, 22, 0.07, 2, 1, 1], [0.62, 0.8, 38, 0.09, 3, -2, 0], [0.76, 1, 56, 0.09, 3, -4, 0]],
    far: [90, 0.03, 1, -14, -10],
    up: [[0.24, 0.2, 14, -0.05, 0, -5, -5], [0.5, 0.47, 38, 0.02, 1, -11, -9], [0.78, 0.77, 68, 0.03, 1, -14, -10]],
  },
  // The weight at the sides, in line with the feet: the knees can come forward and bend more, the trunk stays more upright.
  sides: {
    lifted: true, time: { out: 2.1, back: 1.6 },
    down: [[0.2, 0.17, 13, -0.01, 1, 1, 1], [0.48, 0.47, 30, 0.05, 2, -3, -1], [0.72, 0.8, 54, 0.06, 2, -6, -3], [0.88, 1, 70, 0.055, 2, -8, -4]],
    far: [80, 0.03, 1, -13, -8],
    up: [[0.22, 0.2, 12, -0.01, 0, -4, -3], [0.48, 0.47, 34, 0.05, 1, -10, -6], [0.76, 0.76, 61, 0.05, 1, -13, -8]],
  },
  // From pins just below the knees: only the second half of a deadlift.
  rack: {
    lifted: true, z: 0.05, time: { out: 1.9, back: 1.5 },
    down: [[0.24, 0.2, 11, -0.06, 1, 1, 1], [0.6, 0.62, 18, 0.04, 2, -3, -1], [0.87, 1, 22, 0.08, 2, -7, -4]],
    far: [28, 0.07, 1, -13, -8],
    up: [[0.28, 0.24, 7, -0.07, 0, -4, -3], [0.62, 0.62, 18, 0.03, 1, -10, -6]],
  },
  // The knees unlock at the start and then keep their bend; all the rest is the hips going back. Coming up they straighten with the hips.
  romanian: {
    z: 0.045, time: { out: 2.2, back: 1.6 },
    down: [[0.2, 0.14, 14, -0.06, 0, 2, 1], [0.5, 0.45, 19, 0.03, 1, -1, 0], [0.8, 0.8, 20, 0.08, 2, -5, -2]],
    far: [20, 0.09, 2, -9, -4],
    up: [[0.24, 0.2, 11, -0.06, 0, -2, -2], [0.5, 0.49, 16, 0.03, 1, -6, -4], [0.8, 0.79, 19, 0.075, 2, -9, -5]],
  },
  stiff: {
    z: 0.05, time: { out: 2.2, back: 1.6 },
    down: [[0.2, 0.14, 8, -0.05, 0, 2, 1], [0.5, 0.45, 10, 0.05, 1, -1, 0], [0.8, 0.8, 11, 0.1, 2, -5, -2]],
    far: [11, 0.12, 2, -9, -4],
    up: [[0.24, 0.2, 5, -0.05, 0, -2, -2], [0.5, 0.49, 8, 0.05, 1, -6, -4], [0.8, 0.79, 10, 0.1, 2, -9, -5]],
  },
};

const STYLES = {
  conventional: ["seed-conventional-deadlift", "Axle_Deadlift", "Deficit_Deadlift", "Snatch_Deadlift", "Clean_Deadlift", "Deadlift_with_Bands", "Deadlift_with_Chains", "Reverse_Band_Deadlift",
    "apogee-smith-machine-deadlift", "apogee-kettlebell-deadlift", "Cable_Deadlifts", "apogee-landmine-deadlift"],
  sumo: ["Sumo_Deadlift", "Sumo_Deadlift_with_Bands", "Sumo_Deadlift_with_Chains", "Reverse_Band_Sumo_Deadlift", "apogee-smith-machine-sumo-deadlift", "apogee-kettlebell-sumo-deadlift", "apogee-dumbbell-sumo-deadlift"],
  sides: ["Trap_Bar_Deadlift", "apogee-dumbbell-deadlift", "apogee-high-handle-trap-bar-deadlift", "Rickshaw_Deadlift"],
  rack: ["Rack_Pulls", "apogee-block-pull", "Rack_Pull_with_Bands", "apogee-smith-machine-rack-pull"],
  romanian: ["seed-romanian-deadlift", "apogee-dumbbell-romanian-deadlift", "apogee-kettlebell-romanian-deadlift", "apogee-trap-bar-romanian-deadlift", "apogee-cable-romanian-deadlift", "apogee-band-romanian-deadlift",
    "apogee-smith-machine-romanian-deadlift", "apogee-snatch-grip-romanian-deadlift", "apogee-sumo-romanian-deadlift", "Romanian_Deadlift_from_Deficit", "apogee-landmine-romanian-deadlift",
    "apogee-b-stance-romanian-deadlift", "apogee-smith-machine-b-stance-romanian-deadlift", "apogee-single-leg-romanian-deadlift", "apogee-barbell-single-leg-romanian-deadlift", "Kettlebell_One-Legged_Deadlift",
    "apogee-cable-single-leg-romanian-deadlift", "apogee-smith-machine-single-leg-romanian-deadlift", "apogee-landmine-single-leg-romanian-deadlift"],
  stiff: ["Stiff-Legged_Barbell_Deadlift", "Smith_Machine_Stiff-Legged_Deadlift", "Stiff-Legged_Dumbbell_Deadlift", "Wide_Stance_Stiff_Legs"],
};

const SAMPLES = 10; // poses worked out on each way, evenly spread
const sampled = (rows) => { // the numbers of the table, evenly spread over the way
  const moments = rows.map(([at]) => at);
  return Array.from({ length: SAMPLES - 1 }, (_, i) => (i + 1) / SAMPLES).map((at) => [at, rows[0].slice(1).map((_, n) => smooth(moments, rows.map((row) => row[n + 1]), at))]);
};
// Where hands that go round `centre` are, `k` of the way from a to b.
const onArc = ([, y, z], a, b, k) => {
  const [one, two] = [a, b].map((at) => Math.atan2(at[1] - y, z - at[2])), long = Math.hypot(a[1] - y, a[2] - z), angle = one + (two - one) * k;
  return [a[0], y + long * Math.sin(angle), z - long * Math.cos(angle)];
};

// One deadlift on its new ways. What lies on the floor, on blocks or on pins is picked up from there, so a repetition starts at the bottom
// (`lifted`; John, 2026-12-23), as it always does on a landmine. What starts standing (Romanian, stiff-legged) starts at the top.
function deadlift(demo, { lifted = false, z, time, down, far, up }) {
  const { via, sway, ...others } = demo, centre = demo.arc?.hand;
  const other = { ...demo.rest, ...demo.far, hand: { ...demo.rest.hand, ...demo.far.hand } };
  const [top, bottom] = demo.lowers ? [demo.rest, other] : [other, demo.rest];
  const lowers = demo.lowers && !lifted; // whether the way out goes down
  const railed = Math.abs(top.hand.at[2] - bottom.hand.at[2]) < 1e-6; // straight up and down: rails, or the weight at the sides
  const hugs = centre === undefined && !railed && demo.equipment.some(({ on }) => on === "hands");
  const over = (z ?? bottom.hand.at[2]) + (demo.equipment.some(({ on }) => on === undefined) && railed && z !== undefined ? 0.035 : 0); // what the shoulders are ahead of: the line over the feet, a little forward on rails, which stand in front of them
  // What hangs between the legs or in front of them: [how far under the hands, how thick]. Between wide legs only the handle counts.
  const between = demo.equipment.filter(({ on, at }) => on === "hands" && Math.abs(at?.[0] ?? 0) < 0.15), wide = bottom.foot.at[0] > 0.2;
  const held = between.flatMap(({ shape, radius, size, at }) => (shape === "kettlebell" ? (wide ? [[0, BELL.handle]] : [[0, BELL.handle], [-BELL.drop * size, BELL.ball * size]]) : size && !wide ?[-0.4, 0, 0.4].map((part) => [(at?.[1] ?? 0) + part * size[1], size[2] / 2 + 0.015]) : [[0, radius ?? size[2] / 2]]));
  const clear = (hip, y) => 0.004 + Math.max(...(held.length > 0 ? held : [[0, 0]]).map(([under, thick]) => frontOf(hip, foot, kneeWay, y + under) + thick)); // where the hands are when it just touches
  const freeKnee = (bar) => (swings && held.length > 1 ? 0.06 * Math.max(0, 1 - 3 * bar) : 0); // until the free leg goes back, its knee hangs a little in front
  const swings = bottom.foot.at[1] > 0.5; // on one leg: the other one goes back in line with the trunk
  const oneSided = bottom.other?.foot !== undefined, { foot: { at: foot }, knee: kneeWay } = oneSided ? { ...bottom, ...bottom.other } : bottom; // then the working leg is the x < 0 one
  const arm = oneSided || top.hand.at[0] > 0.36 ? ARM - 0.02 : ARM; // over one foot the body is a little to the side of what it holds, so the far arm has further to go; a very wide grip needs some room too
  const legs = (pelvis, pitch) => { // the free leg
    const angle = 0.95 * pitch * RAD, [s, c] = [Math.sin(angle), Math.cos(angle)], long = 0.96 * (LIMBS.thigh + LIMBS.shin);
    const hip = add(rotate(quatAxis([1, 0, 0], pitch), sub(JOINTS.hip, JOINTS.pelvis)), pelvis);
    return { foot: { ...bottom.foot, at: [0.1, hip[1] - long * c, hip[2] - long * s], pitch: 0.95 * pitch + 15 * Math.min(1, pitch / 20) }, knee: [0.1, -s, c] };
  };

  // Standing: the knees all but straight, the trunk upright, the weight hanging from nearly straight arms.
  const across = foot[0] - JOINTS.hip[0] - (oneSided ? -top.pelvis.at[0] : top.pelvis.at[0]), hipZ = Math.max(foot[2], -0.05);
  const tall = Math.sqrt(legLength(STANDING) ** 2 - across ** 2 - (hipZ - foot[2]) ** 2) + foot[1];
  const hips = [JOINTS.hip[0], tall, hipZ];
  const pelvis = [top.pelvis.at[0], tall + JOINTS.pelvis[1] - JOINTS.hip[1], hipZ + JOINTS.pelvis[2] - JOINTS.hip[2]];
  const shoulder = add(pelvis, sub(JOINTS.shoulder, JOINTS.pelvis)), start = [...top.hand.at];
  if (hugs) start[2] = clear(hips, start[1]) + freeKnee(0);
  if (centre === undefined) start[1] = shoulder[1] - Math.sqrt(arm ** 2 - (start[0] - JOINTS.shoulder[0]) ** 2 - (start[2] - shoulder[2]) ** 2);
  const end = bottom.hand.at;
  const standing = { pelvis: { at: pelvis, pitch: 0 }, spine: 0, neck: 0, head: 0, hand: { ...top.hand, at: start }, ...(swings ? legs(pelvis, 0) : {}) };

  const pose = (bar, [knees, ahead, spine, neck, head]) => {
    const hand = centre !== undefined ? onArc(centre, start, end, bar) : start.map((from, i) => from + (end[i] - from) * bar);
    const side = top.pelvis.at[0] + (bottom.pelvis.at[0] - top.pelvis.at[0]) * bar;
    const bend = (over) => hipsFor({ hand, foot, flex: knees, ahead: over + ahead - hand[2], trunk: { spine }, arm, x: oneSided ? -side : side });
    let { at, pitch, hip } = bend(centre === undefined ? over : hand[2]);
    // The shoulders and hips are where they belong over the feet; the bar then stays close to the legs, wherever those are.
    if (hugs) for (let round = 0; round < 8; round++) { // part of the way each time: near the top the hips answer strongly to where the bar is, and full steps would swing
      hand[2] += (clear(hip, hand[1]) + freeKnee(bar) - hand[2]) * (round === 0 ? 1 : 0.6);
      ({ at, pitch, hip } = bend(over));
    }
    const place = [side, at[1], at[2]];
    return { pelvis: { at: place, pitch }, spine, neck, head, hand: { ...bottom.hand, at: hand }, ...(swings ? legs(place, pitch) : {}) };
  };
  // The end of a landmine is held further in front than a bar, so the shoulders stay further behind it.
  const bottomRow = centre === undefined ? far : [far[0], far[1] - 0.05, ...far.slice(2)];
  const list = (way) => {
    // Hands on an arc are where the moment says (demoPose), so there the bar sets the pace and doesn't wait on the floor.
    const rows = (centre === undefined ? way : way.filter(([, bar]) => bar < 1).map(([, bar, knees, ahead, ...bend]) => [bar, bar, knees, ahead - 0.1 + 0.05 * bar, ...bend]));
    return sampled([[0, 0, STANDING, shoulder[2] - (centre === undefined ? over : start[2]), 0, 0, 0], ...rows, [1, 1, ...bottomRow]]).map(([at, [bar, ...body]]) => [lowers ? at : 1 - at, pose(bar, body)]).sort(([a], [b]) => a - b);
  };
  const low = pose(1, bottomRow);
  const named = (end) => Object.fromEntries(Object.keys(demo.far).map((name) => [name, end[name]])); // what changes on the way
  const [rest, there] = lowers ? [{ ...top, ...standing }, { ...named(bottom), ...low }] : [{ ...bottom, ...low }, { ...named(top), ...standing }];
  return { ...others, lowers, rest, far: there, through: list(lowers ? down : up), back: list(lowers ? up : down),
    time: lowers ? time : { out: time.back, back: time.out } };
}

// The ways of a row, from hanging to pulled: [at, arms, trunk, blades], each 0 to 1 of its own way.
const ROW_WAYS = {
  out: [[0, 0, 0, 0], [0.18, 0.12, 0.4, 0.06], [0.45, 0.42, 0.88, 0.4], [0.75, 0.76, 1, 0.8], [1, 1, 1, 1]],
  back: [[0, 0, 0, 0], [0.2, 0.17, 0.32, 0.3], [0.48, 0.45, 0.78, 0.68], [0.78, 0.76, 0.98, 0.95], [1, 1, 1, 1]],
};
// How far the trunk comes up (degrees) and the hips come forward. `clear`: how far the bar swings out to pass the knees. From a dead stop on the floor it stays almost level.
const ROWS = {
  bent: { rise: 4, forward: 0.035, ids: ["seed-barbell-row", "Reverse_Grip_Bent-Over_Rows", "apogee-snatch-grip-barbell-row", "apogee-trap-bar-row", "Smith_Machine_Bent_Over_Row",
    "apogee-smith-machine-underhand-row", "Bent_Over_Two-Dumbbell_Row", "Bent_Over_Two-Dumbbell_Row_With_Palms_In", "apogee-underhand-dumbbell-row", "apogee-dumbbell-rear-delt-row",
    "Two-Arm_Kettlebell_Row"] },
  // The bar runs back between the legs: the hips can only come up a little, not forward over it. `share`: how much of the
  // old way the handle goes; it used to end inside the stomach.
  lever: { rise: 4, forward: 0, up: 0.03, share: 0.68, ids: ["Bent_Over_Two-Arm_Long_Bar_Row", "Bent_Over_One-Arm_Long_Bar_Row", "T-Bar_Row_with_Handle"] },
  // High on the chest, where the bar stops sooner: `drop` keeps it out of the ribs.
  high: { rise: 4, forward: 0.035, drop: 0.115, ids: ["Barbell_Rear_Delt_Row", "apogee-smith-machine-rear-delt-row"] },
  floor: { rise: 2, forward: 0.015, clear: 0.035, ids: ["apogee-pendlay-row", "apogee-smith-machine-pendlay-row"] },
};
function row(demo, { rise, forward, up: higher = 0.12 * forward, drop = 0, clear = 0, share = 1 }) {
  const { via, sway, ...others } = demo, { rest } = demo, far = { ...rest, ...demo.far }, low = rest.pelvis;
  const part = (from, to) => from.map((x, i) => x + (to[i] - x) * share);
  if (share < 1) Object.assign(far, { elbow: part(rest.elbow, far.elbow), hand: { ...far.hand, at: onArc(demo.arc.hand, rest.hand.at, far.hand.at, share), bar: part(rest.hand.bar, far.hand.bar) } });
  const railed = Math.abs(rest.hand.at[2] - far.hand.at[2]) < 1e-6;
  const shoulders = ({ at, pitch }) => add(at, rotate(quatAxis([1, 0, 0], pitch), sub(JOINTS.shoulder, JOINTS.pelvis)));
  const pose = (at, [arms, trunk, blades], returns) => {
    const pelvis = { at: add(low.at, [0, higher * trunk, forward * trunk]), pitch: low.pitch - rise * trunk };
    const [, up, on] = sub(shoulders(pelvis), shoulders(low)); // what is held comes up with the shoulders
    const between = (name, k) => rest[name] + (far[name] - rest[name]) * k;
    // Down a little further from the legs than up; not with the palms forward, where the elbows would have no clear way to point.
    const away = railed || rest.hand.palm[2] > 0 ? 0 : (clear + (returns ? 0.025 : -0.008)) * 4 * at * (1 - at);
    const hand = rest.hand.at.map((from, i) => from + (far.hand.at[i] - from) * arms + (i === 1 ? (0.4 * up - drop) * arms : i === 2 && !railed ? on * arms + away : 0));
    return { pelvis, spine: rest.spine, chest: between("chest", blades), neck: between("neck", trunk), head: between("head", trunk), protract: between("protract", blades), shrug: between("shrug", blades), hand: { ...far.hand, at: hand } };
  };
  const list = (way) => sampled(way).map(([at, body]) => [at, pose(at, body, way === ROW_WAYS.back)]);
  // the hand's own turn is part of the pull, so each moment has its share of it
  const turning = (poses) => poses.map(([at, one]) => [at, { ...one, hand: { at: one.hand.at } }]);
  return { ...others, far: { ...demo.far, elbow: far.elbow, ...pose(1, [1, 1, 1], false), ...(demo.arc === undefined ? {} : { hand: far.hand }) }, through: turning(list(ROW_WAYS.out)), back: turning(list(ROW_WAYS.back)),
    effort: { ...demo.effort, pelvis: { ...demo.effort.pelvis, pitch: -1 } } };
}

// The demos of `built` that move by the rules above.
export function pullDemos(built) {
  const demos = {};
  for (const [style, ids] of Object.entries(STYLES)) for (const id of ids) demos[id] = deadlift(built[id], WAYS[style]);
  for (const { ids, ...how } of Object.values(ROWS)) for (const id of ids) demos[id] = row(built[id], how);
  return demos;
}
