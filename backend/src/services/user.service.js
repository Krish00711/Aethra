const User = require('../models/User.model');
const AppError = require('../utils/AppError');

const WorkoutLog = require('../models/WorkoutLog.model');

const editableProfileFields = [
	'name',
	'phone',
	'avatar',
	'avatarPublicId',
	'height',
	'weight',
	'targetWeight',
	'fitnessGoal',
	'experienceLevel',
	'workoutMode',
	'availableEquipment',
	'weeklyWorkoutDays',
	'sessionDuration',
	'fcmToken',
	'notificationsEnabled',
	'notificationTime',
];

const getUserById = async (userId, selectPassword = false) => {
	const query = User.findById(userId);

	if (selectPassword) {
		query.select('+password +refreshToken');
	} else {
		query.select('-password -refreshToken');
	}

	const user = await query.exec();

	if (!user) {
		throw new AppError('User no longer exists', 404);
	}

	return user;
};

const getUserProfile = async (userId) => {
	const user = await getUserById(userId);
	return user;
};

const updateProfile = async (userId, updateData) => {
	const user = await getUserById(userId, true);

	editableProfileFields.forEach((field) => {
		if (updateData[field] !== undefined) {
			user[field] = updateData[field];
		}
	});

	await user.save();

	return user.toJSON();
};

const completeOnboarding = async (userId, onboardingData) => {
	const user = await getUserById(userId, true);

	const onboardingFields = [
		'gender',
		'dateOfBirth',
		'height',
		'weight',
		'targetWeight',
		'fitnessGoal',
		'experienceLevel',
		'workoutMode',
		'availableEquipment',
		'weeklyWorkoutDays',
		'sessionDuration',
		'dietType',
		'region',
		'dailyFoodBudget',
		'injuries',
		'healthConditions',
		'notificationTime',
	];

	onboardingFields.forEach((field) => {
		if (onboardingData[field] !== undefined) {
			user[field] = onboardingData[field];
		}
	});

	user.isOnboardingComplete = true;
	await user.save();

	return user.toJSON();
};

const updateInjuries = async (userId, injuries) => {
	const user = await getUserById(userId, true);
	user.injuries = injuries;
	await user.save();
	return user.injuries;
};

const updateDietPreferences = async (userId, dietData) => {
	const user = await getUserById(userId, true);

	const dietFields = ['dietType', 'region', 'dailyFoodBudget', 'allergies', 'dislikedFoods'];

	dietFields.forEach((field) => {
		if (dietData[field] !== undefined) {
			user[field] = dietData[field];
		}
	});

	await user.save();

	return {
		dietType: user.dietType,
		region: user.region,
		dailyFoodBudget: user.dailyFoodBudget,
		allergies: user.allergies,
		dislikedFoods: user.dislikedFoods,
	};
};

const deleteAccount = async (userId) => {
	const user = await getUserById(userId, true);
	user.isActive = false;
	user.refreshToken = null;
	await user.save();

	return {
		message: 'Account deactivated successfully',
	};
};

const getUserStats = async (userId) => {
	const [user, totalWorkouts] = await Promise.all([
		getUserById(userId),
		WorkoutLog.countDocuments({ userId }),
	]);

	return {
		totalWorkouts,
		currentStreak: user.currentStreak || 0,
		longestStreak: user.longestStreak || 0,
		points: user.points || 0,
		badges: user.badges || [],
	};
};

module.exports = {
	getUserProfile,
	updateProfile,
	completeOnboarding,
	updateInjuries,
	updateDietPreferences,
	deleteAccount,
	getUserStats,
};
