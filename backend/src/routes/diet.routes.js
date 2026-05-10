const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const dietController = require('../controllers/diet.controller');
const { logMealSchema } = require('../validators/diet.validators');

const router = express.Router();

// Public route — must be registered BEFORE router.use(protect)
// Env guard inside the controller blocks this in production
router.post('/seed-foods', dietController.seedFoods);

router.use(protect);

router.post('/generate', dietController.generateDietPlan);
router.get('/active', dietController.getActiveDietPlan);
router.get('/today', dietController.getTodaysMeals);
router.post('/log', validate(logMealSchema), dietController.logMeal);
router.get('/log/today', dietController.getTodaysDietLog);
router.get('/history', dietController.getDietHistory);
router.get('/grocery', dietController.getGroceryList);
router.put('/water', dietController.updateWaterIntake);
router.get('/foods/search', dietController.searchFoods);

module.exports = router;
