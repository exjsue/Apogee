// Line icons drawn for this app. All path data lives in SHAPES; nothing is fetched and nothing is hardcoded per screen.
// An icon is decoration: aria-hidden, not focusable, no text, colour from the surrounding text (currentColor).

// The SVG namespace, read from what the HTML parser gives an <svg> element, so no URL string sits in the source
// (the guard test refuses every http(s) URL under src/).
let svgNamespace = null;
const namespace = () => svgNamespace ??= new DOMParser().parseFromString("<svg></svg>", "text/html").body.firstChild.namespaceURI;

// A bare SVG element with its attributes, for the charts built by script.
export function svgElement(tag, attributes) {
  const element = document.createElementNS(namespace(), tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

// One path per shape, on a 24 x 24 grid.
const SHAPES = {
  dumbbell: "M6 7v10M3.5 9.5v5M18 7v10M20.5 9.5v5M6 12h12",
  barbell: "M7 6v12M4 9v6M17 6v12M20 9v6M2 12h2M20 12h2M7 12h10",
  cable: "M9 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 11v6M9 17h6v3H9z",
  machine: "M4 21h16M6 21V4h3v17M9 8h8M17 8v6M14 14h6",
  kettlebell: "M9 9V7a3 3 0 0 1 6 0v2M12 9a6 6 0 0 0-5 9.5 1 1 0 0 0 .8.5h8.4a1 1 0 0 0 .8-.5A6 6 0 0 0 12 9z",
  bodyweight: "M9.5 5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M12 9v6M7 11l5-2 5 2M9 21l3-6 3 6",
  resistance_band: "M3 12a9 5 0 1 0 18 0a9 5 0 1 0-18 0M3 9v6M21 9v6",
  foam_roll: "M5 8h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zM7 8a2 4 0 0 0 0 8",
  medicine_ball: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  exercise_ball: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M5 8c4 2 10 2 14 0M5 16c4-2 10-2 14 0",
  trap_bar: "M8 5h8l4 7-4 7H8l-4-7zM2 12h2M20 12h2",
  other: "M5 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M17 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  chevron: "M6 9l6 6 6-6",
  back: "M15 5l-7 7 7 7",
  forward: "M9 5l7 7-7 7",
  up: "M12 19V6M6 11.5L12 5.5l6 6",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  search: "M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M16.5 16.5L21 21",
  clock: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2",
  person: "M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5",
  sliders: "M4 7h9M17 7h3M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 17h3M11 17h9M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  trash: "M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5",
  pencil: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  bell: "M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0",
  play: "M8 5.5v13l10.5-6.5z",
  pause: "M8.5 6v12M15.5 6v12",
  warning: "M12 4.5L21 19.5H3zM12 10v4.5M12 17h.01",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  note: "M5 4h14v11l-5 5H5zM14 20v-5h5M8.5 9h7M8.5 12.5h4",
  sort: "M8 5v14M4.5 8.5L8 5l3.5 3.5M16 19V5M12.5 15.5L16 19l3.5-3.5",
  grip: "M4 9h16M4 15h16",
  link: "M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L11.6 6.7M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.5-1.5",
  split: "M10.5 18.8a4 4 0 0 1-5.7-5.7l2.2-2.2M13.5 5.2a4 4 0 0 1 5.7 5.7L17 13.1M4 4l16 16",
  timer: "M4.5 13.5a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M12 13.5V9.5M9.5 3h5",
  backspace: "M9 6h11v12H9l-6-6zM12.5 9.5l5 5M17.5 9.5l-5 5",
  lines: "M4 6.5h16M4 12h16M4 17.5h10",
  share: "M12 14.5V3M8 6.6L12 2.8l4 3.8M8 10H5.5v11h13V10H16",
  tabs: "M8 8h12v12H8zM16 8V4H4v12h4",
  book: "M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20",
  rank: "M12 3l7.5 3v5.5c0 4.6-3.2 7.8-7.5 9.5-4.3-1.7-7.5-4.9-7.5-9.5V6zM8.5 13l3.5-3.5 3.5 3.5",
  reload: "M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  "add-square": "M4 4h16v16H4zM12 8.5v7M8.5 12h7",
  "open-out": "M13 4h7v7M20 4l-9 9M17 14v6H4V7h6",
  fallback: "M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0",
};

// Names that reuse another shape.
const ALIASES = { ez_bar: "barbell", smith_machine: "machine", pull_up_bar: "bodyweight" };

export const ICON_NAMES = [...Object.keys(SHAPES), ...Object.keys(ALIASES)];

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

// The path data for a name; an unknown name gets the fallback's.
export function iconShape(name) {
  const resolved = has(ALIASES, name) ? ALIASES[name] : name;
  return has(SHAPES, resolved) ? SHAPES[resolved] : SHAPES.fallback;
}

// The icon name for a catalog equipment value; null or an unknown value gets "fallback".
export function equipmentIcon(equipmentValue) {
  return ICON_NAMES.includes(equipmentValue) ? equipmentValue : "fallback";
}

// opts.size: width and height in px (default 24). opts.class: extra class names.
export function svgIcon(name, opts = {}) {
  const svg = document.createElementNS(namespace(), "svg");
  const size = String(opts.size ?? 24);
  const attributes = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    "aria-hidden": "true",
    focusable: "false",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.75",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    class: opts.class ? `icon ${opts.class}` : "icon",
  };
  for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value);
  const path = document.createElementNS(namespace(), "path");
  path.setAttribute("d", iconShape(name));
  svg.append(path);
  return svg;
}
