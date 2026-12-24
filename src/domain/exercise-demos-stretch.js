// Demos for the stretches and foam rolling exercises (John's batch, 2026-12-22). A stretch is moved into and then held:
// `time.hold` (exercise-demos.js) keeps the figure at the far pose for a few seconds of the loop, and each demo's steps say how long
// to hold it for real. What the research supports: stretching for range of motion works at any common dose (a meta-analysis
// found no link between total stretch time or weekly frequency and the gain), foam rolling gives about the same range-of-motion
// gain as stretching for a minute or two, and both should feel like a strong but tolerable pull, not pain. Sources and
// the biomechanics notes: Hypertrophy Evidence Reference, "Exercise form". Same data as exercise-demos.js.
// Lengths: the body is 2 tall, so 1 is about 90 cm.

import { add, sub, scale, dot, cross, unit, length, solveLimb, solvePose, LIMBS } from "./body-rig.js";

const mat = { shape: "box", size: [1.0, 0.02, 2.4], at: [0, 0.01, -0.35], colour: "pad" };

// The figure standing with its arms at its sides: the start of most standing stretches.
const STAND = {
  pelvis: { at: [0, 1.018, -0.03], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
  hand: { at: [0.31, 0.87, 0.06], bar: [0, 0, 1], palm: [-1, 0, 0], free: true }, elbow: [0.4, 0, -1],
  foot: { at: [0.13, 0.105, -0.052], turn: 8 }, knee: [0, 0, 1],
};
// The pelvis at depth z, high enough that a leg whose foot is at ankleZ (flat on the floor) is straight (`bend`: how straight, 1 = fully).
const pelvisOver = (z, ankleZ, pitch = 0, bend = 0.995, x = 0.13) => ({ at: [0, 0.125 + Math.sqrt((0.905 * bend) ** 2 - (z - ankleZ) ** 2 - (0.092 - x) ** 2), z], pitch });
const SIDE_ARM = { at: [0.31, 0.87, 0.06], bar: [0, 0, 1], palm: [-1, 0, 0], free: true };


// ---- how the arms are described ----
// Where the arm goes is a path of key poses (`through`). Each key gives, for the arm on the x > 0 side (`l`) and the one on the
// x < 0 side (`r`, written as if it were on the x > 0 side), where the hand is and which way the upper arm points. The elbow is then
// made to lie that way (a bare "elbow points out" on a straight-line hand path makes the arm flip when the hand passes the shoulder).
let SHOULDER = [0.24, 1.545, -0.045]; // where the shoulder is while the arms of one demo are planned (see `stretch`)
export const setShoulder = (point) => { SHOULDER = point; }; // used by the side-lying demos file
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
  for (const faces of [h.faces ? [h.faces] : [], [before, ...FACES]]) {
    for (const face of faces) {
      const palm = sub(face, scale(fingers, dot(face, fingers)));
      if (length(palm) < 0.5) continue;
      const unitPalm = unit(palm), score = dot(unitPalm, before);
      if (best === null || score > best.score + 1e-9) best = { palm: unitPalm, score };
    }
    if (best !== null) break;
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
    const grip = curveAt(ts, list.map(([h]) => [h.grip ?? 1, 0, 0]), t)[0];
    const here = followForearm({ ...model, at, grip }, pole, before);
    before = here.palm;
    out.push([x, { hand: here.hand, elbow: pole }]);
  }
  return out;
}
const both2 = (l, r) => ({ ...l, other: r });
// The legs along their keys [[t, { foot: { at, turn, pitch }, knee, other: { foot, knee } }], ...], at moment x (as for the arms).
const legAt = (keys, x) => {
  const ts = keys.map(([t]) => t), side = (get) => {
    const foot = get(keys[0][1]).foot, at = curveAt(ts, keys.map(([, k]) => get(k).foot.at), x);
    const num = (name) => curveAt(ts, keys.map(([, k]) => [get(k).foot[name] ?? 0, 0, 0]), x)[0];
    const knee = unit(curveAt(ts, keys.map(([, k]) => unit(get(k).knee)), x));
    return { foot: { ...foot, at, turn: num("turn"), pitch: num("pitch") }, knee };
  };
  const l = side((k) => k), r = side((k) => k.other ?? k);
  return { ...l, other: r };
};
// keys: [[t, l, r], ...] with t the share of the way out (rest is first with t 0, the far pose last with t 1); l and r are
// [hand, dir] for the arm on the x > 0 side and the one on the x < 0 side (written as if it were on the x > 0 side).
// `legs`: keys for the legs the same way, when they have to pass poses on the way.
const armsFrom = (raw, legs = null) => {
  const ts = raw.map(([t]) => t);
  const left = armPath(raw.map(([, l]) => l), ts), right = armPath(raw.map(([, , r]) => r), ts);
  const pose = (n) => {
    const own = both2(left[n][1], right[n][1]);
    if (legs === null) return own;
    const leg = legAt(legs, left[n][0]);
    return { ...own, ...leg, other: { ...own.other, ...leg.other } };
  };
  return { rest: pose(0), far: pose(SAMPLES), through: left.slice(1, -1).map(([t], n) => [t, pose(n + 1)]) };
};
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const merge = (a, b) => { // `b` laid over `a`, part by part
  if (!isObject(a) || !isObject(b)) return b;
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = merge(a[key], value);
  return out;
};

// the common part of every stretch: held at the far pose, nothing to lift
export const stretch = ({ arms, rest = {}, far = {}, ...d }) => {
  const base = merge(merge(STAND, rest), far); // where the shoulder is at the end of the movement, for planning the arms
  SHOULDER = solvePose({ ...base, hand: STAND.hand }).bones["armSwing.l"].to;
  const a = arms ? armsFrom(arms, d.legs ?? null) : {};
  SHOULDER = [0.24, 1.545, -0.045];
  return {
    lowers: false, stance: "standing", effort: {}, equipment: [],
    ...Object.fromEntries(Object.entries(d).filter(([k]) => k !== "extraThrough" && k !== "legs" && k !== "time")),
    time: { out: 2.4, back: 2.4, hold: 4, ...(d.time ?? {}) },
    rest: merge(merge(STAND, rest), a.rest ?? {}), far: merge(far, a.far ?? {}),
    ...(a.through || d.extraThrough ? { through: [...(a.through ?? []), ...(d.extraThrough ?? [])].sort((x, y) => x[0] - y[0]) } : {}),
  };
};
export { hand, armsFrom, merge, STAND };
export function stretchDemos() {
  const demos = {};
  const HD = { frame: "head" }, PV = { frame: "pelvis" };
  const BEHIND_HEAD = hand(0.04, 1.79, -0.11, null, [-1, 0, 0], HD);
  const IN_FRONT = hand(0.2, 1.3, 0.22);
  // Beside and in front of the body, but given in the head's frame (HEAD_MARK in body-rig.js lies 0.05 above the head joint),
  // so these are that much higher than they look
  const IN_FRONT_H = hand(0.2, 1.35, 0.22, undefined, undefined, HD);
  const HANG_H = [hand(0.31, 0.93, 0.06, null, [-1, 0, 0], HD), [0.4, 0, -1]];

  // ---- neck ----
  demos.Chin_To_Chest_Stretch = stretch({
    arms: [[0, HANG_H, HANG_H], [0.3, [IN_FRONT_H, [0.7, -0.5, -0.2]], [IN_FRONT_H, [0.7, -0.5, -0.2]]],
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
  demos.Side_Neck_Stretch = stretch({ time: { back: 1.6 },
    arms: [[0, [hand(0.31, 0.87, 0.06), [0.4, 0, -1]], HANG_H],
      [0.4, [hand(0.31, 0.87, 0.06), [0.4, 0, -1]], [IN_FRONT_H, [0.7, -0.5, -0.2]]],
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
  demos.Behind_Head_Chest_Stretch = stretch({ time: { out: 2.2, back: 1.4 },
    arms: [[0, HANG_H, HANG_H], [0.3, [IN_FRONT_H, [0.7, -0.5, -0.2]], [IN_FRONT_H, [0.7, -0.5, -0.2]]],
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
    arms: [[0, HANG, HIP_FRAME_HANG], [0.3, [IN_FRONT, [0.7, -0.5, -0.2]], [hand(0.25, 1.05, 0.1, null, [-1, 0, 0], { frame: "pelvis" }), [1, 0.1, -0.7]]],
      [0.8, [hand(0.25, 1.75, 0.1), UP_ELBOW], ON_HIP()],
      [1, [hand(0.12, 1.8, -0.04), UP_ELBOW], ON_HIP()]],
    rest: { foot: { at: [0.2, 0.105, -0.052], turn: 8 } },
    far: { twist: { spine: [0, 7], chest: [0, 9], neck: [0, 3] }, pelvis: { at: [0.02, 1.018, -0.03], pitch: 0 } },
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

  // ---- standing legs ----
  const wall = [{ shape: "box", size: [1.8, 2.2, 0.06], at: [0, 1.1, 0.78], colour: "frame" }];
  const WALL_HANDS = (y) => [hand(0.2, y, 0.72, [0, 1, 0]), [0.3, -1, -0.2]];
  const wallArms = (y) => [[0, WALL_HANDS(y), WALL_HANDS(y)], [1, WALL_HANDS(y), WALL_HANDS(y)]];
  // calf stretch, hands on a wall: the back leg is straight and its heel stays down, the front knee is bent
  demos.Calf_Stretch_Hands_Against_Wall = stretch({
    arms: wallArms(1.4),
    rest: {
      pelvis: pelvisOver(0.08, -0.3, 8), foot: { at: [0.13, 0.105, -0.3], turn: 0 }, knee: [0, 0, 1],
      other: { foot: { at: [0.13, 0.105, 0.3], turn: 0 }, knee: [0, 0, 1] },
    },
    far: {
      pelvis: pelvisOver(0.17, -0.3, 24), spine: 0, chest: 0, neck: -10, head: -6,
      other: { foot: { at: [0.13, 0.105, 0.3], turn: 0 }, knee: [0, 0, 1] },
    },
    equipment: wall,
    view: { yaw: -80, tilt: 8, centre: [0, 1.0, 0.3], width: 2.8, height: 2.5 },
    steps: [
      "Stand facing a wall, a little further than an arm's length away, with one foot well behind you and the other forward. Put both hands on the wall at about chest height.",
      "Keep the back leg straight and press its heel into the floor. Bend the front knee and lean towards the wall until you feel the stretch in the calf of the back leg. Your head, hip and back heel should stay in one line.",
      "Point both feet straight at the wall. If your heel lifts, step the foot a little closer.",
      "Hold for about 30 seconds, breathing slowly, then swap legs. A strong pull in the calf is right; pain behind the knee or in the Achilles tendon is not.",
    ],
  });
  // forearms on the wall, both legs back
  demos.Calf_Stretch_Elbows_Against_Wall = stretch({
    arms: [[0, [hand(0.15, 1.45, 0.7, [0, 1, 0]), [0.5, -1, -0.2]], [hand(0.15, 1.45, 0.7, [0, 1, 0]), [0.5, -1, -0.2]]], [1, [hand(0.15, 1.45, 0.7, [0, 1, 0]), [0.5, -1, -0.2]], [hand(0.15, 1.45, 0.7, [0, 1, 0]), [0.5, -1, -0.2]]]],
    rest: { pelvis: pelvisOver(0.05, -0.25, 6), foot: { at: [0.13, 0.105, -0.25], turn: 0 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.105, -0.25], turn: 0 }, knee: [0, 0, 1] } },
    far: { pelvis: pelvisOver(0.2, -0.25, 26), neck: -12, head: -6 },
    equipment: wall,
    view: { yaw: -80, tilt: 8, centre: [0, 1.0, 0.3], width: 2.8, height: 2.5 },
    steps: [
      "Stand facing a wall a couple of feet away, and lean on it on your forearms, with your feet side by side.",
      "Keep both heels on the floor and your legs straight, and let your hips move towards the wall until you feel the stretch in both calves.",
      "Stepping your feet further from the wall makes it stronger, closer makes it easier.",
      "Hold for about 20 to 30 seconds, breathing slowly.",
    ],
  });
  const HIP = (sideHand = "l") => hand(0.186, 1.07, 0.03, [0, 0.85, 0.5], [-1, 0, 0], { frame: "pelvis", free: false, grip: 0.25 });
  const hips = [HIP(), [1, 0.1, -0.7]];
  const hipsBoth = [[0, HANG, HANG], [0.5, [{ ...HIP() }, [1, 0.1, -0.7]], [{ ...HIP() }, [1, 0.1, -0.7]]], [1, [{ ...HIP() }, [1, 0.1, -0.7]], [{ ...HIP() }, [1, 0.1, -0.7]]]];
  demos.Standing_Soleus_And_Achilles_Stretch = stretch({
    arms: hipsBoth,
    rest: { foot: { at: [0.13, 0.105, -0.35], turn: 0 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.105, 0.2], turn: 0 }, knee: [0, 0, 1] }, pelvis: { at: [0, 0.96, -0.1], pitch: 0 } },
    far: { pelvis: { at: [0, 0.86, -0.04], pitch: 6 } },
    view: { yaw: -80, tilt: 8, centre: [0, 0.9, 0], width: 2.4, height: 2.5 },
    steps: [
      "Stand with your feet hip width apart, one foot a little ahead of the other, both pointing forward.",
      "Bend both knees and keep the back heel on the floor, until you feel the stretch low in the calf, just above the heel. Keep your hips level and your chest tall.",
      "Hold for about 20 to 30 seconds, breathing slowly, then swap sides. Bending the knee shifts the stretch from the upper calf to the lower calf and the Achilles tendon.",
    ],
  });

  // heel on a step, toes up, leaning forward from the hips to hold the toes
  const stepBox = [{ shape: "box", size: [0.5, 0.15, 0.4], at: [0, 0.075, 0.5], colour: "pad" }];
  demos.Standing_Gastrocnemius_Calf_Stretch = stretch({
    arms: [[0, HANG, HIP_AT(0.1)], [0.55, [hand(0.2, 0.9, 0.3), [0.5, -1, 0.2]], [hand(0.1, 1.0, 0.0), [1, 0, -0.5]]], [1, [hand(0.16, 0.6, 0.42), [0.5, -1, 0]], [hand(0.1, 0.9, 0.05), [1, 0, -0.5]]]],
    rest: { pelvis: { at: [0, 1.0, -0.1], pitch: 0 }, foot: { at: [0.13, 0.235, 0.4], turn: 0, pitch: -28 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.105, -0.1], turn: 0 }, knee: [0, 0, 1] } },
    far: { pelvis: { at: [0, 0.99, -0.02], pitch: 66 }, spine: 6, chest: 6, neck: 4, head: 2, other: { foot: { at: [0.13, 0.105, -0.1], turn: 0 }, knee: [0, 0, 1] } },
    equipment: [{ shape: "box", size: [0.5, 0.15, 0.4], at: [0, 0.075, 0.4], colour: "pad" }],
    view: { yaw: -85, tilt: 8, centre: [0, 0.8, 0.2], width: 2.6, height: 2.5 },
    steps: [
      "Stand in front of a low step or a stair. Put the heel of one foot on it with the leg straight and your toes pointing up.",
      "Lean forward from your hips, keeping your back straight, and take hold of your toes with your hand. Keep your other knee slightly bent and put your free hand on your thigh or hip.",
      "Pull your toes gently towards your shin until you feel the stretch in the calf and the back of the knee. Don't round your back to reach.",
      "Hold for about 20 to 30 seconds, breathing slowly, then swap legs.",
    ],
  });
  function HIP_AT(y) { return [{ ...HIP() }, [1, 0.1, -0.7]]; }
  demos.Standing_Hamstring_and_Calf_Stretch = stretch({
    arms: [[0, HANG, HIP_AT()], [0.6, [hand(0.2, 0.8, 0.3), [0.5, -1, 0.2]], [{ ...HIP() }, [1, 0.1, -0.7]]], [1, [hand(0.16, 0.5, 0.36), [0.5, -1, 0]], [{ ...HIP() }, [1, 0.1, -0.7]]]],
    rest: { pelvis: { at: [0, 0.97, -0.15], pitch: 0 }, foot: { at: [0.13, 0.14, 0.22], turn: 0, pitch: -30 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.105, -0.2], turn: 0 }, knee: [0, 0, 1] } },
    far: { pelvis: { at: [0, 0.93, -0.1], pitch: 62 }, spine: 6, chest: 6, neck: 4, head: 2 },
    view: { yaw: -85, tilt: 8, centre: [0, 0.8, 0.2], width: 2.6, height: 2.5 },
    steps: [
      "Stand with one foot forward, that heel on the floor, toes pulled up, and the leg straight. Bend your back knee a little. A belt or towel looped round the front foot can do the pulling; the figure uses its hand.",
      "Lean forward from your hips with a straight back until you feel the stretch in the back of the front thigh and the calf.",
      "Pull your toes gently back. If you feel it behind the knee more than in the muscle, ease off.",
      "Hold for about 20 to 30 seconds, breathing slowly, then swap legs.",
    ],
  });
  demos.Standing_Toe_Touches = stretch({
    arms: [[0, HANG, HANG], [1, [hand(0.27, 0.6, 0.22), [0.4, -1, -0.2]], [hand(0.27, 0.6, 0.22), [0.4, -1, -0.2]]]],
    far: { pelvis: { at: [0, 1.0, -0.2], pitch: 80 }, spine: 6, chest: 8, neck: 18, head: 12 },
    time: { out: 3.2, back: 2.2 },
    view: { yaw: -80, tilt: 8, centre: [0, 0.9, 0], width: 2.6, height: 2.5 },
    steps: [
      "Stand with your feet hip width apart and a little space in front and behind you.",
      "Bend forward from your hips, keeping your legs straight but your knees soft, and let your upper body hang down in front of you.",
      "Let your arms and head hang heavy. Don't force your hands to the floor: relaxing into it works better than straining.",
      "Hold for about 10 to 20 seconds, breathing slowly. Come up slowly, rolling up through your back with your head last.",
    ],
  });
  demos.Standing_Hip_Flexors = stretch({
    arms: hipsBoth,
    rest: { pelvis: { at: [0, 0.98, 0.0], pitch: 0 }, foot: { at: [0.13, 0.105, 0.3], turn: 0 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.15, -0.4], turn: 0, pitch: 30 }, knee: [0, 0, 1] } },
    far: { pelvis: { at: [0, 0.82, 0.12], pitch: -6 }, other: { foot: { at: [0.13, 0.2, -0.45], turn: 0, pitch: 55 }, knee: [0, 0, 1] } },
    view: { yaw: -85, tilt: 8, centre: [0, 0.8, 0], width: 2.6, height: 2.4 },
    steps: [
      "Stand tall with one foot in front of the other, a stride apart, and your hands on your hips.",
      "Bend both knees, lift the back heel, and tuck your tailbone under as you press your hips forward and down.",
      "Keep your chest up and don't arch your lower back. You should feel the stretch at the front of the back leg's hip.",
      "Hold for about 20 to 30 seconds, breathing slowly, then swap sides.",
    ],
  });

  // ---- on the floor, on the back ----
  // the hand on the floor (an arm along the side): the start for a hand that later takes hold of a leg
  const FLOOR_HAND = [hand(0.27, 0.056, 0.02, [0, 0, 1], [0, -1, 0], { faces: [0, -1, 0], grip: 0.2 }), [0.2, 0.2, -1]];
  // The body lying on its back with the head towards -z, legs straight towards +z, arms by the sides.
  const SUPINE = {
    pelvis: { at: [0, 0.14, 0], pitch: -90 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    foot: { at: [0.1, 0.13, 0.86], turn: 4, pitch: 20 }, knee: [0, 1, 0],
  };
  const FLOOR_ARMS = [[0, FLOOR_HAND, FLOOR_HAND], [1, FLOOR_HAND, FLOOR_HAND]]; // both hands on the floor by the sides
  const floor = (d) => stretch({ stance: "lying", view: { yaw: -80, tilt: 14, centre: [0, 0.35, 0.1], width: 2.4, height: 1.4 }, equipment: [mat], ...d });
  const KNEE_UP = (x, y, z) => ({ at: [x, y, z], turn: 4 });
  // both knees to the chest, hands holding behind the knees
  // `legThrough`: the poses of the legs on the way (feet slide in with the knees bent, then the knees come up to the chest)
  const legsIn = (t, foot, knee) => [t, { foot, knee, other: { foot, knee } }];
  demos.Hug_Knees_To_Chest = floor({
    arms: [[0, FLOOR_HAND, FLOOR_HAND], [0.5, [hand(0.2, 0.3, -0.2), [1, 0.2, 0]], [hand(0.2, 0.3, -0.2), [1, 0.2, 0]]], [1, [hand(0.14, 0.5, -0.27, null, [-1, 0, 0], { grip: 0.8 }), [1, -0.3, 0.1]], [hand(0.14, 0.5, -0.27, null, [-1, 0, 0], { grip: 0.8 }), [1, -0.3, 0.1]]]],
    rest: { ...SUPINE },
    far: { foot: { at: [0.11, 0.33, 0.12], turn: 4, pitch: 10 }, knee: [0, 0.5, -1], neck: 10, head: 4, chest: 6, other: { foot: { at: [0.11, 0.33, 0.12], turn: 4, pitch: 10 }, knee: [0, 0.5, -1] } },
    legs: [[0, { foot: SUPINE.foot, knee: SUPINE.knee }], [0.4, { foot: { at: [0.1, 0.11, 0.5], turn: 4 }, knee: [0, 1, 0.2] }], [1, { foot: { at: [0.11, 0.33, 0.12], turn: 4, pitch: 10 }, knee: [0, 0.5, -1] }]],
    steps: [
      "Lie on your back and pull both knees up towards your chest.",
      "Hold behind your knees, not over the kneecaps, and draw them gently towards your shoulders until you feel a stretch across your lower back and buttocks.",
      "Keep your head and shoulders relaxed on the floor.",
      "Hold for about 20 to 30 seconds, breathing slowly. Lower your feet to the floor one at a time when you are done.",
    ],
  });

  // where a joint of a planned pose is (`bone` like "shin.l": the knee), for putting a hand on a part of the body
  const jointOf = (pose, bone) => solvePose({ ...merge(STAND, pose), hand: STAND.hand }).bones[bone].to;
  const mirrorX = ([x, y, z]) => [-x, y, z];
  const near = (p, d) => add(p, d);
  const LEG_UP = (foot, knee) => ({ foot, knee });
  // one knee to the chest, both hands round the shin
  {
    const bent = { foot: { at: [0.11, 0.33, 0.12], turn: 4, pitch: 10 }, knee: [0, 0.5, -1] };
    const farPose = { ...SUPINE, ...bent, other: { foot: SUPINE.foot, knee: SUPINE.knee }, neck: 10, head: 4, chest: 6 };
    const kneeL = jointOf(farPose, "shin.l");
    const grab = near(kneeL, [0.0, 0.0, 0.1]);
    demos.One_Knee_To_Chest = floor({
      arms: [[0, FLOOR_HAND, FLOOR_HAND], [0.5, [hand(0.2, 0.3, -0.2), [1, 0.2, 0]], [hand(0.2, 0.3, -0.2), [1, 0.2, 0]]],
        [1, [hand(...grab, null, [-1, 0, 0], { grip: 0.8 }), [1, -0.3, 0.1]], [hand(-grab[0], grab[1], grab[2], null, [-1, 0, 0], { grip: 0.8 }), [1, -0.3, 0.1]]]],
      legs: [[0, { foot: SUPINE.foot, knee: SUPINE.knee, other: { foot: SUPINE.foot, knee: SUPINE.knee } }],
        [0.4, { foot: { at: [0.1, 0.11, 0.5], turn: 4 }, knee: [0, 1, 0.2], other: { foot: SUPINE.foot, knee: SUPINE.knee } }],
        [1, { ...bent, other: { foot: SUPINE.foot, knee: SUPINE.knee } }]],
      rest: { ...SUPINE },
      far: { neck: 10, head: 4, chest: 6 },
      steps: [
        "Lie on your back with one leg straight along the floor.",
        "Pull the other knee up towards your chest, holding just below the knee joint to protect the kneecap, and tug it gently towards your nose.",
        "Keep the straight leg relaxed on the floor and your lower back and head down. You should feel the stretch in the buttock and lower back of the bent leg and the front of the hip of the straight leg.",
        "Hold for about 20 to 30 seconds, breathing slowly, then swap legs.",
      ],
    });
  }

  // a floor stretch from its far pose: `legs` keys, hands as a function of the joints of the far pose, the rest as for `floor`
  const STRAIGHT = { foot: SUPINE.foot, knee: SUPINE.knee };
  const slide = { foot: { at: [0.1, 0.11, 0.5], turn: 4 }, knee: [0, 1, 0.2] }; // knee bent, foot flat: the way into most of them
  const fromFloor = ({ l, r, lift = {}, hands, steps, view, name }) => {
    const farPose = { ...SUPINE, ...l, other: r ?? STRAIGHT, ...lift };
    const targets = hands(farPose, (bone, off = [0, 0, 0]) => add(jointOf(farPose, bone), off));
    const grab = (p, mirror) => [mirror ? -p[0] : p[0], p[1], p[2]];
    const [tl, tr, gl, gr] = [targets.l, targets.r, targets.l && targets.l.grip, targets.r && targets.r.grip];
    const arm = (t, mirror, dirs) => t === undefined ? [FLOOR_HAND[0], FLOOR_HAND[1]] : [hand(...grab(t.at, mirror), null, [-1, 0, 0], { grip: t.grip ?? 0.8 }), t.dir ?? [1, -0.3, 0.1]];
    return floor({
      arms: [[0, FLOOR_HAND, FLOOR_HAND], [0.5, [hand(0.2, 0.3, -0.2), [1, 0.2, 0]], [hand(0.2, 0.3, -0.2), [1, 0.2, 0]]], [1, arm(tl, false), arm(tr, true)]],
      legs: [[0, { ...STRAIGHT, other: STRAIGHT }], [0.4, { ...slide, other: r ? slide : STRAIGHT }], [1, { ...l, other: r ?? STRAIGHT }]],
      rest: { ...SUPINE }, far: lift, ...(view ? { view } : {}), steps,
    });
  };
  // knee across the body, the opposite hand holding it down, the arm of that side out on the floor
  const ACROSS = { foot: { at: [-0.3, 0.2, 0.48], turn: 4 }, knee: [-1, 0.6, 0] };
  demos.Knee_Across_The_Body = fromFloor({
    l: ACROSS,
    hands: (pose, at) => ({ r: { at: at("shin.l", [0.0, -0.02, 0.04]) }, l: undefined }),
    steps: [
      "Lie on your back with one leg straight. Bend the other knee and bring it across your body.",
      "Hold the knee down towards the floor with the opposite hand, and put your other arm out to the side. Turn your head towards that arm if it is comfortable.",
      "The knee doesn't need to touch the floor. Keep both shoulders on the floor.",
      "Hold for about 20 to 30 seconds, breathing slowly, then swap sides.",
    ],
  });
  demos.Lying_Crossover = { ...demos.Knee_Across_The_Body, steps: [
    "Lie on your back with your legs straight. Cross one leg over your body with the knee bent, aiming the knee at the floor on the other side.",
    "The exercise is described with a partner who holds your shoulder down and guides the knee; the figure holds the knee down with its own hand, which works the same way.",
    "Keep both shoulders on the floor. The knee doesn't need to touch the floor.",
    "Hold for about 20 to 30 seconds, breathing slowly, then swap sides.",
  ] };
  // ankle over the other knee ("figure four"), both hands round the lower leg to draw it in
  {
    const rKnee = { foot: { at: [0.11, 0.32, 0.12], turn: 4 }, knee: [0, 0.5, -1] };
    const lCross = { foot: { at: [-0.12, 0.66, -0.06], turn: 4, pitch: 0 }, knee: [1, 0.2, -0.3] };
    const figure = fromFloor({
      l: lCross, r: rKnee,
      lift: { neck: 10, head: 4, chest: 8 },
      hands: (pose, at) => ({ l: { at: at("shin.r", [0.0, 0.0, 0.08]).map((v, i) => (i === 0 ? -v : v)) }, r: { at: at("shin.r", [0.0, 0.0, 0.08]) } }),
      steps: [
        "Lie on your back with your knees bent and your feet flat on the floor. Rest the ankle of one foot on the opposite knee.",
        "Hold behind the thigh of the supporting leg, or round its shin, and draw both legs towards your chest until you feel the stretch in the buttock of the crossed leg.",
        "Relax your neck and shoulders. Keep the crossed foot flexed to protect the knee.",
        "Hold for about 20 to 30 seconds, breathing slowly, then swap legs.",
      ],
    });
    demos.Ankle_On_The_Knee = figure;
    demos.Lying_Glute = { ...figure, steps: [
      "Lie on your back with your knees bent. Lift one leg and rotate it so that the ankle rests over the opposite knee, the lower leg across your body.",
      "The exercise is described with a partner who holds your knee and ankle in place; the figure draws the supporting leg in with its own hands, which works the same way.",
      "Keep the crossed foot flexed to protect the knee, and your neck and shoulders relaxed.",
      "Hold for about 20 to 30 seconds, breathing slowly, then swap legs.",
    ] };
  }

  // ---- leg up, hands behind the thigh ----
  const UP_LEG = { foot: { at: [0.1, 0.9, -0.12], turn: 4, pitch: -20 }, knee: [0, 0.3, -1] };
  const hamstringFrom = (r, steps) => fromFloor({
    l: UP_LEG, r, lift: { neck: 8, head: 2, chest: 10 },
    hands: (pose, at) => ({ l: { at: at("shin.l", [0.05, -0.17, 0.06]), dir: [1, -0.4, 0.2] }, r: { at: at("shin.l", [-0.05, -0.17, 0.06]), dir: [1, -0.4, 0.2] } }),
    steps,
  });
  const HAMSTRING_STEPS = [
    "Lie on your back. Bend one knee with the foot flat on the floor, or keep that leg straight, and lift the other leg towards the ceiling.",
    "Hold behind that thigh, or use a belt or towel round the ball of the foot, and draw the leg gently towards you with the knee as straight as you can keep it.",
    "Press the lower back and the other leg into the floor. Pulling your toes towards you adds to the calf; relaxing them keeps the stretch in the hamstring.",
    "Hold for about 20 to 30 seconds, breathing slowly, then swap legs. You should feel a pull in the muscle, not a sharp pain.",
  ];
  demos.Hamstring_Stretch = hamstringFrom(STRAIGHT, HAMSTRING_STEPS);
  demos["Leg-Up_Hamstring_Stretch"] = hamstringFrom({ foot: { at: [-0.1, 0.105, 0.5], turn: 4 }, knee: [0, 1, 0.2] }, [
    "Lie flat on your back, bend one knee and put that foot flat on the floor to steady your spine.",
    "Lift the other leg and straighten the knee, so that the sole of the foot faces the ceiling or a little beyond. If the hamstring is tight you may not be able to straighten it fully, and that is fine.",
    "Hold behind the thigh, or use a belt round the foot, and draw the leg gently towards you.",
    "Hold for about 20 to 30 seconds, breathing slowly, then swap legs.",
  ]);
  demos.Lying_Hamstring = { ...demos.Hamstring_Stretch, steps: [
    "Lie on your back with your legs straight. Lift one leg towards the ceiling.",
    "The exercise is described with a partner who holds your ankle and braces your leg with a shoulder; the figure holds behind the thigh itself, which works the same way: the leg is brought gently towards the chest.",
    "Keep the other leg flat on the floor and your lower back down.",
    "Hold for about 20 to 30 seconds, breathing slowly, then swap legs.",
  ] };
  // 90/90: the knee bent at a right angle, the leg then straightened to the ceiling (the hands stay behind the thigh)
  {
    const bent90 = { foot: { at: [0.1, 0.6, 0.44], turn: 4, pitch: 0 }, knee: [0, 0.3, -1] };
    const farPose = { ...SUPINE, ...UP_LEG, other: STRAIGHT, neck: 8, head: 2, chest: 10 };
    const t = (bone, off) => add(jointOf(farPose, bone), off);
    const grip = t("shin.l", [0.0, -0.17, 0.06]);
    const hands = [hand(...grip, null, [-1, 0, 0], { grip: 0.8 }), [1, -0.4, 0.2]];
    const handsR = [hand(-grip[0], grip[1], grip[2], null, [-1, 0, 0], { grip: 0.8 }), [1, -0.4, 0.2]];
    demos["90_90_Hamstring"] = floor({
      arms: [[0, hands, handsR], [1, hands, handsR]],
      legs: [[0, { ...bent90, other: STRAIGHT }], [1, { ...UP_LEG, other: STRAIGHT }]],
      rest: { ...SUPINE, neck: 8, head: 2, chest: 10 }, far: {},
      hold: 2, time: { out: 2.0, back: 2.0 },
      steps: [
        "Lie on your back with one leg straight along the floor. Bend the other hip and knee to 90 degrees and hold behind that thigh with your hands.",
        "Straighten the knee, pushing your heel towards the ceiling, and pause briefly at the top. The hands stay behind the thigh and keep it still.",
        "Lower the lower leg back to the starting position under control. Do 10 to 20 slow repetitions.",
        "This is an active stretch for the hamstrings: you feel the pull as the knee straightens, and the leg is not held at the end.",
      ],
    });
  }

  // ---- on hands and knees ----
  const QUAD = { pelvis: { at: [0, 0.55, 0], pitch: 88 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 6, grip: 0.01, foot: { at: [0.12, 0.2, -0.41], turn: 0, pitch: 80 }, knee: [0.1, -1, 0.3] };
  const QUAD_HAND = hand(0.19, 0.075, 0.5, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.01 });
  const QUAD_ARMS = [[0, [QUAD_HAND, [1, 0, -0.1]], [QUAD_HAND, [1, 0, -0.1]]], [1, [QUAD_HAND, [1, 0, -0.1]], [QUAD_HAND, [1, 0, -0.1]]]];
  const mat4 = { shape: "box", size: [0.9, 0.02, 2.6], at: [0, 0.01, -0.15], colour: "pad" };
  const onFours = (d) => stretch({ stance: "plank", view: { yaw: -70, tilt: 14, centre: [0, 0.45, 0.0], width: 2.3, height: 1.4 }, equipment: [mat4], ...d });
  demos.Cat_Stretch = onFours({
    arms: QUAD_ARMS,
    rest: { ...QUAD, spine: -2, chest: -3, neck: -4, head: -2 },
    far: { pelvis: { at: [0, 0.55, 0], pitch: 94 }, spine: 7, chest: 9, neck: 10, head: 6, protract: 12 },
    time: { out: 2.4, back: 2.0 },
    steps: [
      "Start on your hands and knees, with your hands under your shoulders and your knees under your hips.",
      "Pull your belly in and round your whole spine towards the ceiling, tucking your tailbone and letting your head drop.",
      "Press the floor away from you to round your upper back more. You should feel a gentle stretch along your back.",
      "Hold for about 15 seconds, breathing slowly, then return to a flat back. Move slowly: this is not a stretch to force.",
    ],
  });
  // child's pose: sitting back on the heels, the arms reaching forward along the floor
  {
    const kneeling = { pelvis: { at: [0, 0.35, -0.56], pitch: 74 }, spine: 8, chest: 10, neck: 10, head: 8, protract: 10, foot: { at: [0.11, 0.21, -0.62], turn: 0, pitch: 90 }, knee: [0.2, 0.2, 1] };
    demos.Childs_Pose = onFours({
      arms: [[0, [QUAD_HAND, [1, 0, -0.1]], [QUAD_HAND, [1, 0, -0.1]]], [0.55, [hand(0.2, 0.07, 0.55, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.01 }), [1, -0.1, -0.1]], [hand(0.2, 0.07, 0.55, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.01 }), [1, -0.1, -0.1]]], [1, [hand(0.2, 0.06, 0.46, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.01 }), [1, -0.2, -0.1]], [hand(0.2, 0.06, 0.46, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.01 }), [1, -0.2, -0.1]]]],
      rest: { ...QUAD },
      far: kneeling,
      time: { out: 2.6, back: 2.0 },
      view: { yaw: -80, tilt: 12, centre: [0, 0.3, 0.0], width: 2.3, height: 1.3 },
      steps: [
        "Start on your hands and knees, then walk your hands forward in front of you.",
        "Sit your buttocks back towards your heels, letting your chest sink towards the floor and your arms reach forward along it.",
        "Rest your forehead on the floor, and let your whole back relax as you breathe into it. Take your knees wider apart if that is more comfortable.",
        "Stay for about 30 seconds or longer, breathing slowly, then walk your hands back to come up.",
      ],
    });
  }

  // ---- sitting on the floor ----
  const SEAT = {
    pelvis: { at: [0, 0.14, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0,
    foot: { at: [0.1, 0.12, 0.885], turn: 4, pitch: -20 }, knee: [0, 1, 0],
  };
  const seatLong = { foot: SEAT.foot, knee: SEAT.knee };
  const seated = (d) => stretch({ stance: "seated", view: { yaw: -80, tilt: 12, centre: [0, 0.4, 0.3], width: 2.4, height: 1.6 }, equipment: [mat], ...d });
  const SEAT_HAND = [hand(0.27, 0.056, 0.02, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.2 }), [0.2, 0.2, -1]];
  const FOLD = { pelvis: { at: [0, 0.14, 0], pitch: 66 }, spine: 8, chest: 10, neck: 8, head: 6, protract: 6 };
  // a forward fold from the hips with the hands taken to a place found from the far pose
  const fold = ({ l, r, lift = {}, hands, view, steps }) => {
    const farPose = { ...SEAT, ...FOLD, ...l, other: r ?? seatLong, ...lift };
    const at = (bone, off = [0, 0, 0]) => add(jointOf(farPose, bone), off);
    const t = hands(at);
    const arm = (h, mirror) => (h === undefined ? SEAT_HAND : [hand(mirror ? -h.at[0] : h.at[0], h.at[1], h.at[2], null, [-1, 0, 0], { grip: h.grip ?? 0.6 }), h.dir ?? [1, -0.5, 0.1]]);
    return seated({ arms: [[0, SEAT_HAND, SEAT_HAND], [0.5, [hand(0.25, 0.15, 0.35), [1, -0.5, 0]], [hand(0.25, 0.15, 0.35), [1, -0.5, 0]]], [1, arm(t.l, false), arm(t.r, true)]],
      rest: { ...SEAT, ...(r ? { other: r } : {}) }, far: { ...FOLD, ...lift }, ...(view ? { view } : {}), steps });
  };
  demos.Seated_Calf_Stretch = fold({
    l: { foot: { at: [0.1, 0.16, 0.88], turn: 4, pitch: -45 }, knee: [0, 1, 0] },
    r: { foot: { at: [0.2, 0.105, 0.42], turn: 0 }, knee: [0.4, 1, 0] },
    lift: { pelvis: { at: [0, 0.14, 0], pitch: 50 }, spine: 4, chest: 5, neck: 3, head: 2 },
    hands: (at) => ({ l: { at: at("foot.l", [0.0, 0.07, 0.1]), dir: [1, -0.6, 0] }, r: { at: at("foot.l", [0.0, 0.07, 0.1]).map((v, i) => (i === 0 ? -v : v)), dir: [1, -0.6, 0] } }),
    steps: [
      "Sit up tall on a mat with one knee bent and that foot flat on the floor, to steady your trunk.",
      "Straighten the other leg and pull your toes towards you, with a band or towel or with your hand if you can reach.",
      "Keep your knee straight and your back tall. You should feel the stretch in the calf.",
      "Hold for about 10 to 20 seconds, breathing slowly, then swap legs.",
    ],
  });
  demos.Seated_Floor_Hamstring_Stretch = fold({
    l: seatLong,
    r: { foot: { at: [0.1, 0.1, 0.3], turn: 0 }, knee: [1, 0.05, 0] },
    hands: (at) => ({ l: { at: at("foot.l", [0.0, 0.07, 0.1]) }, r: { at: at("foot.l", [0.0, 0.07, 0.1]).map((v, i) => (i === 0 ? -v : v)) } }),
    steps: [
      "Sit on a mat with one leg straight in front of you and the other knee bent out to the side, the foot against your inner thigh.",
      "Lean forward from your hips, with a long back, and reach for the ankle of the straight leg until you feel a stretch in the hamstring.",
      "Don't round your back to reach further: go as far as you can with your chest lifted.",
      "Hold for about 15 seconds, breathing slowly, then swap legs.",
    ],
  });
  demos.Seated_Hamstring = { ...demos.Seated_Floor_Hamstring_Stretch, steps: [
    "Sit with your legs straight in front of you.",
    "Lean forward from your hips and reach towards your feet. The exercise is described with a partner bracing your shoulders as you push back against them; the figure shows the plain stretch, which gave range-of-motion gains that did not differ significantly from partner-assisted stretching in a 2023 meta-analysis.",
    "Keep your back long and don't force it.",
    "Hold for about 20 to 30 seconds, breathing slowly.",
  ] };
  demos.The_Straddle = fold({
    l: { foot: { at: [0.62, 0.12, 0.62], turn: 20, pitch: -20 }, knee: [0, 1, 0] },
    r: { foot: { at: [0.62, 0.12, 0.62], turn: 20, pitch: -20 }, knee: [0, 1, 0] },
    hands: (at) => ({ l: { at: [0.16, 0.06, 0.88], grip: 0.2 }, r: { at: [-0.16, 0.06, 0.88].map((v, i) => (i === 0 ? 0.16 : v)), grip: 0.2 } }),
    steps: [
      "Sit upright with your legs stretched out in front of you in a wide V.",
      "Put your hands on the floor in front of you and walk them forward, leaning from your hips with a long back.",
      "Stop where you feel the stretch along the inside of your thighs and the back of your legs. Keep your knees pointing at the ceiling.",
      "Hold for about 10 to 20 seconds, breathing slowly.",
    ],
  });

  // ---- foam rolling ----
  // The roller lies along x on the floor and stays where it is; the body slides over it. Radius 0.085 (about 15 cm across).
  const ROLLER_R = 0.085;
  const roller = (z, y = ROLLER_R, long = 0.62) => ({ shape: "tube", radius: ROLLER_R, length: long, at: [0, y, z], turn: 0, colour: "frame" });
  const FLAT = (x, y, z) => hand(x, y, z, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.01 });
  const rollOn = (d) => stretch({ stance: "plank", view: { yaw: -80, tilt: 12, centre: [0, 0.4, 0.4], width: 2.6, height: 1.5 }, equipment: [mat4, roller(0)], ...d });
  demos["Quadriceps-SMR"] = (() => {
    const body = (pz) => ({ pelvis: { at: [0, 0.27, pz], pitch: 76 }, spine: 3, chest: 3, neck: -10, head: -6, protract: 4, grip: 0.01,
      foot: { at: [0.1, 0.15, pz - 0.92], turn: 0, pitch: 75 }, knee: [0, 1, 0] });
    const P0 = 0.12, P1 = 0.34, arm = (pz) => [FLAT(0.2, 0.07, pz + 0.78), [0.3, -1, -1]];
    return rollOn({
      arms: [[0, [arm(P0), arm(P0)].flat().slice(0, 2), arm(P0)], [1, arm(P1), arm(P1)]],
      rest: body(P0), far: body(P1),
      time: { out: 3.4, back: 3.4, hold: 0.3 },
      steps: [
      "Lie face down with the roller under your upper thighs, just below your hip bones, and your forearms flat on the floor under your shoulders. Keep your legs straight and lift your feet off the floor, or cross one over the other.",
      "Tighten your stomach so that your lower back doesn't sag, then pull yourself forward on your forearms until the roller is just above your knees, and back again.",
      "Roll slowly, about 2 to 3 cm a second. When you find a tender spot, stay on it for 20 to 30 seconds, breathing out, until it eases. The pressure should feel like a firm, tolerable ache, never sharp pain, and never on a joint or bone.",
      "Spend about 60 to 90 seconds on each muscle, then do the other side. In a 2022 meta-analysis of 20 studies a single bout of foam rolling gave about the same short-term range-of-motion gain as stretching (no significant difference), and most studies used 60 or 90 seconds per muscle. To press harder on one leg, cross the other leg over it.",
    ], 
    });
  })();

  // seated on the floor, leaning back on straight arms, legs lifted onto the roller (hamstrings, calves)
  const lean = ({ y, pitch, hz, legY, legDz, pz }) => ({
    pelvis: { at: [0, y, pz], pitch }, spine: 0, chest: 0, neck: 4, head: 2, shrug: 0, protract: 0, grip: 0.01,
    foot: { at: [0.1, legY, pz + legDz], turn: 4, pitch: -25 }, knee: [0, 1, 0], other: { foot: { at: [0.1, legY, pz + legDz], turn: 4, pitch: -25 }, knee: [0, 1, 0] },
  });
  const behind = (z, dir = [0.5, 0.3, -1]) => [FLAT(0.22, 0.07, z), dir];
  const rollSeated = (d) => stretch({ stance: "seated", view: { yaw: -80, tilt: 10, centre: [0, 0.4, 0.0], width: 3.0, height: 1.6 }, equipment: [mat4, roller(0)], ...d });
  demos["Hamstring-SMR"] = rollSeated({
    arms: [[0, behind(-0.74), behind(-0.74)], [1, behind(-0.74), behind(-0.74)]],
    rest: lean({ y: 0.27, pitch: -50, legY: 0.2, legDz: 0.9, pz: -0.12 }),
    far: lean({ y: 0.27, pitch: -50, legY: 0.2, legDz: 0.9, pz: -0.4 }),
    time: { out: 3.4, back: 3.4, hold: 0.3 }, steps: [
      "Sit on the floor with the roller under your thighs, just below your buttocks. Put your hands on the floor behind you, fingers pointing away from you, and lift your hips off the floor.",
      "Keep your legs straight and lift them off the floor. Roll down towards the back of your knees by walking your hands back, then return.",
      "Roll slowly, about 2 to 3 cm a second. When you find a tender spot, stay on it for 20 to 30 seconds, breathing out, until it eases. The pressure should feel like a firm, tolerable ache, never sharp pain, and never on a joint or bone.",
      "Spend about 60 to 90 seconds on each muscle, then do the other side. In a 2022 meta-analysis of 20 studies a single bout of foam rolling gave about the same short-term range-of-motion gain as stretching (no significant difference), and most studies used 60 or 90 seconds per muscle. To press harder on one leg, cross the other leg over it.",
    ],
  });
  demos["Calves-SMR"] = rollSeated({
    arms: [[0, behind(-1.2), behind(-1.2)], [1, behind(-1.2), behind(-1.2)]],
    rest: lean({ y: 0.36, pitch: -55, legY: 0.25, legDz: 0.895, pz: -0.55 }),
    far: lean({ y: 0.36, pitch: -55, legY: 0.25, legDz: 0.895, pz: -0.82 }),
    time: { out: 3.4, back: 3.4, hold: 0.3 }, steps: [
      "Sit on the floor with the roller under your calves, just above your ankles. Put your hands on the floor behind you and lift your hips high off the floor.",
      "Keep your legs straight and lift them off the floor. Roll up towards the back of your knees by walking your hands back, then return.",
      "Roll slowly, about 2 to 3 cm a second. When you find a tender spot, stay on it for 20 to 30 seconds, breathing out, until it eases. The pressure should feel like a firm, tolerable ache, never sharp pain, and never on a joint or bone.",
      "Spend about 60 to 90 seconds on each muscle, then do the other side. In a 2022 meta-analysis of 20 studies a single bout of foam rolling gave about the same short-term range-of-motion gain as stretching (no significant difference), and most studies used 60 or 90 seconds per muscle. To press harder on one calf, cross the other leg over it.",
    ],
  });
  // foot: one foot on the roller (the x > 0 foot), the other on the floor, hands on the hips
  demos["Foot-SMR"] = stretch({
    arms: hipsBoth,
    rest: { foot: { at: [0.13, 0.27, -0.15], turn: 0, pitch: 10 }, knee: [0, 0, 1], other: { foot: { at: [0.13, 0.105, -0.05], turn: 0 }, knee: [0, 0, 1] } },
    far: { foot: { at: [0.13, 0.25, 0.08], turn: 0, pitch: 5 } },
    equipment: [mat, roller(0.0, ROLLER_R, 0.4)].map((e) => (e === mat ? e : { ...e, at: [0.13, ROLLER_R, 0] })),
    time: { out: 3.0, back: 3.0, hold: 0.3 },
    view: { yaw: -70, tilt: 10, centre: [0, 0.6, 0], width: 2.8, height: 2.3 },
    steps: [
      "Stand with one foot on the roller and the other on the floor. Put your hands on your hips, or rest a hand on a wall for balance.",
      "Let part of your weight onto the foot on the roller and roll it slowly from the ball of the foot to the heel and back, under the arch.",
      "Keep the pressure light to moderate: this is a small, sensitive area. Stay a while on a tender spot, but stop at any sharp pain.",
      "Roll for about 60 to 90 seconds, then do the other foot. The roller works equally well if you sit on a chair and roll the foot under you.",
    ],
  });
  // lying on the back, hips lifted, roller under the lower back or the shoulder blades
  const hipsUp = [FLOOR_HAND[0]];
  demos["Lower_Back-SMR"] = floor({
    arms: [[0, [BEHIND_HEAD, [1, 0.2, 0]], [BEHIND_HEAD, [1, 0.2, 0]]], [1, [BEHIND_HEAD, [1, 0.2, 0]], [BEHIND_HEAD, [1, 0.2, 0]]]],
    rest: { pelvis: { at: [0, 0.27, 0.1], pitch: -74 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, grip: 0.01, foot: { at: [0.1, 0.105, 0.55], turn: 4 }, knee: [0, 1, 0.2] },
    far: { pelvis: { at: [0, 0.27, 0.34], pitch: -74 } },
    equipment: [mat, roller(0)],
    time: { out: 3.0, back: 3.0, hold: 0.3 }, steps: [
      "Lie on your back with the roller under your lower back, just above your hips, your knees bent and your feet flat on the floor. Put your hands behind your head to support it.",
      "Lift your hips slightly and roll a short way up and down with your feet, no further than from your hips to the bottom of your ribs. Keep the roller below your ribs: rolling higher over the unsupported lower ribs puts pressure where it should not be.",
      "Roll slowly, about 2 to 3 cm a second. When you find a tender spot, stay on it for 20 to 30 seconds, breathing out, until it eases. The pressure should feel like a firm, tolerable ache, never sharp pain, and never on a joint or bone. Stop if it hurts or if it makes your back ache afterwards: the lower back is often tender because it is working hard, and a firm lacrosse ball on the muscles beside the spine or a different stretch is a gentler way in.",
      "Spend about 60 to 90 seconds on each muscle, then do the other side. In a 2022 meta-analysis of 20 studies a single bout of foam rolling gave about the same short-term range-of-motion gain as stretching (no significant difference), and most studies used 60 or 90 seconds per muscle.",
    ],
  });
  demos["Rhomboids-SMR"] = floor({
    arms: [[0, [BEHIND_HEAD, [1, 0.2, 0]], [BEHIND_HEAD, [1, 0.2, 0]]], [1, [BEHIND_HEAD, [1, 0.2, 0]], [BEHIND_HEAD, [1, 0.2, 0]]]],
    rest: { pelvis: { at: [0, 0.4, 0.4], pitch: -100 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, grip: 0.01, foot: { at: [0.1, 0.105, 0.8], turn: 4 }, knee: [0, 1, 0.2] },
    far: { pelvis: { at: [0, 0.4, 0.62], pitch: -100 } },
    equipment: [mat, roller(0)],
    time: { out: 3.0, back: 3.0, hold: 0.3 }, steps: [
      "Lie on your back with the roller under your shoulder blades, your knees bent and your feet flat on the floor. Lift your hips off the floor and support your head with your hands, or cross your arms over your chest to open the space between the shoulder blades.",
      "Roll a short way up and down the middle of your back, from the top of your shoulder blades to the bottom of them, using your feet to push and pull yourself.",
      "Roll slowly, about 2 to 3 cm a second. When you find a tender spot, stay on it for 20 to 30 seconds, breathing out, until it eases. The pressure should feel like a firm, tolerable ache, never sharp pain, and never on a joint or bone. Keep your neck relaxed and don't let your head drop back.",
      "Spend about 60 to 90 seconds on each muscle, then do the other side. In a 2022 meta-analysis of 20 studies a single bout of foam rolling gave about the same short-term range-of-motion gain as stretching (no significant difference), and most studies used 60 or 90 seconds per muscle.",
    ],
  });
  const PIRI = (pz) => ({
    pelvis: { at: [0, 0.27, pz], pitch: -30 }, spine: 0, chest: 0, neck: 2, head: 0, shrug: 0, protract: 0, grip: 0.01,
    foot: { at: [-0.1, 0.56, pz + 0.38], turn: 0, pitch: 0 }, knee: [1, 0.3, -0.1],
    other: { foot: { at: [0.13, 0.105, pz + 0.58], turn: 0 }, knee: [0, 1, 0.1] },
  });
  demos["Piriformis-SMR"] = stretch({
    stance: "seated", view: { yaw: -70, tilt: 10, centre: [0, 0.4, 0.0], width: 2.6, height: 1.6 },
    arms: [[0, behind(-0.28, [0.4, 0.3, -1]), behind(-0.28, [0.4, 0.3, -1])], [1, behind(-0.28, [0.4, 0.3, -1]), behind(-0.28, [0.4, 0.3, -1])]],
    rest: PIRI(-0.1), far: PIRI(0.1),
    equipment: [mat, roller(0)],
    time: { out: 3.0, back: 3.0, hold: 0.3 }, steps: [
      "Sit on the roller with your hands on the floor behind you. Cross one ankle over the opposite knee, and lean a little towards the side of the crossed leg, so that the roller is under that buttock.",
      "Roll a short way back and forth, so that the roller moves across the deep buttock muscle, behind the hip joint. Keep the other foot flat on the floor and use it to control the pressure.",
      "Roll slowly, about 2 to 3 cm a second. When you find a tender spot, stay on it for 20 to 30 seconds, breathing out, until it eases. The pressure should feel like a firm, tolerable ache, never sharp pain, and never on a joint or bone. Avoid rolling onto the sit bone or the bone at the base of the spine.",
      "Spend about 60 to 90 seconds on each muscle, then do the other side. In a 2022 meta-analysis of 20 studies a single bout of foam rolling gave about the same short-term range-of-motion gain as stretching (no significant difference), and most studies used 60 or 90 seconds per muscle.",
    ],
  });
  return demos;
}
