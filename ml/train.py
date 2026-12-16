import numpy as np
import pandas as pd
import pickle
from xgboost import XGBRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error

np.random.seed(42)
N = 5000

age = np.random.randint(18, 80, N)
gender = np.random.randint(0, 2, N)           # 0=female, 1=male
height_cm = np.random.randint(150, 200, N)
weight_kg = np.random.randint(45, 130, N)
bmi = weight_kg / ((height_cm / 100) ** 2)
smoker = np.random.randint(0, 4, N)           # 0=never,1=former,2=occasional,3=daily
alcohol = np.random.randint(0, 4, N)          # 0=never,1=occasionally,2=weekly,3=daily
exercise = np.random.randint(0, 4, N)         # 0=none,1=1-2/wk,2=3-4/wk,3=5+/wk
diet = np.random.randint(0, 4, N)             # 0=poor,1=balanced,2=healthy,3=vegan
sleep_hours = np.random.randint(4, 10, N)
stress = np.random.randint(0, 4, N)           # 0=low,1=moderate,2=high,3=severe
family_history = np.random.randint(0, 2, N)   # 0=none,1=has history
existing_conditions = np.random.randint(0, 2, N)

# Risk score formula based on health factors
risk = (
    age * 0.4
    + bmi * 0.6
    + smoker * 6
    + alcohol * 3
    + (3 - exercise) * 4
    + (3 - diet) * 3
    + (7 - np.clip(sleep_hours, 4, 10)) * 2
    + stress * 5
    + family_history * 8
    + existing_conditions * 10
    + np.random.normal(0, 5, N)
)

# Normalize to 0-100
risk = np.clip((risk - risk.min()) / (risk.max() - risk.min()) * 100, 0, 100)

df = pd.DataFrame({
    "age": age, "gender": gender, "height_cm": height_cm, "weight_kg": weight_kg,
    "bmi": bmi, "smoker": smoker, "alcohol": alcohol, "exercise": exercise,
    "diet": diet, "sleep_hours": sleep_hours, "stress": stress,
    "family_history": family_history, "existing_conditions": existing_conditions,
    "risk_score": risk,
})

FEATURES = ["age", "gender", "height_cm", "weight_kg", "bmi", "smoker",
            "alcohol", "exercise", "diet", "sleep_hours", "stress",
            "family_history", "existing_conditions"]

X = df[FEATURES]
y = df["risk_score"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = XGBRegressor(n_estimators=200, max_depth=6, learning_rate=0.05, random_state=42)
model.fit(X_train, y_train)

preds = model.predict(X_test)
print(f"MAE: {mean_absolute_error(y_test, preds):.2f}")

with open("model.pkl", "wb") as f:
    pickle.dump({"model": model, "features": FEATURES}, f)

print("Model saved to model.pkl")
