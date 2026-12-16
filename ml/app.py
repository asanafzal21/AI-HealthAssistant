import pickle
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

with open("model.pkl", "rb") as f:
    saved = pickle.load(f)
    model = saved["model"]
    FEATURES = saved["features"]

GENDER_MAP = {"female": 0, "male": 1, "other": 0}
SMOKER_MAP = {"never": 0, "former": 1, "occasional": 2, "daily": 3}
ALCOHOL_MAP = {"never": 0, "occasionally": 1, "weekly": 2, "daily": 3}
EXERCISE_MAP = {"none": 0, "1-2 times/week": 1, "3-4 times/week": 2, "5+ times/week": 3}
DIET_MAP = {"poor": 0, "balanced": 1, "healthy": 2, "vegan": 3}
STRESS_MAP = {"low": 0, "moderate": 1, "high": 2, "severe": 3}

FAMILY_CONDITIONS = ["Diabetes", "Hypertension", "Heart Disease", "Cancer", "Stroke"]

def risk_level(score):
    if score >= 75: return "Very High"
    if score >= 55: return "High"
    if score >= 35: return "Moderate"
    return "Low"

def parse_input(data):
    height_cm = float(data.get("height_cm", 170))
    weight_kg = float(data.get("weight_kg", 70))
    bmi = weight_kg / ((height_cm / 100) ** 2)

    family_history = data.get("family_history", [])
    has_family = 1 if any(c in family_history for c in FAMILY_CONDITIONS) else 0

    existing = data.get("existing_conditions", "")
    has_existing = 1 if existing and existing.strip() else 0

    return [
        float(data.get("age", 30)),
        GENDER_MAP.get(data.get("gender", "female"), 0),
        height_cm,
        weight_kg,
        bmi,
        SMOKER_MAP.get(data.get("smoker", "never"), 0),
        ALCOHOL_MAP.get(data.get("alcohol", "occasionally"), 1),
        EXERCISE_MAP.get(data.get("exercise", "1-2 times/week"), 1),
        DIET_MAP.get(data.get("diet", "balanced"), 1),
        float(data.get("sleep_hours", 7)),
        STRESS_MAP.get(data.get("stress", "moderate"), 1),
        has_family,
        has_existing,
    ]

@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json()
        features = np.array([parse_input(data)])
        score = float(np.clip(model.predict(features)[0], 0, 100))
        return jsonify({
            "risk_score": round(score, 1),
            "risk_level": risk_level(score),
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

if __name__ == "__main__":
    app.run(port=5000, debug=False)
