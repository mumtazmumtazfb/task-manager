# HMCTS Task Manager

A simple full-stack task management system for caseworkers. Built with **Node.js** (no frameworks) on the backend and **vanilla JavaScript** on the frontend.

---

## Project structure

```
task-manager/
├── backend/
│   ├── server.js       # HTTP server entry point
│   ├── router.js       # Route handlers
│   ├── database.js     # SQLite data layer
│   └── server.test.js  # Unit tests
└── frontend/
    └── index.html      # Single-page frontend app
```

---

## Requirements

- **Node.js v22+** (uses built-in `node:sqlite` and `node:test`)
- No npm packages required

---

## Getting started

**1. Start the API**

```bash
cd backend
node server.js
# → Task Manager API running on http://localhost:3000
```

**2. Open the frontend**

Open `frontend/index.html` directly in your browser. That's it — no build step needed.

**3. Run the tests**

```bash
cd backend
node --test server.test.js
```

---

## API documentation

### Base URL

```
http://localhost:3000
```

### Task object

| Field         | Type     | Required | Description                              |
|---------------|----------|----------|------------------------------------------|
| `id`          | integer  | auto     | Unique identifier                        |
| `title`       | string   | ✅       | Task title (max 120 chars)               |
| `description` | string   | ❌       | Optional extra detail                    |
| `status`      | string   | ✅       | One of: `to-do`, `in-progress`, `done`   |
| `due_date`    | string   | ✅       | ISO 8601 datetime e.g. `2026-12-31T10:00`|
| `created_at`  | string   | auto     | ISO 8601 datetime, set on creation       |

---

### Endpoints

#### `GET /tasks`
Retrieve all tasks, ordered newest first.

**Response `200`**
```json
[
  {
    "id": 1,
    "title": "Review case file",
    "description": "Check supporting docs",
    "status": "in-progress",
    "due_date": "2026-07-01T09:00",
    "created_at": "2026-06-10 08:00:00"
  }
]
```

---

#### `POST /tasks`
Create a new task.

**Request body**
```json
{
  "title": "Review case file",
  "description": "Check supporting docs",
  "status": "to-do",
  "due_date": "2026-07-01T09:00"
}
```

**Response `201`** — the created task object.

**Response `400`** — validation error:
```json
{ "error": "Title is required" }
```

---

#### `GET /tasks/:id`
Retrieve a single task.

**Response `200`** — the task object.  
**Response `404`** — `{ "error": "Task not found" }`

---

#### `PATCH /tasks/:id`
Update the status of a task.

**Request body**
```json
{ "status": "done" }
```

**Response `200`** — the updated task object.  
**Response `400`** — invalid status value.  
**Response `404`** — task not found.

---

#### `DELETE /tasks/:id`
Delete a task.

**Response `200`** — the deleted task object.  
**Response `404`** — task not found.

---

## Design decisions

- **No dependencies** — uses Node 22's built-in `node:sqlite`, `node:http`, and `node:test`. Nothing to install.
- **In-memory SQLite** — data resets on server restart. Swap `:memory:` for a file path in `database.js` to persist data.
- **Separation of concerns** — `database.js` handles all data logic, `router.js` handles HTTP, `server.js` starts the server.
- **CORS enabled** — the API allows requests from any origin so the HTML file can be opened locally without a server.