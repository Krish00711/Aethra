const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const progressService = require('../services/progress.service');
const { uploadImage } = require('../utils/cloudinary');

const getProgressOverview = asyncHandler(async (req, res) => {
	const overview = await progressService.getProgressOverview(req.user._id);
	return ApiResponse.success(res, 'Progress overview fetched successfully', { overview });
});

const logWeight = asyncHandler(async (req, res) => {
	const history = await progressService.logWeight(req.user._id, req.body.weight, req.body.notes);
	return ApiResponse.success(res, 'Weight logged successfully', { history }, 201);
});

const logMeasurements = asyncHandler(async (req, res) => {
	const measurements = await progressService.logMeasurements(req.user._id, req.body);
	return ApiResponse.success(res, 'Measurements logged successfully', { measurements }, 201);
});

const getWeightHistory = asyncHandler(async (req, res) => {
	const { period = 'all' } = req.query;
	const history = await progressService.getWeightHistory(req.user._id, period);
	return ApiResponse.success(res, 'Weight history fetched successfully', { history });
});

const getStrengthProgress = asyncHandler(async (req, res) => {
	const history = await progressService.getStrengthProgress(req.user._id, req.params.exerciseId);
	return ApiResponse.success(res, 'Strength progress fetched successfully', { history });
});

/**
 * POST /api/v1/progress/photos
 * Body: { image: "<base64 data URI or URL>", notes?: string, category?: string }
 * Uploads photo to Cloudinary then saves the URL in progress record.
 */
const addProgressPhoto = asyncHandler(async (req, res) => {
	const { image, notes, category } = req.body;

	if (!image) {
		return ApiResponse.error(res, 'No image provided', 400);
	}

	const timestamp = Date.now();
	const { url, publicId } = await uploadImage(
		image,
		'aethra/progress-photos',
		`progress_${req.user._id}_${timestamp}`
	);

	const photos = await progressService.addProgressPhoto(req.user._id, {
		url,
		publicId,
		notes: notes || '',
		category: category || 'general',
	});

	return ApiResponse.success(res, 'Progress photo added successfully', { photos }, 201);
});

const getProgressPhotos = asyncHandler(async (req, res) => {
	const photos = await progressService.getProgressPhotos(req.user._id);
	return ApiResponse.success(res, 'Progress photos fetched successfully', { photos });
});

const getPredictions = asyncHandler(async (req, res) => {
	const prediction = await progressService.getPredictions(req.user._id);
	return ApiResponse.success(res, 'Predictions fetched successfully', { prediction });
});

module.exports = {
	getProgressOverview,
	logWeight,
	logMeasurements,
	getWeightHistory,
	getStrengthProgress,
	addProgressPhoto,
	getProgressPhotos,
	getPredictions,
};
