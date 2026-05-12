const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticate, requireProjectAccess, requireProjectOwner } = require('../middleware/auth');

// GET /api/projects
router.get('/', authenticate, (req, res) => {
  const projects = req.user.role === 'admin'
    ? db.getAllProjects()
    : db.getProjectsForUser(req.user.id);

  const enriched = projects.map(p => {
    const members = db.getMembersForProject(p.id);
    const tasks = db.getTasksByProject(p.id);
    return {
      ...p,
      memberCount: members.length + 1,
      taskCount: tasks.length,
      completedTasks: tasks.filter(t => t.status === 'done').length,
    };
  });
  res.json(enriched);
});

// POST /api/projects
router.post('/', authenticate, [
  body('name').trim().notEmpty().withMessage('Project name required'),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, description, due_date } = req.body;
  const project = db.createProject({ name, description, due_date, owner_id: req.user.id });
  res.status(201).json(project);
});

// GET /api/projects/:id
router.get('/:id', authenticate, requireProjectAccess, (req, res) => {
  const project = db.getProjectById(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const members = db.getMembersForProject(req.params.id);
  const tasks = db.getTasksByProject(req.params.id);
  const owner = db.getUserById(project.owner_id);
  res.json({ ...project, owner, members, tasks });
});

// PUT /api/projects/:id
router.put('/:id', authenticate, requireProjectOwner, [
  body('name').optional().trim().notEmpty(),
  body('status').optional().isIn(['active', 'on_hold', 'completed']),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const allowed = ['name', 'description', 'status', 'due_date'];
  const fields = {};
  allowed.forEach(k => { if (req.body[k] !== undefined) fields[k] = req.body[k]; });

  const updated = db.updateProject(req.params.id, fields);
  res.json(updated);
});

// DELETE /api/projects/:id
router.delete('/:id', authenticate, requireProjectOwner, (req, res) => {
  db.deleteProject(req.params.id);
  res.json({ message: 'Project deleted' });
});

// POST /api/projects/:id/members  — add member by email
router.post('/:id/members', authenticate, requireProjectOwner, [
  body('email').isEmail().normalizeEmail(),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const user = db.getUserByEmail(req.body.email);
  if (!user) return res.status(404).json({ error: 'No user with that email' });

  const project = db.getProjectById(req.params.id);
  if (project.owner_id === user.id)
    return res.status(400).json({ error: 'User is already the owner' });

  db.addMember(req.params.id, user.id, req.body.role || 'member');
  const members = db.getMembersForProject(req.params.id);
  res.status(201).json({ message: 'Member added', members });
});

// DELETE /api/projects/:id/members/:userId
router.delete('/:id/members/:userId', authenticate, requireProjectOwner, (req, res) => {
  db.removeMember(req.params.id, req.params.userId);
  res.json({ message: 'Member removed' });
});

module.exports = router;