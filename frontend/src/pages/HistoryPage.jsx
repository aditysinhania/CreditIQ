import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { History, ChevronRight, Shield, RefreshCw, Search } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { predictAPI } from '../utils/api'
import { getRiskColor, formatCurrency, truncateHash } from '../utils/helpers'

function RiskBadge({ risk }) {
  const rc = getRiskColor(risk)
  return <span className={rc.badge}>{risk}</span>
}

function ScoreBar({ score }) {
  const pct = ((score - 300) / 600) * 100
  const color = score >= 750 ? '#22c55e' : score >= 600 ? '#f59e0b' : '#ef4444'
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="font-bold text-white text-sm w-10 flex-shrink-0">{score}</span>
      <div className="flex-1 h-2 bg-surface rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  )
}

export default function HistoryPage() {
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const load = () => {
    setLoading(true)
    predictAPI.history(0, 100)
      .then(r => setPredictions(r.data))
      .catch(() => toast.error('Failed to load history'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const filtered = predictions.filter(p =>
    p.risk_category.toLowerCase().includes(search.toLowerCase()) ||
    p.employment_status.toLowerCase().includes(search.toLowerCase()) ||
    String(p.predicted_score).includes(search)
  )

  return (
    <div className="max-w-5xl mx-auto animate-slide-up space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Prediction History</h1>
          <p className="text-slate-400 text-sm mt-1">{predictions.length} total predictions</p>
        </div>
        <button onClick={load} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Stats row */}
      {predictions.length > 0 && (() => {
        const avg = Math.round(predictions.reduce((s, p) => s + p.predicted_score, 0) / predictions.length)
        const low = predictions.filter(p => p.risk_category === 'Low').length
        const med = predictions.filter(p => p.risk_category === 'Medium').length
        const high = predictions.filter(p => p.risk_category === 'High').length
        const verified = predictions.filter(p => p.blockchain_verified).length
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Avg Score',  value: avg,       color: 'text-primary' },
              { label: 'Low Risk',   value: low,        color: 'text-success' },
              { label: 'Med Risk',   value: med,        color: 'text-warning' },
              { label: 'Blockchain', value: `${verified}/${predictions.length}`, color: 'text-purple-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="card py-4">
                <div className="text-xs text-slate-500 mb-1">{label}</div>
                <div className={`text-2xl font-bold ${color}`}>{value}</div>
              </div>
            ))}
          </div>
        )
      })()}

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Filter by score, risk, employment…"
          className="input pl-10"
        />
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <span className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500">
            <History size={36} className="mb-3 opacity-40" />
            <p>{search ? 'No matching predictions' : 'No predictions yet'}</p>
            {!search && (
              <button onClick={() => navigate('/predict')} className="btn-primary mt-4 text-sm px-5 py-2">
                Make your first prediction
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-border">
                  {['#', 'Date', 'Score', 'Risk', 'Employment', 'Income', 'Blockchain', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/result/${p.id}`)}
                    className="hover:bg-surface-border/30 cursor-pointer transition-colors group"
                  >
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">#{p.id}</td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap text-xs">
                      {format(new Date(p.created_at), 'MMM d, HH:mm')}
                    </td>
                    <td className="px-4 py-3 min-w-[130px]">
                      <ScoreBar score={p.predicted_score} />
                    </td>
                    <td className="px-4 py-3">
                      <RiskBadge risk={p.risk_category} />
                    </td>
                    <td className="px-4 py-3 text-slate-300 capitalize text-xs">
                      {p.employment_status.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-3 text-slate-300 text-xs whitespace-nowrap">
                      {formatCurrency(p.annual_income)}
                    </td>
                    <td className="px-4 py-3">
                      {p.blockchain_verified ? (
                        <span className="flex items-center gap-1 text-xs text-success">
                          <Shield size={12} /> Verified
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <ChevronRight size={16} className="text-slate-600 group-hover:text-primary transition-colors" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
