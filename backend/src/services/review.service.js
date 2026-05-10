const axios = require('axios');
const WorkoutLog = require('../models/WorkoutLog.model');
const DietLog = require('../models/DietLog.model');
const Habit = require('../models/Habit.model');
const WeeklyReview = require('../models/WeeklyReview.model');
const Progress = require('../models/Progress.model');
const User = require('../models/User.model');
const AppError = require('../utils/AppError');
const { GROQ_API_KEY } = require('../config/env');

const getDateRange = (days = 7) => {
	const end = new Date();
	end.setHours(23, 59, 59, 999);
	const start = new Date(end);
	start.setDate(end.getDate() - (days - 1));
	start.setHours(0, 0, 0, 0);
	return { start, end };
};

const calculateCompletionRate = (planned, completed) => {
	if (!planned) return 0;
	return Math.min(100, Math.round((completed / planned) * 100));
};

const calculateDietScore = (dietLogs) => {
	if (!dietLogs.length) return 0;

	const calorieHitDays = dietLogs.filter((log) => log.calorieTarget && log.totalCalories <= log.calorieTarget).length;
	const proteinHitDays = dietLogs.filter((log) => log.proteinTarget && log.totalProtein >= log.proteinTarget).length;
	return Math.round(((calorieHitDays + proteinHitDays) / (dietLogs.length * 2)) * 100);
};

const calculateHabitScore = (habitDocs) => {
	if (!habitDocs.length) return 0;

	const sleepAvg = habitDocs.reduce((sum, doc) => sum + (doc.sleep?.hoursSlept || 0), 0) / habitDocs.length;
	const waterAvg = habitDocs.reduce((sum, doc) => sum + (doc.water?.consumedMl || 0), 0) / habitDocs.length;
	const stepsAvg = habitDocs.reduce((sum, doc) => sum + (doc.steps?.achieved || 0), 0) / habitDocs.length;

	const sleepScore = Math.min(100, Math.round((sleepAvg / 7) * 100));
	const waterScore = Math.min(100, Math.round((waterAvg / 2500) * 100));
	const stepsScore = Math.min(100, Math.round((stepsAvg / 8000) * 100));

	return Math.round((sleepScore + waterScore + stepsScore) / 3);
};

const generateWeeklyReview = async (userId) => {
	const user = await User.findById(userId).select('-password -refreshToken').lean().exec();
	if (!user) {
		throw new AppError('User no longer exists', 404);
	}

	const { start, end } = getDateRange(7);

	const [workoutLogs, dietLogs, habitDocs, progressDoc] = await Promise.all([
		WorkoutLog.find({ userId, date: { $gte: start, $lte: end } }).lean().exec(),
		DietLog.find({ userId, date: { $gte: start, $lte: end } }).lean().exec(),
		Habit.find({ userId, date: { $gte: start, $lte: end } }).lean().exec(),
		Progress.findOne({ userId }).select('weightHistory').lean().exec(),
	]);

	const workoutPlanned = workoutLogs.length;
	const workoutCompleted = workoutLogs.filter((log) => log.status === 'completed').length;
	const workoutSkipped = workoutLogs.filter((log) => log.status === 'skipped').length;
	const workoutCompletionRate = calculateCompletionRate(workoutPlanned, workoutCompleted);
	const totalMinutes = workoutLogs.reduce((sum, log) => sum + (log.durationMinutes || 0), 0);
	const totalCaloriesBurned = workoutLogs.reduce((sum, log) => sum + (log.totalCaloriesBurned || 0), 0);
	const averagePerformanceScore = workoutLogs.length
		? Math.round(workoutLogs.reduce((sum, log) => sum + (log.performanceScore || 0), 0) / workoutLogs.length)
		: 0;

	const calorieTargetHitDays = dietLogs.filter((log) => log.calorieTarget && log.totalCalories <= log.calorieTarget).length;
	const proteinTargetHitDays = dietLogs.filter((log) => log.proteinTarget && log.totalProtein >= log.proteinTarget).length;
	const averageDailyCalories = dietLogs.length
		? Math.round(dietLogs.reduce((sum, log) => sum + (log.totalCalories || 0), 0) / dietLogs.length)
		: 0;
	const averageProtein = dietLogs.length
		? Math.round(dietLogs.reduce((sum, log) => sum + (log.totalProtein || 0), 0) / dietLogs.length)
		: 0;

	const averageSleep = habitDocs.length
		? Number((habitDocs.reduce((sum, doc) => sum + (doc.sleep?.hoursSlept || 0), 0) / habitDocs.length).toFixed(1))
		: 0;
	const averageWaterMl = habitDocs.length
		? Math.round(habitDocs.reduce((sum, doc) => sum + (doc.water?.consumedMl || 0), 0) / habitDocs.length)
		: 0;
	const averageSteps = habitDocs.length
		? Math.round(habitDocs.reduce((sum, doc) => sum + (doc.steps?.achieved || 0), 0) / habitDocs.length)
		: 0;

	const workoutScore = Math.round((workoutCompletionRate * 0.5) + (averagePerformanceScore * 0.5));
	const dietScore = calculateDietScore(dietLogs);
	const habitScore = calculateHabitScore(habitDocs);
	const overallScore = Math.round((workoutScore * 0.4) + (dietScore * 0.3) + (habitScore * 0.3));

	const payload = {
		model: 'llama-3.3-70b-versatile',
		messages: [
			{ role: 'system', content: 'You are Aethra\'s weekly fitness review assistant. Return JSON only.' },
			{
				role: 'user',
				content: JSON.stringify({
					user,
					workoutStats: {
						planned: workoutPlanned,
						completed: workoutCompleted,
						skipped: workoutSkipped,
						completionRate: workoutCompletionRate,
						totalMinutes,
						totalCaloriesBurned,
						averagePerformanceScore,
					},
					dietStats: {
						averageDailyCalories,
						averageProtein,
						calorieTargetHitDays,
						proteinTargetHitDays,
					},
					habitStats: {
						averageSleep,
						averageWaterMl,
						averageSteps,
					},
					overallScore,
				}),
			},
		],
		temperature: 0.6,
		response_format: { type: 'json_object' },
	};

	let aiData = {
		aiSummary: 'Great work this week. Keep showing up and keep building momentum.',
		topAchievements: [],
		areasToImprove: [],
		nextWeekRecommendations: [],
		motivationalMessage: 'Consistency beats intensity. Keep going.',
	};

	if (GROQ_API_KEY) {
		try {
			const response = await axios.post('https://api.groq.com/openai/v1/chat/completions', payload, {
				headers: {
					Authorization: `Bearer ${GROQ_API_KEY}`,
					'Content-Type': 'application/json',
				},
			});

			const content = response.data?.choices?.[0]?.message?.content;
			if (content) {
				aiData = { ...aiData, ...JSON.parse(content) };
			}
		} catch (error) {
			// Keep fallback content when Groq fails.
		}
	}

	const weightHistory = progressDoc?.weightHistory || [];
	const currentWeekWeights = weightHistory.filter((entry) => new Date(entry.date) >= start && new Date(entry.date) <= end);
	const startWeight = currentWeekWeights.length ? currentWeekWeights[0].weight : undefined;
	const endWeight = currentWeekWeights.length ? currentWeekWeights[currentWeekWeights.length - 1].weight : undefined;
	const weightChange = startWeight !== undefined && endWeight !== undefined ? endWeight - startWeight : 0;

	const review = await WeeklyReview.create({
		userId,
		weekStartDate: start,
		weekEndDate: end,
		weekNumber: Math.ceil(((start - new Date(start.getFullYear(), 0, 1)) / 86400000 + 1) / 7),
		year: start.getFullYear(),
		workoutStats: {
			planned: workoutPlanned,
			completed: workoutCompleted,
			skipped: workoutSkipped,
			completionRate: workoutCompletionRate,
			totalMinutes,
			totalCaloriesBurned,
			averagePerformanceScore,
		},
		dietStats: {
			averageDailyCalories,
			averageProtein,
			calorieTargetHitDays,
			proteinTargetHitDays,
		},
		habitStats: {
			averageSleep,
			averageWaterMl,
			averageSteps,
			bestHabit: (() => {
				const scores = [
					{ key: 'sleep', score: averageSleep ? Math.min(100, Math.round((averageSleep / 7) * 100)) : 0 },
					{ key: 'water', score: averageWaterMl ? Math.min(100, Math.round((averageWaterMl / 2500) * 100)) : 0 },
					{ key: 'steps', score: averageSteps ? Math.min(100, Math.round((averageSteps / 8000) * 100)) : 0 },
				];
				return scores.sort((a, b) => b.score - a.score)[0]?.key || '';
			})(),
			worstHabit: (() => {
				const scores = [
					{ key: 'sleep', score: averageSleep ? Math.min(100, Math.round((averageSleep / 7) * 100)) : 0 },
					{ key: 'water', score: averageWaterMl ? Math.min(100, Math.round((averageWaterMl / 2500) * 100)) : 0 },
					{ key: 'steps', score: averageSteps ? Math.min(100, Math.round((averageSteps / 8000) * 100)) : 0 },
				];
				return scores.sort((a, b) => a.score - b.score)[0]?.key || '';
			})(),
		},
		weightChange,
		startWeight,
		endWeight,
		aiSummary: aiData.aiSummary,
		topAchievements: aiData.topAchievements || [],
		areasToImprove: aiData.areasToImprove || [],
		nextWeekRecommendations: aiData.nextWeekRecommendations || [],
		motivationalMessage: aiData.motivationalMessage || '',
		overallScore,
	});

	await review.save();
	return review;
};

const getReviews = async (userId) => {
	return WeeklyReview.find({ userId }).sort({ weekStartDate: -1 }).exec();
};

const getReview = async (userId, reviewId) => {
	const review = await WeeklyReview.findOne({ _id: reviewId, userId }).exec();
	if (!review) {
		throw new AppError('Review not found', 404);
	}
	return review;
};

const getLatestReview = async (userId) => {
	const review = await WeeklyReview.findOne({ userId }).sort({ weekStartDate: -1 }).exec();
	return review || null;
};

module.exports = {
	generateWeeklyReview,
	getLatestReview,
	getReviews,
	getReview,
};
