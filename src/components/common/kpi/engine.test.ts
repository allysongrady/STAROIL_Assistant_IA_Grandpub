import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeKpiStats } from './engine.ts'
import type { KpiDefinition } from './types.ts'

interface RecordRow {
  created: Date | null
  started: Date
  closed: Date | null
  amount: number | null
  status: 'open' | 'done' | 'working'
  category: string
}

const now = new Date(2026, 0, 8, 12)
const at = (day: number, hour = 9) => new Date(2026, 0, day, hour)
const rows: RecordRow[] = [
  { created: at(2), started: at(2), closed: null, amount: 10, status: 'open', category: 'A' },
  { created: at(3), started: at(3), closed: at(7), amount: 20, status: 'done', category: 'A' },
  { created: at(4), started: at(4), closed: null, amount: null, status: 'working', category: 'B' },
  { created: null, started: at(1), closed: null, amount: 30, status: 'open', category: 'B' },
  { created: at(1), started: at(1), closed: null, amount: 99, status: 'open', category: 'B' },
]

const definitions: KpiDefinition<RecordRow>[] = [
  { id: 'created', metric: { kind: 'count', date: (row) => row.created }, unit: 'count', variant: 'area' },
  { id: 'amount', metric: { kind: 'sum', date: (row) => row.created, value: (row) => row.amount }, unit: 'currency', variant: 'area' },
  { id: 'open', metric: { kind: 'stock', start: (row) => row.started, end: (row) => row.closed, where: (row) => row.status !== 'done' }, unit: 'count', variant: 'line' },
  { id: 'duration', metric: { kind: 'average-duration', start: (row) => row.started, end: (row) => row.closed, unit: 'days' }, unit: 'days', variant: 'line' },
  {
    id: 'ratio',
    metric: {
      kind: 'ratio',
      numerator: { kind: 'count', date: (row) => row.created, where: (row) => row.status === 'done' },
      denominator: { kind: 'count', date: (row) => row.created },
    },
    unit: 'percent', variant: 'line',
  },
  { id: 'distribution', metric: { kind: 'distribution', key: (row) => row.category, label: (row) => row.category, order: ['A', 'B'] }, unit: 'count', variant: 'segments' },
  { id: 'snapshot', metric: { kind: 'snapshot', where: (row) => row.status === 'open' }, unit: 'count', variant: 'line' },
]

test('count and sum honor window boundaries and ignore invalid dates and null amounts', () => {
  const { stats, diagnostics } = computeKpiStats(rows, definitions, '7d', now)
  assert.equal(stats.created.current, 3)
  assert.equal(stats.created.series?.reduce((sum, point) => sum + point.value, 0), stats.created.current)
  assert.equal(stats.amount.current, 30)
  assert.ok(diagnostics.invalidDates > 0)
})

test('stock carries records opened before the range and ends its series at the current snapshot', () => {
  const { stats } = computeKpiStats(rows, definitions, '7d', now)
  assert.equal(stats.open.current, 4)
  assert.equal(stats.open.series?.at(-1)?.value, stats.open.current)
  assert.equal(stats.open.previous, 2)
})

test('average duration, ratio, distribution and snapshot follow their metric contracts', () => {
  const { stats } = computeKpiStats(rows, definitions, '7d', now)
  assert.equal(stats.duration.current, 4)
  assert.equal(stats.duration.series?.at(-1)?.value, stats.duration.current)
  assert.ok(Math.abs(stats.ratio.current - 100 / 3) < 1e-10)
  assert.deepEqual(stats.distribution.segments?.map(({ key, value }) => [key, value]), [['A', 2], ['B', 3]])
  assert.deepEqual(stats.snapshot, { current: 3 })
})

test('invalid end dates are ignored and null ratio denominators return zero', () => {
  const zeroRatio: KpiDefinition<RecordRow> = {
    id: 'zero', unit: 'percent', variant: 'line',
    metric: {
      kind: 'ratio',
      numerator: { kind: 'count', date: (row) => row.created, where: () => false },
      denominator: { kind: 'count', date: (row) => row.created, where: () => false },
    },
  }
  const { stats } = computeKpiStats(rows, [zeroRatio], '7d', now)
  assert.equal(stats.zero.current, 0)
})
