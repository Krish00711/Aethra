const Habit = require('../models/Habit.model');

const getTodayRange = () => {
	const start = new Date();
	start.setHours(0, 0, 0, 0);
	const end = new Date(start);
	end.setDate(end.getDate() + 1);
	return { start, end };
};

const getOrCreateTodayHabit = async (userId) => {
	const { start, end } = getTodayRange();
	let habit = await Habit.findOne({ userId, date: { $gte: start, $lt: end } }).exec();

	if (!habit) {
		habit = await Habit.create({ userId, date: new Date() });
	}

	return habit;
};

const calculateCompletionPercentages = (habit) => {
	const sleepPercent = habit.sleep?.hoursSlept ? Math.min(100, Math.round((habit.sleep.hoursSlept / 7) * 100)) : 0;
	const waterTarget = habit.water?.targetMl || 2500;
	const waterPercent = waterTarget ? Math.min(100, Math.round(((habit.water?.consumedMl || 0) / waterTarget) * 100)) : 0;
	const stepsTarget = habit.steps?.target || 8000;
	const stepsPercent = stepsTarget ? Math.min(100, Math.round(((habit.steps?.achieved || 0) / stepsTarget) * 100)) : 0;

	return {
		sleepPercent,
		waterPercent,
		stepsPercent,
		overallPercent: Math.round((sleepPercent + waterPercent + stepsPercent) / 3),
	};
};

const getTodaysHabits = async (userId) => {
	const habit = await getOrCreateTodayHabit(userId);
	return {
		habit,
		completion: calculateCompletionPercentages(habit),
	};
};

const getYesterdayHabit = async (userId) => {
	const { start } = getTodayRange();
	const yesterdayStart = new Date(start);
	yesterdayStart.setDate(yesterdayStart.getDate() - 1);
	const yesterdayEnd = new Date(start);

	return Habit.findOne({ userId, date: { $gte: yesterdayStart, $lt: yesterdayEnd } }).exec();
};

const updateHabit = async (userId, habitData) => {
	const habit = await getOrCreateTodayHabit(userId);

	['sleep', 'water', 'steps', 'screenTime', 'stressLevel', 'notes'].forEach((field) => {
		if (habitData[field] !== undefined) {
			habit[field] = habitData[field];
		}
	});

	// Mood: normalize — frontend may send string key ('neutral') or object ({value:'😐'})
	if (habitData.mood !== undefined) {
		const rawMood = habitData.mood;
		if (rawMood && typeof rawMood === 'object' && rawMood.value) {
			// sent as {value: '😐'} — map emoji back to key
			const emojiToKey = { '😞': 'very_bad', '😕': 'bad', '😐': 'neutral', '🙂': 'good', '😄': 'very_good' };
			habit.mood = emojiToKey[rawMood.value] || 'neutral';
		} else if (typeof rawMood === 'string') {
			// sent as key string — use directly, map 'great' → 'very_good' if needed
			const keyMap = { very_bad: 'very_bad', bad: 'bad', neutral: 'neutral', good: 'good', great: 'very_good', very_good: 'very_good' };
			habit.mood = keyMap[rawMood] || rawMood;
		}
	}

	const yesterdayHabit = await getYesterdayHabit(userId);
	habit.habitStreaks = habit.habitStreaks || {};

	const waterHit = (habit.water?.consumedMl || 0) >= (habit.water?.targetMl || 2500);
	const sleepHit = (habit.sleep?.hoursSlept || 0) >= 7;
	const stepsHit = (habit.steps?.achieved || 0) >= (habit.steps?.target || 8000);

	habit.habitStreaks.waterStreak = waterHit ? ((yesterdayHabit?.habitStreaks?.waterStreak || 0) + 1) : 0;
	habit.habitStreaks.sleepStreak = sleepHit ? ((yesterdayHabit?.habitStreaks?.sleepStreak || 0) + 1) : 0;
	habit.habitStreaks.stepsStreak = stepsHit ? ((yesterdayHabit?.habitStreaks?.stepsStreak || 0) + 1) : 0;

	await habit.save();

	return {
		habit,
		completion: calculateCompletionPercentages(habit),
	};
};

const getHabitHistory = async (userId, days = 7) => {
	const daysCount = Math.max(parseInt(days, 10) || 7, 1);
	const start = new Date();
	start.setDate(start.getDate() - daysCount + 1);
	start.setHours(0, 0, 0, 0);

	return Habit.find({ userId, date: { $gte: start } }).sort({ date: -1 }).lean().exec();
};

module.exports = {
	getTodaysHabits,
	updateHabit,
	getHabitHistory,
};
