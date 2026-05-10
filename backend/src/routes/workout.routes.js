const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const workoutController = require('../controllers/workout.controller');
const { logWorkoutSchema } = require('../validators/workout.validators');

const router = express.Router();

router.use(protect);

router.post('/generate', workoutController.generateWorkoutPlan);
router.get('/active', workoutController.getActivePlan);
router.get('/today', workoutController.getTodaysWorkout);
router.get('/lazy', workoutController.getLazyModeWorkout);
router.post('/log', validate(logWorkoutSchema), workoutController.logWorkout);
router.get('/history', workoutController.getWorkoutHistory);
router.get('/log/:logId', workoutController.getWorkoutLog);
router.put('/adapt', workoutController.updateWorkoutPlan);
router.post('/analyze-form', workoutController.analyzeForm);

module.exports = router;
