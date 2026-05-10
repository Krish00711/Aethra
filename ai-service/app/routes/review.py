from fastapi import APIRouter
from typing import Dict, Any
from app.services.groq_client import groq_client

router = APIRouter(tags=["review"])


@router.post("/weekly-review")
def weekly_review(payload: Dict[str, Any]):
    user_id = payload.get("userId")
    stats = payload.get("stats", {})
    user_context = payload.get("userContext", {})
    review = groq_client.generate_weekly_review(stats, user_context)
    return {"userId": user_id, "review": review}
