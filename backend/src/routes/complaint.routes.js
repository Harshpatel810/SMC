const express = require('express');
const { body, query } = require('express-validator');

const Complaint = require('../models/complaint.model');
const Society = require('../models/society.model');
const Notification = require('../models/notification.model');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.post(
  '/',
  protect,
  allowRoles('user'),
  [
    body('societyId').isMongoId(),
    body('title').isLength({ min: 2 }),
    body('description').isLength({ min: 5 }),
  ],
  validate,
  async (req, res) => {
    const { societyId, title, description } = req.body;
    const membership = req.user.memberships.find((m) => m.society.toString() === societyId && m.status === 'approved');
    if (!membership) {
      return res.status(403).json({ message: 'Only approved members can raise complaints.' });
    }

    const complaint = await Complaint.create({
      society: societyId,
      user: req.user._id,
      title,
      description,
      status: 'open',
    });

    const society = await Society.findById(societyId);
    if (society) {
      const managerIds = society.managers && society.managers.length > 0 ? society.managers : society.manager ? [society.manager] : [];
      if (managerIds.length > 0) {
        await Notification.insertMany(
          managerIds.map((managerId) => ({
            user: managerId,
            society: society._id,
            message: `New complaint raised: ${title}`,
            type: 'complaint',
          }))
        );
      }
    }

    return res.status(201).json(complaint);
  }
);

router.get('/', protect, [query('status').optional().isString(), query('societyId').optional().isMongoId()], validate, async (req, res) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  const filter = status ? { status } : {};

  if (req.user.role === 'manager') {
    const societies = await Society.find({ managers: req.user._id }).select('_id');
    const complaints = await Complaint.find({ ...filter, society: { $in: societies.map((s) => s._id) } })
      .populate('society', 'name')
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 });
    return res.json(complaints);
  }

  const ownFilter = { ...filter, user: req.user._id };
  if (req.query.societyId) {
    const approvedSocietyIds = req.user.memberships.filter((m) => m.status === 'approved').map((m) => m.society.toString());
    const requestedSocietyId = String(req.query.societyId);
    if (!approvedSocietyIds.includes(requestedSocietyId)) {
      return res.status(403).json({ message: 'You are not approved in this society.' });
    }
    ownFilter.society = requestedSocietyId;
  }

  const ownComplaints = await Complaint.find(ownFilter).populate('society', 'name').sort({ createdAt: -1 });
  return res.json(ownComplaints);
});

router.patch('/:id', protect, allowRoles('manager'), [body('status').isIn(['open', 'in_progress', 'resolved'])], validate, async (req, res) => {
  const complaint = await Complaint.findById(req.params.id).populate('society');
  if (!complaint) {
    return res.status(404).json({ message: 'Complaint not found.' });
  }

  const societyManagerIds = (complaint.society.managers || []).map((id) => id.toString());
  if (!societyManagerIds.includes(req.user._id.toString())) {
    return res.status(403).json({ message: 'Cannot update this complaint.' });
  }

  complaint.status = req.body.status;
  complaint.managerComment = req.body.managerComment || complaint.managerComment;
  await complaint.save();

  await Notification.create({
    user: complaint.user,
    society: complaint.society._id,
    message: `Your complaint status changed to ${complaint.status}.`,
    type: 'complaint',
  });

  return res.json(complaint);
});

module.exports = router;
