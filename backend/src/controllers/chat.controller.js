const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const chatService = require('../services/chat.service');

const startSession = asyncHandler(async (req, res) => {
	const session = await chatService.startSession(req.user._id);
	return ApiResponse.success(res, 'Chat session started successfully', { session }, 201);
});

const sendMessage = asyncHandler(async (req, res) => {
	const result = await chatService.sendMessage(req.user._id, req.params.id, req.body.message);
	return ApiResponse.success(res, 'Message sent successfully', result);
});

const getSessions = asyncHandler(async (req, res) => {
	const sessions = await chatService.getSessions(req.user._id);
	return ApiResponse.success(res, 'Chat sessions fetched successfully', { sessions });
});

const getSession = asyncHandler(async (req, res) => {
	const session = await chatService.getSession(req.user._id, req.params.id);
	return ApiResponse.success(res, 'Chat session fetched successfully', { session });
});

module.exports = {
	startSession,
	sendMessage,
	getSessions,
	getSession,
};
