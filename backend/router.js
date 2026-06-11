const db = require("./database");

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  const method = req.method;

  // GET /tasks
  if (method === "GET" && path === "/tasks") {
    return sendJSON(res, 200, db.getAllTasks());
  }

  // POST /tasks
  if (method === "POST" && path === "/tasks") {
    try {
      const body = await readBody(req);
      const task = db.createTask(body);
      return sendJSON(res, 201, task);
    } catch (err) {
      return sendJSON(res, 400, { error: err.message });
    }
  }

  // GET /tasks/:id
  const taskMatch = path.match(/^\/tasks\/(\d+)$/);
  if (taskMatch) {
    const id = Number(taskMatch[1]);

    if (method === "GET") {
      const task = db.getTaskById(id);
      if (!task) return sendJSON(res, 404, { error: "Task not found" });
      return sendJSON(res, 200, task);
    }

    if (method === "PATCH") {
      try {
        const body = await readBody(req);
        const task = db.updateTaskStatus(id, body.status);
        if (!task) return sendJSON(res, 404, { error: "Task not found" });
        return sendJSON(res, 200, task);
      } catch (err) {
        return sendJSON(res, 400, { error: err.message });
      }
    }

    if (method === "DELETE") {
      const task = db.deleteTask(id);
      if (!task) return sendJSON(res, 404, { error: "Task not found" });
      return sendJSON(res, 200, task);
    }
  }

  sendJSON(res, 404, { error: "Not found" });
}

module.exports = { handleRequest };