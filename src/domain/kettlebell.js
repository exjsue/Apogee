// A kettlebell in the hand: where its ball hangs. The handle turns in the grip, so the ball falls straight down from it until
// the forearm is in the way, and then rests against the back of the forearm (racked at the shoulder, or locked out overhead).
// Lengths: 1 is about 90 cm, so a bell of size 1 is about 26 cm tall, roughly 16 kg. Pure functions: no DOM, no three.js.

import { add, sub, scale, dot, cross, unit, length } from "./body-rig.js";

export const BELL = { ball: 0.102, drop: 0.165, base: 0.088, handle: 0.0165, wide: 0.082, high: 0.105 }; // `drop`: from the middle of the grip down to the middle of the ball
const FOREARM = 0.036; // its thickness near the wrist

const nearest = (point, a, b) => { // the point of the forearm that is nearest
  const line = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(point, a), line) / dot(line, line)));
  return add(a, scale(line, t));
};

// Which way the ball hangs from the grip, as a unit vector across the handle. `bar`: along the handle, `back`: out of the back of the hand.
export function hangOf({ grip, bar, back, elbow, wrist, size = 1 }) {
  const across = (v) => sub(v, scale(bar, dot(v, bar)));
  const down = across([0, -1, 0]), out = unit(across(back));
  // The more upright the handle stands, the less there is to hang by, and the ball goes over to the back of the hand.
  const loose = Math.max(0, 1 - length(down) / 0.5), start = unit(add(down, scale(out, loose))), side = cross(bar, start), way = dot(side, out) >= 0 ? 1 : -1;
  const room = BELL.ball * size + FOREARM;
  // With the hand above the elbow the ball lies on the back of the forearm, never in front of the palm: the higher the hand, the further round.
  const upright = unit(sub(wrist, elbow))[1], behind = -1 + 1.6 * Math.max(0, Math.min(1, upright / 0.5));
  for (let degrees = 0; degrees < 180; degrees += 1) {
    const a = degrees * Math.PI / 180, hang = add(scale(start, Math.cos(a)), scale(side, way * Math.sin(a)));
    const ball = add(grip, scale(hang, BELL.drop * size)), away = sub(ball, nearest(ball, elbow, wrist));
    if (length(away) >= room && dot(away, out) >= behind * room) return hang;
  }
  return out;
}
