const express = require('express');
const { body, query } = require('express-validator');

const PaymentRequest = require('../models/paymentRequest.model');
const MaintenanceBill = require('../models/maintenanceBill.model');
const Society = require('../models/society.model');
const Receipt = require('../models/receipt.model');
const Notification = require('../models/notification.model');
const { protect } = require('../middleware/auth.middleware');
const { allowRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createAuditLog } = require('../utils/audit');

const router = express.Router();

router.post(
  '/request',
  protect,
  allowRoles('user'),
  [
    body('billId').isMongoId(),
    body('method').isIn(['cash', 'upi', 'bank_transfer']),
    body('amount').isFloat({ min: 0 }),
  ],
  validate,
  async (req, res) => {
    const { billId, method, amount, referenceNote } = req.body;
    const bill = await MaintenanceBill.findById(billId).populate('society');
    if (!bill) {
      return res.status(404).json({ message: 'Bill not found.' });
    }

    const membership = req.user.memberships.find(
      (m) => m.society.toString() === bill.society._id.toString() && m.status === 'approved'
    );
    if (!membership) {
      return res.status(403).json({ message: 'You are not approved in this society.' });
    }

    const payment = await PaymentRequest.create({
      society: bill.society._id,
      bill: bill._id,
      user: req.user._id,
      membershipSnapshot: {
        wing: membership.wing,
        flatNumber: membership.flatNumber,
        buildingName: membership.buildingName,
      },
      method,
      referenceNote,
      amount,
      status: 'pending',
    });

    const managerIds = bill.society.managers && bill.society.managers.length > 0 ? bill.society.managers : bill.society.manager ? [bill.society.manager] : [];
    if (managerIds.length > 0) {
      await Notification.insertMany(
        managerIds.map((managerId) => ({
          user: managerId,
          society: bill.society._id,
          message: `${req.user.fullName} submitted a payment request for bill ${bill.title}.`,
          type: 'payment',
        }))
      );
    }

    await createAuditLog({
      actor: req.user._id,
      action: 'payment_request_submitted',
      entityType: 'PaymentRequest',
      entityId: payment._id.toString(),
      metadata: { billId: bill._id.toString() },
    });

    return res.status(201).json(payment);
  }
);

router.get('/', protect, [query('status').optional().isString(), query('societyId').optional().isMongoId()], validate, async (req, res) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  const filter = status ? { status } : {};

  if (req.user.role === 'manager') {
    const societies = await Society.find({ managers: req.user._id }).select('_id');
    const payments = await PaymentRequest.find({ ...filter, society: { $in: societies.map((s) => s._id) } })
      .populate('bill', 'title month year totalAmount')
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 });
    return res.json(payments);
  }

  const userFilter = { ...filter, user: req.user._id };
  if (req.query.societyId) {
    const approvedSocietyIds = req.user.memberships.filter((m) => m.status === 'approved').map((m) => m.society.toString());
    const requestedSocietyId = String(req.query.societyId);
    if (!approvedSocietyIds.includes(requestedSocietyId)) {
      return res.status(403).json({ message: 'You are not approved in this society.' });
    }
    userFilter.society = requestedSocietyId;
  }

  const payments = await PaymentRequest.find(userFilter)
    .populate('bill', 'title month year totalAmount')
    .sort({ createdAt: -1 });
  return res.json(payments);
});

router.patch('/:id/review', protect, allowRoles('manager'), [body('status').isIn(['approved', 'rejected'])], validate, async (req, res) => {
  const { status } = req.body;
  const payment = await PaymentRequest.findById(req.params.id).populate('society').populate('bill').populate('user');

  if (!payment) {
    return res.status(404).json({ message: 'Payment request not found.' });
  }

  const societyManagerIds = (payment.society.managers || []).map((id) => id.toString());
  if (!societyManagerIds.includes(req.user._id.toString())) {
    return res.status(403).json({ message: 'Not authorized for this payment.' });
  }

  payment.status = status;
  payment.verifiedBy = req.user._id;
  payment.verifiedAt = new Date();
  await payment.save();

  let receipt = null;
  if (status === 'approved') {
    const existing = await Receipt.findOne({ paymentRequest: payment._id });
    if (!existing) {
      receipt = await Receipt.create({
        receiptNumber: `RCT-${Date.now()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
        society: payment.society._id,
        bill: payment.bill._id,
        paymentRequest: payment._id,
        user: payment.user._id,
        membershipSnapshot: payment.membershipSnapshot,
        baseAmount: payment.bill.baseAmount,
        extraCharges: payment.bill.extraCharges,
        totalAmount: payment.bill.totalAmount,
        approvedBy: req.user._id,
        approvedAt: payment.verifiedAt,
      });
    }
  }

  await Notification.create({
    user: payment.user._id,
    society: payment.society._id,
    message: `Your payment request for ${payment.bill.title} was ${status}.`,
    type: 'payment',
  });

  await createAuditLog({
    actor: req.user._id,
    action: `payment_request_${status}`,
    entityType: 'PaymentRequest',
    entityId: payment._id.toString(),
    metadata: { verifiedAt: payment.verifiedAt },
  });

  return res.json({ payment, receipt });
});

module.exports = router;
