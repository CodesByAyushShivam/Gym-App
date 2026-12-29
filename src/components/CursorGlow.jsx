import { useEffect } from 'react'

const GLOW_RADIUS = 32
const SELECTOR =
  '.rounded-3xl, .rounded-2xl, .rounded-xl, button, a, input, select, textarea'

function distanceToRect(x, y, rect) {
  const dx = Math.max(rect.left - x, 0, x - rect.right)
  const dy = Math.max(rect.top - y, 0, y - rect.bottom)
  return Math.hypot(dx, dy)
}

function distanceToBorder(x, y, rect) {
  // Outside the box -> distance to nearest edge
  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
    return distanceToRect(x, y, rect)
  }
  // Inside the box -> shortest distance to any of the 4 edges
  return Math.min(x - rect.left, rect.right - x, y - rect.top, rect.bottom - y)
}

export default function CursorGlow() {
  useEffect(() => {
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) {
      return
    }

    let activeElements = new Set()
    let rafId = null
    let pointerX = -9999
    let pointerY = -9999

    const clearElement = (el) => {
      el.removeAttribute('data-cursor-glow')
      el.removeAttribute('data-cursor-glow-static')
      el.style.removeProperty('--glow-x')
      el.style.removeProperty('--glow-y')
      el.style.removeProperty('--glow-o')
    }

    const updateGlows = () => {
      rafId = null
      const nextActive = new Set()
      const candidates = document.querySelectorAll(SELECTOR)

      for (const el of candidates) {
        const rect = el.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) continue

        // Skip full-screen overlays / huge containers
        if (rect.width > window.innerWidth * 0.95 && rect.height > window.innerHeight * 0.95) {
          continue
        }

        // Ignore elements completely outside the 32px expanded box before computing border distance
        if (
          pointerX < rect.left - GLOW_RADIUS ||
          pointerX > rect.right + GLOW_RADIUS ||
          pointerY < rect.top - GLOW_RADIUS ||
          pointerY > rect.bottom + GLOW_RADIUS
        ) {
          continue
        }

        const edgeDist = distanceToBorder(pointerX, pointerY, rect)
        if (edgeDist > GLOW_RADIUS) continue

        const opacity = Math.min(1, Math.max(0.18, 1 - edgeDist / GLOW_RADIUS))
        const relX = pointerX - rect.left
        const relY = pointerY - rect.top

        const isField =
          el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA'
        el.setAttribute('data-cursor-glow', isField ? 'field' : 'border')
        if (!isField && getComputedStyle(el).position === 'static') {
          el.setAttribute('data-cursor-glow-static', '1')
        }
        el.style.setProperty('--glow-x', `${relX.toFixed(1)}px`)
        el.style.setProperty('--glow-y', `${relY.toFixed(1)}px`)
        el.style.setProperty('--glow-o', opacity.toFixed(3))
        nextActive.add(el)
      }

      for (const oldEl of activeElements) {
        if (!nextActive.has(oldEl)) clearElement(oldEl)
      }
      activeElements = nextActive
    }

    const onMove = (e) => {
      pointerX = e.clientX
      pointerY = e.clientY
      if (!rafId) rafId = requestAnimationFrame(updateGlows)
    }

    const onLeave = () => {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
      for (const el of activeElements) clearElement(el)
      activeElements.clear()
    }

    const onScroll = () => {
      if (!rafId && pointerX > -1000) rafId = requestAnimationFrame(updateGlows)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('mouseleave', onLeave)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('mouseleave', onLeave)
      if (rafId) cancelAnimationFrame(rafId)
      for (const el of activeElements) clearElement(el)
    }
  }, [])

  return null
}
