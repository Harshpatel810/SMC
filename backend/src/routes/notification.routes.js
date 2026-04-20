const express = require('express');

const Notification = require('../models/notification.model');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', protect, async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  return res.json(notifications);
});

router.patch('/:id/read', protect, async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, user: req.user._id });
  if (!notification) {
    return res.status(404).json({ message: 'Notification not found.' });
  }

  notification.isRead = true;
  await notification.save();
  return res.json(notification);
});

module.exports = router;
