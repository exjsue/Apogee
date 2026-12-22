// Demos for the stretches and foam rolling exercises (John's batch, 2026-12-22). A stretch is moved into and then held:
// `hold` (exercise-demos.js) keeps the figure at the far pose for a few seconds of the loop, and each demo's steps say how long
// to hold it for real. What the research supports: stretching for range of motion works at any common dose (a meta-analysis
// found no link between total stretch time or weekly frequency and the gain), foam rolling gives about the same range-of-motion
// gain as stretching for a minute or two, and both should feel like a strong but tolerable pull, not pain. Sources and
// the biomechanics notes: Hypertrophy Evidence Reference, "Exercise form". Same data as exercise-demos.js.
// Lengths: the body is 2 tall, so 1 is about 90 cm.

import { add, sub, scale, dot, cross, unit, length, solveLimb, LIMBS } from "./body-rig.js";

const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };

// The figure standing with its arms at its sides: the start of most standing stretches.
const STAND = {
  pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
  hand: { at: [0.31, 0.87, 0.06], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, 0, -1],
  foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1],
};
const SIDE_ARM = { at: [0.31, 0.87, 0.06], bar: [0, 0, 1], palm: [-1, 0, 0], free: true };


// ---- how the arms are described ----
// Where the arm goes is a path of key poses (`through`). Each key gives, for the arm on the x > 0 side (`l`) and the one on the
// x < 0 side (`r`, written as if it were on the x > 0 side), where the hand is and which way the upper arm points. The elbow is then
// made to lie that way (a bare "elbow points out" on a straight-line hand path makes the arm flip when the hand passes the shoulder).
const SHOULDER = [0.24, 1.545, -0.045];
const poleOf = (hand, dir) => { // the part of the wanted upper-arm direction that is at right angles to the line from shoulder to hand
  const line = unit(sub(hand.at, SHOULDER)), want = unit(dir), side = sub(want, scale(line, dot(want, line)));
  return length(side) < 0.2 ? add(side, scale([0, -1, 0], 0.5)) : side;
};
// `bar` null: chosen by armsFrom, at right angles to the forearm (a free hand whose bar lies along the forearm flips).
const hand = (x, y, z, bar = null, palm = [-1, 0, 0], more = {}) => ({ at: [x, y, z], bar, palm, free: true, ...more });
const HANG = [hand(0.31, 0.87, 0.06), [0.4, 0, -1]];
const FACES = [[-1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 1, 0], [0, 0, -1], [1, 0, 0]];
const WRIST_BACK = 0.095; // from the middle of the palm back to the wrist
// A hand whose bar and palm follow the forearm, worked out here and not by the free hand of the rig (which turns the hand in
// rounds and can jump): `palm` faces `before` as nearly as the forearm allows. `pole`: the elbow's direction, already chosen.
function followForearm(h, pole, before) {
  let r = solveLimb(SHOULDER, h.at, LIMBS.arm, LIMBS.fore, pole);
  for (let round = 0; round < 2; round++) {
    const fingers = unit(sub(h.at, r.middle));
    r = solveLimb(SHOULDER, sub(h.at, scale(fingers, WRIST_BACK)), LIMBS.arm, LIMBS.fore, pole);
  }
  const fingers = unit(sub(h.at, r.middle));
  let best = null;
  for (const face of h.faces ? [h.faces] : [before, ...FACES]) {
    const palm = sub(face, scale(fingers, dot(face, fingers)));
    if (length(palm) < 0.5) continue;
    const unitPalm = unit(palm), score = dot(unitPalm, before);
    if (best === null || score > best.score + 1e-9) best = { palm: unitPalm, score };
  }
  const { faces, ...rest } = h;
  return { hand: { ...rest, bar: unit(cross(best.palm, fingers)), palm: best.palm, free: false }, palm: best.palm };
}
// A smooth curve through numbers or vectors at moments `ts` (Catmull-Rom, tangents from the neighbours).
const curveAt = (ts, values, t) => {
  let i = 0;
  while (i < ts.length - 2 && t > ts[i + 1]) i++;
  const [t0, t1] = [ts[i], ts[i + 1]], u = (t - t0) / (t1 - t0);
  const tangent = (n) => {
    const [a, b] = [Math.max(0, n - 1), Math.min(ts.length - 1, n + 1)];
    return scale(sub(values[b], values[a]), (t1 - t0) / (ts[b] - ts[a]));
  };
  const [m0, m1, p0, p1] = [tangent(i), tangent(i + 1), values[i], values[i + 1]];
  const [h00, h10, h01, h11] = [2 * u ** 3 - 3 * u ** 2 + 1, u ** 3 - 2 * u ** 2 + u, -2 * u ** 3 + 3 * u ** 2, u ** 3 - u ** 2];
  return add(add(scale(p0, h00), scale(m0, h10)), add(scale(p1, h01), scale(m1, h11)));
};
const SAMPLES = 14, ELBOW_TURN = 14; // the most that the elbow's plane may turn between two samples, degrees
// One arm along its keys [[hand, dir], ...] (at moments `ts`) as a list of [t, { hand, elbow }] from t = 0 to 1, in small steps.
// The elbow goes where `dir` wants it, but its plane (about the line from shoulder to hand) turns smoothly: no flips.
function armPath(list, ts) {
  const out = [];
  let before = [-1, 0, 0], reference = null, angle = 0;
  for (let n = 0; n <= SAMPLES; n++) {
    const x = n / SAMPLES, t = x + 0.45 * (x * x * (3 - 2 * x) - x); // the arm eases in and out a little more than the rest of the body
    const at = curveAt(ts, list.map(([h]) => h.at), t), dir = unit(curveAt(ts, list.map(([, d]) => unit(d)), t));
    const line = unit(sub(at, SHOULDER));
    const seed = reference ?? unit(cross(line, [0, 0, 1]));
    const e1 = unit(sub(seed, scale(line, dot(seed, line)))), e2 = cross(line, e1);
    reference = e1;
    const want = sub(dir, scale(line, dot(dir, line)));
    if (length(want) > 0.12) {
      let turn = Math.atan2(dot(want, e2), dot(want, e1)) - angle;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const limit = ELBOW_TURN * Math.PI / 180;
      angle += n === 0 ? turn : Math.max(-limit, Math.min(limit, turn));
    }
    const pole = add(scale(e1, Math.cos(angle)), scale(e2, Math.sin(angle)));
    const model = list[Math.max(0, ts.findIndex((x) => x >= t - 1e-9))][0];
    const here = followForearm({ ...model, at }, pole, before);
    before = here.palm;
    out.push([x, { hand: here.hand, elbow: pole }]);
  }
  return out;
}
const both2 = (l, r) => ({ ...l, other: r });
// keys: [[t, l, r], ...] with t the share of the way out (rest is first with t 0, the far pose last with t 1); l and r are
// [hand, dir] for the arm on the x > 0 side and the one on the x < 0 side (written as if it were on the x > 0 side).
const armsFrom = (raw) => {
  const ts = raw.map(([t]) => t);
  const left = armPath(raw.map(([, l]) => l), ts), right = armPath(raw.map(([, , r]) => r), ts);
  const pose = (n) => both2(left[n][1], right[n][1]);
  return { rest: pose(0), far: pose(SAMPLES), through: left.slice(1, -1).map(([t], n) => [t, pose(n + 1)]) };
};
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const merge = (a, b) => { // `b` laid over `a`, part by part
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

export function stretchDemos() {
  const demos = {};
  // the common part of every stretch: held at the far pose, nothing to lift
  const stretch = ({ arms, rest = {}, far = {}, ...d }) => {
    const a = arms ? armsFrom(arms) : {};
    return {
      lowers: false, stance: "standing", effort: {}, time: { out: 2.2, back: 1.6 }, hold: 4, equipment: [],
      ...d,
      rest: merge(merge(STAND, a.rest ?? {}), rest), far: merge(a.far ?? {}, far),
      ...(a.through ? { through: a.through } : {}),
    };
  };

  const HD = { frame: "head" }, PV = { frame: "pelvis" };
  const BEHIND_HEAD = hand(0.04, 1.79, -0.11, null, [-1, 0, 0], HD);
  const IN_FRONT = hand(0.2, 1.3, 0.22);
  const HANG_H = [hand(0.31, 0.87, 0.06, null, [-1, 0, 0], HD), [0.4, 0, -1]];

  // ---- neck ----
  demos.Chin_To_Chest_Stretch = stretch({
    arms: [[0, HANG_H, HANG_H], [0.3, [{ ...IN_FRONT, ...HD }, [0.7, -0.5, -0.2]], [{ ...IN_FRONT, ...HD }, [0.7, -0.5, -0.2]]],
      [0.65, [hand(0.3, 1.72, 0.1, null, [-1, 0, 0], HD), [0.8, 0.1, 0.5]], [hand(0.3, 1.72, 0.1, null, [-1, 0, 0], HD), [0.8, 0.1, 0.5]]],
      [1, [BEHIND_HEAD, [0.3, 0.2, 0.9]], [BEHIND_HEAD, [0.3, 0.2, 0.9]]]],
    far: { neck: 26, head: 18 },
    view: { yaw: -60, tilt: 8, centre: [0, 1.1, 0], width: 2.4, height: 2.7 },
    steps: [
      "Stand or sit tall with your shoulders relaxed and down.",
      "Let your chin drop slowly towards your chest until you feel a pull along the back of your neck.",
      "If you want more, rest your fingertips on the back of your head and let their weight add a little. Don't pull.",
      "Hold for about 30 seconds, breathing slowly. The stretch should feel strong but never painful, and never cause tingling or numbness in your arms.",
    ],
  });
  // head to the side; the hand on that side rests over the head (the x < 0 hand), the other arm hangs
  const OVER_HEAD = hand(-0.05, 1.95, 0.02, null, [-1, 0, 0], HD);
  demos.Side_Neck_Stretch = stretch({
    arms: [[0, [hand(0.31, 0.87, 0.06), [0.4, 0, -1]], [hand(0.31, 0.87, 0.06, null, [-1, 0, 0], HD), [0.4, 0, -1]]],
      [0.4, [hand(0.31, 0.87, 0.06), [0.4, 0, -1]], [{ ...IN_FRONT, ...HD }, [0.7, -0.5, -0.2]]],
      [0.75, [hand(0.31, 0.87, 0.06), [0.4, 0, -1]], [hand(0.2, 1.75, 0.12, null, [-1, 0, 0], HD), [0.9, 0.2, 0.3]]],
      [1, [hand(0.33, 0.86, 0.06), [0.4, 0, -1]], [OVER_HEAD, [0.8, 0.4, -0.1]]]],
    far: { twist: { neck: [0, 14], head: [0, 12] } },
    rest: { twist: { neck: [0, 0], head: [0, 0] } },
    view: { yaw: 10, tilt: 6, centre: [0, 1.1, 0], width: 2.4, height: 2.7 },
    steps: [
      "Stand or sit tall with your shoulders relaxed and down.",
      "Tilt your head to one side, ear towards your shoulder, without lifting the shoulder to meet it.",
      "For more, rest your hand on the side of your head and let its weight add a little. Let the other arm hang and reach it towards the floor.",
      "Hold for about 30 seconds, then do the other side. Stop if you feel tingling, numbness or sharp pain.",
    ],
  });

  // ---- arms ----
  const UP_ELBOW = [0.5, 0.7, 0.25];
  const TRI_L = hand(0.2, 1.68, -0.16);
  const TRICEPS_ARMS = [[0, HANG, HANG], [0.22, [IN_FRONT, [0.7, -0.5, -0.2]], [hand(0.1, 1.2, 0.2), [0.8, -0.6, -0.2]]],
      [0.45, [hand(0.28, 1.62, 0.16), [0.7, 0.2, 0.1]], [hand(-0.05, 1.4, 0.24), [0.5, -0.7, -0.2]]],
      [0.65, [hand(0.3, 1.9, 0.02), UP_ELBOW], [hand(-0.1, 1.55, 0.25), [0.4, -0.7, -0.2]]],
      [0.84, [hand(0.25, 1.88, -0.14), UP_ELBOW], [hand(-0.3, 1.8, 0.05), [0.3, -0.6, -0.2]]],
      [1, [TRI_L, UP_ELBOW], [hand(-0.36, 1.86, 0.0), [0.2, -0.5, 0.3]]]];
  const triceps = stretch({
    arms: TRICEPS_ARMS,
    view: { yaw: 40, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Stand tall. Lift one arm, bend the elbow and reach your hand down the middle of your back, with your elbow pointing at the ceiling beside your ear.",
      "Take hold of that elbow with your other hand and gently press it back and down until you feel a stretch along the back of your upper arm.",
      "Keep your ribs down and don't arch your lower back or push your head forward.",
      "Hold for about 30 seconds, breathing slowly, then swap arms. It should feel like a strong pull, never a sharp pain in the shoulder.",
    ],
  });
  demos.Triceps_Stretch = triceps;
  demos.Overhead_Triceps = { ...triceps, steps: [
    "Sit or stand tall. Lift one arm, bend the elbow and reach your hand down the middle of your back, with your elbow pointing at the ceiling beside your ear.",
    "The exercise is described with a partner who holds your elbow and wrist; the figure shows it alone, with its other hand on that elbow. A partner works the same way: they press the elbow gently back and down.",
    "Keep your ribs down and don't arch your lower back. Plain static stretching gave range-of-motion gains that did not differ significantly from partner-assisted (PNF) stretching in a 2023 meta-analysis, so you don't need the partner.",
    "Hold for about 30 seconds, breathing slowly, then swap arms. Stop if the pull turns into sharp pain.",
  ] };
  demos.Tricep_Side_Stretch = stretch({
    arms: [[0, HANG, HANG], [0.35, [IN_FRONT, [0.7, -0.5, -0.2]], [hand(0.1, 1.2, 0.2), [0.8, -0.6, -0.2]]],
      [0.7, [hand(-0.05, 1.5, 0.3), [-0.3, 0.2, 1]], [hand(-0.05, 1.5, 0.25), [0.6, -0.5, -0.3]]],
      [1, [hand(-0.15, 1.62, -0.05), [-0.6, 0.3, 0.8]], [hand(-0.03, 1.68, 0.17), [0.5, -0.3, -0.2]]]],
    view: { yaw: -35, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Stand tall. Bring one arm across your body and bend the elbow, so that your hand reaches over the opposite shoulder.",
      "Hold that elbow with your other hand and gently draw it across and back until you feel the stretch along the back of the upper arm.",
      "Keep your shoulders down and your chest facing forward.",
      "Hold for about 30 seconds, breathing slowly, then swap arms.",
    ],
  });
  const BEHIND = hand(0.05, 1.05, -0.3);
  demos.Standing_Biceps_Stretch = stretch({
    arms: [[0, HANG, HANG], [0.45, [hand(0.2, 0.95, -0.12), [0.4, -1, -0.5]], [hand(0.2, 0.95, -0.12), [0.4, -1, -0.5]]], [1, [BEHIND, [0.3, -0.2, -1]], [BEHIND, [0.3, -0.2, -1]]]],
    far: { chest: -4, neck: -3, protract: -10 },
    view: { yaw: 140, tilt: 10, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Stand tall and clasp your hands behind your back, palms together, then turn them so that your palms face down.",
      "Straighten your arms and lift them up behind you until you feel a stretch along the front of your upper arms and chest.",
      "Keep your chest lifted and don't lean forward to make the arms go higher.",
      "Hold for about 30 seconds, breathing slowly.",
    ],
  });
  demos.Shoulder_Stretch = stretch({
    arms: [[0, HANG, HANG], [0.4, [hand(0.0, 1.3, 0.3), [0, -0.5, 1]], [hand(0.1, 1.25, 0.2), [0.8, -0.5, 0.2]]],
      [1, [hand(-0.22, 1.5, 0.3), [0, -0.5, 1]], [hand(-0.01, 1.52, 0.13), [0.8, -0.5, 0.2]]]],
    far: { protract: 8 },
    view: { yaw: -30, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Stand tall. Reach one arm straight across your chest at shoulder height.",
      "Hold it just above the elbow with your other hand and draw it gently towards you until you feel the stretch in the back of that shoulder.",
      "Keep both shoulders down and your chest facing forward.",
      "Hold for about 30 seconds, breathing slowly, then swap arms.",
    ],
  });

  // ---- chest and front of the shoulder ----
  const behindHeadElbows = [0.9, 0, -0.4];
  demos.Behind_Head_Chest_Stretch = stretch({
    arms: [[0, HANG_H, HANG_H], [0.3, [{ ...IN_FRONT, ...HD }, [0.7, -0.5, -0.2]], [{ ...IN_FRONT, ...HD }, [0.7, -0.5, -0.2]]],
      [0.65, [hand(0.3, 1.72, 0.1, null, [-1, 0, 0], HD), [0.8, 0.1, 0.5]], [hand(0.3, 1.72, 0.1, null, [-1, 0, 0], HD), [0.8, 0.1, 0.5]]],
      [1, [BEHIND_HEAD, behindHeadElbows], [BEHIND_HEAD, behindHeadElbows]]],
    far: { protract: -12, chest: -4 },
    view: { yaw: 35, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Sit or stand tall with your fingers laced behind your head and your elbows pointing forward.",
      "Open your elbows out and back, squeezing your shoulder blades together, until you feel a stretch across your chest and the front of your shoulders.",
      "The exercise is described with a partner holding your elbows back; the figure shows it alone. Keep your ribs down and don't arch your lower back.",
      "Hold for about 30 seconds, breathing slowly.",
    ],
  });
  const LOW_BACK = hand(0.1, 1.07, -0.14);
  demos.Elbows_Back = stretch({
    arms: [[0, HANG, HANG], [0.5, [hand(0.2, 1.0, -0.1), [1, -0.2, -0.4]], [hand(0.2, 1.0, -0.1), [1, -0.2, -0.4]]], [1, [LOW_BACK, [0.5, 0, -1]], [LOW_BACK, [0.5, 0, -1]]]],
    far: { protract: -12, chest: -3 },
    view: { yaw: 130, tilt: 10, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Stand tall with your hands on your lower back, fingers pointing down and elbows out to the sides.",
      "Gently draw your elbows back, as if trying to touch them together, until you feel a stretch across your chest.",
      "Keep your ribs down and don't lean back from your lower back.",
      "Hold for about 30 seconds, breathing slowly.",
    ],
  });
  const POLE = [{ shape: "tube", radius: 0.014, length: 1.5, on: "hands", colour: "steel" }];
  demos.Chest_And_Front_Of_Shoulder_Stretch = stretch({
    arms: [[0, [hand(0.5, 1.15, 0.22), [0.4, -1, 0]], [hand(0.5, 1.15, 0.22), [0.4, -1, 0]]],
      [1, [hand(0.6, 1.78, -0.42), [0.3, 0.3, -1]], [hand(0.6, 1.78, -0.42), [0.3, 0.3, -1]]]],
    far: { neck: 2 },
    arc: { hand: [0.24, 1.545, -0.045] },
    equipment: POLE,
    time: { out: 2.6, back: 1.8 },
    view: { yaw: -50, tilt: 10, centre: [0, 1.1, 0], width: 2.8, height: 2.9 },
    steps: [
      "Stand tall holding a broomstick or light bar in front of your thighs, palms down, hands wider than your shoulders.",
      "Keeping your arms straight, lift the pole up and back over your head, as far as you can without your back arching or your ribs flaring.",
      "Take your hands wider if it is hard. The stretch should be in your chest and the front of your shoulders.",
      "Hold for about 20 to 30 seconds at the end of your range, breathing slowly, then bring the pole back the same way.",
    ],
  });
  const CLASP = hand(0.03, 1.5, 0.64);
  demos.Upper_Back_Stretch = stretch({
    arms: [[0, HANG, HANG], [0.5, [hand(0.1, 1.35, 0.4), [0.4, -1, -0.1]], [hand(0.1, 1.35, 0.4), [0.4, -1, -0.1]]],
      [1, [CLASP, [0.4, -0.4, -0.1]], [CLASP, [0.4, -0.4, -0.1]]]],
    far: { protract: 16, chest: 10, spine: 4, neck: 6, head: 4 },
    view: { yaw: -70, tilt: 8, centre: [0, 1.1, 0.1], width: 2.6, height: 2.8 },
    steps: [
      "Stand tall and clasp your fingers together with your thumbs pointing down.",
      "Reach your hands forward and round your upper back, letting your shoulder blades spread apart and your head drop between your arms.",
      "Push your hands away from you until you feel the stretch between and across your shoulder blades.",
      "Hold for about 30 seconds, breathing into your back, then release.",
    ],
  });
  const OVERHEAD = hand(0.04, 2.06, 0.3);
  demos.Overhead_Stretch = stretch({
    arms: [[0, HANG, HANG], [0.45, [hand(0.04, 1.55, 0.42), [0.5, -0.7, 0]], [hand(0.04, 1.55, 0.42), [0.5, -0.7, 0]]], [1, [OVERHEAD, [0.5, -0.3, 0.1]], [OVERHEAD, [0.5, -0.3, 0.1]]]],
    far: { neck: -2, head: -2 },
    view: { yaw: -30, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 3.0 },
    steps: [
      "Stand tall with your fingers laced together and your palms facing the ceiling.",
      "Reach your arms up over your head, keeping your shoulders down away from your ears.",
      "Pull your tailbone down and keep your ribs in so that your back does not arch; feel the stretch along both sides of your body.",
      "Hold for about 20 to 30 seconds, breathing slowly.",
    ],
  });
  demos.Overhead_Lat = stretch({
    arms: TRICEPS_ARMS,
    view: { yaw: 20, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Sit or stand tall. Lift one arm, bend the elbow and reach your hand down your back, elbow beside your ear.",
      "Hold the elbow with your other hand and draw it gently back and across, until you feel a stretch down the side of your ribs and the back of your arm.",
      "The exercise is described with a partner holding your elbow and wrist; the figure shows it alone. Keep your chest facing forward and your ribs down.",
      "Hold for about 30 seconds, breathing slowly, then swap arms.",
    ],
  });
  const ON_HIP = (side = "l") => [hand(0.186, 1.07, 0.03, null, [-1, 0, 0], { frame: "pelvis", free: false, grip: 0.25 }), [1, 0.1, -0.7]];
  const HIP_FRAME_HANG = [hand(0.31, 0.87, 0.06, null, [-1, 0, 0], { frame: "pelvis" }), [0.4, 0, -1]];
  demos.Standing_Lateral_Stretch = stretch({
    arms: [[0, HANG, HIP_FRAME_HANG], [0.4, [IN_FRONT, [0.7, -0.5, -0.2]], [hand(0.25, 1.05, 0.1, null, [-1, 0, 0], { frame: "pelvis" }), [1, 0.1, -0.7]]],
      [0.75, [hand(0.25, 1.75, 0.1), [0.2, 0.9, 0.4]], ON_HIP()],
      [1, [hand(0.06, 1.9, 0.02), [0.25, 0.9, 0.35]], ON_HIP()]],
    rest: { foot: { at: [0.2, 0.105, -0.052], turn: 8 } },
    far: { twist: { spine: [0, 10], chest: [0, 14], neck: [0, 4] }, pelvis: { at: [0.03, 1.018, -0.03], pitch: 0 } },
    view: { yaw: -10, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 2.9 },
    steps: [
      "Stand with your feet a little wider than your hips and your knees slightly bent. Put one hand on your hip and lift the other arm, hand resting behind your head.",
      "Lean your upper body to the side, away from the raised arm, as if between two panes of glass: don't twist or lean forward.",
      "Stop when you feel the stretch along the raised arm's side of your ribs and waist.",
      "Hold for about 20 to 30 seconds, breathing slowly, then come back up and do the other side.",
    ],
  });
  const HIPS_BOTH = [ON_HIP(), ON_HIP()];
  demos.Middle_Back_Stretch = stretch({
    arms: [[0, ...HIPS_BOTH], [1, ...HIPS_BOTH]],
    far: { twist: { pelvis: [4, 0], spine: [6, 0], chest: [30, 0], neck: [6, 0], head: [8, 0] } },
    rest: { twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0], neck: [0, 0], head: [0, 0] } },
    view: { yaw: -20, tilt: 25, centre: [0, 1.1, 0], width: 2.6, height: 2.9 },
    steps: [
      "Stand with your feet shoulder width apart and your hands on your hips.",
      "Twist your upper body to one side, turning your ribs and shoulders first and letting your head follow, keeping your hips facing forward.",
      "Stop when you feel the stretch through your mid-back and waist. Don't force the twist with your hands.",
      "Hold for about 10 to 15 seconds, breathing slowly, then twist to the other side.",
    ],
  });
  demos.Shoulder_Raise = stretch({
    far: { shrug: 14, neck: 2, hand: hand(0.31, 0.9, 0.06, [0, 0, 1]) },
    time: { out: 1.2, back: 1.6 }, hold: 1.5,
    view: { yaw: -20, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Stand tall with your arms relaxed at your sides.",
      "Raise both shoulders up towards your ears, as high as they comfortably go, and hold for a moment.",
      "Let them drop slowly back down, completely relaxed.",
      "Repeat for 8 to 10 slow repetitions. This is a loosening movement, not a strong stretch.",
    ],
  });
  demos.Dynamic_Back_Stretch = stretch({
    arms: [[0, HANG, HANG], [0.3, [hand(0.27, 1.2, 0.4), [0, -0.5, -1]], [hand(0.27, 1.2, 0.4), [0, -0.5, -1]]],
      [0.6, [hand(0.27, 1.62, 0.5), [0, -0.5, -1]], [hand(0.27, 1.62, 0.5), [0, -0.5, -1]]],
      [1, [hand(0.25, 2.0, 0.3), [0.5, -0.2, -1]], [hand(0.25, 2.0, 0.3), [0.5, -0.2, -1]]]],
    far: { shrug: 4 },
    time: { out: 1.0, back: 1.0 }, hold: 0.3,
    view: { yaw: -45, tilt: 8, centre: [0, 1.1, 0], width: 2.6, height: 3.0 },
    steps: [
      "Stand with your feet shoulder width apart.",
      "Keeping your arms straight, swing them forward and up. Go a little higher on each swing until your arms are above your head.",
      "Let them swing back down. Do 5 to 10 swings, moving smoothly without jerking.",
      "This is a warm-up movement for before training, not a held stretch.",
    ],
  });
  demos.Dynamic_Chest_Stretch = stretch({
    rest: { hand: hand(0.03, 1.5, 0.55, [-1, 0, 0]), elbow: [0, -1, 0] },
    far: { hand: hand(0.7, 1.45, -0.28, [0, 0, 1]), elbow: [0, -1, 0], protract: -8, chest: -2 },
    arc: { hand: [0.24, 1.5, -0.04] },
    time: { out: 0.9, back: 0.9 }, hold: 0.3,
    view: { yaw: -35, tilt: 25, centre: [0, 1.1, 0], width: 2.6, height: 2.8 },
    steps: [
      "Stand with your feet shoulder width apart and your arms straight out in front of you at shoulder height, hands together.",
      "Swing your arms wide and back as far as is comfortable, opening your chest, then bring them back together.",
      "Do 5 to 10 swings, a little further each time, moving smoothly without jerking.",
      "This is a warm-up movement for before training, not a held stretch.",
    ],
  });
  return demos;
}
