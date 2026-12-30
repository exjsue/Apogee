// Demos for the stretches and foam rolls done lying on the side, the groin stretches, and the other mobility moves that the first
// stretch files left (John's batch, 2026-12-22). Same data and the same arm and leg helpers as exercise-demos-stretch.js; this file
// only adds the side-lying set-up. The body lies along z with its head towards -z, like the one lying on its back, then rolls onto its
// side: pelvis pitch -90 and a pelvis lean of 90 puts the x > 0 side (the main `foot` and `hand`) on top and the x < 0 side (`other`)
// on the floor; the front of the body faces -x. Positions written under `other` are for the x > 0 side and mirrored.
// Lengths: the body is 2 tall, so 1 is about 90 cm.

import { add, sub, scale, dot, cross, unit, length, solvePose, onHead as placeOnHead } from "./body-rig.js";
import { STAND, hand, armsFrom, merge, setShoulder } from "./exercise-demos-stretch.js";

const mat = { shape: "box", size: [1.1, 0.02, 2.4], at: [0, 0.01, 0.2], colour: "pad" };
const both2 = (l, r) => ({ ...l, other: r });

export function sideStretchDemos() {
  const demos = {};
  const stretch = ({ arms, rest = {}, far = {}, ...d }) => {
    const base = merge(merge(STAND, rest), far);
    setShoulder(solvePose({ ...base, hand: STAND.hand }).bones["armSwing.l"].to);
    const a = arms ? armsFrom(arms, d.legs ?? null) : {};
    setShoulder([0.24, 1.545, -0.045]);
    return {
      lowers: false, stance: "lying", effort: {}, equipment: [mat],
      ...Object.fromEntries(Object.entries(d).filter(([k]) => k !== "extraThrough" && k !== "legs" && k !== "time")),
      time: { out: 2.2, back: 1.6, hold: 4, ...(d.time ?? {}) },
      rest: merge(merge(STAND, rest), a.rest ?? {}), far: merge(far, a.far ?? {}),
      ...(a.through || d.extraThrough ? { through: [...(a.through ?? []), ...(d.extraThrough ?? [])].sort((x, y) => x[0] - y[0]) } : {}),
    };
  };
  // a point given on the head at rest (the same numbers as a `frame: "head"` hand), where it is in the world when the body is posed
  const onHead = (pose, p) => placeOnHead(solvePose({ ...merge(STAND, pose), hand: STAND.hand }).bones.head, p);
  const jointOf = (pose, bone) => solvePose({ ...merge(STAND, pose), hand: STAND.hand }).bones[bone].to;

  // the body on its side, x > 0 side up
  const SIDE = {
    pelvis: { at: [0, 0.2, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    twist: { pelvis: [0, 90], spine: [0, 0], chest: [0, 0], neck: [0, 0], head: [0, 0] },
    foot: { at: [0.0, 0.2, 0.9], turn: 0, pitch: 0 }, knee: [0, 1, 0],
    other: { foot: { at: [0.0, 0.11, 0.9], turn: 0, pitch: 0 }, knee: [0, 1, 0] },
  };
  const H = (x, y, z, more = {}) => hand(x, y, z, null, [-1, 0, 0], more);
  const LYING = { ...SIDE, pelvis: { at: [0, 0.21, 0], pitch: -90 }, twist: { ...SIDE.twist, chest: [18, 0] }, neck: 2, head: 2 };
  // the arm on the floor (x < 0) reaching overhead under the head, as a pillow; written for x > 0
  const PILLOW = [H(0.06, 0.07, -1.0, { grip: 0.2 }), [0, 1, 0]];
  const topRest = [H(-0.3, 0.08, -0.38, { grip: 0.3 }), [0, 1, 0]];
  const BENT = { foot: { at: [0.45, 0.1, 0.46], turn: 0 }, knee: [1, 0, -0.1] }; // bottom leg: knee out in front of the hips, foot behind it
  const STRAIGHT_BOTTOM = SIDE.other;
  const farTop = { foot: { at: [0.0, 0.5, 0.3], turn: 0 }, knee: [-0.4, 0.4, -0.8] };
  {
    const farPose = { ...LYING, ...farTop, other: BENT };
    const knee = jointOf(farPose, "shin.l");
    const hold = add(knee, [0.03, 0.0, 0.07]);
    demos.Side_Lying_Groin_Stretch = stretch({
      arms: [[0, topRest, PILLOW], [0.5, [H(-0.3, 0.3, -0.3), [0, 1, 0]], PILLOW], [1, [H(...hold, { grip: 0.8 }), [0, 1, -0.3]], PILLOW]],
      legs: [[0, { foot: SIDE.foot, knee: SIDE.knee, other: STRAIGHT_BOTTOM }], [0.5, { foot: { at: [0.0, 0.3, 0.55], turn: 0 }, knee: [-0.3, 0.5, -0.6], other: BENT }], [1, { ...farTop, other: BENT }]],
      rest: LYING, far: {},
      view: { yaw: 90, tilt: 14, centre: [0, 0.3, 0.1], width: 2.6, height: 1.6 },
      steps: ["x"],
    });
  }

  // ---- on the side, the top leg back: quad stretch ----
  {
    const heel = { foot: { at: [0.2, 0.34, 0.06], turn: 0 }, knee: [0.1, -0.3, 1] };
    const farPose = { ...LYING, ...heel, other: BENT };
    const foot = jointOf(farPose, "foot.l");
    const quad = stretch({
      arms: [[0, topRest, PILLOW], [0.5, [H(0.3, 0.3, -0.3), [0, 1, 0]], PILLOW], [1, [H(foot[0] - 0.02, foot[1], foot[2] + 0.02, { grip: 0.9 }), [0.5, 0.4, 0.5]], PILLOW]],
      legs: [[0, { foot: SIDE.foot, knee: SIDE.knee, other: STRAIGHT_BOTTOM }], [0.5, { foot: { at: [0.1, 0.32, 0.45], turn: 0 }, knee: [-0.7, 0, 0.7], other: BENT }], [1, { ...heel, other: BENT }]],
      rest: LYING, far: {},
      view: { yaw: -90, tilt: 12, centre: [0, 0.3, 0.1], width: 2.6, height: 1.6 },
      steps: ["x"],
    });
    demos.On_Your_Side_Quad_Stretch = quad;
    quad.view = { yaw: 90, tilt: 12, centre: [0, 0.3, 0.1], width: 2.6, height: 1.6 };
    demos.Quad_Stretch = { ...quad };
  }

  // ---- on the side, both arms overhead ----
  {
    const topLeg = { foot: { at: [0.32, 0.1, 0.84], turn: 0 }, knee: [0, 1, 0] };
    const reach = [H(0.12, 0.25, -1.02, { grip: 0.2 }), [0.2, 1, 0]];
    const pull = [H(0.1, 0.27, -0.95, { grip: 0.9 }), [0, 1, 0]];
    demos["Side-Lying_Floor_Stretch"] = stretch({
      arms: [[0, topRest, PILLOW], [0.5, [H(0.1, 0.3, -0.7), [0.2, 1, 0]], [H(0.06, 0.12, -0.8), [0, 1, 0]]], [1, reach, pull]],
      legs: [[0, { foot: SIDE.foot, knee: SIDE.knee, other: STRAIGHT_BOTTOM }], [1, { ...topLeg, other: BENT }]],
      rest: LYING, far: {},
      view: { yaw: 90, tilt: 12, centre: [0, 0.3, 0.1], width: 2.6, height: 1.6 },
      steps: ["x"],
    });
  }

  // ---- side-lying foam rolls: the roller lies along x ----
  const ROLLER_R = 0.085;
  const roller = (z, y = ROLLER_R, long = 0.62, x = 0) => ({ shape: "tube", radius: ROLLER_R, length: long, at: [x, y, z], turn: 0, colour: "frame" });
  // forearm side plank: the body on its side, trunk raised at the head end, the bottom forearm on the floor in front of it
  const planked = (pz, py, pitch = -75) => ({ ...SIDE, pelvis: { at: [0, py, pz], pitch }, twist: { ...SIDE.twist, chest: [10, 0] }, neck: 4, head: 2 });
  {
    const body = (pz) => ({ ...planked(pz, 0.36), foot: { at: [-0.3, 0.105, pz + 0.3], turn: 0 }, knee: [-0.3, 1, 0],
      other: { foot: { at: [0.0, 0.2, pz + 0.9], turn: 0 }, knee: [0, 1, 0] } });
    const arm = (pz) => [[H(0.45, 0.05, pz - 0.5, { grip: 0.2 }), [0, -1, 0]]];
    const hip = (pz) => [H(0.08, 0.56, pz + 0.04, { grip: 0.4 }), [0.4, 0.4, -1]];
    demos["Iliotibial_Tract-SMR"] = stretch({
      arms: [[0, hip(-0.1), arm(-0.1)[0]], [1, hip(-0.4), arm(-0.4)[0]]],
      rest: body(-0.1), far: body(-0.4),
      equipment: [mat, roller(0.0)],
      time: { out: 3.4, back: 3.4, hold: 0.3 },
      view: { yaw: 90, tilt: 12, centre: [0, 0.3, 0.0], width: 2.8, height: 1.7 },
      steps: ["x"],
    });
  }
  {
    const HD = { frame: "head" };
    const body = (pz) => ({ ...SIDE, pelvis: { at: [0, 0.22, pz], pitch: -78 }, twist: { ...SIDE.twist, chest: [20, 0] }, neck: 4, head: 2,
      foot: { at: [-0.45, 0.105, pz + 0.65], turn: 0 }, knee: [-0.3, 1, -0.2],
      other: { foot: { at: [0.35, 0.1, pz + 0.4], turn: 0 }, knee: [1, 0.2, -0.1] } });
    const behind = hand(0.04, 1.79, -0.11, null, [-1, 0, 0], HD);
    demos["Latissimus_Dorsi-SMR"] = stretch({
      arms: [[0, [behind, [1, 0.2, 0]], [H(0.05, 0.12, -1.0, { grip: 0.2 }), [0, 1, 0]]], [1, [behind, [1, 0.2, 0]], [H(0.05, 0.12, -0.8, { grip: 0.2 }), [0, 1, 0]]]],
      rest: body(-0.05), far: body(0.2),
      equipment: [mat, roller(-0.38)],
      time: { out: 3.4, back: 3.4, hold: 0.3 },
      view: { yaw: 90, tilt: 12, centre: [0, 0.3, -0.2], width: 2.8, height: 1.7 },
      steps: ["x"],
    });
  }
  {
    const body = (pz) => ({ ...planked(pz, 0.39, -78), foot: { at: [-0.3, 0.105, pz + 0.55], turn: 0 }, knee: [-0.3, 1, -0.1],
      other: { foot: { at: [0.0, 0.24, pz + 0.9], turn: 0 }, knee: [0, 1, 0] } });
    const arm = (pz) => [H(0.45, 0.05, pz - 0.5, { grip: 0.2 }), [0, -1, 0]];
    const hip = (pz) => [H(0.08, 0.6, pz + 0.04, { grip: 0.4 }), [0.4, 0.4, -1]];
    demos["Peroneals-SMR"] = stretch({
      arms: [[0, hip(-0.55), arm(-0.55)], [1, hip(-0.82), arm(-0.82)]],
      rest: body(-0.55), far: body(-0.82),
      equipment: [mat, roller(0.0)],
      time: { out: 3.4, back: 3.4, hold: 0.3 },
      view: { yaw: 90, tilt: 12, centre: [0, 0.3, -0.1], width: 3.2, height: 1.9 },
      steps: ["x"],
    });
  }

  // ---- on the back and sitting: groin work ----
  const SUPINE = { ...STAND, pelvis: { at: [0, 0.14, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0], head: [0, 0] },
    foot: { at: [0.1, 0.13, 0.86], turn: 4, pitch: 20 }, knee: [0, 1, 0] };
  const FLOOR_HAND = [H(0.27, 0.056, 0.02, { grip: 0.2 }), [0.2, 0.2, -1]];
  const lying = (d) => stretch({ view: { yaw: -80, tilt: 14, centre: [0, 0.35, 0.1], width: 2.4, height: 1.4 }, ...d });
  {
    const slide = { foot: { at: [0.1, 0.11, 0.5], turn: 4 }, knee: [0, 1, 0.2] };
    const butterfly = { foot: { at: [0.04, 0.1, 0.38], turn: 0, pitch: 0 }, knee: [1, 0.3, 0] };
    demos.Lying_Bent_Leg_Groin = lying({
      arms: [[0, FLOOR_HAND, FLOOR_HAND], [0.5, [H(0.2, 0.3, 0.1), [1, 0.2, 0]], [H(0.2, 0.3, 0.1), [1, 0.2, 0]]], [1, FLOOR_HAND, FLOOR_HAND]],
      legs: [[0, { foot: SUPINE.foot, knee: SUPINE.knee, other: { foot: SUPINE.foot, knee: SUPINE.knee } }], [0.4, { ...slide, other: slide }], [1, { ...butterfly, other: butterfly }]],
      rest: SUPINE, far: {},
      steps: ["x"],
    });
  }

  // ---- sitting on the floor ----
  const SEAT = { ...STAND, pelvis: { at: [0, 0.14, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0], head: [0, 0] },
    foot: { at: [0.1, 0.12, 0.885], turn: 4, pitch: -20 }, knee: [0, 1, 0] };
  const seated = (d) => stretch({ stance: "seated", view: { yaw: -80, tilt: 12, centre: [0, 0.4, 0.3], width: 2.4, height: 1.6 }, ...d });
  const FRONT = { yaw: -5, tilt: 14, centre: [0, 0.7, 0.2], width: 2.4, height: 2.0 };
  const HD = { frame: "head" };
  const SEAT_HAND = [H(0.27, 0.056, 0.02, { grip: 0.2 }), [0.2, 0.2, -1]];
  {
    const sole = { foot: { at: [0.04, 0.1, 0.34], turn: 0, pitch: 0 }, knee: [1, 0.3, 0] };
    const both = { ...sole, other: sole };
    const farBody = { pelvis: { at: [0, 0.14, 0], pitch: 42 }, spine: 6, chest: 8, neck: 8, head: 6 };
    const BH = hand(0.04, 1.79, -0.11, null, [-1, 0, 0], { frame: "head" });
    demos.Groin_and_Back_Stretch = seated({
      arms: [[0, [BH, [0.9, 0, -0.4]], [BH, [0.9, 0, -0.4]]], [1, [BH, [0.9, 0, -0.4]], [BH, [0.9, 0, -0.4]]]],
      rest: { ...SEAT, ...both }, far: farBody,
      time: { out: 2.6, back: 2.0 },
      steps: ["x"],
    });
  }

  const seatPose = (pose, p) => onHead(pose, p);
  const BENCH_SEAT = (y = 0.5) => ({ shape: "box", size: [0.5, 0.05, 0.46], at: [0, y - 0.025, 0.0], colour: "frame" });
  // ---- seated twist and side bend on the floor ----
  {
    const crossed = { foot: { at: [-0.3, 0.105, 0.42], turn: 0 }, knee: [0.2, 1, 0] };
    const twistBody = { twist: { pelvis: [0, 0], spine: [-6, 0], chest: [-30, 0], neck: [-6, 0], head: [-8, 0] } };
    const farPose = { ...SEAT, other: crossed, ...twistBody };
    const knee = jointOf(farPose, "shin.r");
    const kneeW = [-knee[0], knee[1], knee[2]];
    demos.Dancers_Stretch = seated({
      arms: [[0, SEAT_HAND, SEAT_HAND], [0.5, [H(0.2, 0.3, 0.3), [1, -0.5, 0]], [H(0.25, 0.1, -0.1), [0.5, 0, -1]]],
        [1, [H(kneeW[0] + 0.02, kneeW[1] + 0.09, kneeW[2] - 0.02, { grip: 0.5 }), [1, 0.2, -0.3]], [H(0.28, 0.056, -0.3, { grip: 0.2 }), [0.5, 0, -1]]]],
      rest: { ...SEAT, other: { foot: SEAT.foot, knee: SEAT.knee } }, far: { other: crossed, ...twistBody },
      legs: [[0, { foot: SEAT.foot, knee: SEAT.knee, other: { foot: SEAT.foot, knee: SEAT.knee } }], [1, { foot: SEAT.foot, knee: SEAT.knee, other: crossed }]],
      time: { out: 2.8, back: 2.0 },
      view: { yaw: -45, tilt: 35, centre: [0, 0.5, 0.3], width: 2.4, height: 1.8 },
      steps: ["x"],
    });
  }
  {
    const sole = { foot: { at: [0.04, 0.1, 0.34], turn: 0, pitch: 0 }, knee: [1, 0.3, 0] };
    const lean = { twist: { pelvis: [0, 0], spine: [0, 8], chest: [0, 12], neck: [0, 4], head: [0, 2] } };
    const farPose = { ...SEAT, ...sole, other: sole, ...lean };
    const up = onHead(farPose, [0.04, 1.84, -0.11]);
    demos.Seated_Overhead_Stretch = seated({
      arms: [[0, SEAT_HAND, SEAT_HAND], [0.35, [H(0.42, 0.45, 0.05), [1, -0.3, -0.1]], [H(0.35, 0.056, 0.05, { grip: 0.2 }), [1, -0.3, -0.2]]], [0.7, [H(0.36, 1.0, 0.0), [1, 0.1, -0.2]], [H(0.45, 0.056, 0.06, { grip: 0.2 }), [1, -0.3, -0.1]]],
        [1, [H(...up, { grip: 0.5 }), [1, 0.3, -0.2]], [H(0.5, 0.056, 0.08, { grip: 0.2 }), [1, -0.3, 0]]]],
      rest: { ...SEAT, ...sole, other: sole }, far: lean,
      view: FRONT,
      time: { out: 2.4, back: 1.8 },
      steps: ["x"],
    });
  }
  // ---- sitting on a chair ----
  {
    const chair = [BENCH_SEAT(0.5)];
    const SITTING = { ...SEAT, pelvis: { at: [0, 0.6, 0], pitch: 0 }, foot: { at: [0.15, 0.105, 0.46], turn: 0 }, knee: [0, 1, 0.2] };
    const sit = (d) => stretch({ stance: "seated", view: { yaw: -80, tilt: 8, centre: [0, 0.8, 0.2], width: 2.6, height: 2.2 }, equipment: [mat, ...chair], ...d });
    const lean = { twist: { pelvis: [0, 0], spine: [0, 8], chest: [0, 12], neck: [0, 4], head: [0, 2] } };
    const farPose = { ...SITTING, other: SITTING, ...lean };
    const up = onHead(farPose, [0.04, 1.84, -0.11]);
    const seatHold = [H(0.3, 0.5, 0.1, { grip: 0.7 }), [1, -0.5, -0.2]];
    const down = [H(0.27, 0.15, 0.1), [0.4, -1, -0.5]];
    demos.Chair_Lower_Back_Stretch = sit({
      arms: [[0, [H(0.3, 0.55, 0.1, { grip: 0.2 }), [0.4, -1, -0.4]], [H(0.3, 0.55, 0.1, { grip: 0.2 }), [0.4, -1, -0.4]]],
        [0.5, [H(0.2, 1.3, 0.2), [1, -0.5, 0]], [H(0.3, 0.55, 0.1, { grip: 0.7 }), [1, -0.5, -0.2]]],
        [1, [H(...up, { grip: 0.5 }), [1, 0.3, -0.2]], [H(0.4, 0.5, 0.05, { grip: 0.8 }), [1, -0.5, -0.2]]]],
      rest: { ...SITTING, other: SITTING }, far: lean,
      view: { yaw: -5, tilt: 10, centre: [0, 0.9, 0.2], width: 2.4, height: 2.2 },
      time: { out: 2.2, back: 1.8 },
      steps: ["x"],
    });
  }

  // ---- standing ----
  const HIPH = (fr = { frame: "pelvis" }) => hand(0.186, 1.07, 0.03, [0, 0.85, 0.5], [-1, 0, 0], { ...fr, free: false, grip: 0.25 });
  const HIP_HANG = hand(0.3, 0.93, 0.06, null, [-1, 0, 0], { frame: "pelvis" });
  const CHEST_HANG = hand(0.3, 0.92, 0.06, null, [-1, 0, 0], { frame: "chest" });
  const ON_HIPS = [[0, [HIP_HANG, [0.4, 0, -1]], [HIP_HANG, [0.4, 0, -1]]], [0.5, [HIPH(), [1, 0.1, -0.7]], [HIPH(), [1, 0.1, -0.7]]], [1, [HIPH(), [1, 0.1, -0.7]], [HIPH(), [1, 0.1, -0.7]]]];
  const standing = (d) => stretch({ stance: "standing", view: { yaw: -80, tilt: 8, centre: [0, 0.9, 0.1], width: 2.6, height: 2.4 }, ...d });
  // one arm against a wall, leaning towards it
  {
    const wallSide = [{ shape: "box", size: [0.06, 2.2, 1.6], at: [0.68, 1.1, 0], colour: "frame" }];
    const bentArm = [H(0.62, 1.95, 0.0, { grip: 0.1 }), [0.6, -0.2, -1]];
    demos.One_Arm_Against_Wall = standing({
      arms: [[0, [H(0.3, 0.92, 0.06), [0.4, 0, -1]], [CHEST_HANG, [0.4, 0, -1]]], [0.5, [H(0.5, 1.5, 0.1), [0.6, 0.1, -1]], [CHEST_HANG, [0.4, 0, -1]]], [1, bentArm, [CHEST_HANG, [0.4, 0, -1]]]],
      rest: { twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0], head: [0, 0] } },
      far: { twist: { pelvis: [0, -2], spine: [0, -8], chest: [0, -10], neck: [0, -2], head: [0, 0] }, pelvis: { at: [0.03, 1.016, -0.03], pitch: 0 } },
      equipment: wallSide,
      view: { yaw: 0, tilt: 8, centre: [0.1, 1.1, 0], width: 2.8, height: 2.9 },
      steps: ["x"],
    });
  }
  // supine: legs up
  {
    const UPV = { foot: { at: [0.62, 0.82, 0.0], turn: 4, pitch: 0 }, knee: [0, 0.3, -1] };
    demos.Adductor_Groin = lying({
      arms: [[0, FLOOR_HAND, FLOOR_HAND], [1, FLOOR_HAND, FLOOR_HAND]],
      legs: [[0, { foot: SUPINE.foot, knee: SUPINE.knee, other: { foot: SUPINE.foot, knee: SUPINE.knee } }], [0.5, { foot: { at: [0.1, 0.95, 0.05], turn: 4 }, knee: [0, 0.3, -1], other: { foot: { at: [0.1, 0.95, 0.05], turn: 4 }, knee: [0, 0.3, -1] } }], [1, { ...UPV, other: UPV }]],
      rest: SUPINE, far: {},
      view: { yaw: 180, tilt: 22, centre: [0, 0.5, 0.2], width: 2.4, height: 2.0 },
      steps: ["x"],
    });
    const UPLEG = { foot: { at: [0.1, 0.84, 0.2], turn: 4, pitch: -10 }, knee: [0, 0.3, -1] };
    const toe = [H(0.11, 0.84, 0.16, { grip: 0.3 }), [0.3, 0.5, 0.2]];
    const farBody = { neck: 18, head: 8, chest: 44, spine: 22 };
    demos.Toe_Touchers = lying({ stance: "supported",
      arms: [[0, [FLOOR_HAND[0], [1, 0.4, 0]], [FLOOR_HAND[0], [1, 0.4, 0]]], [1, toe, toe]],
      legs: [[0, { foot: UPLEG.foot, knee: UPLEG.knee, other: UPLEG }], [1, { ...UPLEG, other: UPLEG }]],
      rest: { ...SUPINE, ...UPLEG, other: UPLEG }, far: farBody,
      time: { out: 1.8, back: 1.8, hold: 0.5 },
      steps: ["x"],
    });
  }
  // windmills: lying, arms out, one straight leg lifts and crosses to the floor near the opposite hand
  {
    const T = [H(0.62, 0.056, -0.5, { grip: 0.2 }), [0.5, 0.1, -1]];
    const twist = { pelvis: [0, 45], spine: [22, 0], chest: [22, 0], neck: [0, 0], head: [0, 0] };
    const still = { foot: SUPINE.foot, knee: SUPINE.knee };
    // The leg stays straight, so the foot goes round the hip (which the turn of the trunk moves) and not along a straight line:
    // from flat, up, and down to the floor on the other side.
    const unitOf = (v) => v.map((x) => x / Math.hypot(...v));
    const UP = [0, 1, -0.03], ACROSS = unitOf([-0.89, -0.09, -0.45]);
    const swing = (from, to, k) => unitOf(from.map((x, i) => x * Math.cos(k * Math.PI / 2) + to[i] * Math.sin(k * Math.PI / 2)));
    const leg = (x) => {
      const part = Object.fromEntries(Object.entries(twist).map(([name, [a, b]]) => [name, [a * x, b * x]]));
      const hip = jointOf({ ...SUPINE, twist: part }, "thighSwing.l");
      const start = SUPINE.foot.at.map((v, i) => v - hip[i]), flat = unitOf(start);
      const dir = x < 0.5 ? swing(flat, UP, x / 0.5) : swing(UP, ACROSS, (x - 0.5) / 0.5);
      const settle = Math.min(1, x / 0.3), long = Math.hypot(...start) * (1 - settle) + 0.892 * settle;
      return { foot: { at: hip.map((v, i) => v + dir[i] * long), turn: 4 - 4 * x, pitch: SUPINE.foot.pitch * (1 - x) },
        knee: x < 0.5 ? swing([0, 1, 0], [0, 0.2, -1], x / 0.5) : swing([0, 0.2, -1], [-0.3, 0.9, -0.3], (x - 0.5) / 0.5), other: still };
    };
    demos.Windmills = lying({
      arms: [[0, T, T], [1, T, T]],
      legs: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((x) => [x, leg(x)]),
      rest: SUPINE, far: { twist },
      time: { out: 1.9, back: 1.9, hold: 0.3 },
      steps: ["x"],
    });
  }

  // ---- sitting: hug the thighs, cross the ankle over the knee ----
  {
    const together = { foot: { at: [0.07, 0.12, 0.885], turn: 0, pitch: -20 }, knee: [0, 1, 0] };
    const fold = { pelvis: { at: [0, 0.14, 0], pitch: 72 }, spine: 10, chest: 12, neck: 8, head: 6 };
    const farPose = { ...SEAT, ...together, other: together, ...fold };
    const knee = jointOf(farPose, "shin.l");
    const grab = [H(knee[0] + 0.1, 0.1, knee[2] - 0.03, { grip: 0.8 }), [1, -0.5, 0.2]];
    demos["Upper_Back-Leg_Grab"] = seated({
      arms: [[0, SEAT_HAND, SEAT_HAND], [0.5, [H(0.25, 0.15, 0.35), [1, -0.5, 0]], [H(0.25, 0.15, 0.35), [1, -0.5, 0]]], [1, grab, grab]],
      rest: { ...SEAT, ...together, other: together }, far: fold,
      time: { out: 2.8, back: 2.0 },
      steps: ["x"],
    });
  }
  {
    const base = { foot: { at: [0.15, 0.105, 0.5], turn: 0 }, knee: [0.1, 1, 0.1] };
    const crossed = { foot: { at: [-0.17, 0.6, 0.45], turn: 0, pitch: 0 }, knee: [1, 0.2, 0] };
    const fold = { pelvis: { at: [0, 0.14, 0], pitch: 40 }, spine: 6, chest: 8, neck: -6, head: -4 };
    const farPose = { ...SEAT, ...base, other: crossed, ...fold };
    const ank = jointOf(farPose, "foot.r");
    const shin = [-ank[0], ank[1], ank[2]];
    demos.Seated_Glute = seated({
      arms: [[0, SEAT_HAND, SEAT_HAND], [0.5, [H(0.28, 0.28, 0.32, { grip: 0.3 }), [1, -0.5, 0]], [H(0.28, 0.28, 0.32, { grip: 0.3 }), [1, -0.5, 0]]], [1, [H(shin[0], shin[1] + 0.02, shin[2] + 0.05, { grip: 0.4 }), [1, -0.3, 0]], [H(0.17, 0.5, 0.5, { grip: 0.4 }), [1, -0.3, 0]]]],
      rest: { ...SEAT, ...base, other: base }, far: { ...fold, other: crossed },
      legs: [[0, { ...base, other: base }], [1, { ...base, other: crossed }]],
      time: { out: 2.6, back: 2.0 },
      steps: ["x"],
    });
  }
  // ---- standing: quad stretch with the foot on a step, leg swings ----
  {
    const bench = { shape: "box", size: [0.5, 0.5, 0.4], at: [0, 0.25, -0.95], colour: "frame" };
    const stand = { pelvis: { at: [0, 0.86, -0.03], pitch: 0 }, foot: { at: [0.13, 0.105, 0.05], turn: 4 }, knee: [0, 0, 1],
      other: { foot: { at: [0.13, 0.52, -0.85], turn: 0, pitch: 70 }, knee: [0, -1, 0] } };
    demos.Standing_Elevated_Quad_Stretch = standing({
      arms: ON_HIPS,
      rest: { pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, other: { foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1] } },
      far: stand,
      equipment: [mat, bench],
      view: { yaw: -80, tilt: 8, centre: [0, 0.8, -0.3], width: 3.0, height: 2.4 },
      steps: ["x"],
    });
  }
  {
    const chairBack = [{ shape: "box", size: [0.05, 0.9, 0.4], at: [-0.5, 0.45, 0.0], colour: "frame" }];
    const hold = hand(0.5, 0.93, 0.0, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.5 });
    const armsSwing = [[0, [HANG_L(), [0.4, 0, -1]], [hold, [1, -0.2, -0.3]]], [1, [HANG_L(), [0.4, 0, -1]], [hold, [1, -0.2, -0.3]]]];
    function HANG_L() { return H(0.31, 0.87, 0.06); }
    demos.Front_Leg_Raises = standing({
      arms: armsSwing,
      rest: { foot: { at: [0.13, 0.35, -0.5], turn: 4, pitch: 25 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1] } },
      far: { foot: { at: [0.14, 0.72, 0.82], turn: 4, pitch: -15 }, knee: [0, 0, 1] },
      equipment: [mat, ...chairBack],
      time: { out: 1.4, back: 1.4, hold: 0.2 },
      steps: ["x"],
    });
    demos.Side_Leg_Raises = standing({
      arms: armsSwing,
      rest: { foot: { at: [-0.04, 0.16, 0.06], turn: 4, pitch: 0 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1] } },
      far: { foot: { at: [0.72, 0.4, -0.03], turn: 0, pitch: 0 }, knee: [0, 0, 1] },
      equipment: [mat, ...chairBack],
      time: { out: 1.4, back: 1.4, hold: 0.2 },
      view: { yaw: 0, tilt: 8, centre: [0.1, 0.9, 0.1], width: 2.8, height: 2.4 },
      steps: ["x"],
    });
  }

  // ---- on a chair: leg out and back ----
  {
    const chair = [BENCH_SEAT(0.5)];
    const SITTING = { ...SEAT, pelvis: { at: [0, 0.6, 0], pitch: 0 }, foot: { at: [0.15, 0.105, 0.46], turn: 0 }, knee: [0, 1, 0.2] };
    const grip = (x) => [H(x, 0.53, 0.05, { faces: [0, -1, 0], grip: 0.6 }), [1, -0.5, -0.3]].map((v, k) => (k === 0 ? { ...v, palm: [0, -1, 0] } : v));
    const l = grip(0.27), r = grip(0.27);
    demos.Chair_Leg_Extended_Stretch = stretch({
      stance: "seated", view: { yaw: -45, tilt: 10, centre: [0.1, 0.7, 0.3], width: 2.8, height: 2.2 }, equipment: [mat, ...chair],
      arms: [[0, l, r], [1, l, r]],
      legs: [[0, { foot: SITTING.foot, knee: SITTING.knee, other: { foot: SITTING.foot, knee: SITTING.knee } }], [0.5, { foot: { at: [0.2, 0.5, 0.8], turn: 0, pitch: -30 }, knee: [0, 1, 0], other: { foot: SITTING.foot, knee: SITTING.knee } }], [1, { foot: { at: [0.52, 0.55, 0.78], turn: 6, pitch: -30 }, knee: [0.2, 1, 0], other: { foot: SITTING.foot, knee: SITTING.knee } }]],
      rest: { ...SITTING, other: { foot: SITTING.foot, knee: SITTING.knee } }, far: {},
      time: { out: 2.2, back: 1.8, hold: 1.5 },
      steps: ["x"],
    });
  }
  // ---- runner's stretch: low lunge, hands on the floor either side of the front foot ----
  {
    const LUNGE = { pelvis: { at: [0, 0.75, -0.15], pitch: 0 }, foot: { at: [0.13, 0.105, 0.5], turn: 0 }, knee: [0, 0, 1],
      other: { foot: { at: [0.13, 0.12, -0.8], turn: 0, pitch: 40 }, knee: [0, -0.3, 1] } };
    const LOW = { pelvis: { at: [0, 0.5, -0.05], pitch: 70 }, spine: 14, chest: 14, neck: 6, head: 4,
      foot: { at: [0.13, 0.105, 0.5], turn: 0 }, knee: [0, 0.3, 1], other: { foot: { at: [0.13, 0.2, -0.82], turn: 0, pitch: 50 }, knee: [0, -0.3, 1] } };
    demos.Runners_Stretch = standing({
      legs: [[0, { foot: LUNGE.foot, knee: LUNGE.knee, other: LUNGE.other }], [1, { foot: LOW.foot, knee: LOW.knee, other: LOW.other }]],
      rest: { ...LUNGE, spine: 0, chest: 0, neck: 0, head: 0 }, far: { ...LOW, hand: { at: [0.3, 0.056, 0.6], bar: [-1, 0, 0], palm: [0, -1, 0], free: false }, elbow: [0.6, 0.2, -1], grip: 0.1 },
      equipment: [mat],
      time: { out: 2.8, back: 2.0 },
      view: { yaw: -80, tilt: 10, centre: [0, 0.6, -0.1], width: 3.0, height: 2.0 },
      steps: ["x"],
    });
  }
  // ---- groiners: from a push-up position, feet step up outside the hands and back ----
  {
    const hands = (x) => [H(x, 0.021, 0.485, { faces: [0, -1, 0], grip: 0.05 }), [0.6, 0.3, -1]];
    const PLANK = { pelvis: { at: [0, 0.454, 0.026], pitch: 70 }, spine: 0, chest: 0, neck: -6, head: -4, shrug: 0, protract: 10, grip: 0,
      foot: { at: [0.133, 0.242, -0.873], pitch: 60 }, knee: [0, -1, 0.2] };
    const SQUAT = { pelvis: { at: [0, 0.3, -0.1], pitch: 65 }, protract: 6, neck: 6, head: 4, foot: { at: [0.5, 0.105, 0.05], turn: 30, pitch: 0 }, knee: [1, 0.5, 0.3] };
    demos.Groiners = stretch({
      stance: "plank", view: { yaw: -80, tilt: 12, centre: [0, 0.45, 0.0], width: 2.6, height: 1.5 },
      arms: [[0, hands(0.3), hands(0.3)], [1, hands(0.3), hands(0.3)]],
      rest: PLANK, far: SQUAT,
      legs: [[0, { foot: PLANK.foot, knee: PLANK.knee }], [0.25, { foot: { at: [0.26, 0.28, -0.66], pitch: 45 }, knee: [0.8, -0.4, 0.3] }], [0.5, { foot: { at: [0.44, 0.3, -0.42], pitch: 30 }, knee: [1, 0.1, 0.3] }], [0.75, { foot: { at: [0.52, 0.22, -0.16], pitch: 12 }, knee: [1, 0.35, 0.3] }], [1, { foot: SQUAT.foot, knee: SQUAT.knee }]],
      time: { out: 1.5, back: 1.5, hold: 0.4 },
      steps: ["x"],
    });
  }

  // ---- the steps ----
  const HOLD_END = "Breathe slowly and keep the pull strong but never painful. Stop if you feel sharp pain, pinching in a joint, tingling or numbness.";
  const ROLL_1 = "Roll slowly, about 2 to 3 cm a second. When you find a tender spot, stay on it for 20 to 30 seconds, breathing out, until it eases. The pressure should feel like a firm, tolerable ache, never sharp pain, and never on a joint or bone.";
  const ROLL_2 = "Spend about 60 to 90 seconds on each muscle, then do the other side. In a 2022 meta-analysis of 20 studies a single bout of foam rolling gave about the same short-term range-of-motion gain as stretching (no significant difference), and most studies used 60 or 90 seconds per muscle.";
  const STEPS = {
    Side_Lying_Groin_Stretch: [
      "Lie on one side with your head on your lower arm and your lower knee bent in front of you, to keep your trunk steady.",
      "Lift the upper leg and hold it behind the knee (easier) or by the foot (harder). Draw the knee towards your shoulder, so that the stretch is on the inside of that thigh.",
      "To make it stronger, straighten the upper leg a little. Keep your hips stacked and don't roll back onto the floor.",
      "Hold for about 20 to 30 seconds, then swap sides. " + HOLD_END,
    ],
    On_Your_Side_Quad_Stretch: [
      "Lie on one side with your head on your lower arm and your lower knee bent in front of you, to keep your trunk steady.",
      "Bend the upper knee and take hold of that foot with the upper hand, so that the heel moves towards your buttock.",
      "Press your upper hip forward as you push the foot gently into your hand, until you feel the stretch along the front of the thigh and the hip. Don't let your lower back arch.",
      "Hold for about 20 to 30 seconds, then swap sides. " + HOLD_END,
    ],
    Quad_Stretch: [
      "Lie on one side with your head on your lower arm and your lower knee bent in front of you. Loop a belt, rope or band round the upper foot.",
      "Bend that knee and draw the heel towards your buttock while the thigh stays level with, or just behind, your body. The belt lets you pull without reaching the foot; the figure holds its foot in the same position, which works the same way if you can reach it.",
      "Don't let your lower back arch or your hip roll forward. Pull until you feel the stretch along the front of the thigh.",
      "Hold for about 20 to 30 seconds, then swap sides. " + HOLD_END,
    ],
    "Side-Lying_Floor_Stretch": [
      "Lie on one side with your lower knee bent in front of you and your upper leg straight behind it, resting on the floor. Your abdominals keep you from rolling back.",
      "Reach the upper arm straight over your head, and hold its wrist with your other hand.",
      "Gently pull the wrist away from your body, along the floor, until you feel a stretch along that whole side, from the hip up to the armpit.",
      "Hold for about 20 to 30 seconds, then swap sides. " + HOLD_END,
    ],
    "Iliotibial_Tract-SMR": [
      "Lie on your side with the roller under the outside of your lower thigh, between the hip and the knee, and your forearm flat on the floor under your shoulder. Cross the other leg over and put its foot flat on the floor in front of you.",
      "Press through your forearm and top foot to take some of your weight off the roller, and roll from just below the hip towards the knee, and back. You don't have to keep the lower leg touching the floor. Keep the muscles of the rolled leg relaxed.",
      ROLL_1,
      ROLL_2,
    ],
    "Latissimus_Dorsi-SMR": [
      "Lie on your side with the roller across the side of your back, just behind your armpit, your lower arm stretched out overhead along the floor and your other hand behind your head. Bend your knees and put your top foot on the floor in front for balance.",
      "Keep your lower arm behind and to the side of you, and shift your weight onto the roller so that your upper body is off the floor. Push gently with your feet to roll a short way down the side of your ribs, towards your waist, and back.",
      ROLL_1,
      ROLL_2,
    ],
    "Peroneals-SMR": [
      "Lie on your side, held up on your forearm, with the roller under the outside of your lower leg and your hips off the floor. Cross the upper leg over, or put that foot flat on the floor in front of you.",
      "Roll from just below the knee to just above the ankle, along the outside of the lower leg, and back. Stay clear of the bone at the top of the shin and of the ankle bone.",
      ROLL_1,
      ROLL_2,
    ],
    Lying_Bent_Leg_Groin: [
      "Lie on your back with your knees bent and the soles of your feet pressed together, close to your body.",
      "Let your knees fall open towards the floor, as far as is comfortable. You should feel the stretch along the insides of your thighs.",
      "The exercise is described with a partner who resists your knees as you press them together for 10 to 20 seconds, then eases them down. The figure shows only the final position, with gravity doing the work. A partner works the same way: they resist, you relax, and they ease the knees further down only as far as you tell them.",
      "Hold for about 20 to 30 seconds. " + HOLD_END,
    ],
    Groin_and_Back_Stretch: [
      "Sit on the floor with your knees bent out to the sides and the soles of your feet together. Put your fingers behind your head.",
      "Curl forward from your hips, bringing your elbows towards the insides of your thighs. Let your back round a little: this stretches the back too.",
      "Pause briefly, then come back up with your head up and your back straight.",
      "Do 10 to 20 slow repetitions, or stay down for about 20 seconds. " + HOLD_END,
    ],
    Dancers_Stretch: [
      "Sit on the floor with one leg straight. Cross the other leg over it and put that foot flat on the floor, outside the straight knee.",
      "Put the arm on the side of the straight leg against the outside of the bent knee, and the other hand on the floor behind you.",
      "Turn your upper body towards the bent knee, leading with your chest and shoulders. Sit tall and don't pull hard with your arm.",
      "Hold for about 10 to 20 seconds, then swap sides. " + HOLD_END,
    ],
    Seated_Overhead_Stretch: [
      "Sit tall on a mat with the soles of your feet together, about 15 to 20 cm in front of your hips, and your knees out to the sides.",
      "Put one hand on the floor beside you and the other behind your head.",
      "Lift the elbow towards the ceiling and lean over to the side of your hand on the floor, so that the stretch runs along the raised arm's side. Keep both hips on the floor.",
      "Hold for about 10 to 20 seconds, then swap sides. " + HOLD_END,
    ],
    Chair_Lower_Back_Stretch: [
      "Sit tall on a chair with your feet flat on the floor. Hold the seat with one hand if you like.",
      "Lift the other arm over your head and lean to the opposite side, bending sideways, not forwards or backwards.",
      "Keep both hips on the seat and breathe slowly. You should feel the stretch along the raised arm's side and the lower back.",
      "Hold for about 10 seconds, then swap sides. " + HOLD_END,
    ],
    One_Arm_Against_Wall: [
      "Stand beside a wall or doorway. Put the arm nearest to it against the wall, with the elbow bent and the forearm along the wall at about shoulder height or above.",
      "Slowly lean your body towards the wall, keeping your feet where they are, until you feel the stretch under the arm and along the side of your back.",
      "Don't twist your chest towards the wall. Keep your ribs down so that your back doesn't arch.",
      "Hold for about 20 to 30 seconds, then swap sides. " + HOLD_END,
    ],
    Adductor_Groin: [
      "Lie on your back with your legs lifted towards the ceiling and spread apart as far as is comfortable.",
      "The exercise is described with a partner who holds your feet or ankles: you press your legs together against their hands for 10 seconds or more, then relax and they ease your legs further apart. The figure shows the open position only. It is the same position if you rest your legs against a wall instead of a partner, which is easier on your hip flexors.",
      "Keep your lower back on the floor and your knees soft. Let the legs open until you feel the stretch along the insides of your thighs.",
      "Hold for about 20 to 30 seconds. " + HOLD_END,
    ],
    Toe_Touchers: [
      "Lie on your back with your legs lifted, almost vertical, with a slight bend in the knees, and your arms along your sides.",
      "Keeping your lower back on the floor, lift your head and shoulders and reach your hands up towards your toes, breathing out.",
      "Lower back down slowly, breathing in, keeping your arms pointing towards your feet.",
      "Do 10 to 20 slow repetitions. Don't pull on your neck: if it tires before your abdominals do, stop.",
    ],
    Windmills: [
      "Lie on your back with your arms straight out to the sides and your legs straight.",
      "Lift one leg, keeping it straight, and take it across your body to touch the floor near the opposite hand, letting your hips turn. Keep your shoulders and the other arm on the floor.",
      "Bring the leg back up and down, then do the other side. Alternate for 10 to 20 slow repetitions; the figure shows one side.",
      "Move smoothly, and only as far as your shoulders stay down. This is a mobility drill, not a held stretch.",
    ],
    "Upper_Back-Leg_Grab": [
      "Sit on the floor with your legs straight and together and your knees soft. Lean forward and hug your thighs from underneath with both arms.",
      "Bring your chest down towards your knees. To stretch your middle back as well, pull your back away from your knees as you hug.",
      "Keep your neck relaxed and breathe slowly.",
      "Hold for about 20 to 30 seconds. " + HOLD_END,
    ],
    Seated_Glute: [
      "Sit with your knees bent and your feet on the floor. Cross one ankle over the opposite knee.",
      "The exercise is described with a partner who braces your shoulders as you push back for 10 to 20 seconds, then lets you lean forward further. The figure shows only the forward lean with its own hands on the crossed leg, which gives the same stretch without a partner.",
      "Lean forward from your hips with a long back until you feel the stretch in the buttock of the crossed leg. Keep the crossed foot flexed to protect the knee.",
      "Hold for about 20 to 30 seconds, then swap legs. " + HOLD_END,
    ],
    Standing_Elevated_Quad_Stretch: [
      "Stand about 60 to 90 cm in front of a bench or step, facing away from it. Put one foot back on it, on the instep or the ball of the foot, whichever is more comfortable.",
      "Keep your supporting knee slightly bent and don't let it travel past your toes. Put your hands on your hips and tuck your pelvis under.",
      "Lower your hips until you feel the stretch along the front of the back thigh and hip. Keep your chest tall.",
      "Hold for about 20 to 30 seconds, then swap legs. " + HOLD_END,
    ],
    Front_Leg_Raises: [
      "Stand beside a chair or other support and hold on with one hand. Stand tall on the leg nearer to it.",
      "Swing the other leg forward, keeping it straight, then let it swing back down and behind you as far as you can without leaning.",
      "Repeat 5 to 10 times, a little higher each swing, then switch legs. The figure shows the forward swing and return.",
      "Move smoothly, not with a jerk. This is a warm-up movement before training, not a held stretch.",
    ],
    Side_Leg_Raises: [
      "Stand beside a chair or other support and hold on with one hand. Stand tall on the leg nearer to it.",
      "Keeping the other leg straight, raise it out to the side as far as you can, then swing it back down and let it cross in front of the standing leg.",
      "Repeat the swing 5 to 10 times, increasing the range a little each time, then switch legs.",
      "Move smoothly and keep your trunk upright. This is a warm-up movement before training, not a held stretch.",
    ],
    Chair_Leg_Extended_Stretch: [
      "Sit tall in a chair and hold the sides of the seat.",
      "Lift one leg and straighten the knee, pulling your toes towards you.",
      "Slowly move the leg out to the side as far as you can, then bring it back to the middle and lower it.",
      "Do 5 to 10 repetitions each side, or hold the far position for about 20 seconds. " + HOLD_END,
    ],
    Runners_Stretch: [
      "Stand, then step one leg back and slowly lower your trunk down towards the floor, with your hands on the floor on either side of the front foot.",
      "Keep the front heel on the floor. If it lifts, move the back foot further back. The back knee stays off the floor.",
      "To get more from it, push your hips up towards the ceiling, then gradually lower them again. You feel it in the front of the back hip, and in the back of the front thigh and buttock.",
      "Hold for about 20 to 30 seconds, then swap legs. " + HOLD_END,
    ],
    Groiners: [
      "Start in a push-up position, with your hands under your shoulders and your body in one straight line.",
      "Step or hop both feet forward, to the outside of your hands, and settle into a deep squat with your chest tall and your head up. Press your knees out with your elbows.",
      "Return to the push-up position, and repeat for 10 to 20 repetitions. The figure steps rather than jumps; stepping works the same way and is easier on your wrists.",
      "Move smoothly and keep your hips low in the squat. This is a mobility drill, not a held stretch.",
    ],
  };
  for (const [id, steps] of Object.entries(STEPS)) demos[id].steps = steps;
  return demos;
}
