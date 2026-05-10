const mongoose = require('mongoose');

const injuryModificationSchema = new mongoose.Schema(
	{
		injury: {
			type: String,
			trim: true,
		},
		modification: {
			type: String,
			trim: true,
		},
	},
	{ _id: false }
);

const exerciseSchema = new mongoose.Schema(
	{
		exerciseId: {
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
		category: {
			type: String,
			enum: ['strength', 'cardio', 'flexibility', 'balance', 'yoga', 'zumba', 'hiit'],
			required: true,
		},
		muscleGroups: [String],
		equipment: [String],
		difficulty: {
			type: String,
			enum: ['beginner', 'intermediate', 'advanced'],
			required: true,
		},
		instructions: [String],
		formTips: [String],
		commonMistakes: [String],
		videoUrl: {
			type: String,
			trim: true,
		},
		thumbnailUrl: {
			type: String,
			trim: true,
		},
		caloriesBurnedPerMinute: {
			type: Number,
			min: 0,
		},
		isBodyweight: {
			type: Boolean,
			default: false,
		},
		alternativeExercises: [String],
		injuryModifications: [injuryModificationSchema],
	},
	{
		timestamps: true,
	}
);

const workoutExerciseSchema = new mongoose.Schema(
	{
		exercise: {
			type: mongoose.Schema.Types.Mixed, // ObjectId ref OR inline exercise data from AI
			ref: 'Exercise',
		},
		exerciseId: { type: String, trim: true },
		name: { type: String, trim: true },
		sets: { type: Number, min: 1 },
		reps: { type: String, trim: true },
		weight: { type: Number, min: 0 },
		duration: { type: Number, min: 0 },
		restTime: { type: Number, min: 0 },
		notes: { type: String, trim: true },
		order: { type: Number, min: 0 },
		instructions: [String],
		formTips: [String],
		equipment: [String],
		muscleGroups: [String],
		caloriesBurnedPerMinute: { type: Number, min: 0 },
	},
	{ _id: false }
);

const weeklySplitSchema = new mongoose.Schema(
	{
		day: { type: String, trim: true }, // flexible — AI returns 'Day 1', 'monday', etc.
		isRestDay: { type: Boolean, default: false },
		focus: { type: String, trim: true },
		totalDuration: { type: Number, min: 0 },
		estimatedCalories: { type: Number, min: 0 },
		exercises: [workoutExerciseSchema],
	},
	{ _id: false }
);

const adaptationHistorySchema = new mongoose.Schema(
	{
		date: {
			type: Date,
			default: Date.now,
		},
		reason: {
			type: String,
			trim: true,
		},
		changes: {
			type: String,
			trim: true,
		},
	},
	{ _id: false }
);

const workoutPlanSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		planName: { type: String, trim: true },
		planType: { type: String, trim: true },
		goal: { type: String, trim: true },
		weeklyVolume: { type: Number, min: 0 },
		notes: { type: String, trim: true },
		progressionStrategy: { type: String, trim: true },
		weeklySplit: [weeklySplitSchema],
		totalWeeks: {
			type: Number,
			min: 1,
		},
		currentWeek: {
			type: Number,
			min: 1,
		},
		isActive: {
			type: Boolean,
			default: true,
		},
		generatedByAI: {
			type: Boolean,
			default: false,
		},
		adaptationHistory: [adaptationHistorySchema],
	},
	{
		timestamps: true,
	}
);

const Exercise = mongoose.model('Exercise', exerciseSchema);
const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);

module.exports = {
	Exercise,
	WorkoutPlan,
};
