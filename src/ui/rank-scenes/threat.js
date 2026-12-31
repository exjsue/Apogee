// The five rank-ups of Threat Level, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import {
  NONE,
  Part,
  TAU,
  about,
  clamp,
  dOf,
  dice,
  dot,
  el,
  facets,
  flat,
  glare,
  hue2,
  hump,
  inkOf,
  io,
  line,
  melt,
  mix,
  outQ,
  paint,
  put,
  see,
  shapeOf,
  slice,
  sparks,
  spots,
  spring,
  ss,
  subs,
  tinted,
  uid,
} from "../rank-kit.js";

export default [
  // Human to Wolf: the moon comes up, the figure turns to shadow, and something in it opens its eyes.
  (K) => {
    const f = flat(K.old),
      n = tinted(K.neu, K.set.hue[K.i]);
    return {
      hit: 1.62,
      end: 3.5,
      step(t) {
        const { pen } = K,
          m = io(t / 0.9),
          dark = ss(0.35, 0.9, t),
          u = t - 1.55,
          lune = 1 - ss(2.2, 3, t);
        K.sky = mix(1, 0.3, m * (u < 0 ? 1 : 1 - ss(0, 0.7, u)));
        const y = mix(152, 56, m);
        glare(pen, 60, y, 74, "#cfe2ff", 0.45 * m * lune);
        pen.save();
        pen.beginPath();
        pen.arc(60, 60, 51, 0, TAU);
        pen.clip();
        dot(pen, 60, y, 37, "#e9f1ff", lune);
        for (const [x, z, r] of [
          [-14, -10, 6],
          [12, -17, 4],
          [16, 9, 7],
          [-8, 15, 4.5],
        ])
          dot(pen, 60 + x, y + z, r, "#c3d3ec", 0.7 * lune);
        pen.restore();
        const hunch = ss(0.8, 1.4, t),
          mm = about(60, 90, { sx: 1 + 0.13 * hunch, sy: 1 - 0.14 * hunch });
        see(K.old, 1 - dark);
        if (u < 0) {
          see(K.old, 0);
          paint(pen, f, mm, "#a9bccf", 1 - dark);
          paint(pen, f, mm, "#080b14", dark);
        } else if (u < 0.12) paint(pen, f, mm, "#080b14", 1 - ss(0.03, 0.12, u));
        const e = ss(1.05, 1.2, t);
        if (e > 0 && u < 0.05)
          for (const s of [-1, 1]) {
            pen.save();
            pen.translate(60 + s * 6, mix(44, 50, hunch));
            pen.rotate(s * -0.35 * -1);
            pen.scale(1, 0.42 * e * (Math.abs(t - 1.36) < 0.04 ? 0.1 : 1));
            glare(pen, 0, 0, 8, "#62cdff", 0.9);
            dot(pen, 0, 0, 2.6, "#dff4ff", 1);
            pen.restore();
          }
        const k = u < 0 ? 0 : u < 0.2 ? mix(0.5, 1.2, ss(0, 0.2, u)) : mix(1.2, 1, io((u - 0.2) / 0.45)),
          q = about(60, 62, { s: Math.max(0.01, k) });
        put(K.neu, q, u >= 0 ? 1 : 0);
        if (u >= 0) {
          if (lune > 0) hue2(pen, n, q, 1);
          paint(pen, n, q, "#080b14", 1 - ss(0.05, 0.5, u));
          for (const s of [-1, 1]) glare(pen, 60 + s * 9 * k, 62, 9, "#9fe0ff", 1 - ss(0.2, 0.8, u));
          K.jolt = 2.5 * Math.exp(-u * 8);
        }
        return NONE;
      },
    };
  },
  // Wolf to Tiger: three claws go through it.
  (K) => {
    const parts = [...K.neu.childNodes].map((n) => {
      const id = "rip" + uid(),
        c = el("clipPath", { id }),
        r = el("rect", { x: 0, y: 0, width: 120, height: 0 });
      c.append(r);
      n.before(c);
      const g = el("g", { "clip-path": `url(#${id})` });
      n.before(g);
      g.append(n);
      return { r, shape: shapeOf(n) };
    });
    const X = [39, 62, 86],
      P = [
        [
          [-40, -20],
          [42, -20],
          [43, 60],
          [28, 140],
          [-40, 140],
        ],
        [
          [42, -20],
          [66, -20],
          [67, 60],
          [48, 140],
          [28, 140],
          [43, 60],
        ],
        [
          [66, -20],
          [90, -20],
          [89, 60],
          [72, 140],
          [48, 140],
          [67, 60],
        ],
        [
          [90, -20],
          [160, -20],
          [160, 140],
          [72, 140],
          [89, 60],
        ],
      ],
      o = slice(K, K.old, P),
      hit = (j) => 0.5 + j * 0.17,
      chips = X.map((x, j) => sparks(40 + j, 16, x - 3, 64, { speed: 75, up: 0.8 }));
    return {
      hit: 0.92,
      end: 3,
      step(t) {
        const { pen } = K;
        see(K.old, t < 0.5 ? 1 : 0);
        put(K.old, about(60, 94, { sy: 1 - 0.05 * hump(t, 0.2, 0.3, 0.5) }), t < 0.5 ? 1 : 0);
        const fall = ss(0.92, 1.6, t);
        o.forEach((g, j) => {
          const torn = [0, 1, 2].reduce((s, k) => s + (j <= k ? -1 : 1) * 2.2 * outQ((t - hit(k)) / 0.12), 0);
          put(
            g,
            new DOMMatrix().translate(torn * (1 + 1.6 * fall), 46 * fall ** 2).multiply(about(60, 60, { r: (j - 1.5) * 9 * fall })),
            t >= 0.5 ? 1 - ss(0.35, 1, fall) : 0,
          );
        });
        parts.forEach(({ r, shape }, j) => {
          const u = t - hit(j),
            k = clamp(u / 0.11);
          r.setAttribute("height", (20 + 80 * k).toFixed(1));
          if (u < 0) r.setAttribute("height", 0);
          if (u >= 0) {
            inkOf(pen, shape.path, "#fff3e0", u < 0.11 ? 0 : Math.exp(-(u - 0.11) * 5));
            chips[j](pen, u, "#ffc07a");
            const y = 24 + 72 * k;
            if (k < 1) glare(pen, X[j], y, 14, "#ffffff", 1);
          }
        });
        K.jolt = [0, 1, 2].reduce((s, j) => s + (t > hit(j) ? 2.6 * Math.exp(-(t - hit(j)) * 13) : 0), 0);
        see(K.neu, 1);
        return {
          shapes: parts.map(({ shape }, j) => ({ ...shape, w: t > hit(j) + 0.1 ? 1 : 0 })),
          rise: 0.12,
          turb: 0.12,
          fade: 3.6,
          emit: 4 * hump(t - 0.6, 0.1, 0.6, 1.6),
          front: 0.2,
        };
      },
    };
  },
  // Tiger to Demon: the claw marks heat up, bend, and become horns and a face.
  (K) => {
    const c = [...K.old.childNodes].map((n) => n.getAttribute("d")),
      [L, R] = [...K.neu.childNodes].map((n) => subs(n.getAttribute("d"))),
      face = "M60 57L44 72L60 94L76 72Z",
      m = [melt(c[0], L[0]), melt(c[1], face), melt(c[2], R[0])],
      n = flat(K.neu),
      C = ["#ffa347", "#e85a12", "#ffa347"];
    return {
      hit: 1.55,
      end: 3.6,
      step(t) {
        const { pen } = K,
          heat = ss(0.1, 0.8, t),
          k = io((t - 0.65) / 0.85),
          cool = ss(1.6, 2.5, t),
          q = about(60, 60, { s: 1 + 0.04 * Math.sin(t * 40) * heat * (1 - k) * 0.4 });
        see(K.old, 0);
        see(K.neu, ss(1.5, 1.6, t));
        m.forEach((f, j) => {
          const p = f(k);
          if (t < 1.62) {
            inkOf(pen, p, C[j], 1);
            inkOf(pen, p, "#ff3a1c", heat * 0.8);
          }
          inkOf(pen, p, "#fff0c8", (t < 0.65 ? heat * 0.5 : 0.5 + 0.4 * Math.sin(k * Math.PI)) * (1 - cool) * (1 - ss(1.6, 2, t)));
        });
        const eyes = t - 1.95;
        if (eyes > 0)
          for (const s of [-1, 1]) {
            const o = hump(eyes, 0.08, 0.7, 1.3);
            line(
              pen,
              [
                [60 + s * 4, 74],
                [60 + s * 10, 70],
              ],
              "#fff2c0",
              1.8,
              o,
            );
            glare(pen, 60 + s * 7, 72, 9, "#ff4a2a", o);
          }
        K.sky = mix(1, 0.35, ss(0.3, 1.2, t) * (1 - ss(1.6, 2.3, t)));
        return {
          shapes: m.map((f) => ({ path: f(k), w: 1 })),
          rise: mix(0.2, 0.34, k),
          turb: 0.2,
          fade: 2.9,
          emit: 5.5 * hump(t, 0.8, 1.9, 2.9),
          front: 0.3,
          lit: "#ff8a4a",
          deep: "#b3121c",
        };
      },
    };
  },
  // Demon to Dragon: green fire swallows it. Wings open inside the fire, beat twice, and blow it out.
  (K) => {
    const nodes = [...K.neu.childNodes],
      side = nodes.map((n, j) => {
        const [w, b] = subs(n.getAttribute("d")),
          wing = n.cloneNode(),
          body = n;
        wing.setAttribute("d", w);
        body.setAttribute("d", b);
        n.before(wing);
        return { wing: new Part(wing), body: new Part(body), s: j ? 1 : -1 };
      }),
      old = flat(K.old),
      BEAT = [1.75, 2.15];
    return {
      hit: 1.5,
      end: 3.9,
      step(t) {
        const { pen } = K,
          burn = ss(0.2, 1, t);
        put(K.old, about(60, 94, { sy: 1 - 0.25 * burn, dy: 0 }), 1 - ss(0.7, 1.05, t));
        paint(pen, old, about(60, 94, { sy: 1 - 0.25 * burn }), "#0c3a26", burn * (1 - ss(0.7, 1.05, t)));
        see(K.neu, 1);
        const rise = outQ((t - 1) / 0.6),
          open = t < 1.35 ? 0.06 : mix(0.06, 1, Math.min(1.1, spring(t - 1.35, 1.3, 0.6))),
          flap = BEAT.reduce((s, b) => {
            const v = (t - b) / 0.36;
            return s + (v > 0 && v < 1 ? Math.sin(v * TAU) : 0);
          }, 0);
        side.forEach(({ wing, body, s }) => {
          const dy = 26 * (1 - rise) - 3 * flap;
          wing.set(
            new DOMMatrix()
              .translate(0, dy)
              .multiply(about(60 + s * 4, 52, { sx: open * (1 - 0.14 * Math.abs(flap)), r: s * (26 * flap + 34 * (1 - Math.min(1, open))) })),
            t > 1 ? 1 : 0,
          );
          body.set(about(60, 60, { dy }), t > 1 ? ss(1, 1.15, t) : 0);
        });
        // each beat pushes the air down and out
        BEAT.forEach((b, j) => {
          const v = (t - b - 0.12) / 0.7;
          if (v > 0 && v < 1)
            for (const s of [-1, 1])
              for (let n = 0; n < 3; n++)
                line(
                  pen,
                  Array.from({ length: 12 }, (_, q) => {
                    const a = q / 11;
                    return [60 + s * (16 + n * 7 + 46 * outQ(v) * (0.5 + a * 0.6)), 62 + n * 8 + a * 22 - 8 * a * a + 18 * v];
                  }),
                  "#c9ffe4",
                  1.5 - n * 0.35,
                  (1 - v) * 0.7,
                );
        });
        const out = t > BEAT[1] ? 1 - ss(0, 0.5, t - BEAT[1]) : 1,
          gust = BEAT.reduce((s, b) => s + (t > b + 0.1 ? Math.exp(-(t - b - 0.1) * 5) : 0), 0),
          pit = new Path2D();
        pit.ellipse(60, 88, 30, 7, 0, 0, TAU);
        return {
          shapes: [{ path: pit, w: 1 }],
          at: [60, 62],
          rise: 0.5 * (1 - Math.min(1, gust)),
          radial: 1.3 * gust,
          turb: 0.24,
          fade: 2.1 + 2 * gust,
          emit: 9 * ss(0.05, 0.5, t) * out * (t < 2.4 ? 1 : 0),
          front: 0.4,
          lit: "#7dffb8",
          deep: "#0b8a55",
        };
      },
    };
  },
  // Dragon to God: no fight. The dragon bows, comes apart into gold, and a sun opens quietly.
  (K) => {
    const d = dOf(K.old),
      q = dice(31),
      dust = spots(d, 220, 6).map(([x, y]) => ({ x, y, at: 0.45 + ((94 - y) / 70) * 0.7 + q() * 0.12, s: 0.5 + q() * 0.7, a: q() * TAU, v: q() - 0.5 })),
      id = "lift" + uid(),
      c = el("clipPath", { id }),
      r = el("rect", { x: 0, y: -10, width: 120, height: 130 });
    c.append(r);
    K.old.before(c);
    const h = el("g", { "clip-path": `url(#${id})` });
    K.old.before(h);
    h.append(K.old);
    const [rayA, rayB, hole, core] = [...K.neu.childNodes],
      P = [hole, core].map((n) => new Part(n)),
      l = "#ffe79a",
      dd = "#d99a12",
      n = 12,
      R = [38, 23];
    return {
      hit: 2.05,
      end: 4.9,
      step(t) {
        const { pen } = K,
          bow = io(t / 0.5),
          k = clamp((t - 0.45) / 0.75);
        put(K.old, about(60, 60, { dy: 3 * bow, sy: 1 - 0.04 * bow }), 1);
        r.setAttribute("height", 130 - mix(20, 92, k));
        if (k >= 1) see(K.old, 0);
        const sun = t - 1.6;
        for (const p of dust) {
          const v = (t - p.at) / 1.25;
          if (v <= 0 || v >= 1) continue;
          const e = v * v * (3 - 2 * v),
            x = mix(p.x, 60, e) + Math.sin(v * 5 + p.a) * 10 * (1 - v) * Math.sin(v * Math.PI),
            y = mix(p.y, 60, e) - 16 * Math.sin(v * Math.PI);
          dot(pen, x, y, p.s * (1 - 0.4 * v), v < 0.25 ? "#9dffc9" : "#ffe79a", Math.sin(v * Math.PI) ** 0.6);
        }
        see(K.neu, t >= 1.55 ? 1 : 0);
        [rayA, rayB].forEach((x) => x.setAttribute("opacity", t >= 4.2 ? 1 : 0));
        P[0].set(about(60, 60, { s: Math.max(0.001, outQ(sun / 0.9)) }), sun > 0.3 ? 1 : 0);
        P[1].set(about(60, 60, { s: Math.max(0.001, spring(sun, 1, 0.8)) }));
        if (sun > 0 && t < 4.55)
          facets(
            pen,
            Array.from({ length: n }, (_, j) => R[j % 2] * io((sun - 0.35 - (j % 2 ? 0.5 : 0) - ((j * 5) % n) * 0.03) / 0.8)),
            15 * outQ(sun / 0.8),
            (1 - io(sun / 2.6)) * -0.6,
            l,
            dd,
            1 - ss(4.2, 4.55, t),
          );
        if (sun > 0.3 && t < 4.55) {
          const o = 1 - ss(4.2, 4.55, t);
          dot(pen, 60, 60, 11 * outQ(sun / 0.9), "#0b0b0c", o);
          dot(pen, 60, 60, 6 * ss(0.3, 0.45, sun), "#fff6d0", o);
        }
        // slow halos, turning against each other
        for (const [r, w, s, dash] of [
          [45, 0.8, 0.35, 24],
          [50, 0.6, -0.25, 48],
        ]) {
          const o = hump(sun - 0.5, 0.8, 1.8, 2.8);
          if (o > 0) {
            pen.save();
            pen.globalAlpha = o * 0.8;
            pen.translate(60, 60);
            pen.rotate(t * s);
            pen.strokeStyle = "#ffe79a";
            pen.lineWidth = w;
            pen.setLineDash([((r * TAU) / dash) * 0.6, ((r * TAU) / dash) * 0.4]);
            pen.beginPath();
            pen.arc(0, 0, r, 0, TAU * io((sun - 0.5) / 1));
            pen.stroke();
            pen.restore();
          }
        }
        glare(pen, 60, 60, 80, "#ffdf8a", 0.55 * ss(0, 0.8, sun) * (1 - ss(1.8, 2.9, sun)));
        K.sky = mix(1, 0.35, ss(0.3, 1.2, t) * (1 - ss(0, 1, sun)));
        return NONE;
      },
    };
  },
];
