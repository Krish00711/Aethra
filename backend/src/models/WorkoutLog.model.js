const mongoose = require('mongoose');

const setDetailSchema = new mongoose.Schema(
	{
		setNumber: {
			type: Number,
			min: 1,
		},
		reps: {
			type: Number,
			min: 0,
		},
		weight: {
			type: Number,
			min: 0,
		},
		duration: {
			type: Number,
			min: 0,
		},
		completed: {
			type: Boolean,
			default: false,
		},
		formScore: {
			type: Number,
			min: 0,
			max: 100,
		},
		rpe: {
			type: Number,
			min: 1,
			max: 10,
		},
	},
	{ _id: false }
);

const performedExerciseSchema = new mongoose.Schema(
	{
		exerciseId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Exercise',
		},
		exerciseName: {
			type: String,
			trim: true,
		},
		plannedSets: {
			type: Number,
			min: 0,
		},
		completedSets: {
			type: Number,
			min: 0,
		},
		setDetails: [setDetailSchema],
		personalRecord: {
			type: Boolean,
			default: false,
		},
		notes: {
			type: String,
			trim: true,
		},
	},
	{ _id: false }
);

const workoutLogSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		workoutPlanId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'WorkoutPlan',
		},
		date: {
			type: Date,
			required: true,
			default: Date.now,
		},
		dayOfWeek: {
			type: String,
			trim: true,
		},
		planType: {
			type: String,
			enum: ['gym', 'home', 'yoga', 'zumba', 'rest', 'lazy_mode'],
		},
		startTime: {
			type: Date,
		},
		endTime: {
			type: Date,
		},
		durationMinutes: {
			type: Number,
			min: 0,
		},
		status: {
			type: String,
			enum: ['completed', 'skipped', 'partial', 'rest_day'],
		},
		completionPercentage: {
			type: Number,
			min: 0,
			max: 100,
		},
		moodBefore: {
			type: String,
			enum: ['great', 'good', 'okay', 'tired', 'lazy'],
		},
		moodAfter: {
			type: String,
			enum: ['great', 'good', 'okay', 'tired', 'exhausted'],
		},
		energyLevel: {
			type: Number,
			min: 1,
			max: 10,
		},
		exercises: [performedExerciseSchema],
		totalVolumeKg: {
			type: Number,
			min: 0,
		},
		totalCaloriesBurned: {
			type: Number,
			min: 0,
		},
		averageHeartRate: {
			type: Number,
			min: 0,
		},
		peakHeartRate: {
			type: Number,
			min: 0,
		},
		performanceScore: {
			type: Number,
			min: 0,
			max: 100,
		},
		aiNotes: {
			type: String,
			trim: true,
		},
		adaptationNeeded: {
			type: Boolean,
			default: false,
		},
		fatigueDetected: {
			type: Boolean,
			default: false,
		},
		missedConsecutiveDays: {
			type: Number,
			min: 0,
			default: 0,
		},
	},
	{
		timestamps: true,
	}
);

workoutLogSchema.index({ userId: 1, date: -1 });

const WorkoutLog = mongoose.model('WorkoutLog', workoutLogSchema);

module.exports = WorkoutLog;
