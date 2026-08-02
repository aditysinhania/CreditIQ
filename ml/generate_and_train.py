"""
Credit Scoring System — Dataset Generation & Model Training
Run: python generate_and_train.py   (from the ml/ directory)
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    accuracy_score, mean_absolute_error, mean_squared_error, r2_score, classification_report
)
import joblib, json, os

np.random.seed(42)
# Sized for Render free-tier build memory (override with CREDITIQ_TRAIN_N)
N = int(os.environ.get("CREDITIQ_TRAIN_N", "5000"))

print("=" * 60)
print("  CREDIT SCORING — ML PIPELINE")
print("=" * 60)

# ── 1. Generate dataset ──────────────────────────────────────────
age                  = np.random.randint(18, 75, N)
# Annual income in INR — lognormal(14.5, 0.55) centers around ₹2,000,000 (₹20 lakh),
# spanning roughly ₹3 lakh (entry-level) to ₹50 lakh+ (senior/high-income), matching
# realistic Indian salary distributions across employment types.
annual_income        = np.random.lognormal(14.5, 0.55, N).astype(int)
employment_status    = np.random.choice(
    ['employed', 'self_employed', 'unemployed', 'retired'], N,
    p=[0.55, 0.20, 0.15, 0.10]
)
# Loan amount in INR — lognormal(13, 0.8) centers around ₹4.4 lakh, spanning small
# personal loans (~₹50,000) to large loans (~₹50 lakh+).
loan_amount          = np.random.lognormal(13, 0.8, N).astype(int)
debt_to_income       = np.random.uniform(0, 0.8, N)
credit_history_length = np.random.randint(0, 30, N)
payment_history      = np.random.uniform(0, 1, N)
num_open_accounts    = np.random.randint(0, 20, N)
num_credit_inquiries = np.random.randint(0, 10, N)
credit_utilization   = np.random.uniform(0, 1, N)

emp_map    = {'employed': 1.0, 'self_employed': 0.8, 'retired': 0.7, 'unemployed': 0.3}
emp_factor = np.array([emp_map[e] for e in employment_status])

loan_to_income = loan_amount / np.maximum(annual_income, 1)

score = np.full(N, 650.0)

# Positive factors

score += (payment_history - 0.80) * 400
score += np.clip(credit_history_length / 20, 0, 1) * 100
score += np.clip(annual_income / 2_000_000, 0, 1) * 80
score += (emp_factor - 0.5) * 60
score += np.clip((age - 18) / 50, 0, 1) * 40
score += np.clip(num_open_accounts / 10, 0, 1) * 30

# Negative factors

score -= credit_utilization * 150
score -= debt_to_income * 140
score -= num_credit_inquiries * 10
score -= np.clip(loan_to_income, 0, 5) * 40

# Severe risk penalties
score -= np.where(payment_history < 0.50, 100, 0)
score -= np.where(credit_utilization > 0.90, 100, 0)
score -= np.where(debt_to_income > 0.80, 100, 0)
score -= np.where(num_credit_inquiries > 10, 80, 0)
score -= np.where(loan_to_income > 3, 80, 0)

score += np.where(payment_history > 0.95, 50, 0)
score += np.where(
    (credit_utilization < 0.20) &
    (debt_to_income < 0.30),
    40,
    0
)

score += np.random.normal(0, 5, N)

score += np.where(
    (payment_history >= 0.75) &
    (credit_utilization <= 0.60) &
    (debt_to_income <= 0.50),
    50,
    0
)

score = np.clip(score, 300, 900).astype(int)

def to_risk(s):
    if s >= 750:
        return "Low"

    if s >= 600:
        return "Medium"

    return "High"

risk_category = np.array([to_risk(s) for s in score])

df = pd.DataFrame({
    'age': age, 'annual_income': annual_income,
    'employment_status': employment_status, 'loan_amount': loan_amount,
    'debt_to_income': debt_to_income.round(4), 'credit_history_length': credit_history_length,
    'payment_history': payment_history.round(4), 'num_open_accounts': num_open_accounts,
    'num_credit_inquiries': num_credit_inquiries, 'credit_utilization': credit_utilization.round(4),
    'credit_score': score, 'risk_category': risk_category,
})

os.makedirs('data',   exist_ok=True)
os.makedirs('models', exist_ok=True)
df.to_csv('data/credit_data.csv', index=False)
print(f"\n[DATA] {df.shape[0]} rows | score {df.credit_score.min()}–{df.credit_score.max()}")
print(df.risk_category.value_counts().to_string())

# ── 2. Feature engineering ───────────────────────────────────────
FEATURES = ['age', 'annual_income', 'employment_status', 'loan_amount', 'debt_to_income',
            'credit_history_length', 'payment_history', 'num_open_accounts',
            'num_credit_inquiries', 'credit_utilization']

X = df[FEATURES].copy()
le = LabelEncoder()
X['employment_status'] = le.fit_transform(X['employment_status'])
y_score = df['credit_score']
y_risk  = df['risk_category']

Xtr, Xte, ytr, yte       = train_test_split(X, y_score, test_size=0.2, random_state=42)
Xtr_c, Xte_c, ytr_c, yte_c = train_test_split(X, y_risk, test_size=0.2, random_state=42)

# ── 3. Regressor ─────────────────────────────────────────────────
print("\n[TRAIN] RandomForestRegressor …")
# n_jobs=1 avoids OOM on Render free builders; raise locally via CREDITIQ_RF_JOBS
_jobs = int(os.environ.get("CREDITIQ_RF_JOBS", "1"))
_trees = int(os.environ.get("CREDITIQ_RF_TREES", "100"))
reg = RandomForestRegressor(n_estimators=_trees, max_depth=15, min_samples_leaf=5,
                             random_state=42, n_jobs=_jobs)
reg.fit(Xtr, ytr)
preds = np.clip(reg.predict(Xte), 300, 900).astype(int)
mae  = mean_absolute_error(yte, preds)
rmse = np.sqrt(mean_squared_error(yte, preds))
r2   = r2_score(yte, preds)
print(f"  MAE={mae:.2f}  RMSE={rmse:.2f}  R²={r2:.4f}")

# ── 4. Classifier ────────────────────────────────────────────────
print("\n[TRAIN] RandomForestClassifier …")
clf = RandomForestClassifier(n_estimators=_trees, max_depth=15, min_samples_leaf=5,
                              random_state=42, n_jobs=_jobs)
clf.fit(Xtr_c, ytr_c)
acc = accuracy_score(yte_c, clf.predict(Xte_c))
print(f"  Accuracy={acc:.4f}")
print(classification_report(yte_c, clf.predict(Xte_c)))

# ── 5. Save ──────────────────────────────────────────────────────
joblib.dump(reg, 'models/credit_score_regressor.pkl')
joblib.dump(clf, 'models/credit_risk_classifier.pkl')
joblib.dump(le,  'models/label_encoder.pkl')

feat_imp = dict(zip(FEATURES, reg.feature_importances_.round(6).tolist()))
meta = {
    'feature_cols':       FEATURES,
    'feature_importance': feat_imp,
    'employment_classes': le.classes_.tolist(),
    'score_range':        [300, 900],
    'risk_categories':    ['Low', 'Medium', 'High'],
    'model_metrics': {
        'regressor_mae':          float(mae),
        'regressor_rmse':         float(rmse),
        'regressor_r2':           float(r2),
        'classifier_accuracy':    float(acc),
    },
    'score_thresholds': {'Low': 750, 'Medium': 600},
}
json.dump(meta, open('models/metadata.json', 'w'), indent=2)

print("\n[DONE] All models saved to models/")
print(f"  Top features: {sorted(feat_imp.items(), key=lambda x:-x[1])[:3]}")
