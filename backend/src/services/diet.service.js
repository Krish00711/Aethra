const axios = require('axios');
const path = require('path');
const fs = require('fs');
const User = require('../models/User.model');
const DietLog = require('../models/DietLog.model');
const { DietPlan, FoodItem } = require('../models/DietPlan.model');
const AppError = require('../utils/AppError');
const { AI_SERVICE_URL } = require('../config/env');

const dayMap = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const getTodayKey = () => dayMap[new Date().getDay()];

const getUserProfile = async (userId) => {
	const user = await User.findById(userId).select('-password -refreshToken').lean();

	if (!user) {
		throw new AppError('User no longer exists', 404);
	}

	return user;
};

const getActivityFactor = (weeklyWorkoutDays = 0) => {
	if (weeklyWorkoutDays <= 2) return 1.2;
	if (weeklyWorkoutDays <= 3) return 1.375;
	if (weeklyWorkoutDays <= 4) return 1.55;
	if (weeklyWorkoutDays <= 5) return 1.725;
	return 1.9;
};

const calculateBmr = (user) => {
	const weight = Number(user.weight || 0);
	const height = Number(user.height || 0);
	const age = Number(user.age || 0);
	const gender = user.gender;

	if (!weight || !height || !age) {
		return 0;
	}

	const base = 10 * weight + 6.25 * height - 5 * age;

	if (gender === 'male') {
		return base + 5;
	}

	return base - 161;
};

const calculateTdee = (user) => {
	const bmr = calculateBmr(user);
	const activityFactor = getActivityFactor(user.weeklyWorkoutDays);
	let tdee = bmr * activityFactor;

	if (user.fitnessGoal === 'fat_loss') {
		tdee -= 300;
	} else if (user.fitnessGoal === 'muscle_gain') {
		tdee += 250;
	}

	return Math.max(0, Math.round(tdee));
};

const getMacroTargets = (calories, user) => {
	const proteinGrams = user.fitnessGoal === 'muscle_gain' ? Math.round(user.weight * 2.0) : Math.round(user.weight * 1.6);
	const fatGrams = Math.round((calories * 0.25) / 9);
	const proteinCalories = proteinGrams * 4;
	const fatCalories = fatGrams * 9;
	const carbsGrams = Math.max(0, Math.round((calories - proteinCalories - fatCalories) / 4));

	return {
		protein: proteinGrams,
		carbs: carbsGrams,
		fat: fatGrams,
	};
};

const buildDietPayload = (user, extra = {}) => {
	return {
		// Only include fields that match the AI service UserProfile Pydantic model
		userId: String(user._id),
		age: user.age || 25,
		gender: user.gender || 'male',
		height: user.height || 170,
		weight: user.weight || 70,
		targetWeight: user.targetWeight || 65,
		fitnessGoal: user.fitnessGoal || 'general_fitness',
		experienceLevel: user.experienceLevel || 'beginner',
		workoutMode: user.workoutMode || 'gym',
		weeklyWorkoutDays: user.weeklyWorkoutDays || 3,
		sessionDuration: user.sessionDuration || 45,
		dailyFoodBudget: user.dailyFoodBudget || 250,
		region: user.region || 'pan_indian',
		dietType: user.dietType || 'veg',
		allergies: user.allergies || [],
		availableEquipment: user.availableEquipment || [],
		injuries: user.injuries || [],
		...extra,
	};
};

const generateDietPlan = async (userId) => {
	const user = await getUserProfile(userId);
	const payload = buildDietPayload(user);

	let planData;
	try {
		const response = await axios.post(`${AI_SERVICE_URL}/ai/generate-diet`, payload);
		planData = response.data?.data || response.data;
	} catch (aiError) {
		console.error('AI diet service error:', aiError.message);
		throw new AppError('Could not generate plan. Please check your internet and try again.', 503);
	}

	await DietPlan.updateMany({ userId, isActive: true }, { isActive: false });

	const savedPlan = await DietPlan.create({
		userId,
		dailyCalorieTarget: planData.dailyCalorieTarget || payload.dailyCalorieTarget,
		macros: planData.macros || payload.macros,
		weeklyPlan: (planData.weeklyPlan || []).map((day) => ({
			day: day.day,
			meals: (day.meals || []).map((meal) => ({
				mealType: meal.mealType,
				time: meal.time,
				totalCalories: meal.totalCalories || 0,
				totalProtein: meal.totalProtein || 0,
				foods: (meal.foods || []).map((food) => ({
					// No ObjectId ref — store inline data from AI
					foodName: food.name || food.foodName || '',
					name: food.name || food.foodName || '',
					quantity: food.quantity || 1,
					unit: food.unit || 'serving',
					calories: food.calories || 0,
					protein: food.protein || 0,
					carbs: food.carbs || 0,
					fat: food.fat || 0,
					costINR: food.costINR || food.costPerServing || 0,
				})),
			})),
			totalDailyCalories: day.totalCalories || day.totalDailyCalories || 0,
			estimatedCost: day.totalCost || day.estimatedCost || 0,
		})),
		groceryList: planData.groceryList || [],
		notes: planData.notes || '',
		generatedByAI: true,
		isActive: true,
	});

	return savedPlan;
};

const getActiveDietPlan = async (userId) => {
	const plan = await DietPlan.findOne({ userId, isActive: true }).exec();

	if (!plan) {
		throw new AppError('No active diet plan found', 404);
	}

	const jsDay = new Date().getDay();
	const dayIndex = jsDay === 0 ? 6 : jsDay - 1;
	const dayLabel = `Day ${dayIndex + 1}`;
	const plainPlan = plan.toObject();

	plainPlan.weeklyPlan = (plainPlan.weeklyPlan || []).map((day) => ({
		...day,
		isTodayMealPlan: day.day === dayLabel,
	}));

	return plainPlan;
};

const getTodaysMeals = async (userId) => {
	const activePlan = await DietPlan.findOne({ userId, isActive: true }).exec();

	if (!activePlan) {
		throw new AppError('No active diet plan found', 404);
	}

	// AI returns days as "Day 1" … "Day 7". Map today's 0-indexed weekday to the plan.
	// Monday=0 … Sunday=6 (JS getDay: 0=Sun, so we shift)
	const jsDay = new Date().getDay(); // 0=Sun
	const dayIndex = jsDay === 0 ? 6 : jsDay - 1; // Mon=0 … Sun=6
	const dayLabel = `Day ${dayIndex + 1}`;

	// Try exact match first, then positional fallback
	let todayPlan = activePlan.weeklyPlan.find((d) => d.day === dayLabel);
	if (!todayPlan && activePlan.weeklyPlan.length > 0) {
		todayPlan = activePlan.weeklyPlan[dayIndex % activePlan.weeklyPlan.length];
	}

	if (!todayPlan) {
		return { day: dayLabel, meals: [] };
	}

	return {
		day: todayPlan.day,
		meals: (todayPlan.meals || []).map((meal) => ({
			mealType: meal.mealType,
			time: meal.time,
			foods: (meal.foods || []).map((f) => ({
				foodName: f.foodName || f.name || '',
				name: f.foodName || f.name || '',
				quantity: f.quantity,
				unit: f.unit,
				calories: f.calories,
				protein: f.protein,
				carbs: f.carbs,
				fat: f.fat,
			})),
			totalCalories: meal.totalCalories,
			totalProtein: meal.totalProtein,
		})),
		totalDailyCalories: todayPlan.totalDailyCalories,
		estimatedCost: todayPlan.estimatedCost,
	};
};

const recalculateTotals = (meals) => meals.reduce(
	(totals, meal) => {
		const foods = meal.foods || [];

		foods.forEach((food) => {
			totals.totalCalories += Number(food.calories || 0);
			totals.totalProtein += Number(food.protein || 0);
			totals.totalCarbs += Number(food.carbs || 0);
			totals.totalFat += Number(food.fat || 0);
		});

		return totals;
	},
	{ totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 }
);

const logMeal = async (userId, mealData) => {
	const today = new Date();
	today.setHours(0, 0, 0, 0);

	const mealEntry = {
		mealType: mealData.mealType === 'all' ? 'lunch' : mealData.mealType,
		time: mealData.time ? new Date(mealData.time) : new Date(),
		foods: (mealData.foods || []).map((food) => ({
			foodName: food.foodName || food.name || '',
			quantity: food.quantity,
			unit: food.unit,
			calories: food.calories,
			protein: food.protein,
			carbs: food.carbs,
			fat: food.fat,
		})),
	};

	const log = await DietLog.findOneAndUpdate(
		{ userId, date: { $gte: today, $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) } },
		{
			$setOnInsert: {
				userId,
				date: new Date(),
			},
			$push: { meals: mealEntry },
		},
		{ new: true, upsert: true }
	);

	const totals = recalculateTotals(log.meals || []);
	log.totalCalories = totals.totalCalories;
	log.totalProtein = totals.totalProtein;
	log.totalCarbs = totals.totalCarbs;
	log.totalFat = totals.totalFat;

	if (mealData.calorieTarget !== undefined) {
		log.calorieTarget = mealData.calorieTarget;
	}

	if (mealData.proteinTarget !== undefined) {
		log.proteinTarget = mealData.proteinTarget;
	}

	await log.save();
	return log;
};

const getTodaysDietLog = async (userId) => {
	const today = new Date();
	today.setHours(0, 0, 0, 0);

	const log = await DietLog.findOne({
		userId,
		date: { $gte: today, $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) },
	}).exec();

	if (!log) {
		return {
			log: null,
			remainingCalories: null,
			macros: null,
		};
	}

	const calorieTarget = log.calorieTarget || 0;
	const proteinTarget = log.proteinTarget || 0;
	const remainingCalories = Math.max(0, calorieTarget - (log.totalCalories || 0));

	return {
		log,
		remainingCalories,
		macros: {
			totalProtein: log.totalProtein || 0,
			totalCarbs: log.totalCarbs || 0,
			totalFat: log.totalFat || 0,
			proteinRemaining: Math.max(0, proteinTarget - (log.totalProtein || 0)),
		},
	};
};

const getDietHistory = async (userId, page = 1, limit = 10) => {
	const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
	const limitNumber = Math.max(parseInt(limit, 10) || 10, 1);
	const skip = (pageNumber - 1) * limitNumber;

	const [logs, total] = await Promise.all([
		DietLog.find({ userId }).sort({ date: -1 }).skip(skip).limit(limitNumber).exec(),
		DietLog.countDocuments({ userId }),
	]);

	return {
		logs,
		page: pageNumber,
		limit: limitNumber,
		total,
	};
};

const getGroceryList = async (userId) => {
	const activePlan = await DietPlan.findOne({ userId, isActive: true }).exec();

	if (!activePlan) {
		throw new AppError('No active diet plan found', 404);
	}

	const grouped = (activePlan.groceryList || []).reduce((accumulator, item) => {
		const category = item.category || 'other';
		if (!accumulator[category]) {
			accumulator[category] = [];
		}
		accumulator[category].push(item);
		return accumulator;
	}, {});

	return grouped;
};

const updateWaterIntake = async (userId, ml) => {
	const today = new Date();
	today.setHours(0, 0, 0, 0);

	const log = await DietLog.findOneAndUpdate(
		{ userId, date: { $gte: today, $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) } },
		{
			$setOnInsert: {
				userId,
				date: new Date(),
			},
			$set: { waterIntakeMl: ml },
		},
		{ new: true, upsert: true }
	);

	const target = log.waterTargetMl || 2500;
	const percentage = Math.min(100, Math.round((Number(ml || 0) / target) * 100));

	return {
		waterIntakeMl: ml,
		target,
		percentage,
		log,
	};
};

const searchFoods = async (query, dietType) => {
	const filter = {};

	// Only filter by query if provided
	if (query && query.trim()) {
		filter.name = { $regex: query.trim(), $options: 'i' };
	}

	// Filter by diet type
	if (dietType && dietType !== 'all') {
		const typeMap = {
			vegetarian: 'veg',
			non_vegetarian: 'non_veg',
			veg: 'veg',
			non_veg: 'non_veg',
			jain: 'jain',
			vegan: 'vegan',
		};
		const mapped = typeMap[String(dietType).toLowerCase()] || String(dietType).toLowerCase();
		filter.dietType = { $in: [mapped] };
	}

	const foods = await FoodItem.find(filter)
		.limit(100)
		.select('name calories protein carbs fat servingSize servingUnit costPerServing cuisine dietType category mealSuitability')
		.lean();

	return foods;
};

const seedFoodsFromJson = async (clearFirst = false) => {
	// Path: backend is at aethra/backend/, JSON is at aethra/ai-service/app/data/indian_foods.json
	const jsonPath = path.resolve(__dirname, '../../../ai-service/app/data/indian_foods.json');

	if (!fs.existsSync(jsonPath)) {
		throw new AppError('indian_foods.json not found at expected path', 500);
	}

	const raw = fs.readFileSync(jsonPath, 'utf-8');
	const data = JSON.parse(raw);
	const foods = Array.isArray(data) ? data : (data.foods || []);

	// Optionally wipe existing records so a full re-seed is possible
	if (clearFirst) {
		await FoodItem.deleteMany({});
	}

	// Normalize JSON values → schema enum values
	const CATEGORY_MAP = {
		snacks: 'snack',
		drinks: 'drink',
		breakfast: 'breakfast',
		lunch: 'lunch',
		dinner: 'dinner',
		snack: 'snack',
		drink: 'drink',
	};

	const VALID_CATEGORIES = new Set(['breakfast', 'lunch', 'dinner', 'snack', 'drink']);

	let inserted = 0;
	let skipped = 0;
	let errors = 0;

	for (const food of foods) {
		const exists = await FoodItem.findOne({ foodId: food.id }).lean();
		if (exists) {
			skipped++;
			continue;
		}

		const rawCategory = (food.category || '').toLowerCase();
		const category = CATEGORY_MAP[rawCategory] || (VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'snack');

		try {
			await FoodItem.create({
				foodId: food.id,
				name: food.name,
				nameHindi: food.nameHindi,
				category,
				cuisine: food.cuisine,
				dietType: food.dietType || [],
				servingSize: food.servingSize,
				servingUnit: food.servingUnit,
				calories: food.calories,
				protein: food.protein,
				carbs: food.carbs,
				fat: food.fat,
				fiber: food.fiber,
				costPerServing: food.costPerServing,
				cookingTime: food.cookingTime,
				isCommon: food.isCommon || false,
				season: food.season || 'all',
			});
			inserted++;
		} catch (err) {
			console.error(`Failed to seed food "${food.name}":`, err.message);
			errors++;
		}
	}

	return { inserted, skipped, errors, total: foods.length };
};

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
	seedFoodsFromJson,
};
