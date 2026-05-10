const cron = require('node-cron');
const User = require('../models/User.model');
const Notification = require('../models/Notification.model');
const reviewService = require('../services/review.service');

/**
 * Weekly Review Job
 * Schedule: Every Sunday at 8:00 PM IST (14:30 UTC)
 * Cron: '30 14 * * 0'
 *
 * Logic:
 * - Find all users where isOnboardingComplete: true
 * - For each user, generate weekly review via reviewService
 * - Create notification: "Your weekly review is ready!"
 * - Add 50 points to user for completing a week
 * - Use Promise.allSettled() to process all without blocking on individual failures
 */
const startWeeklyReviewJob = () => {
	const task = cron.schedule('30 14 * * 0', async () => {
		console.log('[Cron] Starting weekly review job at', new Date().toISOString());

		try {
			// Find all onboarded users
			const users = await User.find({ isOnboardingComplete: true, isActive: true }).select('_id name');

			if (users.length === 0) {
				console.log('[Cron] No onboarded users found for weekly review');
				return;
			}

			console.log(`[Cron] Processing ${users.length} users for weekly review`);

			// Process all users in parallel, don't fail on individual errors
			const results = await Promise.allSettled(
				users.map(async (user) => {
					const userId = user._id;

					try {
						// Generate weekly review
						const review = await reviewService.generateWeeklyReview(userId);

						// Create notification
						const notification = new Notification({
							userId,
							title: 'Weekly Review Ready',
							body: 'Your weekly fitness review is ready! Check your insights and progress.',
							type: 'weekly_review',
							data: {
								reviewId: review._id,
								overallScore: review.overallScore,
							},
						});
						await notification.save();

						// Award 50 points for completing a week
						await User.findByIdAndUpdate(userId, { $inc: { points: 50 } });

						console.log(`[Cron] ✓ User ${user.name} (${userId}): Review generated, notification sent, +50 points`);

						return { userId, success: true };
					} catch (error) {
						console.error(`[Cron] ✗ User ${user.name} (${userId}): ${error.message}`);
						return { userId, success: false, error: error.message };
					}
				})
			);

			// Log summary
			const successful = results.filter((r) => r.status === 'fulfilled' && r.value.success).length;
			const failed = results.length - successful;

			console.log(`[Cron] Weekly review job completed: ${successful} successful, ${failed} failed`);
		} catch (error) {
			console.error('[Cron] Weekly review job error:', error.message);
		}
	});

	// Option: Set to not run immediately on start
	task.stop();
	task.start();
	console.log('[Jobs] Weekly review job initialized (every Sunday 8 PM IST)');

	return task;
};

module.exports = startWeeklyReviewJob;
