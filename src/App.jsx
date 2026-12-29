import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bell,
  CheckCircle2,
  Dumbbell,
  Flame,
  LayoutDashboard,
  MapPin,
  RotateCcw,
  Search,
  Users,
  Wrench,
} from 'lucide-react'
import {
  GYM_INFO,
  buildInitialEquipmentIssues,
  getMemberStatus,
} from './data/seedData'
import OwnerDashboard from './components/OwnerDashboard'
import MemberPass from './components/MemberPass'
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

  return (
    <div className="min-h-screen gym-ambient-bg text-[#0A0F0D] flex">
      {/* Slim Obsidian Dark Green Left Icon Sidebar (Admin /admin Route Only) */}
      {isAdminRoute && (
        <aside className="hidden md:flex w-20 dark-green-surface text-white flex-col items-center py-6 justify-between shrink-0 sticky top-0 h-screen border-r border-emerald-400/15">
          <div className="flex flex-col items-center gap-6">
            <button
              onClick={() => setActiveNav('overview')}
              title={GYM_INFO.name}
              className="w-12 h-12 rounded-2xl cta-green-gradient flex items-center justify-center shadow-mint-glow cursor-pointer relative"
            >
              <Dumbbell className="w-6 h-6 text-[#052E16]" />
              <Flame className="w-3.5 h-3.5 text-white absolute -top-1 -right-1 drop-shadow" />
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
                        ? 'glass-green text-emerald-300'
                        : 'text-emerald-100/55 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.id === 'equipment' && stats.openIssues > 0 && (
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#052E16] absolute top-2.5 right-2.5" />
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
              className="w-12 h-12 rounded-2xl text-emerald-100/55 hover:text-emerald-300 hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Frosted Glass Header Bar */}
        <header className="sticky top-0 z-20 glass-header px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`${
                  isAdminRoute ? 'md:hidden ' : ''
                }w-10 h-10 rounded-2xl cta-green-gradient flex items-center justify-center shrink-0 relative shadow-mint-glow`}
              >
                <Dumbbell className="w-5 h-5 text-[#052E16]" />
                <Flame className="w-3 h-3 text-white absolute -top-0.5 -right-0.5 drop-shadow" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0A0F0D] truncate">
                  Muscles Crusher Gym — Malahi Pakri
                </h1>
                <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    RK Complex, Kankarbagh, Patna • {GYM_INFO.timings}
                  </span>
                </p>
              </div>
            </div>

            {isAdminRoute && (
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <div className="relative hidden sm:block">
                  <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ID, name, phone..."
                    className="pl-10 pr-4 py-2 w-52 lg:w-64 rounded-2xl glass-card text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                  />
                </div>

                <button
                  onClick={handleBellClick}
                  title={`${stats.openIssues} open equipment issue${stats.openIssues === 1 ? '' : 's'}`}
                  className="relative w-10 h-10 rounded-2xl glass-card flex items-center justify-center text-[#0A0F0D] hover:text-emerald-700 transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {stats.openIssues > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#F2F7F4]">
                      {stats.openIssues}
                    </span>
                  )}
                </button>

                <button
                  onClick={handleRefreshData}
                  className="text-xs font-medium text-slate-600 hover:text-[#052E16] px-2.5 py-2 rounded-xl hover:bg-white/70 transition-colors flex items-center gap-1.5 cursor-pointer"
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
              <div className="max-w-md mx-auto glass-card rounded-3xl p-8 text-center text-sm text-slate-600">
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
              <MemberPass
                members={members}
                selectedMember={selectedMember}
                onSelectMember={setSelectedMemberId}
                onMarkPaid={handleMarkPaid}
                onNotify={showToast}
                todayIso={todayIso}
              />
            )}
          </div>
        </main>
      </div>

      {/* Subtle Dark Glass Toast */}
      {toast && (
        <div
          className={`fixed z-50 glass-dark text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl flex items-center gap-2 ${
            !isAdminRoute && !isGatekeepRoute
              ? 'bottom-24 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:bottom-5 sm:right-5 whitespace-nowrap'
              : 'bottom-5 right-5'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
