// Exercises: the list to pick from, their icons, and what a set holds.
//
// Three kinds of exercise:
//   strength  sets of reps × weight        { reps, kg }   (weight lifted = reps × kg)
//   cardio    time and distance            { min, km }    (distance travelled)
//   time      a hold, in seconds           { sec }
// Weights are saved in kg and distances in km; you see them in your units
// (app.js: Settings).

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

// The muscle group of any exercise; your own ones go by their icon
function groupOf(name) {
  const info = exerciseInfo(name);
  if (info.group) return info.group;
  const sameIcon = EXERCISE_LIST.filter((item) => item.icon === info.icon);
  return (sameIcon.find((item) => item.kind === info.kind) || sameIcon[0])?.group || "other";
}

// Colours an icon or its tile like its muscle group. The --group-… colours are
// set by app.js (Settings); without one ("other") it's the accent colour.
function paintGroup(node, groupId) {
  node.style.setProperty("--icon-color", `var(--group-${groupId}, var(--accent))`);
  return node;
}

function exerciseIcon(iconName) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "-2 -2 52 52"); // a little room for the border
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "exercise-icon");
  // Drawn twice: first the floor and the equipment, flat and grey; then the
  // animal on top with the white sticker border and shadow (filter #sticker
  // in index.html). CSS hides the animal in the first pass and the
  // equipment in the second.
  const art = EXERCISE_ICONS[iconName] || EXERCISE_ICONS.generic;
  svg.innerHTML = `<g class="kit">${art}</g><g class="animal" filter="url(#sticker)">${art}</g>`;
  return svg;
}

// ---------- Sets ----------

const KIND_FIELDS = {
  strength: [
    { key: "reps", type: "int", label: "reps" },
    { key: "kg", type: "weight" },
  ],
  cardio: [
    { key: "min", type: "decimal", label: "min" },
    { key: "km", type: "distance" },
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

// A new exercise starts with what you did last time (session.js:
// lastSetsFor), else with the defaults
function newExercise(name) {
  const info = exerciseInfo(name);
  const defaults = KIND_DEFAULTS[info.kind];
  const last = typeof lastSetsFor === "function" ? lastSetsFor(name, info.kind) : null;
  return {
    id: newId(),
    name,
    kind: info.kind,
    sets: last || Array.from({ length: defaults.count }, () => ({ ...defaults.set })),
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
// Weight lifted = reps × weight of each set; distance = all distances.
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
    // Only the reps that had a weight
    loadedReps: exercise.kind === "strength" ? sets.reduce((sum, set) => sum + (set.kg ? set.reps || 0 : 0), 0) : 0,
  };
}

function totals(exercises, onlyDone = false) {
  return exercises.reduce(
    (sum, exercise) => {
      const one = exerciseTotals(exercise, onlyDone);
      Object.keys(sum).forEach((key) => (sum[key] += one[key]));
      return sum;
    },
    { sets: 0, kg: 0, km: 0, min: 0, sec: 0, reps: 0, loadedReps: 0 },
  );
}

// Big totals: "12 450 kg" / "27 447 lb", "5.2 km"
function formatTotalWeight(kg) {
  const value = unit === "lb" ? kg * LB_PER_KG : kg;
  return `${Math.round(value).toLocaleString()} ${unit}`;
}

// What a weight is about as heavy as. Rough averages in kg, lightest first.
const WEIGHT_THINGS = [
  { size: 0.06, emoji: "🥚", one: "egg", many: "eggs" },
  { size: 0.085, emoji: "🥨", one: "pretzel", many: "pretzels" },
  { size: 0.12, emoji: "🍌", one: "banana", many: "bananas" },
  { size: 0.2, emoji: "🍎", one: "apple", many: "apples" },
  { size: 0.22, emoji: "🍔", one: "burger", many: "burgers" },
  { size: 0.25, emoji: "🥖", one: "baguette", many: "baguettes" },
  { size: 0.43, emoji: "⚽", one: "football", many: "footballs" },
  { size: 0.53, emoji: "🥇", one: "Olympic gold medal", many: "Olympic gold medals" },
  { size: 0.62, emoji: "🏀", one: "basketball", many: "basketballs" },
  { size: 0.8, emoji: "🦔", one: "hedgehog", many: "hedgehogs" },
  { size: 1, emoji: "🍍", one: "pineapple", many: "pineapples" },
  { size: 1.5, emoji: "💻", one: "laptop", many: "laptops" },
  { size: 2, emoji: "🐇", one: "rabbit", many: "rabbits" },
  { size: 2.5, emoji: "🧱", one: "brick", many: "bricks" },
  { size: 3, emoji: "🦩", one: "flamingo", many: "flamingos" },
  { size: 3.4, emoji: "👶", one: "newborn baby", many: "newborn babies" },
  { size: 3.6, emoji: "🎸", one: "electric guitar", many: "electric guitars" },
  { size: 4.5, emoji: "🐈", one: "cat", many: "cats" },
  { size: 5, emoji: "🎃", one: "pumpkin", many: "pumpkins" },
  { size: 5.5, emoji: "🦥", one: "sloth", many: "sloths" },
  { size: 6, emoji: "🎳", one: "bowling ball", many: "bowling balls" },
  { size: 6.175, emoji: "🏆", one: "World Cup trophy", many: "World Cup trophies" },
  { size: 7, emoji: "🦝", one: "raccoon", many: "raccoons" },
  { size: 8, emoji: "🦃", one: "turkey", many: "turkeys" },
  { size: 9, emoji: "🍉", one: "watermelon", many: "watermelons" },
  { size: 10, emoji: "🐨", one: "koala", many: "koalas" },
  { size: 11, emoji: "🦢", one: "swan", many: "swans" },
  { size: 12, emoji: "🐕", one: "corgi", many: "corgis" },
  { size: 14, emoji: "🚲", one: "bicycle", many: "bicycles" },
  { size: 15, emoji: "📺", one: "TV", many: "TVs" },
  { size: 17, emoji: "🍺", one: "crate of beer", many: "crates of beer" },
  { size: 20, emoji: "🧳", one: "packed suitcase", many: "packed suitcases" },
  { size: 22, emoji: "🛡️", one: "suit of armour", many: "suits of armour" },
  { size: 25, emoji: "🦫", one: "beaver", many: "beavers" },
  { size: 28, emoji: "🛶", one: "canoe", many: "canoes" },
  { size: 30, emoji: "🦮", one: "golden retriever", many: "golden retrievers" },
  { size: 32, emoji: "🐧", one: "emperor penguin", many: "emperor penguins" },
  { size: 38, emoji: "🧀", one: "wheel of Parmesan", many: "wheels of Parmesan" },
  { size: 45, emoji: "🐺", one: "wolf", many: "wolves" },
  { size: 50, emoji: "🛋️", one: "sofa", many: "sofas" },
  { size: 60, emoji: "🦘", one: "kangaroo", many: "kangaroos" },
  { size: 75, emoji: "🧍", one: "human", many: "humans" },
  { size: 80, emoji: "🐑", one: "sheep", many: "sheep" },
  { size: 100, emoji: "🐼", one: "giant panda", many: "giant pandas" },
  { size: 150, emoji: "🤼", one: "sumo wrestler", many: "sumo wrestlers" },
  { size: 160, emoji: "🦍", one: "gorilla", many: "gorillas" },
  { size: 190, emoji: "🦁", one: "lion", many: "lions" },
  { size: 200, emoji: "🏍️", one: "motorbike", many: "motorbikes" },
  { size: 220, emoji: "🐅", one: "tiger", many: "tigers" },
  { size: 250, emoji: "🛁", one: "full bathtub", many: "full bathtubs" },
  { size: 300, emoji: "🐻", one: "brown bear", many: "brown bears" },
  { size: 350, emoji: "🦓", one: "zebra", many: "zebras" },
  { size: 400, emoji: "🐊", one: "crocodile", many: "crocodiles" },
  { size: 450, emoji: "🎹", one: "grand piano", many: "grand pianos" },
  { size: 480, emoji: "🐻‍❄️", one: "polar bear", many: "polar bears" },
  { size: 500, emoji: "🐎", one: "horse", many: "horses" },
  { size: 550, emoji: "🐫", one: "camel", many: "camels" },
  { size: 700, emoji: "🐄", one: "cow", many: "cows" },
  { size: 800, emoji: "🦬", one: "bison", many: "bison" },
  { size: 900, emoji: "🦈", one: "great white shark", many: "great white sharks" },
  { size: 1100, emoji: "🦒", one: "giraffe", many: "giraffes" },
  { size: 1400, emoji: "🚗", one: "car", many: "cars" },
  { size: 1500, emoji: "🦛", one: "hippo", many: "hippos" },
  { size: 2300, emoji: "🦏", one: "rhino", many: "rhinos" },
  { size: 5000, emoji: "🐘", one: "elephant", many: "elephants" },
  { size: 6000, emoji: "🚜", one: "tractor", many: "tractors" },
  { size: 8000, emoji: "🦖", one: "T. rex", many: "T. rexes" },
  { size: 12000, emoji: "🚌", one: "city bus", many: "city buses" },
  { size: 15000, emoji: "🚒", one: "fire engine", many: "fire engines" },
  { size: 30000, emoji: "🐋", one: "humpback whale", many: "humpback whales" },
  { size: 42000, emoji: "✈️", one: "empty passenger jet", many: "empty passenger jets" },
  { size: 80000, emoji: "🚂", one: "locomotive", many: "locomotives" },
  { size: 140000, emoji: "🐳", one: "blue whale", many: "blue whales" },
  { size: 204000, emoji: "🗽", one: "Statue of Liberty", many: "Statues of Liberty" },
];

// What a distance is about as long as. In km, shortest first.
const DISTANCE_THINGS = [
  { size: 0.005, emoji: "🦒", one: "giraffe", many: "giraffes stacked up" },
  { size: 0.012, emoji: "🚌", one: "city bus", many: "city buses in a row" },
  { size: 0.0183, emoji: "🎳", one: "bowling lane", many: "bowling lanes" },
  { size: 0.0238, emoji: "🎾", one: "tennis court", many: "tennis courts" },
  { size: 0.025, emoji: "🐋", one: "blue whale", many: "blue whales in a row" },
  { size: 0.028, emoji: "🏀", one: "basketball court", many: "basketball courts" },
  { size: 0.05, emoji: "🏊", one: "length of an Olympic pool", many: "lengths of an Olympic pool" },
  { size: 0.056, emoji: "🍕", one: "Leaning Tower of Pisa", many: "Leaning Towers of Pisa" },
  { size: 0.07, emoji: "✈️", one: "jumbo jet", many: "jumbo jets in a row" },
  { size: 0.093, emoji: "🗽", one: "Statue of Liberty", many: "Statues of Liberty stacked up" },
  { size: 0.096, emoji: "🕰️", one: "Big Ben", many: "Big Bens stacked up" },
  { size: 0.1, emoji: "👟", one: "sprint over 100 m", many: "sprints over 100 m" },
  { size: 0.105, emoji: "⚽", one: "football pitch", many: "football pitches" },
  { size: 0.135, emoji: "🎡", one: "London Eye", many: "London Eyes stacked up" },
  { size: 0.139, emoji: "🐪", one: "Great Pyramid", many: "Great Pyramids stacked up" },
  { size: 0.157, emoji: "⛪", one: "Cologne Cathedral", many: "Cologne Cathedrals stacked up" },
  { size: 0.269, emoji: "🚢", one: "Titanic", many: "Titanics in a row" },
  { size: 0.33, emoji: "🗼", one: "Eiffel Tower", many: "Eiffel Towers stacked up" },
  { size: 0.368, emoji: "📡", one: "Berlin TV Tower", many: "Berlin TV Towers stacked up" },
  { size: 0.4, emoji: "🏟️", one: "lap of a running track", many: "laps of a running track" },
  { size: 0.443, emoji: "🏢", one: "Empire State Building", many: "Empire State Buildings stacked up" },
  { size: 0.634, emoji: "🍣", one: "Tokyo Skytree", many: "Tokyo Skytrees stacked up" },
  { size: 0.828, emoji: "🏙️", one: "Burj Khalifa", many: "Burj Khalifas stacked up" },
  { size: 0.979, emoji: "💧", one: "Angel Falls", many: "times down Angel Falls" },
  { size: 1.83, emoji: "🌁", one: "Brooklyn Bridge", many: "Brooklyn Bridges" },
  { size: 1.91, emoji: "🥐", one: "walk down the Champs-Élysées", many: "walks down the Champs-Élysées" },
  { size: 2.74, emoji: "🌉", one: "Golden Gate Bridge", many: "Golden Gate Bridges" },
  { size: 3.337, emoji: "🏎️", one: "lap of the Monaco Grand Prix", many: "laps of the Monaco Grand Prix" },
  { size: 4, emoji: "🌳", one: "length of Central Park", many: "lengths of Central Park" },
  { size: 4.81, emoji: "⛰️", one: "Mont Blanc", many: "Mont Blancs stacked up" },
  { size: 5.895, emoji: "🦓", one: "Kilimanjaro", many: "Kilimanjaros stacked up" },
  { size: 6.8, emoji: "🎰", one: "Las Vegas Strip", many: "Las Vegas Strips" },
  { size: 8.85, emoji: "🏔️", one: "Mount Everest", many: "Mount Everests stacked up" },
  { size: 10.9, emoji: "🤿", one: "dive down the Mariana Trench", many: "dives down the Mariana Trench" },
  { size: 20.8, emoji: "🏁", one: "lap of the Nürburgring", many: "laps of the Nürburgring" },
  { size: 21.6, emoji: "🌃", one: "length of Manhattan", many: "lengths of Manhattan" },
  { size: 33, emoji: "🌊", one: "English Channel crossing", many: "English Channel crossings" },
  { size: 42.195, emoji: "🏅", one: "marathon", many: "marathons" },
  { size: 82, emoji: "⚓", one: "Panama Canal", many: "Panama Canals" },
  { size: 100, emoji: "🚀", one: "trip to space", many: "trips to space" },
  { size: 170, emoji: "🚴", one: "Tour de France stage", many: "Tour de France stages" },
  { size: 408, emoji: "🛰️", one: "trip to the space station", many: "trips to the space station" },
];

// 900 kg → { emoji: "🧍", text: "12 humans" }; null when there's nothing.
// Only things that fit well (1 to 25 of them, at most 10% off). The seed (an
// exercise's name, a workout's id) varies which one, but the same total
// always gives the same.
function compareTo(things, total, seed = "") {
  if (!(total > 0)) return null;
  const options = things.map((thing) => {
    const count = Math.max(1, Math.round(total / thing.size));
    return { thing, count, off: Math.abs((count * thing.size) / total - 1) };
  });
  const good = options.filter(({ count, off }) => count <= 25 && off <= 0.1);
  const pick = [...`${seed}${Math.round(total * 10) / 10}`].reduce((sum, char) => (sum * 31 + char.codePointAt(0)) >>> 0, 7);
  // Nothing fits: as few as possible when it's huge, else the closest
  const last = options.at(-1);
  const { thing, count } = good.length ? good[pick % good.length] : last.count > 25 ? last : options.reduce((a, b) => (b.off < a.off ? b : a));
  const number = count.toLocaleString();
  const what = count === 1 ? thing.one : thing.many;
  return { emoji: thing.emoji, number, what, text: `${number} ${what}` };
}

// "About 5 corgis per rep" with the 5 in bold
const likeText = (className, before, like, after = "") =>
  el("span", { className }, `${before} `, el("b", { textContent: like.number }), ` ${like.what}${after}`);

// done: from exerciseTotals or totals → what one rep, all the weight and all
// the distance are like: [{ kind: "rep" | "weight" | "distance", amount, emoji, text }].
// One rep = the average, when the sets had different weights.
function comparisons(done, seed) {
  const perRep = done.loadedReps ? done.kg / done.loadedReps : 0;
  const rep = `${formatWeight(perRep)} ${unit}`;
  return [
    // With a single rep it's the same as the total
    done.loadedReps > 1 && { kind: "rep", amount: rep, ...compareTo(WEIGHT_THINGS, perRep, `${seed} rep`) },
    { kind: "weight", amount: formatTotalWeight(done.kg), ...compareTo(WEIGHT_THINGS, done.kg, seed) },
    { kind: "distance", amount: formatTotalDistance(done.km), ...compareTo(DISTANCE_THINGS, done.km, seed) },
  ].filter((like) => like && like.text);
}

// Small lines: "🧍 1 human per rep", "🦁 9 lions in total"; null when there's nothing to compare
function likeLine(done, seed) {
  const likes = comparisons(done, seed);
  if (!likes.length) return null;
  return el(
    "span",
    { className: "like-line muted small" },
    ...likes.map((like) =>
      el("span", { className: "like" }, el("span", { ariaHidden: "true", textContent: like.emoji }), likeText("", "About", like, { rep: " per rep", weight: " in total", distance: "" }[like.kind])),
    ),
  );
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
  more: "M5 12h.01M12 12h.01M19 12h.01",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
};

const icon = (path) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<path d="${path}" />`;
  return svg;
};

// The icon in its rounded tile
// size: nothing = big (exercise cards), true = small (lists), "mini" (rows of icons)
const exerciseBadge = (name, size = false) =>
  paintGroup(
    el(
      "span",
      { className: "exercise-badge" + (size === true ? " small" : size ? ` ${size}` : "") },
      exerciseIcon(exerciseInfo(name).icon),
    ),
    groupOf(name),
  );

// The animals of a workout side by side, each only once (at most 5)
const crew = (exercises) => {
  const seen = new Set();
  return exercises
    .filter((exercise) => {
      const name = exerciseInfo(exercise.name).icon;
      return !seen.has(name) && seen.add(name);
    })
    .slice(0, 5)
    .map((exercise) => exerciseBadge(exercise.name));
};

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
      const columns = `26px repeat(${fields.length}, minmax(0, 1fr))${session ? " 48px" : ""} 32px`;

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
              // Tapping in selects what's there, so typing replaces it
              onfocus: () => setTimeout(() => {
                if (document.activeElement === input) input.setSelectionRange(0, input.value.length);
              }),
              oninput: () => {
                const value = parseField(field, input.value);
                input.classList.toggle("invalid", value === undefined);
                if (value !== undefined) {
                  set[field.key] = value;
                  renderLifted();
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
                    markAllDone();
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

      const card = el("div", { className: "card exercise-card" });
      // Exercise done: its weight or distance added up, and what that's like
      const lifted = el("div", { className: "lifted", role: "status" });
      const renderLifted = () => {
        const done = exerciseTotals(exercise, true);
        const likes = session && done.sets === exercise.sets.length ? comparisons(done, exercise.name) : [];
        const mixed = new Set(exercise.sets.filter((set) => set.kg && set.reps).map((set) => set.kg)).size > 1;
        const title = { rep: (like) => `${like.amount} per rep${mixed ? " on average" : ""}`, weight: (like) => `${like.amount} in total`, distance: (like) => `You covered ${like.amount}` };
        lifted.replaceChildren(
          ...likes.map((like) =>
            el(
              "div",
              { className: "lifted-row" },
              el("span", { className: "lifted-emoji", ariaHidden: "true", textContent: like.emoji }),
              el(
                "span",
                { className: "lifted-text" },
                el("strong", { textContent: title[like.kind](like) }),
                likeText("muted small", "That's about", like),
              ),
            ),
          ),
        );
      };
      // Every set ticked off: the whole card lights up
      const markAllDone = () => {
        const allDone = session && exercise.sets.length > 0 && exercise.sets.every((set) => set.done);
        if (allDone && !card.classList.contains("all-done") && card.isConnected && !reduceMotion()) {
          card.animate([{ transform: "scale(1)" }, { transform: "scale(1.025)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
        }
        card.classList.toggle("all-done", allDone);
        renderLifted();
      };
      const move = (to) => moveExercise(container, exercises, exerciseIndex, to, redraw);
      const remove = () => {
        if (session && exercise.sets.some((set) => set.done) && !confirm(`Remove ${exercise.name} and its done sets?`)) return;
        animateRemoval(card).then(() => {
          exercises.splice(exerciseIndex, 1);
          redraw();
        });
      };
      const grip = el("button", { type: "button", className: "icon-button drag-handle", ariaLabel: `Move ${exercise.name} (drag)` }, icon(ICONS.grip));
      grip.addEventListener("pointerdown", (event) => startDrag(event, card, container, exercises, exerciseIndex, redraw));

      card.append(
        // The animal, big and faint, peeking in from the bottom right
        paintGroup(el("div", { className: "exercise-art", ariaHidden: "true" }, exerciseIcon(exerciseInfo(exercise.name).icon)), groupOf(exercise.name)),
        el(
          "div",
          { className: "exercise-head" },
          grip,
          exerciseBadge(exercise.name, "round"),
          el("span", { className: "exercise-name", textContent: exercise.name }),
          cardMenu(exercise.name, [
            { label: "Move up", path: ICONS.up, disabled: exerciseIndex === 0, run: () => move(exerciseIndex - 1) },
            { label: "Move down", path: ICONS.down, disabled: exerciseIndex === exercises.length - 1, run: () => move(exerciseIndex + 1) },
            { label: "Remove", path: ICONS.trash, danger: true, run: remove },
          ]),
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
        lifted,
      );
      markAllDone();
      return card;
    }),
  );
}

// ---------- Card menu, removing and reordering ----------

const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let closeOpenMenu = null;

// A "⋯" button with a small menu of actions
function cardMenu(name, items) {
  const wrap = el("div", { className: "card-menu-wrap" });
  const button = el("button", { type: "button", className: "icon-button more-button", ariaLabel: `More for ${name}`, ariaHasPopup: "menu", ariaExpanded: "false" }, icon(ICONS.more));
  const menu = el(
    "div",
    { className: "card-menu", role: "menu", hidden: true },
    ...items.map((item) =>
      el(
        "button",
        {
          type: "button",
          role: "menuitem",
          className: item.danger ? "danger" : "",
          disabled: Boolean(item.disabled),
          onclick: () => {
            close();
            item.run();
          },
        },
        icon(item.path),
        el("span", { textContent: item.label }),
      ),
    ),
  );
  const onOutside = (event) => {
    if (!wrap.contains(event.target)) close();
  };
  const onKey = (event) => {
    if (event.key === "Escape") {
      event.preventDefault(); // don't close the sheet too
      close();
      button.focus();
    }
  };
  function close() {
    menu.hidden = true;
    button.ariaExpanded = "false";
    wrap.closest(".card")?.classList.remove("menu-open");
    document.removeEventListener("pointerdown", onOutside, true);
    document.removeEventListener("keydown", onKey, true);
    if (closeOpenMenu === close) closeOpenMenu = null;
  }
  button.onclick = () => {
    if (!menu.hidden) return close();
    closeOpenMenu?.();
    menu.hidden = false;
    button.ariaExpanded = "true";
    wrap.closest(".card")?.classList.add("menu-open");
    closeOpenMenu = close;
    document.addEventListener("pointerdown", onOutside, true);
    document.addEventListener("keydown", onKey, true);
    menu.querySelector("button:not(:disabled)")?.focus();
  };
  wrap.append(button, menu);
  return wrap;
}

// Slide the card out, then close the gap
function animateRemoval(card) {
  if (reduceMotion() || !card.animate) return Promise.resolve();
  const style = getComputedStyle(card);
  const height = `${card.offsetHeight}px`;
  card.style.overflow = "hidden";
  card.style.pointerEvents = "none";
  return card
    .animate(
      [
        { opacity: 1, transform: "none", height, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, marginBottom: style.marginBottom },
        { opacity: 0, transform: "translateX(-40px) scale(0.94)", height, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, marginBottom: style.marginBottom, offset: 0.55 },
        { opacity: 0, transform: "translateX(-40px) scale(0.94)", height: "0px", paddingTop: "0px", paddingBottom: "0px", marginBottom: "0px", borderWidth: "0px" },
      ],
      { duration: 420, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" },
    )
    .finished.catch(() => {});
}

// Where each card is now, so the next render can slide them into place
function cardTops(container) {
  return [...container.children].map((card) => card.getBoundingClientRect().top);
}

// Redraw, then let the cards glide from where they were (FLIP). The card
// that moved (movedTo) lifts up and glows, so you can follow it.
function redrawSliding(container, oldTops, order, redraw, movedTo = -1) {
  redraw();
  const cards = [...container.children];
  const moved = cards[movedTo];
  if (reduceMotion()) return;
  order.forEach((oldIndex, newIndex) => {
    const card = cards[newIndex];
    const from = oldTops[oldIndex];
    if (!card || from === undefined) return;
    const shift = from - card.getBoundingClientRect().top;
    if (Math.abs(shift) < 1) return;
    if (card === moved) {
      card.animate(
        [
          { transform: `translateY(${shift}px) scale(1)`, zIndex: 5 },
          { transform: `translateY(${shift * 0.5}px) scale(1.04)`, zIndex: 5, offset: 0.5 },
          { transform: "translateY(0) scale(1)", zIndex: 5 },
        ],
        { duration: 650, easing: "cubic-bezier(.45,0,.2,1)" },
      );
    } else {
      card.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.45,0,.2,1)" });
    }
  });
  if (moved) {
    moved.classList.add("just-moved");
    setTimeout(() => moved.classList.remove("just-moved"), 1100);
    setTimeout(() => moved.scrollIntoView({ block: "nearest", behavior: "smooth" }), 650);
  }
}

function moveExercise(container, exercises, from, to, redraw) {
  if (to < 0 || to >= exercises.length || to === from) return;
  const oldTops = cardTops(container);
  const order = exercises.map((_, i) => i);
  const [moved] = exercises.splice(from, 1);
  exercises.splice(to, 0, moved);
  const [movedIndex] = order.splice(from, 1);
  order.splice(to, 0, movedIndex);
  redrawSliding(container, oldTops, order, redraw, to);
}

// Drag a card by its handle; the others make room
function startDrag(event, card, container, exercises, from, redraw) {
  if (event.button !== undefined && event.button !== 0) return;
  event.preventDefault();
  const handle = event.currentTarget;
  try {
    handle.setPointerCapture(event.pointerId);
  } catch {
    // no capture: the drag still follows moves over the handle
  }
  const scroller = card.closest("dialog") || document.scrollingElement;
  const cards = [...container.children];
  const rects = cards.map((c) => c.getBoundingClientRect());
  const gap = cards.length > 1 ? rects[1].top - rects[0].bottom : 12;
  const step = rects[from].height + gap;
  const startY = event.clientY;
  const startScroll = scroller.scrollTop;
  let to = from;
  let lastY = startY;
  let frame = 0;

  card.classList.add("dragging");
  cards.forEach((c) => c !== card && (c.style.transition = "transform .2s"));

  const update = () => {
    const dy = lastY - startY + (scroller.scrollTop - startScroll);
    card.style.transform = `translateY(${dy}px) scale(1.02)`;
    const middle = rects[from].top + rects[from].height / 2 + dy;
    to = from;
    rects.forEach((r, i) => {
      const center = r.top + r.height / 2;
      if (i > from && middle > center) to = Math.max(to, i);
      if (i < from && middle < center) to = Math.min(to, i);
    });
    cards.forEach((c, i) => {
      if (c === card) return;
      const shift = i > from && i <= to ? -step : i < from && i >= to ? step : 0;
      c.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  };
  // Scroll the sheet when dragging near its top or bottom edge
  const autoScroll = () => {
    const box = scroller === document.scrollingElement ? { top: 0, bottom: innerHeight } : scroller.getBoundingClientRect();
    const edge = 60;
    const speed = lastY < box.top + edge ? -8 : lastY > box.bottom - edge ? 8 : 0;
    if (speed) {
      scroller.scrollTop += speed;
      update();
    }
    frame = requestAnimationFrame(autoScroll);
  };
  frame = requestAnimationFrame(autoScroll);

  const onMove = (e) => {
    lastY = e.clientY;
    update();
  };
  const onUp = () => {
    cancelAnimationFrame(frame);
    handle.removeEventListener("pointermove", onMove);
    handle.removeEventListener("pointerup", onUp);
    handle.removeEventListener("pointercancel", onUp);
    // Where everything is drawn right now, so the drop settles smoothly
    const shown = cards.map((c) => c.getBoundingClientRect().top);
    cards.forEach((c) => {
      c.style.transition = "";
      c.style.transform = "";
    });
    card.classList.remove("dragging");
    if (to === from) return;
    const order = exercises.map((_, i) => i);
    const [moved] = exercises.splice(from, 1);
    exercises.splice(to, 0, moved);
    const [movedIndex] = order.splice(from, 1);
    order.splice(to, 0, movedIndex);
    redrawSliding(container, shown, order, redraw, to);
  };
  handle.addEventListener("pointermove", onMove);
  handle.addEventListener("pointerup", onUp);
  handle.addEventListener("pointercancel", onUp);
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
        paintGroup(el("span", { className: "exercise-badge large" }, exerciseIcon(item.icon)), item.id),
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
