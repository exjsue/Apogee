// The skeleton of the 3D body (assets/body/body-alloy-glb.js) and the solver that turns a described pose into one rigid
// move per bone. Pure: no DOM, no three.js. Used by the exercise demos (src/domain/exercise-demos.js says how the body
// moves, src/ui/demo-3d.js draws it) and by tools/build-body-rig.mjs, which works out how much each point of the body
// follows each bone (assets/body/body-rig.js).
//
// Space: the body's own. It is 2 tall with its feet on y = 0, looks towards +z, and its two halves mirror each other in
// x = 0. The tables below are for the side with x > 0; the other side is solved as its mirror image.
//
// A pose is described by where things must be, not by joint angles: where the hands hold, where the feet stand. The arms
// and legs are then solved with two-bone inverse kinematics, so hands stay on a bar and feet on the floor at every moment.

import { FINGERS, THUMB, HOLD, closeHand } from "./hand-grip.js";

// ---- small vector and quaternion maths: arrays [x, y, z] and [x, y, z, w] ----
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => scale(a, 1 / (length(a) || 1));
const without = (a, axis) => sub(a, scale(axis, dot(a, axis))); // the part of a at right angles to a unit axis

export const quatMultiply = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const quatAxis = (axis, degrees) => {
  const half = degrees * Math.PI / 360, s = Math.sin(half);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(half)];
};
export const rotate = (q, v) => {
  const t = scale(cross(q, v), 2);
  return add(add(v, scale(t, q[3])), cross(q, t));
};
export const conjugate = (q) => [-q[0], -q[1], -q[2], q[3]];
// The shortest turn that takes one unit direction to another.
function quatBetween(from, to) {
  const w = 1 + dot(from, to);
  if (w < 1e-6) return quatAxis(unit(Math.abs(from[0]) < 0.9 ? cross(from, [1, 0, 0]) : cross(from, [0, 1, 0])), 180);
  const q = [...cross(from, to), w], size = Math.hypot(...q);
  return q.map((x) => x / size);
}
// The turn that takes the frame (direction a, second direction b) to (a2, b2); b need not be square to a.
function quatFrame(a, b, a2, b2) {
  const first = quatBetween(unit(a), unit(a2));
  const axis = unit(a2);
  const was = unit(without(rotate(first, b), axis)), want = unit(without(b2, axis));
  const angle = Math.atan2(dot(cross(was, want), axis), dot(was, want)) * 180 / Math.PI;
  return quatMultiply(quatAxis(axis, angle), first);
}
// The part of a turn q that is a twist about a unit axis (given after the turn).
function twistAbout(q, axis) {
  const p = dot(q, axis), size = Math.hypot(p, q[3]) || 1;
  return [axis[0] * p / size, axis[1] * p / size, axis[2] * p / size, q[3] / size];
}

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- the skeleton, measured on the model ----
export const CENTRE_BONES = Object.freeze(["pelvis", "spine", "chest", "neck", "head"]);
export const SIDE_BONES = Object.freeze(["clavicle", "armSwing", "armTwist", "foreSwing", "foreTwist", "hand",
  ...["index", "middle", "ring", "little", "thumb"].flatMap((name) => [1, 2, 3].map((k) => `${name}${k}`)), "thighSwing", "thighTwist", "shin", "foot"]);
export const BONES = Object.freeze([...CENTRE_BONES, ...SIDE_BONES.map((name) => `${name}.l`), ...SIDE_BONES.map((name) => `${name}.r`)]); // .l: x > 0

export const JOINTS = Object.freeze({
  pelvis: [0, 1.03, -0.03], spine: [0, 1.12, -0.05], chest: [0, 1.3, -0.055], neck: [0, 1.62, -0.045], head: [0, 1.72, -0.02],
  clavicle: [0.03, 1.57, -0.02], shoulder: [0.24, 1.545, -0.045], elbow: [0.284, 1.215, -0.036], wrist: [0.322, 0.945, 0.012],
  knuckles: [0.334, 0.852, 0.036], fingers: [0.336, 0.806, 0.047], fingertips: [0.338, 0.752, 0.061],
  thumb: [0.352, 0.905, 0.042], thumbMiddle: [0.386, 0.864, 0.076], thumbTip: [0.4, 0.822, 0.097],
  hip: [0.092, 1.01, -0.03], knee: [0.115, 0.545, -0.024], ankle: [0.133, 0.105, -0.052], toes: [0.158, 0.02, 0.15],
});
const J = JOINTS;
// Places on the head (a hand behind it, a harness, a plate on the forehead) are written down with the head joint here, where it was before the neck was
// made shorter (tools/neck-trim.mjs). They are measured from this point, so they stay at the same spot on the head whatever the neck's length.
export const HEAD_MARK = Object.freeze([0, 1.77, -0.02]);
export const onHead = (head, place) => add(rotate(head.turn, sub(place, HEAD_MARK)), head.to);
// The hand's own directions at rest (it hangs with its palm to the front): along the knuckles towards the thumb, along
// the fingers, and out of the palm.
export const HAND = (() => {
  const along = unit(sub(J.fingertips, J.knuckles));
  const thumbward = unit(without([0.91, 0, 0.41], along));
  return { along, thumbward, palm: cross(along, thumbward) };
})();
// The middle of a held bar, at rest.
export const GRIP = Object.freeze(add(add(J.knuckles, scale(HAND.palm, 0.03)), scale(HAND.along, 0.006)));
// The hand's own space (src/domain/hand-grip.js) and the body's, for a direction.
const fromHand = ([along, thumbward, palm]) => add(add(scale(HAND.along, along), scale(HAND.thumbward, thumbward)), scale(HAND.palm, palm));
const toHand = (v) => [dot(v, HAND.along), dot(v, HAND.thumbward), dot(v, HAND.palm)];
// The joints of the fingers and the thumb at rest, in the body's space.
export const FINGER_JOINTS = Object.freeze(Object.fromEntries(Object.entries({ ...FINGERS, thumb: THUMB }).map(([name, joints]) => [name, joints.map((p) => add(GRIP, fromHand(p)))])));
// How each piece of each finger turns in a hand that is closed round `hold`: for each finger three turns, each on top of the one before.
const closedTurns = (hold) => Object.fromEntries(Object.entries(closeHand(hold)).map(([name, { joints }]) => {
  const ahead = [1, 2, 3].map((k) => [unit(fromHand(sub(joints[k], joints[k - 1]))), unit(sub(FINGER_JOINTS[name][k], FINGER_JOINTS[name][k - 1]))]);
  // The fingers bend about the line across the palm; the thumb turns the short way.
  const whole = ahead.map(([to, rest]) => {
    if (name === "thumb") return quatBetween(rest, to);
    const inPalm = quatBetween(rest, HAND.along), [along, , palm] = toHand(to);
    return quatMultiply(quatAxis(HAND.thumbward, -Math.atan2(palm, along) * 180 / Math.PI), inPalm);
  });
  return [name, whole.map((turn, k) => { const own = k === 0 ? turn : quatMultiply(conjugate(whole[k - 1]), turn); return own[3] < 0 ? own.map((v) => -v) : own; })];
}));
const CLOSED = closedTurns(HOLD);
// The bones of the fingers of a hand (its bone for x > 0): `grip` 0 an open hand to 1 a closed one, `hold` what it closes round, in the hand's own space.
export function fingerBones(hand, grip, hold) {
  const turns = hold === undefined ? CLOSED : closedTurns(hold), bones = {};
  for (const [name, joints] of Object.entries(FINGER_JOINTS)) {
    let on = hand;
    turns[name].forEach((turn, k) => { on = bones[`${name}${k + 1}`] = { turn: quatMultiply(on.turn, partOf(turn, grip)), from: joints[k], to: add(rotate(on.turn, sub(joints[k], on.from)), on.to) }; });
  }
  return bones;
}
// Closes the hands of a solved pose round what they really hold: `holds` gives for l and r a line in the world ({ at, way, radius }), or nothing.
// Returns the same lines in the hands' own space.
export function closeOn(bones, grips, holds) {
  const inHand = {};
  for (const side of ["l", "r"]) {
    const line = holds[side];
    if (line === undefined || grips[side] === 0) continue;
    const flip = side === "r", hand = flip ? mirrored(bones["hand.r"]) : bones["hand.l"], back = conjugate(hand.turn), own = (v) => (flip ? mirrorPoint(v) : v);
    const way = toHand(rotate(back, own(line.way))), at = toHand(sub(add(rotate(back, sub(own(line.at), hand.to)), hand.from), GRIP));
    inHand[side] = { at, way: way[1] < 0 ? scale(way, -1) : way, radius: line.radius };
    for (const [name, bone] of Object.entries(fingerBones(hand, grips[side], inHand[side]))) bones[`${name}.${side}`] = flip ? mirrored(bone) : bone;
  }
  return inHand;
}
const partOf = (q, k) => { if (k === 1) return q; const angle = 2 * Math.acos(Math.min(1, q[3])); return quatAxis(unit(q.slice(0, 3)), angle * k * 180 / Math.PI); };
const LENGTHS = { arm: length(sub(J.elbow, J.shoulder)), fore: length(sub(J.wrist, J.elbow)), thigh: length(sub(J.knee, J.hip)), shin: length(sub(J.ankle, J.knee)) };
export const LIMBS = Object.freeze(LENGTHS);
const HINGE = { elbow: [-0.985, -0.1, 0.14], knee: [1, 0, 0] }; // which way each hinge turns when it bends

// How far a wrist that holds something bends from straight, degrees: towards the palm and back, towards the thumb and the little finger.
// A real one goes to about 80, 70, 20 and 35.
export const WRIST = Object.freeze({ palm: 50, back: 70, thumb: 25, little: 35 });
// The hand's direction in the forearm at rest, so that a wrist counts as straight there.
const STRAIGHT = quatBetween(unit(sub(J.wrist, J.elbow)), HAND.along);
// Where the fingers point in a hand turned by `turn` at the end of a forearm that runs along `fore`: [from straight, the most it may be], degrees,
// and the direction of a straight hand.
export function wristOf(turn, fore) {
  const straight = rotate(turn, rotate(STRAIGHT, rotate(conjugate(turn), fore))), along = rotate(turn, HAND.along);
  const off = unit(without(along, straight)), palm = dot(off, rotate(turn, HAND.palm)), thumb = dot(off, rotate(turn, HAND.thumbward));
  const size = Math.hypot(palm, thumb) || 1;
  const most = 1 / Math.hypot(palm / size / (palm > 0 ? WRIST.palm : WRIST.back), thumb / size / (thumb > 0 ? WRIST.thumb : WRIST.little));
  return { bend: Math.acos(Math.max(-1, Math.min(1, dot(along, straight)))) * 180 / Math.PI, most, straight, along };
}
// The same hand, turned back about what it holds as far as the wrist needs: what it holds then lies aslant in the fist, as it does in a person's.
const withinWrist = (turn, fore) => {
  const { bend, most, straight, along } = wristOf(turn, fore);
  return bend <= most ? turn : quatMultiply(quatAxis(unit(cross(along, straight)), bend - most), turn);
};

// An open hand lies flat on something: it only turns on the spot, towards the thumb or the little finger, and stays flat.
const flatWithinWrist = (turn, fore) => {
  const { straight, along } = wristOf(turn, fore), palm = rotate(turn, HAND.palm), flat = without(straight, palm);
  const aside = Math.atan2(dot(cross(unit(flat), along), palm), dot(unit(flat), along)) * 180 / Math.PI; // > 0: towards the thumb
  // The more the forearm stands on the palm (a push-up), the less there is a side to turn to.
  const over = smoothstep(0.4, 0.75, length(flat)) * (aside > 0 ? Math.max(0, aside - WRIST.thumb) : Math.min(0, aside + WRIST.little));
  return over === 0 ? turn : quatMultiply(quatAxis(palm, -over), turn);
};

// Two bones from `from` to `to`, the middle joint towards `pole`. Out of reach: stretched straight at the target.
export function solveLimb(from, to, first, second, pole) {
  const line = sub(to, from), direction = unit(line);
  const reach = Math.min(length(line), (first + second) * 0.9995);
  const along = (first * first - second * second + reach * reach) / (2 * reach);
  const side = unit(without(pole, direction));
  const out = Math.sqrt(Math.max(0, first * first - along * along));
  const middle = add(from, add(scale(direction, along), scale(side, out)));
  return { middle, end: add(from, scale(direction, reach)), hinge: cross(side, direction), missed: Math.max(0, length(line) - reach) };
}

const mirrorPoint = ([x, y, z]) => [-x, y, z];
const mirrorTurn = ([x, y, z, w]) => [x, -y, -z, w];
export const mirrored = ({ turn, from, to }) => ({ turn: mirrorTurn(turn), from: mirrorPoint(from), to: mirrorPoint(to) });

const bend = (degrees) => quatAxis([1, 0, 0], degrees);

// The bones of the trunk alone.
export function trunkOf(pose) {
  const bones = {};
  const put = (name, turn, from, to) => { bones[name] = { turn, from, to }; };
  const carry = (bone, point) => add(rotate(bones[bone].turn, sub(point, bones[bone].from)), bones[bone].to);
  const leaning = (name) => { // `twist`: the turn to the side and the sideways lean of one part of the trunk
    const [turn, lean] = pose.twist?.[name] ?? [0, 0];
    return quatMultiply(quatAxis([0, 1, 0], turn), quatAxis([0, 0, 1], lean));
  };
  put("pelvis", quatMultiply(leaning("pelvis"), bend(pose.pelvis.pitch)), J.pelvis, pose.pelvis.at);
  for (const [name, parent] of [["spine", "pelvis"], ["chest", "spine"], ["neck", "chest"], ["head", "neck"]]) {
    put(name, quatMultiply(bones[parent].turn, quatMultiply(leaning(name), bend(pose[name] ?? 0))), J[name], carry(parent, J[name]));
  }
  return bones;
}

// The shoulder blade turns up with the arm, as a person's does: of the 180 degrees from the arm hanging to the arm overhead, about 60 are
// the blade's. Without it the upper arm folds into the shoulder (the skin tears there). This is the least the girdle rises for an upper arm
// `from` degrees from hanging, from the trunk: nothing below 105, 14 degrees (about 5 cm) from 150. A pose's own `shrug` is kept where it is higher,
// and is all there is with `girdle: "own"` (a scapular pull-up pulls the shoulders down with the arms overhead: that is the exercise).
const DEG_ = Math.PI / 180;
const RISE = 14;
export const riseOf = (from) => RISE * Math.max(0, Math.min(1, (from - 105) / 45));

// How the shoulder turns to point the upper arm along `to` (all in the shoulder girdle's own space): first from hanging to half-way up and in
// front, then the short way on from there. The short way straight from hanging has no answer for an arm overhead: there it spins half round for
// a few degrees of arm, so that the skin between shoulder and arm was wrung and torn. This way that place is behind the back, where no arm goes,
// and an arm that goes overhead in front of the body arrives there with next to no twist left for the skin.
// Its sign is kept (not made w >= 0): it is then one smooth function, also past half a turn, and `writeBones` relies on that.
const REST_ARM = unit(sub(JOINTS.elbow, JOINTS.shoulder));
const ARM_VIA = unit([0.14, -0.57, 0.81]);
const TO_VIA = quatBetween(REST_ARM, ARM_VIA);
export const armSwingOf = (to) => quatMultiply(quatBetween(ARM_VIA, to), TO_VIA);

// Solves a pose:
//   pelvis: { at: [x, y, z], pitch }      where the pelvis joint is, and its lean (positive: forwards)
//   spine, chest, neck, head              forward bend at that joint, degrees, on top of the one below
//   twist: { chest: [turn, lean] }        a part of the trunk turned and leaning to the side, degrees, on top of the one
//                                         below: turn > 0 brings the front round to x > 0, lean > 0 takes the top to x < 0.
//                                         A person has about 5 of turn in the spine and 35 in the chest, and 25 and 20 of lean
//   shrug, protract                       shoulder girdle up, and forwards, degrees
//   girdle                                "own": the girdle does only what `shrug` says, it does not rise with the arm
//   hand: { at, bar, palm, frame, free }  where the middle of what is held is, the direction along it towards the thumb,
//                                         and where the palm faces; frame "chest", "head" or "pelvis" gives them relative to that part at rest;
//                                         free: the palm turns with the forearm, so that the wrist stays straight
//                                         placed: the wrist bends as far as this asks, not only as far as `WRIST` lets it
//   elbow                                 the direction the elbows point to (same frame as the hand)
//   upright                               1: the elbows stay under the hands as far as the arms allow, -1: above them
//                                         (`elbow` then only decides when both would do)
//   foot: { at, turn, pitch, lean }, knee the ankle, how far the toes turn out and point down (degrees), the knees' direction;
//                                         lean: the foot on its side (90: its outer edge down, for x > 0), as in a side plank
//   thick                                 the radius of a held bar that is thicker than most: the hand stays outside it
//   grip                                  0 an open hand to 1 a closed one
//   other                                 optional: the same names, for the side with x < 0 where it does something else
//                                         (one-sided work, a lunge), written as if it were the side with x > 0
// All for the side with x > 0. Returns { bones: Map name -> { turn, from, to } }, `from` being the joint at rest and `to`
// where it goes, missed: how far a hand or foot stayed from its target (0 when it was reached), and lines:
// for each side (l, r) from where to where its arm and its leg have to reach.
export function solvePose(whole, lift) {
  if (lift === undefined && whole.girdle === "own") return solvePose(whole, { l: 0, r: 0 });
  if (lift === undefined) { // the shoulder girdle rises with the arm (see `riseOf`): solve once without that to see how high each arm is, then again
    const first = solvePose(whole, { l: 0, r: 0 });
    const up = (name) => rotate(first.bones[name].turn, [0, 1, 0]);
    const raise = {};
    for (const side of ["l", "r"]) {
      const arm = unit(sub(first.bones[`foreSwing.${side}`].to, first.bones[`armSwing.${side}`].to)), trunk = up("chest");
      raise[side] = riseOf(Math.acos(Math.max(-1, Math.min(1, -(arm[0] * trunk[0] + arm[1] * trunk[1] + arm[2] * trunk[2])))) / DEG_);
    }
    return raise.l === 0 && raise.r === 0 ? first : solvePose(whole, raise);
  }
  const bones = trunkOf(whole);
  let missed = 0;
  const lines = {};
  for (const side of ["l", "r"]) {
    const flip = side === "r";
    // `other`: what differs on the x < 0 side (hand, elbow, foot, knee, shrug, protract, grip), written as if for x > 0.
    const pose = flip && whole.other !== undefined ? { ...whole, ...whole.other } : whole;
    const own = {}; // this side's bones, solved as if it were x > 0
    const set = (name, turn, from, to) => { own[name] = { turn, from, to }; };
    const trunk = flip ? { chest: mirrored(bones.chest), pelvis: mirrored(bones.pelvis), head: mirrored(bones.head) } : bones;
    const at = (bone, point) => { if (bone === "head") return onHead(trunk.head, point); const b = own[bone] ?? trunk[bone]; return add(rotate(b.turn, sub(point, b.from)), b.to); };
    const chest = trunk.chest.turn, pelvis = trunk.pelvis.turn;
    const { frame } = pose.hand;
    const toWorld = frame !== undefined ? { point: (p) => at(frame, p), way: (v) => rotate(trunk[frame].turn, v) } : { point: (p) => p, way: (v) => v };

    const girdle = quatMultiply(chest, quatMultiply(quatAxis([0, 0, 1], (lift[side] > 0 ? Math.max(pose.shrug ?? 0, lift[side]) : pose.shrug ?? 0)), quatAxis([0, 1, 0], -(pose.protract ?? 0))));
    set("clavicle", girdle, J.clavicle, at("chest", J.clavicle));
    const shoulder = at("clavicle", J.shoulder);
    // `hinge` ([y, z]): the hand holds the end of a bar that turns there, so what it goes round runs from there through the hand.
    const rod = pose.hand.hinge, bar = unit(rod === undefined ? toWorld.way(pose.hand.bar) : [0, pose.hand.at[1] - rod[0], pose.hand.at[2] - rod[1]]), palm = unit(toWorld.way(pose.hand.palm));
    let handTurn = quatFrame(HAND.thumbward, HAND.palm, bar, palm);
    // `stagger`: two hands on one thing that runs front to back, one above the other: the x > 0 hand this far along `bar`, the other as far back.
    const heldAt = pose.hand.stagger === undefined ? toWorld.point(pose.hand.at) : add(toWorld.point(pose.hand.at), scale(bar, (flip ? -1 : 1) * pose.hand.stagger));
    const middle = pose.thick === undefined ? GRIP : add(GRIP, scale(HAND.palm, Math.max(0, pose.thick - HOLD.radius))); // a thick bar's middle is further from the palm
    const reachFor = (turn) => {
      const wrist = add(heldAt, rotate(turn, sub(J.wrist, middle)));
      const hint = toWorld.way(pose.elbow);
      const stacked = pose.upright === undefined ? hint : add(sub(add(wrist, [0, -pose.upright * LENGTHS.fore, 0]), shoulder), scale(unit(hint), 0.06));
      return solveLimb(shoulder, wrist, LENGTHS.arm, LENGTHS.fore, stacked);
    };
    let arm = reachFor(handTurn);
    // A free hand turns round what it holds until it is in line with the forearm. That moves the wrist, so: a few rounds.
    if (pose.hand.free) for (let round = 0; round < 6; round++) {
      const along = unit(without(sub(arm.end, arm.middle), bar));
      handTurn = quatFrame(HAND.thumbward, HAND.palm, bar, cross(along, bar));
      arm = reachFor(handTurn);
    }
    // No wrist bends further than a person's. Turning the hand moves the wrist and with it the forearm, so: a few rounds, each half way.
    const fits = (pose.grip ?? 1) > 0.45 ? withinWrist : flatWithinWrist, held = handTurn;
    let fore = unit(sub(arm.end, arm.middle));
    if (!pose.hand.placed) for (let round = 0; round < 12; round++) {
      handTurn = fits(held, fore);
      if (round === 0 && handTurn === held) break;
      arm = reachFor(handTurn);
      fore = unit(add(fore, unit(sub(arm.end, arm.middle))));
    }
    const upper = unit(sub(arm.middle, shoulder));
    fore = unit(sub(arm.end, arm.middle));
    const upperRest = sub(J.elbow, J.shoulder), foreRest = sub(J.wrist, J.elbow);
    const swing = quatMultiply(girdle, armSwingOf(rotate(conjugate(girdle), upper)));
    set("armSwing", swing, J.shoulder, shoulder);
    set("armTwist", quatFrame(upperRest, HINGE.elbow, upper, arm.hinge), J.shoulder, shoulder);
    const foreTurn = quatFrame(foreRest, HINGE.elbow, fore, arm.hinge);
    set("foreSwing", foreTurn, J.elbow, arm.middle);
    const rolled = twistAbout(quatMultiply(handTurn, conjugate(foreTurn)), fore);
    set("foreTwist", quatMultiply(rolled, foreTurn), J.elbow, arm.middle);
    set("hand", handTurn, J.wrist, arm.end);
    const grip = pose.grip ?? 1;
    Object.assign(own, fingerBones(own.hand, grip));

    const hip = at("pelvis", J.hip);
    const flat = quatMultiply(quatAxis([0, 1, 0], pose.foot.turn ?? 0), bend(pose.foot.pitch ?? 0));
    const footTurn = pose.foot.lean === undefined ? flat : quatMultiply(quatAxis([0, 0, 1], -pose.foot.lean), flat);
    const leg = solveLimb(hip, pose.foot.at, LENGTHS.thigh, LENGTHS.shin, pose.knee);
    const thigh = unit(sub(leg.middle, hip)), shin = unit(sub(leg.end, leg.middle));
    const thighRest = sub(J.knee, J.hip), shinRest = sub(J.ankle, J.knee);
    set("thighSwing", quatMultiply(quatBetween(unit(rotate(pelvis, thighRest)), thigh), pelvis), J.hip, hip);
    set("thighTwist", quatFrame(thighRest, HINGE.knee, thigh, leg.hinge), J.hip, hip);
    set("shin", quatFrame(shinRest, HINGE.knee, shin, leg.hinge), J.knee, leg.middle);
    set("foot", footTurn, J.ankle, leg.end);
    missed = Math.max(missed, arm.missed, leg.missed);
    const wrist = add(toWorld.point(pose.hand.at), rotate(handTurn, sub(J.wrist, middle)));
    lines[side] = [[shoulder, wrist], [hip, pose.foot.at]].map((line) => (flip ? line.map(mirrorPoint) : line));

    for (const [name, bone] of Object.entries(own)) {
      bones[`${name}.${side}`] = flip ? mirrored(bone) : bone;
    }
  }
  return { bones, missed, lines };
}

// The bone each one's turn is compared with, so that both describe the same way round (q and -q are the same turn, but
// what is between two of them is not).
const NEAR = { spine: "pelvis", chest: "spine", neck: "chest", head: "neck", clavicle: "chest", armSwing: "clavicle", armTwist: "armSwing", foreSwing: "armTwist",
  foreTwist: "foreSwing", hand: "foreTwist", thighSwing: "pelvis", thighTwist: "thighSwing",
  shin: "thighTwist", foot: "shin",
  ...Object.fromEntries(Object.keys(FINGER_JOINTS).flatMap((name) => [[`${name}1`, "hand"], [`${name}2`, `${name}1`], [`${name}3`, `${name}2`]])) };

const dot4 = (a, b) => a.reduce((sum, x, k) => sum + x * b[k], 0);
// The solved bones as dual quaternions for the drawing: 8 numbers per bone in the order of BONES (the turn, then the
// move), written into `out`.
export function writeBones({ bones }, out = new Float32Array(BONES.length * 8)) {
  const used = {};
  BONES.forEach((name, i) => {
    const { turn, from, to } = bones[name];
    const [base, side] = name.split(".");
    const near = NEAR[base];
    const other = near === undefined ? null : used[near] ?? used[`${near}.${side}`];
    // The upper arm keeps the sign it was solved with, next to the girdle's (see `armSwingOf`): overhead it may be more than half a turn from it.
    const beside = base === "armSwing" ? bones[`${near}.${side}`].turn : turn;
    const sign = other && dot4(beside, other) < 0 ? -1 : 1;
    const q = turn.map((x) => x * sign);
    used[name] = q;
    const move = sub(to, rotate(turn, from));
    out.set(q, i * 8);
    out.set(quatMultiply([...move, 0], q).map((x) => x / 2), i * 8 + 4);
  });
  return out;
}

// ---- the skin ----
// The same sums as the drawing's vertex shader (src/ui/demo-3d.js), for the tools and the tests. `follows`: up to four [bone number, share]
// of one point, `bones`: what writeBones gives.
const blended = (follows, bones) => {
  const q = [0, 0, 0, 0], d = [0, 0, 0, 0];
  for (const [bone, share] of follows) for (let k = 0; k < 4; k++) { q[k] += share * bones[bone * 8 + k]; d[k] += share * bones[bone * 8 + 4 + k]; }
  const size = Math.hypot(...q);
  return [q.map((x) => x / size), d.map((x) => x / size)];
};
const moved = (point, q, d) => add(rotate(q, point), scale(add(sub(scale(d.slice(0, 3), q[3]), scale(q.slice(0, 3), d[3])), cross(q.slice(0, 3), d.slice(0, 3))), 2));
export const blendTurn = (follows, bones) => blended(follows, bones)[0];
export function skinPoint(point, follows, bones) {
  const [q, d] = blended(follows, bones), total = follows.reduce((sum, [, share]) => sum + share, 0);
  let straight = [0, 0, 0];
  for (const [bone, share] of follows) if (share > 0) straight = add(straight, scale(moved(point, [...bones.slice(bone * 8, bone * 8 + 4)], [...bones.slice(bone * 8 + 4, bone * 8 + 8)]), share / total));
  const armpit = 0.65 * smoothstep(0.1, 0.16, Math.abs(point[0])) * smoothstep(1.2, 1.3, point[1]) * (1 - smoothstep(1.42, 1.54, point[1]));
  return add(scale(moved(point, q, d), 1 - armpit), scale(straight, armpit));
}

// The skin of the shoulder has its own shape where the arm points overhead (assets/body/body-rig.js): between bones that are half a turn
// apart, no mix of the two is a shoulder. There is one shape for an arm all but straight up and one for an arm up and out to the side; `to` is where
// the upper arm points in the girdle's own space, `roll` how far it is rolled from `armSwingOf` there, in degrees, `rise` the girdle's.
export const OVERHEAD = Object.freeze([{ to: unit([0.36, 0.93, 0]), roll: 0, rise: 14 }, { to: unit([0.72, 0.69, 0]), roll: -5, rise: 9 }]);
const OVERHEAD_FADE = 60; // degrees from its own direction to where a shape has gone
// How much of each shape each side takes: [l first, l second, r first, r second], each 0 to 1, together at most 1 for a side.
export function overheadOf({ bones }) {
  return ["l", "r"].flatMap((side) => {
    const bone = (name) => (side === "r" ? mirrored(bones[`${name}.r`]) : bones[`${name}.l`]);
    const arm = rotate(conjugate(bone("clavicle").turn), unit(sub(bone("foreSwing").to, bone("armSwing").to)));
    // The nearest place between the two directions: how far it is fades both shapes, where it lies shares them out.
    const [first, second] = OVERHEAD.map(({ to }) => to), across = unit(sub(second, scale(first, dot(first, second))));
    const span = Math.acos(dot(first, second)), place = Math.max(0, Math.min(span, Math.atan2(dot(arm, across), dot(arm, first))));
    const near = add(scale(first, Math.cos(place)), scale(across, Math.sin(place)));
    const all = 1 - smoothstep(0, OVERHEAD_FADE, Math.acos(Math.max(-1, Math.min(1, dot(arm, near)))) / DEG_), other = all * smoothstep(0, 1, place / span);
    return [all - other, other];
  });
}
