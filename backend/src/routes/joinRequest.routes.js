const express = require('express');
const { body, query } = require('express-validator');

const JoinRequest = require('../models/joinRequest.model');
const Society = require('../models/society.model');
const User = require('../models/user.model');
const Notification = require('../models/notification.model');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createAuditLog } = require('../utils/audit');
const { normalizeWing } = require('../utils/wings');

const router = express.Router();

router.post(
  '/',
  protect,
  allowRoles('user'),
  [
    body('inviteCode').isLength({ min: 4 }),
    body('wing').isLength({ min: 1, max: 1 }),
    body('name').isLength({ min: 2 }),
    body('phone').isLength({ min: 8 }),
    body('flatNumber').optional().isString(),
    body('buildingName').optional().isString(),
  ],
  validate,
  async (req, res) => {
    const { inviteCode, name, phone, flatNumber, buildingName } = req.body;
    const wing = normalizeWing(req.body.wing);
    const society = await Society.findOne({ inviteCode: String(inviteCode).trim().toUpperCase() });

    if (!society) {
      return res.status(404).json({ message: 'Invite code is invalid.' });
    }

    const managerIdsForWing = (society.wingAssignments || [])
      .filter((item) => item.wing === wing)
      .map((item) => item.manager?.toString());

    if (managerIdsForWing.length === 0) {
      return res.status(400).json({ message: `Wing ${wing} is not yet assigned to any manager.` });
    }

    const joinRequest = await JoinRequest.findOneAndUpdate(
      { user: req.user._id, society: society._id },
      { user: req.user._id, society: society._id, wing, name, phone, flatNumber, buildingName, status: 'pending' },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Notification.insertMany(
      managerIdsForWing.map((managerId) => ({
        user: managerId,
        society: society._id,
        message: `${name} requested to join ${society.name} for wing ${wing}`,
        type: 'join',
      }))
    );

    await createAuditLog({
      actor: req.user._id,
      action: 'join_request_submitted',
      entityType: 'JoinRequest',
      entityId: joinRequest._id.toString(),
      metadata: { societyId: society._id.toString() },
    });

    return res.status(201).json(joinRequest);
  }
);

router.get('/', protect, [query('status').optional().isString()], validate, async (req, res) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  const filter = status ? { status } : {};

  if (req.user.role === 'manager') {
    const societies = await Society.find({ managers: req.user._id }).select('_id wingAssignments');
    const managerSocietyIds = societies.map((s) => s._id);
    const allowedWingsBySociety = new Map(
      societies.map((society) => [
        society._id.toString(),
        (society.wingAssignments || [])
          .filter((item) => item.manager?.toString() === req.user._id.toString())
          .map((item) => item.wing),
      ])
    );

    const requests = await JoinRequest.find({ ...filter, society: { $in: managerSocietyIds } })
      .populate('user', 'fullName email phone')
      .populate('society', 'name inviteCode')
      .sort({ createdAt: -1 });

    const scoped = requests.filter((item) => {
      const allowedWings = allowedWingsBySociety.get(item.society?._id?.toString() || '');
      return Array.isArray(allowedWings) && allowedWings.includes(item.wing);
    });

    return res.json(scoped);
  }

  const ownRequests = await JoinRequest.find({ ...filter, user: req.user._id }).populate('society', 'name inviteCode').sort({ createdAt: -1 });
  return res.json(ownRequests);
});

router.patch('/:id/review', protect, allowRoles('manager'), [body('status').isIn(['approved', 'rejected'])], validate, async (req, res) => {
  const { status, rejectionReason } = req.body;
  const request = await JoinRequest.findById(req.params.id).populate('society');
  if (!request) {
    return res.status(404).json({ message: 'Join request not found.' });
  }

  const societyManagerIds = (request.society.managers || []).map((id) => id.toString());
  if (!societyManagerIds.includes(req.user._id.toString())) {
    return res.status(403).json({ message: 'You can only review requests for your societies.' });
  }

  const managerAssignedWing = (request.society.wingAssignments || []).find(
    (item) => item.manager?.toString() === req.user._id.toString() && item.wing === request.wing
  );
  if (!managerAssignedWing) {
    return res.status(403).json({ message: `You are not assigned to wing ${request.wing}.` });
  }

  request.status = status;
  request.rejectionReason = status === 'rejected' ? rejectionReason || 'Not specified' : undefined;
  request.reviewedBy = req.user._id;
  request.reviewedAt = new Date();
  await request.save();

  const targetUser = await User.findById(request.user);
  if (targetUser) {
    targetUser.phone = request.phone;

    const existingMembership = targetUser.memberships.find((m) => m.society.toString() === request.society._id.toString());
    if (existingMembership) {
      existingMembership.wing = request.wing;
      existingMembership.flatNumber = request.flatNumber;
      existingMembership.buildingName = request.buildingName;
      existingMembership.status = status;
      existingMembership.approvedBy = req.user._id;
      existingMembership.approvedAt = new Date();
    } else {
      targetUser.memberships.push({
        society: request.society._id,
        wing: request.wing,
        flatNumber: request.flatNumber,
        buildingName: request.buildingName,
        status,
        approvedBy: req.user._id,
        approvedAt: new Date(),
      });
    }

    if (status === 'approved') {
      targetUser.userApprovalStatus = 'approved';
    } else {
      const hasApprovedMembership = (targetUser.memberships || []).some((membership) => membership.status === 'approved');
      targetUser.userApprovalStatus = hasApprovedMembership ? 'approved' : 'rejected';
    }

    await targetUser.save();

    await Notification.create({
      user: targetUser._id,
      society: request.society._id,
      message: `Your join request for ${request.society.name} was ${status}.`,
      type: 'join',
    });
  }

  await createAuditLog({
    actor: req.user._id,
    action: `join_request_${status}`,
    entityType: 'JoinRequest',
    entityId: request._id.toString(),
    metadata: { reviewedAt: request.reviewedAt },
  });

  return res.json(request);
});

module.exports = router;
