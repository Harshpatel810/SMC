const mongoose = require('mongoose');

const wingAssignmentSchema = new mongoose.Schema(
  {
    wing: { type: String, required: true, uppercase: true, trim: true },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { _id: false }
);

const societySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    inviteCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    managerSignupId: { type: String, unique: true, uppercase: true, trim: true, sparse: true },
    address: { type: String, trim: true },
    // Backward-compatible primary manager pointer.
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    managers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    wingAssignments: [wingAssignmentSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

societySchema.index({ manager: 1 });
societySchema.index({ managers: 1 });

module.exports = mongoose.model('Society', societySchema);
