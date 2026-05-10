from pydantic import BaseModel
from typing import Optional, List
from app.models.user_models import UserProfile


class ExerciseDetail(BaseModel):
	exerciseId: str
	name: str
	sets: int
	reps: str
	weight: Optional[float] = None
	duration: Optional[int] = None  # seconds
	restTime: int  # seconds
	instructions: List[str]
	formTips: List[str]
	equipment: List[str]
	muscleGroups: List[str]
	caloriesBurnedPerMinute: float


class DayWorkout(BaseModel):
	day: str
	isRestDay: bool
	focus: str
	totalDuration: int  # minutes
	estimatedCalories: int
	exercises: List[ExerciseDetail]


class WorkoutPlanResponse(BaseModel):
	success: bool
	planName: str
	planType: str
	totalWeeks: int
	weeklyVolume: int
	weeklySplit: List[DayWorkout]
	notes: str
	progressionStrategy: str


class AdaptWorkoutRequest(BaseModel):
	userProfile: UserProfile
	currentPlan: dict
	reason: str  # 'missed_workouts','fatigue','performance_drop'
	recentLogs: List[dict]
