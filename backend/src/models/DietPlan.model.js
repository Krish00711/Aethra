const mongoose = require('mongoose');

const foodItemSchema = new mongoose.Schema(
	{
		foodId: {
			type: String,
			unique: true,
			sparse: true,
			trim: true,
		},
		name: {
			type: String,
			required: true,
			trim: true,
		},
		nameHindi: {
			type: String,
			trim: true,
		},
		category: {
			type: String,
			enum: ['breakfast', 'lunch', 'dinner', 'snack', 'drink'],
			required: true,
		},
		cuisine: {
			type: String,
			enum: ['north_indian', 'south_indian', 'east_indian', 'west_indian', 'pan_indian'],
			required: true,
		},
		dietType: [
			{
				type: String,
				enum: ['veg', 'non_veg', 'jain', 'vegan'],
			},
		],
		servingSize: {
			type: Number,
			min: 0,
		},
		servingUnit: {
			type: String,
			trim: true,
		},
		calories: {
			type: Number,
			min: 0,
		},
		protein: {
			type: Number,
			min: 0,
		},
		carbs: {
			type: Number,
			min: 0,
		},
		fat: {
			type: Number,
			min: 0,
		},
		fiber: {
			type: Number,
			min: 0,
		},
		costPerServing: {
			type: Number,
			min: 0,
		},
		cookingTime: {
			type: Number,
			min: 0,
		},
		isCommon: {
			type: Boolean,
			default: false,
		},
		season: {
			type: String,
			enum: ['all', 'summer', 'winter', 'monsoon'],
			default: 'all',
		},
	},
	{
		timestamps: true,
	}
);

const foodSelectionSchema = new mongoose.Schema(
	{
		// food ref is optional — AI returns inline food data, not ObjectId references
		food: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'FoodItem',
			required: false,
		},
		foodName: { type: String, trim: true },   // inline name from AI
		name:     { type: String, trim: true },   // alias
		quantity: { type: Number, min: 0 },
		unit:     { type: String, trim: true },
		calories: { type: Number, min: 0 },
		protein:  { type: Number, min: 0 },
		carbs:    { type: Number, min: 0 },
		fat:      { type: Number, min: 0 },
		costINR:  { type: Number, min: 0 },
	},
	{ _id: false }
);

const mealSchema = new mongoose.Schema(
	{
		mealType: {
			type: String,
			enum: ['breakfast', 'mid_morning', 'lunch', 'evening_snack', 'dinner', 'post_workout'],
			required: true,
		},
		time: {
			type: String,
			trim: true,
		},
		foods: [foodSelectionSchema],
		totalCalories: {
			type: Number,
			min: 0,
		},
		totalProtein: {
			type: Number,
			min: 0,
		},
	},
	{ _id: false }
);

const weeklyPlanSchema = new mongoose.Schema(
	{
		day: {
			type: String,
			trim: true,
		},
		meals: [mealSchema],
		totalDailyCalories: {
			type: Number,
			min: 0,
		},
		estimatedCost: {
			type: Number,
			min: 0,
		},
	},
	{ _id: false }
);

const groceryItemSchema = new mongoose.Schema(
	{
		item: {
			type: String,
			trim: true,
		},
		quantity: {
			type: String,
			trim: true,
		},
		estimatedCost: {
			type: Number,
			min: 0,
		},
		category: {
			type: String,
			trim: true,
		},
	},
	{ _id: false }
);

const dietPlanSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		planName: {
			type: String,
			trim: true,
		},
		goal: {
			type: String,
			enum: ['fat_loss', 'muscle_gain', 'maintenance', 'recomposition'],
		},
		dailyCalorieTarget: {
			type: Number,
			min: 0,
		},
		macros: {
			protein: {
				type: Number,
				min: 0,
			},
			carbs: {
				type: Number,
				min: 0,
			},
			fat: {
				type: Number,
				min: 0,
			},
		},
		weeklyPlan: [weeklyPlanSchema],
		groceryList: [groceryItemSchema],
		generatedByAI: {
			type: Boolean,
			default: false,
		},
		isActive: {
			type: Boolean,
			default: true,
		},
	},
	{
		timestamps: true,
	}
);

const FoodItem = mongoose.model('FoodItem', foodItemSchema);
const DietPlan = mongoose.model('DietPlan', dietPlanSchema);

module.exports = {
	FoodItem,
	DietPlan,
};
