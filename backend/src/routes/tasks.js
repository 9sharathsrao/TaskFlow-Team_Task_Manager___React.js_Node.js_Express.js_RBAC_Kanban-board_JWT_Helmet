const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticate, requireProjectAccess } = require('../middleware/auth');

// GET /api/tasks  — my tasks (or all for admin)
router.get('/', authenticate, (req, res) => {
  const tasks = req.user.role === 'admin'
    ? db.getAllTasks()
    : db.getTasksForUser(req.user.id);
  res.json(tasks);
});

// GET /api/tasks/project/:projectId
router.get('/project/:projectId', authenticate, requireProjectAccess, (req, res) => {
  res.json(db.getTasksByProject(req.params.projectId));
});

// POST /api/tasks/project/:projectId
router.post('/project/:projectId', authenticate, requireProjectAccess, [
  body('title').trim().notEmpty().withMessage('Title required'),
  body('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { title, description, assignee_id, status, priority, due_date } = req.body;

  if (assignee_id && !db.isMember(req.params.projectId, assignee_id))
    return res.status(400).json({ error: 'Assignee is not a project member' });

  const task = db.createTask({
    title, description, status, priority, due_date,
    project_id: req.params.projectId,
    assignee_id: assignee_id || null,
    created_by: req.user.id,
  });
  res.status(201).json(task);
});

// GET /api/tasks/:id
router.get('/:id', authenticate, (req, res) => {
  const task = db.getTaskById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role !== 'admin' && !db.isMember(task.project_id, req.user.id))
    return res.status(403).json({ error: 'Access denied' });
  res.json(task);
});

// PUT /api/tasks/:id
router.put('/:id', authenticate, [
  body('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const task = db.getTaskById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role !== 'admin' && !db.isMember(task.project_id, req.user.id))
    return res.status(403).json({ error: 'Access denied' });

  if (req.body.assignee_id && !db.isMember(task.project_id, req.body.assignee_id))
    return res.status(400).json({ error: 'Assignee is not a project member' });

  const allowed = ['title', 'description', 'status', 'priority', 'due_date', 'assignee_id'];
  const fields = {};
  allowed.forEach(k => { if (req.body[k] !== undefined) fields[k] = req.body[k]; });

  res.json(db.updateTask(req.params.id, fields));
});

// DELETE /api/tasks/:id
router.delete('/:id', authenticate, (req, res) => {
  const task = db.getTaskById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const project = db.getProjectById(task.project_id);
  const isOwner = project?.owner_id === req.user.id;
  const isCreator = task.created_by === req.user.id;

  if (req.user.role !== 'admin' && !isOwner && !isCreator)
    return res.status(403).json({ error: 'Not allowed to delete this task' });

  db.deleteTask(req.params.id);
  res.json({ message: 'Task deleted' });
});

module.exports = router;