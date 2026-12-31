// The five rank-ups of Eyes, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import { PIN, RED, TOMOE, iris, turn } from "../rank-emblem.js";
import { Spinner, TAU, about, boom, clamp, disc, el, glare, hump, inkOf, io, line, mix, outQ, outline, put, spring, ss, uid } from "../rank-kit.js";

const PIPED = [
  [0, "#e7defc"],
  [0.6, "#b39ce8"],
  [1, "#7257b8"],
];
// An eye put together from loose parts, so a scene can move each one. Its last frame is the finished icon.
function looseEye(K, stops = RED) {
  const g = el("g"),
    all = iris(stops, () => [])(),
    glint = all.pop(),
    inner = el("g");
  g.append(...all, inner, glint);
  K.fx.append(g);
  const ink = (tag, a) => {
    const n = el(tag, a);
    inner.append(n);
    return n;
  };
  return {
    g,
    inner,
    ink,
    ring: (r) => ink("circle", { cx: 60, cy: 60, r, fill: "none", stroke: K0, "stroke-opacity": 0.6, "stroke-width": 1.6 }),
    pupil: () => ink("circle", { cx: 60, cy: 60, r: 7.5, fill: K0 }),
    tomoe: () => new Spinner([ink("path", { d: TOMOE, fill: K0 })], 6),
  };
}
const K0 = "#0c0507",
  RIM = (() => {
    const p = new Path2D();
    p.arc(60, 60, 35, 0, TAU);
    return p;
  })();
const headAt = (a, r = 19) => disc(60 + r * Math.sin((a * Math.PI) / 180), 60 - r * Math.cos((a * Math.PI) / 180), 5);
const spinBy = (f, s, t) => {
  const a = f(t);
  s.set(a, a - f(t - 1 / 45));
  return a;
};
const halo = (pen, u, color, { from = 35, to = 62, w = 2, life = 0.8 } = {}) => {
  if (u <= 0 || u >= life) return;
  const k = outQ(u / life);
  pen.globalAlpha = (1 - u / life) * 0.9;
  pen.strokeStyle = color;
  pen.lineWidth = w * (1 - k * 0.6);
  pen.beginPath();
  pen.arc(60, 60, mix(from, to, k), 0, TAU);
  pen.stroke();
  pen.globalAlpha = 1;
};
export default [
  // One Tomoe to Two: the eye focuses, and a second tomoe tears loose from the first.
  (K) => {
    const e = looseEye(K);
    e.ring(19);
    const pupil = e.pupil(),
      A = e.tomoe(),
      B = e.tomoe();
    const f = (t) => 360 * io((t - 0.25) / 1.35),
      off = (t) => (t < 0.72 ? 0 : 180 * Math.min(1.06, spring(t - 0.72, 0.95, 0.72))),
      b = (t) => f(t) + off(t);
    return {
      hit: 1.1,
      end: 2.9,
      step(t) {
        K.old.setAttribute("opacity", 0);
        const a = spinBy(f, A, t),
          c = spinBy(b, B, t);
        B.g.setAttribute("opacity", t > 0.72 ? 1 : 0);
        const focus = ss(0, 0.3, t) * (1 - ss(0.62, 0.74, t)),
          kick = t > 0.72 ? Math.exp(-(t - 0.72) * 6) : 0;
        pupil.setAttribute("r", 7.5 - 3.2 * focus + 2.6 * kick);
        // the strand between them stretches and snaps
        const o = off(t);
        if (o > 2 && o < 95) {
          const pts = [];
          for (let q = 0; q <= 1; q += 0.1) {
            const x = ((a + o * q) * Math.PI) / 180;
            pts.push([60 + 19 * Math.sin(x), 60 - 19 * Math.cos(x)]);
          }
          line(K.pen, pts, K0, 5.5 * (1 - o / 95) + 0.5, 1);
        }
        halo(K.pen, t - 1.36, "#ff6a5c", { to: 52, w: 1.6 });
        return {
          shapes: [
            { path: headAt(a), w: 0.8 },
            { path: headAt(c), w: t > 0.72 ? 1 : 0 },
          ],
          swirl: 0.35,
          rise: 0.03,
          turb: 0.04,
          fade: 4,
          emit: 3.4 * hump(t, 0.4, 1.5, 2.4),
          front: 0.6,
        };
      },
    };
  },

  // Two to Three: a blink. The eye opens on a pupil that lets go of one more drop.
  (K) => {
    const e = looseEye(K);
    e.ring(19);
    const A = e.tomoe(),
      B = e.tomoe(),
      drop = e.ink("path", { d: TOMOE, fill: K0 }),
      pupil = e.pupil(),
      id = "blink" + uid(),
      clip = el("clipPath", { id }),
      lids = el("path");
    clip.append(lids);
    e.g.before(clip);
    e.g.setAttribute("clip-path", `url(#${id})`);
    const turn = (t) => -360 * (1 - outQ((t - 1.02) / 1.35)),
      fa = (t) => (t < 1.02 ? 0 : 360 + turn(t)),
      fb = (t) => fa(t) + 180 - 60 * io((t - 1.05) / 0.6);
    return {
      hit: 1.2,
      end: 3.1,
      step(t) {
        K.old.setAttribute("opacity", 0);
        const shut = io((t - 0.12) / 0.2),
          open = outQ((t - 0.8) / 0.3),
          h = mix(92 * (1 - shut), 92, t < 0.8 ? 0 : open);
        lids.setAttribute("d", `M14 60Q60 ${60 - h} 106 60Q60 ${60 + h} 14 60Z`);
        // shut, the light still leaks along the lids
        const dark = shut * (1 - ss(0.8, 0.95, t)),
          beat = 0.55 + 0.45 * Math.sin((t - 0.32) * 21);
        line(
          K.pen,
          [
            [25, 60],
            [95, 60],
          ],
          "#ff2d3f",
          3.4,
          dark * 0.35 * beat,
        );
        line(
          K.pen,
          [
            [28, 60],
            [92, 60],
          ],
          "#ffd0c8",
          1.1,
          dark * (0.5 + 0.5 * beat),
        );
        if (h < 90 && h > 1) {
          K.pen.globalAlpha = 0.9;
          K.pen.strokeStyle = "#ff6a5c";
          K.pen.lineWidth = 1.3;
          const s = h / 92,
            w = Math.min(1, 0.55 + 0.45 * s);
          K.pen.beginPath();
          K.pen.moveTo(60 - 46 * w, 60);
          K.pen.quadraticCurveTo(60, 60 - h, 60 + 46 * w, 60);
          K.pen.moveTo(60 - 46 * w, 60);
          K.pen.quadraticCurveTo(60, 60 + h, 60 + 46 * w, 60);
          K.pen.globalAlpha = 0.55 * (1 - s);
          K.pen.stroke();
          K.pen.globalAlpha = 1;
        }
        const a = spinBy(fa, A, t),
          b = spinBy(fb, B, t),
          k = io((t - 1.02) / 0.55),
          born = t > 1.02;
        const c = fa(t) + 240;
        pupil.setAttribute("r", 7.5 + 2.4 * hump(t, 0.2, 1.0, 1.25) * (t > 0.8 ? 1 : 0) - 1.6 * (born ? Math.exp(-(t - 1.02) * 4) * ss(0, 0.1, t - 1.02) : 0));
        put(
          drop,
          about(60, 60, { r: c })
            .multiply(new DOMMatrix().translate(0, 18.8 * (1 - k)))
            .multiply(about(60, 41, { s: mix(0.25, 1, k) })),
          born ? 1 : 0,
        );
        halo(K.pen, t - 0.86, "#ff6a5c", { to: 58, w: 2.2 });
        return {
          shapes: [
            { path: RIM, line: 3, w: t > 0.8 ? 1 : 0 },
            { path: headAt(c), w: born ? 1 : 0 },
          ],
          swirl: 0.6 * Math.exp(-Math.max(0, t - 1) * 1.5),
          radial: t > 0.8 ? 0.9 * Math.exp(-(t - 0.8) * 5) : 0,
          rise: 0.04,
          turb: 0.06,
          fade: 3.8,
          emit: t > 0.8 ? 5 * Math.exp(-(t - 0.8) * 2.4) : 0,
          front: 0.25,
        };
      },
    };
  },

  // Three to Mangekyo: the room goes dark, the three spin until they melt, and set as blades.
  (K) => {
    const e = looseEye(K),
      ring = e.ring(19),
      nodes = turn(TOMOE, 3, { fill: K0 });
    e.inner.append(...nodes);
    const S = new Spinner(nodes, 7),
      paths = [...S.g.querySelectorAll("path")],
      pupil = e.pupil(),
      dot = e.ink("circle", { cx: 60, cy: 60, r: 0, fill: "#e5142c" });
    const from = outline(TOMOE, 64),
      to0 = outline(PIN, 64);
    let best = 0,
      low = 1e9;
    for (let s = 0; s < 64; s++) {
      let q = 0;
      for (let j = 0; j < 64; j++) {
        const [a, b] = to0[(j + s) % 64];
        q += (from[j][0] - a) ** 2 + (from[j][1] - b) ** 2;
      }
      if (q < low) {
        low = q;
        best = s;
      }
    }
    const to = from.map((_, j) => to0[(j + best) % 64]);
    const MELT = 1.15,
      f = (t) => (t < MELT ? 760 * (t / MELT) ** 3 : 760 + 1400 * (1 - Math.exp(-(t - MELT) * 2.1)) * 0.829);
    const stop = f(20),
      g = (t) => f(t) - stop;
    let was = -1;
    return {
      hit: MELT + 0.1,
      end: 3.7,
      step(t) {
        K.old.setAttribute("opacity", 0);
        const end = ss(2.7, 3.3, t),
          m = io((t - MELT + 0.18) / 0.42);
        if (m !== was) {
          const d = "M" + from.map(([x, y], j) => `${mix(x, to[j][0], m).toFixed(2)} ${mix(y, to[j][1], m).toFixed(2)}`).join("L") + "Z";
          for (const p of paths) p.setAttribute("d", m === 0 ? TOMOE : m === 1 ? PIN : d);
          was = m;
        }
        const a = g(t) * (1 - end);
        S.set(a, g(t) - g(t - 1 / 45));
        const u = t - MELT;
        ring.setAttribute("r", mix(19, 27, m));
        ring.setAttribute("stroke-opacity", mix(0.6, 1, m));
        ring.setAttribute("stroke-width", mix(1.6, 2, m));
        pupil.setAttribute("r", mix(7.5, 9, m) + 2.5 * boom(u, 6));
        dot.setAttribute("r", 3.2 * clamp(spring(u - 0.25, 1.6, 0.5), 0, 1.4));
        K.sky = u < 0 ? mix(1, 0.08, ss(0.15, 0.9, t)) : mix(0.08, 1, outQ(u / 0.25));
        const s = 1 - 0.1 * ss(0.3, MELT, t) * (u < 0 ? 1 : Math.exp(-u * 14));
        put(e.g, about(60, 60, { s }));
        if (u < 0) {
          K.pen.globalAlpha = 0.75 * ss(0.2, 0.9, t);
          const v = K.pen.createRadialGradient(60, 60, 36, 60, 60, 58);
          v.addColorStop(0, "#00000000");
          v.addColorStop(0.35, "#000000");
          v.addColorStop(1, "#00000000");
          K.pen.fillStyle = v;
          K.pen.fillRect(0, 0, 120, 120);
          K.pen.globalAlpha = 1;
        }
        halo(K.pen, u, "#ff3b3b", { to: 92, w: 4, life: 0.7 });
        halo(K.pen, u - 0.12, "#ff8a7a", { to: 80, w: 1.5, life: 0.8 });
        return {
          shapes: [{ path: RIM, line: 4, w: 1 }],
          swirl: u < 0 ? -1.2 * ss(0, 1, t) : 2 * Math.exp(-u * 1.4),
          radial: u < 0 ? -0.5 : 1.4 * Math.exp(-u * 5),
          rise: 0.03,
          turb: 0.12,
          fade: 3,
          emit: u < 0 ? 0 : 8 * Math.exp(-u * 1.9),
          front: 0.25,
        };
      },
    };
  },

  // Mangekyo to Eternal: a second eye arrives, and the two are laid over each other until they lock.
  (K) => {
    const mine = looseEye(K),
      theirs = looseEye(K);
    mine.ring(27).setAttribute("stroke-opacity", 1);
    const blades = turn(PIN, 3, { fill: K0 });
    mine.inner.append(...blades);
    const A = new Spinner(blades, 5);
    const hub = mine.ink("circle", { cx: 60, cy: 60, r: 9, fill: K0 }),
      dot = mine.ink("circle", { cx: 60, cy: 60, r: 3.2, fill: "#e5142c" });
    const petals = () =>
        [0, 60, 120].map((d) =>
          el("ellipse", { cx: 60, cy: 60, rx: 9, ry: 31, fill: "none", stroke: K0, "stroke-width": 3.6, transform: `rotate(${d} 60 60)` }),
        ),
      p1 = petals();
    theirs.inner.append(...p1);
    const B = new Spinner(p1, 4);
    theirs.ink("circle", { cx: 60, cy: 60, r: 6, fill: K0 });
    // once joined, their pattern lives in my eye
    const p2 = petals();
    mine.inner.prepend(...p2);
    const C = new Spinner(p2, 4),
      old27 = mine.inner.querySelector('circle[r="27"]'),
      JOIN = 1.5,
      fa = (t) => 240 * io((t - 0.35) / 2.1),
      fb = (t) => -300 * io((t - 0.35) / 2.1);
    return {
      hit: JOIN,
      end: 3.7,
      step(t) {
        K.old.setAttribute("opacity", 0);
        const part = io(t / 0.6),
          close = clamp((t - 1.1) / (JOIN - 1.1)) ** 3,
          x = 17 * part * (1 - close),
          s = mix(mix(1, 0.78, part), 1, close),
          u = t - JOIN,
          joined = u >= 0,
          hit = joined ? Math.exp(-u * 8) : 0;
        put(mine.g, about(60, 60, { dx: -x, s: s + 0.07 * hit }));
        put(theirs.g, about(60, 60, { dx: joined ? 0 : mix(74, 17, part) * (1 - close), s: s }), joined ? 0 : ss(0.05, 0.5, t));
        spinBy(fa, A, t);
        spinBy(fb, B, t);
        spinBy(fb, C, t);
        C.g.setAttribute("opacity", joined ? 1 : 0);
        old27.setAttribute("opacity", joined ? 1 - ss(0, 0.3, u) : 1);
        hub.setAttribute("r", joined ? 10 : 9);
        dot.setAttribute("r", joined ? 4 + 2.4 * hit : 3.2);
        dot.setAttribute("fill", joined ? "#ff3347" : "#e5142c");
        // the last turn clicks home
        const lock = t - 2.42;
        glare(K.pen, 60, 60, 58, "#ff5a4a", 0.6 * hit);
        halo(K.pen, lock, "#ff6a5c", { from: 36, to: 50, w: 2.4, life: 0.6 });
        const cx = 60 - x,
          ox = 60 + (joined ? 0 : mix(74, 17, part) * (1 - close));
        const eyeRim = (c) => ({ path: RIM, line: 3, m: new DOMMatrix().translate(c - 60, 0).multiply(about(60, 60, { s })), w: 0.8 });
        return {
          shapes: joined ? [{ path: RIM, line: 4, w: 1 }] : [eyeRim(cx), eyeRim(ox)],
          radial: joined ? 1.1 * Math.exp(-u * 5) : 0,
          swirl: joined ? 0.5 * Math.exp(-u) : 0,
          rise: 0.05,
          turb: 0.08,
          fade: 3.6,
          emit: joined ? 8 * Math.exp(-u * 2.2) : 1.8 * ss(0.4, 1.1, t),
          front: 0.25,
        };
      },
    };
  },

  // Eternal to Rinnegan: the pattern drains away, silence, and one drop falls into still water.
  (K) => {
    const red = looseEye(K),
      nodes = [
        ...[0, 60, 120].map((d) =>
          el("ellipse", { cx: 60, cy: 60, rx: 9, ry: 31, fill: "none", stroke: K0, "stroke-width": 3.6, transform: `rotate(${d} 60 60)` }),
        ),
        ...turn(PIN, 3, { fill: K0 }),
      ];
    red.inner.append(...nodes);
    const S = new Spinner(nodes, 7),
      hub = red.ink("circle", { cx: 60, cy: 60, r: 10, fill: K0 }),
      dot = red.ink("circle", { cx: 60, cy: 60, r: 4, fill: "#ff3347" });
    const id = "wave" + uid(),
      clip = el("clipPath", { id }),
      front = el("circle", { cx: 60, cy: 60, r: 0 });
    clip.append(front);
    K.fx.append(clip);
    const calm = looseEye(K, PIPED);
    calm.g.setAttribute("clip-path", `url(#${id})`);
    const rings = [8.5, 17, 26].map((r) => ({ r, n: calm.ink("circle", { cx: 60, cy: 60, r: 0, fill: "none", stroke: "#2a1650", "stroke-width": 2 }) })),
      eye = calm.ink("circle", { cx: 60, cy: 60, r: 3.5, fill: "#1c0d38" });
    const DROP = 1.62,
      f = (t) => 1500 * clamp(t / 1) ** 3;
    return {
      hit: DROP + 0.15,
      end: 4.5,
      step(t) {
        K.old.setAttribute("opacity", 0);
        const k = clamp((t - 0.15) / 0.85),
          s = Math.max(0.001, 1 - k ** 2.2),
          a = f(t);
        S.set(a, a - f(t - 1 / 45), t < 1 ? 1 : 0, s);
        hub.setAttribute("r", 10 * (1 - 0.65 * k) * (1 - ss(1, 1.25, t)));
        dot.setAttribute("r", 4 * (1 - k));
        const u = t - DROP;
        K.sky = u < 0 ? mix(1, 0.12, ss(0.5, 1.15, t)) : mix(0.12, 1, ss(0, 1.2, u));
        if (u < 0) {
          const v = clamp((t - 1.2) / (DROP - 1.2));
          if (v > 0) {
            const y = mix(-14, 60, v * v);
            inkOf(
              K.pen,
              (() => {
                const p = new Path2D();
                p.ellipse(60, y, 1.7, 2.2 + 3 * v, 0, 0, TAU);
                return p;
              })(),
              "#e7defc",
              1,
            );
            glare(K.pen, 60, y, 9, "#c0a8f4", 0.7);
          }
        }
        const w = u <= 0 ? 0 : 39 * outQ(u / 0.95);
        front.setAttribute("r", w);
        if (w > 0 && w < 35)
          line(
            K.pen,
            Array.from({ length: 61 }, (_, j) => [60 + w * Math.cos((j / 60) * TAU), 60 + w * Math.sin((j / 60) * TAU)]),
            "#ffffff",
            1.6,
            0.85 * (1 - w / 35) + 0.1,
          );
        // rings settle like water: each overshoots a little less
        rings.forEach(({ r, n }, j) => {
          const v = u - 0.1 - j * 0.16;
          n.setAttribute("r", v <= 0 ? 0 : Math.max(0, r * spring(v, 0.95, 0.32)));
          n.setAttribute("stroke-opacity", ss(0, 0.2, v));
        });
        eye.setAttribute("r", u <= 0 ? 0 : Math.max(0, 3.5 * spring(u, 1.6, 0.35)));
        for (let j = 0; j < 4; j++) halo(K.pen, u - 0.35 - j * 0.3, "#c0a8f4", { from: 37, to: 90, w: 1.8 - j * 0.3, life: 1.5 });
        return {
          shapes: [{ path: RIM, line: 3, w: 1 }],
          rise: 0.04,
          turb: 0.04,
          radial: 0.2,
          fade: 3.4,
          emit: u < 0 ? 0 : 2.6 * hump(u, 0.6, 1, 2.2),
          front: 0.2,
        };
      },
    };
  },
];
