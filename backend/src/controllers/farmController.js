const Farm = require('../models/Farm');

// GET /api/farm
const getFarm = async (req, res, next) => {
  try {
    const farm = await Farm.getSingleton();
    res.json({ success: true, data: farm });
  } catch (err) { next(err); }
};

// PUT /api/farm
const updateFarm = async (req, res, next) => {
  try {
    const farm = await Farm.getSingleton();
    const allowed = [
      'farmerName', 'location', 'village', 'district', 'state',
      'totalAcres', 'soilType', 'irrigationType', 'waterAvailability',
      'primaryCrops', 'farmingExperience', 'phone', 'notes',
    ];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) farm[field] = req.body[field];
    });
    await farm.save();
    res.json({ success: true, data: farm, message: 'Farm profile updated successfully.' });
  } catch (err) { next(err); }
};

// DELETE /api/farm  — reset to defaults
const resetFarm = async (req, res, next) => {
  try {
    await Farm.deleteMany({ _singleton: true });
    const farm = await Farm.getSingleton();
    res.json({ success: true, data: farm, message: 'Farm profile reset to defaults.' });
  } catch (err) { next(err); }
};

module.exports = { getFarm, updateFarm, resetFarm };
