const cron = require('node-cron');
const User = require('../models/User.model');
const Notification = require('../models/Notification.model');
const WorkoutLog = require('../models/WorkoutLog.model');
const DietLog = require('../models/DietLog.model');
const { sendPushNotification } = require('../utils/firebase');

/**
 * JOB 1: Daily Workout Reminder
 * Schedule: Every minute — checks users whose notificationTime matches HH:MM now
 * Logic: If user hasn't logged a workout today → create DB notification + send FCM push
 */
const startWorkoutReminder = () => {
	const task = cron.schedule('* * * * *', async () => {
		try {
			const now = new Date();
			const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

			const users = await User.find({
				notificationsEnabled: true,
				notificationTime: currentTime,
				isActive: true,
			}).select('_id name notificationTime fcmToken');

			if (!users.length) return;

			const startOfDay = new Date();
			startOfDay.setHours(0, 0, 0, 0);
			const endOfDay = new Date();
			endOfDay.setHours(23, 59, 59, 999);

			for (const user of users) {
				try {
					const workoutLogToday = await WorkoutLog.findOne({
						userId: user._id,
						date: { $gte: startOfDay, $lte: endOfDay },
					});

					if (!workoutLogToday) {
						const title = 'Time to Workout! 💪';
						const body = "Your scheduled workout time is here. Let's get moving!";
						const data = { scheduledTime: currentTime, type: 'workout_reminder' };

						await Notification.create({
							userId: user._id,
							title,
							body,
							type: 'workout_reminder',
							data,
						});

						await sendPushNotification(user.fcmToken, title, body, data);

						console.log(`[Cron] Workout reminder → ${user.name} at ${currentTime}`);
					}
				} catch (err) {
					console.error(`[Cron] Workout reminder error for ${user._id}:`, err.message);
				}
			}
		} catch (err) {
			console.error('[Cron] Workout reminder job error:', err.message);
		}
	});

	task.stop();
	task.start();
	console.log('[Jobs] Workout reminder job initialized (every minute)');
	return task;
};

/**
 * JOB 2: Water Intake Reminder
 * Schedule: Every 2 hours
 * Logic: If user's water intake is below 50% of 2500ml target → send reminder
 */
const startWaterReminder = () => {
	const task = cron.schedule('0 */2 * * *', async () => {
		try {
			const startOfDay = new Date();
			startOfDay.setHours(0, 0, 0, 0);
			const endOfDay = new Date();
			endOfDay.setHours(23, 59, 59, 999);

			const users = await User.find({
				notificationsEnabled: true,
				isActive: true,
			}).select('_id name fcmToken');

			if (!users.length) return;

			const waterTarget = 2500;
			const waterThreshold = waterTarget * 0.5;

			for (const user of users) {
				try {
					const dietLog = await DietLog.findOne({
						userId: user._id,
						date: { $gte: startOfDay, $lte: endOfDay },
					});

					const waterIntake = dietLog?.waterIntakeMl || 0;

					if (waterIntake < waterThreshold) {
						const percentageIntake = Math.round((waterIntake / waterTarget) * 100);
						const title = 'Stay Hydrated! 💧';
						const body = `You've only had ${percentageIntake}% of your daily water target. Keep hydrating!`;
						const data = {
							currentIntake: waterIntake,
							target: waterTarget,
							percentage: percentageIntake,
							type: 'water_reminder',
						};

						await Notification.create({
							userId: user._id,
							title,
							body,
							type: 'water_reminder',
							data,
						});

						await sendPushNotification(user.fcmToken, title, body, data);

						console.log(`[Cron] Water reminder → ${user.name}: ${percentageIntake}% of target`);
					}
				} catch (err) {
					console.error(`[Cron] Water reminder error for ${user._id}:`, err.message);
				}
			}
		} catch (err) {
			console.error('[Cron] Water reminder job error:', err.message);
		}
	});

	task.stop();
	task.start();
	console.log('[Jobs] Water reminder job initialized (every 2 hours)');
	return task;
};

/**
 * JOB 3: Streak Protection Alert
 * Schedule: 9:00 PM IST daily (15:30 UTC)
 * Logic: Users with streak > 3 who haven't worked out today → "Don't break your streak!"
 */
const startStreakProtectionAlert = () => {
	const task = cron.schedule('30 15 * * *', async () => {
		try {
			const startOfDay = new Date();
			startOfDay.setHours(0, 0, 0, 0);
			const endOfDay = new Date();
			endOfDay.setHours(23, 59, 59, 999);

			const users = await User.find({
				currentStreak: { $gt: 3 },
				isActive: true,
			}).select('_id name currentStreak fcmToken');

			if (!users.length) return;

			for (const user of users) {
				try {
					const workoutLogToday = await WorkoutLog.findOne({
						userId: user._id,
						date: { $gte: startOfDay, $lte: endOfDay },
					});

					if (!workoutLogToday) {
						const title = `Don't Break Your ${user.currentStreak}-Day Streak! 🔥`;
						const body = `You're ${user.currentStreak} days into a great streak. Complete today's workout to keep it alive!`;
						const data = { streakCount: user.currentStreak, type: 'streak_alert' };

						await Notification.create({
							userId: user._id,
							title,
							body,
							type: 'streak_alert',
							data,
						});

						await sendPushNotification(user.fcmToken, title, body, data);

						console.log(`[Cron] Streak alert → ${user.name}: ${user.currentStreak} days`);
					}
				} catch (err) {
					console.error(`[Cron] Streak alert error for ${user._id}:`, err.message);
				}
			}
		} catch (err) {
			console.error('[Cron] Streak protection job error:', err.message);
		}
	});

	task.stop();
	task.start();
	console.log('[Jobs] Streak protection job initialized (9:00 PM IST daily)');
	return task;
};

const startNotificationJobs = () => {
	startWorkoutReminder();
	startWaterReminder();
	startStreakProtectionAlert();
};

module.exports = startNotificationJobs;
