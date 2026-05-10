const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const habitsController = require('../controllers/habits.controller');

const router = express.Router();

router.use(protect);

router.get('/today', habitsController.getTodaysHabits);
router.put('/update', habitsController.updateHabit);
router.get('/history', habitsController.getHabitHistory);

module.exports = router;
