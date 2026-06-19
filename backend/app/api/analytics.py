"""Analytics endpoints for dashboard."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict
from collections import defaultdict

from app.db.database import get_db
from app.models.models import Prediction
from app.api.deps import get_current_user
from app.models.models import User
from app.schemas.schemas import AnalyticsSummary

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/summary", response_model=AnalyticsSummary)
def get_analytics_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Aggregate stats for the current user's prediction history."""
    preds = (
        db.query(Prediction)
        .filter(Prediction.user_id == current_user.id)
        .order_by(Prediction.created_at)
        .all()
    )

    if not preds:
        return AnalyticsSummary(
            total_predictions=0,
            avg_score=0.0,
            risk_distribution={"Low": 0, "Medium": 0, "High": 0},
            score_trend=[],
            feature_avg_impact={},
            blockchain_verified_count=0,
        )

    total = len(preds)
    avg_score = sum(p.predicted_score for p in preds) / total

    risk_dist: Dict[str, int] = defaultdict(int)
    for p in preds:
        risk_dist[p.risk_category] += 1

    # Score trend (last 20 predictions)
    trend = [
        {
            "date": p.created_at.strftime("%Y-%m-%d %H:%M"),
            "score": p.predicted_score,
            "risk": p.risk_category,
        }
        for p in preds[-20:]
    ]

    # Average feature impact across all predictions
    feature_totals: Dict[str, float] = defaultdict(float)
    feature_counts: Dict[str, int] = defaultdict(int)
    for p in preds:
        if p.shap_values:
            for feat, val in p.shap_values.items():
                feature_totals[feat] += abs(val)
                feature_counts[feat] += 1

    feature_avg = {
        feat: round(feature_totals[feat] / feature_counts[feat], 2)
        for feat in feature_totals
    }

    bc_verified = sum(1 for p in preds if p.blockchain_verified)

    return AnalyticsSummary(
        total_predictions=total,
        avg_score=round(avg_score, 1),
        risk_distribution=dict(risk_dist),
        score_trend=trend,
        feature_avg_impact=feature_avg,
        blockchain_verified_count=bc_verified,
    )


@router.get("/model-info")
def get_model_info(current_user: User = Depends(get_current_user)):
    """Return ML model metadata."""
    from app.services.ml_service import ml_service
    return {
        "features": ml_service.feature_cols,
        "feature_importance": ml_service.feature_importance,
        "metrics": ml_service.meta.get("model_metrics", {}),
        "score_range": ml_service.meta.get("score_range", [300, 900]),
        "risk_categories": ml_service.meta.get("risk_categories", []),
    }
