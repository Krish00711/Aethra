from fastapi import APIRouter
from typing import Dict, Any
from app.services.predictor import predictor

router = APIRouter(tags=["predict"])


@router.post("/predict-progress")
def predict_progress(request: Dict[str, Any]):
    result = predictor.predict(request)
    return result
