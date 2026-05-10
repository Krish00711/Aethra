const axios = require('axios');
const { AI_SERVICE_URL } = require('../config/env');

const aiAPI = axios.create({
	baseURL: AI_SERVICE_URL || 'http://localhost:8000',
	timeout: 30000,
	headers: { 'Content-Type': 'application/json' },
});

/**
 * Retry wrapper with exponential backoff.
 * Retries on network errors and 5xx responses (not 4xx — those are client errors).
 */
const withRetry = async (fn, retries = 2, delayMs = 500) => {
	let lastError;
	for (let attempt = 0; attempt <= retries; attempt++) {
		try {
			return await fn();
		} catch (err) {
			lastError = err;
			const status = err.response?.status;
			// Don't retry on 4xx — those are bad requests, retrying won't help
			if (status && status >= 400 && status < 500) throw err;
			if (attempt < retries) {
				await new Promise((resolve) => setTimeout(resolve, delayMs * Math.pow(2, attempt)));
			}
		}
	}
	throw lastError;
};

// Response interceptor — normalise AI service errors into readable messages
aiAPI.interceptors.response.use(
	(response) => response,
	(error) => {
		const detail = error.response?.data?.detail || error.response?.data?.message;
		const msg = detail || error.message || 'AI service unavailable';
		console.error('[AI Service] Error:', msg);
		const wrapped = new Error(msg);
		wrapped.status = error.response?.status || 503;
		throw wrapped;
	}
);

const aiService = {
	generateWorkout: async (userProfile) => {
		const res = await withRetry(() => aiAPI.post('/ai/generate-workout', userProfile));
		return res.data;
	},

	adaptWorkout: async (currentPlan, reason, recentLogs) => {
		const res = await withRetry(() =>
			aiAPI.post('/ai/adapt-workout', { currentPlan, reason, recentLogs })
		);
		return res.data;
	},

	getLazyWorkout: async (userProfile) => {
		const res = await withRetry(() => aiAPI.post('/ai/lazy-workout', userProfile));
		return res.data;
	},

	generateDiet: async (userProfile) => {
		const res = await withRetry(() => aiAPI.post('/ai/generate-diet', userProfile));
		return res.data;
	},

	analyzeForm: async (exerciseName, keypoints, exerciseId) => {
		const res = await withRetry(() =>
			aiAPI.post('/ai/analyze-form', { exerciseName, keypoints, exerciseId })
		);
		return res.data;
	},

	predictProgress: async (predictionData) => {
		const res = await withRetry(() => aiAPI.post('/ai/predict-progress', predictionData));
		return res.data;
	},

	generateWeeklyReview: async (stats, userContext) => {
		const res = await withRetry(() =>
			aiAPI.post('/ai/weekly-review', { stats, userContext })
		);
		return res.data;
	},

	chat: async (message, conversationHistory, userContext) => {
		// Chat doesn't retry — duplicate messages would be confusing
		const res = await aiAPI.post('/ai/chat', { message, conversationHistory, userContext });
		return res.data;
	},
};

module.exports = aiService;
