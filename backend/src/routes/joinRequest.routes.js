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

const router = express.Router();

router.post(
  '/',
  protect,
  allowRoles('user'),
  [
    body('inviteCode').isLength({ min: 4 }),
    body('name').isLength({ min: 2 }),
    body('phone').isLength({ min: 8 }),
    body('flatNumber').notEmpty(),
    body('buildingName').notEmpty(),
  ],
  validate,
  async (req, res) => {
    const { inviteCode, name, phone, flatNumber, buildingName } = req.body;
    const society = await Society.findOne({ inviteCode: String(inviteCode).trim().toUpperCase() });

    if (!society) {
      return res.status(404).json({ message: 'Invite code is invalid.' });
    }

    const joinRequest = await JoinRequest.findOneAndUpdate(
      { user: req.user._id, society: society._id },
      { user: req.user._id, society: society._id, name, phone, flatNumber, buildingName, status: 'pending' },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const managerIds = society.managers && society.managers.length > 0 ? society.managers : society.manager ? [society.manager] : [];
    if (managerIds.length > 0) {
      await Notification.insertMany(
        managerIds.map((managerId) => ({
          user: managerId,
          society: society._id,
          message: `${name} requested to join ${society.name}`,
          type: 'join',
        }))
      );
    }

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
    const societies = await Society.find({ managers: req.user._id }).select('_id');
    const requests = await JoinRequest.find({ ...filter, society: { $in: societies.map((s) => s._id) } })
      .populate('user', 'fullName email phone')
      .populate('society', 'name inviteCode')
      .sort({ createdAt: -1 });
    return res.json(requests);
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
      existingMembership.flatNumber = request.flatNumber;
      existingMembership.buildingName = request.buildingName;
      existingMembership.status = status;
      existingMembership.approvedBy = req.user._id;
      existingMembership.approvedAt = new Date();
    } else {
      targetUser.memberships.push({
        society: request.society._id,
        flatNumber: request.flatNumber,
        buildingName: request.buildingName,
        status,
        approvedBy: req.user._id,
        approvedAt: new Date(),
      });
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
