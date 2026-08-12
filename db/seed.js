require("dotenv").config();
const fs = require("fs");
const path = require("path");
const db = require("./index");

const seedPath = path.join(__dirname, "seed-data.json");

async function seed() {
  if (!fs.existsSync(seedPath)) {
    console.log("seed-data.json tapılmadı.");
    process.exit(0);
  }

  const raw = JSON.parse(fs.readFileSync(seedPath, "utf-8"));
  const tasks = raw.tasks || raw;

  for (const task of tasks) {
    await db.query(
      `INSERT INTO tasks (title, description, priority, status, dueDate)
       VALUES (?, ?, ?, ?, ?)`,
      [
        task.title ?? "",
        task.description ?? "",
        task.priority ?? "medium",
        task.status ?? "todo",
        task.dueDate ?? null,
      ]
    );
  }

  console.log(`${tasks.length} task uğurla əlavə edildi.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed xətası:", err.message);
  process.exit(1);
});
