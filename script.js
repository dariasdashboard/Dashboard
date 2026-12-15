// Weekly lessons have "day" (0 = Sunday ... 6 = Saturday).
// One-off appointments have "date" instead ("YYYY-MM-DD").
const lessons = [
  { name: "Maths", day: 1, start: "08:00", end: "09:30", category: "school" },
  { name: "Latin", day: 1, start: "10:00", end: "10:45", category: "school" },
  { name: "Rowing", day: 1, start: "17:30", end: "19:00", category: "rowing" },
  { name: "Dinner with friends", day: 1, start: "20:00", end: "22:00", category: "other" },
  { name: "Biology", day: 2, start: "09:00", end: "10:30", category: "school" },
  { name: "Rowing", day: 2, start: "17:30", end: "19:00", category: "rowing" },
  { name: "Latin", day: 3, start: "08:00", end: "09:00", category: "school" },
  { name: "Physics", day: 3, start: "10:00", end: "11:30", category: "school" },
  { name: "Maths", day: 4, start: "09:00", end: "10:30", category: "school" },
  { name: "Rowing", day: 4, start: "17:30", end: "19:00", category: "rowing" },
  { name: "English", day: 5, start: "08:00", end: "09:30", category: "school" },
  { name: "Haircut", date: "2026-12-18", start: "15:00", end: "16:00", category: "other" }
];

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const shortNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthNames = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

const HOUR = 56; // height of one hour in pixels
const wide = window.matchMedia("(min-width: 700px)"); // true on iPad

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

// CHANGED: calendar week number (Switzerland uses the ISO week number)
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
}

// CHANGED: "14 – 20 December 2026"
function formatRange(a, b) {
  if (a.getMonth() === b.getMonth()) {
    return `${a.getDate()} – ${b.getDate()} ${monthNames[b.getMonth()]} ${b.getFullYear()}`;
  }
  return `${a.getDate()} ${monthNames[a.getMonth()]} – ${b.getDate()} ${monthNames[b.getMonth()]} ${b.getFullYear()}`;
}

// everything that happens on a certain date: weekly lessons + one-offs
function lessonsFor(d) {
  const key = dateKey(d);
  return lessons
    .filter(l => (l.date ? l.date === key : l.day === d.getDay()))
    .sort((a, b) => a.start.localeCompare(b.start));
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

// one lesson block: position = start time, height = duration
function blockHtml(lesson) {
  const start = toHours(lesson.start);
  const end = toHours(lesson.end);
  const top = (start - rangeStart) * HOUR + 1;
  const height = (end - start) * HOUR - 3;
  const short = height < 50;
  return `
    <div class="block ${lesson.category} ${short ? "short" : ""}" style="top:${top}px; height:${height}px">
      <span class="title">${lesson.name}</span>
      <span class="detail">${lesson.start}–${lesson.end}</span>
    </div>`;
}

// ---------- DAY VIEW (iPhone) ----------
function showDayView() {
  const key = dateKey(viewDate);
  title.textContent = dayNames[viewDate.getDay()];
  sub.textContent = `${formatLong(viewDate)} · Week ${isoWeek(viewDate)}`; // CHANGED

  // CHANGED: short names only, no date numbers
  buttons.style.display = "flex";
  buttons.innerHTML = weekDates()
    .map(d => `<button class="chip ${dateKey(d) === key ? "active" : ""}" onclick="selectDate('${dateKey(d)}')">${shortNames[d.getDay()]}</button>`)
    .join("");

  const list = lessonsFor(viewDate);

  if (list.length === 0) {
    container.innerHTML = "<p>Nothing scheduled.</p>";
    return;
  }

  // automatic range: one hour before the first lesson, one hour after the last
  rangeStart = Math.max(0, Math.floor(toHours(list[0].start)) - 1);
  rangeEnd = Math.min(24, Math.ceil(Math.max(...list.map(l => toHours(l.end)))) + 1);

  const nowLine = key === dateKey(new Date()) ? `<div class="now-line"><span class="now-dot"></span></div>` : "";

  container.innerHTML = `
    <div class="timeline" style="height:${(rangeEnd - rangeStart) * HOUR}px">
      ${hourLines()}
      ${list.map(blockHtml).join("")}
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
  const shown = dates.filter((d, i) => i < 5 || lessonsFor(d).length > 0);

  const offset = Math.round((mon - mondayOf(new Date())) / (7 * 24 * 3600 * 1000));
  title.textContent =
    offset === 0 ? "This week" :
    offset === 1 ? "Next week" :
    offset === -1 ? "Last week" :
    `Week ${isoWeek(mon)}`;
  sub.textContent = `Week ${isoWeek(mon)} · ${formatRange(mon, sun)}`; // CHANGED
  buttons.style.display = "none";

  const all = shown.flatMap(lessonsFor);
  if (all.length === 0) {
    container.innerHTML = "<p>Nothing scheduled this week.</p>";
    return;
  }

  rangeStart = Math.max(0, Math.floor(Math.min(...all.map(l => toHours(l.start)))) - 1);
  rangeEnd = Math.min(24, Math.ceil(Math.max(...all.map(l => toHours(l.end)))) + 1);

  const cols = `repeat(${shown.length}, 1fr)`;
  const todayKey = dateKey(new Date());

  // CHANGED: full day names, no date numbers
  const head = shown
    .map(d => `<div class="week-day ${dateKey(d) === todayKey ? "today" : ""}">${dayNames[d.getDay()]}</div>`)
    .join("");

  const columns = shown
    .map(d => {
      const key = dateKey(d);
      const nowLine = key === todayKey ? `<div class="now-line"><span class="now-dot"></span></div>` : "";
      return `<div class="day-col">${lessonsFor(d).map(blockHtml).join("")}<div class="veil" data-date="${key}"></div>${nowLine}</div>`;
    })
    .join("");

  container.innerHTML = `
    <div class="week-head" style="grid-template-columns:${cols}">${head}</div>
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

showDay();
wide.addEventListener("change", showDay); // switches layout when you rotate the device
setInterval(updateNow, 60000); // move the "now" line every minute
