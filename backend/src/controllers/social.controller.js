const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const socialService = require('../services/social.service');

const findMatches = asyncHandler(async (req, res) => {
	const matches = await socialService.findMatches(req.user._id);
	return ApiResponse.success(res, 'Matches found successfully', { matches });
});

const respondToMatch = asyncHandler(async (req, res) => {
	const match = await socialService.respondToMatch(req.user._id, req.params.matchId, req.body.status);
	return ApiResponse.success(res, 'Match response updated successfully', { match });
});

const getMyMatches = asyncHandler(async (req, res) => {
	const matches = await socialService.getMyMatches(req.user._id);
	return ApiResponse.success(res, 'Accepted matches fetched successfully', { matches });
});

module.exports = {
	findMatches,
	respondToMatch,
	getMyMatches,
};
