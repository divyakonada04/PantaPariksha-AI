const Decision = require('../models/Decision');

// GET /api/decisions  — list all saved passports
const listDecisions = async (req, res, next) => {
  try {
    const decisions = await Decision.find().sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: decisions });
  } catch (err) { next(err); }
};

// GET /api/decisions/:passportId
const getDecision = async (req, res, next) => {
  try {
    const decision = await Decision.findOne({ passportId: req.params.passportId });
    if (!decision) return res.status(404).json({ success: false, message: 'Decision not found.' });
    res.json({ success: true, data: decision });
  } catch (err) { next(err); }
};

// POST /api/decisions
const saveDecision = async (req, res, next) => {
  try {
    const { passportId, ...rest } = req.body;
    if (!passportId) return res.status(400).json({ success: false, message: 'passportId is required.' });

    // Upsert by passportId
    const decision = await Decision.findOneAndUpdate(
      { passportId },
      { passportId, ...rest },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(201).json({ success: true, data: decision, message: 'Decision Passport saved.' });
  } catch (err) { next(err); }
};

// DELETE /api/decisions/:passportId
const deleteDecision = async (req, res, next) => {
  try {
    const result = await Decision.findOneAndDelete({ passportId: req.params.passportId });
    if (!result) return res.status(404).json({ success: false, message: 'Decision not found.' });
    res.json({ success: true, message: 'Decision deleted.' });
  } catch (err) { next(err); }
};

module.exports = { listDecisions, getDecision, saveDecision, deleteDecision };
