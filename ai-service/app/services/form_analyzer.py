from __future__ import annotations

from typing import List, Tuple, Dict, Any
import numpy as np


def calculate_angle(a: Tuple[float, float], b: Tuple[float, float], c: Tuple[float, float]) -> float:
    a = np.array(a, dtype=float)
    b = np.array(b, dtype=float)
    c = np.array(c, dtype=float)
    ba = a - b
    bc = c - b
    denom = (np.linalg.norm(ba) * np.linalg.norm(bc)) + 1e-8
    cos_angle = float(np.dot(ba, bc) / denom)
    cos_angle = max(min(cos_angle, 1.0), -1.0)
    angle = float(np.degrees(np.arccos(cos_angle)))
    return angle


class FormAnalyzer:
    def analyze(self, exercise_name: str, keypoints: List[Dict[str, Any]]) -> Dict[str, Any]:
        ex = (exercise_name or "").lower()
        feedback: List[str] = []
        corrections: List[str] = []
        angles: Dict[str, float] = {}
        score = 100

        def kp(idx: int) -> Tuple[float, float]:
            try:
                p = keypoints[idx]
                return (float(p.get("x", 0.0)), float(p.get("y", 0.0)))
            except Exception:
                return (0.0, 0.0)

        # Squat analysis
        if any(k in ex for k in ("squat",)):
            hip = kp(24)
            knee = kp(26)
            ankle = kp(28)
            shoulder = kp(12)

            knee_angle = calculate_angle(hip, knee, ankle)
            hip_angle = calculate_angle(shoulder, hip, knee)
            back_angle = calculate_angle(shoulder, hip, knee)  # proxy for forward lean

            angles.update({"knee": knee_angle, "hip": hip_angle, "back": back_angle})

            # knee angle good if between 80-100
            if 80 <= knee_angle <= 100:
                feedback.append(f"Knee angle {knee_angle:.1f}° — good depth.")
            elif knee_angle < 80:
                feedback.append(f"Knee angle {knee_angle:.1f}° — not deep enough.")
                corrections.append("Descend deeper, hinge at hips to reach ~90° knee angle.")
                score -= 15
            else:
                feedback.append(f"Knee angle {knee_angle:.1f}° — too shallow or extended.")
                corrections.append("Increase depth and ensure knees track toes.")
                score -= 10

            # hip angle good 80-95
            if 80 <= hip_angle <= 95:
                feedback.append(f"Hip angle {hip_angle:.1f}° — hips hinge well.")
            else:
                feedback.append(f"Hip angle {hip_angle:.1f}° — adjust hip hinge.")
                corrections.append("Push hips back and maintain hinge at top of movement.")
                score -= 10

            # back angle: lower is better (less forward lean). Use back_angle as proxy.
            if back_angle < 45:
                feedback.append(f"Back lean {back_angle:.1f}° — good posture.")
            else:
                feedback.append(f"Back lean {back_angle:.1f}° — too much forward lean.")
                corrections.append("Keep chest up and brace core to reduce forward lean.")
                score -= 20

        # Push up analysis
        elif any(k in ex for k in ("push up", "pushup", "push-up")):
            shoulder = kp(12)
            elbow = kp(14)
            wrist = kp(16)
            hip = kp(24)
            ankle = kp(28)

            elbow_angle = calculate_angle(shoulder, elbow, wrist)
            body_line = calculate_angle(shoulder, hip, ankle)

            angles.update({"elbow": elbow_angle, "body_line": body_line})

            if 80 <= elbow_angle <= 100:
                feedback.append(f"Elbow angle {elbow_angle:.1f}° — good depth at bottom.")
            else:
                feedback.append(f"Elbow angle {elbow_angle:.1f}° — adjust depth to ~90°.")
                corrections.append("Lower chest until elbows reach ~90°, keep elbows tucked slightly.")
                score -= 20

            if body_line >= 160:
                feedback.append("Good body alignment from shoulders to ankles.")
            else:
                feedback.append("Hips sagging or piking; maintain a straight line.")
                corrections.append("Brace core and keep body straight from shoulders to heels.")
                score -= 15

        # Deadlift analysis
        elif any(k in ex for k in ("deadlift", "romanian")):
            shoulder = kp(12)
            hip = kp(24)
            knee = kp(26)
            ankle = kp(28)

            back_angle = calculate_angle(shoulder, hip, knee)
            # proxy bar path: distance from hip to wrist (lower is better)
            wrist = kp(16)
            hip_to_wrist = np.linalg.norm(np.array(hip) - np.array(wrist))

            angles.update({"back": back_angle, "hip_wrist_dist": float(hip_to_wrist)})

            if back_angle < 30:
                feedback.append(f"Back angle {back_angle:.1f}° — neutral spine maintained.")
            else:
                feedback.append(f"Back angle {back_angle:.1f}° — reduce lumbar flexion/extension.")
                corrections.append("Keep chest up and hinge at hips to protect lower back.")
                score -= 20

            if hip_to_wrist < 0.3:
                feedback.append("Bar path appears close to the body — good.")
            else:
                feedback.append("Bar path seems away from the body; keep bar close to shins/thighs.")
                corrections.append("Pull the bar vertically and keep it close to your legs.")
                score -= 10

        else:
            # default guidance
            feedback = [
                "Keep your core engaged",
                "Maintain controlled breathing",
                "Focus on full range of motion",
            ]
            corrections = []
            score = 75

        score = max(0, min(100, int(score)))
        is_good = score >= 70

        return {
            "formScore": score,
            "feedback": feedback,
            "corrections": corrections,
            "isGoodForm": is_good,
            "angles": angles,
        }


form_analyzer = FormAnalyzer()

