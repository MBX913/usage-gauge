import { atom, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit } from '../types'

const limits = atom({ plugin: 'usage-gauge', key: 'limits' } as const, [] as Limit[])

const LABELS: Record<string, string> = { five_hour: '5h', seven_day: '7d' }

function pick(all: readonly Limit[]): Limit[] {
  return all
    .filter(r => r.kind in LABELS)
    .map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt }))
}

const TTL_MS = 3600 * 1000

// One status-line string: plan usage, then the prompt-cache countdown.
function statusText(items: readonly Limit[], lastAt: number | null, now: number): string {
  const pct = (k: string) => {
    const r = items.find(i => i.kind === k)
    return r ? `${Math.round(r.percentUsed)}%` : '--'
  }
  const parts = [`5h ${pct('five_hour')}`, `7d ${pct('seven_day')}`]
  if (lastAt !== null) {
    const left = Math.round((lastAt + TTL_MS - now) / 1000)
    parts.push(
      left <= 0
        ? 'cold'
        : left >= 60 ? `${Math.floor(left / 60)}m` : `${left}s`,
    )
  }
  return parts.join(' | ')
}

export const register: Register = on => {
  let lastAt: number | null = null
  let isTicking = false
  let cached: Limit[] = []

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'gauge', description: 'Show 5-hour and 7-day plan usage' })
    const u = await $.session.usage()
    cached = pick(u.rateLimits)
    await update($, limits, () => cached)
    $.ui.status(statusText(cached, lastAt, await $.clock.now()))
    if (!isTicking) {
      isTicking = true
      $.clock.every(30_000, async () => {
        $.ui.status(statusText(cached, lastAt, await $.clock.now()))
      })
    }
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    cached = pick(e.rateLimits)
    await update($, limits, () => cached)
    $.ui.status(statusText(cached, lastAt, await $.clock.now()))
    return next(e)
  })

  // The prompt cache restarts its hour on every main-thread response.
  on('turn.step', async function* ($, e, next) {
    const r = yield* next(e)
    if (e.agentId === undefined && r.usage) {
      lastAt = await $.clock.now()
      $.ui.status(statusText(cached, lastAt, lastAt))
    }
    return r
  })

  on('command.run', { command: 'gauge' }, async ($, e, next) => {
    const u = await $.session.usage()
    const all = u.rateLimits.length > 0 ? u.rateLimits : cached
    const rows = all.map(
      r => `${r.kind}: ${r.percentUsed}%${r.resetsAt ? ` (resets ${r.resetsAt})` : ''}`,
    )
    return { text: rows.length ? rows.join('\n') : 'No usage data reported yet (subscription plans only).' }
  })
}
