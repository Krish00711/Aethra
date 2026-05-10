const mongoose = require('mongoose');

const weightHistorySchema = new mongoose.Schema(
	{
		date: {
			type: Date,
			default: Date.now,
		},
		weight: {
			type: Number,
			min: 0,
		},
		notes: {
			type: String,
			trim: true,
		},
	},
	{ _id: false }
);

const measurementsSchema = new mongoose.Schema(
	{
		date: {
			type: Date,
			default: Date.now,
		},
		chest: {
			type: Number,
			min: 0,
		},
		waist: {
			type: Number,
			min: 0,
		},
		hips: {
			type: Number,
			min: 0,
		},
		leftArm: {
			type: Number,
			min: 0,
		},
		rightArm: {
			type: Number,
			min: 0,
		},
		leftThigh: {
			type: Number,
			min: 0,
		},
		rightThigh: {
			type: Number,
			min: 0,
		},
		shoulders: {
			type: Number,
			min: 0,
		},
		neck: {
			type: Number,
			min: 0,
		},
	},
	{ _id: false }
);

const bodyFatSchema = new mongoose.Schema(
	{
		date: {
			type: Date,
			default: Date.now,
		},
		value: {
			type: Number,
			min: 0,
			max: 100,
		},
	},
	{ _id: false }
);

const strengthPrSchema = new mongoose.Schema(
	{
		exerciseId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Exercise',
		},
		exerciseName: {
			type: String,
			trim: true,
		},
		maxWeightKg: {
			type: Number,
			min: 0,
		},
		maxReps: {
			type: Number,
			min: 0,
		},
		date: {
			type: Date,
			default: Date.now,
		},
		isCurrentPR: {
			type: Boolean,
			default: false,
		},
	},
	{ _id: false }
);

const enduranceStatsSchema = new mongoose.Schema(
	{
		date: {
			type: Date,
			default: Date.now,
		},
		activity: {
			type: String,
			trim: true,
		},
		duration: {
			type: Number,
			min: 0,
		},
		distance: {
			type: Number,
			min: 0,
		},
		caloriesBurned: {
			type: Number,
			min: 0,
		},
	},
	{ _id: false }
);

const predictionSchema = new mongoose.Schema(
	{
		createdAt: {
			type: Date,
			default: Date.now,
		},
		predictedWeightAt30Days: {
			type: Number,
			min: 0,
		},
		predictedWeightAt60Days: {
			type: Number,
			min: 0,
		},
		predictedWeightAt90Days: {
			type: Number,
			min: 0,
		},
		strengthGainPercentage: {
			type: Number,
			min: 0,
			max: 1000,
		},
		confidence: {
			type: Number,
			min: 0,
			max: 100,
		},
		basedOnData: {
			type: String,
			trim: true,
		},
	},
	{ _id: false }
);

const progressPhotoSchema = new mongoose.Schema(
	{
		date: {
			type: Date,
			default: Date.now,
		},
		url: {
			type: String,
			trim: true,
		},
		type: {
			type: String,
			enum: ['front', 'side', 'back'],
		},
	},
	{ _id: false }
);

const progressSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		weightHistory: [weightHistorySchema],
		measurements: [measurementsSchema],
		bodyFatPercentage: [bodyFatSchema],
		strengthPRs: [strengthPrSchema],
		enduranceStats: [enduranceStatsSchema],
		totalWorkoutsCompleted: {
			type: Number,
			default: 0,
			min: 0,
		},
		totalWorkoutMinutes: {
			type: Number,
			default: 0,
			min: 0,
		},
		totalCaloriesBurned: {
			type: Number,
			default: 0,
			min: 0,
		},
		currentStreak: {
			type: Number,
			default: 0,
			min: 0,
		},
		longestStreak: {
			type: Number,
			default: 0,
			min: 0,
		},
		averageWorkoutsPerWeek: {
			type: Number,
			min: 0,
		},
		predictions: [predictionSchema],
		progressPhotos: [progressPhotoSchema],
	},
	{
		timestamps: true,
	}
);

progressSchema.index({ userId: 1 });

const Progress = mongoose.model('Progress', progressSchema);

module.exports = Progress;
