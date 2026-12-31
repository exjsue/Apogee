// What the ranks sound like: a score for each of the 75 rank-ups, a short figure for an icon that opens, and two small ones.
// They are played by src/ui/sound.js with the instruments of sound-kit.js. The times of a rank-up are those of its scene
// (rank-scenes/): whoever moves a beat there moves it here too.
//
// Every rank-up ends on a chord, as every one closes its ring. The chord is the rank's own: its set gives the key and the
// instrument, its number gives the pitch and how many notes there are, so a higher rank sounds higher and fuller. The same
// notes, softer and one after the other, are the rank's figure when its icon opens.
//
// The last rank of every set should feel like the end of the game: all goes dark, a breath of nothing, a blow, and
// something huge that growls under a minor chord. Never cheerful. (John's model for it is Ten-Tails.)
import { hz, makeKit } from "./sound-kit.js";

const MAJOR = [0, 7, 12, 16, 19, 24];
const MINOR = [0, 7, 12, 15, 19, 24];
const OPEN = [0, 7, 12, 14, 19, 26];
const BARE = [0, 7, 12, 19, 24, 31];

const horn = (k, at, f, long, g) => {
  k.tone(at, f, long, g * 0.5, { type: "sawtooth", low: [Math.min(5200, f * 7), f * 1.5], attack: 0.03, wet: 0.45 });
  k.tone(at, f * 1.004, long, g * 0.45, { type: "sawtooth", low: [Math.min(4200, f * 5), f * 1.5], attack: 0.04, wet: 0.45 });
  k.tone(at, f, long, g * 0.5, { attack: 0.02, wet: 0.3 });
};
const choir = (k, at, f, long, g) => [0.996, 1, 1.005].forEach((times, j) => k.tone(at, f * times, long, g * 0.5, { type: j === 1 ? "sine" : "triangle", low: [f * 5, f * 2], attack: 0.09, pan: (j - 1) * 0.5, wet: 0.7 }));
const bell = (k, at, f, long, g) => k.bell(at, f, long, g * 0.8);
const glass = (k, at, f, long, g) => { k.glass(at, f, long, g * 0.75); k.tone(at, f, long, g * 0.35, { attack: 0.05, wet: 0.6 }); };
const string = (k, at, f, long, g) => k.pluck(at, f, long, g);
const wood = (k, at, f, long, g) => k.marimba(at, f, long * 0.7, g * 1.1);
const chip = (k, at, f, long, g) => { k.blip(at, f, long * 0.45, g * 0.42); k.marimba(at, f, long * 0.6, g * 0.6); };
const deep = (k, at, f, long, g) => horn(k, at, f / 2, long, g * 1.1);
// What goes before the end and what it is, on a low note: 47 is the B of Ten-Tails.
const dusk = (k, at, long, note) => {
  k.air(at, long, 1700, 0.38, { to: 200, sharp: 1.3, swell: true, attack: 0.85, wet: 0.4 });
  k.rumble(at, long, 0.42, 140);
  k.pad(at, long, [note, note + 6, note + 12].map(hz), 0.24, { low: [240, 1000], attack: 0.95 });
};
const doom = (k, at, note, long = 3.6) => {
  k.boom(at, 0.95, 3);
  k.thunder(at + 0.02, 0.34, 1.8);
  k.growl(at + 0.1, 2.3, 0.55, hz(note - 4));
  k.growl(at + 0.15, 1.9, 0.28, hz(note + 3));
  k.bass(at, hz(note - 12), long, 0.42);
  k.pad(at + 0.05, 3.3, [note + 12, note + 15, note + 20].map(hz), 0.18, { low: [1100, 300], attack: 0.12 });
};

// key: the lowest rank's note (60 is middle C). steps: how far above it each rank stands. chord: the notes, lowest first.
// last: the instrument of the last rank, where the set's own is too bright for it.
const SETS = {
  ascension: { key: 62, steps: [0, 2, 4, 7, 9, 12], chord: MAJOR, play: horn, last: deep },
  stars: { key: 57, steps: [0, 2, 4, 7, 9, 12], chord: OPEN, play: glass, last: deep },
  giants: { key: 52, steps: [0, 3, 5, 7, 10, 12], chord: MINOR, play: horn, last: deep },
  grades: { key: 60, steps: [0, 2, 3, 5, 7, 8], chord: MINOR, play: bell },
  threat: { key: 57, steps: [0, 3, 5, 7, 8, 12], chord: MINOR, play: horn },
  shinobi: { key: 62, steps: [0, 1, 5, 7, 8, 12], chord: BARE, play: string, last: deep },
  gates: { key: 62, steps: [0, 3, 5, 7, 10, 12], chord: BARE, play: bell, last: deep },
  eyes: { key: 61, steps: [0, 1, 3, 5, 7, 12], chord: MINOR, play: choir },
  jutsu: { key: 64, steps: [0, 2, 3, 7, 8, 12], chord: OPEN, play: string, last: deep },
  beasts: { key: 59, steps: [0, 3, 5, 7, 10, 12], chord: MINOR, play: horn },
  minecraft: { key: 60, steps: [0, 2, 4, 7, 9, 12], chord: MAJOR, play: chip, last: deep },
  ores: { key: 55, steps: [0, 2, 4, 7, 9, 12], chord: OPEN, play: wood, last: deep },
  ocean: { key: 54, steps: [0, 2, 3, 5, 7, 12], chord: OPEN, play: glass, last: deep },
  royale: { key: 57, steps: [0, 2, 4, 7, 9, 12], chord: MAJOR, play: horn, last: deep },
  meme: { key: 65, steps: [0, 2, 4, 5, 7, 12], chord: MAJOR, play: wood, last: deep },
};
const playOf = (id, rank) => (rank === 6 && SETS[id].last) || SETS[id].play;
const notesOf = (id, rank) => {
  const { key, steps, chord } = SETS[id];
  return (rank === 6 ? MINOR : chord).slice(0, Math.max(2, rank)).map((step) => hz(key + steps[rank - 1] + step));
};

// The light that runs round the ring, and the chord when it closes.
function arrive(k, id, rank, hit) {
  const notes = notesOf(id, rank);
  const long = 2.1 + 0.4 * rank;
  if (hit > 0.6) {
    k.tone(hit - 0.6, notes[1], 0.62, 0.05, { to: notes[1] * 2, swell: true, attack: 0.9, wet: 0.6 });
    k.air(hit - 0.6, 0.62, 1800, 0.06, { to: 6400, sharp: 2.5, swell: true, attack: 0.9, wet: 0.4 });
  }
  const play = playOf(id, rank);
  notes.forEach((f, j) => play(k, hit + 0.012 * j, f, long, 0.42 / Math.sqrt(notes.length)));
  k.glass(hit + 0.03, notes[1] * 4, 0.9, 0.035);
  if (rank > 4) play(k, hit, notes[0] / 2, long, 0.2);
  if (rank > 3) k.tone(hit, notes[0], long, 0.16, { to: notes[0] / 2, bend: 0.12, wet: 0.2 });
}

// One for each rank-up, by the rank that is reached. k: the instruments. t is always a moment of the scene.
const RISE = {
  // ---- Ascension ----
  "ascension-2": (k) => { // sand runs, the glass breaks, three blows forge the sword
    k.grains(0.05, 0.75, 70, 0.1);
    k.crackle(0.5, 0.3, 7, 0.2, 4200);
    k.shatter(0.8, 0.42, 22);
    k.fire(1.05, 1.2, 0.2);
    k.draw(1.12, 0.6, 0.16);
    [1.72, 2.02, 2.32].forEach((t, j) => { k.clang(t, 640 + 60 * j, 0.7, 0.2); k.thud(t, 0.4, 95); });
    k.scrape(2.75, 0.5, 2600, 6800, 0.1);
  },
  "ascension-3": (k) => { // the sword turns and goes into the ground, leaves open one by one
    k.swish(0.05, 0.5, 500, 2600, 0.4);
    k.swish(0.56, 0.17, 1500, 3800, 0.4);
    k.thud(0.72, 0.8, 62);
    k.clang(0.73, 480, 1.1, 0.13);
    k.rocks(0.74, 0.3, 0.3, 8);
    for (let j = 0; j < 5; j++) for (const late of [0, 0.05]) k.pluck(0.94 + j * 0.21 + late, hz(74 + [0, 2, 4, 7, 9][j] + (late ? 12 : 0)), 0.35, 0.07, { pan: late ? 0.4 : -0.4 });
    k.sparkle(2.05, 0.9, 10, 0.05, 1500);
  },
  "ascension-4": (k) => { // the storm, two weak leaders, the strike and its echo
    k.air(0, 1.15, 320, 0.5, { to: 1300, sharp: 1.6, swell: true, attack: 0.85, wet: 0.4 });
    k.rumble(0.1, 1.1, 0.35);
    k.zap(0.62, 0.1, 0.16);
    k.zap(0.86, 0.12, 0.2);
    k.thunder(1.12, 0.95, 2);
    k.thunder(1.34, 0.4, 1.4);
    k.crackle(1.5, 1.5, 26, 0.16, 5200);
  },
  "ascension-5": (k) => { // the bolt leaves, three heaves of rock, two cuts of lightning
    k.swish(0.1, 0.32, 700, 5200, 0.4);
    [0.32, 0.62, 0.9].forEach((t, j) => { k.thud(t + 0.08, 0.6 + 0.12 * j, 60 - 5 * j); k.rocks(t, 0.3, 0.45, 12); });
    k.rumble(0.3, 1.2, 0.45);
    k.thunder(1.28, 0.55, 1);
    k.thunder(1.56, 0.9, 2);
    k.rocks(1.7, 0.9, 0.22, 14);
  },
  "ascension-6": (k) => { // dawn, the mountain opens, three plates are racked in, a gleam
    k.pad(0, 1.7, [73.4, 146.8, 174.6, 220], 0.2, { low: [300, 1300], attack: 0.8 });
    k.rumble(0.4, 1.5, 0.5);
    k.rocks(0.95, 0.9, 0.3, 14);
    [1.82, 1.98, 2.14].forEach((t, j) => { k.clang(t, 520 + 90 * j, 0.6, 0.17); k.thud(t, 0.42 + 0.08 * j, 80); });
    k.scrape(2.65, 0.7, 2400, 7600, 0.1);
    // drums climb with it, and the last plate is the summit: no one is above it and it is very quiet up there
    [0.95, 1.2, 1.4, 1.56, 1.69].forEach((t, j) => k.drum(t, 0.3 + 0.09 * j, 74));
    doom(k, 2.14, 38);
    k.brass(2.16, hz(50), 2.8, 0.26);
  },
  // ---- Stars ----
  "stars-2": (k) => { // an ember falls, nearly dies, and catches
    k.tone(0, 1250, 0.95, 0.09, { to: 380, wet: 0.6, attack: 0.05 });
    k.crackle(0.1, 0.8, 9, 0.16, 3200);
    k.crackle(1.0, 0.06, 4, 0.3, 3800);
    k.air(1.2, 0.5, 300, 0.6, { to: 1500, sharp: 0.6, attack: 0.1, wet: 0.3 });
    k.fire(1.25, 1.9, 0.38);
  },
  "stars-3": (k) => { // the fire is packed into a ball and lights one ray at a time
    k.draw(0.1, 1.18, 0.3, 260, 2600);
    k.fire(0, 0.8, 0.2);
    k.thud(1.3, 0.6, 70);
    k.swish(1.3, 0.5, 800, 4200, 0.35, { attack: 0.15 });
    for (let j = 0; j < 8; j++) k.glass(1.34 + j * 0.09, hz(76 + [0, 2, 4, 7, 9, 12, 14, 16][j]), 0.6, 0.085, { pan: Math.sin(j * 2.4) * 0.6 });
  },
  "stars-4": (k) => { // a companion spirals in, ever faster, until they touch
    let [t, gap] = [0.08, 0.27];
    for (let j = 0; t < 1.56; j++) { k.tone(t, 330 + 260 * (t / 1.6) ** 2, 0.13, 0.15, { type: "triangle", pan: j % 2 ? 0.7 : -0.7, attack: 0.02, wet: 0.4 }); t += gap; gap = Math.max(0.035, gap * 0.82); }
    k.draw(0.5, 1.1, 0.24);
    k.boom(1.6, 0.75, 1.5);
    k.swish(1.6, 0.8, 1200, 5600, 0.3, { attack: 0.1 });
    k.sparkle(1.7, 1.3, 14, 0.06, 1500);
  },
  "stars-5": (k) => { // it swells, falls in on itself, goes silent, and tears open
    k.pad(0, 1.2, [110, 164.8, 220], 0.2, { low: [250, 1500], attack: 0.9 });
    k.rumble(0.2, 1, 0.4);
    k.draw(0.85, 0.42, 0.45, 500, 4200);
    k.tone(1.15, 900, 0.2, 0.2, { to: 70, wet: 0.1 });
    k.thunder(1.62, 0.55, 1.4); // after the silence
    k.boom(1.62, 1, 2.6);
    k.air(1.64, 2.2, 5200, 0.34, { to: 420, sharp: 0.5, attack: 0.02, wet: 0.6 });
    k.sparkle(2, 1.8, 18, 0.05, 1300);
  },
  "stars-6": (k) => { // the star falls into itself, a point of light, the hole grows, the disk winds up, a glint runs along it
    k.pad(0, 1.15, [110, 220, 261.6, 330], 0.14, { low: [2000, 300], attack: 0.2 });
    k.air(0.1, 1.05, 2600, 0.38, { to: 240, sharp: 1.4, swell: true, attack: 0.85, wet: 0.4 });
    k.tone(0.15, 740, 1.02, 0.2, { to: 58, swell: true, attack: 0.7, wet: 0.4 });
    k.many(18, 0.15, 0.85, (t) => k.tone(t, k.some(900, 2200), 0.3, 0.035, { to: 200, pan: k.some(-0.8, 0.8), wet: 0.5 }));
    k.glass(1.17, 2093, 0.5, 0.1);
    k.boom(1.3, 0.95, 3.2);
    k.tone(1.3, 55, 3.6, 0.42, { to: 41, swell: true, attack: 0.3, wet: 0.2 });
    k.bass(1.75, hz(33), 3.6, 0.42);
    k.growl(1.45, 3, 0.5, 43.7);
    k.growl(1.55, 2.6, 0.32, 65.4);
    k.pad(1.3, 3.7, [55, 82.4, 87.3, 130.8], 0.28, { low: [260, 900], attack: 0.4 });
    [57, 60, 64].forEach((note, j) => choir(k, 1.8 + 0.06 * j, hz(note), 3.6, 0.13)); // far away, and cold
    for (let j = 0; j < 11; j++) k.swish(1.85 + 1.55 * (j / 11) ** 0.75, 0.32, 420 + 70 * j, 1500 + 160 * j, 0.15 + 0.012 * j, { pan: Math.sin(j * 1.6) * 0.8 }); // round and round
    k.scrape(3.05, 0.95, 2400, 5200, 0.05, { pan: 0.3 });
    for (let j = 0; j < 7; j++) k.glass(3.1 + j * 0.115, hz(69 + [15, 12, 8, 7, 3, 1, 0][j]), 0.8, 0.045 - 0.004 * j, { pan: -0.7 + 0.23 * j }); // the last light goes down with it
    k.tone(3.1, 82.4, 2.4, 0.16, { to: 41.2, attack: 0.3, wet: 0.4 });
  },
  // ---- Grades ----
  "grades-2": (k) => { // one clean cut, the halves slide off, shut again along the same line
    k.swish(0.22, 0.2, 1200, 6400, 0.4);
    k.scrape(0.38, 0.4, 3600, 7600, 0.22, { attack: 0.1 });
    k.swish(0.6, 0.5, 900, 350, 0.22);
    k.scrape(1.12, 0.28, 5200, 2600, 0.14);
    k.clang(1.4, 900, 0.5, 0.12);
    k.thud(1.4, 0.35, 95);
  },
  "grades-3": (k) => { // seven strips slide past each other
    for (let j = 0; j < 7; j++) {
      const at = 0.2 + j * 0.055;
      k.scrape(at, 0.34, 2200 + 420 * j, 4400 + 520 * j, 0.11, { pan: j % 2 ? 0.6 : -0.6 });
      k.click(at + 0.36, 0.34, 1500 + 220 * j, { pan: j % 2 ? 0.5 : -0.5 });
    }
    k.thud(0.95, 0.45, 90);
  },
  "grades-4": (k) => { // a black flash, and only an outline is left
    k.draw(0.05, 0.56, 0.4, 260, 2200);
    k.boom(0.62, 0.85, 1.2);
    k.zap(0.62, 0.45, 0.36);
    k.crackle(0.9, 0.6, 14, 0.2, 5200);
    k.scrape(1.12, 0.95, 2600, 5600, 0.08);
    k.sparkle(1.9, 0.5, 6, 0.05, 1900, 2);
  },
  "grades-5": (k) => { // the hollow number fills up to the brim; four drops run off
    k.air(0.2, 1.55, 380, 0.34, { to: 1500, sharp: 1.8, swell: true, attack: 0.85, wet: 0.3 });
    k.bubbles(0.25, 1.4, 26, 0.16, 300);
    k.tone(0.25, 170, 1.5, 0.14, { to: 420, swell: true, attack: 0.9, wet: 0.3 });
    k.thud(1.75, 0.35, 80);
    [0.15, 0.42, 0.72, 0.95].forEach((t, j) => k.drop(1.75 + t + 0.49, 0.2, 760 + 70 * j));
  },
  "grades-6": (k) => { // a dark domain closes, one crack, then it all falls away
    k.air(0.1, 0.65, 900, 0.45, { to: 180, sharp: 0.9, swell: true, attack: 0.7, wet: 0.4 });
    k.thud(0.72, 0.7, 48);
    k.pad(0.6, 1.3, [65.4, 98, 103.8, 130.8], 0.26, { low: [420, 900], attack: 0.3 });
    k.shatter(1.3, 0.2, 5);
    k.crackle(1.32, 0.34, 12, 0.25, 3800);
    k.shatter(1.65, 0.5, 34);
    k.boom(1.66, 0.7, 1.8);
    k.sparkle(2.1, 1.3, 14, 0.045, 1700);
    // the bass drops out under the glass, and a great bell tolls twice
    k.draw(1.32, 0.33, 0.3);
    k.bass(1.66, hz(32), 3.6, 0.5);
    k.growl(1.75, 2.4, 0.5, 51.9);
    k.growl(1.8, 2, 0.26, 77.8);
    [1.95, 3.05].forEach((t, j) => { k.bell(t, hz(44), 2.6, 0.26 - 0.08 * j); k.drum(t, 0.6 - 0.2 * j, 52); });
  },
  // ---- Threat Level ----
  "threat-2": (k) => { // the moon comes up, eyes open, a howl
    k.pad(0, 1.6, [110, 164.8, 246.9], 0.12, { low: [400, 1200], attack: 0.6 });
    k.air(0.1, 1.4, 420, 0.16, { to: 700, sharp: 2, swell: true, attack: 0.5, wet: 0.5 });
    k.click(1.06, 0.25, 1800);
    k.click(1.36, 0.2, 2100);
    k.growl(1, 0.6, 0.2, 98);
    k.thud(1.55, 0.6, 64);
    k.tone(1.62, 330, 0.55, 0.17, { to: 587, type: "triangle", low: [1800, 2400], swell: true, attack: 0.8, wet: 0.8 });
    k.tone(2.12, 587, 1.1, 0.2, { to: 470, type: "triangle", low: [2400, 1200], attack: 0.05, wet: 0.9 });
  },
  "threat-3": (k) => { // three claws go through it
    [0.5, 0.67, 0.84].forEach((t, j) => {
      k.swish(t - 0.09, 0.15, 1400, 5200, 0.45, { pan: (j - 1) * 0.5 });
      k.scrape(t, 0.24, 3400 - 400 * j, 1300, 0.3, { attack: 0.08, pan: (j - 1) * 0.5 });
      k.thud(t, 0.5 + 0.08 * j, 82);
    });
    k.growl(0.92, 0.95, 0.36, 82);
    [1.47, 1.63, 1.79].forEach((t) => k.scrape(t, 0.3, 4200, 7600, 0.05));
  },
  "threat-4": (k) => { // the marks heat up, bend, and become horns and a face
    k.hiss(0.1, 1, 0.2, 4200);
    k.fire(0.1, 1.3, 0.26);
    k.tone(0.65, 74, 0.9, 0.3, { to: 220, type: "sawtooth", low: [400, 1700], swell: true, attack: 0.9, wet: 0.4 });
    k.scrape(0.7, 0.8, 700, 1500, 0.14);
    k.boom(1.55, 0.7, 1.6);
    k.growl(1.6, 1.1, 0.38, 62);
    k.heart(1.95, 0.4);
    k.air(1.7, 1.4, 260, 0.2, { sharp: 0.7, swell: true, attack: 0.3, wet: 0.5 });
  },
  "threat-5": (k) => { // fire swallows it, wings open, beat twice and blow it out
    k.fire(0.1, 1.7, 0.45);
    k.draw(0.7, 0.66, 0.24);
    k.swish(1.35, 0.35, 260, 1100, 0.6, { attack: 0.3 });
    k.growl(1.45, 1, 0.42, 58);
    [1.75, 2.15].forEach((t, j) => { k.air(t, 0.42, 900, 0.75 + 0.15 * j, { to: 170, sharp: 0.7, swell: true, attack: 0.3, wet: 0.3 }); k.thud(t + 0.12, 0.75 + 0.15 * j, 50); });
    k.fire(2.25, 0.9, 0.18);
  },
  "threat-6": (k) => { // even the dragon bows; it comes apart into gold, the world holds its breath, and a sun opens that nothing can stand against
    k.growl(0.05, 0.9, 0.36, 62);
    k.sparkle(0.45, 1.1, 22, 0.035, 1100);
    k.air(0.3, 1.5, 2200, 0.4, { to: 200, sharp: 1.3, swell: true, attack: 0.85, wet: 0.4 });
    k.rumble(0.3, 1.5, 0.45, 140);
    k.pad(0.3, 1.5, [55, 65.4, 82.4, 110], 0.28, { low: [240, 1000], attack: 0.95 });
    k.tone(1.68, 640, 0.18, 0.22, { to: 50, wet: 0.2 }); // to a point, then nothing
    k.boom(2.05, 1, 3.2);
    k.thunder(2.07, 0.36, 1.8);
    k.growl(2.15, 2.6, 0.5, 55);
    k.growl(2.2, 2.2, 0.26, 82.4);
    k.bass(2.05, hz(33), 3.8, 0.45);
    k.pad(2.1, 3.6, [110, 130.8, 164.8, 174.6], 0.24, { low: [1300, 300], attack: 0.12 });
    [57, 60, 64, 69].forEach((note, j) => choir(k, 2.1 + 0.05 * j, hz(note), 3.6, 0.2)); // voices, all in minor
    [2.05, 3, 3.95].forEach((t, j) => k.bell(t, hz(45), 2.4, 0.26 - 0.06 * j)); // a bell tolls for the rest
  },
  // ---- Shinobi ----
  "shinobi-2": (k) => { // the kunai flies off, two come back and meet
    k.swish(0.4, 0.24, 1200, 5200, 0.4, { pan: 0.4 });
    k.swish(0.94, 0.26, 1000, 4600, 0.42, { pan: -0.6 });
    k.clang(1.18, 980, 0.5, 0.16, { pan: -0.2 });
    k.swish(1.18, 0.2, 1200, 5000, 0.42, { pan: 0.6 });
    k.clang(1.36, 1180, 1.1, 0.26);
    k.crackle(1.36, 0.35, 12, 0.18, 6000);
  },
  "shinobi-3": (k) => { // a whirl that gets faster, then a shuriken sticks
    let [t, gap] = [0.1, 0.24];
    for (let j = 0; t < 1.5; j++) { k.swish(t, Math.max(0.09, gap), 700 + 900 * (t / 1.5), 2200 + 1500 * (t / 1.5), 0.22 + 0.14 * (t / 1.5), { pan: j % 2 ? 0.6 : -0.6 }); t += gap; gap = Math.max(0.055, gap * 0.86); }
    k.swish(1.48, 0.27, 900, 6000, 0.5, { attack: 0.9 });
    k.knock(1.75, 240, 0.6);
    k.thud(1.75, 0.55, 90);
    k.clang(1.76, 1500, 0.6, 0.08);
    k.tone(1.77, 210, 0.45, 0.14, { to: 190, type: "triangle", wet: 0.2 }); // it quivers in the wood
  },
  "shinobi-4": (k) => { // shadow clones: a puff, four of them, each a blade
    k.click(0.2, 0.3, 1200);
    k.click(0.3, 0.3, 1500);
    k.air(0.42, 0.5, 900, 0.75, { to: 380, sharp: 0.6, attack: 0.006, wet: 0.35 });
    [0, 1, 2, 3].forEach((j) => { k.swish(0.62 + j * 0.13, 0.22, 700, 2300, 0.28, { pan: [-0.7, 0.7, -0.4, 0.4][j] }); k.air(1.4 + j * 0.035, 0.25, 1300, 0.3, { to: 600, sharp: 0.7, attack: 0.004, pan: [-0.7, 0.7, -0.4, 0.4][j] }); k.clang(1.47 + j * 0.05, 1050 + 130 * j, 0.45, 0.1, { pan: [-0.7, 0.7, -0.4, 0.4][j] }); });
    k.swish(1.55, 1.1, 2600, 700, 0.24, { attack: 0.2 });
  },
  "shinobi-5": (k) => { // folded shut like a fan, then it snaps open blade by blade and spins up
    for (let j = 0; j < 4; j++) k.click(0.3 + j * 0.09, 0.36, 1400 + 260 * j);
    k.thud(0.62, 0.35, 100);
    for (let j = 0; j < 3; j++) { k.scrape(1.03 + j * 0.15, 0.11, 2600, 5600, 0.22); k.clang(1.13 + j * 0.15, 860 + 150 * j, 0.5, 0.17); k.thud(1.13 + j * 0.15, 0.4, 88); }
    for (let j = 0; j < 9; j++) k.swish(1.85 + j * 0.12 + j * j * 0.006, 0.22, 800, 2900 - 130 * j, 0.32 - 0.025 * j, { pan: j % 2 ? 0.6 : -0.6 });
  },
  "shinobi-6": (k) => { // leaves in the wind, the hat comes down, the seal is stamped
    k.air(0, 1.5, 500, 0.42, { to: 1200, sharp: 1.3, swell: true, attack: 0.6, wet: 0.5 });
    k.grains(0.1, 1.5, 60, 0.12, 3200);
    k.swish(1.3, 0.45, 1500, 380, 0.35);
    k.thud(1.75, 0.75, 66);
    k.boom(1.75, 0.35, 1);
    k.pluck(1.76, hz(50), 1.8, 0.24);
    k.swish(2.05, 0.38, 500, 1400, 0.2, { attack: 0.85 });
    k.knock(2.45, 210, 0.65);
    k.thud(2.45, 0.85, 58);
    k.pluck(2.47, hz(74), 1.6, 0.16);
    k.air(2.5, 1.6, 900, 0.16, { to: 400, sharp: 1.2, swell: true, attack: 0.3, wet: 0.5 });
    // big drums call the village out, and answer the seal
    [0.7, 0.98, 1.2, 1.36, 1.5].forEach((t, j) => k.drum(t, 0.24 + 0.09 * j, 78));
    k.drum(1.75, 0.9, 56);
    k.bass(1.76, hz(38), 1.1, 0.4);
    [2.05, 2.2].forEach((t) => k.drum(t, 0.4, 80));
    doom(k, 2.45, 38);
  },
  // ---- Eight Gates ----
  "gates-2": (k) => { // two heartbeats pull the chain tight, the third snaps it
    const chain = (at, n, g) => { for (let j = 0; j < n; j++) k.clang(at + j * 0.032, k.some(1300, 2600), 0.14, g, { pan: k.some(-0.5, 0.5) }); };
    k.heart(0.2, 0.7);
    chain(0.24, 5, 0.06);
    k.heart(0.8, 0.85);
    chain(0.84, 6, 0.08);
    k.scrape(1, 0.44, 700, 1500, 0.12);
    k.thud(1.4, 0.9, 54);
    k.clang(1.46, 700, 1.1, 0.27);
    chain(1.5, 12, 0.1);
    k.crackle(1.46, 0.4, 14, 0.2, 5200);
  },
  "gates-3": (k) => { // cracks run out from the core until the gate is blown off
    k.rumble(0, 1.5, 0.45);
    k.many(16, 0.2, 1.25, (t) => k.click(t, 0.3, k.some(700, 2400), { pan: k.some(-0.6, 0.6) }));
    k.rocks(0.6, 0.9, 0.3, 14);
    k.draw(0.9, 0.6, 0.25);
    k.boom(1.5, 0.95, 1.5);
    k.rocks(1.52, 0.9, 0.5, 24);
  },
  "gates-4": (k) => { // a vault: the wheel turns, clicks three times, the door slides open on light
    [0.15, 0.6, 1.02].forEach((t, j) => {
      for (let n = 0; n < 5; n++) k.click(t + n * 0.04, 0.2, 2600);
      k.clang(t + 0.22, 420 + 60 * j, 0.35, 0.15);
      k.thud(t + 0.22, 0.55, 92);
    });
    k.thud(1.5, 0.6, 60);
    k.air(1.5, 0.75, 240, 0.5, { to: 520, sharp: 1.3, swell: true, attack: 0.3, wet: 0.3 });
    k.scrape(1.5, 0.7, 420, 620, 0.12);
    k.pad(1.55, 2, [293.7, 440, 587.3, 880], 0.13, { low: [900, 3400], attack: 0.25 });
  },
  "gates-5": (k) => { // fists faster than you can see, a fan of fire, one last blow
    for (let j = 0; j < 36; j++) { const t = 0.35 + j * 0.027; k.thud(t, 0.16 + 0.006 * j, 105 + (j % 5) * 9, { pan: j % 2 ? 0.4 : -0.4 }); if (j % 2) k.swish(t - 0.03, 0.07, 1200, 3200, 0.16, { pan: j % 4 === 1 ? 0.5 : -0.5 }); }
    k.fire(0.4, 1.3, 0.4);
    k.draw(1.2, 0.42, 0.42);
    k.boom(1.62, 1, 1.8);
    k.air(1.63, 1, 1700, 0.5, { to: 380, sharp: 0.5, attack: 0.01, wet: 0.4 });
    k.fire(1.7, 1.8, 0.3);
  },
  "gates-6": (k) => { // the heart slows and stops; nothing; then the last gate opens
    k.heart(0.28, 0.85);
    k.heart(0.98, 0.65);
    k.heart(1.85, 0.42);
    // the light goes out of everything under the last beats
    k.air(0.5, 1.7, 1500, 0.34, { to: 180, sharp: 1.3, swell: true, attack: 0.85, wet: 0.4 });
    k.rumble(0.6, 1.6, 0.42, 130);
    k.pad(0.4, 1.8, [73.4, 87.3, 110], 0.24, { low: [240, 950], attack: 0.92 });
    k.tone(2.12, 880, 0.62, 0.07, { swell: true, attack: 0.1, wet: 0.5 }); // the flat line, then silence
    for (let j = 0; j < 8; j++) k.clang(2.98 + j * 0.055, 190 + 26 * j, 0.7, 0.09, { pan: j % 2 ? 0.6 : -0.6 });
    k.boom(2.95, 0.6, 0.8);
    // and what stood behind the gate
    k.boom(3.43, 1, 3);
    k.thunder(3.45, 0.5, 1.8);
    k.growl(3.5, 2.4, 0.6, 55);
    k.growl(3.55, 2, 0.32, 77.8);
    k.rocks(3.55, 1.5, 0.28, 18);
    k.bass(3.43, hz(26), 3, 0.45);
    k.pad(3.5, 2.9,[73.4, 87.3, 116.5, 146.8], 0.2, { low: [900, 300], attack: 0.15 });
    [3.8, 4.05, 4.75, 5].forEach((t, j) => k.thud(t, j % 2 ? 0.75 : 0.5, 48)); // it beats again
  },
  // ---- Eyes ----
  "eyes-2": (k) => { // the eye focuses, a second tomoe tears loose
    k.tone(0, 300, 0.7, 0.12, { to: 620, swell: true, attack: 0.8, wet: 0.5 });
    k.air(0.25, 1.35, 700, 0.24, { to: 1500, sharp: 2.6, swell: true, attack: 0.5, wet: 0.4 });
    k.tone(0.55, 180, 0.18, 0.2, { to: 520, type: "triangle", swell: true, attack: 0.9 });
    k.click(0.72, 0.5, 1700);
    k.thud(0.72, 0.4, 96);
    k.swish(0.74, 0.5, 2600, 800, 0.32, { attack: 0.2 });
    k.glass(1.36, 1175, 0.7, 0.09);
  },
  "eyes-3": (k) => { // a blink, dark, open again with one more drop
    k.swish(0.1, 0.22, 1200, 300, 0.36);
    k.thud(0.32, 0.42, 72);
    k.pad(0.3, 0.6, [69.3, 103.8, 110], 0.22, { low: [300, 700], attack: 0.5 });
    k.swish(0.78, 0.26, 400, 3000, 0.45, { attack: 0.35 });
    k.thud(0.82, 0.55, 84);
    k.drop(1.05, 0.26, 640);
    k.air(1.05, 1.1, 1700, 0.22, { to: 600, sharp: 2.4, swell: true, attack: 0.15, wet: 0.5 });
  },
  "eyes-4": (k) => { // the room goes dark, three spin until they melt and set as blades
    k.pad(0.1, 1.2, [69.3, 104, 146.8], 0.22, { low: [250, 900], attack: 0.8 });
    let [t, gap] = [0.08, 0.26];
    for (let j = 0; t < 1.12; j++) { k.swish(t, Math.max(0.08, gap), 500 + 700 * t, 1500 + 1600 * t, 0.2 + 0.14 * t, { pan: j % 2 ? 0.7 : -0.7 }); t += gap; gap = Math.max(0.04, gap * 0.83); }
    k.draw(0.55, 0.6, 0.3);
    k.boom(1.15, 0.8, 1.6);
    k.scrape(1.2, 0.4, 3600, 6800, 0.18, { attack: 0.15 });
    k.swish(1.25, 1.5, 2600, 500, 0.3, { attack: 0.1 });
  },
  "eyes-5": (k) => { // a second eye comes, both are laid over each other, the last turn clicks home
    k.air(0.05, 1.4, 500, 0.24, { to: 1200, sharp: 2.2, swell: true, attack: 0.8, pan: 0.5, wet: 0.4 });
    k.tone(0.1, 208, 1.4, 0.12, { to: 277, swell: true, attack: 0.9, pan: -0.5, wet: 0.5 });
    k.tone(0.1, 330, 1.4, 0.12, { to: 277, swell: true, attack: 0.9, pan: 0.5, wet: 0.5 });
    k.draw(1.05, 0.45, 0.24);
    k.boom(1.5, 0.75, 1.5);
    k.glass(1.52, 1109, 1.4, 0.1);
    for (let j = 0; j < 6; j++) k.click(1.62 + j * 0.05 + j * j * 0.017, 0.2, 2400);
    k.clang(2.42, 740, 0.7, 0.17);
    k.thud(2.42, 0.6, 84);
  },
  "eyes-6": (k) => { // the pattern drains away, silence, one drop into still water, rings
    k.air(0.1, 0.95, 1700, 0.28, { to: 240, sharp: 2, swell: true, attack: 0.6, wet: 0.4 });
    k.tone(0.15, 520, 0.9, 0.12, { to: 92, swell: true, attack: 0.5, wet: 0.4 });
    k.drop(1.62, 0.6, 700); // out of the silence
    k.pad(1.75, 3, [138.6, 207.7, 277.2, 311.1], 0.17, { type: "triangle", low: [500, 2400], attack: 0.4 });
    [1.86, 2.16, 2.5].forEach((t, j) => k.bell(t, hz(73 + [0, 3, 7][j]), 2.4 - 0.3 * j, 0.11, { pan: (j - 1) * 0.6 }));
    k.tone(1.7, 69.3, 2.6, 0.24, { wet: 0.3, attack: 0.2 });
    // the drop is small and what it wakes is not: the deep opens right after it
    k.boom(1.8, 0.7, 2.8);
    k.bass(1.8, hz(25), 3.9, 0.62, { attack: 0.08 });
    k.growl(1.95, 2.6, 0.42, 55.4);
    [49, 56, 61, 64].forEach((note, j) => choir(k, 1.9 + 0.08 * j, hz(note), 3.4, 0.16));
    [2.5, 3.2].forEach((t, j) => k.drum(t, 0.55 - 0.15 * j, 46));
  },
  // ---- Jutsu ----
  "jutsu-2": (k) => { // the scroll snaps shut, spins, opens, and a brush writes
    k.air(0.1, 0.4, 1500, 0.35, { to: 3200, sharp: 1, swell: true, attack: 0.8, wet: 0.15 });
    k.knock(0.5, 520, 0.5);
    [0.62, 0.78, 0.94].forEach((t, j) => k.swish(t, 0.17, 800, 2400, 0.28, { pan: j % 2 ? 0.5 : -0.5 }));
    k.knock(1.12, 400, 0.4);
    k.air(1.12, 0.28, 3000, 0.4, { to: 1300, sharp: 0.9, attack: 0.02, wet: 0.2 });
    [[1.45, 0.24], [1.72, 0.2], [1.95, 0.25]].forEach(([t, long]) => k.air(t, long, 2100, 0.36, { to: 3400, sharp: 1.4, swell: true, attack: 0.3, wet: 0.2 }));
    k.pluck(2.24, hz(76), 1, 0.12);
  },
  "jutsu-3": (k) => { // the letter melts into a tide, the wave breaks
    k.many(9, 0.2, 0.7, (t, j) => k.drop(t, 0.13, 620 + 60 * (j % 4)));
    k.air(0.2, 1.28, 260, 0.5, { to: 900, sharp: 0.7, swell: true, attack: 0.9, wet: 0.3 });
    k.air(1.42, 1.5, 3000, 0.75, { to: 480, sharp: 0.45, attack: 0.05, wet: 0.45 });
    k.thud(1.44, 0.5, 58);
    k.bubbles(1.6, 1.2, 18, 0.12, 420);
    [2.4, 2.75, 3.05].forEach((t, j) => k.drop(t, 0.14, 900 - 80 * j));
  },
  "jutsu-4": (k) => { // a thousand birds climb the rods, meet, and burn a letter in
    k.many(70, 0.1, 1.3, (t) => { const f = k.some(2600, 5600); k.tone(t, f, 0.05, 0.05 + 0.06 * t, { to: f * k.some(0.6, 1.5), type: "triangle", attack: 0.01, pan: k.some(-0.8, 0.8), wet: 0.2 }); });
    k.zap(0.15, 1.25, 0.13);
    k.draw(0.85, 0.6, 0.26);
    k.thunder(1.45, 0.85, 1.4);
    k.hiss(1.6, 0.9, 0.16, 5600);
    k.many(8, 1.8, 1.05, (t) => k.zap(t, 0.06, 0.13));
  },
  "jutsu-5": (k) => { // a sphere of spinning chakra grinds the letter down, swells, and turns to gold
    k.air(0.1, 1.65, 420, 0.5, { to: 1500, sharp: 2.2, swell: true, attack: 0.9, wet: 0.3 });
    for (let j = 0; j < 20; j++) k.swish(0.2 + 1.5 * (j / 20) ** 0.8, 0.12, 900 + 50 * j, 2300 + 80 * j, 0.14 + 0.006 * j, { pan: j % 2 ? 0.7 : -0.7 });
    k.grains(0.3, 0.8, 50, 0.13, 2300);
    k.tone(0.2, 130, 1.55, 0.2, { to: 390, type: "triangle", swell: true, attack: 0.95, wet: 0.3 });
    k.boom(1.75, 0.8, 1.5);
    k.sparkle(1.85, 1.5, 20, 0.06, 1500);
  },
  "jutsu-6": (k) => { // slammed shut, a seal burns outward, S comes up out of the smoke
    k.swish(0.1, 0.38, 600, 2600, 0.35, { attack: 0.95 });
    k.knock(0.48, 260, 0.6);
    k.thud(0.5, 0.95, 52);
    k.hiss(0.6, 1.3, 0.2, 3800);
    for (let j = 0; j < 7; j++) k.knock(0.62 + j * 0.12, 300 + 34 * j, 0.22, { pan: Math.sin(j * 2.2) * 0.7 });
    k.pad(0.6, 1.5, [82.4, 123.5, 130.8], 0.26, { low: [260, 1100], attack: 0.9 });
    [1.47, 1.95].forEach((t) => k.thud(t, 0.5, 50));
    k.boom(2.05, 1, 2.2);
    k.air(2.06, 1.5, 1000, 0.5, { to: 260, sharp: 0.5, attack: 0.02, wet: 0.5 });
    k.growl(2.1, 1.1, 0.2, 60);
    // drums run round the seal as it burns, and a gong for what comes out of it
    [0.62, 0.86, 1.1, 1.34, 1.54, 1.7, 1.83, 1.94].forEach((t, j) => k.drum(t, 0.18 + 0.06 * j, j % 2 ? 82 : 66));
    k.bass(2.05, hz(28), 3.8, 0.6);
    k.growl(2.15, 2.4, 0.5, 65.4);
    k.growl(2.2, 2, 0.3, 98);
    k.clang(2.06, 128, 3.2, 0.24);
  },
  // ---- Tailed Beasts ----
  "beasts-2": (k) => { // the tail slams down, sand jumps, two tails rise
    k.swish(0.42, 0.3, 300, 1300, 0.5, { attack: 0.9 });
    k.thud(0.72, 1, 52);
    k.air(0.72, 0.7, 2600, 0.42, { to: 900, sharp: 0.6, attack: 0.005, wet: 0.3 });
    k.grains(0.75, 1.9, 90, 0.14, 3400);
    [1.15, 1.42].forEach((t, j) => k.swish(t, 0.5, 340, 1700, 0.42, { attack: 0.35, pan: j ? 0.6 : -0.6 }));
    k.growl(1.2, 0.9, 0.2, 90);
  },
  "beasts-3": (k) => { // it boils until it blows; two jets of steam
    k.bubbles(0.05, 1.25, 46, 0.19, 230);
    k.rumble(0.2, 1.15, 0.35);
    k.tone(0.5, 520, 0.85, 0.08, { to: 1500, swell: true, attack: 0.95, wet: 0.4 });
    k.boom(1.35, 0.8, 1.2);
    [-0.6, 0.6].forEach((pan) => k.hiss(1.36, 1.6, 0.34, 4600, { pan }));
    k.growl(1.45, 0.9, 0.22, 84);
  },
  "beasts-4": (k) => { // the tails beat like wings until they blur; seven when they stop
    let t = 0.15;
    for (let j = 0; t < 1.58; j++) { const u = t / 1.6; k.tone(t, 150 + 60 * u, 0.05, 0.12 + 0.12 * u, { type: "sawtooth", low: [1500 + 1200 * u, 700], attack: 0.01, pan: j % 2 ? 0.5 : -0.5, wet: 0.2 }); t += 0.07 - 0.048 * Math.min(1, u * 1.4); }
    k.air(0.3, 1.3, 900, 0.3, { to: 2200, sharp: 1.8, swell: true, attack: 0.85, wet: 0.3 });
    k.thud(1.6, 0.75, 70);
    k.swish(1.6, 0.6, 2600, 420, 0.5, { attack: 0.08 });
    k.sparkle(1.7, 1.3, 14, 0.045, 1600);
  },
  "beasts-5": (k) => { // the cloak bubbles over the tails, they curl in, it roars
    k.bubbles(0.1, 1.6, 30, 0.15, 150);
    k.fire(0.2, 1.7, 0.28);
    k.growl(0.7, 1.2, 0.2, 60);
    k.click(1.42, 0.3, 1500);
    k.draw(1.4, 0.6, 0.4);
    k.boom(2, 0.95, 2);
    k.growl(2, 1.5, 0.6, 72);
    k.growl(2.03, 1.3, 0.35, 109);
    k.fire(2.1, 2, 0.35);
  },
  "beasts-6": (k) => { // every tail is dragged into one sphere, it shrinks to a point, and something worse comes out
    k.air(0.3, 1.75, 1600, 0.42, { to: 200, sharp: 1.3, swell: true, attack: 0.85, wet: 0.4 });
    k.rumble(0.4, 1.7, 0.55, 140);
    k.pad(0.4, 1.7, [61.7, 87.3, 123.5], 0.26, { low: [240, 1000], attack: 0.95 });
    k.tone(2.05, 640, 0.26, 0.26, { to: 50, wet: 0.2 }); // to a point, then nothing
    k.boom(2.45, 1, 3);
    k.thunder(2.47, 0.5, 1.8);
    k.growl(2.55, 2, 0.6, 49);
    k.growl(2.6, 1.6, 0.3, 73);
    k.rocks(2.6, 1.6, 0.3, 20);
    k.heart(4.2, 0.5);
  },
  // ---- Minecraft armor ----
  "minecraft-2": (k) => { // two steps, a jump, a burst, then copper is stacked up
    k.knock(0.22, 190, 0.4);
    k.knock(0.5, 210, 0.4);
    k.tone(0.72, 260, 0.2, 0.16, { to: 620, type: "square", low: [2200, 2600], wet: 0.15 });
    k.thud(1.08, 0.75, 70);
    k.rocks(1.08, 0.35, 0.4, 14);
    for (let j = 0; j < 11; j++) { const t = 1.32 + j * 0.075; k.marimba(t, hz(60 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][j]), 0.22, 0.12); k.click(t, 0.22, 1500 + 90 * j); }
  },
  "minecraft-3": (k) => { // patina creeps over the copper, lightning takes it off, the blocks move into a helmet
    k.many(20, 0.1, 1.15, (t) => k.click(t, 0.18, k.some(500, 1300), { pan: k.some(-0.5, 0.5) }));
    k.rumble(0.6, 0.9, 0.35);
    k.thunder(1.5, 0.85, 1.5);
    k.many(16, 1.75, 0.95, (t, j) => k.blip(t, hz(64 + [0, 3, 5, 8, 10, 12, 15][j % 7]), 0.09, 0.05, { pan: k.some(-0.6, 0.6) }));
    k.sparkle(2.4, 0.8, 8, 0.04, 1500, 2);
  },
  "minecraft-4": (k) => { // an anvil lands, is lifted, and iron springs up, still hot
    k.tone(0.42, 900, 0.53, 0.12, { to: 260, swell: true, attack: 0.9, wet: 0.2 });
    k.clang(0.95, 330, 1.2, 0.34);
    k.thud(0.95, 1, 58);
    k.scrape(1.25, 0.3, 600, 1300, 0.12);
    k.tone(1.55, 160, 0.28, 0.26, { to: 520, type: "triangle", wet: 0.2 });
    k.clang(1.69, 560, 0.8, 0.18);
    k.hiss(1.9, 1.3, 0.24, 4600);
  },
  "minecraft-5": (k) => { // four blows of a pickaxe, and the diamond was inside
    [0.42, 0.8, 1.18, 1.56].forEach((t, j) => { k.swish(t - 0.11, 0.11, 900, 2600, 0.22, { attack: 0.9 }); k.clang(t, 700 + 50 * j, 0.3, 0.17 + 0.02 * j); k.thud(t, 0.5 + 0.1 * j, 88); k.rocks(t, 0.14, 0.4, 5 + 2 * j); });
    k.rocks(1.6, 0.6, 0.45, 18);
    k.shatter(1.58, 0.16, 8);
    [0, 4, 7, 12, 16, 19].forEach((step, j) => k.glass(1.72 + j * 0.08, hz(81 + step), 0.8, 0.08, { pan: j % 2 ? 0.4 : -0.4 }));
    k.sparkle(2.2, 1.2, 12, 0.045, 1800, 2);
  },
  "minecraft-6": (k) => { // lava rises, drains away, black armor stands there, its seams start to glow
    k.air(0.1, 1.5, 220, 0.5, { to: 620, kind: "lowpass", sharp: 1.2, swell: true, attack: 0.8, wet: 0.2 });
    k.bubbles(0.3, 1.5, 24, 0.24, 130);
    k.air(1.6, 0.8, 900, 0.42, { to: 200, sharp: 1, swell: true, attack: 0.2, wet: 0.3 });
    k.hiss(1.7, 1.1, 0.26, 4200);
    k.thud(1.85, 0.6, 60);
    k.pad(1.9, 0.7, [65.4, 92.5, 130.8], 0.28, { low: [250, 1000], attack: 0.95 });
    k.bass(0.35, hz(31), 1.5, 0.3, { attack: 0.5 }); // the lava is heavy
    k.drum(1.85, 0.7, 56);
    doom(k, 2.8, 36); // whatever is in the armor wakes
    k.fire(2.8, 1.5, 0.26);
    k.clang(2.8, 131, 2.4, 0.16);
  },
  // ---- Giants ----
  "giants-2": (k) => { // the pile trembles, is thrown off, a slab grinds up and its seam lights
    k.rumble(0.05, 1.7, 0.45);
    k.rocks(0.15, 0.7, 0.18, 16);
    k.thud(0.85, 0.7, 62);
    k.rocks(0.86, 0.7, 0.45, 20);
    k.scrape(1.0, 0.7, 260, 620, 0.22);
    k.thud(1.7, 0.95, 50);
    k.tone(1.82, 164.8, 0.9, 0.1, { to: 659.3, swell: true, attack: 0.7, wet: 0.6 });
  },
  "giants-3": (k) => { // it splits, the rubble circles, six blocks land one on the other, the gate lights
    k.crackle(0.15, 0.6, 14, 0.24, 1800);
    k.boom(0.75, 0.7, 1.1);
    k.rocks(0.77, 0.7, 0.4, 20);
    k.air(0.9, 1.4, 300, 0.25, { to: 900, swell: true, attack: 0.6, wet: 0.3 });
    [1.45, 1.68, 1.8, 2.02, 2.16, 2.45].forEach((t, j) => { k.thud(t, 0.5 + 0.08 * j, 78 - 5 * j); k.knock(t, 190 - 8 * j, 0.25); });
    k.fire(2.58, 1.1, 0.22);
  },
  "giants-4": (k) => { // the wind takes the fortress stone by stone, and the storm stands up
    k.air(0, 2.15, 260, 0.6, { to: 1500, sharp: 1.8, swell: true, attack: 0.8, wet: 0.4 });
    k.air(0.4, 1.8, 700, 0.3, { to: 2600, sharp: 3, swell: true, attack: 0.8, wet: 0.5 });
    [0.5, 0.72, 0.86, 1.02, 1.12, 1.28].forEach((t, j) => { k.rocks(t, 0.35, 0.28, 8); k.knock(t, 240 - 14 * j, 0.22, { pan: j % 2 ? 0.6 : -0.6 }); });
    k.boom(2.15, 0.8, 1.6);
    k.air(2.15, 1.6, 1300, 0.35, { to: 240, wet: 0.4 });
  },
  "giants-5": (k) => { // the storm swells and opens; a mountain was behind it
    k.air(0, 1.4, 300, 0.55, { to: 1200, sharp: 1.4, swell: true, attack: 0.8, wet: 0.4 });
    k.thunder(0.75, 0.4, 1.2);
    k.rumble(1.2, 1.5, 0.6, 130);
    k.pad(1.3, 1.6, [40, 47, 52].map(hz), 0.22, { low: [200, 900], attack: 0.8 });
    k.boom(2.4, 0.95, 2.2);
    k.rocks(2.42, 0.9, 0.25, 14);
    k.brass(2.42, hz(45), 2.4, 0.2);
    k.air(2.6, 1.7, 3000, 0.08, { to: 1800, sharp: 1, wet: 0.6 });
  },
  "giants-6": (k) => { // the world grows small, the stars go out, two hands close, nothing; then it is over
    k.tone(0, 660, 1.4, 0.1, { to: 82, wet: 0.6, attack: 0.1 });
    dusk(k, 0.5, 1.9, 40);
    k.growl(1.5, 0.95, 0.3, hz(35));
    k.heart(1.6, 0.5);
    k.heart(2.1, 0.6);
    k.thud(2.45, 1, 44);
    k.scrape(2.45, 0.2, 200, 120, 0.2);
    doom(k, 2.95, 40, 3.3);
    k.shatter(2.97, 0.25, 18);
    k.bell(3.0, hz(28), 2.9, 0.3);
    k.brass(3.0, hz(40), 3, 0.24);
  },
  // ---- Ocean ----
  "ocean-2": (k) => { // the shoal darts off; the pulse of something soft, then its light
    k.air(0, 1.6, 900, 0.3, { to: 220, sharp: 0.9, swell: true, attack: 0.4, wet: 0.5 });
    [0.5, 0.55, 0.6, 0.66].forEach((t, j) => k.swish(t, 0.22, 1300 + 200 * j, 3800, 0.2 + 0.05 * j, { pan: -0.5 }));
    k.bubbles(0.6, 0.9, 18, 0.13, 260);
    k.pad(0.4, 1.9, [42, 49, 54].map(hz), 0.18, { low: [260, 800], attack: 0.8 });
    [0.95, 1.57, 2.19].forEach((t, j) => { k.tone(t, 150 + 14 * j, 0.5, 0.24, { to: 78, attack: 0.05, wet: 0.5 }); k.glass(t + 0.05, hz(78 + 2 * j), 0.8, 0.05); });
    k.sparkle(2.2, 0.8, 14, 0.07, 1200, 2);
  },
  "ocean-3": (k) => { // something heavy slides in, breathes in, and the plates slam shut
    k.rumble(0.35, 1.4, 0.45, 110);
    k.scrape(0.5, 0.8, 120, 210, 0.2);
    k.tone(0.2, 392, 1.1, 0.08, { to: 330, wet: 0.7, attack: 0.1 });
    k.growl(1.0, 0.5, 0.26, hz(32));
    k.draw(1.45, 0.58, 0.4, 260, 3200);
    k.tone(1.6, 330, 0.42, 0.12, { to: 988, wet: 0.5, attack: 0.05 });
    k.bubbles(1.5, 0.5, 22, 0.13, 320);
    k.thud(2.05, 1, 56);
    k.clang(2.05, 170, 0.6, 0.2);
    k.rocks(2.06, 0.35, 0.4, 10);
    k.sparkle(2.15, 0.5, 8, 0.05, 1200, 2);
    k.growl(2.75, 1.1, 0.36, hz(33));
  },
  "ocean-4": (k) => { // something passes behind for too long, strikes, and goes up through the surface
    k.air(0.15, 0.95, 200, 0.45, { to: 560, sharp: 1.4, swell: true, attack: 0.55, wet: 0.5 });
    k.growl(0.35, 0.7, 0.24, hz(30));
    k.draw(0.8, 0.4, 0.3, 200, 1500);
    k.boom(1.2, 0.85, 1.1);
    k.clang(1.2, 210, 0.4, 0.14);
    k.rocks(1.21, 0.7, 0.45, 18);
    k.bubbles(1.25, 0.9, 34, 0.15, 260);
    k.air(1.35, 1.0, 260, 0.5, { to: 2600, sharp: 0.8, swell: true, attack: 0.95, wet: 0.3 });
    k.boom(2.35, 0.7, 1.4);
    k.air(2.35, 1.5, 4200, 0.45, { to: 900, sharp: 0.5, attack: 0.02, wet: 0.5 });
    k.growl(2.4, 1.3, 0.42, hz(37));
  },
  "ocean-5": (k) => { // arms slide in and close, a last call, ink; then something opens
    k.scrape(0.15, 1.2, 180, 460, 0.22);
    k.air(0.2, 1.3, 260, 0.35, { to: 900, sharp: 1.6, swell: true, attack: 0.85, wet: 0.4 });
    k.growl(0.8, 0.8, 0.26, hz(36));
    k.tone(0.85, 880, 0.6, 0.1, { to: 233, wet: 0.9, attack: 0.04 });
    k.thud(1.45, 0.9, 50);
    k.bubbles(1.45, 0.9, 26, 0.14, 180);
    k.rumble(1.5, 1.0, 0.5, 120);
    k.boom(2.4, 0.9, 2);
    k.growl(2.45, 1.6, 0.4, hz(31));
    k.brass(2.42, hz(42), 2, 0.18);
  },
  "ocean-6": (k) => { // the kraken flees; one ping, no answer; the second is answered from everywhere
    const ping = (at, g) => { k.tone(at, 1046.5, 1.5, g, { attack: 0.004, wet: 0.9 }); k.tone(at, 1049, 1.1, g * 0.5, { attack: 0.004, wet: 0.9 }); };
    k.zap(0.1, 0.3, 0.08);
    k.air(0.5, 0.5, 500, 0.5, { to: 2400, swell: true, attack: 0.4, wet: 0.4 });
    k.bubbles(0.6, 0.7, 20, 0.14, 240);
    ping(1.65, 0.16);
    ping(2.1, 0.16);
    k.heart(1.9, 0.4);
    dusk(k, 1.0, 2.0, 42);
    k.growl(2.55, 0.6, 0.5, hz(29));
    k.scrape(2.7, 0.42, 130, 260, 0.26);
    k.thud(3.15, 1, 42);
    doom(k, 3.12, 42, 3.2);
  },
  // ---- Battle Royale ----
  "royale-2": (k) => { // the shield heats, three blows, two swords go in behind
    k.fire(0.05, 0.9, 0.3);
    [0.75, 1.05, 1.35].forEach((t, j) => { k.clang(t, 520 + 70 * j, 0.8, 0.22); k.thud(t, 0.5, 90); });
    k.hiss(1.4, 0.6, 0.14, 4200);
    k.scrape(1.55, 0.25, 2400, 5600, 0.14);
    k.clang(1.8, 880, 0.8, 0.16);
    k.scrape(1.76, 0.24, 2600, 6200, 0.14);
    k.clang(2.0, 1040, 1.1, 0.2);
  },
  "royale-3": (k) => { // swords out, a coin spinning, wings
    k.scrape(0, 0.45, 2200, 6400, 0.2);
    k.swish(0.05, 0.45, 600, 3200, 0.3);
    [0.7, 0.88, 1.02, 1.14, 1.25, 1.36, 1.48, 1.62, 1.78].forEach((t, j) => k.glass(t, 1500 + 70 * j, 0.25, 0.07, { pan: j % 2 ? 0.5 : -0.5 }));
    k.swish(0.9, 1.05, 500, 2600, 0.25);
    [2.0, 2.08, 2.16, 2.24].forEach((t, j) => k.swish(t, 0.3, 700 + 150 * j, 2600, 0.26, { pan: j % 2 ? 0.5 : -0.5 }));
    k.sparkle(2.0, 0.9, 16, 0.07, 1500, 2);
  },
  "royale-4": (k) => { // folded, pressed into a point, silence, and the stone snaps open
    [0.1, 0.25, 0.4].forEach((t) => k.swish(t, 0.3, 1600, 500, 0.24));
    k.draw(0.5, 0.9, 0.42, 160, 3600);
    k.rumble(0.5, 0.95, 0.4);
    k.glass(1.45, 3136, 0.4, 0.05);
    k.boom(1.9, 0.8, 1.6);
    k.shatter(1.9, 0.36, 26);
    [0, 0.05, 0.1, 0.15, 0.2].forEach((d, j) => k.glass(1.94 + d, hz(81 + 4 * j), 1.1, 0.07));
    k.glass(2.7, 2637, 1.2, 0.08);
  },
  "royale-5": (k) => { // the crown is set up piece by piece round the stone
    k.glass(0.1, 1760, 1.2, 0.08);
    k.swish(0.1, 0.8, 500, 2200, 0.25);
    [0.95, 1.25, 1.5, 1.75, 2.0].forEach((t, j) => { k.clang(t, 440 + 60 * j, 0.7, 0.15); k.drum(t, 0.3 + 0.07 * j, 66); });
    k.air(1.5, 0.8, 900, 0.22, { to: 3400, swell: true, attack: 0.95, wet: 0.4 });
    k.boom(2.3, 0.75, 1.6);
    k.brass(2.3, hz(54), 2.4, 0.2);
    k.sparkle(2.4, 1.1, 18, 0.06, 1400, 2);
  },
  "royale-6": (k) => { // the storm closes until there is nothing; a line in the dark; the picture breaks
    k.air(0, 1.75, 300, 0.6, { to: 1900, sharp: 1.6, swell: true, attack: 0.92, wet: 0.4 });
    [0.55, 0.95, 1.25, 1.5].forEach((t, j) => k.zap(t, 0.22, 0.2 + 0.03 * j));
    k.rumble(0.2, 1.6, 0.5, 140);
    dusk(k, 0.7, 1.1, 39);
    k.thud(1.75, 0.9, 44);
    k.crackle(2.35, 0.6, 20, 0.3, 3200);
    k.glass(2.36, 3520, 0.6, 0.06);
    k.scrape(2.5, 0.48, 700, 4200, 0.16);
    k.shatter(3.0, 0.42, 30);
    doom(k, 3.0, 45, 3.4);
  },
  // ---- Minecraft ores ----
  "ores-2": (k) => { // the log catches fire and chars, then it is pressed to stone
    k.click(0.12, 0.35, 3600);
    k.fire(0.15, 1.5, 0.45);
    k.crackle(0.9, 0.6, 14, 0.3, 1600);
    k.rumble(1.42, 0.5, 0.35);
    k.thud(1.85, 0.9, 58);
    k.rocks(1.85, 0.35, 0.5, 12);
    k.hiss(1.95, 0.7, 0.12, 3600);
  },
  "ores-3": (k) => { // dust runs to the block; it blinks, each time faster, and stays lit
    for (let j = 0; j < 9; j++) k.blip(0.1 + j * 0.1, hz(55 + j), 0.07, 0.075, { pan: j % 2 ? 0.5 : -0.5 });
    [1, 1.42, 1.74, 1.98].forEach((t, j) => { k.blip(t, hz(67 + 2 * j), 0.2, 0.15); k.click(t, 0.4, 1400); k.tone(t, 98, 0.22, 0.12, { type: "sawtooth", low: [900, 400] }); });
    k.click(2.2, 0.5, 1000);
    k.thud(2.2, 0.6, 80);
    k.tone(2.2, 98, 1.5, 0.12, { type: "sawtooth", low: [1200, 350], wet: 0.3 });
  },
  "ores-4": (k) => { // it swells three times and bursts; the pieces hang in a ring, turn green and fly back
    [0.25, 0.55, 0.78].forEach((t, j) => k.blip(t, hz(72 + 4 * j), 0.13, 0.14));
    k.hiss(0.2, 0.8, 0.14, 5600);
    k.boom(1, 0.9, 1.3);
    k.rocks(1.02, 0.5, 0.45, 18);
    k.many(16, 1.25, 0.8, (t) => k.glass(t, hz(76 + 2 * Math.floor(k.some(0, 9))), 0.4, 0.05, { pan: k.some(-0.8, 0.8) }));
    k.draw(1.95, 0.6, 0.32);
    for (let j = 0; j < 9; j++) k.click(2.22 + j * 0.036, 0.3, 1200 + 160 * j);
    k.thud(2.55, 0.7, 76);
    k.sparkle(2.65, 1.1, 14, 0.055, 1700, 2);
  },
  "ores-5": (k) => { // lava runs over it, water follows, steam and black glass
    k.air(0.1, 1.5, 260, 0.55, { to: 480, kind: "lowpass", sharp: 1.3, swell: true, attack: 0.4, wet: 0.2 });
    k.bubbles(0.35, 1.2, 20, 0.24, 130);
    k.air(1.2, 0.9, 1400, 0.4, { to: 700, sharp: 0.7, swell: true, attack: 0.5, wet: 0.2 });
    k.hiss(1.55, 1.5, 0.5, 5000);
    k.crackle(1.6, 0.6, 18, 0.25, 3600);
    k.thud(2.05, 0.7, 64);
    k.glass(2.06, 622, 1.4, 0.14);
    k.pad(2.3, 1.6, [98, 147, 185], 0.16, { low: [300, 1300], attack: 0.4 });
  },
  "ores-6": (k) => { // the ground gives way; it falls through layer after layer and lands on what cannot be broken
    k.rocks(0.1, 0.4, 0.4, 14);
    k.click(0.43, 0.5, 900);
    dusk(k, 0.45, 1.5, 43);
    k.tone(0.45, 520, 1.5, 0.13, { to: 82, swell: true, attack: 0.85, wet: 0.3 });
    let [t, gap] = [0.62, 0.24];
    for (let j = 0; t < 1.9; j++) { k.knock(t, 320 - 11 * j, 0.24, { pan: j % 2 ? 0.5 : -0.5 }); t += gap; gap = Math.max(0.07, gap * 0.86); }
    doom(k, 2.15, 43);
    k.thud(2.15, 0.9, 46);
    k.clang(2.16, 98, 2.8, 0.2);
    k.rocks(2.2, 1.3, 0.35, 20);
    // it shakes twice more, and nothing answers
    [2.75, 3.3].forEach((t, j) => { k.drum(t, 0.6 - 0.2 * j, 46); k.rocks(t, 0.3, 0.2, 6); });
  },
  // ---- Looks ----
  "meme-2": (k) => { // a deep breath, the hood falls back, the light is let in, the glasses drop on
    k.air(0.1, 0.72, 700, 0.3, { to: 1500, sharp: 1.6, swell: true, attack: 0.75, wet: 0.15 });
    k.swish(0.87, 0.55, 500, 1600, 0.38, { attack: 0.35 });
    k.sparkle(1.05, 0.9, 8, 0.05, 1050, 2);
    k.tone(1.6, 1300, 0.45, 0.1, { to: 420, swell: true, attack: 0.8, wet: 0.2 });
    k.knock(2.05, 900, 0.34);
    k.click(2.13, 0.22, 3000);
    k.glass(2.3, 2093, 0.9, 0.1);
  },
  "meme-3": (k) => { // a bowl lands on the head, three snips, off it comes
    k.tone(0.16, 1000, 0.34, 0.13, { to: 340, swell: true, attack: 0.85, wet: 0.2 });
    k.clang(0.5, 520, 0.8, 0.15);
    k.knock(0.5, 330, 0.5);
    [0.95, 1.35, 1.75].forEach((t, j) => { const pan = [-0.6, 0, 0.6][j]; k.scrape(t - 0.1, 0.09, 3200, 5200, 0.24, { pan }); k.click(t, 0.6, 5200, { pan }); k.click(t + 0.012, 0.4, 3400, { pan }); });
    k.tone(2.12, 320, 0.09, 0.42, { to: 1150, attack: 0.004, wet: 0.2 }); // pop
    k.click(2.2, 0.5, 900);
    k.clang(2.21, 640, 0.6, 0.07);
  },
  "meme-4": (k) => { // light runs down both sides of the jaw and meets at the chin
    k.tone(0.45, 520, 1.1, 0.1, { to: 1560, swell: true, attack: 0.95, pan: -0.7, wet: 0.4 });
    k.tone(0.45, 523, 1.1, 0.1, { to: 1568, swell: true, attack: 0.95, pan: 0.7, wet: 0.4 });
    k.scrape(0.45, 1.1, 1900, 5600, 0.1);
    k.clang(1.55, 1320, 0.9, 0.16);
    k.thud(1.55, 0.55, 84);
    [1.77, 2.05, 2.33].forEach((t, j) => k.glass(t, 1568 * (1 - 0.12 * j), 0.7, 0.09 - 0.02 * j));
  },
  "meme-5": (k) => { // three squats, each heavier, then the bar is dropped
    k.clang(0.2, 840, 0.3, 0.08);
    [0.45, 1.15, 1.85].forEach((t, j) => {
      k.air(t, 0.24, 1300, 0.2, { to: 700, sharp: 1.7, swell: true, attack: 0.6, wet: 0.1 }); // in
      k.air(t + 0.32, 0.28, 520 + 40 * j, 0.42 + 0.08 * j, { to: 900, sharp: 1.5, swell: true, attack: 0.3, wet: 0.15 }); // and out
      k.tone(t + 0.28, 92 + 10 * j, 0.32, 0.2, { to: 150 + 24 * j, type: "sawtooth", low: [700, 1100], swell: true, attack: 0.5 });
      k.clang(t + 0.6, 760 + 40 * j, 0.25, 0.09);
      k.thud(t + 0.6, 0.35 + 0.1 * j, 90);
    });
    k.thud(3.06, 1, 50); // on the floor
    k.clang(3.06, 390, 1.1, 0.27);
    k.clang(3.2, 440, 0.5, 0.12);
    k.boom(3.06, 0.6, 1.1);
  },
  "meme-6": (k) => { // the lights go out, four camera flashes, then the stage lights
    k.thud(0.15, 0.55, 70);
    k.tone(0.15, 300, 0.5, 0.12, { to: 70, wet: 0.3 });
    dusk(k, 0.4, 1.55, 41);
    [1, 1.32, 1.58, 1.78].forEach((t, j) => { k.click(t, 0.8, 2600, { pan: [-0.6, 0.5, -0.3, 0.6][j] }); k.click(t + 0.045, 0.6, 1700, { pan: [-0.6, 0.5, -0.3, 0.6][j] }); k.tone(t + 0.05, 4200, 0.4, 0.025, { to: 7800, wet: 0.2 }); });
    [1, 1.32, 1.58, 1.78].forEach((t, j) => k.drum(t, 0.34 + 0.1 * j, 66)); // each flash shows a little more of it
    doom(k, 2.2, 41); // it is over for everyone else
    [53, 56, 60, 65].forEach((note, j) => choir(k, 2.25 + 0.05 * j, hz(note), 3.4, 0.17));
    [2.2, 3.4].forEach((t, j) => k.bell(t, hz(41), 2.4, 0.22 - 0.06 * j));
  },
};

// How much each is turned up or down so that all are about equally loud, the last ranks a little louder (measured, not heard: DECISIONS.md, 2026-12-31).
const LEVEL = { // rank 2 to 6
  ocean: [0.69, 0.6, 0.48, 0.49, 0.6],
  royale: [0.56, 0.58, 0.54, 0.56, 0.56],
  stars: [0.51, 0.63, 0.48, 0.51, 0.62],
  ascension: [0.5, 0.5, 0.5, 0.62, 0.56],
  giants: [0.55, 0.55, 0.52, 0.5, 0.52],
  grades: [0.58, 0.59, 0.58, 0.54, 0.59],
  threat: [0.69, 0.6, 0.58, 0.54, 0.53],
  shinobi: [0.54, 0.49, 0.46, 0.54, 0.56],
  gates: [0.57, 0.47, 0.57, 0.47, 0.55],
  eyes: [0.93, 0.93, 0.67, 0.72, 0.67],
  jutsu: [0.42, 0.6, 0.52, 0.55, 0.5],
  beasts: [0.52, 0.62, 0.52, 0.48, 0.54],
  minecraft: [0.53, 0.57, 0.72, 0.55, 0.6],
  ores: [0.75, 0.63, 0.56, 0.55, 0.54],
  meme: [0.57, 0.53, 0.5, 0.44, 0.48],
};

// Peaks are rounded off instead of cut, which also gives a deep hit the overtones that a phone can play.
const BEND = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(3.6 * (i / 1024 - 1)));

const score = (long, level, play) => ({ long, play: (ctx, out, zero) => {
  const own = ctx.createGain();
  own.gain.value = 1 / 3; // the bend takes -1 to 1, so three times as much fits
  const bend = ctx.createWaveShaper();
  bend.curve = BEND;
  bend.oversample = "2x";
  const loud = ctx.createGain();
  loud.gain.value = level;
  own.connect(bend).connect(loud).connect(out);
  play(makeKit(ctx, own, zero));
} });

// Each is { long, play(ctx, out, zero) }; long: the seconds until nothing is left of it.
// hit: when the scene shows the new rank. calm: only the end, for a rank that is simply there (a scene that was skipped, or
// Reduce Motion).
export const riseScore = (id, rank, hit) => score(hit + 5.5, LEVEL[id][rank - 2], (k) => { RISE[`${id}-${rank}`](k); arrive(k, id, rank, hit); });
export const calmScore = (id, rank) => score(5, 0.6, (k) => arrive(k, id, rank, 0.03));
export const openScore = (id, rank) => score(3.5, 1, (k) => {
  const notes = notesOf(id, rank);
  notes.forEach((f, j) => playOf(id, rank)(k, 0.06 + j * 0.075, f, 0.9 + 0.12 * rank, 0.34 / Math.sqrt(notes.length)));
  k.air(0, 0.4, 1600, 0.05, { to: 5200, sharp: 2, swell: true, attack: 0.5, wet: 0.4 });
});
// A set was checked that reaches a rank: two quick notes up, to be heard over a gym but not to startle.
export const reachedScore = (id, rank) => score(2.6, 1.1, (k) => {
  const notes = notesOf(id, rank);
  k.click(0, 0.12, 2400);
  k.bell(0.02, notes[0] * 2, 0.7, 0.14);
  k.bell(0.15, notes[1] * 2, 1.3, 0.18);
  k.sparkle(0.2, 0.4, 5, 0.03, 1700, 2);
});
// The body turns once, after a new overall rank.
export const turnScore = (id, rank, long) => score(long + 2, 0.7, (k) => {
  const notes = notesOf(id, rank);
  k.pad(0, long, [notes[0], notes[1], notes[2] ?? notes[0] * 2], 0.12, { type: "triangle", low: [400, 1500], attack: 0.5 });
  k.air(0, long, 380, 0.12, { to: 900, sharp: 1.6, swell: true, attack: 0.5, wet: 0.5 });
});
