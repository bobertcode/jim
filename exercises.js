// Exercises: the list to pick from, their icons, and what a set holds.
//
// Three kinds of exercise:
//   strength  sets of weight × reps        { kg, reps }   (weight lifted = kg × reps)
//   cardio    distance and time            { km, min }    (distance travelled)
//   time      a hold, in seconds           { sec }
// Weights are saved in kg and distances in km; you see them in your units
// (app.js: Settings).

// ---------- Icons: a cute animal for each exercise ----------
// One design language: 32 × 32, 2px round lines, dot eyes, soft cheeks, front
// facing where possible. Each animal fits its exercise (a crab curls its claws,
// a frog squats, a turtle shrugs into its shell, ...).
// Shapes with class "ko" are filled with the badge colour, so what's behind
// them is hidden (CSS: .exercise-icon). "dot" = filled, "hole" = cut out,
// "soft" = faint fill (cheeks).

const dot = (x, y, r = 1.4) => `<circle class="dot" cx="${x}" cy="${y}" r="${r}"/>`;
const eyes = (x1, x2, y, r = 1.4) => dot(x1, y, r) + dot(x2, y, r);
const cheeks = (x1, x2, y) => `<circle class="soft" cx="${x1}" cy="${y}" r="1.7"/><circle class="soft" cx="${x2}" cy="${y}" r="1.7"/>`;
const ko = (shape) => shape.replace(/^<(\w+)/, '<$1 class="ko"');
const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const ellipse = (x, y, rx, ry, turn = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ""}/>`;
const smile = (x, y, w = 4) => `<path d="M${x - w / 2} ${y}q${w / 2} ${w * 0.4} ${w} 0"/>`;

// Hedgehog spikes: a zigzag around a circle
function spikes(cx, cy, inner, outer, from, to, count) {
  const points = [];
  for (let i = 0; i <= count * 2; i++) {
    const angle = ((from + ((to - from) * i) / (count * 2)) * Math.PI) / 180;
    const r = i % 2 ? outer : inner;
    points.push(`${(cx + r * Math.cos(angle)).toFixed(1)} ${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return `M${points.join("L")}`;
}

const EXERCISE_ICONS = {
  // Bench press: a strong bull
  bench:
    `<path d="M8.5 12C5.5 11 4 8 5 4.5M23.5 12c3-1 4.5-4 3.5-7.5M8 15l-4.5 1 3.5 2.5M24 15l4.5 1-3.5 2.5"/>` +
    ko(circle(16, 15.5, 8.5)) + ko(ellipse(16, 22.5, 6.5, 4.5)) + eyes(12.5, 19.5, 14) + dot(13.5, 22.5, 1.1) + dot(18.5, 22.5, 1.1),

  // Incline press: a rhino, horn pointing up
  incline:
    ko(`<path d="M9.5 10.5L8 5l4.5 3.5z"/>`) + ko(`<path d="M22.5 10.5L24 5l-4.5 3.5z"/>`) +
    ko(ellipse(16, 16.5, 9, 9)) + ko(ellipse(16, 22.5, 6.5, 4.5)) +
    ko(`<path d="M14 18.5Q15.5 13 16.5 10.5q1.5 4.5 1.5 8z"/>`) + eyes(11, 21, 15) + dot(13.5, 23, 1.1) + dot(18.5, 23, 1.1),

  // Overhead press: an elephant raising its trunk
  overhead:
    ko(circle(6.5, 12.5, 5.5)) + ko(circle(25.5, 12.5, 5.5)) + ko(circle(16, 13, 8.5)) +
    `<path d="M16 17.5v6c0 4 6.5 4.5 7.5-.5" stroke-width="3"/>` + eyes(12.5, 19.5, 12) + cheeks(10.5, 21.5, 16),

  // Shoulder press: a giraffe reaching up
  shoulder:
    `<path d="M12.5 9V4.5M19.5 9V4.5"/>` + dot(12.5, 3.5, 1.7) + dot(19.5, 3.5, 1.7) +
    ko(`<path d="M9.5 11.5L4 10l4.5 4z"/>`) + ko(`<path d="M22.5 11.5L28 10l-4.5 4z"/>`) +
    ko(ellipse(16, 15.5, 7.5, 8.5)) + ko(ellipse(16, 22.5, 6, 5)) + eyes(12.5, 19.5, 14) +
    dot(14, 22.5, 1) + dot(18, 22.5, 1) + `<circle class="soft" cx="16" cy="10.5" r="1.6"/>`,

  // Butterfly / fly: a butterfly spreading its wings
  fly:
    ko(`<path d="M15 14C11 5 3.5 5.5 4.5 12.5 5 16 10 17 15 16z"/>`) + ko(`<path d="M17 14c4-9 11.5-8.5 10.5-1.5-.5 3.5-5.5 4.5-10.5 3.5z"/>`) +
    ko(`<path d="M15 17.5c-5 .5-8.5 5-6 7.5 2.5 2 6-1.5 6-5z"/>`) + ko(`<path d="M17 17.5c5 .5 8.5 5 6 7.5-2.5 2-6-1.5-6-5z"/>`) +
    `<path d="M16 12v13" stroke-width="3"/><path d="M15 9.5l-2.5-4M17 9.5l2.5-4"/>` + dot(12.3, 5.2, 1.2) + dot(19.7, 5.2, 1.2) + dot(16, 10, 2.3),

  // Push-ups: a seal (flippers push it up)
  pushup:
    ko(circle(16, 15, 9.5)) + `<path d="M11 19.5H5.5M11 21.5l-5 1.5M21 19.5h5.5M21 21.5l5 1.5"/>` +
    ko(circle(14, 20, 2.8)) + ko(circle(18, 20, 2.8)) + dot(16, 17.5, 1.6) + eyes(12, 20, 13.5),

  // Dips: a penguin, wings at its sides
  dips:
    `<path d="M8 14c-3.5 3.5-3.5 8-1 10M24 14c3.5 3.5 3.5 8 1 10M12 28.5h3M17 28.5h3"/>` +
    ko(ellipse(16, 16.5, 8.5, 11)) + `<ellipse class="soft" cx="16" cy="20" rx="5.2" ry="6.5"/>` + eyes(13, 19, 11.5) +
    `<path class="dot" d="M14.5 13.5L16 16l1.5-2.5z"/>` + cheeks(11.5, 20.5, 15),

  // Pull-ups: a monkey (hangs from anything)
  pullup:
    ko(circle(5.5, 16, 3.5)) + ko(circle(26.5, 16, 3.5)) + ko(circle(16, 15.5, 10)) +
    ko(`<path d="M16 12.5c-2-3-7-2.5-7 1.5 0 2 1 3 1 4-1 4 2 7.5 6 7.5s7-3.5 6-7.5c0-1 1-2 1-4 0-4-5-4.5-7-1.5z"/>`) +
    eyes(12.5, 19.5, 15) + dot(15, 19.5, 0.8) + dot(17, 19.5, 0.8) + smile(16, 22, 5),

  // Lat pulldown: a koala (pulls branches down)
  pulldown:
    ko(circle(7, 10, 5)) + ko(circle(25, 10, 5)) + `<circle class="soft" cx="7" cy="10" r="2.4"/><circle class="soft" cx="25" cy="10" r="2.4"/>` +
    ko(circle(16, 17.5, 9.5)) + `<ellipse class="dot" cx="16" cy="19.5" rx="2.7" ry="3.6"/>` + eyes(11.5, 20.5, 16) + cheeks(10, 22, 20.5),

  // Rows: an otter (paddles)
  row:
    ko(circle(8.5, 9.5, 2.6)) + ko(circle(23.5, 9.5, 2.6)) + ko(ellipse(16, 16.5, 10, 9)) + ko(ellipse(16, 21, 5.5, 3.8)) +
    `<ellipse class="dot" cx="16" cy="19.4" rx="2" ry="1.4"/><path d="M16 20.5v2M10 20.5H5M22 20.5h5M10 22.5l-4.5 1M22 22.5l4.5 1"/>` + eyes(11.5, 20.5, 15),

  // Cable row: a raccoon
  cablerow:
    ko(`<path d="M8 11.5L7 3.5l6 4.5z"/>`) + ko(`<path d="M24 11.5l1-8-6 4.5z"/>`) + ko(ellipse(16, 17, 11, 9.5)) +
    `<path class="dot" d="M5.5 15.5C9 11.5 13 13 16 15.5 19 13 23 11.5 26.5 15.5 24 19.5 19 20 16 17.5 13 20 8 19.5 5.5 15.5z"/>` +
    `<circle class="hole" cx="11.5" cy="15.8" r="1.4"/><circle class="hole" cx="20.5" cy="15.8" r="1.4"/>` + dot(16, 21, 1.5) + smile(16, 23, 3),

  // Deadlift: an ant (lifts 50 times its weight)
  deadlift:
    `<path d="M12.5 11C11 7 8.5 5.5 6 5.5M19.5 11c1.5-4 4-5.5 6.5-5.5"/>` + dot(6, 5.5, 1.7) + dot(26, 5.5, 1.7) +
    ko(circle(16, 18, 8.5)) + eyes(12.5, 19.5, 17) + smile(16, 21.5, 4) + cheeks(10.5, 21.5, 20.5),

  // Squats: a frog
  squat:
    ko(ellipse(16, 19, 12.5, 8.5)) + ko(circle(9.5, 10.5, 4.5)) + ko(circle(22.5, 10.5, 4.5)) + eyes(9.5, 22.5, 10.5, 1.7) +
    `<path d="M9 20q7 6 14 0"/>` + cheeks(7.5, 24.5, 19),

  // Wall sit: an owl (sits still for ages)
  wallsit:
    ko(`<path d="M6 6.5l4.5 4Q16 8.5 21.5 10.5l4.5-4-.5 7.5Q27 25 16 27.5 5 25 6.5 14z"/>`) +
    ko(circle(11.5, 15.5, 3.8)) + ko(circle(20.5, 15.5, 3.8)) + eyes(11.5, 20.5, 15.5, 1.6) +
    `<path class="dot" d="M14.5 19.5L16 22.5l1.5-3z"/>`,

  // Leg press: a hippo (big strong legs)
  legpress:
    ko(circle(9.5, 8, 2.2)) + ko(circle(22.5, 8, 2.2)) + ko(ellipse(16, 13, 8.5, 6.5)) + ko(ellipse(16, 21.5, 11, 6.5)) +
    `<ellipse class="dot" cx="12" cy="19.5" rx="1.2" ry="1.7"/><ellipse class="dot" cx="20" cy="19.5" rx="1.2" ry="1.7"/>` +
    eyes(12.5, 19.5, 12) + smile(16, 24, 6),

  // Lunges: a fox (pounces forward)
  lunge:
    ko(`<path d="M6 13L7 3.5l6.5 5z"/>`) + ko(`<path d="M26 13l-1-9.5-6.5 5z"/>`) +
    ko(`<path d="M4 12q12-8 24 0-2 10-12 16Q6 22 4 12z"/>`) + `<path d="M9 17q7-2 14 0-3 7-7 10-4-3-7-10z" class="soft"/>` +
    eyes(11, 21, 14.5) + dot(16, 25, 1.5),

  // Leg extension: a horse (kicks)
  legext:
    ko(`<path d="M10.5 10L9 3l5 4z"/>`) + ko(`<path d="M21.5 10L23 3l-5 4z"/>`) +
    ko(`<path d="M9.5 10q6.5-5 13 0l.5 10q.5 8-7 8t-7-8z"/>`) + `<path class="soft" d="M13 7q3-4 6 0-3 4-6 0z"/>` +
    ko(ellipse(16, 22.5, 6, 4.5)) + eyes(12, 20, 13.5) + dot(13.5, 22.5, 1.1) + dot(18.5, 22.5, 1.1),

  // Leg curl: a cat (curls up)
  legcurl:
    ko(`<path d="M7 13l.5-9 6 4.5z"/>`) + ko(`<path d="M25 13l-.5-9-6 4.5z"/>`) + ko(circle(16, 17.5, 10)) +
    eyes(12, 20, 16) + `<path class="dot" d="M15 19h2l-1 1.3z"/><path d="M14 21.5q1 1 2 0 1 1 2 0M9 19.5H4M9 21.5l-4.5 1.5M23 19.5h5M23 21.5l4.5 1.5"/>`,

  // Hip thrust: a pig (all about the bum)
  hipthrust:
    ko(`<path d="M8 11.5L5.5 4.5l7 3.5z"/>`) + ko(`<path d="M24 11.5l2.5-7-7 3.5z"/>`) + ko(circle(16, 17, 10)) +
    ko(ellipse(16, 20, 4.8, 3.3)) + dot(14.2, 20, 1) + dot(17.8, 20, 1) + eyes(11.5, 20.5, 14) + cheeks(9.5, 22.5, 19.5),

  // Calf raise: a flamingo (on its toes, one leg)
  calf:
    ko(ellipse(19, 15, 7, 4.5)) + `<path d="M12.5 13.5C10 12 13 9 11 6.5M18.5 19.5V29.5M18.5 23l4 1.5-4 1.5M25.5 13.5l3-2"/>` +
    ko(circle(10, 5, 2.8)) + `<path d="M12.5 4.5l2.5 1.5-1.5 3"/>` + dot(9.6, 4.5, 1.1),

  // Biceps curl: a crab curling its claws
  curl:
    `<path d="M9 18L6 12.5M23 18l3-5.5M13 14.5V10M19 14.5V10M8.5 22l-4 2M8.5 25l-3.5 3M23.5 22l4 2M23.5 25l3.5 3"/>` +
    ko(`<path d="M8.5 9.5a3 3 0 1 1-4-1.5L6 10.5z"/>`) + ko(`<path d="M23.5 9.5a3 3 0 1 0 4-1.5L26 10.5z"/>`) +
    dot(13, 9, 1.8) + dot(19, 9, 1.8) + ko(ellipse(16, 21, 9, 6)) + smile(16, 21.5, 4) + cheeks(11, 21, 21),

  // Triceps: a gorilla (all arms)
  triceps:
    ko(circle(6, 16.5, 2.6)) + ko(circle(26, 16.5, 2.6)) + ko(`<path d="M6 16q0-12 10-12t10 12q0 11-10 11T6 16z"/>`) +
    `<path d="M9 13q3.5-3 7-.5 3.5-2.5 7 .5"/>` + ko(ellipse(16, 21, 6.5, 4.8)) + eyes(12.5, 19.5, 15.5) +
    dot(14.5, 19.8, 1) + dot(17.5, 19.8, 1) + `<path d="M13.5 23h5"/>`,

  // Lateral raise: a chick spreading its wings
  lateral:
    `<path d="M8.5 16Q3 12.5 2 18q3.5 2 7 1M23.5 16q5.5-3.5 6.5 2-3.5 2-7 1M13 25v3.5M19 25v3.5M15 9.5q.5-3.5 3-3"/>` +
    ko(circle(16, 17, 8)) + eyes(13, 19, 15.5) + `<path class="dot" d="M14.8 18l1.2-1 1.2 1-1.2 1.6z"/>` + cheeks(11.5, 20.5, 18.5),

  // Shrugs: a turtle pulling in its head
  shrug:
    ko(`<path d="M3 22q0-14 13-14t13 14z"/>`) + `<path d="M12.5 13.5h7l2 4-2 4h-7l-2-4zM10.5 17.5H3.5M21.5 17.5h7M12.5 13.5l-2-4.5M19.5 13.5l2-4.5M6 22v4h3M26 22v4h-3"/>` +
    ko(circle(16, 23, 4.2)) + eyes(14.4, 17.6, 22.5, 1.1),

  // Plank: a crocodile (long and flat)
  plank:
    ko(circle(10, 12.5, 3.6)) + ko(circle(17.5, 12.5, 3.6)) + dot(10, 12, 1.4) + dot(17.5, 12, 1.4) +
    ko(`<path d="M3.5 15H26q3.5 0 3.5 3.5T26 22H3.5z"/>`) + `<path d="M6 18.5h18M9 22l1.5 1.5L12 22l1.5 1.5L15 22"/>` + dot(26.5, 17, 0.9),

  // Crunches: a hedgehog curled up
  crunch:
    ko(`<path d="${spikes(17, 16, 9, 12.5, 130, 430, 11)}z"/>`) + ko(circle(17, 16, 9)) + ko(circle(11, 21, 5)) +
    dot(10, 20.2, 1.2) + dot(7, 22.5, 1.1) + `<circle class="soft" cx="12.5" cy="23" r="1.4"/>`,

  // Hanging leg raise: a sloth (hangs from a branch)
  legraise:
    `<path d="M3 4.5h26M9.5 12L8 5M22.5 12L24 5"/>` + ko(circle(16, 18, 9.5)) +
    `<ellipse class="dot" cx="11.5" cy="17" rx="3.2" ry="2.2" transform="rotate(-25 11.5 17)"/><ellipse class="dot" cx="20.5" cy="17" rx="3.2" ry="2.2" transform="rotate(25 20.5 17)"/>` +
    `<circle class="hole" cx="11.7" cy="16.8" r="1"/><circle class="hole" cx="20.3" cy="16.8" r="1"/>` + dot(16, 20.5, 1.2) + smile(16, 23, 4),

  // Back extension: a snake rising up
  backext:
    ko(ellipse(16, 25.5, 11, 3.5)) + `<path d="M21 23.5c4-3 3-8-1-10.5" stroke-width="3.2"/>` + ko(ellipse(15, 10, 6, 4.8)) +
    eyes(12.5, 17.5, 9.2) + `<path d="M15 14.8v2.5l-1.2 1.2M15 17.3l1.2 1.2"/>` + cheeks(10.8, 19.2, 11.8),

  // Running: a dog (always up for a run)
  run:
    ko(circle(16, 15.5, 9.5)) + ko(ellipse(7, 15.5, 3.5, 6.5, 18)) + ko(ellipse(25, 15.5, 3.5, 6.5, -18)) +
    ko(ellipse(16, 21, 5.5, 4)) + `<ellipse class="dot" cx="16" cy="19.3" rx="2" ry="1.4"/>` +
    ko(`<path d="M15.5 23.5v3.5a1.6 1.6 0 0 0 3.2 0v-3"/>`) + eyes(12, 20, 13.5),

  // Cycling: a bear (the circus classic)
  bike:
    ko(circle(8, 8.5, 3.6)) + ko(circle(24, 8.5, 3.6)) + ko(circle(16, 17, 10)) + ko(ellipse(16, 21, 5.2, 4)) +
    `<ellipse class="dot" cx="16" cy="19.5" rx="2" ry="1.4"/><path d="M16 21v1.5"/>` + smile(16, 23, 3.5) + eyes(11.5, 20.5, 14.5),

  // Rowing machine: a duck paddling
  rower:
    `<path d="M3 27q3-2 6 0t6 0 6 0 6 0 3 0"/>` + ko(`<path d="M6.5 18.5C6.5 24 11 25 16.5 25s11-2 11.5-10L23 18q-3-1.5-6 1"/>`) +
    ko(circle(12, 12, 5)) + `<path class="dot" d="M7.2 12.2L3 12.5q.5 2.5 4.6 1.8z"/>` + dot(11.5, 10.8, 1.3) + `<circle class="soft" cx="14" cy="13.8" r="1.5"/>`,

  // Swimming: a whale
  swim:
    ko(`<path d="M3 18.5c0-7.5 9-9.5 15-6.5 3 1.5 5 4 8 3l3-4-.5 6.5L30 22l-4.5-3C22 24 13 26 8 24c-3-1-5-3-5-5.5z"/>`) +
    dot(10, 16.5) + smile(9, 20, 5) + `<path d="M10 8q-1-3-3-4M11 8V3.5M12 8q1-3 3-4M3 29q3-2 6 0t6 0 6 0 6 0"/>`,

  // Stair climber: a goat (climbs mountains)
  stairs:
    `<path d="M11 9C10 4 6 3.5 5 6.5M21 9c1-5 5-5.5 6-2.5"/>` + ko(`<path d="M9 13l-5.5 1L8.5 16z"/>`) + ko(`<path d="M23 13l5.5 1-5 2z"/>`) +
    ko(`<path d="M14 24.5l2 5 2-5z"/>`) + ko(`<path d="M9.5 10q6.5-4 13 0l-1 11q-5.5 6-11 0z"/>`) + eyes(12.5, 19.5, 14) + dot(14.5, 21, 0.9) + dot(17.5, 21, 0.9),

  // Jump rope: a bunny (hop hop)
  rope:
    ko(ellipse(12, 8, 2.8, 7, -8)) + ko(ellipse(20, 8, 2.8, 7, 8)) + ko(circle(16, 19.5, 8.5)) + eyes(12.8, 19.2, 18) +
    `<path class="dot" d="M15 21h2l-1 1.2z"/><path d="M16 22.2v1M14.5 24q1.5 1 1.5-.6 0 1.6 1.5.6"/>` + cheeks(11, 21, 21.5),

  // Anything else: a panda
  generic:
    dot(8.5, 9, 3.6) + dot(23.5, 9, 3.6) + ko(circle(16, 17, 10)) +
    `<ellipse class="dot" cx="11.5" cy="16" rx="3" ry="3.8" transform="rotate(25 11.5 16)"/><ellipse class="dot" cx="20.5" cy="16" rx="3" ry="3.8" transform="rotate(-25 20.5 16)"/>` +
    `<circle class="hole" cx="11.8" cy="15.4" r="1.1"/><circle class="hole" cx="20.2" cy="15.4" r="1.1"/><ellipse class="dot" cx="16" cy="20.5" rx="1.8" ry="1.2"/>` +
    smile(16, 22.5, 3),
};

// ---------- The list to pick from, by muscle group ----------

const MUSCLE_GROUPS = [
  { id: "chest", name: "Chest", icon: "bench" },
  { id: "back", name: "Back", icon: "pullup" },
  { id: "shoulders", name: "Shoulders", icon: "overhead" },
  { id: "arms", name: "Arms", icon: "curl" },
  { id: "legs", name: "Legs & glutes", icon: "squat" },
  { id: "core", name: "Core", icon: "crunch" },
  { id: "cardio", name: "Cardio", icon: "run" },
];

// [name, icon, muscle group, kind (strength if not given)]
const EXERCISE_LIST = [
  // Chest
  ["Bench press", "bench", "chest"],
  ["Incline bench press", "incline", "chest"],
  ["Incline dumbbell press", "incline", "chest"],
  ["Dumbbell press", "bench", "chest"],
  ["Chest press", "bench", "chest"],
  ["Butterfly", "fly", "chest"],
  ["Dumbbell fly", "fly", "chest"],
  ["Cable crossover", "fly", "chest"],
  ["Push-ups", "pushup", "chest"],
  ["Dips", "dips", "chest"],

  // Back
  ["Pull-ups", "pullup", "back"],
  ["Chin-ups", "pullup", "back"],
  ["Lat pulldown", "pulldown", "back"],
  ["Rows", "row", "back"],
  ["Barbell row", "row", "back"],
  ["Dumbbell row", "row", "back"],
  ["T-bar row", "row", "back"],
  ["Cable row", "cablerow", "back"],
  ["Deadlift", "deadlift", "back"],
  ["Back extension", "backext", "back"],
  ["Dead hang", "legraise", "back", "time"],

  // Shoulders
  ["Overhead press", "overhead", "shoulders"],
  ["Shoulder press", "shoulder", "shoulders"],
  ["Arnold press", "shoulder", "shoulders"],
  ["Lateral raise", "lateral", "shoulders"],
  ["Front raise", "lateral", "shoulders"],
  ["Rear delt fly", "fly", "shoulders"],
  ["Face pull", "cablerow", "shoulders"],
  ["Shrugs", "shrug", "shoulders"],

  // Arms
  ["Biceps curl", "curl", "arms"],
  ["Hammer curl", "curl", "arms"],
  ["Preacher curl", "curl", "arms"],
  ["Cable curl", "curl", "arms"],
  ["Triceps pushdown", "triceps", "arms"],
  ["Skull crushers", "triceps", "arms"],
  ["Overhead triceps extension", "triceps", "arms"],
  ["Triceps kickback", "triceps", "arms"],

  // Legs & glutes
  ["Squat", "squat", "legs"],
  ["Front squat", "squat", "legs"],
  ["Goblet squat", "squat", "legs"],
  ["Leg press", "legpress", "legs"],
  ["Lunges", "lunge", "legs"],
  ["Bulgarian split squat", "lunge", "legs"],
  ["Leg extension", "legext", "legs"],
  ["Leg curl", "legcurl", "legs"],
  ["Romanian deadlift", "deadlift", "legs"],
  ["Hip thrust", "hipthrust", "legs"],
  ["Glute bridge", "hipthrust", "legs"],
  ["Calf raise", "calf", "legs"],
  ["Wall sit", "wallsit", "legs", "time"],

  // Core
  ["Plank", "plank", "core", "time"],
  ["Side plank", "plank", "core", "time"],
  ["Crunches", "crunch", "core"],
  ["Russian twist", "crunch", "core"],
  ["Hanging leg raise", "legraise", "core"],
  ["Ab wheel", "crunch", "core"],

  // Cardio
  ["Running", "run", "cardio", "cardio"],
  ["Treadmill", "run", "cardio", "cardio"],
  ["Walking", "run", "cardio", "cardio"],
  ["Cycling", "bike", "cardio", "cardio"],
  ["Stationary bike", "bike", "cardio", "cardio"],
  ["Rowing machine", "rower", "cardio", "cardio"],
  ["Elliptical", "run", "cardio", "cardio"],
  ["Swimming", "swim", "cardio", "cardio"],
  ["Stair climber", "stairs", "cardio", "cardio"],
  ["Jump rope", "rope", "cardio", "time"],
].map(([name, icon, group, kind = "strength"]) => ({ name, icon, group, kind }));

const EXERCISE_BY_NAME = new Map(EXERCISE_LIST.map((exercise) => [exercise.name.toLowerCase(), exercise]));

// Your own exercises: icon and kind guessed from the words in the name
const KEYWORDS = [
  [/run|jog|sprint|treadmill/, "run", "cardio"],
  [/walk|hike/, "run", "cardio"],
  [/bike|cycl|spin/, "bike", "cardio"],
  [/rowing machine|ergo|rower/, "rower", "cardio"],
  [/swim/, "swim", "cardio"],
  [/stair|step/, "stairs", "cardio"],
  [/rope|skip/, "rope", "time"],
  [/plank|hold/, "plank", "time"],
  [/wall sit/, "wallsit", "time"],
  [/curl/, "curl"],
  [/pushdown|tricep|skull|kickback/, "triceps"],
  [/pull-?up|chin/, "pullup"],
  [/pulldown/, "pulldown"],
  [/cable row|seated row|face pull/, "cablerow"],
  [/row/, "row"],
  [/deadlift|rdl/, "deadlift"],
  [/squat/, "squat"],
  [/lunge|split/, "lunge"],
  [/leg press/, "legpress"],
  [/leg ext/, "legext"],
  [/leg curl|hamstring/, "legcurl"],
  [/calf/, "calf"],
  [/hip thrust|glute bridge|bridge/, "hipthrust"],
  [/fly|flye|butterfly|pec deck|crossover/, "fly"],
  [/incline/, "incline"],
  [/bench|chest press/, "bench"],
  [/overhead|military/, "overhead"],
  [/shoulder press|arnold/, "shoulder"],
  [/leg raise|knee raise/, "legraise"],
  [/lateral|front raise|raise/, "lateral"],
  [/shrug/, "shrug"],
  [/dip/, "dips"],
  [/push-?up/, "pushup"],
  [/crunch|sit-?up|twist|\babs?\b/, "crunch"],
  [/back ext|hyperext/, "backext"],
];

function exerciseInfo(name) {
  const known = EXERCISE_BY_NAME.get(String(name).trim().toLowerCase());
  if (known) return known;
  const lower = String(name).toLowerCase();
  const match = KEYWORDS.find(([pattern]) => pattern.test(lower));
  return { name, icon: match?.[1] || "generic", kind: match?.[2] || "strength" };
}

function exerciseIcon(iconName) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "exercise-icon");
  svg.innerHTML = EXERCISE_ICONS[iconName] || EXERCISE_ICONS.generic;
  return svg;
}

// ---------- Sets ----------

const KIND_FIELDS = {
  strength: [
    { key: "kg", type: "weight" },
    { key: "reps", type: "int", label: "reps" },
  ],
  cardio: [
    { key: "km", type: "distance" },
    { key: "min", type: "decimal", label: "min" },
  ],
  time: [{ key: "sec", type: "int", label: "sec" }],
};

const KIND_DEFAULTS = {
  strength: { count: 3, set: { kg: null, reps: 10 } },
  cardio: { count: 1, set: { km: null, min: null } },
  time: { count: 3, set: { sec: 30 } },
};

const fieldUnit = (field) =>
  field.type === "weight" ? unit : field.type === "distance" ? distanceUnit : field.label;

function formatField(field, value) {
  if (value == null) return "";
  if (field.type === "weight") return formatWeight(value);
  if (field.type === "distance") return formatDistance(value);
  return String(value);
}

// Typed text → the saved value; null = empty, undefined = not valid
function parseField(field, text) {
  if (field.type === "weight") return parseWeight(text);
  if (field.type === "distance") return parseDistance(text);
  const clean = String(text).trim().replace(",", ".");
  if (!clean) return null;
  const value = Number(clean);
  if (!Number.isFinite(value) || value < 0 || value > 100000) return undefined;
  return field.type === "int" ? Math.round(value) : Math.round(value * 100) / 100;
}

function newExercise(name) {
  const info = exerciseInfo(name);
  const defaults = KIND_DEFAULTS[info.kind];
  return {
    id: newId(),
    name,
    kind: info.kind,
    sets: Array.from({ length: defaults.count }, () => ({ ...defaults.set })),
  };
}

// Older saves (before kinds and reps): fill in what's missing
function normalizeExercise(exercise) {
  const kind = KIND_FIELDS[exercise.kind] ? exercise.kind : exerciseInfo(exercise.name).kind;
  const blank = KIND_DEFAULTS[kind].set; // e.g. older sets without reps get 10
  return {
    ...exercise,
    id: exercise.id || newId(),
    kind,
    sets: (exercise.sets?.length ? exercise.sets : [KIND_DEFAULTS[kind].set]).map((set) => ({ ...blank, ...set })),
  };
}

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

// ---------- Totals ----------
// Weight lifted = weight × reps of each set; distance = all distances.
// onlyDone: in a workout, only the sets you ticked off count.

function exerciseTotals(exercise, onlyDone = false) {
  const sets = exercise.sets.filter((set) => !onlyDone || set.done);
  return {
    sets: sets.length,
    kg: exercise.kind === "strength" ? sets.reduce((sum, set) => sum + (set.kg || 0) * (set.reps || 0), 0) : 0,
    km: exercise.kind === "cardio" ? sets.reduce((sum, set) => sum + (set.km || 0), 0) : 0,
    min: exercise.kind === "cardio" ? sets.reduce((sum, set) => sum + (set.min || 0), 0) : 0,
    sec: exercise.kind === "time" ? sets.reduce((sum, set) => sum + (set.sec || 0), 0) : 0,
    reps: exercise.kind === "strength" ? sets.reduce((sum, set) => sum + (set.reps || 0), 0) : 0,
  };
}

function totals(exercises, onlyDone = false) {
  return exercises.reduce(
    (sum, exercise) => {
      const one = exerciseTotals(exercise, onlyDone);
      Object.keys(sum).forEach((key) => (sum[key] += one[key]));
      return sum;
    },
    { sets: 0, kg: 0, km: 0, min: 0, sec: 0, reps: 0 },
  );
}

// Big totals: "12 450 kg" / "27 447 lb", "5.2 km"
function formatTotalWeight(kg) {
  const value = unit === "lb" ? kg * LB_PER_KG : kg;
  return `${Math.round(value).toLocaleString()} ${unit}`;
}

function formatTotalDistance(km) {
  return `${formatDistance(km) || "0"} ${distanceUnit}`;
}

// 754 000 ms → "12:34", 3 723 000 → "1:02:03"
function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

// 4 500 000 ms → "1 h 15 min", 1 500 000 → "25 min"
function formatDuration(ms) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

// ---------- Exercise cards (plan editor and running workout) ----------

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((child) => child != null && child !== false));
  return node;
}

const ICONS = {
  close: "M6 6l12 12M18 6 6 18",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  chevron: "M9 6l6 6-6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  play: "M8 5.5v13l10.5-6.5z",
};

const icon = (path) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<path d="${path}" />`;
  return svg;
};

// The icon in its rounded tile
const exerciseBadge = (name, small = false) =>
  el("span", { className: "exercise-badge" + (small ? " small" : "") }, exerciseIcon(exerciseInfo(name).icon));

// exercises: changed in place. session: with tick boxes for done sets.
// onChange(structural): after every change; structural = the cards were redrawn
function renderExerciseCards(container, exercises, { session = false, onChange = () => {} } = {}) {
  const redraw = () => {
    renderExerciseCards(container, exercises, { session, onChange });
    onChange(true);
  };

  if (!exercises.length) {
    container.replaceChildren(el("p", { className: "muted empty-exercises", textContent: "No exercises yet. Add the first one below." }));
    return;
  }

  container.replaceChildren(
    ...exercises.map((exercise, exerciseIndex) => {
      const fields = KIND_FIELDS[exercise.kind];
      const columns = `28px repeat(${fields.length}, minmax(0, 1fr))${session ? " 40px" : ""} 28px`;

      const labels = el(
        "div",
        { className: "set-row set-labels muted small" },
        el("span", { textContent: exercise.kind === "cardio" ? "" : "Set" }),
        ...fields.map((field) =>
          el("span", {
            textContent:
              field.type === "weight" ? "Weight" : field.type === "distance" ? "Distance" : field.key === "min" ? "Time" : field.key === "sec" ? "Hold" : "Reps",
          }),
        ),
        session ? el("span", { className: "center", textContent: "Done" }) : null,
        el("span"),
      );
      labels.style.gridTemplateColumns = columns;

      const rows = exercise.sets.map((set, setIndex) => {
        const row = el(
          "div",
          { className: "set-row" + (set.done ? " done" : "") },
          el("span", { className: "set-number", textContent: String(setIndex + 1) }),
          ...fields.map((field) => {
            const input = el("input", {
              type: "text",
              inputMode: field.type === "int" ? "numeric" : "decimal",
              value: formatField(field, set[field.key]),
              placeholder: "–",
              ariaLabel: `${exercise.name}, set ${setIndex + 1}, ${field.key} in ${fieldUnit(field)}`,
              oninput: () => {
                const value = parseField(field, input.value);
                input.classList.toggle("invalid", value === undefined);
                if (value !== undefined) {
                  set[field.key] = value;
                  onChange(false);
                }
              },
            });
            return el("label", { className: "value-field" }, input, el("span", { className: "muted", textContent: fieldUnit(field) }));
          }),
          session
            ? el(
                "button",
                {
                  type: "button",
                  className: "check-button",
                  ariaLabel: `Set ${setIndex + 1} done`,
                  ariaPressed: String(Boolean(set.done)),
                  onclick: (event) => {
                    set.done = !set.done;
                    event.currentTarget.ariaPressed = String(set.done);
                    row.classList.toggle("done", set.done);
                    onChange(false);
                  },
                },
                icon(ICONS.check),
              )
            : null,
          el(
            "button",
            {
              type: "button",
              className: "icon-button tiny",
              ariaLabel: `Remove set ${setIndex + 1}`,
              disabled: exercise.sets.length === 1, // at least one set
              onclick: () => {
                exercise.sets.splice(setIndex, 1);
                redraw();
              },
            },
            icon(ICONS.close),
          ),
        );
        row.style.gridTemplateColumns = columns;
        return row;
      });

      return el(
        "div",
        { className: "card exercise-card" },
        el(
          "div",
          { className: "exercise-head" },
          exerciseBadge(exercise.name),
          el("span", { className: "exercise-name", textContent: exercise.name }),
          el(
            "button",
            {
              type: "button",
              className: "icon-button",
              ariaLabel: `Remove ${exercise.name}`,
              onclick: () => {
                if (session && exercise.sets.some((set) => set.done) && !confirm(`Remove ${exercise.name} and its done sets?`)) return;
                exercises.splice(exerciseIndex, 1);
                redraw();
              },
            },
            icon(ICONS.trash),
          ),
        ),
        labels,
        ...rows,
        el("button", {
          type: "button",
          className: "link-button add-set",
          textContent: exercise.kind === "cardio" ? "+ Add round" : "+ Add set",
          onclick: () => {
            // A new set starts like the last one (not done yet)
            const last = exercise.sets.at(-1) || KIND_DEFAULTS[exercise.kind].set;
            const { done, ...values } = last;
            exercise.sets.push({ ...values });
            redraw();
          },
        }),
      );
    }),
  );
}

// ---------- Exercise picker (shared) ----------
// Cards for the muscle groups; a group shows its exercises. The search at the
// bottom looks through all of them (and offers your own name if it's new).

let onExercisePicked = null;
let pickerGroup = null; // the open muscle group's id, or null = the cards

function openExercisePicker(onPick) {
  onExercisePicked = onPick;
  pickerGroup = null;
  $("exerciseSearch").value = "";
  renderPicker();
  $("exerciseDialog").showModal();
}

$("exerciseSearch").addEventListener("input", renderPicker);

// Enter: the first match (or the new name)
$("exerciseSearch").addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  $("exercisePicker").querySelector(".picker-option")?.click();
});

$("pickerBack").addEventListener("click", () => {
  pickerGroup = null;
  renderPicker();
});

const kindLabel = { strength: "", cardio: "Distance & time", time: "Hold" };

function pickerOption(name, isNew = false) {
  return el(
    "button",
    { type: "button", className: "picker-option" + (isNew ? " picker-new" : ""), onclick: () => pickExercise(name) },
    exerciseBadge(name, true),
    el("span", { className: "picker-name", textContent: isNew ? `Add “${name}”` : name }),
    el("span", { className: "muted small", textContent: kindLabel[exerciseInfo(name).kind] }),
  );
}

function renderPicker() {
  const query = $("exerciseSearch").value.trim();
  const lower = query.toLowerCase();
  const group = MUSCLE_GROUPS.find((item) => item.id === pickerGroup);
  const searching = Boolean(query);

  $("pickerTitle").textContent = searching ? "Search" : group ? group.name : "Add exercise";
  $("pickerBack").hidden = searching || !group;

  const list = $("exercisePicker");
  list.scrollTop = 0;

  if (searching) {
    const matches = EXERCISE_LIST.filter((exercise) => exercise.name.toLowerCase().includes(lower));
    const exact = EXERCISE_BY_NAME.has(lower);
    list.className = "picker";
    list.replaceChildren(
      ...(exact ? [] : [pickerOption(query.slice(0, 60), true)]),
      ...matches.map((exercise) => pickerOption(exercise.name)),
    );
    return;
  }

  if (group) {
    list.className = "picker";
    list.replaceChildren(
      ...EXERCISE_LIST.filter((exercise) => exercise.group === group.id).map((exercise) => pickerOption(exercise.name)),
    );
    return;
  }

  // The muscle group cards
  list.className = "picker group-grid";
  list.replaceChildren(
    ...MUSCLE_GROUPS.map((item) => {
      const count = EXERCISE_LIST.filter((exercise) => exercise.group === item.id).length;
      return el(
        "button",
        {
          type: "button",
          className: "group-card",
          onclick: () => {
            pickerGroup = item.id;
            renderPicker();
          },
        },
        el("span", { className: "exercise-badge large" }, exerciseIcon(item.icon)),
        el("strong", { textContent: item.name }),
        el("span", { className: "muted small", textContent: `${count} exercises` }),
      );
    }),
  );
}

function pickExercise(name) {
  $("exerciseDialog").close();
  onExercisePicked?.(newExercise(name));
}
