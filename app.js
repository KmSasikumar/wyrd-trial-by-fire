// All work, triaged — my redesign of the starter's flat table.
//
// The screen answers my 3 questions (see NOTES.md) in this order:
//   1. What is on fire?        -> overdue or blocked, grouped first
//   2. What must ship today?   -> due today/tomorrow + waiting on client
//   3. Where is the load?      -> per-client / per-owner open counts
// Every field from the data stays on the row. Done work is grouped and
// collapsed behind a click — preserved, not deleted.

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};
const PRIORITY_RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
const GROUP_CAP = 25; // per-group render cap; keeps the 5x state fast

const state = {
  today: null,
  items: [],
  people: new Map(),
  clients: [],
  demo: "normal", // normal | empty | overloaded
  client: "",
  status: "",
  owner: "",
  search: "",
  slice: "", // "" | fire | ship | load — set by the answer strip
  expanded: new Set(),
  doneOpen: false,
};

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dayMs = 86400000;
const parseDay = (iso) => new Date(iso + "T00:00:00");
const daysUntil = (item) => Math.round((parseDay(item.due) - parseDay(state.today)) / dayMs);
const isOpen = (item) => item.status !== "done";
const isFire = (item) => isOpen(item) && (daysUntil(item) < 0 || item.status === "blocked");
const isShip = (item) =>
  isOpen(item) && !isFire(item) && (daysUntil(item) <= 1 || item.status === "client_review");

function dueLabel(item) {
  const d = daysUntil(item);
  if (item.status === "done") return { text: `done · was due ${item.due.slice(5)}`, cls: "later" };
  if (d < 0) return { text: `${-d}d overdue`, cls: "overdue" };
  if (d === 0) return { text: "due today", cls: "today" };
  if (d === 1) return { text: "due tomorrow", cls: "today" };
  if (d <= 7) return { text: `due in ${d}d`, cls: "soon" };
  return { text: `due ${item.due.slice(5)}`, cls: "later" };
}

function groupOf(item) {
  if (item.status === "done") return "done";
  if (isFire(item)) return "fire";
  if (daysUntil(item) <= 1) return "ship";
  if (item.status === "client_review") return "review";
  return "motion";
}

const GROUPS = [
  { key: "fire", title: "🔥 On fire", why: "Overdue or blocked — assign owners before noon." },
  { key: "ship", title: "📅 Due today & tomorrow", why: "The ship-it window. Nothing here can slip quietly." },
  { key: "review", title: "👀 Waiting on client", why: "Ball in their court — nudge at 14:00." },
  { key: "motion", title: "▶ In motion", why: "Open work with breathing room — sorted by priority, then due date." },
  { key: "done", title: "✓ Done", why: "Shipped. Kept for reference, collapsed so it stops shouting." },
];

function visibleItems() {
  if (state.demo === "empty") return [];
  let items = state.items;
  if (state.demo === "overloaded") {
    // 5x: clone the real data with suffixed ids — same shape, 250 rows.
    items = [];
    for (let copy = 0; copy < 5; copy++) {
      for (const item of state.items) {
        items.push(copy === 0 ? item : { ...item, id: `${item.id}-${copy + 1}`, title: `${item.title} (batch ${copy + 1})` });
      }
    }
  }
  const q = state.search.trim().toLowerCase();
  return items.filter((item) => {
    if (state.client && item.client !== state.client) return false;
    if (state.status && item.status !== state.status) return false;
    if (state.owner && !item.owners.includes(state.owner)) return false;
    if (state.slice === "fire" && !isFire(item)) return false;
    if (state.slice === "ship" && !isShip(item)) return false;
    if (state.slice === "load" && !isOpen(item)) return false;
    if (q) {
      const hay = `${item.id} ${item.title} ${item.client} ${item.brand} ${item.type}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function rowHtml(item) {
  const due = dueLabel(item);
  const owners = item.owners
    .map((ini) => {
      const person = state.people.get(ini);
      const label = person ? `${person.name} · ${person.role}` : ini;
      return `<span class="avatar" title="${esc(label)}">${esc(ini)}</span>`;
    })
    .join("");
  return `
  <article class="row p-${item.priority}${item.status === "done" ? " is-done" : ""}">
    <div class="row-main">
      <div class="row-title">${esc(item.title)}</div>
      <div class="row-meta">
        <span class="row-id">${esc(item.id)}</span> ·
        ${esc(item.client)} · ${esc(item.brand)} ·
        <span class="type-chip">${esc(item.type)}</span> ·
        ${esc(item.priority)} priority
      </div>
    </div>
    <div class="row-side">
      <span class="status ${item.status}">${STATUS_LABELS[item.status]}</span>
      <span class="due ${due.cls}" title="Due ${item.due}">${due.text}</span>
      <span class="owners">${owners}</span>
    </div>
  </article>`;
}

function render() {
  const items = visibleItems();
  const all = state.demo === "empty" ? [] : state.items;
  const fire = all.filter(isFire);
  const ship = all.filter(isShip);
  const open = all.filter(isOpen);

  // Answer strip — always computed from the full dataset, not the filter,
  // so the numbers stay true while you explore.
  $("n-fire").textContent = fire.length;
  const overdue = fire.filter((i) => daysUntil(i) < 0).length;
  const blocked = fire.filter((i) => i.status === "blocked").length;
  $("d-fire").textContent = `${overdue} overdue · ${blocked} blocked. Start here.`;
  $("n-ship").textContent = ship.length;
  const dueSoon = ship.filter((i) => daysUntil(i) <= 1).length;
  const inReview = ship.length - dueSoon;
  $("d-ship").textContent = `${dueSoon} due today/tomorrow · ${inReview} more waiting on client review.`;
  const byClient = new Map();
  for (const i of open) byClient.set(i.client, (byClient.get(i.client) || 0) + 1);
  const ranked = [...byClient.entries()].sort((a, b) => b[1] - a[1]);
  const tied = ranked.filter(([, n]) => ranked[0] && n === ranked[0][1]);
  $("n-load").textContent = open.length;
  const maxLoad = ranked[0] ? ranked[0][1] : 1;
  $("d-load").innerHTML =
    (ranked.length
      ? `<span class="load-bars">${ranked.map(([name, n]) =>
          `<span class="load-row"><span class="load-name">${esc(name.split(" ")[0])}</span><span class="load-track"><span class="load-fill" style="width:${Math.round(n / maxLoad * 100)}%"></span></span><b>${n}</b></span>`).join("")}</span>`
      : "") +
    (!ranked[0]
    ? "open jobs."
    : tied.length > 1
      ? `open jobs. ${tied.length} clients tied heaviest at ${ranked[0][1]} each.`
      : `open jobs. Heaviest: ${ranked[0][0]} with ${ranked[0][1]}.`);

  for (const key of ["fire", "ship", "load"]) {
    $(`ans-${key}`).classList.toggle("is-on", state.slice === key);
  }
  const note = $("active-filter");
  if (state.slice) {
    note.hidden = false;
    note.innerHTML = `Showing only: <b>${{ fire: "what is on fire", ship: "what must ship", load: "all open work" }[state.slice]}</b>
      <button type="button" id="clear-slice">clear ✕</button>`;
    $("clear-slice").onclick = () => { state.slice = ""; render(); };
  } else {
    note.hidden = true;
  }

  // Client chips with live open counts.
  $("client-chips").innerHTML =
    `<button type="button" class="chip${state.client === "" ? " is-on" : ""}" data-client="">All clients<span class="chip-n">${open.length} open</span></button>` +
    state.clients
      .map((c) => `<button type="button" class="chip${state.client === c ? " is-on" : ""}" data-client="${esc(c)}">${esc(c)}<span class="chip-n">${byClient.get(c) || 0}</span></button>`)
      .join("");
  for (const chip of document.querySelectorAll("#client-chips .chip")) {
    chip.onclick = () => { state.client = chip.dataset.client; render(); };
  }
  $("client-links").innerHTML = state.clients
    .map((c) => `<a class="nav-link" href="#" data-client="${esc(c)}">${esc(c)}</a>`)
    .join("");
  for (const link of document.querySelectorAll("#client-links .nav-link")) {
    link.onclick = (e) => { e.preventDefault(); state.client = link.dataset.client; render(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  }

  const groupsEl = $("groups");
  const emptyEl = $("empty");
  if (items.length === 0) {
    groupsEl.innerHTML = "";
    emptyEl.hidden = false;
    $("empty-title").textContent =
      state.demo === "empty" ? "No work at all. A blank studio." : "Nothing matches. Suspiciously calm.";
    $("empty-text").textContent =
      state.demo === "empty"
        ? "This is the empty state: zero jobs in the tracker. When work arrives, the fires will surface here first."
        : "No jobs match these filters. Either everything shipped, or a filter is hiding the fires.";
    return;
  }
  emptyEl.hidden = true;

  const byGroup = new Map(GROUPS.map((g) => [g.key, []]));
  for (const item of items) byGroup.get(groupOf(item)).push(item);
  const sortRows = (a, b) =>
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || daysUntil(a) - daysUntil(b);

  groupsEl.innerHTML = GROUPS.map((g) => {
    const rows = byGroup.get(g.key).sort(sortRows);
    if (rows.length === 0) return "";
    const collapsed = g.key === "done" && !state.doneOpen;
    const cap = state.expanded.has(g.key) ? rows.length : GROUP_CAP;
    const shown = collapsed ? [] : rows.slice(0, cap);
    return `
    <section class="group" aria-label="${esc(g.title)}">
      <div class="group-head">
        <h2>${g.title}</h2>
        <span class="group-count">${rows.length}</span>
        <span class="group-why">${g.why}</span>
        ${g.key === "done" ? `<button type="button" class="group-toggle" id="done-toggle">${state.doneOpen ? "hide" : "show"} done work</button>` : ""}
      </div>
      <div class="rows">${shown.map(rowHtml).join("")}</div>
      ${!collapsed && rows.length > cap
        ? `<button type="button" class="show-more" data-group="${g.key}">Show all ${rows.length} in this group (${rows.length - cap} more)</button>`
        : ""}
    </section>`;
  }).join("");

  const doneToggle = $("done-toggle");
  if (doneToggle) doneToggle.onclick = () => { state.doneOpen = !state.doneOpen; render(); };
  for (const btn of document.querySelectorAll(".show-more")) {
    btn.onclick = () => { state.expanded.add(btn.dataset.group); render(); };
  }
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("theme-icon").textContent = theme === "dark" ? "☀️" : "🌙";
  $("theme-label").textContent = theme === "dark" ? "Light" : "Dark";
  try { localStorage.setItem("wyrd-theme", theme); } catch { /* private mode */ }
}

async function main() {
  const [work, people] = await Promise.all([
    fetch("data/work-items.json").then((r) => r.json()),
    fetch("data/people-and-clients.json").then((r) => r.json()),
  ]);
  state.today = work.today;
  state.items = work.items;
  state.people = new Map(people.people.map((p) => [p.initials, p]));
  state.clients = people.clients.map((c) => c.name);

  $("today-label").textContent = `today is ${state.today}`;
  $("subtitle").textContent =
    `${state.items.length} jobs across ${state.clients.length} clients. ` +
    `I sorted them by what needs you first — fires at the top, done work out of the way.`;

  $("owner-filter").innerHTML =
    `<option value="">Everyone</option>` +
    people.people.map((p) => `<option value="${p.initials}">${esc(p.name)} (${p.initials})</option>`).join("");

  // Theme: saved choice, else the visitor's system preference.
  let theme = "light";
  try { theme = localStorage.getItem("wyrd-theme") || theme; } catch { /* ignore */ }
  if (!localStorage.getItem("wyrd-theme") && matchMedia("(prefers-color-scheme: dark)").matches) theme = "dark";
  setTheme(theme);
  $("theme-toggle").onclick = () =>
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

  for (const key of ["fire", "ship", "load"]) {
    $(`ans-${key}`).onclick = () => { state.slice = state.slice === key ? "" : key; render(); };
  }
  $("search").oninput = (e) => { state.search = e.target.value; render(); };
  $("status-filter").onchange = (e) => { state.status = e.target.value; render(); };
  $("owner-filter").onchange = (e) => { state.owner = e.target.value; render(); };
  for (const btn of document.querySelectorAll(".state-switch button")) {
    btn.onclick = () => {
      state.demo = btn.dataset.state;
      for (const b of document.querySelectorAll(".state-switch button")) b.classList.toggle("is-on", b === btn);
      render();
    };
  }
  $("empty-reset").onclick = () => {
    state.demo = "normal"; state.client = ""; state.status = ""; state.owner = "";
    state.search = ""; state.slice = "";
    $("search").value = ""; $("status-filter").value = ""; $("owner-filter").value = "";
    for (const b of document.querySelectorAll(".state-switch button")) b.classList.toggle("is-on", b.dataset.state === "normal");
    render();
  };

  render();
}

main().catch((err) => {
  $("groups").innerHTML = `<div class="empty"><h2>I could not load the work data.</h2>
    <p>${esc(err.message)}. Serve this folder over HTTP (python3 -m http.server) — browsers block data fetches from file://.</p></div>`;
});
