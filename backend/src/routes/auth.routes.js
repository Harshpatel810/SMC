const express = require('express');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');

const User = require('../models/user.model');
const { generateToken } = require('../utils/token');
const { validate } = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.post(
  '/signup',
  [
    body('fullName').isLength({ min: 2 }),
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
  ],
  validate,
  async (req, res) => {
    const { fullName, email, password, phone } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPassword = String(password || '');

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered.' });
    }

    const passwordHash = await bcrypt.hash(normalizedPassword, 10);
    const user = await User.create({
      fullName,
      email: normalizedEmail,
      passwordHash,
      phone,
      role: 'user',
    });

    return res.status(201).json({
      token: generateToken(user._id.toString()),
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        phone: user.phone,
      },
    });
  }
);

router.post(
  '/login',
  [body('email').isEmail(), body('password').notEmpty()],
  validate,
  async (req, res) => {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPassword = String(password || '');
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const matches = await bcrypt.compare(normalizedPassword, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    return res.json({
      token: generateToken(user._id.toString()),
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        phone: user.phone,
        memberships: user.memberships,
        managedSocieties: user.managedSocieties,
      },
    });
  }
);

router.get('/me', protect, async (req, res) => {
  const freshUser = await User.findById(req.user._id).select('-passwordHash').populate('memberships.society', 'name inviteCode');
  return res.json(freshUser);
});

router.post(
  '/change-password',
  protect,
  [body('currentPassword').notEmpty(), body('newPassword').isLength({ min: 6 })],
  validate,
  async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const matches = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!matches) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();

    return res.json({ message: 'Password updated successfully.' });
  }
);

module.exports = router;
