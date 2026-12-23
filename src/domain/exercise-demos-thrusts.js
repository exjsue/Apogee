// Hip thrusts and glute bridges that move the way people move (2026-12-23). In John's two recordings the upper back hinges on the edge of the pad, the hips swing
// up in a curve, and the head stays up with the chin tucked, so that the face looks forward over the knees. The demos lay their head back on
// the bench, slid 3 to 6 cm along it, and rested on the tops of their shoulders. In the bridges on the floor the head and the arms sank into the floor.
// exercise-demos.js builds each of them as before (its equipment, feet, hands and steps); this file then lays the way up over it, by the
// same rules for every variation. Down is the same way back: a body that hinges on one spot has no other.
//
// A thrust: written down is how far the trunk is tipped back. One spot of the back, over the lower half of the shoulder blades, stays on the edge of the bench, and
// where the hips are follows from that. The lowest point is where the hips almost touch the floor. On a Smith machine the bar stays on its rails and the back gives way.
// A bridge: the upper back and the back of the head lie on the floor all the way; the top is where shoulders, hips and knees are in one line, as the steps say.
//
// Sources. Back hinged on the bench with as little sliding as possible, trunk level and shins upright at the top: Contreras, Cronin and Schoenfeld 2011,
// "Barbell Hip Thrust", Strength and Conditioning Journal 33(5). They keep the head in line with the spine; the steps here, and both recordings, tuck the chin.
// Judgement: how far the chin is tucked (24 degrees at the bottom, 44 at the top), by eye from the recordings.

import { whenOpened } from "./when-opened.js";
import { add, sub, rotate, trunkOf, solvePose, JOINTS } from "./body-rig.js";

const SAMPLES = 12; // poses worked out on the way, evenly spread
const onChest = ({ chest }, point) => add(rotate(chest.turn, sub(point, chest.from)), chest.to);
const half = (low, high, right) => { // where `right` turns from true to false between two numbers
  for (let i = 0; i < 40; i++) { const middle = (low + high) / 2; if (right(middle)) low = middle; else high = middle; }
  return (low + high) / 2;
};

// ---- on a bench ----
const HINGE = [0, 1.43, -0.143]; // the spot of the back on the bench's edge, a little way into the skin
const LOWEST = 0.2; // the hips' height at the bottom
const EDGE = [0, 0.45, -0.397]; // the edge of the bench: its top, its front
const BAR = [0, 0.99, 0.12]; // on the hips

// `edge`: where the bench is; `rail`: where the Smith machine's bar runs; `ahead`: how much further forward the feet are than built;
// `grips`: the hands hold the machine's upright handles.
const PLAIN = { edge: EDGE }, SMITH = { edge: add(EDGE, [0, 0, 0.06]), ahead: 0.06, rail: 0.12 };
const MACHINE = { edge: [0, 0.425, -0.397], grips: true };
const THRUSTS = {
  "seed-hip-thrust": PLAIN, "apogee-bodyweight-hip-thrust": PLAIN, "apogee-dumbbell-hip-thrust": PLAIN, "apogee-banded-hip-thrust": PLAIN, "apogee-cable-hip-thrust": PLAIN,
  "apogee-b-stance-hip-thrust": PLAIN, "apogee-single-leg-hip-thrust": PLAIN,
  "apogee-smith-machine-hip-thrust": SMITH, "apogee-smith-machine-b-stance-hip-thrust": SMITH, "apogee-smith-machine-single-leg-hip-thrust": SMITH,
  "apogee-machine-hip-thrust": MACHINE, "apogee-plate-loaded-hip-thrust": MACHINE, "apogee-one-leg-machine-hip-thrust": MACHINE,
};

// The feet stay where they are, but a leg that is held up goes along with the hips.
const legs = (demo, ahead) => {
  const { foot } = demo.rest, held = foot.at[1] > 0.5, by = [0, 0, ahead];
  const moved = (one) => ({ ...one, at: add(one.at, by) });
  return {
    rest: { foot: moved(foot), ...(demo.rest.other === undefined ? {} : { other: { ...demo.rest.other, foot: moved(demo.rest.other.foot) } }) },
    at: (pelvis, start) => (held ? { foot: { ...foot, at: add(add(foot.at, by), sub(pelvis, start)) } } : {}),
  };
};

// `back`: the pose on the way back, where that is not the way there reversed.
function finished(demo, pose, { rest, at }, others = {}, back) {
  const { arc, through, far, ...built } = demo, moments = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);
  const start = pose(0).pelvis.at, whole = (way) => (k) => { const one = way(k); return { ...one, ...at(one.pelvis.at, start) }; };
  const between = (way) => moments.slice(1, SAMPLES).map((k) => [k, whole(way)(k)]);
  return { ...built, ...others, rest: { ...demo.rest, ...rest, ...others.rest, ...whole(pose)(0) }, far: whole(pose)(1), through: between(pose), ...(back === undefined ? {} : { back: between(back) }) };
}

function thrust(demo, { edge, ahead = 0, rail, grips = false }) {
  const tipped = (pitch, k) => {
    const bent = 1 - k, tuck = 24 + 20 * k;
    const body = { pelvis: { at: [0, 0, 0], pitch }, spine: 3 * bent, chest: 3 * bent, neck: 0.55 * tuck, head: 0.45 * tuck };
    const bones = trunkOf(body), [, y, z] = sub(edge, onChest(bones, HINGE));
    return { ...body, pelvis: { at: [0, y, rail === undefined ? z : rail - rotate(bones.pelvis.turn, sub(BAR, JOINTS.pelvis))[2]], pitch } };
  };
  const low = half(-10, -89, (pitch) => tipped(pitch, 0).pelvis.at[1] < LOWEST);
  const back = demo.equipment.filter(({ on, shape, at, ends }) => on === undefined && shape !== "cable" && (at ? at[2] < -0.7 && at[1] > 0.1 && at[1] < 0.5 : ends[0][2] < -0.6 && ends[1][2] < -0.6 && ends[1][1] > 0.3)); // the bench
  const front = grips ? -0.6 : -0.525, by = [0, 0, edge[2] - front], moved = (part) => ({ ...part, ...(part.at ? { at: add(part.at, by) } : { ends: part.ends.map((end) => add(end, by)) }) });
  const pose = (k) => tipped(low + (-90 - low) * k, k);
  const pivot = grips ? hinged([0, 0.5, 1].map((k) => { const { pelvis } = trunkOf(pose(k)); return add(rotate(pelvis.turn, sub(ARM_END, pelvis.from)), pelvis.to); })) : undefined;
  return finished(demo, pose, legs(demo, ahead), {
    equipment: demo.equipment.map((part) => (back.includes(part) ? moved(part) : pivot && part.shape === "cable" ? { ...part, from: [part.from[0], ...pivot] } : pivot && isPost(part) ? { ...part, ends: [[part.ends[0][0], 0.05, pivot[1]], [part.ends[1][0], ...pivot]] } : part)),
    rest: grips ? { hand: { at: [0.34, 1.16, 0.2], bar: [0, 0.97, 0.23], palm: [-1, 0, 0], frame: "pelvis", free: true }, elbow: [1, -0.4, -0.4] } : {},
  });
}
// The machine's arms run from their hinge to the pad on the hips: the hinge is at the middle of the circle that the pad goes round, so that they keep their length.
const ARM_END = [0, 1.03, 0.16];
const isPost = ({ shape, on, ends }) => on === undefined && shape === "tube" && ends !== undefined && ends[0][2] === -0.45 && ends[1][2] === -0.45;
function hinged([[, ay, az], [, by, bz], [, cy, cz]]) {
  const d = 2 * (ay * (bz - cz) + by * (cz - az) + cy * (az - bz)), [a, b, c] = [ay * ay + az * az, by * by + bz * bz, cy * cy + cz * cz];
  return [(a * (bz - cz) + b * (cz - az) + c * (az - bz)) / d, (a * (cy - by) + b * (ay - cy) + c * (by - ay)) / d];
}

// ---- on the floor ----
const UPPER_BACK = [[1.35, -0.144], [1.4, -0.142], [1.45, -0.148], [1.5, -0.149], [1.55, -0.145], [1.6, -0.128]].map(([y, z]) => [0, y, z]); // what lies on the floor, a little way into the skin
const SKULL = [0, 1.87, -0.111]; // and the back of the head, before the head joint turns
const LIES = -0.49; // where the shoulder blades are
const LATE = 0.17; // seconds that the neck is behind the hips
const FACE = -84; // the head's own tilt: face up, chin a little tucked

// `short`: the hips stop this many degrees before the straight line; `arms`: they lie on the floor beside the body.
const BRIDGE = {}, FREE = { arms: true };
const BRIDGES = {
  Barbell_Glute_Bridge: BRIDGE, "apogee-dumbbell-glute-bridge": BRIDGE, "apogee-smith-machine-glute-bridge": { rail: 0.12 },
  Butt_Lift_Bridge: FREE, Single_Leg_Glute_Bridge: FREE, "apogee-feet-elevated-glute-bridge": FREE, "apogee-frog-pump": FREE, "apogee-kas-glute-bridge": { arms: true, low: -100 },
};

function bridge(demo, { arms = false, low = -90, rail }) {
  const lying = (pitch) => {
    const tip = -90 - pitch, body = { pelvis: { at: [0, 0, 0], pitch }, spine: 0, chest: 0.2 * tip };
    let bones = trunkOf({ ...body, neck: 0, head: 0 });
    const down = -Math.min(...UPPER_BACK.map((point) => onChest(bones, point)[1])), along = LIES - onChest(bones, UPPER_BACK[3])[2];
    body.pelvis = { at: [0, down, along], pitch };
    const chest = pitch + body.chest, head = (neck) => ({ neck, head: FACE - chest - neck });
    const skull = (neck) => { bones = trunkOf({ ...body, ...head(neck) }); return add(rotate(bones.head.turn, sub(SKULL, bones.head.from)), bones.head.to)[1]; };
    return { ...body, ...head(half(60, -30, (neck) => skull(neck) > 0)) }; // the more the neck is bent, the higher the head
  };
  const stands = demo.rest.other === undefined ? "l" : "r"; // the side whose foot is on the floor
  const straight = (pitch) => { // hips below the line from the shoulder to the knee
    const { bones } = solvePose({ ...demo.rest, ...lying(pitch) }), [s, h, k] = ["armSwing", "thighSwing", "shin"].map((name) => bones[`${name}.${stands}`].to);
    return h[1] < s[1] + (k[1] - s[1]) * (h[2] - s[2]) / (k[2] - s[2]);
  };
  const high = half(-92, -150, straight), start = rail === undefined ? low : -90;
  const others = {};
  if (arms) others.rest = { hand: { at: [0.36, 0.001, LIES + 0.6], bar: [-1, 0, 0], palm: [0, -1, 0] }, elbow: [1, 0.15, 0], grip: 0 };
  else others.rest = { elbow: [1, -0.1, -0.2] };
  if (rail !== undefined) { // the machine stands where the bar goes; it rolls the rest of the way over the hips
    const at = [start, high].map((pitch) => { const { pelvis } = trunkOf(lying(pitch)); return add(rotate(pelvis.turn, sub(BAR, pelvis.from)), pelvis.to)[2]; }), by = [0, 0, (at[0] + at[1]) / 2 - rail];
    others.equipment = demo.equipment.map((part) => (part.on !== undefined ? part : { ...part, ...(part.at ? { at: add(part.at, by) } : {}), ...(part.ends ? { ends: part.ends.map((end) => add(end, by)) } : {}) }));
  }
  // The neck follows the hips on a spring (demo-motion.js), so it sets off this much sooner: else the head would press into the floor on the way.
  const at = (k) => lying(start + (high - start) * k), soon = (seconds) => (k) => LATE / seconds * 6.4 * k * (1 - k);
  const early = (sign, lead) => (k) => { const { neck, head } = at(Math.max(0, Math.min(1, k + sign * lead(k)))); return { ...at(k), neck, head }; };
  return finished(demo, early(1, soon(demo.time.out)), legs(demo, 0), others, early(-1, soon(demo.time.back)));
}

// The demos of `built` that move by the rules above.
export const thrustDemos = (built) => whenOpened(THRUSTS, (id, how) => thrust(built[id], how));
export const bridgeDemos = (built) => whenOpened(BRIDGES, (id, how) => bridge(built[id], how));
