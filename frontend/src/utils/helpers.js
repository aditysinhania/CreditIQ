export const getRiskColor = (risk) => {
  switch (risk?.toLowerCase()) {
    case 'low':    return { text: 'text-success', bg: 'bg-success/10', border: 'border-success/30', badge: 'badge-low' }
    case 'medium': return { text: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30', badge: 'badge-medium' }
    case 'high':   return { text: 'text-danger',  bg: 'bg-danger/10',  border: 'border-danger/30',  badge: 'badge-high' }
    default:       return { text: 'text-slate-400', bg: 'bg-slate-700', border: 'border-slate-600', badge: '' }
  }
}

export const getScoreColor = (score) => {
  if (score >= 750) return '#22c55e'
  if (score >= 650) return '#84cc16'
  if (score >= 600) return '#f59e0b'
  if (score >= 500) return '#f97316'
  return '#ef4444'
}

export const getScoreLabel = (score) => {
  if (score >= 800) return 'Exceptional'
  if (score >= 750) return 'Very Good'
  if (score >= 700) return 'Good'
  if (score >= 650) return 'Fair'
  if (score >= 600) return 'Average'
  if (score >= 500) return 'Poor'
  return 'Very Poor'
}

export const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

export const formatPercent = (value) => `${(value * 100).toFixed(1)}%`

export const truncateHash = (hash, chars = 10) =>
  hash ? `${hash.slice(0, chars)}…${hash.slice(-6)}` : '—'

export const scorePercent = (score) => ((score - 300) / 600) * 100
