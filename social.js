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
  comments: [], // on the loaded posts, oldest first
  reactions: [], // same; comment_id empty = on the post itself
  talkId: null, // the post whose comments are open
  replyTo: null, // the comment you're answering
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
      await loadTalk(social.posts.map((post) => post.id));
      if (mine !== social) return;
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
    refreshTalk();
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
  $(`${page}Retry`).hidden = !approved || !social.failed;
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

["homeRetry", "socialRetry"].forEach((id) => $(id).addEventListener("click", () => loadSocial()));

$("feedMore").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    social.shown += FEED_PAGE;
    if (social.more && feedItems().length < social.shown) {
      const { posts, more } = await loadFeed({ before: social.posts.at(-1).posted_at });
      const known = new Set(social.posts.map((post) => post.id));
      const fresh = posts.filter((post) => !known.has(post.id));
      await loadTalk(fresh.map((post) => post.id));
      social.posts.push(...fresh);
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
    post.posted_at ? talkBar(post.id) : null,
  );
}

// ---------- Comments and reactions ----------
// Everyone who sees a post can comment, reply and react (supabase/schema.sql
// decides). A bar under each post; the comments open in a sheet.

const REACTIONS = { "💪": "Strong", "🔥": "Fire", "👏": "Applause", "❤️": "Love", "😂": "Funny", "😮": "Wow" };
const SMILE = "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8.5 14.5q3.5 3.5 7 0M9 9.5h.01M15 9.5h.01";
const BUBBLE = "M12 4c-5 0-9 3.1-9 7.2 0 2.3 1.3 4.3 3.3 5.6L5.5 20.5l4.3-2.3q1.1.2 2.2.2c5 0 9-3.1 9-7.2S17 4 12 4z";

async function loadTalk(ids) {
  if (!ids.length) return;
  const mine = social;
  const [comments, reactions] = await Promise.all([
    withData(sb.from("comments").select("id, session_id, user_id, parent_id, body, created_at").in("session_id", ids).order("created_at")),
    withData(sb.from("reactions").select("session_id, comment_id, user_id, emoji").in("session_id", ids).order("created_at")),
  ]);
  await loadPeople([...comments, ...reactions].map((item) => item.user_id).filter((id) => !mine.people.has(id)));
  if (mine !== social) return;
  const others = (item) => !ids.includes(item.session_id);
  social.comments = [...social.comments.filter(others), ...comments];
  social.reactions = [...social.reactions.filter(others), ...reactions];
}

// One change after the other, so quick taps arrive in order
let talkQueue = Promise.resolve();
function changeTalk(postId, action, message) {
  const mine = social;
  const result = talkQueue.then(async () => {
    const ok = await attempt(action, message);
    try {
      if (mine === social) await loadTalk([postId]);
    } catch (error) {
      console.error(error);
    }
    return ok;
  });
  talkQueue = result.then(() => refreshTalk());
  return result;
}

const reactionsOn = (postId, commentId = null) => social.reactions.filter((item) => item.session_id === postId && (item.comment_id || null) === commentId);

// Your reaction; the same one again takes it back
function react(postId, emoji, commentId = null) {
  if (!username) return openUsername(() => react(postId, emoji, commentId)); // so they know who it's from
  const mine = reactionsOn(postId, commentId).find((item) => item.user_id === user.id);
  const next = mine?.emoji === emoji ? null : emoji;
  // Shown right away; what the database says comes after
  social.reactions = social.reactions.filter((item) => item !== mine);
  if (next) social.reactions.push({ session_id: postId, comment_id: commentId, user_id: user.id, emoji });
  refreshTalk();
  return changeTalk(postId, () => sb.rpc("react", { post: postId, new_emoji: next, on_comment: commentId }), "Could not save your reaction.");
}

// "💪 2" for each reaction someone chose, and the button to choose yours
function reactionButtons(postId, commentId = null) {
  const all = reactionsOn(postId, commentId);
  const chips = Object.keys(REACTIONS).flatMap((emoji) => {
    const some = all.filter((item) => item.emoji === emoji);
    if (!some.length) return [];
    const mine = some.some((item) => item.user_id === user.id);
    return el(
      "button",
      { type: "button", className: "talk-button reaction", ariaPressed: String(mine), ariaLabel: `${REACTIONS[emoji]}: ${some.length}`, onclick: () => react(postId, emoji, commentId) },
      el("span", { textContent: emoji }),
      String(some.length),
    );
  });
  const add = el("button", { type: "button", className: "talk-button talk-add", ariaLabel: commentId ? "React to this comment" : "React", ariaHasPopup: "true" }, icon(SMILE));
  add.onclick = () => openReactions(add, postId, commentId);
  return [...chips, add];
}

// The six reactions, above the button you tapped
function openReactions(button, postId, commentId) {
  const picker = $("reactionPicker");
  const mine = reactionsOn(postId, commentId).find((item) => item.user_id === user.id)?.emoji;
  picker.replaceChildren(
    ...Object.entries(REACTIONS).map(([emoji, name]) =>
      el("button", {
        type: "button",
        ariaLabel: name,
        ariaPressed: String(emoji === mine),
        textContent: emoji,
        onclick: () => {
          picker.hidePopover();
          react(postId, emoji, commentId);
        },
      }),
    ),
  );
  // An open sheet blocks taps on everything outside it, so the picker goes inside
  if (picker.matches(":popover-open")) picker.hidePopover();
  (button.closest("dialog") || document.body).append(picker);
  picker.showPopover();
  const from = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = picker;
  picker.style.left = `${Math.max(8, Math.min(from.left + from.width / 2 - width / 2, document.documentElement.clientWidth - width - 8))}px`;
  picker.style.top = `${from.top - height - 6 >= 8 ? from.top - height - 6 : from.bottom + 6}px`;
  picker.querySelector('[aria-pressed="true"]')?.focus();
}
// It stays where it is, so scrolling closes it
document.addEventListener("scroll", () => $("reactionPicker").matches(":popover-open") && $("reactionPicker").hidePopover(), { capture: true, passive: true });

const commentsOn = (postId) => social.comments.filter((item) => item.session_id === postId);

function fillTalkBar(bar) {
  const id = bar.dataset.post;
  const count = commentsOn(id).length;
  const text = count ? `${count} ${count === 1 ? "comment" : "comments"}` : "Comment";
  bar.replaceChildren(
    ...reactionButtons(id),
    el("button", { type: "button", className: "talk-button talk-comments", ariaHasPopup: "dialog", onclick: () => openComments(id) }, icon(BUBBLE), text),
  );
}

function talkBar(postId) {
  const bar = el("div", { className: "talk-bar" });
  bar.dataset.post = postId;
  fillTalkBar(bar);
  return bar;
}

// Every bar on the screen, and the comments when they're open
function refreshTalk() {
  if (!user) return;
  document.querySelectorAll(".talk-bar").forEach(fillTalkBar);
  if ($("commentsDialog").open) renderComments();
}

function openComments(postId) {
  social.talkId = postId;
  replyTo(null);
  $("commentInput").value = "";
  fitComment();
  renderComments();
  openSheet($("commentsDialog"));
  $("commentList").scrollTop = 0;
}

// "now", "5 min", "3 h", "2 d", then the date
function ago(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso)) / 6e4);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h`;
  if (minutes < 7 * 24 * 60) return `${Math.floor(minutes / 1440)} d`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

const nameOf = (id) => (id === user.id ? "You" : personName(personOf(id)));

function commentRow(comment) {
  const mine = comment.user_id === user.id;
  const person = personOf(comment.user_id);
  const canDelete = mine || sessions.some((session) => session.id === comment.session_id); // on your post: any
  const open = () => openPerson(comment.user_id);
  return el(
    "div",
    { className: `comment${comment.parent_id ? " reply" : ""}` },
    mine ? avatar(person) : el("button", { type: "button", className: "comment-avatar", ariaLabel: `Open ${personName(person)}`, onclick: open }, avatar(person)),
    el(
      "div",
      { className: "comment-main" },
      el("div", { className: "comment-who" }, el("strong", { textContent: nameOf(comment.user_id) }), el("span", { className: "muted small", textContent: ago(comment.created_at) })),
      el("p", { className: "comment-text", textContent: comment.body }),
      el(
        "div",
        { className: "comment-actions" },
        ...reactionButtons(comment.session_id, comment.id),
        el("button", { type: "button", className: "talk-button", textContent: "Reply", ariaLabel: `Reply to ${nameOf(comment.user_id)}`, onclick: () => replyTo(comment) }),
        canDelete ? el("button", { type: "button", className: "talk-button", textContent: "Delete", onclick: () => deleteComment(comment) }) : null,
      ),
    ),
  );
}

function renderComments() {
  const all = commentsOn(social.talkId);
  const threads = all.filter((comment) => !comment.parent_id);
  const reactions = reactionsOn(social.talkId);
  $("commentReactions").hidden = !reactions.length;
  $("commentReactions").textContent = reactions.map((item) => `${item.emoji} ${nameOf(item.user_id)}`).join("  ·  ");
  $("commentList").replaceChildren(...threads.flatMap((comment) => [comment, ...all.filter((reply) => reply.parent_id === comment.id)]).map(commentRow));
  $("commentsEmpty").hidden = all.length > 0;
  if (social.replyTo && !all.some((comment) => comment.id === social.replyTo.id)) replyTo(null); // it was deleted
}

function replyTo(comment) {
  const input = $("commentInput");
  social.replyTo = comment;
  $("replyingTo").hidden = !comment;
  if (!comment) return;
  $("replyingName").textContent = `Replying to ${comment.user_id === user.id ? "yourself" : personName(personOf(comment.user_id))}`;
  // Replies stand under the first comment, so say who a reply to a reply is for
  if (comment.parent_id && comment.user_id !== user.id && personOf(comment.user_id).username && !input.value.trim()) {
    input.value = `@${personOf(comment.user_id).username} `;
    fitComment();
  }
  input.focus();
}

// The field grows with the text, and Send waits for some
function fitComment() {
  const input = $("commentInput");
  input.style.height = "auto";
  input.style.height = `${input.scrollHeight + 2}px`;
  $("commentSend").disabled = !input.value.trim();
}

async function sendComment() {
  const input = $("commentInput");
  const body = input.value.trim();
  const postId = social.talkId;
  if (!body || $("commentForm").ariaBusy === "true") return;
  if (!username) return openUsername(sendComment); // so they know who's writing
  const answer = social.replyTo;
  $("commentForm").ariaBusy = "true";
  $("commentSend").disabled = true;
  const known = new Set(commentsOn(postId).map((comment) => comment.id));
  const ok = await changeTalk(postId, () => sb.from("comments").insert({ session_id: postId, parent_id: answer ? answer.parent_id || answer.id : null, body }), "Could not send your comment.");
  $("commentForm").ariaBusy = "false";
  if (postId !== social.talkId) return;
  if (ok) {
    if (input.value.trim() === body) input.value = "";
    replyTo(null);
    refreshTalk();
    // Show it, wherever it landed
    const rows = [...$("commentList").children];
    const all = commentsOn(postId);
    const order = all.filter((comment) => !comment.parent_id).flatMap((comment) => [comment, ...all.filter((reply) => reply.parent_id === comment.id)]);
    rows[order.findIndex((comment) => !known.has(comment.id) && comment.user_id === user.id)]?.scrollIntoView({ block: "nearest" });
  }
  fitComment();
}

async function deleteComment(comment) {
  const replies = social.comments.some((item) => item.parent_id === comment.id);
  if (!confirm(replies ? "Delete this comment and its replies?" : "Delete this comment?")) return;
  if (await changeTalk(comment.session_id, () => sb.from("comments").delete().eq("id", comment.id), "Could not delete the comment.")) showToast("Comment deleted.");
}

$("commentInput").addEventListener("input", fitComment);
$("commentForm").addEventListener("submit", (event) => {
  event.preventDefault();
  sendComment();
});
$("replyCancel").addEventListener("click", () => replyTo(null));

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
  openSheet($("friendDialog"));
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
  if (!$("personDialog").open) openSheet($("personDialog"));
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
    await loadTalk(posts.map((post) => post.id));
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
  openSheet($("usernameDialog"));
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
  openSheet($("signupsDialog"));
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
