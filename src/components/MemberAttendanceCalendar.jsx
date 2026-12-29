import { useMemo, useState } from 'react'
import { CalendarDays, CheckCircle2, Clock, Flame, XCircle } from 'lucide-react'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function toIsoDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function formatReadableDate(iso) {
  const d = new Date(`${iso}T00:00:00`)
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function MemberAttendanceCalendar({ attendance = {}, streakDays = 0 }) {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()
  const todayDay = today.getDate()
  const todayIso = toIsoDate(year, month, todayDay)

  const [selectedIso, setSelectedIso] = useState(todayIso)

  const monthLabel = useMemo(
    () =>
      new Date(year, month, 1).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      }),
    [year, month]
  )

  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells = []
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  let presentCount = 0
  let absentCount = 0
  for (let d = 1; d <= todayDay; d++) {
    const key = toIsoDate(year, month, d)
    if (attendance[key] === 'Present') {
      presentCount++
    } else if (d < todayDay) {
      absentCount++
    }
  }

  const trackedDays = presentCount + absentCount
  const consistencyPct = trackedDays > 0 ? Math.round((presentCount / trackedDays) * 100) : 0

  const selectedDayNum = Number(selectedIso.split('-')[2])
  const selectedStatus = attendance[selectedIso] || 'Absent'
  const isSelectedToday = selectedIso === todayIso
  const isSelectedFuture = selectedIso > todayIso

  return (
    <section className="glass-card rounded-3xl p-5 space-y-4">
      {/* Header + Streak Pill */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl dark-green-surface text-emerald-300 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-[15px] font-bold text-[#0A0F0D] leading-tight">
              Monthly Attendance
            </h3>
            <p className="text-xs text-slate-600">{monthLabel}</p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100/90 text-[#064E3B] ring-1 ring-emerald-300/70 text-xs font-bold tabular-nums">
          <Flame className="w-3.5 h-3.5 fill-emerald-500 text-emerald-600" />
          <span>{streakDays}d streak</span>
        </div>
      </div>

      {/* Consistency Ratio Bar */}
      <div className="bg-white/65 rounded-2xl p-3.5 space-y-2.5 border border-white/80">
        <div className="flex items-end justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-2xl font-extrabold text-[#052E16] tabular-nums leading-none">
              {consistencyPct}%
            </span>
            <span className="text-xs font-medium text-slate-500">consistency</span>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
            <span className="text-emerald-700">{presentCount} Present</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500">{absentCount} Missed</span>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-emerald-950/10 overflow-hidden">
          <div
            className="h-full rounded-full cta-green-gradient transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, consistencyPct))}%` }}
          />
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 pt-0.5">
        {WEEKDAYS.map((wd, i) => (
          <div
            key={`${wd}-${i}`}
            className="text-center text-[10px] font-bold uppercase tracking-wider text-emerald-900/45 py-0.5"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Interactive Month Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="aspect-square max-h-10" />
          }

          const dateIso = toIsoDate(year, month, day)
          const status = attendance[dateIso] || 'Absent'
          const isToday = dateIso === todayIso
          const isFuture = day > todayDay
          const isSelected = dateIso === selectedIso

          let cellClass = 'bg-transparent text-slate-400/70 font-medium hover:bg-white/60'
          if (status === 'Present' && isToday) {
            cellClass =
              'hero-green-gradient text-white font-bold shadow-sm ring-2 ring-emerald-300 ring-offset-1'
          } else if (status === 'Present') {
            cellClass =
              'bg-gradient-to-br from-emerald-500 to-emerald-700 text-white font-bold shadow-xs hover:brightness-105'
          } else if (isToday) {
            cellClass =
              'bg-emerald-50 text-[#064E3B] border-2 border-dashed border-emerald-500 font-extrabold'
          } else if (!isFuture) {
            cellClass =
              'bg-black/[0.06] text-slate-600 font-semibold hover:bg-black/[0.1]'
          }

          return (
            <button
              key={dateIso}
              type="button"
              onClick={() => setSelectedIso(dateIso)}
              className={`aspect-square max-h-10 w-full rounded-xl flex items-center justify-center text-xs tabular-nums transition-all cursor-pointer relative ${cellClass} ${
                isSelected ? 'scale-[1.06] ring-2 ring-[#0A0F0D] ring-offset-1 z-10' : ''
              }`}
              title={`${formatReadableDate(dateIso)}: ${
                isFuture ? 'Upcoming' : status === 'Present' ? 'Present' : isToday ? 'Pending scan' : 'Missed'
              }`}
            >
              {day}
              {isToday && status !== 'Present' && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute -top-0.5 -right-0.5 animate-pulse" />
              )}
            </button>
          )
        })}
      </div>

      {/* Selected Day Detail Pill */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white/70 border border-white/85 text-xs">
        <span className="font-semibold text-[#0A0F0D]">
          {Number.isFinite(selectedDayNum) ? formatReadableDate(selectedIso) : monthLabel}
        </span>
        {isSelectedFuture ? (
          <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
            <Clock className="w-3.5 h-3.5" />
            Upcoming
          </span>
        ) : selectedStatus === 'Present' ? (
          <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Checked In
          </span>
        ) : isSelectedToday ? (
          <span className="inline-flex items-center gap-1 font-bold text-[#064E3B]">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            Awaiting Scan
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
            <XCircle className="w-3.5 h-3.5" />
            Missed
          </span>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-medium text-slate-600 border-t border-emerald-900/10">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-md bg-emerald-600" />
            Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-md bg-black/10 ring-1 ring-black/15" />
            Missed
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-md border-2 border-dashed border-emerald-500 bg-emerald-50" />
          Today
        </span>
      </div>
    </section>
  )
}
