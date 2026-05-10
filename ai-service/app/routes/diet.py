from fastapi import APIRouter
from app.models.user_models import UserProfile
from app.services.diet_engine import diet_engine

router = APIRouter(tags=["diet"])


@router.post("/generate-diet")
def generate_diet(user: UserProfile):
    tdee, macros = diet_engine.calculate_tdee(user)
    plan = diet_engine.generate_plan(user, daily_calories=tdee, macros=macros)
    plan["tdee"] = tdee
    plan["tdee_macros"] = macros
    return plan
