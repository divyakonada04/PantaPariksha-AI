const LandPlan = require('../models/LandPlan');
const { calculateCropMetrics, validateLandAllocation } = require('../utils/calculations');

function enrichAllocations(allocations) {
  return allocations.map((alloc) => {
    const metrics = calculateCropMetrics(alloc);
    return { ...alloc, ...metrics };
  });
}

// GET /api/land-planner
const getLandPlan = async (req, res, next) => {
  try {
    let plan = await LandPlan.findOne().sort({ updatedAt: -1 });
    if (!plan) plan = await LandPlan.create({});
    res.json({ success: true, data: plan });
  } catch (err) { next(err); }
};

// PUT /api/land-planner — save / update
const saveLandPlan = async (req, res, next) => {
  try {
    const { totalAcres, planA = [], planB = [], planC = [], activePlan = 'A', notes = '' } = req.body;

    const enrichedA = enrichAllocations(planA);
    const enrichedB = enrichAllocations(planB);
    const enrichedC = enrichAllocations(planC);

    // Validate the active plan
    const activePlanData = activePlan === 'A' ? enrichedA : activePlan === 'B' ? enrichedB : enrichedC;
    const validation = validateLandAllocation(Number(totalAcres) || 5, activePlanData);

    let plan = await LandPlan.findOne().sort({ updatedAt: -1 });
    if (plan) {
      plan.totalAcres = totalAcres || plan.totalAcres;
      plan.planA = enrichedA;
      plan.planB = enrichedB;
      plan.planC = enrichedC;
      plan.activePlan = activePlan;
      plan.notes = notes;
      await plan.save();
    } else {
      plan = await LandPlan.create({ totalAcres, planA: enrichedA, planB: enrichedB, planC: enrichedC, activePlan, notes });
    }

    res.json({ success: true, data: plan, validation, message: 'Land plan saved.' });
  } catch (err) { next(err); }
};

// POST /api/land-planner/validate — validate without saving
const validatePlan = async (req, res, next) => {
  try {
    const { totalAcres, allocations = [] } = req.body;
    const validation = validateLandAllocation(Number(totalAcres) || 5, allocations);
    res.json({ success: true, data: validation });
  } catch (err) { next(err); }
};

module.exports = { getLandPlan, saveLandPlan, validatePlan };
