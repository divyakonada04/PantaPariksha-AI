const router = require('express').Router();
const { textToSpeech } = require('../controllers/ttsController');
router.post('/', textToSpeech);
module.exports = router;
