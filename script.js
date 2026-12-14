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

let selectedDay = new Date().getDay();

const title = document.getElementById("day-title");
const buttons = document.getElementById("day-buttons");
const container = document.getElementById("schedule");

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
    return;
  }

  container.innerHTML = list
    .map(lesson => `
      <div class="row">
        <span class="time">${lesson.start}</span>
        <div class="card ${lesson.category}">
          <p class="title">${lesson.name}</p>
          <p class="detail">${lesson.start}–${lesson.end}</p>
        </div>
      </div>`)
    .join("");
}

function selectDay(day) {
  selectedDay = day;
  showDay();
}

showDay();
