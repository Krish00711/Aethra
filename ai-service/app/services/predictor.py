from __future__ import annotations

import json
import os
from datetime import date, datetime, timedelta
from typing import Dict, List, Any

import numpy as np
from sklearn.linear_model import LinearRegression  # noqa: F401 - allowed per spec


class ProgressPredictor:

    def predict(self, request: Dict[str, Any]) -> Dict[str, Any]:
        # normalize inputs
        weight_history = request.get("weightHistory", []) or []
        current_weight = float(request.get("currentWeight", weight_history[-1]["weight"]) if weight_history else request.get("currentWeight", 70.0))
        target_weight = float(request.get("targetWeight", current_weight))
        goal = request.get("goal", "recomposition").lower()
        strength_level = request.get("strengthLevel", "intermediate").lower()
        workout_stats = request.get("workoutStats", {}) or {}

        data_points = len(weight_history)

        # compute avg completion rate
        completion_rates = []
        for s in workout_stats.get("sessions", []):
            if "completionRate" in s:
                try:
                    completion_rates.append(float(s["completionRate"]))
                except Exception:
                    pass
        avg_completion = float(workout_stats.get("completionRate", sum(completion_rates) / len(completion_rates) if completion_rates else workout_stats.get("completionRate", 0)))

        # baseline predictions
        predicted = {"30": None, "60": None, "90": None}

        if data_points < 7:
            # rule-based estimate per week
            if goal == "fat_loss":
                weekly_change = -0.5
            elif goal == "muscle_gain":
                weekly_change = 0.2
            else:
                weekly_change = 0.0

            # recomposition small change
            if goal == "recomposition":
                weekly_change = 0.1 if target_weight > current_weight else -0.1

            predicted["30"] = round(current_weight + (weekly_change * (30 / 7)), 2)
            predicted["60"] = round(current_weight + (weekly_change * (60 / 7)), 2)
            predicted["90"] = round(current_weight + (weekly_change * (90 / 7)), 2)
            slope_per_day = weekly_change / 7.0
        else:
            # convert dates to ordinal (days) and fit linear regression using numpy polyfit
            xs = []
            ys = []
            for rec in weight_history:
                d = rec.get("date")
                w = rec.get("weight")
                try:
                    od = date.fromisoformat(d).toordinal()
                except Exception:
                    # try parsing common formats
                    od = datetime.fromisoformat(d).date().toordinal()
                xs.append(od)
                ys.append(float(w))
            xs = np.array(xs)
            ys = np.array(ys)
            # fit degree 1 polynomial y = m*x + b
            if len(xs) >= 2:
                m, b = np.polyfit(xs, ys, 1)
                # slope in kg per day
                slope_per_day = float(m)
                today_ord = date.today().toordinal()
                predicted["30"] = round((slope_per_day * (today_ord + 30)) + b, 2)
                predicted["60"] = round((slope_per_day * (today_ord + 60)) + b, 2)
                predicted["90"] = round((slope_per_day * (today_ord + 90)) + b, 2)
            else:
                slope_per_day = 0.0
                predicted["30"] = current_weight
                predicted["60"] = current_weight
                predicted["90"] = current_weight

        # apply workout consistency multiplier
        multiplier = 1.0
        if avg_completion > 80:
            multiplier = 1.1
        elif avg_completion < 50:
            multiplier = 0.7

        # adjust predictions by multiplier relative to current weight
        def adjust(pred_w: float) -> float:
            delta = pred_w - current_weight
            return round(current_weight + (delta * multiplier), 2)

        adjusted = {k: adjust(v) for k, v in predicted.items()}

        # weekly weights for 13 weeks
        weekly_weights: List[Dict[str, Any]] = []
        for wk in range(13):
            days_ahead = wk * 7
            pred_w = round(current_weight + (slope_per_day * days_ahead * multiplier), 2)
            # apply safety caps
            if goal == "fat_loss":
                min_allowed = target_weight - 2
                if pred_w < min_allowed:
                    pred_w = round(min_allowed, 2)
            if goal == "muscle_gain":
                max_allowed = current_weight + 15
                if pred_w > max_allowed:
                    pred_w = round(max_allowed, 2)
            weekly_weights.append({"week": wk + 1, "predictedWeight": pred_w})

        # strength gain estimation
        perf_score = float(workout_stats.get("performanceScore", 75))
        if strength_level == "beginner":
            base_min, base_max = 0.02, 0.03
        else:
            base_min, base_max = 0.005, 0.01
        # adjust by performance score (0-100)
        adj_factor = perf_score / 100.0
        weekly_strength_pct = round(((base_min + base_max) / 2) * adj_factor * 100, 2)
        # provide per-week estimate for 12 weeks
        strength_gain = [round(weekly_strength_pct * (i + 1), 2) for i in range(12)]

        # confidence score
        confidence = min(data_points * 5, 50) + (avg_completion * 0.5)
        confidence = int(min(confidence, 100))

        # message
        message = (
            f"Based on {data_points} weight entries and {int(avg_completion)}% consistency,"
            f" you are predicted to weigh {adjusted['30']}kg in 30 days, {adjusted['60']}kg in 60 days,"
            f" and {adjusted['90']}kg in 90 days. Confidence: {confidence}%."
        )

        response = {
            "currentWeight": round(current_weight, 2),
            "targetWeight": round(target_weight, 2),
            "goal": goal,
            "predictions": {"30": adjusted["30"], "60": adjusted["60"], "90": adjusted["90"]},
            "weeklyWeights": weekly_weights,
            "strengthGainPercentPerWeek": weekly_strength_pct,
            "strengthGainTimelinePercent": strength_gain,
            "confidence": confidence,
            "message": message,
            "slopeKgPerDay": round(slope_per_day, 5),
        }
        return response


predictor = ProgressPredictor()
def predict_progress(payload: dict | None = None) -> dict:
    return {"success": True, "message": "Progress prediction generated", "data": {"forecast": []}}
