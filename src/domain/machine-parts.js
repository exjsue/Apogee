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

// The housing of a weight stack: a tall shrouded box with a window down its sides where the plates show, a pin, and a cap.
export function weightStack({ at: [x, z], width = 0.46, depth = 0.34, height = 1.5, plates = 11 }) {
  const mid = height / 2 + 0.03, parts = [
    { shape: "box", size: [width, height, depth], at: [x, mid, z], round: 0.05, colour: "shell", role: "stack" },
    { shape: "box", size: [width + 0.04, 0.05, depth + 0.04], at: [x, height + 0.05, z], round: 0.02, colour: "frame", role: "stack" },
    { shape: "box", size: [width + 0.04, 0.06, depth + 0.04], at: [x, 0.04, z], round: 0.02, colour: "frame", role: "stack" },
  ];
  for (const side of [-1, 1]) {
    const face = x + side * (width / 2 + 0.002);
    parts.push({ shape: "box", size: [0.012, height * 0.62, depth * 0.62], at: [face, height * 0.5, z], colour: "trim", role: "stack" });
    for (let i = 0; i < plates; i++) {
      parts.push({ shape: "box", size: [0.016, 0.035, depth * 0.56], at: [face, height * 0.5 - height * 0.28 + i * (height * 0.56 / (plates - 1)), z], colour: "iron", role: "stack" });
    }
    parts.push({ shape: "tube", radius: 0.012, length: 0.1, at: [face + side * 0.03, height * 0.5 - height * 0.12, z], colour: "steel", role: "stack" });
  }
  return parts;
}

// A floor frame: two foot bars across (front and back) on rubber feet, and a rail along the middle between them.
export function footFrame({ back, front, across = 0.6, rail = 0.07 }) {
  const bar = (z) => [
    { shape: "box", size: [across, 0.06, 0.09], at: [0, 0.04, z], round: 0.025, colour: "frame" },
    ...pair({ shape: "box", size: [0.1, 0.02, 0.12], at: [across / 2 - 0.02, 0.01, z], round: 0.008, colour: "trim" }),
  ];
  return [
    ...bar(back), ...bar(front),
    { shape: "box", size: [rail, 0.07, front - back], at: [0, 0.055, (front + back) / 2], round: 0.03, colour: "frame" },
  ];
}
