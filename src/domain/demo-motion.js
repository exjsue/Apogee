// Makes the figure of an exercise demo move like a person instead of a machine. src/domain/exercise-demos.js says where the
// movement goes; this adds what a body does by itself while it goes there. Pure functions: no DOM, no three.js.
//
// - The body works: at the hardest part of the drive it does what the demo's `effort` says, and it braces just before.
// - Nothing is rigid: the trunk, neck and head follow on springs, each a moment after the one below it, and swing past a
//   little before they settle.
// - It breathes: in while the weight comes down, out while it is driven.
// - It is never exactly symmetrical or the same twice: slow shifts of weight, small turns of the chest and head, and in
//   free-hand work one hand a moment behind the other.
//
// The movement itself stays exact: the feet, and hands on something fixed, do not leave their place.

import { demoPhase, demoPose, demoReturns, demoSeconds, valueAt, holdOf } from "./exercise-demos.js";
import { add, sub, scale, dot, length, quatAxis, rotate, LIMBS, trunkOf, solvePose } from "./body-rig.js";

// How much each kind of stance lets the body wander: sideways shift of the hips, [turn, lean] of hips, chest and head
// (degrees), and how much the knees stir.
const STANCES = {
  standing: { shift: 0.012, pelvis: [1.8, 1.0], chest: [1.7, -1.2], head: [4, 1.5], knees: 0 },
  seated: { shift: 0, pelvis: [0.4, 0.3], chest: [1.8, 1.1], head: [3.5, 1.5], knees: 0.03 },
  lying: { shift: 0, pelvis: [0, 0.5], chest: [0.8, 0.8], head: [2.5, 1.5], knees: 0.1 },
  supported: { shift: 0, pelvis: [0.3, 0.4], chest: [0.8, 0.6], head: [2.5, 1.5], knees: 0 }, // face down on a bench
  hanging: { shift: 0.012, pelvis: [3.5, 1.6], chest: [0.6, -1.2], head: [3, 1], knees: 0 },
  plank: { shift: 0.004, pelvis: [0.5, 1.2], chest: [0.4, -0.6], head: [2.5, 1.5], knees: 0 },
};

// A spring that is pulled along: the weights of the moments before now. It lags, swings past and settles.
const spring = (perSecond, damping) => {
  const turn = 2 * Math.PI * perSecond, own = turn * Math.sqrt(1 - damping * damping), step = 0.03;
  const taps = Array.from({ length: Math.ceil(5 / (damping * turn) / step) }, (_, i) => (i + 0.5) * step)
    .map((ago) => [ago, Math.exp(-damping * turn * ago) * Math.sin(own * ago)]);
  const total = taps.reduce((sum, [, weight]) => sum + weight, 0);
  return taps.map(([ago, weight]) => [ago, weight / total]);
};
const BODY = spring(1.7, 0.6), LEGS = spring(1.0, 0.4);
const LATER = { pelvis: 0, spine: 0.03, chest: 0.06, shrug: 0.04, protract: 0, neck: 0.12, head: 0.16 }; // seconds after the hips

// Slow, never repeating in step with the exercise.
const wave = (seconds, period, start) => 0.65 * Math.sin(2 * Math.PI * seconds / period + start) + 0.35 * Math.sin(2 * Math.PI * seconds / (period * 0.43) + 2 * start);

// What the body is doing: how hard it drives (0 to 1), how much it braces before that, and how full the lungs are.
function doing(demo, seconds) {
  const total = demoSeconds(demo), { out, back } = demo.time, t = ((seconds % total) + total) % total;
  const second = demo.lowers || (demo.alternates && t >= out + holdOf(demo)); // which half does the work now
  const [from, long] = second ? [out + holdOf(demo), back] : [0, out];
  const until = (start) => (((start - t) % total) + total) % total;
  const x = (t - from) / long, before = demo.alternates ? Math.min(until(0), until(out + holdOf(demo))) : until(from);
  const drive = x > 0 && x < 1 ? Math.sin(Math.PI * x ** 0.7) ** 1.5 : 0;
  const brace = before < 0.5 ? Math.sin(Math.PI * before / 0.5) ** 2 : 0;
  if (demo.alternates) return { drive, brace, breath: (1 + Math.cos(2 * Math.PI * t / total)) / 2 }; // one breath a repetition
  const breath = x >= 0 && x <= 1 ? (1 + Math.cos(Math.PI * x)) / 2 : (1 - Math.cos(Math.PI * Math.min(1, (((t - from - long) % total) + total) % total / (total - long)))) / 2;
  return { drive, brace, breath };
}

// How far a limb of length `whole` is asked to go beyond where it comfortably ends, along that line.
function beyond([from, to], whole) {
  const line = sub(to, from), far = length(line), easy = 0.975 * whole, end = 0.9985 * whole;
  if (far <= easy) return [0, 0, 0];
  const reached = easy + (end - easy) * (1 - Math.exp((easy - far) / (end - easy)));
  return scale(line, (far - reached) / far);
}

// The movement itself at a moment: the whole pose, or one number of the trunk.
const poseWhen = (demo, seconds) => demoPose(demo, demoPhase(demo, seconds), demoReturns(demo, seconds));
const valueWhen = (demo, path, seconds) => valueAt(demo, path, demoPhase(demo, seconds), demoReturns(demo, seconds));

// The pose `seconds` into the exercise. `loose` (0 to 1) is how much the body wanders: at 0 every repetition is the same, so
// that a moment of it always shows the same pose (the scrubber).
export function demoPoseAt(demo, seconds, loose = 1) {
  const drift = (period, start) => loose * (demo.wander ?? 1) * wave(seconds, period, start); // `wander`: a demo whose body sways more or less than its stance does
  const { effort, stance } = demo, wander = STANCES[stance];
  const base = poseWhen(demo, seconds), pose = { ...base };
  const past = (weights, later, value) => weights.reduce((sum, [ago, weight]) => sum + weight * value(seconds - later - ago), 0);
  const work = (later) => past(BODY, later, (when) => { const { drive, brace } = doing(demo, when); return drive - 0.35 * brace; });
  const works = Object.fromEntries(Object.entries(LATER).map(([name, later]) => [name, work(later)]));
  const { breath } = doing(demo, seconds - 0.05);

  // The trunk above the hips: where the exercise puts it, on a spring, and what the effort and the breath add.
  for (const name of ["spine", "chest", "neck", "head"]) {
    pose[name] = past(BODY, LATER[name] / 2, (when) => valueWhen(demo, [name], when))
      + (effort[name] ?? 0) * works[name];
  }
  for (const name of ["shrug", "protract"]) pose[name] += (effort[name] ?? 0) * works[name];
  pose.chest -= (stance === "lying" || stance === "supported" ? 1.5 : 2.5) * breath;
  pose.neck += 2 * breath;
  pose.shrug += 2 * breath;
  // An arm that lifts on its own has its own girdle (`shoulders: "both"`): it works and breathes along with the other one.
  if (demo.shoulders === "both") pose.other = { ...pose.other, shrug: base.other.shrug + (pose.shrug - base.shrug), protract: base.other.protract + (pose.protract - base.protract) };

  const at = effort.pelvis?.at ?? [0, 0, 0];
  pose.pelvis = {
    at: add(add(base.pelvis.at, scale(at, works.pelvis)), [wander.shift * drift(6.1, 0.4), 0, 0.4 * wander.shift * drift(4.7, 2)]),
    pitch: (demo.flow === undefined ? base.pelvis.pitch : past(BODY, demo.flow.pelvis, (when) => valueWhen(demo, ["pelvis", "pitch"], when))) + (effort.pelvis?.pitch ?? 0) * works.pelvis,
  };
  const lopsided = works.chest; // the harder it is, the more one side does
  pose.twist = {
    pelvis: [wander.pelvis[0] * drift(7.3, 1), wander.pelvis[1] * drift(6.1, 0.9)],
    chest: [wander.chest[0] * (drift(5.9, 3) + 0.3 * lopsided), wander.chest[1] * (drift(6.1, 0.7) + 0.5 * lopsided)],
    head: [wander.head[0] * drift(8.3, 2.2), wander.head[1] * drift(5.3, 4)],
  };
  for (const [name, start] of Object.entries(demo.rest.twist ?? {})) { // the exercise's own turn and sideways bend, on the same springs
    const own = start.map((_, i) => (name === "pelvis" ? base.twist.pelvis[i] : past(BODY, LATER[name] / 2, (when) => valueWhen(demo, ["twist", name, i], when))));
    pose.twist[name] = own.map((x, i) => x + (pose.twist[name]?.[i] ?? 0));
  }

  if (wander.knees > 0) {
    const stir = (start) => [wander.knees * (drift(5.1, start) + works.pelvis), 0, 0];
    pose.knee = add(base.knee, stir(0));
    pose.other = { ...pose.other, knee: add(base.knee, stir(2.4)) };
  }
  if (demo.legs === "held") { // legs that are held straight or bent on purpose go along with the hips
    const by = sub(pose.pelvis.at, base.pelvis.at), along = (foot) => ({ ...foot, at: add(foot.at, by) });
    pose.foot = along(base.foot);
    if (base.other?.foot !== undefined) pose.other = { ...pose.other, foot: along(base.other.foot) };
  } else if (stance === "hanging") { // the legs hang from the hips: they trail behind and swing on
    const behind = (weights) => past(weights, 0, (when) => poseWhen(demo, when).foot.at[1]);
    const trail = base.foot.at[1] - behind(LEGS);
    const foot = (start) => ({ ...base.foot, at: add(base.foot.at, [0.012 * drift(5.7, start), 0, -0.3 * trail + 0.02 * drift(4.3, start / 2)]), pitch: (demo.flow === undefined ? 18 : base.foot.pitch) + 40 * trail });
    pose.foot = foot(0);
    pose.other = { ...pose.other, foot: foot(1.1) };
  }

  const top = (one) => trunkOf(one).neck.to; // between the shoulders
  if (stance === "lying") { // the upper back and the head stay on the bench: the ribs rise between them and the hips
    const { rest } = demo;
    if (!demo.headFree) pose.neck = rest.neck + 0.9 * (rest.spine + rest.chest - pose.spine - pose.chest) + 2 * works.neck;
    const off = rotate(quatAxis([1, 0, 0], rest.pelvis.pitch), [0, 0, 1]); // straight away from the bench, flat or inclined
    pose.pelvis.at = add(pose.pelvis.at, scale(off, dot(sub(top(rest), top(pose)), off)));
  }
  if (demo.rides) { // what is held goes where the shoulders go
    const [x, y, z] = scale(sub(top(pose), top(base)), 0.9);
    const free = demo.equipment.some(({ on }) => on === "hand"); // else a bar: it stays in the middle and level
    pose.hand = { ...base.hand, at: add(base.hand.at, [free ? x : 0, y, z]) };
    if (free) {
      const late = poseWhen(demo, seconds - 0.06).hand;
      const stray = [0.006 * drift(3.7, 1), 0, 0.008 * drift(4.9, 2)];
      // A hand that does something else (it leans on a bench) stays where it is.
      if (demo.rest.other?.hand === undefined) pose.other = { ...pose.other, hand: { ...late, at: add(add(late.at, [-x, y, z]), stray) } };
      else if (demo.rides === "both") { const own = poseWhen(demo, seconds - 0.06).other.hand; pose.other = { ...pose.other, hand: { ...own, at: add(add(own.at, [-x, y, z]), stray) } }; }
    }
  }

  // A limb never snaps straight: near its full length it gives way, softly. A free weight comes along with the hand; on
  // something fixed, and over the feet or a supporting hand, the hips give way instead.
  const free = demo.equipment.some(({ on }) => on === "hand");
  for (let round = 0; round < 4; round++) {
    const { lines } = solvePose(pose), [left, right] = [lines.l, lines.r];
    // A hand placed on the ribcage or the head goes along with it: nothing has to give way for that arm.
    const arms = [left, right].map(([arm], i) => (((i === 1 && pose.other?.hand) || pose.hand).frame === undefined ? beyond(arm, LIMBS.arm + LIMBS.fore) : [0, 0, 0]));
    const legs = [left, right].map(([, leg]) => beyond(leg, LIMBS.thigh + LIMBS.shin));
    if ([...arms, ...legs].every((over) => length(over) < 1e-5)) break;
    let give = scale(add(...legs), 0.5);
    if (free) {
      const [x, y, z] = arms[1], hand = pose.other?.hand ?? pose.hand;
      if (demo.rest.other?.hand === undefined || demo.rides === "both") pose.other = { ...pose.other, hand: { ...hand, at: sub(hand.at, [-x, y, z]) } };
      else give = add(give, scale(arms[1], 0.5)); // a hand on a bench never leaves it: the body comes down to it
      pose.hand = { ...pose.hand, at: sub(pose.hand.at, arms[0]) };
    } else if (demo.equipment.every(({ on }) => on !== "chest")) give = add(give, scale(add(...arms), 0.5));
    pose.pelvis = { ...pose.pelvis, at: add(pose.pelvis.at, give) };
  }
  return pose;
}
