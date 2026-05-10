const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const userController = require('../controllers/user.controller');
const { updateProfileSchema, onboardingSchema } = require('../validators/user.validators');

const router = express.Router();

router.use(protect);

router.get('/profile', userController.getUserProfile);
router.put('/profile', validate(updateProfileSchema), userController.updateProfile);
router.post('/avatar', userController.uploadAvatar);
router.post('/onboarding', validate(onboardingSchema), userController.completeOnboarding);
router.put('/injuries', userController.updateInjuries);
router.put('/diet-preferences', userController.updateDietPreferences);
router.delete('/account', userController.deleteAccount);
router.get('/stats', userController.getUserStats);

module.exports = router;
