"""Credit score prediction endpoints."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from loguru import logger

from app.db.database import get_db
from app.models.models import User, Prediction
from app.schemas.schemas import (
    CreditInput, PredictionResponse, PredictionHistory,
    SHAPExplanation, BlockchainInfo,
)
from app.api.deps import get_current_user
from app.services.ml_service import ml_service
from app.services.blockchain_service import blockchain_service

router = APIRouter(prefix="/predictions", tags=["Predictions"])


@router.post("/predict", response_model=PredictionResponse, status_code=201)
def predict_credit_score(
    payload: CreditInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    1. Run ML inference → score + risk category + feature attributions
    2. Store prediction hash on Ganache blockchain
    3. Persist everything to PostgreSQL
    4. Return full response with SHAP explanations and blockchain proof
    """
    input_data = payload.model_dump()

    # ── ML Inference ────────────────────────────────────────────
    try:
        result = ml_service.predict(input_data)
    except Exception as e:
        logger.error(f"ML inference failed: {e}")
        raise HTTPException(status_code=500, detail="ML model error")

    # ── Blockchain Storage ───────────────────────────────────────
    try:
        bc_result = blockchain_service.store_prediction(
            result["prediction_hash"],
            result["predicted_score"],
            result["risk_category"],
        )
    except Exception as e:
        logger.warning(f"Blockchain storage failed: {e}")
        bc_result = {"tx_hash": None, "block_number": None, "verified": False, "network": "unavailable"}

    # ── Persist to DB ────────────────────────────────────────────
    db_pred = Prediction(
        user_id=current_user.id,
        **{k: v for k, v in input_data.items()},
        predicted_score=result["predicted_score"],
        risk_category=result["risk_category"],
        confidence=result["confidence"],
        shap_values=result["shap_values"],
        feature_contributions=result["shap_values"],
        prediction_hash=result["prediction_hash"],
        blockchain_tx_hash=bc_result.get("tx_hash"),
        blockchain_verified=bc_result.get("verified", False),
        block_number=bc_result.get("block_number"),
    )
    db.add(db_pred)
    db.commit()
    db.refresh(db_pred)

    # ── Build SHAP explanations list ────────────────────────────
    shap_list = ml_service.build_shap_explanations(result["shap_values"])

    # ── Score breakdown for gauge chart ─────────────────────────
    score_breakdown = {
        "payment_history_impact": abs(result["shap_values"].get("payment_history", 0)),
        "income_impact": abs(result["shap_values"].get("annual_income", 0)),
        "credit_history_impact": abs(result["shap_values"].get("credit_history_length", 0)),
        "debt_burden_impact": abs(result["shap_values"].get("debt_to_income", 0)),
        "utilization_impact": abs(result["shap_values"].get("credit_utilization", 0)),
    }

    return PredictionResponse(
        id=db_pred.id,
        predicted_score=result["predicted_score"],
        risk_category=result["risk_category"],
        confidence=result["confidence"],
        score_breakdown=score_breakdown,
        shap_explanations=[SHAPExplanation(**s) for s in shap_list],
        blockchain=BlockchainInfo(
            tx_hash=bc_result.get("tx_hash"),
            block_number=bc_result.get("block_number"),
            prediction_hash=result["prediction_hash"],
            verified=bc_result.get("verified", False),
            network=bc_result.get("network", "unknown"),
        ),
        created_at=db_pred.created_at,
        input_features=input_data,
    )


@router.get("/history", response_model=List[PredictionHistory])
def get_history(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return paginated prediction history for the current user."""
    preds = (
        db.query(Prediction)
        .filter(Prediction.user_id == current_user.id)
        .order_by(Prediction.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [PredictionHistory.model_validate(p) for p in preds]


@router.get("/{prediction_id}", response_model=PredictionResponse)
def get_prediction(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch a single prediction by ID."""
    pred = (
        db.query(Prediction)
        .filter(Prediction.id == prediction_id, Prediction.user_id == current_user.id)
        .first()
    )
    if not pred:
        raise HTTPException(status_code=404, detail="Prediction not found")

    shap_list = ml_service.build_shap_explanations(pred.shap_values or {})
    input_features = {
        "age": pred.age, "annual_income": pred.annual_income,
        "employment_status": pred.employment_status, "loan_amount": pred.loan_amount,
        "debt_to_income": pred.debt_to_income, "credit_history_length": pred.credit_history_length,
        "payment_history": pred.payment_history, "num_open_accounts": pred.num_open_accounts,
        "num_credit_inquiries": pred.num_credit_inquiries, "credit_utilization": pred.credit_utilization,
    }
    return PredictionResponse(
        id=pred.id,
        predicted_score=pred.predicted_score,
        risk_category=pred.risk_category,
        confidence=pred.confidence or 0.0,
        score_breakdown={},
        shap_explanations=[SHAPExplanation(**s) for s in shap_list],
        blockchain=BlockchainInfo(
            tx_hash=pred.blockchain_tx_hash,
            block_number=pred.block_number,
            prediction_hash=pred.prediction_hash,
            verified=pred.blockchain_verified,
        ),
        created_at=pred.created_at,
        input_features=input_features,
    )


@router.get("/{prediction_id}/verify-blockchain")
def verify_on_chain(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Re-verify a prediction against the blockchain ledger."""
    pred = db.query(Prediction).filter(
        Prediction.id == prediction_id, Prediction.user_id == current_user.id
    ).first()
    if not pred:
        raise HTTPException(status_code=404, detail="Prediction not found")

    on_chain = blockchain_service.verify_prediction(pred.prediction_hash or "")
    return {
        "prediction_id": prediction_id,
        "prediction_hash": pred.prediction_hash,
        "stored_tx_hash": pred.blockchain_tx_hash,
        "on_chain_data": on_chain,
        "verified": on_chain is not None,
    }
