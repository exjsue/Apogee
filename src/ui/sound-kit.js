// The instruments of the app's sounds. Every sound is worked out on the phone from tones and noise with Web Audio: there are no
// sound files, nothing is fetched, and no recording or sound of anyone else is in here. src/ui/rank-scores.js plays them.
//
// makeKit(ctx, out, zero) gives the instruments. ctx: a live or an offline audio context. out: what they play into. zero: the
// context's time that counts as 0; every `at` is in seconds from there. The random parts come from fixed seeds, so a sound is
// the same each time. g is how loud, about 0 to 1.
//
// A phone's speaker gives almost nothing under 200 Hz. So a deep hit here always starts higher and brings some noise along.
import { dice } from "./rank-kit.js";

export const hz = (note) => 440 * 2 ** ((note - 69) / 12);

// Shared by all sounds of one context: a second and a half of noise, and the room that they ring in.
const rooms = new WeakMap();
function roomOf(ctx) {
  if (rooms.has(ctx)) return rooms.get(ctx);
  const q = dice(77);
  const rate = ctx.sampleRate;
  const noise = ctx.createBuffer(1, Math.floor(rate * 1.5), rate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = 2 * q() - 1;
  const echo = ctx.createBuffer(2, Math.floor(rate * 1.9), rate);
  for (let side = 0; side < 2; side++) {
    const data = echo.getChannelData(side);
    let soft = 0;
    for (let i = 0; i < data.length; i++) {
      const u = i / data.length;
      soft += (2 * q() - 1 - soft) * (0.55 - 0.45 * u); // it gets duller as it fades
      data[i] = soft * (1 - u) ** 3.2 * Math.min(1, i / (rate * 0.008));
    }
  }
  const room = { noise, echo };
  rooms.set(ctx, room);
  return room;
}

export function makeKit(ctx, out, zero) {
  const { noise, echo } = roomOf(ctx);
  const hall = ctx.createConvolver();
  hall.buffer = echo;
  const back = ctx.createGain();
  back.gain.value = 0.55;
  hall.connect(back).connect(out);
  const q = dice(5);
  const when = (at) => Math.max(0, zero + at); // a sound that starts late may begin before the context did
  const some = (a, b) => a + (b - a) * q();

  // The end of every voice: how loud it is over time, where it stands (pan) and how much of the room it gets (wet).
  function voice(at, long, g, { attack = 0.004, pan = 0, wet = 0.25, swell = false } = {}) {
    const start = when(at);
    const level = ctx.createGain();
    const peak = start + (swell ? long * attack : Math.min(attack, long * 0.9));
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(g, peak);
    if (swell) level.gain.linearRampToValueAtTime(0, start + long);
    else {
      level.gain.exponentialRampToValueAtTime(Math.max(1e-5, g * 0.001), start + long);
      level.gain.linearRampToValueAtTime(0, start + long + 0.01);
    }
    let last = level;
    if (pan !== 0 && ctx.createStereoPanner) {
      last = ctx.createStereoPanner();
      last.pan.value = pan;
      level.connect(last);
    }
    last.connect(out);
    if (wet > 0) {
      const send = ctx.createGain();
      send.gain.value = wet;
      last.connect(send).connect(hall);
    }
    return level;
  }
  const slide = (param, from, to, at, long) => {
    param.setValueAtTime(from, when(at));
    if (to !== from) param.exponentialRampToValueAtTime(to, when(at + long));
  };

  // A tone that may slide from f to `to`. bend: how long the slide takes. low: a low-pass, from and to.
  function tone(at, f, long, g, { to = f, bend = long, type = "sine", low = null, ...rest } = {}) {
    const source = ctx.createOscillator();
    source.type = type;
    slide(source.frequency, f, to, at, bend);
    const level = voice(at, long, g, rest);
    if (low === null) source.connect(level);
    else {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      slide(filter.frequency, low[0], low[1], at, long);
      source.connect(filter).connect(level);
    }
    source.start(when(at));
    source.stop(when(at + long + 0.03));
  }
  // Noise through a filter that may move from f to `to`.
  function air(at, long, f, g, { to = f, sharp = 1, kind = "bandpass", ...rest } = {}) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = kind;
    filter.Q.value = sharp;
    slide(filter.frequency, f, to, at, long);
    source.connect(filter).connect(voice(at, long, g, rest));
    source.start(when(at), q() * 1.4);
    source.stop(when(at + long + 0.03));
  }
  const partials = (at, f, long, g, list, rest) => list.forEach(([times, part, stay]) => { if (f * times < 15000) tone(at, f * times, long * stay, g * part, rest); });
  const many = (n, at, long, each) => { for (let j = 0; j < n; j++) each(at + long * q(), j); };

  const kit = {
    tone, air, some, many,
    // hits
    click: (at, g = 0.3, f = 2600, rest) => air(at, 0.03, f, g * 2.2, { sharp: 2.5, attack: 0.001, wet: 0.12, ...rest }),
    thud(at, g = 0.6, f = 70, rest) {
      tone(at, f * 4.5, 0.3, g, { to: f, bend: 0.09, attack: 0.002, wet: 0.12, ...rest });
      tone(at, f * 7, 0.12, g * 0.35, { to: f * 2, type: "triangle", attack: 0.002, wet: 0.1, ...rest });
      air(at, 0.09, 700, g * 0.9, { to: 250, sharp: 0.7, attack: 0.001, wet: 0.2, ...rest });
    },
    boom(at, g = 0.8, long = 1.5) {
      tone(at, 210, long, g, { to: 34, bend: long * 0.5, attack: 0.004, wet: 0.3 });
      tone(at, 330, long * 0.45, g * 0.4, { to: 82, type: "triangle", attack: 0.003, wet: 0.3 });
      air(at, long * 0.9, 1500, g * 0.85, { to: 130, kind: "lowpass", sharp: 0.4, attack: 0.003, wet: 0.5 });
      air(at, 0.12, 2600, g * 0.4, { sharp: 0.6, attack: 0.001, wet: 0.4 });
    },
    heart(at, g = 0.6) {
      kit.thud(at, g, 52);
      kit.thud(at + 0.17, g * 0.65, 46);
    },
    rocks: (at, long, g = 0.4, n = 14) => many(n, at, long, (t) => {
      const f = some(160, 620);
      air(t, some(0.06, 0.16), f, g * some(0.4, 1.3), { to: f * 0.6, sharp: 1.6, attack: 0.002, pan: some(-0.6, 0.6), wet: 0.3 });
    }),
    // metal, glass, wood, string
    bell: (at, f, long = 1.8, g = 0.2, rest) => partials(at, f, long, g, [[1, 1, 1], [2.003, 0.45, 0.7], [3.01, 0.22, 0.45], [4.24, 0.12, 0.28], [5.43, 0.07, 0.18]], { attack: 0.003, wet: 0.45, ...rest }),
    glass: (at, f, long = 1, g = 0.16, rest) => partials(at, f, long, g, [[1, 1, 1], [2.76, 0.35, 0.5], [5.4, 0.12, 0.25]], { attack: 0.002, wet: 0.5, ...rest }),
    clang(at, f = 620, long = 1, g = 0.2, rest) {
      partials(at, f, long, g, [[1, 0.7, 1], [1.48, 0.8, 0.8], [2.09, 0.7, 0.75], [2.56, 0.6, 0.6], [3.39, 0.5, 0.5], [4.1, 0.35, 0.4], [5.87, 0.25, 0.25]], { attack: 0.001, wet: 0.35, ...rest });
      air(at, 0.05, 5200, g * 1.3, { sharp: 0.8, attack: 0.001, wet: 0.2, ...rest });
    },
    knock(at, f = 420, g = 0.3, rest) {
      partials(at, f, 0.16, g, [[1, 1, 1], [2.4, 0.4, 0.5], [3.9, 0.2, 0.3]], { attack: 0.001, wet: 0.2, ...rest });
      air(at, 0.03, f * 4, g * 0.7, { sharp: 1, attack: 0.001, wet: 0.1, ...rest });
    },
    pluck(at, f, long = 1.1, g = 0.22, rest) {
      tone(at, f, long, g, { type: "triangle", low: [Math.min(9000, f * 9), f * 1.4], attack: 0.002, wet: 0.35, ...rest });
      tone(at, f * 2.005, long * 0.4, g * 0.3, { attack: 0.002, wet: 0.35, ...rest });
      air(at, 0.018, Math.min(9000, f * 6), g * 0.7, { sharp: 1.2, attack: 0.001, wet: 0.2, ...rest });
    },
    marimba: (at, f, long = 0.6, g = 0.26, rest) => partials(at, f, long, g, [[1, 1, 1], [3.93, 0.28, 0.3], [9.5, 0.06, 0.12]], { attack: 0.002, wet: 0.3, ...rest }),
    blip: (at, f, long = 0.16, g = 0.12, rest) => tone(at, f, long, g, { type: "square", low: [f * 6, f * 2], attack: 0.002, wet: 0.2, ...rest }),
    // held
    pad: (at, long, notes, g = 0.1, { type = "sawtooth", low = [500, 1600], attack = 0.35, ...rest } = {}) => notes.forEach((f, j) => {
      for (const off of [-1, 1]) tone(at, f * (1 + off * 0.0028), long, g / Math.sqrt(notes.length), { type, low, attack, swell: true, pan: off * 0.35 * ((j % 2) * 0.6 + 0.4), wet: 0.5, ...rest });
    }),
    // A long deep note. The two tones above it are what a phone's speaker gives of it; the first one is felt in headphones.
    bass(at, f, long = 3, g = 0.4, { attack = 0.02 } = {}) {
      tone(at, f * 1.5, long, g, { to: f, bend: 0.16, attack, wet: 0.15 });
      tone(at, f * 2, long, g * 0.5, { type: "triangle", attack, wet: 0.25 });
      for (const off of [0.994, 1.006]) tone(at, f * 2 * off, long * 0.9, g * 0.32, { type: "sawtooth", low: [1100, 160], attack, pan: (off - 1) * 80, wet: 0.35 });
    },
    // Low brass that opens up all at once.
    brass(at, f, long = 2.2, g = 0.3) {
      for (const [times, part] of [[1, 1], [1.5, 0.6], [2, 0.7]]) for (const off of [0.995, 1.005]) tone(at, f * times * off, long, g * part * 0.5, { type: "sawtooth", low: [2600, 260], attack: 0.05, pan: (off - 1) * 100, wet: 0.5 });
    },
    // A big drum in a big room.
    drum(at, g = 0.7, f = 62) {
      tone(at, f * 3, 0.9, g, { to: f, bend: 0.07, attack: 0.002, wet: 0.5 });
      tone(at, f * 5, 0.3, g * 0.4, { to: f * 2.4, bend: 0.06, type: "triangle", attack: 0.002, wet: 0.5 });
      air(at, 0.16, 900, g * 0.8, { to: 260, sharp: 0.6, attack: 0.001, wet: 0.6 });
    },
    // moving air
    swish: (at, long = 0.4, f = 500, to = 2400, g = 0.35, rest) => air(at, long, f, g, { to, sharp: 1.1, swell: true, attack: 0.55, wet: 0.25, ...rest }),
    // It grows and is cut off: what pulls everything in before a hit.
    draw(at, long = 0.8, g = 0.35, f = 300, to = 3200) {
      air(at, long, f, g, { to, sharp: 0.9, swell: true, attack: 0.96, wet: 0.2 });
      tone(at, 90, long, g * 0.35, { to: 420, type: "sawtooth", low: [300, 1800], swell: true, attack: 0.96, wet: 0.2 });
    },
    rumble(at, long, g = 0.4, f = 170) {
      air(at, long, f, g * 1.5, { kind: "lowpass", sharp: 0.8, swell: true, attack: 0.5, wet: 0.2 });
      air(at, long, f * 2.2, g * 0.7, { sharp: 1.4, swell: true, attack: 0.5, wet: 0.3 });
    },
    hiss: (at, long, g = 0.2, f = 5200, rest) => air(at, long, f, g, { to: f * 0.7, sharp: 0.6, attack: 0.03, wet: 0.3, ...rest }),
    scrape: (at, long, f = 1800, to = 5200, g = 0.3, rest) => { for (const times of [1, 1.62]) air(at, long, f * times, g, { to: to * times, sharp: 9, swell: true, attack: 0.6, wet: 0.3, ...rest }); },
    // small things
    crackle: (at, long, n = 24, g = 0.25, f = 2600) => many(n, at, long, (t) => air(t, some(0.008, 0.035), f * some(0.5, 1.8), g * some(0.4, 1.6), { sharp: 1.8, attack: 0.001, pan: some(-0.6, 0.6), wet: 0.2 })),
    fire(at, long, g = 0.3) {
      air(at, long, 380, g, { to: 900, sharp: 0.6, swell: true, attack: 0.35, wet: 0.2 });
      air(at, long, 1700, g * 0.35, { sharp: 0.6, swell: true, attack: 0.3, wet: 0.2 });
      kit.crackle(at + long * 0.08, long * 0.8, Math.round(long * 16), g * 0.7, 2200);
    },
    zap(at, long = 0.35, g = 0.25) {
      many(Math.round(long * 60), at, long, (t) => air(t, some(0.006, 0.02), some(2500, 8000), g * some(0.5, 1.6), { sharp: 0.9, attack: 0.001, pan: some(-0.5, 0.5), wet: 0.2 }));
      tone(at, 118, long, g * 0.55, { type: "sawtooth", low: [4200, 900], attack: 0.004, wet: 0.15 });
      tone(at, 1900, long * 0.5, g * 0.16, { to: 240, type: "sawtooth", low: [6000, 900], attack: 0.002, wet: 0.2 });
    },
    thunder(at, g = 0.8, long = 1.8) {
      air(at, 0.16, 3600, g, { to: 1200, sharp: 0.4, attack: 0.001, wet: 0.5 });
      kit.zap(at, 0.22, g * 0.45);
      kit.boom(at + 0.01, g * 0.85, long);
      many(5, at + 0.15, long * 0.5, (t) => air(t, 0.4, some(140, 420), g * 0.4, { sharp: 0.8, attack: 0.03, wet: 0.5 }));
    },
    shatter(at, g = 0.35, n = 20) {
      air(at, 0.22, 6500, g * 1.1, { to: 3600, sharp: 0.6, attack: 0.001, wet: 0.4 });
      many(n, at, 0.55, (t) => kit.glass(t, some(1800, 5200), some(0.12, 0.5), g * some(0.08, 0.32), { pan: some(-0.7, 0.7) }));
    },
    sparkle: (at, long, n = 14, g = 0.07, f = 1400, up = 3) => many(n, at, long, (t) => kit.glass(t, f * 2 ** (Math.floor(some(0, up * 5)) / 5), some(0.25, 0.7), g * some(0.5, 1.2), { pan: some(-0.7, 0.7) })),
    bubbles: (at, long, n = 14, g = 0.16, f = 320) => many(n, at, long, (t) => { const one = f * some(0.7, 2.6); tone(t, one, some(0.05, 0.11), g * some(0.4, 1.2), { to: one * 2.1, attack: 0.008, pan: some(-0.5, 0.5), wet: 0.25 }); }),
    drop(at, g = 0.3, f = 820) {
      tone(at, f, 0.05, g * 0.7, { to: f * 0.55, attack: 0.002, wet: 0.5 });
      tone(at + 0.045, f * 0.62, 0.22, g, { to: f * 1.7, bend: 0.09, attack: 0.006, wet: 0.8 });
    },
    grains: (at, long, n = 60, g = 0.08, f = 4200) => many(n, at, long, (t) => air(t, 0.014, f * some(0.6, 1.6), g * some(0.4, 1.6), { sharp: 2, attack: 0.002, pan: some(-0.5, 0.5), wet: 0.1 })),
    growl(at, long, g = 0.3, f = 74) {
      tone(at, f * 1.25, long, g, { to: f, type: "sawtooth", low: [900, 380], swell: true, attack: 0.25, wet: 0.35 });
      tone(at, f * 1.29, long, g * 0.8, { to: f * 1.045, type: "square", low: [1500, 420], swell: true, attack: 0.2, wet: 0.35 });
      air(at, long, 620, g * 0.8, { to: 300, sharp: 1.8, swell: true, attack: 0.2, wet: 0.4 });
    },
  };
  return kit;
}
