// Exercise icons: cute animals doing the exercise (48 × 48), sticker style.
// The animals are filled with the accent colour, limbs taper from thick to
// thin, faces are just dot eyes, equipment is light grey. A white border and a
// drop shadow come from the "sticker" SVG filter in index.html.
// The animals' heads come from the face art below (32 × 32); the poses at the
// end put a head on a chubby body with tapered limbs and add the equipment.
// Used by exercises.js (exerciseIcon).

// ---------- Face art: one per animal (32 × 32) ----------
// One design language: 32 × 32, 2px round lines, dot eyes, soft cheeks, front
// facing where possible. Each animal fits its exercise (a crab curls its claws,
// a frog squats, a turtle shrugs into its shell, ...).
// Classes (CSS: .exercise-icon): "ko" = the animal (accent colour), "muz" =
// a lighter muzzle or snout, "dot" = dark (eyes, noses), "hole" = light,
// "soft" = lighter accent (bellies, wings), "dk" = darker accent.
// Lines without a class are accent inside a head and grey (equipment) elsewhere.

const dot = (x, y, r = 1.4) => `<circle class="dot" cx="${x}" cy="${y}" r="${r}"/>`;
const eyes = (x1, x2, y, r = 1.4) => dot(x1, y, r) + dot(x2, y, r);
const cheeks = () => ""; // minimal faces: no blush
const ko = (shape) => shape.replace(/^<(\w+)/, '<$1 class="ko"');
const muz = (shape) => shape.replace(/^<(\w+)/, '<$1 class="muz"');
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

const FACES = {
  // Bench press: a strong bull
  bull:
    `<path d="M8.5 12C5.5 11 4 8 5 4.5M23.5 12c3-1 4.5-4 3.5-7.5M8 15l-4.5 1 3.5 2.5M24 15l4.5 1-3.5 2.5"/>` +
    ko(circle(16, 15.5, 8.5)) + muz(ellipse(16, 22.5, 6.5, 4.5)) + eyes(12.5, 19.5, 14) + dot(13.5, 22.5, 1.1) + dot(18.5, 22.5, 1.1),

  // Incline press: a rhino, horn pointing up
  rhino:
    ko(`<path d="M9.5 10.5L8 5l4.5 3.5z"/>`) + ko(`<path d="M22.5 10.5L24 5l-4.5 3.5z"/>`) +
    ko(ellipse(16, 16.5, 9, 9)) + muz(ellipse(16, 22.5, 6.5, 4.5)) +
    ko(`<path d="M14 18.5Q15.5 13 16.5 10.5q1.5 4.5 1.5 8z"/>`) + eyes(11, 21, 15) + dot(13.5, 23, 1.1) + dot(18.5, 23, 1.1),

  // Overhead press: an elephant raising its trunk
  elephant:
    ko(circle(6.5, 12.5, 5.5)) + ko(circle(25.5, 12.5, 5.5)) + ko(circle(16, 13, 8.5)) +
    `<path d="M16 17.5v6c0 4 6.5 4.5 7.5-.5" stroke-width="3"/>` + eyes(12.5, 19.5, 12) + cheeks(10.5, 21.5, 16),

  // Shoulder press: a giraffe reaching up
  giraffe:
    `<path d="M12.5 9V4.5M19.5 9V4.5"/>` + dot(12.5, 3.5, 1.7) + dot(19.5, 3.5, 1.7) +
    ko(`<path d="M9.5 11.5L4 10l4.5 4z"/>`) + ko(`<path d="M22.5 11.5L28 10l-4.5 4z"/>`) +
    ko(ellipse(16, 15.5, 7.5, 8.5)) + muz(ellipse(16, 22.5, 6, 5)) + eyes(12.5, 19.5, 14) +
    dot(14, 22.5, 1) + dot(18, 22.5, 1) + `<circle class="soft" cx="16" cy="10.5" r="1.6"/>`,

  // Butterfly / fly: a butterfly spreading its wings
  butterfly:
    ko(`<path d="M15 14C11 5 3.5 5.5 4.5 12.5 5 16 10 17 15 16z"/>`) + ko(`<path d="M17 14c4-9 11.5-8.5 10.5-1.5-.5 3.5-5.5 4.5-10.5 3.5z"/>`) +
    ko(`<path d="M15 17.5c-5 .5-8.5 5-6 7.5 2.5 2 6-1.5 6-5z"/>`) + ko(`<path d="M17 17.5c5 .5 8.5 5 6 7.5-2.5 2-6-1.5-6-5z"/>`) +
    `<path d="M16 12v13" stroke-width="3"/><path d="M15 9.5l-2.5-4M17 9.5l2.5-4"/>` + dot(12.3, 5.2, 1.2) + dot(19.7, 5.2, 1.2) + dot(16, 10, 2.3),

  // Push-ups: a seal (flippers push it up)
  seal:
    ko(circle(16, 15, 9.5)) + `<path d="M11 19.5H5.5M11 21.5l-5 1.5M21 19.5h5.5M21 21.5l5 1.5"/>` +
    muz(circle(14, 20, 2.8)) + muz(circle(18, 20, 2.8)) + dot(16, 17.5, 1.6) + eyes(12, 20, 13.5),

  // Dips: a penguin, wings at its sides
  penguin:
    `<path d="M8 14c-3.5 3.5-3.5 8-1 10M24 14c3.5 3.5 3.5 8 1 10M12 28.5h3M17 28.5h3"/>` +
    ko(ellipse(16, 16.5, 8.5, 11)) + `<ellipse class="soft" cx="16" cy="20" rx="5.2" ry="6.5"/>` + eyes(13, 19, 11.5) +
    `<path class="dot" d="M14.5 13.5L16 16l1.5-2.5z"/>` + cheeks(11.5, 20.5, 15),

  // Pull-ups: a monkey (hangs from anything)
  monkey:
    ko(circle(5.5, 16, 3.5)) + ko(circle(26.5, 16, 3.5)) + ko(circle(16, 15.5, 10)) +
    muz(`<path d="M16 12.5c-2-3-7-2.5-7 1.5 0 2 1 3 1 4-1 4 2 7.5 6 7.5s7-3.5 6-7.5c0-1 1-2 1-4 0-4-5-4.5-7-1.5z"/>`) +
    eyes(12.5, 19.5, 15) + dot(15, 19.5, 0.8) + dot(17, 19.5, 0.8) + smile(16, 22, 5),

  // Lat pulldown: a koala (pulls branches down)
  koala:
    ko(circle(7, 10, 5)) + ko(circle(25, 10, 5)) + `<circle class="soft" cx="7" cy="10" r="2.4"/><circle class="soft" cx="25" cy="10" r="2.4"/>` +
    ko(circle(16, 17.5, 9.5)) + `<ellipse class="dot" cx="16" cy="19.5" rx="2.7" ry="3.6"/>` + eyes(11.5, 20.5, 16) + cheeks(10, 22, 20.5),

  // Rows: an otter (paddles)
  otter:
    ko(circle(8.5, 9.5, 2.6)) + ko(circle(23.5, 9.5, 2.6)) + ko(ellipse(16, 16.5, 10, 9)) + muz(ellipse(16, 21, 5.5, 3.8)) +
    `<ellipse class="dot" cx="16" cy="19.4" rx="2" ry="1.4"/><path d="M16 20.5v2M10 20.5H5M22 20.5h5M10 22.5l-4.5 1M22 22.5l4.5 1"/>` + eyes(11.5, 20.5, 15),

  // Cable row: a raccoon
  raccoon:
    ko(`<path d="M8 11.5L7 3.5l6 4.5z"/>`) + ko(`<path d="M24 11.5l1-8-6 4.5z"/>`) + ko(ellipse(16, 17, 11, 9.5)) +
    `<path class="dot" d="M5.5 15.5C9 11.5 13 13 16 15.5 19 13 23 11.5 26.5 15.5 24 19.5 19 20 16 17.5 13 20 8 19.5 5.5 15.5z"/>` +
    `<circle class="hole" cx="11.5" cy="15.8" r="1.4"/><circle class="hole" cx="20.5" cy="15.8" r="1.4"/>` + dot(16, 21, 1.5) + smile(16, 23, 3),

  // Deadlift: an ant (lifts 50 times its weight)
  ant:
    `<path d="M12.5 11C11 7 8.5 5.5 6 5.5M19.5 11c1.5-4 4-5.5 6.5-5.5"/>` + dot(6, 5.5, 1.7) + dot(26, 5.5, 1.7) +
    ko(circle(16, 18, 8.5)) + eyes(12.5, 19.5, 17) + smile(16, 21.5, 4) + cheeks(10.5, 21.5, 20.5),

  // Squats: a frog
  frog:
    ko(ellipse(16, 19, 12.5, 8.5)) + ko(circle(9.5, 10.5, 4.5)) + ko(circle(22.5, 10.5, 4.5)) + eyes(9.5, 22.5, 10.5, 1.7) +
    `<path d="M9 20q7 6 14 0"/>` + cheeks(7.5, 24.5, 19),

  // Wall sit: an owl (sits still for ages)
  owl:
    ko(`<path d="M6 6.5l4.5 4Q16 8.5 21.5 10.5l4.5-4-.5 7.5Q27 25 16 27.5 5 25 6.5 14z"/>`) +
    ko(circle(11.5, 15.5, 3.8)) + ko(circle(20.5, 15.5, 3.8)) + eyes(11.5, 20.5, 15.5, 1.6) +
    `<path class="dot" d="M14.5 19.5L16 22.5l1.5-3z"/>`,

  // Leg press: a hippo (big strong legs)
  hippo:
    ko(circle(9.5, 8, 2.2)) + ko(circle(22.5, 8, 2.2)) + ko(ellipse(16, 13, 8.5, 6.5)) + muz(ellipse(16, 21.5, 11, 6.5)) +
    `<ellipse class="dot" cx="12" cy="19.5" rx="1.2" ry="1.7"/><ellipse class="dot" cx="20" cy="19.5" rx="1.2" ry="1.7"/>` +
    eyes(12.5, 19.5, 12) + smile(16, 24, 6),

  // Lunges: a fox (pounces forward)
  fox:
    ko(`<path d="M6 13L7 3.5l6.5 5z"/>`) + ko(`<path d="M26 13l-1-9.5-6.5 5z"/>`) +
    ko(`<path d="M4 12q12-8 24 0-2 10-12 16Q6 22 4 12z"/>`) + `<path d="M9 17q7-2 14 0-3 7-7 10-4-3-7-10z" class="soft"/>` +
    eyes(11, 21, 14.5) + dot(16, 25, 1.5),

  // Leg extension: a horse (kicks)
  horse:
    ko(`<path d="M10.5 10L9 3l5 4z"/>`) + ko(`<path d="M21.5 10L23 3l-5 4z"/>`) +
    ko(`<path d="M9.5 10q6.5-5 13 0l.5 10q.5 8-7 8t-7-8z"/>`) + `<path class="soft" d="M13 7q3-4 6 0-3 4-6 0z"/>` +
    muz(ellipse(16, 22.5, 6, 4.5)) + eyes(12, 20, 13.5) + dot(13.5, 22.5, 1.1) + dot(18.5, 22.5, 1.1),

  // Leg curl: a cat (curls up)
  cat:
    ko(`<path d="M7 13l.5-9 6 4.5z"/>`) + ko(`<path d="M25 13l-.5-9-6 4.5z"/>`) + ko(circle(16, 17.5, 10)) +
    eyes(12, 20, 16) + `<path class="dot" d="M15 19h2l-1 1.3z"/><path d="M14 21.5q1 1 2 0 1 1 2 0M9 19.5H4M9 21.5l-4.5 1.5M23 19.5h5M23 21.5l4.5 1.5"/>`,

  // Hip thrust: a pig (all about the bum)
  pig:
    ko(`<path d="M8 11.5L5.5 4.5l7 3.5z"/>`) + ko(`<path d="M24 11.5l2.5-7-7 3.5z"/>`) + ko(circle(16, 17, 10)) +
    muz(ellipse(16, 20, 4.8, 3.3)) + dot(14.2, 20, 1) + dot(17.8, 20, 1) + eyes(11.5, 20.5, 14) + cheeks(9.5, 22.5, 19.5),

  // Calf raise: a flamingo (on its toes, one leg)
  flamingo:
    ko(ellipse(19, 15, 7, 4.5)) + `<path d="M12.5 13.5C10 12 13 9 11 6.5M18.5 19.5V29.5M18.5 23l4 1.5-4 1.5M25.5 13.5l3-2"/>` +
    ko(circle(10, 5, 2.8)) + `<path d="M12.5 4.5l2.5 1.5-1.5 3"/>` + dot(9.6, 4.5, 1.1),

  // Biceps curl: a crab curling its claws
  crab:
    `<path d="M9 18L6 12.5M23 18l3-5.5M13 14.5V10M19 14.5V10M8.5 22l-4 2M8.5 25l-3.5 3M23.5 22l4 2M23.5 25l3.5 3"/>` +
    ko(`<path d="M8.5 9.5a3 3 0 1 1-4-1.5L6 10.5z"/>`) + ko(`<path d="M23.5 9.5a3 3 0 1 0 4-1.5L26 10.5z"/>`) +
    dot(13, 9, 1.8) + dot(19, 9, 1.8) + ko(ellipse(16, 21, 9, 6)) + smile(16, 21.5, 4) + cheeks(11, 21, 21),

  // Triceps: a gorilla (all arms)
  gorilla:
    ko(circle(6, 16.5, 2.6)) + ko(circle(26, 16.5, 2.6)) + ko(`<path d="M6 16q0-12 10-12t10 12q0 11-10 11T6 16z"/>`) +
    `<path d="M9 13q3.5-3 7-.5 3.5-2.5 7 .5"/>` + muz(ellipse(16, 21, 6.5, 4.8)) + eyes(12.5, 19.5, 15.5) +
    dot(14.5, 19.8, 1) + dot(17.5, 19.8, 1) + `<path d="M13.5 23h5"/>`,

  // Lateral raise: a chick spreading its wings
  chick:
    `<path d="M8.5 16Q3 12.5 2 18q3.5 2 7 1M23.5 16q5.5-3.5 6.5 2-3.5 2-7 1M13 25v3.5M19 25v3.5M15 9.5q.5-3.5 3-3"/>` +
    ko(circle(16, 17, 8)) + eyes(13, 19, 15.5) + `<path class="dot" d="M14.8 18l1.2-1 1.2 1-1.2 1.6z"/>` + cheeks(11.5, 20.5, 18.5),

  // Shrugs: a turtle pulling in its head
  turtle:
    ko(`<path d="M3 22q0-14 13-14t13 14z"/>`) + `<path d="M12.5 13.5h7l2 4-2 4h-7l-2-4zM10.5 17.5H3.5M21.5 17.5h7M12.5 13.5l-2-4.5M19.5 13.5l2-4.5M6 22v4h3M26 22v4h-3"/>` +
    ko(circle(16, 23, 4.2)) + eyes(14.4, 17.6, 22.5, 1.1),

  // Plank: a crocodile (long and flat)
  croc:
    ko(circle(10, 12.5, 3.6)) + ko(circle(17.5, 12.5, 3.6)) + dot(10, 12, 1.4) + dot(17.5, 12, 1.4) +
    ko(`<path d="M3.5 15H26q3.5 0 3.5 3.5T26 22H3.5z"/>`) + `<path d="M6 18.5h18M9 22l1.5 1.5L12 22l1.5 1.5L15 22"/>` + dot(26.5, 17, 0.9),

  // Crunches: a hedgehog curled up
  hedgehog:
    `<path class="dk" d="${spikes(17, 16, 9, 12.5, 130, 430, 11)}z"/>` + ko(circle(17, 16, 9)) + muz(circle(11, 21, 5)) +
    dot(10, 20.2, 1.2) + dot(7, 22.5, 1.1) + `<circle class="soft" cx="12.5" cy="23" r="1.4"/>`,

  // Hanging leg raise: a sloth (hangs from a branch)
  sloth:
    `<path d="M3 4.5h26M9.5 12L8 5M22.5 12L24 5"/>` + ko(circle(16, 18, 9.5)) +
    `<ellipse class="dot" cx="11.5" cy="17" rx="3.2" ry="2.2" transform="rotate(-25 11.5 17)"/><ellipse class="dot" cx="20.5" cy="17" rx="3.2" ry="2.2" transform="rotate(25 20.5 17)"/>` +
    `<circle class="hole" cx="11.7" cy="16.8" r="1"/><circle class="hole" cx="20.3" cy="16.8" r="1"/>` + dot(16, 20.5, 1.2) + smile(16, 23, 4),

  // Back extension: a snake rising up
  snake:
    ko(ellipse(16, 25.5, 11, 3.5)) + `<path d="M21 23.5c4-3 3-8-1-10.5" stroke-width="3.2"/>` + ko(ellipse(15, 10, 6, 4.8)) +
    eyes(12.5, 17.5, 9.2) + `<path d="M15 14.8v2.5l-1.2 1.2M15 17.3l1.2 1.2"/>` + cheeks(10.8, 19.2, 11.8),

  // Running: a dog (always up for a run)
  dog:
    ko(circle(16, 15.5, 9.5)) + ko(ellipse(7, 15.5, 3.5, 6.5, 18)) + ko(ellipse(25, 15.5, 3.5, 6.5, -18)) +
    muz(ellipse(16, 21, 5.5, 4)) + `<ellipse class="dot" cx="16" cy="19.3" rx="2" ry="1.4"/>` +
    ko(`<path d="M15.5 23.5v3.5a1.6 1.6 0 0 0 3.2 0v-3"/>`) + eyes(12, 20, 13.5),

  // Cycling: a bear (the circus classic)
  bear:
    ko(circle(8, 8.5, 3.6)) + ko(circle(24, 8.5, 3.6)) + ko(circle(16, 17, 10)) + muz(ellipse(16, 21, 5.2, 4)) +
    `<ellipse class="dot" cx="16" cy="19.5" rx="2" ry="1.4"/><path d="M16 21v1.5"/>` + smile(16, 23, 3.5) + eyes(11.5, 20.5, 14.5),

  // Rowing machine: a duck paddling
  duck:
    `<path d="M3 27q3-2 6 0t6 0 6 0 6 0 3 0"/>` + ko(`<path d="M6.5 18.5C6.5 24 11 25 16.5 25s11-2 11.5-10L23 18q-3-1.5-6 1"/>`) +
    ko(circle(12, 12, 5)) + `<path class="dot" d="M7.2 12.2L3 12.5q.5 2.5 4.6 1.8z"/>` + dot(11.5, 10.8, 1.3) + `<circle class="soft" cx="14" cy="13.8" r="1.5"/>`,

  // Swimming: a whale
  whale:
    ko(`<path d="M3 18.5c0-7.5 9-9.5 15-6.5 3 1.5 5 4 8 3l3-4-.5 6.5L30 22l-4.5-3C22 24 13 26 8 24c-3-1-5-3-5-5.5z"/>`) +
    dot(10, 16.5) + smile(9, 20, 5) + `<path d="M10 8q-1-3-3-4M11 8V3.5M12 8q1-3 3-4M3 29q3-2 6 0t6 0 6 0 6 0"/>`,

  // Stair climber: a goat (climbs mountains)
  goat:
    `<path d="M11 9C10 4 6 3.5 5 6.5M21 9c1-5 5-5.5 6-2.5"/>` + ko(`<path d="M9 13l-5.5 1L8.5 16z"/>`) + ko(`<path d="M23 13l5.5 1-5 2z"/>`) +
    ko(`<path d="M14 24.5l2 5 2-5z"/>`) + ko(`<path d="M9.5 10q6.5-4 13 0l-1 11q-5.5 6-11 0z"/>`) + eyes(12.5, 19.5, 14) + dot(14.5, 21, 0.9) + dot(17.5, 21, 0.9),

  // Jump rope: a bunny (hop hop)
  bunny:
    ko(ellipse(12, 8, 2.8, 7, -8)) + ko(ellipse(20, 8, 2.8, 7, 8)) + ko(circle(16, 19.5, 8.5)) + eyes(12.8, 19.2, 18) +
    `<path class="dot" d="M15 21h2l-1 1.2z"/><path d="M16 22.2v1M14.5 24q1.5 1 1.5-.6 0 1.6 1.5.6"/>` + cheeks(11, 21, 21.5),

  // Anything else: a panda
  panda:
    dot(8.5, 9, 3.6) + dot(23.5, 9, 3.6) + ko(circle(16, 17, 10)) +
    `<ellipse class="dot" cx="11.5" cy="16" rx="3" ry="3.8" transform="rotate(25 11.5 16)"/><ellipse class="dot" cx="20.5" cy="16" rx="3" ry="3.8" transform="rotate(-25 20.5 16)"/>` +
    `<circle class="hole" cx="11.8" cy="15.4" r="1.1"/><circle class="hole" cx="20.2" cy="15.4" r="1.1"/><ellipse class="dot" cx="16" cy="20.5" rx="1.8" ry="1.2"/>` +
    smile(16, 22.5, 3),
};

// Heads that the faces above don't have on their own (those are whole animals)
Object.assign(FACES, {
  turtlehead: ko(circle(16, 16, 9.5)) + eyes(12.5, 19.5, 15) + smile(16, 19.5, 4) + cheeks(10.5, 21.5, 18.5),
  duckhead:
    ko(circle(16, 15, 9.5)) + `<path d="M6.5 6.5q2-3 4.5-1" />` + muz(ellipse(16, 21.5, 6.5, 3)) + eyes(12, 20, 13) + cheeks(9.5, 22.5, 16.5),
  bat:
    ko(`<path d="M7.5 13L4 1.5l9 6.5z"/>`) + ko(`<path d="M24.5 13L28 1.5l-9 6.5z"/>`) + ko(circle(16, 17, 9.5)) +
    eyes(12, 20, 15.5) + `<path class="dot" d="M13.5 21l1 2.2 1-2.2zM16.5 21l1 2.2 1-2.2z"/>` + cheeks(10.5, 21.5, 19.5),
  crabbody:
    `<path d="M13 15.5V10M19 15.5V10"/>` + dot(13, 9, 1.9) + dot(19, 9, 1.9) + ko(ellipse(16, 20, 11, 7)) + smile(16, 21, 4) + cheeks(10.5, 21.5, 20),
});

// ---------- Drawing kit for the poses (48 × 48) ----------

// An animal's head: its face art (32 × 32) shrunk to `size`, centred on x, y.
// flip: looking the other way. Lines keep their weight.
const head = (animal, x, y, size = 22, flip = false) => {
  const k = (size * 1.15) / 32; // big heads: cuter
  return `<g class="hd" transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k}) translate(-16 -16)" stroke-width="${(1.9 / k).toFixed(2)}">${FACES[animal]}</g>`;
};

// Path data → lists of points (one list per subpath). Curves become a few points.
function pathPoints(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g);
  const paths = [];
  let points = null, x = 0, y = 0, cmd = "", i = 0;
  const num = () => parseFloat(tokens[i++]);
  const add = (px, py) => points.push([px, py]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case "M":
        x = ox + num(); y = oy + num();
        points = [[x, y]]; paths.push(points);
        cmd = rel ? "l" : "L"; // more pairs after M are lines
        break;
      case "L": x = ox + num(); y = oy + num(); add(x, y); break;
      case "H": x = (rel ? x : 0) + num(); add(x, y); break;
      case "V": y = (rel ? y : 0) + num(); add(x, y); break;
      case "Q": case "C": {
        const n = cmd.toUpperCase() === "Q" ? 2 : 3;
        const c = [[x, y]];
        for (let k = 0; k < n; k++) c.push([ox + num(), oy + num()]);
        for (const t of [0.25, 0.5, 0.75, 1]) {
          // de Casteljau
          let q = c.map((p) => p.slice());
          while (q.length > 1) q = q.slice(1).map((p, k) => [q[k][0] + (p[0] - q[k][0]) * t, q[k][1] + (p[1] - q[k][1]) * t]);
          add(q[0][0], q[0][1]);
        }
        [x, y] = c[n];
        break;
      }
      default: i++; // not used by the icons
    }
  }
  return paths;
}

const fmt = (v) => +v.toFixed(2);

// A filled shape around a smooth line through points [x, y, width], with
// round ends: the width changes along the way.
function taper(points) {
  const P = [points[0], ...points, points[points.length - 1]];
  const line = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let s = 0; s < 6; s++) {
      const t = s / 6, t2 = t * t, t3 = t2 * t;
      line.push([0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  line.push(points[points.length - 1]);
  const left = [], right = [];
  line.forEach(([x, y, w], i) => {
    const a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    const nx = (-dy / n) * (w / 2), ny = (dx / n) * (w / 2);
    left.push([x + nx, y + ny]); right.push([x - nx, y - ny]);
  });
  const pts = (list) => list.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(" L");
  const r1 = fmt(line[line.length - 1][2] / 2), r0 = fmt(line[0][2] / 2);
  const [ex, ey] = right[right.length - 1], [sx, sy] = left[0];
  return `M${pts(left)} A${r1} ${r1} 0 0 1 ${fmt(ex)} ${fmt(ey)} L${pts(right.reverse())} A${r0} ${r0} 0 0 1 ${fmt(sx)} ${fmt(sy)}Z`;
}

// A limb along the path: thick where it leaves the body, thinner at the
// elbow or knee, thin at the paw. far: the limb further away (darker).
function limb(d, w = 5.4, far = false) {
  return pathPoints(d).map((points) => {
    const clean = points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 0.01);
    if (clean.length < 2) return "";
    const lengths = [0];
    for (let i = 1; i < clean.length; i++) lengths.push(lengths[i - 1] + Math.hypot(clean[i][0] - clean[i - 1][0], clean[i][1] - clean[i - 1][1]));
    const total = lengths[lengths.length - 1];
    const withWidth = clean.map(([x, y], i) => [x, y, w * (1.3 - 0.75 * (lengths[i] / total))]);
    return `<path class="limb${far ? " far" : ""}" d="${taper(withWidth)}"/>`;
  }).join("");
}
const farLimb = (d, w) => limb(d, w, true);
const body = (x, y, rx, ry, turn = 0) => ko(ellipse(x, y, rx, ry, turn));
const line = (d, w) => `<path d="${d}"${w ? ` stroke-width="${w}"` : ""}/>`;
// An animal part drawn as a line (necks, beaks, feet, tails)
const part = (d, w) => `<path class="part" d="${d}"${w ? ` stroke-width="${w}"` : ""}/>`;
// Floor, water, motion lines: no sticker border
const ground = (d) => `<path class="gnd" d="${d}"/>`;
const floor = (y = 45, x1 = 3, x2 = 45) => ground(`M${x1} ${y}H${x2}`);
const rect = (x, y, w, h, r = 1.2) => `<rect class="plate" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
// Barbell seen from the front: bar and two plates on each end
const barbell = (x1, x2, y, h = 11) =>
  line(`M${x1} ${y}H${x2}`) + rect(x1 + 1, y - h / 2, 3.4, h) + rect(x2 - 4.4, y - h / 2, 3.4, h) +
  rect(x1 + 4.6, y - h / 2 + 2, 2.4, h - 4) + rect(x2 - 7, y - h / 2 + 2, 2.4, h - 4);
// Barbell seen from the side: just its round plate
const hub = (x, y, r = 1.3, front = false) => `<circle class="hub${front ? " front" : ""}" cx="${x}" cy="${y}" r="${r}"/>`;
// front: drawn over the animal (with the sticker border) instead of behind it
const plateSide = (x, y, r = 5.5, front = false) =>
  `<circle class="plate${front ? " front" : ""}" cx="${x}" cy="${y}" r="${r}"/>` + hub(x, y, 1.3, front);
// Dumbbell lying across / upright
const dumbbell = (x, y) => line(`M${x - 3.5} ${y}h7`) + rect(x - 5, y - 3, 2.6, 6, 1) + rect(x + 2.4, y - 3, 2.6, 6, 1);
const dumbbellUp = (x, y) => line(`M${x} ${y - 3.5}v7`) + rect(x - 3, y - 5, 6, 2.6, 1) + rect(x - 3, y + 2.4, 6, 2.6, 1);
const arrowUp = (x, y1, y2) => ground(`M${x} ${y1}V${y2}M${x - 2.5} ${y2 + 2.5}l2.5-2.5 2.5 2.5`);
const waves = (y) => ground(`M3 ${y}q3-2 6 0t6 0 6 0 6 0 6 0 6 0 6 0`);

// ---------- The animals, doing their exercise ----------

const EXERCISE_ICONS = {
  // Bench press: a bull on the bench, pressing the bar
  bench:
    line("M5 35H38M9 35v10M34 35v10") + limb("M32 30l6-6 4 20") + body(25, 30, 10, 4.5) +
    limb("M20 28V10") + limb("M25 28V10") + barbell(6, 40, 8) + head("bull", 9.5, 26, 18),

  // Incline press: a rhino on the incline bench
  incline:
    line("M21 36h13M21 36L12 20M23 36v9M32 36v9") + limb("M20 34l10-1 3 11") + body(17, 29, 5.5, 8.5, 32) +
    limb("M18 25l7-12") + barbell(14, 38, 11) + head("rhino", 12.5, 18, 19),

  // Overhead press: an elephant with the bar over its head
  overhead:
    limb("M20 36v8") + limb("M28 36v8") + body(24, 31, 7, 7.5) +
    limb("M18.5 27l-4-8 1-10") + limb("M29.5 27l4-8-1-10") + barbell(4, 44, 8) + head("elephant", 24, 19, 21),

  // Shoulder press: a giraffe pressing dumbbells up
  shoulder:
    limb("M20 38v6") + limb("M28 38v6") + body(24, 33, 7, 7) + limb("M24 27v-6", 6) +
    limb("M18.5 30l-5-6v-11") + limb("M29.5 30l5-6v-11") + dumbbell(13.5, 9) + dumbbell(34.5, 9) + head("giraffe", 24, 17, 19),

  // Butterfly / fly: a bat opening its arms wide
  fly:
    `<path class="soft" d="M18 27L6 18v13zM30 27l12-9v13z"/>` + limb("M20 38v6") + limb("M28 38v6") + body(24, 32, 7, 8) +
    limb("M18.5 28L6 18") + limb("M29.5 28L42 18") + dumbbellUp(5, 17) + dumbbellUp(43, 17) + head("bat", 24, 17, 21),

  // Push-ups: a seal pushing up on its flippers
  pushup:
    floor() + limb("M10 38l-5-4M10 38l-5 4") + body(22, 33, 13, 5, -16) + limb("M30 31l1 13", 5.8) + head("seal", 36, 22, 19),

  // Dips: a penguin between the bars
  dips:
    line("M4 27h12M32 27h12M9 27v18M39 27v18") + part("M20 37v4h-2.5M28 37v4h2.5") +
    ko(ellipse(24, 25, 9, 12)) + `<ellipse class="soft" cx="24" cy="28" rx="5.5" ry="7.5"/>` +
    limb("M16.5 21l-3.5 6") + limb("M31.5 21l3.5 6") + eyes(21, 27, 18) + `<path class="dot" d="M22.5 20.5L24 23l1.5-2.5z"/>` + cheeks(19, 29, 22),

  // Pull-ups: a monkey hanging from the bar
  pullup:
    line("M3 5h42") + limb("M31 34q8 2 7-5-1-3-3.5-1", 4.4) + limb("M21 37l-2 7") + limb("M27 37l2 7") + body(24, 31, 6.5, 7.5) +
    limb("M18 25L15 5") + limb("M30 25l3-20") + head("monkey", 24, 18, 21),

  // Lat pulldown: a koala pulling the bar down
  pulldown:
    line("M24 2v6M8 8h32M14 40h20M16 40v5M32 40v5") + limb("M20 38v6") + limb("M28 38v6") + body(24, 33, 7, 7.5) +
    limb("M18.5 28l-5-11 -2-9") + limb("M29.5 28l5-11 2-9") + head("koala", 24, 20, 22),

  // Rows: an otter, bent over, rowing the bar up
  row:
    floor() + limb("M33 23q6 0 10 4", 4.4) + limb("M30 30l3 7-1 8") + limb("M26 31l-1 14") + body(24, 26, 10.5, 6, 10) +
    limb("M18 29l2 6 4-2") + plateSide(23, 36, 5.5, true) + head("otter", 11, 21, 19),

  // Cable row: a raccoon pulling the handle to its belly
  cablerow:
    line("M7 38h15M40 30v15M44 30v15") + `<circle cx="42" cy="29" r="2"/>` + line("M27 30h13") +
    limb("M17 37l21 1") + body(15, 29, 6, 8) + limb("M18 26l5 4h4") + line("M27 26.5v7", 2.6) + head("raccoon", 15, 16, 20),

  // Deadlift: an ant lifting a huge barbell
  deadlift:
    floor() + limb("M21 35v9") + limb("M27 35v9") + body(24, 29, 6.5, 7) +
    limb("M18.5 26l-3 8") + limb("M29.5 26l3 8") + barbell(3, 45, 34, 15) + head("ant", 24, 15, 22),

  // Squats: a frog squatting, side on, the bar on its back
  squat:
    floor() + `<circle class="plate" cx="21" cy="12" r="6.6"/>` + hub(21, 12, 1.7) +
    `<path class="limb far" d="${taper([[15, 30, 8], [27, 35, 5.4], [22, 42.8, 3], [29.5, 44.4, 1.9]])}"/>` +
    ko(ellipse(21, 24, 11.5, 9, -40)) +
    ko(`<path d="M24.5 13.5C24.5 9 27 6 29 6c1.5-1.5 4-1.5 5.5.5 3 1 4.5 3.5 4.1 6.5-.4 4-4.6 6-8.6 5.8-3.5-.2-5.5-2.3-5.5-5.3z"/>`) +
    `<path class="limb" d="${taper([[17, 31, 10.5], [31, 33, 6.6], [27, 42.6, 3.6], [36, 44.2, 2.1]])}"/>` +
    `<path class="limb" d="${taper([[24.5, 17.5, 5.6], [28.6, 22.6, 3.9], [23.6, 13.2, 2.5]])}"/>` +
    dot(29.9, 8.5, 1.05) + dot(34.9, 8.9, 1),

  // Wall sit: an owl sitting against the wall
  wallsit:
    line("M5 3v42") + floor(45, 5) + limb("M13 33.5h13v10.5") + body(12.5, 27, 5.5, 8) + limb("M15 27l6 3") + head("owl", 13, 15, 20),

  // Leg press: a hippo pushing the platform
  legpress:
    line("M5 21l7 19h12M16 40v5") + `<rect class="plate" x="36" y="15" width="5" height="17" rx="1.5" transform="rotate(-25 38.5 23.5)"/>` +
    line("M38 9l7 20") + limb("M17 34l9-6 9-4") + body(13, 31, 6, 8.5, -25) + head("hippo", 10, 19, 20),

  // Lunges: a fox in a lunge, dumbbells in its paws
  lunge:
    floor() + ko(ellipse(12, 31, 7, 3.2, -35)) + limb("M24 33h9v11") + limb("M21 34l-7 9H7") + body(22, 27, 6, 7.5) +
    limb("M17 25l-2 8") + dumbbellUp(15, 36) + head("fox", 22, 14, 21),

  // Leg extension: a horse kicking the pad up
  legext:
    line("M9 34h18M9 34V18M12 34v11M25 34v11") + limb("M15 31h11l11-7") + `<circle class="plate" cx="39" cy="23" r="2.8"/>` +
    body(14, 24, 5.5, 8) + limb("M17 22l6 4") + head("horse", 14, 11, 19),

  // Leg curl: a cat lying down, curling its heel up
  legcurl:
    line("M5 30h29M8 30v15M31 30v15") + limb("M29 26q3-9 0-13", 3.8) + limb("M28 27h6l3-12") + `<circle class="plate" cx="38" cy="13" r="2.8"/>` +
    body(19, 25.5, 10.5, 4.5) + head("cat", 8, 21, 19),

  // Hip thrust: a pig pushing its hips up, plate on its hips
  hipthrust:
    floor() + `<rect class="plate" x="2" y="30" width="12" height="4" rx="1.2"/>` + line("M5 34v11M11 34v11") +
    limb("M29 22l7 3v19") + body(21, 25, 9.5, 5, -16) + plateSide(27, 16, 4.5) + head("pig", 8, 24, 17),

  // Calf raise: a flamingo up on its toes on a step
  calf:
    `<rect class="plate" x="17" y="40" width="16" height="5" rx="1.2"/>` + part("M26 28v10l-2 2M26 31l7 2-5 2") +
    body(27, 23, 8, 5.5) + part("M20 21c-4-3 2-7-2-11", 2.6) + ko(circle(17, 8, 4)) + part("M20.5 7.5l3 2-2 4") + dot(16, 7.5, 1.3) +
    arrowUp(42, 34, 20),

  // Biceps curl: a crab curling two dumbbells with its claws
  curl:
    limb("M15 31l-5 4M15 35l-4 6M33 31l5 4M33 35l4 6", 3.6) + limb("M14 25l-5-7") + limb("M34 25l5-7") +
    ko(`<path d="M11.5 14a4 4 0 1 1-5-2l2 3z"/>`) + ko(`<path d="M36.5 14a4 4 0 1 0 5-2l-2 3z"/>`) +
    dumbbellUp(8, 11) + dumbbellUp(40, 11) + head("crabbody", 24, 27, 28),

  // Triceps: a gorilla with a dumbbell behind its head, elbows up
  triceps:
    limb("M19 38v6") + limb("M29 38v6") + body(24, 31, 9, 8.5) + limb("M16.5 27l-4-12 8-8") + limb("M31.5 27l4-12-8-8") +
    dumbbell(24, 6) + head("gorilla", 24, 19, 20),

  // Lateral raise: a chick lifting its wings to the sides
  lateral:
    part("M20 38v5h-2.5M28 38v5h2.5") + limb("M15 25H5") + limb("M33 25h10") + dumbbellUp(4.5, 25) + dumbbellUp(43.5, 25) +
    ko(circle(24, 27, 11)) + part("M22.5 16.5q.5-4 4-3.5") + eyes(20.5, 27.5, 25) +
    `<path class="dot" d="M22.5 28.5l1.5-1.2 1.5 1.2-1.5 2z"/>` + cheeks(18, 30, 29),

  // Shrugs: a turtle shrugging into its shell, dumbbells in hand
  shrug:
    limb("M20 39v5") + limb("M28 39v5") + limb("M15.5 27l-2 10") + limb("M32.5 27l2 10") + dumbbell(13.5, 39) + dumbbell(34.5, 39) +
    ko(ellipse(24, 30, 10, 10.5)) + `<path class="dkl" d="M20 26h8l2.5 4.5-2.5 4.5h-8l-2.5-4.5zM20 26l-3-4.5M28 26l3-4.5M17.5 30.5H14M30.5 30.5H34"/>` +
    head("turtlehead", 24, 18.5, 18) + arrowUp(8, 22, 13) + arrowUp(40, 22, 13),

  // Plank: a crocodile holding a plank on its forearms
  plank:
    floor() + limb("M38 34l7 4", 4.4) + limb("M15 35v9h-5") + limb("M35 35l2 9") + body(25, 31.5, 14, 5, 5) + head("croc", 9.5, 27, 19, true),

  // Crunches: a hedgehog crunching up, hands behind its head
  crunch:
    floor() + `<path class="dk" d="${spikes(23, 36, 7, 10.5, 150, 330, 7)}z"/>` + limb("M28 39l6-9 6 13") + body(23, 37, 8.5, 6.5, -25) +
    limb("M17 32l-6-6") + head("hedgehog", 14, 26, 21),

  // Hanging leg raise: a sloth hanging from a branch, legs up
  legraise:
    line("M3 5h42") + line("M16 5l-2-3M19 5l1-3M29 5l-1-3M32 5l2-3", 1.6) + limb("M24 34h15") + limb("M24 37.5h14") +
    body(23, 30, 6.5, 8) + limb("M18 24L17 5") + limb("M28 24l1-19") + head("sloth", 23, 18, 20),

  // Back extension: a snake arching up on its coils
  backext:
    ko(ellipse(24, 40, 16, 5)) + ko(ellipse(24, 37, 11, 3.5)) + `<path class="part" d="M31 35c7-5 6-14-3-17" stroke-width="5"/>` +
    ko(ellipse(23, 13.5, 9, 7.5)) + eyes(19.5, 26.5, 12.5, 1.6) + part("M23 21v3.5l-1.8 1.8M23 24.5l1.8 1.8") + cheeks(17, 29, 16),

  // Running: a dog running
  run:
    ground("M2 18h6M1 25h5") + limb("M15 24q-6-3-6-9", 4) + limb("M18 30l-7 4-4-2") + farLimb("M20 31l1 11") +
    farLimb("M31 30l7 4") + limb("M29 31l-1 11") + body(24, 26, 9.5, 6, -10) + head("dog", 34, 16, 20),

  // Cycling: a bear on a bicycle
  bike:
    circle(11, 36, 8) + circle(37, 36, 8) + line("M11 36h12l8-13H17zM23 36L17 23M31 23l6 13M31 23l-1.5-5h4M14 22h6") +
    limb("M20 27l4 7-2 3") + body(20, 20, 6, 7.5, 15) + limb("M23 18l8 2") + head("bear", 23, 9, 18),

  // Rowing machine: a duck rowing a little boat
  rower:
    waves(44) + line("M17 29L5 41M31 29l12 12") + `<ellipse class="plate" cx="4.5" cy="41.5" rx="3" ry="1.6" transform="rotate(45 4.5 41.5)"/><ellipse class="plate" cx="43.5" cy="41.5" rx="3" ry="1.6" transform="rotate(-45 43.5 41.5)"/>` +
    body(24, 29, 7.5, 6.5) + `<path class="plate" d="M7 32h34q-2 9-17 9T7 32z"/>` + limb("M18.5 27l-2 3") + limb("M29.5 27l2 3") +
    head("duckhead", 24, 17, 20),

  // Swimming: a frog doing the breaststroke
  swim:
    waves(30) + limb("M15 30l-8-5-4 2") + limb("M33 30l8-5 4 2") + ko(ellipse(24, 33, 9, 5)) + head("frog", 24, 26, 21) +
    ground("M3 38q3-2 6 0t6 0M33 38q3-2 6 0t6 0"),

  // Stair climber: a goat climbing the stairs
  stairs:
    line("M3 45h10v-8h10v-8h10v-8h12") + farLimb("M22 20l2 9") + limb("M26 22l2.5 7") + farLimb("M31 18l4 3") + limb("M33 16l5 5") +
    body(27, 17, 8, 5.5, -20) + head("goat", 37, 8, 16),

  // Jump rope: a bunny skipping
  rope:
    `<ellipse class="gnd shadow" cx="24" cy="45" rx="8" ry="1.6"/>` + line("M13 33C4-3 44-3 35 33") + limb("M21 37v4") + limb("M27 37v4") +
    body(24, 31, 6.5, 7) + limb("M18.5 29l-5 4") + limb("M29.5 29l5 4") + head("bunny", 24, 16, 22),

  // Anything else: a panda lifting a dumbbell
  generic:
    limb("M20 38v6") + limb("M28 38v6") + body(24, 32, 8, 8) + limb("M17 29l-2 8") + limb("M31 29l6-8") + dumbbellUp(38, 18) +
    head("panda", 24, 17, 22),
};
