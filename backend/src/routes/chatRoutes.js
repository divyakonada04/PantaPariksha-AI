const router = require('express').Router();
const { chat, getChatHistory, clearChatHistory } = require('../controllers/chatController');
router.post('/', chat);
router.get('/history', getChatHistory);
router.delete('/history', clearChatHistory);
module.exports = router;
