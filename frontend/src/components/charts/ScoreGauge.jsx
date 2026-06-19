import React from 'react'
import { getScoreColor, getScoreLabel } from '../../utils/helpers'

export default function ScoreGauge({ score }) {
  const min = 300, max = 900
  const pct = (score - min) / (max - min)

  // SVG arc math
  const cx = 110, cy = 110, r = 90
  const startAngle = -210
  const sweepTotal = 240
  const sweepAngle = sweepTotal * pct

  const toRad = (deg) => (deg * Math.PI) / 180
  const arcX = (angle) => cx + r * Math.cos(toRad(angle))
  const arcY = (angle) => cy + r * Math.sin(toRad(angle))

  const endA = startAngle + sweepAngle
  const large = sweepAngle > 180 ? 1 : 0

  const color = getScoreColor(score)
  const label = getScoreLabel(score)

  // Track (gray arc)
  const trackEnd = startAngle + sweepTotal
  const trackLarge = sweepTotal > 180 ? 1 : 0
  const trackPath = `M ${arcX(startAngle)} ${arcY(startAngle)} A ${r} ${r} 0 ${trackLarge} 1 ${arcX(trackEnd)} ${arcY(trackEnd)}`
  const valuePath = sweepAngle > 0
    ? `M ${arcX(startAngle)} ${arcY(startAngle)} A ${r} ${r} 0 ${large} 1 ${arcX(endA)} ${arcY(endA)}`
    : null

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 220 160" className="w-56 h-40">
        {/* Track */}
        <path d={trackPath} fill="none" stroke="#1e293b" strokeWidth="16" strokeLinecap="round" />
        {/* Value arc */}
        {valuePath && (
          <path d={valuePath} fill="none" stroke={color} strokeWidth="16" strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 8px ${color}60)` }} />
        )}
        {/* Score text */}
        <text x={cx} y={cy + 10} textAnchor="middle" fill="white" fontSize="36" fontWeight="800" fontFamily="Inter">
          {score}
        </text>
        {/* Label */}
        <text x={cx} y={cy + 32} textAnchor="middle" fill={color} fontSize="12" fontWeight="600" fontFamily="Inter">
          {label}
        </text>
        {/* Min/Max */}
        <text x={arcX(startAngle) - 4} y={arcY(startAngle) + 4} fill="#475569" fontSize="9" textAnchor="middle">{min}</text>
        <text x={arcX(trackEnd) + 4} y={arcY(trackEnd) + 4} fill="#475569" fontSize="9" textAnchor="middle">{max}</text>
      </svg>
    </div>
  )
}
