import React, { useEffect, useState } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { Shield, CheckCircle, AlertTriangle, XCircle, ArrowLeft, ExternalLink, Copy } from 'lucide-react'
import toast from 'react-hot-toast'
import { predictAPI } from '../utils/api'
import { getRiskColor, formatCurrency, formatPercent, truncateHash } from '../utils/helpers'
import ScoreGauge from '../components/charts/ScoreGauge'
import ShapChart from '../components/charts/ShapChart'

const RiskIcon = ({ risk }) => {
  if (risk === 'Low')    return <CheckCircle size={20} className="text-success" />
  if (risk === 'Medium') return <AlertTriangle size={20} className="text-warning" />
  return <XCircle size={20} className="text-danger" />
}

export default function ResultPage() {
  const { id } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [result, setResult] = useState(state?.result || null)
  const [loading, setLoading] = useState(!state?.result)

  useEffect(() => {
    if (!state?.result) {
      predictAPI.getById(id)
        .then(r => setResult(r.data))
        .catch(() => { toast.error('Could not load result'); navigate('/history') })
        .finally(() => setLoading(false))
    }
  }, [id])

  const copy = (text) => { navigator.clipboard.writeText(text); toast.success('Copied!') }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <span className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  )
  if (!result) return null

  const risk = result.risk_category
  const rc = getRiskColor(risk)
  const bc = result.blockchain

  const inputLabels = {
    age: 'Age', annual_income: 'Annual Income', employment_status: 'Employment',
    loan_amount: 'Loan Amount', debt_to_income: 'Debt-to-Income',
    credit_history_length: 'Credit History (yrs)', payment_history: 'Payment Rate',
    num_open_accounts: 'Open Accounts', num_credit_inquiries: 'Inquiries',
    credit_utilization: 'Utilization Rate',
  }

  return (
    <div className="max-w-4xl mx-auto animate-slide-up space-y-6">
      {/* Back */}
      <button onClick={() => navigate('/predict')} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm transition-colors">
        <ArrowLeft size={16} /> New Prediction
      </button>

      {/* Score hero card */}
      <div className={`card border ${rc.border} ${rc.bg}`}>
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="flex-shrink-0">
            <ScoreGauge score={result.predicted_score} />
          </div>
          <div className="flex-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-3">
              <RiskIcon risk={risk} />
              <span className={`text-lg font-bold ${rc.text}`}>{risk} Risk</span>
            </div>
            <p className="text-slate-300 text-sm mb-4">
              Your predicted credit score is <span className="font-bold text-white">{result.predicted_score}</span>.
              Model confidence: <span className="font-semibold text-white">{(result.confidence * 100).toFixed(1)}%</span>
            </p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <div className="bg-surface rounded-xl px-4 py-2 text-center">
                <div className="text-xs text-slate-500 mb-0.5">Score Range</div>
                <div className="font-bold text-white text-sm">300 – 900</div>
              </div>
              <div className="bg-surface rounded-xl px-4 py-2 text-center">
                <div className="text-xs text-slate-500 mb-0.5">Your Score</div>
                <div className={`font-bold text-sm ${rc.text}`}>{result.predicted_score}</div>
              </div>
              <div className="bg-surface rounded-xl px-4 py-2 text-center">
                <div className="text-xs text-slate-500 mb-0.5">Confidence</div>
                <div className="font-bold text-white text-sm">{(result.confidence * 100).toFixed(1)}%</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SHAP explanations */}
      <div className="card">
        <h2 className="text-base font-bold text-white mb-1">AI Explanation (SHAP)</h2>
        <p className="text-slate-400 text-sm mb-5">What factors most influenced your score</p>
        <ShapChart explanations={result.shap_explanations} />

        {/* Factor cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
          {result.shap_explanations?.slice(0, 6).map((e) => (
            <div key={e.feature} className={`flex items-start gap-3 p-3 rounded-xl border ${
              e.direction === 'positive' ? 'bg-success/5 border-success/20' : 'bg-danger/5 border-danger/20'
            }`}>
              <span className={`text-lg font-black ${e.direction === 'positive' ? 'text-success' : 'text-danger'}`}>
                {e.direction === 'positive' ? '+' : '−'}
              </span>
              <div>
                <div className="text-sm font-semibold text-white">{e.description}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {e.direction === 'positive' ? 'Boosting' : 'Reducing'} your score by ~{Math.abs(e.impact).toFixed(0)} pts
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Input summary */}
      <div className="card">
        <h2 className="text-base font-bold text-white mb-4">Input Summary</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {result.input_features && Object.entries(result.input_features).map(([k, v]) => (
            <div key={k} className="bg-surface rounded-xl p-3">
              <div className="text-xs text-slate-500 mb-1">{inputLabels[k] || k}</div>
              <div className="text-sm font-semibold text-white">
                {k === 'annual_income' || k === 'loan_amount' ? formatCurrency(v)
                  : k === 'debt_to_income' || k === 'payment_history' || k === 'credit_utilization' ? formatPercent(v)
                  : String(v)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Blockchain verification */}
      <div className={`card border ${bc?.verified ? 'border-success/30 bg-success/5' : 'border-surface-border'}`}>
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${bc?.verified ? 'bg-success/20' : 'bg-slate-700'}`}>
            <Shield size={20} className={bc?.verified ? 'text-success' : 'text-slate-400'} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Blockchain Verification</h2>
            <p className="text-xs text-slate-400">{bc?.network || 'N/A'}</p>
          </div>
          {bc?.verified && (
            <span className="ml-auto badge-low">✓ Verified</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {[
            { label: 'Transaction Hash', value: bc?.tx_hash },
            { label: 'Prediction Hash', value: bc?.prediction_hash },
          ].map(({ label, value }) => value && (
            <div key={label} className="bg-surface rounded-xl p-3">
              <div className="text-xs text-slate-500 mb-1">{label}</div>
              <div className="flex items-center gap-2">
                <code className="text-xs text-primary font-mono truncate flex-1">{truncateHash(value, 16)}</code>
                <button onClick={() => copy(value)} className="flex-shrink-0 text-slate-500 hover:text-white transition-colors">
                  <Copy size={14} />
                </button>
              </div>
            </div>
          ))}
          {bc?.block_number && (
            <div className="bg-surface rounded-xl p-3">
              <div className="text-xs text-slate-500 mb-1">Block Number</div>
              <div className="text-sm font-mono text-white">#{bc.block_number}</div>
            </div>
          )}
          <div className="bg-surface rounded-xl p-3">
            <div className="text-xs text-slate-500 mb-1">Prediction ID</div>
            <div className="text-sm font-mono text-white">#{result.id}</div>
          </div>
        </div>

        <p className="text-xs text-slate-500 mt-4 flex items-start gap-1.5">
          <Shield size={12} className="mt-0.5 flex-shrink-0" />
          This prediction's SHA-256 hash is permanently recorded on the blockchain, providing an immutable audit trail.
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button onClick={() => navigate('/history')} className="btn-secondary flex-1">View History</button>
        <button onClick={() => navigate('/blockchain')} className="btn-secondary flex-1 flex items-center justify-center gap-2">
          <ExternalLink size={15} /> Blockchain Explorer
        </button>
      </div>
    </div>
  )
}
