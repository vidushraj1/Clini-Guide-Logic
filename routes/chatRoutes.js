const express = require('express');
const {
    sendMessage,
    getSingleChatSession,
    getChatSessionById_Debug
} = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/send', sendMessage);

router.get('/session', getSingleChatSession);

router.get('/session/:sessionId', getChatSessionById_Debug);

module.exports = router;