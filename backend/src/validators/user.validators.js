const Joi = require('joi');

const onboardingSchema = Joi.object({
  height: Joi.number().min(100).max(250).optional(),
  weight: Joi.number().min(30).max(300).optional(),
  targetWeight: Joi.number().min(30).max(300).optional(),
  fitnessGoal: Joi.string().valid(
    'fat_loss', 'muscle_gain', 'recomposition',
    'endurance', 'flexibility', 'general_fitness'
  ).optional(),
  experienceLevel: Joi.string().valid(
    'beginner', 'intermediate', 'advanced'
  ).optional(),
  workoutMode: Joi.string().valid('gym', 'home', 'both', 'yoga', 'zumba').optional(),
  availableEquipment: Joi.array().items(Joi.string()).optional(),
  weeklyWorkoutDays: Joi.number().min(1).max(7).optional(),
  sessionDuration: Joi.number().optional(),
  dietType: Joi.string().valid(
    'veg', 'non_veg', 'jain', 'vegan'
  ).optional(),
  region: Joi.string().valid(
    'north_indian', 'south_indian', 'east_indian',
    'west_indian', 'pan_indian'
  ).optional(),
  dailyFoodBudget: Joi.number().min(0).optional(),
  injuries: Joi.array().items(Joi.object({
    bodyPart: Joi.string().required(),
    severity: Joi.string().valid('mild', 'moderate', 'severe').optional(),
    description: Joi.string().optional(),
  })).optional(),
  healthConditions: Joi.array().items(Joi.string()).optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  dateOfBirth: Joi.date().optional(),
  notificationTime: Joi.string().optional(),
});

const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(50).optional(),
  phone: Joi.string().optional(),
  avatar: Joi.string().optional(),
  height: Joi.number().min(100).max(250).optional(),
  weight: Joi.number().min(30).max(300).optional(),
  targetWeight: Joi.number().min(30).max(300).optional(),
  fitnessGoal: Joi.string().optional(),
  experienceLevel: Joi.string().optional(),
  workoutMode: Joi.string().valid('gym', 'home', 'both', 'yoga', 'zumba').optional(),
  weeklyWorkoutDays: Joi.number().min(1).max(7).optional(),
  sessionDuration: Joi.number().optional(),
  fcmToken: Joi.string().optional(),
  notificationsEnabled: Joi.boolean().optional(),
  notificationTime: Joi.string().optional(),
}).min(1);

module.exports = { onboardingSchema, updateProfileSchema };
