const express = require('express');
const User = require('../models/User');
const BlacklistedToken = require('../models/BlacklistedToken');
const { protect } = require('../middleware/auth');
const { signToken } = require('../utils/token');

const router = express.Router();

// POST /api/auth/register — create an account, return user + JWT.
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    const user = await User.create({ name: name.trim(), email, password });
    return res.status(201).json({ user: user.toSafeObject(), token: signToken(user._id) });
  } catch (error) {
    return next(error);
  }
});

// POST /api/auth/login — verify credentials, return user + JWT.
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    // Same message for unknown email and wrong password (don't leak which).
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    return res.json({ user: user.toSafeObject(), token: signToken(user._id) });
  } catch (error) {
    return next(error);
  }
});

// POST /api/auth/logout — blacklist the current token so it can't be reused.
router.post('/logout', protect, async (req, res, next) => {
  try {
    const expiresAt = req.tokenPayload?.exp
      ? new Date(req.tokenPayload.exp * 1000)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await BlacklistedToken.updateOne(
      { token: req.token },
      { $setOnInsert: { token: req.token, expiresAt } },
      { upsert: true }
    );
    return res.json({ message: 'Logged out successfully' });
  } catch (error) {
    return next(error);
  }
});

// GET /api/auth/me — current logged-in user.
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user.toSafeObject() });
});

module.exports = router;
