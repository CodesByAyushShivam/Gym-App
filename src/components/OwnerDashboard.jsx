import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  IndianRupee,
  Plus,
  Search,
  Sparkles,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react'
import { formatDateShort, formatINR, getDaysRemaining, getMemberStatus } from '../data/seedData'
import ExpiryCalendar from './ExpiryCalendar'
import DateMembersDrawer from './DateMembersDrawer'
import AddMemberModal from './AddMemberModal'

const STATUS_BADGE = {
  active: 'bg-emerald-100/90 text-[#064E3B] ring-1 ring-emerald-300/70',
  expiring: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  expired: 'bg-black/8 text-[#0A0F0D] ring-1 ring-black/15',
}

const SEVERITY_BADGE = {
  High: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  Medium: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  Low: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
}

export default function OwnerDashboard({
  members,
  equipmentIssues,
  stats,
  activeNav,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  filteredMembers,
  selectedDate,
  setSelectedDate,
  isAddModalOpen,
  setIsAddModalOpen,
  onAddMember,
  onRenewMember,
  onToggleCheckIn,
  onMarkPaid,
  onResolveIssue,
  onReopenIssue,
}) {
  const [showResolvedIssues, setShowResolvedIssues] = useState(false)

  const openIssues = equipmentIssues.filter((i) => i.status !== 'Resolved')
  const visibleIssues = showResolvedIssues ? equipmentIssues : openIssues

  return (
    <div className="space-y-6">
      {/* Mobile Search */}
      <div className="relative sm:hidden">
        <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search member ID, name, phone..."
          className="pl-10 pr-4 py-2.5 w-full rounded-2xl glass-card text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
        />
      </div>

      {/* Top KPI Bento Row (3 frosted white glass cards + 1 obsidian dark-green hero card) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Active Members (Obsidian Dark Green Highlight Card) */}
        <div className="dark-green-surface text-white rounded-3xl p-6 shadow-green-glow flex flex-col justify-between relative overflow-hidden border border-emerald-400/20">
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-emerald-400/25 blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200/80">
              Active Members
            </span>
            <div className="w-10 h-10 rounded-2xl cta-green-gradient flex items-center justify-center shadow-mint-glow">
              <Users className="w-5 h-5 text-[#052E16]" />
            </div>
          </div>
          <div className="mt-5 relative z-10">
            <div className="font-display text-4xl font-extrabold tracking-tight tabular-nums">
              {stats.activeAndExpiringCount}
              <span className="text-lg font-semibold text-emerald-300 ml-1">
                / {stats.totalMembers}
              </span>
            </div>
            <p className="text-xs text-emerald-100/70 mt-1">
              {stats.expiringCount} expiring in 3 days • {stats.expiredCount} expired
            </p>
          </div>
        </div>

        {/* 2. Currently Checked-In (Glass Card) */}
        <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Currently Checked-In
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-100/90 text-[#064E3B] ring-1 ring-emerald-300/60 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-5">
            <div className="font-display text-4xl font-extrabold tracking-tight text-[#0A0F0D] tabular-nums">
              {stats.checkedInToday}
            </div>
            <p className="text-xs text-emerald-700 font-medium mt-1">
              Live floor check-ins today
            </p>
          </div>
        </div>

        {/* 3. Monthly Revenue (Glass Card) */}
        <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Monthly Revenue
            </span>
            <div className="w-10 h-10 rounded-2xl dark-green-surface text-emerald-300 flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-5">
            <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A0F0D] tabular-nums">
              {formatINR(stats.totalCollected)}
            </div>
            <p className="text-xs text-emerald-700 font-medium mt-1">
              Collected from active billing cycle
            </p>
          </div>
        </div>

        {/* 4. Pending Dues (Glass Card) */}
        <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Pending Dues
            </span>
            <div className="w-10 h-10 rounded-2xl bg-black text-emerald-300 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-5">
            <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A0F0D] tabular-nums">
              {formatINR(stats.totalDue)}
            </div>
            <p className="text-xs text-rose-600 font-semibold mt-1">
              Across {stats.membersWithDueCount} member
              {stats.membersWithDueCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </section>

      {/* Main Bento Area */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Main Bento Column: Expiry Calendar + Member Directory */}
        <div
          className={`${
            activeNav === 'equipment' ? 'xl:col-span-12 hidden' : 'xl:col-span-8'
          } space-y-6`}
        >
          {/* Interactive Expiry Calendar */}
          {activeNav !== 'members' && (
            <ExpiryCalendar
              members={members}
              selectedDate={selectedDate}
              onSelectDate={(iso) => setSelectedDate(iso)}
            />
          )}

          {/* Member Directory */}
          <section className="glass-card rounded-3xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-emerald-900/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0A0F0D]">Patna Member Directory</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Showing {filteredMembers.length} of {members.length} members synced from{' '}
                  <code className="text-emerald-900 font-medium">src/data/users200.json</code>
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'all', label: `All (${stats.totalMembers})` },
                  { id: 'active', label: `Active (${stats.activeCount})` },
                  { id: 'expiring', label: `Expiring (${stats.expiringCount})` },
                  { id: 'expired', label: `Expired (${stats.expiredCount})` },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      statusFilter === pill.id
                        ? 'dark-green-surface text-white shadow-sm'
                        : 'bg-white/75 text-slate-700 hover:bg-emerald-50 border border-emerald-900/10'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-[11px] uppercase tracking-wider text-emerald-950/50 border-b border-emerald-900/10 bg-white/45">
                    <th className="py-3.5 px-5 font-semibold">Member</th>
                    <th className="py-3.5 px-4 font-semibold">Plan</th>
                    <th className="py-3.5 px-4 font-semibold">Expiry</th>
                    <th className="py-3.5 px-4 font-semibold">Paid / Due</th>
                    <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-900/[0.07] text-sm">
                  {filteredMembers.map((member) => {
                    const status = getMemberStatus(member)
                    const daysLeft = getDaysRemaining(member.expiryDate)
                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-emerald-50/60 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-emerald-100/90 text-[#052E16] font-bold text-xs flex items-center justify-center shrink-0 ring-1 ring-emerald-200/80">
                              {member.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#0A0F0D] flex items-center gap-2">
                                <span className="truncate">{member.name}</span>
                                <span className="text-[11px] font-mono font-medium text-emerald-800/60">
                                  {member.id}
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {member.area} • {member.phone}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-800 whitespace-nowrap">
                            {member.planType}
                          </div>
                          <div className="text-[11px] text-slate-500">{member.batch}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            onClick={() => setSelectedDate(member.expiryDate)}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                              member.renewed
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                : STATUS_BADGE[status]
                            }`}
                            title="Open expiry drawer for this date"
                          >
                            {member.renewed
                              ? 'Renewed'
                              : daysLeft < 0
                              ? `Expired ${Math.abs(daysLeft)}d ago`
                              : daysLeft === 0
                              ? 'Expires today'
                              : `${daysLeft}d left`}
                          </button>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {formatDateShort(member.expiryDate)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-semibold text-emerald-700">
                            {formatINR(member.paidAmount)}
                          </div>
                          {member.dueAmount > 0 ? (
                            <div className="text-[11px] font-semibold text-rose-600">
                              Due {formatINR(member.dueAmount)}
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400">Settled</div>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {member.dueAmount > 0 && (
                              <button
                                onClick={() => onMarkPaid(member.id)}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                              >
                                Mark Paid
                              </button>
                            )}
                            <button
                              onClick={() => onToggleCheckIn(member.id)}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                member.checkedInToday
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'bg-white/80 border border-emerald-900/10 text-[#0A0F0D] hover:bg-emerald-50'
                              }`}
                            >
                              {member.checkedInToday ? 'Checked In' : 'Check In'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {filteredMembers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-sm text-slate-400">
                        No members match your search or filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Bento Stack: + Add Member & Open Issues */}
        <div
          className={`${
            activeNav === 'equipment' ? 'xl:col-span-12' : 'xl:col-span-4'
          } space-y-5`}
        >
          {/* + Add Member Action Card */}
          <div className="pass-hero-surface text-white rounded-3xl p-6 shadow-green-glow relative overflow-hidden">
            <div className="pass-dot-grid absolute inset-0 opacity-35 pointer-events-none" />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-extrabold leading-tight">Quick Onboarding</h3>
                <p className="text-xs text-emerald-100/85 mt-1 leading-relaxed">
                  Register a walk-in member from Kankarbagh, auto-generate their MCG ID, and sync
                  KPIs instantly.
                </p>
              </div>
              <div className="w-10 h-10 rounded-2xl glass-pill flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-emerald-300" />
              </div>
            </div>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="relative z-10 mt-5 w-full py-3 px-4 rounded-2xl cta-green-gradient text-[#052E16] hover:brightness-105 text-sm font-extrabold flex items-center justify-center gap-2 transition-all shadow-mint-glow cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              Add Member
            </button>
          </div>

          {/* Open Issues Card */}
          <section
            id="open-issues-card"
            className="glass-card rounded-3xl p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-black text-emerald-300 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#0A0F0D] leading-tight">
                    Open Issues ({openIssues.length})
                  </h2>
                  <p className="text-[11px] text-slate-600">Gym equipment tickets</p>
                </div>
              </div>
              <button
                onClick={() => setShowResolvedIssues((s) => !s)}
                className="text-[11px] font-semibold text-emerald-700 hover:text-[#052E16] cursor-pointer"
              >
                {showResolvedIssues ? 'Hide Resolved' : 'Show All'}
              </button>
            </div>

            <div className="space-y-3">
              {visibleIssues.length === 0 ? (
                <div className="p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                  <div className="text-sm font-bold text-[#064E3B]">All clear!</div>
                  <p className="text-xs text-emerald-800/80 mt-0.5">
                    Every equipment ticket has been resolved.
                  </p>
                </div>
              ) : (
                visibleIssues.map((issue) => {
                  const isResolved = issue.status === 'Resolved'
                  return (
                    <div
                      key={issue.id}
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        isResolved
                          ? 'bg-emerald-50/55 border-emerald-200/60'
                          : 'bg-white/65 border-white/85'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0A0F0D]">{issue.equipment}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Wrench className="w-3 h-3 text-slate-400" />
                            <span>
                              {issue.id} • {issue.zone}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                            isResolved
                              ? 'bg-emerald-100 text-emerald-700'
                              : SEVERITY_BADGE[issue.severity]
                          }`}
                        >
                          {isResolved ? 'Resolved' : issue.severity}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{issue.notes}</p>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-400">
                          By {issue.reportedBy}
                        </span>
                        {isResolved ? (
                          <button
                            onClick={() => onReopenIssue(issue.id)}
                            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            Reopen
                          </button>
                        ) : (
                          <button
                            onClick={() => onResolveIssue(issue.id)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Date Members Slide-over Drawer */}
      <DateMembersDrawer
        selectedDate={selectedDate}
        members={members}
        onClose={() => setSelectedDate(null)}
        onRenewMember={onRenewMember}
        onMarkPaid={onMarkPaid}
      />

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddMember={onAddMember}
      />
    </div>
  )
}
