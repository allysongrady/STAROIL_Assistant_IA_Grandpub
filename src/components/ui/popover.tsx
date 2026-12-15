// Popover/floating panel rendered in a portal.
//
// Rendering into `document.body` with a fixed position keeps dropdowns above
// layouts that clip their content (`overflow-hidden` cards, scrollable mains)
// and above the client sidebar, whatever the z-index of their ancestors.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

type PopoverAlign = 'start' | 'end'

interface PopoverProps {
  open: boolean
  onClose: () => void
  /** Element the panel is anchored to (its bounding box drives the position). */
  anchorRef: RefObject<HTMLElement | null>
  children: ReactNode
  align?: PopoverAlign
  sideOffset?: number
  /** Panel takes the anchor width (select-like behaviour). */
  matchAnchorWidth?: boolean
  role?: string
  ariaLabel?: string
  className?: string
}

const VIEWPORT_MARGIN = 8

export function Popover({
  open,
  onClose,
  anchorRef,
  children,
  align = 'start',
  sideOffset = 6,
  matchAnchorWidth = false,
  role = 'dialog',
  ariaLabel,
  className,
}: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<CSSProperties>({
    position: 'fixed',
    top: 0,
    left: 0,
    visibility: 'hidden',
  })

  // Position the panel on open, then keep it glued to its anchor.
  useLayoutEffect(() => {
    if (!open) return

    const updatePosition = () => {
      const anchor = anchorRef.current
      const panel = panelRef.current
      if (!anchor || !panel) return

      const anchorRect = anchor.getBoundingClientRect()
      const panelRect = panel.getBoundingClientRect()
      const width = matchAnchorWidth ? anchorRect.width : panelRect.width
      const height = panelRect.height

      const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN)
      const preferredLeft = align === 'end' ? anchorRect.right - width : anchorRect.left
      const left = Math.min(Math.max(VIEWPORT_MARGIN, preferredLeft), maxLeft)

      const below = anchorRect.bottom + sideOffset
      const above = anchorRect.top - height - sideOffset
      const fitsBelow = below + height <= window.innerHeight - VIEWPORT_MARGIN
      const top = fitsBelow
        ? below
        : Math.max(VIEWPORT_MARGIN, above >= VIEWPORT_MARGIN ? above : window.innerHeight - height - VIEWPORT_MARGIN)

      setStyle({
        position: 'fixed',
        top,
        left,
        width: matchAnchorWidth ? anchorRect.width : undefined,
        visibility: 'visible',
      })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, align, sideOffset, matchAnchorWidth, anchorRef])

  // Close on outside click / Escape, including clicks inside the portal.
  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return
      onClose()
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose, anchorRef])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      ref={panelRef}
      role={role}
      aria-label={ariaLabel}
      style={style}
      className={cn(
        'bg-popover text-popover-foreground z-[80] rounded-md border border-[#D9DEE7] shadow-lg dark:border-border',
        'animate-in fade-in-0 zoom-in-95',
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  )
}
