// How a hand closes round what it holds: every finger has three joints of its own and each bends until it rests on the thing, as a hand does, so
// that no finger goes through it. Pure: no DOM, no three.js. `body-rig.js` closes every hand round a bar straight across the palm; the drawing
// (src/ui/demo-3d.js), which knows where the bar really lies in the hand, closes it again round that.
//
// Everything here is in the hand's own space, from the middle of the grip: [along the fingers, towards the thumb, out of the palm].

const DEG = Math.PI / 180;
const clamp = (low, high, x) => Math.min(high, Math.max(low, x));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (a) => Math.hypot(...a);
const unit = (a) => scale(a, 1 / (length(a) || 1));

// The joints of the resting fingers, measured on the model: knuckle, middle joint, last joint, tip.
export const FINGERS = Object.freeze({
  index: [[-0.008, 0.042, -0.03], [0.039, 0.0415, -0.0315], [0.071, 0.04, -0.03], [0.097, 0.038, -0.0285]],
  middle: [[-0.007, 0.02, -0.036], [0.042, 0.0185, -0.036], [0.075, 0.016, -0.034], [0.102, 0.013, -0.031]],
  ring: [[-0.011, -0.0035, -0.038], [0.036, -0.0045, -0.0385], [0.067, -0.009, -0.035], [0.094, -0.0135, -0.03]],
  little: [[-0.014, -0.027, -0.04], [0.0275, -0.0305, -0.035], [0.052, -0.037, -0.028], [0.072, -0.0415, -0.0225]],
});
// The thumb: the root of its long bone in the palm, then its two joints and its tip.
export const THUMB = Object.freeze([[-0.055, 0.026, -0.021], [-0.006, 0.064, -0.013], [0.018, 0.0745, -0.01], [0.044, 0.079, -0.007]]);
// Half of each, less the little that its pad gives against a bar.
export const THICK = Object.freeze({ index: 0.007, middle: 0.007, ring: 0.007, little: 0.006, thumb: 0.0085 });
const PALM = 0; // a fingertip that comes back to the palm stays this far out
// How far each joint bends, degrees. The last joint of a finger can't bend on its own: it follows the middle one.
export const BENDS = Object.freeze({ knuckle: [-25, 90], middle: [0, 100], last: [0, 70], follow: 0.75 });
export const HOLD = Object.freeze({ at: [0, 0, 0], way: [0, 1, 0], radius: 0.0155 }); // a bar straight across the palm

// How far the middle line of a held bar is from the piece between two points.
export function awayFrom({ at, way }, from, to) {
  const flat = (p) => { const d = sub(p, at); return sub(d, scale(way, dot(d, way))); };
  const a = flat(from), line = sub(flat(to), a), size = dot(line, line);
  return length(add(a, scale(line, size === 0 ? 0 : clamp(0, 1, -dot(a, line) / size))));
}

// The furthest a joint bends from `low` while `fits`: until it meets the bar or its own limit. What starts on the bar already stays as it is.
function bendUntil(low, high, fits) {
  let bend = low;
  while (bend < high && fits(Math.min(high, bend + 4))) bend = Math.min(high, bend + 4);
  if (bend < high) for (let step = 2; step > 0.02; step /= 2) if (fits(bend + step)) bend += step;
  return bend;
}

// The joints of one closed finger, and the bend of each joint. A closed finger points straight ahead from its knuckle, so all four lie side by side.
function wrapFinger(rest, thick, hold, straighter) {
  const room = hold.radius + thick, joints = [rest[0]], bends = [];
  let angle = 0;
  for (let k = 0; k < 3; k++) {
    const [low, high] = [BENDS.knuckle, BENDS.middle, [0, Math.min(BENDS.last[1], BENDS.follow * (bends[1] ?? 0))]][k], from = joints[k], size = length(sub(rest[k + 1], rest[k]));
    const end = (bend) => { const a = (angle + bend) * DEG; return [from[0] + size * Math.cos(a), from[1], from[2] + size * Math.sin(a)]; };
    const fits = (bend) => { const to = end(bend); return awayFrom(hold, from, to) >= room - 1e-6 && (k === 0 || to[0] > -0.012 || to[2] >= PALM); };
    let bend = bendUntil(low, high, fits);
    if (k === 0) bend = Math.max(low, bend - straighter);
    joints.push(end(bend)); bends.push(bend); angle += bend;
  }
  return { joints, bends };
}
// Bent at the knuckle as far as it goes, a finger may have its middle joint right on the bar and be unable to close further. So the knuckle stays as
// much straighter as brings the end of the finger closest round the bar.
function closeFinger(rest, thick, hold) {
  const loose = (straighter) => { const closed = wrapFinger(rest, thick, hold, straighter), [, , last, tip] = closed.joints; return { straighter, closed, apart: awayFrom(hold, last, last) + awayFrom(hold, tip, tip) + 0.0005 * straighter }; };
  let best = loose(0);
  const attempt = (straighter) => { if (straighter < 0) return; const next = loose(straighter); if (next.apart < best.apart) best = next; };
  for (let k = 4; k <= 16; k += 4) attempt(k);
  for (const step of [2, 1, 0.5, 0.25]) { const from = best.straighter; attempt(from - step); attempt(from + step); }
  return best.closed;
}

// The thumb goes round the other side of the bar, beside the first finger, so the two never meet however far each has to reach. Its long bone turns in
// the palm until its knuckle lies on the bar, and the two pieces beyond bend over the bar until they rest on it.
const KNUCKLE = { towards: unit([-0.024, 0, 0.013]), side: 0.07 }; // where on the bar the knuckle goes, and how far out towards the thumb
const LEAN = -0.2, BESIDE = 0.058; // the thumb's end leans to the fingers, but stays this far out, past the first finger
const THUMB_BENDS = { first: [-60, 80], last: [0, 65] };
function closeThumb(hold) {
  const { way, radius } = hold, out = unit(sub([0, 0, 1], scale(way, way[2]))), ahead = cross(way, out), room = radius + THICK.thumb;
  const middle = add(hold.at, scale(way, clamp(0.04, 0.085, (KNUCKLE.side - hold.at[1]) / Math.max(0.5, way[1])))); // of the bar, where it passes the thumb
  const sizes = [0, 1, 2].map((k) => length(sub(THUMB[k + 1], THUMB[k])));
  const spot = add(middle, scale(add(scale(ahead, KNUCKLE.towards[0]), scale(out, KNUCKLE.towards[2])), room + 0.002));
  const joints = [THUMB[0], add(THUMB[0], scale(unit(sub(spot, THUMB[0])), sizes[0]))], bends = [];
  let angle = 0;
  for (const [low, high] of [THUMB_BENDS.first, THUMB_BENDS.last]) { // counted from straight out of the palm to straight ahead
    const from = joints.at(-1), size = sizes[joints.length - 1];
    const end = (bend) => {
      const a = (angle + bend) * DEG, over = add(scale(out, Math.cos(a)), scale(ahead, Math.sin(a))), leaning = (lean) => add(from, scale(unit(add(over, scale(way, lean))), size));
      if (leaning(LEAN)[1] >= BESIDE) return leaning(LEAN);
      let [less, more] = [LEAN, 1];
      for (let k = 0; k < 9; k++) { const half = (less + more) / 2; if (leaning(half)[1] < BESIDE) less = half; else more = half; }
      return leaning(more);
    };
    const bend = bendUntil(low, high, (to) => awayFrom(hold, from, end(to)) >= Math.min(room, awayFrom(hold, from, from)) - 1e-6);
    joints.push(end(bend)); bends.push(bend); angle += bend;
  }
  return { joints, bends };
}

// The closed hand round `hold` ({ at: a point on its middle line, way: the direction towards the thumb, radius }): the joints of each finger and
// the thumb, and how far each finger's joints bend.
const known = new Map(); // most bars lie still in the hand: the last few answers
export function closeHand(hold = HOLD) {
  const key = [...hold.at, ...hold.way, hold.radius].map((v) => Math.round(v * 2e4)).join(), before = known.get(key);
  if (before !== undefined) return before;
  const closed = Object.fromEntries(Object.entries(FINGERS).map(([name, rest]) => [name, closeFinger(rest, THICK[name], hold)]));
  if (known.size > 50) known.clear();
  const hand = { ...closed, thumb: closeThumb(hold) };
  known.set(key, hand);
  return hand;
}
