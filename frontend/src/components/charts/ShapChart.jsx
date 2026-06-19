import React from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer, Cell } from 'recharts'

const FEATURE_LABELS = {
  payment_history:       'Payment History',
  annual_income:         'Annual Income',
  credit_history_length: 'Credit History',
  age:                   'Age',
  num_open_accounts:     'Open Accounts',
  debt_to_income:        'Debt-to-Income',
  num_credit_inquiries:  'Credit Inquiries',
  credit_utilization:    'Credit Utilization',
  loan_amount:           'Loan Amount',
  employment_status:     'Employment',
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-xl p-3 text-xs shadow-xl">
      <p className="font-semibold text-white mb-1">{d.label}</p>
      <p style={{ color: d.impact >= 0 ? '#22c55e' : '#ef4444' }}>
        Impact: {d.impact >= 0 ? '+' : ''}{d.impact.toFixed(1)} pts
      </p>
      <p className="text-slate-400 mt-1">{d.description}</p>
    </div>
  )
}

export default function ShapChart({ explanations }) {
  if (!explanations?.length) return null

  const data = explanations
    .slice(0, 8)
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
    .map((e) => ({
      ...e,
      label: FEATURE_LABELS[e.feature] || e.feature,
      impact: parseFloat(e.impact.toFixed(1)),
    }))

  return (
    <div className="w-full">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 40, top: 4, bottom: 4 }}>
          <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="label"
            width={120}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine x={0} stroke="#334155" strokeWidth={1} />
          <Bar dataKey="impact" radius={[0, 6, 6, 0]} barSize={14}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.impact >= 0 ? '#22c55e' : '#ef4444'}
                opacity={0.85} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="text-xs text-slate-500 text-center mt-2">
        Green = positive impact on score · Red = negative impact
      </p>
    </div>
  )
}
