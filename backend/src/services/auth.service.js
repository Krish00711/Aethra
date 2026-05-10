const User = require('../models/User.model');
const AppError = require('../utils/AppError');
const {
	generateAccessToken,
	generateRefreshToken,
	verifyRefreshToken,
} = require('../utils/tokenUtils');

const registerUser = async (userData) => {
	const existingUser = await User.findOne({ email: userData.email });

	if (existingUser) {
		throw new AppError('Email already exists', 409);
	}

	const user = await User.create(userData);
	const accessToken = generateAccessToken(user._id);
	const refreshToken = generateRefreshToken(user._id);

	user.refreshToken = refreshToken;
	await user.save({ validateBeforeSave: false });

	return {
		user: user.toJSON(),
		accessToken,
		refreshToken,
	};
};

const loginUser = async (email, password) => {
	const user = await User.findOne({ email })
		.select('+password +refreshToken')
		.exec();

	if (!user) {
		throw new AppError('Invalid credentials', 401);
	}

	const isPasswordValid = await user.comparePassword(password);

	if (!isPasswordValid) {
		throw new AppError('Invalid credentials', 401);
	}

	if (!user.isActive) {
		throw new AppError('Account deactivated', 401);
	}

	const accessToken = generateAccessToken(user._id);
	const refreshToken = generateRefreshToken(user._id);

	user.refreshToken = refreshToken;
	user.lastLogin = new Date();
	await user.save({ validateBeforeSave: false });

	return {
		user: user.toJSON(),
		accessToken,
		refreshToken,
	};
};

const refreshAccessToken = async (refreshToken) => {
	const decoded = verifyRefreshToken(refreshToken);
	const user = await User.findById(decoded.userId).select('+refreshToken').exec();

	if (!user || user.refreshToken !== refreshToken) {
		throw new AppError('Invalid refresh token', 401);
	}

	return {
		accessToken: generateAccessToken(user._id),
	};
};

const logoutUser = async (userId) => {
	await User.findByIdAndUpdate(userId, { refreshToken: null }, { new: true });

	return {
		message: 'Logged out successfully',
	};
};

const changePassword = async (userId, currentPassword, newPassword) => {
	const user = await User.findById(userId).select('+password +refreshToken').exec();

	if (!user) {
		throw new AppError('User no longer exists', 401);
	}

	const isCurrentPasswordValid = await user.comparePassword(currentPassword);

	if (!isCurrentPasswordValid) {
		throw new AppError('Current password is incorrect', 400);
	}

	user.password = newPassword;
	user.refreshToken = null;
	await user.save();

	return {
		message: 'Password changed successfully',
	};
};

module.exports = {
	registerUser,
	loginUser,
	refreshAccessToken,
	logoutUser,
	changePassword,
};
