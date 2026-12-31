// The five rank-ups of the Meme set, one scene each (see rank-motion.js). The busts are the app's own drawings, without faces
// and after no real person; nothing is fetched.

import { TAU, boom, clamp, dice, disc, glare, halo, hump, inkOf, io, line, mix, mixHex, outQ, poly, puff, see, sparks, spring, ss } from "../rank-kit.js";
import { BUSTS, FIT, GLASSES, HOOD, TONES, bodyOf, hair, headOf, who } from "../rank-busts.js";

const between = (a, b, k) => Object.fromEntries(Object.keys(a).map((name) => [name, mix(a[name], b[name], k)]));
const blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((name) => [name, mixHex(a[name], b[name], clamp(k))]));
const fit = () => new DOMMatrix([FIT.s, 0, 0, FIT.s, FIT.x, FIT.y]);
const X = (x) => FIT.x + x * FIT.s,
  Y = (y) => FIT.y + y * FIT.s; // a place on a bust, on the icon

// Both busts of a step and what is between them. At k = 0 it is the old one, at 1 the new one.
function pair(i) {
  const side = who(),
    [a, b] = [hair(i - 1, side), hair(i, side)],
    tones = [a, b].map(({ tone = "d", lit = "k" }) => [tone, lit]), // of the hair, and of its lit part
    paths = [a, b].map((one) => Object.fromEntries(["front", "back", "shine"].map((name) => [name, one[name] ? new Path2D(one[name]) : null]))),
    [glasses, hood] = [new Path2D(GLASSES), new Path2D(HOOD)];
  return {
    from: BUSTS[side][i - 1],
    to: BUSTS[side][i],
    // p: the numbers of the bust. c: its colours. cut: how far the hair has changed. specs, cowl: where the glasses and the hood are.
    draw(pen, p, c, { cut = 0, o = 1, specs = null, cowl = null, one = null, done = null, lift = 0 } = {}) {
      if (o <= 0.004) return;
      const ink = (tone) => one ?? c[tone],
        put = (path, tone, part = 1) => inkOf(pen, path, ink(tone), o * part);
      pen.save();
      pen.translate(FIT.x, FIT.y);
      pen.scale(FIT.s, FIT.s);
      pen.save();
      pen.translate(0, p.dy);
      const behind = a.hood ? "k" : tones[0][0];
      if (paths[1].back && cut > 0) {
        // Hair that comes down grows from the top of the head.
        pen.save();
        pen.translate(0, 26);
        pen.scale(1, mix(0.55, 1, cut));
        pen.translate(0, -26);
        put(paths[1].back, tones[1][0], Math.min(1, cut * 2.5));
        pen.restore();
      }
      if (paths[0].back) put(paths[0].back, behind, Math.min(1, 2 - 2 * cut));
      if (cowl) cowl(pen, hood, ink("s"), true);
      pen.restore();
      for (const { d, tone } of bodyOf(p)) put(new Path2D(d), tone);
      pen.translate(0, p.dy);
      for (const { d, tone, o: part } of headOf(p)) put(new Path2D(d), tone, part);
      if (specs && !specs.over) this.specs(pen, ink("d"), { ...specs, o: o * (specs.o ?? 1) });
      pen.translate(0, -lift);
      if (done === null || done <= 0 || done >= 1) {
        put(paths[0].front, tones[0][0], done === null ? Math.min(1, 2 - 2 * cut) : done <= 0 ? 1 : 0);
        put(paths[1].front, tones[1][0], done === null ? Math.min(1, 2 * cut) : done >= 1 ? 1 : 0);
      } else {
        // The haircut: from the left the new hair, on the rest still the old.
        const edge = mix(40, 80, done),
          [fresh, todo] = [new Path2D(), new Path2D()];
        fresh.rect(0, 0, edge, 100);
        todo.rect(edge, 0, 120, 100);
        for (const [where, path, tone] of [[fresh, paths[1].front, tones[1][0]], [todo, paths[0].front, tones[0][0]]]) {
          pen.save();
          pen.clip(where);
          put(path, tone);
          pen.restore();
        }
      }
      if (paths[0].shine) put(paths[0].shine, tones[0][1], 1 - ss(0, 0.4, cut));
      if (paths[1].shine) put(paths[1].shine, tones[1][1], ss(0.6, 1, cut));
      pen.translate(0, lift);
      if (specs?.over) this.specs(pen, ink("d"), { ...specs, o: o * (specs.o ?? 1) });
      if (cowl) cowl(pen, hood, ink("s"), false);
      pen.restore();
    },
    specs(pen, color, { dx = 0, dy = 0, r = 0, o = 1 }) {
      if (o <= 0) return;
      pen.save();
      pen.translate(60 + dx, 51 + dy);
      pen.rotate(r);
      pen.translate(-60, -51);
      pen.globalAlpha = o;
      pen.strokeStyle = color;
      pen.lineWidth = 1.9;
      pen.stroke(glasses);
      pen.restore();
    },
    // Its outline as a shape that glows.
    shape(p, cut) {
      const path = new Path2D(),
        head = fit().translate(0, p.dy);
      for (const { d } of bodyOf(p)) path.addPath(new Path2D(d), fit());
      for (const { d } of headOf(p)) path.addPath(new Path2D(d), head);
      path.addPath(paths[cut < 0.5 ? 0 : 1].front, head);
      return path;
    },
  };
}
const settle = (K, t, from) => {
  see(K.old, 0);
  see(K.neu, t >= from ? 1 : 0);
  return 1 - ss(from, from + 0.18, t);
};
const RISE = { rise: 0.2, turb: 0.13, fade: 3, front: 0.16 };

export default [
  // Sub 3 to Sub 5: a deep breath, then the head comes up, the hood falls back and the light is let in. The glasses drop onto the nose.
  (K) => {
    const B = pair(1),
      UP = 0.85,
      LAND = 2.05,
      FIN = 3.0,
      dust = motes(7, 16);
    return {
      hit: UP + 0.35,
      end: 3.8,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - UP,
          k = u <= 0 ? 0 : spring(u, 1.05, 0.62),
          sigh = hump(t - 0.1, 0.4, 0.5, 0.95),
          knock = t > LAND ? 1.4 * Math.exp(-(t - LAND) * 9) * Math.sin((t - LAND) * 22) : 0,
          p = between(B.from, B.to, k),
          c = blend(TONES[0], TONES[1], ss(0.05, 0.9, u)),
          day = hump(u - 0.1, 0.6, 1.3, 2.2);
        p.dy += 3 * sigh * (1 - clamp(k)) + knock;
        p.sy += 2.5 * sigh * (1 - clamp(k));
        // Daylight from the left.
        if (day > 0)
          for (const [x, w, o] of [[-6, 26, 0.16], [30, 16, 0.12], [56, 24, 0.09]]) {
            const g = pen.createLinearGradient(0, 0, 40, 120);
            g.addColorStop(0, "rgba(255,226,180,0)");
            g.addColorStop(0.35, "rgba(255,226,180,1)");
            g.addColorStop(1, "rgba(255,226,180,0)");
            const s = mix(-26, 0, outQ(u / 1.6));
            inkOf(pen, poly([[x + s, -10], [x + w + s, -10], [x + w + s + 44, 126], [x + s + 34, 126]]), g, o * day);
          }
        const fall = io((u - 0.02) / 0.62);
        B.draw(pen, p, c, {
          o: rest,
          cut: io((u - 0.05) / 0.55),
          specs: t < LAND - 0.45 ? null : { over: true, dy: t < LAND ? -46 * (1 - ((t - LAND + 0.45) / 0.45) ** 2) : -knock * 1.6, o: ss(LAND - 0.45, LAND - 0.3, t) },
          // The hood: over the head at first, then back over it and down behind the neck.
          cowl: (q, path, color, behind) => {
            if (behind !== fall > 0.45 || fall >= 1) return;
            q.save();
            q.translate(60, 76 + 4 * fall);
            q.scale(mix(1, 1.02, fall), mix(1, 0.2, fall));
            q.translate(-60, -76);
            inkOf(q, path, color, 1 - ss(0.75, 1, fall));
            q.restore();
          },
        });
        for (const m of dust) {
          const y = m.y - 9 * (t - 0.8) * m.s;
          glare(pen, m.x + 3 * Math.sin(t * 1.2 + m.at * 9), y, 1.6 * m.s, "#ffe6bd", day * 0.8 * (0.5 + 0.5 * Math.sin(t * 2 + m.at * 20)));
        }
        // The lenses catch the light once.
        const wink = (t - LAND - 0.18) / 0.5;
        if (wink > 0 && wink < 1) glint(pen, X(68), Y(50 + p.dy), 9 * Math.sin(Math.PI * wink), Math.sin(Math.PI * wink));
        K.jolt = -1.2 * hump(u, 0.12, 0.2, 0.5);
        K.sky = 1 - 0.4 * sigh * (1 - ss(0, 0.4, u)) + 0.3 * day;
        const l = hump(u - 0.1, 0.4, 0.9, 1.9);
        return { ...RISE, shapes: [{ path: B.shape(p, clamp(k)), w: l }], radial: 0.1, emit: 2.6 * l };
      },
    };
  },
  // Sub 5 to LTN: the bowl cut. A bowl lands on the head, the scissors go round it, and off it comes.
  (K) => {
    const B = pair(2),
      BOWL = 0.5,
      SNIPS = [0.95, 1.35, 1.75],
      SPOTS = [[31, 57, 0.35], [57, 62, 1.0], [89, 57, 2.8]],
      POP = 2.2,
      FIN = 3.4,
      RIM = 48, // where its edge sits, on the icon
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
        const off = t - SNIPS[1] + 0.08; // the glasses are flicked away by the second snip
        B.draw(pen, p, c, { o: rest, cut: done, done, specs: off < 0 ? {} : null, lift: u > 0 ? 3.2 * Math.exp(-u * 6) * Math.abs(Math.sin(u * 15)) : 0 });
        if (off >= 0 && off < 0.8) {
          pen.save();
          pen.translate(FIT.x, FIT.y);
          pen.scale(FIT.s, FIT.s);
          B.specs(pen, TONES[1].d, { dx: 74 * off, dy: p.dy - 62 * off + 130 * off * off, r: 6.5 * off, o: 1 - ss(0.45, 0.8, off) });
          pen.restore();
        }
        tufts.forEach((all, j) => {
          const v = t - SNIPS[j];
          if (v <= 0) return;
          for (const h of all) {
            if (v > h.l) continue;
            const a = h.r + h.w * v,
              [x, y] = [h.x + h.vx * v + 2.5 * Math.sin(v * 9 + h.r), h.y + h.vy * v + 105 * v * v],
              [cx, sx] = [Math.cos(a) * h.s, Math.sin(a) * h.s];
            inkOf(pen, poly([[x - cx, y - sx], [x + sx * 0.45, y - cx * 0.45], [x + cx, y + sx]]), TONES[1].k, 1 - ss(h.l * 0.55, h.l, v));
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
                    const dome = new Path2D("M-24 0C-24 -17 -14 -25 0 -25C14 -25 24 -17 24 0Z");
          pen.fillStyle = "#dfe7f0";
          pen.fill(dome);
          pen.fillStyle = "#a9b8ca";
          pen.fill(new Path2D("M24 0C24 -17 14 -25 2 -25C12 -20 15 -10 14 0Z"));
          pen.fillStyle = "#ffffff";
          pen.fill(new Path2D("M-18 -5C-17 -13 -13 -18 -7 -20C-11 -15 -13 -11 -13.500 -5Z"));
          const rim = new Path2D();
          rim.roundRect(-27, -2.2, 54, 5, 2.4);
          pen.fillStyle = "#8fb8ea";
          pen.fill(rim);
          const foot = new Path2D();
          foot.roundRect(-8, -28.500, 16, 4, 1.5);
          pen.fillStyle = "#c5d2e0";
          pen.fill(foot);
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
  // LTN to MTN: a line of light runs down both sides of the jaw and meets at the chin. The jaw is sharper where it has passed.
  (K) => {
    const B = pair(3),
      START = 0.45,
      MEET = 1.55,
      FIN = 3.1,
      S = sparks(24, 34, X(60), Y(67), { speed: 82, life: 0.7, up: 0.3 });
    return {
      hit: MEET + 0.1,
      end: 3.9,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - MEET,
          run = io((t - START) / (MEET - START)),
          set = u <= 0 ? 0 : spring(u, 1.5, 0.5),
          p = between(B.from, B.to, set);
        // The jaw goes first, the rest follows when the lines meet.
        for (const name of ["jaw", "tip", "soft", "jawY", "chin"]) p[name] = mix(B.from[name], B.to[name], mix(0.8 * run, 1, clamp(set)) + (set > 1 ? set - 1 : 0));
        p.dy -= 2.6 * hump(t - 0.35, 0.8, 1.15, 1.7);
        const cut = io((u - 0.12) / 0.5),
          reach = 74 * outQ((u + 0.02) / 0.75);
        B.draw(pen, p, TONES[2], { o: u < 0.75 ? 1 : 0, cut });
        // The new colour spreads from the chin.
        if (u > -0.02) {
          pen.save();
          pen.clip(disc(X(60), Y(p.chin), reach + (u > 0.7 ? 60 : 0)));
          B.draw(pen, p, TONES[3], { o: rest, cut });
          pen.restore();
        }
        const edge = [[60 - p.cheek, 47], [60 - p.cheek + 0.2, 50], [60 - p.jaw, p.jawY], [60 - p.tip, p.chin], [60, p.chin]].map(([x, y]) => [X(x), Y(y + p.dy)]),
          tail = ss(0.05, 0.6, u);
        for (const s of [1, -1]) {
          const pts = partOf(s === 1 ? edge : edge.map(([x, y]) => [2 * X(60) - x, y]), tail, run);
          if (pts.length < 2) continue;
          const o = ss(START, START + 0.1, t) * (1 - ss(0.35, 0.65, u));
          line(pen, pts, "#6fe0bb", 6, o * 0.22);
          line(pen, pts, "#c9fff0", 2.6, o * 0.6);
          line(pen, pts, "#ffffff", 1.1, o);
          const [x, y] = pts[pts.length - 1];
          glare(pen, x, y, 9, "#d9fff4", o * (1 - ss(0, 0.2, u)));
        }
        S(pen, u, "#d9fff4");
        glare(pen, X(60), Y(p.chin), 40, "#bfffe9", 0.8 * boom(u, 6));
        halo(pen, u, "#7fe8c6", { from: 10, to: 60, w: 2 });
        K.jolt = u > 0 ? 2 * Math.exp(-u * 11) * Math.cos(u * 38) : 0;
        K.sky = 1 - 0.3 * hump(t - 0.3, 0.6, 1.1, 1.35) + 0.35 * boom(u, 4);
        const l = hump(u, 0.25, 0.8, 1.9);
        return { ...RISE, shapes: [{ path: B.shape(p, cut), w: l }], radial: 0.6 * boom(u, 5), emit: 4 * l };
      },
    };
  },
  // MTN to HTN: three squats under a loaded bar. The neck and shoulders grow with each, and after the last the bar is dropped.
  (K) => {
    const B = pair(4),
      REPS = [0.45, 1.15, 1.85], // where each starts to go down
      LONG = 0.6,
      TOP = REPS[2] + LONG,
      FIN = 3.75,
      S = [14, 106].map((x) => sparks(41 + x, 22, x, 104, { speed: 80, up: 0.9, life: 0.7 })),
      dust = [16, 104].map((x) => puff(6 + x, 10, x, 106, { r: 10, spread: 20, life: 0.8 }));
    return {
      hit: TOP + 0.02,
      end: 4.6,
      step(t) {
        const { pen } = K,
          rest = settle(K, t, FIN),
          u = t - TOP,
          k = REPS.reduce((sum, at) => { const v = t - at - LONG * 0.55; return sum + (v > 0 ? spring(v, 1.7, 0.5) / 3 : 0); }, 0),
          p = between(B.from, B.to, k);
        let down = 0;
        REPS.forEach((at, j) => {
          const v = (t - at) / LONG;
          if (v > 0 && v < 1) down += (18 + 2 * j) * (v < 0.5 ? io(v * 2) : 1 - io(v * 2 - 1));
        });
        const strain = REPS.reduce((sum, at) => sum + hump(t - at - LONG * 0.45, 0.08, 0.15, 0.3), 0),
          shiver = 0.5 * strain * Math.sin(t * 90),
          loose = Math.max(0, t - TOP - 0.16),
          fall = 150 * loose * loose,
          hop = u > 0 ? -5 * Math.sin(Math.PI * clamp((u - 0.12) / 0.4)) : 0,
          bar = Y(p.trap - 4) + down + fall - 3 * ss(TOP - 0.05, TOP + 0.14, t) * (1 - ss(0, 0.1, loose)),
          came = ss(0.02, 0.32, t),
          held = came * (1 - ss(96, 118, bar - 6)),
          bend = 2.6 * REPS.reduce((sum, at) => sum + hump(t - at - LONG * 0.35, 0.12, 0.16, 0.34) - 0.6 * hump(t - at - LONG * 0.85, 0.08, 0.1, 0.25), 0);
        barbell(pen, bar - 40 * (1 - outQ(t / 0.4)), bend, held, false);
        pen.save();
        pen.translate(shiver, down + hop);
        const c = blend(TONES[3], TONES[4], ss(-0.15, 0.4, u));
        // Redder in the face with each squat.
        for (const [tone, red] of [["l", "#ff6a5e"], ["s", "#c23a34"]]) c[tone] = mixHex(c[tone], red, clamp(strain * (0.75 + 0.1 * REPS.filter((at) => t > at).length)));
        B.draw(pen, p, blend(c, { h: "#ffffff", l: "#ffffff", s: "#e9d8ff", k: "#b98cff", d: "#7549cf" }, 0.45 * boom(u, 6)), { o: rest, cut: io((u + 0.05) / 0.45) });
        pen.restore();
        barbell(pen, bar - 40 * (1 - outQ(t / 0.4)), bend, held, true);
        const hitFloor = t - (TOP + 0.16 + Math.sqrt(Math.max(0, 106 - Y(p.trap - 4)) / 150));
        for (const one of dust) one(pen, hitFloor, "#a78bd6", 0.45);
        for (const one of S) one(pen, hitFloor, "#e6d2ff");
        REPS.forEach((at, j) => halo(pen, t - at - LONG, "#b98cff", { from: 30, to: 46 + j * 8, w: 1.2 + j * 0.5, life: 0.6 }));
        glare(pen, 60, 58, 54, "#cda8ff", 0.8 * boom(u, 5));
        K.jolt = hitFloor > 0 ? 4 * Math.exp(-hitFloor * 11) * Math.cos(hitFloor * 40) : 0;
        K.sky = 1 + 0.12 * strain + 0.4 * boom(u, 4);
        const l = hump(u, 0.2, 0.8, 1.8),
          shape = new Path2D();
        shape.addPath(B.shape(p, clamp(k)), new DOMMatrix([1, 0, 0, 1, 0, down + hop]));
        return { ...RISE, shapes: [{ path: shape, w: Math.max(l, 0.35 * strain) }], rise: 0.26, radial: 0.6 * boom(u, 5), emit: 4.8 * l + 1.4 * strain };
      },
    };
  },
  // HTN to Adam or Stacy: the lights go out and only an outline is left. Cameras flash, each showing more gold, and then the stage lights come on.
  (K) => {
    const B = pair(5),
      SHOTS = [1.0, 1.32, 1.58, 1.78],
      ON = 2.2,
      FIN = 3.95,
      q = dice(88),
      at = SHOTS.map((_, j) => [[20, 34], [101, 26], [14, 78], [104, 74]][j]),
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
          cut = SHOTS.reduce((sum, s) => sum + io((t - s) / 0.12) / 4, 0), // he changes only in the flashes
          p = between(B.from, B.to, clamp(0.5 * cut) + 0.5 * k),
          flash = SHOTS.reduce((sum, s) => sum + boom(t - s, 9), 0),
          c = blend(TONES[4], TONES[5], Math.max(cut * 0.9, ss(0, 0.1, u))),
          seen = blend(c, { h: "#0a0810", l: "#0a0810", s: "#08060d", k: "#060509", d: "#040306" }, dark * (1 - clamp(flash * 0.95)));
        // The rays of the stage lights, behind.
        const rays = ss(0, 0.35, u) * (1 - ss(1.2, 2.3, u));
        if (rays > 0) {
          const g = pen.createRadialGradient(60, 56, 8, 60, 56, 78);
          g.addColorStop(0, "rgba(255,226,140,.9)");
          g.addColorStop(1, "rgba(255,190,70,0)");
          for (let n = 0; n < 14; n += 1) {
            const a = (n / 14) * TAU + 0.22 * u,
              w = 0.085 + 0.03 * Math.sin(n * 2.3);
            inkOf(pen, poly([[60, 56], [60 + 84 * Math.cos(a - w), 56 + 84 * Math.sin(a - w)], [60 + 84 * Math.cos(a + w), 56 + 84 * Math.sin(a + w)]]), g, 0.4 * rays);
          }
        }
        // The rim of light round the dark figure: the same figure, a little larger, behind it.
        const rim = dark * (1 - ss(-0.1, 0.05, u));
        if (rim > 0)
          for (const [x, y, o] of [[-0.9, -0.5, 1], [0.9, -0.5, 0.7], [0, -1, 0.9]]) {
            pen.save();
            pen.translate(x, y);
            B.draw(pen, p, c, { cut, o: rim * o * ss(0.35, 0.9, t), one: mixHex("#8d62e0", "#ffd667", cut) });
            pen.restore();
          }
        const g = sweep(u - 0.75);
        B.draw(pen, p, blend(seen, { h: "#ffffff", l: "#fffbe8", s: "#ffe9a8", k: "#ffd667", d: "#d8952a" }, 0.75 * boom(u, 5)), { o: rest, cut });
        if (g !== null) {
          pen.save();
          pen.clip(B.shape(p, 1));
          pen.globalAlpha = 0.5 * rest;
          pen.fillStyle = "#fffdf0";
          pen.fill(poly([[g, 10], [g + 9, 10], [g - 21, 110], [g - 30, 110]]));
          pen.restore();
        }
        SHOTS.forEach((s, j) => {
          const v = boom(t - s, 8);
          glare(pen, ...at[j], 34, "#ffffff", v);
          if (v > 0.02) glint(pen, ...at[j], 22 * v, v);
        });
        glare(pen, 60, 56, 62, "#fff0c0", boom(u, 4.5));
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

// Specks in the light.
function motes(seed, n) {
  const q = dice(seed);
  return Array.from({ length: n }, () => ({ x: 14 + q() * 92, y: 30 + q() * 70, s: 0.5 + q() * 0.7, at: q() }));
}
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
