const express = require('express');
const { body, query } = require('express-validator');

const MaintenanceBill = require('../models/maintenanceBill.model');
const Society = require('../models/society.model');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createAuditLog } = require('../utils/audit');

const router = express.Router();

router.post(
  '/',
  protect,
  allowRoles('manager'),
  [
    body('societyId').isMongoId(),
    body('title').isLength({ min: 2 }),
    body('month').isInt({ min: 1, max: 12 }),
    body('year').isInt({ min: 2000 }),
    body('dueDate').isISO8601(),
    body('baseAmount').isFloat({ min: 0 }),
  ],
  validate,
  async (req, res) => {
    const { societyId, title, month, year, dueDate, baseAmount, extraCharges = [] } = req.body;
    const society = await Society.findById(societyId);

    const societyManagerIds = (society?.managers || []).map((id) => id.toString());
    if (!society || !societyManagerIds.includes(req.user._id.toString())) {
      return res.status(403).json({ message: 'Invalid society for this manager.' });
    }

    const totalExtra = extraCharges.reduce((acc, item) => acc + Number(item.amount || 0), 0);
    const bill = await MaintenanceBill.create({
      society: society._id,
      title,
      month,
      year,
      dueDate,
      baseAmount,
      extraCharges,
      totalAmount: Number(baseAmount) + totalExtra,
      createdBy: req.user._id,
    });

    await createAuditLog({
      actor: req.user._id,
      action: 'bill_created',
      entityType: 'MaintenanceBill',
      entityId: bill._id.toString(),
      metadata: { month, year, totalAmount: bill.totalAmount },
    });

    return res.status(201).json(bill);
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

  const bills = await MaintenanceBill.find(filter).populate('society', 'name').sort({ createdAt: -1 });
  return res.json(bills);
});

module.exports = router;
