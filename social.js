// Home: a feed of your own workouts and the ones your friends posted. Yours
// are only visible to you until you post them (here, or in the summary).
// Social: your friends, friend requests and new sign-ups.
//
// Friends, usernames, pictures and sign-up approval are traq's: one list for
// both apps (traq.friendships, traq.profiles, traq.members). The database
// decides who sees what (supabase/schema.sql, Social); this file only shows it.

const FEED_PAGE = 20;
const PERSON_FIELDS = "id, username, avatar_url";

const newSocial = () => ({
  loaded: false,
  failed: "", // why loading didn't work
  friendships: [], // [{ requester, addressee, status }]
  people: new Map(), // user id → { id, username, avatar_url }
  posts: [], // jim.feed(), newest first
  more: false, // there are older posts
  shown: FEED_PAGE, // how many cards the feed shows
  results: null, // username search (null = no search)
  searchId: 0,
  personId: null, // whose profile is open
  admin: false,
  members: [], // admins: every sign-up
});
let social = newSocial();

const shared = () => sb.schema(CONFIG.membersSchema); // traq's tables

function resetSocial() {
  social = newSocial();
  $("friendSearch").value = "";
  renderSocialBadge();
}

// Runs a Supabase call; true when it worked, else says what went wrong
async function attempt(action, message) {
  try {
    const { error } = await action();
    if (error) throw error;
    return true;
  } catch (error) {
    console.error(error);
    showToast(`${message} ${error.message || ""}`.trim());
    return false;
  }
}

const withData = async (request) => {
  const { data, error } = await request;
  if (error) throw error;
  return data || [];
};

// ---------- Loading ----------

const otherOf = (friendship) => (friendship.requester === user.id ? friendship.addressee : friendship.requester);
const personOf = (id) => (id === user.id ? { id, username, avatar_url: avatarUrl } : social.people.get(id) || { id });
const personName = (person) => person.username || "No username yet";

// "friend" | "sent" (you asked) | "received" (they asked) | "none"
function relationTo(id) {
  const friendship = social.friendships.find((item) => otherOf(item) === id);
  if (!friendship) return "none";
  if (friendship.status === "accepted") return "friend";
  return friendship.requester === user.id ? "sent" : "received";
}

const friendIds = () => social.friendships.filter((item) => item.status === "accepted").map(otherOf);

async function loadPeople(ids) {
  const wanted = [...new Set(ids)].filter((id) => id !== user.id);
  if (!wanted.length) return;
  const people = await withData(shared().from("profiles").select(PERSON_FIELDS).in("id", wanted));
  people.forEach((person) => social.people.set(person.id, person));
}

const onlyDone = (exercises) =>
  exercises.map((exercise) => ({ ...exercise, sets: exercise.sets.filter((set) => set.done) })).filter((exercise) => exercise.sets.length);

// What a friend saved is checked once here; a broken post is left out
function readPosts(rows) {
  return rows.flatMap((row) => {
    try {
      const exercises = onlyDone(row.exercises.map(normalizeExercise).map((exercise) => ({ ...exercise, name: String(exercise.name) })));
      return [{ ...row, exercises }];
    } catch (error) {
      console.error("Skipped a post:", error);
      return [];
    }
  });
}

async function loadFeed({ before = null, person = null } = {}) {
  const rows = await withData(sb.rpc("feed", { posted_before: before, person, max_rows: FEED_PAGE }));
  return { posts: readPosts(rows), more: rows.length === FEED_PAGE };
}

async function loadMembers() {
  const admin = await withData(shared().from("admins").select("user_id").eq("user_id", user.id));
  social.admin = admin.length > 0;
  social.members = social.admin ? await withData(shared().rpc("list_members")) : [];
}

// Everything for Home, Social and the number on the Social tab
let socialLoading = null;
function loadSocial() {
  if (!sb || !user || memberStatus !== "approved") return Promise.resolve();
  socialLoading ||= (async () => {
    const mine = social; // logging out meanwhile starts a new one
    try {
      const [friendships, feed] = await Promise.all([
        withData(shared().from("friendships").select("requester, addressee, status")),
        loadFeed(),
        loadMembers(),
      ]);
      if (mine !== social) return;
      social.friendships = friendships;
      await loadPeople(friendships.map(otherOf));
      if (mine !== social) return;
      // Older pages you already opened stay
      const last = feed.posts.at(-1)?.posted_at;
      const older = feed.more && last ? social.posts.filter((post) => post.posted_at < last) : [];
      social.posts = [...feed.posts, ...older];
      if (!older.length) social.more = feed.more;
      social.loaded = true;
      social.failed = "";
    } catch (error) {
      console.error(error);
      if (mine === social) social.failed = error.message || "Unknown error";
    }
  })().finally(() => {
    socialLoading = null;
    renderSocialBadge();
    renderHome();
  });
  return socialLoading;
}

const waitingMembers = () => social.members.filter((member) => member.status === "pending");
const sentRequests = () => social.friendships.filter((item) => item.status === "pending" && item.requester === user?.id);
const receivedRequests = () => social.friendships.filter((item) => item.status === "pending" && item.addressee === user?.id);

function renderSocialBadge() {
  const count = user ? receivedRequests().length + waitingMembers().length : 0;
  $("socialBadge").hidden = count === 0;
  $("socialBadge").textContent = String(count);
  document.querySelector('.tab[data-view="social"]').setAttribute("aria-label", count ? `Social, ${count} waiting for you` : "Social");
  const waiting = waitingMembers().length;
  $("openSignups").hidden = !social.admin;
  $("signupCount").textContent = waiting ? `${waiting} waiting` : "None waiting";
}

// Back in the app: anything new?
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && user) loadSocial();
});

// ---------- The page ----------

// One of your workouts as a card, posted or not
const ownPost = (session) => ({ ...session, user_id: user.id, place: session.gym ? gymLabel(session.gym) : null, exercises: onlyDone(session.exercises) });

// Your workouts and your friends' posts together, newest first
function feedItems() {
  const own = new Set(sessions.map((session) => session.id));
  const time = (item) => new Date(item.posted_at || item.ended_at).getTime();
  // Older posts not loaded yet: your workouts from back then wait for them
  const from = social.more ? time(social.posts.at(-1)) : 0;
  return [...social.posts.filter((post) => !own.has(post.id)), ...sessions.map(ownPost)].filter((item) => time(item) >= from).sort((a, b) => time(b) - time(a));
}

// The note, "Loading…" or the content of a page; true when the content shows
function pageReady(page, ready, extraNote = "") {
  const approved = memberStatus === "approved";
  const note = memberStatus && !approved ? memberNoteText() : social.failed ? `Could not load your friends: ${social.failed}` : extraNote;
  const show = approved && ready && (social.loaded || Boolean(social.failed));
  $(`${page}Note`).hidden = !note;
  $(`${page}Note`).textContent = note;
  $(`${page}Content`).hidden = !show;
  $(`${page}Loading`).hidden = show || (Boolean(memberStatus) && !approved);
  return show;
}

let feedShown = ""; // what the page shows, so a refresh without news leaves it alone
function renderFeed() {
  if (currentView !== "home" || !user) return;
  // Both parts, so cards don't jump in above the ones you're reading
  if (!pageReady("home", !["idle", "loading"].includes(sessionsState))) {
    feedShown = "";
    return;
  }

  const state = JSON.stringify([social.friendships, [...social.people.values()], social.posts, social.more, social.shown, sessions, username, avatarUrl, unit, distanceUnit]);
  if (state === feedShown) return;
  feedShown = state;

  const items = feedItems();
  $("feed").replaceChildren(...items.slice(0, social.shown).map(postCard));
  $("feedMore").hidden = !social.more && items.length <= social.shown;
  $("feedEmpty").hidden = items.length > 0;
  $("feedEmptyText").textContent = friendIds().length
    ? "Finish a workout and it shows up here, next to your friends' posts."
    : "Finish a workout and it shows up here. Add friends on the Social page to see theirs too.";
}

// Social: new accounts (admins), friend requests and your friends
function renderFriends() {
  if (currentView !== "social" || !user) return;
  const needsName = memberStatus === "approved" && social.loaded && !social.failed && !username;
  $("socialUsername").hidden = !needsName;
  $("openAddFriend").hidden = memberStatus !== "approved";
  if (!pageReady("social", true, needsName ? "Choose a username so your friends can find you." : "")) return;

  const waiting = waitingMembers();
  $("socialSignups").hidden = !waiting.length;
  $("socialSignupsText").textContent = waiting.length === 1 ? "1 new account is waiting" : `${waiting.length} new accounts are waiting`;

  const fill = (box, list, people, row) => {
    $(box).hidden = !people.length;
    $(list).replaceChildren(...people.map(row));
  };
  const people = (requests) => requests.map((item) => personOf(otherOf(item)));
  const friends = friendIds()
    .map(personOf)
    .sort((a, b) => personName(a).localeCompare(personName(b)));
  fill("requestsBox", "requestList", people(receivedRequests()), personRow);
  fill("friendsBox", "friendList", friends, friendRow);
  fill("sentBox", "sentList", people(sentRequests()), personRow);
  $("friendsEmpty").hidden = Boolean(social.friendships.length) || !social.loaded;
}

$("feedMore").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    social.shown += FEED_PAGE;
    if (social.more && feedItems().length < social.shown) {
      const { posts, more } = await loadFeed({ before: social.posts.at(-1).posted_at });
      const known = new Set(social.posts.map((post) => post.id));
      social.posts.push(...posts.filter((post) => !known.has(post.id)));
      social.more = more;
    }
  } catch (error) {
    showToast(`Could not load more: ${error.message}`);
  }
  button.disabled = false;
  renderFeed();
});

// Someone's round picture, or their first letter
function avatar(person, size = "") {
  const node = el("span", { className: `avatar ${size}`.trim(), ariaHidden: "true" });
  const letter = () => node.replaceChildren(([...(person.username || "?")][0] || "?").toLocaleUpperCase());
  // Only pictures from our own storage
  if (person.avatar_url?.startsWith(`${CONFIG.supabaseUrl}/`)) {
    node.append(el("img", { alt: "", src: person.avatar_url, onerror: letter }));
  } else {
    letter();
  }
  return node;
}

// "Today, 18:41", "Yesterday, 18:41", "23 December"
function postDay(iso) {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return `Today, ${timeOfDay(iso)}`;
  if (days === 1) return `Yesterday, ${timeOfDay(iso)}`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long" });
}

function postCard(post) {
  const mine = post.user_id === user.id;
  const person = personOf(post.user_id);
  const done = totals(post.exercises, true);
  const own = mine && sessions.find((session) => session.id === post.id);

  const head = [
    avatar(person),
    el(
      "span",
      { className: "post-who" },
      el("strong", { textContent: mine ? `${personName(person)} (you)` : personName(person) }),
      el("span", { className: "muted small", textContent: [mine && !post.posted_at && "Only you", postDay(post.started_at), post.place].filter(Boolean).join(" · ") }),
    ),
  ];

  const stat = (value, label) =>
    el("div", {}, el("div", { className: "post-value", textContent: value }), el("div", { className: "muted small", textContent: label }));

  const list = el("div", { className: "summary-exercises", hidden: true });
  const count = post.exercises.length;
  const showText = `Show ${count} ${count === 1 ? "exercise" : "exercises"}`;
  const toggle = el("button", { type: "button", className: "link-button post-toggle", textContent: showText, ariaExpanded: "false" });
  toggle.onclick = () => {
    if (!list.childElementCount) list.append(...post.exercises.map(summaryExercise));
    list.hidden = !list.hidden;
    toggle.ariaExpanded = String(!list.hidden);
    toggle.textContent = list.hidden ? showText : "Hide exercises";
  };

  return el(
    "article",
    { className: "card post" },
    el(
      "div",
      { className: "post-head" },
      el("button", { type: "button", className: "post-open", onclick: () => (own ? openSummary(own) : openPerson(post.user_id)), disabled: mine && !own }, ...head),
      mine
        ? cardMenu(post.name, [
            ...(own ? [{ label: "Open workout", path: ICONS.chevron, run: () => openSummary(own) }] : []),
            ...(post.posted_at ? [{ label: "Remove post", path: ICONS.trash, danger: true, run: () => unpostWorkout(post.id) }] : []),
          ])
        : null,
    ),
    el("h3", { className: "post-name", textContent: post.name }),
    post.description ? el("p", { className: "post-text", textContent: post.description }) : null,
    count ? el("div", { className: "crew", ariaHidden: "true" }, ...crew(post.exercises)) : null,
    el(
      "div",
      { className: "post-stats" },
      stat(formatDuration(sessionDuration(post)), "duration"),
      done.kg ? stat(formatTotalWeight(done.kg), "lifted") : null,
      done.km ? stat(formatTotalDistance(done.km), "distance") : null,
      !done.kg && !done.km ? stat(String(done.sets), done.sets === 1 ? "set" : "sets") : null,
    ),
    likeLine(done, post.id),
    el(
      "div",
      { className: "post-actions" },
      count ? toggle : null,
      own && !post.posted_at ? pill("Post to friends", () => postWorkout(own)) : null,
    ),
    count ? list : null,
  );
}

// ---------- Posting (the workout's summary) ----------

function renderSummaryPost(session) {
  const posted = Boolean(session.posted_at);
  $("summaryPost").hidden = posted;
  $("summaryPostHint").hidden = posted;
  $("summaryPosted").hidden = !posted;
}

async function setPosted(id, posted_at, message) {
  const session = sessions.find((item) => item.id === id);
  if (!(await attempt(() => sb.from("sessions").update({ posted_at }).eq("id", id), message))) return false;
  if (session) session.posted_at = posted_at;
  if (summaryShown?.id === id) renderSummaryPost(summaryShown);
  if (!posted_at) social.posts = social.posts.filter((post) => post.id !== id);
  await socialLoading; // one that started before this change doesn't have it
  await loadSocial();
  return true;
}

async function postWorkout(session) {
  if (memberStatus !== "approved") return showToast("You can post once your account is approved.");
  if (!username) return openUsername(() => postWorkout(session));
  const button = $("summaryPost");
  button.disabled = true;
  if ((await saveDescription()) && (await setPosted(session.id, new Date().toISOString(), "Could not post it."))) {
    showToast(friendIds().length ? "Posted. Your friends can see it now." : "Posted. Add friends on Social so they can see it.");
  }
  button.disabled = false;
}

async function unpostWorkout(id) {
  if (!confirm("Remove this post? The workout stays in your history.")) return;
  if (await setPosted(id, null, "Could not remove the post.")) showToast("Post removed.");
}

$("summaryPost").addEventListener("click", () => summaryShown && postWorkout(summaryShown));
$("summaryUnpost").addEventListener("click", () => summaryShown && unpostWorkout(summaryShown.id));

// ---------- Friends ----------

function pill(text, action, className = "") {
  const button = el("button", { type: "button", className: `pill ${className}`.trim(), textContent: text });
  button.onclick = async () => {
    button.disabled = true;
    await action();
    button.disabled = false;
  };
  return button;
}

function relationButtons(id) {
  const buttons = {
    none: () => [pill("Add friend", () => addFriend(id), "strong")],
    sent: () => [pill("Cancel request", () => removeFriend(id, "Request cancelled."))],
    received: () => [pill("Accept", () => acceptFriend(id), "strong"), pill("Decline", () => removeFriend(id, "Request declined."))],
    friend: () => [],
  }[relationTo(id)]();
  return el("div", { className: "pills" }, ...buttons);
}

const personRow = (person) =>
  el(
    "div",
    { className: "person-row" },
    el("button", { type: "button", className: "post-open", onclick: () => openPerson(person.id) }, avatar(person), el("strong", { className: "person-name", textContent: personName(person) })),
    relationButtons(person.id),
  );

// Tap a friend for their profile and posts
const friendRow = (person) =>
  el(
    "div",
    { className: "person-row" },
    el(
      "button",
      { type: "button", className: "post-open", onclick: () => openPerson(person.id) },
      avatar(person),
      el("strong", { className: "person-name", textContent: personName(person) }),
      icon(ICONS.chevron),
    ),
  );

async function friendsChanged() {
  await socialLoading;
  await loadSocial();
  if ($("friendDialog").open) renderFriendSearch();
  if ($("personDialog").open) renderPerson();
}

async function addFriend(id) {
  if (!username) return openUsername(() => addFriend(id)); // so they know who's asking
  const ok = await attempt(async () => {
    const { error } = await shared().from("friendships").insert({ requester: user.id, addressee: id });
    return { error: error?.code === "23505" ? null : error }; // there already is one between you
  }, "Could not send the request.");
  if (ok) showToast("Friend request sent.");
  await friendsChanged();
}

async function acceptFriend(id) {
  if (await attempt(() => shared().rpc("accept_friend", { other: id }), "Could not accept the request.")) showToast("You're friends now.");
  await friendsChanged();
}

async function removeFriend(id, message) {
  const ok = await attempt(
    () => shared().from("friendships").delete().or(`and(requester.eq.${user.id},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${user.id})`),
    "Could not change that.",
  );
  if (ok) showToast(message);
  await friendsChanged();
}

// Add a friend: search by username
$("openAddFriend").addEventListener("click", () => {
  $("friendSearch").value = "";
  social.results = null;
  renderFriendSearch();
  $("friendDialog").showModal();
});

function renderFriendSearch() {
  const sent = sentRequests();
  const list = social.results || sent.map((item) => personOf(otherOf(item)));
  $("friendStatus").textContent = social.results
    ? list.length
      ? ""
      : "No one with that username."
    : sent.length
      ? "Requests you sent"
      : "Search for your friend's username. They need an approved account in jim or traq.";
  $("friendStatus").hidden = !$("friendStatus").textContent;
  $("friendResults").replaceChildren(...list.map(personRow));
}

let friendSearchTimer;
$("friendSearch").addEventListener("input", () => {
  clearTimeout(friendSearchTimer);
  friendSearchTimer = setTimeout(searchFriends, 300);
});

async function searchFriends() {
  const words = $("friendSearch").value.trim().replace(/^@/, "");
  const id = ++social.searchId;
  if (words.length < 2) {
    social.results = null;
    return renderFriendSearch();
  }
  try {
    const pattern = `%${words.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
    const people = await withData(shared().from("profiles").select(PERSON_FIELDS).ilike("username", pattern).neq("id", user.id).order("username").limit(20));
    if (id !== social.searchId) return; // you typed on
    people.forEach((person) => social.people.set(person.id, person));
    social.results = people;
    renderFriendSearch();
  } catch (error) {
    if (id === social.searchId) showToast(`Could not search: ${error.message}`);
  }
}

// ---------- Someone's profile: their posts ----------

function openPerson(id) {
  social.personId = id;
  $("personPosts").replaceChildren();
  renderPerson();
  if (!$("personDialog").open) $("personDialog").showModal();
  $("personDialog").scrollTop = 0;
}

async function renderPerson() {
  const id = social.personId;
  const person = personOf(id);
  const friend = relationTo(id) === "friend";
  $("personName").textContent = personName(person);
  $("personHead").replaceChildren(avatar(person, "large"), friend ? el("span", { className: "muted", textContent: "Friends" }) : relationButtons(id));
  $("personRemove").hidden = !friend;
  const say = (text) => $("personPosts").replaceChildren(el("p", { className: "muted", textContent: text }));
  if (!friend) return say("Their posted workouts show here once you're friends.");
  if (!$("personPosts").childElementCount) say("Loading…");
  try {
    const { posts } = await loadFeed({ person: id });
    if (id !== social.personId) return;
    if (posts.length) $("personPosts").replaceChildren(...posts.map(postCard));
    else say("No posts yet.");
  } catch (error) {
    if (id === social.personId) say(`Could not load their workouts: ${error.message}`);
  }
}

$("personRemove").addEventListener("click", async () => {
  const id = social.personId;
  if (!confirm(`Remove ${personName(personOf(id))} from your friends? This also counts for traq.`)) return;
  await removeFriend(id, "Removed from your friends.");
  $("personDialog").close();
});

// ---------- Your username ----------

let afterUsername = null; // what you were about to do
function openUsername(next = null) {
  afterUsername = next;
  $("usernameInput").value = username || "";
  $("usernameError").textContent = "";
  $("usernameDialog").showModal();
}

$("openUsername").addEventListener("click", () => openUsername());
$("socialUsername").addEventListener("click", () => openUsername());

$("usernameForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("usernameInput").value.trim();
  const problem = $("usernameError");
  if (!/^[A-Za-z0-9_.-]{2,24}$/.test(name)) {
    problem.textContent = "Use 2 to 24 letters, numbers, dots, dashes or underscores, without spaces.";
    return;
  }
  withBusy(event.currentTarget, async () => {
    const { error } = await shared().from("profiles").upsert({ id: user.id, username: name, updated_at: new Date().toISOString() });
    if (error) {
      console.error(error);
      problem.textContent = error.code === "23505" ? "That username is taken." : `Could not save it: ${error.message}`;
      return;
    }
    username = name;
    $("usernameDialog").close();
    renderHome();
    if (currentView === "profile") renderProfile();
    showToast("Username saved.");
    const next = afterUsername;
    afterUsername = null;
    next?.();
  });
});

// ---------- Sign-ups (admins) ----------

function openSignups() {
  renderSignups();
  $("signupsDialog").showModal();
  friendsChanged().then(renderSignups);
}

$("openSignups").addEventListener("click", openSignups);
$("socialSignups").addEventListener("click", openSignups);

const MEMBER_STATUS = { pending: "Waiting", approved: "Approved", rejected: "No access" };

function renderSignups() {
  const change = (member, status, message) => async () => {
    if (!(await attempt(() => shared().rpc("set_member_status", { target: member.user_id, new_status: status }), "Could not change that."))) return;
    showToast(message);
    await friendsChanged();
    renderSignups();
  };
  $("signupList").replaceChildren(
    ...social.members.map((member) => {
      const name = member.username || member.email || "Unknown";
      const date = new Date(member.requested_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
      const buttons = [];
      if (member.status !== "approved") buttons.push(pill("Approve", change(member, "approved", `${name} is approved.`), "strong"));
      if (member.status === "pending") buttons.push(pill("Decline", change(member, "rejected", `${name} was declined.`)));
      if (member.status === "approved" && member.user_id !== user.id) {
        const remove = change(member, "rejected", `${name} has no access any more.`);
        buttons.push(pill("Remove access", async () => confirm(`Remove ${name}'s access to jim and traq?`) && remove()));
      }
      return el(
        "div",
        { className: "signup-row" },
        el(
          "div",
          { className: "signup-text" },
          el("strong", { textContent: member.user_id === user.id ? `${name} (you)` : name }),
          member.username ? el("span", { className: "muted small", textContent: member.email || "" }) : null,
          el("span", { className: "muted small", textContent: `${MEMBER_STATUS[member.status] || member.status} · signed up ${date}` }),
        ),
        buttons.length ? el("div", { className: "pills" }, ...buttons) : null,
      );
    }),
  );
}
