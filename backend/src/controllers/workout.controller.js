const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const workoutService = require('../services/workout.service');

const generateWorkoutPlan = asyncHandler(async (req, res) => {
	const plan = await workoutService.generateWorkoutPlan(req.user._id);
	return ApiResponse.success(res, 'Workout plan generated successfully', { plan }, 201);
});

const getActivePlan = asyncHandler(async (req, res) => {
	const plan = await workoutService.getActivePlan(req.user._id);
	return ApiResponse.success(res, 'Active plan fetched successfully', { plan });
});

const getTodaysWorkout = asyncHandler(async (req, res) => {
	const workout = await workoutService.getTodaysWorkout(req.user._id);
	return ApiResponse.success(res, 'Today\'s workout fetched successfully', { workout });
});

const getLazyModeWorkout = asyncHandler(async (req, res) => {
	const workout = await workoutService.getLazyModeWorkout(req.user._id);
	return ApiResponse.success(res, 'Lazy mode workout generated successfully', { workout });
});

const logWorkout = asyncHandler(async (req, res) => {
	const log = await workoutService.logWorkout(req.user._id, req.body);
	return ApiResponse.success(res, 'Workout logged successfully', { log }, 201);
});

const getWorkoutHistory = asyncHandler(async (req, res) => {
	const { page = 1, limit = 10 } = req.query;
	const result = await workoutService.getWorkoutHistory(req.user._id, page, limit);

	return ApiResponse.paginated(res, 'Workout history fetched successfully', result.logs, result.page, result.limit, result.total);
});

const getWorkoutLog = asyncHandler(async (req, res) => {
	const log = await workoutService.getWorkoutLog(req.user._id, req.params.logId);
	return ApiResponse.success(res, 'Workout log fetched successfully', { log });
});

const updateWorkoutPlan = asyncHandler(async (req, res) => {
	const plan = await workoutService.updateWorkoutPlan(req.user._id, req.body);
	return ApiResponse.success(res, 'Workout plan updated successfully', { plan });
});

const analyzeForm = asyncHandler(async (req, res) => {
	const { exerciseName, keypoints, exerciseId } = req.body;
	const result = await workoutService.analyzeForm(exerciseName, keypoints, exerciseId);
	return ApiResponse.success(res, 'Form analyzed successfully', { data: result });
});

module.exports = {
	generateWorkoutPlan,
	getActivePlan,
	getTodaysWorkout,
	getLazyModeWorkout,
	logWorkout,
	getWorkoutHistory,
	getWorkoutLog,
	updateWorkoutPlan,
	analyzeForm,
};
