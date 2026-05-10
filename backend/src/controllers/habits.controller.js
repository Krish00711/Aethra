const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const habitsService = require('../services/habits.service');

const getTodaysHabits = asyncHandler(async (req, res) => {
	const habits = await habitsService.getTodaysHabits(req.user._id);
	return ApiResponse.success(res, 'Today\'s habits fetched successfully', { habits });
});

const updateHabit = asyncHandler(async (req, res) => {
	const habits = await habitsService.updateHabit(req.user._id, req.body);
	return ApiResponse.success(res, 'Habit updated successfully', { habits });
});

const getHabitHistory = asyncHandler(async (req, res) => {
	const { days = 7 } = req.query;
	const history = await habitsService.getHabitHistory(req.user._id, days);
	return ApiResponse.success(res, 'Habit history fetched successfully', { history });
});

module.exports = {
	getTodaysHabits,
	updateHabit,
	getHabitHistory,
};
