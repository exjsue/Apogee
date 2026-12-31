// The five rank-ups of the Minecraft ores, one scene each (see rank-motion.js). Drawn for this app out of the squares of
// rank-ores.js; no picture or sound of the game is used, and nothing is fetched.

import { TAU, boom, clamp, dice, glare, halo, hump, inkOf, io, mix, mixHex, outQ, poly, puff, see, sparks, spring, ss } from "../rank-kit.js";
import { SIDES, cells, hexagon } from "../rank-ores.js";

const FOOT = 96; // where a block stands
const HOT = ["#fff0b0", "#ffb13c", "#ff6a18", "#c2330a"];
function tile(pen, b, c, { z = 1, o = 1, dx = 0, dy = 0 } = {}) {
  if (o <= 0.004 || z <= 0) return;
  const { u, v } = SIDES[b.side],
    k = z / 2 + (z >= 1 ? 0.04 : 0),
    [x, y] = [b.x + dx, b.y + dy];
  pen.globalAlpha = clamp(o);
  pen.fillStyle = c;
  pen.beginPath();
  pen.moveTo(x - (u[0] + v[0]) * k, y - (u[1] + v[1]) * k);
  pen.lineTo(x + (u[0] - v[0]) * k, y + (u[1] - v[1]) * k);
  pen.lineTo(x + (u[0] + v[0]) * k, y + (u[1] + v[1]) * k);
  pen.lineTo(x - (u[0] - v[0]) * k, y - (u[1] - v[1]) * k);
  pen.closePath();
  pen.fill();
  pen.globalAlpha = 1;
}
// A loose small block.
function cube(pen, x, y, s, [top, left, right], o = 1) {
  const [w, h] = [s, s * 0.575];
  inkOf(pen, poly([[x, y - 2 * h], [x + w, y - h], [x, y], [x - w, y - h]]), top, o);
  inkOf(pen, poly([[x - w, y - h], [x, y], [x, y + 2 * h], [x - w, y + h]]), left, o);
  inkOf(pen, poly([[x + w, y - h], [x, y], [x, y + 2 * h], [x + w, y + h]]), right, o);
}
// Draws under a stretched or squashed block that keeps its foot on the ground.
function posed(pen, { sx = 1, sy = 1, dx = 0, dy = 0, r = 0 }, draw) {
  pen.save();
  pen.translate(60 + dx, FOOT + dy);
  pen.rotate(r);
  pen.scale(sx, sy);
  pen.translate(-60, -FOOT);
  draw();
  pen.restore();
}
const settle = (K, t, from) => {
  see(K.old, 0);
  see(K.neu, t >= from ? 1 : 0);
  return 1 - ss(from, from + 0.18, t);
};
const light = () => ({ path: new Path2D(hexagon) });
const sheen = (b, u) => (u <= 0 || u >= 1 ? 0 : Math.exp(-(((b.x + b.y * 0.5 - mix(20, 170, u)) / 9) ** 2)));
const FLOW = { rise: 0.18, turb: 0.13, fade: 3, front: 0.14 };

export default [
  // Wood to Coal: the log catches fire at its foot and chars from the bottom up. Then it is pressed, and turns to stone round the coal.
  (K) => {
    const old = cells(0),
      neu = cells(1),
      q = dice(3),
      PRESS = 1.85,
      FIN = 3.0,
      rough = old.map(() => q()),
      when = old.map((b, j) => 0.3 + ((94 - b.y) / 74) * 0.95 + rough[j] * 0.16),
      S = sparks(9, 30, 60, 74, { speed: 74, life: 0.9, up: 1, g: 40 }),
      dust = [28, 92].map((x) => puff(4 + x, 9, x, 90, { r: 9, spread: 16, life: 0.8 })),
      shape = light();
    return {
      hit: PRESS + 0.1,
      end: 3.8,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - PRESS,
          grip = io((t - PRESS + 0.42) / 0.42),
          sy = u < 0 ? 1 - 0.2 * grip : 1 - 0.2 * Math.exp(-u * 7) * Math.cos(u * 19);
        posed(pen, { sy, sx: 1 + (1 - sy) * 0.4 }, () => {
          old.forEach((b, j) => {
            const v = t - when[j],
              burnt = mixHex(neu[j].gem ? neu[j].c : mixHex(b.c, "#101114", 0.86), "#ff6a18", 0.35 * (0.5 + 0.5 * Math.sin(t * 7 + rough[j] * 20)) * (1 - ss(0.5, 1.3, v))),
              c = v < 0 ? mixHex(b.c, "#ffb13c", 0.4 * ss(-0.16, 0, v)) : v < 0.12 ? mixHex(mixHex(b.c, "#ffb13c", 0.4), HOT[0], v / 0.12) : mixHex(mixHex(HOT[0], HOT[2], clamp((v - 0.12) / 0.16)), burnt, ss(0.2, 0.55, v));
            // Stone comes in from the edges of the block.
            const w = u - 0.02 - (1 - Math.hypot(b.x - 60, b.y - 60) / 40) * 0.34 - rough[j] * 0.08,
              g = sheen(b, (u - 0.55) / 0.6);
            tile(pen, b, mixHex(mixHex(c, mixHex(neu[j].c, "#ffffff", 0.5 * (1 - ss(0.05, 0.4, w))), ss(0, 0.12, w)), "#ffffff", g * 0.6), { o: rest });
          });
        });
        S(pen, t - 0.95, "#ffb13c");
        for (const one of dust) one(pen, u, "#aab0ba", 0.5);
        glare(pen, 60, 62, 46, "#e6ebf4", 0.45 * boom(u, 7));
        halo(pen, u, "#c3cad6", { from: 28, to: 60, w: 1.8 });
        K.jolt = u > 0 ? 3 * Math.exp(-u * 11) * Math.cos(u * 40) : 0;
        const fire = hump(t - 0.25, 0.5, 1.0, 1.55),
          l = hump(u, 0.2, 0.6, 1.5);
        K.sky = 1 + 0.45 * fire;
        return u < 0 ? { ...FLOW, shapes: [{ ...shape, w: fire }], rise: 0.34, turb: 0.18, emit: 5 * fire, radial: 0.05, lit: "#ffb13c", deep: "#d8400c" } : { ...FLOW, shapes: [{ ...shape, w: l }], radial: 0.4 * boom(u, 5), emit: 1.8 * l };
      },
    };
  },
  // Coal to Redstone: two trails of red dust run along the ground to the block. It blinks, each time faster, and stays lit.
  (K) => {
    const old = cells(1),
      neu = cells(2),
      ARRIVE = 1.0,
      BLINKS = [1.0, 1.42, 1.74, 1.98],
      HIT = 2.2,
      FIN = 3.2,
      q = dice(12),
      // Squares on the ground, along the two directions of the block.
      trail = [-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, n) => ({ x: 60 + s * (18 + n * 5.2), y: 85.500 - n * 2.99, n, w: q() }))),
      S = sparks(14, 34, 60, 60, { speed: 88, life: 0.8 }),
      shape = light(),
      gems = new Path2D();
    for (const b of neu) if (b.gem) gems.rect(b.x - 2, b.y - 2, 4, 4);
    return {
      hit: HIT + 0.05,
      end: 4,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - HIT,
          stay = ss(-0.07, 0.07, u),
          power = Math.max(stay, BLINKS.reduce((sum, at, j) => sum + hump(t - at, 0.1, 0.12, 0.32 - j * 0.04), 0)),
          swell = 1 + 0.035 * power * (1 - ss(0, 0.5, u)) + (u > 0 ? 0.07 * Math.exp(-u * 7) * Math.sin(u * 18) : 0),
          left = 1 - ss(0.35, 0.8, u);
        // The dust lies in front of the two lower edges and glows when a pulse passes.
        for (const d of trail) {
          const come = t - 0.1 - (8 - d.n) * 0.085,
            pulse = Math.max(hump(come, 0.05, 0.1, 0.4), ...BLINKS.slice(1).map((at) => hump(t - at + 0.06 + d.n * 0.022, 0.05, 0.07, 0.24)), stay * (1 - ss(0.1, 0.5, u)));
          if (come <= 0 || left <= 0) continue;
          const h = 2.5 * outQ(come / 0.2),
            [x, y] = [d.x, d.y + 10.500];
          inkOf(pen, poly([[x, y - h * 0.575], [x + h, y], [x, y + h * 0.575], [x - h, y]]), mixHex("#7d1015", "#ff5a4a", pulse), left);
          glare(pen, x, y, 7, "#ff3a2e", 0.7 * pulse * left);
        }
        posed(pen, { sx: swell, sy: swell }, () => {
          old.forEach((b, j) => {
            const on = neu[j].gem ? clamp(power) : 0,
              c = neu[j].gem ? mixHex(mixHex(b.c, neu[j].c, ss(ARRIVE, ARRIVE + 0.1, t) * mix(0.3, 1, on)), "#ffd9cf", 0.5 * on * (1 - ss(0.1, 0.7, u))) : mixHex(b.c, "#ff8a7a", 0.14 * power * (1 - ss(0.2, 0.9, u)));
            tile(pen, b, mixHex(c, "#ffffff", 0.55 * sheen(b, (u - 0.4) / 0.6)), { o: rest });
          });
        });
        for (const b of neu) if (b.gem && (b.i + b.j) % 2 === 0) glare(pen, b.x, b.y, 8, "#ff2a20", 0.4 * power * (1 - ss(0.4, 1.1, u)));
        S(pen, u, "#ff9a8a");
        glare(pen, 60, 60, 54, "#ff6a5a", 0.75 * boom(u, 5));
        halo(pen, u, "#ff6a5a", { from: 30, to: 61, w: 2 });
        K.jolt = u > 0 ? 2 * Math.exp(-u * 11) * Math.cos(u * 38) : 0;
        K.sky = 1 + 0.4 * power * (1 - ss(0, 0.9, u));
        const l = Math.max(0.5 * power * (1 - ss(0, 0.4, u)), hump(u + 0.06, 0.2, 0.8, 1.7));
        return { ...FLOW, shapes: [{ ...shape, w: l * 0.6 }, { path: gems, w: l }], radial: 0.6 * boom(u, 5), emit: 5 * l, lit: "#ff6a5a", deep: "#b3141a" };
      },
    };
  },
  // Redstone to Emerald: the block swells, flashes and bursts into small blocks. They hang in a ring, turn green and fly back together.
  (K) => {
    const old = cells(2),
      neu = cells(3),
      q = dice(26),
      BANG = 1.0,
      BACK = 2.0,
      HIT = 2.55,
      FIN = 3.5,
      from = (all) => ["top", "left", "right"].map((side) => all.filter((b) => b.side === side && b.gem)[0].c),
      stone = ["#a3a8b0", "#7d828b", "#565a63"],
      bits = Array.from({ length: 30 }, (_, j) => {
        const a = (j / 30) * TAU + q() * 0.2;
        return { a, home: [60 + (q() - 0.5) * 40, 60 + (q() - 0.5) * 40], far: 37 + q() * 13, s: 2.6 + q() * 2.6, gem: j % 5 < 3, lag: q() * 0.2, spin: 0.7 + q() * 0.5 };
      }),
      [RED, GREEN] = [from(old), from(neu)],
      S = sparks(31, 40, 60, 60, { speed: 110, life: 0.6 }),
      smoke = puff(8, 14, 60, 62, { r: 13, spread: 34, life: 0.8 }),
      shape = light(),
      order = neu.map((b) => Math.hypot(b.x - 60, b.y - 60) * 0.006 + q() * 0.08);
    return {
      hit: HIT + 0.05,
      end: 4.4,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          b1 = t - BANG,
          u = t - HIT;
        if (b1 < 0.07) {
          const fuse = [0.25, 0.55, 0.78].reduce((sum, at) => sum + hump(t - at, 0.06, 0.1, 0.22), 0),
            white = Math.max(fuse * 0.5, ss(-0.14, 0, b1)),
            z = 1 + 0.03 * fuse + 0.16 * ss(-0.22, 0.04, b1);
          posed(pen, { sx: z, sy: z, dy: (z - 1) * 30 }, () => {
            if (b1 < 0) for (const b of old) tile(pen, b, mixHex(b.c, "#ffffff", white));
            else inkOf(pen, shape.path, "#ffffff", 1 - ss(0, 0.07, b1));
          });
        }
        smoke(pen, b1, "#b9bec7", 0.5);
        if (b1 > -0.02 && u < 0.25)
          for (const p of [...bits].sort((m, n) => Math.sin(m.a) - Math.sin(n.a))) {
            const out = outQ((b1 + 0.02) / 0.75),
              home = clamp((t - BACK - p.lag) / 0.4) ** 2.2,
              turn = p.a + p.spin * 1.5 * Math.max(0, b1) + 2.4 * home,
              r = p.far * mix(out, 0.12, home),
              ring = [60 + Math.cos(turn) * r, 58 + Math.sin(turn) * r * 0.62 + 2 * Math.sin(t * 3 + p.a * 3)],
              [x, y] = [mix(p.home[0], ring[0], out), mix(p.home[1], ring[1], out)],
              k = ss(0.35, 0.8, b1 - p.lag),
              colours = p.gem ? RED.map((c, j) => mixHex(c, GREEN[j], k)) : stone;
            if (p.gem) glare(pen, x, y, p.s * 3.2, k > 0.5 ? "#3fe58a" : "#ff4a3d", 0.5 * Math.abs(2 * k - 1) * (1 - ss(0, 0.2, u)));
            cube(pen, x, y, p.s * mix(1, 0.8, home), colours, ss(-0.02, 0.05, b1) * (1 - ss(0, 0.2, u)));
          }
        if (u > -0.12) {
          const z = mix(0.72, 1, spring(u + 0.12, 1.8, 0.5));
          posed(pen, { sx: z, sy: z, dy: (z - 1) * 34 }, () => {
            neu.forEach((b, j) => {
              const v = u + 0.12 - order[j];
              tile(pen, b, mixHex(mixHex(b.c, "#eafff2", 1 - ss(0.05, 0.5, v)), "#ffffff", 0.6 * sheen(b, (u - 0.45) / 0.6)), { o: rest * ss(0, 0.08, v), z: Math.min(1, outQ(v / 0.2)) });
            });
          });
        }
        S(pen, b1, "#ffd0c4");
        glare(pen, 60, 60, 60, "#fff0ea", 0.95 * boom(b1, 7));
        glare(pen, 60, 60, 52, "#b8ffd6", 0.85 * boom(u, 6));
        halo(pen, u, "#5ff0a0", { from: 26, to: 61, w: 2.2 });
        K.jolt = (b1 > 0 ? 4 * Math.exp(-b1 * 9) * Math.cos(b1 * 40) : 0) + (u > 0 ? 1.6 * Math.exp(-u * 11) * Math.cos(u * 38) : 0);
        K.sky = 1 + 0.6 * boom(b1, 5) + 0.4 * boom(u, 4);
        const l = hump(u, 0.2, 0.8, 1.7),
          blast = hump(b1, 0.05, 0.08, 0.35);
        return { ...FLOW, shapes: [{ ...shape, w: Math.max(l, blast) }], radial: 1.1 * boom(b1, 4) + 0.6 * boom(u, 5), emit: 5 * l + 4 * blast, ...(u < 0 ? { lit: "#ff8a5a", deep: "#c2201a" } : {}) };
      },
    };
  },
  // Emerald to Obsidian: lava runs over the block from the top. Water follows, and where the two meet there is steam and black glass.
  (K) => {
    const old = cells(3),
      neu = cells(4),
      q = dice(44),
      LAVA = 0.35,
      WATER = 1.55,
      HIT = 2.05,
      FIN = 3.3,
      // How far down each square lies on the way of what flows over it: over the top first, then down the sides in columns.
      way = old.map((b) => (b.side === "top" ? Math.hypot(b.i - 3.5, b.j - 3.5) * 0.055 : 0.27 + b.j * 0.075 + 0.09 * Math.sin(b.i * 2.1 + (b.side === "left" ? 0 : 2)) + 0.05 * Math.sin(b.i * 4.7))),
      twinkle = old.map(() => q() * TAU),
      steam = Array.from({ length: 7 }, (_, j) => puff(60 + j, 6, 34 + j * 9, 44 + (j % 3) * 13, { r: 8, spread: 14, life: 1 })),
      stars = Array.from({ length: 6 }, () => { const b = neu[Math.floor(q() * neu.length)]; return { x: b.x, y: b.y, at: 0.55 + q() * 0.8 }; }),
      shape = light();
    // A stream from above, in steps like all else here.
    const stream = (pen, from, to, colours, t) => {
      for (let n = 0; n < 3; n += 1) {
        const x = 60 + (n - 1) * 5,
          top = from + 3 * Math.sin(n * 2 + 1),
          foot = Math.min(to, 42 + (n === 1 ? 2.5 : 0));
        for (let y = Math.max(-20, top); y < foot; y += 5) {
          const w = Math.sin(n * 2.4 + y * 0.35 - t * 17);
          pen.globalAlpha = ss(-14, 8, y);
          pen.fillStyle = colours[w > 0.5 ? 0 : w > -0.4 ? 1 : 2];
          pen.fillRect(x - 2.5, y, 5.1, Math.min(5.1, foot - y));
        }
      }
      pen.globalAlpha = 1;
    };
    return {
      hit: HIT + 0.05,
      end: 4.2,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          a = t - LAVA,
          w = t - WATER,
          u = t - HIT;
        old.forEach((b, j) => {
          const f = a - way[j],
            g = w - way[j] * 0.72,
            m = Math.sin(twinkle[j] + t * 3.2) + Math.sin(b.x * 0.3 - t * 2.4 + b.y * 0.2),
            dim = b.side === "top" ? 0 : b.side === "left" ? 0.12 : 0.28,
            lava = mixHex(m > 0.9 ? "#ffd25a" : m > -0.2 ? "#ff8a24" : "#e2480c", "#7a1c04", dim),
            wet = mixHex(m > 0.4 ? "#9fdcff" : "#4aa3f0", "#0c2a66", dim);
          let c = mixHex(b.c, lava, ss(0, 0.1, f));
          if (f > 0) c = mixHex(c, "#fff0b0", 0.7 * (1 - ss(0.04, 0.24, f)));
          if (g > 0) c = mixHex(mixHex(c, wet, ss(0, 0.07, g)), neu[j].c, ss(0.16, 0.42, g));
          tile(pen, b, mixHex(c, "#e4d6ff", 0.6 * sheen(b, (u - 0.5) / 0.6)), { o: rest });
        });
        if (t < WATER + 0.02) stream(pen, mix(-20, 44, clamp((t - WATER + 0.4) / 0.3) ** 1.6), mix(-24, 44, clamp((t - 0.1) / 0.28) ** 1.5), ["#ffd25a", "#ff8a24", "#e2480c"], t);
        if (w > -0.3 && u < 0.4) stream(pen, mix(-20, 44, clamp((u + 0.02) / 0.3) ** 1.6), mix(-24, 44, clamp((w + 0.28) / 0.28) ** 1.5), ["#c9ecff", "#6fb9f7", "#2f7fdc"], t);
        steam.forEach((one, j) => one(pen, w - 0.05 - j * 0.045, "#dfe6f2", 0.55));
        glare(pen, 60, 56, 52, "#cdb6ff", 0.6 * boom(u - 0.25, 5));
        halo(pen, u - 0.25, "#a886f5", { from: 30, to: 61, w: 2 });
        for (const s of stars) {
          const v = (u - s.at) / 0.5,
            r = v > 0 && v < 1 ? 5.5 * Math.sin(Math.PI * v) : 0;
          if (r > 0) for (const [m, n] of [[r, r * 0.15], [r * 0.15, r]]) inkOf(pen, poly([[s.x - m, s.y], [s.x, s.y - n], [s.x + m, s.y], [s.x, s.y + n]]), "#efe6ff", r / 5.5);
        }
        K.jolt = 0.9 * hump(w, 0.05, 0.3, 0.6) * Math.sin(t * 70);
        const heat = hump(a - 0.1, 0.4, 1.0, 1.5),
          l = hump(u - 0.2, 0.25, 0.8, 1.6);
        K.sky = 1 + 0.4 * heat;
        return w < 0.2 ? { ...FLOW, shapes: [{ ...shape, w: heat }], rise: 0.28, emit: 4 * heat, radial: 0.1, lit: "#ffb13c", deep: "#d8400c" } : { ...FLOW, shapes: [{ ...shape, w: l }], radial: 0.3 * boom(u - 0.25, 4), emit: 4.6 * l };
      },
    };
  },
  // Obsidian to Bedrock: the ground gives way. The block falls through layer after layer to the bottom of the world, and what stands there cannot be broken.
  (K) => {
    const old = cells(4),
      neu = cells(5),
      q = dice(58),
      DROP = 0.45,
      LAND = 2.15,
      FIN = 3.7,
      ROW = 6.4,
      round = new Path2D(),
      // The layers from the grass down: two tones each, and how many rows.
      LAYERS = [["#4f9a45", "#3d7d36", 1], ["#7a5636", "#65452a", 4], ["#767b84", "#666b74", 9], ["#5a5f69", "#4c515a", 9], ["#3b3e48", "#30333c", 10], ["#25272f", "#1c1e25", 40]],
      rows = LAYERS.flatMap(([m, n, many]) => Array.from({ length: many }, () => [m, n])),
      specks = rows.map((_, j) => Array.from({ length: 18 }, () => { const v = q(); return v < 0.05 && j > 5 ? ["#ffd84a", "#62ece0", "#ff4a3d", "#3fe58a"][Math.floor(q() * 4)] : v; })),
      up = neu.map((b) => (FOOT - b.y) * 0.0062 + q() * 0.09),
      S = [40, 80].map((x) => sparks(80 + x, 26, x, 92, { speed: 100, up: 0.9, life: 0.85 })),
      dust = [30, 90].map((x) => puff(20 + x, 11, x, 94, { r: 11, spread: 24, life: 0.9 })),
      ash = Array.from({ length: 22 }, () => ({ x: 14 + q() * 92, y: 40 + q() * 70, v: 8 + q() * 16, s: 0.7 + q() * 1, at: q() * 0.6 })),
      shape = light();
    round.arc(60, 60, 51.6, 0, TAU);
    return {
      hit: LAND + 0.1,
      end: 4.8,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          f = clamp((t - DROP) / (LAND - DROP)),
          u = t - LAND,
          deep = 330 * f ** 1.75, // how far it has fallen
          fast = u < 0 ? f : 0,
          seen = ss(0.05, 0.35, t) * (1 - ss(0.1, 0.75, u));
        // The world inside the ring: it moves up past the block.
        if (seen > 0) {
          pen.save();
          pen.clip(round);
          const start = 97 - deep;
          rows.forEach((tones, j) => {
            const y = start + j * ROW;
            if (y > 114 || y < -ROW + 6) return;
            for (let n = 0; n < 18; n += 1) {
              const s = specks[j][n];
              pen.globalAlpha = seen * 0.9;
              pen.fillStyle = typeof s === "string" ? s : tones[s > 0.55 ? 0 : 1];
              pen.fillRect(3 + n * ROW, y, ROW + 0.1, ROW + 0.1);
            }
          });
          pen.globalAlpha = 1;
          // It gets darker further down.
          inkOf(pen, round, "#050507", seen * mix(0.12, 0.5, f));
          pen.restore();
        }
        const hang = hump(t - DROP, 0.2, 1.2, LAND - DROP),
          crack = 1.1 * hump(t - 0.12, 0.1, 0.2, 0.36) * Math.sin(t * 85),
          squash = u > 0 ? 0.2 * Math.exp(-u * 8) * Math.cos(u * 20) : -0.07 * fast * ss(0, 0.3, t - DROP),
          fly = -9 * hang * (1 - ss(0.8, 1, f));
        // Streaks of air.
        if (fast > 0.15)
          for (let j = 0; j < 9; j += 1) {
            const x = 20 + ((j * 37) % 82),
              y = 112 - ((t * (190 + (j % 4) * 45) + j * 53) % 130);
            inkOf(pen, poly([[x - 0.5, y], [x + 0.5, y], [x + 0.5, y + 16 * fast], [x - 0.5, y + 16 * fast]]), "#cdb9ff", 0.4 * ss(0.15, 0.5, fast) * (1 - ss(0.94, 1, f)));
          }
        posed(pen, { sy: 1 - squash, sx: 1 + squash * 0.55, dx: crack + 0.6 * fast * Math.sin(t * 60), dy: fly, r: 0.05 * hang * Math.sin(t * 5) }, () => {
          old.forEach((b, j) => {
            const v = u - 0.03 - up[j],
              c = mixHex(b.c, "#8f6be0", 0.3 * fast * ss(70, 96, b.y));
            tile(pen, b, mixHex(v <= 0 ? c : mixHex("#ffffff", neu[j].c, ss(0.04, 0.42, v)), "#ffffff", Math.max(0.85 * ss(-0.05, 0, v) * (v < 0 ? 1 : 0), 0.6 * sheen(b, (u - 1) / 0.6))), { o: rest });
          });
        });
        for (const one of dust) one(pen, u, "#8d94a3", 0.6);
        for (const one of S) one(pen, u, "#f0f3fa");
        for (const a of ash) {
          const v = u - 0.3 - a.at,
            k = v / 1.4;
          if (k > 0 && k < 1) inkOf(pen, poly([[a.x - a.s, a.y - a.v * v * 1.6], [a.x, a.y - a.v * v * 1.6 - a.s], [a.x + a.s, a.y - a.v * v * 1.6], [a.x, a.y - a.v * v * 1.6 + a.s]]), "#dfe6f2", 0.8 * Math.sin(Math.PI * k));
        }
        glare(pen, 60, 86, 56, "#eef2fa", 0.8 * boom(u, 6));
        halo(pen, u, "#eef2fa", { from: 24, to: 62, w: 2.6 });
        halo(pen, u - 0.16, "#aab3c4", { from: 24, to: 60, w: 1.4 });
        K.jolt = 0.5 * fast * Math.sin(t * 52) + (u > 0 ? 5 * Math.exp(-u * 8) * Math.cos(u * 36) : 0);
        K.sky = mix(1, 0.4, seen) + 0.6 * boom(u, 3);
        const l = hump(u, 0.2, 0.9, 1.9);
        return { ...FLOW, shapes: [{ ...shape, w: l }], rise: 0.24, radial: 0.9 * boom(u, 4), emit: 4.6 * l };
      },
    };
  },
];
