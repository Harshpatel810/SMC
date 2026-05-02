const express = require('express');
const crypto = require('crypto');
const { body, query } = require('express-validator');

const Society = require('../models/society.model');
const User = require('../models/user.model');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createAuditLog } = require('../utils/audit');
const { WINGS, normalizeWingList } = require('../utils/wings');

const router = express.Router();

const createRandomCode = (prefix, bytes = 3) => `${prefix}-${crypto.randomBytes(bytes).toString('hex').toUpperCase()}`;

const generateUniqueCode = async (field, prefix, bytes = 3) => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const value = createRandomCode(prefix, bytes);
    // eslint-disable-next-line no-await-in-loop
    const exists = await Society.exists({ [field]: value });
    if (!exists) {
      return value;
    }
  }
  return createRandomCode(prefix, bytes + 1);
};

const ensureManagerSocietyAccess = (society, managerId) => {
  const managerIds = (society.managers || []).map((id) => id.toString());
  return managerIds.includes(String(managerId));
};

const upsertManagerWingAssignmentOnUser = (user, societyId, wings) => {
  const targetSocietyId = String(societyId);
  const existing = (user.managerWingAssignments || []).find((item) => String(item.society) === targetSocietyId);
  if (existing) {
    existing.wings = wings;
    return;
  }
  user.managerWingAssignments.push({ society: societyId, wings });
};

const cleanSocietyWingAssignments = (society) => {
  const managerIds = new Set((society.managers || []).map((id) => id.toString()));
  society.wingAssignments = (society.wingAssignments || []).filter((item) => managerIds.has(String(item.manager)));
};

router.post(
  '/',
  protect,
  allowRoles('admin'),
  [body('name').isLength({ min: 2 })],
  validate,
  async (req, res) => {
    const { name, address } = req.body;

    const inviteCode = await generateUniqueCode('inviteCode', 'SOC', 3);
    const managerSignupId = await generateUniqueCode('managerSignupId', 'MGR', 4);
    const society = await Society.create({
      name,
      managers: [],
      wingAssignments: [],
      inviteCode,
      managerSignupId,
      address,
    });

    await createAuditLog({
      actor: req.user._id,
      action: 'society_created',
      entityType: 'Society',
      entityId: society._id.toString(),
      metadata: { name: society.name },
    });

    return res.status(201).json({
      society,
      credentials: {
        inviteCode,
        managerSignupId,
      },
    });
  }
);

router.get('/', protect, [query('q').optional().isString()], validate, async (req, res) => {
  const q = req.query.q ? String(req.query.q).trim() : '';
  const filter = q ? { name: { $regex: q, $options: 'i' } } : {};

  if (req.user.role === 'admin') {
    const societies = await Society.find(filter)
      .populate('managers', 'fullName email managerApprovalStatus')
      .populate('wingAssignments.manager', 'fullName email')
      .sort({ createdAt: -1 });
    return res.json(societies);
  }

  if (req.user.role === 'manager') {
    const societies = await Society.find({ ...filter, managers: req.user._id })
      .populate('managers', 'fullName email')
      .populate('wingAssignments.manager', 'fullName email')
      .sort({ createdAt: -1 });
    return res.json(societies);
  }

  const societyIds = req.user.memberships.filter((m) => m.status === 'approved').map((m) => m.society);
  const societies = await Society.find({ ...filter, _id: { $in: societyIds } }).sort({ createdAt: -1 });
  return res.json(societies);
});

router.get('/by-invite/:inviteCode', protect, async (req, res) => {
  const inviteCode = String(req.params.inviteCode || '').toUpperCase();
  const society = await Society.findOne({ inviteCode, isActive: true }).select('name inviteCode managerSignupId address managers');
  if (!society) {
    return res.status(404).json({ message: 'Invalid invite code.' });
  }
  return res.json(society);
});

router.get('/managers/list', protect, allowRoles('admin'), async (req, res) => {
  const managers = await User.find({ role: 'manager' })
    .select('fullName email role managerApprovalStatus managerRequestedSociety')
    .populate('managerRequestedSociety', 'name inviteCode')
    .sort({ createdAt: -1 });
  return res.json(managers);
});

router.get('/manager-signup-requests', protect, allowRoles('admin'), async (req, res) => {
  const pendingManagers = await User.find({ role: 'manager', managerApprovalStatus: 'pending' })
    .select('firstName lastName fullName email phone createdAt managerRequestedSociety')
    .populate('managerRequestedSociety', 'name inviteCode managerSignupId')
    .sort({ createdAt: -1 });
  return res.json(pendingManagers);
});

router.patch(
  '/manager-signup-requests/:managerUserId/review',
  protect,
  allowRoles('admin'),
  [body('status').isIn(['approved', 'rejected'])],
  validate,
  async (req, res) => {
    const { status } = req.body;
    const managerUser = await User.findById(req.params.managerUserId);
    if (!managerUser || managerUser.role !== 'manager') {
      return res.status(404).json({ message: 'Manager request not found.' });
    }

    if (!managerUser.managerRequestedSociety) {
      return res.status(400).json({ message: 'Manager does not have a requested society.' });
    }

    const society = await Society.findById(managerUser.managerRequestedSociety);
    if (!society) {
      return res.status(404).json({ message: 'Requested society not found.' });
    }

    managerUser.managerApprovalStatus = status;
    if (status === 'approved') {
      const managerIds = new Set((society.managers || []).map((id) => id.toString()));
      managerIds.add(managerUser._id.toString());
      society.managers = [...managerIds];
      if (!society.manager) {
        society.manager = managerUser._id;
      }

      managerUser.managedSocieties = [...new Set([...(managerUser.managedSocieties || []).map((id) => id.toString()), society._id.toString()])];
      upsertManagerWingAssignmentOnUser(managerUser, society._id, []);
    } else {
      cleanSocietyWingAssignments(society);
    }

    await Promise.all([managerUser.save(), society.save()]);

    await createAuditLog({
      actor: req.user._id,
      action: `manager_signup_${status}`,
      entityType: 'User',
      entityId: managerUser._id.toString(),
      metadata: { societyId: society._id.toString() },
    });

    return res.json({
      message: `Manager request ${status}.`,
      manager: managerUser,
      society,
    });
  }
);

router.get('/:id/wing-options', protect, allowRoles('manager'), async (req, res) => {
  const society = await Society.findById(req.params.id).select('name wingAssignments managers');
  if (!society) {
    return res.status(404).json({ message: 'Society not found.' });
  }

  if (!ensureManagerSocietyAccess(society, req.user._id)) {
    return res.status(403).json({ message: 'You are not assigned to this society.' });
  }

  const currentWings = (society.wingAssignments || [])
    .filter((item) => String(item.manager) === req.user._id.toString())
    .map((item) => item.wing);
  const blockedWings = new Set(
    (society.wingAssignments || [])
      .filter((item) => String(item.manager) !== req.user._id.toString())
      .map((item) => item.wing)
  );
  const availableWings = WINGS.filter((wing) => !blockedWings.has(wing) || currentWings.includes(wing));

  return res.json({
    societyId: society._id,
    societyName: society.name,
    allWings: WINGS,
    currentWings,
    availableWings,
  });
});

router.put(
  '/:id/wings',
  protect,
  allowRoles('manager'),
  [body('wings').isArray({ min: 1 })],
  validate,
  async (req, res) => {
    const society = await Society.findById(req.params.id);
    if (!society) {
      return res.status(404).json({ message: 'Society not found.' });
    }

    if (!ensureManagerSocietyAccess(society, req.user._id)) {
      return res.status(403).json({ message: 'You are not assigned to this society.' });
    }

    const requestedWings = normalizeWingList(req.body.wings || []);
    if (requestedWings.length === 0) {
      return res.status(400).json({ message: 'Please select at least one valid wing.' });
    }

    const conflictingWings = (society.wingAssignments || [])
      .filter((item) => String(item.manager) !== req.user._id.toString() && requestedWings.includes(item.wing))
      .map((item) => item.wing);

    if (conflictingWings.length > 0) {
      return res.status(409).json({ message: `Wings already assigned: ${[...new Set(conflictingWings)].join(', ')}` });
    }

    const retainedAssignments = (society.wingAssignments || []).filter((item) => String(item.manager) !== req.user._id.toString());
    const newAssignments = requestedWings.map((wing) => ({ wing, manager: req.user._id }));
    society.wingAssignments = [...retainedAssignments, ...newAssignments];
    await society.save();

    const managerUser = await User.findById(req.user._id);
    if (managerUser) {
      upsertManagerWingAssignmentOnUser(managerUser, society._id, requestedWings);
      await managerUser.save();
    }

    return res.json({
      message: 'Wing assignment updated successfully.',
      societyId: society._id,
      wings: requestedWings,
    });
  }
);

module.exports = router;
