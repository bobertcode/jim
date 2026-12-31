// jim: gym app. Same Supabase project and accounts as traq: logins
// (auth.users) are shared by all apps, each app keeps its own tables in its
// own schema (jim's: supabase/schema.sql).
// This file: login, the pill menu, Home, Profile and settings (units).
// Exercises, icons, sets: exercises.js. Workout plans: workouts.js.
// Running a workout (start / finish), history and Home's numbers: session.js.

const CONFIG = {
  // Supabase project: Project Settings → API. The publishable key is meant to be
  // public; row level security protects the data.
  supabaseUrl: "https://kkosnacbejakusymsddf.supabase.co",
  supabaseKey: "sb_publishable_F5wIGrXsXhHEfx3zjO41xw_mfX1HTMr",
  // jim's tables live in their own schema (Supabase → Settings → Data API →
  // Exposed schemas must list it)
  supabaseSchema: "jim",
  // Sign-up approval is shared with traq: one list (traq.members) for all apps
  membersSchema: "traq",
};

const $ = (id) => document.getElementById(id);

// Opened from the iPhone home screen, iOS reports a page that is shorter than
// the screen, which leaves an empty strip at the bottom. Use the real screen
// height there (--app-height in style.css). navigator.standalone is iOS only.
function fitScreen() {
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  // screen.width/height don't turn with the phone; the page's width does.
  // Any other width: a split screen on iPad, which has no such strip
  const height = innerWidth === short ? long : innerWidth === long ? short : 0;
  const root = document.documentElement;
  const homeScreen = navigator.standalone === true && height > 0;
  root.classList.toggle("home-screen", homeScreen);
  if (homeScreen) root.style.setProperty("--app-height", `${height}px`);
  else root.style.removeProperty("--app-height");
}
fitScreen();
addEventListener("resize", fitScreen);

// traq runs on the same site, so the browser storage is shared: jim's keys
// start with "jim." to stay apart
const store = {
  get: (key) => {
    try {
      return localStorage.getItem(`jim.${key}`);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      localStorage.setItem(`jim.${key}`, value);
    } catch {
      // private mode / full: fine, it's only a copy
    }
  },
};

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
let username = null; // traq's username, if there is one
let avatarUrl = null; // and traq's profile picture
let authChecked = false;
let authMode = "login"; // "login" | "reset" | "newPassword"

// Missing table / schema not exposed yet: that part of supabase/schema.sql
// hasn't been run (or "jim" isn't in Exposed schemas)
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

// traq's profile (username, picture) if there is one, so jim uses the same
async function loadUsername() {
  const { data } = await sb.schema("traq").from("profiles").select("username, avatar_url").eq("id", user.id).maybeSingle();
  avatarUrl = data?.avatar_url || null;
  return data?.username || null;
}

const displayName = () => username || user?.email?.split("@")[0] || "there";

// ---------- Units ----------
// Weights are always saved in kilograms and distances in kilometres; only what
// you see and type is in your units, so switching back and forth never changes
// a saved number.

const LB_PER_KG = 2.20462262;
const KM_PER_MI = 1.609344;
let unit = store.get("unit") === "lb" ? "lb" : "kg";
let distanceUnit = store.get("distanceUnit") === "mi" ? "mi" : "km";

// 40 → "40" (kg) or "88.2" (lb); null → ""
function formatWeight(kg) {
  if (kg == null || !Number.isFinite(kg)) return "";
  const value = unit === "lb" ? kg * LB_PER_KG : kg;
  return String(Math.round(value * 10) / 10);
}

// What was typed (in your unit, "42,5" works too) → kilograms, or null when empty.
// undefined = not a number.
function parseWeight(text) {
  const clean = String(text).trim().replace(",", ".");
  if (!clean) return null;
  const value = Number(clean);
  if (!Number.isFinite(value) || value < 0 || value > 2000) return undefined;
  const kg = unit === "lb" ? value / LB_PER_KG : value;
  return Math.round(kg * 1000) / 1000;
}

// 5 → "5" (km) or "3.11" (mi); null → ""
function formatDistance(km) {
  if (km == null || !Number.isFinite(km)) return "";
  const value = distanceUnit === "mi" ? km / KM_PER_MI : km;
  return String(Math.round(value * 100) / 100);
}

// What was typed (in your unit) → kilometres, or null when empty. undefined = not a number.
function parseDistance(text) {
  const clean = String(text).trim().replace(",", ".");
  if (!clean) return null;
  const value = Number(clean);
  if (!Number.isFinite(value) || value < 0 || value > 10000) return undefined;
  const km = distanceUnit === "mi" ? value * KM_PER_MI : value;
  return Math.round(km * 10000) / 10000;
}

// ---------- Colour ----------
// One accent colour of your choice; the tints are mixed from it in style.css.

const ACCENTS = [
  ["sky", "Sky", "#38bdf8"],
  ["blue", "Blue", "#60a5fa"],
  ["indigo", "Indigo", "#818cf8"],
  ["violet", "Violet", "#a78bfa"],
  ["purple", "Purple", "#c084fc"],
  ["pink", "Pink", "#f472b6"],
  ["rose", "Rose", "#fb7185"],
  ["red", "Red", "#f87171"],
  ["orange", "Orange", "#fb923c"],
  ["amber", "Amber", "#fbbf24"],
  ["yellow", "Yellow", "#facc15"],
  ["lime", "Lime", "#a3e635"],
  ["green", "Green", "#4ade80"],
  ["emerald", "Emerald", "#34d399"],
  ["teal", "Teal", "#2dd4bf"],
  ["cyan", "Cyan", "#22d3ee"],
].map(([id, name, color]) => ({ id, name, color }));

// The text on it is black or white, whichever reads better (WCAG)
function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (light + 0.05) / 0.05 >= 1.05 / (light + 0.05) ? "#000" : "#fff";
}

const accentColor = (id) => (ACCENTS.find((item) => item.id === id) || ACCENTS[0]).color;
let accent = ACCENTS.some((item) => item.id === store.get("accent")) ? store.get("accent") : "sky";

// The exercise icons have a colour per muscle group (ids: exercises.js,
// MUSCLE_GROUPS). groupColours holds only the ones you changed.
const GROUP_DEFAULTS = {
  chest: "red",
  back: "blue",
  shoulders: "yellow",
  arms: "purple",
  legs: "green",
  core: "orange",
  cardio: "cyan",
};

function normalizeGroupColours(value) {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = null;
    }
  }
  return Object.fromEntries(
    Object.keys(GROUP_DEFAULTS)
      .filter((id) => value?.[id] !== GROUP_DEFAULTS[id] && ACCENTS.some((item) => item.id === value?.[id]))
      .map((id) => [id, value[id]]),
  );
}

let groupColours = normalizeGroupColours(store.get("groupColours"));
const groupColour = (id) => groupColours[id] || GROUP_DEFAULTS[id];

// Your gyms (gyms.js): [{ id, name, area, address, lat, lon }]
function normalizeGyms(value) {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = null;
    }
  }
  return (Array.isArray(value) ? value : []).filter((gym) => gym && typeof gym.id === "string" && typeof gym.name === "string" && gym.name && gym.id !== "home");
}

let gyms = normalizeGyms(store.get("gyms"));

let colourTarget = null; // what the palette is open for: a muscle group, or null = the app

function applyAccent() {
  const color = accentColor(accent);
  document.documentElement.style.setProperty("--accent", color);
  document.documentElement.style.setProperty("--on-accent", textOn(color));
  document.querySelectorAll("#swatches .swatch").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.accent === (colourTarget ? groupColour(colourTarget) : accent)));
  });
  const name = ACCENTS.find((item) => item.id === accent)?.name || "";
  if ($("accentName")) $("accentName").textContent = name;

  // Icons on screen follow these by themselves (exercises.js: paintGroup)
  const groups = Object.keys(GROUP_DEFAULTS);
  groups.forEach((id) => document.documentElement.style.setProperty(`--group-${id}`, accentColor(groupColour(id))));
  $("groupDots").replaceChildren(
    ...groups.map((id) => {
      const dot = document.createElement("span");
      dot.style.background = `var(--group-${id})`;
      return dot;
    }),
  );
  if ($("groupColoursDialog").open) renderGroupColours();
}

$("swatches").replaceChildren(
  ...ACCENTS.map((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "swatch";
    button.dataset.accent = item.id;
    button.title = item.name;
    button.setAttribute("aria-label", item.name);
    button.style.setProperty("--swatch", item.color);
    button.innerHTML = `<span class="swatch-dot" aria-hidden="true"></span><span class="swatch-name">${item.name}</span>`;
    button.addEventListener("click", () => {
      setPreferences(colourTarget ? { groupColours: { ...groupColours, [colourTarget]: item.id } } : { accent: item.id });
      // Let the ring show on the new colour, then close
      setTimeout(() => $("colourDialog").close(), 260);
    });
    return button;
  }),
);

applyAccent();

// group: one of MUSCLE_GROUPS, or null for the app's own colour
function openPalette(group = null) {
  colourTarget = group?.id || null;
  $("colourTitle").textContent = group ? group.name : "Colour";
  $("colourHint").textContent = group ? "The icons of these exercises take this colour." : "Buttons, the menu and charts take this colour.";
  applyAccent();
  openSheet($("colourDialog"));
  $("swatches").querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "center" });
}

$("openColours").addEventListener("click", () => openPalette());

function renderGroupColours() {
  $("groupColourList").replaceChildren(
    ...MUSCLE_GROUPS.map((group) => {
      const swatch = el("span", { className: "current-swatch", ariaHidden: "true" });
      swatch.style.background = `var(--group-${group.id})`;
      const name = ACCENTS.find((item) => item.id === groupColour(group.id)).name;
      return el(
        "button",
        { type: "button", className: "setting setting-button", onclick: () => openPalette(group) },
        el("span", { className: "group-colour-name" }, iconBadge(group), group.name),
        el("span", { className: "setting-value" }, swatch, el("span", { className: "muted", textContent: name }), icon(ICONS.chevron)),
      );
    }),
  );
  $("resetGroupColours").hidden = !Object.keys(groupColours).length;
}

$("openGroupColours").addEventListener("click", () => {
  renderGroupColours();
  openSheet($("groupColoursDialog"));
});

$("resetGroupColours").addEventListener("click", () => setPreferences({ groupColours: {} }));

// ---------- Saving preferences ----------

// settings: { unit, distanceUnit, accent, groupColours, gyms } (any of them)
// Body: height and weight measurements over time (Profile, Progress).
// Kept with the settings: { heightCm, weights: [{ date: "2026-12-26", kg }] }
function normalizeBody(raw) {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      value = null;
    }
  }
  const heightCm = Number(value?.heightCm);
  const weights = (Array.isArray(value?.weights) ? value.weights : [])
    .filter((entry) => /^\d{4}-\d{2}-\d{2}$/.test(entry?.date) && Number.isFinite(entry?.kg) && entry.kg > 0)
    .map((entry) => ({ date: entry.date, kg: entry.kg }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return { heightCm: heightCm > 0 ? heightCm : null, weights };
}

let bodyData = normalizeBody(store.get("body"));

const todayDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const latestWeight = () => bodyData.weights.at(-1) || null;

// One weight per day: a new one for the same day replaces it
function setBody(changes) {
  const next = { ...bodyData, ...changes };
  setPreferences({ body: next });
}

function setPreferences(settings, { save = true } = {}) {
  if (settings.unit === "kg" || settings.unit === "lb") unit = settings.unit;
  if (settings.distanceUnit === "km" || settings.distanceUnit === "mi") distanceUnit = settings.distanceUnit;
  if (ACCENTS.some((item) => item.id === settings.accent)) accent = settings.accent;
  store.set("unit", unit);
  store.set("distanceUnit", distanceUnit);
  store.set("accent", accent);
  if ("groupColours" in settings) {
    groupColours = normalizeGroupColours(settings.groupColours);
    store.set("groupColours", JSON.stringify(groupColours));
  }
  if ("gyms" in settings) {
    gyms = normalizeGyms(settings.gyms);
    store.set("gyms", JSON.stringify(gyms));
  }
  if ("body" in settings) {
    bodyData = normalizeBody(settings.body);
    store.set("body", JSON.stringify(bodyData));
  }
  renderUnit();
  renderBody();
  applyAccent();
  if (save) saveSettings();
  if (typeof onUnitChange === "function") onUnitChange(); // workouts.js / session.js
}

function renderUnit() {
  document.querySelectorAll("#unitSwitch [data-unit]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.unit === unit));
  });
  document.querySelectorAll("#distanceSwitch [data-unit]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.unit === distanceUnit));
  });
}

$("unitSwitch").addEventListener("click", (event) => {
  const button = event.target.closest("[data-unit]");
  if (button) setPreferences({ unit: button.dataset.unit });
});

$("distanceSwitch").addEventListener("click", (event) => {
  const button = event.target.closest("[data-unit]");
  if (button) setPreferences({ distanceUnit: button.dataset.unit });
});

// Settings are kept on this device and in the account (jim.user_settings), so
// they follow you to other devices
async function loadSettings() {
  const { data, error } = await sb.from("user_settings").select("settings").eq("user_id", user.id).maybeSingle();
  if (error) {
    if (!notSetUp(error)) console.error(error);
    return;
  }
  if (data?.settings) setPreferences(data.settings, { save: false });
}

async function saveSettings() {
  if (!user || !sb) return;
  const { error } = await sb
    .from("user_settings")
    .upsert({ user_id: user.id, settings: { unit, distanceUnit, accent, groupColours, gyms, body: bodyData }, updated_at: new Date().toISOString() });
  if (error && !notSetUp(error)) console.error(error);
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
  $("tabBar").hidden = locked;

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
    setAuthMessage("Logging in…");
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
    setAuthMessage("Creating account…");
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
  if (!confirm("Log out of jim? This logs you out of drinq and traq on this device too.")) return;
  const { error } = await sb.auth.signOut();
  if (error) showToast(error.message);
});

// ---------- Pill menu ----------

const VIEWS = ["social", "progress", "home", "workouts", "profile"];
let currentView = "home";
const scrollPositions = {}; // where you were on each page

function showView(name) {
  if (!VIEWS.includes(name)) name = "home";
  scrollPositions[currentView] = $("app").scrollTop;
  currentView = name;
  VIEWS.forEach((view) => ($(`${view}View`).hidden = view !== name));

  const tabs = [...document.querySelectorAll(".tab")];
  tabs.forEach((tab) => {
    const active = tab.dataset.view === name;
    tab.classList.toggle("active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  $("tabBar").style.setProperty("--tab-index", String(tabs.findIndex((tab) => tab.dataset.view === name)));

  // The address remembers the page, so a reload stays there
  history.replaceState(null, "", name === "home" ? location.pathname : `#${name}`);
  if (name === "profile") renderProfile();
  if (name === "home" || name === "social") {
    renderHome();
    if (typeof loadSocial === "function") loadSocial(); // anything new?
  }
  if (typeof renderBanner === "function") renderBanner(); // session.js
  if (name === "workouts" && typeof renderWorkouts === "function") renderWorkouts(); // workouts.js
  if (name === "progress" && typeof renderProgress === "function") renderProgress(); // progress.js
  $("app").scrollTop = scrollPositions[name] || 0; // main scrolls, not the page (style.css)
}

$("tabBar").addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (!tab) return;
  if (tab.dataset.view !== currentView) showView(tab.dataset.view);
  else $("app").scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
});

// ---------- Home and Social ----------
// The feed and your friends: social.js. Each only draws when its page is open.

function renderHome() {
  if (!user || typeof renderFeed !== "function") return;
  renderFeed();
  renderFriends();
}

const memberNoteText = () =>
  memberStatus === "rejected"
    ? "This account wasn't approved."
    : "Your account is waiting for approval. You can look around, but saving starts once it's approved.";


// ---------- Profile ----------

function renderProfile() {
  if (!user) return;
  const name = displayName();
  if (typeof avatar === "function") $("profileAvatar").replaceChildren(avatar({ username: name, avatar_url: avatarUrl }, "large")); // social.js
  $("profileUsername").textContent = username || "Choose one";
  $("profileName").textContent = name;
  $("profileEmail").textContent = user.email || "";
  $("profileNote").hidden = !memberStatus || memberStatus === "approved";
  $("profileNote").textContent = memberNoteText();
  renderUnit();
  renderBody();
  checkConnection();
}

// ---------- BMI ----------
// The scale runs from 14 to 40; the coloured bands are the usual ranges:
// under 16 and 30+ red, 16–18.5 and 25–30 orange, 18.5–25 green.
const BMI_MIN = 14;
const BMI_MAX = 40;

const currentBmi = () => {
  const last = latestWeight();
  return last && bodyData.heightCm ? last.kg / (bodyData.heightCm / 100) ** 2 : null;
};

function bmiInfo(bmi) {
  if (bmi < 16) return { tone: "bad", label: "Dangerously low. Eat more, starting today" };
  if (bmi < 18.5) return { tone: "warn", label: "Too low. Time to eat and build muscle" };
  if (bmi < 25) return { tone: "good", label: "Great!" };
  if (bmi < 30) return { tone: "warn", label: "Too high. Time to turn it around" };
  return { tone: "bad", label: "Dangerously high. Start changing it today" };
}

const bmiPercent = (value) => Math.min(Math.max(((value - BMI_MIN) / (BMI_MAX - BMI_MIN)) * 100, 2), 98);

// The number in its colour, a label, and a coloured bar with a marker
function bmiGauge(bmi) {
  const { tone, label } = bmiInfo(bmi);
  const value = (Math.round(bmi * 10) / 10).toFixed(1);
  const wrap = document.createElement("div");
  wrap.className = `bmi tone-${tone}`;
  wrap.innerHTML = `
    <div class="bmi-head">
      <span class="bmi-value">${value}</span>
      <span class="bmi-text"><span class="bmi-label">${label}</span><span class="muted small">BMI · great is 18.5–25</span></span>
    </div>
    <div class="bmi-track" role="img" aria-label="BMI ${value}: ${label.replace("!", "")}. Great is 18.5 to 25.">
      <span class="bmi-marker"></span>
    </div>
    <div class="bmi-scale" aria-hidden="true">
      ${[18.5, 25, 30].map((mark) => `<span style="left: ${bmiPercent(mark)}%">${mark}</span>`).join("")}
    </div>`;
  const marker = wrap.querySelector(".bmi-marker");
  // Slide in from the left edge to the value
  marker.style.left = "2%";
  requestAnimationFrame(() => requestAnimationFrame(() => (marker.style.left = `${bmiPercent(bmi)}%`)));
  return wrap;
}

// Profile → Body: height and today's weight
function renderBody() {
  const height = $("heightInput");
  const weight = $("weightInput");
  if (!height || !weight) return;
  if (document.activeElement !== height) height.value = bodyData.heightCm ? String(bodyData.heightCm) : "";
  const last = latestWeight();
  if (document.activeElement !== weight) weight.value = last ? formatWeight(last.kg) : "";
  $("weightUnit").textContent = unit;
  const bmi = currentBmi();
  $("bmiRow").hidden = !bmi;
  if (bmi) $("bmiProfile").replaceChildren(bmiGauge(bmi));
  $("weightNote").textContent = last
    ? `Last measured ${new Date(`${last.date}T12:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
    : "Your weight today";
  if (typeof renderProgress === "function" && currentView === "progress") renderProgress();
}

function saveBodyField(input, read, apply) {
  const text = input.value.trim();
  if (!text) return;
  const value = read(text);
  input.classList.toggle("invalid", value === undefined || value === null);
  if (value === undefined || value === null) return;
  apply(value);
}

$("heightInput").addEventListener("change", (event) =>
  saveBodyField(
    event.target,
    (text) => {
      const cm = Number(text.replace(",", "."));
      return Number.isFinite(cm) && cm >= 50 && cm <= 260 ? Math.round(cm * 10) / 10 : undefined;
    },
    (cm) => setBody({ heightCm: cm }),
  ),
);

$("weightInput").addEventListener("change", (event) =>
  saveBodyField(
    event.target,
    (text) => {
      const kg = parseWeight(text);
      return kg && kg >= 20 && kg <= 400 ? kg : undefined;
    },
    (kg) => addWeight(todayDate(), kg),
  ),
);

// A weight for a day (replaces that day's)
function addWeight(date, kg) {
  const weights = bodyData.weights.filter((entry) => entry.date !== date);
  weights.push({ date, kg });
  setBody({ weights });
}

function removeWeight(date) {
  setBody({ weights: bodyData.weights.filter((entry) => entry.date !== date) });
}

// Shows that the app really talks to Supabase: who is logged in, how fast
async function checkConnection() {
  const label = $("connection");
  const started = performance.now();
  const { error } = await sb.auth.getUser();
  const ms = Math.round(performance.now() - started);
  label.classList.toggle("ok", !error);
  label.classList.toggle("bad", Boolean(error));
  label.textContent = error ? `Supabase: ${error.message}` : `Connected to Supabase · ${ms} ms`;
}

// ---------- Version history (Profile → Version history) ----------
// data/changelog.json: [{ version, date, changes: [...] }], newest first.
// Each release adds its version (scripts/release.ps1 does it too).

let changelogRequest = null;

function versionEntry(entry, latest) {
  const date = entry.date
    ? new Date(`${entry.date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : "";
  const head = document.createElement("div");
  head.className = "version-head";
  head.append(
    Object.assign(document.createElement("span"), { className: "version-name", textContent: entry.version === "unreleased" ? "Coming next" : entry.version }),
  );
  if (latest) head.append(Object.assign(document.createElement("span"), { className: "version-latest", textContent: "Latest" }));
  head.append(Object.assign(document.createElement("span"), { className: "muted version-date", textContent: date }));

  const changes = document.createElement("ul");
  changes.className = "version-changes";
  (entry.changes?.length ? entry.changes : ["Small fixes"]).forEach((text) => {
    changes.append(Object.assign(document.createElement("li"), { textContent: text }));
  });

  const item = document.createElement("div");
  item.className = "version-entry";
  item.append(head, changes);
  return item;
}

function renderVersionHistory() {
  changelogRequest ||= fetch("./data/changelog.json", { cache: "no-cache" })
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
    .then((entries) => {
      const firstReleased = entries.findIndex((entry) => entry.version !== "unreleased");
      $("versionList").replaceChildren(...entries.map((entry, index) => versionEntry(entry, index === firstReleased)));
    })
    .catch((error) => {
      console.error("Could not load the version history:", error);
      $("versionList").textContent = "Could not load the version history.";
      changelogRequest = null; // try again next time
    });
}

$("openVersions").addEventListener("click", () => {
  renderVersionHistory();
  openSheet($("versionDialog"));
  $("versionDialog").scrollTop = 0;
});

// ---------- Sheets ----------

// Opens a sheet without putting the focus on its first button (browsers do that
// by themselves, and then the X lights up). Tab still goes to the buttons.
function openSheet(dialog) {
  dialog.tabIndex = -1;
  dialog.showModal();
  dialog.focus({ preventScroll: true });
}

// Pull a sheet down to close it, from the top of what's in it (the same as in
// drinq). It resists at first and springs back; pulled far enough it follows
// your finger, and closes when you let go. A quick, firm flick closes it too.
// Not the full-screen ones: they have their own buttons.
function pullToClose(dialog) {
  const CLOSE_AT = 150; // px your finger moves
  const RESISTANCE = 0.45; // until then the sheet moves less than half as far
  const FLICK = 0.9; // px per ms
  const FLICK_AT = 60; // px
  let start = null; // where the finger went down
  let last = null; // the latest moves, for the speed
  let pulled = 0; // by your finger
  let closing = false;
  const shown = () => (pulled < CLOSE_AT ? pulled * RESISTANCE : pulled - CLOSE_AT * (1 - RESISTANCE));

  const place = (y) => {
    dialog.style.transform = y ? `translateY(${y}px)` : "";
    // The page behind gets brighter the further down the sheet is
    dialog.style.setProperty("--shade", String(Math.max(0, 1 - y / innerHeight)));
  };

  // Something inside that's scrolled down scrolls back up first
  const atTop = (node) => {
    for (; node && node !== dialog; node = node.parentElement) if (node.scrollTop > 0) return false;
    return dialog.scrollTop <= 0;
  };

  function springBack() {
    dialog.classList.remove("pulling");
    if (!reduceMotion()) {
      dialog.animate([{ transform: `translateY(${shown()}px)` }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
    }
    place(0);
  }

  function slideAway(speed) {
    dialog.classList.remove("pulling");
    if (reduceMotion()) {
      dialog.close();
      return;
    }
    closing = true;
    const way = innerHeight - dialog.getBoundingClientRect().top;
    dialog.style.setProperty("--shade", "0");
    const animation = dialog.animate([{ transform: `translateY(${shown()}px)` }, { transform: `translateY(${shown() + way}px)` }], {
      duration: Math.min(150, Math.max(80, way / Math.max(speed, 0.1))),
      fill: "forwards",
    });
    animation.onfinish = () => {
      dialog.close();
      animation.cancel();
    };
  }

  // However it closed: next time it starts in its place
  dialog.addEventListener("close", () => {
    closing = false;
    start = null;
    pulled = 0;
    dialog.classList.remove("pulling");
    place(0);
  });

  dialog.addEventListener("touchstart", (event) => {
    if (event.touches.length > 1 && pulled) springBack();
    const typing = event.target.closest("input, textarea, select");
    start = event.touches.length === 1 && innerWidth <= 600 && !closing && !typing && atTop(event.target) ? event.touches[0] : null;
    last = start ? [{ y: start.clientY, time: event.timeStamp }] : null;
    pulled = 0;
  }, { passive: true });

  dialog.addEventListener("touchmove", (event) => {
    if (!start) return;
    const touch = event.touches[0];
    const down = touch.clientY - start.clientY;
    if (!pulled && (down <= 0 || Math.abs(touch.clientX - start.clientX) > down || !event.cancelable)) {
      // Reading on or a sideways move: not a pull
      if (Math.abs(down) > 6 || !event.cancelable) start = null;
      return;
    }
    event.preventDefault(); // the sheet moves, not its contents
    pulled = Math.max(down, 0.1);
    last = [...last.filter((move) => event.timeStamp - move.time < 100), { y: touch.clientY, time: event.timeStamp }];
    dialog.classList.add("pulling");
    place(shown());
  }, { passive: false });

  dialog.addEventListener("touchend", (event) => {
    if (start && pulled) {
      const time = event.timeStamp - last[0].time;
      const speed = time > 0 ? (event.changedTouches[0].clientY - last[0].y) / time : 0;
      if (pulled > CLOSE_AT || (speed > FLICK && pulled > FLICK_AT)) slideAway(speed);
      else springBack();
    }
    start = null;
    pulled = 0;
  });

  dialog.addEventListener("touchcancel", () => {
    if (pulled) springBack();
    start = null;
    pulled = 0;
  });
}
document.querySelectorAll("dialog.sheet:not(.full)").forEach(pullToClose);

// ---------- Toast ----------

let toastTimer;
function showToast(text) {
  const toast = $("toast");
  toast.textContent = text;
  clearTimeout(toastTimer);
  // Shown again, so it's above a sheet that opened since
  if (toast.matches(":popover-open")) toast.hidePopover();
  toast.showPopover();
  toastTimer = setTimeout(() => toast.hidePopover(), 2600);
}

// ---------- Start ----------

const RUNNING_VERSION = new URL(document.currentScript?.src || location.href).searchParams.get("v") || "";
$("appVersion").textContent = /^\d+\.\d+\.\d+$/.test(RUNNING_VERSION) ? `v${RUNNING_VERSION}` : "";

// Just updated? Say so, once
const isNewer = (a, b) => a.localeCompare(b, "en", { numeric: true }) > 0;
if (RUNNING_VERSION) {
  const before = store.get("version");
  if (before && isNewer(RUNNING_VERSION, before)) showToast(`Updated to v${RUNNING_VERSION}`);
  store.set("version", RUNNING_VERSION);
}

// New versions load by themselves when you open jim or come back to it. Not
// while you're typing or a sheet is open: then the next time
const isBusy = () =>
  !user || authMode !== "login" || Boolean(document.querySelector("dialog[open]")) || ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName);

let checkingVersion = false;
async function updateApp() {
  if (checkingVersion || !RUNNING_VERSION || isBusy()) return;
  checkingVersion = true;
  try {
    const entries = await fetch("./data/changelog.json", { cache: "no-cache" }).then((response) => (response.ok ? response.json() : []));
    const latest = entries.find((entry) => entry.version !== "unreleased")?.version.replace("v", "");
    if (!latest || !isNewer(latest, RUNNING_VERSION)) return;
    // Straight from the server, which also replaces the page in the phone's
    // cache. Only go on when it really is the new one
    const response = await fetch(location.pathname, { cache: "reload" });
    if (!response.ok || !(await response.text()).includes(`app.js?v=${latest}"`) || isBusy()) return;

    // Never in circles: a reload, then a new address the cache can't know, then stop
    const [version, times] = (sessionStorage.getItem("jim.update") || "").split(" ");
    const tries = version === latest ? Number(times) : 0;
    if (tries >= 2) return;
    sessionStorage.setItem("jim.update", `${latest} ${tries + 1}`);
    if (tries === 0) location.reload();
    else location.replace(`${location.pathname}?update=${latest}${location.hash}`);
  } catch (error) {
    console.warn("Could not look for a new version:", error); // offline: the next time
  } finally {
    checkingVersion = false;
  }
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateApp();
});
// Safari brings a page back from memory without starting it again
addEventListener("pageshow", (event) => {
  if (event.persisted) updateApp();
});

let sessionUserId = null; // the account the data below was loaded for

async function onSession(session) {
  user = session?.user || null;
  if (!user) {
    memberStatus = null;
    username = null;
    avatarUrl = null;
    sessionUserId = null;
    if (typeof resetWorkouts === "function") resetWorkouts(); // workouts.js
    if (typeof resetSessions === "function") resetSessions(); // session.js
    if (typeof resetSocial === "function") resetSocial(); // social.js
    render();
    return;
  }
  render();
  renderHome();

  // Token refreshes also land here: load the account's data only once
  if (sessionUserId === user.id) return;
  sessionUserId = user.id;

  showView(location.hash.slice(1) || "home");
  updateApp();
  try {
    [memberStatus, username] = await Promise.all([loadMemberStatus(), loadUsername(), loadSettings()]);
  } catch (error) {
    console.error(error);
  }
  renderHome();
  if (currentView === "profile") renderProfile();
  if (typeof loadWorkouts === "function") loadWorkouts(); // workouts.js
  if (typeof loadSessions === "function") loadSessions(); // session.js
  if (typeof loadSocial === "function") loadSocial(); // social.js
}

renderUnit();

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
