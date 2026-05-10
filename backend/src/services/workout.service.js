const axios = require('axios');
const User = require('../models/User.model');
const Progress = require('../models/Progress.model');
const WorkoutLog = require('../models/WorkoutLog.model');
const { WorkoutPlan, Exercise } = require('../models/Workout.model');
const AppError = require('../utils/AppError');
const { AI_SERVICE_URL } = require('../config/env');

const dayMap = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const getTodayKey = () => dayMap[new Date().getDay()];

const buildUserProfile = async (userId) => {
	const user = await User.findById(userId).select('-password -refreshToken').lean();

	if (!user) {
		throw new AppError('User no longer exists', 404);
	}

	return user;
};

const buildPlanPayload = (user, extra = {}) => ({
	// AI service expects flat UserProfile matching Pydantic model
	userId: String(user._id),
	age: user.age || 25,
	gender: user.gender || 'male',
	height: user.height || 170,
	weight: user.weight || 70,
	targetWeight: user.targetWeight || 65,
	fitnessGoal: user.fitnessGoal || 'general_fitness',
	experienceLevel: user.experienceLevel || 'beginner',
	workoutMode: user.workoutMode || 'gym',
	availableEquipment: user.availableEquipment || [],
	weeklyWorkoutDays: user.weeklyWorkoutDays || 3,
	sessionDuration: user.sessionDuration || 45,
	dietType: user.dietType || 'veg',
	region: user.region || 'pan_indian',
	dailyFoodBudget: user.dailyFoodBudget || 250,
	injuries: user.injuries || [],
	allergies: user.allergies || [],
	...extra,
});

const generateWorkoutPlan = async (userId) => {
	const user = await buildUserProfile(userId);
	const payload = buildPlanPayload(user);

	let planData;
	try {
		const response = await axios.post(`${AI_SERVICE_URL}/ai/generate-workout`, payload);
		planData = response.data?.data || response.data;
	} catch (aiError) {
		console.error('AI service error:', aiError.message);
		throw new AppError('Could not generate plan. Please check your internet and try again.', 503);
	}

	await WorkoutPlan.updateMany({ userId, isActive: true }, { isActive: false });

	// Map AI exercise format to schema format
	const weeklySplit = (planData.weeklySplit || []).map((day) => ({
		day: day.day,
		isRestDay: day.isRestDay || false,
		focus: day.focus || '',
		totalDuration: day.totalDuration || 0,
		estimatedCalories: day.estimatedCalories || 0,
		exercises: (day.exercises || []).map((ex) => ({
			exerciseId: ex.exerciseId || ex.id || '',
			name: ex.name || '',
			sets: ex.sets || 3,
			reps: String(ex.reps || '10'),
			weight: ex.weight || 0,
			duration: ex.duration || null,
			restTime: ex.restTime || 60,
			instructions: ex.instructions || [],
			formTips: ex.formTips || [],
			equipment: ex.equipment || [],
			muscleGroups: ex.muscleGroups || [],
			caloriesBurnedPerMinute: ex.caloriesBurnedPerMinute || 0,
		})),
	}));

	const createdPlan = await WorkoutPlan.create({
		userId,
		planName: planData.planName || 'My Workout Plan',
		planType: planData.planType || 'full_body',
		weeklyVolume: planData.weeklyVolume || 0,
		totalWeeks: planData.totalWeeks || 4,
		weeklySplit,
		notes: planData.notes || '',
		progressionStrategy: planData.progressionStrategy || 'linear',
		generatedByAI: true,
		isActive: true,
	});

	return createdPlan;
};

const getActivePlan = async (userId) => {
	const plan = await WorkoutPlan.findOne({ userId, isActive: true }).exec();

	if (!plan) {
		throw new AppError('No active workout plan found', 404);
	}

	const jsDay = new Date().getDay();
	const dayIndex = jsDay === 0 ? 6 : jsDay - 1;
	const dayLabel = `Day ${dayIndex + 1}`;
	const plainPlan = plan.toObject();

	plainPlan.weeklySplit = (plainPlan.weeklySplit || []).map((day) => ({
		...day,
		isTodayWorkout: day.day === dayLabel,
	}));

	return plainPlan;
};

const getTodaysWorkout = async (userId) => {
	const user = await buildUserProfile(userId);
	const activePlan = await WorkoutPlan.findOne({ userId, isActive: true }).exec();

	if (!activePlan) {
		return { hasPlan: false };
	}

	const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
	const todayIndex = new Date().getDay();
	const todayName = days[todayIndex];

	let todayWorkout = activePlan.weeklySplit.find((entry) => entry.day.toLowerCase() === todayName);

	if (!todayWorkout) {
		const firstWorkoutDay = activePlan.weeklySplit.find((d) => !d.isRestDay && d.exercises?.length > 0);
		
		if (!firstWorkoutDay) {
			return { hasPlan: true, isRestDay: true, todayName, message: `No workouts found in plan` };
		}

		const injuries = Array.isArray(user.injuries) ? user.injuries : [];
		const exercises = (firstWorkoutDay.exercises || []).map((entry) => {
			const matchingInjury = injuries.find((injury) =>
				Array.isArray(entry.injuryModifications)
					? entry.injuryModifications.some((mod) => mod.injury === injury.bodyPart)
					: false
			);

			if (matchingInjury && Array.isArray(entry.injuryModifications)) {
				const mod = entry.injuryModifications.find((m) => m.injury === matchingInjury.bodyPart);
				if (mod) {
					return { ...entry.toObject?.() ?? entry, notes: mod.modification };
				}
			}

			return entry.toObject?.() ?? entry;
		});

		return {
			hasPlan: true,
			isRestDay: false,
			todayName,
			workout: { ...firstWorkoutDay.toObject?.() ?? firstWorkoutDay, exercises },
			planType: activePlan.planType,
			message: `No workout for ${todayName}, showing next available session`
		};
	}

	if (todayWorkout.isRestDay) {
		return { 
			hasPlan: true, 
			isRestDay: true, 
			todayName, 
			workout: todayWorkout,
			planType: activePlan.planType,
			weekNumber: activePlan.currentWeek 
		};
	}

	const injuries = Array.isArray(user.injuries) ? user.injuries : [];
	const exercises = (todayWorkout.exercises || []).map((entry) => {
		const matchingInjury = injuries.find((injury) =>
			Array.isArray(entry.injuryModifications)
				? entry.injuryModifications.some((mod) => mod.injury === injury.bodyPart)
				: false
		);

		if (matchingInjury && Array.isArray(entry.injuryModifications)) {
			const mod = entry.injuryModifications.find((m) => m.injury === matchingInjury.bodyPart);
			if (mod) {
				return { ...entry.toObject?.() ?? entry, notes: mod.modification };
			}
		}

		return entry.toObject?.() ?? entry;
	});

	return {
		hasPlan: true,
		isRestDay: false,
		todayName,
		workout: { ...todayWorkout.toObject?.() ?? todayWorkout, exercises },
		planType: activePlan.planType,
		weekNumber: activePlan.currentWeek,
	};
};

const getLazyModeWorkout = async (userId) => {
	const user = await buildUserProfile(userId);
	// Use the dedicated lazy-workout endpoint — avoids UserProfile validation issues
	// with extra fields like 'mode'
	const payload = buildPlanPayload(user);
	const response = await axios.post(`${AI_SERVICE_URL}/ai/lazy-workout`, payload);
	const planData = response.data?.data || response.data;

	const lazyExercises = (planData.weeklySplit?.[0]?.exercises || []).slice(0, 4);

	return {
		planType: 'lazy_mode',
		sessionDuration: 10,
		exercises: lazyExercises,
	};
};

const calculateWorkoutMetrics = (logData, exercises = []) => {
	const totalVolumeKg = exercises.reduce((total, exercise) => {
		const exerciseVolume = (exercise.setDetails || []).reduce((setTotal, setDetail) => {
			const reps = setDetail.reps || 0;
			const weight = setDetail.weight || 0;
			return setTotal + reps * weight;
		}, 0);
		return total + exerciseVolume;
	}, 0);

	const completionPercentage = logData.completionPercentage ?? (() => {
		const plannedSets = exercises.reduce((sum, exercise) => sum + (exercise.plannedSets || 0), 0);
		const completedSets = exercises.reduce((sum, exercise) => sum + (exercise.completedSets || 0), 0);
		if (!plannedSets) {
			return 0;
		}
		return Math.min(100, Math.round((completedSets / plannedSets) * 100));
	})();

	const averageFormScore = exercises.length
		? exercises.reduce((sum, exercise) => {
				const setScores = (exercise.setDetails || [])
					.map((setDetail) => setDetail.formScore || 0)
					.filter((score) => score > 0);
				const exerciseAverage = setScores.length
					? setScores.reduce((a, b) => a + b, 0) / setScores.length
					: 0;
				return sum + exerciseAverage;
			}, 0) / exercises.length
		: 0;

	const performanceScore = Math.max(
		0,
		Math.min(100, Math.round((completionPercentage * 0.6) + (averageFormScore * 0.4)))
	);

	return {
		totalVolumeKg,
		completionPercentage,
		performanceScore,
	};
};

const updateProgressWithPRs = async (userId, newPRs) => {
	if (!newPRs.length) {
		return;
	}

	const progress = await Progress.findOneAndUpdate(
		{ userId },
		{ $setOnInsert: { userId } },
		{ new: true, upsert: true }
	);

	progress.strengthPRs = progress.strengthPRs || [];

	newPRs.forEach((pr) => {
		progress.strengthPRs = progress.strengthPRs.map((existing) => ({
			...existing.toObject?.(),
			isCurrentPR: existing.exerciseId.toString() === pr.exerciseId.toString() ? false : existing.isCurrentPR,
		}));

		progress.strengthPRs.push({
			...pr,
			isCurrentPR: true,
		});
	});

	await progress.save();
};

const updateStreakLogic = async (user) => {
	const today = new Date();
	const yesterday = new Date(today);
	yesterday.setDate(today.getDate() - 1);

	const yesterdayLog = await WorkoutLog.findOne({
		userId: user._id,
		date: {
			$gte: new Date(yesterday.setHours(0, 0, 0, 0)),
			$lt: new Date(yesterday.setHours(23, 59, 59, 999)),
		},
	}).exec();

	if (yesterdayLog) {
		user.currentStreak = (user.currentStreak || 0) + 1;
	} else {
		user.currentStreak = 1;
	}

	user.longestStreak = Math.max(user.longestStreak || 0, user.currentStreak || 0);
};

const logWorkout = async (userId, logData) => {
	const user = await User.findById(userId).select('+password +refreshToken').exec();

	if (!user) {
		throw new AppError('User no longer exists', 404);
	}

	const exercises = logData.exercises || [];
	const metrics = calculateWorkoutMetrics(logData, exercises);

	const newPRs = [];

	for (const exerciseEntry of exercises) {
		const maxWeightKg = (exerciseEntry.setDetails || []).reduce((max, setDetail) => {
			const weight = setDetail.weight || 0;
			return Math.max(max, weight);
		}, 0);

		if (exerciseEntry.exerciseId && maxWeightKg > 0) {
			const currentPR = await Progress.findOne({ userId, 'strengthPRs.exerciseId': exerciseEntry.exerciseId })
				.select('strengthPRs')
				.lean();

			const existingPR = currentPR?.strengthPRs?.find(
				(pr) => pr.exerciseId.toString() === exerciseEntry.exerciseId.toString() && pr.isCurrentPR
			);

			if (!existingPR || maxWeightKg > (existingPR.maxWeightKg || 0)) {
				newPRs.push({
					exerciseId: exerciseEntry.exerciseId,
					exerciseName: exerciseEntry.exerciseName,
					maxWeightKg,
					maxReps: (exerciseEntry.setDetails || []).reduce((max, setDetail) => Math.max(max, setDetail.reps || 0), 0),
					date: logData.date || new Date(),
					isCurrentPR: true,
				});
			}
		}
	}

	const log = await WorkoutLog.create({
		userId,
		workoutPlanId: logData.workoutPlanId,
		date: logData.date || new Date(),
		dayOfWeek: logData.dayOfWeek,
		planType: logData.planType,
		startTime: logData.startTime,
		endTime: logData.endTime,
		durationMinutes: logData.durationMinutes,
		status: logData.status,
		completionPercentage: metrics.completionPercentage,
		moodBefore: logData.moodBefore,
		moodAfter: logData.moodAfter,
		energyLevel: logData.energyLevel,
		exercises,
		totalVolumeKg: metrics.totalVolumeKg,
		totalCaloriesBurned: logData.totalCaloriesBurned,
		averageHeartRate: logData.averageHeartRate,
		peakHeartRate: logData.peakHeartRate,
		performanceScore: metrics.performanceScore,
		aiNotes: logData.aiNotes,
		adaptationNeeded: logData.adaptationNeeded || false,
		fatigueDetected: logData.fatigueDetected || false,
		missedConsecutiveDays: logData.missedConsecutiveDays || 0,
	});

	user.totalWorkouts = (user.totalWorkouts || 0) + 1;
	await updateStreakLogic(user);
	await user.save();

	await updateProgressWithPRs(userId, newPRs);

	return log;
};

const getWorkoutHistory = async (userId, page = 1, limit = 10) => {
	const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
	const limitNumber = Math.max(parseInt(limit, 10) || 10, 1);
	const skip = (pageNumber - 1) * limitNumber;

	const [logs, total] = await Promise.all([
		WorkoutLog.find({ userId }).sort({ date: -1 }).skip(skip).limit(limitNumber).exec(),
		WorkoutLog.countDocuments({ userId }),
	]);

	return {
		logs,
		page: pageNumber,
		limit: limitNumber,
		total,
	};
};

const getWorkoutLog = async (userId, logId) => {
	const log = await WorkoutLog.findOne({ _id: logId, userId }).populate('workoutPlanId').populate('exercises.exerciseId').exec();

	if (!log) {
		throw new AppError('Workout log not found', 404);
	}

	return log;
};

const updateWorkoutPlan = async (userId, adaptationData) => {
	const user = await buildUserProfile(userId);
	const activePlan = await WorkoutPlan.findOne({ userId, isActive: true }).populate('weeklySplit.exercises.exercise').exec();

	if (!activePlan) {
		throw new AppError('No active workout plan found', 404);
	}

	const response = await axios.post(`${AI_SERVICE_URL}/ai/generate-workout`,
		buildPlanPayload(user, { adaptationData, currentPlan: activePlan.toObject() })
	);

	const adaptedPlan = response.data?.data || response.data;

	activePlan.weeklySplit = adaptedPlan.weeklySplit || activePlan.weeklySplit;
	activePlan.adaptationHistory = activePlan.adaptationHistory || [];
	activePlan.adaptationHistory.push({
		date: new Date(),
		reason: adaptationData.reason,
		changes: adaptationData.changes,
	});

	await activePlan.save();

	return activePlan.populate('weeklySplit.exercises.exercise');
};

module.exports = {
	generateWorkoutPlan,
	getActivePlan,
	getTodaysWorkout,
	getLazyModeWorkout,
	logWorkout,
	getWorkoutHistory,
	getWorkoutLog,
	updateWorkoutPlan,
	analyzeForm: async (exerciseName, keypoints = [], exerciseId) => {
		const aiService = require('./ai.service');
		return aiService.analyzeForm(exerciseName, keypoints, exerciseId);
	},
};
