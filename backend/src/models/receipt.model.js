const mongoose = require('mongoose');

const receiptSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true },
    society: { type: mongoose.Schema.Types.ObjectId, ref: 'Society', required: true },
    bill: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceBill', required: true },
    paymentRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentRequest', required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    membershipSnapshot: {
      flatNumber: { type: String, required: true },
      buildingName: { type: String, required: true },
    },
    baseAmount: { type: Number, required: true, min: 0 },
    extraCharges: [
      {
        label: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    approvedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

receiptSchema.index({ user: 1, society: 1 });
receiptSchema.index({ approvedAt: -1 });

module.exports = mongoose.model('Receipt', receiptSchema);
