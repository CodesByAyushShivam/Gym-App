import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const USERS_JSON_PATH = path.resolve(process.cwd(), 'src/data/users200.json')

function readUsers() {
  const raw = fs.readFileSync(USERS_JSON_PATH, 'utf8')
  return JSON.parse(raw)
}

function writeUsers(users) {
  fs.writeFileSync(USERS_JSON_PATH, JSON.stringify(users, null, 2), 'utf8')
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(data))
}

function computeStreak(attendance, upToIso) {
  const d = new Date(`${upToIso}T00:00:00`)
  let streak = 0
  // If today is Present, count from today backward; otherwise count from yesterday backward
  if (attendance[upToIso] !== 'Present') {
    d.setDate(d.getDate() - 1)
  }
  while (true) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`
    if (attendance[key] === 'Present') {
      streak++
      d.setDate(d.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}

function users200ApiPlugin() {
  return {
    name: 'users200-json-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/users')) return next()

        try {
          const urlPath = req.url.split('?')[0]

          if (req.method === 'GET' && urlPath === '/api/users') {
            return sendJson(res, 200, readUsers())
          }

          if (req.method === 'POST' && urlPath === '/api/users/mark-attendance') {
            const { id, date } = await readJsonBody(req)
            const target = String(id || '').trim().toUpperCase()
            const users = readUsers()
            const idx = users.findIndex((u) => String(u.id).toUpperCase() === target)
            if (idx === -1) return sendJson(res, 404, { error: 'Member not found' })

            const user = users[idx]
            const attendance = { ...(user.attendance || {}) }
            attendance[date] = 'Present'
            const streakDays = computeStreak(attendance, date)

            users[idx] = {
              ...user,
              attendance,
              streakDays,
              lastCheckIn: date,
              checkedInToday: true,
            }
            writeUsers(users)
            return sendJson(res, 200, users[idx])
          }

          if (req.method === 'POST' && urlPath === '/api/users/toggle-checkin') {
            const { id, date } = await readJsonBody(req)
            const target = String(id || '').trim().toUpperCase()
            const users = readUsers()
            const idx = users.findIndex((u) => String(u.id).toUpperCase() === target)
            if (idx === -1) return sendJson(res, 404, { error: 'Member not found' })

            const user = users[idx]
            const attendance = { ...(user.attendance || {}) }
            const nextPresent = attendance[date] !== 'Present'
            attendance[date] = nextPresent ? 'Present' : 'Absent'
            const streakDays = computeStreak(attendance, date)

            users[idx] = {
              ...user,
              attendance,
              streakDays,
              lastCheckIn: nextPresent ? date : user.lastCheckIn,
              checkedInToday: nextPresent,
            }
            writeUsers(users)
            return sendJson(res, 200, users[idx])
          }

          if (req.method === 'POST' && urlPath === '/api/users/mark-paid') {
            const { id } = await readJsonBody(req)
            const target = String(id || '').trim().toUpperCase()
            const users = readUsers()
            const idx = users.findIndex((u) => String(u.id).toUpperCase() === target)
            if (idx === -1) return sendJson(res, 404, { error: 'Member not found' })

            users[idx] = {
              ...users[idx],
              paidAmount: users[idx].totalFee,
              dueAmount: 0,
            }
            writeUsers(users)
            return sendJson(res, 200, users[idx])
          }

          if (req.method === 'POST' && urlPath === '/api/users/renew') {
            const { id } = await readJsonBody(req)
            const target = String(id || '').trim().toUpperCase()
            const users = readUsers()
            const idx = users.findIndex((u) => String(u.id).toUpperCase() === target)
            if (idx === -1) return sendJson(res, 404, { error: 'Member not found' })

            users[idx] = {
              ...users[idx],
              renewed: true,
              status: 'active',
              paidAmount: users[idx].totalFee,
              dueAmount: 0,
            }
            writeUsers(users)
            return sendJson(res, 200, users[idx])
          }

          if (req.method === 'POST' && urlPath === '/api/users/add') {
            const payload = await readJsonBody(req)
            const users = readUsers()
            let maxNum = 2200
            for (const u of users) {
              const m = String(u.id || '').match(/(\d+)$/)
              if (m) {
                const n = Number(m[1])
                if (n > maxNum) maxNum = n
              }
            }
            const newId = `MCG-${maxNum + 1}`
            const now = new Date()
            const year = now.getFullYear()
            const month = now.getMonth()
            const daysInMonth = new Date(year, month + 1, 0).getDate()
            const attendance = {}
            for (let d = 1; d <= daysInMonth; d++) {
              const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(
                2,
                '0'
              )}`
              attendance[key] = 'Absent'
            }

            const newUser = {
              id: newId,
              name: payload.name,
              gender: payload.gender || 'Male',
              phone: payload.phone,
              email: `${String(payload.name || 'member').toLowerCase().replace(/\s+/g, '.')}@example.in`,
              area: payload.area || 'Kankarbagh',
              city: 'Patna',
              planType: payload.planType,
              startDate: payload.startDate,
              expiryDate: payload.expiryDate,
              status: 'active',
              totalFee: payload.totalFee,
              paidAmount: payload.paidAmount,
              dueAmount: Math.max(0, payload.totalFee - payload.paidAmount),
              streakDays: 0,
              batch: 'Evening 6:30 PM',
              trainer: 'Deepak Sir',
              goal: 'General Fitness',
              lastCheckIn: payload.startDate,
              checkedInToday: false,
              renewed: false,
              attendance,
            }

            users.unshift(newUser)
            writeUsers(users)
            return sendJson(res, 201, newUser)
          }

          return sendJson(res, 404, { error: 'Unknown API route' })
        } catch (err) {
          return sendJson(res, 500, { error: err?.message || 'Server error' })
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), users200ApiPlugin()],
  server: {
    allowedHosts: true,
  },
})
