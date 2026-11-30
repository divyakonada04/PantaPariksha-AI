const router = require('express').Router();
const { getDashboardSummary } = require('../controllers/dashboardController');
router.get('/', getDashboardSummary);
module.exports = router;
