// Shared parts for drawing weight machines the way they really look: padded seats and backs with thickness, a housed weight
// stack with its window, a frame on rubber feet, a hub where a lever turns. Plain data in the same form as the `equipment`
// of a demo (see exercise-demos.js); src/ui/demo-3d.js draws it. Lengths: the body is 2 tall, so 1 is about 90 cm.
// Made from photos of the real machines (looked at, never copied into the repository).

const mirrored = (part) => ({
  ...part,
  ...(part.at === undefined ? {} : { at: [-part.at[0], part.at[1], part.at[2]] }),
  ...(part.ends === undefined ? {} : { ends: part.ends.map(([x, y, z]) => [-x, y, z]) }),
});
// The part and its mirror image across the middle (x to -x).
export const pair = (part) => [part, mirrored(part)];

// A padded box: seat, back, bolster. `size` = [across, thickness, long]; its thin side is y. `round`: the edge radius.
export const cushion = (size, at, extra = {}) => ({ shape: "box", size, at, round: Math.min(0.05, Math.min(...size) * 0.45), colour: "cushion", ...extra });

// A padded back that leans, as a row of sections that narrow towards the top (wide at the bottom, like the real pad).
// `face`: a point on the front surface, `pitch`: its lean as for any box (78 = 12 degrees back from upright). Each section is
// [across, from, to]: how wide it is and how far along the slope it reaches, in metres up (+) or down (-) from `face`.
export function leaningPad({ sections, thick = 0.12, face, pitch, ...extra }) {
  const rad = pitch * Math.PI / 180, up = [0, Math.sin(rad), -Math.cos(rad)], out = [0, Math.cos(rad), Math.sin(rad)];
  return sections.map(([across, from, to]) => {
    const along = (from + to) / 2, at = [0, 1, 2].map((k) => face[k] + up[k] * along - out[k] * thick / 2);
    return cushion([across, thick, to - from], at, { pitch, round: 0.045, ...extra });
  });
}

// A round roller or pad on a lever: a thick upholstered tube with dark end caps.
export function roller({ radius = 0.055, length, at, lever, ...extra }) {
  const common = { ...extra, ...(lever ?? {}) };
  return [
    { shape: "tube", radius, length, at, colour: "cushion", role: "roller", ...common },
    ...[-1, 1].map((side) => ({ shape: "tube", radius: radius + 0.004, length: 0.025, at: [at[0] + side * (length / 2 + 0.006), at[1], at[2]], colour: "trim", role: "roller", ...common })),
  ];
}

// The housing of a weight stack: a wide shrouded box with a rounded top cover. Its sides and its front have a dark recessed
// panel where the plates show between two guide rods, with the selector pin.
export function weightStack({ at: [x, z], width = 0.48, depth = 0.56, height = 1.5, plates = 12 }) {
  const mid = height / 2 + 0.03, parts = [
    { shape: "box", size: [width, height, depth], at: [x, mid, z], round: 0.06, colour: "shell", role: "stack" },
    { shape: "box", size: [width + 0.03, 0.09, depth + 0.03], at: [x, height + 0.03, z], round: 0.04, colour: "alloy", role: "stack" },
    { shape: "box", size: [width + 0.03, 0.06, depth + 0.03], at: [x, 0.04, z], round: 0.02, colour: "frame", role: "stack" },
  ];
  const window = (face, normal) => { // normal: [1,0,0] a side, [0,0,1] the front
    const side = normal[0] !== 0, span = side ? depth : width, at = side ? [face, 0, z] : [x, 0, face];
    const place = (y, along = 0) => (side ? [at[0], y, z + along] : [x + along, y, at[2]]);
    const size = (thick, h, w) => (side ? [thick, h, w] : [w, h, thick]);
    parts.push({ shape: "box", size: size(0.014, height * 0.66, span * 0.7), at: place(height * 0.5), colour: "dark", role: "stack" });
    for (let i = 0; i < plates; i++) parts.push({ shape: "box", size: size(0.02, 0.036, span * 0.5), at: place(height * 0.5 - height * 0.28 + i * (height * 0.56 / (plates - 1))), colour: "iron", role: "stack" });
    for (const k of [-1, 1]) parts.push({ shape: "box", size: size(0.02, height * 0.66, 0.014), at: place(height * 0.5, k * span * 0.3), colour: "steel", role: "stack" });
    parts.push({ shape: "box", size: size(0.03, 0.03, span * 0.62), at: place(height * 0.5 - height * 0.1), colour: "steel", role: "stack" });
  };
  window(x - width / 2 - 0.004, [1, 0, 0]);
  window(x + width / 2 + 0.004, [1, 0, 0]);
  window(z + depth / 2 + 0.004, [0, 0, 1]);
  return parts;
}

// A floor frame: two foot bars across (front and back) on rubber feet, and a rail along the middle between them.
export function footFrame({ back, front, across = 0.6, rail = 0.07, colour = "frame", frontSide }) {
  // `frontSide`: -1 or 1 for a front bar that reaches out to that side only, from the middle rail
  const bar = (z, side) => {
    const wide = side === undefined ? across : across / 2, middle = side === undefined ? 0 : side * across / 4, ends = side === undefined ? [-1, 1] : [side];
    return [
      { shape: "box", size: [wide, 0.06, 0.09], at: [middle, 0.04, z], round: 0.025, colour },
      ...ends.map((end) => ({ shape: "box", size: [0.13, 0.03, 0.17], at: [end * (across / 2 - 0.02), 0.015, z], round: 0.014, colour: "trim" })),
    ];
  };
  return [
    ...bar(back), ...bar(front, frontSide),
    { shape: "box", size: [rail, 0.07, front - back], at: [0, 0.055, (front + back) / 2], round: 0.03, colour },
  ];
}
