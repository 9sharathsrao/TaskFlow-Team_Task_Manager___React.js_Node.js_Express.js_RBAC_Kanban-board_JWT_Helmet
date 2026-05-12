const router = require('express').Router();
const db = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

// GET /api/users  — admin only
router.get('/', authenticate, requireAdmin, (req, res) => {
  res.json(db.getAllUsers());
});

// GET /api/dashboard
router.get('/dashboard', authenticate, (req, res) => {
  const stats = db.getDashboard(req.user.id, req.user.role === 'admin');
  res.json(stats);
});

module.exports = router;