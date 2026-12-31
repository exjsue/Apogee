// What the scenes of the sets made of cut pieces share (Giants, Battle Royale, Ocean): drawing an icon's pieces part by part,
// loose stones, and putting a scene into the ring.
import { TAU, clamp, dice, glare, see, ss } from "./rank-kit.js";
import { FIT, blend, stone } from "./rank-giants.js";

const paths = new Map();
export const pathOf = (d) => { if (!paths.has(d)) paths.set(d, new Path2D(d)); return paths.get(d); };
// Draws pieces. put: how each part stands, by its name: { x, y, r, s, o }, turned and scaled about cx, cy. wash: a colour laid over all, by k.
export function pieces(pen, list, put = () => null, wash = null, k = 0, fresh = false) {
  for (const { part, d, c, w, o: own = 1, glow } of list) {
    const { x = 0, y = 0, r = 0, s = 1, sx = s, sy = s, o = 1, cx = 60, cy = 60 } = put(part) ?? {};
    if (o <= 0.004 || sx <= 0 || sy <= 0) continue;
    if (glow) { // no part with a light of its own turns
      glare(pen, cx + x + (glow[0] - cx) * sx, cy + y + (glow[1] - cy) * sy, glow[2] * Math.max(sx, sy), c, own * o * (wash === null ? 1 : 1 - clamp(k)));
      continue;
    }
    pen.save();
    pen.globalAlpha = clamp(o * own);
    pen.translate(cx + x, cy + y);
    if (r) pen.rotate(r);
    pen.scale(sx, sy);
    pen.translate(-cx, -cy);
    pen.fillStyle = pen.strokeStyle = wash === null || k <= 0 ? c : blend(c, wash, k);
    const path = fresh ? new Path2D(d) : pathOf(d);
    pen.lineJoin = pen.lineCap = "round";
    pen.lineWidth = w ?? 0.25;
    if (!w) pen.fill(path);
    pen.stroke(path);
    pen.restore();
  }
}
// The new icon comes up under the drawing before the drawing goes. Not all at once, or the lights of both would add up in one frame.
export const settle = (K, t, from) => { see(K.old, 0); see(K.neu, ss(from - 0.15, from + 0.05, t)); return 1 - ss(from, from + 0.25, t); };
export const shake = (u, g, k = 9) => (u > 0 ? g * Math.exp(-u * k) * Math.cos(u * 38) : 0);
export const whole = (list) => { const path = new Path2D(); for (const { d, w } of list) if (d && !w) path.addPath(new Path2D(d)); return { path }; };
// A loose lump of rock.
export const lump = (seed) => {
  const q = dice(seed), n = 6, r = Array.from({ length: n }, () => 0.75 + q() * 0.4);
  return (tones) => stone(r.map((v, j) => [v * Math.cos((j * TAU) / n), v * Math.sin((j * TAU) / n)]), tones, "bit", 0.6);
};
export const chip = (pen, list, x, y, s, r, o) => pieces(pen, list, () => ({ x, y, r, s, o, cx: 0, cy: 0 }));

// Scenes are drawn on the icon's own wider grid (FIT) and put into the ring as the icons are. window: what is larger than the ring is seen
// through it, and is never cut off anywhere else.
export const fitted = (scene, window = false) => (K) => {
  const own = scene(K), fit = new DOMMatrix(FIT);
  return { ...own, step(t) {
    const { pen } = K;
    pen.save();
    if (window) { pen.beginPath(); pen.arc(60, 60, 52.2, 0, TAU); pen.clip(); }
    pen.transform(...FIT);
    const flow = own.step(t);
    pen.restore();
    return { ...flow, shapes: flow.shapes.map((shape) => ({ ...shape, m: fit.multiply(shape.m ?? new DOMMatrix()) })) };
  } };
};
