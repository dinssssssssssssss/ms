from pathlib import Path

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

app = FastAPI(title="MODSPORTS - Prediksi (Logistic Regression)")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

CSV_PATH = Path(__file__).parent / "data_atlet.csv"
FEATURES = ["speed", "agility", "power", "endurance", "serve_accuracy", "return_accuracy"]
TARGET = "status"
ORDER = ["Beginner", "Intermediate", "Advance", "Elite"]  # urutan tampil kelas

model = None
class_names = None


@app.post("/train")
def train_model():
    global model, class_names

    df = pd.read_csv(CSV_PATH)
    df = df.dropna(subset=FEATURES + [TARGET])

    X = df[FEATURES]
    y = df[TARGET]

    if y.nunique() < 2:
        raise HTTPException(status_code=400, detail="Dataset harus memiliki minimal dua kelas.")
    if y.value_counts().min() < 2:
        raise HTTPException(status_code=400, detail="Setiap kelas perlu minimal dua sampel untuk split ini.")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000))
    model.fit(X_train, y_train)

    pred = model.predict(X_test)
    probabilities = model.predict_proba(X_test)
    raw = model.classes_.tolist()
    class_names = [c for c in ORDER if c in raw] + [c for c in raw if c not in ORDER]

    # Koefisien (data sudah di-standardisasi, jadi bisa dibandingkan antar fitur)
    coef = model.named_steps["logisticregression"].coef_
    if coef.shape[0] == 1:  # kasus 2 kelas: sklearn hanya menyimpan 1 baris
        coef = np.vstack([-coef[0], coef[0]])
    coefficients = {
        str(c): {f: float(v) for f, v in zip(FEATURES, row)} for c, row in sorted(zip(raw, coef), key=lambda t: class_names.index(t[0]))
    }

    return {
        "classes": class_names,
        "features": FEATURES,
        "n_train": len(X_train),
        "n_test": len(X_test),
        "accuracy": float(accuracy_score(y_test, pred)),
        "macro_f1": float(f1_score(y_test, pred, average="macro")),
        "confusion_matrix": confusion_matrix(y_test, pred, labels=class_names).tolist(),
        "classification_report": classification_report(
            y_test, pred, labels=class_names, output_dict=True, zero_division=0
        ),
        "coefficients": coefficients,
        "sample_predictions": [
            {
                "actual": str(actual),
                "predicted": str(predicted),
                "probabilities": {str(cls): float(dict(zip(raw, row))[cls]) for cls in class_names},
            }
            for actual, predicted, row in zip(y_test.tolist(), pred.tolist(), probabilities)
        ],
    }


class AthleteInput(BaseModel):
    speed: float
    agility: float
    power: float
    endurance: float
    serve_accuracy: float
    return_accuracy: float


@app.post("/predict")
def predict_athlete(athlete: AthleteInput):
    if model is None:
        raise HTTPException(status_code=400, detail="Jalankan /train terlebih dahulu.")

    X_new = pd.DataFrame([athlete.model_dump()], columns=FEATURES)
    predicted = model.predict(X_new)[0]
    probabilities = model.predict_proba(X_new)[0]

    return {
        "predicted_class": str(predicted),
        "probabilities": {str(c): float(dict(zip(model.classes_.tolist(), probabilities))[c]) for c in class_names},
    }
