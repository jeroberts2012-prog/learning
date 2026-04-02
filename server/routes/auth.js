'use strict';

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');

// Hash the password from env once at startup
let passwordHash = null;

async function getPasswordHash() {
  if (!passwordHash) {
    const raw = process.env.EMPLOYEE_PASSWORD || 'changeme';
    passwordHash = await bcrypt.hash(raw, 10);
  }
  return passwordHash;
}

// Pre-compute hash at startup so first login isn't slow
getPasswordHash();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  const expectedUsername = process.env.EMPLOYEE_USERNAME || 'admin';
  const hash = await getPasswordHash();

  if (username !== expectedUsername) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const match = await bcrypt.compare(password, hash);
  if (!match) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  req.session.authenticated = true;
  res.json({ ok: true });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

// GET /api/auth/me — used by dashboard pages to check auth on load
router.get('/me', (req, res) => {
  if (!req.session.authenticated) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  res.json({ ok: true, username: process.env.EMPLOYEE_USERNAME || 'admin' });
});

// Middleware to protect dashboard routes
function requireAuth(req, res, next) {
  if (!req.session.authenticated) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

module.exports = router;
module.exports.requireAuth = requireAuth;
