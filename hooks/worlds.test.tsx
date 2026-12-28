import { expect, mock, test } from 'claude-code/testing'

import { NAMES } from './choice'
import { CAP, clawd, REST } from './clawd'
import { Canvas, CLAY, COLUMNS, FINE, HEIGHT, INK, ROWS, WIDTH } from './draw'
import { APP_COLUMNS, APP_ROWS } from './tiles'
import { tourOf } from './tour'

const BESIDE = {
  plugin: 'tiny-worlds', surface: 'terminal', viewport: { columns: 120, rows: 40, isFullscreen: true },
  component: 'BesidePrompt', requestId: 'site:beside-prompt', props: { maxColumns: 50, floatRows: 8, floatColumns: 40, isWorking: false, view: {} },
} as const

for (const world of NAMES) test(`every scene of the ${world} draws, and most of it is see-through`, { timeoutMs: 20_000 }, async ($, on) => {
  const clock = mock.clock(on, { now: 1 })
  mock.env(on, { WT_SESSION: 'x' })
  mock.store(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const ship = await $.ui.mount(BESIDE)
  await ship.resize({ columns: COLUMNS, rows: ROWS, in: 'stage' })
  await $.command.run({ command: 'world', args: `demo ${world}`, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })
  expect((await ship.find({ type: 'Client' }))?.props.props).toMatchObject({ world })
  const scenes = new Set<string>()
  const stops = tourOf(world)
  for (const { ms } of stops) {
    const label = ((await ship.find({ type: 'Client' }))?.props.props as { label?: string }).label
    for (let k = 0; k < 9; k++) await ship.advance(300)
    const all = await ship.findAll({ type: 'Text', in: 'stage' })
    const text = [...all.map(({ text }) => text).join('')]
    expect(text.length).toBe(COLUMNS * ROWS)
    const drawn = all.filter(({ props }) => props.color !== undefined || props.backgroundColor !== undefined).reduce((sum, { text }) => sum + [...text].length, 0)
    expect(drawn > 20 && drawn < 230 ? 'fine' : `${label}: ${drawn}`).toBe('fine')
    expect(text.every(one => /[\s~\w,?!]/.test(one) || FINE.includes(one))).toBe(true)
    // Without the label, which is always another one
    scenes.add(JSON.stringify(all.map(({ text, props }) => [text.replace(/[\s\w,?!]/g, ' '), props.color, props.backgroundColor])))
    await clock.advance(ms)
  }
  expect(scenes.size).toBe(stops.length)
  await ship.unmount()
})

test('keeps his eyes in place and his legs on, however far he is off the ground', () => {
  const looks = new Set<string>()
  for (let up = 0; up < 9; up += 0.5) {
    for (const squash of [0, 1, 2]) {
      const c = new Canvas()
      c.dy = 24 + (up % 2)
      clawd(c, 8, 12, CAP, { ...REST, up, squash }, 'open')
      const rows = Array.from({ length: HEIGHT }, (_, y) => c.dots.slice(y * WIDTH, (y + 1) * WIDTH))
      const count = (y: number, color: string): number => (rows[y] ?? []).filter(dot => dot === color).length
      const head = rows.findIndex((_, y) => count(y, CLAY) >= 8)
      const eyes = rows.flatMap((_, y) => (count(y, INK) > 0 ? [y - head] : []))
      looks.add(JSON.stringify([head % 2, eyes, rows.filter((_, y) => count(y, CLAY) === 4).length]))
    }
  }
  expect([...looks]).toEqual([JSON.stringify([0, [2, 3], 2])])
})

test('goes on from what the version with only a ship left behind', async ($, on) => {
  mock.clock(on, { now: 1 })
  mock.env(on, {})
  on('state.get', (_, e) => ({ value: e.key === 'scene' ? { value: { act: 'idle', seed: 4, helpers: 0, storm: 0, isTired: false }, version: 1 } : { value: undefined, version: 0 } }))
  const stage = await $.ui.mount(BESIDE)
  await stage.resize({ columns: COLUMNS, rows: ROWS, in: 'stage' })
  for (let k = 0; k < 10; k++) await stage.advance(100)
  const drawn = (await stage.findAll({ type: 'Text', in: 'stage' })).filter(({ props }) => props.color !== undefined)
  expect(drawn.length > 10).toBe(true)
  await stage.unmount()
})

test('tells the desk who works for him, what he writes to them and how it ends', async ($, on) => {
  mock.clock(on, { now: 1 })
  mock.env(on, {})
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('session.send', () => ({ isDelivered: true }))
  on('agent.list', () => ({ value: [{ id: 'a', name: 'ann', status: 'running' }, { id: 'b', status: 'running', parentId: 'a' }] }) as never)
  const stage = await $.ui.mount(BESIDE)
  const desk = async (): Promise<unknown> => ((await stage.find({ type: 'Client' }))?.props.props as { desk?: unknown }).desk
  await $.turn.start({ text: 'hi', turnId: 't' })
  expect(await desk()).toMatchObject({ act: 'ponder', helpers: [] })
  // His own gets its job by paper plane, and one that this one started doesn't
  await $.turn.start({ text: 'go', turnId: 'a1', agentId: 'a' } as never)
  await $.turn.start({ text: 'go', turnId: 'b1', agentId: 'b' } as never)
  const { helpers: [ann, bob] = [], mail } = (await desk()) as { helpers: number[]; mail: unknown[] }
  expect(bob).toBe((ann ?? 0) + 1)
  expect(mail).toMatchObject([{ way: 'out', to: ann, isJob: true }])
  await $.session.send({ to: 'ann', text: 'x', origin: { kind: 'model' } } as never)
  expect(((await desk()) as { mail: unknown[] }).mail.at(-1)).toMatchObject({ way: 'out', to: ann })
  await $.turn.complete({ turnId: 'a1', agentId: 'a', answer: '', reason: 'error' } as never)
  expect(await desk()).toMatchObject({ helpers: [bob], cut: [{ id: ann, how: 'failed' }] })
  await stage.unmount()
})

test('follows a turn, floats up on notices and queued messages, and goes when it is told to', async ($, on) => {
  mock.clock(on, { now: 1 })
  mock.env(on, {})
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  await $.turn.start({ text: 'hi', turnId: 't' })
  const ship = await $.ui.mount(BESIDE)
  expect((await ship.find({ type: 'Client' }))?.props.props).toMatchObject({ act: 'think', seed: 1 })
  // Never the same world twice in a row
  const worldNow = async (): Promise<unknown> => ((await ship.find({ type: 'Client' }))?.props.props as { world: string }).world
  for (let i = 0, last = await worldNow(); i < 8; i++) {
    await $.turn.start({ text: 'hi', turnId: `t${i}` })
    const now = await worldNow()
    expect(now === last).toBe(false)
    last = now
  }
  for (let i = 0; (await worldNow()) !== 'ship'; i++) await $.turn.start({ text: 'hi', turnId: `s${i}` })
  await ship.resize({ columns: COLUMNS, rows: ROWS, in: 'stage' })

  /** The last row with anything of the ship in it. */
  const lowest = async (beneath: readonly (readonly [y: number, rows: number, kind: 'interface' | 'conversation'])[]): Promise<number> => {
    await ship.setBeneath(beneath.map(([y, rows, kind]) => ({ x: 0, y, columns: COLUMNS, rows, kind })), { in: 'stage' })
    for (let k = 0; k < 20; k++) await ship.advance(50)
    let [at, last] = [0, -1]
    for (const { text, props } of await ship.findAll({ type: 'Text', in: 'stage' })) {
      if (props.color !== undefined && text.trim() !== '' && text.trim() !== '~') last = Math.floor(at / COLUMNS)
      at += [...text].length
    }
    return last
  }
  // The message box's own line, and chat text, are no reason to move
  expect(await lowest([[9, 1, 'conversation'], [2, 5, 'conversation']])).toBe(8)
  expect(await lowest([[8, 1, 'interface']])).toBe(7)
  expect(await lowest([[3, 2, 'interface'], [6, 1, 'interface'], [8, 1, 'interface']])).toBe(2)
  // A notice with a queued message just above it, too close for him to fit in between
  expect(await lowest([[8, 1, 'interface'], [5, 1, 'interface']])).toBe(4)
  // No room for his head
  expect(await lowest([[0, 9, 'interface']])).toBe(-1)
  expect(await lowest([])).toBe(8)

  await $.command.run({ command: 'world', args: 'off', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })
  expect(await ship.find({ type: 'Client' })).toBe(undefined)
  await ship.unmount()
})

test('keeps to the worlds and the order that were chosen, and has someone come by every 4 to 15 messages', async ($, on) => {
  mock.clock(on, { now: 1 })
  mock.env(on, {})
  // What another version might have left behind
  let kept: unknown = 'farmer'
  on('store.get', (_, e) => ({ value: e.key === 'saved' ? kept : undefined }))
  on('store.set', (_, e) => {
    kept = e.value
    return { value: undefined }
  })
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  const stage = await $.ui.mount(BESIDE)
  const visits = new Set<number>()
  const worlds = async (many: number): Promise<string[]> => {
    const seen: string[] = []
    for (let i = 0; i < many; i++) {
      await $.turn.start({ text: 'hi', turnId: `m${i}` })
      const { world, visitAt } = (await stage.find({ type: 'Client' }))?.props.props as { world: string; visitAt?: number }
      seen.push(world)
      // The tour that a demo starts has none
      if (visitAt !== undefined) visits.add(visitAt)
    }
    return seen
  }
  const world = async (args: string): Promise<string> => ((await $.command.run({ command: 'world', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })) as { text: string }).text

  expect(await world('list')).toMatch(/^ship.*, cave, .*orchestra.*\.\nMixed at random, one per message\.$/)
  await world('off cave')
  expect((await worlds(60)).includes('cave')).toBe(false)
  await world('order ship, Cave ship farm')
  expect(await worlds(6)).toEqual(['ship', 'cave', 'ship', 'farm', 'ship', 'cave'])
  await world('off ship')
  expect(await worlds(3)).toEqual(['cave', 'farm', 'cave'])
  expect(await world('order ship boat')).toMatch(/no world called boat/)
  expect(await worlds(1)).toEqual(['farm'])
  await world('only wizard train')
  expect(new Set(await worlds(20))).toEqual(new Set(['wizard', 'train']))
  expect(await world('off train wizard')).toMatch(/has to stay on/)
  // Neither a demo nor the list pins anything
  expect(await world('demo kitchen')).toMatch(/type \/world kitchen/)
  expect(await world('demo boat')).toMatch(/of one world/)
  expect(await world('list')).toMatch(/kitchen \(now\) \(off\)/)
  // The next message ends the tour
  expect(new Set(await worlds(20))).toEqual(new Set(['wizard', 'train']))
  await world('demo kitchen')
  expect(await world('pin')).toMatch(/^Pinned here and in every new session: kitchen/)
  // The worlds that are off in this session alone are not kept with it
  expect(kept).toEqual({ off: [], order: ['kitchen'] })
  expect(new Set(await worlds(4))).toEqual(new Set(['kitchen']))
  expect(await world('list')).toMatch(/kitchen \(now\) \(off\), .*\nStaying in this session: kitchen/)
  expect(await world('pin ship farm')).toMatch(/world order ship farm/)
  expect(await world('ship farm')).toMatch(/world order ship farm/)
  // Naming one stays there and plays nothing, nothing at all stays in any other one that is on, and random mixes them again
  expect(await world('ship')).toMatch(/^Staying in this session: ship/)
  expect((await stage.find({ type: 'Client' }))?.props.props).toMatchObject({ world: 'ship' })
  expect(((await stage.find({ type: 'Client' }))?.props.props as { label?: string }).label).toBe(undefined)
  expect(new Set(await worlds(4))).toEqual(new Set(['ship']))
  const [, any = ''] = /^Staying in this session: (wizard|train)\./.exec(await world('')) ?? []
  expect(new Set(await worlds(4))).toEqual(new Set([any]))
  expect(await world('')).toMatch(any === 'train' ? /: wizard\./ : /: train\./)
  expect(await world('random')).toMatch(/^Mixed at random.* New sessions stay on kitchen\.$/)
  expect(new Set(await worlds(20))).toEqual(new Set(['wizard', 'train']))
  // None of that is for other sessions
  expect(kept).toEqual({ off: [], order: ['kitchen'] })
  expect(await world('unpin')).toMatch(/^Nothing is pinned any more/)
  expect(kept).toEqual({ off: [], order: [] })
  await world('ship')
  await world('random')
  expect(new Set(await worlds(20))).toEqual(new Set(['wizard', 'train']))
  expect(await world('only farm')).toMatch(/^Only farm is on/)
  expect(await world('list')).toMatch(/\nOnly farm is on\.$/)

  const at = [0, ...visits]
  const gaps = at.slice(1).map((visit, i) => visit - (at[i] ?? 0))
  expect(gaps.every(gap => gap >= 4 && gap <= 15)).toBe(true)
  expect(new Set(gaps).size > 2).toBe(true)
  await stage.unmount()
})

test('keeps to half blocks in the old Windows console, whose fonts have nothing finer', { timeoutMs: 20_000 }, async ($, on) => {
  const clock = mock.clock(on, { now: 1 })
  mock.env(on, { OS: 'Windows_NT' })
  mock.store(on)
  const stage = await $.ui.mount(BESIDE)
  await stage.resize({ columns: COLUMNS, rows: ROWS, in: 'stage' })
  await $.command.run({ command: 'world', args: 'demo ship', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })
  for (const { ms } of tourOf('ship').slice(0, 6)) {
    for (let k = 0; k < 9; k++) await stage.advance(300)
    const text = (await stage.findAll({ type: 'Text', in: 'stage' })).map(({ text }) => text).join('')
    expect(text).toMatch(/[\u2580\u2584\u2588\u258c\u2590]/)
    expect(text.replace(/[\s~\w,?!^\u2500\u2580\u2584\u2588\u258c\u2590]/g, '')).toBe('')
    await clock.advance(ms)
  }
  await stage.unmount()
})

test('starts where he is pinned, and stays as he is when another session pins him elsewhere', async ($, on) => {
  mock.clock(on, { now: 1 })
  mock.env(on, {})
  let kept = 'farm'
  on('store.get', (_, e) => ({ value: e.key === 'pin' ? kept : undefined }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  const stage = await $.ui.mount(BESIDE)
  const next = async (turnId: string): Promise<string> => {
    await $.turn.start({ text: 'hi', turnId })
    return ((await stage.find({ type: 'Client' }))?.props.props as { world: string }).world
  }
  expect(await next('a')).toBe('farm')
  kept = 'ship'
  expect(await next('b')).toBe('farm')
  // Mixing them here leaves the pin alone and isn't undone by it
  await $.command.run({ command: 'world', args: 'random', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })
  expect(new Set([await next('c'), await next('d'), await next('e')]).size > 1).toBe(true)
  await stage.unmount()
})

test('starts with what was saved here or by an older version, and says so if that cannot be read', async ($, on) => {
  mock.clock(on, { now: 1 })
  mock.env(on, {})
  // Before 0.17.0 this was kept, and nothing else
  const store: Record<string, unknown> = { choice: { off: NAMES.filter(name => name !== 'ship' && name !== 'farm' && name !== 'cave') } }
  let isBroken = true
  const toasts: string[] = []
  on('store.get', (_, e) => {
    if (isBroken) throw new Error('unreadable')
    return { value: store[e.key] }
  })
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('ui.toast', (_, e) => {
    toasts.push(JSON.stringify(e))
    return { value: undefined } as never
  })
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  const stage = await $.ui.mount(BESIDE)
  const next = async (): Promise<string> => {
    await $.turn.start({ text: 'hi', turnId: 't' })
    return ((await stage.find({ type: 'Client' }))?.props.props as { world: string }).world
  }
  const world = async (args: string): Promise<string> => ((await $.command.run({ command: 'world', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })) as { text: string }).text
  await next()
  await next()
  expect(toasts.length).toBe(1)
  expect(toasts[0]).toMatch(/could not be read/)
  isBroken = false
  const seen = new Set<string>()
  for (let i = 0; i < 40; i++) seen.add(await next())
  expect(seen).toEqual(new Set(['ship', 'farm', 'cave']))
  await world('order ship farm')
  expect(await world('save')).toMatch(/^Saved\. New sessions go through ship, farm, with /)
  expect(store.saved).toMatchObject({ order: ['ship', 'farm'] })
  await stage.unmount()
})

test('draws the same in the desktop app, with boxes, and answers there without a fullscreen layout', { timeoutMs: 20_000 }, async ($, on) => {
  const clock = mock.clock(on, { now: 1 })
  mock.env(on, {})
  mock.store(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const stage = await $.ui.mount({ ...BESIDE, surface: 'desktop', props: { ...BESIDE.props, maxColumns: 12, floatRows: 14, floatColumns: 90 } })
  await stage.resize({ columns: Math.ceil(APP_COLUMNS), rows: APP_ROWS, in: 'stage' })
  for (const world of NAMES) {
    const { text } = (await $.command.run({ command: 'world', args: `demo ${world}`, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })) as { text: string }
    expect(text).toMatch(/a few seconds each/)
    const [first] = tourOf(world)
    await clock.advance(first?.ms ?? 0)
    for (let k = 0; k < 6; k++) await stage.advance(300)
    const boxes = (await stage.findAll({ type: 'Box', in: 'stage' })).filter(({ props }) => props.backgroundColor !== undefined).map(({ props }) => props as { left: number; top: number; width: number; height: number })
    expect(boxes.length > 10 && boxes.length < 200 ? 'fine' : `${world}: ${boxes.length}`).toBe('fine')
    expect(boxes.every(({ left, top, width, height }) => left >= 0 && top >= 0 && left + width <= APP_COLUMNS + 0.01 && top + height <= APP_ROWS + 0.01)).toBe(true)
  }
  await stage.unmount()

  expect(await $.command.run({ command: 'world', args: 'list', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })).toMatchObject({ text: `${NAMES.join(', ')} (now).\nMixed at random, one per message.` })
})

test('mostly sleeps on, is rarely yanked out, and shoved back in when he is wanted', { timeoutMs: 40_000 }, async ($, on) => {
  mock.clock(on, { now: 1 })
  mock.env(on, {})
  mock.store(on)
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 100, percent: 40 }, rateLimits: [] } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  const stage = await $.ui.mount(BESIDE)
  await stage.resize({ columns: COLUMNS, rows: ROWS, in: 'stage' })
  const drawn = async (): Promise<number> => (await stage.findAll({ type: 'Text', in: 'stage' })).filter(({ props }) => props.color !== undefined).length
  const rest = async (seconds: number): Promise<void> => {
    for (let k = 0; k < seconds / 5; k++) await stage.advance(5000)
  }
  const works = async (turnId: string): Promise<void> => {
    await $.turn.start({ text: 'hi', turnId })
    await $.turn.complete({ turnId, answer: '', reason: 'answer' } as never)
  }
  // After most messages he sleeps on
  await rest(175)
  expect((await drawn()) > 5).toBe(true)
  for (const turnId of ['a', 'b', 'c', 'd']) await works(turnId)
  await rest(180)
  expect(await drawn()).toBe(0)
  // Work brings him back, and so does asking for him
  await $.turn.start({ text: 'hi', turnId: 't' })
  await stage.advance(2000)
  expect((await drawn()) > 5).toBe(true)
  await $.turn.complete({ turnId: 't', answer: '', reason: 'answer' } as never)
  for (const turnId of ['e', 'f', 'g', 'h']) await works(turnId)
  await rest(180)
  expect(await drawn()).toBe(0)
  await $.command.run({ command: 'world', args: 'on', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 120 } })
  await stage.advance(2000)
  expect((await drawn()) > 5).toBe(true)
  await stage.unmount()
})

test('stands on a question with one of his own, in few enough rows, and only where there is room', async ($, on) => {
  mock.clock(on, { now: 1 })
  mock.env(on, {})
  const asked = { plugin: 'tiny-worlds', surface: 'terminal', component: 'AskUserQuestion', requestId: 'q' } as const
  const props = { tool: 'AskUserQuestion', questions: [] }
  const roomy = await $.ui.mount({ ...asked, props, viewport: { columns: 120, rows: 40, isFullscreen: true } })
  expect((await roomy.find({ type: 'Client' }))?.props.props).toMatchObject({ act: 'ask', rows: 7 })
  for (let k = 0; k < 10; k++) await roomy.advance(100)
  // Too many rows, or any size, and Claude Code would put a warning here in his place
  expect((await roomy.findAll({ type: 'Text', in: 'over' })).some(({ props }) => props.color !== undefined)).toBe(true)
  await roomy.unmount()
  for (const viewport of [{ columns: 120, rows: 20, isFullscreen: true }, { columns: 120, rows: 40, isFullscreen: false }]) {
    const other = await $.ui.mount({ ...asked, props, viewport })
    expect(await other.find({ type: 'Client' })).toBeUndefined()
    await other.unmount()
  }
})
