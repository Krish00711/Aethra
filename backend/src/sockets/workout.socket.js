const asyncHandler = require('../utils/asyncHandler');

const registerWorkoutHandlers = (socket, io) => {
	const userId = socket.userId;

	/**
	 * EVENT: workout:start
	 * CLIENT → SERVER: User starts a new workout session
	 * Payload: { workoutPlanId, exercises }
	 * Response: 'workout:started' with session data
	 */
	socket.on('workout:start', (payload, callback) => {
		try {
			const { workoutPlanId, exercises } = payload;

			if (!workoutPlanId || !exercises) {
				return callback({ success: false, error: 'Missing workoutPlanId or exercises' });
			}

			// Store workout session in socket data
		socket.data.workoutSession = {
			workoutPlanId,
			exercises,
			startTime: new Date(),
			completedSets: {},
			totalVolume: 0,
			performanceScores: {},
		};

		// Initialize set tracking for each exercise
		exercises.forEach((exerciseId) => {
			socket.data.workoutSession.completedSets[exerciseId] = [];
			socket.data.workoutSession.performanceScores[exerciseId] = [];
		});

		const sessionData = {
			success: true,
			sessionId: socket.id,
			message: 'Workout started',
			startTime: socket.data.workoutSession.startTime,
			totalExercises: exercises.length,
		};

		// Acknowledge to client
		callback(sessionData);

		// Broadcast to user's other sessions
		socket.emit('workout:started', sessionData);
		console.log(`[Workout] User ${userId} started workout session ${socket.id}`);
	} catch (err) {
		console.error('[Workout:start] Error:', err);
		callback({ success: false, error: err.message });
	}
	});

	/**
	 * EVENT: workout:set_complete
	 * CLIENT → SERVER: User completes a set
	 * Payload: { exerciseId, setNumber, reps, weight }
	 * Response: 'workout:set_confirmed' with updated stats
	 */
	socket.on('workout:set_complete', (payload, callback) => {
		try {
			const { exerciseId, setNumber, reps, weight } = payload;

			if (!socket.data.workoutSession) {
				return callback({ success: false, error: 'No active workout session' });
			}

			if (!exerciseId || setNumber === undefined || !reps || !weight) {
				return callback({ success: false, error: 'Missing set details' });
			}

			// Calculate volume: weight × reps
			const volume = weight * reps;

			// Store set data
			const setData = {
				setNumber,
				reps,
				weight,
				volume,
				timestamp: new Date(),
			};

			socket.data.workoutSession.completedSets[exerciseId].push(setData);
			socket.data.workoutSession.totalVolume += volume;

			const confirmedData = {
				success: true,
				exerciseId,
				setNumber,
				volume,
				totalVolume: socket.data.workoutSession.totalVolume,
				totalSets: socket.data.workoutSession.completedSets[exerciseId].length,
				message: 'Set completed and recorded',
			};

			// Acknowledge to client
			callback(confirmedData);

			// Emit confirmation
			socket.emit('workout:set_confirmed', confirmedData);
			console.log(`[Workout] User ${userId} - Exercise ${exerciseId} Set ${setNumber} recorded (volume: ${volume}kg)`);
		} catch (err) {
			console.error('[Workout:set_complete] Error:', err);
			callback({ success: false, error: err.message });
		}
	});

	/**
	 * EVENT: workout:timer_sync
	 * CLIENT → SERVER: Sync rest timer between client and server
	 * Payload: { exerciseId, remainingSeconds }
	 * Response: 'workout:timer_update' with server time
	 */
	socket.on('workout:timer_sync', (payload, callback) => {
		try {
			const { exerciseId, remainingSeconds } = payload;

			if (!exerciseId || remainingSeconds === undefined) {
				return callback({ success: false, error: 'Missing exerciseId or remainingSeconds' });
			}

			const timerUpdate = {
				success: true,
				exerciseId,
				remainingSeconds,
				serverTime: new Date(),
			};

			// Acknowledge timer sync
			callback(timerUpdate);

			// Emit timer update
			socket.emit('workout:timer_update', timerUpdate);
		} catch (err) {
			console.error('[Workout:timer_sync] Error:', err);
			callback({ success: false, error: err.message });
		}
	});

	/**
	 * EVENT: workout:form_result
	 * CLIENT → SERVER: Form feedback from computer vision
	 * Payload: { exerciseId, formScore (0-100), feedback }
	 * Response: 'workout:form_feedback' with AI suggestions
	 */
	socket.on('workout:form_result', (payload, callback) => {
		try {
			const { exerciseId, formScore, feedback } = payload;

			if (!exerciseId || formScore === undefined) {
				return callback({ success: false, error: 'Missing exerciseId or formScore' });
			}

			if (!socket.data.workoutSession) {
				return callback({ success: false, error: 'No active workout session' });
			}

			// Store form score
			socket.data.workoutSession.performanceScores[exerciseId].push({
				formScore,
				feedback,
				timestamp: new Date(),
			});

			// Generate AI suggestions based on form score
			let suggestions = [];

			if (formScore < 60) {
				suggestions.push('Form needs improvement. Focus on controlled movements.');
				suggestions.push('Keep your back straight and core engaged.');
			} else if (formScore < 80) {
				suggestions.push('Good form! Minor adjustments for optimal results.');
				suggestions.push('Try to increase your range of motion slightly.');
			} else {
				suggestions.push('Excellent form! You\'re executing perfectly.');
				suggestions.push('Consider increasing weight or volume next workout.');
			}

			const formFeedback = {
				success: true,
				exerciseId,
				formScore,
				originialFeedback: feedback,
				suggestions,
				averageFormScore:
					socket.data.workoutSession.performanceScores[exerciseId].reduce((sum, s) => sum + s.formScore, 0) /
					socket.data.workoutSession.performanceScores[exerciseId].length,
			};

			// Acknowledge to client
			callback(formFeedback);

			// Emit form feedback
			socket.emit('workout:form_feedback', formFeedback);
			console.log(`[Workout] User ${userId} - Form feedback for exercise ${exerciseId}: ${formScore}/100`);
		} catch (err) {
			console.error('[Workout:form_result] Error:', err);
			callback({ success: false, error: err.message });
		}
	});

	/**
	 * EVENT: workout:end
	 * CLIENT → SERVER: User finishes workout
	 * Payload: { sessionData (optional extra fields) }
	 * Response: 'workout:summary' with final performance metrics
	 */
	socket.on('workout:end', (payload, callback) => {
		try {
			if (!socket.data.workoutSession) {
				return callback({ success: false, error: 'No active workout session' });
			}

			const endTime = new Date();
			const session = socket.data.workoutSession;
			const durationMinutes = Math.round((endTime - session.startTime) / 1000 / 60);

			// Calculate performance metrics
			const totalSets = Object.values(session.completedSets).reduce((sum, sets) => sum + sets.length, 0);

			const averageFormScore =
				Object.values(session.performanceScores).length > 0
					? Object.values(session.performanceScores).reduce((sum, scores) => {
							const avg = scores.length > 0 ? scores.reduce((s, sc) => s + sc.formScore, 0) / scores.length : 0;
							return sum + avg;
					  }, 0) / Object.values(session.performanceScores).length
				: 0;

			const performanceScore = Math.round(averageFormScore);
			const completionPercentage = totalSets > 0 ? 100 : 0; // Simplified: user completed what they logged

			const summary = {
				success: true,
				sessionId: socket.id,
				durationMinutes,
				totalSets,
				totalVolume: session.totalVolume,
				performanceScore,
				completionPercentage,
				exerciseBreakdown: Object.keys(session.completedSets).map((exerciseId) => ({
					exerciseId,
					setsCompleted: session.completedSets[exerciseId].length,
					totalVolume: session.completedSets[exerciseId].reduce((sum, set) => sum + set.volume, 0),
					averageFormScore:
						session.performanceScores[exerciseId].length > 0
							? session.performanceScores[exerciseId].reduce((sum, s) => sum + s.formScore, 0) /
							  session.performanceScores[exerciseId].length
							: 0,
				})),
			};

			console.log(`[Workout] User ${userId} ended workout session. Duration: ${durationMinutes}m, Volume: ${session.totalVolume}kg, Performance: ${performanceScore}/100`);

			// Acknowledge to client
			callback(summary);

			// Emit summary
			socket.emit('workout:summary', summary);

			// Clean up session data
			delete socket.data.workoutSession;
		} catch (err) {
			console.error('[Workout:end] Error:', err);
			callback({ success: false, error: err.message });
		}
	});
};

module.exports = registerWorkoutHandlers;
