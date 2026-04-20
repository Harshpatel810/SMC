const mongoose = require('mongoose');

const societySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    inviteCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    address: { type: String, trim: true },
    // Backward-compatible primary manager pointer.
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    managers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

societySchema.index({ inviteCode: 1 }, { unique: true });
societySchema.index({ manager: 1 });
societySchema.index({ managers: 1 });

module.exports = mongoose.model('Society', societySchema);
