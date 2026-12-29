import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { getDaysRemaining } from '../data/seedData'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toIsoDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function getExpiryDotCategory(member) {
  if (member.renewed) return 'renewed'
  const daysLeft = getDaysRemaining(member.expiryDate)
  if (daysLeft <= 1) return 'urgent' // expired, today, or tomorrow
  if (daysLeft <= 3) return 'soon' // 2–3 days left
  return 'normal'
}

export default function ExpiryCalendar({ members, selectedDate, onSelectDate }) {
  const today = new Date()
  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate())

  const [cursor, setCursor] = useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  })

  const membersByDate = useMemo(() => {
    const map = {}
    for (const m of members) {
      if (!m.expiryDate) continue
      if (!map[m.expiryDate]) map[m.expiryDate] = []
      map[m.expiryDate].push(m)
    }
    return map
  }, [members])

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })

  const firstDayOfMonth = new Date(cursor.year, cursor.month, 1).getDay()
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate()

  const cells = []
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null)
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(day)
  }

  const goPrev = () => {
    setCursor((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    )
  }

  const goNext = () => {
    setCursor((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    )
  }

  const goToday = () => {
    setCursor({ year: today.getFullYear(), month: today.getMonth() })
  }

  return (
    <div className="glass-card rounded-3xl p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl dark-green-surface text-emerald-300 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0A0F0D]">Membership Expiry Calendar</h2>
            <p className="text-xs text-slate-600">
              Click any highlighted date to view members & send WhatsApp reminders
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={goPrev}
            className="p-2 rounded-xl bg-white/80 hover:bg-emerald-50 text-[#064E3B] border border-emerald-900/10 transition-colors cursor-pointer"
            title="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={goToday}
            className="px-3 py-1.5 rounded-xl bg-white/80 hover:bg-emerald-50 text-xs font-semibold text-[#0A0F0D] border border-emerald-900/10 transition-colors cursor-pointer min-w-[132px] text-center"
            title="Jump to current month"
          >
            {monthLabel}
          </button>
          <button
            onClick={goNext}
            className="p-2 rounded-xl bg-white/80 hover:bg-emerald-50 text-[#064E3B] border border-emerald-900/10 transition-colors cursor-pointer"
            title="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          Today / Tomorrow (or Expired)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          2–3 Days Left
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          Renewed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          Later this cycle
        </span>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400 py-1"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Month Grid */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-14 sm:h-16 rounded-2xl bg-transparent" />
          }

          const dateIso = toIsoDate(cursor.year, cursor.month, day)
          const list = membersByDate[dateIso] || []
          const isToday = dateIso === todayIso
          const isSelected = dateIso === selectedDate

          const categories = list.map(getExpiryDotCategory)
          const hasUrgent = categories.includes('urgent')
          const hasSoon = categories.includes('soon')
          const hasRenewed = categories.includes('renewed')
          const hasAny = list.length > 0

          let cellStyle = 'bg-white/60 text-slate-700 hover:bg-emerald-50 border border-white/80'
          if (hasUrgent) {
            cellStyle =
              'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100/80'
          } else if (hasSoon) {
            cellStyle =
              'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100/80'
          } else if (hasRenewed) {
            cellStyle =
              'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100/80'
          } else if (hasAny) {
            cellStyle =
              'bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200/70'
          }

          if (isSelected) {
            cellStyle += ' ring-2 ring-emerald-500 ring-offset-1'
          }

          return (
            <button
              key={dateIso}
              type="button"
              onClick={() => onSelectDate(dateIso)}
              className={`h-14 sm:h-16 rounded-2xl p-1.5 sm:p-2 flex flex-col justify-between items-start transition-all cursor-pointer text-left relative ${cellStyle}`}
            >
              <div className="w-full flex items-center justify-between">
                <span
                  className={`text-xs sm:text-sm font-bold leading-none ${
                    isToday
                      ? 'dark-green-surface text-emerald-300 px-1.5 py-0.5 rounded-lg'
                      : ''
                  }`}
                >
                  {day}
                </span>
                {hasAny && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                      hasUrgent
                        ? 'bg-rose-500 text-white'
                        : hasSoon
                        ? 'bg-amber-500 text-white'
                        : hasRenewed
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-600 text-white'
                    }`}
                  >
                    {list.length}
                  </span>
                )}
              </div>

              {hasAny && (
                <div className="flex items-center gap-1 flex-wrap">
                  {list.slice(0, 3).map((m) => {
                    const cat = getExpiryDotCategory(m)
                    const dotColor =
                      cat === 'urgent'
                        ? 'bg-rose-500'
                        : cat === 'soon'
                        ? 'bg-amber-500'
                        : cat === 'renewed'
                        ? 'bg-emerald-500'
                        : 'bg-slate-400'
                    return (
                      <span
                        key={m.id}
                        className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${dotColor}`}
                        title={`${m.name} (${m.planType})`}
                      />
                    )
                  })}
                  {list.length > 3 && (
                    <span className="text-[9px] font-bold opacity-75">+{list.length - 3}</span>
                  )}
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
