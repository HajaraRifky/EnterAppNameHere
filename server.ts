import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import fs from "fs";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Database setup
  const db = new Database("tasks.db");
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      deadline TEXT,
      completed INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      completed_at TEXT
    )
  `);

  app.use(express.json());

  // API Routes
  app.get("/api/tasks", (req, res) => {
    const tasks = db.prepare("SELECT * FROM tasks ORDER BY created_at DESC").all();
    res.json(tasks.map(t => ({ ...t, completed: !!t.completed })));
  });

  app.post("/api/tasks", (req, res) => {
    const { id, title, description, category, deadline, created_at } = req.body;
    const stmt = db.prepare(`
      INSERT INTO tasks (id, title, description, category, deadline, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, title, description, category, deadline, created_at);
    res.status(201).json({ message: "Task created" });
  });

  app.put("/api/tasks/:id", (req, res) => {
    const { id } = req.params;
    const { title, description, category, deadline, completed, completed_at } = req.body;
    const stmt = db.prepare(`
      UPDATE tasks 
      SET title = ?, description = ?, category = ?, deadline = ?, completed = ?, completed_at = ?
      WHERE id = ?
    `);
    stmt.run(title, description, category, deadline, completed ? 1 : 0, completed_at, id);
    res.json({ message: "Task updated" });
  });

  app.delete("/api/tasks/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
    res.json({ message: "Task deleted" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
