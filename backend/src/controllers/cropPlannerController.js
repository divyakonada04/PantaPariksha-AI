const CropPlan = require('../models/CropPlan');
const { calculateCropMetrics } = require('../utils/calculations');
const { getCropRecommendations, getCropDefaults } = require('../services/cropRecommendationService');
const Farm = require('../models/Farm');

// GET /api/crop-planner  — get active plan
const getActivePlan = async (req, res, next) => {
  try {
    const plan = await CropPlan.findOne({ isActive: true }).sort({ updatedAt: -1 });
    res.json({ success: true, data: plan });
  } catch (err) { next(err); }
};

// GET /api/crop-planner/history
const getPlanHistory = async (req, res, next) => {
  try {
    const plans = await CropPlan.find().sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, data: plans });
  } catch (err) { next(err); }
};

// POST /api/crop-planner  — save / update active plan
const saveOrUpdatePlan = async (req, res, next) => {
  try {
    const fields = req.body;
    const metrics = calculateCropMetrics(fields);
    const planData = { ...fields, ...metrics, isActive: true };

    // Deactivate previous active plans
    await CropPlan.updateMany({ isActive: true }, { isActive: false });

    const plan = await CropPlan.create(planData);
    res.status(201).json({ success: true, data: plan, message: 'Crop plan saved.' });
  } catch (err) { next(err); }
};

// PUT /api/crop-planner/:id  — partial update
const updatePlan = async (req, res, next) => {
  try {
    const plan = await CropPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

    const updated = { ...plan.toObject(), ...req.body };
    const metrics = calculateCropMetrics(updated);
    Object.assign(plan, req.body, metrics);
    await plan.save();
    res.json({ success: true, data: plan, message: 'Plan updated.' });
  } catch (err) { next(err); }
};

// DELETE /api/crop-planner/:id
const deletePlan = async (req, res, next) => {
  try {
    await CropPlan.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Plan deleted.' });
  } catch (err) { next(err); }
};

// GET /api/crop-planner/recommendations  — based on farm profile
const getRecommendations = async (req, res, next) => {
  try {
    const farm = await Farm.getSingleton();
    const recommendations = getCropRecommendations(farm);
    res.json({ success: true, data: recommendations });
  } catch (err) { next(err); }
};

// GET /api/crop-planner/defaults/:cropId
const getCropDefaultCosts = async (req, res, next) => {
  try {
    const crop = getCropDefaults(req.params.cropId);
    if (!crop) return res.status(404).json({ success: false, message: 'Crop not found.' });
    res.json({ success: true, data: crop });
  } catch (err) { next(err); }
};

module.exports = {
  getActivePlan, getPlanHistory, saveOrUpdatePlan, updatePlan, deletePlan,
  getRecommendations, getCropDefaultCosts,
};
