// Standing cable flies, rear delt flies, face pulls and upright rows whose shoulders move the way people's do (2026-12-23). The arms used to swing about
// shoulders that stood still. exercise-demos.js builds each of them as before (its grip, path, equipment and steps); this file then lays the
// shoulder girdle's own part over it, by the same rules for every variation, as exercise-demos-raises.js does for the raises.
//
// Flies and face pulls. Where the shoulder is, forwards and back, follows from where the arm points: forwards with the arm in front of the body, back with
// the arm out to the side.
// - Measured with pins in the bones: from the arm out to the side to the arm across the chest the blade turns about 27 degrees (doi.org/10.1016/j.jse.2006.06.011).
// - Measured with sensors, face down: with the arm out to the side and the blades pulled together, the collarbone is 8 to 18 degrees further back than
//   standing at ease, and lower, not higher; the blade turns up 10 to 19 degrees there, half of what it does in a raise (doi.org/10.2519/jospt.2010.3018).
// - Worked out from that: this skeleton has one angle for collarbone and blade together. It goes from about 10 forwards to about 12 back in a rear delt fly.
//   In a cable fly it goes a little less far, since its steps say to keep the shoulders quiet.
// The hand of an arm in front goes along with the shoulder; an arm out to the side turns about its hand instead, so that the hand ends where it did.
//
// Upright rows. The elbows go up and out to the side, so the shoulder rises as in a raise to the side, by the same tables. Weight in hanging hands pulls it
// down a little first.
//
// Judgement, all of it small: how far a hanging weight draws the shoulder forwards, the chest that opens and closes (3 degrees), the body that
// leans in against the cables (1.5 degrees), and the turn towards an arm that works alone (2 degrees).

import { smooth } from "./smooth.js";
import { whenOpened } from "./when-opened.js";
import { add, sub, scale, dot, length, rotate, quatAxis, solvePose } from "./body-rig.js";
import { armsOf, riseWith, backWith } from "./exercise-demos-raises.js";

// How far forwards the shoulder is, degrees, by where a level arm points: 0 straight out to the side, 90 straight to the front.
const TOWARDS = [-60, -20, 0, 30, 60, 90, 120], FORWARD = [-14, -13, -10, -3.5, 3.5, 8, 11];
const ANKLE = 0.105;
const SAMPLES = 20; // poses worked out on the way, evenly spread
const DEG = Math.PI / 180;

// `drag`: how much further forwards a weight draws the shoulder of the hanging or reaching arm, degrees; `up`: how much of a raise's rise there is, arm in front and
// arm to the side; `chest`: its bend at the start and at the end; `lean`: how far the whole body tips forwards about the ankles by the end;
// `turn`: of the chest towards an arm that works alone, at the start and at the end; `elbow`: where it points; `rests`: the head lies on something;
// `start`: how much further out, up and in front than built the hand starts, so that what it holds rests in front of the leg and not in it;
// `soft`: how much shorter than built the arm starts, so that the elbow doesn't snap out of a straight arm; `stance`: how much further back the feet are;
// `rails`: how much further in front the machine is whose bar runs on upright rails (the bar then stays on them, whatever the body does).
const FLY = { up: [0.3, 0.3], chest: [-3, 2], lean: 1.5, turn: [2, -2], effort: { shrug: 0.5 } };
const REAR = { drag: 4, up: [0.5, 0.35], chest: [1, -2], lean: 0, turn: [-1, 2], effort: { shrug: 0.5, chest: -1 } };
const BENT = { ...REAR, start: [0, 0, 0.075], stance: -0.04 };
const ON_PAD = { ...REAR, chest: [0, 0], turn: undefined };
const FACE = { ...REAR, elbow: [1, -0.1, -0.2], soft: 0.03 };
const UPRIGHT = { upright: true, elbow: [1, 0.2, -0.15], start: [0, 0, 0.08], chest: [0.5, -1], lean: -1, effort: { shrug: 0.5, chest: -1 } };
const BELLS = { ...UPRIGHT, start: [0, 0, 0.115] };
const SMITH = { ...UPRIGHT, start: [0, 0, 0], rails: 0.035 };

const MOVES = {
  Cable_Crossover: FLY, Low_Cable_Crossover: FLY, "apogee-standing-cable-fly-mid-height": FLY, Cable_Iron_Cross: FLY, "apogee-band-chest-fly": FLY, "Cross_Over_-_With_Bands": FLY,
  "Single-Arm_Cable_Crossover": FLY, "apogee-one-arm-high-to-low-cable-fly": FLY, "apogee-one-arm-low-to-high-cable-fly": FLY, "apogee-kneeling-cable-fly": { ...FLY, lean: 0 },
  "apogee-bent-over-dumbbell-reverse-fly": BENT, "Seated_Bent-Over_Rear_Delt_Raise": { ...REAR, start: [0.08, 0, 0] }, "Back_Flyes_-_With_Bands": REAR, "Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench": { ...BENT, chest: [0, 0], rests: true, effort: { pelvis: { at: [0, 0, 0], pitch: 0 }, chest: 0, neck: 0, head: 0, shrug: 0.5 } },
  "apogee-one-arm-bent-over-cable-reverse-fly": REAR, "apogee-one-arm-cable-rear-delt-fly": REAR, Cable_Rear_Delt_Fly: REAR, Band_Pull_Apart: REAR,
  Reverse_Flyes: ON_PAD, Reverse_Flyes_With_External_Rotation: ON_PAD, Dumbbell_Lying_Rear_Lateral_Raise: ON_PAD, "Dumbbell_Lying_One-Arm_Rear_Lateral_Raise": ON_PAD, "apogee-incline-cable-rear-delt-fly": ON_PAD,
  Reverse_Machine_Flyes: ON_PAD, "apogee-one-arm-machine-rear-delt-fly": ON_PAD,
  Face_Pull: FACE, "apogee-seated-face-pull": { ...FACE, chest: [2, 1.5] }, "apogee-band-face-pull": FACE,
  Upright_Barbell_Row: UPRIGHT, Standing_Dumbbell_Upright_Row: BELLS, "Dumbbell_One-Arm_Upright_Row": BELLS, "apogee-wide-grip-upright-row": UPRIGHT, Upright_Cable_Row: UPRIGHT,
  "apogee-rope-upright-row": UPRIGHT, "Upright_Row_-_With_Bands": UPRIGHT, Smith_Machine_Upright_Row: SMITH, "Smith_Machine_One-Arm_Upright_Row": SMITH,
};

function move(demo, demoPose, { drag = 0, up, chest, lean = 0, turn, upright = false, start = [0, 0, 0], soft = 0, stance = 0, rails = 0, rests = false, elbow, effort }) {
  const { via, sway, arc, through, rides, ...others } = demo, moments = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);
  const built = moments.map((k) => demoPose(demo, k)), arms = built.map(armsOf);
  const twoSides = demo.rest.other?.hand !== undefined; // the other arm does something else: it stays where it is
  const rigid = demo.equipment.some(({ on, shape }) => on === "hands" && shape !== "cable"); // one thing in both hands: they stay as far apart as they are
  const longest = 0.97 * length(sub(built[0].hand.at, arms[0][0].shoulder)); // a dead straight arm would snap out of it
  let hang = 0;

  // Up and forwards for one arm. `k`: how far its own work is.
  const girdle = ({ way: [out, , on], angle }, k) => {
    if (upright) return { shrug: -1 + 1.15 * riseWith(0.2, angle), protract: -backWith(0.2, angle) };
    const level = Math.sin(angle * DEG), front = Math.max(0, Math.min(1, on / (Math.hypot(out, on) || 1)));
    return { shrug: up[0] * riseWith(1, angle) * front + up[1] * riseWith(0, angle) * (1 - front),
      protract: level * smooth(TOWARDS, FORWARD, Math.max(-60, Math.min(120, Math.atan2(on, out) / DEG))) + drag * (1 - k) };
  };
  const pose = (k, i) => {
    const was = built[i], one = { ...was, ...girdle(arms[i][0], k) }, ease = k * k * (3 - 2 * k), at = ([from, to]) => from + (to - from) * ease;
    if (twoSides) one.other = { ...was.other, shrug: Math.min(1, demo.rest.shrug), protract: demo.rest.protract };
    one.chest = demo.rest.chest + at(chest);
    one.neck = (rests ? demo.rest.neck : was.neck) - at(chest) / 2; // the head stays more level than the chest
    if (elbow !== undefined) one.elbow = elbow; // out to the side all the way: in an upright row they used to go behind the back first, in a face pull down
    if (lean !== 0) { // the whole body, about the ankles
      const feet = [demo.rest.foot, demo.rest.other?.foot ?? demo.rest.foot], about = [0, ANKLE, (feet[0].at[2] + feet[1].at[2]) / 2];
      one.pelvis = { at: add(about, rotate(quatAxis([1, 0, 0], lean * ease), sub(was.pelvis.at, about))), pitch: was.pelvis.pitch + lean * ease };
    }
    if (twoSides && turn !== undefined) one.twist = { chest: [at(turn), 0] };
    // The hand goes where the shoulder goes.
    const by = sub(armsOf(one)[0].shoulder, arms[i][0].shoulder), { way: [out, , on], angle } = arms[i][0];
    const straight = rotate(solvePose(one).bones.chest.turn, [0, 0, 1]), side = Math.sin(angle * DEG) * (1 - Math.max(0, Math.min(1, on / (Math.hypot(out, on) || 1))));
    const [x, y, z] = upright ? [by[0], by[1], 0] : sub(by, scale(straight, side * dot(by, straight)));
    const to = add(add(was.hand.at, [rigid ? 0 : x, y, z + rails]), scale(start, 1 - k * k)), { shoulder } = armsOf(one)[0];
    if (upright) { // at the start the arm hangs all but straight; how far the hand has to move up or down for that wears off on the way
      if (k === 0) hang = shoulder[1] - Math.sqrt(longest ** 2 - (to[0] - shoulder[0]) ** 2 - (to[2] - shoulder[2]) ** 2) - to[1];
      one.hand = { ...was.hand, at: add(to, [0, hang * (1 - k) ** 2, 0]) };
    } else { // the elbow keeps the bend it had
      const line = sub(to, shoulder), far = length(sub(was.hand.at, arms[i][0].shoulder)) * (1 - soft * (1 - k) ** 2);
      one.hand = { ...was.hand, at: add(shoulder, scale(line, far / length(line))) };
    }
    const { foot, knee, ...moving } = one;
    return moving;
  };
  const poses = moments.map(pose), last = poses[SAMPLES];
  const ahead = ([x, y, z]) => [x, y, z + rails];
  const equipment = rails === 0 ? demo.equipment : demo.equipment.map((part) => (part.on !== undefined ? part
    : { ...part, ...(part.at ? { at: ahead(part.at) } : {}), ...(part.ends ? { ends: part.ends.map(ahead) } : {}) }));
  return { ...others, equipment, ...(rails === 0 ? { rides } : {}), ...(twoSides ? { shoulders: "both" } : {}),
    rest: { ...demo.rest, ...poses[0], ...(stance !== 0 ? { foot: { ...demo.rest.foot, at: add(demo.rest.foot.at, [0, 0, stance]) } } : {}) }, far: { ...demo.far, ...last }, through: moments.slice(1, SAMPLES).map((k, i) => [k, poses[i + 1]]),
    effort: { ...demo.effort, ...effort } };
}

// The demos of `built` that move by the rules above. `demoPose`: what works out a demo's pose (exercise-demos.js).
export const flyDemos = (built, demoPose) => whenOpened(MOVES, (id, how) => move(built[id], demoPose, how));
