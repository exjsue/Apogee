// Things that demos of several body parts share. Rules for what a demo is: exercise-demos.js.

const both = (part) => [part, { ...part, at: [-part.at[0], part.at[1], part.at[2]] }];

// Arms crossed over the chest: each hand on the front of the other shoulder, one forearm in front of the other.
const crossed = (y, z) => ({ hand: { at: [-0.13, y, z], bar: [0.25, 1, 0], palm: [0, 0, -1], free: true, frame: "chest" }, elbow: [0.7, -1, 0.35], grip: 0.12 });
export const CROSSED = { ...crossed(1.47, 0.13), other: crossed(1.42, 0.19) };

// A glute-ham bench: a round pad with its middle `z` forward, the plate for the feet and the two rollers that hold the ankles.
export const GHD_BENCH = (z) => [
  { shape: "tube", radius: 0.16, length: 0.5, at: [0, 0.815, z], colour: "cushion" },
  ...both({ shape: "box", size: [0.03, 0.2, 0.2], at: [0.265, 0.8, z], colour: "frame" }),
  { shape: "tube", radius: 0.045, length: 0.44, at: [0, 1.16, -0.82], colour: "cushion" },
  { shape: "tube", radius: 0.045, length: 0.44, at: [0, 0.94, -0.82], colour: "cushion" },
  { shape: "box", size: [0.5, 0.46, 0.025], at: [0, 1.0, -1.02], colour: "frame" },
  { shape: "tube", radius: 0.016, ends: [[0, 1.16, -0.82], [0, 1.16, -1.02]], colour: "steel" },
  { shape: "box", size: [0.06, 0.06, 1.02 + z], at: [0, 0.72, (z - 1.02) / 2], colour: "frame" },
  { shape: "box", size: [0.06, 0.78, 0.06], at: [0, 0.39, z], colour: "frame" },
  { shape: "box", size: [0.06, 0.78, 0.06], at: [0, 0.39, -1.0], colour: "frame" },
  { shape: "box", size: [0.06, 0.05, 1.3 + z], at: [0, 0.025, (z - 1.3) / 2 + 0.08], colour: "frame" },
  { shape: "box", size: [0.62, 0.05, 0.06], at: [0, 0.025, z + 0.1], colour: "frame" },
  { shape: "box", size: [0.62, 0.05, 0.06], at: [0, 0.025, -1.2], colour: "frame" },
];
