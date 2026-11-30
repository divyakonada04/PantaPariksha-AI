const router = require('express').Router();
const { getLandPlan, saveLandPlan, validatePlan } = require('../controllers/landPlannerController');
router.get('/', getLandPlan);
router.put('/', saveLandPlan);
router.post('/validate', validatePlan);
module.exports = router;
