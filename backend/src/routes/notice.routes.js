const express = require('express');
const { body, query } = require('express-validator');

const Notice = require('../models/notice.model');
const Society = require('../models/society.model');
const Notification = require('../models/notification.model');
const User = require('../models/user.model');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.post(
  '/',
  protect,
  allowRoles('manager'),
  [body('societyId').isMongoId(), body('title').isLength({ min: 2 }), body('description').isLength({ min: 3 })],
  validate,
  async (req, res) => {
    const { societyId, title, description } = req.body;
    const society = await Society.findById(societyId);

    const societyManagerIds = (society?.managers || []).map((id) => id.toString());
    if (!society || !societyManagerIds.includes(req.user._id.toString())) {
      return res.status(403).json({ message: 'Cannot post notice for this society.' });
    }

    const notice = await Notice.create({ society: society._id, title, description, postedBy: req.user._id });

    const members = await User.find({
      memberships: { $elemMatch: { society: society._id, status: 'approved' } },
    }).select('_id');

    if (members.length > 0) {
      await Notification.insertMany(
        members.map((member) => ({
          user: member._id,
          society: society._id,
          message: `New notice: ${title}`,
          type: 'notice',
        }))
      );
    }

    return res.status(201).json(notice);
  }
);

router.get('/', protect, [query('societyId').optional().isMongoId()], validate, async (req, res) => {
  const filter = {};

  if (req.query.societyId) {
    filter.society = req.query.societyId;
  }

  if (req.user.role === 'manager') {
    const societies = await Society.find({ managers: req.user._id }).select('_id');
    filter.society = { $in: societies.map((s) => s._id) };
  }

  if (req.user.role === 'user') {
    const approvedSocietyIds = req.user.memberships.filter((m) => m.status === 'approved').map((m) => m.society.toString());
    if (req.query.societyId) {
      const requestedSocietyId = String(req.query.societyId);
      if (!approvedSocietyIds.includes(requestedSocietyId)) {
        return res.status(403).json({ message: 'You are not approved in this society.' });
      }
      filter.society = requestedSocietyId;
    } else {
      filter.society = { $in: approvedSocietyIds };
    }
  }

  const notices = await Notice.find(filter).populate('society', 'name').populate('postedBy', 'fullName').sort({ createdAt: -1 });
  return res.json(notices);
});

module.exports = router;
