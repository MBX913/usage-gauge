import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit } from '../types'

const limits = atom({ plugin: 'usage-gauge', key: 'limits' } as const, [] as Limit[])

const LABELS: Record<string, string> = { five_hour: '5h', seven_day: '7d' }

function pick(all: readonly Limit[]): Limit[] {
  return all
    .filter(r => r.kind in LABELS)
    .map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt }))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'gauge', description: 'Show 5-hour and 7-day plan usage' })
    const u = await $.session.usage()
    await update($, limits, () => pick(u.rateLimits))
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await update($, limits, () => pick(e.rateLimits))
    return next(e)
  })

  on('command.run', { name: 'gauge' }, async ($, e, next) => {
    const u = await $.session.usage()
    const rows = u.rateLimits.map(
      r => `${r.kind}: ${r.percentUsed}%${r.resetsAt ? ` (resets ${r.resetsAt})` : ''}`,
    )
    return { text: rows.length ? rows.join('\n') : 'No usage data reported yet (subscription plans only).' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const items = await read($, limits)
    const { Box, Text } = $.ui.resolve(e)
    const row = (k: string, label: string) => {
      const r = items.find(i => i.kind === k)
      const p = r ? Math.min(100, Math.max(0, Math.round(r.percentUsed))) : 0
      return (
        <Box key={k} gap="sm" alignItems="center">
          <Text dimColor>{label}</Text>
          <Box width={12} height={0.3} backgroundColor="promptBorder">
            <Box width={`${p}%`} height={0.3} backgroundColor="claude" />
          </Box>
          <Text dimColor>{r ? `${p}%` : '--'}</Text>
        </Box>
      )
    }

    return (
      <Box gap="md">
        {row('five_hour', '5h')}
        {row('seven_day', '7d')}
      </Box>
    )
  })
}
