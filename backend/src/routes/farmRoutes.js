const router = require('express').Router();
const { getFarm, updateFarm, resetFarm } = require('../controllers/farmController');
router.get('/', getFarm);
router.put('/', updateFarm);
router.delete('/', resetFarm);
module.exports = router;
