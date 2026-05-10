const ApiResponse = require('../utils/apiResponse');
const { NODE_ENV } = require('../config/env');

const errorHandler = (err, req, res, next) => {
	console.error(err);

	let statusCode = err.statusCode || 500;
	let message = err.message || 'Internal server error';
	let errors = null;

	if (err.name === 'ValidationError') {
		statusCode = 400;
		errors = Object.values(err.errors).map((item) => item.message);
		message = 'Validation failed';
	} else if (err.name === 'CastError') {
		statusCode = 400;
		message = 'Invalid ID format';
	} else if (err.code === 11000) {
		statusCode = 409;
		const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
		message = `Already exists: ${duplicateField}`;
	} else if (err.name === 'JsonWebTokenError') {
		statusCode = 401;
		message = 'Invalid token';
	} else if (err.name === 'TokenExpiredError') {
		statusCode = 401;
		message = 'Token expired';
	} else if (statusCode >= 500) {
		message = 'Internal server error';
	}

	const payload = {
		errors,
	};

	if (NODE_ENV === 'development' && err.stack) {
		payload.stack = err.stack;
	}

	return ApiResponse.error(res, message, statusCode, payload);
};

module.exports = errorHandler;
