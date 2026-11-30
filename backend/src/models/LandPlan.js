const mongoose = require('mongoose');

const AllocationSchema = new mongoose.Schema(
  {
    planLabel: { type: String, default: 'Plan A' }, // Plan A / B / C
    cropId: { type: String },
    cropName: { type: String },
    acres: { type: Number, min: 0, default: 0 },

    // Financial snapshot
    seed: { type: Number, default: 0 },
    fertilizer: { type: Number, default: 0 },
    labour: { type: Number, default: 0 },
    pesticides: { type: Number, default: 0 },
    machinery: { type: Number, default: 0 },
    irrigation: { type: Number, default: 0 },
    other: { type: Number, default: 0 },
    expectedYield: { type: Number, default: 0 },
    expectedPrice: { type: Number, default: 0 },

    totalInvestment: { type: Number, default: 0 },
    estimatedRevenue: { type: Number, default: 0 },
    netBalance: { type: Number, default: 0 },
    roiPercent: { type: Number, default: 0 },
  },
  { _id: false }
);

const LandPlanSchema = new mongoose.Schema(
  {
    totalAcres: { type: Number, default: 5 },
    planA: [AllocationSchema],
    planB: [AllocationSchema],
    planC: [AllocationSchema],
    activePlan: { type: String, enum: ['A', 'B', 'C'], default: 'A' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LandPlan', LandPlanSchema);
