"""ORM models for Users and Predictions."""
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    email = Column(String(128), unique=True, index=True, nullable=False)
    hashed_password = Column(String(256), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    predictions = relationship("Prediction", back_populates="user", lazy="dynamic")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Input features
    age = Column(Integer, nullable=False)
    annual_income = Column(Float, nullable=False)
    employment_status = Column(String(32), nullable=False)
    loan_amount = Column(Float, nullable=False)
    debt_to_income = Column(Float, nullable=False)
    credit_history_length = Column(Integer, nullable=False)
    payment_history = Column(Float, nullable=False)
    num_open_accounts = Column(Integer, nullable=False)
    num_credit_inquiries = Column(Integer, nullable=False)
    credit_utilization = Column(Float, nullable=False)

    # Prediction outputs
    predicted_score = Column(Integer, nullable=False)
    risk_category = Column(String(16), nullable=False)
    confidence = Column(Float, nullable=True)

    # SHAP / feature explanation
    shap_values = Column(JSON, nullable=True)  # {feature: impact}
    feature_contributions = Column(JSON, nullable=True)

    # Blockchain
    prediction_hash = Column(String(128), nullable=True)
    blockchain_tx_hash = Column(String(128), nullable=True)
    blockchain_verified = Column(Boolean, default=False)
    block_number = Column(Integer, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="predictions")
