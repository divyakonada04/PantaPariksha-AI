const mongoose = require('mongoose');

const StressTestSchema = new mongoose.Schema(
  {
    cropPlanRef: { type: mongoose.Schema.Types.ObjectId, ref: 'CropPlan' },
    cropId: { type: String },
    cropName: { type: String },

    // Input settings
    priceDropPct: { type: Number, default: 20, min: 0, max: 80 },
    yieldDropPct: { type: Number, default: 15, min: 0, max: 85 },
    costIncreasePct: { type: Number, default: 10, min: 0, max: 100 },
    waterRisk: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },

    // Scenario results
    scenarioYieldPerAcre: { type: Number },
    scenarioPrice: { type: Number },
    scenarioProduction: { type: Number },
    scenarioRevenue: { type: Number },
    scenarioExpenses: { type: Number },
    scenarioBalance: { type: Number },
    scenarioBreakEven: { type: Number },
    profitImpact: { type: Number },
    impactPct: { type: Number },
    isScenarioProfitable: { type: Boolean },
    effectiveYieldDrop: { type: Number },

    label: { type: String, default: '' }, // e.g. "Drought 2026"
  },
  { timestamps: true }
);

module.exports = mongoose.model('StressTest', StressTestSchema);
