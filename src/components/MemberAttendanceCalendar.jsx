import { Flame, CalendarDays } from 'lucide-react'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toIsoDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export default function MemberAttendanceCalendar({ attendance = {}, streakDays = 0 }) {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()
  const todayDay = today.getDate()
  const todayIso = toIsoDate(year, month, todayDay)

  const monthLabel = new Date(year, month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })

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

  return (
    <div className="bg-white rounded-3xl p-5 shadow-soft space-y-4">
      {/* Header + Streak Badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111827] leading-tight">
              Attendance Calendar
            </h3>
            <p className="text-[11px] text-slate-500">{monthLabel}</p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 text-orange-700 ring-1 ring-orange-200 text-xs font-extrabold">
          <Flame className="w-3.5 h-3.5 text-orange-500" />
          <span>{streakDays}d Streak</span>
        </div>
      </div>

      {/* Quick Counts */}
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-2xl bg-emerald-50 border border-emerald-100 px-3 py-2 flex items-center justify-between">
          <span className="text-emerald-700 font-medium">Present</span>
          <span className="font-extrabold text-emerald-800">{presentCount}</span>
        </div>
        <div className="rounded-2xl bg-rose-50 border border-rose-100 px-3 py-2 flex items-center justify-between">
          <span className="text-rose-700 font-medium">Absent</span>
          <span className="font-extrabold text-rose-800">{absentCount}</span>
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400 py-0.5"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Month Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-9" />
          }

          const dateIso = toIsoDate(year, month, day)
          const status = attendance[dateIso] || 'Absent'
          const isToday = dateIso === todayIso
          const isFuture = day > todayDay

          let cellClass = 'bg-slate-50 text-slate-300 border border-transparent'
          let title = `${dateIso}: Upcoming`

          if (status === 'Present') {
            cellClass = 'bg-emerald-500 text-white font-bold shadow-xs'
            title = `${dateIso}: Present`
          } else if (isToday) {
            cellClass =
              'bg-white text-[#111827] border-2 border-dashed border-orange-400 font-bold'
            title = `${dateIso}: Awaiting gatekeeper scan`
          } else if (!isFuture) {
            cellClass = 'bg-rose-500/90 text-white font-semibold'
            title = `${dateIso}: Absent`
          }

          return (
            <div
              key={dateIso}
              title={title}
              className={`h-9 rounded-xl flex items-center justify-center text-xs transition-transform ${cellClass}`}
            >
              {day}
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 border-t border-slate-100">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            Absent
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-orange-400" />
          Today (Gatekeeper)
        </span>
      </div>
    </div>
  )
}
