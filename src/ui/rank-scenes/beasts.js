// The five rank-ups of Tailed Beasts, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import { tailPath } from "../rank-emblem.js";
import {
  Part,
  TAU,
  about,
  boom,
  clamp,
  dice,
  disc,
  dot,
  dye,
  glare,
  halo,
  hump,
  inkOf,
  line,
  mix,
  mixHex,
  outQ,
  outline,
  poly,
  put,
  see,
  spring,
  ss,
  swell,
} from "../rank-kit.js";

// The new icon is posed as the old one, then the tails it does not have yet grow in.
const brood = (K) => {
  const g = K.neu,
    all = [...g.querySelectorAll('[data-m="tail"]')].map((n) => ({ n, a: +n.dataset.a, w: +n.dataset.w })).sort((p, q) => p.a - q.a),
    old = [...K.old.querySelectorAll('[data-m="tail"]')].map((n) => ({ a: +n.dataset.a, w: +n.dataset.w })).sort((p, q) => p.a - q.a),
    m = old.length,
    n = all.length,
    skip = (n - m) >> 1;
  all.forEach((x, j) => {
    const k = j - skip;
    x.j = j;
    x.old = old[k] ?? null;
    x.side0 = x.a < 0 ? -1 : 1;
    x.side = j < n / 2 ? -1 : 1;
    x.rank = k < 0 ? 0 : 1;
  });
  see(K.old, 0);
  const fresh = all.filter((x) => !x.old),
    ball = [...g.querySelectorAll('[data-m="core"]')].map((n) => new Part(n));
  return {
    all,
    fresh,
    ball,
    // k: 0 as the old rank, 1 as the new. grow(x): how far a new tail is out.
    pose({ k, grow = () => 1, amp = 0, sp = 3.1, t, lean = () => 0, wide = 1, len = 1 }) {
      return all.map((x) => {
        const g = grow(x),
          a = (x.old ? mix(x.old.a, x.a, k) : x.a) * wide + lean(x),
          w = (x.old ? mix(x.old.w, x.w, k) : x.w) * (0.3 + 0.7 * clamp(g)),
          d = tailPath(a, w, Math.max(0.015, g * len), (typeof amp === "function" ? amp(x) : amp) * ss(0, 0.5, t), t * sp - x.j * 0.75, x.side0);
        x.n.setAttribute("d", d);
        x.n.setAttribute("opacity", g > 0.02 ? 1 : 0);
        return { path: new Path2D(d), w: clamp(g * 1.2) };
      });
    },
  };
};
const calm = (t, end) => 1 - ss(end - 1.1, end - 0.05, t);
export default [
  // One to Three: sand. The tail slams down, the sand jumps, and two more tails rise out of it.
  (K) => {
    const T = brood(K),
      q = dice(5),
      SL = 0.72,
      gr = Array.from({ length: 240 }, () => ({
        x: q() - 0.5,
        v: q(),
        s: 0.35 + q() * 0.7,
        l: 0.7 + q() * 0.7,
        at: q(),
        c: ["#f5dfa6", "#d9b566", "#a8833c"][(q() * 3) | 0],
      })),
      AT = [1.15, 1.42],
      end = 3.9;
    return {
      hit: 1.25,
      end,
      step(t) {
        const { pen } = K,
          wind = ss(0, 0.45, t),
          slam = clamp((t - 0.45) / (SL - 0.45)) ** 2,
          back = ss(SL + 0.1, 1.4, t),
          u = t - SL,
          g = (x) => (x.old ? 1 : Math.max(0, spring(t - AT[x.side < 0 ? 0 : 1], 1.15, 0.55)));
        see(K.neu, 1);
        dye(K, K.neu, ss(1.1, 2, t));
        const sh = T.pose({
          k: ss(1.1, 1.8, t),
          t,
          sp: 3.2,
          amp: (x) => (0.1 + (x.old ? 0 : 0.25 * Math.exp(-(t - AT[0]) * 1.5))) * calm(t, end) * ss(0, 0.4, t),
          grow: g,
          lean: (x) => (x.old ? (-34 * wind + 130 * slam) * (1 - back) : 0),
        });
        if (u > 0) {
          K.jolt = 3.2 * Math.exp(-u * 10) * Math.cos(u * 30);
          for (const p of gr) {
            const v = u / p.l;
            if (v < 1) {
              const x = 60 + 24 * slam + p.x * (20 + 90 * outQ(v)),
                y = 92 - (26 + 34 * p.v) * 4 * v * (1 - v) * (0.3 + Math.exp(-((p.x * 2.2) ** 2)));
              dot(pen, x, y, p.s, p.c, 1 - v ** 3);
            }
          }
        }
        // sand streaming up round the new tails
        for (const p of gr) {
          const j = p.x < 0 ? 0 : 1,
            v = (t - AT[j] - p.at * 0.7 + 0.15) / 0.65;
          if (v > 0 && v < 1) {
            const s = j ? 1 : -1,
              a = v * 7 + p.v * TAU,
              r = (3 + 9 * v) * (1 + p.s);
            dot(pen, 60 + s * (5 + 30 * v) + Math.cos(a) * r, 88 - 46 * v + Math.sin(a) * r * 0.35, p.s * 0.9, p.c, Math.sin(v * Math.PI));
          }
        }
        const heap = hump(u, 0.25, 1.1, 2);
        if (heap > 0)
          for (let j = 0; j < gr.length; j += 2) {
            const p = gr[j];
            dot(pen, 60 + p.x * 56, 92 - (1 - (p.x * 2) ** 2) * 7 * p.v * heap, p.s, p.c, heap * 0.9);
          }
        return {
          shapes: sh,
          rise: 0.12,
          turb: 0.14,
          fade: 2.8,
          emit: 3.5 * hump(t - 1.1, 0.4, 1.2, 2.2),
          front: 0.18,
          at: [60, 82],
          lit: mixHex("#f0d9a0", "#7ff2df", ss(1.2, 2.1, t)),
          deep: mixHex("#a8833c", "#12a4a6", ss(1.2, 2.1, t)),
        };
      },
    };
  },
  // Three to Five: boiling. Bubbles gather at the core until it blows, and two tails leave on jets of steam.
  (K) => {
    const T = brood(K),
      q = dice(8),
      bub = Array.from({ length: 70 }, () => ({ a: q() * TAU, r: q() * 26, at: q() * 1.1, s: 1 + q() * 3.4, l: 0.35 + q() * 0.45 })),
      AT = [1.35, 1.35],
      end = 4;
    return {
      hit: 1.4,
      end,
      step(t) {
        const { pen } = K,
          boil = ss(0.1, 1.2, t),
          u = t - 1.35;
        see(K.neu, 1);
        dye(K, K.neu, ss(1.2, 2, t));
        const sh = T.pose({
          k: ss(1.3, 1.8, t),
          t: t + boil * t * 1.2,
          sp: 3.4,
          amp: (0.1 + 0.13 * boil * (u < 0 ? 1 : Math.exp(-u * 2))) * calm(t, end),
          grow: (x) => (x.old ? 1 : Math.max(0, spring(u, 1.4, 0.45))),
          len: 1 - 0.16 * boil * (u < 0 ? 1 : Math.exp(-u * 9)),
          wide: 1 - 0.18 * boil * (u < 0 ? 1 : Math.exp(-u * 9)),
        });
        T.ball.forEach((b) => b.set(about(60, 86, { s: 1 + (u < 0 ? 0.75 * boil + 0.12 * Math.sin(t * 37) * boil : 0.9 * Math.exp(-u * 5)) })));
        for (const b of bub) {
          const v = (t - b.at) / b.l;
          if (v <= 0 || v >= 1.12 || u > 0.25) continue;
          const x = 60 + Math.cos(b.a) * b.r,
            y = 84 + Math.sin(b.a) * b.r * 0.55 - 14 * v,
            r = b.s * Math.min(1, v * 1.4);
          if (v < 1) {
            pen.globalAlpha = 0.9;
            pen.strokeStyle = "#d6fff8";
            pen.lineWidth = 0.7;
            pen.stroke(disc(x, y, r));
            dot(pen, x, y, r, "#7ff2df", 0.22);
            dot(pen, x - r * 0.35, y - r * 0.35, r * 0.22, "#ffffff", 0.9);
          } else
            for (let j = 0; j < 5; j++) {
              const a = (j / 5) * TAU,
                r2 = r * (1 + (v - 1) * 8);
              line(
                pen,
                [
                  [x + r * Math.cos(a), y + r * Math.sin(a)],
                  [x + r2 * Math.cos(a), y + r2 * Math.sin(a)],
                ],
                "#e6fffb",
                0.6,
                1 - (v - 1) * 8,
              );
            }
        }
        if (u > 0) {
          for (const s of [-1, 0, 1])
            for (let j = 0; j < 16; j++) {
              const v = u * 1.25 - j * 0.045;
              if (v > 0 && v < 1) {
                const d = 20 + 92 * outQ(v),
                  a = s * 1.02 + Math.sin(j * 2.3) * 0.16 * v;
                glare(pen, 60 + Math.sin(a) * d * 0.85, 86 - Math.cos(a) * d * 0.8 - 12 * v, 4 + 17 * v, "#e8f4ff", 0.42 * (1 - v) * (1 - ss(0.9, 1.5, u)));
              }
            }
          glare(pen, 60, 86, 54, "#d8f0ff", swell(u, 5));
          K.jolt = 3 * Math.exp(-u * 9) * Math.cos(u * 34);
        }
        return {
          shapes: u < 0 ? [T.ball[0].glow(1)] : sh,
          at: [60, 84],
          rise: 0.4,
          turb: 0.2,
          radial: 0.8 * boom(u, 3),
          fade: 2.4,
          emit: u < 0 ? 5 * boil : 6 * (1 - ss(0.6, 1.7, u)),
          front: 0.2,
        };
      },
    };
  },
  // Five to Seven: wings. The tails beat like an insect's until they blur, and there are seven when they stop.
  (K) => {
    const T = brood(K),
      q = dice(15),
      end = 4.1,
      ST = 1.6,
      G = [...T.all].map((x) => x.n),
      copies = [1, 2, 3].map(() =>
        G.map((n) => {
          const c = n.cloneNode();
          n.before(c);
          c.removeAttribute("data-m");
          return c;
        }),
      ),
      sc = Array.from({ length: 90 }, () => ({ a: (q() - 0.5) * 3.4, r: 30 + q() * 56, at: q() * 1.3, l: 0.8 + q() * 0.9, s: 0.5 + q() * 1, h: q() }));
    K.fx.append();
    return {
      hit: ST,
      end,
      step(t) {
        const { pen } = K,
          on = ss(0.15, 0.8, t) * (1 - ss(ST, ST + 0.35, t)),
          k = ss(0.9, ST, t),
          lift = -9 * ss(0.4, 1.1, t) * (1 - ss(ST + 0.1, ST + 0.8, t)) + 1.5 * Math.sin(t * 9) * on;
        see(K.neu, 1);
        dye(K, K.neu, ss(1, 1.9, t));
        const gr = (x) => (x.old ? 1 : ss(1, ST, t) * (t > ST ? 1 : 1)),
          beatA = (ph) => (x) => x.side * (x.a === 0 ? 0 : 1) * 24 * on * Math.sin(t * 46 + ph + x.j * 0.25);
        const snap = t > ST ? Math.exp(-(t - ST) * 4) * Math.cos((t - ST) * 11) : 0;
        copies.forEach((c, n) => {
          T.pose({ k, t, amp: 0.05, grow: gr, lean: beatA((n + 1) * 1.55), len: 0.96 });
          c.forEach((e, j) => {
            e.setAttribute("d", G[j].getAttribute("d"));
            e.setAttribute("opacity", (T.all[j].old || k > 0.3 ? on * 0.34 : 0).toFixed(3));
          });
        });
        const sh = T.pose({ k, t, amp: (0.06 + 0.1 * ss(ST, ST + 0.6, t)) * calm(t, end), grow: gr, lean: beatA(0), wide: 1 + 0.22 * snap });
        if (on > 0.05)
          T.all.forEach((x) => {
            if (gr(x) > 0.02) x.n.setAttribute("opacity", (1 - 0.5 * on).toFixed(3));
          });
        put(K.neu, new DOMMatrix().translate(0, lift));
        if (t > ST + 0.4) copies.forEach((c) => c.forEach((e) => e.setAttribute("opacity", 0)));
        if (t > end - 0.1) copies.flat().forEach((e) => e.remove());
        for (const p of sc) {
          const v = (t - 0.5 - p.at) / p.l;
          if (v > 0 && v < 1) {
            const a = p.a + v * 0.5,
              r = p.r * (0.5 + 0.6 * outQ(v)),
              x = 60 + Math.sin(a) * r,
              y = 80 - Math.cos(a) * r * 0.8 + 26 * v * v;
            pen.save();
            pen.translate(x, y);
            pen.rotate(v * 5 + p.h * 6);
            pen.scale(1, Math.abs(Math.cos(v * 9 + p.h * 5)));
            inkOf(
              pen,
              poly([
                [0, -p.s * 1.6],
                [p.s, 0],
                [0, p.s * 1.6],
                [-p.s, 0],
              ]),
              p.h < 0.5 ? "#ffe08a" : "#9be8ff",
              Math.sin(v * Math.PI),
            );
            pen.restore();
          }
        }
        // the hum in the air
        for (let j = 0; j < 4; j++) {
          const v = (t * 2.2 + j * 0.25) % 1;
          for (const s of [-1, 1])
            line(
              pen,
              Array.from({ length: 11 }, (_, i) => {
                const a = s * (0.75 + i * 0.09),
                  r = 34 + 34 * v;
                return [60 + Math.sin(a) * r, 80 + lift - Math.cos(a) * r];
              }),
              "#c9efff",
              0.9,
              on * 0.6 * Math.sin(v * Math.PI),
            );
        }
        if (t > ST) {
          const v = t - ST;
          glare(pen, 60, 64, 56, "#ffc98a", 0.65 * swell(v, 4));
          halo(pen, v, "#ffd9a8", { from: 26, to: 66, w: 1.8 });
        }
        return {
          shapes: sh.map((s) => ({ ...s, m: new DOMMatrix().translate(0, lift) })),
          at: [60, 80],
          rise: 0.1,
          radial: 0.5 * on,
          turb: 0.1,
          fade: 3.2,
          emit: t < ST ? 2 * on : 5.5 * (1 - ss(0.5, 1.5, t - ST)),
          front: 0.18,
        };
      },
    };
  },
  // Seven to Nine: the cloak. It bubbles over the tails, they curl in, it roars, and nine come out burning.
  (K) => {
    const T = brood(K),
      q = dice(29),
      end = 4.8,
      R = 2,
      bl = Array.from({ length: 54 }, () => ({ f: q(), x: q() - 0.5, at: q() * 1.6, l: 0.4 + q() * 0.5, s: 1.6 + q() * 3.6 })),
      env = new Path2D("M60 24C73 32 90 46 92 66C93 84 80 96 60 96C40 96 27 84 28 66C30 46 47 32 60 24Z");
    return {
      hit: R,
      end,
      step(t) {
        const { pen } = K,
          cl = ss(0.2, 1.7, t),
          u = t - R,
          curl = ss(0.7, 1.8, t) * (u < 0 ? 1 : 0),
          b = u > 0 ? spring(u, 1.25, 0.42) : 0,
          cloak = cl * (u < 0 ? 1 : Math.exp(-u * 5));
        see(K.neu, 1);
        dye(K, K.neu, ss(0.6, 1.8, t));
        const sh = T.pose({
          k: ss(1.4, R, t),
          t: t * (1 + 0.6 * cl),
          sp: 3.2,
          amp: (0.1 + 0.16 * cl * (u < 0 ? 1 : Math.exp(-u * 0.9))) * calm(t, end),
          grow: (x) => (x.old ? 1 : u < 0 ? 0 : Math.max(0, spring(u - (x.side < 0 ? 0.03 : 0.12), 1.5, 0.45))),
          wide: u < 0 ? 1 - 0.62 * curl : mix(0.38, 1, Math.min(1.12, b)),
          len: u < 0 ? 1 - 0.42 * curl : mix(0.58, 1, b),
        });
        const shake = u < 0 ? Math.sin(t * 66) * 0.8 * curl : 0;
        if (cloak > 0.02) {
          pen.save();
          const m = about(60, 84, {
            sx: (0.55 + 0.45 * cl) * (1 + 0.03 * Math.sin(t * 21)) * (1 - 0.12 * curl) + (u > 0 ? u * 3 : 0),
            sy: (0.5 + 0.5 * cl) * (1 + 0.03 * Math.cos(t * 17)) * (1 - 0.16 * curl) + (u > 0 ? u * 3 : 0),
            dx: shake,
          });
          pen.transform(m.a, m.b, m.c, m.d, m.e, m.f);
          const g = pen.createRadialGradient(60, 66, 6, 60, 66, 44);
          g.addColorStop(0, "#ff5a1e22");
          g.addColorStop(0.7, "#ff3a1488");
          g.addColorStop(1, "#ffb26bdd");
          pen.globalAlpha = cloak * 0.8;
          pen.fillStyle = g;
          pen.fill(env);
          pen.strokeStyle = "#ffd2a0";
          pen.lineWidth = 0.8;
          pen.stroke(env);
          pen.restore();
          const e = (bl.e ??= outline("M60 24C73 32 90 46 92 66C93 84 80 96 60 96C40 96 27 84 28 66C30 46 47 32 60 24Z", 60));
          for (const p of bl) {
            const v = ((t - p.at) / p.l) % 1.4;
            if (t < p.at || v > 1) continue;
            const [x, y] = e[(p.f * 60) | 0],
              s = 0.55 + 0.45 * cl,
              xx = 60 + (x - 60) * s * (1 - 0.1 * curl),
              yy = 84 + (y - 84) * s * (1 - 0.12 * curl) - 5 * v,
              r = p.s * Math.sin(v * Math.PI) ** 0.6;
            dot(pen, xx, yy, r, "#ff4a1c", 0.75 * cloak);
            dot(pen, xx - r * 0.25, yy - r * 0.3, r * 0.45, "#ffc48a", 0.8 * cloak);
          }
        }
        // eyes open inside the cloak
        const ey = hump(t - 1.35, 0.1, 0.45, 0.62);
        for (const s of [-1, 1]) {
          line(
            pen,
            [
              [60 + s * 4, 60],
              [60 + s * 13, 55],
            ],
            "#fff0c0",
            2.4,
            ey,
          );
          glare(pen, 60 + s * 9, 57, 11, "#ffcf5a", ey);
        }
        if (u > 0) {
          for (let j = 0; j < 4; j++) {
            const v = (u - j * 0.13) / 0.75;
            if (v > 0 && v < 1) {
              pen.globalAlpha = 0.8 * (1 - v);
              pen.strokeStyle = j % 2 ? "#ff9a5c" : "#ffe2c4";
              pen.lineWidth = 3 * (1 - v) + 0.4;
              pen.stroke(disc(60, 66, 14 + 86 * outQ(v)));
            }
          }
          pen.globalAlpha = 1;
          glare(pen, 60, 70, 84, "#ff8a4a", swell(u, 4));
          K.jolt = u < 0.8 ? 4.2 * Math.exp(-u * 4) * Math.cos(u * 38) : 0;
        }
        T.ball.forEach((p) => p.set(about(60, 86, { s: 1 + 0.5 * cl * (u < 0 ? 1 : Math.exp(-u * 3)) })));
        K.sky = u < 0 ? mix(1, 0.3, cl) : mix(0.3, 1, ss(0, 0.6, u));
        return {
          shapes: u < 0 ? [{ path: env, m: about(60, 84, { s: 0.55 + 0.4 * cl }), w: cl * 0.55 }, ...sh] : sh,
          at: [60, 78],
          rise: 0.3,
          turb: 0.24,
          radial: u > 0 ? 1.4 * Math.exp(-u * 3) : -0.15 * curl,
          fade: 2.1,
          emit: u < 0 ? 4.5 * cl : 8 * (1 - ss(1, 2.1, u)),
          front: 0.24,
          lit: "#ff9a4a",
          deep: "#d6260f",
        };
      },
    };
  },
  // Nine to Ten: every tail is dragged into one black sphere. It shrinks to a point, and something worse comes out.
  (K) => {
    const O = [...K.old.querySelectorAll('[data-m="tail"]')].map((n, j) => ({ n, j, a: +n.dataset.a, w: +n.dataset.w })),
      oc = K.old.querySelector('[data-m="core"]'),
      N = [...K.neu.querySelectorAll('[data-m="tail"]')].map((n) => ({ n, a: +n.dataset.a, w: +n.dataset.w })).sort((p, q) => Math.abs(p.a) - Math.abs(q.a)),
      extra = [...K.neu.childNodes].filter((n) => /circle/i.test(n.tagName)).map((n) => new Part(n)),
      q = dice(44),
      end = 6,
      C = [60, 56],
      SW = 2.05,
      GO = 2.45,
      orb = Array.from({ length: 110 }, () => ({ a: q() * TAU, r: 34 + q() * 46, at: q() * 1.35, l: 0.45 + q() * 0.35, s: 1 + q() * 2, red: q() < 0.6 }));
    return {
      hit: GO + 0.1,
      end,
      step(t) {
        const { pen } = K,
          suck = ss(0.5, 1.75, t),
          u = t - GO;
        see(K.old, u < 0 ? 1 - ss(1.55, 1.85, t) : 0);
        O.forEach((x) => {
          const own = clamp(suck * 1.5 - (Math.abs(x.a) / 75) * 0.5);
          x.n.setAttribute(
            "d",
            tailPath(
              x.a * (1 - 0.8 * own),
              x.w * (1 - 0.45 * own),
              Math.max(0.02, 1 - 0.72 * own),
              (0.12 + 0.2 * own) * ss(0, 0.5, t),
              t * (3 + 5 * own) - x.j * 0.75,
            ),
          );
        });
        oc.setAttribute("opacity", 1 - suck);
        const grow = ss(0.35, 1.7, t),
          R = u < 0 ? mix(0, 19, grow) * (1 + 0.025 * Math.sin(t * 41)) * (1 - 0.93 * clamp((t - SW) / 0.24) ** 2) : 0;
        for (const p of orb) {
          const v = (t - 0.2 - p.at) / p.l;
          if (v > 0 && v < 1 && t < SW) {
            const at = (k) => {
              const r = p.r * (1 - k) ** 1.4 + 3,
                a = p.a + 2.2 * k * k;
              return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
            };
            const [x, y] = at(v);
            line(pen, [at(Math.max(0, v - 0.1)), [x, y]], p.red ? "#ff4a5c" : "#6ab4ff", p.s * 0.8, Math.sin(v * Math.PI));
            glare(pen, x, y, p.s * 3, p.red ? "#ff2340" : "#3f8cff", 0.9 * Math.sin(v * Math.PI));
          }
        }
        if (R > 0.2) {
          glare(pen, ...C, R * 2.4, "#a31cff", 0.55 * grow);
          glare(pen, ...C, R * 1.7, "#ff2340", 0.6 * grow);
          dot(pen, ...C, R, "#07030a", 1);
          pen.strokeStyle = "#ff5a78";
          pen.lineWidth = 0.9;
          pen.globalAlpha = 0.9;
          pen.stroke(disc(...C, R));
          pen.globalAlpha = 1;
          for (let j = 0; j < 4; j++) {
            const a = t * (5 + j) + j * 1.7;
            line(
              pen,
              Array.from({ length: 12 }, (_, i) => [C[0] + R * (1 + 0.1 * j) * Math.cos(a + i * 0.11), C[1] + R * (1 + 0.1 * j) * Math.sin(a + i * 0.11)]),
              j % 2 ? "#ff9ab0" : "#b98cff",
              0.8,
              0.8 * grow,
            );
          }
        }
        K.sky = u < 0 ? mix(1, 0.02, ss(0.4, 1.9, t)) : mix(0.02, 1, ss(0.2, 1.8, u));
        K.jolt = u < 0 ? Math.sin(t * 70) * 0.8 * ss(0.9, 1.8, t) * (1 - ss(SW, SW + 0.1, t)) : 4.5 * Math.exp(-u * 4.5) * Math.cos(u * 24);
        see(K.neu, u > 0 ? 1 : 0);
        let sh = [];
        if (u > 0) {
          glare(pen, 60, 70, 110, "#ff2340", swell(u, 3.2));
          dot(pen, 60, 64, 50 * swell(u, 7), "#ffd9d0", 1);
          for (let j = 0; j < 3; j++) {
            const v = (u - j * 0.16) / 1.1;
            if (v > 0 && v < 1) {
              pen.globalAlpha = 1 - v;
              pen.strokeStyle = j === 1 ? "#150208" : "#ff3b50";
              pen.lineWidth = (j === 1 ? 6 : 2.6) * (1 - v);
              pen.beginPath();
              pen.ellipse(60, 72, 16 + 100 * outQ(v), (16 + 100 * outQ(v)) * 0.42, 0, 0, TAU);
              pen.stroke();
              pen.globalAlpha = 1;
            }
          }
          sh = N.map((x, j) => {
            const g = Math.max(0, 1 - (1 - clamp((u - 0.12 - j * 0.085) / 1.25)) ** 3),
              d = tailPath(x.a * mix(0.45, 1, g), x.w * (0.4 + 0.6 * g), Math.max(0.015, g), (0.3 - 0.18 * g) * calm(t, end), t * 2.3 - j * 0.8);
            x.n.setAttribute("d", d);
            x.n.setAttribute("opacity", g > 0.01 ? 1 : 0);
            return { path: new Path2D(d), w: g };
          });
          extra.forEach((p, j) => {
            const k = Math.max(0, spring(u - 0.1 - j * 0.12, 1.1, 0.6));
            p.set(
              j ? about(60, 86, { s: Math.max(0.001, k) * (1 + 0.5 * Math.exp(-Math.max(0, u - 1.7) * 4) * (u > 1.7 ? 1 : 0)) }) : new DOMMatrix(),
              j ? 1 : ss(0.6, 1.8, u),
            );
          });
          const e = u - 1.7;
          if (e > 0) {
            glare(pen, 60, 86, 30, "#ff5a5a", 0.9 * swell(e, 3));
            for (let j = 0; j < 3; j++) {
              const v = (e - j * 0.18) / 0.9;
              if (v > 0 && v < 1) {
                pen.globalAlpha = 0.8 * (1 - v);
                pen.strokeStyle = "#ff8a96";
                pen.lineWidth = 1.1;
                pen.stroke(disc(60, 86, 6 + 34 * outQ(v)));
                pen.globalAlpha = 1;
              }
            }
          }
        }
        return {
          shapes: u > 0 ? sh : [],
          at: [60, 78],
          rise: 0.26,
          turb: 0.26,
          radial: 1.4 * boom(u, 2.6),
          fade: 1.9,
          emit: u > 0 ? 7 * (1 - ss(1.4, 2.6, u)) : 0,
          front: 0.14,
          lit: "#ff3b50",
          deep: "#7a0016",
        };
      },
    };
  },
];
