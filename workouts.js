// Workouts: your workout plans. Each has exercises (Butterfly, Rows, ...),
// each exercise has sets (3 to start with), each set a weight.
// Saved in jim.workouts (supabase/schema.sql); weights always in kilograms,
// shown in your unit (app.js: formatWeight / parseWeight).

const DEFAULT_SETS = 3;

// The exercise list to pick from (you can also type your own)
const EXERCISES = [
  "Arnold press",
  "Back extension",
  "Barbell row",
  "Bench press",
  "Biceps curl",
  "Bulgarian split squat",
  "Butterfly",
  "Cable crossover",
  "Cable row",
  "Calf raise",
  "Chest press",
  "Chin-ups",
  "Crunches",
  "Deadlift",
  "Dips",
  "Dumbbell fly",
  "Dumbbell press",
  "Dumbbell row",
  "Face pull",
  "Front raise",
  "Front squat",
  "Goblet squat",
  "Hammer curl",
  "Hanging leg raise",
  "Hip thrust",
  "Incline bench press",
  "Incline dumbbell press",
  "Lat pulldown",
  "Lateral raise",
  "Leg curl",
  "Leg extension",
  "Leg press",
  "Lunges",
  "Overhead press",
  "Overhead triceps extension",
  "Plank",
  "Preacher curl",
  "Pull-ups",
  "Push-ups",
  "Rear delt fly",
  "Romanian deadlift",
  "Rows",
  "Russian twist",
  "Shoulder press",
  "Shrugs",
  "Skull crushers",
  "Squat",
  "T-bar row",
  "Triceps pushdown",
];

// Plans to start from: a copy becomes your own workout
const TEMPLATES = [
  { name: "Push day", exercises: ["Bench press", "Overhead press", "Butterfly", "Lateral raise", "Triceps pushdown"] },
  { name: "Pull day", exercises: ["Pull-ups", "Barbell row", "Lat pulldown", "Face pull", "Biceps curl"] },
  { name: "Leg day", exercises: ["Squat", "Romanian deadlift", "Leg press", "Leg curl", "Calf raise"] },
  { name: "Full body", exercises: ["Squat", "Bench press", "Rows", "Overhead press", "Plank"] },
  { name: "Upper body", exercises: ["Incline dumbbell press", "Pull-ups", "Shoulder press", "Cable row", "Hammer curl", "Dips"] },
];

let workouts = []; // [{ id, name, exercises, created_at, updated_at }], newest change first
let workoutsState = "idle"; // "loading" | "ready" | "notSetUp" | "error"

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
const newSets = (kg = null, count = DEFAULT_SETS) => Array.from({ length: count }, () => ({ kg }));

// Small helper: el("div", { className: "x" }, child, "text")
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((child) => child != null && child !== false));
  return node;
}

const icon = (path) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<path d="${path}" />`;
  return svg;
};
const ICONS = {
  close: "M6 6l12 12M18 6 6 18",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  chevron: "M9 6l6 6-6 6",
};

// ---------- Loading ----------

async function loadWorkouts() {
  if (!user || !sb) return;
  workoutsState = "loading";
  if (currentView === "workouts") renderWorkouts();

  const { data, error } = await sb.from("workouts").select("*").order("updated_at", { ascending: false });
  if (error) {
    workoutsState = notSetUp(error) ? "notSetUp" : "error";
    if (workoutsState === "error") console.error(error);
  } else {
    workouts = data;
    workoutsState = "ready";
  }
  if (currentView === "workouts") renderWorkouts();
}

// Logged out
function resetWorkouts() {
  workouts = [];
  workoutsState = "idle";
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
}

// ---------- The list ----------

function workoutSummary(workout) {
  const exercises = workout.exercises.length;
  const sets = workout.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0);
  return `${exercises} ${exercises === 1 ? "exercise" : "exercises"} · ${sets} ${sets === 1 ? "set" : "sets"}`;
}

function renderWorkouts() {
  const message = $("workoutsMessage");
  const pending = memberStatus && memberStatus !== "approved";
  const texts = {
    loading: "",
    notSetUp:
      "Workouts need a one-time database setup: run supabase/schema.sql in Supabase (SQL Editor) and add “jim” to Settings → Data API → Exposed schemas.",
    error: "Could not load your workouts. Check your connection and try again.",
  };
  message.textContent = pending ? memberNoteText() : texts[workoutsState] || "";
  message.hidden = !message.textContent;

  const list = $("workoutList");
  list.replaceChildren(
    ...workouts.map((workout) =>
      el(
        "button",
        { type: "button", className: "card workout-card", onclick: () => openWorkout(workout) },
        el(
          "div",
          { className: "workout-card-text" },
          el("div", { className: "workout-card-name", textContent: workout.name }),
          el("div", { className: "muted small", textContent: workoutSummary(workout) }),
          workout.exercises.length
            ? el("div", {
                className: "workout-card-exercises",
                textContent: workout.exercises.map((exercise) => exercise.name).join(" · "),
              })
            : null,
        ),
        icon(ICONS.chevron),
      ),
    ),
  );
  list.classList.toggle("loading", workoutsState === "loading");
  $("workoutsEmpty").hidden = workoutsState !== "ready" || workouts.length > 0 || pending;
}

// ---------- + button: new, or from a plan ----------

$("addWorkoutButton").addEventListener("click", () => {
  if (workoutsState === "notSetUp") {
    showToast("Set up the database first (see the note above).");
    return;
  }
  renderAddChoices();
  $("addDialog").showModal();
});

function renderAddChoices() {
  const choice = (title, subtitle, onclick) =>
    el(
      "button",
      { type: "button", className: "choice", onclick },
      el("span", {}, el("strong", { textContent: title }), el("span", { className: "muted small", textContent: subtitle })),
      icon(ICONS.chevron),
    );

  $("templateList").replaceChildren(
    ...TEMPLATES.map((template) =>
      choice(template.name, template.exercises.join(" · "), () =>
        startDraft({
          name: template.name,
          exercises: template.exercises.map((name) => ({ id: newId(), name, sets: newSets() })),
        }),
      ),
    ),
  );

  $("ownPlansTitle").hidden = workouts.length === 0;
  $("ownPlanList").replaceChildren(
    ...workouts.map((workout) =>
      choice(workout.name, workoutSummary(workout), () =>
        startDraft({
          name: `${workout.name} (copy)`.slice(0, 80),
          exercises: workout.exercises.map((exercise) => ({
            id: newId(),
            name: exercise.name,
            sets: exercise.sets.map((set) => ({ kg: set.kg })),
          })),
        }),
      ),
    ),
  );
}

$("newWorkoutButton").addEventListener("click", () => startDraft({ name: "", exercises: [] }));

// Close buttons (×) in the sheets
document.querySelectorAll("dialog [data-close]").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

// A tap on the dark area around a sheet closes it (not the workout editor: it
// could lose changes)
["addDialog", "exerciseDialog"].forEach((id) => {
  $(id).addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
});

// ---------- The workout editor ----------

let draft = null; // { id (null = new), name, exercises }
let draftSaved = ""; // the draft as it was opened, to notice changes

function startDraft(workout) {
  $("addDialog").close();
  openEditor({ id: null, ...workout });
}

function openWorkout(workout) {
  openEditor(structuredClone(workout));
}

function openEditor(workout) {
  draft = { id: workout.id, name: workout.name, exercises: workout.exercises };
  draftSaved = draftSnapshot();
  $("workoutDialogTitle").textContent = draft.id ? "Edit workout" : "New workout";
  $("workoutName").value = draft.name;
  $("deleteWorkoutButton").hidden = !draft.id;
  renderEditor();
  $("workoutDialog").showModal();
  $("workoutDialog").scrollTop = 0;
  if (!draft.name) $("workoutName").focus();
}

const draftSnapshot = () => JSON.stringify({ name: draft.name.trim(), exercises: draft.exercises });

function renderEditor() {
  const list = $("exerciseList");
  if (!draft.exercises.length) {
    list.replaceChildren(el("p", { className: "muted empty-exercises", textContent: "No exercises yet. Add the first one below." }));
    return;
  }

  list.replaceChildren(
    ...draft.exercises.map((exercise, exerciseIndex) =>
      el(
        "div",
        { className: "card exercise-card" },
        el(
          "div",
          { className: "exercise-head" },
          el("span", { className: "exercise-name", textContent: exercise.name }),
          el(
            "button",
            {
              type: "button",
              className: "icon-button",
              ariaLabel: `Remove ${exercise.name}`,
              onclick: () => {
                draft.exercises.splice(exerciseIndex, 1);
                renderEditor();
              },
            },
            icon(ICONS.trash),
          ),
        ),
        el(
          "div",
          { className: "set-row set-labels muted small" },
          el("span", { textContent: "Set" }),
          el("span", { textContent: `Weight (${unit})` }),
          el("span"),
        ),
        ...exercise.sets.map((set, setIndex) => setRow(exercise, set, setIndex)),
        el("button", {
          type: "button",
          className: "link-button add-set",
          textContent: "+ Add set",
          onclick: () => {
            // A new set starts with the weight of the last one
            exercise.sets.push({ kg: exercise.sets.at(-1)?.kg ?? null });
            renderEditor();
          },
        }),
      ),
    ),
  );
}

function setRow(exercise, set, setIndex) {
  const input = el("input", {
    type: "text",
    inputMode: "decimal",
    value: formatWeight(set.kg),
    placeholder: "–",
    ariaLabel: `${exercise.name}, set ${setIndex + 1}, weight in ${unit}`,
    oninput: () => {
      const kg = parseWeight(input.value);
      input.classList.toggle("invalid", kg === undefined);
      if (kg !== undefined) set.kg = kg;
    },
  });

  return el(
    "div",
    { className: "set-row" },
    el("span", { className: "set-number", textContent: String(setIndex + 1) }),
    el("label", { className: "weight-field" }, input, el("span", { className: "muted", textContent: unit })),
    el(
      "button",
      {
        type: "button",
        className: "icon-button small-icon",
        ariaLabel: `Remove set ${setIndex + 1}`,
        disabled: exercise.sets.length === 1, // at least one set
        onclick: () => {
          exercise.sets.splice(setIndex, 1);
          renderEditor();
        },
      },
      icon(ICONS.close),
    ),
  );
}

$("workoutName").addEventListener("input", (event) => {
  draft.name = event.target.value;
});

// Settings → weight unit while the editor is open: show the new unit
function onUnitChange() {
  if ($("workoutDialog").open) renderEditor();
}

function closeEditor({ ask = true } = {}) {
  if (ask && draftSnapshot() !== draftSaved && !confirm("Discard your changes?")) return;
  draft = null;
  $("workoutDialog").close();
}

$("workoutCancel").addEventListener("click", () => closeEditor());

// Escape key: same as Cancel (asks first if something changed)
$("workoutDialog").addEventListener("cancel", (event) => {
  event.preventDefault();
  closeEditor();
});

$("workoutSave").addEventListener("click", async () => {
  if ($("exerciseList").querySelector("input.invalid")) {
    showToast("One of the weights isn't a number.");
    return;
  }
  const name = draft.name.trim() || "New workout";
  const row = { name, exercises: draft.exercises, updated_at: new Date().toISOString() };

  const button = $("workoutSave");
  button.disabled = true;
  try {
    const query = draft.id
      ? sb.from("workouts").update(row).eq("id", draft.id)
      : sb.from("workouts").insert(row);
    const { data, error } = await query.select().single();
    if (error) throw error;

    workouts = [data, ...workouts.filter((workout) => workout.id !== data.id)];
    closeEditor({ ask: false });
    renderWorkouts();
    showToast(`“${data.name}” saved.`);
  } catch (error) {
    console.error(error);
    showToast(
      notSetUp(error)
        ? "Saving needs the database setup (supabase/schema.sql)."
        : memberStatus !== "approved"
          ? "Saving starts once your account is approved."
          : `Could not save: ${error.message}`,
    );
  } finally {
    button.disabled = false;
  }
});

$("deleteWorkoutButton").addEventListener("click", async () => {
  if (!draft?.id || !confirm(`Delete “${draft.name.trim() || "this workout"}”?`)) return;
  const id = draft.id;
  const { error } = await sb.from("workouts").delete().eq("id", id);
  if (error) {
    showToast(`Could not delete: ${error.message}`);
    return;
  }
  workouts = workouts.filter((workout) => workout.id !== id);
  closeEditor({ ask: false });
  renderWorkouts();
  showToast("Workout deleted.");
});

// ---------- Exercise picker ----------

$("addExerciseButton").addEventListener("click", () => {
  $("exerciseSearch").value = "";
  renderPicker();
  $("exerciseDialog").showModal();
  // Phones: no keyboard popping up over the list unless you tap the search
  if (matchMedia("(pointer: fine)").matches) $("exerciseSearch").focus();
});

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
  const matches = EXERCISES.filter((name) => name.toLowerCase().includes(lower));
  const exact = EXERCISES.some((name) => name.toLowerCase() === lower);

  const option = (name, isNew = false) =>
    el("button", {
      type: "button",
      className: "picker-option" + (isNew ? " picker-new" : ""),
      textContent: isNew ? `+ Add “${name}”` : name,
      onclick: () => addExercise(name),
    });

  $("exercisePicker").replaceChildren(
    ...(query && !exact ? [option(query.slice(0, 60), true)] : []),
    ...matches.map((name) => option(name)),
  );
}

function addExercise(name) {
  draft.exercises.push({ id: newId(), name, sets: newSets() });
  $("exerciseDialog").close();
  renderEditor();
  // Show the new exercise
  $("exerciseList").lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
