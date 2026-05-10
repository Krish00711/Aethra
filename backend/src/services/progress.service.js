const axios = require('axios');
const User = require('../models/User.model');
const Progress = require('../models/Progress.model');
const WorkoutLog = require('../models/WorkoutLog.model');
const AppError = require('../utils/AppError');
const { AI_SERVICE_URL } = require('../config/env');

const getOrCreateProgress = async (userId) => {
	let progress = await Progress.findOne({ userId }).exec();

	if (!progress) {
		progress = await Progress.create({ userId });
	}

	return progress;
};

const getProgressOverview = async (userId) => {
	const [progress, user] = await Promise.all([
		getOrCreateProgress(userId),
		User.findById(userId).select('weight bmi currentStreak totalWorkouts').lean().exec(),
	]);

	const latestWeightEntry = (progress.weightHistory || [])
		.slice()
		.sort((a, b) => new Date(b.date) - new Date(a.date))[0] || null;

	const latestMeasurements = (progress.measurements || [])
		.slice()
		.sort((a, b) => new Date(b.date) - new Date(a.date))
		.slice(0, 7);

	const recentPRs = (progress.strengthPRs || [])
		.slice()
		.sort((a, b) => new Date(b.date) - new Date(a.date))
		.slice(0, 5);

	return {
		latestWeight: latestWeightEntry ? latestWeightEntry.weight : (user?.weight || null),
		bmi: user?.bmi || null,
		last7Measurements: latestMeasurements,
		recentPRs,
		currentStreak: user?.currentStreak || 0,
		weightHistory: (progress.weightHistory || [])
			.slice()
			.sort((a, b) => new Date(a.date) - new Date(b.date)),
		weeklyCompletion: [false, false, false, false, false, false, false],
		totalStats: {
			totalWorkoutsCompleted: user?.totalWorkouts || 0,
			totalWorkoutMinutes: progress.totalWorkoutMinutes || 0,
			totalCaloriesBurned: progress.totalCaloriesBurned || 0,
			longestStreak: progress.longestStreak || 0,
			averageWorkoutsPerWeek: progress.averageWorkoutsPerWeek || 0,
		},
	};
};

const logWeight = async (userId, weight, notes) => {
	const progress = await getOrCreateProgress(userId);

	const entry = {
		date: new Date(),
		weight,
		notes,
	};

	progress.weightHistory = progress.weightHistory || [];
	progress.weightHistory.push(entry);
	await progress.save();

	const user = await User.findById(userId).select('+password +refreshToken').exec();

	if (user) {
		user.weight = weight;
		await user.save();
	}

	return progress.weightHistory;
};

const logMeasurements = async (userId, measurementData) => {
	const progress = await getOrCreateProgress(userId);

	const entry = {
		date: new Date(),
		...measurementData,
	};

	progress.measurements = progress.measurements || [];
	progress.measurements.push(entry);
	await progress.save();

	return progress.measurements.slice().sort((a, b) => new Date(b.date) - new Date(a.date))[0];
};

const getWeightHistory = async (userId, period = 'all') => {
	const progress = await getOrCreateProgress(userId);
	const history = progress.weightHistory || [];

	if (period === 'all') {
		return history.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
	}

	const now = new Date();
	const periodMap = {
		'7d': 7,
		'30d': 30,
		'90d': 90,
	};

	const days = periodMap[period] || 0;

	if (!days) {
		return history.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
	}

	const cutoff = new Date(now);
	cutoff.setDate(now.getDate() - days);

	return history
		.filter((entry) => new Date(entry.date) >= cutoff)
		.sort((a, b) => new Date(a.date) - new Date(b.date));
};

const getStrengthProgress = async (userId, exerciseId) => {
	const progress = await getOrCreateProgress(userId);

	return (progress.strengthPRs || [])
		.filter((pr) => pr.exerciseId && pr.exerciseId.toString() === exerciseId)
		.sort((a, b) => new Date(a.date) - new Date(b.date));
};

const addProgressPhoto = async (userId, photoData) => {
	const progress = await getOrCreateProgress(userId);
	progress.progressPhotos = progress.progressPhotos || [];
	progress.progressPhotos.push({
		date: new Date(),
		...photoData,
	});
	await progress.save();

	return progress.progressPhotos.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
};

const getProgressPhotos = async (userId) => {
	const progress = await getOrCreateProgress(userId);
	return (progress.progressPhotos || []).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
};

const getPredictions = async (userId) => {
	const progress = await getOrCreateProgress(userId);

	const thirtyDaysAgo = new Date();
	thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

	const [weightHistory, workoutLogs] = await Promise.all([
		Progress.findOne({ userId }).select('weightHistory').lean().exec(),
		WorkoutLog.find({ userId, date: { $gte: thirtyDaysAgo } }).sort({ date: 1 }).lean().exec(),
	]);

	const response = await axios.post(`${AI_SERVICE_URL}/ai/predict-progress`, {
		userId,
		weightHistory: (weightHistory?.weightHistory || []).filter((entry) => new Date(entry.date) >= thirtyDaysAgo),
		workoutLogs,
	});

	const predictionData = response.data?.data || response.data;

	progress.predictions = progress.predictions || [];
	progress.predictions.push({
		createdAt: new Date(),
		...predictionData,
	});
	await progress.save();

	return predictionData;
};

module.exports = {
	getProgressOverview,
	logWeight,
	logMeasurements,
	getWeightHistory,
	getStrengthProgress,
	addProgressPhoto,
	getProgressPhotos,
	getPredictions,
};
