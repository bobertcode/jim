// Gyms: where you trained. You choose the place after Finish (or later, from
// History); it's kept in the workout itself (jim.sessions.gym), so it stays
// when you remove a gym from your list. Your list: settings.gyms (app.js).
//
// A gym: { id, name, area, address, lat, lon }. Home is just a name; nothing
// about where it is gets saved.
//
// The search asks Photon (photon.komoot.io), a free search for OpenStreetMap.
// Only the words you type are sent, and (to find places near you) roughly
// where your saved gyms are.

const HOME_GYM = { id: "home", name: "Home" };
const PLACE_SEARCH = "https://photon.komoot.io/api/";
const SPORT_TAGS = ["leisure:fitness_centre", "leisure:sports_centre", "leisure:fitness_station", "sport"];

ICONS.pin = "M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z";
ICONS.home = "M3 11.5 12 4l9 7.5M5 10v10h14V10";

const gymIcon = (gym) => icon(gym.id === "home" ? ICONS.home : ICONS.pin);

// "Clever fit, Charlottenburg": the area tells branches of a chain apart
const gymLabel = (gym) => (gym.area && !gym.name.toLowerCase().includes(gym.area.toLowerCase()) ? `${gym.name}, ${gym.area}` : gym.name);

// How often you trained at each gym, most often first: [{ gym, count }]
function gymCounts() {
  const counts = new Map();
  sessions.forEach((session) => {
    if (!session.gym?.id) return;
    const entry = counts.get(session.gym.id) || { gym: session.gym, count: 0 };
    entry.count += 1;
    counts.set(session.gym.id, entry);
  });
  return [...counts.values()].sort((a, b) => b.count - a.count);
}

// Your gyms, the one you use most first; Home is always there
function myGyms() {
  const count = new Map(gymCounts().map((entry) => [entry.gym.id, entry.count]));
  return [...gyms, HOME_GYM].sort((a, b) => (count.get(b.id) || 0) - (count.get(a.id) || 0));
}

function rememberGym(gym) {
  if (gym.id !== "home" && !gyms.some((item) => item.id === gym.id)) setPreferences({ gyms: [...gyms, gym] });
}

// ---------- A workout's place (the summary) ----------

async function setSessionGym(session, gym) {
  const before = session.gym || null;
  session.gym = gym;
  renderSummaryGym(session);
  const { error } = await sb.from("sessions").update({ gym }).eq("id", session.id);
  if (error) {
    console.error(error);
    session.gym = before;
    showToast(`Could not save the place: ${error.message}`);
  }
  if (summaryShown === session) renderSummaryGym(session);
  renderSessionParts();
}

function renderSummaryGym(session) {
  const chosen = session.gym;
  const list = myGyms();
  // A place that's no longer in your list still belongs to this workout
  if (chosen && !list.some((gym) => gym.id === chosen.id)) list.unshift(chosen);
  $("summaryGymTitle").textContent = chosen ? "Where you trained" : "Where did you train?";
  $("summaryGyms").replaceChildren(
    ...list.map((gym) => {
      const on = gym.id === chosen?.id;
      const chip = el(
        "button",
        { type: "button", className: "chip", onclick: () => setSessionGym(session, on ? null : gym) },
        icon(on ? ICONS.check : gym.id === "home" ? ICONS.home : ICONS.pin),
        el("span", { textContent: gymLabel(gym) }),
      );
      chip.setAttribute("aria-pressed", String(on));
      return chip;
    }),
    el(
      "button",
      { type: "button", className: "chip chip-add", ariaHasPopup: "dialog", onclick: () => openGymPicker((gym) => setSessionGym(session, gym)) },
      icon("M12 5v14M5 12h14"),
      el("span", { textContent: gyms.length ? "Another gym" : "Find your gym" }),
    ),
  );
}

// ---------- The gym sheet: your list, and the search ----------

let onGymPicked = null; // null = opened from Profile, to manage the list
let gymSearchTimer;
let gymSearch = null; // the running search, to stop it when you type on

function openGymPicker(onPick = null) {
  onGymPicked = onPick;
  $("gymTitle").textContent = onPick ? "Choose a gym" : "My gyms";
  $("gymSearch").value = "";
  renderGymList();
  $("gymDialog").showModal();
}

$("openGyms").addEventListener("click", () => openGymPicker());

function pickGym(gym) {
  const isNew = gym.id !== "home" && !gyms.some((item) => item.id === gym.id);
  rememberGym(gym);
  if (onGymPicked) {
    $("gymDialog").close();
    onGymPicked(gym);
    return;
  }
  $("gymSearch").value = "";
  renderGymList();
  showToast(isNew ? `“${gym.name}” added.` : `“${gym.name}” is already in your list.`);
}

const gymText = (gym) =>
  el("span", { className: "gym-text" }, el("span", { textContent: gymLabel(gym) }), gym.address ? el("span", { className: "muted small", textContent: gym.address }) : null);

const gymOption = (gym) => el("button", { type: "button", className: "gym-row", onclick: () => pickGym(gym) }, gymIcon(gym), gymText(gym));

function renderGymList() {
  clearTimeout(gymSearchTimer);
  gymSearch?.abort();
  const rows = onGymPicked
    ? myGyms().map(gymOption)
    : gyms.map((gym) =>
        el(
          "div",
          { className: "gym-row" },
          gymIcon(gym),
          gymText(gym),
          el(
            "button",
            {
              type: "button",
              className: "icon-button gym-remove",
              ariaLabel: `Remove ${gymLabel(gym)} from your gyms`,
              onclick: () => {
                setPreferences({ gyms: gyms.filter((item) => item.id !== gym.id) });
                renderGymList();
                showToast(`“${gym.name}” removed. Your history keeps it.`);
              },
            },
            icon(ICONS.close),
          ),
        ),
      );
  $("gymList").replaceChildren(
    ...rows,
    gyms.length ? "" : el("p", { className: "muted gym-hint", textContent: "Search for your gym below, by name, street or a place nearby. For example “clever fit berlin kudamm”." }),
  );
  $("gymStatus").textContent = "";
}

$("gymSearch").addEventListener("input", (event) => {
  const query = event.target.value.trim();
  clearTimeout(gymSearchTimer);
  gymSearch?.abort();
  if (query.length < 3) {
    renderGymList();
    return;
  }
  $("gymStatus").textContent = "Searching…";
  gymSearchTimer = setTimeout(() => runGymSearch(query), 450); // once you stop typing
});

async function runGymSearch(query) {
  const search = new AbortController();
  gymSearch = search;
  let found = [];
  let failed = false;
  try {
    found = await findGyms(query, search.signal);
  } catch (error) {
    if (search.signal.aborted) return;
    console.error(error);
    failed = true;
  }
  if (search.signal.aborted) return;
  $("gymStatus").textContent = failed
    ? "The search isn't reachable right now. You can still add the name."
    : found.length
      ? `${found.length} ${found.length === 1 ? "place" : "places"} found`
      : "Nothing found. Try the street or the city, or just add the name.";
  const own = { id: `own:${query.toLowerCase()}`, name: query.slice(0, 80) };
  $("gymList").replaceChildren(
    ...found.map(gymOption),
    el("button", { type: "button", className: "gym-row gym-own", onclick: () => pickGym(own) }, icon("M12 5v14M5 12h14"), el("span", { className: "gym-text", textContent: `Add “${own.name}” without an address` })),
  );
  $("gymList").scrollTop = 0;
}

// ---------- Search ----------

async function askPhoton(query, { near, sport = true, limit = 15, signal }) {
  const url = new URL(PLACE_SEARCH);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", limit);
  if (near) {
    url.searchParams.set("lat", near.lat);
    url.searchParams.set("lon", near.lon);
    url.searchParams.set("zoom", near.zoom);
  }
  if (sport) SPORT_TAGS.forEach((tag) => url.searchParams.append("osm_tag", tag));
  const response = await fetch(url, { signal, referrerPolicy: "origin" });
  if (!response.ok) throw new Error(`Place search: HTTP ${response.status}`);
  return (await response.json()).features || [];
}

const kmBetween = (a, b) => {
  const rad = Math.PI / 180;
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  return Math.hypot(x, (b.lat - a.lat) * rad) * 6371;
};

const toGym = ({ properties: p, geometry }) => ({
  id: `osm:${p.osm_type}${p.osm_id}`,
  name: String(p.name || p.street || "").slice(0, 80),
  area: p.district || p.city || "",
  address: [[p.street, p.housenumber].filter(Boolean).join(" "), p.city].filter(Boolean).join(", "),
  lat: geometry.coordinates[1],
  lon: geometry.coordinates[0],
});

// "clever fit berlin kudamm": a gym's entry rarely names the landmark next to
// it. So besides the plain search, the last words are looked up as a place,
// and the first words are searched around it.
async function findGyms(text, signal) {
  const query = text.replace(/ku['’´`]?\s?damm/gi, "Kurfürstendamm");
  const words = query.split(/\s+/);
  const home = gyms.find((gym) => gym.lat);
  const nearHome = home && { lat: home.lat.toFixed(1), lon: home.lon.toFixed(1), zoom: 10 }; // about 10 km exact

  const aroundPlace = async () => {
    if (words.length < 2) return [];
    const tail = words.length > 3 ? 2 : 1;
    const [place] = await askPhoton(words.slice(-tail).join(" "), { near: nearHome, sport: false, limit: 1, signal });
    if (!place) return [];
    const [lon, lat] = place.geometry.coordinates;
    const found = await askPhoton(words.slice(0, -tail).join(" "), { near: { lat, lon, zoom: 14 }, signal });
    return found
      .map(toGym)
      .map((gym) => ({ gym, km: kmBetween({ lat, lon }, gym) }))
      .filter((item) => item.km < 15)
      .sort((a, b) => a.km - b.km)
      .map((item) => item.gym);
  };

  const results = await Promise.allSettled([aroundPlace(), askPhoton(query, { near: nearHome, signal }).then((list) => list.map(toGym))]);
  if (results.every((result) => result.status === "rejected")) throw results[0].reason;
  let list = results.flatMap((result) => result.value || []);
  // No sports place by that name: anything with a name (a park, a hotel gym)
  if (!list.length) list = (await askPhoton(query, { near: nearHome, sport: false, limit: 8, signal })).map(toGym);

  const seen = new Set();
  return list
    .filter((gym) => {
      const key = `${gym.name}|${gym.address}`.toLowerCase();
      return gym.name && !seen.has(key) && seen.add(key);
    })
    .slice(0, 12);
}

// ---------- Progress: where you train ----------

function renderGymProgress() {
  const counts = gymCounts();
  const placed = counts.reduce((sum, entry) => sum + entry.count, 0);
  const missing = sessions.length - placed;
  $("gymProgress").hidden = !sessions.length;
  if (!placed) {
    $("gymBars").replaceChildren(el("p", { className: "chart-empty muted small", textContent: "Choose a place when you finish a workout, or open one in your history to add it." }));
    return;
  }
  const top = counts[0];
  $("gymBars").replaceChildren(
    el(
      "p",
      { className: "gym-lead" },
      counts.length === 1 ? "Always at " : counts[1].count === top.count ? "Most often at " : "Mostly at ",
      el("strong", { textContent: gymLabel(top.gym) }),
    ),
    ...counts.map(({ gym, count }) => {
      const fill = el("span", { className: "group-bar-fill" });
      fill.style.width = `${(count / top.count) * 100}%`;
      return el(
        "div",
        { className: "place-row" },
        el("span", { className: "place-name", textContent: gymLabel(gym) }),
        el("span", { className: "muted small", textContent: `${count} ${count === 1 ? "workout" : "workouts"}` }),
        el("span", { className: "group-bar", ariaHidden: "true" }, fill),
      );
    }),
    missing ? el("p", { className: "muted small group-total", textContent: `${missing} ${missing === 1 ? "workout has" : "workouts have"} no place yet. Open one in your history to add it.` }) : "",
  );
}
