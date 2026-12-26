// Exercises: the list to pick from, their icons, and what a set holds.
//
// Three kinds of exercise:
//   strength  sets of weight × reps        { kg, reps }   (weight lifted = kg × reps)
//   cardio    distance and time            { km, min }    (distance travelled)
//   time      a hold, in seconds           { sec }
// Weights are saved in kg and distances in km; you see them in your units
// (app.js: Settings).

// ---------- Icons ----------
// One design language: 32 × 32, 2px round lines, a stick figure with a solid
// round head, equipment drawn as simply as possible (side view: a barbell is
// its round plate; front view: a bar with thick plates).

const head = (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="currentColor" stroke="none"/>`;
const plate = (x, y, r = 3.2) =>
  `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="0.9" fill="currentColor" stroke="none"/>`;
const thick = (d) => `<path d="${d}" stroke-width="3.2"/>`;
// Dumbbell lying across: bar and two short plates
const dumbbell = (x, y) => `<path d="M${x - 2.5} ${y}h5"/>` + thick(`M${x - 2.5} ${y - 2}v4M${x + 2.5} ${y - 2}v4`);
// Dumbbell held upright
const dumbbellUp = (x, y) => `<path d="M${x} ${y - 2.5}v5"/>` + thick(`M${x - 2} ${y - 2.5}h4M${x - 2} ${y + 2.5}h4`);

const EXERCISE_ICONS = {
  // Lying on a bench, pressing the bar up
  bench: `<path d="M5 23h22M8 23v5M24 23v5"/>${head(7, 19.6)}<path d="M10 20.5h9l4-5 2 7.5M13 20.5V11"/>${plate(13, 8)}`,

  // Incline bench
  incline: `<path d="M14 23h10M7 12l7 11M16 23v5M22 23v5"/>${head(7.5, 9)}<path d="M9.5 12l4.5 8h6l2 7M11 14l5-6"/>${plate(17.5, 6)}`,

  // Standing, bar over the head
  overhead: `${head(16, 9)}<path d="M16 12v8M16 20l-3.5 7M16 20l3.5 7M13 13l-2.5-3-1-5M19 13l2.5-3 1-5M13 13h6M5 5h22"/>${thick("M7 2.5v5M25 2.5v5")}`,

  // Standing, dumbbells over the head
  shoulder: `${head(16, 9)}<path d="M16 12v8M16 20l-3.5 7M16 20l3.5 7M13 13l-3-3v-4M19 13l3-3v-4M13 13h6"/>${dumbbell(10, 4.5)}${dumbbell(22, 4.5)}`,

  // Butterfly / fly: arms out, forearms up against the pads
  fly: `${head(16, 7.5)}<path d="M16 10.5v9M11 19.5h10M13 19.5v8M19 19.5v8M16 12.5H9V6M16 12.5h7V6"/>${thick("M6.5 5v8M25.5 5v8")}`,

  // Push-up
  pushup: `<path d="M3 28h26M21 13.5L4 25.5M21 13.5l1.5 7-1.5 7M19 27.5h4"/>${head(24.5, 11)}`,

  // Dips between two bars
  dips: `<path d="M4 15h6M22 15h6M7 15v13M25 15v13"/>${head(16, 7)}<path d="M16 10v9M13 11.5h6M13 11.5l-3.5 3.5M19 11.5l3.5 3.5M16 19l-2.5 6.5M16 19l2.5 6.5"/>`,

  // Pull-up: hanging from the bar
  pullup: `<path d="M4 4h24M10 4l3 8M22 4l-3 8M13 12h6M16 12v9M16 21l-2.5 6.5M16 21l2.5 6.5"/>${head(16, 9)}`,

  // Lat pulldown: seated, bar pulled down from the cable
  pulldown: `<path d="M16 1.5V6M7 6h18M9 6l4 7M23 6l-4 7M13 13h6M16 13v8M10 21h12M12.5 21v7M19.5 21v7"/>${head(16, 10)}`,

  // Bent-over row
  row: `<path d="M20 14l-1.5 6.5 2.5 7M20 14L9 11.5M10.5 12.5l4 3.5-2.5 4"/>${head(6.6, 11)}${plate(12.5, 22.5)}`,

  // Seated cable row
  cablerow: `<path d="M7 24h8M11 23V13M11 23h14M26 18v8M11 15l-3 3.5 6-1M14 17.5h12"/>${head(11, 10)}<circle cx="27.5" cy="17.5" r="1.5"/>`,

  // Deadlift: bar on the floor
  deadlift: `<path d="M3 28h26M21 13l-4 7 2 7.5M21 13L13 9.5M14 10.5l-1 12"/>${head(10.6, 8.4)}${plate(13, 24.5, 3.5)}`,

  // Squat: bar on the back, knees bent
  squat: `<path d="M12 11l8 7M20 18l-8 1.5 2 7.5M5 28h22"/>${head(9, 8)}${plate(16.5, 9, 3)}`,

  // Wall sit
  wallsit: `<path d="M6 3v25M9.5 10.5V19H18v9M3 28h26"/>${head(9.5, 7)}`,

  // Leg press: lying back, pushing the platform
  legpress: `<path d="M5 10l4 13h6M9 12l3 10 6-6 5 2"/>${thick("M23 10l4 11")}${head(8, 8.5)}`,

  // Lunge
  lunge: `<path d="M15 8.5V17M15 17h7v10M15 17l-5 9.5H4M3 28h26M15 10.5l-1 6.5"/>${head(15, 5.5)}`,

  // Leg extension: seated, lower leg kicked forward
  legext: `<path d="M8 19h13M9 19v8M19 19v8M8 19V8M10 8.5V17.5H20l7.5-5"/>${head(10, 5.5)}<circle cx="27.5" cy="12.5" r="1.8"/>`,

  // Leg curl: lying face down, heel to the glutes
  legcurl: `<path d="M4 21h20M6 21v6M22 21v6M8 18h15l3-8"/>${head(5, 16)}<circle cx="26.5" cy="8.5" r="1.8"/>`,

  // Hip thrust: shoulders on a bench, hips up
  hipthrust: `<path d="M3 19h7M5 19v9M3 28h26M9 16.5l9-2.5 6 3v11"/>${head(5.5, 15)}${plate(18, 10, 2.8)}`,

  // Calf raise: on the toes, up
  calf: `<path d="M12 24h9v4h-9z"/>${head(15, 4.5)}<path d="M15 7.5v9M15 16.5l1 7M15 9l-2 6.5M25 19v-9M22.5 12.5L25 10l2.5 2.5"/>`,

  // Biceps curl: dumbbell curled up
  curl: `${head(13, 4.5)}<path d="M13 7.5V18M13 18l-2 9.5M13 18l2 9.5M14 9.5V16l6-4.5"/>${dumbbellUp(21, 10)}`,

  // Triceps pushdown at the cable
  triceps: `${head(11, 4.5)}<path d="M11 7.5V18M11 18l-2 9.5M11 18l2 9.5M12 9.5V15l6 5M22 3l-4 17M16.5 21h4"/><circle cx="22.5" cy="2.5" r="1.5"/>`,

  // Lateral raise: arms out to the sides
  lateral: `${head(16, 6.5)}<path d="M16 9.5V19M16 19l-3 8.5M16 19l3 8.5M16 11.5H6M16 11.5h10"/>${thick("M5 9v5M27 9v5")}`,

  // Shrugs: shoulders up
  shrug: `${head(16, 9)}<path d="M10.5 13l5.5-1.5 5.5 1.5M16 11.5V20M16 20l-2.5 7.5M16 20l2.5 7.5M10.5 13v7M21.5 13v7M8 9V3M6 5l2-2 2 2M24 9V3M22 5l2-2 2 2"/>${thick("M8.5 21h4M19.5 21h4")}`,

  // Plank on the forearms
  plank: `<path d="M3 28h26M9 20.5L27 26.5M9 20.5v6h-4"/>${head(6.5, 18.5)}`,

  // Crunch: lying, knees up, upper body curled
  crunch: `<path d="M3 28h26M15 26l5.5-7 5.5 7M15 26c-4 0-6-3-6-7"/>${head(9.5, 14.8)}`,

  // Hanging leg raise: legs up to an L
  legraise: `<path d="M6 3h20M18 3l-2 9M16 12v8h11"/>${head(12.8, 10.5)}`,

  // Back extension on the roman chair
  backext: `<path d="M6 28h18M18 28l-2-9"/>${thick("M13 16l6 3.5")}${head(7, 9)}<path d="M9 11l18 12"/>`,

  // Running
  run: `${head(19, 5)}<path d="M18 8l-3.5 8M14.5 16L10 20l-4-1M14.5 16l5 4-1 7M17 10l3.5 3 3.5-2M17 10l-4.5 2-3-3M3 11h4M2 15h4"/>`,

  // Bicycle
  bike: `<circle cx="7.5" cy="21" r="5"/><circle cx="24.5" cy="21" r="5"/><path d="M7.5 21h8l5-9h-9zM15.5 21L11.5 12M20.5 12l4 9M20.5 12l-1-3h3M10 10h4"/>`,

  // Rowing machine
  rower: `<path d="M3 26h26M27 18v8M11.5 24L8 14.5M11.5 24l6-6 7 3.5M9 16.5l6 1h12"/>${head(7, 11.5)}`,

  // Swimming
  swim: `<path d="M3 25c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 7 0 4.5 2 5 1M9 19h17M12 18c2-7 8-8 11-4"/>${head(7, 18.5)}`,

  // Stair climber
  stairs: `<path d="M3 28h6v-6h6v-6h6v-6h8M13.5 8.5V14.5M13.5 14.5l4 1.5M13.5 14.5l-2 7.5M13.5 10l-3 3"/>${head(13.5, 5.5)}`,

  // Jump rope
  rope: `${head(16, 7)}<path d="M16 10v9M16 19l-2 8M16 19l2 8M16 12l-5 4M16 12l5 4M11 16C3 3 29 3 21 16"/>`,

  // Anything else: a dumbbell
  generic: `<path d="M10 16h12"/>${thick("M8 11v10M24 11v10M5 13.5v5M27 13.5v5")}`,
};

// ---------- The list to pick from ----------
// [name, icon, kind]

const EXERCISE_LIST = [
  ["Arnold press", "shoulder"],
  ["Back extension", "backext"],
  ["Barbell row", "row"],
  ["Bench press", "bench"],
  ["Biceps curl", "curl"],
  ["Bulgarian split squat", "lunge"],
  ["Butterfly", "fly"],
  ["Cable crossover", "fly"],
  ["Cable row", "cablerow"],
  ["Calf raise", "calf"],
  ["Chest press", "bench"],
  ["Chin-ups", "pullup"],
  ["Crunches", "crunch"],
  ["Cycling", "bike", "cardio"],
  ["Dead hang", "pullup", "time"],
  ["Deadlift", "deadlift"],
  ["Dips", "dips"],
  ["Dumbbell fly", "fly"],
  ["Dumbbell press", "bench"],
  ["Dumbbell row", "row"],
  ["Elliptical", "run", "cardio"],
  ["Face pull", "cablerow"],
  ["Front raise", "lateral"],
  ["Front squat", "squat"],
  ["Goblet squat", "squat"],
  ["Hammer curl", "curl"],
  ["Hanging leg raise", "legraise"],
  ["Hip thrust", "hipthrust"],
  ["Incline bench press", "incline"],
  ["Incline dumbbell press", "incline"],
  ["Jump rope", "rope", "time"],
  ["Lat pulldown", "pulldown"],
  ["Lateral raise", "lateral"],
  ["Leg curl", "legcurl"],
  ["Leg extension", "legext"],
  ["Leg press", "legpress"],
  ["Lunges", "lunge"],
  ["Overhead press", "overhead"],
  ["Overhead triceps extension", "triceps"],
  ["Plank", "plank", "time"],
  ["Preacher curl", "curl"],
  ["Pull-ups", "pullup"],
  ["Push-ups", "pushup"],
  ["Rear delt fly", "fly"],
  ["Romanian deadlift", "deadlift"],
  ["Rowing machine", "rower", "cardio"],
  ["Rows", "row"],
  ["Running", "run", "cardio"],
  ["Russian twist", "crunch"],
  ["Shoulder press", "shoulder"],
  ["Shrugs", "shrug"],
  ["Skull crushers", "triceps"],
  ["Squat", "squat"],
  ["Stair climber", "stairs", "cardio"],
  ["Stationary bike", "bike", "cardio"],
  ["Swimming", "swim", "cardio"],
  ["T-bar row", "row"],
  ["Treadmill", "run", "cardio"],
  ["Triceps pushdown", "triceps"],
  ["Walking", "run", "cardio"],
  ["Wall sit", "wallsit", "time"],
].map(([name, icon, kind = "strength"]) => ({ name, icon, kind }));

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

let onExercisePicked = null;

function openExercisePicker(onPick) {
  onExercisePicked = onPick;
  $("exerciseSearch").value = "";
  renderPicker();
  $("exerciseDialog").showModal();
  $("exercisePicker").scrollTop = 0;
  // Phones: no keyboard popping up over the list unless you tap the search
  if (matchMedia("(pointer: fine)").matches) $("exerciseSearch").focus();
}

$("exerciseSearch").addEventListener("input", renderPicker);

// Enter: the first match (or the new name)
$("exerciseSearch").addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  $("exercisePicker").querySelector("button")?.click();
});

function renderPicker() {
  const query = $("exerciseSearch").value.trim();
  const lower = query.toLowerCase();
  const matches = EXERCISE_LIST.filter((exercise) => exercise.name.toLowerCase().includes(lower));
  const exact = EXERCISE_BY_NAME.has(lower);

  const kindLabel = { strength: "", cardio: "Distance & time", time: "Time" };
  const option = (name, isNew = false) =>
    el(
      "button",
      { type: "button", className: "picker-option" + (isNew ? " picker-new" : ""), onclick: () => pickExercise(name) },
      exerciseBadge(name, true),
      el("span", { className: "picker-name", textContent: isNew ? `Add “${name}”` : name }),
      el("span", { className: "muted small", textContent: kindLabel[exerciseInfo(name).kind] }),
    );

  $("exercisePicker").replaceChildren(
    ...(query && !exact ? [option(query.slice(0, 60), true)] : []),
    ...matches.map((exercise) => option(exercise.name)),
  );
}

function pickExercise(name) {
  $("exerciseDialog").close();
  onExercisePicked?.(newExercise(name));
}
