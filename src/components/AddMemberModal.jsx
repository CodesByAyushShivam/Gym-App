import { useState } from 'react'
import { UserPlus, X } from 'lucide-react'
import { PLAN_OPTIONS, formatINR } from '../data/seedData'

function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

export default function AddMemberModal({ isOpen, onClose, onAddMember }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [area, setArea] = useState('Kankarbagh')
  const [planName, setPlanName] = useState(PLAN_OPTIONS[0].name)
  const [startDate, setStartDate] = useState(todayIso())
  const [amountPaid, setAmountPaid] = useState(String(PLAN_OPTIONS[0].fee))
  const [error, setError] = useState('')

  if (!isOpen) return null

  const selectedPlan = PLAN_OPTIONS.find((p) => p.name === planName) || PLAN_OPTIONS[0]
  const numericPaid = Math.max(0, Number(amountPaid) || 0)
  const duePreview = Math.max(0, selectedPlan.fee - numericPaid)

  const handlePlanChange = (nextName) => {
    setPlanName(nextName)
    const plan = PLAN_OPTIONS.find((p) => p.name === nextName)
    if (plan) setAmountPaid(String(plan.fee))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Please enter member full name.')
      return
    }
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit phone number.')
      return
    }

    onAddMember({
      name: name.trim(),
      phone: phone.trim(),
      area: area.trim() || 'Kankarbagh',
      planType: selectedPlan.name,
      durationDays: selectedPlan.durationDays,
      totalFee: selectedPlan.fee,
      paidAmount: numericPaid,
      startDate,
    })

    setName('')
    setPhone('')
    setArea('Kankarbagh')
    setPlanName(PLAN_OPTIONS[0].name)
    setStartDate(todayIso())
    setAmountPaid(String(PLAN_OPTIONS[0].fee))
    setError('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#052E16]/55 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden ring-1 ring-emerald-200/70">
        <div className="pass-hero-surface text-white px-6 py-5 flex items-center justify-between relative overflow-hidden">
          <div className="pass-dot-grid absolute inset-0 opacity-35 pointer-events-none" />
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-2xl glass-pill flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold leading-tight">Add New Member</h3>
              <p className="text-xs text-emerald-100/85">Auto-generates MCG ID & updates KPIs</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="relative z-10 w-9 h-9 rounded-2xl glass-pill hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError('')
              }}
              placeholder="e.g. Rishabh Sinha"
              className="w-full px-4 py-2.5 rounded-2xl bg-[#F2F7F4] border border-emerald-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Phone Number *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value)
                  if (error) setError('')
                }}
                placeholder="+91 98350 12345"
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F2F7F4] border border-emerald-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Area (Patna)
              </label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Malahi Pakri"
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F2F7F4] border border-emerald-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Membership Plan
              </label>
              <select
                value={planName}
                onChange={(e) => handlePlanChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F7F4] border border-emerald-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              >
                {PLAN_OPTIONS.map((plan) => (
                  <option key={plan.name} value={plan.name}>
                    {plan.name} ({formatINR(plan.fee)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F7F4] border border-emerald-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Amount Paid (₹)
            </label>
            <input
              type="number"
              min="0"
              step="50"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#F2F7F4] border border-emerald-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
            />
            <div className="flex items-center justify-between text-xs mt-1.5 px-1">
              <span className="text-slate-500">Plan Fee: {formatINR(selectedPlan.fee)}</span>
              <span
                className={`font-semibold ${
                  duePreview > 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                Pending Due: {formatINR(duePreview)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-2xl cta-green-gradient text-[#052E16] text-sm font-extrabold shadow-mint-glow hover:brightness-105 transition-all cursor-pointer"
            >
              Save Member
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
