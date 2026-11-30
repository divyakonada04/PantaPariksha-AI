const mongoose = require('mongoose');

const CropPlanSchema = new mongoose.Schema(
  {
    isActive: { type: Boolean, default: true },
    cropId: { type: String, default: 'rice' },
    cropName: { type: String, default: 'Rice (Paddy)' },
    acres: { type: Number, default: 1, min: 0.01 },

    // Expenses per acre (₹)
    seed: { type: Number, default: 0, min: 0 },
    fertilizer: { type: Number, default: 0, min: 0 },
    labour: { type: Number, default: 0, min: 0 },
    pesticides: { type: Number, default: 0, min: 0 },
    machinery: { type: Number, default: 0, min: 0 },
    irrigation: { type: Number, default: 0, min: 0 },
    other: { type: Number, default: 0, min: 0 },

    expectedYield: { type: Number, default: 0, min: 0 }, // Quintals/acre
    expectedPrice: { type: Number, default: 0, min: 0 }, // ₹/Quintal

    // Calculated metrics (stored for history/reporting)
    costPerAcre: { type: Number, default: 0 },
    totalInvestment: { type: Number, default: 0 },
    expectedProduction: { type: Number, default: 0 },
    estimatedRevenue: { type: Number, default: 0 },
    netBalance: { type: Number, default: 0 },
    breakEvenPrice: { type: Number, default: 0 },
    breakEvenYield: { type: Number, default: 0 },
    roiPercent: { type: Number, default: 0 },
    isProfitable: { type: Boolean, default: false },

    sowingDate: { type: Date },
    harvestDate: { type: Date },
    season: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CropPlan', CropPlanSchema);
