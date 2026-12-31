// The five rank-ups of Ocean, one scene each (see rank-motion.js): whatever hunts is hunted by the next. Drawn for this app out of
// the pieces of rank-ocean.js. Everything is seen through the ring, like a porthole.

import { TAU, boom, clamp, dice, dot, glare, halo, hump, inC, io, line, mix, outQ, puff, sparks, spring, ss } from "../rank-kit.js";
import { AURA } from "../rank-effects.js";
import { chip, fitted, lump, pieces, settle, shake, whole } from "../rank-pieces.js";
import { HINGE, LAMP, OCEAN } from "../rank-ocean.js";

const only = (list, test) => list.filter(({ part }) => test(part));
// Bubbles, or the specks that drift in deep water. They pass upward as we sink.
const drift = (seed, n, [slow, fast], ring) => {
  const q = dice(seed), all = Array.from({ length: n }, () => ({ x: -4 + q() * 128, y: q(), v: slow + q() * (fast - slow), r: ring ? 0.7 + q() * 2 : 0.3 + q() * 0.6, w: q() * TAU }));
  return (pen, far, t, color, o) => { // far: how deep we have sunk
    if (o <= 0) return;
    for (const b of all) {
      const y = 124 - ((((b.y * 136 + far * b.v) % 136) + 136) % 136), x = b.x + 1.6 * Math.sin(t * 2 + b.w);
      if (ring) { pen.globalAlpha = clamp(o * 0.8); pen.strokeStyle = color; pen.lineWidth = 0.6; pen.beginPath(); pen.arc(x, y, b.r, 0, TAU); pen.stroke(); pen.globalAlpha = 1; dot(pen, x - b.r * 0.35, y - b.r * 0.35, b.r * 0.25, "#ffffff", o); } else dot(pen, x, y, b.r, color, o * 0.8);
    }
  };
};
// Light from above, in slanted shafts.
const shafts = (pen, t, color, o) => {
  if (o <= 0) return;
  for (let j = 0; j < 6; j += 1) {
    const x = 8 + j * 21 + 4 * Math.sin(t * 0.8 + j), w = 5 + (j % 3) * 3;
    pen.globalAlpha = clamp(o * (0.10 + 0.05 * Math.sin(t * 1.7 + j * 2)));
    pen.fillStyle = color;
    pen.beginPath(); pen.moveTo(x, -14); pen.lineTo(x + w, -14); pen.lineTo(x + w * 2.6 - 24, 130); pen.lineTo(x - 24 - w, 130); pen.fill();
  }
  pen.globalAlpha = 1;
};
const flood = (pen, y, color, o) => { if (o <= 0) return; pen.globalAlpha = clamp(o); pen.fillStyle = color; pen.fillRect(-12, y, 144, 150); pen.globalAlpha = 1; };

const SCENES = [
  // Minnow to Jellyfish: the shoal takes fright and is gone. The daylight goes after it. Something below swims up in slow beats
  // and lights itself.
  (K) => {
    const [old, neu] = [OCEAN[0], OCEAN[1]], HIT = 2.2, FIN = 3.7, shape = whole(neu), M = drift(11, 60, [0.5, 1.5], false), B = drift(12, 16, [0.7, 1.3], true);
    return {
      hit: HIT + 0.05, end: 4.3,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, sink = io(t / 1.5), blue = hump(t, 0.6, 1.6, FIN - 0.1), beat = (q) => Math.exp(-((q % 0.62) / 0.62) * 3.2) * ss(0, 0.05, q % 0.62);
        flood(pen, -20, "#0b2f86", 0.42 * blue);
        shafts(pen, t, "#7fd6ff", hump(t, 0.25, 0.7, 1.7));
        pieces(pen, old, (part) => { // the others go first
          const own = part === "minnow" ? 0.5 : part.startsWith("mate") ? 0.34 + 0.05 * +part[4] : 0, w = t - own, dash = inC(w / 0.34), flinch = hump(w + 0.16, 0.08, 0.12, 0.2);
          return own ? { cx: 60, cy: 58, x: 6 * flinch - 150 * dash, y: 1.2 * Math.sin(t * 16 + own * 40) * (1 - dash), sx: 1 - 0.07 * flinch + 0.25 * dash, sy: 1 - 0.12 * dash, o: 1 - ss(0.8, 1, dash) } : { o: 1 - ss(0.3, 0.8, t) };
        }, "#0a2a78", 0.4 * ss(0.3, 0.8, t));
        M(pen, 130 * sink + 26 * t, t, "#a9c4ff", hump(t, 0.4, 2.4, FIN));
        B(pen, 170 * sink, t, "#bfe4ff", hump(t, 0.2, 0.9, 1.6));
        const k = outQ((t - 0.95) / 1.5), w = t - 0.95, pulse = w > 0 ? beat(w) * (1 - ss(HIT + 0.6, FIN - 0.1, t)) : 0, lit = ss(-0.05, 0.35, u);
        if (w > 0) {
          const pose = (part) => { const thread = part.startsWith("thread"), j = +part.slice(6); return { cx: 60, cy: 56, y: 86 * (1 - k) - 3 * pulse, sx: thread ? 1 : 1 - 0.1 * pulse, sy: thread ? 1 + 0.12 * pulse : 1 + 0.09 * pulse, r: thread ? 0.05 * Math.sin(t * 3 + j) * (1 - ss(HIT + 0.5, FIN - 0.1, t)) : 0 }; };
          pieces(pen, only(neu, (p) => p === "light"), () => ({ y: 86 * (1 - k), o: rest * lit * (1 + 0.5 * boom(u, 3)) }));
          pieces(pen, only(neu, (p) => p !== "light" && p !== "heart"), (part) => ({ ...pose(part), o: rest * ss(0, 0.3, w) }), "#0c1a5c", 0.72 * (1 - lit));
          pieces(pen, only(neu, (p) => p === "heart"), (part) => ({ ...pose(part), o: rest * Math.max(lit, 0.8 * pulse) }));
          glare(pen, 60, 42 + 86 * (1 - k), 30, "#ff9cf2", 0.5 * pulse);
        }
        glare(pen, 60, 50, 64, "#b7c0ff", 0.7 * boom(u, 3.6));
        halo(pen, u, "#a3a8ff", { from: 30, to: 80, w: 2.2 });
        halo(pen, u - 0.2, "#ff9cf2", { from: 26, to: 80, w: 1.2 });
        K.jolt = shake(u, 2, 7);
        K.sky = mix(1, 0.45, hump(t, 1, HIT - 0.3, HIT));
        const l = hump(u, 0.3, 0.9, 1.8);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.8 * l };
      },
    };
  },
  // Jellyfish to Bonejaw: something heavy slides in from the side. It opens its mouth, the water rushes in, and the jellyfish with it.
  // The bite shuts on the last light, which goes on flickering between the plates.
  (K) => {
    const [old, neu] = [OCEAN[1], OCEAN[2]], GAPE = 1.45, HIT = 2.05, FIN = 3.8, shape = whole(neu), M = drift(21, 46, [0.4, 1.1], false), knock = puff(22, 16, 60, 66, { r: 11, spread: 40, life: 0.8 });
    const q = dice(23), rush = Array.from({ length: 26 }, () => ({ a: Math.PI * (0.62 + q() * 0.76), far: 46 + q() * 50, at: q() * 0.4, w: 0.6 + q() * 1.2 }));
    return {
      hit: HIT + 0.05, end: 4.4,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, lit = ss(-0.04, 0.45, u), come = outQ((t - 0.35) / 1.5), side = mix(130, 40, come) * (1 - io((u - 0.2) / 0.9)), calm = 1 - ss(HIT + 0.8, FIN - 0.1, t);
        const pull = inC((t - GAPE - 0.05) / (HIT - GAPE - 0.09)), gape = ss(GAPE - 0.1, GAPE + 0.1, t), snap = ss(HIT - 0.07, HIT, t), mouth = [52 + side, 70];
        // How far the jaws are from how they rest in the icon: 1 shut, below 0 wider.
        const shut = u < 0 ? mix(mix(0.85, -0.7, gape), 1, snap) : 1 - ss(0.75, 1.35, u) + 0.12 * Math.exp(-u * 9) * Math.sin(u * 40);
        M(pen, 24 * t, t, "#c9b8a0", 0.6 * hump(t, 0.5, 2.6, FIN));
        for (const { a, far, at, w } of rush) { // the water that goes in
          const k = (t - GAPE - at) / 0.26; if (k <= 0 || k >= 1) continue;
          const d = far * (1 - inC(k)), e = far * (1 - inC(k - 0.22)), p = (r) => [mouth[0] + r * Math.cos(a), mouth[1] + r * 0.8 * Math.sin(a)];
          line(pen, [p(e), p(d)], "#cdeaff", w, 0.75 * hump(k, 0.2, 0.7, 1));
        }
        const bob = Math.sin(t * 7) * (1 - gape), shy = io((t - 0.35) / 1), jelly = 1 - ss(0.86, 1, pull);
        const prey = () => jelly > 0 && pieces(pen, old, (part) => { const thread = part.startsWith("thread"); return { cx: 60, cy: 50, x: mix(-19 * shy, mouth[0] - 60, pull), y: (mouth[1] - 50) * pull - 2 * bob, r: 0.9 * pull, sx: (1 - 0.82 * pull) * (1 - 0.14 * shy) * (1 + 0.04 * bob) * (thread ? 1 : 1 + 0.25 * hump(pull, 0.2, 0.4, 0.9)), sy: (1 - 0.86 * pull) * (1 - 0.14 * shy) * (1 - 0.04 * bob), o: jelly * (1 - ss(HIT - 0.03, HIT, t)) }; });
        const pose = (part) => { const [cx, cy] = HINGE[part] ?? [60, 60]; return { cx, cy, x: side - 5 * boom(u, 7), y: 1.6 * Math.sin(t * 2.4) * calm, r: part === "jaw" ? 0.3 * shut : part === "skull" ? -0.09 * shut : 0, o: rest * ss(0.35, 0.6, t) }; };
        pieces(pen, only(neu, (p) => p === "aura"), () => ({ x: side, o: rest * lit }));
        for (const set of [["hull", "mouth"], ["jaw", "skull"]]) { // the jellyfish is between its jaws
          pieces(pen, only(neu, (p) => set.includes(p)), pose, "#140a08", 0.72 * (1 - Math.max(lit, 0.35 * come)));
          if (set[0] === "hull") prey();
        }
        if (u > -0.1) for (const [x, y, late] of [[62, 34, 0], [50, 62, 0.13], [70, 58, 0.27]]) glare(pen, x + side, y, 15, "#a98bff", 0.85 * hump(u - late, 0.06, 0.2, 0.55) * (0.7 + 0.3 * Math.sin(u * 50)));
        knock(pen, u, "#ffe0b8", 0.5);
        glare(pen, mouth[0], 64, 54, "#ffe6c0", 0.75 * boom(u, 6));
        halo(pen, u, "#ffbe73", { from: 28, to: 80, w: 2.4 });
        K.jolt = 0.6 * hump(t, GAPE + 0.05, HIT - 0.1, HIT) * Math.sin(t * 52) + shake(u, 5.5, 7);
        K.sky = u < 0 ? mix(1, 0.25, ss(0.3, 1.3, t)) : mix(0.25, 1, ss(0, 0.5, u));
        const l = hump(u - 0.5, 0.35, 0.9, 1.6);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.4 * l };
      },
    };
  },
  // Bonejaw to Mosasaur: something goes by behind it, and goes on going by. It strikes from below, the armour comes apart like a shell, and it
  // carries on up through the surface.
  (K) => {
    const [old, neu] = [OCEAN[2], OCEAN[3]], STRIKE = 1.2, HIT = 2.35, FIN = 3.85, shape = whole(only(neu, (p) => p === "body" || p === "head")), B = drift(51, 30, [0.6, 1.3], true), S = sparks(17, 44, 74, 92, { speed: 92, life: 1.1, spread: 2.4, g: 120 }), foam = puff(18, 22, 74, 96, { r: 14, spread: 44, life: 1.1 }), knock = puff(19, 14, 60, 62, { r: 14, spread: 40, life: 0.7 });
    const q = dice(29), shards = Array.from({ length: 16 }, (_, j) => { const a = -Math.PI / 2 + (q() - 0.5) * 4.4, v = 50 + q() * 60; return { list: lump(300 + j)(["#ffd9a0", "#a96c38", "#2b150d", "#fff1d4"]), x: 60 + 26 * (q() - 0.5), y: 56 + 26 * (q() - 0.5), vx: v * Math.cos(a), vy: v * Math.sin(a), s: 2 + q() * 4.5, turn: (q() - 0.5) * 12 }; });
    const flung = { skull: [-46, -44, -1.7], jaw: [-34, 40, -2.3], hull: [50, -26, 1.5], mouth: [0, 0, 0], aura: [0, 0, 0] };
    return {
      hit: HIT + 0.05, end: 4.45,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, v = t - STRIKE, pass = (t - 0.15) / 0.95, thrown = outQ(v / 0.7), climb = io((t - 1.3) / (HIT - 1.3)), fear = ss(0.4, 1.05, t) * (v < 0 ? 1 : 0);
        // Only a shape, and an eye.
        if (pass > 0 && pass < 1) pieces(pen, only(neu, (p) => p !== "aura" && p !== "mouth"), (part) => ({ cx: 60, cy: 56, s: 1.7, x: mix(170, -170, pass), y: 4, o: (part === "eye" ? 1 : 0.8) * hump(pass, 0.12, 0.88, 1) }), "#06231f", 0.7);
        if (v < 0.7) pieces(pen, old, (part) => {
          const [dx, dy, r] = flung[part], [cx, cy] = HINGE[part] ?? [60, 58];
          return v < 0 ? { cx, cy, x: 1.1 * fear * Math.sin(t * 58), r: part === "jaw" ? 0.22 * fear : 0 } : { cx, cy, x: dx * thrown, y: dy * thrown + 30 * v * v, r: r * thrown + (part === "jaw" ? 0.22 * (1 - thrown) : 0), s: 1 - 0.3 * thrown, o: (dx ? 1 : 1 - ss(0, 0.1, v)) * (1 - ss(0.35, 0.7, v)) };
        }, "#140a08", 0.35 * ss(0.05, 0.6, v));
        if (v > 0 && v < 1) for (const { list, x, y, vx, vy, s, turn } of shards) { const k = (1 - Math.exp(-v * 3)) / 3; chip(pen, list, x + vx * k * 1.6, y + vy * k * 1.6 + 26 * v * v, s, turn * k, ss(0, 0.03, v) * (1 - ss(0.5, 1, v))); }
        knock(pen, v, "#ffe6c8", 0.5);
        glare(pen, 60, 60, 46, "#fff0d8", 0.75 * boom(v, 8));
        // We go up with it: the water brightens and the surface comes down to meet us, then falls away.
        const top = mix(-30, 92, io((t - 1.6) / (HIT - 1.65))) + 44 * ss(HIT + 0.5, FIN, t), sea = ss(1.25, 1.75, t) * (1 - ss(FIN - 0.9, FIN - 0.1, t));
        B(pen, -190 * climb, t, "#d4ffec", hump(t, 1.25, 1.95, HIT));
        const over = u > 0 ? 7 * Math.exp(-u * 3.2) * Math.sin(u * 5.5) : 0, shut = 1 - ss(-0.25, 0.02, u) + 0.3 * Math.exp(-Math.max(0, u) * 6) * Math.sin(Math.max(0, u) * -22), [bx, by] = HINGE.bite;
        if (climb > 0) {
          // All of it turns about one point; the jaw also turns about its own.
          const [r, x, y] = [0.95 * (1 - climb) - 0.012 * over, 34 * (1 - climb), 112 * (1 - climb) - over], jx = 60 + (bx - 60) * Math.cos(r) - (by - 58) * Math.sin(r) - bx, jy = 58 + (bx - 60) * Math.sin(r) + (by - 58) * Math.cos(r) - by;
          pieces(pen, neu, (part) => part === "aura" ? { o: rest * ss(-0.1, 0.5, u) } : part === "jaw" ? { cx: bx, cy: by, x: x + jx, y: y + jy, r: r + 0.24 * shut, o: rest * ss(0, 0.2, climb) } : { cx: 60, cy: 58, x, y, r, o: rest * ss(0, 0.2, climb) * (part === "mouth" ? 1 - clamp(shut) : 1) }, "#052420", 0.6 * (1 - ss(-0.15, 0.25, u)));
        }
        flood(pen, top, "#075a58", 0.6 * sea);
        line(pen, Array.from({ length: 25 }, (_, j) => [-6 + j * 5.5, top + 2.4 * Math.sin(j * 0.9 + t * 8)]), "#d9fff1", 1.7, sea);
        foam(pen, u + 0.08, "#eafff6", 0.85);
        S(pen, u, "#e2fff2");
        glare(pen, 56, 54, 62, "#cffff0", 0.55 * boom(u, 5));
        halo(pen, u, "#5cf0ab", { from: 30, to: 80, w: 2.4 });
        K.jolt = 0.9 * hump(pass, 0.3, 0.7, 1) * Math.sin(t * 40) + shake(v, 5, 8) + 0.8 * hump(t, 1.55, HIT - 0.1, HIT) * Math.sin(t * 48) + shake(u, 3.6, 6);
        K.sky = u < 0 ? mix(1, 0.2, ss(0.2, 1, t)) : mix(0.2, 1, ss(0, 0.4, u));
        const l = hump(u - 0.3, 0.3, 0.9, 1.6);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.2 * l };
      },
    };
  },
  // Mosasaur to Kraken: arms come up round the hunter from below. They close, and it goes under. In the dark, something opens.
  (K) => {
    const [old, neu] = [OCEAN[3], OCEAN[4]], SHUT = 1.45, HIT = 2.4, FIN = 3.9, shape = whole(neu), M = drift(31, 40, [0.4, 1], false), ink = puff(4, 24, 60, 62, { r: 18, spread: 48, life: 1.3 }), arms = only(neu, (p) => p.startsWith("arm")), names = [...new Set(arms.map(({ part }) => part))];
    return {
      hit: HIT + 0.05, end: 4.5,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, grab = io((t - 0.15) / (SHUT - 0.15)), held = ss(0.75, 1, grab), crush = inC((t - 1.15) / 0.4);
        if (t < SHUT + 0.2) {
          pieces(pen, old, (part) => ({ cx: 60, cy: 62, x: 1.4 * held * Math.sin(t * 66), y: -3 * Math.sin(t * 5) * (1 - held) + 16 * crush, r: 0.07 * held * Math.sin(t * 44) + 0.25 * crush, s: 1 - 0.55 * crush, o: (part === "aura" ? 1 - held : 1) * (1 - ss(SHUT - 0.05, SHUT + 0.15, t)) }), "#02060c", 0.92 * ss(0.8, SHUT, t));
        }
        M(pen, 30 + 26 * t, t, "#d69cc6", 0.6 * hump(t, 0.5, 2.8, FIN));
        // The same arms: first shut round the prey, then open.
        const open = spring(u + 0.02, 0.95, 0.55), lit = ss(-0.05, 0.4, u);
        const reach = (part) => { const side = part[3] === "L" ? 1 : -1, j = +part[4], late = j * 0.05, k = u < -0.02 ? 0 : spring(u + 0.02 - late, 0.95, 0.55); return { cx: 60, cy: 68, r: side * ((1 - k) * -0.55) + side * 0.035 * Math.sin(t * 2.6 + j * 1.7) * (1 - ss(HIT + 0.6, FIN - 0.1, t)), s: mix(0.34, 0.9, grab) * (1 - k) * mix(1, 0.5, ss(SHUT, HIT, t)) + k, y: 70 * (1 - grab), o: rest * ss(0.05, 0.4, grab) }; };
        pieces(pen, only(neu, (p) => p === "deep"), () => ({ o: rest * lit * (1 + 0.5 * boom(u, 3)) }));
        for (const list of [arms.filter(({ part }) => /[31]$/.test(part)), only(neu, (p) => p.startsWith("head")), arms.filter(({ part }) => /[20]$/.test(part))]) {
          const head = list[0].part.startsWith("head");
          pieces(pen, list, (part) => head ? { cy: 66, s: Math.max(0, mix(0.6, 1, open)), y: 18 * (1 - open), o: rest * ss(-0.05, 0.1, u) } : reach(part), "#0c0212", mix(0.55 + 0.4 * ss(0.8, SHUT, t), 0, lit));
        }
        for (let j = 0; j < names.length && u > 0; j += 1) glare(pen, 60 + 34 * Math.cos((j / names.length) * TAU) * outQ(u / 0.8), 62 + 34 * Math.sin((j / names.length) * TAU) * outQ(u / 0.8), 13, "#ff8fd0", 0.7 * hump(u, 0.15, 0.4, 0.9)); // a wave of light down the arms
        pieces(pen, only(neu, (p) => p === "heart"), () => ({ o: rest * lit }));
        ink(pen, t - SHUT + 0.1, "#14041c", 0.95);
        glare(pen, 60, 58, 66, "#ff9fd8", 0.7 * boom(u, 5));
        halo(pen, u, "#ff7fc0", { from: 26, to: 80, w: 2.4 });
        K.jolt = 1.1 * held * (1 - ss(SHUT, SHUT + 0.1, t)) * Math.sin(t * 58) + shake(t - SHUT, 3) + shake(u, 3.6, 6);
        K.sky = u < 0 ? mix(1, 0.03, ss(0.5, SHUT, t)) : mix(0.03, 1, ss(0, 0.45, u));
        const l = hump(u - 0.35, 0.35, 0.9, 1.7);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.6 * l };
      },
    };
  },
  // Kraken to Leviathan: the kraken takes fright and is gone. One lamp comes down through black water and sends out a ping. Nothing.
  // The second ping comes back, and what it came back from is on its way up.
  (K) => {
    const [old, neu] = [OCEAN[4], OCEAN[5]], FLEE = 0.55, PING = 1.65, BACK = 2.45, HIT = 3.15, FIN = 4.7, shape = whole(only(neu, (p) => p === "beast")), M = drift(41, 44, [0.5, 1.3], false), wake = puff(6, 18, 60, 62, { r: 15, spread: 40, life: 1 });
    const beast = only(neu, (p) => p === "beast"), lamp = only(neu, (p) => p === "lamp"), aura = only(neu, (p) => p === "aura");
    return {
      hit: HIT + 0.05, end: 5.4,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, fear = ss(0.1, FLEE, t), w = Math.max(0, t - FLEE), dash = inC(w / 0.4);
        if (dash < 1) pieces(pen, old, (part) => { const side = part[3] === "L" ? 1 : -1; return part.startsWith("arm") ? { cx: 60, cy: 68, r: -side * 0.75 * ss(0, 0.12, w), y: -130 * dash, s: 1 - 0.12 * fear, x: 0.7 * fear * Math.sin(t * 70) } : { y: -130 * dash, sx: 1 - 0.1 * ss(0, 0.12, w), x: 0.7 * fear * Math.sin(t * 70) }; }, "#12031a", 0.6 * fear);
        wake(pen, w > 0 ? w : -1, "#4a1a48", 0.6);
        M(pen, 40 + 30 * t, t, "#8fb8d0", 0.55 * hump(t, 0.6, 2.9, FIN));
        const sink = io((t - 0.95) / 1.1), here = ss(0, 0.3, t - 0.95), at = [LAMP[0], mix(-16, mix(44, LAMP[1], io((t - BACK) / (HIT - BACK))), sink)];
        // Nothing of it is seen but an edge, until it is there. It comes up faster and faster and stops just under the lamp.
        const lit = ss(-0.03, 0.28, u), come = (t - BACK) / (HIT - BACK), up = come >= 1 ? 1 : inC(come) * 0.7 + 0.3 * clamp(come), over = u > 0 ? -5 * Math.exp(-u * 4.5) * Math.sin(u * 13) : 0;
        pieces(pen, aura, () => ({ o: rest * lit * (1 + 0.6 * boom(u, 3)) }));
        if (come > 0) pieces(pen, beast, () => ({ cx: 60, cy: 110, y: 96 * (1 - up) + over, s: mix(0.7, 1, up), o: rest * ss(0, 0.25, come) }), "#02070d", 1 - Math.max(lit, 0.42 * ss(0.1, 0.7, come)));
        for (const [when, wide, c, o] of [[PING, 1, "#ffd48a", 0.9], [BACK - 0.35, 1, "#ffd48a", 0.9]]) { const k = (t - when) / 0.9; if (k > 0 && k < 1) { pen.globalAlpha = clamp((1 - k) * o); pen.strokeStyle = c; pen.lineWidth = 1.3; pen.beginPath(); pen.arc(at[0], at[1], 4 + 66 * wide * outQ(k * 0.8), 0, TAU); pen.stroke(); pen.globalAlpha = 1; } }
        const echo = (t - BACK - 0.1) / 0.55; // and back, from below
        if (echo > 0 && echo < 1) for (const lag of [0, 0.14, 0.28]) { const k = clamp(echo - lag); if (k > 0) { pen.globalAlpha = 0.7 * hump(k, 0.1, 0.6, 0.9); pen.strokeStyle = "#7fd6ff"; pen.lineWidth = 2.2; pen.beginPath(); pen.arc(60, 128, 14 + 100 * k, Math.PI, TAU); pen.stroke(); } }
        pen.globalAlpha = 1;
        pieces(pen, lamp, () => ({ cx: LAMP[0], cy: LAMP[1], y: at[1] - LAMP[1] + 0.8 * Math.sin(t * 3) * (1 - ss(HIT + 0.6, FIN - 0.1, t)), r: 0.12 * Math.sin(t * 2.3) * (1 - ss(HIT, FIN - 0.1, t)), o: rest * here }));
        glare(pen, at[0], at[1], 24, "#ffc46b", 0.35 * here * (1 - ss(0.4, 1.4, u)) * (1 - 0.8 * hump(t - HIT + 0.35, 0.04, 0.1, 0.2)));
        glare(pen, 60, 56, 78, "#cfeeff", 0.85 * boom(u, 6));
        halo(pen, u, "#c4f0ff", { from: 24, to: 84, w: 2.8 });
        halo(pen, u - 0.18, "#2f8fd0", { from: 18, to: 84, w: 1.4 });
        K.jolt = 0.7 * fear * (1 - dash) * Math.sin(t * 66) + 1.7 * inC(come) * (u < 0 ? 1 : 0) * Math.sin(t * 40) + shake(u, 6, 5);
        K.sky = u < 0 ? mix(1, 0, ss(0.3, 0.95, t)) : ss(0, 0.45, u);
        const l = hump(u, 0.2, 0.9, 1.9);
        return { ...AURA, shapes: [{ ...shape, w: 0.7 * l }], emit: 2.6 * l, lit: u < 0 ? "#03070c" : "#c4f0ff", deep: u < 0 ? "#000000" : "#0e5290" };
      },
    };
  },
];

export default SCENES.map((scene) => fitted(scene, true));
