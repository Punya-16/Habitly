const KEY = "habitly-habits";
const FALLBACK_QUOTES = [
  { text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Will Durant" },
  { text: "Small deeds done are better than great deeds planned.", author: "Peter Marshall" },
  { text: "Motivation gets you going, but habit keeps you growing.", author: "Anonymous" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" }
];

const $ = (id) => document.getElementById(id);

// Local date as YYYY-MM-DD (avoids the toISOString UTC timezone bug)
function dateKey(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKey(d);
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) return saved;
  } catch (e) {}
  return [
    { id: 1, emoji: "💧", name: "Drink water", dates: [] },
    { id: 2, emoji: "📚", name: "Read 20 pages", dates: [] },
    { id: 3, emoji: "🏃", name: "Morning run", dates: [] },
    { id: 4, emoji: "🧘", name: "Meditate", dates: [] },
    { id: 5, emoji: "💻", name: "Practise coding", dates: [] }
  ];
}
let habits = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(habits)); } catch (e) {}
}

// Current streak: consecutive days ending today (or yesterday if today isn't done yet)
function streak(h) {
  let i = h.dates.includes(dateKey()) ? 0 : 1;
  let n = 0;
  while (h.dates.includes(daysAgo(i))) { n++; i++; }
  return n;
}

function escapeHTML(s) {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function cardHTML(h) {
  const done = h.dates.includes(dateKey());
  const s = streak(h);
  return `<article class="card habit${done ? " done" : ""}" data-id="${h.id}">
    <span class="emoji" aria-hidden="true">${escapeHTML(h.emoji)}</span>
    <h3>${escapeHTML(h.name)}</h3>
    <p class="streak">🔥 ${s} ${s === 1 ? "day" : "days"}</p>
    <button type="button" data-action="complete" aria-pressed="${done}">${done ? "✓ Done" : "Complete"}</button>
    <button type="button" class="btn-delete" data-action="delete" aria-label="Delete ${escapeHTML(h.name)}">Delete</button>
  </article>`;
}

function render() {
  $("habits").innerHTML = habits.map(cardHTML).join("");
  $("empty").hidden = habits.length > 0;

  const today = dateKey();
  const doneCount = habits.filter((h) => h.dates.includes(today)).length;
  $("stat-done").textContent = `${doneCount}/${habits.length}`;

  const best = Math.max(0, ...habits.map(streak));
  $("stat-streak").textContent = `${best} ${best === 1 ? "day" : "days"}`;

  let possible = habits.length * 7, got = 0;
  for (let i = 0; i < 7; i++) {
    const k = daysAgo(i);
    got += habits.filter((h) => h.dates.includes(k)).length;
  }
  $("stat-week").textContent = (possible ? Math.round((got / possible) * 100) : 0) + "%";
}

$("habits").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = Number(btn.closest(".habit").dataset.id);
  const h = habits.find((x) => x.id === id);
  if (btn.dataset.action === "delete") {
    habits = habits.filter((x) => x.id !== id);
  } else {
    const t = dateKey();
    h.dates = h.dates.includes(t) ? h.dates.filter((d) => d !== t) : [...h.dates, t];
  }
  save();
  render();
});

$("add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("habit-name").value.trim();
  if (!name) return;
  habits.push({ id: Date.now(), emoji: $("habit-emoji").value.trim() || "⭐", name, dates: [] });
  save();
  render();
  $("habit-name").value = "";
  $("habit-name").focus();
});

// Header date
$("today-date").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

// Daily quote (cached per day, fallback if the API fails)
function showQuote(q) {
  $("quote-text").textContent = `“${q.text}”`;
  $("quote-author").textContent = `— ${q.author}`;
}
async function loadQuote() {
  const cacheKey = "habitly-quote-" + dateKey();
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (cached) return showQuote(cached);
  } catch (e) {}
  try {
    const res = await fetch("https://dummyjson.com/quotes/random");
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const q = { text: data.quote, author: data.author };
    try { localStorage.setItem(cacheKey, JSON.stringify(q)); } catch (e) {}
    showQuote(q);
  } catch (err) {
    const n = Number(dateKey().replaceAll("-", ""));
    showQuote(FALLBACK_QUOTES[n % FALLBACK_QUOTES.length]);
  }
}

render();
loadQuote();
