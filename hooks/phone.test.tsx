import { expect, mock, test } from 'claude-code/testing'

import { NAMES } from './choice'
import { loopOf } from './phone'
import { tourOf } from './tour'

const BAND = {
  plugin: 'tiny-worlds', surface: 'mobile', component: 'AbovePrompt', requestId: 'site:above-prompt', viewport: { columns: 45, rows: 40, isFullscreen: false },
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 45, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const
const TYPED = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 45 } } as const
const START = { act: 'idle', seed: 0, helpers: 0, storm: 0, isTired: false } as const

/** How often each picture starts over: once in all, or for ever. */
const isLoop = (source: string): boolean => /steps\(1\) infinite/.test(source)

for (const world of NAMES) test(`a phone gets every scene of the ${world}, each small enough`, { timeoutMs: 20_000 }, () => {
  const sources = tourOf(world).map(({ ms: _, ...stop }) => loopOf({ scene: { ...START, world, ...stop } }))
  sources.push(...(['in', 'out'] as const).map(way => loopOf({ scene: { ...START, world }, way })))
  for (const source of sources) {
    // The most Claude Code takes
    expect(source.length < 131_072 ? 'fine' : `${source.length}`).toBe('fine')
    expect((source.match(/<g /g) ?? []).length > 8).toBe(true)
    expect(/NaN|undefined|Infinity/.test(source)).toBe(false)
  }
  expect(new Set(sources).size).toBe(sources.length)
})

test('on a phone he comes with the work, gets bored after it, is yanked out, and comes back', { timeoutMs: 20_000 }, async ($, on) => {
  const clock = mock.clock(on, { now: 1 })
  mock.env(on, {})
  mock.store(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.surfaces', () => ({ value: ['mobile'] }) as never)
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  await $.session.start({ cwd: '/', surface: 'mobile', isInteractive: true })
  const band = await $.ui.mount(BAND)
  const source = async (): Promise<string | undefined> => ((await band.find({ type: 'Svg' }))?.props as { source?: string } | undefined)?.source
  expect(await source()).toBeUndefined()

  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(10)
  const comes = (await source()) ?? ''
  expect(comes === '' || isLoop(comes)).toBe(false)
  await clock.advance(1600)
  const works = (await source()) ?? ''
  expect(isLoop(works)).toBe(true)

  await $.turn.complete({ turnId: 't', answer: '', reason: 'answer' } as never)
  await clock.advance(1600)
  const pleased = (await source()) ?? ''
  expect(isLoop(pleased) && pleased !== works).toBe(true)
  await clock.advance(5000)
  const bored = (await source()) ?? ''
  expect(isLoop(bored) && bored !== pleased).toBe(true)
  let yanked = bored
  for (let i = 0; i < 12 && isLoop(yanked); i++) {
    await clock.advance(1000)
    yanked = (await source()) ?? ''
  }
  expect(yanked === '' || isLoop(yanked)).toBe(false)
  await clock.advance(5000)
  expect(await source()).toBeUndefined()

  // A new message while he is on his way out keeps him there
  await $.turn.start({ text: 'hi', turnId: 'u' })
  await clock.advance(1600)
  await $.turn.complete({ turnId: 'u', answer: '', reason: 'answer' } as never)
  await clock.advance(7000)
  await $.turn.start({ text: 'hi', turnId: 'v' })
  await clock.advance(30_000)
  expect(isLoop((await source()) ?? '')).toBe(true)

  await $.command.run({ command: 'world', args: 'off', ...TYPED })
  expect(await source()).toBeUndefined()
  await $.command.run({ command: 'world', args: 'ship', ...TYPED })
  expect(await source()).toBeDefined()
  expect((await band.find({ type: 'Text' }))?.text).toBe('Turning up')
  await band.unmount()

  // He stands on a question there too
  const asked = await $.ui.mount({ plugin: 'tiny-worlds', surface: 'mobile', component: 'AskUserQuestion', requestId: 'q', props: { tool: 'AskUserQuestion', questions: [] } })
  expect(await asked.find({ type: 'Svg' })).toBeDefined()
  await asked.unmount()

  // And the other surfaces have no band of his
  for (const surface of ['terminal', 'desktop', 'vscode'] as const) {
    const other = await $.ui.mount({ ...BAND, surface })
    expect(await other.find({ type: 'Text', text: /engine/ })).toBeDefined()
    await other.unmount()
  }
})
