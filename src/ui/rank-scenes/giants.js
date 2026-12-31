// The five rank-ups of Giants, one scene each (see rank-motion.js). Drawn for this app out of the pieces of rank-giants.js.

import { TAU, boom, clamp, dice, dot, glare, halo, hump, inC, io, line, mix, outQ, puff, see, sparks, spring, ss } from "../rank-kit.js";
import { AURA } from "../rank-effects.js";
import { BODY, FIT, GATE, GIANTS, SEAM, WORLD, blend, storm, stone, world } from "../rank-giants.js";

const FOOT = 96;
const paths = new Map();
const pathOf = (d) => { if (!paths.has(d)) paths.set(d, new Path2D(d)); return paths.get(d); };
// Draws pieces. put: how each part stands, by its name: { x, y, r, s, o }, turned and scaled about cx, cy. wash: a colour laid over all, by k.
function pieces(pen, list, put = () => null, wash = null, k = 0, fresh = false) {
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
// The new icon stands still under the drawing before the drawing goes.
const settle = (K, t, from) => { see(K.old, 0); see(K.neu, t >= from ? 1 : 0); return 1 - ss(from, from + 0.18, t); };
const shake = (u, g, k = 9) => (u > 0 ? g * Math.exp(-u * k) * Math.cos(u * 38) : 0);
const whole = (list) => { const path = new Path2D(); for (const { d, w } of list) if (d && !w) path.addPath(new Path2D(d)); return { path }; };
// A loose lump of rock.
const lump = (seed) => {
  const q = dice(seed), n = 6, r = Array.from({ length: n }, () => 0.75 + q() * 0.4);
  return (tones) => stone(r.map((v, j) => [v * Math.cos((j * TAU) / n), v * Math.sin((j * TAU) / n)]), tones, "bit", 0.6);
};
const chip = (pen, list, x, y, s, r, o) => pieces(pen, list, () => ({ x, y, r, s, o, cx: 0, cy: 0 }));

// Scenes are drawn on the giants' own grid and put into the ring as the icons are. window: what is larger than the ring is seen
// through it, and is never cut off anywhere else.
const fitted = (scene, window = false) => (K) => {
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

const SCENES = [
  // Cairn to Monolith: the pile trembles, and the ground throws it off. A slab comes up from below and lights from the foot.
  (K) => {
    const [old, neu] = [GIANTS[0], GIANTS[1]], UP = 0.85, HIT = 1.7, FIN = 3.2, shape = whole(neu),
      q = dice(5),
      at = { footL: [44, 88], footR: [75, 88], body: [60, 76], chest: [60, 56], core: [60, 57], head: [60, 39], armL: [27, 73], armR: [93, 73] },
      fly = { armL: [-62, -58, -6], armR: [64, -62, 6], core: [36, -84, 0], footL: [-46, -34, -5], footR: [48, -30, 5], body: [-30, -66, -4], chest: [36, -84, 3.4], head: [-8, -112, 7] },
      dust = [30, 60, 90].map((x) => puff(x, 8, x, 94, { r: 9, spread: 15, life: 0.9 })),
      bits = Array.from({ length: 16 }, (_, j) => ({ list: lump(j + 1)(["#d7c3a0", "#8d7558", "#463626"]), x: 34 + q() * 52, vx: (q() - 0.5) * 70, vy: -40 - q() * 70, s: 1.2 + q() * 2.4, at: UP + q() * 0.55 }));
    return {
      hit: HIT + 0.05, end: 3.9,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, v = t - UP, fear = ss(0.1, UP, t),
          up = v <= 0 ? 0 : mix(0.16 * outQ(v / 0.2), 1, io((v - 0.25) / 0.6));
        // The slab, cut off at the ground.
        if (v > 0) {
          pen.save();
          pen.beginPath(); pen.rect(-20, -40, 160, FOOT + 40 + 20 * ss(0, 0.1, u)); pen.clip();
          const drop = spring(u + 0.02, 1.7, 0.5), lamp = ss(0.12, 0.85, u);
          pieces(pen, neu, (part) => {
            if (part === "seam") return { o: 0 };
            if (part.startsWith("arm")) return { x: (part === "armL" ? 9 : -9) * (1 - drop), y: 78 * (1 - up), o: rest };
            return { y: 78 * (1 - up), o: rest };
          }, "#e9fff6", 0.3 * boom(u, 5));
          pen.save();
          pen.beginPath(); pen.rect(20, FOOT - 54 * lamp, 80, 70); pen.clip();
          pieces(pen, neu.filter(({ part }) => part === "seam"), () => ({ o: rest * ss(0, 0.05, lamp) }));
          pen.restore();
          pen.restore();
          if (lamp > 0 && lamp < 1) glare(pen, 60, FOOT - 52 * lamp, 16, "#8dffd4", 0.9 * hump(lamp, 0.1, 0.8, 1));
        }
        pieces(pen, old, (part) => {
          const [cx, cy] = at[part], [vx, vy, spin] = fly[part], w = Math.max(0, v - (part === "head" ? 0.06 : part === "chest" || part === "core" ? 0.03 : 0));
          return { cx, cy, x: 0.7 * fear * Math.sin(t * 52 + cy) + vx * w, y: 0.5 * fear * Math.sin(t * 61 + cx) + vy * w + 130 * w * w, r: 0.05 * fear * Math.sin(t * 40 + cy) + spin * w, o: part === "core" ? 1 - ss(0, 0.12, w) : 1 - ss(0.55, 0.95, w) };
        });
        for (const b of bits) { const w = t - b.at; if (w > 0) chip(pen, b.list, b.x + b.vx * w, 94 + b.vy * w + 130 * w * w, b.s, w * 6, 1 - ss(0.5, 0.95, w)); }
        dust[1](pen, v, "#c9b48f", 0.5);
        dust.forEach((one) => one(pen, u, "#b9d9cc", 0.45));
        glare(pen, 60, 62, 50, "#8dffd4", 0.55 * boom(u, 5));
        halo(pen, u, "#8df0cb", { from: 30, to: 80, w: 2 });
        K.jolt = 0.8 * fear * (1 - ss(UP, HIT, t)) * Math.sin(t * 64) + shake(v, 2) + shake(u, 3.4);
        const l = hump(u - 0.2, 0.3, 0.8, 1.6);
        return { ...AURA, shapes: [{ ...shape, w: 0.4 * l }, { path: pathOf(SEAM), w: l }], emit: 4 * l };
      },
    };
  },
  // Monolith to Bastion: the slab splits along its seam. The rubble circles, and a fortress is stacked out of it from the ground up.
  (K) => {
    const [old, neu] = [GIANTS[1], GIANTS[2]], SPLIT = 0.75, HIT = 2.45, FIN = 3.5, q = dice(17), shape = whole(neu),
      land = { body: 1.45, armL: 1.68, armR: 1.8, towerL: 2.02, towerR: 2.16, head: HIT, gate: 0 },
      foot = { body: [60, 96], armL: [27, 97], armR: [93, 97], towerL: [30, 59], towerR: [90, 59], head: [60, 46] },
      bits = Array.from({ length: 34 }, (_, j) => {
        const make = lump(j + 40), k = j % 6;
        return { from: make(["#a9e8cf", "#3f8a75", "#153f3a"]), to: make(["#ffc9a3", "#c25c40", "#54201c"]), a: (j / 34) * TAU + q() * 0.3, home: [40 + q() * 40, 28 + q() * 64], far: 38 + q() * 12, s: 2.4 + q() * 3, goes: Object.values(land)[k] - 0.3 + q() * 0.12, aim: Object.values(foot)[k] };
      }),
      S = sparks(4, 26, 60, 60, { speed: 90, life: 0.6 }),
      puffs = Object.entries(foot).map(([part, [x, y]], j) => [land[part], puff(60 + j, 6, x, y, { r: 7, spread: 13, life: 0.6 })]);
    return {
      hit: HIT + 0.05, end: 4.2,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), v = t - SPLIT, u = t - HIT, crackle = ss(0.1, SPLIT, t);
        if (v < 0.1) {
          pieces(pen, old, (part) => ({ x: part === "armL" ? -4 * crackle : part === "armR" ? 4 * crackle : 0.5 * crackle * Math.sin(t * 60), o: 1 - ss(0, 0.1, v) }), "#d8fff0", 0.6 * ss(-0.3, 0, v));
          glare(pen, 60, 68, mix(14, 46, crackle), "#8dffd4", 0.9 * crackle * (1 - ss(0, 0.1, v)));
        }
        const parts = (part) => {
          if (part === "gate") return { o: 0 };
          const w = t - land[part], [cx, cy] = foot[part], k = clamp(1 + w / 0.24), sq = w > 0 ? 0.1 * Math.exp(-w * 9) * Math.cos(w * 24) : 0;
          return { cx, cy, y: part === "body" ? 56 * (1 - outQ(1 + w / 0.42)) : -44 * (1 - k * k), sx: 1 + sq, sy: 1 - sq, o: rest * ss(0, 0.5, part === "body" ? 1 + w / 0.42 : k) };
        };
        pen.save();
        pen.beginPath(); pen.rect(-20, -40, 160, FOOT + 40.3); pen.clip();
        pieces(pen, neu, parts, "#fff0dc", 0.35 * boom(u, 5));
        pen.restore();
        // The gate is dark until the head is on.
        const lamp = ss(0.14, 0.3, u) * (1 - 0.6 * hump(u - 0.34, 0.03, 0.05, 0.1)), stands = ss(-0.1, 0.05, t - land.body) * rest;
        if (stands > 0) {
          pieces(pen, neu.filter(({ part }) => part === "gate"), () => ({ o: stands }), "#1f080c", 1 - lamp);
          glare(pen, 60, 84, 20, "#ffcf6b", 0.5 * lamp * (1 - ss(0.9, 1.5, u)));
        }
        if (v > -0.02) for (const b of bits) {
          const out = outQ((v + 0.02) / 0.7), home = inC((t - b.goes) / 0.3), a = b.a + 1.9 * Math.max(0, v), k = ss(0.2, 0.7, v),
            x = mix(mix(b.home[0], 60 + Math.cos(a) * b.far, out), b.aim[0], home), y = mix(mix(b.home[1], 58 + Math.sin(a) * b.far * 0.7, out), b.aim[1] - 6, home), o = ss(-0.02, 0.05, v) * (1 - ss(0.8, 1, home));
          chip(pen, b.from, x, y, b.s, a * 2, o * (1 - k));
          chip(pen, b.to, x, y, b.s, a * 2, o * k);
        }
        S(pen, v, "#c9ffe9");
        for (const [at, one] of puffs) one(pen, t - at, "#e8b79c", 0.4);
        glare(pen, 60, 60, 58, "#d8fff0", 0.85 * boom(v, 7));
        halo(pen, u, "#ff9a72", { from: 30, to: 80, w: 2.2 });
        K.jolt = shake(v, 3) + Object.values(land).slice(0, 5).reduce((sum, at) => sum + shake(t - at, 1.5, 13), 0) + shake(u, 3.4);
        const l = hump(u - 0.1, 0.25, 0.8, 1.6);
        return { ...AURA, shapes: [{ ...shape, w: 0.35 * l }, { path: pathOf(GATE), w: l }], emit: 4 * l };
      },
    };
  },
  // Bastion to Maelstrom: the wind takes the fortress apart from the top, stone by stone, and the storm that did it stands up.
  (K) => {
    const [old, neu] = [GIANTS[2], GIANTS[3]], HIT = 2.15, FIN = 3.55, q = dice(23), shape = whole(neu), loose = neu.filter(({ part }) => part !== "storm"),
      off = { head: 0.5, towerR: 0.72, towerL: 0.86, armR: 1.02, armL: 1.12, body: 1.28, gate: 1.28 },
      mid = { head: [60, 36], towerR: [90, 45], towerL: [30, 45], armR: [91, 78], armL: [29, 78], body: [60, 72], gate: [60, 72] },
      gusts = Array.from({ length: 26 }, () => ({ y: 26 + q() * 68, r: 34 + q() * 22, a: q() * TAU, v: 5 + q() * 4, l: 0.5 + q() * 0.7, w: 0.5 + q() * 0.9, at: q() * 1.1 })),
      bits = Array.from({ length: 30 }, (_, j) => ({ list: lump(j + 90)(["#ffc9a3", "#b5523a", "#54201c"]), at: 0.5 + (j / 30) * 0.95, y: 28 + (j / 30) * 60, a: q() * TAU, s: 1.5 + q() * 2.6 }));
    return {
      hit: HIT + 0.05, end: 4.2,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, wind = ss(0, 0.7, t), calm = 1 - ss(HIT, FIN - 0.2, t);
        const gone = (part) => {
          const w = Math.max(0, (t - off[part]) / 0.75), [cx, cy] = mid[part], a = Math.atan2(cy - 60, cx - 60 + 0.01) + 5.5 * w * w, r = Math.hypot(cx - 60, cy - 60) + 26 * outQ(w), k = ss(0, 0.35, w);
          return { cx, cy, x: k * (60 + r * Math.cos(a) - cx) + 0.6 * wind * Math.sin(t * 50 + cy), y: k * (60 + r * 0.5 * Math.sin(a) - 8 * w - cy), r: 5 * w * w, s: 1 - 0.75 * ss(0.1, 1, w), o: 1 - ss(0.65, 1, w) };
        };
        const back = (fore) => { for (const g of gusts) {
          const o = wind * calm * ss(0, 0.3, t - g.at), a = g.a + g.v * t;
          if (o <= 0 || (Math.sin(a) > 0) !== fore) continue;
          line(pen, Array.from({ length: 9 }, (_, j) => [60 + g.r * Math.cos(a + (j / 8) * g.l), g.y + g.r * 0.2 * Math.sin(a + (j / 8) * g.l)]), "#bcdcff", g.w, 0.55 * o);
        } };
        back(false);
        const grow = io((t - 1.05) / 1.0);
        if (grow > 0) pieces(pen, storm(-26 * (1 - outQ((t - 0.9) / (FIN - 0.9))), grow), () => ({ cy: FOOT, sy: mix(0.35, 1, grow), o: rest * ss(0, 0.2, grow) }), "#eaf5ff", 0.4 * boom(u, 5), true);
        pieces(pen, old, gone);
        for (const b of bits) {
          const w = (t - b.at) / 1.0;
          if (w <= 0 || w >= 1) continue;
          const a = b.a + 9 * w, r = mix(20, 50, outQ(w));
          chip(pen, b.list, 60 + r * Math.cos(a), b.y + r * 0.22 * Math.sin(a) - 12 * w, b.s, 9 * w, hump(w, 0.12, 0.6, 1));
        }
        // Head and arms are packed out of the wind.
        if (u > -0.3) pieces(pen, loose, (part) => {
          const k = spring(u + (part === "head" ? 0.12 : 0.02), 1.7, 0.5), side = part === "armL" ? -1 : part === "armR" ? 1 : 0;
          return { cx: 60 + side * 32, cy: side ? 46 : part === "core" ? 58 : 44, s: Math.max(0, k), r: side * 0.9 * (1 - k), o: rest * ss(-0.12, 0.06, u) };
        }, "#ffffff", 0.7 * (1 - ss(0, 0.5, u)));
        back(true);
        glare(pen, 60, 56, 58, "#a9d2ff", 0.7 * boom(u, 5));
        halo(pen, u, "#7db8ff", { from: 30, to: 80, w: 2.2 });
        K.jolt = 0.7 * wind * (1 - ss(1.3, 1.9, t)) * Math.sin(t * 58) + shake(u, 3);
        K.sky = mix(1, 0.55, hump(t, 0.6, 1.4, HIT));
        const l = hump(u, 0.25, 0.8, 1.6);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.6 * l };
      },
    };
  },
  // Maelstrom to Summit: the storm swells until it is all there is. When it opens, something was standing behind it the whole time.
  (K) => {
    const [old, neu] = [GIANTS[3], GIANTS[4]], OPEN = 1.35, HIT = 2.4, FIN = 3.6, q = dice(37), shape = whole(neu),
      rock = neu.filter(({ part }) => part === "rock"), snow = neu.filter(({ part }) => part === "snow"), moon = neu.filter(({ part }) => part === "moon"), rift = neu.filter(({ part }) => part === "rift"), loose = old.filter(({ part }) => part !== "storm"),
      banks = Array.from({ length: 22 }, (_, j) => ({ x: 60 + (q() - 0.5) * 84, y: 22 + (j / 22) * 78, r: 17 + q() * 13, s: q() < 0.5 ? -1 : 1, c: ["#24407f", "#33589f", "#5a83c9", "#93b4e6"][Math.floor(q() * 4)], at: q() * 0.35 })),
      flakes = Array.from({ length: 46 }, () => ({ x: 14 + q() * 92, v: 20 + q() * 22, at: HIT - 0.35 + q() * 1.1, r: 0.4 + q() * 0.7, w: q() * TAU }));
    return {
      hit: HIT + 0.05, end: 4.4,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, swell = inC(t / 1.15), cover = ss(0.55, 1.2, t), rise = io((t - OPEN) / (HIT - OPEN));
        if (t < 1.35) {
          pieces(pen, storm(-9 * t * t, 1), () => ({ cy: 70, s: 1 + 0.75 * swell, o: 1 - ss(0.95, 1.3, t) }), "#1b3a7d", 0.5 * swell, true);
          pieces(pen, loose, (part) => { const s = part === "armL" ? -1 : part === "armR" ? 1 : 0; return { x: s * 26 * swell, y: -10 * swell, s: 1 + 0.5 * swell, o: 1 - ss(0.6, 1.05, t) }; });
        }
        if (t > OPEN - 0.2) {
          pen.save();
          pen.beginPath(); pen.rect(-20, -60, 160, FOOT + 60.3); pen.clip();
          const pose = () => ({ y: 62 * (1 - rise), cy: FOOT, s: mix(1.22, 1, rise), o: rest });
          pieces(pen, moon, () => ({ y: 20 * (1 - rise), o: rest * ss(OPEN + 0.35, HIT + 0.1, t) }));
          pieces(pen, rock, pose, "#0b0822", 0.75 * (1 - ss(OPEN + 0.2, HIT + 0.1, t)));
          pieces(pen, rift, () => ({ ...pose(), o: rest * ss(-0.05, 0.3, u) }), "#ffffff", 0.6 * (1 - ss(0.1, 0.7, u)));
          pieces(pen, snow, () => ({ ...pose(), o: rest * ss(-0.15, 0.75, u) }));
          pen.restore();
        }
        for (const b of banks) {
          const away = io((t - OPEN - b.at) / 1.0), o = ss(b.at * 0.6, b.at * 0.6 + 0.5, t - 0.45) * (1 - ss(0.55, 1, away));
          glare(pen, b.x + b.s * 62 * away + 3 * Math.sin(t * 1.5 + b.y), b.y, b.r * mix(0.8, 1.35, cover), b.c, 0.95 * o);
        }
        for (const f of flakes) { const w = t - f.at, y = 14 + f.v * w; if (w > 0) dot(pen, f.x + 2.5 * Math.sin(w * 2.4 + f.w), y, f.r, "#ffffff", 0.9 * ss(0, 0.2, w) * (1 - ss(74, 92, y)) * (1 - ss(FIN, 4.2, t))); }
        glare(pen, 60, 50, 60, "#d9d0ff", 0.6 * boom(u, 4));
        halo(pen, u, "#c4b8ff", { from: 32, to: 80, w: 2.2 });
        K.jolt = 1.1 * hump(t - OPEN, 0.2, 0.8, 1.05) * Math.sin(t * 46) + shake(u, 4, 7);
        K.sky = mix(1, 0.35, hump(t, 0.9, 1.4, HIT));
        const l = hump(u - 0.1, 0.3, 0.9, 1.7);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.4 * l };
      },
    };
  },
  // Summit to Worldender: we back away until the mountain is a grain on a world. The stars go out, since something stands before them.
  // It closes its hands round the world. Nothing for a moment. Then its edge lights, and the world cracks.
  (K) => {
    const [old, neu] = [GIANTS[4], GIANTS[5]], FAR = 1.35, STAND = 1.35, GRIP = 2.45, HIT = 2.95, FIN = 4.35, q = dice(51), body = { path: pathOf(BODY) },
      giant = neu.filter(({ part }) => part === "giant"), rim = neu.filter(({ part }) => part === "rim"), ball = world(), dawn = neu.filter(({ part }) => part === "dawn"), cracks = neu.filter(({ part }) => part === "crack"), hands = neu.filter(({ part }) => part.startsWith("hand")),
      stars = Array.from({ length: 70 }, () => ({ x: 2 + q() * 116, y: 2 + q() * 104, r: 0.3 + q() * 0.6, w: q() * TAU, late: q() * 0.12 })),
      S = sparks(77, 34, WORLD.x, WORLD.y, { speed: 70, life: 0.9, g: 20 }), Z = 14;
    return {
      hit: HIT + 0.05, end: 5.1,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, z = Z ** (1 - io(t / FAR)), top = WORLD.y - WORLD.r,
          foot = mix(top, FOOT, (z - 1) / (Z - 1)), stand = io((t - STAND) / 0.95), grip = inC((t - GRIP + 0.4) / 0.4), lit = ss(-0.03, 0.25, u);
        const night = ss(0.25, 0.9, t) * (1 - ss(0, 1, u));
        for (const s of stars) {
          const hid = ss(0, 0.16, stand * 1.25 - s.late - clamp((104 - s.y) / 100)); // they go out from the ground up
          dot(pen, 60 + (s.x - 60) * mix(1.5, 1, ss(0, FAR, t)), 60 + (s.y - 60) * mix(1.5, 1, ss(0, FAR, t)), s.r, "#dfe8ff", night * (0.6 + 0.4 * Math.sin(t * 5 + s.w)) * (1 - hid));
        }
        pieces(pen, dawn, () => ({ o: lit * rest * (1 + 0.6 * boom(u, 4)) }));
        // At first it can only be told by the stars it hides.
        const pose = { y: 46 * (1 - stand), o: rest * ss(0, 0.3, stand) };
        pieces(pen, giant, () => pose, "#04050a", 1 - 0.3 * ss(GRIP - 0.2, GRIP + 0.2, t) * (1 - lit) - lit);
        pieces(pen, rim, () => ({ ...pose, o: rest * lit }));
        pieces(pen, cracks.filter(({ glow }) => glow), () => ({ o: rest * lit }));
        // World and mountain.
        pieces(pen, ball, () => ({ cx: WORLD.x, cy: WORLD.y, y: foot + WORLD.r * z - WORLD.y, s: z, o: rest * ss(0, 0.25, t) }), "#2c2662", 0.7 * ss(3, Z, z));
        const small = z / Z;
        if (small > 0.075) pieces(pen, old, () => ({ cx: 60, cy: FOOT, y: foot - FOOT, s: small, o: ss(0.075, 0.1, small) }));
        pieces(pen, hands, (part) => { const s = part === "handL" ? -1 : 1; return { x: s * 34 * (1 - grip), y: 10 * (1 - grip), o: rest * ss(0.02, 0.4, grip) }; }, "#04050a", 0.72 * (1 - lit));
        const open = outQ((u - 0.02) / 0.6);
        if (open > 0) {
          pen.save();
          pen.beginPath(); pen.arc(WORLD.x, WORLD.y, WORLD.r * 1.05 * open, 0, TAU); pen.clip();
          pieces(pen, cracks.filter(({ glow }) => !glow), () => ({ o: rest }), "#ffffff", 0.8 * (1 - ss(0.1, 0.7, u)));
          pen.restore();
          glare(pen, WORLD.x, WORLD.y, 30, "#ff2f5c", 0.75 * hump(u, 0.1, 0.7, 1.4));
        }
        S(pen, u, "#ff8aa2");
        glare(pen, 60, 56, 74, "#dfe8ff", 0.8 * boom(u, 6));
        halo(pen, u, "#e3edff", { from: 26, to: 82, w: 2.6 });
        halo(pen, u - 0.16, "#ff4a6e", { from: 20, to: 82, w: 1.4 });
        const still = ss(GRIP + 0.12, GRIP + 0.3, t) * (1 - ss(-0.02, 0.02, u));
        K.jolt = 0.9 * hump(t - STAND, 0.25, 0.75, 0.95) * Math.sin(t * 34) + shake(t - GRIP, 2.4) + shake(u, 5, 5);
        K.sky = u < 0 ? mix(1, 0.05, ss(0.3, STAND, t)) * (1 - 0.8 * still) : mix(0.05, 1, ss(0, 0.5, u));
        const l = hump(u, 0.2, 0.9, 1.9);
        return { ...AURA, shapes: [{ ...body, w: l }], emit: 3.2 * l, lit: u < 0 ? "#04050a" : "#9db8ff", deep: u < 0 ? "#000000" : "#c22650" };
      },
    };
  },
];

export default SCENES.map((scene, i) => fitted(scene, i > 2));
