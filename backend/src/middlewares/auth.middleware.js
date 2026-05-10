const { verifyAccessToken } = require('../utils/tokenUtils');
const User = require('../models/User.model');

const extractToken = (req) => {
	const authHeader = req.headers.authorization;

	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return null;
	}

	return authHeader.split(' ')[1];
};

const loadUserFromToken = async (req) => {
	const token = extractToken(req);

	if (!token) {
		const error = new Error('No token provided');
		error.statusCode = 401;
		throw error;
	}

	const decoded = verifyAccessToken(token);
	const user = await User.findById(decoded.userId).select('-password -refreshToken');

	if (!user) {
		const error = new Error('User no longer exists');
		error.statusCode = 401;
		throw error;
	}

	if (!user.isActive) {
		const error = new Error('Account deactivated');
		error.statusCode = 401;
		throw error;
	}

	return user;
};

const protect = async (req, res, next) => {
	try {
		req.user = await loadUserFromToken(req);
		return next();
	} catch (error) {
		return next(error);
	}
};

const optionalAuth = async (req, res, next) => {
	try {
		const token = extractToken(req);

		if (!token) {
			req.user = null;
			return next();
		}

		req.user = await loadUserFromToken(req);
		return next();
	} catch (error) {
		req.user = null;
		return next();
	}
};

module.exports = {
	protect,
	optionalAuth,
};
