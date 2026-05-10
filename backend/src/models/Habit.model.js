const mongoose = require('mongoose');

const sleepSchema = new mongoose.Schema(
	{
		hoursSlept: {
			type: Number,
			min: 0,
		},
		bedTime: {
			type: String,
			trim: true,
		},
		wakeTime: {
			type: String,
			trim: true,
		},
		quality: {
			type: String,
			enum: ['poor', 'fair', 'good', 'excellent'],
		},
	},
	{ _id: false }
);

const waterSchema = new mongoose.Schema(
	{
		targetMl: {
			type: Number,
			default: 2500,
			min: 0,
		},
		consumedMl: {
			type: Number,
			default: 0,
			min: 0,
		},
		glassesCount: {
			type: Number,
			min: 0,
		},
	},
	{ _id: false }
);

const stepsSchema = new mongoose.Schema(
	{
		target: {
			type: Number,
			default: 8000,
			min: 0,
		},
		achieved: {
			type: Number,
			default: 0,
			min: 0,
		},
	},
	{ _id: false }
);

const screenTimeSchema = new mongoose.Schema(
	{
		hours: {
			type: Number,
			min: 0,
		},
	},
	{ _id: false }
);

const habitStreakSchema = new mongoose.Schema(
	{
		waterStreak: {
			type: Number,
			default: 0,
			min: 0,
		},
		sleepStreak: {
			type: Number,
			default: 0,
			min: 0,
		},
		stepsStreak: {
			type: Number,
			default: 0,
			min: 0,
		},
	},
	{ _id: false }
);

const habitSchema = new mongoose.Schema(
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
		sleep: {
			type: sleepSchema,
		},
		water: {
			type: waterSchema,
		},
		steps: {
			type: stepsSchema,
		},
		screenTime: {
			type: screenTimeSchema,
		},
		mood: {
			type: String,
			enum: ['very_bad', 'bad', 'neutral', 'good', 'very_good'],
		},
		stressLevel: {
			type: Number,
			min: 1,
			max: 10,
		},
		notes: {
			type: String,
			trim: true,
		},
		habitStreaks: {
			type: habitStreakSchema,
			default: () => ({}),
		},
	},
	{
		timestamps: true,
	}
);

habitSchema.index({ userId: 1, date: -1 });

const Habit = mongoose.model('Habit', habitSchema);

module.exports = Habit;
