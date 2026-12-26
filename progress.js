// Progress tab: body weight over time, training per week, one exercise over
// time, and how your sets spread over the muscle groups. Everything comes
// from your finished workouts (session.js: sessions) and your measurements
// (app.js: body). The charts are plain SVG, drawn at the width they have.

let groupRange = "30"; // "30" days or "all"
let chosenExercise = null; // name shown in the exercise chart

const DAY_MS = 864e5;
const SVG_NS = "http://www.w3.org/2000/svg";

function renderProgress() {
  if (!user || currentView !== "progress") return;
  $("progressEmpty").hidden = sessions.length > 0;
  renderBodyProgress();
  renderVolume();
  renderExerciseProgress();
  renderGroups();
}

// Redraw at the new width when the screen turns or resizes
let progressWidth = 0;
new ResizeObserver(() => {
  const width = $("progressView").clientWidth;
  if (width && Math.abs(width - progressWidth) > 8) {
    progressWidth = width;
    renderProgress();
  }
}).observe($("progressView"));

// ---------- Small helpers ----------

const svgEl = (tag, attrs = {}) => {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
};

const shortDate = (ms) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const longDate = (ms) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const dateMs = (date) => new Date(`${date}T12:00`).getTime();
const toUnit = (kg) => (unit === "lb" ? kg * LB_PER_KG : kg);
const round1 = (value) => Math.round(value * 10) / 10;

// 1, 2, 2.5 or 5 × 10^n: a step that gives about `count` grid lines
function niceStep(range, count = 3) {
  const raw = range / count || 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((step) => step >= raw) || power * 10;
}

// 1 234 → "1.2k"
const compact = (value) => (Math.abs(value) >= 10000 ? `${Math.round(value / 1000)}k` : Math.abs(value) >= 1000 ? `${round1(value / 1000)}k` : String(round1(value)));

const stat = (value, label) =>
  el("div", { className: "chart-stat" }, el("div", { className: "chart-stat-value", textContent: value }), el("div", { className: "muted small", textContent: label }));

const signed = (value, suffix) => `${value > 0 ? "+" : value < 0 ? "−" : "±"}${Math.abs(round1(value))} ${suffix}`;

// A table with the chart's numbers, for screen readers
function srTable(caption, rows) {
  return el(
    "table",
    { className: "sr-only" },
    el("caption", { textContent: caption }),
    ...rows.map(([a, b]) => el("tr", {}, el("th", { textContent: a }), el("td", { textContent: b }))),
  );
}

// Tooltip inside a chart box: shows at x, y (px in the box)
function chartTooltip(box) {
  const tip = el("div", { className: "chart-tip", hidden: true });
  box.append(tip);
  return {
    show(x, y, title, value) {
      tip.replaceChildren(el("div", { className: "muted small", textContent: title }), el("strong", { textContent: value }));
      tip.hidden = false;
      const width = tip.offsetWidth;
      const left = Math.min(Math.max(x - width / 2, 0), box.clientWidth - width);
      tip.style.left = `${left}px`;
      tip.style.top = `${Math.max(y - tip.offsetHeight - 12, 0)}px`;
    },
    hide() {
      tip.hidden = true;
    },
  };
}

// ---------- Line chart ----------
// points: [{ t (ms), y, label }] oldest first; format(y) → "82.5 kg"

function lineChart(box, points, { format, caption, empty }) {
  if (!points.length) {
    box.replaceChildren(el("p", { className: "chart-empty muted small", textContent: empty }));
    return;
  }
  const width = Math.max(box.clientWidth, 260);
  const height = 190;
  const pad = { top: 18, right: 14, bottom: 26, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let min = Math.min(...points.map((p) => p.y));
  let max = Math.max(...points.map((p) => p.y));
  if (max - min < 1e-9) {
    const spread = Math.max(Math.abs(max) * 0.05, 1);
    min -= spread;
    max += spread;
  }
  const step = niceStep(max - min);
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const t0 = points[0].t;
  const t1 = points.at(-1).t;
  const x = (t) => pad.left + (t1 === t0 ? plotW / 2 : ((t - t0) / (t1 - t0)) * plotW);
  const y = (v) => pad.top + plotH - ((v - lo) / (hi - lo)) * plotH;

  const svg = svgEl("svg", { width, height, viewBox: `0 0 ${width} ${height}`, class: "chart-svg", "aria-hidden": "true" });

  // Grid and y labels: quiet
  for (let v = lo; v <= hi + step / 2; v += step) {
    svg.append(svgEl("line", { x1: pad.left, x2: width - pad.right, y1: y(v), y2: y(v), class: "chart-grid" }));
    const label = svgEl("text", { x: pad.left - 8, y: y(v) + 4, class: "chart-axis", "text-anchor": "end" });
    label.textContent = compact(round1(v));
    svg.append(label);
  }
  // x labels: first and last day (and the middle when there's room)
  const xLabels = t1 === t0 ? [t0] : plotW > 320 ? [t0, (t0 + t1) / 2, t1] : [t0, t1];
  xLabels.forEach((t, i) => {
    const anchor = xLabels.length === 1 ? "middle" : i === 0 ? "start" : i === xLabels.length - 1 ? "end" : "middle";
    const label = svgEl("text", { x: x(t), y: height - 6, class: "chart-axis", "text-anchor": anchor });
    label.textContent = shortDate(t);
    svg.append(label);
  });

  // Soft area under the line, then the line
  const coords = points.map((p) => [x(p.t), y(p.y)]);
  const line = coords.map(([cx, cy], i) => `${i ? "L" : "M"}${cx.toFixed(1)} ${cy.toFixed(1)}`).join("");
  const gradientId = `fade-${box.id}`;
  const defs = svgEl("defs");
  const gradient = svgEl("linearGradient", { id: gradientId, x1: 0, y1: 0, x2: 0, y2: 1 });
  gradient.append(svgEl("stop", { offset: 0, class: "chart-fade-top" }), svgEl("stop", { offset: 1, class: "chart-fade-bottom" }));
  defs.append(gradient);
  svg.append(defs);
  if (points.length > 1) {
    svg.append(svgEl("path", { d: `${line}L${coords.at(-1)[0]} ${pad.top + plotH}L${coords[0][0]} ${pad.top + plotH}Z`, fill: `url(#${gradientId})` }));
    svg.append(svgEl("path", { d: line, class: "chart-line" }));
  }
  // Dots: all of them when there are few, else just the last
  coords.forEach(([cx, cy], i) => {
    if (points.length <= 24 || i === coords.length - 1) svg.append(svgEl("circle", { cx, cy, r: 4, class: "chart-dot" }));
  });
  // The latest value, labelled
  const [lastX, lastY] = coords.at(-1);
  const lastLabel = svgEl("text", { x: lastX, y: lastY - 10, class: "chart-label", "text-anchor": lastX > width - 40 ? "end" : "middle" });
  lastLabel.textContent = format(points.at(-1).y);
  svg.append(lastLabel);

  // Hover / touch: a line down to the nearest point and its value
  const cross = svgEl("line", { y1: pad.top, y2: pad.top + plotH, class: "chart-cross", visibility: "hidden" });
  const focus = svgEl("circle", { r: 6, class: "chart-dot focus", visibility: "hidden" });
  svg.append(cross, focus);

  box.replaceChildren(svg, srTable(caption, points.map((p) => [p.label || longDate(p.t), format(p.y)])));
  const tip = chartTooltip(box);
  const pick = (event) => {
    const rect = svg.getBoundingClientRect();
    const px = event.clientX - rect.left;
    let best = 0;
    coords.forEach(([cx], i) => {
      if (Math.abs(cx - px) < Math.abs(coords[best][0] - px)) best = i;
    });
    const [cx, cy] = coords[best];
    cross.setAttribute("x1", cx);
    cross.setAttribute("x2", cx);
    cross.setAttribute("visibility", "visible");
    focus.setAttribute("cx", cx);
    focus.setAttribute("cy", cy);
    focus.setAttribute("visibility", "visible");
    tip.show(cx, cy, points[best].label || longDate(points[best].t), format(points[best].y));
  };
  const leave = () => {
    cross.setAttribute("visibility", "hidden");
    focus.setAttribute("visibility", "hidden");
    tip.hide();
  };
  svg.addEventListener("pointerdown", pick);
  svg.addEventListener("pointermove", pick);
  svg.addEventListener("pointerleave", leave);
  svg.addEventListener("pointercancel", leave);
}

// ---------- Bar chart ----------
// bars: [{ label, value, title, text }] oldest first

function barChart(box, bars, { caption }) {
  const width = Math.max(box.clientWidth, 260);
  const height = 170;
  const pad = { top: 14, right: 6, bottom: 24, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const max = Math.max(...bars.map((b) => b.value), 0);
  const step = niceStep(max || 1);
  const hi = Math.max(Math.ceil(max / step) * step, step);
  const slot = plotW / bars.length;
  const barW = Math.max(slot - 4, 2);
  const y = (v) => pad.top + plotH - (v / hi) * plotH;

  const svg = svgEl("svg", { width, height, viewBox: `0 0 ${width} ${height}`, class: "chart-svg", "aria-hidden": "true" });
  for (let v = 0; v <= hi + step / 2; v += step) {
    svg.append(svgEl("line", { x1: pad.left, x2: width - pad.right, y1: y(v), y2: y(v), class: v === 0 ? "chart-base" : "chart-grid" }));
    const label = svgEl("text", { x: pad.left - 8, y: y(v) + 4, class: "chart-axis", "text-anchor": "end" });
    label.textContent = compact(v);
    svg.append(label);
  }
  const rects = bars.map((bar, i) => {
    const bx = pad.left + i * slot + (slot - barW) / 2;
    const top = y(bar.value);
    const h = pad.top + plotH - top;
    const r = Math.min(4, barW / 2, h);
    // Rounded at the top, flat on the baseline
    const d = h > 0 ? `M${bx} ${top + h}V${top + r}Q${bx} ${top} ${bx + r} ${top}H${bx + barW - r}Q${bx + barW} ${top} ${bx + barW} ${top + r}V${top + h}Z` : "";
    const path = svgEl("path", { d, class: "chart-bar" + (i === bars.length - 1 ? " current" : "") });
    svg.append(path);
    if (i % Math.ceil(bars.length / 4) === 0 || i === bars.length - 1) {
      const label = svgEl("text", { x: bx + barW / 2, y: height - 6, class: "chart-axis", "text-anchor": "middle" });
      label.textContent = bar.label;
      svg.append(label);
    }
    return { x: bx + barW / 2, top, path };
  });

  box.replaceChildren(svg, srTable(caption, bars.map((bar) => [bar.title, bar.text])));
  const tip = chartTooltip(box);
  const pick = (event) => {
    const rect = svg.getBoundingClientRect();
    const index = Math.min(Math.max(Math.floor((event.clientX - rect.left - pad.left) / slot), 0), bars.length - 1);
    rects.forEach((item, i) => item.path.classList.toggle("hover", i === index));
    tip.show(rects[index].x, Math.min(rects[index].top, pad.top + plotH - 8), bars[index].title, bars[index].text);
  };
  const leave = () => {
    rects.forEach((item) => item.path.classList.remove("hover"));
    tip.hide();
  };
  svg.addEventListener("pointerdown", pick);
  svg.addEventListener("pointermove", pick);
  svg.addEventListener("pointerleave", leave);
  svg.addEventListener("pointercancel", leave);
}

// ---------- Body weight ----------

function renderBodyProgress() {
  const weights = bodyData.weights;
  const last = weights.at(-1);
  const first = weights[0];
  const stats = [];
  stats.push(stat(last ? `${formatWeight(last.kg)} ${unit}` : "–", "now"));
  if (weights.length > 1) stats.push(stat(signed(toUnit(last.kg - first.kg), unit), `since ${shortDate(dateMs(first.date))}`));
  $("bodyStats").replaceChildren(...stats);
  // BMI: a coloured scale with a marker (app.js: bmiGauge)
  const bmi = currentBmi();
  $("bodyBmi").replaceChildren(
    bmi ? bmiGauge(bmi) : el("p", { className: "muted small bmi-missing", textContent: last ? "Add your height in Profile to see your BMI." : "" }),
  );

  lineChart(
    $("bodyChart"),
    weights.map((entry) => ({ t: dateMs(entry.date), y: toUnit(entry.kg) })),
    { format: (v) => `${round1(v)} ${unit}`, caption: "Body weight", empty: "Add your weight below (or in Profile) to see it over time." },
  );

  $("measureUnit").textContent = unit;
  if (!$("measureDate").value) $("measureDate").value = todayDate();
  $("measureDate").max = todayDate();

  $("measureList").replaceChildren(
    ...(weights.length
      ? [...weights].reverse().map((entry) =>
          el(
            "div",
            { className: "measure-row" },
            el("span", { textContent: longDate(dateMs(entry.date)) }),
            el("strong", { textContent: `${formatWeight(entry.kg)} ${unit}` }),
            el("button", { type: "button", className: "icon-button tiny", ariaLabel: `Remove ${longDate(dateMs(entry.date))}`, onclick: () => removeWeight(entry.date) }, icon(ICONS.close)),
          ),
        )
      : [el("p", { className: "muted small", textContent: "No measurements yet." })]),
  );
}

$("measureForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const date = $("measureDate").value;
  const kg = parseWeight($("measureWeight").value);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && kg && kg >= 20 && kg <= 400;
  $("measureWeight").classList.toggle("invalid", !valid);
  if (!valid) {
    showToast("Enter a date and a weight.");
    return;
  }
  addWeight(date, kg);
  $("measureWeight").value = "";
  showToast("Measurement added.");
});

// ---------- Training per week ----------

function renderVolume() {
  const weeks = 12;
  const monday = startOfWeek().getTime();
  const bars = Array.from({ length: weeks }, (_, i) => {
    const start = monday - (weeks - 1 - i) * 7 * DAY_MS;
    return { start, kg: 0, count: 0 };
  });
  sessions.forEach((session) => {
    const t = new Date(session.started_at).getTime();
    const index = Math.floor((t - bars[0].start) / (7 * DAY_MS));
    if (index >= 0 && index < weeks) {
      bars[index].kg += totals(session.exercises, true).kg;
      bars[index].count += 1;
    }
  });

  const recent = bars.slice(-4).reduce((sum, bar) => sum + bar.count, 0);
  const total = sessions.reduce((sum, session) => sum + totals(session.exercises, true).kg, 0);
  $("volumeStats").replaceChildren(
    stat(String(sessions.length), sessions.length === 1 ? "workout" : "workouts"),
    stat(`${round1(recent / 4)}`, "per week (last 4)"),
    stat(formatTotalWeight(total), "lifted in total"),
  );

  barChart(
    $("volumeChart"),
    bars.map((bar) => ({
      label: shortDate(bar.start),
      value: toUnit(bar.kg),
      title: `Week of ${shortDate(bar.start)}`,
      text: `${formatTotalWeight(bar.kg)} · ${bar.count} ${bar.count === 1 ? "workout" : "workouts"}`,
    })),
    { caption: "Weight lifted per week" },
  );
}

// ---------- One exercise over time ----------

// What a workout's best is, per kind of exercise
function exerciseMetric(kind, sets) {
  const done = sets.filter((set) => set.done);
  if (!done.length) return null;
  if (kind === "strength") {
    const weighted = done.filter((set) => set.kg);
    if (weighted.length) {
      const top = Math.max(...weighted.map((set) => set.kg));
      const oneRm = Math.max(...weighted.map((set) => set.kg * (1 + (set.reps || 1) / 30)));
      return { value: top, oneRm, type: "weight" };
    }
    return { value: Math.max(...done.map((set) => set.reps || 0)), type: "reps" };
  }
  if (kind === "cardio") {
    const km = done.reduce((sum, set) => sum + (set.km || 0), 0);
    if (km) return { value: km, type: "distance" };
    return { value: done.reduce((sum, set) => sum + (set.min || 0), 0), type: "minutes" };
  }
  return { value: Math.max(...done.map((set) => set.sec || 0)), type: "seconds" };
}

const METRIC_TEXT = {
  weight: { title: "Heaviest set per workout", show: (v) => `${round1(toUnit(v))} ${unit}`, plot: toUnit },
  reps: { title: "Most reps in a set", show: (v) => `${v} reps`, plot: (v) => v },
  distance: { title: "Distance per workout", show: (v) => `${formatDistance(v)} ${distanceUnit}`, plot: (v) => (distanceUnit === "mi" ? v / KM_PER_MI : v) },
  minutes: { title: "Minutes per workout", show: (v) => `${round1(v)} min`, plot: (v) => v },
  seconds: { title: "Longest hold", show: (v) => `${v} sec`, plot: (v) => v },
};

function renderExerciseProgress() {
  // Exercises you've done, most often first
  const counts = new Map();
  sessions.forEach((session) =>
    session.exercises.forEach((exercise) => {
      if (!exercise.sets.some((set) => set.done)) return;
      const entry = counts.get(exercise.name) || { name: exercise.name, kind: exercise.kind, count: 0 };
      entry.count += 1;
      counts.set(exercise.name, entry);
    }),
  );
  const options = [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const select = $("exerciseSelect");
  if (!options.some((option) => option.name === chosenExercise)) {
    chosenExercise = (options.find((option) => option.kind === "strength") || options[0])?.name || null;
  }
  select.replaceChildren(
    ...(options.length
      ? options.map((option) => el("option", { value: option.name, textContent: `${option.name} (${option.count}×)`, selected: option.name === chosenExercise }))
      : [el("option", { value: "", textContent: "No exercises done yet" })]),
  );
  select.disabled = !options.length;

  const chosen = counts.get(chosenExercise);
  const points = [];
  let bestOneRm = 0;
  let type = "weight";
  if (chosen) {
    [...sessions].reverse().forEach((session) => {
      session.exercises
        .filter((exercise) => exercise.name === chosen.name)
        .forEach((exercise) => {
          const metric = exerciseMetric(exercise.kind, exercise.sets);
          if (!metric) return;
          type = metric.type;
          bestOneRm = Math.max(bestOneRm, metric.oneRm || 0);
          points.push({ t: new Date(session.started_at).getTime(), raw: metric.value });
        });
    });
  }
  const text = METRIC_TEXT[type];
  $("exerciseChartTitle").textContent = chosen ? text.title : "";

  const stats = [];
  if (points.length) {
    const best = Math.max(...points.map((p) => p.raw));
    stats.push(stat(text.show(best), "best"));
    if (points.length > 1) {
      const change = text.plot(points.at(-1).raw) - text.plot(points[0].raw);
      const suffix = type === "weight" ? unit : type === "distance" ? distanceUnit : type === "reps" ? "reps" : type === "minutes" ? "min" : "sec";
      stats.push(stat(signed(change, suffix), "first → latest"));
    }
    if (bestOneRm) stats.push(stat(`${Math.round(toUnit(bestOneRm))} ${unit}`, "best 1-rep max (est.)"));
  }
  $("exerciseStats").replaceChildren(...stats);

  lineChart(
    $("exerciseChart"),
    points.map((p) => ({ t: p.t, y: text.plot(p.raw) })),
    {
      format: (v) => (type === "weight" ? `${round1(v)} ${unit}` : type === "distance" ? `${round1(v)} ${distanceUnit}` : text.show(round1(v))),
      caption: chosen ? `${chosen.name}: ${text.title}` : "Exercise",
      empty: "Tick off sets in a workout to see an exercise over time.",
    },
  );
}

$("exerciseSelect").addEventListener("change", (event) => {
  chosenExercise = event.target.value;
  renderExerciseProgress();
});

// ---------- Muscle groups ----------

// The muscle group of any exercise; your own ones go by their icon
function groupOf(name) {
  const info = exerciseInfo(name);
  if (info.group) return info.group;
  return EXERCISE_LIST.find((item) => item.icon === info.icon)?.group || "other";
}

function renderGroups() {
  const since = groupRange === "all" ? 0 : Date.now() - Number(groupRange) * DAY_MS;
  const counts = new Map(MUSCLE_GROUPS.map((group) => [group.id, 0]));
  let total = 0;
  sessions
    .filter((session) => new Date(session.started_at).getTime() >= since)
    .forEach((session) =>
      session.exercises.forEach((exercise) => {
        const done = exercise.sets.filter((set) => set.done).length;
        if (!done) return;
        const group = groupOf(exercise.name);
        counts.set(group, (counts.get(group) || 0) + done);
        total += done;
      }),
    );

  document.querySelectorAll("#groupRange [data-range]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.range === groupRange)));

  if (!total) {
    $("groupBars").replaceChildren(el("p", { className: "chart-empty muted small", textContent: groupRange === "all" ? "No done sets yet." : "No done sets in the last 30 days." }));
    return;
  }
  const rows = [...counts.entries()]
    .map(([id, sets]) => ({ id, sets, group: MUSCLE_GROUPS.find((group) => group.id === id) || { name: "Other", icon: "generic" } }))
    .sort((a, b) => b.sets - a.sets);
  const top = rows[0].sets;
  $("groupBars").replaceChildren(
    ...rows.map(({ group, sets }) => {
      const share = Math.round((sets / total) * 100);
      const fill = el("span", { className: "group-bar-fill" });
      fill.style.width = `${(sets / top) * 100}%`;
      return el(
        "div",
        { className: "group-row" + (sets ? "" : " unused") },
        iconBadge(group.icon),
        el("span", { className: "group-row-name", textContent: group.name }),
        el("span", { className: "group-bar" }, fill),
        el("span", { className: "group-row-value", textContent: `${share}%` }),
        el("span", { className: "muted small group-row-sets", textContent: `${sets} ${sets === 1 ? "set" : "sets"}` }),
      );
    }),
    el("p", { className: "muted small group-total", textContent: `${total} done sets ${groupRange === "all" ? "in total" : "in the last 30 days"}` }),
  );
}

// A round badge for an icon name (the groups have icons, not exercise names)
const iconBadge = (iconName) => el("span", { className: "exercise-badge mini round" }, exerciseIcon(iconName));

$("groupRange").addEventListener("click", (event) => {
  const button = event.target.closest("[data-range]");
  if (!button) return;
  groupRange = button.dataset.range;
  renderGroups();
});
