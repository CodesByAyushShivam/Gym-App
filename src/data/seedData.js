export const STORAGE_KEY = 'muscles_crusher_gym_demo_v2'

export const GYM_INFO = {
  name: 'Muscles Crusher Gym',
  shortName: 'MCG',
  tagline: 'Strength • Conditioning • Community',
  address: 'RK Complex, Malahi Pakri, Kankarbagh, Patna',
  city: 'Patna, Bihar',
  phone: '+91 98350 44120',
  timings: 'Mon–Sat 5 AM–10 PM, Sun 5 AM–8 PM',
  timingsShort: {
    weekdays: '5:00 AM – 10:00 PM',
    sunday: '5:00 AM – 8:00 PM',
  },
}

export const PLAN_OPTIONS = [
  { name: 'Monthly Strength', durationDays: 30, fee: 1200 },
  { name: 'Quarterly Pro', durationDays: 90, fee: 3200 },
  { name: 'Half-Yearly Shred', durationDays: 180, fee: 5800 },
  { name: 'Annual Iron Club', durationDays: 365, fee: 9999 },
  { name: 'PT + Strength Combo', durationDays: 30, fee: 4500 },
]

function isoOffset(daysFromToday) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + daysFromToday)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getDaysRemaining(expiryDate) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const expiry = new Date(`${expiryDate}T00:00:00`)
  return Math.round((expiry - today) / (1000 * 60 * 60 * 24))
}

export function getMemberStatus(member) {
  const daysLeft = getDaysRemaining(member.expiryDate)
  if (daysLeft < 0) return 'expired'
  if (daysLeft <= 3) return 'expiring'
  return 'active'
}

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0)
}

export function formatDateShort(isoDate) {
  if (!isoDate) return '—'
  const d = new Date(`${isoDate}T00:00:00`)
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function buildMonthlyAttendance(streakDays, expired = false, salt = 1) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const todayDay = now.getDate()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const attendance = {}

  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    // Default all days to Absent; current day is never pre-marked Present (gatekeeper marks it)
    attendance[key] = 'Absent'
  }

  if (!expired) {
    const capped = Math.min(todayDay - 1, Math.max(0, streakDays))
    for (let s = 0; s < capped; s++) {
      const day = todayDay - 1 - s
      if (day >= 1) {
        const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        attendance[key] = 'Present'
      }
    }
    const beforeStreakEnd = todayDay - 1 - capped
    for (let d = 1; d < beforeStreakEnd; d++) {
      if ((d * 7 + salt * 3) % 5 !== 0) {
        const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        attendance[key] = 'Present'
      }
    }
  } else {
    for (let d = 1; d <= Math.min(9, todayDay - 6); d++) {
      if ((d + salt) % 2 === 0) {
        const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        attendance[key] = 'Present'
      }
    }
  }

  return attendance
}

export function buildInitialMembers() {
  const raw = [
    {
      id: 'MCG-1041',
      name: 'Rahul Verma',
      gender: 'Male',
      phone: '+91 98352 41820',
      email: 'rahul.verma@example.in',
      area: 'Kankarbagh Main Rd',
      planType: 'Quarterly Pro',
      startDate: isoOffset(-88),
      expiryDate: isoOffset(2),
      totalFee: 3200,
      paidAmount: 2700,
      dueAmount: 500,
      streakDays: 14,
      batch: 'Morning 6:00 AM',
      lastCheckIn: isoOffset(0),
      trainer: 'Deepak Sir',
      goal: 'Lean Muscle Gain',
      checkedInToday: true,
    },
    {
      id: 'MCG-1042',
      name: 'Priya Singh',
      gender: 'Female',
      phone: '+91 94310 78234',
      email: 'priya.singh@example.in',
      area: 'Malahi Pakri',
      planType: 'Monthly Strength',
      startDate: isoOffset(-29),
      expiryDate: isoOffset(1),
      totalFee: 1200,
      paidAmount: 1200,
      dueAmount: 0,
      streakDays: 21,
      batch: 'Morning 7:00 AM',
      lastCheckIn: isoOffset(0),
      trainer: 'Nisha Ma’am',
      goal: 'Strength & Core',
      checkedInToday: true,
    },
    {
      id: 'MCG-1043',
      name: 'Aman Kumar',
      gender: 'Male',
      phone: '+91 99345 12980',
      email: 'aman.kumar@example.in',
      area: 'Hanuman Nagar',
      planType: 'Half-Yearly Shred',
      startDate: isoOffset(-152),
      expiryDate: isoOffset(28),
      totalFee: 5800,
      paidAmount: 5800,
      dueAmount: 0,
      streakDays: 9,
      batch: 'Evening 6:30 PM',
      lastCheckIn: isoOffset(-1),
      trainer: 'Deepak Sir',
      goal: 'Fat Loss',
      checkedInToday: false,
    },
    {
      id: 'MCG-1044',
      name: 'Sneha Kumari',
      gender: 'Female',
      phone: '+91 91234 56781',
      email: 'sneha.kumari@example.in',
      area: 'Rajendra Nagar',
      planType: 'PT + Strength Combo',
      startDate: isoOffset(-12),
      expiryDate: isoOffset(18),
      totalFee: 4500,
      paidAmount: 3000,
      dueAmount: 1500,
      streakDays: 11,
      batch: 'Morning 8:00 AM',
      lastCheckIn: isoOffset(0),
      trainer: 'Nisha Ma’am',
      goal: 'Body Recomposition',
      checkedInToday: true,
    },
    {
      id: 'MCG-1045',
      name: 'Rohit Sharma',
      gender: 'Male',
      phone: '+91 98350 66214',
      email: 'rohit.sharma@example.in',
      area: 'Kankarbagh Colony',
      planType: 'Monthly Strength',
      startDate: isoOffset(-27),
      expiryDate: isoOffset(3),
      totalFee: 1200,
      paidAmount: 800,
      dueAmount: 400,
      streakDays: 6,
      batch: 'Evening 7:30 PM',
      lastCheckIn: isoOffset(0),
      trainer: 'Rakesh Sir',
      goal: 'Hypertrophy',
      checkedInToday: true,
    },
    {
      id: 'MCG-1046',
      name: 'Anjali Jha',
      gender: 'Female',
      phone: '+91 97082 33491',
      email: 'anjali.jha@example.in',
      area: 'Lohia Nagar',
      planType: 'Quarterly Pro',
      startDate: isoOffset(-64),
      expiryDate: isoOffset(26),
      totalFee: 3200,
      paidAmount: 3200,
      dueAmount: 0,
      streakDays: 18,
      batch: 'Morning 6:30 AM',
      lastCheckIn: isoOffset(0),
      trainer: 'Nisha Ma’am',
      goal: 'Endurance & Toning',
      checkedInToday: true,
    },
    {
      id: 'MCG-1047',
      name: 'Vikash Yadav',
      gender: 'Male',
      phone: '+91 93041 90876',
      email: 'vikash.yadav@example.in',
      area: 'Chitragupta Nagar',
      planType: 'Monthly Strength',
      startDate: isoOffset(-34),
      expiryDate: isoOffset(-4),
      totalFee: 1200,
      paidAmount: 600,
      dueAmount: 600,
      streakDays: 0,
      batch: 'Evening 5:30 PM',
      lastCheckIn: isoOffset(-6),
      trainer: 'Rakesh Sir',
      goal: 'Powerlifting Basics',
      checkedInToday: false,
    },
    {
      id: 'MCG-1048',
      name: 'Pooja Mishra',
      gender: 'Female',
      phone: '+91 95251 77412',
      email: 'pooja.mishra@example.in',
      area: 'PC Colony',
      planType: 'Annual Iron Club',
      startDate: isoOffset(-340),
      expiryDate: isoOffset(25),
      totalFee: 9999,
      paidAmount: 9999,
      dueAmount: 0,
      streakDays: 32,
      batch: 'Morning 5:30 AM',
      lastCheckIn: isoOffset(0),
      trainer: 'Nisha Ma’am',
      goal: 'Athletic Conditioning',
      checkedInToday: true,
    },
    {
      id: 'MCG-1049',
      name: 'Saurabh Raj',
      gender: 'Male',
      phone: '+91 96612 45809',
      email: 'saurabh.raj@example.in',
      area: 'Bhootnath Road',
      planType: 'Monthly Strength',
      startDate: isoOffset(-30),
      expiryDate: isoOffset(0),
      totalFee: 1200,
      paidAmount: 1200,
      dueAmount: 0,
      streakDays: 12,
      batch: 'Evening 8:00 PM',
      lastCheckIn: isoOffset(-1),
      trainer: 'Deepak Sir',
      goal: 'Strength Gain',
      checkedInToday: false,
    },
    {
      id: 'MCG-1050',
      name: 'Neha Sinha',
      gender: 'Female',
      phone: '+91 94700 21833',
      email: 'neha.sinha@example.in',
      area: 'Boring Road',
      planType: 'Quarterly Pro',
      startDate: isoOffset(-72),
      expiryDate: isoOffset(18),
      totalFee: 3200,
      paidAmount: 2200,
      dueAmount: 1000,
      streakDays: 8,
      batch: 'Morning 7:30 AM',
      lastCheckIn: isoOffset(-1),
      trainer: 'Nisha Ma’am',
      goal: 'Weight Management',
      checkedInToday: false,
    },
    {
      id: 'MCG-1051',
      name: 'Aditya Prakash',
      gender: 'Male',
      phone: '+91 90064 55321',
      email: 'aditya.prakash@example.in',
      area: 'Bahadurpur Housing',
      planType: 'Monthly Strength',
      startDate: isoOffset(-39),
      expiryDate: isoOffset(-9),
      totalFee: 1200,
      paidAmount: 1200,
      dueAmount: 0,
      streakDays: 0,
      batch: 'Evening 6:00 PM',
      lastCheckIn: isoOffset(-10),
      trainer: 'Rakesh Sir',
      goal: 'General Fitness',
      checkedInToday: false,
    },
    {
      id: 'MCG-1052',
      name: 'Kavita Devi',
      gender: 'Female',
      phone: '+91 88776 41092',
      email: 'kavita.devi@example.in',
      area: 'Patrakar Nagar',
      planType: 'Half-Yearly Shred',
      startDate: isoOffset(-178),
      expiryDate: isoOffset(2),
      totalFee: 5800,
      paidAmount: 4800,
      dueAmount: 1000,
      streakDays: 16,
      batch: 'Morning 6:00 AM',
      lastCheckIn: isoOffset(0),
      trainer: 'Nisha Ma’am',
      goal: 'Mobility & Stamina',
      checkedInToday: true,
    },
  ]

  return raw.map((m, idx) => ({
    ...m,
    attendance: buildMonthlyAttendance(m.streakDays, getDaysRemaining(m.expiryDate) < 0, idx + 1),
  }))
}

export function buildInitialEquipmentIssues() {
  return [
    {
      id: 'EQ-201',
      equipment: 'Cable Crossover — Left Pulley',
      zone: 'Free Weights & Cables',
      severity: 'High',
      status: 'Open',
      reportedBy: 'Deepak Sir',
      reportedDate: isoOffset(-1),
      notes: 'Wire coating frayed near the top carabiner. Tagged out for safety until replacement arrives.',
    },
    {
      id: 'EQ-202',
      equipment: 'Commercial Treadmill #2',
      zone: 'Cardio Deck',
      severity: 'Medium',
      status: 'In Progress',
      reportedBy: 'Rahul Verma',
      reportedDate: isoOffset(-3),
      notes: 'Running belt slips briefly above 11 km/h. Technician scheduled from Exhibition Road service center.',
    },
    {
      id: 'EQ-203',
      equipment: '45° Leg Press — Lock Pin',
      zone: 'Lower Body Zone',
      severity: 'Low',
      status: 'Open',
      reportedBy: 'Vikash Yadav',
      reportedDate: isoOffset(-2),
      notes: 'Right-side safety stopper pin feels stiff during disengagement; needs lubrication and alignment.',
    },
  ]
}

export function createInitialState() {
  return {
    members: buildInitialMembers(),
    equipmentIssues: buildInitialEquipmentIssues(),
    selectedMemberId: 'MCG-1041',
    lastResetAt: new Date().toISOString(),
  }
}
