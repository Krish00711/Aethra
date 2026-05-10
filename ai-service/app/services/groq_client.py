from __future__ import annotations

import json
import os
from typing import List, Dict, Any

try:
    from groq import Groq
    _groq_available = True
except Exception:
    _groq_available = False
    Groq = None


class GroqClient:
    def __init__(self) -> None:
        self.api_key = os.environ.get("GROQ_API_KEY", "")
        self.model = "llama-3.3-70b-versatile"
        self.client = None

        if _groq_available and self.api_key:
            try:
                self.client = Groq(api_key=self.api_key)
            except Exception as e:
                print(f"[Groq] Failed to initialize client: {e}")
                self.client = None
        else:
            if not _groq_available:
                print("[Groq] groq library not installed")
            if not self.api_key:
                print("[Groq] GROQ_API_KEY not set")

    def chat(self, messages: List[Dict[str, str]], system_prompt: str, max_tokens: int = 500) -> str:
        if not self.client:
            return "I'm having trouble connecting right now. Please check that the GROQ_API_KEY is set and try again."

        msgs = [{"role": "system", "content": system_prompt}] + messages
        try:
            resp = self.client.chat.completions.create(
                model=self.model,
                messages=msgs,
                max_tokens=max_tokens,
                temperature=0.7,
            )
            return resp.choices[0].message.content or ""
        except Exception as e:
            print(f"[Groq] Chat error: {e}")
            return f"I encountered an error: {str(e)}"

    def generate_weekly_review(self, stats: Dict[str, Any], user_context: Dict[str, Any]) -> Dict[str, Any]:
        system_prompt = (
            "You are Aethra, a personal fitness AI coach for Indian users. "
            "Be motivating, practical, and specific. Keep responses concise and actionable."
        )
        prompt = (
            f"Weekly stats: {json.dumps(stats)}\n"
            f"User context: {json.dumps(user_context)}\n"
            "Respond with a JSON object with these exact keys: "
            "aiSummary, topAchievements, areasToImprove, nextWeekRecommendations, motivationalMessage"
        )
        response_text = self.chat([{"role": "user", "content": prompt}], system_prompt, max_tokens=800)

        try:
            parsed = json.loads(response_text)
            return parsed
        except Exception:
            try:
                start = response_text.index("{")
                end = response_text.rindex("}") + 1
                return json.loads(response_text[start:end])
            except Exception:
                return {
                    "aiSummary": response_text,
                    "topAchievements": [],
                    "areasToImprove": [],
                    "nextWeekRecommendations": [],
                    "motivationalMessage": "Keep going!",
                }

    def fitness_chat(self, user_message: str, conversation_history: List[Dict[str, str]], user_context: str) -> str:
        system_prompt = (
            "You are Aethra AI, a personal fitness trainer for Indian users. You specialize in:\n"
            "- Indian diet and nutrition (dal, roti, rice, idli, dosa, paneer)\n"
            "- Budget-friendly fitness (under ₹500/day food budget)\n"
            "- Home workouts, gym training, yoga, and zumba\n"
            "- Progressive overload, recovery, and injury prevention\n"
            "Always give practical, India-specific advice. Keep responses under 200 words unless asked for more.\n"
            f"User profile: {user_context}"
        )
        msgs = list(conversation_history) + [{"role": "user", "content": user_message}]
        return self.chat(msgs, system_prompt, max_tokens=400)


groq_client = GroqClient()
