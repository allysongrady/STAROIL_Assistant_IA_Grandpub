import type { Period } from './types.ts'

export interface DateWindow {
  from: Date
  to: Date
}

export interface KpiBucket extends DateWindow {
  date: string
}

export interface PeriodWindows {
  current: DateWindow
  previous: DateWindow
  buckets: KpiBucket[]
}

function startOfLocalDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate())
}

function addCalendarDays(value: Date, amount: number): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate() + amount)
}

function dateKey(value: Date): string {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfIsoWeek(value: Date): Date {
  const day = value.getDay() || 7
  return addCalendarDays(startOfLocalDay(value), 1 - day)
}

export function getPeriodWindows(period: Period, now = new Date()): PeriodWindows {
  const days = Number.parseInt(period, 10)
  const currentFrom = addCalendarDays(startOfLocalDay(now), 1 - days)
  const previousFrom = addCalendarDays(currentFrom, -days)
  const current = { from: currentFrom, to: new Date(now) }
  const previous = { from: previousFrom, to: new Date(currentFrom) }
  const buckets: KpiBucket[] = []

  if (period === '90d') {
    let cursor = startOfIsoWeek(currentFrom)
    while (cursor < now) {
      const bucketEnd = addCalendarDays(cursor, 7)
      const from = cursor < currentFrom ? currentFrom : cursor
      const to = bucketEnd > now ? new Date(now) : bucketEnd
      if (from < to) buckets.push({ from, to, date: dateKey(cursor) })
      cursor = bucketEnd
    }
  } else {
    for (let index = 0; index < days; index += 1) {
      const from = addCalendarDays(currentFrom, index)
      const next = addCalendarDays(from, 1)
      const to = next > now ? new Date(now) : next
      if (from <= to) buckets.push({ from, to, date: dateKey(from) })
    }
  }

  return { current, previous, buckets }
}

export function isInWindow(value: Date, window: DateWindow): boolean {
  return value >= window.from && value < window.to
}

export function isInBucket(value: Date, bucket: KpiBucket): boolean {
  return isInWindow(value, bucket)
}
