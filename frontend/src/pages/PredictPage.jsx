import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Zap, Info, ChevronDown } from 'lucide-react'
import { predictAPI } from '../utils/api'

const FIELDS = [
  { name: 'age',                   label: 'Age',                      type: 'number', placeholder: '35', min: 18, max: 100,
    hint: 'Your current age (18–100)' },
  { name: 'annual_income',         label: 'Annual Income (₹)',         type: 'number', placeholder: '1200000', min: 1,
    hint: 'Total yearly income before taxes, in rupees' },
  { name: 'loan_amount',           label: 'Loan Amount (₹)',           type: 'number', placeholder: '500000', min: 1,
    hint: 'Amount of loan being requested, in rupees' },
  { name: 'debt_to_income',        label: 'Debt-to-Income Ratio',     type: 'number', placeholder: '0.35', min: 0, max: 1, step: '0.01',
    hint: 'Total debt payments ÷ gross income (0.0 – 1.0)' },
  { name: 'credit_history_length', label: 'Credit History (years)',   type: 'number', placeholder: '8',  min: 0, max: 50,
    hint: 'How many years you\'ve had credit accounts' },
  { name: 'payment_history',       label: 'Payment History Rate',     type: 'number', placeholder: '0.92', min: 0, max: 1, step: '0.01',
    hint: 'Fraction of on-time payments (0.0 – 1.0)' },
  { name: 'num_open_accounts',     label: 'Open Accounts',            type: 'number', placeholder: '5', min: 0, max: 50,
    hint: 'Number of currently open credit accounts' },
  { name: 'num_credit_inquiries',  label: 'Credit Inquiries',         type: 'number', placeholder: '2', min: 0, max: 20,
    hint: 'Hard credit checks in the last 12 months' },
  { name: 'credit_utilization',    label: 'Credit Utilization Rate',  type: 'number', placeholder: '0.30', min: 0, max: 1, step: '0.01',
    hint: 'Current balance ÷ credit limit (0.0 – 1.0)' },
]

const DEMO_VALUES = {
  age: 35, annual_income: 1800000, employment_status: 'employed',
  loan_amount: 400000, debt_to_income: 0.28, credit_history_length: 10,
  payment_history: 0.95, num_open_accounts: 5, num_credit_inquiries: 1,
  credit_utilization: 0.22,
}

export default function PredictPage() {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { register, handleSubmit, setValue, formState: { errors } } = useForm()

  const fillDemo = () => {
    Object.entries(DEMO_VALUES).forEach(([k, v]) => setValue(k, v))
    toast.success('Demo values loaded!')
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const payload = {
        ...data,
        age:                   parseInt(data.age),
        annual_income:         parseFloat(data.annual_income),
        loan_amount:           parseFloat(data.loan_amount),
        debt_to_income:        parseFloat(data.debt_to_income),
        credit_history_length: parseInt(data.credit_history_length),
        payment_history:       parseFloat(data.payment_history),
        num_open_accounts:     parseInt(data.num_open_accounts),
        num_credit_inquiries:  parseInt(data.num_credit_inquiries),
        credit_utilization:    parseFloat(data.credit_utilization),
      }
      const res = await predictAPI.predict(payload)
      toast.success('Score predicted successfully!')
      navigate(`/result/${res.data.id}`, { state: { result: res.data } })
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Credit Score Predictor</h1>
          <p className="text-slate-400 mt-1 text-sm">Fill in your financial details to get an AI-powered credit score with blockchain verification</p>
        </div>
        <button onClick={fillDemo} className="btn-secondary text-sm flex items-center gap-2">
          <Zap size={15} /> Demo Fill
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Employment Status */}
        <div className="card">
          <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">1</span>
            Employment Status
          </h2>
          <div>
            <label className="label">Employment Status</label>
            <div className="relative">
              <select
                {...register('employment_status', { required: 'Required' })}
                className="input appearance-none cursor-pointer pr-10"
              >
                <option value="">Select status…</option>
                <option value="employed">Employed (Full-time / Part-time)</option>
                <option value="self_employed">Self-Employed / Freelancer</option>
                <option value="unemployed">Unemployed</option>
                <option value="retired">Retired</option>
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            </div>
            {errors.employment_status && <p className="text-danger text-xs mt-1">{errors.employment_status.message}</p>}
          </div>
        </div>

        {/* Financial Details */}
        <div className="card">
          <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">2</span>
            Financial Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FIELDS.map(({ name, label, hint, ...rest }) => (
              <div key={name}>
                <label className="label flex items-center gap-1.5">
                  {label}
                  <span className="group relative cursor-help">
                    <Info size={13} className="text-slate-500 hover:text-slate-300" />
                    <span className="absolute left-full top-1/2 -translate-y-1/2 ml-2 w-44 p-2 text-xs bg-slate-800
                                     border border-slate-600 rounded-lg text-slate-300 opacity-0 group-hover:opacity-100
                                     transition-opacity pointer-events-none z-10 shadow-xl">
                      {hint}
                    </span>
                  </span>
                </label>
                <input
                  {...register(name, { required: `${label} is required` })}
                  {...rest}
                  className="input"
                />
                {errors[name] && <p className="text-danger text-xs mt-1">{errors[name].message}</p>}
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-4 text-base flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Analyzing with AI & storing on blockchain…
            </>
          ) : (
            <>
              <Zap size={20} />
              Predict My Credit Score
            </>
          )}
        </button>
      </form>
    </div>
  )
}
