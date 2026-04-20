const mongoose = require('mongoose');

const extraChargeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const maintenanceBillSchema = new mongoose.Schema(
  {
    society: { type: mongoose.Schema.Types.ObjectId, ref: 'Society', required: true },
    title: { type: String, required: true, trim: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    baseAmount: { type: Number, required: true, min: 0 },
    extraCharges: [extraChargeSchema],
    totalAmount: { type: Number, required: true, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

maintenanceBillSchema.index({ society: 1, month: 1, year: 1 });

module.exports = mongoose.model('MaintenanceBill', maintenanceBillSchema);
