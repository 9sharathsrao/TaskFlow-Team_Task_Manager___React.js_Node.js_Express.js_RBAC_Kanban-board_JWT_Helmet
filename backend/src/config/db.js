const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const dataDir = path.join(__dirname, "../../data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "taskflow.db"));

// Enable WAL for performance
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ── Schema ──────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    email       TEXT UNIQUE NOT NULL,
    password    TEXT NOT NULL,
    role        TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin','member')),
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS projects (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    description TEXT,
    status      TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','on_hold','completed')),
    due_date    TEXT,
    owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT
  );

  CREATE TABLE IF NOT EXISTS project_members (
    id          TEXT PRIMARY KEY,
    project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role        TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('member','lead')),
    joined_at   TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(project_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    description TEXT,
    status      TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo','in_progress','review','done')),
    priority    TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high','urgent')),
    due_date    TEXT,
    project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_by  TEXT NOT NULL REFERENCES users(id),
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT
  );
`);

// ── Helpers ──────────────────────────────────────────────
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ── Users ──────────────────────────────────────────────
function createUser({ name, email, password, role }) {
  const id = "u_" + uid();
  db.prepare(
    `INSERT INTO users (id,name,email,password,role) VALUES (?,?,?,?,?)`,
  ).run(id, name, email, password, role);
  return getUserById(id);
}
function getUserById(id) {
  return db
    .prepare(`SELECT id,name,email,role,created_at FROM users WHERE id=?`)
    .get(id);
}
function getUserByEmail(email) {
  return db.prepare(`SELECT * FROM users WHERE email=?`).get(email);
}
function getAllUsers() {
  return db
    .prepare(
      `SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC`,
    )
    .all();
}
function countUsers() {
  return db.prepare(`SELECT COUNT(*) as c FROM users`).get().c;
}

// ── Projects ──────────────────────────────────────────────
function createProject({ name, description, due_date, owner_id }) {
  const id = "p_" + uid();
  db.prepare(
    `INSERT INTO projects (id,name,description,due_date,owner_id) VALUES (?,?,?,?,?)`,
  ).run(id, name, description || null, due_date || null, owner_id);
  return getProjectById(id);
}
function getProjectById(id) {
  return db.prepare(`SELECT * FROM projects WHERE id=?`).get(id);
}
function getAllProjects() {
  return db.prepare(`SELECT * FROM projects ORDER BY created_at DESC`).all();
}
function getProjectsForUser(userId) {
  return db
    .prepare(
      `
    SELECT DISTINCT p.* FROM projects p
    LEFT JOIN project_members pm ON pm.project_id = p.id
    WHERE p.owner_id=? OR pm.user_id=?
    ORDER BY p.created_at DESC
  `,
    )
    .all(userId, userId);
}
function updateProject(id, fields) {
  const sets = Object.keys(fields)
    .map((k) => `${k}=?`)
    .join(",");
  db.prepare(
    `UPDATE projects SET ${sets}, updated_at=datetime('now') WHERE id=?`,
  ).run(...Object.values(fields), id);
  return getProjectById(id);
}
function deleteProject(id) {
  db.prepare(`DELETE FROM projects WHERE id=?`).run(id);
}

// ── Members ──────────────────────────────────────────────
function addMember(project_id, user_id, role = "member") {
  const id = "pm_" + uid();
  db.prepare(
    `INSERT OR IGNORE INTO project_members (id,project_id,user_id,role) VALUES (?,?,?,?)`,
  ).run(id, project_id, user_id, role);
  return getMembersForProject(project_id);
}
function removeMember(project_id, user_id) {
  db.prepare(
    `DELETE FROM project_members WHERE project_id=? AND user_id=?`,
  ).run(project_id, user_id);
}
function getMembersForProject(project_id) {
  return db
    .prepare(
      `
    SELECT pm.*, u.name, u.email, u.role as user_role
    FROM project_members pm
    JOIN users u ON u.id = pm.user_id
    WHERE pm.project_id=?
  `,
    )
    .all(project_id);
}
function isMember(project_id, user_id) {
  const proj = getProjectById(project_id);
  if (proj && proj.owner_id === user_id) return true;
  return !!db
    .prepare(`SELECT 1 FROM project_members WHERE project_id=? AND user_id=?`)
    .get(project_id, user_id);
}

// ── Tasks ──────────────────────────────────────────────
function createTask({
  title,
  description,
  status,
  priority,
  due_date,
  project_id,
  assignee_id,
  created_by,
}) {
  const id = "t_" + uid();
  db.prepare(
    `
    INSERT INTO tasks (id,title,description,status,priority,due_date,project_id,assignee_id,created_by)
    VALUES (?,?,?,?,?,?,?,?,?)
  `,
  ).run(
    id,
    title,
    description || null,
    status || "todo",
    priority || "medium",
    due_date || null,
    project_id,
    assignee_id || null,
    created_by,
  );
  return getTaskById(id);
}
function getTaskById(id) {
  return db
    .prepare(
      `
    SELECT t.*, u.name as assignee_name, u.email as assignee_email,
           p.name as project_name
    FROM tasks t
    LEFT JOIN users u ON u.id = t.assignee_id
    LEFT JOIN projects p ON p.id = t.project_id
    WHERE t.id=?
  `,
    )
    .get(id);
}
function getTasksByProject(project_id) {
  return db
    .prepare(
      `
    SELECT t.*, u.name as assignee_name, u.email as assignee_email
    FROM tasks t LEFT JOIN users u ON u.id=t.assignee_id
    WHERE t.project_id=? ORDER BY t.created_at DESC
  `,
    )
    .all(project_id);
}
function getTasksForUser(user_id) {
  return db
    .prepare(
      `
    SELECT t.*, p.name as project_name, u.name as assignee_name
    FROM tasks t
    LEFT JOIN projects p ON p.id=t.project_id
    LEFT JOIN users u ON u.id=t.assignee_id
    WHERE t.assignee_id=? ORDER BY t.created_at DESC
  `,
    )
    .all(user_id);
}
function getAllTasks() {
  return db
    .prepare(
      `
    SELECT t.*, p.name as project_name, u.name as assignee_name
    FROM tasks t
    LEFT JOIN projects p ON p.id=t.project_id
    LEFT JOIN users u ON u.id=t.assignee_id
    ORDER BY t.created_at DESC
  `,
    )
    .all();
}
function updateTask(id, fields) {
  const sets = Object.keys(fields)
    .map((k) => `${k}=?`)
    .join(",");
  db.prepare(
    `UPDATE tasks SET ${sets}, updated_at=datetime('now') WHERE id=?`,
  ).run(...Object.values(fields), id);
  return getTaskById(id);
}
function deleteTask(id) {
  db.prepare(`DELETE FROM tasks WHERE id=?`).run(id);
}

// ── Dashboard ──────────────────────────────────────────────
function getDashboard(userId, isAdmin) {
  const now = new Date().toISOString();
  let projects, tasks;
  if (isAdmin) {
    projects = getAllProjects();
    tasks = getAllTasks();
  } else {
    projects = getProjectsForUser(userId);
    const projectIds = projects.map((p) => p.id);
    tasks = projectIds.length
      ? db
          .prepare(
            `SELECT t.*, p.name as project_name, u.name as assignee_name
          FROM tasks t LEFT JOIN projects p ON p.id=t.project_id
          LEFT JOIN users u ON u.id=t.assignee_id
          WHERE t.project_id IN (${projectIds.map(() => "?").join(",")})
          ORDER BY t.created_at DESC`,
          )
          .all(...projectIds)
      : [];
  }
  const myTasks = tasks.filter((t) => t.assignee_id === userId);
  return {
    totalProjects: projects.length,
    totalTasks: tasks.length,
    myTasks: myTasks.length,
    tasksByStatus: {
      todo: tasks.filter((t) => t.status === "todo").length,
      in_progress: tasks.filter((t) => t.status === "in_progress").length,
      review: tasks.filter((t) => t.status === "review").length,
      done: tasks.filter((t) => t.status === "done").length,
    },
    overdueTasks: tasks.filter(
      (t) => t.due_date && t.due_date < now.slice(0, 10) && t.status !== "done",
    ).length,
    recentTasks: tasks.slice(0, 6),
  };
}

module.exports = {
  createUser,
  getUserById,
  getUserByEmail,
  getAllUsers,
  countUsers,
  createProject,
  getProjectById,
  getAllProjects,
  getProjectsForUser,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  getMembersForProject,
  isMember,
  createTask,
  getTaskById,
  getTasksByProject,
  getTasksForUser,
  getAllTasks,
  updateTask,
  deleteTask,
  getDashboard,
};
