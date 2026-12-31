// The five rank-ups of Shinobi, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import {
  NONE,
  Part,
  Spinner,
  TAU,
  about,
  boom,
  clamp,
  dice,
  el,
  glare,
  halo,
  heads,
  hump,
  inkOf,
  io,
  jagged,
  line,
  mix,
  outQ,
  pack,
  puff,
  sameRank,
  see,
  sparks,
  spring,
  ss,
} from "../rank-kit.js";

export default [
  // Academy Student to Genin: the kunai is thrown away. Two come back and meet blade to blade.
  (K) => {
    const old = pack(K.old, [...K.old.childNodes]),
      c = [...K.neu.childNodes],
      two = [pack(K.neu, c.slice(0, 5)), pack(K.neu, c.slice(5))],
      MEET = [1.18, 1.36],
      S = sparks(9, 34, 60, 60, { speed: 95, life: 0.8 }),
      s2 = sparks(4, 12, 60, 60, { speed: 50 });
    return {
      hit: 1.36,
      end: 3.3,
      step(t) {
        const { pen } = K,
          w = io(t / 0.42),
          go = t - 0.42,
          y = 11 * w - (go > 0 ? 900 * go * go + 120 * go : 0),
          spin = go > 0 ? 0 : -10 * Math.sin(w * Math.PI);
        see(K.neu, 1);
        old.set(about(60, 60, { dy: y, r: spin }), go > 0.45 ? 0 : 1);
        if (go > 0 && go < 0.4)
          for (const x of [-6, 0, 6])
            line(
              pen,
              [
                [60 + x, 94 + y],
                [60 + x, 94 + y + 70],
              ],
              "#dbe8f5",
              x ? 0.6 : 1.1,
              0.8 * (1 - go / 0.4),
            );
        two.forEach((p, j) => {
          const a = j ? 40 : -40,
            [dx, dy] = heads(a),
            u = t - MEET[j],
            v = clamp((u + 0.3) / 0.3),
            d = u < 0 ? -120 * (1 - v) : 0,
            hum = u > 0 ? Math.sin(u * 62) * 3.2 * Math.exp(-u * 7) : 0,
            push = j === 0 && t > MEET[1] ? -3.5 * Math.exp(-(t - MEET[1]) * 9) : 3 * boom(u, 12);
          p.set(about(60 + dx * -27, 60 + dy * -27, { dx: dx * (d + push), dy: dy * (d + push), r: hum }), u > -0.3 ? 1 : 0);
          if (u > -0.3 && u < 0.12)
            for (const o of [-5, 0, 5])
              line(
                pen,
                [
                  [60 + dx * (d - 30) - dy * o, 60 + dy * (d - 30) + dx * o],
                  [60 + dx * (d - 95) - dy * o, 60 + dy * (d - 95) + dx * o],
                ],
                "#a7ffd2",
                o ? 0.6 : 1.2,
                0.85 * (u < 0 ? 1 : 1 - u / 0.12),
              );
        });
        const u = t - MEET[1];
        s2(pen, t - MEET[0], "#ffffff");
        S(pen, u, "#ffe9a8");
        glare(pen, 60, 56, 30, "#fff0b8", boom(u, 9));
        K.jolt = u > 0 ? 2.4 * Math.exp(-u * 11) * Math.cos(u * 40) : 0;
        return NONE;
      },
    };
  },
  // Genin to Chunin: they whirl into a blur, the blur flies at you, and a shuriken sticks.
  (K) => {
    const o = new Spinner([...K.old.childNodes], 9),
      n = new Spinner([...K.neu.childNodes], 9),
      LAND = 1.75,
      chips = sparks(6, 26, 60, 60, { speed: 80, life: 0.8 }),
      f = (t) => (t < 1.1 ? 2100 * (t / 1.1) ** 3 : 2100 + ((3 * 2100) / 1.1) * (t - 1.1) * Math.max(0.2, 1 - (t - 1.1) * 0.35)),
      end = Math.round(f(LAND) / 120) * 120,
      A = (t) => (t < LAND ? f(t) + (end - f(LAND)) * ss(1.1, LAND, t) : end);
    return {
      hit: LAND,
      end: 3.5,
      step(t) {
        const { pen } = K,
          a = A(t),
          da = a - A(t - 1 / 40),
          k = ss(0.95, 1.25, t),
          far = t < LAND ? 1 - 0.25 * ss(0.3, 1, t) + 1.5 * hump(t - 1.1, 0.35, 0.4, 0.65) * (1 - ss(LAND - 0.12, LAND, t)) : 1,
          u = t - LAND;
        o.set(a, da, 1 - k, far);
        const wob = u > 0 ? Math.sin(u * 46) * 5 * Math.exp(-u * 7) : 0;
        see(K.neu, 1);
        n.set(a + wob, t < LAND ? da : 0, k, far * (u > 0 ? 1 - 0.07 * Math.exp(-u * 14) : 1));
        const fast = clamp(Math.abs(da) / 40);
        if (t < LAND)
          for (let j = 0; j < 5; j++) {
            const r = (26 + j * 4.5) * far,
              s = t * 17 + j * 1.9;
            line(
              pen,
              Array.from({ length: 14 }, (_, q) => [60 + r * Math.cos(s + q * 0.09), 60 + r * Math.sin(s + q * 0.09)]),
              "#d6fff4",
              0.8,
              0.6 * fast,
            );
          }
        if (u > 0) {
          chips(pen, u, "#bffcef");
          const q = dice(5);
          for (let j = 0; j < 7; j++) {
            const b = (j / 7) * TAU + q() * 0.5,
              l = 12 + q() * 14,
              g = outQ(u / 0.12);
            line(
              pen,
              jagged(j + 2, [60 + 15 * Math.cos(b), 60 + 15 * Math.sin(b)], [60 + (15 + l * g) * Math.cos(b), 60 + (15 + l * g) * Math.sin(b)], 0.5, 3),
              "#d6fff4",
              0.8,
              0.75 * (1 - ss(0.7, 1.4, u)),
            );
          }
          K.jolt = 3.4 * Math.exp(-u * 12) * Math.cos(u * 44);
        }
        return {
          shapes: n.glow(fast).concat(o.glow(fast * (1 - k))),
          swirl: 1.5 * fast,
          radial: 1 * boom(u, 5),
          rise: 0.03,
          turb: 0.06,
          fade: 3.4,
          emit: 5 * fast * (t < LAND ? 1 : 0),
          front: 0.15,
        };
      },
    };
  },
  // Chunin to Special Jonin: shadow clones. One becomes four, and each clone turns into a blade.
  (K) => {
    const one = pack(K.old, [...K.old.childNodes]),
      cl = [0, 1, 2, 3].map(() => {
        const g = el("g");
        g.append(...[...(one.n ? one.n.childNodes : K.old.firstChild.childNodes)].map((n) => n.cloneNode(true)));
        sameRank(g, K.old);
        K.fx.append(g);
        return new Part(g);
      }),
      c = [...K.neu.childNodes],
      bl = [0, 1, 2, 3].map((j) => pack(K.neu, c.slice(j * 2, j * 2 + 2))),
      mid = pack(K.neu, c.slice(8)),
      s0 = puff(3, 16, 60, 60, { r: 15, spread: 22 }),
      ps = [0, 1, 2, 3].map((j) => j);
    const POOF = 0.42,
      IN = 1.45;
    return {
      hit: IN + 0.1,
      end: 3.6,
      step(t) {
        const { pen } = K,
          u = t - POOF;
        one.set(about(60, 60, { s: 1 - 0.12 * ss(0.15, POOF, t), r: -14 * ss(0.1, POOF, t) }), u < 0 ? 1 : 0);
        see(K.neu, 1);
        const go = outQ(u / 0.45),
          pull = ss(IN - 0.4, IN, t),
          turnA = u > 0 ? u * 150 + 260 * pull * pull : 0;
        cl.forEach((p, j) => {
          const a = j * 90 + turnA,
            [x, y] = heads(a),
            r = 33 * go * (1 - 0.45 * pull);
          p.set(
            new DOMMatrix()
              .translate(60 + x * r, 60 + y * r)
              .rotate(t * 620)
              .scale(mix(0.62, 0.42, go))
              .translate(-60, -60),
            u > 0 ? 1 - ss(IN - 0.05, IN + 0.02, t) : 0,
          );
        });
        s0(pen, u, "#dfe9f2", 0.95);
        const a1 = turnA;
        bl.forEach((p, j) => {
          const v = t - IN - j * 0.035,
            k = Math.max(0, spring(v, 1.7, 0.5)),
            turnB = (1 - outQ((t - IN) / 1.25)) * -420;
          p.set(about(60, 60, { s: Math.max(0.001, k), r: turnB }), v > 0 ? 1 : 0);
          const [x, y] = heads(j * 90 + 260 + (IN - POOF) * 150);
          if (v > 0 && v < 0.7) {
            const m = outQ(v * 1.6);
            for (let q = 0; q < 3; q++) glare(pen, 60 + x * (20 + q * 7 + 26 * m), 60 + y * (20 + q * 7 + 26 * m), 7 + 8 * m, "#cfe4ff", 0.45 * (1 - v / 0.7));
          }
        });
        mid.set(about(60, 60, { s: Math.max(0.001, spring(t - IN + 0.08, 1.8, 0.55)) }), t > IN - 0.08 ? 1 : 0);
        const v = t - IN;
        halo(pen, v, "#9fd4ff", { from: 20, to: 58, w: 1.6 });
        return {
          shapes: bl.map((p) => p.glow(v > 0 ? 1 : 0)).flat(),
          swirl: 1.3 * boom(v, 2.2),
          rise: 0.05,
          turb: 0.07,
          fade: 3.6,
          emit: 5 * boom(v, 2.5),
          front: 0.15,
        };
      },
    };
  },
  // Special Jonin to Jonin: the windmill folds shut like a fan, then the great shuriken snaps open blade by blade.
  (K) => {
    const c = [...K.old.childNodes],
      o = [0, 1, 2, 3].map((j) => pack(K.old, c.slice(j * 2, j * 2 + 2))),
      om = pack(K.old, c.slice(8)),
      d = [...K.neu.childNodes],
      B = [0, 1, 2, 3].map((j) => pack(K.neu, d.slice(j * 2, j * 2 + 2))),
      F = [0, 1, 2, 3].map((j) => pack(K.neu, d.slice(8 + j * 2, 10 + j * 2))),
      ring = pack(K.neu, [d[16]]),
      nm = pack(K.neu, d.slice(17)),
      AT = 1.05,
      tick = (j) => AT + j * 0.15,
      all = new Part(K.neu),
      SP = 1.85;
    return {
      hit: AT + 0.05,
      end: 4,
      step(t) {
        const { pen } = K;
        o.forEach((p, j) => {
          const k = io((t - 0.12 - (3 - j) * 0.09) / 0.42);
          p.set(about(60, 60, { r: -90 * j * k }), t < AT ? 1 : 0);
        });
        om.set(about(60, 60), t < AT ? 1 : 0);
        see(K.neu, t >= AT ? 1 : 0);
        const u = t - SP,
          ang = u > 0 ? 1080 * outQ(u / 1.7) : -26 * ss(SP - 0.3, SP, t);
        all.set(about(60, 60, { r: ang === 1080 ? 0 : ang }), t >= AT ? 1 : 0);
        F.forEach((p, j) => {
          const k = j ? Math.max(0, spring(t - tick(j - 1), 2.6, 0.5)) : 1;
          p.set(about(60, 60, { r: -90 * j * (1 - k) }));
        });
        B.forEach((p, j) => {
          const v = t - AT - 0.5 - j * 0.05,
            k = v < 0 ? 0 : spring(v, 2, 0.55),
            base = 45 + 90 * j;
          p.set(about(60, 60, { r: -(base - 90 * j) * (1 - k), s: Math.max(0.001, Math.min(1.1, k)) }), v > 0 ? 1 : 0);
        });
        ring.set(about(60, 60, { s: Math.max(0.001, spring(t - AT - 0.62, 1.6, 0.5)) }), t > AT + 0.62 ? 1 : 0);
        nm.set(about(60, 60));
        for (let j = 0; j < 3; j++) {
          const v = t - tick(j) - 0.06;
          if (v > 0 && v < 0.25) {
            const [x, y] = heads(90 * (j + 1));
            glare(pen, 60 + x * 38, 60 + y * 38, 11, "#ffd9a8", 1 - v / 0.25);
            line(
              pen,
              Array.from({ length: 16 }, (_, q) => {
                const a = ((90 * j + (90 * q) / 15) * TAU) / 360 - TAU / 4;
                return [60 + 39 * Math.cos(a), 60 + 39 * Math.sin(a)];
              }),
              "#ffd9a8",
              1.3,
              1 - v / 0.25,
            );
          }
        }
        const sp = boom(u, 2.2);
        if (u > 0)
          for (let j = 0; j < 4; j++) {
            const a0 = ((ang + j * 90) * TAU) / 360 - TAU / 4;
            line(
              pen,
              Array.from({ length: 18 }, (_, q) => [60 + (38 + j) * Math.cos(a0 - q * 0.07 * sp * 1.6), 60 + (38 + j) * Math.sin(a0 - q * 0.07 * sp * 1.6)]),
              "#ffe2bd",
              1.1,
              sp,
            );
          }
        K.jolt = [0, 1, 2].reduce((s, j) => s + (t > tick(j) + 0.08 ? 1.2 * Math.exp(-(t - tick(j) - 0.08) * 20) : 0), 0);
        return {
          shapes: F.map((p) => {
            const g = p.glow(sp);
            return g;
          }).flat(),
          swirl: 2.2 * sp,
          radial: 0.35 * sp,
          rise: 0.05,
          turb: 0.08,
          fade: 2.7,
          emit: 6.5 * sp,
          front: 0.18,
        };
      },
    };
  },
  // Jonin to Kage: leaves take the shuriken with them, the hat comes down, and the seal is stamped.
  (K) => {
    const o = new Spinner([...K.old.childNodes], 7),
      c = [...K.neu.childNodes],
      cloth = pack(K.neu, c.slice(0, 2)),
      hat = pack(K.neu, c.slice(2, 7)),
      dia = pack(K.neu, [c[7]]),
      kan = pack(K.neu, [c[8]]),
      q = dice(17),
      LV = Array.from({ length: 64 }, () => ({
        a: q() * TAU,
        r: 16 + q() * 44,
        h: q(),
        s: 2.2 + q() * 2.6,
        w: q() * TAU,
        v: 2.4 + q() * 2.6,
        c: ["#4fd07f", "#2f9e5c", "#a6e26a"][(q() * 3) | 0],
      })),
      leaf = new Path2D("M0 -1.6C1.1 -.6 1.1 .6 0 1.6C-1.1 .6 -1.1 -.6 0 -1.6Z"),
      LAND = 1.75,
      STAMP = 2.45;
    return {
      hit: LAND,
      end: 4.4,
      step(t) {
        const { pen } = K,
          a = 700 * (t / 1.3) ** 2.2,
          k = ss(0.7, 1.3, t);
        o.set(a, a - 700 * (Math.max(0, t - 1 / 40) / 1.3) ** 2.2, 1 - k, 1 - 0.45 * k);
        const inn = ss(0, 0.8, t),
          out = ss(1.5, 2.6, t);
        for (const l of LV) {
          const e = clamp(inn * 1.5 - l.h * 0.5),
            a = l.a + t * l.v * (1.2 - 0.5 * out),
            r = (l.r * mix(1.7, 1, e) - 14 * hump(t - 0.7, 0.4, 0.6, 1)) * (1 + out * 1.5),
            y = mix(60, 60 + (l.h - 0.5) * 66, 0.8) + Math.sin(a) * r * 0.36 - out * 18;
          pen.save();
          pen.translate(60 + Math.cos(a) * r, y);
          pen.rotate(a + Math.sin(t * 5 + l.w));
          pen.scale(l.s * (0.35 + 0.65 * Math.abs(Math.sin(t * 6 + l.w))), l.s);
          inkOf(pen, leaf, l.c, e * (1 - out) * (Math.sin(a) > -0.2 ? 1 : 0.55));
          pen.restore();
        }
        see(K.neu, 1);
        const v = t - 1.2,
          fall = clamp(v / (LAND - 1.2)),
          land = t - LAND,
          dy = v < 0 ? -70 : -62 * (1 - fall) ** 1.6 + (land > 0 ? -1.6 * Math.exp(-land * 7) * Math.sin(land * 20) : 0),
          til = land < 0 ? 10 * Math.sin(v * 6) * (1 - fall) : 0,
          o1 = ss(1.2, 1.4, t);
        hat.set(about(60, 66, { dy, r: til, sy: land > 0 ? 1 - 0.09 * Math.exp(-land * 8) * Math.cos(land * 22) : 1 }), o1);
        cloth.set(
          new DOMMatrix()
            .translate(60, 70 + dy)
            .skewX(land > 0 ? 7 * Math.exp(-land * 2) * Math.sin(land * 7) : -til)
            .scale(1, land < 0 ? 0.75 + 0.25 * fall : 1 + 0.1 * Math.exp(-land * 4) * Math.sin(land * 14))
            .translate(-60, -70),
          o1,
        );
        const s = t - STAMP,
          z = s < -0.2 ? 0 : s < 0 ? mix(2.6, 1, ((s + 0.2) / 0.2) ** 2) : 1 - 0.1 * Math.exp(-s * 12);
        dia.set(about(60, 61, { s: Math.max(0.001, Math.max(0, spring(t - STAMP + 0.45, 1.7, 0.55))) }), t > STAMP - 0.45 ? 1 : 0);
        kan.set(about(60, 61, { s: Math.max(0.001, z) }), s > -0.2 ? ss(-0.2, -0.05, s) : 0);
        if (s > 0) {
          glare(pen, 60, 61, 34, "#ff5a5a", 0.8 * Math.exp(-s * 5));
          halo(pen, s, "#ff8a8a", { from: 16, to: 50, w: 1.8 });
          K.jolt = 2.2 * Math.exp(-s * 12);
        }
        return NONE;
      },
    };
  },
];
