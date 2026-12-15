// Anchors a PrimeReact Calendar panel below its input.
//
// PrimeReact aligns the panel with `DomHandler.absolutePosition`, which flips
// it *above* the field whenever the space left below the viewport looks too
// small (multi-column modals make this the common case). The Calendar exposes
// no `placement`/`flip` prop, so we re-apply a `bottom-start` position after
// every internal realignment: insertion, opening, view/month change, scroll
// and resize.
//
// The panel is identified through the input's `aria-controls` attribute
// (`<inputId>` has no direct link to the generated panel id otherwise).
import { useCallback, useEffect, useRef } from 'react'

const PANEL_GAP = 4
const VIEWPORT_MARGIN = 8

function resolvePanelId(inputId: string): string | null {
  return document.getElementById(inputId)?.getAttribute('aria-controls') ?? null
}

function resolvePanel(inputId: string): HTMLElement | null {
  const panelId = resolvePanelId(inputId)
  return panelId ? document.getElementById(panelId) : null
}

function positionBelow(inputId: string): void {
  const input = document.getElementById(inputId)
  const panel = resolvePanel(inputId)
  if (!input || !panel) return
  // Only body-portaled panels use page coordinates. `appendTo="self"` panels
  // are positioned relative to their own container by PrimeReact; leave them.
  if (panel.parentElement !== document.body) return

  const rect = input.getBoundingClientRect()
  const scrollX = window.scrollX
  const scrollY = window.scrollY
  const viewportWidth = document.documentElement.clientWidth
  const panelWidth = panel.offsetWidth || rect.width

  const top = `${rect.bottom + scrollY + PANEL_GAP}px`
  const left = `${Math.max(
    VIEWPORT_MARGIN,
    Math.min(rect.left + scrollX, scrollX + viewportWidth - panelWidth - VIEWPORT_MARGIN),
  )}px`

  // Only assign when values differ so the MutationObserver below cannot loop.
  if (panel.style.position !== 'absolute') panel.style.position = 'absolute'
  if (panel.style.top !== top) panel.style.top = top
  if (panel.style.left !== left) panel.style.left = left
  if (panel.style.bottom !== 'auto') panel.style.bottom = 'auto'
  if (panel.style.right !== 'auto') panel.style.right = 'auto'
  if (panel.style.transformOrigin !== 'top') panel.style.transformOrigin = 'top'
  // Radix Dialog sets `pointer-events: none` on <body>; the portaled panel
  // must opt back in to stay clickable.
  if (panel.style.pointerEvents !== 'auto') panel.style.pointerEvents = 'auto'
}

export interface PrimeDatePickerBelowHandlers {
  onShow: () => void
  onHide: () => void
}

/**
 * Returns `onShow`/`onHide` handlers to spread on a PrimeReact `<Calendar>`.
 * `inputId` must be the exact `inputId` passed to that Calendar.
 */
export function usePrimeDatePickerBelow(inputId: string): PrimeDatePickerBelowHandlers {
  const panelObserverRef = useRef<MutationObserver | null>(null)

  const reposition = useCallback(() => positionBelow(inputId), [inputId])

  const onHide = useCallback(() => {
    panelObserverRef.current?.disconnect()
    panelObserverRef.current = null
  }, [])

  const watchPanel = useCallback(
    (panel: HTMLElement) => {
      onHide()
      if (typeof MutationObserver === 'undefined') return
      const observer = new MutationObserver(() => reposition())
      observer.observe(panel, { attributes: true, attributeFilter: ['style'] })
      panelObserverRef.current = observer
    },
    [onHide, reposition],
  )

  const onShow = useCallback(() => {
    const panel = resolvePanel(inputId)
    if (!panel) return
    // `onShow` fires once the enter transition ends; `watchPanel` then keeps
    // the panel below on every subsequent PrimeReact realignment.
    reposition()
    watchPanel(panel)
  }, [inputId, reposition, watchPanel])

  // Position the panel as soon as it is appended to <body>, before the enter
  // transition paints it at PrimeReact's flipped position.
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return

    const bodyObserver = new MutationObserver((mutations) => {
      const panelId = resolvePanelId(inputId)
      if (!panelId) return
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement) || node.id !== panelId) continue
          positionBelow(inputId)
          watchPanel(node)
        }
      }
    })
    bodyObserver.observe(document.body, { childList: true })
    return () => bodyObserver.disconnect()
  }, [inputId, watchPanel])

  // PrimeReact realigns the panel on document scroll; keep it below.
  useEffect(() => {
    const handleViewportChange = () => {
      if (panelObserverRef.current) reposition()
    }
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)
    return () => {
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
      onHide()
    }
  }, [onHide, reposition])

  return { onShow, onHide }
}
