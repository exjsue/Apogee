// The five rank-ups of Eight Gates, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import {
  Part,
  TAU,
  about,
  boom,
  clamp,
  dice,
  dot,
  dye,
  glare,
  halo,
  hump,
  inC,
  inkOf,
  io,
  jagged,
  line,
  mix,
  mixHex,
  outQ,
  poly,
  see,
  sparks,
  spring,
  ss,
  stain,
  swell,
} from "../rank-kit.js";

const gateOf = (j, r0 = 17, r1 = 36, gap = 0.05) => {
  const a = -Math.PI / 2 + (j * Math.PI) / 4 + gap,
    b = a + Math.PI / 4 - 2 * gap,
    p = (r, q) => [60 + r * Math.cos(q), 60 + r * Math.sin(q)];
  return [p(r0, a), p(r1, a), p(r1, b), p(r0, b)];
};
const gdir = (j) => [Math.sin(((j + 0.5) * Math.PI) / 4), -Math.cos(((j + 0.5) * Math.PI) / 4)];
// The wheel itself: open gates move on their own, the closed one can be anything.
const wheel = (K) => {
  const n = K.i + 2,
    c = [...K.neu.childNodes],
    segs = c.slice(0, 8).map((x) => new Part(x)),
    core = new Part(c[8]),
    shut = c[n].cloneNode();
  shut.setAttribute("class", "rank-shut");
  c[0].before(shut);
  K.old.setAttribute("opacity", 0);
  return {
    n,
    segs,
    core,
    dir: gdir(n),
    mid: [60 + 26.5 * gdir(n)[0], 60 + 26.5 * gdir(n)[1]],
    shape: poly(gateOf(n)),
    draw(k, on) {
      see(K.old, 0);
      see(K.neu, 1);
      dye(K, K.neu, k);
      shut.setAttribute("opacity", on >= 1 ? 0 : 1);
    },
    glow: (w) => [...segs.slice(0, n).map((s) => s.glow(w)), core.glow(w)],
  };
};
const beat = (t, at) => {
  const u = t - at;
  return u < 0 ? 0 : Math.exp(-u * 8) * ss(0, 0.13, u) * 1.5 + (u > 0.17 ? 0.9 * Math.exp(-(u - 0.17) * 8) * ss(0, 0.13, u - 0.17) : 0);
};
export default [
  // Life to Pain: chained shut. Two heartbeats pull the chain tight, the third snaps it.
  (K) => {
    const W = wheel(K),
      B = [0.2, 0.8, 1.4],
      q = dice(7),
      [mx, my] = W.mid,
      [dx, dy] = W.dir,
      CH = [
        [-1, 0.55],
        [1, -0.35],
      ].map(([s, o]) => ({ s, o })),
      links = [];
    for (const c of [0, 1])
      for (let j = 0; j < 15; j++) {
        const f = (j - 7) / 7;
        links.push({ c, f, j, vx: dx * 40 + f * 46 + (q() - 0.5) * 50, vy: dy * 40 - 34 * q(), w: (q() - 0.5) * 900 });
      }
    const S = sparks(5, 24, mx, my, { speed: 85 });
    return {
      hit: 1.48,
      end: 3.3,
      step(t) {
        const { pen } = K,
          p = B.reduce((s, b, j) => s + beat(t, b) * (0.6 + 0.4 * j), 0),
          u = t - 1.46,
          open = u > 0 ? spring(u, 2, 0.45) : 0;
        W.draw(ss(0, 0.5, u), u > 0 ? 1 : 0);
        W.segs.forEach((s, j) => {
          const [x, y] = gdir(j),
            r = 2.6 * p + 6 * boom(u, 6);
          if (j < W.n) s.set(new DOMMatrix().translate(x * r, y * r));
          else if (j === W.n)
            s.set(
              new DOMMatrix().translate(-x * (8 * (1 - open)) + x * r, -y * (8 * (1 - open)) + y * r).multiply(about(mx, my, { s: Math.max(0.01, open) })),
              u > 0 ? 1 : 0,
            );
        });
        W.core.set(about(60, 60, { s: 1 + 0.55 * p }));
        glare(pen, 60, 60, 40, "#63e6a8", 0.5 * p);
        const tight = 1 - 0.12 * p;
        for (const l of links) {
          const a = Math.atan2(dy, dx) + TAU / 4,
            off = (l.c ? -6.5 : 6.5) * tight,
            x0 = mx + Math.cos(a) * l.f * 17 + dx * off,
            y0 = my + Math.sin(a) * l.f * 17 + dy * off,
            sag = (1 - l.f * l.f) * (l.c ? -1 : 1) * 2.2 * (1 - Math.min(1, p));
          pen.save();
          const v = Math.max(0, u);
          if (v > 0.9) {
            pen.restore();
            continue;
          }
          pen.translate(x0 + dx * sag + l.vx * v, y0 + dy * sag + l.vy * v + 190 * v * v);
          pen.rotate(a + (l.w * v) / 57 + (p > 0.05 ? Math.sin(t * 90 + l.j) * 0.12 * p : 0));
          pen.globalAlpha = 1 - ss(0.5, 0.9, v);
          pen.strokeStyle = l.j % 2 ? "#dfe8ee" : "#8fa0ad";
          pen.lineWidth = l.j % 2 ? 1.1 : 1.5;
          pen.beginPath();
          l.j % 2 ? pen.ellipse(0, 0, 2.1, 0.5, 0, 0, TAU) : pen.ellipse(0, 0, 2.1, 1.35, 0, 0, TAU);
          pen.stroke();
          pen.restore();
        }
        S(pen, u, "#fff0c0");
        if (u > 0) {
          glare(pen, mx, my, 26, "#7ff2df", swell(u, 5));
          K.jolt = 2.2 * Math.exp(-u * 11);
        }
        return {
          shapes: u > 0 ? [...W.glow(0.5), { path: W.shape, w: 1 }] : W.glow(p > 0.2 ? 1 : 0),
          radial: 0.7 * (u > 0 ? Math.exp(-u * 2) : 0.3),
          rise: 0.1,
          turb: 0.12,
          fade: 3.2,
          emit: 3 * Math.min(1, p) + 5 * boom(u, 2.2),
          front: 0.15,
        };
      },
    };
  },
  // Pain to Limit: the strain shows. Cracks run out from the core until the gate is blown off as rubble.
  (K) => {
    const W = wheel(K),
      [mx, my] = W.mid,
      [dx, dy] = W.dir,
      q = dice(11),
      veins = Array.from({ length: 9 }, (_, j) => {
        const a = Math.atan2(dy, dx) + (j < 3 ? (j - 1) * 0.2 : (j - 2.5) * 0.92),
          r = j < 3 ? 37 : 24 + q() * 13;
        return {
          p: jagged(j + 30, [60 + 7 * Math.cos(a), 60 + 7 * Math.sin(a)], [60 + r * Math.cos(a), 60 + r * Math.sin(a)], 0.42, 4),
          at: 0.1 + (j < 3 ? 0.15 : 0) + q() * 0.5,
        };
      }),
      GO = 1.5,
      G = gateOf(W.n),
      rub = [];
    for (let x = 0; x < 4; x++)
      for (let y = 0; y < 3; y++) {
        const m = (u, v) => {
            const a = [mix(G[0][0], G[1][0], u), mix(G[0][1], G[1][1], u)],
              b = [mix(G[3][0], G[2][0], u), mix(G[3][1], G[2][1], u)];
            return [mix(a[0], b[0], v), mix(a[1], b[1], v)];
          },
          j = () => (q() - 0.5) * 0.1;
        const p = [m(x / 4 + (x ? j() : 0), y / 3), m((x + 1) / 4, y / 3 + (y ? j() : 0)), m((x + 1) / 4, (y + 1) / 3), m(x / 4, (y + 1) / 3)],
          c = [p.reduce((s, v) => s + v[0], 0) / 4, p.reduce((s, v) => s + v[1], 0) / 4];
        rub.push({ p: poly(p), c, vx: dx * (35 + q() * 60) + (q() - 0.5) * 40, vy: dy * (35 + q() * 60) - 20 * q(), w: (q() - 0.5) * 14, t: q() });
      }
    return {
      hit: GO + 0.03,
      end: 3.5,
      step(t) {
        const { pen } = K,
          s = inC(t / GO),
          u = t - GO,
          sh = u < 0 ? s * 1.3 : 0,
          open = u > 0 ? outQ(u / 0.35) : 0;
        W.draw(ss(0, 0.5, u), u > 0 ? 1 : 0);
        W.segs.forEach((g, j) => {
          const [x, y] = gdir(j),
            r = u < 0 ? -2.2 * s : 5 * Math.exp(-u * 5) * Math.cos(u * 16);
          if (j <= W.n) g.set(new DOMMatrix().translate(x * r + Math.sin(t * 70 + j) * sh * 0.5, y * r + Math.cos(t * 63 + j) * sh * 0.5), j < W.n ? 1 : open);
        });
        W.core.set(about(60, 60, { s: 1 + 0.35 * s * (u < 0 ? 1 : Math.exp(-u * 4)) }));
        if (u < 0.8)
          for (const v of veins) {
            const k = clamp((t - v.at) / 0.9);
            if (k <= 0) continue;
            const n = v.p.slice(0, Math.max(2, Math.ceil(v.p.length * k))),
              o = u > 0 ? 1 - u / 0.8 : 1;
            line(pen, n, "#1f9fff", 4, 0.25 * o);
            line(pen, n, "#eafcff", 1 + 0.8 * s, o);
          }
        for (const r of rub) {
          const v = Math.max(0, u);
          if (v > 1.1) continue;
          pen.save();
          pen.translate(r.c[0] + r.vx * v, r.c[1] + r.vy * v + 130 * v * v);
          pen.rotate(r.w * v);
          pen.scale(1 - 0.5 * v, 1 - 0.5 * v);
          pen.translate(-r.c[0], -r.c[1]);
          inkOf(pen, r.p, mixHex("#12494c", r.t < 0.5 ? "#5b7f92" : "#8fb2c4", ss(0.2, 1, t / GO)), (1 - ss(0.7, 1.1, v)) * ss(0.1, 0.7, t));
          pen.restore();
        }
        if (u > 0) {
          glare(pen, mx, my, 40, "#a9e4ff", swell(u, 5));
          K.jolt = 3.2 * Math.exp(-u * 9) * Math.cos(u * 34);
        }
        return {
          shapes: u > 0 ? [{ path: W.shape, w: 1 }, ...W.glow(0.35)] : W.glow(s),
          at: W.mid,
          radial: 1.1 * boom(u, 3),
          rise: 0.2,
          turb: 0.2,
          fade: 2.7,
          emit: u > 0 ? 6 * Math.exp(-u * 1.7) : 2.5 * s,
          front: 0.2,
        };
      },
    };
  },
  // Limit to View: a vault. The wheel turns, clicks into place three times, and the door slides open on light.
  (K) => {
    const W = wheel(K),
      all = new Part(K.neu),
      T = [
        [0.15, 135],
        [0.6, -90],
        [1.02, -45],
      ],
      OPEN = 1.5,
      [dx, dy] = W.dir,
      D = poly(gateOf(W.n, 17, 36, 0.05)),
      Dl = poly([
        gateOf(W.n)[0],
        gateOf(W.n)[1],
        [(gateOf(W.n)[1][0] + gateOf(W.n)[2][0]) / 2, (gateOf(W.n)[1][1] + gateOf(W.n)[2][1]) / 2],
        [(gateOf(W.n)[0][0] + gateOf(W.n)[3][0]) / 2, (gateOf(W.n)[0][1] + gateOf(W.n)[3][1]) / 2],
      ]),
      Dr = poly([
        gateOf(W.n)[3],
        gateOf(W.n)[2],
        [(gateOf(W.n)[1][0] + gateOf(W.n)[2][0]) / 2, (gateOf(W.n)[1][1] + gateOf(W.n)[2][1]) / 2],
        [(gateOf(W.n)[0][0] + gateOf(W.n)[3][0]) / 2, (gateOf(W.n)[0][1] + gateOf(W.n)[3][1]) / 2],
      ]);
    const ang = (t) => T.reduce((s, [a, d]) => s + d * (t < a ? 0 : spring(t - a, 2.1, 0.72)), 0);
    return {
      hit: OPEN + 0.12,
      end: 3.7,
      step(t) {
        const { pen } = K,
          u = t - OPEN,
          a = t > 2.6 ? 0 : ang(t) * 1,
          k = io(u / 0.75);
        W.draw(ss(0, 0.8, u), k);
        all.set(about(60, 60, { r: a }), 1);
        W.segs[W.n].set(new DOMMatrix(), u > 0 ? 1 : 0);
        pen.save();
        const q = about(60, 60, { r: a });
        pen.transform(q.a, q.b, q.c, q.d, q.e, q.f);
        if (k < 1) {
          const px = -dy,
            py = dx;
          pen.save();
          pen.clip(D);
          for (const [s, p] of [
            [-1, Dl],
            [1, Dr],
          ]) {
            pen.save();
            pen.translate(px * s * 8 * k, py * s * 8 * k);
            inkOf(pen, p, s < 0 ? "#33465f" : "#26364c", ss(0, 0.25, t));
            line(
              pen,
              [
                [60 + dx * 20, 60 + dy * 20],
                [60 + dx * 33, 60 + dy * 33],
              ],
              "#7d95b5",
              0.7,
              ss(0, 0.25, t),
            );
            pen.restore();
          }
          pen.restore();
        }
        // light through the opening door
        if (u > 0) {
          const o = hump(u, 0.2, 0.9, 1.7);
          for (let j = 0; j < 7; j++) {
            const b = Math.atan2(dy, dx) + (j - 3) * 0.085 * k,
              l = 70 + 12 * Math.sin(j * 2.1 + t * 3);
            const gr = pen.createRadialGradient(60, 60, 18, 60, 60, l);
            gr.addColorStop(0, "#e6ccff");
            gr.addColorStop(1, "#a86bff00");
            pen.globalAlpha = 0.42 * o;
            pen.fillStyle = gr;
            pen.beginPath();
            pen.moveTo(60 + 18 * Math.cos(b), 60 + 18 * Math.sin(b));
            pen.lineTo(60 + l * Math.cos(b - 0.05), 60 + l * Math.sin(b - 0.05));
            pen.lineTo(60 + l * Math.cos(b + 0.05), 60 + l * Math.sin(b + 0.05));
            pen.fill();
          }
          pen.globalAlpha = 1;
        }
        for (let j = 0; j < 40; j++) {
          const b = (j / 40) * TAU,
            m = j % 5 === 0;
          line(
            pen,
            [
              [60 + 41 * Math.cos(b), 60 + 41 * Math.sin(b)],
              [60 + (m ? 46 : 44) * Math.cos(b), 60 + (m ? 46 : 44) * Math.sin(b)],
            ],
            "#8fd0ff",
            m ? 1 : 0.6,
            0.75 * ss(0, 0.2, t) * (1 - ss(0, 0.5, u)),
          );
        }
        pen.restore();
        T.forEach(([at]) => {
          const v = t - at - 0.22;
          if (v > 0 && v < 0.25) {
            line(
              pen,
              [
                [60, 10],
                [60, 16],
              ],
              "#ffffff",
              2.4,
              1 - v / 0.25,
            );
            glare(pen, 60, 13, 9, "#8fd0ff", 1 - v / 0.25);
          }
        });
        K.jolt = T.reduce((s, [at]) => s + (t > at + 0.22 ? 1.3 * Math.exp(-(t - at - 0.22) * 22) : 0), 0);
        inkOf(
          pen,
          poly([
            [57, 7],
            [63, 7],
            [60, 12],
          ]),
          "#e6f4ff",
          ss(0, 0.2, t) * (1 - ss(0, 0.5, u)),
        );
        return {
          shapes: u > 0 ? [{ path: W.shape, w: 1 }] : [],
          at: W.mid,
          rise: 0.06,
          radial: 0.7 * boom(u, 1.6),
          turb: 0.08,
          fade: 2.6,
          emit: u > 0 ? 6 * hump(u, 0.2, 0.8, 1.7) : 0,
          front: 0.25,
        };
      },
    };
  },
  // View to Wonder: fists faster than you can see, a fan of fire like a peacock's tail, and one last blow.
  (K) => {
    const W = wheel(K),
      [mx, my] = W.mid,
      q = dice(23),
      P = Array.from({ length: 34 }, (_, j) => {
        const f = (j % 17) / 16 - 0.5 + (q() - 0.5) * 0.03;
        return { a: -Math.PI / 2 + f * 3.3, at: 0.35 + j * 0.027 + q() * 0.02, r: 48 + q() * 22, s: 2.4 + q() * 2.2 };
      }).sort((a, b) => a.at - b.at),
      GO = 1.62,
      [dx, dy] = W.dir;
    return {
      hit: GO + 0.03,
      end: 3.9,
      step(t) {
        const { pen } = K,
          s = ss(0.25, 1.25, t),
          u = t - GO,
          open = u > 0 ? spring(u, 2.2, 0.45) : 0;
        W.draw(Math.max(0.55 * ss(0.5, 1.4, t), ss(0, 0.4, u)), u > 0 ? 1 : 0);
        const jab = t > 0.35 && t < 1.32 ? Math.sin((t - 0.35) * 37 * 3.14) * 0.9 : 0,
          wind = ss(1.32, GO, t) * (u < 0 ? 1 : 0);
        W.segs.forEach((g, j) => {
          const [x, y] = gdir(j),
            r = jab * 1.2 - 3 * wind + (u > 0 ? 8 * Math.exp(-u * 6) * Math.cos(u * 13) : 0);
          if (j <= W.n)
            g.set(
              about(60, 60, { dx: x * r - dx * 6 * wind, dy: y * r + 3 * jab - dy * 6 * wind }).multiply(
                about(60, 60, { r: j === W.n ? -40 * (1 - Math.min(1, open)) : 0 }),
              ),
              j < W.n ? 1 : Math.min(1, open * 2),
            );
        });
        W.core.set(about(60, 60, { s: 1 + 0.3 * Math.abs(jab) + 0.5 * wind + 0.6 * boom(u, 5) }));
        for (const p of P) {
          const v = (t - p.at) / 0.42;
          if (v <= 0 || v >= 1) continue;
          const e = outQ(v),
            r = 14 + p.r * e,
            b = 14 + p.r * Math.max(0, e - 0.45),
            x = 60 + r * Math.cos(p.a),
            y = 60 + r * Math.sin(p.a);
          line(
            pen,
            [
              [60 + b * Math.cos(p.a), 60 + b * Math.sin(p.a)],
              [x, y],
            ],
            "#ff8a2a",
            p.s * 1.8 * (1 - v),
            0.35,
          );
          line(
            pen,
            [
              [60 + b * Math.cos(p.a), 60 + b * Math.sin(p.a)],
              [x, y],
            ],
            "#ffd98a",
            p.s * 0.6 * (1 - v * 0.6),
            1 - v,
          );
          glare(pen, x, y, p.s * 4, "#ffb04a", (1 - v) * 0.9);
        }
        if (u > 0) {
          glare(pen, mx, my, 64, "#ffcf8a", swell(u, 4.5));
          for (let j = 0; j < 2; j++) {
            const v = u - j * 0.09;
            if (v > 0 && v < 0.7) {
              const e = outQ(v / 0.7);
              pen.save();
              pen.translate(60 + dx * (26 + 44 * e), 60 + dy * (26 + 44 * e));
              pen.rotate(Math.atan2(dy, dx));
              pen.globalAlpha = 1 - v / 0.7;
              pen.strokeStyle = "#fff1d0";
              pen.lineWidth = 2.4 * (1 - e * 0.6);
              pen.beginPath();
              pen.ellipse(0, 0, 5 + 7 * e, 14 + 24 * e, 0, 0, TAU);
              pen.stroke();
              pen.restore();
            }
          }
          K.jolt = 4 * Math.exp(-u * 8) * Math.cos(u * 30);
        }
        return {
          shapes: u > 0 ? [{ path: W.shape, w: 1 }, ...W.glow(0.5)] : W.glow(s),
          rise: 0.3,
          turb: 0.2,
          radial: u > 0 ? 1.2 * Math.exp(-u * 3) : 0.3 * s,
          fade: 2.4,
          emit: u > 0 ? 8 * Math.exp(-u * 1.5) : 4 * s,
          front: 0.22,
          lit: "#ffb35c",
          deep: "#e8481a",
        };
      },
    };
  },
  // Wonder to Death: the heart slows, stops, and nothing moves. Then the last gate opens, black and red.
  (K) => {
    const O = [...K.old.childNodes],
      N = [...K.neu.childNodes],
      os = O.slice(0, 8).map((n) => new Part(n)),
      oc = new Part(O[8]),
      wash = new Part(N[0]),
      ns = N.slice(1, 9).map((n) => new Part(n)),
      nc = new Part(N[9]),
      eye = new Part(N[10]),
      B = [0.28, 0.98, 1.85],
      FLAT = 2.1,
      GO = 2.95,
      when = (j) => GO + 0.03 + ((j * 3) % 8) * 0.055,
      q = dice(41),
      D = Array.from({ length: 40 }, () => ({ a: q() * TAU, r: 46 + q() * 40, s: 1 + q() * 2 }));
    const ecg = (x) => {
      let y = 0;
      for (const [c, h, w] of [
        [-5, -3, 2.2],
        [-1.6, 4, 1],
        [0, -24, 1.3],
        [1.7, 11, 1.1],
        [6, -4.5, 2.6],
      ])
        y += h * Math.exp(-(((x - c) / w) ** 2));
      return y;
    };
    return {
      hit: GO + 0.1,
      end: 5.4,
      step(t) {
        const { pen } = K,
          p = B.reduce((s, b, j) => s + beat(t, b) * (1 - 0.28 * j), 0),
          grey = ss(0.3, 2.1, t),
          u = t - GO,
          [l, d] = K.set.hue[K.i - 1];
        stain(K.old, mixHex(l, "#3a3a3e", grey), mixHex(d, "#242428", grey));
        see(K.old, u < 0 ? 1 : 0);
        os.forEach((g, j) => {
          const [x, y] = gdir(j);
          g.set(new DOMMatrix().translate(x * 3.5 * p, y * 3.5 * p), 1 - 0.55 * ss(FLAT, GO - 0.2, t));
        });
        oc.set(about(60, 60, { s: Math.max(0.001, (1 + 0.6 * p) * (1 - ss(FLAT + 0.1, GO - 0.25, t))) }));
        K.sky = u < 0 ? 1 - 0.97 * grey : mix(0.03, 1, ss(0.3, 1.6, u));
        // the heartbeat, drawn across
        const xs = -26 + t * 66,
          last = GO - 0.12;
        if (t < GO) {
          const pts = [];
          for (let j = 0; j <= 70; j++) {
            const s = t - j * 0.021;
            if (s < 0) break;
            const x = 60 + (s - t) * 62 + 46;
            let y = 60;
            B.forEach((b, n) => (y += ecg((s - b - 0.09) * 62) * (1 - 0.25 * n)));
            pts.push([x, y]);
          }
          const o = ss(0, 0.15, t) * (1 - ss(last - 0.3, last, t));
          for (let j = 0; j < pts.length - 1; j += 6) line(pen, pts.slice(j, j + 7), t > FLAT ? "#ff3b55" : "#ffffff", 1.5, o * (1 - j / 70));
          glare(pen, ...pts[0], 7, "#ff3b55", o);
          dot(pen, ...pts[0], 1.6, "#ffffff", o);
        }
        see(K.neu, u >= 0 ? 1 : 0);
        if (u >= 0) {
          wash.set(new DOMMatrix(), ss(0.3, 1, u));
          ns.forEach((g, j) => {
            const v = t - when(j),
              [x, y] = gdir(j),
              r = v < 0 ? 0 : 34 * Math.exp(-v * 17) + (t > GO + 0.5 ? 5 * Math.exp(-(t - GO - 0.5) * 5) : 0);
            g.set(new DOMMatrix().translate(x * r, y * r), v > 0 ? ss(0, 0.06, v) : 0);
            if (v > 0 && v < 0.16) inkOf(pen, poly(gateOf(j).map(([a, b]) => [a + x * r, b + y * r])), "#ff2340", 1 - v / 0.16);
          });
          nc.set(about(60, 60, { s: Math.max(0.001, spring(u, 2, 0.5)) }));
          const th = 0.4 * Math.exp(-Math.max(0, u - 0.55) * 2) * Math.abs(Math.sin(u * 7));
          eye.set(about(60, 60, { s: Math.max(0.001, spring(u - 0.5, 1.7, 0.45)) * (1 + th) }));
          for (const m of D) {
            const v = (u - 0.45) / 0.8;
            if (v > 0 && v < 1) {
              const r = m.r * outQ(v) + 20,
                b = r - 14 * (1 - v);
              line(
                pen,
                [
                  [60 + b * Math.cos(m.a), 60 + b * Math.sin(m.a)],
                  [60 + r * Math.cos(m.a), 60 + r * Math.sin(m.a)],
                ],
                "#ff2340",
                m.s * (1 - v),
                1 - v,
              );
            }
          }
          halo(pen, u - 0.48, "#ff2340", { from: 36, to: 96, w: 4, life: 0.9 });
          glare(pen, 60, 60, 90, "#ff1f3d", u > 0.48 ? 0.75 * Math.exp(-(u - 0.48) * 3) : 0);
          K.jolt = u > 0.48 ? 5 * Math.exp(-(u - 0.48) * 6) * Math.cos((u - 0.48) * 26) : 0;
        }
        const b = u - 0.48;
        return {
          shapes: u > 0 ? ns.map((g, j) => g.glow(t > when(j) ? 1 : 0)).flat() : [],
          rise: b > 0 ? 0.34 : 0.05,
          radial: 1.5 * boom(b, 2.5),
          turb: 0.24,
          fade: u > 0 ? 1.9 : 5,
          emit: b > 0 ? 9 * (1 - ss(0.8, 1.8, b)) : 0,
          front: 0.12,
          lit: "#ff2f45",
          deep: "#a30012",
        };
      },
    };
  },
];
