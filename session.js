// Running a workout: Start saves the start time, you tick off sets as you go
// (saved as you type, so a reload or another device carries on), Finish saves
// the end time and shows the summary: duration, weight lifted, distance.
// Saved in jim.sessions (supabase/schema.sql). Also: History (Workouts page)
// the start card (Workouts page) and this week (Progress page).

let sessions = []; // finished workouts, newest first
let activeSession = null; // the one running now: { id, workout_id, name, started_at, exercises }
let sessionsState = "idle"; // "loading" | "ready" | "notSetUp" | "error"

const HISTORY_SHOWN = 20;

// ---------- Loading ----------

const normalizeSession = (row) => ({ ...row, exercises: row.exercises.map(normalizeExercise) });

async function loadSessions() {
  if (!user || !sb) return;
  sessionsState = "loading";
  const { data, error } = await sb.from("sessions").select("*").order("started_at", { ascending: false }).limit(200);
  if (error) {
    sessionsState = notSetUp(error) ? "notSetUp" : "error";
    if (sessionsState === "error") console.error(error);
  } else {
    const rows = data.map(normalizeSession);
    activeSession = rows.find((row) => !row.ended_at) || null;
    sessions = rows.filter((row) => row.ended_at);
    sessionsState = "ready";
  }
  renderSessionParts();
}

function resetSessions() {
  sessions = [];
  activeSession = null;
  sessionsState = "idle";
  clearTimeout(saveTimer);
  renderSessionParts();
}

// Everything outside the workout sheet that shows sessions
function renderSessionParts() {
  renderBanner();
  if (currentView === "home") renderHome();
  if (currentView === "workouts") {
    renderStartCard();
    renderHistory();
  }
  if (currentView === "progress" && typeof renderProgress === "function") renderProgress();
}

// ---------- Remembering your last values ----------

// The sets you did last time for this exercise (without the ticks), so a
// newly added one starts there. Looks at the running workout, then your
// history, then your plans. null = never done.
function lastSetsFor(name, kind) {
  const key = name.trim().toLowerCase();
  const fields = KIND_FIELDS[kind] || [];
  const hasValues = (exercise) => exercise.sets.some((set) => fields.some((field) => set[field.key] != null));
  const find = (list) =>
    list.flatMap((item) => item.exercises).find((exercise) => exercise.name.trim().toLowerCase() === key && exercise.kind === kind && hasValues(exercise));
  const found =
    (activeSession && find([activeSession])) ||
    find(sessions) ||
    find([...workouts].sort((a, b) => String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at))));
  return found ? found.sets.map(({ done, ...values }) => ({ ...values })) : null;
}

// ---------- Start ----------

const notReadyText = "Starting a workout needs a database update: run supabase/schema.sql again in Supabase (SQL Editor).";

// workout: a plan, or null for an empty workout
let starting = false; // a second tap while it's being saved must not start two
async function startSession(workout) {
  if (starting) return;
  starting = true;
  try {
    await beginSession(workout);
  } finally {
    starting = false;
  }
}

async function beginSession(workout) {
  if (activeSession) {
    showToast(`“${activeSession.name}” is still running.`);
    openSessionSheet();
    return;
  }
  if (sessionsState === "notSetUp") {
    showToast(notReadyText);
    return;
  }

  const row = {
    workout_id: workout?.id || null,
    name: workout?.name || "Quick workout",
    started_at: new Date().toISOString(),
    // The plan's values to start with, none done yet
    exercises: (workout?.exercises || []).map((exercise) => ({
      ...structuredClone(exercise),
      sets: exercise.sets.map(({ done, ...values }) => ({ ...values, done: false })),
    })),
  };

  const { data, error } = await sb.from("sessions").insert(row).select().single();
  if (error) {
    console.error(error);
    showToast(
      notSetUp(error)
        ? notReadyText
        : memberStatus !== "approved"
          ? "Workouts can be started once your account is approved."
          : `Could not start: ${error.message}`,
    );
    return;
  }

  $("startDialog").close();
  activeSession = normalizeSession(data);
  renderSessionParts();
  openSessionSheet();
}

// Workouts → Choose another workout: pick a plan (or none)
function openStartSheet() {
  if (activeSession) {
    openSessionSheet();
    return;
  }
  const choice = (title, subtitle, exercises, onclick) =>
    el(
      "button",
      { type: "button", className: "choice", onclick },
      el(
        "span",
        { className: "choice-text" },
        el("strong", { textContent: title }),
        el("span", { className: "muted small", textContent: subtitle }),
        exercises.length ? iconStrip(exercises) : null,
      ),
      icon(ICONS.play),
    );

  $("startList").replaceChildren(
    ...workouts.map((workout) => choice(workout.name, workoutSummary(workout), workout.exercises, () => startSession(workout))),
    choice("Empty workout", "Add exercises as you go", [], () => startSession(null)),
  );
  $("startNoPlans").hidden = workouts.length > 0;
  $("startDialog").showModal();
}

// The plan whose turn it is: never done, or done longest ago
function lastDone(plan) {
  const last = sessions.find((session) => session.workout_id === plan.id); // newest first
  return last ? new Date(last.started_at).getTime() : 0;
}

function nextPlan() {
  if (sessionsState !== "ready") return null;
  return workouts.filter((plan) => plan.exercises.length).sort((a, b) => lastDone(a) - lastDone(b))[0] || null;
}

function lastDoneText(plan) {
  const time = lastDone(plan);
  if (!time) return "not done yet";
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(time).setHours(0, 0, 0, 0)) / 864e5);
  return days <= 0 ? "done today" : days === 1 ? "last done yesterday" : `last done ${days} days ago`;
}

let shownPlan = null; // the plan on the start card: Start starts exactly that one
$("startButton").addEventListener("click", () => (shownPlan && !activeSession ? startSession(shownPlan) : openStartSheet()));
$("startOther").addEventListener("click", openStartSheet);

// ---------- The running workout ----------

function openSessionSheet() {
  if (!activeSession) return;
  renderSession();
  if (!$("sessionDialog").open) $("sessionDialog").showModal();
}

function renderSession() {
  $("sessionName").textContent = activeSession.name;
  $("sessionStarted").textContent = `Started ${timeOfDay(activeSession.started_at)}`;
  renderExerciseCards($("sessionExercises"), activeSession.exercises, {
    session: true,
    onChange: () => {
      renderLiveTotals();
      saveSessionSoon();
    },
  });
  renderLiveTotals();
  tick();
}

// Under the clock: what's done so far
function renderLiveTotals() {
  const done = totals(activeSession.exercises, true);
  const all = totals(activeSession.exercises);
  const parts = [`${done.sets} of ${all.sets} sets`];
  if (done.kg) parts.push(formatTotalWeight(done.kg));
  if (done.km) parts.push(formatTotalDistance(done.km));
  $("sessionLive").textContent = parts.join(" · ");
  const bar = $("sessionProgress");
  bar.firstElementChild.style.width = `${all.sets ? (done.sets / all.sets) * 100 : 0}%`;
  bar.classList.toggle("complete", all.sets > 0 && done.sets === all.sets);
}

function onSessionUnitChange() {
  if ($("sessionDialog").open) renderSession();
  if ($("summaryDialog").open && summaryShown) renderSummary(summaryShown, summaryJustFinished);
  if (currentView === "workouts") renderHistory();
  if (currentView === "home") renderHome();
}

$("sessionAddExercise").addEventListener("click", () =>
  openExercisePicker((exercise) => {
    exercise.sets.forEach((set) => (set.done = false));
    activeSession.exercises.push(exercise);
    renderSession();
    saveSessionSoon();
    $("sessionExercises").lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }),
);

// Down arrow / Escape: the workout keeps running in the background
function minimizeSession() {
  saveSessionNow();
  $("sessionDialog").close();
  renderSessionParts();
}

$("sessionMinimize").addEventListener("click", minimizeSession);
$("sessionDialog").addEventListener("cancel", (event) => {
  event.preventDefault();
  minimizeSession();
});

// ---------- Saving as you go ----------

let saveTimer;

function saveSessionSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveSessionNow, 800);
}

async function saveSessionNow() {
  clearTimeout(saveTimer);
  if (!activeSession) return;
  const { error } = await sb
    .from("sessions")
    .update({ exercises: activeSession.exercises, updated_at: new Date().toISOString() })
    .eq("id", activeSession.id);
  if (error) console.error("Could not save the workout:", error);
}

// Leaving the app (or locking the phone): save right away
document.addEventListener("visibilitychange", () => {
  if (document.hidden && activeSession) saveSessionNow();
  if (document.hidden) saveDescription();
});

// ---------- Finish / discard ----------

$("sessionFinish").addEventListener("click", async (event) => {
  if ($("sessionExercises").querySelector("input.invalid")) {
    showToast("One of the values isn't a number.");
    return;
  }
  const done = totals(activeSession.exercises, true).sets;
  const question = done
    ? "Finish this workout?"
    : "No sets are ticked off yet, so nothing will be counted. Finish anyway?";
  if (!confirm(question)) return;

  const button = event.currentTarget;
  button.disabled = true;
  clearTimeout(saveTimer);
  const { data, error } = await sb
    .from("sessions")
    .update({ exercises: activeSession.exercises, ended_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", activeSession.id)
    .select()
    .single();
  button.disabled = false;

  if (error) {
    console.error(error);
    showToast(`Could not finish: ${error.message}`);
    return;
  }

  const finished = normalizeSession(data);
  activeSession = null;
  sessions = [finished, ...sessions];
  $("sessionDialog").close();
  renderSessionParts();
  openSummary(finished, true);
});

$("sessionDiscard").addEventListener("click", async () => {
  if (!confirm("Discard this workout? Nothing of it will be saved.")) return;
  clearTimeout(saveTimer);
  const { error } = await sb.from("sessions").delete().eq("id", activeSession.id);
  if (error) {
    showToast(`Could not discard: ${error.message}`);
    return;
  }
  activeSession = null;
  $("sessionDialog").close();
  renderSessionParts();
  showToast("Workout discarded.");
});

// ---------- The clock ----------
// Every element with data-clock shows the running workout's time

const elapsed = () => (activeSession ? Date.now() - new Date(activeSession.started_at).getTime() : 0);

function tick() {
  const text = formatClock(elapsed());
  document.querySelectorAll("[data-clock]").forEach((node) => (node.textContent = text));
}

setInterval(() => {
  if (activeSession) tick();
}, 1000);

// ---------- Banner: a workout is running ----------

function renderBanner() {
  const banner = $("activeBanner");
  // The Workouts page has its own big card for it
  banner.hidden = !activeSession || currentView === "workouts";
  if (!activeSession) return;
  $("bannerName").textContent = activeSession.name;
  tick();
}

$("activeBanner").addEventListener("click", openSessionSheet);

// ---------- Summary ----------

let summaryShown = null;
let summaryJustFinished = false;

const timeOfDay = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const dayName = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
const sessionDuration = (session) => new Date(session.ended_at) - new Date(session.started_at);

function openSummary(session, justFinished = false) {
  summaryShown = session;
  summaryJustFinished = justFinished;
  renderSummary(session, justFinished);
  $("summaryDialog").showModal();
  $("summaryDialog").scrollTop = 0;
}

// One line per exercise: "3 sets · 30 reps · 1 500 kg", "30 min · 5 km", "3 × 30 sec"
function exerciseLine(exercise) {
  const done = exerciseTotals(exercise, true);
  if (!done.sets) return "Not done";
  if (exercise.kind === "cardio") {
    const parts = [];
    if (done.min) parts.push(`${Math.round(done.min * 10) / 10} min`);
    if (done.km) parts.push(formatTotalDistance(done.km));
    return parts.join(" · ") || `${done.sets} done`;
  }
  if (exercise.kind === "time") return `${done.sets} × ${Math.round(done.sec / done.sets)} sec`;
  const parts = [`${done.sets} ${done.sets === 1 ? "set" : "sets"}`, `${done.reps} reps`];
  if (done.kg) parts.push(formatTotalWeight(done.kg));
  return parts.join(" · ");
}

// Open / close an exercise's sets with a gentle slide instead of a jump
function smoothToggle(event) {
  const details = event.currentTarget.parentElement;
  const content = details.querySelector(".summary-sets");
  if (!content || reduceMotion() || !content.animate) return; // the browser just toggles it
  event.preventDefault();
  details._animation?.cancel();
  const opening = !details.open || details.classList.contains("closing");
  details.classList.toggle("closing", !opening);
  if (opening) details.open = true;
  const full = `${content.scrollHeight}px`;
  const shown = { height: full, opacity: 1, marginBottom: "12px" };
  const hidden = { height: "0px", opacity: 0, marginBottom: "0px" };
  const animation = content.animate(opening ? [hidden, shown] : [shown, hidden], {
    duration: 320,
    easing: "cubic-bezier(.45,0,.25,1)", // ease in and out
  });
  details._animation = animation;
  animation.onfinish = () => {
    details._animation = null;
    if (!opening) {
      details.open = false;
      details.classList.remove("closing");
    }
  };
}

// "8 × 60 kg", "30 min · 5 km", "45 sec"
function setText(fields, set) {
  const value = (field) => {
    const raw = set[field.key];
    if (raw == null) return "–";
    return `${formatField(field, raw)} ${fieldUnit(field)}`;
  };
  if (fields[0].key === "reps") return `${set.reps ?? "–"} × ${value(fields[1])}`;
  return fields.map(value).join(" · ");
}

// An exercise that opens to show its sets: reps × weight, done or not
// (the summary, and posts in social.js)
function summaryExercise(exercise) {
  const fields = KIND_FIELDS[exercise.kind];
  const sets = el(
    "ol",
    { className: "summary-sets" },
    ...exercise.sets.map((set, index) =>
      el(
        "li",
        { className: set.done ? "done" : "" },
        el("span", { className: "set-number", textContent: String(index + 1) }),
        el("span", { className: "summary-set-values", textContent: setText(fields, set) }),
        el("span", { className: "summary-set-state", textContent: set.done ? "Done" : "Skipped" }),
      ),
    ),
  );
  return el(
    "details",
    { className: "summary-exercise" + (exerciseTotals(exercise, true).sets ? "" : " skipped") },
    el(
      "summary",
      { onclick: smoothToggle },
      exerciseBadge(exercise.name, true),
      el(
        "span",
        { className: "summary-exercise-text" },
        el("span", { className: "summary-exercise-name", textContent: exercise.name }),
        el("span", { className: "muted small", textContent: exerciseLine(exercise) }),
        likeLine(exerciseTotals(exercise, true), exercise.name),
      ),
      icon(ICONS.chevron),
    ),
    sets,
  );
}

function renderSummary(session, justFinished) {
  const done = totals(session.exercises, true);
  const all = totals(session.exercises);

  $("summaryHeading").textContent = justFinished ? "Workout done!" : session.name;
  $("summaryTitle").textContent = justFinished ? session.name : "";
  $("summaryTitle").hidden = !justFinished;
  renderSummaryGym(session); // gyms.js
  if ($("summaryNote").value !== (session.description || "")) $("summaryNote").value = session.description || "";
  renderSummaryPost(session); // social.js
  // The animals you trained with
  $("summaryCrew").replaceChildren(...crew(session.exercises.filter((exercise) => exercise.sets.some((set) => set.done))));
  $("summaryWhen").textContent = `${dayName(session.started_at)} · ${timeOfDay(session.started_at)} – ${timeOfDay(session.ended_at)}`;

  const stat = (value, label) =>
    el("div", {}, el("div", { className: "stat-value", textContent: value }), el("div", { className: "stat-label", textContent: label }));

  const hasCardio = session.exercises.some((exercise) => exercise.kind === "cardio");
  $("summaryStats").replaceChildren(
    stat(formatDuration(sessionDuration(session)), "duration"),
    stat(formatTotalWeight(done.kg), "weight lifted"),
    hasCardio || done.km ? stat(formatTotalDistance(done.km), "distance") : stat(String(done.reps), "reps"),
    stat(`${done.sets}/${all.sets}`, "sets done"),
    // The whole workout added up: what that's like
    ...comparisons(done, session.id).map((like) =>
      el(
        "div",
        { className: "summary-like" },
        el("span", { className: "lifted-emoji", ariaHidden: "true", textContent: like.emoji }),
        el(
          "span",
          { className: "lifted-text" },
          el("strong", { textContent: `About ${like.text}` }),
          el("span", { className: "muted small", textContent: { rep: `Per rep, ${like.amount} on average`, weight: "All the weight you lifted", distance: "All the distance you covered" }[like.kind] }),
        ),
      ),
    ),
  );

  $("summaryExercises").replaceChildren(...session.exercises.map(summaryExercise));

  // Right after finishing a plan: keep today's weights for next time
  const plan = workouts.find((workout) => workout.id === session.workout_id);
  const button = $("summaryUpdatePlan");
  button.hidden = !justFinished || !plan;
  button.disabled = false;
  if (plan) button.textContent = `Use today's values in “${plan.name}”`;
  $("summaryDelete").hidden = justFinished;
}

// The description saves itself while you type, and when you leave
let noteTimer;
let noteSession = null; // the workout with an unsaved description

$("summaryNote").addEventListener("input", (event) => {
  if (!summaryShown) return;
  noteSession = summaryShown;
  noteSession.description = event.target.value;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(saveDescription, 800);
});

// true when it's saved (or there was nothing to save)
async function saveDescription() {
  clearTimeout(noteTimer);
  const session = noteSession;
  if (!session) return true;
  noteSession = null;
  const { error } = await sb.from("sessions").update({ description: session.description.trim() || null }).eq("id", session.id);
  if (!error) return true;
  console.error(error);
  noteSession ||= session;
  showToast(`Could not save the description: ${error.message}`);
  return false;
}

$("summaryDialog").addEventListener("close", async () => {
  const changed = Boolean(noteSession);
  await saveDescription();
  if (changed && summaryShown?.posted_at) loadSocial(); // the post shows it too
});

$("summaryUpdatePlan").addEventListener("click", async (event) => {
  const session = summaryShown;
  const plan = workouts.find((workout) => workout.id === session?.workout_id);
  if (!plan) return;

  const button = event.currentTarget;
  button.disabled = true;
  const exercises = session.exercises.map((exercise) => ({
    ...structuredClone(exercise),
    sets: exercise.sets.map(({ done, ...values }) => values),
  }));
  const { data, error } = await sb
    .from("workouts")
    .update({ exercises, updated_at: new Date().toISOString() })
    .eq("id", plan.id)
    .select()
    .single();
  if (error) {
    button.disabled = false;
    showToast(`Could not update the plan: ${error.message}`);
    return;
  }
  const saved = { ...data, exercises: data.exercises.map(normalizeExercise) };
  workouts = [saved, ...workouts.filter((workout) => workout.id !== saved.id)];
  button.textContent = `“${plan.name}” updated ✓`;
  if (currentView === "workouts") renderWorkouts();
});

$("summaryDelete").addEventListener("click", async () => {
  const session = summaryShown;
  if (!session || !confirm(`Delete this “${session.name}” from your history?`)) return;
  const { error } = await sb.from("sessions").delete().eq("id", session.id);
  if (error) {
    showToast(`Could not delete: ${error.message}`);
    return;
  }
  sessions = sessions.filter((item) => item.id !== session.id);
  noteSession = null;
  $("summaryDialog").close();
  renderSessionParts();
  loadSocial(); // its post is gone too
  showToast("Deleted from history.");
});

// ---------- History (Workouts page) ----------

// "45 min · 3 450 kg · 5 km"
function sessionLine(session) {
  const done = totals(session.exercises, true);
  const parts = [formatDuration(sessionDuration(session))];
  if (done.kg) parts.push(formatTotalWeight(done.kg));
  if (done.km) parts.push(formatTotalDistance(done.km));
  return parts.join(" · ");
}

function renderHistory() {
  const list = $("historyList");
  $("historyTitle").hidden = sessions.length === 0;
  list.replaceChildren(
    ...sessions.slice(0, HISTORY_SHOWN).map((session) =>
      el(
        "button",
        { type: "button", className: "card history-card", onclick: () => openSummary(session) },
        el(
          "div",
          { className: "history-date" },
          el("span", { textContent: new Date(session.started_at).toLocaleDateString(undefined, { day: "numeric" }) }),
          el("span", { textContent: new Date(session.started_at).toLocaleDateString(undefined, { month: "short" }) }),
        ),
        el(
          "div",
          { className: "history-text" },
          el("div", { className: "workout-card-name", textContent: session.name }),
          el("div", { className: "muted small", textContent: sessionLine(session) }),
          likeLine(totals(session.exercises, true), session.id),
          session.gym ? el("div", { className: "history-gym muted small" }, gymIcon(session.gym), el("span", { textContent: gymLabel(session.gym) })) : null,
        ),
        icon(ICONS.chevron),
      ),
    ),
  );
}

// ---------- Progress: this week ----------

function startOfWeek() {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7)); // Monday
  return day;
}

// Workouts → the big card: the running workout, or start one
function renderStartCard() {
  $("startRunning").hidden = !activeSession;
  $("startIdle").hidden = Boolean(activeSession);
  if (activeSession) {
    $("runningName").textContent = activeSession.name;
    $("runningCrew").replaceChildren(...crew(activeSession.exercises));
    const done = totals(activeSession.exercises, true);
    const all = totals(activeSession.exercises);
    $("runningSets").textContent = `${done.sets} of ${all.sets} sets done`;
    tick();
  } else {
    shownPlan = nextPlan();
    $("startCrew").replaceChildren(...(shownPlan ? crew(shownPlan.exercises) : []));
    $("startTitle").textContent = shownPlan ? shownPlan.name : "Start a workout";
    $("startText").textContent = shownPlan
      ? `${workoutSummary(shownPlan)}, ${lastDoneText(shownPlan)}`
      : workouts.length
        ? "Pick one of your workouts, or start an empty one."
        : "Start an empty workout, or tap New to create a plan.";
    $("startOther").hidden = !shownPlan;
  }
}

// This week, Monday first: the days you trained
function renderWeek() {
  const monday = startOfWeek();
  const thisWeek = sessions.filter((session) => new Date(session.started_at) >= monday);
  const trained = new Map(thisWeek.map((session) => [(new Date(session.started_at).getDay() + 6) % 7, session]));
  const todayIndex = (new Date().getDay() + 6) % 7;
  const letters = ["M", "T", "W", "T", "F", "S", "S"];
  $("week").replaceChildren(
    ...letters.map((letter, i) => {
      const session = trained.get(i);
      // The animal of the first exercise you did that day
      const main = session?.exercises.find((exercise) => exercise.sets.some((set) => set.done)) || session?.exercises[0];
      const date = new Date(monday);
      date.setDate(date.getDate() + i);
      const said = `${date.toLocaleDateString(undefined, { weekday: "long" })}${i === todayIndex ? ", today" : ""}: ${session ? session.name : "no workout"}`;
      return el(
        "li",
        { className: "day" + (session ? " done" : "") + (i === todayIndex ? " today" : "") },
        el("span", { className: "sr-only", textContent: said }),
        el("span", { className: "day-spot", ariaHidden: "true" }, session ? exerciseBadge(main?.name || "", "mini") : null),
        el("span", { className: "day-letter", ariaHidden: "true", textContent: letter }),
      );
    }),
  );

  const week = thisWeek.reduce(
    (sum, session) => {
      const done = totals(session.exercises, true);
      sum.kg += done.kg;
      sum.km += done.km;
      sum.ms += sessionDuration(session);
      return sum;
    },
    { kg: 0, km: 0, ms: 0 },
  );
  $("statWorkouts").textContent = String(thisWeek.length);
  $("statTime").textContent = week.ms ? formatDuration(week.ms) : "0 min";
  $("statWeight").textContent = formatTotalWeight(week.kg);
  $("statDistance").textContent = formatTotalDistance(week.km);
}

$("continueButton").addEventListener("click", openSessionSheet);
