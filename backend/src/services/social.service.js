const User = require('../models/User.model');
const SocialMatch = require('../models/SocialMatch.model');
const AppError = require('../utils/AppError');

const experienceRank = {
	beginner: 1,
	intermediate: 2,
	advanced: 3,
};

const sanitizeUser = (user) => {
	const plainUser = user.toObject ? user.toObject() : user;
	delete plainUser.password;
	delete plainUser.refreshToken;
	return plainUser;
};

const calculateMatchScore = (user, candidate) => {
	let score = 0;
	const reasons = [];

	if (user.fitnessGoal && candidate.fitnessGoal === user.fitnessGoal) {
		score += 40;
		reasons.push('same_goal');
	}

	const userExperience = experienceRank[user.experienceLevel] || 0;
	const candidateExperience = experienceRank[candidate.experienceLevel] || 0;
	if (Math.abs(userExperience - candidateExperience) <= 1) {
		score += 30;
		reasons.push('similar_level');
	}

	if (user.weight && candidate.weight && Math.abs(user.weight - candidate.weight) <= 10) {
		score += 30;
		reasons.push('similar_weight_range');
	}

	return { matchScore: Math.min(100, score), reasons };
};

const findMatches = async (userId) => {
	const currentUser = await User.findById(userId).select('-password -refreshToken').exec();
	if (!currentUser) {
		throw new AppError('User no longer exists', 404);
	}

	const candidates = await User.find({
		_id: { $ne: userId },
		isOnboardingComplete: true,
		fitnessGoal: currentUser.fitnessGoal,
	})
		.select('-password -refreshToken')
		.exec();

	const scoredMatches = candidates
		.map((candidate) => ({ candidate, ...calculateMatchScore(currentUser, candidate) }))
		.filter((item) => item.matchScore > 0)
		.sort((a, b) => b.matchScore - a.matchScore)
		.slice(0, 10);

	const results = [];

	for (const item of scoredMatches) {
		const match = await SocialMatch.findOneAndUpdate(
			{ userId, matchedUserId: item.candidate._id },
			{
				userId,
				matchedUserId: item.candidate._id,
				matchScore: item.matchScore,
				matchReasons: item.reasons,
			},
			{ new: true, upsert: true }
		);

		results.push({
			...match.toObject(),
			matchedUser: sanitizeUser(item.candidate),
		});
	}

	return results;
};

const respondToMatch = async (userId, matchId, status) => {
	if (!['accepted', 'declined'].includes(status)) {
		throw new AppError('Invalid match status', 400);
	}

	const match = await SocialMatch.findOneAndUpdate(
		{ _id: matchId, userId },
		{ status, lastInteraction: new Date() },
		{ new: true }
	).populate('matchedUserId').exec();

	if (!match) {
		throw new AppError('Match not found', 404);
	}

	return match;
};

const getMyMatches = async (userId) => {
	return SocialMatch.find({ userId, status: 'accepted' })
		.populate('matchedUserId')
		.sort({ lastInteraction: -1, createdAt: -1 })
		.exec();
};

module.exports = {
	findMatches,
	respondToMatch,
	getMyMatches,
};
