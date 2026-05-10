const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
	{
		role: {
			type: String,
			enum: ['user', 'assistant'],
			required: true,
		},
		content: {
			type: String,
			required: true,
			trim: true,
		},
		timestamp: {
			type: Date,
			default: Date.now,
		},
		tokensUsed: {
			type: Number,
			min: 0,
		},
	},
	{ _id: false }
);

const chatSessionSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		sessionTitle: {
			type: String,
			default: 'New Chat',
			trim: true,
		},
		messages: [messageSchema],
		totalMessages: {
			type: Number,
			default: 0,
			min: 0,
		},
		isActive: {
			type: Boolean,
			default: true,
		},
		context: {
			type: String,
			trim: true,
		},
	},
	{
		timestamps: true,
	}
);

chatSessionSchema.index({ userId: 1 });

const ChatSession = mongoose.model('ChatSession', chatSessionSchema);

module.exports = ChatSession;
