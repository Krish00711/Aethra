const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const reviewService = require('../services/review.service');

const generateWeeklyReview = asyncHandler(async (req, res) => {
	const review = await reviewService.generateWeeklyReview(req.user._id);
	return ApiResponse.success(res, 'Weekly review generated successfully', { review }, 201);
});

const getReviews = asyncHandler(async (req, res) => {
	const reviews = await reviewService.getReviews(req.user._id);
	return ApiResponse.success(res, 'Weekly reviews fetched successfully', { reviews });
});

const getReview = asyncHandler(async (req, res) => {
	const review = await reviewService.getReview(req.user._id, req.params.reviewId || req.params.id);
	return ApiResponse.success(res, 'Weekly review fetched successfully', { review });
});

const getLatestReview = asyncHandler(async (req, res) => {
	const review = await reviewService.getLatestReview(req.user._id);
	return ApiResponse.success(res, 'Latest review fetched successfully', { review });
});

module.exports = {
	generateWeeklyReview,
	getLatestReview,
	getReviews,
	getReview,
};
