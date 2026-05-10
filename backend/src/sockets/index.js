const { Server } = require('socket.io');
const { CLIENT_URL } = require('../config/env');
const { verifyAccessToken } = require('../utils/tokenUtils');
const User = require('../models/User.model');
const registerWorkoutHandlers = require('./workout.socket');

const initializeSockets = (server) => {
	const io = new Server(server, {
		cors: {
			origin: CLIENT_URL,
			credentials: true,
		},
	});

	// JWT Authentication Middleware
	io.use((socket, next) => {
		try {
			const token = socket.handshake.auth.token;

			if (!token) {
				return next(new Error('Authentication error: No token provided'));
			}

			const decoded = verifyAccessToken(token);
			socket.userId = decoded.userId;
			next();
		} catch (err) {
			console.error('Socket auth failed:', err.message);
			next(new Error('Authentication error: Invalid token'));
		}
	});

	io.on('connection', (socket) => {
		const userId = socket.userId;

		// Join user's personal room
		socket.join(userId);
		console.log(`[Socket.IO] User connected: ${userId} (socketId: ${socket.id})`);

		// Store online status
		socket.data.userId = userId;
		socket.data.connectedAt = new Date();

		// Register event handlers
		registerWorkoutHandlers(socket, io);

		socket.on('disconnect', () => {
			console.log(`[Socket.IO] User disconnected: ${userId} (socketId: ${socket.id})`);
			// Cleanup can be added here if needed (e.g., update user last_seen)
		});

		// Error handler
		socket.on('error', (err) => {
			console.error(`[Socket.IO] Error for user ${userId}:`, err);
		});
	});

	return io;
};

module.exports = initializeSockets;
