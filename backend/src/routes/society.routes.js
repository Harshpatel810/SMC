const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { body, query } = require('express-validator');

const Society = require('../models/society.model');
const User = require('../models/user.model');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createAuditLog } = require('../utils/audit');

const router = express.Router();

const buildGeneratedPassword = () => `Mgr@${crypto.randomBytes(4).toString('hex')}`;

const getOrCreateManager = async ({ managerEmail, managerPassword, managerName }) => {
  const normalizedEmail = String(managerEmail || '').trim().toLowerCase();
  const normalizedName = String(managerName || '').trim() || normalizedEmail.split('@')[0] || 'Manager';
  const manualPassword = managerPassword ? String(managerPassword) : null;

  let manager = await User.findOne({ email: normalizedEmail });
  if (manager) {
    manager.role = 'manager';
    if (manualPassword) {
      manager.passwordHash = await bcrypt.hash(manualPassword, 10);
    }
    await manager.save();
    return { manager, generatedPassword: null, created: false };
  }

  const generatedPassword = manualPassword || buildGeneratedPassword();
  manager = await User.create({
    fullName: normalizedName,
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(generatedPassword, 10),
    role: 'manager',
  });

  return {
    manager,
    generatedPassword: manualPassword ? null : generatedPassword,
    created: true,
  };
};

router.post(
  '/',
  protect,
  allowRoles('admin'),
  [body('name').isLength({ min: 2 }), body('managerEmail').isEmail(), body('managerPassword').optional().isLength({ min: 6 })],
  validate,
  async (req, res) => {
    const { name, address, managerEmail, managerPassword, managerName } = req.body;

    const { manager, generatedPassword } = await getOrCreateManager({
      managerEmail,
      managerPassword,
      managerName,
    });

    const inviteCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const society = await Society.create({
      name,
      manager: manager._id,
      managers: [manager._id],
      inviteCode,
      address,
    });

    manager.managedSocieties = [...new Set([...manager.managedSocieties.map((id) => id.toString()), society._id.toString()])];
    await manager.save();

    await createAuditLog({
      actor: req.user._id,
      action: 'society_created',
      entityType: 'Society',
      entityId: society._id.toString(),
      metadata: { name: society.name },
    });

    return res.status(201).json({
      society,
      manager: {
        id: manager._id,
        email: manager.email,
        fullName: manager.fullName,
      },
      generatedPassword,
    });
  }
);

router.post(
  '/:id/managers',
  protect,
  allowRoles('admin'),
  [body('managerEmail').isEmail(), body('managerPassword').optional().isLength({ min: 6 })],
  validate,
  async (req, res) => {
    const society = await Society.findById(req.params.id);
    if (!society) {
      return res.status(404).json({ message: 'Society not found.' });
    }

    const { managerEmail, managerPassword, managerName } = req.body;
    const { manager, generatedPassword } = await getOrCreateManager({
      managerEmail,
      managerPassword,
      managerName,
    });

    const managerIds = new Set((society.managers || []).map((id) => id.toString()));
    managerIds.add(manager._id.toString());
    society.managers = [...managerIds];
    if (!society.manager) {
      society.manager = manager._id;
    }
    await society.save();

    manager.managedSocieties = [...new Set([...manager.managedSocieties.map((id) => id.toString()), society._id.toString()])];
    await manager.save();

    await createAuditLog({
      actor: req.user._id,
      action: 'society_manager_added',
      entityType: 'Society',
      entityId: society._id.toString(),
      metadata: { managerId: manager._id.toString() },
    });

    return res.json({
      society,
      manager: {
        id: manager._id,
        email: manager.email,
        fullName: manager.fullName,
      },
      generatedPassword,
    });
  }
);

router.get('/', protect, [query('q').optional().isString()], validate, async (req, res) => {
  const q = req.query.q ? String(req.query.q).trim() : '';
  const filter = q ? { name: { $regex: q, $options: 'i' } } : {};

  if (req.user.role === 'admin') {
    const societies = await Society.find(filter).populate('managers', 'fullName email').sort({ createdAt: -1 });
    return res.json(societies);
  }

  if (req.user.role === 'manager') {
    const societies = await Society.find({ ...filter, managers: req.user._id }).populate('managers', 'fullName email').sort({ createdAt: -1 });
    return res.json(societies);
  }

  const societyIds = req.user.memberships.filter((m) => m.status === 'approved').map((m) => m.society);
  const societies = await Society.find({ ...filter, _id: { $in: societyIds } }).sort({ createdAt: -1 });
  return res.json(societies);
});

router.get('/by-invite/:inviteCode', protect, async (req, res) => {
  const inviteCode = String(req.params.inviteCode || '').toUpperCase();
  const society = await Society.findOne({ inviteCode, isActive: true }).select('name inviteCode address managers');
  if (!society) {
    return res.status(404).json({ message: 'Invalid invite code.' });
  }
  return res.json(society);
});

router.get('/managers/list', protect, allowRoles('admin'), async (req, res) => {
  const managers = await User.find({ role: 'manager' }).select('fullName email role').sort({ createdAt: -1 });
  return res.json(managers);
});

module.exports = router;
