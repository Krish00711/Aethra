from fastapi import APIRouter
from typing import Dict, Any
from app.services.form_analyzer import form_analyzer

router = APIRouter()


@router.post("/analyze-form")
def analyze_form(payload: Dict[str, Any]):
    exercise = payload.get("exerciseName", "")
    keypoints = payload.get("keypoints", [])
    result = form_analyzer.analyze(exercise, keypoints)
    return result
