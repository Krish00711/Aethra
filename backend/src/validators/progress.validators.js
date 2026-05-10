const Joi = require('joi');

const logWeightSchema = Joi.object({
  weight: Joi.number().positive().required(),
  notes: Joi.string().allow('').optional(),
}).required();

const logMeasurementsSchema = Joi.object({
  chest: Joi.number().positive().optional(),
  waist: Joi.number().positive().optional(),
  hips: Joi.number().positive().optional(),
  leftArm: Joi.number().positive().optional(),
  rightArm: Joi.number().positive().optional(),
  leftThigh: Joi.number().positive().optional(),
  rightThigh: Joi.number().positive().optional(),
  shoulders: Joi.number().positive().optional(),
  neck: Joi.number().positive().optional(),
}).min(1);

const addPhotoSchema = Joi.object({
  url: Joi.string().uri().required(),
  type: Joi.string().valid('front', 'side', 'back').required(),
}).required();

module.exports = {
  logWeightSchema,
  logMeasurementsSchema,
  addPhotoSchema,
};