// The five rank-ups of the Meme set, one scene each (see rank-motion.js). The faces are the app's own drawings, after no real
// person; nothing is fetched.

import { TAU, boom, clamp, dice, disc, glare, halo, hump, inkOf, io, line, mix, mixHex, outQ, poly, puff, see, sparks, spring, ss } from "../rank-kit.js";
import { BUSTS, FIT, TONES, bodyOf, edged, hair, headOf, locks, who } from "../rank-busts.js";

const between = (a, b, k) => Object.fromEntries(Object.keys(a).map((name) => [name, mix(a[name], b[name], k)]));
const blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((name) => [name, mixHex(a[name], b[name], clamp(k))]));
const X = (x) => FIT.x + x * FIT.s,
  Y = (y) => FIT.y + y * FIT.s; // a place on a face, on the icon

// Both faces of a step and what is between them.
function pair(i) {
  const side = who(),
    looks = [hair(i - 1, side), hair(i, side)],
    cache = new Map(), // the hair never changes shape, so its outlines are kept
    pathOf = (d) => {
      if (!cache.has(d)) cache.set(d, new Path2D(d));
      return cache.get(d);
    },
    strands = looks.flatMap((look) => { const { behind, over } = locks(look); return [...behind, ...over].map(({ d }) => d); }),
    kept = new Set(strands);
  return {
    from: BUSTS[side][i - 1],
    to: BUSTS[side][i],
    // p: the numbers of the face. c: its colours. cut: how far the hair has changed. rough: how much is left of spots and stubble.
    // x, r: the head's shift and turn about the neck. lift: how far the hair is off the head. done: for a haircut, how far the new
    // hair has come from the left.
    draw(pen, p, c, { cut = 0, o = 1, rough = 1 - cut, x = 0, r = 0, lift = 0, done = null } = {}) {
      if (o <= 0.004) return;
      const parts = done === null ? [[looks[0], Math.min(1, 2 - 2 * cut)], [looks[1], Math.min(1, 2 * cut)]] : [[looks[0], done < 1 ? 1 : 0, false], [looks[1], done > 0 ? 1 : 0, true]],
        head = (all, more = {}) => all.map((one) => ({ ...one, ...more, head: true, dy: p.dy })),
        hairs = parts.filter(([, part]) => part > 0).map(([look, part, fresh]) => ({ ...locks(look, part), fresh })),
        layers = [
          ...hairs.flatMap(({ behind, fresh }) => head(behind, { fresh })),
          ...bodyOf(p),
          ...head(headOf(p, looks[0], rough)),
          ...hairs.flatMap(({ over, fresh }) => head(over, { fresh, up: lift })),
        ];
      pen.save();
      pen.translate(FIT.x, FIT.y);
      pen.scale(FIT.s, FIT.s);
      pen.lineCap = pen.lineJoin = "round";
      const edge = mix(16, 104, done ?? 0);
      for (const one of edged(layers)) {
        pen.save();
        if (one.head) {
          pen.translate(60 + x, 84);
          pen.rotate(r);
          pen.translate(-60, p.dy - 84 - (one.up ?? 0));
        }
        if (one.fresh !== undefined && done > 0 && done < 1) {
          const half = new Path2D();
          if (one.fresh) half.rect(0, -20, edge, 160);
          else half.rect(edge, -20, 160, 160);
          pen.clip(half);
        }
        const path = kept.has(one.d) ? pathOf(one.d) : new Path2D(one.d);
        pen.globalAlpha = clamp(o * (one.o ?? 1));
        if (one.fill) { pen.fillStyle = c[one.fill]; pen.fill(path); }
        if (one.line) { pen.strokeStyle = c[one.line]; pen.lineWidth = one.w; pen.stroke(path); }
        pen.restore();
      }
      pen.restore();
    },
    // Its outline as a shape that glows.
    shape(p, cut) {
      const path = new Path2D(),
        fit = new DOMMatrix([FIT.s, 0, 0, FIT.s, FIT.x, FIT.y]),
        head = fit.translate(0, p.dy),
        { behind, over } = locks(looks[cut < 0.5 ? 0 : 1]);
      for (const { d, solid } of bodyOf(p)) if (solid) path.addPath(new Path2D(d), fit);
      for (const { d, solid } of [...headOf(p), ...behind, ...over]) if (solid) path.addPath(pathOf(d), head);
      return path;
    },
  };
}
// At the end the icon itself takes over in one frame. Faded, the coloured edge would show through the layers over it.
const settle = (K, t, from) => {
  see(K.old, 0);
  see(K.neu, t >= from ? 1 : 0);
  return t >= from ? 0 : 1;
};
const RISE = { rise: 0.2, turb: 0.13, fade: 3, front: 0.1 };
const shut = (p, k) => { p.eyeH *= 1 - 0.94 * k; p.browY += 1.6 * k; };

export default [
  // Sub 3 to Sub 5: a bucket of water in the face. The head shakes it off like a wet dog, and the spots and the stubble are gone.
  (K) => {
    const B = pair(1),
      WET = 0.62,
      SHAKE = 1.2,
      FIN = 3.1,
      q = dice(19),
      drops = Array.from({ length: 46 }, () => {
        const left = q() < 0.5 ? -1 : 1;
        return { at: SHAKE + 0.05 + q() * 0.75, x: 60 + left * (14 + q() * 6), y: 36 + q() * 34, vx: left * (45 + q() * 75), vy: -20 - q() * 55, s: 0.9 + q() * 1.5 };
      }),
      splash = [44, 60, 76].map((x, j) => sparks(5 + j, 16, x, 36, { speed: 74, up: 1, life: 0.75 })),
      trickles = Array.from({ length: 7 }, (_, j) => ({ x: 36 + j * 8 + q() * 4, at: q() * 0.2, w: 2.4 + q() * 2.6 }));
    return {
      hit: SHAKE + 0.45,
      end: 3.9,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          v = t - SHAKE,
          swing = v <= 0 ? 0 : ss(0, 0.12, v) * (1 - ss(0.55, 1.0, v)),
          k = ss(0.1, 0.75, v),
          p = between(B.from, B.to, k),
          c = blend(TONES[0], TONES[1], k),
          gasp = hump(t - WET + 0.04, 0.12, 0.35, 0.8),
          cold = hump(t - WET, 0.12, 0.5, 1);
        shut(p, Math.max(hump(t - WET + 0.06, 0.08, SHAKE - WET + 0.7, SHAKE - WET + 1.0), hump(t - 0.2, 0.06, 0.08, 0.17)));
        p.lookY = -1.6 * hump(t - 0.3, 0.12, 0.2, 0.34); // sees it coming
        p.gape += 1.8 * gasp;
        p.dy += 2.4 * gasp;
        c.p = mixHex(c.p, "#9fd0f5", 0.35 * cold);
        B.draw(pen, p, c, { o: rest, cut: ss(0.25, 0.7, v), rough: 1 - ss(0.05, 0.4, v), x: 8.5 * swing * Math.sin(v * 27), r: 0.1 * swing * Math.sin(v * 27 - 0.7) });
        // The water: a sheet that falls, breaks on the head and runs off.
        const fall = t - WET + 0.24,
          front = mix(-26, 128, clamp(fall / 0.62) ** 1.4),
          back = mix(-60, 128, clamp((fall - 0.26) / 0.62) ** 1.5);
        if (fall > 0 && back < 122) {
          const wave = (n, y, s) => Array.from({ length: 41 }, (_, j) => { const m = (s > 0 ? j : 40 - j) / 40, side = 1 - (2 * m - 1) ** 4; return [25 + m * 70, y - s * 14 * (1 - side) + 5 * Math.sin(m * 11 + n) + 3 * Math.sin(m * 23 + n * 2 + t * 9)]; });
          pen.save();
          pen.clip(disc(60, 60, 58));
          inkOf(pen, poly([...wave(1, back, 1), ...wave(2, front, -1)]), "#57aef2", 0.7);
          for (const w of trickles) line(pen, [[w.x, back + 14 + w.at * 60], [w.x + 1.5, Math.max(back + 14 + w.at * 60, front - 14 - w.w * 3)]], "#d7efff", w.w, 0.5 * ss(16, 40, front - back));
          pen.restore();
        }
        for (const one of splash) one(pen, t - WET - 0.02, "#a9dcff");
        for (const d of drops) {
          const u = t - d.at;
          if (u < 0 || u > 0.7) continue;
          inkOf(pen, disc(d.x + d.vx * u, d.y + d.vy * u + 110 * u * u, d.s * (1 - 0.5 * u)), "#8fd0ff", 0.9 * (1 - ss(0.4, 0.7, u)));
        }
        for (const [x, y, at] of [[44, 45, 1.15], [75, 56, 1.35], [68, 34, 1.55]]) {
          const w = (v - at) / 0.5;
          if (w > 0 && w < 1) glint(pen, x, y, 7 * Math.sin(Math.PI * w), Math.sin(Math.PI * w));
        }
        K.jolt = 1.6 * boom(t - WET - 0.05, 9) * Math.cos((t - WET) * 34);
        K.sky = 1 + 0.25 * k;
        const l = hump(v - 0.55, 0.3, 0.7, 1.5);
        return { ...RISE, shapes: [{ path: B.shape(p, 1), w: l }], radial: 0.1, emit: 2.4 * l };
      },
    };
  },
  // Sub 5 to LTN: the bowl cut. A bowl lands on the head, the scissors go round it, and off it comes.
  (K) => {
    const B = pair(2),
      BOWL = 0.5,
      SNIPS = [0.95, 1.35, 1.75],
      SPOTS = [[33, 53, 0.35], [57, 57, 1.0], [87, 53, 2.8]],
      POP = 2.2,
      FIN = 3.4,
      RIM = 44, // where its edge sits, on the icon
      q = dice(17),
      tufts = SNIPS.map((_, j) => Array.from({ length: 13 }, () => ({ x: [40, 60, 80][j] + (q() - 0.5) * 18, y: RIM + 3 + q() * 8, vx: (q() - 0.5) * 46, vy: -26 * q(), s: 1.8 + q() * 2.8, r: q() * 6, w: (q() - 0.5) * 12, l: 0.7 + q() * 0.4 })));
    return {
      hit: POP + 0.05,
      end: 4.2,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - POP,
          land = t - BOWL,
          done = SNIPS.reduce((sum, at) => sum + io((t - at) / 0.2) / 3, 0),
          k = u <= 0 ? 0 : spring(u, 1.6, 0.55),
          p = between(B.from, B.to, 0.3 * done + 0.7 * k),
          c = blend(TONES[1], TONES[2], ss(-0.02, 0.4, u)),
          bonk = land > 0 ? Math.exp(-land * 8) * Math.sin(land * 24) : 0;
        p.dy += 3 * bonk + 1.2 * SNIPS.reduce((sum, at) => sum + (t > at ? Math.exp(-(t - at) * 12) * Math.sin((t - at) * 30) : 0), 0);
        p.lookY = -1.7 * hump(t - 0.12, 0.15, 0.35, 0.55);
        p.lookX = 1.7 * (hump(t - 1.18, 0.12, 1.3, 1.5) - hump(t - 0.75, 0.12, 0.3, 0.5));
        shut(p, Math.max(hump(land + 0.03, 0.05, 0.12, 0.26), hump(u - 0.5, 0.06, 0.08, 0.17)));
        p.gape += 1.2 * hump(land, 0.06, 0.2, 0.4);
        B.draw(pen, p, c, { o: rest, done, rough: 1 - done, lift: u > 0 ? 3.2 * Math.exp(-u * 6) * Math.abs(Math.sin(u * 15)) : 0 });
        tufts.forEach((all, j) => {
          const v = t - SNIPS[j];
          if (v <= 0) return;
          for (const h of all) {
            if (v > h.l) continue;
            const a = h.r + h.w * v,
              [x, y] = [h.x + h.vx * v + 2.5 * Math.sin(v * 9 + h.r), h.y + h.vy * v + 105 * v * v],
              [cx, sx] = [Math.cos(a) * h.s, Math.sin(a) * h.s];
            inkOf(pen, poly([[x - cx, y - sx], [x + sx * 0.45, y - cx * 0.45], [x + cx, y + sx]]), TONES[1].x, 1 - ss(h.l * 0.55, h.l, v));
          }
        });
        // The bowl.
        const drop = clamp((t - 0.16) / (BOWL - 0.16)),
          away = Math.max(0, u + 0.02),
          by = (t < BOWL ? -62 * (1 - drop * drop) : 2.4 * bonk) + (p.dy - B.from.dy) * 0.5 - 170 * away + 130 * away * away,
          show = ss(0.16, 0.26, t) * (1 - ss(0.3, 0.55, away));
        if (show > 0) {
          pen.save();
          pen.translate(60 + 46 * away, RIM + by);
          pen.rotate(3.4 * away + 0.04 * bonk);
          pen.globalAlpha = show;
          pen.lineJoin = "round";
          pen.strokeStyle = "#0f1b2e";
          pen.lineWidth = 1.4;
          const dome = new Path2D("M-24 0C-24 -17 -14 -25 0 -25C14 -25 24 -17 24 0Z");
          pen.fillStyle = "#dfe7f0";
          pen.fill(dome);
          pen.fillStyle = "#a9b8ca";
          pen.fill(new Path2D("M24 0C24 -17 14 -25 2 -25C12 -20 15 -10 14 0Z"));
          pen.fillStyle = "#ffffff";
          pen.fill(new Path2D("M-18 -5C-17 -13 -13 -18 -7 -20C-11 -15 -13 -11 -13.500 -5Z"));
          pen.stroke(dome);
          const rim = new Path2D();
          rim.roundRect(-27, -2.2, 54, 5, 2.4);
          pen.fillStyle = "#8fb8ea";
          pen.fill(rim);
          pen.stroke(rim);
          const foot = new Path2D();
          foot.roundRect(-8, -28.500, 16, 4, 1.5);
          pen.fillStyle = "#c5d2e0";
          pen.fill(foot);
          pen.stroke(foot);
          pen.restore();
        }
        const seen = ss(0.55, 0.75, t) * (1 - ss(-0.25, -0.02, u));
        if (seen > 0) {
          let at = [14, 40, 0.1];
          SPOTS.forEach((spot, j) => {
            const start = j ? SNIPS[j - 1] + 0.1 : 0.55,
              w = io((t - start) / (SNIPS[j] - start - 0.05));
            at = at.map((v, n) => mix(v, spot[n], w));
          });
          at[0] += 26 * outQ((u + 0.3) / 0.4) * (u > -0.3 ? 1 : 0);
          scissors(pen, ...at, 0.03 + 0.42 * ss(0, 0.14, Math.min(...SNIPS.map((s) => Math.abs(t - s)))), seen);
        }
        halo(pen, u, "#a9cdf7", { from: 26, to: 60, w: 1.8 });
        glare(pen, 60, 50, 44, "#dcebff", 0.55 * boom(u, 6));
        K.jolt = (land > 0 ? 2.6 * Math.exp(-land * 12) * Math.cos(land * 40) : 0) + (u > 0 ? 1.2 * Math.exp(-u * 12) * Math.cos(u * 40) : 0);
        const l = hump(u, 0.3, 0.8, 1.8);
        return { ...RISE, shapes: [{ path: B.shape(p, 1), w: l }], radial: 0.3 * boom(u, 5), emit: 3.2 * l };
      },
    };
  },
  // LTN to MTN: deep concentration. A line of light runs down both sides of the jaw and meets at the chin; the jaw is sharper where it has passed.
  (K) => {
    const B = pair(3),
      START = 0.5,
      MEET = 1.6,
      FIN = 3.2,
      S = sparks(24, 34, X(60), Y(80), { speed: 82, life: 0.7, up: 0.3 });
    return {
      hit: MEET + 0.1,
      end: 4,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - MEET,
          run = io((t - START) / (MEET - START)),
          set = u <= 0 ? 0 : spring(u, 1.5, 0.5),
          p = between(B.from, B.to, set),
          hum = hump(t - 0.3, 0.3, 1.1, 1.35);
        // The jaw goes first, the rest follows when the lines meet.
        for (const name of ["jaw", "tip", "soft", "jawY", "chin", "cheek"]) p[name] = mix(B.from[name], B.to[name], mix(0.8 * run, 1, clamp(set)) + (set > 1 ? set - 1 : 0));
        p.dy -= 2.2 * hump(t - 0.35, 0.8, 1.15, 1.7);
        shut(p, 0.75 * hum);
        p.browTilt -= 2.4 * hum;
        p.mouthW -= 1.6 * hum;
        const cut = io((u - 0.1) / 0.5),
          reach = 80 * outQ((u + 0.02) / 0.75),
          tremble = 0.5 * hum * Math.sin(t * 80);
        if (u < 0.75) B.draw(pen, p, TONES[2], { cut, x: tremble });
        // The new colour spreads from the chin.
        if (u > -0.02) {
          pen.save();
          pen.clip(disc(X(60), Y(p.chin), reach + (u > 0.7 ? 60 : 0)));
          B.draw(pen, p, TONES[3], { o: rest, cut });
          pen.restore();
        }
        const edge = [[60 - p.cheek - 0.4, 54], [60 - p.cheek, 57], [60 - p.jaw, p.jawY], [60 - p.tip, p.chin], [60, p.chin + 0.3]].map(([x, y]) => [X(x), Y(y + p.dy)]),
          tail = ss(0.05, 0.6, u);
        for (const s of [1, -1]) {
          const pts = partOf(s === 1 ? edge : edge.map(([x, y]) => [2 * X(60) - x, y]), tail, run);
          if (pts.length < 2) continue;
          const o = ss(START, START + 0.1, t) * (1 - ss(0.35, 0.65, u));
          line(pen, pts, "#12b886", 8, o * 0.35);
          line(pen, pts, "#0ca678", 4.2, o * 0.95);
          line(pen, pts, "#f1fffa", 1.8, o);
          const [x, y] = pts[pts.length - 1];
          glare(pen, x, y, 13, "#2fe0ac", o * (1 - ss(0, 0.2, u)));
          glint(pen, x, y, 6 * o * (1 - ss(0, 0.2, u)), 1);
        }
        S(pen, u, "#d9fff4");
        glare(pen, X(60), Y(p.chin), 40, "#8ff5d6", 0.8 * boom(u, 6));
        halo(pen, u, "#7fe8c6", { from: 10, to: 60, w: 2 });
        K.jolt = u > 0 ? 2 * Math.exp(-u * 11) * Math.cos(u * 38) : 0;
        K.sky = 1 - 0.3 * hump(t - 0.3, 0.6, 1.1, 1.35) + 0.35 * boom(u, 4);
        const l = hump(u, 0.25, 0.8, 1.9);
        return { ...RISE, shapes: [{ path: B.shape(p, cut), w: l }], radial: 0.6 * boom(u, 5), emit: 4 * l };
      },
    };
  },
  // MTN to HTN: three squats under a loaded bar, redder in the face each time. After the last the bar is dropped and the hair goes up.
  (K) => {
    const B = pair(4),
      REPS = [0.45, 1.15, 1.85], // where each starts to go down
      LONG = 0.6,
      TOP = REPS[2] + LONG,
      FIN = 3.75,
      S = [14, 106].map((x) => sparks(41 + x, 22, x, 104, { speed: 80, up: 0.9, life: 0.7 })),
      dust = [16, 104].map((x) => puff(6 + x, 10, x, 106, { r: 10, spread: 20, life: 0.8 })),
      q = dice(66),
      sweat = Array.from({ length: 16 }, (_, j) => ({ at: REPS[j % 3] + 0.25 + q() * 0.3, s: j % 2 ? 1 : -1, y: 40 + q() * 16, v: 30 + q() * 30 }));
    return {
      hit: TOP + 0.02,
      end: 4.6,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - TOP,
          k = REPS.reduce((sum, at) => { const v = t - at - LONG * 0.55; return sum + (v > 0 ? spring(v, 1.7, 0.5) / 3 : 0); }, 0),
          p = between(B.from, B.to, k),
          strain = REPS.reduce((sum, at, j) => sum + (0.7 + 0.15 * j) * hump(t - at - LONG * 0.2, 0.2, 0.3, 0.5), 0);
        let down = 0;
        REPS.forEach((at, j) => {
          const v = (t - at) / LONG;
          if (v > 0 && v < 1) down += (17 + 2 * j) * (v < 0.5 ? io(v * 2) : 1 - io(v * 2 - 1));
        });
        shut(p, 0.9 * clamp(strain));
        p.browTilt -= 2.5 * strain;
        p.gape += 1.9 * strain;
        p.frown += 1.6 * strain;
        p.teeth = Math.max(p.teeth, clamp(strain * 1.5));
        const loose = Math.max(0, t - TOP - 0.16),
          fall = 150 * loose * loose,
          hop = u > 0 ? -5 * Math.sin(Math.PI * clamp((u - 0.12) / 0.4)) : 0,
          neck = Y(p.sy - 3),
          bar = neck + down + fall - 3 * ss(TOP - 0.05, TOP + 0.14, t) * (1 - ss(0, 0.1, loose)) - 40 * (1 - outQ(t / 0.4)),
          held = ss(0.02, 0.32, t) * (1 - ss(98, 120, bar - 6)),
          bend = 2.6 * REPS.reduce((sum, at) => sum + hump(t - at - LONG * 0.35, 0.12, 0.16, 0.34) - 0.6 * hump(t - at - LONG * 0.85, 0.08, 0.1, 0.25), 0);
        barbell(pen, bar, bend, held, false);
        pen.save();
        pen.translate(0.5 * strain * Math.sin(t * 90), down + hop);
        const c = blend(TONES[3], TONES[4], ss(-0.15, 0.4, u));
        c.p = mixHex(c.p, "#ff7a6e", 0.6 * clamp(strain));
        B.draw(pen, p, c, { o: rest, cut: io((u + 0.05) / 0.45), lift: u > 0 ? 3 * Math.exp(-u * 5) * Math.abs(Math.sin(u * 13)) : 0 });
        pen.restore();
        barbell(pen, bar, bend, held, true);
        for (const d of sweat) {
          const v = t - d.at;
          if (v > 0 && v < 0.5) inkOf(pen, disc(60 + d.s * (19 + d.v * v), d.y + down * 0.8 - 16 * v + 90 * v * v, 1.5 * (1 - v)), "#a9dcff", 1 - ss(0.3, 0.5, v));
        }
        const thud = t - (TOP + 0.16 + Math.sqrt(Math.max(0, 106 - neck) / 150));
        for (const one of dust) one(pen, thud, "#a78bd6", 0.45);
        for (const one of S) one(pen, thud, "#e6d2ff");
        REPS.forEach((at, j) => halo(pen, t - at - LONG, "#b98cff", { from: 34, to: 48 + j * 7, w: 1.2 + j * 0.5, life: 0.6 }));
        glare(pen, 60, 58, 54, "#cda8ff", 0.7 * boom(u, 5));
        K.jolt = thud > 0 ? 4 * Math.exp(-thud * 11) * Math.cos(thud * 40) : 0;
        K.sky = 1 + 0.12 * strain + 0.4 * boom(u, 4);
        const l = hump(u, 0.2, 0.8, 1.8),
          shape = new Path2D();
        shape.addPath(B.shape(p, clamp(k)), new DOMMatrix([1, 0, 0, 1, 0, down + hop]));
        return { ...RISE, shapes: [{ path: shape, w: l }], rise: 0.26, radial: 0.6 * boom(u, 5), emit: 4.8 * l };
      },
    };
  },
  // HTN to Adam or Stacy: the lights go out and only the edge is left. Cameras flash, each shows more of someone else, and then the stage lights come on.
  (K) => {
    const B = pair(5),
      SHOTS = [1.0, 1.32, 1.58, 1.78],
      ON = 2.2,
      FIN = 4.55, // after the last ray: they are drawn over the icon
      q = dice(88),
      at = [[20, 34], [101, 26], [14, 78], [104, 74]],
      stars = Array.from({ length: 7 }, () => ({ x: 24 + q() * 72, y: 20 + q() * 62, at: 0.5 + q() * 1.1 })),
      S = sparks(71, 46, 60, 58, { speed: 105, life: 0.95, up: 0.5 });
    return {
      hit: ON + 0.08,
      end: 4.9,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - ON,
          dark = ss(0.12, 0.6, t) * (1 - ss(-0.04, 0.12, u)),
          k = u < 0 ? 0 : spring(u, 1.1, 0.6),
          cut = SHOTS.reduce((sum, s) => sum + io((t - s) / 0.12) / 4, 0), // the change happens only in the flashes
          p = between(B.from, B.to, clamp(0.5 * cut) + 0.5 * k),
          flash = SHOTS.reduce((sum, s) => sum + boom(t - s, 9), 0),
          c = blend(TONES[4], TONES[5], Math.max(cut * 0.9, ss(0, 0.1, u))),
          night = (1 - clamp(flash * 0.95)) * dark,
          seen = blend(c, { p: "#0b0910", m: "#08070c", i: "#050408", x: "#08060c", y: "#0a0810", w: "#0b0910", e: mixHex("#8d62e0", "#ffd667", cut) }, night);
        // Eyes stay shut in the dark and open slowly in the light.
        shut(p, ss(0.1, 0.3, t) * (1 - ss(0.35, 0.95, u)));
        const rays = ss(0, 0.35, u) * (1 - ss(1.2, 2.3, u));
        if (rays > 0) {
          const g = pen.createRadialGradient(60, 56, 8, 60, 56, 78);
          g.addColorStop(0, "rgba(255,226,140,.9)");
          g.addColorStop(1, "rgba(255,190,70,0)");
          for (let n = 0; n < 14; n += 1) {
            const a = (n / 14) * TAU + 0.22 * u,
              w = 0.085 + 0.03 * Math.sin(n * 2.3);
            inkOf(pen, poly([[60, 56], [60 + 84 * Math.cos(a - w), 56 + 84 * Math.sin(a - w)], [60 + 84 * Math.cos(a + w), 56 + 84 * Math.sin(a + w)]]), g, 0.5 * rays);
          }
        }
        // The hair is blown back and forth once as the lights come on.
        B.draw(pen, p, seen, { o: rest, cut, rough: 0, r: 0.05 * hump(u, 0.25, 0.4, 0.9) * Math.sin(u * 5), lift: 2.5 * hump(u, 0.15, 0.3, 0.9) });
        const g = sweep(u - 1.05);
        if (g !== null) {
          pen.save();
          pen.clip(B.shape(p, 1));
          inkOf(pen, poly([[g, 10], [g + 9, 10], [g - 21, 110], [g - 30, 110]]), "#fffdf0", 0.5 * rest);
          pen.restore();
        }
        SHOTS.forEach((s, j) => {
          const v = boom(t - s, 8);
          glare(pen, ...at[j], 34, "#ffffff", v);
          if (v > 0.02) glint(pen, ...at[j], 22 * v, v);
        });
        glare(pen, 60, 56, 62, "#fff0c0", 0.85 * boom(u, 4.5));
        S(pen, u, "#ffe28a");
        halo(pen, u, "#ffd667", { from: 18, to: 62, w: 2.4 });
        for (const s of stars) {
          const v = (u - s.at) / 0.55;
          if (v > 0 && v < 1) glint(pen, s.x, s.y, 6 * Math.sin(Math.PI * v), Math.sin(Math.PI * v));
        }
        K.jolt = u > 0 ? 3 * Math.exp(-u * 10) * Math.cos(u * 38) : 0;
        K.sky = 1 - 0.85 * dark + 0.4 * flash + 0.6 * boom(u, 3);
        const l = hump(u, 0.2, 0.9, 2);
        return { ...RISE, shapes: [{ path: B.shape(p, cut), w: l }], rise: 0.28, radial: 0.8 * boom(u, 4), emit: 6 * l, lit: "#ffe08a", deep: "#d08a1c" };
      },
    };
  },
];

// Where a sheen is, or null when it is not there.
const sweep = (u) => (u <= 0 || u >= 0.6 ? null : mix(-10, 140, u / 0.6));
function glint(pen, x, y, r, o) {
  for (const [a, b] of [[r, r * 0.14], [r * 0.14, r]]) inkOf(pen, poly([[x - a, y], [x, y - b], [x + a, y], [x, y + b]]), "#ffffff", o);
}
// The part of a line of points from a to b, both 0 to 1 of its length.
function partOf(pts, a, b) {
  const long = pts.slice(1).map(([x, y], j) => Math.hypot(x - pts[j][0], y - pts[j][1])),
    all = long.reduce((x, y) => x + y, 0),
    out = [];
  let gone = 0;
  long.forEach((l, j) => {
    const [from, to] = [clamp((a * all - gone) / l), clamp((b * all - gone) / l)];
    if (to > from) {
      if (!out.length) out.push([mix(pts[j][0], pts[j + 1][0], from), mix(pts[j][1], pts[j + 1][1], from)]);
      out.push([mix(pts[j][0], pts[j + 1][0], to), mix(pts[j][1], pts[j + 1][1], to)]);
    }
    gone += l;
  });
  return out;
}
// Scissors that point along `turn`, their blades `open` apart.
function scissors(pen, x, y, turn, open, o) {
  pen.save();
  pen.globalAlpha = o;
  pen.translate(x, y);
  pen.rotate(turn);
  for (const s of [1, -1]) {
    pen.save();
    pen.translate(-9, 0);
    pen.rotate(s * open);
    pen.fillStyle = s > 0 ? "#e9f0f8" : "#b4c2d2";
    pen.beginPath();
    pen.moveTo(-3, -s * 1.8);
    pen.lineTo(15, -s * 0.2);
    pen.lineTo(-3, s * 1.8);
    pen.closePath();
    pen.fill();
    pen.strokeStyle = s > 0 ? "#7fa9dc" : "#4c73ab";
    pen.lineWidth = 2.2;
    pen.beginPath();
    pen.moveTo(-3, 0);
    pen.lineTo(-7, -s * 2.4);
    pen.stroke();
    pen.beginPath();
    pen.arc(-11, -s * 4.4, 3.6, 0, TAU);
    pen.stroke();
    pen.restore();
  }
  pen.fillStyle = "#4c5a6b";
  pen.beginPath();
  pen.arc(-9, 0, 1.1, 0, TAU);
  pen.fill();
  pen.restore();
}
// The bar goes behind the neck, its plates in front of the shoulders.
function barbell(pen, y, bend, o, plates) {
  if (o <= 0) return;
  pen.save();
  pen.globalAlpha = o;
  if (!plates) {
    pen.strokeStyle = "#aab4c0";
    pen.lineWidth = 2.6;
    pen.lineCap = "round";
    pen.beginPath();
    pen.moveTo(5, y + bend);
    pen.quadraticCurveTo(60, y - bend, 115, y + bend);
    pen.stroke();
  } else
    for (const s of [-1, 1])
      for (const [x, h, w, c] of [[40.500, 15, 5, "#7549cf"], [46, 12, 4.4, "#4e3390"], [50.500, 8, 3.4, "#33205f"]]) {
        pen.fillStyle = c;
        pen.beginPath();
        pen.roundRect(60 + s * x - w / 2, y + bend * 0.7 - h, w, 2 * h, 1.6);
        pen.fill();
        pen.fillStyle = "rgba(255,255,255,.22)";
        pen.fillRect(60 + s * x - w / 2 + 0.7, y + bend * 0.7 - h + 1.6, 0.9, 2 * h - 3.2);
      }
  pen.restore();
}
