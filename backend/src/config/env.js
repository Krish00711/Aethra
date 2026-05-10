const dotenv = require('dotenv');

dotenv.config();

const requiredVariables = ['PORT', 'MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
const missingVariables = requiredVariables.filter((variable) => !process.env[variable]);

if (missingVariables.length > 0) {
	throw new Error(`Missing required environment variables: ${missingVariables.join(', ')}`);
}

const {
	PORT,
	NODE_ENV,
	MONGODB_URI,
	JWT_ACCESS_SECRET,
	JWT_REFRESH_SECRET,
	JWT_ACCESS_EXPIRES,
	JWT_REFRESH_EXPIRES,
	REDIS_URL,
	CLOUDINARY_CLOUD_NAME,
	CLOUDINARY_API_KEY,
	CLOUDINARY_API_SECRET,
	FIREBASE_PROJECT_ID,
	FIREBASE_PRIVATE_KEY,
	FIREBASE_CLIENT_EMAIL,
	GROQ_API_KEY,
	AI_SERVICE_URL,
	CLIENT_URL,
} = process.env;

module.exports = {
	PORT,
	NODE_ENV,
	MONGODB_URI,
	JWT_ACCESS_SECRET,
	JWT_REFRESH_SECRET,
	JWT_ACCESS_EXPIRES,
	JWT_REFRESH_EXPIRES,
	REDIS_URL,
	CLOUDINARY_CLOUD_NAME,
	CLOUDINARY_API_KEY,
	CLOUDINARY_API_SECRET,
	FIREBASE_PROJECT_ID,
	FIREBASE_PRIVATE_KEY,
	FIREBASE_CLIENT_EMAIL,
	GROQ_API_KEY,
	AI_SERVICE_URL,
	CLIENT_URL,
};
