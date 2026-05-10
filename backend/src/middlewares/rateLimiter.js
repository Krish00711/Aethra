const rateLimit = require('express-rate-limit');

const globalLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 100,
	message: 'Too many requests, please try again later',
	standardHeaders: true,
	legacyHeaders: false,
});

const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 10,
	message: 'Too many auth attempts, please wait',
	standardHeaders: true,
	legacyHeaders: false,
});

const aiLimiter = rateLimit({
	windowMs: 60 * 1000,
	max: 20,
	message: 'AI request limit reached, slow down',
	standardHeaders: true,
	legacyHeaders: false,
});

module.exports = {
	globalLimiter,
	authLimiter,
	aiLimiter,
};
