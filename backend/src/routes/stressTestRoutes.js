const router = require('express').Router();
const { calculateStress, saveStressTest, getStressHistory, deleteStressTest } = require('../controllers/stressTestController');
router.post('/calculate', calculateStress);
router.post('/save', saveStressTest);
router.get('/history', getStressHistory);
router.delete('/:id', deleteStressTest);
module.exports = router;
