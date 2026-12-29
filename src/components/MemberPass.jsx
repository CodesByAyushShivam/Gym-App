import { useEffect, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Dumbbell,
  Flame,
  IndianRupee,
  MapPin,
  Maximize2,
  Phone,
  Sparkles,
  Target,
  UserCheck,
  X,
} from 'lucide-react'
import {
  GYM_INFO,
  formatDateShort,
  formatINR,
  getDaysRemaining,
  getMemberStatus,
} from '../data/seedData'
import MemberAttendanceCalendar from './MemberAttendanceCalendar'

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function getGymOpenStatus() {
  const now = new Date()
  const day = now.getDay()
  const minutes = now.getHours() * 60 + now.getMinutes()
  const openMin = 5 * 60
  const closeMin = day === 0 ? 20 * 60 : 22 * 60
  const isOpen = minutes >= openMin && minutes < closeMin
  return {
    isOpen,
    todayHours: day === 0 ? '5 AM – 8 PM' : '5 AM – 10 PM',
  }
}

function getCycleProgress(startDate, expiryDate) {
  if (!startDate || !expiryDate) return { pct: 0, totalDays: 0, daysLeft: 0 }
  const start = new Date(`${startDate}T00:00:00`)
  const end = new Date(`${expiryDate}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const totalDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)))
  const daysLeft = Math.round((end - today) / (1000 * 60 * 60 * 24))
  const remainingPct = Math.min(100, Math.max(0, Math.round((daysLeft / totalDays) * 100)))
  return { pct: remainingPct, totalDays, daysLeft }
}

function splitBatchLabel(batch = '') {
  const parts = String(batch).trim().split(/\s+/)
  if (parts.length >= 2) {
    return { period: parts[0], time: parts.slice(1).join(' ') }
  }
  return { period: 'Slot', time: batch || 'Flexible' }
}

function getMonthPresentCount(attendance = {}) {
  const now = new Date()
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`
  const todayDay = now.getDate()
  let count = 0
  for (let d = 1; d <= todayDay; d++) {
    if (attendance[`${prefix}${String(d).padStart(2, '0')}`] === 'Present') {
      count++
    }
  }
  return count
}

export default function MemberPass({
  members,
  selectedMember,
  onSelectMember,
  onMarkPaid,
  onNotify,
  todayIso,
}) {
  const [qrExpanded, setQrExpanded] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  const [copiedAddress, setCopiedAddress] = useState(false)

  useEffect(() => {
    if (!qrExpanded) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setQrExpanded(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [qrExpanded])

  const currentIdx = useMemo(
    () => members.findIndex((m) => m.id === selectedMember?.id),
    [members, selectedMember]
  )

  const qrPayload = useMemo(() => {
    if (!selectedMember) return JSON.stringify({ id: 'MCG-2001' })
    return JSON.stringify({ id: selectedMember.id })
  }, [selectedMember])

  const gymStatus = useMemo(() => getGymOpenStatus(), [])

  if (!selectedMember) {
    return (
      <div className="max-w-md mx-auto glass-card rounded-3xl p-8 text-center text-sm text-slate-600">
        No member pass available to display.
      </div>
    )
  }

  const rawStatus = getMemberStatus(selectedMember)
  const isRenewed = Boolean(selectedMember.renewed)
  const daysLeft = getDaysRemaining(selectedMember.expiryDate)
  const checkedInToday = selectedMember.attendance?.[todayIso] === 'Present'
  const { pct: remainingPct } = getCycleProgress(
    selectedMember.startDate,
    selectedMember.expiryDate
  )
  const batchInfo = splitBatchLabel(selectedMember.batch)
  const monthPresent = getMonthPresentCount(selectedMember.attendance)

  const statusMeta = isRenewed
    ? {
        label: 'Renewed',
        dot: 'bg-emerald-300',
        badge: 'bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/40',
      }
    : rawStatus === 'expired'
    ? {
        label: 'Expired',
        dot: 'bg-rose-400',
        badge: 'bg-rose-950/45 text-rose-100 ring-1 ring-rose-300/40',
      }
    : rawStatus === 'expiring'
    ? {
        label: 'Expiring Soon',
        dot: 'bg-amber-300',
        badge: 'bg-amber-950/35 text-amber-100 ring-1 ring-amber-200/40',
      }
    : {
        label: 'Active Pass',
        dot: 'bg-emerald-300',
        badge: 'bg-emerald-300/18 text-emerald-50 ring-1 ring-emerald-200/35',
      }

  const handleStepMember = (delta) => {
    if (!members.length) return
    const nextIdx = (currentIdx + delta + members.length) % members.length
    onSelectMember(members[nextIdx].id)
  }

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(selectedMember.id)
      setCopiedId(true)
      onNotify?.(`Copied pass ID ${selectedMember.id}`)
      setTimeout(() => setCopiedId(false), 1800)
    } catch {
      onNotify?.(`Pass ID: ${selectedMember.id}`)
    }
  }

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${GYM_INFO.name}, ${GYM_INFO.address}`)
      setCopiedAddress(true)
      onNotify?.('Gym address copied!')
      setTimeout(() => setCopiedAddress(false), 1800)
    } catch {
      onNotify?.(GYM_INFO.address)
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-4 pb-28 animate-pass-in">
      {/* Frosted Glass Member Switcher */}
      <div className="glass-card rounded-2xl p-2 pl-2.5 flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl dark-green-surface text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 ring-1 ring-emerald-400/30">
          {getInitials(selectedMember.name)}
        </div>

        <div className="flex-1 min-w-0">
          <label htmlFor="member-pass-select" className="sr-only">
            Preview Member Pass
          </label>
          <select
            id="member-pass-select"
            value={selectedMember.id}
            onChange={(e) => onSelectMember(e.target.value)}
            className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#0A0F0D] focus:outline-none truncate cursor-pointer pr-1"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id} — {m.name}
              </option>
            ))}
          </select>
          <div className="text-[10px] font-medium text-emerald-800/70 leading-none mt-0.5 flex items-center gap-1">
            <UserCheck className="w-3 h-3 text-emerald-600" />
            <span>
              Pass {currentIdx + 1} of {members.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleStepMember(-1)}
            aria-label="Previous member"
            className="w-8 h-8 rounded-xl bg-white/75 hover:bg-emerald-50 text-[#064E3B] border border-emerald-900/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleStepMember(1)}
            aria-label="Next member"
            className="w-8 h-8 rounded-xl bg-white/75 hover:bg-emerald-50 text-[#064E3B] border border-emerald-900/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Hero Digital Pass Card — Obsidian + Dark Green + Light Green Glass */}
      <article className="pass-hero-surface text-white rounded-[28px] shadow-green-glow relative overflow-hidden">
        {/* Ambient mint dot texture & glowing orbs */}
        <div className="pass-dot-grid absolute inset-0 opacity-45 pointer-events-none" />
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-emerald-300/25 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 bottom-16 w-36 h-36 rounded-full bg-black/40 blur-2xl pointer-events-none" />

        {/* Upper Identity Section */}
        <div className="relative z-10 p-5 sm:p-6 pb-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl glass-pill flex items-center justify-center shrink-0">
                <Dumbbell className="w-4 h-4 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200 leading-none">
                  Muscles Crusher
                </div>
                <div className="text-[10px] font-medium text-emerald-100/70 leading-tight truncate">
                  Kankarbagh, Patna
                </div>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shrink-0 ${statusMeta.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
              {statusMeta.label}
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-[26px] sm:text-[28px] font-extrabold tracking-tight leading-tight text-white">
              {selectedMember.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/35 hover:bg-black/50 backdrop-blur-md border border-emerald-300/20 font-mono text-[11px] font-bold tracking-wide text-emerald-200 transition-colors cursor-pointer"
                title="Copy member ID"
              >
                <span>{selectedMember.id}</span>
                {copiedId ? (
                  <Check className="w-3 h-3 text-emerald-300" />
                ) : (
                  <Copy className="w-3 h-3 text-emerald-200/70" />
                )}
              </button>
              <span className="text-xs font-semibold text-white/95">
                {selectedMember.planType}
              </span>
              {selectedMember.goal && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full glass-pill text-[10px] font-semibold text-emerald-100">
                  <Target className="w-3 h-3 text-emerald-300" />
                  {selectedMember.goal}
                </span>
              )}
            </div>
          </div>

          {/* Validity Progress Strip */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-50/95 tabular-nums">
              <span>
                {daysLeft < 0
                  ? `Expired ${Math.abs(daysLeft)}d ago`
                  : daysLeft === 0
                  ? 'Expires today'
                  : `${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining`}
              </span>
              <span className="text-emerald-200/90">
                {formatDateShort(selectedMember.expiryDate)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-black/35 overflow-hidden ring-1 ring-white/10">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  rawStatus === 'expired' && !isRenewed
                    ? 'bg-rose-400'
                    : rawStatus === 'expiring' && !isRenewed
                    ? 'bg-amber-300'
                    : 'bg-gradient-to-r from-emerald-300 via-emerald-200 to-white'
                }`}
                style={{ width: `${isRenewed ? 100 : remainingPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Perforated Ticket Divider with Side Notches */}
        <div className="relative flex items-center my-0.5">
          <div className="w-5 h-5 rounded-full bg-[#EEF5F0] -ml-2.5 shrink-0 shadow-inner" />
          <div className="flex-1 border-t-2 border-dashed border-emerald-200/30 mx-2" />
          <div className="w-5 h-5 rounded-full bg-[#EEF5F0] -mr-2.5 shrink-0 shadow-inner" />
        </div>

        {/* Lower QR Stub Section */}
        <div className="relative z-10 p-5 sm:p-6 pt-4 space-y-4">
          <button
            type="button"
            onClick={() => setQrExpanded(true)}
            className="group w-full bg-white/95 backdrop-blur-md rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-center shadow-xl ring-1 ring-white/90 transition-transform active:scale-[0.985] cursor-pointer relative"
          >
            {/* Corner brackets in light green / dark green */}
            <span className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-emerald-500/70 rounded-tl-md" />
            <span className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-emerald-500/70 rounded-tr-md" />
            <span className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-emerald-500/70 rounded-bl-md" />
            <span className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-emerald-500/70 rounded-br-md" />

            <QRCodeSVG
              value={qrPayload}
              size={164}
              level="M"
              fgColor="#052E16"
              bgColor="#FFFFFF"
            />

            <div className="mt-3 flex items-center gap-2">
              <span className="font-mono text-xs font-bold tracking-widest text-[#0A0F0D]">
                {selectedMember.id}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 group-hover:bg-emerald-100 text-[10px] font-semibold text-emerald-800 transition-colors">
                <Maximize2 className="w-2.5 h-2.5" />
                Enlarge
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Show at front desk to check in
            </p>
          </button>

          {/* Frosted Glass Streak & Validity Pills */}
          <div className="grid grid-cols-3 gap-2">
            <div className="glass-pill rounded-2xl px-2.5 py-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-200">
                <Flame className="w-3 h-3 text-emerald-300 fill-emerald-300/70" />
                Streak
              </div>
              <div className="font-display text-base font-extrabold tabular-nums mt-0.5 leading-tight text-white">
                {selectedMember.streakDays}d
              </div>
            </div>

            <div className="glass-pill rounded-2xl px-2.5 py-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-200">
                <CalendarDays className="w-3 h-3 text-emerald-300" />
                Valid Till
              </div>
              <div className="font-display text-xs font-extrabold tabular-nums mt-1 leading-tight truncate text-white">
                {formatDateShort(selectedMember.expiryDate).replace(/\s+\d{4}$/, '')}
              </div>
            </div>

            <div
              className={`rounded-2xl px-2.5 py-2.5 backdrop-blur-md border ${
                checkedInToday
                  ? 'bg-emerald-400/28 border-emerald-200/50'
                  : 'glass-pill'
              }`}
            >
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-100">
                <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                Today
              </div>
              <div className="font-display text-xs font-extrabold mt-1 leading-tight truncate text-white">
                {checkedInToday ? 'Checked In' : 'Pending'}
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Contextual Status Alerts */}
      {checkedInToday && (
        <div className="bg-emerald-100/75 backdrop-blur-md border border-emerald-300/70 rounded-2xl px-4 py-3 flex items-center gap-3 text-[#052E16]">
          <div className="w-8 h-8 rounded-xl cta-green-gradient text-[#052E16] flex items-center justify-center shrink-0 shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold">You&apos;re checked in today!</div>
            <p className="text-[11px] text-[#065F46]">
              Keep your {selectedMember.streakDays}-day streak alive — crush your session.
            </p>
          </div>
        </div>
      )}

      {rawStatus === 'expired' && !isRenewed && (
        <div className="glass-dark text-white rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/30 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold">Membership Expired</div>
              <p className="text-[11px] text-emerald-100/65 truncate">
                Ended {formatDateShort(selectedMember.expiryDate)} • Renew at front desk
              </p>
            </div>
          </div>
          <a
            href={`tel:${GYM_INFO.phone.replace(/\s+/g, '')}`}
            className="px-3.5 py-2 rounded-xl cta-green-gradient text-[#052E16] text-[11px] font-extrabold shrink-0 shadow-mint-glow"
          >
            Renew
          </a>
        </div>
      )}

      {rawStatus === 'expiring' && !isRenewed && (
        <div className="bg-amber-50/85 backdrop-blur-md border border-amber-200/90 rounded-2xl px-4 py-3 flex items-center gap-3 text-amber-950">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <div className="min-w-0 text-xs">
            <span className="font-bold">
              {daysLeft === 0
                ? 'Expires today!'
                : `Expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`}
            </span>{' '}
            <span className="text-amber-800/90">
              Visit the front desk to renew without breaking your streak.
            </span>
          </div>
        </div>
      )}

      {selectedMember.dueAmount > 0 && (
        <div className="glass-card border-rose-300/60 rounded-2xl p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/70 flex items-center justify-center shrink-0">
              <IndianRupee className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0A0F0D]">
                Pending Balance: {formatINR(selectedMember.dueAmount)}
              </div>
              <div className="text-[11px] text-slate-600">
                Paid {formatINR(selectedMember.paidAmount)} of {formatINR(selectedMember.totalFee)}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onMarkPaid(selectedMember.id)}
            className="px-3.5 py-2 rounded-xl cta-green-gradient text-[#052E16] text-xs font-extrabold hover:opacity-95 transition-opacity shrink-0 cursor-pointer shadow-sm"
          >
            Pay Due
          </button>
        </div>
      )}

      {/* Quick Stats Trio — Glassmorphic Bento Cards */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="glass-card rounded-2xl p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-900/55">
            This Month
          </div>
          <div className="font-display text-xl font-extrabold text-[#0A0F0D] tabular-nums mt-1 leading-none">
            {monthPresent}
          </div>
          <div className="text-[10px] font-semibold text-emerald-600 mt-1">
            days present
          </div>
        </div>

        <div className="glass-card rounded-2xl p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-900/55">
            Fee Status
          </div>
          <div
            className={`font-display text-base font-extrabold tabular-nums mt-1.5 leading-none ${
              selectedMember.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {selectedMember.dueAmount > 0
              ? formatINR(selectedMember.dueAmount)
              : 'Settled'}
          </div>
          <div className="text-[10px] font-medium text-slate-600 mt-1">
            {selectedMember.dueAmount > 0
              ? 'balance due'
              : `${formatINR(selectedMember.paidAmount)} paid`}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-900/55">
            {batchInfo.period}
          </div>
          <div className="font-display text-sm font-extrabold text-[#0A0F0D] tabular-nums mt-1.5 leading-tight">
            {batchInfo.time}
          </div>
          <div className="text-[10px] font-medium text-slate-600 mt-1 truncate">
            {selectedMember.trainer}
          </div>
        </div>
      </section>

      {/* Interactive Monthly Attendance Calendar */}
      <MemberAttendanceCalendar
        attendance={selectedMember.attendance}
        streakDays={selectedMember.streakDays}
      />

      {/* Plan & Profile Details Card */}
      <section className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[15px] font-bold text-[#0A0F0D]">
            Membership Details
          </h3>
          <span className="text-[11px] font-bold text-[#064E3B] bg-emerald-100/90 ring-1 ring-emerald-300/60 px-2.5 py-0.5 rounded-full">
            {selectedMember.planType}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/65 rounded-2xl p-3 border border-white/80">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <UserCheck className="w-3 h-3 text-emerald-600" />
              Trainer
            </div>
            <div className="text-xs font-bold text-[#0A0F0D] mt-1 truncate">
              {selectedMember.trainer || 'Assigned at desk'}
            </div>
          </div>

          <div className="bg-white/65 rounded-2xl p-3 border border-white/80">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3 text-emerald-600" />
              Batch Slot
            </div>
            <div className="text-xs font-bold text-[#0A0F0D] mt-1 truncate">
              {selectedMember.batch || 'Flexible'}
            </div>
          </div>

          <div className="bg-white/65 rounded-2xl p-3 border border-white/80">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <CalendarDays className="w-3 h-3 text-emerald-600" />
              Started On
            </div>
            <div className="text-xs font-bold text-[#0A0F0D] mt-1 tabular-nums">
              {formatDateShort(selectedMember.startDate)}
            </div>
          </div>

          <div className="bg-white/65 rounded-2xl p-3 border border-white/80">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <CreditCard className="w-3 h-3 text-emerald-600" />
              Total Fee
            </div>
            <div className="text-xs font-bold text-[#0A0F0D] mt-1 tabular-nums">
              {formatINR(selectedMember.totalFee)}
            </div>
          </div>
        </div>
      </section>

      {/* Gym Location & Live Hours Card */}
      <section className="glass-card rounded-3xl p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl dark-green-surface text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-[#0A0F0D]">
                {GYM_INFO.name}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                {GYM_INFO.address}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
              gymStatus.isOpen
                ? 'bg-emerald-100 text-[#064E3B] ring-1 ring-emerald-300'
                : 'bg-slate-200/80 text-slate-700 ring-1 ring-slate-300'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                gymStatus.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'
              }`}
            />
            {gymStatus.isOpen ? 'Open' : 'Closed'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/65 rounded-2xl p-3 border border-white/80">
          <div>
            <div className="text-slate-500 font-semibold">Mon – Sat</div>
            <div className="font-bold text-[#0A0F0D] mt-0.5 tabular-nums">5 AM – 10 PM</div>
          </div>
          <div className="border-l border-emerald-900/10 pl-3">
            <div className="text-slate-500 font-semibold">Sunday</div>
            <div className="font-bold text-[#0A0F0D] mt-0.5 tabular-nums">5 AM – 8 PM</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyAddress}
            className="py-2.5 px-3 rounded-xl bg-white/80 hover:bg-emerald-50 text-[#0A0F0D] border border-emerald-900/10 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedAddress ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-emerald-700" />
            )}
            {copiedAddress ? 'Copied' : 'Copy Address'}
          </button>
          <a
            href={`tel:${GYM_INFO.phone.replace(/\s+/g, '')}`}
            className="py-2.5 px-3 rounded-xl dark-green-surface hover:opacity-95 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-opacity"
          >
            <Phone className="w-3.5 h-3.5 text-emerald-300" />
            {GYM_INFO.phone}
          </a>
        </div>
      </section>

      {/* Bottom Floating Obsidian Glass Quick Action Bar */}
      <div className="fixed bottom-4 inset-x-4 z-30 flex justify-center pointer-events-none">
        <nav
          aria-label="Member Pass Quick Actions"
          className="pointer-events-auto w-full max-w-md glass-dark text-white rounded-3xl p-2 grid grid-cols-4 gap-1"
        >
          <button
            type="button"
            onClick={() => setQrExpanded(true)}
            className="py-2.5 rounded-2xl hover:bg-emerald-400/15 active:bg-emerald-400/20 transition-colors flex flex-col items-center gap-1 cursor-pointer"
          >
            <Maximize2 className="w-4 h-4 text-emerald-300" />
            <span className="text-[10px] font-semibold text-emerald-50">Full QR</span>
          </button>

          <button
            type="button"
            onClick={() =>
              selectedMember.dueAmount > 0
                ? onMarkPaid(selectedMember.id)
                : onNotify?.('All dues are settled on this pass!')
            }
            className="py-2.5 rounded-2xl hover:bg-emerald-400/15 active:bg-emerald-400/20 transition-colors flex flex-col items-center gap-1 cursor-pointer"
          >
            <IndianRupee
              className={`w-4 h-4 ${
                selectedMember.dueAmount > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            />
            <span className="text-[10px] font-semibold text-emerald-50">
              {selectedMember.dueAmount > 0 ? 'Pay Due' : 'Fee Paid'}
            </span>
          </button>

          <a
            href={`tel:${GYM_INFO.phone.replace(/\s+/g, '')}`}
            className="py-2.5 rounded-2xl hover:bg-emerald-400/15 active:bg-emerald-400/20 transition-colors flex flex-col items-center gap-1"
          >
            <Phone className="w-4 h-4 text-emerald-200/80" />
            <span className="text-[10px] font-semibold text-emerald-50">Call Desk</span>
          </a>

          <button
            type="button"
            onClick={handleCopyId}
            className="py-2.5 rounded-2xl hover:bg-emerald-400/15 active:bg-emerald-400/20 transition-colors flex flex-col items-center gap-1 cursor-pointer"
          >
            {copiedId ? (
              <Check className="w-4 h-4 text-emerald-300" />
            ) : (
              <Copy className="w-4 h-4 text-emerald-200/80" />
            )}
            <span className="text-[10px] font-semibold text-emerald-50">
              {copiedId ? 'Copied' : 'Copy ID'}
            </span>
          </button>
        </nav>
      </div>

      {/* Fullscreen High-Contrast QR Scan Modal */}
      {qrExpanded && (
        <div
          className="fixed inset-0 z-50 bg-[#052E16]/85 backdrop-blur-md flex items-center justify-center p-5"
          onClick={() => setQrExpanded(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Expanded QR Pass"
        >
          <div
            className="w-full max-w-sm bg-white/95 backdrop-blur-xl rounded-[32px] p-6 text-center shadow-2xl ring-1 ring-emerald-200/60 space-y-5 relative animate-pass-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrExpanded(false)}
              aria-label="Close expanded QR"
              className="w-9 h-9 rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] flex items-center justify-center absolute top-4 right-4 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="pt-2">
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                {GYM_INFO.name}
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#0A0F0D] mt-1">
                {selectedMember.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{selectedMember.planType}</p>
            </div>

            <div className="bg-emerald-50/70 rounded-3xl p-6 inline-flex flex-col items-center border border-emerald-200/80">
              <QRCodeSVG
                value={qrPayload}
                size={230}
                level="M"
                fgColor="#052E16"
                bgColor="transparent"
              />
              <div className="font-mono text-sm font-bold tracking-[0.18em] text-[#052E16] mt-4">
                {selectedMember.id}
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Hold steady near the Kankarbagh front-desk scanner.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
