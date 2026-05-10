from __future__ import annotations

import copy
import json
from pathlib import Path
from typing import Any, Iterable

from app.models.user_models import UserProfile


_EXERCISES_PATH = Path(__file__).resolve().parents[1] / "data" / "exercises.json"
with _EXERCISES_PATH.open("r", encoding="utf-8") as exercises_file:
    _EXERCISE_DATABASE = json.load(exercises_file).get("exercises", [])


class WorkoutEngine:
    def generate_plan(self, user: UserProfile) -> dict:
        user_data = self._normalize_user(user)
        available_exercises = self._filter_available_exercises(user_data)
        split = self._get_split_structure(
            int(user_data.get("weeklyWorkoutDays", 3)),
            str(user_data.get("workoutMode", "gym")).lower(),
        )
        weekly_split = self._build_weekly_split(user_data, available_exercises, split)
        weekly_volume = sum(len(day["exercises"]) * self._sets_for_user(user_data) for day in weekly_split)

        return {
            "success": True,
            "planName": self._plan_name_for_user(user_data),
            "planType": self._plan_type_for_user(user_data),
            "totalWeeks": 4,
            "weeklyVolume": weekly_volume,
            "weeklySplit": weekly_split,
            "notes": self._build_plan_notes(user_data, available_exercises),
            "progressionStrategy": self._progression_strategy(user_data),
        }

    def adapt_plan(self, current_plan: dict, reason: str, recent_logs: list) -> dict:
        adapted_plan = copy.deepcopy(current_plan)
        weekly_split = adapted_plan.get("weeklySplit", [])
        adaptation_notes: list[str] = []

        if reason == "missed_workouts":
            self._scale_plan_volume(weekly_split, 0.8)
            adapted_plan["weeklyVolume"] = self._recalculate_weekly_volume(weekly_split)
            adaptation_notes.append("Volume reduced by 20% to rebuild consistency after missed sessions.")
        elif reason == "fatigue":
            self._reduce_sets(weekly_split, 1)
            self._increase_rest_time(weekly_split, 15)
            self._insert_rest_day(weekly_split)
            adapted_plan["weeklyVolume"] = self._recalculate_weekly_volume(weekly_split)
            adaptation_notes.append("Added an extra recovery day and reduced load to manage fatigue.")
        elif reason == "performance_drop":
            if self._has_consistent_performance_drop(recent_logs):
                self._scale_plan_volume(weekly_split, 0.5)
                self._increase_rest_time(weekly_split, 30)
                adaptation_notes.append("Performance decline detected across recent logs. Applied a deload week at 50% volume.")
            else:
                self._scale_plan_volume(weekly_split, 0.9)
                adaptation_notes.append("Short-term performance variability detected. Applied a mild 10% reduction.")
        else:
            adaptation_notes.append(f"Adaptation reason '{reason}' was not recognised. Plan left largely unchanged.")

        adapted_plan["weeklySplit"] = weekly_split
        adapted_plan["adaptationLog"] = {
            "reason": reason,
            "recentLogsReviewed": len(recent_logs),
            "notes": adaptation_notes,
        }
        adapted_plan["notes"] = self._append_note(adapted_plan.get("notes", ""), adaptation_notes[0])
        return adapted_plan

    def get_lazy_workout(self, user: UserProfile) -> dict:
        user_data = self._normalize_user(user)
        bodyweight_exercises = [
            exercise
            for exercise in self._filter_available_exercises(user_data)
            if exercise.get("isBodyweight")
        ]
        selected_exercises = self._pick_exercises(bodyweight_exercises, 4, [])[:4]
        workout_exercises = [
            self._build_exercise_detail(exercise, user_data, sets=2, reps="10", rest_time=30)
            for exercise in selected_exercises[:4]
        ]
        total_duration = min(15, max(10, 3 * len(workout_exercises) + 6))

        return {
            "success": True,
            "planName": "Lazy Day Reset",
            "planType": "lazy_workout",
            "totalWeeks": 1,
            "weeklyVolume": len(workout_exercises) * 2,
            "weeklySplit": [
                {
                    "day": "Lazy Full Body",
                    "isRestDay": False,
                    "focus": "full_body",
                    "totalDuration": total_duration,
                    "estimatedCalories": sum(int(exercise["caloriesBurnedPerMinute"] * total_duration / max(len(workout_exercises), 1)) for exercise in workout_exercises),
                    "exercises": workout_exercises,
                }
            ],
            "notes": "Short, equipment-free reset session designed to keep momentum with minimal setup.",
            "progressionStrategy": "bodyweight_recovery",
        }

    def _calculate_starting_weight(self, exercise_id: str, user: UserProfile) -> float:
        user_data = self._normalize_user(user)
        exercise = self._find_exercise(exercise_id)
        if not exercise or exercise.get("isBodyweight"):
            return 0.0

        body_weight = float(user_data["weight"])
        experience_multiplier = {
            "beginner": 0.7,
            "intermediate": 1.0,
            "advanced": 1.25,
        }.get(str(user_data["experienceLevel"]), 1.0)
        goal_multiplier = {
            "fat_loss": 0.9,
            "muscle_gain": 1.05,
            "recomposition": 1.0,
            "endurance": 0.85,
            "general_fitness": 0.95,
        }.get(str(user_data["fitnessGoal"]), 1.0)

        base_percent = self._exercise_load_percent(exercise)
        starting_weight = body_weight * base_percent * experience_multiplier * goal_multiplier
        return round(max(starting_weight, 2.5), 1)

    def _normalize_user(self, user: UserProfile | dict) -> dict:
        if isinstance(user, dict):
            return user
        if hasattr(user, "model_dump"):
            try:
                return user.model_dump(mode="json")
            except TypeError:
                return user.model_dump()
        return user.dict()

    def _filter_available_exercises(self, user_data: dict) -> list[dict]:
        """Filter exercises by workout mode, equipment, and injury safety."""
        filtered = self._filter_exercises(_EXERCISE_DATABASE, user_data)

        filtered = [
            exercise
            for exercise in filtered
            if self._has_required_equipment(exercise, user_data)
            and self._is_injury_safe(exercise, user_data)
        ]

        if not filtered:
            filtered = [
                exercise
                for exercise in _EXERCISE_DATABASE
                if self._has_required_equipment(exercise, user_data)
                and self._is_injury_safe(exercise, user_data)
            ]

        return filtered

    def _filter_exercises(self, exercises: list, user) -> list:
        filtered = []
        if isinstance(user, dict):
            user_mode = str(user.get("workoutMode", "gym")).lower()
        else:
            user_mode = str(getattr(user, "workoutMode", "gym")).lower()

        for ex in exercises:
            ex_modes = ex.get("workoutMode", [])

            # Match based on primary mode
            if user_mode == "gym":
                if "gym" in ex_modes:
                    filtered.append(ex)
            elif user_mode == "home":
                if "home" in ex_modes or ex.get("isBodyweight", False):
                    filtered.append(ex)
            elif user_mode == "yoga":
                if ex.get("category") == "flexibility" or \
                   ex.get("subcategory") == "yoga":
                    filtered.append(ex)
            elif user_mode == "zumba":
                if ex.get("subcategory") == "zumba" or \
                   ex.get("category") == "cardio":
                    filtered.append(ex)
            elif user_mode == "both":
                filtered.append(ex)

        # If filtered is empty, return all exercises as fallback
        return filtered if filtered else exercises

    def _build_weekly_split(self, user_data: dict, available_exercises: list[dict], schedule: list[dict] | None = None) -> list[dict]:
        days = int(user_data.get("weeklyWorkoutDays", 3))
        user_mode = str(user_data.get("workoutMode", "gym")).lower()
        used_ids: set[str] = set()
        volume_settings = self._volume_settings(user_data)
        schedule = schedule or self._get_split_structure(days, user_mode)
        weekly_split: list[dict] = []

        for day_template in schedule:
            if day_template["isRestDay"]:
                weekly_split.append({
                    "day": day_template["day"],
                    "isRestDay": True,
                    "focus": day_template["focus"],
                    "totalDuration": 20 if day_template["focus"] == "active_recovery" else 0,
                    "estimatedCalories": 40 if day_template["focus"] == "active_recovery" else 0,
                    "exercises": [],
                })
                continue

            selected = self._select_exercises_for_focus(day_template["focus"], available_exercises, used_ids, count=day_template["exerciseCount"])
            # If not enough mode-specific exercises, fall back to all available
            if len(selected) < day_template["exerciseCount"]:
                extra = self._pick_exercises(
                    [e for e in available_exercises if e.get("id") not in used_ids],
                    day_template["exerciseCount"] - len(selected),
                    [str(e.get("id")) for e in selected]
                )
                selected.extend(extra)

            exercises = [
                self._build_exercise_detail(
                    exercise,
                    user_data,
                    sets=volume_settings["sets"],
                    reps=self._reps_for_user(user_data, exercise),
                    rest_time=volume_settings["rest_time"],
                )
                for exercise in selected
            ]
            day_duration = self._estimate_day_duration(user_data, exercises)
            weekly_split.append({
                "day": day_template["day"],
                "isRestDay": False,
                "focus": day_template["focus"],
                "totalDuration": day_duration,
                "estimatedCalories": self._estimate_day_calories(exercises, day_duration),
                "exercises": exercises,
            })

        return weekly_split

    def _get_split_structure(self, days: int, mode: str) -> list:
        day_names = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

        if mode == "yoga":
            yoga_types = [
                "Morning Flow", "Strength & Balance", "Evening Wind-Down",
                "Hip Opening", "Backbend & Chest", "Core & Stability", "Full Body Stretch"
            ]
            result = []
            for i, day in enumerate(day_names):
                if i < days:
                    result.append({"day": day, "isRestDay": False, "focus": yoga_types[i % len(yoga_types)], "exerciseCount": 5})
                else:
                    result.append({"day": day, "isRestDay": True, "focus": "Rest & Meditation", "exerciseCount": 0})
            return result

        if mode == "zumba":
            zumba_types = [
                "Latin Cardio", "Bollywood Mix", "Cardio Blast",
                "Dance Fitness", "High Energy Mix", "Low Impact Dance", "Full Cardio"
            ]
            result = []
            for i, day in enumerate(day_names):
                if i < days:
                    result.append({"day": day, "isRestDay": False, "focus": zumba_types[i % len(zumba_types)], "exerciseCount": 4})
                else:
                    result.append({"day": day, "isRestDay": True, "focus": "Active Recovery", "exerciseCount": 0})
            return result

        # Standard gym/home schedules using real day names
        if days <= 3:
            return [
                {"day": "monday",    "focus": "full_body", "exerciseCount": 4, "isRestDay": False},
                {"day": "wednesday", "focus": "full_body", "exerciseCount": 4, "isRestDay": False},
                {"day": "friday",    "focus": "full_body", "exerciseCount": 4, "isRestDay": False},
            ][:days]
        if days == 4:
            return [
                {"day": "monday",   "focus": "upper_body", "exerciseCount": 4, "isRestDay": False},
                {"day": "tuesday",  "focus": "lower_body", "exerciseCount": 4, "isRestDay": False},
                {"day": "thursday", "focus": "upper_body", "exerciseCount": 4, "isRestDay": False},
                {"day": "friday",   "focus": "lower_body", "exerciseCount": 4, "isRestDay": False},
            ]
        if days == 5:
            return [
                {"day": "monday",    "focus": "push",      "exerciseCount": 4, "isRestDay": False},
                {"day": "tuesday",   "focus": "pull",      "exerciseCount": 4, "isRestDay": False},
                {"day": "wednesday", "focus": "legs",      "exerciseCount": 4, "isRestDay": False},
                {"day": "thursday",  "focus": "cardio",    "exerciseCount": 3, "isRestDay": False},
                {"day": "friday",    "focus": "full_body", "exerciseCount": 4, "isRestDay": False},
            ]
        if days == 6:
            return [
                {"day": "monday",    "focus": "push", "exerciseCount": 4, "isRestDay": False},
                {"day": "tuesday",   "focus": "pull", "exerciseCount": 4, "isRestDay": False},
                {"day": "wednesday", "focus": "legs", "exerciseCount": 4, "isRestDay": False},
                {"day": "thursday",  "focus": "push", "exerciseCount": 4, "isRestDay": False},
                {"day": "friday",    "focus": "pull", "exerciseCount": 4, "isRestDay": False},
                {"day": "saturday",  "focus": "legs", "exerciseCount": 4, "isRestDay": False},
            ]
        return [
            {"day": "monday",    "focus": "push",            "exerciseCount": 4, "isRestDay": False},
            {"day": "tuesday",   "focus": "pull",            "exerciseCount": 4, "isRestDay": False},
            {"day": "wednesday", "focus": "legs",            "exerciseCount": 4, "isRestDay": False},
            {"day": "thursday",  "focus": "push",            "exerciseCount": 4, "isRestDay": False},
            {"day": "friday",    "focus": "pull",            "exerciseCount": 4, "isRestDay": False},
            {"day": "saturday",  "focus": "legs",            "exerciseCount": 4, "isRestDay": False},
            {"day": "sunday",    "focus": "active_recovery", "exerciseCount": 1, "isRestDay": True},
        ]

    def _schedule_for_days(self, weekly_days: int, user_mode: str = "gym") -> list[dict]:
        return self._get_split_structure(weekly_days, user_mode)

    def _select_exercises_for_focus(self, focus: str, available_exercises: list[dict], used_ids: set[str], count: int) -> list[dict]:
        focus_keywords = {
            "full_body": ("legs", "chest", "back", "shoulders", "arms", "core", "cardio"),
            "upper_body": ("chest", "back", "shoulders", "arms", "core"),
            "lower_body": ("legs", "glutes", "hamstrings", "quadriceps", "calves"),
            "push": ("chest", "shoulders", "triceps"),
            "pull": ("back", "biceps", "rear_deltoids", "latissimus_dorsi"),
            "legs": ("legs", "glutes", "quadriceps", "hamstrings", "calves"),
            "cardio": ("cardio", "dance"),
            "active_recovery": ("yoga", "core", "flexibility"),
            # Yoga focuses
            "yoga_full_body": ("yoga", "flexibility", "balance", "core"),
            "yoga_strength": ("yoga", "strength", "core", "balance"),
            "yoga_flexibility": ("yoga", "flexibility", "stretch"),
            "yoga_balance": ("yoga", "balance", "core"),
            "yoga_restorative": ("yoga", "flexibility", "stretch", "restorative"),
            "yoga_power": ("yoga", "strength", "power", "core"),
            # Zumba focuses
            "zumba_cardio": ("dance", "cardio", "zumba"),
            "zumba_dance": ("dance", "zumba", "cardio"),
            "zumba_toning": ("dance", "toning", "cardio", "zumba"),
            "zumba_hiit": ("dance", "hiit", "cardio", "zumba"),
            "zumba_latin": ("dance", "latin", "cardio", "zumba"),
            "zumba_cool_down": ("dance", "flexibility", "stretch", "zumba"),
        }
        keywords = focus_keywords.get(focus, (focus,))
        pool = [
            exercise
            for exercise in available_exercises
            if exercise.get("id") not in used_ids and self._exercise_matches_focus(exercise, keywords)
        ]
        if len(pool) < count:
            # Fall back to all available exercises for this mode
            pool = [exercise for exercise in available_exercises if exercise.get("id") not in used_ids]
        selected = self._pick_exercises(pool, count, list(used_ids))
        for exercise in selected:
            used_ids.add(str(exercise.get("id")))
        return selected

    def _exercise_matches_focus(self, exercise: dict, keywords: Iterable[str]) -> bool:
        category = str(exercise.get("category", "")).lower()
        subcategory = str(exercise.get("subcategory", "")).lower()
        name = str(exercise.get("name", "")).lower()
        muscles = self._flatten_muscle_groups(exercise)
        search_space = " ".join([category, subcategory, name, *muscles])
        return any(keyword.lower() in search_space for keyword in keywords)

    def _pick_exercises(self, pool: list[dict], count: int, used_ids: list[str]) -> list[dict]:
        selected: list[dict] = []
        excluded = set(used_ids)
        for exercise in pool:
            exercise_id = str(exercise.get("id"))
            if exercise_id in excluded:
                continue
            selected.append(exercise)
            excluded.add(exercise_id)
            if len(selected) == count:
                break
        return selected

    def _build_exercise_detail(self, exercise: dict, user_data: dict, sets: int, reps: str, rest_time: int) -> dict:
        exercise_detail = {
            "exerciseId": exercise.get("id"),
            "name": exercise.get("name"),
            "sets": sets,
            "reps": reps,
            "weight": self._calculate_starting_weight(str(exercise.get("id")), user_data),
            "duration": None,
            "restTime": rest_time,
            "instructions": list(exercise.get("instructions", [])),
            "formTips": list(exercise.get("formTips", [])),
            "equipment": list(exercise.get("equipment", [])),
            "muscleGroups": self._flatten_muscle_groups(exercise),
            "caloriesBurnedPerMinute": exercise.get("caloriesBurnedPerMinute", 0),
        }
        injury_modifications = self._matching_injury_modifications(exercise, user_data)
        if injury_modifications:
            exercise_detail["modifications"] = injury_modifications
            if any(modification.get("modification") for modification in injury_modifications):
                exercise_detail["formTips"] = exercise_detail["formTips"] + [
                    f"Modification: {modification['modification']}" for modification in injury_modifications if modification.get("modification")
                ]
        return exercise_detail

    def _matching_injury_modifications(self, exercise: dict, user_data: dict) -> list[dict]:
        modifications = []
        for injury in user_data.get("injuries", []):
            body_part = str(injury.get("bodyPart", "")).lower()
            match = self._find_matching_modification(exercise, body_part)
            if match:
                modifications.append({
                    "bodyPart": body_part,
                    "severity": injury.get("severity", ""),
                    "modification": match,
                })
        return modifications

    def _is_injury_safe(self, exercise: dict, user_data: dict) -> bool:
        injuries = user_data.get("injuries", [])
        if not injuries:
            return True
        for injury in injuries:
            body_part = str(injury.get("bodyPart", "")).lower()
            if self._exercise_affected_by_body_part(exercise, body_part) and not self._find_matching_modification(exercise, body_part):
                return False
        return True

    def _find_matching_modification(self, exercise: dict, body_part: str) -> str | None:
        for modification in exercise.get("injuryModifications", []):
            if body_part and body_part in str(modification.get("injury", "")).lower():
                return str(modification.get("modification", ""))
        return None

    def _exercise_affected_by_body_part(self, exercise: dict, body_part: str) -> bool:
        affected_buckets = {
            "knee": {"legs", "quadriceps", "hamstrings", "glutes", "calves", "cardio"},
            "ankle": {"legs", "calves", "cardio", "dance"},
            "hip": {"legs", "glutes", "hamstrings", "core", "yoga"},
            "lower_back": {"core", "legs", "back", "glutes", "strength"},
            "shoulder": {"shoulders", "chest", "back", "arms", "push", "pull", "yoga"},
            "elbow": {"arms", "chest", "back", "shoulders", "push", "pull"},
            "wrist": {"arms", "chest", "back", "shoulders", "core", "push", "pull", "cardio"},
        }
        search_terms = affected_buckets.get(body_part, set())
        if not search_terms:
            return False
        fields = " ".join([
            str(exercise.get("category", "")),
            str(exercise.get("subcategory", "")),
            str(exercise.get("name", "")),
            " ".join(self._flatten_muscle_groups(exercise)),
        ])
        return any(term in fields.lower() for term in search_terms)

    def _matches_workout_mode(self, exercise: dict, user_data: dict) -> bool:
        user_mode = str(user_data.get("workoutMode", "gym")).lower()
        exercise_modes = {str(mode).lower() for mode in exercise.get("workoutMode", [])}
        exercise_category = str(exercise.get("category", "")).lower()
        exercise_subcategory = str(exercise.get("subcategory", "")).lower()

        # Yoga mode: only yoga/flexibility/stretching exercises
        if user_mode == "yoga":
            return (
                "yoga" in exercise_modes
                or "yoga" in exercise_category
                or "yoga" in exercise_subcategory
                or exercise_category in {"flexibility", "balance", "yoga"}
                or exercise.get("isBodyweight", False) and exercise_category in {"flexibility", "balance"}
            )

        # Zumba mode: only dance/cardio exercises
        if user_mode == "zumba":
            return (
                "zumba" in exercise_modes
                or "dance" in exercise_category
                or "dance" in exercise_subcategory
                or "zumba" in exercise_category
                or exercise_category in {"cardio", "dance", "zumba"}
            )

        # Home mode: bodyweight or home-compatible exercises
        if user_mode == "home":
            return (
                "home" in exercise_modes
                or "both" in exercise_modes
                or exercise.get("isBodyweight", False)
                or not exercise_modes  # no restriction = available everywhere
            )

        # Gym mode: gym or both
        if user_mode == "gym":
            return (
                "gym" in exercise_modes
                or "both" in exercise_modes
                or not exercise_modes
            )

        # Both: gym + home
        if user_mode == "both":
            return bool(exercise_modes.intersection({"gym", "home", "both"})) or not exercise_modes

        return True

    def _has_required_equipment(self, exercise: dict, user_data: dict) -> bool:
        required_equipment = {str(item).lower() for item in exercise.get("equipment", []) if item}
        if not required_equipment:
            return True
        available_equipment = {str(item).lower() for item in user_data.get("availableEquipment", []) if item}
        if user_data.get("workoutMode") == "home":
            return required_equipment.issubset(available_equipment | {"mat", "bench", "chair", "pull_up_bar"}) or exercise.get("isBodyweight", False)
        if user_data.get("workoutMode") == "gym":
            return required_equipment.issubset(available_equipment | {"barbell", "dumbbells", "machine", "cable_machine", "bench", "mat", "pull_up_bar", "squat_rack", "step_platform"}) or exercise.get("isBodyweight", False)
        return required_equipment.issubset(available_equipment | {"mat", "bench", "chair", "pull_up_bar", "barbell", "dumbbells", "machine", "cable_machine", "squat_rack", "step_platform"}) or exercise.get("isBodyweight", False)

    def _volume_settings(self, user_data: dict) -> dict:
        experience = str(user_data.get("experienceLevel", "beginner"))
        goal = str(user_data.get("fitnessGoal", "general_fitness"))
        if experience == "beginner":
            return {"sets": 3, "rest_time": 60, "weight_mode": "lighter"}
        if experience == "intermediate":
            return {"sets": 4, "rest_time": 90, "weight_mode": "moderate"}
        if goal == "muscle_gain":
            return {"sets": 5, "rest_time": 120, "weight_mode": "heavy"}
        return {"sets": 4, "rest_time": 75, "weight_mode": "moderate_heavy"}

    def _sets_for_user(self, user_data: dict) -> int:
        return int(self._volume_settings(user_data)["sets"])

    def _reps_for_user(self, user_data: dict, exercise: dict) -> str:
        experience = str(user_data.get("experienceLevel", "beginner"))
        goal = str(user_data.get("fitnessGoal", "general_fitness"))
        is_strength = str(exercise.get("category", "")).lower() == "strength"
        if experience == "beginner":
            return "10-15"
        if experience == "intermediate":
            return "8-12"
        if goal == "muscle_gain" and not is_strength:
            return "12-15"
        return "5-8" if is_strength else "12-15"

    def _progression_strategy(self, user_data: dict) -> str:
        goal = str(user_data.get("fitnessGoal", "general_fitness"))
        if goal == "fat_loss":
            return "higher_reps_shorter_rest_cardio_emphasis"
        if goal == "muscle_gain":
            return "progressive_overload_longer_rest"
        return "mixed_reps_moderate_rest"

    def _plan_name_for_user(self, user_data: dict) -> str:
        goal = str(user_data.get("fitnessGoal", "general_fitness"))
        return {
            "fat_loss": "Fat Loss Adaptive Split",
            "muscle_gain": "Muscle Gain Progressive Split",
            "recomposition": "Recomposition Adaptive Split",
        }.get(goal, "Adaptive Fitness Split")

    def _plan_type_for_user(self, user_data: dict) -> str:
        days = int(user_data.get("weeklyWorkoutDays", 3))
        if days <= 3:
            return "full_body"
        if days == 4:
            return "upper_lower"
        if days == 5:
            return "push_pull_legs_cardio"
        if days == 6:
            return "push_pull_legs_push_pull_legs"
        return "push_pull_legs_push_pull_legs_active_recovery"

    def _build_plan_notes(self, user_data: dict, available_exercises: list[dict]) -> str:
        return (
            f"Built from {len(available_exercises)} eligible exercises for {user_data.get('weeklyWorkoutDays', 3)} training days. "
            f"Adjusted for {user_data.get('experienceLevel', 'beginner')} experience and {user_data.get('fitnessGoal', 'general_fitness')} goal."
        )

    def _exercise_load_percent(self, exercise: dict) -> float:
        name = str(exercise.get("name", "")).lower()
        category = str(exercise.get("category", "")).lower()
        muscles = " ".join(self._flatten_muscle_groups(exercise)).lower()
        if exercise.get("isBodyweight"):
            return 0.0
        if any(keyword in name for keyword in ("squat", "deadlift", "hip thrust", "leg press")) or any(keyword in muscles for keyword in ("quadriceps", "glutes", "hamstrings")):
            return 0.45 if category == "strength" else 0.35
        if any(keyword in name for keyword in ("bench", "press", "push press", "dips", "push up")):
            return 0.3
        if any(keyword in name for keyword in ("row", "pulldown", "pull", "face pull", "curl")):
            return 0.25
        if any(keyword in name for keyword in ("lateral raise", "shoulder press")):
            return 0.2
        if category in {"cardio", "yoga"}:
            return 0.0
        return 0.2

    def _estimate_day_duration(self, user_data: dict, exercises: list[dict]) -> int:
        base = int(user_data.get("sessionDuration", 45))
        calculated = len(exercises) * 12 + 8
        return min(base, max(20, calculated))

    def _estimate_day_calories(self, exercises: list[dict], duration: int) -> int:
        if not exercises:
            return 0
        average_calories = sum(float(exercise.get("caloriesBurnedPerMinute", 0)) for exercise in exercises) / len(exercises)
        return int(round(average_calories * duration))

    def _flatten_muscle_groups(self, exercise: dict) -> list[str]:
        muscle_groups = exercise.get("muscleGroups", {})
        if isinstance(muscle_groups, dict):
            flattened: list[str] = []
            for value in muscle_groups.values():
                if isinstance(value, list):
                    flattened.extend(str(item) for item in value)
                elif value:
                    flattened.append(str(value))
            return flattened
        if isinstance(muscle_groups, list):
            return [str(item) for item in muscle_groups]
        return [str(muscle_groups)] if muscle_groups else []

    def _recalculate_weekly_volume(self, weekly_split: list[dict]) -> int:
        return sum(len(day.get("exercises", [])) * int(day.get("exercises", [{}])[0].get("sets", 0)) if day.get("exercises") else 0 for day in weekly_split)

    def _scale_plan_volume(self, weekly_split: list[dict], factor: float) -> None:
        for day in weekly_split:
            for exercise in day.get("exercises", []):
                exercise["sets"] = max(1, int(round(exercise.get("sets", 1) * factor)))

    def _reduce_sets(self, weekly_split: list[dict], reduction: int) -> None:
        for day in weekly_split:
            for exercise in day.get("exercises", []):
                exercise["sets"] = max(1, int(exercise.get("sets", 1)) - reduction)

    def _increase_rest_time(self, weekly_split: list[dict], increment: int) -> None:
        for day in weekly_split:
            for exercise in day.get("exercises", []):
                exercise["restTime"] = int(exercise.get("restTime", 0)) + increment

    def _insert_rest_day(self, weekly_split: list[dict]) -> None:
        if any(day.get("isRestDay") for day in weekly_split):
            return
        weekly_split.append({
            "day": f"Recovery Day {len(weekly_split) + 1}",
            "isRestDay": True,
            "focus": "recovery",
            "totalDuration": 20,
            "estimatedCalories": 35,
            "exercises": [],
        })

    def _has_consistent_performance_drop(self, recent_logs: list) -> bool:
        if len(recent_logs) < 3:
            return False
        scores = [self._log_score(log) for log in recent_logs[-3:]]
        if any(score is None for score in scores):
            return False
        return scores[0] > scores[1] > scores[2]

    def _log_score(self, log: dict) -> float | None:
        for key in ("performanceScore", "performance", "loadKg", "repsCompleted", "readiness"):
            value = log.get(key)
            if isinstance(value, (int, float)):
                return float(value)
        return None

    def _append_note(self, notes: str, addition: str) -> str:
        if not notes:
            return addition
        return f"{notes} {addition}".strip()

    def _find_exercise(self, exercise_id: str) -> dict | None:
        for exercise in _EXERCISE_DATABASE:
            if str(exercise.get("id")) == exercise_id:
                return exercise
        return None


workout_engine = WorkoutEngine()


def generate_workout_plan(payload: dict | None = None) -> dict:
    if not payload or "userProfile" not in payload:
        return {"success": True, "message": "Workout plan generated", "data": {"plan": []}}
    plan = workout_engine.generate_plan(payload["userProfile"])
    return {"success": True, "message": "Workout plan generated", "data": plan}
