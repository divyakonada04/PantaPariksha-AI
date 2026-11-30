const StressTest = require('../models/StressTest');
const CropPlan = require('../models/CropPlan');
const { calculateStressScenario } = require('../utils/calculations');

// POST /api/stress-test/calculate  — live calculation (no save)
const calculateStress = async (req, res, next) => {
  try {
    const { plan, settings } = req.body;
    if (!plan) return res.status(400).json({ success: false, message: 'Plan data required.' });
    const results = calculateStressScenario(plan, settings || {});
    res.json({ success: true, data: results });
  } catch (err) { next(err); }
};

// POST /api/stress-test/save  — calculate and persist
const saveStressTest = async (req, res, next) => {
  try {
    const { plan, settings, label } = req.body;
    if (!plan) return res.status(400).json({ success: false, message: 'Plan data required.' });

    const results = calculateStressScenario(plan, settings || {});
    const record = await StressTest.create({
      cropId: plan.cropId,
      cropName: plan.cropName,
      priceDropPct: settings?.priceDropPct ?? 20,
      yieldDropPct: settings?.yieldDropPct ?? 15,
      costIncreasePct: settings?.costIncreasePct ?? 10,
      waterRisk: settings?.waterRisk ?? 'Medium',
      label: label || '',
      ...results,
    });

    res.status(201).json({ success: true, data: record, message: 'Stress test saved.' });
  } catch (err) { next(err); }
};

// GET /api/stress-test/history
const getStressHistory = async (req, res, next) => {
  try {
    const history = await StressTest.find().sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, data: history });
  } catch (err) { next(err); }
};

// DELETE /api/stress-test/:id
const deleteStressTest = async (req, res, next) => {
  try {
    await StressTest.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Stress test deleted.' });
  } catch (err) { next(err); }
};

module.exports = { calculateStress, saveStressTest, getStressHistory, deleteStressTest };
