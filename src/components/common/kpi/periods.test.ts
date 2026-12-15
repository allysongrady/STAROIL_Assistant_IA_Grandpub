import assert from 'node:assert/strict'
import { test } from 'node:test'
import process from 'node:process'
import { getPeriodWindows } from './periods.ts'

process.env.TZ = 'America/New_York'

test('periods expose matching current and previous calendar windows with inclusive start and exclusive end', () => {
  const now = new Date(2026, 0, 8, 12)
  const { current, previous, buckets } = getPeriodWindows('7d', now)
  assert.equal(current.from.getDate(), 2)
  assert.equal(current.from.getHours(), 0)
  assert.equal(current.to.getTime(), now.getTime())
  assert.equal(previous.to.getTime(), current.from.getTime())
  assert.equal(previous.from.getDate(), 26)
  assert.equal(buckets.length, 7)
  assert.equal(buckets[0].date, '2026-01-02')
  assert.equal(buckets.at(-1)?.date, '2026-01-08')
})

test('daily buckets cross daylight saving time using local calendar days', () => {
  const { buckets } = getPeriodWindows('7d', new Date(2026, 2, 10, 12))
  const dstBucket = buckets.findIndex((bucket) => bucket.date === '2026-03-08')
  assert.ok(dstBucket >= 0)
  assert.equal(buckets[dstBucket + 1].from.getTime() - buckets[dstBucket].from.getTime(), 23 * 60 * 60 * 1000)
})

test('90 day periods are bucketed from ISO Mondays', () => {
  const now = new Date(2026, 2, 10, 12)
  const { buckets } = getPeriodWindows('90d', now)
  assert.ok(buckets.length >= 13)
  for (const bucket of buckets) assert.equal(new Date(`${bucket.date}T12:00:00`).getDay(), 1)
  assert.ok(buckets.every((bucket) => bucket.from <= bucket.to))
})
