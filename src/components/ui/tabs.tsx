// Tabs primitives (accessible, uncontrolled + controlled).
import type { ComponentProps, ReactNode } from 'react'
import { createContext, useCallback, useContext, useState } from 'react'
import { cn } from '@/lib/utils'

interface TabsContextValue {
  value: string
  setValue: (value: string) => void
}

const TabsContext = createContext<TabsContextValue | null>(null)

interface TabsProps {
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
  className?: string
  children: ReactNode
}

function Tabs({
  defaultValue = '',
  value: controlledValue,
  onValueChange,
  className,
  children,
}: TabsProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const value = controlledValue ?? uncontrolled

  const setValue = (next: string) => {
    setUncontrolled(next)
    onValueChange?.(next)
  }

  return (
    <TabsContext.Provider value={{ value, setValue }}>
      <div data-slot="tabs" className={className}>
        {children}
      </div>
    </TabsContext.Provider>
  )
}

function TabsList({ className, ...props }: ComponentProps<'div'>) {
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()

      const tablist = event.currentTarget as HTMLDivElement
      const tabNodes = Array.from(
        tablist.querySelectorAll<HTMLElement>('[role="tab"]'),
      )
      const currentIndex = tabNodes.indexOf(
        event.currentTarget as HTMLElement,
      )
      if (currentIndex === -1) return

      const nextIndex =
        event.key === 'ArrowRight'
          ? (currentIndex + 1) % tabNodes.length
          : (currentIndex - 1 + tabNodes.length) % tabNodes.length

      tabNodes[nextIndex]?.focus()
    },
    [],
  )

  return (
    <div
      data-slot="tabs-list"
      role="tablist"
      className={cn(
        'flex items-start gap-7 whitespace-nowrap border-b border-border',
        className,
      )}
      onKeyDown={handleKeyDown}
      {...props}
    />
  )
}

interface TabsTriggerProps extends ComponentProps<'button'> {
  value: string
  count?: number
}

function TabsTrigger({
  value,
  count,
  className,
  ...props
}: TabsTriggerProps) {
  const context = useContext(TabsContext)
  const active = context?.value === value

  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      data-slot="tabs-trigger"
      data-state={active ? 'active' : 'inactive'}
      onClick={() => context?.setValue(value)}
      style={{ borderRadius: 0 }}
      className={cn(
        'inline-flex items-center gap-2 px-0 py-3 text-sm font-normal transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0 border-b-transparent',
        active
          ? 'text-primary font-medium border-b-2 border-primary -mb-[1px]'
          : 'text-muted-foreground hover:text-foreground',
        className,
      )}
      {...props}
    >
      {typeof count === 'number' ? (
        <>
          {props.children}
          <span
            className={cn(
              'inline-flex min-w-[22px] items-center justify-center rounded-sm px-1.5 py-0.5 text-xs font-semibold',
              active
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {count}
          </span>
        </>
      ) : (
        props.children
      )}
    </button>
  )
}

interface TabsContentProps extends ComponentProps<'div'> {
  value: string
  forceMount?: boolean
}

function TabsContent({ value, forceMount = false, className, ...props }: TabsContentProps) {
  const context = useContext(TabsContext)
  const active = context?.value === value
  if (!active && !forceMount) return null

  return (
    <div
      data-slot="tabs-content"
      role="tabpanel"
      hidden={!active}
      className={cn('mt-4', className)}
      {...props}
    />
  )
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
