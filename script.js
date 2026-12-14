// Each lesson: name, day (0 = Sunday ... 6 = Saturday), start, end, category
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
  { name: "English", day: 5, start: "08:00", end: "09:30", category: "school" }
];

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const shortNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const order = [1, 2, 3, 4, 5, 6, 0]; // week starts on Monday

const HOUR = 56; // height of one hour in pixels
const today = new Date().getDay();
const wide = window.matchMedia("(min-width: 700px)"); // true on iPad
let selectedDay = today;
let weekView = false;
let rangeStart = 0;
let rangeEnd = 0;

const title = document.getElementById("day-title");
const buttons = document.getElementById("day-buttons");
const container = document.getElementById("schedule");

// "10:45" becomes 10.75
function toHours(time) {
  const [h, m] = time.split(":").map(Number);
  return h + m / 60;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function nowInHours() {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}

// position in the week: Monday = 0 ... Sunday = 6
function weekPos(d) {
  return (d + 6) % 7;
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
  title.textContent = dayNames[selectedDay];
  buttons.style.display = "flex";
  buttons.innerHTML = order
    .map(d => `<button class="chip ${d === selectedDay ? "active" : ""}" onclick="selectDay(${d})">${shortNames[d]}</button>`)
    .join("");

  const list = lessons
    .filter(lesson => lesson.day === selectedDay)
    .sort((a, b) => a.start.localeCompare(b.start));

  if (list.length === 0) {
    container.innerHTML = "<p>Nothing scheduled.</p>";
    return;
  }

  // automatic range: one hour before the first lesson, one hour after the last
  rangeStart = Math.max(0, Math.floor(toHours(list[0].start)) - 1);
  rangeEnd = Math.min(24, Math.ceil(Math.max(...list.map(l => toHours(l.end)))) + 1);

  container.innerHTML = `
    <div class="timeline" style="height:${(rangeEnd - rangeStart) * HOUR}px">
      ${hourLines()}
      ${list.map(blockHtml).join("")}
      <div class="veil" data-day="${selectedDay}"></div>
      <div class="now-line"><span class="now-dot"></span></div>
    </div>`;
}

// ---------- WEEK VIEW (iPad) ----------
function showWeekView() {
  title.textContent = "This week";
  buttons.style.display = "none";

  // Monday to Friday always, Saturday and Sunday only if something is scheduled
  const days = order.filter(d => (d >= 1 && d <= 5) || lessons.some(l => l.day === d));
  const all = lessons.filter(l => days.includes(l.day));

  if (all.length === 0) {
    container.innerHTML = "<p>Nothing scheduled.</p>";
    return;
  }

  rangeStart = Math.max(0, Math.floor(Math.min(...all.map(l => toHours(l.start)))) - 1);
  rangeEnd = Math.min(24, Math.ceil(Math.max(...all.map(l => toHours(l.end)))) + 1);

  const cols = `repeat(${days.length}, 1fr)`;

  const head = days
    .map(d => `<div class="week-day ${d === today ? "today" : ""}">${shortNames[d]}</div>`)
    .join("");

  const columns = days
    .map(d => {
      const list = lessons.filter(l => l.day === d).sort((a, b) => a.start.localeCompare(b.start));
      const nowLine = d === today ? `<div class="now-line"><span class="now-dot"></span></div>` : "";
      return `<div class="day-col">${list.map(blockHtml).join("")}<div class="veil" data-day="${d}"></div>${nowLine}</div>`;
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
function showDay() {
  weekView = wide.matches;
  if (weekView) {
    showWeekView();
  } else {
    showDayView();
  }
  updateNow();
  if (weekView || selectedDay === today) {
    scrollToNow();
  } else {
    window.scrollTo(0, 0);
  }
}

// darker past and the "now" line
function updateNow() {
  const now = nowInHours();
  const total = (rangeEnd - rangeStart) * HOUR;
  const y = Math.min(Math.max((now - rangeStart) * HOUR, 0), total);

  document.querySelectorAll(".veil").forEach(veil => {
    const d = Number(veil.dataset.day);
    let h = 0;
    if (d === today) {
      h = y; // today: darker up to now
    } else if (weekView && weekPos(d) < weekPos(today)) {
      h = total; // earlier days this week: fully darker
    }
    veil.style.height = h + "px";
    veil.style.display = h > 0 ? "block" : "none";
  });

  document.querySelectorAll(".now-line").forEach(line => {
    const show = (weekView || selectedDay === today) && now >= rangeStart && now <= rangeEnd;
    line.style.display = show ? "block" : "none";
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
  const y = timeline.getBoundingClientRect().top + window.scrollY + (nowInHours() - rangeStart) * HOUR;
  window.scrollTo({ top: y - window.innerHeight / 2, behavior: "smooth" });
}

function selectDay(day) {
  selectedDay = day;
  showDay();
}

showDay();
wide.addEventListener("change", showDay); // switches layout when you rotate the device
setInterval(updateNow, 60000); // move the "now" line every minute
