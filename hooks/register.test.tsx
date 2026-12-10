import { expect, test } from 'claude-code/testing'

test('/showers reports lifetime showers from the store', async ($, on) => {
  on('command.register', () => ({ value: { command: 'showers' } }))
  on('store.get', () => ({ value: 5000 }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const r = await $.command.run({ command: 'showers', args: '' } as never)

  expect(r.text).toContain('Lifetime: 5000 requests')
  expect(r.text).toContain('0.998 showers')
})
