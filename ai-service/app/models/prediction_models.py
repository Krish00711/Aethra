from pydantic import BaseModel
from typing import List


class ProgressDataPoint(BaseModel):
	date: str
	weight: float


class WorkoutStat(BaseModel):
	date: str
	completionRate: float
	performanceScore: float


class PredictionRequest(BaseModel):
	userId: str
	currentWeight: float
	targetWeight: float
	fitnessGoal: str
	weightHistory: List[ProgressDataPoint]
	workoutStats: List[WorkoutStat]
	daysActive: int


class PredictionResponse(BaseModel):
	success: bool
	predictedWeightAt30Days: float
	predictedWeightAt60Days: float
	predictedWeightAt90Days: float
	weeklyWeightData: List[dict]
	strengthGainPercentage: float
	confidence: float
	message: str
