const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(50).required()
    .messages({ 'string.min': 'Name must be at least 2 characters' }),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(50).required(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  dateOfBirth: Joi.date().max('now').optional(),
  phone: Joi.string().pattern(/^[6-9]\d{9}$/).optional()
    .messages({ 'string.pattern.base': 'Enter valid Indian phone number' }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required(),
  confirmPassword: Joi.valid(Joi.ref('newPassword')).optional()
    .messages({ 'any.only': 'Passwords do not match' }),
});

module.exports = { registerSchema, loginSchema, changePasswordSchema };
