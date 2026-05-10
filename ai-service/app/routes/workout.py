from fastapi import APIRouter
from app.models.workout_models import UserProfile, AdaptWorkoutRequest
from app.services.workout_engine import workout_engine

router = APIRouter(tags=["workout"])


@router.post("/generate-workout")
def generate_workout(user: UserProfile):
    plan = workout_engine.generate_plan(user)
    return plan


@router.post("/adapt-workout")
def adapt_workout(req: AdaptWorkoutRequest):
    adapted = workout_engine.adapt_plan(req.currentPlan, req.reason, req.recentLogs)
    return adapted


@router.post("/lazy-workout")
def lazy_workout(user: UserProfile):
    plan = workout_engine.get_lazy_workout(user)
    return plan
