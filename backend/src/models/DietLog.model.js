const mongoose = require('mongoose');

const loggedFoodSchema = new mongoose.Schema(
	{
		foodName: {
			type: String,
			trim: true,
		},
		quantity: {
			type: Number,
			min: 0,
		},
		unit: {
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
	},
	{ _id: false }
);

const mealLogSchema = new mongoose.Schema(
	{
		mealType: {
			type: String,
			trim: true,
		},
		time: {
			type: Date,
		},
		foods: [loggedFoodSchema],
	},
	{ _id: false }
);

const dietLogSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		date: {
			type: Date,
			required: true,
			default: Date.now,
		},
		meals: [mealLogSchema],
		totalCalories: {
			type: Number,
			min: 0,
		},
		totalProtein: {
			type: Number,
			min: 0,
		},
		totalCarbs: {
			type: Number,
			min: 0,
		},
		totalFat: {
			type: Number,
			min: 0,
		},
		calorieTarget: {
			type: Number,
			min: 0,
		},
		proteinTarget: {
			type: Number,
			min: 0,
		},
		waterIntakeMl: {
			type: Number,
			min: 0,
		},
		notes: {
			type: String,
			trim: true,
		},
	},
	{
		timestamps: true,
	}
);

dietLogSchema.index({ userId: 1, date: -1 });

const DietLog = mongoose.model('DietLog', dietLogSchema);

module.exports = DietLog;
