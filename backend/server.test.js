const { describe, it, before, after } = require("node:test");
const assert = require("node:assert");
const http = require("http");
const { handleRequest } = require("./router");

// ── helpers ──────────────────────────────────────────────────────────────────

let server;
let baseUrl;

function apiRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: "localhost",
      port: new URL(baseUrl).port,
      path,
      method,
      headers: { "Content-Type": "application/json" },
    };

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        resolve({ status: res.statusCode, body: JSON.parse(data) });
      });
    });

    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ── setup / teardown ─────────────────────────────────────────────────────────

before(() => {
  return new Promise((resolve) => {
    server = http.createServer((req, res) => {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
      handleRequest(req, res);
    });
    server.listen(0, () => {
      baseUrl = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
});

after(() => {
  return new Promise((resolve) => server.close(resolve));
});

// ── tests ─────────────────────────────────────────────────────────────────────

describe("POST /tasks", () => {
  it("creates a task with valid data", async () => {
    const res = await apiRequest("POST", "/tasks", {
      title: "Test task",
      status: "to-do",
      due_date: "2026-12-31T10:00",
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.title, "Test task");
    assert.ok(res.body.id);
  });

  it("rejects a task with no title", async () => {
    const res = await apiRequest("POST", "/tasks", {
      status: "to-do",
      due_date: "2026-12-31T10:00",
    });
    assert.strictEqual(res.status, 400);
    assert.ok(res.body.error);
  });

  it("rejects a task with no due date", async () => {
    const res = await apiRequest("POST", "/tasks", { title: "Missing date" });
    assert.strictEqual(res.status, 400);
    assert.ok(res.body.error);
  });

  it("rejects an invalid status", async () => {
    const res = await apiRequest("POST", "/tasks", {
      title: "Bad status",
      due_date: "2026-12-31T10:00",
      status: "flying",
    });
    assert.strictEqual(res.status, 400);
    assert.ok(res.body.error);
  });
});

describe("GET /tasks", () => {
  it("returns an array", async () => {
    const res = await apiRequest("GET", "/tasks");
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
  });
});

describe("GET /tasks/:id", () => {
  it("returns a task by id", async () => {
    const created = await apiRequest("POST", "/tasks", {
      title: "Find me",
      status: "to-do",
      due_date: "2026-12-31T10:00",
    });
    const res = await apiRequest("GET", `/tasks/${created.body.id}`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.title, "Find me");
  });

  it("returns 404 for unknown id", async () => {
    const res = await apiRequest("GET", "/tasks/99999");
    assert.strictEqual(res.status, 404);
  });
});

describe("PATCH /tasks/:id", () => {
  it("updates the status", async () => {
    const created = await apiRequest("POST", "/tasks", {
      title: "Status update",
      status: "to-do",
      due_date: "2026-12-31T10:00",
    });
    const res = await apiRequest("PATCH", `/tasks/${created.body.id}`, {
      status: "done",
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, "done");
  });

  it("rejects an invalid status", async () => {
    const created = await apiRequest("POST", "/tasks", {
      title: "Bad patch",
      status: "to-do",
      due_date: "2026-12-31T10:00",
    });
    const res = await apiRequest("PATCH", `/tasks/${created.body.id}`, {
      status: "invalid",
    });
    assert.strictEqual(res.status, 400);
  });
});

describe("DELETE /tasks/:id", () => {
  it("deletes a task", async () => {
    const created = await apiRequest("POST", "/tasks", {
      title: "Delete me",
      status: "to-do",
      due_date: "2026-12-31T10:00",
    });
    const del = await apiRequest("DELETE", `/tasks/${created.body.id}`);
    assert.strictEqual(del.status, 200);

    const get = await apiRequest("GET", `/tasks/${created.body.id}`);
    assert.strictEqual(get.status, 404);
  });

  it("returns 404 for unknown id", async () => {
    const res = await apiRequest("DELETE", "/tasks/99999");
    assert.strictEqual(res.status, 404);
  });
});