import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import {
  AlertCircle,
  CalendarDays,
  Camera,
  CheckCircle2,
  CreditCard,
  Phone,
  ScanLine,
  Search,
  User,
  X,
} from 'lucide-react'
import { formatDateShort, formatINR, getDaysRemaining } from '../data/seedData'

function getTodayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

function extractIdFromQr(decodedText) {
  const trimmed = String(decodedText || '').trim()
  try {
    const parsed = JSON.parse(trimmed)
    if (parsed && typeof parsed.id === 'string' && parsed.id.trim()) {
      return parsed.id.trim().toUpperCase()
    }
  } catch {
    // Fallback to raw ID text
  }
  return trimmed.toUpperCase()
}

export default function GatekeepPage({ onLookupMember, onMarkAttendanceToday }) {
  const [isScanning, setIsScanning] = useState(false)
  const [scanError, setScanError] = useState('')
  const [manualId, setManualId] = useState('')
  const [scannedMember, setScannedMember] = useState(null)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [confirmedName, setConfirmedName] = useState('')

  const scannerRef = useRef(null)
  const confirmTimerRef = useRef(null)
  const todayIso = getTodayIso()

  const stopScanner = async () => {
    const instance = scannerRef.current
    scannerRef.current = null
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop()
        }
        await instance.clear()
      } catch {
        // Ignore cleanup errors if stream already ended
      }
    }
    setIsScanning(false)
  }

  useEffect(() => {
    return () => {
      stopScanner()
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current)
    }
  }, [])

  const handleLookupId = (rawValue) => {
    const id = extractIdFromQr(rawValue)
    const found = onLookupMember(id)
    if (!found) {
      setScanError(`No member found with ID "${id}".`)
      setScannedMember(null)
      return false
    }
    setScanError('')
    setScannedMember(found)
    return true
  }

  const startScanner = async () => {
    setScanError('')
    setScannedMember(null)
    setIsScanning(true)

    // Allow React to mount the scanner container before starting camera
    setTimeout(async () => {
      try {
        const html5QrCode = new Html5Qrcode('gatekeep-qr-reader')
        scannerRef.current = html5QrCode

        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          async (decodedText) => {
            await stopScanner()
            handleLookupId(decodedText)
          },
          () => {
            // Ignore per-frame decode misses
          }
        )
      } catch (err) {
        setIsScanning(false)
        scannerRef.current = null
        setScanError(
          err?.message ||
            'Could not access camera. Please allow camera permission or enter a Member ID below.'
        )
      }
    }, 60)
  }

  const handleManualSubmit = (e) => {
    e.preventDefault()
    if (!manualId.trim()) return
    handleLookupId(manualId)
    setManualId('')
  }

  const handleMarkAttendance = () => {
    if (!scannedMember) return
    const alreadyMarked = scannedMember.attendance?.[todayIso] === 'Present'
    if (alreadyMarked) return

    onMarkAttendanceToday(scannedMember.id, todayIso)
    setConfirmedName(scannedMember.name)
    setShowConfirmation(true)

    if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current)
    confirmTimerRef.current = setTimeout(() => {
      setShowConfirmation(false)
      setScannedMember(null)
      setConfirmedName('')
      setScanError('')
    }, 2000)
  }

  const isAlreadyMarkedToday =
    scannedMember && scannedMember.attendance?.[todayIso] === 'Present'

  const daysLeft = scannedMember ? getDaysRemaining(scannedMember.expiryDate) : 0
  const feePaid = scannedMember ? (scannedMember.dueAmount || 0) <= 0 : false

  return (
    <div className="max-w-md mx-auto space-y-5 pb-10">
      {/* Scanner Entry / Live Camera Card */}
      {!scannedMember && !showConfirmation && (
        <div className="glass-card rounded-3xl p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-14 h-14 rounded-3xl dark-green-surface text-emerald-300 flex items-center justify-center mx-auto shadow-green-glow ring-1 ring-emerald-400/25">
              <ScanLine className="w-7 h-7" />
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0A0F0D] pt-1">Gatekeeper Scanner</h2>
            <p className="text-xs text-slate-600">
              Scan a member&apos;s QR pass to verify membership & mark today&apos;s attendance.
            </p>
          </div>

          {scanError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}

          {isScanning ? (
            <div className="space-y-3">
              <div
                id="gatekeep-qr-reader"
                className="w-full rounded-2xl overflow-hidden bg-[#052E16] min-h-[260px]"
              />
              <button
                onClick={stopScanner}
                className="w-full py-3 rounded-2xl bg-white/80 hover:bg-emerald-50 border border-emerald-900/10 text-[#0A0F0D] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
                Close Scanner
              </button>
            </div>
          ) : (
            <button
              onClick={startScanner}
              className="w-full py-4 px-5 rounded-2xl cta-green-gradient text-[#052E16] text-sm font-extrabold flex items-center justify-center gap-2.5 shadow-mint-glow hover:brightness-105 transition-all cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              Open QR Scanner
            </button>
          )}

          {/* Fallback manual lookup for desktop testing */}
          <div className="pt-3 border-t border-emerald-900/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-900/50 mb-2">
              Or lookup by Member ID
            </p>
            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-emerald-700/55 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualId}
                  onChange={(e) => setManualId(e.target.value)}
                  placeholder="MCG-1041 or MCG-2001"
                  className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/80 border border-emerald-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-2xl dark-green-surface hover:opacity-95 text-white text-xs font-bold transition-opacity cursor-pointer"
              >
                Fetch
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Scanned Member Details Card */}
      {scannedMember && !showConfirmation && (
        <div className="space-y-4">
          <div className="glass-card rounded-3xl overflow-hidden">
            {/* Header Banner */}
            <div className="pass-hero-surface text-white p-5 flex items-start justify-between gap-3 relative overflow-hidden">
              <div className="pass-dot-grid absolute inset-0 opacity-35 pointer-events-none" />
              <div className="relative z-10">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-200">
                  {scannedMember.id}
                </span>
                <h2 className="font-display text-2xl font-extrabold mt-0.5">{scannedMember.name}</h2>
                <p className="text-xs text-emerald-100/75 mt-0.5">
                  {scannedMember.planType}
                </p>
              </div>
              <span
                className={`relative z-10 px-3 py-1 rounded-full text-xs font-bold shrink-0 backdrop-blur-md ${
                  daysLeft < 0
                    ? 'bg-rose-950/45 text-rose-200 ring-1 ring-rose-300/40'
                    : daysLeft <= 3
                    ? 'bg-amber-950/35 text-amber-200 ring-1 ring-amber-200/40'
                    : 'bg-emerald-300/20 text-emerald-100 ring-1 ring-emerald-200/40'
                }`}
              >
                {daysLeft < 0
                  ? 'Expired'
                  : daysLeft === 0
                  ? 'Expires Today'
                  : `${daysLeft}d left`}
              </span>
            </div>

            {/* Member Details Grid */}
            <div className="p-5 space-y-3.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-600" />
                  Gender
                </span>
                <span className="font-semibold text-[#0A0F0D]">
                  {scannedMember.gender || '—'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-600 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-600" />
                  Phone
                </span>
                <span className="font-semibold text-[#0A0F0D]">{scannedMember.phone}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-600 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-emerald-600" />
                  Start Date
                </span>
                <span className="font-semibold text-[#0A0F0D]">
                  {formatDateShort(scannedMember.startDate)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-600 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-emerald-600" />
                  Expiry Date
                </span>
                <span className="font-semibold text-[#0A0F0D]">
                  {formatDateShort(scannedMember.expiryDate)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-emerald-900/10">
                <span className="text-slate-600 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  Fee Status
                </span>
                {feePaid ? (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 text-xs font-extrabold">
                    Paid ({formatINR(scannedMember.paidAmount)})
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 ring-1 ring-rose-200 text-xs font-extrabold">
                    Due {formatINR(scannedMember.dueAmount)}
                  </span>
                )}
              </div>
            </div>

            {/* Attendance Action */}
            <div className="px-5 pb-5 space-y-2.5">
              {isAlreadyMarkedToday ? (
                <div className="w-full py-3.5 px-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Attendance already marked for today
                </div>
              ) : (
                <button
                  onClick={handleMarkAttendance}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Mark Attendance for Today
                </button>
              )}

              <button
                onClick={() => {
                  setScannedMember(null)
                  setScanError('')
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Scan Next QR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Pay-style Confirmation Overlay (2 seconds) */}
      {showConfirmation && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-6 text-center">
          <div className="relative flex items-center justify-center mb-6">
            <span className="absolute w-28 h-28 rounded-full bg-emerald-400/40 animate-gpay-ripple" />
            <div className="w-24 h-24 rounded-full bg-emerald-500 flex items-center justify-center shadow-xl shadow-emerald-500/35 animate-gpay-pop relative z-10">
              <svg
                className="w-12 h-12 text-white"
                viewBox="0 0 52 52"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 27l8 8 16-16" className="animate-gpay-check" />
              </svg>
            </div>
          </div>

          <h2 className="font-display text-2xl font-extrabold text-[#052E16]">Attendance Marked!</h2>
          <p className="text-sm text-slate-500 mt-1.5">
            {confirmedName} • Checked in for {formatDateShort(todayIso)}
          </p>
        </div>
      )}
    </div>
  )
}
