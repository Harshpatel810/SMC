const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    society: { type: mongoose.Schema.Types.ObjectId, ref: 'Society', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open' },
    managerComment: { type: String, trim: true },
  },
  { timestamps: true }
);

complaintSchema.index({ society: 1, status: 1 });

module.exports = mongoose.model('Complaint', complaintSchema);
