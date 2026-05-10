const axios = require('axios');
const ChatSession = require('../models/ChatSession.model');
const User = require('../models/User.model');
const AppError = require('../utils/AppError');
const { GROQ_API_KEY } = require('../config/env');

const buildContextString = (user) => {
	const currentWeek = user.currentWeek || 1;
	return [
		`Goal: ${user.fitnessGoal || 'general_fitness'}`,
		`Level: ${user.experienceLevel || 'beginner'}`,
		`Diet: ${user.dietType || 'veg'}`,
		`Injuries: ${(user.injuries || []).map((injury) => injury.bodyPart).filter(Boolean).join(', ') || 'none'}`,
		`Current week: ${currentWeek}`,
	].join(' | ');
};

const startSession = async (userId) => {
	const user = await User.findById(userId).select('-password -refreshToken').lean().exec();

	if (!user) {
		throw new AppError('User no longer exists', 404);
	}

	const session = await ChatSession.create({
		userId,
		sessionTitle: 'New Chat',
		messages: [],
		totalMessages: 0,
		isActive: true,
		context: buildContextString(user),
	});

	return session;
};

const sendMessage = async (userId, sessionId, message) => {
	const session = await ChatSession.findOne({ _id: sessionId, userId }).exec();
	if (!session) {
		throw new AppError('Chat session not found', 404);
	}

	const user = await User.findById(userId).select('-password -refreshToken').lean().exec();
	if (!user) {
		throw new AppError('User no longer exists', 404);
	}

	const messages = [
		{
			role: 'system',
			content: `You are Aethra AI, a personal fitness trainer for Indian users. You specialize in Indian diet (dal, roti, rice, idli, dosa), budget-friendly fitness, home/gym workouts, yoga, and zumba. Give practical, India-specific advice. Keep responses under 200 words. User context: ${session.context}`,
		},
		...(session.messages || []).slice(-10).map((item) => ({ role: item.role, content: item.content })),
		{ role: 'user', content: message },
	];

	let aiResponse = 'I could not generate a response right now.';

	if (GROQ_API_KEY) {
		try {
			const response = await axios.post(
				'https://api.groq.com/openai/v1/chat/completions',
				{
					model: 'llama-3.3-70b-versatile',
					messages,
					temperature: 0.7,
					max_tokens: 400,
				},
				{
					headers: {
						Authorization: `Bearer ${GROQ_API_KEY}`,
						'Content-Type': 'application/json',
					},
					timeout: 30000,
				}
			);

			aiResponse = response.data?.choices?.[0]?.message?.content || aiResponse;
		} catch (error) {
			console.error('[Chat] Groq API error:', error.response?.data || error.message);
			aiResponse = 'I\'m having trouble connecting to the AI right now. Please try again in a moment.';
		}
	} else {
		console.warn('[Chat] GROQ_API_KEY not set — chat will not work');
		aiResponse = 'AI chat is not configured. Please set GROQ_API_KEY in the backend .env file.';
	}

	session.messages.push(
		{ role: 'user', content: message, timestamp: new Date(), tokensUsed: 0 },
		{ role: 'assistant', content: aiResponse, timestamp: new Date(), tokensUsed: 0 }
	);
	session.totalMessages = session.messages.length;
	await session.save();

	return { response: aiResponse, session };
};

const getSessions = async (userId) => {
	return ChatSession.find({ userId }).sort({ updatedAt: -1 }).exec();
};

const getSession = async (userId, sessionId) => {
	const session = await ChatSession.findOne({ _id: sessionId, userId }).exec();
	if (!session) {
		throw new AppError('Chat session not found', 404);
	}

	return session;
};

module.exports = {
	startSession,
	sendMessage,
	getSessions,
	getSession,
};
