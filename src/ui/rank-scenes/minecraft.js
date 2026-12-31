// The five rank-ups of Minecraft, one scene each (see rank-motion.js). Drawn by hand for this app out of square blocks; no
// picture or sound of the game is used, and nothing is fetched.

import { TAU, boom, clamp, dice, glare, halo, hump, inkOf, io, jagged, line, mix, mixHex, outQ, puff, see, sparks, spring, ss } from "../rank-kit.js";
import { blocks, silhouette } from "../rank-blocks.js";

const G = 330; // how fast a loose block falls
// One block. dx, dy: how far it is from its place. z: its size. r: its turn. side: how much of its lit top and dark foot shows.
function block(pen, b, { dx = 0, dy = 0, z = 1, r = 0, c = b.c, o = 1, side = 0 } = {}) {
  if (o <= 0.004 || z <= 0) return;
  const h = (b.s * z) / 2 + 0.07;
  pen.save();
  pen.translate(b.x + dx, b.y + dy);
  if (r) pen.rotate(r);
  pen.globalAlpha = clamp(o);
  pen.fillStyle = c;
  pen.fillRect(-h, -h, 2 * h, 2 * h);
  if (side > 0) {
    pen.globalAlpha = clamp(o) * side * 0.45;
    pen.fillStyle = "#ffffff";
    pen.fillRect(-h, -h, 2 * h, h * 0.45);
    pen.fillStyle = "#000000";
    pen.fillRect(-h, h * 0.55, 2 * h, h * 0.45);
  }
  pen.restore();
}
const whole = (list) => ({ path: new Path2D(silhouette(list)) });
// Loose blocks: where each flies when the piece bursts.
const scatter = (list, seed, { from = [60, 60], speed = 60, up = 60 } = {}) => {
  const q = dice(seed);
  return list.map((b) => {
    const [x, y] = [b.x - from[0], b.y - from[1]],
      l = Math.hypot(x, y) || 1,
      v = speed * (0.5 + q());
    return { vx: (x / l) * v + (q() - 0.5) * 24, vy: (y / l) * v * 0.7 - up * (0.4 + q()), r: (q() - 0.5) * 14, l: 0.55 + q() * 0.45 };
  });
};
const flung = (pen, list, ways, u, colour) => {
  if (u <= 0) return;
  list.forEach((b, j) => {
    const w = ways[j];
    if (u < w.l) block(pen, b, { dx: w.vx * u, dy: w.vy * u + (G * u * u) / 2, r: w.r * u, z: 1 - 0.5 * (u / w.l), o: 1 - ss(w.l * 0.6, w.l, u), side: ss(0, 0.1, u), c: colour?.(b) ?? b.c });
  });
};
// At the end the drawn blocks fade over the icon itself.
const settle = (K, t, from) => {
  see(K.neu, t >= from ? 1 : 0);
  return 1 - ss(from, from + 0.18, t);
};
// A band of light that crosses the piece.
const sheen = (list, u, wide = 9) => (b) => (u <= 0 || u >= 1 ? 0 : Math.exp(-(((b.x + b.y * 0.6 - mix(40, 160, u)) / wide) ** 2)));
const ground = Math.max(...blocks(0).map((b) => b.y + b.s / 2));

const PICK = ["..hhll...", ".hllllls.", "...kkslls", "....kksls", "...kk.kls", "..kk...ls", ".kk....l.", "kk.......", "k........"];
const ANVIL = ["hhhhhhhh", "llllllll", ".lllllll", "...sllll", "....llll", "....llll", "..hhllll", ".lllllll", ".kkkkkkk"];

export default [
  // Leather to Copper: the boots walk two steps, jump and burst on the ground. The copper is stacked up block by block.
  (K) => {
    const old = blocks(0),
      neu = blocks(1),
      LAND = 1.08,
      ways = scatter(old, 5, { from: [60, 92], speed: 62, up: 70 }),
      rows = Math.max(...neu.map((b) => b.row)),
      last = neu.filter((b) => b.tone === "e"),
      at = neu.map((b) => LAND + 0.22 + (rows - b.row) * 0.075 + Math.abs(b.x - 60) * 0.004 + (b.tone === "e" ? 0.55 : 0)),
      FIN = LAND + 0.22 + rows * 0.075 + 0.95,
      dust = puff(4, 16, 60, 84, { r: 11, spread: 34, life: 0.8 }),
      light = whole(neu);
    return {
      hit: LAND + 0.3,
      end: 3.7,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - LAND,
          jump = t > 0.72 ? clamp((t - 0.72) / (LAND - 0.72)) : 0;
        see(K.old, 0);
        if (u < 0)
          for (const b of old) {
            const right = b.x > 60,
              s = clamp((t - (right ? 0.36 : 0.06)) / 0.3),
              lift = -9 * Math.sin(Math.PI * s),
              crouch = 5 * hump(t - 0.6, 0.1, 0.12, 0.2) * ((ground - b.y) / 40);
            block(pen, b, { dy: lift + crouch - 27 * 4 * jump * (1 - jump) * (jump > 0.5 ? 0.92 : 1) });
          }
        flung(pen, old, ways, u);
        dust(pen, u, "#a5805c", 0.6);
        let shake = u > 0 ? 3 * Math.exp(-u * 13) * Math.cos(u * 42) : 0;
        neu.forEach((b, j) => {
          const v = t - at[j],
            f = clamp(v / 0.22);
          if (v < 0 || rest <= 0) return;
          const hop = v > 0.22 ? 2 * Math.exp(-(v - 0.22) * 9) * Math.abs(Math.sin((v - 0.22) * 15)) : 0,
            g = sheen(neu, (t - FIN + 0.55) / 0.6)(b);
          block(pen, b, { dy: -46 * (1 - f * f) - hop, o: ss(0, 0.08, v) * rest, side: 1 - ss(0.2, 0.4, v), c: g > 0.01 ? mixHex(b.c, "#fff1e4", g * 0.8) : b.c });
        });
        const buckle = t - at[neu.indexOf(last[0])] - 0.22;
        if (buckle > 0) {
          glare(pen, 60, last[0].y, 20, "#8dffe0", boom(buckle, 6));
          shake += 1 * Math.exp(-buckle * 16) * Math.cos(buckle * 44);
        }
        K.jolt = shake;
        const lit = hump(t - LAND - 0.7, 0.4, 0.5, 1.5);
        return { shapes: [{ ...light, w: lit }], rise: 0.14, turb: 0.1, radial: 0.1, fade: 3.4, emit: 3.2 * lit, front: 0.14 };
      },
    };
  },
  // Copper to Gold: green patina creeps over the copper until lightning strikes it off, and the glowing blocks move into a helmet.
  (K) => {
    const old = blocks(1),
      neu = blocks(2),
      q = dice(21),
      seeds = [[36, 90], [82, 34], [58, 60], [86, 88]],
      when = old.map((b) => 0.12 + Math.min(...seeds.map(([x, y], j) => Math.hypot(b.x - x, b.y - y) / 42 + j * 0.13)) * 0.8 + q() * 0.16),
      GREEN = { h: "#a9f2d8", l: "#5fc7a6", s: "#35927a", k: "#1d594c", e: "#6fe0bd" },
      HIT = 1.5,
      flakes = old.filter((_, j) => (j >> 1) % 2 === 0),
      ways = scatter(flakes, 8, { speed: 85, up: 45 }),
      // Each block takes a place in the new piece, on its own side and in reading order. No block is left over: where one piece
      // has more, two share a place.
      sides = [0, 1].map((side) => [old, neu].map((all) => all.filter((_, j) => j % 2 === side))),
      pairs = sides.flatMap(([from, to]) => {
        const n = Math.max(from.length, to.length);
        return Array.from({ length: n }, (_, j) => {
          const [a, b] = [from, to].map((all) => all[Math.floor((j * all.length) / n)]);
          return { a, b, d: q() * 0.22 + (b.row / 11) * 0.2 };
        });
      }),
      bolts = [0, 1, 2].map((j) => [jagged(31 + j, [66 - j * 9, -26], [58 + j * 2, 34], 0.42, 5), jagged(41 + j, [60 - j * 6, 4], [28 + j * 34, 26], 0.5, 4)]),
      S = sparks(12, 40, 60, 40, { speed: 110, life: 0.8 }),
      light = whole(neu),
      before = whole(old),
      FIN = 3;
    return {
      hit: HIT + 0.12,
      end: 4,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - HIT;
        see(K.old, 0);
        const age = (b, j) => mixHex(b.c, GREEN[b.tone], ss(0, 0.3, t - when[j]));
        if (u < 0) old.forEach((b, j) => block(pen, b, { c: age(b, j), dx: t > 1.2 ? Math.sin(t * 95 + b.row) * 0.5 * ss(1.2, HIT, t) : 0 }));
        else {
          for (const { a, b, d } of pairs) {
            const k = io((u - 0.12 - d) / 0.62),
              heat = 1 - ss(0.7, 1.25, u - d * 0.6),
              arc = Math.sin(Math.PI * k) * 9 * (b.x < 60 ? -1 : 1),
              g = sheen(neu, (u - 1.05) / 0.5)(b);
            block(pen, { ...b, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), s: mix(a.s, b.s, k) }, { dx: arc, r: Math.sin(Math.PI * k) * 0.7, c: mixHex(mixHex(GREEN[a.tone], mixHex(b.c, "#fff8d8", heat), ss(0, 0.09, u)), "#ffffff", g * 0.85), o: rest });
          }
          flung(pen, flakes, ways, u, (b) => GREEN[b.tone]);
        }
        // Three strokes, each fading into the next.
        [0, 0.09, 0.2].forEach((s, j) => {
          const v = u - s + 0.05,
            o = v <= 0 ? 0 : ss(0, 0.03, v) * Math.exp(-v * 13);
          for (const [n, pts] of bolts[j].entries()) {
            line(pen, pts, "#7fb6ff", (n ? 3 : 6.5), o * 0.3);
            line(pen, pts, "#cfe4ff", (n ? 1.6 : 3), o * 0.7);
            line(pen, pts, "#ffffff", (n ? 0.7 : 1.4), o);
          }
        });
        glare(pen, 60, 46, 62, "#dcebff", 0.95 * boom(u, 6));
        S(pen, u, "#fff0b0");
        K.jolt = u > 0 ? 3.4 * Math.exp(-u * 10) * Math.cos(u * 42) : 0;
        K.sky = 1 - 0.45 * ss(0.6, 1.4, t) * (1 - ss(-0.02, 0.06, u)) + 0.5 * boom(u, 5);
        const l = hump(u - 0.1, 0.35, 0.7, 1.7);
        return { shapes: [{ ...(u < 0.5 ? before : light), w: l }], rise: 0.2, turb: 0.13, radial: 0.9 * boom(u, 5), fade: 3, emit: 5 * l, front: 0.18, lit: "#ffe27a", deep: "#dc9400" };
      },
    };
  },
  // Gold to Iron: an anvil lands on the soft gold and flattens it. It is lifted, and the plate springs up as iron, still hot.
  (K) => {
    const old = blocks(2),
      neu = blocks(3),
      foot = Math.max(...old.map((b) => b.y + b.s / 2)),
      base = Math.max(...neu.map((b) => b.y + b.s / 2)),
      A = blocks(0, ANVIL, ["#8b949e", "#5b636d", "#434a53", "#2a2f36", "#ffffff"], 76),
      low = Math.max(...A.map((b) => b.y + b.s / 2)),
      HIT = 0.95,
      UP = 1.55,
      FIN = 3.05,
      S = sparks(18, 44, 60, foot - 3, { speed: 105, spread: 3.4, life: 0.7, up: 0.9 }),
      S2 = sparks(27, 34, 60, base - 10, { speed: 80, spread: 4, life: 0.8 }),
      dust = puff(9, 18, 60, foot, { r: 11, spread: 44, life: 0.75 }),
      light = whole(neu);
    return {
      hit: UP + 0.14,
      end: 4,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - HIT,
          v = t - UP;
        see(K.old, 0);
        const drop = clamp((t - 0.42) / (HIT - 0.42)) ** 2,
          top = Math.min(...old.map((b) => b.y - b.s / 2)),
          reach = clamp((drop * 130 - (130 - (foot - top))) / (foot - top)), // from the first touch to the ground
          flat = u < 0 ? mix(1, 0.09, reach) : 0.09;
        // The shadow of what is coming.
        const near = ss(0.15, HIT, t) * (1 - ss(0, 0.35, v));
        pen.save();
        pen.translate(60, foot + 1);
        pen.scale(1, 0.14);
        glare(pen, 0, 0, 46, "#000000", near * 0.8);
        pen.restore();
        if (v < 0.02)
          for (const b of old) {
            const wide = 1 + (1 - flat) * 0.22,
              w = b.s * wide + 0.14,
              h = b.s * flat + 0.14,
              shy = t < HIT ? Math.sin(t * 60) * 0.35 * ss(0.2, 0.7, t) * (1 - reach) : 0;
            pen.fillStyle = mixHex(b.c, "#ff9a3a", 0.6 * ss(0, UP - HIT, u));
            pen.fillRect(60 + (b.x - 60) * wide - w / 2 + shy, foot - (foot - b.y) * flat - h / 2, w, h);
          }
        // The iron springs up out of the plate.
        if (v > 0) {
          const k = spring(v, 1.55, 0.42),
            sy = Math.max(0.09, mix(0.09, 1, k)),
            sx = mix(1.22, 1, clamp(k * 1.2));
          for (const b of neu) {
            const cool = ss(0.45, 1.25, v + (b.row / 12) * -0.35 + 0.2),
              hot = v < 0.5 ? mixHex("#fff0c0", "#ff9a3a", v * 2) : "#ff9a3a",
              g = sheen(neu, (v - 0.95) / 0.5)(b),
              w = b.s * sx + 0.14,
              h = b.s * sy + 0.14,
              floor = mix(foot, base, clamp(v / 0.3));
            pen.globalAlpha = rest;
            pen.fillStyle = mixHex(mixHex(hot, b.c, cool), "#ffffff", g * 0.8);
            pen.fillRect(60 + (b.x - 60) * sx - w / 2, floor - (base - b.y) * sy - h / 2, w, h);
          }
          pen.globalAlpha = 1;
        }
        const lift = v < -0.12 ? 0 : 150 * clamp((v + 0.12) / 0.5) ** 1.9,
          kick = u > 0 ? 2.4 * Math.exp(-u * 13) * Math.abs(Math.sin(u * 24)) : 0;
        if (t > 0.3 && lift < 149) for (const b of A) block(pen, b, { dy: foot - 0.09 * (foot - top) - low - 130 * (1 - drop) - lift - kick });
        dust(pen, u, "#cbb58a", 0.55);
        S(pen, u, "#ffe08a");
        S2(pen, v, "#ffc27a");
        glare(pen, 60, foot - 4, 40, "#ffdf8a", 0.8 * boom(u, 9));
        glare(pen, 60, 64, 46, "#ffb060", 0.7 * boom(v, 4));
        K.jolt = (u > 0 ? 4.4 * Math.exp(-u * 11) * Math.cos(u * 38) : 0) + (v > 0 ? 1.4 * Math.exp(-v * 9) * Math.cos(v * 30) : 0);
        const l = hump(v, 0.15, 0.4, 1.5),
          c = ss(0.4, 1.2, v);
        return { shapes: [{ ...light, w: l }], rise: 0.26, turb: 0.13, radial: 0.5 * boom(v, 5), fade: 3, emit: 4.5 * l, front: 0.18, lit: mixHex("#ffb45a", "#dfe6ec", c), deep: mixHex("#d6521a", "#6f7f90", c) };
      },
    };
  },
  // Iron to Diamond: four blows of a pickaxe. The cracks grow with each, the iron falls away, and the diamond was inside.
  (K) => {
    const old = blocks(3),
      neu = blocks(4),
      BLOWS = [0.42, 0.8, 1.18, 1.56],
      HIT = BLOWS[3],
      SPOT = [54, 50],
      P = blocks(0, PICK, ["#d8fffb", "#62ece0", "#1ba3b5", "#8a5a30", "#ffffff"], 50, false),
      ways = scatter(old, 14, { from: SPOT, speed: 70, up: 48 }),
      q = dice(33),
      // The cracks run from block to block, so they are steps too. at: the blow that opens each.
      cracks = Array.from({ length: 9 }, (_, j) => {
        const pts = [[...SPOT]];
        let a = (j / 9) * TAU + q() * 0.4;
        for (let n = 0; n < 11; n += 1) {
          const [x, y] = pts[pts.length - 1];
          a += (q() - 0.5) * 0.9;
          pts.push(q() * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) < Math.abs(Math.cos(a)) ? [x + Math.sign(Math.cos(a)) * 5.3, y] : [x, y + Math.sign(Math.sin(a)) * 5.3]);
        }
        return pts;
      }),
      inside = new Path2D(silhouette(old)),
      chips = BLOWS.map((_, j) => sparks(50 + j, 14 + j * 8, ...SPOT, { speed: 70 + j * 14, life: 0.6 })),
      order = neu.map((b) => 0.06 + Math.hypot(b.x - SPOT[0], b.y - SPOT[1]) * 0.0085 + q() * 0.07),
      stars = neu.filter(() => q() < 0.09).map((b) => ({ x: b.x, y: b.y, at: 0.55 + q() * 0.9 })),
      light = whole(neu),
      FIN = 3.1;
    return {
      hit: HIT + 0.1,
      end: 4,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - HIT;
        see(K.old, 0);
        let jolt = 0;
        const grow = BLOWS.reduce((sum, at) => sum + outQ((t - at) / 0.16), 0); // 0 to 4
        for (const at of BLOWS) if (t > at) jolt += (at === HIT ? 3.8 : 1.7) * Math.exp(-(t - at) * 14) * Math.cos((t - at) * 44);
        if (u < 0) {
          for (const b of old) block(pen, b);
          pen.save();
          pen.clip(inside);
          for (const pts of cracks) {
            const n = clamp(grow / 3) * (pts.length - 1),
              full = Math.floor(n),
              run = pts.slice(0, full + 1);
            if (n > full) run.push([mix(pts[full][0], pts[full + 1][0], n - full), mix(pts[full][1], pts[full + 1][1], n - full)]);
            line(pen, run, "#23303c", 1.7, 0.95);
            line(pen, run, "#74f2e6", 0.7, ss(1.4, 3, grow));
          }
          pen.restore();
        } else {
          neu.forEach((b, j) => {
            const v = u - order[j],
              g = sheen(neu, (u - 0.85) / 0.6)(b);
            block(pen, b, { z: Math.max(0, mix(outQ(v / 0.3), spring(v, 1.9, 0.5), 0.6)), c: mixHex(mixHex(b.c, "#ffffff", 0.9 * (1 - ss(0, 0.45, v))), "#ffffff", g * 0.8), o: ss(0, 0.06, v) * rest, side: 1 - ss(0.05, 0.25, v) });
          });
          flung(pen, old, ways, u);
        }
        BLOWS.forEach((at, j) => chips[j](pen, t - at, j === 3 ? "#c9fffa" : "#eef4f8"));
        // The pickaxe: drawn back slowly, down fast. It turns round the end of its handle.
        const seen = ss(0.02, 0.16, t) * (1 - ss(0.12, 0.34, u));
        if (seen > 0) {
          let a = -0.95;
          BLOWS.forEach((at, j) => {
            const back = j ? BLOWS[j - 1] : 0;
            if (t > back && t <= at) a = t < at - 0.1 ? mix(j ? 0 : -0.95, -0.95, io((t - back - (j ? 0.03 : 0)) / (at - back - 0.14))) : -0.95 * (1 - ((t - at + 0.1) / 0.1) ** 2);
          });
          if (u > 0) a = -0.6 * outQ(u / 0.4);
          pen.save();
          pen.translate(98, 86);
          pen.rotate(-a);
          pen.scale(-1, 1);
          pen.translate(-38, -84);
          for (const b of P) block(pen, b, { o: seen });
          pen.restore();
        }
        for (const s of stars) {
          const v = u - s.at,
            k = v > 0 && v < 0.5 ? Math.sin((Math.PI * v) / 0.5) : 0;
          if (k > 0) {
            line(pen, [[s.x - 5 * k, s.y], [s.x + 5 * k, s.y]], "#ffffff", 1, k);
            line(pen, [[s.x, s.y - 5 * k], [s.x, s.y + 5 * k]], "#ffffff", 1, k);
          }
        }
        glare(pen, ...SPOT, 46, "#b8fff8", 0.9 * boom(u, 6));
        halo(pen, u, "#9ffcf2", { from: 16, to: 60, w: 2 });
        K.jolt = jolt;
        const l = hump(u, 0.2, 0.7, 1.7);
        return { shapes: [{ ...light, w: l }], rise: 0.14, turb: 0.12, radial: 0.8 * boom(u, 4), fade: 2.9, emit: 4.6 * l, front: 0.18 };
      },
    };
  },
  // Diamond to Netherite: lava rises and takes the diamond. It drains away and the black armor stands in it. Then its seams start to glow.
  (K) => {
    const old = blocks(4),
      neu = blocks(5),
      CELL = 5.2,
      FULL = 1.25,
      DRAIN = 1.6,
      GLOW = 2.8,
      FIN = 3.55,
      round = new Path2D(),
      q = dice(61),
      bubbles = Array.from({ length: 12 }, () => ({ x: 22 + q() * 76, y: 26 + q() * 60, at: 0.5 + q() * 1.5, r: 2 + q() * 3 })),
      drops = Array.from({ length: 12 }, () => ({ b: neu[Math.floor(q() * neu.length)], at: 0.35 + q() * 0.9 })),
      rows = Math.max(...neu.map((b) => b.row)),
      hot = (b) => b.tone === "e" || b.tone === "f",
      seam = neu.filter(hot),
      later = (b) => Math.hypot(b.x - 60, b.y - 60) * 0.013, // the glow runs out from the middle
      light = whole(neu),
      ember = whole(seam);
    round.arc(60, 60, 51.6, 0, TAU);
    return {
      hit: DRAIN + 0.25,
      end: 4.6,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          v = t - DRAIN,
          level = t < DRAIN ? mix(118, 6, io(t / FULL)) : mix(6, 122, io(v / 1.15)), // where its surface is
          e = t - GLOW;
        see(K.old, 0);
        if (t < FULL + 0.05) {
          const wet = ss(0.35, 1.2, t);
          for (const b of old) block(pen, b, { dy: 2.4 * Math.sin(t * 7) * ss(0.2, 0.5, t) * (1 - ss(0.8, 1.3, t)) + 5 * ss(0.7, FULL, t), c: mixHex(b.c, "#ff8a3a", 0.35 * wet * ss(-14, 10, b.y - level + 12)) });
        }
        if (v > 0)
          for (const b of neu) {
            // Each block glows as it comes out of the lava, then cools to black.
            const out = clamp((level - b.y) / 34),
              cool = ss(0, 1, out) * ss(0, 0.9, v - (b.row / rows) * 0.6),
              own = hot(b) ? mixHex("#2a1d1c", b.c, ss(-0.05, 0.12, e - later(b))) : b.c,
              g = sheen(neu, (e - 0.1) / 0.6)(b);
            block(pen, b, { c: mixHex(mixHex("#ff7a22", own, cool), "#ffc79a", hot(b) ? 0 : g * 0.45), o: rest });
          }
        // The lava: columns of blocks whose tops rise and fall in steps, inside the ring.
        if (level < 116) {
          pen.save();
          pen.clip(round);
          for (let n = 0; n * CELL < 106; n += 1) {
            const x = 8 + n * CELL,
              top = level + 2.6 * Math.sin(n * 0.9 + t * 4.2) + 1.8 * Math.sin(n * 0.47 - t * 3);
            pen.fillStyle = "#e2480c";
            pen.fillRect(x, top, CELL + 0.15, 130 - top);
            pen.fillStyle = "#ffd25a";
            pen.fillRect(x, top, CELL + 0.15, 2.2);
            pen.fillStyle = "#ff8a24";
            pen.fillRect(x, top + 2.2, CELL + 0.15, 3.4);
            for (let m = 1; top + m * CELL < 116; m += 1) {
              const w = Math.sin(n * 1.7 + m * 2.3 + t * 1.6) + Math.sin(n * 0.6 - m * 1.1 + t * 2.1);
              if (w > 0.35) {
                pen.globalAlpha = clamp((w - 0.35) * 0.75);
                pen.fillStyle = w > 1.2 ? "#ffb13c" : "#ff7418";
                pen.fillRect(x, top + m * CELL + 0.6, CELL + 0.15, CELL + 0.15);
                pen.globalAlpha = 1;
              }
            }
          }
          for (const b of bubbles) {
            const w = t - b.at,
              k = clamp(w / 0.32);
            if (w > 0 && w < 0.42 && b.y > level + 6) {
              const h = b.r * outQ(k);
              pen.globalAlpha = 1 - ss(0.32, 0.42, w);
              pen.fillStyle = "#ffe08a";
              pen.fillRect(b.x - h, b.y - h, 2 * h, 2 * h);
              pen.fillStyle = "#ff9a2e";
              pen.fillRect(b.x - h * 0.6, b.y - h * 0.6, 1.2 * h, 1.2 * h);
              pen.globalAlpha = 1;
            }
          }
          pen.restore();
        }
        for (const d of drops) {
          const w = v - d.at;
          if (w > 0 && w < 0.5 && d.b.y < level) {
            const y = d.b.y + 3 * w + G * 0.6 * w * w;
            inkOf(pen, new Path2D(`M${d.b.x - 1.1} ${y - 2}h2.2v4h-2.2z`), "#ff9a2e", ss(0, 0.08, w) * (1 - ss(0.35, 0.5, w)));
          }
        }
        for (const b of seam) glare(pen, b.x, b.y, 9, "#ff8a2a", 0.4 * boom(e - later(b), 2.4));
        halo(pen, e, "#ff8a2a", { from: 24, to: 60, w: 1.8 });
        // The icon comes in under the drawn blocks, with the light behind it.
        if (t < FIN) see(K.neu, ss(0.25, 0.7, e));
        K.jolt = e > 0 ? 2.6 * Math.exp(-e * 11) * Math.cos(e * 40) : 0;
        const heat = hump(t - 0.2, 0.8, 1.75, 2.55),
          l = hump(e, 0.15, 0.6, 1.5);
        K.sky = 1 + 0.35 * heat - 0.5 * hump(t - 2.15, 0.5, 0.6, 0.85);
        return {
          shapes: e < 0 ? [{ path: round, w: 0.25 * heat }] : [{ ...light, w: 0.5 * l }, { ...ember, w: l }],
          rise: 0.32,
          turb: 0.16,
          radial: 0.6 * boom(e, 4),
          fade: 2.9,
          emit: e < 0 ? 1.6 * heat : 6 * l,
          front: 0.2,
          lit: "#ffb060",
          deep: "#c23a0c",
        };
      },
    };
  },
];
