const mongoose = require('mongoose');

const sharedChallengeSchema = new mongoose.Schema(
	{
		challengeName: {
			type: String,
			trim: true,
		},
		startDate: {
			type: Date,
		},
		endDate: {
			type: Date,
		},
		status: {
			type: String,
			enum: ['active', 'completed', 'abandoned'],
		},
		winner: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
		},
	},
	{ _id: false }
);

const socialMatchSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		matchedUserId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		matchScore: {
			type: Number,
			min: 0,
			max: 100,
		},
		matchReasons: [String],
		status: {
			type: String,
			enum: ['pending', 'accepted', 'declined', 'blocked'],
			default: 'pending',
		},
		sharedChallenges: [sharedChallengeSchema],
		lastInteraction: {
			type: Date,
		},
	},
	{
		timestamps: true,
	}
);

const SocialMatch = mongoose.model('SocialMatch', socialMatchSchema);

module.exports = SocialMatch;
