from fastapi import APIRouter
from typing import Dict, Any
from app.services.groq_client import groq_client

router = APIRouter(tags=["chat"])


@router.post("/chat")
def chat(payload: Dict[str, Any]):
    message = payload.get("message", "")
    history = payload.get("conversationHistory", [])
    user_context = payload.get("userContext", "")
    resp = groq_client.fitness_chat(message, history, user_context)
    return {"success": True, "response": resp}
