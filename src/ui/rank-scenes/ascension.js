// The five rank-ups of Ascension, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import { MARK } from "../rank-emblem.js";
import {
  Part,
  TAU,
  about,
  boom,
  clamp,
  dOf,
  dice,
  dot,
  el,
  glare,
  inkOf,
  io,
  line,
  mix,
  outQ,
  poly,
  put,
  sparks,
  spots,
  spring,
  ss,
  swell,
  uid,
} from "../rank-kit.js";

export default [
  // Mortal to Warrior: time runs out. The glass breaks, and its sand is forged into the sword.
  (K) => {
    const r = dice(7),
      blade = dOf(K.neu),
      shape = new Path2D(blade),
      goal = spots(blade, 300, 3).sort((a, b) => b[1] - a[1]);
    const top = poly([
        [41, 34],
        [79, 34],
        [60, 60],
      ]),
      low = poly([
        [60, 60],
        [41, 86],
        [79, 86],
      ]);
    const grains = goal.map(([gx, gy], j) => {
      const f = r(),
        x = 60 + (r() - 0.5) * 38 * f,
        y = 60 + (r() < 0.25 ? -26 : 26) * f,
        a = r() * TAU,
        v = 8 + r() * 30;
      return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, gx, gy, at: 1.12 + (0.5 * j) / goal.length + r() * 0.05, s: 0.55 + r() * 0.7, b: r() };
    });
    const P = [
        [60, 60],
        [41, 34],
        [52, 34],
        [66, 34],
        [79, 34],
        [41, 86],
        [54, 86],
        [69, 86],
        [79, 86],
        [50, 46],
        [70, 46],
        [50, 74],
        [70, 74],
      ],
      shards = [
        [0, 9, 1],
        [9, 1, 2],
        [9, 2, 0],
        [0, 2, 3],
        [0, 3, 10],
        [10, 3, 4],
        [0, 11, 5],
        [11, 5, 6],
        [11, 6, 0],
        [0, 6, 7],
        [0, 7, 12],
        [12, 7, 8],
      ].map((k) => {
        const p = k.map((i) => P[i]),
          cx = (p[0][0] + p[1][0] + p[2][0]) / 3,
          cy = (p[0][1] + p[1][1] + p[2][1]) / 3;
        return { p: poly(p), cx, cy, vx: (cx - 60) * 3.4 + (r() - 0.5) * 14, vy: (cy - 60) * 2.2 - 18, w: (r() - 0.5) * 560, lit: cx < 60 };
      });
    const BREAK = 0.8,
      strikes = [1.72, 2.02, 2.32],
      spray = strikes.map((_, j) => sparks(20 + j, 26, 60, 48 + j * 10, { speed: 95, up: 0.5 }));
    return {
      hit: 1.72,
      end: 3.7,
      step(t) {
        const { pen } = K;
        K.old.setAttribute("opacity", 0);
        let heat = 0;
        if (t < BREAK) {
          const run = ss(0.05, 0.72, t),
            lv = 34 + 26 * run,
            jit = t > 0.55 ? Math.sin(t * 95) * 0.5 * ss(0.55, 0.8, t) : 0;
          pen.save();
          pen.translate(jit, 0);
          inkOf(pen, top, "#a9bccf", 0.2);
          inkOf(pen, low, "#5b7089", 0.55);
          pen.save();
          pen.beginPath();
          pen.rect(30, lv, 60, 40);
          pen.clip();
          inkOf(pen, top, "#e9cf9a", 1);
          pen.restore();
          pen.save();
          pen.beginPath();
          pen.rect(30, 86 - 26 * (0.35 + 0.6 * run), 60, 40);
          pen.clip();
          inkOf(pen, low, "#d9b878", 1);
          pen.restore();
          line(
            pen,
            [
              [60, 58],
              [60, 85],
            ],
            "#f3dcab",
            0.9,
            run < 1 ? 1 : 0,
          );
          const ck = ss(0.5, 0.8, t);
          for (const c of [
            [
              [60, 60],
              [54, 52],
              [57, 45],
              [48, 38],
            ],
            [
              [60, 60],
              [66, 69],
              [62, 76],
              [71, 84],
            ],
          ])
            line(pen, c.slice(0, 1 + Math.ceil(ck * 3)), "#ffffff", 0.8, ck);
          pen.restore();
        } else {
          const u = t - BREAK,
            k0 = ss(0, 0.18, u);
          if (k0 < 1) {
            inkOf(pen, top, "#a9bccf", 0.2 * (1 - k0));
            inkOf(pen, low, "#5b7089", 0.55 * (1 - k0));
            pen.save();
            pen.beginPath();
            pen.rect(30, 61.1, 60, 40);
            pen.clip();
            inkOf(pen, low, "#d9b878", 1 - k0);
            pen.restore();
          }
          const slow = u < 0.32 ? u * 0.55 : 0.176 + (u - 0.32) * 1.1;
          for (const s of shards) {
            pen.save();
            pen.translate(s.cx + s.vx * slow, s.cy + s.vy * slow + 95 * slow * slow);
            pen.rotate((s.w * slow * Math.PI) / 180);
            pen.translate(-s.cx, -s.cy);
            inkOf(pen, s.p, s.lit ? "#cfdbe8" : "#6f86a0", 0.95 * (1 - ss(0.45, 0.95, u)) * mix(0.12, 1, k0));
            pen.restore();
          }
          const set = ss(1.66, 1.74, t);
          for (const g of grains) {
            const drift = 1 - Math.exp(-slow * 3.2),
              x0 = g.x + g.vx * drift * 0.75,
              y0 = g.y + g.vy * drift * 0.75,
              k = io((t - g.at + 0.42) / 0.42),
              bend = Math.sin(k * Math.PI) * (g.b - 0.5) * 30,
              x = mix(x0, g.gx, k) + bend,
              y = mix(y0, g.gy, k);
            pen.globalAlpha = 1 - set;
            pen.fillStyle = k < 0.5 ? "#ecd3a0" : k < 0.98 ? "#ffb35c" : "#ff7a45";
            pen.fillRect(x - g.s / 2, y - g.s / 2, g.s, g.s);
          }
          pen.globalAlpha = 1;
          const last = strikes.findLast((s) => t >= s),
            hot = Math.max(...strikes.map((s) => swell(t - s, 2.6)));
          heat = Math.max(ss(1.15, 1.7, t) * 0.7 * (1 - set), hot, set * (1 - ss(2.3, 3.2, t)) * 0.55);
          const ring = last === undefined ? 0 : Math.exp(-(t - last) * 9) * Math.sin((t - last) * 70) * 1.1;
          put(K.neu, about(60, 90, { r: ring }), set);
          if (set > 0) {
            pen.save();
            pen.translate(60, 90);
            pen.rotate((ring * Math.PI) / 180);
            pen.translate(-60, -90);
            inkOf(pen, shape, "#ffb347", heat * 0.95);
            inkOf(pen, shape, "#fff3d6", hot * 0.95);
            const gl = ss(2.75, 3.15, t);
            if (gl > 0 && gl < 1) {
              pen.clip(shape);
              line(
                pen,
                [
                  [40, 96 - 78 * gl],
                  [80, 82 - 78 * gl],
                ],
                "#ffffff",
                6,
                0.9,
              );
            }
            pen.restore();
          }
          strikes.forEach((s, j) => {
            spray[j](pen, t - s, "#ffd08a");
            glare(pen, 60, 48 + j * 10, 34, "#ffe2a8", 0.95 * boom(t - s, 11));
          });
        }
        return {
          shapes: [{ path: shape, w: heat }],
          rise: 0.16,
          turb: 0.08,
          fade: 5,
          emit: 4 * heat * ss(1.2, 1.7, t),
          front: 0.2,
          lit: "#ffb066",
          deep: "#b3391a",
        };
      },
    };
  },

  // Warrior to Champion: the sword is driven into the ground, and laurels grow around it.
  (K) => {
    const leaves = [...K.neu.childNodes].map((n, j) => {
      const p = new Part(n),
        b = p.base,
        ends = [-9.5, 9.5].map((x) => [b.a * x + b.e, b.b * x + b.f]);
      const root = ends[0][1] > ends[1][1] ? ends[0] : ends[1];
      return { p, root, j: j % 4, left: j < 4, tip: root === ends[0] ? ends[1] : ends[0] };
    });
    const gid = "earth" + uid(),
      earth = el("clipPath", { id: gid });
    earth.append(el("rect", { x: -40, y: -80, width: 200, height: 173 }));
    K.old.before(earth);
    const held = el("g", { "clip-path": `url(#${gid})` });
    K.old.before(held);
    held.append(K.old);
    K.neu.setAttribute("opacity", 1);
    const HIT = 0.72,
      chips = sparks(5, 22, 60, 93, { speed: 80, up: 1, spread: 2.2, g: 230 }),
      r = dice(4),
      dust = Array.from({ length: 26 }, () => ({ a: r() * TAU, d: 19 + r() * 14, s: 0.5 + r() * 0.8, at: 1.8 + r() * 1.1, v: 5 + r() * 8 }));
    return {
      hit: 1.25,
      end: 3.9,
      step(t) {
        const { pen } = K,
          flip = 180 * io((t - 0.05) / 0.45),
          down = clamp((t - 0.58) / (HIT - 0.58)),
          y = t < 0.58 ? -13 * io(t / 0.5) : mix(-13, 16, down * down),
          u = t - HIT,
          quiver = u > 0 ? Math.exp(-u * 5) * Math.sin(u * 55) * 2.4 : 0,
          rise = io((t - 2.05) / 0.85);
        put(K.old, about(60, 93, { r: quiver, dy: -58 * rise }).multiply(about(60, 60, { dy: y, r: flip })), 1 - ss(0.35, 0.95, rise));
        if (u > 0) {
          const k = outQ(u / 0.75);
          pen.globalAlpha = (1 - k) * 0.9;
          pen.strokeStyle = "#ffd9a0";
          pen.lineWidth = 1.6;
          pen.beginPath();
          pen.ellipse(60, 93, 46 * k, 8 * k, 0, 0, TAU);
          pen.stroke();
          pen.globalAlpha = 1;
          chips(pen, u, "#ffcf8a");
          for (const s of [-1, 1])
            line(
              pen,
              [
                [60, 93],
                [60 + s * 7, 92],
                [60 + s * 12, 94.5],
                [60 + s * 20, 93],
              ].slice(0, 1 + Math.ceil(clamp(u / 0.12) * 3)),
              "#ff8266",
              1,
              1 - ss(0.5, 1.2, u),
            );
        }
        // the two stems climb, and each leaf opens as its stem reaches it
        const climb = clamp((t - 0.88) / 0.95);
        for (const s of [-1, 1]) {
          const pts = [];
          for (let q = 0; q <= climb + 1e-6; q += 0.04) {
            const a = Math.PI / 2 - s * q * 2.55;
            pts.push([60 + 25 * Math.cos(a), 60 + 25 * Math.sin(a)]);
          }
          line(pen, pts, "#e0a83a", 1.1, 1 - ss(2.2, 2.8, t));
        }
        const glow = [];
        for (const l of leaves) {
          const v = t - 0.94 - l.j * 0.21 - (l.left ? 0 : 0.05),
            g = v <= 0 ? 0 : Math.max(0, spring(v, 1.7, 0.55));
          l.p.set(about(...l.root, { s: Math.max(0.001, g), r: (l.left ? -1 : 1) * 50 * (1 - Math.min(1, g)) }), v > 0 ? 1 : 0);
          if (v > 0) glow.push(l.p.glow(Math.exp(-v * 2.2)));
          if (v > 0.08 && v < 0.5) glare(pen, ...l.tip, 6, "#ffe27a", (1 - v / 0.5) * 0.9);
        }
        for (const d of dust) {
          const v = t - d.at;
          if (v > 0 && v < 1.1) dot(pen, 60 + d.d * Math.cos(d.a), 60 + d.d * Math.sin(d.a) - d.v * v, d.s, "#ffe28a", Math.sin((v / 1.1) * Math.PI));
        }
        if (rise > 0 && rise < 1) glare(pen, 60, 60 - 46 * rise, 26, "#ffe9b0", 0.7 * Math.sin(rise * Math.PI));
        return { shapes: glow, at: [60, 97], rise: 0.06, turb: 0.05, fade: 4.5, emit: 3.2, front: 0.25, lit: "#ffd34d", deep: "#a86400" };
      },
    };
  },

  // Champion to Demigod: a storm takes the laurels, and lightning strikes where they stood.
  (K) => {
    const leaves = [...K.old.childNodes].map((n, j) => ({ p: new Part(n), j, c: [n.transform.baseVal.consolidate().matrix].map((m) => [m.e, m.f])[0] })),
      bolt = new Path2D(dOf(K.neu)),
      STRIKE = 1.12,
      edge = [
        [68, 27],
        [42, 64],
        [58, 64],
        [52, 93],
        [78, 55],
        [62, 55],
        [68, 27],
      ];
    const jag = (seed, a, b, rough, depth = 5) => {
      const r = dice(seed);
      let p = [a, b];
      for (let d = 0; d < depth; d++) {
        const q = [p[0]];
        for (let j = 1; j < p.length; j++) {
          const [x0, y0] = p[j - 1],
            [x1, y1] = p[j],
            l = Math.hypot(x1 - x0, y1 - y0),
            o = (r() - 0.5) * rough * l;
          q.push([(x0 + x1) / 2 - ((y1 - y0) / l) * o, (y0 + y1) / 2 + ((x1 - x0) / l) * o], p[j]);
        }
        p = q;
      }
      return p;
    };
    const arc = (pts, w, o) => {
      line(K.pen, pts, "#2f7bff", w * 6, o * 0.16);
      line(K.pen, pts, "#62cdff", w * 2.6, o * 0.5);
      line(K.pen, pts, "#f4fbff", w, o);
    };
    return {
      hit: STRIKE,
      end: 3.6,
      step(t) {
        const { pen } = K,
          wind = ss(0, 1, t),
          glow = [];
        for (const l of leaves) {
          const go = 0.42 + ((l.j * 5) % 8) * 0.07,
            v = Math.max(0, t - go),
            a = Math.atan2(l.c[1] - 60, l.c[0] - 60) + v * v * 5.5,
            d = 25 + v * v * 52,
            burn = ss(STRIKE - 0.02, STRIKE + 0.3, t),
            x = 60 + Math.cos(a) * d,
            y = 60 + Math.sin(a) * d * 0.8 - v * v * 26,
            sway = Math.sin(t * 13 + l.j) * 9 * wind;
          l.p.set(
            new DOMMatrix().translate(x - l.c[0], y - l.c[1]).multiply(about(...l.c, { r: sway + v * v * 420, sx: v ? Math.cos(v * 9) : 1, sy: 1 })),
            1 - burn,
          );
          glow.push(l.p.glow(burn > 0 && burn < 1 ? 1 : 0));
        }
        // two weak leaders feel their way down, then the strike and its echo
        for (const [s, e, o, seed] of [
          [0.66, 0.72, 0.5, 11],
          [0.86, 0.93, 0.7, 23],
          [STRIKE, STRIKE + 0.15, 1, 31],
          [STRIKE + 0.21, STRIKE + 0.3, 0.8, 47],
        ])
          if (t >= s && t < e) {
            const f = seed + Math.floor((t - s) / 0.045),
              big = o >= 0.8,
              main = jag(f, [60 + ((f * 7) % 17) - 8, -52], big ? [60, 60] : [60 + ((f * 5) % 30) - 15, 18], 0.34);
            arc(main, big ? 1.7 : 0.7, o);
            if (big)
              for (let b = 0; b < 4; b++) {
                const from = main[6 + b * 6];
                arc(jag(f + b * 9, from, [from[0] + (b % 2 ? 1 : -1) * (14 + b * 5), from[1] + 16 + b * 4], 0.5, 4), 0.6, 0.7);
              }
          }
        const u = t - STRIKE,
          on = u >= 0,
          white = on ? Math.exp(-u * 3.4) : 0;
        put(K.neu, about(60, 60, { s: on ? 1 + 0.16 * Math.exp(-u * 9) : 1 }), on ? 1 : 0);
        inkOf(pen, bolt, "#f2fbff", white);
        // charge keeps crawling over it, less and less
        if (on && u < 1.7) {
          const f = Math.floor(u / 0.06);
          if (((f * 7) % 10) / 10 < 0.95 - u * 0.5)
            for (let q = 0; q < 2; q++) {
              const j = (f * 3 + q * 2) % 6;
              arc(jag(f * 13 + q, edge[j], edge[j + 1], 0.55, 4), 0.55, 0.95 - u * 0.45);
            }
        }
        glare(pen, 60, 60, 72, "#bfe6ff", 0.85 * boom(u, 7) + 0.45 * boom(u - 0.21, 9));
        K.sky = mix(1, 0.25, ss(0.2, 1, t) * (on ? 0 : 1));
        K.jolt = on ? 3.5 * Math.exp(-u * 8) * Math.cos(u * 26) : 0;
        return {
          shapes: [...glow, { path: bolt, w: white }],
          rise: 0.3,
          turb: 0.16,
          fade: 3.4,
          emit: on ? 7 * Math.exp(-u * 2.2) : 0,
          front: 0.2,
          ...(u < 0.55 ? { lit: "#ffc46b", deep: "#c2551a" } : {}),
        };
      },
    };
  },

  // Demigod to Titan: the bolt leaves, rock heaves out of the ground, and two strokes of lightning cut it into the peak.
  (K) => {
    const r = dice(9),
      id = "cut" + uid(),
      clip = el("clipPath", { id }),
      win = el("rect", { x: 0, y: -40, width: 120, height: 126 });
    clip.append(win);
    K.neu.before(clip);
    const holder = el("g", { "clip-path": `url(#${id})` });
    K.neu.before(holder);
    holder.append(K.neu);
    const L = poly([
        [60, 30],
        [53, 26],
        [44, 31],
        [34, 27],
        [27, 35],
        [23, 49],
        [27, 62],
        [21, 75],
        [24, 86],
        [28, 86],
      ]),
      R = poly([
        [60, 30],
        [67, 25],
        [77, 29],
        [87, 26],
        [94, 36],
        [92, 50],
        [98, 61],
        [94, 74],
        [97, 86],
        [92, 86],
      ]),
      body = poly([
        [60, 30],
        [28, 86],
        [92, 86],
      ]);
    const CUT = [1.28, 1.56],
      puffs = Array.from({ length: 30 }, () => ({ x: 26 + r() * 68, s: 3 + r() * 6, at: r() * 0.95, v: (r() - 0.5) * 26, l: 0.6 + r() * 0.6 })),
      stones = [sparks(61, 16, 42, 60, { speed: 42, g: 190, spread: 3 }), sparks(62, 16, 78, 60, { speed: 42, g: 190, spread: 3 })];
    return {
      hit: CUT[1],
      end: 3.6,
      step(t) {
        const { pen } = K,
          away = clamp((t - 0.12) / 0.3);
        put(K.old, about(60, 60, { dy: t < 0.12 ? 5 * ss(0, 0.12, t) : 5 - 125 * away * away, sy: 1 + away * 0.5 }), 1 - ss(0.7, 1, away));
        // three heaves, each higher than the last
        const h = 0.34 * io((t - 0.32) / 0.26) + 0.33 * io((t - 0.62) / 0.24) + 0.33 * io((t - 0.9) / 0.26),
          y = 64 * (1 - h),
          push = [0.32, 0.62, 0.9].reduce((s, a) => s + (t > a ? Math.exp(-(t - a) * 8) * Math.sin((t - a) * 38) : 0), 0);
        K.jolt = push * 1.6;
        put(K.neu, about(60, 60, { dy: y }), h > 0 ? 1 : 0);
        pen.save();
        pen.beginPath();
        pen.rect(-40, -52, 200, 138);
        pen.clip();
        pen.translate(0, y);
        inkOf(pen, body, "#24104a", h > 0 ? 1 - ss(CUT[1], CUT[1] + 0.7, t) : 0);
        [
          [L, -1, CUT[0], "#38206b"],
          [R, 1, CUT[1], "#2a1656"],
        ].forEach(([p, s, c, f]) => {
          const v = t - c - 0.05;
          if (h <= 0 || v > 1) return;
          pen.save();
          if (v > 0) {
            pen.translate(s * (10 * v + 42 * v * v), 150 * v * v);
            pen.translate(60 + s * 22, 50);
            pen.rotate(s * 1.1 * v * v + s * 0.12 * v);
            pen.translate(-60 - s * 22, -50);
          }
          inkOf(pen, p, f, 1);
          pen.restore();
        });
        pen.restore();
        for (const p of puffs) {
          const v = (t - 0.32 - p.at) / p.l;
          if (v > 0 && v < 1) glare(pen, p.x + p.v * v, 87 - 7 * v, p.s * (1 + 1.6 * v), "#8f78bd", 0.34 * (1 - v));
        }
        CUT.forEach((c, j) => {
          const s = j ? 1 : -1,
            v = (t - c + 0.06) / 0.15,
            at = (q) => [60 + s * (-7 + 44 * q), 30 + (-12.25 + 77 * q)];
          stones[j](pen, t - c, "#9a82cf");
          if (v > 0 && v < 2.2) {
            const a = clamp(v),
              b = clamp(v - 0.75);
            const seg = [at(b), at(a)];
            if (a > b) {
              line(pen, seg, "#1f6bf2", 7, 0.35);
              line(pen, seg, "#62cdff", 3, 0.8);
              line(pen, seg, "#ffffff", 1.3, 1);
            }
          }
          glare(pen, ...at(0.5), 40, "#9fd8ff", 0.8 * boom(t - c, 9));
        });
        const e = t - CUT[1];
        if (e > 0.75 && e < 1.5) {
          pen.save();
          pen.clip(body);
          line(
            pen,
            [
              [28 + (74 * (e - 0.75)) / 0.75, 92],
              [44 + (74 * (e - 0.75)) / 0.75, 24],
            ],
            "#ffffff",
            5,
            0.45 * Math.sin(((e - 0.75) / 0.75) * Math.PI),
          );
          pen.restore();
        }
        return { shapes: [], fade: 5, emit: 0 };
      },
    };
  },

  // Titan to Apogee: dawn finds the summit, the mountain opens like a gate, and the mark is racked together plate by plate.
  (K) => {
    const halves = [...K.old.childNodes].map((n) => new Part(n)),
      whole = K.neu.firstChild,
      bits = MARK.match(/[^Z]+Z/gi).map((d) => {
        const p = whole.cloneNode();
        p.setAttribute("d", d);
        K.neu.append(p);
        return new Part(p);
      });
    whole.remove();
    K.neu.setAttribute("opacity", 1);
    const full = new Path2D(),
      inner = new Path2D(MARK);
    full.addPath(inner, new DOMMatrix([0.082, 0, 0, 0.082, 8.586, 8.234]));
    const OPEN = 0.95,
      moves = [[0, 30, 1.3], [0, 30, 1.3], [0, -32, 1.42], [-40, 0, 2.14], [-40, 0, 1.98], [-40, 0, 1.82], null, [40, 0, 1.82], [40, 0, 1.98], [40, 0, 2.14]],
      pop = [1.82, 1.98, 2.14].flatMap((a, j) =>
        [-1, 1].map((s) => ({ a: a + 0.17, s: sparks(80 + j * 2 + s, 7, 60 + s * (24 + j * 3), 60, { speed: 38, up: 0.4 }), x: 60 + s * (24 + j * 3.4) })),
      );
    return {
      hit: 1.2,
      end: 4.2,
      step(t) {
        const { pen } = K,
          dawn = ss(0.05, 0.85, t),
          o = io((t - OPEN) / 0.95),
          after = 1 - ss(2.3, 3.5, t);
        halves.forEach((h, j) => h.set(about(60, 60, { dx: (j ? 1 : -1) * 40 * o }), 1 - ss(0.45, 1, o)));
        if (o > 0) {
          // rays through the gap
          const g = pen.createRadialGradient(60, 58, 4, 60, 58, 88);
          g.addColorStop(0, "#ffd49a");
          g.addColorStop(0.45, "#ff8fc466");
          g.addColorStop(1, "#a88bff00");
          pen.save();
          pen.globalCompositeOperation = "lighter";
          for (let j = 0; j < 48; j++) {
            const q = j >> 1,
              a = -Math.PI / 2 + (q - 11.5) * 0.262 + Math.sin(q * 9 + t * 0.35) * 0.1,
              w = (0.03 + (0.05 * ((q * 7) % 5)) / 5) * (j % 2 ? 1 : 0.45);
            pen.globalAlpha = 0.2 * o * after;
            pen.fillStyle = g;
            pen.beginPath();
            pen.moveTo(60, 58);
            pen.arc(60, 58, 88, a - w, a + w);
            pen.fill();
          }
          pen.restore();
          glare(pen, 60, 58, 58, "#ffc58a", 0.95 * o * (1 - ss(1.6, 2.5, t)));
          glare(pen, 60, 58, 22, "#fff6e6", o * (1 - ss(1.4, 2, t)));
        }
        const seam = ss(0.4, 0.92, t);
        if (o < 0.6) {
          line(
            pen,
            [
              [60, 30],
              [60, 30 + 56 * seam],
            ],
            "#ffd0f0",
            4,
            seam * 0.4 * (1 - o),
          );
          line(
            pen,
            [
              [60, 30],
              [60, 30 + 56 * seam],
            ],
            "#ffffff",
            1.2,
            (seam > 0 ? 1 : 0) * (1 - o),
          );
        }
        if (o < 1) {
          const s = dawn * (1 - o);
          glare(pen, 60, 30, 26 * s + 4, "#fff3d0", s);
          for (const [dx, dy] of [
            [1, 0],
            [0, 1],
          ])
            line(
              pen,
              [
                [60 - dx * 22 * s, 30 - dy * 22 * s],
                [60 + dx * 22 * s, 30 + dy * 22 * s],
              ],
              "#ffffff",
              0.8,
              s,
            );
        }
        bits.forEach((b, j) => {
          const m = moves[j];
          if (!m) {
            const k = outQ((t - 1.62) / 0.3);
            b.set(about(60, 64.3, { sx: Math.max(0.001, k), sy: 1 }), k > 0 ? 1 : 0);
            return;
          }
          const v = (t - m[2]) / 0.2,
            k = v <= 0 ? 0 : v < 1 ? v * v : 1,
            back = v > 1 ? Math.exp(-(v - 1) * 1.6) * Math.sin((v - 1) * 3.2) * 0.05 : 0;
          b.set(about(60, 60, { dx: m[0] * (1 - k + back), dy: m[1] * (1 - k + back) }), ss(0, 0.5, v));
        });
        for (const p of pop) {
          p.s(pen, t - p.a, "#ffe0f2");
          if (t >= p.a) glare(pen, p.x, 63, 13, "#ffffff", 0.8 * Math.exp(-(t - p.a) * 12));
        }
        const sw = (t - 2.65) / 0.8;
        if (sw > 0 && sw < 1) {
          pen.save();
          pen.clip(full);
          line(
            pen,
            [
              [18 + 90 * sw, 96],
              [34 + 90 * sw, 24],
            ],
            "#ffffff",
            9,
            0.85,
          );
          pen.restore();
        }
        K.sky = 1 + 0.0 * t;
        return {
          shapes: [{ path: full, w: ss(2.3, 2.5, t) * after }],
          at: [60, 58],
          rise: 0.05,
          turb: 0.04,
          fade: 4.5,
          emit: 1.6 * after * ss(2.3, 2.5, t),
          front: 0.2,
          lit: "#ffc2e6",
          deep: "#8b6cff",
        };
      },
    };
  },
];
