// The five rank-ups of Grades, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import {
  NONE,
  TAU,
  about,
  boom,
  clamp,
  dice,
  disc,
  dot,
  el,
  flat,
  glare,
  hues,
  hump,
  inkOf,
  io,
  jagged,
  line,
  lit,
  mix,
  motes,
  outQ,
  paint,
  poly,
  put,
  see,
  slice,
  sparks,
  spring,
  ss,
  swell,
  uid,
} from "../rank-kit.js";

export default [
  // 4 to 3: one clean cut. The halves slide off, and 3 closes along the same line.
  (K) => {
    const A = [
        [-20, 92],
        [-20, -20],
        [140, -20],
        [140, 28],
      ],
      B = [
        [-20, 92],
        [140, 28],
        [140, 140],
        [-20, 140],
      ],
      o = slice(K, K.old, [A, B]),
      n = slice(K, K.neu, [A, B]),
      chips = sparks(3, 18, 60, 60, { speed: 70 });
    return {
      hit: 1.2,
      end: 2.9,
      step(t) {
        const { pen } = K,
          CUT = 0.42,
          u = t - CUT,
          hold = ss(0.72, 1.12, t),
          back = t - 1.12,
          k = back < 0 ? 0 : outQ(back / 0.34);
        see(K.old, t < CUT ? 1 : 0);
        put(K.old, about(60, 60, { dx: t < CUT ? -1.5 * ss(0.2, 0.42, t) : 0 }), t < CUT ? 1 : 0);
        const v = (u + 0.05) / 0.13;
        if (v > 0 && v < 2.4) {
          const p = (q) => [-14 + 148 * q, 89.6 - 59.2 * q];
          const a = clamp(v),
            b = clamp(v - 1.1);
          if (a > b) {
            line(pen, [p(b), p(a)], "#63e6a8", 5, 0.35);
            line(pen, [p(b), p(a)], "#ffffff", 1.4, 1);
          }
        }
        o.forEach((g, j) => {
          const s = j ? 1 : -1,
            d = 1.6 * clamp(u / 0.1) + 34 * hold ** 1.6;
          put(g, new DOMMatrix().translate(s * d * 0.93 * -1, s * d * 0.37).rotate(0), u >= 0 ? 1 - ss(0.35, 1, hold) : 0);
        });
        n.forEach((g, j) => {
          const s = j ? 1 : -1,
            d = 30 * (1 - k);
          put(g, new DOMMatrix().translate(s * d * 0.93, -s * d * 0.37), back > 0 && t < 2.6 ? ss(0, 0.1, back) : 0);
        });
        see(K.neu, t >= 2.6 ? 1 : 0);
        const shut = t - 1.4;
        chips(pen, shut, "#b8ffdd");
        if (shut > -0.02 && shut < 0.5)
          line(
            pen,
            [
              [22, 75.2],
              [98, 44.8],
            ],
            "#ffffff",
            1.8 * (1 - shut / 0.5),
            1 - shut / 0.5,
          );
        return NONE;
      },
    };
  },
  // 3 to 2: cut into strips that slide past each other.
  (K) => {
    const n = 7,
      strips = Array.from({ length: n }, (_, j) => {
        const y = 34 + (j * 48) / n,
          h = 48 / n + 0.15;
        return [
          [-60, y],
          [180, y],
          [180, y + h],
          [-60, y + h],
        ];
      }),
      o = slice(K, K.old, strips),
      w = slice(K, K.neu, strips);
    return {
      hit: 0.95,
      end: 2.6,
      step(t) {
        const { pen } = K;
        see(K.old, t < 0.2 ? 1 : 0);
        strips.forEach((p, j) => {
          const s = j % 2 ? 1 : -1,
            at = 0.2 + ((j * 3) % n) * 0.055,
            k = io((t - at) / 0.42),
            e = t - at - 0.3,
            m = e < 0 ? 0 : Math.min(1.05, spring(e, 1.8, 0.62));
          put(o[j], new DOMMatrix().translate(s * 64 * k, 0), t >= 0.2 ? 1 - ss(0.55, 1, k) : 0);
          put(w[j], new DOMMatrix().translate(-s * 64 * (1 - m), 0), e > 0 && t < 2.3 ? ss(0, 0.12, e) : 0);
          const c = (t - at + 0.02) / 0.16;
          if (c > 0 && c < 1) {
            const y = p[0][1];
            line(
              pen,
              [
                [60 - s * (50 - 100 * Math.max(0, c - 0.4)), y],
                [60 - s * (50 - 100 * c), y],
              ],
              "#ffffff",
              0.9,
              1 - c * 0.5,
            );
          }
        });
        see(K.neu, t >= 2.3 ? 1 : 0);
        return NONE;
      },
    };
  },
  // 2 to Semi-Grade 1: a black flash breaks it, and all that is left is an outline.
  (K) => {
    const [l0, , l] = hues(K),
      q = dice(5),
      pts = [[60, 60]];
    const HIT = 0.62,
      tri = [];
    for (let j = 0; j < 11; j++) {
      const a = (j / 11) * TAU,
        b = ((j + 1) / 11) * TAU,
        r = 60;
      tri.push([
        [60, 58],
        [60 + r * Math.cos(a), 58 + r * Math.sin(a)],
        [60 + r * Math.cos(b), 58 + r * Math.sin(b)],
      ]);
    }
    const bits = slice(K, K.old, tri),
      mv = tri.map((_, j) => ({ a: ((j + 0.5) / 11) * TAU, v: 26 + q() * 40, w: (q() - 0.5) * 260 })),
      text = K.neu.querySelector("text");
    return {
      hit: 1.3,
      end: 3.3,
      step(t) {
        const { pen } = K,
          u = t - HIT;
        put(K.old, about(60, 60, { s: 1 - 0.06 * ss(0.2, HIT, t) }), u < 0 ? 1 : 0);
        if (t > HIT - 0.08 && u < 0.34)
          for (let j = 0; j < 6; j++) {
            const f = Math.floor(t / 0.04),
              a = (j / 6) * TAU + f * 0.7,
              p = jagged(j * 7 + f, [60, 58], [60 + 64 * Math.cos(a), 58 + 64 * Math.sin(a)], 0.5, 4),
              o = 1 - ss(0.14, 0.34, u);
            line(pen, p, "#ff2340", 5, 0.55 * o);
            line(pen, p, "#0a0004", 2.6, o);
          }
        if (u >= 0) {
          dot(pen, 60, 58, 30 * Math.exp(-u * 10), "#0a0004", 1);
          const s = u < 0.3 ? u * 0.5 : 0.15 + (u - 0.3) * 1.5;
          bits.forEach((b, j) => {
            const m = mv[j],
              a = m.a;
            put(
              b,
              new DOMMatrix()
                .translate(Math.cos(a) * m.v * s, Math.sin(a) * m.v * s + 60 * s * s)
                .multiply(about(60 + 12 * Math.cos(a), 58 + 12 * Math.sin(a), { r: m.w * s })),
              1 - ss(0.45, 0.85, u),
            );
          });
          K.jolt = 3 * Math.exp(-u * 9) * Math.cos(u * 30);
        }
        K.sky = u < 0 ? 1 : mix(0.15, 1, ss(0.1, 0.8, u));
        const d = io((t - 1.12) / 1);
        text.setAttribute("stroke-dasharray", d >= 1 ? "none" : `${(190 * d).toFixed(1)} 400`);
        see(K.neu, t > 1.12 ? 1 : 0);
        glare(pen, 60, 60, 40, l, 0.5 * hump(t - 1.9, 0.2, 0.3, 0.9));
        return {
          shapes: [{ path: disc(60, 58, 9), w: u > 0 && u < 0.12 ? 1 : 0 }],
          rise: 0.05,
          radial: 1.1 * Math.exp(-Math.max(0, u) * 3),
          turb: 0.2,
          fade: 3.4,
          emit: u > 0 ? 26 : 0,
          front: 0.1,
          lit: "#ff4a5c",
          deep: "#6a0016",
        };
      },
    };
  },
  // Semi-Grade 1 to Grade 1: the hollow number fills up.
  (K) => {
    const [l0, , l] = hues(K),
      id = "fill" + uid(),
      c = el("clipPath", { id }),
      w = el("path");
    c.append(w);
    K.neu.before(c);
    const h = el("g", { "clip-path": `url(#${id})` });
    K.neu.before(h);
    h.append(K.neu);
    const b = motes(4, 26, [48, 42, 24, 34]),
      f = flat(K.neu);
    return {
      hit: 1.75,
      end: 3.6,
      step(t) {
        const { pen } = K,
          k = io((t - 0.2) / 1.55),
          y = mix(80, 38, k),
          amp = 2.6 * (1 - ss(1.6, 2.2, t));
        see(K.neu, 1);
        let d = "M20 130";
        for (let x = 20; x <= 100; x += 4) d += `L${x} ${(y + Math.sin(x * 0.19 + t * 8) * amp + Math.sin(x * 0.4 - t * 11) * amp * 0.4).toFixed(2)}`;
        w.setAttribute("d", k >= 1 && amp <= 0 ? "M0 0H120V130H0Z" : d + "L100 130Z");
        see(K.old, 1 - ss(1.65, 1.95, t));
        for (const p of b) {
          const v = (t * 0.8 + p.at) % 1,
            py = mix(80, y, v);
          if (k > 0.08 && k < 1) dot(pen, 60 + p.v * 13, py, p.s * 0.8, "#ffd6d0", 0.7 * Math.sin(v * Math.PI) * (py < 80 ? 1 : 0));
        }
        const u = t - 1.72;
        put(K.neu, about(60, 60, { s: 1 + (u > 0 ? 0.13 * Math.exp(-u * 5) * Math.cos(u * 15) : 0) }), 1);
        paint(pen, f, about(60, 60), "#ffffff", 0.85 * boom(u, 5));
        glare(pen, 60, 60, 54, "#ff5a5a", 0.7 * boom(u, 3));
        return { shapes: lit(f, new DOMMatrix(), u > 0 ? 1 : 0), rise: 0.24, turb: 0.15, fade: 3, radial: 0.6 * boom(u, 3), emit: 6 * boom(u, 2), front: 0.25 };
      },
    };
  },
  // Grade 1 to Special Grade: a dark domain closes around the number, cracks like glass, and falls away.
  (K) => {
    const q = dice(21),
      R = 54,
      CR = 1.3,
      C = [63, 52],
      spokes = Array.from({ length: 9 }, (_, j) => (j / 9) * TAU + (q() - 0.5) * 0.35),
      rings = [0, 17, 36, 62],
      cell = [];
    const pt = (a, r) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
    for (let j = 0; j < 9; j++)
      for (let k = 0; k < 3; k++) {
        const a = spokes[j],
          b = spokes[(j + 1) % 9] + (j === 8 ? TAU : 0),
          p = [pt(a, rings[k]), pt(a + 0.03, rings[k + 1]), pt(b + 0.03, rings[k + 1]), pt(b, rings[k])],
          m = (a + b) / 2,
          r = (rings[k] + rings[k + 1]) / 2;
        cell.push({ p: poly(p), c: pt(m, r), at: 0.0 + q() * 0.4 + k * 0.1, vx: Math.cos(m) * (8 + q() * 18), w: (q() - 0.5) * 3 });
      }
    const f = flat(K.old),
      cracks = spokes.map((a, j) => jagged(j + 3, C, pt(a, 64), 0.25, 3)),
      globe = disc(60, 60, R);
    return {
      hit: 1.95,
      end: 4.3,
      step(t) {
        const { pen } = K,
          grow = io((t - 0.1) / 0.6),
          u = t - CR - 0.35;
        put(K.old, about(60, 60, {}), 1 - ss(0.5, 0.9, grow));
        const pane = (s) => {
          pen.save();
          pen.clip(globe);
          inkOf(pen, s, "#05050a", 1);
          pen.restore();
        };
        if (u < 0) {
          pen.save();
          pen.clip(disc(60, 60, R * grow));
          inkOf(pen, globe, "#05050a", 1);
          pen.save();
          for (let j = 0; j < 60; j++) {
            const a = j * 2.4,
              r = (j * 7) % 54;
            dot(pen, 60 + r * Math.cos(a + t * 0.2), 60 + r * Math.sin(a + t * 0.2), 0.45, "#c9b8ff", 0.6);
          }
          pen.restore();
          paint(pen, f, new DOMMatrix(), "#ffffff", 1);
          pen.restore();
          if (grow < 1)
            line(
              pen,
              Array.from({ length: 61 }, (_, j) => [60 + R * grow * Math.cos((j / 60) * TAU), 60 + R * grow * Math.sin((j / 60) * TAU)]),
              "#b79bff",
              1.6,
              1 - ss(0.85, 1, grow),
            );
          const c = t - CR;
          pen.save();
          pen.clip(globe);
          if (c > -0.32)
            cracks.forEach((p, j) => {
              const k = clamp((c + 0.3) / 0.1) * 0.35 + 0.65 * io(c / 0.22),
                n = Math.max(2, Math.ceil(p.length * k));
              line(pen, p.slice(0, n), "#ffffff", 0.8, 1);
            });
          if (c > 0.05)
            rings.slice(1, 3).forEach((r) =>
              line(
                pen,
                spokes.concat(spokes[0]).map((a) => pt(a, r)),
                "#ffffff",
                0.6,
                0.9,
              ),
            );
          pen.restore();
        } else
          for (const s of cell) {
            const v = Math.max(0, u - s.at);
            if (v > 1.1) continue;
            pen.save();
            pen.beginPath();
            pen.rect(-40, -52, 200, 200);
            pen.clip();
            pen.translate(s.c[0] + s.vx * v, s.c[1] + 150 * v * v);
            pen.rotate(s.w * v);
            pen.scale(1 - 0.35 * v, Math.max(0.1, Math.cos(v * 3.2)));
            pen.translate(-s.c[0], -s.c[1]);
            pen.save();
            pen.clip(s.p);
            pane(s.p);
            paint(pen, f, new DOMMatrix(), "#ffffff", 1);
            pen.restore();
            pen.clip(globe);
            pen.globalAlpha = 1 - v / 1.1;
            pen.strokeStyle = "#ffffff";
            pen.lineWidth = 0.7;
            pen.stroke(s.p);
            pen.restore();
          }
        const k = u < 0 ? 0 : spring(u - 0.12, 1.2, 0.5);
        put(K.neu, about(60, 60, { s: Math.max(0.001, k), r: -90 * (1 - Math.min(1, k)) }), u > 0.12 ? 1 : 0);
        if (u > 0) {
          glare(pen, 60, 60, 66, "#ffd0f2", 0.8 * swell(u, 2));
          for (const [x, y] of [
            [1, 0],
            [0, 1],
          ])
            line(
              pen,
              [
                [60 - x * 70 * k, 60 - y * 70 * k],
                [60 + x * 70 * k, 60 + y * 70 * k],
              ],
              "#ffffff",
              1,
              0.9 * Math.exp(-u * 2.2),
            );
        }
        K.sky = u < 0 ? mix(1, 0.1, grow) : mix(0.1, 1, ss(0, 0.9, u));
        return NONE;
      },
    };
  },
];
