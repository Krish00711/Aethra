from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List

from app.models.user_models import UserProfile

_FOODS_PATH = Path(__file__).resolve().parents[1] / "data" / "indian_foods.json"
with _FOODS_PATH.open("r", encoding="utf-8") as f:
    _FOODS_DB = json.load(f).get("foods", [])


class DietEngine:
    def __init__(self) -> None:
        self._cache: Dict[str, dict] = {}

    def generate_plan(self, user: UserProfile, daily_calories: float | None = None, macros: dict | None = None) -> dict:
        user_data = self._normalize_user(user)
        calories, calculated_macros = self.calculate_tdee(user)
        if daily_calories is None:
            daily_calories = calories
        if macros is None:
            macros = calculated_macros

        budget_per_day = float(user_data.get("dailyFoodBudget", 200.0))
        budget_per_meal = budget_per_day / 5.0

        # meal slots and target ratios
        meal_slots = [
            {"type": "breakfast",     "time": "08:00", "ratio": 0.25, "suitability": ["breakfast"]},
            {"type": "mid_morning",   "time": "11:00", "ratio": 0.10, "suitability": ["snacks", "breakfast"]},
            {"type": "lunch",         "time": "13:00", "ratio": 0.30, "suitability": ["lunch"]},
            {"type": "evening_snack", "time": "17:00", "ratio": 0.10, "suitability": ["snacks"]},
            {"type": "dinner",        "time": "20:00", "ratio": 0.25, "suitability": ["dinner"]},
        ]

        weekly_plan: List[dict] = []
        for day_idx in range(7):
            day_meals: List[dict] = []
            used_today = set()
            total_day_cal = 0.0
            for slot in meal_slots:
                target_cal = daily_calories * slot["ratio"]
                protein_target = (macros.get("protein_g", 0) / 5.0)
                candidates = self._filter_foods_for_user(user_data, slot["type"], slot.get("suitability", [slot["type"]]))
                meal_foods, meal_cal, meal_protein, meal_cost = self._assemble_meal(candidates, target_cal, protein_target, budget_per_meal, used_today)
                used_today.update([f["id"] for f in meal_foods])
                total_day_cal += meal_cal
                day_meals.append({
                    "mealType": slot["type"],
                    "time": slot["time"],
                    "foods": [
                        {
                            "name": food.get("name"),
                            "quantity": food.get("servingSize"),
                            "unit": food.get("servingUnit"),
                            "calories": food.get("calories"),
                            "protein": food.get("protein"),
                            "carbs": food.get("carbs"),
                            "fat": food.get("fat"),
                            "costINR": food.get("costPerServing", 0),
                        }
                        for food in meal_foods
                    ],
                    "totalCalories": meal_cal,
                    "totalProtein": meal_protein,
                    "totalCarbs": sum(f.get("carbs", 0) for f in meal_foods),
                    "totalFat": sum(f.get("fat", 0) for f in meal_foods),
                    "estimatedCost": meal_cost,
                })
            weekly_plan.append({
                "day": f"Day {day_idx + 1}",
                "meals": day_meals,
                "totalCalories": total_day_cal,
                "totalProtein": sum(m["totalProtein"] for m in day_meals),
                "totalCarbs": sum(m["totalCarbs"] for m in day_meals),
                "totalFat": sum(m["totalFat"] for m in day_meals),
                "totalCost": sum(m["estimatedCost"] for m in day_meals),
            })

        grocery_list = self._generate_grocery_list(weekly_plan)

        plan = {
            "success": True,
            "dailyCalorieTarget": daily_calories,
            "macros": macros,
            "weeklyPlan": weekly_plan,
            "groceryList": grocery_list,
            "notes": f"Generated for {user_data.get('dietType')} preferences, region preference: {user_data.get('region')}",
        }
        # cache by userId if available
        if user_data.get("userId"):
            self._cache[user_data["userId"]] = plan
        return plan

    def calculate_tdee(self, user: UserProfile) -> tuple[float, dict]:
        user_data = self._normalize_user(user)
        weight = float(user_data.get("weight", 70.0))
        height = float(user_data.get("height", 170.0))
        age = int(user_data.get("age", 30))
        gender = str(user_data.get("gender", "male")).lower()

        if gender == "female":
            bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161
        else:
            bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5

        days = int(user_data.get("weeklyWorkoutDays", 3))
        if days <= 2:
            mult = 1.375
        elif days <= 4:
            mult = 1.55
        elif days <= 6:
            mult = 1.725
        else:
            mult = 1.9

        tdee = bmr * mult
        goal = str(user_data.get("fitnessGoal", "general_fitness"))
        if goal == "fat_loss":
            daily = max(1200, tdee - 400)
        elif goal == "muscle_gain":
            daily = tdee + 300
        else:
            daily = tdee

        # macro splits
        if goal == "fat_loss":
            p, c, f = 0.35, 0.40, 0.25
        elif goal == "muscle_gain":
            p, c, f = 0.30, 0.50, 0.20
        else:
            p, c, f = 0.35, 0.45, 0.20

        protein_g = (daily * p) / 4
        carbs_g = (daily * c) / 4
        fat_g = (daily * f) / 9

        macros = {"protein_g": round(protein_g, 1), "carbs_g": round(carbs_g, 1), "fat_g": round(fat_g, 1)}
        return round(daily, 1), macros

    def get_todays_meals(self, user: UserProfile, day_index: int) -> List[dict]:
        user_data = self._normalize_user(user)
        plan = None
        if user_data.get("userId"):
            plan = self._cache.get(user_data["userId"])
        if not plan:
            return []
        if day_index < 0 or day_index >= len(plan.get("weeklyPlan", [])):
            return []
        return plan["weeklyPlan"][day_index]["meals"]

    def _normalize_user(self, user: UserProfile | dict) -> dict:
        if isinstance(user, dict):
            return user
        if hasattr(user, "model_dump"):
            try:
                return user.model_dump(mode="json")
            except TypeError:
                return user.model_dump()
        return user.dict()

    def _filter_foods_for_user(self, user_data: dict, meal_type: str, suitability_types: list = None) -> List[dict]:
        if suitability_types is None:
            suitability_types = [meal_type]
        foods = []
        for food in _FOODS_DB:
            # diet type filter
            if user_data.get("dietType") and str(user_data.get("dietType")) not in food.get("dietType", []):
                # allow non_veg users to have veg items
                if str(user_data.get("dietType")) == "non_veg" and "veg" in food.get("dietType", []):
                    pass
                else:
                    continue
            # allergies
            allergies = [a.lower() for a in user_data.get("allergies", [])]
            if allergies:
                name = food.get("name", "").lower()
                if any(allergy in name for allergy in allergies):
                    continue
            # dislikedFoods
            disliked = [d.lower() for d in user_data.get("dislikedFoods", [])] if user_data.get("dislikedFoods") else []
            if disliked and any(d in food.get("name", "").lower() for d in disliked):
                continue
            # meal suitability — check against all allowed suitability types
            food_suitability = food.get("mealSuitability", [])
            food_category = food.get("category", "")
            if any(s in food_suitability or s == food_category for s in suitability_types):
                foods.append(food)
        return foods

    def _assemble_meal(self, candidates: List[dict], target_cal: float, protein_target: float, budget: float, used_today: set) -> tuple[List[dict], float, float, float]:
        # greedy by protein density and cost
        candidates = [c for c in candidates if c.get("id") not in used_today]
        if not candidates:
            return [], 0.0, 0.0, 0.0
        candidates_sorted = sorted(candidates, key=lambda x: (-(x.get("protein", 0) / max(1e-3, x.get("calories", 1))), x.get("costPerServing", 0)))
        selected = []
        total_cal = 0.0
        total_protein = 0.0
        total_cost = 0.0
        for food in candidates_sorted:
            if total_cost + food.get("costPerServing", 0) > budget and selected:
                continue
            selected.append(food)
            total_cal += food.get("calories", 0)
            total_protein += food.get("protein", 0)
            total_cost += food.get("costPerServing", 0)
            # stop if within calorie window and protein reached
            if abs(total_cal - target_cal) <= 50 and total_protein >= protein_target:
                break
        # relax constraints if nothing selected
        if not selected and candidates:
            selected = [candidates_sorted[0]]
        total_cal = sum(f.get("calories", 0) for f in selected)
        total_protein = sum(f.get("protein", 0) for f in selected)
        total_cost = sum(f.get("costPerServing", 0) for f in selected)
        return selected, total_cal, total_protein, total_cost

    def _generate_grocery_list(self, weekly_plan: List[dict]) -> List[dict]:
        agg: Dict[str, Dict[str, float]] = {}
        for day in weekly_plan:
            for meal in day.get("meals", []):
                for food in meal.get("foods", []):
                    name = food.get("name")
                    if not name:
                        continue
                    qty = food.get("quantity", 1) or 1
                    cost = food.get("costINR", 0) or 0
                    cat = self._grocery_category(name)
                    if name not in agg:
                        agg[name] = {"quantity": 0.0, "cost": 0.0, "category": cat}
                    agg[name]["quantity"] += 1  # count servings per week, not raw grams
                    agg[name]["cost"] += cost

        list_items: List[dict] = []
        for name, v in agg.items():
            servings = int(v["quantity"])
            qty_str = f"{servings} serving{'s' if servings != 1 else ''}/week"
            list_items.append({
                "item": name,
                "quantity": qty_str,
                "estimatedCost": round(v["cost"], 1),
                "category": v["category"],
            })
        return sorted(list_items, key=lambda x: x["category"])

    def _grocery_category(self, name: str) -> str:
        n = name.lower()
        if any(k in n for k in ("roti", "chapati", "paratha", "rice", "idli", "dosa", "oats", "bread", "poha", "upma")):
            return "grains"
        if any(k in n for k in ("dal", "paneer", "egg", "chicken", "fish", "tofu", "soy", "lentil", "besan")):
            return "proteins"
        if any(k in n for k in ("cabbage", "spinach", "potato", "onion", "tomato", "carrot", "bhaji", "sabzi", "vegetable", "okra")):
            return "vegetables"
        if any(k in n for k in ("milk", "curd", "paneer", "yogurt", "lassi")):
            return "dairy"
        if any(k in n for k in ("banana", "apple", "orange", "mango", "fruit")):
            return "fruits"
        if any(k in n for k in ("oil", "ghee", "mustard", "olive")):
            return "oils"
        return "other"


diet_engine = DietEngine()


def generate_diet_plan(payload: dict | None = None) -> dict:
    if not payload or "userProfile" not in payload:
        return {"success": True, "message": "Diet plan generated", "data": {"meals": []}}
    user = payload["userProfile"]
    daily_calories = payload.get("daily_calories")
    macros = payload.get("macros")
    plan = diet_engine.generate_plan(user, daily_calories, macros)
    return {"success": True, "message": "Diet plan generated", "data": plan}
