import React, { useEffect, useState } from 'react'
import { Shield, Search, CheckCircle, XCircle, ExternalLink, Copy, AlertTriangle, Hash, Clock, Box } from 'lucide-react'
import toast from 'react-hot-toast'
import { predictAPI, analyticsAPI } from '../utils/api'
import { truncateHash, getRiskColor } from '../utils/helpers'
import { format } from 'date-fns'

function InfoCard({ icon: Icon, label, value, mono = false, copyable = false }) {
  const copy = () => { navigator.clipboard.writeText(value); toast.success('Copied!') }
  return (
    <div className="bg-surface rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={14} className="text-slate-500" />
        <span className="text-xs text-slate-500 font-medium">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className={`text-sm text-white flex-1 truncate ${mono ? 'font-mono' : 'font-semibold'}`}>{value || '—'}</span>
        {copyable && value && (
          <button onClick={copy} className="flex-shrink-0 text-slate-500 hover:text-white transition-colors">
            <Copy size={13} />
          </button>
        )}
      </div>
    </div>
  )
}

export default function BlockchainPage() {
  const [predictions, setPredictions] = useState([])
  const [selected, setSelected]       = useState(null)
  const [verifyResult, setVerifyResult] = useState(null)
  const [verifying, setVerifying]     = useState(false)
  const [searchId, setSearchId]       = useState('')
  const [modelInfo, setModelInfo]     = useState(null)

  useEffect(() => {
    predictAPI.history(0, 50).then(r => setPredictions(r.data)).catch(() => {})
    analyticsAPI.modelInfo().then(r => setModelInfo(r.data)).catch(() => {})
  }, [])

  const handleVerify = async (pred) => {
    setSelected(pred)
    setVerifyResult(null)
    setVerifying(true)
    try {
      const r = await predictAPI.verifyOnChain(pred.id)
      setVerifyResult(r.data)
    } catch {
      toast.error('Verification request failed')
    } finally {
      setVerifying(false)
    }
  }

  const handleSearch = async () => {
    const id = parseInt(searchId)
    if (!id) { toast.error('Enter a valid prediction ID'); return }
    const found = predictions.find(p => p.id === id)
    if (found) { handleVerify(found); return }
    toast.error('Prediction not found in your history')
  }

  const verified = predictions.filter(p => p.blockchain_verified)
  const unverified = predictions.filter(p => !p.blockchain_verified)

  return (
    <div className="max-w-5xl mx-auto animate-slide-up space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Blockchain Verification</h1>
        <p className="text-slate-400 text-sm mt-1">Every credit prediction is hashed and stored on Ganache for tamper-proof audit trails</p>
      </div>

      {/* How it works */}
      <div className="card border border-primary/20 bg-primary/5">
        <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <Shield size={16} className="text-primary" /> How Blockchain Verification Works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {[
            { step: '1', title: 'Input Hashed', desc: 'Your financial data + score is SHA-256 hashed', icon: Hash },
            { step: '2', title: 'Stored On-Chain', desc: 'Hash written to CreditScoreVerifier.sol on Ganache', icon: Box },
            { step: '3', title: 'TX Receipt', desc: 'Transaction hash & block number returned', icon: CheckCircle },
            { step: '4', title: 'Verify Anytime', desc: 'Re-query the chain to confirm immutability', icon: Shield },
          ].map(({ step, title, desc, icon: Icon }) => (
            <div key={step} className="flex flex-col items-center text-center p-3 bg-surface rounded-xl">
              <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center mb-2">
                <Icon size={16} className="text-primary" />
              </div>
              <div className="text-xs font-bold text-white mb-1">{title}</div>
              <div className="text-xs text-slate-500">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Predictions', value: predictions.length, color: 'text-white' },
          { label: 'Blockchain Verified', value: verified.length, color: 'text-success' },
          { label: 'Pending Verification', value: unverified.length, color: 'text-warning' },
        ].map(({ label, value, color }) => (
          <div key={label} className="card py-4 text-center">
            <div className={`text-3xl font-bold ${color} mb-1`}>{value}</div>
            <div className="text-xs text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Search & Verify */}
      <div className="card">
        <h2 className="text-base font-bold text-white mb-4">Verify a Prediction</h2>
        <div className="flex gap-3 mb-6">
          <input
            value={searchId}
            onChange={e => setSearchId(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Enter Prediction ID (e.g. 42)"
            className="input flex-1"
            type="number"
          />
          <button onClick={handleSearch} className="btn-primary flex items-center gap-2 px-5">
            <Search size={16} /> Verify
          </button>
        </div>

        {/* Verify result */}
        {verifying && (
          <div className="flex items-center gap-3 text-slate-400 text-sm">
            <span className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            Querying blockchain…
          </div>
        )}

        {verifyResult && !verifying && (
          <div className={`rounded-xl border p-5 ${verifyResult.verified ? 'border-success/30 bg-success/5' : 'border-danger/30 bg-danger/5'}`}>
            <div className="flex items-center gap-3 mb-4">
              {verifyResult.verified
                ? <CheckCircle size={22} className="text-success" />
                : <XCircle size={22} className="text-danger" />}
              <div>
                <div className="font-bold text-white">{verifyResult.verified ? 'Verified on Blockchain' : 'Not Found on Chain'}</div>
                <div className="text-xs text-slate-400">Prediction #{verifyResult.prediction_id}</div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoCard icon={Hash}  label="Prediction Hash" value={truncateHash(verifyResult.prediction_hash, 20)} mono copyable />
              <InfoCard icon={ExternalLink} label="TX Hash" value={truncateHash(selected?.blockchain_tx_hash, 20)} mono copyable />
              {verifyResult.on_chain_data && (
                <>
                  <InfoCard icon={Box}   label="Score (on-chain)"  value={verifyResult.on_chain_data.score} />
                  <InfoCard icon={Shield} label="Risk (on-chain)"  value={verifyResult.on_chain_data.risk_category} />
                  <InfoCard icon={Clock} label="Stored At"
                    value={verifyResult.on_chain_data.timestamp
                      ? format(new Date(verifyResult.on_chain_data.timestamp * 1000), 'PPpp')
                      : 'N/A'} />
                  <InfoCard icon={Hash}  label="Submitter" value={truncateHash(verifyResult.on_chain_data.submitter, 18)} mono copyable />
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Recent verified predictions */}
      <div className="card">
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <CheckCircle size={16} className="text-success" /> Recent Verified Predictions
        </h2>
        {verified.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-slate-500">
            <AlertTriangle size={30} className="mb-2 opacity-40" />
            <p className="text-sm">No verified predictions yet</p>
            <p className="text-xs mt-1">Make a prediction to store it on the blockchain</p>
          </div>
        ) : (
          <div className="space-y-2">
            {verified.slice(0, 10).map((p) => {
              const rc = getRiskColor(p.risk_category)
              return (
                <div
                  key={p.id}
                  onClick={() => handleVerify(p)}
                  className="flex items-center gap-4 p-3 bg-surface rounded-xl hover:bg-surface-border/50 cursor-pointer transition-all group"
                >
                  <div className="w-8 h-8 bg-success/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Shield size={15} className="text-success" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs text-slate-500 font-mono">#{p.id}</span>
                      <span className={`text-xs font-bold ${rc.text}`}>{p.predicted_score}</span>
                      <span className={rc.badge}>{p.risk_category}</span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono truncate">
                      TX: {truncateHash(p.blockchain_tx_hash, 22)}
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 group-hover:text-primary transition-colors flex-shrink-0">
                    {format(new Date(p.created_at), 'MMM d')}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Smart contract info */}
      <div className="card border border-surface-border">
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <Box size={16} className="text-slate-400" /> Smart Contract Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InfoCard icon={Hash}         label="Contract"        value="CreditScoreVerifier.sol" />
          <InfoCard icon={Box}          label="Network"         value="Ganache (local dev chain)" />
          <InfoCard icon={Shield}       label="Solidity Version" value="^0.8.19" />
          <InfoCard icon={CheckCircle}  label="Storage Method"  value="SHA-256 hash → on-chain mapping" />
        </div>
        <div className="mt-4 p-3 bg-surface rounded-xl">
          <div className="text-xs text-slate-500 mb-2 font-semibold">Key Functions</div>
          <div className="space-y-1.5 font-mono text-xs text-slate-300">
            <div><span className="text-primary">storePrediction</span><span className="text-slate-500">(hash, score, risk)</span></div>
            <div><span className="text-success">getPrediction</span><span className="text-slate-500">(hash) → record</span></div>
            <div><span className="text-yellow-400">predictionExists</span><span className="text-slate-500">(hash) → bool</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}
