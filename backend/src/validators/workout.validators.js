const Joi = require('joi');

const setDetailSchema = Joi.object({
  setNumber: Joi.number().integer().min(1).optional(),
  reps: Joi.number().integer().min(0).optional(),
  weight: Joi.number().min(0).optional(),
  duration: Joi.number().min(0).optional(),
  completed: Joi.boolean().optional(),
  formScore: Joi.number().min(0).max(100).optional(),
  rpe: Joi.number().min(1).max(10).optional(),
});

const loggedExerciseSchema = Joi.object({
  exerciseId: Joi.string().optional(),
  exerciseName: Joi.string().optional(),
  plannedSets: Joi.number().integer().min(0).optional(),
  completedSets: Joi.number().integer().min(0).optional(),
  setDetails: Joi.array().items(setDetailSchema).optional(),
  personalRecord: Joi.boolean().optional(),
  notes: Joi.string().optional(),
});

const logWorkoutSchema = Joi.object({
  workoutPlanId: Joi.string().optional(),
  date: Joi.date().optional(),
  dayOfWeek: Joi.string().optional(),
  planType: Joi.string().valid('gym', 'home', 'yoga', 'zumba', 'rest', 'lazy_mode').optional(),
  startTime: Joi.date().optional(),
  endTime: Joi.date().optional(),
  durationMinutes: Joi.number().min(0).optional(),
  status: Joi.string().valid('completed', 'skipped', 'partial', 'rest_day').optional(),
  completionPercentage: Joi.number().min(0).max(100).optional(),
  moodBefore: Joi.string().valid('great', 'good', 'okay', 'tired', 'lazy').optional(),
  moodAfter: Joi.string().valid('great', 'good', 'okay', 'tired', 'exhausted').optional(),
  energyLevel: Joi.number().min(1).max(10).optional(),
  exercises: Joi.array().items(loggedExerciseSchema).optional(),
  totalCaloriesBurned: Joi.number().min(0).optional(),
  averageHeartRate: Joi.number().min(0).optional(),
  peakHeartRate: Joi.number().min(0).optional(),
  aiNotes: Joi.string().optional(),
  adaptationNeeded: Joi.boolean().optional(),
  fatigueDetected: Joi.boolean().optional(),
  missedConsecutiveDays: Joi.number().integer().min(0).optional(),
}).min(1);

module.exports = {
  logWorkoutSchema,
};