"""Pydantic v2 schemas for request/response validation."""
from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional, Dict, List
from datetime import datetime


# ── Auth ────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=64)
    email: EmailStr
    password: str = Field(..., min_length=8)


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class LoginRequest(BaseModel):
    username: str
    password: str


# ── Credit Prediction Input ──────────────────────────────────────
class CreditInput(BaseModel):
    age: int = Field(..., ge=18, le=100, description="Applicant age")
    annual_income: float = Field(..., gt=0, description="Annual income in INR")
    employment_status: str = Field(..., description="employed|self_employed|unemployed|retired")
    loan_amount: float = Field(..., gt=0, description="Requested loan amount")
    debt_to_income: float = Field(..., ge=0, le=1, description="Debt-to-income ratio (0–1)")
    credit_history_length: int = Field(..., ge=0, le=50, description="Years of credit history")
    payment_history: float = Field(..., ge=0, le=1, description="On-time payment rate (0–1)")
    num_open_accounts: int = Field(..., ge=0, le=50)
    num_credit_inquiries: int = Field(..., ge=0, le=20)
    credit_utilization: float = Field(..., ge=0, le=1, description="Credit utilization rate (0–1)")

    @field_validator("employment_status")
    @classmethod
    def validate_employment(cls, v: str) -> str:
        allowed = {"employed", "self_employed", "unemployed", "retired"}
        if v.lower() not in allowed:
            raise ValueError(f"employment_status must be one of {allowed}")
        return v.lower()


# ── Prediction Response ──────────────────────────────────────────
class SHAPExplanation(BaseModel):
    feature: str
    impact: float
    direction: str  # "positive" | "negative"
    description: str


class BlockchainInfo(BaseModel):
    tx_hash: Optional[str] = None
    block_number: Optional[int] = None
    prediction_hash: Optional[str] = None
    verified: bool = False
    network: str = "Ganache (local)"


class PredictionResponse(BaseModel):
    id: int
    predicted_score: int
    risk_category: str
    confidence: float
    score_breakdown: Dict[str, float]
    shap_explanations: List[SHAPExplanation]
    blockchain: BlockchainInfo
    created_at: datetime
    input_features: Dict

    model_config = {"from_attributes": True}


class PredictionHistory(BaseModel):
    id: int
    predicted_score: int
    risk_category: str
    confidence: float
    blockchain_verified: bool
    blockchain_tx_hash: Optional[str]
    created_at: datetime
    age: int
    annual_income: float
    employment_status: str

    model_config = {"from_attributes": True}


# ── Analytics ────────────────────────────────────────────────────
class AnalyticsSummary(BaseModel):
    total_predictions: int
    avg_score: float
    risk_distribution: Dict[str, int]
    score_trend: List[Dict]
    feature_avg_impact: Dict[str, float]
    blockchain_verified_count: int
