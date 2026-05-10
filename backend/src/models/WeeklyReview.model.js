const mongoose = require('mongoose');

const weeklyReviewSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		weekStartDate: {
			type: Date,
			required: true,
		},
		weekEndDate: {
			type: Date,
			required: true,
		},
		weekNumber: {
			type: Number,
			min: 1,
			max: 52,
		},
		year: {
			type: Number,
		},
		workoutStats: {
			planned: {
				type: Number,
				min: 0,
			},
			completed: {
				type: Number,
				min: 0,
			},
			skipped: {
				type: Number,
				min: 0,
			},
			completionRate: {
				type: Number,
				min: 0,
				max: 100,
			},
			totalMinutes: {
				type: Number,
				min: 0,
			},
			totalCaloriesBurned: {
				type: Number,
				min: 0,
			},
			averagePerformanceScore: {
				type: Number,
				min: 0,
				max: 100,
			},
		},
		dietStats: {
			averageDailyCalories: {
				type: Number,
				min: 0,
			},
			averageProtein: {
				type: Number,
				min: 0,
			},
			calorieTargetHitDays: {
				type: Number,
				min: 0,
			},
			proteinTargetHitDays: {
				type: Number,
				min: 0,
			},
		},
		habitStats: {
			averageSleep: {
				type: Number,
				min: 0,
			},
			averageWaterMl: {
				type: Number,
				min: 0,
			},
			averageSteps: {
				type: Number,
				min: 0,
			},
			bestHabit: {
				type: String,
				trim: true,
			},
			worstHabit: {
				type: String,
				trim: true,
			},
		},
		weightChange: {
			type: Number,
		},
		startWeight: {
			type: Number,
			min: 0,
		},
		endWeight: {
			type: Number,
			min: 0,
		},
		aiSummary: {
			type: String,
			trim: true,
		},
		topAchievements: [String],
		areasToImprove: [String],
		nextWeekRecommendations: [String],
		motivationalMessage: {
			type: String,
			trim: true,
		},
		overallScore: {
			type: Number,
			min: 0,
			max: 100,
		},
	},
	{
		timestamps: true,
	}
);

weeklyReviewSchema.index({ userId: 1, weekStartDate: -1 });

const WeeklyReview = mongoose.model('WeeklyReview', weeklyReviewSchema);

module.exports = WeeklyReview;
