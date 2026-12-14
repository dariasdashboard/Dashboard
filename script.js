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
const order = [1, 2, 3, 4, 5, 6, 0]; // buttons start on Monday

const HOUR = 56; // height of one hour in pixels
const today = new Date().getDay();
let selectedDay = today;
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

function showDay() {
  title.textContent = dayNames[selectedDay];

  buttons.innerHTML = order
    .map(d => `<button class="chip ${d === selectedDay ? "active" : ""}" onclick="selectDay(${d})">${shortNames[d]}</button>`)
    .join("");

  const list = lessons
    .filter(lesson => lesson.day === selectedDay)
    .sort((a, b) => a.start.localeCompare(b.start));

  if (list.length === 0) {
    container.innerHTML = "<p>Nothing scheduled.</p>";
    window.scrollTo(0, 0);
    return;
  }

  // automatic range: one hour before the first lesson, one hour after the last
  rangeStart = Math.max(0, Math.floor(toHours(list[0].start)) - 1);
  rangeEnd = Math.min(24, Math.ceil(Math.max(...list.map(l => toHours(l.end)))) + 1);

  let html = "";

  // hour lines and labels
  for (let h = rangeStart; h <= rangeEnd; h++) {
    const top = (h - rangeStart) * HOUR;
    html += `<span class="hour-label" style="top:${top}px">${pad(h)}:00</span>`;
    html += `<div class="hour-line" style="top:${top}px"></div>`;
  }

  // lesson blocks: position = start time, height = duration
  list.forEach(lesson => {
    const start = toHours(lesson.start);
    const end = toHours(lesson.end);
    const top = (start - rangeStart) * HOUR + 1;
    const height = (end - start) * HOUR - 3;
    const short = height < 50;
    html += `
      <div class="block ${lesson.category} ${short ? "short" : ""}" style="top:${top}px; height:${height}px">
        <span class="title">${lesson.name}</span>
        <span class="detail">${lesson.start}–${lesson.end}</span>
      </div>`;
  });

  // darker veil for the past and the "now" line
  html += `<div id="veil" class="veil"></div>`;
  html += `<div id="now-line" class="now-line"><span class="now-dot"></span></div>`;

  container.innerHTML = `<div class="timeline" style="height:${(rangeEnd - rangeStart) * HOUR}px">${html}</div>`;

  updateNow();
  if (selectedDay === today) {
    scrollToNow();
  } else {
    window.scrollTo(0, 0);
  }
}

function updateNow() {
  const veil = document.getElementById("veil");
  const line = document.getElementById("now-line");
  if (!veil) return;

  if (selectedDay !== today) {
    veil.style.display = "none";
    line.style.display = "none";
    return;
  }

  const now = nowInHours();
  const total = (rangeEnd - rangeStart) * HOUR;
  const y = Math.min(Math.max((now - rangeStart) * HOUR, 0), total);

  veil.style.display = "block";
  veil.style.height = y + "px";
  line.style.display = now >= rangeStart && now <= rangeEnd ? "block" : "none";
  line.style.top = y + "px";
}

// scroll so the "now" line sits in the middle of the screen
function scrollToNow() {
  const timeline = document.querySelector(".timeline");
  if (!timeline) return;
  const y = timeline.getBoundingClientRect().top + window.scrollY + (nowInHours() - rangeStart) * HOUR;
  window.scrollTo({ top: y - window.innerHeight / 2, behavior: "smooth" });
}

function selectDay(day) {
  selectedDay = day;
  showDay();
}

showDay();
setInterval(updateNow, 60000); // move the "now" line every minute
