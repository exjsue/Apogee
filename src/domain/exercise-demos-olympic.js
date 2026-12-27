// The Olympic lifts: cleans, snatches, jerks and the drills for them. Pure.
// They are far faster than anything else here and never come back the way they went, so each one is written down as what the body does at every
// moment, in real seconds, and only then turned into the poses of a demo (`build`). Sources for the positions and the timing: DECISIONS.md.
//   parts      where something fixes the pose (the bar hangs from straight arms, lies on the shoulders, is overhead); what lies between two parts is
//              joined without a jump in place or speed (`joined`)
//   arms       two numbers instead of directions: how far the palm has gone round the bar, and how far the elbow has gone round the arm (`posed`)

import { smooth } from "./smooth.js";
import { whenOpened } from "./when-opened.js";
import { add, sub, scale, dot, cross, unit, rotate, quatAxis, solvePose, trunkOf, mirrored as otherSide, BONES, HAND, JOINTS, LIMBS } from "./body-rig.js";
import { hipsFor, frontOf } from "./exercise-demos-pulls.js";

const RAD = Math.PI / 180;
// 0 to 1 between two moments, without a jerk at either
const step = (from, to, t) => { const x = Math.max(0, Math.min(1, (t - from) / (to - from))); return x * x * x * (10 + x * (6 * x - 15)); };
const mix = (a, b, k) => (typeof a === "number" ? a + (b - a) * k : Array.isArray(a) ? a.map((x, i) => mix(x, b[i], k)) : Object.fromEntries(Object.keys(a).map((name) => [name, mix(a[name], b[name], k)])));
const through = (moments, values, t) => { const at = Math.max(moments[0], Math.min(moments.at(-1), t)); return typeof values[0] === "number" ? smooth(moments, values, at) : values[0].map((_, i) => smooth(moments, values.map((v) => v[i]), at)); };

// ---- one part of a lift into the next ----
// Between what `a` does until `from` and what `b` does from `to` on: every number leaves with the speed it has and arrives with the speed it needs.
const NEAR = 0.012;
const across = (a, b, from, to) => {
  const [a0, a1, b0, b1] = [a(from - NEAR), a(from), b(to), b(to + NEAR)], long = to - from;
  const join = (x0, x1, y0, y1, u) => {
    if (typeof x1 === "number") {
      const [out, into] = [(x1 - x0) / NEAR * long, (y1 - y0) / NEAR * long], v = 1 - u;
      return x1 * v * v * (1 + 2 * u) + y0 * u * u * (3 - 2 * u) + out * u * v * v - into * u * u * v;
    }
    return Array.isArray(x1) ? x1.map((x, i) => join(x0[i], x, y0[i], y1[i], u)) : Object.fromEntries(Object.keys(x1).map((name) => [name, join(x0[name], x1[name], y0[name], y1[name], u)]));
  };
  return (t) => join(a0, a1, b0, b1, (t - from) / long);
};

// ---- the feet ----
const FOOT = 0.105, BALL = [0.085, 0.2]; // the ankle over the floor; the toes from it, down and forward
const onToes = ({ at: [x, , z], turn }, pitch) => { // the toes stay where they are when the heel comes up
  const [a, b] = [turn * RAD, pitch * RAD], back = BALL[1] - (BALL[1] * Math.cos(b) - BALL[0] * Math.sin(b));
  return { at: [x + back * Math.sin(a), 0.02 - 0.00036 * pitch + BALL[0] * Math.cos(b) + BALL[1] * Math.sin(b), z + back * Math.cos(a)], turn, pitch };
};
const flat = (x, z, turn) => ({ at: [x, FOOT, z], turn, pitch: 0 });
// A foot that leaves the floor at `from` and is down again at `to`.
const moves = (a, b, from, to, lift) => (t) => {
  const k = step(from, to, t), u = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return { at: add(mix(a.at, b.at, k), [0, lift * Math.sin(Math.PI * u) ** 2, 0]), turn: mix(a.turn, b.turn, k), pitch: mix(a.pitch, b.pitch, k) };
};
const HIPS = flat(0.12, -0.05, 8), SQUAT = flat(0.19, -0.05, 18), WIDE = flat(0.24, -0.05, 24); // where the pull starts, and where a clean and a snatch are caught

// ---- the arms ----
// `round`: how far the palm of a hand on a bar has gone round it: 0 facing back, 90 down, 180 forward, 270 up.
const palmAt = (round) => [0, -Math.sin(round * RAD), -Math.cos(round * RAD)];
const roundOf = ([, y, z]) => { const angle = Math.atan2(-y, -z) / RAD; return angle < -80 ? angle + 360 : angle; };
// `swivel`: where the elbow is on its way round the line from shoulder to wrist: 0 out to the side, 90 in front (or above, for an arm that points forward).
// With a wide grip the arm points out to the side half way up, so there it is counted from the front: 0 in front, -90 out (above, for an arm that points sideways), -180 behind.
const WIDE_GRIP = 0.4;
const lineOf = (solved, x) => { // that line's own directions: the one that is 0, and the one that is 90
  const { bones } = solved, line = unit(sub(bones["hand.l"].to, bones["armSwing.l"].to)), way = x > WIDE_GRIP ? [0, 0, 1] : [1, 0, 0], none = unit(sub(way, scale(line, dot(way, line))));
  return [none, cross(line, none)];
};
const swivelOf = (solved, x) => { const [none, quarter] = lineOf(solved, x), arm = sub(solved.bones["foreSwing.l"].to, solved.bones["armSwing.l"].to), angle = Math.atan2(dot(arm, quarter), dot(arm, none)) / RAD; return angle > 90 ? angle - 360 : angle; };
// With `neutral` the palms face each other, and `round` turns the thumb from the front (0) up (90) and back (180).
const held = (pose, round) => ({ ...pose, hand: { ...pose.hand, placed: true, ...(pose.neutral ? { bar: [0, Math.sin(round * RAD), Math.cos(round * RAD)], palm: [-1, 0, 0] } : { bar: aslant(pose.slant ?? (pose.hand.at[0] > WIDE_GRIP ? 0 : HOOKED * step(60, 200, round)), round), palm: palmAt(round) }) } });
const HOOKED = 14; // the same for one that lies back over the shoulder with the bar on its fingers
// A hand that is far out beside the shoulder lies across the bar a little: turned on its palm, so that the bar stays flat on it and does not go into it.
const aslant = (slant, round) => { const [, y, z] = palmAt(round); return [-Math.cos(slant * RAD), Math.sin(slant * RAD) * z, -Math.sin(slant * RAD) * y]; };
const posed = ({ round, swivel, ...pose }) => {
  if (swivel === undefined) return pose; // a pose of another demo, which says where its elbow is
  const one = held(pose, round), [none, quarter] = lineOf(solvePose({ ...one, elbow: [1, 0, 0] }), pose.hand.at[0]);
  return { ...one, elbow: add(scale(none, Math.cos(swivel * RAD)), scale(quarter, Math.sin(swivel * RAD))) };
};
// `round` for a straight wrist
const straight = (pose, guess = 90) => {
  let round = guess;
  for (let i = 0; i < 3; i++) {
    const one = posed({ ...pose, round }), { bones } = solvePose({ ...one, hand: { ...one.hand, free: !pose.neutral } }), [, y, z] = sub(bones["hand.l"].to, bones["foreSwing.l"].to);
    round = pose.neutral ? Math.atan2(z, -y) / RAD : roundOf(rotate(bones["hand.l"].turn, HAND.palm));
  }
  return round;
};
// Legs that would have to be longer than they are bring the hips down.
const LEG = 0.9985 * (LIMBS.thigh + LIMBS.shin);
const reaching = (pose) => {
  const hip = trunkOf(pose).pelvis, short = Math.max(...[[1, pose.foot], [-1, pose.other.foot]].map(([side, { at }]) => {
    const [x, y, z] = sub(add(rotate(hip.turn, sub(mirrored(JOINTS.hip, side), JOINTS.pelvis)), hip.to), mirrored(at, side));
    return y - Math.sqrt(Math.max(0, LEG ** 2 - x * x - z * z));
  }));
  return short > 0 ? { ...pose, pelvis: { ...pose.pelvis, at: add(pose.pelvis.at, [0, -short, 0]) } } : pose;
};
const mirrored = ([x, y, z], side) => [side * x, y, z];

const ARM = 0.985 * (LIMBS.arm + LIMBS.fore) + 0.105; // from the shoulder to the middle of what a nearly straight, hanging arm holds
const PRESSED = 0.985 * (LIMBS.arm + LIMBS.fore); // the same up to the wrist, for one that holds the bar overhead
const LOW = 0.23, BAR = 0.015; // the middle of a bar on the floor, and how thick it is
const OUT = -14; // `swivel` in the pull: the elbows turned out
const eyes = (lean) => ({ neck: -0.33 * lean, head: -0.22 * lean }); // they stay on a spot ahead
const shrugged = (shrug) => { const arm = sub(JOINTS.shoulder, JOINTS.clavicle); return rotate(quatAxis([0, 0, 1], shrug), arm)[1] - arm[1]; };

// The parts where the bar hangs from straight arms. rows: [seconds, bar height, bend of the knees, shoulders ahead of the feet's middle, spine, heels up, shrug].
const hanging = (x, rows, { z, x: _, ...grip } = {}) => { // `z`: the hands keep that distance instead of staying against the legs
  const moments = rows.map(([t]) => t);
  return (t) => {
    const [y, knees, ahead, spine, heels, shrug] = through(moments, rows.map((row) => row.slice(1)), t);
    const foot = onToes(HIPS, heels), knee = [0.12, 0, 1], hand = [x, y, z ?? 0.06], arm = z !== undefined ? ARM - 0.03 : x > WIDE_GRIP ? ARM - 0.02 : ARM;
    let hips;
    for (let round = 0; round < (z === undefined ? 10 : 1); round++) { // the bar stays against the legs, wherever those are
      hips = hipsFor({ hand, foot: foot.at, flex: knees, ahead: 0.045 + ahead - hand[2], trunk: { spine }, arm });
      if (z === undefined) hand[2] += (frontOf(hips.hip, foot.at, knee, y) + BAR + 0.006 + 0.018 * step(0.7, 0.85, y) - hand[2]) * (round === 0 ? 1 : 0.6);
    }
    const { at, pitch } = hips;
    const pose = { ...grip, pelvis: { at: [0, at[1], at[2]], pitch }, spine, chest: 0, ...eyes(pitch + spine), shrug, protract: 0, hand: { at: [x, y + shrugged(shrug), hand[2]] }, swivel: x > WIDE_GRIP ? OUT - 90 : OUT, knee, foot, other: { knee, foot } };
    return { ...pose, round: straight(pose, 10) };
  };
};

// The bar on the front of the shoulders: it goes where the chest goes. The hands lie back under it, palms up, with the bar on the fingers. `up`: 0 the elbows still under the bar, 1 up in front.
const RACK = { at: [1.655, 0.06], round: 272, low: 215, elbow: [0.38, 0.2, 1] }, UNDER = -100;
// The same for a demo whose hands go with the ribcage (`frame: "chest"`), with the elbows all the way up.
export const FRONT_RACK = { hand: { at: [0.31, ...RACK.at], bar: aslant(HOOKED, RACK.round), palm: palmAt(RACK.round), placed: true }, elbow: RACK.elbow, shrug: 0, protract: 24 };
const racked = (x, body, up = 1) => {
  const { chest } = trunkOf(body), way = (v) => rotate(chest.turn, v);
  const pose = { ...body, shrug: 0, protract: 24, hand: { at: add(way(sub([x, ...RACK.at], chest.from)), chest.to) } }, lean = roundOf(way(palmAt(180))) - 180, high = RACK.round + lean;
  return { ...pose, round: mix(RACK.low + lean, high, up), swivel: mix(UNDER, swivelOf(solvePose({ ...held(pose, high), elbow: way(RACK.elbow) }), x), up) };
};
// The bar overhead on straight arms, over `z` on the floor.
const ACTIVE = 20; // the shoulders pushed up under it
const over = (x, body, z) => {
  const pose = { ...body, shrug: ACTIVE, protract: 0, hand: { at: [x, 0, z] }, round: 180, swivel: x > WIDE_GRIP ? -270 : -45 };
  const low = trunkOf(body).chest.to[1] + 0.5, { bones } = solvePose(held({ ...pose, elbow: [1, 0, 0], hand: { at: [x, low, z] } }, 180)), [sx, sy, sz] = bones["armSwing.l"].to, wrist = sub(bones["hand.l"].to, [x, low, z]);
  return { ...pose, hand: { at: [x, sy - wrist[1] + Math.sqrt(PRESSED ** 2 - (x + wrist[0] - sx) ** 2 - (z + wrist[2] - sz) ** 2), z] } };
};

// ---- the arms from one place to the next ----
// `keys`: [how far through, value]; the first and the last value are the ones of the parts before and after.
const keyed = (keys, from, to, u) => through([0, ...keys.map(([k]) => k), 1], [from, ...keys.map(([, value]) => value), to], u);
const bump = (size, up, down, u) => size * step(up[0], up[1], u) * (1 - step(down[0], down[1], u));
const arms = ({ swivel = [], round = [], forward, shrug = 0, chin = 0 }) => (pose, u, a, b) => ({
  ...pose, swivel: keyed(swivel, a.swivel, b.swivel, u), round: keyed(round, a.round, b.round, u),
  hand: { at: forward === undefined ? pose.hand.at : add(pose.hand.at, [0, 0, bump(forward[0], forward[1], forward[2], u)]) },
  shrug: mix(pose.shrug, Math.max(shrug, pose.shrug), Math.sin(Math.PI * u) ** 2), neck: pose.neck - chin * Math.sin(Math.PI * u) ** 2, head: pose.head - 0.7 * chin * Math.sin(Math.PI * u) ** 2,
});
// The elbows stay close and drop behind the bar while it rises past the ribs, then swing under it and up in front.
const TURN_UNDER = arms({ swivel: [[0.2, -30], [0.5, -70], [0.75, -98]], round: [[0.18, 38], [0.42, 72], [0.8, 163]], forward: [0.12, [0.2, 0.7], [0.65, 1]], shrug: 18 });
const TURN_ON_RAILS = arms({ swivel: [[0.2, -25], [0.5, -55], [0.8, -100]], round: [[0.2, 38], [0.5, 80], [0.8, 180]], shrug: 18 });
const TURN_BACK = arms({ swivel: [[0.25, -120], [0.45, -68], [0.75, -28]], round: [[0.24, 190], [0.48, 104], [0.73, 43]], forward: [0.1, [0, 0.35], [0.3, 0.8]] });
// The bar passes close to the face with the elbows high and out, then the hands turn over it.
const TURN_OVER = arms({ swivel: [[0.3, -118], [0.55, -178], [0.8, -245]], round: [[0.3, 48], [0.6, 112]], forward: [0.18, [0.15, 0.6], [0.68, 1]], shrug: 20, chin: 10 });
const TURN_DOWN = arms({ swivel: [[0.2, -245], [0.45, -178], [0.7, -118]], round: [[0.4, 112], [0.7, 48]], forward: [0.17, [0, 0.4], [0.45, 0.9]], shrug: 20, chin: 10 });
const PUSH = arms({ swivel: [[0.35, -90], [0.7, -60]], forward: [0.15, [0, 0.35], [0.5, 0.95]], shrug: 12, chin: 18 });
const PUSH_LOW = arms({ swivel: [[0.35, -84], [0.7, -57]], forward: [0.17, [0, 0.35], [0.5, 0.95]], shrug: 12, chin: 16 }); // the head is further forward over a squat
const CATCH = arms({ swivel: [[0.3, -62], [0.65, -105]], forward: [0.1, [0.05, 0.6], [0.65, 1]], shrug: 12, chin: 16 });

// A lift is a list of parts, { from, to, pose, change }: `pose` tells it from one moment to another, and what lies between two parts is joined and then
// changed by the second part's `change`.
const joined = (parts) => {
  const gaps = parts.slice(1).map(({ from: to, pose, change = (one) => one }, i) => {
    const { to: from, pose: before } = parts[i], way = across(before, pose, from, to), a = before(from), b = pose(to);
    return { from, to, pose: (t) => change(way(t), (t - from) / (to - from), a, b, t) };
  });
  const all = [...parts, ...gaps].sort((a, b) => a.from - b.from);
  return (t) => (all.find(({ to }) => t <= to) ?? all.at(-1)).pose(t);
};
const later = (parts, by) => parts.map(({ from, to, pose, ...part }) => ({ ...part, from: from + by, to: to + by, pose: (t) => pose(t - by) }));
const both = (foot) => ({ foot, other: foot });
const placed = (pose, { foot, other }) => ({ ...pose, foot, other: { ...pose.other, foot: other } });

// ---- the pull ----
const CLEAN = 0.33, SNATCH = 0.5; // half the width of the grip
// Rows as in `hanging`. The last three are the same wherever the bar starts: the knees go back under it, then everything opens at once.
const JUMP = { [CLEAN]: [[-0.28, 0.79, 40, 0.02, 0, 2, 0], [-0.16, 0.86, 34, -0.05, 0, 8, 2], [0, 0.94, 11, -0.12, 0, 26, 14]],
  [SNATCH]: [[-0.28, 0.83, 42, 0.02, 0, 2, 0], [-0.16, 0.91, 36, -0.05, 0, 8, 2], [0, 1.0, 11, -0.12, 0, 26, 14]] };
const PULL = {
  floor: { gone: 1.28, [CLEAN]: [[0, LOW, 98, 0.035, 0, 0, 0], [0.12, LOW, 96, 0.04, 0, 0, 0], [0.5, 0.42, 70, 0.075, 0, 0, 0], [0.8, 0.65, 38, 0.085, 0, 0, 0]],
    [SNATCH]: [[0, LOW, 106, 0.045, 0, 0, 0], [0.12, LOW, 104, 0.05, 0, 0, 0], [0.5, 0.42, 78, 0.085, 0, 0, 0], [0.8, 0.67, 42, 0.09, 0, 0, 0]] },
  hang: { gone: 1.45, [CLEAN]: [[0, 0.84, 4, -0.12, 0, 0, 0], [0.12, 0.835, 6, -0.11, 0, 0, 0], [0.75, 0.61, 34, 0.08, 0, 0, 0], [0.9, 0.62, 36, 0.085, 0, 0, 0]],
    [SNATCH]: [[0, 0.9, 4, -0.12, 0, 0, 0], [0.12, 0.895, 6, -0.11, 0, 0, 0], [0.75, 0.65, 36, 0.085, 0, 0, 0], [0.9, 0.66, 38, 0.09, 0, 0, 0]] },
  knees: { gone: 1.7, [CLEAN]: [[0, 0.84, 4, -0.12, 0, 0, 0], [0.12, 0.835, 6, -0.11, 0, 0, 0], [0.9, 0.42, 58, 0.08, 0, 0, 0], [1.02, 0.425, 59, 0.08, 0, 0, 0], [1.25, 0.63, 38, 0.085, 0, 0, 0]],
    [SNATCH]: [[0, 0.9, 4, -0.12, 0, 0, 0], [0.12, 0.895, 6, -0.11, 0, 0, 0], [0.9, 0.42, 66, 0.09, 0, 0, 0], [1.02, 0.425, 67, 0.09, 0, 0, 0], [1.25, 0.65, 42, 0.09, 0, 0, 0]] },
  blocks: { gone: 0.95, [CLEAN]: [[0, 0.56, 50, 0.08, 0, 0, 0], [0.12, 0.56, 49, 0.08, 0, 0, 0], [0.42, 0.67, 37, 0.085, 0, 0, 0]],
    [SNATCH]: [[0, 0.56, 58, 0.09, 0, 0, 0], [0.12, 0.56, 57, 0.09, 0, 0, 0], [0.42, 0.68, 41, 0.09, 0, 0, 0]] },
};
const pull = (x, start, grip) => { const { gone, [x]: rows } = PULL[start]; return [{ from: 0, to: gone, pose: hanging(x, [...rows, ...JUMP[x].map(([t, ...row]) => [t + gone, ...row])], grip) }]; };
// From the hips, where a small bend of the knees takes the weight, back to where it started. The first row is where the arms are straight.
const letDown = (x, start, grip) => {
  const rise = x === SNATCH ? 0.055 : 0, [, ...rest] = PULL[start][x][0], rows = [[0, 0.84 + rise, 24, -0.04, 0, 0, 0], [0.3, 0.76 + rise, 14, 0, 1, 0, 0]];
  const down = { floor: [[0.7, 0.58, 24, 0.075, 2, 0, 0], [1.1, 0.35, 54, 0.075, 1, 0, 0], [1.35, LOW, 74, 0.05, 0, 0, 0], [1.75, ...rest]], blocks: [[0.75, 0.6, 32, 0.075, 1, 0, 0], [0.95, 0.56, 38, 0.075, 0, 0, 0], [1.25, ...rest]] }[start] ?? [[0.7, ...rest]];
  return { from: 0, to: down.at(-1)[0], pose: hanging(grip?.x ?? x, [...rows, ...down], grip) };
};

// ---- the words ----
const HOOK = " Use a hook grip: your thumb round the bar, then your first two fingers over your thumb.";
const CLEAN_FLOOR = "Stand with your feet under your hips and the bar over the middle of your feet. Bend down and take the bar just outside your knees." + HOOK + " Back flat, chest up, arms straight, shoulders just in front of the bar.";
const SNATCH_FLOOR = "Stand with your feet under your hips and the bar over the middle of your feet. Take the bar with a wide grip, so wide that it sits in the crease of your hips when you stand." + HOOK + " Back flat, chest up, arms straight.";
const OFF_FLOOR = "Push the floor away with your legs. Your hips and shoulders rise together, and the bar stays close to your shins. Don't rush this part.";
const DRIVE = (where) => `As the bar passes your knees, bring your body upright and keep the bar brushing your thighs. When it reaches ${where}, drive up hard: hips, knees and ankles straighten together.`;
const TO_HANG = (where) => `Push your hips back and let the bar slide down your thighs to ${where}, with your back flat and your shoulders in front of the bar.`;
const BLOCKED = "Set the blocks so that the bar starts at about your knees. ";
const BLOCK_PUSH = "Take the slack out of the bar, then push with your legs and keep the bar against your thighs.";
const UNDER_IT = "Pull yourself down as the bar rises. Your elbows stay close and pass under the bar, then swing up in front of it. Your feet move out to your squat stance.";
const OVER_IT = "Pull yourself down as the bar rises close to your body, with your elbows high and out. Then turn your hands over and push up against the bar, while your feet move out to your squat stance.";
const LOW_RACK = "Catch the bar on the front of your shoulders in a full front squat, elbows high and your hands laid back with the bar on your fingers, then stand up.";
const HIGH_RACK = "Catch the bar on the front of your shoulders with your knees bent about a quarter of a squat, elbows in front and your hands laid back with the bar on your fingers, then stand up.";
const LOW_TOP = "Catch the bar with straight arms at the bottom of an overhead squat, the bar over the middle of your feet. Steady it, then stand up.";
const HIGH_TOP = "Catch the bar with straight arms and your knees only partly bent, the bar over the middle of your feet, then stand up.";
const CLEAN_DOWN = (where) => `To lower it, let your elbows drop back round the bar, meet it with your thighs and slightly bent knees, then hinge and lower it ${where}. With bumper plates on a platform you can also drop it.`;
const SNATCH_DOWN = (where) => `To lower it, let the bar come down close to your body, meet it with your hips and slightly bent knees, then lower it ${where}. With bumper plates on a platform you can also drop it.`;
const FLOOR = "to the floor", SPLIT_BACK = "Stand up by pushing off your front foot and stepping it back first. Then bring your back foot up to it.";
const JERK_DIP = "Bend your knees a little, straight down, with your heels on the floor and your torso upright. Then drive up hard with your legs, until you are on your toes.";
const JERK_SPLIT = "As the bar leaves your shoulders, push yourself under it: one foot goes forward, the other back, and your arms lock out. Your front shin is upright, your back knee is slightly bent and its heel is up.";
const SPLIT_NOTE = "The demo always steps forward with the left foot. Use the foot that feels natural.";
const LEARN = "Learn this with an empty bar or a stick first, ideally with a coach. ";
const CLEAN_WARNING = LEARN + "If a catch goes wrong, let go, push the bar away in front of you and step back. Never try to save it with your wrists or your back.";
const SNATCH_WARNING = LEARN + "Lift where the bar can fall in front of you or behind you. If you lose it, let go and move away from it.";
const JERK_WARNING = LEARN + "If you miss, push the bar away in front of you and step back. Take the bar from a rack at chest height.";
const BELL_WARNING = "Start light, with free space around you. If the kettlebell drifts away from you, let it go instead of chasing it.";
const WORDS = {
  Power_Clean: { steps: [CLEAN_FLOOR, OFF_FLOOR, DRIVE("the upper half of your thighs"), UNDER_IT, HIGH_RACK, CLEAN_DOWN(FLOOR)], warning: CLEAN_WARNING },
  Clean: { steps: [CLEAN_FLOOR, OFF_FLOOR, DRIVE("the upper half of your thighs"), UNDER_IT, LOW_RACK, CLEAN_DOWN(FLOOR)], warning: CLEAN_WARNING },
  Hang_Clean: { steps: ["Stand tall with the bar at your thighs, your hands just outside them." + HOOK, TO_HANG("just above your knees"), DRIVE("the upper half of your thighs"), UNDER_IT, LOW_RACK, CLEAN_DOWN("to your thighs, ready for the next rep")], warning: CLEAN_WARNING },
  "Hang_Clean_-_Below_the_Knees": { steps: ["Stand tall with the bar at your thighs, your hands just outside them." + HOOK, TO_HANG("just below your knees"), DRIVE("the upper half of your thighs"), UNDER_IT, LOW_RACK, CLEAN_DOWN("to your thighs, ready for the next rep")], warning: CLEAN_WARNING },
  Clean_from_Blocks: { steps: [BLOCKED + "Take the bar just outside your legs, back flat, arms straight, shoulders just in front of the bar." + HOOK, BLOCK_PUSH, DRIVE("the upper half of your thighs"), UNDER_IT, LOW_RACK, CLEAN_DOWN("back to the blocks")], warning: CLEAN_WARNING },
  Power_Clean_from_Blocks: { steps: [BLOCKED + "Take the bar just outside your legs, back flat, arms straight, shoulders just in front of the bar." + HOOK, BLOCK_PUSH, DRIVE("the upper half of your thighs"), UNDER_IT, HIGH_RACK, CLEAN_DOWN("back to the blocks")], warning: CLEAN_WARNING },
  Split_Clean: { steps: [CLEAN_FLOOR, OFF_FLOOR, DRIVE("the upper half of your thighs"), "Pull yourself down with your elbows close to the bar, while one foot goes forward and the other back. Swing your elbows under the bar and up in front of it.", "Catch the bar on the front of your shoulders in a deep split, your front foot flat and your back knee off the floor.", SPLIT_BACK, CLEAN_DOWN(FLOOR)], note: SPLIT_NOTE, warning: CLEAN_WARNING },
  Smith_Machine_Hang_Power_Clean: { steps: ["Set the bar at the height of your thighs. Stand close to it, take it just outside your thighs and turn it to unhook it.", TO_HANG("just above your knees"), "Drive up hard: hips, knees and ankles straighten together.", "Pull the bar up along the rails with your elbows close, then swing them under it and up in front. The bar can't come to you, so move your body round it.", "Catch the bar on the front of your shoulders with your knees bent about a quarter of a squat, then stand up.", "Let your elbows drop back round the bar and lower it to your thighs, ready for the next rep."], warning: "Start with the empty bar and set the safety stops just below your knees. The rails fix the path of the bar, so stop if your wrists or lower back feel forced." },
  Dumbbell_Clean: { steps: ["Stand with your feet under your hips and a dumbbell in each hand at your sides, palms facing in.", "Push your hips back and lower the dumbbells to about your knees, with your back flat and your arms straight.", "Drive up hard: hips, knees and ankles straighten together.", "Let the dumbbells rise close to your body as your elbows bend back, then swing your elbows under them.", "Catch the dumbbells at your shoulders with your knees bent, then stand up.", "Lower them to your sides with slightly bent knees, ready for the next rep."], warning: "Start light. The power comes from your legs and hips, so don't curl the dumbbells up." },
  Clean_and_Jerk: { steps: [CLEAN_FLOOR, OFF_FLOOR + " " + DRIVE("the upper half of your thighs"), UNDER_IT + " " + LOW_RACK, "Bring your feet back under your hips and take a breath.", JERK_DIP, JERK_SPLIT, SPLIT_BACK, "Lower the bar to your shoulders, bend your knees to take the weight, then lower it to your thighs and the floor. With bumper plates on a platform you can also drop it."], note: SPLIT_NOTE, warning: LEARN + "If you miss, let go, push the bar away in front of you and step back." },
  Clean_and_Press: { steps: [CLEAN_FLOOR, OFF_FLOOR + " " + DRIVE("the upper half of your thighs"), UNDER_IT + " " + HIGH_RACK, "Bring your feet back under your hips, squeeze your buttocks and brace your middle.", "Press the bar straight up with your legs straight. Move your head back a little so that the bar passes your face, until your arms are straight and the bar is over the middle of your feet.", "Lower the bar to your shoulders, bend your knees to take the weight, then lower it to your thighs and the floor."], warning: CLEAN_WARNING + " Don't lean back to finish the press." },
  Snatch: { steps: [SNATCH_FLOOR, OFF_FLOOR, DRIVE("the crease of your hips"), OVER_IT, LOW_TOP, SNATCH_DOWN(FLOOR)], warning: SNATCH_WARNING },
  Power_Snatch: { steps: [SNATCH_FLOOR, OFF_FLOOR, DRIVE("the crease of your hips"), OVER_IT, HIGH_TOP, SNATCH_DOWN(FLOOR)], warning: SNATCH_WARNING },
  Hang_Snatch: { steps: ["Stand tall with the bar in the crease of your hips and a wide grip." + HOOK, TO_HANG("just above your knees"), DRIVE("the crease of your hips"), OVER_IT, LOW_TOP, SNATCH_DOWN("to your hips, ready for the next rep")], warning: SNATCH_WARNING },
  "Hang_Snatch_-_Below_Knees": { steps: ["Stand tall with the bar in the crease of your hips and a wide grip." + HOOK, TO_HANG("just below your knees"), DRIVE("the crease of your hips"), OVER_IT, LOW_TOP, SNATCH_DOWN("to your hips, ready for the next rep")], warning: SNATCH_WARNING },
  Snatch_from_Blocks: { steps: [BLOCKED + "Take the bar with a wide grip, back flat, arms straight, shoulders just in front of the bar." + HOOK, BLOCK_PUSH, DRIVE("the crease of your hips"), OVER_IT, LOW_TOP, SNATCH_DOWN("back to the blocks")], warning: SNATCH_WARNING },
  Power_Snatch_from_Blocks: { steps: [BLOCKED + "Take the bar with a wide grip, back flat, arms straight, shoulders just in front of the bar." + HOOK, BLOCK_PUSH, DRIVE("the crease of your hips"), OVER_IT, HIGH_TOP, SNATCH_DOWN("back to the blocks")], warning: SNATCH_WARNING },
  Split_Snatch: { steps: [SNATCH_FLOOR, OFF_FLOOR, DRIVE("the crease of your hips"), "Pull yourself down as the bar rises close to your body, while one foot goes forward and the other back. Turn your hands over and push up against the bar.", "Catch the bar with straight arms in a deep split, your front foot flat and your back knee off the floor.", SPLIT_BACK, SNATCH_DOWN(FLOOR)], note: SPLIT_NOTE, warning: SNATCH_WARNING },
  Muscle_Snatch: { steps: [SNATCH_FLOOR, OFF_FLOOR, DRIVE("the crease of your hips"), "Keep your legs straight from here on. Pull your elbows high and out, with the bar close to your body.", "Turn your hands over and press the bar to straight arms over the middle of your feet, without bending your knees again.", SNATCH_DOWN(FLOOR)], warning: SNATCH_WARNING },
  Snatch_Balance: { steps: ["Take the bar from a rack on your upper back with a wide snatch grip. Stand with your feet under your hips.", "Bend your knees a little, straight down, then drive up with your legs so that the bar gets light.", "Push yourself down under the bar while your feet move out to your squat stance, and lock your arms out as you drop.", "Catch it at the bottom of an overhead squat, the bar over the middle of your feet, and hold it steady.", "Stand up, bring your feet back in, then lower the bar to your upper back and bend your knees to take the weight."], warning: SNATCH_WARNING },
  Heaving_Snatch_Balance: { steps: ["Take the bar from a rack on your upper back with a wide snatch grip. Stand with your feet in your squat stance: they stay there the whole time.", "Bend your knees a little, straight down, then drive up with your legs so that the bar gets light.", "Push yourself down under the bar with your feet flat on the floor, and lock your arms out as you drop.", "Catch it at the bottom of an overhead squat, the bar over the middle of your feet, and hold it steady.", "Stand up, then lower the bar to your upper back and bend your knees to take the weight."], warning: SNATCH_WARNING },
  Split_Jerk: { steps: ["Rest the bar on the front of your shoulders, your hands just outside them and your elbows a little in front of the bar. Stand with your feet under your hips.", JERK_DIP, JERK_SPLIT, "Hold it steady over the middle of your feet, your head slightly forward between your arms.", SPLIT_BACK, "Lower the bar to your shoulders and bend your knees to take the weight."], note: SPLIT_NOTE, warning: JERK_WARNING },
  Squat_Jerk: { steps: ["Rest the bar on the front of your shoulders, your hands just outside them and your elbows a little in front of the bar. Stand with your feet under your hips.", JERK_DIP, "As the bar leaves your shoulders, push yourself down under it. Your feet move out to your squat stance and your arms lock out.", "Catch it at the bottom of an overhead squat, the bar over the middle of your feet.", "Stand up with your arms straight and bring your feet back in.", "Lower the bar to your shoulders and bend your knees to take the weight."], warning: JERK_WARNING + " This needs very mobile shoulders and ankles: only go as deep as you can with your heels down." },
  Jerk_Balance: { steps: ["Rest the bar on the front of your shoulders. Stand in a short split: one foot a little in front of you, the other behind you on its toes.", "Bend both knees a little, straight down, then drive up.", "Step your front foot forward into a full split while you push yourself under the bar and lock your arms out. Your back foot stays where it is.", "Hold it steady: front shin upright, back knee slightly bent, the bar over your hips.", "Step your front foot back to where it started, then lower the bar to your shoulders and bend your knees to take the weight."], note: SPLIT_NOTE, warning: JERK_WARNING },
  Jerk_Dip_Squat: { steps: ["Rest the bar on the front of your shoulders, as for a jerk. Stand with your feet under your hips and brace your middle.", "Bend your knees and go straight down a short way, with your weight on your whole foot and your torso upright.", "Stop for a moment, without your heels coming up or your chest tipping forward.", "Push straight up until you stand tall."], warning: "Use a rack with safety pins just below the lowest point of the dip. If your torso tips forward, the bar is too heavy." },
  "One-Arm_Kettlebell_Split_Snatch": { steps: ["Stand with your feet a little wider than your shoulders. Hinge back with a flat back and let the kettlebell swing between your thighs in one hand.", "Drive your hips forward hard. Your arm only guides the kettlebell, close to your body.", "As it rises past your chest, jump into a split: one foot forward, the other back. Punch your hand up until your arm is straight.", "Hold it steady over your shoulder, with your wrist straight.", SPLIT_BACK, "Let the kettlebell come down close to your body into the next swing. Finish your reps on one side, then swap."], note: SPLIT_NOTE, warning: BELL_WARNING },
  "One-Arm_Kettlebell_Split_Jerk": { steps: ["Hold a kettlebell in front of one shoulder, resting on the back of your forearm, with your wrist straight. Stand with your feet under your hips.", JERK_DIP, "As the kettlebell leaves your shoulder, push yourself under it: one foot goes forward, the other back, and your arm locks out.", "Hold it steady over your shoulder. " + SPLIT_BACK, "Lower the kettlebell to your shoulder and bend your knees to take the weight. Finish your reps on one side, then swap."], note: SPLIT_NOTE, warning: BELL_WARNING },
  "One-Arm_Kettlebell_Clean_and_Jerk": { steps: ["Stand with your feet a little wider than your shoulders. Hinge back with a flat back and let the kettlebell swing between your thighs in one hand.", "Drive your hips forward hard and guide the kettlebell up close to your body, until it rests on the back of your forearm at your shoulder.", "Step your feet under your hips.", JERK_DIP, "As the kettlebell leaves your shoulder, push yourself under it: one foot goes forward, the other back, and your arm locks out.", SPLIT_BACK, "Lower the kettlebell to your shoulder, step your feet out again and let it drop back into the swing. Finish your reps on one side, then swap."], note: SPLIT_NOTE, warning: BELL_WARNING },
};

const wordsOf = (id) => { const { steps, note, warning } = WORDS[id]; return { steps: note === undefined ? steps : [...steps, note], warning }; };

export const olympicDemos = (base, { longBar, dumbbell, smithRails }, { demoPose, demoPhase, holdOf }, squats) => {
  // The body of a squat that is done already, `down` of the way, coming up as far as `rising` says.
  const squatted = (squat, foot, down, rising) => {
    const of = (returns) => { const { pelvis, spine, chest, neck, head, knee, foot: was } = demoPose(squat, down, returns); return { pelvis: { at: add(pelvis.at, [0, 0, foot.at[2] - was.at[2]]), pitch: pelvis.pitch }, spine, chest, neck, head, knee }; };
    const body = mix(of(false), of(true), rising);
    return { ...body, foot, other: { knee: body.knee, foot } };
  };
  const { Front_Squat_Clean_Grip: FRONT, Overhead_Squat: ABOVE } = squats;
  const HOLD = { // where the bar is caught, and what the body does under it
    rack: { squat: FRONT, foot: SQUAT, at: (body, up) => racked(CLEAN, body, up) },
    over: { squat: ABOVE, foot: WIDE, at: (body) => over(SNATCH, body, -0.005) },
    jerk: { squat: ABOVE, foot: SQUAT, at: (body) => over(CLEAN, body, -0.015) },
  };
  const JERK = 0.5; // the elbows are lower for a jerk than after a clean
  const tall = squatted(FRONT, HIPS, 0, 1);

  // ---- caught in a squat: `depth` of a full one ----
  const caught = (from, hold, { depth, change, feet = 0.035, drop = 0.7, takes = 0.46, wide = HOLD[hold].foot, start = onToes(HIPS, 26) }) => {
    const { squat, at } = HOLD[hold], met = from + takes, low = met + 0.12 + (0.1 + 0.3 * (0.7 - Math.min(drop, 0.7))) * depth, up = low + 0.7 + 0.45 * depth;
    const down = (t) => (t < low ? through([met, low], [drop * depth, depth], t) : depth * (1 - step(low + 0.05, up, t)));
    const way = moves(start, wide, from + 0.04, met - 0.02, feet);
    return [{ from: met, to: up + 0.1, pose: (t) => at(squatted(squat, wide, down(t), step(low - 0.1, low + 0.25, t)), step(met - 0.08, met + 0.2, t)),
      change: (pose, u, a, b, t) => reaching(placed(change(pose, u, a, b), both(way(t)))) }];
  };
  // The feet come in under the hips again, one after the other.
  const stepsIn = (hold, from, elbows = 1) => {
    const { at, foot, squat } = HOLD[hold], body = squatted(squat, HIPS, 0, 1), still = (t) => at(body, mix(1, elbows, step(0.2, 0.9, t))), [first, second] = [moves(foot, HIPS, 0.1, 0.45, 0.025), moves(foot, HIPS, 0.5, 0.85, 0.025)];
    const wide = hold === "over" ? 0.008 : 0.03, sway = (t) => wide * (step(0.4, 0.55, t) - step(0.8, 0.95, t)) - wide * (step(0, 0.15, t) - step(0.4, 0.55, t));
    return later([{ from: 0, to: 1, pose: (t) => reaching(placed({ ...still(t), pelvis: { ...body.pelvis, at: add(body.pelvis.at, [sway(t), 0, 0]) } }, { foot: first(t), other: second(t) })) }], from);
  };

  // ---- caught in a split ----
  const split = (from, hold, { deep, front, rear, change, takes, home: stance = HIPS, begun = both(onToes(HIPS, 26)) }) => {
    const at = typeof hold === "function" ? hold : hold === "rack" ? HOLD.rack.at : undefined, met = from + takes, low = met + 0.12, rise = low + 0.4, done = rise + 1.7;
    const ahead = flat(0.14, front, 4), behind = onToes(flat(0.14, rear, 2), 48), middle = (ahead.at[2] + behind.at[2]) / 2 + 0.03;
    const lands = moves(begun.foot, ahead, from + 0.05, met, 0.05), backs = moves(begun.other, behind, from + 0.02, met - 0.06, 0.03);
    const between = flat(0.13, 0.13, 6), first = moves(ahead, between, rise + 0.1, rise + 0.5, 0.04), last = moves(between, stance, rise + 1.2, rise + 1.5, 0.025), second = moves(behind, stance, rise + 0.65, rise + 1.1, 0.04);
    const { at: [, high, home] } = tall.pelvis;
    const body = (t) => {
      const { pitch: upright } = tall.pelvis, [y, z, pitch] = through([met, low, rise, rise + 0.55, rise + 0.9, rise + 1.2, rise + 1.5, done], [[deep + 0.05, middle, 3], [deep, middle, 3], [deep + 0.01, middle, 3], [high - 0.09, home - 0.13, 5], [high - 0.03, home + 0.03, 4], [high - 0.005, home + 0.02, upright], [high, home, upright], [high, home, upright]], t);
      const bent = 1 - step(rise + 0.3, rise + 1.2, t), knee = mix(tall.knee, [0.1, 0, 1], bent);
      return placed({ ...tall, pelvis: { at: [0, y, z], pitch }, knee, other: { knee: mix(tall.knee, [0.05, -0.6, 1], bent) } }, { foot: t < rise + 0.8 ? first(t) : last(t), other: second(t) });
    };
    const centre = (t) => through([met, rise, rise + 1.5, done], [middle, middle, -0.015, -0.015], t);
    return [{ from: met, to: done, pose: (t) => (at ? at(reaching(body(t)), step(met - 0.08, met + 0.2, t)) : over(hold === "over" ? SNATCH : CLEAN, reaching(body(t)), centre(t))),
      change: (pose, u, a, b, t) => reaching(placed(change(pose, u, a, b), { foot: lands(t), other: backs(t) })) }];
  };

  // ---- the dip and drive of a jerk ----
  // rows: [seconds, how far the hips drop, heels up]
  const DIP = [[0, 0, 0], [0.08, 0, 0], [0.5, 0.17, 0], [0.56, 0.168, 0], [0.7, 0.05, 6], [0.8, -0.055, 25]];
  const dips = (from, rows, elbows = JERK, at = (body) => racked(CLEAN, body, elbows)) => later([{ from: 0, to: rows.at(-1)[0], pose: (t) => {
    const [drop, heels] = through(rows.map(([at]) => at), rows.map((row) => row.slice(1)), t), foot = onToes(HIPS, heels);
    return at(placed({ ...tall, pelvis: { ...tall.pelvis, at: add(tall.pelvis.at, [0, -drop, 0.2 * drop]) } }, both(foot)));
  } }], from);
  const end = (parts) => parts.at(-1).to;
  // From overhead to the shoulders, where the knees give a little.
  const GIVE = [[0, 0.03, 0], [0.14, 0.07, 0], [0.5, 0, 0], [0.7, 0, 0]], toShoulders = (from) => dips(from + 0.55, GIVE).map((part) => ({ ...part, change: (...way) => reaching(CATCH(...way)) }));

  // ---- whole lifts: `out` ends standing, `back` returns to the start ----
  const toFloor = (parts, x, start, change, takes, grip) => { const from = end(parts); return [...parts, ...later([{ ...letDown(x, start, grip), change }], from + takes)]; };
  const BLOCK = [1, -1].map((side) => ({ shape: "box", size: [0.3, 0.34, 0.5], at: [side * 0.82, 0.17, 0.06], colour: "frame" })); // under the plates
  const demo = (out, back, more) => ({ out: joined(out), back: joined(back), time: { out: end(out), back: end(back) }, equipment: [...longBar], view: { yaw: -112, tilt: 8, centre: [0, 1.0, 0], width: 2.2, height: 2.4 }, ...more });
  const HIGH = { yaw: -112, tilt: 8, centre: [0, 1.15, 0], width: 2.2, height: 2.75 };

  const clean = ({ start = "floor", depth = 0.45, splits, then, grip, turn = TURN_UNDER, ...more }) => {
    const lift = pull(CLEAN, start, grip), out = [...lift, ...(splits ? split(end(lift), "rack", { deep: 0.62, front: 0.4, rear: -0.78, change: TURN_UNDER, takes: 0.46 }) : caught(end(lift), "rack", { depth, change: turn }))];
    let back = splits ? dips(0, [[0, 0, 0], [0.4, 0, 0]], 1) : stepsIn("rack", 0, then ? JERK : 1);
    if (then) back = then(back);
    return demo(out, toFloor(back, CLEAN, start, TURN_BACK, 0.7, grip), { ...(start === "blocks" ? { equipment: [...longBar, ...BLOCK] } : {}), ...more });
  };
  const snatch = ({ start = "floor", depth = 0.45, splits, ...more }) => {
    const lift = pull(SNATCH, start), out = [...lift, ...(splits ? split(end(lift), "over", { deep: 0.62, front: 0.4, rear: -0.78, change: TURN_OVER, takes: 0.48 }) : caught(end(lift), "over", { depth, change: TURN_OVER, takes: 0.48, drop: 0.45 }))];
    return demo(out, toFloor(splits ? [{ from: 0, to: 0.3, pose: () => over(SNATCH, tall, -0.015) }] : stepsIn("over", 0), SNATCH, start, TURN_DOWN, 0.75), { view: HIGH, ...(start === "blocks" ? { equipment: [...longBar, ...BLOCK] } : {}), ...more });
  };
  const SPLIT = { deep: 0.83, front: 0.32, rear: -0.68, change: PUSH, takes: 0.3 };
  const jerked = (from, squat) => { const drive = dips(from, DIP); return [...drive, ...(squat ? caught(end(drive), "jerk", { depth: 1, change: PUSH_LOW, takes: 0.4, drop: 0.4 }) : split(end(drive), "jerk", SPLIT))]; };
  const jerk = ({ squat, ...more }) => {
    const out = jerked(0, squat), first = squat ? stepsIn("jerk", 0) : [{ from: 0, to: 0.1, pose: () => over(CLEAN, tall, -0.015) }];
    return demo(out, [...first, ...toShoulders(end(first))], { view: { ...HIGH, yaw: -60 }, ...more });
  };
  const thenJerk = (parts) => { const up = [...parts, ...jerked(end(parts), false)]; return [...up, ...toShoulders(end(up) + 0.3)]; };
  const thenPress = (parts) => { const top = end(parts) + 1.2, up = [...parts, { from: top, to: top + 0.4, pose: () => over(CLEAN, tall, -0.015), change: PUSH }]; return [...up, ...toShoulders(end(up) + 0.3)]; };

  // The snatch of a bar that only the arms finish: the legs stay straight.
  const muscle = (more) => {
    const lift = pull(SNATCH, "floor"), gone = end(lift), met = gone + 0.95, foot = moves(onToes(HIPS, 26), HIPS, gone, gone + 0.35, 0);
    const out = [...lift, { from: met, to: met + 0.15, pose: () => over(SNATCH, tall, -0.015), change: (pose, u, a, b, t) => reaching(placed(TURN_OVER(pose, u, a, b), both(foot(t)))) }];
    return demo(out, toFloor([{ from: 0, to: 0.2, pose: () => over(SNATCH, tall, -0.015) }], SNATCH, "floor", TURN_DOWN, 0.75), { view: HIGH, ...more });
  };

  // ---- from the upper back to overhead, straight into a squat ----
  const TRAPS = [1.58, -0.163], SLANT = 14;
  const balance = ({ start: foot, dip, feet, ...more }) => {
    const stood = squatted(ABOVE, foot, 0, 1), rests = (drop, heels) => {
      const body = reaching(placed({ ...stood, shrug: 3, protract: -14, pelvis: { ...stood.pelvis, at: add(stood.pelvis.at, [0, -drop, -0.05 + 0.2 * drop]) } }, both(onToes(foot, heels)))), { chest } = trunkOf(body);
      return { ...body, hand: { at: add(rotate(chest.turn, sub([SNATCH, ...TRAPS], chest.from)), chest.to) }, round: 170, swivel: -268 };
    };
    const rows = (list) => (t) => rests(...through(list.map(([at]) => at), list.map((row) => row.slice(1)), t));
    const drive = [{ from: 0, to: 0.72, pose: rows(feet > 0 ? [[0, 0, 0], [0.08, 0, 0], [0.42, dip, 0], [0.48, dip, 0], [0.6, 0.03, 4], [0.72, -0.045, 18]] : [[0, 0, 0], [0.08, 0, 0], [0.42, dip, 0], [0.48, dip, 0], [0.6, 0.03, 0], [0.72, 0.005, 0]]) }];
    const out = [...drive, ...caught(0.72, "over", { depth: 1, change: arms({ shrug: 8, chin: -12 }), takes: 0.38, drop: 0.75, feet, start: onToes(foot, feet > 0 ? 18 : 0) })];
    const lowers = { from: 0.7, to: 1.3, pose: rows([[0.7, 0.05, 0], [0.84, 0.08, 0], [1.15, 0, 0], [1.3, 0, 0]]), change: arms({ shrug: 8, chin: -12 }) };
    const first = feet > 0 ? stepsIn("over", 0) : [{ from: 0, to: 0.15, pose: () => HOLD.over.at(squatted(ABOVE, WIDE, 0, 1)) }];
    const { out: up, back, ...rest } = demo(out, [...first, ...later([lowers], end(first) - 0.05)], { view: { ...HIGH, yaw: -60 }, ...more });
    const across = (pose) => ({ ...pose, slant: SLANT * (1 - step(0, 0.35, pose.hand.at[1] - trunkOf(pose).chest.to[1] - 0.28)) });
    return { ...rest, out: (t) => across(up(t)), back: (t) => across(back(t)) };
  };

  // ---- from a short split into a long one ----
  const jerkBalance = (more) => {
    const near = flat(0.14, 0.1, 4), long = flat(0.14, 0.32, 4), rear = (heel) => onToes(flat(0.14, -0.55, 2), heel), z = -0.16;
    const short = (y, heel, toe = 0) => reaching(placed({ ...tall, pelvis: { at: [0, y, z], pitch: 3 }, knee: [0.1, 0, 1], other: { knee: [0.05, -0.4, 1] } }, { foot: onToes(near, toe), other: rear(heel) }));
    const top = 0.93, at = (rows) => (t) => racked(CLEAN, short(...through(rows.map(([one]) => one), rows.map((row) => row.slice(1)), t)), JERK);
    const drive = { from: 0, to: 0.8, pose: at([[0, top, 38, 0], [0.08, top, 38, 0], [0.5, top - 0.13, 42, 0], [0.56, top - 0.128, 42, 0], [0.7, top - 0.01, 42, 2], [0.8, top + 0.035, 46, 12]]) };
    const [out1, home] = [moves(onToes(near, 12), long, 0.84, 1.1, 0.045), moves(long, near, 2.0, 2.45, 0.04)], met = 1.1;
    const under = (t) => { const [y, on, heel] = through([met, 1.22, 1.75, 2.4, 2.6, 2.75], [[0.86, -0.1, 47], [0.82, -0.1, 48], [0.83, -0.1, 48], [top, z, 38], [top, z, 38], [top, z, 38]], t); return over(CLEAN, reaching({ ...placed(short(y, heel), { foot: home(t), other: rear(heel) }), pelvis: { at: [0, y, on], pitch: 3 } }), on + 0.03); };
    const out = [drive, { from: met, to: 2.75, pose: under, change: (pose, u, a, b, t) => reaching(placed(PUSH(pose, u, a, b), { foot: out1(t), other: pose.other.foot })) }];
    return demo(out, [{ from: 0, to: 0.1, pose: () => under(2.75) }, { from: 0.65, to: 1.35, pose: at([[0.65, top - 0.03, 38, 0], [0.79, top - 0.06, 39, 0], [1.15, top, 38, 0], [1.35, top, 38, 0]]), change: CATCH }], { view: { ...HIGH, yaw: -60 }, ...more });
  };
  const dipOnly = (more) => demo(dips(0, [[0, 0, 0], [0.1, 0, 0], [0.85, 0.2, 0], [0.95, 0.2, 0]]), dips(0, [[0, 0.2, 0], [0.08, 0.195, 0], [0.5, 0, 0], [0.65, 0, 0]]), { view: { ...HIGH, yaw: -60 }, ...more });

  // ---- on rails: the bar can't go around the body, so the body goes around the bar ----
  const RAIL = 0.12;
  const onRails = (pose) => {
    const [x, y, z] = pose.hand.at, moved = (by) => ({ ...pose, hand: { at: [x, y, RAIL] }, pelvis: { ...pose.pelvis, at: add(pose.pelvis.at, [0, 0, by]) } });
    let by = RAIL - z;
    for (let round = 0; round < 6; round++) { // the thighs stay behind it
      const { pelvis } = trunkOf(moved(by)), hip = add(rotate(pelvis.turn, sub(JOINTS.hip, JOINTS.pelvis)), pelvis.to), over = frontOf(hip, pose.foot.at, pose.knee, y) + BAR + 0.006 - RAIL;
      if (y < hip[1] && over > 0) by -= over;
    }
    return reaching(moved(by));
  };
  const railed = (more) => {
    const { out, back, ...rest } = clean({ start: "hang", grip: { z: RAIL }, turn: TURN_ON_RAILS, ...more });
    return { ...rest, out: (t) => onRails(out(t)), back: (t) => onRails(back(t)), equipment: [...longBar, ...smithRails(RAIL)] };
  };

  // ---- dumbbells at the sides ----
  const SIDE = 0.36, SHOULDERS = [0.29, 1.57, 0.12];
  const dumbbells = (more) => {
    const grip = { z: 0.02, neutral: true }, moments = PULL.hang[CLEAN].concat(JUMP[CLEAN].map(([t, ...row]) => [t + 1.45, ...row]));
    const lift = [{ from: 0, to: 1.45, pose: hanging(SIDE, moments, grip) }];
    const holds = (body, up) => { const { chest } = trunkOf(body), pose = { ...body, neutral: true, shrug: 0, protract: 6, hand: { at: add(rotate(chest.turn, sub(SHOULDERS, chest.from)), chest.to) }, swivel: mix(UNDER, -122, up) }; return { ...pose, round: straight(pose, 150) }; };
    HOLD.beside = { squat: FRONT, foot: SQUAT, at: holds };
    const change = arms({ swivel: [[0.25, -60], [0.55, -88]], round: [[0.25, 30], [0.55, 95]], shrug: 16 }), down = arms({ swivel: [[0.45, -88], [0.75, -60]], round: [[0.45, 95], [0.75, 30]] });
    const out = [...lift, ...caught(1.45, "beside", { depth: 0.4, change })], back = stepsIn("beside", 0);
    return demo(out, [...back, { ...later([letDown(CLEAN, "hang", { ...grip, x: SIDE })], end(back) + 0.65)[0], change: down }], { equipment: dumbbell, ...more });
  };

  // ---- one kettlebell: the swing, the clean and the arm of demos that are there already, over the legs of the lifts here ----
  const [SWUNG, CLEANED, JERKED] = ["Snatch", "Clean", "Jerk"].map((name) => "One-Arm_Kettlebell_" + name);
  const plain = ({ upright, ...pose }) => { // with every number that two of them have to share, and the elbow where it is instead of a rule for it
    const { bones } = solvePose({ ...pose, upright }), side = (one) => ({ ...one, foot: { ...one.foot, pitch: one.foot.pitch ?? 0 } }), { hand: { at, bar, palm }, elbow } = pose.other;
    return { ...side(pose), elbow: unit(sub(bones["foreSwing.l"].to, bones["armSwing.l"].to)), other: side({ hand: { at, bar, palm }, elbow, grip: 0.5, foot: pose.other.foot ?? pose.foot, knee: pose.other.knee ?? pose.knee }) };
  };
  // The hand beside the body hangs from a straight wrist (as exercise-demos-wrists.js, which comes later, has it in the swing and the clean).
  const hung = (pose) => {
    const other = { ...pose.other, elbow: [0.9, 0, -0.5] }, turn = otherSide(solvePose({ ...pose, other: { ...other, hand: { at: other.hand.at, bar: [0, 0, 1], palm: [-1, 0, 0], free: true } } }).bones["hand.r"]).turn;
    return { ...pose, other: { ...other, hand: { at: other.hand.at, bar: rotate(turn, HAND.thumbward), palm: rotate(turn, HAND.palm) } } };
  };
  const bell = (id, k, returns) => { const pose = plain(id === JERKED ? demoPose(base[id], k, returns) : hung(demoPose(base[id], k, returns))); return id === JERKED ? { ...pose, hand: { ...pose.hand, bar: scale(pose.hand.bar, -1) } } : pose; }; // the thumb behind (exercise-demos-thumbs.js)
  // The arms of `pose` on another body: they go where its hips go.
  const armed = (pose) => (body) => { const by = sub(body.pelvis.at, pose.pelvis.at), to = ({ at, ...hand }) => ({ ...hand, at: add(at, by) }); return { ...pose, ...body, shrug: pose.shrug, protract: pose.protract, hand: to(pose.hand), other: { ...pose.other, ...body.other, hand: to(pose.other.hand) } }; };
  const kettlebell = [{ shape: "kettlebell", on: "hand", only: "l", colour: "iron" }], SIDEWAYS = { ...HIGH, yaw: -70 };
  const part = (id, from, to, first = 0) => { const { out } = base[id].time, turned = first >= out; return { from, to, pose: (t) => bell(id, demoPhase(base[id], t - from + first + (turned ? holdOf(base[id]) : 0)), turned) }; };
  const swingSplit = (more) => {
    const top = bell(SWUNG, 1), { foot } = top, { out: long, back } = base[SWUNG].time, leaves = 0.62 * long;
    const out = [part(SWUNG, 0, leaves), ...split(leaves, armed(top), { deep: 0.74, front: 0.36, rear: -0.72, home: foot, begun: both(foot), change: (pose) => pose, takes: 0.45 })];
    return demo(out, [{ from: 0, to: 0.05, pose: () => out.at(-1).pose(end(out)) }, part(SWUNG, 0.4, 0.4 + back, long)], { equipment: kettlebell, view: SIDEWAYS, ...more });
  };
  const bellJerk = (from) => { const drive = dips(from, DIP, 1, armed(bell(JERKED, 0))); return [...drive, ...split(end(drive), armed(bell(JERKED, 1)), { ...SPLIT, change: (pose) => pose })]; };
  const bellDown = (from) => dips(from + 0.6, GIVE, 1, armed(bell(JERKED, 0))).map((one) => ({ ...one, change: reaching }));
  const oneArmJerk = (more) => { const out = bellJerk(0); return demo(out, [{ from: 0, to: 0.1, pose: () => out.at(-1).pose(end(out)) }, ...bellDown(0.1)], { equipment: kettlebell, view: SIDEWAYS, ...more }); };
  const oneArmBoth = (more) => {
    const { out: long, back } = base[CLEANED].time, wide = bell(CLEANED, 1).foot, steps = (a, b, from) => (pose, u, _, __, t) => ({ ...pose, foot: moves(a, b, from, from + 0.35, 0.03)(t), other: { ...pose.other, foot: moves(a, b, from + 0.35, from + 0.7, 0.03)(t) } });
    const up = [{ from: 0, to: 0.05, pose: () => bell(CLEANED, 1) }, ...bellJerk(0.85).map((one, i) => (i ? one : { ...one, change: steps(wide, HIPS, 0.08) }))], down = [...up, ...bellDown(end(up) + 0.2)], from = end(down) + 0.8;
    return demo([part(CLEANED, 0, long)], [...down, { ...part(CLEANED, from, from + back, long), change: steps(HIPS, wide, end(down) + 0.05) }], { equipment: kettlebell, view: SIDEWAYS, ...more });
  };

  // Evenly spread poses would be too few where a lift is fast. So they are spread by how far the bones turn.
  const FINE = 1 / 60;
  const clocked = (pose, long) => {
    const count = Math.ceil(long / FINE), moments = Array.from({ length: count + 1 }, (_, i) => i * long / count);
    let before, sum = 0;
    const gone = moments.map((t) => {
      const { bones } = solvePose(posed(pose(t)));
      if (before !== undefined) sum += 14 * long / count + Math.max(...BONES.map((name) => 2 * Math.acos(Math.min(1, Math.abs(bones[name].turn.reduce((all, x, k) => all + x * before[name].turn[k], 0)))) / RAD)) / 9;
      before = bones;
      return sum;
    });
    const poses = Math.ceil(sum);
    return Array.from({ length: poses + 1 }, (_, i) => { const want = sum * i / poses, n = Math.max(1, gone.findIndex((x) => x >= want - 1e-9)); return moments[n - 1] + (moments[n] - moments[n - 1]) * (want - gone[n - 1]) / (gone[n] - gone[n - 1]); });
  };
  const build = ({ out, back, time, ...demo }) => {
    const clock = { out: clocked(out, time.out), back: clocked(back, time.back) }, list = (pose, times) => times.slice(1, -1).map((t, i) => [(i + 1) / (times.length - 1), posed(pose(t))]);
    return { rest: posed(out(0)), far: posed(out(time.out)), through: list(out, clock.out), back: list(back, clock.back).map(([at, pose]) => [1 - at, pose]).reverse(),
      lowers: false, stance: "standing", rides: true, effort: { pelvis: { at: [0, 0, 0], pitch: 0 } }, time: { ...time, clock }, ...demo };
  };
  return whenOpened({
    Power_Clean: [clean, {}],
    Clean: [clean, { depth: 1 }],
    Hang_Clean: [clean, { start: "hang", depth: 1 }],
    "Hang_Clean_-_Below_the_Knees": [clean, { start: "knees", depth: 1 }],
    Clean_from_Blocks: [clean, { start: "blocks", depth: 1 }],
    Power_Clean_from_Blocks: [clean, { start: "blocks" }],
    Split_Clean: [clean, { splits: true }],
    Smith_Machine_Hang_Power_Clean: [railed, {}],
    Dumbbell_Clean: [dumbbells, {}],
    Clean_and_Jerk: [clean, { depth: 1, then: thenJerk, view: HIGH }],
    Clean_and_Press: [clean, { then: thenPress, view: HIGH }],
    Snatch: [snatch, { depth: 1 }],
    Power_Snatch: [snatch, {}],
    Hang_Snatch: [snatch, { start: "hang", depth: 1 }],
    "Hang_Snatch_-_Below_Knees": [snatch, { start: "knees", depth: 1 }],
    Snatch_from_Blocks: [snatch, { start: "blocks", depth: 1 }],
    Power_Snatch_from_Blocks: [snatch, { start: "blocks" }],
    Split_Snatch: [snatch, { splits: true }],
    Muscle_Snatch: [muscle, {}],
    Snatch_Balance: [balance, { start: HIPS, dip: 0.13, feet: 0.03 }],
    Heaving_Snatch_Balance: [balance, { start: WIDE, dip: 0.13, feet: 0 }],
    Split_Jerk: [jerk, {}],
    Squat_Jerk: [jerk, { squat: true }],
    Jerk_Balance: [jerkBalance, {}],
    Jerk_Dip_Squat: [dipOnly, {}],
    "One-Arm_Kettlebell_Split_Snatch": [swingSplit, {}],
    "One-Arm_Kettlebell_Split_Jerk": [oneArmJerk, {}],
    "One-Arm_Kettlebell_Clean_and_Jerk": [oneArmBoth, {}],
  }, (id, [lift, how]) => build(lift({ ...how, ...wordsOf(id) })));
};
