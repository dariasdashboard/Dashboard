const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const shortNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthNames = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const order = [1, 2, 3, 4, 5, 6, 0]; // week starts on Monday

const HOUR = 56; // height of one hour in pixels
const wide = window.matchMedia("(min-width: 700px)"); // true on iPad

// ---------- saved data ----------
// Weekly entries have "day" (0 = Sunday ... 6 = Saturday).
// One-time entries have "date" instead ("YYYY-MM-DD").
// All-day entries have allDay: true and no start or end.
function loadLessons() {
  try {
    return JSON.parse(localStorage.getItem("lessons")) || [];
  } catch (e) {
    return [];
  }
}

function saveLessons() {
  try {
    localStorage.setItem("lessons", JSON.stringify(lessons));
  } catch (e) {}
}

let lessons = loadLessons();

let viewDate = new Date(); // the day we are looking at
let weekView = false;
let rangeStart = 0;
let rangeEnd = 0;

const title = document.getElementById("day-title");
const sub = document.getElementById("day-sub");
const buttons = document.getElementById("day-buttons");
const container = document.getElementById("schedule");

// ---------- helpers ----------
function pad(n) {
  return String(n).padStart(2, "0");
}

// "10:45" becomes 10.75
function toHours(time) {
  const [h, m] = time.split(":").map(Number);
  return h + m / 60;
}

// a date becomes text like "2026-12-18"
function dateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function mondayOf(d) {
  return addDays(d, -((d.getDay() + 6) % 7));
}

// the 7 dates of the week we are looking at, Monday first
function weekDates() {
  const mon = mondayOf(viewDate);
  return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(mon, i));
}

function formatLong(d) {
  return `${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}`;
}

// calendar week number (Switzerland uses the ISO week number)
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
}

// "14 – 20 December 2026"
function formatRange(a, b) {
  if (a.getMonth() === b.getMonth()) {
    return `${a.getDate()} – ${b.getDate()} ${monthNames[b.getMonth()]} ${b.getFullYear()}`;
  }
  return `${a.getDate()} ${monthNames[a.getMonth()]} – ${b.getDate()} ${monthNames[b.getMonth()]} ${b.getFullYear()}`;
}

// makes text safe to put into the page
function esc(text) {
  return String(text).replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// CHANGED: everything on a certain date (weekly + one-time + all-day)
function entriesFor(d) {
  const key = dateKey(d);
  return lessons.filter(l => (l.date ? l.date === key : l.day === d.getDay()));
}

// NEW: only the entries that have a time, sorted
function timedFor(d) {
  return entriesFor(d)
    .filter(l => !l.allDay)
    .sort((a, b) => a.start.localeCompare(b.start));
}

// NEW: only the all-day entries
function allDayFor(d) {
  return entriesFor(d).filter(l => l.allDay);
}

// the hour lines and labels
function hourLines() {
  let html = "";
  for (let h = rangeStart; h <= rangeEnd; h++) {
    const top = (h - rangeStart) * HOUR;
    html += `<span class="hour-label" style="top:${top}px">${pad(h)}:00</span>`;
    html += `<div class="hour-line" style="top:${top}px"></div>`;
  }
  return html;
}

// one block: position = start time, height = duration
function blockHtml(lesson) {
  const start = toHours(lesson.start);
  const end = toHours(lesson.end);
  const top = (start - rangeStart) * HOUR + 1;
  const height = (end - start) * HOUR - 3;
  const short = height < 50;
  const note = lesson.note ? " · " + esc(lesson.note) : "";
  return `
    <div class="block ${lesson.category} ${short ? "short" : ""}" style="top:${top}px; height:${height}px">
      <span class="title">${esc(lesson.name)}</span>
      <span class="detail">${lesson.start}–${lesson.end}${note}</span>
    </div>`;
}

function bannerHtml(entry) {
  const note = entry.note ? `<span class="allday-note">${esc(entry.note)}</span>` : "";
  return `<div class="allday ${entry.category}"><span>${esc(entry.name)}</span>${note}</div>`;
}

function emptyText(text) {
  return lessons.length === 0 ? "<p>Tap + to add your first entry.</p>" : `<p>${text}</p>`;
}

// ---------- DAY VIEW (iPhone) ----------
function showDayView() {
  const key = dateKey(viewDate);
  title.textContent = dayNames[viewDate.getDay()];
  sub.textContent = `${formatLong(viewDate)} · Week ${isoWeek(viewDate)}`;

  buttons.style.display = "flex";
  buttons.innerHTML = weekDates()
    .map(d => `<button class="chip ${dateKey(d) === key ? "active" : ""}" onclick="selectDate('${dateKey(d)}')">${shortNames[d.getDay()]}</button>`)
    .join("");

  const timed = timedFor(viewDate);
  const banners = allDayFor(viewDate).map(bannerHtml).join("");
  const bannerBlock = banners ? `<div class="allday-list">${banners}</div>` : ""; // NEW

  if (timed.length === 0) {
    container.innerHTML = bannerBlock + (banners ? "" : emptyText("Nothing scheduled."));
    return;
  }

  // automatic range: one hour before the first entry, one hour after the last
  rangeStart = Math.max(0, Math.floor(toHours(timed[0].start)) - 1);
  rangeEnd = Math.min(24, Math.ceil(Math.max(...timed.map(l => toHours(l.end)))) + 1);

  const nowLine = key === dateKey(new Date()) ? `<div class="now-line"><span class="now-dot"></span></div>` : "";

  container.innerHTML = bannerBlock + `
    <div class="timeline" style="height:${(rangeEnd - rangeStart) * HOUR}px">
      ${hourLines()}
      ${timed.map(blockHtml).join("")}
      <div class="veil" data-date="${key}"></div>
      ${nowLine}
    </div>`;
}

// ---------- WEEK VIEW (iPad) ----------
function showWeekView() {
  const dates = weekDates();
  const mon = dates[0];
  const sun = dates[6];

  // Monday to Friday always, Saturday and Sunday only if something is scheduled
  const shown = dates.filter((d, i) => i < 5 || entriesFor(d).length > 0);

  const offset = Math.round((mon - mondayOf(new Date())) / (7 * 24 * 3600 * 1000));
  title.textContent =
    offset === 0 ? "This week" :
    offset === 1 ? "Next week" :
    offset === -1 ? "Last week" :
    `Week ${isoWeek(mon)}`;
  sub.textContent = `Week ${isoWeek(mon)} · ${formatRange(mon, sun)}`;
  buttons.style.display = "none";

  if (shown.flatMap(entriesFor).length === 0) {
    container.innerHTML = emptyText("Nothing scheduled this week.");
    return;
  }

  // CHANGED: the time range only looks at entries that have a time
  const all = shown.flatMap(timedFor);
  if (all.length > 0) {
    rangeStart = Math.max(0, Math.floor(Math.min(...all.map(l => toHours(l.start)))) - 1);
    rangeEnd = Math.min(24, Math.ceil(Math.max(...all.map(l => toHours(l.end)))) + 1);
  } else {
    rangeStart = 8;
    rangeEnd = 18;
  }

  const cols = `repeat(${shown.length}, 1fr)`;
  const todayKey = dateKey(new Date());

  const head = shown
    .map(d => `<div class="week-day ${dateKey(d) === todayKey ? "today" : ""}">${dayNames[d.getDay()]}</div>`)
    .join("");

  // NEW: the row of all-day banners under the day names
  const bannerRow = shown.some(d => allDayFor(d).length > 0)
    ? `<div class="week-all" style="grid-template-columns:${cols}">${shown.map(d => `<div>${allDayFor(d).map(bannerHtml).join("")}</div>`).join("")}</div>`
    : "";

  const columns = shown
    .map(d => {
      const key = dateKey(d);
      const nowLine = key === todayKey ? `<div class="now-line"><span class="now-dot"></span></div>` : "";
      return `<div class="day-col">${timedFor(d).map(blockHtml).join("")}<div class="veil" data-date="${key}"></div>${nowLine}</div>`;
    })
    .join("");

  container.innerHTML = `
    <div class="week-head" style="grid-template-columns:${cols}">${head}</div>
    ${bannerRow}
    <div class="timeline" style="height:${(rangeEnd - rangeStart) * HOUR}px">
      ${hourLines()}
      <div class="week-cols" style="grid-template-columns:${cols}">${columns}</div>
    </div>`;
}

// ---------- shared ----------
function containsToday() {
  const todayKey = dateKey(new Date());
  return weekView
    ? weekDates().some(d => dateKey(d) === todayKey)
    : dateKey(viewDate) === todayKey;
}

function showDay() {
  weekView = wide.matches;
  if (weekView) {
    showWeekView();
  } else {
    showDayView();
  }
  updateNow();
  if (containsToday()) {
    scrollToNow();
  } else {
    window.scrollTo(0, 0);
  }
}

// darker past and the "now" line
function updateNow() {
  const nowDate = new Date();
  const todayKey = dateKey(nowDate);
  const now = nowDate.getHours() + nowDate.getMinutes() / 60;
  const total = (rangeEnd - rangeStart) * HOUR;
  const y = Math.min(Math.max((now - rangeStart) * HOUR, 0), total);

  document.querySelectorAll(".veil").forEach(veil => {
    const key = veil.dataset.date;
    let h = 0;
    if (key === todayKey) {
      h = y; // today: darker up to now
    } else if (key < todayKey) {
      h = total; // days that are over: fully darker
    }
    veil.style.height = h + "px";
    veil.style.display = h > 0 ? "block" : "none";
  });

  document.querySelectorAll(".now-line").forEach(line => {
    line.style.display = now >= rangeStart && now <= rangeEnd ? "block" : "none";
    line.style.top = y + "px";
  });
}

// scroll so the "now" line sits in the middle of the screen
function scrollToNow() {
  const timeline = document.querySelector(".timeline");
  if (!timeline) {
    window.scrollTo(0, 0);
    return;
  }
  const d = new Date();
  const now = d.getHours() + d.getMinutes() / 60;
  const y = timeline.getBoundingClientRect().top + window.scrollY + (now - rangeStart) * HOUR;
  window.scrollTo({ top: y - window.innerHeight / 2, behavior: "smooth" });
}

// "2026-12-18" becomes a date again
function selectDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  viewDate = new Date(y, m - 1, d);
  showDay();
}

// arrows: one day on iPhone, one week on iPad
document.getElementById("prev").onclick = () => {
  viewDate = addDays(viewDate, weekView ? -7 : -1);
  showDay();
};
document.getElementById("next").onclick = () => {
  viewDate = addDays(viewDate, weekView ? 7 : 1);
  showDay();
};
document.getElementById("today-btn").onclick = () => {
  viewDate = new Date();
  showDay();
};

// ---------- the "add entry" form ----------
const sheet = document.getElementById("sheet");
const sheetBg = document.getElementById("sheet-bg");
const form = document.getElementById("lesson-form");
const fDays = document.getElementById("f-days");
const fError = document.getElementById("f-error");
let formType = "weekly";
let formAllDay = false; // NEW

// the day buttons inside the form, Monday first
fDays.innerHTML = order
  .map(d => `<button type="button" data-day="${d}">${shortNames[d]}</button>`)
  .join("");

// tap a day to switch it on or off
fDays.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) b.classList.toggle("on");
});

// tap a category to select it (only one at a time)
document.getElementById("f-cat").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  document.querySelectorAll("#f-cat button").forEach(x => x.classList.remove("on"));
  b.classList.add("on");
});

// "every week" or "one time"
function setType(type) {
  formType = type;
  document.querySelectorAll("#f-type button").forEach(x => {
    x.classList.toggle("on", x.dataset.type === type);
  });
  document.getElementById("f-days-wrap").hidden = type !== "weekly";
  document.getElementById("f-date-wrap").hidden = type !== "once";
}
document.getElementById("f-type").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) setType(b.dataset.type);
});

// NEW: "at a time" or "all day"
function setAllDay(on) {
  formAllDay = on;
  document.querySelectorAll("#f-allday button").forEach(x => {
    x.classList.toggle("on", (x.dataset.all === "yes") === on);
  });
  document.getElementById("f-times").hidden = on;
}
document.getElementById("f-allday").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) setAllDay(b.dataset.all === "yes");
});

function openSheet() {
  form.reset();
  fError.textContent = "";
  setType("weekly");
  setAllDay(false); // NEW
  document.getElementById("f-start").value = "08:00";
  document.getElementById("f-end").value = "09:00";
  document.getElementById("f-date").value = dateKey(viewDate);
  fDays.querySelectorAll("button").forEach(b => {
    b.classList.toggle("on", Number(b.dataset.day) === viewDate.getDay());
  });
  document.querySelectorAll("#f-cat button").forEach(b => {
    b.classList.toggle("on", b.dataset.cat === "school");
  });
  sheet.classList.add("open");
  sheetBg.classList.add("open");
}

function closeSheet() {
  sheet.classList.remove("open");
  sheetBg.classList.remove("open");
}

document.getElementById("add-btn").onclick = openSheet;
document.getElementById("f-cancel").onclick = closeSheet;
sheetBg.onclick = closeSheet;

form.addEventListener("submit", e => {
  e.preventDefault();

  const name = document.getElementById("f-name").value.trim();
  const note = document.getElementById("f-note").value.trim();
  const category = document.querySelector("#f-cat button.on").dataset.cat;

  if (!name) { fError.textContent = "Please enter a name."; return; }

  // CHANGED: all-day entries have no start or end
  let base;
  if (formAllDay) {
    base = { name, category, note, allDay: true };
  } else {
    const start = document.getElementById("f-start").value;
    const end = document.getElementById("f-end").value;
    if (!start || !end) { fError.textContent = "Please set a start and an end time."; return; }
    if (toHours(end) <= toHours(start)) { fError.textContent = "The end must be after the start."; return; }
    base = { name, start, end, category, note };
  }

  let jumpTo = null;

  if (formType === "weekly") {
    const days = [...fDays.querySelectorAll("button.on")].map(b => Number(b.dataset.day));
    if (days.length === 0) { fError.textContent = "Pick at least one day."; return; }
    days.forEach(d => lessons.push({ id: newId(), ...base, day: d }));
  } else {
    const date = document.getElementById("f-date").value;
    if (!date) { fError.textContent = "Please pick a date."; return; }
    lessons.push({ id: newId(), ...base, date });
    jumpTo = date; // show the day of the new one-time entry
  }

  saveLessons();
  closeSheet();
  if (jumpTo) {
    selectDate(jumpTo);
  } else {
    showDay();
  }
});

showDay();
wide.addEventListener("change", showDay); // switches layout when you rotate the device
setInterval(updateNow, 60000); // move the "now" line every minute
