const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Provider = require('../models/Provider');
const { CATEGORY_KEYS } = require('../config/categories');
const { requireAuth } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, providerId: user.providerId || null },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, providerId: user.providerId || null };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, businessName, category, phone, ward } = req.body;

    if (!name || !name.trim()) return res.status(400).json({ message: 'Name is required' });
    if (!email || !emailRe.test(email)) return res.status(400).json({ message: 'A valid email is required' });
    if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (!['customer', 'provider'].includes(role)) return res.status(400).json({ message: 'Role must be customer or provider' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists — log in instead.' });
    }

    let providerCategory = null;
    if (role === 'provider') {
      if (!businessName || !businessName.trim()) {
        return res.status(400).json({ message: 'Business name is required for provider accounts' });
      }
      if (!CATEGORY_KEYS.includes(category)) {
        return res.status(400).json({ message: 'A valid service category is required for provider accounts' });
      }
      providerCategory = category;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash, role });

    if (role === 'provider') {
      const provider = await Provider.create({
        userId: user._id,
        businessName: businessName.trim(),
        category: providerCategory,
        phone: phone || '',
        location: { area: ward || '' }
      });
      user.providerId = provider._id;
      await user.save();
    }

    const token = signToken(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Registration failed' });
  }
});

// POST /api/auth/login
// Body: { email, password, expectedRole }
// expectedRole lets the client (which shows separate Customer/Provider login
// tabs) get a clear "wrong tab" error — but the real boundary is that the
// JWT issued below always carries the account's *actual* role, never
// whatever the client claims.
router.post('/login', async (req, res) => {
  try {
    const { email, password, expectedRole } = req.body;

    if (!email || !emailRe.test(email)) return res.status(400).json({ message: 'A valid email is required' });
    if (!password) return res.status(400).json({ message: 'Password is required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'No account found with this email — please register first.' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ message: 'Incorrect password.' });
    }

    if (expectedRole && expectedRole !== user.role) {
      return res.status(403).json({
        message: `This email is registered as a ${user.role}, not a ${expectedRole}. Switch tabs to log in.`,
        actualRole: user.role
      });
    }

    const token = signToken(user);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: 'Account no longer exists' });
  res.json({ user: publicUser(user) });
}));

module.exports = router;
