const { DatabaseSync } = require("node:sqlite");

const db = new DatabaseSync(":memory:");

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    title     TEXT    NOT NULL,
    description TEXT,
    status    TEXT    NOT NULL DEFAULT 'to-do',
    due_date  TEXT    NOT NULL,
    created_at TEXT   NOT NULL DEFAULT (datetime('now'))
  )
`);

const VALID_STATUSES = ["to-do", "in-progress", "done"];

function getAllTasks() {
  return db.prepare("SELECT * FROM tasks ORDER BY created_at DESC").all();
}

function getTaskById(id) {
  return db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
}

function createTask({ title, description, status = "to-do", due_date }) {
  if (!title || typeof title !== "string" || title.trim() === "") {
    throw new Error("Title is required");
  }
  if (!due_date) {
    throw new Error("Due date is required");
  }
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Status must be one of: ${VALID_STATUSES.join(", ")}`);
  }

  const result = db
    .prepare(
      "INSERT INTO tasks (title, description, status, due_date) VALUES (?, ?, ?, ?)"
    )
    .run(title.trim(), description?.trim() || null, status, due_date);

  return getTaskById(result.lastInsertRowid);
}

function updateTaskStatus(id, status) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Status must be one of: ${VALID_STATUSES.join(", ")}`);
  }

  const task = getTaskById(id);
  if (!task) return null;

  db.prepare("UPDATE tasks SET status = ? WHERE id = ?").run(status, id);
  return getTaskById(id);
}

function deleteTask(id) {
  const task = getTaskById(id);
  if (!task) return null;

  db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
  return task;
}

module.exports = { getAllTasks, getTaskById, createTask, updateTaskStatus, deleteTask };