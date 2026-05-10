const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const dietService = require('../services/diet.service');

const generateDietPlan = asyncHandler(async (req, res) => {
	const plan = await dietService.generateDietPlan(req.user._id);
	return ApiResponse.success(res, 'Diet plan generated successfully', { plan }, 201);
});

const getActiveDietPlan = asyncHandler(async (req, res) => {
	const plan = await dietService.getActiveDietPlan(req.user._id);
	return ApiResponse.success(res, 'Active diet plan fetched successfully', { plan });
});

const getTodaysMeals = asyncHandler(async (req, res) => {
	const meals = await dietService.getTodaysMeals(req.user._id);
	return ApiResponse.success(res, 'Today\'s meals fetched successfully', { meals });
});

const logMeal = asyncHandler(async (req, res) => {
	const log = await dietService.logMeal(req.user._id, req.body);
	return ApiResponse.success(res, 'Meal logged successfully', { log }, 201);
});

const getTodaysDietLog = asyncHandler(async (req, res) => {
	const dietLog = await dietService.getTodaysDietLog(req.user._id);
	return ApiResponse.success(res, 'Today\'s diet log fetched successfully', { dietLog });
});

const getDietHistory = asyncHandler(async (req, res) => {
	const { page = 1, limit = 10 } = req.query;
	const result = await dietService.getDietHistory(req.user._id, page, limit);
	return ApiResponse.paginated(res, 'Diet history fetched successfully', result.logs, result.page, result.limit, result.total);
});

const getGroceryList = asyncHandler(async (req, res) => {
	const groceryList = await dietService.getGroceryList(req.user._id);
	return ApiResponse.success(res, 'Grocery list fetched successfully', { groceryList });
});

const updateWaterIntake = asyncHandler(async (req, res) => {
	const result = await dietService.updateWaterIntake(req.user._id, req.body.ml);
	return ApiResponse.success(res, 'Water intake updated successfully', { result });
});

const searchFoods = asyncHandler(async (req, res) => {
	const { q, mealType } = req.query;
	const dietType = req.query.dietType || req.user.dietType;
	const foods = await dietService.searchFoods(q, dietType, mealType);
	return ApiResponse.success(res, 'Foods found', foods);
});

const seedFoods = asyncHandler(async (req, res) => {
	if (process.env.NODE_ENV === 'production') {
		return ApiResponse.error(res, 'Seed not allowed in production', 403);
	}
	const clearFirst = req.query.clear === 'true';
	const result = await dietService.seedFoodsFromJson(clearFirst);
	return ApiResponse.success(res, `${result.inserted} foods seeded successfully`, result);
});

module.exports = {
	generateDietPlan,
	getActiveDietPlan,
	getTodaysMeals,
	logMeal,
	getTodaysDietLog,
	getDietHistory,
	getGroceryList,
	updateWaterIntake,
	searchFoods,
	seedFoods,
};
