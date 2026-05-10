const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const reviewController = require('../controllers/review.controller');

const router = express.Router();

router.use(protect);

router.post('/generate', reviewController.generateWeeklyReview);
router.get('/latest', reviewController.getLatestReview);
router.get('/all', reviewController.getReviews);
router.get('/:reviewId', reviewController.getReview);

module.exports = router;
