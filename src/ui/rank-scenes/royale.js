// The five rank-ups of Battle Royale, one scene each (see rank-motion.js). Drawn for this app out of the pieces of rank-royale.js.

import { TAU, bolt3, boom, clamp, dice, dot, glare, halo, hump, inC, io, jagged, line, mix, mixHex, outQ, puff, sparks, spring, ss } from "../rank-kit.js";
import { AURA } from "../rank-effects.js";
import { chip, fitted, lump, pathOf, pieces, settle, shake, whole } from "../rank-pieces.js";
import { GEM, JEWEL, LEAVES, RENT, ROYALE, SHARDS, WING } from "../rank-royale.js";

const only = (list, test) => list.filter(({ part }) => test(part));
const thrown = (seed, n, tones, speed) => { const q = dice(seed); return Array.from({ length: n }, (_, j) => { const a = q() * TAU, v = speed * (0.4 + q()); return { list: lump(seed + j)(tones), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18, s: 1.4 + q() * 2.8, r: (q() - 0.5) * 14 }; }); };
const throwOut = (pen, bits, u, x, y) => { if (u > 0) for (const b of bits) chip(pen, b.list, x + b.vx * u, y + b.vy * u + 90 * u * u, b.s, b.r * u, 1 - ss(0.45, 0.95, u)); };

const SCENES = [
  // Bronze to Silver: the shield is heated until it glows and struck three times. The bronze flies off, and two swords go in behind.
  (K) => {
    const [old, neu] = [ROYALE[0], ROYALE[1]], BLOWS = [0.75, 1.05, 1.35], IN = 1.8, HIT = 2.0, FIN = 3.2, shape = whole(neu);
    const bits = BLOWS.map((_, j) => thrown(j * 50 + 3, 9, ["#ffc48f", "#a8622d", "#33150a"], 62)), S = BLOWS.map((_, j) => sparks(j + 9, 22, 60, 56, { speed: 95, life: 0.6 })), T = sparks(31, 30, 60, 76, { speed: 85, life: 0.6 });
    return {
      hit: HIT + 0.05, end: 3.9,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, heat = ss(0.05, 0.7, t), bare = t - BLOWS[2], hot = 1 - ss(0.1, 1.1, bare);
        const push = BLOWS.reduce((sum, at) => sum + (t > at ? 0.09 * Math.exp(-(t - at) * 12) : 0), 0);
        pieces(pen, only(neu, (p) => p === "aura"), () => ({ o: rest * ss(0, 0.6, u) }));
        for (const [part, side] of [["swordL", -1], ["swordR", 1]]) {
          const w = t - IN - (side > 0 ? 0.2 : 0), k = inC(1 + w / 0.24), d = 74 * (1 - k) - 3 * (w > 0 ? Math.exp(-w * 10) * Math.sin(w * 40) : 0);
          pieces(pen, only(neu, (p) => p === part), () => ({ x: side * d * 0.78, y: d, o: rest * ss(0, 0.3, k) }), "#ffffff", 0.8 * (1 - ss(0, 0.35, w)));
        }
        if (bare > -0.02) pieces(pen, only(neu, (p) => p === "shield" || p === "mark"), () => ({ s: 1 + push * 0.6, o: rest }), hot > 0.5 ? "#fff3d8" : "#d9ecff", 0.9 * hot);
        else pieces(pen, old, () => ({ s: 1 - push, x: 0.4 * heat * Math.sin(t * 60) }), mixHex("#ff6a1e", "#ffb05a", heat), 0.75 * heat);
        glare(pen, 60, 58, 46, "#ff7a2a", 0.55 * heat * hot);
        BLOWS.forEach((at, j) => { throwOut(pen, bits[j], t - at, 60, 58); S[j](pen, t - at, "#ffe2a8"); glare(pen, 60, 54, 34, "#fff0cf", 0.8 * boom(t - at, 10)); });
        T(pen, u, "#e4efff");
        glare(pen, 60, 58, 60, "#dbe8ff", 0.6 * boom(u, 5));
        halo(pen, u, "#d3deee", { from: 30, to: 80, w: 2.2 });
        K.jolt = BLOWS.reduce((sum, at) => sum + shake(t - at, 2.6, 13), 0) + shake(t - IN, 1.4, 14) + shake(u, 3);
        const l = hump(u - 0.05, 0.25, 0.8, 1.6);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.6 * l };
      },
    };
  },
  // Silver to Gold: the swords are drawn and gone. The shield spins like a coin, comes round gold, and opens its wings.
  (K) => {
    const [old, neu] = [ROYALE[1], ROYALE[2]], SPIN = 0.55, HIT = 1.95, FIN = 3.5, shape = whole(neu), S = sparks(77, 36, 60, 56, { speed: 80, life: 0.8, g: 70 }), q = dice(4);
    const dust = Array.from({ length: 26 }, () => ({ x: 18 + q() * 84, y: 14 + q() * 40, v: 12 + q() * 16, r: 0.4 + q() * 0.7, at: q() * 0.7, w: q() * TAU }));
    return {
      hit: HIT + 0.05, end: 4.1,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, away = inC(t / 0.5);
        for (const [part, side] of [["swordL", -1], ["swordR", 1]]) pieces(pen, only(old, (p) => p === part), () => ({ x: -side * 90 * away, y: -112 * away, o: 1 - ss(0.75, 1, away) }));
        const k = clamp((t - SPIN) / (HIT - SPIN)), turn = 5 * TAU * (k * k * (3 - 2 * k)), wide = t < SPIN ? 1 : Math.cos(turn), gold = turn > 2.25 * TAU, fast = hump(k, 0.35, 0.65, 1);
        pieces(pen, only(neu, (p) => p === "aura"), () => ({ o: rest * ss(-0.2, 0.5, u) }));
        for (let j = 3; j >= 0; j -= 1) {
          const w = spring(u - 0.06 - 0.075 * (3 - j), 1.5, 0.5), seen = ss(0, 0.12, u - 0.05 * (3 - j));
          if (seen > 0) pieces(pen, only(neu, (p) => p.startsWith(`feather${j}`)), (part) => { const side = part.endsWith("L") ? 1 : -1; return { cx: side > 0 ? WING[0] : 120 - WING[0], cy: WING[1], r: side * (1 - w) * (1.9 - 0.36 * j), s: mix(0.55, 1, Math.min(1, w)), o: rest * seen }; }, "#fffbe0", 0.7 * (1 - ss(0, 0.6, u)));
        }
        const face = only(gold ? neu : old, (p) => p === "shield" || p === "mark"), edge = Math.max(0.045, Math.abs(wide));
        pieces(pen, face, () => ({ sx: edge, sy: 1 + 0.05 * fast, o: rest }), gold ? "#fff3b0" : "#ffffff", clamp(0.75 * fast * (1 - Math.abs(wide)) + 0.4 * boom(u, 5)));
        glare(pen, 60, 56, 44, gold ? "#ffcf4d" : "#cfe0ff", 0.5 * fast);
        for (const d of dust) { const w = u - d.at; if (w > 0) dot(pen, d.x + 3 * Math.sin(w * 3 + d.w), d.y + d.v * w, d.r, "#ffe38a", 0.9 * ss(0, 0.2, w) * (1 - ss(0.9, 1.5, w)) * rest); }
        S(pen, u, "#ffe9a0");
        glare(pen, 60, 56, 62, "#ffe28a", 0.7 * boom(u, 5));
        halo(pen, u, "#ffd451", { from: 30, to: 80, w: 2.2 });
        K.jolt = shake(u, 3) + 0.5 * fast * Math.sin(t * 60);
        const l = hump(u - 0.2, 0.3, 0.8, 1.7);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.6 * l };
      },
    };
  },
  // Gold to Diamond: the wings close over the shield, and all of it is pressed into one point. Then the stone opens, face by face.
  (K) => {
    const [old, neu] = [ROYALE[2], ROYALE[3]], POINT = 1.4, HIT = 1.9, FIN = 3.4, shape = whole(neu), faces = only(neu, (p) => p === "gem"), bits = thrown(200, 22, ["#e2fdff", "#3fb4f2", "#0b2a72"], 85), S = sparks(12, 40, 60, 56, { speed: 110, life: 0.7, g: 20 });
    return {
      hit: HIT + 0.05, end: 4,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, fold = io(t / 0.7), press = inC((t - 0.5) / (POINT - 0.5)), s = 1 - press * 0.985, still = ss(POINT - 0.05, POINT, t) * (1 - ss(-0.03, 0.02, u));
        if (t < POINT + 0.1) pieces(pen, old, (part) => {
          const wing = part.startsWith("feather"), side = part.endsWith("L") ? 1 : -1, j = +part[7], root = side > 0 ? WING[0] : 120 - WING[0], r = wing ? side * fold * (1.75 - 0.36 * j + 0.5) : 0;
          return wing ? { cx: root, cy: WING[1], r, x: (60 - root) * (1 - s) - side * -9 * fold * s, y: (56 - WING[1]) * (1 - s) + 0.6 * press * Math.sin(t * 90 + j), s, o: 1 } : { cy: 56, s, x: 0.8 * press * Math.sin(t * 84), o: part === "aura" ? 1 - fold : 1 };
        }, "#fffbe6", 0.95 * ss(0.15, 1, press));
        for (let j = 0; j < 18; j += 1) { // what is round it is drawn in as well
          const w = clamp((t - 0.45 - (j % 6) * 0.12) / 0.4), a = (j / 18) * TAU + 0.3, r = mix(62, 3, w * w);
          if (w > 0 && w < 1) line(pen, [[60 + r * Math.cos(a), 56 + r * Math.sin(a)], [60 + (r + 9 * (1 - w) + 2) * Math.cos(a), 56 + (r + 9 * (1 - w) + 2) * Math.sin(a)]], "#ffe9a8", 0.9, hump(w, 0.2, 0.7, 1));
        }
        glare(pen, 60, 56, mix(8, 26, press) * (1 - 0.7 * still), press > 0.6 ? "#dff7ff" : "#ffdf7a", ss(0.4, 1.2, t) * (1 - ss(0, 0.08, u)));
        if (still > 0) dot(pen, 60, 56, 1.2, "#ffffff", still);
        if (u > -0.02) {
          pieces(pen, only(neu, (p) => p === "aura" || p === "glint"), (part) => ({ o: rest * (part === "glint" ? ss(0.7, 0.9, u) * (1 + 0.8 * hump(u - 0.8, 0.12, 0.15, 0.5)) : ss(0, 0.5, u)) }));
          faces.forEach((one, j) => { const w = u - 0.018 * j, k = spring(w + 0.02, 1.6, 0.55); pieces(pen, [one], () => ({ cx: 60, cy: 56, s: Math.max(0.01, k), r: 0.5 * (1 - k), o: rest * ss(0, 0.06, w) }), "#ffffff", 1 - ss(0.05, 0.5, w)); });
          const sweep = (u - 0.75) / 0.6; // a glint runs across it
          if (sweep > 0 && sweep < 1) { pen.save(); pen.clip(pathOf(GEM)); line(pen, [[mix(-10, 120, sweep), 20], [mix(-40, 90, sweep), 110]], "#ffffff", 7, 0.5 * hump(sweep, 0.2, 0.8, 1)); pen.restore(); }
        }
        throwOut(pen, bits, u, 60, 56);
        S(pen, u, "#d8f6ff");
        glare(pen, 60, 56, 70, "#dff7ff", 0.95 * boom(u, 6));
        halo(pen, u, "#6fd6ff", { from: 14, to: 82, w: 2.6 });
        halo(pen, u - 0.12, "#ffffff", { from: 10, to: 82, w: 1.2 });
        K.jolt = 1.2 * press * (1 - still) * (u < 0 ? 1 : 0) * Math.sin(t * 70) + shake(u, 4.4, 7);
        K.sky = u < 0 ? mix(1, 0.15, press) : mix(0.15, 1, ss(0, 0.3, u));
        const l = hump(u, 0.2, 0.9, 1.7);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 3 * l };
      },
    };
  },
  // Diamond to Champion: the stone rises and shrinks to its seat. A crown is built round it spike by spike, and the wreath grows up both sides.
  (K) => {
    const [old, neu] = [ROYALE[3], ROYALE[4]], land = { band: 0.95, spikeA: 1.25, spikeB: 1.5, spikeC: 1.75, ball: 2.0 }, HIT = 2.3, FIN = 3.7, shape = whole(neu), S = sparks(5, 44, 60, 54, { speed: 95, life: 1, g: 80 }), q = dice(9);
    const paper = Array.from({ length: 34 }, () => ({ x: 14 + q() * 92, y: -4 - q() * 26, v: 34 + q() * 26, s: 1.2 + q() * 1.3, w: q() * TAU, at: q() * 0.5, list: lump(Math.floor(q() * 900))(q() < 0.5 ? ["#fff2a6", "#dc9a1b", "#4f2905"] : ["#ffae86", "#d63a2c", "#40081a"]) }));
    return {
      hit: HIT + 0.05, end: 4.4,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, up = io(t / 0.9), down = io((t - 1.55) / (HIT - 1.55)), s = mix(1, 0.27, up), y = mix(0, -22, up) + mix(0, 22 + JEWEL[1] - 60 + 2, down);
        pieces(pen, only(neu, (p) => p === "aura"), () => ({ o: rest * ss(-0.2, 0.5, u) }));
        for (let j = 0; j < LEAVES; j += 1) { const w = t - 1.35 - 0.13 * j; if (w > 0) pieces(pen, only(neu, (p) => p.startsWith(`leaf${j}`)), (part) => { const side = part.endsWith("L") ? 1 : -1, k = spring(w, 2, 0.5), a = 2.85 - j * 0.37, cx = 60 - side * 38 * Math.sin(a), cy = 58 - 38 * Math.cos(a); return { cx, cy, s: Math.max(0, k), r: side * 0.9 * (1 - k), o: rest }; }, "#fff0d8", 0.8 * (1 - ss(0, 0.5, w))); }
        const crown = (part) => { const w = t - land[part.replace(/[LR]$/, "")], k = clamp(1 + w / 0.26), sq = w > 0 ? 0.12 * Math.exp(-w * 9) * Math.cos(w * 26) : 0; return { cy: 88, y: part === "band" ? 46 * (1 - outQ(k)) : -46 * (1 - k * k), sx: 1 + sq, sy: 1 - sq, o: rest * ss(0, 0.4, k) }; };
        pieces(pen, only(neu, (p) => !/^(aura|leaf|jewel)/.test(p)), crown, "#fff6d0", 0.6 * boom(u, 4));
        if (u < 0.05) pieces(pen, only(old, (p) => p === "gem"), () => ({ y, s, o: 1 }), "#ffffff", 0.25 * hump(t, 0.4, 0.7, 1.2));
        glare(pen, 60, 60 + y, 30, "#6fd6ff", 0.6 * ss(0.4, 0.9, t) * (1 - ss(0, 0.4, u)));
        if (u > 0) pieces(pen, only(neu, (p) => p === "jewel"), () => ({ o: rest }), "#ffffff", 0.9 * (1 - ss(0, 0.6, u)));
        for (let j = 0; j < 12; j += 1) { const a = (j / 12) * TAU + 0.12 * u, o = 0.3 * hump(u, 0.1, 0.5, 1.4); line(pen, [[60 + 22 * Math.cos(a), 54 + 22 * Math.sin(a)], [60 + 62 * Math.cos(a), 54 + 62 * Math.sin(a)]], "#ffd98a", 2.4, o); }
        for (const p of paper) { const w = u - p.at; if (w > 0) chip(pen, p.list, p.x + 4 * Math.sin(w * 3 + p.w), p.y + p.v * w * 1.5, p.s, w * 5 + p.w, (1 - ss(0.9, 1.4, w))); }
        S(pen, u, "#ffe0a0");
        glare(pen, 60, 54, 66, "#ffd59a", 0.75 * boom(u, 5));
        halo(pen, u, "#ff7a55", { from: 30, to: 80, w: 2.4 });
        K.jolt = Object.values(land).reduce((sum, at) => sum + shake(t - at, 1.3, 14), 0) + shake(u, 3.4);
        const l = hump(u - 0.1, 0.25, 0.8, 1.6);
        return { ...AURA, shapes: [{ ...shape, w: l }], emit: 2.6 * l };
      },
    };
  },
  // Champion to Unreal: the storm closes. It takes the wreath, then the crown, until there is nothing at all. Then the nothing breaks.
  (K) => {
    const [old, neu] = [ROYALE[4], ROYALE[5]], SHUT = 1.75, CRACK = 2.35, HIT = 3.0, FIN = 4.5, q = dice(61), shape = whole(only(neu, (p) => p === "splinter" || p.startsWith("shard")));
    const wall = Array.from({ length: 60 }, () => ({ a: q() * TAU, l: 0.35 + q() * 0.9, v: 2.4 + q() * 3, d: q() * 26, w: 0.6 + q() * 1.8, c: ["#7a3df0", "#b98aff", "#3d1a9c", "#ff6fe0"][Math.floor(q() * 4)] }));
    const cracks = Array.from({ length: 9 }, (_, j) => { const a = (j / 9) * TAU + 0.35 * q(), r = 40 + q() * 24; return jagged(70 + j, [60, 58], [60 + r * Math.cos(a), 58 + r * Math.sin(a)], 0.5, 4); });
    const glass = thrown(300, 40, ["#eadcff", "#5a2fc8", "#0a0424"], 95), S = sparks(8, 46, 60, 58, { speed: 120, life: 0.9, g: 0 });
    return {
      hit: HIT + 0.05, end: 5.2,
      step(t) {
        const { pen } = K, rest = settle(K, t, FIN), u = t - HIT, eye = 74 * (1 - io(t / SHUT)) , dark = ss(SHUT - 0.15, SHUT, t);
        if (t < SHUT) {
          pen.save();
          pen.beginPath(); pen.arc(60, 58, Math.max(0, eye), 0, TAU); pen.clip();
          pieces(pen, old, (part) => { const f = ss(0.5, 1.6, t); return { x: 1.1 * f * Math.sin(t * 50 + part.length * 3), y: 0.8 * f * Math.sin(t * 57 + part.length), o: 1 }; }, "#1a0838", 0.7 * ss(0.5, 1.6, t));
          pen.restore();
          for (const g of wall) { const a = g.a + g.v * t, r = eye + g.d * mix(1, 0.4, t / SHUT); line(pen, Array.from({ length: 9 }, (_, j) => { const b = a + (j / 8) * g.l; return [60 + r * Math.cos(b), 58 + r * Math.sin(b)]; }), g.c, g.w, 0.75 * ss(0, 0.4, t) * (1 - dark)); }
          [0.55, 0.95, 1.25, 1.5].forEach((at, j) => { const o = hump(t - at, 0.02, 0.05, 0.22), a = 2.1 * j + 0.6, b = a + 1.1; if (o > 0) bolt3(pen, jagged(20 + j, [60 + (eye + 20) * Math.cos(a), 58 + (eye + 20) * Math.sin(a)], [60 + eye * 0.75 * Math.cos(b), 58 + eye * 0.75 * Math.sin(b)], 0.6, 5), 1.1, o, "#7a3df0", "#c9a2ff"); });
          glare(pen, 60, 58, 70, "#5a1fd0", 0.35 * ss(0.2, 1.3, t) * (1 - dark));
        }
        // One white line in the dark, then all the others.
        const run = ss(CRACK, HIT - 0.05, t), gone = 1 - ss(0, 0.25, u);
        cracks.forEach((path, j) => { const own = clamp(run * 1.9 - (j ? 0.6 + 0.05 * j : 0)); if (own > 0) bolt3(pen, path.slice(0, 1 + Math.ceil(own * (path.length - 1))), j ? 0.6 : 0.9, own * gone, "#7a3df0", "#d9b8ff"); });
        glare(pen, 60, 58, 6 + 22 * run, "#d9b8ff", run * gone);
        if (u > -0.02) {
          const open = spring(u + 0.02, 1.2, 0.6);
          pieces(pen, only(neu, (p) => p === "aura"), () => ({ o: rest * ss(0, 0.3, u) * (1 + 0.5 * boom(u, 3)) }));
          pieces(pen, only(neu, (p) => p.startsWith("shard")), (part) => { const j = +part.slice(5), a = SHARDS[j], w = outQ((u - 0.012 * j) / 0.9), off = -34 * (1 - w) + 1.6 * Math.sin(t * 1.6 + j * 2) * (1 - ss(1, FIN - HIT, u)); return { cx: 60 + 38 * Math.cos(a), cy: 58 + 38 * Math.sin(a), x: off * Math.cos(a), y: off * Math.sin(a), r: 2.4 * (1 - w) * (j % 2 ? 1 : -1), s: mix(0.3, 1, w), o: rest * ss(0, 0.15, w) }; }, "#ffffff", 0.8 * (1 - ss(0, 0.5, u)));
          pieces(pen, only(neu, (p) => p.startsWith("wing") || p === "splinter"), (part) => ({ cy: 58, sx: part === "splinter" ? mix(0.05, 1, open) : Math.max(0, open), sy: mix(1.35, 1, open), o: rest }), "#ffffff", 0.9 * (1 - ss(0.05, 0.5, u)));
          pieces(pen, only(neu, (p) => p === "rent"), () => ({ cy: 58, sx: 1 + 2.4 * boom(u, 4), o: rest }));
        }
        throwOut(pen, glass, u, 60, 58);
        S(pen, u, "#f0dcff");
        glare(pen, 60, 58, 80, "#efe0ff", 0.95 * boom(u, 5));
        halo(pen, u, "#c99bff", { from: 14, to: 84, w: 2.8 });
        halo(pen, u - 0.16, "#ff6fe0", { from: 10, to: 84, w: 1.4 });
        K.jolt = 1.3 * ss(0.4, 1.4, t) * (1 - dark) * Math.sin(t * 52) + shake(t - CRACK, 1.4) + 0.8 * run * gone * Math.sin(t * 80) + shake(u, 5.4, 5);
        K.sky = u < 0 ? mix(1, 0, ss(0.4, SHUT, t)) : ss(0, 0.4, u);
        const l = hump(u, 0.2, 0.9, 1.9);
        return { ...AURA, shapes: [{ ...shape, w: 0.5 * l }, { path: pathOf(RENT), w: l }], emit: 3.4 * l };
      },
    };
  },
];

export default SCENES.map((scene, i) => fitted(scene, i === 4));
