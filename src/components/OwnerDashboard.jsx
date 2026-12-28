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
  active: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  expiring: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
  expired: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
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
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search member ID, name, phone..."
          className="pl-10 pr-4 py-2.5 w-full rounded-2xl bg-white text-sm shadow-soft border border-slate-200/70 focus:outline-none focus:ring-2 focus:ring-orange-400/60"
        />
      </div>

      {/* Top KPI Bento Row (4 cards — 3 crisp white + 1 dark charcoal highlight with orange accent) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Active Members (Dark Charcoal Highlight Card) */}
        <div className="bg-[#111827] text-white rounded-3xl p-6 shadow-soft flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-orange-500/20 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Members
            </span>
            <div className="w-10 h-10 rounded-2xl hero-orange-gradient flex items-center justify-center shadow-orange-glow">
              <Users className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className="mt-5 relative z-10">
            <div className="text-4xl font-extrabold tracking-tight">
              {stats.activeAndExpiringCount}
              <span className="text-lg font-semibold text-orange-400 ml-1">
                / {stats.totalMembers}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {stats.expiringCount} expiring in 3 days • {stats.expiredCount} expired
            </p>
          </div>
        </div>

        {/* 2. Currently Checked-In (White Card) */}
        <div className="bg-white rounded-3xl p-6 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Currently Checked-In
            </span>
            <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-5">
            <div className="text-4xl font-extrabold tracking-tight text-[#111827]">
              {stats.checkedInToday}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Live floor check-ins today
            </p>
          </div>
        </div>

        {/* 3. Monthly Revenue (White Card) */}
        <div className="bg-white rounded-3xl p-6 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Monthly Revenue
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-5">
            <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827]">
              {formatINR(stats.totalCollected)}
            </div>
            <p className="text-xs text-emerald-600 font-medium mt-1">
              Collected from active billing cycle
            </p>
          </div>
        </div>

        {/* 4. Pending Dues (White Card) */}
        <div className="bg-white rounded-3xl p-6 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Dues
            </span>
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-5">
            <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827]">
              {formatINR(stats.totalDue)}
            </div>
            <p className="text-xs text-rose-600 font-medium mt-1">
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
          <section className="bg-white rounded-3xl shadow-soft overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#111827]">Patna Member Directory</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing {filteredMembers.length} of {members.length} members synced from{' '}
                  <code className="text-slate-600 font-medium">src/data/users200.json</code>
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
                        ? 'bg-[#111827] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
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
                  <tr className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100 bg-slate-50/60">
                    <th className="py-3.5 px-5 font-semibold">Member</th>
                    <th className="py-3.5 px-4 font-semibold">Plan</th>
                    <th className="py-3.5 px-4 font-semibold">Expiry</th>
                    <th className="py-3.5 px-4 font-semibold">Paid / Due</th>
                    <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredMembers.map((member) => {
                    const status = getMemberStatus(member)
                    const daysLeft = getDaysRemaining(member.expiryDate)
                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-orange-50/35 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-slate-100 text-[#111827] font-bold text-xs flex items-center justify-center shrink-0">
                              {member.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#111827] flex items-center gap-2">
                                <span className="truncate">{member.name}</span>
                                <span className="text-[11px] font-medium text-slate-400">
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
                                  ? 'bg-orange-100 text-orange-700 hover:bg-orange-200/70'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
          <div className="hero-orange-gradient text-white rounded-3xl p-6 shadow-orange-glow">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold leading-tight">Quick Onboarding</h3>
                <p className="text-xs text-orange-100 mt-1 leading-relaxed">
                  Register a walk-in member from Kankarbagh, auto-generate their MCG ID, and sync
                  KPIs instantly.
                </p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-5 w-full py-3 px-4 rounded-2xl bg-white text-[#EA580C] hover:bg-orange-50 text-sm font-extrabold flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              Add Member
            </button>
          </div>

          {/* Open Issues Card */}
          <section
            id="open-issues-card"
            className="bg-white rounded-3xl p-5 sm:p-6 shadow-soft"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#111827] leading-tight">
                    Open Issues ({openIssues.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">Gym equipment tickets</p>
                </div>
              </div>
              <button
                onClick={() => setShowResolvedIssues((s) => !s)}
                className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
              >
                {showResolvedIssues ? 'Hide Resolved' : 'Show All'}
              </button>
            </div>

            <div className="space-y-3">
              {visibleIssues.length === 0 ? (
                <div className="p-6 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <div className="text-sm font-bold text-emerald-800">All clear!</div>
                  <p className="text-xs text-emerald-700/80 mt-0.5">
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
                          ? 'bg-emerald-50/40 border-emerald-100'
                          : 'bg-[#F8F9FA] border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#111827]">{issue.equipment}</div>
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
