const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const authService = require('../services/auth.service');

const cookieOptions = {
	httpOnly: true,
	secure: process.env.NODE_ENV === 'production',
	sameSite: 'strict',
	maxAge: 7 * 24 * 60 * 60 * 1000,
};

const register = asyncHandler(async (req, res) => {
	const { user, accessToken, refreshToken } = await authService.registerUser(req.body);

	res.cookie('refreshToken', refreshToken, cookieOptions);

	return ApiResponse.success(res, 'User registered successfully', {
		user,
		accessToken,
	}, 201);
});

const login = asyncHandler(async (req, res) => {
	const { email, password } = req.body;
	const { user, accessToken, refreshToken } = await authService.loginUser(email, password);

	res.cookie('refreshToken', refreshToken, cookieOptions);

	return ApiResponse.success(res, 'Login successful', {
		user,
		accessToken,
	});
});

const refresh = asyncHandler(async (req, res) => {
	const token = req.cookies?.refreshToken || req.body.refreshToken;
	const { accessToken } = await authService.refreshAccessToken(token);

	return ApiResponse.success(res, 'Access token refreshed successfully', {
		accessToken,
	});
});

const logout = asyncHandler(async (req, res) => {
	await authService.logoutUser(req.user._id);

	res.clearCookie('refreshToken', cookieOptions);

	return ApiResponse.success(res, 'Logged out successfully');
});

const getMe = asyncHandler(async (req, res) => {
	return ApiResponse.success(res, 'User profile fetched successfully', {
		user: req.user,
	});
});

const changePassword = asyncHandler(async (req, res) => {
	const { currentPassword, newPassword } = req.body;
	await authService.changePassword(req.user._id, currentPassword, newPassword);

	return ApiResponse.success(res, 'Password changed successfully');
});

module.exports = {
	register,
	login,
	refresh,
	logout,
	getMe,
	changePassword,
};
