const Farm = require('../models/Farm');
const CropPlan = require('../models/CropPlan');
const StressTest = require('../models/StressTest');

// GET /api/dashboard (alias kept for completeness - main logic in dashboardController)
const getDashboardSummary = async (req, res, next) => {
  try {
    const [farm, activePlan, latestStress] = await Promise.all([
      Farm.getSingleton(),
      CropPlan.findOne({ isActive: true }).sort({ updatedAt: -1 }),
      StressTest.findOne().sort({ createdAt: -1 }),
    ]);

    res.json({
      success: true,
      data: {
        farm,
        activePlan,
        latestStress,
      },
    });
  } catch (err) { next(err); }
};

module.exports = { getDashboardSummary };
