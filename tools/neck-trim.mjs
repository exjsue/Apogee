// The model's neck came out too long, so the build takes NECK_TRIM out of it: the head comes straight down in one piece and the neck closes up smoothly
// between the collarbones and the head's lower rim. The outer slope of the traps gives way less than the neck, so it stays a slope, and the shoulder
// caps and everything below stay where they were.
// Used by tools/build-body-model.mjs. The head joint in src/domain/body-rig.js (JOINTS.head) lies NECK_TRIM lower than on the supplied model.
// Pure: no files, no network.

export const NECK_TRIM = 0.05; // of a body 2 tall: about 4.5 cm on a person of 1.75 m (John's choice from pictures of 0.025, 0.035 and 0.05)

// All on the supplied model. Where the change starts: at the notch between the collarbones, higher further out on the traps.
const START = 1.6, START_OUT = 0.06, OUT = [0.05, 0.12];
// Where all of it is reached: the rim of the head runs from the chin (y 1.75, in front) up to the nape (y 1.815).
const CHIN = 1.75, RIM = 0.06, FRONT = 0.07, BACK = -0.09;
const CAP = [0.15, 0.25]; // how far out it fades away, before the shoulder caps

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// How much of the trim a point takes, 0 to 1.
export const trimShare = (x, y, z) =>
  smooth(START + START_OUT * smooth(...OUT, Math.abs(x)), CHIN + RIM * smooth(FRONT, BACK, z), y) * (1 - smooth(...CAP, Math.abs(x)));

// New positions and normals (both flat x, y, z lists) for one mesh. The inputs are not changed. Points at the same place move alike, so the body stays closed.
export function trimNeck(position, normal, trim = NECK_TRIM) {
  const at = position.slice(), out = normal.slice(), h = 1e-5;
  for (let i = 0; i < at.length; i += 3) {
    const p = [...position.subarray(i, i + 3)], share = trimShare(...p);
    if (share === 0) continue;
    at[i + 1] = p[1] - trim * share;
    // The surface is pressed together, so its normals lean: by the inverse transpose of the move above.
    const slope = [0, 1, 2].map((k) => { const more = [...p], less = [...p]; more[k] += h; less[k] -= h; return trim * (trimShare(...more) - trimShare(...less)) / (2 * h); });
    const up = normal[i + 1] / (1 - slope[1]);
    const n = [normal[i] + up * slope[0], up, normal[i + 2] + up * slope[2]], size = Math.hypot(...n) || 1;
    n.forEach((v, k) => { out[i + k] = v / size; });
  }
  return [at, out];
}
