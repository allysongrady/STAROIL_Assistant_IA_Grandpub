// Scroll-linked zoom for a sticky block.
//
// The track stays pinned for a short scroll distance while the content grows
// from `from` to `to`, then releases so the page scrolls normally again.
// No wheel interception: the browser keeps ownership of scrolling.
import { useEffect, useRef } from 'react'

interface UseScrollScaleOptions {
  /** Scale while the block is pinned. */
  from?: number
  /** Final scale, reached before the block is released. */
  to?: number
}

export function useScrollScale<T extends HTMLElement = HTMLDivElement>({
  from = 0.82,
  to = 1,
}: UseScrollScaleOptions = {}) {
  const ref = useRef<T | null>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    const setScale = (value: number) => {
      node.style.setProperty('--scroll-scale', String(value))
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setScale(to)
      return
    }

    let frame = 0
    let listening = false

    // The sticky block starts below the sticky header, so progress must be
    // measured from that offset instead of the top of the viewport.
    const getStickyTop = () => {
      const sticky = node.firstElementChild
      if (!sticky) return 0
      const top = Number.parseFloat(window.getComputedStyle(sticky).top)
      return Number.isFinite(top) ? top : 0
    }

    const update = () => {
      frame = 0
      const rect = node.getBoundingClientRect()
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight
      const stickyTop = getStickyTop()
      const scrollDistance = Math.max(
        rect.height - (viewportHeight - stickyTop),
        1,
      )
      const progress = Math.min(
        1,
        Math.max(0, (stickyTop - rect.top) / scrollDistance),
      )
      setScale(from + (to - from) * progress)
    }

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    const startListening = () => {
      if (listening) return
      listening = true
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule)
      schedule()
    }

    const stopListening = () => {
      if (!listening) return
      listening = false
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) {
        window.cancelAnimationFrame(frame)
        frame = 0
      }
    }

    if (typeof IntersectionObserver === 'undefined') {
      startListening()
      return () => stopListening()
    }

    // Track scroll only while the pinned section is near the viewport.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startListening()
        } else {
          stopListening()
        }
      },
      { rootMargin: '20% 0px' },
    )
    observer.observe(node)
    schedule()

    return () => {
      observer.disconnect()
      stopListening()
    }
  }, [from, to])

  return ref
}
