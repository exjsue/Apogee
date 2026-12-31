// What a rank does once it is there: an effect of its own for each rank that would otherwise only glow. It is drawn over the
// light (rank-light.js) in icon units, after a rank-up and when the icon opens (rank-motion.js).
//
// Fire belongs only to the ranks of BURNS, whose name or story is fire: Flame, Dragon, Wonder, Nine-Tails and Netherite. Every
// other icon stands in a still light (AURA). Rising light with noise in it always reads as flames, whatever its colour.
import { TAU, boom, clamp, dice, glare, halo, hump, inkOf, jagged, line, mix, outQ, poly, puff, ss } from "./rank-kit.js";

export const BURNS = new Set(["stars-2", "threat-5", "gates-5", "beasts-5", "minecraft-6"]);

// A light that stays close to its shape: it does not rise, drift or lick.
export const AURA = Object.freeze({ rise: 0, turb: 0.02, radial: 0, fade: 4.6, front: 0.1 });

// n things with random numbers of their own, always the same ones: at, a, b and c, each 0 to 1.
const some = (seed, n) => {
  const q = dice(seed);
  return Array.from({ length: n }, () => ({ at: q(), a: q(), b: q(), c: q() }));
};
// 0 to 1 and back over a life.
const alive = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k));
const square = (pen, x, y, s, color, o) => {
  if (o <= 0) return;
  pen.globalAlpha = clamp(o);
  pen.fillStyle = color;
  pen.fillRect(x - s / 2, y - s / 2, s, s);
  pen.globalAlpha = 1;
};
const diamond = (pen, x, y, w, tall, color, o) => inkOf(pen, poly([[x - w, y], [x, y - tall], [x + w, y], [x, y + tall]]), color, o);
const flatRing = (pen, x, y, r, color, w, o) => {
  if (o <= 0 || r <= 0) return;
  pen.globalAlpha = clamp(o);
  pen.strokeStyle = color;
  pen.lineWidth = w;
  pen.beginPath();
  pen.ellipse(x, y, r, r * 0.24, 0, 0, TAU);
  pen.stroke();
  pen.globalAlpha = 1;
};
// Draws only where the icon is not.
const behind = (pen, shapes, draw) => {
  pen.save();
  for (const { path, m, line: stroke } of shapes) {
    if (path === undefined || stroke) continue;
    const rest = new Path2D();
    rest.rect(-60, -70, 240, 240);
    rest.addPath(path, m);
    pen.clip(rest, "evenodd");
  }
  draw();
  pen.restore();
};

// Each: (pen, u, o, shapes). u: seconds since the rank arrived; o: how much of the effect is left, for the end of the scene;
// shapes: the icon's, as the light has them.
const EFFECTS = {
  // Sub 5: specks turn over in the daylight.
  "meme-2": () => {
    const all = some(11, 12);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - at * 0.7) / 1.7;
      glare(pen, 16 + a * 88 + 7 * k, 26 + b * 66 - 6 * k + 2 * Math.sin(u * 2 + c * 9), 2.4 + 2.6 * c, "#ffe2b0", 0.5 * alive(k) * o);
    });
  },
  // LTN: the last clippings come down.
  "meme-3": () => {
    const all = some(12, 16);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - at * 0.6) / 1.3,
        x = 60 + (a < 0.5 ? -1 : 1) * (15 + 20 * b) + 4 * Math.sin(k * 6 + c * 6),
        y = 34 + 16 * c + 52 * k * k + 10 * k,
        turn = c * 6 + k * 5;
      line(pen, [[x - 2.4 * Math.cos(turn), y - 2.4 * Math.sin(turn)], [x + 0.6, y + 0.6], [x + 2.4 * Math.cos(turn + 0.5), y + 2.4 * Math.sin(turn + 0.5)]], "#8fb6ec", 0.9, 0.85 * alive(k) * o);
    });
  },
  // MTN: the new jaw line goes out in echoes.
  "meme-4": () => {
    const jaw = [[49, 46], [51, 50.5], [57, 54], [63, 54], [69, 50.5], [71, 46]];
    return (pen, u, o) => [0.12, 0.4, 0.68].forEach((at, j) => {
      const k = (u - at) / 1.1;
      if (k <= 0 || k >= 1) return;
      const s = mix(1.1, 2.9, outQ(k));
      line(pen, jaw.map(([x, y]) => [60 + (x - 60) * s, 44 + (y - 44) * s]), "#8ff0d0", mix(1.7, 0.6, k), (0.85 - 0.2 * j) * (1 - k) * ss(0, 0.12, k) * o);
    });
  },
  // HTN: a clap of chalk.
  "meme-5": () => {
    const clouds = [[34, 74], [86, 74]].map(([x, y], j) => puff(60 + j, 9, x, y, { r: 10, spread: 17, life: 1.5 })),
      all = some(13, 30);
    return (pen, u, o) => {
      for (const one of clouds) one(pen, u, "#ece6f7", 0.3 * o);
      for (const { at, a, b, c } of all) {
        const k = (u - at * 0.15) / (1 + 0.8 * c),
          s = a < 0.5 ? -1 : 1;
        square(pen, 60 + s * (24 + 34 * b * outQ(k)), 74 - 26 * c * outQ(k * 1.6) + 34 * k * k, 0.7 + 0.6 * c, "#ffffff", 0.75 * alive(k) * o);
      }
    };
  },
  // Adam, Stacy: gold foil falls through the stage lights.
  "meme-6": () => {
    const all = some(14, 34);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - at * 0.9) / 1.6,
        turn = Math.cos(u * (5 + 5 * b) + a * 9);
      diamond(pen, 8 + a * 104 + 5 * Math.sin(u * 2 + c * 9), -8 + 100 * k + 14 * b, 1.7 * Math.abs(turn) + 0.15, 1.9, turn > 0 ? "#ffe9a6" : "#e0a02c", ss(0, 0.12, k) * (1 - ss(0.75, 1, k)) * (k > 0 ? 1 : 0) * o);
    });
  },
  // Copper: waxed. Little pixel crosses come up round the block.
  "minecraft-2": () => {
    const all = some(21, 18);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - at * 1.1) / 0.75,
        x = 60 + Math.cos(a * TAU) * (34 + 9 * b),
        y = 60 + Math.sin(a * TAU) * (32 + 9 * b) - 5 * k,
        s = 1.7 * (0.7 + 0.6 * c),
        p = alive(k) * o;
      square(pen, x, y, s, "#fff0dc", p);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) square(pen, x + dx * s, y + dy * s, s, "#ff9d5c", p * (k > 0.25 && k < 0.8 ? 0.9 : 0.2));
    });
  },
  // Gold: what is left of the lightning runs round it, in steps like everything there.
  "minecraft-3": () => {
    const arcs = some(22, 11).map(({ a, b, c }, j) => {
      const from = a * TAU,
        to = from + 0.6 + 0.7 * b,
        r = 36 + 6 * c,
        pts = jagged(200 + j, [60 + r * Math.cos(from), 58 + r * Math.sin(from)], [60 + r * Math.cos(to), 58 + r * Math.sin(to)], 0.5, 3),
        grid = (v) => Math.round(v / 2.4) * 2.4;
      return { at: 0.1 + j * 0.13, pts: pts.flatMap(([x, y], n) => (n ? [[grid(x), grid(pts[n - 1][1])], [grid(x), grid(y)]] : [[grid(x), grid(y)]])) };
    });
    return (pen, u, o) => {
      for (const { at, pts } of arcs) {
        const v = u - at,
          p = v <= 0 ? 0 : ss(0, 0.03, v) * Math.exp(-v * 9) * o;
        line(pen, pts, "#ffd23c", 3.4, 0.35 * p);
        line(pen, pts, "#fffbe0", 1.2, p);
      }
    };
  },
  // Iron: quenched. Square grey smoke, as from a campfire there.
  "minecraft-4": () => {
    const all = some(23, 20);
    return (pen, u, o, shapes) => behind(pen, shapes, () => all.forEach(({ at, a, b, c }) => {
      const k = (u - 0.15 - at * 0.8) / 1.2;
      square(pen, 30 + 60 * a + 5 * (b - 0.5) * k, 46 + 20 * b - 42 * outQ(k * 0.7), mix(3, 7, k) * (0.7 + 0.5 * c), c > 0.5 ? "#d5dbe2" : "#929ca8", 0.42 * alive(k) * o);
    }));
  },
  // Diamond: it splits the light.
  "minecraft-5": () => {
    const rays = some(24, 9).map((one, j) => ({ ...one, a: (j / 9) * TAU + one.a * 0.4, color: ["#8ffcf2", "#ffffff", "#ffc4ee", "#a9c8ff", "#c9ffd9"][j % 5] }));
    return (pen, u, o, shapes) => {
      const seen = hump(u - 0.1, 0.35, 0.7, 1.7) * o;
      if (seen <= 0) return;
      behind(pen, shapes, () => {
        for (const { a, b, c, color } of rays) {
          const turn = a + 0.28 * u,
            w = 0.03 + 0.05 * b,
            far = 50 + 22 * c,
            p = (r, v) => [60 + r * Math.cos(v), 60 + r * Math.sin(v)],
            fade = pen.createRadialGradient(60, 60, 20, 60, 60, far);
          fade.addColorStop(0, color);
          fade.addColorStop(1, `${color}00`);
          inkOf(pen, poly([p(27, turn - w * 0.6), p(far, turn - w), p(far, turn + w), p(27, turn + w * 0.6)]), fade, seen * (0.45 + 0.3 * Math.sin(u * 5 + a * 7)));
        }
      });
    };
  },
  // Coal: black dust runs off it and lies at its foot.
  "ores-2": () => {
    const all = some(31, 34);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const v = u - at * 0.5,
        fall = clamp(v / (0.45 + 0.4 * b)),
        s = a < 0.5 ? -1 : 1,
        x = 60 + s * (30 + 5 * c + 9 * b * fall);
      square(pen, x, mix(44 + 26 * b, 94 + 5 * c - 0.35 * Math.abs(x - 60) * 0.4, fall * fall), 1.4 + 1.3 * c, c > 0.6 ? "#868d99" : "#4b505a", ss(0, 0.08, v) * (1 - ss(1, 1.6, v)) * o);
    });
  },
  // Redstone: powered. Red dust blinks up round the block where it stands.
  "ores-3": () => {
    const all = some(32, 44);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - at * 1.3) / 0.6,
        r = 38 + 9 * b;
      square(pen, 60 + r * Math.cos(a * TAU), 58 + r * Math.sin(a * TAU) - 2 * k, (1.8 + 2.3 * c) * (1 - 0.6 * k), c > 0.6 ? "#ff8a78" : "#f0261c", ss(0, 0.1, k) * (1 - ss(0.5, 1, k)) * (k > 0 ? 1 : 0) * o);
    });
  },
  // Emerald: experience. Green orbs swing in and are taken up.
  "ores-4": () => {
    const all = some(33, 15);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - 0.1 - at * 0.8) / 0.85;
      if (k <= 0 || k >= 1) return;
      const r = mix(58 + 8 * b, 20, k * k),
        turn = a * TAU + 1.3 * k,
        p = ss(0, 0.2, k) * (1 - ss(0.86, 1, k)) * o,
        x = 60 + r * Math.cos(turn),
        y = 58 + r * Math.sin(turn),
        color = Math.sin(u * 14 + c * 9) > 0 ? "#d8ff5a" : "#6dff6a";
      glare(pen, x, y, 6.5, "#7dff4a", 0.7 * p);
      square(pen, x, y, 2.6 + c, color, p);
      square(pen, x - 0.4, y - 0.4, 1.1, "#ffffff", p);
    });
  },
  // Obsidian: the portal. Violet pixels are drawn in, in a spiral.
  "ores-5": () => {
    const all = some(34, 52);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - 0.25 - at * 0.75) / 0.9;
      if (k <= 0 || k >= 1) return;
      const r = mix(62, 26 + 8 * c, ss(0, 1, k)),
        turn = a * TAU + 3.1 * k;
      square(pen, 60 + r * Math.cos(turn), 58 + r * Math.sin(turn), (2 + 2.2 * b) * (1 - 0.5 * k), b > 0.6 ? "#e3b8ff" : b > 0.3 ? "#a44df0" : "#6a22b8", alive(k) * o);
    });
  },
  // Bedrock: it does not move, the ground does. Dust goes out flat and stones hop.
  "ores-6": () => {
    const all = some(35, 20);
    return (pen, u, o, shapes) => {
      behind(pen, shapes, () => [0, 0.2, 0.42].forEach((at, j) => {
        const k = clamp((u - at) / 1.2);
        if (k > 0) flatRing(pen, 60, 92, mix(30, 76, outQ(k)), "#dfe5ef", mix(4.5, 0.8, k), (0.6 - 0.14 * j) * (1 - k) * o);
      }));
      for (const { at, a, b, c } of all) {
        const v = u - 0.05 - at * 0.35,
          s = a < 0.5 ? -1 : 1,
          hop = Math.abs(Math.sin(v * 7)) * Math.exp(-v * 2.6) * (8 + 12 * b);
        if (v > 0) square(pen, 60 + s * (24 + 26 * b + 10 * outQ(v)), 95 - Math.abs(20 * (b - 0.3)) * 0.3 - hop, 1.3 + 1.7 * c, c > 0.5 ? "#c6ccd6" : "#7b828f", (1 - ss(0.9, 1.6, v)) * o);
      }
    };
  },
  // Three-Tails, the turtle: water. Rings run out from under it and drops jump.
  "beasts-2": () => {
    const all = some(41, 22);
    return (pen, u, o) => {
      [0.15, 0.5, 0.85, 1.2].forEach((at) => {
        const k = clamp((u - at) / 1.1);
        if (k > 0) flatRing(pen, 60, 91, mix(6, 50, outQ(k)), "#a6fff2", mix(1.8, 0.5, k), 0.8 * (1 - k) * o);
      });
      for (const { at, a, b, c } of all) {
        const v = u - 0.15 - at * 0.8,
          k = v / 0.75;
        if (k <= 0 || k >= 1) continue;
        const x = 60 + (a - 0.5) * (30 + 64 * k),
          y = 91 - (26 + 26 * b) * 4 * k * (1 - k) * 0.8;
        line(pen, [[x, y], [x + (a - 0.5) * 1.5, y + (k < 0.5 ? 2.2 : -2.2)]], "#d6fffa", 1.5 + c, ss(0, 0.1, k) * (1 - ss(0.85, 1, k)) * o);
      }
    };
  },
  // Five-Tails: steam. White jets to both sides, that spread and thin out.
  "beasts-3": () => {
    const all = some(42, 40);
    return (pen, u, o) => all.forEach(({ at, a, b, c }, j) => {
      const k = (u - at * 0.75) / 0.95;
      if (k <= 0 || k >= 1) return;
      const s = j % 2 ? 1 : -1,
        far = 10 + 58 * outQ(k * 0.8);
      glare(pen, 60 + s * far, 88 - (4 + 26 * a * k) * k + (b - 0.5) * 12 * k, 7 + 20 * k * (0.7 + 0.5 * c), "#eaf5ff", 0.5 * (1 - k) * ss(0, 0.1, k) * o);
    });
  },
  // Seven-Tails: scales off a wing, that flash as they turn.
  "beasts-4": () => {
    const all = some(43, 40);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - at * 0.7) / 1.4,
        turn = Math.PI * (1.04 + 0.92 * a),
        r = 22 + (20 + 26 * b) * outQ(k),
        flash = Math.abs(Math.sin(u * (6 + 5 * c) + a * 20));
      if (k > 0) diamond(pen, 60 + r * Math.cos(turn) + 2 * Math.sin(u * 4 + c * 9), 80 + r * Math.sin(turn) + 24 * k * k, 0.4 + 1.1 * flash, 1.5, ["#ffd98a", "#8ff0dc", "#ffb0cf"][Math.floor(c * 3)], alive(k) * (0.35 + 0.65 * flash) * o);
    });
  },
  // Ten-Tails: black orbs circle it.
  "beasts-6": () => {
    const N = 9;
    return (pen, u, o) => {
      const seen = hump(u - 0.35, 0.5, 1.5, 2.3) * o;
      if (seen <= 0) return;
      for (let j = 0; j < N; j += 1) {
        const a = (j / N) * TAU + 1.5 * u,
          near = 0.5 + 0.5 * Math.sin(a),
          r = mix(20, 50, outQ((u - 0.35) / 0.8)),
          [x, y, s] = [60 + r * Math.cos(a), 72 + r * 0.34 * Math.sin(a), 2.4 + 1.9 * near],
          p = seen * mix(0.35, 1, near);
        glare(pen, x, y, s * 2.7, "#ff2f4a", 0.75 * p);
        pen.globalAlpha = clamp(p);
        pen.fillStyle = "#0a0205";
        pen.strokeStyle = "#ff6a7c";
        pen.lineWidth = 0.6;
        pen.beginPath();
        pen.arc(x, y, s, 0, TAU);
        pen.fill();
        pen.stroke();
        pen.globalAlpha = 1;
      }
    };
  },
  // Pain: the heart, free of the chain, beats twice.
  "gates-2": () => (pen, u, o) => [0.1, 0.34, 0.95, 1.19].forEach((at, j) => halo(pen, u - at, "#8df5e2", { from: 9, to: j % 2 ? 52 : 40, w: (j % 2 ? 4.5 : 2.6) * o, life: 0.7 })),
  // Limit: the rubble does not fall. It hangs, and rises.
  "gates-3": () => {
    const all = some(52, 17);
    return (pen, u, o) => all.forEach(({ at, a, b, c }) => {
      const k = (u - 0.1 - at * 0.4) / 1.55;
      if (k <= 0 || k >= 1) return;
      const s = 1.5 + 2.6 * c,
        turn = a * 9 + 1.6 * u * (b - 0.5),
        x = 60 + (a - 0.5) * 92,
        y = 100 - 12 * b - 46 * (0.35 + 0.65 * b) * ss(0, 1, k),
        p = (n, r) => [x + r * s * Math.cos(turn + n), y + r * s * Math.sin(turn + n)];
      inkOf(pen, poly([p(0, 1), p(1.4, 0.8), p(2.9, 1.05), p(4.4, 0.75)]), "#2f7df0", alive(k) * o);
      inkOf(pen, poly([p(0, 1), p(1.4, 0.8), p(2.9, 1.05)]), "#8fd4ff", alive(k) * o);
    });
  },
  // View: light falls out through the open door.
  "gates-4": () => {
    const all = some(53, 7);
    return (pen, u, o) => {
      const seen = hump(u - 0.05, 0.3, 0.8, 1.7) * o;
      if (seen <= 0) return;
      all.forEach(({ a, b }, j) => {
        const turn = Math.PI - 0.22 + (j - 3) * 0.13 + 0.03 * Math.sin(u * 2 + a * 9),
          w = 0.018 + 0.03 * b,
          far = 62 + 18 * a,
          p = (r, v) => [60 + r * Math.cos(v), 60 + r * Math.sin(v)],
          fade = pen.createRadialGradient(60, 60, 34, 60, 60, far);
        fade.addColorStop(0, "#efe0ff");
        fade.addColorStop(1, "#a56bff00");
        inkOf(pen, poly([p(34, turn - w), p(far, turn - w * 2.6), p(far, turn + w * 2.6), p(34, turn + w)]), fade, 0.55 * seen);
      });
    };
  },
  // Death: every beat is seen.
  "gates-6": () => (pen, u, o) => [0.75, 1.0, 1.7, 1.95].forEach((at, j) => {
    const v = u - at;
    halo(pen, v, "#ff3a50", { from: 46, to: j % 2 ? 78 : 66, w: (j % 2 ? 4.5 : 2.6) * o, life: 0.75 });
    halo(pen, v - 0.07, "#2a0006", { from: 46, to: j % 2 ? 76 : 64, w: 2 * o, life: 0.7 });
  }),
  // Grade 1: filled to the brim and over it. Drops run off its foot.
  "grades-5": () => {
    const drops = [[56, 0.15], [63, 0.42], [59, 0.72], [66, 0.95]];
    return (pen, u, o) => drops.forEach(([x, at]) => {
      const v = u - at,
        hang = ss(0, 0.22, v),
        fall = Math.max(0, v - 0.24),
        y = Math.min(100, 80 + 2.5 * hang + 260 * fall * fall),
        land = fall - Math.sqrt(17.5 / 260);
      if (v > 0 && land < 0) {
        line(pen, [[x, y - 1.6 - 14 * fall], [x, y]], "#ff8a84", 2.6 * hang, o);
        glare(pen, x, y, 5, "#ff6a64", 0.6 * o);
      }
      const k = clamp(land / 0.6);
      if (k > 0) flatRing(pen, x, 100, mix(1, 17, outQ(k)), "#ff8a84", mix(1.6, 0.4, k), (1 - k) * o);
    });
  },
  // Tiger: thin scratches beside the claw marks, and a gleam down each.
  "threat-3": () => {
    const lines = [30, 47, 53, 70, 76, 92].map((x, j) => ({ x, at: 0.03 * j, long: 0.75 + 0.25 * ((j * 7) % 3) / 2 }));
    return (pen, u, o) => {
      for (const { x, at, long } of lines) {
        const k = outQ((u - at) / 0.22),
          curve = (n) => [x + 5 * Math.sin(Math.PI * n) - 5 * n, 60 - 34 * long + 68 * long * n];
        if (k > 0) line(pen, Array.from({ length: 9 }, (_, n) => curve((n / 8) * k)), "#ffc489", 0.7, 0.75 * (1 - ss(0.3, 1.1, u)) * o);
      }
      [41, 61, 83].forEach((x, j) => {
        const k = (u - 0.55 - j * 0.16) / 0.42;
        glare(pen, x + 4 * Math.sin(Math.PI * k), 28 + 62 * k, 10, "#fff4e2", alive(k) * o);
      });
    };
  },
  // Demon: something cold comes with it. Dark smoke sinks and spreads at its foot, and ash falls.
  "threat-4": () => {
    const smoke = some(61, 26),
      ash = some(62, 22);
    return (pen, u, o, shapes) => behind(pen, shapes, () => {
      for (const { at, a, b, c } of smoke) {
        const k = (u - at * 0.7) / 1.35,
          s = a < 0.5 ? -1 : 1;
        if (k > 0 && k < 1) glare(pen, 60 + s * (8 + 46 * b * outQ(k)), mix(72 + 10 * c, 104, outQ(k)), 11 + 19 * k, "#8c1226", 0.32 * alive(k) * o);
      }
      for (const { at, a, b, c } of ash) {
        const k = (u - at * 0.9) / 1.3;
        diamond(pen, 14 + 92 * a + 4 * Math.sin(u * 3 + c * 9), 14 + 30 * b + 52 * k, 0.8 + 0.5 * c, 0.8 + 0.5 * c, "#e08a92", 0.6 * alive(k) * o);
      }
    });
  },
  // B-Rank: the current jumps from rod to rod.
  "jutsu-4": () => {
    const arcs = some(71, 9).map(({ a, b }, j) => ({ at: 0.35 + j * 0.13, pts: jagged(700 + j, [30 + 60 * a, 33], [30 + 60 * b, 87], 0.35, 5) }));
    return (pen, u, o) => {
      for (const { at, pts } of arcs) {
        const v = u - at,
          p = v <= 0 ? 0 : ss(0, 0.025, v) * Math.exp(-v * 12) * o;
        line(pen, pts, "#a06bff", 2.6, 0.35 * p);
        line(pen, pts, "#f3eaff", 0.8, p);
      }
    };
  },
  // S-Rank: the seal is still turning round it, and the smoke lies low.
  "jutsu-6": () => {
    const marks = some(72, 20),
      smoke = puff(73, 12, 60, 100, { r: 9, spread: 40, life: 1.7 });
    return (pen, u, o) => {
      const seen = hump(u - 0.7, 0.4, 0.9, 1.9) * o;
      smoke(pen, u - 0.6, "#f2e6e6", 0.22 * o);
      if (seen > 0) marks.forEach(({ a, b, c }, j) => {
        const turn = (j / 20) * TAU + 0.5 * u,
          p = (r, v) => [60 + r * Math.cos(v), 60 + r * Math.sin(v)];
        line(pen, [p(44.5, turn), p(49.5, turn + 0.05 * (a - 0.5))], "#ff5a5a", 1.1, seen);
        line(pen, [p(45.5 + 3 * b, turn + (j % 3 ? 0 : -0.06)), p(45.5 + 3 * c, turn + 0.07)], "#ff5a5a", 0.9, seen);
      });
    };
  },
};

const NOTHING = () => {};
export const effectOf = (setId, rank) => (EFFECTS[`${setId}-${rank}`] ?? (() => NOTHING))();

// The same for every rank-up, whatever happens inside the ring. A light runs ahead of the ring as it fills, and when it
// closes, the ring flashes and lets go of one wave. full: 0 to 1, how far the old ring is; u: seconds since the new rank.
export function closeRing(pen, full, u, color) {
  const run = ss(-0.62, -0.42, u) * (1 - ss(-0.06, 0.08, u));
  if (run > 0) {
    const a = -Math.PI / 2 + full * TAU,
      [x, y] = [60 + 54 * Math.cos(a), 60 + 54 * Math.sin(a)];
    glare(pen, x, y, 11, color, 0.8 * run);
    glare(pen, x, y, 5, "#ffffff", run);
  }
  const flash = boom(u, 8);
  if (flash > 0.01) {
    for (const [w, o, tone] of [[9, 0.14, color], [5, 0.3, color], [2.4, 0.8, "#ffffff"]]) {
      pen.strokeStyle = tone;
      pen.globalAlpha = clamp(o * flash);
      pen.lineWidth = w;
      pen.beginPath();
      pen.arc(60, 60, 54, 0, TAU);
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }
  halo(pen, u, color, { from: 54, to: 74, w: 2.4, life: 0.7 });
}
