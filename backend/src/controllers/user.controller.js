const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const userService = require('../services/user.service');
const { uploadImage, deleteImage } = require('../utils/cloudinary');

const getUserProfile = asyncHandler(async (req, res) => {
	const user = await userService.getUserProfile(req.user._id);
	return ApiResponse.success(res, 'User profile fetched successfully', { user });
});

const updateProfile = asyncHandler(async (req, res) => {
	const user = await userService.updateProfile(req.user._id, req.body);
	return ApiResponse.success(res, 'Profile updated successfully', { user });
});

/**
 * POST /api/v1/user/avatar
 * Body: { image: "<base64 data URI or remote URL>" }
 * Uploads to Cloudinary and saves the URL on the user profile.
 */
const uploadAvatar = asyncHandler(async (req, res) => {
	const { image } = req.body;

	if (!image) {
		return ApiResponse.error(res, 'No image provided', 400);
	}

	// Fetch current avatar publicId so we can delete the old one
	const currentUser = await userService.getUserProfile(req.user._id);
	const oldPublicId = currentUser.avatarPublicId || null;

	const { url, publicId } = await uploadImage(image, 'aethra/avatars', `avatar_${req.user._id}`);

	// Delete old avatar from Cloudinary if it was a different asset
	if (oldPublicId && oldPublicId !== publicId) {
		await deleteImage(oldPublicId).catch(() => {}); // non-fatal
	}

	const user = await userService.updateProfile(req.user._id, {
		avatar: url,
		avatarPublicId: publicId,
	});

	return ApiResponse.success(res, 'Avatar uploaded successfully', { avatar: url, user });
});

const completeOnboarding = asyncHandler(async (req, res) => {
	const user = await userService.completeOnboarding(req.user._id, req.body);
	return ApiResponse.success(res, 'Onboarding completed successfully', { user });
});

const updateInjuries = asyncHandler(async (req, res) => {
	const injuries = await userService.updateInjuries(req.user._id, req.body.injuries);
	return ApiResponse.success(res, 'Injuries updated successfully', { injuries });
});

const updateDietPreferences = asyncHandler(async (req, res) => {
	const preferences = await userService.updateDietPreferences(req.user._id, req.body);
	return ApiResponse.success(res, 'Diet preferences updated successfully', { preferences });
});

const deleteAccount = asyncHandler(async (req, res) => {
	const result = await userService.deleteAccount(req.user._id);
	return ApiResponse.success(res, result.message);
});

const getUserStats = asyncHandler(async (req, res) => {
	const stats = await userService.getUserStats(req.user._id);
	return ApiResponse.success(res, 'User stats fetched successfully', { stats });
});

module.exports = {
	getUserProfile,
	updateProfile,
	uploadAvatar,
	completeOnboarding,
	updateInjuries,
	updateDietPreferences,
	deleteAccount,
	getUserStats,
};
