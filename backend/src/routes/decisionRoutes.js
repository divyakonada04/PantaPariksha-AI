const router = require('express').Router();
const { listDecisions, getDecision, saveDecision, deleteDecision } = require('../controllers/decisionController');
router.get('/', listDecisions);
router.get('/:passportId', getDecision);
router.post('/', saveDecision);
router.delete('/:passportId', deleteDecision);
module.exports = router;
