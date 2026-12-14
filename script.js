// Each lesson: name, day (0 = Sunday ... 6 = Saturday), start, end, category
const lessons = [
  { name: "Maths", day: 1, start: "08:00", end: "09:30", category: "school" },
  { name: "Latin", day: 1, start: "10:00", end: "10:45", category: "school" },
  { name: "Rowing", day: 1, start: "17:30", end: "19:00", category: "rowing" },
  { name: "Dinner with friends", day: 1, start: "20:00", end: "22:00", category: "other" }
];

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const today = new Date().getDay();

document.getElementById("day-title").textContent = dayNames[today];

const todaysLessons = lessons
  .filter(lesson => lesson.day === today)
  .sort((a, b) => a.start.localeCompare(b.start));

const container = document.getElementById("schedule");

if (todaysLessons.length === 0) {
  container.innerHTML = "<p>Nothing scheduled today.</p>";
}

todaysLessons.forEach(lesson => {
  container.innerHTML += `
    <div class="row">
      <span class="time">${lesson.start}</span>
      <div class="card ${lesson.category}">
        <p class="title">${lesson.name}</p>
        <p class="detail">${lesson.start}–${lesson.end}</p>
      </div>
    </div>`;
});
