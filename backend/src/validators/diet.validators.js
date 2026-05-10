const Joi = require('joi');

const foodSchema = Joi.object({
  foodName: Joi.string().optional(),
  name: Joi.string().optional(),
  quantity: Joi.number().min(0).optional(),
  unit: Joi.string().optional(),
  calories: Joi.number().min(0).optional(),
  protein: Joi.number().min(0).optional(),
  carbs: Joi.number().min(0).optional(),
  fat: Joi.number().min(0).optional(),
});

const logMealSchema = Joi.object({
  mealType: Joi.string()
    .valid('breakfast', 'mid_morning', 'lunch', 'evening_snack', 'dinner', 'post_workout', 'all')
    .required(),
  time: Joi.alternatives().try(Joi.string(), Joi.date()).optional(),
  foods: Joi.array().items(foodSchema).min(1).required(),
  calorieTarget: Joi.number().min(0).optional(),
  proteinTarget: Joi.number().min(0).optional(),
});

module.exports = {
  logMealSchema,
};