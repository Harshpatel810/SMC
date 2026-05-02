const mongoose = require('mongoose');

const joinRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    society: { type: mongoose.Schema.Types.ObjectId, ref: 'Society', required: true },
    wing: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    flatNumber: { type: String, trim: true },
    buildingName: { type: String, trim: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
  },
  { timestamps: true }
);

joinRequestSchema.index({ user: 1, society: 1 }, { unique: true });
joinRequestSchema.index({ society: 1, status: 1 });

module.exports = mongoose.model('JoinRequest', joinRequestSchema);
