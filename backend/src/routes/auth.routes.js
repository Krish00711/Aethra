const express = require('express');
const authController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const { authLimiter } = require('../middlewares/rateLimiter');
const { protect } = require('../middlewares/auth.middleware');
const {
	registerSchema,
	loginSchema,
	changePasswordSchema,
} = require('../validators/auth.validators');

const router = express.Router();

router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', protect, authController.logout);
router.get('/me', protect, authController.getMe);
router.put(
	'/password',
	protect,
	validate(changePasswordSchema),
	authController.changePassword
);

module.exports = router;
