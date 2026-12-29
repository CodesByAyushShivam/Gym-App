import {
  CalendarDays,
  CheckCircle2,
  MessageCircle,
  RefreshCw,
  X,
} from 'lucide-react'
import { GYM_INFO, formatDateShort, formatINR, getDaysRemaining } from '../data/seedData'
import { getExpiryDotCategory } from './ExpiryCalendar'

function sanitizeIndianPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  if (digits.length === 12 && digits.startsWith('91')) return digits
  if (digits.length > 10) return `91${digits.slice(-10)}`
  return `91${digits}`
}

function buildWhatsAppUrl(member) {
  const waPhone = sanitizeIndianPhone(member.phone)
  const daysLeft = getDaysRemaining(member.expiryDate)
  const expiryText =
    daysLeft < 0
      ? `expired on ${formatDateShort(member.expiryDate)}`
      : daysLeft === 0
      ? `expires today (${formatDateShort(member.expiryDate)})`
      : daysLeft === 1
      ? `expires tomorrow (${formatDateShort(member.expiryDate)})`
      : `expires in ${daysLeft} days (${formatDateShort(member.expiryDate)})`

  const duePart =
    member.dueAmount > 0 ? ` Pending due: ${formatINR(member.dueAmount)}.` : ''

  const message = `Hi ${member.name}, this is a quick reminder from ${GYM_INFO.name} (Malahi Pakri, Kankarbagh). Your ${member.planType} membership (${member.id}) ${expiryText}.${duePart} Renew at the front desk to keep your streak going! 💪`

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`
}

export default function DateMembersDrawer({
  selectedDate,
  members,
  onClose,
  onRenewMember,
  onMarkPaid,
}) {
  if (!selectedDate) return null

  const dayMembers = members.filter((m) => m.expiryDate === selectedDate)

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#052E16]/45 backdrop-blur-[4px]"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 w-full max-w-md gym-ambient-bg h-full shadow-2xl flex flex-col border-l border-emerald-200/60">
        {/* Header */}
        <div className="dark-green-surface text-white px-6 py-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-emerald-300 font-semibold flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" />
              Expiry Details
            </div>
            <h3 className="font-display text-lg font-extrabold mt-0.5">{formatDateShort(selectedDate)}</h3>
            <p className="text-xs text-emerald-100/70">
              {dayMembers.length} {dayMembers.length === 1 ? 'member' : 'members'} on this date
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-2xl glass-pill hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {dayMembers.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center shadow-soft">
              <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <div className="font-bold text-[#0A0F0D]">No memberships expiring</div>
              <p className="text-xs text-slate-500 mt-1">
                Select a red, amber, or green highlighted date to view reminders.
              </p>
            </div>
          ) : (
            dayMembers.map((member) => {
              const cat = getExpiryDotCategory(member)
              const daysLeft = getDaysRemaining(member.expiryDate)
              const badgeClass =
                cat === 'renewed'
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : cat === 'urgent'
                  ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                  : cat === 'soon'
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'

              const statusLabel = member.renewed
                ? 'Renewed'
                : daysLeft < 0
                ? `Expired ${Math.abs(daysLeft)}d ago`
                : daysLeft === 0
                ? 'Expires today'
                : daysLeft === 1
                ? 'Expires tomorrow'
                : `${daysLeft} days left`

              return (
                <div
                  key={member.id}
                  className="glass-card rounded-3xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-[#0A0F0D] flex items-center gap-2 flex-wrap">
                        <span>{member.name}</span>
                        <span className="text-[11px] font-medium text-slate-400">
                          {member.id}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {member.planType} • {member.phone}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${badgeClass}`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs bg-white/65 rounded-2xl px-3 py-2 border border-white/80">
                    <span className="text-slate-500">
                      Paid:{' '}
                      <strong className="text-emerald-700">{formatINR(member.paidAmount)}</strong>
                    </span>
                    <span className="text-slate-500">
                      Due:{' '}
                      <strong
                        className={member.dueAmount > 0 ? 'text-rose-600' : 'text-slate-700'}
                      >
                        {formatINR(member.dueAmount)}
                      </strong>
                    </span>
                  </div>

                  {/* WhatsApp Reminder Button */}
                  <a
                    href={buildWhatsAppUrl(member)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-2xl bg-[#25D366] hover:bg-[#1fb858] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send WhatsApp Reminder
                  </a>

                  {/* Secondary actions */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onRenewMember(member.id)}
                      className="py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Renew
                    </button>
                    {member.dueAmount > 0 ? (
                      <button
                        onClick={() => onMarkPaid(member.id)}
                        className="py-2 px-2 rounded-xl dark-green-surface hover:opacity-95 text-emerald-200 text-[11px] font-semibold flex items-center justify-center gap-1 transition-opacity cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Clear Due
                      </button>
                    ) : (
                      <div className="py-2 px-2 rounded-xl bg-slate-50 text-slate-400 text-[11px] font-semibold flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Settled
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </aside>
    </div>
  )
}
