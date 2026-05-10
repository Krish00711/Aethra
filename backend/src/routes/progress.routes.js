const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const progressController = require('../controllers/progress.controller');
const {
	logWeightSchema,
	logMeasurementsSchema,
	addPhotoSchema,
} = require('../validators/progress.validators');

const router = express.Router();

router.use(protect);

router.get('/overview', progressController.getProgressOverview);
router.post('/weight', validate(logWeightSchema), progressController.logWeight);
router.post('/measurements', validate(logMeasurementsSchema), progressController.logMeasurements);
router.get('/weight/history', progressController.getWeightHistory);
router.get('/strength/:exerciseId', progressController.getStrengthProgress);
router.post('/photos', validate(addPhotoSchema), progressController.addProgressPhoto);
router.get('/photos', progressController.getProgressPhotos);
router.get('/predictions', progressController.getPredictions);

module.exports = router;
