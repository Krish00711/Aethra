const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const injurySchema = new mongoose.Schema(
	{
		bodyPart: {
			type: String,
			trim: true,
		},
		severity: {
			type: String,
			enum: ['mild', 'moderate', 'severe'],
		},
		description: {
			type: String,
			trim: true,
		},
	},
	{ _id: false }
);

const userSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: true,
			trim: true,
		},
		email: {
			type: String,
			required: true,
			unique: true,
			lowercase: true,
			trim: true,
		},
		password: {
			type: String,
			required: true,
			minlength: 6,
			select: false,
		},
		phone: {
			type: String,
			trim: true,
		},
		avatar: {
			type: String,
			trim: true,
		},
		avatarPublicId: {
			type: String,
			trim: true,
			select: false,
		},
		gender: {
			type: String,
			enum: ['male', 'female', 'other'],
		},
		dateOfBirth: {
			type: Date,
		},
		height: {
			type: Number,
			min: 0,
		},
		weight: {
			type: Number,
			min: 0,
		},
		targetWeight: {
			type: Number,
			min: 0,
		},
		fitnessGoal: {
			type: String,
			enum: ['fat_loss', 'muscle_gain', 'recomposition', 'endurance', 'flexibility', 'general_fitness'],
		},
		experienceLevel: {
			type: String,
			enum: ['beginner', 'intermediate', 'advanced'],
		},
		workoutMode: {
			type: String,
			enum: ['gym', 'home', 'both', 'yoga', 'zumba'],
		},
		availableEquipment: [String],
		weeklyWorkoutDays: {
			type: Number,
			min: 1,
			max: 7,
		},
		sessionDuration: {
			type: Number,
			min: 15,
			max: 120,
		},
		dietType: {
			type: String,
			enum: ['veg', 'non_veg', 'jain', 'vegan'],
		},
		region: {
			type: String,
			enum: ['north_indian', 'south_indian', 'east_indian', 'west_indian', 'pan_indian'],
		},
		dailyFoodBudget: {
			type: Number,
			min: 0,
		},
		allergies: [String],
		dislikedFoods: [String],
		injuries: [injurySchema],
		healthConditions: [String],
		notificationsEnabled: {
			type: Boolean,
			default: true,
		},
		notificationTime: {
			type: String,
			trim: true,
		},
		fcmToken: {
			type: String,
			trim: true,
			select: false,
		},
		offlineModeEnabled: {
			type: Boolean,
			default: true,
		},
		language: {
			type: String,
			default: 'en',
			trim: true,
		},
		refreshToken: {
			type: String,
			select: false,
		},
		isOnboardingComplete: {
			type: Boolean,
			default: false,
		},
		isActive: {
			type: Boolean,
			default: true,
		},
		lastLogin: {
			type: Date,
		},
		currentStreak: {
			type: Number,
			default: 0,
			min: 0,
		},
		longestStreak: {
			type: Number,
			default: 0,
			min: 0,
		},
		totalWorkouts: {
			type: Number,
			default: 0,
			min: 0,
		},
		badges: [String],
		points: {
			type: Number,
			default: 0,
			min: 0,
		},
	},
	{
		timestamps: true,
		toJSON: {
			virtuals: true,
			transform: (_doc, ret) => {
				delete ret.password;
				delete ret.refreshToken;
				return ret;
			},
		},
		toObject: {
			virtuals: true,
		},
	}
);

userSchema.virtual('age').get(function getAge() {
	if (!this.dateOfBirth) {
		return null;
	}

	const diffMs = Date.now() - this.dateOfBirth.getTime();
	const ageDate = new Date(diffMs);
	return Math.abs(ageDate.getUTCFullYear() - 1970);
});

userSchema.virtual('bmi').get(function getBmi() {
	if (!this.height || !this.weight) {
		return null;
	}

	const heightInMeters = this.height / 100;
	if (!heightInMeters) {
		return null;
	}

	const bmi = this.weight / (heightInMeters * heightInMeters);
	return Number(bmi.toFixed(2));
});

userSchema.pre('save', async function hashPassword(next) {
	if (!this.isModified('password')) {
		return next();
	}

	try {
		const salt = await bcrypt.genSalt(12);
		this.password = await bcrypt.hash(this.password, salt);
		return next();
	} catch (error) {
		return next(error);
	}
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
	return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
