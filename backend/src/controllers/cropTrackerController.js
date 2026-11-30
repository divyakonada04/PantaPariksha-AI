const CropTracking = require('../models/CropTracking');
const { v4: uuidv4 } = require('uuid');

// GET /api/crop-tracker
const getTrackerRecord = async (req, res, next) => {
  try {
    let tracker = await CropTracking.findOne().sort({ updatedAt: -1 });
    if (!tracker) tracker = await CropTracking.create({ plannedBudget: 0, entries: [] });
    res.json({ success: true, data: tracker });
  } catch (err) { next(err); }
};

// PUT /api/crop-tracker — update budget / metadata
const updateTracker = async (req, res, next) => {
  try {
    let tracker = await CropTracking.findOne().sort({ updatedAt: -1 });
    if (!tracker) tracker = new CropTracking({});

    const allowed = ['cropId', 'cropName', 'sowingDate', 'harvestDate', 'plannedBudget'];
    allowed.forEach((f) => { if (req.body[f] !== undefined) tracker[f] = req.body[f]; });
    await tracker.save();
    res.json({ success: true, data: tracker });
  } catch (err) { next(err); }
};

// POST /api/crop-tracker/entries  — add entry
const addEntry = async (req, res, next) => {
  try {
    let tracker = await CropTracking.findOne().sort({ updatedAt: -1 });
    if (!tracker) tracker = new CropTracking({ plannedBudget: 0 });

    const entry = {
      entryId: req.body.entryId || uuidv4(),
      date: req.body.date,
      category: req.body.category || '',
      stage: req.body.stage || '',
      amount: Number(req.body.amount) || 0,
      observation: req.body.observation || '',
    };
    tracker.entries.unshift(entry);
    await tracker.save();
    res.status(201).json({ success: true, data: tracker, message: 'Expense entry added.' });
  } catch (err) { next(err); }
};

// DELETE /api/crop-tracker/entries/:entryId
const deleteEntry = async (req, res, next) => {
  try {
    let tracker = await CropTracking.findOne().sort({ updatedAt: -1 });
    if (!tracker) return res.status(404).json({ success: false, message: 'No tracker found.' });

    tracker.entries = tracker.entries.filter((e) => e.entryId !== req.params.entryId);
    await tracker.save();
    res.json({ success: true, data: tracker, message: 'Entry deleted.' });
  } catch (err) { next(err); }
};

// PUT /api/crop-tracker/sync — full entry sync from frontend localStorage
const syncEntries = async (req, res, next) => {
  try {
    const { entries = [], plannedBudget } = req.body;
    let tracker = await CropTracking.findOne().sort({ updatedAt: -1 });
    if (!tracker) tracker = new CropTracking({});

    tracker.entries = entries.map((e) => ({
      entryId: e.id || e.entryId || uuidv4(),
      date: e.date,
      category: e.category || '',
      stage: e.stage || '',
      amount: Number(e.amount) || 0,
      observation: e.observation || '',
    }));
    if (plannedBudget !== undefined) tracker.plannedBudget = Number(plannedBudget);
    await tracker.save();
    res.json({ success: true, data: tracker, message: 'Tracker synced.' });
  } catch (err) { next(err); }
};

module.exports = { getTrackerRecord, updateTracker, addEntry, deleteEntry, syncEntries };
