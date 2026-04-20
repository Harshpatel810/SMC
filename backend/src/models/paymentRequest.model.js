const mongoose = require('mongoose');

const paymentRequestSchema = new mongoose.Schema(
  {
    society: { type: mongoose.Schema.Types.ObjectId, ref: 'Society', required: true },
    bill: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceBill', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    membershipSnapshot: {
      flatNumber: { type: String, required: true },
      buildingName: { type: String, required: true },
    },
    method: { type: String, enum: ['cash', 'upi', 'bank_transfer'], required: true },
    referenceNote: { type: String, trim: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
  },
  { timestamps: true }
);

paymentRequestSchema.index({ society: 1, status: 1 });
paymentRequestSchema.index({ user: 1, bill: 1 });

module.exports = mongoose.model('PaymentRequest', paymentRequestSchema);
