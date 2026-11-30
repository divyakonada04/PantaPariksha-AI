const mongoose = require('mongoose');

const DecisionSchema = new mongoose.Schema(
  {
    passportId: { type: String, required: true, unique: true },
    issueDate: { type: String },

    // Snapshot of farm, plan, stress, scores at the time of saving
    farm: { type: mongoose.Schema.Types.Mixed },
    plan: { type: mongoose.Schema.Types.Mixed },
    stress: { type: mongoose.Schema.Types.Mixed },
    cropMeta: { type: mongoose.Schema.Types.Mixed },
    backupCrop: { type: mongoose.Schema.Types.Mixed },

    viabilityScore: { type: Number, min: 0, max: 100 },
    assumptions: { type: String, default: '' },
    backupPlan: { type: String, default: '' },
    notes: { type: String, default: '' },

    isPrinted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Decision', DecisionSchema);
