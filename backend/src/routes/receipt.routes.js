const express = require('express');
const { query } = require('express-validator');

const Receipt = require('../models/receipt.model');
const Society = require('../models/society.model');
const { protect } = require('../middleware/auth.middleware');
const { generateReceiptPdfBuffer } = require('../utils/receiptPdf');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.get('/', protect, [query('societyId').optional().isMongoId()], validate, async (req, res) => {
  const filter = {};

  if (req.user.role === 'manager') {
    const societies = await Society.find({ managers: req.user._id }).select('_id');
    filter.society = { $in: societies.map((s) => s._id) };
  }

  if (req.user.role === 'user') {
    filter.user = req.user._id;
    if (req.query.societyId) {
      const approvedSocietyIds = req.user.memberships.filter((m) => m.status === 'approved').map((m) => m.society.toString());
      const requestedSocietyId = String(req.query.societyId);
      if (!approvedSocietyIds.includes(requestedSocietyId)) {
        return res.status(403).json({ message: 'You are not approved in this society.' });
      }
      filter.society = requestedSocietyId;
    }
  }

  const receipts = await Receipt.find(filter)
    .populate('society', 'name')
    .populate('user', 'fullName email')
    .populate('approvedBy', 'fullName')
    .sort({ approvedAt: -1 });

  return res.json(receipts);
});

router.get('/:id/download', protect, async (req, res) => {
  const receipt = await Receipt.findById(req.params.id)
    .populate('society', 'name')
    .populate('user', 'fullName email')
    .populate('approvedBy', 'fullName');

  if (!receipt) {
    return res.status(404).json({ message: 'Receipt not found.' });
  }

  const canAccess =
    req.user.role === 'admin' ||
    receipt.user._id.toString() === req.user._id.toString() ||
    (req.user.role === 'manager' && (await Society.exists({ _id: receipt.society._id, managers: req.user._id })));

  if (!canAccess) {
    return res.status(403).json({ message: 'You are not allowed to download this receipt.' });
  }

  const pdfBuffer = await generateReceiptPdfBuffer(receipt);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=${receipt.receiptNumber}.pdf`);
  return res.send(pdfBuffer);
});

module.exports = router;
