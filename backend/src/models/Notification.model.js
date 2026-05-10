const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		title: {
			type: String,
			required: true,
			trim: true,
		},
		body: {
			type: String,
			required: true,
			trim: true,
		},
		type: {
			type: String,
			enum: ['workout_reminder', 'diet_reminder', 'water_reminder', 'streak_alert', 'weekly_review', 'achievement', 'social', 'system'],
		},
		isRead: {
			type: Boolean,
			default: false,
		},
		isSent: {
			type: Boolean,
			default: false,
		},
		scheduledFor: {
			type: Date,
		},
		sentAt: {
			type: Date,
		},
		data: {
			type: mongoose.Schema.Types.Mixed,
			default: {},
		},
	},
	{
		timestamps: true,
	}
);

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
