// Workouts: your workout plans. Each has exercises (Butterfly, Rows, Running,
// ...), each exercise its sets (exercises.js). Saved in jim.workouts
// (supabase/schema.sql). Starting one: session.js.

// Plans to start from: a copy becomes your own workout
const TEMPLATES = [
  { name: "Push day", exercises: ["Bench press", "Overhead press", "Butterfly", "Lateral raise", "Triceps pushdown"] },
  { name: "Pull day", exercises: ["Pull-ups", "Barbell row", "Lat pulldown", "Face pull", "Biceps curl"] },
  { name: "Leg day", exercises: ["Squat", "Romanian deadlift", "Leg press", "Leg curl", "Calf raise"] },
  { name: "Full body", exercises: ["Squat", "Bench press", "Rows", "Overhead press", "Plank"] },
  { name: "Upper body", exercises: ["Incline dumbbell press", "Pull-ups", "Shoulder press", "Cable row", "Hammer curl", "Dips"] },
  { name: "Cardio", exercises: ["Running", "Rowing machine", "Jump rope"] },
];

let workouts = []; // [{ id, name, exercises, created_at, updated_at }], newest change first
let workoutsState = "idle"; // "loading" | "ready" | "notSetUp" | "error"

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
    workouts = data.map((workout) => ({ ...workout, exercises: workout.exercises.map(normalizeExercise) }));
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

// A row of small exercise icons (at most 4, then "+3")
function iconStrip(exercises) {
  const shown = exercises.slice(0, 4).map((exercise) => exerciseBadge(exercise.name, "mini"));
  const more = exercises.length - shown.length;
  return el("div", { className: "icon-strip" }, ...shown, more > 0 ? el("span", { className: "muted small", textContent: `+${more}` }) : null);
}

function renderWorkouts() {
  const message = $("workoutsMessage");
  const pending = memberStatus && memberStatus !== "approved";
  const texts = {
    notSetUp:
      "Workouts need a one-time database setup: run supabase/schema.sql in Supabase (SQL Editor) and add “jim” to Settings → Data API → Exposed schemas.",
    error: "Could not load your workouts. Check your connection and try again.",
  };
  message.textContent = pending ? memberNoteText() : texts[workoutsState] || "";
  message.hidden = !message.textContent;
  $("workoutsRetry").hidden = pending || workoutsState !== "error";

  const list = $("workoutList");
  list.replaceChildren(
    ...workouts.map((workout) =>
      el(
        "div",
        { className: "plan-card" },
        el(
          "button",
          { type: "button", className: "plan-main", onclick: () => openWorkout(workout) },
          el("span", { className: "plan-picture", ariaHidden: "true" }, ...workout.exercises.slice(0, 4).map((exercise) => exerciseBadge(exercise.name))),
          el("span", { className: "workout-card-name", textContent: workout.name }),
          el("span", { className: "muted small", textContent: workoutSummary(workout) }),
        ),
        el(
          "button",
          {
            type: "button",
            className: "play-button",
            ariaLabel: `Start ${workout.name}`,
            title: "Start workout",
            onclick: () => startSession(workout), // session.js
          },
          icon(ICONS.play),
        ),
      ),
    ),
  );
  list.classList.toggle("loading", workoutsState === "loading");
  $("workoutsEmpty").hidden = workoutsState !== "ready" || workouts.length > 0 || pending;
  $("plansTitle").hidden = !workouts.length;
  if (typeof renderHistory === "function") {
    renderStartCard(); // session.js
    renderHistory();
  }
}

// ---------- + button: new, or from a plan ----------

$("addWorkoutButton").addEventListener("click", () => {
  if (workoutsState === "notSetUp") {
    showToast("Set up the database first (see the note above).");
    return;
  }
  renderAddChoices();
  openSheet($("addDialog"));
});

function renderAddChoices() {
  const choice = (title, exercises, subtitle, onclick) =>
    el(
      "button",
      { type: "button", className: "choice", onclick },
      el(
        "span",
        { className: "choice-text" },
        el("strong", { textContent: title }),
        el("span", { className: "muted small", textContent: subtitle }),
        iconStrip(exercises),
      ),
      icon(ICONS.chevron),
    );

  $("templateList").replaceChildren(
    ...TEMPLATES.map((template) => {
      const exercises = template.exercises.map(newExercise);
      return choice(template.name, exercises, template.exercises.join(" · "), () =>
        startDraft({ name: template.name, exercises }),
      );
    }),
  );

  $("ownPlansTitle").hidden = workouts.length === 0;
  $("ownPlanList").replaceChildren(
    ...workouts.map((workout) =>
      choice(workout.name, workout.exercises, workoutSummary(workout), () =>
        startDraft({
          name: `${workout.name} (copy)`.slice(0, 80),
          exercises: workout.exercises.map((exercise) => ({ ...structuredClone(exercise), id: newId() })),
        }),
      ),
    ),
  );
}

$("workoutsRetry").addEventListener("click", () => {
  loadWorkouts();
  loadSessions(); // session.js
});

$("newWorkoutButton").addEventListener("click", () => startDraft({ name: "", exercises: [] }));

// Close buttons (×) in the sheets
document.querySelectorAll("dialog [data-close]").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

// A tap on the dark area around a sheet closes it (not the editors: they
// could lose changes)
document.querySelectorAll("dialog.sheet:not(.full)").forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    const box = dialog.getBoundingClientRect();
    const outside = event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right;
    if (event.target === dialog && event.detail > 0 && outside) dialog.close();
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
  openSheet($("workoutDialog"));
  $("workoutDialog").scrollTop = 0;
  if (!draft.name) $("workoutName").focus();
}

const draftSnapshot = () => JSON.stringify({ name: draft.name.trim(), exercises: draft.exercises });

function renderEditor() {
  renderExerciseCards($("exerciseList"), draft.exercises);
  $("editorStartButton").disabled = !draft.exercises.length;
}

$("workoutName").addEventListener("input", (event) => {
  draft.name = event.target.value;
});

$("addExerciseButton").addEventListener("click", () =>
  openExercisePicker((exercise) => {
    draft.exercises.push(exercise);
    renderEditor();
    $("exerciseList").lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }),
);

// Settings → units while a sheet is open: show the new units
function onUnitChange() {
  if ($("workoutDialog").open) renderEditor();
  if (typeof onSessionUnitChange === "function") onSessionUnitChange(); // session.js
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

// Saves the draft; the saved workout, or null if it didn't work
async function saveDraft() {
  if ($("exerciseList").querySelector("input.invalid")) {
    showToast("One of the values isn't a number.");
    return null;
  }
  const name = draft.name.trim() || "New workout";
  const row = { name, exercises: draft.exercises, updated_at: new Date().toISOString() };

  try {
    const query = draft.id ? sb.from("workouts").update(row).eq("id", draft.id) : sb.from("workouts").insert(row);
    const { data, error } = await query.select().single();
    if (error) throw error;

    const saved = { ...data, exercises: data.exercises.map(normalizeExercise) };
    workouts = [saved, ...workouts.filter((workout) => workout.id !== saved.id)];
    closeEditor({ ask: false });
    renderWorkouts();
    return saved;
  } catch (error) {
    console.error(error);
    showToast(
      notSetUp(error)
        ? "Saving needs the database setup (supabase/schema.sql)."
        : memberStatus !== "approved"
          ? "Saving starts once your account is approved."
          : `Could not save: ${error.message}`,
    );
    return null;
  }
}

$("workoutSave").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  const saved = await saveDraft();
  button.disabled = false;
  if (saved) showToast(`“${saved.name}” saved.`);
});

// Start from the editor: saved first (unchanged plans just start)
$("editorStartButton").addEventListener("click", async () => {
  if (draft.id && draftSnapshot() === draftSaved) {
    const workout = workouts.find((item) => item.id === draft.id);
    closeEditor({ ask: false });
    startSession(workout);
    return;
  }
  const saved = await saveDraft();
  if (saved) startSession(saved);
});

$("deleteWorkoutButton").addEventListener("click", async () => {
  if (!draft?.id || !confirm(`Delete “${draft.name.trim() || "this workout"}”? Its history stays.`)) return;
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
