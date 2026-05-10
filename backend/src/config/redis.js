// Redis is optional — used for caching in production
// Set REDIS_URL in .env to enable; leave blank to skip
let redisClient = null;

const connectRedis = async () => {
	if (!process.env.REDIS_URL) {
		console.log('[Redis] REDIS_URL not set, running without cache');
		return;
	}

	try {
		const { createClient } = require('redis');
		redisClient = createClient({ url: process.env.REDIS_URL });

		redisClient.on('error', (err) => {
			console.error('[Redis] Client error:', err.message);
			redisClient = null;
		});

		await redisClient.connect();
		console.log('[Redis] Connected');
	} catch (error) {
		console.log('[Redis] Not available, skipping:', error.message);
		redisClient = null;
	}
};

const getRedisClient = () => redisClient;

module.exports = { connectRedis, getRedisClient };
