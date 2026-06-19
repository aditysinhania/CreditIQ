import React, { useEffect, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts'
import { TrendingUp, Award, Shield, Brain, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { analyticsAPI } from '../utils/api'

const RISK_COLORS = { Low: '#22c55e', Medium: '#f59e0b', High: '#ef4444' }
const FEAT_LABELS = {
  payment_history: 'Payment History', annual_income: 'Income',
  credit_history_length: 'Credit History', age: 'Age',
  num_open_accounts: 'Open Accounts', debt_to_income: 'Debt Ratio',
  num_credit_inquiries: 'Inquiries', credit_utilization: 'Utilization',
  loan_amount: 'Loan Amount', employment_status: 'Employment',
}

const Stat = ({ icon: Icon, label, value, sub, color = 'text-primary' }) => (
  <div className="card">
    <div className="flex items-start justify-between mb-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-primary/10`}>
        <Icon size={20} className={color} />
      </div>
    </div>
    <div className={`text-3xl font-bold ${color} mb-1`}>{value}</div>
    <div className="text-sm font-medium text-white">{label}</div>
    {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
  </div>
)

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-xl p-3 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">{p.name}: {p.value}</p>
      ))}
    </div>
  )
}

export default function AnalyticsPage() {
  const [summary, setSummary]     = useState(null)
  const [modelInfo, setModelInfo] = useState(null)
  const [loading, setLoading]     = useState(true)

  const load = () => {
    setLoading(true)
    Promise.all([analyticsAPI.summary(), analyticsAPI.modelInfo()])
      .then(([s, m]) => { setSummary(s.data); setModelInfo(m.data) })
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <span className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  )

  if (!summary) return null

  const riskPie = Object.entries(summary.risk_distribution || {}).map(([k, v]) => ({ name: k, value: v }))

  const featureBarData = Object.entries(summary.feature_avg_impact || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, v]) => ({ name: FEAT_LABELS[k] || k, impact: v }))

  const radarData = modelInfo ? Object.entries(modelInfo.feature_importance || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([k, v]) => ({ feature: FEAT_LABELS[k] || k, importance: Math.round(v * 100) })) : []

  const trendData = (summary.score_trend || []).map(t => ({
    ...t,
    time: (() => { try { return format(new Date(t.date), 'MM/dd HH:mm') } catch { return t.date } })()
  }))

  return (
    <div className="max-w-6xl mx-auto animate-slide-up space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Insights from your prediction history</p>
        </div>
        <button onClick={load} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={TrendingUp} label="Total Predictions"  value={summary.total_predictions}        color="text-primary" />
        <Stat icon={Award}      label="Average Score"      value={summary.avg_score || '—'}          color="text-yellow-400" />
        <Stat icon={Shield}     label="Blockchain Verified" value={summary.blockchain_verified_count} color="text-purple-400"
              sub={`of ${summary.total_predictions} predictions`} />
        <Stat icon={Brain}      label="Model Accuracy"
              value={modelInfo ? `${(modelInfo.metrics?.classifier_accuracy * 100).toFixed(1)}%` : '—'}
              color="text-cyan-400" sub="Risk classifier" />
      </div>

      {/* Score trend + Risk donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card">
          <h2 className="text-base font-bold text-white mb-4">Score Trend</h2>
          {trendData.length > 1 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis domain={[300, 900]} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5}
                  dot={{ fill: '#6366f1', r: 3 }} activeDot={{ r: 5 }} name="Score" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-slate-500 text-sm">
              Make more predictions to see trend
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="text-base font-bold text-white mb-4">Risk Distribution</h2>
          {riskPie.some(d => d.value > 0) ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={riskPie} cx="50%" cy="50%" innerRadius={48} outerRadius={70}
                    dataKey="value" paddingAngle={4}>
                    {riskPie.map((entry, i) => (
                      <Cell key={i} fill={RISK_COLORS[entry.name] || '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 mt-2">
                {riskPie.map(({ name, value }) => (
                  <div key={name} className="flex items-center gap-1.5 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: RISK_COLORS[name] }} />
                    <span className="text-slate-400">{name}</span>
                    <span className="text-white font-semibold">{value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-40 flex items-center justify-center text-slate-500 text-sm">No data yet</div>
          )}
        </div>
      </div>

      {/* Feature impact + Model radar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="text-base font-bold text-white mb-1">Avg Feature Impact</h2>
          <p className="text-slate-400 text-xs mb-4">Average absolute SHAP contribution across predictions</p>
          {featureBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={featureBarData} layout="vertical" margin={{ left: 0, right: 20, top: 4, bottom: 4 }}>
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="impact" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={12} name="Avg Impact" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-slate-500 text-sm">No data yet</div>
          )}
        </div>

        <div className="card">
          <h2 className="text-base font-bold text-white mb-1">Model Feature Importance</h2>
          <p className="text-slate-400 text-xs mb-4">Random Forest trained weights</p>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <RadarChart data={radarData} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis dataKey="feature" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#475569', fontSize: 9 }} />
                <Radar name="Importance" dataKey="importance" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-slate-500 text-sm">No model info</div>
          )}
        </div>
      </div>

      {/* Model metrics */}
      {modelInfo && (
        <div className="card">
          <h2 className="text-base font-bold text-white mb-4">Model Performance Metrics</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Regressor MAE',   value: modelInfo.metrics?.regressor_mae?.toFixed(2),           sub: 'Mean Absolute Error' },
              { label: 'Regressor RMSE',  value: modelInfo.metrics?.regressor_rmse?.toFixed(2),          sub: 'Root Mean Squared Error' },
              { label: 'R² Score',        value: modelInfo.metrics?.regressor_r2?.toFixed(4),            sub: 'Variance explained' },
              { label: 'Classifier Acc.', value: `${(modelInfo.metrics?.classifier_accuracy * 100).toFixed(1)}%`, sub: 'Risk category accuracy' },
            ].map(({ label, value, sub }) => (
              <div key={label} className="bg-surface rounded-xl p-4">
                <div className="text-xs text-slate-500 mb-1">{sub}</div>
                <div className="text-2xl font-bold text-white mb-0.5">{value}</div>
                <div className="text-xs font-medium text-slate-400">{label}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 text-xs text-slate-500 flex items-center gap-1.5">
            <Brain size={12} />
            Trained on 15,000 synthetic samples · Random Forest (200 trees, max depth 15) · 80/20 train-test split
          </div>
        </div>
      )}
    </div>
  )
}
