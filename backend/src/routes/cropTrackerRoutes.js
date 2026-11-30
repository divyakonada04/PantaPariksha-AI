const router = require('express').Router();
const {
  getTrackerRecord, updateTracker, addEntry, deleteEntry, syncEntries,
} = require('../controllers/cropTrackerController');
router.get('/', getTrackerRecord);
router.put('/', updateTracker);
router.post('/entries', addEntry);
router.put('/sync', syncEntries);
router.delete('/entries/:entryId', deleteEntry);
module.exports = router;
