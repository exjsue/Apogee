// The five rank-ups of Jutsu, one scene each (see rank-motion.js). Drawn by hand for this app; nothing is fetched.

import {
  NONE,
  TAU,
  about,
  bolt3,
  boom,
  clamp,
  dice,
  disc,
  dot,
  dye,
  el,
  flat,
  glare,
  halo,
  inkOf,
  io,
  jagged,
  line,
  lit,
  mix,
  mixHex,
  outQ,
  pack,
  paint,
  poly,
  puff,
  see,
  sparks,
  spring,
  ss,
  swell,
  uid,
} from "../rank-kit.js";

const book = (K, g) => {
  const c = [...g.childNodes],
    cut = (cls, d) => el("path", d);
  const [rods, caps, letter] = c,
    half = (n, j) => {
      const x = n.cloneNode();
      x.setAttribute(
        "d",
        n
          .getAttribute("d")
          .match(/M[^Z]+Z/g)
          .filter((p) => +p.match(/M\S+ (\S+?)[HL]/)[1] < 60 === !j)
          .join(""),
      );
      return x;
    };
  const top = [half(rods, 0), half(caps, 0)],
    bot = [half(rods, 1), half(caps, 1)];
  rods.before(...top, ...bot);
  rods.remove();
  caps.remove();
  const T = pack(g, top),
    B = pack(g, bot),
    L = pack(g, [letter]),
    id = "page" + uid(),
    cp = el("clipPath", { id }),
    r = el("rect", { x: 20, y: 0, width: 80, height: 120 });
  cp.append(r);
  L.g.before(cp);
  const hold = el("g", { "clip-path": `url(#${id})` });
  L.g.before(hold);
  hold.append(L.g);
  return {
    T,
    B,
    L,
    g,
    letter,
    glyph: flat(letter.parentNode),
    // open: 1 is unrolled, 0 is shut with the rods touching
    roll(open, m = new DOMMatrix(), o = 1) {
      const y = 25.5 * (1 - open);
      T.set(m.multiply(new DOMMatrix().translate(0, y)));
      B.set(m.multiply(new DOMMatrix().translate(0, -y)));
      r.setAttribute("y", (34.5 + y).toFixed(2));
      r.setAttribute("height", Math.max(0, 51 * open).toFixed(2));
      see(g, o);
    },
  };
};
const sheet = (pen, open, color, o, m = new DOMMatrix()) => {
  if (o <= 0 || open <= 0) return;
  pen.save();
  pen.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  const h = 26 * open;
  pen.globalAlpha = o;
  const g = pen.createLinearGradient(0, 60 - h, 0, 60 + h);
  g.addColorStop(0, color + "66");
  g.addColorStop(0.5, color + "22");
  g.addColorStop(1, color + "66");
  pen.fillStyle = g;
  pen.fillRect(33, 60 - h, 54, 2 * h);
  pen.restore();
};
// draws only inside the letters
const inLetter = (pen, s, fn) => {
  const c = (inLetter.c ??= document.createElement("canvas")),
    x = c.getContext("2d");
  c.width = c.height = 480;
  x.setTransform(4, 0, 0, 4, 0, 0);
  fn(x);
  x.globalAlpha = 1;
  x.globalCompositeOperation = "destination-in";
  for (const q of s) {
    x.fillStyle = "#fff";
    x.font = `600 ${q.size}px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif`;
    x.textAlign = "center";
    x.fillText(q.text, 60, q.y);
  }
  pen.drawImage(c, 0, 0, 120, 120);
};
export default [
  // E to D: the scroll snaps shut, spins once in the air, and a brush writes the new letter.
  (K) => {
    const o = book(K, K.old),
      n = book(K, K.neu),
      q = dice(3),
      drops = sparks(12, 16, 60, 62, { speed: 55, life: 0.8 }),
      ST = [
        [
          [46, 42],
          [46, 78],
        ],
        [
          [46, 42],
          [60, 42],
          [72, 51],
          [72, 69],
          [60, 78],
          [46, 78],
        ],
      ],
      pts = [];
    for (const s of ST)
      for (let j = 0; j < s.length - 1; j++) for (let k = 0; k < 12; k++) pts.push([mix(s[j][0], s[j + 1][0], k / 12), mix(s[j][1], s[j + 1][1], k / 12)]);
    return {
      hit: 1.35,
      end: 3.4,
      step(t) {
        const { pen } = K,
          sh = io((t - 0.1) / 0.4),
          up = clamp((t - 0.5) / 0.62),
          y = -30 * 4 * up * (1 - up) * (t > 0.5 ? 1 : 0),
          m = about(60, 60, { dy: y, r: t > 0.5 ? 360 * io(up) : 0 }),
          op = t < 1.12 ? 0 : Math.max(0, Math.min(1.05, spring(t - 1.12, 1.6, 0.6)));
        o.roll(1 - sh, m, t < 1 ? 1 : 1 - ss(1, 1.12, t));
        n.roll(t < 1.12 ? 0 : op, m, ss(1, 1.12, t));
        sheet(pen, t < 1 ? 1 - sh : op, t < 1 ? "#a9bccf" : "#63e6a8", 0.55 * ss(0, 0.15, t) * (1 - ss(2.4, 3.1, t)), m);
        const w = clamp((t - 1.45) / 0.75);
        see(n.letter, ss(2.1, 2.2, t));
        if (w > 0 && t < 2.4) {
          const k = Math.max(1, Math.floor(pts.length * io(w)));
          const e = 1 - ss(2.15, 2.4, t);
          pen.globalAlpha = e;
          inLetter(pen, n.glyph, (x) => {
            for (let j = 0; j < k; j++) dot(x, ...pts[j], 6 + 0.8 * Math.sin(j * 0.7), "#63e6a8", 1);
          });
          pen.globalAlpha = 1;
          const [x, yy] = pts[Math.min(pts.length - 1, k)],
            b = 1 - ss(2.2, 2.35, t);
          if (w < 1 || b > 0) {
            pen.save();
            pen.translate(x + 18 * ss(2.15, 2.35, t), yy - 22 * ss(2.15, 2.35, t));
            pen.rotate(0.5 + 0.12 * Math.sin(t * 16));
            inkOf(
              pen,
              poly([
                [0, 2],
                [-3.4, -7],
                [3.4, -7],
              ]),
              "#1d2b26",
              b,
            );
            inkOf(
              pen,
              poly([
                [-3.4, -7],
                [3.4, -7],
                [2.4, -10],
                [-2.4, -10],
              ]),
              "#e8dcc0",
              b,
            );
            inkOf(
              pen,
              poly([
                [-1.6, -10],
                [1.6, -10],
                [1.2, -38],
                [-1.2, -38],
              ]),
              "#a9825a",
              b,
            );
            pen.restore();
          }
        }
        drops(pen, t - 1.5, "#9ff5cc");
        return NONE;
      },
    };
  },
  // D to C: water jutsu. The letter melts into a rising tide, the wave breaks, and C is left standing.
  (K) => {
    const o = book(K, K.old),
      n = book(K, K.neu),
      q = dice(19),
      dr = Array.from({ length: 30 }, () => ({ x: 40 + q() * 40, at: q() * 0.6, s: 0.8 + q() * 1.5 })),
      spray = sparks(8, 46, 60, 44, { speed: 95, up: 0.9, life: 1 }),
      L = K.set.hue[1];
    return {
      hit: 1.5,
      end: 3.8,
      step(t) {
        const { pen } = K,
          CR = 1.42,
          rise = ss(0.35, CR, t),
          drain = ss(CR + 0.2, 2.7, t),
          lvl = t < CR ? mix(98, 28, rise) : mix(28, 98, drain),
          amp = mix(1.5, 7, rise) * (1 - drain * 0.85),
          face = [];
        o.roll(1);
        n.roll(1);
        see(K.old, 1);
        see(K.neu, 1);
        dye(K, K.old, ss(0.3, 1.4, t));
        const mel = ss(0.15, 0.9, t);
        o.L.set(
          new DOMMatrix()
            .translate(0, 86)
            .scale(1 + 0.12 * mel, 1 - 0.62 * mel)
            .translate(0, -86)
            .translate(0, 8 * mel),
          1 - ss(0.6, 1.1, t),
        );
        see(o.T.g, t < CR ? 1 : 0);
        see(o.B.g, t < CR ? 1 : 0);
        see(n.T.g, t < CR ? 0 : 1);
        see(n.B.g, t < CR ? 0 : 1);
        n.L.set(new DOMMatrix(), t > CR ? 1 : 0);
        for (const d of dr) {
          const v = t - 0.2 - d.at;
          if (v > 0 && v < 0.6 && t < 1.3) dot(pen, d.x, 66 + 110 * v * v, d.s, mixHex(L[0], "#62cdff", ss(0.2, 0.8, t)), 1 - v / 0.6);
        }
        const wave = (ph, off, col, op) => {
          const p = [];
          for (let x = 6; x <= 114; x += 2) p.push([x, lvl + off + Math.sin(x * 0.075 + t * 4.6 + ph) * amp + Math.sin(x * 0.17 - t * 7 + ph) * amp * 0.35]);
          if (op > 0) {
            const z = new Path2D();
            z.addPath(disc(60, 60, 50));
            pen.save();
            pen.clip(z);
            inkOf(pen, poly([[6, 130], ...p, [114, 130]]), col, op);
          }
          line(pen, p, "#e6f8ff", 0.9, op * 0.7);
          if (op > 0) pen.restore();
          return p;
        };
        if (t < 3)
          for (const [a, b, c, d] of [
            [2.2, -5, "#1f6bf2", 0.45],
            [0.9, -2, "#3f9bff", 0.5],
            [0, 1, "#62cdff", 0.42],
          ])
            wave(a, b, c, d * ss(0.25, 0.5, t) * (1 - ss(2.5, 3, t)));
        for (const d of dr) {
          const v = (t * 0.9 + d.at * 1.6) % 1,
            y = mix(104, lvl + 4, v);
          if (rise > 0.2 && drain < 0.7) dot(pen, d.x + Math.sin(v * 9 + d.s * 9) * 2, y, d.s * 0.8, "#e6f8ff", 0.4 * Math.sin(v * Math.PI));
        }
        spray(pen, t - CR + 0.05, "#c9eeff");
        const s = t - CR - 0.4;
        if (s > 0) {
          for (let j = 0; j < 4; j++) {
            const v = s - j * 0.23;
            if (v > 0 && v < 0.5) dot(pen, 47 + j * 8, 77 + 90 * v * v, 1.5, "#a5ddff", 1 - v / 0.5);
          }
        }
        return { shapes: [], fade: 4, emit: 0 };
      },
    };
  },
  // C to B: lightning jutsu. A thousand birds climb the rods, meet at the letter, and burn a new one in.
  (K) => {
    const o = book(K, K.old),
      n = book(K, K.neu),
      HIT = 1.45,
      ANCH = [
        [30, 30],
        [90, 30],
        [30, 90],
        [90, 90],
        [60, 28],
        [60, 92],
      ];
    return {
      hit: HIT,
      end: 3.6,
      step(t) {
        const { pen } = K,
          ch = ss(0.1, 1.3, t),
          u = t - HIT,
          f = Math.floor(t / 0.045);
        o.roll(1, new DOMMatrix(), u < 0 ? 1 : 0);
        n.roll(1, new DOMMatrix(), u < 0 ? 0 : 1);
        if (u < 0) o.L.set(about(60, 60, { dx: Math.sin(t * 88) * 0.9 * ch, dy: Math.cos(t * 73) * 0.7 * ch, s: 1 - 0.1 * ch }));
        else n.L.set(about(60, 60, { s: 1 + 0.35 * Math.exp(-u * 9) }));
        K.sky = u < 0 ? mix(1, 0.18, ch) : mix(1.2, 1, ss(0, 0.5, u));
        const r = dice(f + 9),
          on = u < 0 ? ch : Math.exp(-u * 2.2);
        ANCH.forEach((a, j) => {
          if ((r() > 0.25 + 0.75 * on && u < 0) || u > 1.4 || (u > 0 && r() > on)) return;
          const b = u < 0 ? [60 + (r() - 0.5) * 20, 60 + (r() - 0.5) * 24] : [60 + (r() - 0.5) * 110, 60 + (r() - 0.5) * 110];
          bolt3(
            pen,
            jagged(f * 7 + j, u < 0 ? a : [60 + (r() - 0.5) * 26, 60 + (r() - 0.5) * 30], b, 0.55, 5),
            0.5 + 0.9 * on * r(),
            clamp(on * 1.3),
            "#7431e6",
            "#b08cff",
          );
          if (u < 0) glare(pen, ...a, 8, "#b9a0ff", on);
        });
        // short crackle running along the rods
        for (let j = 0; j < 4; j++) {
          const x = 32 + r() * 50,
            y = r() < 0.5 ? 30 : 90;
          line(pen, jagged(f + j * 31, [x, y - 3], [x + 8, y + 3], 0.9, 3), "#e9deff", 0.7, clamp(on * 1.2));
        }
        glare(pen, 60, 60, 18 + 26 * ch, "#9a7bff", u < 0 ? 0.55 * ch * (0.75 + 0.25 * Math.sin(t * 61)) : 0);
        if (u > 0) {
          const bright = swell(u, 3.2);
          paint(pen, n.glyph, about(60, 60, { s: 1 + 0.35 * Math.exp(-u * 9) }), "#ffffff", bright);
          glare(pen, 60, 60, 84, "#c9b0ff", swell(u, 5));
          bolt3(pen, jagged(5, [66, -50], [60, 42], 0.3, 6), 2.6, ss(0, 0.06, u) * (1 - ss(0.1, 0.34, u)), "#7431e6", "#c9b0ff");
          halo(pen, u, "#d9c8ff", { from: 20, to: 64, w: 2.4, life: 0.6 });
          K.jolt = 3.4 * Math.exp(-u * 10) * Math.cos(u * 42);
        }
        return {
          shapes: u > 0 ? lit(n.glyph, new DOMMatrix(), 1) : [],
          rise: 0.08,
          turb: 0.2,
          radial: 0.9 * boom(u, 3),
          fade: 3,
          emit: 6 * boom(u, 2),
          front: 0.2,
        };
      },
    };
  },
  // B to A: a sphere of spinning chakra. It grinds the letter down, swells, and turns to gold.
  (K) => {
    const o = book(K, K.old),
      n = book(K, K.neu),
      q = dice(27),
      ARC = Array.from({ length: 26 }, () => ({
        t: (q() - 0.5) * 2.8,
        p: q() * TAU,
        l: 0.7 + q() * 1.5,
        s: (q() < 0.5 ? -1 : 1) * (8 + q() * 9),
        r: 0.55 + q() * 0.45,
        w: 0.5 + q() * 0.9,
      })),
      HIT = 1.75;
    return {
      hit: HIT,
      end: 4,
      step(t) {
        const { pen } = K,
          g = io((t - 0.15) / 0.95),
          u = t - HIT,
          R = u < 0 ? mix(2, 25, g) * (1 + 0.03 * Math.sin(t * 38)) * (1 - 0.3 * ss(1.45, HIT, t)) : 0,
          gold = ss(1.1, HIT, t);
        see(K.old, u < 0 ? 1 : 0);
        see(K.neu, 1);
        o.roll(1);
        n.roll(1);
        see(K.neu, u < 0 ? 0 : 1);
        o.L.set(about(60, 60, { r: 420 * g * g, s: 1 - 0.95 * ss(0.25, 1.1, t) }), 1 - ss(0.8, 1.15, t));
        if (u < 0 && t > 1.2) {
          const pull = ss(1.2, HIT, t);
          o.T.set(new DOMMatrix().translate(0, 4 * pull));
          o.B.set(new DOMMatrix().translate(0, -4 * pull));
        }
        if (R > 0) {
          const c1 = mixHex("#5cc3ff", "#ffc93d", gold),
            c2 = mixHex("#e4f7ff", "#fff6d2", gold);
          glare(pen, 60, 60, R * 2.3, c1, 0.75);
          pen.save();
          const gr = pen.createRadialGradient(60 - R * 0.2, 60 - R * 0.25, 0, 60, 60, R);
          gr.addColorStop(0, "#ffffff");
          gr.addColorStop(0.35, c2 + "cc");
          gr.addColorStop(0.8, c1 + "88");
          gr.addColorStop(1, c1 + "dd");
          pen.fillStyle = gr;
          pen.fill(disc(60, 60, R));
          for (const a of ARC) {
            const pts = [];
            for (let j = 0; j <= 12; j++) {
              const th = a.p + t * a.s + (a.l * j) / 12,
                x = Math.cos(th) * a.r * R,
                z = Math.sin(th) * a.r * R * 0.32;
              pts.push([60 + x * Math.cos(a.t) - z * Math.sin(a.t), 60 + x * Math.sin(a.t) + z * Math.cos(a.t)]);
            }
            line(pen, pts, "#ffffff", a.w, 0.85);
          }
          pen.restore();
          // wind pulled in around it
          for (let j = 0; j < 10; j++) {
            const v = (t * 1.5 + j * 0.1) % 1,
              r = mix(R + 26, R + 1, v),
              a = j * 2.4 + v * 3;
            line(
              pen,
              Array.from({ length: 9 }, (_, k) => [60 + (r + k * 0.6) * Math.cos(a - k * 0.09), 60 + (r + k * 0.6) * Math.sin(a - k * 0.09)]),
              c2,
              0.8,
              0.7 * Math.sin(v * Math.PI) * g,
            );
          }
        }
        if (u > 0) {
          n.L.set(about(60, 60, { s: Math.max(0.01, spring(u, 1.5, 0.5)), r: -160 * Math.exp(-u * 5) }));
          const k = outQ(u / 0.8);
          for (let j = 0; j < 9; j++) {
            const a = (j / 9) * TAU + u * 3 * (1 - k) + 1.6 * k;
            line(
              pen,
              Array.from({ length: 14 }, (_, i) => {
                const r = 12 + ((20 + 44 * k) * i) / 13;
                return [60 + r * Math.cos(a + i * 0.075), 60 + r * Math.sin(a + i * 0.075)];
              }),
              "#ffe9a0",
              2.2 * (1 - u / 0.8),
              1 - u / 0.8,
            );
          }
          glare(pen, 60, 60, 76, "#ffdf7a", swell(u, 4));
          for (const [p, s] of [
            [n.T, -1],
            [n.B, 1],
          ])
            p.set(new DOMMatrix().translate(0, s * 9 * Math.exp(-u * 7) * Math.cos(u * 17)));
          K.jolt = 3 * Math.exp(-u * 9);
        }
        return {
          shapes: [{ path: disc(60, 60, Math.max(1, R)), w: u < 0 ? 0.7 : 0 }, ...lit(n.glyph, new DOMMatrix(), u > 0 ? 1 : 0)],
          swirl: u < 0 ? 1.8 * g : 2.2 * Math.exp(-u * 2.2),
          radial: u > 0 ? 1 * Math.exp(-u * 3) : -0.1,
          rise: 0.03,
          turb: 0.06,
          fade: 2.8,
          emit: u < 0 ? 4 * g : 6 * Math.exp(-u * 1.8),
          front: 0.2,
          lit: mixHex("#8fd8ff", "#ffe07a", gold),
          deep: mixHex("#1f6bf2", "#e08e00", gold),
        };
      },
    };
  },
  // A to S: forbidden. The scroll slams shut, a summoning seal burns outward, and S comes up out of the smoke.
  (K) => {
    const o = book(K, K.old),
      n = book(K, K.neu),
      q = dice(33),
      SL = 0.5,
      HIT = 2.05,
      smoke = puff(14, 34, 60, 64, { r: 19, spread: 46, life: 1.15 }),
      arms = Array.from({ length: 8 }, (_, j) => {
        const a = (j / 8) * TAU + 0.2,
          m = [];
        for (let k = 0; k < 7; k++)
          m.push({ r: 15 + k * 6.2, z: Array.from({ length: 4 }, () => [(q() - 0.5) * 4.6, (q() - 0.5) * 4.6, (q() - 0.5) * 4.6, (q() - 0.5) * 4.6]) });
        return { a, m };
      });
    return {
      hit: HIT + 0.05,
      end: 4.7,
      step(t) {
        const { pen } = K,
          sh = clamp((t - 0.12) / 0.36) ** 3,
          u = t - HIT,
          s = t - SL;
        o.roll(1 - sh, about(60, 60, { dy: s > 0 ? 0 : -5 * Math.sin(clamp(t / SL) * Math.PI) }), u < 0.05 ? 1 - ss(1.75, 2, t) * 0.6 : 0);
        K.jolt = 3 * boom(s, 12);
        K.sky = u < 0 ? mix(1, 0.12, ss(0.4, 1.1, t)) : mix(0.12, 1, ss(0, 1, u));
        const o2 = 1 - ss(-0.02, 0.4, u),
          pulse = 1 + 0.35 * Math.max(0, Math.sin((t - 1.35) * 13)) * (t > 1.35 ? 1 : 0);
        if (s > 0 && o2 > 0) {
          const g = ss(0, 1.05, s),
            red = mixHex("#ff3b55", "#ffb0b8", (pulse - 1) * 2);
          pen.save();
          pen.translate(60, 60);
          pen.scale(1, 0.94);
          pen.rotate(0.25 * s);
          pen.translate(-60, -60);
          for (const [r, w, at] of [
            [12, 1.3, 0],
            [36, 0.9, 0.35],
            [57, 1.5, 0.6],
          ]) {
            const k = io((s - at) / 0.45);
            if (k > 0)
              line(
                pen,
                Array.from({ length: 61 }, (_, j) => {
                  const a = -TAU / 4 + (j / 60) * TAU * k;
                  return [60 + r * Math.cos(a), 60 + r * Math.sin(a)];
                }),
                red,
                w * pulse,
                o2,
              );
          }
          for (const { a, m } of arms)
            m.forEach((c, k) => {
              const v = ss(0.06 + k * 0.13, 0.2 + k * 0.13, s);
              if (v <= 0) return;
              pen.save();
              pen.translate(60 + c.r * Math.cos(a), 60 + c.r * Math.sin(a));
              pen.rotate(a + TAU / 4);
              for (const [x0, y0, x1, y1] of c.z)
                line(
                  pen,
                  [
                    [x0, y0],
                    [x1, y1],
                  ],
                  red,
                  0.85,
                  v * o2,
                );
              pen.restore();
            });
          pen.restore();
          glare(pen, 60, 60, 70 * g, "#ff2340", 0.4 * o2 * pulse);
        }
        smoke(pen, u + 0.08, "#f3e4e4", 1);
        const w = u - 0.12,
          sc = w <= 0 ? 0 : spring(w, 1.25, 0.5),
          op = Math.max(0, Math.min(1.06, spring(w - 0.12, 1.4, 0.6)));
        n.roll(op, about(60, 60, { s: mix(0.6, 1, Math.min(1.1, sc)), dy: 18 * (1 - Math.min(1, sc)) }), w > 0 ? ss(0, 0.1, w) : 0);
        const v = w - 0.6;
        n.L.set(about(60, 60, { s: v < -0.2 ? 0.001 : v < 0 ? mix(2.4, 1, ((v + 0.2) / 0.2) ** 2) : 1 - 0.08 * Math.exp(-v * 12) }), v > -0.2 ? 1 : 0);
        if (v > 0) {
          glare(pen, 60, 60, 46, "#ffc23d", 0.8 * swell(v, 4));
          halo(pen, v, "#ffd98a", { from: 22, to: 66, w: 2 });
          K.jolt = 2.4 * Math.exp(-v * 11);
        }
        return {
          shapes: v > 0 ? lit(n.glyph, new DOMMatrix(), 1) : [],
          rise: 0.26,
          turb: 0.2,
          fade: 2.4,
          emit: v > 0 ? 6 * (1 - ss(0.4, 1.1, v)) : 0,
          radial: 0.6 * boom(v, 4),
          front: 0.16,
          lit: "#ff5a4a",
          deep: "#a50d22",
        };
      },
    };
  },
];
