const router = require('express').Router();
const {
  getActivePlan, getPlanHistory, saveOrUpdatePlan, updatePlan, deletePlan,
  getRecommendations, getCropDefaultCosts,
} = require('../controllers/cropPlannerController');

router.get('/', getActivePlan);
router.get('/history', getPlanHistory);
router.get('/recommendations', getRecommendations);
router.get('/defaults/:cropId', getCropDefaultCosts);
router.post('/', saveOrUpdatePlan);
router.put('/:id', updatePlan);
router.delete('/:id', deletePlan);
module.exports = router;
