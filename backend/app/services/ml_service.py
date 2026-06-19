"""
ML inference service — loads models once at startup, serves predictions.
Uses pandas DataFrames so sklearn feature-name checks pass cleanly.
"""
import os, json, hashlib
import numpy as np
import pandas as pd
import joblib
from typing import Dict, List
from loguru import logger

from app.core.config import settings


class MLService:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._loaded = False
        return cls._instance

    # ── Load ─────────────────────────────────────────────────────
    def load(self):
        if self._loaded:
            return
        path = settings.ML_MODELS_PATH
        logger.info(f"Loading ML models from {path}")
        self.regressor   = joblib.load(os.path.join(path, "credit_score_regressor.pkl"))
        self.classifier  = joblib.load(os.path.join(path, "credit_risk_classifier.pkl"))
        self.label_enc   = joblib.load(os.path.join(path, "label_encoder.pkl"))
        with open(os.path.join(path, "metadata.json")) as f:
            self.meta = json.load(f)
        self.feature_cols       = self.meta["feature_cols"]
        self.feature_importance = self.meta["feature_importance"]
        self._loaded = True
        logger.info("ML models loaded successfully")

    # ── Encode ───────────────────────────────────────────────────
    def _encode(self, data: dict) -> pd.DataFrame:
        row = {k: data[k] for k in self.feature_cols}
        row["employment_status"] = int(self.label_enc.transform([row["employment_status"]])[0])
        return pd.DataFrame([row], columns=self.feature_cols)

    # ── Predict ──────────────────────────────────────────────────
    def predict(self, data: dict) -> Dict:
        X = self._encode(data)

        raw_score       = self.regressor.predict(X)[0]
        predicted_score = int(np.clip(raw_score, 300, 900))

        risk_category  = self.classifier.predict(X)[0]
        risk_proba     = self.classifier.predict_proba(X)[0]
        class_idx      = list(self.classifier.classes_).index(risk_category)
        confidence     = float(risk_proba[class_idx])

        shap_values    = self._feature_attribution(data, predicted_score)
        prediction_hash = self._hash(data, predicted_score, risk_category)

        return {
            "predicted_score": predicted_score,
            "risk_category":   risk_category,
            "confidence":      confidence,
            "shap_values":     shap_values,
            "prediction_hash": prediction_hash,
        }

    # ── Feature attribution (SHAP-style) ─────────────────────────
    def _feature_attribution(self, data: dict, score: int) -> Dict[str, float]:
        

        ranges = {
            "age":                   (18, 75),
            "annual_income":         (300_000, 5_000_000),    # ₹3L – ₹50L
            "employment_status":     (0, 1),
            "loan_amount":           (25_000, 5_000_000),      # ₹25K – ₹50L
            "debt_to_income":        (0.0, 1.0),
            "credit_history_length": (0, 30),
            "payment_history":       (0.0, 1.0),
            "num_open_accounts":     (0, 20),
            "num_credit_inquiries":  (0, 20),
            "credit_utilization":    (0.0, 1.0),
        }
        feature_direction = {
        "age": 1,
        "annual_income": 1,
        "employment_status": 1,
        "credit_history_length": 1,
        "payment_history": 1,
        "num_open_accounts": 1,

        # Features where HIGHER values are BAD
        "loan_amount": -1,
        "debt_to_income": -1,
        "num_credit_inquiries": -1,
        "credit_utilization": -1,
        }

        attributions = {}
        for feat in self.feature_cols:
            importance = self.feature_importance.get(feat, 0.0)

            lo, hi = ranges.get(feat, (0, 1))

            raw = data.get(feat, 0)

            if feat == "employment_status":
                raw = float(self.label_enc.transform([raw])[0])

            norm = (float(raw) - lo) / max(hi - lo, 1e-9)

            norm = np.clip(norm, 0, 1)

            impact = (
                importance
                * (norm - 0.5)
                * feature_direction[feat]
                * 100
            )

            attributions[feat] = round(float(impact), 2)
        return attributions

    # ── Hash ─────────────────────────────────────────────────────
    @staticmethod
    def _hash(data: dict, score: int, risk: str) -> str:
        payload = json.dumps({**data, "score": score, "risk": risk}, sort_keys=True)
        return hashlib.sha256(payload.encode()).hexdigest()

    # ── Human-readable explanations ───────────────────────────────
    def build_shap_explanations(self, shap_values: Dict[str, float]) -> List[Dict]:
        labels = {
            "payment_history":       "On-time payment track record",
            "annual_income":         "Annual income level",
            "credit_history_length": "Length of credit history",
            "age":                   "Applicant age and experience",
            "num_open_accounts":     "Number of active credit accounts",
            "debt_to_income":        "Debt relative to income",
            "num_credit_inquiries":  "Recent hard credit inquiries",
            "credit_utilization":    "Credit utilization ratio",
            "loan_amount":           "Requested loan size",
            "employment_status":     "Employment stability",
        }
        return [
            {
                "feature":     feat,
                "impact":      impact,
                "direction":   "positive" if impact >= 0 else "negative",
                "description": labels.get(feat, feat),
            }
            for feat, impact in sorted(shap_values.items(), key=lambda x: abs(x[1]), reverse=True)
        ]


ml_service = MLService()
