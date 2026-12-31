// The five rank-ups of Stars, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import {
  NONE,
  Part,
  TAU,
  about,
  boom,
  clamp,
  dice,
  disc,
  dot,
  facets,
  flat,
  glare,
  halo,
  hues,
  hump,
  io,
  line,
  lit,
  mix,
  outQ,
  put,
  see,
  spring,
  ss,
  swell,
} from "../rank-kit.js";

export default [
  // Spark to Flame: an ember falls, nearly dies, and catches.
  (K) => {
    const [a, , l, d] = hues(K),
      f = flat(K.neu);
    return {
      hit: 1.35,
      end: 3.5,
      step(t) {
        const { pen } = K,
          fall = clamp(t / 0.7),
          y = mix(60, 86, fall * fall),
          x = 60 + Math.sin(t * 5) * 5 * (1 - fall),
          dying = ss(0.3, 1, t),
          blink = t < 1.2 ? 1 - 0.86 * dying * (1 - 0.75 * Math.exp(-((t - 1.02) ** 2) * 260)) : 0;
        put(K.old, about(60, 60, { dx: x - 60, dy: y - 60, s: mix(1, 0.45, fall), r: t * 90 }), blink);
        glare(pen, x, y, 16, "#ff9a5c", blink * 0.6);
        K.sky = mix(1, 0.12, dying) * (t < 1.22 ? 1 : 0) + (t >= 1.22 ? mix(0.12, 1, ss(1.22, 1.8, t)) : 0);
        const u = t - 1.22,
          g = u <= 0 ? 0 : mix(outQ(u / 0.9), spring(u, 1.5, 0.36), 0.5),
          calm = 1 - ss(1.2, 2.1, u),
          sk = calm * (Math.sin(t * 17) * 5 + Math.sin(t * 29) * 2.5);
        put(
          K.neu,
          new DOMMatrix()
            .translate(60, 91)
            .skewX(-sk)
            .scale(Math.max(0.001, Math.min(1.1, g * 1.15 - 0.15 * ss(0.5, 1.4, u))), Math.max(0.001, g * (1 + 0.06 * calm * Math.sin(t * 23))))
            .translate(-60, -91),
          u > 0 ? 1 : 0,
        );
        return {
          shapes: lit(f, about(60, 91, { s: Math.max(0.01, g) }), u > 0 ? 1 : 0),
          at: [60, 80],
          rise: 0.3,
          turb: 0.2,
          fade: 2.7,
          emit: 6 * hump(u, 0.2, 1.1, 2.1),
          front: 0.35,
        };
      },
    };
  },
  // Flame to Star: gravity packs the fire into a ball, and it ignites one ray at a time.
  (K) => {
    const [, , l, d] = hues(K),
      q = dice(3),
      dust = Array.from({ length: 150 }, () => ({ a: q() * TAU, r: 30 + q() * 46, at: q() * 0.75, s: 0.4 + q() * 0.8, h: q() })),
      R = 33;
    return {
      hit: 1.45,
      end: 3.4,
      step(t) {
        const { pen } = K,
          k = io(t / 1.05),
          pop = t - 1.3;
        put(K.old, about(60, 68, { sx: mix(1, 0.1, k), sy: mix(1, 0.06, k), dy: -8 * k, r: k * 160 }), 1 - ss(0.75, 1, k));
        for (const p of dust) {
          const v = (t - p.at) / 0.62;
          if (v <= 0 || v >= 1) continue;
          const r = p.r * (1 - v) ** 1.6 + 2,
            a = p.a + v * v * 7,
            b = a - 0.16;
          line(
            pen,
            [
              [60 + r * 1.05 * Math.cos(b), 60 + r * 1.05 * Math.sin(b) * 0.55],
              [60 + r * Math.cos(a), 60 + r * Math.sin(a) * 0.55],
            ],
            p.h < 0.5 ? "#ffa347" : "#ffe08a",
            p.s,
            Math.sin(v * Math.PI),
          );
        }
        const ball = t < 1.3 ? mix(0, 9, ss(0.5, 1.1, t)) * (1 - 0.55 * ss(1.1, 1.3, t)) : 0;
        glare(pen, 60, 60, ball * 3.4, "#ffb84d", 0.9);
        dot(pen, 60, 60, ball * 0.7, "#fff6da", ball > 0 ? 1 : 0);
        if (pop > 0 && t < 3.1) {
          const tips = Array.from({ length: 5 }, (_, j) => R * Math.max(0, spring(pop - j * 0.13, 1.7, 0.5)));
          facets(pen, tips, 13.5 * Math.min(1, outQ(pop / 0.4)), (1 - outQ(pop / 1.4)) * -1.3, l, d, 1 - ss(2.8, 3.1, t));
          dot(pen, 60, 60, 15 * swell(pop, 3.4), "#fffbe8", 1);
        }
        see(K.neu, t >= 2.75 ? 1 : 0);
        glare(pen, 60, 60, 52, "#ffe08a", 0.8 * boom(pop, 3.4));
        halo(pen, pop - 0.62, "#ffe08a", { from: 20, to: 52, w: 1.4 });
        return NONE;
      },
    };
  },
  // Star to Nova: a companion spirals in, feeding it, until they touch.
  (K) => {
    const [l0, d0, l, d] = hues(K),
      MEET = 1.6;
    return {
      hit: MEET,
      end: 3.7,
      step(t) {
        const { pen } = K;
        see(K.old, 0);
        const k = clamp(t / MEET),
          r = mix(62, 8, k ** 1.7),
          at = (v) => {
            const q = clamp(v / MEET);
            return [60 + mix(62, 8, q ** 1.7) * Math.cos(-2.2 + q * q * 13), 60 + mix(62, 8, q ** 1.7) * 0.62 * Math.sin(-2.2 + q * q * 13)];
          };
        if (t < MEET) {
          const pull = ss(0.5, MEET, t),
            [x, y] = at(t),
            a = Math.atan2(y - 60, x - 60);
          for (let j = 0; j < 16; j++) {
            const v = t - j * 0.018;
            if (v > 0) line(pen, [at(v), at(Math.max(0, v - 0.018))], "#7ff2df", 3.2 * (1 - j / 16), 0.55 * (1 - j / 16));
          }
          // the bridge of matter
          for (let j = 0; j < 26; j++) {
            const v = (j / 26 + t * 1.4) % 1,
              w = pull * Math.sin(v * Math.PI);
            dot(
              pen,
              mix(x, 60, v) + Math.sin(v * 6 + a) * 5 * (1 - v),
              mix(y, 60, v) + Math.cos(v * 6 + a) * 5 * (1 - v),
              1.5 * (1 - v) + 0.4,
              "#d8fff6",
              w * 0.9,
            );
          }
          pen.save();
          pen.translate(60, 60);
          pen.rotate(a);
          pen.scale(1 + 0.12 * pull, 1 - 0.08 * pull);
          pen.rotate(-a);
          pen.translate(-60, -60);
          facets(pen, Array(5).fill(33 * (1 - 0.3 * pull)), 13.5, -t * t * 0.9, l0, d0);
          pen.restore();
          dot(pen, 60, 60, 14 * pull, "#fff7d8", pull * 0.8);
          glare(pen, x, y, 12, "#7ff2df", 0.9);
          dot(pen, x, y, 4.2, "#eafffb", 1);
        } else {
          const u = t - MEET,
            tips = Array.from(
              { length: 8 },
              (_, j) => (j % 2 ? 21 : 36) * Math.max(0, spring(u - (j % 2 ? 0.26 : 0.04), 1.9, 0.45)) * (1 + 0.5 * Math.exp(-u * 4) * (j % 2 ? 0 : 1)),
            );
          if (t < 3.35) facets(pen, tips, 10, (outQ(u / 1.3) * Math.PI) / 2 - Math.PI / 2, l, d, 1 - ss(3.05, 3.35, t));
          see(K.neu, t >= 3 ? 1 : 0);
          dot(pen, 60, 60, 20 * swell(u, 3), "#ffffff", 1);
          glare(pen, 60, 60, 72, "#7ff2df", 0.95 * swell(u, 3));
          pen.save();
          pen.translate(60, 60);
          pen.scale(1, 0.32);
          pen.translate(-60, -60);
          halo(pen, u, "#7ff2df", { from: 14, to: 104, w: 4, life: 1.1 });
          pen.restore();
          halo(pen, u - 0.05, "#ffffff", { from: 14, to: 70, w: 1.6, life: 0.7 });
        }
        return NONE;
      },
    };
  },
  // Nova to Supernova: it swells into a giant, falls in on itself, goes silent, and tears open.
  (K) => {
    const [l0, d0, l, d] = hues(K),
      q = dice(8),
      FALL = 1.15,
      BANG = 1.62,
      rays = Array.from({ length: 90 }, () => ({
        a: q() * TAU,
        v: 26 + q() * 62,
        l: 0.7 + q() * 1.1,
        s: 0.5 + q() * 1.3,
        c: ["#ff86dc", "#ffb347", "#9a6bff", "#ffffff"][(q() * 4) | 0],
      }));
    return {
      hit: BANG + 0.05,
      end: 4.4,
      step(t) {
        const { pen } = K,
          sw = io(t / 1.05),
          fall = clamp((t - FALL) / 0.16),
          r = mix(9, 47, sw) * (1 + 0.02 * Math.sin(t * 34) * ss(0.7, 1.1, t)) * (1 - fall ** 2 * 0.97);
        see(K.old, 0);
        if (t < BANG) {
          if (sw < 0.75)
            facets(
              pen,
              Array.from({ length: 8 }, (_, j) => (j % 2 ? 21 : 36)),
              10,
              t * 0.7,
              l0,
              d0,
              1 - ss(0.3, 0.75, sw),
            );
          if (t < FALL + 0.16) {
            const g = pen.createRadialGradient(60 - r * 0.25, 60 - r * 0.25, r * 0.1, 60, 60, r);
            g.addColorStop(0, "#ffe3b0");
            g.addColorStop(0.5, "#ff8a3c");
            g.addColorStop(1, "#a81e2e");
            pen.globalAlpha = ss(0.05, 0.4, sw);
            pen.fillStyle = g;
            pen.fill(disc(60, 60, r));
            pen.globalAlpha = 1;
            glare(pen, 60, 60, r * 1.7, "#ff6a3c", 0.4 * sw);
          } else {
            dot(pen, 60, 60, 1.3, "#ffffff", 1);
          }
          K.sky = t < FALL ? 1 : mix(1, 0.04, clamp((t - FALL) / 0.2));
        } else {
          const u = t - BANG;
          K.jolt = 4 * Math.exp(-u * 6) * Math.cos(u * 22);
          glare(pen, 60, 60, 110, "#ffd9f4", 1 * swell(u, 3.6));
          dot(pen, 60, 60, 56 * swell(u, 8), "#ffffff", 1);
          for (const p of rays) {
            const v = u / p.l;
            if (v < 1) {
              const e = outQ(v),
                a = p.v * e + 6,
                b = p.v * Math.max(0, e - 0.16) + 6;
              line(
                pen,
                [
                  [60 + b * Math.cos(p.a), 60 + b * Math.sin(p.a)],
                  [60 + a * Math.cos(p.a), 60 + a * Math.sin(p.a)],
                ],
                p.c,
                p.s,
                1 - v,
              );
            }
          }
          // the shell it throws off, uneven like the real ones
          const e = outQ(u / 2.2);
          if (e < 0.99) {
            for (const [c, w, o] of [
              ["#ff86dc", 5, 0.22],
              ["#ffd0f2", 1.3, 0.8],
            ])
              line(
                pen,
                Array.from({ length: 73 }, (_, j) => {
                  const a = (j / 72) * TAU,
                    z = mix(18, 82, e) * (1 + 0.05 * Math.sin(a * 7 + 2) + 0.035 * Math.sin(a * 13));
                  return [60 + z * Math.cos(a), 60 + z * Math.sin(a)];
                }),
                c,
                w,
                o * (1 - e) * 1.6,
              );
          }
          const R = [38, 24, 31, 24];
          if (t < 4)
            facets(
              pen,
              Array.from({ length: 16 }, (_, j) => R[j % 4] * Math.max(0, spring(u - 0.05 - (j % 4) * 0.07, 1.5, 0.42))),
              16 * Math.min(1, outQ(u / 0.3)),
              (1 - outQ(u / 1.8)) * 0.8,
              l,
              d,
              1 - ss(3.65, 4, t),
            );
          see(K.neu, t >= 3.6 ? 1 : 0);
        }
        return {
          shapes: [{ path: disc(60, 60, 20), w: t > BANG ? 1 : 0 }],
          rise: 0,
          turb: 0.22,
          radial: 0.9 * Math.exp(-Math.max(0, t - BANG) * 1.6),
          fade: 2.6,
          emit: t > BANG ? 6 * Math.exp(-(t - BANG) * 2.2) : 0,
          front: 0.2,
        };
      },
    };
  },
  // Supernova to Black Hole: the star falls into itself, the sky bends round what is left, and a disk of fire winds up.
  (K) => {
    const [l0, d0, l, d] = hues(K),
      q = dice(12),
      pick = (m) => K.neu.querySelector(`[data-m="${m}"]`),
      halo2 = new Part(pick("halo")),
      dark = new Part(pick("void")),
      ring = new Part(pick("ring")),
      disks = [...K.neu.querySelectorAll('[data-m="disk"]')].map((n) => new Part(n)),
      disk = disks[1],
      far = Array.from({ length: 110 }, () => ({ a: q() * TAU, r: 4 + q() * 96, s: 0.35 + q() * 0.75, f: q() * 9 })),
      T = (-15 * TAU) / 360,
      ct = Math.cos(T),
      sn = Math.sin(T),
      dust = Array.from({ length: 150 }, () => ({
        a: q() * TAU,
        r: 44 + q() * 46,
        at: 1.35 + q() * 1.5,
        l: 1 + q() * 0.7,
        s: 0.5 + q() * 1.1,
        e: 0.24 + q() * 0.05,
        c: ["#fff0d2", "#ffc27a", "#ff8a3c"][(q() * 3) | 0],
      })),
      shed = Array.from({ length: 46 }, () => ({ a: q() * TAU, at: 0.15 + q() * 0.75, r: 22 + q() * 18, l: 0.5 + q() * 0.3, s: 0.6 + q() }));
    return {
      hit: 1.75,
      end: 5.2,
      step(t) {
        const { pen } = K,
          f = ss(0.15, 1.15, t),
          grow = io((t - 1.2) / 1.1),
          big = mix(0, 20.5, grow),
          lens = 20 * ss(0.7, 2, t) * (1 - 0.55 * ss(3.4, 4.7, t)),
          night = ss(0.35, 1.1, t) * (1 - ss(3.7, 4.7, t));
        see(K.old, 0);
        see(K.neu, 1);
        K.sky = mix(1, 0.12, ss(0.3, 1.2, t)) + 0.88 * ss(2.2, 3.6, t);
        // the sky behind it: every star is pushed outward by the bending of its light
        if (night > 0)
          for (const p of far) {
            const r = (p.r + Math.sqrt(p.r * p.r + 4 * lens * lens)) / 2,
              g = r / p.r,
              a = p.a + t * 0.05,
              x = 60 + r * Math.cos(a),
              y = 60 + r * Math.sin(a),
              w = Math.min(5, (g - 1) * 1.1),
              o = night * (0.5 + 0.35 * Math.sin(t * 2.4 + p.f)) * ss(0, 3, r - big);
            if (w > 0.35)
              line(
                pen,
                Array.from({ length: 5 }, (_, j) => {
                  const b = a + (((j - 2) * w) / r) * 0.5;
                  return [60 + r * Math.cos(b), 60 + r * Math.sin(b)];
                }),
                "#ffffff",
                p.s * 1.3,
                o,
              );
            else dot(pen, x, y, p.s * 0.75, "#ffffff", o);
          }
        // the star folds in
        if (t < 1.25) {
          const c = [38, 24, 31, 24],
            k = f * f;
          facets(
            pen,
            Array.from({ length: 16 }, (_, j) => c[j % 4] * mix(1, 0.02, clamp(k * 1.25 - (j % 4) * 0.06))),
            mix(16, 0.4, k),
            -3.4 * k * f,
            l0,
            d0,
            1 - ss(1.1, 1.25, t),
          );
          glare(pen, 60, 60, mix(6, 26, hump(t - 0.3, 0.5, 0.75, 0.95)), "#ff86dc", 0.8 * hump(t - 0.2, 0.5, 0.8, 1.05));
        }
        for (const p of shed) {
          const v = (t - p.at) / p.l;
          if (v > 0 && v < 1) {
            const at = (u) => {
              const r = p.r * (1 - u) ** 1.5,
                a = p.a + 3 * u * u;
              return [60 + r * Math.cos(a), 60 + r * Math.sin(a)];
            };
            line(pen, [at(Math.max(0, v - 0.12)), at(Math.max(0, v - 0.06)), at(v)], "#ffb3ea", p.s * (1 - 0.5 * v), Math.sin(v * Math.PI));
          }
        }
        const point = hump(t - 1, 0.18, 0.22, 0.5);
        glare(pen, 60, 60, 20 * point, "#ffffff", point);
        dot(pen, 60, 60, 1.5 * point, "#ffffff", 1);
        // what falls in is stretched along its orbit; behind the hole it is hidden
        for (const p of dust) {
          const v = (t - p.at) / p.l;
          if (v <= 0 || v >= 1) continue;
          const at = (u) => {
              const r = mix(p.r, 23, u ** 0.8),
                a = p.a + 9 * u ** 1.7 + u * 2.2,
                x = r * Math.cos(a),
                y = r * Math.sin(a) * p.e;
              return [60 + x * ct - y * sn, 60 + x * sn + y * ct, Math.sin(a) < 0 && Math.hypot(x, y) < big + 1];
            },
            b = at(v);
          if (b[2]) continue;
          line(pen, [at(Math.max(0, v - 0.07)), at(Math.max(0, v - 0.035)), b], p.c, p.s, 0.95 * Math.sin(v * Math.PI));
        }
        dark.set(about(60, 60, { s: Math.max(0.001, big / 20.5) }), 1);
        ring.set(about(60, 60, { s: Math.max(0.001, big / 20.5) }), ss(1.45, 1.9, t));
        const h = io((t - 1.7) / 1.3),
          w = io((t - 1.85) / 1.5);
        halo2.set(about(60, 60, { s: mix(0.72, 1, h), r: -70 * (1 - h) }), h);
        disks.forEach((p) =>
          p.set(
            about(60, 60, { r: -15 })
              .multiply(about(60, 60, { sx: Math.max(0.001, w), sy: Math.max(0.001, mix(0.3, 1, w)) }))
              .multiply(about(60, 60, { r: 15 })),
            ss(1.85, 2.4, t),
          ),
        );
        // a glint runs along the disk once
        const z = (t - 3.05) / 0.95;
        if (z > 0 && z < 1) {
          const a = Math.PI * (1 - z),
            x = 36 * Math.cos(a),
            y = 6 * Math.sin(a);
          glare(pen, 60 + x * ct - y * sn, 60 + x * sn + y * ct, 17, "#fff0d2", 0.9 * Math.sin(z * Math.PI));
        }
        const on = ss(1.8, 2.6, t);
        return {
          shapes: [halo2.glow(0.55 * on), disk.glow(on)],
          swirl: 1.5 * ss(1.5, 2.4, t) * (1 - ss(3.4, 4.6, t)),
          radial: -0.12 * on,
          rise: 0.02,
          turb: 0.05,
          fade: 2.6,
          emit: 4.6 * on * (1 - ss(3, 4.1, t)),
          front: 0.22,
        };
      },
    };
  },
];
