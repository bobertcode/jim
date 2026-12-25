// jim: gym app. Same Supabase project and accounts as traq: logins
// (auth.users) are shared by all apps, each app keeps its own tables in its own
// schema (jim's: supabase/schema.sql).

const CONFIG = {
  // Supabase project: Project Settings → API. The publishable key is meant to be
  // public; row level security protects the data.
  supabaseUrl: "https://kkosnacbejakusymsddf.supabase.co",
  supabaseKey: "sb_publishable_F5wIGrXsXhHEfx3zjO41xw_mfX1HTMr",
  // jim's tables live in their own schema (Supabase → Settings → Data API →
  // Exposed schemas must list it once there are tables)
  supabaseSchema: "jim",
  // Sign-up approval is shared with traq: one list (traq.members) for all apps
  membersSchema: "traq",
};

const $ = (id) => document.getElementById(id);

// ---------- Supabase ----------
// No custom storageKey: apps on the same site (bobertcode.github.io/traq and
// /jim) then share the saved session, so logging in to one logs in to both.

const sb = window.supabase
  ? window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, {
      db: { schema: CONFIG.supabaseSchema },
    })
  : null;

let user = null;
let memberStatus = null; // "approved" | "pending" | "rejected" | null
let authChecked = false;
let authMode = "login"; // "login" | "reset" | "newPassword"

// Missing table / schema not exposed: that part isn't set up yet
const notSetUp = (error) =>
  ["42P01", "42703", "42883", "3F000", "PGRST106", "PGRST202", "PGRST204", "PGRST205"].includes(error?.code);

async function loadMemberStatus() {
  const { data, error } = await sb
    .schema(CONFIG.membersSchema)
    .from("members")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    if (notSetUp(error)) return "approved";
    throw error;
  }
  return data?.status || "pending";
}

// traq's profile (username) if there is one, so the greeting uses the same name
async function loadUsername() {
  const { data } = await sb.schema("traq").from("profiles").select("username").eq("id", user.id).maybeSingle();
  return data?.username || null;
}

// ---------- Auth screen ----------

function setAuthMessage(text) {
  $("authMessage").textContent = text;
}

function render() {
  const locked = !user || authMode === "newPassword";
  document.body.classList.toggle("locked", locked);
  $("authGate").hidden = !locked;
  $("app").hidden = locked;

  const ready = locked && authChecked && Boolean(sb);
  $("signInForm").hidden = !ready || authMode !== "login";
  $("resetForm").hidden = !ready || authMode !== "reset";
  $("newPasswordForm").hidden = !ready || authMode !== "newPassword";

  if (locked && authChecked && !sb) {
    setAuthMessage("Could not load the login. Check your connection and reload jim.");
  }
}

function setAuthMode(mode) {
  authMode = mode;
  setAuthMessage("");
  render();
}

const appUrl = () => location.href.split("#")[0].split("?")[0];

async function withBusy(form, action) {
  const buttons = form.querySelectorAll("button");
  buttons.forEach((button) => (button.disabled = true));
  try {
    await action();
  } finally {
    buttons.forEach((button) => (button.disabled = false));
  }
}

$("signInForm").addEventListener("submit", (event) => {
  event.preventDefault();
  withBusy(event.currentTarget, async () => {
    setAuthMessage("Logging in...");
    const { error } = await sb.auth.signInWithPassword({
      email: $("emailInput").value.trim(),
      password: $("passwordInput").value,
    });
    setAuthMessage(error ? error.message : "");
    if (!error) $("passwordInput").value = "";
  });
});

$("signUpButton").addEventListener("click", () => {
  const form = $("signInForm");
  if (!form.reportValidity()) return;
  withBusy(form, async () => {
    setAuthMessage("Creating account...");
    const { data, error } = await sb.auth.signUp({
      email: $("emailInput").value.trim(),
      password: $("passwordInput").value,
      options: { emailRedirectTo: appUrl() },
    });
    if (error) setAuthMessage(error.message);
    else if (!data.session) setAuthMessage("Check your email and tap the link to finish creating your account.");
    else setAuthMessage("");
  });
});

$("forgotButton").addEventListener("click", () => {
  $("resetEmail").value = $("emailInput").value.trim();
  setAuthMode("reset");
});

$("resetBack").addEventListener("click", () => setAuthMode("login"));

$("resetForm").addEventListener("submit", (event) => {
  event.preventDefault();
  withBusy(event.currentTarget, async () => {
    const { error } = await sb.auth.resetPasswordForEmail($("resetEmail").value.trim(), {
      redirectTo: appUrl(),
    });
    setAuthMessage(error ? `Could not send the email: ${error.message}` : "Check your email for a link to choose a new password.");
  });
});

$("newPasswordForm").addEventListener("submit", (event) => {
  event.preventDefault();
  withBusy(event.currentTarget, async () => {
    const { error } = await sb.auth.updateUser({ password: $("newPassword").value });
    if (error) {
      setAuthMessage(`Could not change the password: ${error.message}`);
    } else {
      $("newPassword").value = "";
      setAuthMode("login");
      showToast("Password changed.");
    }
  });
});

$("signOutButton").addEventListener("click", async () => {
  if (!confirm("Log out of jim?")) return;
  const { error } = await sb.auth.signOut();
  if (error) showToast(error.message);
});

// ---------- Landing page (mock-up) ----------

function renderHome(username) {
  const name = username || user.email?.split("@")[0] || "there";
  $("userName").textContent = name;
  $("avatarLetter").textContent = name[0].toUpperCase();
  $("today").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  const note = $("memberNote");
  note.hidden = !memberStatus || memberStatus === "approved";
  note.textContent =
    memberStatus === "rejected"
      ? "This account wasn't approved."
      : "Your account is waiting for approval. You can look around in the meantime.";

  // This week, Monday first; mock: trained Mon, Tue, Thu
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const todayIndex = (new Date().getDay() + 6) % 7;
  const done = new Set([0, 1, 3]);
  $("week").replaceChildren(
    ...days.map((letter, i) => {
      const day = document.createElement("div");
      day.className = "day" + (done.has(i) && i <= todayIndex ? " done" : "") + (i === todayIndex ? " today" : "");
      day.textContent = letter;
      return day;
    }),
  );
}

// Shows that the app really talks to Supabase: who is logged in, how fast
async function checkConnection() {
  const label = $("connection");
  const started = performance.now();
  const { error } = await sb.auth.getUser();
  const ms = Math.round(performance.now() - started);
  label.classList.toggle("ok", !error);
  label.classList.toggle("bad", Boolean(error));
  label.textContent = error
    ? `Supabase: ${error.message}`
    : `Connected to Supabase as ${user.email} · ${ms} ms`;
}

$("startButton").addEventListener("click", () => showToast("Workouts are coming soon 💪"));

let toastTimer;
function showToast(text) {
  const toast = $("toast");
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 2600);
}

// ---------- Start ----------

const RUNNING_VERSION = new URL(document.currentScript?.src || location.href).searchParams.get("v") || "";
$("appVersion").textContent = /^\d+\.\d+\.\d+$/.test(RUNNING_VERSION) ? `v${RUNNING_VERSION}` : "";

async function onSession(session) {
  user = session?.user || null;
  if (!user) {
    memberStatus = null;
    render();
    return;
  }
  render();
  renderHome(null);
  try {
    memberStatus = await loadMemberStatus();
    renderHome(await loadUsername());
  } catch (error) {
    console.error(error);
  }
  checkConnection();
}

if (sb) {
  // Runs once with the saved session (INITIAL_SESSION), then on every change.
  // Supabase calls must not be awaited inside this callback, hence setTimeout.
  sb.auth.onAuthStateChange((event, session) => {
    authChecked = true;
    if (event === "PASSWORD_RECOVERY") authMode = "newPassword";
    setTimeout(() => onSession(session), 0);
  });
} else {
  authChecked = true;
  render();
}
