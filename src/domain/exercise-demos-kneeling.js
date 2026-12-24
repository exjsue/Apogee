// Demos for the kneeling and face-down stretches (John's batch, 2026-12-22): the half-kneeling hip flexor stretch, the quad and
// hip flexor stretches on the stomach (by hand and with a belt), the half locust and the lower back curl. Same data as exercise-demos.js and built on the
// stretch factory of exercise-demos-stretch.js (held at the far pose, `time.hold`). Form notes and sources: Hypertrophy Evidence
// Reference, "Exercise form". Lengths: the body is 2 tall, so 1 is about 90 cm.

import { add, solvePose } from "./body-rig.js";
import { stretch, hand, merge, STAND } from "./exercise-demos-stretch.js";

const mat = { shape: "box", size: [0.9, 0.02, 2.6], at: [0, 0.01, -0.15], colour: "pad" };
// where a joint of a planned pose is (`bone` like "shin.l": the knee, "foot.l": the ankle)
const jointOf = (pose, bone) => solvePose({ ...merge(STAND, pose), hand: STAND.hand }).bones[bone].to;

// The figure kneeling on its x > 0 leg (knee on the floor, the shin back along it), the other foot flat in front. Hands on the hips.
const REAR = { foot: { at: [0.12, 0.2, -0.41], turn: 0, pitch: 80 }, knee: [0.1, -1, 0.3] };
const FRONT = { foot: { at: [0.13, 0.105, 0.5], turn: 0 }, knee: [0, 0, 1] };
const HALF = { pelvis: { at: [0, 0.55, 0], pitch: 0 }, spine: 0, chest: 0, neck: 0, head: 0, shrug: 0, protract: 0, ...REAR, other: FRONT };
const ON_HIP = [hand(0.186, 1.07, 0.03, null, [-1, 0, 0], { frame: "pelvis", free: false, grip: 0.25 }), [1, 0.1, -0.7]];
const HIPS = [[0, ON_HIP, ON_HIP], [1, ON_HIP, ON_HIP]];

export function kneelingDemos() {
  const demos = {};
  const half = (d) => stretch({ stance: "standing", view: { yaw: -85, tilt: 10, centre: [0, 0.6, 0.1], width: 2.4, height: 1.9 }, equipment: [mat], ...d });

  demos.Kneeling_Hip_Flexor = half({
    arms: HIPS,
    rest: { ...HALF },
    far: { pelvis: { at: [0, 0.5, 0.14], pitch: -8 }, other: { ...FRONT, foot: { at: [0.13, 0.105, 0.5], turn: 0 } } },
    time: { out: 2.6, back: 2.0 },
    steps: [
      "Kneel on a mat with one foot flat on the floor in front of you, shin upright, and the other leg extended behind you with the top of the foot on the floor. Put your hands on your hips. Pad under the knee if the floor is hard.",
      "Tuck your tailbone under and squeeze the buttock of the kneeling leg, then shift your hips forward until you feel the stretch at the front of the hip of the kneeling leg. Keep your chest up and don't arch your lower back.",
      "The tuck matters: without it you mostly arch your back and the hip barely stretches.",
      "Hold for about 15 to 30 seconds, breathing slowly, then swap legs.",
    ],
  });


  // ---- face down ----
  const PRONE = {
    pelvis: { at: [0, 0.188, 0], pitch: 90 }, spine: 0, chest: -6, neck: 4, head: 2, shrug: 0, protract: 0,
    foot: { at: [0.1, 0.225, -0.92], turn: 4, pitch: 70 }, knee: [0.1, -1, 0],
  };
  const FLAT = { foot: PRONE.foot, knee: PRONE.knee };
  const fwd = hand(0.2, 0.1, 0.75, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.3 });
  const flat = (d) => stretch({ stance: "lying", view: { yaw: -80, tilt: 12, centre: [0, 0.3, 0.0], width: 2.6, height: 1.4 }, equipment: [{ ...mat, size: [1.0, 0.02, 2.6] }], ...d });
  // heel towards the buttock with the knee a little off the floor: the hip is extended, so the front of the hip is lengthened too
  // the heel swings up and round the knee, which stays on the floor (a straight line from foot to foot would push the knee through it)
  const FOLDING = [[0.2, [0.1, 0.37, -0.8], 45], [0.4, [0.1, 0.52, -0.52], 35], [0.65, [0.1, 0.58, -0.28], 25]];
  const BENT = { foot: { at: [0.1, 0.52, -0.08], turn: 4, pitch: 20 }, knee: [0.1, -1, 0] };
  // the arm goes from the floor by the head to its place by way of the side: a straight line from hand to hand passes too close to the shoulder
  const OUT = [[0.3, [hand(0.42, 0.1, 0.35), [1, 0.4, 0.2]]], [0.6, [hand(0.38, 0.22, 0.05), [1, 0.5, 0]]]];
  const armTo = (end, via = OUT) => [[0, [fwd, [1, 0.5, 0]]], ...via, [1, end]];
  const prone = ({ chest, neck = 6, head = 2, hands, equipment = [], stance = "lying", steps }) => {
    const farPose = { ...PRONE, ...BENT, chest, neck, head };
    const target = hands(farPose), l = armTo(target.l, target.viaL), r = armTo(target.r, target.viaR);
    return flat({ stance,
      arms: l.map(([t, left], n) => [t, left, r[n][1]]),
      legs: [[0, { ...FLAT, other: FLAT }], ...FOLDING.map(([t, at, pitch]) => [t, { foot: { at, turn: 4, pitch }, knee: [0.1, -1, 0], other: FLAT }]), [1, { ...BENT, other: FLAT }]],
      rest: { ...PRONE }, far: { chest, neck, head }, equipment: [{ ...mat, size: [1.0, 0.02, 2.6] }, ...equipment],
      time: { out: 3.0, back: 2.2 }, steps,
    });
  };
  const gripAt = (pose, off) => add(jointOf(pose, "foot.l"), off);
  demos.Lying_Prone_Quadriceps = prone({
    chest: -18, neck: 9, head: 5,
    hands: (pose) => {
      const g = hand(...gripAt(pose, [0.02, 0.04, -0.05]), null, [-1, 0, 0], { grip: 0.7 });
      return { l: [g, [1, 0.3, 0.1]], r: [fwd, [1, 0.5, 0]], viaR: [[0.3, [fwd, [1, 0.5, 0]]], [0.6, [fwd, [1, 0.5, 0]]]] };
    },
    steps: [
      "Lie face down with your legs straight, resting your forehead on your folded arm.",
      "Bend one knee and raise that leg a little off the floor, bringing the heel towards your buttock. The exercise is described with a partner who holds your knee and ankle, first as you press the foot against their hold and then as they gently push it closer; the figure holds its own foot, which gives the same position.",
      "Keep your hips pressed into the floor and your lower back from arching, so that the stretch is along the front of the thigh and hip. If you can't reach your foot, loop a belt or towel round the ankle.",
      "Hold for about 20 to 30 seconds, breathing slowly, then swap legs. Stop if you feel pain in the knee.",
    ],
  });
  demos.One_Half_Locust = prone({ stance: "supported",
    chest: -26, neck: 14, head: 8,
    hands: (pose) => {
      const g = hand(...gripAt(pose, [0.02, 0.04, -0.05]), null, [-1, 0, 0], { grip: 0.7 });
      const under = hand(0.12, 0.1, 0.0, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.2 });
      return { l: [g, [1, 0.3, 0.1]], r: [under, [0.4, 0.5, -1]], viaR: [[0.3, [hand(0.4, 0.1, 0.4), [1, 0.4, 0.1]]], [0.6, [hand(0.3, 0.1, 0.2), [0.9, 0.5, -0.1]]]] };
    },
    steps: [
      "Lie face down on a mat. Slide your left hand under your left hip bone to pad the hip and pubic bone.",
      "Bend your right knee, take hold of that foot with your right hand, and lift the foot and your shoulders off the floor together. You should feel a stretch along the front of the right thigh and hip, and across your chest and shoulders.",
      "Lift only as high as is comfortable and keep your neck long: look at the floor ahead of you, not up. Skip it if it bothers your lower back.",
      "Hold for about 10 to 20 seconds, breathing slowly, then swap sides.",
    ],
  });
  // a belt round one foot, both hands pulling on it: the hip and knee lift off the floor as the heel comes in
  {
    const belt = { shape: "cable", radius: 0.012, from: "foot", held: true, on: "hands", colour: "strap" };
    const grip = (x) => hand(x, 0.28, 0.2, null, [-1, 0, 0], { grip: 0.8 });
    demos.Intermediate_Hip_Flexor_and_Quad_Stretch = prone({
      chest: -14, neck: 8, head: 4, equipment: [belt],
      hands: () => ({ l: [grip(0.2), [1, 0.4, -0.3]], r: [grip(0.2), [1, 0.4, -0.3]], viaL: [[0.3, [hand(0.42, 0.1, 0.35), [1, 0.4, 0.2]]], [0.6, [hand(0.27, 0.26, 0.2), [1, 0.4, -0.15]]]], viaR: [[0.3, [hand(0.42, 0.1, 0.35), [1, 0.4, 0.2]]], [0.6, [hand(0.27, 0.26, 0.2), [1, 0.4, -0.15]]]] }),
      steps: [
        "Lie face down on a mat with a belt, rope or band looped round one foot, and hold the ends in both hands.",
        "Bend that knee and pull the belt gently towards your hands, so that the heel comes towards your buttock and your knee and hip lift off the floor. You should feel the stretch along the front of the thigh and hip.",
        "Keep your other leg and your hips down and your lower back from arching. Let the belt do the work and don't yank it.",
        "Hold for about 10 to 20 seconds, breathing slowly, then swap legs.",
      ],
    });
  }
  // lying on the stomach, arms out to the sides: the chest lifts using the lower back, the hands only rest on the floor
  {
    const out = hand(0.85, 0.075, 0.5, [0, 0, 1], [0, -1, 0], { faces: [0, -1, 0], grip: 0.2 });
    demos.Lower_Back_Curl = flat({ stance: "supported",
      arms: [[0, [out, [0.5, 0.5, 0.2]], [out, [0.5, 0.5, 0.2]]], [1, [hand(0.85, 0.09, 0.5, [0, 0, 1], [0, -1, 0], { faces: [0, -1, 0], grip: 0.2 }), [0.5, 0.5, 0.2]], [hand(0.85, 0.09, 0.5, [0, 0, 1], [0, -1, 0], { faces: [0, -1, 0], grip: 0.2 }), [0.5, 0.5, 0.2]]]],
      rest: { ...PRONE, chest: 0, neck: 0, head: 0, foot: PRONE.foot },
      far: { spine: -8, chest: -24, neck: 12, head: 6 },
      time: { out: 1.8, back: 2.0, hold: 1 },
      steps: [
        "Lie on your stomach with your legs straight and your arms out to your sides, palms down. Rest your forehead on the floor.",
        "Using your lower back muscles, lift your chest off the floor and look slightly ahead. Don't push yourself up with your arms: they stay light on the floor.",
        "Lift only until your ribs come off the floor. Higher just squeezes the lower back.",
        "Lower slowly with control. Do 10 to 20 repetitions.",
      ],
    });
  }

  return demos;
}
