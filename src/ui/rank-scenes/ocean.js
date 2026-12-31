// The five rank-ups of Ocean, one scene each (see rank-motion.js): whatever hunts is hunted by the next. Drawn for this app out of
// the pieces of rank-ocean.js. Everything is seen through the ring, like a porthole.

import { TAU, boom, clamp, dice, dot, glare, halo, hump, inC, io, line, mix, outQ, puff, sparks, spring, ss } from "../rank-kit.js";
import { AURA } from "../rank-effects.js";
import { fitted, pieces, settle, shake, whole } from "../rank-pieces.js";
import { LAMP, LURE, OCEAN } from "../rank-ocean.js";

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
  // Jellyfish to Anglerfish: the jellyfish swims off and there is no light left. Then a small one comes on, and swings, and it is on a rod.
  (K) => {
    const [old, neu] = [OCEAN[1], OCEAN[2]], ON = 1.25, HIT = 2.55, FIN = 3.9, shape = whole(neu), M = drift(21, 46, [0.4, 1.1], false);
    return {
      hit: HIT + 0.05, end: 4.5,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, off = inC(t / 1.15), hop = Math.sin(t * 9) * 0.05 * (1 - ss(0.8, 1.1, t));
        pieces(pen, old, () => ({ cy: 56, x: 22 * off, y: -104 * off, sx: 1 - 0.35 * off + hop, sy: 1 - 0.35 * off - hop, o: 1 - ss(0.75, 1.1, t) }), "#05061c", 0.85 * ss(0.25, 1, t));
        M(pen, 40 + 34 * t, t, "#8fd8d0", 0.7 * hump(t, 0.6, 2.6, FIN));
        const on = ss(0, 0.12, t - ON) * (1 - 0.75 * hump(t - ON - 0.16, 0.03, 0.06, 0.12)), near = io((t - ON) / (HIT - ON)), free = 1 - ss(HIT - 0.2, HIT + 0.05, t);
        const x = LURE[0] + free * (mix(34, 0, near) + 13 * Math.sin((t - ON) * 4.2) * (1 - near * 0.6)), y = LURE[1] + free * (mix(20, 0, near) + 4 * Math.sin((t - ON) * 8.4)), bite = inC(1 + u / 0.13), open = u < 0 ? mix(1, 0, bite) : -0.0 + 0.35 * Math.exp(-u * 7) * Math.sin(u * 26);
        // Before the bite the body can only be guessed: black on black, a little of it in the light.
        const seen = ss(0.55, 1, near), lit = ss(-0.04, 0.3, u);
        if (seen > 0) pieces(pen, only(neu, (p) => p !== "lure"), (part) => {
          const jaw = part === "jaw", body = { cx: 80, cy: 78, x: 24 * (1 - seen) - 5 * boom(u, 6), y: 0 };
          return { ...body, r: jaw ? -0.34 * open : part === "mouth" ? 0 : 0.17 * open, o: rest * seen * (part === "mouth" ? mix(0.4, 1, lit) : 1) };
        }, "#020910", 0.86 * (1 - lit));
        pieces(pen, only(neu, (p) => p === "lure"), () => ({ x: x - LURE[0], y: y - LURE[1], o: rest * on }));
        glare(pen, x, y, 26, "#4dffd8", 0.5 * on * (1 - ss(0.5, 1.3, u)));
        glare(pen, 44, 66, 54, "#b8fff0", 0.75 * boom(u, 6));
        halo(pen, u, "#5ff0d2", { from: 28, to: 80, w: 2.2 });
        K.jolt = shake(u, 5, 7);
        K.sky = u < 0 ? mix(1, 0.04, ss(0.3, 1.15, t)) : mix(0.04, 1, ss(0, 0.5, u));
        const l = hump(u, 0.2, 0.8, 1.7);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.4 * l, lit: u < 0 ? "#0b3a3c" : "#5ff0d2", deep: u < 0 ? "#01060a" : "#0b5f73" };
      },
    };
  },
  // Anglerfish to Orca: something black and white goes by behind the light. Then it strikes, and carries on up through the surface.
  (K) => {
    const [old, neu] = [OCEAN[2], OCEAN[3]], STRIKE = 1.15, HIT = 2.3, FIN = 3.8, shape = whole(only(neu, (p) => p === "coat")), B = drift(51, 30, [0.6, 1.3], true), S = sparks(17, 44, 74, 92, { speed: 92, life: 1.1, spread: 2.4, g: 120 }), foam = puff(18, 22, 74, 96, { r: 14, spread: 44, life: 1.1 }), knock = puff(19, 14, 60, 62, { r: 14, spread: 40, life: 0.7 });
    return {
      hit: HIT + 0.05, end: 4.4,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, v = t - STRIKE, pass = (t - 0.2) / 0.8, thrown = outQ(v / 0.6), climb = io((t - 1.25) / (HIT - 1.25));
        // Only its white patches can be seen.
        if (pass > 0 && pass < 1) pieces(pen, only(neu, (p) => p === "white"), () => ({ cx: 56, cy: 54, s: 1.7, x: mix(150, -150, pass), y: 8, o: 0.75 * hump(pass, 0.15, 0.85, 1) }), "#0a1c34", 0.45);
        if (v < 0.6) pieces(pen, old, (part) => ({ cx: 60, cy: 62, x: 1.1 * ss(0.4, 1, t) * (v < 0 ? 1 : 0) * Math.sin(t * 58) - 46 * thrown, y: -74 * thrown, r: -2.1 * thrown, s: 1 - 0.45 * thrown, o: (part === "lure" ? 1 - ss(0, 0.12, v) : 1) * (1 - ss(0.25, 0.6, v)) }), "#01060a", 0.6 * ss(0.05, 0.5, v));
        knock(pen, v, "#bff4ff", 0.55);
        glare(pen, 60, 60, 46, "#d9f6ff", 0.75 * boom(v, 8));
        // We go up with it: the water brightens and the surface comes down to meet us, then falls away.
        const top = mix(-30, 92, io((t - 1.55) / (HIT - 1.6))) + 44 * ss(HIT + 0.5, FIN, t), sea = ss(1.2, 1.7, t) * (1 - ss(FIN - 0.9, FIN - 0.1, t));
        B(pen, -190 * climb, t, "#cfeeff", hump(t, 1.2, 1.9, HIT));
        const over = u > 0 ? 7 * Math.exp(-u * 3.2) * Math.sin(u * 5.5) : 0;
        if (climb > 0) pieces(pen, neu, (part) => part === "aura" ? { o: rest * ss(-0.1, 0.5, u) } : { cx: 60, cy: 58, x: 34 * (1 - climb), y: 112 * (1 - climb) - over, r: 0.95 * (1 - climb) - 0.012 * over, o: rest * ss(0, 0.2, climb) }, "#06203f", 0.6 * (1 - ss(-0.15, 0.25, u)));
        flood(pen, top, "#0a3d86", 0.62 * sea);
        line(pen, Array.from({ length: 25 }, (_, j) => [-6 + j * 5.5, top + 2.4 * Math.sin(j * 0.9 + t * 8)]), "#d9f1ff", 1.7, sea);
        foam(pen, u + 0.08, "#eaf8ff", 0.85);
        S(pen, u, "#e6f6ff");
        glare(pen, 56, 54, 62, "#cfe6ff", 0.55 * boom(u, 5));
        halo(pen, u, "#4fa3ff", { from: 30, to: 80, w: 2.4 });
        K.jolt = shake(v, 5, 8) + 0.8 * hump(t, 1.5, HIT - 0.1, HIT) * Math.sin(t * 48) + shake(u, 3.6, 6);
        K.sky = u < 0 ? mix(1, 0.2, ss(0.2, 1, t)) : mix(0.2, 1, ss(0, 0.4, u));
        const l = hump(u - 0.3, 0.3, 0.9, 1.6);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.2 * l };
      },
    };
  },
  // Orca to Kraken: arms come up round the hunter from below. They close, and it goes under. In the dark, something opens.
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
