const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const http = require('http');

const { connectDB } = require('./src/config/db');
const { PORT, NODE_ENV, CLIENT_URL } = require('./src/config/env');

const authRoutes = require('./src/routes/auth.routes');
const userRoutes = require('./src/routes/user.routes');
const workoutRoutes = require('./src/routes/workout.routes');
const dietRoutes = require('./src/routes/diet.routes');
const progressRoutes = require('./src/routes/progress.routes');
const habitsRoutes = require('./src/routes/habits.routes');
const socialRoutes = require('./src/routes/social.routes');
const chatRoutes = require('./src/routes/chat.routes');
const reviewRoutes = require('./src/routes/review.routes');

const errorMiddleware = require('./src/middlewares/error.middleware');
const { globalLimiter } = require('./src/middlewares/rateLimiter');
const ApiResponse = require('./src/utils/apiResponse');
const initializeSockets = require('./src/sockets');
const startWeeklyReviewJob = require('./src/jobs/weeklyReview.job');
const startNotificationJobs = require('./src/jobs/notification.job');

const app = express();
const server = http.createServer(app);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(
	cors({
		origin: CLIENT_URL,
		credentials: true,
	})
);

if (NODE_ENV === 'development') {
	app.use(morgan('dev'));
}

app.use(cookieParser());
app.use(globalLimiter);

app.get('/health', (req, res) => {
	return res.status(200).json({
		status: 'ok',
		env: NODE_ENV,
		timestamp: new Date().toISOString(),
	});
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/workouts', workoutRoutes);
app.use('/api/v1/diet', dietRoutes);
app.use('/api/v1/progress', progressRoutes);
app.use('/api/v1/habits', habitsRoutes);
app.use('/api/v1/social', socialRoutes);
app.use('/api/v1/chat', chatRoutes);
app.use('/api/v1/review', reviewRoutes);

app.use((req, res) => {
	return ApiResponse.error(res, 'Route not found', 404);
});

app.use(errorMiddleware);

initializeSockets(server);

const startServer = async () => {
	await connectDB();

	// Initialize scheduled jobs after DB connection
	console.log('[Server] Initializing scheduled jobs...');
	startWeeklyReviewJob();
	startNotificationJobs();

	server.listen(PORT, () => {
		console.log(`Aethra backend running on port ${PORT}`);
	});
};

startServer();

module.exports = app;
