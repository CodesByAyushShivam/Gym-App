import { useCallback, useEffect, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Activity,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Dumbbell,
  Flame,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react'
import {
  GYM_INFO,
  buildInitialEquipmentIssues,
  formatDateShort,
  formatINR,
  getMemberStatus,
} from './data/seedData'
import OwnerDashboard from './components/OwnerDashboard'
import MemberAttendanceCalendar from './components/MemberAttendanceCalendar'
import GatekeepPage from './components/GatekeepPage'
import CursorGlow from './components/CursorGlow'

function getLocalTodayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

function addDaysToIso(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00`)
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

function getCurrentRoute() {
  const path = window.location.pathname
  if (/^\/admin(\/|$)/i.test(path)) return 'admin'
  if (/^\/gatekeep(\/|$)/i.test(path)) return 'gatekeep'
  return 'member'
}

export default function App() {
  const [members, setMembers] = useState([])
  const [equipmentIssues, setEquipmentIssues] = useState(buildInitialEquipmentIssues)
  const [selectedMemberId, setSelectedMemberId] = useState('MCG-2001')
  const [loading, setLoading] = useState(true)
  const [route, setRoute] = useState(getCurrentRoute)
  const [activeNav, setActiveNav] = useState('overview') // 'overview' | 'members' | 'equipment'
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedDate, setSelectedDate] = useState(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const isAdminRoute = route === 'admin'
  const isGatekeepRoute = route === 'gatekeep'
  const todayIso = getLocalTodayIso()

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/users', { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json()
      if (Array.isArray(data)) {
        setMembers(data)
        setSelectedMemberId((prev) =>
          prev && data.some((u) => u.id === prev) ? prev : data[0]?.id || ''
        )
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers()
    // Poll every 2 seconds so updates made on another device (e.g. phone /gatekeep -> laptop /) show live
    const interval = setInterval(fetchUsers, 2000)
    const onFocus = () => fetchUsers()
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', onFocus)
    }
  }, [fetchUsers])

  useEffect(() => {
    const onPopState = () => setRoute(getCurrentRoute())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2800)
    return () => clearTimeout(timer)
  }, [toast])

  const showToast = (message) => setToast(message)

  const handleRefreshData = async () => {
    await fetchUsers()
    setEquipmentIssues(buildInitialEquipmentIssues())
    setSearchQuery('')
    setStatusFilter('all')
    setSelectedDate(null)
    showToast('Synced latest records from src/data/users200.json.')
  }

  const handleAddMember = async ({
    name,
    phone,
    area,
    planType,
    durationDays,
    totalFee,
    paidAmount,
    startDate,
  }) => {
    const expiryDate = addDaysToIso(startDate, durationDays)
    try {
      const res = await fetch('/api/users/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          area,
          planType,
          totalFee,
          paidAmount,
          startDate,
          expiryDate,
        }),
      })
      if (!res.ok) return
      const created = await res.json()
      setMembers((prev) => [created, ...prev])
      setSelectedMemberId(created.id)
      showToast(`Added ${created.name} (${created.id}) to users200.json!`)
    } catch {
      showToast('Failed to save member to users200.json.')
    }
  }

  const handleRenewMember = async (memberId) => {
    try {
      const res = await fetch('/api/users/renew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: memberId }),
      })
      if (!res.ok) return
      const updated = await res.json()
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
      showToast(`${updated.name} marked as Renewed in users200.json!`)
    } catch {
      showToast('Failed to renew member.')
    }
  }

  const handleToggleCheckIn = async (memberId) => {
    try {
      const res = await fetch('/api/users/toggle-checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: memberId, date: todayIso }),
      })
      if (!res.ok) return
      const updated = await res.json()
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
      showToast(
        updated.attendance?.[todayIso] === 'Present'
          ? `${updated.name} checked in!`
          : `Undo check-in for ${updated.name}`
      )
    } catch {
      showToast('Failed to update attendance.')
    }
  }

  const handleMarkPaid = async (memberId) => {
    try {
      const res = await fetch('/api/users/mark-paid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: memberId }),
      })
      if (!res.ok) return
      const updated = await res.json()
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
      showToast(`Cleared dues for ${updated.name} in users200.json.`)
    } catch {
      showToast('Failed to update payment status.')
    }
  }

  const handleResolveIssue = (issueId) => {
    setEquipmentIssues((prev) =>
      prev.map((item) => (item.id === issueId ? { ...item, status: 'Resolved' } : item))
    )
    showToast(`Issue ${issueId} marked as Resolved.`)
  }

  const handleReopenIssue = (issueId) => {
    setEquipmentIssues((prev) =>
      prev.map((item) => (item.id === issueId ? { ...item, status: 'Open' } : item))
    )
    showToast(`Issue ${issueId} reopened.`)
  }

  const handleLookupMember = (memberId) => {
    const target = String(memberId || '').trim().toUpperCase()
    return members.find((m) => m.id.toUpperCase() === target) || null
  }

  const handleMarkAttendanceToday = async (memberId, dateIso) => {
    try {
      const res = await fetch('/api/users/mark-attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: memberId, date: dateIso }),
      })
      if (!res.ok) return
      const updated = await res.json()
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
    } catch {
      showToast('Failed to save attendance to users200.json.')
    }
  }

  const handleBellClick = () => {
    setActiveNav('overview')
    setTimeout(() => {
      document.getElementById('open-issues-card')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }, 60)
  }

  const stats = useMemo(() => {
    const totalMembers = members.length
    const activeCount = members.filter((m) => getMemberStatus(m) === 'active').length
    const expiringCount = members.filter((m) => getMemberStatus(m) === 'expiring').length
    const expiredCount = members.filter((m) => getMemberStatus(m) === 'expired').length
    const activeAndExpiringCount = members.filter(
      (m) => m.renewed || getMemberStatus(m) !== 'expired'
    ).length
    const checkedInToday = members.filter(
      (m) => m.attendance?.[todayIso] === 'Present'
    ).length
    const totalCollected = members.reduce((sum, m) => sum + (m.paidAmount || 0), 0)
    const totalDue = members.reduce((sum, m) => sum + (m.dueAmount || 0), 0)
    const membersWithDueCount = members.filter((m) => (m.dueAmount || 0) > 0).length
    const openIssues = equipmentIssues.filter((i) => i.status !== 'Resolved').length
    return {
      totalMembers,
      activeCount,
      expiringCount,
      expiredCount,
      activeAndExpiringCount,
      checkedInToday,
      totalCollected,
      totalDue,
      membersWithDueCount,
      openIssues,
    }
  }, [members, equipmentIssues, todayIso])

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return members.filter((m) => {
      const status = getMemberStatus(m)
      if (statusFilter !== 'all' && status !== statusFilter) return false
      if (!q) return true
      return (
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        (m.area || '').toLowerCase().includes(q) ||
        (m.planType || '').toLowerCase().includes(q)
      )
    })
  }, [members, searchQuery, statusFilter])

  const normalizedMembersForAdmin = useMemo(
    () =>
      filteredMembers.map((m) => ({
        ...m,
        checkedInToday: m.attendance?.[todayIso] === 'Present',
      })),
    [filteredMembers, todayIso]
  )

  const selectedMember = members.find((m) => m.id === selectedMemberId) || members[0]

  const qrPayload = useMemo(() => {
    if (!selectedMember) return JSON.stringify({ id: 'MCG-2001' })
    return JSON.stringify({ id: selectedMember.id })
  }, [selectedMember])

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827] flex">
      <CursorGlow />
      {/* Slim Dark Left Icon Sidebar (Admin /admin Route Only) */}
      {isAdminRoute && (
        <aside className="hidden md:flex w-20 bg-[#111827] text-white flex-col items-center py-6 justify-between shrink-0 sticky top-0 h-screen">
          <div className="flex flex-col items-center gap-6">
            <button
              onClick={() => setActiveNav('overview')}
              title={GYM_INFO.name}
              className="w-12 h-12 rounded-2xl hero-orange-gradient flex items-center justify-center shadow-orange-glow cursor-pointer relative"
            >
              <Dumbbell className="w-6 h-6 text-white" />
              <Flame className="w-3.5 h-3.5 text-yellow-200 absolute -top-1 -right-1 drop-shadow" />
            </button>

            <nav className="flex flex-col gap-3 mt-2">
              {[
                { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
                { id: 'members', label: 'Members Directory', icon: Users },
                { id: 'equipment', label: 'Open Issues', icon: Wrench },
              ].map((item) => {
                const Icon = item.icon
                const active = activeNav === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveNav(item.id)}
                    title={item.label}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
                      active
                        ? 'bg-white/15 text-orange-400'
                        : 'text-slate-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.id === 'equipment' && stats.openIssues > 0 && (
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500 ring-2 ring-[#111827] absolute top-2.5 right-2.5" />
                    )}
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              onClick={handleRefreshData}
              title="Refresh from users200.json"
              className="w-12 h-12 rounded-2xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 bg-[#F8F9FA]/90 backdrop-blur-md border-b border-slate-200/70 px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`${
                  isAdminRoute ? 'md:hidden ' : ''
                }w-10 h-10 rounded-2xl hero-orange-gradient flex items-center justify-center shrink-0 relative`}
              >
                <Dumbbell className="w-5 h-5 text-white" />
                <Flame className="w-3 h-3 text-yellow-200 absolute -top-0.5 -right-0.5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#111827] truncate">
                  Muscles Crusher Gym — Malahi Pakri
                </h1>
                <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                  <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                  <span className="truncate">
                    RK Complex, Kankarbagh, Patna • {GYM_INFO.timings}
                  </span>
                </p>
              </div>
            </div>

            {isAdminRoute && (
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <div className="relative hidden sm:block">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ID, name, phone..."
                    className="pl-10 pr-4 py-2 w-52 lg:w-64 rounded-2xl bg-white text-sm shadow-soft border border-slate-200/70 focus:outline-none focus:ring-2 focus:ring-orange-400/60"
                  />
                </div>

                <button
                  onClick={handleBellClick}
                  title={`${stats.openIssues} open equipment issue${stats.openIssues === 1 ? '' : 's'}`}
                  className="relative w-10 h-10 rounded-2xl bg-white shadow-soft border border-slate-200/70 flex items-center justify-center text-slate-700 hover:text-orange-600 transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {stats.openIssues > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#F8F9FA]">
                      {stats.openIssues}
                    </span>
                  )}
                </button>

                <button
                  onClick={handleRefreshData}
                  className="text-xs font-medium text-slate-500 hover:text-[#111827] px-2.5 py-2 rounded-xl hover:bg-white transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Reload latest records from src/data/users200.json"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Refresh JSON</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto">
            {loading && members.length === 0 ? (
              <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-soft text-center text-sm text-slate-500">
                Loading records from <code>src/data/users200.json</code>...
              </div>
            ) : isAdminRoute ? (
              <OwnerDashboard
                members={members}
                equipmentIssues={equipmentIssues}
                stats={stats}
                activeNav={activeNav}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                filteredMembers={normalizedMembersForAdmin}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
                isAddModalOpen={isAddModalOpen}
                setIsAddModalOpen={setIsAddModalOpen}
                onAddMember={handleAddMember}
                onRenewMember={handleRenewMember}
                onToggleCheckIn={handleToggleCheckIn}
                onMarkPaid={handleMarkPaid}
                onResolveIssue={handleResolveIssue}
                onReopenIssue={handleReopenIssue}
              />
            ) : isGatekeepRoute ? (
              <GatekeepPage
                onLookupMember={handleLookupMember}
                onMarkAttendanceToday={handleMarkAttendanceToday}
              />
            ) : (
              /* Member Pass View (/) */
              <div className="max-w-md mx-auto space-y-4 pb-8">
                <div className="bg-white rounded-3xl p-4 shadow-soft flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <UserCheck className="w-4 h-4 text-orange-500" />
                    <span>Preview Pass</span>
                  </div>
                  <select
                    value={selectedMember?.id || ''}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="bg-[#F8F9FA] border border-slate-200 rounded-2xl px-3 py-1.5 text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-orange-400/60 max-w-[230px]"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.id} — {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedMember && (
                  <>
                    <div className="hero-orange-gradient text-white rounded-3xl p-6 shadow-orange-glow space-y-5 relative overflow-hidden">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-[11px] uppercase tracking-widest text-orange-100 font-semibold">
                            Digital Member Pass
                          </div>
                          <h2 className="text-2xl font-extrabold mt-0.5">{selectedMember.name}</h2>
                          <p className="text-xs text-orange-100 font-medium mt-0.5">
                            {selectedMember.id} • {selectedMember.planType}
                          </p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-6 h-6 text-white" />
                        </div>
                      </div>

                      <div className="bg-white rounded-3xl p-5 flex flex-col items-center justify-center shadow-sm">
                        <QRCodeSVG
                          value={qrPayload}
                          size={168}
                          level="M"
                          fgColor="#111827"
                          bgColor="#FFFFFF"
                        />
                        <div className="mt-3 text-xs font-bold tracking-wider text-[#111827]">
                          {selectedMember.id}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Scan at Kankarbagh front desk to check in
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-3">
                          <div className="flex items-center gap-1.5 text-[11px] text-orange-100 font-medium">
                            <Flame className="w-3.5 h-3.5" />
                            Current Streak
                          </div>
                          <div className="text-lg font-extrabold mt-0.5">
                            {selectedMember.streakDays} Days
                          </div>
                        </div>
                        <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-3">
                          <div className="flex items-center gap-1.5 text-[11px] text-orange-100 font-medium">
                            <CalendarDays className="w-3.5 h-3.5" />
                            Valid Until
                          </div>
                          <div className="text-sm font-extrabold mt-1">
                            {formatDateShort(selectedMember.expiryDate)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <MemberAttendanceCalendar
                      attendance={selectedMember.attendance}
                      streakDays={selectedMember.streakDays}
                    />

                    <div className="bg-white rounded-3xl p-5 shadow-soft space-y-3.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-500 flex items-center gap-2">
                          <Activity className="w-4 h-4 text-orange-500" />
                          Batch & Trainer
                        </span>
                        <span className="font-semibold text-[#111827]">
                          {selectedMember.batch} • {selectedMember.trainer}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-500 flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-orange-500" />
                          Payment Status
                        </span>
                        <span
                          className={`font-semibold ${
                            selectedMember.dueAmount > 0 ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {selectedMember.dueAmount > 0
                            ? `Due ${formatINR(selectedMember.dueAmount)}`
                            : `Paid ${formatINR(selectedMember.paidAmount)}`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-500 flex items-center gap-2">
                          <Clock className="w-4 h-4 text-orange-500" />
                          Gym Timings
                        </span>
                        <span className="font-semibold text-[#111827] text-right text-xs">
                          Mon–Sat 5 AM–10 PM
                          <br />
                          Sun 5 AM–8 PM
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100">
                        <span className="text-slate-500 flex items-center gap-2">
                          <Phone className="w-4 h-4 text-orange-500" />
                          Front Desk
                        </span>
                        <span className="font-semibold text-[#111827]">{GYM_INFO.phone}</span>
                      </div>
                    </div>

                    <div className="bg-[#111827] text-white rounded-3xl p-2 shadow-soft grid grid-cols-2 gap-1">
                      <button
                        onClick={() =>
                          selectedMember.dueAmount > 0
                            ? handleMarkPaid(selectedMember.id)
                            : showToast('No pending dues on this pass!')
                        }
                        className="py-3 rounded-2xl hover:bg-white/10 transition-colors flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <IndianRupee className="w-5 h-5 text-orange-400" />
                        <span className="text-[11px] font-semibold">
                          {selectedMember.dueAmount > 0 ? 'Pay Due' : 'Fee Paid'}
                        </span>
                      </button>
                      <a
                        href={`tel:${GYM_INFO.phone.replace(/\s+/g, '')}`}
                        className="py-3 rounded-2xl hover:bg-white/10 transition-colors flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <Phone className="w-5 h-5 text-slate-300" />
                        <span className="text-[11px] font-semibold">Call Desk</span>
                      </a>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#111827] text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl shadow-soft flex items-center gap-2 border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
