// More kneeling and lunge stretches (second kneeling batch, 2026-12-22): iron crosses (face down) and the chest stretch on a
// stability ball (all fours). Same data as exercise-demos.js, built on the stretch factory of exercise-demos-stretch.js.
// Form notes and sources: Hypertrophy Evidence Reference, "Exercise form". Lengths: the body is 2 tall, so 1 is about 90 cm.

import { stretch, hand } from "./exercise-demos-stretch.js";

const mat = { shape: "box", size: [0.9, 0.02, 2.6], at: [0, 0.01, -0.15], colour: "pad" };
const FLOORH = (z, x = 0.3) => hand(x, 0.075, z, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.05 });

export function kneelingMoreDemos() {
  const demos = {};
  
  // ---- iron crosses: face down, arms out, one knee bent, the leg swung across the back to the floor on the other side ----
  {
    const PRONE = { pelvis: { at: [0, 0.188, 0], pitch: 90 }, spine: 0, chest: -4, neck: 4, head: 2, shrug: 0, protract: 0, foot: { at: [0.1, 0.225, -0.92], turn: 4, pitch: 70 }, knee: [0.1, -1, 0] };
    const T = hand(0.85, 0.075, 0.5, [0, 0, 1], [0, -1, 0], { faces: [0, -1, 0], grip: 0.2 });
    const FLAT = { foot: PRONE.foot, knee: PRONE.knee };
    const across = { foot: { at: [-0.42, 0.3, -0.3], turn: 4, pitch: 40 }, knee: [1, 0.5, -0.3] };
    demos.Iron_Crosses_stretch = stretch({
      stance: "lying", view: { yaw: -40, tilt: 25, centre: [0, 0.3, 0], width: 2.6, height: 1.5 }, equipment: [{ ...mat, size: [1.4, 0.02, 2.6] }],
      arms: [[0, [T, [0.5, 0.5, 0.2]], [T, [0.5, 0.5, 0.2]]], [1, [T, [0.5, 0.5, 0.2]], [T, [0.5, 0.5, 0.2]]]],
      legs: [[0, { ...FLAT, other: FLAT }], [0.2, { foot: { at: [0.09, 0.33, -0.85], turn: 4, pitch: 66 }, knee: [0.45, -1, 0], other: FLAT }], [0.4, { foot: { at: [0.02, 0.42, -0.72], turn: 4, pitch: 60 }, knee: [1, -0.6, 0], other: FLAT }], [0.7, { foot: { at: [-0.22, 0.4, -0.5], turn: 4, pitch: 48 }, knee: [1, 0, -0.15], other: FLAT }], [1, { ...across, other: FLAT }]],
      rest: { ...PRONE, twist: { pelvis: [0, 0], spine: [0, 0], chest: [0, 0] } }, far: { pelvis: { at: [0, 0.21, 0], pitch: 90 }, twist: { pelvis: [0, 42], spine: [-18, 0], chest: [-20, 0] } }, // the hip rolls up and lets the leg come over
      time: { out: 1.6, back: 1.6, hold: 0.5 },
      steps: [
        "Lie face down with your arms straight out to your sides, palms pressed to the floor, and your legs straight.",
        "Bend one knee and swing that leg across the back of your body, aiming to touch the foot to the floor near your opposite hand. Keep your chest and both arms on the floor.",
        "Bring the leg back quickly and repeat with the other leg. The figure shows one side; you alternate sides.",
        "Do 10 to 20 repetitions in total, keeping the swing within what feels comfortable in your hips and lower back. This is a moving stretch, not a held one.",
      ],
    });
  }

  // ---- chest stretch on a stability ball: on all fours beside the ball, one elbow on top of it, the chest sinks towards the floor ----
  {
    const FOURS = { pelvis: { at: [0, 0.55, 0], pitch: 88 }, spine: 0, chest: 0, neck: -4, head: -2, shrug: 0, protract: 6, foot: { at: [0.12, 0.2, -0.41], turn: 0, pitch: 80 }, knee: [0.1, -1, 0.3] };
    const ball = (centre, radius) => [{ shape: "ball", radius, at: centre, colour: "frame" }];
    const ON_BALL = hand(0.6, 0.64, 0.8, null, [0, -1, 0], { faces: [0, -1, 0], grip: 0.1 });
    demos.Chest_Stretch_on_Stability_Ball = stretch({
      stance: "plank", view: { yaw: -10, tilt: 14, centre: [0.3, 0.4, 0.2], width: 2.6, height: 1.5 }, equipment: [mat, ...ball([0.75, 0.3, 0.45], 0.3)],
      arms: [[0, [FLOORH(0.5), [1, 0, -0.1]], [FLOORH(0.5), [1, 0, -0.1]]], [0.5, [hand(0.4, 0.4, 0.6, null, [0, -1, 0], { faces: [0, -1, 0] }), [1, 0.3, 0]], [FLOORH(0.5), [1, 0, -0.1]]], [1, [ON_BALL, [1, 0.3, -0.1]], [FLOORH(0.5), [1, 0, -0.1]]]],
      rest: { ...FOURS }, far: { pelvis: { at: [0, 0.48, -0.1], pitch: 72 }, spine: 8, chest: 10, protract: 10 },
      time: { out: 3.0, back: 2.2 },
      steps: [
        "Get on your hands and knees next to a stability ball, on a mat if the floor is hard.",
        "Put the arm on the ball side out to your side and rest your elbow and forearm on top of the ball. The other hand stays on the floor.",
        "Sink your chest towards the floor, keeping your arm on the ball and your hips over your knees, until you feel the stretch across your chest and the front of that shoulder. Stop short of any pinch in the shoulder.",
        "Hold for about 20 to 30 seconds, breathing slowly, then swap sides.",
      ],
    });
  }
  return demos;
}
