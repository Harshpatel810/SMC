const express = require('express');
const { query } = require('express-validator');

const AuditLog = require('../models/auditLog.model');
const Society = require('../models/society.model');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.get(
  '/',
  protect,
  allowRoles('admin', 'manager'),
  [query('action').optional().isString()],
  validate,
  async (req, res) => {
    const filter = {};
    if (req.query.action) {
      filter.action = String(req.query.action);
    }

    if (req.user.role === 'manager') {
      const societies = await Society.find({ managers: req.user._id }).select('_id');
      filter['metadata.societyId'] = { $in: societies.map((s) => s._id.toString()) };
    }

    const logs = await AuditLog.find(filter).populate('actor', 'fullName email role').sort({ createdAt: -1 }).limit(200);
    return res.json(logs);
  }
);

module.exports = router;
