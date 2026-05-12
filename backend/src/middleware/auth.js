const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'taskflow_dev_secret';

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(header.slice(7), JWT_SECRET);
    const user = db.getUserById(decoded.userId);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin')
    return res.status(403).json({ error: 'Admin access required' });
  next();
}

function requireProjectAccess(req, res, next) {
  const projectId = req.params.projectId || req.params.id;
  if (req.user.role === 'admin') return next();
  const project = db.getProjectById(projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (!db.isMember(projectId, req.user.id))
    return res.status(403).json({ error: 'Not a member of this project' });
  next();
}

function requireProjectOwner(req, res, next) {
  const projectId = req.params.projectId || req.params.id;
  if (req.user.role === 'admin') return next();
  const project = db.getProjectById(projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (project.owner_id !== req.user.id)
    return res.status(403).json({ error: 'Only project owner can do this' });
  next();
}

module.exports = { authenticate, requireAdmin, requireProjectAccess, requireProjectOwner, JWT_SECRET };