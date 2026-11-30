const mongoose = require('mongoose');

const TrackerEntrySchema = new mongoose.Schema(
  {
    entryId: { type: String, required: true }, // client-side UUID preserved
    date: { type: String }, // ISO date string
    category: { type: String, default: '' },
    stage: { type: String, default: '' },
    amount: { type: Number, default: 0, min: 0 },
    observation: { type: String, default: '' },
  },
  { _id: false }
);

const CropTrackingSchema = new mongoose.Schema(
  {
    cropPlanRef: { type: mongoose.Schema.Types.ObjectId, ref: 'CropPlan' },
    cropId: { type: String },
    cropName: { type: String },
    sowingDate: { type: Date },
    harvestDate: { type: Date },
    plannedBudget: { type: Number, default: 0 },
    entries: [TrackerEntrySchema],
  },
  { timestamps: true }
);

CropTrackingSchema.virtual('totalSpent').get(function () {
  return this.entries.reduce((sum, e) => sum + Number(e.amount || 0), 0);
});

CropTrackingSchema.virtual('remainingBudget').get(function () {
  return this.plannedBudget - this.totalSpent;
});

CropTrackingSchema.set('toJSON', { virtuals: true });
CropTrackingSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('CropTracking', CropTrackingSchema);
