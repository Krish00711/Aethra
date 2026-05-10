const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const chatController = require('../controllers/chat.controller');

const router = express.Router();

router.use(protect);

router.post('/session', chatController.startSession);
router.post('/session/:id/message', chatController.sendMessage);
router.get('/sessions', chatController.getSessions);
router.get('/session/:id', chatController.getSession);

module.exports = router;
