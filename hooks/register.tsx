import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Meter } from '../types'

// Source: OpenAI, "How much water and electricity does AI use?" (2026-12-09).
// Average query: 0.97 ml at the data center + 11 ml to make its electricity.
// A shower is about 60 liters. One model request here counts as one query.
const ML_PER_REQUEST = 0.97 + 11
const ML_PER_SHOWER = 60_000
const ML_PER_TSP = 4.93

const meter = atom({ plugin: 'shower-meter', key: 'meter' } as const, {
  requests: 0,
  lifetime: 0,
  milestone: 0,
}, { shape: 'meter-1' })

const showers = (n: number) => (n * ML_PER_REQUEST) / ML_PER_SHOWER

const pretty = (s: number) =>
  s >= 1 ? s.toFixed(2) : s >= 0.01 ? s.toFixed(3) : s.toPrecision(2)

// Everyday things a request count of n is worth, smallest first.
const verdict = (n: number): string => {
  const ml = n * ML_PER_REQUEST
  if (ml < 5) return 'Less than a teaspoon. A sneeze is wetter.'
  if (ml < 50) return `${(ml / ML_PER_TSP).toFixed(1)} teaspoons. Your houseplant is unimpressed.`
  if (ml < 250) return 'About an espresso. Not even a rinse.'
  if (ml < 500) return 'One glass of water. Stay hydrated, data center.'
  if (ml < 6_000) return 'A few seconds under the shower head. Hair still dry.'
  if (ml < 30_000) return 'Enough to rinse the shampoo out. Barely.'
  if (ml < ML_PER_SHOWER) return 'Most of a shower. Conditioner is pending.'
  return `${pretty(showers(n))} full showers. Somewhere a rubber duck is proud of you.`
}

const MILESTONES = [0.01, 0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 50, 100]
const CHEERS: Record<number, string> = {
  0.01: 'You just used 1% of a shower. Splash!',
  0.1: 'A tenth of a shower. Your feet are officially wet.',
  0.25: 'Quarter shower unlocked. Lather achieved.',
  0.5: 'Half a shower. Shampoo in, no rinse yet. Keep prompting.',
  1: 'ONE FULL SHOWER of AI. Towel up, champ.',
  2: 'Two showers. You are now cleaner than most developers.',
  5: 'Five showers. Your code is clean, at least spiritually.',
  10: 'Ten showers. The fish have heard of you.',
  25: 'Twenty-five showers. That is one very long hot shower, morally.',
  50: 'Fifty showers. Your landlord would like a word.',
  100: '100 showers. Still less than one hamburger. Carry on.',
}

const LIFETIME_KEY = 'lifetimeRequests'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const lifetime = Number((await $.store.get(LIFETIME_KEY)) ?? 0)
    const before = await read($, meter)
    const passed = MILESTONES.filter(m => showers(lifetime) >= m).pop() ?? 0
    await update($, meter, m => ({ ...m, lifetime, milestone: Math.max(before.milestone, passed) }))
    await $.command.register({
      name: 'showers',
      description: 'How many showers of water your AI use is worth',
    })
    $.ui.status(`🚿 ${pretty(showers(lifetime))} showers so far`)

    return next(e)
  })

  // Every model request is one "query" in OpenAI's numbers.
  on('turn.step', async function* ($, e, next) {
    const answer = yield* next(e)
    const lifetime = Number((await $.store.get(LIFETIME_KEY)) ?? 0) + 1
    await $.store.set(LIFETIME_KEY, lifetime).catch(() => undefined)
    const m = await update($, meter, m => ({ ...m, requests: m.requests + 1, lifetime }))
    $.ui.status(`🚿 ${pretty(showers(m.requests))} showers this session · ${pretty(showers(lifetime))} lifetime`)

    const hit = MILESTONES.filter(x => showers(lifetime) >= x && x > m.milestone).pop()
    if (hit !== undefined) {
      await update($, meter, old => ({ ...old, milestone: hit }))
      $.ui.toast(`🚿 ${CHEERS[hit]}`)
    }

    return answer
  })

  on('command.run', { command: 'showers' }, async $ => {
    const m = await read($, meter)
    const lines = [
      `🚿 Shower Meter`,
      ``,
      `This session: ${m.requests} AI requests ≈ ${(m.requests * ML_PER_REQUEST).toFixed(0)} ml ≈ ${pretty(showers(m.requests))} showers`,
      `  → ${verdict(m.requests)}`,
      `Lifetime: ${m.lifetime} requests ≈ ${pretty(showers(m.lifetime))} showers`,
      `  → ${verdict(m.lifetime)}`,
      ``,
      `One shower ≈ ${Math.round(ML_PER_SHOWER / ML_PER_REQUEST).toLocaleString()} requests.`,
      `Math: ~12 ml per request (0.97 ml data-center cooling + 11 ml for the power),`,
      `a 60 L shower, per OpenAI's Dec 2026 figures for an average query.`,
      `Agent requests are often bigger than a chat query, so treat this as a vibe, not an audit.`,
    ]

    return { text: lines.join('\n') }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const m = await read($, meter)
    if (e.props.hasSurvey || m.requests === 0) return next(e)
    const { Text } = $.ui.resolve(e)

    return <Text dimColor>🚿 {pretty(showers(m.requests))} showers this session. {verdict(m.requests)}</Text>
  })
}
