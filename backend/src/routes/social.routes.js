const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const socialController = require('../controllers/social.controller');

const router = express.Router();

router.use(protect);

router.get('/find', socialController.findMatches);
router.put('/match/:matchId', socialController.respondToMatch);
router.get('/matches', socialController.getMyMatches);

module.exports = router;
