// Demos whose hands were built with the thumb on the wrong side: palms facing out where the steps say they face each other, or bent back at the wrist.
// `bar` runs towards the thumb, so a hand that hangs with the palm in has its thumb forward, and the same hand overhead has it backward (towards the
// head when lying down). Pure: turns the grip round and leaves the place of the hand as it was.

import { scale } from "./body-rig.js";
import { whenOpened } from "./when-opened.js";

const ONE = [ // the hand of the pose (and its mirror image), not an `other` hand of its own
  "Ab_Roller", "Band_Good_Morning_Pull_Through", "Barbell_Ab_Rollout_-_On_Knees", "Barbell_Side_Bend",
  "Double_Kettlebell_Jerk", "Double_Kettlebell_Push_Press", "Double_Kettlebell_Windmill",
  "Dumbbell_Bench_Press_with_Neutral_Grip", "Frankenstein_Squat", "Hammer_Grip_Incline_DB_Bench_Press", "Incline_Cable_Chest_Press",
  "Incline_Dumbbell_Bench_With_Palms_Facing_In", "Inverted_Row_with_Straps", "Isometric_Neck_Exercise_-_Front_And_Back", "Kettlebell_Seated_Press",
  "Kettlebell_Windmill", "Latissimus_Dorsi-SMR", "Leg-Over_Floor_Press", "Leverage_Shoulder_Press", "Machine_Shoulder_Military_Press",
  "One-Arm_Kettlebell_Floor_Press", "One-Arm_Kettlebell_Jerk", "One-Arm_Kettlebell_Push_Press", "One-Arm_Overhead_Kettlebell_Squats", "One_Arm_Lat_Pulldown",
  "Pull_Through", "Seated_Barbell_Twist", "Smith_Machine_Leg_Press", "Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head",
  "Standing_Front_Barbell_Raise_Over_Head", "Standing_Palm-In_One-Arm_Dumbbell_Press", "Standing_Palms-In_Dumbbell_Press",
  "Suspended_Row", "Two-Arm_Kettlebell_Jerk", "Two-Arm_Kettlebell_Military_Press", "V-Bar_Pulldown", "V-Bar_Pullup", "Vertical_Swing",
  "Weighted_Squat", "apogee-belt-squat", "apogee-bottoms-up-kettlebell-press", "apogee-decline-cable-press", "apogee-decline-dumbbell-press-neutral-grip",
  "apogee-flat-bench-cable-press", "apogee-iso-lateral-shoulder-press", "apogee-kettlebell-bench-press", "apogee-lat-pulldown-neutral-mag-grip",
  "apogee-lat-pulldown-rope", "apogee-lat-pulldown-wide-neutral-grip", "apogee-machine-shoulder-press-neutral-grip", "apogee-neutral-grip-pull-up",
  "apogee-one-arm-kettlebell-press", "apogee-one-arm-machine-shoulder-press", "apogee-one-leg-belt-squat", "apogee-plate-loaded-shoulder-press-neutral-grip",
  "apogee-ring-pull-up", "apogee-ring-row", "apogee-seated-dumbbell-press-neutral-grip", "apogee-swiss-bar-bench-press", "apogee-swiss-bar-close-grip-bench-press",
  "apogee-swiss-bar-incline-bench-press", "apogee-swiss-bar-overhead-press", "apogee-towel-pull-up", "apogee-trap-bar-overhead-press",
  "apogee-two-arm-kettlebell-swing", "apogee-vertical-leg-press", "apogee-weighted-neutral-grip-pull-up",
];
const BOTH = [ // the `other` hand too
  "Alternating_Kettlebell_Press", "Dead_Bug", "Kettlebell_Seesaw_Press", "Lower_Back-SMR", "Rhomboids-SMR", "See-Saw_Press_Alternating_Side_Press",
];

const turned = (hand) => (hand?.bar === undefined ? hand : { ...hand, bar: scale(hand.bar, -1) });
const poseOf = (pose, both) => ({ ...pose, ...(pose.hand === undefined ? {} : { hand: turned(pose.hand) }),
  ...(both && pose.other?.hand !== undefined ? { other: { ...pose.other, hand: turned(pose.other.hand) } } : {}) });
const turn = (demo, both) => {
  const steps = (list) => list.map(([at, pose]) => [at, poseOf(pose, both)]);
  return { ...demo, rest: poseOf(demo.rest, both), ...(demo.far === undefined ? {} : { far: poseOf(demo.far, both) }),
    ...(demo.through === undefined ? {} : { through: steps(demo.through) }), ...(demo.back === undefined ? {} : { back: steps(demo.back) }) };
};

// The demos of `built` with those hands turned round.
export const thumbDemos = (built) => whenOpened(Object.fromEntries([...ONE.map((id) => [id, false]), ...BOTH.map((id) => [id, true])]), (id, both) => turn(built[id], both));
