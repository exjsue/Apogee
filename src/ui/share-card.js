// A picture of a rank to share, drawn on the device: the rank's icon and name, what it is of, and the lift behind it only if
// that is turned on. Never the body weight, the age or the standards, except that the Meme set has names and busts of its own for
// women's standards, so a card with that set shows them. The lift is off at first because a lift with its rank
// says something about the body weight. It holds no picture of the 3D body, whose license would need a credit line.
// It leaves the app only through the phone's own share sheet, or as a download where there is none.

import { h, button } from "./dom.js";
import { MARK, rankColours, rankEmblem, rankName } from "./rank-emblem.js";
import { openSheet, sheetButton } from "./action-sheet.js";
import { segments } from "./fold.js";
import { MOVE, isStill, play, slideKnob } from "./motion.js";
import { downloadBlob } from "../backup/download.js";

const WIDTH = 1080;
const ICON = WIDTH * 0.6;
const ROOM = 160; // empty edge around the icon's picture. Safari cuts a picture's glow off at the picture's own edge
const SHAPES = [{ id: "post", name: "Post, 4:5", height: 1350, foot: 70 }, { id: "story", name: "Story, 9:16", height: 1920, foot: 230 }];
const FONT = "system-ui, -apple-system, sans-serif";
const PAINT = ["fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "opacity", "stop-color", "stop-opacity", "font-family", "font-size", "font-weight", "text-anchor", "mix-blend-mode"];

// The icon as a picture with ROOM around it. As a file of its own it can't see app.css, so what that gives each part is written on the part.
async function pictureOf(emblem, host) {
  const box = h("div", { class: "visually-hidden", "aria-hidden": "true" }, emblem);
  host.append(box);
  for (const part of emblem.querySelectorAll("*")) {
    const style = getComputedStyle(part);
    for (const name of PAINT) {
      const value = style.getPropertyValue(name);
      if (value !== "" && value !== "normal") part.setAttribute(name, value.replace(/url\("?[^"#)]*#([^")]+)"?\)/, "url(#$1)"));
    }
  }
  box.remove();
  for (const [name, value] of [["width", "900"], ["height", "900"]]) emblem.setAttribute(name, value);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(emblem))}`;
  await image.decode();
  const side = String(ICON + 2 * ROOM);
  const picture = h("canvas", { width: side, height: side });
  picture.getContext("2d").drawImage(image, ROOM, ROOM, ICON, ICON);
  return picture;
}

// Draws a card on `canvas`. card: { emblem, title, how (or null), name, tint, deep }; shape: one of SHAPES.
export function drawCard(canvas, { emblem, title, how, name, tint, deep }, { height, foot }) {
  Object.assign(canvas, { width: WIDTH, height });
  const pen = canvas.getContext("2d");
  const middle = WIDTH / 2;
  const high = height * 0.4;
  pen.fillStyle = "#0b0b0c";
  pen.fillRect(0, 0, WIDTH, height);
  const glow = pen.createRadialGradient(middle, high, 0, middle, high, WIDTH * 0.82);
  for (const [at, alpha] of [[0, "b0"], [0.55, "3a"], [1, "00"]]) glow.addColorStop(at, `${deep}${alpha}`);
  pen.fillStyle = glow;
  pen.fillRect(0, 0, WIDTH, height);
  Object.assign(pen, { shadowColor: tint, shadowBlur: 70 });
  pen.drawImage(emblem, middle - ICON / 2 - ROOM, high - ICON / 2 - ROOM);
  pen.shadowBlur = 0;
  pen.textAlign = "center";
  const line = (text, y, weight, px, colour) => { // smaller until it fits
    pen.fillStyle = colour;
    let now = px;
    do { pen.font = `${weight} ${now}px ${FONT}`; now -= 2; } while (pen.measureText(text).width > WIDTH - 140);
    pen.fillText(text, middle, y);
  };
  const y = high + ICON / 2 + 150;
  line(name, y, 700, 132, "#ffffff");
  line(title, y + 86, 600, 56, tint);
  if (how !== null) line(how, y + 154, 400, 44, "#c6c6cc");
  // the mark and the name of the app
  pen.font = `600 46px ${FONT}`;
  const wide = 90 + pen.measureText("Apogee").width;
  pen.fillStyle = "#ecebe4";
  pen.save();
  pen.translate(middle - wide / 2, height - foot - 46);
  pen.scale(0.1, 0.1);
  pen.translate(-267, -324);
  pen.fill(new Path2D(MARK));
  pen.restore();
  pen.textAlign = "left";
  pen.fillText("Apogee", middle - wide / 2 + 90, height - foot);
}

// The sheet with the card. rank, names: which icon. title: what the rank is of. how: the lift behind it, or for the overall rank how
// many lifts. showHow: what the switch that puts it on the card is called.
export function openShareCard({ root, rank, names, title, how, showHow = "Show the lift" }) {
  const doc = root.ownerDocument;
  const { classList } = doc.body;
  const wasHeld = classList.contains("demo-open");
  const canvas = h("canvas", { role: "img", "aria-label": `${rankName(names, rank)}, ${title}` });
  const frame = h("div", { class: "share-frame" }, canvas);
  let [shape, withLift, emblem, colours, file, asked] = [0, false, null, null, null, 0];
  const note = h("p", { class: "muted share-note", role: "status" });

  async function draw(change) {
    const mine = (asked += 1);
    file = null;
    const before = canvas.getBoundingClientRect();
    const old = change && !isStill(canvas) && emblem !== null ? h("canvas", { class: "share-before", "aria-hidden": "true", width: String(canvas.width), height: String(canvas.height) }) : null;
    old?.getContext("2d").drawImage(canvas, 0, 0);
    if (emblem === null) {
      const icon = rankEmblem(names, rank, { progress: 1 });
      colours = rankColours(frame, names, rank);
      emblem = await pictureOf(icon, frame);
      if (mine !== asked) return;
    }
    drawCard(canvas, { emblem, title, how: withLift ? how : null, name: rankName(names, rank), tint: colours[0], deep: colours[1] }, SHAPES[shape]);
    if (old !== null) { // the card before fades over the new one, which grows or shrinks from its size
      frame.append(old);
      const now = canvas.getBoundingClientRect();
      play(canvas, { transform: [`scale(${before.width / now.width}, ${before.height / now.height})`, "none"] }, 380, MOVE);
      play(old, { opacity: [1, 0] }, 300, MOVE, { fill: "forwards" }).onfinish = () => old.remove();
    } else if (!change) play(canvas, { opacity: [0, 1], transform: ["scale(0.94)", "none"] }, 460);
    // Made now, so that a tap on Share is answered at once: the phone allows sharing only right after a tap.
    canvas.toBlob((blob) => {
      if (mine === asked && blob !== null) file = new File([blob], `apogee-${rankName(names, rank).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`, { type: "image/png" });
    }, "image/png");
  }

  const shapes = SHAPES.map(({ id, name }, i) => button(name, {
    "aria-pressed": String(i === shape), "data-action": "share-shape", "data-shape": id,
    onClick: () => {
      if (i === shape) return;
      const from = shape;
      shape = i;
      shapes.forEach((one, j) => one.setAttribute("aria-pressed", String(j === i)));
      picks.dataset.at = String(i);
      slideKnob(picks.querySelector(".knob"), from, i);
      draw(true);
    },
  }));
  const picks = segments("share-shape", "Shape of the card", shapes, shape);
  picks.classList.add("segments--wide");
  const lift = button(h("span", { class: "knob", "aria-hidden": "true" }), {
    class: "switch", role: "switch", "aria-checked": "false", "aria-label": showHow, "data-action": "share-lift", "data-knob": "share-lift", "data-at": "0",
    onClick: () => {
      withLift = !withLift;
      lift.setAttribute("aria-checked", String(withLift));
      lift.dataset.at = withLift ? "1" : "0";
      slideKnob(lift.querySelector(".knob"), withLift ? 0 : 1, withLift ? 1 : 0);
      draw(true);
    },
  });
  const share = async () => {
    note.textContent = "";
    if (file === null) return;
    const { navigator } = doc.defaultView;
    if (navigator.canShare?.({ files: [file] }) !== true) {
      downloadBlob(file, file.name);
      note.textContent = "Saved to your downloads.";
      return;
    }
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name !== "AbortError") note.textContent = "The card could not be shared. Try again.";
    }
  };
  const sheet = openSheet({
    root, region: "share-card", title: "Share card", focus: '[data-action="share-send"]',
    onClose: () => { if (wasHeld) classList.add("demo-open"); }, // the screen under it still holds the page
    content: [
      frame, picks,
      h("div", { class: "rank-box" }, h("div", { class: "setting-row" }, h("div", {}, h("h3", {}, showHow), h("small", {}, how)), lift)),
      sheetButton("Share", { class: "sheet-button--main", "data-action": "share-send", onClick: share }), note,
      h("p", { class: "muted share-note" }, "Made on this phone. Your body weight and age are never on it."),
    ],
  });
  draw(false).catch(() => { note.textContent = "The card could not be drawn on this phone."; });
  return sheet;
}
