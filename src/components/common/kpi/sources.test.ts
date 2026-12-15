import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fetchKpiStats } from './sources.ts'
import type { KpiModule, KpiStat } from './types.ts'

test('local source requests two periods and marks capped results as partial', async () => {
  let requested: { from: Date; to: Date; limit: number } | undefined
  const module: KpiModule<{ date: Date }, null> = {
    key: 'test',
    definitions: [{ id: 'count', metric: { kind: 'count', date: (row) => row.date }, unit: 'count', variant: 'line' }],
    source: {
      mode: 'local', maxRecords: 2,
      fetchRecords: async ({ from, to, limit }) => {
        requested = { from, to, limit }
        return { records: [{ date: new Date(2026, 0, 8, 9) }], total: 4 }
      },
    },
  }
  const result = await fetchKpiStats(module, { period: '7d', filters: null, now: new Date(2026, 0, 8, 12) })
  assert.equal(requested?.limit, 2)
  assert.equal(requested?.from.getDate(), 26)
  assert.equal(requested?.to.getDate(), 8)
  assert.equal(result.partial, true)
  assert.equal(result.stats.count.partial, true)
  assert.equal(result.partialCount, 1)
})

test('remote source passes the backend KPI contract straight through', async () => {
  const backendStats: Record<string, KpiStat> = { snapshot: { current: 5, partial: true } }
  const module: KpiModule<never, { status: string }> = {
    key: 'remote',
    definitions: [],
    source: { mode: 'remote', fetchStats: async () => backendStats },
  }
  const result = await fetchKpiStats(module, { period: '30d', filters: { status: 'open' } })
  assert.equal(result.stats, backendStats)
  assert.equal(result.partial, true)
})
